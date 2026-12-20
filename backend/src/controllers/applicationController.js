import path from "path";
import { InternshipApplication } from "../models/InternshipApplication.js";
import { Internship } from "../models/Internship.js";
import {
  PlatformSetting,
  DEFAULT_REFERRERS,
} from "../models/PlatformSetting.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";
import { generateUniqueModelId } from "../utils/idGenerator.js";
import {
  uploadBufferToCloudinary,
  getSignedDocumentUrl,
} from "../services/uploadService.js";
import {
  sendApplicationReceivedEmail,
  sendApplicationStatusEmail,
} from "../services/emailService.js";
import { recordAudit } from "../services/auditService.js";
import { ADMIN_PERMISSIONS } from "../constants/roles.js";
import { notifyAdminsByPermission } from "../services/notificationService.js";

const MIME_BY_EXT = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

function getResumeExtension(application) {
  const raw =
    application.resumeOriginalName || application.resumePublicId || "";
  return path.extname(raw).replace(".", "").toLowerCase() || "pdf";
}

function getPaymentProofExtension(application) {
  const raw =
    application.paymentScreenshotOriginalName ||
    application.paymentScreenshotPublicId ||
    "";
  return path.extname(raw).replace(".", "").toLowerCase() || "png";
}

export const submitApplication = asyncHandler(async (req, res) => {
  const settings = await PlatformSetting.findOne({ key: "default" });
  if (settings && settings.allowInternshipApplications === false) {
    throw new ApiError(
      403,
      "Internship applications are temporarily paused. Please check back later.",
    );
  }

  // "Referred By" must be one of the names managed in Platform Settings.
  if (req.body.referredBy) {
    const allowedReferrers = Array.isArray(settings?.referrers)
      ? settings.referrers
      : DEFAULT_REFERRERS;
    if (!allowedReferrers.includes(req.body.referredBy)) {
      throw new ApiError(400, "Please choose a valid referrer from the list.");
    }
  }

  // Resume is no longer collected on the form; still accepted if one is sent.
  const resumeFile = req.files?.resume?.[0] || req.file || null;

  const paymentScreenshotFile = req.files?.paymentScreenshot?.[0];
  if (!paymentScreenshotFile) {
    throw new ApiError(
      400,
      "Payment screenshot is required (PNG, JPG, JPEG, or WEBP).",
    );
  }

  let programmeId = null;
  if (req.body.internshipProgramme) {
    const exists = await Internship.exists({
      _id: req.body.internshipProgramme,
    });
    if (exists) {
      programmeId = req.body.internshipProgramme;
    }
  }

  const resumeExt = resumeFile
    ? path.extname(resumeFile.originalname || "").toLowerCase()
    : "";
  const paymentExt = path
    .extname(paymentScreenshotFile.originalname || "")
    .toLowerCase();

  const [uploadedResume, uploadedPayment] = await Promise.all([
    resumeFile
      ? uploadBufferToCloudinary(resumeFile.buffer, {
          folder: "sravora/resumes",
          resourceType: "raw",
          accessType: "authenticated",
          publicIdPrefix: "resume",
          extension: resumeExt,
        })
      : Promise.resolve(null),
    uploadBufferToCloudinary(paymentScreenshotFile.buffer, {
      folder: "sravora/payment-proofs",
      resourceType: "image",
      accessType: "authenticated",
      publicIdPrefix: "payment",
      extension: paymentExt,
    }),
  ]);

  const applicationRefId = await generateUniqueModelId(
    InternshipApplication,
    "applicationRefId",
    "APP",
    6,
  );

  const application = await InternshipApplication.create({
    applicationRefId,
    applicantName: req.body.applicantName,
    email: req.body.email,
    phone: req.body.phone,
    college: req.body.college,
    degree: req.body.degree,
    academicYear: req.body.academicYear,
    preferredDomain: req.body.preferredDomain,
    internshipProgramme: programmeId,
    skills: req.body.skills || "",
    resumeUrl: uploadedResume?.url || "",
    resumePublicId: uploadedResume?.publicId || "",
    resumeOriginalName: resumeFile?.originalname || "",
    motivation: req.body.motivation,
    paymentScreenshotUrl: uploadedPayment.url,
    paymentScreenshotPublicId: uploadedPayment.publicId,
    paymentScreenshotOriginalName: paymentScreenshotFile.originalname || "",
    paymentTransactionId: req.body.paymentTransactionId || "",
    referredBy: req.body.referredBy || "",
    applicationStatus: "Pending",
    paymentStatus: "pending",
  });

  const emailResult = await sendApplicationReceivedEmail(application);

  await notifyAdminsByPermission(ADMIN_PERMISSIONS.MANAGE_APPLICATIONS, {
    title: "New Internship Application",
    message: `${application.applicantName} applied for ${application.preferredDomain} (${application.applicationRefId}).`,
    type: "application",
    linkTab: "applications",
    metadata: { applicationId: application._id },
  });

  return sendSuccess(
    res,
    201,
    "Internship application and payment proof submitted successfully",
    {
      application: {
        applicationRefId: application.applicationRefId,
        applicantName: application.applicantName,
        preferredDomain: application.preferredDomain,
        applicationStatus: application.applicationStatus,
        paymentStatus: application.paymentStatus,
        submissionDate: application.submissionDate,
      },
      emailDelivery: emailResult.sent ? "sent" : "logged_or_skipped",
    },
  );
});

