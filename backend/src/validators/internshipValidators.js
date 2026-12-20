import { z } from "zod";
import { REFERRED_BY_OPTIONS } from "../models/InternshipApplication.js";

const passwordRules = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128)
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/[a-z]/, "Password must include at least one lowercase letter.")
  .regex(/[0-9]/, "Password must include at least one number.");

const optionalObjectId = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid ID format")
  .or(z.literal(""))
  .nullable()
  .optional();

export const createInternshipSchema = z.object({
  title: z.string().trim().min(2).max(140),
  domain: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(2500),
  duration: z.string().trim().max(100).optional(),
  programmeFee: z
    .object({
      amount: z.number().min(0).nullable().optional(),
      currency: z.string().trim().max(10).optional(),
      feeNote: z.string().trim().max(300).optional(),
    })
    .optional(),
  trainingFormat: z
    .enum(["Online", "Offline", "Hybrid", "To be announced"])
    .optional(),
  assignedMentor: optionalObjectId,
  eligibility: z.string().trim().max(1000).optional(),
  learningObjectives: z.array(z.string().trim().min(2)).optional(),
  isActive: z.boolean().optional(),
});

export const updateInternshipSchema = createInternshipSchema.partial();

export const createApplicationSchema = z.object({
  applicantName: z.string().trim().min(2).max(120),
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s\-()]{7,20}$/, "Enter a valid phone number."),
  college: z.string().trim().min(2).max(200),
  degree: z.string().trim().min(2).max(120),
  academicYear: z.string().trim().min(1).max(60),
  preferredDomain: z.string().trim().min(2).max(100),
  internshipProgramme: optionalObjectId,
  skills: z.string().trim().max(600).optional().default(""),
  motivation: z.string().trim().min(20).max(3000),
  paymentTransactionId: z.string().trim().max(120).optional().default(""),
  referredBy: z
    .enum(["", ...REFERRED_BY_OPTIONS])
    .optional()
    .default(""),
});

export const reviewApplicationSchema = z.object({
  applicationStatus: z.enum([
    "Pending",
    "Under Review",
    "Shortlisted",
    "Accepted",
    "Rejected",
  ]),
  paymentStatus: z
    .enum(["not_initiated", "pending", "verified", "refunded"])
    .optional(),
  adminRemarks: z.string().trim().max(1000).optional().default(""),
});

export const enrollStudentSchema = z.object({
  applicationId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid application ID")
    .optional(),
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  phone: z.string().trim().max(25).optional(),
  college: z.string().trim().max(200).optional(),
  degree: z.string().trim().max(120).optional(),
  academicYear: z.string().trim().max(60).optional(),
  internshipDomain: z.string().trim().min(2).max(100).optional(),
  internshipProgramme: optionalObjectId,
  assignedMentor: optionalObjectId,
  startDate: z.coerce.date().nullable().optional(),
  endDate: z.coerce.date().nullable().optional(),
  initialPassword: passwordRules,
  enrollmentFeeVerified: z.boolean().optional().default(false),
});

export const updateStudentByAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(25).optional(),
  college: z.string().trim().max(200).optional(),
  degree: z.string().trim().max(120).optional(),
  academicYear: z.string().trim().max(60).optional(),
  internshipDomain: z.string().trim().min(2).max(100).optional(),
  internshipProgramme: optionalObjectId,
  assignedMentor: optionalObjectId,
  startDate: z.coerce.date().nullable().optional(),
  endDate: z.coerce.date().nullable().optional(),
  internshipStatus: z
    .enum(["enrolled", "in_progress", "completed", "on_hold", "withdrawn"])
    .optional(),
  enrollmentFeeVerified: z.boolean().optional(),
});

export const updateMyStudentProfileSchema = z.object({
  phone: z.string().trim().max(25).optional(),
  college: z.string().trim().min(2).max(200).optional(),
  degree: z.string().trim().min(2).max(120).optional(),
  academicYear: z.string().trim().min(1).max(60).optional(),
});
