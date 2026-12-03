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
      <h2 className="flex items-center gap-2.5 text-base font-bold text-white">
        {Icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-electric/15 text-[#9fb0ff]">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        <span>{title}</span>
      </h2>
      {action}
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

  return (
    <PortalShell
      roleLabel="Student Portal"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <div className="flex items-center gap-3 py-20 text-sm text-white/65">
          <Loader2 className="h-5 w-5 animate-spin text-cyan" />
          <span>Loading your internship dashboard…</span>
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-200">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="space-y-6">
          {activeTab === "overview" && (
            <>
              <PortalHero
                subtitle={`${programmeTitle}${profile?.studentId ? ` · ${profile.studentId}` : ""}`}
              >
                <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3 pr-5">
                  <ProgressRing
                    value={pct}
                    size={72}
                    stroke={8}
                    label="Overall progress"
                  />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/45">
                      Overall progress
                    </p>
                    <p className="text-sm font-semibold capitalize text-cyan">
                      {statusLabel(profile?.internshipStatus) || "In progress"}
                    </p>
                  </div>
                </div>
              </PortalHero>

              <div className="portal-stagger grid grid-cols-2 gap-4 lg:grid-cols-4">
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

              <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="portal-card p-6">
                  <SectionTitle icon={GraduationCap} title="Your internship" />
                  <div className="mt-5 flex items-center gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-electric to-cyan text-sm font-extrabold text-white">
                      {initials(mentorName || "M")}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs text-white/45">Assigned mentor</p>
                      <p className="truncate font-bold text-white">
                        {mentorName || "To be assigned"}
                      </p>
                    </div>
                    <span className="portal-pill ml-auto">
                      {profile?.internshipDomain}
                    </span>
                  </div>

                  <div className="mt-6">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-white/55">
                        <CalendarDays
                          className="h-3.5 w-3.5 text-cyan"
                          aria-hidden="true"
                        />
                        Programme timeline
                      </span>
                      {timelinePct !== null && (
                        <span className="font-semibold text-white/70">
                          {timelinePct}% of time elapsed
                        </span>
                      )}
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-electric to-cyan transition-all duration-700"
                        style={{ width: `${timelinePct ?? 0}%` }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-xs text-white/55">
                      <span>{fmtDate(profile?.startDate)}</span>
                      <span>{fmtDate(profile?.endDate)}</span>
                    </div>
                  </div>

                  {progress?.adminFeedback && (
                    <div className="mt-6 rounded-xl border border-cyan/20 bg-cyan/[0.06] p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-cyan">
                        Feedback
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-white/80">
                        {progress.adminFeedback}
                      </p>
                    </div>
                  )}
                </div>

                <div className="portal-card p-6">
                  <SectionTitle
                    icon={ListChecks}
                    title="Up next"
                    action={
                      tasks.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("progress")}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-cyan hover:text-white"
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
                    <ul className="mt-4 space-y-2.5">
                      {upcomingTasks.map((t) => {
                        const due = dueLabel(t);
                        return (
                          <li
                            key={t._id}
                            className="portal-inset flex items-center gap-3 p-3.5"
                          >
                            <span
                              className={`h-2.5 w-2.5 shrink-0 rounded-full ${PRIORITY_DOT[t.priority] || PRIORITY_DOT.medium}`}
                              title={`${t.priority} priority`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-white">
                                {t.title}
                              </p>
                              <p
                                className={`mt-0.5 text-xs ${due?.overdue ? "text-rose-300" : "text-white/50"}`}
                              >
                                {due ? due.text : statusLabel(t.status)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => openTaskModal(t)}
                              className="portal-btn-primary portal-btn-xs"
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
            <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="portal-card p-6">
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
                        className="relative flex gap-4 pb-6 last:pb-0"
                      >
                        {i < milestones.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="absolute left-[9px] top-6 h-[calc(100%-1.5rem)] w-px bg-white/10"
                          />
                        )}
                        <span className="relative z-10 mt-0.5 shrink-0 rounded-full bg-[#0a0f1c]">
                          <MilestoneIcon status={m.status} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-white">
                              {m.title}
                            </p>
                            <StatusBadge status={m.status} />
                          </div>
                          {m.description && (
                            <p className="mt-1 text-xs leading-relaxed text-white/60">
                              {m.description}
                            </p>
                          )}
                          {m.feedback && (
                            <p className="mt-2 rounded-lg border border-cyan/20 bg-cyan/[0.06] px-3 py-2 text-xs text-cyan/90">
                              Mentor feedback: {m.feedback}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="portal-card p-6">
                <SectionTitle icon={ListChecks} title="Assigned tasks" />
                {tasks.length > 0 && (
                  <div
                    className="mt-4 flex flex-wrap gap-2"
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
                        className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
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
                        <li key={t._id} className="portal-inset p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-2.5">
                              <span
                                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${PRIORITY_DOT[t.priority] || PRIORITY_DOT.medium}`}
                                title={`${t.priority} priority`}
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-white">
                                  {t.title}
                                </p>
                                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                                  <StatusBadge status={t.status} />
                                  <span className="capitalize text-white/45">
                                    {t.priority} priority
                                  </span>
                                  {due && (
                                    <span
                                      className={`inline-flex items-center gap-1 ${due.overdue ? "text-rose-300" : "text-white/45"}`}
                                    >
                                      <Clock
                                        className="h-3 w-3"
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
                                className="portal-btn-primary portal-btn-xs shrink-0"
                              >
                                Update
                              </button>
                            )}
                          </div>
                          {t.description && (
                            <p className="mt-3 text-xs leading-relaxed text-white/60">
                              {t.description}
                            </p>
                          )}
                          {t.reviewComments && (
                            <p className="mt-3 rounded-lg border border-cyan/20 bg-cyan/[0.06] px-3 py-2 text-xs text-cyan/90">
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
            <div className="portal-card p-6">
              <SectionTitle icon={Award} title="Official certificates" />
              {certificates.length === 0 ? (
                <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center">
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
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  {certificates.map((cert) => (
                    <div
                      key={cert._id}
                      className="portal-inset overflow-hidden"
                    >
                      <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-electric/20 to-cyan/10 p-5">
                        <div className="min-w-0">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                              cert.certificateStatus === "Issued"
                                ? "bg-cyan/15 text-cyan"
                                : "bg-red-500/15 text-red-300"
                            }`}
                          >
                            {cert.certificateStatus}
                          </span>
                          <h3 className="mt-2 text-base font-bold text-white">
                            {cert.programmeTitle}
                          </h3>
                          <p className="mt-1 font-mono text-xs text-white/70">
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
                            className="h-20 w-20 shrink-0 rounded-lg border border-white/15 bg-white p-1"
                          />
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 p-4">
                        {cert.certificateStatus === "Issued" && (
                          <button
                            type="button"
                            onClick={() => handleDownloadCertificate(cert._id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-electric px-3.5 py-2 text-xs font-semibold text-white"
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
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-white/85 hover:bg-white/5"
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
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-cyan hover:bg-white/5"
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
            <div className="grid gap-6 lg:grid-cols-[0.7fr_1.3fr]">
              <div className="portal-card flex flex-col items-center p-7 text-center">
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-electric to-cyan text-2xl font-extrabold text-white">
                  {initials(user?.fullName)}
                </span>
                <h2 className="mt-4 text-lg font-bold text-white">
                  {user?.fullName}
                </h2>
                {user?.email && (
                  <p className="mt-1 inline-flex items-center gap-1.5 break-all text-xs text-white/55">
                    <Mail
                      className="h-3.5 w-3.5 shrink-0 text-cyan"
                      aria-hidden="true"
                    />
                    {user.email}
                  </p>
                )}
                <dl className="mt-6 w-full space-y-3 border-t border-white/10 pt-5 text-left text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-white/45">Student ID</dt>
                    <dd className="font-mono font-bold text-cyan">
                      {profile?.studentId}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-white/45">Programme</dt>
                    <dd className="text-right font-semibold text-white">
                      {programmeTitle}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-white/45">Status</dt>
                    <dd className="font-semibold capitalize text-cyan">
                      {statusLabel(profile?.internshipStatus)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="portal-card p-6">
                <SectionTitle icon={User} title="Personal & academic details" />
                <form onSubmit={handleProfileUpdate} className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-semibold text-white/75">
                        Phone
                      </label>
                      <input
                        type="text"
                        value={profileForm.phone}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            phone: e.target.value,
                          }))
                        }
                        className="mt-1 w-full portal-input px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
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
                        className="mt-1 w-full portal-input px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                  <div>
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
                      className="mt-1 w-full portal-input px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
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
                      className="mt-1 w-full portal-input px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  {profileMsg && (
                    <p className="text-xs font-semibold text-cyan">
                      {profileMsg}
                    </p>
                  )}
                  <button type="submit" className="portal-btn-primary">
                    Save changes
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {taskModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            onClick={() => setTaskModal(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <form
            onSubmit={handleTaskSubmit}
            className="relative z-10 w-full max-w-md space-y-4 portal-modal p-6"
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
                className="mt-1 w-full portal-input px-3 py-2 text-sm"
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
                className="mt-1 w-full portal-input px-3 py-2 text-sm"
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
                className="mt-1 w-full portal-input px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTaskModal(null)}
                className="portal-btn-ghost portal-btn-sm/80"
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
    </PortalShell>
  );
}
