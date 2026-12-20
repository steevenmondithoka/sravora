import { StudentProfile } from "../models/StudentProfile.js";
import { Internship } from "../models/Internship.js";
import { InternshipApplication } from "../models/InternshipApplication.js";
import { Certificate } from "../models/Certificate.js";
import { CareerApplication } from "../models/CareerApplication.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { recordAudit } from "../services/auditService.js";
import {
  XLSX_MIME,
  chunkedFind,
  createStreamingWorkbook,
  fileSafe,
} from "../services/excelExportService.js";
import {
  buildStudentFilter,
  buildInternshipApplicationFilter,
  buildJobApplicantFilter,
} from "../services/exportFilters.js";

// ---------------------------------------------------------------- helpers

function startXlsxResponse(res, fileName) {
  res.status(200);
  res.setHeader("Content-Type", XLSX_MIME);
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
  );
  res.setHeader("Cache-Control", "no-store");
}

const byId = (docs) => new Map(docs.map((d) => [String(d._id), d]));

const INTERNSHIP_STATUS_LABELS = {
  enrolled: "Enrolled",
  in_progress: "In Progress",
  completed: "Completed",
  on_hold: "On Hold",
  withdrawn: "Withdrawn",
};

const ACCOUNT_STATUS_LABELS = {
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
  pending: "Pending",
};

// ------------------------------------------------------- student export

export const STUDENT_EXPORT_COLUMNS = [
  { header: "S.No", key: "serial", width: 8 },
  { header: "Student ID", key: "studentId", width: 16 },
  { header: "Full Name", key: "fullName", width: 26 },
  { header: "Email Address", key: "email", width: 32 },
  { header: "Phone Number", key: "phone", width: 18 },
  { header: "College Name", key: "college", width: 34 },
  { header: "Course / Degree", key: "degree", width: 22 },
  { header: "Year of Study", key: "academicYear", width: 14 },
  { header: "Internship Title", key: "internshipTitle", width: 30 },
  { header: "Internship ID", key: "internshipId", width: 26 },
  {
    header: "Application Date",
    key: "applicationDate",
    width: 16,
    type: "date",
  },
  { header: "Enrollment Date", key: "enrollmentDate", width: 16, type: "date" },
  {
    header: "Internship Joining Date",
    key: "startDate",
    width: 22,
    type: "date",
  },
  {
    header: "Internship Completion Date",
    key: "endDate",
    width: 25,
    type: "date",
  },
  { header: "Internship Status", key: "internshipStatus", width: 18 },
  { header: "Assigned Employee", key: "assignedEmployee", width: 24 },
  { header: "Certificate ID", key: "certificateId", width: 22 },
  { header: "Certificate Status", key: "certificateStatus", width: 18 },
  { header: "Account Status", key: "accountStatus", width: 16 },
];

