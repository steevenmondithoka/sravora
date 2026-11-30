import { Certificate } from "../models/Certificate.js";
import { StudentProfile } from "../models/StudentProfile.js";
import { InternshipProgress } from "../models/InternshipProgress.js";
import { ROLES, ADMIN_PERMISSIONS } from "../constants/roles.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";
import { getSignedDocumentUrl } from "../services/uploadService.js";
import { createAndIssueCertificate } from "../services/certificateService.js";
import { sendCertificateRevokedEmail } from "../services/emailService.js";
import { recordAudit } from "../services/auditService.js";
import { createNotification } from "../services/notificationService.js";

export const issueCertificate = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Official certificate PDF file is required.");
  }

  const student = await StudentProfile.findById(req.body.studentId).populate(
    "internshipProgramme",
    "title",
  );

  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  const progress = await InternshipProgress.findOne({ student: student._id });
  const isCompleted =
    student.internshipStatus === "completed" ||
    progress?.completionStatus === "completed";

  if (!isCompleted) {
    throw new ApiError(
      400,
      "Internship completion must be approved before issuing an official certificate.",
    );
  }

  const { certificate, emailResult } = await createAndIssueCertificate({
    student,
    actorId: req.user._id,
    programmeTitle: req.body.programmeTitle,
    issueDate: req.body.issueDate || new Date(),
    pdfBuffer: req.file.buffer,
    note: "Official certificate issued",
  });

  await recordAudit({
    actor: req.user,
    action: "CERTIFICATE_ISSUED",
    targetType: "Certificate",
    targetId: certificate._id,
    details: {
      certificateId: certificate.certificateId,
      studentId: student.studentId,
    },
    req,
  });

  await createNotification({
    recipient: student.user,
    title: "Official Certificate Issued",
    message: `Certificate ${certificate.certificateId} has been issued and is ready to download.`,
    type: "certificate",
    linkTab: "certificates",
  });

  return sendSuccess(res, 201, "Official certificate issued successfully", {
    certificate,
    emailDelivery: emailResult.sent ? "sent" : "logged_or_skipped",
  });
});

export const listCertificates = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    allowedSortFields: ["createdAt", "issueDate", "certificateId"],
  });

  const filter = {};
  if (req.query.status) filter.certificateStatus = req.query.status;
  if (req.query.domain) filter.internshipDomain = req.query.domain;
  if (req.query.studentId) filter.student = req.query.studentId;
  if (req.query.search) {
    const regex = new RegExp(
      String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [
      { certificateId: regex },
      { studentNameAtIssuance: regex },
      { internshipDomain: regex },
    ];
  }

  const [certificates, total] = await Promise.all([
    Certificate.find(filter)
      .populate("student", "studentId fullName email")
      .populate("issuedBy", "fullName email")
      .populate("revokedBy", "fullName email")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Certificate.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Certificates fetched successfully",
    { certificates },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const getCertificateById = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findById(req.params.id)
    .populate("student", "studentId fullName email internshipDomain")
    .populate("issuedBy", "fullName email")
    .populate("revokedBy", "fullName email")
    .populate("history.actor", "fullName email role");

  if (!certificate) {
    throw new ApiError(404, "Certificate not found.");
  }

  const signedDownloadUrl = getSignedDocumentUrl(
    certificate.cloudinaryPublicId,
    {
      resourceType: "raw",
      type: "authenticated",
      expiresInSeconds: 300,
      attachment: true,
    },
  );

  return sendSuccess(res, 200, "Certificate details fetched", {
    certificate,
    signedDownloadUrl,
  });
});

export const revokeCertificate = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findById(req.params.id).populate(
    "student",
  );

  if (!certificate) {
    throw new ApiError(404, "Certificate not found.");
  }

  if (certificate.certificateStatus === "Revoked") {
    throw new ApiError(400, "This certificate has already been revoked.");
  }

  certificate.certificateStatus = "Revoked";
  certificate.revocationDate = new Date();
  certificate.revokedBy = req.user._id;
  certificate.revocationReason = req.body.revocationReason;
  certificate.history.push({
    action: "REVOKED",
    actor: req.user._id,
    timestamp: certificate.revocationDate,
    note: req.body.revocationReason,
  });

  await certificate.save();

  let emailResult = { sent: false };
  if (certificate.student) {
    emailResult = await sendCertificateRevokedEmail(
      certificate.student,
      certificate,
    );

    await createNotification({
      recipient: certificate.student.user,
      title: "Certificate Revoked",
      message: `Certificate ${certificate.certificateId} has been revoked.`,
      type: "certificate",
      linkTab: "certificates",
    });
  }

  await recordAudit({
    actor: req.user,
    action: "CERTIFICATE_REVOKED",
    targetType: "Certificate",
    targetId: certificate._id,
    details: {
      certificateId: certificate.certificateId,
      reason: certificate.revocationReason,
    },
    req,
  });

  return sendSuccess(res, 200, "Certificate revoked successfully", {
    certificate,
    emailDelivery: emailResult.sent ? "sent" : "logged_or_skipped",
  });
});

