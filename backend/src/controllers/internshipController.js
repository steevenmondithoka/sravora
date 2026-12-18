import path from "path";
import mongoose from "mongoose";
import { Internship } from "../models/Internship.js";
import { User } from "../models/User.js";
import { ROLES } from "../constants/roles.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";
import { recordAudit } from "../services/auditService.js";
import {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
  getSignedDocumentUrl,
} from "../services/uploadService.js";
import { generateInternshipBrochurePdfBuffer } from "../services/brochureService.js";

const PUBLIC_INTERNSHIP_FIELDS =
  "title domain description duration programmeFee trainingFormat eligibility learningObjectives posterUrl detailPosterUrl brochureUrl brochureOriginalName";

async function validateMentorIfProvided(mentorId) {
  if (!mentorId) return null;
  const exists = await User.exists({
    _id: mentorId,
    role: { $in: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE] },
  });
  if (!exists) {
    throw new ApiError(404, "Selected mentor account was not found.");
  }
  return mentorId;
}

export const listPublicInternships = asyncHandler(async (_req, res) => {
  const internships = await Internship.find({ isActive: true })
    .select(PUBLIC_INTERNSHIP_FIELDS)
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, "Active internship programmes fetched", {
    internships,
  });
});

export const getPublicInternshipById = asyncHandler(async (req, res) => {
  const internship = await Internship.findOne({
    _id: req.params.id,
    isActive: true,
  }).select(PUBLIC_INTERNSHIP_FIELDS);

  if (!internship) {
    throw new ApiError(404, "Internship programme not found.");
  }

  return sendSuccess(res, 200, "Internship programme fetched", {
    internship,
  });
});

