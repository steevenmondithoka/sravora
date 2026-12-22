import crypto from "crypto";
import path from "path";
import { User } from "../models/User.js";
import { PlatformSetting } from "../models/PlatformSetting.js";
import { StudentProfile } from "../models/StudentProfile.js";
import { EmployeeProfile } from "../models/EmployeeProfile.js";
import { ROLES, ACCOUNT_STATUS, ROLE_DASHBOARDS } from "../constants/roles.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  REFRESH_COOKIE_NAME,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashOpaqueToken,
  generateRandomToken,
  setRefreshCookie,
  clearRefreshCookie,
  TRUSTED_DEVICE_COOKIE_NAME,
  TRUSTED_DEVICE_DAYS,
  setTrustedDeviceCookie,
  clearTrustedDeviceCookie,
} from "../utils/tokens.js";
import { recordAudit } from "../services/auditService.js";
import {
  sendPasswordResetEmail,
  sendLoginOtpEmail,
} from "../services/emailService.js";
import {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} from "../services/uploadService.js";

const MAX_OTP_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;

function sanitizeUserResponse(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl || "",
    role: user.role,
    permissions: user.permissions,
    accountStatus: user.accountStatus,
    isEmailVerified: user.isEmailVerified,
    lastLogin: user.lastLogin,
    dashboardRoute: ROLE_DASHBOARDS[user.role] || "/",
  };
}

function generateNumericOtp(length = 6) {
  const min = 10 ** (length - 1);
  const max = 10 ** length;
  return String(crypto.randomInt(min, max));
}

function safeHashCompare(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

async function issueLoginSession(user, req, res) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const refreshHash = hashOpaqueToken(refreshToken);

  const now = new Date();
  const activeSessions = (user.refreshTokenHashes || [])
    .filter((s) => s.expiresAt > now)
    .slice(-4);

  activeSessions.push({
    tokenHash: refreshHash,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    userAgent: req.get("user-agent") || "",
  });

  user.refreshTokenHashes = activeSessions;
  user.lastLogin = now;
  await user.save();

  setRefreshCookie(res, refreshToken);

  await recordAudit({
    actor: user,
    action: "USER_LOGIN",
    targetType: "User",
    targetId: user._id,
    req,
  });

  return sendSuccess(res, 200, "Logged in successfully", {
    otpRequired: false,
    accessToken,
    user: sanitizeUserResponse(user),
  });
}

// ---- Login OTP rules + "Remember this device" ----------------------------
const TRUSTED_DEVICE_ROLES = [ROLES.STUDENT, ROLES.EMPLOYEE];
const MAX_TRUSTED_DEVICES = 5;

// Is an emailed OTP required for this user right now?
// 1) LOGIN_OTP_ENABLED=false on the server is a hard emergency override (everyone).
// 2) The Super Admin switch (Platform Settings) turns OTP off for students and
//    mentors only. Admins and super admins always keep OTP.
async function isLoginOtpRequired(user) {
  if (!env.auth.loginOtpEnabled) return false;
  const settings = await PlatformSetting.findOne({ key: "default" })
    .select("loginOtpEnabled")
    .lean();
  if (
    settings?.loginOtpEnabled === false &&
    TRUSTED_DEVICE_ROLES.includes(user.role)
  ) {
    return false;
  }
  return true;
}

// True when this browser holds a valid, unexpired "remembered device" cookie.
function hasTrustedDevice(user, req) {
  if (!TRUSTED_DEVICE_ROLES.includes(user.role)) return false;
  const token = req.cookies?.[TRUSTED_DEVICE_COOKIE_NAME];
  if (!token) return false;
  const tokenHash = hashOpaqueToken(token);
  const now = new Date();
  return (user.trustedDevices || []).some(
    (d) => d.expiresAt > now && safeHashCompare(d.tokenHash, tokenHash),
  );
}

