import { Router } from "express";
import { ADMIN_PERMISSIONS } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { publicSubmissionLimiter } from "../middleware/rateLimiter.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { resumeUpload } from "../middleware/uploadMiddleware.js";
import { objectIdParamSchema } from "../validators/superAdminValidators.js";
import {
  createCareerApplicationSchema,
  updateCareerApplicationSchema,
  createCareerOpeningSchema,
  updateCareerOpeningSchema,
} from "../validators/careerValidators.js";
import {
  listPublicCareerOpenings,
  listCareerOpenings,
  createCareerOpening,
  updateCareerOpening,
  deleteCareerOpening,
  submitCareerApplication,
  listCareerApplications,
  updateCareerApplication,
  deleteCareerApplication,
  streamCareerApplicationResume,
} from "../controllers/careerController.js";

const router = Router();

// Public routes
router.get("/openings/public", listPublicCareerOpenings);
router.post(
  "/",
  publicSubmissionLimiter,
  resumeUpload.single("resume"),
  validateRequest({ body: createCareerApplicationSchema }),
  submitCareerApplication,
);

// Protected Admin & Super Admin routes
router.use(
  authenticate,
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_APPLICATIONS),
);

router.get("/openings", listCareerOpenings);
router.post(
  "/openings",
  validateRequest({ body: createCareerOpeningSchema }),
  createCareerOpening,
);
router.patch(
  "/openings/:id",
  validateRequest({
    params: objectIdParamSchema,
    body: updateCareerOpeningSchema,
  }),
  updateCareerOpening,
);
router.delete(
  "/openings/:id",
  validateRequest({ params: objectIdParamSchema }),
  deleteCareerOpening,
);

router.delete(
  "/:id",
  validateRequest({ params: objectIdParamSchema }),
  deleteCareerApplication,
);

router.get("/", listCareerApplications);
router.get(
  "/:id/resume/file",
  validateRequest({ params: objectIdParamSchema }),
  streamCareerApplicationResume,
);
router.patch(
  "/:id",
  validateRequest({
    params: objectIdParamSchema,
    body: updateCareerApplicationSchema,
  }),
  updateCareerApplication,
);

export default router;
