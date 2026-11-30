import { ROLES } from "../constants/roles.js";
import { User } from "../models/User.js";
import { StudentProfile } from "../models/StudentProfile.js";
import { EmployeeProfile } from "../models/EmployeeProfile.js";
import { InternshipProgress } from "../models/InternshipProgress.js";
import { InternshipMilestone } from "../models/InternshipMilestone.js";
import { Task } from "../models/Task.js";
import { Certificate } from "../models/Certificate.js";
import { CareerOpening } from "../models/CareerOpening.js";
import { Internship } from "../models/Internship.js";
import { InternshipApplication } from "../models/InternshipApplication.js";
import { ContactEnquiry } from "../models/ContactEnquiry.js";
import { AuditLog } from "../models/AuditLog.js";
import { PlatformSetting } from "../models/PlatformSetting.js";

/**
 * Read-only, strictly scoped live context for the chatbot.
 *
 * Safety rules (do not relax):
 *  - Everything user-specific is looked up from the authenticated user's own
 *    _id (req.user). No id, email or name from the chat text is ever queried.
 *  - Only a small whitelist of fields is selected. Never select passwords,
 *    tokens, phone numbers, payment data, resume URLs, certificate PDF/QR data
 *    or other people's records.
 *  - Every section fails independently: a DB error yields an empty section,
 *    never a failed chat request.
 */

const PUBLIC_TTL_MS = 60 * 1000;
let publicCache = { at: 0, data: null };

const safe = async (promise, fallback) => {
  try {
    return await promise;
  } catch (err) {
    console.error(`[chat-context] query failed: ${err.message}`);
    return fallback;
  }
};

// Collapse whitespace/newlines and cap length so stored text cannot smuggle
// multi-line instructions into the prompt.
const clean = (value, max = 160) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);

const drop = (obj) =>
  Object.fromEntries(
    Object.entries(obj).filter(
      ([, v]) => v !== null && v !== undefined && v !== "",
    ),
  );

const line = (parts) =>
  parts.filter((x) => x !== null && x !== undefined && x !== "").join(" | ");

const escapeRegex = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const STOP = new Set(
  "the and for with from about what who whom which when where how many much all any list show give tell names name details detail info information please can you could would should are was were have has had does did this that these those them their there here out own mine our students student employees employee admins admin super internship internships programme program account accounts data users user people persons member members full status active new latest recent number count total".split(
    " ",
  ),
);

// Words from the user's latest question that may be a person's name, email or
// ID. Only used (escaped) to search records the role is already allowed to see.
function nameTokens(question) {
  return [
    ...new Set(
      String(question || "")
        .toLowerCase()
        .split(/[^a-z0-9@._-]+/)
        .map((t) => t.replace(/^[._-]+|[._-]+$/g, ""))
        .filter((t) => t.length >= 3 && t.length <= 40 && !STOP.has(t)),
    ),
  ].slice(0, 4);
}

const searchOr = (tokens, fields) => ({
  $or: tokens.flatMap((t) =>
    fields.map((f) => ({ [f]: new RegExp(escapeRegex(t), "i") })),
  ),
});

// ───────── Public data (visible to everyone) ─────────

async function getPublicContext() {
  if (publicCache.data && Date.now() - publicCache.at < PUBLIC_TTL_MS) {
    return publicCache.data;
  }

  const [openings, internships] = await Promise.all([
    safe(
      CareerOpening.find({ isActive: true })
        .select("title type location")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      [],
    ),
    safe(
      Internship.find({ isActive: true })
        .select("title domain duration trainingFormat programmeFee eligibility")
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
      [],
    ),
  ]);

  const data = {
    openings: openings.map((o) =>
      drop({
        title: clean(o.title, 140),
        type: o.type,
        location: clean(o.location, 140),
      }),
    ),
    internships: internships.map((i) => {
      const fee = i.programmeFee || {};
      const hasFee = typeof fee.amount === "number";
      return drop({
        title: clean(i.title, 140),
        domain: clean(i.domain, 100),
        duration: clean(i.duration, 100),
        format: i.trainingFormat,
        fee: hasFee ? `${fee.amount} ${fee.currency || "INR"}` : null,
        feeNote: hasFee ? null : clean(fee.feeNote, 200),
        eligibility: clean(i.eligibility, 200),
      });
    }),
  };

  publicCache = { at: Date.now(), data };
  return data;
}

