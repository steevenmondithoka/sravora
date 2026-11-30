import { useCallback, useEffect, useState } from "react";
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
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PortalShell from "../components/layout/PortalShell.jsx";
import { PortalHero, ProgressRing } from "../components/ui/PortalUI.jsx";
import { apiRequest } from "../services/apiClient.js";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "progress", label: "Milestones & Tasks", icon: CheckSquare },
  { id: "certificates", label: "Certificates", icon: Award },
  { id: "profile", label: "My Profile", icon: User },
];

export default function StudentDashboard() {
  useSeo("Student Dashboard", "SRAVORA Technologies Student Portal.");
  const [activeTab, setActiveTab] = useState("overview");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState("");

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

  const profile = data?.profile;
  const progress = data?.progress;
  const milestones = data?.milestones || [];
  const tasks = data?.tasks || [];
  const certificates = data?.certificates || [];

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
        <div className="space-y-8">
          {activeTab === "overview" && (
            <>
              <PortalHero subtitle="Track your milestones, tasks and certificates in one place.">
                <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3 pr-5">
                  <ProgressRing
                    value={progress?.overallProgressPercentage ?? 0}
                    size={72}
                    stroke={8}
                    label="Overall progress"
                  />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/45">
                      Overall progress
                    </p>
                    <p className="text-sm font-semibold capitalize text-cyan">
                      {profile?.internshipStatus?.replace("_", " ") ||
                        "In progress"}
                    </p>
                  </div>
                </div>
              </PortalHero>
              <div className="portal-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="portal-card p-5">
                  <p className="portal-stat-label">Student ID</p>
                  <p className="mt-2 font-mono text-lg font-extrabold text-cyan">
                    {profile?.studentId}
                  </p>
                </div>
                <div className="portal-card p-5">
                  <p className="portal-stat-label">Internship Domain</p>
                  <p className="mt-2 text-lg font-bold text-white">
                    {profile?.internshipDomain}
                  </p>
                </div>
                <div className="portal-card p-5">
                  <p className="portal-stat-label">Overall Progress</p>
                  <p className="mt-2 text-lg font-extrabold text-white">
                    {progress?.overallProgressPercentage ?? 0}%
                  </p>
                </div>
                <div className="portal-card p-5">
                  <p className="portal-stat-label">Status</p>
                  <p className="mt-2 text-lg font-bold capitalize text-cyan">
                    {profile?.internshipStatus?.replace("_", " ")}
                  </p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="portal-card p-6">
                  <h2 className="text-base font-bold text-white">
                    Internship Details
                  </h2>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2">
                      <dt className="text-white/50">Programme</dt>
                      <dd className="font-semibold text-white">
                        {profile?.internshipProgramme?.title ||
                          `${profile?.internshipDomain} Programme`}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2">
                      <dt className="text-white/50">Assigned Mentor</dt>
                      <dd className="font-semibold text-white">
                        {profile?.assignedMentor?.fullName || "To be assigned"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2">
                      <dt className="text-white/50">Start Date</dt>
                      <dd className="text-white/85">
                        {profile?.startDate
                          ? new Date(profile.startDate).toLocaleDateString()
                          : "To be announced"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-white/50">End Date</dt>
                      <dd className="text-white/85">
                        {profile?.endDate
                          ? new Date(profile.endDate).toLocaleDateString()
                          : "To be announced"}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="portal-card p-6">
                  <h2 className="text-base font-bold text-white">
                    Progress Summary
                  </h2>
                  <div className="mt-4">
                    <div className="flex justify-between text-xs font-semibold text-white/70">
                      <span>Completion</span>
                      <span>{progress?.overallProgressPercentage ?? 0}%</span>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-electric to-cyan transition-all"
                        style={{
                          width: `${progress?.overallProgressPercentage ?? 0}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 text-center text-sm">
                    <div className="portal-inset p-3">
                      <p className="text-xl font-extrabold text-cyan">
                        {progress?.completedMilestones ?? 0}
                      </p>
                      <p className="text-xs text-white/50">
                        Completed Milestones
                      </p>
                    </div>
                    <div className="portal-inset p-3">
                      <p className="text-xl font-extrabold text-white">
                        {progress?.pendingMilestones ?? 0}
                      </p>
                      <p className="text-xs text-white/50">
                        Pending Milestones
                      </p>
                    </div>
                  </div>
                  {progress?.adminFeedback && (
                    <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-white/75">
                      <strong className="text-cyan">Feedback:</strong>{" "}
                      {progress.adminFeedback}
                    </p>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === "progress" && (
            <div className="grid gap-8 lg:grid-cols-2">
              <div className="portal-card p-6">
                <h2 className="text-lg font-bold text-white">Milestones</h2>
                {milestones.length === 0 ? (
                  <p className="mt-4 text-sm text-white/55">
                    No milestones assigned yet.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {milestones.map((m) => (
                      <li key={m._id} className="portal-inset p-4">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-semibold text-white">{m.title}</p>
                          <span className="portal-pill">
                            {m.status.replace("_", " ")}
                          </span>
                        </div>
                        {m.description && (
                          <p className="mt-1.5 text-xs text-white/60">
                            {m.description}
                          </p>
                        )}
                        {m.feedback && (
                          <p className="mt-2 text-xs text-cyan/90">
                            Mentor feedback: {m.feedback}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="portal-card p-6">
                <h2 className="text-lg font-bold text-white">Assigned Tasks</h2>
                {tasks.length === 0 ? (
                  <p className="mt-4 text-sm text-white/55">
                    No tasks assigned yet.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {tasks.map((t) => (
                      <li key={t._id} className="portal-inset p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-white">
                              {t.title}
                            </p>
                            <p className="mt-1 text-xs text-white/50">
                              Priority: {t.priority} · Status:{" "}
                              {t.status.replace("_", " ")}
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
                              className="portal-btn-primary portal-btn-xs"
                            >
                              Update
                            </button>
                          )}
                        </div>
                        {t.description && (
                          <p className="mt-2 text-xs text-white/65">
                            {t.description}
                          </p>
                        )}
                        {t.reviewComments && (
                          <p className="mt-2 text-xs text-cyan">
                            Review: {t.reviewComments}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === "certificates" && (
            <div className="portal-card p-6">
              <h2 className="text-lg font-bold text-white">
                Official Certificates
              </h2>
              {certificates.length === 0 ? (
                <p className="mt-4 text-sm text-white/60">
                  No certificates have been issued to your account yet.
                  Certificates are issued manually after internship completion
                  approval.
                </p>
              ) : (
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  {certificates.map((cert) => (
                    <div key={cert._id} className="portal-inset p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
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
                            Issued:{" "}
                            {new Date(cert.issueDate).toLocaleDateString()}
                          </p>
                        </div>
                        {cert.qrCodeDataUrl && (
                          <img
                            src={cert.qrCodeDataUrl}
                            alt={`QR code for ${cert.certificateId}`}
                            className="h-20 w-20 rounded-lg border border-white/15 bg-white p-1"
                          />
                        )}
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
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
                          to={`/verify-certificate?id=${encodeURIComponent(
                            cert.certificateId,
                          )}`}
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
            <div className="max-w-xl portal-card p-6">
              <h2 className="text-lg font-bold text-white">
                Personal &amp; Academic Details
              </h2>
              <form onSubmit={handleProfileUpdate} className="mt-5 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-white/75">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="mt-1 w-full portal-input px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-white/75">
                    College / University
                  </label>
                  <input
                    type="text"
                    value={profileForm.college}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, college: e.target.value }))
                    }
                    className="mt-1 w-full portal-input px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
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
                  <div>
                    <label className="text-xs font-semibold text-white/75">
                      Academic Year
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
