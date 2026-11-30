import { Router } from "express";
import { validateRequest } from "../middleware/validateRequest.js";
import { verifyCertificateParamSchema } from "../validators/certificateValidators.js";
import {
  verifyCertificate,
  getPublicSiteSettings,
} from "../controllers/publicController.js";

const router = Router();

router.get(
  "/certificates/verify/:certificateId",
  validateRequest({ params: verifyCertificateParamSchema }),
  verifyCertificate,
);

router.get("/settings", getPublicSiteSettings);

export default router;
