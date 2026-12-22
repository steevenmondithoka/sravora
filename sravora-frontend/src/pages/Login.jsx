import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Braces,
  CheckCircle2,
  Code2,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Lightbulb,
  Mail,
  MailCheck,
  Network,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  EntranceCurtain,
  NetworkCanvas,
  OtpBoxes,
  ShineButton,
  SuccessCelebration,
  TiltCard,
  TypingEmoji,
} from "../components/login/LoginFX.jsx";
import { BRAND_LOGO_SRC } from "../components/ui/BrandLoader.jsx";

/* ════════════════════════════════════════════════════════════
   STYLES (keyframes for floating elements, mesh gradient, particles)
   ════════════════════════════════════════════════════════════ */
const css = `
@keyframes sv-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
@keyframes sv-drift{0%{transform:translate(0,0) rotate(0deg)}100%{transform:translate(22px,-26px) rotate(28deg)}}
@keyframes sv-mesh{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
@keyframes sv-twinkle{0%,100%{opacity:.12}50%{opacity:.9}}
@keyframes sv-rise{0%{transform:translateY(0);opacity:0}20%{opacity:.8}100%{transform:translateY(-140px);opacity:0}}
@keyframes sv-dash{to{stroke-dashoffset:-40}}
.sv-float{animation:sv-float var(--d,6s) ease-in-out var(--delay,0s) infinite}
.sv-drift{animation:sv-drift var(--d,9s) ease-in-out var(--delay,0s) infinite alternate}
.sv-mesh{animation:sv-mesh 22s ease infinite}
.sv-twinkle{animation:sv-twinkle var(--d,3s) ease-in-out var(--delay,0s) infinite}
.sv-rise{animation:sv-rise var(--d,8s) linear var(--delay,0s) infinite}
@keyframes sv-shoot{0%{transform:rotate(30deg) translateX(0);opacity:0}4%{opacity:1}22%{transform:rotate(30deg) translateX(560px);opacity:0}100%{transform:rotate(30deg) translateX(560px);opacity:0}}
.sv-dash{animation:sv-dash 3s linear infinite}
.sv-shoot{position:absolute;width:110px;height:1.5px;background:linear-gradient(90deg,transparent,#fff);animation:sv-shoot var(--d,8s) ease-out var(--delay,0s) infinite;opacity:0}
@media (prefers-reduced-motion:reduce){.sv-float,.sv-drift,.sv-mesh,.sv-twinkle,.sv-rise,.sv-dash,.sv-shoot{animation:none!important}}
`;

const MESSAGES = [
  "Learn. Build. Innovate.",
  "Turn Ideas Into Technology.",
  "Your Journey Starts Here.",
  "Explore Your Potential.",
];

const HEADLINE = ["Building", "Tomorrow,", "Today."];

const CARDS = [
  { label: "Innovation", icon: Lightbulb, pos: "left-[3%] top-[2%]", delay: 0 },
  { label: "Technology", icon: Cpu, pos: "left-[38%] -top-[2%]", delay: 1.2 },
  { label: "Development", icon: Code2, pos: "right-[3%] top-[6%]", delay: 0.6 },
  { label: "Learning", icon: BookOpen, pos: "left-[1%] top-[34%]", delay: 1.8 },
  {
    label: "Career Growth",
    icon: TrendingUp,
    pos: "right-[1%] top-[36%]",
    delay: 2.4,
  },
];

const PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  top: `${40 + ((i * 53) % 55)}%`,
  size: i % 4 === 0 ? 4 : 2.5,
  d: 7 + (i % 5) * 1.6,
  delay: (i % 9) * 0.9,
}));

const CODE_SNIPPET =
  "const future = await build({\n  learn: true,\n  innovate: true,\n});";

function useTypewriter(text, reduce) {
  const [out, setOut] = useState(reduce ? text : "");
  useEffect(() => {
    if (reduce) {
      setOut(text);
      return undefined;
    }
    let i = 0;
    let timer;
    const tick = () => {
      i += 1;
      setOut(text.slice(0, i));
      if (i >= text.length) {
        timer = setTimeout(() => {
          i = 0;
          setOut("");
          timer = setTimeout(tick, 500);
        }, 2600);
      } else {
        timer = setTimeout(tick, 50);
      }
    };
    timer = setTimeout(tick, 700);
    return () => clearTimeout(timer);
  }, [text, reduce]);
  return out;
}

/* ════════════════════════════════════════════════════════════
   OFFICIAL LOGO
   Put your logo in  public/  and set the file name below
   (e.g. "/logo.png", "/logo.svg", "/sravora-logo.webp").
   If the file can't be loaded, a monogram is shown instead
   so the page never breaks.
   ════════════════════════════════════════════════════════════ */
const LOGO_SRC = BRAND_LOGO_SRC; // change the file name in components/ui/BrandLoader.jsx

