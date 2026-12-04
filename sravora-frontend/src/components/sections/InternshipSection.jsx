import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { animate, useInView } from "framer-motion";
import {
  Globe,
  Layout,
  Server,
  Layers,
  PenTool,
  Code2,
  Megaphone,
  CheckCircle2,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  FileText,
  CreditCard,
  CalendarClock,
  MonitorSmartphone,
  GraduationCap,
  Info,
  Loader2,
} from "lucide-react";
import * as internshipData from "../../data/internships.js";
import { apiRequest } from "../../services/apiClient.js";
import Reveal from "../ui/Reveal.jsx";
import Button from "../ui/Button.jsx";
import PhotoMosaic, { ProgrammeRhythm } from "./PhotoMosaic.jsx";
import { internshipGallery } from "../../data/careerLife.js";

function CountUp({ value }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView) return undefined;
    const controls = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, value]);

  return <span ref={ref}>{shown}</span>;
}

const fallbackBenefits = [
  "Hands-on project experience",
  "Practical technical training",
  "Mentorship and guidance",
  "Industry-relevant skills",
  "Project-based learning",
  "Certificate upon successful completion",
];

const fallbackDetails = [
  {
    id: "fee",
    label: "Programme Fee",
    value: "Shown per programme during application",
    note: "This is a paid training & internship programme where participants pay a programme fee via the SRAVORA Bank Scanner.",
    icon: "CreditCard",
  },
  {
    id: "duration",
    label: "Internship Duration",
    value: "Duration listed per track",
    note: "Exact cohort schedule and weekly commitment are managed by our admissions team.",
    icon: "CalendarClock",
  },
  {
    id: "format",
    label: "Training Format",
    value: "Online / Offline / Hybrid",
    note: "Mode of participation is confirmed per batch on each internship programme card.",
    icon: "MonitorSmartphone",
  },
];

const participantBenefits =
  internshipData.participantBenefits || fallbackBenefits;
const programmeDetails = internshipData.programmeDetails || fallbackDetails;

const detailIcons = {
  CreditCard,
  CalendarClock,
  MonitorSmartphone,
};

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

