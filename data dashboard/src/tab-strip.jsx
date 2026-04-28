// Tab strip with sliding pill indicator.
const TabStrip = ({ active, onChange, tabs, recordCount }) => {
  const { AnimatedNumber } = window.UI;
  const refs = React.useRef({});
  const [pill, setPill] = React.useState({ left: 0, width: 0, ready: false });

  React.useLayoutEffect(() => {
    const el = refs.current[active];
    if (!el) return;
    const parent = el.parentElement;
    const pRect = parent.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setPill({ left: r.left - pRect.left, width: r.width, ready: true });
  }, [active]);

  return (
    <div className="border-b border-slate-800/60 backdrop-blur-md sticky top-0 z-20" style={{ background: "rgba(5, 15, 17, 0.78)" }}>
      <div className="max-w-[1600px] mx-auto px-5 flex items-stretch">
        <div className="relative flex items-end gap-0">
          {pill.ready && (
            <div
              className="tab-ind absolute bottom-0 h-[34px] rounded-lg pointer-events-none"
              style={{
                left: pill.left,
                width: pill.width,
                background: "linear-gradient(180deg, rgba(94,234,212,0.16), rgba(94,234,212,0.04))",
                boxShadow: "inset 0 0 0 1px rgba(94,234,212,0.30), 0 8px 24px -8px rgba(94,234,212,0.35)",
                transform: "translateY(-8px)",
              }}
            />
          )}
          {tabs.map(t => {
            const isActive = active === t.id;
            return (
              <button
                key={t.id}
                ref={(el) => (refs.current[t.id] = el)}
                onClick={() => onChange(t.id)}
                className={"tab-btn relative z-10 px-4 py-3 text-[12.5px] flex items-center gap-2 " +
                  (isActive ? "text-teal-100" : "text-slate-400 hover:text-slate-100")}
              >
                <span
                  className={"w-1.5 h-1.5 rounded-full transition-all " +
                    (isActive ? "bg-teal-300 shadow-[0_0_10px_#5eead4]" : "bg-slate-700")}
                />
                <span className="font-medium tracking-wide">{t.label}</span>
                <span className="text-[10px] font-mono text-slate-600">{t.hint}</span>
              </button>
            );
          })}
        </div>
        <div className="ml-auto py-3 text-[10px] font-mono text-slate-500 flex items-center gap-2">
          <span className="w-1 h-1 rounded-full bg-emerald-400 pulse-ring" />
          <AnimatedNumber value={recordCount} /> records
        </div>
      </div>
    </div>
  );
};

window.TabStrip = TabStrip;
