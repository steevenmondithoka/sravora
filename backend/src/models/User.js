import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import {
  ALL_ROLES,
  ALL_ACCOUNT_STATUSES,
  ACCOUNT_STATUS,
  ALL_ADMIN_PERMISSIONS,
} from "../constants/roles.js";

const refreshSessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    rotatedAt: { type: Date, default: null },
    userAgent: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const trustedDeviceSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    userAgent: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [120, "Full name cannot exceed 120 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email format"],
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: "",
    },
    avatarPublicId: {
      type: String,
      trim: true,
      default: "",
      select: false,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ALL_ROLES,
      required: true,
    },
    permissions: {
      type: [String],
      enum: ALL_ADMIN_PERMISSIONS,
      default: [],
    },
    accountStatus: {
      type: String,
      enum: ALL_ACCOUNT_STATUSES,
      default: ACCOUNT_STATUS.ACTIVE,
      index: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    loginOtpHash: {
      type: String,
      select: false,
    },
    loginOtpChallengeHash: {
      type: String,
      select: false,
    },
    loginOtpExpires: {
      type: Date,
      select: false,
    },
    loginOtpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    loginOtpLastSentAt: {
      type: Date,
      select: false,
    },
    refreshTokenHashes: {
      type: [refreshSessionSchema],
      default: [],
      select: false,
    },
    // Devices the user chose to "remember" so they can skip the login OTP.
    trustedDevices: {
      type: [trustedDeviceSchema],
      default: [],
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ role: 1, accountStatus: 1 });

userSchema.methods.comparePassword = async function comparePassword(plainText) {
  return bcrypt.compare(plainText, this.passwordHash);
};

userSchema.statics.hashPassword = async function hashPassword(plainText) {
  return bcrypt.hash(plainText, 12);
};

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.avatarPublicId;
    delete ret.refreshTokenHashes;
    delete ret.trustedDevices;
    delete ret.passwordResetTokenHash;
    delete ret.passwordResetExpires;
    delete ret.emailVerificationTokenHash;
    delete ret.emailVerificationExpires;
    delete ret.loginOtpHash;
    delete ret.loginOtpChallengeHash;
    delete ret.loginOtpExpires;
    delete ret.loginOtpAttempts;
    delete ret.loginOtpLastSentAt;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model("User", userSchema);
