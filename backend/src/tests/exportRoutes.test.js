import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";
import ExcelJS from "exceljs";

// ---- in-memory fake of the bits of Mongoose the export code uses ----------
const db = vi.hoisted(() => ({ calls: [], data: {} }));

vi.mock("../src/middleware/authenticate.js", () => ({
  authenticate: (req, _res, next) => {
    const raw = req.headers["x-test-user"];
    if (!raw) {
      const err = new Error("Authentication required.");
      err.statusCode = 401;
      return next(err);
    }
    req.user = JSON.parse(raw);
    return next();
  },
}));

vi.mock("../src/services/auditService.js", () => ({
  recordAudit: vi.fn(async (entry) => {
    db.calls.push({ audit: entry });
  }),
}));

vi.mock("../src/models/AuditLog.js", () => ({ AuditLog: {} }));

function fakeModel(name) {
  return {
    find(filter = {}) {
      db.calls.push({ model: name, filter });
      let docs = db.data[name] || [];
      const id = filter._id;
      if (id?.$gt) docs = docs.filter((d) => String(d._id) > String(id.$gt));
      if (id?.$in) docs = docs.filter((d) => id.$in.includes(String(d._id)));
      if (filter.student?.$in) {
        docs = docs.filter((d) =>
          filter.student.$in.map(String).includes(String(d.student)),
        );
      }
      const chain = {
        select: () => chain,
        sort: () => chain,
        limit: (n) => {
          docs = docs.slice(0, n);
          return chain;
        },
        lean: async () => docs,
        then: (res, rej) => Promise.resolve(docs).then(res, rej),
      };
      return chain;
    },
    findById(id) {
      const doc = (db.data[name] || []).find((d) => String(d._id) === id);
      return { select: () => ({ lean: async () => doc || null }) };
    },
    distinct: async (field) => [
      ...new Set((db.data[name] || []).map((d) => d[field])),
    ],
  };
}

vi.mock("../src/models/StudentProfile.js", () => ({
  StudentProfile: fakeModel("StudentProfile"),
}));
vi.mock("../src/models/Internship.js", () => ({
  Internship: fakeModel("Internship"),
}));
vi.mock("../src/models/InternshipApplication.js", () => ({
  InternshipApplication: fakeModel("InternshipApplication"),
}));
vi.mock("../src/models/Certificate.js", () => ({
  Certificate: fakeModel("Certificate"),
}));
vi.mock("../src/models/CareerApplication.js", () => ({
  CareerApplication: fakeModel("CareerApplication"),
}));
vi.mock("../src/models/User.js", () => ({ User: fakeModel("User") }));

const { default: exportRoutes } = await import("../src/routes/exportRoutes.js");
const { errorHandler } = await import("../src/middleware/errorHandler.js");

const app = express();
app.use("/api/exports", exportRoutes);
app.use(errorHandler);

// ---- fixtures -------------------------------------------------------------
const hex = (n) => String(n).padStart(24, "0");
const SUPER = { role: "super_admin", fullName: "Root", permissions: [] };
const ADMIN_OK = {
  role: "admin",
  fullName: "Anita Admin",
  permissions: ["manage_students", "manage_applications"],
};
const ADMIN_NONE = { role: "admin", fullName: "No Perms", permissions: [] };
const EMPLOYEE = { role: "employee", fullName: "Emp", permissions: [] };
const STUDENT = { role: "student", fullName: "Stu", permissions: [] };
const as = (u) => ({ "x-test-user": JSON.stringify(u) });

