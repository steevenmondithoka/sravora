import mongoose from "mongoose";
import { User } from "../models/User.js";
import { EmployeeProfile } from "../models/EmployeeProfile.js";
import { ROLES, ACCOUNT_STATUS } from "../constants/roles.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";
import { generateUniqueModelId } from "../utils/idGenerator.js";
import { recordAudit } from "../services/auditService.js";

function safeQuery(modelName, fn) {
  const model = mongoose.models[modelName];
  if (!model) return Promise.resolve([]);
  return fn(model);
}

function safeCount(modelName, filter) {
  const model = mongoose.models[modelName];
  if (!model) return Promise.resolve(0);
  return model.countDocuments(filter);
}

export const createEmployee = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    phone,
    password,
    designation,
    department,
    joiningDate,
    reportingManager,
    assignedProjects,
  } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  if (reportingManager) {
    const managerExists = await User.exists({
      _id: reportingManager,
      role: { $in: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE] },
    });
    if (!managerExists) {
      throw new ApiError(400, "Specified reporting manager does not exist.");
    }
  }

  const passwordHash = await User.hashPassword(password);
  const employeeId = await generateUniqueModelId(
    EmployeeProfile,
    "employeeId",
    "EMP",
    6,
  );

  const user = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    role: ROLES.EMPLOYEE,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
    isEmailVerified: true,
  });

  let profile;
  try {
    profile = await EmployeeProfile.create({
      employeeId,
      user: user._id,
      fullName,
      email,
      phone,
      designation,
      department,
      joiningDate: joiningDate || new Date(),
      reportingManager: reportingManager || null,
      assignedProjects: assignedProjects || [],
      employmentStatus: "active",
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }

  await recordAudit({
    actor: req.user,
    action: "EMPLOYEE_CREATED",
    targetType: "EmployeeProfile",
    targetId: profile._id,
    details: {
      employeeId: profile.employeeId,
      email: profile.email,
      department,
    },
    req,
  });

  return sendSuccess(res, 201, "Employee account created successfully", {
    employee: profile,
  });
});

