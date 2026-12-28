// v15.78f280 車窓：ビニールハウス
//   手本は国土地理院の1974〜78年の空中写真（瀬高・宇土・国分・佐土原・奈良など、全国80か所の線路わき）：はば約6mの屋根が5〜8つながり、長さ35〜70mで田1枚をいっぱいに使う。
//   筑後にとても多く、熊本平野・宮崎・奈良盆地に点々、関東・東北・北陸ではほとんど見えない。1棟ごとの場所と、骨や戸の細かい形は作ったもの
window.__SW_HAUSU = (K) => {
  const { T, cache, canvasTex, G, upLit } = K, hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };
  const GY = 1.45, RISE = 1.2, NA = 8; // 谷の高さ、屋根のふくらみ、弧の分け方
  // [緯度, 経度, 半径km, 多さ]：空中写真で見えた割合から
  const AREA = [[33.18, 130.48, 8, 0.62], [32.62, 130.66, 24, 0.26], [31.95, 131.44, 26, 0.2], [31.73, 130.75, 14, 0.18], [34.58, 135.81, 13, 0.28], [34.8, 137.32, 18, 0.12], [34.55, 136.55, 14, 0.07], [33.6, 133.6, 16, 0.07], [35.63, 138.52, 10, 0.05]];
  const dens = (la, lo) => { let d = la < 34.9 ? 0.03 : la < 36.6 ? 0.012 : 0; for (const [a, b, r, p] of AREA) { const q = Math.hypot((la - a) * 111, (lo - b) * 111 * Math.cos(a * 0.01745)) / r; if (q < 1.35) d = Math.max(d, p * Math.min(1, (1.35 - q) / 0.35)); } return d; };
  // 屋根と側面のビニール：横4mのくり返し、縦は谷から谷まで
  const film = () => cache.hausuF || (cache.hausuF = (() => { const W = 512, H = 256, t = canvasTex(W, H, (g) => { const gr = g.createLinearGradient(0, 0, 0, H); for (const [p, c] of [[0, '#75866c'], [0.05, '#94a48f'], [0.16, '#b3bfb6'], [0.36, '#cdd6d0'], [0.5, '#e2e8e4'], [0.64, '#cdd6d0'], [0.84, '#b3bfb6'], [0.95, '#94a48f'], [1, '#75866c']]) gr.addColorStop(p, c); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const x = hs(i, 1) * W, w = 6 + hs(i, 2) * 40, y = hs(i, 3) * H, h = 20 + hs(i, 4) * 110; g.fillStyle = hs(i, 5) < 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(96,116,100,.05)'; for (const o of [0, -W]) { g.beginPath(); g.ellipse(x + o, y, w, h / 2, 0, 0, 7); g.fill(); } } // しわとくもり
    for (let i = 0; i < 8; i++) { const x = (i + 0.5) * W / 8; g.fillStyle = 'rgba(92,108,104,.30)'; g.fillRect(x - 1.5, 0, 3, H); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, 0, 2, H); } // 透けて見える骨
    for (let i = 0; i < 4; i++) { const x = (i + 0.98) * W / 4; g.fillStyle = 'rgba(48,56,56,.42)'; g.fillRect(x - 2, 0, 2, H); } // おさえのひも
    for (const y of [0.26, 0.5, 0.74]) { g.fillStyle = 'rgba(96,110,106,.26)'; g.fillRect(0, H * y - 1, W, 2.5); } }); t.wrapS = 1000; t.anisotropy = 8; return upLit(new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.42, metalness: 0, side: 2 })); })());
  // 妻：1間ぶん（はば6m・高さ3.1m）
  const tsuma = () => cache.hausuE || (cache.hausuE = (() => { const W = 256, H = 132, t = canvasTex(W, H, (g) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#dbe3de'); gr.addColorStop(0.42, '#bccabd'); gr.addColorStop(0.7, '#8fa582'); gr.addColorStop(1, '#6f8560'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { g.fillStyle = hs(i, 9) < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(60,84,52,.10)'; g.beginPath(); g.ellipse(hs(i, 7) * W, hs(i, 8) * H, 5 + hs(i, 6) * 16, 6 + hs(i, 5) * 22, 0, 0, 7); g.fill(); }
    g.fillStyle = '#77806f'; for (const x of [0.17, 0.335, 0.665, 0.83]) g.fillRect(W * x - 1.5, 0, 3, H); g.fillRect(0, H * 0.42, W, 3);
    const a = W * 0.34, b = W * 0.32, y = H * 0.36; g.fillStyle = '#c0ccbf'; g.fillRect(a, y, b, H - y); g.strokeStyle = '#7d6a4e'; g.lineWidth = 5; g.strokeRect(a + 2, y + 2, b / 2 - 2, H - y); g.strokeRect(a + b / 2 + 1, y + 2, b / 2 - 3, H - y); g.fillStyle = '#7d6a4e'; g.fillRect(a, H * 0.66, b, 4); // 木のわくの引き戸
    g.fillStyle = 'rgba(70,62,48,.5)'; g.fillRect(0, H - 7, W, 7); }); t.anisotropy = 8; return upLit(new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6, metalness: 0, side: 2 })); })());
  const mk = (P, N, U, I) => { const g = new T.BufferGeometry(); for (const [k, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A), c)); g.setIndex(I); g.userData.cached = true; return g; };
  // 長さは x の向き、棟は z にならぶ。地面が y=0
  const arc = (b, n, k, pw) => { const a = k / NA * Math.PI; return [(b - (n - 1) / 2) * pw - Math.cos(a) * pw / 2, GY + Math.sin(a) * RISE, -Math.cos(a), Math.sin(a)]; };
  const roofG = (n, L, pw) => G(`hausu_r${n}_${L}_${pw}`, () => { const P = [], N = [], U = [], I = [], u = L / 4, q = (a, b, na, nb, v0, v1) => { const k = P.length / 3; for (const [x, uu] of [[-L / 2, 0], [L / 2, u]]) { P.push(x, a[1], a[0], x, b[1], b[0]); N.push(0, na[1], na[0], 0, nb[1], nb[0]); U.push(uu, v0, uu, v1); } I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); };
    for (let b = 0; b < n; b++) for (let k = 0; k < NA; k++) { const p = arc(b, n, k, pw), r = arc(b, n, k + 1, pw), nn = (o) => { const y = o[3] * pw / 2, z = o[2] * RISE, l = Math.hypot(y, z) || 1; return [z / l, y / l]; }; q([p[0], p[1]], [r[0], r[1]], nn(p), nn(r), k / NA, (k + 1) / NA); }
    for (const s of [-1, 1]) { const z = s * n * pw / 2; q([z + s * 0.12, -1.5], [z, GY], [s * 0.8, 0.6], [s * 0.5, 0.86], 0.0, 0.05); } // 横の面（屋根のすそと同じ色と明るさへつなぐ）
    return mk(P, N, U, I); });
  const endG = (n, L, pw) => G(`hausu_e${n}_${L}_${pw}`, () => { const P = [], N = [], U = [], I = [], H = GY + RISE; for (const s of [-1, 1]) for (let b = 0; b < n; b++) for (let k = 0; k < NA; k++) { const p = arc(b, n, k, pw), r = arc(b, n, k + 1, pw), i = P.length / 3, z0 = (b - n / 2) * pw; for (const [z, y] of [[p[0], -1.5], [r[0], -1.5], [r[0], r[1]], [p[0], p[1]]]) { P.push(s * L / 2, y, z); N.push(s, 0, 0); U.push((z - z0) / pw, Math.max(0, y) / H); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); } return mk(P, N, U, I); });
  // 長い棟は途中で分け、すき間をあける：[まん中のずれ, 長さ]
  const split = (L, q) => { if (L < 40 || q > 0.8) return [[0, L]]; const a = Math.round(L * (0.42 + q * 0.2)), b = L - a - 3; return [[-(L - a) / 2, a], [(L - b) / 2, b]]; };
  // この50mの区画に、線路から見て何m目に、どの向きで建つか
  const plan = (su, s, la, lo, season) => { const p = dens(la, lo); if (!p) return []; const c = Math.floor(su / 50), b = Math.floor(su / 300), h = (n) => hs(c * 1.31 + s * 17.7, n), kf = hs(b + s * 0.37, 71), pc = Math.min(0.92, p * (kf < 0.45 ? 0.35 : 1.5)) * (season === 'summer' ? 0.45 : 1), o = []; // 数枚ずつ固まる。夏はビニールをはずした所が多い
    for (let j = 0; j < 2; j++) { if (h(j * 10 + 1) > pc) continue; const far = j ? 72 + h(12) * 30 : h(2) < 0.4 ? 3 + h(3) * 4 : 26 + h(3) * 8, al = h(j * 10 + 4) < 0.72, pw = h(j * 10 + 5) < 0.7 ? 6 : 5.4, n = al ? 4 + Math.floor(h(j * 10 + 6) * 4.4) : 3 + Math.floor(h(j * 10 + 6) * 4), L = al ? 34 + Math.floor(h(j * 10 + 7) * 5) * 6 : 42;
      if (!j && far < 10 && al) o.push([far, Math.min(L, 58), true, pw, n]); else o.push([far, L, al, pw, n]); }
    return o.map(([d, L, al, pw, n], j) => ({ d0: d, dd: al ? L : n * pw, w: al ? n * pw : L, L, al, pw, n, hy: 0.92 + h(j + 50) * 0.18, pcs: split(L, h(j + 60)), col: ['#f4f8f8', '#e9ece6', '#dfe8e4', '#dcdacd'][Math.floor(h(j + 40) * 4)] })).filter((e, j, a) => !j || e.d0 > a[j - 1].d0 + a[j - 1].dd + 4); };
  return { plan, roofG, endG, film, tsuma, dens };
};