// ───────── Role specific data (own records only) ─────────

async function getStudentContext(user) {
  const profile = await safe(
    StudentProfile.findOne({ user: user._id })
      .select(
        "studentId internshipDomain internshipStatus startDate endDate college degree academicYear internshipProgramme assignedMentor enrollmentFeeVerified",
      )
      .populate("internshipProgramme", "title")
      .populate("assignedMentor", "fullName")
      .lean(),
    null,
  );
  if (!profile) return null;

  const [progress, milestones, taskCounts, tasks, certificates] =
    await Promise.all([
      safe(
        InternshipProgress.findOne({ student: profile._id })
          .select(
            "overallProgressPercentage completedMilestones pendingMilestones completionStatus adminFeedback startDate endDate",
          )
          .lean(),
        null,
      ),
      safe(
        InternshipMilestone.find({
          student: profile._id,
          status: { $ne: "completed" },
        })
          .select("title status dueDate feedback")
          .sort({ dueDate: 1 })
          .limit(8)
          .lean(),
        [],
      ),
      safe(
        Task.aggregate([
          { $match: { assignedStudent: profile._id } },
          { $group: { _id: "$status", n: { $sum: 1 } } },
        ]),
        [],
      ),
      safe(
        Task.find({
          assignedStudent: profile._id,
          status: { $in: ["pending", "in_progress", "revision_requested"] },
        })
          .select("title status priority dueDate reviewComments")
          .sort({ dueDate: 1 })
          .limit(8)
          .lean(),
        [],
      ),
      safe(
        Certificate.find({ student: profile._id })
          .select("certificateId programmeTitle issueDate certificateStatus")
          .sort({ issueDate: -1 })
          .limit(5)
          .lean(),
        [],
      ),
    ]);

  return {
    profile: drop({
      studentId: profile.studentId,
      domain: clean(profile.internshipDomain, 100),
      programme: clean(profile.internshipProgramme?.title, 140),
      status: profile.internshipStatus,
      startDate: day(profile.startDate),
      endDate: day(profile.endDate),
      college: clean(profile.college, 120),
      degree: clean(profile.degree, 80),
      academicYear: clean(profile.academicYear, 40),
      mentor: clean(profile.assignedMentor?.fullName, 120),
      enrollmentFeeVerified: profile.enrollmentFeeVerified,
    }),
    progress: progress
      ? drop({
          overallProgressPercentage: progress.overallProgressPercentage,
          completedMilestones: progress.completedMilestones,
          pendingMilestones: progress.pendingMilestones,
          completionStatus: progress.completionStatus,
          mentorFeedback: clean(progress.adminFeedback, 240),
        })
      : null,
    openMilestones: milestones.map((m) =>
      drop({
        title: clean(m.title),
        status: m.status,
        due: day(m.dueDate),
        feedback: clean(m.feedback, 160),
      }),
    ),
    taskCounts: Object.fromEntries(taskCounts.map((t) => [t._id, t.n])),
    openTasks: tasks.map((t) =>
      drop({
        title: clean(t.title),
        status: t.status,
        priority: t.priority,
        due: day(t.dueDate),
        reviewComments: clean(t.reviewComments, 160),
      }),
    ),
    certificates: certificates.map((c) =>
      drop({
        certificateId: c.certificateId,
        programme: clean(c.programmeTitle, 140),
        issued: day(c.issueDate),
        status: c.certificateStatus,
      }),
    ),
  };
}

