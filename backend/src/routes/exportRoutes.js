import { Router } from "express";
import { ADMIN_PERMISSIONS } from "../constants/roles.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorizePermission.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  studentExportQuerySchema,
  jobApplicantExportQuerySchema,
  internshipApplicationExportQuerySchema,
} from "../validators/exportValidators.js";
import {
  getStudentExportOptions,
  exportStudents,
  getJobApplicantExportOptions,
  exportJobApplicants,
  getInternshipApplicationExportOptions,
  exportInternshipApplications,
} from "../controllers/exportController.js";

const router = Router();

router.use(authenticate);

// Students – same permission that already guards /api/students
router.get(
  "/students/options",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_STUDENTS),
  getStudentExportOptions,
);
router.get(
  "/students",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_STUDENTS),
  validateRequest({ query: studentExportQuerySchema }),
  exportStudents,
);

// Job applicants – same permission that already guards /api/careers
router.get(
  "/job-applicants/options",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_APPLICATIONS),
  getJobApplicantExportOptions,
);
router.get(
  "/job-applicants",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_APPLICATIONS),
  validateRequest({ query: jobApplicantExportQuerySchema }),
  exportJobApplicants,
);

// Internship applications – same permission that guards /api/applications
router.get(
  "/internship-applications/options",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_APPLICATIONS),
  getInternshipApplicationExportOptions,
);
router.get(
  "/internship-applications",
  authorizePermission(ADMIN_PERMISSIONS.MANAGE_APPLICATIONS),
  validateRequest({ query: internshipApplicationExportQuerySchema }),
  exportInternshipApplications,
);

export default router;
