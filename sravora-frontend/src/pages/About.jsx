import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import Reveal from "../components/ui/Reveal.jsx";
import SmartImage from "../components/ui/SmartImage.jsx";
import { ContactCta } from "../components/sections/HomeSections.jsx";
import { about } from "../data/company.js";

export default function About() {
  useSeo(
    "About",
    "SRAVORA Technologies is a software development company building web, mobile and AI-powered products. Learn about our vision, mission and engineering approach.",
  );

  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title="Ideas. Engineered. Delivered."
        text="SRAVORA Technologies is a software development company for startups, growing businesses and international clients."
        crumbs={[{ label: "About" }]}
      />

      <section className="section bg-gradient-to-b from-[#05070C] via-[#090D18] to-[#05070C]">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:items-center">
          <div className="space-y-10">
            <Reveal>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                Direction
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                Our vision
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-white/70">
                {about.vision}
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                Our mission
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-white/70">
                {about.mission}
              </p>
            </Reveal>
          </div>

          <Reveal delay={0.15}>
            <SmartImage
              src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=80"
              alt="Engineering and product team collaborating on software architecture"
              aspect="aspect-[4/3]"
              className="rounded-3xl border border-white/15 shadow-2xl shadow-black/70"
            />
          </Reveal>
        </div>
      </section>

      <section className="section bg-gradient-to-b from-[#05070C] via-[#0A101E] to-[#05070C]">
        <div className="container-x">
          <Reveal>
            <h2 className="text-3xl font-extrabold text-white">Core values</h2>
          </Reveal>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {about.values.map(([t, d], i) => (
              <li key={t}>
                <Reveal delay={i * 0.06} className="h-full">
                  <div className="h-full rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition duration-300 hover:-translate-y-1 hover:border-electric/50 hover:bg-white/[0.05]">
                    <span className="text-xs font-bold text-cyan">
                      0{i + 1}
                    </span>
                    <h3 className="mt-2 font-bold text-white">{t}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/65">
                      {d}
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section bg-[#05070C]">
        <div className="container-x grid gap-14 lg:grid-cols-2">
          <div>
            <Reveal>
              <h2 className="text-3xl font-extrabold text-white">
                What makes us different
              </h2>
            </Reveal>
            <dl className="mt-8 space-y-4">
              {about.different.map(([t, d], i) => (
                <Reveal key={t} delay={i * 0.05}>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <dt className="font-bold text-white">{t}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-white/65">
                      {d}
                    </dd>
                  </div>
                </Reveal>
              ))}
            </dl>
          </div>

          <div>
            <Reveal>
              <h2 className="text-3xl font-extrabold text-white">
                Our engineering approach
              </h2>
            </Reveal>
            <ul className="mt-8 space-y-4">
              {about.engineering.map((t, i) => (
                <Reveal key={t} delay={i * 0.05}>
                  <li className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-white/85">
                    <Check
                      className="mt-0.5 h-5 w-5 shrink-0 text-cyan"
                      aria-hidden="true"
                    />
                    <span>{t}</span>
                  </li>
                </Reveal>
              ))}
            </ul>
            <Link
              to="/process"
              className="group mt-8 inline-flex items-center gap-1.5 font-semibold text-cyan hover:text-white"
            >
              <span>See how a project runs</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>

      <ContactCta />
    </div>
  );
}
