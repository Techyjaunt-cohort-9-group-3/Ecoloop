import mongoose from "mongoose";
import { COLLECTION_STATUSES } from "../constants/materials.js";

const collectionRequestSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WasteListing",
      required: true,
      index: true,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    collector: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    status: {
      type: String,
      enum: COLLECTION_STATUSES,
      default: "Accepted",
      index: true,
    },
    scheduledDate: {
      type: Date,
      required: true,
    },
    recordedQuantityKg: {
      type: Number,
      min: [0.1, "Recorded quantity must be at least 0.1 kg"],
      default: null,
    },
    verifiedWeightKg: {
      type: Number,
      min: [0.1, "Verified weight must be at least 0.1 kg"],
      default: null,
    },
    pointsAwarded: {
      type: Number,
      min: 0,
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
      default: "",
    },
    acceptedAt: {
      type: Date,
      default: Date.now,
    },
    inProgressAt: {
      type: Date,
      default: null,
    },
    collectedAt: {
      type: Date,
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

export const CollectionRequest = mongoose.model(
  "CollectionRequest",
  collectionRequestSchema,
);
