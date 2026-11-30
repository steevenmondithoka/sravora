import { Router } from "express";
import { ROLES, ADMIN_PERMISSIONS } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { objectIdParamSchema } from "../validators/superAdminValidators.js";
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
  updateMyEmployeeProfileSchema,
} from "../validators/employeeValidators.js";
import {
  createEmployee,
  listEmployees,
  getEmployeeById,
  updateEmployee,
  updateEmployeeStatus,
  getMyEmployeeProfile,
  updateMyEmployeeProfile,
  getMyAssignedProjects,
  getMyAssignedStudents,
  getMyEmployeeDashboard,
} from "../controllers/employeeController.js";

const router = Router();

router.use(authenticate);

// Employee self-service routes
router.get(
  "/me/dashboard",
  authorizeRole(ROLES.EMPLOYEE),
  getMyEmployeeDashboard,
);
router.get("/me/profile", authorizeRole(ROLES.EMPLOYEE), getMyEmployeeProfile);
router.patch(
  "/me/profile",
  authorizeRole(ROLES.EMPLOYEE),
  validateRequest({ body: updateMyEmployeeProfileSchema }),
  updateMyEmployeeProfile,
);
router.get(
  "/me/projects",
  authorizeRole(ROLES.EMPLOYEE),
  getMyAssignedProjects,
);
router.get(
  "/me/students",
  authorizeRole(ROLES.EMPLOYEE),
  getMyAssignedStudents,
);

// Admin & Super Admin employee management routes
router.post(
  "/",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_EMPLOYEES),
  validateRequest({ body: createEmployeeSchema }),
  createEmployee,
);
router.get(
  "/",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_EMPLOYEES),
  listEmployees,
);
router.get(
  "/:id",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_EMPLOYEES),
  validateRequest({ params: objectIdParamSchema }),
  getEmployeeById,
);
router.patch(
  "/:id",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_EMPLOYEES),
  validateRequest({ params: objectIdParamSchema, body: updateEmployeeSchema }),
  updateEmployee,
);
router.patch(
  "/:id/status",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_EMPLOYEES),
  validateRequest({
    params: objectIdParamSchema,
    body: updateEmployeeStatusSchema,
  }),
  updateEmployeeStatus,
);

export default router;
