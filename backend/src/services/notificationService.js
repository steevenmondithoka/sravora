import { Notification } from "../models/Notification.js";
import { User } from "../models/User.js";
import { ROLES, ACCOUNT_STATUS } from "../constants/roles.js";

export async function createNotification({
  recipient,
  title,
  message,
  type = "system",
  linkTab = "",
  metadata = {},
}) {
  if (!recipient) return null;
  try {
    return await Notification.create({
      recipient,
      title,
      message,
      type,
      linkTab,
      metadata,
    });
  } catch (err) {
    console.error("[Notification] Failed to create notification:", err.message);
    return null;
  }
}

export async function notifyAdminsByPermission(
  permission,
  { title, message, type = "system", linkTab = "", metadata = {} },
) {
  try {
    const admins = await User.find({
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      $or: [
        { role: ROLES.SUPER_ADMIN },
        { role: ROLES.ADMIN, permissions: permission },
      ],
    })
      .select("_id")
      .lean();

    if (!admins.length) return [];

    const docs = admins.map((a) => ({
      recipient: a._id,
      title,
      message,
      type,
      linkTab,
      metadata,
    }));

    return await Notification.insertMany(docs);
  } catch (err) {
    console.error("[Notification] Failed to notify admins:", err.message);
    return [];
  }
}
