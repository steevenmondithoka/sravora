import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  GraduationCap,
  Layers,
  Users,
  CheckSquare,
  Award,
  Mail,
  Loader2,
  AlertCircle,
  Download,
  Eye,
  ExternalLink,
  CheckCircle2,
  X,
  Plus,
  Trash2,
  Pencil,
  Image as ImageIcon,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import { useAuth } from "../context/AuthContext.jsx";
import PortalShell from "../components/layout/PortalShell.jsx";
import GroupedTaskList from "../components/portal/GroupedTaskList.jsx";
import { apiRequest, apiFetchBlob } from "../services/apiClient.js";
import ListFilterBar, {
  ListPager,
  studentListConfig,
  internshipApplicationListConfig,
  careerListConfig,
} from "../components/admin/ListFilterBar.jsx";

// Builds "?a=1&b=2" from a filter object, skipping empty values.
const toQuery = (filters, limit = 20) => {
  const params = new URLSearchParams();
  Object.entries({ ...filters, limit }).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
  });
  const s = params.toString();
  return s ? `?${s}` : "";
};

const POSTER_MAX_BYTES = 5 * 1024 * 1024;
const BROCHURE_MAX_BYTES = 10 * 1024 * 1024;

const validatePosterFile = (file) => {
  if (!/\.(png|jpe?g|webp)$/i.test(file.name)) {
    return "Poster must be a PNG, JPG, JPEG or WEBP image.";
  }
  if (file.size > POSTER_MAX_BYTES) {
    return "Poster image must be 5 MB or smaller.";
  }
  return "";
};

const validateBrochureFile = (file) => {
  if (!/\.pdf$/i.test(file.name)) {
    return "Brochure must be a PDF file.";
  }
  if (file.size > BROCHURE_MAX_BYTES) {
    return "Brochure PDF must be 10 MB or smaller.";
  }
  return "";
};

