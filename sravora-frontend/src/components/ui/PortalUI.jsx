import { Sparkles } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

/** Welcome banner shown at the top of every dashboard's Overview tab. */
export function PortalHero({ subtitle, children }) {
  const { user } = useAuth();
  const first = user?.fullName?.split(" ")[0] || "there";
  return (
    <section className="portal-fade relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#16204a] via-[#0b1226] to-[#06323a] p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-electric/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-cyan/20 blur-3xl" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white/80">
            <Sparkles className="h-3 w-3 text-cyan" aria-hidden="true" />
            {greeting()}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Welcome back, <span className="text-gradient">{first}</span>
          </h2>
          {subtitle && (
            <p className="mt-1.5 max-w-xl text-sm text-white/65">{subtitle}</p>
          )}
        </div>
        {children && <div className="shrink-0">{children}</div>}
      </div>
    </section>
  );
}

/** Circular progress indicator. */
export function ProgressRing({ value = 0, size = 96, stroke = 9, label }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label || "Progress"} ${pct}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="pr-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#526BFF" />
            <stop offset="100%" stopColor="#00AFC4" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#pr-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * pct) / 100}
          style={{ transition: "stroke-dashoffset .8s ease" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-lg font-extrabold">
        {pct}%
      </span>
    </div>
  );
}

/** Stat tile with optional icon. */
export function StatCard({ label, value, icon: Icon, tone = "electric" }) {
  const tones = {
    electric: "from-electric/25 to-electric/5 text-electric",
    cyan: "from-cyan/25 to-cyan/5 text-cyan",
    amber: "from-amber-400/25 to-amber-400/5 text-amber-300",
    rose: "from-rose-400/25 to-rose-400/5 text-rose-300",
  };
  return (
    <div className="portal-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="portal-stat-label">{label}</p>
          <p className="portal-stat-value">{value}</p>
        </div>
        {Icon && (
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tones[tone] || tones.electric}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
      </div>
    </div>
  );
}
