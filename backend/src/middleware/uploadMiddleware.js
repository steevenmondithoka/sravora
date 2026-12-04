import path from "path";
import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

const RESUME_MIMES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const RESUME_EXTS = new Set([".pdf", ".doc", ".docx"]);

const PDF_MIMES = new Set(["application/pdf"]);
const PDF_EXTS = new Set([".pdf"]);

const IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);
const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp"]);

function createUploader({ allowedMimes, allowedExts, maxSizeBytes, label }) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxSizeBytes,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname || "").toLowerCase();
      if (!allowedExts.has(ext) || !allowedMimes.has(file.mimetype)) {
        return cb(
          new ApiError(
            400,
            `Invalid ${label} file format. Allowed extensions: ${[
              ...allowedExts,
            ].join(", ")}`,
          ),
        );
      }
      return cb(null, true);
    },
  });
}

export const resumeUpload = createUploader({
  allowedMimes: RESUME_MIMES,
  allowedExts: RESUME_EXTS,
  maxSizeBytes: 5 * 1024 * 1024,
  label: "resume",
});

export const certificatePdfUpload = createUploader({
  allowedMimes: PDF_MIMES,
  allowedExts: PDF_EXTS,
  maxSizeBytes: 5 * 1024 * 1024,
  label: "certificate PDF",
});

export const scannerImageUpload = createUploader({
  allowedMimes: IMAGE_MIMES,
  allowedExts: IMAGE_EXTS,
  maxSizeBytes: 5 * 1024 * 1024,
  label: "bank scanner image",
});

export const avatarUpload = createUploader({
  allowedMimes: IMAGE_MIMES,
  allowedExts: IMAGE_EXTS,
  maxSizeBytes: 5 * 1024 * 1024,
  label: "profile picture",
});

export const posterUpload = createUploader({
  allowedMimes: IMAGE_MIMES,
  allowedExts: IMAGE_EXTS,
  maxSizeBytes: 5 * 1024 * 1024,
  label: "internship poster",
});

export const brochureUpload = createUploader({
  allowedMimes: PDF_MIMES,
  allowedExts: PDF_EXTS,
  maxSizeBytes: 10 * 1024 * 1024,
  label: "internship brochure PDF",
});

export const applicationFilesUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 2,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();

    if (file.fieldname === "resume") {
      if (!RESUME_EXTS.has(ext) || !RESUME_MIMES.has(file.mimetype)) {
        return cb(
          new ApiError(
            400,
            "Invalid resume file format. Allowed: .pdf, .doc, .docx",
          ),
        );
      }
      return cb(null, true);
    }

    if (file.fieldname === "paymentScreenshot") {
      if (!IMAGE_EXTS.has(ext) || !IMAGE_MIMES.has(file.mimetype)) {
        return cb(
          new ApiError(
            400,
            "Invalid payment screenshot format. Allowed: .png, .jpg, .jpeg, .webp",
          ),
        );
      }
      return cb(null, true);
    }

    return cb(new ApiError(400, `Unexpected upload field: ${file.fieldname}`));
  },
});
