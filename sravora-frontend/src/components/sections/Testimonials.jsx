import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Quote } from "lucide-react";
import { testimonials } from "../../data/testimonials.js";

const DELAY = 7000;

const initials = (name) =>
  name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export default function Testimonials() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const active = testimonials[i];

  // Auto-advance; stops on hover/focus and for reduced-motion users.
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
      className="section relative overflow-hidden bg-[#05070C]"
      aria-labelledby="testimonials-title"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-electric/15 blur-3xl"
      />
      <div className="container-x relative">
        <h2
          id="testimonials-title"
          className="max-w-xl text-3xl font-extrabold text-white md:text-4xl"
        >
          What clients say after launch
        </h2>

        <div
          className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div
            className="relative min-h-[18rem] rounded-3xl border border-white/10 bg-white/[0.03] p-8 md:p-10"
            aria-live="polite"
          >
            <Quote className="h-9 w-9 text-electric" aria-hidden="true" />
            <AnimatePresence mode="wait">
              <motion.figure
                key={active.id}
                initial={reduce ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
                className="mt-5"
              >
                <blockquote className="text-xl font-semibold leading-relaxed text-white md:text-2xl">
                  {active.quote}
                </blockquote>
                <figcaption className="mt-8 flex items-center gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-electric/20 text-sm font-bold text-cyan"
                  >
                    {initials(active.name)}
                  </span>
                  <span>
                    <span className="block font-bold text-white">
                      {active.name}
                    </span>
                    <span className="block text-sm text-white/65">
                      {active.role}, {active.company}
                    </span>
                  </span>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>

          <div
            role="tablist"
            aria-label="Choose a testimonial"
            className="flex flex-col gap-3"
          >
            {testimonials.map((t, idx) => {
              const on = idx === i;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setI(idx)}
                  className={`relative min-h-11 overflow-hidden rounded-2xl border px-5 py-4 text-left transition-colors ${
                    on
                      ? "border-electric/60 bg-white/[0.06]"
                      : "border-white/10 bg-white/[0.02] hover:border-white/30"
                  }`}
                >
                  <span className="block text-sm font-bold text-white">
                    {t.project}
                  </span>
                  <span className="mt-0.5 block text-sm text-white/65">
                    {t.company}
                  </span>
                  {on && !reduce && (
                    <motion.span
                      key={`${t.id}-${paused}`}
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 h-0.5 bg-cyan"
                      initial={{ width: "0%" }}
                      animate={{ width: paused ? "0%" : "100%" }}
                      transition={{
                        duration: paused ? 0 : DELAY / 1000,
                        ease: "linear",
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
