// v15.78f231 線路に並ぶ道が川をわたる所の橋（前は高い盛り土が川の中に立ち、草の垂直な板に見えた）。
// 形は昭和30〜40年代の地方の道の橋の一般の形（コンクリートのけた橋と、鉄のけた橋。角ばった橋脚と、低いらんかん）。写真の手本はまだない。どの橋がどの形かは作ったもの。
(function () {
  'use strict';
  window.__SW_HASHI = function (K) {
    const { T, cache } = K;
    const hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const mat = () => cache.hashi || (cache.hashi = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide }));
    const sr = (c) => c.map((v) => Math.pow(v, 2.2)), CON = sr([0.66, 0.645, 0.60]), IRON = [[0.50, 0.24, 0.18], [0.33, 0.44, 0.38], [0.45, 0.49, 0.52]].map(sr); // さび止めの赤茶・くすんだ緑・灰

    // o: { G, R, x0, L, s, on(u)＝川の上か, road(u)→{d,w,m}, y(u,d)＝道の面, gnd(u,d)＝橋のない地面, sOf, snow }
    const make = (o) => {
      const { R, x0, L, s } = o, NX = Math.round(L / 5), P = [], N = [], C = [], I = [], SP = 20;
      const W3 = (u, d, y) => { const F = R.F(u); return [F.x + s * d * Math.sin(F.phi), y, F.z + s * d * Math.cos(F.phi)]; };
      let k0 = Math.round(x0 / 5), kc = k0; while (kc <= k0 + NX && !o.on(kc * 5)) kc++; let ka = kc; while (o.on((ka - 1) * 5) && kc - ka < 40) ka--; let kb = kc; while (o.on((kb + 1) * 5) && kb - kc < 40) kb++;
      const id = Math.round(o.sOf((ka + kb) * 2.5) / 20), steel = hs(id, 3) < 0.42, ir = IRON[Math.floor(hs(id, 5) * 3)], gc = steel ? ir : CON, white = hs(id, 7) < 0.3;
      // 道のまん中の点と、道の向きに直角な横の向き。a＝道にそった長さ（橋のはしから）
      const node = (k) => { const u = k * 5, q = o.road(u); if (!q) return null; const c = W3(u, q.d, 0), qa = o.road(u - 2.5) || q, qb = o.road(u + 2.5) || q, a = W3(u - 2.5, qa.d, 0), b = W3(u + 2.5, qb.d, 0), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return { x: c[0], z: c[2], tx: (b[0] - a[0]) / l, tz: (b[2] - a[2]) / l, y: o.y(u, q.d) + 0.03, g: o.gnd(u, q.d), w: q.w, a: 0 }; };
      const A = []; for (let k = ka - 1; k <= kb + 1; k++) { const n = node(k); if (!n) return null; if (A.length) { const m = A[A.length - 1]; n.a = m.a + Math.hypot(n.x - m.x, n.z - m.z); } A.push(n); }
      const LN = A[A.length - 1].a, at = (a) => { let i = 0; while (i < A.length - 2 && A[i + 1].a < a) i++; const m = A[i], n = A[i + 1], f = Math.max(0, Math.min(1, (a - m.a) / Math.max(0.01, n.a - m.a))), q = {}; for (const c of ['x', 'z', 'tx', 'tz', 'y', 'g', 'w']) q[c] = m[c] + (n[c] - m[c]) * f; return q; };
      const pt = (q, v, y) => [q.x - q.tz * v, y, q.z + q.tx * v];
      const quad = (a, b, c, d, col, k0, k1) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, i = P.length / 3; for (const [p, k] of [[a, k0], [b, k0], [c, k1 ?? k0], [d, k1 ?? k0]]) { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); C.push(col[0] * k, col[1] * k, col[2] * k); } I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); };
      // 断面 (横 v0..v1、高さ y0..y1) を、道にそって a→b にのばした角材
      const beam = (qa, qb, v0, v1, y0, y1, col, ends) => { const p = (q, v, y) => pt(q, v, q.y + y); quad(p(qa, v1, y0), p(qb, v1, y0), p(qa, v1, y1), p(qb, v1, y1), col, 0.86, 1); quad(p(qb, v0, y0), p(qa, v0, y0), p(qb, v0, y1), p(qa, v0, y1), col, 0.86, 1); quad(p(qa, v0, y1), p(qa, v1, y1), p(qb, v0, y1), p(qb, v1, y1), o.snow > 0.45 ? [1.2, 1.24, 1.3] : col, 1.06); quad(p(qa, v1, y0), p(qa, v0, y0), p(qb, v1, y0), p(qb, v0, y0), col, 0.55); if (ends) for (const q of [qa, qb]) quad(p(q, v0, y0), p(q, v1, y0), p(q, v0, y1), p(q, v1, y1), col, 0.9); };
      // 橋脚・橋台：道に直角な壁。上は道の下、下は川の底の中まで
      const block = (q, hw, t, yT, yB, col, bat) => { const B = (e, v, y, x) => { const p = pt(q, v, y); return [p[0] + q.tx * e * (t / 2 + x), y, p[2] + q.tz * e * (t / 2 + x)]; }; for (const e of [-1, 1]) quad(B(e, -hw, yB, bat), B(e, hw, yB, bat), B(e, -hw, yT, 0), B(e, hw, yT, 0), col, 0.66, 1); for (const v of [-hw, hw]) quad(B(-1, v, yB, bat), B(1, v, yB, bat), B(-1, v, yT, 0), B(1, v, yT, 0), col, 0.62, 0.95); quad(B(-1, -hw, yT, 0), B(1, -hw, yT, 0), B(-1, hw, yT, 0), B(1, hw, yT, 0), col, 1); };
      const own = (a) => { const q = at(a), F = R.F(x0), E = R.F(x0 + L), f = (G) => (q.x - G.x) * Math.cos(G.phi) - (q.z - G.z) * Math.sin(G.phi); return f(F) >= 0 && f(E) < 0; }; // この区画の分だけ作る
      const GH = steel ? 1.15 : 0.95, n2 = Math.max(2, Math.round(LN / 2.5)), da = LN / n2; let any = 0;
      for (let i = 0; i < n2; i++) { const a = i * da; if (!own(a + da / 2)) continue; any++; const p = at(a), q = at(a + da), hw = p.w / 2 + 0.45, E = i === 0 || i === n2 - 1;
        for (const e of [-1, 1]) { const v = (x, y) => (e > 0 ? [x, y] : [-y, -x]);
          beam(p, q, ...v(hw - 0.42, hw), -0.32, 0.18, CON); // 地覆（道のはしの低いふち）
          beam(p, q, ...v(hw - 0.75, hw - 0.45), -0.3 - GH, -0.3, gc); if (steel) beam(p, q, ...v(hw - 0.85, hw - 0.33), -0.36 - GH, -0.3 - GH, gc); // けた
          if (steel) { const m = at(a + da / 2), c = [gc[0] * 0.8, gc[1] * 0.8, gc[2] * 0.8]; beam(at(a + da / 2 - 0.05), at(a + da / 2 + 0.05), ...v(hw - 0.45, hw - 0.34), -0.3 - GH, -0.3, c); }
          const rc = white ? sr([0.86, 0.86, 0.82]) : steel ? gc : CON; // らんかん：柱と2本の横棒
          beam(at(a + da / 2 - 0.09), at(a + da / 2 + 0.09), ...v(hw - 0.3, hw - 0.12), 0.18, 0.92, rc); beam(p, q, ...v(hw - 0.29, hw - 0.13), 0.78, 0.9, rc); beam(p, q, ...v(hw - 0.26, hw - 0.16), 0.44, 0.54, rc); if (E) beam(at(i ? LN - 0.5 : 0), at(i ? LN : 0.5), ...v(hw - 0.46, hw + 0.06), -0.3, 1.12, CON, 1); } // 親柱
        quad(pt(p, -hw + 0.1, p.y - 0.3), pt(p, hw - 0.1, p.y - 0.3), pt(q, -hw + 0.1, q.y - 0.3), pt(q, hw - 0.1, q.y - 0.3), CON, 0.45); }
      const nP = Math.max(0, Math.round(LN / SP) - 1); for (let i = 1; i <= nP; i++) { const a = LN * i / (nP + 1); if (!own(a)) continue; const q = at(a), yT = q.y - 0.36 - GH, hw = q.w / 2 + 0.1; block(q, hw, 1.5, yT, yT - 0.7, CON, 0); block(q, hw - 0.55, 1.05, yT - 0.6, Math.min(yT - 1.2, q.g - 1), CON, 0.16); }
      for (const a of [0.4, LN - 0.4]) if (own(a)) { const q = at(a); block(q, q.w / 2 + 1.5, 0.9, q.y - 0.34, Math.min(q.y - 2, at(a < 5 ? 6 : LN - 6).g - 1.2), CON, 0.3); any++; }
      if (!any) return null;
      const g = new T.BufferGeometry(); for (const [n, D] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(D), 3)); g.setIndex(I); const m = new T.Mesh(g, mat()); m.userData.keep = true; m.userData.noLift = true; m.userData.hashi = [x0 + L / 2, s, Math.round(LN), steel ? 1 : 0]; m.castShadow = m.receiveShadow = true; o.G.add(m); return m;
    };
    return { make };
  };
})();
