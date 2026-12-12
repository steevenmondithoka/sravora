import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { testimonials } from "../../data/testimonials.js";

const DELAY = 7000;
const EASE = [0.22, 1, 0.36, 1];
const initials = (n) =>
  n
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

function Avatar({ t, className = "", small = false }) {
  const [bad, setBad] = useState(false);
  if (t.image && !bad) {
    return (
      <img
        src={small ? t.thumb : t.image}
        alt={t.name}
        loading="lazy"
        onError={() => setBad(true)}
        className={`object-cover ${className}`}
      />
    );
  }
  return (
    <div
      role="img"
      aria-label={t.name}
      className={`flex items-center justify-center bg-gradient-to-br from-electric to-cyan font-extrabold text-[#05070C] ${className}`}
    >
      {initials(t.name)}
    </div>
  );
}

function Wall() {
  const reduce = useReducedMotion();
  const row = [...testimonials, ...testimonials];
  return (
    <div
      className="mt-20 overflow-hidden"
      style={{
        maskImage:
          "linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)",
        WebkitMaskImage:
          "linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)",
      }}
    >
      <motion.ul
        className="flex w-max gap-5"
        animate={reduce ? undefined : { x: ["0%", "-50%"] }}
        transition={{ duration: 50, ease: "linear", repeat: Infinity }}
      >
        {row.map((t, i) => (
          <li
            key={i}
            aria-hidden={i >= testimonials.length}
            className="flex w-80 shrink-0 flex-col rounded-3xl border border-white/10 bg-white/[0.04] p-6"
          >
            <p className="line-clamp-4 flex-1 text-sm leading-relaxed text-white/80">
              {t.quote}
            </p>
            <div className="mt-5 flex items-center gap-3">
              <Avatar
                small
                t={t}
                className="h-11 w-11 shrink-0 rounded-full text-sm"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{t.name}</p>
                <p className="truncate text-xs text-white/60">
                  {t.role}, {t.company}
                </p>
              </div>
            </div>
          </li>
        ))}
      </motion.ul>
    </div>
  );
}

export default function Testimonials() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const t = testimonials[i];

  useEffect(() => {
    if (paused || reduce) return;
    const id = setTimeout(
      () => setI((n) => (n + 1) % testimonials.length),
      DELAY,
    );
    return () => clearTimeout(id);
  }, [i, paused, reduce]);

  return (
    <section
      className="section relative overflow-hidden border-t border-white/10 bg-[#05070C]"
      aria-labelledby="t-title"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 top-0 h-96 w-96 rounded-full bg-electric/15 blur-3xl"
      />
      <div className="container-x relative">
        <h2
          id="t-title"
          className="max-w-2xl text-3xl font-extrabold md:text-5xl"
        >
          What clients say after launch
        </h2>

        <div
          className="mt-12 grid items-center gap-10 lg:grid-cols-[22rem_1fr] lg:gap-16"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {/* portrait */}
          <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] lg:mx-0">
            <AnimatePresence mode="popLayout">
              <motion.div
                key={t.id}
                className="absolute inset-0"
                initial={
                  reduce ? false : { clipPath: "inset(100% 0 0 0)", scale: 1.2 }
                }
                animate={{ clipPath: "inset(0% 0 0 0)", scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: EASE }}
              >
                <Avatar t={t} className="h-full w-full text-7xl" />
              </motion.div>
            </AnimatePresence>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070C]/80 via-transparent to-transparent"
            />
            <p className="absolute bottom-5 left-5 rounded-full border border-white/15 bg-[#05070C]/70 px-3 py-1 text-xs font-semibold text-cyan backdrop-blur">
              {t.project}
            </p>
          </div>

          {/* quote */}
          <div aria-live="polite" className="min-h-[17rem]">
            <AnimatePresence mode="wait">
              <motion.figure
                key={t.id}
                exit={reduce ? undefined : { opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
              >
                <span
                  aria-hidden="true"
                  className="block h-10 text-7xl font-black leading-none text-electric"
                >
                  “
                </span>
                <motion.blockquote
                  initial={reduce ? false : "hidden"}
                  animate="show"
                  variants={{ show: { transition: { staggerChildren: 0.03 } } }}
                  className="mt-4 text-2xl font-bold leading-snug md:text-3xl"
                >
                  {t.quote.split(" ").map((w, k) => (
                    <motion.span
                      key={k}
                      className="mr-[0.27em] inline-block"
                      variants={{
                        hidden: { opacity: 0, y: 16 },
                        show: {
                          opacity: 1,
                          y: 0,
                          transition: { duration: 0.5, ease: EASE },
                        },
                      }}
                    >
                      {w}
                    </motion.span>
                  ))}
                </motion.blockquote>
                <figcaption className="mt-6">
                  <span className="block text-lg font-bold">{t.name}</span>
                  <span className="block text-sm text-white/65">
                    {t.role}, {t.company}
                  </span>
                </figcaption>
              </motion.figure>
            </AnimatePresence>

            {/* selector */}
            <div
              role="tablist"
              aria-label="Choose a testimonial"
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              {testimonials.map((x, idx) => {
                const on = idx === i;
                return (
                  <button
                    key={x.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    aria-label={x.name}
                    onClick={() => setI(idx)}
                    className={`relative h-12 w-12 rounded-full transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan ${on ? "scale-110 ring-2 ring-cyan ring-offset-2 ring-offset-[#05070C]" : "opacity-50 hover:opacity-100"}`}
                  >
                    <Avatar
                      small
                      t={x}
                      className="h-full w-full rounded-full text-xs"
                    />
                  </button>
                );
              })}
              <span
                aria-hidden="true"
                className="ml-2 h-0.5 w-28 overflow-hidden rounded bg-white/15"
              >
                <motion.span
                  key={`${t.id}-${paused}`}
                  className="block h-full bg-cyan"
                  initial={{ width: paused || reduce ? "100%" : "0%" }}
                  animate={{ width: "100%" }}
                  transition={{
                    duration: paused || reduce ? 0 : DELAY / 1000,
                    ease: "linear",
                  }}
                />
              </span>
            </div>
          </div>
        </div>

        <Wall />
      </div>
    </section>
  );
}
