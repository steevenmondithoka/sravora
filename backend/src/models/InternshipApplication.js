import mongoose from "mongoose";

// People who can be credited as the referrer on the registration form.
export const REFERRED_BY_OPTIONS = ["V. Bhargav", "Hemanth", "M. Vamsi"];

const internshipApplicationSchema = new mongoose.Schema(
  {
    applicationRefId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    applicantName: {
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
      index: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 25,
    },
    college: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    degree: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    academicYear: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    preferredDomain: {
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
    // Skills and resume are no longer collected on the form. Kept optional so
    // older applications that already have them keep working.
    skills: {
      type: String,
      trim: true,
      default: "",
      maxlength: 600,
    },
    resumeUrl: {
      type: String,
      default: "",
    },
    resumePublicId: {
      type: String,
      default: "",
    },
    resumeOriginalName: {
      type: String,
      default: "",
    },
    motivation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    paymentScreenshotUrl: {
      type: String,
      default: "",
    },
    paymentScreenshotPublicId: {
      type: String,
      default: "",
    },
    paymentScreenshotOriginalName: {
      type: String,
      default: "",
    },
    paymentTransactionId: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },
    referredBy: {
      type: String,
      enum: ["", ...REFERRED_BY_OPTIONS],
      default: "",
      trim: true,
    },
    applicationStatus: {
      type: String,
      enum: ["Pending", "Under Review", "Shortlisted", "Accepted", "Rejected"],
      default: "Pending",
      index: true,
    },
    adminRemarks: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    enrolledStudent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StudentProfile",
      default: null,
    },
    paymentStatus: {
      type: String,
      enum: ["not_initiated", "pending", "verified", "refunded"],
      default: "not_initiated",
    },
    razorpayOrderId: {
      type: String,
      default: "",
    },
    razorpayPaymentId: {
      type: String,
      default: "",
    },
    submissionDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

internshipApplicationSchema.index({
  applicantName: "text",
  email: "text",
  applicationRefId: "text",
  preferredDomain: "text",
});

export const InternshipApplication = mongoose.model(
  "InternshipApplication",
  internshipApplicationSchema,
);
