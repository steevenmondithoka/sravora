import { z } from "zod";
import {
  ALL_ACCOUNT_STATUSES,
  ALL_ADMIN_PERMISSIONS,
} from "../constants/roles.js";

const passwordRules = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password cannot exceed 128 characters.")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/[a-z]/, "Password must include at least one lowercase letter.")
  .regex(/[0-9]/, "Password must include at least one number.");

export const objectIdParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid resource ID."),
});

export const createAdminSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  phone: z.string().trim().max(25).optional().default(""),
  password: passwordRules,
  permissions: z.array(z.enum(ALL_ADMIN_PERMISSIONS)).default([]),
});

export const updateAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(25).optional(),
  permissions: z.array(z.enum(ALL_ADMIN_PERMISSIONS)).optional(),
  isEmailVerified: z.boolean().optional(),
});

export const updateAdminStatusSchema = z.object({
  accountStatus: z.enum(ALL_ACCOUNT_STATUSES),
  reason: z.string().trim().max(300).optional().default(""),
});

export const resetAdminAccessSchema = z.object({
  newPassword: passwordRules,
});

export const updatePlatformSettingsSchema = z.object({
  companyName: z.string().trim().min(2).max(120).optional(),
  supportEmail: z.string().trim().email().toLowerCase().optional(),
  supportPhone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(250).optional(),
  publicDomain: z.string().trim().max(200).optional(),
  paymentScannerUrl: z.string().trim().max(500).optional(),
  paymentUpiId: z.string().trim().max(120).optional(),
  paymentAccountName: z.string().trim().max(140).optional(),
  paymentBankDetails: z.string().trim().max(1000).optional(),
  allowInternshipApplications: z.boolean().optional(),
  allowContactEnquiries: z.boolean().optional(),
  maintenanceMode: z.boolean().optional(),
  loginOtpEnabled: z.boolean().optional(),
  // Names for the "Referred By" dropdown. Duplicates (any case) are dropped.
  referrers: z
    .array(z.string().trim().min(1).max(60))
    .max(50)
    .optional()
    .transform((list) =>
      list
        ? list.filter(
            (n, i) =>
              list.findIndex((m) => m.toLowerCase() === n.toLowerCase()) === i,
          )
        : list,
    ),
});
