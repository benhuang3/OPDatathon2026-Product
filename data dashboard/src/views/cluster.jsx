// Donor archetype scatter (k-means over [hhi, breadth, log(avgGrant), avgDur]).
const ClusterView = ({ records, selectedDonor, onSelectDonor }) => {
  const { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis,
          CartesianGrid, Tooltip, Cell } = window.RC;
  const { PALETTE, formatUSD } = window.UI;

  const result = React.useMemo(() => {
    const features = window.KMEANS.donorFeatures(records);
    if (features.length < 2) return null;

    const k = Math.min(4, features.length);
    const matrix = features.map(f => [f.hhi, f.breadth, Math.log(f.avgGrant + 1), f.avgDur]);
    const std = window.KMEANS.standardize(matrix);
    const { assignments } = window.KMEANS.kmeans(std, k);
    const proj = window.KMEANS.project2D(std);
    const labels = window.KMEANS.labelClusters(features, assignments, k);

    return features.map((f, i) => ({
      ...f,
      x: proj[i][0],
      y: proj[i][1],
      cluster: assignments[i],
      label: labels[assignments[i]],
    }));
  }, [records]);

  const clusterColors = [PALETTE.teal, PALETTE.green, PALETTE.amber, "#a78bfa"];

  if (!result) {
    return <div className="flex items-center justify-center h-full text-sm text-slate-500">Need more data to cluster</div>;
  }

  const byCluster = {};
  result.forEach(d => {
    if (!byCluster[d.cluster]) byCluster[d.cluster] = { label: d.label, items: [] };
    byCluster[d.cluster].items.push(d);
  });

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-baseline justify-between mb-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Donor Archetypes</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">k-means · sector concentration · breadth · grant size · duration</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1 mb-1 text-[10px]">
        {Object.entries(byCluster).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1.5">
            <i className="w-2 h-2 rounded-full" style={{ background: clusterColors[k] }} />
            <span className="text-slate-300">{v.label}</span>
            <span className="text-slate-500 font-mono">({v.items.length})</span>
          </span>
        ))}
      </div>

      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 16, left: 4, bottom: 22 }}>
            <CartesianGrid stroke={PALETTE.grid} strokeDasharray="2 4" />
            <XAxis
              type="number" dataKey="x" name="Profile dim 1"
              tick={{ fill: PALETTE.textDim, fontSize: 10, fontFamily: "JetBrains Mono, monospace" }}
              stroke={PALETTE.border}
              label={{ value: "← broad / generalist     focus dim 1     specialist →", position: "insideBottom", offset: -10, fill: PALETTE.textFaint, fontSize: 10 }}
            />
            <YAxis
              type="number" dataKey="y" name="Profile dim 2"
              tick={{ fill: PALETTE.textDim, fontSize: 10, fontFamily: "JetBrains Mono, monospace" }}
              stroke={PALETTE.border}
              label={{ value: "scale dim 2", angle: -90, position: "insideLeft", fill: PALETTE.textFaint, fontSize: 10 }}
            />
            <ZAxis type="number" dataKey="total" range={[60, 600]} />
            <Tooltip
              cursor={{ stroke: PALETTE.teal, strokeOpacity: 0.3 }}
              content={({ active, payload }) => {
                if (!active || !payload || !payload[0]) return null;
                const d = payload[0].payload;
                return (
                  <div className="rounded-md border border-teal-700/50 bg-slate-900/95 px-3 py-2 text-xs shadow-xl">
                    <div className="text-slate-100 font-medium">{d.donor}</div>
                    <div className="text-[10px] text-teal-400 mb-1">{d.label}</div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px]">
                      <span className="text-slate-400">Total funding:</span><span className="font-mono text-slate-100">{formatUSD(d.total)}</span>
                      <span className="text-slate-400">Grants:</span><span className="font-mono text-slate-100">{d.n}</span>
                      <span className="text-slate-400">Avg grant:</span><span className="font-mono text-slate-100">{formatUSD(d.avgGrant)}</span>
                      <span className="text-slate-400">Avg duration:</span><span className="font-mono text-slate-100">{d.avgDur.toFixed(0)} mo</span>
                      <span className="text-slate-400">Sector HHI:</span><span className="font-mono text-slate-100">{d.hhi.toFixed(2)}</span>
                      <span className="text-slate-400">Countries:</span><span className="font-mono text-slate-100">{d.breadth}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">click to filter</div>
                  </div>
                );
              }}
            />
            {Object.entries(byCluster).map(([k, v]) => (
              <Scatter
                key={k}
                name={v.label}
                data={v.items}
                fill={clusterColors[k]}
                onClick={(d) => onSelectDonor && onSelectDonor(d.donor)}
                cursor="pointer"
              >
                {v.items.map((d, i) => (
                  <Cell
                    key={i}
                    fillOpacity={selectedDonor && selectedDonor !== d.donor ? 0.18 : 0.85}
                    stroke={selectedDonor === d.donor ? "#f0fdf4" : "transparent"}
                    strokeWidth={selectedDonor === d.donor ? 2 : 0}
                  />
                ))}
              </Scatter>
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

window.ClusterView = ClusterView;
