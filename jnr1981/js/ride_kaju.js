// v15.78f412 奥の丘の果樹園：線路から150mより奥の果樹園の丘が、木のない一面の草に見えた（近い所だけに木があった）。
// 手本：国土地理院の1974〜78年のカラー空中写真（蒲原の北、北緯35.12 東経138.60）。段々のみかん畑が丘の形にそって並び、間に杉などの林がまざる。
// 段の石垣の高さ・木の間かく・林のまざる割合は作ったもの。
(function () {
  'use strict';
  window.__SW_KAJU = function (K) {
    const { T } = K, fr = (v) => v - Math.floor(v), hs = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453), sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    const nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = sm(x - i), g = sm(y - j); return (hs(i, j) * (1 - f) + hs(i + 1, j) * f) * (1 - g) + (hs(i, j + 1) * (1 - f) + hs(i + 1, j + 1) * f) * g; };
    // 果樹園の丘にまざる林（防風林や、植えていない尾根）。地面の色を決める所と、木を植える所で同じ式
    const grove = (a, d) => nz(a / 74 + 11, d / 58 + 5) + (nz(a / 23 + 3, d / 19 + 7) - 0.5) * 0.3 > 0.655;
    // o: { pos, fv, nd, U, DU, s, sOf, orch(u,d), cut(u), warm, col[], light, out, M, G }
    const plant = (o) => {
      const { pos, fv, nd, U, DU, s } = o, x0 = U[0], L = U[U.length - 1] - x0, a0 = o.sOf(x0), a1 = o.sOf(x0 + L), sg = a1 > a0 ? 1 : -1, W = { P: [], N: [], C: [] };
      const at = (u, d) => { const fu = Math.max(0, Math.min(U.length - 1.001, (u - x0) / L * (U.length - 1))), a = Math.floor(fu), g = fu - a, r = [0, 0, 0]; let f = 0; for (let k = 0; k < 2; k++) { const D = DU[a + k]; let b = 0; while (b < nd - 2 && D[b + 1] < d) b++; const h = Math.max(0, Math.min(1, (d - D[b]) / Math.max(0.01, D[b + 1] - D[b]))), q = (a + k) * nd + b, w = k ? g : 1 - g; for (let c = 0; c < 3; c++) r[c] += (pos[q * 3 + c] * (1 - h) + pos[q * 3 + 3 + c] * h) * w; f += (fv[q] * (1 - h) + fv[q + 1] * h) * w; } r.push(f); return r; };
      let n = 0;
      // 列は丘の横の向きに、ゆるく波打って続く。区画をまたいでも続くように、路線の上の距離で置く
      const SZ = o.light ? 11 : 5.6, SU = o.light ? 9 : 4.3;
      for (let j = Math.floor(146 / SZ); j * SZ < 470; j++) { const far = j * SZ > 300 ? 1.35 : 1, su = SU * far, k0 = Math.ceil(Math.min(a0, a1) / su), k1 = Math.floor((Math.max(a0, a1) - 0.01) / su); if (far > 1 && j % 2 && !o.light && j * SZ > 370) continue; let pv = null;
        for (let k = k0 - 1; k <= k1; k++) { const e = hs(k * 1.7 + 3, j * 2.9 + s), ab = k * su + (e - 0.5) * 1.1, wv = (nz(ab / 46 + 2, j * SZ / 90 + s * 3 + 40) - 0.5) * 26, d = j * SZ + wv + (hs(k, j + 9) - 0.5) * 0.7, u = x0 + (ab - a0) * sg; if (d < 152 || d > 466 || d > o.cut(u) - 5) { pv = null; continue; }
          const ed = u < x0 || u > x0 + L; if (!o.orch(u, d) || grove(o.sOf(u), s * d)) { pv = null; continue; } const p = at(u, d); if (p[3] > 0.3) { pv = null; continue; } const q = at(u, d - 6), sl = (p[1] - q[1]) / 6, miss = hs(k * 3.1, j * 1.3 + 5) < 0.05 + 0.3 * sm((nz(ab / 31 + 8, d / 27) - 0.62) / 0.1);
          if (!ed && !miss) { const v = 0.78 + 0.4 * hs(k + 5, j * 7), c = o.col[Math.floor(hs(k * 2.3, j + 31) * o.col.length)], h = ((o.light ? 3.6 : 2.4) + hs(k + 2, j * 5.3) * 1.1) * (0.74 + 0.5 * nz(ab / 52 + 17, d / 44 + 3)); /* 畑ごとに、木の年（大きさ）がちがう */ o.out.push({ kd: 'kaju', s, u, d, X: p[0], Y: p[1] - 0.05, Z: p[2], hh: h * (far > 1 ? 1.12 : 1), w: h * (1.4 + 0.35 * hs(k, j + 77)) * far, r0: hs(k + 8, j) * 3.14, vt: e < 0.5 ? 0 : 1, c: [c[0] * v, c[1] * v, c[2] * v] }); n++; }
          // 急な所は、木の列の下に低い石垣（寒い所は草の土手なので置かない）
          if (o.warm && !o.light && Math.abs(sl) > 0.17) { const t = Math.sign(sl), g = at(u, d - t * 1.9), y = p[1], h0 = Math.min(1.05, Math.abs(sl) * 3.4) * (0.55 + 0.75 * nz(ab / 13, j * 3.1)) * sm((nz(ab / 24 + 3, j * 2.3 + 9) - 0.2) / 0.16), X = [g[0], g[1], g[2], y, h0]; if (pv && Math.hypot(pv[0] - X[0], pv[2] - X[2]) < su * 1.7) { const A = pv, B = X, f = 0.62 + 0.55 * hs(k * 5.1, j + 13), C = o.wall, ln = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1; let nx = -(B[2] - A[2]) / ln, nzv = (B[0] - A[0]) / ln; const cu = at(u, d - 20); if ((nx * (cu[0] - B[0]) + nzv * (cu[2] - B[2])) * t < 0) { nx = -nx; nzv = -nzv; } const v = [[A[0], A[1] - 0.4, A[2]], [B[0], B[1] - 0.4, B[2]], [B[0], B[1] + B[4], B[2]], [A[0], A[1] + A[4], A[2]]]; for (const i of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) { W.P.push(...v[i]); W.N.push(nx * 0.8, 0.6, nzv * 0.8); const m = f * (i > 1 ? 1.08 : 0.7); const gr = 0.45 * nz(ab / 9 + 5, j * 1.9); W.C.push(C[0] * m * (1 - gr * 0.5), C[1] * m, C[2] * m * (1 - gr * 0.6)); } } pv = X; } else pv = null; } }
      if (W.P.length) { const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(W.P), 3)); ge.setAttribute('normal', new T.BufferAttribute(new Float32Array(W.N), 3)); ge.setAttribute('color', new T.BufferAttribute(new Float32Array(W.C), 3)); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(W.P.length / 3 * 2), 2)); const m = new T.Mesh(ge, o.M.vc); m.userData.keep = true; o.G.add(m); }
      return n; };
    return { grove, plant };
  };
})();
