import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  MailCheck,
  RefreshCw,
  Rocket,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import { useAuth } from "../context/AuthContext.jsx";
import Button from "../components/ui/Button.jsx";

// 16px on mobile avoids Safari focus zoom, 14px on sm+
const inputClass =
  "mt-1.5 w-full rounded-xl border border-white/15 bg-[#05070C] px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-white/35 outline-none transition focus:border-electric focus:ring-2 focus:ring-electric/25";

/* ────────────────────────────────────────────────────────────
   Animated scene: people walking to study / work, a student
   reading at a desk, and a developer typing in an office.
   Pure SVG + SMIL animations (no extra dependencies).
   ──────────────────────────────────────────────────────────── */

function Walker({ skin, shirt, pants, hair, bag, dur, delay, flip, reduce }) {
  const from = flip ? 690 : -90;
  const to = flip ? -90 : 690;
  const swing = (a, ox, oy, d = "1s") =>
    !reduce && (
      <animateTransform
        attributeName="transform"
        type="rotate"
        values={`${a} ${ox} ${oy};${-a} ${ox} ${oy};${a} ${ox} ${oy}`}
        dur={d}
        repeatCount="indefinite"
      />
    );

  return (
    <g transform={`translate(${reduce ? (flip ? 420 : 140) : from} 300)`}>
      {!reduce && (
        <animateTransform
          attributeName="transform"
          type="translate"
          values={`${from} 300;${to} 300`}
          dur={`${dur}s`}
          begin={`${delay}s`}
          repeatCount="indefinite"
        />
      )}
      <g transform={flip ? "scale(-1 1)" : undefined}>
        <g>
          {!reduce && (
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0;0 -3;0 0"
              dur="0.5s"
              repeatCount="indefinite"
            />
          )}
          {/* back arm */}
          <g>
            {swing(26, 0, -78)}
            <rect
              x="-3.5"
              y="-80"
              width="7"
              height="30"
              rx="3.5"
              fill={skin}
              opacity="0.85"
            />
          </g>
          {/* back leg */}
          <g>
            {swing(-28, 0, -44)}
            <rect
              x="-4.5"
              y="-44"
              width="9"
              height="40"
              rx="4"
              fill={pants}
              opacity="0.85"
            />
            <rect x="-4.5" y="-6" width="14" height="6" rx="3" fill="#0B0F1A" />
          </g>
          {/* bag */}
          <rect x="-20" y="-76" width="10" height="28" rx="3" fill={bag} />
          {/* torso */}
          <rect x="-12" y="-82" width="24" height="40" rx="9" fill={shirt} />
          {/* front leg */}
          <g>
            {swing(28, 0, -44)}
            <rect x="-4.5" y="-44" width="9" height="40" rx="4" fill={pants} />
            <rect x="-4.5" y="-6" width="14" height="6" rx="3" fill="#0B0F1A" />
          </g>
          {/* head */}
          <circle cx="0" cy="-96" r="12" fill={skin} />
          <path d="M-12.5 -97 A12.5 12.5 0 0 1 12.5 -97 Z" fill={hair} />
          {/* front arm */}
          <g>
            {swing(-26, 0, -78)}
            <rect x="-3.5" y="-80" width="7" height="30" rx="3.5" fill={skin} />
          </g>
        </g>
      </g>
    </g>
  );
}

