import { Task } from "../models/Task.js";
import { User } from "../models/User.js";
import { StudentProfile } from "../models/StudentProfile.js";
import { Internship } from "../models/Internship.js";
import { ROLES, ADMIN_PERMISSIONS } from "../constants/roles.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";
import { recordAudit } from "../services/auditService.js";
import {
  createNotification,
  notifyAdminsByPermission,
} from "../services/notificationService.js";
import crypto from "crypto";

function hasAdminTaskPermission(user) {
  if (user.role === ROLES.SUPER_ADMIN) return true;
  if (
    user.role === ROLES.ADMIN &&
    (user.permissions || []).includes(ADMIN_PERMISSIONS.MANAGE_TASKS)
  ) {
    return true;
  }
  return false;
}

async function getMentorProgrammeIds(userId) {
  const progs = await Internship.find({ assignedMentor: userId })
    .select("_id")
    .lean();
  return progs.map((p) => p._id);
}

async function isMentorOfStudent(userId, studentDoc) {
  if (!studentDoc) return false;
  if (
    studentDoc.assignedMentor &&
    String(studentDoc.assignedMentor) === String(userId)
  ) {
    return true;
  }
  if (studentDoc.internshipProgramme) {
    const prog = await Internship.findById(studentDoc.internshipProgramme)
      .select("assignedMentor")
      .lean();
    if (
      prog?.assignedMentor &&
      String(prog.assignedMentor) === String(userId)
    ) {
      return true;
    }
  }
  return false;
}

async function assertCanManageTask(user, task) {
  if (hasAdminTaskPermission(user)) return true;

  if (user.role === ROLES.EMPLOYEE) {
    if (task.createdBy && String(task.createdBy) === String(user._id)) {
      return true;
    }
    if (task.assignedStudent) {
      const stu = await StudentProfile.findById(task.assignedStudent)
        .select("assignedMentor internshipProgramme")
        .lean();
      if (await isMentorOfStudent(user._id, stu)) {
        return true;
      }
    }
  }

  throw new ApiError(
    403,
    "You are not authorized to manage or modify this task.",
  );
}

