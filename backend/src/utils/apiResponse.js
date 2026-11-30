export function sendSuccess(
  res,
  statusCode = 200,
  message = "Operation completed successfully",
  data = null,
  meta = undefined,
) {
  const payload = {
    success: true,
    message,
    data: data ?? {},
  };
  if (meta) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

export function sendError(
  res,
  statusCode = 500,
  message = "An error occurred",
  errors = [],
) {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}