function seed() {
  db.calls = [];
  db.data = {
    Internship: [{ _id: hex(100), title: "Full Stack MERN", domain: "Web" }],
    User: [
      { _id: hex(1), accountStatus: "active" },
      { _id: hex(2), accountStatus: "pending" },
      { _id: hex(50), fullName: "Mentor Meera" },
    ],
    InternshipApplication: [
      { _id: hex(70), submissionDate: new Date("2026-01-10T00:00:00Z") },
    ],
    Certificate: [
      {
        _id: hex(90),
        student: hex(11),
        certificateId: "SRV-CERT-0001",
        certificateStatus: "Issued",
        issueDate: new Date("2026-06-01"),
      },
    ],
    StudentProfile: [
      {
        _id: hex(11),
        studentId: "STU-0001",
        user: hex(1),
        fullName: "=cmd|' /C calc'!A0",
        email: "a@example.com",
        phone: "+91 98765 43210",
        college: "ABC College",
        degree: "B.Tech",
        academicYear: "3rd Year",
        internshipDomain: "Web",
        internshipProgramme: hex(100),
        applicationReference: hex(70),
        enrollmentDate: new Date("2026-02-01T00:00:00Z"),
        startDate: new Date("2026-02-10T00:00:00Z"),
        endDate: new Date("2026-05-10T00:00:00Z"),
        assignedMentor: hex(50),
        internshipStatus: "in_progress",
        passwordHash: "SHOULD-NEVER-APPEAR",
      },
      {
        _id: hex(12),
        studentId: "STU-0002",
        user: hex(2),
        fullName: "Ravi Kumar",
        email: "r@example.com",
        phone: "",
        college: "XYZ College",
        degree: "BCA",
        academicYear: "2nd Year",
        internshipDomain: "Data",
        internshipProgramme: null,
        applicationReference: null,
        enrollmentDate: new Date("2026-03-01T00:00:00Z"),
        internshipStatus: "completed",
      },
    ],
    CareerApplication: [
      {
        _id: hex(201),
        applicationRefId: "CAR-000001",
        applicantName: "Neha",
        email: "n@example.com",
        phone: "9999999999",
        role: "Frontend Developer",
        portfolioLink: "https://neha.dev",
        status: "Shortlisted",
        adminRemarks: "@strong candidate",
        reviewedBy: hex(50),
        reviewedAt: new Date("2026-04-01T10:00:00Z"),
        createdAt: new Date("2026-03-20T00:00:00Z"),
      },
    ],
  };
}

const binary = (res, cb) => {
  const chunks = [];
  res.on("data", (c) => chunks.push(c));
  res.on("end", () => cb(null, Buffer.concat(chunks)));
};

async function readXlsx(buf) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  return wb;
}

beforeEach(seed);

describe("authorization (enforced on the backend)", () => {
  const paths = [
    "/api/exports/students",
    "/api/exports/students/options",
    "/api/exports/job-applicants",
    "/api/exports/job-applicants/options",
  ];

  it.each(paths)("%s rejects unauthenticated callers", async (p) => {
    const res = await request(app).get(p);
    expect(res.status).toBe(401);
  });

  it.each(paths)(
    "%s rejects student / employee / admin without permission",
    async (p) => {
      for (const user of [STUDENT, EMPLOYEE, ADMIN_NONE]) {
        const res = await request(app).get(p).set(as(user));
        expect(res.status).toBe(403);
      }
    },
  );

  it("an admin with only manage_students cannot export job applicants", async () => {
    const onlyStudents = { ...ADMIN_NONE, permissions: ["manage_students"] };
    const a = await request(app)
      .get("/api/exports/job-applicants")
      .set(as(onlyStudents));
    const b = await request(app)
      .get("/api/exports/students")
      .set(as(onlyStudents))
      .buffer()
      .parse(binary);
    expect(a.status).toBe(403);
    expect(b.status).toBe(200);
  });
});

