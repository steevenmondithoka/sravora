import mongoose from "mongoose";

// Default names for the "Referred By" dropdown on the registration form.
// Super admins can add/remove names later from Platform Settings.
export const DEFAULT_REFERRERS = ["V. Bhargav", "Hemanth", "M. Vamsi"];

const platformSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "default",
      unique: true,
    },
    companyName: {
      type: String,
      trim: true,
      default: "SRAVORA Technologies",
    },
    supportEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "hello@sravoratechnologies.com",
    },
    supportPhone: {
      type: String,
      trim: true,
      default: "",
    },
    address: {
      type: String,
      trim: true,
      default: "Hyderabad, Telangana, India",
    },
    publicDomain: {
      type: String,
      trim: true,
      default: "",
    },
    paymentScannerUrl: {
      type: String,
      trim: true,
      default: "",
    },
    paymentScannerPublicId: {
      type: String,
      trim: true,
      default: "",
    },
    paymentUpiId: {
      type: String,
      trim: true,
      default: "",
    },
    paymentAccountName: {
      type: String,
      trim: true,
      default: "SRAVORA Technologies",
    },
    paymentBankDetails: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
    allowInternshipApplications: {
      type: Boolean,
      default: true,
    },
    allowContactEnquiries: {
      type: Boolean,
      default: true,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    // false = students & mentors sign in without the emailed OTP
    // (admins and super admins always keep OTP).
    loginOtpEnabled: {
      type: Boolean,
      default: true,
    },
    referrers: {
      type: [{ type: String, trim: true, maxlength: 60 }],
      default: () => [...DEFAULT_REFERRERS],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

export const PlatformSetting = mongoose.model(
  "PlatformSetting",
  platformSettingSchema,
);
