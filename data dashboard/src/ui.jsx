// Shared UI primitives: palette, formatters, small reusable components.
// Exposed as window.UI for other view/component files to consume.

const PALETTE = {
  bg:        "#0b1c1f",
  panel:     "#11272b",
  panelHi:   "#163138",
  border:    "#1e3a40",
  text:      "#e2e8f0",
  textDim:   "#94a3b8",
  textFaint: "#64748b",
  teal:      "#5eead4",
  tealDeep:  "#0d9488",
  green:     "#86efac",
  amber:     "#fbbf24",
  rose:      "#fb7185",
  grid:      "#1e3a40",
};

const formatUSD = (v) => {
  if (v == null || isNaN(v)) return "—";
  if (Math.abs(v) >= 1e9) return "$" + (v / 1e9).toFixed(2) + "B";
  if (Math.abs(v) >= 1e6) return "$" + (v / 1e6).toFixed(2) + "M";
  if (Math.abs(v) >= 1e3) return "$" + (v / 1e3).toFixed(0) + "K";
  return "$" + Math.round(v);
};

const formatUSDExact = (v) => "$" + Math.round(v).toLocaleString();

const ChartTooltip = ({ active, payload, label, formatter }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-md border border-teal-700/50 bg-slate-900/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      {label !== undefined && (
        <div className="text-slate-100 font-medium mb-1">{label}</div>
      )}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-sm" style={{ background: p.color || p.fill }} />
          <span className="text-slate-300">{p.name}:</span>
          <span className="text-slate-100 font-mono">
            {formatter ? formatter(p.value, p) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const FilterPill = ({ label, value, onClear }) => (
  <div className="inline-flex items-center gap-1.5 rounded-full pill-active px-3 py-1 text-[11px] text-teal-50 transition-all hover:scale-[1.03]">
    <span className="text-teal-300/70">{label}</span>
    <span className="font-medium">{value}</span>
    <button
      onClick={onClear}
      className="ml-0.5 w-4 h-4 rounded-full bg-teal-500/20 hover:bg-teal-400/40 text-teal-100 leading-none flex items-center justify-center transition-colors"
      aria-label="Clear"
    >×</button>
  </div>
);

const Select = ({ value, onChange, options, label, placeholder = "All" }) => (
  <label className="flex flex-col gap-1.5 text-[10px] uppercase tracking-[0.12em] text-slate-400">
    {label}
    <div className="relative group">
      <select
        value={value || ""}
        onChange={(e) => onChange(e.target.value || null)}
        className="appearance-none w-full bg-slate-900/40 backdrop-blur border border-slate-700/60 hover:border-teal-500/60 focus:border-teal-400 outline-none rounded-lg px-3 py-2 pr-8 text-xs text-slate-100 transition-all cursor-pointer hover:bg-slate-900/60"
        style={{ boxShadow: value ? "inset 0 0 0 1px rgba(94,234,212,0.25)" : "none" }}
      >
        <option value="">{placeholder}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-[10px] group-hover:text-teal-300 transition-colors">▾</span>
    </div>
  </label>
);

// Custom dual-thumb year-range slider on a single track.
const YearRange = ({ years, value, onChange }) => {
  const yMin = years[0];
  const yMax = years[years.length - 1];
  const span = Math.max(1, yMax - yMin);
  const [lo, hi] = value;
  const trackRef = React.useRef(null);
  const [drag, setDrag] = React.useState(null); // 'lo' | 'hi' | null

  const pctOf = (y) => ((y - yMin) / span) * 100;

  const yearAtClientX = (clientX) => {
    const el = trackRef.current;
    if (!el) return lo;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return Math.round(yMin + pct * span);
  };

  React.useEffect(() => {
    if (!drag) return;
    const onMove = (e) => {
      const y = yearAtClientX(e.clientX);
      if (drag === "lo") onChange([Math.min(y, hi), hi]);
      else onChange([lo, Math.max(y, lo)]);
    };
    const onUp = () => setDrag(null);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [drag, lo, hi, onChange]);

  const startDrag = (which) => (e) => {
    e.preventDefault();
    setDrag(which);
  };

  const handleTrackClick = (e) => {
    if (drag) return;
    const y = yearAtClientX(e.clientX);
    if (Math.abs(y - lo) <= Math.abs(y - hi)) onChange([Math.min(y, hi), hi]);
    else onChange([lo, Math.max(y, lo)]);
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] uppercase tracking-wider text-slate-400">Time window</span>
        <span className="text-teal-300 font-mono text-[11px]">{lo}–{hi}</span>
      </div>
      <div className="relative h-7 select-none" style={{ paddingTop: 10 }}>
        <div
          ref={trackRef}
          onMouseDown={handleTrackClick}
          className="absolute left-0 right-0 h-1 rounded-full bg-slate-800 cursor-pointer"
          style={{ top: 13 }}
        >
          <div
            className="absolute h-1 rounded-full bg-teal-500/70"
            style={{ left: pctOf(lo) + "%", right: (100 - pctOf(hi)) + "%" }}
          />
          {years.map(y => (
            <div
              key={y}
              className="absolute"
              style={{ left: pctOf(y) + "%", top: -4, transform: "translateX(-50%)" }}
            >
              <div
                className="w-px h-2"
                style={{ background: y >= lo && y <= hi ? "#5eead4" : "#334155" }}
              />
            </div>
          ))}
          <div
            onMouseDown={startDrag("lo")}
            className="thumb-ring absolute w-3.5 h-3.5 rounded-full bg-teal-300 border-2 border-[#050f11]"
            style={{ left: pctOf(lo) + "%", top: -5, transform: "translateX(-50%)", cursor: "grab", zIndex: 2, boxShadow: "0 0 0 2px rgba(94, 234, 212, 0.25), 0 0 12px rgba(94, 234, 212, 0.5)" }}
            title={String(lo)}
          />
          <div
            onMouseDown={startDrag("hi")}
            className="thumb-ring absolute w-3.5 h-3.5 rounded-full bg-teal-300 border-2 border-[#050f11]"
            style={{ left: pctOf(hi) + "%", top: -5, transform: "translateX(-50%)", cursor: "grab", zIndex: 2, boxShadow: "0 0 0 2px rgba(94, 234, 212, 0.25), 0 0 12px rgba(94, 234, 212, 0.5)" }}
            title={String(hi)}
          />
        </div>
        <div className="absolute left-0 right-0 flex justify-between text-[9px] font-mono text-slate-500" style={{ top: 20 }}>
          {years.map(y => (
            <span key={y} style={{ color: y >= lo && y <= hi ? "#94a3b8" : undefined }}>{y}</span>
          ))}
        </div>
      </div>
    </div>
  );
};

const useAnimatedNumber = (target, duration = 700) => {
  const [val, setVal] = React.useState(target);
  const fromRef = React.useRef(target);
  const startRef = React.useRef(0);
  React.useEffect(() => {
    fromRef.current = val;
    startRef.current = performance.now();
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - startRef.current) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(fromRef.current + (target - fromRef.current) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return val;
};

const AnimatedNumber = ({ value, format }) => {
  const v = useAnimatedNumber(value);
  return <>{format ? format(v) : Math.round(v).toLocaleString()}</>;
};

const Spark = ({ data, color = "#5eead4", w = 80, h = 24 }) => {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * h;
    return [x, y];
  });
  const d = pts.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`)).join(" ");
  const lastPt = pts[pts.length - 1];
  return (
    <svg width={w} height={h} className="overflow-visible">
      <defs>
        <linearGradient id={`sparkfill-${color.slice(1)}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#sparkfill-${color.slice(1)})`} opacity="0.6" />
      <path d={d} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="spark" />
      <circle cx={lastPt[0]} cy={lastPt[1]} r="2" fill={color}>
        <animate attributeName="r" values="2;3.5;2" dur="2s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
};

window.UI = {
  PALETTE, formatUSD, formatUSDExact,
  ChartTooltip, FilterPill, Select, YearRange,
  AnimatedNumber, Spark,
};
