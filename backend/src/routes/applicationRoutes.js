import { Router } from "express";
import { ADMIN_PERMISSIONS } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { publicSubmissionLimiter } from "../middleware/rateLimiter.js";
import { applicationFilesUpload } from "../middleware/uploadMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { objectIdParamSchema } from "../validators/superAdminValidators.js";
import {
  createApplicationSchema,
  reviewApplicationSchema,
} from "../validators/internshipValidators.js";
import {
  submitApplication,
  listApplications,
  getApplicationById,
  getApplicationResumeLink,
  streamApplicationResume,
  streamApplicationPaymentProof,
  reviewApplication,
} from "../controllers/applicationController.js";

const router = Router();

router.post(
  "/",
  publicSubmissionLimiter,
  applicationFilesUpload.fields([
    { name: "resume", maxCount: 1 },
    { name: "paymentScreenshot", maxCount: 1 },
  ]),
  validateRequest({ body: createApplicationSchema }),
  submitApplication,
);

router.use(
  authenticate,
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_APPLICATIONS),
);

router.get("/", listApplications);
router.get(
  "/:id",
  validateRequest({ params: objectIdParamSchema }),
  getApplicationById,
);
router.get(
  "/:id/resume",
  validateRequest({ params: objectIdParamSchema }),
  getApplicationResumeLink,
);
router.get(
  "/:id/resume/file",
  validateRequest({ params: objectIdParamSchema }),
  streamApplicationResume,
);
router.get(
  "/:id/payment-proof/file",
  validateRequest({ params: objectIdParamSchema }),
  streamApplicationPaymentProof,
);
router.patch(
  "/:id/review",
  validateRequest({
    params: objectIdParamSchema,
    body: reviewApplicationSchema,
  }),
  reviewApplication,
);

export default router;
