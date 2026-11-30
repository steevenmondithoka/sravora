import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Sparkles, Layers, Globe2 } from "lucide-react";
import Button from "../ui/Button.jsx";

const words = [
  "web apps",
  "mobile apps",
  "e-commerce",
  "AI tools",
  "SaaS products",
];

const colOneCards = [
  {
    src: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=900&q=80",
    alt: "New York City Manhattan skyline at twilight",
    tag: "Global Ambition",
    title: "Built for fast-moving markets",
    tall: "h-60 sm:h-64",
  },
  {
    src: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80",
    alt: "Software engineer coding modern web architecture",
    tag: "Web Engineering",
    title: "Clean React & cloud systems",
    tall: "h-48 sm:h-52",
  },
  {
    src: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80",
    alt: "Interactive analytics and SaaS metrics interface",
    tag: "SaaS Platforms",
    title: "Dashboards that drive clarity",
    tall: "h-56 sm:h-60",
  },
];

const colTwoCards = [
  {
    src: "https://images.unsplash.com/photo-1485871981521-5b1fd3805eee?auto=format&fit=crop&w=900&q=80",
    alt: "New York City skyline and architectural lights at dusk",
    tag: "NYC Energy",
    title: "Design with unmistakable presence",
    tall: "h-52 sm:h-56",
  },
  {
    src: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80",
    alt: "Product designers and engineers collaborating",
    tag: "Dedicated Teams",
    title: "Designers & engineers aligned",
    tall: "h-60 sm:h-64",
  },
  {
    src: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=900&q=80",
    alt: "Modern smartphone application interface",
    tag: "Mobile & AI",
    title: "Seamless iOS, Android & automation",
    tall: "h-48 sm:h-52",
  },
];

const highlights = [
  [Globe2, "US · UK · AU · UAE · India"],
  [Layers, "Full-stack delivery"],
  [Sparkles, "AI-ready architecture"],
];

function FlowTile({ card, className = "", hidden = false }) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      aria-hidden={hidden || undefined}
      className={`group/tile relative overflow-hidden rounded-2xl border border-white/15 bg-navy shadow-xl shadow-black/60 transition-all duration-300 sm:hover:z-10 sm:hover:scale-[1.03] sm:hover:border-cyan/60 sm:hover:shadow-2xl sm:hover:shadow-electric/25 ${className}`}
    >
      {!failed ? (
        <img
          src={card.src}
          alt={hidden ? "" : card.alt}
          loading="eager"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-700 ease-out sm:group-hover/tile:scale-110"
        />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-electric/40 via-navy to-cyan/30" />
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/95 via-ink/35 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5 sm:p-4 sm:transition-transform sm:duration-300 sm:group-hover/tile:-translate-y-1">
        <span className="inline-block rounded-full border border-cyan/30 bg-ink/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan backdrop-blur">
          {card.tag}
        </span>
        <p className="mt-1 text-xs font-bold leading-snug text-white sm:mt-1.5 sm:text-sm">
          {card.title}
        </p>
      </div>
    </div>
  );
}

