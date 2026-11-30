import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import Reveal from "../components/ui/Reveal.jsx";
import SmartImage from "../components/ui/SmartImage.jsx";
import { ContactCta } from "../components/sections/HomeSections.jsx";
import { services } from "../data/services.js";
import { serviceIcons } from "../utils/icons.js";

export default function Services() {
  useSeo(
    "Services",
    "Web, mobile, e-commerce, SaaS, AI, API and custom software development from SRAVORA Technologies.",
  );

  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title="Software services, from first idea to ongoing support"
        text="Choose a service to see what we build, how we work and the technologies involved."
        crumbs={[{ label: "Services" }]}
      />
      <section className="section bg-gradient-to-b from-[#05070C] via-[#090D18] to-[#05070C]">
        <div className="container-x grid gap-6 md:grid-cols-2">
          {services.map((s, i) => {
            const I = serviceIcons[s.icon];
            return (
              <Reveal key={s.slug} delay={(i % 2) * 0.08}>
                <Link
                  to={`/services/${s.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition duration-300 hover:-translate-y-1 hover:border-electric/50 hover:bg-white/[0.05]"
                >
                  <div className="relative">
                    <SmartImage
                      src={s.image}
                      alt={s.imageAlt}
                      aspect="aspect-[16/9]"
                      imgClassName="group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D18] via-transparent to-transparent opacity-70" />
                    <span className="absolute bottom-3 left-5 flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#05070C]/90 text-cyan backdrop-blur transition-colors group-hover:bg-electric group-hover:text-white">
                      <I className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="text-lg font-bold text-white">{s.title}</h2>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-white/65">
                      {s.short}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan">
                      View service
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>
      <ContactCta />
    </div>
  );
}
