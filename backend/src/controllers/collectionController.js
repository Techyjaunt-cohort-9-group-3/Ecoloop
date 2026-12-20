import {
  COLLECTION_STATUSES,
  MATERIAL_CODES,
  calculateListingEstimates,
} from "../constants/materials.js";
import { CollectionRequest } from "../models/CollectionRequest.js";
import { RewardTransaction } from "../models/RewardTransaction.js";
import { User } from "../models/User.js";
import { WasteListing } from "../models/WasteListing.js";
import { AppError } from "../utils/AppError.js";
import { notify } from "../utils/notify.js";

/** Short human label for a listing in notification text, e.g. "LST-1A2B3C (PET Plastic Bottles)". */
async function describeListing(listingId) {
  try {
    const listing = await WasteListing.findById(listingId).select(
      "listingCode materialLabel",
    );
    if (listing) return `${listing.listingCode} (${listing.materialLabel})`;
  } catch {
    // Fall through: notification text must never fail the request.
  }
  return "your listing";
}

function buildRoleFilter(user) {
  if (user.role === "supplier") {
    return { supplier: user._id };
  }
  if (user.role === "collector") {
    return { collector: user._id };
  }
  if (user.role === "recycler") {
    return { status: "Verified" };
  }
  return {};
}

function parsePositiveWeight(rawWeight, fieldName = "quantity") {
  const weight = Number(rawWeight);
  if (!Number.isFinite(weight) || weight < 0.1) {
    throw new AppError(`${fieldName} must be a number of at least 0.1 kg.`, 400);
  }
  return weight;
}

/**
 * POST /api/v1/collections
 * FR-05: Collector directly accepts an Active listing, locking it from other collectors.
 */
export async function acceptListing(req, res) {
  const { listingId, scheduledDate, notes } = req.body;
  if (!listingId) {
    throw new AppError("listingId is required.", 400);
  }

  let customDate = null;
  if (scheduledDate) {
    customDate = new Date(scheduledDate);
    if (Number.isNaN(customDate.getTime())) {
      throw new AppError("Invalid scheduledDate.", 400);
    }
  }

  const listing = await WasteListing.findOneAndUpdate(
    { _id: listingId, status: "Active", isFlagged: { $ne: true } },
    { $set: { status: "Pending", assignedCollector: req.user._id } },
    { new: true },
  );

  if (!listing) {
    const exists = await WasteListing.exists({ _id: listingId });
    if (!exists) {
      throw new AppError("Waste listing not found.", 404);
    }
    throw new AppError(
      "This listing has already been accepted or is no longer available.",
      409,
    );
  }

  try {
    const collectionRequest = await CollectionRequest.create({
      listing: listing._id,
      supplier: listing.supplier,
      collector: req.user._id,
      status: "Accepted",
      scheduledDate: customDate || listing.collectionDate,
      acceptedAt: new Date(),
      notes: notes || "",
    });

    await notify(listing.supplier, {
      type: "listing_accepted",
      title: "Your listing was accepted",
      message: `${req.user.fullName} accepted ${listing.listingCode} (${listing.materialLabel}) for collection.`,
      listing: listing._id,
      collectionRequest: collectionRequest._id,
    });

    res.status(201).json({
      success: true,
      collectionRequest,
      listing,
    });
  } catch (err) {
    await WasteListing.findByIdAndUpdate(listing._id, {
      $set: { status: "Active", assignedCollector: null },
    });
    throw err;
  }
}

/**
 * GET /api/v1/collections
 * View collections scoped by user role, with optional ?status= and ?material= filters.
 */
