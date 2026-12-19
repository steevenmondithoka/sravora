import useSeo from "../hooks/useSeo.js";
import HiringPopup from "../components/sections/HiringPopup.jsx";
import Hero from "../components/sections/Hero.jsx";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import {
  Intro,
  ServicesOverview,
  FeaturedProjects,
  WhyChoose,
  Industries,
  ProcessTimeline,
  TechStack,
  EngagementModels,
  Faq,
  ContactCta,
} from "../components/sections/HomeSections.jsx";

import Reveal from "../components/ui/Reveal.jsx";

function FoundersSection() {
  const founders = [
    {
      name: "Steeven Mondithoka",
      role: "Founder & CEO",
      image: "/images/Steeven_tech.png",
      alt: "Steeven Mondithoka, Founder and CEO of SRAVORA Technologies",
      description:
        "Leading technology, product development and engineering with a vision to build impactful digital solutions.",
      linkedin: "https://linkedin.com/in/steevenmondithoka/",
    },
    {
      name: "Bhargav Meesala",
      role: "Co-Founder & Business Lead",
      image: null,
      alt: "",
      description:
        "Driving business development, client relationships and growth opportunities at SRAVORA Technologies.",
      linkedin: null,
    },
  ];

  return (
    <section className="section bg-gradient-to-b from-[#05070C] via-[#0A101E] to-[#05070C]">
      <div className="container-x">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              The People Behind SRAVORA
            </p>

            <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">
              Meet Our Founders
            </h2>

            <p className="mt-4 leading-relaxed text-white/65">
              Two minds, one vision — building meaningful digital experiences
              through technology, innovation and collaboration.
            </p>
          </div>
        </Reveal>

        <div className="mx-auto mt-12 grid max-w-4xl gap-8 sm:grid-cols-2">
          {founders.map((founder, index) => (
            <Reveal key={founder.name} delay={index * 0.12}>
              <article
                className="group h-full rounded-3xl border border-white/10 bg-white/[0.03] p-7 text-center transition duration-300 hover:-translate-y-2 hover:border-cyan/40 hover:bg-white/[0.05] sm:p-8"
                itemScope
                itemType="https://schema.org/Person"
              >
                {founder.image ? (
                  <img
                    src={founder.image}
                    alt={founder.alt}
                    itemProp="image"
                    loading="lazy"
                    className="mx-auto h-44 w-44 rounded-2xl border-2 border-cyan/40 object-cover object-top shadow-xl shadow-cyan/10"
                  />
                ) : (
                  <div
                    className="mx-auto flex h-44 w-44 items-center justify-center rounded-2xl border-2 border-cyan/40 bg-gradient-to-br from-cyan/20 to-blue-600/20 text-4xl font-extrabold text-cyan"
                    aria-hidden="true"
                  >
                    BM
                  </div>
                )}

                <h3
                  className="mt-6 text-xl font-extrabold text-white"
                  itemProp="name"
                >
                  {founder.name}
                </h3>

                <p
                  className="mt-2 text-sm font-semibold text-cyan"
                  itemProp="jobTitle"
                >
                  {founder.role}
                </p>

                <p className="mt-4 text-sm leading-relaxed text-white/65">
                  {founder.description}
                </p>

                {founder.linkedin && (
                  <a
                    href={founder.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    itemProp="sameAs"
                    className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white/70 transition hover:text-cyan"
                  >
                    Connect on LinkedIn
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.2}>
          <div className="mt-10 text-center">
            <Link
              to="/about"
              className="group inline-flex items-center gap-2 rounded-xl border border-cyan/40 px-6 py-3 text-sm font-bold text-cyan transition hover:bg-cyan hover:text-[#05070C]"
            >
              Discover Our Story
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home() {
  useSeo(
    "",
    "SRAVORA Technologies builds web applications, mobile apps, e-commerce platforms and AI-powered software. Founded by Steeven Mondithoka and Bhargav Meesala. Ideas. Engineered. Delivered.",
  );

  return (
    <div className="bg-[#05070C] text-white">
      <HiringPopup />
      <Hero />
      <Intro />
      <ServicesOverview />
      <FeaturedProjects />
      <WhyChoose />

      {/* Founders */}

      <Industries />
      <ProcessTimeline />
      <TechStack />
      <EngagementModels />
      <FoundersSection />
      <Faq />
      
      <ContactCta />
    </div>
  );
}
