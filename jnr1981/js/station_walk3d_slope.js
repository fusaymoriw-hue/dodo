// v15.78f90 車窓の木の絵・季節の茂みと広葉樹の色・切り通し斜面（法枠・竹やぶ・くず）。station_walk3d.js から分割（PLiCy の 480KB 上限対策）
window.__SW_SLOPE = (K) => {
  const { LIGHT, T, G, box, cyl, sph, rideMats, rnd, shade, season, snowLat, snowAmt, RIDE_COL, RIDE_CH } = K;

  const leafBlob = (g, x, y, r, base, n, light) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * r, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.85, up = (y - py) / r;
      g.fillStyle = shade(base, 0.62 + 0.35 * rnd() + (light ? 0.28 * up - 0.12 * (px - x) / r : 0));
      g.beginPath(); g.ellipse(px, py, 2.2 + rnd() * 3.5, 1.6 + rnd() * 2.6, rnd() * 3, 0, 7); g.fill();
    }
  };

  // v15.78f119 葉の房ひとつ（rx・ry＝横と縦の広がり、br＝明るさ、sz＝葉の大きさ、ax＝葉を横にのばす割合）
  const tuft = (g, x, y, rx, ry, base, n, br, sz, ax) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, q = Math.pow(rnd(), 0.62), px = x + Math.cos(a) * q * rx, py = y + Math.sin(a) * q * ry, up = (y - py) / ry;
      g.fillStyle = shade(base, Math.max(0.3, br + 0.42 * up - 0.1 * (px - x) / rx + (rnd() - 0.5) * 0.28));
      g.beginPath(); g.ellipse(px, py, (0.7 + rnd()) * sz * (ax || 1), (0.6 + rnd() * 0.7) * sz, ax ? (rnd() - 0.5) * 0.5 : rnd() * 3.14, 0, 7); g.fill();
    }
  };
  // 幹から房へのびる枝
  // v15.78f404 木の幹：1色の棒に見えたので、丸みの影・縦に割れた木の皮・根もとの広がりを、かき上がった絵の下の方だけに足す
  const MIKI = { broad: 0.62, kare: 0.8, kareL: 0.8, kareS: 0.8, bare: 0.6, bareL: 0.6, bareS: 0.6, fruit: 0.5, apple: 0.5, mikan: 0.5, pine: 0.9, pineS: 0.9 };
  const miki = (g, kind) => { const fl = MIKI[kind]; if (!fl) return; for (let v = 0; v < 2; v++) { const N = 512, im = g.getImageData(v * N, 0, N, N), d = im.data, A = (x, y) => d[(y * N + x) * 4 + 3] > 128, hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); }, vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), f = x - X, e = y - Y, a = f * f * (3 - 2 * f), b = e * e * (3 - 2 * e); return (hs(X, Y) * (1 - a) + hs(X + 1, Y) * a) * (1 - b) + (hs(X, Y + 1) * (1 - a) + hs(X + 1, Y + 1) * a) * b; };
      if (kind[0] !== 'p') for (let k = 0; k < d.length; k += 4) if (d[k + 3] && d[k] > d[k + 1] * 1.06 && d[k + 1] > d[k + 2]) { const e = (d[k] + d[k + 1] + d[k + 2]) / 3; for (let c = 0; c < 3; c++) d[k + c] = d[k + c] * 0.5 + e * [1.05, 1, 0.92][c] * 0.5; } // 枝も幹と同じ灰茶に（葉のすぐ下で色が急に変わった）
      let y0 = N - 6, l = -1, r = -1; for (let x = 120; x < 392; x++) if (A(x, y0)) { if (l < 0) l = x; r = x; } if (l < 0 || r - l > 70 || r - l < 4) continue; { const sx = Math.round(N / 2 - (l + r) / 2); if (sx && Math.abs(sx) < 40) { const row = new Uint8ClampedArray(N * 4); for (let y = Math.round(N * 0.42); y < N; y++) { const q = Math.round(sx * smo1((y - N * 0.42) / (N * 0.38))); if (!q) continue; row.fill(0); const o = y * N * 4; for (let x = Math.max(0, -q); x < Math.min(N, N - q); x++) for (let c = 0; c < 4; c++) row[(x + q) * 4 + c] = d[o + x * 4 + c]; d.set(row, o); } l += sx; r += sx; } } /* v15.78f411 幹の根もとを板のまん中へ寄せる（ずれていると、交わる2枚の板の幹が2本足に見えた） */ const w0 = r - l + 1; let cl = l, cr = r;
      for (let y = y0; y > N * 0.42; y--) { let a = Math.round((cl + cr) / 2); if (!A(a, y)) break; let b = a; while (a > 0 && A(a - 1, y)) a--; while (b < N - 1 && A(b + 1, y)) b++; if (b - a > w0 * 1.7) break; cl = a; cr = b; const W = b - a + 1, up = 1 - smo1((y0 - y - N * 0.30) / (N * 0.14));
        for (let x = a; x <= b; x++) { const k = (y * N + x) * 4, u = (x - a + 0.5) / W * 2 - 1, rd = 1.1 - 0.36 * Math.pow(Math.abs(u + 0.28) / 1.28, 1.7), bk = 0.8 + 0.44 * vn(x * 0.42 + 7 * v, y * 0.075 + x * 0.05), cr2 = vn(x * 0.7 + 31, y * 0.045 + 9) < 0.27 ? 0.74 : 1, f = 1 + (rd * bk * cr2 * 1.1 - 1) * up; for (let c = 0; c < 3; c++) d[k + c] = Math.min(255, d[k + c] * f); } }
      const H = Math.round(w0 * 1.5), kc = (y, x) => (y * N + x) * 4; for (let y = N - H; y < N; y++) { const t = (y - (N - H)) / H, ys = Math.min(y, y0 - 1); let a = Math.round((l + r) / 2), b = a; if (!A(a, ys)) continue; while (a > 0 && A(a - 1, ys)) a--; while (b < N - 1 && A(b + 1, ys)) b++; if (b - a > w0 * 2.6) continue; for (const [e, sg] of [[a, -1], [b, 1]]) { const ex = Math.round(w0 * fl * 0.5 * Math.pow(t, 2.6) * (0.75 + 0.5 * hs(v * 3 + sg, 5))); for (let q = 1; q <= ex; q++) { const x = e + sg * q, k = kc(y, x), m = kc(ys, e - sg * Math.min(3 + q % 5, W2(w0))); if (x < 0 || x >= N || d[k + 3] > 128) continue; const f = (sg < 0 ? 1.0 : 0.72) * (0.85 + 0.3 * vn(x * 0.5, y * 0.2)); for (let c = 0; c < 3; c++) d[k + c] = Math.min(255, d[m + c] * f); d[k + 3] = 255; } } }
      for (let y = N - 14; y < N; y++) for (let x = Math.max(0, l - w0); x < Math.min(N, r + w0); x++) { const k = kc(y, x); if (d[k + 3] > 128) for (let c = 0; c < 3; c++) d[k + c] *= 1 - 0.3 * (y - (N - 14)) / 14; } // 地面ぎわは暗く
      g.putImageData(im, v * N, 0); } };
  const smo1 = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, W2 = (w) => Math.max(1, Math.floor(w * 0.4));
  const limbs = (g, x, h, ends, fork, wd, col) => {
    g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + 3, (h + fork) / 2, x, fork); g.stroke();
    for (const [ex, ey] of ends) { const y0 = fork + (h - fork) * 0.25 * rnd(); g.lineWidth = wd * (0.25 + rnd() * 0.2); g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + (ex - x) * 0.35, (y0 + ey) / 2 - 6, ex, ey); g.stroke(); }
  };
  // 杉・えぞ松：板は縦に2.5倍のびるので、絵では枝を横に広く縦に薄く描く。枝は段ごとに長さをばらし、先を下げる
  const conifer = (g, w, h, snow) => {
    g.clearRect(0, 0, w, h); const cx = w / 2, y1 = h * (0.86 + rnd() * 0.05);
    g.fillStyle = '#4d3b2e'; g.beginPath(); g.moveTo(cx - 1, 6); g.lineTo(cx + 1, 6); g.lineTo(cx + 7, h); g.lineTo(cx - 7, h); g.fill();
    for (let y = y1 - 6; y > 14; y -= 3.4) { const r = w * 0.27 * Math.pow(y / y1, 0.8); for (let k = 0; k < 2 + r / 11; k++) tuft(g, cx + (rnd() - 0.5) * 2 * r, y, 10, 4, '#2c4629', 5, 0.42, 1.5, 2.2); } // 奥の暗い葉
    for (let y = 8, k = 0; y < y1; y += 2.6 + 3.4 * (y / y1), k++) { // 上の段ほど後ろ、下の段ほど手前
      const t = y / y1, reach = w * 0.45 * Math.pow(t, 0.8) * (t > 0.9 ? 1 - (t - 0.9) * 4 : 1);
      for (const d of k % 2 ? [-1, 1] : [1, -1]) { const len = Math.max(4, reach * (0.5 + Math.pow(rnd(), 0.8) * 0.58)), n = Math.max(1, Math.round(len / 12)), yy = y + (rnd() - 0.5) * 5, br = 0.5 + rnd() * 0.34 - d * 0.07;
        for (let j = 0; j <= n; j++) { const f = j / n, px = cx + d * len * f, py = yy + f * f * (4 + 5 * t); tuft(g, px, py, 10 - f * 3, 4.4 - f * 1.6, '#3c5c36', 11, br + 0.2 * f, 1.15, 2.4);
          if (snow && rnd() < 0.62) tuft(g, px, py - 2.4, 9 - f * 3, 1.5, '#e8eef5', 6, 0.94, 1.1, 2.5); } }
    }
  };
  // v15.78f362 杉：先が丸くとがり、半分より下はほとんど太らない長い樹冠。枝先の葉がこぶのように盛り上がり、間は暗い（クリスマスツリーの形で、葉がうろこに見えた）。
  // 手本：秋田県美郷町の杉並木、平泉の毛越寺の杉（Commons）。えぞ松・とど松は上の conifer のまま。板は縦に2.5倍のびるので、絵では縦に薄く描く
  const sugi = (g, w, h, snow, v) => {
    g.clearRect(0, 0, w, h); const cx = w / 2, y1 = h * (v ? 0.86 : 0.81), top = 5, base = snow ? '#46553a' : '#446030', p0 = rnd() * 9;
    g.fillStyle = '#5a4636'; g.beginPath(); g.moveTo(cx - 1, 12); g.lineTo(cx + 1, 12); g.lineTo(cx + 8, h); g.lineTo(cx - 8, h); g.fill(); g.fillStyle = 'rgba(30,20,14,.45)'; g.beginPath(); g.moveTo(cx + 1, 12); g.lineTo(cx + 8, h); g.lineTo(cx + 1, h); g.fill();
    const R = (y, d) => { const t = (y - top) / (y1 - top), a = Math.pow(Math.min(1, t / (v ? 0.78 : 0.66)), v ? 0.84 : 0.76); return w * (v ? 0.40 : 0.38) * a * (t > 0.8 ? 1 - (t - 0.8) * 1.3 : 1) * (0.9 + 0.12 * Math.sin(y * 0.115 + p0 + d * 2) + 0.07 * Math.sin(y * 0.31 + p0 * 3 + d * 5)); };
    for (let y = top + 5; y < y1; y += 2.6) for (const d of [-1, 1]) { const r = R(y, d) * 0.86; for (let k = 0; k < 1 + r / 13; k++) tuft(g, cx + d * rnd() * r, y, 9, 4, '#30452a', 8, 0.62, 1.6, 2); } // 奥の暗い葉
    const L = []; for (let y = top; y < y1; y += 1.55) { const d = rnd() < 0.5 ? -1 : 1, q = Math.pow(rnd(), 0.7), r = R(y, d); L.push([cx + d * q * r, y + q * 3 + (rnd() - 0.5) * 3, q, r]); L.push([cx - d * Math.pow(rnd(), 1.4) * R(y, -d), y + (rnd() - 0.5) * 3, 0.4, r]); }
    L.sort((a, b) => a[1] - a[2] * 9 - (b[1] - b[2] * 9)); // 外がわと上から、まん中と下へ重ねる
    for (const [x, y, q, r] of L) { const s = Math.min(0.88, 0.28 + r / 82) * (0.75 + rnd() * 0.5), n = (x - cx) / Math.max(8, r), sh = 0.80 - 0.16 * n - 0.2 * Math.abs(n) + rnd() * 0.16;
      tuft(g, x + 1, y + 4.2 * s, 15 * s, 3.6 * s, '#30452a', Math.round(16 * s) + 3, 0.62, 1.4, 1.8); tuft(g, x, y, 14 * s, 6.2 * s, base, Math.round(46 * s) + 6, sh, 1.15, 1.7);
      if (snow && rnd() < 0.46 * snow) tuft(g, x + (x > cx ? 3 : -3) * s, y - 2.6 * s, 17 * s, 2.4 * s, '#dfe6ee', Math.round(20 * s) + 2, 0.86 - 0.1 * n, 1.0, 2.6); }
    tuft(g, cx, top + 1, 3, 4, base, 14, 0.85, 1.0, 1.2);
  };
  const zoki = (g, w, h, v, sn) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round'; const S = [], cx = w / 2, cy = h * 0.46, rx = w * (v ? 0.35 : 0.41), ry = h * 0.37, UP = -Math.PI / 2;
    const br = (x, y, a, l, wd, dep) => {
      if (dep > 7 || l < 3) return; let x2, y2, k0 = 0; for (; k0 < 5; k0++) { x2 = x + Math.cos(a) * l; y2 = y + Math.sin(a) * l; const e = Math.hypot((x2 - cx) / rx, (y2 - cy) / ry); if (dep < 1 || e < 0.80 + dep * 0.045 + 0.09 * Math.sin(x2 * 0.09 + v * 3) + rnd() * 0.08 && y2 > 5 && x2 > 4 && x2 < w - 4) break; l *= 0.7; }
      const mx = (x + x2) / 2 + (rnd() - 0.5) * l * 0.16, my = (y + y2) / 2 + (rnd() - 0.5) * l * 0.1;
      g.strokeStyle = shade(dep < 3 ? '#4e4942' : '#5f5a52', 0.78 + rnd() * 0.34); g.lineWidth = Math.max(0.55, wd); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, x2, y2); g.stroke(); if (sn) S.push([x, y, mx, my, x2, y2, wd, Math.abs(x2 - x) / (l || 1)]);
      if (k0 > 2) dep = Math.max(dep, 6); const n = dep === 0 ? 4 : dep < 4 ? 3 : 2; for (let k = 0; k < n; k++) { const q = (k - (n - 1) / 2) * (dep === 0 ? 0.42 : 0.5 + rnd() * 0.22) + (rnd() - 0.5) * 0.26, b = a + q; br(k === 0 && dep > 0 ? (mx + x2) / 2 : x2, k === 0 && dep > 0 ? (my + y2) / 2 : y2, b + (UP - b) * (dep < 3 ? 0.14 : 0.03), l * (dep === 0 ? 0.62 + rnd() * 0.2 : 0.7 + rnd() * 0.14), wd * (dep === 0 ? 0.52 : 0.6), dep + 1); }
    };
    br(cx, h - 1, UP + (rnd() - 0.5) * 0.08, h * 0.27, 9, 0);
    for (const [x, y, mx, my, x2, y2, wd, f] of S) { const q = rnd(); if (sn < 2 ? (f < 0.22 || q < (wd < 0.85 ? 0.70 : 0.42)) : (f < 0.2 || q < 0.12)) continue; const t = sn < 2 ? Math.min(2.0, wd * 0.40 + 0.55) : Math.max(0.85, Math.min(3.2, wd * 0.6 + 0.5)), u0 = sn < 2 ? (q - 0.42) * 0.5 : 0.04, u1 = sn < 2 ? u0 + 0.62 : 0.96;
      g.strokeStyle = sn < 2 ? '#e6ebf1' : q > 0.5 ? '#f1f4f8' : '#e2e8ef'; g.lineWidth = t; g.beginPath(); for (let k = 0; k <= 4; k++) { const u = u0 + (u1 - u0) * k / 4, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u, X = a * x + b * mx + c * x2, Y = a * y + b * my + c * y2 - wd * 0.36 - t * 0.25; if (k) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke(); }
  };
  // v15.78f384 雪国の山の雑木：細く高い幹が何本か寄り、枝は上へ立つ（1本ずつ広がった木を遠くに置くと、同じ傘の形のくり返しに見えた）。
  // 手本：石徹白川・野伏ヶ岳・高賀山の冬の写真（Commons、近年）。茶色みのある細い枝が、斜面にびっしり立つ
  const yamaki = (g, w, h, v, sn, far) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round'; const n = v ? 4 : 5, X = [], UP = -Math.PI / 2;
    for (let k = 0; k < n; k++) X.push([w * (0.13 + 0.74 * (k + 0.5) / n) + (rnd() - 0.5) * w * 0.08, 0.52 + 0.44 * Math.pow(rnd(), 0.8), rnd()]); X[Math.floor(n / 2)][1] = 1; X.sort((a, b) => b[1] - a[1]);
    for (const [x0, k, q0] of X) { const H = h * 0.97 * k, base = ['#625e58', '#575450', '#6b665f'][Math.floor(q0 * 3)], rx = Math.min(w * (v ? 0.15 : 0.118) * (0.75 + 0.35 * k), x0 - 2, w - x0 - 2) , cy = h - H * 0.62, ry = H * 0.38, S = [];
      const br = (x, y, a, l, wd, dep) => { if (dep > 7 || l < 2.5) return; let x2, y2, c = 0; for (; c < 4; c++) { x2 = x + Math.cos(a) * l; y2 = y + Math.sin(a) * l; if (dep < 2 || Math.hypot((x2 - x0) / rx, (y2 - cy) / ry) < 0.86 + rnd() * 0.22) break; l *= 0.68; }
        const mx = (x + x2) / 2 + (rnd() - 0.5) * l * 0.2, my = (y + y2) / 2 + (rnd() - 0.5) * l * 0.08; g.strokeStyle = shade(dep < 3 ? '#4d463f' : base, 0.78 + rnd() * 0.38); g.lineWidth = Math.max(0.5, wd); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, x2, y2); g.stroke(); if (sn && dep > 0) S.push([x, y, mx, my, x2, y2, wd]); if (c > 2) dep = Math.max(dep, 6);
        const m = dep < 1 ? 1 : dep < 4 ? 3 : 2; if (dep < 3) for (let j = 0; j < (dep ? 1 : 2); j++) { const f = 0.62 + rnd() * 0.34, d = rnd() < 0.5 ? -1 : 1; br(x + (x2 - x) * f, y + (y2 - y) * f, UP + d * (0.55 + rnd() * 0.35), l * (0.34 + rnd() * 0.16), wd * 0.42, dep + 3); } // 幹のとちゅうの細い枝
        for (let j = 0; j < m; j++) { const q = (j - (m - 1) / 2) * (0.40 + rnd() * 0.26) + (rnd() - 0.5) * 0.22, b = a + q; br(x2, y2, b + (UP - b) * (dep < 4 ? 0.30 : 0.16), l * (dep < 1 ? 0.60 : 0.68 + rnd() * 0.16), wd * (dep < 1 ? 0.84 : 0.60), dep + 1); } };
      if (far) { const c0 = h - H * 0.56, r1 = H * 0.43; for (let j = 0; j < 125; j++) { const a = rnd() * 6.283, q = Math.pow(rnd(), 0.62), y = c0 + Math.sin(a) * q * r1, x = x0 + Math.cos(a) * q * rx * 0.92 * (1 - 0.25 * (c0 - y) / r1), l = 5 + rnd() * 9; g.strokeStyle = sn && rnd() < (sn > 1 ? 0.42 : 0.09) ? '#dde3ea' : shade(base, (0.72 + rnd() * 0.36) * (1 + 0.16 * (c0 - y) / r1)); g.lineWidth = 0.9 + rnd() * 0.7; g.beginPath(); g.moveTo(x, y + l * 0.5); g.lineTo(x + (x - x0) / rx * l * 0.45 + (rnd() - 0.5) * 3, Math.max(2, y - l * 0.5)); g.stroke(); } } /* 遠くに小さく写ると、下の細い枝が消えて傘の形になる→縦の小枝を卵形に足す */
      br(x0, h - 1, UP + (rnd() - 0.5) * 0.10, H * 0.30, (2.6 + 2.6 * k) * (far ? 1.25 : 1), 0);
      for (const [x, y, mx, my, x2, y2, wd] of S) { if (rnd() > (sn > 1 ? 0.62 : wd > 0.9 ? 0.24 : 0.12) /* v15.78f387 晴れの日も、太い枝の上に残る雪（となりの杉だけ白かった） */) continue; g.strokeStyle = '#e6ebf1'; g.lineWidth = sn > 1 ? Math.max(0.7, Math.min(2, wd * 0.6)) : Math.min(1.5, 0.75 + wd * 0.2); g.beginPath(); g.moveTo(x, y - wd * 0.3); g.quadraticCurveTo(mx, my - wd * 0.3, x2, y2 - wd * 0.3); g.stroke(); } }
  };
  // 松：少しかしいだ赤みの幹、上半分に横へ広がる平たい葉の棚
  const pineTree = (g, w, h, snow) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round'; const P = [], lean = (rnd() - 0.5) * 60; let x = w / 2;
    for (let k = 0; k <= 10; k++) { const t = k / 10; x = w / 2 + lean * t * t + Math.sin(t * 5 + lean) * 7 * t; P.push([x, h - t * h * 0.86]); }
    for (let k = 0; k < 10; k++) { g.strokeStyle = k < 4 ? '#55443a' : '#7d5640'; g.lineWidth = 9 - k * 0.65; g.beginPath(); g.moveTo(...P[k]); g.lineTo(...P[k + 1]); g.stroke(); }
    const pads = []; let d = rnd() < 0.5 ? 1 : -1;
    for (let k = 0; k < 11; k++) { const t = Math.pow(k / 11, 0.85), q = 4.2 + t * 5.4, i = Math.floor(q), fr = q - i, bx = P[i][0] + (P[i + 1][0] - P[i][0]) * fr, by = P[i][1] + (P[i + 1][1] - P[i][1]) * fr; d = rnd() < 0.8 ? -d : d;
      const l = w * (0.37 - t * 0.24) * (0.45 + rnd() * 0.6), ex = Math.min(w - 34, Math.max(34, bx + d * l)), ey = by - 10 - rnd() * 16;
      g.strokeStyle = '#6a4a38'; g.lineWidth = 3.2 - t * 1.6; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + (ex - bx) * 0.6, by - 1, ex, ey); g.stroke(); pads.push([ex, ey, 27 - t * 5 + rnd() * 8]); if (l > 36) pads.push([bx + (ex - bx) * 0.5, ey - 3 - rnd() * 8, 20 + rnd() * 7]); }
    pads.push([P[10][0], P[10][1] - 5, 26]); pads.sort((a, b) => b[1] - a[1]);
    for (const [px, py, r] of pads) { tuft(g, px, py, r, 9 + rnd() * 4, '#41613a', 130, 0.72, 1.2, 1.5); if (snow) tuft(g, px, py - 5.5, r * 0.9, 4, '#eef3f9', 46, 0.94, 1.7, 1.5); }
  };

  // v15.78f127 果樹：低い幹から枝が広がる丸い木（茂みの絵のままで幹がなく、緑の玉が並んで見えた）
  const fruitTree = (g, w, h, fr) => { g.clearRect(0, 0, w, h); g.lineCap = 'round'; const cx = w / 2, ct = h * 0.42, L = [];
    for (let k = 0; k < 40; k++) { const a = k * 2.39996, q = Math.sqrt((k + 0.5) / 40), wv = 1 + 0.1 * Math.sin(a * 3 + w); L.push([cx + Math.cos(a) * q * w * 0.39 * wv + (rnd() - 0.5) * 12, ct + Math.sin(a) * q * h * 0.31 * wv + (rnd() - 0.5) * 12, 15 + rnd() * 9]); }
    for (const [x, y, r] of L) if (rnd() < 0.7) tuft(g, cx + (x - cx) * 0.85, ct + (y - ct) * 0.8 + 7, r * 1.25, r, '#36552a', 40, 0.45, 2.4);
    limbs(g, cx, h, L.filter((_o, k) => k % 4 === 0), h * 0.83, 13, '#57483a');
    L.sort((p, q) => p[1] - q[1] + (rnd() - 0.5) * 60); for (const [x, y, r] of L) { tuft(g, x, y, r * 1.3, r * 0.8, '#53793c', 74, 0.62 + 0.4 * (1 - y / (h * 0.76)), 1.9); if (fr) for (let k = 0; k < 3; k++) if (rnd() < 0.62) { const fx = x + (rnd() - 0.5) * r * 1.8, fy = y + (rnd() - 0.4) * r * 1.2; g.fillStyle = shade(fr, 0.62); g.beginPath(); g.arc(fx, fy + 0.6, 3.1, 0, 7); g.fill(); g.fillStyle = shade(fr, 1.0 + rnd() * 0.2); g.beginPath(); g.arc(fx - 0.4, fy, 2.5, 0, 7); g.fill(); } } };

  const TREE_PAINT = {
    fruit(g, w, h) { fruitTree(g, w, h, null); }, apple(g, w, h) { fruitTree(g, w, h, '#c23a2c'); }, mikan(g, w, h) { fruitTree(g, w, h, '#ef8f1f'); },
    // v15.78f119 広葉樹・杉・松を、枝ぶりと葉の房から描きなおす（広葉樹は丸い玉、杉は円すいに見えていた）。房は下から上へ重ね、上を明るく下を暗く、房のあいだに空をのぞかせる
    // v15.78f411 近くで見ると、丸い葉が1枚ずつ空に浮いて見えた：葉を先のとがった形にし、こずえは小枝に葉をつけてつなぐ
    broad(g, w, h, v) {
      g.clearRect(0, 0, w, h); g.lineCap = 'round';
      const cx = w * 0.5, ct = h * 0.41, C = [], N = 42, S = [0, 1, 2, 3].map(() => rnd() * 6.283);
      for (let k = 0; k < N; k++) { const a = k * 2.39996, q = Math.sqrt((k + 0.5) / N), wv = 1 + 0.13 * Math.sin(a * 3 + S[0]) + 0.1 * Math.sin(a * 5 + S[1]), r = w * (0.058 + rnd() * 0.044); let x = cx + Math.cos(a) * q * w * 0.385 * wv + (rnd() - 0.5) * 14 + (h * 0.6 - ct) * (v ? -0.05 : 0.05), y = ct + Math.sin(a) * q * h * 0.325 * wv + (rnd() - 0.5) * 14; x = Math.max(r * 1.4 + 4, Math.min(w - r * 1.4 - 4, x)); y = Math.max(r * 1.2 + 4, y); C.push([x, y, r]); }
      const lum = (x, y) => 0.5 + 0.34 * (1 - y / (h * 0.76)) - 0.1 * (x - cx) / (w * 0.4) + 0.2 * Math.sin(x * 0.062 + S[2] + Math.sin(y * 0.05) * 1.3) * Math.sin(y * 0.071 + S[3]); // 樹冠の中の大きな明暗
      const leaf = (x, y, a, l, br) => { g.fillStyle = shade('#4f7a3a', Math.max(0.24, br)); const c = Math.cos(a) * l, s = Math.sin(a) * l; g.beginPath(); g.moveTo(x - c, y - s); g.quadraticCurveTo(x - s * 0.7, y + c * 0.7, x + c, y + s); g.quadraticCurveTo(x + s * 0.7, y - c * 0.7, x - c, y - s); g.fill(); };
      for (const [x, y, r] of C) if (rnd() < 0.8) for (let i = 0; i < 40; i++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()) * r * 1.2; leaf(cx + (x - cx) * 0.86 + Math.cos(a) * q, ct + (y - ct) * 0.86 + 5 + Math.sin(a) * q, rnd() * 6.283, 3 + rnd() * 1.5, 0.24 + rnd() * 0.13); } // 奥の暗い葉
      limbs(g, cx, h, C.filter((_o, k) => k % 4 === 0), h * 0.74, 8, '#4a3c30');
      C.sort((p, q) => p[1] - q[1] + (rnd() - 0.5) * 60);
      for (const [x, y, r] of C) { const lit = (px, py) => lum(px, py) + 0.27 * (y - py) / r + (rnd() - 0.5) * 0.44, ta = Math.atan2(y - ct - h * 0.12, x - cx), nk = 8; // 小枝は、幹から外へ向いて広がる
        for (let k = 0; k < nk; k++) { const da = ta + (k / (nk - 1) - 0.5) * 3.6 + (rnd() - 0.5) * 0.4, L = r * (0.95 + rnd() * 0.65), bx = x - Math.cos(ta) * r * 0.3, by = y - Math.sin(ta) * r * 0.3, ex = Math.max(4, Math.min(w - 4, bx + Math.cos(da) * L)), ey = Math.max(4, by + Math.sin(da) * L + 2), n = 5 + Math.round(L / 4); g.strokeStyle = shade('#56603a', 0.55); g.lineWidth = 0.7; g.beginPath(); g.moveTo(bx, by); g.lineTo(ex, ey); g.stroke();
          for (let j = 1; j <= n; j++) { const t = j / n, sd = j === n ? 0 : j % 2 ? 1 : -1, l = 3.5 - t * 0.9, la = da + sd * (0.75 + rnd() * 0.4), px = bx + (ex - bx) * t + Math.cos(la) * l * 0.8, py = by + (ey - by) * t + Math.sin(la) * l * 0.8; leaf(px, py, la, l, lit(px, py)); } }
        for (let i = 0; i < 24; i++) { const a = rnd() * 6.283, q = Math.pow(rnd(), 0.7) * r * 0.95, px = x + Math.cos(a) * q * 1.15, py = y + Math.sin(a) * q * 0.85; leaf(px, py, 0.5 + rnd() * 2.1 + (rnd() < 0.5 ? 3.14 : 0), 2.5 + rnd() * 1.5, lit(px, py)); } }
    },
    // v15.78f126 やし（フェニックス・しゅろ）：棒の上に平たい円盤で、黒い傘に見えていた。海の近くだけに
    palm(g, w, h, v = 0) { // v15.78f257 手本は鹿児島のカナリーやし（フェニックス）の写真：太い幹のひし形のあと、こみあった羽の葉、下は枯れて垂れる。v=1 は細く高いワシントンやし
      g.clearRect(0, 0, w, h); g.lineCap = 'round'; const cx = w / 2;
      if (v) { const cy = h * 0.2; for (let y = h; y > cy; y -= 3) { const q = (h - y) / (h - cy), r = 4.2 - q * 1.8 + 1.6 * Math.max(0, 1 - q / 0.08), x = cx + Math.sin(q * 2.2) * 5; for (let k = -1; k < 1; k += 0.25) { g.fillStyle = shade('#8d8170', (0.98 - Math.abs(k + 0.3) * 0.5) * (0.8 + 0.3 * rnd())); g.fillRect(x + k * r, y - 3, r * 0.27, 3.2); } }
        const tx = cx + Math.sin(2.2) * 5; for (let k = 0; k < 60; k++) { const x = tx + (rnd() - 0.5) * 24, y = cy + 4 + rnd() * 20; g.strokeStyle = shade('#75634a', 0.55 + rnd() * 0.5); g.lineWidth = 1.6; g.beginPath(); g.moveTo(tx + (x - tx) * 0.5, y - 6); g.lineTo(x, y + 12 + rnd() * 10); g.stroke(); } // 枯れ葉のみの
        const A = []; for (let k = 0; k < 58; k++) A.push([-1.57 + (rnd() - 0.5) * 4.9, k < 20 ? 0.12 + rnd() * 0.35 : 0.5 + rnd() * 0.5]); A.sort((a, b) => b[1] - a[1] + (Math.abs(b[0] + 1.57) - Math.abs(a[0] + 1.57)) * 0.3);
        for (const [a, l] of A) { const L = w * 0.12 * l, x = tx + Math.cos(a) * L, y = cy + Math.sin(a) * L * 0.9, br = (0.5 + 0.4 * Math.max(0, -Math.sin(a))) * (0.72 + 0.4 * l); g.strokeStyle = shade('#58663a', br); g.lineWidth = 1.2; g.beginPath(); g.moveTo(tx, cy); g.lineTo(x, y); g.stroke(); const tl = 0.45 + rnd() * 0.55; // 扇の葉は、向きがまちまち（全部正面を向くと風車に見えた）
          for (let q = -9; q <= 9; q++) { const b = a + q * 0.15, f = w * 0.075 * (1 - Math.abs(q) * 0.03) * (0.8 + rnd() * 0.4); g.strokeStyle = shade(Math.sin(a) > 0.5 ? '#6b663c' : '#44662f', br * (0.7 + rnd() * 0.5)); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(b) * f * 0.7, y + Math.sin(b) * f * 0.7 * tl, x + Math.cos(b) * f, y + Math.sin(b) * f * tl + 4 + rnd() * 5); g.stroke(); } }
        return; }
      const cy = h * 0.36; for (let y = h; y > cy; y -= 1) { const q = (h - y) / (h - cy), r = 9.5 + (q > 0.55 ? Math.min(1, (q - 0.55) / 0.2) * 6 : 0) + (q < 0.05 ? 2 : 0); for (let x = -r; x < r; x += 1.5) { const n = x / r, sh = Math.sqrt(1 - n * n * 0.85), a = Math.asin(Math.max(-1, Math.min(1, n))) * 3.2, d = Math.abs(((a + y * 0.42) % 2 + 2) % 2 - 1) + Math.abs(((a - y * 0.42) % 2 + 2) % 2 - 1); g.fillStyle = shade(q > 0.55 ? '#5f4a34' : '#7b6b58', (0.4 + 0.62 * sh * (n < 0 ? 1 : 0.88)) * (0.6 + 0.35 * d) * (0.88 + rnd() * 0.24)); g.fillRect(cx + x, y - 1, 1.8, 1.5); } }
      const F = []; for (let k = 0; k < 74; k++) { const ring = rnd(); F.push([-1.57 + (rnd() < 0.5 ? -1 : 1) * Math.pow(rnd(), 0.8) * 2.75, 0.55 + 0.45 * ring, ring]); } F.sort((a, b) => (Math.abs(b[0] + 1.57) * 0.5 + b[1]) - (Math.abs(a[0] + 1.57) * 0.5 + a[1]));
      for (const [a, l] of F) { const L = w * 0.47 * l, dn = Math.sin(a) > 0.35, up = Math.max(0, -Math.sin(a)), br = (0.6 + 0.42 * up) * (0.72 + 0.42 * (1.35 - l)), dr = 0.16 + 0.34 * Math.abs(Math.cos(a)), dead = dn && rnd() < 0.6; let px = cx, py = cy;
        for (let i = 1; i <= 34; i++) { const q = i / 34, x = Math.max(4, Math.min(w - 4, cx + Math.cos(a) * L * q)), y = Math.max(4, cy + Math.sin(a) * L * q * 0.76 + dr * L * q * q), an = Math.atan2(y - py, x - px); g.strokeStyle = shade(dead ? '#74623f' : '#727f42', br); g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); if (q > 0.16) for (const sd of [-1, 1]) { const f = (14 * Math.pow(Math.sin(Math.min(1, 0.22 + q * 0.74) * Math.PI), 0.7) + 2.5) * (0.85 + rnd() * 0.3), b = an + sd * (0.62 + rnd() * 0.12); g.strokeStyle = shade(dead ? '#6a583d' : '#44662f', br * (sd < 0 ? 1.12 : 0.8) * (0.85 + rnd() * 0.3)); g.lineWidth = 1.35; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * f, y + Math.sin(b) * f + 1.5); g.stroke(); } px = x; py = y; } }
    },
    cedar(g, w, h) { conifer(g, w, h, false); },
    cedarS(g, w, h) { conifer(g, w, h, true); },
    sugi(g, w, h, v) { sugi(g, w, h, false, v); },
    sugiS(g, w, h, v) { sugi(g, w, h, 1, v); }, sugiT(g, w, h, v) { sugi(g, w, h, 0.45, v); },
    // v15.78f250 雪の竹やぶ：笹の葉の房の上に雪がのり、重みで外がわがたれる（雪の山の中で、竹だけ夏の緑のままだった）
    bambooS(g, w, h) {
      this.bamboo(g, w, h, 0, true); const m = g.getTransform(), W = Math.round(w * m.a), H = Math.round(h * m.d), ox = Math.round(m.e), c0 = document.createElement('canvas'); c0.width = W; c0.height = H; const q = c0.getContext('2d'); q.drawImage(g.canvas, ox, 0, W, H, 0, 0, W, H);
      g.save(); g.setTransform(1, 0, 0, 1, ox, 0); g.clearRect(0, 0, W, H); for (let x = 0; x < W; x += 2) { const e = Math.abs(x / W - 0.5) * 2, o = Math.round(H * (0.035 + 0.17 * Math.pow(e, 1.7) + 0.022 * Math.sin(x * 0.047 + ox) + 0.012 * Math.sin(x * 0.12))); g.drawImage(c0, x, 0, 2, H, x, o, 2, H - o); } g.restore();
      const im = g.getImageData(ox, 0, W, H), d = im.data, hs = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + ox) * 43758.5453; return v - Math.floor(v); }, nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, k = y - j, u = f * f * (3 - 2 * f), v = k * k * (3 - 2 * k); return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v; };
      const cl = (x, y) => nz(x / 34, y / 21) * 0.65 + nz(x / 13 + 7, y / 10) * 0.35;
      for (let x = 0; x < W; x++) { let gap = 99, run = 99; for (let y = 0; y < H; y++) { const k = (y * W + x) * 4; if (d[k + 3] < 90) { gap++; continue; } if (gap > 6) run = 0; gap = 0; run++; if (y > H * 0.80) continue; // 稈には、のせない。根元の笹は雪の下
          const rag = (hs(x >> 1, y >> 1) - 0.5) * 0.09, up = cl(x, y) - cl(x, y - 11) + rag, a = Math.max(run < 5 + 17 * nz(x / 9, 3) ? 1 : 0, up > 0.075 ? 1 : 0) * (y < H * 0.62 ? 1 : 1 - (y / H - 0.62) / 0.18 > hs(x >> 2, y >> 2) ? 1 : 0);
          if (a) { const l = 0.86 + 0.14 * hs(x >> 1, y) - (up > 0.075 ? 0 : 0.03) - 0.10 * Math.max(0, 0.16 - up); d[k] = 226 * l; d[k + 1] = 233 * l; d[k + 2] = 240 * l; } else { d[k] *= 0.70; d[k + 1] *= 0.72; d[k + 2] *= 0.78; } } }
      g.putImageData(im, ox, 0);
    },
    take(g, w, h, v) { window.__SW_TAKE.paint(g, w, h, v, rnd, shade, false); }, takeS(g, w, h, v) { window.__SW_TAKE.paint(g, w, h, v, rnd, shade, true); }, // v15.78f424
    pine(g, w, h) { pineTree(g, w, h, false); },
    pineS(g, w, h) { pineTree(g, w, h, true); },
    // v15.78f90 茂みの絵は無彩色寄りの明暗で描き、季節ごとの頂点色（秋の枯れ草色・紅葉・夏草・若葉）がそのまま出るように（前は夏の緑で描いていたので秋の枯れ色の中で緑が浮き、急斜面で裾が欠けて見えた）
    // v15.78f262 茂みの葉の房ひとつぶん（bushGeo が、これを十数枚、株の形にそって向きを変えてつける）。v=0 まるい房、v=1 若い枝が飛び出す房
    bush(g, w, h, v) {
      g.clearRect(0, 0, w, h); g.lineCap = 'round'; const C = '#bec4b4', cx = w / 2, cy = h * 0.54;
      const leaf = (x, y, a, l, br) => { g.fillStyle = shade(C, Math.max(0.42, br)); g.beginPath(); g.ellipse(x, y, l, l * 0.5, a, 0, 7); g.fill(); g.strokeStyle = shade(C, Math.max(0.4, br * 0.9)); g.lineWidth = 0.7; g.beginPath(); g.moveTo(x - Math.cos(a) * l * 0.8, y - Math.sin(a) * l * 0.8); g.lineTo(x + Math.cos(a) * l * 0.8, y + Math.sin(a) * l * 0.8); g.stroke(); };
      const E = [0, 1, 2, 3, 4, 5, 6].map(() => rnd() * 6.283), rim = (a) => 0.76 + 0.15 * Math.sin(a * 3 + E[0]) + 0.12 * Math.sin(a * 5 + E[1]) + 0.08 * Math.sin(a * 9 + E[2]);
      for (let k = 0; k < (v ? 17 : 11); k++) { const a = v ? -1.57 + (rnd() - 0.5) * 2.9 : rnd() * 6.283, r = w * 0.5 * (0.74 + rnd() * 0.24), x1 = cx + Math.cos(a) * r, y1 = cy + Math.sin(a) * r * 0.98; g.strokeStyle = '#a3a594'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo((cx + x1) / 2 - Math.sin(a) * 9 * E[k % 7] / 6, (cy + y1) / 2 + Math.cos(a) * 9 * E[k % 7] / 6, x1, y1); g.stroke(); for (let j = 0; j < 7; j++) { const t = 0.66 + j * 0.05; leaf(cx + (x1 - cx) * t + Math.sin(a) * (j % 2 ? 4 : -4), cy + (y1 - cy) * t - Math.cos(a) * (j % 2 ? 4 : -4), a + (j % 2 ? 0.7 : -0.7), 4.6 - j * 0.2, 0.78 + rnd() * 0.26); } } // 飛び出す枝先
      for (const [n, k0, k1] of [[230, 0.98, 0.58], [300, 0.95, 0.76], [230, 0.86, 1]]) for (let i = 0; i < n; i++) { const a = rnd() * 6.283, q = Math.pow(rnd(), 0.56) * rim(a) * k0, x = cx + Math.cos(a) * q * w * 0.46, y = cy + Math.sin(a) * q * h * 0.42 - (k1 > 0.9 ? 8 : 0), up = (cy - y) / (h * 0.42); leaf(x, y, a + (rnd() - 0.5) * 2.2, 4.6 + rnd() * 3, k1 + 0.16 * up + (rnd() - 0.5) * 0.34); }
    },
    // v15.78f138 背の高い草の株（よし・おぎ）と、穂の出たすすき。1枚の葉を根もとから弓なりに描く。色は置く時に季節で付ける
    reed(g, w, h, plume) {
      g.clearRect(0, 0, w, h); g.lineCap = 'round';
      const blade = (x0, a, l, wd, br) => { const bx = Math.cos(a), by = Math.sin(a), sg = bx < 0 ? -1 : 1, dr = l * (0.04 + rnd() * 0.2), mx = x0 + bx * l * 0.55, my = h + by * l * 0.62, ex = Math.max(5, Math.min(w - 5, x0 + bx * l + sg * dr * 0.6)), ey = Math.max(6, h + by * l + dr * 0.55); g.fillStyle = shade('#b4b69c', br); g.beginPath(); g.moveTo(x0 - wd, h); g.quadraticCurveTo(mx - wd * 0.8, my, ex, ey); g.quadraticCurveTo(mx + wd * 0.8, my + wd, x0 + wd, h); g.fill(); return [ex, ey]; };
      // 根もとはまん中に集まり、上へ扇のように開く（根もとまで四角く葉がつまると、箱に見えた）
      const N = plume ? 300 : 330, gs = () => (rnd() + rnd() + rnd()) / 1.5 - 1, st = [0.36, 0.5, 0.64].map((x) => [x + (rnd() - 0.5) * 0.06, 0.82 + rnd() * 0.2]);
      for (let k = 0; k < N; k++) { const f = k / N, [sx, sh] = st[Math.floor(rnd() * 3)], o = gs(), x0 = w * (sx + (0.5 - sx) * 0.35 + o * 0.09), sp = (x0 / w - 0.5) * 1.5 + gs() * 0.62, a = -1.571 + sp, l = h * sh * (0.98 - 0.5 * f) * (0.72 + rnd() * 0.28) * (1 - 0.34 * Math.min(1, Math.abs(sp))); blade(x0, a, l, 1.7 + rnd() * 1.9, 0.5 + 0.46 * f + rnd() * 0.26); }
      // v15.78f283 株のすその、横にはう短い葉（下が一点にすぼまり、斜面や川原で株が宙に浮いて見えた）
      for (let k = 0; k < 130; k++) { const o = gs(), x0 = w * (0.5 + o * 0.42), a = -1.571 + o * 0.9 + gs() * 0.7, l = h * (0.07 + 0.2 * rnd()) * (1 - 0.6 * Math.abs(o)); blade(x0, a, l, 1.6 + rnd() * 1.8, 0.6 + rnd() * 0.4); }
      // すすきの穂：茎の先の3割に、上へ細くなる綿毛を付け、先だけ少したれる（横に寝た棒の束に見え、わらの山のようだった）
      if (plume) for (let k = 0; k < 17; k++) { const [sx, sh] = st[k % 3], x0 = w * (sx + (rnd() - 0.5) * 0.12), a = -1.571 + (x0 / w - 0.5) * 0.9 + gs() * 0.3, l = h * Math.min(0.9, sh * (0.78 + rnd() * 0.16)), sg = Math.cos(a) < 0 ? -1 : 1, P = (q) => [x0 + Math.cos(a) * l * q + sg * 9 * Math.pow(q, 5), h + Math.sin(a) * l * q + 3 * Math.pow(q, 6)];
        g.strokeStyle = shade('#a69c78', 0.8); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, h); for (let q = 0.1; q <= 1; q += 0.1) g.lineTo(...P(q)); g.stroke();
        for (let c = 0; c < 46; c++) { const q = 0.72 + 0.28 * rnd(), [px, py] = P(q), ww = 5.2 * Math.sin(Math.min(1, (1.03 - q) / 0.2) * 1.571) * Math.min(1, (q - 0.7) / 0.05); g.strokeStyle = shade('#cfc6b0', 0.72 + rnd() * 0.36); g.lineWidth = 1.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (rnd() - 0.5) * 2 * ww + Math.cos(a) * 5, py - 5 - rnd() * 5); g.stroke(); } }
      g.save(); g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, h * 0.45, 0, h); gr.addColorStop(0, 'rgba(40,42,24,0)'); gr.addColorStop(1, 'rgba(40,42,24,.5)'); g.fillStyle = gr; g.fillRect(0, h * 0.45, w, h * 0.55); g.restore();
    },
    // v15.78f139 手前の草地にまく低い草。まばらに立つ細い葉だけ（つめて描くと、遠くで四角い箱に見える）
    // v15.78f406 畑の作物：左＝とうもろこし（1本の茎から、たがいちがいに弓なりの長い葉、上に穂）、右＝葉物・いも・なす（丸い葉の重なった低い株）。どの作物も、とがった草の株に見えていた
    yasai(g, w, h, v) { g.clearRect(0, 0, w, h); g.lineCap = 'round'; const cx = w / 2;
      if (!v) { for (const [px, sc] of [[cx - w * 0.07, 0.86], [cx + w * 0.05, 1]]) { const top = h * (1 - 0.86 * sc); g.strokeStyle = shade('#a9ab8c', 0.85); g.lineWidth = 5; g.beginPath(); g.moveTo(px, h); g.lineTo(px + 2, top); g.stroke();
          for (let k = 0; k < 10; k++) { const t = 0.1 + k * 0.082, y = h - (h - top) * t, d = (k & 1 ? 1 : -1) * (0.75 + rnd() * 0.25), L = w * 0.36 * (1 - 0.45 * Math.abs(t - 0.45)) * sc, up = h * (0.10 + rnd() * 0.06), dn = h * (0.02 + rnd() * 0.10), wd = 5.5 + rnd() * 2, x1 = px + d * L * 0.5, x2 = Math.max(4, Math.min(w - 4, px + d * L)), y1 = y - up, y2 = y - up * 0.55 + dn; g.fillStyle = shade('#c6cab0', 0.72 + rnd() * 0.42); g.beginPath(); g.moveTo(px, y + 2); g.quadraticCurveTo(x1, y1 - wd, x2, y2); g.quadraticCurveTo(x1, y1 + wd, px, y + 7); g.fill(); g.strokeStyle = 'rgba(245,248,225,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px, y + 4); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke(); }
          g.strokeStyle = '#e8d9a4'; g.lineWidth = 2.2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(px + 2, top + 5); g.quadraticCurveTo(px + 2 + k * 3, top - 10, px + 2 + k * 7, top - 16 + Math.abs(k) * 4); g.stroke(); } } return; }
      const A = []; for (let k = 0; k < 46; k++) { const a = rnd() * 3.14, r = Math.sqrt(rnd()); A.push([cx + Math.cos(a) * r * w * 0.38, h - 12 - Math.sin(a) * r * h * 0.72, r]); } A.sort((p, q) => p[1] - q[1]);
      for (const [x, y] of A) { const r = w * (0.075 + rnd() * 0.04), ro = (x - cx) / (w * 0.38) * 0.9 + (rnd() - 0.5) * 0.8, b = 0.52 + 0.5 * (h - y) / (h * 0.8) + rnd() * 0.18; g.save(); g.translate(x, y); g.rotate(ro); g.fillStyle = shade('#c8ccb4', b); g.beginPath(); g.ellipse(0, 0, r * 0.72, r, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(240,244,220,.45)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, r * 0.9); g.lineTo(0, -r * 0.8); g.stroke(); g.restore(); } },
    turf(g, w, h) {
      g.clearRect(0, 0, w, h); const gs = () => (rnd() + rnd() + rnd()) / 1.5 - 1;
      for (let k = 0; k < 74; k++) { const o = gs(), x0 = w * (0.5 + o * 0.3), a = -1.571 + o * 0.55 + gs() * 0.45, l = h * (0.3 + 0.66 * rnd()) * (1 - 0.55 * Math.abs(o)), wd = 2.6 + rnd() * 2.2, sg = Math.cos(a) < 0 ? -1 : 1, ex = Math.max(4, Math.min(w - 4, x0 + Math.cos(a) * l + sg * l * 0.12)), ey = Math.max(5, h + Math.sin(a) * l + l * 0.06), mx = x0 + Math.cos(a) * l * 0.5, my = h + Math.sin(a) * l * 0.62;
        g.fillStyle = shade('#c8c8b8', 0.72 + rnd() * 0.5); g.beginPath(); g.moveTo(x0 - wd, h); g.quadraticCurveTo(mx - wd, my, ex, ey); g.quadraticCurveTo(mx + wd, my, x0 + wd, h); g.fill(); }
    },
    susuki(g, w, h) { TREE_PAINT.reed(g, w, h, true); },
    // v15.78f152 線路ぎわの、花の咲く背の高い草。色もここで付ける。wildA＝セイタカアワダチソウ・菜の花、wildB＝ヒメジョオン・冬の立ち枯れ
    wildA(g, w, h, v) { TREE_PAINT.wild(g, w, h, v ? 1 : 0); },
    wildB(g, w, h, v) { TREE_PAINT.wild(g, w, h, v ? 3 : 2); },
    wild(g, w, h, k) {
      g.clearRect(0, 0, w, h); g.lineCap = 'round'; const gs = () => (rnd() + rnd() + rnd()) / 1.5 - 1, dry = k === 3;
      const st = ['#53662f', '#62823c', '#5b7838', '#6f5b3c'][k], lf = ['#62793c', '#7a9c50', '#6c8e45', '#94805a'][k];
      const leaf = (x, y, a, l, wd, c) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l + l * 0.22, mx = x + Math.cos(a) * l * 0.5, my = y + Math.sin(a) * l * 0.62; g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my - wd, ex, ey); g.quadraticCurveTo(mx, my + wd, x, y); g.fill(); };
      for (let q = 0; q < 34; q++) { const o = gs(), x0 = w * (0.5 + o * 0.3), a = -1.571 + o * 0.6 + gs() * 0.5; leaf(x0, h, a, h * (0.16 + rnd() * 0.22), 3.2, shade(lf, 0.6 + rnd() * 0.35)); } // 根もとの葉
      const n = [15, 17, 20, 13][k];
      for (let q = 0; q < n; q++) { const o = (q + 0.5) / n * 2 - 1, x0 = w * (0.5 + o * 0.25 + gs() * 0.03), a = -1.571 + o * 0.26 + gs() * 0.1, l = h * (0.62 + rnd() * 0.32) * (1 - 0.2 * o * o), br = 0.72 + rnd() * 0.4, P = (f) => [x0 + Math.cos(a) * l * f, h + Math.sin(a) * l * f];
        g.strokeStyle = shade(st, br); g.lineWidth = dry ? 2.6 : 3.2; g.beginPath(); g.moveTo(...P(0)); g.lineTo(...P(0.97)); g.stroke();
        const nl = k === 0 ? 26 : k === 1 ? 9 : 11; for (let c = 0; c < (dry ? 7 : nl); c++) { const f = 0.12 + (k === 0 ? 0.6 : 0.5) * (c + rnd()) / nl, sd = c % 2 ? 1 : -1; leaf(...P(f), (sd > 0 ? 0 : Math.PI) - sd * (0.5 + rnd() * 0.4), (k === 1 ? 24 : k === 0 ? 19 : 16) * (1.1 - f * 0.6), k === 1 ? 4.6 : 3.4, shade(lf, br * (0.75 + rnd() * 0.4))); }
        if (k === 0 || dry) { for (let c = 0; c < 12; c++) { const f = 0.8 + 0.19 * c / 12, sd = c % 2 ? 1 : -1, [px, py] = P(f), len = (1.03 - f) * 82 * (0.75 + rnd() * 0.4); for (let e = 0; e < (dry ? 5 : 9); e++) { const t = e / 10 + rnd() * 0.1, x = px + sd * len * t, y = py - len * 0.34 * t + len * 0.3 * t * t; g.fillStyle = dry ? shade('#8f7a55', 0.72 + rnd() * 0.4) : shade(rnd() < 0.55 ? '#c49f28' : '#8e8330', 0.66 + rnd() * 0.34); g.beginPath(); g.arc(x, y - rnd() * 3, 1.7 + rnd() * 1.5, 0, 7); g.fill(); } } } // 円すい形の黄色い穂
        else { const m = k === 1 ? 22 : 7, [tx, ty] = P(0.95); for (let c = 0; c < m; c++) { const x = tx + gs() * (k === 1 ? 11 : 21), y = ty + (k === 1 ? (rnd() - 0.25) * 34 : gs() * 13); g.strokeStyle = shade(st, br); g.lineWidth = 1; g.beginPath(); g.moveTo(...P(0.84)); g.lineTo(x, y); g.stroke(); if (k === 1) { g.fillStyle = shade('#e8cc2c', 0.8 + rnd() * 0.3); g.beginPath(); g.arc(x, y, 2.3 + rnd() * 1.5, 0, 7); g.fill(); } else { g.fillStyle = shade('#e6e5da', 0.78 + rnd() * 0.2); g.beginPath(); g.ellipse(x, y, 4.1, 2.7, 0, 0, 7); g.fill(); g.fillStyle = '#d8b437'; g.beginPath(); g.arc(x, y, 1.5, 0, 7); g.fill(); } } } }
      g.save(); g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, h * 0.45, 0, h); gr.addColorStop(0, 'rgba(36,40,22,0)'); gr.addColorStop(1, 'rgba(36,40,22,.5)'); g.fillStyle = gr; g.fillRect(0, h * 0.45, w, h * 0.55); g.restore();
    },
    // v15.78f363 山や道ばたの落葉樹：上へのびる枝と細かい小枝（りんごの木のように横へ広がっていた）。sn＝枝の雪（0 なし・1 枝の股に少し・2 雪の降る日の真っ白）。手本：寒河江・札幌の冬の木（Commons）
    kare(g, w, h, v) { zoki(g, w, h, v, 0); }, kareL(g, w, h, v) { zoki(g, w, h, v, 1); }, kareS(g, w, h, v) { zoki(g, w, h, v, 2); }, yamaN(g, w, h, v) { yamaki(g, w, h, v, 0); }, yamaL(g, w, h, v) { yamaki(g, w, h, v, 1); }, yamaS(g, w, h, v) { yamaki(g, w, h, v, 2); }, yamaNF(g, w, h, v) { yamaki(g, w, h, v, 0, 1); }, yamaLF(g, w, h, v) { yamaki(g, w, h, v, 1, 1); }, yamaSF(g, w, h, v) { yamaki(g, w, h, v, 2, 1); },
    bareS(g, w, h) { this.bare(g, w, h, 0, 2); }, bareL(g, w, h) { this.bare(g, w, h, 0, 1); }, /* v15.78f387 bareL：晴れの日。細い枝の雪は落ちた */ // v15.78f252 枝の上に雪をのせた、葉のない木
    bare(g, w, h, v, sn) { // v15.78f93 冬の枯れ木の高さを保ったまま枝先を細くし、絵の枠にあたって四角く切れないよう内側へ収める
      g.clearRect(0, 0, w, h); g.lineCap = 'round'; const SW = [];
      const br = (x, y, a, l, wd, dep) => {
        if (l < 3.5 || dep > 7) return;
        let a2 = a;
        if (dep > 0) {
          if (x < 54 && Math.cos(a2) < 0) a2 += (-Math.PI / 2 + 0.35 - a2) * 0.38;
          else if (x > w - 54 && Math.cos(a2) > 0) a2 += (-Math.PI / 2 - 0.35 - a2) * 0.38;
          if (y < 46 && Math.sin(a2) < 0) a2 += (x < w / 2 ? 0.32 : -0.32);
        }
        let dx = Math.cos(a2) * l, dy = Math.sin(a2) * l, x2 = x + dx, y2 = y + dy, hit = false;
        const pad = 10, maxY = h - 2;
        let tLim = 1;
        if (x2 < pad && dx < 0) tLim = Math.min(tLim, (pad - x) / dx);
        if (x2 > w - pad && dx > 0) tLim = Math.min(tLim, (w - pad - x) / dx);
        if (y2 < pad && dy < 0) tLim = Math.min(tLim, (pad - y) / dy);
        if (y2 > maxY && dy > 0) tLim = Math.min(tLim, (maxY - y) / dy);
        if (tLim < 1) { tLim = Math.max(0, tLim); dx *= tLim; dy *= tLim; x2 = x + dx; y2 = y + dy; hit = true; }
        if (Math.hypot(dx, dy) < 1.2) return;
        g.strokeStyle = shade('#5a4c40', 0.75 + rnd() * 0.35 + dep * 0.04); g.lineWidth = Math.max(0.65, wd); g.beginPath(); g.moveTo(x, y); const mx = (x + x2) / 2 + (rnd() - 0.5) * l * 0.18; g.quadraticCurveTo(mx, (y + y2) / 2, x2, y2); g.stroke(); if (sn) SW.push([x, y, mx, (y + y2) / 2, x2, y2, wd, dx, dy]);
        if (hit) return;
        const n = dep < 2 ? 3 : 2; for (let k = 0; k < n; k++) br(x2, y2, a2 + (k - (n - 1) / 2) * (0.52 + rnd() * 0.28) + (rnd() - 0.5) * 0.22, l * (0.66 + rnd() * 0.09), wd * 0.63, dep + 1);
      };
      br(w / 2, h - 2, -Math.PI / 2 + (rnd() - 0.5) * 0.08, 55, 10.5, 0);
      SW.forEach(([x, y, mx, my, x2, y2, wd, dx, dy], i) => { const f = Math.abs(dx) / (Math.hypot(dx, dy) || 1), q = Math.abs(Math.sin(i * 12.9898 + x) * 43758.5453) % 1; if (f < 0.24 || q < (sn > 1 ? 0.12 : 0.36) || (sn < 2 && wd < 1.0 && q < 0.68)) return; // 立った枝には、のらない
        const t = Math.max(0.9, Math.min(3.6, wd * 0.62 + 0.7)) * Math.min(1, 0.45 + f) * (sn > 1 ? 1 : 0.72), up = wd * 0.34 + t * 0.32, c = (u) => { const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), e = u * u; return [a * x + b * mx + e * x2, a * y + b * my + e * y2 - up]; };
        g.strokeStyle = q > 0.5 ? '#f3f6fa' : '#e4eaf1'; g.lineWidth = t; g.beginPath(); for (let k = 0; k <= 4; k++) { const [a, b] = c(0.06 + 0.88 * k / 4); if (k) g.lineTo(a, b); else g.moveTo(a, b); } g.stroke();
        if (wd > 2.2) { g.fillStyle = '#eef2f7'; g.beginPath(); g.ellipse(x2, y2 - wd * 0.3, wd * 0.62 + 0.8, wd * 0.4 + 0.6, 0, 0, 7); g.fill(); } }); // 枝の分かれ目のかたまり
    },
    // v15.78f90 竹やぶ：節のある細い青竹の稈と、しだれる笹葉の房
    bamboo(g, w, h, v, sn) {
      g.clearRect(0, 0, w, h); g.lineCap = 'round';
      const culms = [];
      for (let k = 0; k < 8; k++) {
        const x0 = w * (0.2 + k * 0.085 + (rnd() - 0.5) * 0.04), bend = (k - 3.5) * 9 + (rnd() - 0.5) * 30, yt = 12 + Math.abs(k - 3.5) * 9 + rnd() * 46;
        const col = k % 3 === 0 ? '#7b9448' : k % 2 ? '#6c863f' : '#859d52';
        for (let s = 0; s < 12; s++) {
          const t0 = s / 12, t1 = (s + 1) / 12, ya = h - (h - yt) * t0, yb = h - (h - yt) * t1;
          const xa = x0 + bend * t0 * t0, xb = x0 + bend * t1 * t1;
          g.strokeStyle = shade(col, 0.85 + t0 * 0.2); g.lineWidth = Math.max(1.6, 4.6 * (1 - t0 * 0.58));
          g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, yb); g.stroke();
          if (s > 0) { g.fillStyle = '#485c2b'; g.fillRect(xa - 2.4, ya - 0.9, 4.8, 1.5); g.fillStyle = '#a4b86c'; g.fillRect(xa - 2.2, ya - 2.0, 4.4, 1.0); }
        }
        culms.push([x0, bend, yt, 4 + Math.floor(rnd() * 3.6), 0.78 + rnd() * 0.44]);
      }
      // v15.78f243 1本ごとに太い柱のように葉がつき、遠くからサボテンに見えた→奥に暗い葉の層を重ね、先は弓なりに垂れて、となりと混ざるやぶに
      const leaf = (px, py, l, wd, a, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(px, py, l, wd, a, 0, 7); g.fill(); };
      const cx0 = w * 0.5, top = (x) => 34 + Math.pow(Math.abs(x - cx0) / (w * 0.46), 2.2) * 92 + 15 * Math.sin(x * 0.075 + culms[0][1]) + 9 * Math.sin(x * 0.17 + culms[1][1]);
      for (let k = 0; k < 2600; k++) { const x = cx0 + (rnd() + rnd() - 1) * w * 0.46, t0 = top(x), d = rnd(), y = t0 + 10 + d * (h * 0.62 - t0); if (y < t0 || rnd() < 0.18 + 0.45 * d * d) continue; leaf(x, y, 3 + rnd() * 3.4, 0.9 + rnd() * 0.8, (x > cx0 ? 1 : -1) * (0.5 + rnd() * 0.8), shade('#55673f', 0.5 + 0.3 * rnd() + 0.22 * (1 - d))); }
      for (const [x0, bend, yt, s0, lum] of culms) { const sd = bend >= 0 ? 1 : -1, xt = x0 + bend, L = 26 + rnd() * 22, P = (t) => (t < 1 ? [x0 + bend * t * t, h - (h - yt) * t] : [xt + sd * (t - 1) * L * 1.5, yt - 5 + Math.pow((t - 1) * 2.3, 2) * L * 0.62]); // 先は弓なり
        for (let q = 0; q < 46; q++) { const t = s0 / 12 + Math.pow(rnd(), 0.8) * (1.62 - s0 / 12), [bx, by] = P(t), side = rnd() < 0.5 ? -1 : 1, l0 = (t > 1 ? 12 : 26) * (0.5 + rnd() * 0.7), bl = lum * (0.72 + 0.3 * rnd()) * (0.8 + 0.3 * Math.min(1, t)); // 枝先に、下を向いた笹の葉の房
          for (let j = 0; j < 17; j++) { const u = rnd(), px = bx + side * l0 * u * 1.15, py = by - 5 * u + 13 * u * u + (rnd() - 0.35) * 9; leaf(px, py, 3 + rnd() * 3.2, 0.8 + rnd() * 0.7, side * (0.55 + rnd() * 0.75), shade(rnd() < 0.26 ? '#87935a' : '#667a48', bl * (0.8 + 0.4 * rnd()))); } } }
      // v15.78f128 根元：稈の下を暗くし、落ち葉と細い笹の株で地面につなぐ（稈が宙で切れて見えた）
      g.save(); g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, h - 46, 0, h); gr.addColorStop(0, 'rgba(38,40,20,0)'); gr.addColorStop(1, 'rgba(38,40,20,.72)'); g.fillStyle = gr; g.fillRect(0, h - 46, w, 46); g.restore();
      if (!sn) for (const [x0] of culms) for (let c = 0; c < 2; c++) { const bx = x0 + (rnd() - 0.5) * 20, n = 16 + Math.floor(rnd() * 12), hh = 6 + rnd() * 13; for (let k = 0; k < n; k++) { const a = -1.57 + (rnd() - 0.5) * 2.3, l = hh * (0.55 + rnd() * 0.6), ex = bx + Math.cos(a) * l * 1.3, ey = h + Math.sin(a) * l; g.strokeStyle = shade(rnd() < 0.22 ? '#6a6440' : '#4f6838', 0.42 + rnd() * 0.4); const rx = bx + (rnd() - 0.5) * 12, wd = 0.7 + rnd() * 0.7; g.fillStyle = g.strokeStyle; g.beginPath(); g.moveTo(rx - wd, h); g.lineTo(ex, ey); g.lineTo(rx + wd, h); g.fill(); } }
    },
    // v15.78f90 斜面をはう葛（くず）：外周をちぎれた三出複葉とつる先で透過させ、四角い板の縁が出ないようにする
    kudzu(g, w, h) {
      g.clearRect(0, 0, w, h); g.lineCap = 'round';
      const lobes = [[128, 128, 56], [92, 114, 42], [166, 118, 42], [104, 158, 40], [156, 154, 40], [126, 88, 38], [76, 144, 30], [180, 142, 30]];
      const vines = [];
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * 6.283 + (rnd() - 0.5) * 0.35, r1 = 84 + rnd() * 24;
        const x1 = 128 + Math.cos(a) * r1, y1 = 128 + Math.sin(a) * r1 * 0.94;
        const xm = 128 + Math.cos(a + (rnd() - 0.5) * 0.5) * r1 * 0.52, ym = 128 + Math.sin(a + (rnd() - 0.5) * 0.5) * r1 * 0.52;
        g.strokeStyle = shade('#736a58', 0.78 + rnd() * 0.3); g.lineWidth = 1.6 + rnd() * 1.2;
        g.beginPath(); g.moveTo(128 + (rnd() - 0.5) * 28, 128 + (rnd() - 0.5) * 28); g.quadraticCurveTo(xm, ym, x1, y1); g.stroke();
        vines.push([xm, ym, x1, y1, a]);
      }
      for (const [cx, cy, r] of lobes) {
        for (let i = 0; i < 42; i++) {
          const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * r * 0.88;
          g.fillStyle = shade('#898f82', 0.24 + 0.24 * rnd());
          g.beginPath(); g.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 6 + rnd() * 4.5, 4.5 + rnd() * 3.5, rnd() * 3.14, 0, 7); g.fill();
        }
      }
      const triLeaf = (px, py, sc, brt) => {
        const a0 = rnd() * 6.283, flip = rnd() < 0.14;
        for (let j = 0; j < 3; j++) {
          const a = a0 + j * 2.09 + (rnd() - 0.5) * 0.35, d = (3.6 + rnd() * 2.2) * sc;
          const b0 = brt * (0.66 + 0.62 * rnd()), ex = px + Math.cos(a) * d, ey = py + Math.sin(a) * d, ra = (4.4 + rnd() * 2.6) * sc, rb = (3.4 + rnd() * 2) * sc;
          g.fillStyle = shade('#898f82', b0 * 0.7); g.beginPath(); g.ellipse(ex + 0.7, ey + 1.5, ra, rb, a, 0, 7); g.fill(); // 葉の下のかげ
          g.fillStyle = shade(flip ? '#c4cabd' : '#afb5a7', b0); g.beginPath(); g.ellipse(ex, ey, ra, rb, a, 0, 7); g.fill();
          g.fillStyle = shade('#c0c6b6', b0 * 1.12); g.beginPath(); g.ellipse(ex, ey, ra, rb, a, 3.3, 6.1); g.fill();
        }
      };
      for (const [cx, cy, r] of lobes) {
        const n = Math.round(r * 2.1);
        for (let i = 0; i < n; i++) {
          const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * r, px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
          triLeaf(px, py, 0.52 + rnd() * 0.3, 0.72 + 0.26 * rnd() + (128 - py) / 360);
        }
      }
      for (const [xm, ym, x1, y1] of vines) {
        for (let t = 0.35; t <= 1.01; t += 0.16) {
          const px = xm * (1 - t) + x1 * t + (rnd() - 0.5) * 7, py = ym * (1 - t) + y1 * t + (rnd() - 0.5) * 7;
          if (px > 16 && px < w - 16 && py > 16 && py < h - 16) triLeaf(px, py, 0.56 + (1 - t) * 0.32, 0.78 + 0.22 * rnd());
        }
      }
    },
  };

  // v15.78f119 絵は左右に2本ぶん（v＝0・1）、3・2 はその裏返し。2枚の板の法線を、まん中では同じ真上・外ほど外向きにして、交わる所の縦の継ぎ目（明るさの段）をなくす
  const cardGeo = (v = 0) => G('treecard' + v, () => { // v15.78f411 2枚目の板は、もう1本の方の絵に（同じ絵だと、ななめから見て左右そっくりになり、顔のように見えた）。v が4以上は両方同じ絵（種類のちがう「やし」用）
    const P = [], N = [], U = [], I = [];
    for (const [ax, az] of [[1, 0], [0, 1]]) for (const f of [1, -1]) {
      const b = P.length / 3;
      for (const [u, h] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const d = (u - 0.5) * 0.9, w = az && v < 4 ? v ^ 1 : v & 3; P.push((u - 0.5) * ax, h, (u - 0.5) * az); N.push(d * ax, 0.89, d * az); U.push(((w & 1) + (w > 1 ? 1 - u : u)) / 2, h); }
      if (f > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); return g;
  });
  // v15.78f262 茂み：葉の房の板を、2〜3本の株の頭にそって十数枚、外向きにつける（3枚の板を立てた形は、斜面を見おろすと平たい葉1枚に、横から見ると丸い玉に見えた）。面の数は前とほぼ同じ
  const bushGeo = (v = 0) => G('bushcard' + v, () => {
    const P = [], N = [], U = [], I = [], C = [], hq = (k) => { const q = Math.sin((k + v * 53.7) * 91.345) * 43758.5453; return q - Math.floor(q); };
    // 株の頭 [x, 高さ, z, 横の半径, 縦の半径]：高い株と、低く横に広いやぶ
    // v15.78f343 どれも同じ大きさの丸い玉に見えた→高い株・低い株・横へ広がる株を組にし、まわりへ離れた小さな株も（8通り）
    const L = [
      [[-0.1, 0.6, 0.05, 0.2, 0.34], [0.22, 0.36, -0.1, 0.2, 0.2], [0.08, 0.22, 0.24, 0.26, 0.18], [0.38, 0.2, 0.14, 0.17, 0.17]],
      [[-0.3, 0.3, 0.04, 0.22, 0.2], [0.04, 0.44, -0.06, 0.2, 0.26], [0.34, 0.24, 0.1, 0.22, 0.16], [-0.46, 0.15, -0.12, 0.15, 0.13]],
      [[0.12, 0.66, 0, 0.17, 0.36], [-0.12, 0.42, -0.1, 0.2, 0.28], [0.16, 0.22, 0.2, 0.26, 0.18], [-0.36, 0.22, 0.18, 0.19, 0.18]],
      [[0.26, 0.4, 0.04, 0.2, 0.26], [-0.08, 0.26, 0.1, 0.26, 0.18], [-0.32, 0.54, -0.06, 0.16, 0.32], [0.47, 0.17, -0.12, 0.16, 0.14]],
      [[0, 0.32, 0.05, 0.28, 0.2], [0.34, 0.26, -0.1, 0.22, 0.17], [-0.34, 0.22, 0.08, 0.24, 0.16], [0.1, 0.18, 0.36, 0.18, 0.14]],
      [[-0.16, 0.74, -0.04, 0.15, 0.4], [0.1, 0.5, 0.08, 0.18, 0.32], [0.04, 0.24, -0.2, 0.26, 0.2], [0.36, 0.3, -0.1, 0.15, 0.24]],
      [[0.2, 0.52, 0.12, 0.18, 0.3], [-0.06, 0.34, -0.12, 0.24, 0.22], [-0.36, 0.2, 0.06, 0.2, 0.16], [0.2, 0.17, -0.38, 0.17, 0.14]],
      [[-0.24, 0.46, 0.12, 0.19, 0.28], [0.18, 0.58, -0.04, 0.16, 0.34], [0, 0.22, 0.04, 0.3, 0.18], [-0.45, 0.24, 0.16, 0.15, 0.2]]][v].concat([[0, 0.14, 0, 0.42, 0.08]]);
    L.forEach((l, i) => { for (let k = i === 4 ? 1 : 0; k < 5; k++) { // 上に1枚、まわりに4枚。最後の組は株もと
      const s0 = i * 5 + k, a = k * 1.571 + i * 0.9 + (hq(s0) - 0.5) * 0.8, e = i === 4 ? 0.1 : k ? 0.12 + hq(s0 + 20) * 0.5 : 1.25, d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], c = [l[0] + d[0] * l[3] * 0.72, l[1] + d[1] * l[4] * 0.72, l[2] + d[2] * l[3] * 0.72];
      const nx = d[0] + (hq(s0 + 40) - 0.5) * 0.5, ny = d[1] * 0.9 + 0.1, nz = d[2] + (hq(s0 + 60) - 0.5) * 0.5, nl = Math.hypot(nx, ny, nz), n = [nx / nl, ny / nl, nz / nl], hl = Math.hypot(n[0], n[2]) || 1, r = [-n[2] / hl, 0, n[0] / hl], u = [r[1] * n[2] - r[2] * n[1], r[2] * n[0] - r[0] * n[2], r[0] * n[1] - r[1] * n[0]], z0 = (i === 3 ? 0.6 : i === 4 ? 0.75 : 1) * (0.2 + hq(s0 + 80) * 0.14), q = hq(s0 + 100) < 0.5 ? 0 : 0.5, fl = hq(s0 + 120) < 0.5, up = u[1] < 0 ? -1 : 1; c[1] = Math.max(c[1], z0 * 1.15 * Math.abs(u[1]) - (i === 4 ? 0.12 : 0.1)); // 株もとの葉は、地面にちょうど着く高さに
      for (const f of [1, -1]) { const b = P.length / 3; for (const [ku, kv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 1, 2].map((j) => c[j] + (r[j] * ku + u[j] * kv * up) * z0 * (j === 1 ? 1.15 : 1)); P.push(...p); const m = [p[0] - l[0] * 0.6, (i === 4 ? 0.02 : 0.1) + 0.72 * Math.max(0, p[1]), p[2] - l[2] * 0.6], ml = Math.hypot(...m) || 1; N.push(m[0] / ml, m[1] / ml, m[2] / ml); U.push(q + ((fl ? -ku : ku) * 0.5 + 0.5) * 0.5, kv * 0.5 + 0.5); { const w = hq(s0 + 140) - 0.5, y = Math.max(0, Math.min(1, p[1] / 0.72)), v2 = (0.68 + 0.46 * y) * (1 + 0.26 * w) * (kv * up > 0 ? 1.08 : 0.9), hu = hq(s0 + 160) - 0.5; C.push(v2 * (1 + 0.16 * hu), v2, v2 * (1 - 0.14 * hu)); } /* v15.78f392 葉の房ごとに明るさと色を少し変え、株もとを暗く（全部が同じ色で、平たい葉の板や赤茶のだ円に見えた：横手） */ } if (f > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2); }
    } });
    const g = new T.BufferGeometry(); for (const [n, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['tint', C, 3]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(A), c)); g.setIndex(I); g.userData.vol = 1; return g;
  });
  // v15.78f343 茂みの根もとの草：まわりに立つ草の房（地面との境が、切り抜いたようにはっきりしていた）
  const footGeo = (v = 0) => G('bushfoot' + v, () => {
    const P = [], N = [], U = [], I = [], hq = (k) => { const q = Math.sin((k + v * 31.3) * 77.713) * 43758.5453; return q - Math.floor(q); };
    for (let k = 0; k < 9; k++) { const a = k * 0.698 + hq(k) * 0.6, r = 0.22 + hq(k + 20) * 0.14, cx = Math.cos(a) * r, cz = Math.sin(a) * r, w = 0.16 + hq(k + 40) * 0.1, h = 0.4 + hq(k + 60) * 0.45, t = a + 1.571 + (hq(k + 80) - 0.5) * 1.2, q = hq(k + 100) < 0.5 ? 0 : 0.5, ox = Math.cos(a) * 0.05, oz = Math.sin(a) * 0.05;
      for (const f of [1, -1]) { const b = P.length / 3; for (const [ku, kv] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(cx + Math.cos(t) * w * ku + ox * kv, h * kv, cz + Math.sin(t) * w * ku + oz * kv); N.push(Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3); U.push(q + (ku * 0.5 + 0.5) * 0.5, kv); } if (f > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2); } }
    const g = new T.BufferGeometry(); for (const [n, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(A), c)); g.setIndex(I); return g;
  });
  const cardAt = (x, z, bush, same) => (bush ? bushGeo : cardGeo)(Math.floor((Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * (bush ? 8 : 4)) + (same && !bush ? 4 : 0)); // 位置で選ぶ（乱数の順を変えない）

  // v15.78f121 遠い山の肌：尾根と谷の起伏を作って横から光をあてた陰と、森のこずえのざらつき。90度ぶんで1枚（左右はつながる）。con＝濃淡の強さ（遠い山ほど弱く）
  const RW = 1024, RH = 512; let ridgeV = null;
  const ridgeTex = (band) => {
    if (!ridgeV) {
      const hs = (x, y, o) => { let n = Math.imul(x + 57 * o, 374761393) ^ Math.imul(y + 131 * o, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
      const vn = (x, y, per, o) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = ((ix % per) + per) % per, b = (a + 1) % per; return (hs(a, iy, o) * (1 - u) + hs(b, iy, o) * u) * (1 - v) + (hs(a, iy + 1, o) * (1 - u) + hs(b, iy + 1, o) * u) * v; };
      const ro = window.JNR_RIDGE ? atob(window.JNR_RIDGE) : null; // v15.78f133 雨水がけずった地形の陰（前の計算の模様は大理石のように見えた）
      const roAt = (x, y) => (ro.charCodeAt(y * RW + x) - 128) / 127;
      const H = new Float32Array(RW * RH);
      if (!ro) for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) { const X = x / RW, Y = y / RW, w = (vn(X * 24, Y * 24, 24, 9) - 0.5) * 0.02; let h = 0, a = 1; for (let o = 0, f = 16; o < 3; o++, f *= 2, a *= 0.55) { const n1 = vn((X + w + Y * 0.625) * f, Y * f * 0.35, f, o + 1), n2 = vn((X + w - Y * 0.625) * f, Y * f * 0.35 + 40, f, o + 11); h += a * (1 - Math.abs(2 * Math.max(n1, n2) - 1.15)); } H[y * RW + x] = h; }
      ridgeV = new Float32Array(RW * RH);
      for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) { const k = y * RW + x, dx = H[y * RW + (x + 2) % RW] - H[y * RW + (x + RW - 2) % RW], y1 = Math.min(RH - 1, y + 2), y0 = Math.max(0, y - 2), dy = H[y1 * RW + x] - H[y0 * RW + x];
        const cr = vn(x / RW * 256, y / RW * 300, 256, 31), c2 = vn(x / RW * 512, y / RW * 560, 512, 32), rel = ro ? roAt(x, y) : Math.max(-0.8, Math.min(0.8, dx * 1.5 + dy * 0.5 + (H[k] - 0.9) * 0.35)); ridgeV[k] = Math.max(-1, Math.min(1, rel * 1.05 + (ro ? 0.45 : 1) * ((cr - 0.5) * 0.7 + (c2 - 0.5) * 0.6) + (hs(x, y, 22) - 0.5) * 0.16)); /* こずえの丸み＋起伏の陰 */ }
    }
    return G('ridgeTex' + band, () => { const con = [0.40, 0.32, 0.26][band] || 0.2, c = document.createElement('canvas'); c.width = RW; c.height = RH; const g = c.getContext('2d'), im = g.createImageData(RW, RH);
      for (let k = 0; k < RW * RH; k++) { const v = Math.round(255 * Math.max(0.3, Math.min(1, 0.7 * (1 + ridgeV[k] * con)))); im.data[k * 4] = im.data[k * 4 + 1] = im.data[k * 4 + 2] = v; im.data[k * 4 + 3] = 255; }
      for (let q = 0; q < 24; q++) for (let r = 0; r < 14; r++) { const k = ((RH - 1 - r) * RW + q) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 178; }
      g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = 1000; t.anisotropy = 4; return t; });
  };

  // v15.78f284 葛（くず）：地面のでこぼこにそって、もこもこ盛り上がる葉の面。dy(x,z)＝まん中から見た地面の高さ
  //   （前は平たい1枚を斜面に合わせて傾けただけで、地面が曲がる所で片がわが浮き、濃い板を立てたように見えた）
  // v15.78f293 斜面の線にそって測りながら置く（がけの急な所で、葉がたてにのびて布の模様に見えた）。色も、もり上がりと場所で変える
  const kudzuGeo = (w, d, h, rot, dy, cut) => {
    const P = [], N = [], U = [], C = [], I = [], K = 8, KA = 4, c = Math.cos(rot), n = Math.sin(rot);
    const Y = (x, z) => { const q = Math.max(0, 1 - Math.hypot(x, z) / 0.47); return -0.12 + Math.pow(q, 0.55) * (0.3 + 0.13 * Math.sin(x * 15 + 1.3 + rot) * Math.cos(z * 13 + 0.7) + 0.09 * Math.sin((x + z) * 24 + 2 + rot) + 0.07 * Math.cos((x - z) * 31)); };
    const gx = (dy(0.7, 0) - dy(-0.7, 0)) / 1.4, gz = (dy(0, 0.7) - dy(0, -0.7)) / 1.4, gl = Math.hypot(gx, gz), ex = gl > 0.02 ? gx / gl : 0, ez = gl > 0.02 ? gz / gl : 1; // (ex,ez)＝のぼる向き
    const col = []; // 横 KA+1 本の線を、まん中から上と下へ、面にそった長さが同じになるように進む
    for (let i = 0; i <= KA; i++) {
      const a = (i / KA - 0.5) * w, R = new Array(K + 1), y0 = dy(-ez * a, ex * a), st = d / K, M = 7, dt = d / 2 / M; R[K / 2] = [0, y0];
      for (const sg of [-1, 1]) {
        let j = 1, m = 0, L = 0, yA = y0, yB = dy(-ez * a + ex * sg * dt, ex * a + ez * sg * dt), l = Math.hypot(dt, yB - yA);
        while (j <= K / 2) {
          if (L + l >= j * st - 1e-6 || m > M + 1) { const f = Math.min(1, (j * st - L) / l); R[K / 2 + sg * j] = [sg * (m + f) * dt, yA + (yB - yA) * f]; j++; continue; }
          L += l; m++; yA = yB; yB = dy(-ez * a + ex * sg * (m + 1) * dt, ex * a + ez * sg * (m + 1) * dt); l = Math.hypot(dt, yB - yA);
        }
      }
      col.push(R);
    }
    for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) {
      const u = i / K - 0.5, v = j / K - 0.5, q = Math.min(KA - 1, Math.floor(i / K * KA)), f = i / K * KA - q, A = col[q][j], B = col[q + 1][j], t = A[0] * (1 - f) + B[0] * f, y = A[1] * (1 - f) + B[1] * f, a = u * w, r = [u * c + v * n, v * c - u * n], b = Y(r[0], r[1]), nl = 1 / Math.sqrt(1 + gl * gl), b1 = b * h;
      P.push(-ez * a + ex * (t - b1 * gl * nl), y + b1 * nl, ex * a + ez * (t - b1 * gl * nl)); { const th = Math.atan2(r[1], r[0]), wb = 1 + 0.12 * Math.sin(th * 2 + rot * 5) + 0.09 * Math.sin(th * 3 + rot * 9) + 0.07 * Math.sin(th * 5 + rot * 14); U.push(Math.max(0, Math.min(1, r[0] * wb + 0.5)), Math.max(0, Math.min(1, 0.5 - r[1] * wb))); } /* v15.78f393 ふちの形を1枚ごとに変える（どれも同じ丸い切り紙に見えた） */
      const e = Math.max(0.5, Math.min(1.4, 0.74 + b * 1.5 + 0.1 * Math.sin(u * 9 + rot * 3) * Math.cos(v * 8 + rot))), ye = 0.07 * Math.sin(u * 7 - v * 5 + rot * 2); C.push(e * (1 + ye), e, e * (0.95 - ye));
    }
    for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) { const q = (a, b) => (Math.min(K, Math.max(0, b)) * (K + 1) + Math.min(K, Math.max(0, a))) * 3, a = q(i - 1, j), b = q(i + 1, j), e = q(i, j - 1), f = q(i, j + 1), ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[f] - P[e], by = P[f + 1] - P[e + 1], bz = P[f + 2] - P[e + 2]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const l = Math.hypot(nx, ny, nz) * (ny < 0 ? -1 : 1) || 1; nx = nx / l * 0.6; ny = ny / l + 0.35; nz = nz / l * 0.6; const m = Math.hypot(nx, ny, nz); N.push(nx / m, ny / m, nz / m); }
    const up = (() => { const o = K / 2 * (K + 1) + K / 2, p = o * 3, a = p + 3, b = p + (K + 1) * 3; return (P[b + 2] - P[p + 2]) * (P[a] - P[p]) - (P[b] - P[p]) * (P[a + 2] - P[p + 2]) > 0; })(); // 表がわを上に
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const a = j * (K + 1) + i, b = a + K + 1; if (cut && cut((P[a * 3] + P[b * 3 + 3]) / 2, (P[a * 3 + 2] + P[b * 3 + 5]) / 2)) continue; if (up) I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); for (const [k, A, q] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['tint', C, 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A), q)); g.setIndex(I); return g;
  };

  const tree = (g, vb, x, z, R, pick, force, slopeDrop) => {
    const M = rideMats(), S = season(), la = snowLat() || 36, snowy = S === 'winter' && snowAmt(R, 0) > 0.45;
    const kind = force || (R.region === 'hokkaido' ? 'cedar' : R.region === 'south' && R.sea && (R.sea[1] || R.sea[-1]) && rnd() < 0.2 ? 'palm' : rnd() < (snowy ? 0.06 : 0.22) ? 'pine' : rnd() < 0.3 ? 'cedar' : 'broad');
    const s = kind === 'cedar' ? (rnd() < 0.22 ? 0.45 + rnd() * 0.25 : 0.82 + rnd() * 0.45) : kind === 'bamboo' ? 0.78 + rnd() * 0.42 : 0.75 + rnd() * 0.55;
    const [W, H] = kind === 'cedar' ? [6.2, 15.5] : kind === 'pine' ? [8, 10] : kind === 'palm' ? [5.6, 6.4] : kind === 'fruit' || kind === 'apple' || kind === 'mikan' ? [4.3, 3.9] : kind === 'bare' ? [4.6, 4.4] : kind === 'bamboo' ? [4.8, 10.6] : kind === 'bush' ? [3.6, 2.9] : [10, 10.5];
    const bmS = kind === 'bamboo' && snowy && M.trees.bambooS, tMat = bmS ? bmS : snowy && (kind === 'cedar' || kind === 'pine') ? (M.trees[kind + 'S'] || M.trees[kind]) : snowy && kind === 'broad' && M.trees.bare ? (M.trees.bareS || M.trees.bare) : snowy && (kind === 'bush' || kind === 'bare' /* v15.78f277 果樹園の木にも雪 */) ? M.trees.lowS : kind === 'bare' ? M.trees.low : (M.trees[kind] || M.trees.broad); // v15.78f101 雪の冬の茂みは葉のない枝だけ（茶色い葉の塊が干し草の山に見えた）
    const m = new T.Mesh(cardAt(x, z, kind === 'bush' && tMat === M.trees.bush, kind === 'palm'), tMat);
    const k = 0.86 + rnd() * 0.22, tkM = kind === 'bamboo' && !LIGHT() && (bmS ? M.trees.takeS : M.trees.take); if (tkM) { const v = Math.floor((Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * 6), far = Math.abs(z) > 60; m.geometry = G(`take${v}${far ? 'f' : ''}${bmS ? 's' : ''}`, () => window.__SW_TAKE.geo(T, v, far, !!bmS)); m.material = tkM; } // v15.78f424 1本ずつの竹に（前は大きな葉の板で、柳のように見えた）
    m.userData.col = `#${new T.Color(k, k * (0.96 + rnd() * 0.08), k * (0.9 + rnd() * 0.1)).getHexString()}`;
    if ((kind === 'cedar' || kind === 'pine') && snowy) m.userData.col = pick(['#e8eff2', '#dfe8ec', '#eef4f6']);
    if (kind === 'bamboo') { // v15.78f90 竹は年中青緑〜黄緑（春は竹の秋で少し黄み、秋冬も常緑）
      m.userData.col = S === 'spring' ? pick(['#f0f2c4', '#e6ecc0', '#f4eebe']) : S === 'autumn' ? pick(['#e2e8c0', '#d8e0b6', '#eaeec8']) : S === 'winter' ? pick(['#d4dcc0', '#cad2b4', '#dce2c6']) : pick(['#e4f0d2', '#daebc8', '#ecf6dc']); if (bmS) m.userData.col = `#${new T.Color(m.userData.col).lerp(new T.Color('#eef3f7'), 0.8).getHexString()}`;
    } else if (kind === 'bush') { // v15.78f90 茂みの色を季節と緯度に合わせる（秋の枯れ草の中で夏の緑が浮いていた）
      const sv = rnd();
      if (S === 'autumn') {
        m.userData.col = (R.region === 'hokkaido' || la >= 41) ? pick(['#ab9354', '#9c8349', '#b59d5d', '#907443', '#a66c3a'])
          : (la >= 38 || R.region === 'snow') ? (sv < 0.14 ? pick(['#9a8f58', '#988a52', '#90834f']) : pick(['#8d844a', '#998b4e', '#7e7b43', '#a29152', '#827645']))
          : (sv < 0.08 && R.region !== 'south' ? pick(['#8c7a48', '#907c4a', '#857446']) : sv < (R.region === 'south' ? 0.4 : 0.7) ? pick(['#7b7f45', '#878349', '#707740', '#91874d', '#7c7445']) : pick(['#64723f', '#6c7944']));
      } else if (S === 'winter') {
        m.userData.col = (R.region === 'south' && sv < 0.35) ? pick(['#5c6e43', '#657549']) : (R.region === 'mild' && sv < 0.2) ? pick(['#677149', '#71774f']) : pick(['#8f8167', '#83765d', '#998b70', '#796d57']); if (snowy) m.userData.col = ['#ece9e5', '#e4e0db', '#f3f0ec'][Math.floor(sv * 3) % 3];
      } else if (S === 'spring') {
        m.userData.col = sv < 0.55 ? pick(['#7ca44a', '#8ab054', '#94b85e']) : pick(['#678f3d', '#719743']);
      } else {
        m.userData.col = pick(['#64793f', '#728548', '#586e3c', '#7f8f50', '#697a45']);
      }
    } else if (kind === 'broad') {
      const sv = rnd();
      if (S === 'winter' && rnd() < (snowAmt(R, 0) > 0.35 ? 0.96 : R.region === 'south' ? 0.1 : R.region === 'mild' ? 0.45 : 0.82)) { // v15.78f92 雪国の冬の落葉広葉樹に緑の葉が残って雪山で浮いていたのを枯れ木に
        const q = new T.Mesh(cardAt(x, z), snowy && M.trees.yama && Math.abs(z) > 70 && Math.abs(Math.sin(x * 9.17 + z * 5.33) * 7351.9) % 1 < 0.8 ? M.trees.yama(1) /* v15.78f384 */ : snowy && M.trees.bareS || M.trees.bare), kb = 0.9 + rnd() * 0.25;
        q.userData.col = `#${new T.Color(kb, kb * 0.97, kb * 0.93).getHexString()}`; q.userData.lx = x; q.userData.lz = z; q.position.set(x, -1.15 - (slopeDrop || 0), z); q.rotation.y = rnd() * 3.14; q.scale.set(10 * s, 10.5 * s, 10 * s); g.add(q); return;
      } else if (S === 'winter') m.userData.col = pick(['#a8957e', '#9c8a74', '#b09c84', '#8f8270']);
      else if (S === 'autumn') m.userData.col = sv < 0.52 ? (M.trees.leafA && (m.material = M.trees.leafA), pick(['#c4903f', '#b87c3c', '#a8623a', '#cfae4c'])) : pick(['#c6ba76', '#b6b270', '#a8aa6c', '#d0bc74']); // v15.78f90 紅葉していない秋の広葉樹も落ち着いた深緑〜黄緑寄りに（夏色の明るい緑が浮いていた）
      else if (S === 'spring' && sv < 0.5) m.userData.col = pick(['#d8f0b0', '#e0f4c0']);
    }
    let W2 = W, H2 = H; // v15.78f148 平地の町や村の庭に、とがった杉ばかり立っていた→多くを、一年中緑の丸い木（かし・くす・つばき）に。乱数の順は変えない
    const twn = (R.urban || 0) > 0.12 || (R.twnC || 0) >= 0.33;
    if (kind === 'cedar' && !force && !snowy && R.region !== 'hokkaido' && ((R.hilly || 0) < 0.5 || twn)) { const q = Math.abs(Math.sin(x * 9.17 + z * 5.33) * 7351.9) % 1; if (q < (twn || la < 35 ? 0.97 : 0.88)) { m.material = M.trees.broad; W2 = 7.5 - q * 2; H2 = 8 - q * 3; m.userData.col = (S === 'winter' ? ['#7f8f68', '#75865f', '#8a9870'] : S === 'autumn' ? ['#8c9c68', '#82925f', '#96a670'] : S === 'spring' ? ['#c4d6a0', '#b4ca90', '#d0dea8'] : ['#c2ccb0', '#b2c0a0', '#ccd4b8'])[Math.floor(q * 41) % 3]; } }
    // v15.78f162 北海道の町や農家のまわりが、家の2〜3倍の高さのえぞ松ばかりだった（苫小牧・室蘭）→町ではほとんどを、いたや・ななかまど・白樺のような落葉の木に、残るえぞ松は庭木の高さに。山や林(force)はそのまま
    if (kind === 'cedar' && !force && R.region === 'hokkaido') { const q = Math.abs(Math.sin(x * 9.17 + z * 5.33) * 7351.9) % 1, c = Math.floor(q * 41) % 3;
      if (q < (twn ? 0.8 : 0.45)) { W2 = 7.6 - q * 2; H2 = 8.6 - q * 2.4; if (S === 'winter') { m.material = snowy && M.trees.bareS || M.trees.bare; m.userData.col = ['#f2eae0', '#e4dcd2', '#d8d0c8'][c]; } else { m.material = S === 'autumn' && M.trees.leafA ? M.trees.leafA : M.trees.broad; m.userData.col = (S === 'autumn' ? ['#cfae4c', '#c4903f', '#b0683c'] : S === 'spring' ? ['#d2e6ac', '#c4daa0', '#dcecb8'] : ['#c2ccb0', '#b2c0a0', '#ccd4b8'])[c]; } }
      else { W2 = twn ? 4.6 : 5.4; H2 = twn ? 9 : 12.5; } }
    if (kind === 'cedar' && !force && snowy && twn && R.region !== 'hokkaido' && Math.abs(Math.sin(x * 9.17 + z * 5.33) * 7351.9) % 1 < 0.75) { m.material = M.trees.bareS || M.trees.bare; W2 = 7; H2 = 8; m.userData.col = '#e4dcd2'; } // 雪国の町も、冬は葉の落ちた庭木を多く
    if (kind === 'cedar' && !force && la < 32.3 && R.region === 'south' && m.material === M.trees.broad) { const q = Math.abs(Math.sin(x * 9.17 + z * 5.33) * 7351.9) % 1; if (q < 0.13) { m.material = M.trees.palm; m.userData.col = '#f4f2e8'; if (Math.floor((Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * 4) & 1) { W2 = 7; H2 = 11; } else { W2 = 7.4; H2 = 7.8; } } } // 宮崎南部・鹿児島の庭と道ばたにも少し
    if (kind === 'palm' && !force) { const q = Math.abs(Math.sin(x * 9.17 + z * 5.33) * 7351.9) % 1; if (q < (la < 32.9 ? 0.35 : 0.8)) { m.material = M.trees.broad; W2 = 7.6 - q * 2; H2 = 8 - q * 2.4; m.userData.col = (S === 'winter' ? ['#7f8f68', '#75865f', '#8a9870'] : S === 'autumn' ? ['#8c9c68', '#82925f', '#96a670'] : S === 'spring' ? ['#c4d6a0', '#b4ca90', '#d0dea8'] : ['#c2ccb0', '#b2c0a0', '#ccd4b8'])[Math.floor(q * 41) % 3]; }
      else if (Math.floor((Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * 4) & 1) { W2 = 7; H2 = 11; } else { W2 = 7.4; H2 = 7.8; } } // v15.78f257 やしは宮崎・鹿児島のあたりに多く、ほかの南の海ぞいでは少し。残りは庭のくすのき
    const drop = slopeDrop != null ? slopeDrop : (kind === 'bush' ? 0.26 : 0) + (kind === 'bamboo' ? 0.7 : 0) + (bmS ? 0.35 : kind === 'bush' && snowy ? 0.32 : 0);
    m.userData.lx = x; m.userData.lz = z; m.position.set(x, -1.15 - drop, z); m.rotation.y = rnd() * 3.14; { const q = kind === 'bush' ? Math.abs(Math.sin(x * 7.13 + z * 3.71)) : 0; m.scale.set(W2 * s * (1 + 0.35 * q), H2 * s * (kind === 'bush' ? (1.04 - 0.36 * q) * (1 + 0.3 * Math.max(0, Math.min(1, s - 1))) : 1), W2 * s * (1 + 0.1 * q)); } /* v15.78f135 茂みは低く横に広いものも混ぜる（同じ丸い山が並び、わらの山に見えた） */ if (kind === 'bush' || kind === 'bamboo') m.userData.shr = 1; m.castShadow = false; m.receiveShadow = false; g.add(m);
    if (kind === 'bush' && tMat === M.trees.bush && M.trees.reed && !LIGHT()) { const q = Math.abs(Math.sin(x * 5.17 + z * 9.31) * 917.3) % 1, old = R.region === 'hokkaido' || la >= 41, f = new T.Mesh(footGeo(Math.floor(q * 4)), M.trees.reed), C = S === 'summer' ? ['#7c9348', '#6f8640', '#879a50'] : S === 'spring' ? ['#86a04e', '#92a458', '#7c9848'] : S === 'autumn' ? (old ? ['#b8a064', '#aa9258'] : ['#9a9462', '#8b8e56', '#a59a6e']) : ['#a8976e', '#9c8c66', '#b2a27c'];
      f.userData.col = C[Math.floor(q * 37) % C.length]; f.userData.lx = x; f.userData.lz = z; f.userData.shr = 1; f.position.copy(m.position); f.rotation.y = m.rotation.y; f.scale.set(m.scale.x, 1.1 * s, m.scale.z); f.castShadow = false; f.receiveShadow = false; g.add(f); }
  };

  // v15.78f138 草の株を1つ置く（乱数は使わない。q＝その場所だけの 0〜1）。よしは水ぎわ、すすきは土手と草地
  const weed = (g, x, z, R, q, near, shr, hK) => {
    const M = rideMats(), S = season(), old = R.region === 'hokkaido' || (snowLat() || 36) >= 41, sus = !near && S !== 'summer' && S !== 'spring', m = new T.Mesh(cardAt(x, z), sus ? M.trees.susuki : M.trees.reed), P = S === 'summer' ? ['#7c9a4c', '#6c8c42', '#86a052', '#74924a'] : S === 'spring' ? ['#86a04e', '#92a458', '#7c9848', '#98a25e'] : S === 'autumn' ? (old ? ['#c2a868', '#b49a5c', '#ccb478'] : ['#a09a6c', '#92935e', '#a69e78', '#878c54']) : ['#a8976e', '#9c8c66', '#b2a27c'], f = (k) => (q * k) % 1;
    const w = 2.5 + f(17) * 1.6, h = ((near ? 2.3 : 1.8) + f(31) * 0.9) * hK; m.userData.col = P[Math.floor(f(53) * P.length)]; m.userData.lx = x; m.userData.lz = z; if (shr) m.userData.shr = 1; /* 斜面にそわせるのは近い株だけ（計算が重い） */ m.position.set(x, -1.42, z); m.rotation.y = f(97) * 3.14; m.scale.set(w, h, w); m.castShadow = false; m.receiveShadow = false; g.add(m);
  };
  // v15.78f138 川原の大きな石：角のとれた、でこぼこの岩（4通り）
  const rockGeo = (v) => G('rock' + v, () => { const P = [], N = [], U = [], I = [], NS = 9, NR = 5; for (let j = 0; j <= NR; j++) for (let k = 0; k <= NS; k++) { const a = (k % NS) / NS * 6.2832, b = j / NR * 1.75, r = 1 + 0.2 * Math.sin(a * 2 + v * 1.7 + b * 1.3) + 0.12 * Math.sin(a * 3 + v * 2.9 - b * 2) * Math.sin(b), y = Math.cos(b) * 0.62 * (1 + 0.14 * Math.sin(a + v)); P.push(Math.cos(a) * Math.sin(b) * r * 0.5, y * 0.8, Math.sin(a) * Math.sin(b) * r * (0.36 + 0.05 * v)); U.push(k / NS * 2, j / NR); }
    for (let j = 0; j < NR; j++) for (let k = 0; k < NS; k++) { const a = j * (NS + 1) + k, c = a + NS + 1; I.push(a, a + 1, c, a + 1, c + 1, c); }
    const g = new T.BufferGeometry(); for (const [n, A, c] of [['position', P, 3], ['uv', U, 2]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(A), c)); g.setIndex(I); g.computeVertexNormals(); return g; });

  // v15.78f119 浜の舟：とがった舳先・平たい船尾・赤い船底・板の甲板・ふなべりのある形（前は白い箱を3つ重ねていて、近くで見ると大きな白い箱だった）
  const boatGeo = (hc) => G('boat' + hc, () => {
    const P = [], N = [], U = [], C = [], c = new T.Color();
    const S = [[-2.6, 0.62, 0.12, 0.74], [-1.6, 0.82, 0.02, 0.7], [0, 0.9, 0, 0.72], [1.3, 0.68, 0.06, 0.86], [2.2, 0.3, 0.24, 1.04], [2.75, 0.03, 0.62, 1.2]]; // x, 半分の幅, 船底, ふなべり
    const tri = (a, b, d, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; c.set(col); for (const q of [a, b, d]) { P.push(...q); N.push(n[0] / l, n[1] / l, n[2] / l); U.push(q[0], q[1]); C.push(c.r, c.g, c.b); } };
    const quad = (a, b, d, e, col, f) => { if (f > 0) { tri(a, b, d, col); tri(a, d, e, col); } else { tri(a, d, b, col); tri(a, e, d, col); } };
    const pt = (s, k, z) => k === 0 ? [s[0], s[2], z * s[1] * 0.45] : k === 1 ? [s[0], s[2] + (s[3] - s[2]) * 0.38, z * s[1] * 0.86] : k === 2 ? [s[0], s[3], z * s[1]] : k === 3 ? [s[0], s[3], z * Math.max(0, s[1] - 0.09)] : [s[0], s[3] - 0.24, z * Math.max(0, s[1] - 0.11)];
    for (let i = 0; i < S.length - 1; i++) for (const z of [1, -1]) for (let k = 0; k < 4; k++) quad(pt(S[i], k, z), pt(S[i + 1], k, z), pt(S[i + 1], k + 1, z), pt(S[i], k + 1, z), k === 0 ? '#8a3f34' : k === 1 ? hc : k === 2 ? '#6d5a44' : '#7d6d57', z);
    for (let i = 0; i < S.length - 1; i++) quad(pt(S[i], 4, 1), pt(S[i + 1], 4, 1), pt(S[i + 1], 4, -1), pt(S[i], 4, -1), '#8f7f66', 1);
    const s = S[0]; quad(pt(s, 0, -1), pt(s, 0, 1), pt(s, 1, 1), pt(s, 1, -1), '#8a3f34', 1); quad(pt(s, 1, -1), pt(s, 1, 1), pt(s, 2, 1), pt(s, 2, -1), hc, 1);
    const g = new T.BufferGeometry(); for (const [k, A, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A), n)); return g;
  });

  // v15.78f90 線路わきの切り通し斜面（upS > 3）：コンクリートの法枠・竹やぶ・斜面をはう葛（くず）・季節の茂みと雑木
  const cutSlope = (ctx) => {
    const { g, vb, R, x0, cx, zA, dz, s, i, kind, upS, GH, sOf, onRoad, pick, fldB, crX = null, top = null } = ctx;
    const M = rideMats(), S = season(), la = snowLat() || 36, sn = snowAmt(R, 0), gy = g.position.y;
    const yS = (x, z) => -1.07 + GH(x, z) - gy;
    const z0 = zA - s * 0.9; // 切り通しの法尻（道床のすぐわき d≒4.6m）
    const onRise = (x, z) => GH(x, z) - GH(x, z0) > 0.28 || GH(x, z + s * 2.5) - GH(x, z - s * 0.8) > 0.35;
    // v15.78f75 で横に急な斜面（>0.12rad）には道を描かないため、そこでは onRoad で植生や法枠を消さない
    const hitRoad = (x, z, pad) => (crX && Math.abs(x - crX[0]) < 2.6 + (pad || 2) && Math.abs(z - crX[2]) < crX[1]) /* v15.78f266 踏切の道の上に茂みが生えていた（富良野） */ || onRoad(z, pad) && Math.abs(GH(x, z + 2) - GH(x, z - 2)) <= 0.52;
    const sec = Math.floor(sOf(cx) / 60);
    const h1 = Math.abs(Math.sin(sec * 127.1 + s * 31.7 + (R.seed % 97) * 7.3) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(i * 73.1 + s * 19.3 + (R.seed % 53) * 3.1) * 15731.73) % 1;

    // 葛（くず）の群落：ちぎれた葉縁の透過シートを斜面の傾きに沿わせて重ねる（丸い岩や十字の板に見えず、のっぺりした草地を覆う）
    const kCols = S === 'summer' ? ['#6f9a48', '#7aa44e', '#658f42', '#84aa56']
      : S === 'spring' ? ['#96b45a', '#a2be64', '#8aa850', '#acc670']
      : S === 'autumn' ? (la >= 40 ? ['#94824b', '#887745', '#9e8c52', '#7d6e40'] : ['#85904f', '#8d9450', '#969352', '#7f8c4c', '#9c9354'])
      : ['#b79f7e', '#a68f70', '#c0a987', '#9a8465']; // v15.78f253 冬枯れの葛は、枯れ葉の茶（緑の絵に暗い茶をかけて、黒いしみに見えた）
    const onCrib = (x, z) => { if (!isCrib) return false; const c = Math.floor((x - x0) / (RIDE_CH / 16)), d = (z - zA) * s; for (let k = c - 1; k <= c + 1; k++) if (k >= 0 && k < 16 && cribMaxD[k] > 0 && d >= -2.2 && d <= cribMaxD[k] + 2) return true; return false; };
    const pick2K = (p, a, b) => p[Math.floor((Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1) * p.length) % p.length];
    const putKudzu = (kx, kz, nL, cols, spZ) => {
      if (sn > 0.45) return;
      const pal = cols || kCols, matK = M.trees.kudzu || M.trees.bush, szR = spZ || 3.2;
      const mc = new T.Color(pick2K(pal, kx, kz)); let lx = 0, lz = 0, ln = 0; // v15.78f393 ひと群れは同じ色で、前の株に重なるように続ける（色も場所もばらばらで、草地に切り紙を置いたように見えた）
      for (let q = 0; q < nL; q++) {
        let px = Math.max(x0 + 1.4, Math.min(x0 + RIDE_CH - 1.4, kx + (rnd() - 0.5) * 6.5));
        let pz = kz + s * (rnd() - 0.45) * szR;
        if (ln) { const ds = Math.hypot(px - lx, pz - lz), mx = 1.9; if (ds > mx) { px = lx + (px - lx) / ds * mx; pz = lz + (pz - lz) / ds * mx; } }
        if ((pz - z0) * s < 0.4 || onIwa(px, pz) || hitRoad(px, pz, 2.4) || !onRise(px, pz)) continue;
        const rx = -Math.atan2(GH(px, pz + 1.5) - GH(px, pz - 1.5), 3.0);
        const rz = Math.atan2(GH(px + 1.5, pz) - GH(px - 1.5, pz), 3.0);
        if (Math.hypot(rx, rz) < 0.08) continue;
        ln = 1; lx = px; lz = pz; const col = `#${mc.clone().lerp(new T.Color(pick(pal)), 0.22).getHexString()}`, w = 2.8 + rnd() * 1.9, h = 1.25 + rnd() * 0.75, d = 2.4 + rnd() * 1.6, y0 = GH(px, pz), m = new T.Mesh(kudzuGeo(w, d, h, rnd() * 6.283, (a, b) => Math.max(-3.2, Math.min(3.2, GH(px + a, pz + b) - y0)), (a, b) => hitRoad(px + a, pz + b, 0.3)), matK);
        m.userData.col = col;
        m.userData.noLift = true;
        m.position.set(px, yS(px, pz) + 0.07, pz);
        m.castShadow = false; m.receiveShadow = false;
        if (!onCrib(px, pz)) g.add(m); // v15.78f130 法枠とコンクリートの面には葛を重ねない（平たい葉の切れ端が枠の上に浮いて見えた）
      }
    };

    const urb = (R.urban || 0) >= 0.55 || kind === 'town';
    const cribRise = Math.max(GH(cx, zA + s * 10) - GH(cx, z0), GH(x0 + 8, zA + s * 10) - GH(x0 + 8, z0), GH(x0 + RIDE_CH - 8, zA + s * 10) - GH(x0 + RIDE_CH - 8, z0));
    const cribP = urb ? 0.52 : cribRise > 5.5 ? 0.36 : (kind === 'open' || kind === 'village') ? 0.32 : 0.26;
    const iwF = R._iwa && R._iwa[s], onIwa = (x, z, k) => !!iwF && iwF(x, Math.abs(z - R._iwa.zc)) > (k || 0.3); // v15.78f217 岩の面には、コンクリートの枠・葛・茂みをのせない
    let isCrib = cribRise > 3.0 && sn < 0.75 && h1 < cribP && !iwF;
    if (isCrib) for (let k = 0; k <= 10 && isCrib; k++) for (let t = 0; t < 5; t++) { const u = x0 + k * RIDE_CH / 10, z = zA + s * (-0.4 + t * 2.1); if (GH(u, z + s * 2.1) - GH(u, z) > 3.1) { isCrib = false; break; } } // v15.78f217 立ちすぎた斜面では、枠と板がばらばらに割れて見えたので置かない（武田尾・鎧）
    const cribMaxD = new Float32Array(16);

    // 1) コンクリート法枠工（急な切り通しの格子枠＋交点アンカー＋排水溝：法尻 zA-0.4m から車窓正面を覆う）
    if (isCrib) {
      const full = h2 < 0.62, nb = full ? 16 : 11, dx = RIDE_CH / 16, dzS = 2.1;
      const kStart = full ? 0 : (h2 < 0.81 ? 0 : 5);
      const cX0 = x0 + kStart * dx, mortar = h2 < 0.3;
      const act = Array.from({ length: nb }, () => [false, false, false, false, false]);
      let nCells = 0;
      // v15.78f147 先に使うますを決める：となりにつながらない切れ端は除き、端のますは上と横の辺も閉じる（開いたはしごのように折れて浮いて見えた：成瀬・東福間）
      const use = Array.from({ length: nb }, (_, bi) => Array.from({ length: 5 }, (_, ti) => { const xa = cX0 + bi * dx, xb = xa + dx, za = zA + s * (-0.4 + ti * dzS), zb = za + s * dzS; if (hitRoad((xa + xb) * 0.5, (za + zb) * 0.5, 2.2)) return false; const rise = (yS(xa, zb) + yS(xb, zb) - yS(xa, za) - yS(xb, za)) * 0.5; return rise >= 0.32 && rise <= 5.8; }));
      /* v15.78f445 枠と板は、ますの四すみの高さだけで置いていて、間でふくらむ地面が板をつきぬけ、草が三角に食いこんでいた（釜石）。描いた地面がはみ出す分だけ、まわりの角を持ち上げる */
      const LU = new Float32Array((nb + 1) * 6), yN = (b, k) => yS(cX0 + b * dx, zA + s * (-0.4 + k * dzS)) + LU[b * 6 + k];
      if (top) for (let b = 0; b < nb; b++) for (let k = 0; k < 5; k++) if (use[b][k]) { const c = [yS(cX0 + b * dx, zA + s * (-0.4 + k * dzS)), yS(cX0 + (b + 1) * dx, zA + s * (-0.4 + k * dzS)), yS(cX0 + b * dx, zA + s * (-0.4 + (k + 1) * dzS)), yS(cX0 + (b + 1) * dx, zA + s * (-0.4 + (k + 1) * dzS))]; let e = 0;
        for (let i1 = 0; i1 <= 4; i1++) for (let j1 = 0; j1 <= 4; j1++) { const a = i1 / 4, q = j1 / 4, h = top(cX0 + (b + a) * dx, zA + s * (-0.4 + (k + q) * dzS)); if (h != null) e = Math.max(e, h - 1.07 - gy - ((c[0] * (1 - a) + c[1] * a) * (1 - q) + (c[2] * (1 - a) + c[3] * a) * q)); }
        if (e > 1.1) { use[b][k] = false; continue; } e += e > 0 ? 0.03 : 0; for (const i2 of [b * 6 + k, b * 6 + k + 1, b * 6 + k + 6, b * 6 + k + 7]) LU[i2] = Math.max(LU[i2], e); }
      const on = (b, k) => b >= 0 && b < nb && k >= 0 && k < 5 && use[b][k]; for (let pass = 0; pass < 2; pass++) for (let bi = 0; bi < nb; bi++) for (let ti = 0; ti < 5; ti++) if (use[bi][ti] && !on(bi - 1, ti) && !on(bi + 1, ti)) use[bi][ti] = false;
      for (let bi = 0; bi < nb; bi++) {
        const xa = cX0 + bi * dx, xb = xa + dx, xm = (xa + xb) * 0.5;
        for (let ti = 0; ti < 5; ti++) {
          const za = zA + s * (-0.4 + ti * dzS), zb = za + s * dzS, zm = (za + zb) * 0.5;
          if (!use[bi][ti]) continue;
          const y00 = yN(bi, ti), y10 = yN(bi + 1, ti), y01 = yN(bi, ti + 1), y11 = yN(bi + 1, ti + 1);
          const rise = ((y01 + y11) - (y00 + y10)) * 0.5;
          act[bi][ti] = true; nCells++;
          cribMaxD[kStart + bi] = -0.4 + (ti + 1) * dzS;
          const rx = -s * Math.atan2(rise, dzS), rz = Math.atan2((y10 + y11 - y00 - y01) * 0.5, dx);
          const mkV = (xx, ya, yb, chute, eg) => { const Hb = eg ? 0.85 : 0.6;
            const L = Math.hypot(dzS, yb - ya) + 0.1, m = box(g, chute ? 0.5 : 0.24, Hb, L, xx, 0, zm, M.conc);
            m.position.set(xx, (ya + yb) * 0.5 + 0.11 - Hb / 2, zm); // 地面へ深く埋める（くぼんだ所で下が透けた）
            m.rotation.x = -s * Math.atan2(yb - ya, dzS);
            m.userData.col = chute ? '#7a766c' : '#a6a194'; m.userData.noLift = true; m_noCast(m);
          };
          mkV(xa, y00, y01, bi === Math.floor(nb / 2), !on(bi - 1, ti));
          if (!on(bi + 1, ti)) mkV(xb, y10, y11, false, true);
          const mkH = (zz, ya, yb, eg) => { const Hb = eg ? 0.8 : 0.5;
            const Lx = Math.hypot(dx, yb - ya) + 0.1, m = box(g, Lx, Hb, 0.24, xm, 0, zz, M.conc);
            m.position.set(xm, (ya + yb) * 0.5 + 0.10 - Hb / 2, zz);
            m.rotation.set(rx, 0, Math.atan2(yb - ya, dx));
            m.userData.col = '#9c978b'; m.userData.noLift = true; m_noCast(m);
          };
          mkH(za, y00, y10); if (!on(bi, ti + 1)) mkH(zb, y01, y11);
          if (!on(bi, ti - 1)) { const Lx = Math.hypot(dx, y10 - y00) + 0.1, ft = box(g, Lx, 2.0, 0.36, xm, 0, za - s * 0.06, M.conc); ft.position.set(xm, (y00 + y10) * 0.5 - 0.94, za - s * 0.06); ft.rotation.z = Math.atan2(y10 - y00, dx); ft.userData.col = '#97928a'; ft.userData.noLift = true; m_noCast(ft); } // いちばん下の土留め（枠の下が透けた）
          const cap = box(g, 0.38, 0.22, 0.38, xa, 0, za, M.conc);
          cap.position.set(xa, y00 + 0.02, za); cap.rotation.x = rx; cap.userData.col = '#807c71'; cap.userData.noLift = true; m_noCast(cap);
          if (mortar) {
            const mp = box(g, dx - 0.18, 0.9, Math.hypot(dzS, rise) - 0.12, xm, 0, zm, M.conc);
            mp.position.set(xm, (y00 + y10 + y01 + y11) * 0.25 - 0.48, zm);
            mp.rotation.set(rx, 0, rz); mp.userData.col = (bi + ti) % 2 ? '#918d83' : '#8b877d'; mp.userData.noLift = true; m_noCast(mp);
          } else if (rnd() < 0.28 && sn < 0.4) {
            putKudzu(xm, zm, 1, null, 1.4);
          }
        }
        for (let ti = 0; ti < 5; ti++) if (act[bi][ti] && (ti === 4 || !act[bi][ti + 1])) {
          const zb = zA + s * (-0.4 + (ti + 1) * dzS), y01 = yN(bi, ti + 1), y11 = yN(bi + 1, ti + 1), za = zb - s * dzS;
          const rise = ((y01 + y11) - (yN(bi, ti) + yN(bi + 1, ti))) * 0.5;
          const Lx = Math.hypot(dx, y11 - y01) + 0.1, m = box(g, Lx, 0.34, 0.24, xm, 0, zb, M.conc);
          m.position.set(xm, (y01 + y11) * 0.5 - 0.07, zb);
          m.rotation.set(-s * Math.atan2(rise, dzS), 0, Math.atan2(y11 - y01, dx));
          m.userData.col = '#989387'; m.userData.noLift = true; m_noCast(m);
        }
      }
      if (!nCells) isCrib = false; else if (fldB) { const w = zA - s * 0.4, e = zA + s * (Math.max(...cribMaxD) + 1.5); fldB.push([cX0 - 1, cX0 + nb * dx + 1, Math.min(w, e), Math.max(w, e)]); } // 法枠の中には、あとから植える木も置かない
    }

    const canBam = !isCrib && !urb && R.region !== 'hokkaido' && la < 39.8;
    const isBam = canBam && ((h1 >= cribP && h1 < cribP + 0.32) || (h1 < cribP && cribRise <= 3.0 && h2 < 0.45));
    let bamA = -1e9, bamB = -1e9;

    // 2) 竹やぶ（車窓正面 zA+0.3..8.5m に青竹の稈・笹と孟宗竹の群落を密に配置）
    if (isBam) {
      const bw = 26 + h2 * 18, bx0 = x0 + 2 + (1 - h2) * Math.max(0, RIDE_CH - bw - 4), bx1 = Math.min(x0 + RIDE_CH - 2, bx0 + bw);
      bamA = bx0; bamB = bx1;
      const nCard = Math.round(bw * 0.52), bamP = [];
      for (let k = 0; k < nCard; k++) {
        const xt = bx0 + (k + 0.15 + rnd() * 0.7) / nCard * (bx1 - bx0);
        const zt = zA + s * (k % 3 === 0 ? 5.5 + rnd() * Math.min(13, dz - 7) : 0.6 + rnd() * 6.5);
        if (!hitRoad(xt, zt, 2.6) && onRise(xt, zt) && ![-1.4, 0, 1.4].some((q) => onIwa(xt + q, zt, 0.25)) /* v15.78f258 岩から竹は生えない */) { tree(g, vb, xt, zt, R, pick, 'bamboo', 0.38); bamP.push([xt, zt]); }
      }
      const snowy9 = S === 'winter' && snowAmt(R, 0) > 0.45, nCulm = Math.round(bw * 0.36);
      for (let k = 0; k < nCulm; k++) {
        const xt = bx0 + 1 + rnd() * Math.max(1, bx1 - bx0 - 2), zt = zA + s * (0.2 + rnd() * 4.8);
        if (hitRoad(xt, zt, 2.2) || !onRise(xt, zt) || snowy9 || rideMats().trees.take) continue; // 雪の日は、葉のない棒が雪にささって見えた
        const ch = 5.5 + rnd() * 3.5, cm = new T.Mesh(cyl(0.045, 0.068, ch, 5), M.vc);
        cm.userData.col = pick(['#728c44', '#647e3c', '#80984c', '#5b7536']);
        cm.userData.noLift = true;
        cm.position.set(xt, yS(xt, zt) - 0.5 + ch * 0.5, zt);
        cm.rotation.set(s * (0.03 + rnd() * 0.1), 0, (rnd() - 0.5) * 0.16);
        if ([-0.8, 0, 0.8].some((q) => onIwa(xt + q, zt, 0.12)) || !bamP.some((q) => Math.hypot(q[0] - xt, q[1] - zt) < 2.6)) continue; // v15.78f372 岩の面と、葉のしげった竹がそばにない所には、稈（みき）だけを立てない（切り通しの岩の前に、緑の棒が浮いて見えた）
        cm.castShadow = false; cm.receiveShadow = true; g.add(cm);
      }
      for (let k = 0; k < 3; k++) putKudzu(bx0 + (k + 0.5) / 3 * (bx1 - bx0), zA + s * (1.2 + rnd() * 3.5), 4, S === 'winter' ? ['#586f37', '#4e6531', '#62783d'] : S === 'autumn' ? ['#8f9a58', '#a09c5e', '#7f8c4e'] : ['#6c9646', '#78a04e', '#628a40'], 2.4);
    }

    // 3) 斜面全体（法枠・竹やぶ以外）：車窓に大きく映る手前（zA-0.2..6.8m）へ重点的にくず群落と季節の茂みを置き、その上（6..22m）に雑木と茂みを重ねる
    const inCrib = (x, z) => {
      if (!isCrib) return false;
      const col = Math.floor((x - x0) / (RIDE_CH / 16)), d = (z - zA) * s;
      return col >= 0 && col < 16 && cribMaxD[col] > 0 && d >= -0.8 && d <= cribMaxD[col] + 0.6;
    };
    const inBam = (x) => isBam && x >= bamA && x <= bamB;

    const nKudzuNear = S === 'summer' ? 13 : (S === 'autumn' || S === 'spring') ? 11 : 6;
    for (let k = 0; k < nKudzuNear; k++) {
      const kx = x0 + ((k + 0.15 + rnd() * 0.7) / nKudzuNear) * RIDE_CH;
      const kz = zA + s * (0.4 + ((k * 0.618 + rnd() * 0.25) % 1) * 6.2);
      if (inBam(kx) || inCrib(kx, kz)) continue;
      putKudzu(kx, kz, 4 + Math.floor(rnd() * 3), null, 2.6);
    }
    for (let k = 0; k < 5; k++) {
      const kx = x0 + ((k + 0.2 + rnd() * 0.6) / 5) * RIDE_CH, kz = zA + s * (7.2 + rnd() * Math.max(4, dz - 10));
      if (!inBam(kx) && !inCrib(kx, kz)) putKudzu(kx, kz, 3 + Math.floor(rnd() * 2), null, 3.6);
    }

    // 線路のすぐわき（およそ9m以内）の茂みは小さく（窓いっぱいに葉の板が広がって見えた。v15.78f118）
    const treeN = (x, z, ...a) => { const n0 = g.children.length; tree(g, vb, x, z, ...a); const dn = Math.abs(z - z0), f = dn < 2.5 ? 0.4 : dn < 5 ? 0.6 : 1; if (f < 1) for (const o of g.children.slice(n0)) { o.scale.multiplyScalar(f); o.position.y = -1.15 + (o.position.y + 1.15) * f; o.position.x = x + (o.position.x - x) * f; o.position.z = z + (o.position.z - z) * f; } }; // v15.78f125 斜面へのそわせ方は、置いた後にまとめて（station_walk3d.js の shr）
    const nearCrib = (x, z) => { if (!isCrib) return false; const c = Math.floor((x - x0) / (RIDE_CH / 16)), d = (z - zA) * s; for (let k = c - 1; k <= c + 1; k++) if (k >= 0 && k < 16 && cribMaxD[k] > 0 && d >= -3.5 && d <= cribMaxD[k] + 3.5) return true; return false; };
    const nBushNear = 16;
    for (let k = 0; k < nBushNear; k++) {
      const xt = x0 + 1.5 + ((k + 0.15 + rnd() * 0.7) / nBushNear) * (RIDE_CH - 3);
      const zt = zA + s * (1.5 + ((k * 0.382 + rnd() * 0.35) % 1) * 4.6); // v15.78f128 石垣の天端から離す（壁の前へたれて切れていた）
      if (inBam(xt) || nearCrib(xt, zt) || onIwa(xt, zt, 0.4)) continue;
      if (!hitRoad(xt, zt, 2.4) && onRise(xt, zt)) treeN(xt, zt, R, pick, 'bush', 0.18);
    }
    const nUpper = kind === 'grove' ? 14 : urb ? 6 : 10;
    for (let k = 0; k < nUpper; k++) {
      const xt = x0 + 2 + ((k + 0.15 + rnd() * 0.7) / nUpper) * (RIDE_CH - 4);
      const zt = zA + s * (5.2 + rnd() * Math.max(4, dz - 6.5));
      if (nearCrib(xt, zt) || onIwa(xt, zt, 0.4)) continue;
      if (!hitRoad(xt, zt, 2.8) && onRise(xt, zt)) treeN(xt, zt, R, pick, inBam(xt) ? 'bamboo' : (k % 2 === 0 ? 'bush' : undefined), k % 2 === 0 ? 0.2 : 0.42);
    }
  };

  // v15.78f129 1981年ごろの自動車（角ばったセダン・ライトバン・軽トラック・2トン積みトラック）。前は -x、床は y=0。材質ごとの形 {body, glass, dark, chrome, lamp, red, cargo} を返す（箱を重ねた形に見えていた）
  const carParts = (kind) => {
    const K = matCar[kind]; if (K) return K;
    const B = {}, quad = (m, a, b, c, d) => { const P = B[m] || (B[m] = []); P.push(...a, ...b, ...c, ...a, ...c, ...d); }; // 外から見て反時計まわり
    const bx = (m, x0, x1, y0, y1, z0, z1) => { quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); quad(m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); quad(m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); quad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); };
    // 断面 [x, 下, 肩, 上, 幅の割合] を前から後ろへつなぐ。左右の面は肩で少し張り出す
    const loft = (m, S, hw) => { const at = ([x, y0, y1, y2, f], q) => { const w = hw * f; return [[x, y0, w * 0.95], [x, y1, w], [x, y2, w * 0.9]].map(([a, b, c]) => [a, b, c * q]); };
      for (let k = 1; k < S.length; k++) { const a = at(S[k - 1], 1), b = at(S[k], 1), c = at(S[k - 1], -1), d = at(S[k], -1); for (const j of [0, 1]) { quad(m, a[j], b[j], b[j + 1], a[j + 1]); quad(m, d[j], c[j], c[j + 1], d[j + 1]); } quad(m, a[2], b[2], d[2], c[2]); }
      for (const [s, o] of [[S[0], 1], [S[S.length - 1], 0]]) { const a = at(s, 1), c = at(s, -1); for (const j of [0, 1]) o ? quad(m, c[j], a[j], a[j + 1], c[j + 1]) : quad(m, a[j], c[j], c[j + 1], a[j + 1]); } };
    const arch = (cx, r, yb, top) => { const L = []; for (let k = 0; k <= 6; k++) { const a = Math.PI * (1 - k / 6); L.push([cx + Math.cos(a) * r, k % 6 ? 0.3 + Math.sin(a) * r : yb, ...top(cx + Math.cos(a) * r)]); } return L; };
    const wheels = (X, r, hw) => { for (const x of X) for (const s of [-1, 1]) for (const [m, rr, z0, z1] of [['dark', r, hw - 0.19, hw], ['chrome', r * 0.56, hw, hw + 0.012]]) { const N = 14; for (let k = 0; k < N; k++) { const a = k / N * 6.2832, b = (k + 1) / N * 6.2832, p = [x + Math.cos(a) * rr, r + Math.sin(a) * rr], q = [x + Math.cos(b) * rr, r + Math.sin(b) * rr]; const o = [x, r, s * z1], A = [p[0], p[1], s * z1], C = [q[0], q[1], s * z1]; s > 0 ? quad(m, o, A, C, C) : quad(m, o, C, A, A); const E = [p[0], p[1], s * z0], F = [q[0], q[1], s * z0]; s > 0 ? quad(m, E, F, C, A) : quad(m, F, E, A, C); } } };
    const bar3 = (m, p, q, r) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d), u = Math.abs(d[1]) > 0.9 * l ? [1, 0, 0] : [0, 1, 0], c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n = (v) => { const k = Math.hypot(...v); return v.map((t) => t / k); }, e = n(c(d, u)), f = n(c(d, e)), at = (o, k) => { const t = k * Math.PI / 2, x = Math.cos(t) * r, y = Math.sin(t) * r; return [0, 1, 2].map((i) => o[i] + e[i] * x + f[i] * y); }; for (let k = 0; k < 4; k++) quad(m, at(p, k + 1), at(p, k), at(q, k), at(q, k + 1)); };
    const disc = (m, o, r, sx) => { for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832, b = (k + 1) / 12 * 6.2832, A = [o[0], o[1] + Math.sin(a) * r, o[2] + Math.cos(a) * r], C = [o[0], o[1] + Math.sin(b) * r, o[2] + Math.cos(b) * r]; sx > 0 ? quad(m, o, C, A, A) : quad(m, o, A, C, C); } };
    // 屋根つきの室：窓の台形（下のすそ x0..x1、屋根 r0..r1）、柱と屋根は車体の色
    const cabin = (x0, x1, r0, r1, y0, y1, w0, w1, pil) => { const f = (u, v, s, out) => { const xb = x0 + (x1 - x0) * u, xt = r0 + (r1 - r0) * u; return [xb + (xt - xb) * v, y0 + (y1 - y0) * v, s * (w0 + (w1 - w0) * v + out)]; };
      for (const s of [1, -1]) { const q = (m, u0, u1, v0, v1, o) => { const a = f(u0, v0, s, o), b = f(u1, v0, s, o), c = f(u1, v1, s, o), d = f(u0, v1, s, o); s > 0 ? quad(m, a, b, c, d) : quad(m, b, a, d, c); }; q('glass', 0, 1, 0, 1, 0); for (const [a, b] of pil) q('body', a, b, 0, 1, 0.012); q('body', 0, 1, 0.9, 1, 0.012); q('dark', 0, 1, 0, 0.05, 0.014); }
      const A = f(0, 0, 1, 0), C = f(0, 1, 1, 0), D = f(0, 0, -1, 0), E = f(0, 1, -1, 0); quad('glass', D, A, C, E); const A2 = f(1, 0, 1, 0), C2 = f(1, 1, 1, 0), D2 = f(1, 0, -1, 0), E2 = f(1, 1, -1, 0); quad('glass', A2, D2, E2, C2);
      for (const [u, sg] of [[0, 1], [1, -1]]) for (const s of [1, -1]) { const a = f(u, 0, s, 0.012), d = f(u, 1, s, 0.012), b = [a[0], a[1], a[2] - s * 0.07], c = [d[0], d[1], d[2] - s * 0.07], o = -sg * 0.012; for (const v of [a, b, c, d]) v[0] += o; (s * sg > 0) ? quad('body', b, a, d, c) : quad('body', a, b, c, d); }
      const o = 0.03; loft('body', [[r0 - 0.05, y1 - 0.01, y1 + 0.02, y1 + 0.03, 0.96], [r0 + 0.18, y1 - 0.01, y1 + 0.03, y1 + 0.065, 1], [r1 - 0.18, y1 - 0.01, y1 + 0.03, y1 + 0.065, 1], [r1 + 0.05, y1 - 0.01, y1 + 0.02, y1 + 0.03, 0.96]], w1 + o); };
    if (kind === 'car' || kind === 'van') { const v = kind === 'van', L = 2.1, hw = 0.81, top = (x) => (x < -0.72 ? [0.66 + (x + L) * 0.02, 0.79 + (x + L) * 0.055, x < -1.9 ? 0.97 : 1] : v ? [0.69, 0.87, 1] : x > 1.12 ? [0.68, 0.86 - (x - 1.12) * 0.03, x > 1.95 ? 0.97 : 1] : [0.69, 0.87, 1]);
      loft('body', [[-L, 0.34, ...top(-L)], [-1.9, 0.27, ...top(-1.9)], ...arch(-1.3, 0.36, 0.24, top), [-0.72, 0.22, ...top(-0.72)], [0.3, 0.22, ...top(0.3)], ...arch(1.22, 0.36, 0.24, top), [1.95, 0.29, ...top(1.95)], [L, 0.36, ...top(L)]], hw);
      if (v) cabin(-0.86, 2.06, -0.28, 1.86, 0.865, 1.36, 0.73, 0.63, [[0, 0.03], [0.3, 0.33], [0.6, 0.64], [0.96, 1]]); else cabin(-0.86, 1.42, -0.25, 0.86, 0.865, 1.33, 0.73, 0.61, [[0, 0.04], [0.44, 0.49], [0.88, 1]]);
      bx('dark', -L + 0.12, L - 0.12, 0.19, 0.4, -0.56, 0.56); bx('dark', -L - 0.015, -L + 0.02, 0.52, 0.68, -0.44, 0.44); for (const s of [-1, 1]) { bx('lamp', -L - 0.025, -L + 0.02, 0.52, 0.67, s * 0.6 - 0.13, s * 0.6 + 0.13); bx('red', L - 0.02, L + 0.02, 0.54, 0.7, s * 0.6 - 0.15, s * 0.6 + 0.15); bx('dark', -1.0, 0.98, 0.485, 0.525, s > 0 ? hw - 0.02 : -hw - 0.012, s > 0 ? hw + 0.012 : -hw + 0.02); for (const x of v ? [-0.72, 0.18] : [-0.72, 0.2, 1.0]) bx('dark', x, x + 0.014, 0.3, 0.84, s > 0 ? hw - 0.06 : -hw - 0.003, s > 0 ? hw + 0.003 : -hw + 0.06); bx('chrome', -1.5, -1.38, 0.93, 1.02, s * 0.7 - 0.07, s * 0.7 + 0.07); bx('chrome', -1.45, -1.425, 0.8, 0.94, s * 0.7 - 0.012, s * 0.7 + 0.012); } // v15.78f189 当時の車はフェンダーの上に足つきのミラー
      bx('chrome', -L - 0.09, -L + 0.06, 0.36, 0.47, -0.8, 0.8); bx('chrome', L - 0.06, L + 0.09, 0.36, 0.47, -0.8, 0.8); bx('cargo', -L - 0.1, -L - 0.08, 0.37, 0.52, -0.16, 0.16); bx('cargo', L + 0.08, L + 0.1, 0.42, 0.57, -0.16, 0.16); wheels([-1.3, 1.22], 0.29, 0.77);
    } else if (kind === 'bus') { // v15.78f182 1980〜82年に写したバス（日光・吉野・高松）にならう：丸い屋根のかど、横へまわりこむ前窓、上下2段の横窓、丸い二つ目のライトと枠、太いバンパー、屋根の方向灯
      const L = 5.1, hw = 1.2, PR = [[1.35, 1], [2.34, 0.985], [2.56, 0.965], [2.72, 0.91], [2.84, 0.8], [2.91, 0.62], [2.95, 0.34], [2.96, 0]], NX = [[-L, 0.42, 0.9, 0.86], [-L + 0.07, 0.38, 0.955, 0.93], [-L + 0.2, 0.36, 0.985, 0.975], [-L + 0.42, 0.36, 1, 1], ...arch(-3.0, 0.56, 0.36, () => [1, 1]), [-1.5, 0.36, 1, 1], [1.0, 0.36, 1, 1], ...arch(2.5, 0.56, 0.36, () => [1, 1]), [L - 0.42, 0.36, 1, 1], [L - 0.2, 0.36, 0.99, 0.985], [L - 0.06, 0.38, 0.965, 0.95], [L, 0.42, 0.93, 0.9]];
      const pt = (n, k, q) => { const [x, y0, w, t] = n; if (k < 0) return [x, y0, q * hw * w * 0.97]; const [y, f] = PR[k]; return [x, y <= 2.34 ? y : 2.34 + (y - 2.34) * (0.35 + 0.65 * (t - 0.86) / 0.14), q * hw * w * f]; };
      for (let a = 1; a < NX.length; a++) for (let k = -1; k < PR.length - 1; k++) { const A = pt(NX[a - 1], k, 1), C = pt(NX[a], k, 1), D = pt(NX[a], k + 1, 1), E = pt(NX[a - 1], k + 1, 1), m = k >= 3 ? 'roof' : 'body', z = (v) => [v[0], v[1], -v[2]]; quad(m, A, C, D, E); quad(m, z(C), z(A), z(E), z(D)); }
      for (const [n, fr] of [[NX[0], 1], [NX[NX.length - 1], 0]]) for (let k = -1; k < PR.length - 1; k++) { const a = pt(n, k, 1), b = pt(n, k + 1, 1), c = pt(n, k + 1, -1), d = pt(n, k, -1); fr ? quad('body', d, a, b, c) : quad('body', a, d, c, b); }
      // 前とうしろの窓：横へまわりこむ。k＝0 は前、1 はうしろ
      const wrap = (m, y0, y1, ns, o, cut) => { const P = ns.map((n) => [n[0], hw * n[2]]), fr = ns[0][0] < 0 ? -1 : 1, x0 = P[0][0] + fr * o; for (const s of [-1, 1]) { const zi = cut, zo = P[0][1] + 0.005, F = [[x0, y0, s * zi], [x0, y0, s * zo], [x0, y1, s * zo * 0.985], [x0, y1, s * zi]]; (s > 0) === (fr < 0) ? quad(m, F[0], F[1], F[2], F[3]) : quad(m, F[1], F[0], F[3], F[2]); for (let i = 1; i < P.length; i++) { const u = P[i - 1], v = P[i], g = (p, y, f) => [p[0] + fr * o * (i > 1 ? 0.3 : 1), y, s * (p[1] * f + o)], A = [g(u, y0, 1), g(v, y0, 1), g(v, y1, 0.988), g(u, y1, 0.988)]; (s > 0) === (fr < 0) ? quad(m, A[0], A[1], A[2], A[3]) : quad(m, A[1], A[0], A[3], A[2]); } } };
      const Fn = NX.slice(0, 4), Rn = NX.slice(-4).reverse(); wrap('dark', 1.27, 2.33, Fn, 0.008, 0); wrap('glass', 1.32, 2.28, Fn, 0.016, 0.025); wrap('dark', 1.42, 2.24, Rn.slice(0, 2), 0.008, 0); wrap('glass', 1.47, 2.19, Rn.slice(0, 2), 0.016, 0.03);
      const side = (m, a, b, y0, y1, s, o) => bx(m, a, b, y0, y1, s > 0 ? hw - 0.05 : -hw - o, s > 0 ? hw + o : -hw + 0.05);
      for (const s of [1, -1]) { side('cargo', -L + 0.44, L - 0.44, 0.94, 1.26, s, 0.01); side('cargo', -L + 0.44, L - 0.44, 1.31, 1.35, s, 0.01);
        const W = s > 0 ? [[-3.6, -2.75], [-2.68, -1.83], [-1.76, -0.95], [0.32, 1.17], [1.24, 2.09], [2.16, 3.01], [3.08, 3.93], [4.0, 4.62]] : [[-4.55, -3.67], [-3.6, -2.75], [-2.68, -1.83], [-1.76, -0.91], [-0.84, 0.01], [0.08, 0.93], [1.0, 1.85], [1.92, 2.77], [2.84, 3.69], [3.76, 4.62]]; // 左に前とまん中の戸
        for (const [a, b] of W) { side('chrome', a, b, 1.42, 2.29, s, 0.012); side('glass', a + 0.04, b - 0.04, 1.46, 1.9, s, 0.02); side('glass', a + 0.04, b - 0.04, 1.95, 2.25, s, 0.02); }
        if (s > 0) for (const [a, b] of [[-4.62, -3.7], [-0.86, 0.24]]) { side('dark', a, b, 0.42, 2.3, s, 0.012); for (const q of [0, 1]) { const w = (b - a) / 2, c = a + q * w; side('body', c + 0.02, c + w - 0.02, 0.44, 2.28, s, 0.018); side('glass', c + 0.08, c + w - 0.08, 1.24, 2.2, s, 0.026); side('glass', c + 0.08, c + w - 0.08, 0.56, 1.14, s, 0.026); } }
        for (const x of [-4.86, -1.2, 3.4]) side('amber', x, x + 0.12, 1.06, 1.16, s, 0.03);
        bx('dark', -L - 0.24, -L - 0.16, 1.72, 2.12, s * 1.27 - 0.1, s * 1.27 + 0.1); bar3('dark', [-L + 0.1, 2.3, s * 1.1], [-L - 0.2, 2.16, s * 1.27], 0.018); bar3('dark', [-L + 0.05, 1.3, s * 1.12], [-L - 0.2, 1.7, s * 1.27], 0.016);
        bx('amber', -L + 0.24, -L + 0.42, 2.75, 2.84, s * 0.86 - 0.06, s * 0.86 + 0.06); bx('red', L - 0.4, L - 0.24, 2.75, 2.83, s * 0.86 - 0.06, s * 0.86 + 0.06);
        bx('chrome', -L - 0.03, -L + 0.02, 0.68, 0.98, s * 0.76 - 0.27, s * 0.76 + 0.27); for (const d of [-0.13, 0.13]) disc('lamp', [-L - 0.036, 0.83, s * 0.76 + d], 0.105, -1); bx('amber', -L - 0.035, -L + 0.02, 0.76, 0.9, s * 1.065 - 0.025, s * 1.065 + 0.025);
        bx('red', L - 0.02, L + 0.03, 0.76, 0.91, s * 0.9 - 0.13, s * 0.9 + 0.13); bx('amber', L - 0.02, L + 0.03, 0.65, 0.75, s * 0.9 - 0.13, s * 0.9 + 0.13); }
      bx('cargo', -L - 0.012, -L + 0.02, 0.98, 1.24, -1.06, 1.06); bx('dark', -L - 0.02, -L + 0.02, 0.66, 0.92, -0.42, 0.42); for (let k = 0; k < 4; k++) bx('chrome', -L - 0.032, -L, 0.69 + k * 0.06, 0.71 + k * 0.06, -0.4, 0.4); wrap('cargo', 0.94, 1.26, Rn, 0.01, 0); // 前の通風口
      for (const [x, e] of [[-L, -1], [L, 1]]) { const a = x + e * 0.03, w = e < 0 ? 0.66 : 0.5; bx('dark', Math.min(a, x - e * 0.2), Math.max(a, x - e * 0.2), 2.36, 2.62, -w, w); bx('lamp', Math.min(a + e * 0.01, x), Math.max(a + e * 0.01, x), 2.39, 2.59, -w + 0.05, w - 0.05); bx('chrome', Math.min(x + e * 0.13, x - e * 0.1), Math.max(x + e * 0.13, x - e * 0.1), 0.38, 0.58, -1.14, 1.14); bx('green', Math.min(x + e * 0.145, x), Math.max(x + e * 0.145, x), 0.4, 0.57, -0.2, 0.2); }
      for (const z of [-0.45, 0.42]) bar3('dark', [-L - 0.03, 1.33, z], [-L - 0.035, 1.86, z + 0.32], 0.012); for (const x of [-2.4, 1.6]) bx('chrome', x - 0.34, x + 0.34, 2.93, 3.05, -0.32, 0.32); bx('roof', 3.0, 3.9, 2.93, 3.08, -0.5, 0.5);
      bx('dark', -L + 0.25, L - 0.12, 0.27, 0.6, -1.02, 1.02); wheels([-3.0, 2.5], 0.48, 1.17);
    } else { const k = kind === 'kei', L = k ? 1.6 : 2.35, hw = k ? 0.69 : 0.85, ce = k ? -0.5 : -0.85, cy = k ? 0.95 : 1.1, ct = k ? 1.6 : 1.93, r = k ? 0.25 : 0.34, by = k ? 0.62 : 0.86, wx = k ? [-1.02, 0.95] : [-1.6, 1.35];
      loft('body', [[-L, 0.36, cy - 0.3, cy, 0.97], [-L + 0.12, 0.3, cy - 0.3, cy, 1], [wx[0] - r * 1.15, 0.34, cy - 0.3, cy, 1], [wx[0], r * 2.15, cy - 0.3, cy, 1], [wx[0] + r * 1.15, 0.34, cy - 0.3, cy, 1], [ce, 0.34, cy - 0.3, cy, 1]], hw); cabin(-L + 0.02, ce, -L + 0.3, ce - 0.02, cy - 0.005, ct, hw * 0.92, hw * 0.84, [[0, 0.06], [0.86, 1]]);
      bx('dark', -L + 0.1, L - 0.25, r * 0.8, r * 1.5, -hw * 0.6, hw * 0.6); bx('dark', ce, L - 0.05, by - 0.24, by - 0.08, -hw * 0.6, hw * 0.6); bx('cargo', ce + 0.08, L, by - 0.08, by, -hw, hw); const h = k ? 0.27 : 0.36; for (const s of [-1, 1]) { bx('cargo', ce + 0.08, L, by, by + h, s > 0 ? hw - 0.04 : -hw, s > 0 ? hw : -hw + 0.04); bx('lamp', -L - 0.025, -L + 0.02, cy - 0.42, cy - 0.26, s * hw * 0.7 - 0.11, s * hw * 0.7 + 0.11); bx('red', L - 0.02, L + 0.02, by - 0.24, by - 0.12, s * hw * 0.75 - 0.1, s * hw * 0.75 + 0.1); bx('dark', -L + 0.14, -L + 0.22, cy + 0.12, cy + 0.36, s * (hw + 0.1) - 0.05, s * (hw + 0.1) + 0.05); }
      bx('cargo', L - 0.04, L, by, by + h, -hw, hw); bx('cargo', ce + 0.08, ce + 0.12, by, by + (k ? 0.75 : 0.95), -hw, hw); bx('dark', -L - 0.06, -L + 0.05, 0.34, 0.45, -hw * 0.95, hw * 0.95); if (!k) { bx('load', ce + 0.2, L - 0.12, by, by + 0.62, -hw + 0.08, hw - 0.08); } wheels(wx, r, hw - 0.04); }
    const out = {}; for (const m of Object.keys(B)) { const P = new Float32Array(B[m]), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); g.userData.cached = true; out[m] = g; }
    return (matCar[kind] = out);
  }, matCar = {};
  // v15.78f388 車につもった雪：屋根・ボンネット・荷台の上の、角の丸い雪。run＝走っている車（屋根にうすく残るだけ。ボンネットは温かくてとける）
  const carSnow = (kind, run) => { const key = `sn_${kind}_${run ? 1 : 0}`; if (matCar[key]) return matCar[key]; const P = [], N = [], U = [], C = [], I = [], hood = (x) => 0.795 + (x + 2.1) * 0.055;
    const pad = (x0, x1, hw, y, h) => { const nx = 16, nz = 12, k0 = P.length / 3, fy = typeof y === 'number' ? () => y : y, e = (t) => { const a = Math.abs(t); return Math.pow(Math.max(0, 1 - a * a * a * a), 0.5); }, H = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const a = Math.sin((i / nx - 0.5) * Math.PI), b = Math.sin((j / nz - 0.5) * Math.PI), ir = run ? 0.34 : 0.10, wb = 1 - ir * (0.5 + 0.5 * Math.sin(b * 4.1 + (a > 0 ? 2.3 : 0.4) + x1 * 3) * Math.cos(b * 7.3 + x0)), wa = 1 - ir * (0.5 + 0.5 * Math.sin(a * 5.2 + (b > 0 ? 1.9 : 4.4) + x1) * Math.cos(a * 8.7 + x0 * 2)), x = (x0 + x1) / 2 + a * wb * (x1 - x0) / 2, z = b * wa * hw; H.push([x, fy(x) - 0.03 + (h + 0.03) * e(a) * e(b) * (0.9 + 0.1 * Math.sin(x * 2.3 + z * 1.7 + x0)), z]); }
      const at = (i, j) => H[Math.max(0, Math.min(nx, i)) * (nz + 1) + Math.max(0, Math.min(nz, j))]; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const q = at(i, j), a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), u = [b[0] - a[0], b[1] - a[1], 0], v = [0, d[1] - c[1], d[2] - c[2]], m = [-u[1] * v[2], u[0] * v[2], -u[0] * v[1]], l = Math.hypot(...m) || 1; P.push(...q); N.push(m[0] / l, m[1] / l, m[2] / l); U.push(q[0], q[2]); { const rim = Math.max(Math.abs(Math.sin((i / nx - 0.5) * Math.PI)), Math.abs(Math.sin((j / nz - 0.5) * Math.PI))), w = 1 - 0.42 * Math.max(0, (rim - 0.72) / 0.28); C.push(0.86 * w, 0.90 * w, Math.min(1, 0.96 * w + 0.05)); } if (i && j) { const k = k0 + i * (nz + 1) + j; I.push(k - nz - 2, k - nz - 1, k, k - nz - 2, k, k - 1); } } };
    const t = run ? 0.08 : 0.17;
    if (kind === 'car' || kind === 'van') { const v = kind === 'van'; { const q = run ? 0.02 : 0; pad(-0.27 + q, (v ? 1.88 : 0.88) - q, 0.61 - q, v ? 1.42 : 1.39, t); } if (!run) pad(-2.02, -0.92, 0.72, hood, 0.13); if (!v) pad(run ? 1.44 : 1.36, run ? 1.96 : 2.03, run ? 0.64 : 0.7, 0.85, run ? 0.05 : 0.14); }
    else if (kind === 'bus') pad(-4.7, 4.7, run ? 0.8 : 0.98, run ? 2.91 : 2.88, run ? 0.08 : 0.26);
    else { const k = kind === 'kei'; pad(k ? -1.28 : -2.06, k ? -0.52 : -0.87, k ? 0.58 : 0.71, k ? 1.655 : 1.985, t); if (k) pad(-0.38, 1.55, 0.64, 0.62, run ? 0.10 : 0.29); else pad(-0.64, 2.22, 0.76, 1.47, run ? 0.07 : 0.2); if (!run) pad(k ? -1.6 : -2.33, k ? -1.32 : -2.1, k ? 0.56 : 0.7, k ? 0.94 : 1.09, 0.07); }
    const g = new T.BufferGeometry(); for (const [n, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(A), c)); g.setIndex(I); g.userData.cached = true; return (matCar[key] = g); };

  // v15.78f92 地形の起伏にぴったり沿う道リボン（10m/50mの直方体板が斜面や雪原・田の上に浮いて見えていたのを解消。両肩は地面の下へ斜めに潜らせる）
  const roadRibbon = (ctx) => {
    const { g, M, pts, w, col, matR, shCol, sw = 1.3, GH, gy = 0, maxLat = 0.12, maxLon = 0.24, yOff = 0.032, cv = null, matS = null, level = 0, lvW = 0, fall = 0, noSh = null, end = null, raise = null, endCol = null, uvW = 0, footCol = null, wf = null, pile = null, uOff = 0, join = false, whole = false } = ctx; // cv: 線路の曲がりにそった (u,z) を、まっすぐな区画の中の位置に直す（v15.78f118）
    const n = pts.length; if (n < 2) return { drawn: 0, ok: [], up: [] };
    const hw = w * 0.5, P = [], N = [], U = [], I = [], SP = [], SN = [], SU = [], SI = [], ok = new Array(n - 1).fill(false);
    const nrm = [], cum = [0];
    for (let k = 0; k < n; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
      nrm.push([-dz / L, dx / L]);
      if (k) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    }
    const yAt = (x, z, dy) => -1.07 + dy + GH(x, z) - gy;
    const stOk = [], lvY = []; // v15.78f129 横に傾いた所は、道だけ平らにならして土手で受ける（道が草でぷつぷつ途切れていた）
    for (let k = 0; k < n; k++) {
      const [x, z] = pts[k], [nx, nz] = nrm[k];
      const h2 = lvW ? lvW / 2 : hw, hL = GH(x - nx * h2, z - nz * h2), hR = GH(x + nx * h2, z + nz * h2);
      const tl = Math.abs(hR - hL) / Math.max(1, h2 * 2); stOk.push(tl <= Math.max(maxLat, level)); lvY.push(level && tl > 0.06 ? Math.max(hL, hR, GH(x, z)) : null);
    }
    const yR = (k) => (lvY[k] != null ? lvY[k] : GH(pts[k][0], pts[k][1]));
    if (raise) for (let k = 0; k < n; k++) { const up = raise(pts[k][0], pts[k][1]); if (up > 0.03) lvY[k] = Math.max(lvY[k] != null ? lvY[k] : -1e9, GH(pts[k][0], pts[k][1]) + up); } // v15.78f255 踏切の道と出会う所は、その高さまでゆるく上げる（踏切の土手が道をななめに切っていた）
    if (fall) for (let k = 0, pv = gy; k < n; k++) { const lo = pv - fall * (k ? cum[k] - cum[k - 1] : 1.2); if (yR(k) < lo - 0.02) lvY[k] = lo; pv = yR(k); } // 踏切から下る道は、盛り土でゆるやかに下ろす（線路の土手で道が切れていた）
    if (join) { const k = n - 1, h = GH(pts[k][0], pts[k][1]); if (lvY[k] != null && lvY[k] - h < 0.9) lvY[k] = null; } // v15.78f292 並ぶ道に出る所は、その道の傾きどおりの高さに（水平に切った台のように、道の上へ乗り上げていた：新見）
    const ex = new Array(n).fill(0); // 駅と駅のあいだで地面がふくらむ所は、その分だけ路面を上げる（草が路面をおおって道が切れて見えた）
    if (level) for (let k = 0; k < n - 1; k++) for (const t of [-1, -0.5, 0, 0.5, 1]) { const at = (j) => { const [x, z] = pts[j], [nx, nz] = nrm[j]; return [x + nx * hw * t, z + nz * hw * t]; }, a = at(k), b = at(k + 1), hv = (j, q) => (lvY[j] != null ? lvY[j] : t % 1 ? (GH(pts[j][0], pts[j][1]) + GH(pts[j][0] + nrm[j][0] * hw * Math.sign(t), pts[j][1] + nrm[j][1] * hw * Math.sign(t))) / 2 : GH(q[0], q[1])), ha = hv(k, a), hb = hv(k + 1, b); for (let f = 0; f <= 1; f += 0.125) { const d = Math.min(0.5, GH(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) - ha - (hb - ha) * f); if (d > 0.01) { ex[k] = Math.max(ex[k], d); ex[k + 1] = Math.max(ex[k + 1], d); } } }
    let drawn = 0;
    for (let k = 0; k < n - 1; k++) { if (!stOk[k] || !stOk[k + 1]) continue; const segL = Math.max(1, cum[k + 1] - cum[k]); if (Math.abs(yR(k + 1) - yR(k)) / segL > maxLon) continue; ok[k] = true; drawn++; }
    if (whole) for (let k = 0, off = false; k < n - 1; k++) { if (!ok[k]) off = true; else if (off) { ok[k] = false; drawn--; } } // v15.78f368 急な斜面で切れたら、その先は描かない（林の中に、道の切れ端だけが台のように残っていた：松本）
    // v15.78f255 道の終わりは、13m（舗装は8m）かけて細くし、色も草に近づける（end＝[はじめ, おわり] が本当の終わりか。急な斜面で切れる所も同じ）
    const tp = new Array(n).fill(1), E = []; if (end) { for (let k = 0; k < n; k++) { const a = k > 0 && ok[k - 1], b = k < n - 1 && ok[k]; if (a !== b && (k === 0 ? end[0] : k === n - 1 ? end[1] : true)) E.push(cum[k]); } for (let k = 0; k < n; k++) for (const e of E) { const q = Math.min(1, Math.abs(cum[k] - e) / (endCol ? 8 : 13)); tp[k] = Math.min(tp[k], q * q * (3 - 2 * q)); } }
    const tpd = tp.some((v) => v < 1), CC = [], cA = new T.Color(col), cB = new T.Color(endCol || shCol || col), cG = new T.Color(shCol || col).multiplyScalar(0.9), lnF = !!M.lane && matR === M.lane, /* v15.78f399 */ wk = (k) => (endCol ? 0.2 + 0.8 * tp[k] : 0.3 + 0.7 * tp[k]) * (tp[k] < 1 ? 1 + 0.1 * Math.sin(cum[k] * 2.3 + pts[k][0]) : 1) * (wf ? wf[k] : 1); /* wf：点ごとのはばの割合（v15.78f292 となりの区画の道のはばへ、なだらかにつなぐ） */
    // v15.78f266 高い土手は、5mおきの平らな板1枚だと、すそが大きな三角にとがって見えた（直方）→こまかく分け、面とすそをゆるく波打たせ、すその色をまわりの地面へ寄せる
    if (lnF) cB.setRGB(cA.r, cA.g, cA.r * 0.1);
    const SC = [], cS = new T.Color(shCol || col), cF = new T.Color(footCol || shCol || col), bq = (x, z) => 0.5 * Math.sin(x * 1.9 + z * 0.7) + 0.5 * Math.sin(x * 0.83 - z * 1.7 + 2), dropAt = (j) => { if (lvY[j] == null) return 0; const [x, z] = pts[j], [nx, nz] = nrm[j], o = hw + sw; return lvY[j] - Math.min(GH(x + nx * o, z + nz * o), GH(x - nx * o, z - nz * o)); };
    const fine = shCol && sw > 0.05 ? Array.from({ length: n - 1 }, (_, k) => lvY[k] != null && lvY[k + 1] != null && Math.max(dropAt(k), dropAt(k + 1)) > 0.9) : [], anyF = fine.some((v) => v);
    const bank = (k, sd) => { const NA = 4, NT = 4, sb = SP.length / 3, mix = (a, b, f) => a + (b - a) * f; for (let i = 0; i <= NA; i++) { const f = i / NA, x = mix(pts[k][0], pts[k + 1][0], f), z = mix(pts[k][1], pts[k + 1][1], f), nx = mix(nrm[k][0], nrm[k + 1][0], f), nz = mix(nrm[k][1], nrm[k + 1][1], f), u = mix(cum[k], cum[k + 1], f), h = hw * mix(wk(k), wk(k + 1), f), lv = mix(lvY[k], lvY[k + 1], f);
        const xi = x + nx * h * sd, zi = z + nz * h * sd, yi = mix(ex[k], ex[k + 1], f) - 1.07 + lv - gy + yOff - 0.004, o1 = h + sw, dr = Math.max(0, lv - GH(x + nx * o1 * sd, z + nz * o1 * sd)), wo = o1 + Math.min(fall ? 6 : 3, dr * 1.1) + Math.min(0.9, dr * 0.3) * bq(x + nx * o1 * sd, z + nz * o1 * sd), xo = x + nx * wo * sd, zo = z + nz * wo * sd, yo = yAt(xo, zo, -0.13);
        for (let t = 0; t <= NT; t++) { const q = t / NT, X = mix(xi, xo, q), Z = mix(zi, zo, q), w2 = bq(X * 1.7 + 3, Z * 1.7); SP.push(X, mix(yi, yo, q) + Math.sin(q * Math.PI) * Math.min(0.35, dr * 0.12) * (0.5 + 0.9 * w2), Z); SN.push(nx * sd * 0.22 + w2 * 0.1, 0.95, nz * sd * 0.22 + w2 * 0.08); SU.push(u, q * Math.hypot(wo - h, yi - yo)); const c = Math.max(0, Math.min(1, (q - 0.3) / 0.6 + w2 * 0.35 * Math.sin(q * Math.PI))), v = 0.94 + 0.1 * w2; SC.push(mix(cS.r, cF.r, c) * v, mix(cS.g, cF.g, c) * v, mix(cS.b, cF.b, c) * v); } }
      for (let i = 0; i < NA; i++) for (let t = 0; t < NT; t++) { const a = sb + i * (NT + 1) + t, b = a + NT + 1; if (sd > 0) SI.push(a, a + 1, b, a + 1, b + 1, b); else SI.push(a, b, a + 1, a + 1, b, b + 1); } };
    for (let k = 0; k < n - 1; k++) {
      if (!ok[k]) continue;
      const b0 = P.length / 3;
      // v15.78f391 砂利道・雪道の終わりは、とがらせず、同じはばのまま先を丸めて草にとけこませる（矢じりの形にとがって終わって見えた：時又）
      if (!endCol && (tp[k] < 1 || tp[k + 1] < 1)) {
        const NS = 10, mx = (a, b, f) => a + (b - a) * f, rr = hw * 1.5;
        for (let i = 0; i <= NS; i++) { const f = i / NS, u = mx(cum[k], cum[k + 1], f), x = mx(pts[k][0], pts[k + 1][0], f), z = mx(pts[k][1], pts[k + 1][1], f), nx = mx(nrm[k][0], nrm[k + 1][0], f), nz = mx(nrm[k][1], nrm[k + 1][1], f); let d = 99; for (const e of E) d = Math.min(d, Math.abs(u - e));
          const w0 = d >= rr ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d / rr) * (1 - d / rr))), q = Math.min(1, d / 13), fc = lnF ? 1 - q : Math.pow(1 - q, 1.6) * 0.85, hh = mx(ex[k], ex[k + 1], f), lv = lvY[k] != null && lvY[k + 1] != null ? mx(lvY[k], lvY[k + 1], f) : null;
          for (const t0 of [-1, 0, 1]) { const wv = t0 * (d < 13 ? Math.sin(u * 1.7 + x * 0.9 + t0 * 2) * 0.09 * (1 - q) : 0), t = (t0 + wv) * w0 * (wf ? mx(wf[k], wf[k + 1], f) : 1), px = x + nx * hw * t, pz = z + nz * hw * t, gA = lvY[k] != null ? -1.07 + lvY[k] - gy + yOff : null, gB = lvY[k + 1] != null ? -1.07 + lvY[k + 1] - gy + yOff : null, gg = yAt(px, pz, yOff + (t0 === 0 ? 0.012 : 0));
            P.push(px, hh + (lv != null ? -1.07 + lv - gy + yOff : gA != null ? mx(gA, gg, f) : gB != null ? mx(gg, gB, f) : gg), pz); N.push(0, 1, 0); U.push(u, (t + 1) * (uvW ? uvW / 2 : hw)); CC.push(mx(cA.r, cB.r, fc), mx(cA.g, cB.g, fc), mx(cA.b, cB.b, fc)); }
          if (i) { const a = b0 + (i - 1) * 3; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } }
      } else {
      for (const j of [k, k + 1]) {
        const [x, z] = pts[j], [nx, nz] = nrm[j], u = cum[j];
        for (const t0 of [-1, 0, 1]) {
          const t = t0 * wk(j), px = x + nx * hw * t, pz = z + nz * hw * t; if (tpd) { const f = (endCol ? Math.pow(1 - tp[j], 0.8) : Math.pow(1 - tp[j], 2) * 0.8); const h = endCol ? Math.max(0, 1 - tp[j] / 0.45) : 0, mx = (c) => { const v = cA[c] + (cB[c] - cA[c]) * f; return v + (cG[c] - v) * h; }; CC.push(mx('r'), mx('g'), mx('b')); }
          P.push(px, ex[j] + (lvY[j] != null ? -1.07 + lvY[j] - gy + yOff : yAt(px, pz, yOff + (t === 0 ? 0.012 : 0))), pz);
          N.push(0, 1, 0); U.push(u, (t + 1) * (uvW ? uvW / 2 : hw));
        }
      }
      I.push(b0, b0 + 1, b0 + 3, b0 + 1, b0 + 4, b0 + 3, b0 + 1, b0 + 2, b0 + 4, b0 + 2, b0 + 5, b0 + 4); }
      if (sw > 0.05 && shCol && !(noSh && noSh(pts[k][0]) && noSh(pts[k + 1][0]))) {
        for (const sd of [-1, 1]) {
          if (fine[k]) { bank(k, sd); continue; }
          const sb = SP.length / 3;
          for (const j of [k, k + 1]) {
            const [x, z] = pts[j], [nx, nz] = nrm[j], u = cum[j], hw = w * 0.5 * wk(j);
            const xi = x + nx * hw * sd, zi = z + nz * hw * sd, wo = hw + sw + (lvY[j] != null ? Math.min(fall ? 6 : 3, Math.max(0, lvY[j] - GH(x + nx * (hw + sw) * sd, z + nz * (hw + sw) * sd)) * 1.1) : 0), xo = x + nx * wo * sd, zo = z + nz * wo * sd; // 平らにならした所は草の土手
            SP.push(xi, ex[j] + (lvY[j] != null ? -1.07 + lvY[j] - gy + yOff - 0.004 : yAt(xi, zi, yOff - 0.004)), zi, xo, yAt(xo, zo, -0.13), zo);
            if (anyF) SC.push(cS.r, cS.g, cS.b, cS.r, cS.g, cS.b);
            SN.push(nx * sd * 0.22, 0.97, nz * sd * 0.22, nx * sd * 0.22, 0.97, nz * sd * 0.22);
            SU.push(u, 0, u, Math.hypot(wo - hw, SP[SP.length - 5] - SP[SP.length - 2]));
          }
          if (sd > 0) SI.push(sb, sb + 1, sb + 2, sb + 1, sb + 3, sb + 2);
          else SI.push(sb, sb + 2, sb + 1, sb + 1, sb + 2, sb + 3);
        }
      }
    }
    const mk = (pos, nor, uv, idx, mt, cHex, vcol) => {
      if (!idx.length) return null;
      if (cv) for (let i = 0; i < pos.length; i += 3) { const q = cv(pos[i], pos[i + 2]); pos[i] = q[0]; pos[i + 2] = q[1]; }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
      geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
      geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
      geo.setIndex(idx);
      if (vcol && vcol.length) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(vcol), 3));
      const m = new T.Mesh(geo, mt); if (!(vcol && vcol.length)) m.userData.col = cHex; m.userData.noLift = true; m.receiveShadow = true; m.castShadow = false; g.add(m); return m;
    };
    if (uOff) for (let i = 0; i < U.length; i += 2) U[i] += uOff; /* v15.78f402 となりの区画と、わだちと砂利の絵を続ける（50mごとに四角い継ぎ目が見えた：白馬） */
    mk(P, N, U, I, matR || M.vc, col, CC);
    // v15.78f398 雪道の行きどまりは、よせた雪の山で終わる（道が雪原の中で、丸く切った板のように急に終わっていた：飯山）
    const piles = []; if (pile) for (const e of E) { let k = 0; while (k < n - 2 && cum[k + 1] < e - 0.01) k++; const at = ok[k] ? k : k + 1; if (!ok[at]) continue; const out = Math.abs(cum[at] - e) < 0.01 ? -1 : 1, i0 = out > 0 ? at + 1 : at, i1 = out > 0 ? at : at + 1, [ax, az] = pts[i0], q = Math.hypot(ax - pts[i1][0], az - pts[i1][1]) || 1, dx = (ax - pts[i1][0]) / q, dz = (az - pts[i1][1]) / q;
      const NA = 36, NR = 10, A = [], UU = [], II = [], sd = ax * 0.37 + az * 0.91, ns = (a) => 0.5 * Math.sin(a * 2 + sd) + 0.32 * Math.sin(a * 3 - sd * 2) + 0.22 * Math.sin(a * 5 + sd * 3), base = lvY[i0] != null ? lvY[i0] - 1.07 - gy : -1e9;
      const hP = (X, Z, r) => Math.pow(Math.max(0, Math.cos(r * 1.5708)), 1.7) * 0.6 * (1 + 0.45 * (0.5 * Math.sin(X * 2.3 + Z * 1.1 + sd) + 0.5 * Math.sin(X * 1.2 - Z * 2.7)));
      piles.push({ x: ax, z: az, h: (X, Z) => { const p = ((X - ax) * dx + (Z - az) * dz + 1.5) / 2.7, q2 = ((Z - az) * dx - (X - ax) * dz) / (hw + 0.75), r = Math.hypot(p, q2) / (1 + 0.16 * ns(Math.atan2(q2, p))); return r < 1 ? hP(X, Z, r) : 0; } }); /* 街灯の光を、雪の山の上にも落とすため */
      for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) { const a = i / NA * 6.2832, r = j / NR, R1 = r * (1 + 0.16 * ns(a)), lx = Math.cos(a) * 2.7 * R1 - 1.5, lz = Math.sin(a) * (hw + 0.75) * R1, X = ax + dx * lx - dz * lz, Z = az + dz * lx + dx * lz, h = hP(X, Z, r) /* 低く、でこぼこに。すそはなだらかに */, y = Math.max(yAt(X, Z, 0), r < 0.95 ? base : -1e9); A.push(X, y + h - (j === NR ? 0.16 : 0) + 0.02, Z); UU.push(X / 2, Z / 2); }
      for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; II.push(a, a + 1, b, a + 1, b + 1, b); }
      const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(new Float32Array(A), 3)); gg.setIndex(II); gg.computeVertexNormals(); const NN = Array.from(gg.attributes.normal.array); let up = 0; for (let i = 1; i < NN.length; i += 3) up += NN[i]; if (up < 0) { for (let i = 0; i < NN.length; i++) NN[i] = -NN[i]; for (let i = 0; i < II.length; i += 3) { const t = II[i + 1]; II[i + 1] = II[i + 2]; II[i + 2] = t; } }
      for (let i = 0; i < NN.length; i += 3) { const f = Math.max(0, Math.min(1, (Math.floor(i / 3 / (NA + 1)) / NR - 0.45) / 0.45)); NN[i] *= 1 - f; NN[i + 2] *= 1 - f; NN[i + 1] = Math.sqrt(Math.max(0.01, 1 - NN[i] * NN[i] - NN[i + 2] * NN[i + 2])); } /* すそは雪原と同じ向きの光に（夜、ふちが明るく浮いた） */ const m = mk(A, NN, UU, II, pile, '#ebeef3'); if (m) m.castShadow = true; }
    mk(SP, SN, SU, SI, matS || M.vc, shCol, SC);
    return { drawn, ok, tp, piles, up: lvY.map((y, k) => ex[k] + (y == null ? 0 : y - GH(pts[k][0], pts[k][1]))) };
  };

  // v15.78f92 電柱と電線を必ず対にして柱から柱へたるませて張る（区画の境や急斜面・川の中で電線だけが宙に浮いて見えていたのを解消）
  // v15.78f296 電線だけ別の材料に（水の映りこみでは細すぎて点々になるので、写す時に隠す）
  const wireMat = (m) => { if (!window.__SW_MIZU || !m || m.userData.isWire) return m; let w = m.userData.wireM; if (!w) { w = m.clone(); w.userData = { isWire: true }; w.onBeforeCompile = m.onBeforeCompile; w.customProgramCacheKey = m.customProgramCacheKey; Object.defineProperty(m.userData, 'wireM', { value: w, enumerable: false, configurable: true }); (window.__SW_WIREM = window.__SW_WIREM || new Set()).add(w); } return w; };
  // v15.78f369 電柱は、上が細い丸い柱に（角材に見えた）。ほかの検査が幅と高さを見るので、箱と同じ大きさの覚え書きを付ける
  const polG = new Map(), roundPole = (m, h) => { let ge = polG.get(h); if (!ge) { ge = new T.CylinderGeometry(0.095, 0.145, h, 9, 1); ge.parameters = { width: 0.24, height: h, depth: 0.24 }; polG.set(h, ge); } m.geometry = ge; return m; };
  const poleWires = (ctx) => {
    const { g, vb, poles, GH, gy = 0, poleCol = '#8a857a', armCol = '#4a4036', wireCol = '#2b2b2b', xfm = false, hPole = 7.9, alongZ = false } = ctx;
    if (!poles || !poles.length) return;
    const placed = [];
    for (let k = 0; k < poles.length; k++) {
      const [px, pz, noPole] = poles[k], yg = GH(px, pz) - gy;
      if (!noPole) {
        const p1 = vb(0.24, hPole + 0.9, 0.24, px, yg - 1.0, pz, poleCol, true); p1.userData.noLift = true; roundPole(p1, hPole + 0.9);
        const p2 = vb(alongZ ? 1.5 : 0.1, 0.1, alongZ ? 0.1 : 1.5, px, yg + hPole - 1.0, pz, armCol); p2.userData.noLift = true;
        if (xfm && k === 0) { const xf = vb(0.46, 0.66, 0.46, px + (alongZ ? 0 : 0.32), yg + hPole - 2.25, pz + (alongZ ? 0.32 : 0), '#7a7a76'); xf.userData.noLift = true; }
      }
      placed.push([px, yg, pz]);
    }
    const offs = [[-0.62, hPole - 0.95], [0.62, hPole - 0.95], [0, hPole - 1.85]];
    for (let k = 0; k < placed.length - 1; k++) {
      const [xA, yA, zA] = placed[k], [xB, yB, zB] = placed[k + 1], span = Math.hypot(xB - xA, zB - zA);
      if (span < 1.5 || span > 38 || Math.abs(yB - yA) > 5.0) continue;
      const yaw = Math.atan2(xB - xA, zB - zA);
      for (const [doff, yh] of offs) {
        const ox = alongZ ? doff : 0, oz = alongZ ? 0 : doff;
        const pA = [xA + ox, yA + yh, zA + oz], pB = [xB + ox, yB + yh, zB + oz];
        const sag = Math.min(0.28, 0.0055 * span), pM = [(pA[0] + pB[0]) * 0.5, (pA[1] + pB[1]) * 0.5 - sag, (pA[2] + pB[2]) * 0.5];
        for (const [u, v] of [[pA, pM], [pM, pB]]) {
          const dx = v[0] - u[0], dy = v[1] - u[1], dz = v[2] - u[2], L = Math.hypot(dx, dy, dz), hL = Math.hypot(dx, dz) || 1e-4;
          const w = vb(0.03, 0.03, L + 0.04, (u[0] + v[0]) * 0.5, (u[1] + v[1]) * 0.5 - 0.015, (u[2] + v[2]) * 0.5, wireCol);
          w.material = wireMat(w.material); w.rotation.set(-Math.atan2(dy, hL), yaw, 0, 'YXZ');
          w.userData.noLift = true;
        }
      }
    }
  };

  // v15.78f92 池・湖沼（土地11）：水面をくぼみの底に沈めて厚みを持たせ、岸にはなだらかな土手と葦・水辺の茂みを添える（平たい水色の板が草や川の上に浮いて見えていたのを解消）
  const slim = (m, k) => { m.scale.x *= k; m.scale.z *= k; m.userData.col = `#${new T.Color(m.userData.col).multiplyScalar(0.72).getHexString()}`; }; // よしは、草むらの株より細く立ち、色も少し暗い
  let eM = null; const pondWater = (ctx) => {
    const { g, vb, box, M, R, x0, cx, zA, dz, s, GH, gy = 0, onRoad, pick, grassHex, adjBrg } = ctx;
    if (adjBrg) return; // 鉄橋のすぐ隣でEL=0に戻る区画に高い池の板を置くと川の上に空中の棚が浮いて見えるため描かない
    // v15.78f327 池の形：区画いっぱいの四角い水の箱をやめ、曲がった岸と草の堤の池に。水面は、かいた地面の高い方にそろえ、低い側は堤で受ける。となりの区画の池と高さが同じなら、つなげる
    const OFF = -1.07 - gy, lvl = (c0, dj) => { const H = []; for (const xx of [2, 13, 25, 37, 48]) { const hd = ctx.hw(c0 + xx); for (const f of ctx.span(c0, dj)) if (hd == null || Math.abs((f - zA) * s - hd) > 19) H.push(ctx.GH0(c0 + xx, f)); } if (!H.length) return null; H.sort((a, b) => a - b); if (H[H.length - 1] - H[0] > 4.2) return null; return Math.min(H[Math.floor(H.length * 0.82)] + 0.05, H[0] + 1.3); };
    const lv0 = lvl(x0); if (lv0 == null) return;
    const sam = (dj) => { const v = lvl(x0, dj); return v != null && Math.abs(v - lv0) < 0.14; }, inL0 = !sam(-1), otL0 = !sam(1); let inL = inL0, otL = otL0; // 手前・奥の区画の池と、水面の高さが同じならつなげる
    const jn = [-1, 1].map((e) => { const c = x0 + e * RIDE_CH; if (!ctx.isPond(c)) return null; const v = lvl(c); return v != null && Math.abs(v - lv0) < 0.14 ? (v + lv0) / 2 : null; }), hw = (n) => { const v = Math.sin(n * 12.9898 + zA * 0.37) * 43758.5453; return v - Math.floor(v); };
    const wob = (u, k) => Math.sin(u * 0.13 + k * 2.1 + zA) * 0.9 + Math.sin(u * 0.31 + k * 4.7) * 0.5, TE = Math.min(13, dz * 0.45), N = 25, col = [];
    for (let k = 0; k <= N; k++) { let u = x0 + k * RIDE_CH / N; const eL = u - x0, eR = x0 + RIDE_CH - u; let q = 0; if (jn[0] == null && eL < TE + 1.6) q = Math.max(q, Math.min(1, (TE + 1.6 - eL) / TE)); if (jn[1] == null && eR < TE + 1.6) q = Math.max(q, Math.min(1, (TE + 1.6 - eR) / TE)); if ((jn[0] == null && eL < 1.6) || (jn[1] == null && eR < 1.6)) continue; const r = 1 - Math.sqrt(Math.max(0, 1 - q * q)), hd = ctx.hw(u), hc = hd != null && hd > -17 && hd < dz + 17 ? hd : null, hN = hc != null && hc < dz * 0.45; let a0 = inL ? 3.6 + wob(u, 1) : 0, b0 = dz - (otL ? 3.6 + wob(u, 2) : 0); if (hc != null) { if (hN) { a0 = Math.max(a0, hc + 19 + wob(u, 3) * 0.6); inL = true; } else { b0 = Math.min(b0, hc - 19 + wob(u, 3) * 0.6); otL = true; } if (b0 - a0 < 7) continue; } /* 高速道路の土手の手前で池を終える */ const h = (b0 - a0) / (inL && otL ? 2 : 1) * 0.94; col.push([u, a0 + (inL ? r * h : 0), b0 - (otL ? r * h : 0), jn[0] != null && k === 0 ? jn[0] : jn[1] != null && k === N ? jn[1] : lv0, k]); }
    { let bs = 0, bn = 0; for (let i = 0, a = 0; i < col.length; i++) { if (i && col[i][4] !== col[i - 1][4] + 1) a = i; if (i - a + 1 > bn) { bn = i - a + 1; bs = a; } } col.splice(bs + bn); col.splice(0, bs); if (col.length && col[0][4] > 0) jn[0] = null; if (col.length && col[col.length - 1][4] < N) jn[1] = null; } // とぎれたら、いちばん長い続きだけ
    if (col.length < 3) return;
    ctx.pondL.push((x, z, m) => { if (x < col[0][0] - m || x > col[col.length - 1][0] + m) return false; const d = (z - zA) * s, q = Math.max(0, Math.min(col.length - 2, Math.floor((x - col[0][0]) / (RIDE_CH / N)))), f = Math.max(0, Math.min(1, (x - col[q][0]) / (RIDE_CH / N))); return d > col[q][1] + (col[q + 1][1] - col[q][1]) * f - m && d < col[q][2] + (col[q + 1][2] - col[q][2]) * f + m; });
    ctx.carve((u, z) => { const d = (z - zA) * s, L = col[0], E = col[col.length - 1], w = Math.max(L[0], Math.min(E[0], u)), q = Math.max(0, Math.min(col.length - 2, Math.floor((w - L[0]) / (RIDE_CH / N)))), f = (w - col[q][0]) / (RIDE_CH / N), m = (k) => col[q][k] + (col[q + 1][k] - col[q][k]) * f, a = m(1), b = m(2), y = m(3); // v15.78f347 水の中は底へ、岸の外はゆるい坂で、もとの地面へ
      const ends = [jn[0] == null ? u - L[0] : 99, jn[1] == null ? E[0] - u : 99], o = Math.hypot(Math.max(0, a - d, d - b), Math.max(0, -ends[0], -ends[1])); if (o > 10) return 1e9; const e = Math.min(jn[0] == null ? u - x0 : 99, jn[1] == null ? x0 + RIDE_CH - u : 99), fe = Math.max(0, 5 - e) * 1.4;
      return o > 0 ? y + 0.12 + o * 0.5 + Math.max(0, o - 4) * 1.1 + fe : y - Math.min(2.6, 0.1 + 1.5 * Math.max(0, Math.min(ends[0], ends[1], inL ? d - a : 99, otL ? b - d : 99))) + fe; });
    const W3 = (u, d, y) => { const c = ctx.cvU(u, zA + s * d); return [c[0], y, c[1]]; }, mesh = (P, U, C, I, mt) => { const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); if (C) ge.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); ge.setIndex(I); ge.computeVertexNormals(); { const n = ge.attributes.normal; let m = 0; for (let q = 0; q < n.count; q++) m += n.getY(q); if (m < 0) { for (let q = 0; q < I.length; q += 3) { const v = I[q]; I[q] = I[q + 1]; I[q + 1] = v; } ge.setIndex(I); ge.computeVertexNormals(); } } const m = new T.Mesh(ge, mt); m.userData.noLift = true; m.receiveShadow = true; g.add(m); return m; };
    { const P = [], U = [], I = []; col.forEach(([u, a, b, y], k) => { for (const d of [a, b]) { P.push(...W3(u, d, y + OFF)); U.push(u, d); } if (k) { const q = k * 2; I.push(q - 2, q, q - 1, q - 1, q, q + 1); } }); mesh(P, U, null, I, M.pond || M.water); }
    const topY = (u, d, y) => Math.max(y + 0.24, GH(u, zA + s * d) + 0.05), snB = snowAmt(R, 0) > 0.55, gA = new T.Color(snB ? '#eef2f6' : grassHex(R, '#677447')), gM = new T.Color(snB ? '#c9d2da' : '#6a6450');
    const gF = new T.Color(), edge = []; // 岸の点を、つながっていない所だけ、ぐるっと1列に
    { const near = inL ? col.map(([u, a, , y]) => [u, a, y, -1]) : [], far = otL ? col.map(([u, , b, y]) => [u, b, y, 1]) : []; const cL = col[0], cR = col[col.length - 1], capL = jn[0] == null, capR = jn[1] == null, cap = (c, du) => { const n = Math.max(1, Math.round((c[2] - c[1]) / 2.5)), r = []; for (let k = 1; k < n; k++) r.push([c[0], c[1] + (c[2] - c[1]) * k / n, c[3], 0, du]); return r; };
      if (near.length) edge.push(near); if (far.length) edge.push(far); if (capL) edge.push([[cL[0], cL[1], cL[3], 0, -1], ...cap(cL, -1), [cL[0], cL[2], cL[3], 0, -1]]); if (capR) edge.push([[cR[0], cR[1], cR[3], 0, 1], ...cap(cR, 1), [cR[0], cR[2], cR[3], 0, 1]]); }
    { const P = [], U = [], C = [], I = []; for (const E of edge) { const n0 = P.length / 3; let al = x0; E.forEach((p, k) => { if (k) al += Math.hypot(p[0] - E[k - 1][0], p[1] - E[k - 1][1]); const [u, d, y] = p, a = E[Math.max(0, k - 1)], b = E[Math.min(E.length - 1, k + 1)]; let nu = -(b[1] - a[1]), nd = b[0] - a[0]; const L = Math.hypot(nu, nd) || 1; nu /= L; nd /= L; if (p[4] ? nu * p[4] < 0 : nd * p[3] < 0) { nu = -nu; nd = -nd; } const w = 0.7 + hw(k + d) * 0.5, mud = 0.5 + 0.3 * Math.sin(u * 0.41 + d) + 0.2 * Math.sin(u * 0.97), o1 = 0.35 + 0.55 * mud, o2 = o1 + w, t1 = topY(u + nu * o1, d + nd * o1, y), t2 = Math.max(y + 0.24, GH(u + nu * o2, zA + s * (d + nd * o2)) + 0.05), o3 = o2 + 0.5 + Math.max(0, t2 - GH(u + nu * (o2 + 1), zA + s * (d + nd * (o2 + 1)))) * 1.5, yF = GH(u + nu * o3, zA + s * (d + nd * o3)) - 0.12;
        [[-0.25, y - 0.35, 0], [0.02, y + 0.03, 0.15], [o1, t1, 1 - 0.75 * mud], [o2, t2, 1], [o3, yF, 0.9]].forEach(([o, yy, m], q) => { P.push(...W3(u + nu * o, d + nd * o, yy + OFF)); U.push(al, o * 1.2 + zA); const v = 0.92 + hw(k * 5 + q + u) * 0.14, G2 = snB ? gA : gF.set(ctx.bank(u, Math.abs(zA + s * d - ctx.zc))).lerp(gA, q === 4 ? 0 : 0.35); C.push((gM.r + (G2.r - gM.r) * m) * v, (gM.g + (G2.g - gM.g) * m) * v, (gM.b + (G2.b - gM.b) * m) * v); });
        if (k) for (let q = 0; q < 4; q++) { const a2 = n0 + (k - 1) * 5 + q, b2 = a2 + 5; I.push(a2, b2, a2 + 1, a2 + 1, b2, b2 + 1); } }); }
      // v15.78f345 岸ぎわの水：岸の草の暗い映りと、浅い底の泥。岸から沖へ、うすくなって消える（芝が水を直線で切り、よしの根もとが浮いて見えた）
      if (!snB && !LIGHT() && edge.length) { const EM = eM || (eM = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: 2 })), P2 = [], C2 = [], I2 = [], cE = new T.Color('#3a452a'), cM = new T.Color('#4a4634'); for (const E of edge) { const n0 = P2.length / 3; E.forEach((p, k) => { const [u, d, y] = p, a = E[Math.max(0, k - 1)], b = E[Math.min(E.length - 1, k + 1)]; let nu = -(b[1] - a[1]), nd = b[0] - a[0]; const L = Math.hypot(nu, nd) || 1; nu /= L; nd /= L; if (p[4] ? nu * p[4] < 0 : nd * p[3] < 0) { nu = -nu; nd = -nd; } if (!p[4] && ((k === 0 && jn[0] != null) || (k === E.length - 1 && jn[1] != null))) { nu = 0; nd = Math.sign(nd) || 1; } /* となりの区画の池と、すき間なくつなぐ */ const cn = !p[4] && ((k < 2 && jn[0] == null) || (k > E.length - 3 && jn[1] == null)) ? 0.3 : 1, wd = (p[3] > 0 ? 3.4 : 2.4) + Math.sin(u * 0.33 + d) * 0.6 + Math.sin(u * 0.81) * 0.5;
        [[0.05, 0.8 * cn, cM], [-0.5, 0.56 * cn, cE], [-wd * 0.55, 0.26 * cn, cE], [-wd, 0, cE]].forEach(([o, al, c]) => { P2.push(...W3(u + nu * o, d + nd * o, y + OFF + 0.025)); C2.push(c.r, c.g, c.b, al); }); if (k) for (let q = 0; q < 3; q++) { const a2 = n0 + (k - 1) * 4 + q, b2 = a2 + 4; I2.push(a2, b2, a2 + 1, a2 + 1, b2, b2 + 1); } }); }
        for (let q = 0; q < I2.length; q += 3) { const [a, b, c] = [I2[q] * 3, I2[q + 1] * 3, I2[q + 2] * 3]; if ((P2[b + 2] - P2[a + 2]) * (P2[c] - P2[a]) - (P2[b] - P2[a]) * (P2[c + 2] - P2[a + 2]) < 0) { const v = I2[q]; I2[q] = I2[q + 1]; I2[q + 1] = v; } } // どの三角も上向きに（裏向きは真っ黒になる）
        const ge = new T.BufferGeometry(), Nn = new Float32Array(P2.length); for (let q = 1; q < Nn.length; q += 3) Nn[q] = 1; ge.setAttribute('position', new T.BufferAttribute(new Float32Array(P2), 3)); ge.setAttribute('normal', new T.BufferAttribute(Nn, 3)); ge.setAttribute('color', new T.BufferAttribute(new Float32Array(C2), 4)); ge.setIndex(I2); const m = new T.Mesh(ge, EM); m.userData.noLift = true; m.userData.keep = true; m.renderOrder = 1; g.add(m); }
      if (I.length) { // 面ごとに上を向くように
        for (let q = 0; q < I.length; q += 3) { const [a, b, c] = [I[q] * 3, I[q + 1] * 3, I[q + 2] * 3], ny = (P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]); if (ny < 0) { const v = I[q]; I[q] = I[q + 1]; I[q + 1] = v; } }
        mesh(P, U, C, I, snB ? M.snow || M.terr : M.terr || M.vc); } }
    const atE = (u) => { let b = col[0]; for (const c of col) if (Math.abs(c[0] - u) < Math.abs(b[0] - u)) b = c; return b; };
        const mkBank = (zEdge, dirS) => {
      if (onRoad(zEdge, 3.2)) return;
      const sn = snowAmt(R, 0), S = season();
      if (sn < 0.55) {
        const rCols = S === 'summer' ? ['#58763a', '#658042', '#4e6c34'] : S === 'spring' ? ['#6b8c45', '#78984f'] : ['#8b8352', '#7e784a', '#968c5a'];
        for (let k = 0; k < 7; k++) {
          const rx = x0 + 2 + ((k + 0.15 + rnd() * 0.7) / 7) * (RIDE_CH - 4), e = atE(rx), dE = dirS === s ? e[1] - 0.1 - rnd() * 1.1 : e[2] + 0.1 + rnd() * 1.1, rz = zA + s * dE, up = Math.max(0, e[3] + 0.15 - GH(rx, rz)); // 岸の堤の上に
          if (onRoad(rz, 2.5)) continue;
          const n0 = g.children.length;
          tree(g, vb, rx, rz, R, pick, 'bush', 0.28);
          for (let q = n0; q < g.children.length; q++) {
            const o = g.children[q]; o.userData.col = pick(rCols); o.scale.multiplyScalar(0.62 + rnd() * 0.25); o.position.y += up; o.userData.pond = 1;
          }
        }
      }
    };
    // v15.78f344 よしの帯：岸にそって、とぎれとぎれの長い群れ。岸の草から浅い水の中まで（岸の線が、切り紙のようになめらかだった）
    if (snowAmt(R, 0) < 0.45) for (const nr of [1, 0]) { if (!(nr ? inL : otL)) continue; const nK = LIGHT() ? 30 : 160; for (let k = 0; k < nK; k++) { const u = x0 + (k + hw(k + 311 + nr * 97)) / nK * RIDE_CH, th = 0.5 + 0.34 * Math.sin(u * 0.052 + zA * 0.7 + nr * 2) + 0.24 * Math.sin(u * 0.137 + nr * 5 + zA) - 0.38; if (th < 0 || u < col[0][0] || u > col[col.length - 1][0]) continue;
      const i = Math.min(col.length - 2, Math.max(0, col.findIndex((c) => c[0] > u) - 1)), A = col[i], B = col[i + 1], f = (u - A[0]) / (B[0] - A[0]), ed = nr ? A[1] + (B[1] - A[1]) * f : A[2] + (B[2] - A[2]) * f, y = A[3] + (B[3] - A[3]) * f, w = Math.min(1, th * 2.6), o = -0.7 + hw(k + 533 + nr) * (0.9 + w * 1.5), d = ed + (nr ? o : -o), z = zA + s * d; if (onRoad(z, 2.5)) continue;
      const n0 = g.children.length, D0 = Math.abs(z - ctx.zc); weed(g, u, z, R, hw(k + 719 + nr * 13), true, false, Math.max(o > 0 ? 0.58 : 0.3, (D0 < 20 ? 0.5 : D0 < 40 ? 0.68 : 0.85) * (0.62 + 0.38 * w) * (0.85 + hw(k + 877) * 0.4) + (o > 0 ? 0.14 : 0))); for (const m of g.children.slice(n0)) { m.position.y += (o > 0 ? y - 0.42 : Math.max(GH(u, z), y + 0.1)) - GH(u, z); m.userData.pond = 1; slim(m, 0.4 + hw(k + 991) * 0.2); } } }
    if (inL) mkBank(zA + s * 2.2, s);
    if (otL) mkBank(zA + s * (dz - 2.2), -s);
  };

  const m_noCast = (m) => { m.castShadow = false; m.receiveShadow = true; };
  // v15.78f108 雨と雪の降るさま（カメラのまわり30m四方に細い板。動く向きに斜めに流れる）
  const precip = () => {
    const N = 2100, P = new Float32Array(N * 3), pos = new Float32Array(N * 12), idx = [];
    for (let i = 0; i < N; i++) { P[i * 3] = (Math.random() - 0.5) * 30; P[i * 3 + 1] = Math.random() * 16 - 4; P[i * 3 + 2] = (Math.random() - 0.5) * 30; const b = i * 4; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    const uv = new Float32Array(N * 8); for (let i = 0; i < N; i++) uv.set([0, 1, 1, 1, 0, 0, 1, 0], i * 8);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; { const x = cv.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); } // v15.78f109 つぶはふちのぼけた丸（雪が角ばった紙切れに見えた）
    const mat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), color: '#c3ccd6', transparent: true, opacity: 0.35, depthWrite: false, side: 2, fog: true });
    const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = 5;
    let kind = null, lx = null, lz = 0, ly = 0, vx = 0, vz = 0, init = false;
    return { m, kind: () => kind,
      set(k) { if (k === kind) return; kind = k; m.visible = !!k; init = false; if (k) { mat.color.set(k === 'snow' ? '#eef1f5' : '#c2ccd4'); mat.opacity = k === 'snow' ? 1 : 0.78; geo.setDrawRange(0, (k === 'snow' ? 1500 : N) * 6); /* 雪の粒の数は前のまま */ } },
      update(dt, cam, yaw, ax) { if (!kind || !dt) return; const c = cam.position;
        if (lx != null) { const kx = (c.x - lx) / dt, kz = (c.z - lz) / dt; if (Math.abs(kx) < 80 && Math.abs(kz) < 80) { vx += (kx - vx) * Math.min(1, dt * 4); vz += (kz - vz) * Math.min(1, dt * 4); } }
        lx = c.x; lz = c.z; ly = c.y;
        if (!init) { for (let i = 0; i < N; i++) { P[i * 3] += c.x; P[i * 3 + 1] += c.y; P[i * 3 + 2] += c.z; } init = true; }
        const snow = kind === 'snow', fall = snow ? 1.3 : 8.5, len = snow ? 0.2 : 0.62, w0 = snow ? 0.1 : 0.022, t0 = performance.now() / 1000;
        const fx = Math.cos(yaw), fz = -Math.sin(yaw); // カメラの右向き（板は右向きに幅を持つ）
        for (let i = 0; i < N; i++) { const j = i * 3; P[j + 1] -= fall * dt; if (snow) { P[j] += Math.sin(t0 * 0.9 + i) * 0.4 * dt; P[j + 2] += Math.cos(t0 * 0.7 + i * 1.3) * 0.4 * dt; }
          if (P[j + 1] < c.y - 4) P[j + 1] += 16; if (P[j + 1] > c.y + 12) P[j + 1] -= 16;
          if (P[j] - c.x > 15) P[j] -= 30; else if (P[j] - c.x < -15) P[j] += 30; if (P[j + 2] - c.z > 15) P[j + 2] -= 30; else if (P[j + 2] - c.z < -15) P[j + 2] += 30;
          if (ax && Math.abs((P[j] - ax[2]) * ax[0] + (P[j + 2] - ax[3]) * ax[1]) < 2.3) { const q = i * 12; for (let e = 0; e < 12; e++) pos[q + e] = 0; pos[q + 1] = pos[q + 4] = pos[q + 7] = pos[q + 10] = -999; continue; } // 自分の車両の中には降らせない
          const x = P[j], y = P[j + 1], z = P[j + 2], bx = x - vx * 0.05 * (snow ? 0.5 : 1), bz = z - vz * 0.05 * (snow ? 0.5 : 1), by = y - len, q = i * 12; // 動いていると後ろへ流れる
          let w = w0; if (!snow) { const dd = Math.hypot(x - c.x, y - c.y, z - c.z); w = dd < 3.2 ? 0 : 0.0016 + dd * 0.00078; } // v15.78f153 雨の線の太さは、どの距離でも画面で1〜2画素（近い線が太い白い棒に見えた）。目の前の粒は描かない
          pos[q] = x - fx * w; pos[q + 1] = y; pos[q + 2] = z - fz * w; pos[q + 3] = x + fx * w; pos[q + 4] = y; pos[q + 5] = z + fz * w;
          pos[q + 6] = bx - fx * w; pos[q + 7] = by; pos[q + 8] = bz - fz * w; pos[q + 9] = bx + fx * w; pos[q + 10] = by; pos[q + 11] = bz + fz * w; }
        geo.attributes.position.needsUpdate = true; } };
  };
  return { miki, roundPole, TREE_PAINT, ridgeTex, cardAt, boatGeo, rockGeo, weed, slim, tree, cutSlope, carParts, carSnow, roadRibbon, poleWires, pondWater, precip };
};
