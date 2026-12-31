// v15.78f414 海ぞいの護岸：波返しのついたコンクリートの壁と、かみ合って積まれた消波ブロック（足4本の形）。
// 手本：国土地理院の1974〜78年のカラー空中写真（青海川の駅の下の浜、波根の海岸）で、線路のすぐ下の細い護岸と浜を見た。
// ブロックの短い足・角ばった面・茶がかった灰色・水ぎわの黒ずみは、Commons の親不知の写真（2015年）を見た。壁の断面と積み方は作ったもの。
(function () {
  'use strict';
  window.__SW_UMIGAN = function (K) {
    const { T } = K, fr = (v) => v - Math.floor(v), hs = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
    const lin = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = 1000; t.anisotropy = 8; return t; };
    let mW = null, mB = null, mF = null, tetra = null;
    const rng = (q) => () => (q = (q * 16807) % 2147483647) / 2147483647;
    // 壁の絵：横10m（目地2本）、縦は断面にそった長さ6m。上ほど白く、目地から雨だれ、下ほど黒ずむ
    const matW = () => mW || (mW = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, map: canvas(1024, 512, (g, w, h) => {
      const r = rng(77); g.fillStyle = '#d4cfc2'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 900; k++) { const x = r() * w, y = r() * h, R = 6 + r() * 44, a = 0.02 + r() * 0.05; g.fillStyle = r() < 0.5 ? `rgba(110,104,90,${a})` : `rgba(240,236,224,${a})`; for (const d of [0, -w, w]) { g.beginPath(); g.ellipse(x + d, y, R, R * 0.5, 0, 0, 7); g.fill(); } }
      for (let k = 0; k < 150; k++) { const x = r() * w, y = h * 0.36 + r() * h * 0.4, l = 40 + r() * 170, q = 2 + r() * 9, G = g.createLinearGradient(0, y, 0, y + l), a = 0.08 + r() * 0.2; G.addColorStop(0, `rgba(70,64,52,${a})`); G.addColorStop(1, 'rgba(70,64,52,0)'); g.fillStyle = G; g.fillRect(x, y, q, l); }
      for (let k = 0; k < 9000; k++) { const v = r() < 0.5 ? 60 : 245; g.fillStyle = `rgba(${v},${v},${v - 8},0.09)`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
      for (const x of [2, w / 2 + 2]) { g.fillStyle = 'rgba(52,48,40,0.75)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(70,64,52,0.16)'; g.fillRect(x - 9, 0, 21, h); }
      for (const y of [0.45, 0.72]) { g.fillStyle = 'rgba(70,64,52,0.22)'; g.fillRect(0, h * y, w, 2); }
      }) }));
    const matB = () => mB || (mB = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, map: canvas(256, 256, (g, w, h) => { const r = rng(9); g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, w, h); for (let k = 0; k < 1500; k++) { const x = r() * w, y = r() * h, q = 1 + r() * 9, v = r() < 0.55 ? 70 : 250; g.fillStyle = `rgba(${v},${v},${v},${0.04 + r() * 0.12})`; g.beginPath(); g.ellipse(x, y, q, q * (0.4 + r()), r() * 3, 0, 7); g.fill(); } }) }));
    const matF = () => mF || (mF = new T.MeshStandardMaterial({ color: '#f4f8f8', roughness: 0.9, transparent: true, depthWrite: false, map: canvas(512, 128, (g, w, h) => { const r = rng(31); g.clearRect(0, 0, w, h); for (let k = 0; k < 2600; k++) { const y = Math.pow(r(), 1.7) * h * 0.94, x = r() * w, q = 1.2 + r() * 6 * (1 - y / h) + 1; g.strokeStyle = g.fillStyle = `rgba(255,255,255,${(0.12 + 0.5 * r()) * (1 - y / h)})`; for (const d of [0, -w, w]) { g.beginPath(); g.ellipse(x + d, y, q * 1.8, q * 0.7, (r() - 0.5) * 0.6, 0, 7); if (r() < 0.45) g.fill(); else g.stroke(); } } }) }));
    // 足4本のブロック（高さ約2.3m）。面は平らに。1こ 4×(6×2+4)＝64枚
    const TET = () => { if (tetra) return tetra; const N = 6, P = [], dirs = [[0, 1, 0], [0.9428, -0.3333, 0], [-0.4714, -0.3333, 0.8165], [-0.4714, -0.3333, -0.8165]];
      for (const d of dirs) { const a = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = cr(a, d), l = Math.hypot(...x), e = x.map((v) => v / l), f = cr(d, e), ring = (r, h) => Array.from({ length: N }, (_, i) => { const t = i / N * 6.28318, c = Math.cos(t) * r, q = Math.sin(t) * r; return [0, 1, 2].map((k) => d[k] * h + e[k] * c + f[k] * q); });
        const A = ring(0.52, 0.16), B = ring(0.33, 1.42), C = ring(0.25, 1.5);
        for (const [U, V] of [[A, B], [B, C]]) for (let i = 0; i < N; i++) { const j = (i + 1) % N; P.push([U[i], U[j], V[j]], [U[i], V[j], V[i]]); }
        for (let i = 1; i < N - 1; i++) P.push([C[0], C[i], C[i + 1]]); }
      return (tetra = P); };
    const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    // o: { g, x0, L, zc, s, sOf, cvU, D(u), top(u), sea(u), tet(u), light, snow }  D＝壁の線までの距離、top＝壁の上、sea＝海面（どれも g の中の高さ）
    const wall = (o) => {
      const { g, x0, L, zc, s, sOf, cvU } = o, mk = () => ({ P: [], N: [], U: [], C: [], I: [] }), W = mk(), B = mk(), F = mk();
      const V = (u, d, y) => { const c = cvU(u, zc + s * d); return [c[0], y, c[1]]; };
      const put = (b, m, sh) => { if (!b.I.length) return; const ge = new T.BufferGeometry(); for (const [n, A, k] of [['position', b.P, 3], ['normal', b.N, 3], ['uv', b.U, 2]].concat(b.C.length ? [['color', b.C, 3]] : [])) ge.setAttribute(n, new T.BufferAttribute(new Float32Array(A), k)); ge.setIndex(b.I); const q = new T.Mesh(ge, m); q.userData.noLift = true; q.castShadow = sh; q.receiveShadow = true; g.add(q); return q; };
      // 断面 [壁の線からの出, 上からの高さ, 明るさ, 断面にそった長さ]。陸がわ→天ば→波返し→海へ広がるすそ
      const PR = o.snow ? /* v15.78f417 天ばに、まるく積もった雪（1〜4番の面） */ [[-0.4, -3.4, 0.8, 5.6], [-0.4, -0.1, 0.9, 2.2], [-0.36, 0.1, 0.9, 2.1], [-0.16, 0.2, 1, 1.9], [0.32, 0.2, 1, 1.5], [0.62, 0.08, 0.92, 1.35], [0.68, -0.08, 0.86, 1.25], [0.64, -0.24, 0.8, 1.1], [0.36, -0.55, 0.55, 0.8], [0.26, -0.95, 0.66, 1.4], [0.34, -1.6, 0.8, 2.4]] : [[-0.4, -3.4, 0.8, 5.6], [-0.34, -0.04, 0.95, 2.2], [-0.3, 0, 1.06, 2.1], [0.34, 0, 1.06, 1.5], [0.62, -0.05, 1.04, 1.3], [0.64, -0.24, 0.8, 1.1], [0.36, -0.55, 0.55, 0.8], [0.26, -0.95, 0.66, 1.4], [0.34, -1.6, 0.8, 2.4]];
      const st = []; for (let k = 0; k <= 10; k++) { const u = x0 - 0.02 + (L + 0.04) * k / 10; st.push({ u, d: o.D(u), t: o.top(u), w: o.sea(u), ok: o.on(u) }); }
      const sg = (k) => k >= 0 && k < 10 && st[k].ok && st[k + 1].ok;
      const rows = st.map((e) => { const l = PR.slice(); if (e.t - e.w > 1.6) l.push([0.34 + (e.t - e.w + 1.4 - 1.6) * 0.32, e.w - e.t - 1.4, 0.7, 2.4 + e.t - e.w]); else l.push([0.5, Math.min(-2.2, e.w - e.t - 1.4), 0.7, 3.4]); return l.map(([a, y, c, v]) => { const Y = e.t + y, wet = Math.max(0, Math.min(1, (e.w + 0.9 - Y) / 0.7)) * (a > 0 ? 1 : 0); return { p: V(e.u, e.d + a, Y), v: v / 6, c: c * (1 - 0.5 * wet), u: sOf(e.u) / 10 }; }); });
      const cW = o.snow ? lin('#8b9399') : lin('#aaa598');
      const quad = (b, q, col, out) => { let a = [0, 1, 2].map((k) => q[1].p[k] - q[0].p[k]), c = [0, 1, 2].map((k) => q[2].p[k] - q[0].p[k]), n = cr(a, c); const l = Math.hypot(...n) || 1; n = n.map((v) => v / l); const fl = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0; if (fl) n = n.map((v) => -v); const k = b.P.length / 3; for (const e of q) { b.P.push(...e.p); b.N.push(...n); b.U.push(e.u, 1 - e.v); b.C.push(col[0] * e.c, col[1] * e.c, col[2] * e.c); } if (fl) b.I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else b.I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); };
      const mid = V(x0 + L / 2, 0, 0), far = V(x0 + L / 2, 50, 0), oz = [(far[0] - mid[0]) / 50, 0, (far[2] - mid[2]) / 50];
      for (let k = 0; k < 10; k++) if (sg(k)) for (let j = 0; j < PR.length; j++) { const A = rows[k], C = rows[k + 1], a = j < PR.length - 1 ? [PR[j], PR[j + 1]] : [[0.3, -1.6], [1, -3]], nx = -(a[1][1] - a[0][1]), ny = a[1][0] - a[0][0]; const cc = o.snow && j >= 1 && j <= 5 ? lin('#eaeff3') : cW; quad(W, [A[j], C[j], A[j + 1], C[j + 1]], cc, [oz[0] * nx, ny, oz[2] * nx]); }
      // となりの区画に壁がない所は、はしをふさぐ
      const ends = []; for (let k = 0; k <= 10; k++) for (const e of [-1, 1]) if (sg(e < 0 ? k : k - 1) && !(k === (e < 0 ? 0 : 10) ? st[k].ok && o.next(e) : sg(e < 0 ? k - 1 : k))) ends.push([k, e]);
      for (const [k, e] of ends) { const q = rows[k], dx = V(st[k].u + e, 0, 0), dy = V(st[k].u, 0, 0), ox = [dx[0] - dy[0], 0, dx[2] - dy[2]]; for (let j = 0; j < 4; j++) { const E = (i) => ({ ...q[i], u: q[i].v }); quad(W, [E(j), E(j + 1), E(q.length - 1 - j), E(q.length - 2 - j)], cW, ox); } }
      put(W, matW(), true);
      // 消波ブロック：壁ぎわから海へ下る山に、向きをばらばらにかみ合わせる
      const tone = lin('#948d7c'), PI2 = 6.28318, T4 = TET(), sk = o.light ? 1.35 : 1, pt = 1.95 * sk, foot = [];
      const q0 = Math.ceil(sOf(x0) / pt * Math.sign(sOf(x0 + 1) - sOf(x0))), dir = Math.sign(sOf(x0 + 1) - sOf(x0)) || 1, S0 = sOf(x0);
      for (let i = q0; ; i++) { const u = x0 + (i * pt - S0 * dir); if (u >= x0 + L) break; if (u < x0 || !o.tet(u) || !o.on(u)) continue; const d0 = o.D(u), t = o.top(u), w = o.sea(u), H = Math.max(1.0, Math.min(3.2, (t - w) * 0.8)); let e = 2.05;
        for (let r = 0; r < (o.light ? 3 : 7); r++) { const h = (k) => hs(i * 1.37 + k * 5.1, r * 3.3 + s * 2 + 40), y = w + H - 0.75 - (e - 2.05) * 0.62 + (h(1) - 0.5) * 0.5; if (y < w - 1.1 && r > 1) break; const gd = o.ground(u, d0 + e); if (gd > w + 0.05 && r > 2) break; const cu = u + ((r % 2) * 0.5 + (h(2) - 0.5) * 0.5) * pt, c = V(cu, d0 + e + (h(3) - 0.5) * 0.5, Math.max(y, gd + 0.25, w - 0.75)), z = (0.9 + h(4) * 0.16) * sk;
          const a = h(5) * PI2, b = h(6) * PI2, g1 = h(7) * PI2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g1), sg = Math.sin(g1);
          const R = (p) => { let [x, yy, zz] = p; [x, zz] = [x * ca - zz * sa, x * sa + zz * ca]; [yy, zz] = [yy * cb - zz * sb, yy * sb + zz * cb]; [x, zz] = [x * cg - zz * sg, x * sg + zz * cg]; return [x * z, yy * z, zz * z]; }, lum = 0.82 + h(8) * 0.36;
          for (const tr of T4) { const p = tr.map(R), n = cr([0, 1, 2].map((k) => p[1][k] - p[0][k]), [0, 1, 2].map((k) => p[2][k] - p[0][k])), l = Math.hypot(...n) || 1, k = B.P.length / 3; if (n[1] / l < -0.55) continue; // 下向きの面は見えない
            for (const v of p) { const Y = c[1] + v[1], wet = Math.max(0, Math.min(1, (w + 0.75 - Y) / 0.45)), dep = Math.max(0.42, Math.min(1, 0.72 + v[1] * 0.3)), q = lum * dep * (1 - 0.6 * wet); B.P.push(c[0] + v[0], Y, c[2] + v[2]); B.N.push(n[0] / l, n[1] / l, n[2] / l); B.U.push((v[0] + v[1] * 0.6 + h(9)) * 0.45, (v[2] + v[1] * 0.8) * 0.45); const sn = o.snow && n[1] / l > 0.38 + (h(8) - 0.5) * 0.3 && wet < 0.25; if (sn) B.C.push(0.8 * Math.max(0.75, dep), 0.85 * Math.max(0.77, dep), 0.9 * Math.max(0.8, dep)); else B.C.push(tone[0] * q, tone[1] * q * (1 + 0.05 * wet), tone[2] * q); }
            B.I.push(k, k + 1, k + 2); }
          e += 1.7 * sk; }
        foot.push([u, d0, H]); }
      // すき間の奥は暗い石の山
      if (foot.length) { const dk = lin('#2c2a25'); for (let k = 0; k < 10; k++) { const A = st[k], C = st[k + 1]; if (!sg(k) || !o.tet((A.u + C.u) / 2)) continue; const pr = (e) => { const H = Math.max(1.0, Math.min(3.2, (e.t - e.w) * 0.8)), a = [0.2, 1.4, 1.5 + (H + 0.6) / 0.62], y = [H - 1.1, H - 1.2, -1.2]; return a.map((q, j) => ({ p: V(e.u, e.d + q, e.w + y[j]), c: 1, u: e.u / 3, v: j })); }, a = pr(A), c = pr(C); for (let j = 0; j < 2; j++) quad(B, [a[j], c[j], a[j + 1], c[j + 1]], dk, [0, 1, 0]); } }
      const mb = put(B, matB(), true);
      // すその白い波
      if (foot.length && !o.light) { for (let k = 0; k < 10; k++) { const A = st[k], C = st[k + 1]; if (!sg(k) || !o.tet((A.u + C.u) / 2)) continue; const k0 = F.P.length / 3; for (const e of [A, C]) { const H = Math.max(1.0, Math.min(3.2, (e.t - e.w) * 0.8)), S = sOf(e.u), d1 = e.d + 0.3 + H / 0.62; for (const [q, v] of [[d1, 1], [d1 + 3.6 + 1.6 * Math.sin(S * 0.21) + Math.sin(S * 0.53), 0]]) { F.P.push(...V(e.u, q, e.w + 0.07)); F.N.push(0, 1, 0); F.U.push(S / 14, v); } } const p = F.P, ar = (p[k0 * 3 + 6] - p[k0 * 3]) * (p[k0 * 3 + 5] - p[k0 * 3 + 2]) - (p[k0 * 3 + 8] - p[k0 * 3 + 2]) * (p[k0 * 3 + 3] - p[k0 * 3]); if (ar < 0) F.I.push(k0, k0 + 2, k0 + 1, k0 + 1, k0 + 2, k0 + 3); else F.I.push(k0, k0 + 1, k0 + 2, k0 + 2, k0 + 1, k0 + 3); } const m = put(F, matF(), false); if (m) m.renderOrder = 2; }
      return mb;
    };
    return { wall };
  };
})();
