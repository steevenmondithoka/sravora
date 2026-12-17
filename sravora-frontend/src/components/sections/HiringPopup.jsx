import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  Globe,
  GraduationCap,
  Rocket,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { apiRequest } from "../../services/apiClient.js";
import { CONSENT_EVENT, hasCookieChoice } from "../../utils/cookieConsent.js";

const KEY = "sravora-hiring-popup-closed";
const BG =
  "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80";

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
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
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
            className="relative flex min-h-[32rem] w-full max-w-md flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-navy via-ink to-electric/40 text-white shadow-2xl shadow-black sm:min-h-[34rem]"
          >
            {/* Background photo with slow zoom */}
            {!imgError && (
              <motion.img
                src={BG}
                alt=""
                aria-hidden="true"
                decoding="async"
                onLoad={() => setImgLoaded(true)}
                onError={() => setImgError(true)}
                animate={reduce ? undefined : { scale: [1, 1.08] }}
                transition={{
                  duration: 14,
                  ease: "linear",
                  repeat: Infinity,
                  repeatType: "reverse",
                }}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                  imgLoaded ? "opacity-100" : "opacity-0"
                }`}
              />
            )}
            {/* Readability + brand tint */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#05070C] via-[#05070C]/75 to-[#05070C]/20"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-electric/35 via-transparent to-cyan/25"
            />
            <div
              aria-hidden="true"
              className="aurora pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-electric/40 blur-3xl"
            />

            {/* Top row */}
            <div className="relative flex items-start justify-between p-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/80" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Now hiring
              </span>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="-mr-2 -mt-2 flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-white/85 backdrop-blur-md transition hover:bg-black/50 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Details */}
            <div className="relative p-6 pt-0">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan">
                SRAVORA Technologies · Careers
              </p>
              <h2
                id="hiring-popup-title"
                className="mt-2 text-[1.75rem] font-extrabold leading-[1.15] sm:text-3xl"
              >
                {interns && jobs ? (
                  <>
                    Build your career{" "}
                    <span className="text-gradient">with us.</span>
                  </>
                ) : interns ? (
                  <>
                    Paid internships are{" "}
                    <span className="text-gradient">open.</span>
                  </>
                ) : (
                  <>
                    We are <span className="text-gradient">hiring.</span>
                  </>
                )}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Ship real products alongside an international team of engineers
                and designers.
              </p>

              {/* Glass stat tiles */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                {interns > 0 && (
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                    <GraduationCap
                      className="h-5 w-5 text-cyan"
                      aria-hidden="true"
                    />
                    <p className="mt-1.5 text-2xl font-extrabold leading-none">
                      {interns}
                    </p>
                    <p className="mt-1 text-xs text-white/70">
                      paid internship{" "}
                      {interns === 1 ? "programme" : "programmes"}
                    </p>
                  </div>
                )}
                {jobs > 0 && (
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                    <Briefcase
                      className="h-5 w-5 text-cyan"
                      aria-hidden="true"
                    />
                    <p className="mt-1.5 text-2xl font-extrabold leading-none">
                      {jobs}
                    </p>
                    <p className="mt-1 text-xs text-white/70">
                      job {jobs === 1 ? "opening" : "openings"}
                    </p>
                  </div>
                )}
              </div>

              {/* Highlights */}
              <ul className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold text-white/85">
                <li className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-2.5 py-1 backdrop-blur-md">
                  <Rocket
                    className="h-3.5 w-3.5 text-cyan"
                    aria-hidden="true"
                  />
                  Real client projects
                </li>
                <li className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-2.5 py-1 backdrop-blur-md">
                  <Globe className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
                  International team
                </li>
              </ul>

              {/* Actions */}
              <div className="mt-5 flex flex-col gap-2">
                {interns > 0 && (
                  <Link
                    ref={primaryRef}
                    to="/careers#internships"
                    onClick={close}
                    className="group flex items-center justify-center gap-2 rounded-xl bg-electric px-4 py-3 text-sm font-bold shadow-glow transition hover:brightness-110"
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
                        ? "rounded-xl border border-white/25 bg-white/5 px-4 py-3 text-center text-sm font-bold backdrop-blur-md transition hover:bg-white/15"
                        : "group flex items-center justify-center gap-2 rounded-xl bg-electric px-4 py-3 text-sm font-bold shadow-glow transition hover:brightness-110"
                    }
                  >
                    Apply for jobs
                  </Link>
                )}
                <button
                  type="button"
                  onClick={close}
                  className="mt-0.5 py-2 text-xs font-semibold text-white/60 transition hover:text-white"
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
