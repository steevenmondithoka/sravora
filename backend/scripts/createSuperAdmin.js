import dotenv from "dotenv";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { User } from "../src/models/User.js";
import { AuditLog } from "../src/models/AuditLog.js";
import {
  ROLES,
  ACCOUNT_STATUS,
  ALL_ADMIN_PERMISSIONS,
} from "../src/constants/roles.js";

dotenv.config();

async function createSuperAdmin() {
  const fullName = process.env.SUPER_ADMIN_NAME || "SRAVORA Super Admin";
  const email = (process.env.SUPER_ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD || "";

  if (!email || !password) {
    throw new Error(
      "Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD in backend/.env before running this script.",
    );
  }

  if (password.length < 10) {
    throw new Error("SUPER_ADMIN_PASSWORD must be at least 10 characters.");
  }

  await connectDatabase();

  const existingSuperAdmin = await User.findOne({ role: ROLES.SUPER_ADMIN });
  if (existingSuperAdmin) {
    console.log(
      `[Seed] A Super Admin account already exists (${existingSuperAdmin.email}). No changes made.`,
    );
    return;
  }

  const emailInUse = await User.findOne({ email });
  if (emailInUse) {
    throw new Error(`An account with email ${email} already exists.`);
  }

  const passwordHash = await User.hashPassword(password);

  const superAdmin = await User.create({
    fullName,
    email,
    passwordHash,
    role: ROLES.SUPER_ADMIN,
    permissions: ALL_ADMIN_PERMISSIONS,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
    isEmailVerified: true,
  });

  await AuditLog.create({
    actor: superAdmin._id,
    actorRole: ROLES.SUPER_ADMIN,
    action: "SUPER_ADMIN_SEEDED",
    targetType: "User",
    targetId: String(superAdmin._id),
    details: { email: superAdmin.email },
  });

  console.log(`[Seed] Super Admin created successfully: ${superAdmin.email}`);
}

createSuperAdmin()
  .catch((err) => {
    console.error("[Seed] Error:", err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
