import crypto from "node:crypto";
import mongoose from "mongoose";
import {
  DELIVERY_MODES,
  LISTING_STATUSES,
  MATERIAL_CODES,
} from "../constants/materials.js";

const wasteListingSchema = new mongoose.Schema(
  {
    listingCode: {
      type: String,
      unique: true,
      default: () =>
        `LST-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    material: {
      type: String,
      enum: MATERIAL_CODES,
      required: [true, "Material type is required"],
      index: true,
    },
    materialLabel: {
      type: String,
      required: true,
    },
    quantityKg: {
      type: Number,
      required: [true, "Quantity (kg) is required"],
      min: [0.1, "Quantity must be at least 0.1 kg"],
    },
    unit: {
      type: String,
      enum: ["kg"],
      default: "kg",
    },
    deliveryMode: {
      type: String,
      enum: DELIVERY_MODES,
      required: true,
    },
    estimatedPoints: {
      type: Number,
      required: true,
      min: 0,
    },
    estimatedPriceNaira: {
      type: Number,
      required: true,
      min: 0,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
      default: "",
    },
    imageUrl: {
      type: String,
      default: "",
    },
    imagePublicId: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      required: [true, "Collection location is required"],
      trim: true,
    },
    collectionDate: {
      type: Date,
      required: [true, "Preferred collection date is required"],
    },
    status: {
      type: String,
      enum: LISTING_STATUSES,
      default: "Active",
      index: true,
    },
    assignedCollector: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignedRecycler: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    isFlagged: {
      type: Boolean,
      default: false,
      index: true,
    },
    flagReason: {
      type: String,
      trim: true,
      maxlength: [300, "Flag reason cannot exceed 300 characters"],
      default: "",
    },
    flaggedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    flaggedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

export const WasteListing = mongoose.model("WasteListing", wasteListingSchema);
