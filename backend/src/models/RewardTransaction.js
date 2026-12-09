import mongoose from "mongoose";

const rewardTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WasteListing",
      default: null,
    },
    collectionRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CollectionRequest",
      default: null,
    },
    type: {
      type: String,
      enum: ["earned", "bonus", "redeemed"],
      required: true,
    },
    points: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    rewardId: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

export const RewardTransaction = mongoose.model(
  "RewardTransaction",
  rewardTransactionSchema,
);
