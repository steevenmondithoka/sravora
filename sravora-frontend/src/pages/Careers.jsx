import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  GraduationCap,
  ArrowRight,
  ChevronDown,
  MapPin,
  Clock,
  Loader2,
  X,
  Users,
  Rocket,
  Award,
  LayoutDashboard,
  Sparkles,
  Code2,
  FileText,
  MessageSquare,
  BadgeCheck,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import Reveal from "../components/ui/Reveal.jsx";
import FormShell from "../components/forms/FormShell.jsx";
import Button from "../components/ui/Button.jsx";
import InternshipSection from "../components/sections/InternshipSection.jsx";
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

export default function Careers() {
  useSeo(
    "Careers",
    "Work with SRAVORA Technologies. Explore full-time openings or apply for our internship program.",
  );

  const [openings, setOpenings] = useState([]);
  const [loadingOpenings, setLoadingOpenings] = useState(true);
  const [expandedId, setExpandedId] = useState("");
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState("general");
  const [typeFilter, setTypeFilter] = useState("All");

  const openingTypes = useMemo(
    () => ["All", ...new Set(openings.map((o) => o.type).filter(Boolean))],
    [openings],
  );
  const visibleOpenings = useMemo(
    () =>
      typeFilter === "All"
        ? openings
        : openings.filter((o) => o.type === typeFilter),
    [openings, typeFilter],
  );

  useEffect(() => {
    let active = true;
    setLoadingOpenings(true);
    apiRequest("/careers/openings/public")
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data?.openings) ? res.data.openings : [];
        setOpenings(list);
        if (list[0]?._id) {
          setExpandedId(list[0]._id);
        }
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

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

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

  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title="Build software that matters, with people who care."
        text="Join a focused engineering studio where clear thinking, craftsmanship, and ownership come first."
        crumbs={[{ label: "Careers" }]}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={() => scrollToSection("full-time-roles")}
            className="group"
          >
            <Briefcase className="h-4 w-4" aria-hidden="true" />
            <span>Full-Time Roles</span>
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
            <GraduationCap className="h-4 w-4 text-cyan" aria-hidden="true" />
            <span>Internship Program</span>
          </Button>
        </div>
        <ul className="mt-6 flex flex-wrap gap-2 text-xs font-semibold text-white/75">
          <li className="list-none rounded-full border border-white/15 bg-white/[0.05] px-3 py-1">
            {loadingOpenings
              ? "Checking openings…"
              : `${openings.length} full-time ${
                  openings.length === 1 ? "opening" : "openings"
                }`}
          </li>
          <li className="list-none rounded-full border border-white/15 bg-white/[0.05] px-3 py-1">
            Internships for students &amp; freshers
          </li>
          <li className="list-none rounded-full border border-white/15 bg-white/[0.05] px-3 py-1">
            Mentor-guided, project-based
          </li>
        </ul>
      </PageHeader>

      <div className="border-b border-white/10 bg-[#05070C] py-5">
        <p className="mb-3 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-white/40">
          What we build with
        </p>
        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[
              "React",
              "Node.js",
              "Express",
              "MongoDB",
              "Tailwind CSS",
              "REST APIs",
              "Git & GitHub",
              "UI / UX",
            ]
              .concat([
                "React",
                "Node.js",
                "Express",
                "MongoDB",
                "Tailwind CSS",
                "REST APIs",
                "Git & GitHub",
                "UI / UX",
              ])
              .map((t, i) => (
                <span key={`${t}-${i}`} className="tech-chip">
                  <Code2 className="h-3.5 w-3.5 text-cyan" />
                  {t}
                </span>
              ))}
          </div>
        </div>
      </div>

      <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-b from-[#05070C] to-[#080D18] py-14 sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-electric/15 blur-[110px]"
        />
        <div className="container-x relative">
          <Reveal>
            <div className="relative grid gap-8 overflow-hidden rounded-3xl border border-electric/30 bg-gradient-to-br from-electric/25 via-[#0A0F1C] to-cyan/20 p-6 sm:p-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
              <div
                aria-hidden="true"
                className="aurora pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-cyan/25 blur-[90px]"
              />
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-cyan/30 bg-cyan/10 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                  <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Students &amp; Freshers</span>
                </p>
                <h2 className="mt-4 text-2xl font-extrabold text-white sm:text-4xl">
                  Start your career with{" "}
                  <span className="text-shimmer">real projects</span>, not just
                  theory.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">
                  Join our internship programme to learn with a mentor, work on
                  guided tasks and earn a certificate you can add to your
                  resume.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    type="button"
                    onClick={() => scrollToSection("internships")}
                    className="group"
                  >
                    <span>Explore internships</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Button>
                </div>
              </div>
              <ul className="relative grid grid-cols-2 gap-3">
                {[
                  [
                    Users,
                    "Mentor guidance",
                    "A mentor is assigned to your programme",
                  ],
                  [Rocket, "Real project work", "Practical tasks, not slides"],
                  [
                    LayoutDashboard,
                    "Track progress",
                    "Tasks and milestones in your dashboard",
                  ],
                  [Award, "Certificate", "Issued on successful completion"],
                ].map(([PerkIcon, t, d], i) => (
                  <li
                    key={t}
                    className="glow-card list-none rounded-2xl border border-white/10 bg-[#05070C]/70 p-4 backdrop-blur transition duration-300 hover:-translate-y-1"
                  >
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-electric/30 to-cyan/20 text-cyan ${
                        i % 2 ? "float-slower" : "float-slow"
                      }`}
                    >
                      <PerkIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <p className="mt-3 text-sm font-bold text-white">{t}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/55">
                      {d}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section bg-gradient-to-b from-[#05070C] via-[#080D18] to-[#05070C]">
        <div className="container-x">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              Culture
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              How we work
            </h2>
          </Reveal>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {about.values.map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.06}>
                <li className="h-full list-none rounded-2xl border border-white/10 bg-white/[0.025] p-6 transition duration-300 hover:-translate-y-1 hover:border-electric/50 hover:bg-white/[0.04]">
                  <span className="font-mono text-xs font-bold text-cyan">
                    0{i + 1}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-white">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/60">
                    {d}
                  </p>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="full-time-roles"
        className="section scroll-mt-20 border-t border-white/10 bg-[#05070C]"
      >
        <div className="container-x max-w-4xl">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                  <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Full-Time Positions</span>
                </p>
                <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">
                  Current openings
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openRoleModal("general")}
                className="text-sm font-semibold text-cyan transition hover:text-white"
              >
                Send general application →
              </button>
            </div>
          </Reveal>

          {openingTypes.length > 2 && (
            <div
              role="tablist"
              aria-label="Filter openings by type"
              className="mt-8 flex flex-wrap gap-2"
            >
              {openingTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={typeFilter === t}
                  onClick={() => setTypeFilter(t)}
                  className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    typeFilter === t
                      ? "border-electric bg-electric text-white"
                      : "border-white/15 text-white/65 hover:border-white/35 hover:text-white"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}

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
            <div className="mt-8 space-y-4">
              {visibleOpenings.map((o) => {
                const isOpen = expandedId === o._id;
                return (
                  <div
                    key={o._id}
                    className={`glow-card overflow-hidden rounded-3xl border bg-[#090E1A] transition duration-300 ${
                      isOpen
                        ? "border-electric/50 shadow-glow"
                        : "border-white/10 hover:border-white/25"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedId(isOpen ? "" : o._id)}
                      className="flex w-full items-center justify-between gap-4 p-6 text-left sm:px-8"
                    >
                      <div className="flex min-w-0 items-start gap-4">
                        <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-electric to-cyan text-white sm:flex">
                          <Briefcase className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-lg font-bold text-white sm:text-xl">
                            {o.title}
                          </h3>
                          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-white/55 sm:text-sm">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock
                                className="h-3.5 w-3.5 text-cyan"
                                aria-hidden="true"
                              />
                              {o.type}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin
                                className="h-3.5 w-3.5 text-cyan"
                                aria-hidden="true"
                              />
                              {o.location}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] transition-transform duration-300 ${
                          isOpen
                            ? "rotate-180 border-cyan/40 text-cyan"
                            : "text-white/60"
                        }`}
                      >
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: 0.25,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-white/[0.06] px-6 pb-7 pt-5 sm:px-8">
                            <p className="text-sm leading-relaxed text-white/70 sm:text-base">
                              {o.summary}
                            </p>

                            <div className="mt-6 grid gap-6 sm:grid-cols-2">
                              {o.responsibilities?.length > 0 && (
                                <div>
                                  <h4 className="text-xs font-bold uppercase tracking-widest text-cyan">
                                    Responsibilities
                                  </h4>
                                  <ul className="mt-3 space-y-2 text-sm text-white/75">
                                    {o.responsibilities.map((r) => (
                                      <li key={r} className="flex gap-2">
                                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-cyan" />
                                        <span>{r}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {o.requirements?.length > 0 && (
                                <div>
                                  <h4 className="text-xs font-bold uppercase tracking-widest text-cyan">
                                    Requirements
                                  </h4>
                                  <ul className="mt-3 space-y-2 text-sm text-white/75">
                                    {o.requirements.map((r) => (
                                      <li key={r} className="flex gap-2">
                                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-electric" />
                                        <span>{r}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>

                            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-5">
                              <span className="text-xs text-white/45">
                                {o.type} · {o.location}
                              </span>
                              <Button
                                type="button"
                                onClick={() => openRoleModal(o.title)}
                                className="group"
                              >
                                <span>Apply for {o.title}</span>
                                <ArrowRight
                                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                                  aria-hidden="true"
                                />
                              </Button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="section border-t border-white/10 bg-gradient-to-b from-[#05070C] to-[#080D18]">
        <div className="container-x">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              Hiring process
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
              How applying works
            </h2>
          </Reveal>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [
                FileText,
                "Apply online",
                "Send your details and a resume or portfolio link.",
              ],
              [
                Sparkles,
                "Profile review",
                "Our team reviews your skills and experience.",
              ],
              [
                MessageSquare,
                "Conversation",
                "We get in touch if there is a fit to talk further.",
              ],
              [
                BadgeCheck,
                "Decision",
                "You hear back about the outcome of your application.",
              ],
            ].map(([StepIcon, t, d], i) => (
              <Reveal key={t} delay={i * 0.06}>
                <li className="glow-card h-full list-none rounded-2xl border border-white/10 bg-white/[0.025] p-6 transition duration-300 hover:-translate-y-1">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#05070C] text-cyan">
                      <StepIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold text-white/35">
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">{t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/60">
                    {d}
                  </p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <InternshipSection />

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
