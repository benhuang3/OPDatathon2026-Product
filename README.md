# Global Philanthropy Atlas

A static, in-browser dashboard for exploring OECD private philanthropy flows: KPIs, trends, funding-vs-need gaps, donor archetype clusters, and a donor → sector → country Sankey.

The data is sourced from `OECD Dataset.xlsx` (sheet `complete_p4d3_df`) and pre-aggregated into `data dashboard/data.js`.

## Screenshots

Filter strip with KPI summary, plus the donor → sector → country Sankey:

![Dashboard overview](data%20dashboard/screenshots/dashboard-overview.png)

Time-window slider expanded with year ticks:

![Year selector](data%20dashboard/screenshots/year-fix.png)

> Screenshots were captured against the original mock dataset, so the totals shown (220 transactions, $243M, donors like "Kepler Family Foundation") differ from the current OECD-backed build. The UI, layout, and interaction model are unchanged.

## Requirements

- Python 3 (only used to serve the folder over HTTP)
- A modern browser (Chrome/Firefox/Safari)
- For regenerating data: Python 3 with `pandas` and `openpyxl`

There is no build step. React, Recharts, Babel-standalone, d3, and d3-sankey are loaded from CDN; JSX is compiled in the browser.

## Run

```bash
cd "data dashboard"
python3 -m http.server 8000
```

Then open <http://localhost:8000/Global%20Philanthropy%20Atlas.html>.

> Opening the HTML file directly via `file://` may work but is not recommended — some browsers block sibling-script loading over `file://`.

## Layout

```
OECD Dataset.xlsx              raw source (Excel, ~19 MB)
data dashboard/
  Global Philanthropy Atlas.html   entry point — orchestrates script load order
  data.js                          window.DASHBOARD_DATA (real, aggregated OECD data)
  kmeans.js                        donor feature extraction + k-means clustering
  dashboard.jsx                    root component, filter state, view composition
  sankey.jsx                       donor → sector → country flow
  src/
    ui.jsx                         shared primitives (PALETTE, formatUSD, FilterPill, …)
    kpis.jsx                       KPI strip
    tab-strip.jsx                  tab switcher
    recharts-bind.js               binds Recharts components onto window.RC
    views/
      funding-gap.jsx              sector funding vs. need
      trend.jsx                    time-series view
      cluster.jsx                  donor archetype scatter
```

All cross-file communication is via `window.*` globals — no ES modules. Script load order in the HTML matters (helpers before consumers, root last).

## Data shape

`window.DASHBOARD_DATA` exposes:

| field         | type                            | notes                                     |
| ------------- | ------------------------------- | ----------------------------------------- |
| `records`     | `Record[]`                      | per (donor, sector, country, year) aggregate |
| `regions`     | `{ [region]: string[] }`        | region → list of countries                |
| `sectors`     | `string[]`                      | OECD CRS sector labels                    |
| `sectorNeed`  | `{ [sector]: number }`          | heuristic 0–100 need score per sector     |
| `donors`      | `string[]`                      | top 40 donors by total disbursement       |
| `countries`   | `string[]`                      | flat list of recipient countries          |
| `years`       | `number[]`                      | 2020–2023                                 |

Each `Record`: `{ id, year, region, country, sector, funder, recipient, duration_months, amount_usd, need_index }`. Amounts are raw USD (deflated to 2023). Durations are integer months.

## Regenerating `data.js` from the Excel source

The current `data.js` was produced by aggregating `OECD Dataset.xlsx` to (donor, sector, country, year), filtering to the top 40 donors and dropping regional / "Bilateral, unspecified" recipients. To rebuild:

```bash
pip install pandas openpyxl
python3 scripts/build_data_js.py
```

Tunables inside the script:

- `TOP_DONORS` — how many donors to keep (default 40). Lower = smaller `data.js`, fewer dots.
- Minimum aggregate size (default $50k) — filters out tiny grant clusters.
- `NEED_MAP_RULES` — keyword-based 0–100 need score per sector.

## Notes & gotchas

- `data.js` is ~1.4 MB. The dashboard handles ~5–6k records comfortably; if you raise `TOP_DONORS` significantly, expect slower first-render.
- `kmeans.js` cluster labels (Specialist / Generalist / Endowment-Style / Rapid-Response) use percentile thresholds derived from the data, so they adapt if you change donor count or aggregation granularity.
- Sankey filters to top-N donors / sectors / countries before layout — small donors will not appear in the flow view.
- The `data dashboard.zip` snapshot at the repo root is an older single-file version; ignore it when editing.
