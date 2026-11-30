import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, AlertCircle, Loader2, ArrowLeft } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import { apiRequest } from "../services/apiClient.js";
import Button from "../components/ui/Button.jsx";

export default function ForgotPassword() {
  useSeo("Forgot Password", "Reset your SRAVORA Technologies portal password.");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: { email: email.trim() },
      });
      setSent(true);
    } catch (err) {
      setError(err.userMessage || "Could not process request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="flex min-h-[calc(100vh-12rem)] items-center bg-[#05070C] py-16 text-white">
      <div className="container-x flex justify-center">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0A0F1C] p-7 shadow-2xl sm:p-9">
          <h1 className="text-2xl font-extrabold text-white">
            Forgot password
          </h1>
          <p className="mt-2 text-sm text-white/60">
            Enter your account email and we will send a password reset link if
            your account is active.
          </p>

          {sent ? (
            <div className="mt-6 rounded-2xl border border-cyan/40 bg-cyan/10 p-5 text-sm text-white/85">
              <CheckCircle2 className="h-6 w-6 text-cyan" />
              <p className="mt-3">
                If an active account matches that email, a reset link has been
                dispatched.
              </p>
              <Link
                to="/login"
                className="mt-4 inline-flex items-center gap-1.5 font-semibold text-cyan hover:underline"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to login</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="fp-email"
                  className="text-sm font-semibold text-white"
                >
                  Email address
                </label>
                <input
                  id="fp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@sravora.com"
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
                    <span>Sending…</span>
                  </>
                ) : (
                  <span>Send reset link</span>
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