export const listEmployees = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    allowedSortFields: ["createdAt", "fullName", "joiningDate", "department"],
  });

  const filter = {};
  if (req.query.department) filter.department = req.query.department;
  if (req.query.employmentStatus) {
    filter.employmentStatus = req.query.employmentStatus;
  }
  if (req.query.search) {
    const regex = new RegExp(
      String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [
      { fullName: regex },
      { email: regex },
      { employeeId: regex },
      { designation: regex },
    ];
  }

  const [employees, total] = await Promise.all([
    EmployeeProfile.find(filter)
      .populate("user", "accountStatus lastLogin")
      .populate("reportingManager", "fullName email role")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    EmployeeProfile.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Employees fetched successfully",
    { employees },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const getEmployeeById = asyncHandler(async (req, res) => {
  const employee = await EmployeeProfile.findById(req.params.id)
    .populate("user", "accountStatus isEmailVerified lastLogin createdAt")
    .populate("reportingManager", "fullName email role");

  if (!employee) {
    throw new ApiError(404, "Employee profile not found.");
  }

  const tasks = await safeQuery("Task", (Task) =>
    Task.find({ assignedEmployee: employee.user?._id })
      .sort({ createdAt: -1 })
      .limit(20),
  );

  return sendSuccess(res, 200, "Employee details fetched", {
    employee,
    tasks,
  });
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const employee = await EmployeeProfile.findById(req.params.id);
  if (!employee) {
    throw new ApiError(404, "Employee profile not found.");
  }

  const {
    fullName,
    phone,
    designation,
    department,
    joiningDate,
    reportingManager,
    assignedProjects,
    employmentStatus,
  } = req.body;

  if (reportingManager !== undefined && reportingManager !== null) {
    const managerExists = await User.exists({
      _id: reportingManager,
      role: { $in: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE] },
    });
    if (!managerExists) {
      throw new ApiError(400, "Specified reporting manager does not exist.");
    }
  }

  if (fullName !== undefined) employee.fullName = fullName;
  if (phone !== undefined) employee.phone = phone;
  if (designation !== undefined) employee.designation = designation;
  if (department !== undefined) employee.department = department;
  if (joiningDate !== undefined) employee.joiningDate = joiningDate;
  if (reportingManager !== undefined)
    employee.reportingManager = reportingManager;
  if (assignedProjects !== undefined)
    employee.assignedProjects = assignedProjects;
  if (employmentStatus !== undefined)
    employee.employmentStatus = employmentStatus;

  await employee.save();

  if (fullName !== undefined || phone !== undefined) {
    await User.findByIdAndUpdate(employee.user, {
      ...(fullName !== undefined ? { fullName } : {}),
      ...(phone !== undefined ? { phone } : {}),
    });
  }

  await recordAudit({
    actor: req.user,
    action: "EMPLOYEE_UPDATED",
    targetType: "EmployeeProfile",
    targetId: employee._id,
    details: { updatedFields: Object.keys(req.body) },
    req,
  });

  return sendSuccess(res, 200, "Employee profile updated successfully", {
    employee,
  });
});

export const updateEmployeeStatus = asyncHandler(async (req, res) => {
  const employee = await EmployeeProfile.findById(req.params.id);
  if (!employee) {
    throw new ApiError(404, "Employee profile not found.");
  }

  const user = await User.findById(employee.user).select("+refreshTokenHashes");
  if (!user) {
    throw new ApiError(404, "Linked employee user account not found.");
  }

  const previousAccountStatus = user.accountStatus;
  user.accountStatus = req.body.accountStatus;

  if (req.body.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
    user.refreshTokenHashes = [];
    user.tokenVersion += 1;
  }
  await user.save();

  if (req.body.employmentStatus) {
    employee.employmentStatus = req.body.employmentStatus;
  } else if (req.body.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    employee.employmentStatus = "suspended";
  } else if (
    req.body.accountStatus === ACCOUNT_STATUS.ACTIVE &&
    employee.employmentStatus === "suspended"
  ) {
    employee.employmentStatus = "active";
  }
  await employee.save();

  await recordAudit({
    actor: req.user,
    action: "EMPLOYEE_STATUS_CHANGED",
    targetType: "EmployeeProfile",
    targetId: employee._id,
    details: {
      previousAccountStatus,
      newAccountStatus: user.accountStatus,
      employmentStatus: employee.employmentStatus,
      reason: req.body.reason || "",
    },
    req,
  });

  return sendSuccess(res, 200, "Employee account status updated", {
    employee,
    accountStatus: user.accountStatus,
  });
});

export const getMyEmployeeProfile = asyncHandler(async (req, res) => {
  const employee = await EmployeeProfile.findOne({
    user: req.user._id,
  }).populate("reportingManager", "fullName email role");

  if (!employee) {
    throw new ApiError(404, "Employee profile not found.");
  }

  return sendSuccess(res, 200, "Employee profile fetched", { employee });
});

export const updateMyEmployeeProfile = asyncHandler(async (req, res) => {
  const employee = await EmployeeProfile.findOne({ user: req.user._id });
  if (!employee) {
    throw new ApiError(404, "Employee profile not found.");
  }

  employee.phone = req.body.phone;
  await employee.save();

  await User.findByIdAndUpdate(req.user._id, { phone: req.body.phone });

  return sendSuccess(res, 200, "Profile updated successfully", { employee });
});

export const getMyAssignedProjects = asyncHandler(async (req, res) => {
  const employee = await EmployeeProfile.findOne({ user: req.user._id }).select(
    "employeeId assignedProjects",
  );
  if (!employee) {
    throw new ApiError(404, "Employee profile not found.");
  }

  return sendSuccess(res, 200, "Assigned projects fetched", {
    projects: employee.assignedProjects,
  });
});

export const getMyAssignedStudents = asyncHandler(async (req, res) => {
  const StudentProfile = mongoose.models.StudentProfile;
  const Internship = mongoose.models.Internship;
  if (!StudentProfile) {
    return sendSuccess(res, 200, "Assigned students fetched", {
      students: [],
      groups: [],
    });
  }

  const mentorProgrammes = Internship
    ? await Internship.find({ assignedMentor: req.user._id })
        .select("_id title domain duration")
        .lean()
    : [];
  const mentorProgrammeIds = mentorProgrammes.map((p) => p._id);

  const students = await StudentProfile.find({
    $or: [
      { assignedMentor: req.user._id },
      ...(mentorProgrammeIds.length > 0
        ? [{ internshipProgramme: { $in: mentorProgrammeIds } }]
        : []),
    ],
  })
    .populate("internshipProgramme", "title domain duration trainingFormat")
    .sort({ createdAt: -1 })
    .lean();

  const studentIds = students.map((s) => s._id);
  const [progressDocs, certificates] = await Promise.all([
    safeQuery("InternshipProgress", (Model) =>
      Model.find({ student: { $in: studentIds } }).lean(),
    ),
    safeQuery("Certificate", (Model) =>
      Model.find({
        student: { $in: studentIds },
        certificateStatus: "Issued",
      })
        .select("student certificateId issueDate verificationUrl")
        .lean(),
    ),
  ]);

  const progressMap = new Map(progressDocs.map((p) => [String(p.student), p]));
  const certMap = new Map(certificates.map((c) => [String(c.student), c]));

  const enriched = students.map((s) => ({
    ...s,
    progress: progressMap.get(String(s._id)) || null,
    certificate: certMap.get(String(s._id)) || null,
  }));

  // Group students by Internship Programme
  const groupMap = new Map();
  for (const prog of mentorProgrammes) {
    groupMap.set(String(prog._id), {
      programmeId: String(prog._id),
      programmeTitle: prog.title,
      domain: prog.domain,
      duration: prog.duration,
      students: [],
    });
  }

  for (const stu of enriched) {
    const key = stu.internshipProgramme?._id
      ? String(stu.internshipProgramme._id)
      : `domain:${stu.internshipDomain}`;
    if (!groupMap.has(key)) {
      groupMap.set(key, {
        programmeId: stu.internshipProgramme?._id
          ? String(stu.internshipProgramme._id)
          : null,
        programmeTitle:
          stu.internshipProgramme?.title || `${stu.internshipDomain} Track`,
        domain: stu.internshipProgramme?.domain || stu.internshipDomain,
        duration: stu.internshipProgramme?.duration || "",
        students: [],
      });
    }
    groupMap.get(key).students.push(stu);
  }

  return sendSuccess(res, 200, "Assigned students fetched", {
    students: enriched,
    groups: Array.from(groupMap.values()),
  });
});

export const getMyEmployeeDashboard = asyncHandler(async (req, res) => {
  const employee = await EmployeeProfile.findOne({
    user: req.user._id,
  }).populate("reportingManager", "fullName email role");

  if (!employee) {
    throw new ApiError(404, "Employee profile not found.");
  }

  const [tasks, announcements, unreadNotifications, assignedStudentsCount] =
    await Promise.all([
      safeQuery("Task", (Task) =>
        Task.find({ assignedEmployee: req.user._id })
          .sort({ dueDate: 1, createdAt: -1 })
          .limit(10),
      ),
      safeQuery("Announcement", (Announcement) =>
        Announcement.find({
          $or: [{ audience: "all" }, { audience: "employees" }],
          isActive: true,
        })
          .sort({ createdAt: -1 })
          .limit(5),
      ),
      safeCount("Notification", { recipient: req.user._id, isRead: false }),
      safeCount("StudentProfile", { assignedMentor: req.user._id }),
    ]);

  const taskSummary = {
    total: tasks.length,
    pending: tasks.filter((t) => t.status === "pending").length,
    inProgress: tasks.filter((t) => t.status === "in_progress").length,
    completed: tasks.filter((t) => t.status === "completed").length,
  };

  return sendSuccess(res, 200, "Employee dashboard fetched", {
    profile: employee,
    taskSummary,
    assignedStudentsCount,
    recentTasks: tasks,
    announcements,
    unreadNotifications,
  });
});
