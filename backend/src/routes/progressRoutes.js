import { Router } from "express";
import { ROLES } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { objectIdParamSchema } from "../validators/superAdminValidators.js";
import {
  studentIdParamSchema,
  updateProgressSchema,
  approveCompletionSchema,
  createMilestoneSchema,
  updateMilestoneSchema,
} from "../validators/progressTaskValidators.js";
import {
  getMyProgress,
  getStudentProgress,
  updateStudentProgress,
  approveInternshipCompletion,
  createMilestone,
  updateMilestone,
} from "../controllers/progressController.js";

const router = Router();

router.use(authenticate);

router.get("/me", authorizeRole(ROLES.STUDENT), getMyProgress);

router.get(
  "/student/:studentId",
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE),
  validateRequest({ params: studentIdParamSchema }),
  getStudentProgress,
);

router.patch(
  "/student/:studentId",
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE),
  validateRequest({ params: studentIdParamSchema, body: updateProgressSchema }),
  updateStudentProgress,
);

router.post(
  "/student/:studentId/approve-completion",
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE),
  validateRequest({
    params: studentIdParamSchema,
    body: approveCompletionSchema,
  }),
  approveInternshipCompletion,
);

router.post(
  "/student/:studentId/milestones",
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE),
  validateRequest({
    params: studentIdParamSchema,
    body: createMilestoneSchema,
  }),
  createMilestone,
);

router.patch(
  "/milestones/:id",
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE),
  validateRequest({ params: objectIdParamSchema, body: updateMilestoneSchema }),
  updateMilestone,
);

export default router;
