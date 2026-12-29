// v15.78f298 車窓：遠くの田の中の農家（母屋・納屋・土蔵・庭木）。本州・四国・九州
//   手本：国土地理院の1974〜78年の空中写真（田の中に、母屋と1〜3棟の付属の建物と木立が1軒ずつ固まる）と、
//   2010年10月の松江の田の写真（Wikimedia Commons「BATADEN 2101F Kitamatsue Line Tsuijimatsu」。大きな瓦屋根、丸く刈った庭木）。間取り・色・寸法は作ったもの
window.__SW_TOOI = (K) => {
  const { T, mesher, G } = K, hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };
  const mix = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
  // 面：n の向きが表になるように、点のならびを直して置く
  const face = (Q, p, n, c) => { const [a, b, d, e] = p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (x[0] * n[0] + x[1] * n[1] + x[2] * n[2] >= 0) Q.quad(a, b, d, e, c); else Q.quad(b, a, e, d, c); };
  const zf = (Q, x, y, z, w, h, c, s) => face(Q, [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], [0, 0, s], c);
  const xf = (Q, x, y, z, w, h, c, s) => face(Q, [[x, y, z - w / 2], [x, y, z + w / 2], [x, y + h, z + w / 2], [x, y + h, z - w / 2]], [s, 0, 0], c);
  const wood = ['#6b5644', '#7a6450', '#5d4c3e', '#806c58'], shiro = ['#bdb7a8', '#b2ab99', '#c6c1b3', '#a89b80'];
  // 石垣の土台：斜面では下が見えるので、石の段と色のむらを付ける（v15.78f302。灰色の1枚の箱で、家が台ごと浮いて見えた）
  const ishi = (Q, W, D, y0, y1, v) => { const C = ['#77705f', '#6a6455', '#827a68', '#5f5a4e', '#746a55'], R = 3, h = (y1 - y0) / R; for (const [L, o, ax] of [[W, D / 2, 0], [D, W / 2, 1]]) for (const s of [1, -1]) { const n = Math.max(2, Math.round(L / 2)); for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) { const e = (R - j) * 0.09, e2 = (R - 1 - j) * 0.09, a = -L / 2 + L * i / n, b = a + L / n, ya = y0 + h * j, yb = ya + h, c = mix(C[Math.floor(hs(i * 3.1 + v + ax * 7, j + s * 2 + 4) * 5)], '#4e5a34', (R - j) * 0.13 * hs(i + v, j + 40)); if (ax) face(Q, [[s * (o + e), ya, a], [s * (o + e), ya, b], [s * (o + e2), yb, b], [s * (o + e2), yb, a]], [s, 0, 0], c); else face(Q, [[a, ya, s * (o + e)], [b, ya, s * (o + e)], [b, yb, s * (o + e2)], [a, yb, s * (o + e2)]], [0, 0, s], c); } } face(Q, [[-W / 2, y1, D / 2], [W / 2, y1, D / 2], [W / 2, y1, -D / 2], [-W / 2, y1, -D / 2]], [0, 1, 0], '#7d7560'); };
  // 屋根の斜めの面：横に帯で少しずつ色をかえる（1枚の色紙に見えないように）
  const slope = (Q, a, b, c, d, n, col, v) => { const N = Math.max(2, Math.min(6, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2.4))), L = (p, q, t) => p.map((e, i) => e + (q[i] - e) * t); for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N; face(Q, [L(a, b, t0), L(a, b, t1), L(d, c, t1), L(d, c, t0)], n, mix(mix(col, '#d8d4c8', hs(i + v, 3) * 0.07), '#2c2622', hs(i * 1.7 + v, 7) * 0.08)); } };
  // 大屋根：g＝ 0 切妻 ／ 1 寄棟 ／ 2 入母屋
  const roof = (Q, W, D, y, r, g, col, wall, v, ov = 0.75) => { const X = W / 2 + ov, Z = D / 2 + ov, dk = mix(col, '#1e1b19', 0.45), yE = y - 0.2, yR = y + r, rx = g === 1 ? X - Z * 0.92 : g === 2 ? X - Z * 0.55 : X, ym = g === 2 ? yE + (yR - yE) * 0.55 : yR, zm = g === 2 ? Z * 0.45 : 0;
    for (const s of [1, -1]) {
      if (g === 2) { slope(Q, [-X, yE, s * Z], [X, yE, s * Z], [rx, ym, s * zm], [-rx, ym, s * zm], [0, 1, s], col, v); slope(Q, [-rx - 0.25, ym, s * zm], [rx + 0.25, ym, s * zm], [rx + 0.25, yR, 0], [-rx - 0.25, yR, 0], [0, 1, s], col, v + 9); }
      else slope(Q, [-X, yE, s * Z], [X, yE, s * Z], [rx, yR, 0], [-rx, yR, 0], [0, 1, s], col, v);
      if (g === 1) face(Q, [[s * X, yE, Z], [s * X, yE, -Z], [s * rx, yR, 0], [s * rx, yR, 0.01]], [s, 1, 0], mix(col, '#d8d4c8', 0.06));
      else if (g === 2) { face(Q, [[s * X, yE, Z], [s * X, yE, -Z], [s * rx, ym, -zm], [s * rx, ym, zm]], [s, 1, 0], mix(col, '#d8d4c8', 0.06)); face(Q, [[s * rx, ym, zm], [s * rx, ym, -zm], [s * rx, yR - 0.05, 0], [s * rx, yR - 0.05, 0.01]], [s, 0, 0], shiro[v % 4]); }
      else face(Q, [[s * W / 2, y - 0.3, D / 2], [s * W / 2, y - 0.3, -D / 2], [s * W / 2, yR - 0.35, 0], [s * W / 2, yR - 0.35, 0.01]], [s, 0, 0], wall);
      zf(Q, 0, yE - 0.16, s * Z, 2 * X, 0.16, dk, s); if (g) xf(Q, s * X, yE - 0.16, 0, 2 * Z, 0.16, dk, s); } // のきの小口
    face(Q, [[-X, yE - 0.16, Z], [X, yE - 0.16, Z], [X, yE - 0.16, -Z], [-X, yE - 0.16, -Z]], [0, -1, 0], dk);
    Q.bx(0, yR - 0.12, 0, 2 * rx + 0.3, 0.34, 0.42, mix(col, '#c9c5ba', 0.22)); }; // 棟
  // 下屋：y の高さから外へ o だけ出る、のきの低い屋根。sd＝[前, 後, 右, 左]
  const geya = (Q, W, D, y, o, sd, col, v) => { const f = 0.62, dk = mix(col, '#1e1b19', 0.45), e = [[0, 1], [0, -1], [1, 0], [-1, 0]]; e.forEach(([ex, ez], i) => { if (!sd[i]) return; if (ez) { const xr = W / 2 + (sd[2] ? o : 0.3), xl = -W / 2 - (sd[3] ? o : 0.3), z0 = ez * D / 2, z1 = ez * (D / 2 + o); slope(Q, [xl, y - f, z1], [xr, y - f, z1], [W / 2 + (sd[2] ? 0 : 0.3), y, z0], [-W / 2 - (sd[3] ? 0 : 0.3), y, z0], [0, 1, ez], col, v + i); zf(Q, (xl + xr) / 2, y - f - 0.14, z1, xr - xl, 0.14, dk, ez); }
      else { const zp = D / 2 + (sd[0] ? o : 0.3), zq = -D / 2 - (sd[1] ? o : 0.3), x0 = ex * W / 2, x1 = ex * (W / 2 + o); slope(Q, [x1, y - f, zq], [x1, y - f, zp], [x0, y, D / 2 + (sd[0] ? 0 : 0.3)], [x0, y, -D / 2 - (sd[1] ? 0 : 0.3)], [ex, 1, 0], col, v + i); xf(Q, x1, y - f - 0.14, (zp + zq) / 2, zp - zq, 0.14, dk, ex); } }); };
  // 壁4面：下は板、上はしっくい
  const walls = (Q, W, D, y0, y1, c, ym, c2) => { for (const s of [1, -1]) { zf(Q, 0, y0, s * D / 2, W, (ym || y1) - y0, c, s); xf(Q, s * W / 2, y0, 0, D, (ym || y1) - y0, c, s); if (ym) { zf(Q, 0, ym, s * D / 2, W, y1 - ym, c2, s); xf(Q, s * W / 2, ym, 0, D, y1 - ym, c2, s); } } };
  const glass = (Q, x, y, z, w, h, s, n = 2, fr = '#8b7a66') => { zf(Q, x, y - 0.06, z + s * 0.04, w + 0.14, h + 0.12, fr, s); zf(Q, x, y, z + s * 0.08, w, h, '#39434a', s); for (let i = 1; i < n; i++) zf(Q, x - w / 2 + w * i / n, y, z + s * 0.11, 0.09, h, fr, s); };
  const xglass = (Q, x, y, z, w, h, s) => { xf(Q, x + s * 0.04, y - 0.06, z, w + 0.14, h + 0.12, '#8b7a66', s); xf(Q, x + s * 0.08, y, z, w, h, '#39434a', s); };
  // 丸く刈った庭木：下ほど暗く
  const blob = (Q, x, z, r, h, c, v) => { const N = 9, M = 4, p = (i, j) => { const a = -i / N * 6.2832, b = j / M * 1.5708, k = 1 + (hs(i % N + v, j) - 0.5) * 0.24, q = Math.cos(b * 0.98) * r * k * (j ? 1 : 0.86); return [x + Math.cos(a) * q, -0.1 + Math.sin(b) * h * k, z + Math.sin(a) * q]; }; for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = p(i, j), b = p(i + 1, j), d = p(i + 1, j + 1), e = p(i, j + 1); face(Q, [a, b, d, e], [(a[0] + b[0]) / 2 - x, h * 0.4 * (j + 0.2), (a[2] + b[2]) / 2 - z], mix(mix('#1f2c19', c, 0.35 + j * 0.2), '#c9d49a', hs(i + v * 3, j + 9) * 0.14)); } };
  const KINDS = {
    omo: (v, rc) => { const Q = mesher(), g = [2, 0, 1, 2, 0, 1][v % 6], two = v % 6 === 1 || v % 6 === 3 || v % 6 === 5, W = 11.5 + hs(v, 1) * 3, D = 6.6 + hs(v, 2) * 0.9, H = two ? 5.3 : 3.7, wd = wood[v % 4], sw = shiro[(v * 3 + 1) % 4], o = 1.7, sd = [1, v % 3 === 0, v % 2, v % 4 < 2];
      ishi(Q, W + 2 * o - 0.5, D + 2 * o - 0.5, -1.9, 0.22, v); walls(Q, W, D, 0.2, H, wd, 2.5, sw); roof(Q, W, D, H, two ? 2.2 : 2.7, g, rc, sw, v); geya(Q, W, D, two ? 2.95 : 2.8, o, sd, rc, v + 20);
      const n = 4; for (let i = 0; i < n; i++) { const x = -W / 2 + W * (i + 0.5) / n, w = W / n - 0.55; if (i === (v % 2 ? 0 : 3)) { zf(Q, x, 0.2, D / 2 + 0.05, w, 2.0, '#4a3f35', 1); continue; } glass(Q, x, 0.55, D / 2, w, 1.62, 1, 3); } // 表のガラス戸と土間の入り口
      for (let i = 0; i < 3; i++) glass(Q, -W * 0.32 + W * 0.32 * i, 1.1, -D / 2, 1.3, 0.8, -1);
      if (two) for (const s of [1, -1]) for (let i = 0; i < 3; i++) glass(Q, -W * 0.31 + W * 0.31 * i, 3.55, s * D / 2, s > 0 ? 2.5 : 1.4, 1.1, s, 2); else for (let i = 0; i < 2; i++) zf(Q, -W * 0.2 + W * 0.4 * i, 2.98, D / 2 + 0.05, 1.7, 0.42, '#4b443c', 1); // 虫籠のような低い窓
      for (const s of [1, -1]) { if (!(s > 0 ? sd[2] : sd[3])) xglass(Q, s * W / 2, 1.0, -0.6, 1.7, 1.0, s); if (two) xglass(Q, s * W / 2, 3.6, 0.4, 1.3, 0.95, s); }
      return Q.done(); },
    naya: (v, rc) => { const Q = mesher(), W = 7 + hs(v, 11) * 2.5, D = 4.8, H = 3.1 + (v % 2) * 1.2, wd = ['#77634f', '#8a7c68', '#665443', '#9a8e78'][v % 4]; Q.bx(0, -1.7, 0, W + 0.1, 1.85, D + 0.1, '#726b5b'); walls(Q, W, D, 0.1, H, wd, v % 2 ? 2.4 : 0, shiro[v % 4]); roof(Q, W, D, H, 1.55, 0, rc, wd, v, 0.5);
      for (const s of [1, -1]) { zf(Q, -W * 0.2, 0.1, s * D / 2 + s * 0.05, W * 0.42, 2.1, '#2e2925', s); zf(Q, W * 0.26, 0.1, s * D / 2 + s * 0.05, W * 0.2, 1.9, mix(wd, '#2e2925', 0.4), s); if (v % 2) zf(Q, W * 0.05, 2.9, s * D / 2 + s * 0.05, 1.4, 0.8, '#3a332d', s); } return Q.done(); },
    kura: (v, rc) => { const Q = mesher(), W = 5.4 + hs(v, 13) * 1.2, D = 4.4, H = 4.7, sw = ['#c4c0b4', '#b8b2a3', '#cbc8be'][v % 3]; Q.bx(0, -1.7, 0, W + 0.2, 2.0, D + 0.2, '#87827a'); walls(Q, W, D, 0.3, H, v % 2 ? '#4a463f' : '#77634f', 2.0, sw); roof(Q, W, D, H, 1.5, 0, rc, sw, v, 0.55); zf(Q, 0, 0.3, D / 2 + 0.05, 1.5, 2.1, '#5b4a3c', 1); for (const s of [1, -1]) { xf(Q, s * (W / 2 + 0.05), 3.1, 0, 0.8, 0.8, '#3f3b36', s); zf(Q, 0, 3.2, s * D / 2 + s * 0.05, 0.8, 0.7, '#3f3b36', s); } return Q.done(); },
    // v15.78f299 遠くの町の家（152〜230m先）：小さな2階家・平屋。面の数を少なく（1軒100面ほど）。c＝屋根の色|壁の色
    machi: (v, c) => { const Q = mesher(), [rc, wc] = c.split('|'), two = v < 5, W = MW[v], D = MD[v], H = two ? 5.4 : 3.0, g = v % 3 === 1 ? 1 : 0, ov = 0.55, X = W / 2 + ov, Z = D / 2 + ov, r0 = Z * 0.46, yE = H - 0.15, yR = H + r0, rx = g ? X - Z * 0.8 : X, dk = mix(rc, '#1e1b19', 0.45), lo = v % 4 === 0 ? mix(wc, '#5d4c3e', 0.6) : wc, fr = mix(wc, '#e8e4d8', 0.35);
      for (const s of [1, -1]) { zf(Q, 0, -1.5, s * D / 2, W, 1.6, '#6f6858', s); xf(Q, s * W / 2, -1.5, 0, D, 1.6, '#6f6858', s); zf(Q, 0, 0.1, s * D / 2, W, 2.5, lo, s); xf(Q, s * W / 2, 0.1, 0, D, 2.5, lo, s); zf(Q, 0, 2.6, s * D / 2, W, H - 2.6, wc, s); xf(Q, s * W / 2, 2.6, 0, D, H - 2.6, wc, s);
        for (let k = 0; k < 2; k++) face(Q, [[-X + X * k, yE, s * Z], [X * k, yE, s * Z], [k ? rx : 0, yR, 0], [k ? 0 : -rx, yR, 0]], [0, 1, s], mix(rc, '#d8d4c8', hs(v + k, s + 2) * 0.09));
        if (g) face(Q, [[s * X, yE, Z], [s * X, yE, -Z], [s * rx, yR, 0], [s * rx, yR, 0.01]], [s, 1, 0], mix(rc, '#d8d4c8', 0.07)); else face(Q, [[s * W / 2, H - 0.2, D / 2], [s * W / 2, H - 0.2, -D / 2], [s * W / 2, yR - 0.3, 0], [s * W / 2, yR - 0.3, 0.01]], [s, 0, 0], wc);
        zf(Q, 0, yE - 0.18, s * Z, 2 * X, 0.18, dk, s); xf(Q, s * X, yE - 0.18, 0, g ? 2 * Z : 0.3, 0.18, dk, s);
        const w2 = (x, y, w, h) => { zf(Q, x, y - 0.07, s * (D / 2 + 0.05), w + 0.2, h + 0.14, fr, s); zf(Q, x, y, s * (D / 2 + 0.1), w, h, '#3b454c', s); };
        w2(-W * 0.2, 0.45, s > 0 ? 2.5 : 1.3, s > 0 ? 1.7 : 0.9); w2(W * 0.27, s > 0 ? 0.1 : 1.0, s > 0 ? 1.2 : 0.9, s > 0 ? 2.0 : 0.8); if (two) { w2(-W * 0.22, 3.4, s > 0 ? 2.3 : 1.4, 1.15); w2(W * 0.24, 3.4, 1.5, 1.1); }
        xf(Q, s * (W / 2 + 0.05), 1.0, D * 0.12, 1.5, 0.95, '#3b454c', s); if (two) xf(Q, s * (W / 2 + 0.05), 3.5, -D * 0.14, 1.3, 0.95, '#3b454c', s); }
      if (two) for (const s of v % 2 ? [1] : [1, -1]) { slope(Q, [-W / 2 - 0.3, 2.55, s * (D / 2 + 1.1)], [W / 2 + 0.3, 2.55, s * (D / 2 + 1.1)], [W / 2 + 0.3, 2.95, s * D / 2], [-W / 2 - 0.3, 2.95, s * D / 2], [0, 1, s], rc, v); zf(Q, 0, 2.42, s * (D / 2 + 1.1), W + 0.6, 0.13, dk, s); } // ひさし
      return Q.done(); },
    // v15.78f304 もっと遠い町の家（230〜330m先）：窓と屋根だけ、面は半分以下（窓のない箱が並んで見えた）
    machiF: (v, c) => { const Q = mesher(), [rc, wc] = c.split('|'), two = v < 5, W = MW[v], D = MD[v], H = two ? 5.4 : 3.0, g = v % 3 === 1 ? 1 : 0, X = W / 2 + 0.55, Z = D / 2 + 0.55, yE = H - 0.15, yR = H + Z * 0.46, rx = g ? X - Z * 0.8 : X, dk = mix(rc, '#1e1b19', 0.4), gl = '#3b454c';
      for (const s of [1, -1]) { zf(Q, 0, -1.5, s * D / 2, W, H + 1.5, wc, s); xf(Q, s * W / 2, -1.5, 0, D, H + 1.5, wc, s); face(Q, [[-X, yE, s * Z], [X, yE, s * Z], [rx, yR, 0], [-rx, yR, 0]], [0, 1, s], rc); zf(Q, 0, yE - 0.2, s * Z, 2 * X, 0.2, dk, s);
        if (g) face(Q, [[s * X, yE, Z], [s * X, yE, -Z], [s * rx, yR, 0], [s * rx, yR, 0.01]], [s, 1, 0], mix(rc, '#d8d4c8', 0.07)); else face(Q, [[s * W / 2, H - 0.2, D / 2], [s * W / 2, H - 0.2, -D / 2], [s * W / 2, yR - 0.3, 0], [s * W / 2, yR - 0.3, 0.01]], [s, 0, 0], wc);
        const z = s * (D / 2 + 0.12); zf(Q, -W * 0.2, 0.45, z, s > 0 ? 2.6 : 1.5, s > 0 ? 1.7 : 1.0, gl, s); zf(Q, W * 0.27, s > 0 ? 0.1 : 1.0, z, 1.2, s > 0 ? 2.0 : 0.9, gl, s); if (two) { zf(Q, -W * 0.22, 3.4, z, s > 0 ? 2.4 : 1.5, 1.15, gl, s); zf(Q, W * 0.24, 3.4, z, 1.5, 1.1, gl, s); }
        xf(Q, s * (W / 2 + 0.12), two ? 3.5 : 1.0, D * 0.1, 1.5, 0.95, gl, s); }
      if (two) face(Q, [[-W / 2 - 0.3, 2.5, D / 2 + 1.1], [W / 2 + 0.3, 2.5, D / 2 + 1.1], [W / 2 + 0.3, 2.95, D / 2], [-W / 2 - 0.3, 2.95, D / 2]], [0, 1, 1], rc); return Q.done(); },
    niwa: (v, c) => { const Q = mesher(), n = 5 + v % 3; for (let i = 0; i < n; i++) { const x = -9 + 18 * (i + hs(v, i) * 0.8) / n, r = 0.8 + hs(v + 3, i) * 1.0; blob(Q, x, (hs(v + 5, i) - 0.5) * 2.4, r, 1.1 + hs(v + 7, i) * 1.9, c, i + v * 11); } return Q.done(); } };
  const dull = (c) => mix(mix(c, '#5a5650', 0.32), '#1c1a18', 0.12), col = (k, c) => (k === 'niwa' ? c : k.startsWith('machi') ? c.split('|').map(dull).join('|') : dull(c)); // 遠くで色だけが明るく浮くので、屋根の色をしずめる
  const geo = (k, v, c) => G(`tooi_${k}${v}${c}`, () => KINDS[k](v, col(k, c)));
  const yuki = (k, v, c) => G(`tooi_yuki_${k}${v}${c}`, () => { const g = KINDS[k](v, col(k, c)), n = g.attributes.normal, q = g.attributes.color; for (let i = 0; i < q.count; i++) { const y = n.getY(i), t = y > 0.55 ? 0.94 : y > 0.25 && k === 'niwa' ? 0.6 : 0; if (t) q.setXYZ(i, q.getX(i) * (1 - t) + 0.8 * t, q.getY(i) * (1 - t) + 0.84 * t, q.getZ(i) * (1 - t) + 0.9 * t); } return g; });
  // 線路の向き beta（x の正の向きの方位、度）から、南に近い向き（家の表）
  const face4 = (beta) => { const a = (180 - (beta || 0)) * Math.PI / 180, x = Math.cos(a), z = Math.sin(a); return Math.abs(x) >= Math.abs(z) ? (x > 0 ? Math.PI / 2 : -Math.PI / 2) : z > 0 ? 0 : Math.PI; };
  // 1軒のならび：[種類, 形, x, z, 向き]（表が +z）。n＝付属の建物の数
  const plan = (q, n) => { const v = Math.floor(q * 9973), h = (i) => hs(v * 0.37, i), e = h(1) < 0.5 ? 1 : -1, o = [['omo', v % 6, 0, 0, 0]]; if (n > 0) o.push(['naya', v % 4, e * (13.2 + h(2)), 3 + h(3) * 2, h(4) < 0.6 ? -e * 1.5708 : 0]); if (n > 1) o.push([h(5) < 0.55 ? 'kura' : 'naya', (v >> 2) % 4, -e * (12 + h(6)), -3 - h(7) * 2, 0]); o.push(['niwa', v % 5, e * -2, 8.2 + h(8) * 1.5, 0]); return o; };
  const MW = [7.4, 6.6, 8.2, 6.2, 7.8, 8.6, 7.6, 9.2], MD = [6.4, 6.8, 6.2, 7.0, 7.2, 6.4, 7.0, 6.6]; // 町の家のはばと奥行き
  return { geo, yuki, plan, face4, MW, MD };
};
