import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  GraduationCap,
  ArrowRight,
  MapPin,
  Clock,
  Loader2,
  X,
  Users,
  Rocket,
  Award,
  LayoutDashboard,
  FileText,
  Sparkles,
  MessageSquare,
  BadgeCheck,
  Check,
  Zap,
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
  skills: z
    .string()
    .trim()
    .min(2, "Please list your technical skills.")
    .max(600, "Please keep it under 600 characters."),
  resume: z
    .any()
    .refine((f) => f && f.length > 0, "Please upload your resume.")
    .refine(
      (f) => !f?.[0] || /\.(pdf|docx?)$/i.test(f[0].name),
      "Supported formats: PDF, DOC, or DOCX.",
    )
    .refine(
      (f) => !f?.[0] || f[0].size <= 5 * 1024 * 1024,
      "File size must be 5 MB or smaller.",
    ),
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
  [FileText, "Apply online", "Send your details, technical skills and resume."],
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
  ["full-time-roles", "Open roles"],
  ["culture", "Culture"],
  ["hiring-process", "Hiring"],
  ["life", "Life here"],
  ["internships", "Internships"],
  ["faq", "FAQ"],
];

const studentPerks = [
  [Users, "Mentor guidance"],
  [Rocket, "Real project work"],
  [LayoutDashboard, "Progress tracking"],
  [Award, "Completion certificate"],
];

