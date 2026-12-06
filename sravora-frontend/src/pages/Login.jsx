import { useEffect, useState } from "react";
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
  Award,
  Bell,
  Briefcase,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  MailCheck,
  RefreshCw,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import { useAuth } from "../context/AuthContext.jsx";
import Button from "../components/ui/Button.jsx";

// 16px on mobile avoids Safari focus zoom, 14px on sm+
const inputClass =
  "mt-1.5 w-full rounded-xl border border-white/15 bg-[#05070C] px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-white/35 outline-none transition focus:border-electric focus:ring-2 focus:ring-electric/25";

/* ════════════════════════════════════════════════════════════
   "CAMPUS TO CAREER" — animated night-city scene
   Layers: starry sky + moon  →  far skyline  →  campus & office
   towers with glowing windows  →  silhouettes walking to study
   and work. Mouse parallax, floating glass cards, live code
   typing, progress ring and a Learn → Build → Ship → Hired
   journey tracker. Pure SVG + framer-motion, no assets needed.
   ════════════════════════════════════════════════════════════ */

const STARS = Array.from({ length: 40 }, (_, i) => ({
  x: (i * 83) % 600,
  y: ((i * 47) % 190) + 8,
  r: i % 5 === 0 ? 1.7 : 1.1,
  d: (i % 7) * 0.45,
}));

const STAGES = [
  { label: "Learn", icon: GraduationCap },
  { label: "Build", icon: Code2 },
  { label: "Ship", icon: Rocket },
  { label: "Hired", icon: Briefcase },
];

const NOTIFICATIONS = [
  "Mentor assigned to your track",
  "New project unlocked",
  "Certificate verified",
  "Interview invite received",
];

const CODE_SNIPPET =
  "const you = await learn();\nyou.build(project);\nyou.ship();";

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
          timer = setTimeout(tick, 450);
        }, 2400);
      } else {
        timer = setTimeout(tick, 55);
      }
    };
    timer = setTimeout(tick, 600);
    return () => clearTimeout(timer);
  }, [text, reduce]);
  return out;
}

function Windows({ x, y, w, h, cols, rows, seed, colors, reduce }) {
  const padX = 8;
  const padY = 14;
  const cw = (w - padX * 2) / cols;
  const rh = (h - padY * 2) / rows;
  const items = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const n = r * cols + c;
      if ((n * 7 + seed) % 4 === 0) continue;
      items.push(
        <rect
          key={n}
          x={x + padX + c * cw + 2}
          y={y + padY + r * rh + 2}
          width={cw - 4}
          height={rh - 6}
          rx="1.5"
          fill={colors[(n + seed) % colors.length]}
          opacity="0.75"
        >
          {!reduce && n % 5 === 0 && (
            <animate
              attributeName="opacity"
              values="0.75;0.15;0.75"
              dur={`${3 + (n % 4)}s`}
              begin={`${(n % 6) * 0.6}s`}
              repeatCount="indefinite"
            />
          )}
        </rect>,
      );
    }
  }
  return <g>{items}</g>;
}

