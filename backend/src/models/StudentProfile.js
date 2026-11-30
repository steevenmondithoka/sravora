import mongoose from "mongoose";

const studentProfileSchema = new mongoose.Schema(
  {
    studentId: {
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
    college: {
      type: String,
      trim: true,
      default: "",
      maxlength: 200,
    },
    degree: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },
    academicYear: {
      type: String,
      trim: true,
      default: "",
      maxlength: 60,
    },
    internshipDomain: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },
    internshipProgramme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Internship",
      default: null,
    },
    applicationReference: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InternshipApplication",
      default: null,
    },
    enrollmentDate: {
      type: Date,
      default: Date.now,
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    assignedMentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignedAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    internshipStatus: {
      type: String,
      enum: ["enrolled", "in_progress", "completed", "on_hold", "withdrawn"],
      default: "enrolled",
      index: true,
    },
    enrollmentFeeVerified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

studentProfileSchema.index({
  fullName: "text",
  email: "text",
  studentId: "text",
});

export const StudentProfile = mongoose.model(
  "StudentProfile",
  studentProfileSchema,
);
