// Sankey diagram component using d3-sankey
// Three columns: Donor → Sector → Country (filtered to top-N each tier)
const Sankey = ({ records, onNodeClick, selectedNode, formatUSD }) => {
  const svgRef = React.useRef(null);
  const [hover, setHover] = React.useState(null);
  const [size, setSize] = React.useState({ w: 800, h: 420 });

  React.useEffect(() => {
    const el = svgRef.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(entries => {
      for (const e of entries) {
        setSize({ w: Math.max(400, e.contentRect.width), h: Math.max(320, e.contentRect.height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build nodes/links from records
  const { nodes, links } = React.useMemo(() => {
    if (!records.length) return { nodes: [], links: [] };

    // Top 8 donors, top sectors (all 10), top 10 countries by amount
    const sumBy = (key) => {
      const m = {};
      records.forEach(r => { m[r[key]] = (m[r[key]] || 0) + r.amount_usd; });
      return m;
    };
    const topN = (m, n) =>
      Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);

    const topDonors = topN(sumBy("funder"), 8);
    const topSectors = topN(sumBy("sector"), 10);
    const topCountries = topN(sumBy("country"), 10);

    const filtered = records.filter(r =>
      topDonors.includes(r.funder) &&
      topSectors.includes(r.sector) &&
      topCountries.includes(r.country)
    );

    const nodeMap = new Map();
    const addNode = (name, tier) => {
      const key = tier + ":" + name;
      if (!nodeMap.has(key)) nodeMap.set(key, { name, tier, key, idx: nodeMap.size });
      return nodeMap.get(key).idx;
    };
    topDonors.forEach(d => addNode(d, 0));
    topSectors.forEach(s => addNode(s, 1));
    topCountries.forEach(c => addNode(c, 2));

    // Aggregate links donor→sector and sector→country
    const linkAgg = new Map();
    const addLink = (s, t, v) => {
      const k = s + "->" + t;
      linkAgg.set(k, (linkAgg.get(k) || 0) + v);
    };
    filtered.forEach(r => {
      const a = addNode(r.funder, 0);
      const b = addNode(r.sector, 1);
      const c = addNode(r.country, 2);
      addLink(a, b, r.amount_usd);
      addLink(b, c, r.amount_usd);
    });

    const linksArr = [];
    linkAgg.forEach((value, k) => {
      const [s, t] = k.split("->").map(Number);
      linksArr.push({ source: s, target: t, value });
    });

    return {
      nodes: Array.from(nodeMap.values()).map(n => ({ ...n })),
      links: linksArr,
    };
  }, [records]);

  // Run d3-sankey layout
  const layout = React.useMemo(() => {
    if (!nodes.length || !links.length || !window.d3 || !window.d3.sankey) {
      return null;
    }
    const sankeyGen = window.d3.sankey()
      .nodeId(d => d.idx)
      .nodeWidth(14)
      .nodePadding(10)
      .extent([[8, 8], [size.w - 120, size.h - 8]])
      .nodeAlign(window.d3.sankeyJustify);

    try {
      const graph = sankeyGen({
        nodes: nodes.map(n => ({ ...n })),
        links: links.map(l => ({ ...l })),
      });
      return graph;
    } catch (e) {
      return null;
    }
  }, [nodes, links, size]);

  if (!layout) {
    return (
      <div className="flex items-center justify-center h-full text-slate-500 text-sm">
        No flows match current filters
      </div>
    );
  }

  const tierColor = ["#5eead4", "#86efac", "#a7f3d0"];
  const tierColorDim = ["#134e4a", "#14532d", "#1e3a2e"];

  const isActive = (n) => {
    if (!selectedNode) return true;
    if (selectedNode.tier === n.tier && selectedNode.name === n.name) return true;
    // Show neighbors too
    return layout.links.some(l =>
      ((l.source.idx === n.idx && nodeMatchesSel(l.target)) ||
       (l.target.idx === n.idx && nodeMatchesSel(l.source)))
    );
  };
  const nodeMatchesSel = (n) =>
    selectedNode && selectedNode.tier === n.tier && selectedNode.name === n.name;

  const linkActive = (l) => {
    if (!selectedNode && !hover) return true;
    if (hover) {
      return l.source.idx === hover || l.target.idx === hover;
    }
    return nodeMatchesSel(l.source) || nodeMatchesSel(l.target);
  };

  return (
    <div className="relative w-full h-full">
      <svg ref={svgRef} width={size.w} height={size.h} className="block">
        <defs>
          {layout.links.map((l, i) => (
            <linearGradient key={"g" + i} id={"sg" + i} x1={l.source.x1} x2={l.target.x0} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={tierColor[l.source.tier]} stopOpacity="0.55" />
              <stop offset="100%" stopColor={tierColor[l.target.tier]} stopOpacity="0.55" />
            </linearGradient>
          ))}
        </defs>
        <g>
          {layout.links.map((l, i) => {
            const active = linkActive(l);
            return (
              <path
                key={"l" + i}
                d={window.d3.sankeyLinkHorizontal()(l)}
                fill="none"
                stroke={`url(#sg${i})`}
                strokeWidth={Math.max(1, l.width)}
                opacity={active ? 0.85 : 0.08}
                style={{ transition: "opacity 180ms" }}
                onMouseEnter={() => setHover(null)}
              />
            );
          })}
        </g>
        <g>
          {layout.nodes.map((n) => {
            const active = isActive(n);
            const sel = nodeMatchesSel(n);
            return (
              <g
                key={n.idx}
                transform={`translate(${n.x0},${n.y0})`}
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHover(n.idx)}
                onMouseLeave={() => setHover(null)}
                onClick={() => onNodeClick && onNodeClick(n)}
              >
                <rect
                  width={n.x1 - n.x0}
                  height={Math.max(2, n.y1 - n.y0)}
                  fill={active ? tierColor[n.tier] : tierColorDim[n.tier]}
                  stroke={sel ? "#f0fdf4" : "transparent"}
                  strokeWidth={sel ? 2 : 0}
                  rx="2"
                  style={{ transition: "fill 180ms" }}
                />
                <text
                  x={n.tier === 2 ? -6 : (n.x1 - n.x0) + 6}
                  y={(n.y1 - n.y0) / 2}
                  dy="0.35em"
                  textAnchor={n.tier === 2 ? "end" : "start"}
                  fill={active ? "#cbd5e1" : "#475569"}
                  fontSize="11"
                  fontFamily="Inter, sans-serif"
                  style={{ pointerEvents: "none", transition: "fill 180ms" }}
                >
                  {n.name}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      {hover !== null && layout.nodes[hover] && (
        <SankeyTooltip node={layout.nodes[hover]} formatUSD={formatUSD} />
      )}
    </div>
  );
};

const SankeyTooltip = ({ node, formatUSD }) => {
  const tierLabel = ["Donor", "Sector", "Country"][node.tier];
  return (
    <div
      className="absolute pointer-events-none rounded-md border border-teal-700/50 bg-slate-900/95 px-3 py-2 text-xs shadow-xl"
      style={{ left: node.x0 + 24, top: node.y0 - 4 }}
    >
      <div className="text-[10px] uppercase tracking-wider text-teal-400 mb-0.5">{tierLabel}</div>
      <div className="text-slate-100 font-medium">{node.name}</div>
      <div className="text-slate-300 mt-1 font-mono">{formatUSD(node.value)}</div>
      <div className="text-slate-500 mt-0.5">click to filter</div>
    </div>
  );
};

window.Sankey = Sankey;
