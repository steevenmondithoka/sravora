import { z } from "zod";

const userMessage = z.object({
  role: z.literal("user"),
  content: z
    .string()
    .trim()
    .min(1, "Message is empty")
    .max(1000, "Message is too long (max 1000 characters)"),
});

const assistantMessage = z.object({
  role: z.literal("assistant"),
  content: z
    .string()
    .trim()
    .min(1, "Message is empty")
    // Assistant replies (e.g. full service or internship lists) can exceed 1000 chars
    .transform((s) => s.slice(0, 4000)),
});

const message = z.discriminatedUnion("role", [userMessage, assistantMessage]);

export const chatBodySchema = z.object({
  messages: z
    .array(message)
    .min(1)
    .max(30)
    // Keep only the latest turns to cap cost and context.
    .transform((m) => m.slice(-12))
    .refine(
      (m) => m[m.length - 1].role === "user",
      "Last message must be from the user",
    )
    .transform((m) => {
      // The API requires the first message to be from the user.
      const firstUser = m.findIndex((x) => x.role === "user");
      return m.slice(firstUser);
    }),
});