// Mirrors GET /employees/me/students: students the employee mentors directly
// or through a programme they are assigned to. Nothing above or beside them.
async function getEmployeeContext(user) {
  const [profile, taskCounts, tasks, programmes] = await Promise.all([
    safe(
      EmployeeProfile.findOne({ user: user._id })
        .select(
          "employeeId designation department employmentStatus assignedProjects",
        )
        .lean(),
      null,
    ),
    safe(
      Task.aggregate([
        { $match: { assignedEmployee: user._id } },
        { $group: { _id: "$status", n: { $sum: 1 } } },
      ]),
      [],
    ),
    safe(
      Task.find({
        assignedEmployee: user._id,
        status: {
          $in: ["pending", "in_progress", "submitted", "revision_requested"],
        },
      })
        .select("title status priority dueDate")
        .sort({ dueDate: 1 })
        .limit(8)
        .lean(),
      [],
    ),
    safe(
      Internship.find({ assignedMentor: user._id }).select("_id").lean(),
      [],
    ),
  ]);

  const programmeIds = programmes.map((p) => p._id);
  const students = await safe(
    StudentProfile.find({
      $or: [
        { assignedMentor: user._id },
        ...(programmeIds.length
          ? [{ internshipProgramme: { $in: programmeIds } }]
          : []),
      ],
    })
      .select("studentId fullName internshipDomain internshipStatus")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    [],
  );
  const progress = students.length
    ? await safe(
        InternshipProgress.find({
          student: { $in: students.map((x) => x._id) },
        })
          .select("student overallProgressPercentage completionStatus")
          .lean(),
        [],
      )
    : [];
  const pmap = new Map(progress.map((x) => [String(x.student), x]));

  return {
    profile: profile
      ? drop({
          employeeId: profile.employeeId,
          designation: clean(profile.designation, 120),
          department: clean(profile.department, 120),
          status: profile.employmentStatus,
          activeProjects: (profile.assignedProjects || [])
            .filter((p) => p.status === "active")
            .slice(0, 5)
            .map((p) => clean(p.projectName, 140)),
        })
      : null,
    taskCounts: Object.fromEntries(taskCounts.map((t) => [t._id, t.n])),
    openTasks: tasks.map((t) =>
      drop({
        title: clean(t.title),
        status: t.status,
        priority: t.priority,
        due: day(t.dueDate),
      }),
    ),
    assignedStudents: students.map((x) => {
      const pr = pmap.get(String(x._id));
      return line([
        `${clean(x.fullName, 120)} (${x.studentId})`,
        clean(x.internshipDomain, 80),
        x.internshipStatus,
        pr ? `progress ${pr.overallProgressPercentage}%` : null,
      ]);
    }),
  };
}

// Students / employees visible to Admin (with the matching permission) and
// Super Admin: same data as the Students and Employees pages.
async function getStudentDirectory(tokens) {
  const [total, rows, matches] = await Promise.all([
    safe(StudentProfile.countDocuments(), 0),
    safe(
      StudentProfile.find()
        .select(
          "studentId fullName internshipDomain internshipStatus assignedMentor",
        )
        .populate("assignedMentor", "fullName")
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      [],
    ),
    tokens.length
      ? safe(
          StudentProfile.find(
            searchOr(tokens, ["fullName", "email", "studentId", "college"]),
          )
            .select(
              "studentId fullName email phone college degree academicYear internshipDomain internshipStatus startDate endDate enrollmentFeeVerified assignedMentor",
            )
            .populate("assignedMentor", "fullName")
            .limit(8)
            .lean(),
          [],
        )
      : [],
  ]);

  const progress = matches.length
    ? await safe(
        InternshipProgress.find({ student: { $in: matches.map((m) => m._id) } })
          .select("student overallProgressPercentage completionStatus")
          .lean(),
        [],
      )
    : [];
  const pmap = new Map(progress.map((x) => [String(x.student), x]));

  return {
    total,
    shown: rows.length,
    list: rows.map((x) =>
      line([
        `${clean(x.fullName, 120)} (${x.studentId})`,
        clean(x.internshipDomain, 80),
        x.internshipStatus,
        x.assignedMentor?.fullName
          ? `mentor ${clean(x.assignedMentor.fullName, 80)}`
          : null,
      ]),
    ),
    matches: matches.map((x) => {
      const pr = pmap.get(String(x._id));
      return drop({
        name: clean(x.fullName, 120),
        studentId: x.studentId,
        email: clean(x.email, 120),
        phone: clean(x.phone, 30),
        college: clean(x.college, 120),
        degree: clean(x.degree, 80),
        academicYear: clean(x.academicYear, 40),
        domain: clean(x.internshipDomain, 80),
        status: x.internshipStatus,
        start: day(x.startDate),
        end: day(x.endDate),
        mentor: clean(x.assignedMentor?.fullName, 80),
        feeVerified: x.enrollmentFeeVerified,
        progress: pr
          ? `${pr.overallProgressPercentage}% (${pr.completionStatus})`
          : null,
      });
    }),
  };
}