export const downloadPublicInternshipBrochure = asyncHandler(
  async (req, res) => {
    const internship = await Internship.findOne({
      _id: req.params.id,
      isActive: true,
    })
      .select("+brochurePublicId")
      .lean();

    if (!internship) {
      throw new ApiError(404, "Internship programme not found.");
    }

    const safeBase = String(internship.title || "Internship")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const fallbackName = `SRAVORA-${safeBase}-Brochure.pdf`;

    if (internship.brochurePublicId) {
      const signedUrl = getSignedDocumentUrl(internship.brochurePublicId, {
        resourceType: "raw",
        type: "authenticated",
        expiresInSeconds: 120,
        attachment: false,
        extension: "pdf",
      });

      if (signedUrl) {
        const upstream = await fetch(signedUrl);
        if (upstream.ok) {
          const buffer = Buffer.from(await upstream.arrayBuffer());
          const safeName = (
            internship.brochureOriginalName || fallbackName
          ).replace(/["\r\n]/g, "");

          res.setHeader("Content-Type", "application/pdf");
          res.setHeader(
            "Content-Disposition",
            `attachment; filename="${safeName}"`,
          );
          res.setHeader("Cache-Control", "no-store");
          return res.send(buffer);
        }
      }
    }

    const generatedBuffer =
      await generateInternshipBrochurePdfBuffer(internship);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${fallbackName}"`,
    );
    res.setHeader("Cache-Control", "no-store");
    return res.send(generatedBuffer);
  },
);

export const createInternship = asyncHandler(async (req, res) => {
  const mentorId = await validateMentorIfProvided(req.body.assignedMentor);

  const internship = await Internship.create({
    ...req.body,
    assignedMentor: mentorId,
    createdBy: req.user._id,
    updatedBy: req.user._id,
  });

  await internship.populate("assignedMentor", "fullName email role");

  await recordAudit({
    actor: req.user,
    action: "INTERNSHIP_CREATED",
    targetType: "Internship",
    targetId: internship._id,
    details: {
      title: internship.title,
      domain: internship.domain,
      assignedMentor: mentorId,
    },
    req,
  });

  return sendSuccess(res, 201, "Internship programme created", { internship });
});

export const deleteInternship = asyncHandler(async (req, res) => {
  const internship = await Internship.findByIdAndDelete(req.params.id).select(
    "+posterPublicId +detailPosterPublicId +brochurePublicId",
  );
  if (!internship) {
    throw new ApiError(404, "Internship programme not found.");
  }

  if (internship.posterPublicId) {
    await deleteFromCloudinary(internship.posterPublicId, "image", "upload");
  }
  if (internship.detailPosterPublicId) {
    await deleteFromCloudinary(
      internship.detailPosterPublicId,
      "image",
      "upload",
    );
  }
  if (internship.brochurePublicId) {
    await deleteFromCloudinary(
      internship.brochurePublicId,
      "raw",
      "authenticated",
    );
  }

  const StudentProfile = mongoose.models.StudentProfile;
  const InternshipApplication = mongoose.models.InternshipApplication;
  const InternshipProgress = mongoose.models.InternshipProgress;
  const InternshipMilestone = mongoose.models.InternshipMilestone;
  const Task = mongoose.models.Task;

  await Promise.all([
    StudentProfile
      ? StudentProfile.updateMany(
          { internshipProgramme: internship._id },
          { $set: { internshipProgramme: null } },
        )
      : Promise.resolve(),
    InternshipApplication
      ? InternshipApplication.updateMany(
          { internshipProgramme: internship._id },
          { $set: { internshipProgramme: null } },
        )
      : Promise.resolve(),
    InternshipProgress
      ? InternshipProgress.updateMany(
          { internship: internship._id },
          { $set: { internship: null } },
        )
      : Promise.resolve(),
    InternshipMilestone
      ? InternshipMilestone.updateMany(
          { internship: internship._id },
          { $set: { internship: null } },
        )
      : Promise.resolve(),
    Task
      ? Task.updateMany(
          { assignedInternship: internship._id },
          { $set: { assignedInternship: null } },
        )
      : Promise.resolve(),
  ]);

  await recordAudit({
    actor: req.user,
    action: "INTERNSHIP_DELETED",
    targetType: "Internship",
    targetId: internship._id,
    details: { title: internship.title, domain: internship.domain },
    req,
  });

  return sendSuccess(res, 200, "Internship programme deleted");
});

export const listInternships = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    allowedSortFields: ["createdAt", "title", "domain"],
  });

  const filter = {};
  if (req.query.domain) filter.domain = req.query.domain;
  if (req.query.isActive !== undefined) {
    filter.isActive = req.query.isActive === "true";
  }

  const [internships, total] = await Promise.all([
    Internship.find(filter)
      .populate("assignedMentor", "fullName email role")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Internship.countDocuments(filter),
  ]);

  const StudentProfile = mongoose.models.StudentProfile;
  let countMap = new Map();
  if (StudentProfile && internships.length > 0) {
    const ids = internships.map((i) => i._id);
    const counts = await StudentProfile.aggregate([
      { $match: { internshipProgramme: { $in: ids } } },
      { $group: { _id: "$internshipProgramme", count: { $sum: 1 } } },
    ]);
    countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  }

  const enriched = internships.map((prog) => ({
    ...prog,
    enrolledCount: countMap.get(String(prog._id)) || 0,
  }));

  return sendSuccess(
    res,
    200,
    "Internships fetched",
    { internships: enriched },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const getInternshipById = asyncHandler(async (req, res) => {
  const internship = await Internship.findById(req.params.id).populate(
    "assignedMentor",
    "fullName email role",
  );
  if (!internship) {
    throw new ApiError(404, "Internship programme not found.");
  }
  return sendSuccess(res, 200, "Internship fetched", { internship });
});

export const updateInternship = asyncHandler(async (req, res) => {
  const updateFields = { ...req.body, updatedBy: req.user._id };

  if ("assignedMentor" in req.body) {
    updateFields.assignedMentor = await validateMentorIfProvided(
      req.body.assignedMentor,
    );
  }

  const internship = await Internship.findByIdAndUpdate(
    req.params.id,
    { $set: updateFields },
    { new: true, runValidators: true },
  ).populate("assignedMentor", "fullName email role");

  if (!internship) {
    throw new ApiError(404, "Internship programme not found.");
  }

  if ("assignedMentor" in req.body) {
    const StudentProfile = mongoose.models.StudentProfile;
    const InternshipProgress = mongoose.models.InternshipProgress;
    const mentorVal = internship.assignedMentor?._id || null;

    await Promise.all([
      StudentProfile
        ? StudentProfile.updateMany(
            { internshipProgramme: internship._id },
            { $set: { assignedMentor: mentorVal } },
          )
        : Promise.resolve(),
      InternshipProgress
        ? InternshipProgress.updateMany(
            { internship: internship._id },
            { $set: { assignedMentor: mentorVal } },
          )
        : Promise.resolve(),
    ]);
  }

  await recordAudit({
    actor: req.user,
    action: "INTERNSHIP_UPDATED",
    targetType: "Internship",
    targetId: internship._id,
    details: { updatedFields: Object.keys(req.body) },
    req,
  });

  return sendSuccess(res, 200, "Internship updated", { internship });
});

export const uploadInternshipPoster = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(
      400,
      "Please select a poster image (PNG, JPG, JPEG, or WEBP).",
    );
  }

  const internship = await Internship.findById(req.params.id).select(
    "+posterPublicId",
  );
  if (!internship) {
    throw new ApiError(404, "Internship programme not found.");
  }

  const ext = path.extname(req.file.originalname || "").toLowerCase();
  const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
    folder: "sravora/internship-posters",
    resourceType: "image",
    accessType: "upload",
    publicIdPrefix: `poster-${String(internship._id).slice(-6)}`,
    extension: ext,
  });

  const previousPublicId = internship.posterPublicId;
  internship.posterUrl = uploaded.url;
  internship.posterPublicId = uploaded.publicId;
  internship.updatedBy = req.user._id;
  await internship.save();

  if (previousPublicId && previousPublicId !== uploaded.publicId) {
    await deleteFromCloudinary(previousPublicId, "image", "upload");
  }

  await recordAudit({
    actor: req.user,
    action: "INTERNSHIP_POSTER_UPDATED",
    targetType: "Internship",
    targetId: internship._id,
    details: { title: internship.title },
    req,
  });

  await internship.populate("assignedMentor", "fullName email role");
  return sendSuccess(res, 200, "Internship poster uploaded", { internship });
});

