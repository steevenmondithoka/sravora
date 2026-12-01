import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const requiredInProd = [
  "MONGODB_URI",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "CLIENT_URL",
];

if (process.env.NODE_ENV === "production") {
  const missing = requiredInProd.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required production environment variables: ${missing.join(", ")}`,
    );
  }
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  mongodbUri: process.env.MONGODB_URI || "",
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || "",
    refreshSecret: process.env.JWT_REFRESH_SECRET || "",
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  },
  auth: {
    loginOtpEnabled: process.env.LOGIN_OTP_ENABLED !== "false",
    loginOtpTtlMinutes: Number(process.env.LOGIN_OTP_TTL_MINUTES) || 10,
  },
  clientUrl: (process.env.CLIENT_URL || "http://localhost:5173").replace(
    /\/$/,
    "",
  ),
  // Extra browser origins allowed by CORS (comma-separated), e.g. a LAN IP.
  extraOrigins: (process.env.CORS_EXTRA_ORIGINS || "")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean),
  backendUrl: (process.env.BACKEND_URL || "http://localhost:5000").replace(
    /\/$/,
    "",
  ),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },
  chat: {
    // Groq only. Set GROQ_API_KEY in backend/.env. Optional: CHAT_MODEL.
    groqApiKey: (process.env.GROQ_API_KEY || "")
      .trim()
      .replace(/^["']|["']$/g, ""),
    model: (process.env.CHAT_MODEL || "").trim(),
    maxTokens: Number(process.env.CHAT_MAX_TOKENS) || 500,
    timeoutMs: Number(process.env.CHAT_TIMEOUT_MS) || 25000,
  },
  smtp: {
    host:
      process.env.SMTP_HOST || (process.env.EMAIL_USER ? "smtp.gmail.com" : ""),
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || process.env.EMAIL_USER || "",
    password: process.env.SMTP_PASSWORD || process.env.EMAIL_PASS || "",
    from:
      process.env.SMTP_FROM ||
      process.env.SMTP_USER ||
      process.env.EMAIL_USER ||
      "",
    fromName: process.env.SMTP_FROM_NAME || "SRAVORA Technologies",
    adminEmail: process.env.ADMIN_EMAIL || "hello@sravoratechnologies.com",
  },
};
