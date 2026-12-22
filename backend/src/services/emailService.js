import { Resend } from "resend";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { getMsmeLogoPath, getUdyamNumber } from "./offerLetterService.js";
import { recordEmailAttempt } from "./emailUsageService.js";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

const EMAIL_FROM =
  process.env.EMAIL_FROM || "SRAVORA Technologies <onboarding@resend.dev>";

function parseSender(raw, fallbackName = "SRAVORA Technologies") {
  const value = String(raw || "").trim();
  const match = value.match(/^(?:"?([^"<]+)"?\s*)?<([^>]+)>$/);
  if (match) {
    return {
      name: (match[1] || fallbackName).trim(),
      email: match[2].trim(),
    };
  }
  return {
    name: fallbackName,
    email: value,
  };
}

function getBrevoSender() {
  const explicitEmail = (process.env.BREVO_SENDER_EMAIL || "").trim();
  const explicitName = (process.env.BREVO_SENDER_NAME || "").trim();
  const parsedFrom = parseSender(process.env.EMAIL_FROM || "");

  const email =
    explicitEmail ||
    (parsedFrom.email && !parsedFrom.email.endsWith("@resend.dev")
      ? parsedFrom.email
      : "");

  return {
    name: explicitName || parsedFrom.name || "SRAVORA Technologies",
    email,
  };
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(value) {
  if (!value) return "";

  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";

  return d.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// ==========================================
// EMAIL DESIGN SYSTEM  (light, corporate style)
// Branded banner on top, clean readable body, signature, navy footer.
// Table-based + inline styles so it renders in Gmail, Outlook, Apple Mail
// and mobile clients. Public helpers are exported so controllers can reuse them.
// ==========================================

const C = {
  page: "#E9EEF6",
  card: "#FFFFFF",
  panel: "#F6F8FC",
  border: "#E3E8F1",
  borderStrong: "#CBD5E1",
  heading: "#0B1226",
  text: "#2F3B52",
  muted: "#64748B",
  faint: "#94A3B8",
  white: "#FFFFFF",
  navy: "#0A1230",
  navyDeep: "#060B1F",
  navyMid: "#16256B",
  electric: "#526BFF",
  cyan: "#00AFC4",
  aqua: "#7FEBFA",
  tint: "#EEF2FF",
  link: "#2563EB",
};

const FONT = "'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace";

export const EMAIL_LINK_COLOR = C.link;

const NOTICE_TONES = {
  info: {
    bar: "#526BFF",
    bg: "#EEF2FF",
    border: "#C7D2FE",
    text: "#3730A3",
    icon: "i",
  },
  success: {
    bar: "#10B981",
    bg: "#ECFDF5",
    border: "#A7F3D0",
    text: "#065F46",
    icon: "&#10003;",
  },
  warning: {
    bar: "#F59E0B",
    bg: "#FFFBEB",
    border: "#FDE68A",
    text: "#92400E",
    icon: "!",
  },
  danger: {
    bar: "#F43F5E",
    bg: "#FFF1F2",
    border: "#FECDD3",
    text: "#9F1239",
    icon: "&times;",
  },
};

// Badges sit on the dark banner
const BADGE_TONES = {
  cyan: { bg: "#0B3A47", border: "#16A3B8", text: "#7FEBFA" },
  electric: { bg: "#1B2A7A", border: "#5C72FF", text: "#C3CCFF" },
  success: { bg: "#0B3B2E", border: "#1FA37A", text: "#8DF0C6" },
  warning: { bg: "#4A3208", border: "#D99A1B", text: "#FCD34D" },
  danger: { bg: "#4A1222", border: "#E0486B", text: "#FDA4AF" },
};

export function emailParagraph(html) {
  return `<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:1.7;color:${C.text};">${html}</p>`;
}

export function emailStrong(html) {
  return `<strong style="color:${C.heading};">${html}</strong>`;
}

const strong = emailStrong;

export function getInitials(name = "") {
  return (
    String(name || "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

/**
 * Makes a stored profile-photo URL safe + small for email:
 * https only, and Cloudinary photos are cropped to a 160px face-centred JPG.
 * Returns "" when there is no usable photo (initials are shown instead).
 */
export function emailAvatarUrl(url) {
  const raw = String(url || "").trim();
  if (!/^https:\/\//i.test(raw)) return "";
  let out = raw;
  if (raw.includes("res.cloudinary.com") && raw.includes("/image/upload/")) {
    out = raw
      .replace(
        "/image/upload/",
        "/image/upload/c_fill,g_face,w_160,h_160,q_auto/",
      )
      .replace(/\.(png|jpe?g|webp|gif)(\?.*)?$/i, ".jpg");
  }
  return escapeHtml(out);
}

/**
 * Finds a person's profile photo. Accepts a User document, or a profile
 * (student/employee) whose `user` is an id or populated user. Never throws.
 */
export async function resolveAvatarUrl(subject) {
  try {
    if (!subject) return "";
    if (subject.avatarUrl) return subject.avatarUrl;
    if (subject.user?.avatarUrl) return subject.user.avatarUrl;
    const userId = subject.user?._id || subject.user;
    if (userId && mongoose.isValidObjectId(userId)) {
      const doc = await User.findById(userId).select("avatarUrl").lean();
      return doc?.avatarUrl || "";
    }
  } catch (err) {
    console.warn("[Email] Could not load profile photo:", err.message);
  }
  return "";
}

/** Greeting row: round profile photo (or initials) + "Dear <name>,". `name` is raw text. */
function greeting(name, _photoUrl = "") {
  const safe = escapeHtml(name || "there");
  return `
    <p style="margin:0 0 20px;font-family:${FONT};font-size:22px;line-height:1.35;font-weight:700;letter-spacing:-0.3px;color:${C.heading};">Hello ${safe},</p>`;
}

/** `href` must already be HTML-escaped by the caller. */
export function emailButton(href, label, { tone = "electric" } = {}) {
  const isCyan = tone === "cyan";
  const bg = isCyan ? C.cyan : C.electric;
  const grad = isCyan
    ? `linear-gradient(135deg,${C.cyan},#22D3E6)`
    : `linear-gradient(135deg,${C.electric},#3A52EE)`;
  const fg = isCyan ? C.navy : C.white;
  const shadow = isCyan
    ? "0 10px 24px rgba(0,175,196,0.35)"
    : "0 10px 24px rgba(82,107,255,0.40)";
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:30px 0;">
      <tr>
        <td align="center" bgcolor="${bg}" style="border-radius:12px;background:${bg};background-image:${grad};box-shadow:${shadow};">
          <a href="${href}" target="_blank" style="display:inline-block;padding:16px 38px;font-family:${FONT};font-size:15px;font-weight:700;letter-spacing:0.2px;color:${fg};text-decoration:none;border-radius:12px;">${label}&nbsp;&nbsp;&rarr;</a>
        </td>
      </tr>
    </table>`;
}

/** rows: [[label, escapedHtmlValue], ...] — empty values are skipped. */
export function emailDetails(title, rows, { accent = C.electric } = {}) {
  const visible = rows.filter(
    ([, v]) => v !== undefined && v !== null && v !== "",
  );
  const body = visible
    .map(
      ([label, value], i) => `
        <tr>
          <td valign="top" width="38%" style="padding:12px 14px 12px 0;${i < visible.length - 1 ? `border-bottom:1px solid ${C.border};` : ""}font-family:${FONT};font-size:13px;color:${C.muted};">${label}</td>
          <td valign="top" style="padding:12px 0;${i < visible.length - 1 ? `border-bottom:1px solid ${C.border};` : ""}font-family:${FONT};font-size:14px;font-weight:600;color:${C.heading};word-break:break-word;">${value}</td>
        </tr>`,
    )
    .join("");

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0;">
      <tr>
        <td width="4" bgcolor="${accent}" style="width:4px;background:${accent};border-radius:4px 0 0 4px;font-size:0;line-height:0;">&nbsp;</td>
        <td bgcolor="${C.panel}" style="padding:20px 24px;background:${C.panel};border:1px solid ${C.border};border-left:0;border-radius:0 12px 12px 0;">
          ${title ? `<p style="margin:0 0 6px;font-family:${FONT};font-size:11px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:${accent};">${title}</p>` : ""}
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${body}</table>
        </td>
      </tr>
    </table>`;
}

export function emailNotice(html, tone = "info") {
  const t = NOTICE_TONES[tone] || NOTICE_TONES.info;
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
      <tr>
        <td bgcolor="${t.bg}" style="padding:16px 18px;background:${t.bg};border:1px solid ${t.border};border-radius:12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td width="22" valign="top" style="width:22px;padding-top:1px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="22" height="22" align="center" valign="middle" bgcolor="${t.bar}" style="width:22px;height:22px;border-radius:50%;background:${t.bar};font-family:${FONT};font-size:12px;line-height:22px;font-weight:800;color:#FFFFFF;">${t.icon}</td></tr></table>
              </td>
              <td valign="top" style="padding-left:12px;font-family:${FONT};font-size:13px;line-height:1.7;color:${t.text};">${html}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;
}

/** For user-written text (already escaped). Keeps line breaks. */
export function emailMessageBox(safeText) {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:14px 0 24px;">
      <tr>
        <td width="4" bgcolor="${C.electric}" style="width:4px;background:${C.electric};border-radius:4px 0 0 4px;font-size:0;line-height:0;">&nbsp;</td>
        <td bgcolor="${C.panel}" style="padding:18px 22px;background:${C.panel};border:1px solid ${C.border};border-left:0;border-radius:0 12px 12px 0;font-family:${FONT};font-size:14px;line-height:1.75;color:${C.text};white-space:pre-line;">${safeText}</td>
      </tr>
    </table>`;
}

function otpBox(safeOtp, ttlMinutes) {
  const raw = String(safeOtp ?? "");
  const expiry = ttlMinutes
    ? `Valid for ${escapeHtml(String(ttlMinutes))} minutes &nbsp;&middot;&nbsp; Do not share`
    : "Do not share this code with anyone";
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0;">
      <tr>
        <td align="center" bgcolor="${C.navy}" style="padding:32px 16px 28px;background:${C.navy};background-image:radial-gradient(circle at 50% -20%,rgba(82,107,255,0.55) 0%,rgba(82,107,255,0) 60%),linear-gradient(135deg,${C.navy} 0%,${C.navyMid} 100%);border-radius:18px;">
          <p style="margin:0 0 16px;font-family:${FONT};font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:${C.aqua};">Verification code</p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
            <tr>
              <td class="otp-code" align="center" bgcolor="#1A2878" style="padding:14px 14px 14px 28px;background:#1A2878;border:1px solid #3B4FBF;border-radius:12px;font-family:${MONO};font-size:38px;line-height:1.1;font-weight:800;letter-spacing:12px;color:${C.white};">${raw}</td>
            </tr>
          </table>
          <p style="margin:18px 0 0;font-family:${FONT};font-size:12px;letter-spacing:0.3px;color:#AAB6D3;">${expiry}</p>
        </td>
      </tr>
    </table>`;
}

function linkFallback(safeUrl) {
  return `<p style="margin:0 0 16px;font-family:${FONT};font-size:12px;line-height:1.7;color:${C.muted};word-break:break-all;">Button not working? Copy and paste this link into your browser:<br/><a href="${safeUrl}" style="color:${C.link};text-decoration:underline;">${safeUrl}</a></p>`;
}

/**
 * Shared email shell. Signature is backwards compatible:
 * wrapTemplate(title, bodyHtml) still works; options are optional.
 * options: { preheader, badge, badgeTone: cyan|electric|success|warning|danger,
 *            subtitle: "short line under the title",
 *            signature: true|false (default true) }
 */
function wrapTemplate(title, bodyHtml, options = {}) {
  const {
    preheader = "",
    badge = "",
    badgeTone = "cyan",
    subtitle = "",
    signature = true,
  } = options;
  const b = BADGE_TONES[badgeTone] || BADGE_TONES.cyan;
  const siteUrl = escapeHtml(env.clientUrl || "");
  const supportEmail = escapeHtml(env.smtp?.adminEmail || "");
  const year = new Date().getFullYear();

  // Logo must be a public https image URL (PNG/JPG; Gmail blocks SVG).
  // Priority: EMAIL_LOGO_URL -> <BACKEND_URL>/email-assets/logo.png (served by
  // this backend from backend/assets) -> <CLIENT_URL>/logo.png
  const backendPublic =
    env.backendUrl && !/localhost|127\.0\.0\.1/i.test(env.backendUrl);
  const logoUrl = escapeHtml(
    (process.env.EMAIL_LOGO_URL || "").trim() ||
      (backendPublic ? `${env.backendUrl}/email-assets/logo.png` : "") ||
      (env.clientUrl ? `${env.clientUrl}/logo.png` : ""),
  );

  // MSME logo (shown in the banner next to the SRAVORA logo). Needs either
  // EMAIL_MSME_LOGO_URL or a file at backend/assets/msme_logo.png.
  const msmeLogoUrl = escapeHtml(
    (process.env.EMAIL_MSME_LOGO_URL || "").trim() ||
      (backendPublic && getMsmeLogoPath()
        ? `${env.backendUrl}/email-assets/msme-logo.png`
        : ""),
  );
  const udyamNumber = escapeHtml(getUdyamNumber());
  const bannerRightHtml = msmeLogoUrl
    ? `<td valign="middle" align="right"><span style="display:inline-block;padding:6px 10px;background:#FFFFFF;border-radius:10px;"><img src="${msmeLogoUrl}" alt="MSME Registered" height="34" style="display:block;height:34px;width:auto;max-width:120px;border:0;" /></span></td>`
    : `<td class="hide-sm" valign="middle" align="right" style="font-family:${FONT};font-size:10px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:${C.aqua};">Ideas. Engineered. Delivered.</td>`;

  // Optional photo behind the banner text (e.g. a team/students picture).
  // Set EMAIL_BANNER_URL to a public https image (~1200x400). Falls back to gradient.
  const bannerUrl = escapeHtml((process.env.EMAIL_BANNER_URL || "").trim());

  const brandHtml = logoUrl
    ? `<a href="${siteUrl}" target="_blank" style="text-decoration:none;">
         <img src="${logoUrl}" alt="SRAVORA Technologies" height="42" style="display:block;height:42px;width:auto;max-width:240px;border:0;font-family:${FONT};font-size:18px;font-weight:800;color:${C.white};" />
       </a>`
    : `<table role="presentation" cellpadding="0" cellspacing="0" border="0">
         <tr>
           <td align="center" valign="middle" width="40" height="40" bgcolor="${C.electric}" style="width:40px;height:40px;border-radius:11px;background:${C.electric};background-image:linear-gradient(135deg,${C.electric},${C.cyan});font-family:${FONT};font-size:20px;font-weight:800;color:${C.white};">S</td>
           <td style="padding-left:12px;font-family:${FONT};font-size:18px;font-weight:800;letter-spacing:0.4px;color:${C.white};">SRAVORA <span style="color:${C.aqua};">Technologies</span></td>
         </tr>
       </table>`;

  const badgeHtml = badge
    ? `<span style="display:inline-block;padding:6px 14px;border-radius:999px;background:${b.bg};border:1px solid ${b.border};font-family:${FONT};font-size:11px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:${b.text};">${badge}</span>`
    : "";

  const subtitleHtml = subtitle
    ? `<p style="margin:12px 0 0;font-family:${FONT};font-size:15px;line-height:1.6;color:#B8C4F0;">${escapeHtml(subtitle)}</p>`
    : "";

  const pre = preheader
    ? `<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;mso-hide:all;">${escapeHtml(preheader)}${"&#847;&zwnj;&nbsp;".repeat(40)}</div>`
    : "";

  const glow = `radial-gradient(circle at 92% -8%,rgba(82,107,255,0.60) 0%,rgba(82,107,255,0) 55%),radial-gradient(circle at 0% 115%,rgba(0,175,196,0.32) 0%,rgba(0,175,196,0) 52%)`;
  const bannerBg = bannerUrl
    ? `background:${C.navy};background-image:linear-gradient(rgba(10,18,48,0.74),rgba(10,18,48,0.74)),url('${bannerUrl}');background-size:cover;background-position:center;`
    : `background:${C.navy};background-image:${glow},linear-gradient(135deg,${C.navy} 0%,${C.navyMid} 68%,#2547D0 100%);`;

  const signatureHtml = signature
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:34px 0 0;">
         <tr>
           <td style="padding-top:22px;border-top:1px solid ${C.border};font-family:${FONT};font-size:15px;line-height:1.7;color:${C.text};">
             Best regards,<br/>
             <strong style="color:${C.heading};">Team SRAVORA Technologies</strong><br/>
             <span style="font-size:12px;letter-spacing:0.4px;color:${C.faint};">Ideas. Engineered. Delivered.</span>
           </td>
         </tr>
       </table>`
    : "";

  const footerLinks = [
    siteUrl
      ? `<a href="${siteUrl}" target="_blank" style="color:${C.aqua};text-decoration:none;font-weight:600;">Website</a>`
      : "",
    supportEmail
      ? `<a href="mailto:${supportEmail}" style="color:${C.aqua};text-decoration:none;font-weight:600;">Support</a>`
      : "",
  ]
    .filter(Boolean)
    .join(`&nbsp;&nbsp;<span style="color:#3B4A86;">|</span>&nbsp;&nbsp;`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${title}</title>
  <style>
    @media only screen and (max-width:640px) {
      .px { padding-left:22px !important; padding-right:22px !important; }
      .h1 { font-size:25px !important; }
      .hide-sm { display:none !important; }
      .otp-code { font-size:28px !important; letter-spacing:8px !important; padding:12px 8px 12px 18px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${C.page};-webkit-text-size-adjust:100%;">
  ${pre}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.page}" style="background:${C.page};">
    <tr>
      <td align="center" style="padding:32px 12px 40px;">
        <table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:640px;">
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.card}" style="background:${C.card};border:1px solid ${C.border};border-radius:20px;overflow:hidden;box-shadow:0 18px 50px rgba(10,18,48,0.14);">

                <!-- Top accent -->
                <tr>
                  <td height="5" bgcolor="${C.electric}" style="height:5px;line-height:5px;font-size:0;background:${C.electric};background-image:linear-gradient(90deg,${C.electric},${C.cyan});">&nbsp;</td>
                </tr>

                <!-- Banner -->
                <tr>
                  <td class="px" bgcolor="${C.navy}" ${bannerUrl ? `background="${bannerUrl}"` : ""} style="padding:32px 40px 42px;${bannerBg}">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td valign="middle">${brandHtml}</td>
                        ${bannerRightHtml}
                      </tr>
                    </table>
                    <div style="height:30px;line-height:30px;font-size:0;">&nbsp;</div>
                    <div style="height:1px;line-height:1px;font-size:0;background:#2A3A8C;">&nbsp;</div>
                    <div style="height:30px;line-height:30px;font-size:0;">&nbsp;</div>
                    ${badgeHtml}
                    <h1 class="h1" style="margin:${badge ? "16px" : "0"} 0 0;font-family:${FONT};font-size:31px;line-height:1.22;font-weight:800;letter-spacing:-0.4px;color:${C.white};">${title}</h1>
                    ${subtitleHtml}
                  </td>
                </tr>

                <!-- Body -->
                <tr>
                  <td class="px" style="padding:40px 40px 42px;font-family:${FONT};font-size:15px;line-height:1.75;color:${C.text};">
                    ${bodyHtml}
                    ${signatureHtml}
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td class="px" bgcolor="${C.navyDeep}" style="padding:30px 40px 32px;background:${C.navyDeep};font-family:${FONT};font-size:12px;line-height:1.75;color:#AAB6D3;text-align:center;">
                    <p style="margin:0 0 4px;font-size:15px;font-weight:800;letter-spacing:0.5px;color:${C.white};">SRAVORA <span style="color:${C.aqua};">Technologies</span></p>
                    <p style="margin:0 0 16px;font-size:10px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:#7C8BB8;">Ideas. Engineered. Delivered.</p>
                    ${udyamNumber ? `<p style="margin:0 0 12px;font-size:11px;color:#9AA8CF;">MSME Registered &middot; Udyam Reg. No. ${udyamNumber}</p>` : ""}
                    ${footerLinks ? `<p style="margin:0 0 18px;font-size:13px;">${footerLinks}</p>` : ""}
                    <div style="height:1px;line-height:1px;font-size:0;background:#1B2757;margin:0 0 18px;">&nbsp;</div>
                    <p style="margin:0 0 10px;">SRAVORA Technologies will never ask for your password or one-time code by email, phone or chat.${supportEmail ? ` If something looks suspicious, tell us at <a href="mailto:${supportEmail}" style="color:${C.aqua};text-decoration:underline;">${supportEmail}</a>.` : ""}</p>
                    <p style="margin:0 0 10px;">This is an automated message &mdash; if you weren't expecting it, you can safely ignore it.</p>
                    <p style="margin:0;color:#7C8BB8;">&copy; ${year} SRAVORA Technologies. All rights reserved.</p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ==========================================
// CENTRAL EMAIL SENDER - BREVO (PRIMARY) / RESEND (FALLBACK)
// ==========================================

async function sendViaBrevo({
  to,
  subject,
  html,
  text = "",
  replyTo,
  attachments = [],
}) {
  const apiKey = (process.env.BREVO_API_KEY || "").trim();
  const sender = getBrevoSender();

  if (!sender.email) {
    console.error(
      "[Email] BREVO_SENDER_EMAIL (or EMAIL_FROM with a verified sender) is not configured",
    );
    return {
      sent: false,
      reason: "Brevo sender email is not configured",
    };
  }

  const recipients = (Array.isArray(to) ? to : [to])
    .map((addr) => String(addr || "").trim())
    .filter(Boolean)
    .map((email) => ({ email }));

  if (recipients.length === 0) {
    return { sent: false, reason: "No recipient email provided" };
  }

  const payload = {
    sender,
    to: recipients,
    subject,
    htmlContent: html,
    ...(text ? { textContent: text } : {}),
    ...(replyTo ? { replyTo: { email: String(replyTo).trim() } } : {}),
    // Brevo expects { name, content: <base64 string> }
    ...(attachments.length
      ? {
          attachment: attachments.map((a) => ({
            name: a.filename,
            content: Buffer.isBuffer(a.content)
              ? a.content.toString("base64")
              : a.content,
          })),
        }
      : {}),
  };

  try {
    const res = await fetch(BREVO_API_URL, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify(payload),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      const reason = json?.message || `HTTP ${res.status}`;
      console.error(`[Email] Brevo failed for "${subject}" to ${to}:`, reason);
      return { sent: false, reason };
    }

    console.log(`[Email] Brevo sent successfully: "${subject}" to ${to}`);
    return {
      sent: true,
      messageId: json?.messageId,
    };
  } catch (err) {
    console.error(
      `[Email] Brevo error for "${subject}" to ${to}:`,
      err.message,
    );
    return { sent: false, reason: err.message };
  }
}

// Public entry point for every email the site sends. It delivers the email and
// then counts it towards today's daily limit (shown in the Super Admin console).
export async function sendEmail(args) {
  const result = await deliverEmail(args);
  recordEmailAttempt(args.to, Boolean(result?.sent));
  return result;
}

async function deliverEmail({
  to,
  subject,
  html,
  text = "",
  replyTo,
  attachments = [], // [{ filename, content: Buffer }]
}) {
  if ((process.env.BREVO_API_KEY || "").trim()) {
    return sendViaBrevo({ to, subject, html, text, replyTo, attachments });
  }

  if (!resend) {
    console.error(
      "[Email] Neither BREVO_API_KEY nor RESEND_API_KEY is configured",
    );

    return {
      sent: false,
      reason: "Email provider API key is not configured",
    };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: EMAIL_FROM,
      to,
      ...(replyTo ? { replyTo } : {}),
      ...(attachments.length
        ? {
            attachments: attachments.map((a) => ({
              filename: a.filename,
              content: a.content,
            })),
          }
        : {}),
      subject,
      html,
      text,
    });

    if (error) {
      console.error(
        `[Email] Resend failed for "${subject}" to ${to}:`,
        error.message,
      );

      return {
        sent: false,
        reason: error.message,
      };
    }

    console.log(`[Email] Sent successfully: "${subject}" to ${to}`);

    return {
      sent: true,
      messageId: data?.id,
    };
  } catch (err) {
    console.error(
      `[Email] Resend error for "${subject}" to ${to}:`,
      err.message,
    );

    return {
      sent: false,
      reason: err.message,
    };
  }
}

// ==========================================
// LOGIN OTP EMAIL
// ==========================================

export async function sendLoginOtpEmail(user, otp, ttlMinutes = 10) {
  const safeName = escapeHtml(user.fullName);
  const photo = await resolveAvatarUrl(user);
  const safeOtp = escapeHtml(otp);

  const html = wrapTemplate(
    "Your login verification code",
    `
      ${greeting(user.fullName, photo)}
      ${emailParagraph("Use the 6-digit one-time password (OTP) below to finish signing in to the SRAVORA Technologies portal.")}
      ${otpBox(safeOtp, ttlMinutes)}
      ${emailParagraph(`This code expires in ${strong(`${ttlMinutes} minutes`)}. Enter it on the sign-in screen to continue.`)}
      ${emailNotice("<strong>Didn't try to sign in?</strong> Someone may know your password. Change it right away and never share this code with anyone &mdash; our team will never ask for it.", "warning")}
    `,
    {
      badge: "Security",
      badgeTone: "electric",
      preheader: `Open this email to view your one-time code. It expires in ${ttlMinutes} minutes.`,
    },
  );

  return sendEmail({
    to: user.email,
    subject: "Your SRAVORA Technologies sign-in code",
    html,
    text: `Hello ${user.fullName}, your SRAVORA login OTP is ${otp}. It expires in ${ttlMinutes} minutes. Do not share this code with anyone.`,
  });
}

// ==========================================
// PASSWORD RESET EMAIL
// ==========================================

export async function sendPasswordResetEmail(user, resetUrl) {
  const safeName = escapeHtml(user.fullName);
  const photo = await resolveAvatarUrl(user);
  const safeUrl = escapeHtml(resetUrl);

  const html = wrapTemplate(
    "Reset your password",
    `
      ${greeting(user.fullName, photo)}
      ${emailParagraph("We received a request to reset the password for your SRAVORA Technologies account. Click the button below to choose a new one.")}
      ${emailButton(safeUrl, "Reset Password")}
      ${linkFallback(safeUrl)}
      ${emailNotice(`This link expires in ${strong("15 minutes")}. If you didn't request this change, you can safely ignore this email &mdash; your password won't change.`, "info")}
    `,
    {
      badge: "Security",
      badgeTone: "electric",
      preheader:
        "Use this link within 15 minutes to reset your SRAVORA password.",
    },
  );

  return sendEmail({
    to: user.email,
    subject: "SRAVORA Technologies — Password Reset Request",
    html,
    text: `Hello ${user.fullName}, reset your SRAVORA password (valid for 15 minutes): ${resetUrl}`,
  });
}

// ==========================================
// EMAIL VERIFICATION
// ==========================================

export async function sendVerificationEmail(user, verifyUrl) {
  const safeName = escapeHtml(user.fullName);
  const photo = await resolveAvatarUrl(user);
  const safeUrl = escapeHtml(verifyUrl);

  const html = wrapTemplate(
    "Verify your email address",
    `
      ${greeting(user.fullName, photo)}
      ${emailParagraph("Please confirm your email address to finish setting up your SRAVORA Technologies account.")}
      ${emailButton(safeUrl, "Verify Email", { tone: "cyan" })}
      ${linkFallback(safeUrl)}
      ${emailNotice("This verification link expires in 24 hours.", "info")}
    `,
    {
      badge: "Account",
      preheader: "Confirm your email to activate your SRAVORA account.",
    },
  );

  return sendEmail({
    to: user.email,
    subject: "SRAVORA Technologies — Verify Your Email",
    html,
    text: `Verify your SRAVORA Technologies email: ${verifyUrl}`,
  });
}

// ==========================================
// INTERNSHIP APPLICATION RECEIVED
// ==========================================

export async function sendApplicationReceivedEmail(application) {
  const safeName = escapeHtml(application.applicantName);
  const safeDomain = escapeHtml(application.preferredDomain);
  const safeRef = escapeHtml(application.applicationRefId);

  const html = wrapTemplate(
    "Internship application received",
    `
      ${greeting(application.applicantName)}
      ${emailParagraph(`Thank you for applying to the ${strong(safeDomain)} internship &amp; training programme at SRAVORA Technologies. We've received your application.`)}
      ${emailDetails("Application summary", [
        ["Reference ID", safeRef],
        ["Programme", safeDomain],
        ["Status", "Received"],
      ])}
      ${emailParagraph("Our admissions team will review your profile and share the next steps shortly. Keep your reference ID handy if you need to contact us.")}
    `,
    {
      badge: "Application",
      preheader: `We received your ${application.preferredDomain} application (${application.applicationRefId}).`,
    },
  );

  return sendEmail({
    to: application.email,
    subject: `Application Received (${application.applicationRefId}) — SRAVORA Technologies`,
    html,
    text: `Thank you for applying to ${application.preferredDomain}. Reference ID: ${application.applicationRefId}.`,
  });
}

// ==========================================
// INTERNSHIP APPLICATION STATUS
// ==========================================

export async function sendApplicationStatusEmail(application) {
  const isAccepted = application.applicationStatus === "Accepted";

  const title = isAccepted
    ? "Congratulations! Internship Application Accepted"
    : "Update on Your Internship Application";

  const safeName = escapeHtml(application.applicantName);
  const safeRef = escapeHtml(application.applicationRefId);
  const safeDomain = escapeHtml(application.preferredDomain);
  const safeStatus = escapeHtml(application.applicationStatus);

  const safeRemarks = application.adminRemarks
    ? escapeHtml(application.adminRemarks)
    : "";

  const body = isAccepted
    ? `
      ${greeting(application.applicantName)}
      ${emailParagraph(`Congratulations! Your application for the ${strong(safeDomain)} paid internship &amp; training programme has been ${strong("accepted")}.`)}
      ${emailDetails("Application", [
        ["Reference ID", safeRef],
        ["Programme", safeDomain],
        ["Status", "Accepted"],
      ])}
      ${safeRemarks ? emailNotice(`<strong>Note from our team:</strong><br/>${safeRemarks}`, "success") : ""}
      ${emailParagraph("Our team will complete your enrollment shortly and send your Student Portal login credentials in a separate email.")}
    `
    : `
      ${greeting(application.applicantName)}
      ${emailParagraph(`Thank you for applying for ${strong(safeDomain)}. There's an update on your application.`)}
      ${emailDetails("Application", [
        ["Reference ID", safeRef],
        ["Programme", safeDomain],
        ["Status", safeStatus],
      ])}
      ${safeRemarks ? emailNotice(`<strong>Remarks:</strong><br/>${safeRemarks}`, "info") : ""}
    `;

  return sendEmail({
    to: application.email,
    subject: `${title} (${application.applicationRefId}) — SRAVORA Technologies`,
    html: wrapTemplate(title, body, {
      badge: isAccepted ? "Accepted" : "Status update",
      badgeTone: isAccepted ? "success" : "electric",
      preheader: isAccepted
        ? `Your ${application.preferredDomain} application was accepted.`
        : `Your application status is now ${application.applicationStatus}.`,
    }),
    text: `Your application ${application.applicationRefId} status is now ${application.applicationStatus}.`,
  });
}

// ==========================================
// STUDENT ENROLLMENT EMAIL
// ==========================================

export async function sendStudentEnrollmentEmail(
  student,
  loginUrl,
  {
    temporaryPassword = "",
    programmeTitle = "",
    mentorName = "",
    offerLetterPdf = null, // Buffer; attached to this same email when present
  } = {},
) {
  const safeName = escapeHtml(student.fullName);
  const photo = await resolveAvatarUrl(student);
  const safeStudentId = escapeHtml(student.studentId);
  const safeDomain = escapeHtml(student.internshipDomain);
  const safeProgramme = escapeHtml(programmeTitle || student.internshipDomain);
  const safeEmail = escapeHtml(student.email);
  const safePassword = escapeHtml(temporaryPassword);
  const safeMentor = escapeHtml(mentorName);
  const safeLoginUrl = escapeHtml(loginUrl);

  const startStr = formatDate(student.startDate);
  const endStr = formatDate(student.endDate);

  const credentialsBlock = temporaryPassword
    ? `
      ${emailDetails(
        "Your Student Portal login",
        [
          [
            "Portal URL",
            `<a href="${safeLoginUrl}" style="color:${EMAIL_LINK_COLOR};text-decoration:none;">${safeLoginUrl}</a>`,
          ],
          ["Login email", safeEmail],
          [
            "Temporary password",
            `<span style="display:inline-block;padding:3px 10px;background:${C.border};border-radius:6px;font-family:${MONO};font-size:14px;color:${C.heading};">${safePassword}</span>`,
          ],
        ],
        { accent: C.electric },
      )}
      ${emailNotice("For your security, sign in and change your password immediately from your dashboard.", "warning")}
    `
    : "";

  const html = wrapTemplate(
    "You're officially enrolled!",
    `
      ${greeting(student.fullName, photo)}
      ${emailParagraph(`Congratulations! You have been ${strong("successfully enrolled")} in the ${strong(safeProgramme)} internship &amp; training programme at SRAVORA Technologies.`)}
      ${emailDetails("Enrollment details", [
        ["Student ID", safeStudentId],
        ["Programme", safeProgramme],
        ["Domain", safeDomain],
        ["Assigned mentor", safeMentor],
        ["Start date", startStr ? escapeHtml(startStr) : ""],
        ["End date", endStr ? escapeHtml(endStr) : ""],
      ])}
      ${offerLetterPdf ? emailNotice(`<strong>Your offer letter is attached.</strong> Please find your official internship offer letter (PDF) attached to this email &mdash; keep it for your records.`, "info") : ""}
      ${credentialsBlock}
      ${emailParagraph("From your Student Portal you can track milestones, submit tasks, view mentor feedback, and download your official certificate on completion.")}
      ${emailButton(safeLoginUrl, "Open Student Portal", { tone: "cyan" })}
    `,
    {
      badge: "Enrollment",
      badgeTone: "success",
      preheader: `Welcome aboard! Your Student ID is ${student.studentId}.`,
    },
  );

  const plainText = [
    `Hello ${student.fullName},`,
    `Congratulations! You have successfully enrolled in ${programmeTitle || student.internshipDomain} at SRAVORA Technologies.`,
    `Student ID: ${student.studentId}`,
    `Domain: ${student.internshipDomain}`,
    mentorName ? `Assigned Mentor: ${mentorName}` : "",
    startStr ? `Start Date: ${startStr}` : "",
    endStr ? `End Date: ${endStr}` : "",
    `Login URL: ${loginUrl}`,
    `Login Email: ${student.email}`,
    temporaryPassword ? `Temporary Password: ${temporaryPassword}` : "",
    temporaryPassword
      ? "Please sign in and change your password immediately."
      : "",
    offerLetterPdf
      ? "Your internship offer letter (PDF) is attached to this email."
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  return sendEmail({
    to: student.email,
    subject: offerLetterPdf
      ? `Enrollment Confirmed, Offer Letter & Login Credentials (${student.studentId}) — SRAVORA Technologies`
      : `Enrollment Confirmed & Login Credentials (${student.studentId}) — SRAVORA Technologies`,
    html,
    text: plainText,
    attachments: offerLetterPdf
      ? [
          {
            filename: `SRAVORA_Offer_Letter_${student.studentId}.pdf`,
            content: offerLetterPdf,
          },
        ]
      : [],
  });
}

// ==========================================
// CAREER APPLICATION STATUS
// ==========================================

export async function sendCareerApplicationStatusEmail(application) {
  const safeName = escapeHtml(application.applicantName);
  const safeRole = escapeHtml(application.role);
  const safeRef = escapeHtml(application.applicationRefId);

  const safeRemarks = application.adminRemarks
    ? escapeHtml(application.adminRemarks)
    : "";

  let title = "Update on Your Career Application";
  let subject = `Application Update (${application.applicationRefId}) — ${application.role}`;
  let bodyHtml = "";
  let plainText = "";
  let badge = "Status update";
  let badgeTone = "electric";
  let preheader = `Your application status is now ${application.status}.`;

  if (application.status === "Hired") {
    title = `Congratulations! Selected for ${safeRole}`;
    subject = `Congratulations! Selected for ${application.role} (${application.applicationRefId}) — SRAVORA Technologies`;
    badge = "Selected";
    badgeTone = "success";
    preheader = `You've been selected for the ${application.role} role.`;

    bodyHtml = `
      ${greeting(application.applicantName)}
      ${emailParagraph(`${strong("Congratulations!")} We're delighted to let you know your application has been accepted and you've been selected for the full-time ${strong(safeRole)} role at SRAVORA Technologies.`)}
      ${emailDetails("Application", [
        ["Reference ID", safeRef],
        ["Role", safeRole],
        ["Status", "Selected"],
      ])}
      ${safeRemarks ? emailNotice(`<strong>Hiring team note:</strong><br/>${safeRemarks}`, "success") : ""}
      ${emailParagraph("Our HR &amp; leadership team will reach out shortly with your formal offer letter, onboarding schedule, and next steps.")}
      ${emailParagraph(strong("Welcome to SRAVORA Technologies!"))}
    `;

    plainText = `Congratulations ${application.applicantName}! You have been selected for the full-time ${application.role} role at SRAVORA Technologies (Ref: ${application.applicationRefId}). Our team will reach out shortly with offer and onboarding details.`;
  } else if (application.status === "Shortlisted") {
    title = `You've been shortlisted — ${safeRole}`;
    subject = `Application Shortlisted (${application.applicationRefId}) — ${application.role}`;
    badge = "Shortlisted";
    badgeTone = "cyan";
    preheader = `Good news — you're shortlisted for ${application.role}.`;

    bodyHtml = `
      ${greeting(application.applicantName)}
      ${emailParagraph(`Good news! Your application for the ${strong(safeRole)} role at SRAVORA Technologies has been ${strong("shortlisted")}.`)}
      ${emailDetails("Application", [
        ["Reference ID", safeRef],
        ["Role", safeRole],
        ["Status", "Shortlisted"],
      ])}
      ${safeRemarks ? emailNotice(`<strong>Remarks:</strong><br/>${safeRemarks}`, "info") : ""}
      ${emailParagraph("Our hiring team will contact you shortly to schedule the next round of discussions.")}
    `;

    plainText = `Hello ${application.applicantName}, your application (${application.applicationRefId}) for ${application.role} has been shortlisted. Our team will contact you soon.`;
  } else {
    title = `Update on your application — ${safeRole}`;

    bodyHtml = `
      ${greeting(application.applicantName)}
      ${emailParagraph(`Thank you for applying for the ${strong(safeRole)} position at SRAVORA Technologies. There's an update on your application.`)}
      ${emailDetails("Application", [
        ["Reference ID", safeRef],
        ["Role", safeRole],
        ["Status", escapeHtml(application.status)],
      ])}
      ${safeRemarks ? emailNotice(`<strong>Remarks:</strong><br/>${safeRemarks}`, "info") : ""}
      ${emailParagraph("We appreciate your interest in SRAVORA Technologies and wish you the very best.")}
    `;

    plainText = `Hello ${application.applicantName}, your career application (${application.applicationRefId}) for ${application.role} status is now: ${application.status}.`;
  }

  return sendEmail({
    to: application.email,
    subject,
    html: wrapTemplate(title, bodyHtml, { badge, badgeTone, preheader }),
    text: plainText,
  });
}

// ==========================================
// CERTIFICATE ISSUED
// ==========================================

export async function sendCertificateIssuedEmail(student, certificate) {
  const safeName = escapeHtml(student.fullName);
  const photo = await resolveAvatarUrl(student);
  const safeTitle = escapeHtml(certificate.programmeTitle);
  const safeCertId = escapeHtml(certificate.certificateId);
  const safeDomain = escapeHtml(certificate.internshipDomain);
  const safeUrl = escapeHtml(certificate.verificationUrl);

  const html = wrapTemplate(
    "Your certificate is ready",
    `
      ${greeting(student.fullName, photo)}
      ${emailParagraph(`Congratulations on completing ${strong(safeTitle)}! Your official completion certificate has been issued by SRAVORA Technologies.`)}
      ${emailDetails("Certificate", [
        [
          "Certificate ID",
          `<span style="font-family:${MONO};">${safeCertId}</span>`,
        ],
        ["Programme", safeTitle],
        ["Domain", safeDomain],
      ])}
      ${emailButton(safeUrl, "Verify Certificate")}
      ${emailParagraph("You can also download the official PDF anytime from your Student Dashboard.")}
    `,
    {
      badge: "Certificate",
      badgeTone: "success",
      preheader: `Your certificate ${certificate.certificateId} has been issued.`,
    },
  );

  return sendEmail({
    to: student.email,
    subject: `Certificate Issued (${certificate.certificateId}) — SRAVORA Technologies`,
    html,
    text: `Your certificate ${certificate.certificateId} has been issued. Verify at: ${certificate.verificationUrl}`,
  });
}

// ==========================================
// CERTIFICATE REVOKED
// ==========================================

export async function sendCertificateRevokedEmail(student, certificate) {
  const photo = await resolveAvatarUrl(student);

  const html = wrapTemplate(
    "Certificate revocation notice",
    `
      ${greeting(student.fullName, photo)}
      ${emailParagraph(`This is to let you know that certificate ${strong(escapeHtml(certificate.certificateId))} has been revoked by SRAVORA Technologies.`)}
      ${emailNotice(`<strong>Reason:</strong><br/>${escapeHtml(certificate.revocationReason)}`, "danger")}
      ${emailParagraph("If you believe this is a mistake, please contact our administration team and we'll look into it.")}
    `,
    {
      badge: "Notice",
      badgeTone: "danger",
      preheader: `Certificate ${certificate.certificateId} has been revoked.`,
    },
  );

  return sendEmail({
    to: student.email,
    subject: `Certificate Revoked (${certificate.certificateId}) — SRAVORA Technologies`,
    html,
    text: `Certificate ${certificate.certificateId} has been revoked. Reason: ${certificate.revocationReason}`,
  });
}

// ==========================================
// CONTACT ENQUIRY EMAILS
// ==========================================

export async function sendContactEnquiryEmails(enquiry) {
  const safeEmail = escapeHtml(enquiry.email);

  const adminHtml = wrapTemplate(
    `New website enquiry`,
    `
      ${emailDetails("Enquiry details", [
        ["Reference ID", escapeHtml(enquiry.enquiryRefId)],
        ["Name", escapeHtml(enquiry.name)],
        [
          "Email",
          `<a href="mailto:${safeEmail}" style="color:${EMAIL_LINK_COLOR};text-decoration:none;">${safeEmail}</a>`,
        ],
        ["Phone", escapeHtml(enquiry.phone || "Not provided")],
        ["Service", escapeHtml(enquiry.service)],
      ])}
      ${emailParagraph(strong("Message"))}
      ${emailMessageBox(escapeHtml(enquiry.message))}
      ${emailNotice("Reply to this email to respond directly to the sender.", "info")}
    `,
    {
      badge: "New enquiry",
      badgeTone: "electric",
      signature: false,
      preheader: `${enquiry.name} enquired about ${enquiry.service}.`,
    },
  );

  const visitorHtml = wrapTemplate(
    "We received your enquiry",
    `
      ${greeting(enquiry.name)}
      ${emailParagraph(`Thank you for reaching out to SRAVORA Technologies regarding ${strong(escapeHtml(enquiry.service))}.`)}
      ${emailDetails("Your enquiry", [
        ["Reference ID", escapeHtml(enquiry.enquiryRefId)],
        ["Service", escapeHtml(enquiry.service)],
      ])}
      ${emailParagraph(`Our team will review your message and reply to ${strong(safeEmail)} with next steps.`)}
    `,
    {
      badge: "Enquiry",
      preheader: `We got your message (${enquiry.enquiryRefId}). We'll be in touch soon.`,
    },
  );

  const [adminResult, visitorResult] = await Promise.all([
    sendEmail({
      to: env.smtp.adminEmail,
      replyTo: enquiry.email,
      subject: `New Enquiry (${enquiry.enquiryRefId}) — ${enquiry.name}`,
      html: adminHtml,
      text: `New enquiry from ${enquiry.name} (${enquiry.email}) for ${enquiry.service}: ${enquiry.message}`,
    }),

    sendEmail({
      to: enquiry.email,
      subject: `Enquiry Received (${enquiry.enquiryRefId}) — SRAVORA Technologies`,
      html: visitorHtml,
      text: `Thank you for contacting SRAVORA Technologies. Reference ID: ${enquiry.enquiryRefId}.`,
    }),
  ]);

  return {
    adminEmailSent: adminResult.sent,
    visitorEmailSent: visitorResult.sent,
  };
}

export { wrapTemplate };
