import rateLimit from "express-rate-limit";

const limitResponse = (message) => ({
  success: false,
  message,
  errors: [],
});

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: limitResponse("Too many requests. Please try again later."),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: limitResponse(
    "Too many login or password attempts. Please wait 15 minutes and try again.",
  ),
});

export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: limitResponse(
    "Too many session refresh requests. Please wait a moment.",
  ),
});

export const publicSubmissionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: limitResponse(
    "Submission limit reached for this hour. Please try again later.",
  ),
});

export const visitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: limitResponse("Too many visit requests. Please try again later."),
});

export const chatLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: limitResponse(
    "You are sending messages too quickly. Please wait a few minutes and try again.",
  ),
});
