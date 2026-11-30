import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import SmartImage from "../components/ui/SmartImage.jsx";
import { ContactCta } from "../components/sections/HomeSections.jsx";
import { projects, categories } from "../data/projects.js";

export default function Portfolio() {
  useSeo(
    "Portfolio",
    "Selected projects by SRAVORA Technologies across e-commerce, education, custom software and web applications.",
  );
  const [cat, setCat] = useState("All");
  const list =
    cat === "All" ? projects : projects.filter((p) => p.category === cat);

  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title="Selected projects"
        text="A look at the kinds of products we build across e-commerce, education, custom software and modern web apps."
        crumbs={[{ label: "Portfolio" }]}
      />

      <section className="section bg-gradient-to-b from-[#05070C] via-[#090D18] to-[#05070C]">
        <div className="container-x">
          <div
            role="group"
            aria-label="Filter projects by category"
            className="flex flex-wrap gap-2"
          >
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={cat === c}
                onClick={() => setCat(c)}
                className={`min-h-11 rounded-full border px-5 text-sm font-semibold transition-all ${
                  cat === c
                    ? "border-electric bg-electric text-white shadow-sm shadow-electric/30"
                    : "border-white/20 bg-white/[0.04] text-white/75 hover:border-white/40 hover:text-white"
                }`}
              >
                {c}
              </button>
            ))}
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
                {list.map((p) => (
                  <motion.li
                    key={p.slug}
                    layout
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.25 }}
                    className="h-full"
                  >
                    <Link
                      to={`/portfolio/${p.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition duration-300 hover:-translate-y-1 hover:border-electric/55 hover:bg-white/[0.05]"
                    >
                      <div className="relative overflow-hidden">
                        <SmartImage
                          src={p.image}
                          alt={p.imageAlt}
                          aspect="aspect-[16/10]"
                          imgClassName="group-hover:scale-105"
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
                              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-white/80"
                            >
                              {t}
                            </li>
                          ))}
                        </ul>
                        <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan">
                          View project
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </Link>
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </div>
      </section>

      <ContactCta />
    </div>
  );
}
