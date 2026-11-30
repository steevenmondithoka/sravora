import { Router } from "express";
import { ADMIN_PERMISSIONS } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { publicSubmissionLimiter } from "../middleware/rateLimiter.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { objectIdParamSchema } from "../validators/superAdminValidators.js";
import {
  createContactEnquirySchema,
  updateContactEnquirySchema,
} from "../validators/contactValidators.js";
import {
  submitContactEnquiry,
  listContactEnquiries,
  getContactEnquiryById,
  updateContactEnquiry,
} from "../controllers/contactController.js";

const router = Router();

router.post(
  "/",
  publicSubmissionLimiter,
  validateRequest({ body: createContactEnquirySchema }),
  submitContactEnquiry,
);

router.use(
  authenticate,
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_ENQUIRIES),
);

router.get("/", listContactEnquiries);
router.get(
  "/:id",
  validateRequest({ params: objectIdParamSchema }),
  getContactEnquiryById,
);
router.patch(
  "/:id",
  validateRequest({
    params: objectIdParamSchema,
    body: updateContactEnquirySchema,
  }),
  updateContactEnquiry,
);

export default router;
