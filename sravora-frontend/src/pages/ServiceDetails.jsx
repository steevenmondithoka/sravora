import { useParams } from "react-router-dom";
import { Check } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import Reveal from "../components/ui/Reveal.jsx";
import SmartImage from "../components/ui/SmartImage.jsx";
import Accordion from "../components/ui/Accordion.jsx";
import Button from "../components/ui/Button.jsx";
import NotFound from "./NotFound.jsx";
import { ContactCta } from "../components/sections/HomeSections.jsx";
import { services } from "../data/services.js";

const List = ({ items }) => (
  <ul className="mt-5 space-y-3 text-white/80">
    {items.map((t) => (
      <li key={t} className="flex gap-3">
        <Check
          className="mt-0.5 h-5 w-5 shrink-0 text-cyan"
          aria-hidden="true"
        />
        <span>{t}</span>
      </li>
    ))}
  </ul>
);

function Detail({ s }) {
  useSeo(s.title, s.short);
  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title={s.title}
        text={s.intro}
        crumbs={[{ label: "Services", to: "/services" }, { label: s.title }]}
      >
        <Button to={`/contact?service=${s.slug}`} className="mt-8">
          Discuss this service
        </Button>
      </PageHeader>

      <section className="section bg-gradient-to-b from-[#05070C] via-[#090D18] to-[#05070C]">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:items-center">
          <Reveal>
            <SmartImage
              src={s.image}
              alt={s.imageAlt}
              aspect="aspect-[4/3]"
              priority
              className="rounded-3xl border border-white/15 shadow-2xl shadow-black/70"
            />
          </Reveal>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-1">
            <Reveal delay={0.08}>
              <h2 className="text-2xl font-extrabold text-white">
                Problems we solve
              </h2>
              <List items={s.problems} />
            </Reveal>
            <Reveal delay={0.14}>
              <h2 className="text-2xl font-extrabold text-white">
                Our solutions
              </h2>
              <List items={s.solutions} />
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section bg-gradient-to-b from-[#05070C] via-[#0A101E] to-[#05070C]">
        <div className="container-x">
          <Reveal>
            <h2 className="text-3xl font-extrabold text-white">Key features</h2>
          </Reveal>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {s.features.map((f, i) => (
              <Reveal key={f} delay={(i % 3) * 0.05}>
                <li className="h-full rounded-2xl border border-white/10 bg-white/[0.03] p-5 font-semibold text-white">
                  {f}
                </li>
              </Reveal>
            ))}
          </ul>
          <Reveal>
            <h2 className="mt-16 text-3xl font-extrabold text-white">
              Technologies
            </h2>
          </Reveal>
          <ul className="mt-6 flex flex-wrap gap-2">
            {s.tech.map((t) => (
              <li
                key={t}
                className="rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-sm font-semibold text-white/85"
              >
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section bg-[#05070C]">
        <div className="container-x">
          <Reveal>
            <h2 className="text-3xl font-extrabold text-white">
              Development approach
            </h2>
          </Reveal>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {s.approach.map((a, i) => (
              <Reveal key={a} delay={i * 0.06}>
                <li className="h-full rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan">
                    Step {i + 1}
                  </span>
                  <p className="mt-2 font-semibold text-white">{a}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="section bg-gradient-to-b from-[#05070C] via-[#090D18] to-[#05070C]">
        <div className="container-x max-w-3xl">
          <h2 className="mb-8 text-3xl font-extrabold text-white">
            Questions about {s.title.toLowerCase()}
          </h2>
          <Accordion items={s.faqs} />
        </div>
      </section>

      <ContactCta />
    </div>
  );
}

export default function ServiceDetails() {
  const { slug } = useParams();
  const s = services.find((x) => x.slug === slug);
  return s ? <Detail s={s} /> : <NotFound />;
}
