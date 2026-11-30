import mongoose from "mongoose";
import { Internship } from "../models/Internship.js";
import { User } from "../models/User.js";
import { ROLES } from "../constants/roles.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";
import { recordAudit } from "../services/auditService.js";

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
    .select(
      "title domain description duration programmeFee trainingFormat eligibility learningObjectives",
    )
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, "Active internship programmes fetched", {
    internships,
  });
});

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
  const internship = await Internship.findByIdAndDelete(req.params.id);
  if (!internship) {
    throw new ApiError(404, "Internship programme not found.");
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

  // Attach enrolled student counts per internship programme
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

  // Sync mentor to all enrolled students & progress records in this programme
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
