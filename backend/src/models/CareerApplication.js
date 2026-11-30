import mongoose from "mongoose";

const careerApplicationSchema = new mongoose.Schema(
  {
    applicationRefId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    applicantName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
      maxlength: 30,
    },
    role: {
      type: String,
      required: [true, "Role is required"],
      trim: true,
      maxlength: 120,
      index: true,
    },
    portfolioLink: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },
    message: {
      type: String,
      required: [true, "About you message is required"],
      trim: true,
      maxlength: 3000,
    },
    status: {
      type: String,
      enum: ["Pending", "Under Review", "Shortlisted", "Hired", "Rejected"],
      default: "Pending",
      index: true,
    },
    adminRemarks: {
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
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

careerApplicationSchema.index({
  applicantName: "text",
  email: "text",
  applicationRefId: "text",
  role: "text",
});

export const CareerApplication = mongoose.model(
  "CareerApplication",
  careerApplicationSchema,
);
