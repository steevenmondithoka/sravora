import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import { useAuth } from "../context/AuthContext.jsx";
import Button from "../components/ui/Button.jsx";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-white/15 bg-[#05070C] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-electric focus:ring-2 focus:ring-electric/25";

export default function Login() {
  useSeo("Portal Login", "Sign in to your SRAVORA Technologies account.");
  const { user, loading, login, verifyLoginOtp, resendLoginOtp } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState("credentials"); // "credentials" | "otp"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otpEmail, setOtpEmail] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [otp, setOtp] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  if (!loading && user) {
    return <Navigate to={user.dashboardRoute || "/"} replace />;
  }

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await login(email.trim(), password);
      if (result.otpRequired) {
        setOtpEmail(result.email);
        setChallengeToken(result.challengeToken);
        setOtp("");
        setResendCooldown(30);
        setInfo(`A 6-digit verification code was sent to ${result.email}.`);
        setStep("otp");
      } else {
        navigate(result.user?.dashboardRoute || "/", { replace: true });
      }
    } catch (err) {
      setError(err.userMessage || "Invalid credentials. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    const cleanedOtp = otp.replace(/\D/g, "").slice(0, 6);
    if (cleanedOtp.length !== 6) {
      setError("Please enter the 6-digit OTP sent to your email.");
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await verifyLoginOtp(
        otpEmail,
        challengeToken,
        cleanedOtp,
      );
      navigate(loggedInUser.dashboardRoute || "/", { replace: true });
    } catch (err) {
      setError(err.userMessage || "Invalid or expired OTP. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setError("");
    setInfo("");
    setResending(true);
    try {
      await resendLoginOtp(otpEmail, challengeToken);
      setOtp("");
      setResendCooldown(30);
      setInfo(`A new 6-digit OTP has been sent to ${otpEmail}.`);
    } catch (err) {
      setError(
        err.userMessage || "Unable to resend OTP. Please sign in again.",
      );
    } finally {
      setResending(false);
    }
  };

  const handleBackToLogin = () => {
    setStep("credentials");
    setChallengeToken("");
    setOtp("");
    setError("");
    setInfo("");
  };

  return (
    <section className="relative flex min-h-[calc(100vh-12rem)] items-center overflow-hidden bg-[#05070C] py-16 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/4 h-80 w-80 -translate-x-1/2 rounded-full bg-electric/20 blur-[120px]"
      />
      <div className="container-x relative flex justify-center">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0A0F1C]/95 p-7 shadow-2xl shadow-black/80 backdrop-blur-xl sm:p-9">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric/15 text-cyan">
              {step === "otp" ? (
                <MailCheck className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Lock className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                SRAVORA Portal
              </p>
              <h1 className="text-2xl font-extrabold text-white">
                {step === "otp" ? "Verify OTP" : "Sign in"}
              </h1>
            </div>
          </div>

          <p className="mt-3 text-sm text-white/60">
            {step === "otp"
              ? "Enter the 6-digit security code sent to your email address."
              : "Access your Student, Employee, Admin, or Super Admin dashboard."}
          </p>

          {step === "credentials" ? (
            <form
              onSubmit={handleCredentialsSubmit}
              noValidate
              className="mt-6 space-y-4"
            >
              <div>
                <label
                  htmlFor="login-email"
                  className="text-sm font-semibold text-white"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@sravora.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="text-sm font-semibold text-white"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-cyan hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-[54%] -translate-y-1/2 text-white/45 hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="flex gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </p>
              )}

              <Button
                type="submit"
                disabled={submitting}
                className="w-full disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying…</span>
                  </>
                ) : (
                  <span>Continue</span>
                )}
              </Button>
            </form>
          ) : (
            <form
              onSubmit={handleOtpSubmit}
              noValidate
              className="mt-6 space-y-4"
            >
              {info && (
                <p
                  role="status"
                  className="flex gap-2 rounded-xl border border-cyan/35 bg-cyan/10 p-3 text-xs text-cyan"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{info}</span>
                </p>
              )}

              <div>
                <label
                  htmlFor="login-otp"
                  className="text-sm font-semibold text-white"
                >
                  6-Digit Verification OTP
                </label>
                <input
                  id="login-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  placeholder="000000"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className={`${inputClass} text-center font-mono text-xl font-extrabold tracking-[0.5em]`}
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="flex gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </p>
              )}

              <Button
                type="submit"
                disabled={submitting || otp.length !== 6}
                className="w-full disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying OTP…</span>
                  </>
                ) : (
                  <span>Verify &amp; Sign in</span>
                )}
              </Button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="inline-flex items-center gap-1 font-semibold text-white/60 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || resending}
                  className="inline-flex items-center gap-1.5 font-semibold text-cyan hover:underline disabled:cursor-not-allowed disabled:text-white/40 disabled:no-underline"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`}
                  />
                  <span>
                    {resendCooldown > 0
                      ? `Resend OTP in ${resendCooldown}s`
                      : resending
                        ? "Sending…"
                        : "Resend OTP"}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
