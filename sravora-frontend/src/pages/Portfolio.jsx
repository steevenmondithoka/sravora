import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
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
      <motion.div
        aria-hidden="true"
        className="absolute -left-20 top-20 h-72 w-72 rounded-full bg-electric/25 blur-3xl"
        animate={reduce ? undefined : { x: [0, 120, 0], y: [0, 40, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden="true"
        className="absolute right-0 top-40 h-64 w-64 rounded-full bg-cyan/20 blur-3xl"
        animate={reduce ? undefined : { x: [0, -100, 0], y: [0, -30, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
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

const grid = { hidden: {}, show: { transition: { staggerChildren: 0.12 } } };
const item = {
  hidden: { opacity: 0, y: 56 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};
const imgIn = {
  hidden: { scale: 1.25 },
  show: { scale: 1, transition: { duration: 1.2, ease: EASE } },
};

function Card({ p }) {
  const reduce = useReducedMotion();
  const rx = useSpring(0, { stiffness: 180, damping: 18 });
  const ry = useSpring(0, { stiffness: 180, damping: 18 });
  const mx = useMotionValue(-400);
  const my = useMotionValue(-400);
  const spot = useMotionTemplate`radial-gradient(380px circle at ${mx}px ${my}px, rgba(46,125,255,.22), transparent 70%)`;
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    mx.set(e.clientX - r.left);
    my.set(e.clientY - r.top);
    if (!reduce) {
      ry.set((px - 0.5) * 8);
      rx.set(-(py - 0.5) * 8);
    }
  };
  const leave = () => {
    rx.set(0);
    ry.set(0);
  };
  return (
    <motion.li variants={item} className="h-full [perspective:1100px]">
      <motion.div style={{ rotateX: rx, rotateY: ry }} className="h-full">
        <Link
          to={`/portfolio/${p.slug}`}
          onMouseMove={move}
          onMouseLeave={leave}
          className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition-colors duration-300 hover:border-electric/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan"
        >
          <motion.span
            aria-hidden="true"
            style={{ background: spot }}
            className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
          <div className="relative overflow-hidden">
            <motion.div variants={imgIn}>
              <SmartImage
                src={p.image}
                alt={p.imageAlt}
                aspect="aspect-[16/10]"
                imgClassName="transition-transform duration-700 group-hover:scale-105"
              />
            </motion.div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D18] to-transparent opacity-70" />
            <span className="absolute left-5 top-5 rounded-full border border-white/15 bg-[#05070C]/80 px-3 py-1 text-xs font-semibold text-cyan backdrop-blur">
              {p.type}
            </span>
            <span className="absolute right-5 top-5 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-white text-[#05070C] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="flex flex-1 flex-col p-6 md:p-7">
            <h2 className="text-xl font-extrabold md:text-2xl">{p.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/70">
              {p.blurb}
            </p>
            <ul className="mb-6 mt-4 flex flex-wrap gap-2">
              {p.tags.map((t) => (
                <li
                  key={t}
                  className="rounded-full bg-white/[0.06] px-3 py-1 text-xs font-semibold text-white/80"
                >
                  {t}
                </li>
              ))}
            </ul>
            <span className="mt-auto inline-flex items-center gap-2 text-sm font-bold text-cyan">
              View project
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </div>
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-gradient-to-r from-electric to-cyan transition-transform duration-500 group-hover:scale-x-100"
          />
        </Link>
      </motion.div>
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

          {list.length === 0 ? (
            <p className="mt-10 text-white/65">
              No projects in this category yet.
            </p>
          ) : (
            <motion.ul
              key={cat}
              variants={grid}
              initial={reduce ? false : "hidden"}
              whileInView="show"
              animate={reduce ? "show" : undefined}
              viewport={{ once: true, amount: 0.08 }}
              className="mt-10 grid items-stretch gap-8 md:grid-cols-2"
            >
              {list.map((p) => (
                <Card key={p.slug} p={p} />
              ))}
            </motion.ul>
          )}
        </div>
      </section>

      <Testimonials />
      <ContactCta />
    </div>
  );
}
