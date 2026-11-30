import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LogOut,
  Menu,
  X,
  ExternalLink,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  LayoutGrid,
  Bell,
  CheckCheck,
  Trash2,
  Settings,
  Camera,
  User as UserIcon,
  GraduationCap,
  Briefcase,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { apiRequest } from "../../services/apiClient.js";
import sravoraLogo from "../../utils/sravora_technologies_full_transparent.png";

const initialsOf = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "U";

function formatRelativeTime(dateInput) {
  if (!dateInput) return "";
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000),
  );
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateInput).toLocaleDateString();
}

function AvatarBadge({ user, className = "h-9 w-9 text-xs rounded-xl" }) {
  if (user?.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.fullName || "Profile"}
        className={`shrink-0 object-cover ring-1 ring-white/20 ${className}`}
      />
    );
  }
  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-electric to-cyan font-extrabold text-white shadow-glow ${className}`}
    >
      {initialsOf(user?.fullName)}
    </div>
  );
}

export default function PortalShell({
  roleLabel,
  tabs,
  activeTab,
  onTabChange,
  children,
}) {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Account Settings Modal ("profile" | "security")
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState("profile");
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountSaving, setAccountSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [accountStatus, setAccountStatus] = useState(null);
  const [studentMeta, setStudentMeta] = useState(null);
  const [employeeMeta, setEmployeeMeta] = useState(null);
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    phone: "",
    college: "",
    degree: "",
    academicYear: "",
  });

  // Password state (Security tab)
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwStatus, setPwStatus] = useState(null);
  const [pwSaving, setPwSaving] = useState(false);

  // Notifications
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const notifRef = useRef(null);

  const activeLabel = tabs.find((t) => t.id === activeTab)?.label || roleLabel;

  const fetchNotifications = useCallback(async (silent = true) => {
    if (!silent) setNotifLoading(true);
    try {
      const res = await apiRequest("/notifications?limit=20");
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount ?? 0);
    } catch {
      /* ignore background errors */
    } finally {
      if (!silent) setNotifLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(false);
    const id = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchNotifications(true);
      }
    }, 45000);
    return () => clearInterval(id);
  }, [fetchNotifications]);

  useEffect(() => {
    const onOutsideClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  useEffect(() => {
    const locked = sidebarOpen || accountOpen;
    document.body.style.overflow = locked ? "hidden" : "";
    const onKey = (e) => {
      if (e.key === "Escape") {
        setSidebarOpen(false);
        setAccountOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [sidebarOpen, accountOpen]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeTab]);

  const openAccountSettings = async (initialSubTab = "profile") => {
    setAccountTab(initialSubTab);
    setAccountStatus(null);
    setPwStatus(null);
    setSidebarOpen(false);
    setAccountOpen(true);
    setAccountLoading(true);
    try {
      const res = await apiRequest("/auth/me/account");
      const u = res.data?.user;
      const stu = res.data?.studentProfile || null;
      const emp = res.data?.employeeProfile || null;
      setStudentMeta(stu);
      setEmployeeMeta(emp);
      setProfileForm({
        fullName: u?.fullName || "",
        phone: stu?.phone ?? emp?.phone ?? u?.phone ?? "",
        college: stu?.college || "",
        degree: stu?.degree || "",
        academicYear: stu?.academicYear || "",
      });
    } catch (err) {
      setAccountStatus({
        ok: false,
        msg: err.userMessage || "Could not load account details.",
      });
    } finally {
      setAccountLoading(false);
    }
  };

  const handleSaveAccountProfile = async (e) => {
    e.preventDefault();
    setAccountStatus(null);
    setAccountSaving(true);
    try {
      const payload = {
        fullName: profileForm.fullName.trim(),
        phone: profileForm.phone.trim(),
        ...(user?.role === "student"
          ? {
              college: profileForm.college.trim(),
              degree: profileForm.degree.trim(),
              academicYear: profileForm.academicYear.trim(),
            }
          : {}),
      };
      await apiRequest("/auth/me/profile", {
        method: "PATCH",
        body: payload,
      });
      await refreshUser();
      setAccountStatus({
        ok: true,
        msg: "Your account details have been updated.",
      });
    } catch (err) {
      setAccountStatus({
        ok: false,
        msg:
          err.errors?.[0]?.message ||
          err.userMessage ||
          "Failed to update account details.",
      });
    } finally {
      setAccountSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/\.(png|jpe?g|webp)$/i.test(file.name)) {
      setAccountStatus({
        ok: false,
        msg: "Please upload a PNG, JPG, JPEG, or WEBP image.",
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAccountStatus({
        ok: false,
        msg: "Profile picture must be 5 MB or smaller.",
      });
      return;
    }

    const fd = new FormData();
    fd.append("avatar", file);
    setAccountStatus(null);
    setAvatarUploading(true);
    try {
      await apiRequest("/auth/me/avatar", {
        method: "POST",
        body: fd,
        isFormData: true,
      });
      await refreshUser();
      setAccountStatus({ ok: true, msg: "Profile picture updated." });
    } catch (err) {
      setAccountStatus({
        ok: false,
        msg: err.userMessage || "Failed to upload profile picture.",
      });
    } finally {
      setAvatarUploading(false);
      e.target.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    setAccountStatus(null);
    setAvatarUploading(true);
    try {
      await apiRequest("/auth/me/avatar", { method: "DELETE" });
      await refreshUser();
      setAccountStatus({ ok: true, msg: "Profile picture removed." });
    } catch (err) {
      setAccountStatus({
        ok: false,
        msg: err.userMessage || "Failed to remove profile picture.",
      });
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleToggleNotif = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) {
      fetchNotifications(false);
    }
  };

  const handleNotificationClick = async (item) => {
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      apiRequest(`/notifications/${item._id}/read`, { method: "PATCH" }).catch(
        () => {},
      );
    }

    setNotifOpen(false);
    if (item.linkTab) {
      if (tabs.some((t) => t.id === item.linkTab)) {
        onTabChange(item.linkTab);
      } else if (
        user?.role === "super_admin" &&
        ["applications", "careers", "enquiries", "tasks"].includes(item.linkTab)
      ) {
        navigate("/admin/dashboard");
      }
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await apiRequest("/notifications/read-all", { method: "PATCH" });
    } catch {
      fetchNotifications(true);
    }
  };

  const handleDeleteNotification = async (e, item) => {
    e.stopPropagation();
    setNotifications((prev) => prev.filter((n) => n._id !== item._id));
    if (!item.isRead) {
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    try {
      const res = await apiRequest(`/notifications/${item._id}`, {
        method: "DELETE",
      });
      if (typeof res.data?.unreadCount === "number") {
        setUnreadCount(res.data.unreadCount);
      }
    } catch {
      fetchNotifications(true);
    }
  };

  const handleClearAllNotifications = async () => {
    setNotifications([]);
    setUnreadCount(0);
    try {
      await apiRequest("/notifications", { method: "DELETE" });
    } catch {
      fetchNotifications(true);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwStatus(null);
    setPwSaving(true);
    try {
      await apiRequest("/auth/change-password", {
        method: "POST",
        body: { currentPassword, newPassword },
      });
      setPwStatus({
        ok: true,
        msg: "Password updated. You will be asked to log in again.",
      });
      setCurrentPassword("");
      setNewPassword("");
      setTimeout(() => {
        logout();
      }, 1400);
    } catch (err) {
      setPwStatus({
        ok: false,
        msg: err.userMessage || "Failed to update password.",
      });
    } finally {
      setPwSaving(false);
    }
  };

  const pickTab = (id) => {
    onTabChange(id);
    setSidebarOpen(false);
  };

  const bottomTabs = tabs.length > 5 ? tabs.slice(0, 4) : tabs;
  const hasMore = tabs.length > 5;
  const activeInMore = hasMore && !bottomTabs.some((t) => t.id === activeTab);

  return (
    <div className="portal-bg flex min-h-screen text-white">
      {/* Mobile drawer overlay */}
      <div
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity duration-200 lg:hidden ${
          sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[17rem] max-w-[85vw] flex-col border-r border-white/[0.08] bg-[#070b15]/95 backdrop-blur-xl transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] px-5">
          <Link to="/" className="flex items-center">
            <img
              src={sravoraLogo}
              alt="SRAVORA Technologies"
              className="h-9 w-auto max-w-[160px] object-contain"
            />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User card (clickable to open Account Settings) */}
        <button
          type="button"
          onClick={() => openAccountSettings("profile")}
          className="m-3 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-electric/15 via-transparent to-cyan/10 p-4 text-left transition hover:border-cyan/40"
        >
          <div className="flex items-center gap-3">
            <AvatarBadge user={user} className="h-11 w-11 rounded-xl text-sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                {user?.fullName}
              </p>
              <p className="truncate text-[11px] text-white/50">
                {user?.email}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/30 bg-cyan/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-cyan">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {roleLabel}
            </span>
            <span className="text-[10px] font-semibold text-white/45">
              Edit profile
            </span>
          </div>
        </button>

        <p className="px-6 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/30">
          Menu
        </p>
        <nav
          aria-label="Portal navigation"
          className="portal-scroll flex-1 space-y-1 overflow-y-auto px-3 pb-3"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-active={active}
                aria-current={active ? "page" : undefined}
                onClick={() => pickTab(tab.id)}
                className="portal-nav-item"
              >
                {Icon && (
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      active ? "text-cyan" : ""
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 space-y-1 border-t border-white/[0.08] p-3">
          <button
            type="button"
            onClick={() => openAccountSettings("profile")}
            className="portal-nav-item"
          >
            <Settings
              className="h-[18px] w-[18px] text-cyan"
              aria-hidden="true"
            />
            <span>Account Settings</span>
          </button>
          <button
            type="button"
            onClick={() => openAccountSettings("security")}
            className="portal-nav-item"
          >
            <KeyRound
              className="h-[18px] w-[18px] text-cyan"
              aria-hidden="true"
            />
            <span>Change Password</span>
          </button>
          <Link to="/" className="portal-nav-item">
            <ExternalLink className="h-[18px] w-[18px]" aria-hidden="true" />
            <span>Public Website</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="portal-nav-item !text-red-300 hover:!bg-red-500/10"
          >
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#05070C]/75 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white transition hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="hidden text-[10px] font-bold uppercase tracking-[0.18em] text-cyan/80 sm:block">
                {roleLabel}
              </p>
              <h1 className="truncate text-base font-extrabold leading-tight text-white sm:text-lg">
                {activeLabel}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              to="/verify-certificate"
              className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white/60 transition hover:bg-white/5 hover:text-cyan md:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verify Certificate
            </Link>

            {/* Notification Bell + Dropdown */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={handleToggleNotif}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-cyan px-1 text-[10px] font-extrabold text-[#05070C]">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Notifications"
                  className="fixed right-4 top-[4.25rem] z-50 w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-white/15 bg-[#0A0F1C]/95 shadow-2xl shadow-black/90 backdrop-blur-xl sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-96"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span className="rounded-full bg-cyan/15 px-2 py-0.5 text-[10px] font-bold text-cyan">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-cyan hover:underline"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          <span>Mark all read</span>
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearAllNotifications}
                          className="text-xs font-semibold text-red-300 hover:underline"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="portal-scroll max-h-96 divide-y divide-white/[0.06] overflow-y-auto">
                    {notifLoading ? (
                      <div className="flex items-center justify-center gap-2 py-10 text-xs text-white/60">
                        <Loader2 className="h-4 w-4 animate-spin text-cyan" />
                        <span>Loading notifications…</span>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="px-4 py-10 text-center text-xs text-white/50">
                        You&apos;re all caught up! No notifications yet.
                      </div>
                    ) : (
                      notifications.map((item) => (
                        <div
                          key={item._id}
                          onClick={() => handleNotificationClick(item)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              handleNotificationClick(item);
                            }
                          }}
                          className={`group flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition hover:bg-white/[0.04] ${
                            item.isRead ? "opacity-65" : "bg-electric/[0.06]"
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              item.isRead ? "bg-white/20" : "bg-cyan"
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="truncate text-xs font-bold text-white">
                                {item.title}
                              </p>
                              <span className="shrink-0 text-[10px] text-white/40">
                                {formatRelativeTime(item.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-white/70">
                              {item.message}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteNotification(e, item)}
                            aria-label="Delete notification"
                            title="Delete notification"
                            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/35 transition hover:bg-red-500/15 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => openAccountSettings("profile")}
              title="Account Settings"
              aria-label="Account Settings"
              className="rounded-xl transition hover:opacity-90"
            >
              <AvatarBadge user={user} className="h-9 w-9 rounded-xl text-xs" />
            </button>

            <button
              type="button"
              onClick={logout}
              aria-label="Logout"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-2.5 text-xs font-semibold text-white/80 transition hover:bg-white/10 sm:px-3"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main
          key={activeTab}
          className="portal-main portal-fade mx-auto w-full max-w-[1400px] flex-1 p-4 pb-28 sm:p-8 lg:pb-10"
        >
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Quick navigation"
        className="portal-safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#070b15]/90 backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto flex max-w-xl items-stretch justify-around px-2 py-1.5">
          {bottomTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => pickTab(tab.id)}
                aria-current={active ? "page" : undefined}
                className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition ${
                  active ? "text-white" : "text-white/50"
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                    active ? "bg-electric/90 shadow-glow" : ""
                  }`}
                >
                  {Icon && (
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  )}
                </span>
                <span className="w-full truncate text-center">
                  {tab.label.split(" ")[0]}
                </span>
              </button>
            );
          })}
          {hasMore && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold ${
                activeInMore ? "text-white" : "text-white/50"
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full ${
                  activeInMore ? "bg-electric/90 shadow-glow" : ""
                }`}
              >
                <LayoutGrid className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span>More</span>
            </button>
          )}
        </div>
      </nav>

      {/* Account Settings Modal (Profile Picture + Details + Password) */}
      {accountOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Account Settings"
          className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4"
        >
          <div
            onClick={() => setAccountOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="portal-modal relative z-10 w-full max-w-xl rounded-b-none p-6 sm:rounded-b-[1.25rem]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-electric/15 text-cyan">
                  <Settings className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Account Settings
                  </h2>
                  <p className="text-xs text-white/50">{user?.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAccountOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Sub-tabs */}
            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#05070C] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setAccountTab("profile");
                  setAccountStatus(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                  accountTab === "profile"
                    ? "bg-electric text-white"
                    : "text-white/60 hover:text-white"
                }`}
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span>Profile &amp; Details</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountTab("security");
                  setPwStatus(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                  accountTab === "security"
                    ? "bg-electric text-white"
                    : "text-white/60 hover:text-white"
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Security &amp; Password</span>
              </button>
            </div>

            {accountTab === "profile" ? (
              accountLoading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-white/65">
                  <Loader2 className="h-5 w-5 animate-spin text-cyan" />
                  <span>Loading account details…</span>
                </div>
              ) : (
                <form
                  onSubmit={handleSaveAccountProfile}
                  className="mt-5 space-y-5"
                >
                  {/* Profile Picture Card */}
                  <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-[#05070C] p-4">
                    <div className="relative">
                      <AvatarBadge
                        user={user}
                        className="h-16 w-16 rounded-2xl text-lg"
                      />
                      {avatarUploading && (
                        <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/60">
                          <Loader2 className="h-5 w-5 animate-spin text-cyan" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-white">
                        Profile Picture
                      </p>
                      <p className="mt-0.5 text-xs text-white/50">
                        PNG, JPG, JPEG, or WEBP (max 5 MB)
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-electric px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95">
                          <Camera className="h-3.5 w-3.5" />
                          <span>
                            {user?.avatarUrl ? "Change Photo" : "Upload Photo"}
                          </span>
                          <input
                            type="file"
                            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                            onChange={handleAvatarChange}
                            disabled={avatarUploading}
                            className="sr-only"
                          />
                        </label>
                        {user?.avatarUrl && (
                          <button
                            type="button"
                            disabled={avatarUploading}
                            onClick={handleRemoveAvatar}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Basic Account Fields */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-semibold text-white/80">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={profileForm.fullName}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            fullName: e.target.value,
                          }))
                        }
                        className="portal-input mt-1 w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-white/80">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={profileForm.phone}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            phone: e.target.value,
                          }))
                        }
                        placeholder="+91 98765 43210"
                        className="portal-input mt-1 w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  {/* Role-Specific Details */}
                  {user?.role === "student" && (
                    <div className="space-y-4 rounded-2xl border border-white/10 bg-[#05070C] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan">
                          <GraduationCap className="h-4 w-4" />
                          <span>Academic &amp; Internship Details</span>
                        </span>
                        {studentMeta?.studentId && (
                          <span className="font-mono text-xs font-bold text-white/75">
                            {studentMeta.studentId} ·{" "}
                            {studentMeta.internshipDomain}
                          </span>
                        )}
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-white/80">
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
                          placeholder="Your college or university name"
                          className="portal-input mt-1 w-full px-3.5 py-2.5 text-sm"
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="text-xs font-semibold text-white/80">
                            Course / Degree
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
                            placeholder="e.g., B.Tech CSE"
                            className="portal-input mt-1 w-full px-3.5 py-2.5 text-sm"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-white/80">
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
                            placeholder="e.g., 3rd Year / Graduate"
                            className="portal-input mt-1 w-full px-3.5 py-2.5 text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {user?.role === "employee" && employeeMeta && (
                    <div className="rounded-2xl border border-white/10 bg-[#05070C] p-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan">
                        <Briefcase className="h-4 w-4" />
                        <span>Employment Summary</span>
                      </span>
                      <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                        <div>
                          <p className="text-white/45">Employee ID</p>
                          <p className="mt-0.5 font-mono font-bold text-white">
                            {employeeMeta.employeeId}
                          </p>
                        </div>
                        <div>
                          <p className="text-white/45">Designation</p>
                          <p className="mt-0.5 font-semibold text-white">
                            {employeeMeta.designation}
                          </p>
                        </div>
                        <div>
                          <p className="text-white/45">Department</p>
                          <p className="mt-0.5 font-semibold text-white">
                            {employeeMeta.department}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {accountStatus && (
                    <p
                      className={`flex items-center gap-2 rounded-xl border p-3 text-xs ${
                        accountStatus.ok
                          ? "border-cyan/40 bg-cyan/10 text-cyan"
                          : "border-red-500/30 bg-red-500/10 text-red-200"
                      }`}
                    >
                      {accountStatus.ok ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <AlertCircle className="h-4 w-4 shrink-0" />
                      )}
                      <span>{accountStatus.msg}</span>
                    </p>
                  )}

                  <div className="flex justify-end gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => setAccountOpen(false)}
                      className="portal-btn-ghost portal-btn-sm"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={accountSaving}
                      className="portal-btn-primary portal-btn-sm"
                    >
                      {accountSaving && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>Save Changes</span>
                    </button>
                  </div>
                </form>
              )
            ) : (
              <form onSubmit={handlePasswordChange} className="mt-5 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-white/80">
                    Current password
                  </label>
                  <input
                    type={showPw ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="portal-input mt-1 w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-white/80">
                    New password (8+ chars, upper, lower, number)
                  </label>
                  <div className="relative">
                    <input
                      type={showPw ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="portal-input mt-1 w-full py-2.5 pl-3.5 pr-11 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? "Hide passwords" : "Show passwords"}
                      className="absolute right-2 top-[0.6rem] flex h-8 w-8 items-center justify-center rounded-lg text-white/50 hover:text-white"
                    >
                      {showPw ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
                {pwStatus && (
                  <p
                    className={`flex items-center gap-2 rounded-xl border p-3 text-xs ${
                      pwStatus.ok
                        ? "border-cyan/40 bg-cyan/10 text-cyan"
                        : "border-red-500/30 bg-red-500/10 text-red-200"
                    }`}
                  >
                    {pwStatus.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{pwStatus.msg}</span>
                  </p>
                )}
                <div className="flex justify-end gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => setAccountOpen(false)}
                    className="portal-btn-ghost portal-btn-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={pwSaving}
                    className="portal-btn-primary portal-btn-sm"
                  >
                    {pwSaving && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>Update password</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
