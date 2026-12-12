import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import SmartImage from "../components/ui/SmartImage.jsx";
import Testimonials from "../components/sections/Testimonials.jsx";
import { ContactCta } from "../components/sections/HomeSections.jsx";
import { projects, categories } from "../data/projects.js";

const EASE = [0.22, 1, 0.36, 1];
const allTags = [...new Set(projects.flatMap((p) => p.tags))];

function ScrollBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-gradient-to-r from-electric to-cyan"
    />
  );
}

function Count({ to }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!seen || reduce) return;
    const c = animate(0, to, {
      duration: 1.4,
      ease: EASE,
      onUpdate: (x) => setV(Math.round(x)),
    });
    return () => c.stop();
  }, [seen, to, reduce]);
  return <span ref={ref}>{v}</span>;
}

function Hero() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(50);
  const my = useMotionValue(30);
  const glow = useMotionTemplate`radial-gradient(600px circle at ${mx}% ${my}%, rgba(46,125,255,.22), transparent 60%)`;
  const lines = ["Real products,", "built for real businesses."];
  return (
    <header
      className="relative overflow-hidden border-b border-white/10 pb-16 pt-32 md:pb-24 md:pt-40"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width) * 100);
        my.set(((e.clientY - r.top) / r.height) * 100);
      }}
    >
      <motion.div
        aria-hidden="true"
        style={{ background: glow }}
        className="absolute inset-0"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage:
            "radial-gradient(ellipse at 50% 30%, #000 20%, transparent 75%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at 50% 30%, #000 20%, transparent 75%)",
        }}
      />
      <div className="container-x relative">
        <nav aria-label="Breadcrumb" className="text-sm text-white/60">
          <Link to="/" className="hover:text-white">
            Home
          </Link>
          <span aria-hidden="true" className="mx-2">
            /
          </span>
          <span aria-current="page" className="text-white">
            Our work
          </span>
        </nav>

        <h1 className="mt-8 max-w-4xl text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl md:text-7xl">
          {lines.map((l, i) => (
            <span key={l} className="block overflow-hidden pb-2">
              <motion.span
                className={`block ${i === 1 ? "bg-gradient-to-r from-electric to-cyan bg-clip-text text-transparent" : ""}`}
                initial={reduce ? false : { y: "110%" }}
                animate={{ y: 0 }}
                transition={{
                  duration: 0.9,
                  delay: 0.1 + i * 0.14,
                  ease: EASE,
                }}
              >
                {l}
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.p
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.8 }}
          className="mt-6 max-w-xl text-base leading-relaxed text-white/70 md:text-lg"
        >
          E-commerce, education, custom software and web apps. Browse what we
          have shipped, then hear it from the people we shipped it for.
        </motion.p>

        <dl className="mt-12 flex gap-10 md:gap-16">
          {[
            [projects.length, "Projects featured"],
            [categories.length - 1, "Categories covered"],
          ].map(([n, label]) => (
            <div key={label}>
              <dt className="order-2 mt-1 text-sm text-white/60">{label}</dt>
              <dd className="text-4xl font-extrabold tabular-nums md:text-5xl">
                <Count to={n} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}

function Marquee() {
  const reduce = useReducedMotion();
  const row = [...allTags, ...allTags];
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden border-b border-white/10 py-5"
    >
      <motion.div
        className="flex w-max gap-10 text-lg font-bold text-white/30"
        animate={reduce ? undefined : { x: ["0%", "-50%"] }}
        transition={{ duration: 40, ease: "linear", repeat: Infinity }}
      >
        {row.map((t, i) => (
          <span key={i} className="flex items-center gap-10 whitespace-nowrap">
            {t}
            <span className="h-1.5 w-1.5 rounded-full bg-electric" />
          </span>
        ))}
      </motion.div>
    </div>
  );
}

function Feature({ p }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["-7%", "7%"]);
  return (
    <motion.div
      ref={ref}
      initial={reduce ? false : { opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, ease: EASE }}
    >
      <Link
        to={`/portfolio/${p.slug}`}
        className="group grid overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] transition-colors hover:border-electric/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan lg:grid-cols-[1.3fr_1fr]"
      >
        <div className="relative overflow-hidden">
          <motion.div style={reduce ? undefined : { y, scale: 1.15 }}>
            <SmartImage
              src={p.image}
              alt={p.imageAlt}
              aspect="aspect-[16/11]"
              imgClassName="transition-transform duration-700 group-hover:scale-105"
            />
          </motion.div>
        </div>
        <div className="flex flex-col justify-center p-8 md:p-12">
          <span className="w-fit rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-cyan">
            Featured · {p.type}
          </span>
          <h2 className="mt-5 text-3xl font-extrabold leading-tight md:text-4xl">
            {p.title}
          </h2>
          <p className="mt-4 leading-relaxed text-white/70">{p.blurb}</p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {p.tags.map((t) => (
              <li
                key={t}
                className="rounded-full bg-white/[0.06] px-3 py-1 text-xs font-semibold text-white/80"
              >
                {t}
              </li>
            ))}
          </ul>
          <span className="mt-8 inline-flex items-center gap-2 font-bold text-white">
            View project
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-electric transition-transform duration-300 group-hover:rotate-45">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

function Card({ p, wide, i }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const spot = useMotionTemplate`radial-gradient(380px circle at ${x}px ${y}px, rgba(46,125,255,.2), transparent 70%)`;
  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
      transition={{
        duration: 0.6,
        delay: reduce ? 0 : (i % 2) * 0.1,
        ease: EASE,
      }}
      className={wide ? "md:col-span-4" : "md:col-span-2"}
    >
      <Link
        to={`/portfolio/${p.slug}`}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          x.set(e.clientX - r.left);
          y.set(e.clientY - r.top);
        }}
        className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition-colors duration-300 hover:border-electric/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan"
      >
        <motion.span
          aria-hidden="true"
          style={{ background: spot }}
          className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
        <div className="relative overflow-hidden">
          <SmartImage
            src={p.image}
            alt={p.imageAlt}
            aspect={wide ? "aspect-[16/9]" : "aspect-[4/3]"}
            imgClassName="transition-transform duration-700 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D18] to-transparent opacity-70" />
          <span className="absolute left-5 top-5 rounded-full border border-white/15 bg-[#05070C]/80 px-3 py-1 text-xs font-semibold text-cyan backdrop-blur">
            {p.type}
          </span>
          <span className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#05070C] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 translate-y-2">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="flex flex-1 flex-col p-6">
          <h2 className="text-xl font-extrabold">{p.title}</h2>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-white/65">
            {p.blurb}
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {p.tags.map((t) => (
              <li
                key={t}
                className="rounded-full bg-white/[0.06] px-3 py-1 text-xs font-semibold text-white/80"
              >
                {t}
              </li>
            ))}
          </ul>
        </div>
      </Link>
    </motion.li>
  );
}

