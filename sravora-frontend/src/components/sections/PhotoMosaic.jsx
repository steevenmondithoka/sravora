import { useState } from "react";
import {
  Code2,
  Users,
  MessageSquare,
  Rocket,
  Award,
  Sparkles,
  Layers,
  Lightbulb,
  GraduationCap,
  BookOpen,
  Hammer,
  Eye,
} from "lucide-react";
import Reveal from "../ui/Reveal.jsx";

const icons = {
  Code2,
  Users,
  MessageSquare,
  Rocket,
  Award,
  Sparkles,
  Layers,
  Lightbulb,
  GraduationCap,
};

// 5-tile bento: one feature tile + four small tiles (4 cols on md+, 2 on mobile)
const spans = ["col-span-2 row-span-2", "", "", "", ""];

function Tile({ item, featured }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const Icon = icons[item.icon] || Sparkles;
  const showImage = item.src && !failed;

  return (
    <figure className="group relative h-full w-full overflow-hidden rounded-3xl border border-white/10 bg-[#0A0F1C] transition duration-300 hover:border-electric/50 hover:shadow-glow">
      {showImage ? (
        <img
          src={item.src}
          alt={item.alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      ) : (
        <div
          role="img"
          aria-label={item.alt}
          className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-electric/30 via-[#0A0F1C] to-cyan/25"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />
          <Icon
            className={`relative text-white/15 transition duration-500 group-hover:scale-110 group-hover:text-cyan/40 ${
              featured ? "h-24 w-24" : "h-14 w-14"
            }`}
            aria-hidden="true"
          />
          {import.meta.env.DEV && (
            <span className="absolute left-3 top-12 max-w-[85%] truncate rounded bg-black/50 px-2 py-0.5 font-mono text-[10px] text-white/50">
              add photo: public{item.src}
            </span>
          )}
        </div>
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#05070C]/90 via-[#05070C]/15 to-transparent"
      />

      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan backdrop-blur sm:text-[11px]">
        <Icon className="h-3 w-3" aria-hidden="true" />
        {item.tag}
      </span>

      <figcaption className="absolute inset-x-0 bottom-0 p-3.5 sm:p-5">
        <p
          className={`font-extrabold leading-snug text-white ${
            featured ? "text-lg sm:text-2xl" : "text-sm sm:text-base"
          }`}
        >
          {item.title}
        </p>
        <p
          className={`mt-1 text-white/70 ${
            featured
              ? "max-w-md text-sm"
              : "hidden text-xs leading-relaxed sm:line-clamp-2 sm:block"
          }`}
        >
          {item.caption}
        </p>
      </figcaption>
    </figure>
  );
}

export default function PhotoMosaic({ eyebrow, title, text, items = [] }) {
  const tiles = items.slice(0, 5);
  if (tiles.length === 0) return null;

  return (
    <div>
      <Reveal className="max-w-2xl">
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
            {eyebrow}
          </p>
        )}
        <h3 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
          {title}
        </h3>
        {text && (
          <p className="mt-3 text-sm leading-relaxed text-white/65 sm:text-base">
            {text}
          </p>
        )}
      </Reveal>

      <div className="mt-8 grid auto-rows-[9.5rem] grid-cols-2 gap-3 sm:auto-rows-[12rem] sm:gap-4 md:grid-cols-4">
        {tiles.map((item, i) => (
          <Reveal
            key={item.src || item.title}
            delay={i * 0.05}
            className={`h-full ${spans[i] || ""}`}
          >
            <Tile item={item} featured={i === 0} />
          </Reveal>
        ))}
      </div>
    </div>
  );
}

const rhythm = [
  [
    BookOpen,
    "Learn",
    "Guided sessions on the tools and practices behind your track.",
  ],
  [Hammer, "Build", "Work on real project tasks with a mentor close by."],
  [Eye, "Review", "Get clear feedback on your work and improve it."],
  [Award, "Showcase", "Present what you built and earn your certificate."],
];

export function ProgrammeRhythm() {
  return (
    <Reveal delay={0.05}>
      <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {rhythm.map(([RIcon, label, text], i) => (
          <li
            key={label}
            className="relative list-none overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition duration-300 hover:-translate-y-1 hover:border-electric/40"
          >
            <span
              aria-hidden="true"
              className="absolute right-4 top-3 text-5xl font-black leading-none text-white/[0.05]"
            >
              0{i + 1}
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-electric/30 to-cyan/20 text-cyan">
              <RIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-base font-bold text-white">{label}</p>
            <p className="mt-1 text-sm leading-relaxed text-white/60">{text}</p>
          </li>
        ))}
      </ol>
    </Reveal>
  );
}
