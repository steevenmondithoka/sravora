import { z } from "zod";

// Empty strings from filter forms are treated as "not provided".
const optionalText = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || /^\d{4}-\d{2}-\d{2}$/.test(v), {
    message: "Use the YYYY-MM-DD date format.",
  })
  .refine((v) => v === undefined || !Number.isNaN(Date.parse(v)), {
    message: "Invalid date.",
  });

const optionalObjectId = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || /^[a-f\d]{24}$/i.test(v), {
    message: "Invalid resource ID.",
  });

const dateRangeOrder = (data, ctx) => {
  if (data.from && data.to && data.from > data.to) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["to"],
      message: "End date cannot be before the start date.",
    });
  }
};

export const STUDENT_EXPORT_STATUSES = [
  "active",
  "completed",
  "on_hold",
  "withdrawn",
];

export const studentExportQuerySchema = z
  .object({
    internship: optionalObjectId,
    status: z
      .enum(STUDENT_EXPORT_STATUSES)
      .optional()
      .or(z.literal("").transform(() => undefined)),
    from: optionalDate,
    to: optionalDate,
    college: optionalText(200),
    search: optionalText(100),
  })
  .superRefine(dateRangeOrder);

export const CAREER_EXPORT_STATUSES = [
  "Pending",
  "Under Review",
  "Shortlisted",
  "Hired",
  "Rejected",
];

export const jobApplicantExportQuerySchema = z
  .object({
    position: optionalText(120),
    search: optionalText(100),
    status: z
      .enum(CAREER_EXPORT_STATUSES)
      .optional()
      .or(z.literal("").transform(() => undefined)),
    from: optionalDate,
    to: optionalDate,
  })
  .superRefine(dateRangeOrder);

export const APPLICATION_EXPORT_STATUSES = [
  "Pending",
  "Under Review",
  "Shortlisted",
  "Accepted",
  "Rejected",
];

export const APPLICATION_PAYMENT_STATUSES = [
  "not_initiated",
  "pending",
  "verified",
  "refunded",
];

export const internshipApplicationExportQuerySchema = z
  .object({
    internship: optionalObjectId,
    domain: optionalText(100),
    status: z
      .enum(APPLICATION_EXPORT_STATUSES)
      .optional()
      .or(z.literal("").transform(() => undefined)),
    paymentStatus: z
      .enum(APPLICATION_PAYMENT_STATUSES)
      .optional()
      .or(z.literal("").transform(() => undefined)),
    from: optionalDate,
    to: optionalDate,
    college: optionalText(200),
    search: optionalText(100),
  })
  .superRefine(dateRangeOrder);