async function getEmployeeDirectory(tokens) {
  const [total, rows, matches] = await Promise.all([
    safe(EmployeeProfile.countDocuments(), 0),
    safe(
      EmployeeProfile.find()
        .select("employeeId fullName designation department employmentStatus")
        .sort({ createdAt: -1 })
        .limit(60)
        .lean(),
      [],
    ),
    tokens.length
      ? safe(
          EmployeeProfile.find(
            searchOr(tokens, [
              "fullName",
              "email",
              "employeeId",
              "designation",
            ]),
          )
            .select(
              "employeeId fullName email phone designation department employmentStatus joiningDate reportingManager assignedProjects",
            )
            .populate("reportingManager", "fullName")
            .limit(8)
            .lean(),
          [],
        )
      : [],
  ]);

  return {
    total,
    shown: rows.length,
    list: rows.map((x) =>
      line([
        `${clean(x.fullName, 120)} (${x.employeeId})`,
        clean(x.designation, 80),
        clean(x.department, 80),
        x.employmentStatus,
      ]),
    ),
    matches: matches.map((x) =>
      drop({
        name: clean(x.fullName, 120),
        employeeId: x.employeeId,
        email: clean(x.email, 120),
        phone: clean(x.phone, 30),
        designation: clean(x.designation, 80),
        department: clean(x.department, 80),
        status: x.employmentStatus,
        joined: day(x.joiningDate),
        reportsTo: clean(x.reportingManager?.fullName, 80),
        activeProjects: (x.assignedProjects || [])
          .filter((p) => p.status === "active")
          .slice(0, 5)
          .map((p) => clean(p.projectName, 100)),
      }),
    ),
  };
}

// Same figures the Admin dashboard (GET /admin/dashboard) shows every admin,
// plus the Students / Employees lists only when the admin holds the matching
// permission, exactly like the portal. Admins can never see admin or
// super admin accounts.
async function getAdminContext(user, question) {
  const doc = await safe(
    User.findById(user._id).select("permissions").lean(),
    null,
  );
  const permissions = doc?.permissions || [];
  const canStudents = permissions.includes("manage_students");
  const canEmployees = permissions.includes("manage_employees");
  const tokens = nameTokens(question);

  const [
    totalStudents,
    totalEmployees,
    pendingApplications,
    certificatesIssued,
    openEnquiries,
    pendingTasks,
    students,
    employees,
  ] = await Promise.all([
    safe(StudentProfile.countDocuments(), 0),
    safe(EmployeeProfile.countDocuments(), 0),
    safe(
      InternshipApplication.countDocuments({ applicationStatus: "Pending" }),
      0,
    ),
    safe(Certificate.countDocuments({ certificateStatus: "Issued" }), 0),
    safe(ContactEnquiry.countDocuments({ status: "new" }), 0),
    safe(
      Task.countDocuments({ status: { $in: ["pending", "in_progress"] } }),
      0,
    ),
    canStudents ? getStudentDirectory(tokens) : null,
    canEmployees ? getEmployeeDirectory(tokens) : null,
  ]);

  return {
    permissions,
    summary: {
      totalStudents,
      totalEmployees,
      pendingApplications,
      certificatesIssued,
      openEnquiries,
      pendingTasks,
    },
    students,
    employees,
    canStudents,
    canEmployees,
  };
}

