import { useCallback, useEffect, useState } from "react";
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
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PortalShell from "../components/layout/PortalShell.jsx";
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

const inputCls =
  "mt-1 w-full rounded-xl border border-white/15 bg-[#05070C] px-3 py-2 text-sm text-white outline-none focus:border-electric";

export default function EmployeeDashboard() {
  useSeo("Employee Dashboard", "SRAVORA Technologies Employee Portal.");
  const [activeTab, setActiveTab] = useState("overview");
  const [data, setData] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [studentTasks, setStudentTasks] = useState([]);
  const [assignedStudents, setAssignedStudents] = useState([]);
  const [studentGroups, setStudentGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menteeFeedback, setMenteeFeedback] = useState("");

  const [phone, setPhone] = useState("");
  const [profileMsg, setProfileMsg] = useState("");

  // Mentor assigning tasks to students
  const [taskTargetType, setTaskTargetType] = useState("student"); // "student" | "internship"
  const [newStudentTask, setNewStudentTask] = useState({
    title: "",
    description: "",
    assignedStudent: "",
    assignedInternship: "",
    priority: "medium",
    dueDate: "",
  });
  const [creatingStudentTask, setCreatingStudentTask] = useState(false);

  const [taskModal, setTaskModal] = useState(null);
  const [taskStatus, setTaskStatus] = useState("submitted");
  const [taskSummary, setTaskSummary] = useState("");
  const [taskUrl, setTaskUrl] = useState("");
  const [taskSaving, setTaskSaving] = useState(false);

  const [completingStudentId, setCompletingStudentId] = useState("");
  const [progressStudent, setProgressStudent] = useState(null);
  const [progressData, setProgressData] = useState(null);
  const [progressForm, setProgressForm] = useState({
    overallProgressPercentage: 0,
    completionStatus: "in_progress",
    adminFeedback: "",
  });
  const [milestoneForm, setMilestoneForm] = useState({
    title: "",
    dueDate: "",
  });

  const flashMentee = (msg) => {
    setMenteeFeedback(msg);
    setTimeout(() => setMenteeFeedback(""), 5000);
  };

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dashRes, tasksRes, studentsRes, mentorTasksRes] =
        await Promise.all([
          apiRequest("/employees/me/dashboard"),
          apiRequest("/tasks/my"),
          apiRequest("/employees/me/students"),
          apiRequest("/tasks/mentor?limit=100"),
        ]);
      setData(dashRes.data);
      setTasks(tasksRes.data?.tasks || []);
      setAssignedStudents(studentsRes.data?.students || []);
      setStudentGroups(studentsRes.data?.groups || []);
      setStudentTasks(mentorTasksRes.data?.tasks || []);
      setPhone(dashRes.data?.profile?.phone || "");
    } catch (err) {
      setError(err.userMessage || "Failed to load employee dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg("");
    try {
      await apiRequest("/employees/me/profile", {
        method: "PATCH",
        body: { phone },
      });
      setProfileMsg("Contact phone updated.");
      loadDashboard();
    } catch (err) {
      setProfileMsg(err.userMessage || "Update failed.");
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
      flashMentee(res.message || "Task assigned to student(s).");
      loadDashboard();
    } catch (err) {
      alert(err.userMessage || "Failed to assign task.");
    } finally {
      setCreatingStudentTask(false);
    }
  };

  const handleReviewStudentTask = async (taskId, status) => {
    let reviewComments;
    if (status === "revision_requested") {
      const input = window.prompt(
        "Enter revision comments for the student (optional):",
        "",
      );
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
      flashMentee(
        status === "completed"
          ? "Student task approved."
          : "Revision requested from student.",
      );
      loadDashboard();
    } catch (err) {
      alert(err.userMessage || "Failed to update student task.");
    }
  };

  const handleDeleteStudentTask = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await apiRequest(`/tasks/${task._id}`, { method: "DELETE" });
      flashMentee("Task deleted.");
      loadDashboard();
    } catch (err) {
      alert(err.userMessage || "Failed to delete task.");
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
      flashMentee("Cohort task deleted.");
      loadDashboard();
    } catch (err) {
      alert(err.userMessage || "Failed to delete cohort task.");
    }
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
      loadDashboard();
    } catch (err) {
      alert(err.userMessage || "Could not update task.");
    } finally {
      setTaskSaving(false);
    }
  };

  const openStudentProgressModal = async (student) => {
    setProgressStudent(student);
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
      alert(err.userMessage || "Could not load student progress.");
    }
  };

  const handleSaveStudentProgress = async (e) => {
    e.preventDefault();
    if (!progressStudent) return;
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
      flashMentee("Student progress updated.");
      await openStudentProgressModal(progressStudent);
      loadDashboard();
    } catch (err) {
      alert(err.userMessage || "Could not update progress.");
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
          dueDate: milestoneForm.dueDate || null,
        },
      });
      setMilestoneForm({ title: "", dueDate: "" });
      await openStudentProgressModal(progressStudent);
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
      await openStudentProgressModal(progressStudent);
    } catch (err) {
      alert(err.userMessage || "Could not update milestone.");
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
      flashMentee(
        res.message ||
          "Course marked completed and official certificate generated automatically.",
      );
      if (
        progressStudent &&
        String(progressStudent._id) === String(studentId)
      ) {
        await openStudentProgressModal(progressStudent);
      }
      await loadDashboard();
    } catch (err) {
      alert(err.userMessage || "Could not mark course completed.");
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
      alert(err.userMessage || "Unable to download certificate.");
    }
  };

  const profile = data?.profile;
  const taskSummaryStats = data?.taskSummary || {};
  const projects = profile?.assignedProjects || [];
  const mentorCohorts = studentGroups.filter((g) => g.programmeId);

  return (
    <PortalShell
      roleLabel="Employee Portal"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {menteeFeedback && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-cyan/40 bg-cyan/10 px-4 py-3 text-sm font-semibold text-cyan">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{menteeFeedback}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-3 py-20 text-sm text-white/65">
          <Loader2 className="h-5 w-5 animate-spin text-cyan" />
          <span>Loading employee workspace…</span>
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-200">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="space-y-8">
          {activeTab === "overview" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5">
                  <p className="text-xs uppercase tracking-wider text-white/45">
                    Employee ID
                  </p>
                  <p className="mt-2 font-mono text-lg font-extrabold text-cyan">
                    {profile?.employeeId}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5">
                  <p className="text-xs uppercase tracking-wider text-white/45">
                    Internship Cohorts
                  </p>
                  <p className="mt-2 text-lg font-bold text-white">
                    {studentGroups.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5">
                  <p className="text-xs uppercase tracking-wider text-white/45">
                    Assigned Students
                  </p>
                  <p className="mt-2 text-lg font-extrabold text-cyan">
                    {assignedStudents.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5">
                  <p className="text-xs uppercase tracking-wider text-white/45">
                    My Tasks
                  </p>
                  <p className="mt-2 text-lg font-extrabold text-cyan">
                    {taskSummaryStats.total ?? tasks.length}
                  </p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-6">
                  <h2 className="text-base font-bold text-white">
                    Employment Details
                  </h2>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2">
                      <dt className="text-white/50">Designation</dt>
                      <dd className="text-white">{profile?.designation}</dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2">
                      <dt className="text-white/50">Department</dt>
                      <dd className="text-white">{profile?.department}</dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2">
                      <dt className="text-white/50">Joining Date</dt>
                      <dd className="text-white">
                        {profile?.joiningDate
                          ? new Date(profile.joiningDate).toLocaleDateString()
                          : "—"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-white/50">Employment Status</dt>
                      <dd className="font-semibold capitalize text-cyan">
                        {profile?.employmentStatus?.replace("_", " ")}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-6">
                  <h2 className="text-base font-bold text-white">
                    Recent Tasks
                  </h2>
                  {tasks.length === 0 ? (
                    <p className="mt-4 text-sm text-white/55">
                      No tasks assigned yet.
                    </p>
                  ) : (
                    <ul className="mt-4 space-y-2.5">
                      {tasks.slice(0, 4).map((t) => (
                        <li
                          key={t._id}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-[#05070C] px-4 py-3 text-sm"
                        >
                          <span className="font-semibold text-white">
                            {t.title}
                          </span>
                          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] uppercase text-cyan">
                            {t.status.replace("_", " ")}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === "students" && (
            <div className="space-y-6">
              {studentGroups.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-6 text-sm text-white/55">
                  No internship programmes or students are currently assigned to
                  you as mentor.
                </div>
              ) : (
                studentGroups.map((group) => (
                  <div
                    key={group.programmeId || group.programmeTitle}
                    className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-6"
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
                      <span className="rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1 text-xs font-bold text-cyan">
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
                        {group.students.map((stu) => (
                          <div
                            key={stu._id}
                            className="rounded-xl border border-white/10 bg-[#05070C] p-5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="font-mono text-xs font-bold text-cyan">
                                  {stu.studentId} ·{" "}
                                  {stu.internshipStatus?.replace("_", " ")}
                                </p>
                                <h3 className="mt-1 font-bold text-white">
                                  {stu.fullName}
                                </h3>
                                <p className="text-xs text-white/60">
                                  {stu.email}
                                </p>
                              </div>
                              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold text-cyan">
                                {stu.progress?.overallProgressPercentage ?? 0}%
                              </span>
                            </div>

                            {stu.certificate && (
                              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-cyan/25 bg-cyan/10 px-3 py-2 text-xs text-cyan">
                                <span className="flex items-center gap-1.5 font-semibold">
                                  <Award className="h-3.5 w-3.5" />
                                  <span>
                                    Certificate: {stu.certificate.certificateId}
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
                                className="rounded-lg bg-electric px-3 py-1.5 text-xs font-semibold text-white"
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
                                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/5"
                              >
                                Assign Task
                              </button>
                              {stu.internshipStatus !== "completed" && (
                                <button
                                  type="button"
                                  disabled={completingStudentId === stu._id}
                                  onClick={() => handleCourseCompleted(stu._id)}
                                  className="rounded-lg bg-cyan px-3.5 py-1.5 text-xs font-bold text-[#05070C] disabled:opacity-60"
                                >
                                  {completingStudentId === stu._id
                                    ? "Generating…"
                                    : "Course Completed"}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "studentTasks" && (
            <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
              <form
                onSubmit={handleCreateStudentTask}
                className="h-fit space-y-3.5 rounded-2xl border border-white/10 bg-[#0A0F1C] p-6"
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
                  className={inputCls}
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
                  className={inputCls}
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
                      className={inputCls}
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
                      className={inputCls}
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
                    className={inputCls}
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
                    className={inputCls}
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingStudentTask}
                  className="w-full rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {creatingStudentTask
                    ? "Assigning…"
                    : taskTargetType === "internship"
                      ? "Assign to All Students in Cohort"
                      : "Assign Task to Student"}
                </button>
              </form>

              <div className="space-y-3">
                <h2 className="text-lg font-bold text-white">
                  Assigned Student Tasks
                </h2>
                <GroupedTaskList
                  tasks={studentTasks}
                  onApprove={(id) => handleReviewStudentTask(id, "completed")}
                  onRevise={(id) =>
                    handleReviewStudentTask(id, "revision_requested")
                  }
                  onDeleteItem={handleDeleteStudentTask}
                  onDeleteGroup={handleDeleteStudentTaskBatch}
                  emptyMessage="No tasks assigned to your students yet."
                />
              </div>
            </div>
          )}

          {activeTab === "tasks" && (
            <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-6">
              <h2 className="text-lg font-bold text-white">
                Tasks Assigned to Me
              </h2>
              {tasks.length === 0 ? (
                <p className="mt-4 text-sm text-white/55">
                  No tasks assigned right now.
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {tasks.map((t) => (
                    <div
                      key={t._id}
                      className="rounded-xl border border-white/10 bg-[#05070C] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-white">{t.title}</h3>
                          <p className="mt-1 text-xs text-white/50">
                            Priority: {t.priority} · Status:{" "}
                            {t.status.replace("_", " ")}
                            {t.dueDate
                              ? ` · Due ${new Date(
                                  t.dueDate,
                                ).toLocaleDateString()}`
                              : ""}
                          </p>
                        </div>
                        {t.status !== "completed" && (
                          <button
                            type="button"
                            onClick={() => {
                              setTaskModal(t);
                              setTaskStatus("submitted");
                              setTaskSummary(
                                t.submissionDetails?.summary || "",
                              );
                              setTaskUrl(
                                t.submissionDetails?.submissionUrl || "",
                              );
                            }}
                            className="rounded-lg bg-electric px-3.5 py-1.5 text-xs font-semibold text-white"
                          >
                            Update / Submit
                          </button>
                        )}
                      </div>
                      {t.description && (
                        <p className="mt-2 text-sm text-white/65">
                          {t.description}
                        </p>
                      )}
                      {t.reviewComments && (
                        <p className="mt-2 rounded-lg border border-cyan/20 bg-cyan/5 p-2.5 text-xs text-cyan">
                          Admin review: {t.reviewComments}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "projects" && (
            <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-6">
              <h2 className="text-lg font-bold text-white">
                Assigned Projects
              </h2>
              {projects.length === 0 ? (
                <p className="mt-4 text-sm text-white/55">
                  No projects assigned yet.
                </p>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {projects.map((p, idx) => (
                    <div
                      key={p._id || idx}
                      className="rounded-xl border border-white/10 bg-[#05070C] p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-white">
                          {p.projectName}
                        </h3>
                        <span className="rounded-full bg-cyan/15 px-2.5 py-0.5 text-[11px] font-bold uppercase text-cyan">
                          {p.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-white/60">
                        Role: {p.role}
                      </p>
                      {p.notes && (
                        <p className="mt-2 text-xs text-white/55">{p.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "profile" && (
            <div className="max-w-lg rounded-2xl border border-white/10 bg-[#0A0F1C] p-6">
              <h2 className="text-lg font-bold text-white">Employee Profile</h2>
              <form onSubmit={handleProfileSave} className="mt-5 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-white/75">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#05070C] px-3.5 py-2.5 text-sm text-white outline-none focus:border-electric"
                  />
                </div>
                {profileMsg && (
                  <p className="text-xs font-semibold text-cyan">
                    {profileMsg}
                  </p>
                )}
                <button
                  type="submit"
                  className="rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Save changes
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {taskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setTaskModal(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <form
            onSubmit={handleTaskSubmit}
            className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-white/15 bg-[#0A0F1C] p-6"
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
                className={inputCls}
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
                className={inputCls}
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
                className={inputCls}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTaskModal(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white/80"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={taskSaving}
                className="rounded-lg bg-electric px-4 py-2 text-xs font-semibold text-white"
              >
                {taskSaving ? "Saving…" : "Submit"}
              </button>
            </div>
          </form>
        </div>
      )}

      {progressStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setProgressStudent(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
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

            <form onSubmit={handleSaveStudentProgress} className="space-y-3">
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
                placeholder="Mentor feedback..."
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
                      handleCourseCompleted(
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
    </PortalShell>
  );
}
