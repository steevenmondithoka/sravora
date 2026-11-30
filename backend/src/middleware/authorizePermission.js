import { ROLES } from "../constants/roles.js";
import { ApiError } from "../utils/ApiError.js";

export function authorizePermission(...requiredPermissions) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required."));
    }

    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }

    if (req.user.role !== ROLES.ADMIN) {
      return next(
        new ApiError(403, "Insufficient role privileges for this operation."),
      );
    }

    const userPermissions = req.user.permissions || [];
    const hasAll = requiredPermissions.every((perm) =>
      userPermissions.includes(perm),
    );

    if (!hasAll) {
      return next(
        new ApiError(
          403,
          "Your admin account does not have the required permissions.",
        ),
      );
    }

    return next();
  };
}