export async function getCollectionRequests(req, res) {
  const { status, material } = req.query;
  if (status && !COLLECTION_STATUSES.includes(status)) {
    throw new AppError("Invalid collection status filter.", 400);
  }
  if (material && !MATERIAL_CODES.includes(material)) {
    throw new AppError("Invalid material filter.", 400);
  }

  const filter = buildRoleFilter(req.user);
  if (status) {
    if (req.user.role === "recycler" && status !== "Verified") {
      throw new AppError("Recyclers can only view Verified batches.", 403);
    }
    filter.status = status;
  }

  if (material) {
    const matchingListingIds = await WasteListing.find({ material }).distinct(
      "_id",
    );
    filter.listing = { $in: matchingListingIds };
  }

  const requests = await CollectionRequest.find(filter)
    .populate(
      "listing",
      "listingCode material materialLabel quantityKg deliveryMode location status imageUrl",
    )
    .populate("supplier", "fullName location phone")
    .populate("collector", "fullName location phone")
    .populate("verifiedBy", "fullName role")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: requests.length,
    collectionRequests: requests,
  });
}

/**
 * PATCH /api/v1/collections/:id/in-progress
 * FR-06: Assigned collector marks an Accepted collection as In Progress.
 */
export async function markInProgress(req, res) {
  const request = await CollectionRequest.findById(req.params.id);
  if (!request) {
    throw new AppError("Collection request not found.", 404);
  }

  if (!request.collector.equals(req.user._id)) {
    throw new AppError(
      "Only the assigned collector can update this collection.",
      403,
    );
  }

  if (request.status !== "Accepted") {
    throw new AppError(
      "Only Accepted collections can be marked In Progress.",
      400,
    );
  }

  request.status = "In Progress";
  request.inProgressAt = new Date();
  if (req.body.notes) {
    request.notes = req.body.notes;
  }
  await request.save();

  await notify(request.supplier, {
    type: "collection_in_progress",
    title: "Pickup started",
    message: `${req.user.fullName} is on the way to collect ${await describeListing(request.listing)}.`,
    listing: request.listing,
    collectionRequest: request._id,
  });

  res.json({
    success: true,
    collectionRequest: request,
  });
}

/**
 * PATCH /api/v1/collections/:id/collect
 * FR-06 & FR-07: Assigned collector records actual collected quantity and marks Collected.
 */
export async function markCollected(req, res) {
  const request = await CollectionRequest.findById(req.params.id);
  if (!request) {
    throw new AppError("Collection request not found.", 404);
  }

  if (!request.collector.equals(req.user._id)) {
    throw new AppError(
      "Only the assigned collector can mark this collected.",
      403,
    );
  }

  if (!["Accepted", "In Progress"].includes(request.status)) {
    throw new AppError(
      "Only Accepted or In Progress collections can be marked Collected.",
      400,
    );
  }

  const rawQty =
    req.body.recordedQuantityKg ??
    req.body.collectedWeightKg ??
    req.body.quantityKg;
  const recordedQuantityKg = parsePositiveWeight(
    rawQty,
    "recordedQuantityKg",
  );

  request.recordedQuantityKg = recordedQuantityKg;
  request.status = "Collected";
  request.collectedAt = new Date();
  if (req.body.notes) {
    request.notes = req.body.notes;
  }
  await request.save();

  await notify(request.supplier, {
    type: "collection_collected",
    title: "Please verify the collected weight",
    message: `${req.user.fullName} recorded ${recordedQuantityKg} kg for ${await describeListing(request.listing)}. Verify it to receive your points.`,
    listing: request.listing,
    collectionRequest: request._id,
  });

  res.json({
    success: true,
    collectionRequest: request,
  });
}

/**
 * PATCH /api/v1/collections/:id/verify
 * FR-07 & FR-08: Supplier (owner) or Admin confirms collected quantity, completes listing, and awards points once.
 */
