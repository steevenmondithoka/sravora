import { ContactEnquiry } from "../models/ContactEnquiry.js";
import { PlatformSetting } from "../models/PlatformSetting.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";
import { generateUniqueModelId } from "../utils/idGenerator.js";
import { sendContactEnquiryEmails } from "../services/emailService.js";
import { recordAudit } from "../services/auditService.js";
import { ADMIN_PERMISSIONS } from "../constants/roles.js";
import { notifyAdminsByPermission } from "../services/notificationService.js";

export const submitContactEnquiry = asyncHandler(async (req, res) => {
  if (req.body.website) {
    throw new ApiError(400, "Spam detection triggered.");
  }

  const settings = await PlatformSetting.findOne({ key: "default" });
  if (settings && settings.allowContactEnquiries === false) {
    throw new ApiError(
      403,
      "Contact enquiries are temporarily disabled. Please reach out by email.",
    );
  }

  const enquiryRefId = await generateUniqueModelId(
    ContactEnquiry,
    "enquiryRefId",
    "ENQ",
    6,
  );

  const enquiry = await ContactEnquiry.create({
    enquiryRefId,
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone || "",
    service: req.body.service,
    message: req.body.message,
    status: "new",
  });

  const emailDelivery = await sendContactEnquiryEmails(enquiry);

  await notifyAdminsByPermission(ADMIN_PERMISSIONS.MANAGE_ENQUIRIES, {
    title: "New Contact Enquiry",
    message: `${enquiry.name} submitted an enquiry for ${enquiry.service} (${enquiry.enquiryRefId}).`,
    type: "enquiry",
    linkTab: "enquiries",
    metadata: { enquiryId: enquiry._id },
  });

  return sendSuccess(res, 201, "Enquiry submitted successfully", {
    enquiry: {
      enquiryRefId: enquiry.enquiryRefId,
      name: enquiry.name,
      service: enquiry.service,
      status: enquiry.status,
      createdAt: enquiry.createdAt,
    },
    emailDelivery,
  });
});

export const listContactEnquiries = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query, {
    allowedSortFields: ["createdAt", "status", "name"],
  });

  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.service) {
    filter.service = req.query.service;
  } else {
    filter.service = { $not: /^career:/ };
  }
  if (req.query.search) {
    const regex = new RegExp(
      String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [
      { name: regex },
      { email: regex },
      { enquiryRefId: regex },
      { service: regex },
    ];
  }

  const [enquiries, total] = await Promise.all([
    ContactEnquiry.find(filter)
      .populate("updatedBy", "fullName email")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    ContactEnquiry.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    "Contact enquiries fetched",
    { enquiries },
    buildPaginationMeta({ page, limit, total }),
  );
});

export const getContactEnquiryById = asyncHandler(async (req, res) => {
  const enquiry = await ContactEnquiry.findById(req.params.id).populate(
    "updatedBy",
    "fullName email",
  );
  if (!enquiry) {
    throw new ApiError(404, "Contact enquiry not found.");
  }

  return sendSuccess(res, 200, "Contact enquiry fetched", { enquiry });
});

export const updateContactEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await ContactEnquiry.findById(req.params.id);
  if (!enquiry) {
    throw new ApiError(404, "Contact enquiry not found.");
  }

  if (req.body.status !== undefined) enquiry.status = req.body.status;
  if (req.body.adminRemarks !== undefined) {
    enquiry.adminRemarks = req.body.adminRemarks;
  }
  enquiry.updatedBy = req.user._id;
  await enquiry.save();

  await recordAudit({
    actor: req.user,
    action: "CONTACT_ENQUIRY_UPDATED",
    targetType: "ContactEnquiry",
    targetId: enquiry._id,
    details: {
      enquiryRefId: enquiry.enquiryRefId,
      status: enquiry.status,
    },
    req,
  });

  return sendSuccess(res, 200, "Contact enquiry updated", { enquiry });
});
