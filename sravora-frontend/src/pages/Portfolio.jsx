import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import SmartImage from "../components/ui/SmartImage.jsx";
import Testimonials from "../components/sections/Testimonials.jsx";
import { ContactCta } from "../components/sections/HomeSections.jsx";
import { projects, categories } from "../data/projects.js";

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
      <PageHeader
        title="Our work"
        text="Products we have built across e-commerce, education, custom software and modern web apps, and what our clients say about working with us."
        crumbs={[{ label: "Our work" }]}
      />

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
                      className="absolute inset-0 rounded-full bg-electric shadow-sm shadow-electric/30"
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
            <motion.ul layout className="mt-10 grid gap-8 md:grid-cols-2">
              <AnimatePresence mode="popLayout">
                {list.map((p, idx) => (
                  <motion.li
                    key={p.slug}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, y: 28 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
                    transition={{
                      duration: 0.45,
                      delay: reduce ? 0 : idx * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="h-full"
                  >
                    <Link
                      to={`/portfolio/${p.slug}`}
                      className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition duration-300 hover:-translate-y-1 hover:border-electric/55 hover:bg-white/[0.05] hover:shadow-xl hover:shadow-electric/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan"
                    >
                      <div className="relative overflow-hidden">
                        <SmartImage
                          src={p.image}
                          alt={p.imageAlt}
                          aspect="aspect-[16/10]"
                          imgClassName="transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D18] via-transparent to-transparent opacity-75" />
                        <span className="absolute left-5 top-5 rounded-full border border-white/15 bg-[#05070C]/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan backdrop-blur">
                          {p.type}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col p-6">
                        <h2 className="text-xl font-extrabold text-white">
                          {p.title}
                        </h2>
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-white/65">
                          {p.blurb}
                        </p>
                        <ul className="mt-4 flex flex-wrap gap-2">
                          {p.tags.map((t) => (
                            <li
                              key={t}
                              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-white/80 transition-colors group-hover:border-electric/30"
                            >
                              {t}
                            </li>
                          ))}
                        </ul>
                        <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan">
                          View project
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>

                      {/* line that draws across the bottom on hover */}
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-gradient-to-r from-electric to-cyan transition-transform duration-500 group-hover:scale-x-100"
                      />
                    </Link>
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </div>
      </section>

      <Testimonials />
      <ContactCta />
    </div>
  );
}
