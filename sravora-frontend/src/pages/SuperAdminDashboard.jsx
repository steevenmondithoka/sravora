import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  Shield,
  GraduationCap,
  Users,
  ScrollText,
  Settings,
  QrCode,
  Upload,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PortalShell from "../components/layout/PortalShell.jsx";
import { apiRequest } from "../services/apiClient.js";

const ALL_PERMISSIONS = [
  "manage_students",
  "manage_employees",
  "manage_applications",
  "manage_internships",
  "manage_certificates",
  "manage_tasks",
  "manage_enquiries",
  "view_reports",
];

const tabs = [
  { id: "analytics", label: "Platform Analytics", icon: BarChart3 },
  { id: "admins", label: "Admin Accounts", icon: Shield },
  { id: "students", label: "All Students", icon: GraduationCap },
  { id: "employees", label: "All Employees", icon: Users },
  { id: "auditLogs", label: "Audit Logs", icon: ScrollText },
  { id: "settings", label: "Platform Settings", icon: Settings },
];

const inputCls =
  "mt-1 w-full rounded-xl border border-white/15 bg-[#05070C] px-3 py-2 text-sm text-white outline-none focus:border-electric";

const ALLOWED_SCANNER_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);
const MAX_SCANNER_BYTES = 5 * 1024 * 1024; // 5 MB (matches backend uploadMiddleware.js)

