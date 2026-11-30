import { z } from "zod";

export const studentIdParamSchema = z.object({
  studentId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid student ID."),
});

export const updateProgressSchema = z.object({
  overallProgressPercentage: z.number().min(0).max(100).optional(),
  adminFeedback: z.string().trim().max(2000).optional(),
  completionStatus: z
    .enum(["not_started", "in_progress", "pending_review"])
    .optional(),
  note: z.string().trim().max(500).optional().default(""),
});

export const approveCompletionSchema = z.object({
  adminFeedback: z.string().trim().max(2000).optional(),
  programmeTitle: z.string().trim().min(2).max(160).optional(),
});

export const createMilestoneSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional().default(""),
  dueDate: z.coerce.date().nullable().optional(),
});

export const updateMilestoneSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  dueDate: z.coerce.date().nullable().optional(),
  status: z
    .enum([
      "pending",
      "in_progress",
      "submitted",
      "completed",
      "needs_revision",
    ])
    .optional(),
  feedback: z.string().trim().max(1000).optional(),
});

export const createTaskSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().max(3000).optional().default(""),
    assignedEmployee: z
      .string()
      .regex(/^[a-f\d]{24}$/i, "Invalid employee user ID")
      .nullable()
      .optional(),
    assignedStudent: z
      .string()
      .regex(/^[a-f\d]{24}$/i, "Invalid student profile ID")
      .nullable()
      .optional(),
    assignedInternship: z
      .string()
      .regex(/^[a-f\d]{24}$/i, "Invalid internship programme ID")
      .nullable()
      .optional(),
    dueDate: z.coerce.date().nullable().optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  })
  .refine(
    (data) =>
      Boolean(
        data.assignedEmployee ||
        data.assignedStudent ||
        data.assignedInternship,
      ),
    {
      message:
        "Assign the task to an internship programme, a specific student, or an employee.",
      path: ["assignedStudent"],
    },
  );

export const updateTaskByAdminSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(3000).optional(),
  assignedEmployee: z
    .string()
    .regex(/^[a-f\d]{24}$/i)
    .nullable()
    .optional(),
  assignedStudent: z
    .string()
    .regex(/^[a-f\d]{24}$/i)
    .nullable()
    .optional(),
  dueDate: z.coerce.date().nullable().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  status: z
    .enum([
      "pending",
      "in_progress",
      "submitted",
      "completed",
      "revision_requested",
    ])
    .optional(),
  reviewComments: z.string().trim().max(1500).optional(),
});

export const submitTaskWorkSchema = z.object({
  status: z.enum(["in_progress", "submitted"]),
  summary: z.string().trim().max(2000).optional().default(""),
  submissionUrl: z
    .string()
    .trim()
    .refine(
      (v) => !v || /^https?:\/\/\S+\.\S+/.test(v),
      "Enter a valid URL starting with http:// or https://",
    )
    .optional()
    .default(""),
});