export const createTask = asyncHandler(async (req, res) => {
  const isAdmin = hasAdminTaskPermission(req.user);
  const isEmployee = req.user.role === ROLES.EMPLOYEE;

  if (!isAdmin && !isEmployee) {
    throw new ApiError(403, "You are not authorized to create tasks.");
  }

  const {
    title,
    description,
    assignedEmployee,
    assignedStudent,
    assignedInternship,
    dueDate,
    priority,
  } = req.body;

  if (isEmployee && assignedEmployee) {
    throw new ApiError(
      403,
      "Mentors can only assign tasks to their students or internship cohorts.",
    );
  }

  if (assignedEmployee) {
    const empExists = await User.exists({
      _id: assignedEmployee,
      role: { $in: [ROLES.EMPLOYEE, ROLES.ADMIN] },
    });
    if (!empExists) {
      throw new ApiError(404, "Assigned employee account not found.");
    }
  }

  // Case 1: Assign to ALL active interns of an Internship Programme
  if (assignedInternship) {
    const internshipDoc = await Internship.findById(assignedInternship)
      .select("title domain assignedMentor")
      .lean();
    if (!internshipDoc) {
      throw new ApiError(404, "Selected internship programme not found.");
    }

    const isProgrammeMentor =
      internshipDoc.assignedMentor &&
      String(internshipDoc.assignedMentor) === String(req.user._id);

    let cohortStudents = [];

    if (isEmployee && !isProgrammeMentor) {
      // If employee isn't programme-level mentor, check if they directly mentor students in this programme
      cohortStudents = await StudentProfile.find({
        internshipProgramme: assignedInternship,
        assignedMentor: req.user._id,
        internshipStatus: { $in: ["enrolled", "in_progress"] },
      })
        .select("_id user fullName")
        .lean();

      if (cohortStudents.length === 0) {
        throw new ApiError(
          403,
          "You are not the assigned mentor for this internship programme.",
        );
      }
    } else {
      cohortStudents = await StudentProfile.find({
        internshipProgramme: assignedInternship,
        internshipStatus: { $in: ["enrolled", "in_progress"] },
      })
        .select("_id user fullName")
        .lean();

      // Fallback for unlinked active interns in same domain (Admin or Programme Mentor)
      if (cohortStudents.length === 0 && internshipDoc.domain) {
        const escapedDomain = internshipDoc.domain.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&",
        );
        cohortStudents = await StudentProfile.find({
          $or: [
            { internshipProgramme: null },
            { internshipProgramme: { $exists: false } },
          ],
          internshipDomain: new RegExp(`^${escapedDomain}$`, "i"),
          internshipStatus: { $in: ["enrolled", "in_progress"] },
          ...(isEmployee ? { assignedMentor: req.user._id } : {}),
        })
          .select("_id user fullName")
          .lean();
      }

      const batchId = crypto.randomUUID();
      const docs = cohortStudents.map((stu) => ({
        title,
        description,
        assignedEmployee: assignedEmployee || null,
        assignedStudent: stu._id,
        assignedInternship,
        batchId,
        createdBy: req.user._id,
        dueDate: dueDate || null,
        priority: priority || "medium",
        status: "pending",
      }));
    }

    if (cohortStudents.length === 0) {
      throw new ApiError(
        400,
        `No active interns (enrolled or in_progress) found for "${internshipDoc.title}" (${internshipDoc.domain}).`,
      );
    }

    const docs = cohortStudents.map((stu) => ({
      title,
      description,
      assignedEmployee: assignedEmployee || null,
      assignedStudent: stu._id,
      assignedInternship,
      createdBy: req.user._id,
      dueDate: dueDate || null,
      priority: priority || "medium",
      status: "pending",
    }));

    const createdTasks = await Task.insertMany(docs);

    await Promise.all([
      ...cohortStudents
        .filter((s) => s.user)
        .map((s) =>
          createNotification({
            recipient: s.user,
            title: "New Internship Task Assigned",
            message: `${internshipDoc.title}: ${title}`,
            type: "task",
            linkTab: "progress",
          }),
        ),
      assignedEmployee
        ? createNotification({
            recipient: assignedEmployee,
            title: "New Cohort Task Assigned",
            message: `You were assigned "${title}" for ${internshipDoc.title}.`,
            type: "task",
            linkTab: "tasks",
          })
        : Promise.resolve(),
    ]);

    await recordAudit({
      actor: req.user,
      action: "TASK_BATCH_CREATED",
      targetType: "Internship",
      targetId: assignedInternship,
      details: {
        title,
        priority: priority || "medium",
        studentCount: createdTasks.length,
      },
      req,
    });

    return sendSuccess(
      res,
      201,
      `Task assigned to ${createdTasks.length} intern(s) in ${internshipDoc.title}.`,
      {
        tasks: createdTasks,
        assignedCount: createdTasks.length,
      },
    );
  }

  // Case 2: Assign to a PARTICULAR Student and/or Employee
  let assignedStudentDoc = null;
  if (assignedStudent) {
    assignedStudentDoc = await StudentProfile.findById(assignedStudent)
      .select("user internshipProgramme assignedMentor")
      .lean();
    if (!assignedStudentDoc) {
      throw new ApiError(404, "Assigned student profile not found.");
    }

    if (isEmployee) {
      const allowed = await isMentorOfStudent(req.user._id, assignedStudentDoc);
      if (!allowed) {
        throw new ApiError(
          403,
          "You can only assign tasks to students assigned to you.",
        );
      }
    }
  }

  if (isEmployee && !assignedStudentDoc) {
    throw new ApiError(
      400,
      "Please select a student or an internship programme.",
    );
  }

  const task = await Task.create({
    title,
    description,
    assignedEmployee: assignedEmployee || null,
    assignedStudent: assignedStudent || null,
    assignedInternship: assignedStudentDoc?.internshipProgramme || null,
    createdBy: req.user._id,
    dueDate: dueDate || null,
    priority: priority || "medium",
    status: "pending",
  });

  if (assignedEmployee) {
    await createNotification({
      recipient: assignedEmployee,
      title: "New Task Assigned",
      message: `You have been assigned: ${task.title}`,
      type: "task",
      linkTab: "tasks",
    });
  }

  if (assignedStudentDoc?.user) {
    await createNotification({
      recipient: assignedStudentDoc.user,
      title: "New Task Assigned",
      message: `You have been assigned: ${task.title}`,
      type: "task",
      linkTab: "progress",
    });
  }

  await recordAudit({
    actor: req.user,
    action: "TASK_CREATED",
    targetType: "Task",
    targetId: task._id,
    details: { title: task.title, priority: task.priority },
    req,
  });

  return sendSuccess(res, 201, "Task created successfully", {
    task,
    assignedCount: 1,
  });
});

