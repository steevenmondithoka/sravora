import { Link } from "react-router-dom";
import {
  ShoppingBag,
  GraduationCap,
  HeartPulse,
  Building2,
  Landmark,
  Rocket,
  Truck,
  Check,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import Reveal from "../components/ui/Reveal.jsx";
import SmartImage from "../components/ui/SmartImage.jsx";
import { ContactCta } from "../components/sections/HomeSections.jsx";
import { industryPages } from "../data/industries.js";

const icons = {
  ShoppingBag,
  GraduationCap,
  HeartPulse,
  Building2,
  Landmark,
  Rocket,
  Truck,
};

export default function Industries() {
  useSeo(
    "Industries",
    "Software for e-commerce, education, healthcare, real estate, finance, startups and logistics from SRAVORA Technologies.",
  );

  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title="Software for the way your sector works"
        text="The kinds of products we can build for each industry. We learn your domain during discovery."
        crumbs={[{ label: "Industries" }]}
      />
      <section className="section bg-gradient-to-b from-[#05070C] via-[#090D18] to-[#05070C]">
        <div className="container-x grid gap-6 md:grid-cols-2">
          {industryPages.map((n, i) => {
            const I = icons[n.icon];
            return (
              <Reveal key={n.id} delay={(i % 2) * 0.08}>
                <article
                  id={n.id}
                  className="group flex h-full scroll-mt-24 flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition duration-300 hover:border-electric/50 hover:bg-white/[0.05]"
                >
                  <div className="relative">
                    <SmartImage
                      src={n.image}
                      alt={n.imageAlt}
                      aspect="aspect-[16/9]"
                      imgClassName="group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D18] via-transparent to-transparent opacity-70" />
                    <span className="absolute bottom-3 left-5 flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#05070C]/90 text-cyan backdrop-blur">
                      <I className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="text-xl font-bold text-white">{n.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-white/65">
                      {n.intro}
                    </p>
                    <ul className="mt-4 space-y-2 text-white/80">
                      {n.needs.map((x) => (
                        <li key={x} className="flex gap-2 text-sm">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-cyan"
                            aria-hidden="true"
                          />
                          <span>{x}</span>
                        </li>
                      ))}
                    </ul>
                    {n.note && (
                      <p className="mt-4 rounded-xl border border-white/10 bg-[#05070C]/80 p-3 text-sm text-white/60">
                        {n.note}
                      </p>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        <p className="container-x mt-10 text-white/65">
          Not listed?{" "}
          <Link
            className="font-semibold text-cyan hover:underline"
            to="/contact"
          >
            Tell us about your sector.
          </Link>
        </p>
      </section>
      <ContactCta />
    </div>
  );
}
