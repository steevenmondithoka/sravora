import { StudentProfile } from "../models/StudentProfile.js";
import { InternshipProgress } from "../models/InternshipProgress.js";
import { InternshipMilestone } from "../models/InternshipMilestone.js";
import { Certificate } from "../models/Certificate.js";
import { ROLES, ADMIN_PERMISSIONS } from "../constants/roles.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { recordAudit } from "../services/auditService.js";
import { createAndIssueCertificate } from "../services/certificateService.js";
import { createNotification } from "../services/notificationService.js";

function assertCanManageStudentProgress(user, student) {
  if (user.role === ROLES.SUPER_ADMIN) return true;

  if (user.role === ROLES.ADMIN) {
    const perms = user.permissions || [];
    if (
      perms.includes(ADMIN_PERMISSIONS.MANAGE_STUDENTS) ||
      perms.includes(ADMIN_PERMISSIONS.MANAGE_INTERNSHIPS)
    ) {
      return true;
    }
  }

  const isDirectMentor =
    user.role === ROLES.EMPLOYEE &&
    student.assignedMentor &&
    String(student.assignedMentor) === String(user._id);

  const isProgrammeMentor =
    user.role === ROLES.EMPLOYEE &&
    student.internshipProgramme?.assignedMentor &&
    String(student.internshipProgramme.assignedMentor) === String(user._id);

  if (isDirectMentor || isProgrammeMentor) {
    return true;
  }

  throw new ApiError(
    403,
    "You are not authorized to view or update this student's internship progress.",
  );
}

async function syncMilestoneCounts(studentId, actorId, note = "") {
  const milestones = await InternshipMilestone.find({ student: studentId });
  const completedCount = milestones.filter(
    (m) => m.status === "completed",
  ).length;
  const pendingCount = milestones.length - completedCount;

  let progress = await InternshipProgress.findOne({ student: studentId });
  if (!progress) {
    const student = await StudentProfile.findById(studentId);
    progress = await InternshipProgress.create({
      student: studentId,
      internship: student?.internshipProgramme || null,
      assignedMentor: student?.assignedMentor || null,
      startDate: student?.startDate || null,
      endDate: student?.endDate || null,
      updatedBy: actorId,
    });
  }

  progress.completedMilestones = completedCount;
  progress.pendingMilestones = pendingCount;
  progress.updatedBy = actorId;
  if (note) {
    progress.history.push({
      updatedBy: actorId,
      updatedAt: new Date(),
      progressPercentage: progress.overallProgressPercentage,
      completionStatus: progress.completionStatus,
      note,
    });
  }
  await progress.save();
  return progress;
}

export const getMyProgress = asyncHandler(async (req, res) => {
  const student = await StudentProfile.findOne({ user: req.user._id });
  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  const [progress, milestones] = await Promise.all([
    InternshipProgress.findOne({ student: student._id })
      .populate("assignedMentor", "fullName email")
      .populate("history.updatedBy", "fullName role"),
    InternshipMilestone.find({ student: student._id }).sort({
      dueDate: 1,
      createdAt: 1,
    }),
  ]);

  return sendSuccess(res, 200, "Student progress fetched", {
    progress,
    milestones,
  });
});

export const getStudentProgress = asyncHandler(async (req, res) => {
  const student = await StudentProfile.findById(req.params.studentId).populate(
    "internshipProgramme",
    "title assignedMentor",
  );
  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  assertCanManageStudentProgress(req.user, student);

  const [progress, milestones] = await Promise.all([
    InternshipProgress.findOne({ student: student._id })
      .populate("assignedMentor", "fullName email")
      .populate("completionApprovedBy", "fullName email")
      .populate("history.updatedBy", "fullName role"),
    InternshipMilestone.find({ student: student._id }).sort({
      dueDate: 1,
      createdAt: 1,
    }),
  ]);

  return sendSuccess(res, 200, "Internship progress fetched", {
    student: {
      _id: student._id,
      studentId: student.studentId,
      fullName: student.fullName,
      internshipDomain: student.internshipDomain,
      internshipStatus: student.internshipStatus,
    },
    progress,
    milestones,
  });
});

