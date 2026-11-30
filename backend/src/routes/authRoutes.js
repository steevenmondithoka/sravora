import { Router } from "express";
import {
  login,
  verifyLoginOtp,
  resendLoginOtp,
  refreshAccessToken,
  logout,
  logoutAll,
  getMe,
  getMyAccountDetails,
  updateMyAccountProfile,
  uploadMyAvatar,
  removeMyAvatar,
  forgotPassword,
  resetPassword,
  changePassword,
  verifyEmail,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authLimiter, refreshLimiter } from "../middleware/rateLimiter.js";
import { avatarUpload } from "../middleware/uploadMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  loginSchema,
  verifyLoginOtpSchema,
  resendLoginOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  verifyEmailSchema,
  updateMyProfileSchema,
} from "../validators/authValidators.js";

const router = Router();

router.post(
  "/login",
  authLimiter,
  validateRequest({ body: loginSchema }),
  login,
);
router.post(
  "/verify-login-otp",
  authLimiter,
  validateRequest({ body: verifyLoginOtpSchema }),
  verifyLoginOtp,
);
router.post(
  "/resend-login-otp",
  authLimiter,
  validateRequest({ body: resendLoginOtpSchema }),
  resendLoginOtp,
);
router.post("/refresh", refreshLimiter, refreshAccessToken);
router.post("/logout", logout);
router.post("/logout-all", authenticate, logoutAll);
router.get("/me", authenticate, getMe);
router.get("/me/account", authenticate, getMyAccountDetails);
router.patch(
  "/me/profile",
  authenticate,
  validateRequest({ body: updateMyProfileSchema }),
  updateMyAccountProfile,
);
router.post(
  "/me/avatar",
  authenticate,
  avatarUpload.single("avatar"),
  uploadMyAvatar,
);
router.delete("/me/avatar", authenticate, removeMyAvatar);
router.post(
  "/forgot-password",
  authLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  forgotPassword,
);
router.post(
  "/reset-password",
  authLimiter,
  validateRequest({ body: resetPasswordSchema }),
  resetPassword,
);
router.post(
  "/change-password",
  authenticate,
  validateRequest({ body: changePasswordSchema }),
  changePassword,
);
router.post(
  "/verify-email",
  authLimiter,
  validateRequest({ body: verifyEmailSchema }),
  verifyEmail,
);

export default router;
