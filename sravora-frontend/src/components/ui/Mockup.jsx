const bar = "rounded bg-white/15";
const parts = {
  shop: (
    <div className="grid grid-cols-3 gap-3">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="rounded-lg border border-white/10 bg-navy p-2 shadow-sm"
        >
          <div className="h-14 rounded bg-gradient-to-br from-electric/30 to-cyan/20" />
          <div className={`${bar} mt-2 h-2 w-3/4`} />
          <div className="mt-1.5 h-2 w-1/3 rounded bg-cyan/60" />
        </div>
      ))}
    </div>
  ),
  table: (
    <div className="space-y-2">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-lg border border-white/10 bg-navy p-2.5 shadow-sm"
        >
          <div className="h-5 w-5 rounded-full bg-electric/30" />
          <div className={`${bar} h-2 flex-1`} />
          <div
            className={`h-2 w-12 rounded ${i % 3 ? "bg-cyan/60" : "bg-white/25"}`}
          />
        </div>
      ))}
    </div>
  ),
  learn: (
    <div className="grid grid-cols-[28%_1fr] gap-3">
      <div className="space-y-2 rounded-lg border border-white/10 bg-navy p-2.5 shadow-sm">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={`${bar} h-2`} />
        ))}
      </div>
      <div className="space-y-3">
        <div className="h-24 rounded-lg border border-white/10 bg-gradient-to-br from-electric/30 to-navy" />
        {[70, 45, 20].map((w) => (
          <div key={w} className="h-2 rounded bg-white/10">
            <div className="h-2 rounded bg-cyan" style={{ width: `${w}%` }} />
          </div>
        ))}
      </div>
    </div>
  ),
  cards: (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2 h-16 rounded-lg border border-white/10 bg-gradient-to-r from-electric/30 to-cyan/20" />
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-lg border border-white/10 bg-navy p-3 shadow-sm"
        >
          <div className={`${bar} h-2 w-2/3`} />
          <div className={`${bar} mt-2 h-2`} />
          <div className={`${bar} mt-1.5 h-2 w-4/5`} />
        </div>
      ))}
    </div>
  ),
};

export default function Mockup({ kind = "cards", className = "" }) {
  return (
    <div
      role="img"
      aria-label="Illustrative interface mockup, not a real screenshot"
      className={`overflow-hidden rounded-2xl border border-white/10 bg-ink shadow-soft ${className}`}
    >
      <div
        className="flex items-center gap-1.5 border-b border-white/10 bg-navy px-3 py-2.5"
        aria-hidden="true"
      >
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-2.5 w-2.5 rounded-full bg-white/20" />
        ))}
        <span className="ml-3 h-3 w-1/3 rounded bg-white/10" />
      </div>
      <div className="p-4" aria-hidden="true">
        {parts[kind] || parts.cards}
      </div>
    </div>
  );
}
