import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import { MATERIALS, PICKUP_MIN_KG } from "./constants/materials.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import adminRoutes from "./routes/adminRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import collectionRoutes from "./routes/collectionRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import listingRoutes from "./routes/listingRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import recyclerRoutes from "./routes/recyclerRoutes.js";
import rewardRoutes from "./routes/rewardRoutes.js";

function getAllowedOrigins() {
  const raw = process.env.CLIENT_URL || "http://localhost:5173";
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * Create and configure the Express application instance.
 */
export function createApp() {
  const app = express();
  const allowedOrigins = getAllowedOrigins();

  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.get("/", (_req, res) => {
    res.json({
      success: true,
      name: "EcoLoop API",
      version: "v1",
      health: "/api/v1/health",
    });
  });

  app.get("/api/v1/health", (_req, res) => {
    const dbStateMap = {
      0: "disconnected",
      1: "connected",
      2: "connecting",
      3: "disconnecting",
    };

    res.json({
      success: true,
      status: "ok",
      database: dbStateMap[mongoose.connection.readyState] || "unknown",
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/api/v1/materials", (_req, res) => {
    res.json({
      success: true,
      pickupMinKg: PICKUP_MIN_KG,
      materials: Object.values(MATERIALS),
    });
  });

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/listings", listingRoutes);
  app.use("/api/v1/collections", collectionRoutes);
  app.use("/api/v1/dashboard", dashboardRoutes);
  app.use("/api/v1/rewards", rewardRoutes);
  app.use("/api/v1/recycler", recyclerRoutes);
  app.use("/api/v1/notifications", notificationRoutes);
  app.use("/api/v1/admin", adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