export const updateStudentProgress = asyncHandler(async (req, res) => {
  const student = await StudentProfile.findById(req.params.studentId).populate(
    "internshipProgramme",
    "title assignedMentor",
  );
  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  assertCanManageStudentProgress(req.user, student);

  let progress = await InternshipProgress.findOne({ student: student._id });
  if (!progress) {
    progress = new InternshipProgress({
      student: student._id,
      internship: student.internshipProgramme?._id || null,
      assignedMentor:
        student.assignedMentor ||
        student.internshipProgramme?.assignedMentor ||
        null,
      startDate: student.startDate,
      endDate: student.endDate,
    });
  }

  if (req.body.overallProgressPercentage !== undefined) {
    progress.overallProgressPercentage = req.body.overallProgressPercentage;
  }
  if (req.body.adminFeedback !== undefined) {
    progress.adminFeedback = req.body.adminFeedback;
  }
  if (req.body.completionStatus !== undefined) {
    progress.completionStatus = req.body.completionStatus;
    if (
      req.body.completionStatus === "in_progress" &&
      student.internshipStatus === "enrolled"
    ) {
      student.internshipStatus = "in_progress";
      await student.save();
    }
  }

  progress.updatedBy = req.user._id;
  progress.history.push({
    updatedBy: req.user._id,
    updatedAt: new Date(),
    progressPercentage: progress.overallProgressPercentage,
    completionStatus: progress.completionStatus,
    note: req.body.note || "Progress updated",
  });

  await progress.save();

  await createNotification({
    recipient: student.user,
    title: "Internship Progress Updated",
    message: `Your progress was updated to ${progress.overallProgressPercentage}% (${progress.completionStatus.replace("_", " ")}).`,
    type: "progress",
    linkTab: "progress",
  });

  await recordAudit({
    actor: req.user,
    action: "INTERNSHIP_PROGRESS_UPDATED",
    targetType: "InternshipProgress",
    targetId: progress._id,
    details: {
      studentId: student.studentId,
      overallProgressPercentage: progress.overallProgressPercentage,
      completionStatus: progress.completionStatus,
    },
    req,
  });

  return sendSuccess(res, 200, "Internship progress updated", { progress });
});

