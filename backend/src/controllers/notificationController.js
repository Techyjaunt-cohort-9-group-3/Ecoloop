import mongoose from "mongoose";
import { Notification } from "../models/Notification.js";
import { AppError } from "../utils/AppError.js";

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;

/**
 * GET /api/v1/notifications
 * The caller's notifications, newest first, plus their unread count.
 * Query: ?unread=true to return only unread ones, ?limit=1..100 (default 30).
 */
export async function getNotifications(req, res) {
  const { unread } = req.query;
  const limit = Math.min(
    Math.max(Number.parseInt(req.query.limit, 10) || DEFAULT_LIMIT, 1),
    MAX_LIMIT,
  );

  const filter = { user: req.user._id };
  if (unread === "true") {
    filter.readAt = null;
  }

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate("listing", "listingCode materialLabel")
      .sort({ createdAt: -1 })
      .limit(limit),
    Notification.countDocuments({ user: req.user._id, readAt: null }),
  ]);

  res.json({
    success: true,
    unreadCount,
    count: notifications.length,
    notifications,
  });
}

/**
 * PATCH /api/v1/notifications/:id/read
 * Mark one of the caller's notifications as read.
 */
export async function markNotificationRead(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new AppError("Notification not found.", 404);
  }

  const notification = await Notification.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!notification) {
    throw new AppError("Notification not found.", 404);
  }

  if (!notification.readAt) {
    notification.readAt = new Date();
    await notification.save();
  }

  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    readAt: null,
  });

  res.json({
    success: true,
    unreadCount,
    notification,
  });
}

/**
 * PATCH /api/v1/notifications/read-all
 * Mark all of the caller's unread notifications as read.
 */
export async function markAllNotificationsRead(req, res) {
  const result = await Notification.updateMany(
    { user: req.user._id, readAt: null },
    { $set: { readAt: new Date() } },
  );

  res.json({
    success: true,
    unreadCount: 0,
    updated: result.modifiedCount,
  });
}
