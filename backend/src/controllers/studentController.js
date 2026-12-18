import mongoose from "mongoose";
import { User } from "../models/User.js";
import { StudentProfile } from "../models/StudentProfile.js";
import { InternshipApplication } from "../models/InternshipApplication.js";
import { Internship } from "../models/Internship.js";
import { ROLES, ACCOUNT_STATUS } from "../constants/roles.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";
import { generateUniqueModelId } from "../utils/idGenerator.js";
import { recordAudit } from "../services/auditService.js";
import { sendStudentEnrollmentEmail } from "../services/emailService.js";
import { generateOfferLetterPdfBuffer } from "../services/offerLetterService.js";
import { createNotification } from "../services/notificationService.js";

function safeQuery(modelName, fn) {
  const model = mongoose.models[modelName];
  if (!model) return Promise.resolve([]);
  return fn(model);
}

function safeFindOne(modelName, fn) {
  const model = mongoose.models[modelName];
  if (!model) return Promise.resolve(null);
  return fn(model);
}

function safeCount(modelName, filter) {
  const model = mongoose.models[modelName];
  if (!model) return Promise.resolve(0);
  return model.countDocuments(filter);
}

export const enrollStudent = asyncHandler(async (req, res) => {
  const {
    applicationId,
    startDate,
    endDate,
    initialPassword,
    enrollmentFeeVerified,
  } = req.body;

  let application = null;
  if (applicationId) {
    application = await InternshipApplication.findById(applicationId);
    if (!application) {
      throw new ApiError(404, "Internship application not found.");
    }
    if (application.applicationStatus !== "Accepted") {
      throw new ApiError(
        400,
        "Only applications with Accepted status can be enrolled.",
      );
    }
    if (application.enrolledStudent) {
      throw new ApiError(
        409,
        "This application has already been enrolled as a student.",
      );
    }
  }

  const internshipProgramme =
    req.body.internshipProgramme || application?.internshipProgramme || null;

  let programmeDoc = null;
  if (internshipProgramme) {
    programmeDoc = await Internship.findById(internshipProgramme);
    if (!programmeDoc) {
      throw new ApiError(404, "Selected internship programme not found.");
    }
  }

  // Inherit the mentor assigned to the Internship Programme unless overridden
  const resolvedMentor =
    req.body.assignedMentor || programmeDoc?.assignedMentor || null;

  let mentorDoc = null;
  if (resolvedMentor) {
    mentorDoc = await User.findOne({
      _id: resolvedMentor,
      role: { $in: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE] },
    })
      .select("fullName")
      .lean();
    if (!mentorDoc) {
      throw new ApiError(404, "Assigned mentor account not found.");
    }
  }

  const fullName = req.body.fullName || application?.applicantName;
  const email = req.body.email || application?.email;
  const phone = req.body.phone ?? application?.phone ?? "";
  const college = req.body.college ?? application?.college ?? "";
  const degree = req.body.degree ?? application?.degree ?? "";
  const academicYear = req.body.academicYear ?? application?.academicYear ?? "";
  const internshipDomain =
    req.body.internshipDomain ||
    programmeDoc?.domain ||
    application?.preferredDomain;

  if (!fullName || !email || !internshipDomain) {
    throw new ApiError(
      400,
      "Full name, email, and internship domain are required for enrollment.",
    );
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, "A user account with this email already exists.");
  }

  const studentId = await generateUniqueModelId(
    StudentProfile,
    "studentId",
    "STU",
    6,
  );
  const passwordHash = await User.hashPassword(initialPassword);

  const user = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    role: ROLES.STUDENT,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
    isEmailVerified: true,
  });

  const feeVerified = Boolean(
    enrollmentFeeVerified ||
    application?.paymentStatus === "verified" ||
    application?.paymentScreenshotPublicId,
  );

  let student;
  try {
    student = await StudentProfile.create({
      studentId,
      user: user._id,
      fullName,
      email,
      phone,
      college,
      degree,
      academicYear,
      internshipDomain,
      internshipProgramme: internshipProgramme || null,
      applicationReference: application ? application._id : null,
      enrollmentDate: new Date(),
      startDate: startDate || null,
      endDate: endDate || null,
      assignedMentor: resolvedMentor,
      assignedAdmin: req.user._id,
      internshipStatus: "enrolled",
      enrollmentFeeVerified: feeVerified,
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }

  if (application) {
    application.enrolledStudent = student._id;
    if (application.paymentScreenshotPublicId) {
      application.paymentStatus = "verified";
    }
    await application.save();
  }

  if (mongoose.models.InternshipProgress) {
    await mongoose.models.InternshipProgress.create({
      student: student._id,
      internship: internshipProgramme || null,
      assignedMentor: resolvedMentor,
      startDate: startDate || null,
      endDate: endDate || null,
      overallProgressPercentage: 0,
      completionStatus: "not_started",
      updatedBy: req.user._id,
    });
  }

  // Offer letter PDF is generated in memory and attached to the SAME email as
  // the enrollment confirmation + login credentials. If PDF generation fails
  // we still send the email (without the attachment) so enrollment never breaks.
  let offerLetterPdf = null;
  try {
    offerLetterPdf = await generateOfferLetterPdfBuffer({
      student,
      programme: programmeDoc,
      mentorName: mentorDoc?.fullName || "",
    });
  } catch (err) {
    console.error("[OfferLetter] PDF generation failed:", err.message);
  }

  const emailResult = await sendStudentEnrollmentEmail(
    student,
    `${env.clientUrl}/login`,
    {
      temporaryPassword: initialPassword,
      programmeTitle: programmeDoc?.title || "",
      mentorName: mentorDoc?.fullName || "",
      offerLetterPdf,
    },
  );

  await createNotification({
    recipient: user._id,
    title: "Welcome to SRAVORA Technologies",
    message: `You are enrolled in ${programmeDoc?.title || student.internshipDomain} (${student.studentId}).`,
    type: "enrollment",
    linkTab: "overview",
  });

  if (resolvedMentor) {
    await createNotification({
      recipient: resolvedMentor,
      title: "New Student Assigned",
      message: `${student.fullName} (${student.studentId}) enrolled under your mentorship.`,
      type: "enrollment",
      linkTab: "students",
    });
  }

  await recordAudit({
    actor: req.user,
    action: "STUDENT_ENROLLED",
    targetType: "StudentProfile",
    targetId: student._id,
    details: {
      studentId: student.studentId,
      email: student.email,
      internshipDomain: student.internshipDomain,
      internshipProgramme: internshipProgramme || null,
      assignedMentor: resolvedMentor || null,
      fromApplication: application?.applicationRefId || null,
    },
    req,
  });

  return sendSuccess(res, 201, "Student enrolled successfully", {
    student,
    emailDelivery: emailResult.sent ? "sent" : "logged_or_skipped",
    offerLetterAttached: Boolean(offerLetterPdf),
  });
});