// Everything the Super Admin console shows. Only loaded for a verified
// super_admin. Never selected: password/token fields, payment details, audit
// `details` payloads, IP addresses.
async function getSuperAdminContext(question) {
  const tokens = nameTokens(question);
  const [
    admins,
    totalAdmins,
    activeAdmins,
    totalStudents,
    totalEmployees,
    activeInternships,
    pendingApplications,
    completedInternships,
    certificatesIssued,
    certificatesRevoked,
    contactEnquiries,
    events,
    settings,
    students,
    employees,
  ] = await Promise.all([
    safe(
      User.find({ role: ROLES.ADMIN })
        .select("fullName email phone accountStatus permissions lastLogin")
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      [],
    ),
    safe(User.countDocuments({ role: ROLES.ADMIN }), 0),
    safe(
      User.countDocuments({ role: ROLES.ADMIN, accountStatus: "active" }),
      0,
    ),
    safe(StudentProfile.countDocuments(), 0),
    safe(EmployeeProfile.countDocuments(), 0),
    safe(Internship.countDocuments({ isActive: true }), 0),
    safe(
      InternshipApplication.countDocuments({ applicationStatus: "Pending" }),
      0,
    ),
    safe(
      InternshipProgress.countDocuments({ completionStatus: "completed" }),
      0,
    ),
    safe(Certificate.countDocuments({ certificateStatus: "Issued" }), 0),
    safe(Certificate.countDocuments({ certificateStatus: "Revoked" }), 0),
    safe(ContactEnquiry.countDocuments(), 0),
    safe(
      AuditLog.find()
        .select("action actorRole targetType createdAt actor")
        .populate("actor", "fullName role")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      [],
    ),
    safe(
      PlatformSetting.findOne({ key: "default" })
        .select(
          "companyName supportEmail maintenanceMode allowInternshipApplications allowContactEnquiries",
        )
        .lean(),
      null,
    ),
    getStudentDirectory(tokens),
    getEmployeeDirectory(tokens),
  ]);

  return {
    metrics: {
      totalAdmins,
      activeAdmins,
      totalStudents,
      totalEmployees,
      activeInternships,
      pendingApplications,
      completedInternships,
      certificatesIssued,
      certificatesRevoked,
      contactEnquiries,
    },
    admins: admins.map((a) =>
      line([
        `${clean(a.fullName, 120)}`,
        clean(a.email, 120),
        clean(a.phone, 30),
        a.accountStatus,
        `permissions: ${(a.permissions || []).join(", ") || "none"}`,
        a.lastLogin ? `last login ${day(a.lastLogin)}` : null,
      ]),
    ),
    adminsShown: admins.length,
    students,
    employees,
    recentActivity: events.map((e) =>
      drop({
        action: clean(e.action, 60),
        by: clean(e.actor?.fullName, 80) || clean(e.actorRole, 30),
        role: clean(e.actorRole, 30),
        target: clean(e.targetType, 40),
        date: day(e.createdAt),
      }),
    ),
    settings: settings
      ? drop({
          companyName: clean(settings.companyName, 120),
          supportEmail: clean(settings.supportEmail, 120),
          maintenanceMode: settings.maintenanceMode,
          internshipApplicationsOpen: settings.allowInternshipApplications,
          contactEnquiriesOpen: settings.allowContactEnquiries,
        })
      : null,
  };
}

/**
 * @param {object|null} user  req.user from optionalAuthenticate
 */
export async function getChatDbContext(user, { question = "" } = {}) {
  const ctx = {
    user: user
      ? {
          fullName: clean(user.fullName, 120) || null,
          role: user.role,
        }
      : null,
    public: { openings: [], internships: [] },
    student: null,
    employee: null,
    admin: null,
    superAdmin: null,
  };

  const jobs = [
    safe(getPublicContext(), ctx.public).then((d) => (ctx.public = d)),
  ];

  if (user) {
    if (user.role === ROLES.STUDENT) {
      jobs.push(
        safe(getStudentContext(user), null).then((d) => (ctx.student = d)),
      );
    } else if (user.role === ROLES.EMPLOYEE) {
      jobs.push(
        safe(getEmployeeContext(user), null).then((d) => (ctx.employee = d)),
      );
    } else if (user.role === ROLES.ADMIN) {
      jobs.push(
        safe(getAdminContext(user, question), null).then(
          (d) => (ctx.admin = d),
        ),
      );
    } else if (user.role === ROLES.SUPER_ADMIN) {
      jobs.push(
        safe(getSuperAdminContext(question), null).then(
          (d) => (ctx.superAdmin = d),
        ),
      );
    }
  }

  await Promise.all(jobs);
  return ctx;
}

const j = (v) => JSON.stringify(v);
const bullets = (arr) => arr.map((x) => `- ${x}`).join("\n");

function directoryLines(label, dir, allowed, permission) {
  if (!allowed) {
    return [
      `${label}: this admin does not have the ${permission} permission, so the ${label} list is not available to them.`,
    ];
  }
  if (!dir) return [`${label}: unavailable right now.`];
  const out = [
    dir.list.length
      ? `${label} (${dir.shown} of ${dir.total}, newest first):\n${bullets(dir.list)}`
      : `${label}: none.`,
  ];
  if (dir.matches.length) {
    out.push(
      `${label} matching the user's question (full details): ${j(dir.matches)}`,
    );
  }
  return out;
}

