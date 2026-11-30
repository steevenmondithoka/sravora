import crypto from "crypto";
import { cloudinary, isCloudinaryConfigured } from "../config/cloudinary.js";
import { ApiError } from "../utils/ApiError.js";

export function uploadBufferToCloudinary(
  buffer,
  {
    folder = "sravora/documents",
    resourceType = "raw",
    accessType = "authenticated",
    publicIdPrefix = "doc",
    extension = "",
  } = {},
) {
  if (!isCloudinaryConfigured) {
    throw new ApiError(
      503,
      "Document storage service (Cloudinary) is not configured.",
    );
  }

  const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
  const cleanExt = extension ? `.${extension.replace(/^\./, "")}` : "";
  const publicId = `${publicIdPrefix}-${uniqueSuffix}${
    resourceType === "raw" ? cleanExt : ""
  }`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        type: accessType,
        public_id: publicId,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          console.error(
            "[Cloudinary] Upload failed:",
            error.http_code,
            error.message,
          );
          return reject(
            new ApiError(502, "Failed to upload document to cloud storage."),
          );
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          bytes: result.bytes,
          resourceType: result.resource_type,
        });
      },
    );

    stream.end(buffer);
  });
}

export async function deleteFromCloudinary(
  publicId,
  resourceType = "raw",
  type = "authenticated",
) {
  if (!isCloudinaryConfigured || !publicId) return null;
  try {
    return await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type,
      invalidate: true,
    });
  } catch (err) {
    console.error("[Cloudinary] Delete failed:", err.message);
    return null;
  }
}

export function getSignedDocumentUrl(
  publicId,
  {
    resourceType = "raw",
    type = "authenticated",
    expiresInSeconds = 300,
    attachment = true,
    extension = "pdf",
  } = {},
) {
  if (!isCloudinaryConfigured || !publicId) {
    return "";
  }

  const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;

  return cloudinary.utils.private_download_url(publicId, extension, {
    resource_type: resourceType,
    type,
    expires_at: expiresAt,
    attachment,
  });
}
