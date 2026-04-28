// KPI strip across the top of the dashboard body.
const KPIs = ({ records }) => {
  const { formatUSD, AnimatedNumber, Spark } = window.UI;

  const total = records.reduce((s, r) => s + r.amount_usd, 0);
  const donors = new Set(records.map(r => r.funder)).size;
  const countries = new Set(records.map(r => r.country)).size;
  const avgGrant = records.length ? total / records.length : 0;

  const yearly = React.useMemo(() => {
    const m = {};
    records.forEach(r => { m[r.year] = (m[r.year] || 0) + r.amount_usd; });
    return Object.keys(m).sort().map(y => m[y]);
  }, [records]);

  const yearlyCount = React.useMemo(() => {
    const m = {};
    records.forEach(r => { m[r.year] = (m[r.year] || 0) + 1; });
    return Object.keys(m).sort().map(y => m[y]);
  }, [records]);

  const items = [
    { label: "Total funding",       value: total,           fmt: formatUSD,                                spark: yearly,      color: "#5eead4" },
    { label: "Transactions",        value: records.length,  fmt: (v) => Math.round(v).toLocaleString(),    spark: yearlyCount, color: "#86efac" },
    { label: "Active donors",       value: donors,          fmt: (v) => Math.round(v).toString(),                              color: "#a7f3d0" },
    { label: "Recipient countries", value: countries,       fmt: (v) => Math.round(v).toString(),                              color: "#67e8f9" },
    { label: "Avg grant size",      value: avgGrant,        fmt: formatUSD,                                                    color: "#fbbf24" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
      {items.map((it, i) => (
        <div
          key={it.label}
          className="kpi-card glass relative rounded-xl px-4 py-3 overflow-hidden"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div className="absolute -right-4 -top-4 w-16 h-16 rounded-full opacity-30 blur-2xl" style={{ background: it.color }} />
          <div className="flex items-start justify-between gap-2 relative">
            <div className="text-[10px] uppercase tracking-[0.12em] text-slate-400">{it.label}</div>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: it.color, boxShadow: `0 0 10px ${it.color}` }} />
          </div>
          <div className="mt-1.5 text-[20px] font-semibold text-slate-50 font-mono tracking-tight tabular-nums">
            <AnimatedNumber value={it.value} format={it.fmt} />
          </div>
          {it.spark && it.spark.length > 1 && (
            <div className="mt-1.5"><Spark data={it.spark} color={it.color} w={120} h={22} /></div>
          )}
        </div>
      ))}
    </div>
  );
};

window.KPIs = KPIs;
