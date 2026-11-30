import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Globe,
  Smartphone,
  ShoppingCart,
  Boxes,
  Layers,
  Bot,
  Plug,
  LifeBuoy,
  ShoppingBag,
  GraduationCap,
  HeartPulse,
  Building2,
  HardHat,
  Landmark,
  Rocket,
  Target,
  Wrench,
  MessageSquare,
  TrendingUp,
  Code2,
  PenTool,
  Zap,
  Sparkles,
} from "lucide-react";
import { services } from "../../data/services.js";
import { homeFaqs } from "../../data/faqs.js";
import {
  projects,
  industries,
  techGroups,
  processSteps,
} from "../../data/home.js";
import Accordion from "../ui/Accordion.jsx";
import Button from "../ui/Button.jsx";
import Reveal from "../ui/Reveal.jsx";
import SmartImage from "../ui/SmartImage.jsx";

const icons = [
  Globe,
  Smartphone,
  ShoppingCart,
  Boxes,
  Layers,
  Bot,
  Plug,
  LifeBuoy,
];

const indIcons = [
  ShoppingBag,
  GraduationCap,
  HeartPulse,
  Building2,
  HardHat,
  Landmark,
  Rocket,
];

const Heading = ({ eyebrow, title, text, align = "left" }) => (
  <Reveal
    className={
      align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"
    }
  >
    {eyebrow && (
      <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-cyan">
        <span className="h-1.5 w-1.5 rounded-full bg-cyan" />
        {eyebrow}
      </p>
    )}
    <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
      {title}
    </h2>
    {text && (
      <p className="mt-4 text-base leading-relaxed text-white/65 sm:text-lg">
        {text}
      </p>
    )}
  </Reveal>
);

function SpotlightCard({ children, className = "" }) {
  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <div
      onMouseMove={handleMove}
      className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0A0F1C]/80 transition-all duration-300 hover:border-electric/45 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), rgba(82, 107, 255, 0.16), rgba(0, 175, 196, 0.06) 45%, transparent 75%)",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