export const approveInternshipCompletion = asyncHandler(async (req, res) => {
  const student = await StudentProfile.findById(req.params.studentId).populate(
    "internshipProgramme",
    "title assignedMentor",
  );
  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  assertCanManageStudentProgress(req.user, student);

  let progress = await InternshipProgress.findOne({ student: student._id });
  if (!progress) {
    progress = new InternshipProgress({
      student: student._id,
      internship: student.internshipProgramme?._id || null,
      assignedMentor:
        student.assignedMentor ||
        student.internshipProgramme?.assignedMentor ||
        null,
      startDate: student.startDate,
      endDate: student.endDate,
    });
  }

  progress.overallProgressPercentage = 100;
  progress.completionStatus = "completed";
  progress.completionApprovedBy = req.user._id;
  progress.completionApprovedAt = new Date();
  if (req.body.adminFeedback !== undefined) {
    progress.adminFeedback = req.body.adminFeedback;
  }
  progress.updatedBy = req.user._id;
  progress.history.push({
    updatedBy: req.user._id,
    updatedAt: new Date(),
    progressPercentage: 100,
    completionStatus: "completed",
    note: `Course marked completed by ${req.user.role}`,
  });
  await progress.save();

  student.internshipStatus = "completed";
  await student.save();

  await recordAudit({
    actor: req.user,
    action: "INTERNSHIP_COMPLETION_APPROVED",
    targetType: "StudentProfile",
    targetId: student._id,
    details: { studentId: student.studentId },
    req,
  });

  let certificate = await Certificate.findOne({
    student: student._id,
    certificateStatus: "Issued",
  });
  let autoGenerated = false;
  let emailDelivery = "already_issued";

  if (!certificate) {
    const issued = await createAndIssueCertificate({
      student,
      actorId: req.user._id,
      programmeTitle: req.body.programmeTitle,
      issueDate: new Date(),
      note: "Automatically generated upon course completion approval",
    });
    certificate = issued.certificate;
    autoGenerated = true;
    emailDelivery = issued.emailResult.sent ? "sent" : "logged_or_skipped";

    await recordAudit({
      actor: req.user,
      action: "CERTIFICATE_AUTO_ISSUED",
      targetType: "Certificate",
      targetId: certificate._id,
      details: {
        certificateId: certificate.certificateId,
        studentId: student.studentId,
      },
      req,
    });
  }

  await createNotification({
    recipient: student.user,
    title: "Course Completed & Certificate Ready",
    message: `Congratulations! Certificate ${certificate.certificateId} is ready to download.`,
    type: "certificate",
    linkTab: "certificates",
  });

  return sendSuccess(
    res,
    200,
    autoGenerated
      ? `Course marked completed and certificate ${certificate.certificateId} generated automatically.`
      : `Course marked completed. Active certificate ${certificate.certificateId} already exists.`,
    { student, progress, certificate, autoGenerated, emailDelivery },
  );
});

export const createMilestone = asyncHandler(async (req, res) => {
  const student = await StudentProfile.findById(req.params.studentId).populate(
    "internshipProgramme",
    "title assignedMentor",
  );
  if (!student) {
    throw new ApiError(404, "Student profile not found.");
  }

  assertCanManageStudentProgress(req.user, student);

  const milestone = await InternshipMilestone.create({
    student: student._id,
    internship: student.internshipProgramme?._id || null,
    title: req.body.title,
    description: req.body.description || "",
    dueDate: req.body.dueDate || null,
    updatedBy: req.user._id,
  });

  const progress = await syncMilestoneCounts(
    student._id,
    req.user._id,
    `Milestone added: ${milestone.title}`,
  );

  await createNotification({
    recipient: student.user,
    title: "New Milestone Added",
    message: milestone.title,
    type: "milestone",
    linkTab: "progress",
  });

  return sendSuccess(res, 201, "Milestone created", { milestone, progress });
});

export const updateMilestone = asyncHandler(async (req, res) => {
  const milestone = await InternshipMilestone.findById(req.params.id);
  if (!milestone) {
    throw new ApiError(404, "Milestone not found.");
  }

  const student = await StudentProfile.findById(milestone.student).populate(
    "internshipProgramme",
    "title assignedMentor",
  );
  if (!student) {
    throw new ApiError(404, "Associated student not found.");
  }

  assertCanManageStudentProgress(req.user, student);

  const { title, description, dueDate, status, feedback } = req.body;
  if (title !== undefined) milestone.title = title;
  if (description !== undefined) milestone.description = description;
  if (dueDate !== undefined) milestone.dueDate = dueDate;
  if (feedback !== undefined) milestone.feedback = feedback;
  if (status !== undefined) {
    milestone.status = status;
    milestone.completionDate = status === "completed" ? new Date() : null;
  }
  milestone.updatedBy = req.user._id;
  await milestone.save();

  const progress = await syncMilestoneCounts(
    student._id,
    req.user._id,
    `Milestone updated (${milestone.title}: ${milestone.status})`,
  );

  await createNotification({
    recipient: student.user,
    title: "Milestone Updated",
    message: `${milestone.title} is now ${milestone.status.replace("_", " ")}.`,
    type: "milestone",
    linkTab: "progress",
  });

  return sendSuccess(res, 200, "Milestone updated", { milestone, progress });
});
