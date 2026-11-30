import { AuditLog } from "../models/AuditLog.js";

export async function recordAudit({
  actor = null,
  actorRole = "system",
  action,
  targetType = "",
  targetId = "",
  details = {},
  req = null,
}) {
  try {
    await AuditLog.create({
      actor: actor?._id || actor || null,
      actorRole: actor?.role || actorRole,
      action,
      targetType,
      targetId: targetId ? String(targetId) : "",
      details,
      ipAddress: req ? req.ip || "" : "",
      userAgent: req ? req.get("user-agent") || "" : "",
    });
  } catch (err) {
    console.error("[AuditLog] Failed to record audit entry:", err.message);
  }
}
