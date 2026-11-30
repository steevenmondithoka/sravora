import { ApiError } from "../utils/ApiError.js";

export function validateRequest({ body, query, params } = {}) {
  return (req, _res, next) => {
    const errors = [];

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        errors.push(
          ...result.error.issues.map((issue) => ({
            location: "body",
            field: issue.path.join("."),
            message: issue.message,
          })),
        );
      } else {
        req.body = result.data;
      }
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        errors.push(
          ...result.error.issues.map((issue) => ({
            location: "query",
            field: issue.path.join("."),
            message: issue.message,
          })),
        );
      } else {
        req.query = result.data;
      }
    }

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        errors.push(
          ...result.error.issues.map((issue) => ({
            location: "params",
            field: issue.path.join("."),
            message: issue.message,
          })),
        );
      } else {
        req.params = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new ApiError(400, "Validation failed", errors));
    }

    return next();
  };
}
