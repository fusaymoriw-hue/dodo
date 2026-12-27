// v15.78f244 車窓の棚田と段々畑：斜面の同じ高さの線にそって曲がる段。石垣か草の土手、ふちの低いあぜ、1枚ごとの田畑の色。
// 前は長さ10mの箱を並べていて、まっすぐな板が斜面に浮いて見えた。段の高さ・石垣の割合・田畑の区切りは作ったもの（手本の写真なし）。
(function () {
  'use strict';
  window.__SW_DANDA = function (K) {
    const { T } = K; // ST：1段の高さ(m)。急な所1.4、ゆるい所0.7。土地の高さ0から数えるので、区画の境でも段がつながる
    const fr = (v) => v - Math.floor(v), hs = (a, b, c) => fr(Math.sin(a * 127.1 + b * 311.7 + (c || 0) * 74.7) * 43758.5453), sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    // o: { g, M, x0, L, s, zc, dA, dB, d0, GH, cvU, sOf, block(u,d), same(u), next, wall:'stone'|'grass', max＝急さの上限, face(k,n)→{m,col}, grass, stoneC, light, tree(u,z) }
    const make = (o) => {
      const { x0, L, s, zc, dA, dB, GH, M } = o, ST = o.st, NC = Math.round(L / (o.light ? 5 : 2.5)), dx = L / NC, EX = Math.round(12.5 / dx), gy = o.g.position.y, dE = dB + (o.next ? 10 : 0), up = GH(x0 + L / 2, zc + s * dB) > GH(x0 + L / 2, zc + s * dA);
      const lev = new Map(), put = (n, c, lo, hi) => { let a = lev.get(n); if (!a) lev.set(n, a = new Map()); a.set(c, [lo, hi]); };
      for (let c = -EX; c <= NC + EX; c++) { const u = x0 + c * dx; if ((c < 0 || c > NC) && !o.same(u)) continue;
        let h0 = GH(u, zc + s * dA) / ST, n = up ? Math.ceil(h0) : Math.floor(h0), pd = null, back = 0;
        for (let d = dA + 1; d <= dE; d += 1) { const h = GH(u, zc + s * d) / ST; back = Math.max(back, up ? h0 - h : h - h0);
          for (let q = 0; q < 6 && (up ? h >= n : h <= n); q++) { const dc = d - 1 + (Math.abs(h - h0) < 1e-6 ? 0 : (n - h0) / (h - h0)), w = pd == null ? 0 : dc - pd;
            if (pd != null && pd >= o.d0 && pd < dB && back < 0.12 && w > ST / o.max && w < (o.wide || 17) && !o.block(u, (pd + dc) / 2, w / 2)) { if (up) put(n - 1, c, pd, dc); else put(n, c, dc, pd); }
            pd = dc; n += up ? 1 : -1; back = 0; }
          h0 = h; } }
      const runs = []; for (const [n, A] of lev) { let r = null; for (let c = -EX; c <= NC + EX + 1; c++) { const q = A.get(c), p = A.get(c - 1); if (r && (!q || !p || Math.abs(q[0] - p[0]) > dx * 1.5 || Math.abs(q[1] - p[1]) > dx * 1.5)) { runs.push({ n, a: r.a, b: c - 1, A }); r = null; } if (q && !r) r = { a: c }; } }
      for (const r of runs) { const e0 = r.a > -EX, e1 = r.b < NC + EX, ab = (c) => Math.round(o.sOf(x0 + c * dx) / 5); if (e0) r.a += Math.floor(hs(ab(r.a), r.n, 1) * 13 / dx); if (e1) r.b -= Math.floor(hs(ab(r.b), r.n, 2) * 13 / dx); r.ok = (r.b - r.a) * dx >= (e0 && e1 ? 14 : 8); r.k = (c) => Math.min(e0 ? sm((c - r.a) * dx / 5) : 1, e1 ? sm((r.b - c) * dx / 5) : 1); }
      const has = (n, r) => runs.some((q) => q.ok && q.n === n && q.a < r.b && q.b > r.a), OK = runs.filter((r) => r.ok && r.b > 0 && r.a < NC && (has(r.n - 1, r) || has(r.n + 1, r))); if (!OK.length) return 0;
      const B = new Map(), cc = new T.Color(), quad = (m, col, k, a, b, c, d, soft) => { let q = B.get(m); if (!q) B.set(m, q = { P: [], N: [], U: [], C: [] }); cc.set(col).multiplyScalar(k); for (const t of [[a, b, c], [b, d, c]]) { const [p, v, w] = t, e = [v[0] - p[0], v[1] - p[1], v[2] - p[2]], f = [w[0] - p[0], w[1] - p[1], w[2] - p[2]]; let N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; let l = Math.hypot(...N); if (l < 1e-7) continue; if (soft) { N[1] += (N[1] < 0 ? -1 : 1) * l * soft; l = Math.hypot(...N); } /* 草の土手は葉が上を向くので、立った面でも暗くしすぎない */ const sg = N[1] < 0 ? -1 : 1, T3 = sg < 0 ? [p, w, v] : t; for (const x of T3) { q.P.push(x[0], x[1], x[2]); q.N.push(N[0] / l * sg, N[1] / l * sg, N[2] / l * sg); q.U.push(x[3], x[4]); q.C.push(cc.r, cc.g, cc.b); } } };
      const ro = 0.62;
      for (const r of OK) { const top = (r.n + 1) * ST, prof = (c) => { const [lo, hi] = r.A.get(c), u = x0 + c * dx, k = r.k(c), dir = Math.sign(hi - lo), w = Math.abs(hi - lo), kw = 0.25 + 0.75 * k, ab = o.sOf(u), wv = (hs(Math.round(ab / dx), r.n, 9) - 0.5) * 0.12;
          return [[0, -0.35 / ST], [ro, 1.07], [ro + 0.42, 1.07], [ro + 0.66, 0.96], [w, 0.96]].map(([e, y], i) => { const t = Math.min(1, e / w), t2 = 0.5 + (t - 0.5) * kw, d = lo + dir * (w * t2 + (i < 4 ? wv : 0)), g = (r.n + t2) * ST, yy = g + ((r.n + y) * ST - g) * k + 0.03 * (i > 0 ? 1 : 0), q = o.cvU(u, zc + s * d); return [q[0], yy - 1.07 - gy, q[1], ab, i < 2 ? yy : d]; }); };
        let P = null; for (let c = Math.max(0, r.a); c <= Math.min(NC, r.b); c++) { const q = prof(c); if (P) { const um = o.sOf(x0 + (c - 0.5) * dx), wd = 26, sh = hs(r.n, 3, s) * wd, pi = Math.floor((um + sh) / wd), pj = pi + (fr((um + sh) / wd) > 0.3 + 0.4 * hs(pi, r.n, 4) ? 0.5 : 0), F = o.face(hs(pj, r.n, 5 + s), hs(pj, r.n, 6 + s)), v = 0.9 + 0.2 * hs(pj, r.n, 7), gv = 0.88 + 0.24 * hs(Math.floor(um / 5), r.n, 8);
            if (o.wall === 'stone') { const hh = (x, c) => { const q = o.sOf(x0 + c * dx) / 11, i = Math.floor(q), t = 0.4 + 0.3 * (hs(i, r.n, 11) + (hs(i + 1, r.n, 11) - hs(i, r.n, 11)) * sm(q - i)); return x[0].map((v, i) => v + (x[1][i] - v) * t); }, a = P.st || hh(P, c - 1), b = q.st = hh(q, c); quad(M.stone, o.stoneC, gv, P[0], q[0], a, b, 0.35); quad(M.terr, o.grass, gv * 1.1, a, b, P[1], q[1], 0.9); } /* 下は石積み、上は草 */ else quad(M.terr, o.grass, gv * 1.1, P[0], q[0], P[1], q[1], 0.9);
            quad(M.terr, o.grass, gv, P[1], q[1], P[2], q[2]); quad(M.terr, o.grass, gv * 0.94, P[2], q[2], P[3], q[3]);
            if (P.pj != null && P.pj !== pj) { const y = 0.13, up1 = (a, dz) => { const b = a.slice(); b[1] += dz; return b; }, mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), t = 0.5 / dx, a0 = P[3], a1 = P[4], b0 = mix(P[3], q[3], t), b1 = mix(P[4], q[4], t), m0 = up1(mix(a0, b0, 0.5), y), m1 = up1(mix(a1, b1, 0.5), y); quad(M.terr, o.grass, gv, a0, m0, a1, m1); quad(M.terr, o.grass, gv * 0.92, m0, b0, m1, b1); quad(F.m, F.col, v, b0, q[3], b1, q[4], 1.2); }
            else quad(F.m, F.col, v, P[3], q[3], P[4], q[4], 1.2);
            q.pj = pj; if (o.flds && c % 2 === 0) { const [lo, hi] = r.A.get(c), a = Math.min(lo, hi) + 0.5, b = Math.max(lo, hi) - 0.2; if (r.k(c) > 0.5) o.flds.push([x0 + (c - 2) * dx, x0 + c * dx, Math.min(zc + s * a, zc + s * b), Math.max(zc + s * a, zc + s * b)]); } /* 田の中に草むらを生やさない */ if (o.tree && c % Math.round(5 / dx) === 0 && r.k(c) > 0.6) { const [lo, hi] = r.A.get(c); if (Math.abs(hi - lo) > 3) o.tree(x0 + c * dx, zc + s * (lo + (hi - lo) * 0.62), top); } } P = q; } }
      let n = 0; for (const [m, q] of B) { const ge = new T.BufferGeometry(); for (const [k, A, z] of [['position', q.P, 3], ['normal', q.N, 3], ['uv', q.U, 2], ['color', q.C, 3]]) ge.setAttribute(k, new T.BufferAttribute(new Float32Array(A), z)); const me = new T.Mesh(ge, m); me.receiveShadow = true; Object.assign(me.userData, { noLift: true, rock: true, danda: [x0 + L / 2, q.P.length, s], lx: x0 + L / 2, lz: zc + s * (dA + dB) / 2 }); o.g.add(me); n++; }
      return n;
    };
    return { make };
  };
})();
