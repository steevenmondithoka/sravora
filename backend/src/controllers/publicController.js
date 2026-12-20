import QRCode from "qrcode";
import { Certificate } from "../models/Certificate.js";
import {
  PlatformSetting,
  DEFAULT_REFERRERS,
} from "../models/PlatformSetting.js";
import { SiteStat } from "../models/SiteStat.js";
import { sendSuccess, sendError } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const verifyCertificate = asyncHandler(async (req, res) => {
  const certificateId = req.params.certificateId.trim().toUpperCase();

  const certificate = await Certificate.findOne({ certificateId }).select(
    "certificateId studentNameAtIssuance internshipDomain programmeTitle issueDate certificateStatus revocationDate",
  );

  if (!certificate) {
    return sendError(
      res,
      404,
      "Certificate not found. Please check the certificate ID and try again.",
      [{ field: "certificateId", status: "invalid" }],
    );
  }

  if (certificate.certificateStatus === "Revoked") {
    return sendSuccess(
      res,
      200,
      "This certificate is no longer valid. Please contact SRAVORA Technologies for clarification.",
      {
        verificationStatus: "revoked",
        valid: false,
        certificateId: certificate.certificateId,
        issuingOrganization: "SRAVORA Technologies",
        revocationDate: certificate.revocationDate,
      },
    );
  }

  return sendSuccess(
    res,
    200,
    "This certificate has been successfully verified and was officially issued by SRAVORA Technologies.",
    {
      verificationStatus: "valid",
      valid: true,
      certificateId: certificate.certificateId,
      studentName: certificate.studentNameAtIssuance,
      internshipDomain: certificate.internshipDomain,
      programmeTitle: certificate.programmeTitle,
      issueDate: certificate.issueDate,
      issuingOrganization: "SRAVORA Technologies",
    },
  );
});

export const getPublicSiteSettings = asyncHandler(async (_req, res) => {
  const settingsDoc = await PlatformSetting.findOne({ key: "default" })
    .select(
      "companyName supportEmail supportPhone address paymentScannerUrl paymentUpiId paymentAccountName paymentBankDetails allowInternshipApplications allowContactEnquiries maintenanceMode referrers",
    )
    .lean();

  const settings = settingsDoc || {
    companyName: "SRAVORA Technologies",
    supportEmail: "hello@sravoratechnologies.com",
    paymentScannerUrl: "",
    paymentUpiId: "",
    paymentAccountName: "SRAVORA Technologies",
    paymentBankDetails: "",
    allowInternshipApplications: true,
    allowContactEnquiries: true,
    maintenanceMode: false,
  };

  let generatedUpiQrDataUrl = "";
  if (!settings.paymentScannerUrl && settings.paymentUpiId) {
    const upiUri = `upi://pay?pa=${encodeURIComponent(
      settings.paymentUpiId,
    )}&pn=${encodeURIComponent(
      settings.paymentAccountName || "SRAVORA Technologies",
    )}&cu=INR`;
    generatedUpiQrDataUrl = await QRCode.toDataURL(upiUri, {
      width: 320,
      margin: 2,
      color: { dark: "#05070C", light: "#FFFFFF" },
    });
  }

  return sendSuccess(res, 200, "Public site settings fetched", {
    settings: {
      ...settings,
      // Older settings documents have no list yet -> fall back to defaults.
      referrers: Array.isArray(settings.referrers)
        ? settings.referrers
        : [...DEFAULT_REFERRERS],
      generatedUpiQrDataUrl,
    },
  });
});

const VISITOR_KEY = "visitors";

// Returns the current total without changing it.
export const getVisitorCount = asyncHandler(async (req, res) => {
  const stat = await SiteStat.findOne({ key: VISITOR_KEY }).select("count");
  return sendSuccess(res, 200, "Visitor count", { count: stat?.count ?? 0 });
});

// Counts one new visitor (the browser calls this once per device).
export const registerVisit = asyncHandler(async (req, res) => {
  const stat = await SiteStat.findOneAndUpdate(
    { key: VISITOR_KEY },
    { $inc: { count: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  ).select("count");
  return sendSuccess(res, 200, "Visit recorded", { count: stat.count });
});
