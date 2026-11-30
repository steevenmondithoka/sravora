import { z } from "zod";

export const createContactEnquirySchema = z.object({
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
  service: z.string().trim().min(1, "Choose a service.").max(120),
  message: z
    .string()
    .trim()
    .min(20, "Please describe your project in at least 20 characters.")
    .max(3000),
  website: z.string().optional().default(""),
});

export const updateContactEnquirySchema = z.object({
  status: z.enum(["new", "in_progress", "replied", "closed"]).optional(),
  adminRemarks: z.string().trim().max(1500).optional(),
});
