import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { sendError } from "../utils/apiResponse.js";

export function notFoundHandler(req, res) {
  return sendError(res, 404, `Route not found: ${req.originalUrl}`);
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let errors = err.errors || [];

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    message = `Duplicate value for ${field}. It must be unique.`;
  } else if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid authentication token.";
  } else if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Authentication token expired.";
  } else if (err.name === "MulterError") {
    statusCode = 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file exceeds the maximum allowed size."
        : err.message;
  } else if (!(err instanceof ApiError) && statusCode === 500) {
    message = env.isProd ? "Internal server error" : err.message;
  }

  if (!env.isProd || statusCode >= 500) {
    console.error(
      `[Error ${statusCode}] ${req.method} ${req.originalUrl}:`,
      err,
    );
  }

  return sendError(res, statusCode, message, errors);
}
