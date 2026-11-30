import { useParams, Link } from "react-router-dom";
import { Check, ExternalLink } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import Reveal from "../components/ui/Reveal.jsx";
import Mockup from "../components/ui/Mockup.jsx";
import SmartImage from "../components/ui/SmartImage.jsx";
import Button from "../components/ui/Button.jsx";
import NotFound from "./NotFound.jsx";
import { ContactCta } from "../components/sections/HomeSections.jsx";
import { projects } from "../data/projects.js";

function Detail({ p }) {
  useSeo(p.title, p.blurb);
  const others = projects.filter((x) => x.slug !== p.slug).slice(0, 3);

  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title={p.title}
        text={p.overview}
        crumbs={[{ label: "Portfolio", to: "/portfolio" }, { label: p.title }]}
      />

      <section className="section bg-gradient-to-b from-[#05070C] via-[#090D18] to-[#05070C]">
        <div className="container-x grid gap-14 lg:grid-cols-[1.2fr_1fr]">
          <Reveal className="space-y-6">
            <SmartImage
              src={p.image}
              alt={p.imageAlt}
              aspect="aspect-[16/10]"
              priority
              className="rounded-3xl border border-white/15 shadow-2xl shadow-black/70"
            />
            <div>
              <Mockup kind={p.kind} />
              <p className="mt-3 text-sm text-white/50">
                Illustrative interface wireframe alongside project visual.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan">
              {p.type}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-white">
              Key features
            </h2>
            <ul className="mt-5 space-y-3 text-white/80">
              {p.features.map((f) => (
                <li key={f} className="flex gap-3">
                  <Check
                    className="mt-0.5 h-5 w-5 shrink-0 text-cyan"
                    aria-hidden="true"
                  />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <h2 className="mt-10 text-2xl font-extrabold text-white">
              Technologies
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {p.tech.map((t) => (
                <li
                  key={t}
                  className="rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-sm font-semibold text-white/85"
                >
                  {t}
                </li>
              ))}
            </ul>

            <div className="mt-10 flex flex-wrap gap-3">
              {p.demo && (
                <a
                  href={p.demo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-electric px-5 text-sm font-semibold text-white hover:bg-[#3f58f0]"
                >
                  Live demo
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              {p.repo && (
                <a
                  href={p.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/20 px-5 text-sm font-semibold text-white hover:border-white/45"
                >
                  Repository
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              {!p.demo && !p.repo && (
                <p className="text-sm text-white/50">
                  Demo and repository links will be added once verified.
                </p>
              )}
            </div>

            <Button to="/contact" variant="secondary" className="mt-6">
              Build something similar
            </Button>
          </Reveal>
        </div>
      </section>

      <section className="section bg-gradient-to-b from-[#05070C] via-[#0A101E] to-[#05070C]">
        <div className="container-x">
          <h2 className="text-2xl font-extrabold text-white">More projects</h2>
          <ul className="mt-6 grid gap-6 sm:grid-cols-3">
            {others.map((o) => (
              <li key={o.slug}>
                <Link
                  to={`/portfolio/${o.slug}`}
                  className="group block h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:-translate-y-1 hover:border-electric/50 hover:bg-white/[0.05]"
                >
                  <SmartImage
                    src={o.image}
                    alt={o.imageAlt}
                    aspect="aspect-[16/10]"
                    imgClassName="group-hover:scale-105"
                  />
                  <div className="p-5">
                    <span className="text-xs font-bold uppercase tracking-wider text-cyan">
                      {o.type}
                    </span>
                    <span className="mt-1 block font-bold text-white">
                      {o.title}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ContactCta />
    </div>
  );
}

export default function ProjectDetails() {
  const { slug } = useParams();
  const p = projects.find((x) => x.slug === slug);
  return p ? <Detail p={p} /> : <NotFound />;
}
