import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUp, Mail, Phone, MapPin } from "lucide-react";
import { apiRequest } from "../../services/apiClient.js";
import { navLinks, legalLinks, company } from "../../data/navigation.js";
import { services } from "../../data/services.js";
import sravoraLogo from "../../utils/sravora_technologies_full_transparent.png";

const socialLinks = [
  {
    name: "LinkedIn",
    href: company.linkedin,
    icon: (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect width="4" height="12" x="2" y="9" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
  },
  {
    name: "Instagram",
    href: company.instagram,
    icon: (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
].filter((social) => Boolean(social.href));

const VISIT_FLAG = "sravora_visit_counted";

// Counts a browser once (first visit), otherwise just reads the total.
function useVisitorCount() {
  const [count, setCount] = useState(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return undefined;
    started.current = true;
    let active = true;

    let alreadyCounted = true;
    try {
      alreadyCounted = Boolean(window.localStorage.getItem(VISIT_FLAG));
      if (!alreadyCounted) window.localStorage.setItem(VISIT_FLAG, "1");
    } catch {
      // Storage blocked: only read the total so the number is never inflated.
      alreadyCounted = true;
    }

    apiRequest("/public/visitors", {
      method: alreadyCounted ? "GET" : "POST",
    })
      .then((res) => {
        if (active && typeof res.data?.count === "number") {
          setCount(res.data.count);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  return count;
}

function VisitorCounter({ count }) {
  if (count === null) return null;
  const digits = String(count).split("");
  return (
    <div
      className="flex items-center gap-3"
      role="status"
      aria-label={`${count.toLocaleString()} total visitors`}
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
      </span>
      <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">
        Visitors
      </span>
      <span className="flex gap-1" aria-hidden="true">
        {digits.map((d, i) => (
          <span
            key={`${i}-${d}`}
            className="flex h-8 w-6 items-center justify-center rounded-md border border-white/10 bg-gradient-to-b from-white/[0.09] to-white/[0.02] font-mono text-sm font-bold text-white shadow-inner"
          >
            {d}
          </span>
        ))}
      </span>
    </div>
  );
}

const linkCls =
  "group inline-flex items-center gap-1.5 text-sm text-white/60 transition-colors hover:text-white";

function FooterLink({ to, children }) {
  return (
    <Link className={linkCls} to={to}>
      <span
        className="h-px w-0 bg-cyan transition-all duration-300 group-hover:w-3"
        aria-hidden="true"
      />
      <span>{children}</span>
    </Link>
  );
}

export default function Footer() {
  const visitorCount = useVisitorCount();
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#030508] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-electric/10 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-24 h-72 w-72 rounded-full bg-cyan/10 blur-[120px]"
      />

      <div className="container-x relative">
        {/* Call to action */}
        <div className="relative mt-10 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#121c40] via-[#0a1024] to-[#073340] p-8 sm:mt-14 sm:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-electric/30 blur-3xl"
          />
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan">
                Let&apos;s work together
              </p>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                Ideas. Engineered.{" "}
                <span className="text-gradient">Delivered.</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/65 sm:text-base">
                Building reliable digital products for startups and businesses
                worldwide.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/contact"
                className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#05070C] transition hover:bg-cyan"
              >
                <span>Start a project</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                to="/careers"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/[0.06]"
              >
                Join our team
              </Link>
            </div>
          </div>
        </div>

        {/* Link columns */}
        <div className="grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          <div>
            <Link to="/" className="inline-block">
              <img
                src={sravoraLogo}
                alt="SRAVORA Technologies"
                className="h-14 w-auto max-w-[220px] object-contain drop-shadow-[0_6px_24px_rgba(82,107,255,0.28)] transition duration-300 hover:scale-[1.03] sm:h-16"
              />
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/55">
              Web applications, mobile apps, e-commerce platforms, and
              AI-powered software engineering.
            </p>
            {socialLinks.length > 0 && (
              <div className="mt-6 flex items-center gap-3">
                {socialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`SRAVORA Technologies on ${social.name}`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/65 transition duration-300 hover:-translate-y-0.5 hover:border-cyan/50 hover:bg-cyan/10 hover:text-white"
                  >
                    {social.icon}
                  </a>
                ))}
              </div>
            )}
          </div>

          <nav aria-label="Footer navigation">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-white">
              Company
            </h2>
            <ul className="mt-5 space-y-3">
              {navLinks
                .filter((l) => !l.children)
                .map((l) => (
                  <li key={l.to}>
                    <FooterLink to={l.to}>{l.label}</FooterLink>
                  </li>
                ))}
              <li>
                <FooterLink to="/verify-certificate">
                  Verify Certificate
                </FooterLink>
              </li>
              <li>
                <FooterLink to="/login">Portal Login</FooterLink>
              </li>
            </ul>
          </nav>

          <nav aria-label="Footer services">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-white">
              Services
            </h2>
            <ul className="mt-5 space-y-3">
              {services.map((s) => (
                <li key={s.slug}>
                  <FooterLink to={`/services/${s.slug}`}>{s.title}</FooterLink>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-white">
              Get in touch
            </h2>
            <ul className="mt-5 space-y-4 text-sm text-white/65">
              <li>
                <a
                  href={`mailto:${company.email}`}
                  className="group flex items-center gap-3 transition-colors hover:text-white"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-cyan transition group-hover:border-cyan/40">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="break-all">{company.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={`tel:${company.phone.replace(/\s+/g, "")}`}
                  className="group flex items-center gap-3 transition-colors hover:text-white"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-cyan transition group-hover:border-cyan/40">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{company.phone}</span>
                </a>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-cyan">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>{company.address}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col gap-5 border-t border-white/[0.08] py-6 text-xs text-white/45 md:flex-row md:items-center md:justify-between">
          <p>&copy; {year} SRAVORA Technologies. All rights reserved.</p>

          <VisitorCounter count={visitorCount} />

          <div className="flex items-center justify-between gap-6 md:justify-end">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {legalLinks.map((l) => (
                <li key={l.to}>
                  <Link
                    className="transition-colors hover:text-white"
                    to={l.to}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label="Back to top"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:-translate-y-0.5 hover:border-cyan/50 hover:text-white"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <p
        aria-hidden="true"
        className="pointer-events-none select-none overflow-hidden whitespace-nowrap text-center text-[17vw] font-extrabold leading-[0.8] tracking-tighter text-white/[0.035]"
      >
        SRAVORA
      </p>
    </footer>
  );
}
