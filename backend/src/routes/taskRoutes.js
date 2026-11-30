import { Router } from "express";
import { ROLES, ADMIN_PERMISSIONS } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { objectIdParamSchema } from "../validators/superAdminValidators.js";
import {
  createTaskSchema,
  updateTaskByAdminSchema,
  submitTaskWorkSchema,
} from "../validators/progressTaskValidators.js";
import {
  createTask,
  listTasks,
  getMyTasks,
  getMentorStudentTasks,
  getTaskById,
  updateTaskByAdmin,
  submitTaskWork,
  deleteTask,
  deleteTaskBatch,
} from "../controllers/taskController.js";

const router = Router();

router.use(authenticate);

router.get(
  "/my",
  authorizeRole(ROLES.EMPLOYEE, ROLES.STUDENT, ROLES.ADMIN),
  getMyTasks,
);

router.get("/mentor", authorizeRole(ROLES.EMPLOYEE), getMentorStudentTasks);

router.patch(
  "/:id/submit",
  authorizeRole(ROLES.EMPLOYEE, ROLES.STUDENT),
  validateRequest({ params: objectIdParamSchema, body: submitTaskWorkSchema }),
  submitTaskWork,
);

router.post(
  "/",
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE),
  validateRequest({ body: createTaskSchema }),
  createTask,
);

router.get("/", authorizePermission(ADMIN_PERMISSIONS.MANAGE_TASKS), listTasks);

router.get(
  "/:id",
  validateRequest({ params: objectIdParamSchema }),
  getTaskById,
);

router.patch(
  "/:id",
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE),
  validateRequest({
    params: objectIdParamSchema,
    body: updateTaskByAdminSchema,
  }),
  updateTaskByAdmin,
);

router.delete(
  "/:id",
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE),
  validateRequest({ params: objectIdParamSchema }),
  deleteTask,
);

router.delete(
  "/batch/:batchId",
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE),
  deleteTaskBatch,
);

export default router;
