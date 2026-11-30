import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import Reveal from "../components/ui/Reveal.jsx";
import { ContactCta } from "../components/sections/HomeSections.jsx";
import { processDetail } from "../data/industries.js";

export default function Process() {
  useSeo(
    "Our process",
    "How SRAVORA Technologies delivers software: discovery, requirements, planning, design, development, testing, deployment and ongoing support.",
  );

  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title="A clear path from first conversation to launch"
        text="Eight stages, each with a defined outcome, so you always know where the project stands."
        crumbs={[{ label: "Process" }]}
      />
      <section className="section bg-gradient-to-b from-[#05070C] via-[#090D18] to-[#05070C]">
        <div className="container-x max-w-4xl">
          <ol className="relative space-y-8 border-l border-electric/30 pl-8 sm:pl-12">
            {processDetail.map(([t, d, acts, out], i) => (
              <li key={t} className="relative">
                <Reveal delay={i * 0.04}>
                  <span
                    aria-hidden="true"
                    className="absolute -left-[2.95rem] flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-electric to-cyan text-sm font-bold text-white shadow-sm sm:-left-[3.95rem]"
                  >
                    {i + 1}
                  </span>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-electric/50 hover:bg-white/[0.05]">
                    <h2 className="text-xl font-extrabold text-white sm:text-2xl">
                      {t}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-white/65 sm:text-base">
                      {d}
                    </p>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {acts.map((a) => (
                        <li
                          key={a}
                          className="rounded-full border border-white/15 bg-[#05070C]/80 px-3 py-1 text-xs font-semibold text-white/85"
                        >
                          {a}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 text-sm text-white/80">
                      <span className="font-bold text-cyan">Outcome: </span>
                      {out}
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <ContactCta />
    </div>
  );
}
