"""Convert OECD Dataset.xlsx into data dashboard/data.js (real-data swap).

Output preserves the contract documented in /tmp/dashboard_contract.md:
- window.DASHBOARD_DATA.records[]: {id, year, region, country, sector, funder, recipient, duration_months, amount_usd, need_index}
- regions, sectors, sectorNeed, donors, countries, years
"""
import json
import re
import pandas as pd
import numpy as np
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
XLSX = str(REPO / "OECD Dataset.xlsx")
OUT  = str(REPO / "data dashboard" / "data.js")

# --- Load ---
df = pd.read_excel(XLSX, sheet_name="complete_p4d3_df", engine="openpyxl")
print(f"loaded {len(df):,} rows, {len(df.columns)} cols")

# --- Clean amount (millions, deflated USD) ---
df = df.dropna(subset=["usd_disbursements_defl", "organization_name", "sector_description", "country", "year", "region_macro"])
df["amount_musd"] = df["usd_disbursements_defl"].astype(float)
df = df[df["amount_musd"] > 0]

# --- Drop regional / unspecified recipients (we want country-level dots only) ---
mask_regional = df["country"].str.contains("regional", case=False, na=False)
mask_unspec   = df["country"].str.contains("unspecified|bilateral", case=False, na=False)
df = df[~(mask_regional | mask_unspec)]

# --- Drop multi-region composites; keep clean continents ---
clean_macros = {"Africa", "America", "Asia", "Europe", "Middle East", "Oceania"}
df = df[df["region_macro"].isin(clean_macros)]
# Rename Africa->Sub-Saharan? No, keep as-is for honesty. Just normalize America-> "Americas"
df["region_macro"] = df["region_macro"].replace({"America": "Americas"})

# --- Year as int (some rows have ranges like "2020-2023" — drop those) ---
df["year"] = pd.to_numeric(df["year"], errors="coerce")
df = df.dropna(subset=["year"])
df["year"] = df["year"].astype(int)
df = df[df["year"].between(2020, 2023)]

# --- Parse expected_duration (e.g. "2021 - 2024") -> months; impute median for nulls ---
def parse_dur(s):
    if pd.isna(s): return np.nan
    m = re.search(r"(\d{4})\s*[-–]\s*(\d{4})", str(s))
    if not m: return np.nan
    a, b = int(m.group(1)), int(m.group(2))
    if b < a or b - a > 20: return np.nan
    return (b - a + 1) * 12

df["dur_months"] = df["expected_duration"].apply(parse_dur)
median_dur = int(df["dur_months"].median(skipna=True)) if df["dur_months"].notna().any() else 36
print(f"median duration: {median_dur} months")

# --- Filter to top N donors by total disbursement ---
TOP_DONORS = 40
donor_totals = df.groupby("organization_name")["amount_musd"].sum().sort_values(ascending=False)
top_donor_set = set(donor_totals.head(TOP_DONORS).index)
df = df[df["organization_name"].isin(top_donor_set)]
print(f"after top-{TOP_DONORS} donor filter: {len(df):,} rows")

# --- Aggregate to (donor, sector, country, year) ---
agg = (
    df.groupby(["organization_name", "sector_description", "country", "region_macro", "year"], as_index=False)
      .agg(amount_musd=("amount_musd", "sum"),
           dur_months=("dur_months", "mean"),
           grant_count=("amount_musd", "size"))
)
agg["dur_months"] = agg["dur_months"].fillna(median_dur).round().astype(int).clip(3, 120)
agg["amount_usd"] = (agg["amount_musd"] * 1_000_000).round().astype(int)

# Cull tiny aggregates (<$50k) — they clutter without informing
agg = agg[agg["amount_usd"] >= 50_000]
print(f"final aggregated records: {len(agg):,}")

# --- Build taxonomies ---
# regions -> {macro: [countries]}
region_to_countries = (
    agg.groupby("region_macro")["country"].apply(lambda s: sorted(s.unique().tolist())).to_dict()
)
all_countries = sorted(agg["country"].unique().tolist())
all_donors = sorted(agg["organization_name"].unique().tolist())
all_sectors = sorted(agg["sector_description"].unique().tolist())
all_years = sorted(agg["year"].unique().tolist())

# --- sectorNeed: heuristic 0-100 per OECD sector_description ---
# Higher need => more humanitarian / basic-needs urgency
NEED_MAP_RULES = [
    (r"emergency|humanitarian|disaster|reconstruction|relief", 92),
    (r"refugee|conflict|peace", 88),
    (r"health|disease|covid|covid-19|malaria|hiv|reproductive|population", 86),
    (r"water|sanitation", 82),
    (r"food|agricultur|fishing|forestry|nutrition", 80),
    (r"education", 78),
    (r"environment|climate|biodiversity|forestry", 84),
    (r"energy", 70),
    (r"women|gender", 75),
    (r"government|civil society|democracy|human rights", 60),
    (r"banking|financial|business|industry|trade|tourism|mineral|construction", 50),
    (r"transport|communication|storage", 55),
    (r"social|infrastructure", 65),
    (r"multisector|other", 55),
    (r"administrative|donor|unallocated|unspecified", 45),
]
def need_for(sector):
    s = sector.lower()
    for pat, val in NEED_MAP_RULES:
        if re.search(pat, s):
            return val
    return 60

sector_need = {s: need_for(s) for s in all_sectors}

# --- Per-record need_index: sector need + small country variation ---
# (kept on records for parity with old shape, though dashboard sources need from sectorNeed)
rng = np.random.default_rng(42)
country_bias = {c: int(rng.integers(-8, 9)) for c in all_countries}

records = []
for i, row in enumerate(agg.itertuples(index=False)):
    sec_need = sector_need[row.sector_description]
    need = max(15, min(100, sec_need + country_bias.get(row.country, 0)))
    records.append({
        "id": i,
        "year": int(row.year),
        "region": row.region_macro,
        "country": row.country,
        "sector": row.sector_description,
        "funder": row.organization_name,
        "recipient": f"{row.country} {row.sector_description} programme",
        "duration_months": int(row.dur_months),
        "amount_usd": int(row.amount_usd),
        "need_index": int(need),
    })

print(f"records: {len(records):,}")
print(f"donors: {len(all_donors)}, sectors: {len(all_sectors)}, countries: {len(all_countries)}, regions: {len(region_to_countries)}")
print(f"years: {all_years}")
print(f"amount_usd range: ${min(r['amount_usd'] for r in records):,} – ${max(r['amount_usd'] for r in records):,}")

# --- Emit data.js ---
header = (
    "// Real OECD philanthropy dataset — aggregated per (donor, sector, country, year).\n"
    f"// Source: OECD Dataset.xlsx (complete_p4d3_df). Top {TOP_DONORS} donors by total disbursement, 2020–2023.\n"
    "// Amounts: usd_disbursements_defl converted from USD millions (2023-deflated) to raw USD.\n"
    "// Country-level only (regional aggregates and 'Bilateral, unspecified' excluded).\n"
    "// Fields: year, region, country, sector, funder, recipient, duration_months, amount_usd, need_index\n"
    "(function () {\n"
)
payload = {
    "records": records,
    "regions": region_to_countries,
    "sectors": all_sectors,
    "sectorNeed": sector_need,
    "donors": all_donors,
    "countries": all_countries,
    "years": all_years,
}
body = "  window.DASHBOARD_DATA = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n"
footer = "})();\n"

Path(OUT).write_text(header + body + footer, encoding="utf-8")
size_kb = Path(OUT).stat().st_size / 1024
print(f"wrote {OUT} ({size_kb:.1f} KB)")