function BrandMark({ className = "" }) {
  const [failed, setFailed] = useState(false);
  return (
    <Link
      to="/"
      aria-label="SRAVORA Technologies home"
      className={`inline-flex items-center ${className}`}
    >
      {failed ? (
        <span className="inline-flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-electric to-cyan text-lg font-black text-white shadow-lg shadow-electric/40">
            S
          </span>
          <span className="leading-tight">
            <span className="block text-base font-extrabold tracking-wide text-white">
              SRAVORA
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-white/60">
              Technologies
            </span>
          </span>
        </span>
      ) : (
        <span className="inline-flex items-center rounded-xl bg-black px-2.5 py-1.5 shadow-lg shadow-black/30">
          <img
            src={LOGO_SRC}
            alt="SRAVORA Technologies"
            onError={() => setFailed(true)}
            className="h-8 w-auto max-w-[9.5rem] object-contain sm:h-9"
          />
        </span>
      )}
    </Link>
  );
}

/* ════════════════════════════════════════════════════════════
   ANIMATED CHARACTERS (lightweight SVG + SMIL — no heavy assets)
   ════════════════════════════════════════════════════════════ */
const An = ({ reduce, ...p }) => (reduce ? null : <animate {...p} />);
const At = ({ reduce, ...p }) => (reduce ? null : <animateTransform {...p} />);

function Head({ cx, cy, skin, hair, style = "short", phones, reduce }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <At
        reduce={reduce}
        attributeName="transform"
        type="translate"
        additive="sum"
        values="0 0;0 -1.5;0 0"
        dur="3.2s"
        repeatCount="indefinite"
      />
      <circle cx="-9" cy="2" r="3.2" fill={skin} />
      <circle r="15" fill={skin} />
      {style === "long" && (
        <path d="M-16 -4 Q-21 16 -12 26 L-7 4 Z" fill={hair} />
      )}
      {style === "bun" && <circle cx="-9" cy="-19" r="7.5" fill={hair} />}
      <path
        d="M-16 -1 Q-18 -21 0 -21 Q18 -21 16 -4 Q9 -13 -2 -13 Q-10 -13 -16 -1Z"
        fill={hair}
      />
      <ellipse cx="4" cy="-1" rx="1.8" ry="2.5" fill="#1F2937">
        <An
          reduce={reduce}
          attributeName="ry"
          values="2.5;2.5;0.3;2.5"
          keyTimes="0;0.92;0.96;1"
          dur="4.5s"
          repeatCount="indefinite"
        />
      </ellipse>
      <ellipse cx="11" cy="-1" rx="1.8" ry="2.5" fill="#1F2937">
        <An
          reduce={reduce}
          attributeName="ry"
          values="2.5;2.5;0.3;2.5"
          keyTimes="0;0.92;0.96;1"
          dur="4.5s"
          repeatCount="indefinite"
        />
      </ellipse>
      <path
        d="M5 7 Q9 11 13 7"
        stroke="#7C2D12"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="13" cy="5" r="2.6" fill="#F472B6" opacity="0.3" />
      {phones && (
        <g>
          <path
            d="M-15 -2 A15 17 0 0 1 15 -2"
            stroke="#1E293B"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
          <rect x="-19" y="-4" width="8" height="14" rx="4" fill="#00AFC4" />
        </g>
      )}
    </g>
  );
}

function Seated({
  x,
  y,
  flip,
  skin,
  hair,
  hairStyle,
  top,
  pants,
  phones,
  reduce,
  delay = 0,
}) {
  const arm = (d1, d2, off) => (
    <path
      d={d1}
      stroke={top}
      strokeWidth="8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <An
        reduce={reduce}
        attributeName="d"
        values={`${d1};${d2};${d1}`}
        dur="0.5s"
        begin={`${delay + off}s`}
        repeatCount="indefinite"
      />
    </path>
  );
  return (
    <g transform={`translate(${x} ${y})${flip ? " scale(-1 1)" : ""}`}>
      {/* chair */}
      <rect x="-26" y="-50" width="6" height="56" rx="3" fill="#475569" />
      <rect x="-24" y="4" width="42" height="7" rx="3.5" fill="#64748B" />
      <rect x="-3" y="11" width="5" height="24" fill="#334155" />
      <path
        d="M-18 37 H16"
        stroke="#334155"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* legs */}
      <rect x="-4" y="-8" width="48" height="14" rx="7" fill={pants} />
      <rect x="34" y="-4" width="13" height="48" rx="6.5" fill={pants} />
      <rect x="34" y="40" width="22" height="8" rx="4" fill="#0F172A" />
      {/* torso */}
      <rect x="-14" y="-56" width="29" height="62" rx="12" fill={top} />
      <rect
        x="-14"
        y="-56"
        width="12"
        height="62"
        rx="6"
        fill="#fff"
        opacity="0.1"
      />
      <Head
        cx={3}
        cy={-74}
        skin={skin}
        hair={hair}
        style={hairStyle}
        phones={phones}
        reduce={reduce}
      />
      {/* typing arms */}
      {arm("M4 -46 L24 -26 L52 -27", "M4 -46 L24 -26 L52 -23", 0)}
      {arm("M6 -44 L28 -24 L58 -26", "M6 -44 L28 -24 L58 -29", 0.25)}
      <circle cx="53" cy="-26" r="4.6" fill={skin}>
        <An
          reduce={reduce}
          attributeName="cy"
          values="-27;-23;-27"
          dur="0.5s"
          begin={`${delay}s`}
          repeatCount="indefinite"
        />
      </circle>
    </g>
  );
}

