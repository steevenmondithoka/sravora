import mongoose from "mongoose";

const assignedProjectSchema = new mongoose.Schema(
  {
    projectName: { type: String, required: true, trim: true, maxlength: 140 },
    role: { type: String, trim: true, default: "Contributor", maxlength: 100 },
    status: {
      type: String,
      enum: ["active", "completed", "on_hold"],
      default: "active",
    },
    assignedAt: { type: Date, default: Date.now },
    notes: { type: String, trim: true, default: "", maxlength: 500 },
  },
  { _id: true },
);

const employeeProfileSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    designation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      index: true,
    },
    joiningDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    reportingManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignedProjects: {
      type: [assignedProjectSchema],
      default: [],
    },
    employmentStatus: {
      type: String,
      enum: ["active", "on_leave", "suspended", "resigned", "terminated"],
      default: "active",
      index: true,
    },
  },
  { timestamps: true },
);

employeeProfileSchema.index({
  fullName: "text",
  email: "text",
  employeeId: "text",
});

export const EmployeeProfile = mongoose.model(
  "EmployeeProfile",
  employeeProfileSchema,
);