// Pill-style sub tabs (scrollable on mobile) used to split long admin pages.
function SubTabs({ items, value, onChange }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <div className="inline-flex min-w-full gap-1 rounded-2xl border border-white/10 bg-[#0A0F1C] p-1 sm:min-w-0">
        {items.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition sm:flex-none ${
              value === id
                ? "bg-electric text-white shadow-glow"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            {Icon && <Icon className="h-4 w-4" />}
            <span>{label}</span>
            {count != null && (
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px]">
                {count}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

// Poster picker: shows the existing poster or a preview of the chosen file.
function PosterPicker({
  label = "Programme Poster (PNG, JPG or WEBP, max 5 MB)",
  file,
  existingUrl,
  onPick,
  onClear,
  onRemoveExisting,
}) {
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shown = previewUrl || existingUrl;

  return (
    <div>
      <label className="text-xs text-white/75">{label}</label>
      <div className="mt-1 flex items-start gap-3">
        <div className="flex h-28 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-[#05070C]">
          {shown ? (
            <img
              src={shown}
              alt="Programme poster preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon className="h-6 w-6 text-white/30" />
          )}
        </div>
        <div className="space-y-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/5">
            <ImageIcon className="h-3.5 w-3.5 text-cyan" />
            <span>{shown ? "Change poster" : "Upload poster"}</span>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) onPick(f);
              }}
            />
          </label>
          {file && (
            <button
              type="button"
              onClick={onClear}
              className="block text-xs text-white/60 hover:text-white"
            >
              Discard selected image
            </button>
          )}
          {!file && existingUrl && onRemoveExisting && (
            <button
              type="button"
              onClick={onRemoveExisting}
              className="block text-xs text-red-300 hover:text-red-200"
            >
              Remove current poster
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Brochure PDF picker: optional custom PDF (falls back to auto-generated PDF if empty).
function BrochurePicker({
  file,
  existingName,
  hasExisting,
  onPick,
  onClear,
  onRemoveExisting,
}) {
  return (
    <div>
      <label className="text-xs text-white/75">
        Programme Brochure PDF (optional, max 10 MB — auto-generated if empty)
      </label>
      <div className="mt-1 flex flex-wrap items-center gap-3 rounded-xl border border-white/15 bg-[#05070C] p-3">
        <FileText className="h-5 w-5 shrink-0 text-cyan" />
        <div className="min-w-0 flex-1 text-xs">
          <p className="truncate font-semibold text-white">
            {file
              ? file.name
              : hasExisting
                ? existingName || "Custom brochure PDF uploaded"
                : "Auto-generated SRAVORA PDF brochure"}
          </p>
        </div>
        <label className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/5">
          <span>{file || hasExisting ? "Replace PDF" : "Upload PDF"}</span>
          <input
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) onPick(f);
            }}
          />
        </label>
        {file && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-white/60 hover:text-white"
          >
            Discard
          </button>
        )}
        {!file && hasExisting && onRemoveExisting && (
          <button
            type="button"
            onClick={onRemoveExisting}
            className="text-xs text-red-300 hover:text-red-200"
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

const inputCls =
  "mt-1 w-full rounded-xl border border-white/15 bg-[#05070C] px-3 py-2 text-sm text-white outline-none focus:border-electric";

export default function AdminDashboard() {
  useSeo("Admin Dashboard", "SRAVORA Technologies Operations Portal.");
  const { user } = useAuth();
  const perms = useMemo(() => user?.permissions || [], [user]);
  const hasPerm = useCallback(
    (p) => user?.role === "super_admin" || perms.includes(p),
    [user, perms],
  );

  const tabs = useMemo(() => {
    const list = [{ id: "overview", label: "Overview", icon: LayoutDashboard }];
    if (hasPerm("manage_applications")) {
      list.push({
        id: "applications",
        label: "Internship Applications",
        icon: FileText,
      });
      list.push({
        id: "careers",
        label: "Careers & Openings",
        icon: Briefcase,
      });
    }
    if (hasPerm("manage_students")) {
      list.push({ id: "students", label: "Students", icon: GraduationCap });
    }
    if (hasPerm("manage_internships")) {
      list.push({ id: "internships", label: "Internships", icon: Layers });
    }
    if (hasPerm("manage_employees")) {
      list.push({ id: "employees", label: "Employees", icon: Users });
    }
    if (hasPerm("manage_tasks")) {
      list.push({ id: "tasks", label: "Tasks", icon: CheckSquare });
    }
    if (hasPerm("manage_certificates")) {
      list.push({ id: "certificates", label: "Certificates", icon: Award });
    }
    if (hasPerm("manage_enquiries")) {
      list.push({ id: "enquiries", label: "Enquiries", icon: Mail });
    }
    return list;
  }, [hasPerm]);

  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [overview, setOverview] = useState(null);
  const [applications, setApplications] = useState([]);
  const [appFilters, setAppFilters] = useState({ page: 1 });
  const [careerOpenings, setCareerOpenings] = useState([]);
  const [careerApps, setCareerApps] = useState([]);
  const [careerFilters, setCareerFilters] = useState({ page: 1 });
  const [students, setStudents] = useState([]);
  const [studentFilters, setStudentFilters] = useState({ page: 1 });
  const [listMeta, setListMeta] = useState({});
  const [groupStudentsByCohort, setGroupStudentsByCohort] = useState(true);
  const [internships, setInternships] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [enquiries, setEnquiries] = useState([]);

  // Internship Application View Modal (Resume + Payment Screenshot)
  const [viewApp, setViewApp] = useState(null);
  const [resumePreviewUrl, setResumePreviewUrl] = useState("");
  const [resumePreviewLoading, setResumePreviewLoading] = useState(false);
  const [resumePreviewIsPdf, setResumePreviewIsPdf] = useState(false);
  const [paymentPreviewUrl, setPaymentPreviewUrl] = useState("");
  const [paymentPreviewLoading, setPaymentPreviewLoading] = useState(false);

  // Modals
  const [reviewApp, setReviewApp] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    applicationStatus: "Under Review",
    paymentStatus: "pending",
    adminRemarks: "",
  });

  const [enrollApp, setEnrollApp] = useState(null);
  const [enrollForm, setEnrollForm] = useState({
    internshipProgramme: "",
    assignedMentor: "",
    startDate: "",
    endDate: "",
    initialPassword: "",
  });

  const [newOpening, setNewOpening] = useState({
    title: "",
    type: "Full-time",
    location: "Hyderabad / Remote",
    summary: "",
    responsibilitiesText: "",
    requirementsText: "",
  });
  const [editCareerApp, setEditCareerApp] = useState(null);
  const [careerReviewForm, setCareerReviewForm] = useState({
    status: "Under Review",
    adminRemarks: "",
  });

  const [progressStudent, setProgressStudent] = useState(null);
  const [progressData, setProgressData] = useState(null);
  const [completingStudentId, setCompletingStudentId] = useState("");
  const [progressForm, setProgressForm] = useState({
    overallProgressPercentage: 0,
    completionStatus: "in_progress",
    adminFeedback: "",
    note: "",
  });
  const [milestoneForm, setMilestoneForm] = useState({
    title: "",
    description: "",
    dueDate: "",
  });

  const [newProgramme, setNewProgramme] = useState({
    title: "",
    domain: "",
    description: "",
    duration: "Duration to be announced",
    trainingFormat: "Online",
    assignedMentor: "",
    feeAmount: "",
    feeNote: "Fee details will be shared before enrollment",
    eligibility: "",
    learningObjectivesText: "",
  });

  const [newProgrammePoster, setNewProgrammePoster] = useState(null);
  const [newProgrammeDetailPoster, setNewProgrammeDetailPoster] =
    useState(null);
  const [editProgrammeDetailPoster, setEditProgrammeDetailPoster] =
    useState(null);
  const [removeEditDetailPoster, setRemoveEditDetailPoster] = useState(false);
  const [careersView, setCareersView] = useState("openings");
  const [programmesView, setProgrammesView] = useState("list");
  const [newProgrammeBrochure, setNewProgrammeBrochure] = useState(null);
  const [editProgrammePoster, setEditProgrammePoster] = useState(null);
  const [removeEditPoster, setRemoveEditPoster] = useState(false);
  const [editProgrammeBrochure, setEditProgrammeBrochure] = useState(null);
  const [removeEditBrochure, setRemoveEditBrochure] = useState(false);
  const [savingProgramme, setSavingProgramme] = useState(false);

  // Edit job opening
  const [editOpening, setEditOpening] = useState(null);
  const [editOpeningForm, setEditOpeningForm] = useState({
    title: "",
    type: "Full-time",
    location: "",
    summary: "",
    responsibilitiesText: "",
    requirementsText: "",
  });

  // Edit task (single task or a whole internship-cohort group)
  const [editTaskGroup, setEditTaskGroup] = useState(null);
  const [editTaskForm, setEditTaskForm] = useState({
    title: "",
    description: "",
    priority: "medium",
    dueDate: "",
  });

  // Edit Internship Programme
  const [editProgramme, setEditProgramme] = useState(null);
  const [editProgrammeForm, setEditProgrammeForm] = useState({
    title: "",
    domain: "",
    description: "",
    duration: "",
    trainingFormat: "Online",
    feeAmount: "",
    feeNote: "",
    eligibility: "",
    learningObjectivesText: "",
  });

  const [newEmployee, setNewEmployee] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    designation: "",
    department: "",
  });

  const [taskTargetType, setTaskTargetType] = useState("student"); // "student" | "internship" | "employee"
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    assignedEmployee: "",
    assignedStudent: "",
    assignedInternship: "",
    priority: "medium",
    dueDate: "",
  });

  const [certForm, setCertForm] = useState({
    studentId: "",
    programmeTitle: "",
  });
  const [certPdfFile, setCertPdfFile] = useState(null);
  const [revokeCert, setRevokeCert] = useState(null);
  const [revokeReason, setRevokeReason] = useState("");

  const [editEnquiry, setEditEnquiry] = useState(null);
  const [enquiryForm, setEnquiryForm] = useState({
    status: "in_progress",
    adminRemarks: "",
  });

  const flash = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 5000);
  };

  const loadTabData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (activeTab === "overview") {
        const res = await apiRequest("/admin/dashboard");
        setOverview(res.data);
      } else if (activeTab === "applications") {
        const [appRes, intRes, empRes] = await Promise.all([
          apiRequest(`/applications${toQuery(appFilters)}`),
          hasPerm("manage_internships")
            ? apiRequest("/internships?limit=50")
            : Promise.resolve({ data: { internships: [] } }),
          hasPerm("manage_employees")
            ? apiRequest("/employees?limit=50")
            : Promise.resolve({ data: { employees: [] } }),
        ]);
        setApplications(appRes.data.applications || []);
        setListMeta((m) => ({ ...m, applications: appRes.meta }));
        setInternships(intRes.data.internships || []);
        setEmployees(empRes.data.employees || []);
      } else if (activeTab === "careers") {
        const [openRes, carRes] = await Promise.all([
          apiRequest("/careers/openings"),
          apiRequest(`/careers${toQuery(careerFilters)}`),
        ]);
        setCareerOpenings(openRes.data.openings || []);
        setCareerApps(carRes.data.applications || []);
        setListMeta((m) => ({ ...m, careers: carRes.meta }));
      } else if (activeTab === "students") {
        const res = await apiRequest(`/students${toQuery(studentFilters)}`);
        setStudents(res.data.students || []);
        setListMeta((m) => ({ ...m, students: res.meta }));
      } else if (activeTab === "internships") {
        const [intRes, empRes] = await Promise.all([
          apiRequest("/internships"),
          hasPerm("manage_employees")
            ? apiRequest("/employees?limit=50")
            : Promise.resolve({ data: { employees: [] } }),
        ]);
        setInternships(intRes.data.internships || []);
        setEmployees(empRes.data.employees || []);
      } else if (activeTab === "employees") {
        const res = await apiRequest("/employees");
        setEmployees(res.data.employees || []);
      } else if (activeTab === "tasks") {
        const [tRes, eRes, sRes, iRes] = await Promise.all([
          apiRequest("/tasks?limit=100"),
          hasPerm("manage_employees")
            ? apiRequest("/employees?limit=50")
            : Promise.resolve({ data: { employees: [] } }),
          hasPerm("manage_students")
            ? apiRequest("/students?limit=100")
            : Promise.resolve({ data: { students: [] } }),
          hasPerm("manage_internships")
            ? apiRequest("/internships?limit=100")
            : apiRequest("/internships/public"),
        ]);
        setTasks(tRes.data.tasks || []);
        setEmployees(eRes.data.employees || []);
        setStudents(sRes.data.students || []);
        setInternships(iRes.data.internships || []);
      } else if (activeTab === "certificates") {
        const [cRes, sRes] = await Promise.all([
          apiRequest("/certificates"),
          hasPerm("manage_students")
            ? apiRequest("/students?status=completed&limit=100")
            : Promise.resolve({ data: { students: [] } }),
        ]);
        setCertificates(cRes.data.certificates || []);
        setStudents(sRes.data.students || []);
      } else if (activeTab === "enquiries") {
        const res = await apiRequest("/contact");
        setEnquiries(res.data.enquiries || []);
      }
    } catch (err) {
      setError(err.userMessage || "Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, [activeTab, appFilters, careerFilters, studentFilters, hasPerm]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  // Group students by Internship Programme
  const studentCohorts = useMemo(() => {
    const map = new Map();
    for (const stu of students) {
      const progId = stu.internshipProgramme?._id;
      const key = progId ? String(progId) : `domain:${stu.internshipDomain}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          title:
            stu.internshipProgramme?.title ||
            `${stu.internshipDomain} (General)`,
          domain: stu.internshipProgramme?.domain || stu.internshipDomain,
          mentorName: stu.assignedMentor?.fullName || "Unassigned",
          students: [],
        });
      }
      map.get(key).students.push(stu);
    }
    return Array.from(map.values());
  }, [students]);

  const closeViewAppModal = () => {
    if (resumePreviewUrl) URL.revokeObjectURL(resumePreviewUrl);
    if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    setResumePreviewUrl("");
    setPaymentPreviewUrl("");
    setViewApp(null);
  };

  const handleViewApplication = async (app) => {
    if (resumePreviewUrl) URL.revokeObjectURL(resumePreviewUrl);
    if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    setResumePreviewUrl("");
    setPaymentPreviewUrl("");
    setViewApp(app);

    const name = (
      app.resumeOriginalName ||
      app.resumePublicId ||
      ""
    ).toLowerCase();
    const isPdf = name.endsWith(".pdf");
    setResumePreviewIsPdf(isPdf);

    if (isPdf) {
      setResumePreviewLoading(true);
      apiFetchBlob(`/applications/${app._id}/resume/file?mode=view`)
        .then((blob) => setResumePreviewUrl(URL.createObjectURL(blob)))
        .catch(() => {})
        .finally(() => setResumePreviewLoading(false));
    }

    if (app.paymentScreenshotPublicId) {
      setPaymentPreviewLoading(true);
      apiFetchBlob(`/applications/${app._id}/payment-proof/file?mode=view`)
        .then((blob) => setPaymentPreviewUrl(URL.createObjectURL(blob)))
        .catch(() => {})
        .finally(() => setPaymentPreviewLoading(false));
    }
  };

  const handleDownloadResume = async (app) => {
    try {
      const blob = await apiFetchBlob(
        `/applications/${app._id}/resume/file?mode=download`,
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        app.resumeOriginalName || `${app.applicationRefId}-resume.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      alert(err.userMessage || "Failed to download resume.");
    }
  };

  const handleCareerResume = async (app, mode) => {
    try {
      const blob = await apiFetchBlob(
        `/careers/${app._id}/resume/file?mode=${mode}`,
      );
      const url = URL.createObjectURL(blob);
      if (mode === "view") {
        window.open(url, "_blank", "noopener,noreferrer");
      } else {
        const a = document.createElement("a");
        a.href = url;
        a.download =
          app.resumeOriginalName || `${app.applicationRefId}-resume.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      alert(err.userMessage || "Failed to open resume.");
    }
  };

  const handleDownloadPaymentProof = async (app) => {
    try {
      const blob = await apiFetchBlob(
        `/applications/${app._id}/payment-proof/file?mode=download`,
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        app.paymentScreenshotOriginalName ||
        `${app.applicationRefId}-payment.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      alert(err.userMessage || "Failed to download payment screenshot.");
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest(`/applications/${reviewApp._id}/review`, {
        method: "PATCH",
        body: reviewForm,
      });
      setReviewApp(null);
      flash(
        res.data?.emailDelivery === "sent"
          ? "Application review updated and notification email sent."
          : "Application review updated.",
      );
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to update application.");
    }
  };

  const handleEnrollSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest("/students/enroll", {
        method: "POST",
        body: {
          applicationId: enrollApp._id,
          internshipProgramme: enrollForm.internshipProgramme || null,
          assignedMentor: enrollForm.assignedMentor || null,
          startDate: enrollForm.startDate || null,
          endDate: enrollForm.endDate || null,
          initialPassword: enrollForm.initialPassword,
          enrollmentFeeVerified: Boolean(
            enrollApp.paymentScreenshotPublicId ||
            enrollApp.paymentStatus === "verified",
          ),
        },
      });
      setEnrollApp(null);
      setEnrollForm({
        internshipProgramme: "",
        assignedMentor: "",
        startDate: "",
        endDate: "",
        initialPassword: "",
      });
      flash(
        res.data?.emailDelivery === "sent"
          ? "Student enrolled and login credentials emailed."
          : "Student enrolled and Student Dashboard created.",
      );
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Enrollment failed.");
    }
  };

  const handleCreateOpening = async (e) => {
    e.preventDefault();
    try {
      await apiRequest("/careers/openings", {
        method: "POST",
        body: {
          title: newOpening.title,
          type: newOpening.type,
          location: newOpening.location,
          summary: newOpening.summary,
          responsibilities: newOpening.responsibilitiesText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          requirements: newOpening.requirementsText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          isActive: true,
        },
      });
      setNewOpening({
        title: "",
        type: "Full-time",
        location: "Hyderabad / Remote",
        summary: "",
        responsibilitiesText: "",
        requirementsText: "",
      });
      flash("Full-time job opening published.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to create opening.");
    }
  };

  const openEditOpening = (op) => {
    setEditOpening(op);
    setEditOpeningForm({
      title: op.title || "",
      type: op.type || "Full-time",
      location: op.location || "",
      summary: op.summary || "",
      responsibilitiesText: (op.responsibilities || []).join("\n"),
      requirementsText: (op.requirements || []).join("\n"),
    });
  };

  const handleEditOpeningSubmit = async (e) => {
    e.preventDefault();
    const toLines = (t) =>
      t
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
    try {
      await apiRequest(`/careers/openings/${editOpening._id}`, {
        method: "PATCH",
        body: {
          title: editOpeningForm.title,
          type: editOpeningForm.type,
          location: editOpeningForm.location,
          summary: editOpeningForm.summary,
          responsibilities: toLines(editOpeningForm.responsibilitiesText),
          requirements: toLines(editOpeningForm.requirementsText),
        },
      });
      setEditOpening(null);
      flash("Job opening updated.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to update opening.");
    }
  };

  const handleToggleOpening = async (opening) => {
    try {
      await apiRequest(`/careers/openings/${opening._id}`, {
        method: "PATCH",
        body: { isActive: !opening.isActive },
      });
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to update opening.");
    }
  };

  const handleDeleteOpening = async (openingId) => {
    try {
      await apiRequest(`/careers/openings/${openingId}`, { method: "DELETE" });
      flash("Opening removed.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to delete opening.");
    }
  };

  const handleCareerReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest(`/careers/${editCareerApp._id}`, {
        method: "PATCH",
        body: careerReviewForm,
      });
      setEditCareerApp(null);
      flash(
        res.data?.emailDelivery === "sent"
          ? `Career application updated (${careerReviewForm.status}) and email sent to applicant.`
          : "Career application updated.",
      );
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to update career application.");
    }
  };

  const handleDeleteCareerApplication = async (app) => {
    if (
      !window.confirm(
        `Delete career application ${app.applicationRefId} (${app.applicantName})?`,
      )
    ) {
      return;
    }
    try {
      await apiRequest(`/careers/${app._id}`, { method: "DELETE" });
      flash("Career application deleted.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to delete career application.");
    }
  };

  const openProgressModal = async (student) => {
    setProgressStudent(student);
    try {
      const res = await apiRequest(`/progress/student/${student._id}`);
      setProgressData(res.data);
      setProgressForm({
        overallProgressPercentage:
          res.data.progress?.overallProgressPercentage || 0,
        completionStatus:
          res.data.progress?.completionStatus === "completed"
            ? "pending_review"
            : res.data.progress?.completionStatus || "in_progress",
        adminFeedback: res.data.progress?.adminFeedback || "",
        note: "",
      });
    } catch (err) {
      alert(err.userMessage || "Could not load student progress.");
    }
  };

  const handleSaveProgress = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/progress/student/${progressStudent._id}`, {
        method: "PATCH",
        body: {
          ...progressForm,
          overallProgressPercentage: Number(
            progressForm.overallProgressPercentage,
          ),
        },
      });
      flash("Student progress updated.");
      openProgressModal(progressStudent);
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Could not update progress.");
    }
  };

  const handleAddMilestone = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/progress/student/${progressStudent._id}/milestones`, {
        method: "POST",
        body: {
          title: milestoneForm.title,
          description: milestoneForm.description,
          dueDate: milestoneForm.dueDate || null,
        },
      });
      setMilestoneForm({ title: "", description: "", dueDate: "" });
      openProgressModal(progressStudent);
    } catch (err) {
      alert(err.userMessage || "Could not create milestone.");
    }
  };

  const handleMilestoneStatus = async (milestoneId, status) => {
    try {
      await apiRequest(`/progress/milestones/${milestoneId}`, {
        method: "PATCH",
        body: { status },
      });
      openProgressModal(progressStudent);
    } catch (err) {
      alert(err.userMessage || "Could not update milestone.");
    }
  };

  const handleMarkCourseCompleted = async (studentId, feedbackText = "") => {
    setCompletingStudentId(studentId);
    try {
      const res = await apiRequest(
        `/progress/student/${studentId}/approve-completion`,
        {
          method: "POST",
          body: feedbackText ? { adminFeedback: feedbackText } : {},
        },
      );
      flash(
        res.message ||
          "Course marked completed and official certificate generated automatically.",
      );
      if (
        progressStudent &&
        String(progressStudent._id) === String(studentId)
      ) {
        openProgressModal(progressStudent);
      }
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Could not complete course.");
    } finally {
      setCompletingStudentId("");
    }
  };

  const uploadProgrammePoster = async (programmeId, file) => {
    const fd = new FormData();
    fd.append("poster", file);
    await apiRequest(`/internships/${programmeId}/poster`, {
      method: "POST",
      body: fd,
      isFormData: true,
    });
  };

  const uploadProgrammeDetailPoster = async (programmeId, file) => {
    const fd = new FormData();
    fd.append("poster", file);
    await apiRequest(`/internships/${programmeId}/detail-poster`, {
      method: "POST",
      body: fd,
      isFormData: true,
    });
  };

  const handlePickNewDetailPoster = (file) => {
    const problem = validatePosterFile(file);
    if (problem) return alert(problem);
    setNewProgrammeDetailPoster(file);
  };

  const handlePickEditDetailPoster = (file) => {
    const problem = validatePosterFile(file);
    if (problem) return alert(problem);
    setEditProgrammeDetailPoster(file);
    setRemoveEditDetailPoster(false);
  };

  const uploadProgrammeBrochure = async (programmeId, file) => {
    const fd = new FormData();
    fd.append("brochure", file);
    await apiRequest(`/internships/${programmeId}/brochure`, {
      method: "POST",
      body: fd,
      isFormData: true,
    });
  };

  const handlePickNewPoster = (file) => {
    const problem = validatePosterFile(file);
    if (problem) return alert(problem);
    setNewProgrammePoster(file);
  };

  const handlePickNewBrochure = (file) => {
    const problem = validateBrochureFile(file);
    if (problem) return alert(problem);
    setNewProgrammeBrochure(file);
  };

  const handlePickEditPoster = (file) => {
    const problem = validatePosterFile(file);
    if (problem) return alert(problem);
    setEditProgrammePoster(file);
    setRemoveEditPoster(false);
  };

  const handlePickEditBrochure = (file) => {
    const problem = validateBrochureFile(file);
    if (problem) return alert(problem);
    setEditProgrammeBrochure(file);
    setRemoveEditBrochure(false);
  };

  const parseObjectives = (text) =>
    text
      .split("\n")
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

  const handleCreateProgramme = async (e) => {
    e.preventDefault();
    if (savingProgramme) return;
    setSavingProgramme(true);
    try {
      const created = await apiRequest("/internships", {
        method: "POST",
        body: {
          title: newProgramme.title,
          domain: newProgramme.domain,
          description: newProgramme.description,
          duration: newProgramme.duration,
          trainingFormat: newProgramme.trainingFormat,
          assignedMentor: newProgramme.assignedMentor || null,
          eligibility: newProgramme.eligibility.trim(),
          learningObjectives: parseObjectives(
            newProgramme.learningObjectivesText,
          ),
          programmeFee: {
            amount: newProgramme.feeAmount
              ? Number(newProgramme.feeAmount)
              : null,
            currency: "INR",
            feeNote: newProgramme.feeNote,
          },
        },
      });
      let uploadFailed = false;
      const createdId = created?.data?.internship?._id;
      if (newProgrammePoster && createdId) {
        try {
          await uploadProgrammePoster(createdId, newProgrammePoster);
        } catch (posterErr) {
          uploadFailed = true;
          alert(
            `Programme created, but the poster upload failed: ${
              posterErr.userMessage || "please try again from Edit."
            }`,
          );
        }
      }
      if (newProgrammeBrochure && createdId) {
        try {
          await uploadProgrammeBrochure(createdId, newProgrammeBrochure);
        } catch (brochureErr) {
          uploadFailed = true;
          alert(
            `Programme created, but the brochure upload failed: ${
              brochureErr.userMessage || "please try again from Edit."
            }`,
          );
        }
      }
      if (newProgrammeDetailPoster && createdId) {
        try {
          await uploadProgrammeDetailPoster(
            createdId,
            newProgrammeDetailPoster,
          );
        } catch (dErr) {
          uploadFailed = true;
          alert(
            `Programme created, but the detail poster upload failed: ${
              dErr.userMessage || "please try again from Edit."
            }`,
          );
        }
      }
      setNewProgrammeDetailPoster(null);
      setProgrammesView("list");
      setNewProgrammePoster(null);
      setNewProgrammeBrochure(null);
      setNewProgramme({
        title: "",
        domain: "",
        description: "",
        duration: "Duration to be announced",
        trainingFormat: "Online",
        assignedMentor: "",
        feeAmount: "",
        feeNote: "Fee details will be shared before enrollment",
        eligibility: "",
        learningObjectivesText: "",
      });
      flash(
        uploadFailed
          ? "Internship programme created (file upload pending)."
          : "Internship programme created.",
      );
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to create programme.");
    } finally {
      setSavingProgramme(false);
    }
  };

  const handleToggleProgramme = async (prog) => {
    try {
      await apiRequest(`/internships/${prog._id}`, {
        method: "PATCH",
        body: { isActive: !prog.isActive },
      });
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to update programme.");
    }
  };

  const openEditProgramme = (prog) => {
    setEditProgramme(prog);
    setEditProgrammeDetailPoster(null);
    setRemoveEditDetailPoster(false);
    setEditProgrammePoster(null);
    setRemoveEditPoster(false);
    setEditProgrammeBrochure(null);
    setRemoveEditBrochure(false);
    setEditProgrammeForm({
      title: prog.title || "",
      domain: prog.domain || "",
      description: prog.description || "",
      duration: prog.duration || "",
      trainingFormat: prog.trainingFormat || "Online",
      feeAmount: prog.programmeFee?.amount ?? "",
      feeNote: prog.programmeFee?.feeNote || "",
      eligibility: prog.eligibility || "",
      learningObjectivesText: (prog.learningObjectives || []).join("\n"),
    });
  };

  const handleEditProgrammeSubmit = async (e) => {
    e.preventDefault();
    if (savingProgramme) return;
    setSavingProgramme(true);
    try {
      await apiRequest(`/internships/${editProgramme._id}`, {
        method: "PATCH",
        body: {
          title: editProgrammeForm.title,
          domain: editProgrammeForm.domain,
          description: editProgrammeForm.description,
          duration: editProgrammeForm.duration,
          trainingFormat: editProgrammeForm.trainingFormat,
          eligibility: editProgrammeForm.eligibility.trim(),
          learningObjectives: parseObjectives(
            editProgrammeForm.learningObjectivesText,
          ),
          programmeFee: {
            amount:
              editProgrammeForm.feeAmount !== ""
                ? Number(editProgrammeForm.feeAmount)
                : null,
            currency: editProgramme.programmeFee?.currency || "INR",
            feeNote: editProgrammeForm.feeNote,
          },
        },
      });
      let assetFailed = false;
      try {
        if (editProgrammePoster) {
          await uploadProgrammePoster(editProgramme._id, editProgrammePoster);
        } else if (removeEditPoster && editProgramme.posterUrl) {
          await apiRequest(`/internships/${editProgramme._id}/poster`, {
            method: "DELETE",
          });
        }
      } catch (posterErr) {
        assetFailed = true;
        alert(
          `Details saved, but the poster change failed: ${
            posterErr.userMessage || "please try again."
          }`,
        );
      }
      try {
        if (editProgrammeDetailPoster) {
          await uploadProgrammeDetailPoster(
            editProgramme._id,
            editProgrammeDetailPoster,
          );
        } else if (removeEditDetailPoster && editProgramme.detailPosterUrl) {
          await apiRequest(`/internships/${editProgramme._id}/detail-poster`, {
            method: "DELETE",
          });
        }
      } catch (dErr) {
        assetFailed = true;
        alert(
          `Details saved, but the detail poster change failed: ${
            dErr.userMessage || "please try again."
          }`,
        );
      }
      try {
        if (editProgrammeBrochure) {
          await uploadProgrammeBrochure(
            editProgramme._id,
            editProgrammeBrochure,
          );
        } else if (removeEditBrochure && editProgramme.brochureUrl) {
          await apiRequest(`/internships/${editProgramme._id}/brochure`, {
            method: "DELETE",
          });
        }
      } catch (brochureErr) {
        assetFailed = true;
        alert(
          `Details saved, but the brochure change failed: ${
            brochureErr.userMessage || "please try again."
          }`,
        );
      }
      setEditProgramme(null);
      setEditProgrammeDetailPoster(null);
      setRemoveEditDetailPoster(false);
      setEditProgrammePoster(null);
      setRemoveEditPoster(false);
      setEditProgrammeBrochure(null);
      setRemoveEditBrochure(false);
      flash(
        assetFailed
          ? "Programme details updated (some files unchanged)."
          : "Internship programme updated.",
      );
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to update programme.");
    } finally {
      setSavingProgramme(false);
    }
  };

  const handleDeleteInternship = async (prog) => {
    if (
      !window.confirm(
        `Delete internship programme "${prog.title}"? This cannot be undone.`,
      )
    ) {
      return;
    }
    try {
      await apiRequest(`/internships/${prog._id}`, { method: "DELETE" });
      flash("Internship programme deleted.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to delete internship.");
    }
  };

  const handleAssignProgrammeMentor = async (progId, mentorUserId) => {
    try {
      await apiRequest(`/internships/${progId}`, {
        method: "PATCH",
        body: { assignedMentor: mentorUserId || null },
      });
      flash("Programme mentor updated and synced to enrolled students.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to assign mentor.");
    }
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    try {
      await apiRequest("/employees", {
        method: "POST",
        body: newEmployee,
      });
      setNewEmployee({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        designation: "",
        department: "",
      });
      flash("Employee account created.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to create employee.");
    }
  };

  const handleToggleEmployeeStatus = async (emp) => {
    const nextStatus =
      emp.user?.accountStatus === "active" ? "suspended" : "active";
    try {
      await apiRequest(`/employees/${emp._id}/status`, {
        method: "PATCH",
        body: { accountStatus: nextStatus },
      });
      flash(`Employee account marked ${nextStatus}.`);
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to update status.");
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest("/tasks", {
        method: "POST",
        body: {
          title: newTask.title,
          description: newTask.description,
          assignedEmployee:
            taskTargetType === "employee"
              ? newTask.assignedEmployee || null
              : null,
          assignedStudent:
            taskTargetType === "student"
              ? newTask.assignedStudent || null
              : null,
          assignedInternship:
            taskTargetType === "internship"
              ? newTask.assignedInternship || null
              : null,
          priority: newTask.priority,
          dueDate: newTask.dueDate || null,
        },
      });
      setNewTask({
        title: "",
        description: "",
        assignedEmployee: "",
        assignedStudent: "",
        assignedInternship: "",
        priority: "medium",
        dueDate: "",
      });
      flash(res.message || "Task assigned.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to create task.");
    }
  };

  const handleTaskReview = async (taskId, status) => {
    let reviewComments;
    if (status === "revision_requested") {
      const input = window.prompt("Enter revision comments (optional):", "");
      if (input === null) return;
      reviewComments = input;
    }
    try {
      await apiRequest(`/tasks/${taskId}`, {
        method: "PATCH",
        body: {
          status,
          ...(reviewComments !== undefined ? { reviewComments } : {}),
        },
      });
      flash(status === "completed" ? "Task approved." : "Revision requested.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to update task.");
    }
  };

  const openEditTask = (group) => {
    const first = group.items[0] || {};
    setEditTaskGroup(group);
    setEditTaskForm({
      title: group.title || first.title || "",
      description: group.description ?? first.description ?? "",
      priority: group.priority || first.priority || "medium",
      dueDate: group.dueDate ? String(group.dueDate).slice(0, 10) : "",
    });
  };

  const handleEditTaskSubmit = async (e) => {
    e.preventDefault();
    try {
      const body = {
        title: editTaskForm.title,
        description: editTaskForm.description,
        priority: editTaskForm.priority,
        dueDate: editTaskForm.dueDate || null,
      };
      await Promise.all(
        editTaskGroup.items.map((item) =>
          apiRequest(`/tasks/${item._id}`, { method: "PATCH", body }),
        ),
      );
      const count = editTaskGroup.items.length;
      setEditTaskGroup(null);
      flash(
        count > 1 ? `Task updated for all ${count} students.` : "Task updated.",
      );
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to update task.");
    }
  };

  const handleDeleteTask = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await apiRequest(`/tasks/${task._id}`, { method: "DELETE" });
      flash("Task deleted.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to delete task.");
    }
  };

  const handleDeleteTaskBatch = async (group) => {
    if (
      !window.confirm(
        `Delete "${group.title}" for all ${group.items.length} student(s)?`,
      )
    ) {
      return;
    }
    try {
      if (group.batchId) {
        await apiRequest(`/tasks/batch/${group.batchId}`, { method: "DELETE" });
      } else {
        await Promise.all(
          group.items.map((item) =>
            apiRequest(`/tasks/${item._id}`, { method: "DELETE" }),
          ),
        );
      }
      flash("Cohort task deleted.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to delete cohort task.");
    }
  };

  const handleIssueCertificate = async (e) => {
    e.preventDefault();
    if (!certForm.studentId || !certPdfFile) {
      alert("Select a completed student and upload a PDF certificate.");
      return;
    }
    const fd = new FormData();
    fd.append("studentId", certForm.studentId);
    if (certForm.programmeTitle) {
      fd.append("programmeTitle", certForm.programmeTitle);
    }
    fd.append("certificatePdf", certPdfFile);

    try {
      await apiRequest("/certificates/issue", {
        method: "POST",
        body: fd,
        isFormData: true,
      });
      setCertForm({ studentId: "", programmeTitle: "" });
      setCertPdfFile(null);
      flash("Official certificate issued.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to issue certificate.");
    }
  };

  const handleRevokeSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/certificates/${revokeCert._id}/revoke`, {
        method: "PATCH",
        body: { revocationReason: revokeReason },
      });
      setRevokeCert(null);
      setRevokeReason("");
      flash("Certificate revoked.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to revoke certificate.");
    }
  };

  const handleDownloadCert = async (certId) => {
    try {
      const res = await apiRequest(`/certificates/${certId}/download`);
      if (res.data?.downloadUrl) {
        window.open(res.data.downloadUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      alert(err.userMessage || "Unable to fetch certificate download.");
    }
  };

  const handleUpdateEnquiry = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/contact/${editEnquiry._id}`, {
        method: "PATCH",
        body: enquiryForm,
      });
      setEditEnquiry(null);
      flash("Enquiry updated.");
      loadTabData();
    } catch (err) {
      alert(err.userMessage || "Failed to update enquiry.");
    }
  };

  const renderStudentCard = (stu) => (
    <div
      key={stu._id}
      className="rounded-xl border border-white/10 bg-[#05070C] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-bold text-cyan">
            {stu.studentId} · {stu.internshipStatus}
          </p>
          <h3 className="mt-1 font-bold text-white">{stu.fullName}</h3>
          <p className="text-xs text-white/60">
            {stu.email} · {stu.internshipDomain}
          </p>
          <p className="mt-1 text-xs text-white/50">
            Mentor: {stu.assignedMentor?.fullName || "Unassigned"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openProgressModal(stu)}
            className="rounded-lg bg-electric px-3 py-1.5 text-xs font-semibold text-white"
          >
            Progress &amp; Milestones
          </button>
          {stu.internshipStatus !== "completed" && (
            <button
              type="button"
              disabled={completingStudentId === stu._id}
              onClick={() => handleMarkCourseCompleted(stu._id)}
              className="rounded-lg bg-cyan px-3 py-1.5 text-xs font-bold text-[#05070C] disabled:opacity-60"
            >
              {completingStudentId === stu._id
                ? "Generating…"
                : "Course Completed"}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const isFilterTab = ["applications", "careers", "students"].includes(
    activeTab,
  );

  return (
    <PortalShell
      roleLabel="Admin Portal"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {feedback && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-cyan/40 bg-cyan/10 px-4 py-3 text-sm font-semibold text-cyan">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !isFilterTab ? (
        <div className="flex items-center gap-3 py-16 text-sm text-white/65">
          <Loader2 className="h-5 w-5 animate-spin text-cyan" />
          <span>Loading operations data…</span>
        </div>
      ) : (
        <>
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ["Total Students", overview?.summary?.totalStudents ?? 0],
                  ["Total Employees", overview?.summary?.totalEmployees ?? 0],
                  [
                    "Pending Applications",
                    overview?.summary?.pendingApplications ?? 0,
                  ],
                  [
                    "Certificates Issued",
                    overview?.summary?.certificatesIssued ?? 0,
                  ],
                  ["Open Enquiries", overview?.summary?.openEnquiries ?? 0],
                  ["Pending Tasks", overview?.summary?.pendingTasks ?? 0],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-white/45">
                      {label}
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-white">
                      {val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-6">
                <h2 className="text-sm font-bold uppercase tracking-wider text-cyan">
                  Assigned Permissions
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(user?.role === "super_admin"
                    ? ["all_super_admin_privileges"]
                    : overview?.permissions || []
                  ).map((p) => (
                    <span
                      key={p}
                      className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-white/85"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "applications" && (
            <div className="space-y-5">
              <ListFilterBar
                config={internshipApplicationListConfig}
                values={appFilters}
                onChange={setAppFilters}
                meta={listMeta.applications}
                loading={loading}
              />

              <div
                className={`space-y-3 transition-opacity ${loading ? "opacity-50" : ""}`}
              >
                {applications.map((app) => (
                  <div
                    key={app._id}
                    className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-mono text-xs font-bold text-cyan">
                          {app.applicationRefId} · {app.applicationStatus} ·
                          Payment: {app.paymentStatus}
                        </p>
                        <h3 className="mt-1 text-base font-bold text-white">
                          {app.applicantName} ({app.preferredDomain})
                        </h3>
                        <p className="mt-1 text-xs text-white/60">
                          {app.email} · {app.phone} · {app.college} (
                          {app.degree}, {app.academicYear})
                        </p>
                        {app.paymentTransactionId && (
                          <p className="mt-1 font-mono text-xs text-cyan/90">
                            UTR / Txn ID: {app.paymentTransactionId}
                          </p>
                        )}
                        {app.referredBy && (
                          <p className="mt-1 text-xs text-cyan/90">
                            Referred by: {app.referredBy}
                          </p>
                        )}
                        {app.skills && (
                          <p className="mt-2 text-xs text-white/75">
                            <strong>Skills:</strong> {app.skills}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-white/65">
                          {app.motivation}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleViewApplication(app)}
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan/40 bg-cyan/10 px-3 py-1.5 text-xs font-semibold text-cyan hover:bg-cyan/20"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View Details &amp; Proofs</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadResume(app)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/5"
                        >
                          <Download className="h-3.5 w-3.5 text-cyan" />
                          <span>Resume</span>
                        </button>
                        {app.paymentScreenshotPublicId && (
                          <button
                            type="button"
                            onClick={() => handleDownloadPaymentProof(app)}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/5"
                          >
                            <Download className="h-3.5 w-3.5 text-cyan" />
                            <span>Payment</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setReviewApp(app);
                            setReviewForm({
                              applicationStatus: app.applicationStatus,
                              paymentStatus: app.paymentStatus || "pending",
                              adminRemarks: app.adminRemarks || "",
                            });
                          }}
                          className="rounded-lg bg-electric px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Review
                        </button>
                        {app.applicationStatus === "Accepted" &&
                          !app.enrolledStudent &&
                          hasPerm("manage_students") && (
                            <button
                              type="button"
                              onClick={() => {
                                setEnrollApp(app);
                                setEnrollForm((f) => ({
                                  ...f,
                                  internshipProgramme:
                                    app.internshipProgramme?._id ||
                                    app.internshipProgramme ||
                                    "",
                                  assignedMentor: "",
                                }));
                              }}
                              className="rounded-lg bg-cyan px-3 py-1.5 text-xs font-bold text-[#05070C]"
                            >
                              Enroll Student
                            </button>
                          )}
                        {app.enrolledStudent && (
                          <span className="rounded-lg border border-cyan/30 bg-cyan/10 px-2.5 py-1.5 text-xs font-semibold text-cyan">
                            Enrolled ({app.enrolledStudent.studentId})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {applications.length === 0 && !loading && (
                  <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/55">
                    No internship applications match these filters.
                  </p>
                )}
              </div>

              <ListPager
                meta={listMeta.applications}
                values={appFilters}
                onChange={setAppFilters}
              />
            </div>
          )}

          {activeTab === "careers" && (
            <div className="space-y-6">
              <SubTabs
                value={careersView}
                onChange={setCareersView}
                items={[
                  { id: "openings", label: "Job Openings", icon: Briefcase },
                  { id: "add", label: "Add Opening", icon: Plus },
                  {
                    id: "applicants",
                    label: "Applicants",
                    icon: Users,
                  },
                ]}
              />
              <div className="space-y-8">
                {careersView === "add" && (
                  <form
                    onSubmit={handleCreateOpening}
                    className="mx-auto max-w-3xl space-y-3.5 rounded-2xl border border-white/10 bg-[#0A0F1C] p-4 sm:p-6"
                  >
                    <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                      <Plus className="h-4 w-4 text-cyan" />
                      <span>Add Full-Time Job Opening</span>
                    </h2>
                    <input
                      required
                      placeholder="Job title (e.g., Frontend Developer)"
                      value={newOpening.title}
                      onChange={(e) =>
                        setNewOpening((p) => ({ ...p, title: e.target.value }))
                      }
                      className={inputCls}
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <select
                        value={newOpening.type}
                        onChange={(e) =>
                          setNewOpening((p) => ({ ...p, type: e.target.value }))
                        }
                        className={inputCls}
                      >
                        <option value="Full-time">Full-time</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Contract">Contract</option>
                      </select>
                      <input
                        required
                        placeholder="Location"
                        value={newOpening.location}
                        onChange={(e) =>
                          setNewOpening((p) => ({
                            ...p,
                            location: e.target.value,
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                    <textarea
                      required
                      rows={2}
                      placeholder="Role summary"
                      value={newOpening.summary}
                      onChange={(e) =>
                        setNewOpening((p) => ({
                          ...p,
                          summary: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                    <textarea
                      rows={3}
                      placeholder="Responsibilities (one per line)"
                      value={newOpening.responsibilitiesText}
                      onChange={(e) =>
                        setNewOpening((p) => ({
                          ...p,
                          responsibilitiesText: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                    <textarea
                      rows={3}
                      placeholder="Requirements (one per line)"
                      value={newOpening.requirementsText}
                      onChange={(e) =>
                        setNewOpening((p) => ({
                          ...p,
                          requirementsText: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white"
                    >
                      Publish Opening
                    </button>
                  </form>
                )}

                {careersView === "openings" && (
                  <div className="space-y-3">
                    <h2 className="text-lg font-bold text-white">
                      Published Job Openings
                    </h2>
                    {careerOpenings.map((op) => (
                      <div
                        key={op._id}
                        className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold uppercase text-cyan">
                              {op.type} · {op.location}
                            </p>
                            <h3 className="mt-1 font-bold text-white">
                              {op.title}
                            </h3>
                            <p className="mt-1 text-xs text-white/60">
                              {op.summary}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditOpening(op)}
                              className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
                              title="Edit job opening"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleOpening(op)}
                              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                                op.isActive
                                  ? "bg-cyan/15 text-cyan"
                                  : "bg-white/10 text-white/60"
                              }`}
                            >
                              {op.isActive ? "Active" : "Paused"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteOpening(op._id)}
                              className="rounded-lg bg-red-500/15 p-1.5 text-red-200 hover:bg-red-500/25"
                              title="Delete opening"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                    {careerOpenings.length === 0 && (
                      <p className="text-sm text-white/55">
                        No full-time openings added yet.
                      </p>
                    )}
                  </div>
                )}

                {careersView === "applicants" && (
                  <div className="space-y-4">
                    <h2 className="text-lg font-bold text-white">
                      Full-Time Career Applications
                    </h2>

                    <ListFilterBar
                      config={careerListConfig}
                      values={careerFilters}
                      onChange={setCareerFilters}
                      meta={listMeta.careers}
                      loading={loading}
                    />

                    <div
                      className={`space-y-3 transition-opacity ${loading ? "opacity-50" : ""}`}
                    >
                      {careerApps.map((app) => (
                        <div
                          key={app._id}
                          className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <p className="font-mono text-xs font-bold text-cyan">
                                {app.applicationRefId} · {app.status}
                              </p>
                              <h3 className="mt-1 text-base font-bold text-white">
                                {app.applicantName} ({app.role})
                              </h3>
                              <p className="mt-1 text-xs text-white/60">
                                {app.email} {app.phone ? `· ${app.phone}` : ""}
                              </p>
                              {app.skills && (
                                <p className="mt-2 text-xs text-white/75">
                                  <strong>Skills:</strong> {app.skills}
                                </p>
                              )}
                              <p className="mt-2 whitespace-pre-line text-sm text-white/75">
                                {app.message}
                              </p>
                              {app.resumePublicId && (
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCareerResume(app, "view")
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-cyan/40 bg-cyan/10 px-2.5 py-1 text-xs font-semibold text-cyan hover:bg-cyan/20"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    <span>View Resume</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCareerResume(app, "download")
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-electric px-2.5 py-1 text-xs font-semibold text-white"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Download Resume</span>
                                  </button>
                                </div>
                              )}
                              {app.portfolioLink && (
                                <a
                                  href={app.portfolioLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-cyan hover:underline"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  <span>Resume / Portfolio Link</span>
                                </a>
                              )}
                              {app.adminRemarks && (
                                <p className="mt-2 text-xs text-cyan">
                                  Remarks: {app.adminRemarks}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditCareerApp(app);
                                  setCareerReviewForm({
                                    status: app.status,
                                    adminRemarks: app.adminRemarks || "",
                                  });
                                }}
                                className="rounded-lg bg-electric px-3 py-1.5 text-xs font-semibold text-white"
                              >
                                Review
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteCareerApplication(app)
                                }
                                className="rounded-lg bg-red-500/15 p-1.5 text-red-200 hover:bg-red-500/25"
                                title="Delete career application"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                      {careerApps.length === 0 && !loading && (
                        <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/55">
                          No career applications match these filters.
                        </p>
                      )}
                    </div>

                    <ListPager
                      meta={listMeta.careers}
                      values={careerFilters}
                      onChange={setCareerFilters}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "students" && (
            <div className="space-y-5">
              <ListFilterBar
                config={studentListConfig}
                values={studentFilters}
                onChange={setStudentFilters}
                meta={listMeta.students}
                loading={loading}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-white">
                  Student records
                </h2>

                <div className="flex rounded-xl border border-white/15 bg-[#0A0F1C] p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setGroupStudentsByCohort(true)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      groupStudentsByCohort
                        ? "bg-electric text-white"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    Grouped by Internship
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupStudentsByCohort(false)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      !groupStudentsByCohort
                        ? "bg-electric text-white"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    All List
                  </button>
                </div>
              </div>

              {students.length === 0 ? (
                !loading && (
                  <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/55">
                    No students match these filters.
                  </p>
                )
              ) : groupStudentsByCohort ? (
                <div className="space-y-6">
                  {studentCohorts.map((cohort) => (
                    <div
                      key={cohort.key}
                      className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                        <div>
                          <h3 className="text-base font-bold text-white">
                            {cohort.title}
                          </h3>
                          <p className="text-xs text-white/55">
                            Domain: {cohort.domain} · Programme Mentor:{" "}
                            <span className="font-semibold text-cyan">
                              {cohort.mentorName}
                            </span>
                          </p>
                        </div>
                        <span className="rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1 text-xs font-bold text-cyan">
                          {cohort.students.length} Student
                          {cohort.students.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        {cohort.students.map(renderStudentCard)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {students.map(renderStudentCard)}
                </div>
              )}

              <ListPager
                meta={listMeta.students}
                values={studentFilters}
                onChange={setStudentFilters}
              />
            </div>
          )}

          {activeTab === "internships" && (
            <div className="space-y-6">
              <SubTabs
                value={programmesView}
                onChange={setProgrammesView}
                items={[
                  {
                    id: "list",
                    label: "All Programmes",
                    icon: Layers,
                    count: internships.length,
                  },
                  { id: "add", label: "Add Programme", icon: Plus },
                ]}
              />
              {programmesView === "add" && (
                <form
                  onSubmit={handleCreateProgramme}
                  className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-white/10 bg-[#0A0F1C] p-4 sm:p-6"
                >
                  <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                    <Plus className="h-4 w-4 text-cyan" />
                    <span>Add Internship Programme</span>
                  </h2>
                  <div>
                    <label className="text-xs text-white/75">Title</label>
                    <input
                      required
                      value={newProgramme.title}
                      onChange={(e) =>
                        setNewProgramme((p) => ({
                          ...p,
                          title: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-white/75">Domain</label>
                      <input
                        required
                        value={newProgramme.domain}
                        onChange={(e) =>
                          setNewProgramme((p) => ({
                            ...p,
                            domain: e.target.value,
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-white/75">Duration</label>
                      <input
                        value={newProgramme.duration}
                        onChange={(e) =>
                          setNewProgramme((p) => ({
                            ...p,
                            duration: e.target.value,
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-white/75">Format</label>
                      <select
                        value={newProgramme.trainingFormat}
                        onChange={(e) =>
                          setNewProgramme((p) => ({
                            ...p,
                            trainingFormat: e.target.value,
                          }))
                        }
                        className={inputCls}
                      >
                        <option value="Online">Online</option>
                        <option value="Offline">Offline</option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="To be announced">To be announced</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-white/75">
                        Fee Amount (INR)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newProgramme.feeAmount}
                        onChange={(e) =>
                          setNewProgramme((p) => ({
                            ...p,
                            feeAmount: e.target.value,
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-white/75">
                      Fee Note / Offer Message
                    </label>
                    <input
                      value={newProgramme.feeNote}
                      onChange={(e) =>
                        setNewProgramme((p) => ({
                          ...p,
                          feeNote: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/75">
                      Assign Programme Mentor (Auto-assigned to enrolled
                      students)
                    </label>
                    <select
                      value={newProgramme.assignedMentor}
                      onChange={(e) =>
                        setNewProgramme((p) => ({
                          ...p,
                          assignedMentor: e.target.value,
                        }))
                      }
                      className={inputCls}
                    >
                      <option value="">No mentor assigned yet</option>
                      {employees.map((emp) => (
                        <option key={emp._id} value={emp.user?._id || ""}>
                          {emp.fullName} ({emp.designation})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-white/75">Description</label>
                    <textarea
                      required
                      rows={3}
                      value={newProgramme.description}
                      onChange={(e) =>
                        setNewProgramme((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/75">
                      Eligibility (optional)
                    </label>
                    <input
                      placeholder="e.g., B.Tech / BCA / MCA students & freshers"
                      value={newProgramme.eligibility}
                      onChange={(e) =>
                        setNewProgramme((p) => ({
                          ...p,
                          eligibility: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/75">
                      Learning Objectives / Syllabus Highlights (one per line)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Build REST APIs with Node.js & Express&#10;Deploy production React apps&#10;Work with MongoDB schemas"
                      value={newProgramme.learningObjectivesText}
                      onChange={(e) =>
                        setNewProgramme((p) => ({
                          ...p,
                          learningObjectivesText: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <PosterPicker
                      label="Card Poster (outside / listing) – PNG, JPG, WEBP, max 5 MB"
                      file={newProgrammePoster}
                      existingUrl=""
                      onPick={handlePickNewPoster}
                      onClear={() => setNewProgrammePoster(null)}
                    />
                    <PosterPicker
                      label="Detailed Overview Poster (details page) – max 5 MB"
                      file={newProgrammeDetailPoster}
                      existingUrl=""
                      onPick={handlePickNewDetailPoster}
                      onClear={() => setNewProgrammeDetailPoster(null)}
                    />
                  </div>
                  <BrochurePicker
                    file={newProgrammeBrochure}
                    hasExisting={false}
                    existingName=""
                    onPick={handlePickNewBrochure}
                    onClear={() => setNewProgrammeBrochure(null)}
                  />
                  <button
                    type="submit"
                    disabled={savingProgramme}
                    className="rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {savingProgramme ? "Saving…" : "Create Programme"}
                  </button>
                </form>
              )}

              {programmesView === "list" && (
                <div className="grid gap-4 xl:grid-cols-2">
                  {internships.map((prog) => (
                    <div
                      key={prog._id}
                      className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex shrink-0 gap-1.5">
                          {prog.posterUrl && (
                            <img
                              src={prog.posterUrl}
                              alt={`${prog.title} card poster`}
                              className="h-20 w-14 rounded-lg border border-white/10 object-cover"
                            />
                          )}
                          {prog.detailPosterUrl && (
                            <img
                              src={prog.detailPosterUrl}
                              alt={`${prog.title} detail poster`}
                              className="h-20 w-14 rounded-lg border border-cyan/30 object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold uppercase text-cyan">
                            {prog.domain} · {prog.trainingFormat} ·{" "}
                            {prog.enrolledCount ?? 0} Enrolled
                          </p>
                          <h3 className="mt-1 font-bold text-white">
                            {prog.title}
                          </h3>
                          <p className="mt-1 text-xs text-white/60">
                            {prog.duration} ·{" "}
                            {prog.programmeFee?.amount != null
                              ? `${prog.programmeFee.currency} ${prog.programmeFee.amount}`
                              : prog.programmeFee?.feeNote}
                          </p>
                          <p className="mt-1 text-[11px] text-white/45">
                            Brochure:{" "}
                            {prog.brochureUrl
                              ? prog.brochureOriginalName ||
                                "Custom PDF uploaded"
                              : "Auto-generated PDF"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProgramme(prog)}
                            className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
                            title="Edit internship programme"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleProgramme(prog)}
                            className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                              prog.isActive
                                ? "bg-cyan/15 text-cyan"
                                : "bg-white/10 text-white/60"
                            }`}
                          >
                            {prog.isActive ? "Active" : "Inactive"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteInternship(prog)}
                            className="rounded-lg bg-red-500/15 p-1.5 text-red-200 hover:bg-red-500/25"
                            title="Delete internship programme"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-white/10 pt-3">
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                          Programme Mentor
                        </label>
                        <select
                          value={prog.assignedMentor?._id || ""}
                          onChange={(e) =>
                            handleAssignProgrammeMentor(
                              prog._id,
                              e.target.value,
                            )
                          }
                          className="mt-1 w-full rounded-xl border border-white/15 bg-[#05070C] px-3 py-1.5 text-xs text-white"
                        >
                          <option value="">Unassigned</option>
                          {employees.map((emp) => (
                            <option key={emp._id} value={emp.user?._id || ""}>
                              {emp.fullName} ({emp.designation})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                  {internships.length === 0 && (
                    <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/55">
                      No programmes yet. Use “Add Programme” to create one.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === "employees" && (
            <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
              <form
                onSubmit={handleCreateEmployee}
                className="space-y-3.5 rounded-2xl border border-white/10 bg-[#0A0F1C] p-6"
              >
                <h2 className="text-lg font-bold text-white">
                  Create Employee
                </h2>
                <input
                  required
                  placeholder="Full name"
                  value={newEmployee.fullName}
                  onChange={(e) =>
                    setNewEmployee((p) => ({ ...p, fullName: e.target.value }))
                  }
                  className={inputCls}
                />
                <input
                  required
                  type="email"
                  placeholder="Email"
                  value={newEmployee.email}
                  onChange={(e) =>
                    setNewEmployee((p) => ({ ...p, email: e.target.value }))
                  }
                  className={inputCls}
                />
                <input
                  placeholder="Phone"
                  value={newEmployee.phone}
                  onChange={(e) =>
                    setNewEmployee((p) => ({ ...p, phone: e.target.value }))
                  }
                  className={inputCls}
                />
                <input
                  required
                  type="password"
                  placeholder="Initial password (8+ chars, Aa1)"
                  value={newEmployee.password}
                  onChange={(e) =>
                    setNewEmployee((p) => ({ ...p, password: e.target.value }))
                  }
                  className={inputCls}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Designation"
                    value={newEmployee.designation}
                    onChange={(e) =>
                      setNewEmployee((p) => ({
                        ...p,
                        designation: e.target.value,
                      }))
                    }
                    className={inputCls}
                  />
                  <input
                    required
                    placeholder="Department"
                    value={newEmployee.department}
                    onChange={(e) =>
                      setNewEmployee((p) => ({
                        ...p,
                        department: e.target.value,
                      }))
                    }
                    className={inputCls}
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Create Employee
                </button>
              </form>

              <div className="space-y-3">
                {employees.map((emp) => (
                  <div
                    key={emp._id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-cyan">
                        {emp.employeeId} · {emp.department}
                      </p>
                      <h3 className="mt-1 font-bold text-white">
                        {emp.fullName}
                      </h3>
                      <p className="text-xs text-white/60">
                        {emp.designation} · {emp.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleEmployeeStatus(emp)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        emp.user?.accountStatus === "active"
                          ? "bg-red-500/15 text-red-200"
                          : "bg-cyan/15 text-cyan"
                      }`}
                    >
                      {emp.user?.accountStatus === "active"
                        ? "Suspend"
                        : "Activate"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "tasks" && (
            <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
              <form
                onSubmit={handleCreateTask}
                className="h-fit space-y-3.5 rounded-2xl border border-white/10 bg-[#0A0F1C] p-6"
              >
                <h2 className="text-lg font-bold text-white">Assign Task</h2>

                <div>
                  <label className="text-xs font-semibold text-white/75">
                    Assign To
                  </label>
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl border border-white/15 bg-[#05070C] p-1 text-xs font-semibold">
                    {[
                      ["student", "Single Student"],
                      ["internship", "Full Internship"],
                      ["employee", "Employee"],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setTaskTargetType(val)}
                        className={`rounded-lg px-2 py-2 transition ${
                          taskTargetType === val
                            ? "bg-electric text-white"
                            : "text-white/60 hover:text-white"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  required
                  placeholder="Task title"
                  value={newTask.title}
                  onChange={(e) =>
                    setNewTask((p) => ({ ...p, title: e.target.value }))
                  }
                  className={inputCls}
                />
                <textarea
                  rows={3}
                  placeholder="Description"
                  value={newTask.description}
                  onChange={(e) =>
                    setNewTask((p) => ({ ...p, description: e.target.value }))
                  }
                  className={inputCls}
                />

                {taskTargetType === "student" && (
                  <div>
                    <label className="text-xs text-white/70">
                      Select Particular Student
                    </label>
                    <select
                      required
                      value={newTask.assignedStudent}
                      onChange={(e) =>
                        setNewTask((p) => ({
                          ...p,
                          assignedStudent: e.target.value,
                        }))
                      }
                      className={inputCls}
                    >
                      <option value="">Choose a student…</option>
                      {students.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.fullName} ({s.studentId}) — {s.internshipDomain}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {taskTargetType === "internship" && (
                  <div>
                    <label className="text-xs text-white/70">
                      Select Internship Programme (All Students)
                    </label>
                    <select
                      required
                      value={newTask.assignedInternship}
                      onChange={(e) =>
                        setNewTask((p) => ({
                          ...p,
                          assignedInternship: e.target.value,
                        }))
                      }
                      className={inputCls}
                    >
                      <option value="">Choose an internship…</option>
                      {internships.map((prog) => (
                        <option key={prog._id} value={prog._id}>
                          {prog.title} ({prog.domain})
                          {prog.enrolledCount != null
                            ? ` — ${prog.enrolledCount} enrolled`
                            : ""}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] text-cyan/80">
                      Creates an individual task &amp; notification for every
                      enrolled student in this internship.
                    </p>
                  </div>
                )}

                {taskTargetType === "employee" && (
                  <div>
                    <label className="text-xs text-white/70">
                      Select Employee
                    </label>
                    <select
                      required
                      value={newTask.assignedEmployee}
                      onChange={(e) =>
                        setNewTask((p) => ({
                          ...p,
                          assignedEmployee: e.target.value,
                        }))
                      }
                      className={inputCls}
                    >
                      <option value="">Choose an employee…</option>
                      {employees.map((e) => (
                        <option key={e._id} value={e.user?._id || ""}>
                          {e.fullName} ({e.employeeId})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={newTask.priority}
                    onChange={(e) =>
                      setNewTask((p) => ({ ...p, priority: e.target.value }))
                    }
                    className={inputCls}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                  <input
                    type="date"
                    value={newTask.dueDate}
                    onChange={(e) =>
                      setNewTask((p) => ({ ...p, dueDate: e.target.value }))
                    }
                    className={inputCls}
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white"
                >
                  {taskTargetType === "internship"
                    ? "Assign to All Students in Internship"
                    : "Create Task"}
                </button>
              </form>

              <div className="space-y-3">
                <h2 className="text-lg font-bold text-white">All Tasks</h2>
                <GroupedTaskList
                  tasks={tasks}
                  onApprove={(id) => handleTaskReview(id, "completed")}
                  onRevise={(id) => handleTaskReview(id, "revision_requested")}
                  onDeleteItem={handleDeleteTask}
                  onDeleteGroup={handleDeleteTaskBatch}
                  onEditGroup={openEditTask}
                  emptyMessage="No tasks created yet."
                />
              </div>
            </div>
          )}

          {activeTab === "certificates" && (
            <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
              <form
                onSubmit={handleIssueCertificate}
                className="space-y-4 rounded-2xl border border-white/10 bg-[#0A0F1C] p-6"
              >
                <h2 className="text-lg font-bold text-white">
                  Issue Custom Certificate (Optional Override)
                </h2>
                <p className="text-xs text-white/55">
                  Certificates are automatically generated when you click
                  &ldquo;Course Completed&rdquo;.
                </p>
                <div>
                  <label className="text-xs text-white/75">
                    Completed Student
                  </label>
                  <select
                    required
                    value={certForm.studentId}
                    onChange={(e) =>
                      setCertForm((p) => ({ ...p, studentId: e.target.value }))
                    }
                    className={inputCls}
                  >
                    <option value="">Select completed student…</option>
                    {students.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.fullName} ({s.studentId}) — {s.internshipDomain}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-white/75">
                    Programme Title (optional)
                  </label>
                  <input
                    value={certForm.programmeTitle}
                    onChange={(e) =>
                      setCertForm((p) => ({
                        ...p,
                        programmeTitle: e.target.value,
                      }))
                    }
                    placeholder="Defaults to enrolled programme"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-xs text-white/75">
                    Official Certificate PDF (max 5 MB)
                  </label>
                  <input
                    required
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) =>
                      setCertPdfFile(e.target.files?.[0] || null)
                    }
                    className="mt-1.5 block w-full text-xs text-white/80"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Issue Certificate &amp; Generate QR
                </button>
              </form>

              <div className="space-y-3">
                {certificates.map((cert) => (
                  <div
                    key={cert._id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-cyan">
                        {cert.certificateId} · {cert.certificateStatus}
                      </p>
                      <h3 className="mt-1 font-bold text-white">
                        {cert.studentNameAtIssuance}
                      </h3>
                      <p className="text-xs text-white/60">
                        {cert.internshipDomain} ·{" "}
                        {new Date(cert.issueDate).toLocaleDateString()}
                      </p>
                      {cert.revocationReason && (
                        <p className="mt-1 text-xs text-red-300">
                          Revoked: {cert.revocationReason}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadCert(cert._id)}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white"
                      >
                        PDF
                      </button>
                      {cert.certificateStatus === "Issued" && (
                        <button
                          type="button"
                          onClick={() => setRevokeCert(cert)}
                          className="rounded-lg bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "enquiries" && (
            <div className="space-y-3">
              {enquiries.map((enq) => (
                <div
                  key={enq._id}
                  className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-mono text-xs font-bold text-cyan">
                        {enq.enquiryRefId} · {enq.status}
                      </p>
                      <h3 className="mt-1 font-bold text-white">
                        {enq.name} ({enq.service})
                      </h3>
                      <p className="text-xs text-white/60">
                        {enq.email} {enq.phone ? `· ${enq.phone}` : ""}
                      </p>
                      <p className="mt-2 text-sm text-white/75">
                        {enq.message}
                      </p>
                      {enq.adminRemarks && (
                        <p className="mt-2 text-xs text-cyan">
                          Remarks: {enq.adminRemarks}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditEnquiry(enq);
                        setEnquiryForm({
                          status: enq.status,
                          adminRemarks: enq.adminRemarks || "",
                        });
                      }}
                      className="rounded-lg bg-electric px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Update
                    </button>
                  </div>
                </div>
              ))}
              {enquiries.length === 0 && (
                <p className="text-sm text-white/55">
                  No contact enquiries yet.
                </p>
              )}
            </div>
          )}
        </>
      )}

      {/* View Application, Resume & Payment Screenshot Modal */}
      {viewApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={closeViewAppModal}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="relative z-10 flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0A0F1C] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-xs font-bold text-cyan">
                  {viewApp.applicationRefId} · {viewApp.applicationStatus} ·
                  Payment: {viewApp.paymentStatus}
                </p>
                <h3 className="mt-1 text-lg font-bold text-white">
                  {viewApp.applicantName} — {viewApp.preferredDomain}
                </h3>
                <p className="mt-1 text-xs text-white/60">
                  {viewApp.email} · {viewApp.phone} · {viewApp.college} (
                  {viewApp.degree}, {viewApp.academicYear})
                </p>
              </div>
              <button
                type="button"
                onClick={closeViewAppModal}
                className="rounded-lg p-1.5 text-white/60 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-5 overflow-y-auto pr-1 lg:grid-cols-2">
              <div className="space-y-4">
                <div className="space-y-3 rounded-xl border border-white/10 bg-[#05070C] p-4 text-xs text-white/80">
                  {viewApp.skills && (
                    <div>
                      <p className="font-bold uppercase tracking-wider text-white/45">
                        Skills
                      </p>
                      <p className="mt-1">{viewApp.skills}</p>
                    </div>
                  )}
                  <div>
                    <p className="font-bold uppercase tracking-wider text-white/45">
                      Motivation
                    </p>
                    <p className="mt-1 whitespace-pre-line">
                      {viewApp.motivation}
                    </p>
                  </div>
                  {viewApp.paymentTransactionId && (
                    <div>
                      <p className="font-bold uppercase tracking-wider text-cyan">
                        Transaction / UTR ID
                      </p>
                      <p className="mt-1 font-mono font-bold text-white">
                        {viewApp.paymentTransactionId}
                      </p>
                    </div>
                  )}
                  {viewApp.referredBy && (
                    <div>
                      <p className="font-bold uppercase tracking-wider text-cyan">
                        Referred By
                      </p>
                      <p className="mt-1 font-bold text-white">
                        {viewApp.referredBy}
                      </p>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-white/10 bg-[#05070C] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-cyan">
                      Payment Screenshot
                    </p>
                    {viewApp.paymentScreenshotPublicId && (
                      <div className="flex items-center gap-2">
                        {paymentPreviewUrl && (
                          <a
                            href={paymentPreviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Open</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDownloadPaymentProof(viewApp)}
                          className="inline-flex items-center gap-1 rounded bg-white/10 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <Download className="h-3 w-3" />
                          <span>Download</span>
                        </button>
                      </div>
                    )}
                  </div>
                  {paymentPreviewLoading ? (
                    <div className="flex h-48 items-center justify-center gap-2 text-xs text-white/60">
                      <Loader2 className="h-4 w-4 animate-spin text-cyan" />
                      <span>Loading payment proof…</span>
                    </div>
                  ) : paymentPreviewUrl ? (
                    <img
                      src={paymentPreviewUrl}
                      alt="Uploaded payment screenshot"
                      className="mx-auto max-h-72 rounded-lg border border-white/10 object-contain"
                    />
                  ) : (
                    <p className="py-6 text-center text-xs text-white/50">
                      No payment screenshot uploaded.
                    </p>
                  )}
                </div>
              </div>

              {viewApp.resumePublicId && (
                <div className="flex flex-col rounded-xl border border-white/10 bg-[#05070C] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-cyan">
                      Applicant Resume
                    </p>
                    <div className="flex items-center gap-2">
                      {resumePreviewUrl && (
                        <a
                          href={resumePreviewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-cyan hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Open Tab</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownloadResume(viewApp)}
                        className="inline-flex items-center gap-1 rounded bg-electric px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        <Download className="h-3 w-3" />
                        <span>Download</span>
                      </button>
                    </div>
                  </div>

                  {resumePreviewLoading ? (
                    <div className="flex h-[420px] items-center justify-center gap-2 text-xs text-white/60">
                      <Loader2 className="h-4 w-4 animate-spin text-cyan" />
                      <span>Loading resume preview…</span>
                    </div>
                  ) : resumePreviewIsPdf && resumePreviewUrl ? (
                    <iframe
                      title="Applicant Resume Preview"
                      src={resumePreviewUrl}
                      className="h-[440px] w-full rounded-lg border-0"
                    />
                  ) : (
                    <div className="flex h-[420px] flex-col items-center justify-center p-6 text-center text-xs text-white/65">
                      <p>
                        Inline preview is available for PDF files. File:{" "}
                        <strong className="text-white">
                          {viewApp.resumeOriginalName || "Resume"}
                        </strong>
                      </p>
                      <button
                        type="button"
                        onClick={() => handleDownloadResume(viewApp)}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-electric px-4 py-2 font-semibold text-white"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download Resume</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Review Internship Application Modal */}
      {reviewApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setReviewApp(null)}
            className="fixed inset-0 bg-black/80"
          />
          <form
            onSubmit={handleReviewSubmit}
            className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-white/15 bg-[#0A0F1C] p-6"
          >
            <h3 className="text-lg font-bold text-white">
              Review: {reviewApp.applicantName}
            </h3>
            <div>
              <label className="text-xs text-white/70">
                Application Status
              </label>
              <select
                value={reviewForm.applicationStatus}
                onChange={(e) =>
                  setReviewForm((p) => ({
                    ...p,
                    applicationStatus: e.target.value,
                  }))
                }
                className={inputCls}
              >
                {[
                  "Pending",
                  "Under Review",
                  "Shortlisted",
                  "Accepted",
                  "Rejected",
                ].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-white/70">Payment Status</label>
              <select
                value={reviewForm.paymentStatus}
                onChange={(e) =>
                  setReviewForm((p) => ({
                    ...p,
                    paymentStatus: e.target.value,
                  }))
                }
                className={inputCls}
              >
                <option value="pending">Pending Verification</option>
                <option value="verified">Verified</option>
                <option value="refunded">Refunded</option>
                <option value="not_initiated">Not Initiated</option>
              </select>
            </div>
            <textarea
              rows={3}
              placeholder="Admin remarks..."
              value={reviewForm.adminRemarks}
              onChange={(e) =>
                setReviewForm((p) => ({ ...p, adminRemarks: e.target.value }))
              }
              className={inputCls}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewApp(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-electric px-4 py-2 text-xs font-semibold text-white"
              >
                Save Review
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Review Career Application Modal */}
      {editCareerApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setEditCareerApp(null)}
            className="fixed inset-0 bg-black/80"
          />
          <form
            onSubmit={handleCareerReviewSubmit}
            className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-white/15 bg-[#0A0F1C] p-6"
          >
            <h3 className="text-lg font-bold text-white">
              Career Application: {editCareerApp.applicantName}
            </h3>
            <select
              value={careerReviewForm.status}
              onChange={(e) =>
                setCareerReviewForm((p) => ({ ...p, status: e.target.value }))
              }
              className={inputCls}
            >
              {[
                "Pending",
                "Under Review",
                "Shortlisted",
                "Hired",
                "Rejected",
              ].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              placeholder="Hiring remarks..."
              value={careerReviewForm.adminRemarks}
              onChange={(e) =>
                setCareerReviewForm((p) => ({
                  ...p,
                  adminRemarks: e.target.value,
                }))
              }
              className={inputCls}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditCareerApp(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-electric px-4 py-2 text-xs font-semibold text-white"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Enroll Student Modal */}
      {enrollApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setEnrollApp(null)}
            className="fixed inset-0 bg-black/80"
          />
          <form
            onSubmit={handleEnrollSubmit}
            className="relative z-10 w-full max-w-md space-y-3 rounded-2xl border border-white/15 bg-[#0A0F1C] p-6"
          >
            <h3 className="text-lg font-bold text-white">
              Enroll Student: {enrollApp.applicantName}
            </h3>
            <div>
              <label className="text-xs text-white/75">
                Internship Programme
              </label>
              <select
                value={enrollForm.internshipProgramme}
                onChange={(e) =>
                  setEnrollForm((p) => ({
                    ...p,
                    internshipProgramme: e.target.value,
                  }))
                }
                className={inputCls}
              >
                <option value="">Select Internship Programme</option>
                {internships.map((i) => (
                  <option key={i._id} value={i._id}>
                    {i.title}
                    {i.assignedMentor?.fullName
                      ? ` (Mentor: ${i.assignedMentor.fullName})`
                      : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-white/75">
                Mentor (defaults to Programme Mentor)
              </label>
              <select
                value={enrollForm.assignedMentor}
                onChange={(e) =>
                  setEnrollForm((p) => ({
                    ...p,
                    assignedMentor: e.target.value,
                  }))
                }
                className={inputCls}
              >
                <option value="">Use Programme Mentor (Auto)</option>
                {employees.map((e) => (
                  <option key={e._id} value={e.user?._id || ""}>
                    {e.fullName} ({e.designation})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="date"
                value={enrollForm.startDate}
                onChange={(e) =>
                  setEnrollForm((p) => ({ ...p, startDate: e.target.value }))
                }
                className={inputCls}
              />
              <input
                type="date"
                value={enrollForm.endDate}
                onChange={(e) =>
                  setEnrollForm((p) => ({ ...p, endDate: e.target.value }))
                }
                className={inputCls}
              />
            </div>
            <input
              required
              type="password"
              placeholder="Initial student password (8+ chars, Aa1)"
              value={enrollForm.initialPassword}
              onChange={(e) =>
                setEnrollForm((p) => ({
                  ...p,
                  initialPassword: e.target.value,
                }))
              }
              className={inputCls}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEnrollApp(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-cyan px-4 py-2 text-xs font-bold text-[#05070C]"
              >
                Confirm &amp; Create Student Dashboard
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Job Opening Modal */}
      {editOpening && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setEditOpening(null)}
            className="fixed inset-0 bg-black/80"
          />
          <form
            onSubmit={handleEditOpeningSubmit}
            className="relative z-10 max-h-[90dvh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl border border-white/15 bg-[#0A0F1C] p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Edit Job Opening</h3>
              <button
                type="button"
                onClick={() => setEditOpening(null)}
                className="text-white/60 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="text-xs text-white/75">Job title</label>
              <input
                required
                value={editOpeningForm.title}
                onChange={(e) =>
                  setEditOpeningForm((p) => ({ ...p, title: e.target.value }))
                }
                className={inputCls}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs text-white/75">Type</label>
                <select
                  value={editOpeningForm.type}
                  onChange={(e) =>
                    setEditOpeningForm((p) => ({ ...p, type: e.target.value }))
                  }
                  className={inputCls}
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-white/75">Location</label>
                <input
                  required
                  value={editOpeningForm.location}
                  onChange={(e) =>
                    setEditOpeningForm((p) => ({
                      ...p,
                      location: e.target.value,
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-white/75">Role summary</label>
              <textarea
                required
                rows={3}
                value={editOpeningForm.summary}
                onChange={(e) =>
                  setEditOpeningForm((p) => ({ ...p, summary: e.target.value }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs text-white/75">
                Responsibilities (one per line)
              </label>
              <textarea
                rows={4}
                value={editOpeningForm.responsibilitiesText}
                onChange={(e) =>
                  setEditOpeningForm((p) => ({
                    ...p,
                    responsibilitiesText: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs text-white/75">
                Requirements (one per line)
              </label>
              <textarea
                rows={4}
                value={editOpeningForm.requirementsText}
                onChange={(e) =>
                  setEditOpeningForm((p) => ({
                    ...p,
                    requirementsText: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditOpening(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-electric px-4 py-2 text-xs font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Task Modal */}
      {editTaskGroup && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            onClick={() => setEditTaskGroup(null)}
            className="fixed inset-0 bg-black/80"
          />
          <form
            onSubmit={handleEditTaskSubmit}
            className="relative z-10 max-h-[90dvh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl border border-white/15 bg-[#0A0F1C] p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Edit Task</h3>
              <button
                type="button"
                onClick={() => setEditTaskGroup(null)}
                className="text-white/60 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {editTaskGroup.items.length > 1 && (
              <p className="rounded-lg border border-cyan/25 bg-cyan/10 p-2.5 text-[11px] text-cyan">
                This changes the task for all {editTaskGroup.items.length}{" "}
                students in the cohort. Submissions and review status are kept.
              </p>
            )}
            <div>
              <label className="text-xs text-white/75">Task title</label>
              <input
                required
                value={editTaskForm.title}
                onChange={(e) =>
                  setEditTaskForm((p) => ({ ...p, title: e.target.value }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs text-white/75">Description</label>
              <textarea
                rows={4}
                value={editTaskForm.description}
                onChange={(e) =>
                  setEditTaskForm((p) => ({
                    ...p,
                    description: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs text-white/75">Priority</label>
                <select
                  value={editTaskForm.priority}
                  onChange={(e) =>
                    setEditTaskForm((p) => ({ ...p, priority: e.target.value }))
                  }
                  className={inputCls}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-white/75">Due date</label>
                <input
                  type="date"
                  value={editTaskForm.dueDate}
                  onChange={(e) =>
                    setEditTaskForm((p) => ({ ...p, dueDate: e.target.value }))
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditTaskGroup(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-electric px-4 py-2 text-xs font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Internship Programme Modal */}
      {editProgramme && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setEditProgramme(null)}
            className="fixed inset-0 bg-black/80"
          />
          <form
            onSubmit={handleEditProgrammeSubmit}
            className="relative z-10 max-h-[90dvh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl border border-white/15 bg-[#0A0F1C] p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Edit Programme</h3>
              <button
                type="button"
                onClick={() => setEditProgramme(null)}
                className="text-white/60 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="text-xs text-white/75">Title</label>
              <input
                required
                value={editProgrammeForm.title}
                onChange={(e) =>
                  setEditProgrammeForm((p) => ({
                    ...p,
                    title: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs text-white/75">Domain</label>
                <input
                  required
                  value={editProgrammeForm.domain}
                  onChange={(e) =>
                    setEditProgrammeForm((p) => ({
                      ...p,
                      domain: e.target.value,
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs text-white/75">Duration</label>
                <input
                  value={editProgrammeForm.duration}
                  onChange={(e) =>
                    setEditProgrammeForm((p) => ({
                      ...p,
                      duration: e.target.value,
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs text-white/75">Format</label>
                <select
                  value={editProgrammeForm.trainingFormat}
                  onChange={(e) =>
                    setEditProgrammeForm((p) => ({
                      ...p,
                      trainingFormat: e.target.value,
                    }))
                  }
                  className={inputCls}
                >
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="To be announced">To be announced</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-white/75">
                  Fee Amount (INR)
                </label>
                <input
                  type="number"
                  min="0"
                  value={editProgrammeForm.feeAmount}
                  onChange={(e) =>
                    setEditProgrammeForm((p) => ({
                      ...p,
                      feeAmount: e.target.value,
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-white/75">Fee Note</label>
              <input
                value={editProgrammeForm.feeNote}
                onChange={(e) =>
                  setEditProgrammeForm((p) => ({
                    ...p,
                    feeNote: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>

            <div>
              <label className="text-xs text-white/75">
                Eligibility (optional)
              </label>
              <input
                value={editProgrammeForm.eligibility}
                onChange={(e) =>
                  setEditProgrammeForm((p) => ({
                    ...p,
                    eligibility: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>

            <div>
              <label className="text-xs text-white/75">
                Learning Objectives / Syllabus Highlights (one per line)
              </label>
              <textarea
                rows={3}
                value={editProgrammeForm.learningObjectivesText}
                onChange={(e) =>
                  setEditProgrammeForm((p) => ({
                    ...p,
                    learningObjectivesText: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <PosterPicker
                label="Card Poster (outside / listing)"
                file={editProgrammePoster}
                existingUrl={
                  removeEditPoster ? "" : editProgramme.posterUrl || ""
                }
                onPick={handlePickEditPoster}
                onClear={() => setEditProgrammePoster(null)}
                onRemoveExisting={() => setRemoveEditPoster(true)}
              />
              <PosterPicker
                label="Detailed Overview Poster (details page)"
                file={editProgrammeDetailPoster}
                existingUrl={
                  removeEditDetailPoster
                    ? ""
                    : editProgramme.detailPosterUrl || ""
                }
                onPick={handlePickEditDetailPoster}
                onClear={() => setEditProgrammeDetailPoster(null)}
                onRemoveExisting={() => setRemoveEditDetailPoster(true)}
              />
            </div>

            <BrochurePicker
              file={editProgrammeBrochure}
              hasExisting={
                !removeEditBrochure && Boolean(editProgramme.brochureUrl)
              }
              existingName={editProgramme.brochureOriginalName}
              onPick={handlePickEditBrochure}
              onClear={() => setEditProgrammeBrochure(null)}
              onRemoveExisting={() => setRemoveEditBrochure(true)}
            />

            <div>
              <label className="text-xs text-white/75">Description</label>
              <textarea
                required
                rows={4}
                value={editProgrammeForm.description}
                onChange={(e) =>
                  setEditProgrammeForm((p) => ({
                    ...p,
                    description: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditProgramme(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProgramme}
                className="rounded-lg bg-electric px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {savingProgramme ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Student Progress & Milestones Modal */}
      {progressStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setProgressStudent(null)}
            className="fixed inset-0 bg-black/80"
          />
          <div className="relative z-10 max-h-[90dvh] w-full max-w-2xl space-y-6 overflow-y-auto rounded-2xl border border-white/15 bg-[#0A0F1C] p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {progressStudent.fullName} ({progressStudent.studentId})
                </h3>
                <p className="text-xs text-cyan">
                  Status: {progressData?.progress?.completionStatus || "—"} ·{" "}
                  {progressData?.progress?.overallProgressPercentage ?? 0}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProgressStudent(null)}
                className="text-white/60 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProgress} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs text-white/75">Progress %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={progressForm.overallProgressPercentage}
                    onChange={(e) =>
                      setProgressForm((p) => ({
                        ...p,
                        overallProgressPercentage: e.target.value,
                      }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-xs text-white/75">Stage</label>
                  <select
                    value={progressForm.completionStatus}
                    onChange={(e) =>
                      setProgressForm((p) => ({
                        ...p,
                        completionStatus: e.target.value,
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="pending_review">Pending Review</option>
                  </select>
                </div>
              </div>
              <textarea
                rows={2}
                placeholder="Admin / Mentor feedback..."
                value={progressForm.adminFeedback}
                onChange={(e) =>
                  setProgressForm((p) => ({
                    ...p,
                    adminFeedback: e.target.value,
                  }))
                }
                className={inputCls}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-electric px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Progress
                </button>
                {progressData?.progress?.completionStatus !== "completed" && (
                  <button
                    type="button"
                    disabled={completingStudentId === progressStudent._id}
                    onClick={() =>
                      handleMarkCourseCompleted(
                        progressStudent._id,
                        progressForm.adminFeedback,
                      )
                    }
                    className="rounded-lg bg-cyan px-4 py-2 text-xs font-bold text-[#05070C] disabled:opacity-60"
                  >
                    {completingStudentId === progressStudent._id
                      ? "Completing & Generating…"
                      : "Course Completed & Generate Certificate"}
                  </button>
                )}
              </div>
            </form>

            <div className="border-t border-white/10 pt-4">
              <h4 className="text-sm font-bold text-white">Milestones</h4>
              <form
                onSubmit={handleAddMilestone}
                className="mt-3 flex flex-wrap gap-2"
              >
                <input
                  required
                  placeholder="Milestone title"
                  value={milestoneForm.title}
                  onChange={(e) =>
                    setMilestoneForm((p) => ({ ...p, title: e.target.value }))
                  }
                  className="flex-1 rounded-xl border border-white/15 bg-[#05070C] px-3 py-2 text-xs text-white"
                />
                <input
                  type="date"
                  value={milestoneForm.dueDate}
                  onChange={(e) =>
                    setMilestoneForm((p) => ({ ...p, dueDate: e.target.value }))
                  }
                  className="rounded-xl border border-white/15 bg-[#05070C] px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Add Milestone
                </button>
              </form>

              <ul className="mt-4 space-y-2">
                {(progressData?.milestones || []).map((m) => (
                  <li
                    key={m._id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#05070C] px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-white">{m.title}</span>
                    <select
                      value={m.status}
                      onChange={(e) =>
                        handleMilestoneStatus(m._id, e.target.value)
                      }
                      className="rounded-lg border border-white/15 bg-[#0A0F1C] px-2 py-1 text-xs text-cyan"
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="submitted">Submitted</option>
                      <option value="completed">Completed</option>
                      <option value="needs_revision">Needs Revision</option>
                    </select>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Revoke Certificate Modal */}
      {revokeCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setRevokeCert(null)}
            className="fixed inset-0 bg-black/80"
          />
          <form
            onSubmit={handleRevokeSubmit}
            className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-white/15 bg-[#0A0F1C] p-6"
          >
            <h3 className="text-lg font-bold text-white">
              Revoke {revokeCert.certificateId}
            </h3>
            <textarea
              required
              minLength={10}
              rows={3}
              placeholder="Mandatory reason for revocation (min 10 chars)..."
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              className={inputCls}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokeCert(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Confirm Revocation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Update Enquiry Modal */}
      {editEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setEditEnquiry(null)}
            className="fixed inset-0 bg-black/80"
          />
          <form
            onSubmit={handleUpdateEnquiry}
            className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-white/15 bg-[#0A0F1C] p-6"
          >
            <h3 className="text-lg font-bold text-white">
              Enquiry {editEnquiry.enquiryRefId}
            </h3>
            <select
              value={enquiryForm.status}
              onChange={(e) =>
                setEnquiryForm((p) => ({ ...p, status: e.target.value }))
              }
              className={inputCls}
            >
              <option value="new">New</option>
              <option value="in_progress">In Progress</option>
              <option value="replied">Replied</option>
              <option value="closed">Closed</option>
            </select>
            <textarea
              rows={3}
              placeholder="Internal remarks..."
              value={enquiryForm.adminRemarks}
              onChange={(e) =>
                setEnquiryForm((p) => ({ ...p, adminRemarks: e.target.value }))
              }
              className={inputCls}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditEnquiry(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-electric px-4 py-2 text-xs font-semibold text-white"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