function Silhouette({ y, scale, dur, delay, flip, bag, reduce }) {
  const from = flip ? 690 : -90;
  const to = flip ? -90 : 690;
  const body = {
    fill: "#060A16",
    stroke: "#00AFC4",
    strokeOpacity: 0.55,
    strokeWidth: 1,
  };
  const swing = (a, oy) =>
    !reduce && (
      <animateTransform
        attributeName="transform"
        type="rotate"
        values={`${a} 0 ${oy};${-a} 0 ${oy};${a} 0 ${oy}`}
        dur="1s"
        repeatCount="indefinite"
      />
    );

  return (
    <g transform={`translate(${reduce ? (flip ? 430 : 150) : from} ${y})`}>
      {!reduce && (
        <animateTransform
          attributeName="transform"
          type="translate"
          values={`${from} ${y};${to} ${y}`}
          dur={`${dur}s`}
          begin={`${delay}s`}
          repeatCount="indefinite"
        />
      )}
      <ellipse cx="0" cy="2" rx="16" ry="3" fill="#000" opacity="0.4" />
      <g transform={`scale(${flip ? -scale : scale} ${scale})`}>
        <g>
          {!reduce && (
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0;0 -2.5;0 0"
              dur="0.5s"
              repeatCount="indefinite"
            />
          )}
          <g>
            {swing(26, -78)}
            <rect x="-3.5" y="-80" width="7" height="30" rx="3.5" {...body} />
          </g>
          <g>
            {swing(-28, -44)}
            <rect x="-4.5" y="-44" width="9" height="42" rx="4" {...body} />
          </g>
          <rect
            x="-20"
            y="-76"
            width="10"
            height="28"
            rx="3"
            fill={bag}
            opacity="0.9"
          />
          <rect x="-12" y="-82" width="24" height="40" rx="9" {...body} />
          <g>
            {swing(28, -44)}
            <rect x="-4.5" y="-44" width="9" height="42" rx="4" {...body} />
          </g>
          <circle cx="0" cy="-96" r="12" {...body} />
          <g>
            {swing(-26, -78)}
            <rect x="-3.5" y="-80" width="7" height="30" rx="3.5" {...body} />
          </g>
        </g>
      </g>
    </g>
  );
}

function BackLayer({ reduce }) {
  return (
    <svg
      viewBox="0 0 600 450"
      preserveAspectRatio="xMidYMax slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="lg-moon" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFF4D6" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#FFE3A3" stopOpacity="0.35" />
          <stop offset="1" stopColor="#FFE3A3" stopOpacity="0" />
        </radialGradient>
      </defs>

      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity="0.8">
          {!reduce && (
            <animate
              attributeName="opacity"
              values="0.15;0.95;0.15"
              dur={`${2.5 + (i % 4)}s`}
              begin={`${s.d}s`}
              repeatCount="indefinite"
            />
          )}
        </circle>
      ))}

      {/* moon */}
      <circle cx="480" cy="84" r="70" fill="url(#lg-moon)" />
      <circle cx="480" cy="84" r="28" fill="#FFF4D6" />
      <circle cx="470" cy="78" r="5" fill="#EBD9A8" opacity="0.6" />
      <circle cx="488" cy="94" r="3.5" fill="#EBD9A8" opacity="0.6" />

      {/* shooting star */}
      {!reduce && (
        <line
          x1="0"
          y1="0"
          x2="36"
          y2="14"
          stroke="#fff"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0"
        >
          <animateTransform
            attributeName="transform"
            type="translate"
            values="80 30;300 118"
            dur="6s"
            begin="2s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0;1;0"
            dur="6s"
            begin="2s"
            repeatCount="indefinite"
          />
        </line>
      )}

      {/* far skyline */}
      <g fill="#0B1330" opacity="0.85">
        {[
          [0, 300, 40, 90],
          [40, 270, 30, 120],
          [70, 310, 44, 80],
          [250, 290, 34, 100],
          [284, 260, 28, 130],
          [312, 300, 40, 90],
          [360, 280, 30, 110],
          [520, 300, 36, 90],
          [556, 262, 44, 128],
        ].map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} />
        ))}
      </g>
    </svg>
  );
}