export default function Careers() {
  useSeo(
    "Careers",
    "Work with SRAVORA Technologies. Explore full-time openings or apply for our internship program.",
  );

  const [openings, setOpenings] = useState([]);
  const [loadingOpenings, setLoadingOpenings] = useState(true);
  const [selectedId, setSelectedId] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState("general");

  useEffect(() => {
    let active = true;
    setLoadingOpenings(true);
    apiRequest("/careers/openings/public")
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data?.openings) ? res.data.openings : [];
        setOpenings(list);
        if (list[0]?._id) setSelectedId(list[0]._id);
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

  const openingTypes = useMemo(
    () => ["All", ...new Set(openings.map((o) => o.type).filter(Boolean))],
    [openings],
  );
  const visibleOpenings = useMemo(
    () =>
      openings.filter(
        (o) =>
          (typeFilter === "All" || o.type === typeFilter) &&
          `${o.title} ${o.location} ${o.summary}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [openings, typeFilter, query],
  );
  const selectedOpening =
    visibleOpenings.find((o) => o._id === selectedId) ||
    visibleOpenings[0] ||
    null;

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
        name: "skills",
        label: "Technical skills",
        type: "text",
        required: true,
        hint: "e.g., React, Node.js, MongoDB, Git",
      },
      {
        name: "resume",
        label: "Resume",
        type: "file",
        required: true,
        accept:
          ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        hint: "PDF, DOC or DOCX · Max 5 MB",
      },
      {
        name: "link",
        label: "Portfolio, GitHub or LinkedIn link",
        type: "url",
        hint: "A link to your work or profile.",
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

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  // Scroll to the section named in the link, e.g. /careers#internships
  useEffect(() => {
    if (!window.location.hash) return undefined;
    const t = setTimeout(
      () => scrollToSection(window.location.hash.slice(1)),
      400,
    );
    return () => clearTimeout(t);
  }, []);

  const openRoleModal = (roleValue = "general") => {
    setSelectedRole(roleValue);
    setApplyModalOpen(true);
  };

  useEffect(() => {
    document.body.style.overflow = applyModalOpen ? "hidden" : "";
    const onKey = (e) => {
      if (e.key === "Escape") setApplyModalOpen(false);
    };
    if (applyModalOpen) document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [applyModalOpen]);

  const activeRoleTitle =
    selectedRole === "general" ? "General Full-Time Role" : selectedRole;

  const values = about?.values || [];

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
  }, [values.length, loadingOpenings]);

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

        <div className="container-x relative grid gap-12 py-16 sm:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="inline-flex items-center gap-2 rounded-full border border-cyan/30 bg-cyan/10 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Careers at SRAVORA</span>
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Build software that matters,{" "}
              <span className="text-gradient">with people who care.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              Join a focused engineering studio where clear thinking,
              craftsmanship and ownership come first. Whether you are
              experienced or just starting out, there is a place to grow.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                type="button"
                onClick={() => scrollToSection("full-time-roles")}
                className="group"
              >
                <span>See open roles</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Button>
              <Button
                type="button"
                variant="onDark"
                onClick={() => scrollToSection("internships")}
              >
                <GraduationCap
                  className="h-4 w-4 text-cyan"
                  aria-hidden="true"
                />
                <span>Internships for students</span>
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-white/60">
              {[
                "Mentor-led growth",
                "Real project work",
                "Clear hiring process",
              ].map((t) => (
                <li key={t} className="flex list-none items-center gap-2">
                  <Check className="h-4 w-4 text-cyan" aria-hidden="true" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.6,
              delay: 0.12,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#0F1830]/95 to-[#080C16]/95 p-6 shadow-2xl shadow-black/50 backdrop-blur sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/70 to-transparent"
            />
            <div className="flex items-end justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-white/55">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan/70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan" />
                  </span>
                  Hiring now
                </p>
                <p className="mt-2 bg-gradient-to-b from-white to-[#B9C4FF] bg-clip-text text-5xl font-extrabold text-transparent">
                  {loadingOpenings ? "…" : openings.length}
                </p>
                <p className="text-sm text-white/55">
                  {openings.length === 1 ? "open position" : "open positions"}
                </p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-electric to-cyan text-white">
                <Briefcase className="h-6 w-6" aria-hidden="true" />
              </span>
            </div>

            {openings.length > 0 ? (
              <ul className="mt-4 space-y-2">
                {openings.slice(0, 3).map((o) => (
                  <li key={o._id} className="list-none">
                    <button
                      type="button"
                      onClick={() => {
                        setTypeFilter("All");
                        setQuery("");
                        setSelectedId(o._id);
                        scrollToSection("full-time-roles");
                      }}
                      className="group flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left transition hover:border-electric/50 hover:bg-white/[0.06]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-white">
                          {o.title}
                        </span>
                        <span className="block truncate text-xs text-white/50">
                          {o.type} · {o.location}
                        </span>
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-cyan"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              !loadingOpenings && (
                <p className="mt-4 text-sm leading-relaxed text-white/60">
                  No open roles at the moment, but we always welcome a general
                  application.
                </p>
              )
            )}

            <button
              type="button"
              onClick={() => openRoleModal("general")}
              className="mt-5 text-sm font-semibold text-cyan transition hover:text-white"
            >
              Send a general application →
            </button>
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

      {/* ───────── Two paths ───────── */}
      <section className="border-b border-white/10 bg-[#05070C] py-14 sm:py-20">
        <div className="container-x">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              Choose your path
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              Two ways to join us
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <Reveal>
              <div className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#0C1426] to-[#090D16] p-7 transition duration-300 hover:-translate-y-1 hover:border-electric/40 sm:p-9">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-electric/15 text-electric">
                  <Briefcase className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-2xl font-extrabold text-white">
                  Full-time roles
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-white/65 sm:text-base">
                  For developers and designers who want to own real work in a
                  small, focused team.
                </p>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {["Engineering", "Design", "Full-time"].map((t) => (
                    <li
                      key={t}
                      className="list-none rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-white/70"
                    >
                      {t}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => scrollToSection("full-time-roles")}
                  className="group mt-6 inline-flex items-center gap-2 self-start text-sm font-bold text-white"
                >
                  <span>View open roles</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-electric/40 bg-gradient-to-br from-electric/25 via-[#0A1128] to-cyan/20 p-7 shadow-glow transition duration-300 hover:-translate-y-1 hover:border-cyan/60 sm:p-9">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-cyan/20 blur-[70px]"
                />
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#05070C]">
                  <GraduationCap className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-2xl font-extrabold text-white">
                  Internship programme
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">
                  A paid, mentor-guided programme for students and freshers to
                  build real projects and earn a certificate.
                </p>
                <ul className="mt-5 grid flex-1 grid-cols-2 gap-x-4 gap-y-2.5">
                  {studentPerks.map(([PerkIcon, label]) => (
                    <li
                      key={label}
                      className="flex list-none items-center gap-2 text-sm text-white/85"
                    >
                      <PerkIcon
                        className="h-4 w-4 shrink-0 text-cyan"
                        aria-hidden="true"
                      />
                      <span>{label}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => scrollToSection("internships")}
                  className="group mt-6 inline-flex items-center gap-2 self-start rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#05070C] transition hover:bg-cyan"
                >
                  <span>Explore internships</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ───────── Open roles: list + detail ───────── */}
      <section
        id="full-time-roles"
        className="scroll-mt-32 border-b border-white/10 bg-gradient-to-b from-[#05070C] to-[#080D18] py-14 sm:py-20"
      >
        <div className="container-x">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                  Full-time positions
                </p>
                <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
                  Current openings
                </h2>
              </div>
              <div className="grid w-full gap-3 sm:grid-cols-[1fr_16rem]">
                <input
                  type="search"
                  aria-label="Search open roles"
                  placeholder="Search open roles"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="h-12 w-full min-w-0 rounded-xl border border-white/15 bg-[#0A0F1C] px-4 text-base text-white focus:border-cyan focus:outline-none sm:text-sm"
                />
                <select
                  aria-label="All job types"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="h-12 w-full min-w-0 rounded-xl border border-white/15 bg-[#0A0F1C] px-4 text-base text-white focus:border-cyan focus:outline-none sm:text-sm"
                >
                  {openingTypes.map((t) => (
                    <option key={t} value={t}>
                      {t === "All" ? "All job types" : t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Reveal>

          {loadingOpenings ? (
            <div className="mt-10 flex items-center gap-3 text-sm text-white/60">
              <Loader2 className="h-5 w-5 animate-spin text-cyan" />
              <span>Loading open positions…</span>
            </div>
          ) : openings.length === 0 ? (
            <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:flex-row sm:items-center">
              <p className="text-white/70">
                There are no open full-time positions right now, but we always
                welcome general applications.
              </p>
              <Button
                type="button"
                variant="secondary"
                onClick={() => openRoleModal("general")}
                className="shrink-0"
              >
                General application
              </Button>
            </div>
          ) : (
            <div className="mt-10 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
              <ul className="space-y-2.5 lg:max-h-[34rem] lg:overflow-y-auto lg:pr-1">
                {visibleOpenings.length === 0 && (
                  <li className="list-none text-sm text-white/60">
                    No roles match your search.
                  </li>
                )}
                {visibleOpenings.map((o) => {
                  const active = selectedOpening?._id === o._id;
                  return (
                    <li key={o._id} className="list-none">
                      <button
                        type="button"
                        onClick={() => setSelectedId(o._id)}
                        aria-current={active}
                        className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition duration-200 ${
                          active
                            ? "border-electric/70 bg-gradient-to-r from-electric/20 to-electric/5 shadow-glow"
                            : "border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.05]"
                        }`}
                      >
                        <span
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                            active
                              ? "bg-gradient-to-br from-electric to-cyan text-white"
                              : "bg-[#05070C] text-cyan"
                          }`}
                        >
                          <Briefcase className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-bold text-white">
                            {o.title}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-white/55">
                            {o.type} · {o.location}
                          </span>
                        </span>
                        <ArrowRight
                          className={`h-4 w-4 shrink-0 transition ${
                            active ? "text-cyan" : "text-white/25"
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="lg:sticky lg:top-24 lg:self-start">
                <AnimatePresence mode="wait">
                  {selectedOpening && (
                    <motion.article
                      key={selectedOpening._id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#0E162B] to-[#090D18] p-6 shadow-soft sm:p-8"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-electric/70 to-transparent"
                      />
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1 text-cyan">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {selectedOpening.type}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-white/75">
                          <MapPin
                            className="h-3.5 w-3.5 text-cyan"
                            aria-hidden="true"
                          />
                          {selectedOpening.location}
                        </span>
                      </div>

                      <h3 className="mt-4 text-2xl font-extrabold text-white sm:text-3xl">
                        {selectedOpening.title}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">
                        {selectedOpening.summary}
                      </p>

                      <div className="mt-7 grid gap-7 sm:grid-cols-2">
                        {selectedOpening.responsibilities?.length > 0 && (
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-widest text-cyan">
                              What you will do
                            </h4>
                            <ul className="mt-3 space-y-2.5 text-sm text-white/75">
                              {selectedOpening.responsibilities.map((r) => (
                                <li key={r} className="flex gap-2.5">
                                  <Check
                                    className="mt-0.5 h-4 w-4 shrink-0 text-cyan"
                                    aria-hidden="true"
                                  />
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {selectedOpening.requirements?.length > 0 && (
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-widest text-electric">
                              What we look for
                            </h4>
                            <ul className="mt-3 space-y-2.5 text-sm text-white/75">
                              {selectedOpening.requirements.map((r) => (
                                <li key={r} className="flex gap-2.5">
                                  <Check
                                    className="mt-0.5 h-4 w-4 shrink-0 text-electric"
                                    aria-hidden="true"
                                  />
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
                        <p className="text-xs text-white/45">
                          Not sure it fits? You can still send a general
                          application.
                        </p>
                        <Button
                          type="button"
                          onClick={() => openRoleModal(selectedOpening.title)}
                          className="group"
                        >
                          <span>Apply for this role</span>
                          <ArrowRight
                            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    </motion.article>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ───────── How we work (bento) ───────── */}
      {values.length > 0 && (
        <section
          id="culture"
          className="scroll-mt-32 border-b border-white/10 bg-[#05070C] py-14 sm:py-20"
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
                    className={`h-full list-none rounded-3xl border p-7 transition duration-300 hover:-translate-y-1 ${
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

          <ol className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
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

      <InternshipSection />

      {/* ───────── FAQ ───────── */}
      <section
        id="faq"
        className="scroll-mt-32 border-t border-white/10 bg-gradient-to-b from-[#05070C] to-[#080D18] py-14 sm:py-20"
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
          </Reveal>
          <Reveal delay={0.08}>
            <Accordion items={careerFaqs} />
          </Reveal>
        </div>
      </section>

      {/* ───────── Closing CTA ───────── */}
      <section className="bg-[#05070C] py-14 sm:py-20">
        <div className="container-x">
          <Reveal>
            <div className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl border border-electric/30 bg-gradient-to-r from-[#0C1426] via-[#0A1128] to-[#0A1A24] p-8 sm:flex-row sm:items-center sm:p-12">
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
                className="group relative shrink-0"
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

      <AnimatePresence>
        {applyModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="career-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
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
              className="relative z-10 max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0A0F1C] p-6 shadow-2xl shadow-black sm:p-8"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-electric/70 to-transparent"
              />

              <div className="mb-6 flex items-start justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                    Full-Time Application
                  </p>
                  <h3
                    id="career-modal-title"
                    className="mt-1 text-xl font-extrabold text-white sm:text-2xl"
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
                  skills: "",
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
