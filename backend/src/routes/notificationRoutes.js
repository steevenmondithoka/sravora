import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { objectIdParamSchema } from "../validators/superAdminValidators.js";
import {
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearAllNotifications,
} from "../controllers/notificationController.js";

const router = Router();

router.use(authenticate);

router.get("/", listMyNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.patch(
  "/:id/read",
  validateRequest({ params: objectIdParamSchema }),
  markNotificationRead,
);
router.delete("/", clearAllNotifications);
router.delete(
  "/:id",
  validateRequest({ params: objectIdParamSchema }),
  deleteNotification,
);

export default router;