describe("GET /api/exports/students", () => {
  it("exports real database rows with correct columns and formatting", async () => {
    const res = await request(app)
      .get("/api/exports/students?internship=" + hex(100))
      .set(as(ADMIN_OK))
      .buffer()
      .parse(binary);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("spreadsheetml.sheet");
    expect(res.headers["content-disposition"]).toContain(
      `SRAVORA_Internship_Students_Full_Stack_MERN_${new Date().getFullYear()}.xlsx`,
    );

    const wb = await readXlsx(res.body);
    const ws = wb.getWorksheet("Students");
    const headers = ws.getRow(1).values.slice(1);
    expect(headers).toEqual(
      expect.arrayContaining([
        "S.No",
        "Student ID",
        "Full Name",
        "Email Address",
        "Phone Number",
        "College Name",
        "Course / Degree",
        "Year of Study",
        "Internship Title",
        "Internship ID",
        "Application Date",
        "Internship Joining Date",
        "Internship Completion Date",
        "Internship Status",
        "Assigned Employee",
        "Certificate ID",
        "Certificate Status",
        "Account Status",
      ]),
    );
    expect(ws.views[0]).toMatchObject({ state: "frozen", ySplit: 1 });
    expect(ws.autoFilter).toBeTruthy();

    const row = (n) =>
      Object.fromEntries(
        headers.map((h, i) => [h, ws.getRow(n).values[i + 1]]),
      );
    const r2 = row(2);
    expect(r2["S.No"]).toBe(1);
    expect(r2["Student ID"]).toBe("STU-0001");
    expect(r2["Full Name"].startsWith("'=")).toBe(true); // injection neutralised
    expect(r2["Phone Number"]).toBe("+91 98765 43210");
    expect(r2["Internship Title"]).toBe("Full Stack MERN");
    expect(r2["Internship Status"]).toBe("In Progress");
    expect(r2["Assigned Employee"]).toBe("Mentor Meera");
    expect(r2["Certificate ID"]).toBe("SRV-CERT-0001");
    expect(r2["Account Status"]).toBe("Active");
    expect(r2["Application Date"]).toBeInstanceOf(Date);

    // fallback to domain when no programme is linked
    const r3 = row(3);
    expect(r3["Internship Title"]).toBe("Data");
    expect(r3["Certificate ID"]).toBe("");
    expect(r3["Account Status"]).toBe("Pending");
  });

  it("never exports passwords, hashes or tokens", async () => {
    const res = await request(app)
      .get("/api/exports/students")
      .set(as(SUPER))
      .buffer()
      .parse(binary);
    const wb = await readXlsx(res.body);
    let text = "";
    wb.eachSheet((ws) =>
      ws.eachRow((r) => r.eachCell((c) => (text += `${c.value}|`))),
    );
    expect(text).not.toMatch(/password|hash|token|SHOULD-NEVER-APPEAR/i);
  });

  it("builds the right database filters from query params", async () => {
    await request(app)
      .get(
        `/api/exports/students?internship=${hex(100)}&status=active&college=ABC%20College&from=2026-01-01&to=2026-03-31`,
      )
      .set(as(SUPER))
      .buffer()
      .parse(binary);

    const first = db.calls.find((c) => c.model === "StudentProfile");
    expect(String(first.filter.internshipProgramme)).toBe(hex(100));
    expect(first.filter.internshipStatus).toEqual({
      $in: ["enrolled", "in_progress"],
    });
    expect(first.filter.college.test("abc college")).toBe(true);
    expect(first.filter.college.test("ABC College Extra")).toBe(false);
    expect(first.filter.enrollmentDate.$gte.toISOString()).toBe(
      "2026-01-01T00:00:00.000Z",
    );
    expect(first.filter.enrollmentDate.$lte.toISOString()).toBe(
      "2026-03-31T23:59:59.999Z",
    );
  });

  it("rejects bad filters and unknown internships", async () => {
    const bad = await request(app)
      .get("/api/exports/students?status=hacked")
      .set(as(SUPER));
    const badRange = await request(app)
      .get("/api/exports/students?from=2026-05-01&to=2026-01-01")
      .set(as(SUPER));
    const missing = await request(app)
      .get("/api/exports/students?internship=" + hex(999))
      .set(as(SUPER));
    expect(bad.status).toBe(400);
    expect(badRange.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it("writes an audit entry without sensitive data", async () => {
    await request(app)
      .get("/api/exports/students?status=completed")
      .set(as(ADMIN_OK))
      .buffer()
      .parse(binary);
    const audit = db.calls.find((c) => c.audit)?.audit;
    expect(audit.action).toBe("EXPORT_STUDENTS");
    expect(audit.details).toMatchObject({
      status: "success",
      recordCount: 2,
      filters: { status: "completed" },
    });
    expect(JSON.stringify(audit.details)).not.toMatch(/password|token/i);
  });
});

describe("GET /api/exports/job-applicants", () => {
  it("exports applicants with filters applied", async () => {
    const res = await request(app)
      .get(
        "/api/exports/job-applicants?position=Frontend%20Developer&status=Shortlisted&from=2026-03-01",
      )
      .set(as(ADMIN_OK))
      .buffer()
      .parse(binary);
    expect(res.status).toBe(200);

    const wb = await readXlsx(res.body);
    const ws = wb.getWorksheet("Job Applicants");
    const headers = ws.getRow(1).values.slice(1);
    const r2 = Object.fromEntries(
      headers.map((h, i) => [h, ws.getRow(2).values[i + 1]]),
    );
    expect(r2["Applicant ID"]).toBe("CAR-000001");
    expect(r2["Applied Position"]).toBe("Frontend Developer");
    expect(r2["Admin Remarks"]).toBe("'@strong candidate");
    expect(r2["Reviewed By"]).toBe("Mentor Meera");
    expect(r2["Application Date"]).toBeInstanceOf(Date);

    const f = db.calls.find((c) => c.model === "CareerApplication").filter;
    expect(f.role.test("frontend developer")).toBe(true);
    expect(f.status).toBe("Shortlisted");
    expect(f.createdAt.$gte).toBeInstanceOf(Date);
  });

  it("returns filter options from the database", async () => {
    const res = await request(app)
      .get("/api/exports/job-applicants/options")
      .set(as(SUPER));
    expect(res.body.data.positions).toEqual(["Frontend Developer"]);
  });
});

describe("GET /api/exports/internship-applications", () => {
  beforeEach(() => {
    db.data.InternshipApplication = [
      {
        _id: hex(301),
        applicationRefId: "APP-000001",
        applicantName: "Kiran",
        email: "k@example.com",
        phone: "9876543210",
        college: "ABC College",
        degree: "B.Tech",
        academicYear: "3rd Year",
        preferredDomain: "Web",
        internshipProgramme: hex(100),
        skills: "=SUM(A1)",
        submissionDate: new Date("2026-02-01T00:00:00Z"),
        applicationStatus: "Accepted",
        paymentStatus: "verified",
        paymentTransactionId: "UTR123",
        resumeOriginalName: "kiran.pdf",
        adminRemarks: "ok",
        reviewedBy: hex(50),
        reviewedAt: new Date("2026-02-02T10:00:00Z"),
        enrolledStudent: hex(11),
        resumeUrl: "https://private.example/secret-resume",
        resumePublicId: "PRIVATE-PUBLIC-ID",
        paymentScreenshotUrl: "https://private.example/shot",
        razorpayPaymentId: "pay_SECRET",
      },
    ];
  });

  it("is permission protected", async () => {
    for (const user of [STUDENT, EMPLOYEE, ADMIN_NONE]) {
      const res = await request(app)
        .get("/api/exports/internship-applications")
        .set(as(user));
      expect(res.status).toBe(403);
    }
  });

  it("exports real rows, safe columns only, and applies filters", async () => {
    const res = await request(app)
      .get(
        `/api/exports/internship-applications?status=Accepted&paymentStatus=verified&internship=${hex(100)}&from=2026-01-01`,
      )
      .set(as(ADMIN_OK))
      .buffer()
      .parse(binary);
    expect(res.status).toBe(200);
    expect(res.headers["content-disposition"]).toContain(
      "SRAVORA_Internship_Applications_Full_Stack_MERN_",
    );

    const ws = (await readXlsx(res.body)).getWorksheet(
      "Internship Applications",
    );
    const headers = ws.getRow(1).values.slice(1);
    const r2 = Object.fromEntries(
      headers.map((h, i) => [h, ws.getRow(2).values[i + 1]]),
    );
    expect(r2["Application ID"]).toBe("APP-000001");
    expect(r2["Internship Programme"]).toBe("Full Stack MERN");
    expect(r2["Payment Status"]).toBe("Verified");
    expect(r2["Skills"]).toBe("'=SUM(A1)");
    expect(r2["Reviewed By"]).toBe("Mentor Meera");
    expect(r2["Enrolled"]).toBe("Yes");
    expect(r2["Student ID"]).toBe("STU-0001");
    expect(r2["Application Date"]).toBeInstanceOf(Date);

    let text = "";
    ws.eachRow((r) => r.eachCell((c) => (text += `${c.value}|`)));
    expect(text).not.toMatch(/private\.example|PRIVATE-PUBLIC-ID|pay_SECRET/);

    const f = db.calls.find((c) => c.model === "InternshipApplication").filter;
    expect(String(f.internshipProgramme)).toBe(hex(100));
    expect(f.applicationStatus).toBe("Accepted");
    expect(f.paymentStatus).toBe("verified");
    expect(f.submissionDate.$gte).toBeInstanceOf(Date);
  });

  it("rejects invalid filters", async () => {
    const res = await request(app)
      .get("/api/exports/internship-applications?paymentStatus=bogus")
      .set(as(SUPER));
    expect(res.status).toBe(400);
  });
});

describe("search filter is shared with the export", () => {
  it("students export applies ?search= exactly like the list", async () => {
    await request(app)
      .get("/api/exports/students?search=ravi")
      .set(as(SUPER))
      .buffer()
      .parse(binary);
    const f = db.calls.find((c) => c.model === "StudentProfile").filter;
    expect(f.$or).toHaveLength(4);
    expect(f.$or[0].fullName.test("Ravi Kumar")).toBe(true);
  });
});
