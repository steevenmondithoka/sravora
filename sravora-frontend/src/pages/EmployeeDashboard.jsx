import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard,
  GraduationCap,
  CheckSquare,
  ClipboardList,
  FolderKanban,
  User,
  Award,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Layers,
  X,
  Clock,
  Search,
  ArrowRight,
  Mail,
  Phone,
  Briefcase,
  Building2,
  CalendarDays,
  ExternalLink,
  RotateCcw,
  ListChecks,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PortalShell from "../components/layout/PortalShell.jsx";
import { PortalHero, StatCard } from "../components/ui/PortalUI.jsx";
import GroupedTaskList from "../components/portal/GroupedTaskList.jsx";
import { apiRequest } from "../services/apiClient.js";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  {
    id: "students",
    label: "Assigned Internships & Students",
    icon: GraduationCap,
  },
  { id: "studentTasks", label: "Student Tasks", icon: ClipboardList },
  { id: "tasks", label: "My Tasks", icon: CheckSquare },
  { id: "projects", label: "Assigned Projects", icon: FolderKanban },
  { id: "profile", label: "My Profile", icon: User },
];

const TODO_STATUSES = [
  "pending",
  "in_progress",
  "revision_requested",
  "needs_revision",
];

const STATUS_STYLE = {
  completed: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  submitted: "border-cyan/30 bg-cyan/10 text-cyan",
  in_progress: "border-electric/40 bg-electric/15 text-[#9fb0ff]",
  pending: "border-white/15 bg-white/[0.05] text-white/60",
  revision_requested: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  active: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  on_hold: "border-amber-400/30 bg-amber-400/10 text-amber-300",
};

const PRIORITY_DOT = {
  urgent: "bg-rose-400",
  high: "bg-amber-400",
  medium: "bg-electric",
  low: "bg-white/40",
};

const statusLabel = (s = "") => s.replace(/_/g, " ");

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const dueInfo = (t) => {
  if (!t?.dueDate) return null;
  const days = Math.ceil((new Date(t.dueDate) - Date.now()) / 86400000);
  const overdue = days < 0 && t.status !== "completed";
  return {
    overdue,
    text: overdue
      ? `Overdue · ${fmtDate(t.dueDate)}`
      : days === 0
        ? "Due today"
        : `Due ${fmtDate(t.dueDate)}`,
  };
};

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
        STATUS_STYLE[status] || STATUS_STYLE.pending
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