// Saves a new remembered device (hash only) and sets the browser cookie.
function storeTrustedDevice(user, req, res) {
  if (!TRUSTED_DEVICE_ROLES.includes(user.role)) return;
  const token = generateRandomToken(32);
  const now = new Date();
  const kept = (user.trustedDevices || [])
    .filter((d) => d.expiresAt > now)
    .slice(-(MAX_TRUSTED_DEVICES - 1));
  kept.push({
    tokenHash: hashOpaqueToken(token),
    expiresAt: new Date(
      now.getTime() + TRUSTED_DEVICE_DAYS * 24 * 60 * 60 * 1000,
    ),
    userAgent: req.get("user-agent") || "",
    createdAt: now,
  });
  user.trustedDevices = kept;
  setTrustedDeviceCookie(res, token);
}

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select(
    "+passwordHash +refreshTokenHashes +loginOtpHash +loginOtpChallengeHash +loginOtpExpires +loginOtpAttempts +loginOtpLastSentAt +trustedDevices",
  );

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid email or password.");
  }

  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    throw new ApiError(
      403,
      "This account has been suspended. Contact an administrator.",
    );
  }

  if (user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
    throw new ApiError(
      403,
      `Account is currently ${user.accountStatus}. Access denied.`,
    );
  }

  if (!(await isLoginOtpRequired(user))) {
    return issueLoginSession(user, req, res);
  }

  // "Remember this device": skip the OTP on a device verified within 30 days.
  if (hasTrustedDevice(user, req)) {
    await recordAudit({
      actor: user,
      action: "LOGIN_OTP_SKIPPED_TRUSTED_DEVICE",
      targetType: "User",
      targetId: user._id,
      req,
    });
    return issueLoginSession(user, req, res);
  }

  const ttlMinutes = env.auth.loginOtpTtlMinutes;
  const otp = generateNumericOtp(6);
  const challengeToken = generateRandomToken(32);

  user.loginOtpHash = hashOpaqueToken(otp);
  user.loginOtpChallengeHash = hashOpaqueToken(challengeToken);
  user.loginOtpExpires = new Date(Date.now() + ttlMinutes * 60 * 1000);
  user.loginOtpAttempts = 0;
  user.loginOtpLastSentAt = new Date();
  await user.save();

  const emailResult = await sendLoginOtpEmail(user, otp, ttlMinutes);
  if (!emailResult.sent) {
    user.loginOtpHash = undefined;
    user.loginOtpChallengeHash = undefined;
    user.loginOtpExpires = undefined;
    user.loginOtpAttempts = 0;
    await user.save();
    throw new ApiError(
      503,
      !env.isProd && emailResult.reason
        ? `Unable to send login OTP email: ${emailResult.reason}`
        : "Unable to send login OTP email right now. Please try again later.",
    );
  }

  await recordAudit({
    actor: user,
    action: "LOGIN_OTP_SENT",
    targetType: "User",
    targetId: user._id,
    req,
  });

  return sendSuccess(
    res,
    200,
    "A 6-digit verification OTP has been sent to your email.",
    {
      otpRequired: true,
      challengeToken,
      email: user.email,
      expiresInSeconds: ttlMinutes * 60,
    },
  );
});

export const verifyLoginOtp = asyncHandler(async (req, res) => {
  const { email, challengeToken, otp, rememberDevice } = req.body;

  const user = await User.findOne({ email }).select(
    "+refreshTokenHashes +loginOtpHash +loginOtpChallengeHash +loginOtpExpires +loginOtpAttempts +loginOtpLastSentAt +trustedDevices",
  );

  if (!user) {
    throw new ApiError(400, "Invalid or expired login session.");
  }

  if (user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
    throw new ApiError(
      403,
      `Account is currently ${user.accountStatus}. Access denied.`,
    );
  }

  const expectedChallengeHash = hashOpaqueToken(challengeToken);
  if (
    !user.loginOtpChallengeHash ||
    !safeHashCompare(user.loginOtpChallengeHash, expectedChallengeHash)
  ) {
    throw new ApiError(400, "Invalid login session. Please sign in again.");
  }

  if (!user.loginOtpExpires || user.loginOtpExpires <= new Date()) {
    user.loginOtpHash = undefined;
    user.loginOtpChallengeHash = undefined;
    user.loginOtpExpires = undefined;
    user.loginOtpAttempts = 0;
    await user.save();
    throw new ApiError(400, "OTP has expired. Please sign in again.");
  }

  const submittedOtpHash = hashOpaqueToken(otp);
  if (!safeHashCompare(user.loginOtpHash, submittedOtpHash)) {
    const nextAttempts = (user.loginOtpAttempts || 0) + 1;
    user.loginOtpAttempts = nextAttempts;

    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      user.loginOtpHash = undefined;
      user.loginOtpChallengeHash = undefined;
      user.loginOtpExpires = undefined;
      user.loginOtpAttempts = 0;
      await user.save();
      throw new ApiError(
        401,
        "Too many invalid OTP attempts. Please sign in again.",
      );
    }

    await user.save();
    throw new ApiError(
      400,
      `Invalid OTP. ${MAX_OTP_ATTEMPTS - nextAttempts} attempt(s) remaining.`,
    );
  }

  user.loginOtpHash = undefined;
  user.loginOtpChallengeHash = undefined;
  user.loginOtpExpires = undefined;
  user.loginOtpAttempts = 0;
  user.loginOtpLastSentAt = undefined;

  if (rememberDevice) {
    storeTrustedDevice(user, req, res);
  }

  return issueLoginSession(user, req, res);
});

