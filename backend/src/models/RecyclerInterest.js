import mongoose from "mongoose";

export const RECYCLER_INTEREST_STATUSES = [
  "Interested",
  "Contacted",
  "Fulfilled",
  "Withdrawn",
];

const recyclerInterestSchema = new mongoose.Schema(
  {
    recycler: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    collectionRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CollectionRequest",
      required: true,
      index: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WasteListing",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: RECYCLER_INTEREST_STATUSES,
      default: "Interested",
      index: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: [500, "Message cannot exceed 500 characters"],
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

export const RecyclerInterest = mongoose.model(
  "RecyclerInterest",
  recyclerInterestSchema,
);