async function studentRowsForChunk(students) {
  const unique = (arr) => [...new Set(arr.filter(Boolean).map(String))];
  const [users, internships, applications, mentors, certificates] =
    await Promise.all([
      User.find({ _id: { $in: unique(students.map((s) => s.user)) } })
        .select("accountStatus")
        .lean(),
      Internship.find({
        _id: { $in: unique(students.map((s) => s.internshipProgramme)) },
      })
        .select("title")
        .lean(),
      InternshipApplication.find({
        _id: { $in: unique(students.map((s) => s.applicationReference)) },
      })
        .select("submissionDate")
        .lean(),
      User.find({ _id: { $in: unique(students.map((s) => s.assignedMentor)) } })
        .select("fullName")
        .lean(),
      Certificate.find({ student: { $in: students.map((s) => s._id) } })
        .select("student certificateId certificateStatus issueDate")
        .sort({ issueDate: -1 })
        .lean(),
    ]);

  const userMap = byId(users);
  const internshipMap = byId(internships);
  const appMap = byId(applications);
  const mentorMap = byId(mentors);
  const certMap = new Map();
  for (const cert of certificates) {
    const key = String(cert.student);
    if (!certMap.has(key)) certMap.set(key, cert); // newest first
  }

  return students.map((s) => {
    const internship = s.internshipProgramme
      ? internshipMap.get(String(s.internshipProgramme))
      : null;
    const cert = certMap.get(String(s._id));
    const account = userMap.get(String(s.user));
    return {
      studentId: s.studentId,
      fullName: s.fullName,
      email: s.email,
      phone: s.phone,
      college: s.college,
      degree: s.degree,
      academicYear: s.academicYear,
      internshipTitle: internship?.title || s.internshipDomain,
      internshipId: s.internshipProgramme ? String(s.internshipProgramme) : "",
      applicationDate: s.applicationReference
        ? appMap.get(String(s.applicationReference))?.submissionDate
        : null,
      enrollmentDate: s.enrollmentDate,
      startDate: s.startDate,
      endDate: s.endDate,
      internshipStatus:
        INTERNSHIP_STATUS_LABELS[s.internshipStatus] || s.internshipStatus,
      assignedEmployee: s.assignedMentor
        ? mentorMap.get(String(s.assignedMentor))?.fullName || ""
        : "",
      certificateId: cert?.certificateId || "",
      certificateStatus: cert?.certificateStatus || "",
      accountStatus: account
        ? ACCOUNT_STATUS_LABELS[account.accountStatus] || account.accountStatus
        : "",
    };
  });
}

export const getStudentExportOptions = asyncHandler(async (_req, res) => {
  const [internships, colleges] = await Promise.all([
    Internship.find({})
      .select("title domain isActive")
      .sort({ title: 1 })
      .lean(),
    StudentProfile.distinct("college"),
  ]);

  return sendSuccess(res, 200, "Student export options fetched", {
    internships: internships.map((i) => ({
      _id: i._id,
      title: i.title,
      domain: i.domain,
      isActive: i.isActive,
    })),
    colleges: colleges.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    statuses: [
      { value: "active", label: "Active (enrolled / in progress)" },
      { value: "completed", label: "Completed" },
      { value: "on_hold", label: "On hold" },
      { value: "withdrawn", label: "Withdrawn" },
    ],
  });
});

export const exportStudents = asyncHandler(async (req, res) => {
  const query = req.query;
  const filter = buildStudentFilter(query);

  let internshipTitle = "All_Internships";
  if (query.internship) {
    const internship = await Internship.findById(query.internship)
      .select("title")
      .lean();
    if (!internship) throw new ApiError(404, "Internship not found.");
    internshipTitle = fileSafe(internship.title, "Internship");
  }

  const fileName = `SRAVORA_Internship_Students_${internshipTitle}_${new Date().getFullYear()}.xlsx`;
  startXlsxResponse(res, fileName);

  const sheet = createStreamingWorkbook(res, {
    sheetName: "Students",
    columns: STUDENT_EXPORT_COLUMNS,
  });

  const auditBase = {
    actor: req.user,
    action: "EXPORT_STUDENTS",
    targetType: "StudentExport",
    req,
  };
  const filtersUsed = Object.fromEntries(
    Object.entries(query).filter(([, v]) => v !== undefined),
  );

  try {
    for await (const chunk of chunkedFind(StudentProfile, filter, {
      select:
        "studentId user fullName email phone college degree academicYear internshipDomain internshipProgramme applicationReference enrollmentDate startDate endDate assignedMentor internshipStatus",
    })) {
      const rows = await studentRowsForChunk(chunk);
      for (const row of rows) {
        sheet.addRow({ ...row, serial: sheet.rowCount + 1 });
      }
    }

    await sheet.finish([
      ["Report", "SRAVORA – Internship Students"],
      ["Generated at (UTC)", new Date().toISOString()],
      ["Generated by", req.user.fullName],
      ["Records exported", sheet.rowCount],
      ["Filters", JSON.stringify(filtersUsed) || "none"],
    ]);

    await recordAudit({
      ...auditBase,
      details: {
        status: "success",
        filters: filtersUsed,
        recordCount: sheet.rowCount,
      },
    });
  } catch (err) {
    await recordAudit({
      ...auditBase,
      details: {
        status: "failed",
        filters: filtersUsed,
        recordCount: sheet.rowCount,
        error: err.message,
      },
    });
    // Headers are already sent, so the only honest option is to abort the
    // transfer – the browser then reports a failed download, not a bad file.
    res.destroy(err);
  }
});

