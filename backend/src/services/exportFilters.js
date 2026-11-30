import { ApiError } from "../utils/ApiError.js";
import {
  studentExportQuerySchema,
  jobApplicantExportQuerySchema,
  internshipApplicationExportQuerySchema,
  STUDENT_EXPORT_STATUSES,
  CAREER_EXPORT_STATUSES,
  APPLICATION_EXPORT_STATUSES,
} from "../validators/exportValidators.js";

/**
 * One source of truth for the admin filters.
 *
 * The SAME builders are used by
 *   - the on-screen lists (listStudents / listApplications /
 *     listCareerApplications), and
 *   - the Excel exports,
 * so "what you see" and "what you download" can never drift apart.
 */

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const exact = (value) => new RegExp(`^${escapeRegex(value)}$`, "i");
const contains = (value) => new RegExp(escapeRegex(value), "i");

export function dateRangeFilter(from, to) {
  if (!from && !to) return null;
  const range = {};
  if (from) range.$gte = new Date(`${from}T00:00:00.000Z`);
  if (to) range.$lte = new Date(`${to}T23:59:59.999Z`);
  return range;
}

export function buildStudentFilter(query) {
  const filter = {};
  if (query.internship) filter.internshipProgramme = query.internship;
  if (query.status === "active") {
    filter.internshipStatus = { $in: ["enrolled", "in_progress"] };
  } else if (query.status) {
    filter.internshipStatus = query.status;
  }
  const range = dateRangeFilter(query.from, query.to);
  if (range) filter.enrollmentDate = range;
  if (query.college) filter.college = exact(query.college);
  if (query.search) {
    const rx = contains(query.search);
    filter.$or = [
      { fullName: rx },
      { email: rx },
      { studentId: rx },
      { college: rx },
    ];
  }
  return filter;
}

export function buildInternshipApplicationFilter(query) {
  const filter = {};
  if (query.internship) filter.internshipProgramme = query.internship;
  if (query.domain) filter.preferredDomain = exact(query.domain);
  if (query.status) filter.applicationStatus = query.status;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  const range = dateRangeFilter(query.from, query.to);
  if (range) filter.submissionDate = range;
  if (query.college) filter.college = exact(query.college);
  if (query.search) {
    const rx = contains(query.search);
    filter.$or = [
      { applicantName: rx },
      { email: rx },
      { applicationRefId: rx },
      { college: rx },
    ];
  }
  return filter;
}

export function buildJobApplicantFilter(query) {
  const filter = {};
  if (query.position) filter.role = exact(query.position);
  if (query.status) filter.status = query.status;
  const range = dateRangeFilter(query.from, query.to);
  if (range) filter.createdAt = range;
  if (query.search) {
    const rx = contains(query.search);
    filter.$or = [
      { applicantName: rx },
      { email: rx },
      { applicationRefId: rx },
      { role: rx },
    ];
  }
  return filter;
}

const LIST_KINDS = {
  students: {
    schema: studentExportQuerySchema,
    build: buildStudentFilter,
    keys: ["internship", "status", "college", "from", "to", "search"],
    statuses: STUDENT_EXPORT_STATUSES,
  },
  applications: {
    schema: internshipApplicationExportQuerySchema,
    build: buildInternshipApplicationFilter,
    keys: [
      "internship",
      "domain",
      "status",
      "paymentStatus",
      "college",
      "from",
      "to",
      "search",
    ],
    statuses: APPLICATION_EXPORT_STATUSES,
  },
  careers: {
    schema: jobApplicantExportQuerySchema,
    build: buildJobApplicantFilter,
    keys: ["position", "status", "from", "to", "search"],
    statuses: CAREER_EXPORT_STATUSES,
  },
};

/**
 * Extra filters for the EXISTING list endpoints. Purely additive:
 *  - only the new filter keys are read, everything else is left to the
 *    controller's own code;
 *  - a `status` that is not one of the admin-filter values (for example a raw
 *    legacy value) is ignored so existing callers keep working;
 *  - malformed dates / ids answer 400 instead of crashing the query.
 */
export function listFilterFor(kind, query = {}) {
  const cfg = LIST_KINDS[kind];
  const picked = {};
  for (const key of cfg.keys) {
    if (query[key] !== undefined && query[key] !== "") {
      picked[key] = String(query[key]);
    }
  }
  if (picked.status && !cfg.statuses.includes(picked.status)) {
    delete picked.status;
  }
  const parsed = cfg.schema.safeParse(picked);
  if (!parsed.success) {
    throw new ApiError(
      400,
      parsed.error.issues[0]?.message || "Invalid filter.",
    );
  }
  return cfg.build(parsed.data);
}
