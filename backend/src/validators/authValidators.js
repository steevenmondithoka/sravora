import { z } from "zod";

const passwordRules = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password cannot exceed 128 characters.")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/[a-z]/, "Password must include at least one lowercase letter.")
  .regex(/[0-9]/, "Password must include at least one number.");

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

export const verifyLoginOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  challengeToken: z.string().trim().min(20, "Invalid login session token."),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit OTP sent to your email."),
  rememberDevice: z.boolean().optional().default(false),
});

export const resendLoginOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  challengeToken: z.string().trim().min(20, "Invalid login session token."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, "Invalid reset token."),
  password: passwordRules,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: passwordRules,
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(10, "Invalid verification token."),
});

export const updateMyProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120)
    .optional(),
  phone: z.string().trim().max(25).optional(),
  college: z.string().trim().max(200).optional(),
  degree: z.string().trim().max(120).optional(),
  academicYear: z.string().trim().max(60).optional(),
});
