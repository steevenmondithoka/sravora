import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";

/* Put this file at: src/components/login/LoginFX.jsx
   Pure UI helpers — no auth or backend logic lives here. */

const fxCss = `
@keyframes fx-beam{from{transform:translate(-50%,-50%) rotate(0deg)}to{transform:translate(-50%,-50%) rotate(360deg)}}
@keyframes fx-ring{to{transform:rotate(360deg)}}
@keyframes fx-ripple{from{transform:scale(0);opacity:.45}to{transform:scale(1);opacity:0}}
.fx-beam{animation:fx-beam 7s linear infinite}
.fx-ring{animation:fx-ring 1.1s linear infinite}
.fx-ripple{animation:fx-ripple .65s ease-out forwards}
@media (prefers-reduced-motion:reduce){.fx-beam,.fx-ring,.fx-ripple{animation:none!important}}
`;

/* ════════════════════════════════════════════════════════════
   1. ENTRANCE CURTAIN — one orchestrated moment on page load
   ════════════════════════════════════════════════════════════ */
export function EntranceCurtain({ reduce }) {
  const [done, setDone] = useState(!!reduce);
  useEffect(() => {
    const t = setTimeout(() => setDone(true), 1500);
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
            <div className="relative flex h-20 w-20 items-center justify-center">
              <span className="fx-ring absolute inset-0 rounded-full border-2 border-transparent border-t-cyan border-r-electric" />
              <motion.span
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-electric to-cyan text-xl font-black text-white shadow-lg shadow-electric/40"
              >
                S
              </motion.span>
            </div>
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
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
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