export const removeInternshipPoster = asyncHandler(async (req, res) => {
  const internship = await Internship.findById(req.params.id).select(
    "+posterPublicId",
  );
  if (!internship) {
    throw new ApiError(404, "Internship programme not found.");
  }

  if (internship.posterPublicId) {
    await deleteFromCloudinary(internship.posterPublicId, "image", "upload");
  }
  internship.posterUrl = "";
  internship.posterPublicId = "";
  internship.updatedBy = req.user._id;
  await internship.save();

  await recordAudit({
    actor: req.user,
    action: "INTERNSHIP_POSTER_REMOVED",
    targetType: "Internship",
    targetId: internship._id,
    details: { title: internship.title },
    req,
  });

  await internship.populate("assignedMentor", "fullName email role");
  return sendSuccess(res, 200, "Internship poster removed", { internship });
});

export const uploadInternshipBrochure = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Please select a PDF brochure file.");
  }

  const internship = await Internship.findById(req.params.id).select(
    "+brochurePublicId",
  );
  if (!internship) {
    throw new ApiError(404, "Internship programme not found.");
  }

  const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
    folder: "sravora/internship-brochures",
    resourceType: "raw",
    accessType: "authenticated",
    publicIdPrefix: `brochure-${String(internship._id).slice(-6)}`,
    extension: ".pdf",
  });

  const previousPublicId = internship.brochurePublicId;
  internship.brochureUrl = uploaded.url;
  internship.brochurePublicId = uploaded.publicId;
  internship.brochureOriginalName = req.file.originalname || "brochure.pdf";
  internship.updatedBy = req.user._id;
  await internship.save();

  if (previousPublicId && previousPublicId !== uploaded.publicId) {
    await deleteFromCloudinary(previousPublicId, "raw", "authenticated");
  }

  await recordAudit({
    actor: req.user,
    action: "INTERNSHIP_BROCHURE_UPDATED",
    targetType: "Internship",
    targetId: internship._id,
    details: { title: internship.title },
    req,
  });

  await internship.populate("assignedMentor", "fullName email role");
  return sendSuccess(res, 200, "Internship brochure uploaded", { internship });
});

