import {
  MIN_REDEEM_POINTS,
  POINTS_TO_NAIRA_RATE,
  REWARD_CATALOG,
} from "../constants/materials.js";
import { RewardTransaction } from "../models/RewardTransaction.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

/**
 * GET /api/v1/rewards
 */
export async function getRewards(req, res) {
  const transactions = await RewardTransaction.find({ user: req.user._id })
    .populate("listing", "listingCode materialLabel quantityKg")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    pointsBalance: req.user.pointsBalance,
    minRedeemPoints: MIN_REDEEM_POINTS,
    pointsToNairaRate: POINTS_TO_NAIRA_RATE,
    eligibleForWithdrawal: req.user.pointsBalance >= MIN_REDEEM_POINTS,
    catalog: REWARD_CATALOG,
    transactions,
  });
}

/**
 * POST /api/v1/rewards/redeem
 * FR-08: Points cannot be withdrawn below MIN_REDEEM_POINTS (e.g. 10 pts = 3,500 Naira).
 */
export async function redeemReward(req, res) {
  const { rewardId, points } = req.body;

  let pointsToRedeem;
  let description;
  let resolvedRewardId = null;
  let nairaValue;

  if (rewardId) {
    const reward = REWARD_CATALOG.find((item) => item.id === rewardId);
    if (!reward) {
      throw new AppError("Selected reward does not exist.", 404);
    }
    pointsToRedeem = reward.pointsCost;
    nairaValue = reward.nairaValue;
    description = `Redeemed ${reward.title}`;
    resolvedRewardId = reward.id;
  } else if (points !== undefined) {
    const parsedPoints = Number(points);
    if (!Number.isInteger(parsedPoints) || parsedPoints < MIN_REDEEM_POINTS) {
      throw new AppError(
        `Minimum withdrawal is ${MIN_REDEEM_POINTS} points (₦${MIN_REDEEM_POINTS * POINTS_TO_NAIRA_RATE}).`,
        400,
      );
    }
    pointsToRedeem = parsedPoints;
    nairaValue = parsedPoints * POINTS_TO_NAIRA_RATE;
    description = `Redeemed ${parsedPoints} points (₦${nairaValue.toLocaleString()})`;
  } else {
    throw new AppError("Provide either rewardId or points to redeem.", 400);
  }

  if (pointsToRedeem < MIN_REDEEM_POINTS) {
    throw new AppError(
      `Points cannot be withdrawn until you reach at least ${MIN_REDEEM_POINTS} points.`,
      400,
    );
  }

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: req.user._id,
      pointsBalance: { $gte: pointsToRedeem },
    },
    { $inc: { pointsBalance: -pointsToRedeem } },
    { new: true },
  );

  if (!updatedUser) {
    throw new AppError(
      `Insufficient points. You need ${pointsToRedeem} points (current balance: ${req.user.pointsBalance}).`,
      400,
    );
  }

  const transaction = await RewardTransaction.create({
    user: req.user._id,
    type: "redeemed",
    points: -pointsToRedeem,
    rewardId: resolvedRewardId,
    description,
  });

  res.status(201).json({
    success: true,
    pointsBalance: updatedUser.pointsBalance,
    pointsRedeemed: pointsToRedeem,
    nairaValue,
    transaction,
  });
}