export default function SuperAdminDashboard() {
  useSeo("Super Admin Dashboard", "SRAVORA Technologies Super Admin Console.");
  const [activeTab, setActiveTab] = useState("analytics");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [analytics, setAnalytics] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [students, setStudents] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [settings, setSettings] = useState(null);
  const [newReferrer, setNewReferrer] = useState("");
  const [emailUsage, setEmailUsage] = useState(null);

  const [scannerFile, setScannerFile] = useState(null);
  const [scannerPreviewUrl, setScannerPreviewUrl] = useState("");
  const [uploadingScanner, setUploadingScanner] = useState(false);
  const scannerInputRef = useRef(null);

  const [newAdmin, setNewAdmin] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    permissions: [],
  });

  const [editAdmin, setEditAdmin] = useState(null);
  const [editPerms, setEditPerms] = useState([]);
  const [resetAdmin, setResetAdmin] = useState(null);
  const [resetPwd, setResetPwd] = useState("");

  const flash = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 4000);
  };

  useEffect(() => {
    if (!scannerFile) {
      setScannerPreviewUrl("");
      return undefined;
    }
    const objectUrl = URL.createObjectURL(scannerFile);
    setScannerPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [scannerFile]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (activeTab === "analytics") {
        const res = await apiRequest("/super-admin/analytics");
        setAnalytics(res.data);
      } else if (activeTab === "admins") {
        const res = await apiRequest("/super-admin/admins");
        setAdmins(res.data.admins || []);
      } else if (activeTab === "students") {
        const res = await apiRequest("/students");
        setStudents(res.data.students || []);
      } else if (activeTab === "employees") {
        const res = await apiRequest("/employees");
        setEmployees(res.data.employees || []);
      } else if (activeTab === "auditLogs") {
        const res = await apiRequest("/super-admin/audit-logs");
        setAuditLogs(res.data.logs || []);
      } else if (activeTab === "settings") {
        const res = await apiRequest("/super-admin/settings");
        setSettings(res.data.settings);
      }
    } catch (err) {
      setError(err.userMessage || "Failed to load Super Admin data.");
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Emails sent today vs the daily limit: loaded once, then refreshed every minute.
  useEffect(() => {
    let active = true;
    const loadUsage = async () => {
      try {
        const res = await apiRequest("/super-admin/email-usage");
        if (active) setEmailUsage(res.data.usage);
      } catch {
        // Silent: the counter is informational only.
      }
    };
    loadUsage();
    const id = setInterval(loadUsage, 60 * 1000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const toggleNewAdminPerm = (perm) => {
    setNewAdmin((p) => ({
      ...p,
      permissions: p.permissions.includes(perm)
        ? p.permissions.filter((x) => x !== perm)
        : [...p.permissions, perm],
    }));
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    try {
      await apiRequest("/super-admin/admins", {
        method: "POST",
        body: newAdmin,
      });
      setNewAdmin({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        permissions: [],
      });
      flash("Admin account created.");
      loadData();
    } catch (err) {
      alert(err.userMessage || "Could not create admin.");
    }
  };

  const handleToggleAdminStatus = async (admin) => {
    const nextStatus =
      admin.accountStatus === "active" ? "suspended" : "active";
    try {
      await apiRequest(`/super-admin/admins/${admin._id}/status`, {
        method: "PATCH",
        body: { accountStatus: nextStatus },
      });
      flash(`Admin status changed to ${nextStatus}.`);
      loadData();
    } catch (err) {
      alert(err.userMessage || "Could not change admin status.");
    }
  };

  const handleUpdateAdminPerms = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/super-admin/admins/${editAdmin._id}`, {
        method: "PATCH",
        body: { permissions: editPerms },
      });
      setEditAdmin(null);
      flash("Admin permissions updated.");
      loadData();
    } catch (err) {
      alert(err.userMessage || "Could not update permissions.");
    }
  };

  const handleResetAdminAccess = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/super-admin/admins/${resetAdmin._id}/reset-access`, {
        method: "POST",
        body: { newPassword: resetPwd },
      });
      setResetAdmin(null);
      setResetPwd("");
      flash("Admin access reset.");
    } catch (err) {
      alert(err.userMessage || "Could not reset access.");
    }
  };

  const handleDeleteAuditLog = async (log) => {
    if (
      !window.confirm(
        `Delete audit entry "${log.action}"? This cannot be undone.`,
      )
    ) {
      return;
    }
    try {
      await apiRequest(`/super-admin/audit-logs/${log._id}`, {
        method: "DELETE",
      });
      setAuditLogs((prev) => prev.filter((l) => l._id !== log._id));
      flash("Audit entry deleted.");
    } catch (err) {
      alert(err.userMessage || "Failed to delete audit entry.");
    }
  };

  const handleClearAuditLogs = async () => {
    if (
      !window.confirm(
        "Clear ALL audit logs? This permanently removes the whole activity trail and cannot be undone.",
      )
    ) {
      return;
    }
    try {
      const res = await apiRequest("/super-admin/audit-logs", {
        method: "DELETE",
      });
      flash(`Cleared ${res.data?.deletedCount ?? 0} audit entries.`);
      loadData();
    } catch (err) {
      alert(err.userMessage || "Failed to clear audit logs.");
    }
  };

  // Login OTP switch saves immediately (emergency control for the email limit).
  const handleToggleLoginOtp = async () => {
    const otpCurrentlyOn =
      (emailUsage?.loginOtpEnabled ?? settings?.loginOtpEnabled) !== false;
    const turnOn = !otpCurrentlyOn;
    const ok = window.confirm(
      turnOn
        ? "Turn login OTP verification back ON for students and mentors?"
        : "Turn login OTP verification OFF? Students and mentors will sign in with email and password only. Admins and Super Admins will still need an OTP.",
    );
    if (!ok) return;
    try {
      const res = await apiRequest("/super-admin/settings", {
        method: "PUT",
        body: { loginOtpEnabled: turnOn },
      });
      const nowOn = res?.data?.settings?.loginOtpEnabled ?? turnOn;
      setSettings((prev) => ({ ...(prev || {}), loginOtpEnabled: nowOn }));
      setEmailUsage((prev) =>
        prev ? { ...prev, loginOtpEnabled: nowOn } : prev,
      );
      flash(
        turnOn
          ? "Login OTP is now ON."
          : "Login OTP is now OFF for students and mentors.",
      );
    } catch (err) {
      alert(err.userMessage || "Could not update the login OTP setting.");
    }
  };

  // Referrer names save immediately (no need to press "Save Platform Settings").
  const saveReferrers = async (next) => {
    try {
      const res = await apiRequest("/super-admin/settings", {
        method: "PUT",
        body: { referrers: next },
      });
      setSettings((prev) => ({
        ...(prev || {}),
        referrers: res?.data?.settings?.referrers ?? next,
      }));
      return true;
    } catch (err) {
      alert(err.userMessage || "Could not update the referrer list.");
      return false;
    }
  };

  const handleAddReferrer = async () => {
    const name = newReferrer.trim().replace(/\s+/g, " ");
    if (!name) return;
    const current = settings?.referrers || [];
    if (current.some((n) => n.toLowerCase() === name.toLowerCase())) {
      alert("This referrer is already in the list.");
      return;
    }
    if (await saveReferrers([...current, name])) {
      setNewReferrer("");
      flash("Referrer added.");
    }
  };

  const handleRemoveReferrer = async (name) => {
    if (
      !window.confirm(
        `Remove "${name}" from the referrer list? Applications that already used this name keep it.`,
      )
    ) {
      return;
    }
    const next = (settings?.referrers || []).filter((n) => n !== name);
    if (await saveReferrers(next)) flash("Referrer removed.");
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest("/super-admin/settings", {
        method: "PUT",
        body: {
          companyName: settings.companyName,
          supportEmail: settings.supportEmail,
          supportPhone: settings.supportPhone,
          address: settings.address,
          publicDomain: settings.publicDomain,
          paymentScannerUrl: settings.paymentScannerUrl || "",
          paymentUpiId: settings.paymentUpiId || "",
          paymentAccountName: settings.paymentAccountName || "",
          paymentBankDetails: settings.paymentBankDetails || "",
          allowInternshipApplications: settings.allowInternshipApplications,
          allowContactEnquiries: settings.allowContactEnquiries,
          maintenanceMode: settings.maintenanceMode,
        },
      });
      if (res?.data?.settings) {
        setSettings(res.data.settings);
      }
      flash("Platform settings saved.");
    } catch (err) {
      alert(err.userMessage || "Could not save settings.");
    }
  };

  const handleScannerFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_SCANNER_TYPES.has(file.type)) {
      alert("Invalid file format. Please upload PNG, JPG, JPEG, or WEBP.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_SCANNER_BYTES) {
      alert("Bank scanner image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setScannerFile(file);
  };

  const handleUploadScanner = async () => {
    if (!scannerFile) {
      alert("Please select a scanner image first.");
      return;
    }
    setUploadingScanner(true);
    try {
      const formData = new FormData();
      formData.append("scanner", scannerFile);

      const res = await apiRequest("/super-admin/settings/scanner", {
        method: "POST",
        body: formData,
        isFormData: true,
      });

      if (res?.data?.settings) {
        setSettings((prev) => ({
          ...(prev || {}),
          paymentScannerUrl: res.data.settings.paymentScannerUrl,
          paymentScannerPublicId: res.data.settings.paymentScannerPublicId,
        }));
      }
      setScannerFile(null);
      if (scannerInputRef.current) {
        scannerInputRef.current.value = "";
      }
      flash("SRAVORA bank scanner image uploaded.");
    } catch (err) {
      alert(err.userMessage || "Could not upload bank scanner image.");
    } finally {
      setUploadingScanner(false);
    }
  };

  const handleRemoveScannerUrl = async () => {
    try {
      await apiRequest("/super-admin/settings", {
        method: "PUT",
        body: { paymentScannerUrl: "" },
      });
      setSettings((prev) => ({
        ...(prev || {}),
        paymentScannerUrl: "",
        paymentScannerPublicId: "",
      }));
      setScannerFile(null);
      if (scannerInputRef.current) {
        scannerInputRef.current.value = "";
      }
      flash("Payment scanner image removed.");
    } catch (err) {
      alert(err.userMessage || "Could not remove scanner image.");
    }
  };

  return (
    <PortalShell
      roleLabel="Super Admin Console"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0A0F1C] px-5 py-3.5">
        <p className="text-xs text-white/65">
          Need day-to-day operational tools (applications, progress updates,
          certificate issuance)?
        </p>
        <Link
          to="/admin/dashboard"
          className="inline-flex items-center gap-1.5 rounded-lg bg-electric px-3.5 py-1.5 text-xs font-semibold text-white"
        >
          <span>Open Operations Workspace</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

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

      {emailUsage &&
        (() => {
          const { sent, limit, percent, level, remaining } = emailUsage;
          const otpOn = emailUsage.loginOtpEnabled !== false;
          const tones = {
            ok: {
              box: "border-white/10 bg-[#0A0F1C]",
              bar: "bg-cyan",
              text: "text-cyan",
            },
            warning: {
              box: "border-amber-400/40 bg-amber-400/10",
              bar: "bg-amber-400",
              text: "text-amber-300",
            },
            critical: {
              box: "border-orange-500/50 bg-orange-500/10",
              bar: "bg-orange-500",
              text: "text-orange-300",
            },
            limit_reached: {
              box: "border-red-500/50 bg-red-500/10",
              bar: "bg-red-500",
              text: "text-red-300",
            },
          };
          const tone = tones[level] || tones.ok;
          const messages = {
            ok: "Email usage is normal. The count resets every day.",
            warning: `Getting close to the daily email limit (${remaining} left). If it keeps rising, consider turning OFF Login OTP for students and mentors.`,
            critical: `Almost out of emails today (only ${remaining} left). Turn OFF Login OTP now so students and mentors can still sign in.`,
            limit_reached:
              "Daily email limit reached. New emails, including login OTPs, may not be delivered until it resets. Turn OFF Login OTP so students and mentors can still sign in.",
          };
          return (
            <div className={`mb-6 rounded-2xl border px-5 py-4 ${tone.box}`}>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-white/55">
                    Emails sent today
                  </p>
                  <p className={`mt-1 text-2xl font-extrabold ${tone.text}`}>
                    {sent}{" "}
                    <span className="text-base font-semibold text-white/55">
                      / {limit}
                    </span>
                  </p>
                </div>
                <p className="text-xs text-white/50">
                  Counted by this website (day: {emailUsage.day},{" "}
                  {emailUsage.timezone}). Your email provider&rsquo;s own count
                  may differ slightly.
                </p>
              </div>

              <div
                className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={limit}
                aria-valuenow={sent}
                aria-label="Emails sent today"
              >
                <div
                  className={`h-full rounded-full transition-all ${tone.bar}`}
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p
                  className={`flex min-w-0 items-start gap-2 text-sm ${
                    level === "ok" ? "text-white/65" : tone.text
                  }`}
                >
                  {level !== "ok" && (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>{messages[level] || messages.ok}</span>
                </p>
                {level !== "ok" &&
                  (otpOn ? (
                    <button
                      type="button"
                      onClick={handleToggleLoginOtp}
                      className="shrink-0 rounded-lg bg-electric px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      Turn OFF Login OTP
                    </button>
                  ) : (
                    <span className="shrink-0 rounded-lg border border-amber-400/40 px-3 py-1.5 text-xs font-semibold text-amber-300">
                      Login OTP is OFF for students and mentors
                    </span>
                  ))}
              </div>
            </div>
          );
        })()}

      {loading ? (
        <div className="flex items-center gap-3 py-16 text-sm text-white/65">
          <Loader2 className="h-5 w-5 animate-spin text-cyan" />
          <span>Loading platform console…</span>
        </div>
      ) : (
        <>
          {activeTab === "analytics" && analytics && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  ["Total Students", analytics.metrics.totalStudents],
                  ["Total Employees", analytics.metrics.totalEmployees],
                  ["Total Admins", analytics.metrics.totalAdmins],
                  ["Active Internships", analytics.metrics.activeInternships],
                  [
                    "Pending Applications",
                    analytics.metrics.pendingApplications,
                  ],
                  [
                    "Completed Internships",
                    analytics.metrics.completedInternships,
                  ],
                  ["Certificates Issued", analytics.metrics.certificatesIssued],
                  [
                    "Certificates Revoked",
                    analytics.metrics.certificatesRevoked,
                  ],
                  ["Contact Enquiries", analytics.metrics.contactEnquiries],
                  ["Active Admins", analytics.metrics.activeAdmins],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/45">
                      {label}
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-white">
                      {val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-6">
                <h2 className="text-base font-bold text-white">
                  Recent Platform Activity
                </h2>
                <ul className="mt-4 divide-y divide-white/[0.06] text-xs">
                  {(analytics.recentEvents || []).map((ev) => (
                    <li
                      key={ev._id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div>
                        <span className="font-mono font-bold text-cyan">
                          {ev.action}
                        </span>{" "}
                        <span className="text-white/65">
                          by {ev.actor?.fullName || "System"} ({ev.actorRole})
                        </span>
                      </div>
                      <span className="text-white/45">
                        {new Date(ev.createdAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === "admins" && (
            <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
              <form
                onSubmit={handleCreateAdmin}
                className="space-y-4 rounded-2xl border border-white/10 bg-[#0A0F1C] p-6"
              >
                <h2 className="text-lg font-bold text-white">
                  Create Admin Account
                </h2>
                <input
                  required
                  placeholder="Full name"
                  value={newAdmin.fullName}
                  onChange={(e) =>
                    setNewAdmin((p) => ({ ...p, fullName: e.target.value }))
                  }
                  className={inputCls}
                />
                <input
                  required
                  type="email"
                  placeholder="Email address"
                  value={newAdmin.email}
                  onChange={(e) =>
                    setNewAdmin((p) => ({ ...p, email: e.target.value }))
                  }
                  className={inputCls}
                />
                <input
                  placeholder="Phone"
                  value={newAdmin.phone}
                  onChange={(e) =>
                    setNewAdmin((p) => ({ ...p, phone: e.target.value }))
                  }
                  className={inputCls}
                />
                <input
                  required
                  type="password"
                  placeholder="Password (8+ chars, upper, lower, number)"
                  value={newAdmin.password}
                  onChange={(e) =>
                    setNewAdmin((p) => ({ ...p, password: e.target.value }))
                  }
                  className={inputCls}
                />
                <div>
                  <p className="text-xs font-semibold text-white/75">
                    Assign Permissions
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {ALL_PERMISSIONS.map((perm) => (
                      <label
                        key={perm}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-[#05070C] px-2.5 py-2 text-xs text-white/80"
                      >
                        <input
                          type="checkbox"
                          checked={newAdmin.permissions.includes(perm)}
                          onChange={() => toggleNewAdminPerm(perm)}
                        />
                        <span>{perm}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Create Admin
                </button>
              </form>

              <div className="space-y-3">
                {admins.map((adm) => (
                  <div
                    key={adm._id}
                    className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            adm.accountStatus === "active"
                              ? "bg-cyan/15 text-cyan"
                              : "bg-red-500/15 text-red-300"
                          }`}
                        >
                          {adm.accountStatus}
                        </span>
                        <h3 className="mt-1.5 font-bold text-white">
                          {adm.fullName}
                        </h3>
                        <p className="text-xs text-white/60">{adm.email}</p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {(adm.permissions || []).map((p) => (
                            <span
                              key={p}
                              className="rounded bg-white/[0.06] px-2 py-0.5 text-[10px] text-white/75"
                            >
                              {p}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditAdmin(adm);
                            setEditPerms(adm.permissions || []);
                          }}
                          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-white"
                        >
                          Permissions
                        </button>
                        <button
                          type="button"
                          onClick={() => setResetAdmin(adm)}
                          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-white"
                        >
                          Reset Access
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleAdminStatus(adm)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                            adm.accountStatus === "active"
                              ? "bg-red-500/15 text-red-200"
                              : "bg-cyan/15 text-cyan"
                          }`}
                        >
                          {adm.accountStatus === "active"
                            ? "Suspend"
                            : "Activate"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {admins.length === 0 && (
                  <p className="text-sm text-white/55">
                    No admin accounts created yet.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === "students" && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {students.map((stu) => (
                <div
                  key={stu._id}
                  className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                >
                  <p className="font-mono text-xs font-bold text-cyan">
                    {stu.studentId} · {stu.internshipStatus}
                  </p>
                  <h3 className="mt-1 font-bold text-white">{stu.fullName}</h3>
                  <p className="text-xs text-white/60">{stu.email}</p>
                  <p className="mt-1 text-xs text-white/75">
                    Domain: {stu.internshipDomain}
                  </p>
                </div>
              ))}
              {students.length === 0 && (
                <p className="text-sm text-white/55">No students yet.</p>
              )}
            </div>
          )}

          {activeTab === "employees" && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {employees.map((emp) => (
                <div
                  key={emp._id}
                  className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5"
                >
                  <p className="font-mono text-xs font-bold text-cyan">
                    {emp.employeeId} · {emp.department}
                  </p>
                  <h3 className="mt-1 font-bold text-white">{emp.fullName}</h3>
                  <p className="text-xs text-white/60">
                    {emp.designation} · {emp.email}
                  </p>
                </div>
              ))}
              {employees.length === 0 && (
                <p className="text-sm text-white/55">No employees yet.</p>
              )}
            </div>
          )}

          {activeTab === "auditLogs" && (
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0A0F1C] p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-white/55">
                  {auditLogs.length}{" "}
                  {auditLogs.length === 1 ? "entry" : "entries"} shown
                </p>
                <button
                  type="button"
                  onClick={handleClearAuditLogs}
                  disabled={auditLogs.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 transition hover:bg-red-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear all</span>
                </button>
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-white/50">
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Actor</th>
                    <th className="py-2 pr-4">Target</th>
                    <th className="py-2 pr-4">Timestamp</th>
                    <th className="py-2 text-right">
                      <span className="sr-only">Delete</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {auditLogs.map((log) => (
                    <tr key={log._id}>
                      <td className="py-3 pr-4 font-mono font-bold text-cyan">
                        {log.action}
                      </td>
                      <td className="py-3 pr-4 text-white/80">
                        {log.actor?.fullName || "System"} ({log.actorRole})
                      </td>
                      <td className="py-3 pr-4 text-white/60">
                        {log.targetType} {log.targetId}
                      </td>
                      <td className="py-3 pr-4 text-white/45">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteAuditLog(log)}
                          className="rounded-lg bg-red-500/15 p-1.5 text-red-200 hover:bg-red-500/25"
                          title="Delete this entry"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {auditLogs.length === 0 && !loading && (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-white/45"
                      >
                        No audit entries.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "settings" && settings && (
            <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
              <form
                onSubmit={handleSaveSettings}
                className="space-y-5 rounded-2xl border border-white/10 bg-[#0A0F1C] p-6"
              >
                <h2 className="text-lg font-bold text-white">
                  Platform Settings
                </h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs text-white/75">
                      Company Name
                    </label>
                    <input
                      value={settings.companyName || ""}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          companyName: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/75">
                      Support Email
                    </label>
                    <input
                      value={settings.supportEmail || ""}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          supportEmail: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs text-white/75">
                      Support Phone
                    </label>
                    <input
                      value={settings.supportPhone || ""}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          supportPhone: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/75">
                      Public Domain (for QR verification links)
                    </label>
                    <input
                      placeholder="https://sravora.com"
                      value={settings.publicDomain || ""}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          publicDomain: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-white/75">Address</label>
                  <input
                    value={settings.address || ""}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, address: e.target.value }))
                    }
                    className={inputCls}
                  />
                </div>

                <div className="border-t border-white/10 pt-5">
                  <h3 className="text-sm font-bold text-white">
                    Payment &amp; Bank Details
                  </h3>
                  <p className="mt-0.5 text-xs text-white/55">
                    Shown on the internship application payment step. If no
                    scanner image is uploaded, a UPI QR code is auto-generated
                    from your UPI ID.
                  </p>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-white/75">
                        Payment UPI ID
                      </label>
                      <input
                        placeholder="sravora@upi"
                        value={settings.paymentUpiId || ""}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            paymentUpiId: e.target.value,
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-white/75">
                        Account / Payee Name
                      </label>
                      <input
                        placeholder="SRAVORA Technologies"
                        value={settings.paymentAccountName || ""}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            paymentAccountName: e.target.value,
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="text-xs text-white/75">
                      Bank Scanner Image URL (auto-filled on upload)
                    </label>
                    <input
                      placeholder="https://res.cloudinary.com/..."
                      value={settings.paymentScannerUrl || ""}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          paymentScannerUrl: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>

                  <div className="mt-4">
                    <label className="text-xs text-white/75">
                      Bank Transfer Details (optional)
                    </label>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      placeholder="Bank Name, Account Number, IFSC Code, Branch..."
                      value={settings.paymentBankDetails || ""}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          paymentBankDetails: e.target.value,
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="space-y-2 border-t border-white/10 pt-4 text-sm text-white/85">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.allowInternshipApplications)}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          allowInternshipApplications: e.target.checked,
                        }))
                      }
                    />
                    <span>Allow Internship Applications</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.allowContactEnquiries)}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          allowContactEnquiries: e.target.checked,
                        }))
                      }
                    />
                    <span>Allow Website Contact Enquiries</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.maintenanceMode)}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          maintenanceMode: e.target.checked,
                        }))
                      }
                    />
                    <span>Maintenance Mode</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Save Platform Settings
                </button>
              </form>

              {/* Payment Scanner Upload Card */}
              <div className="h-fit space-y-4 rounded-2xl border border-white/10 bg-[#0A0F1C] p-6">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Payment Bank Scanner Upload
                  </h2>
                  <p className="mt-1 text-xs text-white/60">
                    Upload your official UPI / Bank QR scanner image (PNG, JPG,
                    JPEG, or WEBP · max 5 MB).
                  </p>
                </div>

                <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-[#05070C] p-5 text-center">
                  {scannerPreviewUrl || settings.paymentScannerUrl ? (
                    <img
                      src={scannerPreviewUrl || settings.paymentScannerUrl}
                      alt="SRAVORA Bank Payment Scanner"
                      className="h-56 w-56 rounded-xl border border-white/10 bg-white object-contain p-2"
                    />
                  ) : (
                    <div className="flex h-56 w-56 flex-col items-center justify-center rounded-xl border border-dashed border-white/15 text-white/40">
                      <QrCode className="h-10 w-10" />
                      <span className="mt-2 text-xs">
                        No scanner image uploaded
                      </span>
                    </div>
                  )}

                  {scannerFile && (
                    <p className="mt-3 text-xs font-medium text-cyan">
                      Ready to upload: {scannerFile.name}
                    </p>
                  )}
                </div>

                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-[#05070C] px-4 py-4 text-center transition hover:border-cyan/60">
                  <Upload className="h-5 w-5 text-cyan" />
                  <span className="text-xs font-medium text-white/80">
                    Choose Scanner Image
                  </span>
                  <input
                    ref={scannerInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                    onChange={handleScannerFileChange}
                    className="hidden"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!scannerFile || uploadingScanner}
                    onClick={handleUploadScanner}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-electric px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {uploadingScanner ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Uploading…</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" />
                        <span>Upload Scanner</span>
                      </>
                    )}
                  </button>

                  {settings.paymentScannerUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveScannerUrl}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Login OTP switch */}
              <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0A0F1C] p-6 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-white">
                      Login OTP verification
                    </h2>
                    <p className="mt-1 text-xs text-white/60">
                      Use this if the daily email limit (Brevo free plan: 300
                      emails/day) is almost used up. When OFF, students and
                      mentors sign in with email and password only. Admins and
                      Super Admins always need an OTP. Changes apply
                      immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.loginOtpEnabled !== false}
                    aria-label="Login OTP verification"
                    onClick={handleToggleLoginOtp}
                    className={`relative h-7 w-14 shrink-0 rounded-full transition ${
                      settings.loginOtpEnabled !== false
                        ? "bg-cyan"
                        : "bg-white/20"
                    }`}
                  >
                    <span
                      className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${
                        settings.loginOtpEnabled !== false ? "left-8" : "left-1"
                      }`}
                    />
                  </button>
                </div>
                <p
                  className={`text-xs font-semibold ${
                    settings.loginOtpEnabled !== false
                      ? "text-cyan"
                      : "text-amber-300"
                  }`}
                >
                  {settings.loginOtpEnabled !== false
                    ? "ON: everyone gets an emailed OTP (students and mentors can tick “Remember this device” to skip it for 30 days)."
                    : "OFF: students and mentors sign in without an OTP. Turn this back ON when the email limit resets."}
                </p>
              </div>

              {/* Referrers (names in the registration form's "Referred By" dropdown) */}
              <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0A0F1C] p-6 lg:col-span-2">
                <div>
                  <h2 className="text-lg font-bold text-white">Referrers</h2>
                  <p className="mt-1 text-xs text-white/60">
                    These names appear in the &ldquo;Referred By&rdquo; dropdown
                    on the internship registration form. Changes apply
                    immediately.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(settings.referrers || []).length === 0 ? (
                    <p className="text-xs text-white/50">
                      No referrers yet. The dropdown stays hidden on the form
                      until you add one.
                    </p>
                  ) : (
                    (settings.referrers || []).map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#05070C] px-3 py-1.5 text-sm text-white"
                      >
                        {name}
                        <button
                          type="button"
                          onClick={() => handleRemoveReferrer(name)}
                          aria-label={`Remove ${name}`}
                          className="text-white/50 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    value={newReferrer}
                    onChange={(e) => setNewReferrer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddReferrer();
                      }
                    }}
                    maxLength={60}
                    placeholder="Enter referrer name, e.g. K. Ravi"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={handleAddReferrer}
                    className="mt-1 shrink-0 rounded-xl bg-electric px-4 py-2 text-sm font-semibold text-white"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {editAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setEditAdmin(null)}
            className="fixed inset-0 bg-black/80"
          />
          <form
            onSubmit={handleUpdateAdminPerms}
            className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-white/15 bg-[#0A0F1C] p-6"
          >
            <h3 className="text-lg font-bold text-white">
              Permissions: {editAdmin.fullName}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {ALL_PERMISSIONS.map((perm) => (
                <label
                  key={perm}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-[#05070C] px-2.5 py-2 text-xs text-white/80"
                >
                  <input
                    type="checkbox"
                    checked={editPerms.includes(perm)}
                    onChange={() =>
                      setEditPerms((p) =>
                        p.includes(perm)
                          ? p.filter((x) => x !== perm)
                          : [...p, perm],
                      )
                    }
                  />
                  <span>{perm}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditAdmin(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-electric px-4 py-2 text-xs font-semibold text-white"
              >
                Save Permissions
              </button>
            </div>
          </form>
        </div>
      )}

      {resetAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setResetAdmin(null)}
            className="fixed inset-0 bg-black/80"
          />
          <form
            onSubmit={handleResetAdminAccess}
            className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-white/15 bg-[#0A0F1C] p-6"
          >
            <h3 className="text-lg font-bold text-white">
              Reset Password: {resetAdmin.fullName}
            </h3>
            <input
              required
              type="password"
              placeholder="New password (8+ chars, upper, lower, number)"
              value={resetPwd}
              onChange={(e) => setResetPwd(e.target.value)}
              className={inputCls}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetAdmin(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-electric px-4 py-2 text-xs font-semibold text-white"
              >
                Reset Access
              </button>
            </div>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
