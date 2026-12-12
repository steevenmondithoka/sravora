import useSeo from "../hooks/useSeo.js";
import Hero from "../components/sections/Hero.jsx";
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
import Testimonials from "../components/sections/Testimonials.jsx";

export default function Home() {
  useSeo(
    "",
    "SRAVORA Technologies builds web applications, mobile apps, e-commerce platforms and AI-powered software. Ideas. Engineered. Delivered.",
  );

  return (
    <div className="bg-[#05070C] text-white">
      <Hero />
      <Intro />
      <ServicesOverview />
      <FeaturedProjects />
      <WhyChoose />
      <Industries />
      <ProcessTimeline />
      <TechStack />
      <EngagementModels />
      <Faq />
      <Testimonials />
      <ContactCta />
    </div>
  );
}
