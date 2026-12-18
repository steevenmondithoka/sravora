import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import morgan from "morgan";
import { env } from "./config/env.js";
import { apiLimiter } from "./middleware/rateLimiter.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { sendSuccess } from "./utils/apiResponse.js";
import authRoutes from "./routes/authRoutes.js";
import superAdminRoutes from "./routes/superAdminRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import employeeRoutes from "./routes/employeeRoutes.js";
import internshipRoutes from "./routes/internshipRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import progressRoutes from "./routes/progressRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import certificateRoutes from "./routes/certificateRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import careerRoutes from "./routes/careerRoutes.js";
import exportRoutes from "./routes/exportRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Logo used in emails. Served from a public, un-rate-limited path so mail
// clients (Gmail, Outlook) can load it: <BACKEND_URL>/email-assets/logo.png
const EMAIL_LOGO_CANDIDATES = [
  process.env.EMAIL_LOGO_PATH,
  process.env.CERTIFICATE_LOGO_PATH,
  path.resolve(
    __dirname,
    "../assets/sravora_technologies_full_transparent.png",
  ),
  path.resolve(__dirname, "../assets/logo.png"),
].filter(Boolean);

const MSME_LOGO_CANDIDATES = [
  process.env.MSME_LOGO_PATH,
  path.resolve(__dirname, "../assets/msme_logo.png"),
  path.resolve(__dirname, "../assets/msme_logo.jpg"),
].filter(Boolean);

const app = express();

app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

app.use(
  cors({
    origin: (origin, callback) => {
      const allowed = new Set([env.clientUrl, ...env.extraOrigins]);
      if (!env.isProd) {
        try {
          const u = new URL(env.clientUrl);
          allowed.add(`${u.protocol}//localhost:${u.port}`);
          allowed.add(`${u.protocol}//127.0.0.1:${u.port}`);
        } catch {
          /* ignore malformed CLIENT_URL */
        }
      }
      if (!origin || allowed.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(cookieParser());
app.use(mongoSanitize());

if (env.nodeEnv !== "test") {
  app.use(morgan(env.isProd ? "combined" : "dev"));
}

app.get("/email-assets/logo.png", (_req, res) => {
  const file = EMAIL_LOGO_CANDIDATES.find((f) => fs.existsSync(f));
  if (!file) return res.status(404).end();
  res.set("Cache-Control", "public, max-age=86400");
  return res.type("png").sendFile(file);
});

app.get("/email-assets/msme-logo.png", (_req, res) => {
  const file = MSME_LOGO_CANDIDATES.find((f) => fs.existsSync(f));
  if (!file) return res.status(404).end();
  res.set("Cache-Control", "public, max-age=86400");
  return res.sendFile(file);
});

app.use("/api", apiLimiter);

app.get("/api/health", (_req, res) => {
  return sendSuccess(res, 200, "SRAVORA API is running", {
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/super-admin", superAdminRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/internships", internshipRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/certificates", certificateRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/careers", careerRoutes);
app.use("/api/exports", exportRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