// -------------------------------------------------- job applicant export

export const JOB_APPLICANT_EXPORT_COLUMNS = [
  { header: "S.No", key: "serial", width: 8 },
  { header: "Applicant ID", key: "applicationRefId", width: 18 },
  { header: "Full Name", key: "applicantName", width: 26 },
  { header: "Email Address", key: "email", width: 32 },
  { header: "Phone Number", key: "phone", width: 18 },
  { header: "Applied Position", key: "role", width: 28 },
  {
    header: "Application Date",
    key: "applicationDate",
    width: 16,
    type: "date",
  },
  { header: "Technical Skills", key: "skills", width: 40 },
  { header: "Resume File Name", key: "resumeFileName", width: 28 },
  { header: "Portfolio Link", key: "portfolioLink", width: 38 },
  { header: "Application Status", key: "status", width: 18 },
  { header: "Admin Remarks", key: "adminRemarks", width: 40 },
  { header: "Reviewed By", key: "reviewedBy", width: 22 },
  { header: "Reviewed At", key: "reviewedAt", width: 18, type: "datetime" },
];

export const getJobApplicantExportOptions = asyncHandler(async (_req, res) => {
  const positions = await CareerApplication.distinct("role");
  return sendSuccess(res, 200, "Job applicant export options fetched", {
    positions: positions.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    statuses: ["Pending", "Under Review", "Shortlisted", "Hired", "Rejected"],
  });
});

export const exportJobApplicants = asyncHandler(async (req, res) => {
  const query = req.query;
  const filter = buildJobApplicantFilter(query);

  const positionPart = query.position ? fileSafe(query.position) : "All";
  const fileName = `SRAVORA_Job_Applicants_${positionPart}_${new Date().getFullYear()}.xlsx`;
  startXlsxResponse(res, fileName);

  const sheet = createStreamingWorkbook(res, {
    sheetName: "Job Applicants",
    columns: JOB_APPLICANT_EXPORT_COLUMNS,
  });

  const auditBase = {
    actor: req.user,
    action: "EXPORT_JOB_APPLICANTS",
    targetType: "JobApplicantExport",
    req,
  };
  const filtersUsed = Object.fromEntries(
    Object.entries(query).filter(([, v]) => v !== undefined),
  );

  try {
    for await (const chunk of chunkedFind(CareerApplication, filter, {
      select:
        "applicationRefId applicantName email phone role skills resumeOriginalName portfolioLink status adminRemarks reviewedBy reviewedAt createdAt",
    })) {
      const reviewerIds = [
        ...new Set(chunk.map((a) => a.reviewedBy).filter(Boolean)),
      ].map(String);
      const reviewers = reviewerIds.length
        ? byId(
            await User.find({ _id: { $in: reviewerIds } })
              .select("fullName")
              .lean(),
          )
        : new Map();

      for (const app of chunk) {
        sheet.addRow({
          serial: sheet.rowCount + 1,
          applicationRefId: app.applicationRefId,
          applicantName: app.applicantName,
          email: app.email,
          phone: app.phone,
          role: app.role,
          applicationDate: app.createdAt,
          skills: app.skills,
          resumeFileName: app.resumeOriginalName,
          portfolioLink: app.portfolioLink,
          status: app.status,
          adminRemarks: app.adminRemarks,
          reviewedBy: app.reviewedBy
            ? reviewers.get(String(app.reviewedBy))?.fullName || ""
            : "",
          reviewedAt: app.reviewedAt,
        });
      }
    }

    await sheet.finish([
      ["Report", "SRAVORA – Job Applicants"],
      ["Generated at (UTC)", new Date().toISOString()],
      ["Generated by", req.user.fullName],
      ["Records exported", sheet.rowCount],
      ["Filters", JSON.stringify(filtersUsed) || "none"],
    ]);

    await recordAudit({
      ...auditBase,
      details: {
        status: "success",
        filters: filtersUsed,
        recordCount: sheet.rowCount,
      },
    });
  } catch (err) {
    await recordAudit({
      ...auditBase,
      details: {
        status: "failed",
        filters: filtersUsed,
        recordCount: sheet.rowCount,
        error: err.message,
      },
    });
    res.destroy(err);
  }
});