export const listTasks = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    allowedSortFields: ["createdAt", "dueDate", "priority", "status"],
  });

  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.assignedEmployee) {
    filter.assignedEmployee = req.query.assignedEmployee;
  }
  if (req.query.assignedStudent) {
    filter.assignedStudent = req.query.assignedStudent;
  }
  if (req.query.assignedInternship) {
    filter.assignedInternship = req.query.assignedInternship;
  }
  if (req.query.search) {
    const regex = new RegExp(
      String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate("assignedEmployee", "fullName email role")
      .populate("assignedStudent", "studentId fullName email")
      .populate("assignedInternship", "title domain")
      .populate("createdBy", "fullName email role")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Task.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Tasks fetched successfully",
    { tasks },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const getMentorStudentTasks = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    defaultLimit: 50,
    allowedSortFields: ["createdAt", "dueDate", "priority", "status"],
  });

  const mentorProgrammeIds = await getMentorProgrammeIds(req.user._id);
  const myStudentIds = await StudentProfile.find({
    $or: [
      { assignedMentor: req.user._id },
      ...(mentorProgrammeIds.length > 0
        ? [{ internshipProgramme: { $in: mentorProgrammeIds } }]
        : []),
    ],
  }).distinct("_id");

  const filter = {
    $or: [
      { createdBy: req.user._id, assignedStudent: { $ne: null } },
      ...(myStudentIds.length > 0
        ? [{ assignedStudent: { $in: myStudentIds } }]
        : []),
    ],
  };

  if (req.query.status) filter.status = req.query.status;

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate("assignedStudent", "studentId fullName email internshipDomain")
      .populate("assignedInternship", "title domain")
      .populate("createdBy", "fullName email role")
      .populate("reviewedBy", "fullName email")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Task.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Mentor student tasks fetched",
    { tasks },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const getMyTasks = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    allowedSortFields: ["dueDate", "createdAt", "priority", "status"],
    defaultSortField: "dueDate",
    defaultOrder: "asc",
  });

  let filter = {};
  if (req.user.role === ROLES.EMPLOYEE) {
    filter = { assignedEmployee: req.user._id };
  } else if (req.user.role === ROLES.STUDENT) {
    const student = await StudentProfile.findOne({ user: req.user._id });
    if (!student) {
      throw new ApiError(404, "Student profile not found.");
    }
    filter = { assignedStudent: student._id };
  } else {
    filter = { assignedEmployee: req.user._id };
  }

  if (req.query.status) filter.status = req.query.status;

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate("createdBy", "fullName email")
      .populate("reviewedBy", "fullName email")
      .populate("assignedInternship", "title domain")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Task.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Assigned tasks fetched",
    { tasks },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate("assignedEmployee", "fullName email role")
    .populate(
      "assignedStudent",
      "studentId fullName email user assignedMentor internshipProgramme",
    )
    .populate("assignedInternship", "title domain")
    .populate("createdBy", "fullName email")
    .populate("reviewedBy", "fullName email");

  if (!task) {
    throw new ApiError(404, "Task not found.");
  }

  const isPrivileged = hasAdminTaskPermission(req.user);

  const isAssignedEmployee =
    task.assignedEmployee &&
    String(task.assignedEmployee._id) === String(req.user._id);

  const isAssignedStudent =
    task.assignedStudent &&
    String(task.assignedStudent.user) === String(req.user._id);

  const isCreatorOrMentor =
    req.user.role === ROLES.EMPLOYEE &&
    ((task.createdBy && String(task.createdBy._id) === String(req.user._id)) ||
      (await isMentorOfStudent(req.user._id, task.assignedStudent)));

  if (
    !isPrivileged &&
    !isAssignedEmployee &&
    !isAssignedStudent &&
    !isCreatorOrMentor
  ) {
    throw new ApiError(403, "You are not authorized to view this task.");
  }

  return sendSuccess(res, 200, "Task fetched", { task });
});

