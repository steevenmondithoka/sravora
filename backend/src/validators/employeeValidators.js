import { z } from "zod";
import { ACCOUNT_STATUS } from "../constants/roles.js";

const passwordRules = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128)
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/[a-z]/, "Password must include at least one lowercase letter.")
  .regex(/[0-9]/, "Password must include at least one number.");

const projectItemSchema = z.object({
  projectName: z.string().trim().min(2).max(140),
  role: z.string().trim().max(100).optional().default("Contributor"),
  status: z
    .enum(["active", "completed", "on_hold"])
    .optional()
    .default("active"),
  notes: z.string().trim().max(500).optional().default(""),
});

export const createEmployeeSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  phone: z.string().trim().max(25).optional().default(""),
  password: passwordRules,
  designation: z.string().trim().min(2).max(120),
  department: z.string().trim().min(2).max(120),
  joiningDate: z.coerce.date().optional(),
  reportingManager: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid reporting manager ID")
    .nullable()
    .optional(),
  assignedProjects: z.array(projectItemSchema).optional().default([]),
});

export const updateEmployeeSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(25).optional(),
  designation: z.string().trim().min(2).max(120).optional(),
  department: z.string().trim().min(2).max(120).optional(),
  joiningDate: z.coerce.date().optional(),
  reportingManager: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid reporting manager ID")
    .nullable()
    .optional(),
  assignedProjects: z.array(projectItemSchema).optional(),
  employmentStatus: z
    .enum(["active", "on_leave", "suspended", "resigned", "terminated"])
    .optional(),
});

export const updateEmployeeStatusSchema = z.object({
  accountStatus: z.enum([
    ACCOUNT_STATUS.ACTIVE,
    ACCOUNT_STATUS.INACTIVE,
    ACCOUNT_STATUS.SUSPENDED,
  ]),
  employmentStatus: z
    .enum(["active", "on_leave", "suspended", "resigned", "terminated"])
    .optional(),
  reason: z.string().trim().max(300).optional().default(""),
});

export const updateMyEmployeeProfileSchema = z.object({
  phone: z.string().trim().max(25),
});