// ------------------------------------------ internship application export

const APPLICATION_STATUS_NOTE = [
  "Pending",
  "Under Review",
  "Shortlisted",
  "Accepted",
  "Rejected",
];
const PAYMENT_STATUS_LABELS = {
  not_initiated: "Not initiated",
  pending: "Pending verification",
  verified: "Verified",
  refunded: "Refunded",
};

export const INTERNSHIP_APPLICATION_EXPORT_COLUMNS = [
  { header: "S.No", key: "serial", width: 8 },
  { header: "Application ID", key: "applicationRefId", width: 18 },
  { header: "Full Name", key: "applicantName", width: 26 },
  { header: "Email Address", key: "email", width: 32 },
  { header: "Phone Number", key: "phone", width: 18 },
  { header: "College Name", key: "college", width: 34 },
  { header: "Course / Degree", key: "degree", width: 22 },
  { header: "Year of Study", key: "academicYear", width: 14 },
  { header: "Preferred Domain", key: "preferredDomain", width: 24 },
  { header: "Internship Programme", key: "internshipTitle", width: 30 },
  { header: "Skills", key: "skills", width: 40 },
  {
    header: "Application Date",
    key: "applicationDate",
    width: 16,
    type: "date",
  },
  { header: "Application Status", key: "applicationStatus", width: 18 },
  { header: "Payment Status", key: "paymentStatus", width: 22 },
  { header: "Transaction / UTR ID", key: "paymentTransactionId", width: 26 },
  { header: "Referred By", key: "referredBy", width: 18 },
  { header: "Resume File Name", key: "resumeFileName", width: 28 },
  { header: "Admin Remarks", key: "adminRemarks", width: 40 },
  { header: "Reviewed By", key: "reviewedBy", width: 22 },
  { header: "Reviewed At", key: "reviewedAt", width: 18, type: "datetime" },
  { header: "Enrolled", key: "enrolled", width: 10 },
  { header: "Student ID", key: "studentId", width: 16 },
];

export const getInternshipApplicationExportOptions = asyncHandler(
  async (_req, res) => {
    const [internships, colleges, domains] = await Promise.all([
      Internship.find({}).select("title").sort({ title: 1 }).lean(),
      InternshipApplication.distinct("college"),
      InternshipApplication.distinct("preferredDomain"),
    ]);
    return sendSuccess(res, 200, "Application export options fetched", {
      internships: internships.map((i) => ({ _id: i._id, title: i.title })),
      colleges: colleges.filter(Boolean).sort((a, b) => a.localeCompare(b)),
      domains: domains.filter(Boolean).sort((a, b) => a.localeCompare(b)),
      statuses: APPLICATION_STATUS_NOTE,
      paymentStatuses: Object.entries(PAYMENT_STATUS_LABELS).map(
        ([value, label]) => ({ value, label }),
      ),
    });
  },
);

