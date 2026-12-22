import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const REFRESH_COOKIE_NAME = "sravora_rt";

export function signAccessToken(user) {
  if (!env.jwt.accessSecret) {
    throw new Error("JWT_ACCESS_SECRET is not configured.");
  }
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      tv: user.tokenVersion,
    },
    env.jwt.accessSecret,
    { expiresIn: env.jwt.accessExpiresIn },
  );
}

export function signRefreshToken(user) {
  if (!env.jwt.refreshSecret) {
    throw new Error("JWT_REFRESH_SECRET is not configured.");
  }
  return jwt.sign(
    {
      sub: String(user._id),
      tv: user.tokenVersion,
      jti: crypto.randomUUID(),
    },
    env.jwt.refreshSecret,
    { expiresIn: env.jwt.refreshExpiresIn },
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.accessSecret);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwt.refreshSecret);
}

export function hashOpaqueToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("hex");
}

export function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? "none" : "lax",
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE_NAME, token, getRefreshCookieOptions());
}

export function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? "none" : "lax",
    path: "/api/auth",
  });
}

// "Remember this device": a random token kept in an httpOnly cookie. Only its
// hash is stored on the user, so a stolen database cannot be used to skip OTP.
export const TRUSTED_DEVICE_COOKIE_NAME = "sravora_td";
export const TRUSTED_DEVICE_DAYS = 30;

function trustedDeviceCookieBase() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? "none" : "lax",
    path: "/api/auth",
  };
}

export function setTrustedDeviceCookie(res, token) {
  res.cookie(TRUSTED_DEVICE_COOKIE_NAME, token, {
    ...trustedDeviceCookieBase(),
    maxAge: TRUSTED_DEVICE_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearTrustedDeviceCookie(res) {
  res.clearCookie(TRUSTED_DEVICE_COOKIE_NAME, trustedDeviceCookieBase());
}
