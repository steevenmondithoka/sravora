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
  sendCareerApplicationStatusEmail,
} from "../services/emailService.js";
import { recordAudit } from "../services/auditService.js";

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
    message: req.body.message,
    status: "Pending",
  });

  const adminHtml = wrapTemplate(
    `New Full-Time Career Application (${application.applicationRefId})`,
    `
      <p><strong>Applicant:</strong> ${application.applicantName}</p>
      <p><strong>Email:</strong> ${application.email}</p>
      <p><strong>Phone:</strong> ${application.phone || "Not provided"}</p>
      <p><strong>Role:</strong> ${application.role}</p>
      ${application.portfolioLink ? `<p><strong>Link:</strong> <a href="${application.portfolioLink}">${application.portfolioLink}</a></p>` : ""}
      <p><strong>About:</strong></p>
      <p style="white-space:pre-line;background:#05070C;padding:14px;border-radius:8px;border:1px solid #1E293B;">${application.message}</p>
    `,
  );

  const applicantHtml = wrapTemplate(
    "Career Application Received",
    `
      <p>Hello ${application.applicantName},</p>
      <p>Thank you for applying for the <strong>${application.role}</strong> role at SRAVORA Technologies.</p>
      <p><strong>Reference ID:</strong> ${application.applicationRefId}</p>
      <p>Our hiring team will review your profile and reach out to ${application.email} if there is a fit.</p>
    `,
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
