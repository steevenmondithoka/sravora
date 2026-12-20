import { z } from "zod";

export const createCareerApplicationSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => !v || /^\+?[\d\s\-()]{7,20}$/.test(v),
      "Enter a valid phone number.",
    )
    .optional()
    .default(""),
  role: z.string().trim().min(1, "Choose a role.").max(120),
  link: z
    .string()
    .trim()
    .refine(
      (v) => !v || /^https?:\/\/\S+\.\S+/.test(v),
      "Enter a full link starting with https://",
    )
    .optional()
    .default(""),
  skills: z
    .string()
    .trim()
    .min(2, "Please list your technical skills.")
    .max(600),
  message: z
    .string()
    .trim()
    .min(20, "Tell us a little about yourself (20 characters or more).")
    .max(3000),
  website: z.string().optional().default(""),
});

export const updateCareerApplicationSchema = z.object({
  status: z
    .enum(["Pending", "Under Review", "Shortlisted", "Hired", "Rejected"])
    .optional(),
  adminRemarks: z.string().trim().max(1500).optional(),
});

export const createCareerOpeningSchema = z.object({
  title: z.string().trim().min(2, "Job title is required.").max(140),
  type: z
    .enum(["Full-time", "Part-time", "Contract"])
    .optional()
    .default("Full-time"),
  location: z.string().trim().min(2, "Location is required.").max(140),
  summary: z.string().trim().min(10, "Summary is required.").max(2000),
  responsibilities: z.array(z.string().trim().min(2)).optional().default([]),
  requirements: z.array(z.string().trim().min(2)).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

export const updateCareerOpeningSchema = createCareerOpeningSchema.partial();
