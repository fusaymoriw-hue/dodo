// v15.78f361 山の森：雪のない季節の近くの山に、木の頭をすき間なく植える（葉の模様を引きのばして貼った面に見えた）。
// 手本：国土地理院の1970年代の空中写真（木曽福島・新見・日田、z17）。木の頭がすき間なく並び、杉の植林と雑木林が大きなまとまりで分かれる。
// 杉と雑木の分かれ方・若い植林の区画は、station_walk3d.js の landM の絵の計算と同じ式で決めて、下の地面の絵と合わせる。
(function () {
  'use strict';
  window.__SW_MORI = function () {
    const fr = (v) => v - Math.floor(v), md = (v) => v - 911 * Math.floor(v / 911), sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    const shK = (a, b, c) => { a = fr(md(a) * 0.1031); b = fr(md(b) * 0.1031); c = fr(md(c) * 0.1031); const d = a * (c + 31.32) + b * (b + 31.32) + c * (a + 31.32); return fr((a + d + b + d) * (c + d)); };
    const sh3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let f = x - i, g = y - j, h = z - k; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); h = h * h * (3 - 2 * h); const m = (a, b, t) => a + (b - a) * t;
      return m(m(m(shK(i, j, k), shK(i + 1, j, k), f), m(shK(i, j + 1, k), shK(i + 1, j + 1, k), f), g), m(m(shK(i, j, k + 1), shK(i + 1, j, k + 1), f), m(shK(i, j + 1, k + 1), shK(i + 1, j + 1, k + 1), f), g), h); };
    const young = (x, y, z) => { const gx = x + (sh3(x / 46 + 3, y / 46 + 3, z / 46 + 3) - 0.5) * 52, gz = z + (sh3(x / 46 + 33, y / 46 + 33, z / 46 + 33) - 0.5) * 52, ix = Math.floor(gx / 170), iz = Math.floor(gz / 170); if (shK(ix, iz, 5) >= 0.26) return false;
      const g1 = shK(ix, iz, 17), g2 = shK(ix, iz, 29), g3 = shK(ix, iz, 43), an = g1 * 3.1416, px = (gx / 170 - ix - 0.5) * 170, pz = (gz / 170 - iz - 0.5) * 170; let qx = px * Math.cos(an) + pz * Math.sin(an); const qz = pz * Math.cos(an) - px * Math.sin(an); qx += qz * (g3 - 0.5) * 0.7; return Math.min(17 + 24 * g2 - Math.abs(qx), 28 + 26 * g3 - Math.abs(qz)) > -2; };
    const C = { spring: ['#c4d6a0', '#aec488', '#d0dea8', '#b9cc94'], summer: ['#b4c09e', '#9fb08c', '#c2ccaa', '#a9b896'], autumn: ['#c8c078', '#b4ae6c', '#d6c87c', '#bcb872'], winter: ['#a8ac84', '#9aa07a', '#b4b48c', '#949872'] }, A = ['#8a9150', '#9c984e', '#b0944a', '#a67a40', '#96603f'];
    const rgb = {}; const col = (h) => rgb[h] || (rgb[h] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }));
    return {
      // o: { pos, fv, rvd, nd, U, DU, s, season, lAu, south, au(0〜1), out }
      plant(o) {
        const { pos, fv, rvd, nd, U, DU, s, season } = o, hs = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453), nu = U.length;
        for (let a = 0; a < nu - 1; a++) for (let b = 0; b < nd - 1; b++) { const q0 = a * nd + b, q1 = q0 + nd; const fn = (fv[q0] ? 1 : 0) + (fv[q1] ? 1 : 0) + (fv[q0 + 1] ? 1 : 0) + (fv[q1 + 1] ? 1 : 0); if (fn < 2) continue; { let c = 0; for (let i = Math.max(0, a - 3); i <= Math.min(nu - 1, a + 3); i++) for (let j = Math.max(0, b - 1); j <= Math.min(nd - 1, b + 2); j++) if (fv[i * nd + j]) c++; if (c < 10) continue; } /* 草地にぽつんと残った点だけの森には植えない */
          const dA = DU[a][b], dB = DU[a][b + 1], dA1 = DU[a + 1][b], dB1 = DU[a + 1][b + 1]; if (dB < (o.tun ? 2 : 22) || dA > 480) continue; /* v15.78f444 300mで森が終わり、その上の山がのっぺりした面に見え、まばらな木だけが稜線に浮いていた（飛騨金山） */
          const i0 = q0 * 3, i1 = q1 * 3, wd = Math.max(0.5, dB - dA), lu = U[a + 1] - U[a], stp = Math.abs(pos[i0 + 4] - pos[i0 + 1]) / wd, dm = (dA + dB) / 2; if (!o.tun && stp < 0.08 && Math.abs(pos[i1 + 1] - pos[i0 + 1]) / lu < 0.08 && !(o.flat && o.flat(U[a], dm))) continue;
          const area = lu * wd * Math.min(2.2, Math.hypot(1, stp)), per = dm < 90 ? 21 : dm < 170 ? 27 : dm < 300 ? 38 : dm < 380 ? 54 : 74, want = area / per, n = Math.floor(want + hs(U[a] * 1.31 + 0.7, b * 3.7 + s));
          for (let k = 0; k < n; k++) { const e1 = hs(U[a] * 0.71 + k * 5.3, b * 7.1 + s), e2 = hs(U[a] * 1.17 + k * 3.1 + 9, b * 3.3 + s * 2), e3 = hs(U[a] * 0.53 + k * 7.7 + 4, b * 5.9 + s * 3), e4 = fr(e1 * 517.3 + e2 * 91.7), d = (dA + wd * e2) * (1 - e1) + (dA1 + (dB1 - dA1) * e2) * e1; if (d < (o.tun ? 0 : 24) || d > 468 || (d > 290 && o.cut && d > o.cut(U[a] + lu * e1) - 4)) continue;
            const fw = fn > 3 ? 1 : (fv[q0] * (1 - e1) + fv[q1] * e1) * (1 - e2) + (fv[q0 + 1] * (1 - e1) + fv[q1 + 1] * e1) * e2, at = (c) => (pos[i0 + c] * (1 - e1) + pos[i1 + c] * e1) * (1 - e2) + (pos[i0 + 3 + c] * (1 - e1) + pos[i1 + 3 + c] * e1) * e2, X = at(0), Y = at(1), Z = at(2), x = X + 500, y = Y + 500, z = Z + 500; if (fw < 0.45 + e4 * 0.2 || rvd[q0] < 7 || (o.tun ? o.tun(X, Y, U[a] + lu * e1) : young(x, y, z))) continue;
            const cdn = sh3(x / 83 + 7.3, y / 83 + 7.3, z / 83 + 7.3) + (sh3(x / 11, y / 11, z / 11) - 0.5) * 0.16, ced = cdn > 0.59, lone = !ced && e4 < 0.05, cd = ced || lone;
            let kd = cd ? 'cedar' : 'broad', c = col(C[season][Math.floor(e3 * 4)]), br = 0.86 + e4 * 0.3, h = cd ? (7 + e3 * 4.5 + sh3(x / 37 + 5, 0, z / 37 + 5) * 6) * (e4 > 0.93 ? 1.18 : 1) : 6.5 + e3 * 4.5, w = cd ? h * (0.36 + e1 * 0.1) : h * (0.92 + e1 * 0.3), sk = cd ? 0.22 : 0.36;
            if (cd) c = season === 'autumn' ? [0.72, 0.74, 0.62] : season === 'winter' ? [0.74, 0.74, 0.62] : [0.86, 0.90, 0.82];
            else if (season === 'autumn' && cdn < 0.55 && e4 < 0.35 + 0.6 * o.au) { kd = 'leafA'; const id = Math.pow(Math.max(0, Math.min(0.999, sh3(x / 31 + 1.7, y / 31 + 1.7, z / 31 + 1.7) * 0.7 + (e3 - 0.5) * 0.75 + 0.02)), 1.35); c = col(A[Math.floor(id * 5)]); }
            else if (season === 'winter' && e4 < o.bare) { kd = 'bareN'; c = [0.62, 0.64, 0.62]; sk = 0.12; br = 0.8 + e3 * 0.4; }
            if (dm > 170) { w *= dm > 380 ? 1.5 : dm > 300 ? 1.35 : 1.2; } o.out.push({ s, u: U[a] + lu * e1, d, X, Y: Y - h * sk + 0.6, Z, hh: h, w, r0: e2 * 3.14, vt: e4 > 0.5 ? 1 : 0, kd, c: [c[0] * br, c[1] * br, c[2] * br] }); } }
      },
      card(e, K) { for (let j = 0; j < 2; j++) { const cx = Math.cos(e.r0 + j * 1.571) * e.w / 2, cz = Math.sin(e.r0 + j * 1.571) * e.w / 2, n = K[0].length / 3; for (const [q, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const k = y ? 1.12 : 0.36; K[0].push(e.X + cx * q, e.Y - 0.6 + y * (e.hh + 0.6), e.Z + cz * q); K[1].push(0, 1, 0); K[2].push((e.vt + (q + 1) / 2) / 2, y); K[3].push(e.c[0] * k, e.c[1] * k, e.c[2] * k); } K[4].push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 2, n + 1, n, n + 3, n + 2); } }
    };
  };
})();