export const listApplications = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    allowedSortFields: ["createdAt", "submissionDate", "applicationStatus"],
  });

  const filter = {};
  if (req.query.status) filter.applicationStatus = req.query.status;
  if (req.query.domain) filter.preferredDomain = req.query.domain;
  if (req.query.search) {
    const regex = new RegExp(
      String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [
      { applicantName: regex },
      { email: regex },
      { applicationRefId: regex },
      { college: regex },
    ];
  }

  const [applications, total] = await Promise.all([
    InternshipApplication.find(filter)
      .populate("reviewedBy", "fullName email")
      .populate("enrolledStudent", "studentId internshipStatus")
      .populate("internshipProgramme", "title domain duration programmeFee")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    InternshipApplication.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Applications fetched successfully",
    { applications },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const getApplicationById = asyncHandler(async (req, res) => {
  const application = await InternshipApplication.findById(req.params.id)
    .populate("reviewedBy", "fullName email")
    .populate("enrolledStudent", "studentId internshipStatus")
    .populate("internshipProgramme", "title domain duration programmeFee");

  if (!application) {
    throw new ApiError(404, "Internship application not found.");
  }

  const ext = getResumeExtension(application);
  const signedResumeUrl = getSignedDocumentUrl(application.resumePublicId, {
    resourceType: "raw",
    type: "authenticated",
    expiresInSeconds: 300,
    attachment: false,
    extension: ext,
  });

  return sendSuccess(res, 200, "Application details fetched", {
    application,
    signedResumeUrl,
  });
});

export const getApplicationResumeLink = asyncHandler(async (req, res) => {
  const application = await InternshipApplication.findById(req.params.id);
  if (!application) {
    throw new ApiError(404, "Internship application not found.");
  }

  const mode = req.query.mode === "view" ? "view" : "download";
  const ext = getResumeExtension(application);

  const signedUrl = getSignedDocumentUrl(application.resumePublicId, {
    resourceType: "raw",
    type: "authenticated",
    expiresInSeconds: 300,
    attachment: mode === "download",
    extension: ext,
  });

  return sendSuccess(res, 200, `Temporary resume ${mode} URL generated`, {
    signedUrl,
    mode,
    extension: ext,
    filename:
      application.resumeOriginalName ||
      `${application.applicationRefId}.${ext}`,
    expiresInSeconds: 300,
  });
});

export const streamApplicationResume = asyncHandler(async (req, res) => {
  const application = await InternshipApplication.findById(req.params.id);
  if (!application) {
    throw new ApiError(404, "Internship application not found.");
  }

  const mode = req.query.mode === "view" ? "view" : "download";
  const ext = getResumeExtension(application);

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

  res.setHeader("Content-Type", MIME_BY_EXT[ext] || "application/octet-stream");
  res.setHeader(
    "Content-Disposition",
    `${mode === "view" ? "inline" : "attachment"}; filename="${safeName}"`,
  );
  res.setHeader("Cache-Control", "no-store, private");

  return res.send(buffer);
});

export const streamApplicationPaymentProof = asyncHandler(async (req, res) => {
  const application = await InternshipApplication.findById(req.params.id);
  if (!application) {
    throw new ApiError(404, "Internship application not found.");
  }

  if (!application.paymentScreenshotPublicId) {
    throw new ApiError(
      404,
      "No payment screenshot was uploaded for this application.",
    );
  }

  const mode = req.query.mode === "view" ? "view" : "download";
  const ext = getPaymentProofExtension(application);

  const signedUrl = getSignedDocumentUrl(
    application.paymentScreenshotPublicId,
    {
      resourceType: "image",
      type: "authenticated",
      expiresInSeconds: 120,
      attachment: false,
      extension: ext,
    },
  );

  if (!signedUrl) {
    throw new ApiError(503, "Payment proof storage link is unavailable.");
  }

  const upstream = await fetch(signedUrl);
  if (!upstream.ok) {
    throw new ApiError(
      502,
      "Failed to retrieve payment screenshot from document storage.",
    );
  }

  const buffer = Buffer.from(await upstream.arrayBuffer());
  const safeName = (
    application.paymentScreenshotOriginalName ||
    `${application.applicationRefId}-payment.${ext}`
  ).replace(/["\r\n]/g, "");

  res.setHeader("Content-Type", MIME_BY_EXT[ext] || "image/png");
  res.setHeader(
    "Content-Disposition",
    `${mode === "view" ? "inline" : "attachment"}; filename="${safeName}"`,
  );
  res.setHeader("Cache-Control", "no-store, private");

  return res.send(buffer);
});

export const reviewApplication = asyncHandler(async (req, res) => {
  const application = await InternshipApplication.findById(req.params.id);
  if (!application) {
    throw new ApiError(404, "Internship application not found.");
  }

  const previousStatus = application.applicationStatus;
  application.applicationStatus = req.body.applicationStatus;
  if (req.body.paymentStatus !== undefined) {
    application.paymentStatus = req.body.paymentStatus;
  } else if (
    req.body.applicationStatus === "Accepted" &&
    application.paymentScreenshotPublicId
  ) {
    application.paymentStatus = "verified";
  }
  application.adminRemarks = req.body.adminRemarks ?? application.adminRemarks;
  application.reviewedBy = req.user._id;
  application.reviewedAt = new Date();

  await application.save();

  let emailResult = { sent: false };
  if (
    ["Accepted", "Rejected"].includes(application.applicationStatus) &&
    previousStatus !== application.applicationStatus
  ) {
    emailResult = await sendApplicationStatusEmail(application);
  }

  await recordAudit({
    actor: req.user,
    action: "APPLICATION_REVIEWED",
    targetType: "InternshipApplication",
    targetId: application._id,
    details: {
      applicationRefId: application.applicationRefId,
      previousStatus,
      newStatus: application.applicationStatus,
      paymentStatus: application.paymentStatus,
    },
    req,
  });

  return sendSuccess(res, 200, "Application review updated", {
    application,
    emailDelivery: emailResult.sent ? "sent" : "logged_or_skipped",
  });
});