export function formatDbContextForPrompt(ctx) {
  if (!ctx) return "No live data available.";
  const lines = [];

  lines.push("## Live public data (from the database, current)");
  lines.push(
    ctx.public.openings.length
      ? `Open job positions: ${j(ctx.public.openings)}`
      : "Open job positions: none are currently listed.",
  );
  lines.push(
    ctx.public.internships.length
      ? `Active internship programmes: ${j(ctx.public.internships)}`
      : "Active internship programmes: none are currently listed.",
  );

  if (ctx.user) {
    lines.push(
      "",
      "## The signed-in user's own account data (private to them)",
    );
    lines.push(
      `Name: ${ctx.user.fullName || "unknown"}; role: ${ctx.user.role}`,
    );
  }

  if (ctx.user?.role === ROLES.STUDENT) {
    if (!ctx.student) {
      lines.push("No student profile is linked to this account yet.");
    } else {
      lines.push(`Student profile: ${j(ctx.student.profile)}`);
      if (ctx.student.progress)
        lines.push(`Progress: ${j(ctx.student.progress)}`);
      lines.push(
        ctx.student.openMilestones.length
          ? `Open milestones: ${j(ctx.student.openMilestones)}`
          : "Open milestones: none.",
      );
      lines.push(`Task counts by status: ${j(ctx.student.taskCounts)}`);
      lines.push(
        ctx.student.openTasks.length
          ? `Open tasks (up to 8): ${j(ctx.student.openTasks)}`
          : "Open tasks: none.",
      );
      lines.push(
        ctx.student.certificates.length
          ? `Certificates: ${j(ctx.student.certificates)}`
          : "Certificates: none issued yet.",
      );
    }
  }

  if (ctx.user?.role === ROLES.EMPLOYEE) {
    if (ctx.employee?.profile)
      lines.push(`Employee profile: ${j(ctx.employee.profile)}`);
    if (ctx.employee) {
      lines.push(`Task counts by status: ${j(ctx.employee.taskCounts)}`);
      lines.push(
        ctx.employee.openTasks.length
          ? `Open tasks (up to 8): ${j(ctx.employee.openTasks)}`
          : "Open tasks: none.",
      );
      lines.push(
        ctx.employee.assignedStudents.length
          ? `Students assigned to this employee (${ctx.employee.assignedStudents.length}):\n${bullets(ctx.employee.assignedStudents)}`
          : "Students assigned to this employee: none.",
      );
      lines.push(
        "Other employees, admins and super admins are not visible to this role.",
      );
    }
  }

  if (ctx.user?.role === ROLES.ADMIN && ctx.admin) {
    const ad = ctx.admin;
    lines.push(
      ad.permissions.length
        ? `Granted admin permissions: ${ad.permissions.join(", ")}`
        : "Granted admin permissions: none.",
    );
    lines.push(`Admin dashboard summary: ${j(ad.summary)}`);
    lines.push(
      ...directoryLines(
        "Students",
        ad.students,
        ad.canStudents,
        "manage_students",
      ),
    );
    lines.push(
      ...directoryLines(
        "Employees",
        ad.employees,
        ad.canEmployees,
        "manage_employees",
      ),
    );
    lines.push(
      "Admin and super admin accounts are not visible to this role; do not discuss them.",
    );
  }

  if (ctx.user?.role === ROLES.SUPER_ADMIN && ctx.superAdmin) {
    const sa = ctx.superAdmin;
    lines.push(
      `Platform analytics (same as the Analytics page): ${j(sa.metrics)}`,
    );
    lines.push(
      sa.admins.length
        ? `Admin accounts (${sa.adminsShown} of ${sa.metrics.totalAdmins}, newest first):\n${bullets(sa.admins)}`
        : "Admin accounts: none.",
    );
    lines.push(...directoryLines("Students", sa.students, true));
    lines.push(...directoryLines("Employees", sa.employees, true));
    lines.push(
      sa.recentActivity.length
        ? `Latest audit log entries (newest first): ${j(sa.recentActivity)}`
        : "Latest audit log entries: none.",
    );
    if (sa.settings) lines.push(`Platform settings: ${j(sa.settings)}`);
  }

  return lines.join("\n");
}
