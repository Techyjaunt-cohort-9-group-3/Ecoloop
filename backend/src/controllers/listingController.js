import mongoose from "mongoose";
import {
  deleteCloudinaryImage,
  uploadImageBuffer,
} from "../config/cloudinary.js";
import {
  LISTING_STATUSES,
  MATERIAL_CODES,
  calculateListingEstimates,
} from "../constants/materials.js";
import { WasteListing } from "../models/WasteListing.js";
import { AppError } from "../utils/AppError.js";

function findListingQuery(idOrCode) {
  return mongoose.Types.ObjectId.isValid(idOrCode)
    ? { _id: idOrCode }
    : { listingCode: idOrCode };
}

function parsePositiveQuantity(rawQty) {
  const qty = Number(rawQty);
  if (!Number.isFinite(qty) || qty < 0.1) {
    throw new AppError("Quantity must be a number of at least 0.1 kg.", 400);
  }
  return qty;
}

function parseValidDate(rawDate) {
  const parsed = new Date(rawDate);
  if (!rawDate || Number.isNaN(parsed.getTime())) {
    throw new AppError("Please provide a valid collectionDate.", 400);
  }
  return parsed;
}

/**
 * POST /api/v1/listings
 */
export async function createListing(req, res) {
  const { material, description, location, collectionDate, imageUrl } =
    req.body;
  const rawQuantity = req.body.quantityKg ?? req.body.quantity;

  if (!material || !MATERIAL_CODES.includes(material)) {
    throw new AppError(
      `Invalid material. Allowed materials: ${MATERIAL_CODES.join(", ")}.`,
      400,
    );
  }

  const quantityKg = parsePositiveQuantity(rawQuantity);
  if (!location || !location.trim()) {
    throw new AppError("Collection location is required.", 400);
  }

  const parsedDate = parseValidDate(collectionDate);
  const estimates = calculateListingEstimates(material, quantityKg);

  let uploadedImage = { url: imageUrl || "", publicId: "" };
  if (req.file) {
    uploadedImage = await uploadImageBuffer(
      req.file.buffer,
      "ecoloop/listings",
    );
  }

  const listing = await WasteListing.create({
    supplier: req.user._id,
    material,
    quantityKg,
    ...estimates,
    description: description || "",
    imageUrl: uploadedImage.url,
    imagePublicId: uploadedImage.publicId,
    location: location.trim(),
    collectionDate: parsedDate,
  });

  res.status(201).json({
    success: true,
    listing,
  });
}

/**
 * GET /api/v1/listings
 */
export async function getListings(req, res) {
  const { material, status, deliveryMode, location, mine } = req.query;
  const filter = {};

  if (mine === "true") {
    filter.supplier = req.user._id;
  } else if (req.user.role !== "admin") {
    filter.isFlagged = { $ne: true };
  }

  if (material) {
    if (!MATERIAL_CODES.includes(material)) {
      throw new AppError("Invalid material filter.", 400);
    }
    filter.material = material;
  }

  if (status) {
    if (!LISTING_STATUSES.includes(status)) {
      throw new AppError("Invalid status filter.", 400);
    }
    filter.status = status;
  } else if (mine !== "true") {
    filter.status = "Active";
  }

  if (deliveryMode) {
    filter.deliveryMode = deliveryMode;
  }

  if (location) {
    filter.location = { $regex: location.trim(), $options: "i" };
  }

  const listings = await WasteListing.find(filter)
    .populate("supplier", "fullName location")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: listings.length,
    listings,
  });
}

/**
 * GET /api/v1/listings/my
 */
export async function getMyListings(req, res) {
  const { status } = req.query;
  if (status && !LISTING_STATUSES.includes(status)) {
    throw new AppError("Invalid status filter.", 400);
  }

  const allSupplierListings = await WasteListing.find({
    supplier: req.user._id,
  }).sort({ createdAt: -1 });

  const counts = {
    All: allSupplierListings.length,
    Active: 0,
    Pending: 0,
    Completed: 0,
    Cancelled: 0,
  };

  for (const item of allSupplierListings) {
    if (counts[item.status] !== undefined) {
      counts[item.status] += 1;
    }
  }

  const listings = status
    ? allSupplierListings.filter((item) => item.status === status)
    : allSupplierListings;

  res.json({
    success: true,
    counts,
    listings,
  });
}

/**
 * GET /api/v1/listings/:id
 */
export async function getListingById(req, res) {
  const listing = await WasteListing.findOne(findListingQuery(req.params.id))
    .populate("supplier", "fullName email phone location")
    .populate("assignedCollector", "fullName email phone")
    .populate("assignedRecycler", "fullName email");

  if (!listing) {
    throw new AppError("Waste listing not found.", 404);
  }

  res.json({
    success: true,
    listing,
  });
}

/**
 * PATCH /api/v1/listings/:id
 */
export async function updateListing(req, res) {
  const listing = await WasteListing.findOne(findListingQuery(req.params.id));
  if (!listing) {
    throw new AppError("Waste listing not found.", 404);
  }

  if (!listing.supplier.equals(req.user._id)) {
    throw new AppError("You can only update your own listings.", 403);
  }

  if (listing.status !== "Active") {
    throw new AppError("Only Active listings can be edited.", 400);
  }

  const { material, description, location, collectionDate, status } = req.body;
  const rawQuantity = req.body.quantityKg ?? req.body.quantity;

  if (material !== undefined) {
    if (!MATERIAL_CODES.includes(material)) {
      throw new AppError("Invalid material type.", 400);
    }
    listing.material = material;
  }

  if (rawQuantity !== undefined) {
    listing.quantityKg = parsePositiveQuantity(rawQuantity);
  }

  if (material !== undefined || rawQuantity !== undefined) {
    const estimates = calculateListingEstimates(
      listing.material,
      listing.quantityKg,
    );
    Object.assign(listing, estimates);
  }

  if (description !== undefined) listing.description = description;
  if (location !== undefined) {
    if (!location.trim()) {
      throw new AppError("Collection location cannot be empty.", 400);
    }
    listing.location = location.trim();
  }
  if (collectionDate !== undefined) {
    listing.collectionDate = parseValidDate(collectionDate);
  }
  if (status === "Cancelled") {
    listing.status = "Cancelled";
  }

  if (req.file) {
    const uploaded = await uploadImageBuffer(
      req.file.buffer,
      "ecoloop/listings",
    );
    const oldPublicId = listing.imagePublicId;
    listing.imageUrl = uploaded.url;
    listing.imagePublicId = uploaded.publicId;
    await deleteCloudinaryImage(oldPublicId);
  }

  await listing.save();

  res.json({
    success: true,
    listing,
  });
}

/**
 * DELETE /api/v1/listings/:id
 */
export async function deleteListing(req, res) {
  const listing = await WasteListing.findOne(findListingQuery(req.params.id));
  if (!listing) {
    throw new AppError("Waste listing not found.", 404);
  }

  if (!listing.supplier.equals(req.user._id)) {
    throw new AppError("You can only delete your own listings.", 403);
  }

  if (listing.status === "Pending" || listing.status === "Completed") {
    throw new AppError(
      `Cannot delete a listing with status "${listing.status}".`,
      400,
    );
  }

  const oldPublicId = listing.imagePublicId;
  await listing.deleteOne();
  await deleteCloudinaryImage(oldPublicId);

  res.json({
    success: true,
    message: "Listing deleted successfully.",
  });
}
