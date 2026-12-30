// DEMATEL → DANP → VIKOR → ABC → ZOGP
const Core = (() => {
  const sum = a => a.reduce((s, x) => s + x, 0);
  const mul = (A, B) => A.map(r => B[0].map((_, j) => sum(r.map((v, k) => v * B[k][j]))));
  function inverse(M) {
    const n = M.length, A = M.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]];
      const d = A[c][c]; A[c] = A[c].map(v => v / d);
      for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; A[r] = A[r].map((v, j) => v - f * A[c][j]); }
    }
    return A.map(r => r.slice(n));
  }
  function weights(direct) {
    const s = Math.max(...direct.map(sum), ...direct[0].map((_, j) => sum(direct.map(r => r[j]))));
    const X = direct.map(r => r.map(v => v / s));
    const T = mul(X, inverse(X.map((r, i) => r.map((v, j) => +(i === j) - v))));
    const D = T.map(sum), R = T[0].map((_, j) => sum(T.map(r => r[j])));
    const N = T.map(r => r.map(v => v / sum(r)));
    let w = T.map(() => 1 / T.length);
    for (let k = 0; k < 200; k++) w = w.map((_, i) => sum(w.map((wj, j) => N[j][i] * wj)));
    return { w, prominence: D.map((v, i) => v + R[i]), relation: D.map((v, i) => v - R[i]) };
  }
  function vikor(P, w, v = 0.5) {
    const cols = w.map((_, j) => P.map(r => r[j]));
    const gap = P.map(r => r.map((x, j) => { const hi = Math.max(...cols[j]), lo = Math.min(...cols[j]); return hi === lo ? 0 : w[j] * (hi - x) / (hi - lo); }));
    const S = gap.map(sum), R = gap.map(g => Math.max(...g));
    const norm = (a, x) => Math.max(...a) === Math.min(...a) ? 0 : (x - Math.min(...a)) / (Math.max(...a) - Math.min(...a));
    const Q = S.map((s, k) => v * norm(S, s) + (1 - v) * norm(R, R[k]));
    const order = Q.map((_, k) => k).sort((a, b) => Q[a] - Q[b]);
    const best = order[0];
    const advantage = Q[order[1]] - Q[best] >= 1 / (Q.length - 1);                 // C1 可接受利益
    const stable = S[best] === Math.min(...S) || R[best] === Math.min(...R);       // C2 決策穩定度
    return { S, R, Q, order, advantage, stable };
  }
  const abcCost = (alt, rates) => sum(alt.drivers.map((q, i) => q * rates[i])) / 10000; // 萬元
  function totals(sim, x, Q) {
    const tot = f => sum(sim.alternatives.map((a, k) => x[k] * f(a, k)));
    const overlap = sum(sim.overlap.map(([a, b, t]) => x[a] && x[b] ? t : 0));
    return { cost: tot(a => abcCost(a, sim.abcRates)), hours: tot(a => a.hours), capacity: tot(a => a.capacity),
      energy: tot(a => a.energy), waste: tot(a => a.waste) - overlap, benefit: tot((_, k) => 1 - Q[k]) };
  }
  function violations(sim, x, t, lim) {
    const out = [];
    if (t.cost > lim.budget) out.push('超出預算');
    if (t.capacity > lim.capacity) out.push('超出物流運能');
    if (t.energy > lim.energy) out.push('超出 AI 耗能上限');
    if (x.some((v, k) => v && sim.alternatives[k].governance < lim.gov)) out.push('治理分數未達門檻');
    if (sim.requires.some(([a, b]) => x[a] && !x[b])) out.push('缺少搭配模式');
    if (sum(x) > lim.max) out.push('超過導入數量上限');
    return out;
  }
  // 窮舉所有組合。目標依序：效益與減廢缺口（以目標值正規化）、工時超出、成本
  function zogp(sim, Q, lim) {
    const n = sim.alternatives.length; let best = null;
    for (let m = 0; m < 1 << n; m++) {
      const x = sim.alternatives.map((_, k) => (m >> k) & 1), t = totals(sim, x, Q);
      if (violations(sim, x, t, lim).length) continue;
      const dev = { benefit: Math.max(0, lim.benefit - t.benefit), waste: Math.max(0, lim.waste - t.waste), hours: Math.max(0, t.hours - lim.hours) };
      const key = [dev.benefit / (lim.benefit || 1) + dev.waste / (lim.waste || 1), dev.hours, t.cost];
      const i = best ? key.findIndex((v, j) => Math.abs(v - best.key[j]) > 1e-9) : 0;
      if (!best || (i >= 0 && key[i] < best.key[i])) best = { x, ...t, dev, key };
    }
    return best;
  }
  function run(sim, lim, v = 0.5) {
    const dm = weights(sim.direct), vk = vikor(sim.alternatives.map(a => a.performance), dm.w, v);
    return { dm, vk, plan: zogp(sim, vk.Q, lim) };
  }
  return { inverse, weights, vikor, abcCost, totals, violations, zogp, run };
})();
