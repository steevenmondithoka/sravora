import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Camera,
  Phone,
  Building2,
  BookOpen,
  Hash,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PortalShell from "../components/layout/PortalShell.jsx";
import { ProgressRing } from "../components/ui/PortalUI.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/apiClient.js";

/* Existing backend route: POST /api/auth/me/avatar (multipart field "avatar"),
   DELETE /api/auth/me/avatar to remove. Max 5 MB, PNG / JPG / JPEG / WEBP. */
const AVATAR_ENDPOINT = "/auth/me/avatar";
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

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

const TONE = {
  electric: { icon: "bg-electric/15 text-[#9fb0ff]", bar: "bg-electric" },
  cyan: { icon: "bg-cyan/15 text-cyan", bar: "bg-cyan" },
  amber: { icon: "bg-amber-400/15 text-amber-300", bar: "bg-amber-400" },
  rose: { icon: "bg-rose-400/15 text-rose-300", bar: "bg-rose-400" },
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

const percent = (done, total) =>
  total > 0 ? Math.round((done / total) * 100) : 0;

function Avatar({ src, name, className = "h-12 w-12 text-sm" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-electric to-cyan font-extrabold text-white ${className}`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name ? `${name} profile photo` : "Profile photo"}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}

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

function CountPill({ children }) {
  return (
    <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs font-bold text-white/70">
      {children}
    </span>
  );
}

function StatTile({ icon: Icon, label, value, sub, pct = null, tone }) {
  const t = TONE[tone] || TONE.electric;
  return (
    <div className="portal-card relative min-w-0 overflow-hidden p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-semibold text-white/55">{label}</p>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.icon}`}
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-extrabold leading-none text-white sm:text-3xl">
        {value}
      </p>
      <p className="mt-1.5 truncate text-xs text-white/45">{sub}</p>
      {pct !== null && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-700 ${t.bar}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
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

function FieldLabel({ icon: Icon, children }) {
  return (
    <label className="flex items-center gap-1.5 text-xs font-semibold text-white/75">
      <Icon className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
      {children}
    </label>
  );
}

export default function StudentDashboard() {
  useSeo("Student Dashboard", "SRAVORA Technologies Student Portal.");
  const { user, refreshUser } = useAuth();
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

  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState({ type: "", text: "" });
  const fileInputRef = useRef(null);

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

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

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

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.(png|jpe?g|webp)$/i.test(file.name)) {
      setAvatarMsg({
        type: "error",
        text: "Please upload a PNG, JPG, JPEG, or WEBP image.",
      });
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setAvatarMsg({
        type: "error",
        text: "Profile picture must be 5 MB or smaller.",
      });
      return;
    }
    setAvatarMsg({ type: "", text: "" });
    setAvatarPreview(URL.createObjectURL(file));
    setAvatarUploading(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      await apiRequest(AVATAR_ENDPOINT, {
        method: "POST",
        body: formData,
        isFormData: true,
      });
      await refreshUser();
      setAvatarPreview("");
      setAvatarMsg({ type: "success", text: "Profile photo updated." });
    } catch (err) {
      setAvatarPreview("");
      setAvatarMsg({
        type: "error",
        text: err.userMessage || "Could not upload photo. Try again.",
      });
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarMsg({ type: "", text: "" });
    setAvatarUploading(true);
    try {
      await apiRequest(AVATAR_ENDPOINT, { method: "DELETE" });
      await refreshUser();
      setAvatarPreview("");
      setAvatarMsg({ type: "success", text: "Profile photo removed." });
    } catch (err) {
      setAvatarMsg({
        type: "error",
        text: err.userMessage || "Could not remove photo. Try again.",
      });
    } finally {
      setAvatarUploading(false);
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
  const issuedCerts = certificates.filter(
    (c) => c.certificateStatus === "Issued",
  ).length;

  const avatarUrl = avatarPreview || user?.avatarUrl || "";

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

  const taskCounts = useMemo(
    () => ({
      all: tasks.length,
      todo: tasks.filter((t) => TODO_STATUSES.includes(t.status)).length,
      submitted: tasks.filter((t) => t.status === "submitted").length,
      completed: tasks.filter((t) => t.status === "completed").length,
    }),
    [tasks],
  );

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

  const profileFields = [
    profileForm.phone,
    profileForm.college,
    profileForm.degree,
    profileForm.academicYear,
  ];
  const profileComplete = percent(
    profileFields.filter((v) => String(v || "").trim()).length,
    profileFields.length,
  );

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
              {/* ---------- Welcome banner ---------- */}
              <div className="portal-card relative overflow-hidden p-4 sm:p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-electric/25 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-cyan/10 blur-3xl"
                />
                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    <Avatar
                      src={avatarUrl}
                      name={user?.fullName}
                      className="h-16 w-16 text-xl ring-2 ring-white/15 sm:h-20 sm:w-20 sm:text-2xl"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white/50">
                        Welcome back
                      </p>
                      <h1 className="break-words text-xl font-extrabold leading-tight text-white sm:text-2xl">
                        {user?.fullName || "Student"}
                      </h1>
                      <p className="mt-1 break-words text-xs text-cyan sm:text-sm">
                        {programmeTitle}
                      </p>
                      {profile?.studentId && (
                        <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white/70">
                          <Hash className="h-3 w-3" aria-hidden="true" />
                          {profile.studentId}
                        </span>
                      )}
                    </div>
                  </div>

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
                        {statusLabel(profile?.internshipStatus) ||
                          "In progress"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ---------- Stat tiles ---------- */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatTile
                  icon={LayoutDashboard}
                  label="Overall progress"
                  value={`${pct}%`}
                  sub="of your programme"
                  pct={pct}
                  tone="electric"
                />
                <StatTile
                  icon={Flag}
                  label="Milestones"
                  value={`${completedMilestones}/${milestones.length}`}
                  sub="completed"
                  pct={percent(completedMilestones, milestones.length)}
                  tone="cyan"
                />
                <StatTile
                  icon={ListChecks}
                  label="Tasks done"
                  value={`${tasksDone}/${tasks.length}`}
                  sub={`${taskCounts.todo} still to do`}
                  pct={percent(tasksDone, tasks.length)}
                  tone="amber"
                />
                <StatTile
                  icon={Award}
                  label="Certificates"
                  value={certificates.length}
                  sub={
                    certificates.length === 0
                      ? "none issued yet"
                      : `${issuedCerts} issued`
                  }
                  pct={
                    certificates.length > 0
                      ? percent(issuedCerts, certificates.length)
                      : null
                  }
                  tone="rose"
                />
              </div>

              <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-2">
                {/* ---------- Internship card ---------- */}
                <div className="portal-card min-w-0 p-4 sm:p-6">
                  <SectionTitle icon={GraduationCap} title="Your internship" />

                  <div className="mt-5 rounded-2xl border border-white/10 bg-gradient-to-br from-electric/15 via-white/[0.03] to-cyan/10 p-4">
                    <div className="flex items-center gap-3.5">
                      <Avatar
                        name={mentorName || "M"}
                        className="h-14 w-14 text-base shadow-lg"
                      />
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
            <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="portal-card min-w-0 p-4 sm:p-6">
                <SectionTitle
                  icon={Flag}
                  title="Milestones"
                  action={
                    milestones.length > 0 && (
                      <CountPill>
                        {completedMilestones}/{milestones.length}
                      </CountPill>
                    )
                  }
                />
                {milestones.length > 0 && (
                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-electric to-cyan transition-all duration-700"
                      style={{
                        width: `${percent(completedMilestones, milestones.length)}%`,
                      }}
                    />
                  </div>
                )}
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
                <SectionTitle
                  icon={ListChecks}
                  title="Assigned tasks"
                  action={
                    tasks.length > 0 && (
                      <CountPill>
                        {tasksDone}/{tasks.length}
                      </CountPill>
                    )
                  }
                />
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
                        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          taskFilter === id
                            ? "border-electric bg-electric text-white"
                            : "border-white/15 text-white/60 hover:border-white/35 hover:text-white"
                        }`}
                      >
                        <span>{label}</span>
                        <span
                          className={`rounded-full px-1.5 text-[10px] ${
                            taskFilter === id ? "bg-white/20" : "bg-white/10"
                          }`}
                        >
                          {taskCounts[id]}
                        </span>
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
              <SectionTitle
                icon={Award}
                title="Official certificates"
                action={
                  certificates.length > 0 && (
                    <CountPill>{certificates.length}</CountPill>
                  )
                }
              />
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
            <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-[0.8fr_1.2fr]">
              {/* ---------- Identity card with photo upload ---------- */}
              <div className="portal-card min-w-0 overflow-hidden">
                <div className="h-24 bg-gradient-to-r from-electric/60 via-electric/25 to-cyan/50 sm:h-28" />
                <div className="-mt-12 flex flex-col items-center px-5 pb-6 text-center sm:px-7">
                  <div className="relative">
                    <Avatar
                      src={avatarUrl}
                      name={user?.fullName}
                      className="h-24 w-24 text-3xl ring-4 ring-[#0a0f1c]"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={avatarUploading}
                      aria-label="Change profile photo"
                      className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#0a0f1c] bg-electric text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
                    >
                      {avatarUploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Camera className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </div>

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

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={avatarUploading}
                    className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white/85 transition hover:bg-white/5 disabled:opacity-60"
                  >
                    <Camera className="h-3.5 w-3.5 text-cyan" />
                    <span>
                      {avatarUploading ? "Uploading…" : "Upload new photo"}
                    </span>
                  </button>
                  {user?.avatarUrl && !avatarPreview && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      disabled={avatarUploading}
                      className="mt-2 text-xs font-semibold text-rose-300 hover:text-rose-200 disabled:opacity-60"
                    >
                      Remove photo
                    </button>
                  )}
                  <p className="mt-2 text-[11px] text-white/40">
                    JPG, PNG or WebP · up to 5 MB
                  </p>
                  {avatarMsg.text && (
                    <p
                      role="status"
                      className={`mt-2 break-words text-xs font-semibold ${
                        avatarMsg.type === "error"
                          ? "text-rose-300"
                          : "text-emerald-300"
                      }`}
                    >
                      {avatarMsg.text}
                    </p>
                  )}

                  <div className="mt-6 w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-semibold text-white/70">
                        Profile completeness
                      </span>
                      <span className="font-bold text-cyan">
                        {profileComplete}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-electric to-cyan transition-all duration-500"
                        style={{ width: `${profileComplete}%` }}
                      />
                    </div>
                  </div>

                  <dl className="mt-5 w-full space-y-3 border-t border-white/10 pt-5 text-left text-sm">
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
              </div>

              {/* ---------- Details form ---------- */}
              <div className="portal-card min-w-0 p-4 sm:p-6">
                <SectionTitle icon={User} title="Personal & academic details" />
                <p className="mt-2 text-xs text-white/50">
                  Keep these up to date so your mentor and the team can reach
                  you.
                </p>
                <form onSubmit={handleProfileUpdate} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="min-w-0 space-y-1">
                      <FieldLabel icon={Phone}>Phone</FieldLabel>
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
                        className="w-full portal-input px-3.5 py-2.5 text-base sm:text-sm"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <FieldLabel icon={CalendarDays}>Academic year</FieldLabel>
                      <input
                        type="text"
                        value={profileForm.academicYear}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            academicYear: e.target.value,
                          }))
                        }
                        className="w-full portal-input px-3.5 py-2.5 text-base sm:text-sm"
                      />
                    </div>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <FieldLabel icon={Building2}>
                      College / University
                    </FieldLabel>
                    <input
                      type="text"
                      value={profileForm.college}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          college: e.target.value,
                        }))
                      }
                      className="w-full portal-input px-3.5 py-2.5 text-base sm:text-sm"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <FieldLabel icon={BookOpen}>Degree</FieldLabel>
                    <input
                      type="text"
                      value={profileForm.degree}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          degree: e.target.value,
                        }))
                      }
                      className="w-full portal-input px-3.5 py-2.5 text-base sm:text-sm"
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