export const listStudents = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    allowedSortFields: ["createdAt", "fullName", "enrollmentDate", "studentId"],
  });

  const filter = {};
  if (req.query.domain) filter.internshipDomain = req.query.domain;
  if (req.query.status) filter.internshipStatus = req.query.status;
  if (req.query.internshipProgramme) {
    filter.internshipProgramme = req.query.internshipProgramme;
  }
  if (req.query.search) {
    const regex = new RegExp(
      String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [
      { fullName: regex },
      { email: regex },
      { studentId: regex },
      { college: regex },
    ];
  }

  const [students, total] = await Promise.all([
    StudentProfile.find(filter)
      .populate("user", "accountStatus lastLogin")
      .populate("assignedMentor", "fullName email role")
      .populate("internshipProgramme", "title domain duration assignedMentor")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    StudentProfile.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Students fetched successfully",
    { students },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const getStudentById = asyncHandler(async (req, res) => {
  const student = await StudentProfile.findById(req.params.id)
    .populate("user", "accountStatus isEmailVerified lastLogin createdAt")
    .populate("assignedMentor", "fullName email role")
    .populate("assignedAdmin", "fullName email")
    .populate("internshipProgramme")
    .populate("applicationReference", "applicationRefId applicationStatus");

  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  const [progress, certificates] = await Promise.all([
    safeFindOne("InternshipProgress", (Model) =>
      Model.findOne({ student: student._id }).populate(
        "assignedMentor",
        "fullName email",
      ),
    ),
    safeQuery("Certificate", (Model) =>
      Model.find({ student: student._id }).sort({ issueDate: -1 }),
    ),
  ]);

  return sendSuccess(res, 200, "Student details fetched", {
    student,
    progress,
    certificates,
  });
});

export const updateStudent = asyncHandler(async (req, res) => {
  const student = await StudentProfile.findById(req.params.id);
  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  const fields = [
    "fullName",
    "phone",
    "college",
    "degree",
    "academicYear",
    "internshipDomain",
    "internshipProgramme",
    "assignedMentor",
    "startDate",
    "endDate",
    "internshipStatus",
    "enrollmentFeeVerified",
  ];

  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      student[field] = req.body[field] === "" ? null : req.body[field];
    }
  });

  await student.save();

  if (req.body.fullName !== undefined || req.body.phone !== undefined) {
    await User.findByIdAndUpdate(student.user, {
      ...(req.body.fullName !== undefined
        ? { fullName: req.body.fullName }
        : {}),
      ...(req.body.phone !== undefined ? { phone: req.body.phone } : {}),
    });
  }

  await recordAudit({
    actor: req.user,
    action: "STUDENT_UPDATED",
    targetType: "StudentProfile",
    targetId: student._id,
    details: { updatedFields: Object.keys(req.body) },
    req,
  });

  return sendSuccess(res, 200, "Student record updated", { student });
});