function OfficeScene({ reduce }) {
  return (
    <svg
      viewBox="0 0 600 380"
      role="img"
      aria-label="Animated scene of students walking to class, a student reading at a desk and a developer working in an office"
      className="h-full w-full lg:h-auto"
    >
      <defs>
        <linearGradient id="lg-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0F1B3A" />
          <stop offset="1" stopColor="#0A0F1C" />
        </linearGradient>
        <linearGradient id="lg-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#111A33" />
          <stop offset="1" stopColor="#070B15" />
        </linearGradient>
        <clipPath id="lg-window-clip">
          <rect x="160" y="56" width="84" height="64" rx="6" />
        </clipPath>
      </defs>

      {/* wall + floor */}
      <rect width="600" height="380" rx="24" fill="url(#lg-wall)" />
      <rect y="300" width="600" height="80" fill="url(#lg-floor)" />
      <rect y="298" width="600" height="3" fill="#526BFF" opacity="0.5" />

      {/* zone labels */}
      <text
        x="150"
        y="334"
        fill="#fff"
        opacity="0.45"
        fontSize="12"
        fontWeight="700"
        letterSpacing="3"
        textAnchor="middle"
      >
        STUDY ZONE
      </text>
      <text
        x="465"
        y="334"
        fill="#fff"
        opacity="0.45"
        fontSize="12"
        fontWeight="700"
        letterSpacing="3"
        textAnchor="middle"
      >
        OFFICE
      </text>

      {/* bookshelf */}
      <rect
        x="28"
        y="110"
        width="96"
        height="160"
        rx="6"
        fill="#16213F"
        stroke="#ffffff"
        strokeOpacity="0.1"
      />
      {[0, 1, 2].map((row) => (
        <g key={row}>
          <rect
            x="28"
            y={150 + row * 40}
            width="96"
            height="3"
            fill="#ffffff"
            opacity="0.15"
          />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect
              key={i}
              x={36 + i * 17}
              y={120 + row * 40 + (i % 2) * 4}
              width="12"
              height={26 - (i % 2) * 4}
              rx="2"
              fill={
                ["#526BFF", "#00AFC4", "#F59E0B", "#EC4899", "#10B981"][
                  (i + row * 2) % 5
                ]
              }
            />
          ))}
        </g>
      ))}

      {/* window with sun + moving cloud */}
      <rect
        x="160"
        y="56"
        width="84"
        height="64"
        rx="6"
        fill="#12335A"
        stroke="#ffffff"
        strokeOpacity="0.2"
      />
      <g clipPath="url(#lg-window-clip)">
        <circle cx="186" cy="86" r="11" fill="#FFD27A" />
        <ellipse cx="200" cy="80" rx="16" ry="6" fill="#fff" opacity="0.7">
          {!reduce && (
            <animate
              attributeName="cx"
              values="150;250;150"
              dur="22s"
              repeatCount="indefinite"
            />
          )}
        </ellipse>
      </g>
      <line
        x1="202"
        y1="56"
        x2="202"
        y2="120"
        stroke="#ffffff"
        strokeOpacity="0.2"
      />

      {/* wall clock */}
      <circle
        cx="318"
        cy="84"
        r="22"
        fill="#0A0F1C"
        stroke="#00AFC4"
        strokeWidth="2"
      />
      <line
        x1="318"
        y1="84"
        x2="318"
        y2="69"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
      >
        {!reduce && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 318 84"
            to="360 318 84"
            dur="12s"
            repeatCount="indefinite"
          />
        )}
      </line>
      <line
        x1="318"
        y1="84"
        x2="318"
        y2="75"
        stroke="#00AFC4"
        strokeWidth="2.5"
        strokeLinecap="round"
      >
        {!reduce && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 318 84"
            to="360 318 84"
            dur="144s"
            repeatCount="indefinite"
          />
        )}
      </line>

      {/* analytics board */}
      <rect
        x="385"
        y="46"
        width="160"
        height="80"
        rx="8"
        fill="#0F1B3A"
        stroke="#ffffff"
        strokeOpacity="0.15"
      />
      {[0, 1, 2, 3].map((i) => {
        const hs = [20, 44, 30, 52];
        const h = hs[i];
        const h2 = hs[(i + 1) % 4];
        return (
          <rect
            key={i}
            x={405 + i * 30}
            y={112 - h}
            width="16"
            height={h}
            rx="3"
            fill={i % 2 ? "#00AFC4" : "#526BFF"}
          >
            {!reduce && (
              <>
                <animate
                  attributeName="height"
                  values={`${h};${h2};${h}`}
                  dur="4s"
                  begin={`${i * 0.4}s`}
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="y"
                  values={`${112 - h};${112 - h2};${112 - h}`}
                  dur="4s"
                  begin={`${i * 0.4}s`}
                  repeatCount="indefinite"
                />
              </>
            )}
          </rect>
        );
      })}

      {/* ── Study desk + reading student ── */}
      <rect x="140" y="236" width="150" height="8" rx="2" fill="#3B2F63" />
      <rect x="148" y="244" width="6" height="56" fill="#2B2250" />
      <rect x="276" y="244" width="6" height="56" fill="#2B2250" />

      {/* lamp */}
      <circle cx="252" cy="196" r="22" fill="#FFD27A" opacity="0.18">
        {!reduce && (
          <animate
            attributeName="opacity"
            values="0.1;0.28;0.1"
            dur="3s"
            repeatCount="indefinite"
          />
        )}
      </circle>
      <path
        d="M272 236 L272 204 L254 192"
        stroke="#9CA3AF"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="252" cy="194" r="5" fill="#FFD27A" />

      {/* student: chair, legs, torso */}
      <rect x="156" y="246" width="30" height="5" rx="2" fill="#4B5563" />
      <rect x="152" y="206" width="5" height="44" rx="2" fill="#4B5563" />
      <rect x="170" y="240" width="46" height="9" rx="4" fill="#1F2A4D" />
      <rect x="208" y="244" width="9" height="54" rx="4" fill="#1F2A4D" />
      <rect x="205" y="292" width="16" height="7" rx="3" fill="#0B0F1A" />
      <rect x="164" y="196" width="24" height="46" rx="9" fill="#EC4899" />
      <g>
        {!reduce && (
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0;3 3;0 0"
            dur="4s"
            repeatCount="indefinite"
          />
        )}
        <circle cx="178" cy="182" r="12" fill="#8D5A3B" />
        <path d="M165.5 183 A12.5 12.5 0 0 1 190.5 183 Z" fill="#1B1B1B" />
        <path
          d="M165 183 q-4 14 2 22"
          stroke="#1B1B1B"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      <line
        x1="184"
        y1="212"
        x2="214"
        y2="230"
        stroke="#8D5A3B"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* open book with flipping page */}
      <rect x="196" y="228" width="26" height="8" rx="2" fill="#F3F4F6" />
      <rect x="222" y="228" width="26" height="8" rx="2" fill="#E5E7EB" />
      <rect x="222" y="226" width="0" height="10" rx="1" fill="#fff">
        {!reduce && (
          <animate
            attributeName="width"
            values="0;24;0"
            dur="3.5s"
            repeatCount="indefinite"
          />
        )}
      </rect>
      <rect x="220" y="228" width="2" height="8" fill="#526BFF" />

      {/* ── Office desk + developer ── */}
      <rect x="380" y="236" width="170" height="8" rx="2" fill="#3B2F63" />
      <rect x="388" y="244" width="6" height="56" fill="#2B2250" />
      <rect x="536" y="244" width="6" height="56" fill="#2B2250" />

      {/* monitor */}
      <rect
        x="452"
        y="172"
        width="74"
        height="50"
        rx="5"
        fill="#05070C"
        stroke="#526BFF"
        strokeWidth="2"
      />
      <rect x="485" y="222" width="8" height="14" fill="#4B5563" />
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x="460"
          y={181 + i * 12}
          width="24"
          height="5"
          rx="2.5"
          fill={i === 1 ? "#00AFC4" : "#526BFF"}
        >
          {!reduce && (
            <animate
              attributeName="width"
              values="18;52;30;18"
              dur="3s"
              begin={`${i * 0.5}s`}
              repeatCount="indefinite"
            />
          )}
        </rect>
      ))}
      <rect x="516" y="176" width="3" height="42" fill="#00AFC4" opacity="0.9">
        {!reduce && (
          <animate
            attributeName="opacity"
            values="1;0;1"
            dur="1s"
            repeatCount="indefinite"
          />
        )}
      </rect>

      {/* developer: chair, legs, torso, head */}
      <rect x="400" y="246" width="30" height="5" rx="2" fill="#4B5563" />
      <rect x="396" y="206" width="5" height="44" rx="2" fill="#4B5563" />
      <rect x="414" y="240" width="46" height="9" rx="4" fill="#1F2A4D" />
      <rect x="452" y="244" width="9" height="54" rx="4" fill="#1F2A4D" />
      <rect x="449" y="292" width="16" height="7" rx="3" fill="#0B0F1A" />
      <rect x="408" y="196" width="24" height="46" rx="9" fill="#526BFF" />
      <circle cx="422" cy="182" r="12" fill="#F2C9A0" />
      <path d="M409.5 181 A12.5 12.5 0 0 1 434.5 181 Z" fill="#3B2A1A" />
      <g>
        {!reduce && (
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0;0 2;0 0;0 1;0 0"
            dur="0.6s"
            repeatCount="indefinite"
          />
        )}
        <line
          x1="428"
          y1="210"
          x2="458"
          y2="230"
          stroke="#F2C9A0"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
      {/* keyboard */}
      <rect x="448" y="231" width="36" height="5" rx="2" fill="#374151" />

      {/* coffee mug with steam */}
      <rect x="524" y="224" width="12" height="12" rx="2" fill="#F3F4F6" />
      {[0, 1].map((i) => (
        <path
          key={i}
          d={`M${527 + i * 5} 220 q-3 -5 0 -10`}
          stroke="#fff"
          strokeWidth="1.5"
          fill="none"
          opacity="0.5"
          strokeLinecap="round"
        >
          {!reduce && (
            <animate
              attributeName="opacity"
              values="0;0.6;0"
              dur="2.4s"
              begin={`${i * 0.8}s`}
              repeatCount="indefinite"
            />
          )}
        </path>
      ))}

      {/* plant */}
      <g>
        {!reduce && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            values="-3 566 272;3 566 272;-3 566 272"
            dur="5s"
            repeatCount="indefinite"
          />
        )}
        <ellipse cx="566" cy="250" rx="6" ry="22" fill="#10B981" />
        <ellipse
          cx="554"
          cy="258"
          rx="5"
          ry="17"
          fill="#059669"
          transform="rotate(-25 554 258)"
        />
        <ellipse
          cx="578"
          cy="258"
          rx="5"
          ry="17"
          fill="#059669"
          transform="rotate(25 578 258)"
        />
      </g>
      <rect x="555" y="272" width="22" height="28" rx="4" fill="#B45309" />

      {/* people walking to study / work */}
      <Walker
        skin="#F2C9A0"
        shirt="#00AFC4"
        pants="#1F2A4D"
        hair="#3B2A1A"
        bag="#F59E0B"
        dur={15}
        delay={0}
        reduce={reduce}
      />
      <Walker
        skin="#8D5A3B"
        shirt="#F59E0B"
        pants="#374151"
        hair="#111827"
        bag="#526BFF"
        dur={19}
        delay={4}
        flip
        reduce={reduce}
      />
      <Walker
        skin="#E8B98F"
        shirt="#EC4899"
        pants="#1F2A4D"
        hair="#1B1B1B"
        bag="#10B981"
        dur={23}
        delay={9}
        reduce={reduce}
      />
    </svg>
  );
}

