import { Router } from "express";
import { ROLES } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { scannerImageUpload } from "../middleware/uploadMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  objectIdParamSchema,
  createAdminSchema,
  updateAdminSchema,
  updateAdminStatusSchema,
  resetAdminAccessSchema,
  updatePlatformSettingsSchema,
} from "../validators/superAdminValidators.js";
import {
  createAdmin,
  listAdmins,
  getAdminById,
  updateAdmin,
  updateAdminStatus,
  resetAdminAccess,
  getPlatformAnalytics,
  listAuditLogs,
  deleteAuditLog,
  clearAuditLogs,
  getPlatformSettings,
  updatePlatformSettings,
  uploadPaymentScanner,
} from "../controllers/superAdminController.js";
import { getEmailUsageStats } from "../controllers/emailUsageController.js";

const router = Router();

router.use(authenticate, authorizeRole(ROLES.SUPER_ADMIN));

router.get("/analytics", getPlatformAnalytics);
router.get("/email-usage", getEmailUsageStats);
router.get("/audit-logs", listAuditLogs);
router.delete("/audit-logs", clearAuditLogs);
router.delete(
  "/audit-logs/:id",
  validateRequest({ params: objectIdParamSchema }),
  deleteAuditLog,
);

router.get("/settings", getPlatformSettings);
router.put(
  "/settings",
  validateRequest({ body: updatePlatformSettingsSchema }),
  updatePlatformSettings,
);
router.post(
  "/settings/scanner",
  scannerImageUpload.single("scanner"),
  uploadPaymentScanner,
);

router.post(
  "/admins",
  validateRequest({ body: createAdminSchema }),
  createAdmin,
);
router.get("/admins", listAdmins);
router.get(
  "/admins/:id",
  validateRequest({ params: objectIdParamSchema }),
  getAdminById,
);
router.patch(
  "/admins/:id",
  validateRequest({ params: objectIdParamSchema, body: updateAdminSchema }),
  updateAdmin,
);
router.patch(
  "/admins/:id/status",
  validateRequest({
    params: objectIdParamSchema,
    body: updateAdminStatusSchema,
  }),
  updateAdminStatus,
);
router.post(
  "/admins/:id/reset-access",
  validateRequest({
    params: objectIdParamSchema,
    body: resetAdminAccessSchema,
  }),
  resetAdminAccess,
);

export default router;
