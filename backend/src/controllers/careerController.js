import path from "path";
import { CareerApplication } from "../models/CareerApplication.js";
import { CareerOpening } from "../models/CareerOpening.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";
import { generateUniqueModelId } from "../utils/idGenerator.js";
import {
  sendEmail,
  wrapTemplate,
  escapeHtml,
  emailDetails,
  emailParagraph,
  emailMessageBox,
  emailNotice,
  emailStrong,
  EMAIL_LINK_COLOR,
  sendCareerApplicationStatusEmail,
} from "../services/emailService.js";
import { recordAudit } from "../services/auditService.js";
import {
  uploadBufferToCloudinary,
  getSignedDocumentUrl,
} from "../services/uploadService.js";

import { ADMIN_PERMISSIONS } from "../constants/roles.js";
import { notifyAdminsByPermission } from "../services/notificationService.js";

// ---------- Public & Admin Full-Time Openings ----------

export const listPublicCareerOpenings = asyncHandler(async (_req, res) => {
  const openings = await CareerOpening.find({ isActive: true })
    .select(
      "title type location summary responsibilities requirements createdAt",
    )
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, "Active career openings fetched", { openings });
});

export const listCareerOpenings = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    allowedSortFields: ["createdAt", "title", "location"],
  });

  const filter = {};
  if (req.query.isActive !== undefined) {
    filter.isActive = req.query.isActive === "true";
  }

  const [openings, total] = await Promise.all([
    CareerOpening.find(filter).sort(sort).skip(skip).limit(limit),
    CareerOpening.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Career openings fetched",
    { openings },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const createCareerOpening = asyncHandler(async (req, res) => {
  const opening = await CareerOpening.create({
    ...req.body,
    createdBy: req.user._id,
    updatedBy: req.user._id,
  });

  await recordAudit({
    actor: req.user,
    action: "CAREER_OPENING_CREATED",
    targetType: "CareerOpening",
    targetId: opening._id,
    details: { title: opening.title, location: opening.location },
    req,
  });

  return sendSuccess(res, 201, "Career opening created", { opening });
});

export const deleteCareerApplication = asyncHandler(async (req, res) => {
  const application = await CareerApplication.findByIdAndDelete(req.params.id);
  if (!application) {
    throw new ApiError(404, "Career application not found.");
  }

  await recordAudit({
    actor: req.user,
    action: "CAREER_APPLICATION_DELETED",
    targetType: "CareerApplication",
    targetId: application._id,
    details: {
      applicationRefId: application.applicationRefId,
      applicantName: application.applicantName,
    },
    req,
  });

  return sendSuccess(res, 200, "Career application deleted");
});

export const updateCareerOpening = asyncHandler(async (req, res) => {
  const opening = await CareerOpening.findByIdAndUpdate(
    req.params.id,
    { $set: { ...req.body, updatedBy: req.user._id } },
    { new: true, runValidators: true },
  );

  if (!opening) {
    throw new ApiError(404, "Career opening not found.");
  }

  await recordAudit({
    actor: req.user,
    action: "CAREER_OPENING_UPDATED",
    targetType: "CareerOpening",
    targetId: opening._id,
    details: { updatedFields: Object.keys(req.body) },
    req,
  });

  return sendSuccess(res, 200, "Career opening updated", { opening });
});

export const deleteCareerOpening = asyncHandler(async (req, res) => {
  const opening = await CareerOpening.findByIdAndDelete(req.params.id);
  if (!opening) {
    throw new ApiError(404, "Career opening not found.");
  }

  await recordAudit({
    actor: req.user,
    action: "CAREER_OPENING_DELETED",
    targetType: "CareerOpening",
    targetId: opening._id,
    details: { title: opening.title },
    req,
  });

  return sendSuccess(res, 200, "Career opening deleted");
});

// ---------- Full-Time Career Applications ----------

export const submitCareerApplication = asyncHandler(async (req, res) => {
  if (req.body.website) {
    throw new ApiError(400, "Spam detection triggered.");
  }

  // Resume is required (PDF, DOC or DOCX, max 5 MB - enforced by the upload middleware).
  const resumeFile = req.file;
  if (!resumeFile) {
    throw new ApiError(400, "Resume file is required (PDF, DOC, or DOCX).");
  }

  const uploadedResume = await uploadBufferToCloudinary(resumeFile.buffer, {
    folder: "sravora/career-resumes",
    resourceType: "raw",
    accessType: "authenticated",
    publicIdPrefix: "career-resume",
    extension: path.extname(resumeFile.originalname || "").toLowerCase(),
  });

  const applicationRefId = await generateUniqueModelId(
    CareerApplication,
    "applicationRefId",
    "CAR",
    6,
  );

  const application = await CareerApplication.create({
    applicationRefId,
    applicantName: req.body.name,
    email: req.body.email,
    phone: req.body.phone || "",
    role: req.body.role,
    portfolioLink: req.body.link || "",
    skills: req.body.skills,
    resumeUrl: uploadedResume.url,
    resumePublicId: uploadedResume.publicId,
    resumeOriginalName: resumeFile.originalname || "",
    message: req.body.message,
    status: "Pending",
  });

  const safeEmail = escapeHtml(application.email);
  const safeLink = /^https?:\/\//i.test(application.portfolioLink || "")
    ? escapeHtml(application.portfolioLink)
    : "";

  const adminHtml = wrapTemplate(
    `New career application`,
    `
      ${emailDetails("Applicant", [
        ["Reference ID", escapeHtml(application.applicationRefId)],
        ["Name", escapeHtml(application.applicantName)],
        [
          "Email",
          `<a href="mailto:${safeEmail}" style="color:${EMAIL_LINK_COLOR};text-decoration:none;">${safeEmail}</a>`,
        ],
        ["Phone", escapeHtml(application.phone || "Not provided")],
        ["Role", escapeHtml(application.role)],
        ["Technical skills", escapeHtml(application.skills)],
        ["Resume", escapeHtml(application.resumeOriginalName || "Uploaded")],
        [
          "Link",
          safeLink
            ? `<a href="${safeLink}" style="color:${EMAIL_LINK_COLOR};text-decoration:none;">${safeLink}</a>`
            : "",
        ],
      ])}
      ${emailParagraph(emailStrong("About the applicant"))}
      ${emailMessageBox(escapeHtml(application.message))}
      ${emailNotice("Reply to this email to respond directly to the applicant.", "info")}
    `,
    {
      badge: "New application",
      badgeTone: "electric",
      signature: false,
      preheader: `${application.applicantName} applied for ${application.role}.`,
    },
  );

  const applicantHtml = wrapTemplate(
    "Career application received",
    `
      ${emailParagraph(emailStrong(`Dear ${escapeHtml(application.applicantName)},`))}
      ${emailParagraph(`Thank you for applying for the ${emailStrong(escapeHtml(application.role))} role at SRAVORA Technologies. We've received your application.`)}
      ${emailDetails("Application summary", [
        ["Reference ID", escapeHtml(application.applicationRefId)],
        ["Role", escapeHtml(application.role)],
        ["Status", "Received"],
      ])}
      ${emailParagraph(`Our hiring team will review your profile and reach out to ${emailStrong(safeEmail)} if there is a fit.`)}
    `,
    {
      badge: "Application",
      preheader: `We received your application for ${application.role} (${application.applicationRefId}).`,
    },
  );

  const [adminMail, applicantMail] = await Promise.all([
    sendEmail({
      to: env.smtp.adminEmail,
      replyTo: application.email,
      subject: `Career Application (${application.applicationRefId}) — ${application.role}`,
      html: adminHtml,
      text: `New career application from ${application.applicantName} (${application.email}) for ${application.role}.`,
    }),
    sendEmail({
      to: application.email,
      subject: `Application Received (${application.applicationRefId}) — SRAVORA Technologies`,
      html: applicantHtml,
      text: `Thank you for applying to SRAVORA Technologies. Reference ID: ${application.applicationRefId}.`,
    }),
  ]);

  await notifyAdminsByPermission(ADMIN_PERMISSIONS.MANAGE_APPLICATIONS, {
    title: "New Career Application",
    message: `${application.applicantName} applied for ${application.role} (${application.applicationRefId}).`,
    type: "career",
    linkTab: "careers",
    metadata: { careerApplicationId: application._id },
  });

  return sendSuccess(res, 201, "Career application submitted successfully", {
    application: {
      applicationRefId: application.applicationRefId,
      applicantName: application.applicantName,
      role: application.role,
      status: application.status,
      createdAt: application.createdAt,
    },
    emailDelivery: {
      adminEmailSent: adminMail.sent,
      applicantEmailSent: applicantMail.sent,
    },
  });
});

const CAREER_RESUME_MIME = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

// Admin-only: streams the applicant's private resume (view inline or download).
export const streamCareerApplicationResume = asyncHandler(async (req, res) => {
  const application = await CareerApplication.findById(req.params.id);
  if (!application) {
    throw new ApiError(404, "Career application not found.");
  }
  if (!application.resumePublicId) {
    throw new ApiError(404, "No resume was uploaded for this application.");
  }

  const mode = req.query.mode === "view" ? "view" : "download";
  const ext =
    path
      .extname(application.resumeOriginalName || application.resumePublicId)
      .replace(".", "")
      .toLowerCase() || "pdf";

  const signedUrl = getSignedDocumentUrl(application.resumePublicId, {
    resourceType: "raw",
    type: "authenticated",
    expiresInSeconds: 120,
    attachment: false,
    extension: ext,
  });
  if (!signedUrl) {
    throw new ApiError(503, "Resume storage link is unavailable.");
  }

  const upstream = await fetch(signedUrl);
  if (!upstream.ok) {
    throw new ApiError(502, "Failed to retrieve resume from document storage.");
  }

  const buffer = Buffer.from(await upstream.arrayBuffer());
  const safeName = (
    application.resumeOriginalName || `${application.applicationRefId}.${ext}`
  ).replace(/["\r\n]/g, "");

  res.setHeader(
    "Content-Type",
    CAREER_RESUME_MIME[ext] || "application/octet-stream",
  );
  res.setHeader(
    "Content-Disposition",
    `${mode === "view" ? "inline" : "attachment"}; filename="${safeName}"`,
  );
  res.setHeader("Cache-Control", "no-store, private");
  return res.send(buffer);
});

export const listCareerApplications = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    allowedSortFields: ["createdAt", "status", "role", "applicantName"],
  });

  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    const regex = new RegExp(
      String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [
      { applicantName: regex },
      { email: regex },
      { applicationRefId: regex },
      { role: regex },
    ];
  }

  const [applications, total] = await Promise.all([
    CareerApplication.find(filter)
      .populate("reviewedBy", "fullName email")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    CareerApplication.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Career applications fetched",
    { applications },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const updateCareerApplication = asyncHandler(async (req, res) => {
  const application = await CareerApplication.findById(req.params.id);
  if (!application) {
    throw new ApiError(404, "Career application not found.");
  }

  const previousStatus = application.status;

  if (req.body.status !== undefined) application.status = req.body.status;
  if (req.body.adminRemarks !== undefined) {
    application.adminRemarks = req.body.adminRemarks;
  }
  application.reviewedBy = req.user._id;
  application.reviewedAt = new Date();

  await application.save();

  let emailResult = { sent: false };
  if (
    ["Shortlisted", "Hired", "Rejected"].includes(application.status) &&
    previousStatus !== application.status
  ) {
    emailResult = await sendCareerApplicationStatusEmail(application);
  }

  await recordAudit({
    actor: req.user,
    action: "CAREER_APPLICATION_UPDATED",
    targetType: "CareerApplication",
    targetId: application._id,
    details: {
      applicationRefId: application.applicationRefId,
      previousStatus,
      status: application.status,
    },
    req,
  });

  return sendSuccess(res, 200, "Career application updated", {
    application,
    emailDelivery: emailResult.sent ? "sent" : "logged_or_skipped",
  });
});
