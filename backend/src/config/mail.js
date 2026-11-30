import nodemailer from "nodemailer";
import { env } from "./env.js";

const isSmtpConfigured = Boolean(
  env.smtp.host && env.smtp.user && env.smtp.password,
);

let transporter = null;

if (isSmtpConfigured) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.password,
    },
  });

  if (env.nodeEnv !== "test") {
    transporter.verify((err) => {
      if (err) {
        console.error("[Email] SMTP connection failed:", err.message);
      } else {
        console.log(
          `[Email] SMTP ready (${env.smtp.host}:${env.smtp.port} as ${env.smtp.user})`,
        );
      }
    });
  }
} else if (env.nodeEnv !== "test") {
  console.warn(
    "[Email] SMTP is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD in backend/.env",
  );
}

export { transporter, isSmtpConfigured };
