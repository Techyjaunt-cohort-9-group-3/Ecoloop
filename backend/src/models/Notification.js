import mongoose from "mongoose";

export const NOTIFICATION_TYPES = [
  "listing_accepted",
  "collection_in_progress",
  "collection_collected",
  "collection_verified",
  "collection_cancelled",
  "points_earned",
  "interest_received",
  "interest_updated",
  "listing_flagged",
];

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: [120, "Title cannot exceed 120 characters"],
    },
    message: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Message cannot exceed 500 characters"],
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
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

notificationSchema.index({ user: 1, readAt: 1, createdAt: -1 });

export const Notification = mongoose.model("Notification", notificationSchema);