export default function EmployeeDashboard() {
  useSeo("Employee Dashboard", "SRAVORA Technologies Employee Portal.");
  const [activeTab, setActiveTab] = useState("overview");

  // Per-tab data states
  const [overviewData, setOverviewData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [studentTasks, setStudentTasks] = useState([]);
  const [assignedStudents, setAssignedStudents] = useState([]);
  const [studentGroups, setStudentGroups] = useState([]);

  // Loading & feedback states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState(null);
  const loadedTabsRef = useRef(new Set());
  const studentsLoadedRef = useRef(false);
  const requestIdRef = useRef(0);

  // Filters
  const [studentSearch, setStudentSearch] = useState("");
  const [studentStatusFilter, setStudentStatusFilter] = useState("all");
  const [studentTaskFilter, setStudentTaskFilter] = useState("all");
  const [myTaskFilter, setMyTaskFilter] = useState("all");

  // Profile form
  const [phone, setPhone] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);

  // Mentor assigning tasks to students
  const [taskTargetType, setTaskTargetType] = useState("student");
  const [newStudentTask, setNewStudentTask] = useState({
    title: "",
    description: "",
    assignedStudent: "",
    assignedInternship: "",
    priority: "medium",
    dueDate: "",
  });
  const [creatingStudentTask, setCreatingStudentTask] = useState(false);

  // Modals
  const [taskModal, setTaskModal] = useState(null);
  const [taskStatus, setTaskStatus] = useState("submitted");
  const [taskSummary, setTaskSummary] = useState("");
  const [taskUrl, setTaskUrl] = useState("");
  const [taskSaving, setTaskSaving] = useState(false);

  const [revisionModal, setRevisionModal] = useState(null);
  const [revisionSaving, setRevisionSaving] = useState(false);

  const [confirmCompleteStudent, setConfirmCompleteStudent] = useState(null);
  const [completingStudentId, setCompletingStudentId] = useState("");

  const [progressStudent, setProgressStudent] = useState(null);
  const [progressData, setProgressData] = useState(null);
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressSaving, setProgressSaving] = useState(false);
  const [progressForm, setProgressForm] = useState({
    overallProgressPercentage: 0,
    completionStatus: "in_progress",
    adminFeedback: "",
  });
  const [milestoneForm, setMilestoneForm] = useState({
    title: "",
    description: "",
    dueDate: "",
  });

  const notify = useCallback((msg, ok = true) => {
    setBanner({ ok, msg });
    setTimeout(() => {
      setBanner((prev) => (prev?.msg === msg ? null : prev));
    }, 5000);
  }, []);

  // Fetches only the API(s) required for the currently active tab
  const loadTabData = useCallback(
    async (tab = activeTab, { silent = false } = {}) => {
      const reqId = ++requestIdRef.current;
      if (!silent) setLoading(true);
      setError("");

      try {
        if (tab === "overview") {
          const res = await apiRequest("/employees/me/dashboard");
          if (reqId !== requestIdRef.current) return;
          setOverviewData(res.data || null);
          if (res.data?.profile) {
            setProfile(res.data.profile);
            setPhone(res.data.profile.phone || "");
            setProjects(res.data.profile.assignedProjects || []);
          }
        } else if (tab === "students") {
          const res = await apiRequest("/employees/me/students");
          if (reqId !== requestIdRef.current) return;
          setAssignedStudents(res.data?.students || []);
          setStudentGroups(res.data?.groups || []);
          studentsLoadedRef.current = true;
        } else if (tab === "studentTasks") {
          const [mentorTasksRes, studentsRes] = await Promise.all([
            apiRequest("/tasks/mentor?limit=100"),
            studentsLoadedRef.current
              ? Promise.resolve(null)
              : apiRequest("/employees/me/students"),
          ]);
          if (reqId !== requestIdRef.current) return;
          setStudentTasks(mentorTasksRes.data?.tasks || []);
          if (studentsRes) {
            setAssignedStudents(studentsRes.data?.students || []);
            setStudentGroups(studentsRes.data?.groups || []);
            studentsLoadedRef.current = true;
          }
        } else if (tab === "tasks") {
          const res = await apiRequest("/tasks/my");
          if (reqId !== requestIdRef.current) return;
          setTasks(res.data?.tasks || []);
        } else if (tab === "projects") {
          const res = await apiRequest("/employees/me/projects");
          if (reqId !== requestIdRef.current) return;
          setProjects(res.data?.projects || []);
        } else if (tab === "profile") {
          const res = await apiRequest("/employees/me/profile");
          if (reqId !== requestIdRef.current) return;
          const emp = res.data?.employee || null;
          setProfile(emp);
          setPhone(emp?.phone || "");
        }

        loadedTabsRef.current.add(tab);
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        setError(err.userMessage || "Failed to load data.");
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [activeTab],
  );

  useEffect(() => {
    const alreadyLoaded = loadedTabsRef.current.has(activeTab);
    loadTabData(activeTab, { silent: alreadyLoaded });
  }, [activeTab, loadTabData]);

  // Targeted refresh helpers after mutations
  const refreshMentorTasks = async () => {
    const res = await apiRequest("/tasks/mentor?limit=100");
    setStudentTasks(res.data?.tasks || []);
  };

  const refreshStudents = async () => {
    const res = await apiRequest("/employees/me/students");
    setAssignedStudents(res.data?.students || []);
    setStudentGroups(res.data?.groups || []);
    studentsLoadedRef.current = true;
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const res = await apiRequest("/employees/me/profile", {
        method: "PATCH",
        body: { phone },
      });
      if (res.data?.employee) {
        setProfile(res.data.employee);
        setPhone(res.data.employee.phone || "");
      }
      notify("Contact phone updated.");
    } catch (err) {
      notify(err.userMessage || "Update failed.", false);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleCreateStudentTask = async (e) => {
    e.preventDefault();
    setCreatingStudentTask(true);
    try {
      const res = await apiRequest("/tasks", {
        method: "POST",
        body: {
          title: newStudentTask.title,
          description: newStudentTask.description,
          assignedStudent:
            taskTargetType === "student"
              ? newStudentTask.assignedStudent || null
              : null,
          assignedInternship:
            taskTargetType === "internship"
              ? newStudentTask.assignedInternship || null
              : null,
          priority: newStudentTask.priority,
          dueDate: newStudentTask.dueDate || null,
        },
      });
      setNewStudentTask({
        title: "",
        description: "",
        assignedStudent: "",
        assignedInternship: "",
        priority: "medium",
        dueDate: "",
      });
      notify(res.message || "Task assigned to student(s).");
      await refreshMentorTasks();
    } catch (err) {
      notify(err.userMessage || "Failed to assign task.", false);
    } finally {
      setCreatingStudentTask(false);
    }
  };

  const handleApproveStudentTask = async (taskId) => {
    try {
      await apiRequest(`/tasks/${taskId}`, {
        method: "PATCH",
        body: { status: "completed" },
      });
      notify("Student task approved.");
      await refreshMentorTasks();
    } catch (err) {
      notify(err.userMessage || "Failed to approve student task.", false);
    }
  };

  const handleRevisionSubmit = async (e) => {
    e.preventDefault();
    if (!revisionModal) return;
    setRevisionSaving(true);
    try {
      await apiRequest(`/tasks/${revisionModal.taskId}`, {
        method: "PATCH",
        body: {
          status: "revision_requested",
          reviewComments: revisionModal.comments.trim(),
        },
      });
      setRevisionModal(null);
      notify("Revision requested from student.");
      await refreshMentorTasks();
    } catch (err) {
      notify(err.userMessage || "Failed to request revision.", false);
    } finally {
      setRevisionSaving(false);
    }
  };

  const handleDeleteStudentTask = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await apiRequest(`/tasks/${task._id}`, { method: "DELETE" });
      notify("Task deleted.");
      await refreshMentorTasks();
    } catch (err) {
      notify(err.userMessage || "Failed to delete task.", false);
    }
  };

  const handleDeleteStudentTaskBatch = async (group) => {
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
      notify("Cohort task deleted.");
      await refreshMentorTasks();
    } catch (err) {
      notify(err.userMessage || "Failed to delete cohort task.", false);
    }
  };

  const openTaskModal = (t) => {
    setTaskModal(t);
    setTaskStatus(t.status === "pending" ? "in_progress" : "submitted");
    setTaskSummary(t.submissionDetails?.summary || "");
    setTaskUrl(t.submissionDetails?.submissionUrl || "");
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    if (!taskModal) return;
    setTaskSaving(true);
    try {
      await apiRequest(`/tasks/${taskModal._id}/submit`, {
        method: "PATCH",
        body: {
          status: taskStatus,
          summary: taskSummary,
          submissionUrl: taskUrl,
        },
      });
      setTaskModal(null);
      setTaskSummary("");
      setTaskUrl("");
      notify("Task status updated.");
      await loadTabData(activeTab, { silent: true });
    } catch (err) {
      notify(err.userMessage || "Could not update task.", false);
    } finally {
      setTaskSaving(false);
    }
  };

  const openStudentProgressModal = async (student) => {
    setProgressStudent(student);
    setProgressData(null);
    setMilestoneForm({ title: "", description: "", dueDate: "" });
    setProgressLoading(true);
    try {
      const res = await apiRequest(`/progress/student/${student._id}`);
      setProgressData(res.data);
      setProgressForm({
        overallProgressPercentage:
          res.data.progress?.overallProgressPercentage ?? 0,
        completionStatus:
          res.data.progress?.completionStatus === "completed"
            ? "pending_review"
            : res.data.progress?.completionStatus || "in_progress",
        adminFeedback: res.data.progress?.adminFeedback || "",
      });
    } catch (err) {
      setProgressStudent(null);
      notify(err.userMessage || "Could not load student progress.", false);
    } finally {
      setProgressLoading(false);
    }
  };

  const handleSaveStudentProgress = async (e) => {
    e.preventDefault();
    if (!progressStudent) return;
    setProgressSaving(true);
    try {
      await apiRequest(`/progress/student/${progressStudent._id}`, {
        method: "PATCH",
        body: {
          overallProgressPercentage: Number(
            progressForm.overallProgressPercentage,
          ),
          completionStatus: progressForm.completionStatus,
          adminFeedback: progressForm.adminFeedback,
        },
      });
      notify("Student progress updated.");
      await Promise.all([
        openStudentProgressModal(progressStudent),
        refreshStudents(),
      ]);
    } catch (err) {
      notify(err.userMessage || "Could not update progress.", false);
    } finally {
      setProgressSaving(false);
    }
  };

  const handleAddMilestone = async (e) => {
    e.preventDefault();
    if (!progressStudent) return;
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
      await openStudentProgressModal(progressStudent);
    } catch (err) {
      notify(err.userMessage || "Could not create milestone.", false);
    }
  };

  const handleMilestoneStatus = async (milestoneId, status) => {
    try {
      await apiRequest(`/progress/milestones/${milestoneId}`, {
        method: "PATCH",
        body: { status },
      });
      await openStudentProgressModal(progressStudent);
    } catch (err) {
      notify(err.userMessage || "Could not update milestone.", false);
    }
  };

  const handleCourseCompleted = async (studentId, feedbackText = "") => {
    setCompletingStudentId(studentId);
    try {
      const res = await apiRequest(
        `/progress/student/${studentId}/approve-completion`,
        {
          method: "POST",
          body: feedbackText ? { adminFeedback: feedbackText } : {},
        },
      );
      setConfirmCompleteStudent(null);
      notify(
        res.message ||
          "Course marked completed and official certificate generated automatically.",
      );
      await refreshStudents();
      if (
        progressStudent &&
        String(progressStudent._id) === String(studentId)
      ) {
        await openStudentProgressModal(progressStudent);
      }
    } catch (err) {
      notify(err.userMessage || "Could not mark course completed.", false);
    } finally {
      setCompletingStudentId("");
    }
  };

  const handleDownloadCertificate = async (certId) => {
    try {
      const res = await apiRequest(`/certificates/${certId}/download`);
      if (res.data?.downloadUrl) {
        window.open(res.data.downloadUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      notify(err.userMessage || "Unable to download certificate.", false);
    }
  };

  const overviewTaskSummary = overviewData?.taskSummary ?? {};
  const recentTasks = overviewData?.recentTasks ?? [];
  const overviewOpenTasks =
    (overviewTaskSummary.pending ?? 0) +
    (overviewTaskSummary.inProgress ?? 0);

  const mentorCohorts = useMemo(
    () => studentGroups.filter((g) => g.programmeId),
    [studentGroups],
  );

  const myTaskCounts = useMemo(
    () => ({
      all: tasks.length,
      todo: tasks.filter((t) => TODO_STATUSES.includes(t.status)).length,
      submitted: tasks.filter((t) => t.status === "submitted").length,
      completed: tasks.filter((t) => t.status === "completed").length,
    }),
    [tasks],
  );

  const filteredMyTasks = useMemo(() => {
    if (myTaskFilter === "all") return tasks;
    if (myTaskFilter === "todo")
      return tasks.filter((t) => TODO_STATUSES.includes(t.status));
    return tasks.filter((t) => t.status === myTaskFilter);
  }, [tasks, myTaskFilter]);

  const studentTaskCounts = useMemo(
    () => ({
      all: studentTasks.length,
      submitted: studentTasks.filter((t) => t.status === "submitted").length,
      todo: studentTasks.filter((t) => TODO_STATUSES.includes(t.status)).length,
      completed: studentTasks.filter((t) => t.status === "completed").length,
    }),
    [studentTasks],
  );

  const filteredStudentTasks = useMemo(() => {
    if (studentTaskFilter === "all") return studentTasks;
    if (studentTaskFilter === "todo")
      return studentTasks.filter((t) => TODO_STATUSES.includes(t.status));
    return studentTasks.filter((t) => t.status === studentTaskFilter);
  }, [studentTasks, studentTaskFilter]);

  const filteredStudentGroups = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return studentGroups
      .map((group) => ({
        ...group,
        students: group.students.filter((stu) => {
          const matchesStatus =
            studentStatusFilter === "all" ||
            (studentStatusFilter === "active" &&
              stu.internshipStatus !== "completed") ||
            (studentStatusFilter === "completed" &&
              stu.internshipStatus === "completed");
          const matchesQuery =
            !q ||
            stu.fullName?.toLowerCase().includes(q) ||
            stu.studentId?.toLowerCase().includes(q) ||
            stu.email?.toLowerCase().includes(q) ||
            stu.internshipDomain?.toLowerCase().includes(q);
          return matchesStatus && matchesQuery;
        }),
      }))
      .filter(
        (g) => (!q && studentStatusFilter === "all") || g.students.length > 0,
      );
  }, [studentGroups, studentSearch, studentStatusFilter]);

  return (
    <PortalShell
      roleLabel="Employee Portal"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {banner && (
        <div
          role="status"
          className={`mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold ${
            banner.ok
              ? "border-cyan/40 bg-cyan/10 text-cyan"
              : "border-red-500/35 bg-red-500/10 text-red-200"
          }`}
        >
          <span className="flex items-center gap-2">
            {banner.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{banner.msg}</span>
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss message"
            className="rounded-lg p-1 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-3 py-20 text-sm text-white/65 sm:justify-start">
          <Loader2 className="h-5 w-5 animate-spin text-cyan" />
          <span>Loading workspace…</span>
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-200">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="space-y-6">
          {/* ──────────────────── OVERVIEW ──────────────────── */}
          {activeTab === "overview" && (
            <>
              <PortalHero
                subtitle={
                  profile
                    ? `${profile.designation} · ${profile.department} (${profile.employeeId})`
                    : undefined
                }
              >
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab("studentTasks")}
                    className="portal-btn-primary portal-btn-sm"
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    <span>Student Tasks</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("students")}
                    className="portal-btn-ghost portal-btn-sm"
                  >
                    <GraduationCap className="h-3.5 w-3.5 text-cyan" />
                    <span>View Mentees</span>
                  </button>
                </div>
              </PortalHero>

              <div className="portal-stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatCard
                  label="Assigned Students"
                  value={overviewData?.assignedStudentsCount ?? 0}
                  icon={GraduationCap}
                  tone="cyan"
                />
                <StatCard
                  label="My Open Tasks"
                  value={overviewOpenTasks}
                  icon={ListChecks}
                  tone="amber"
                />
                <StatCard
                  label="Tasks Completed"
                  value={overviewTaskSummary.completed ?? 0}
                  icon={CheckSquare}
                  tone="electric"
                />
                <StatCard
                  label="Active Projects"
                  value={projects.filter((p) => p.status === "active").length}
                  icon={FolderKanban}
                  tone="rose"
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="portal-card p-5 sm:p-6">
                  <h2 className="text-base font-bold text-white">
                    Employment Details
                  </h2>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div className="portal-inset p-3.5">
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-white/45">
                        Designation
                      </dt>
                      <dd className="mt-1 font-semibold text-white">
                        {profile?.designation}
                      </dd>
                    </div>
                    <div className="portal-inset p-3.5">
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-white/45">
                        Department
                      </dt>
                      <dd className="mt-1 font-semibold text-white">
                        {profile?.department}
                      </dd>
                    </div>
                    <div className="portal-inset p-3.5">
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-white/45">
                        Reporting Manager
                      </dt>
                      <dd className="mt-1 font-semibold text-white">
                        {profile?.reportingManager?.fullName ||
                          "Leadership Team"}
                      </dd>
                    </div>
                    <div className="portal-inset p-3.5">
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-white/45">
                        Joining Date
                      </dt>
                      <dd className="mt-1 font-semibold text-cyan">
                        {fmtDate(profile?.joiningDate)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="portal-card p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="flex items-center gap-2 text-base font-bold text-white">
                      <CheckSquare className="h-4 w-4 text-cyan" />
                      <span>My Recent Tasks</span>
                    </h2>
                    {recentTasks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("tasks")}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-cyan hover:text-white"
                      >
                        <span>All tasks</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {recentTasks.length === 0 ? (
                    <p className="mt-5 rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-white/50">
                      No tasks assigned yet.
                    </p>
                  ) : (
                    <ul className="mt-4 space-y-2.5">
                      {recentTasks.slice(0, 4).map((t) => {
                        const due = dueInfo(t);
                        return (
                          <li
                            key={t._id}
                            className="portal-inset flex items-center justify-between gap-3 p-3.5"
                          >
                            <div className="flex min-w-0 items-start gap-2.5">
                              <span
                                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                                  PRIORITY_DOT[t.priority] ||
                                  PRIORITY_DOT.medium
                                }`}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-white">
                                  {t.title}
                                </p>
                                <p
                                  className={`mt-0.5 flex items-center gap-1 text-xs ${
                                    due?.overdue
                                      ? "text-rose-300"
                                      : "text-white/50"
                                  }`}
                                >
                                  <Clock className="h-3 w-3 shrink-0" />
                                  <span>
                                    {due ? due.text : statusLabel(t.status)}
                                  </span>
                                </p>
                              </div>
                            </div>
                            {t.status !== "completed" ? (
                              <button
                                type="button"
                                onClick={() => openTaskModal(t)}
                                className="portal-btn-primary portal-btn-xs shrink-0"
                              >
                                Update
                              </button>
                            ) : (
                              <StatusBadge status={t.status} />
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ──────────────────── ASSIGNED STUDENTS ──────────────────── */}
          {activeTab === "students" && (
            <div className="space-y-5">
              <div className="portal-card flex flex-wrap items-center justify-between gap-3 p-4">
                <label className="relative min-w-[14rem] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search student by name, ID, email, or domain…"
                    className="portal-input w-full py-2 pl-9 pr-3 text-sm"
                  />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ["all", "All"],
                    ["active", "Active"],
                    ["completed", "Completed"],
                  ].map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setStudentStatusFilter(val)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        studentStatusFilter === val
                          ? "border-electric bg-electric text-white"
                          : "border-white/15 text-white/65 hover:border-white/35 hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredStudentGroups.length === 0 ? (
                <div className="portal-card p-8 text-center text-sm text-white/55">
                  {studentGroups.length === 0
                    ? "No internship programmes or students are currently assigned to you as mentor."
                    : "No students match your current search or filter."}
                </div>
              ) : (
                filteredStudentGroups.map((group) => (
                  <div
                    key={group.programmeId || group.programmeTitle}
                    className="portal-card p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric/15 text-cyan">
                          <Layers className="h-5 w-5" />
                        </span>
                        <div>
                          <h2 className="text-lg font-bold text-white">
                            {group.programmeTitle}
                          </h2>
                          <p className="text-xs text-white/55">
                            Domain: {group.domain}
                            {group.duration ? ` · ${group.duration}` : ""}
                          </p>
                        </div>
                      </div>
                      <span className="portal-pill">
                        {group.students.length} Student
                        {group.students.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    {group.students.length === 0 ? (
                      <p className="mt-4 text-xs text-white/55">
                        No students enrolled in this internship cohort yet.
                      </p>
                    ) : (
                      <div className="mt-5 grid gap-4 md:grid-cols-2">
                        {group.students.map((stu) => {
                          const pct =
                            stu.progress?.overallProgressPercentage ?? 0;
                          return (
                            <div key={stu._id} className="portal-inset p-5">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs font-bold text-cyan">
                                      {stu.studentId}
                                    </span>
                                    <StatusBadge
                                      status={stu.internshipStatus}
                                    />
                                  </div>
                                  <h3 className="mt-1.5 truncate font-bold text-white">
                                    {stu.fullName}
                                  </h3>
                                  <p className="truncate text-xs text-white/60">
                                    {stu.email}
                                  </p>
                                </div>
                                <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-bold text-cyan">
                                  {pct}%
                                </span>
                              </div>

                              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-electric to-cyan transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>

                              {stu.certificate && (
                                <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-cyan/25 bg-cyan/10 px-3 py-2 text-xs text-cyan">
                                  <span className="flex items-center gap-1.5 font-semibold">
                                    <Award className="h-3.5 w-3.5" />
                                    <span>
                                      Certificate:{" "}
                                      {stu.certificate.certificateId}
                                    </span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDownloadCertificate(
                                        stu.certificate._id,
                                      )
                                    }
                                    className="font-bold underline"
                                  >
                                    PDF
                                  </button>
                                </div>
                              )}

                              <div className="mt-4 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => openStudentProgressModal(stu)}
                                  className="portal-btn-primary portal-btn-xs"
                                >
                                  Progress &amp; Milestones
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTaskTargetType("student");
                                    setNewStudentTask((p) => ({
                                      ...p,
                                      assignedStudent: stu._id,
                                    }));
                                    setActiveTab("studentTasks");
                                  }}
                                  className="portal-btn-ghost portal-btn-xs"
                                >
                                  Assign Task
                                </button>
                                {stu.internshipStatus !== "completed" && (
                                  <button
                                    type="button"
                                    disabled={completingStudentId === stu._id}
                                    onClick={() =>
                                      setConfirmCompleteStudent({
                                        student: stu,
                                        feedbackText: "",
                                      })
                                    }
                                    className="rounded-lg bg-cyan px-3 py-1.5 text-xs font-bold text-[#05070C] transition hover:brightness-110 disabled:opacity-60"
                                  >
                                    {completingStudentId === stu._id
                                      ? "Generating…"
                                      : "Course Completed"}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* ──────────────────── STUDENT TASKS ──────────────────── */}
          {activeTab === "studentTasks" && (
            <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <form
                onSubmit={handleCreateStudentTask}
                className="portal-card h-fit space-y-3.5 p-5 sm:p-6"
              >
                <h2 className="text-lg font-bold text-white">
                  Assign Task to Students
                </h2>
                <p className="text-xs text-white/55">
                  Send a task to a particular student or every active intern in
                  your internship cohort.
                </p>

                <div>
                  <label className="text-xs font-semibold text-white/75">
                    Assign To
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl border border-white/15 bg-[#05070C] p-1 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setTaskTargetType("student")}
                      className={`rounded-lg px-2 py-2 transition ${
                        taskTargetType === "student"
                          ? "bg-electric text-white"
                          : "text-white/60 hover:text-white"
                      }`}
                    >
                      Single Student
                    </button>
                    <button
                      type="button"
                      onClick={() => setTaskTargetType("internship")}
                      className={`rounded-lg px-2 py-2 transition ${
                        taskTargetType === "internship"
                          ? "bg-electric text-white"
                          : "text-white/60 hover:text-white"
                      }`}
                    >
                      Full Internship Cohort
                    </button>
                  </div>
                </div>

                <input
                  required
                  placeholder="Task title"
                  value={newStudentTask.title}
                  onChange={(e) =>
                    setNewStudentTask((p) => ({ ...p, title: e.target.value }))
                  }
                  className="portal-input w-full px-3.5 py-2.5 text-sm"
                />
                <textarea
                  rows={3}
                  placeholder="Instructions / deliverables..."
                  value={newStudentTask.description}
                  onChange={(e) =>
                    setNewStudentTask((p) => ({
                      ...p,
                      description: e.target.value,
                    }))
                  }
                  className="portal-input w-full px-3.5 py-2.5 text-sm"
                />

                {taskTargetType === "student" ? (
                  <div>
                    <label className="text-xs text-white/70">
                      Select Assigned Student
                    </label>
                    <select
                      required
                      value={newStudentTask.assignedStudent}
                      onChange={(e) =>
                        setNewStudentTask((p) => ({
                          ...p,
                          assignedStudent: e.target.value,
                        }))
                      }
                      className="portal-input mt-1 w-full px-3 py-2 text-sm"
                    >
                      <option value="">Choose a student…</option>
                      {assignedStudents.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.fullName} ({s.studentId}) — {s.internshipDomain}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs text-white/70">
                      Select Your Internship Programme
                    </label>
                    <select
                      required
                      value={newStudentTask.assignedInternship}
                      onChange={(e) =>
                        setNewStudentTask((p) => ({
                          ...p,
                          assignedInternship: e.target.value,
                        }))
                      }
                      className="portal-input mt-1 w-full px-3 py-2 text-sm"
                    >
                      <option value="">Choose an internship…</option>
                      {mentorCohorts.map((g) => (
                        <option key={g.programmeId} value={g.programmeId}>
                          {g.programmeTitle} ({g.students.length} students)
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] text-cyan/80">
                      Creates an individual task &amp; notification for every
                      enrolled student in this cohort.
                    </p>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={newStudentTask.priority}
                    onChange={(e) =>
                      setNewStudentTask((p) => ({
                        ...p,
                        priority: e.target.value,
                      }))
                    }
                    className="portal-input w-full px-3 py-2 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                  <input
                    type="date"
                    value={newStudentTask.dueDate}
                    onChange={(e) =>
                      setNewStudentTask((p) => ({
                        ...p,
                        dueDate: e.target.value,
                      }))
                    }
                    className="portal-input w-full px-3 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingStudentTask}
                  className="portal-btn-primary w-full"
                >
                  {creatingStudentTask
                    ? "Assigning…"
                    : taskTargetType === "internship"
                      ? "Assign to All Students in Cohort"
                      : "Assign Task to Student"}
                </button>
              </form>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-white">
                    Assigned Student Tasks
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      ["all", "All", studentTaskCounts.all],
                      [
                        "submitted",
                        "Needs Review",
                        studentTaskCounts.submitted,
                      ],
                      ["todo", "Pending", studentTaskCounts.todo],
                      ["completed", "Completed", studentTaskCounts.completed],
                    ].map(([id, label, count]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setStudentTaskFilter(id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          studentTaskFilter === id
                            ? "border-electric bg-electric text-white"
                            : "border-white/15 text-white/60 hover:text-white"
                        }`}
                      >
                        <span>{label}</span>
                        <span className="rounded-full bg-white/15 px-1.5 text-[10px]">
                          {count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <GroupedTaskList
                  tasks={filteredStudentTasks}
                  onApprove={(id) => handleApproveStudentTask(id)}
                  onRevise={(id) =>
                    setRevisionModal({
                      taskId: id,
                      title:
                        studentTasks.find((t) => t._id === id)?.title || "Task",
                      comments: "",
                    })
                  }
                  onDeleteItem={handleDeleteStudentTask}
                  onDeleteGroup={handleDeleteStudentTaskBatch}
                  emptyMessage="No student tasks match this filter."
                />
              </div>
            </div>
          )}

          {/* ──────────────────── MY TASKS ──────────────────── */}
          {activeTab === "tasks" && (
            <div className="portal-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">
                  Tasks Assigned to Me
                </h2>
                {tasks.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      ["all", "All", myTaskCounts.all],
                      ["todo", "To do", myTaskCounts.todo],
                      ["submitted", "Submitted", myTaskCounts.submitted],
                      ["completed", "Completed", myTaskCounts.completed],
                    ].map(([id, label, count]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setMyTaskFilter(id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          myTaskFilter === id
                            ? "border-electric bg-electric text-white"
                            : "border-white/15 text-white/60 hover:text-white"
                        }`}
                      >
                        <span>{label}</span>
                        <span className="rounded-full bg-white/15 px-1.5 text-[10px]">
                          {count}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {filteredMyTasks.length === 0 ? (
                <p className="mt-5 rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-white/50">
                  {tasks.length === 0
                    ? "No tasks assigned right now."
                    : "No tasks in this view."}
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {filteredMyTasks.map((t) => {
                    const due = dueInfo(t);
                    return (
                      <div key={t._id} className="portal-inset p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span
                              className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                                PRIORITY_DOT[t.priority] || PRIORITY_DOT.medium
                              }`}
                            />
                            <div className="min-w-0">
                              <h3 className="font-bold text-white">
                                {t.title}
                              </h3>
                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                                <StatusBadge status={t.status} />
                                <span className="capitalize text-white/50">
                                  {t.priority} priority
                                </span>
                                {due && (
                                  <span
                                    className={`inline-flex items-center gap-1 ${
                                      due.overdue
                                        ? "text-rose-300"
                                        : "text-white/50"
                                    }`}
                                  >
                                    <Clock className="h-3 w-3" />
                                    {due.text}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          {t.status !== "completed" && (
                            <button
                              type="button"
                              onClick={() => openTaskModal(t)}
                              className="portal-btn-primary portal-btn-xs"
                            >
                              Update / Submit
                            </button>
                          )}
                        </div>
                        {t.description && (
                          <p className="mt-3 text-sm text-white/65">
                            {t.description}
                          </p>
                        )}
                        {t.submissionDetails?.submissionUrl && (
                          <a
                            href={t.submissionDetails.submissionUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-cyan hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>View submitted link</span>
                          </a>
                        )}
                        {t.reviewComments && (
                          <p className="mt-3 rounded-lg border border-cyan/20 bg-cyan/5 p-2.5 text-xs text-cyan">
                            Admin review: {t.reviewComments}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ──────────────────── ASSIGNED PROJECTS ──────────────────── */}
          {activeTab === "projects" && (
            <div className="portal-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-white">
                  Assigned Projects
                </h2>
                <span className="portal-pill">{projects.length} total</span>
              </div>
              {projects.length === 0 ? (
                <p className="mt-5 rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-white/50">
                  No projects assigned yet.
                </p>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {projects.map((p, idx) => (
                    <div key={p._id || idx} className="portal-inset p-5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-white">
                          {p.projectName}
                        </h3>
                        <StatusBadge status={p.status} />
                      </div>
                      <p className="mt-1.5 text-xs font-semibold text-cyan">
                        Role: {p.role}
                      </p>
                      {p.assignedAt && (
                        <p className="mt-1 text-[11px] text-white/45">
                          Assigned {fmtDate(p.assignedAt)}
                        </p>
                      )}
                      {p.notes && (
                        <p className="mt-2.5 border-t border-white/[0.06] pt-2.5 text-xs leading-relaxed text-white/65">
                          {p.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ──────────────────── MY PROFILE ──────────────────── */}
          {activeTab === "profile" && (
            <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
              <div className="portal-card p-6">
                <p className="font-mono text-xs font-bold text-cyan">
                  {profile?.employeeId}
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-white">
                  {profile?.fullName}
                </h2>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-white/60">
                  <Mail className="h-3.5 w-3.5 text-cyan" />
                  <span>{profile?.email}</span>
                </p>

                <dl className="mt-5 space-y-3 border-t border-white/10 pt-5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-1.5 text-white/50">
                      <Briefcase className="h-3.5 w-3.5 text-cyan" />
                      <span>Designation</span>
                    </dt>
                    <dd className="font-semibold text-white">
                      {profile?.designation}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-1.5 text-white/50">
                      <Building2 className="h-3.5 w-3.5 text-cyan" />
                      <span>Department</span>
                    </dt>
                    <dd className="font-semibold text-white">
                      {profile?.department}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-1.5 text-white/50">
                      <CalendarDays className="h-3.5 w-3.5 text-cyan" />
                      <span>Joined</span>
                    </dt>
                    <dd className="font-semibold text-white">
                      {fmtDate(profile?.joiningDate)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-1.5 text-white/50">
                      <User className="h-3.5 w-3.5 text-cyan" />
                      <span>Reports To</span>
                    </dt>
                    <dd className="font-semibold text-white">
                      {profile?.reportingManager?.fullName || "Leadership"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="portal-card p-6">
                <h2 className="text-lg font-bold text-white">
                  Contact Information
                </h2>
                <p className="mt-1 text-xs text-white/50">
                  To update your name, profile photo, or password, use Account
                  Settings from the sidebar.
                </p>
                <form onSubmit={handleProfileSave} className="mt-5 space-y-4">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-white/75">
                      <Phone className="h-3.5 w-3.5 text-cyan" />
                      <span>Phone Number</span>
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="portal-input mt-1.5 w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="portal-btn-primary"
                  >
                    {profileSaving ? "Saving…" : "Save changes"}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ──────────────────── TASK UPDATE MODAL ──────────────────── */}
      {taskModal && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
          <div
            onClick={() => setTaskModal(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <form
            onSubmit={handleTaskSubmit}
            className="portal-modal relative z-10 w-full max-w-md space-y-4 rounded-b-none p-6 sm:rounded-b-[1.25rem]"
          >
            <h3 className="text-lg font-bold text-white">
              Update Task: {taskModal.title}
            </h3>
            <div>
              <label className="text-xs font-semibold text-white/75">
                Status
              </label>
              <select
                value={taskStatus}
                onChange={(e) => setTaskStatus(e.target.value)}
                className="portal-input mt-1 w-full px-3 py-2 text-sm"
              >
                <option value="in_progress">In Progress</option>
                <option value="submitted">Submit Completed Work</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-white/75">
                Work Summary
              </label>
              <textarea
                rows={3}
                value={taskSummary}
                onChange={(e) => setTaskSummary(e.target.value)}
                className="portal-input mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-white/75">
                Deliverable / PR Link (optional)
              </label>
              <input
                type="url"
                value={taskUrl}
                onChange={(e) => setTaskUrl(e.target.value)}
                placeholder="https://..."
                className="portal-input mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTaskModal(null)}
                className="portal-btn-ghost portal-btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={taskSaving}
                className="portal-btn-primary portal-btn-sm"
              >
                {taskSaving ? "Saving…" : "Submit"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ──────────────────── REVISION REQUEST MODAL ──────────────────── */}
      {revisionModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            onClick={() => setRevisionModal(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <form
            onSubmit={handleRevisionSubmit}
            className="portal-modal relative z-10 w-full max-w-md space-y-4 p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-bold text-white">
                <RotateCcw className="h-4 w-4 text-amber-300" />
                <span>Request Revision</span>
              </h3>
              <button
                type="button"
                onClick={() => setRevisionModal(null)}
                className="text-white/60 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-white/60">
              Task:{" "}
              <strong className="text-white">{revisionModal.title}</strong>
            </p>
            <div>
              <label className="text-xs font-semibold text-white/75">
                Feedback for Student (optional)
              </label>
              <textarea
                rows={3}
                autoFocus
                placeholder="Describe what should be improved or fixed…"
                value={revisionModal.comments}
                onChange={(e) =>
                  setRevisionModal((m) => ({ ...m, comments: e.target.value }))
                }
                className="portal-input mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevisionModal(null)}
                className="portal-btn-ghost portal-btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={revisionSaving}
                className="portal-btn-primary portal-btn-sm"
              >
                {revisionSaving ? "Sending…" : "Send Revision Request"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ──────────────────── COURSE COMPLETION CONFIRM MODAL ──────────────────── */}
      {confirmCompleteStudent && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            onClick={() => setConfirmCompleteStudent(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="portal-modal relative z-10 w-full max-w-md space-y-4 p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                <AlertCircle className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">
                  Approve Internship Completion?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-white/65">
                  This will mark{" "}
                  <strong className="text-white">
                    {confirmCompleteStudent.student.fullName}
                  </strong>{" "}
                  ({confirmCompleteStudent.student.studentId}) as{" "}
                  <strong className="text-cyan">100% Completed</strong> and
                  automatically generate &amp; email their official certificate.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmCompleteStudent(null)}
                className="portal-btn-ghost portal-btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  completingStudentId === confirmCompleteStudent.student._id
                }
                onClick={() =>
                  handleCourseCompleted(
                    confirmCompleteStudent.student._id,
                    confirmCompleteStudent.feedbackText,
                  )
                }
                className="rounded-xl bg-cyan px-4 py-2 text-xs font-bold text-[#05070C] disabled:opacity-60"
              >
                {completingStudentId === confirmCompleteStudent.student._id
                  ? "Generating…"
                  : "Confirm & Issue Certificate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────── STUDENT PROGRESS & MILESTONES MODAL ──────────────────── */}
      {progressStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setProgressStudent(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="portal-modal relative z-10 w-full max-w-2xl space-y-6 p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {progressStudent.fullName} ({progressStudent.studentId})
                </h3>
                <p className="text-xs text-cyan">
                  Status:{" "}
                  {statusLabel(progressData?.progress?.completionStatus) || "—"}{" "}
                  · {progressData?.progress?.overallProgressPercentage ?? 0}%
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

            {progressLoading && !progressData ? (
              <div className="flex items-center gap-2 py-8 text-xs text-white/60">
                <Loader2 className="h-4 w-4 animate-spin text-cyan" />
                <span>Loading progress…</span>
              </div>
            ) : (
              <>
                <form
                  onSubmit={handleSaveStudentProgress}
                  className="space-y-3"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-white/75">
                        Progress ({progressForm.overallProgressPercentage}%)
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={progressForm.overallProgressPercentage}
                        onChange={(e) =>
                          setProgressForm((p) => ({
                            ...p,
                            overallProgressPercentage: e.target.value,
                          }))
                        }
                        className="mt-2.5 w-full accent-cyan"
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
                        className="portal-input mt-1 w-full px-3 py-2 text-sm"
                      >
                        <option value="not_started">Not Started</option>
                        <option value="in_progress">In Progress</option>
                        <option value="pending_review">Pending Review</option>
                      </select>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Mentor feedback..."
                    value={progressForm.adminFeedback}
                    onChange={(e) =>
                      setProgressForm((p) => ({
                        ...p,
                        adminFeedback: e.target.value,
                      }))
                    }
                    className="portal-input w-full px-3 py-2 text-sm"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={progressSaving}
                      className="portal-btn-primary portal-btn-sm"
                    >
                      {progressSaving ? "Saving…" : "Save Progress"}
                    </button>
                    {progressData?.progress?.completionStatus !==
                      "completed" && (
                      <button
                        type="button"
                        disabled={completingStudentId === progressStudent._id}
                        onClick={() =>
                          setConfirmCompleteStudent({
                            student: progressStudent,
                            feedbackText: progressForm.adminFeedback,
                          })
                        }
                        className="rounded-xl bg-cyan px-4 py-2 text-xs font-bold text-[#05070C] disabled:opacity-60"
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
                    className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]"
                  >
                    <input
                      required
                      placeholder="Milestone title"
                      value={milestoneForm.title}
                      onChange={(e) =>
                        setMilestoneForm((p) => ({
                          ...p,
                          title: e.target.value,
                        }))
                      }
                      className="portal-input px-3 py-2 text-xs"
                    />
                    <input
                      type="date"
                      value={milestoneForm.dueDate}
                      onChange={(e) =>
                        setMilestoneForm((p) => ({
                          ...p,
                          dueDate: e.target.value,
                        }))
                      }
                      className="portal-input px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="portal-btn-ghost portal-btn-sm"
                    >
                      Add Milestone
                    </button>
                    <input
                      placeholder="Optional milestone description..."
                      value={milestoneForm.description}
                      onChange={(e) =>
                        setMilestoneForm((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      className="portal-input px-3 py-2 text-xs sm:col-span-3"
                    />
                  </form>

                  <ul className="mt-4 space-y-2">
                    {(progressData?.milestones || []).map((m) => (
                      <li
                        key={m._id}
                        className="portal-inset flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-white">{m.title}</p>
                          {m.description && (
                            <p className="mt-0.5 text-[11px] text-white/55">
                              {m.description}
                            </p>
                          )}
                        </div>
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
              </>
            )}
          </div>
        </div>
      )}
    </PortalShell>
  );
}
