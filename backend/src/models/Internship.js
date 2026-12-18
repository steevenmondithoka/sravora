import mongoose from "mongoose";

const internshipSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Internship title is required"],
      trim: true,
      maxlength: 140,
    },
    domain: {
      type: String,
      required: [true, "Internship domain is required"],
      trim: true,
      maxlength: 100,
      index: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: 2500,
    },
    duration: {
      type: String,
      trim: true,
      default: "Duration to be announced",
      maxlength: 100,
    },
    programmeFee: {
      amount: {
        type: Number,
        min: 0,
        default: null,
      },
      currency: {
        type: String,
        trim: true,
        uppercase: true,
        default: "INR",
      },
      feeNote: {
        type: String,
        trim: true,
        default: "Fee details will be shared before enrollment",
        maxlength: 300,
      },
    },
    trainingFormat: {
      type: String,
      enum: ["Online", "Offline", "Hybrid", "To be announced"],
      default: "To be announced",
    },
    assignedMentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    eligibility: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
    learningObjectives: {
      type: [String],
      default: [],
    },
    posterUrl: {
      type: String,
      trim: true,
      default: "",
    },
    posterPublicId: {
      type: String,
      default: "",
      select: false,
    },
    detailPosterUrl: {
      type: String,
      trim: true,
      default: "",
    },
    detailPosterPublicId: {
      type: String,
      default: "",
      select: false,
    },
    brochureUrl: {
      type: String,
      trim: true,
      default: "",
    },
    brochurePublicId: {
      type: String,
      default: "",
      select: false,
    },
    brochureOriginalName: {
      type: String,
      trim: true,
      default: "",
    },
    posterPublicId: {
      type: String,
      default: "",
      select: false,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

internshipSchema.index({ title: "text", domain: "text" });

export const Internship = mongoose.model("Internship", internshipSchema);
