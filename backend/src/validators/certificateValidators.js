import { z } from "zod";

export const issueCertificateSchema = z.object({
  studentId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid student ID."),
  programmeTitle: z.string().trim().min(2).max(160).optional(),
  issueDate: z.coerce.date().optional(),
});

export const revokeCertificateSchema = z.object({
  revocationReason: z
    .string()
    .trim()
    .min(10, "A clear revocation reason (min 10 characters) is required.")
    .max(500),
});

export const verifyCertificateParamSchema = z.object({
  certificateId: z
    .string()
    .trim()
    .min(6, "Invalid certificate ID.")
    .max(40, "Invalid certificate ID.")
    .regex(/^[A-Za-z0-9-]+$/, "Invalid certificate ID format."),
});
