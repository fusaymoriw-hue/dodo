// v15.78f229 谷川ぞいの線路の、足もとの高いコンクリートの壁と、線路ぎわの手すり。
// 手本：1983年10月の福知山線 武田尾の写真（線路の下の、板わくの目の残る高い壁。上に、黒っぽい鉄の低い手すりが長く続く）。壁を置く場所・高さ・色は作ったもの。
(function () {
  'use strict';
  window.__SW_KABE = function (K) {
    const { T, cache, canvasTex } = K;
    const fr = (v) => v - Math.floor(v), hs = (a, b, c) => fr(Math.sin(a * 127.1 + b * 311.7 + (c || 0) * 74.7) * 43758.5453);
    // 壁の絵：板わくの横の目、2.4mごとの縦の目地、水のたれたあと、下ほど黒いよごれ
    const wallM = () => cache.kabeWall || (cache.kabeWall = (() => { const S = 512, t = canvasTex(S, S, (g) => { g.fillStyle = '#b1aca0'; g.fillRect(0, 0, S, S);
      for (let k = 0; k < 14; k++) for (let j = 0; j < 2; j++) { const v = hs(k, j, 1); g.fillStyle = v < 0.5 ? `rgba(70,64,52,${0.05 + v * 0.16})` : `rgba(255,252,240,${(v - 0.5) * 0.16})`; g.fillRect(j * S / 2, k * S / 14, S / 2, S / 14); g.fillStyle = 'rgba(50,46,38,.2)'; g.fillRect(j * S / 2, k * S / 14, S / 2, 2); }
      for (let k = 0; k < 4200; k++) { g.fillStyle = hs(k, 1, 2) < 0.5 ? 'rgba(40,36,28,.08)' : 'rgba(255,250,235,.07)'; const r = 1 + hs(k, 2, 2) * 4; g.fillRect(hs(k, 3, 2) * S, hs(k, 4, 2) * S, r, r); }
      for (let k = 0; k < 34; k++) { const x = hs(k, 1, 3) * S, l = S * (0.25 + hs(k, 2, 3) * 0.75), w = 4 + hs(k, 3, 3) * 26, gr = g.createLinearGradient(0, 0, 0, l), a = 0.1 + hs(k, 4, 3) * 0.24; gr.addColorStop(0, `rgba(44,40,32,${a})`); gr.addColorStop(1, 'rgba(44,40,32,0)'); g.fillStyle = gr; for (const o of [-S, 0, S]) g.fillRect(x + o, 0, w, l); }
      g.fillStyle = 'rgba(36,32,26,.6)'; g.fillRect(0, 0, 4, S); g.fillRect(S / 2, 0, 4, S);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { g.fillStyle = 'rgba(24,22,18,.8)'; g.beginPath(); g.arc((i + 0.5) * S / 2, (j + 0.4) * S / 2, 5, 0, 7); g.fill(); } }); t.wrapS = t.wrapT = T.RepeatWrapping || 1000; t.anisotropy = 4; return new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.95 }); })());
    const railM = () => cache.kabeRail || (cache.kabeRail = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
    const TONE = [[0.17, 0.12, 0.095], [0.13, 0.13, 0.13], [0.42, 0.42, 0.40]]; // さびた茶・黒っぽい鉄・白っぽいペンキ

    // o: { G, R, x0, L, s, dW(壁の上のふち), k(u)＝壁の出かた 0..1, g(u,d)＝描いた地面の高さ, sOf, snow }
    const make = (o) => {
      const { R, x0, L, s, dW } = o, NX = Math.round(L / 2.5), W = [], N = [], U = [], C = [], I = [];
      const W3 = (u, d, y) => { const F = R.F(u); return [F.x + s * d * Math.sin(F.phi), y, F.z + s * d * Math.cos(F.phi)]; };
      const TP = -0.98, cols = []; let any = 0;
      for (let i = 0; i <= NX; i++) { const u = x0 + L * i / NX, k = o.k(u), b = Math.min(TP - 0.1, o.g(u, dW + 1.7)); if (k > 0.3 && TP - b > 1.6) any++; cols.push([u, k, b]); }
      if (any < 4) return null;
      const on = (c) => c[1] > 0.3 && TP - c[2] > 1.6, vt = (u, d, y, v, c, up) => { W.push(...W3(u, d, y)); const F = R.F(u); N.push(up ? 0 : s * Math.sin(F.phi) * 0.96, up ? 1 : 0.28, up ? 0 : s * Math.cos(F.phi) * 0.96); U.push(o.sOf(u) / 4.8, v / 4.8); C.push(c, c, c); return W.length / 3 - 1; };
      const quad = (a, b, c, d) => I.push(...(s > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c])), sc = o.snow > 0.45 ? 1.5 : 0.6;
      for (let i = 0; i < NX; i++) { const a = cols[i], b = cols[i + 1]; if (!on(a) || !on(b)) continue; const V = [a, b].map(([u, kk, y]) => { const TQ = TP - 0.34 * Math.max(0, Math.min(1, (0.62 - kk) / 0.3)), H = TP - y; return [vt(u, dW - 0.1, TQ - 0.03, 0.1, sc, 1), vt(u, dW + 0.28, TQ, 0.45, sc, 1), vt(u, dW + 0.28, TQ, 0, 1), vt(u, dW + 0.28, TP - 0.35, -0.35, 0.92), vt(u, dW + 0.18, TP - 0.35, -0.36, 0.55), vt(u, dW + 0.4, TP - 0.9, -0.9, 0.95), vt(u, dW + 1.95, y - 0.4, -H, 0.72)]; }); for (const j of [0, 2, 3, 4, 5]) quad(V[0][j], V[1][j], V[0][j + 1], V[1][j + 1]); }
      if (!I.length) return null;
      const mk = (P, Nn, Uu, Cc, Ii, m) => { const g = new T.BufferGeometry(); for (const [n, A, c] of [['position', P, 3], ['normal', Nn, 3], ['uv', Uu, 2], ['color', Cc, 3]]) if (A) g.setAttribute(n, new T.BufferAttribute(new Float32Array(A), c)); g.setIndex(Ii); const e = new T.Mesh(g, m); e.userData.keep = true; e.userData.noLift = true; e.receiveShadow = true; o.G.add(e); return e; };
      const wm = mk(W, N, U, C, I, wallM()); wm.userData.kabe = [x0 + L / 2, dW, s, any];
      // 手すり：2mごとの柱（アングル）と、2本の横の管
      const P = [], Q = [], CC = [], J = [], run = Math.floor(o.sOf(x0) / 3000), tn = TONE[Math.floor(hs(run, R.seed % 71, 5) * 2.35)], c = new T.Color(tn[0], tn[1], tn[2]);
      const bar = (a, b, r, k) => { // a→b の角ばった棒（4面）
        const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...v) || 1, e = v.map((x) => x / l), up = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let p = [e[1] * up[2] - e[2] * up[1], e[2] * up[0] - e[0] * up[2], e[0] * up[1] - e[1] * up[0]]; const pl = Math.hypot(...p) || 1; p = p.map((x) => x / pl); const q = [e[1] * p[2] - e[2] * p[1], e[2] * p[0] - e[0] * p[2], e[0] * p[1] - e[1] * p[0]];
        for (const [n, m] of [[p, q], [q, p.map((x) => -x)], [p.map((x) => -x), q.map((x) => -x)], [q.map((x) => -x), p]]) { const i0 = P.length / 3; for (const z of [a, b]) for (const f of [-1, 1]) { P.push(z[0] + (n[0] + m[0] * f) * r, z[1] + (n[1] + m[1] * f) * r, z[2] + (n[2] + m[2] * f) * r); Q.push(...n); CC.push(c.r * k, c.g * k, c.b * k); } J.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2); } };
      const ok = (u) => { const f = Math.max(0, Math.min(NX, (u - x0) / L * NX)), i = Math.min(NX - 1, Math.floor(f)); return on(cols[i]) && on(cols[i + 1]); }, dR = dW + 0.08, HT = 0.92;
      for (let q = 0; q < 25; q++) { const u = x0 + q * 2, v = u + 2; if (!ok(u + 0.01)) continue; const k = 0.85 + hs(Math.round(o.sOf(u)), 3, 6) * 0.3; if (!(u > x0 + 0.5 && !ok(u - 1.99))) bar(W3(u, dR, TP - 0.05), W3(u, dR, TP + HT), 0.026, k); const e0 = u > x0 + 0.5 && !ok(u - 1.99), e1 = v < x0 + L - 0.5 && !ok(v + 0.01); if (e1 && !e0) bar(W3(u, dR, TP + HT), W3(v, dR, TP - 0.2), 0.022, k); else if (e0) bar(W3(u, dR, TP - 0.2), W3(v, dR, TP + HT), 0.022, k); else for (const h of [HT, HT * 0.52]) bar(W3(u, dR, TP + h), W3(v, dR, TP + h), 0.017, k); if (e0) continue; }
      if (J.length) { const g = mk(P, Q, null, CC, J, railM()); if (T.DoubleSide) railM().side = T.DoubleSide; g.castShadow = true; }
      return true;
    };
    return { make };
  };
})();