export default function InternshipSection() {
  const [liveProgrammes, setLiveProgrammes] = useState([]);
  const [loadingProgrammes, setLoadingProgrammes] = useState(true);

  useEffect(() => {
    let active = true;
    setLoadingProgrammes(true);
    apiRequest("/internships/public")
      .then((intRes) => {
        if (!active) return;
        if (Array.isArray(intRes?.data?.internships)) {
          setLiveProgrammes(intRes.data.internships);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProgrammes(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const uniqueDomains = new Set(
    liveProgrammes.map((p) => (p.domain || "").trim()).filter(Boolean),
  );
  const uniqueFormats = [
    ...new Set(
      liveProgrammes
        .map((p) => p.trainingFormat)
        .filter((f) => f && f !== "To be announced"),
    ),
  ];

  const stats = [
    {
      icon: Layers,
      value: loadingProgrammes ? "…" : liveProgrammes.length,
      label: "Open programmes",
    },
    {
      icon: Code2,
      value: loadingProgrammes ? "…" : uniqueDomains.size,
      label: "Domains to choose from",
    },
    {
      icon: MonitorSmartphone,
      value: uniqueFormats.length ? uniqueFormats.join(" / ") : "Online",
      label: "Training format",
    },
    {
      icon: GraduationCap,
      value: "Certificate",
      label: "On successful completion",
    },
  ];

  const journey = [
    {
      icon: Layers,
      title: "Pick a track",
      text: "Browse programmes and open one to see full details, curriculum and download the brochure.",
    },
    {
      icon: FileText,
      title: "Apply online",
      text: "Share your details, resume and what you want to learn.",
    },
    {
      icon: CreditCard,
      title: "Pay & get verified",
      text: "Pay the programme fee and upload the payment screenshot.",
    },
    {
      icon: Sparkles,
      title: "Start building",
      text: "Your Student Dashboard is activated with tasks and a mentor.",
    },
  ];

  const primaryApplyPath = liveProgrammes[0]?._id
    ? `/internships/${liveProgrammes[0]._id}`
    : null;

  return (
    <section
      id="internships"
      className="section relative scroll-mt-32 overflow-hidden border-t border-white/10 bg-gradient-to-b from-[#05070C] via-[#090E1B] to-[#05070C]"
    >
      <div
        aria-hidden="true"
        className="aurora pointer-events-none absolute -right-32 top-24 h-96 w-96 rounded-full bg-electric/25 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="aurora pointer-events-none absolute -left-32 bottom-16 h-80 w-80 rounded-full bg-cyan/20 blur-[120px]"
      />

      <div className="container-x relative">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/10 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Paid Internship &amp; Training Programme</span>
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
              Launch Your Tech Career With{" "}
              <span className="text-shimmer">SRAVORA</span>
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
              Gain practical experience, develop industry-relevant skills, and
              work on real-world projects with guidance from our team.
            </p>
          </Reveal>

          <Reveal delay={0.08} className="lg:text-right">
            {primaryApplyPath ? (
              <Button
                to={primaryApplyPath}
                className="group relative w-full overflow-hidden shadow-lg shadow-electric/40 sm:w-auto"
              >
                <span
                  aria-hidden="true"
                  className="shimmer-sweep absolute inset-0"
                />
                <span className="relative">Apply for Internship</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Button>
            ) : (
              <Button
                type="button"
                disabled
                className="relative w-full opacity-50 sm:w-auto"
              >
                <span>Apply for Internship</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <ul className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map(({ icon: StatIcon, value, label }) => (
              <li
                key={label}
                className="glow-card min-w-0 list-none rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-electric/40 sm:p-5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-electric/30 to-cyan/20 text-cyan">
                  <StatIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 break-words text-xl font-extrabold leading-tight text-white sm:text-2xl lg:text-3xl">
                  {typeof value === "number" ? (
                    <CountUp value={value} />
                  ) : (
                    value
                  )}
                </p>
                <p className="mt-0.5 text-xs text-white/55">{label}</p>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="mt-6 rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-white/[0.015] p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              How it works
            </p>
            <ol className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {journey.map(({ icon: StepIcon, title, text }, i) => (
                <li
                  key={title}
                  className="relative list-none rounded-2xl border border-white/10 bg-[#05070C]/60 p-5 transition duration-300 hover:border-electric/40"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-electric to-cyan text-white shadow-glow ${
                        i % 2 ? "float-slower" : "float-slow"
                      }`}
                    >
                      <StepIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold text-white/40">
                      STEP 0{i + 1}
                    </span>
                  </div>
                  <h4 className="mt-3 text-base font-bold text-white">
                    {title}
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">
                    {text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>

        <div className="mt-14">
          <PhotoMosaic
            eyebrow="Inside the programme"
            title="Where students learn by building"
            text="A hands-on environment with mentors, teammates and real project work."
            items={internshipGallery}
          />
          <ProgrammeRhythm />
        </div>

        {uniqueDomains.size > 0 && (
          <div className="marquee mt-10" aria-hidden="true">
            <div className="marquee-track">
              {[
                ...uniqueDomains,
                ...uniqueDomains,
                ...uniqueDomains,
                ...uniqueDomains,
              ].map((d, i) => (
                <span key={`${d}-${i}`} className="tech-chip">
                  <Sparkles className="h-3.5 w-3.5 text-cyan" />
                  {d}
                </span>
              ))}
            </div>
          </div>
        )}

        <div id="available-programmes" className="mt-14 scroll-mt-28">
          <Reveal>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h3 className="text-xl font-extrabold text-white sm:text-2xl">
                Available Internship Programmes
              </h3>
              <p className="text-sm text-white/45">
                Click any track to view full details, download the brochure
                &amp; apply
              </p>
            </div>
          </Reveal>

          {loadingProgrammes ? (
            <div className="mt-8 flex items-center gap-3 text-sm text-white/60">
              <Loader2 className="h-5 w-5 animate-spin text-cyan" />
              <span>Loading internship programmes…</span>
            </div>
          ) : liveProgrammes.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.025] p-6 text-sm text-white/65">
              No active internship batches are open right now. Please check back
              soon or reach out via our contact page.
            </div>
          ) : (
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {liveProgrammes.map((prog, i) => {
                const Icon = getDomainIcon(prog.domain);
                const hasFee = prog.programmeFee?.amount != null;
                return (
                  <Reveal key={prog._id} delay={(i % 4) * 0.05}>
                    <li className="h-full list-none">
                      <Link
                        to={`/internships/${prog._id}`}
                        className="glow-card group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0A0F1C] text-left transition duration-300 hover:-translate-y-1.5 hover:border-electric/60 hover:shadow-glow focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan"
                      >
                        <div className="relative aspect-[16/11] w-full overflow-hidden bg-gradient-to-br from-electric/35 via-[#0A0F1C] to-cyan/25 sm:aspect-[4/5]">
                          {prog.posterUrl ? (
                            <img
                              src={prog.posterUrl}
                              alt={`${prog.title} poster`}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-full w-full items-center justify-center"
                            >
                              <Icon className="h-20 w-20 text-white/20 transition duration-500 group-hover:scale-110 group-hover:text-cyan/60" />
                            </div>
                          )}
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#0A0F1C] via-[#0A0F1C]/10 to-transparent"
                          />
                          <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-full border border-white/15 bg-black/60 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan backdrop-blur">
                            {prog.domain}
                          </span>
                          {prog.trainingFormat &&
                            prog.trainingFormat !== "To be announced" && (
                              <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white/85 backdrop-blur">
                                {prog.trainingFormat}
                              </span>
                            )}
                        </div>

                        <div className="flex flex-1 flex-col p-5">
                          <h4 className="text-lg font-extrabold leading-snug text-white">
                            {prog.title}
                          </h4>
                          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-white/60">
                            {prog.description}
                          </p>
                          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                            <div className="min-w-0">
                              <p className="inline-flex items-center gap-1.5 text-xs text-white/55">
                                <CalendarClock
                                  className="h-3.5 w-3.5 text-cyan"
                                  aria-hidden="true"
                                />
                                <span className="truncate">
                                  {prog.duration}
                                </span>
                              </p>
                              <p className="mt-1 truncate text-sm font-extrabold text-cyan">
                                {hasFee
                                  ? `${prog.programmeFee.currency || "INR"} ${prog.programmeFee.amount}`
                                  : prog.programmeFee?.feeNote}
                              </p>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-electric px-3.5 py-2 text-xs font-bold text-white transition group-hover:bg-cyan group-hover:text-[#05070C]">
                              <span>Apply</span>
                              <ArrowUpRight
                                className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                aria-hidden="true"
                              />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  </Reveal>
                );
              })}
            </ul>
          )}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-14 rounded-3xl border border-white/10 bg-[#080C17] p-6 sm:p-10">
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                  Learning Outcomes
                </p>
                <h3 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                  What Participants Get
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/60 sm:text-base">
                  Focused on practical technical execution, team collaboration,
                  and guided real-world development.
                </p>
                <p className="mt-4 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.025] p-3 text-xs leading-relaxed text-white/60">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-cyan"
                    aria-hidden="true"
                  />
                  <span>
                    This is an educational training and internship programme.
                    Completion provides practical experience and certification,
                    not guaranteed employment or job placement.
                  </span>
                </p>
              </div>

              <ul className="grid gap-3 sm:grid-cols-2">
                {participantBenefits.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm font-medium text-white/85"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-cyan"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>

        <div className="mt-14">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                  Transparency
                </p>
                <h3 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                  Programme Fee and Duration
                </h3>
              </div>
              {primaryApplyPath && (
                <Button to={primaryApplyPath} className="group">
                  <span>Apply for Internship</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Button>
              )}
            </div>
          </Reveal>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {programmeDetails.map((detail, i) => {
              const Icon = detailIcons[detail.icon] || Info;
              return (
                <Reveal key={detail.id} delay={i * 0.06}>
                  <div className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.025] p-6">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#05070C] text-cyan">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <p className="text-xs font-bold uppercase tracking-widest text-white/55">
                        {detail.label}
                      </p>
                    </div>
                    <p className="mt-4 text-lg font-extrabold text-white">
                      {detail.value}
                    </p>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-white/60">
                      {detail.note}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