export const exportInternshipApplications = asyncHandler(async (req, res) => {
  const query = req.query;
  const filter = buildInternshipApplicationFilter(query);

  let namePart = "All_Internships";
  if (query.internship) {
    const internship = await Internship.findById(query.internship)
      .select("title")
      .lean();
    if (!internship) throw new ApiError(404, "Internship not found.");
    namePart = fileSafe(internship.title, "Internship");
  } else if (query.domain) {
    namePart = fileSafe(query.domain);
  }

  const fileName = `SRAVORA_Internship_Applications_${namePart}_${new Date().getFullYear()}.xlsx`;
  startXlsxResponse(res, fileName);

  const sheet = createStreamingWorkbook(res, {
    sheetName: "Internship Applications",
    columns: INTERNSHIP_APPLICATION_EXPORT_COLUMNS,
  });

  const auditBase = {
    actor: req.user,
    action: "EXPORT_INTERNSHIP_APPLICATIONS",
    targetType: "InternshipApplicationExport",
    req,
  };
  const filtersUsed = Object.fromEntries(
    Object.entries(query).filter(([, v]) => v !== undefined),
  );

  try {
    // Deliberately NOT selected: resume/payment URLs and storage public IDs,
    // Razorpay identifiers and the motivation essay.
    for await (const chunk of chunkedFind(InternshipApplication, filter, {
      select:
        "applicationRefId applicantName email phone college degree academicYear preferredDomain internshipProgramme skills submissionDate applicationStatus paymentStatus paymentTransactionId referredBy resumeOriginalName adminRemarks reviewedBy reviewedAt enrolledStudent",
    })) {
      const ids = (field) => [
        ...new Set(
          chunk
            .map((a) => a[field])
            .filter(Boolean)
            .map(String),
        ),
      ];
      const [internships, reviewers, students] = await Promise.all([
        ids("internshipProgramme").length
          ? Internship.find({ _id: { $in: ids("internshipProgramme") } })
              .select("title")
              .lean()
          : [],
        ids("reviewedBy").length
          ? User.find({ _id: { $in: ids("reviewedBy") } })
              .select("fullName")
              .lean()
          : [],
        ids("enrolledStudent").length
          ? StudentProfile.find({ _id: { $in: ids("enrolledStudent") } })
              .select("studentId")
              .lean()
          : [],
      ]);
      const internshipMap = byId(internships);
      const reviewerMap = byId(reviewers);
      const studentMap = byId(students);

      for (const app of chunk) {
        const student = app.enrolledStudent
          ? studentMap.get(String(app.enrolledStudent))
          : null;
        sheet.addRow({
          serial: sheet.rowCount + 1,
          applicationRefId: app.applicationRefId,
          applicantName: app.applicantName,
          email: app.email,
          phone: app.phone,
          college: app.college,
          degree: app.degree,
          academicYear: app.academicYear,
          preferredDomain: app.preferredDomain,
          internshipTitle: app.internshipProgramme
            ? internshipMap.get(String(app.internshipProgramme))?.title || ""
            : "",
          skills: app.skills,
          applicationDate: app.submissionDate,
          applicationStatus: app.applicationStatus,
          paymentStatus:
            PAYMENT_STATUS_LABELS[app.paymentStatus] || app.paymentStatus,
          paymentTransactionId: app.paymentTransactionId,
          referredBy: app.referredBy,
          resumeFileName: app.resumeOriginalName,
          adminRemarks: app.adminRemarks,
          reviewedBy: app.reviewedBy
            ? reviewerMap.get(String(app.reviewedBy))?.fullName || ""
            : "",
          reviewedAt: app.reviewedAt,
          enrolled: app.enrolledStudent ? "Yes" : "No",
          studentId: student?.studentId || "",
        });
      }
    }

    await sheet.finish([
      ["Report", "SRAVORA – Internship Applications"],
      ["Generated at (UTC)", new Date().toISOString()],
      ["Generated by", req.user.fullName],
      ["Records exported", sheet.rowCount],
      ["Filters", JSON.stringify(filtersUsed) || "none"],
    ]);

    await recordAudit({
      ...auditBase,
      details: {
        status: "success",
        filters: filtersUsed,
        recordCount: sheet.rowCount,
      },
    });
  } catch (err) {
    await recordAudit({
      ...auditBase,
      details: {
        status: "failed",
        filters: filtersUsed,
        recordCount: sheet.rowCount,
        error: err.message,
      },
    });
    res.destroy(err);
  }
});
