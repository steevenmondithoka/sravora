import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { testimonials } from "../../data/testimonials.js";

const DELAY = 8000;
const EASE = [0.22, 1, 0.36, 1];
const initials = (n) =>
  n
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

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
      <div
        className="container-x relative"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <h2
          id="t-title"
          className="max-w-2xl text-3xl font-extrabold md:text-5xl"
        >
          What clients say after launch
        </h2>

        <div
          className="relative mt-14 min-h-[16rem] md:min-h-[14rem]"
          aria-live="polite"
        >
          <span
            aria-hidden="true"
            className="absolute -left-2 -top-10 select-none text-[9rem] font-black leading-none text-electric/25 md:-left-6 md:text-[12rem]"
          >
            “
          </span>
          <AnimatePresence mode="wait">
            <motion.figure
              key={t.id}
              exit={reduce ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
              className="relative max-w-4xl"
            >
              <motion.blockquote
                initial={reduce ? false : "hidden"}
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.035 } } }}
                className="text-2xl font-bold leading-snug md:text-4xl"
              >
                {t.quote.split(" ").map((w, k) => (
                  <motion.span
                    key={k}
                    variants={{
                      hidden: { opacity: 0, y: 14 },
                      show: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.5, ease: EASE },
                      },
                    }}
                    className="mr-[0.27em] inline-block"
                  >
                    {w}
                  </motion.span>
                ))}
              </motion.blockquote>
              <figcaption className="mt-8 flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-electric to-cyan text-sm font-bold text-[#05070C]"
                >
                  {initials(t.name)}
                </span>
                <span>
                  <span className="block font-bold">{t.name}</span>
                  <span className="block text-sm text-white/65">
                    {t.role}, {t.company}
                  </span>
                </span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        <div
          role="tablist"
          aria-label="Choose a testimonial"
          className="mt-14 grid gap-4 md:grid-cols-3"
        >
          {testimonials.map((x, idx) => {
            const on = idx === i;
            return (
              <button
                key={x.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setI(idx)}
                className="group min-h-11 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan"
              >
                <span className="relative block h-0.5 overflow-hidden rounded bg-white/15">
                  {on && (
                    <motion.span
                      key={`${x.id}-${paused}`}
                      className="absolute inset-y-0 left-0 bg-cyan"
                      initial={{ width: reduce || paused ? "100%" : "0%" }}
                      animate={{ width: "100%" }}
                      transition={{
                        duration: reduce || paused ? 0 : DELAY / 1000,
                        ease: "linear",
                      }}
                    />
                  )}
                </span>
                <span
                  className={`mt-3 block text-sm font-bold transition-colors ${on ? "text-white" : "text-white/50 group-hover:text-white/80"}`}
                >
                  {x.project}
                </span>
                <span className="block text-sm text-white/50">{x.company}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
