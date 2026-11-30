import { Router } from "express";
import { validateRequest } from "../middleware/validateRequest.js";
import { optionalAuthenticate } from "../middleware/optionalAuthenticate.js";
import { chatLimiter } from "../middleware/rateLimiter.js";
import { chatBodySchema } from "../validators/chatValidators.js";
import { chat } from "../controllers/chatController.js";

const router = Router();

router.post(
  "/",
  chatLimiter,
  optionalAuthenticate,
  validateRequest({ body: chatBodySchema }),
  chat,
);

export default router;
