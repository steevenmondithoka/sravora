import { Router } from "express";
import { validateRequest } from "../middleware/validateRequest.js";
import { visitLimiter } from "../middleware/rateLimiter.js";
import { verifyCertificateParamSchema } from "../validators/certificateValidators.js";
import {
  verifyCertificate,
  getPublicSiteSettings,
  getVisitorCount,
  registerVisit,
} from "../controllers/publicController.js";

const router = Router();

router.get(
  "/certificates/verify/:certificateId",
  validateRequest({ params: verifyCertificateParamSchema }),
  verifyCertificate,
);

router.get("/settings", getPublicSiteSettings);
router.get("/visitors", getVisitorCount);
router.post("/visitors", visitLimiter, registerVisit);

export default router;