function Desk({ x, y, w }) {
  return (
    <g>
      <rect
        x={x + 10}
        y={y + 8}
        width="7"
        height={340 - y - 8}
        fill="#2B3A6B"
      />
      <rect
        x={x + w - 17}
        y={y + 8}
        width="7"
        height={340 - y - 8}
        fill="#2B3A6B"
      />
      <rect x={x} y={y} width={w} height="9" rx="4" fill="url(#sv-wood)" />
    </g>
  );
}

function Monitor({ x, y, w, h, accent, reduce, kind }) {
  return (
    <g>
      <rect x={x + w / 2 - 4} y={y + h} width="8" height="16" fill="#475569" />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="6"
        fill="#0B1226"
        stroke={accent}
        strokeWidth="2"
      />
      <rect
        x={x + 3}
        y={y + 3}
        width={w - 6}
        height={h - 6}
        rx="4"
        fill="url(#sv-screen)"
      />
      {kind === "code" ? (
        [0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={x + 10 + (i % 2) * 8}
            y={y + 10 + i * 9}
            width="20"
            height="4"
            rx="2"
            fill={i % 2 ? "#00AFC4" : "#8FA2FF"}
          >
            <An
              reduce={reduce}
              attributeName="width"
              values="14;42;26;14"
              dur="3.2s"
              begin={`${i * 0.5}s`}
              repeatCount="indefinite"
            />
          </rect>
        ))
      ) : (
        <g>
          <circle
            cx={x + w / 2}
            cy={y + h / 2 - 3}
            r="9"
            fill="none"
            stroke="#00AFC4"
            strokeWidth="2"
          />
          <path
            d={`M${x + w / 2 - 3} ${y + h / 2 - 8} L${x + w / 2 + 6} ${y + h / 2 - 3} L${x + w / 2 - 3} ${y + h / 2 + 2} Z`}
            fill="#00AFC4"
          />
          <rect
            x={x + 10}
            y={y + h - 14}
            width={w - 20}
            height="4"
            rx="2"
            fill="#ffffff"
            opacity="0.2"
          />
          <rect
            x={x + 10}
            y={y + h - 14}
            width="10"
            height="4"
            rx="2"
            fill="#00AFC4"
          >
            <An
              reduce={reduce}
              attributeName="width"
              values={`6;${w - 20};6`}
              dur="6s"
              repeatCount="indefinite"
            />
          </rect>
        </g>
      )}
    </g>
  );
}

function Presenter({ x, y, reduce }) {
  const skin = "#8D5524";
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="2" rx="26" ry="5" fill="#000" opacity="0.28" />
      <rect
        x="-10"
        y="-64"
        width="9"
        height="62"
        rx="4.5"
        fill="url(#sv-pants)"
      />
      <rect
        x="1"
        y="-64"
        width="9"
        height="62"
        rx="4.5"
        fill="url(#sv-pants)"
      />
      <rect x="-12" y="-6" width="15" height="7" rx="3.5" fill="#0F172A" />
      <rect x="-1" y="-6" width="15" height="7" rx="3.5" fill="#0F172A" />
      <rect
        x="-16"
        y="-124"
        width="32"
        height="68"
        rx="13"
        fill="url(#sv-pink)"
      />
      <path d="M-5 -124 L0 -102 L5 -124 Z" fill="#fff" />
      {/* arm holding documents */}
      <path
        d="M-13 -114 Q-25 -92 -10 -82"
        stroke="#E0509B"
        strokeWidth="8"
        strokeLinecap="round"
        fill="none"
      />
      <g transform="rotate(-8 -8 -86)">
        <rect x="-22" y="-100" width="24" height="30" rx="2.5" fill="#F8FAFC" />
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x="-18"
            y={-94 + i * 6}
            width={i === 0 ? 10 : 16}
            height="2.5"
            rx="1.2"
            fill={i === 0 ? "#526BFF" : "#CBD5E1"}
          />
        ))}
      </g>
      <circle cx="-9" cy="-82" r="4.6" fill={skin} />
      {/* gesturing arm */}
      <g>
        <At
          reduce={reduce}
          attributeName="transform"
          type="rotate"
          values="-6 15 -112;24 15 -112;-6 15 -112"
          dur="3.4s"
          repeatCount="indefinite"
        />
        <path
          d="M15 -114 L36 -92"
          stroke="#E0509B"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <circle cx="38" cy="-90" r="4.6" fill={skin} />
      </g>
      <Head
        cx={1}
        cy={-142}
        skin={skin}
        hair="#1B1B1B"
        style="bun"
        reduce={reduce}
      />
    </g>
  );
}

