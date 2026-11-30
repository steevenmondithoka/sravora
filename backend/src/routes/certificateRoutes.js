import { Router } from "express";
import { ROLES, ADMIN_PERMISSIONS } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { certificatePdfUpload } from "../middleware/uploadMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { objectIdParamSchema } from "../validators/superAdminValidators.js";
import {
  issueCertificateSchema,
  revokeCertificateSchema,
} from "../validators/certificateValidators.js";
import {
  issueCertificate,
  listCertificates,
  getCertificateById,
  revokeCertificate,
  getMyCertificates,
  downloadCertificatePdf,
} from "../controllers/certificateController.js";

const router = Router();

router.use(authenticate);

// Student self-service routes
router.get("/me", authorizeRole(ROLES.STUDENT), getMyCertificates);

// Authorized download (Admin, Super Admin, Assigned Mentor Employee, or owning Student)
router.get(
  "/:id/download",
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE, ROLES.STUDENT),
  validateRequest({ params: objectIdParamSchema }),
  downloadCertificatePdf,
);

// Admin & Super Admin certificate management
router.post(
  "/issue",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_CERTIFICATES),
  certificatePdfUpload.single("certificatePdf"),
  validateRequest({ body: issueCertificateSchema }),
  issueCertificate,
);

router.get(
  "/",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_CERTIFICATES),
  listCertificates,
);

router.get(
  "/:id",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_CERTIFICATES),
  validateRequest({ params: objectIdParamSchema }),
  getCertificateById,
);

router.patch(
  "/:id/revoke",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_CERTIFICATES),
  validateRequest({
    params: objectIdParamSchema,
    body: revokeCertificateSchema,
  }),
  revokeCertificate,
);

export default router;
