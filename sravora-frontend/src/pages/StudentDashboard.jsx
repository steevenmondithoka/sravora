import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  CheckSquare,
  Award,
  User,
  Download,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Circle,
  CircleDot,
  RotateCcw,
  ListChecks,
  Flag,
  ArrowRight,
  Mail,
  GraduationCap,
  Clock,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PortalShell from "../components/layout/PortalShell.jsx";
import {
  PortalHero,
  ProgressRing,
  StatCard,
} from "../components/ui/PortalUI.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/apiClient.js";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "progress", label: "Milestones & Tasks", icon: CheckSquare },
  { id: "certificates", label: "Certificates", icon: Award },
  { id: "profile", label: "My Profile", icon: User },
];

const TODO_STATUSES = [
  "pending",
  "in_progress",
  "revision_requested",
  "needs_revision",
];

const statusLabel = (s = "") => s.replace(/_/g, " ");

const STATUS_STYLE = {
  completed: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  submitted: "border-cyan/30 bg-cyan/10 text-cyan",
  in_progress: "border-electric/40 bg-electric/15 text-[#9fb0ff]",
  pending: "border-white/15 bg-white/[0.05] text-white/60",
  revision_requested: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  needs_revision: "border-amber-400/30 bg-amber-400/10 text-amber-300",
};