export const getMyStudentProfile = asyncHandler(async (req, res) => {
  const student = await StudentProfile.findOne({ user: req.user._id })
    .populate("assignedMentor", "fullName email")
    .populate("internshipProgramme", "title domain duration trainingFormat");

  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  return sendSuccess(res, 200, "Student profile fetched", { student });
});

export const updateMyStudentProfile = asyncHandler(async (req, res) => {
  const student = await StudentProfile.findOne({ user: req.user._id });
  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  const { phone, college, degree, academicYear } = req.body;
  if (phone !== undefined) student.phone = phone;
  if (college !== undefined) student.college = college;
  if (degree !== undefined) student.degree = degree;
  if (academicYear !== undefined) student.academicYear = academicYear;

  await student.save();

  if (phone !== undefined) {
    await User.findByIdAndUpdate(req.user._id, { phone });
  }

  return sendSuccess(res, 200, "Profile updated successfully", { student });
});

export const getMyStudentDashboard = asyncHandler(async (req, res) => {
  const student = await StudentProfile.findOne({ user: req.user._id })
    .populate("assignedMentor", "fullName email")
    .populate("internshipProgramme", "title domain duration trainingFormat");

  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  const [
    progress,
    milestones,
    tasks,
    certificates,
    announcements,
    unreadNotifications,
  ] = await Promise.all([
    safeFindOne("InternshipProgress", (Model) =>
      Model.findOne({ student: student._id }).populate(
        "assignedMentor",
        "fullName email",
      ),
    ),
    safeQuery("InternshipMilestone", (Model) =>
      Model.find({ student: student._id }).sort({ dueDate: 1, createdAt: 1 }),
    ),
    safeQuery("Task", (Model) =>
      Model.find({ assignedStudent: student._id })
        .sort({ dueDate: 1, createdAt: -1 })
        .limit(15),
    ),
    safeQuery("Certificate", (Model) =>
      Model.find({ student: student._id }).sort({ issueDate: -1 }),
    ),
    safeQuery("Announcement", (Model) =>
      Model.find({
        $or: [{ audience: "all" }, { audience: "students" }],
        isActive: true,
      })
        .sort({ createdAt: -1 })
        .limit(5),
    ),
    safeCount("Notification", { recipient: req.user._id, isRead: false }),
  ]);

  return sendSuccess(res, 200, "Student dashboard fetched", {
    profile: student,
    progress,
    milestones,
    tasks,
    certificates,
    announcements,
    unreadNotifications,
  });
});
