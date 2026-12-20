import {
  COLLECTION_STATUSES,
  LISTING_STATUSES,
  MATERIAL_CODES,
  USER_ROLES,
} from "../constants/materials.js";
import { CollectionRequest } from "../models/CollectionRequest.js";
import { RecyclerInterest } from "../models/RecyclerInterest.js";
import { RewardTransaction } from "../models/RewardTransaction.js";
import { User } from "../models/User.js";
import { WasteListing } from "../models/WasteListing.js";
import { AppError } from "../utils/AppError.js";
import { sanitizeUser } from "../utils/jwt.js";
import { notify } from "../utils/notify.js";

function mapCounts(rows, keyField = "_id") {
  const result = {};
  for (const row of rows) {
    result[row[keyField] || "unassigned"] = row.count;
  }
  return result;
}

/**
 * GET /api/v1/admin/overview
 * FR-10 & Section 11: Platform-wide activity summary and success metrics.
 */
export async function getAdminOverview(_req, res) {
  const [
    usersByRole,
    activeUsersCount,
    listingsByStatus,
    flaggedListingsCount,
    collectionsSummary,
    verifiedAgg,
    rewardsSummary,
    recyclerInterestsCount,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    User.countDocuments({ isActive: true }),
    WasteListing.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    WasteListing.countDocuments({ isFlagged: true }),
    CollectionRequest.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    CollectionRequest.aggregate([
      { $match: { status: "Verified" } },
      {
        $group: {
          _id: null,
          totalVerifiedKg: { $sum: "$verifiedWeightKg" },
          totalPointsAwarded: { $sum: "$pointsAwarded" },
        },
      },
    ]),
    RewardTransaction.aggregate([
      {
        $group: {
          _id: "$type",
          count: { $sum: 1 },
          totalPoints: { $sum: "$points" },
        },
      },
    ]),
    RecyclerInterest.countDocuments({ status: { $ne: "Withdrawn" } }),
  ]);

  const roleCounts = mapCounts(usersByRole);
  const listingCounts = mapCounts(listingsByStatus);
  const collectionCounts = mapCounts(collectionsSummary);

  const totalUsers = usersByRole.reduce((sum, r) => sum + r.count, 0);
  const totalListings = listingsByStatus.reduce((sum, r) => sum + r.count, 0);
  const totalCollections = collectionsSummary.reduce(
    (sum, r) => sum + r.count,
    0,
  );
  const verifiedCount = collectionCounts.Verified || 0;
  const nonCancelledCollections =
    totalCollections - (collectionCounts.Cancelled || 0);
  const completionRatePercent =
    nonCancelledCollections > 0
      ? Math.round((verifiedCount / nonCancelledCollections) * 10000) / 100
      : 0;

  const verifiedTotals = verifiedAgg[0] || {
    totalVerifiedKg: 0,
    totalPointsAwarded: 0,
  };
  const totalRewardTransactions = rewardsSummary.reduce(
    (sum, r) => sum + r.count,
    0,
  );

  res.json({
    success: true,
    metrics: {
      users: {
        total: totalUsers,
        active: activeUsersCount,
        byRole: roleCounts,
      },
      listings: {
        total: totalListings,
        flagged: flaggedListingsCount,
        byStatus: listingCounts,
      },
      collections: {
        total: totalCollections,
        verified: verifiedCount,
        completionRatePercent,
        byStatus: collectionCounts,
      },
      recycling: {
        totalVerifiedKg:
          Math.round((verifiedTotals.totalVerifiedKg || 0) * 100) / 100,
        totalPointsAwarded: verifiedTotals.totalPointsAwarded || 0,
      },
      rewards: {
        totalTransactions: totalRewardTransactions,
        byType: rewardsSummary,
      },
      recyclerInterestsCount,
    },
  });
}

/**
 * GET /api/v1/admin/users
 */