export const resendLoginOtp = asyncHandler(async (req, res) => {
  const { email, challengeToken } = req.body;

  const user = await User.findOne({ email }).select(
    "+loginOtpHash +loginOtpChallengeHash +loginOtpExpires +loginOtpAttempts +loginOtpLastSentAt",
  );

  if (!user || user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
    throw new ApiError(400, "Invalid login session. Please sign in again.");
  }

  const expectedChallengeHash = hashOpaqueToken(challengeToken);
  if (
    !user.loginOtpChallengeHash ||
    !safeHashCompare(user.loginOtpChallengeHash, expectedChallengeHash) ||
    !user.loginOtpExpires ||
    user.loginOtpExpires <= new Date()
  ) {
    throw new ApiError(400, "Login session expired. Please sign in again.");
  }

  if (
    user.loginOtpLastSentAt &&
    Date.now() - user.loginOtpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS
  ) {
    throw new ApiError(
      429,
      "Please wait 30 seconds before requesting another OTP.",
    );
  }

  const ttlMinutes = env.auth.loginOtpTtlMinutes;
  const otp = generateNumericOtp(6);

  user.loginOtpHash = hashOpaqueToken(otp);
  user.loginOtpExpires = new Date(Date.now() + ttlMinutes * 60 * 1000);
  user.loginOtpAttempts = 0;
  user.loginOtpLastSentAt = new Date();
  await user.save();

  const emailResult = await sendLoginOtpEmail(user, otp, ttlMinutes);
  if (!emailResult.sent) {
    throw new ApiError(
      503,
      "Unable to resend login OTP email right now. Please try again later.",
    );
  }

  await recordAudit({
    actor: user,
    action: "LOGIN_OTP_RESENT",
    targetType: "User",
    targetId: user._id,
    req,
  });

  return sendSuccess(
    res,
    200,
    "A new 6-digit OTP has been sent to your email.",
    {
      expiresInSeconds: ttlMinutes * 60,
    },
  );
});

export const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!incomingToken) {
    throw new ApiError(401, "Refresh token missing.");
  }

  let payload;
  try {
    payload = verifyRefreshToken(incomingToken);
  } catch {
    clearRefreshCookie(res);
    throw new ApiError(401, "Invalid or expired refresh token.");
  }

  const user = await User.findById(payload.sub).select("+refreshTokenHashes");
  if (!user || user.tokenVersion !== payload.tv) {
    clearRefreshCookie(res);
    throw new ApiError(401, "Session is no longer valid.");
  }

  if (user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
    clearRefreshCookie(res);
    throw new ApiError(403, "Account is not active.");
  }

  const incomingHash = hashOpaqueToken(incomingToken);
  const now = new Date();
  const GRACE_MS = 15 * 1000;

  const matched = (user.refreshTokenHashes || []).find(
    (s) => s.tokenHash === incomingHash && s.expiresAt > now,
  );

  if (!matched) {
    user.refreshTokenHashes = [];
    user.tokenVersion += 1;
    user.trustedDevices = [];
    await user.save();
    clearRefreshCookie(res);
    throw new ApiError(
      401,
      "Refresh token reuse detected. Please log in again.",
    );
  }

  // Concurrent request from another tab/component within 15s: return fresh access token without revoking
  if (matched.rotatedAt) {
    if (now.getTime() - new Date(matched.rotatedAt).getTime() <= GRACE_MS) {
      const accessToken = signAccessToken(user);
      return sendSuccess(res, 200, "Token refreshed", {
        accessToken,
        user: sanitizeUserResponse(user),
      });
    }
    user.refreshTokenHashes = [];
    user.tokenVersion += 1;
    user.trustedDevices = [];
    await user.save();
    clearRefreshCookie(res);
    throw new ApiError(
      401,
      "Refresh token reuse detected. Please log in again.",
    );
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  const newRefreshHash = hashOpaqueToken(newRefreshToken);

  // Keep recently rotated token briefly for concurrent requests; prune older ones
  user.refreshTokenHashes = user.refreshTokenHashes
    .filter((s) => {
      if (s.expiresAt <= now) return false;
      if (s.tokenHash === incomingHash) return true;
      if (
        s.rotatedAt &&
        now.getTime() - new Date(s.rotatedAt).getTime() > GRACE_MS
      ) {
        return false;
      }
      return true;
    })
    .map((s) =>
      s.tokenHash === incomingHash ? { ...s.toObject(), rotatedAt: now } : s,
    )
    .concat({
      tokenHash: newRefreshHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      rotatedAt: null,
      userAgent: req.get("user-agent") || "",
    })
    .slice(-10);

  await user.save();
  setRefreshCookie(res, newRefreshToken);

  return sendSuccess(res, 200, "Token refreshed", {
    accessToken: newAccessToken,
    user: sanitizeUserResponse(user),
  });
});