function Walker({
  y,
  scale,
  dur,
  delay,
  flip,
  skin,
  hair,
  hairStyle,
  top,
  topSolid,
  pants,
  item,
  reduce,
}) {
  const from = flip ? 700 : -80;
  const to = flip ? -80 : 700;
  const swing = (a, oy) => (
    <At
      reduce={reduce}
      attributeName="transform"
      type="rotate"
      values={`${a} 0 ${oy};${-a} 0 ${oy};${a} 0 ${oy}`}
      dur="1.05s"
      repeatCount="indefinite"
    />
  );
  return (
    <g transform={`translate(${reduce ? (flip ? 480 : 120) : from} ${y})`}>
      <At
        reduce={reduce}
        attributeName="transform"
        type="translate"
        values={`${from} ${y};${to} ${y}`}
        dur={`${dur}s`}
        begin={`${delay}s`}
        repeatCount="indefinite"
      />
      <ellipse cx="0" cy="2" rx="24" ry="4.5" fill="#000" opacity="0.3" />
      <g transform={`scale(${flip ? -scale : scale} ${scale})`}>
        <g>
          <At
            reduce={reduce}
            attributeName="transform"
            type="translate"
            values="0 0;0 -3;0 0"
            dur="0.52s"
            repeatCount="indefinite"
          />
          <g>
            {swing(26, -112)}
            <rect
              x="-4"
              y="-114"
              width="8"
              height="34"
              rx="4"
              fill={topSolid}
              opacity="0.85"
            />
          </g>
          <g>
            {swing(-28, -64)}
            <rect
              x="-4.5"
              y="-64"
              width="9"
              height="64"
              rx="4.5"
              fill={pants}
              opacity="0.85"
            />
            <rect
              x="-4.5"
              y="-6"
              width="15"
              height="7"
              rx="3.5"
              fill="#0F172A"
            />
          </g>
          <rect x="-16" y="-124" width="32" height="66" rx="13" fill={top} />
          <g>
            {swing(28, -64)}
            <rect
              x="-4.5"
              y="-64"
              width="9"
              height="64"
              rx="4.5"
              fill={pants}
            />
            <rect
              x="-4.5"
              y="-6"
              width="15"
              height="7"
              rx="3.5"
              fill="#0F172A"
            />
          </g>
          <Head
            cx={1}
            cy={-142}
            skin={skin}
            hair={hair}
            style={hairStyle}
            reduce={reduce}
          />
          {/* held item */}
          <path
            d="M13 -114 L26 -92 L40 -90"
            stroke={topSolid}
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {item === "laptop" ? (
            <g>
              <rect
                x="30"
                y="-98"
                width="30"
                height="5"
                rx="2"
                fill="#CBD5E1"
              />
              <rect
                x="30"
                y="-103"
                width="30"
                height="5"
                rx="2"
                fill="#94A3B8"
              />
            </g>
          ) : (
            <g>
              <rect
                x="32"
                y="-108"
                width="20"
                height="26"
                rx="2"
                fill="#F8FAFC"
              />
              <rect
                x="36"
                y="-102"
                width="12"
                height="2.5"
                rx="1"
                fill="#526BFF"
              />
              <rect
                x="36"
                y="-96"
                width="12"
                height="2.5"
                rx="1"
                fill="#CBD5E1"
              />
            </g>
          )}
          <circle cx="41" cy="-90" r="4.6" fill={skin} />
        </g>
      </g>
    </g>
  );
}

function CharacterScene({ reduce }) {
  return (
    <svg
      viewBox="0 0 640 380"
      preserveAspectRatio="xMidYMax meet"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        {[
          ["sv-pink", "#F472B6", "#DB2777"],
          ["sv-blue", "#7C8CFF", "#3B4FD8"],
          ["sv-teal", "#2DD4BF", "#0E9AA7"],
          ["sv-amber", "#FBBF24", "#D97706"],
          ["sv-pants", "#3B4A6B", "#1E293B"],
          ["sv-wood", "#5B6FB8", "#3B4A8C"],
          ["sv-screen", "#13224F", "#0B1226"],
        ].map(([id, a, b]) => (
          <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
        <radialGradient id="sv-floor" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#526BFF" stopOpacity="0.35" />
          <stop offset="1" stopColor="#526BFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* network constellation */}
      <g stroke="#7DD3FC" strokeOpacity="0.35" strokeWidth="1" fill="none">
        <polyline
          className="sv-dash"
          strokeDasharray="4 6"
          points="60,60 150,28 250,70 330,22 430,64 540,30 610,76"
        />
        <polyline
          className="sv-dash"
          strokeDasharray="4 6"
          points="150,28 190,110 250,70"
        />
        <polyline
          className="sv-dash"
          strokeDasharray="4 6"
          points="430,64 470,120 540,30"
        />
      </g>
      {[
        [60, 60],
        [150, 28],
        [250, 70],
        [330, 22],
        [430, 64],
        [540, 30],
        [610, 76],
        [190, 110],
        [470, 120],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3" fill="#00AFC4">
          <An
            reduce={reduce}
            attributeName="r"
            values="2.5;4.5;2.5"
            dur={`${3 + (i % 3)}s`}
            begin={`${i * 0.4}s`}
            repeatCount="indefinite"
          />
        </circle>
      ))}

      {/* floor glow + holographic board */}
      <ellipse cx="320" cy="344" rx="300" ry="26" fill="url(#sv-floor)" />
      <rect y="338" width="640" height="2" fill="#526BFF" opacity="0.35" />
      <g>
        <rect
          x="270"
          y="78"
          width="130"
          height="86"
          rx="10"
          fill="#0B1226"
          fillOpacity="0.7"
          stroke="#8FA2FF"
          strokeOpacity="0.6"
        />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect
            key={i}
            x={286 + i * 22}
            y={150 - 20}
            width="12"
            height="20"
            rx="3"
            fill={i % 2 ? "#00AFC4" : "#526BFF"}
          >
            <An
              reduce={reduce}
              attributeName="height"
              values={`${16 + i * 6};${50 - i * 4};${16 + i * 6}`}
              dur="3.6s"
              begin={`${i * 0.3}s`}
              repeatCount="indefinite"
            />
            <An
              reduce={reduce}
              attributeName="y"
              values={`${150 - (16 + i * 6)};${150 - (50 - i * 4)};${150 - (16 + i * 6)}`}
              dur="3.6s"
              begin={`${i * 0.3}s`}
              repeatCount="indefinite"
            />
          </rect>
        ))}
        <path
          d="M284 112 Q320 88 350 100 T392 90"
          stroke="#FFD27A"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
      </g>

      {/* developer desk */}
      <Desk x={122} y={274} w={146} />
      <Monitor
        x={188}
        y={210}
        w={72}
        h={52}
        accent="#526BFF"
        kind="code"
        reduce={reduce}
      />
      <rect x="138" y="268" width="46" height="6" rx="3" fill="#94A3B8" />
      <rect x="236" y="262" width="12" height="12" rx="3" fill="#F8FAFC" />
      <Seated
        x={96}
        y={292}
        skin="#F2C9A0"
        hair="#3B2A1A"
        hairStyle="short"
        top="url(#sv-blue)"
        pants="url(#sv-pants)"
        reduce={reduce}
      />

      {/* student desk (mirrored) */}
      <Desk x={372} y={274} w={146} />
      <Monitor
        x={378}
        y={210}
        w={72}
        h={52}
        accent="#00AFC4"
        kind="learn"
        reduce={reduce}
      />
      <rect x="456" y="268" width="46" height="6" rx="3" fill="#94A3B8" />
      <rect x="400" y="256" width="30" height="5" rx="1.5" fill="#F59E0B" />
      <rect x="403" y="251" width="26" height="5" rx="1.5" fill="#EC4899" />
      <Seated
        x={546}
        y={292}
        flip
        skin="#C68642"
        hair="#111827"
        hairStyle="long"
        top="url(#sv-teal)"
        pants="url(#sv-pants)"
        phones
        delay={0.2}
        reduce={reduce}
      />

      {/* business professional presenting */}
      <Presenter x={334} y={340} reduce={reduce} />

      {/* people walking with laptops / documents */}
      <Walker
        y={362}
        scale={0.82}
        dur={22}
        delay={0}
        skin="#F2C9A0"
        hair="#7C4A1E"
        hairStyle="short"
        top="url(#sv-amber)"
        topSolid="#E8A317"
        pants="url(#sv-pants)"
        item="laptop"
        reduce={reduce}
      />
      <Walker
        y={358}
        scale={0.74}
        dur={28}
        delay={6}
        flip
        skin="#E8B98F"
        hair="#1B1B1B"
        hairStyle="long"
        top="url(#sv-blue)"
        topSolid="#4A5FE6"
        pants="url(#sv-pants)"
        item="docs"
        reduce={reduce}
      />
    </svg>
  );
}

