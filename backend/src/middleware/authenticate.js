import { User } from "../models/User.js";
import { ACCOUNT_STATUS } from "../constants/roles.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { verifyAccessToken } from "../utils/tokens.js";

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required.");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, "Authentication token missing.");
  }

  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub);

  if (!user) {
    throw new ApiError(401, "User account no longer exists.");
  }

  if (user.tokenVersion !== payload.tv) {
    throw new ApiError(
      401,
      "Session has been invalidated. Please log in again.",
    );
  }

  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    throw new ApiError(
      403,
      "Your account is suspended. Contact administration.",
    );
  }

  if (user.accountStatus === ACCOUNT_STATUS.INACTIVE) {
    throw new ApiError(403, "Your account is inactive.");
  }

  if (user.accountStatus === ACCOUNT_STATUS.PENDING) {
    throw new ApiError(403, "Your account is pending activation.");
  }

  req.user = user;
  next();
});