export const getMyCertificates = asyncHandler(async (req, res) => {
  const student = await StudentProfile.findOne({ user: req.user._id });
  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  const certificates = await Certificate.find({ student: student._id })
    .select(
      "certificateId studentNameAtIssuance internshipDomain programmeTitle issueDate verificationUrl qrCodeDataUrl certificateStatus revocationDate",
    )
    .sort({ issueDate: -1 });

  return sendSuccess(res, 200, "Student certificates fetched", {
    certificates,
  });
});

export const downloadCertificatePdf = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findById(req.params.id).populate({
    path: "student",
    select: "user assignedMentor internshipProgramme",
    populate: {
      path: "internshipProgramme",
      select: "assignedMentor",
    },
  });

  if (!certificate) {
    throw new ApiError(404, "Certificate not found.");
  }

  const isPrivileged =
    req.user.role === ROLES.SUPER_ADMIN ||
    (req.user.role === ROLES.ADMIN &&
      ((req.user.permissions || []).includes(
        ADMIN_PERMISSIONS.MANAGE_CERTIFICATES,
      ) ||
        (req.user.permissions || []).includes(
          ADMIN_PERMISSIONS.MANAGE_STUDENTS,
        ) ||
        (req.user.permissions || []).includes(
          ADMIN_PERMISSIONS.MANAGE_INTERNSHIPS,
        )));

  const isAssignedMentor =
    req.user.role === ROLES.EMPLOYEE &&
    ((certificate.student?.assignedMentor &&
      String(certificate.student.assignedMentor) === String(req.user._id)) ||
      (certificate.student?.internshipProgramme?.assignedMentor &&
        String(certificate.student.internshipProgramme.assignedMentor) ===
          String(req.user._id)));

  const isOwnerStudent =
    req.user.role === ROLES.STUDENT &&
    certificate.student &&
    String(certificate.student.user) === String(req.user._id);

  if (!isPrivileged && !isAssignedMentor && !isOwnerStudent) {
    throw new ApiError(
      403,
      "You are not authorized to download this certificate.",
    );
  }

  if (certificate.certificateStatus === "Revoked" && isOwnerStudent) {
    throw new ApiError(
      403,
      "This certificate has been revoked and cannot be downloaded.",
    );
  }

  const signedUrl = getSignedDocumentUrl(certificate.cloudinaryPublicId, {
    resourceType: "raw",
    type: "authenticated",
    expiresInSeconds: 300,
    attachment: req.query.mode !== "view",
    extension: "pdf",
  });

  res.set({
    "Cache-Control": "no-store, no-cache, must-revalidate, private",
    Pragma: "no-cache",
    Expires: "0",
  });

  return sendSuccess(res, 200, "Certificate download link generated", {
    certificateId: certificate.certificateId,
    downloadUrl: signedUrl,
    expiresInSeconds: 300,
  });
});
