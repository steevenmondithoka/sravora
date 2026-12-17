import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Briefcase, GraduationCap, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { apiRequest } from "../../services/apiClient.js";
import { CONSENT_EVENT, hasCookieChoice } from "../../utils/cookieConsent.js";

const KEY = "sravora-hiring-popup-closed";

const wasClosed = () => {
  try {
    return Boolean(sessionStorage.getItem(KEY));
  } catch {
    return false;
  }
};

export default function HiringPopup() {
  const [counts, setCounts] = useState(null);
  // The ad waits until the visitor has answered the cookie banner.
  const [decided, setDecided] = useState(hasCookieChoice);
  const primaryRef = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const onChoice = () => setDecided(true);
    window.addEventListener(CONSENT_EVENT, onChoice);
    return () => window.removeEventListener(CONSENT_EVENT, onChoice);
  }, []);

  useEffect(() => {
    if (!decided || wasClosed()) return undefined;
    let active = true;
    let timer;
    Promise.allSettled([
      apiRequest("/internships/public"),
      apiRequest("/careers/openings/public"),
    ]).then(([i, j]) => {
      const interns = i.value?.data?.internships?.length || 0;
      const jobs = j.value?.data?.openings?.length || 0;
      if (active && (interns || jobs)) {
        timer = setTimeout(() => setCounts({ interns, jobs }), 1200);
      }
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [decided]);

  const close = () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
    setCounts(null);
  };

  // While open: Escape closes, page scroll is locked, focus moves to the CTA.
  const open = Boolean(counts);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && close();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    primaryRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const interns = counts?.interns || 0;
  const jobs = counts?.jobs || 0;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            aria-hidden="true"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="hiring-popup-title"
            initial={reduce ? false : { opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-electric/40 bg-[#0C1220] text-white shadow-2xl shadow-black"
          >
            {/* Banner */}
            <div className="relative overflow-hidden bg-gradient-to-br from-electric via-[#3B4FD8] to-cyan px-6 pb-7 pt-6">
              <div
                aria-hidden="true"
                className="aurora pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="shimmer-sweep absolute inset-0 opacity-60"
              />
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full text-white/80 transition hover:bg-black/20 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
              <span className="relative inline-flex items-center gap-2 rounded-full bg-black/25 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/80" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                </span>
                Now hiring
              </span>
              <h2
                id="hiring-popup-title"
                className="relative mt-4 pr-6 text-2xl font-extrabold leading-tight sm:text-[1.7rem]"
              >
                {interns && jobs
                  ? "Build your career with SRAVORA"
                  : interns
                    ? "Paid internships are open"
                    : "We are hiring"}
              </h2>
              <p className="relative mt-2 text-sm text-white/85">
                Work on real products with an international team.
              </p>
            </div>

            {/* Body */}
            <div className="p-6">
              <div className="grid grid-cols-2 gap-3">
                {interns > 0 && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <GraduationCap
                      className="h-5 w-5 text-cyan"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-2xl font-extrabold">{interns}</p>
                    <p className="text-xs text-white/60">
                      paid internship{" "}
                      {interns === 1 ? "programme" : "programmes"}
                    </p>
                  </div>
                )}
                {jobs > 0 && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <Briefcase
                      className="h-5 w-5 text-cyan"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-2xl font-extrabold">{jobs}</p>
                    <p className="text-xs text-white/60">
                      job {jobs === 1 ? "opening" : "openings"}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-col gap-2">
                {interns > 0 && (
                  <Link
                    ref={primaryRef}
                    to="/careers#internships"
                    onClick={close}
                    className="group flex items-center justify-center gap-2 rounded-xl bg-electric px-4 py-3 text-sm font-bold transition hover:brightness-110"
                  >
                    Apply for internships
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                )}
                {jobs > 0 && (
                  <Link
                    ref={interns > 0 ? undefined : primaryRef}
                    to="/careers#full-time-roles"
                    onClick={close}
                    className={
                      interns > 0
                        ? "rounded-xl border border-white/20 px-4 py-3 text-center text-sm font-bold transition hover:bg-white/5"
                        : "group flex items-center justify-center gap-2 rounded-xl bg-electric px-4 py-3 text-sm font-bold transition hover:brightness-110"
                    }
                  >
                    Apply for jobs
                  </Link>
                )}
                <button
                  type="button"
                  onClick={close}
                  className="mt-1 py-2 text-xs font-semibold text-white/50 transition hover:text-white"
                >
                  Maybe later
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