/* ════════════════════════════════════════════════════════════
   HERO PANEL (left on desktop, compact banner on mobile)
   ════════════════════════════════════════════════════════════ */
function HeroPanel({ reduce }) {
  const [msg, setMsg] = useState(0);
  const typed = useTypewriter(CODE_SNIPPET, reduce);

  useEffect(() => {
    if (reduce) return undefined;
    const t = setInterval(() => setMsg((m) => (m + 1) % MESSAGES.length), 3200);
    return () => clearInterval(t);
  }, [reduce]);

  const mx = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 55, damping: 18 });
  const bgX = useTransform(smx, [-1, 1], [-14, 14]);
  const sceneX = useTransform(smx, [-1, 1], [-8, 8]);
  const cardsX = useTransform(smx, [-1, 1], [14, -14]);

  const onMove = (e) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
  };

  return (
    <div
      onMouseMove={onMove}
      onMouseLeave={() => mx.set(0)}
      className="sv-mesh relative h-[27dvh] max-h-60 min-h-[168px] shrink-0 overflow-hidden lg:flex lg:h-[100dvh] lg:max-h-none lg:w-[55%] lg:flex-col"
      style={{
        backgroundImage:
          "linear-gradient(135deg,#060A1E,#0F1B52,#0A3A5C,#17135A,#060A1E)",
        backgroundSize: "300% 300%",
      }}
    >
      {/* soft glows + grid */}
      <motion.div
        style={{ x: bgX }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <div className="absolute -left-20 top-0 h-80 w-80 rounded-full bg-electric/35 blur-[110px]" />
        <div className="absolute -right-10 bottom-10 h-72 w-72 rounded-full bg-cyan/25 blur-[110px]" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        {/* floating geometric shapes */}
        <span
          className="sv-drift absolute left-[8%] top-[22%] h-10 w-10 rotate-12 rounded-xl border border-white/20"
          style={{ "--d": "10s" }}
        />
        <span
          className="sv-drift absolute right-[10%] top-[16%] h-7 w-7 rounded-full border border-cyan/40"
          style={{ "--d": "12s", "--delay": "-3s" }}
        />
        <span
          className="sv-drift absolute bottom-[34%] right-[6%] h-12 w-12 rotate-45 rounded-lg border border-electric/40"
          style={{ "--d": "14s", "--delay": "-6s" }}
        />
        {/* floating tech icons */}
        <Braces
          className="sv-float absolute left-[46%] top-[14%] h-6 w-6 text-cyan/60"
          style={{ "--d": "7s" }}
        />
        <Cpu
          className="sv-float absolute right-[22%] top-[44%] hidden h-6 w-6 text-electric/70 lg:block"
          style={{ "--d": "8s", "--delay": "-2s" }}
        />
        <Network
          className="sv-float absolute left-[12%] top-[48%] hidden h-6 w-6 text-cyan/50 lg:block"
          style={{ "--d": "9s", "--delay": "-4s" }}
        />
        <Sparkles className="sv-twinkle absolute right-[34%] top-[8%] h-5 w-5 text-amber-200/80" />
        {/* shooting stars */}
        {[
          ["6%", "8%", "8s", "0s"],
          ["30%", "4%", "11s", "3s"],
          ["12%", "26%", "9s", "6s"],
          ["48%", "10%", "13s", "9s"],
        ].map(([l, t, d, dl], i) => (
          <span
            key={i}
            className="sv-shoot"
            style={{ left: l, top: t, "--d": d, "--delay": dl }}
          />
        ))}
        {/* particles */}
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className="sv-rise absolute rounded-full bg-white/70"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              "--d": `${p.d}s`,
              "--delay": `${p.delay}s`,
            }}
          />
        ))}
      </motion.div>

      {/* brand + copy */}
      <div className="relative z-10 flex items-start justify-between p-4 sm:p-5 lg:block lg:shrink-0 lg:px-10 lg:pb-0 lg:pt-8 xl:px-12 xl:pt-10">
        <BrandMark />
        <div className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md lg:hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={msg}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
              className="block"
            >
              {MESSAGES[msg]}
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="hidden lg:block">
          <h2 className="mt-6 max-w-xl text-4xl font-extrabold leading-[1.08] tracking-tight text-white xl:mt-10 xl:text-5xl 2xl:text-6xl">
            {HEADLINE.map((w, i) => (
              <motion.span
                key={w}
                initial={
                  reduce ? false : { opacity: 0, y: 28, filter: "blur(10px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{
                  duration: 0.7,
                  delay: 0.5 + i * 0.18,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`mr-3 inline-block ${i === 2 ? "bg-gradient-to-r from-cyan to-electric bg-clip-text text-transparent" : ""}`}
              >
                {w}
              </motion.span>
            ))}
          </h2>
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1.2 }}
            className="mt-4 max-w-lg text-sm leading-relaxed text-white/70 xl:text-base"
          >
            Empowering students, professionals and businesses through
            technology, innovation and continuous learning.
          </motion.p>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1.4 }}
            className="mt-5 inline-flex h-10 [@media(max-height:700px)]:!hidden items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-sm font-semibold text-white backdrop-blur-md"
          >
            <span className="h-2 w-2 rounded-full bg-cyan shadow-[0_0_10px_#00AFC4]" />
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={msg}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35 }}
              >
                {MESSAGES[msg]}
              </motion.span>
            </AnimatePresence>
          </motion.div>
        </div>
      </div>

      {/* animated code snippet card */}
      <motion.div
        style={{ x: cardsX }}
        className="absolute right-10 top-12 z-10 hidden xl:block"
      >
        <div
          className="sv-float rounded-2xl border border-white/15 bg-[#05070C]/60 p-3 shadow-2xl shadow-black/40 backdrop-blur-md"
          style={{ "--d": "7s" }}
        >
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-red-400" />
            <span className="h-2 w-2 rounded-full bg-amber-300" />
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
          </div>
          <pre className="mt-2 min-h-[4.5rem] whitespace-pre font-mono text-[11px] leading-[1.35rem] text-cyan">
            {typed}
            <span className="ml-0.5 inline-block h-3 w-1.5 translate-y-0.5 animate-pulse bg-cyan" />
          </pre>
        </div>
      </motion.div>

      {/* characters + floating cards */}
      <motion.div
        style={{ x: sceneX }}
        className="absolute inset-x-0 bottom-0 h-[74%] lg:relative lg:z-0 lg:h-auto lg:min-h-0 lg:flex-1"
      >
        <div className="absolute inset-0">
          <CharacterScene reduce={reduce} />
        </div>

        <motion.div
          style={{ x: cardsX }}
          className="pointer-events-none absolute inset-0 z-10 hidden lg:block [@media(max-height:720px)]:!hidden"
        >
          <div className="relative mx-auto h-full w-full max-w-[720px]">
            {CARDS.map(({ label, icon: Icon, pos, delay }) => (
              <div
                key={label}
                className={`sv-float absolute ${pos} flex items-center gap-2 rounded-2xl border border-white/20 bg-white/[0.09] px-3.5 py-2 text-xs font-semibold text-white shadow-xl shadow-black/30 backdrop-blur-md`}
                style={{ "--d": `${6 + delay}s`, "--delay": `${-delay}s` }}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-electric/60 to-cyan/60">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   FLOATING-LABEL INPUT
   ════════════════════════════════════════════════════════════ */
function FloatField({ id, label, icon: Icon, error, right, ...props }) {
  return (
    <div>
      <div
        className={`rounded-xl p-px transition-all duration-300 ${
          error
            ? "bg-red-500/70"
            : "bg-white/15 focus-within:bg-gradient-to-r focus-within:from-electric focus-within:to-cyan focus-within:shadow-[0_0_0_4px_rgba(82,107,255,0.15)]"
        }`}
      >
        <div className="group relative rounded-[11px] bg-[#070B16]">
          <Icon
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40 transition-colors duration-300 group-focus-within:text-cyan"
            aria-hidden="true"
          />
          <input
            id={id}
            placeholder=" "
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-err` : undefined}
            className="peer h-[3.4rem] w-full rounded-[11px] bg-transparent pb-1.5 pl-10 pr-[4.75rem] pt-5 text-base text-white outline-none sm:text-sm"
            {...props}
          />
          <label
            htmlFor={id}
            className="pointer-events-none absolute left-10 top-1/2 -translate-y-1/2 text-sm text-white/45 transition-all duration-200 peer-focus:top-3 peer-focus:text-[10px] peer-focus:font-semibold peer-focus:uppercase peer-focus:tracking-wider peer-focus:text-cyan peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:font-semibold peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-wider"
          >
            {label}
          </label>
          {right}
        </div>
      </div>
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            id={`${id}-err`}
            role="alert"
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden pt-1.5 text-xs text-red-400"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   PAGE — authentication logic is unchanged
   ════════════════════════════════════════════════════════════ */
export default function Login() {
  useSeo("Portal Login", "Sign in to your SRAVORA Technologies account.");
  const { user, loading, login, verifyLoginOtp, resendLoginOtp } = useAuth();
  const navigate = useNavigate();
  const reduce = !!useReducedMotion();

  const [step, setStep] = useState("credentials"); // "credentials" | "otp"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const [otpEmail, setOtpEmail] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [otp, setOtp] = useState("");
  const [rememberDevice, setRememberDevice] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // frontend-only UI state: typing emoji + post-login celebration
  const [pwTyping, setPwTyping] = useState(false);
  const pwTimer = useRef(null);
  const [celebrate, setCelebrate] = useState(null);
  const holdRedirect = useRef(false);
  const navTimer = useRef(null);
  const SUCCESS_MS = 2600;

  useEffect(
    () => () => {
      clearTimeout(pwTimer.current);
      clearTimeout(navTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  if (!loading && user && !holdRedirect.current && !celebrate) {
    return <Navigate to={user.dashboardRoute || "/"} replace />;
  }

  const bumpTyping = () => {
    setPwTyping(true);
    clearTimeout(pwTimer.current);
    pwTimer.current = setTimeout(() => setPwTyping(false), 1400);
  };

  const celebrateAndGo = (u) => {
    setCelebrate({
      name: u?.name || u?.fullName || u?.firstName || "",
      role: u?.role || "",
    });
    navTimer.current = setTimeout(
      () => navigate(u?.dashboardRoute || "/", { replace: true }),
      SUCCESS_MS,
    );
  };

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    const errs = {};
    if (!email.trim()) errs.email = "Please enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      errs.email = "Please enter a valid email address.";
    if (!password) errs.password = "Please enter your password.";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    holdRedirect.current = true;
    try {
      const result = await login(email.trim(), password);
      if (result.otpRequired) {
        holdRedirect.current = false;
        setOtpEmail(result.email);
        setChallengeToken(result.challengeToken);
        setOtp("");
        setResendCooldown(30);
        setInfo(`A 6-digit verification code was sent to ${result.email}.`);
        setStep("otp");
      } else {
        celebrateAndGo(result.user);
      }
    } catch (err) {
      holdRedirect.current = false;
      setError(err.userMessage || "Invalid credentials. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    const cleanedOtp = otp.replace(/\D/g, "").slice(0, 6);
    if (cleanedOtp.length !== 6) {
      setError("Please enter the 6-digit OTP sent to your email.");
      return;
    }

    setSubmitting(true);
    holdRedirect.current = true;
    try {
      const loggedInUser = await verifyLoginOtp(
        otpEmail,
        challengeToken,
        cleanedOtp,
        rememberDevice,
      );
      celebrateAndGo(loggedInUser);
    } catch (err) {
      holdRedirect.current = false;
      setError(err.userMessage || "Invalid or expired OTP. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setError("");
    setInfo("");
    setResending(true);
    try {
      await resendLoginOtp(otpEmail, challengeToken);
      setOtp("");
      setResendCooldown(30);
      setInfo(`A new 6-digit OTP has been sent to ${otpEmail}.`);
    } catch (err) {
      setError(
        err.userMessage || "Unable to resend OTP. Please sign in again.",
      );
    } finally {
      setResending(false);
    }
  };

  const handleBackToLogin = () => {
    setStep("credentials");
    setChallengeToken("");
    setOtp("");
    setError("");
    setInfo("");
  };

  const clearField = (field) => {
    if (fieldErrors[field])
      setFieldErrors((p) => ({ ...p, [field]: undefined }));
  };

  const errorBox = error && (
    <motion.p
      key={error}
      role="alert"
      initial={{ opacity: 0, y: -6 }}
      animate={{
        opacity: 1,
        y: 0,
        x: reduce ? 0 : [0, -6, 6, -4, 4, 0],
      }}
      transition={{ duration: 0.45 }}
      className="flex gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{error}</span>
    </motion.p>
  );

  return (
    <section className="flex min-h-[100dvh] flex-col bg-[#05070C] text-white lg:h-[100dvh] lg:flex-row lg:overflow-hidden">
      <style>{css}</style>
      <EntranceCurtain reduce={reduce} />
      <SuccessCelebration
        show={!!celebrate}
        name={celebrate?.name}
        role={celebrate?.role}
        duration={SUCCESS_MS}
        reduce={reduce}
      />

      <HeroPanel reduce={reduce} />

      {/* ───────── Login card ───────── */}
      <div className="relative z-10 -mt-6 flex flex-1 rounded-t-[2rem] bg-[#05070C] px-5 pb-6 pt-16 sm:px-8 lg:mt-0 lg:w-[45%] lg:overflow-y-auto lg:rounded-none lg:px-10 lg:py-6 xl:px-12">
        <NetworkCanvas reduce={reduce} />

        <motion.div
          initial={reduce ? false : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.9 }}
          className="absolute right-5 top-4 z-20 sm:right-8 lg:right-8 lg:top-6"
        >
          <Link
            to="/"
            className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white/80 backdrop-blur-md transition hover:border-cyan/50 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan"
          >
            <ArrowLeft
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-1"
              aria-hidden="true"
            />
            <span>Back to website</span>
          </Link>
        </motion.div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/4 h-72 w-72 rounded-full bg-electric/10 blur-[110px]"
        />

        <TiltCard reduce={reduce} className="p-5 sm:p-7 xl:p-9">
          <div
            aria-hidden="true"
            className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-electric/80 to-transparent"
          />

          <BrandMark className="hidden lg:inline-flex" />
          <h1 className="fx-shimmer text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:mt-5">
            {step === "otp" ? "Verify your identity" : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-white/60">
            {step === "otp"
              ? "Enter the 6-digit security code we sent to your email address."
              : "Sign in to your Student, Employee, Admin or Super Admin dashboard."}
          </p>

          <AnimatePresence mode="wait" initial={false}>
            {step === "credentials" ? (
              <motion.form
                key="credentials"
                initial={reduce ? false : { opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: -16 }}
                transition={{ duration: 0.25 }}
                onSubmit={handleCredentialsSubmit}
                noValidate
                className="mt-5 space-y-4"
              >
                <FloatField
                  id="login-email"
                  label="Email address"
                  icon={Mail}
                  type="email"
                  autoComplete="email"
                  value={email}
                  error={fieldErrors.email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearField("email");
                  }}
                />

                <div>
                  <FloatField
                    id="login-password"
                    label="Password"
                    icon={KeyRound}
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    error={fieldErrors.password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearField("password");
                      bumpTyping();
                    }}
                    onBlur={() => {
                      clearTimeout(pwTimer.current);
                      setPwTyping(false);
                    }}
                    right={
                      <>
                        <TypingEmoji show={pwTyping} peek={showPassword} />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-white/45 transition hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </>
                    }
                  />
                  <div className="mt-2 text-right">
                    <Link
                      to="/forgot-password"
                      className="text-xs font-semibold text-cyan transition hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                </div>

                {errorBox}

                <ShineButton loading={submitting} loadingText="Verifying…">
                  <span>Sign In</span>
                </ShineButton>
              </motion.form>
            ) : (
              <motion.form
                key="otp"
                initial={reduce ? false : { opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: 16 }}
                transition={{ duration: 0.25 }}
                onSubmit={handleOtpSubmit}
                noValidate
                className="mt-5 space-y-4"
              >
                {info && (
                  <p
                    role="status"
                    className="flex gap-2 rounded-xl border border-cyan/35 bg-cyan/10 p-3 text-xs text-cyan"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="min-w-0 break-all sm:break-words">
                      {info}
                    </span>
                  </p>
                )}

                <div>
                  <label
                    htmlFor="login-otp"
                    className="flex items-center gap-2 text-sm font-semibold text-white"
                  >
                    <MailCheck
                      className="h-4 w-4 text-cyan"
                      aria-hidden="true"
                    />
                    6-Digit Verification OTP
                  </label>
                  <div className="mt-3">
                    <OtpBoxes value={otp} onChange={setOtp} />
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-white/85">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(e) => setRememberDevice(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-electric"
                  />
                  <span>
                    <span className="font-semibold text-white">
                      Remember this device for 30 days
                    </span>
                    <span className="mt-0.5 block text-xs text-white/55">
                      You won&rsquo;t need an OTP on this device. Don&rsquo;t
                      use this on shared or public computers.
                    </span>
                  </span>
                </label>

                {errorBox}

                <ShineButton
                  loading={submitting}
                  disabled={otp.length !== 6}
                  loadingText="Verifying OTP…"
                >
                  <span>Verify &amp; Sign In</span>
                </ShineButton>

                <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={handleBackToLogin}
                    className="inline-flex items-center gap-1 py-2 font-semibold text-white/60 transition hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resendCooldown > 0 || resending}
                    className="inline-flex items-center gap-1.5 py-2 font-semibold text-cyan transition hover:underline disabled:cursor-not-allowed disabled:text-white/40 disabled:no-underline"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`}
                    />
                    <span>
                      {resendCooldown > 0
                        ? `Resend OTP in ${resendCooldown}s`
                        : resending
                          ? "Sending…"
                          : "Resend OTP"}
                    </span>
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <p className="mt-5 text-center text-[11px] text-white/35 [@media(max-height:680px)]:!hidden">
            Protected by secure sign-in and one-time verification.
          </p>
        </TiltCard>
      </div>
    </section>
  );
}
