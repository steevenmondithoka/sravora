import mongoose from "mongoose";

const certificateHistorySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ["ISSUED", "REVOKED"],
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false },
);

const certificateSchema = new mongoose.Schema(
  {
    certificateId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StudentProfile",
      required: true,
      index: true,
    },
    internship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Internship",
      default: null,
    },
    studentNameAtIssuance: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    internshipDomain: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    programmeTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    issueDate: {
      type: Date,
      default: Date.now,
    },
    certificatePdfUrl: {
      type: String,
      required: true,
    },
    cloudinaryPublicId: {
      type: String,
      required: true,
    },
    verificationUrl: {
      type: String,
      required: true,
    },
    qrCodeDataUrl: {
      type: String,
      required: true,
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    certificateStatus: {
      type: String,
      enum: ["Issued", "Revoked"],
      default: "Issued",
      index: true,
    },
    revocationDate: {
      type: Date,
      default: null,
    },
    revocationReason: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },
    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    history: {
      type: [certificateHistorySchema],
      default: [],
    },
  },
  { timestamps: true },
);

certificateSchema.index({
  studentNameAtIssuance: "text",
  certificateId: "text",
});

export const Certificate = mongoose.model("Certificate", certificateSchema);
