import { describe, it, expect, vi, beforeEach } from "vitest";

const seen = vi.hoisted(() => ({ filters: {} }));

// Minimal chainable fake – records the filter each list controller builds.
function fakeListModel(name) {
  const chain = (result) => {
    const c = {
      populate: () => c,
      sort: () => c,
      skip: () => c,
      limit: () => c,
      then: (res, rej) => Promise.resolve(result).then(res, rej),
    };
    return c;
  };
  return {
    find: (filter) => {
      seen.filters[name] = filter;
      return chain([]);
    },
    countDocuments: async (filter) => {
      seen.filters[name] = filter;
      return 0;
    },
  };
}

vi.mock("../src/models/StudentProfile.js", async (orig) => ({
  ...(await orig()),
  StudentProfile: fakeListModel("students"),
}));
vi.mock("../src/models/InternshipApplication.js", async (orig) => ({
  ...(await orig()),
  InternshipApplication: fakeListModel("applications"),
}));
vi.mock("../src/models/CareerApplication.js", async (orig) => ({
  ...(await orig()),
  CareerApplication: fakeListModel("careers"),
}));

const { listFilterFor } = await import("../src/services/exportFilters.js");
const { listStudents } =
  await import("../src/controllers/studentController.js");
const { listApplications } =
  await import("../src/controllers/applicationController.js");
const { listCareerApplications } =
  await import("../src/controllers/careerController.js");

const run = async (handler, query) => {
  const res = { status: () => res, json: (b) => b };
  let error = null;
  await handler({ query }, res, (e) => (error = e));
  return error;
};

beforeEach(() => (seen.filters = {}));

describe("listFilterFor (shared by list + export)", () => {
  it("returns nothing when no new filters are present", () => {
    expect(listFilterFor("students", { page: "1", limit: "20" })).toEqual({});
  });

  it("maps student filters, including the 'active' group", () => {
    const f = listFilterFor("students", {
      status: "active",
      college: "ABC",
      from: "2026-01-01",
      search: "ravi",
    });
    expect(f.internshipStatus).toEqual({ $in: ["enrolled", "in_progress"] });
    expect(f.college.test("abc")).toBe(true);
    expect(f.enrollmentDate.$gte).toBeInstanceOf(Date);
    expect(f.$or).toHaveLength(4);
  });

  it("ignores legacy raw status values instead of breaking old callers", () => {
    expect(listFilterFor("students", { status: "in_progress" })).toEqual({});
    expect(listFilterFor("applications", { status: "weird" })).toEqual({});
  });

  it("rejects malformed dates / ids with a 400", () => {
    expect(() => listFilterFor("students", { from: "01-01-2026" })).toThrow(
      /YYYY-MM-DD/,
    );
    expect(() => listFilterFor("applications", { internship: "nope" })).toThrow(
      /Invalid/,
    );
    try {
      listFilterFor("careers", { from: "2026-05-01", to: "2026-01-01" });
    } catch (e) {
      expect(e.statusCode).toBe(400);
    }
  });

  it("escapes regex input (no ReDoS / injection via search)", () => {
    const f = listFilterFor("careers", { search: "(a+)+$" });
    expect(f.$or[0].applicantName.test("(a+)+$")).toBe(true);
    expect(f.$or[0].applicantName.test("aaaa")).toBe(false);
  });
});

describe("existing list controllers honour the new filters", () => {
  it("listStudents", async () => {
    const err = await run(listStudents, {
      status: "completed",
      college: "XYZ College",
      search: "stu",
    });
    expect(err).toBeNull();
    const f = seen.filters.students;
    expect(f.internshipStatus).toBe("completed");
    expect(f.college.test("xyz college")).toBe(true);
    expect(f.$or).toBeTruthy();
  });

  it("listStudents still supports its original params", async () => {
    await run(listStudents, {
      domain: "Web",
      status: "enrolled",
      internshipProgramme: "a".repeat(24),
    });
    const f = seen.filters.students;
    expect(f.internshipDomain).toBe("Web");
    expect(f.internshipStatus).toBe("enrolled");
    expect(f.internshipProgramme).toBe("a".repeat(24));
  });

  it("listApplications", async () => {
    await run(listApplications, {
      paymentStatus: "verified",
      status: "Accepted",
      to: "2026-03-31",
    });
    const f = seen.filters.applications;
    expect(f.paymentStatus).toBe("verified");
    expect(f.applicationStatus).toBe("Accepted");
    expect(f.submissionDate.$lte).toBeInstanceOf(Date);
  });

  it("listCareerApplications", async () => {
    await run(listCareerApplications, {
      position: "Frontend Developer",
      status: "Hired",
    });
    const f = seen.filters.careers;
    expect(f.role.test("frontend developer")).toBe(true);
    expect(f.status).toBe("Hired");
  });

  it("bad filter values surface as a 400, not a crash", async () => {
    const err = await run(listApplications, { from: "garbage" });
    expect(err?.statusCode).toBe(400);
  });
});
