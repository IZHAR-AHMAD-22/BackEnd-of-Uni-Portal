import { AuditLog } from "../models/AuditLog.js";

export async function logAction({ user, action, resource, status = "success" }) {
  try {
    await AuditLog.create({
      user: user?._id || null,
      userName: user?.name || "System",
      action,
      resource,
      status,
    });
  } catch (err) {
    // Auditing must never break the primary request.
    console.error("[audit] failed to write log:", err.message);
  }
}
