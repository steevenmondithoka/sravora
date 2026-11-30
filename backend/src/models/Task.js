import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 3000,
    },
    assignedEmployee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    assignedStudent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StudentProfile",
      default: null,
      index: true,
    },
    assignedInternship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Internship",
      default: null,
      index: true,
    },
    batchId: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
      index: true,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "in_progress",
        "submitted",
        "completed",
        "revision_requested",
      ],
      default: "pending",
      index: true,
    },
    submissionDetails: {
      summary: { type: String, trim: true, default: "", maxlength: 2000 },
      submissionUrl: { type: String, trim: true, default: "", maxlength: 500 },
      submittedAt: { type: Date, default: null },
      submittedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
    },
    reviewComments: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1500,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    completionDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

taskSchema.index({ title: "text", description: "text" });

export const Task = mongoose.model("Task", taskSchema);
