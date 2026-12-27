// v15.78f200 運賃表：線路ぞいの道のり（jnr1981_route.js）で近い順に駅をならべ、
// 時刻表復刻版 1980年10月号 p.381 の普通運賃（v4_live_features.js の calcBaseFare1981。おとな片道）をつける。
// 道のりは国土数値情報の線路の長さなので、営業キロとは少しちがう（きざみの境目の駅では1段ずれることがある）。
(function () {
  let N = null;
  const graph = () => {
    if (N) return N;
    const ST = window.JNR_1981_ALL_STATIONS, A = ST.all, RT = window.JNR_1981_ROUTE || {}, on = {}, hub = {};
    N = new Map();
    const link = (a, b, m) => { for (const [p, q] of [[a, b], [b, a]]) { if (!N.has(p)) N.set(p, []); N.get(p).push([q, m]); } };
    const far = (p, q) => Math.hypot((p[1] - q[1]) * 110570, (p[2] - q[2]) * 111320 * Math.cos(p[1] * 0.0174533));
    A.forEach((r, i) => { if (r[5] >= 0) (on[r[4]] = on[r[4]] || []).push(i); else hub[r[4]] = r; });
    for (const key of new Set([...Object.keys(RT), ...Object.keys(on)])) {
      const [a, b] = key.split('|'), rt = RT[key], all = on[key] || []; if (!b) continue;
      if (rt) {
        const L = [], len = rt[0] * 10; for (let i = 0; i < rt[1].length; i += 2) if (A[rt[1][i]]) L.push([rt[1][i], rt[1][i + 1] * 10]);
        let p = 'H' + a, m0 = 0; const inn = new Set(L.map((q) => q[0]));
        for (const [i, m] of L) { link(p, i, Math.max(0, m - m0)); p = i; m0 = m; }
        link(p, 'H' + b, Math.max(0, len - m0));
        for (const i of all) if (!inn.has(i)) { let q = null, d = 1e9; for (const j of [...inn, ...all, a, b]) { const r = typeof j === 'string' ? hub[j] : A[j]; if (!r || j === i || (!inn.has(j) && typeof j !== 'string')) continue; const e = far(A[i], r); if (e < d) { d = e; q = j; } } if (q != null) link(i, typeof q === 'string' ? 'H' + q : q, d * 1.15); } // 枝線の駅
      } else { // 線路の形のない駅間（深名線）は、駅から駅への直線の1.15倍
        const L = all.slice().sort((x, y) => A[x][5] - A[y][5]); let p = 'H' + a, r = hub[a];
        for (const i of L) { if (r) link(p, i, far(r, A[i]) * 1.15); p = i; r = A[i]; }
        if (r && hub[b]) link(p, 'H' + b, far(r, hub[b]) * 1.15);
      }
    }
    return N;
  };
  const cache = new Map();
  // [[駅名, km, 円], …] 近い順
  window.__SW_FARE = (idx, max) => {
    const ck = `${idx}|${max}`; if (cache.has(ck)) return cache.get(ck);
    const ST = window.JNR_1981_ALL_STATIONS, V4 = window.JNR_V4_FEATURES, r0 = ST && ST.all[idx]; if (!r0 || !V4 || !V4.calcBaseFare1981) return [];
    const G = graph(), s0 = r0[5] >= 0 ? idx : 'H' + r0[4], D = new Map([[s0, 0]]), done = new Set(), out = [], seen = new Set([r0[0]]);
    while (out.length < (max || 42)) {
      let u = null, d = 3e5; for (const [k, v] of D) if (v < d && !done.has(k)) { u = k; d = v; }
      if (u == null) break; done.add(u);
      const nm = typeof u === 'string' ? u.slice(1) : ST.all[u][0];
      if (!seen.has(nm)) { seen.add(nm); out.push([nm, d / 1000, V4.calcBaseFare1981(Math.max(1, Math.round(d / 100) / 10))]); }
      for (const [v, w] of G.get(u) || []) if (!done.has(v) && d + w < (D.has(v) ? D.get(v) : 1e9)) D.set(v, d + w);
    }
    cache.set(ck, out); return out;
  };
})();
