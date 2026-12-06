import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";
import BrandLoader from "../ui/BrandLoader.jsx";

/* Put this file at: src/components/login/LoginFX.jsx
   Pure UI helpers — no auth or backend logic lives here. */

const fxCss = `
@keyframes fx-beam{from{transform:translate(-50%,-50%) rotate(0deg)}to{transform:translate(-50%,-50%) rotate(360deg)}}
@keyframes fx-ring{to{transform:rotate(360deg)}}
@keyframes fx-ripple{from{transform:scale(0);opacity:.45}to{transform:scale(1);opacity:0}}
@keyframes fx-shimmer{0%{background-position:120% 0}100%{background-position:-120% 0}}
.fx-shimmer{background-image:linear-gradient(100deg,#fff 0%,#fff 38%,#7DD3FC 50%,#fff 62%,#fff 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:fx-shimmer 5.5s linear infinite}
.fx-beam{animation:fx-beam 7s linear infinite}
.fx-ring{animation:fx-ring 1.1s linear infinite}
.fx-ripple{animation:fx-ripple .65s ease-out forwards}
@media (prefers-reduced-motion:reduce){.fx-beam,.fx-ring,.fx-ripple,.fx-shimmer{animation:none!important}}
`;

/* ════════════════════════════════════════════════════════════
   1. ENTRANCE CURTAIN — one orchestrated moment on page load
   ════════════════════════════════════════════════════════════ */