function FrontLayer({ reduce }) {
  const warm = ["#FFD27A", "#FFE3A3"];
  const cool = ["#00AFC4", "#526BFF", "#FFD27A", "#7DD3FC"];

  return (
    <svg
      viewBox="0 0 600 450"
      preserveAspectRatio="xMidYMax slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lg-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#101B3C" />
          <stop offset="1" stopColor="#050812" />
        </linearGradient>
        <radialGradient id="lg-lamp" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFD27A" stopOpacity="0.6" />
          <stop offset="1" stopColor="#FFD27A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ── Campus (study) ── */}
      <rect x="22" y="372" width="206" height="8" fill="#16224A" />
      <rect x="30" y="290" width="190" height="84" fill="#101A3A" />
      <polygon points="24,290 125,252 226,290" fill="#16224A" />
      <rect x="108" y="206" width="34" height="48" fill="#16224A" />
      <path d="M104 206 Q125 172 146 206 Z" fill="#1B2A5C" />
      <line
        x1="125"
        y1="172"
        x2="125"
        y2="156"
        stroke="#9CA3AF"
        strokeWidth="1.5"
      />
      <path d="M125 156 l14 4 l-14 4 z" fill="#00AFC4">
        {!reduce && (
          <animate
            attributeName="d"
            values="M125 156 l14 4 l-14 4 z;M125 156 l16 2 l-16 6 z;M125 156 l14 4 l-14 4 z"
            dur="2s"
            repeatCount="indefinite"
          />
        )}
      </path>
      <circle
        cx="125"
        cy="228"
        r="9"
        fill="#05070C"
        stroke="#00AFC4"
        strokeWidth="1.5"
      />
      <line
        x1="125"
        y1="228"
        x2="125"
        y2="221"
        stroke="#fff"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        {!reduce && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 125 228"
            to="360 125 228"
            dur="10s"
            repeatCount="indefinite"
          />
        )}
      </line>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <rect x={44 + i * 28} y="298" width="8" height="76" fill="#1B2A5C" />
          {i < 5 && (
            <rect
              x={56 + i * 28}
              y="312"
              width="16"
              height="30"
              rx="2"
              fill={warm[i % 2]}
              opacity="0.8"
            >
              {!reduce && (
                <animate
                  attributeName="opacity"
                  values="0.85;0.35;0.85"
                  dur={`${4 + (i % 3)}s`}
                  begin={`${i * 0.7}s`}
                  repeatCount="indefinite"
                />
              )}
            </rect>
          )}
        </g>
      ))}
      {/* library annex */}
      <rect x="234" y="322" width="72" height="58" fill="#0E1730" />
      <Windows
        x={234}
        y={322}
        w={72}
        h={58}
        cols={3}
        rows={3}
        seed={2}
        colors={warm}
        reduce={reduce}
      />

      {/* ── Office towers (work) ── */}
      <rect x="326" y="176" width="72" height="204" fill="#0E1730" />
      <Windows
        x={326}
        y={176}
        w={72}
        h={204}
        cols={4}
        rows={10}
        seed={1}
        colors={cool}
        reduce={reduce}
      />
      <rect x="406" y="120" width="82" height="260" fill="#12204A" />
      <Windows
        x={406}
        y={120}
        w={82}
        h={260}
        cols={4}
        rows={13}
        seed={3}
        colors={cool}
        reduce={reduce}
      />
      <line
        x1="447"
        y1="120"
        x2="447"
        y2="92"
        stroke="#9CA3AF"
        strokeWidth="2"
      />
      <circle cx="447" cy="90" r="3.5" fill="#F87171">
        {!reduce && (
          <animate
            attributeName="opacity"
            values="1;0.1;1"
            dur="1.6s"
            repeatCount="indefinite"
          />
        )}
      </circle>
      <rect x="496" y="212" width="74" height="168" fill="#0E1730" />
      <Windows
        x={496}
        y={212}
        w={74}
        h={168}
        cols={4}
        rows={8}
        seed={5}
        colors={cool}
        reduce={reduce}
      />
      {/* rooftop sign */}
      <rect
        x="500"
        y="196"
        width="66"
        height="14"
        rx="3"
        fill="#05070C"
        stroke="#526BFF"
      />
      <text
        x="533"
        y="206.5"
        textAnchor="middle"
        fontSize="8"
        fontWeight="800"
        letterSpacing="2"
        fill="#00AFC4"
      >
        SRAVORA
      </text>

      {/* ── Ground ── */}
      <rect y="380" width="600" height="70" fill="url(#lg-ground)" />
      <rect y="379" width="600" height="2" fill="#526BFF" opacity="0.5" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect
          key={i}
          x={20 + i * 80}
          y="425"
          width="38"
          height="3"
          rx="1.5"
          fill="#fff"
          opacity="0.12"
        />
      ))}

      {/* street lamps */}
      {[312, 592].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="340" r="34" fill="url(#lg-lamp)">
            {!reduce && (
              <animate
                attributeName="opacity"
                values="0.6;1;0.6"
                dur={`${3 + i}s`}
                repeatCount="indefinite"
              />
            )}
          </circle>
          <rect x={x - 1.5} y="340" width="3" height="40" fill="#2B2250" />
          <circle cx={x} cy="338" r="4" fill="#FFE3A3" />
        </g>
      ))}

      {/* silhouettes heading to study & work */}
      <Silhouette
        y={408}
        scale={0.82}
        dur={18}
        delay={0}
        bag="#F59E0B"
        reduce={reduce}
      />
      <Silhouette
        y={414}
        scale={0.78}
        dur={24}
        delay={5}
        flip
        bag="#526BFF"
        reduce={reduce}
      />
      <Silhouette
        y={436}
        scale={1.05}
        dur={15}
        delay={2}
        bag="#10B981"
        reduce={reduce}
      />
    </svg>
  );
}

