import { User } from "../models/User.js";
import { ACCOUNT_STATUS } from "../constants/roles.js";
import { verifyAccessToken } from "../utils/tokens.js";

// Attaches req.user when a valid Bearer token is present; otherwise continues
// as an anonymous visitor. Never rejects the request.
export async function optionalAuthenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) return next();
    const payload = verifyAccessToken(header.slice(7).trim());
    const user = await User.findById(payload.sub)
      .select("fullName email role tokenVersion accountStatus")
      .lean();
    if (
      user &&
      user.tokenVersion === payload.tv &&
      user.accountStatus === ACCOUNT_STATUS.ACTIVE
    ) {
      req.user = user;
    }
  } catch {
    /* invalid or expired token: treat as visitor */
  }
  next();
}
