import { EmailUsage } from "../models/EmailUsage.js";

// Brevo free plan = 300 emails/day. Override with EMAIL_DAILY_LIMIT if you upgrade.
const WARN_RATIO = 0.7;
const CRITICAL_RATIO = 0.9;

export function getDailyEmailLimit() {
  const n = Number(process.env.EMAIL_DAILY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 300;
}

// Day boundary used for counting (default UTC). Set EMAIL_QUOTA_TZ, e.g.
// "Asia/Kolkata", to match the day your email provider resets on.
export function getQuotaTimezone() {
  const tz = (process.env.EMAIL_QUOTA_TZ || "UTC").trim();
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

export function getQuotaDayKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: getQuotaTimezone(),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date); // YYYY-MM-DD
}

export function countRecipients(to) {
  const list = Array.isArray(to) ? to : [to];
  return list.filter((a) => String(a || "").trim()).length || 1;
}

export function computeUsageLevel(sent, limit) {
  if (sent >= limit) return "limit_reached";
  if (sent >= Math.ceil(limit * CRITICAL_RATIO)) return "critical";
  if (sent >= Math.ceil(limit * WARN_RATIO)) return "warning";
  return "ok";
}

// Fire-and-forget: never slows down or breaks sending an email.
export function recordEmailAttempt(to, sent) {
  const inc = sent ? { sent: countRecipients(to) } : { failed: 1 };
  EmailUsage.updateOne(
    { day: getQuotaDayKey() },
    { $inc: inc },
    { upsert: true },
  ).catch((err) => console.warn("[EmailUsage] Could not record:", err.message));
}

export async function getEmailUsage() {
  const day = getQuotaDayKey();
  const doc = await EmailUsage.findOne({ day }).lean();
  const sent = doc?.sent || 0;
  const failed = doc?.failed || 0;
  const limit = getDailyEmailLimit();
  return {
    day,
    timezone: getQuotaTimezone(),
    sent,
    failed,
    limit,
    remaining: Math.max(0, limit - sent),
    percent: Math.min(100, Math.round((sent / limit) * 100)),
    warnAt: Math.ceil(limit * WARN_RATIO),
    criticalAt: Math.ceil(limit * CRITICAL_RATIO),
    level: computeUsageLevel(sent, limit),
  };
}