export default function Hero() {
  const reduce = useReducedMotion();
  const sectionRef = useRef(null);
  const [i, setI] = useState(0);
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    setFinePointer(window.matchMedia("(pointer: fine)").matches);
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const glowY1 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 140]);
  const glowY2 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -80]);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 160, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 160, damping: 24 });
  const spotlight = useMotionTemplate`radial-gradient(560px circle at ${smoothX}px ${smoothY}px, rgba(82, 107, 255, 0.22), rgba(0, 175, 196, 0.08) 42%, transparent 72%)`;

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, { stiffness: 140, damping: 20 });
  const rotateY = useSpring(tiltY, { stiffness: 140, damping: 20 });

  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((v) => (v + 1) % words.length), 2300);
    return () => clearInterval(t);
  }, [reduce]);

  const handleSectionMove = (e) => {
    if (reduce || !finePointer || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  const handleStageMove = (e) => {
    if (reduce || !finePointer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    tiltX.set(-py * 8);
    tiltY.set(px * 8);
  };

  const resetStageTilt = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  const head = "We Build Digital Products That Move Businesses Forward.".split(
    " ",
  );

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleSectionMove}
      className="relative overflow-hidden bg-ink text-white"
    >
      <img
        src="https://images.unsplash.com/photo-1534430480872-3498386e7856?auto=format&fit=crop&w=1800&q=70"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.11] mix-blend-luminosity"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/80 via-ink/75 to-ink"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      {!reduce && finePointer && (
        <motion.div
          aria-hidden="true"
          style={{ background: spotlight }}
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        />
      )}

      <motion.div
        aria-hidden="true"
        style={{ y: glowY1 }}
        className="pointer-events-none absolute -right-32 -top-32 h-[24rem] w-[24rem] rounded-full bg-electric/30 blur-[115px] sm:h-[30rem] sm:w-[30rem]"
      />
      <motion.div
        aria-hidden="true"
        style={{ y: glowY2 }}
        className="pointer-events-none absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-cyan/20 blur-[105px] sm:h-96 sm:w-96"
      />

      <div className="container-x relative grid items-center gap-10 py-12 sm:gap-12 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-24">
        <div>
         

          <h1 className="mt-5 text-[2rem] font-extrabold leading-[1.1] sm:mt-6 sm:text-5xl sm:leading-[1.06] lg:text-[3.5rem]">
            {head.map((w, k) => (
              <motion.span
                key={k}
                initial={reduce ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.55,
                  delay: 0.06 + k * 0.05,
                  ease: [0.2, 0.7, 0.2, 1],
                }}
                className={`mr-[0.24em] inline-block ${
                  k >= 5 ? "text-gradient" : ""
                }`}
              >
                {w}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.5 }}
            className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:mt-6 sm:text-lg"
          >
            SRAVORA Technologies transforms ambitious ideas into high-craft
            digital experiences through modern software engineering, web and
            mobile development, and intelligent automation.
          </motion.p>

          <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-white/65 sm:mt-5">
            <span>We specialise in</span>
            <span
              className="relative inline-block h-6 min-w-[9rem] text-cyan"
              aria-live="off"
            >
              <AnimatePresence mode="wait">
                <motion.span
                  key={words[i]}
                  initial={reduce ? false : { y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="absolute left-0 font-bold"
                >
                  {words[i]}
                </motion.span>
              </AnimatePresence>
            </span>
          </p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap"
          >
            <Button
              to="/contact"
              className="group w-full shadow-lg shadow-electric/30 sm:w-auto sm:hover:-translate-y-0.5 sm:hover:shadow-xl sm:hover:shadow-electric/40"
            >
              <span>Start a Project</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Button>
            <Button
              to="/portfolio"
              variant="onDark"
              className="w-full sm:w-auto sm:hover:-translate-y-0.5"
            >
              Explore Our Work
            </Button>
          </motion.div>

          <motion.ul
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.85 }}
            className="mt-8 flex flex-wrap gap-2 border-t border-white/10 pt-5 sm:mt-10 sm:gap-3 sm:pt-6"
          >
            {highlights.map(([Icon, label]) => (
              <li
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/75 transition duration-200 sm:hover:-translate-y-0.5 sm:hover:border-cyan/40 sm:hover:bg-white/10 sm:hover:text-white"
              >
                <Icon className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </motion.ul>
        </div>

        <div className="-mx-5 space-y-3 overflow-hidden sm:hidden">
          <div className="hero-flow-mask-x overflow-hidden">
            <div className="hero-flow-left flex w-max gap-3">
              <div className="flex gap-3 pr-3">
                {colOneCards.map((c) => (
                  <FlowTile
                    key={`m1-a-${c.title}`}
                    card={c}
                    className="h-36 w-56 shrink-0"
                  />
                ))}
              </div>
              <div className="flex gap-3 pr-3" aria-hidden="true">
                {colOneCards.map((c) => (
                  <FlowTile
                    key={`m1-b-${c.title}`}
                    card={c}
                    className="h-36 w-56 shrink-0"
                    hidden
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="hero-flow-mask-x overflow-hidden">
            <div className="hero-flow-right flex w-max gap-3">
              <div className="flex gap-3 pr-3">
                {colTwoCards.map((c) => (
                  <FlowTile
                    key={`m2-a-${c.title}`}
                    card={c}
                    className="h-36 w-56 shrink-0"
                  />
                ))}
              </div>
              <div className="flex gap-3 pr-3" aria-hidden="true">
                {colTwoCards.map((c) => (
                  <FlowTile
                    key={`m2-b-${c.title}`}
                    card={c}
                    className="h-36 w-56 shrink-0"
                    hidden
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          onMouseMove={handleStageMove}
          onMouseLeave={resetStageTilt}
          style={{ perspective: 1100 }}
          className="relative hidden sm:block"
        >
          <motion.div
            style={reduce || !finePointer ? undefined : { rotateX, rotateY }}
            className="hero-flow-stage hero-flow-mask relative grid h-[440px] grid-cols-2 gap-4 overflow-hidden lg:h-[540px]"
          >
            <div className="overflow-hidden">
              <div className="hero-flow-up flex flex-col">
                <div className="flex flex-col gap-4 pb-4">
                  {colOneCards.map((c) => (
                    <FlowTile
                      key={`c1-a-${c.title}`}
                      card={c}
                      className={`${c.tall} w-full`}
                    />
                  ))}
                </div>
                <div className="flex flex-col gap-4 pb-4" aria-hidden="true">
                  {colOneCards.map((c) => (
                    <FlowTile
                      key={`c1-b-${c.title}`}
                      card={c}
                      className={`${c.tall} w-full`}
                      hidden
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-hidden pt-6">
              <div className="hero-flow-down flex flex-col">
                <div className="flex flex-col gap-4 pb-4">
                  {colTwoCards.map((c) => (
                    <FlowTile
                      key={`c2-a-${c.title}`}
                      card={c}
                      className={`${c.tall} w-full`}
                    />
                  ))}
                </div>
                <div className="flex flex-col gap-4 pb-4" aria-hidden="true">
                  {colTwoCards.map((c) => (
                    <FlowTile
                      key={`c2-b-${c.title}`}
                      card={c}
                      className={`${c.tall} w-full`}
                      hidden
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            whileHover={reduce ? undefined : { y: -4, scale: 1.02 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-navy/90 px-5 py-3.5 shadow-2xl shadow-black/70 backdrop-blur-md lg:absolute lg:-bottom-4 lg:left-6 lg:right-6 lg:mt-0"
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-cyan">
                Hover gallery to explore
              </p>
              <p className="text-sm font-semibold text-white">
                Modern Web · Mobile · E-Commerce · AI
              </p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-electric to-cyan text-white shadow-lg shadow-electric/30">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
