import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import { apiRequest } from "../services/apiClient.js";
import Button from "../components/ui/Button.jsx";

export default function ResetPassword() {
  useSeo("Reset Password", "Set a new password for your SRAVORA account.");
  const [params] = useSearchParams();
  const token = params.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!token) {
      setError("Reset token is missing from the link.");
      return;
    }
    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, and a number.",
      );
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: { token, password },
      });
      setDone(true);
    } catch (err) {
      setError(
        err.errors?.[0]?.message ||
          err.userMessage ||
          "Could not reset password.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="flex min-h-[calc(100vh-12rem)] items-center bg-[#05070C] py-16 text-white">
      <div className="container-x flex justify-center">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0A0F1C] p-7 shadow-2xl sm:p-9">
          <h1 className="text-2xl font-extrabold text-white">
            Set a new password
          </h1>

          {done ? (
            <div className="mt-6 rounded-2xl border border-cyan/40 bg-cyan/10 p-5 text-sm text-white/85">
              <CheckCircle2 className="h-6 w-6 text-cyan" />
              <p className="mt-3">
                Your password has been updated. You can now sign in.
              </p>
              <Button to="/login" className="mt-5 w-full">
                Go to login
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="rp-pass"
                  className="text-sm font-semibold text-white"
                >
                  New password
                </label>
                <input
                  id="rp-pass"
                  type="password"
                  placeholder="8+ chars, upper, lower, number"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#05070C] px-3.5 py-2.5 text-sm text-white outline-none focus:border-electric"
                />
              </div>

              <div>
                <label
                  htmlFor="rp-confirm"
                  className="text-sm font-semibold text-white"
                >
                  Confirm new password
                </label>
                <input
                  id="rp-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#05070C] px-3.5 py-2.5 text-sm text-white outline-none focus:border-electric"
                />
              </div>

              {error && (
                <p className="flex gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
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
                    <span>Updating…</span>
                  </>
                ) : (
                  <span>Update password</span>
                )}
              </Button>

              <Link
                to="/login"
                className="block text-center text-xs font-semibold text-white/55 hover:text-white"
              >
                Back to login
              </Link>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
