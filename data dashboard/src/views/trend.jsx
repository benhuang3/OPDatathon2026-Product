// Annual sector funding trend (top 5 sectors by total).
const TrendView = ({ records, sectors, selectedSector }) => {
  const { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid,
          Tooltip, Legend } = window.RC;
  const { PALETTE, ChartTooltip, formatUSD } = window.UI;

  const data = React.useMemo(() => {
    const years = [...new Set(records.map(r => r.year))].sort();
    return years.map(y => {
      const row = { year: y };
      sectors.forEach(s => row[s] = 0);
      records.filter(r => r.year === y).forEach(r => { row[r.sector] += r.amount_usd; });
      return row;
    });
  }, [records, sectors]);

  // Top 5 by total; pin selectedSector if not already in top.
  const topSectors = React.useMemo(() => {
    const totals = {};
    records.forEach(r => { totals[r.sector] = (totals[r.sector] || 0) + r.amount_usd; });
    const top = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]);
    if (selectedSector && !top.includes(selectedSector)) return [selectedSector, ...top.slice(0, 4)];
    return top;
  }, [records, selectedSector]);

  const colors = [PALETTE.teal, PALETTE.green, PALETTE.amber, "#67e8f9", "#a78bfa"];

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-baseline justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Sector Funding Over Time</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">Top 5 sectors · annual total (USD)</p>
        </div>
      </div>
      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 16, left: 4, bottom: 22 }}>
            <CartesianGrid stroke={PALETTE.grid} strokeDasharray="2 4" />
            <XAxis dataKey="year" tick={{ fill: PALETTE.textDim, fontSize: 10, fontFamily: "JetBrains Mono, monospace" }}
              stroke={PALETTE.border}
              label={{ value: "Year", position: "insideBottom", offset: -10, fill: PALETTE.textFaint, fontSize: 10 }} />
            <YAxis tick={{ fill: PALETTE.textDim, fontSize: 10, fontFamily: "JetBrains Mono, monospace" }}
              stroke={PALETTE.border}
              tickFormatter={formatUSD}
              label={{ value: "USD", angle: -90, position: "insideLeft", fill: PALETTE.textFaint, fontSize: 10 }} />
            <Tooltip content={<ChartTooltip formatter={formatUSD} />} />
            <Legend wrapperStyle={{ fontSize: 10, paddingTop: 4 }} iconSize={8} iconType="line" />
            {topSectors.map((s, i) => (
              <Line
                key={s} type="monotone" dataKey={s}
                stroke={colors[i]}
                strokeWidth={selectedSector === s ? 3 : 1.6}
                strokeOpacity={selectedSector && selectedSector !== s ? 0.25 : 1}
                dot={{ r: 2.5, fill: colors[i], strokeWidth: 0 }}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

window.TrendView = TrendView;