export default function Portfolio() {
  useSeo(
    "Our Work",
    "Selected projects and client feedback from SRAVORA Technologies across e-commerce, education, custom software and web applications.",
  );
  const reduce = useReducedMotion();
  const [cat, setCat] = useState("All");
  const list =
    cat === "All" ? projects : projects.filter((p) => p.category === cat);
  const [first, ...rest] = list;

  return (
    <div className="bg-[#05070C] text-white">
      <ScrollBar />
      <Hero />
      <Marquee />

      <section className="section bg-gradient-to-b from-[#05070C] via-[#090D18] to-[#05070C]">
        <div className="container-x">
          <div
            role="group"
            aria-label="Filter projects by category"
            className="flex flex-wrap gap-2"
          >
            {categories.map((c) => {
              const on = cat === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCat(c)}
                  className={`relative min-h-11 rounded-full border px-5 text-sm font-semibold transition-colors ${
                    on
                      ? "border-electric text-white"
                      : "border-white/20 bg-white/[0.04] text-white/75 hover:border-white/40 hover:text-white"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="cat-pill"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-electric shadow-lg shadow-electric/30"
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 34 }
                      }
                    />
                  )}
                  <span className="relative">{c}</span>
                </button>
              );
            })}
          </div>

          <p className="sr-only" aria-live="polite">
            {list.length} project{list.length === 1 ? "" : "s"} shown
          </p>

          {!first ? (
            <p className="mt-10 text-white/65">
              No projects in this category yet.
            </p>
          ) : (
            <>
              <div className="mt-10">
                <AnimatePresence mode="wait">
                  <Feature key={first.slug} p={first} />
                </AnimatePresence>
              </div>
              {rest.length > 0 && (
                <motion.ul layout className="mt-8 grid gap-8 md:grid-cols-6">
                  <AnimatePresence mode="popLayout">
                    {rest.map((p, i) => (
                      <Card
                        key={p.slug}
                        p={p}
                        i={i}
                        wide={(i % 2 === 0) === (Math.floor(i / 2) % 2 === 0)}
                      />
                    ))}
                  </AnimatePresence>
                </motion.ul>
              )}
            </>
          )}
        </div>
      </section>

      <Testimonials />
      <ContactCta />
    </div>
  );
}
