import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { z } from "zod";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  GraduationCap,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Clock,
  X,
  FileText,
  Sparkles,
  MessageSquare,
  BadgeCheck,
  Check,
  Zap,
  Search,
  Layout,
  Server,
  Layers,
  PenTool,
  Megaphone,
  Globe,
  Code2,
  CalendarClock,
  MonitorSmartphone,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import Reveal from "../components/ui/Reveal.jsx";
import FormShell from "../components/forms/FormShell.jsx";
import Button from "../components/ui/Button.jsx";
import InternshipSection from "../components/sections/InternshipSection.jsx";
import PhotoMosaic from "../components/sections/PhotoMosaic.jsx";
import Accordion from "../components/ui/Accordion.jsx";
import { lifeGallery, careerFaqs } from "../data/careerLife.js";
import { about } from "../data/company.js";
import { apiRequest } from "../services/apiClient.js";

/* ------------------------------------------------------------------ */
/* Validation + static content                                         */
/* ------------------------------------------------------------------ */

const urlOk = (v) => !v || /^https?:\/\/\S+\.\S+/.test(v);

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name."),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => !v || /^\+?[\d\s\-()]{7,20}$/.test(v),
      "Enter a valid phone number.",
    ),
  role: z.string().min(1, "Choose a role."),
  link: z
    .string()
    .trim()
    .refine(urlOk, "Enter a full link starting with https://"),
  message: z
    .string()
    .trim()
    .min(20, "Tell us a little about yourself (20 characters or more).")
    .max(3000, "Please keep it under 3000 characters."),
});

const hiringSteps = [
  [
    FileText,
    "Apply online",
    "Send your details and a resume or portfolio link.",
  ],
  [Sparkles, "Profile review", "Our team reviews your skills and experience."],
  [
    MessageSquare,
    "Conversation",
    "If there is a fit, we get in touch to talk.",
  ],
  [
    BadgeCheck,
    "Decision",
    "You hear back about the outcome of your application.",
  ],
];

