import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Search,
  Loader2,
  Award,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import Button from "../components/ui/Button.jsx";
import { apiRequest } from "../services/apiClient.js";

export default function VerifyCertificate() {
  useSeo(
    "Verify Certificate",
    "Verify the authenticity of internship completion certificates issued by SRAVORA Technologies.",
  );

  const [params, setParams] = useSearchParams();
  const initialId = params.get("id") || "";

  const [certificateId, setCertificateId] = useState(initialId);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const runVerification = useCallback(async (idToVerify) => {
    const cleaned = idToVerify.trim().toUpperCase();
    if (!cleaned) {
      setResult({
        status: "invalid",
        message: "Please enter a certificate ID to verify.",
      });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const res = await apiRequest(
        `/public/certificates/verify/${encodeURIComponent(cleaned)}`,
      );
      setResult({
        status: res.data.verificationStatus,
        message: res.message,
        data: res.data,
      });
    } catch (err) {
      setResult({
        status: "invalid",
        message:
          err.userMessage ||
          "Certificate not found. Please check the certificate ID and try again.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialId) {
      setCertificateId(initialId);
      runVerification(initialId);
    }
  }, [initialId, runVerification]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = certificateId.trim().toUpperCase();
    if (cleaned) {
      setParams({ id: cleaned });
    }
    runVerification(cleaned);
  };

  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title="Verify Your Certificate"
        text="Verify the authenticity of internship completion certificates issued by SRAVORA Technologies."
        crumbs={[{ label: "Verify Certificate" }]}
      />

      <section className="section bg-gradient-to-b from-[#05070C] via-[#090E1B] to-[#05070C]">
        <div className="container-x max-w-2xl">
          <div className="rounded-3xl border border-white/15 bg-[#0A0F1C] p-6 shadow-2xl shadow-black/70 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <label
                htmlFor="verify-cert-id"
                className="block text-sm font-semibold text-white"
              >
                Certificate ID
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
                    aria-hidden="true"
                  />
                  <input
                    id="verify-cert-id"
                    type="text"
                    value={certificateId}
                    onChange={(e) =>
                      setCertificateId(e.target.value.toUpperCase())
                    }
                    placeholder="e.g., SRV-2026-A1B2C3D4"
                    className="w-full rounded-xl border border-white/15 bg-[#05070C] py-3 pl-10 pr-4 font-mono text-sm text-white placeholder:font-sans placeholder:text-white/35 outline-none transition focus:border-electric focus:ring-2 focus:ring-electric/25"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="shrink-0 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Verifying…</span>
                    </>
                  ) : (
                    <span>Verify</span>
                  )}
                </Button>
              </div>
            </form>

            {loading && (
              <div className="mt-8 flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-sm text-white/70">
                <Loader2 className="h-5 w-5 animate-spin text-cyan" />
                <span>Checking official SRAVORA certificate registry…</span>
              </div>
            )}

            {!loading && result?.status === "valid" && (
              <div
                role="status"
                className="mt-8 rounded-2xl border border-cyan/40 bg-cyan/10 p-6 sm:p-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan/20 text-cyan">
                      <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <div>
                      <span className="inline-block rounded-full border border-cyan/40 bg-cyan/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-widest text-cyan">
                        VALID
                      </span>
                      <h2 className="mt-1 text-lg font-extrabold text-white">
                        Verified Official Certificate
                      </h2>
                    </div>
                  </div>
                  <Award className="h-7 w-7 text-cyan/60" aria-hidden="true" />
                </div>

                <p className="mt-4 text-sm leading-relaxed text-white/85">
                  {result.message}
                </p>

                <dl className="mt-6 grid gap-4 border-t border-white/15 pt-5 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-white/50">
                      Certificate ID
                    </dt>
                    <dd className="mt-1 font-mono font-bold text-white">
                      {result.data.certificateId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-white/50">
                      Student Name
                    </dt>
                    <dd className="mt-1 font-bold text-white">
                      {result.data.studentName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-white/50">
                      Internship Domain
                    </dt>
                    <dd className="mt-1 font-semibold text-white/90">
                      {result.data.internshipDomain}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-white/50">
                      Internship Programme
                    </dt>
                    <dd className="mt-1 font-semibold text-white/90">
                      {result.data.programmeTitle}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-white/50">
                      Issue Date
                    </dt>
                    <dd className="mt-1 font-semibold text-white/90">
                      {new Date(result.data.issueDate).toLocaleDateString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-white/50">
                      Issuing Organization
                    </dt>
                    <dd className="mt-1 font-semibold text-cyan">
                      {result.data.issuingOrganization}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            {!loading && result?.status === "revoked" && (
              <div
                role="status"
                className="mt-8 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-6"
              >
                <div className="flex items-center gap-3">
                  <ShieldAlert
                    className="h-7 w-7 shrink-0 text-amber-300"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="inline-block rounded-full border border-amber-400/40 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-widest text-amber-200">
                      REVOKED
                    </span>
                    <h2 className="mt-1 text-lg font-extrabold text-white">
                      Certificate No Longer Valid
                    </h2>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-amber-100/90">
                  {result.message}
                </p>
                <p className="mt-3 font-mono text-xs text-white/60">
                  Certificate ID: {result.data?.certificateId}
                </p>
              </div>
            )}

            {!loading && result?.status === "invalid" && (
              <div
                role="alert"
                className="mt-8 rounded-2xl border border-red-500/40 bg-red-500/10 p-6"
              >
                <div className="flex items-center gap-3">
                  <ShieldX
                    className="h-7 w-7 shrink-0 text-red-400"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="inline-block rounded-full border border-red-500/40 bg-red-500/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-widest text-red-200">
                      NOT FOUND
                    </span>
                    <h2 className="mt-1 text-lg font-extrabold text-white">
                      Invalid Certificate ID
                    </h2>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-red-100/90">
                  {result.message}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