function GlassCard({ children, className = "", floatDelay = 0, reduce }) {
  return (
    <motion.div
      animate={reduce ? undefined : { y: [0, -7, 0] }}
      transition={{
        duration: 5 + floatDelay,
        delay: floatDelay,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={`absolute rounded-2xl border border-white/20 bg-white/[0.08] shadow-xl shadow-black/40 backdrop-blur-md ${className}`}
    >
      {children}
    </motion.div>
  );
}

function CampusCareerScene({ reduce }) {
  const mx = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 60, damping: 18 });
  const backX = useTransform(smx, [-1, 1], [-10, 10]);
  const frontX = useTransform(smx, [-1, 1], [-24, 24]);
  const cardsX = useTransform(smx, [-1, 1], [8, -8]);

  const [stage, setStage] = useState(0);
  const [noteIndex, setNoteIndex] = useState(0);
  const typed = useTypewriter(CODE_SNIPPET, reduce);

  useEffect(() => {
    if (reduce) return undefined;
    const a = setInterval(() => setStage((s) => (s + 1) % STAGES.length), 2200);
    const b = setInterval(
      () => setNoteIndex((n) => (n + 1) % NOTIFICATIONS.length),
      3400,
    );
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, [reduce]);

  const handleMove = (e) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
  };

  return (
    <div
      role="img"
      aria-label="Animated night scene: students and professionals walking past a campus and office towers, with a Learn, Build, Ship, Hired journey tracker"
      onMouseMove={handleMove}
      onMouseLeave={() => mx.set(0)}
      className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#060A1C] via-[#0C1538] to-[#1B1F5C]"
    >
      {/* aurora */}
      <motion.div
        aria-hidden="true"
        animate={
          reduce ? undefined : { x: [-30, 30, -30], opacity: [0.35, 0.6, 0.35] }
        }
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -left-10 top-0 h-40 w-3/4 rounded-full bg-electric/40 blur-[70px]"
      />
      <motion.div
        aria-hidden="true"
        animate={
          reduce ? undefined : { x: [30, -30, 30], opacity: [0.3, 0.5, 0.3] }
        }
        transition={{ duration: 17, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -right-10 top-10 h-36 w-2/3 rounded-full bg-cyan/35 blur-[70px]"
      />

      <motion.div
        style={{ x: backX }}
        className="absolute -inset-x-8 inset-y-0"
      >
        <BackLayer reduce={reduce} />
      </motion.div>
      <motion.div
        style={{ x: frontX }}
        className="absolute -inset-x-8 inset-y-0"
      >
        <FrontLayer reduce={reduce} />
      </motion.div>

      {/* journey tracker */}
      <div className="absolute inset-x-3 top-3 z-20 sm:inset-x-4 sm:top-4">
        <ol className="flex items-center rounded-full border border-white/15 bg-[#05070C]/55 px-3 py-2 backdrop-blur-md">
          {STAGES.map((s, i) => {
            const Icon = s.icon;
            const done = i <= stage;
            return (
              <li
                key={s.label}
                className={`flex items-center gap-1.5 ${i < STAGES.length - 1 ? "flex-1" : ""}`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors duration-500 ${
                    done
                      ? "bg-cyan text-[#05070C]"
                      : "bg-white/10 text-white/50"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span
                  className={`hidden text-[11px] font-semibold transition-colors duration-500 min-[380px]:inline sm:text-xs ${
                    done ? "text-white" : "text-white/45"
                  }`}
                >
                  {s.label}
                </span>
                {i < STAGES.length - 1 && (
                  <span className="relative mx-1 h-px flex-1 overflow-hidden bg-white/15">
                    <motion.span
                      className="absolute inset-y-0 left-0 bg-cyan"
                      animate={{ width: i < stage ? "100%" : "0%" }}
                      transition={{ duration: 0.7 }}
                    />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* floating glass cards — large screens only */}
      <motion.div
        style={{ x: cardsX }}
        className="pointer-events-none absolute inset-0 z-10 hidden lg:block"
      >
        <GlassCard reduce={reduce} className="left-4 top-[18%] w-52 p-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-red-400" />
            <span className="h-2 w-2 rounded-full bg-amber-300" />
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="ml-1 text-[10px] font-semibold text-white/50">
              project.js
            </span>
          </div>
          <pre className="mt-2 min-h-[3.75rem] whitespace-pre font-mono text-[11px] leading-5 text-cyan">
            {typed}
            <span className="ml-0.5 inline-block h-3 w-1.5 translate-y-0.5 animate-pulse bg-cyan" />
          </pre>
        </GlassCard>

        <GlassCard
          reduce={reduce}
          floatDelay={1}
          className="right-4 top-[30%] flex items-center gap-3 p-3"
        >
          <svg
            viewBox="0 0 56 56"
            className="h-12 w-12 -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="28"
              cy="28"
              r="22"
              fill="none"
              stroke="#fff"
              strokeOpacity="0.12"
              strokeWidth="6"
            />
            <motion.circle
              cx="28"
              cy="28"
              r="22"
              fill="none"
              stroke="#00AFC4"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="138.2"
              initial={{ strokeDashoffset: reduce ? 30 : 138.2 }}
              animate={{ strokeDashoffset: 30 }}
              transition={{
                duration: 2.6,
                ease: "easeOut",
                repeat: reduce ? 0 : Infinity,
                repeatType: "reverse",
                repeatDelay: 1.4,
              }}
            />
          </svg>
          <div>
            <p className="text-lg font-extrabold leading-none text-white">
              78%
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-white/55">
              Course progress
            </p>
          </div>
        </GlassCard>

        <GlassCard
          reduce={reduce}
          floatDelay={2}
          className="bottom-[30%] left-8 flex items-center gap-2.5 overflow-hidden p-3"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-electric/30 text-cyan">
            <Award className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold text-white">Verified Certificate</p>
            <p className="flex items-center gap-1 text-[10px] text-emerald-300">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              QR-verified
            </p>
          </div>
          {!reduce && (
            <motion.span
              aria-hidden="true"
              className="absolute inset-y-0 w-10 -skew-x-12 bg-white/15"
              initial={{ x: -80 }}
              animate={{ x: 240 }}
              transition={{
                duration: 2.4,
                repeat: Infinity,
                repeatDelay: 3.5,
                ease: "easeInOut",
              }}
            />
          )}
        </GlassCard>
      </motion.div>

      {/* notification chip */}
      <div className="absolute bottom-3 right-3 z-20 hidden sm:block">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={noteIndex}
            initial={reduce ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? undefined : { opacity: 0, x: -24 }}
            transition={{ duration: 0.4 }}
            className="flex items-center gap-2 rounded-full border border-white/20 bg-[#05070C]/70 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md"
          >
            <Bell className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
            <span>{NOTIFICATIONS[noteIndex]}</span>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function Login() {
  useSeo("Portal Login", "Sign in to your SRAVORA Technologies account.");
  const { user, loading, login, verifyLoginOtp, resendLoginOtp } = useAuth();
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  const [step, setStep] = useState("credentials"); // "credentials" | "otp"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otpEmail, setOtpEmail] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [otp, setOtp] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  if (!loading && user) {
    return <Navigate to={user.dashboardRoute || "/"} replace />;
  }

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await login(email.trim(), password);
      if (result.otpRequired) {
        setOtpEmail(result.email);
        setChallengeToken(result.challengeToken);
        setOtp("");
        setResendCooldown(30);
        setInfo(`A 6-digit verification code was sent to ${result.email}.`);
        setStep("otp");
      } else {
        navigate(result.user?.dashboardRoute || "/", { replace: true });
      }
    } catch (err) {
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
    try {
      const loggedInUser = await verifyLoginOtp(
        otpEmail,
        challengeToken,
        cleanedOtp,
      );
      navigate(loggedInUser.dashboardRoute || "/", { replace: true });
    } catch (err) {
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

  return (
    <section className="relative flex min-h-[calc(100vh-12rem)] items-center overflow-hidden bg-[#05070C] py-10 text-white sm:py-16">
      {/* ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
          backgroundSize: "54px 54px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-electric/20 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-cyan/15 blur-[110px]"
      />

      <div className="container-x relative grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        {/* ───────── Animated campus-to-career scene ───────── */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0 lg:order-1"
        >
          <div className="hidden lg:block">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              SRAVORA Technologies
            </p>
            <h2 className="mt-2 text-4xl font-extrabold leading-tight text-white">
              From campus to <span className="text-cyan">career.</span>
            </h2>
            <p className="mt-3 max-w-md text-base text-white/65">
              Learn, build and ship real projects. Sign in to continue your
              journey right where you left off.
            </p>
          </div>

          <div className="relative mx-auto h-56 w-full max-w-xl sm:h-72 lg:mt-8 lg:h-auto lg:max-w-none lg:aspect-[4/3]">
            <div
              aria-hidden="true"
              className="absolute -inset-1 rounded-[1.75rem] bg-gradient-to-br from-electric/40 via-transparent to-cyan/40 opacity-70 blur-xl"
            />
            <div className="relative h-full overflow-hidden rounded-3xl border border-white/15 shadow-2xl shadow-black/70">
              <CampusCareerScene reduce={!!reduce} />
            </div>
          </div>
        </motion.div>

        {/* ───────── Login card ───────── */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="flex min-w-0 justify-center lg:order-2"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0A0F1C]/95 p-5 shadow-2xl shadow-black/80 backdrop-blur-xl min-[400px]:p-7 sm:p-9">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-electric/15 text-cyan">
                {step === "otp" ? (
                  <MailCheck className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Lock className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                  SRAVORA Portal
                </p>
                <h1 className="text-2xl font-extrabold text-white">
                  {step === "otp" ? "Verify OTP" : "Sign in"}
                </h1>
              </div>
            </div>

            <p className="mt-3 text-sm text-white/60">
              {step === "otp"
                ? "Enter the 6-digit security code sent to your email address."
                : "Access your Student, Employee, Admin, or Super Admin dashboard."}
            </p>

            {step === "credentials" ? (
              <form
                onSubmit={handleCredentialsSubmit}
                noValidate
                className="mt-6 space-y-4"
              >
                <div>
                  <label
                    htmlFor="login-email"
                    className="text-sm font-semibold text-white"
                  >
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@sravora.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="login-password"
                      className="text-sm font-semibold text-white"
                    >
                      Password
                    </label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-semibold text-cyan hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-1.5 top-[54%] flex h-9 w-9 -translate-y-1/2 items-center justify-center text-white/45 hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="flex gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Verifying…</span>
                    </>
                  ) : (
                    <span>Continue</span>
                  )}
                </Button>
              </form>
            ) : (
              <form
                onSubmit={handleOtpSubmit}
                noValidate
                className="mt-6 space-y-4"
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
                    className="text-sm font-semibold text-white"
                  >
                    6-Digit Verification OTP
                  </label>
                  <input
                    id="login-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    autoFocus
                    placeholder="000000"
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    className={`${inputClass} text-center font-mono text-xl font-extrabold tracking-[0.4em] sm:tracking-[0.5em]`}
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="flex gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={submitting || otp.length !== 6}
                  className="w-full disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Verifying OTP…</span>
                    </>
                  ) : (
                    <span>Verify &amp; Sign in</span>
                  )}
                </Button>

                <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={handleBackToLogin}
                    className="inline-flex items-center gap-1 py-2 font-semibold text-white/60 hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resendCooldown > 0 || resending}
                    className="inline-flex items-center gap-1.5 py-2 font-semibold text-cyan hover:underline disabled:cursor-not-allowed disabled:text-white/40 disabled:no-underline"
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
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
