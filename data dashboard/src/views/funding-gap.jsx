// Funding-to-need ratio per sector. Underfunded → overfunded, sorted ascending.
const FundingGapView = ({ records, sectorNeed }) => {
  const { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
          Tooltip, ReferenceLine, Cell } = window.RC;
  const { PALETTE, formatUSD } = window.UI;

  const data = React.useMemo(() => {
    const totals = {};
    records.forEach(r => { totals[r.sector] = (totals[r.sector] || 0) + r.amount_usd; });
    const grandTotal = Object.values(totals).reduce((a, b) => a + b, 0) || 1;

    const needTotal = Object.values(sectorNeed).reduce((a, b) => a + b, 0);
    return Object.keys(sectorNeed).map(sector => {
      const actual = totals[sector] || 0;
      const actualShare = actual / grandTotal;
      const idealShare = sectorNeed[sector] / needTotal;
      const ratio = idealShare > 0 ? actualShare / idealShare : 0;
      return {
        sector,
        actual,
        actualShare: actualShare * 100,
        idealShare: idealShare * 100,
        ratio,
        need: sectorNeed[sector],
        gap: (actualShare - idealShare) * grandTotal,
      };
    }).sort((a, b) => a.ratio - b.ratio);
  }, [records, sectorNeed]);

  const barColor = (r) => {
    if (r < 0.6) return PALETTE.rose;
    if (r < 0.85) return PALETTE.amber;
    if (r < 1.15) return PALETTE.teal;
    return PALETTE.green;
  };

  const mostUnder = data[0];
  const mostOver = data[data.length - 1];

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-baseline justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Funding Gap by Sector</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">Funding-to-need ratio · 1.0 = aligned with need</p>
        </div>
        <div className="flex gap-3 text-[10px]">
          <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm" style={{ background: PALETTE.rose }} /><span className="text-slate-400">Underfunded</span></span>
          <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm" style={{ background: PALETTE.amber }} /><span className="text-slate-400">Below par</span></span>
          <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm" style={{ background: PALETTE.teal }} /><span className="text-slate-400">Aligned</span></span>
          <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm" style={{ background: PALETTE.green }} /><span className="text-slate-400">Overfunded</span></span>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 50, left: 8, bottom: 22 }}>
            <CartesianGrid stroke={PALETTE.grid} strokeDasharray="2 4" horizontal={false} />
            <XAxis
              type="number"
              domain={[0, dataMax => Math.max(2, Math.ceil(dataMax * 10) / 10)]}
              tick={{ fill: PALETTE.textDim, fontSize: 10, fontFamily: "JetBrains Mono, monospace" }}
              stroke={PALETTE.border}
              label={{ value: "Funding ÷ Need", position: "insideBottom", offset: -10, fill: PALETTE.textFaint, fontSize: 10 }}
            />
            <YAxis
              type="category" dataKey="sector"
              tick={{ fill: PALETTE.textDim, fontSize: 11 }}
              stroke={PALETTE.border}
              width={120}
            />
            <ReferenceLine x={1} stroke={PALETTE.teal} strokeDasharray="3 3" strokeOpacity={0.6}
              label={{ value: "parity", position: "top", fill: PALETTE.teal, fontSize: 10 }}
            />
            <Tooltip
              cursor={{ fill: "rgba(94, 234, 212, 0.06)" }}
              content={({ active, payload }) => {
                if (!active || !payload || !payload[0]) return null;
                const d = payload[0].payload;
                return (
                  <div className="rounded-md border border-teal-700/50 bg-slate-900/95 px-3 py-2 text-xs shadow-xl">
                    <div className="text-slate-100 font-medium mb-1">{d.sector}</div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px]">
                      <span className="text-slate-400">Funding/Need:</span>
                      <span className="font-mono text-slate-100" style={{ color: barColor(d.ratio) }}>{d.ratio.toFixed(2)}×</span>
                      <span className="text-slate-400">Need index:</span>
                      <span className="font-mono text-slate-100">{d.need}/100</span>
                      <span className="text-slate-400">Actual share:</span>
                      <span className="font-mono text-slate-100">{d.actualShare.toFixed(1)}%</span>
                      <span className="text-slate-400">Ideal share:</span>
                      <span className="font-mono text-slate-100">{d.idealShare.toFixed(1)}%</span>
                      <span className="text-slate-400">Total funding:</span>
                      <span className="font-mono text-slate-100">{formatUSD(d.actual)}</span>
                    </div>
                  </div>
                );
              }}
            />
            <Bar dataKey="ratio" name="Funding/Need" radius={[0, 3, 3, 0]} barSize={16}>
              {data.map((d, i) => <Cell key={i} fill={barColor(d.ratio)} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {mostUnder && mostOver && (
        <div className="grid grid-cols-2 gap-2 mt-2 text-[11px]">
          <div className="rounded-md border border-rose-900/40 bg-rose-950/30 px-2.5 py-1.5">
            <div className="text-rose-300/80 text-[10px] uppercase tracking-wider">Most underfunded</div>
            <div className="text-slate-100 font-medium">{mostUnder.sector}</div>
            <div className="text-rose-300 font-mono text-[10px]">{mostUnder.ratio.toFixed(2)}× · need {mostUnder.need}</div>
          </div>
          <div className="rounded-md border border-emerald-900/40 bg-emerald-950/30 px-2.5 py-1.5">
            <div className="text-emerald-300/80 text-[10px] uppercase tracking-wider">Most overfunded</div>
            <div className="text-slate-100 font-medium">{mostOver.sector}</div>
            <div className="text-emerald-300 font-mono text-[10px]">{mostOver.ratio.toFixed(2)}× · need {mostOver.need}</div>
          </div>
        </div>
      )}
    </div>
  );
};

window.FundingGapView = FundingGapView;
