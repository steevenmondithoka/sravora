import mongoose from "mongoose";

const contactEnquirySchema = new mongoose.Schema(
  {
    enquiryRefId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, "Name is required"],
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
    service: {
      type: String,
      trim: true,
      default: "general",
      maxlength: 120,
    },
    message: {
      type: String,
      required: [true, "Project description is required"],
      trim: true,
      maxlength: 3000,
    },
    status: {
      type: String,
      enum: ["new", "in_progress", "replied", "closed"],
      default: "new",
      index: true,
    },
    adminRemarks: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1500,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

contactEnquirySchema.index({
  name: "text",
  email: "text",
  enquiryRefId: "text",
  service: "text",
});

export const ContactEnquiry = mongoose.model(
  "ContactEnquiry",
  contactEnquirySchema,
);
