// Lightweight k-means + 2D projection helpers
(function () {
  function standardize(rows) {
    const cols = rows[0].length;
    const means = new Array(cols).fill(0);
    const stds = new Array(cols).fill(0);
    rows.forEach(r => r.forEach((v, i) => means[i] += v));
    means.forEach((_, i) => means[i] /= rows.length);
    rows.forEach(r => r.forEach((v, i) => stds[i] += (v - means[i]) ** 2));
    stds.forEach((_, i) => stds[i] = Math.sqrt(stds[i] / rows.length) || 1);
    return rows.map(r => r.map((v, i) => (v - means[i]) / stds[i]));
  }

  function dist(a, b) {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
    return Math.sqrt(s);
  }

  function kmeans(points, k, maxIter = 60) {
    if (points.length === 0) return { assignments: [], centroids: [] };
    if (points.length <= k) {
      return {
        assignments: points.map((_, i) => i),
        centroids: points.map(p => p.slice()),
      };
    }
    // k-means++ init
    const centroids = [points[Math.floor(points.length / 2)].slice()];
    while (centroids.length < k) {
      const dists = points.map(p => Math.min(...centroids.map(c => dist(p, c) ** 2)));
      const total = dists.reduce((a, b) => a + b, 0);
      let r = Math.random() * total;
      let idx = 0;
      for (let i = 0; i < dists.length; i++) {
        r -= dists[i];
        if (r <= 0) { idx = i; break; }
      }
      centroids.push(points[idx].slice());
    }

    let assignments = new Array(points.length).fill(0);
    for (let iter = 0; iter < maxIter; iter++) {
      let changed = false;
      points.forEach((p, i) => {
        let best = 0, bd = Infinity;
        centroids.forEach((c, j) => {
          const d = dist(p, c);
          if (d < bd) { bd = d; best = j; }
        });
        if (assignments[i] !== best) { assignments[i] = best; changed = true; }
      });
      // recompute centroids
      const sums = centroids.map(() => new Array(points[0].length).fill(0));
      const counts = new Array(centroids.length).fill(0);
      assignments.forEach((a, i) => {
        counts[a]++;
        for (let j = 0; j < points[i].length; j++) sums[a][j] += points[i][j];
      });
      centroids.forEach((_, j) => {
        if (counts[j] > 0) centroids[j] = sums[j].map(v => v / counts[j]);
      });
      if (!changed) break;
    }
    return { assignments, centroids };
  }

  // Simple PCA-ish 2D projection: pick the two most-variant standardized axes,
  // then take linear combos to get spread. Good enough for visualization.
  function project2D(stdRows) {
    if (stdRows.length === 0) return [];
    const n = stdRows[0].length;
    // Variance per col
    const vars = new Array(n).fill(0);
    stdRows.forEach(r => r.forEach((v, i) => vars[i] += v * v));
    const order = vars.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const a = order[0], b = order[1];
    return stdRows.map(r => [r[a] * 0.9 + r[order[2] || a] * 0.3, r[b] * 0.9 + r[order[3] || b] * 0.3]);
  }

  // Compute donor features from records
  // Features: HHI sector concentration, # countries, avg grant, avg duration
  function donorFeatures(records) {
    const byDonor = {};
    records.forEach(r => {
      if (!byDonor[r.funder]) byDonor[r.funder] = [];
      byDonor[r.funder].push(r);
    });
    const result = [];
    Object.entries(byDonor).forEach(([donor, recs]) => {
      const total = recs.reduce((s, r) => s + r.amount_usd, 0);
      const sectorAmt = {};
      const countries = new Set();
      let totalDur = 0;
      recs.forEach(r => {
        sectorAmt[r.sector] = (sectorAmt[r.sector] || 0) + r.amount_usd;
        countries.add(r.country);
        totalDur += r.duration_months;
      });
      // HHI = sum of squared shares (0..1)
      const hhi = Object.values(sectorAmt).reduce((s, v) => s + (v / total) ** 2, 0);
      const breadth = countries.size;
      const avgGrant = total / recs.length;
      const avgDur = totalDur / recs.length;
      result.push({
        donor,
        n: recs.length,
        total,
        hhi,
        breadth,
        avgGrant,
        avgDur,
      });
    });
    return result;
  }

  // Label clusters based on aggregate stats (thresholds derived from data)
  function labelClusters(features, assignments, k) {
    const groups = Array.from({ length: k }, () => []);
    assignments.forEach((a, i) => groups[a].push(features[i]));
    const stats = groups.map(g => {
      if (g.length === 0) return null;
      const m = (key) => g.reduce((s, f) => s + f[key], 0) / g.length;
      return { hhi: m("hhi"), breadth: m("breadth"), avgGrant: m("avgGrant"), avgDur: m("avgDur"), size: g.length };
    });

    // Percentile thresholds across all donors so labels adapt to data scale
    const q = (arr, p) => {
      const s = arr.slice().sort((a, b) => a - b);
      const i = Math.max(0, Math.min(s.length - 1, Math.floor(p * (s.length - 1))));
      return s[i];
    };
    const grants = features.map(f => f.avgGrant);
    const durs   = features.map(f => f.avgDur);
    const T = {
      bigGrant: q(grants, 0.66), smallGrant: q(grants, 0.33),
      longDur:  q(durs,   0.66), shortDur:   q(durs,   0.33),
    };

    const labels = stats.map((s) => {
      if (!s) return "Cluster";
      if (s.avgGrant > T.bigGrant && s.avgDur > T.longDur) return "Endowment-Style";
      if (s.avgGrant < T.smallGrant && s.avgDur < T.shortDur) return "Rapid-Response";
      if (s.hhi > 0.55) return "Specialist";
      if (s.breadth > 12 || s.hhi < 0.25) return "Generalist";
      return "Diversified";
    });
    // Ensure uniqueness
    const seen = {};
    return labels.map(l => {
      if (!seen[l]) { seen[l] = 1; return l; }
      return l + " " + (++seen[l]);
    });
  }

  window.KMEANS = { kmeans, standardize, project2D, donorFeatures, labelClusters };
})();