function FloatingChip({ icon: Icon, label, className, delay = 0, reduce }) {
  return (
    <motion.div
      aria-hidden="true"
      animate={reduce ? undefined : { y: [0, -8, 0] }}
      transition={{ duration: 4, delay, repeat: Infinity, ease: "easeInOut" }}
      className={`absolute hidden items-center gap-1.5 rounded-full border border-white/15 bg-[#0A0F1C]/90 px-3 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur sm:inline-flex ${className}`}
    >
      <Icon className="h-3.5 w-3.5 text-cyan" />
      <span>{label}</span>
    </motion.div>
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
        {/* ───────── Animated scene ───────── */}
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
              Learn. Build. <span className="text-cyan">Grow.</span>
            </h2>
            <p className="mt-3 max-w-md text-base text-white/65">
              Sign in to continue your learning journey or pick up your work
              right where you left off.
            </p>
          </div>

          <div className="relative mx-auto mt-0 h-40 w-full max-w-xl min-[400px]:h-48 sm:h-60 lg:mt-8 lg:h-auto lg:max-w-none">
            <div
              aria-hidden="true"
              className="absolute -inset-1 rounded-[1.75rem] bg-gradient-to-br from-electric/30 via-transparent to-cyan/30 opacity-60 blur-xl"
            />
            <div className="relative h-full overflow-hidden rounded-3xl border border-white/15 shadow-2xl shadow-black/70">
              <OfficeScene reduce={!!reduce} />
            </div>

            <FloatingChip
              icon={BookOpen}
              label="Learn"
              className="-left-2 top-4 lg:-left-4"
              delay={0}
              reduce={reduce}
            />
            <FloatingChip
              icon={Code2}
              label="Build"
              className="-right-2 top-1/3 lg:-right-4"
              delay={0.8}
              reduce={reduce}
            />
            <FloatingChip
              icon={Rocket}
              label="Ship"
              className="bottom-6 left-1/3"
              delay={1.6}
              reduce={reduce}
            />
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
                    className="flex gap-2 break-words rounded-xl border border-cyan/35 bg-cyan/10 p-3 text-xs text-cyan"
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
