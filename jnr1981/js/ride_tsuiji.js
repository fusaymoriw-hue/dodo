// v15.78f282 車窓：出雲平野の築地松（家の西と北をかこむ、平らに刈りこんだ黒松の壁）
//   場所のならびは国土地理院の1974〜78年の空中写真（出雲市・宍道・直江のまわり）：田の中に数軒ずつ固まる農家の、まわりの濃い木立。
//   刈りこみの形・厚み・高さ・色は、よく知られた築地松のすがたをもとに作ったもの（寸法を書いた当時の資料は未確認）
window.__SW_TSUIJI = (K) => {
  const { T, cache, canvasTex, G, upLit } = K, hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };
  const TW = 8, LOW = 0.17; // 絵1枚のはば（m）、幹が見える高さの割合
  // 松の壁の絵：下は幹のすきま、上は葉の房。左右はつながる
  const leaf = (sn) => cache['tsuijiL' + (sn ? 1 : 0)] || (cache['tsuijiL' + (sn ? 1 : 0)] = (() => { const W = 512, H = 512, t = canvasTex(W, H, (g) => { g.clearRect(0, 0, W, H); const yB = H * (1 - LOW), wrap = (x, r, f) => { f(x); if (x < r) f(x + W); if (x > W - r) f(x - W); };
    for (let i = 0; i < 6; i++) { const x = (i + 0.3 + hs(i, 1) * 0.4) * W / 6, w = 9 + hs(i, 2) * 6, ln = (hs(i, 3) - 0.5) * 34; wrap(x, 50, (q) => { for (const [c, o, k] of [['#4a3b30', 0, 1], ['#7b6552', -w * 0.18, 0.42]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(q + o, H + 4); g.quadraticCurveTo(q + ln + o, H * 0.86, q + ln * 0.3 + o, yB - 30); g.stroke(); } }); } // 幹
    const puff = (x, y, r, cs, n, k) => { for (let j = 0; j < n; j++) { const a = hs(k, j) * 6.283, d = Math.sqrt(hs(k + 7, j)) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.62, up = 1 - (py - y + r * 0.62) / (r * 1.24), c = cs[Math.max(0, Math.min(cs.length - 1, Math.floor((up * 0.8 + hs(k + 3, j) * 0.3) * cs.length)))], ang = -1.57 + (hs(k + 5, j) - 0.5) * 2.2, l = 7 + hs(k + 9, j) * 7; g.strokeStyle = c; g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(ang) * l, py + Math.sin(ang) * l); g.stroke(); } };
    g.fillStyle = '#2a3d22'; g.beginPath(); g.moveTo(0, 26); for (let x = 0; x <= W; x += 16) g.lineTo(x, 22 + hs(Math.round(x % W), 11) * 14); for (let x = W; x >= 0; x -= 16) g.lineTo(x, yB - 34 + hs(Math.round(x % W), 12) * 60); g.closePath(); g.fill();
    const cs = sn ? ['#33433a', '#4d5f54', '#7f8f88', '#c3cfce', '#eef4f6'] : ['#263a22', '#33492c', '#435a36', '#546c41', '#687f4e'];
    for (let r = 0; r < 11; r++) for (let i = 0; i < 9; i++) { const k = r * 9 + i, y = 34 + (10 - r) / 10 * (yB - 52) + (hs(k, 21) - 0.5) * 22, x = ((i + (r & 1) * 0.5 + (hs(k, 22) - 0.5) * 0.7) * W / 9 + W) % W; wrap(x, 56, (q) => puff(q, y, 34 + hs(k, 23) * 14, cs, 130, k)); } // 房は下から上へ重ねる
    for (let i = 0; i < 26; i++) { const x = (i + hs(i, 41) * 0.8) * W / 26, r = 16 + hs(i, 42) * 20; wrap(x, 60, (q) => puff(q, H - r * 0.35, r, sn ? cs.slice(2) : cs.slice(0, 4), 70, i + 300)); } // すその草と低い木
  }); t.wrapS = 1000; t.anisotropy = 8; return upLit(new T.MeshStandardMaterial({ map: t, vertexColors: true, alphaTest: 0.42, roughness: 0.95, metalness: 0, side: 2 })); })());
  // 壁：x方向に長さ L、高さ h0→h1、厚み D。木1本ごとに少しふくらみ、上はほぼ平ら
  const wallG = (L, h0, h1, v = 0) => G(`tsuiji${L}|${h0}|${h1}|${v}`, () => { const P = [], N = [], U = [], I = [], D = 0.95, n = Math.round(L / 0.85), hAt = (x) => h0 + (h1 - h0) * (x / L + 0.5) + (hs(Math.round((x + L / 2) / 2.55), v + 31) - 0.5) * 2.1 - 1.8 * Math.pow(Math.max(0, 1 - (L / 2 - Math.abs(x)) / 2.6), 2) /* v15.78f298 はしの木は低く丸く */ - 1.0 * Math.pow(Math.abs(Math.sin((x + L / 2) / 2.55 * Math.PI)), 4), bul = (x) => 0.32 * Math.abs(Math.cos((x + L / 2) / 2.55 * Math.PI));
    const vs = (p, m, u, w) => { const l = Math.hypot(...m); P.push(...p); N.push(m[0] / l, m[1] / l, m[2] / l); U.push(u, w); return P.length / 3 - 1; }, quad = (a, b, c, d) => I.push(a, b, c, a, c, d);
    const R0 = [[0, 0.7], [LOW, 0.8], [0.6, 1], [0.88, 0.86], [1, 0.45]];
    for (const f of [1, -1]) { let pr = null; for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n, h = hAt(x), e = 1 - 0.35 * Math.max(0, 1 - Math.min(i, n - i) / 1.5), dx = (bul(x + 0.2) - bul(x - 0.2)) / 0.4, row = R0.map(([t, k], j) => vs([x, h * t, f * (D * k + (t > 0.2 ? bul(x) : 0)) * e], [-dx * 0.9, [0.35, 0.4, 0.5, 0.8, 1.3][j], f], x / TW + (f > 0 ? 0 : 0.37), t)); if (pr) for (let j = 0; j < 4; j++) f > 0 ? quad(pr[j], row[j], row[j + 1], pr[j + 1]) : quad(row[j], pr[j], pr[j + 1], row[j + 1]); pr = row; } }
    { let pr = null; for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n, h = hAt(x) * 0.945, r = [-1, 1].map((f) => vs([x, h, f * (D * 0.8 + bul(x))], [0, 1, f * 0.3], x / TW, f > 0 ? 0.52 : 0.76)); if (pr) quad(pr[0], pr[1], r[1], r[0]); pr = r; } } // 刈った上の面
    for (const f of [-1, 1]) { const x = f * L / 2, h = hAt(x), a = [-1, 1].map((g) => [0, 0.55, 1].map((t) => vs([x + f * (t === 0.55 ? 0.25 : 0), h * t, g * D * 0.75], [f, 0.3, g * 0.4], 0.1 + g * D * 0.75 / TW, t))); for (let j = 0; j < 2; j++) f > 0 ? quad(a[1][j], a[0][j], a[0][j + 1], a[1][j + 1]) : quad(a[0][j], a[1][j], a[1][j + 1], a[0][j + 1]); }
    const ge = new T.BufferGeometry(); for (const [k, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) ge.setAttribute(k, new T.BufferAttribute(new Float32Array(A), c)); ge.setIndex(I); return ge; });
  // 1軒ぶん：線路の向き beta（x の正の向きの方位、度）から、西と北に当たる辺をえらぶ。返すのは [形, x, z, 向き]（家の中心から）
  const plan = (beta, hx, hz, k, side) => { const b = (beta || 0) * Math.PI / 180, dir = (brg) => { const a = brg * Math.PI / 180 - b, x = Math.cos(a), z = Math.sin(a); return Math.abs(x) >= Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z)]; }, w = dir(270); let n = dir(0); if (!!n[0] === !!w[0]) n = w[0] ? [0, Math.sin(-b) >= 0 ? 1 : -1] : [Math.cos(-b) >= 0 ? 1 : -1, 0];
    const v = Math.floor(k * 3) % 3, top = [9.5, 10.5, 8.5][v], out = [];
    for (const [a, o, l0] of [[w, n, top - 1.2], [n, w, top - 2]]) { const near = a[1] && a[1] === -(side || 1), lo = near ? 4.6 : l0; /* 線路の側に来る壁は低くして、奥の家の屋根が見えるように */ const L = Math.round(2 * (a[0] ? hz : hx)); // 高い方を西北の角に向ける
      const px = a[0] * hx, pz = a[1] * hz, hiPos = (a[0] ? o[1] : o[0]) > 0, tp = near ? 5.4 : top, h = hiPos ? [lo, tp] : [tp, lo]; out.push([wallG(L, a[0] ? h[1] : h[0], a[0] ? h[0] : h[1], v), px, pz, a[0] ? Math.PI / 2 : 0]); }
    return out; };
  return { leaf, plan, wallG };
};
