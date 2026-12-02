import path from "path";
import mongoose from "mongoose";
import { User } from "../models/User.js";
import { AuditLog } from "../models/AuditLog.js";
import { PlatformSetting } from "../models/PlatformSetting.js";
import { ROLES, ACCOUNT_STATUS } from "../constants/roles.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";
import { recordAudit } from "../services/auditService.js";
import { uploadBufferToCloudinary } from "../services/uploadService.js";

function safeCount(modelName, filter = {}) {
  const model = mongoose.models[modelName];
  if (!model) return Promise.resolve(0);
  return model.countDocuments(filter);
}

export const createAdmin = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password, permissions } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const passwordHash = await User.hashPassword(password);

  const admin = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    role: ROLES.ADMIN,
    permissions: [...new Set(permissions)],
    accountStatus: ACCOUNT_STATUS.ACTIVE,
    isEmailVerified: true,
  });

  await recordAudit({
    actor: req.user,
    action: "ADMIN_CREATED",
    targetType: "User",
    targetId: admin._id,
    details: { email: admin.email, permissions: admin.permissions },
    req,
  });

  return sendSuccess(res, 201, "Admin account created successfully", { admin });
});

export const listAdmins = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    allowedSortFields: ["createdAt", "fullName", "email", "lastLogin"],
  });

  const filter = { role: ROLES.ADMIN };
  if (req.query.status) {
    filter.accountStatus = req.query.status;
  }
  if (req.query.search) {
    const regex = new RegExp(
      String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
  }

  const [admins, total] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Admins fetched successfully",
    { admins },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const getAdminById = asyncHandler(async (req, res) => {
  const admin = await User.findOne({
    _id: req.params.id,
    role: ROLES.ADMIN,
  });

  if (!admin) {
    throw new ApiError(404, "Admin account not found.");
  }

  const recentActivity = await AuditLog.find({ actor: admin._id })
    .sort({ createdAt: -1 })
    .limit(25);

  return sendSuccess(res, 200, "Admin details fetched", {
    admin,
    recentActivity,
  });
});

export const updateAdmin = asyncHandler(async (req, res) => {
  const admin = await User.findOne({
    _id: req.params.id,
    role: ROLES.ADMIN,
  });

  if (!admin) {
    throw new ApiError(404, "Admin account not found.");
  }

  const { fullName, phone, permissions, isEmailVerified } = req.body;

  if (fullName !== undefined) admin.fullName = fullName;
  if (phone !== undefined) admin.phone = phone;
  if (permissions !== undefined) {
    admin.permissions = [...new Set(permissions)];
  }
  if (isEmailVerified !== undefined) admin.isEmailVerified = isEmailVerified;

  await admin.save();

  await recordAudit({
    actor: req.user,
    action: "ADMIN_UPDATED",
    targetType: "User",
    targetId: admin._id,
    details: { updatedFields: Object.keys(req.body) },
    req,
  });

  return sendSuccess(res, 200, "Admin account updated successfully", { admin });
});

export const updateAdminStatus = asyncHandler(async (req, res) => {
  const admin = await User.findOne({
    _id: req.params.id,
    role: ROLES.ADMIN,
  }).select("+refreshTokenHashes");

  if (!admin) {
    throw new ApiError(404, "Admin account not found.");
  }

  if (String(admin._id) === String(req.user._id)) {
    throw new ApiError(400, "You cannot modify your own account status.");
  }

  const previousStatus = admin.accountStatus;
  admin.accountStatus = req.body.accountStatus;

  if (req.body.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
    admin.refreshTokenHashes = [];
    admin.tokenVersion += 1;
  }

  await admin.save();

  await recordAudit({
    actor: req.user,
    action: "ADMIN_STATUS_CHANGED",
    targetType: "User",
    targetId: admin._id,
    details: {
      previousStatus,
      newStatus: admin.accountStatus,
      reason: req.body.reason || "",
    },
    req,
  });

  return sendSuccess(
    res,
    200,
    `Admin status updated to ${admin.accountStatus}`,
    { admin },
  );
});

export const resetAdminAccess = asyncHandler(async (req, res) => {
  const admin = await User.findOne({
    _id: req.params.id,
    role: ROLES.ADMIN,
  }).select("+passwordHash +refreshTokenHashes");

  if (!admin) {
    throw new ApiError(404, "Admin account not found.");
  }

  admin.passwordHash = await User.hashPassword(req.body.newPassword);
  admin.refreshTokenHashes = [];
  admin.tokenVersion += 1;
  await admin.save();

  await recordAudit({
    actor: req.user,
    action: "ADMIN_ACCESS_RESET",
    targetType: "User",
    targetId: admin._id,
    req,
  });

  return sendSuccess(
    res,
    200,
    "Admin password reset and existing sessions invalidated.",
  );
});

export const getPlatformAnalytics = asyncHandler(async (_req, res) => {
  const [
    totalAdmins,
    activeAdmins,
    totalStudents,
    totalEmployees,
    activeInternships,
    pendingApplications,
    completedInternships,
    certificatesIssued,
    certificatesRevoked,
    contactEnquiries,
    recentEvents,
  ] = await Promise.all([
    User.countDocuments({ role: ROLES.ADMIN }),
    User.countDocuments({
      role: ROLES.ADMIN,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
    }),
    safeCount("StudentProfile"),
    safeCount("EmployeeProfile"),
    safeCount("Internship", { isActive: true }),
    safeCount("InternshipApplication", { applicationStatus: "Pending" }),
    safeCount("InternshipProgress", { completionStatus: "completed" }),
    safeCount("Certificate", { certificateStatus: "Issued" }),
    safeCount("Certificate", { certificateStatus: "Revoked" }),
    safeCount("ContactEnquiry"),
    AuditLog.find()
      .populate("actor", "fullName email role")
      .sort({ createdAt: -1 })
      .limit(12),
  ]);

  return sendSuccess(res, 200, "Platform analytics fetched", {
    metrics: {
      totalAdmins,
      activeAdmins,
      totalStudents,
      totalEmployees,
      activeInternships,
      pendingApplications,
      completedInternships,
      certificatesIssued,
      certificatesRevoked,
      contactEnquiries,
    },
    recentEvents,
  });
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    defaultLimit: 25,
    allowedSortFields: ["createdAt", "action"],
  });

  const filter = {};
  if (req.query.action) filter.action = req.query.action;
  if (req.query.actorRole) filter.actorRole = req.query.actorRole;
  if (req.query.targetType) filter.targetType = req.query.targetType;
  if (req.query.actorId) filter.actor = req.query.actorId;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate("actor", "fullName email role")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Audit logs fetched successfully",
    { logs },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const deleteAuditLog = asyncHandler(async (req, res) => {
  const log = await AuditLog.findByIdAndDelete(req.params.id);
  if (!log) {
    throw new ApiError(404, "Audit log entry not found.");
  }
  return sendSuccess(res, 200, "Audit log entry deleted");
});

export const clearAuditLogs = asyncHandler(async (req, res) => {
  const result = await AuditLog.deleteMany({});

  // Keep one trace of who cleared the trail and when.
  await recordAudit({
    actor: req.user,
    action: "AUDIT_LOGS_CLEARED",
    targetType: "AuditLog",
    details: { deletedCount: result.deletedCount },
    req,
  });

  return sendSuccess(res, 200, "All audit logs cleared", {
    deletedCount: result.deletedCount,
  });
});

export const getPlatformSettings = asyncHandler(async (_req, res) => {
  let settings = await PlatformSetting.findOne({ key: "default" }).populate(
    "updatedBy",
    "fullName email",
  );
  if (!settings) {
    settings = await PlatformSetting.create({ key: "default" });
  }
  return sendSuccess(res, 200, "Platform settings fetched", { settings });
});

export const updatePlatformSettings = asyncHandler(async (req, res) => {
  const settings = await PlatformSetting.findOneAndUpdate(
    { key: "default" },
    { $set: { ...req.body, updatedBy: req.user._id } },
    { new: true, upsert: true, runValidators: true },
  );

  await recordAudit({
    actor: req.user,
    action: "PLATFORM_SETTINGS_UPDATED",
    targetType: "PlatformSetting",
    targetId: settings._id,
    details: { updatedFields: Object.keys(req.body) },
    req,
  });

  return sendSuccess(res, 200, "Platform settings updated successfully", {
    settings,
  });
});

export const uploadPaymentScanner = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Bank scanner image (PNG, JPG, WEBP) is required.");
  }

  const ext = path.extname(req.file.originalname || "").toLowerCase();
  const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
    folder: "sravora/site-assets",
    resourceType: "image",
    accessType: "upload",
    publicIdPrefix: "bank-scanner",
    extension: ext,
  });

  const settings = await PlatformSetting.findOneAndUpdate(
    { key: "default" },
    {
      $set: {
        paymentScannerUrl: uploaded.url,
        paymentScannerPublicId: uploaded.publicId,
        updatedBy: req.user._id,
      },
    },
    { new: true, upsert: true },
  );

  await recordAudit({
    actor: req.user,
    action: "PAYMENT_SCANNER_UPDATED",
    targetType: "PlatformSetting",
    targetId: settings._id,
    req,
  });

  return sendSuccess(res, 200, "SRAVORA bank scanner image uploaded", {
    settings,
  });
});
