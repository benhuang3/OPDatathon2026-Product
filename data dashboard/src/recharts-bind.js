// Populates window.RC with Recharts components once the CDN has loaded.
// Called from the inline bootstrap in the HTML before Dashboard mounts.
window.RC = {};
window.bindRecharts = function () {
  const keys = [
    "ResponsiveContainer", "BarChart", "Bar", "XAxis", "YAxis", "CartesianGrid",
    "Tooltip", "Legend", "ScatterChart", "Scatter", "ZAxis", "LineChart", "Line",
    "ReferenceLine", "Cell",
  ];
  keys.forEach(k => { window.RC[k] = window.Recharts[k]; });
};