export const updateTaskByAdmin = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new ApiError(404, "Task not found.");
  }

  await assertCanManageTask(req.user, task);

  const {
    title,
    description,
    assignedEmployee,
    assignedStudent,
    dueDate,
    priority,
    status,
    reviewComments,
  } = req.body;

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (assignedEmployee !== undefined && hasAdminTaskPermission(req.user)) {
    task.assignedEmployee = assignedEmployee;
  }
  if (assignedStudent !== undefined && hasAdminTaskPermission(req.user)) {
    task.assignedStudent = assignedStudent;
  }
  if (dueDate !== undefined) task.dueDate = dueDate;
  if (priority !== undefined) task.priority = priority;
  if (reviewComments !== undefined) {
    task.reviewComments = reviewComments;
    task.reviewedBy = req.user._id;
  }
  if (status !== undefined) {
    task.status = status;
    task.completionDate = status === "completed" ? new Date() : null;
    if (["completed", "revision_requested"].includes(status)) {
      task.reviewedBy = req.user._id;
    }
  }

  await task.save();

  if (status !== undefined) {
    if (task.assignedEmployee) {
      await createNotification({
        recipient: task.assignedEmployee,
        title: "Task Status Updated",
        message: `Task "${task.title}" is now ${task.status.replace("_", " ")}.`,
        type: "task",
        linkTab: "tasks",
      });
    }
    if (task.assignedStudent) {
      const stu = await StudentProfile.findById(task.assignedStudent)
        .select("user")
        .lean();
      if (stu?.user) {
        await createNotification({
          recipient: stu.user,
          title: "Task Reviewed",
          message: `Task "${task.title}" is now ${task.status.replace("_", " ")}.`,
          type: "task",
          linkTab: "progress",
        });
      }
    }
  }

  await recordAudit({
    actor: req.user,
    action: "TASK_UPDATED",
    targetType: "Task",
    targetId: task._id,
    details: { status: task.status, updatedFields: Object.keys(req.body) },
    req,
  });

  return sendSuccess(res, 200, "Task updated successfully", { task });
});

export const submitTaskWork = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate({
    path: "assignedStudent",
    select: "user assignedMentor internshipProgramme",
    populate: { path: "internshipProgramme", select: "assignedMentor" },
  });

  if (!task) {
    throw new ApiError(404, "Task not found.");
  }

  const isAssignedEmployee =
    task.assignedEmployee &&
    String(task.assignedEmployee) === String(req.user._id);

  const isAssignedStudent =
    task.assignedStudent &&
    String(task.assignedStudent.user) === String(req.user._id);

  if (!isAssignedEmployee && !isAssignedStudent) {
    throw new ApiError(403, "You can only submit updates for your own tasks.");
  }

  task.status = req.body.status;
  if (req.body.status === "submitted") {
    task.submissionDetails = {
      summary: req.body.summary || "",
      submissionUrl: req.body.submissionUrl || "",
      submittedAt: new Date(),
      submittedBy: req.user._id,
    };
  }

  await task.save();

  if (task.status === "submitted") {
    const notifyJobs = [
      notifyAdminsByPermission(ADMIN_PERMISSIONS.MANAGE_TASKS, {
        title: "Task Submitted for Review",
        message: `${req.user.fullName} submitted "${task.title}".`,
        type: "task",
        linkTab: "tasks",
      }),
    ];

    if (isAssignedStudent) {
      const mentorIds = new Set();
      if (task.assignedStudent?.assignedMentor) {
        mentorIds.add(String(task.assignedStudent.assignedMentor));
      }
      if (task.assignedStudent?.internshipProgramme?.assignedMentor) {
        mentorIds.add(
          String(task.assignedStudent.internshipProgramme.assignedMentor),
        );
      }
      if (task.createdBy && String(task.createdBy) !== String(req.user._id)) {
        const creator = await User.findById(task.createdBy)
          .select("role")
          .lean();
        if (creator?.role === ROLES.EMPLOYEE) {
          mentorIds.add(String(task.createdBy));
        }
      }

      for (const mId of mentorIds) {
        notifyJobs.push(
          createNotification({
            recipient: mId,
            title: "Student Submitted Task",
            message: `${req.user.fullName} submitted "${task.title}".`,
            type: "task",
            linkTab: "studentTasks",
          }),
        );
      }
    }

    await Promise.all(notifyJobs);
  }

  return sendSuccess(res, 200, "Task status updated", { task });
});

export const deleteTaskBatch = asyncHandler(async (req, res) => {
  const { batchId } = req.params;
  if (!batchId) {
    throw new ApiError(400, "Batch ID is required.");
  }

  const tasks = await Task.find({ batchId });
  if (tasks.length === 0) {
    throw new ApiError(404, "Task batch not found.");
  }

  for (const task of tasks) {
    await assertCanManageTask(req.user, task);
  }

  const result = await Task.deleteMany({ batchId });

  await recordAudit({
    actor: req.user,
    action: "TASK_BATCH_DELETED",
    targetType: "Task",
    targetId: batchId,
    details: { title: tasks[0].title, deletedCount: result.deletedCount },
    req,
  });

  return sendSuccess(res, 200, "Cohort task deleted for all students", {
    deletedCount: result.deletedCount,
  });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new ApiError(404, "Task not found.");
  }

  await assertCanManageTask(req.user, task);
  await Task.findByIdAndDelete(task._id);

  await recordAudit({
    actor: req.user,
    action: "TASK_DELETED",
    targetType: "Task",
    targetId: task._id,
    details: { title: task.title },
    req,
  });

  return sendSuccess(res, 200, "Task deleted successfully");
});