export async function verifyCollection(req, res) {
  const request = await CollectionRequest.findById(req.params.id);
  if (!request) {
    throw new AppError("Collection request not found.", 404);
  }

  const isSupplierOwner =
    req.user.role === "supplier" && request.supplier.equals(req.user._id);
  const isAdmin = req.user.role === "admin";
  if (!isSupplierOwner && !isAdmin) {
    throw new AppError(
      "Only the listing supplier or an admin can verify the collected quantity.",
      403,
    );
  }

  if (request.status !== "Collected") {
    throw new AppError(
      "Only Collected requests can be verified. Completed or verified requests cannot be reopened.",
      400,
    );
  }

  const listing = await WasteListing.findById(request.listing);
  if (!listing) {
    throw new AppError("Associated waste listing not found.", 404);
  }

  const rawWeight =
    req.body.verifiedWeightKg ?? request.recordedQuantityKg ?? listing.quantityKg;
  const verifiedWeightKg = parsePositiveWeight(rawWeight, "verifiedWeightKg");

  const { estimatedPoints } = calculateListingEstimates(
    listing.material,
    verifiedWeightKg,
  );

  request.status = "Verified";
  request.verifiedWeightKg = verifiedWeightKg;
  request.verifiedBy = req.user._id;
  request.pointsAwarded = estimatedPoints;
  request.verifiedAt = new Date();
  if (req.body.notes) {
    request.notes = req.body.notes;
  }
  await request.save();

  listing.status = "Completed";
  await listing.save();

  await User.findByIdAndUpdate(request.supplier, {
    $inc: {
      pointsBalance: estimatedPoints,
      totalRecycledKg: verifiedWeightKg,
    },
  });

  const transaction = await RewardTransaction.create({
    user: request.supplier,
    listing: listing._id,
    collectionRequest: request._id,
    type: "earned",
    points: estimatedPoints,
    description: `Verified ${verifiedWeightKg} kg of ${listing.materialLabel} (${listing.listingCode})`,
  });

  const listingLabel = `${listing.listingCode} (${listing.materialLabel})`;
  await Promise.all([
    notify(request.collector, {
      type: "collection_verified",
      title: "Collection verified",
      message: `${verifiedWeightKg} kg was verified for ${listingLabel}.`,
      listing: listing._id,
      collectionRequest: request._id,
    }),
    notify(request.supplier, {
      type: "points_earned",
      title: `You earned ${estimatedPoints} points`,
      message: `${verifiedWeightKg} kg of ${listingLabel} was verified.`,
      listing: listing._id,
      collectionRequest: request._id,
    }),
  ]);

  res.json({
    success: true,
    collectionRequest: request,
    listing,
    rewardTransaction: transaction,
  });
}

/**
 * PATCH /api/v1/collections/:id/cancel
 * FR-06: Cancel an Accepted or In Progress collection and reopen the listing as Active.
 */
export async function cancelCollection(req, res) {
  const request = await CollectionRequest.findById(req.params.id);
  if (!request) {
    throw new AppError("Collection request not found.", 404);
  }

  const isAssignedCollector =
    req.user.role === "collector" && request.collector.equals(req.user._id);
  const isSupplierOwner =
    req.user.role === "supplier" && request.supplier.equals(req.user._id);
  const isAdmin = req.user.role === "admin";

  if (!isAssignedCollector && !isSupplierOwner && !isAdmin) {
    throw new AppError("You are not authorized to cancel this collection.", 403);
  }

  if (!["Accepted", "In Progress"].includes(request.status)) {
    throw new AppError(
      "Only Accepted or In Progress collections can be cancelled.",
      400,
    );
  }

  request.status = "Cancelled";
  request.cancelledAt = new Date();
  if (req.body.notes) {
    request.notes = req.body.notes;
  }
  await request.save();

  const listing = await WasteListing.findByIdAndUpdate(
    request.listing,
    { $set: { status: "Active", assignedCollector: null } },
    { new: true },
  );

  // Tell the other party (both, when an admin cancels).
  const cancelledBy = isAssignedCollector
    ? "The collector"
    : isSupplierOwner
      ? "The supplier"
      : "An administrator";
  const recipients = [request.supplier, request.collector].filter(
    (id) => !id.equals(req.user._id),
  );
  await notify(recipients, {
    type: "collection_cancelled",
    title: "Collection cancelled",
    message: `${cancelledBy} cancelled the collection of ${
      listing ? `${listing.listingCode} (${listing.materialLabel})` : "a listing"
    }. The listing is open again.`,
    listing: request.listing,
    collectionRequest: request._id,
  });

  res.json({
    success: true,
    collectionRequest: request,
    listing,
  });
}
