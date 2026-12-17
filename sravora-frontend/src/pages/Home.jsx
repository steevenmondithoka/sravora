import useSeo from "../hooks/useSeo.js";
import HiringPopup from "../components/sections/HiringPopup.jsx";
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

export default function Home() {
  useSeo(
    "",
    "SRAVORA Technologies builds web applications, mobile apps, e-commerce platforms and AI-powered software. Ideas. Engineered. Delivered.",
  );

  return (
    <div className="bg-[#05070C] text-white">
      <HiringPopup />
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
      <ContactCta />
    </div>
  );
}
