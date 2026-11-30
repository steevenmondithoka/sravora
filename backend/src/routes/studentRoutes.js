import { Router } from "express";
import { ROLES, ADMIN_PERMISSIONS } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { objectIdParamSchema } from "../validators/superAdminValidators.js";
import {
  enrollStudentSchema,
  updateStudentByAdminSchema,
  updateMyStudentProfileSchema,
} from "../validators/internshipValidators.js";
import {
  enrollStudent,
  listStudents,
  getStudentById,
  updateStudent,
  getMyStudentProfile,
  updateMyStudentProfile,
  getMyStudentDashboard,
} from "../controllers/studentController.js";

const router = Router();

router.use(authenticate);

// Student self-service routes
router.get(
  "/me/dashboard",
  authorizeRole(ROLES.STUDENT),
  getMyStudentDashboard,
);
router.get("/me/profile", authorizeRole(ROLES.STUDENT), getMyStudentProfile);
router.patch(
  "/me/profile",
  authorizeRole(ROLES.STUDENT),
  validateRequest({ body: updateMyStudentProfileSchema }),
  updateMyStudentProfile,
);

// Admin & Super Admin student management routes
router.post(
  "/enroll",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_STUDENTS),
  validateRequest({ body: enrollStudentSchema }),
  enrollStudent,
);
router.get(
  "/",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_STUDENTS),
  listStudents,
);
router.get(
  "/:id",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_STUDENTS),
  validateRequest({ params: objectIdParamSchema }),
  getStudentById,
);
router.patch(
  "/:id",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_STUDENTS),
  validateRequest({
    params: objectIdParamSchema,
    body: updateStudentByAdminSchema,
  }),
  updateStudent,
);

export default router;
