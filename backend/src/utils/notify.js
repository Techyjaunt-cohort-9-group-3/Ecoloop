import { Notification } from "../models/Notification.js";
import { User } from "../models/User.js";

/**
 * Create in-app notifications for one or more users, skipping anyone who has
 * turned notifications off (User.notificationsEnabled === false).
 * Failures are logged and swallowed: a notification must never break the
 * action (accept, verify, cancel, ...) that triggered it.
 */
export async function notify(
  userIds,
  { type, title, message = "", listing = null, collectionRequest = null },
) {
  const requested = [
    ...new Set(
      [userIds]
        .flat()
        .filter(Boolean)
        .map((id) => String(id)),
    ),
  ];
  if (requested.length === 0) return;

  try {
    const recipients = await User.find({
      _id: { $in: requested },
      notificationsEnabled: { $ne: false },
    }).distinct("_id");
    if (recipients.length === 0) return;

    await Notification.insertMany(
      recipients.map((user) => ({
        user,
        type,
        title,
        message,
        listing,
        collectionRequest,
      })),
    );
  } catch (err) {
    console.error(`Failed to create "${type}" notification:`, err.message);
  }
}