export const logout = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (incomingToken) {
    try {
      const payload = verifyRefreshToken(incomingToken);
      const incomingHash = hashOpaqueToken(incomingToken);
      const user = await User.findById(payload.sub).select(
        "+refreshTokenHashes",
      );
      if (user) {
        user.refreshTokenHashes = (user.refreshTokenHashes || []).filter(
          (s) => s.tokenHash !== incomingHash,
        );
        await user.save();
        await recordAudit({
          actor: user,
          action: "USER_LOGOUT",
          targetType: "User",
          targetId: user._id,
          req,
        });
      }
    } catch {
      // Token may already be expired; clear cookie regardless
    }
  }

  clearRefreshCookie(res);
  return sendSuccess(res, 200, "Logged out successfully");
});

export const logoutAll = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+refreshTokenHashes");
  user.refreshTokenHashes = [];
  user.tokenVersion += 1;
  user.trustedDevices = [];
  await user.save();

  clearRefreshCookie(res);
  clearTrustedDeviceCookie(res);

  await recordAudit({
    actor: user,
    action: "USER_LOGOUT_ALL",
    targetType: "User",
    targetId: user._id,
    req,
  });

  return sendSuccess(res, 200, "All active sessions have been signed out.");
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, "Authenticated user fetched", {
    user: sanitizeUserResponse(req.user),
  });
});

export const getMyAccountDetails = asyncHandler(async (req, res) => {
  let studentProfile = null;
  let employeeProfile = null;

  if (req.user.role === ROLES.STUDENT) {
    studentProfile = await StudentProfile.findOne({ user: req.user._id })
      .populate("internshipProgramme", "title domain duration")
      .populate("assignedMentor", "fullName email")
      .lean();
  } else if (req.user.role === ROLES.EMPLOYEE) {
    employeeProfile = await EmployeeProfile.findOne({ user: req.user._id })
      .populate("reportingManager", "fullName email")
      .lean();
  }

  return sendSuccess(res, 200, "Account details fetched", {
    user: sanitizeUserResponse(req.user),
    studentProfile,
    employeeProfile,
  });
});

export const updateMyAccountProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, "User account not found.");
  }

  const { fullName, phone, college, degree, academicYear } = req.body;

  if (fullName !== undefined) user.fullName = fullName;
  if (phone !== undefined) user.phone = phone;
  await user.save();

  let studentProfile = null;
  let employeeProfile = null;

  if (user.role === ROLES.STUDENT) {
    const stu = await StudentProfile.findOne({ user: user._id });
    if (stu) {
      if (fullName !== undefined) stu.fullName = fullName;
      if (phone !== undefined) stu.phone = phone;
      if (college !== undefined) stu.college = college;
      if (degree !== undefined) stu.degree = degree;
      if (academicYear !== undefined) stu.academicYear = academicYear;
      await stu.save();
      studentProfile = stu;
    }
  } else if (user.role === ROLES.EMPLOYEE) {
    const emp = await EmployeeProfile.findOne({ user: user._id });
    if (emp) {
      if (fullName !== undefined) emp.fullName = fullName;
      if (phone !== undefined) emp.phone = phone;
      await emp.save();
      employeeProfile = emp;
    }
  }

  await recordAudit({
    actor: user,
    action: "ACCOUNT_PROFILE_UPDATED",
    targetType: "User",
    targetId: user._id,
    details: { updatedFields: Object.keys(req.body) },
    req,
  });

  return sendSuccess(res, 200, "Account profile updated successfully", {
    user: sanitizeUserResponse(user),
    studentProfile,
    employeeProfile,
  });
});

