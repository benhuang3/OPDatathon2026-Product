# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

All source lives under `data dashboard/` (note the space in the directory name — quote paths in shell commands). The repo also ships a `data dashboard.zip` snapshot of an earlier single-file version; ignore the zip when editing.

## Running the dashboard

There is no build step, package.json, or test suite. The app is a static React-in-the-browser dashboard — open `data dashboard/Global Philanthropy Atlas.html` directly, or serve the folder over HTTP for cleaner relative-path loading:

```bash
cd "data dashboard" && python3 -m http.server 8000
# then open http://localhost:8000/Global%20Philanthropy%20Atlas.html
```

React, ReactDOM, Babel-standalone, Recharts, d3, and d3-sankey are all loaded from CDN. JSX files are compiled in the browser via `<script type="text/babel">` — there is no transpile step locally.

## Architecture

The HTML file is the entry point and orchestrates a deliberate script-tag load order. Each file attaches its exports to `window.*`; later files consume them.

1. `data.js` — synthesizes a ~220-record mock OECD-style philanthropy dataset (donor/sector/country/year/amount/duration/need_index) using a seeded RNG, exposed on `window.DASHBOARD_DATA`. Donor profiles in `DONORS` are intentionally biased (specialists, generalists, rapid-response, endowment-style) so clustering produces meaningful groups.
2. `kmeans.js` — exposes `window.KMEANS` with `donorFeatures`, `standardize`, `kmeans` (k-means++ init), `project2D` (variance-ranked 2D projection, not true PCA), and `labelClusters` (heuristic naming from aggregate HHI / breadth / avg grant / avg duration).
3. `src/recharts-bind.js` — defines `window.RC = {}` and `window.bindRecharts()`, which copies the Recharts components off `window.Recharts` after the CDN has loaded.
4. `src/ui.jsx` — exposes `window.UI` with shared primitives: `PALETTE`, `formatUSD`, `formatUSDExact`, `ChartTooltip`, `FilterPill`, `Select`, `YearRange`, `AnimatedNumber`, `Spark`.
5. `src/kpis.jsx`, `src/tab-strip.jsx` — `window.KPIs`, `window.TabStrip`.
6. `src/views/funding-gap.jsx`, `trend.jsx`, `cluster.jsx` — `window.FundingGapView`, `window.TrendView`, `window.ClusterView`.
7. `sankey.jsx` — `window.Sankey`, a 3-tier donor → sector → country flow built with `d3-sankey`. Filters to top-N nodes per tier before laying out.
8. `dashboard.jsx` — `window.Dashboard`, the root component. Holds filter state (year range, region, country, sector, donor), derives `filtered` records, composes the KPI strip, tab strip, and view panels.

The inline bootstrap polls (`setTimeout(start, 50)`) until `window.Recharts`, `window.Dashboard`, `window.d3`, and `window.d3.sankey` are all present, then calls `window.bindRecharts()` before mounting. Because `window.Dashboard` is set last, its presence implies every upstream `window.*` global is also ready — that's the readiness gate. If you add a new top-level dependency the bootstrap should wait on, extend the check.

### Cross-file contracts

- All cross-file communication is via `window.*`. There are no ES modules or imports. A new JSX/JS file must attach to `window` and be added to the `<script>` list in the HTML — order matters (helpers before consumers, root last).
- **Recharts components are not available at parse time.** They live on `window.RC` only after `bindRecharts()` runs. Each view destructures from `window.RC` *inside its component function body* (e.g. `const { BarChart, Bar, ... } = window.RC;`), not at file top level. Same pattern for `window.UI` helpers consumed by views.
- **The root composes by alias, not by JSX member expression.** `dashboard.jsx` does `const Sankey = window.Sankey; const KPIs = window.KPIs; ...` at the top of the function and renders `<Sankey ...>`. Avoid `<window.Sankey>` in JSX — the lowercase namespace makes Babel emit a string element, which silently breaks rendering.
- **Sankey ↔ filter round-trip:** clicking a Sankey node calls `onNodeClick`, which sets the corresponding Dashboard filter (`donor` / `sector` / `country`); `selectedNode` is recomputed from those filters and passed back into `<Sankey>`. Preserve this on either side.
- `kmeans.js` feature vector order is `[hhi, breadth, log(avgGrant+1), avgDur]`; `labelClusters` reads stats off the same `donorFeatures` shape. Keep these in sync if you add features.

## Conventions

- Styling is Tailwind (CDN) plus a hand-rolled CSS block in the HTML (`.glass`, `.panel`, `.aurora`, animations like `fadeUp`, `kpiPop`, `shimmer`). Reuse those classes rather than inlining new gradients/animations.
- Color tokens live in `window.UI.PALETTE`; chart colors should pull from there for consistency.
- Money formatting goes through `window.UI.formatUSD` / `formatUSDExact` — don't reinvent.
