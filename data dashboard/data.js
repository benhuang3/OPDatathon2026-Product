// Mock OECD-style philanthropy dataset (~220 records)
// Fields: year, region, country, sector, funder, recipient, duration_months, amount_usd, need_index
(function () {
  const REGIONS = {
    "Sub-Saharan Africa": ["Kenya", "Nigeria", "Ethiopia", "Ghana", "Tanzania", "South Africa", "Senegal"],
    "South Asia": ["India", "Bangladesh", "Pakistan", "Nepal", "Sri Lanka"],
    "Southeast Asia": ["Indonesia", "Philippines", "Vietnam", "Cambodia", "Myanmar"],
    "Latin America": ["Brazil", "Mexico", "Colombia", "Peru", "Guatemala"],
    "MENA": ["Egypt", "Jordan", "Morocco", "Tunisia", "Lebanon"],
    "Eastern Europe": ["Ukraine", "Moldova", "Romania", "Georgia"],
  };

  const SECTORS = [
    { name: "Health",            need: 88 },
    { name: "Education",         need: 79 },
    { name: "Climate",           need: 92 },
    { name: "Food Security",     need: 84 },
    { name: "Gender Equity",     need: 71 },
    { name: "Water & Sanitation",need: 76 },
    { name: "Governance",        need: 58 },
    { name: "Economic Dev.",     need: 64 },
    { name: "Humanitarian",      need: 81 },
    { name: "Digital Access",    need: 49 },
  ];

  // Donors w/ characteristic profiles (used to bias generation so clusters emerge)
  const DONORS = [
    // Specialists — narrow sector concentration
    { name: "Aurora Health Trust",     focus: ["Health"],                              breadth: 0.25, grant: [200000, 1500000], dur: [12, 36] },
    { name: "GreenLine Climate Fund",  focus: ["Climate"],                             breadth: 0.30, grant: [400000, 2500000], dur: [24, 60] },
    { name: "LiteracyFirst Foundation",focus: ["Education"],                           breadth: 0.20, grant: [100000, 800000],  dur: [18, 48] },
    // Generalists — broad
    { name: "Meridian Global",         focus: SECTORS.map(s => s.name),                breadth: 0.95, grant: [150000, 1200000], dur: [12, 36] },
    { name: "Northstar Philanthropies",focus: SECTORS.map(s => s.name),                breadth: 0.90, grant: [200000, 1800000], dur: [12, 48] },
    // Rapid-response — small grants, short
    { name: "ReliefBridge",            focus: ["Humanitarian", "Health", "Food Security"], breadth: 0.55, grant: [40000, 300000], dur: [3, 12] },
    { name: "Frontline Aid Coalition", focus: ["Humanitarian", "Water & Sanitation"],  breadth: 0.45, grant: [60000, 350000],  dur: [3, 9]  },
    // Endowment-style — large, long
    { name: "Hesperus Endowment",      focus: ["Education", "Health", "Governance"],   breadth: 0.50, grant: [1500000, 6000000], dur: [48, 84] },
    { name: "Kepler Family Foundation",focus: ["Climate", "Economic Dev."],            breadth: 0.40, grant: [1200000, 5000000], dur: [36, 72] },
    // Mid-profile
    { name: "Sable & Co. Giving",      focus: ["Gender Equity", "Education"],          breadth: 0.35, grant: [80000, 600000],   dur: [12, 30] },
    { name: "Vanguard Civic Fund",     focus: ["Governance", "Digital Access"],        breadth: 0.40, grant: [200000, 900000],  dur: [18, 36] },
    { name: "Helios Foundation",       focus: ["Climate", "Food Security", "Water & Sanitation"], breadth: 0.55, grant: [300000, 1400000], dur: [24, 48] },
  ];

  // Per country need index (independent slight variation around sector need)
  const COUNTRY_NEED_BIAS = {};
  Object.values(REGIONS).flat().forEach(c => { COUNTRY_NEED_BIAS[c] = (Math.random() * 20) - 10; });

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function randBetween(a, b) { return a + Math.random() * (b - a); }
  function randInt(a, b) { return Math.floor(randBetween(a, b + 1)); }

  // Hash for deterministic-ish reproducibility within session
  let seed = 42;
  function rng() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  function pickR(arr) { return arr[Math.floor(rng() * arr.length)]; }
  function rBetween(a, b) { return a + rng() * (b - a); }
  function rInt(a, b) { return Math.floor(rBetween(a, b + 1)); }

  const records = [];
  const YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024];

  // Generate ~220 records
  for (let i = 0; i < 220; i++) {
    const donor = pickR(DONORS);
    // Sector: weighted to focus list
    const sector = (rng() < 0.85)
      ? pickR(donor.focus)
      : pickR(SECTORS.map(s => s.name));
    // Country: breadth controls how many distinct countries
    const region = pickR(Object.keys(REGIONS));
    const country = pickR(REGIONS[region]);
    const year = pickR(YEARS);
    const amount = Math.round(rBetween(donor.grant[0], donor.grant[1]));
    const duration = rInt(donor.dur[0], donor.dur[1]);
    const sectorObj = SECTORS.find(s => s.name === sector);
    const need = Math.max(10, Math.min(100, Math.round(sectorObj.need + (COUNTRY_NEED_BIAS[country] || 0) + rBetween(-6, 6))));

    records.push({
      id: i,
      year,
      region,
      country,
      sector,
      funder: donor.name,
      recipient: country + " " + pickR(["Initiative", "Programme", "Coalition", "Network", "Trust"]),
      duration_months: duration,
      amount_usd: amount,
      need_index: need,
    });
  }

  window.DASHBOARD_DATA = {
    records,
    regions: REGIONS,
    sectors: SECTORS.map(s => s.name),
    sectorNeed: Object.fromEntries(SECTORS.map(s => [s.name, s.need])),
    donors: DONORS.map(d => d.name),
    countries: Object.values(REGIONS).flat(),
    years: YEARS,
  };
})();