export function Intro() {
  const pillars = [
    [
      Code2,
      "Engineering first",
      "Clean, modular architecture that stays fast and effortless to extend.",
    ],
    [
      PenTool,
      "Design aware",
      "Interfaces shaped for visual clarity, accessibility, and fluid motion.",
    ],
    [
      Zap,
      "Delivery focused",
      "Short iterations, visible progress, and predictable weekly releases.",
    ],
  ];

  return (
    <section className="section relative overflow-hidden bg-gradient-to-b from-[#05070C] via-[#090E1B] to-[#05070C]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-1/4 h-96 w-96 rounded-full bg-electric/12 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 bottom-1/4 h-80 w-80 rounded-full bg-cyan/10 blur-[130px]"
      />

      <div className="container-x relative grid gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
        <div>
          <Heading
            eyebrow="Who we are"
            title={
              <>
                An international studio engineering{" "}
                <span className="text-gradient">products that perform.</span>
              </>
            }
            text="SRAVORA Technologies partners with ambitious startups and enterprises across the US, UK, Australia, UAE, and India to ship modern web, mobile, e-commerce, and AI software."
          />

          <div className="mt-9 space-y-3">
            {pillars.map(([I, t, d], i) => (
              <Reveal key={t} delay={i * 0.07}>
                <SpotlightCard className="p-4 sm:p-5">
                  <div className="flex items-start gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#05070C] text-cyan transition-colors group-hover:border-electric/50 group-hover:bg-electric group-hover:text-white">
                      <I className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-white">{t}</h3>
                        <span className="font-mono text-xs text-white/30">
                          0{i + 1}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-white/60">
                        {d}
                      </p>
                    </div>
                  </div>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.22}>
            <Link
              to="/about"
              className="group mt-8 inline-flex items-center gap-2 text-sm font-semibold text-cyan transition hover:text-white"
            >
              <span>Discover our story &amp; engineering principles</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>

        <Reveal delay={0.14}>
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-1 rounded-[2rem] bg-gradient-to-br from-electric/30 via-transparent to-cyan/30 opacity-60 blur-xl"
            />
            <div className="group relative overflow-hidden rounded-3xl border border-white/15 bg-[#0A0F1C] shadow-2xl shadow-black/80">
              <SmartImage
                src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80"
                alt="Software engineers collaborating around laptops in a modern studio"
                aspect="aspect-[4/4.2]"
                imgClassName="group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070C] via-[#05070C]/30 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <div className="rounded-2xl border border-white/15 bg-[#05070C]/80 p-4 backdrop-blur-xl">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-widest text-cyan">
                        Global Delivery
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-white">
                        US · UK · Australia · UAE · India
                      </p>
                    </div>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-electric to-cyan text-white">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function ServicesOverview() {
  return (
    <section className="section relative overflow-hidden bg-gradient-to-b from-[#05070C] via-[#0B1120] to-[#05070C]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-1/4 top-0 h-80 w-80 rounded-full bg-electric/10 blur-[140px]"
      />
      <div className="container-x relative">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Heading
            eyebrow="Capabilities"
            title="Full-spectrum software services"
            text="End-to-end product design, engineering, cloud architecture, and long-term care."
          />
          <Reveal>
            <Button to="/services" variant="onDark">
              Explore all services
            </Button>
          </Reveal>
        </div>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s, i) => {
            const I = icons[i];
            return (
              <Reveal key={s.slug} delay={(i % 4) * 0.06}>
                <li className="h-full list-none">
                  <Link to={`/services/${s.slug}`} className="block h-full">
                    <SpotlightCard className="h-full p-6 hover:-translate-y-1">
                      <div className="flex h-full flex-col">
                        <div className="flex items-center justify-between">
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#05070C] text-cyan transition-colors group-hover:border-electric/60 group-hover:bg-electric group-hover:text-white">
                            <I className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <ArrowUpRight
                            className="h-4 w-4 text-white/30 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-cyan"
                            aria-hidden="true"
                          />
                        </div>

                        <h3 className="mt-6 text-base font-bold text-white">
                          {s.title}
                        </h3>
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-white/60">
                          {s.short}
                        </p>

                        <div className="mt-5 flex flex-wrap gap-1.5 border-t border-white/[0.07] pt-4">
                          {s.tech.slice(0, 2).map((t) => (
                            <span
                              key={t}
                              className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-white/65"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </SpotlightCard>
                  </Link>
                </li>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function FeaturedProjects() {
  return (
    <section className="section relative overflow-hidden bg-gradient-to-b from-[#05070C] via-[#080C17] to-[#05070C]">
      <div className="container-x relative">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Heading
            eyebrow="Selected work"
            title={
              <>
                Products built with{" "}
                <span className="text-gradient">precision and craft.</span>
              </>
            }
            text="A showcase of platforms we design and engineer across e-commerce, edtech, and custom software."
          />
          <Reveal>
            <Button to="/portfolio" variant="onDark">
              View all projects
            </Button>
          </Reveal>
        </div>

        <ul className="mt-12 grid gap-6 md:grid-cols-2">
          {projects.map((p, i) => (
            <Reveal key={p.slug} delay={(i % 2) * 0.08}>
              <li className="h-full list-none">
                <Link
                  to={`/portfolio/${p.slug}`}
                  className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0A0F1C] transition-all duration-300 hover:-translate-y-1.5 hover:border-electric/50 hover:shadow-2xl hover:shadow-electric/15"
                >
                  <div className="relative overflow-hidden">
                    <SmartImage
                      src={p.image}
                      alt={p.imageAlt}
                      aspect="aspect-[16/10]"
                      imgClassName="group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0F1C] via-[#0A0F1C]/20 to-transparent" />
                    <div className="absolute inset-x-5 top-5 flex items-center justify-between gap-2">
                      <span className="rounded-full border border-white/15 bg-[#05070C]/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan backdrop-blur-md">
                        {p.type}
                      </span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#05070C]/80 text-white/75 backdrop-blur-md transition duration-300 group-hover:border-cyan/60 group-hover:bg-electric group-hover:text-white">
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-6 pt-3 sm:p-7 sm:pt-3">
                    <h3 className="text-xl font-extrabold text-white sm:text-2xl">
                      {p.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-white/65">
                      {p.blurb}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                      {p.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/75"
                        >
                          {t}
                        </span>
                      ))}
                      <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-cyan">
                        View case study
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

const why = [
  [
    Target,
    "Clear scope first",
    "We align on what is being built, and why, before writing production code.",
  ],
  [
    Wrench,
    "Maintainable code",
    "Reusable components and clean conventions so your product is easy to scale.",
  ],
  [
    MessageSquare,
    "Plain communication",
    "Regular written updates and sprint demos planned around your time zone.",
  ],
  [
    TrendingUp,
    "Built to grow",
    "Architecture chosen so new features, integrations, and users plug in smoothly.",
  ],
];

export function WhyChoose() {
  return (
    <section className="section relative overflow-hidden bg-gradient-to-b from-[#05070C] via-[#0B1120] to-[#05070C]">
      <div className="container-x relative grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div className="space-y-8">
          <Heading
            eyebrow="Why SRAVORA"
            title="Fewer promises. Sharper execution."
            text="A focused engineering partner designed for founders and teams who care about reliability."
          />

          <Reveal delay={0.1}>
            <div className="group relative overflow-hidden rounded-3xl border border-white/15 bg-[#0A0F1C]">
              <SmartImage
                src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80"
                alt="Clean software engineering workspace"
                aspect="aspect-[16/9]"
                imgClassName="group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070C]/90 via-transparent to-transparent" />
              <p className="absolute bottom-4 left-5 right-5 text-xs font-semibold uppercase tracking-widest text-cyan">
                Clean Architecture · Transparent Sprints
              </p>
            </div>
          </Reveal>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2">
          {why.map(([I, t, d], i) => (
            <Reveal key={t} delay={i * 0.06}>
              <SpotlightCard className="h-full p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric/15 text-cyan">
                    <I className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs text-white/25">
                    0{i + 1}
                  </span>
                </div>
                <dt className="mt-5 font-bold text-white">{t}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-white/60">
                  {d}
                </dd>
              </SpotlightCard>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Industries() {
  return (
    <section className="section relative overflow-hidden bg-gradient-to-b from-[#05070C] via-[#080C17] to-[#05070C]">
      <div className="container-x relative">
        <Heading
          eyebrow="Industries"
          title="Industries we serve"
          text="Software shaped around the workflows and standards of your sector."
        />

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {industries.map(([t, d], i) => {
            const I = indIcons[i];
            return (
              <Reveal key={t} delay={(i % 4) * 0.05}>
                <motion.li whileHover={{ y: -4 }} className="h-full list-none">
                  <SpotlightCard className="h-full p-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#05070C] text-cyan">
                      <I className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 font-bold text-white">{t}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/60">
                      {d}
                    </p>
                  </SpotlightCard>
                </motion.li>
              </Reveal>
            );
          })}

          <Reveal delay={0.2}>
            <li className="h-full list-none">
              <Link
                to="/industries"
                className="group relative flex h-full min-h-[11rem] flex-col justify-between overflow-hidden rounded-2xl border border-electric/50 p-6 text-white transition hover:border-cyan"
              >
                <img
                  src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=75"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 transition-transform duration-700 group-hover:scale-110"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-electric/45 via-[#0A0F1C]/85 to-cyan/35"
                />
                <span className="relative text-lg font-extrabold leading-snug">
                  Explore all industries
                </span>
                <span className="relative inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan">
                  <span>View sectors</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          </Reveal>
        </ul>
      </div>
    </section>
  );
}

export function ProcessTimeline() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 70%", "end 70%"],
  });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <section className="section relative overflow-hidden bg-gradient-to-b from-[#05070C] via-[#0B1120] to-[#05070C]">
      <div className="container-x grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <div className="lg:sticky lg:top-24">
          <Heading
            eyebrow="Process"
            title="From first call to launch, cleanly mapped."
            text="Seven transparent stages so you always know what is being built, why, and what ships next."
          />
          <Reveal delay={0.1}>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/process" variant="onDark">
                See the full process
              </Button>
              <Button to="/contact">Start a project</Button>
            </div>
          </Reveal>
        </div>

        <div ref={ref} className="relative">
          <div
            aria-hidden="true"
            className="absolute left-5 top-0 h-full w-px bg-white/10"
          />
          <motion.div
            aria-hidden="true"
            style={{ scaleY: reduce ? 1 : scaleY }}
            className="absolute left-5 top-0 h-full w-px origin-top bg-gradient-to-b from-electric via-cyan to-electric"
          />
          <ol className="space-y-4">
            {processSteps.map(([t, d], i) => (
              <Reveal key={t} delay={i * 0.04} className="relative pl-14">
                <li className="group list-none rounded-2xl border border-white/10 bg-[#0A0F1C]/90 p-5 transition hover:border-electric/50 hover:bg-[#0D1426]">
                  <span className="absolute left-0 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#05070C] text-sm font-bold text-cyan shadow-md transition-colors group-hover:border-cyan group-hover:bg-electric group-hover:text-white">
                    {i + 1}
                  </span>
                  <h3 className="text-base font-bold text-white">{t}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">
                    {d}
                  </p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function TechStack() {
  const all = techGroups.flatMap(([, l]) => l);
  const half = Math.ceil(all.length / 2);
  const row1 = all.slice(0, half);
  const row2 = all.slice(half);

  return (
    <section className="section overflow-hidden bg-gradient-to-b from-[#05070C] via-[#070B14] to-[#05070C]">
      <div className="container-x">
        <Heading
          eyebrow="Technology"
          title="Modern stack, chosen to fit the product"
          text="Proven frameworks, typed APIs, cloud-native data stores, and AI tooling."
          align="center"
        />
      </div>

      <div className="mt-12 space-y-3" aria-hidden="true">
        <div className="marquee py-1">
          <div className="marquee-track">
            {[...row1, ...row1, ...row1].map((t, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-[#0A0F1C] px-5 py-2 text-sm font-semibold text-white/85"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-cyan" />
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="marquee py-1">
          <div
            className="marquee-track"
            style={{
              animationDirection: "reverse",
              animationDuration: "38s",
            }}
          >
            {[...row2, ...row2, ...row2].map((t, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-[#0A0F1C] px-5 py-2 text-sm font-semibold text-white/85"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-electric" />
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="container-x mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {techGroups.map(([g, l], i) => (
          <Reveal key={g} delay={i * 0.05}>
            <div className="relative h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/50 to-transparent"
              />
              <h3 className="text-xs font-bold uppercase tracking-widest text-cyan">
                {g}
              </h3>
              <ul className="mt-3 space-y-2 text-sm font-medium text-white/75">
                {l.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const models = [
  [
    "Fixed scope",
    "A defined deliverable with an agreed scope, milestones, and timeline.",
    ["Best for MVPs and launches", "Written proposal up front"],
    false,
  ],
  [
    "Dedicated team",
    "Engineers and designers embedded seamlessly as an extension of your team.",
    ["Best for growing products", "Flexible weekly priorities"],
    true,
  ],
  [
    "Support retainer",
    "Ongoing maintenance, security updates, fixes, and iterative upgrades.",
    ["Best after launch", "Predictable monthly capacity"],
    false,
  ],
];

export function EngagementModels() {
  return (
    <section className="section bg-gradient-to-b from-[#05070C] via-[#0B1120] to-[#05070C]">
      <div className="container-x">
        <Heading
          eyebrow="Engagement"
          title="Flexible ways to collaborate"
          align="center"
        />
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {models.map(([t, d, pts, featured], i) => (
            <Reveal key={t} delay={i * 0.08}>
              <motion.div
                whileHover={{ y: -6 }}
                className={`h-full rounded-3xl p-[1px] ${
                  featured
                    ? "bg-gradient-to-b from-electric/70 via-cyan/40 to-white/10 shadow-2xl shadow-electric/15"
                    : "bg-white/10"
                }`}
              >
                <div className="flex h-full flex-col rounded-[calc(1.5rem-1px)] bg-[#080D1A] p-7">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-electric/15 text-xs font-bold text-cyan">
                      0{i + 1}
                    </span>
                    {featured && (
                      <span className="rounded-full border border-cyan/30 bg-cyan/10 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-cyan">
                        Most popular
                      </span>
                    )}
                  </div>
                  <h3 className="mt-5 text-xl font-extrabold text-white">
                    {t}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-white/65">
                    {d}
                  </p>
                  <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-sm text-white/80">
                    {pts.map((p) => (
                      <li key={p} className="flex gap-2">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-cyan"
                          aria-hidden="true"
                        />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section className="section bg-[#05070C]">
      <div className="container-x grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <Heading eyebrow="FAQ" title="Frequently asked questions" />
          <Reveal delay={0.1}>
            <Link
              to="/contact"
              className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan hover:text-white"
            >
              <span>Have another question? Ask us</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
        <Reveal>
          <Accordion items={homeFaqs} />
        </Reveal>
      </div>
    </section>
  );
}

export function ContactCta() {
  return (
    <section className="section bg-[#05070C]">
      <div className="container-x">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#0F172A] via-[#080C17] to-[#05070C] px-8 py-14 text-white shadow-2xl shadow-black/80 sm:px-14 sm:py-16">
            <img
              src="https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=1600&q=75"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15 mix-blend-luminosity"
            />
            <div
              aria-hidden="true"
              className="absolute -right-20 -top-20 h-80 w-80 animate-pulse rounded-full bg-electric/35 blur-[110px]"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-cyan/25 blur-[110px]"
            />
            <div className="relative max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan">
                Let&apos;s build together
              </p>
              <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl lg:text-5xl">
                Have a product in mind?{" "}
                <span className="text-gradient">Let&apos;s engineer it.</span>
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
                Share a few details about your goals and timeline, and we will
                reply with clear next steps.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button to="/contact" className="group hover:-translate-y-0.5">
                  <span>Start a project</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Button>
                <Button to="/portfolio" variant="onDark">
                  Explore our work
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
