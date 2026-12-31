// v15.78f424 竹やぶ：1本ずつの竿（節のある細い筒、先は弓なり）に、細かい葉の房の板を、枝のつく高さから先まで巻くようにつける。
// 手本：Commons の写真「Bamboo invading forest in Kamakura, Japan」（竿は灰緑で節に白い輪、葉はとても細かく、下の半分は竿だけが見える）と
//       「Bamboescheut bij de rivier Izumi in Yokohama, 30 Apr. 2011 a」（節の白い輪、足もとの枯れ葉）。1本の高さ・本数・しなり方は作ったもの。
(function () {
  'use strict';
  // 絵：左右2枚。それぞれ横0〜240に葉の房、右の絵の248〜254に竿。sn＝雪
  const paint = (g, w, h, v, rnd, shade, sn) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round'; const cx = 122, cy = h * 0.47, E = [0, 1, 2, 3].map(() => rnd() * 6.283);
    const wx = (y) => (v ? 0.16 + 0.84 * Math.pow(Math.max(0, Math.min(1, (y - 14) / (h * 0.72))), 0.8) : 1), rim = (a) => 0.80 + 0.12 * Math.sin(a * 3 + E[0]) + 0.09 * Math.sin(a * 5 + E[1]) + 0.07 * Math.sin(a * 11 + E[2]);
    const leaf = (x, y, a, l, wd, c) => { const p = Math.cos(a), q = Math.sin(a); g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + p * l * 0.35 - q * wd, y + q * l * 0.35 + p * wd, x + p * l, y + q * l); g.quadraticCurveTo(x + p * l * 0.35 + q * wd, y + q * l * 0.35 - p * wd, x, y); g.fill(); };
    // 小枝の先に、下を向いた葉が3〜6枚ひろがる
    const tuft = (x, y, d, n, L, b) => { const c0 = rnd(); for (let k = 0; k < n; k++) { const a = d + (k / Math.max(1, n - 1) - 0.5) * 1.9 + (rnd() - 0.5) * 0.4, u = b * (0.8 + 0.4 * rnd()); leaf(x, y, a, L * (0.75 + rnd() * 0.5), 1.0 + rnd() * 0.6, shade(sn ? (c0 < 0.5 ? '#586c42' : '#4b6240') : c0 < 0.12 ? '#9a9a5a' : c0 < 0.5 ? '#748c4c' : '#628046', u)); } };
    for (let k = 0; k < 9; k++) { const a = -1.57 + (rnd() - 0.5) * 3.6, r = 88 * (0.6 + rnd() * 0.35), y1 = cy + Math.sin(a) * r * 0.8 + 14, x1 = cx + Math.cos(a) * r * wx(y1); g.strokeStyle = '#66743c'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(cx, cy + 34); g.quadraticCurveTo((cx + x1) / 2, (cy + y1) / 2 - 20, x1, y1); g.stroke(); }
    for (const [n, k0, b, L] of [[430, 0.70, 0.54, 11], [330, 0.80, 0.78, 11], [270, 0.84, 1.0, 10.5]]) for (let i = 0; i < n; i++) { const a = rnd() * 6.283, q = Math.pow(rnd(), 0.55) * rim(a) * k0, y = cy + Math.sin(a) * q * 104, x = cx + Math.cos(a) * q * 104 * wx(y), up = (cy - y) / 100, cl = Math.sin(x * 0.075 + E[3]) * Math.cos(y * 0.09 + E[0]); if (b > 0.7 && cl < (b > 1 ? -0.15 : -0.5) && rnd() < 0.8) continue; tuft(x, y, 1.571 - (x - cx) / 104 * 0.85 + (rnd() - 0.5) * 0.7, 3 + Math.floor(rnd() * 4), L * (0.8 + rnd() * 0.4), b + 0.14 * up + 0.10 * cl); }
    // ふちから飛び出す細い小枝（切り抜いたような、かたいふちをなくす）
    for (let k = 0; k < 60; k++) { const a = rnd() * 6.283, y0 = cy + Math.sin(a) * 66, x0 = cx + Math.cos(a) * 66 * wx(y0), q = 0.86 + rnd() * 0.24, y1 = Math.max(6, Math.min(h - 6, cy + Math.sin(a) * 104 * q + 8)), x1 = Math.max(6, Math.min(234, cx + Math.cos(a) * 104 * q * wx(y1))), b = 0.8 + rnd() * 0.3; g.strokeStyle = shade('#6c7c46', b); g.lineWidth = 0.7; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); for (let j = 0; j < 6; j++) { const t = 0.2 + j * 0.16; tuft(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1.571 - (x1 - cx) / 104 * 0.9 + (rnd() - 0.5) * 0.9, 3 + (j & 1), 10.5, b); } }
    // 雪：葉の房の肩に、細かい粒が寄り集まってのる（むらにする）
    if (sn) { for (let i = 0; i < 150; i++) { const a = rnd() * 6.283, q = Math.pow(rnd(), 0.6) * rim(a) * 0.86, y = cy + Math.sin(a) * q * 96, x = cx + Math.cos(a) * q * 100 * wx(y), cl = Math.sin(x * 0.075 + E[3]) * Math.cos(y * 0.09 + E[0]); if (cl < -0.1 && y > cy - 55) continue; const L = 8 + rnd() * 15, sl = (x - cx) / 104 * 0.8 + (rnd() - 0.5) * 0.4, b = rnd(); for (let k = 0; k < 16; k++) { const u = (rnd() + rnd() - 1) * L, r = 1.4 + rnd() * 3.0 * (1 - Math.abs(u) / L); g.fillStyle = b + rnd() * 0.5 > 0.45 ? '#eef2f6' : '#d3dce6'; g.beginPath(); g.ellipse(x + u, y + u * sl + u * u / L * 0.35 + (rnd() - 0.6) * 5, r * 1.3, r * 0.8, sl, 0, 7); g.fill(); } } }
    if (v) { g.fillStyle = '#9aaa7c'; g.fillRect(245, 0, 11, h); for (let y = 0; y < h; y++) { const t = Math.sin(y * 0.13) * 0.06; g.fillStyle = `rgba(${rnd() < 0.5 ? '60,72,44' : '176,186,150'},${0.10 + t})`; g.fillRect(245, y, 11, 1); } for (let k = 0; k < 8; k++) { const y = k * h / 8 + 6; g.fillStyle = '#6b7852'; g.fillRect(245, y, 11, 1.6); g.fillStyle = '#c6ccb2'; g.fillRect(245, y + 1.6, 11, 2.2); } }
  };
  // ひとかぶ。v＝形の番号、far＝遠く用（本数を減らし、房を大きく）、sn＝雪の重みで先がたれる。大きさは横 4.8m・高さ 10.6m を 1 とする
  const geo = (T, v, far, sn) => {
    const P = [], N = [], U = [], C = [], I = [], B = [], W = 4.8, H = 10.6, hq = (k) => { const q = Math.sin((k + v * 61.3) * 87.531) * 43758.5453; return q - Math.floor(q); };
    const quad = (p, n, uv, c, base, two) => { for (const f of two ? [1, -1] : [1]) { const b = P.length / 3; for (let k = 0; k < 4; k++) { P.push(p[k][0] / W, p[k][1] / H, p[k][2] / W); N.push(...n[k]); U.push(uv[k][0], uv[k][1]); const q = c[k]; C.push(q[0], q[1], q[2]); B.push(base[0] / W, base[1] / W); } if (f > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2); } };
    const nm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
    const n = far ? 6 : 9;
    for (let k = 0; k < n; k++) {
      const a0 = k * 2.4 + hq(k) * 0.9, r0 = 0.35 + Math.sqrt((k + 0.5) / n) * 1.85, bx = Math.cos(a0) * r0, bz = Math.sin(a0) * r0, h = H * (0.74 + 0.36 * hq(k + 20)) * (1 - 0.05 * r0), ld = a0 + (hq(k + 40) - 0.5) * 1.6, lx = Math.cos(ld), lz = Math.sin(ld), L = (0.8 + 1.4 * hq(k + 60)) * (sn ? 1.6 : 1), dp = sn ? 0.17 : 0.10, br = 0.94 + 0.12 * hq(k + 80);
      const at = (t) => { const o = L * Math.pow(t, 2.7); return [bx + lx * o, h * (t - dp * Math.pow(Math.max(0, t - 0.62) / 0.38, 2.2)), bz + lz * o]; };
      // 竿：3面の筒
      const S = far ? 2 : 4, w0 = far ? 0.10 : 0.09; for (let s = 0; s < S; s++) { const t0 = -0.09 + s / S * 1.02, t1 = -0.09 + (s + 1) / S * 1.02, p0 = at(Math.max(0, t0)), p1 = at(t1); if (t0 < 0) p0[1] = t0 * h; const q0 = w0 * (1 - 0.72 * Math.max(0, t0)), q1 = w0 * (1 - 0.72 * t1);
        for (let j = 0; j < 3; j++) { const e0 = j * 2.0944 + a0, e1 = e0 + 2.0944, c0 = Math.cos(e0), s0 = Math.sin(e0), c1 = Math.cos(e1), s1 = Math.sin(e1), d0 = 0.72 + 0.3 * Math.max(0, t0), d1 = 0.72 + 0.3 * t1, g0 = [d0 * br, d0 * br, d0 * br], g1 = [d1 * br, d1 * br, d1 * br]; quad([[p0[0] + c1 * q0, p0[1], p0[2] + s1 * q0], [p0[0] + c0 * q0, p0[1], p0[2] + s0 * q0], [p1[0] + c0 * q1, p1[1], p1[2] + s0 * q1], [p1[0] + c1 * q1, p1[1], p1[2] + s1 * q1]], [nm(c1, 0.35, s1), nm(c0, 0.35, s0), nm(c0, 0.35, s0), nm(c1, 0.35, s1)], [[0.997, s / S], [0.965, s / S], [0.965, (s + 1) / S], [0.997, (s + 1) / S]], [g0, g0, g1, g1], [bx, bz], false); } }
      // 葉の房：枝のつく高さから先へ
      const m = far ? 5 : 12, ts = 0.38 + 0.16 * hq(k + 100); for (let j = 0; j < m; j++) { const i = k * 11 + j, nt = far ? 2 : 4, tip = j >= m - nt, f = Math.min(1, (j + 0.4 * hq(i + 200)) / (m - 1)), tj = m - 1 - j, t = tip ? (tj < nt / 2 ? 1.0 : 0.88) : ts + (0.84 - ts) * j / (m - nt - 1 || 1), c = at(t), e = at(t + 0.04), T0 = nm(e[0] - c[0], e[1] - c[1], e[2] - c[2]);
        const sx = (far ? 1.25 : 1) * (tip ? (tj < nt / 2 ? 0.34 : 0.56) : 0.60 + 0.34 * Math.sin((0.18 + 0.72 * f) * 3.1416)) * (0.85 + 0.3 * hq(i + 300)), sy = (far ? 1.25 : 1) * (tip ? 0.95 : 0.9) * (0.9 + 0.25 * hq(i + 330)), a = tip ? j * 1.571 + a0 : j * 2.4 + hq(i + 400) * 1.2 + a0, off = tip ? 0 : sx * 0.38, ox = Math.cos(a), oz = Math.sin(a), pc = [c[0] + ox * off, c[1] - (tip ? 0 : 0.28), c[2] + oz * off];
        // 板は竿にそって立ち、先は竿のしなりのとおりに曲がる
        const rt = a + 1.571 + (tip ? 0 : (hq(i + 500) - 0.5) * 1.4), d0 = Math.cos(rt) * T0[0] + Math.sin(rt) * T0[2], R0 = nm(Math.cos(rt) - T0[0] * d0, -T0[1] * d0, Math.sin(rt) - T0[2] * d0), tl = tip ? 0 : 0.30 * hq(i + 600), U0 = nm(T0[0] - ox * tl, T0[1], T0[2] - oz * tl), q = tip && tj < nt / 2 ? 0.5 : hq(i + 700) < 0.75 ? 0 : 0.5, fl = hq(i + 800) < 0.5, hu = hq(i + 900) - 0.5, base = (0.60 + 0.42 * (tip ? 1 : f)) * br * (0.86 + 0.28 * hq(i + 950));
        const p = [], nn = [], uv = [], cc = []; for (const [ku, kv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = pc[0] + R0[0] * ku * sx + U0[0] * kv * sy, y = pc[1] + R0[1] * ku * sx + U0[1] * kv * sy, z = pc[2] + R0[2] * ku * sx + U0[2] * kv * sy, l = base * (kv > 0 ? 1.12 : 0.80); p.push([x, y, z]); nn.push(nm((x - bx * 0.5) * 0.17, 0.80 + 0.12 * kv, (z - bz * 0.5) * 0.17)); uv.push([q + (fl ? (1 - ku) / 2 : (1 + ku) / 2) * 0.468 + 0.002, kv * 0.5 + 0.5]); cc.push([l * (1 + 0.14 * hu), l, l * (1 - 0.16 * hu)]); }
        quad(p, nn, uv, cc, [bx, bz], true); }
    }
    const g = new T.BufferGeometry(); for (const [k, A, q] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['tint', C, 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A), q)); g.setIndex(I); g.userData.take = B; return g;
  };
  window.__SW_TAKE = { paint, geo };
})();