export const uploadMyAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(
      400,
      "Please select an image file (PNG, JPG, JPEG, or WEBP).",
    );
  }

  const user = await User.findById(req.user._id).select("+avatarPublicId");
  if (!user) {
    throw new ApiError(404, "User account not found.");
  }

  const ext = path.extname(req.file.originalname || "").toLowerCase();
  const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
    folder: "sravora/avatars",
    resourceType: "image",
    accessType: "upload",
    publicIdPrefix: `avatar-${String(user._id).slice(-6)}`,
    extension: ext,
  });

  const previousPublicId = user.avatarPublicId;
  user.avatarUrl = uploaded.url;
  user.avatarPublicId = uploaded.publicId;
  await user.save();

  if (previousPublicId && previousPublicId !== uploaded.publicId) {
    await deleteFromCloudinary(previousPublicId, "image", "upload");
  }

  await recordAudit({
    actor: user,
    action: "ACCOUNT_AVATAR_UPDATED",
    targetType: "User",
    targetId: user._id,
    req,
  });

  return sendSuccess(res, 200, "Profile picture updated", {
    user: sanitizeUserResponse(user),
  });
});

export const removeMyAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+avatarPublicId");
  if (!user) {
    throw new ApiError(404, "User account not found.");
  }

  if (user.avatarPublicId) {
    await deleteFromCloudinary(user.avatarPublicId, "image", "upload");
  }

  user.avatarUrl = "";
  user.avatarPublicId = "";
  await user.save();

  return sendSuccess(res, 200, "Profile picture removed", {
    user: sanitizeUserResponse(user),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email }).select(
    "+passwordResetTokenHash +passwordResetExpires",
  );

  let emailStatus = { sent: false };

  if (user && user.accountStatus === ACCOUNT_STATUS.ACTIVE) {
    const rawToken = generateRandomToken(32);
    user.passwordResetTokenHash = hashOpaqueToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
    emailStatus = await sendPasswordResetEmail(user, resetUrl);

    await recordAudit({
      actor: user,
      action: "PASSWORD_RESET_REQUESTED",
      targetType: "User",
      targetId: user._id,
      details: { emailSent: emailStatus.sent },
      req,
    });
  }

  return sendSuccess(
    res,
    200,
    "If an active account matches that email, a password reset link has been sent.",
    { emailDelivery: emailStatus.sent ? "sent" : "logged_or_skipped" },
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = hashOpaqueToken(token);

  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select("+passwordHash +refreshTokenHashes");

  if (!user) {
    throw new ApiError(400, "Reset token is invalid or has expired.");
  }

  user.passwordHash = await User.hashPassword(password);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokenHashes = [];
  user.tokenVersion += 1;
  user.trustedDevices = [];
  await user.save();

  clearRefreshCookie(res);

  await recordAudit({
    actor: user,
    action: "PASSWORD_RESET_COMPLETED",
    targetType: "User",
    targetId: user._id,
    req,
  });

  return sendSuccess(
    res,
    200,
    "Password has been reset successfully. Please log in with your new password.",
  );
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select(
    "+passwordHash +refreshTokenHashes",
  );

  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(400, "Current password is incorrect.");
  }

  user.passwordHash = await User.hashPassword(newPassword);
  user.refreshTokenHashes = [];
  user.tokenVersion += 1;
  user.trustedDevices = [];
  await user.save();

  clearRefreshCookie(res);

  await recordAudit({
    actor: user,
    action: "PASSWORD_CHANGED",
    targetType: "User",
    targetId: user._id,
    req,
  });

  return sendSuccess(
    res,
    200,
    "Password updated successfully. Please log in again.",
  );
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  const tokenHash = hashOpaqueToken(token);

  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new ApiError(400, "Verification token is invalid or has expired.");
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  await recordAudit({
    actor: user,
    action: "EMAIL_VERIFIED",
    targetType: "User",
    targetId: user._id,
    req,
  });

  return sendSuccess(res, 200, "Email address verified successfully.");
});
