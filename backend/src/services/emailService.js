import { Resend } from "resend";
import { env } from "../config/env.js";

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

function escapeHtml(value) {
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

function wrapTemplate(title, bodyHtml) {
  return `
    <div style="background:#05070C;color:#FFFFFF;font-family:Arial,sans-serif;padding:32px 16px;">
      <div style="max-width:600px;margin:0 auto;background:#0C1220;border:1px solid #1E293B;border-radius:16px;overflow:hidden;">
        <div style="padding:24px 28px;border-bottom:1px solid #1E293B;background:linear-gradient(90deg,#0C1220,#111B33);">
          <span style="font-size:18px;font-weight:800;letter-spacing:0.5px;color:#FFFFFF;">
            SRAVORA <span style="color:#00AFC4;">Technologies</span>
          </span>
        </div>

        <div style="padding:28px;">
          <h1 style="margin:0 0 16px;font-size:20px;color:#FFFFFF;">${title}</h1>
          <div style="font-size:14px;line-height:1.65;color:#CBD5E1;">
            ${bodyHtml}
          </div>
        </div>

        <div style="padding:16px 28px;border-top:1px solid #1E293B;font-size:12px;color:#64748B;">
          SRAVORA Technologies · Ideas. Engineered. Delivered.
        </div>
      </div>
    </div>
  `;
}

// ==========================================
// CENTRAL EMAIL SENDER - BREVO (PRIMARY) / RESEND (FALLBACK)
// ==========================================

async function sendViaBrevo({ to, subject, html, text = "", replyTo }) {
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

export async function sendEmail({ to, subject, html, text = "", replyTo }) {
  if ((process.env.BREVO_API_KEY || "").trim()) {
    return sendViaBrevo({ to, subject, html, text, replyTo });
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
  const safeOtp = escapeHtml(otp);

  const html = wrapTemplate(
    "Your Login Verification Code",
    `
      <p>Hello ${safeName},</p>
      <p>Use the 6-digit One-Time Password (OTP) below to complete your sign-in to the SRAVORA Technologies portal:</p>

      <div style="margin:24px 0;padding:18px;background:#05070C;border:1px solid #334155;border-radius:12px;text-align:center;">
        <span style="display:inline-block;font-size:32px;font-weight:800;letter-spacing:8px;color:#00AFC4;font-family:monospace;">
          ${safeOtp}
        </span>
      </div>

      <p>This code expires in <strong>${ttlMinutes} minutes</strong>.</p>
      <p style="font-size:12px;color:#94A3B8;">
        If you did not attempt to sign in, someone may have entered your password. Please change your password immediately and do not share this OTP with anyone.
      </p>
    `,
  );

  return sendEmail({
    to: user.email,
    subject: `${otp} is your SRAVORA Technologies Login OTP`,
    html,
    text: `Hello ${user.fullName}, your SRAVORA login OTP is ${otp}. It expires in ${ttlMinutes} minutes. Do not share this code with anyone.`,
  });
}

// ==========================================
// PASSWORD RESET EMAIL
// ==========================================

export async function sendPasswordResetEmail(user, resetUrl) {
  const safeName = escapeHtml(user.fullName);
  const safeUrl = escapeHtml(resetUrl);

  const html = wrapTemplate(
    "Reset Your Password",
    `
      <p>Hello ${safeName},</p>
      <p>We received a request to reset the password for your SRAVORA Technologies account.</p>

      <p style="margin:24px 0;">
        <a href="${safeUrl}" style="display:inline-block;background:#526BFF;color:#FFFFFF;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px;">
          Reset Password
        </a>
      </p>

      <p style="font-size:12px;color:#94A3B8;word-break:break-all;">
        Or copy and paste this link in your browser:<br/>${safeUrl}
      </p>

      <p>This link expires in <strong>15 minutes</strong>. If you did not request this change, you can safely ignore this email.</p>
    `,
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
  const safeUrl = escapeHtml(verifyUrl);

  const html = wrapTemplate(
    "Verify Your Email Address",
    `
      <p>Hello ${safeName},</p>
      <p>Please verify your email address for your SRAVORA Technologies account.</p>

      <p style="margin:24px 0;">
        <a href="${safeUrl}" style="display:inline-block;background:#00AFC4;color:#05070C;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px;">
          Verify Email
        </a>
      </p>

      <p>This verification link expires in 24 hours.</p>
    `,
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
    "Internship Application Received",
    `
      <p>Hello ${safeName},</p>
      <p>Thank you for applying to the <strong>${safeDomain}</strong> internship &amp; training programme at SRAVORA Technologies.</p>
      <p><strong>Reference ID:</strong> ${safeRef}</p>
      <p>Our admissions team will review your profile and share the next steps shortly.</p>
    `,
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

  const safeRemarks = application.adminRemarks
    ? escapeHtml(application.adminRemarks)
    : "";

  const body = isAccepted
    ? `
      <p>Hello ${safeName},</p>
      <p>Congratulations! Your application (<strong>${safeRef}</strong>) for the <strong>${safeDomain}</strong> paid internship &amp; training programme has been <strong>accepted</strong>.</p>
      ${safeRemarks ? `<p><strong>Remarks:</strong> ${safeRemarks}</p>` : ""}
      <p>Our team will complete your enrollment shortly and send your Student Portal login credentials in a separate email.</p>
    `
    : `
      <p>Hello ${safeName},</p>
      <p>Thank you for applying for <strong>${safeDomain}</strong> (${safeRef}).</p>
      <p>Your application status has been updated to: <strong>${escapeHtml(application.applicationStatus)}</strong>.</p>
      ${safeRemarks ? `<p><strong>Remarks:</strong> ${safeRemarks}</p>` : ""}
    `;

  return sendEmail({
    to: application.email,
    subject: `${title} (${application.applicationRefId}) — SRAVORA Technologies`,
    html: wrapTemplate(title, body),
    text: `Your application ${application.applicationRefId} status is now ${application.applicationStatus}.`,
  });
}

// ==========================================
// STUDENT ENROLLMENT EMAIL
// ==========================================

export async function sendStudentEnrollmentEmail(
  student,
  loginUrl,
  { temporaryPassword = "", programmeTitle = "", mentorName = "" } = {},
) {
  const safeName = escapeHtml(student.fullName);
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
      <div style="margin:20px 0;padding:16px 18px;background:#05070C;border:1px solid #334155;border-radius:10px;">
        <p style="margin:0 0 10px;font-weight:700;color:#00AFC4;">Your Student Portal Login Credentials</p>
        <p style="margin:4px 0;"><strong>Portal URL:</strong> <a href="${safeLoginUrl}" style="color:#60A5FA;">${safeLoginUrl}</a></p>
        <p style="margin:4px 0;"><strong>Login Email:</strong> ${safeEmail}</p>
        <p style="margin:4px 0;"><strong>Temporary Password:</strong> <code style="background:#1E293B;color:#FFFFFF;padding:2px 8px;border-radius:4px;font-size:13px;">${safePassword}</code></p>
        <p style="margin:10px 0 0;font-size:12px;color:#94A3B8;">For your security, please sign in and change your password immediately from your dashboard.</p>
      </div>
    `
    : "";

  const html = wrapTemplate(
    "You Have Successfully Enrolled!",
    `
      <p>Hello ${safeName},</p>
      <p>Congratulations! You have been <strong>successfully enrolled</strong> in the <strong>${safeProgramme}</strong> internship &amp; training programme at SRAVORA Technologies.</p>

      <div style="margin:18px 0;padding:16px 18px;background:#05070C;border:1px solid #1E293B;border-radius:10px;">
        <p style="margin:0 0 8px;font-weight:700;color:#FFFFFF;">Enrollment Details</p>
        <p style="margin:4px 0;"><strong>Student ID:</strong> ${safeStudentId}</p>
        <p style="margin:4px 0;"><strong>Programme:</strong> ${safeProgramme}</p>
        <p style="margin:4px 0;"><strong>Domain:</strong> ${safeDomain}</p>
        ${safeMentor ? `<p style="margin:4px 0;"><strong>Assigned Mentor:</strong> ${safeMentor}</p>` : ""}
        ${startStr ? `<p style="margin:4px 0;"><strong>Start Date:</strong> ${escapeHtml(startStr)}</p>` : ""}
        ${endStr ? `<p style="margin:4px 0;"><strong>End Date:</strong> ${escapeHtml(endStr)}</p>` : ""}
      </div>

      ${credentialsBlock}

      <p>From your Student Portal, you can track milestones, submit tasks, view mentor feedback, and download your official certificate upon completion.</p>

      <p style="margin:24px 0;">
        <a href="${safeLoginUrl}" style="display:inline-block;background:#00AFC4;color:#05070C;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px;">
          Open Student Portal
        </a>
      </p>
    `,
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
  ]
    .filter(Boolean)
    .join("\n");

  return sendEmail({
    to: student.email,
    subject: `Enrollment Confirmed & Login Credentials (${student.studentId}) — SRAVORA Technologies`,
    html,
    text: plainText,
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

  if (application.status === "Hired") {
    title = `Congratulations! Selected for ${safeRole}`;
    subject = `Congratulations! Selected for ${application.role} (${application.applicationRefId}) — SRAVORA Technologies`;

    bodyHtml = `
      <p>Hello ${safeName},</p>
      <p><strong>Congratulations!</strong> We are delighted to inform you that your application has been accepted and you have been selected for the full-time <strong>${safeRole}</strong> role at SRAVORA Technologies.</p>
      <p><strong>Application Reference ID:</strong> ${safeRef}</p>
      ${safeRemarks ? `<p><strong>Hiring Team Note:</strong> ${safeRemarks}</p>` : ""}
      <p>Our HR &amp; leadership team will reach out shortly with your formal offer letter, onboarding schedule, and next steps.</p>
      <p>Welcome to SRAVORA Technologies!</p>
    `;

    plainText = `Congratulations ${application.applicantName}! You have been selected for the full-time ${application.role} role at SRAVORA Technologies (Ref: ${application.applicationRefId}). Our team will reach out shortly with offer and onboarding details.`;
  } else if (application.status === "Shortlisted") {
    title = `You Have Been Shortlisted — ${safeRole}`;
    subject = `Application Shortlisted (${application.applicationRefId}) — ${application.role}`;

    bodyHtml = `
      <p>Hello ${safeName},</p>
      <p>Good news! Your application (<strong>${safeRef}</strong>) for the <strong>${safeRole}</strong> role at SRAVORA Technologies has been <strong>shortlisted</strong>.</p>
      ${safeRemarks ? `<p><strong>Remarks:</strong> ${safeRemarks}</p>` : ""}
      <p>Our hiring team will contact you shortly to schedule the next round of discussions.</p>
    `;

    plainText = `Hello ${application.applicantName}, your application (${application.applicationRefId}) for ${application.role} has been shortlisted. Our team will contact you soon.`;
  } else {
    title = `Update on Your Application — ${safeRole}`;

    bodyHtml = `
      <p>Hello ${safeName},</p>
      <p>Thank you for applying for the <strong>${safeRole}</strong> position at SRAVORA Technologies (<strong>${safeRef}</strong>).</p>
      <p>Your application status has been updated to: <strong>${escapeHtml(application.status)}</strong>.</p>
      ${safeRemarks ? `<p><strong>Remarks:</strong> ${safeRemarks}</p>` : ""}
      <p>We appreciate your interest in SRAVORA Technologies and wish you the very best.</p>
    `;

    plainText = `Hello ${application.applicantName}, your career application (${application.applicationRefId}) for ${application.role} status is now: ${application.status}.`;
  }

  return sendEmail({
    to: application.email,
    subject,
    html: wrapTemplate(title, bodyHtml),
    text: plainText,
  });
}

// ==========================================
// CERTIFICATE ISSUED
// ==========================================

export async function sendCertificateIssuedEmail(student, certificate) {
  const safeName = escapeHtml(student.fullName);
  const safeTitle = escapeHtml(certificate.programmeTitle);
  const safeCertId = escapeHtml(certificate.certificateId);
  const safeDomain = escapeHtml(certificate.internshipDomain);
  const safeUrl = escapeHtml(certificate.verificationUrl);

  const html = wrapTemplate(
    "Official Internship Certificate Issued",
    `
      <p>Hello ${safeName},</p>
      <p>Your official completion certificate for <strong>${safeTitle}</strong> has been issued by SRAVORA Technologies.</p>
      <p><strong>Certificate ID:</strong> ${safeCertId}</p>
      <p><strong>Domain:</strong> ${safeDomain}</p>

      <p style="margin:24px 0;">
        <a href="${safeUrl}" style="display:inline-block;background:#526BFF;color:#FFFFFF;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px;">
          Verify Certificate
        </a>
      </p>

      <p>You can also download the official PDF from your Student Dashboard.</p>
    `,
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
  const html = wrapTemplate(
    "Certificate Revocation Notice",
    `
      <p>Hello ${escapeHtml(student.fullName)},</p>
      <p>This is to notify you that certificate <strong>${escapeHtml(certificate.certificateId)}</strong> has been revoked by SRAVORA Technologies.</p>
      <p><strong>Reason:</strong> ${escapeHtml(certificate.revocationReason)}</p>
      <p>If you believe this is in error, please contact our administration team.</p>
    `,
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
  const adminHtml = wrapTemplate(
    `New Website Enquiry (${escapeHtml(enquiry.enquiryRefId)})`,
    `
      <p><strong>Name:</strong> ${escapeHtml(enquiry.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(enquiry.email)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(enquiry.phone || "Not provided")}</p>
      <p><strong>Service:</strong> ${escapeHtml(enquiry.service)}</p>
      <p><strong>Message:</strong></p>
      <p style="white-space:pre-line;background:#05070C;padding:14px;border-radius:8px;border:1px solid #1E293B;">
        ${escapeHtml(enquiry.message)}
      </p>
    `,
  );

  const visitorHtml = wrapTemplate(
    "We Received Your Enquiry",
    `
      <p>Hello ${escapeHtml(enquiry.name)},</p>
      <p>Thank you for reaching out to SRAVORA Technologies regarding <strong>${escapeHtml(enquiry.service)}</strong>.</p>
      <p><strong>Reference ID:</strong> ${escapeHtml(enquiry.enquiryRefId)}</p>
      <p>Our team will review your message and reply to ${escapeHtml(enquiry.email)} with next steps.</p>
    `,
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
