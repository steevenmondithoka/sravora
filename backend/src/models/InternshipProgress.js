import mongoose from "mongoose";

const progressHistorySchema = new mongoose.Schema(
  {
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
    progressPercentage: {
      type: Number,
      min: 0,
      max: 100,
    },
    completionStatus: {
      type: String,
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false },
);

const internshipProgressSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StudentProfile",
      required: true,
      unique: true,
    },
    internship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Internship",
      default: null,
    },
    assignedMentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    overallProgressPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    completedMilestones: {
      type: Number,
      min: 0,
      default: 0,
    },
    pendingMilestones: {
      type: Number,
      min: 0,
      default: 0,
    },
    adminFeedback: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000,
    },
    completionStatus: {
      type: String,
      enum: ["not_started", "in_progress", "pending_review", "completed"],
      default: "not_started",
      index: true,
    },
    completionApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    completionApprovedAt: {
      type: Date,
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    history: {
      type: [progressHistorySchema],
      default: [],
    },
  },
  { timestamps: true },
);

export const InternshipProgress = mongoose.model(
  "InternshipProgress",
  internshipProgressSchema,
);