export const removeInternshipBrochure = asyncHandler(async (req, res) => {
  const internship = await Internship.findById(req.params.id).select(
    "+brochurePublicId",
  );
  if (!internship) {
    throw new ApiError(404, "Internship programme not found.");
  }

  if (internship.brochurePublicId) {
    await deleteFromCloudinary(
      internship.brochurePublicId,
      "raw",
      "authenticated",
    );
  }

  internship.brochureUrl = "";
  internship.brochurePublicId = "";
  internship.brochureOriginalName = "";
  internship.updatedBy = req.user._id;
  await internship.save();

  await recordAudit({
    actor: req.user,
    action: "INTERNSHIP_BROCHURE_REMOVED",
    targetType: "Internship",
    targetId: internship._id,
    details: { title: internship.title },
    req,
  });

  await internship.populate("assignedMentor", "fullName email role");
  return sendSuccess(res, 200, "Internship brochure removed", { internship });
});

export const uploadInternshipDetailPoster = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(
      400,
      "Please select a poster image (PNG, JPG, JPEG, or WEBP).",
    );
  }
  const internship = await Internship.findById(req.params.id).select(
    "+detailPosterPublicId",
  );
  if (!internship) {
    throw new ApiError(404, "Internship programme not found.");
  }
  const ext = path.extname(req.file.originalname || "").toLowerCase();
  const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
    folder: "sravora/internship-posters",
    resourceType: "image",
    accessType: "upload",
    publicIdPrefix: `detail-${String(internship._id).slice(-6)}`,
    extension: ext,
  });
  const previousPublicId = internship.detailPosterPublicId;
  internship.detailPosterUrl = uploaded.url;
  internship.detailPosterPublicId = uploaded.publicId;
  internship.updatedBy = req.user._id;
  await internship.save();
  if (previousPublicId && previousPublicId !== uploaded.publicId) {
    await deleteFromCloudinary(previousPublicId, "image", "upload");
  }
  await recordAudit({
    actor: req.user,
    action: "INTERNSHIP_DETAIL_POSTER_UPDATED",
    targetType: "Internship",
    targetId: internship._id,
    details: { title: internship.title },
    req,
  });
  await internship.populate("assignedMentor", "fullName email role");
  return sendSuccess(res, 200, "Detail poster uploaded", { internship });
});

export const removeInternshipDetailPoster = asyncHandler(async (req, res) => {
  const internship = await Internship.findById(req.params.id).select(
    "+detailPosterPublicId",
  );
  if (!internship) {
    throw new ApiError(404, "Internship programme not found.");
  }
  if (internship.detailPosterPublicId) {
    await deleteFromCloudinary(
      internship.detailPosterPublicId,
      "image",
      "upload",
    );
  }
  internship.detailPosterUrl = "";
  internship.detailPosterPublicId = "";
  internship.updatedBy = req.user._id;
  await internship.save();
  await recordAudit({
    actor: req.user,
    action: "INTERNSHIP_DETAIL_POSTER_REMOVED",
    targetType: "Internship",
    targetId: internship._id,
    details: { title: internship.title },
    req,
  });
  await internship.populate("assignedMentor", "fullName email role");
  return sendSuccess(res, 200, "Detail poster removed", { internship });
});
