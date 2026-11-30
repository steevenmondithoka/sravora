import mongoose from "mongoose";
import { AuditLog } from "../models/AuditLog.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";

function safeCount(modelName, filter = {}) {
  const model = mongoose.models[modelName];
  if (!model) return Promise.resolve(0);
  return model.countDocuments(filter);
}

export const getAdminDashboardOverview = asyncHandler(async (req, res) => {
  const [
    totalStudents,
    totalEmployees,
    pendingApplications,
    certificatesIssued,
    openEnquiries,
    pendingTasks,
  ] = await Promise.all([
    safeCount("StudentProfile"),
    safeCount("EmployeeProfile"),
    safeCount("InternshipApplication", { applicationStatus: "Pending" }),
    safeCount("Certificate", { certificateStatus: "Issued" }),
    safeCount("ContactEnquiry", { status: "new" }),
    safeCount("Task", { status: { $in: ["pending", "in_progress"] } }),
  ]);

  return sendSuccess(res, 200, "Admin dashboard summary fetched", {
    permissions: req.user.permissions || [],
    summary: {
      totalStudents,
      totalEmployees,
      pendingApplications,
      certificatesIssued,
      openEnquiries,
      pendingTasks,
    },
  });
});

export const getAdminOperationalReports = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    defaultLimit: 20,
    allowedSortFields: ["createdAt"],
  });

  const [recentLogs, total] = await Promise.all([
    AuditLog.find({ actor: req.user._id }).sort(sort).skip(skip).limit(limit),
    AuditLog.countDocuments({ actor: req.user._id }),
  ]);

  return sendSuccess(
    res,
    200,
    "Operational activity fetched",
    { activity: recentLogs },
    buildPaginationMeta({ page, limit, total }),
  );
});