export function EntranceCurtain({ reduce }) {
  const [done, setDone] = useState(!!reduce);
  useEffect(() => {
    const t = setTimeout(() => setDone(true), 1200);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <style>{fxCss}</style>
      <AnimatePresence>
        {!done && (
          <motion.div
            aria-hidden="true"
            initial={{ y: 0 }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
            className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center bg-[#05070C]"
          >
            <BrandLoader bare label="Opening secure sign-in…" />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ════════════════════════════════════════════════════════════
   2. NETWORK CANVAS — drifting nodes that link to the cursor
   ════════════════════════════════════════════════════════════ */
export function NetworkCanvas({ reduce }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const parent = canvas.parentElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -9999, y: -9999 };
    let w = 0;
    let h = 0;
    let raf = 0;
    let nodes = [];
    const pulses = [];

    const build = () => {
      const r = parent.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(64, Math.max(20, (w * h) / 15000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.32,
        vy: (Math.random() - 0.5) * 0.32,
        r: Math.random() * 1.3 + 0.8,
        c: Math.random() > 0.5 ? "0,175,196" : "110,135,255",
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);

      for (let k = pulses.length - 1; k >= 0; k -= 1) {
        const p = pulses[k];
        p.r += 5;
        if (p.r > 300) {
          pulses.splice(k, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(0,175,196,${0.55 * (1 - p.r / 300)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
        for (let n = 0; n < nodes.length; n += 1) {
          const d = Math.hypot(nodes[n].x - p.x, nodes[n].y - p.y);
          if (Math.abs(d - p.r) < 18 && d > 1) {
            nodes[n].x += ((nodes[n].x - p.x) / d) * 4;
            nodes[n].y += ((nodes[n].y - p.y) / d) * 4;
          }
        }
      }

      if (mouse.x > -999) {
        const g = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          220,
        );
        g.addColorStop(0, "rgba(82,107,255,0.16)");
        g.addColorStop(1, "rgba(82,107,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        if (!reduce) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
          // gentle pull toward the cursor
          const mdx = mouse.x - a.x;
          const mdy = mouse.y - a.y;
          const md = Math.hypot(mdx, mdy);
          if (md < 160 && md > 1) {
            a.x += (mdx / md) * 0.35;
            a.y += (mdy / md) * 0.35;
          }
        }
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${a.c},0.75)`;
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 115) {
            ctx.strokeStyle = `rgba(${a.c},${0.2 * (1 - d / 115)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        const cd = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (cd < 150) {
          ctx.strokeStyle = `rgba(0,175,196,${0.5 * (1 - cd / 150)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    };

    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduce) draw();
      else raf = requestAnimationFrame(loop);
    };

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onDown = (e) => {
      if (reduce) return;
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return;
      pulses.push({ x, y, r: 0 });
    };
    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };
    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else start();
    };

    build();
    start();
    const ro = new ResizeObserver(() => {
      build();
      if (reduce) draw();
    });
    ro.observe(parent);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduce]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
    />
  );
}

/* ════════════════════════════════════════════════════════════
   3. TILT CARD — 3D tilt, cursor spotlight, rotating light border
   ════════════════════════════════════════════════════════════ */
export function TiltCard({ reduce, className = "", children }) {
  const rx = useSpring(useMotionValue(0), { stiffness: 140, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 140, damping: 18 });
  const px = useMotionValue(50);
  const py = useMotionValue(50);
  const spotlight = useMotionTemplate`radial-gradient(380px circle at ${px}% ${py}%, rgba(82,107,255,0.16), transparent 62%)`;

  const onMove = (e) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    px.set(x * 100);
    py.set(y * 100);
    ry.set((x - 0.5) * 7);
    rx.set((0.5 - y) * 7);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
    px.set(50);
    py.set(50);
  };

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 32, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100 }}
      className="relative m-auto w-full max-w-md"
    >
      <div className="relative overflow-hidden rounded-3xl bg-white/10 p-px shadow-2xl shadow-black/60">
        {!reduce && (
          <span
            aria-hidden="true"
            className="fx-beam pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[200%]"
            style={{
              background:
                "conic-gradient(from 0deg, transparent 0 68%, rgba(0,175,196,0.9) 84%, rgba(82,107,255,0.9) 94%, transparent 100%)",
            }}
          />
        )}
        <div
          className={`relative rounded-[calc(1.5rem-1px)] bg-[#070B16]/90 backdrop-blur-xl ${className}`}
        >
          <motion.div
            aria-hidden="true"
            style={{ background: spotlight }}
            className="pointer-events-none absolute inset-0 rounded-[inherit]"
          />
          {children}
        </div>
      </div>
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════
   4. OTP BOXES — six digit boxes (value stays one 6-digit string)
   ════════════════════════════════════════════════════════════ */
export function OtpBoxes({ value, onChange }) {
  const refs = useRef([]);
  const complete = value.length === 6;

  const focusAt = (i) => {
    const el = refs.current[Math.max(0, Math.min(5, i))];
    if (el) {
      el.focus();
      el.select?.();
    }
  };

  const handleChange = (i, raw) => {
    const d = raw.replace(/\D/g, "").slice(-1);
    if (!d) return;
    const at = Math.min(i, value.length);
    onChange((value.slice(0, at) + d + value.slice(at + 1)).slice(0, 6));
    focusAt(at + 1);
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (value[i]) onChange(value.slice(0, i) + value.slice(i + 1));
      else if (i > 0) {
        onChange(value.slice(0, i - 1) + value.slice(i));
        focusAt(i - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusAt(Math.min(i + 1, value.length));
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const digits = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!digits) return;
    onChange(digits);
    focusAt(digits.length >= 6 ? 5 : digits.length);
  };

  return (
    <div className="flex justify-between gap-2 sm:gap-2.5">
      {Array.from({ length: 6 }, (_, i) => {
        const filled = !!value[i];
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, duration: 0.35 }}
            className={`flex-1 rounded-xl p-px transition-all duration-300 focus-within:scale-105 focus-within:bg-gradient-to-b focus-within:from-electric focus-within:to-cyan focus-within:shadow-[0_0_0_4px_rgba(82,107,255,0.18)] ${
              complete
                ? "bg-gradient-to-b from-cyan to-electric shadow-[0_0_18px_rgba(0,175,196,0.35)]"
                : filled
                  ? "bg-cyan/70"
                  : "bg-white/15"
            }`}
          >
            <input
              ref={(el) => {
                refs.current[i] = el;
              }}
              id={i === 0 ? "login-otp" : `login-otp-${i + 1}`}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label={`Digit ${i + 1} of 6`}
              autoFocus={i === 0}
              maxLength={2}
              value={value[i] || ""}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              onPointerDown={(e) => {
                e.preventDefault();
                focusAt(Math.min(i, value.length));
              }}
              className="h-14 w-full rounded-[11px] bg-[#070B16] text-center font-mono text-2xl font-extrabold text-white caret-cyan outline-none"
            />
          </motion.div>
        );
      })}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   5. SHINE BUTTON — same props as the old GradientButton,
      adds light sweep + click ripple
   ════════════════════════════════════════════════════════════ */
export function ShineButton({ loading, disabled, children, loadingText }) {
  const [ripples, setRipples] = useState([]);
  const off = disabled || loading;

  const addRipple = (e) => {
    if (off) return;
    const r = e.currentTarget.getBoundingClientRect();
    const id = Date.now() + Math.random();
    setRipples((p) => [
      ...p,
      {
        id,
        x: e.clientX - r.left,
        y: e.clientY - r.top,
        s: Math.max(r.width, r.height) * 2,
      },
    ]);
    setTimeout(() => setRipples((p) => p.filter((x) => x.id !== id)), 700);
  };

  return (
    <motion.button
      type="submit"
      disabled={off}
      onPointerDown={addRipple}
      whileHover={off ? undefined : { scale: 1.02, y: -1 }}
      whileTap={off ? undefined : { scale: 0.97 }}
      className="group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-electric via-[#3F7BFF] to-cyan bg-[length:200%_100%] bg-left text-sm font-bold text-white shadow-lg shadow-electric/30 transition-[background-position,box-shadow,opacity] duration-500 hover:bg-right hover:shadow-electric/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070C] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-1/3 top-0 h-full w-1/4 -skew-x-12 bg-white/25 blur-[2px] transition-[left] duration-700 ease-out group-hover:left-[120%]"
      />
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className="fx-ripple pointer-events-none absolute rounded-full bg-white"
          style={{
            left: r.x - r.s / 2,
            top: r.y - r.s / 2,
            width: r.s,
            height: r.s,
          }}
        />
      ))}
      <span className="relative flex items-center justify-center gap-2">
        {loading ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            <span>{loadingText}</span>
          </>
        ) : (
          children
        )}
      </span>
    </motion.button>
  );
}

/* ════════════════════════════════════════════════════════════
   6. TYPING EMOJI — shows only while the password is being typed
   ════════════════════════════════════════════════════════════ */
export function TypingEmoji({ show, peek }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-12 top-1/2 -translate-y-1/2"
    >
      <AnimatePresence>
        {show && (
          <motion.span
            key={peek ? "peek" : "hide"}
            initial={{ scale: 0, rotate: -25, opacity: 0, y: 6 }}
            animate={{ scale: 1, rotate: 0, opacity: 1, y: 0 }}
            exit={{ scale: 0, opacity: 0, y: -6 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            className="block select-none text-xl leading-none"
          >
            {peek ? "👀" : "🙈"}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/* ════════════════════════════════════════════════════════════
   7. SUCCESS CELEBRATION — full-screen moment after sign-in
   ════════════════════════════════════════════════════════════ */
const CONFETTI = Array.from({ length: 44 }, (_, i) => {
  const a = (i / 44) * Math.PI * 2 + (i % 3) * 0.15;
  const dist = 150 + ((i * 53) % 150);
  return {
    dx: Math.cos(a) * dist,
    dy: Math.sin(a) * dist - 30,
    rot: ((i * 97) % 720) - 360,
    c: ["#526BFF", "#00AFC4", "#FBBF24", "#F472B6", "#FFFFFF", "#2DD4BF"][
      i % 6
    ],
    w: i % 3 === 0 ? 8 : 5,
    h: i % 3 === 0 ? 8 : 12,
    round: i % 3 === 0,
    d: 1.3 + (i % 5) * 0.12,
  };
});

export function SuccessCelebration({
  show,
  name,
  role,
  duration = 2600,
  reduce,
}) {
  const first = name ? String(name).trim().split(/\s+/)[0] : "";
  const roleText =
    typeof role === "string" && role
      ? role.replace(/[_-]+/g, " ").toLowerCase()
      : "";

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="success"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[110] flex items-center justify-center overflow-hidden bg-[#05070C]/95 px-6 backdrop-blur-xl"
        >
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-electric/25 blur-[120px]"
          />

          <div className="relative flex flex-col items-center text-center">
            {/* badge + rings + confetti */}
            <div className="relative flex h-24 w-24 items-center justify-center">
              {!reduce &&
                [0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    aria-hidden="true"
                    className="absolute h-24 w-24 rounded-full border border-cyan/50"
                    initial={{ scale: 1, opacity: 0.6 }}
                    animate={{ scale: 4.2, opacity: 0 }}
                    transition={{
                      duration: 1.8,
                      delay: 0.2 + i * 0.35,
                      ease: "easeOut",
                      repeat: Infinity,
                      repeatDelay: 0.2,
                    }}
                  />
                ))}

              {!reduce && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2"
                >
                  {CONFETTI.map((p, i) => (
                    <motion.span
                      key={i}
                      className="absolute block"
                      style={{
                        width: p.w,
                        height: p.h,
                        background: p.c,
                        borderRadius: p.round ? 999 : 2,
                      }}
                      initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
                      animate={{
                        x: p.dx,
                        y: [0, p.dy, p.dy + 110],
                        scale: [0, 1, 1],
                        opacity: [1, 1, 0],
                        rotate: p.rot,
                      }}
                      transition={{
                        duration: p.d + 0.4,
                        delay: 0.3,
                        ease: "easeOut",
                      }}
                    />
                  ))}
                </div>
              )}

              <motion.div
                initial={reduce ? false : { scale: 0, rotate: -90 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 200,
                  damping: 14,
                  delay: 0.1,
                }}
                className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-electric to-cyan shadow-[0_0_60px_rgba(0,175,196,0.55)]"
              >
                <svg
                  viewBox="0 0 52 52"
                  className="h-12 w-12"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M14 27 L23 36 L39 17"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={reduce ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.5, delay: 0.45, ease: "easeOut" }}
                  />
                </svg>
              </motion.div>
            </div>

            <motion.h2
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                delay: 0.6,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-8 text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              {first ? `Welcome back, ${first}!` : "Welcome back!"}
            </motion.h2>
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.8 }}
              className="mt-2 text-sm text-white/65"
            >
              {roleText
                ? `Opening your ${roleText} dashboard…`
                : "Opening your dashboard…"}
            </motion.p>

            <div
              aria-hidden="true"
              className="mt-8 h-1.5 w-56 overflow-hidden rounded-full bg-white/10"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: Math.max(duration - 400, 600) / 1000,
                  delay: 0.3,
                  ease: "linear",
                }}
                className="h-full origin-left rounded-full bg-gradient-to-r from-electric to-cyan"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ════════════════════════════════════════════════════════════
   8. PLAYABLE CAT — "Mochi" walks along the hero floor on her own.
      ← → / A D  move   ·   Space / ↑ / W  jump
      click the floor    feed her a fish (she runs to it)
      click / tap Mochi  she jumps and meows
   ════════════════════════════════════════════════════════════ */
const catCss = `
@keyframes cat-step{0%,100%{transform:rotate(28deg)}50%{transform:rotate(-28deg)}}
@keyframes cat-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.8px)}}
@keyframes cat-tail{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(13deg)}}
@keyframes cat-blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
@keyframes cat-breath{0%,100%{transform:translateY(3px) scaleY(1)}50%{transform:translateY(3px) scaleY(1.05)}}
@keyframes cat-z{0%{transform:translate(0,0);opacity:0}30%{opacity:.9}100%{transform:translate(6px,-12px);opacity:0}}
.cat-leg{transform-box:fill-box;transform-origin:50% 8%}
.cat-bob{transform-box:fill-box;transform-origin:50% 100%}
.cat-tail{transform-box:fill-box;transform-origin:100% 100%;animation:cat-tail 1.8s ease-in-out infinite}
.cat-eye{transform-box:fill-box;transform-origin:center;animation:cat-blink 4.6s infinite}
.cat-walk .leg-a,.cat-run .leg-a{animation:cat-step .5s ease-in-out infinite}
.cat-walk .leg-b,.cat-run .leg-b{animation:cat-step .5s ease-in-out infinite reverse}
.cat-run .leg-a,.cat-run .leg-b{animation-duration:.28s}
.cat-walk .cat-bob{animation:cat-bob .25s ease-in-out infinite}
.cat-run .cat-bob{animation:cat-bob .14s ease-in-out infinite}
.cat-run .cat-tail{animation-duration:.6s}
.cat-jump .leg-a{transform:rotate(42deg)}
.cat-jump .leg-b{transform:rotate(-42deg)}
.cat-sleep .cat-bob{animation:cat-breath 3s ease-in-out infinite}
.cat-sleep .cat-tail{animation-duration:4s}
.cat-z{animation:cat-z 2.4s ease-out infinite}
@media (prefers-reduced-motion:reduce){.cat *{animation:none!important}}
`;

const CAT_W = 92;
const CAT_H = 64;
const CAT_WALK = 55;
const CAT_RUN = 150;
const CAT_GRAVITY = 1500;
const CAT_JUMP = 420;
const MEOWS = ["Meow!", "Mrrp?", "Purr…", "Mew 🐾", "Feed me 🐟", "Mrow!"];

export function PlayableCat({ reduce }) {
  const boxRef = useRef(null);
  const catRef = useRef(null);
  const scaleRef = useRef(0.85);
  const bubbleTimer = useRef(null);
  const actions = useRef({});
  const state = useRef({
    x: 0,
    y: 0,
    vy: 0,
    dir: 1,
    target: null,
    kind: "auto",
    speed: CAT_WALK,
    hold: 0,
    quietUntil: 0,
    sleeping: false,
    naps: 0,
    pose: reduce ? "sleep" : "idle",
    keys: { left: false, right: false },
  });

  const [scale, setScale] = useState(0.85);
  const [pose, setPose] = useState(reduce ? "sleep" : "idle");
  const [dir, setDir] = useState(1);
  const [bubble, setBubble] = useState("");
  const [treat, setTreat] = useState(null);
  const [hint, setHint] = useState(true);

  useEffect(() => {
    const box = boxRef.current;
    const el = catRef.current;
    if (!box || !el) return undefined;
    const s = state.current;

    const catW = () => CAT_W * scaleRef.current;
    const maxX = () => Math.max(0, box.clientWidth - catW() - 6);
    const apply = () => {
      el.style.transform = `translate3d(${s.x}px, ${-s.y}px, 0)`;
    };
    const say = (text, ms = 1500) => {
      setBubble(text);
      clearTimeout(bubbleTimer.current);
      bubbleTimer.current = setTimeout(() => setBubble(""), ms);
    };
    const wake = () => {
      s.sleeping = false;
      s.hold = 0;
    };
    const jump = () => {
      if (s.y > 0) return;
      s.vy = CAT_JUMP;
      wake();
    };
    const setPoseIf = (p) => {
      if (s.pose !== p) {
        s.pose = p;
        setPose(p);
      }
    };
    const measure = () => {
      const w = box.clientWidth;
      const ns = w < 640 ? 0.62 : w < 1100 ? 0.78 : 0.88;
      scaleRef.current = ns;
      setScale(ns);
      s.x = Math.min(s.x, maxX());
      apply();
    };

    measure();
    s.x = maxX() * (reduce ? 0.72 : 0.15);
    apply();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    const hintTimer = setTimeout(() => setHint(false), 12000);

    actions.current = {
      pet: () => {
        setHint(false);
        say(MEOWS[Math.floor(Math.random() * MEOWS.length)]);
        if (!reduce) {
          jump();
          s.quietUntil = performance.now() + 3500;
        }
      },
      feed: (px) => {
        if (reduce) return;
        setHint(false);
        s.target = Math.max(0, Math.min(maxX(), px - catW() / 2));
        s.kind = "treat";
        s.speed = CAT_RUN;
        s.quietUntil = performance.now() + 3500;
        wake();
        setTreat(px);
      },
    };

    const cleanups = [
      () => ro.disconnect(),
      () => clearTimeout(hintTimer),
      () => clearTimeout(bubbleTimer.current),
    ];

    if (!reduce) {
      let raf = 0;
      let last = performance.now();

      const tick = (now) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        let move = 0;
        let speed = 0;

        if (s.keys.left || s.keys.right) {
          move = s.keys.right ? 1 : -1;
          speed = CAT_RUN;
          s.target = null;
          s.quietUntil = now + 4000;
          wake();
        } else if (s.target !== null) {
          const dx = s.target - s.x;
          if (Math.abs(dx) < 4) {
            const kind = s.kind;
            s.target = null;
            if (kind === "treat") {
              setTreat(null);
              say("Nom nom 😸", 1600);
              s.hold = now + 1400;
            } else {
              s.naps += 1;
              s.hold = now + 1500 + Math.random() * 2000;
              if (s.naps % 3 === 0) {
                s.sleeping = true;
                s.hold = now + 6500;
              }
            }
          } else {
            move = Math.sign(dx);
            speed = s.speed;
          }
        } else if (now >= s.hold && now >= s.quietUntil) {
          s.sleeping = false;
          s.target = Math.random() * maxX();
          s.kind = "auto";
          s.speed = Math.random() < 0.25 ? CAT_RUN * 0.6 : CAT_WALK;
        }

        if (move) {
          s.x = Math.max(0, Math.min(maxX(), s.x + move * speed * dt));
          if (move !== s.dir) {
            s.dir = move;
            setDir(move);
          }
        }

        if (s.y > 0 || s.vy > 0) {
          s.y += s.vy * dt;
          s.vy -= CAT_GRAVITY * dt;
          if (s.y <= 0) {
            s.y = 0;
            s.vy = 0;
          }
        }

        setPoseIf(
          s.y > 0
            ? "jump"
            : move
              ? speed >= CAT_RUN - 1
                ? "run"
                : "walk"
              : s.sleeping
                ? "sleep"
                : "idle",
        );
        apply();
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);

      const onVisibility = () => {
        cancelAnimationFrame(raf);
        if (!document.hidden) {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        }
      };

      const isTyping = (t) =>
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.tagName === "SELECT" ||
          t.isContentEditable);

      const onKeyDown = (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
        const k = e.key;
        if (k === "ArrowLeft" || k === "a" || k === "A") {
          s.keys.left = true;
          setHint(false);
          e.preventDefault();
        } else if (k === "ArrowRight" || k === "d" || k === "D") {
          s.keys.right = true;
          setHint(false);
          e.preventDefault();
        } else if (k === " " || k === "ArrowUp" || k === "w" || k === "W") {
          const tag = e.target?.tagName;
          if (k === " " && (tag === "BUTTON" || tag === "A")) return;
          setHint(false);
          s.quietUntil = performance.now() + 3500;
          jump();
          e.preventDefault();
        }
      };
      const onKeyUp = (e) => {
        const k = e.key;
        if (k === "ArrowLeft" || k === "a" || k === "A") s.keys.left = false;
        if (k === "ArrowRight" || k === "d" || k === "D") s.keys.right = false;
      };
      const onBlur = () => {
        s.keys.left = false;
        s.keys.right = false;
      };

      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("blur", onBlur);
      document.addEventListener("visibilitychange", onVisibility);
      cleanups.push(() => {
        cancelAnimationFrame(raf);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("blur", onBlur);
        document.removeEventListener("visibilitychange", onVisibility);
      });
    }

    return () => cleanups.forEach((fn) => fn());
  }, [reduce]);

  const eyesClosed = pose === "sleep";

  return (
    <div
      ref={boxRef}
      role="group"
      aria-label="Mochi the cat. Arrow keys move, space jumps, click the floor to feed her."
      onPointerDown={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        actions.current.feed?.(e.clientX - r.left);
      }}
      className="absolute inset-x-0 bottom-0 z-20 h-[4.75rem] cursor-pointer select-none"
    >
      <style>{catCss}</style>

      <AnimatePresence>
        {treat !== null && (
          <motion.span
            key="treat"
            aria-hidden="true"
            initial={{ scale: 0, y: -30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 14 }}
            className="pointer-events-none absolute bottom-1.5 text-2xl leading-none"
            style={{ left: treat - 12 }}
          >
            🐟
          </motion.span>
        )}
      </AnimatePresence>

      {!reduce && (
        <div className="pointer-events-none absolute bottom-[4.9rem] left-1/2 hidden -translate-x-1/2 lg:block [@media(max-height:700px)]:!hidden">
          <AnimatePresence>
            {hint && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ delay: 2.2, duration: 0.5 }}
                className="whitespace-nowrap rounded-full border border-white/15 bg-[#05070C]/70 px-3.5 py-1.5 text-[11px] font-semibold text-white/80 backdrop-blur-md"
              >
                Meet Mochi · ← → move · Space jump · click the floor to feed 🐟
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <div
        ref={catRef}
        className="absolute bottom-1 left-0 will-change-transform"
        style={{ width: CAT_W * scale, height: CAT_H * scale }}
      >
        <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2">
          <AnimatePresence>
            {bubble && (
              <motion.div
                key={bubble}
                initial={{ opacity: 0, y: 6, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4 }}
                className="whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#0C1220] shadow-lg"
              >
                {bubble}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div
          onPointerDown={(e) => {
            e.stopPropagation();
            actions.current.pet?.();
          }}
          className="h-full w-full"
          style={{ transform: `scaleX(${dir})` }}
        >
          <svg
            viewBox={`0 0 ${CAT_W} ${CAT_H}`}
            className={`cat cat-${pose} h-full w-full overflow-visible`}
            aria-hidden="true"
          >
            <ellipse
              cx="44"
              cy="61"
              rx="30"
              ry="3.2"
              fill="#000"
              opacity="0.28"
            />

            <g className="cat-bob">
              {/* far legs */}
              <rect
                className="cat-leg leg-a"
                x="30"
                y="40"
                width="7"
                height="18"
                rx="3.5"
                fill="#D9822B"
              />
              <rect
                className="cat-leg leg-b"
                x="56"
                y="40"
                width="7"
                height="18"
                rx="3.5"
                fill="#D9822B"
              />

              {/* tail */}
              <path
                className="cat-tail"
                d="M18 36 C4 32 2 16 12 11"
                stroke="#E8903A"
                strokeWidth="6"
                strokeLinecap="round"
                fill="none"
              />

              {/* body */}
              <ellipse cx="40" cy="36" rx="24" ry="12" fill="#F5A04A" />
              <ellipse cx="42" cy="43" rx="16" ry="5.5" fill="#FFE7C2" />
              <path
                d="M30 25 q2 6 0 11"
                stroke="#D9822B"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M38 24 q2 6 0 12"
                stroke="#D9822B"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M46 25 q2 6 0 11"
                stroke="#D9822B"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />

              {/* near legs */}
              <rect
                className="cat-leg leg-b"
                x="22"
                y="40"
                width="7"
                height="18"
                rx="3.5"
                fill="#F5A04A"
              />
              <rect
                className="cat-leg leg-a"
                x="50"
                y="40"
                width="7"
                height="18"
                rx="3.5"
                fill="#F5A04A"
              />

              {/* head */}
              <polygon points="58,19 60,5 69,15" fill="#F5A04A" />
              <polygon points="70,14 79,5 81,20" fill="#F5A04A" />
              <polygon points="61,16 62,9 66,14" fill="#F9A8D4" />
              <polygon points="72,14 77,9 78,17" fill="#F9A8D4" />
              <circle cx="69" cy="26" r="12" fill="#F5A04A" />
              <ellipse cx="75" cy="31" rx="6.5" ry="4.6" fill="#FFE7C2" />

              {/* collar */}
              <path
                d="M58 30 Q62 38 71 37"
                stroke="#00AFC4"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="64" cy="37" r="2.2" fill="#FBBF24" />

              {/* face */}
              {eyesClosed ? (
                <g
                  stroke="#1F2937"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  fill="none"
                >
                  <path d="M63 24 q3 3 6 0" />
                  <path d="M72 24 q3 3 6 0" />
                </g>
              ) : (
                <g fill="#1F2937">
                  <ellipse
                    className="cat-eye"
                    cx="66"
                    cy="23.5"
                    rx="1.9"
                    ry="2.8"
                  />
                  <ellipse
                    className="cat-eye"
                    cx="75"
                    cy="23.5"
                    rx="1.9"
                    ry="2.8"
                  />
                  <circle cx="66.6" cy="22.4" r="0.7" fill="#fff" />
                  <circle cx="75.6" cy="22.4" r="0.7" fill="#fff" />
                </g>
              )}
              <path d="M78 28 l3 0 l-1.5 2 z" fill="#F472B6" />
              <path
                d="M79.5 30 q-1.5 2.4 -3.5 1.2 M79.5 30 q1.5 2.4 3.2 1.2"
                stroke="#7C2D12"
                strokeWidth="1"
                fill="none"
                strokeLinecap="round"
              />
              <g stroke="#fff" strokeWidth="0.7" opacity="0.7">
                <line x1="77" y1="31" x2="91" y2="28" />
                <line x1="77" y1="32" x2="91" y2="33" />
              </g>
            </g>

            {pose === "sleep" && (
              <g fill="#fff" fontWeight="700" fontSize="9">
                <text className="cat-z" x="80" y="10">
                  z
                </text>
                <text
                  className="cat-z"
                  x="86"
                  y="4"
                  style={{ animationDelay: "0.8s" }}
                >
                  Z
                </text>
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}
