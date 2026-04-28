// Root Dashboard: holds filter state, derives the filtered record set,
// and composes the KPI strip, tab strip, and view panels.
const Dashboard = () => {
  const { FilterPill, Select, YearRange, formatUSD } = window.UI;
  const Sankey = window.Sankey;
  const FundingGapView = window.FundingGapView;
  const TrendView = window.TrendView;
  const ClusterView = window.ClusterView;
  const KPIs = window.KPIs;
  const TabStrip = window.TabStrip;
  const D = window.DASHBOARD_DATA;

  const [years, setYears] = React.useState([D.years[0], D.years[D.years.length - 1]]);
  const [region, setRegion] = React.useState(null);
  const [country, setCountry] = React.useState(null);
  const [sector, setSector] = React.useState(null);
  const [donor, setDonor] = React.useState(null);
  const [tab, setTab] = React.useState("overview");

  const filtered = React.useMemo(() => {
    return D.records.filter(r =>
      r.year >= years[0] && r.year <= years[1] &&
      (!region || r.region === region) &&
      (!country || r.country === country) &&
      (!sector || r.sector === sector) &&
      (!donor || r.funder === donor)
    );
  }, [D.records, years, region, country, sector, donor]);

  const countriesForRegion = region ? D.regions[region] : D.countries;

  const handleSankeyClick = (n) => {
    if (n.tier === 0) setDonor(donor === n.name ? null : n.name);
    else if (n.tier === 1) setSector(sector === n.name ? null : n.name);
    else if (n.tier === 2) setCountry(country === n.name ? null : n.name);
  };

  const selectedNode = donor ? { tier: 0, name: donor } :
                       sector ? { tier: 1, name: sector } :
                       country ? { tier: 2, name: country } : null;

  const clearAll = () => {
    setRegion(null); setCountry(null); setSector(null); setDonor(null);
    setYears([D.years[0], D.years[D.years.length - 1]]);
  };

  const anyFilter = region || country || sector || donor ||
    years[0] !== D.years[0] || years[1] !== D.years[D.years.length - 1];

  const sankeyPanel = (
    <section className="panel glass glass-hover p-5 flex flex-col" style={{ minHeight: 520 }}>
      <div className="flex items-baseline justify-between mb-3">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-50 tracking-wide">Donor → Sector → Country Flows</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">Top donors, sectors, recipient countries · click any node to filter</p>
        </div>
        <div className="flex gap-3 text-[10px] text-slate-400">
          <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm" style={{ background: "#5eead4", boxShadow: "0 0 6px #5eead4" }} />Donor</span>
          <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm" style={{ background: "#86efac", boxShadow: "0 0 6px #86efac" }} />Sector</span>
          <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm" style={{ background: "#a7f3d0", boxShadow: "0 0 6px #a7f3d0" }} />Country</span>
        </div>
      </div>
      <div className="flex-1 min-h-0">
        <Sankey records={filtered} onNodeClick={handleSankeyClick} selectedNode={selectedNode} formatUSD={formatUSD} />
      </div>
    </section>
  );
  const gapPanel = (
    <section className="panel glass glass-hover p-5 flex flex-col" style={{ minHeight: 520 }}>
      <FundingGapView records={filtered} sectorNeed={D.sectorNeed} />
    </section>
  );
  const trendPanel = (
    <section className="panel glass glass-hover p-5 flex flex-col" style={{ minHeight: 380 }}>
      <TrendView records={filtered} sectors={D.sectors} selectedSector={sector} />
    </section>
  );
  const clusterPanel = (
    <section className="panel glass glass-hover p-5 flex flex-col" style={{ minHeight: 520 }}>
      <ClusterView records={filtered} selectedDonor={donor} onSelectDonor={setDonor} />
    </section>
  );

  let body = null;
  if (tab === "overview") {
    body = (
      <div key="overview" className="grid grid-cols-12 gap-4 mt-4">
        <div className="col-span-12 lg:col-span-8 panel-enter" style={{ animationDelay: "0ms" }}>{sankeyPanel}</div>
        <div className="col-span-12 lg:col-span-4 panel-enter" style={{ animationDelay: "80ms" }}>{gapPanel}</div>
        <div className="col-span-12 lg:col-span-7 panel-enter" style={{ animationDelay: "160ms" }}>{clusterPanel}</div>
        <div className="col-span-12 lg:col-span-5 panel-enter" style={{ animationDelay: "240ms" }}>{trendPanel}</div>
      </div>
    );
  } else if (tab === "gap") {
    body = (
      <div key="gap" className="grid grid-cols-12 gap-4 mt-4">
        <div className="col-span-12 lg:col-span-7 panel-enter">{gapPanel}</div>
        <div className="col-span-12 lg:col-span-5 panel-enter" style={{ animationDelay: "80ms" }}>{trendPanel}</div>
      </div>
    );
  } else if (tab === "flows") {
    body = <div key="flows" className="mt-4 panel-enter">{sankeyPanel}</div>;
  } else if (tab === "archetypes") {
    body = <div key="archetypes" className="mt-4 panel-enter">{clusterPanel}</div>;
  }

  return (
    <div className="min-h-screen text-slate-200 relative" style={{ fontFamily: "Inter, sans-serif" }}>
      <div className="aurora" />
      <div className="relative z-10">
      <header className="border-b border-slate-800/40 backdrop-blur-md" style={{ background: "rgba(5, 15, 17, 0.55)" }}>
        <div className="max-w-[1600px] mx-auto px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-9 h-9 rounded-xl border border-teal-400/30 bg-gradient-to-br from-teal-500/20 to-purple-500/10 grid place-items-center overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-teal-400/30 to-transparent animate-pulse" style={{ animationDuration: "3s" }} />
              <div className="relative w-3.5 h-3.5 rounded-md bg-teal-300/90 shadow-[0_0_12px_#5eead4]" />
            </div>
            <div>
              <h1 className="text-[14px] font-semibold tracking-wide shimmer-text">Global Philanthropy Atlas</h1>
              <p className="text-[10.5px] text-slate-500 -mt-0.5">OECD Funding Repository · {D.records.length.toLocaleString()} transactions · 2018–2024</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-ring" />
              <span className="text-emerald-200">Live</span>
            </span>
            <span className="font-mono text-slate-500">v2.4.0</span>
          </div>
        </div>
      </header>

      <div className="border-b border-slate-800/40 backdrop-blur-md" style={{ background: "rgba(5, 15, 17, 0.45)" }}>
        <div className="max-w-[1600px] mx-auto px-5 py-3.5">
          <div className="grid grid-cols-12 gap-3 items-end">
            <div className="col-span-3"><YearRange years={D.years} value={years} onChange={setYears} /></div>
            <div className="col-span-2"><Select label="Region" value={region} onChange={(v) => { setRegion(v); setCountry(null); }} options={Object.keys(D.regions)} /></div>
            <div className="col-span-2"><Select label="Country" value={country} onChange={setCountry} options={countriesForRegion} /></div>
            <div className="col-span-2"><Select label="Sector" value={sector} onChange={setSector} options={D.sectors} /></div>
            <div className="col-span-2"><Select label="Donor" value={donor} onChange={setDonor} options={D.donors} /></div>
            <div className="col-span-1 flex justify-end">
              <button
                onClick={clearAll}
                disabled={!anyFilter}
                className={"btn-shine text-[10.5px] uppercase tracking-[0.12em] px-3 py-2 rounded-lg border transition-all " +
                  (anyFilter
                    ? "border-teal-400/40 text-teal-100 hover:bg-teal-500/10 hover:border-teal-300/60 cursor-pointer hover:scale-[1.04]"
                    : "border-slate-800 text-slate-600 cursor-not-allowed")}
              >Reset</button>
            </div>
          </div>

          {anyFilter && (
            <div className="flex flex-wrap gap-1.5 mt-3 panel-enter">
              {region && <FilterPill label="Region" value={region} onClear={() => { setRegion(null); setCountry(null); }} />}
              {country && <FilterPill label="Country" value={country} onClear={() => setCountry(null)} />}
              {sector && <FilterPill label="Sector" value={sector} onClear={() => setSector(null)} />}
              {donor && <FilterPill label="Donor" value={donor} onClear={() => setDonor(null)} />}
              <span className="text-[11px] text-slate-500 ml-1 self-center font-mono">
                {filtered.length.toLocaleString()} of {D.records.length.toLocaleString()} records
              </span>
            </div>
          )}
        </div>
      </div>

      <TabStrip
        active={tab}
        onChange={setTab}
        recordCount={filtered.length}
        tabs={[
          { id: "overview",   label: "Overview",         hint: "all views" },
          { id: "gap",        label: "Funding Gap",      hint: "01" },
          { id: "flows",      label: "Donor → Country",  hint: "02" },
          { id: "archetypes", label: "Donor Archetypes", hint: "03" },
        ]}
      />

      <main className="max-w-[1600px] mx-auto px-5 py-4">
        <KPIs records={filtered} />
        {body}
        <footer className="mt-6 pb-4 text-[10px] text-slate-600 flex justify-between">
          <span>Data: OECD International Funding Repository (synthetic mock for demo) · Need index 0–100 from external benchmark.</span>
          <span className="font-mono">Built for policy & program staff · Apr 2026</span>
        </footer>
      </main>
      </div>
    </div>
  );
};

window.Dashboard = Dashboard;
