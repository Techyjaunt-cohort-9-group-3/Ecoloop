import { CollectionRequest } from "../models/CollectionRequest.js";
import { RecyclerInterest } from "../models/RecyclerInterest.js";
import { WasteListing } from "../models/WasteListing.js";

/**
 * GET /api/v1/dashboard/supplier
 */
export async function getSupplierDashboard(req, res) {
  const [listings, activeCollectionsCount] = await Promise.all([
    WasteListing.find({ supplier: req.user._id }).sort({ createdAt: -1 }),
    CollectionRequest.countDocuments({
      supplier: req.user._id,
      status: { $in: ["Accepted", "In Progress", "Collected"] },
    }),
  ]);

  const counts = {
    totalListings: listings.length,
    activeListings: 0,
    pendingListings: 0,
    completedListings: 0,
  };

  for (const item of listings) {
    if (item.status === "Active") counts.activeListings += 1;
    if (item.status === "Pending") counts.pendingListings += 1;
    if (item.status === "Completed") counts.completedListings += 1;
  }

  res.json({
    success: true,
    stats: {
      ...counts,
      pointsBalance: req.user.pointsBalance,
      totalRecycledKg: req.user.totalRecycledKg,
      activeCollectionsCount,
    },
    recentListings: listings.slice(0, 5),
  });
}

/**
 * GET /api/v1/dashboard/collector
 */
export async function getCollectorDashboard(req, res) {
  const [availableListingsCount, myRequests] = await Promise.all([
    WasteListing.countDocuments({ status: "Active" }),
    CollectionRequest.find({ collector: req.user._id }).populate(
      "listing",
      "quantityKg materialLabel",
    ),
  ]);

  let activePickups = 0;
  let completedPickups = 0;
  let totalCollectedKg = 0;

  for (const item of myRequests) {
    if (item.status === "Accepted" || item.status === "In Progress") {
      activePickups += 1;
    }
    if (item.status === "Collected" || item.status === "Verified") {
      completedPickups += 1;
      totalCollectedKg +=
        item.verifiedWeightKg ||
        item.recordedQuantityKg ||
        item.listing?.quantityKg ||
        0;
    }
  }

  res.json({
    success: true,
    stats: {
      availableListingsCount,
      activePickups,
      completedPickups,
      totalCollectedKg: Math.round(totalCollectedKg * 100) / 100,
    },
  });
}

/**
 * GET /api/v1/dashboard/recycler
 * FR-09: Summary of verified material batches available to recyclers.
 */
export async function getRecyclerDashboard(req, res) {
  const [verifiedBatches, myInterestsCount] = await Promise.all([
    CollectionRequest.find({
      status: "Verified",
    }).populate("listing", "material materialLabel"),
    RecyclerInterest.countDocuments({
      recycler: req.user._id,
      status: { $ne: "Withdrawn" },
    }),
  ]);

  let totalVerifiedKg = 0;
  const byMaterial = {};

  for (const batch of verifiedBatches) {
    const kg = batch.verifiedWeightKg || 0;
    totalVerifiedKg += kg;
    const mat = batch.listing?.material || "other";
    byMaterial[mat] = Math.round(((byMaterial[mat] || 0) + kg) * 100) / 100;
  }

  res.json({
    success: true,
    stats: {
      availableVerifiedBatchesCount: verifiedBatches.length,
      totalVerifiedKg: Math.round(totalVerifiedKg * 100) / 100,
      myInterestsCount,
      byMaterial,
    },
  });
}
