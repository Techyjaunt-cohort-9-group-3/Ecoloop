import { MATERIAL_CODES } from "../constants/materials.js";
import { CollectionRequest } from "../models/CollectionRequest.js";
import {
  RECYCLER_INTEREST_STATUSES,
  RecyclerInterest,
} from "../models/RecyclerInterest.js";
import { WasteListing } from "../models/WasteListing.js";
import { AppError } from "../utils/AppError.js";
import { notify } from "../utils/notify.js";

async function listingLabel(listingId) {
  try {
    const listing = await WasteListing.findById(listingId).select(
      "listingCode materialLabel",
    );
    if (listing) return `${listing.listingCode} (${listing.materialLabel})`;
  } catch {
    // Notification text must never fail the request.
  }
  return "a verified batch";
}

/**
 * GET /api/v1/recycler/batches
 * FR-09: View verified recyclable material batches, filterable by material and location.
 */
export async function getVerifiedBatches(req, res) {
  const { material, location } = req.query;

  if (material && !MATERIAL_CODES.includes(material)) {
    throw new AppError("Invalid material filter.", 400);
  }

  const filter = { status: "Verified" };

  if (material || location) {
    const listingFilter = {};
    if (material) listingFilter.material = material;
    if (location) {
      listingFilter.location = { $regex: location.trim(), $options: "i" };
    }
    const matchingIds = await WasteListing.find(listingFilter).distinct("_id");
    filter.listing = { $in: matchingIds };
  }

  const batches = await CollectionRequest.find(filter)
    .populate(
      "listing",
      "listingCode material materialLabel quantityKg unit location imageUrl",
    )
    .populate("supplier", "fullName location")
    .populate("collector", "fullName location")
    .populate("verifiedBy", "fullName role")
    .sort({ verifiedAt: -1, createdAt: -1 });

  res.json({
    success: true,
    count: batches.length,
    batches,
  });
}

/**
 * POST /api/v1/recycler/interests
 * FR-09: Recycling business expresses interest in a verified material batch.
 */
export async function expressInterest(req, res) {
  const { collectionRequestId, listingId, message } = req.body;
  if (!collectionRequestId && !listingId) {
    throw new AppError(
      "Provide collectionRequestId or listingId to express interest.",
      400,
    );
  }

  const batch = collectionRequestId
    ? await CollectionRequest.findById(collectionRequestId)
    : await CollectionRequest.findOne({
        listing: listingId,
        status: "Verified",
      });

  if (!batch) {
    throw new AppError("Verified material batch not found.", 404);
  }

  if (batch.status !== "Verified") {
    throw new AppError(
      "Recyclers can only express interest in Verified material batches.",
      400,
    );
  }

  const existing = await RecyclerInterest.findOne({
    recycler: req.user._id,
    collectionRequest: batch._id,
    status: { $ne: "Withdrawn" },
  });

  if (existing) {
    throw new AppError(
      "You have already expressed interest in this material batch.",
      409,
    );
  }

  const interest = await RecyclerInterest.create({
    recycler: req.user._id,
    collectionRequest: batch._id,
    listing: batch.listing,
    status: "Interested",
    message: message || "",
  });

  await notify(batch.supplier, {
    type: "interest_received",
    title: "A recycler is interested in your material",
    message: `${req.user.fullName} expressed interest in ${await listingLabel(batch.listing)}.`,
    listing: batch.listing,
    collectionRequest: batch._id,
  });

  res.status(201).json({
    success: true,
    interest,
  });
}

/**
 * GET /api/v1/recycler/interests
 * FR-09: View recycler's submitted interests (or all for admin).
 */
export async function getInterests(req, res) {
  const { status } = req.query;
  if (status && !RECYCLER_INTEREST_STATUSES.includes(status)) {
    throw new AppError("Invalid interest status filter.", 400);
  }

  const filter = req.user.role === "admin" ? {} : { recycler: req.user._id };
  if (status) {
    filter.status = status;
  }

  const interests = await RecyclerInterest.find(filter)
    .populate("recycler", "fullName email phone location")
    .populate(
      "listing",
      "listingCode material materialLabel quantityKg unit location imageUrl",
    )
    .populate(
      "collectionRequest",
      "status verifiedWeightKg verifiedAt collectedAt",
    )
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: interests.length,
    interests,
  });
}

/**
 * PATCH /api/v1/recycler/interests/:id
 * Recycler can withdraw/update message; admin can update status (Contacted/Fulfilled/etc.).
 */
export async function updateInterest(req, res) {
  const interest = await RecyclerInterest.findById(req.params.id);
  if (!interest) {
    throw new AppError("Recycler interest record not found.", 404);
  }

  const isOwner = interest.recycler.equals(req.user._id);
  const isAdmin = req.user.role === "admin";
  if (!isOwner && !isAdmin) {
    throw new AppError("You are not authorized to update this interest.", 403);
  }

  const { status, message } = req.body;
  const previousStatus = interest.status;

  if (status !== undefined) {
    if (!RECYCLER_INTEREST_STATUSES.includes(status)) {
      throw new AppError("Invalid interest status.", 400);
    }
    if (!isAdmin && status !== "Withdrawn") {
      throw new AppError(
        "Recyclers can only update their interest status to Withdrawn.",
        403,
      );
    }
    interest.status = status;
  }

  if (message !== undefined) {
    interest.message = message;
  }

  await interest.save();

  // An admin moved the recycler's interest along (e.g. Contacted, Fulfilled).
  if (isAdmin && !isOwner && interest.status !== previousStatus) {
    await notify(interest.recycler, {
      type: "interest_updated",
      title: `Interest marked ${interest.status}`,
      message: `Your interest in ${await listingLabel(interest.listing)} is now ${interest.status}.`,
      listing: interest.listing,
      collectionRequest: interest.collectionRequest,
    });
  }

  res.json({
    success: true,
    interest,
  });
}