const PRIORITY_DOT = {
  urgent: "bg-rose-400",
  high: "bg-amber-400",
  medium: "bg-electric",
  low: "bg-white/40",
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

function MilestoneIcon({ status }) {
  const cls = "h-5 w-5";
  if (status === "completed")
    return (
      <CheckCircle2 className={`${cls} text-emerald-300`} aria-hidden="true" />
    );
  if (status === "in_progress" || status === "submitted")
    return <CircleDot className={`${cls} text-cyan`} aria-hidden="true" />;
  if (status === "needs_revision" || status === "revision_requested")
    return <RotateCcw className={`${cls} text-amber-300`} aria-hidden="true" />;
  return <Circle className={`${cls} text-white/35`} aria-hidden="true" />;
}

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "To be announced";

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "?";

function SectionTitle({ icon: Icon, title, action }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex min-w-0 items-center gap-2.5 text-base font-bold text-white">
        {Icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-electric/15 text-[#9fb0ff]">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        <span className="min-w-0 break-words">{title}</span>
      </h2>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

function InfoTile({ icon: Icon, label, children, className = "" }) {
  return (
    <div className={`portal-inset min-w-0 p-3.5 ${className}`}>
      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/45">
        <Icon className="h-3.5 w-3.5 shrink-0 text-cyan" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </p>
      <div className="mt-1.5 break-words text-sm font-semibold text-white">
        {children}
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  useSeo("Student Dashboard", "SRAVORA Technologies Student Portal.");
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [taskFilter, setTaskFilter] = useState("all");

  const [profileForm, setProfileForm] = useState({
    phone: "",
    college: "",
    degree: "",
    academicYear: "",
  });
  const [profileMsg, setProfileMsg] = useState("");

  const [taskModal, setTaskModal] = useState(null);
  const [taskStatus, setTaskStatus] = useState("submitted");
  const [taskSummary, setTaskSummary] = useState("");
  const [taskUrl, setTaskUrl] = useState("");
  const [taskSaving, setTaskSaving] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/students/me/dashboard");
      setData(res.data);
      const p = res.data.profile;
      setProfileForm({
        phone: p?.phone || "",
        college: p?.college || "",
        degree: p?.degree || "",
        academicYear: p?.academicYear || "",
      });
    } catch (err) {
      setError(err.userMessage || "Failed to load student dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileMsg("");
    try {
      await apiRequest("/students/me/profile", {
        method: "PATCH",
        body: profileForm,
      });
      setProfileMsg("Profile updated successfully.");
      loadDashboard();
    } catch (err) {
      setProfileMsg(err.userMessage || "Could not update profile.");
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

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(""), 2000);
  };

  const openTaskModal = (t) => {
    setTaskModal(t);
    setTaskStatus("submitted");
    setTaskSummary(t.submissionDetails?.summary || "");
    setTaskUrl(t.submissionDetails?.submissionUrl || "");
  };

  const profile = data?.profile;
  const progress = data?.progress;
  const milestones = data?.milestones || [];
  const tasks = data?.tasks || [];
  const certificates = data?.certificates || [];

  const pct = progress?.overallProgressPercentage ?? 0;
  const completedMilestones =
    progress?.completedMilestones ??
    milestones.filter((m) => m.status === "completed").length;
  const tasksDone = tasks.filter((t) => t.status === "completed").length;

  const upcomingTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== "completed")
        .sort((a, b) => {
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate) - new Date(b.dueDate);
        })
        .slice(0, 4),
    [tasks],
  );

  const filteredTasks = useMemo(() => {
    if (taskFilter === "all") return tasks;
    if (taskFilter === "todo")
      return tasks.filter((t) => TODO_STATUSES.includes(t.status));
    return tasks.filter((t) => t.status === taskFilter);
  }, [tasks, taskFilter]);

  const timelinePct = useMemo(() => {
    if (!profile?.startDate || !profile?.endDate) return null;
    const start = new Date(profile.startDate).getTime();
    const end = new Date(profile.endDate).getTime();
    if (!(end > start)) return null;
    return Math.max(
      0,
      Math.min(100, Math.round(((Date.now() - start) / (end - start)) * 100)),
    );
  }, [profile?.startDate, profile?.endDate]);

  const dueLabel = (t) => {
    if (!t.dueDate) return null;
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

  const programmeTitle =
    profile?.internshipProgramme?.title ||
    `${profile?.internshipDomain || "Internship"} Programme`;
  const mentorName = profile?.assignedMentor?.fullName;
  const mentorEmail = profile?.assignedMentor?.email;

  return (
    <PortalShell
      roleLabel="Student Portal"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <div className="flex items-center justify-center gap-3 py-16 text-sm text-white/65 sm:justify-start sm:py-20">
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-cyan" />
          <span>Loading your internship dashboard…</span>
        </div>
      ) : error ? (
        <div className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200 sm:items-center sm:p-5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 sm:mt-0" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      ) : (
        <div className="w-full min-w-0 space-y-4 overflow-x-hidden sm:space-y-6">
          {activeTab === "overview" && (
            <>
              <PortalHero
                subtitle={`${programmeTitle}${profile?.studentId ? ` · ${profile.studentId}` : ""}`}
              >
                <div className="flex w-full items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3 pr-5 sm:w-auto">
                  <ProgressRing
                    value={pct}
                    size={72}
                    stroke={8}
                    label="Overall progress"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/45">
                      Overall progress
                    </p>
                    <p className="truncate text-sm font-semibold capitalize text-cyan">
                      {statusLabel(profile?.internshipStatus) || "In progress"}
                    </p>
                  </div>
                </div>
              </PortalHero>

              <div className="portal-stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatCard
                  label="Progress"
                  value={`${pct}%`}
                  icon={LayoutDashboard}
                  tone="electric"
                />
                <StatCard
                  label="Milestones"
                  value={`${completedMilestones}/${milestones.length}`}
                  icon={Flag}
                  tone="cyan"
                />
                <StatCard
                  label="Tasks done"
                  value={`${tasksDone}/${tasks.length}`}
                  icon={ListChecks}
                  tone="amber"
                />
                <StatCard
                  label="Certificates"
                  value={certificates.length}
                  icon={Award}
                  tone="rose"
                />
              </div>

              <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-2">
                {/* ---------- Internship card ---------- */}
                <div className="portal-card min-w-0 p-4 sm:p-6">
                  <SectionTitle icon={GraduationCap} title="Your internship" />

                  {/* Mentor */}
                  <div className="mt-5 rounded-2xl border border-white/10 bg-gradient-to-br from-electric/15 via-white/[0.03] to-cyan/10 p-4">
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-electric to-cyan text-base font-extrabold text-white shadow-lg">
                        {initials(mentorName || "M")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-white/45">
                          Assigned mentor
                        </p>
                        <p className="mt-0.5 break-words text-base font-bold leading-snug text-white">
                          {mentorName || "To be assigned"}
                        </p>
                        {mentorEmail && (
                          <a
                            href={`mailto:${mentorEmail}`}
                            className="mt-1 inline-flex max-w-full items-start gap-1.5 break-all text-xs text-cyan hover:text-white"
                          >
                            <Mail
                              className="mt-0.5 h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="min-w-0">{mentorEmail}</span>
                          </a>
                        )}
                      </div>
                    </div>
                    {profile?.internshipDomain && (
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5">
                        <span className="text-xs text-white/45">Domain</span>
                        <span className="portal-pill max-w-full break-words">
                          {profile.internshipDomain}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Programme facts */}
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <InfoTile icon={CalendarDays} label="Starts">
                      {fmtDate(profile?.startDate)}
                    </InfoTile>
                    <InfoTile icon={Flag} label="Ends">
                      {fmtDate(profile?.endDate)}
                    </InfoTile>
                    <InfoTile
                      icon={CircleDot}
                      label="Status"
                      className="col-span-2 sm:col-span-1"
                    >
                      <span className="capitalize text-cyan">
                        {statusLabel(profile?.internshipStatus) ||
                          "In progress"}
                      </span>
                    </InfoTile>
                  </div>

                  {/* Timeline */}
                  <div className="mt-5">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                      <span className="text-white/55">Programme timeline</span>
                      <span className="font-semibold text-white/70">
                        {timelinePct !== null
                          ? `${timelinePct}% of time elapsed`
                          : "Dates to be announced"}
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-electric to-cyan transition-all duration-700"
                        style={{ width: `${timelinePct ?? 0}%` }}
                      />
                    </div>
                  </div>

                  {progress?.adminFeedback && (
                    <div className="mt-5 rounded-xl border border-cyan/20 bg-cyan/[0.06] p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-cyan">
                        Feedback
                      </p>
                      <p className="mt-1 break-words text-sm leading-relaxed text-white/80">
                        {progress.adminFeedback}
                      </p>
                    </div>
                  )}
                </div>

                {/* ---------- Up next card ---------- */}
                <div className="portal-card min-w-0 p-4 sm:p-6">
                  <SectionTitle
                    icon={ListChecks}
                    title="Up next"
                    action={
                      tasks.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("progress")}
                          className="inline-flex items-center gap-1 whitespace-nowrap py-1 text-xs font-semibold text-cyan hover:text-white"
                        >
                          <span>All tasks</span>
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      )
                    }
                  />
                  {upcomingTasks.length === 0 ? (
                    <p className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-center text-sm text-white/50">
                      {tasks.length === 0
                        ? "No tasks assigned yet."
                        : "You are all caught up. Great work!"}
                    </p>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {upcomingTasks.map((t) => {
                        const due = dueLabel(t);
                        return (
                          <li key={t._id} className="portal-inset p-3.5">
                            <div className="flex items-start gap-2.5">
                              <span
                                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${PRIORITY_DOT[t.priority] || PRIORITY_DOT.medium}`}
                                title={`${t.priority} priority`}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="break-words text-sm font-semibold text-white">
                                  {t.title}
                                </p>
                                <p
                                  className={`mt-0.5 flex items-center gap-1 text-xs ${due?.overdue ? "text-rose-300" : "text-white/50"}`}
                                >
                                  <Clock
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span className="capitalize">
                                    {due ? due.text : statusLabel(t.status)}
                                  </span>
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => openTaskModal(t)}
                              className="portal-btn-primary portal-btn-xs mt-3 w-full"
                            >
                              Update
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === "progress" && (
            <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="portal-card min-w-0 p-4 sm:p-6">
                <SectionTitle icon={Flag} title="Milestones" />
                {milestones.length === 0 ? (
                  <p className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-center text-sm text-white/50">
                    No milestones assigned yet.
                  </p>
                ) : (
                  <ol className="mt-5">
                    {milestones.map((m, i) => (
                      <li
                        key={m._id}
                        className="relative flex gap-3 pb-6 last:pb-0 sm:gap-4"
                      >
                        {i < milestones.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="absolute left-[9px] top-6 h-[calc(100%-1.5rem)] w-px bg-white/10"
                          />
                        )}
                        <span className="relative z-10 mt-0.5 h-5 shrink-0 rounded-full bg-[#0a0f1c]">
                          <MilestoneIcon status={m.status} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
                            <p className="break-words font-semibold text-white">
                              {m.title}
                            </p>
                            <StatusBadge status={m.status} />
                          </div>
                          {m.description && (
                            <p className="mt-1 break-words text-xs leading-relaxed text-white/60">
                              {m.description}
                            </p>
                          )}
                          {m.feedback && (
                            <p className="mt-2 break-words rounded-lg border border-cyan/20 bg-cyan/[0.06] px-3 py-2 text-xs text-cyan/90">
                              Mentor feedback: {m.feedback}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="portal-card min-w-0 p-4 sm:p-6">
                <SectionTitle icon={ListChecks} title="Assigned tasks" />
                {tasks.length > 0 && (
                  <div
                    className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    role="tablist"
                    aria-label="Filter tasks"
                  >
                    {[
                      ["all", "All"],
                      ["todo", "To do"],
                      ["submitted", "Submitted"],
                      ["completed", "Completed"],
                    ].map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={taskFilter === id}
                        onClick={() => setTaskFilter(id)}
                        className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          taskFilter === id
                            ? "border-electric bg-electric text-white"
                            : "border-white/15 text-white/60 hover:border-white/35 hover:text-white"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {tasks.length === 0 ? (
                  <p className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-center text-sm text-white/50">
                    No tasks assigned yet.
                  </p>
                ) : filteredTasks.length === 0 ? (
                  <p className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-center text-sm text-white/50">
                    No tasks in this view.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {filteredTasks.map((t) => {
                      const due = dueLabel(t);
                      return (
                        <li key={t._id} className="portal-inset p-3.5 sm:p-4">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex min-w-0 items-start gap-2.5">
                              <span
                                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${PRIORITY_DOT[t.priority] || PRIORITY_DOT.medium}`}
                                title={`${t.priority} priority`}
                              />
                              <div className="min-w-0">
                                <p className="break-words font-semibold text-white">
                                  {t.title}
                                </p>
                                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
                                  <StatusBadge status={t.status} />
                                  <span className="capitalize text-white/45">
                                    {t.priority} priority
                                  </span>
                                  {due && (
                                    <span
                                      className={`inline-flex items-center gap-1 ${due.overdue ? "text-rose-300" : "text-white/45"}`}
                                    >
                                      <Clock
                                        className="h-3 w-3 shrink-0"
                                        aria-hidden="true"
                                      />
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
                                className="portal-btn-primary portal-btn-xs w-full shrink-0 sm:w-auto"
                              >
                                Update
                              </button>
                            )}
                          </div>
                          {t.description && (
                            <p className="mt-3 break-words text-xs leading-relaxed text-white/60">
                              {t.description}
                            </p>
                          )}
                          {t.reviewComments && (
                            <p className="mt-3 break-words rounded-lg border border-cyan/20 bg-cyan/[0.06] px-3 py-2 text-xs text-cyan/90">
                              Review: {t.reviewComments}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === "certificates" && (
            <div className="portal-card min-w-0 p-4 sm:p-6">
              <SectionTitle icon={Award} title="Official certificates" />
              {certificates.length === 0 ? (
                <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center sm:px-6 sm:py-12">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-electric/15 text-[#9fb0ff]">
                    <Award className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-semibold text-white">
                    No certificates yet
                  </p>
                  <p className="mt-1 max-w-md text-sm text-white/55">
                    Certificates are issued after your internship completion is
                    approved.
                  </p>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
                  {certificates.map((cert) => (
                    <div
                      key={cert._id}
                      className="portal-inset min-w-0 overflow-hidden"
                    >
                      <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-electric/20 to-cyan/10 p-4 sm:p-5">
                        <div className="min-w-0 flex-1">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                              cert.certificateStatus === "Issued"
                                ? "bg-cyan/15 text-cyan"
                                : "bg-red-500/15 text-red-300"
                            }`}
                          >
                            {cert.certificateStatus}
                          </span>
                          <h3 className="mt-2 break-words text-base font-bold text-white">
                            {cert.programmeTitle}
                          </h3>
                          <p className="mt-1 break-all font-mono text-xs text-white/70">
                            ID: {cert.certificateId}
                          </p>
                          <p className="mt-1 text-xs text-white/50">
                            Issued: {fmtDate(cert.issueDate)}
                          </p>
                        </div>
                        {cert.qrCodeDataUrl && (
                          <img
                            src={cert.qrCodeDataUrl}
                            alt={`QR code for ${cert.certificateId}`}
                            className="h-16 w-16 shrink-0 rounded-lg border border-white/15 bg-white p-1 sm:h-20 sm:w-20"
                          />
                        )}
                      </div>
                      <div className="flex flex-col gap-2 p-4 sm:flex-row sm:flex-wrap">
                        {cert.certificateStatus === "Issued" && (
                          <button
                            type="button"
                            onClick={() => handleDownloadCertificate(cert._id)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-electric px-3.5 py-2.5 text-xs font-semibold text-white sm:py-2"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Download PDF</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(cert.verificationUrl, cert._id)
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2.5 text-xs font-semibold text-white/85 hover:bg-white/5 sm:py-2"
                        >
                          {copiedId === cert._id ? (
                            <Check className="h-3.5 w-3.5 text-cyan" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {copiedId === cert._id
                              ? "Copied"
                              : "Copy verification link"}
                          </span>
                        </button>
                        <Link
                          to={`/verify-certificate?id=${encodeURIComponent(cert.certificateId)}`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2.5 text-xs font-semibold text-cyan hover:bg-white/5 sm:py-2"
                        >
                          <span>Verify</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "profile" && (
            <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-[0.7fr_1.3fr]">
              <div className="portal-card flex min-w-0 flex-col items-center p-5 text-center sm:p-7">
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-electric to-cyan text-2xl font-extrabold text-white">
                  {initials(user?.fullName)}
                </span>
                <h2 className="mt-4 max-w-full break-words text-lg font-bold text-white">
                  {user?.fullName}
                </h2>
                {user?.email && (
                  <p className="mt-1 inline-flex max-w-full items-center gap-1.5 break-all text-xs text-white/55">
                    <Mail
                      className="h-3.5 w-3.5 shrink-0 text-cyan"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">{user.email}</span>
                  </p>
                )}
                <dl className="mt-6 w-full space-y-3 border-t border-white/10 pt-5 text-left text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-white/45">Student ID</dt>
                    <dd className="min-w-0 break-all text-right font-mono font-bold text-cyan">
                      {profile?.studentId}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-white/45">Programme</dt>
                    <dd className="min-w-0 break-words text-right font-semibold text-white">
                      {programmeTitle}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-white/45">Status</dt>
                    <dd className="min-w-0 text-right font-semibold capitalize text-cyan">
                      {statusLabel(profile?.internshipStatus)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="portal-card min-w-0 p-4 sm:p-6">
                <SectionTitle icon={User} title="Personal & academic details" />
                <form onSubmit={handleProfileUpdate} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label className="text-xs font-semibold text-white/75">
                        Phone
                      </label>
                      <input
                        type="text"
                        inputMode="tel"
                        value={profileForm.phone}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            phone: e.target.value,
                          }))
                        }
                        className="mt-1 w-full portal-input px-3.5 py-2.5 text-base sm:text-sm"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="text-xs font-semibold text-white/75">
                        Academic year
                      </label>
                      <input
                        type="text"
                        value={profileForm.academicYear}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            academicYear: e.target.value,
                          }))
                        }
                        className="mt-1 w-full portal-input px-3.5 py-2.5 text-base sm:text-sm"
                      />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <label className="text-xs font-semibold text-white/75">
                      College / University
                    </label>
                    <input
                      type="text"
                      value={profileForm.college}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          college: e.target.value,
                        }))
                      }
                      className="mt-1 w-full portal-input px-3.5 py-2.5 text-base sm:text-sm"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="text-xs font-semibold text-white/75">
                      Degree
                    </label>
                    <input
                      type="text"
                      value={profileForm.degree}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          degree: e.target.value,
                        }))
                      }
                      className="mt-1 w-full portal-input px-3.5 py-2.5 text-base sm:text-sm"
                    />
                  </div>
                  {profileMsg && (
                    <p className="break-words text-xs font-semibold text-cyan">
                      {profileMsg}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="portal-btn-primary w-full sm:w-auto"
                  >
                    Save changes
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {taskModal && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
          <div
            onClick={() => setTaskModal(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <form
            onSubmit={handleTaskSubmit}
            className="portal-modal relative z-10 max-h-[92vh] w-full max-w-md space-y-4 overflow-y-auto rounded-b-none p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-h-[90vh] sm:rounded-b-[inherit] sm:p-6"
          >
            <h3 className="break-words text-base font-bold text-white sm:text-lg">
              Update Task: {taskModal.title}
            </h3>
            <div>
              <label className="text-xs font-semibold text-white/75">
                Status
              </label>
              <select
                value={taskStatus}
                onChange={(e) => setTaskStatus(e.target.value)}
                className="mt-1 w-full portal-input px-3 py-2.5 text-base sm:py-2 sm:text-sm"
              >
                <option value="in_progress">In Progress</option>
                <option value="submitted">Submit Completed Work</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-white/75">
                Submission Notes
              </label>
              <textarea
                rows={3}
                value={taskSummary}
                onChange={(e) => setTaskSummary(e.target.value)}
                className="mt-1 w-full portal-input px-3 py-2 text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-white/75">
                Work / Repository Link (optional)
              </label>
              <input
                type="url"
                value={taskUrl}
                onChange={(e) => setTaskUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full portal-input px-3 py-2.5 text-base sm:py-2 sm:text-sm"
              />
            </div>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setTaskModal(null)}
                className="portal-btn-ghost portal-btn-sm w-full sm:w-auto"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={taskSaving}
                className="portal-btn-primary portal-btn-sm w-full sm:w-auto"
              >
                {taskSaving ? "Saving…" : "Submit"}
              </button>
            </div>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