export async function getAdminUsers(req, res) {
  const { role, isActive, search } = req.query;
  const filter = {};

  if (role) {
    if (!USER_ROLES.includes(role)) {
      throw new AppError("Invalid role filter.", 400);
    }
    filter.role = role;
  }

  if (isActive === "true" || isActive === "false") {
    filter.isActive = isActive === "true";
  }

  if (search) {
    const regex = { $regex: search.trim(), $options: "i" };
    filter.$or = [{ fullName: regex }, { email: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });

  res.json({
    success: true,
    count: users.length,
    users: users.map(sanitizeUser),
  });
}

/**
 * PATCH /api/v1/admin/users/:id/status
 * Activate or deactivate a user account.
 */
export async function updateUserStatus(req, res) {
  const { isActive } = req.body;
  if (typeof isActive !== "boolean") {
    throw new AppError("isActive must be a boolean.", 400);
  }

  if (req.user._id.equals(req.params.id) && !isActive) {
    throw new AppError("You cannot deactivate your own admin account.", 400);
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { $set: { isActive } },
    { new: true },
  );

  if (!user) {
    throw new AppError("User not found.", 404);
  }

  res.json({
    success: true,
    user: sanitizeUser(user),
  });
}

/**
 * GET /api/v1/admin/listings
 */
export async function getAdminListings(req, res) {
  const { status, material, isFlagged } = req.query;
  const filter = {};

  if (status) {
    if (!LISTING_STATUSES.includes(status)) {
      throw new AppError("Invalid status filter.", 400);
    }
    filter.status = status;
  }

  if (material) {
    if (!MATERIAL_CODES.includes(material)) {
      throw new AppError("Invalid material filter.", 400);
    }
    filter.material = material;
  }

  if (isFlagged === "true" || isFlagged === "false") {
    filter.isFlagged = isFlagged === "true";
  }

  const listings = await WasteListing.find(filter)
    .populate("supplier", "fullName email location")
    .populate("assignedCollector", "fullName email")
    .populate("flaggedBy", "fullName email")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: listings.length,
    listings,
  });
}

/**
 * PATCH /api/v1/admin/listings/:id/flag
 * Flag or unflag a listing, and optionally deactivate it if Active.
 */
export async function moderateListing(req, res) {
  const { isFlagged = true, reason = "", deactivate = false } = req.body;
  if (typeof isFlagged !== "boolean") {
    throw new AppError("isFlagged must be a boolean.", 400);
  }

  const listing = await WasteListing.findById(req.params.id);
  if (!listing) {
    throw new AppError("Waste listing not found.", 404);
  }

  const wasFlagged = listing.isFlagged;
  listing.isFlagged = isFlagged;
  listing.flagReason = isFlagged ? String(reason).trim() : "";
  listing.flaggedBy = isFlagged ? req.user._id : null;
  listing.flaggedAt = isFlagged ? new Date() : null;

  if (deactivate) {
    if (listing.status === "Completed") {
      throw new AppError("Cannot deactivate an already Completed listing.", 400);
    }
    if (listing.status === "Active") {
      listing.status = "Cancelled";
    }
  }

  await listing.save();

  if (isFlagged && !wasFlagged) {
    await notify(listing.supplier, {
      type: "listing_flagged",
      title: "Your listing was flagged",
      message: `${listing.listingCode} (${listing.materialLabel}) was flagged by an administrator${
        listing.flagReason ? `: ${listing.flagReason}` : "."
      }${listing.status === "Cancelled" ? " It has been deactivated." : ""}`,
      listing: listing._id,
    });
  }

  res.json({
    success: true,
    listing,
  });
}

/**
 * GET /api/v1/admin/collections
 */
export async function getAdminCollections(req, res) {
  const { status, material } = req.query;
  const filter = {};

  if (status) {
    if (!COLLECTION_STATUSES.includes(status)) {
      throw new AppError("Invalid collection status filter.", 400);
    }
    filter.status = status;
  }

  if (material) {
    if (!MATERIAL_CODES.includes(material)) {
      throw new AppError("Invalid material filter.", 400);
    }
    const matchingIds = await WasteListing.find({ material }).distinct("_id");
    filter.listing = { $in: matchingIds };
  }

  const collections = await CollectionRequest.find(filter)
    .populate("listing", "listingCode material materialLabel quantityKg unit location status")
    .populate("supplier", "fullName email")
    .populate("collector", "fullName email")
    .populate("verifiedBy", "fullName role")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: collections.length,
    collections,
  });
}

/**
 * GET /api/v1/admin/rewards
 */
export async function getAdminRewards(req, res) {
  const { type } = req.query;
  const filter = {};

  if (type) {
    if (!["earned", "bonus", "redeemed"].includes(type)) {
      throw new AppError("Invalid reward transaction type.", 400);
    }
    filter.type = type;
  }

  const transactions = await RewardTransaction.find(filter)
    .populate("user", "fullName email role")
    .populate("listing", "listingCode materialLabel quantityKg")
    .populate("collectionRequest", "status verifiedWeightKg")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: transactions.length,
    transactions,
  });
}
