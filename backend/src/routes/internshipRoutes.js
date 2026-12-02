import { Router } from "express";
import { ADMIN_PERMISSIONS } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { posterUpload } from "../middleware/uploadMiddleware.js";
import { objectIdParamSchema } from "../validators/superAdminValidators.js";
import {
  createInternshipSchema,
  updateInternshipSchema,
} from "../validators/internshipValidators.js";
import {
  listPublicInternships,
  createInternship,
  listInternships,
  getInternshipById,
  updateInternship,
  deleteInternship,
  uploadInternshipPoster,
  removeInternshipPoster,
} from "../controllers/internshipController.js";

const router = Router();

router.get("/public", listPublicInternships);

router.use(
  authenticate,
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_INTERNSHIPS),
);

router.post(
  "/",
  validateRequest({ body: createInternshipSchema }),
  createInternship,
);
router.get("/", listInternships);
router.get(
  "/:id",
  validateRequest({ params: objectIdParamSchema }),
  getInternshipById,
);
router.patch(
  "/:id",
  validateRequest({
    params: objectIdParamSchema,
    body: updateInternshipSchema,
  }),
  updateInternship,
);
router.post(
  "/:id/poster",
  validateRequest({ params: objectIdParamSchema }),
  posterUpload.single("poster"),
  uploadInternshipPoster,
);
router.delete(
  "/:id/poster",
  validateRequest({ params: objectIdParamSchema }),
  removeInternshipPoster,
);
router.delete(
  "/:id",
  validateRequest({ params: objectIdParamSchema }),
  deleteInternship,
);

export default router;