const jumpLinks = [
  ["opportunities", "Open roles"],
  ["internships", "Internships"],
  ["culture", "Culture"],
  ["hiring-process", "Hiring"],
  ["life", "Life here"],
  ["faq", "FAQ"],
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const norm = (s) => String(s ?? "").toLowerCase();

const roleHay = (o) =>
  [
    o.title,
    o.type,
    o.location,
    o.summary,
    "full-time job role career",
    ...(o.responsibilities || []),
    ...(o.requirements || []),
  ]
    .map(norm)
    .join(" ");

const progHay = (p) =>
  [
    p.title,
    p.domain,
    p.description,
    p.duration,
    p.trainingFormat,
    p.eligibility,
    p.programmeFee?.feeNote,
    "internship intern student fresher training programme",
    ...(p.learningObjectives || []),
  ]
    .map(norm)
    .join(" ");

const feeText = (p) =>
  p.programmeFee?.amount != null
    ? `${p.programmeFee.currency || "INR"} ${p.programmeFee.amount}`
    : p.programmeFee?.feeNote || "Shared before enrollment";

function getDomainIcon(domain = "") {
  const d = domain.toLowerCase();
  if (d.includes("front")) return Layout;
  if (d.includes("back")) return Server;
  if (d.includes("full")) return Layers;
  if (d.includes("ui") || d.includes("ux") || d.includes("design"))
    return PenTool;
  if (d.includes("market")) return Megaphone;
  if (d.includes("web")) return Globe;
  return Code2;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* Highlights search terms inside a piece of text */
function Mark({ text, terms }) {
  if (!terms.length || !text) return <>{text}</>;
  const re = new RegExp(`(${terms.map(escapeRe).join("|")})`, "gi");
  const parts = String(text).split(re);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded bg-cyan/25 px-0.5 text-white">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, [query]);
  return matches;
}

/* Small coloured label that makes the kind of opportunity obvious */
function KindBadge({ kind }) {
  return kind === "internship" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/40 bg-cyan/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-cyan">
      <GraduationCap className="h-3 w-3" aria-hidden="true" />
      Internship
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-electric/50 bg-electric/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
      <Briefcase className="h-3 w-3" aria-hidden="true" />
      Full-time
    </span>
  );
}

function GroupHeading({ kind, title, count, hint, action }) {
  const internship = kind === "internship";
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        <span
          className={`grid h-10 w-10 place-items-center rounded-xl ${
            internship ? "bg-cyan text-[#05070C]" : "bg-electric text-white"
          }`}
        >
          {internship ? (
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Briefcase className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
        <div>
          <h3 className="text-lg font-extrabold text-white sm:text-xl">
            {title}{" "}
            <span className="ml-1 rounded-full bg-white/10 px-2 py-0.5 align-middle text-xs font-bold text-white/70">
              {count}
            </span>
          </h3>
          {hint && <p className="text-xs text-white/50">{hint}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cards                                                               */
/* ------------------------------------------------------------------ */

function RoleCard({ o, terms, onOpen, onApply }) {
  return (
    <article className="group flex h-full min-w-0 flex-col rounded-2xl border border-white/10 bg-gradient-to-b from-[#0E162B] to-[#090D18] p-5 transition duration-300 hover:-translate-y-1 hover:border-electric/50 hover:shadow-glow sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <KindBadge kind="fulltime" />
        {o.type && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/60">
            <Clock className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
            {o.type}
          </span>
        )}
      </div>

      <h3 className="mt-4 break-words text-xl font-extrabold text-white">
        <button
          type="button"
          onClick={() => onOpen(o._id)}
          className="text-left transition hover:text-cyan focus:outline-none focus-visible:underline"
        >
          <Mark text={o.title} terms={terms} />
        </button>
      </h3>

      {o.location && (
        <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-white/55">
          <MapPin className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
          <Mark text={o.location} terms={terms} />
        </p>
      )}

      {o.summary && (
        <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-white/65">
          <Mark text={o.summary} terms={terms} />
        </p>
      )}

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={() => onOpen(o._id)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/80 transition hover:text-white"
        >
          View details
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          onClick={() => onApply(o.title)}
          className="rounded-full bg-gradient-to-r from-electric to-cyan px-4 py-2 text-xs font-bold text-white transition hover:brightness-110"
        >
          Apply
        </button>
      </div>
    </article>
  );
}

function ProgrammeCard({ p, terms }) {
  const Icon = getDomainIcon(p.domain);
  return (
    <Link
      to={`/internships/${p._id}`}
      className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-cyan/25 bg-gradient-to-b from-[#0B1A2A] to-[#090D18] transition duration-300 hover:-translate-y-1 hover:border-cyan/60 hover:shadow-glow focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan"
    >
      <div className="relative h-32 w-full overflow-hidden bg-gradient-to-br from-electric/35 via-[#0A0F1C] to-cyan/25">
        {p.posterUrl ? (
          <img
            src={p.posterUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center"
          >
            <Icon className="h-14 w-14 text-white/25 transition duration-500 group-hover:scale-110 group-hover:text-cyan/70" />
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#090D18] via-transparent to-transparent"
        />
        <span className="absolute left-3 top-3">
          <KindBadge kind="internship" />
        </span>
        {p.trainingFormat && p.trainingFormat !== "To be announced" && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[10px] font-semibold text-white/85 backdrop-blur">
            <MonitorSmartphone
              className="h-3 w-3 text-cyan"
              aria-hidden="true"
            />
            {p.trainingFormat}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="text-[11px] font-bold uppercase tracking-wider text-cyan">
          <Mark text={p.domain} terms={terms} />
        </p>
        <h3 className="mt-1 break-words text-lg font-extrabold leading-snug text-white transition-colors group-hover:text-cyan sm:text-xl">
          <Mark text={p.title} terms={terms} />
        </h3>
        {p.description && (
          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-white/65">
            <Mark text={p.description} terms={terms} />
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-white/60">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1">
            <CalendarClock
              className="h-3.5 w-3.5 text-cyan"
              aria-hidden="true"
            />
            {p.duration || "Duration TBA"}
          </span>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/45">
              Programme fee
            </p>
            <p className="mt-0.5 truncate text-sm font-extrabold text-cyan">
              {feeText(p)}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cyan px-4 py-2 text-xs font-bold text-[#05070C] transition group-hover:bg-white">
            Details &amp; Apply
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Careers() {
  useSeo(
    "Careers",
    "Work with SRAVORA Technologies. Explore full-time openings or apply for our internship program.",
  );

  const isDesktop = useMediaQuery("(min-width: 640px)");
  const { hash } = useLocation();

  const [openings, setOpenings] = useState([]);
  const [loadingOpenings, setLoadingOpenings] = useState(true);
  const [programmes, setProgrammes] = useState([]);
  const [loadingProgs, setLoadingProgs] = useState(true);

  // search + filters
  const [q, setQ] = useState("");
  const [track, setTrack] = useState("all"); // all | fulltime | internship
  const [typeFilter, setTypeFilter] = useState("All");
  const [locFilter, setLocFilter] = useState("All");
  const [domainFilter, setDomainFilter] = useState("All");
  const searchRef = useRef(null);

  // overlays
  const [detailId, setDetailId] = useState("");
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState("general");

  // faq search
  const [faqQ, setFaqQ] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingOpenings(true);
    apiRequest("/careers/openings/public")
      .then((res) => {
        if (!active) return;
        setOpenings(Array.isArray(res.data?.openings) ? res.data.openings : []);
      })
      .catch(() => {
        if (active) setOpenings([]);
      })
      .finally(() => {
        if (active) setLoadingOpenings(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingProgs(true);
    apiRequest("/internships/public")
      .then((res) => {
        if (!active) return;
        setProgrammes(
          Array.isArray(res?.data?.internships) ? res.data.internships : [],
        );
      })
      .catch(() => {
        if (active) setProgrammes([]);
      })
      .finally(() => {
        if (active) setLoadingProgs(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // scroll to #hash when arriving from another page (e.g. "All Internships")
  const hashDone = useRef("");
  useEffect(() => {
    if (!hash || hashDone.current === hash) return undefined;
    const t = setTimeout(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      hashDone.current = hash;
    }, 250);
    return () => clearTimeout(t);
  }, [hash]);

  /* ---------- derived data ---------- */

  const loading = loadingOpenings || loadingProgs;

  const terms = useMemo(
    () => q.trim().toLowerCase().split(/\s+/).filter(Boolean),
    [q],
  );

  const openingTypes = useMemo(
    () => [...new Set(openings.map((o) => o.type).filter(Boolean))],
    [openings],
  );
  const openingLocations = useMemo(
    () => [...new Set(openings.map((o) => o.location).filter(Boolean))],
    [openings],
  );
  const progDomains = useMemo(
    () => [
      ...new Set(
        programmes.map((p) => (p.domain || "").trim()).filter(Boolean),
      ),
    ],
    [programmes],
  );

  const visibleOpenings = useMemo(() => {
    if (track === "internship") return [];
    return openings.filter((o) => {
      if (typeFilter !== "All" && o.type !== typeFilter) return false;
      if (locFilter !== "All" && o.location !== locFilter) return false;
      if (!terms.length) return true;
      const hay = roleHay(o);
      return terms.every((t) => hay.includes(t));
    });
  }, [openings, track, typeFilter, locFilter, terms]);

  const visibleProgrammes = useMemo(() => {
    if (track === "fulltime") return [];
    return programmes.filter((p) => {
      if (domainFilter !== "All" && (p.domain || "").trim() !== domainFilter)
        return false;
      if (!terms.length) return true;
      const hay = progHay(p);
      return terms.every((t) => hay.includes(t));
    });
  }, [programmes, track, domainFilter, terms]);

  const totalResults = visibleOpenings.length + visibleProgrammes.length;
  const filtersActive =
    terms.length > 0 ||
    typeFilter !== "All" ||
    locFilter !== "All" ||
    domainFilter !== "All" ||
    track !== "all";

  const detail = openings.find((o) => o._id === detailId) || null;

  const faqItems = useMemo(() => {
    const t = faqQ.trim().toLowerCase();
    if (!t) return careerFaqs;
    return careerFaqs.filter((item) =>
      JSON.stringify(item).toLowerCase().includes(t),
    );
  }, [faqQ]);

  const fields = useMemo(
    () => [
      {
        name: "name",
        label: "Full name",
        type: "text",
        auto: "name",
        required: true,
      },
      {
        name: "email",
        label: "Email",
        type: "email",
        auto: "email",
        required: true,
      },
      { name: "phone", label: "Phone", type: "tel", auto: "tel" },
      {
        name: "role",
        label: "Full-time role",
        type: "select",
        required: true,
        options: [
          ["general", "General full-time application"],
          ...openings.map((o) => [o.title, o.title]),
        ],
      },
      {
        name: "link",
        label: "Resume or portfolio link",
        type: "url",
        hint: "A link to your resume, GitHub or LinkedIn.",
      },
      {
        name: "message",
        label: "About you",
        type: "textarea",
        required: true,
        hint: "Your experience, skills and what you want to work on.",
      },
    ],
    [openings],
  );

  /* ---------- actions ---------- */

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const openRoleModal = (roleValue = "general") => {
    setSelectedRole(roleValue);
    setDetailId("");
    setApplyModalOpen(true);
  };

  const clearSecondary = () => {
    setTypeFilter("All");
    setLocFilter("All");
    setDomainFilter("All");
  };

  const resetFilters = () => {
    setQ("");
    setTrack("all");
    clearSecondary();
  };

  const changeTrack = (t) => {
    setTrack(t);
    clearSecondary();
  };

  const goToTrack = (t) => {
    changeTrack(t);
    scrollToSection("opportunities");
  };

  const onHeroSearch = (e) => {
    e.preventDefault();
    scrollToSection("opportunities");
  };

  /* Quick suggestion chips under the hero search */
  const suggestions = useMemo(
    () => ["Internship", ...openingTypes, ...progDomains].slice(0, 6),
    [openingTypes, progDomains],
  );

  /* ---------- effects ---------- */

  // lock page scroll while an overlay is open
  useEffect(() => {
    const locked = applyModalOpen || Boolean(detailId);
    document.body.style.overflow = locked ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [applyModalOpen, detailId]);

  // Escape closes the top-most overlay
  useEffect(() => {
    if (!applyModalOpen && !detailId) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (applyModalOpen) setApplyModalOpen(false);
      else setDetailId("");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [applyModalOpen, detailId]);

  // press "/" to jump to search
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      e.preventDefault();
      scrollToSection("opportunities");
      setTimeout(() => searchRef.current?.focus(), 350);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const activeRoleTitle =
    selectedRole === "general" ? "General Full-Time Role" : selectedRole;

  const values = about?.values || [];

  // highlight the section currently in view in the sticky nav
  const [activeSection, setActiveSection] = useState("");
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const els = jumpLinks
      .map(([id]) => document.getElementById(id))
      .filter(Boolean);
    if (els.length === 0) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActiveSection(e.target.id);
        });
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [values.length, loading]);

  const trackTabs = [
    ["all", "All", openings.length + programmes.length],
    ["fulltime", "Full-time roles", openings.length],
    ["internship", "Internships", programmes.length],
  ];

  const showTypeFilters =
    track === "fulltime" &&
    (openingTypes.length > 1 || openingLocations.length > 1);
  const showDomainFilters = track === "internship" && progDomains.length > 1;

  return (
    <div className="bg-[#05070C] text-white">
      {/* ───────── Hero ───────── */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#04060A]">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-electric/25 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-cyan/10 blur-[120px]"
        />

        <div className="container-x relative grid gap-10 py-14 sm:py-20 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-14">
          <motion.div
            className="min-w-0"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="inline-flex items-center gap-2 rounded-full border border-cyan/30 bg-cyan/10 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Careers at SRAVORA</span>
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Find your place,{" "}
              <span className="text-gradient">build what matters.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              Full-time roles for people ready to own real work, and paid
              internship programmes for students and freshers. Search below or
              pick your path.
            </p>

            {/* Search */}
            <form
              onSubmit={onHeroSearch}
              role="search"
              className="mt-7 flex max-w-xl items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] p-2 pl-4 shadow-lg shadow-black/30 backdrop-blur transition focus-within:border-cyan/60"
            >
              <Search
                className="h-5 w-5 shrink-0 text-white/50"
                aria-hidden="true"
              />
              <label htmlFor="hero-search" className="sr-only">
                Search roles and internships
              </label>
              <input
                id="hero-search"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search roles, internships, skills…"
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white placeholder:text-white/40 focus:outline-none sm:text-base"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-gradient-to-r from-electric to-cyan px-4 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
              >
                Search
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs text-white/45">Try:</span>
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    if (s === "Internship") {
                      goToTrack("internship");
                    } else {
                      changeTrack("all");
                      setQ(s);
                      scrollToSection("opportunities");
                    }
                  }}
                  className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70 transition hover:border-cyan/50 hover:text-white"
                >
                  {s}
                </button>
              ))}
            </div>
          </motion.div>

          {/* Where do you fit */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.6,
              delay: 0.12,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative min-w-0 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#0F1830]/95 to-[#080C16]/95 p-5 shadow-2xl shadow-black/50 backdrop-blur sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/70 to-transparent"
            />
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-white/55">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan/70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan" />
              </span>
              Where do you fit?
            </p>

            <div className="mt-4 space-y-3">
              <button
                type="button"
                onClick={() => goToTrack("fulltime")}
                className="group flex w-full items-center gap-4 rounded-2xl border border-electric/40 bg-electric/10 p-4 text-left transition hover:border-electric hover:bg-electric/20"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-electric text-white">
                  <Briefcase className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold text-white">
                    Full-time roles
                  </span>
                  <span className="block text-xs text-white/60">
                    {loadingOpenings
                      ? "Loading…"
                      : `${openings.length} open ${
                          openings.length === 1 ? "position" : "positions"
                        } · for professionals`}
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => goToTrack("internship")}
                className="group flex w-full items-center gap-4 rounded-2xl border border-cyan/40 bg-cyan/10 p-4 text-left transition hover:border-cyan hover:bg-cyan/20"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan text-[#05070C]">
                  <GraduationCap className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold text-white">
                    Internships
                  </span>
                  <span className="block text-xs text-white/60">
                    {loadingProgs
                      ? "Loading…"
                      : `${programmes.length} ${
                          programmes.length === 1 ? "programme" : "programmes"
                        } · for students & freshers`}
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => openRoleModal("general")}
                className="group flex w-full items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:border-white/30 hover:bg-white/[0.06]"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                  <Sparkles className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold text-white">
                    General application
                  </span>
                  <span className="block text-xs text-white/60">
                    Don&apos;t see your role? Tell us about yourself
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white"
                  aria-hidden="true"
                />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ───────── In-page navigation ───────── */}
      <div className="sticky top-16 z-30 border-b border-white/10 bg-[#05070C]/85 backdrop-blur-xl sm:top-[72px]">
        <nav
          aria-label="On this page"
          className="container-x flex gap-1.5 overflow-x-auto py-2.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {jumpLinks.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection(id);
              }}
              aria-current={activeSection === id ? "true" : undefined}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeSection === id
                  ? "bg-electric text-white shadow-glow"
                  : "text-white/60 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              {label}
            </a>
          ))}
        </nav>
      </div>

      {/* ───────── Opportunity explorer ───────── */}
      <section
        id="opportunities"
        className="scroll-mt-32 border-b border-white/10 bg-gradient-to-b from-[#05070C] to-[#080D18] py-12 sm:py-16"
      >
        <div className="container-x">
          <Reveal>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              Opportunities
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              Find your fit
            </h2>
            <p className="mt-2 max-w-xl text-sm text-white/60 sm:text-base">
              One search for everything. Switch between full-time roles and
              internship programmes, or view both.
            </p>
          </Reveal>

          {/* Control bar */}
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              {/* Track tabs */}
              <div
                role="tablist"
                aria-label="Opportunity type"
                className="flex shrink-0 gap-1 overflow-x-auto rounded-xl bg-[#05070C] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {trackTabs.map(([key, label, count]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={track === key}
                    onClick={() => changeTrack(key)}
                    className={`flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                      track === key
                        ? key === "internship"
                          ? "bg-cyan text-[#05070C]"
                          : "bg-electric text-white shadow-glow"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    {label}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        track === key
                          ? "bg-black/20"
                          : "bg-white/10 text-white/60"
                      }`}
                    >
                      {loading ? "…" : count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45"
                  aria-hidden="true"
                />
                <label htmlFor="explorer-search" className="sr-only">
                  Search opportunities
                </label>
                <input
                  id="explorer-search"
                  ref={searchRef}
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by title, skill, domain or location…  (press / to focus)"
                  className="w-full rounded-xl border border-white/10 bg-[#05070C] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-white/35 focus:border-cyan/60 focus:outline-none"
                />
                {q && (
                  <button
                    type="button"
                    onClick={() => setQ("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Secondary filters (change with the selected tab) */}
            {(showTypeFilters || showDomainFilters) && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                {showTypeFilters && openingTypes.length > 1 && (
                  <div
                    role="group"
                    aria-label="Filter by employment type"
                    className="flex flex-wrap gap-1.5"
                  >
                    {["All", ...openingTypes].map((t) => (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={typeFilter === t}
                        onClick={() => setTypeFilter(t)}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          typeFilter === t
                            ? "border-electric bg-electric/20 text-white"
                            : "border-white/15 text-white/60 hover:border-white/35 hover:text-white"
                        }`}
                      >
                        {t === "All" ? "Any type" : t}
                      </button>
                    ))}
                  </div>
                )}

                {showTypeFilters && openingLocations.length > 1 && (
                  <>
                    <label htmlFor="loc-filter" className="sr-only">
                      Filter by location
                    </label>
                    <select
                      id="loc-filter"
                      value={locFilter}
                      onChange={(e) => setLocFilter(e.target.value)}
                      className="rounded-full border border-white/15 bg-[#05070C] px-3 py-1.5 text-xs font-semibold text-white/75 focus:border-cyan/60 focus:outline-none"
                    >
                      <option value="All">Any location</option>
                      {openingLocations.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </>
                )}

                {showDomainFilters && (
                  <div
                    role="group"
                    aria-label="Filter internships by domain"
                    className="flex flex-wrap gap-1.5"
                  >
                    {["All", ...progDomains].map((d) => (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={domainFilter === d}
                        onClick={() => setDomainFilter(d)}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          domainFilter === d
                            ? "border-cyan bg-cyan/15 text-cyan"
                            : "border-white/15 text-white/60 hover:border-white/35 hover:text-white"
                        }`}
                      >
                        {d === "All" ? "All domains" : d}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Result summary */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-white/60" aria-live="polite">
              {loading ? (
                "Loading opportunities…"
              ) : (
                <>
                  Showing <b className="text-white">{totalResults}</b>{" "}
                  {totalResults === 1 ? "result" : "results"}
                  {terms.length > 0 && (
                    <>
                      {" "}
                      for <b className="text-white">&ldquo;{q.trim()}&rdquo;</b>
                    </>
                  )}
                </>
              )}
            </p>
            {filtersActive && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-cyan transition hover:text-white"
              >
                Clear all filters
              </button>
            )}
          </div>

          {/* Results */}
          {loading ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-56 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
                />
              ))}
            </div>
          ) : totalResults === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center sm:p-12">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.06] text-white/60">
                <Search className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-lg font-bold text-white">
                {filtersActive
                  ? "Nothing matches your search"
                  : "No open opportunities right now"}
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-white/60">
                {filtersActive
                  ? "Try a different keyword, or clear the filters. You can also send a general application."
                  : "We always welcome general applications. Please check back soon for new roles and internship batches."}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {filtersActive && (
                  <Button type="button" onClick={resetFilters}>
                    Clear filters
                  </Button>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => openRoleModal("general")}
                >
                  General application
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-10">
              {visibleOpenings.length > 0 && (
                <div>
                  <GroupHeading
                    kind="fulltime"
                    title="Full-time roles"
                    count={visibleOpenings.length}
                    hint="For experienced developers and designers"
                  />
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {visibleOpenings.map((o) => (
                      <RoleCard
                        key={o._id}
                        o={o}
                        terms={terms}
                        onOpen={setDetailId}
                        onApply={openRoleModal}
                      />
                    ))}
                  </div>
                </div>
              )}

              {visibleProgrammes.length > 0 && (
                <div>
                  <GroupHeading
                    kind="internship"
                    title="Internship programmes"
                    count={visibleProgrammes.length}
                    hint="Paid, mentor-led training for students and freshers"
                    action={
                      <button
                        type="button"
                        onClick={() => scrollToSection("internships")}
                        className="text-xs font-semibold text-cyan transition hover:text-white"
                      >
                        How the programme works ↓
                      </button>
                    }
                  />
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {visibleProgrammes.map((p) => (
                      <ProgrammeCard key={p._id} p={p} terms={terms} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ───────── Internships (programme overview) ───────── */}
      <InternshipSection
        programmes={programmes}
        loading={loadingProgs}
        showListing={false}
        onBrowse={() => goToTrack("internship")}
      />

      {/* ───────── How we work (bento) ───────── */}
      {values.length > 0 && (
        <section
          id="culture"
          className="scroll-mt-32 border-y border-white/10 bg-[#05070C] py-14 sm:py-20"
        >
          <div className="container-x">
            <Reveal className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                Culture
              </p>
              <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
                How we work
              </h2>
            </Reveal>

            <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {values.map(([t, d], i) => (
                <Reveal
                  key={t}
                  delay={i * 0.05}
                  className={i === 0 ? "lg:col-span-2" : ""}
                >
                  <li
                    className={`h-full list-none rounded-3xl border p-6 transition duration-300 hover:-translate-y-1 sm:p-7 ${
                      i === 0
                        ? "border-electric/40 bg-gradient-to-br from-electric/20 via-[#0A1128] to-[#090D16]"
                        : "border-white/10 bg-white/[0.025] hover:border-white/25"
                    }`}
                  >
                    <span className="bg-gradient-to-br from-electric to-cyan bg-clip-text text-4xl font-black leading-none text-transparent opacity-80">
                      0{i + 1}
                    </span>
                    <h3 className="mt-3 text-xl font-extrabold text-white">
                      {t}
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-white/65">
                      {d}
                    </p>
                  </li>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ───────── Hiring process ───────── */}
      <section
        id="hiring-process"
        className="scroll-mt-32 border-b border-white/10 bg-gradient-to-b from-[#05070C] to-[#080D18] py-14 sm:py-20"
      >
        <div className="container-x">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              Hiring process
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              How applying works
            </h2>
          </Reveal>

          <ol className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {hiringSteps.map(([StepIcon, t, d], i) => (
              <Reveal key={t} delay={i * 0.06} className="h-full">
                <li className="relative h-full list-none rounded-2xl border border-white/10 bg-white/[0.025] p-6 transition duration-300 hover:-translate-y-1 hover:border-electric/40">
                  <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-electric/30 to-cyan/20 text-cyan">
                    <StepIcon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-mono text-xs font-bold text-white/40">
                    STEP 0{i + 1}
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-white">{t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/60">
                    {d}
                  </p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── Life at SRAVORA ───────── */}
      <section
        id="life"
        className="scroll-mt-32 border-b border-white/10 bg-[#05070C] py-14 sm:py-20"
      >
        <div className="container-x">
          <PhotoMosaic
            eyebrow="Life at SRAVORA"
            title="A look at how we work together"
            text="Small team, clear ownership and a lot of learning from each other."
            items={lifeGallery}
          />
        </div>
      </section>

      {/* ───────── FAQ (searchable) ───────── */}
      <section
        id="faq"
        className="scroll-mt-32 border-b border-white/10 bg-gradient-to-b from-[#05070C] to-[#080D18] py-14 sm:py-20"
      >
        <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal className="lg:sticky lg:top-40 lg:self-start">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              FAQ
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              Questions, answered
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65 sm:text-base">
              Quick answers about applying, the hiring process and the
              internship programme.
            </p>

            <div className="relative mt-5 max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45"
                aria-hidden="true"
              />
              <label htmlFor="faq-search" className="sr-only">
                Search questions
              </label>
              <input
                id="faq-search"
                type="search"
                value={faqQ}
                onChange={(e) => setFaqQ(e.target.value)}
                placeholder="Search questions…"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/35 focus:border-cyan/60 focus:outline-none"
              />
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            {faqItems.length > 0 ? (
              <Accordion key={faqQ} items={faqItems} />
            ) : (
              <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center">
                <p className="font-bold text-white">No matching questions</p>
                <p className="mt-1 text-sm text-white/60">
                  Try another word, or send us a general application and ask
                  there.
                </p>
                <button
                  type="button"
                  onClick={() => setFaqQ("")}
                  className="mt-4 text-sm font-semibold text-cyan transition hover:text-white"
                >
                  Clear search
                </button>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* ───────── Closing CTA ───────── */}
      <section className="bg-[#05070C] py-14 sm:py-20">
        <div className="container-x">
          <Reveal>
            <div className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl border border-electric/30 bg-gradient-to-r from-[#0C1426] via-[#0A1128] to-[#0A1A24] p-6 sm:flex-row sm:items-center sm:p-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-electric/25 blur-[100px]"
              />
              <div className="relative max-w-xl">
                <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-cyan">
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  Open door
                </span>
                <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                  Don&apos;t see the right role?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/65 sm:text-base">
                  Tell us about yourself and what you want to work on. We read
                  every application.
                </p>
              </div>
              <Button
                type="button"
                onClick={() => openRoleModal("general")}
                className="group relative w-full shrink-0 justify-center sm:w-auto"
              >
                <span>Send general application</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────── Role detail drawer / bottom sheet ───────── */}
      <AnimatePresence>
        {detail && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-detail-title"
            className="fixed inset-0 z-50"
          >
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetailId("")}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />

            <motion.aside
              initial={isDesktop ? { x: "100%" } : { y: "100%" }}
              animate={isDesktop ? { x: 0 } : { y: 0 }}
              exit={isDesktop ? { x: "100%" } : { y: "100%" }}
              transition={{
                type: "tween",
                duration: 0.28,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute inset-x-0 bottom-0 flex max-h-[90dvh] flex-col overflow-hidden rounded-t-3xl border border-white/15 bg-[#0A0F1C] shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[34rem] sm:rounded-none sm:rounded-l-3xl"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-electric/70 to-transparent"
              />

              <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5 sm:p-7">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <KindBadge kind="fulltime" />
                    {detail.type && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-white/75">
                        <Clock
                          className="h-3 w-3 text-cyan"
                          aria-hidden="true"
                        />
                        {detail.type}
                      </span>
                    )}
                    {detail.location && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-white/75">
                        <MapPin
                          className="h-3 w-3 text-cyan"
                          aria-hidden="true"
                        />
                        {detail.location}
                      </span>
                    )}
                  </div>
                  <h3
                    id="role-detail-title"
                    className="mt-3 break-words text-2xl font-extrabold text-white sm:text-3xl"
                  >
                    {detail.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailId("")}
                  aria-label="Close role details"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 sm:p-7">
                {detail.summary && (
                  <p className="text-sm leading-relaxed text-white/75 sm:text-base">
                    {detail.summary}
                  </p>
                )}

                {detail.responsibilities?.length > 0 && (
                  <div className="mt-7">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-cyan">
                      What you will do
                    </h4>
                    <ul className="mt-3 space-y-2.5 text-sm text-white/75">
                      {detail.responsibilities.map((r) => (
                        <li key={r} className="flex gap-2.5">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-cyan"
                            aria-hidden="true"
                          />
                          <span className="min-w-0">{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {detail.requirements?.length > 0 && (
                  <div className="mt-7">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-electric">
                      What we look for
                    </h4>
                    <ul className="mt-3 space-y-2.5 text-sm text-white/75">
                      {detail.requirements.map((r) => (
                        <li key={r} className="flex gap-2.5">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-electric"
                            aria-hidden="true"
                          />
                          <span className="min-w-0">{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3 border-t border-white/10 bg-[#080C16] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <p className="text-xs text-white/45">
                  Not sure it fits? You can still send a general application.
                </p>
                <Button
                  type="button"
                  onClick={() => openRoleModal(detail.title)}
                  className="group w-full justify-center sm:w-auto"
                >
                  <span>Apply for this role</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* ───────── Application modal ───────── */}
      <AnimatePresence>
        {applyModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="career-modal-title"
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setApplyModalOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0A0F1C] p-5 shadow-2xl shadow-black sm:p-8"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-electric/70 to-transparent"
              />

              <div className="mb-6 flex items-start justify-between gap-4 border-b border-white/10 pb-5">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                    Full-Time Application
                  </p>
                  <h3
                    id="career-modal-title"
                    className="mt-1 break-words text-xl font-extrabold text-white sm:text-2xl"
                  >
                    {activeRoleTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setApplyModalOpen(false)}
                  aria-label="Close application form"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <FormShell
                type="career"
                schema={schema}
                fields={fields}
                defaultValues={{
                  name: "",
                  email: "",
                  phone: "",
                  role: selectedRole,
                  link: "",
                  message: "",
                }}
                presetField={
                  selectedRole
                    ? { name: "role", value: selectedRole }
                    : undefined
                }
                submitLabel="Submit Application"
                successTitle="Application sent"
                successText="Thank you for applying. Our team will review your profile and reach out if there is a fit."
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
