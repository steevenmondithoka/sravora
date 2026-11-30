import { Router } from "express";
import { ROLES, ADMIN_PERMISSIONS } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import {
  getAdminDashboardOverview,
  getAdminOperationalReports,
} from "../controllers/adminController.js";

const router = Router();

router.use(authenticate, authorizeRole(ROLES.SUPER_ADMIN, ROLES.ADMIN));

router.get("/dashboard", getAdminDashboardOverview);
router.get(
  "/reports/activity",
  authorizePermission(ADMIN_PERMISSIONS.VIEW_REPORTS),
  getAdminOperationalReports,
);

export default router;
