// v15.78f46 駅ウォーク3Dの町の建物（団地・ビル・名所・家）。station_walk3d.js が 500KB に近づいたので分けた。
window.__SW_BLDG = (K) => {
  const { KAYA, HAKA, GAKKO, LIGHT, fine, G, PAGODA_RE, REGION_LOOK, roofsAt, T, box, boxGeo, cyl, putRoof, rideMats, tree, rnd, LM_CLEAR, aged, sph, cardAt, winterSnow, snowDeep, season } = K;
  // v15.78f144 店の看板の字：横書き16・縦書き16を1枚の絵にまとめる（どの店も無地の看板で、何の店か分からなかった）
  const SIGN_H = ['たばこ・酒', '食堂', '薬局', '理容', '喫茶', '電器', '書店', '時計・メガネ', '洋品店', '米穀店', '精肉店', '鮮魚', '自転車', 'パン・菓子', '文具', '金物'], SIGN_V = ['酒・たばこ', 'お食事', 'くすり', '理容', '喫茶', '電器', '書籍', '時計', '洋品', 'お米', '精肉', '鮮魚', '自転車', 'パン', '文具', '金物'];
  const SIGN_C = [['#b91c1c', '#fff8e8'], ['#f3efe4', '#9b1c1c'], ['#fafafa', '#14532d'], ['#e8eef2', '#1e3a8a'], ['#5b3a22', '#f5e6c8'], ['#1e3a8a', '#fafafa'], ['#f3efe4', '#1f2937'], ['#14532d', '#f5efdc'], ['#f0d9a8', '#7c2d12'], ['#f5c400', '#7f1d1d'], ['#fafafa', '#b91c1c'], ['#1d4f7a', '#fafafa'], ['#f5c400', '#1f2937'], ['#fff3d6', '#b45309'], ['#e5e7eb', '#1e3a8a'], ['#374151', '#f3efe4']];
  const SIGN_X = [['病院', '#1f4f8f', '#ffffff'], ['総合病院', '#1f4f8f', '#ffffff'], ['旅館', '#3b2417', '#f5e6c8'], ['郵便局', '#fafafa', '#c81e1e'], ['農協', '#f3efe4', '#166534'], ['歯科医院', '#fafafa', '#1d4f7a'], ['工務店', '#f3efe4', '#374151'], ['製材所', '#5b3a22', '#f5e6c8']]; // 16番から：横書きの続き
  let signM = null;
  const amaC = {}, cvT = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const signMats = () => { if (signM) return signM; const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#ddd'; x.fillRect(0, 0, 1024, 1024); x.textAlign = 'center'; x.textBaseline = 'middle';
    const F = '"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP",sans-serif';
    for (let k = 0; k < 16; k++) { const [bg, fg] = SIGN_C[k], X = (k % 2) * 512, Y = Math.floor(k / 2) * 64; x.fillStyle = bg; x.fillRect(X, Y, 512, 64); x.fillStyle = fg; x.font = `900 46px ${F}`; const s = [...SIGN_H[k]], st = Math.min(110, 440 / s.length); s.forEach((h, q) => x.fillText(h, X + 256 + (q - (s.length - 1) / 2) * st, Y + 34));
      const VX = k * 64, VY = 512; x.fillStyle = bg; x.fillRect(VX, VY, 64, 256); x.fillStyle = fg; const v = [...SIGN_V[k]], sv = Math.min(72, 236 / v.length); x.font = `900 ${Math.min(48, Math.floor(sv * 0.92))}px ${F}`; v.forEach((h, q) => x.fillText(h === '・' ? '・' : h, VX + 32, VY + 130 + (q - (v.length - 1) / 2) * sv)); }
    SIGN_X.forEach(([s0, bg, fg], k) => { const X = (k % 2) * 512, Y = 768 + Math.floor(k / 2) * 64, s = [...s0], st = Math.min(110, 440 / s.length); x.fillStyle = bg; x.fillRect(X, Y, 512, 64); x.fillStyle = fg; x.font = `900 48px ${F}`; s.forEach((h, q) => x.fillText(h, X + 256 + (q - (s.length - 1) / 2) * st, Y + 34)); });
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; signM = { day: new T.MeshStandardMaterial({ map: tx, vertexColors: true, roughness: 0.7 }), lit: new T.MeshBasicMaterial({ map: tx, vertexColors: true }) }; return signM; };
  const signK = (x, z) => { const b = Math.floor(x / 5), h = Math.abs(Math.sin(Math.floor(b / 16) * 12.9898 + (z < 0 ? 5.3 : 0) + Math.floor(Math.abs(z) / 13) * 78.233) * 43758.5453) % 1; return (((b * 7 + Math.floor(h * 16)) % 16) + 16) % 16; }; // v15.78f307 となりの店が同じ種類にならないよう、5mごとに7つずつずらす
  // k 番の看板の板。ry は板の向き（字は表からだけ正しく読める）
  const litC = (k) => { const c = SIGN_C[k] && SIGN_C[k][0]; if (!c) return '#e6e6e0'; const v = parseInt(c.slice(1), 16), y = (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255; return y > 0.72 ? '#6a6962' : y > 0.5 ? '#8b877b' : '#ffffff'; }; // v15.78f307 白い看板は、中の蛍光灯の明るさに（まっ白で字がとんでいた）
  const mulC = (a, b) => `#${new T.Color(a).multiply(new T.Color(b)).getHexString()}`;
  const signPl = (g, k, vert, W, H, x, y, z, ry, lit) => { const ge = new T.PlaneGeometry(W, H), u = ge.attributes.uv, u0 = vert ? k / 16 : (k % 2) / 2, du = vert ? 1 / 16 : 0.5, v1 = vert ? 0.5 : 1 - (k < 16 ? Math.floor(k / 2) : 12 + Math.floor((k - 16) / 2)) / 16, dv = vert ? 0.25 : 1 / 16; for (let q = 0; q < 4; q++) u.setXY(q, u0 + du * (0.01 + 0.98 * u.getX(q)), v1 - dv + dv * (0.02 + 0.96 * u.getY(q))); const m = new T.Mesh(ge, lit ? signMats().lit : signMats().day); m.position.set(x, y, z); m.rotation.y = ry; m.userData.col = '#ffffff'; g.add(m); return m; };
  // v15.78f146 店先の絵：看板と同じ順の16種類。戸・棚・商品・張り紙を1枚の絵にまとめる（どの店も黒い一枚板で、何も売っていないように見えた）。16・17番はシャッター
  let frontM = null;
  const frontMats = () => { if (frontM) return frontM; const c = document.createElement('canvas'); c.width = 1024; c.height = 1728; const x = c.getContext('2d'); let sd = 7; const q = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, pk = (a) => a[Math.floor(q() * a.length)];
    const F = '"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP",sans-serif', rc = (col, X, Y, W, H) => { x.fillStyle = col; x.fillRect(X, Y, W, H); };
    const CAN = ['#c8452e', '#e0a028', '#3f7d4e', '#e9e4d6', '#2f5f9a', '#b9793a', '#8a2f3a', '#d9c27a'], BK = ['#7a2f2a', '#e4dcc8', '#2f4f72', '#c99a3a', '#4c6b4a', '#d8d2c4', '#a5482f', '#5a4a6a'], CL = ['#d8d3c6', '#6f86a3', '#b8656a', '#8a9a72', '#e9e1cf', '#4a5568', '#c9a266'];
    const WD = [1, 2, 4, 6, 9, 14, 15]; // 木の戸の店
    const shelf = (y0, n, hh, gap, cols, wmin, wmax, round) => { for (let k = 0; k < n; k++) { const y = y0 + k * gap; rc('#6b5238', 14, y + hh, 484, 4); for (let X = 18; X < 486;) { const w = wmin + q() * (wmax - wmin), h2 = hh * (0.6 + q() * 0.38); if (q() < 0.9) { x.fillStyle = pk(cols); if (round) { x.beginPath(); x.arc(X + w / 2, y + hh - w / 2, w / 2, 0, 6.3); x.fill(); } else { x.fillRect(X, y + hh - h2, w - 1.5, h2); x.fillStyle = 'rgba(255,255,255,0.28)'; x.fillRect(X, y + hh - h2 * 0.66, w - 1.5, h2 * 0.2); } } X += w; } } };
    const bench = (y, h, col, cols, wmin, wmax, round) => { rc(col, 8, y, 496, h); rc('rgba(0,0,0,0.25)', 8, y + h - 8, 496, 8); for (let X = 14; X < 492;) { const w = wmin + q() * (wmax - wmin), cc = pk(cols); rc('#a98a5c', X, y - 5, w - 4, 16); for (let j = 0; j < (round ? 9 : 5); j++) { x.fillStyle = cc; if (round) { x.beginPath(); x.arc(X + 6 + q() * (w - 16), y - 6 - q() * 9, 6, 0, 6.3); x.fill(); } else x.fillRect(X + 3 + j * (w - 10) / 5, y - 10 - q() * 5, (w - 10) / 5 - 1, 13); } rc('#fbf7e6', X + w / 2 - 9, y - 26, 20, 12); rc('#b3261e', X + w / 2 - 5, y - 22, 12, 3); X += w; } };
    const glassCase = (y, h, cols) => { rc('#dfe4e6', 8, y, 496, h); rc('#f6f1e2', 16, y + 6, 480, h * 0.5); for (let X = 20; X < 484; X += 34) { rc(pk(cols), X, y + 12, 28, h * 0.5 - 14); rc('rgba(255,255,255,0.35)', X, y + 12, 28, 4); } rc('#b9c2c6', 8, y + h * 0.5 + 8, 496, 3); rc('rgba(0,0,0,0.12)', 8, y + h - 8, 496, 8); };
    const doors = (n, col, hi, kick) => { const w = 496 / n; rc(col, 0, 0, 512, 9); rc(col, 0, 186, 512, 6); for (let k = 0; k < n; k++) { const X = 8 + k * w; const g = x.createLinearGradient(X, 0, X + w, 192); g.addColorStop(0, 'rgba(205,222,235,0.30)'); g.addColorStop(0.35, 'rgba(205,222,235,0.06)'); g.addColorStop(0.5, 'rgba(205,222,235,0.24)'); g.addColorStop(0.62, 'rgba(205,222,235,0.04)'); x.fillStyle = g; x.fillRect(X, 8, w, 180); if (kick) { rc(col, X, 150, w, 38); rc(hi, X + 6, 156, w - 12, 2); } rc(col, X - 4, 8, 8, 180); rc(hi, X - 4, 8, 2, 180); rc(col, X, 62, w, 4); rc(hi, X + w - 14, 104, 3, 16); } rc(col, 504, 8, 8, 180); };
    const paper = (X, Y, W, H, fg, s) => { rc('#fbf8ec', X, Y, W, H); x.fillStyle = fg; x.font = `900 ${Math.floor(W * 0.78)}px ${F}`; [...s].forEach((h, k) => x.fillText(h, X + W / 2, Y + W * 0.55 + k * W * 0.9)); };
    const noren = (col, fg, s, X0, W) => { const n = s.length; for (let k = 0; k < n; k++) { rc(col, X0 + k * W / n + 1, 10, W / n - 3, 50); x.fillStyle = fg; x.font = `900 32px ${F}`; x.fillText(s[k], X0 + (k + 0.5) * W / n, 36); } rc('#4a3826', X0 - 6, 8, W + 12, 4); };
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let k = 0; k < 18; k++) { x.save(); x.translate((k % 2) * 512, Math.floor(k / 2) * 192); x.beginPath(); x.rect(0, 0, 512, 192); x.clip();
      if (k >= 16) { rc(k === 16 ? '#a4a9ab' : '#b3a98f', 0, 0, 512, 192); for (let y = 0; y < 192; y += 7) { rc('rgba(0,0,0,0.20)', 0, y, 512, 2); rc('rgba(255,255,255,0.18)', 0, y + 3, 512, 2); } for (const X of [0, 253, 506]) rc('#7c8082', X, 0, 6, 192); for (let j = 0; j < 26; j++) rc('rgba(110,70,40,0.10)', q() * 500, 120 + q() * 60, 4 + q() * 14, 4 + q() * 26); rc('#6f7375', 0, 184, 512, 8); x.restore(); continue; }
      const g = x.createLinearGradient(0, 0, 0, 192); g.addColorStop(0, '#6a5d48'); g.addColorStop(0.5, '#4c4334'); g.addColorStop(1, '#2e2a24'); x.fillStyle = g; x.fillRect(0, 0, 512, 192); rc('#fdf8e6', 60, 13, 120, 4); rc('#fdf8e6', 320, 13, 120, 4); // 店の中と蛍光灯
      const wd = WD.includes(k), col = wd ? '#6d4a2c' : '#aeb4b7', hi = wd ? '#93693f' : '#dfe4e6';
      if (k === 0) { shelf(24, 4, 30, 38, CAN, 9, 14); doors(4, col, hi, false); rc('#b8322a', 26, 96, 84, 88); rc('#f4efe2', 32, 102, 72, 34); for (let j = 0; j < 6; j++) rc(pk(CAN), 35 + j * 11, 106, 9, 26); }
      else if (k === 1) { rc('#5c4630', 0, 0, 512, 192); doors(4, col, hi, true); for (let X = 12; X < 504; X += 10) rc('rgba(80,52,30,0.55)', X, 66, 2, 84); noren('#1f3f73', '#f5f0e0', 'お食事処', 140, 232); rc('#d9d2c0', 18, 78, 96, 96); glassCase(82, 60, ['#d9a441', '#b5532d', '#f0ead8', '#7a9a55']); rc('#6d4a2c', 118, 62, 390, 130); for (let X = 126; X < 504; X += 11) rc('#d9cfb4', X, 70, 7, 82); for (const X of [118, 246, 374, 502]) rc('#54381f', X, 60, 8, 132); }
      else if (k === 2) { shelf(24, 4, 28, 38, ['#e9e6da', '#c8452e', '#2f7d5e', '#e0c050', '#7aa0c4', '#f4f2ea'], 14, 30); doors(4, col, hi, false); paper(60, 70, 24, 84, '#14532d', '漢方薬'); paper(430, 76, 24, 66, '#b3261e', '目薬'); }
      else if (k === 3) { rc('#cfdbe0', 0, 0, 512, 192); for (const X of [70, 200, 330]) { rc('#eef3f4', X, 30, 90, 62); rc('#8fa3ad', X, 92, 90, 4); rc('#7a2f2a', X + 24, 102, 42, 44); rc('#3a3f42', X + 38, 146, 14, 32); } doors(3, col, hi, true); rc('#fafafa', 470, 30, 20, 120); for (let j = 0; j < 8; j++) { x.fillStyle = j % 2 ? '#c0272d' : '#1f4f9f'; x.beginPath(); x.moveTo(470, 44 + j * 14); x.lineTo(490, 34 + j * 14); x.lineTo(490, 41 + j * 14); x.lineTo(470, 51 + j * 14); x.fill(); } }
      else if (k === 4) { rc('#7a4a34', 0, 0, 512, 192); for (let y = 0; y < 192; y += 12) for (let X = (y / 12 % 2) * 14; X < 512; X += 28) { rc(pk(['#84503a', '#744530', '#8d5a42']), X, y, 26, 10); } for (const X of [40, 340]) { rc('#3a2a1c', X - 8, 26, 148, 100); rc('#d9b97a', X, 34, 132, 84); rc('rgba(60,40,25,0.55)', X, 34, 132, 18); rc('#3a2a1c', X + 63, 34, 6, 84); } rc('#3a2a1c', 208, 16, 100, 176); rc('#c9a866', 222, 30, 72, 88); rc('#d8b25a', 290, 124, 5, 18); rc('#5c7a4a', 20, 150, 170, 30); rc('#5c7a4a', 330, 150, 150, 30); }
      else if (k === 5) { rc('#d8dcd6', 0, 20, 512, 172); for (let j = 0; j < 5; j++) { const X = 16 + j * 98; rc('#5b4636', X, 42, 82, 52); rc('#6f8088', X + 6, 48, 52, 38); rc('#e9ecec', X + 4, 106, 40, 76); rc('#f4f5f3', X + 48, 126, 38, 56); rc('#8a9498', X + 52, 132, 28, 16); } doors(4, col, hi, false); paper(236, 24, 26, 76, '#b3261e', '特価品'); }
      else if (k === 6) { shelf(22, 3, 34, 42, BK, 5, 11); doors(4, col, hi, false); for (const X of [20, 270]) { rc('#c9c4b4', X, 142, 220, 44); for (let j = 0; j < 9; j++) { rc(pk(CAN.concat(CL)), X + 5 + j * 24, 118, 21, 30); rc('#fbf7e6', X + 8 + j * 24, 122, 14, 5); } } }
      else if (k === 7) { rc('#4a5a4e', 0, 0, 512, 192); for (let j = 0; j < 14; j++) { const X = 30 + (j % 7) * 70, Y = 44 + Math.floor(j / 7) * 40; x.fillStyle = '#efe9d8'; x.beginPath(); x.arc(X, Y, 14, 0, 6.3); x.fill(); x.strokeStyle = '#6b4a2a'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.moveTo(X, Y - 9); x.lineTo(X, Y); x.lineTo(X + 7, Y + 3); x.lineWidth = 2; x.stroke(); } glassCase(116, 70, ['#c9a84a', '#d8d8d4', '#8a6a3a', '#e8e4d8']); doors(4, col, hi, false); }
      else if (k === 8) { rc('#8a7c66', 0, 0, 512, 192); for (let j = 0; j < 22; j++) { const X = 10 + j * 22; rc(pk(CL), X, 40 + q() * 5, 19, 62 + q() * 24); } rc('#6f6350', 8, 37, 496, 3); bench(150, 38, '#b7a98c', CL, 60, 86, false); }
      else if (k === 9) { rc('#6a5a42', 0, 0, 512, 192); for (let j = 0; j < 12; j++) { const X = 14 + (j % 6) * 82, Y = 126 - Math.floor(j / 6) * 40; rc('#d9c79c', X, Y, 76, 38); rc('#b3261e', X + 28, Y + 8, 20, 20); rc('rgba(0,0,0,0.2)', X, Y + 34, 76, 4); } rc('#8a6b45', 8, 164, 496, 24); doors(4, col, hi, false); }
      else if (k === 10) { rc('#e9ece9', 0, 0, 512, 192); for (let j = 0; j < 8; j++) { rc('#8b929a', 20 + j * 60, 24, 3, 14); x.fillStyle = pk(['#a84a40', '#b9665a', '#c99484']); x.beginPath(); x.ellipse(22 + j * 60, 58, 11, 22, 0, 0, 6.3); x.fill(); rc('rgba(245,228,215,0.7)', 17 + j * 60, 44, 4, 26); } rc('#f3f1ea', 200, 30, 46, 74); rc('#e0b490', 212, 24, 22, 22); rc('#f7f7f4', 208, 16, 30, 12); /* 店の人 */ rc('#dfe4e6', 8, 100, 390, 88); rc('#f6f1e2', 16, 106, 374, 46); for (let X = 20; X < 372; X += 44) { rc('#f8f8f4', X, 122, 40, 28); for (let j = 0; j < 9; j++) { x.fillStyle = pk(['#a83c34', '#bf5a4e', '#8f2f2a', '#d08a7c']); x.beginPath(); x.ellipse(X + 6 + q() * 28, 128 + q() * 16, 7, 4, q() * 3, 0, 6.3); x.fill(); } for (let j = 0; j < 5; j++) rc('rgba(250,235,225,0.75)', X + 4 + q() * 28, 125 + q() * 20, 7, 1.5); rc('#fbf7e6', X + 12, 110, 18, 9); rc('#b3261e', X + 16, 113, 10, 2.5); } rc('#b9c2c6', 8, 160, 390, 3); rc('#6b6f6c', 404, 20, 100, 168); rc('#8d9694', 410, 26, 88, 160); paper(424, 30, 24, 64, '#b3261e', '特売'); /* 右は入口 */ }
      else if (k === 11) { rc('#54707c', 0, 0, 512, 192); shelf(30, 1, 24, 30, ['#e9e4d6', '#c8d0d4'], 20, 40); const fish = (X, Y, L, col, bel) => { x.fillStyle = col; x.beginPath(); x.ellipse(X, Y, L, L * 0.27, 0, 0, 6.3); x.fill(); x.beginPath(); x.moveTo(X + L * 0.8, Y); x.lineTo(X + L * 1.35, Y - L * 0.3); x.lineTo(X + L * 1.35, Y + L * 0.3); x.fill(); x.fillStyle = bel; x.beginPath(); x.ellipse(X - L * 0.05, Y + L * 0.1, L * 0.8, L * 0.13, 0, 0, 6.3); x.fill(); rc('#15181a', X - L * 0.76, Y - L * 0.08, 2.5, 2.5); };
        for (const [y, n] of [[92, 6], [134, 5]]) { rc('#8a6a45', 6, y, 500, 42); for (let j = 0; j < n; j++) { const W = 496 / n, X = 8 + j * W, t = (j + (n === 5 ? 2 : 0)) % 6; rc('#e8eef0', X + 2, y + 3, W - 5, 32); rc('rgba(120,150,165,0.35)', X + 2, y + 30, W - 5, 5); if (t === 2) for (let m = 0; m < 8; m++) { rc('#c9584a', X + 8 + (m % 4) * (W - 20) / 4, y + 8 + Math.floor(m / 4) * 13, (W - 28) / 4, 9); rc('#f2ddd4', X + 8 + (m % 4) * (W - 20) / 4, y + 11 + Math.floor(m / 4) * 13, (W - 28) / 4, 1.5); } else for (let m = 0; m < 3; m++) fish(X + W * 0.44 + (m % 2) * 5, y + 9 + m * 10, W * 0.29, ['#5b7384', '#c65a48', '', '#7c8f99', '#4a5f70', '#a9b6bc'][t], ['#d5dde0', '#ecc0b2', '', '#e2e7e8', '#c9d3d6', '#eef1f1'][t]); rc('#fbf7e6', X + W / 2 - 13, y - 9, 26, 13); rc('#b3261e', X + W / 2 - 8, y - 5, 16, 3); } } rc('#4a6573', 6, 176, 500, 14); rc('#f4efdf', 60, 14, 70, 30); rc('#1d4f7a', 68, 24, 54, 10); }
      else if (k === 12) { rc('#8c8a80', 0, 0, 512, 192); for (let j = 0; j < 5; j++) { const X = 40 + j * 96; x.strokeStyle = '#23272b'; x.lineWidth = 4; for (const d of [0, 50]) { x.beginPath(); x.arc(X + d, 146, 20, 0, 6.3); x.stroke(); } x.strokeStyle = pk(['#b3261e', '#1f4f9f', '#2f7d4e', '#d9a441']); x.lineWidth = 5; x.beginPath(); x.moveTo(X, 146); x.lineTo(X + 14, 118); x.lineTo(X + 42, 116); x.lineTo(X + 50, 146); x.moveTo(X + 14, 118); x.lineTo(X + 24, 146); x.lineTo(X + 42, 116); x.lineTo(X + 40, 104); x.stroke(); x.strokeStyle = '#23272b'; x.beginPath(); x.arc(X + 24, 60, 21, 0, 6.3); x.lineWidth = 4; x.stroke(); } }
      else if (k === 13) { rc('#a88a5c', 0, 0, 512, 192); shelf(28, 3, 26, 34, ['#c98a4a', '#d9a662', '#b5723a', '#e6c48a', '#c8452e', '#f0e2c0'], 16, 28, false); glassCase(128, 60, ['#c98a4a', '#f3e6cc', '#d9756a', '#e6c48a']); doors(4, col, hi, false); }
      else if (k === 14) { shelf(22, 4, 28, 38, ['#e9e4d6', '#2f5f9a', '#c8452e', '#e0c050', '#3f7d4e', '#f3f0e6', '#5a4a6a'], 7, 20); doors(4, col, hi, true); paper(232, 72, 24, 66, '#1e3a8a', '学用品'); }
      else { rc('#5d5648', 0, 0, 512, 192); for (let j = 0; j < 16; j++) { const X = 14 + j * 31; x.fillStyle = pk(['#9aa3a8', '#c8a24a', '#b3563a', '#6f7f88']); x.fillRect(X, 24 + q() * 8, 13, 46 + q() * 26); } shelf(98, 2, 24, 32, ['#9aa3a8', '#c8a24a', '#6f7f88', '#4f7a8a', '#b3563a', '#d8d4c8'], 14, 32); doors(4, col, hi, false); rc('#8fa0a8', 24, 134, 40, 50); rc('#8fa0a8', 70, 146, 40, 38); }
      rc('rgba(52,44,34,0.20)', 0, 0, 512, 192); rc('rgba(0,0,0,0.30)', 0, 0, 512, 8); rc('#7d796f', 0, 187, 512, 5); x.restore(); }
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; frontM = { day: new T.MeshStandardMaterial({ map: tx, vertexColors: true, roughness: 0.55 }), lit: new T.MeshBasicMaterial({ map: tx, vertexColors: true }) }; return frontM; };
  const frontPl = (g, k, W, H, x, y, z, ry, lit) => { const ge = new T.PlaneGeometry(W, H), u = ge.attributes.uv; for (let q = 0; q < 4; q++) u.setXY(q, (k % 2) / 2 + 0.5 * (0.004 + 0.992 * u.getX(q)), 1 - (Math.floor(k / 2) + 1 - (0.008 + 0.984 * u.getY(q))) / 9); const m = new T.Mesh(ge, lit ? frontMats().lit : frontMats().day); m.position.set(x, y, z); m.rotation.y = ry; m.userData.col = '#ffffff'; g.add(m); return m; };
  // 家や店の前の小物：0 自転車、1 植木鉢の列、2 自動販売機、3 びんのケース（線路から見る横向きの絵）
  let propM = null;
  const propMat = () => { if (propM) return propM; const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); let sd = 11; const q = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; const rc = (col, X, Y, W, H) => { x.fillStyle = col; x.fillRect(X, Y, W, H); }, ln = (w, col, ...P) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
    x.lineCap = x.lineJoin = 'round';
    for (const X of [66, 236]) { x.strokeStyle = '#25282b'; x.lineWidth = 9; x.beginPath(); x.arc(X, 190, 56, 0, 6.3); x.stroke(); x.strokeStyle = '#8b9196'; x.lineWidth = 4; for (let j = 0; j < 8; j++) { const a = j * 0.785; x.beginPath(); x.moveTo(X, 190); x.lineTo(X + Math.cos(a) * 52, 190 + Math.sin(a) * 52); x.stroke(); } x.strokeStyle = '#a9afb3'; x.lineWidth = 6; x.beginPath(); x.arc(X, 190, 65, 3.5, 5.9); x.stroke(); } // 自転車（前かご・荷台つき）
    ln(11, '#2f5f86', [66, 190], [112, 104], [200, 128], [142, 196], [66, 190]); ln(11, '#2f5f86', [112, 104], [142, 196]); ln(10, '#2f5f86', [236, 190], [200, 80]); ln(9, '#9aa0a4', [200, 80], [172, 66]); ln(8, '#6b7074', [28, 118], [110, 118]); rc('#2a2523', 86, 84, 52, 14); rc('#8f9599', 206, 78, 62, 46); rc('#5f6569', 212, 84, 50, 34);
    for (let j = 0; j < 5; j++) { const X = 334 + j * 38, h = 40 + q() * 26; rc(['#a4552f', '#8a4a2a', '#d8d4c8', '#a4552f', '#3f5f7a'][j], X - 14, 256 - h * 0.62, 28, h * 0.62); const gT = 256 - h * 0.62; for (let m = 0; m < 46; m++) { x.fillStyle = ['#3f6a34', '#4f7d3e', '#2f5428', '#6a8f4a'][m % 4]; x.beginPath(); x.ellipse(X + (q() - 0.5) * 34, gT - q() * (60 + (j % 3) * 34), 8, 5, q() * 3, 0, 6.3); x.fill(); } if (j % 2) for (let m = 0; m < 7; m++) { x.fillStyle = j === 1 ? '#c8452e' : '#e9d9e4'; x.beginPath(); x.arc(X + (q() - 0.5) * 32, gT - 10 - q() * 54, 4.5, 0, 6.3); x.fill(); } }
    rc('#c22a24', 548, 0, 184, 256); rc('#f4f1e8', 560, 12, 160, 40); rc('#c22a24', 574, 24, 132, 14); rc('#e9ecec', 560, 60, 160, 92); for (let a = 0; a < 2; a++) for (let j = 0; j < 7; j++) { rc(['#c8452e', '#e0a028', '#3f7d4e', '#5b4636', '#e9e4d6', '#2f5f9a', '#c8452e'][(j + a * 3) % 7], 566 + j * 22, 66 + a * 44, 16, 34); } rc('#8f2420', 566, 200, 110, 34); rc('#d8d4c8', 690, 160, 26, 44); // 自動販売機
    for (let a = 0; a < 3; a++) for (let j = 0; j < 2; j++) { const X = 776 + j * 118, Y = 256 - (a + 1) * 74; if (a === 2 && j) continue; rc(['#d9a127', '#b8352b', '#2f5f9a'][(a + j) % 3], X, Y + 18, 112, 54); rc('rgba(0,0,0,0.35)', X + 34, Y + 30, 44, 12); for (let m = 0; m < 6; m++) rc('#4a3420', X + 6 + m * 18, Y + 4, 9, 16); }
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; propM = new T.MeshStandardMaterial({ map: tx, vertexColors: true, roughness: 0.8, alphaTest: 0.45, side: T.DoubleSide }); return propM; };
  const PROP_W = [1.85, 1.25, 0.95, 1.15], PROP_H = [1.05, 0.95, 1.8, 0.95], PROP_U = [[0.002, 0.294], [0.300, 0.512], [0.5352, 0.7148], [0.756, 0.978]];
  let propL = null;
  const propPl = (g, k, x, y, z, ry, lit) => { const ge = new T.PlaneGeometry(PROP_W[k], PROP_H[k]), u = ge.attributes.uv; for (let q = 0; q < 4; q++) u.setX(q, PROP_U[k][0] + (PROP_U[k][1] - PROP_U[k][0]) * u.getX(q)); const m = new T.Mesh(ge, propMat()); m.position.set(x, y + PROP_H[k] / 2, z); m.rotation.y = ry; m.userData.col = '#ffffff'; g.add(m);
    if (k === 2 && lit) { if (!propL) propL = new T.MeshBasicMaterial({ map: propMat().map, vertexColors: true }); const g2 = new T.PlaneGeometry(0.826, 0.984), u2 = g2.attributes.uv; for (let q = 0; q < 4; q++) u2.setXY(q, (560 + 160 * u2.getX(q)) / 1024, 1 - (152 - 140 * u2.getY(q)) / 256); const f = new T.Mesh(g2, propL), s = Math.cos(ry) > 0 ? 1 : -1; f.position.set(x, y + 1.223, z + s * 0.012); f.rotation.y = ry; f.userData.col = '#f4f6ee'; g.add(f); } // v15.78f307 自動販売機は夜に見本の窓が光る
    return m; };
  // v15.74k3 町の大きい建物：団地・雑居ビル・事務所ビル。窓は1つずつ枠とガラス、夜は明かり。返り値は幅
  const bldg = (g, x, z, R, pick, M) => {
    const tw = Math.sign(z - R.zc) || 1, Y0 = -1.0, G = M.glass || M.vc, NT = R.night;
    const bx = (W, H, D, px, py, pz, mt, col) => { const m = box(g, W, H, D, px, py, pz, mt); m.userData.col = col; return m; };
    const r = rnd(), type = R.urban > 0.7 ? (r < 0.35 ? 'office' : r < 0.72 ? 'zakkyo' : 'danchi') : (r < 0.45 ? 'danchi' : r < 0.85 ? 'zakkyo' : 'office');
    const gl = () => (NT && rnd() < 0.55 ? M.lit : G);
    let w, d, h;
    if (type === 'danchi') { const fl = 4 + (rnd() < 0.45 ? 1 : 0), FH = 2.75; w = 16 + rnd() * 10; d = 9; h = fl * FH + 0.7;
      const b = bx(w, h, d, x, Y0, z, M.wallP, pick(['#e8e4da', '#ddd8cc', '#e4dccb', '#d8dcd6'])); b.castShadow = b.receiveShadow = true;
      const fz = z - tw * d / 2, U = 5.4, n = Math.max(2, Math.round(w / U)), uw = w / n, front = rnd() < 0.6; // 線路側がベランダ側か、廊下側か
      { const od = front ? 1.12 : 1.46; bx(w - 0.3, 1.5, od, x, Y0 - 0.8, fz - tw * od / 2, M.conc, '#b4afa3'); bx(w - 0.32, 0.5, 0.06, x, Y0 + 0.62, fz - tw * (od - 0.01), M.wallP, '#cfcabd'); } // v15.78f122 1階の床の下をふさぐ（宙に浮いて見えた）
      for (let f = 0; f < fl; f++) { const y = Y0 + 0.7 + f * FH;
        if (front) { bx(w - 0.3, 0.14, 1.1, x, y, fz - tw * 0.55, M.conc, '#c9c4b7'); bx(w - 0.3, 1.0, 0.1, x, y + 0.14, fz - tw * 1.1, M.wallP, '#e6e1d5'); // ベランダの床と手すり壁
          for (let k = 0; k <= n; k++) bx(0.1, FH - 0.2, 1.1, x - w / 2 + 0.15 + k * (w - 0.3) / n, y, fz - tw * 0.55, M.wallP, '#d6d1c4'); // 仕切り
          for (let k = 0; k < n; k++) { const ux = x - w / 2 + (k + 0.5) * uw; bx(uw * 0.62, 1.9, 0.04, ux - uw * 0.1, y + 0.2, fz - tw * 0.03, gl(), '#5e6e7d'); bx(uw * 0.22, 0.9, 0.04, ux + uw * 0.33, y + 1.0, fz - tw * 0.03, gl(), '#5e6e7d'); for (const q of [-0.31, 0, 0.31]) bx(0.06, 1.96, 0.06, ux - uw * 0.1 + q * uw, y + 0.18, fz - tw * 0.05, G, '#c3c6c8'); bx(uw * 0.64, 0.07, 0.06, ux - uw * 0.1, y + 2.08, fz - tw * 0.05, G, '#c3c6c8'); if (k % 2) bx(0.9, 0.62, 0.34, ux + uw * 0.28, y + 0.14, fz - tw * 0.4, M.vc, '#dcdcd6'); /* サッシの枠と室外機 */
            if (!NT && rnd() < 0.3) { const c = pick(['#f2f2ee', '#d7e3ee', '#e8d6c6', '#cfd8c0', '#f0e6b8']); if (fine()) bx(uw * 0.5, 0.55, 0.03, ux, y + 1.25, fz - tw * 0.85, M.vc, c); } /* v15.78f335 雨の日は干さない */ } } // 洗濯物
        else { bx(w - 0.3, 0.14, 1.4, x, y, fz - tw * 0.7, M.conc, '#c9c4b7'); bx(w - 0.3, 1.05, 0.12, x, y + 0.14, fz - tw * 1.4, M.wallP, '#e6e1d5'); // 廊下
          for (let k = 0; k < n; k++) { const ux = x - w / 2 + (k + 0.5) * uw; const dx = ux - uw * 0.25, wx = ux + uw * 0.15, dc = pick(['#7a8a96', '#8a7a68', '#6b7d6b']); bx(1.02, 2.02, 0.05, dx, y + 0.14, fz - tw * 0.02, M.vc, '#c9c5ba'); bx(0.85, 1.9, 0.05, dx, y + 0.14, fz - tw * 0.05, M.vc, dc); bx(0.3, 0.06, 0.04, dx, y + 1.25, fz - tw * 0.08, M.vc, '#d8d8d4'); bx(0.22, 0.12, 0.12, dx + 0.62, y + 2.1, fz - tw * 0.08, NT ? M.lit : M.vc, '#f2efe2'); /* v15.78f122 戸の枠・新聞受け・外灯 */
            bx(1.36, 0.96, 0.05, wx, y + 0.92, fz - tw * 0.02, G, '#b9bcc0'); bx(1.2, 0.8, 0.04, wx, y + 1.0, fz - tw * 0.05, gl(), '#5e6e7d'); for (let q = 0; q < 8; q++) bx(0.03, 0.9, 0.03, wx - 0.6 + q * 1.2 / 7, y + 0.95, fz - tw * 0.16, G, '#d2d5d6'); if (k % 3 === 1) bx(0.09, FH, 0.09, ux + uw * 0.47, y, fz - tw * 0.08, M.vc, '#bdb8ac'); /* 窓の枠と格子・雨どい */ } } }
      bx(w + 0.1, 0.5, d + 0.1, x, Y0 + h - 0.1, z, M.wallP, '#d2cdc0'); // 屋上の手すり壁
      if (rnd() < 0.6) bx(3.2, 2.4, 2.6, x + (rnd() - 0.5) * w * 0.5, Y0 + h + 0.4, z, M.wallP, '#c9c5bb'); // 高架水槽
      bx(0.06, 1.4, 1.0, x + w / 2 + 0.03, Y0 + h - 2.2, z, M.vc, '#2e5aa8'); // 号棟の番号（妻の青い板）
      return w; }
    if (type === 'zakkyo') { const fl = 3 + Math.floor(rnd() * (R.urban > 0.75 ? 5 : 3)), FH = 3.1; w = 7 + rnd() * 4; d = 10; h = fl * FH;
      const fc = pick(['#b9a48a', '#d3c7b0', '#a7a9a3', '#c9b9a0', '#9fa89a', '#c4a99a', '#e0dccf']), b = bx(w, h, d, x, Y0, z, M.tileW || M.wallP, fc); b.castShadow = b.receiveShadow = true;
      const fz = z - tw * d / 2, k = w > 9 ? 3 : 2, ww = (w - 1.2) / k - 0.4;
      for (let f = 1; f < fl; f++) { const y = Y0 + f * FH + 0.85; for (let q = 0; q < k; q++) { const wx = x - w / 2 + 0.6 + (q + 0.5) * (w - 1.2) / k; bx(ww + 0.14, 1.45, 0.06, wx, y - 0.07, fz - tw * 0.02, G, '#9a9d9f'); bx(ww, 1.3, 0.05, wx, y, fz - tw * 0.05, gl(), '#5d6e7e'); } }
      const sc = pick(['#f3efe4', '#1e3a8a', '#b91c1c', '#f5c400', '#14532d', '#fafafa', '#ea580c']); const kS = signK(x, z), nS = NT && rnd() < 0.7; bx(w - 0.3, 0.8, 0.12, x, Y0 + 2.75, fz - tw * 0.1, nS ? M.lit : M.vc, nS ? mulC(SIGN_C[kS][0], litC(kS)) : SIGN_C[kS][0]); signPl(g, kS, false, Math.min(w - 0.4, 6.2), 0.76, x, Y0 + 3.15, fz - tw * 0.17, tw > 0 ? Math.PI : 0, nS); // 1階の看板
      const op = NT ? rnd() < 0.5 : rnd() < 0.8; bx(w - 0.6, 2.3, 0.05, x, Y0 + 0.2, fz - tw * 0.04, M.vc, '#5b5750'); frontPl(g, op ? kS : 16 + (kS & 1), w - 0.7, 2.26, x, Y0 + 1.35, fz - tw * 0.08, tw > 0 ? Math.PI : 0, op && NT);
      const am = new T.Mesh(boxGeo(w - 0.3, 0.06, 1.2), M.vc); am.position.set(x, Y0 + 2.55, fz - tw * 0.6); am.rotation.x = -tw * 0.35; am.userData.col = pick(['#c2410c', '#1d4ed8', '#15803d', '#b91c1c', '#a16207']); g.add(am); if (snowDeep(R)) { const c = new T.Mesh(boxGeo(w - 0.26, 0.15, 1.02), M.vc); c.position.set(x, Y0 + 2.61, fz - tw * 0.71); c.rotation.x = -tw * 0.35; c.userData.col = '#f1f5fa'; g.add(c); } // テントの庇（v15.78f278 庇の雪）
      if (rnd() < 0.55) { const sh = Math.min(h - 4, 2.8 + rnd() * 3.4), sx = x + (rnd() < 0.5 ? -1 : 1) * (w / 2 - 0.55), sm = NT && rnd() < 0.7 ? M.lit : M.vc, sc2 = pick(['#f5f0e4', '#1e3a8a', '#eab308', '#f8fafc', '#991b1b']);
        bx(0.86, sh + 0.14, 0.36, sx, Y0 + 3.33, fz - tw * 0.46, M.vc, '#374151');
        bx(0.74, sh, 0.4, sx, Y0 + 3.4, fz - tw * 0.46, sm, SIGN_C[kS][0]); signPl(g, kS, true, 0.7, Math.min(sh * 0.76, 2.8), sx, Y0 + 3.4 + sh * 0.4, fz - tw * 0.67, tw > 0 ? Math.PI : 0, sm === M.lit);
        bx(0.76, Math.min(0.65, sh * 0.22), 0.42, sx, Y0 + 3.4 + sh - Math.min(0.65, sh * 0.22), fz - tw * 0.46, sm, sc2 === '#1e3a8a' || sc2 === '#991b1b' ? '#f5f0e4' : '#1e3a8a'); } // v15.78f97 袖看板に枠と上帯（細い赤縦線に見えていたのを解消）
      bx(w + 0.1, 0.4, d + 0.1, x, Y0 + h - 0.05, z, M.wallP, '#cfcac0');
      if (rnd() < 0.35) { const bw = w * (0.6 + rnd() * 0.3); for (const sd of [-1, 1]) bx(0.12, 1.2, 0.12, x + sd * bw * 0.4, Y0 + h, z, M.vc, '#6b6b6b'); const kR = signK(x + 3, z), nR = NT && rnd() < 0.5, rw = Math.min(bw, 7), rh = rw / 5.2; pick(['', '', '', '']); bx(rw, rh, 0.15, x, Y0 + h + 1.1, z - tw * 0.1, nR ? M.lit : M.vc, nR ? mulC(SIGN_C[kR][0], litC(kR)) : SIGN_C[kR][0]); signPl(g, kR, false, rw * 0.96, rh * 0.62, x, Y0 + h + 1.1 + rh / 2, z - tw * 0.19, tw > 0 ? Math.PI : 0, nR); } // 屋上の広告塔
      else if (rnd() < 0.5) bx(2.2, 2.0, 2.0, x + (rnd() - 0.5) * w * 0.4, Y0 + h + 0.35, z + tw * 1.5, M.wallP, '#c9c5bb');
      return w; }
    { const fl = 4 + Math.floor(rnd() * (R.urban > 0.75 ? 6 : 3)), FH = 3.4; w = 14 + rnd() * 8; d = 12; h = fl * FH + 0.6; // 事務所ビル（横長の窓・方立て）
      const b = bx(w, h, d, x, Y0, z, M.wallP, pick(['#cfcac0', '#bdb8ae', '#d8d3c8', '#a9adb0', '#c2b8a6'])); b.castShadow = b.receiveShadow = true;
      const fz = z - tw * d / 2, n = Math.max(3, Math.round((w - 1) / 2.4));
      for (let f = 1; f < fl; f++) { const y = Y0 + f * FH + 0.9; bx(w - 1.0, 1.55, 0.05, x, y, fz - tw * 0.03, NT && rnd() < 0.6 ? M.lit : G, '#5a6b7b');
        for (let q = 0; q <= n; q++) bx(0.12, 1.55, 0.12, x - (w - 1.0) / 2 + q * (w - 1.0) / n, y, fz - tw * 0.08, G, '#8d9296');
        bx(0.05, 1.55, d - 1.6, x + (tw > 0 ? 1 : -1) * (w / 2 + 0.03), y, z, NT && rnd() < 0.5 ? M.lit : G, '#5a6b7b'); }
      bx(w - 0.8, 2.6, 0.05, x, Y0 + 0.3, fz - tw * 0.03, NT ? M.lit : G, '#46525c'); const cn = new T.Mesh(boxGeo(5, 0.15, 2.2), M.vc); cn.position.set(x, Y0 + 3.1, fz - tw * 1.1); cn.userData.col = '#8a8d90'; g.add(cn); // 玄関の庇
      bx(w + 0.1, 0.6, d + 0.1, x, Y0 + h - 0.1, z, M.wallP, '#c3beb3'); bx(w * 0.3, 3.0, d * 0.35, x + w * 0.2, Y0 + h + 0.5, z + tw * 1.5, M.wallP, '#bdb8ae'); // 塔屋
      if (rnd() < 0.5) bx(3.0, 2.2, 3.0, x - w * 0.25, Y0 + h + 0.5, z, M.vc, '#9aa3a8'); // 冷却塔
      return w; }
  };
  // v15.74z19 地図データの目印を3Dで：神社（鳥居と社殿と杉）・寺（山門と本堂）・城（石垣と天守）。q.d＝線路からの距離
  // v15.74k9 学校（校庭・校舎・体育館・桜）・大学・病院・墓地・競技場を、地図データの位置と大きさで。q.d＝線路からいちばん近い所、q.len＝線路にそった長さ、q.dep＝奥行き
  // v15.78f328 木造の校舎：黒ずんだ下見板、ずらりと並ぶ白い格子窓、瓦かトタンの長い屋根、時計のある切妻の玄関。形の手本は旧上岡小学校（茨城）と田峯小学校（愛知）の写真（近年の写真。校舎は古い木造のまま）。間口・割合・色のちがいは作ったもの
  let mokM = null; const hash2 = (a, b) => { const v = Math.sin(a * 12.9898 + b * 0.78233) * 43758.5453; return v - Math.floor(v); };
  const mokWin = () => mokM || (mokM = (() => { const hs = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); }, S = 128, t = cvT(S * 4, 128, (c, W, H) => { for (let i = 0; i < 8; i++) { const X = i * 64, k = hs(i, 3), gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, k < 0.5 ? '#74838c' : '#5f6f79'); gr.addColorStop(0.45, '#3b464d'); gr.addColorStop(1, '#2a3236'); c.fillStyle = gr; c.fillRect(X, 0, 64, H); if (k > 0.8) { c.fillStyle = 'rgba(206,196,172,0.7)'; c.fillRect(X + (i % 2 ? 34 : 0), 0, 30, H); for (let j = 0; j < 5; j++) { c.fillStyle = 'rgba(120,108,84,0.25)'; c.fillRect(X + (i % 2 ? 34 : 0) + j * 6, 0, 2, H); } } if (k < 0.2) { c.fillStyle = 'rgba(190,200,198,0.42)'; c.fillRect(X, H * 0.52, 64, H * 0.48); }
      c.fillStyle = '#ddd7c7'; c.fillRect(X, 0, 3.5, H); c.fillRect(X + 60.5, 0, 3.5, H); c.fillRect(X, 0, 64, 5); c.fillRect(X, H - 7, 64, 7); c.fillRect(X, H * 0.28, 64, 4.5); c.fillRect(X + 31, 0, 3, H); c.fillRect(X, H * 0.52, 64, 2.5); c.fillRect(X, H * 0.76, 64, 2.5); c.fillStyle = 'rgba(30,26,22,0.55)'; c.fillRect(X, 0, 1.5, H); c.fillRect(X + 5, H * 0.28 + 5, 54, 2); } }); t.wrapS = T.RepeatWrapping; t.anisotropy = 8; return new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.45, metalness: 0.05 }); })());
  const mokuzo = (g, cx, z, s, R, o) => { const M = rideMats(), { w, fl, key, dS } = o, d = o.d || 8.6, h1 = (n) => { const v = Math.sin(key * 0.731 + n * 78.233) * 43758.5453; return v - Math.floor(v); }, L0 = LIGHT(), Y0 = -1.0, FH = 3.45, H = 0.55 + fl * FH;
    const bx = (W, Hh, D, px, py, pz, mt, col) => { const m = box(g, W, Hh, D, px, py, pz, mt); m.userData.col = col; m.castShadow = Hh > 1; m.receiveShadow = true; return m; }, zf = (e) => z - s * (d / 2 + e), zb = (e) => z + s * (d / 2 + e);
    const wc = ['#5e4c3d', '#6b5847', '#7b6a58', '#8d8474', '#a9a693'][Math.floor(h1(1) * 5)], tin = o.cold || h1(2) < 0.35, rc = dS ? '#dde5ee' : tin ? ['#8c4a3e', '#5c6e78', '#6d5148'][Math.floor(h1(3) * 3)] : ['#5b5d63', '#6a6a6c', '#8a5648', '#66606a'][Math.floor(h1(3) * 4)], rm = tin ? M.roofC : M.roofK, wm = M.wallS, pl = h1(4) < 0.6; /* 軒の下は白い漆喰 */
    bx(w + 0.1, 4.55, d + 0.1, cx, Y0 - 4, z, M.conc || M.vc, '#918c81'); bx(w, H - 0.55, d, cx, Y0 + 0.55, z, wm, wc);
    const nB = Math.max(3, Math.round((w - 1.2) / 9)), bw = (w - 1.2) / nB, wn = (W, px, y, pz) => { const n = Math.max(1, Math.round(W / 0.95)), ge = new T.BoxGeometry(W, 1.72, 0.07), U = ge.attributes.uv, k0 = Math.floor(h1(px + y) * 8) / 8; for (let i = 0; i < U.count; i++) U.setX(i, k0 + U.getX(i) * n / 8); const m = new T.Mesh(ge, mokWin()); m.position.set(px, y + 0.86, pz); m.userData.col = R.night ? '#8d9299' : '#ffffff'; g.add(m); };
    for (let f = 0; f < fl; f++) { const y = Y0 + 0.55 + f * FH; // 教室ごとに、柱と柱のあいだ全部が窓
      if (pl) for (const e of [zf(0.012), zb(0.012)]) bx(w - 0.1, 0.5, 0.05, cx, y + FH - 0.62, e, M.wallP || M.vc, '#dcd7c8');
      for (let b = 0; b < nB; b++) { const px = cx - w / 2 + 0.6 + (b + 0.5) * bw; if (!(f === 0 && o.door && Math.abs(px - cx - o.door) < bw * 0.45)) wn(bw - 0.7, px, y + 0.98, zf(0.03)); if (!L0) wn(bw - 1.6, px, y + 1.0, zb(0.03)); }
      if (!L0) { bx(w + 0.04, 0.07, 0.14, cx, y + 0.9, zf(0.05), M.vc, '#d6d0c0'); bx(w + 0.04, 0.06, 0.42, cx, y + 2.76, zf(0.2), dS ? M.vc : rm, dS ? '#eef2f7' : rc); } } // 窓台と、窓の上の小びさし
    if (!L0) for (let b = 0; b <= nB; b++) bx(0.17, H - 0.55, 0.09, cx - w / 2 + 0.6 + b * bw, Y0 + 0.55, zf(0.03), wm, wc);
    if (fl > 1 && !L0) bx(w + 0.06, 0.2, 0.07, cx, Y0 + 0.5 + FH, zf(0.02), M.vc, '#54463a');
    const kind = h1(5) < 0.55 ? 'hip' : 'gable', ov = 0.75, rf = putRoof(g, { kind, axis: 'x', rise: 0.29, over: ov }, w, d, cx, Y0 + H, z, dS ? M.snow || rm : rm, wm), W2 = w / 2 + ov, D2 = d / 2 + ov; g.children.slice(-(kind === 'gable' ? 2 : 1)).forEach((m, i) => { m.userData.col = i ? wc : rc; m.castShadow = true; });
    { const len = 2 * (kind === 'gable' ? W2 : W2 - D2); bx(len, tin ? 0.1 : 0.24, 0.32, cx, rf.top - 0.05, z, dS ? M.vc : rm, rc); for (const e of [-1, 1]) { bx(w + 2 * ov, 0.05, ov, cx, rf.eave - 0.05, z + e * (d / 2 + ov / 2), M.vc, '#cfc8b8'); if (!L0) bx(w + 2 * ov, 0.12, 0.13, cx, rf.eave - 0.14, z + e * (D2 + 0.06), M.vc, '#77736a'); } if (!L0) for (const e of [-1, 0, 1]) bx(0.1, H - 0.2, 0.1, cx + e * (w / 2 - 0.35), Y0, zf(0.14), M.vc, '#8a867b'); } // 棟・軒天・雨どい
    if (dS) for (const e of [-1, 1]) bx(w + 2 * ov, 0.34, 0.2, cx, rf.eave - 0.02, z + e * (D2 - 0.06), M.vc, '#b9c6d4'); // 軒先の厚い雪
    if (o.cold && !L0) for (let b = 0; b < nB; b++) for (let f = 0; f < fl; f++) { const px = cx - w / 2 + 0.6 + (b + 0.86) * bw, y = Y0 + 0.55 + f * FH + 2.5; bx(0.13, 0.13, 0.75, px, y, zf(0.36), M.vc, '#8f9496'); bx(0.13, 1.5, 0.13, px, y, zf(0.72), M.vc, '#8f9496'); bx(0.24, 0.08, 0.24, px, y + 1.5, zf(0.72), M.vc, '#6f7375'); } // 雪国の石炭ストーブの煙突
    if (o.door != null) { const px = cx + o.door, pw = 5.0, pd = 2.6, ph = 2.95, zp = zf(pd / 2); // 切妻の玄関と丸い時計
      bx(pw + 0.8, 0.45, pd + 0.8, px, Y0, zp, M.conc || M.vc, '#a7a297'); bx(pw - 1.4, 0.24, 0.6, px, Y0, zf(pd + 0.7), M.conc || M.vc, '#a7a297'); for (const e of [-1, 1]) bx(0.26, ph, 0.26, px + e * (pw / 2 - 0.2), Y0 + 0.45, zf(pd - 0.2), M.vc, '#d8d2c2'); bx(pw, 0.4, 0.16, px, Y0 + ph + 0.05, zf(pd - 0.2), M.vc, '#d8d2c2'); bx(pw - 1.1, 2.55, 0.1, px, Y0 + 0.45, zf(0.05), M.vc, '#3b332b'); for (const e of [-1.35, -0.45, 0.45, 1.35]) { bx(0.8, 1.15, 0.05, px + e, Y0 + 1.6, zf(0.12), M.glass || M.vc, '#5d6b72'); bx(0.84, 0.95, 0.05, px + e, Y0 + 0.5, zf(0.12), M.vc, '#9a8a72'); }
      const n0 = g.children.length, r2 = putRoof(g, { kind: 'gable', axis: 'z', rise: 0.36, over: 0.35 }, pw, pd + 1.2, px, Y0 + ph + 0.45, zf(pd / 2 - 0.6), dS ? M.snow || rm : rm, M.wallP || M.vc); g.children.slice(n0).forEach((m, i) => { m.userData.col = i ? '#ddd8ca' : rc; m.castShadow = true; });
      const cy2 = Y0 + ph + 0.45 + r2.rise * 0.4, cz = pd + 0.03, R0 = 0.42; for (const [q, e, c] of [[R0 * 1.14, 0, '#6b5a45'], [R0, 0.04, '#f6f4ea']]) { const m = new T.Mesh(cyl(q, q, 0.07, 18), M.vc); m.rotation.x = Math.PI / 2; m.position.set(px, cy2, zf(cz + e)); m.userData.col = c; g.add(m); } bx(0.06, R0 * 0.8, 0.03, px, cy2, zf(cz + 0.09), M.vc, '#23262a'); bx(R0 * 0.52, 0.07, 0.03, px + R0 * 0.24, cy2 - 0.03, zf(cz + 0.09), M.vc, '#23262a'); } };
  const bigPlace = (g, vb, q, x, zc, s, R, pick, GH, o2) => { const M = rideMats(), n0 = g.children.length, NT = R.night, d0 = Math.max(22, q.d), L = Math.max(20, Math.min(q.len, 140)), DP = Math.max(16, Math.min(q.dep, 150));
    const zAt = (dd) => zc + s * (d0 + dd), G = M.glass || M.vc, gl = () => (NT && rnd() < 0.5 ? M.lit : G);
    const block = (w, h, dp, cx2, dd, wall, fl) => { const z = zAt(dd); vb(w, h, dp, cx2, -1.0, z, wall, true); const fz = z - s * (dp / 2 + 0.03); for (let f = 0; f < fl; f++) { const y = -1.0 + 1.0 + f * (h - 1.2) / fl; const m = box(g, w - 1.2, 1.35, 0.05, cx2, y, fz, gl()); m.userData.col = '#55687a'; const n = Math.max(3, Math.round((w - 1.2) / 2.2)); for (let q = 0; q <= n; q++) vb(q % 4 ? 0.09 : 0.5, 1.39, 0.07, cx2 - (w - 1.2) / 2 + q * (w - 1.2) / n, y - 0.02, fz - s * 0.03, q % 4 ? '#c6c9ca' : wall); vb(w - 1.2, 0.07, 0.07, cx2, y + 0.9, fz - s * 0.03, '#c6c9ca'); } /* v15.78f122 学校・病院の窓に枠と柱（1本の色の帯に見えた） */ vb(w + 0.2, 0.5, dp + 0.2, cx2, h - 1.1, z, '#cfcbc0'); return z; };
    // v15.78f150 斜面の校庭・競技場は、低い側の地面まで届く土どめの上にのせる（板が山の前に浮いて見えた）
    const base = (w2, d2, dd) => { if (!GH) return; const zl = zAt(Math.min(DP, 60) * 0.5), z = zAt(dd), y0 = GH(x, zl); let lo = y0; for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 0, 1]) lo = Math.min(lo, GH(x + a * w2 / 2, z + b * d2 / 2)); const ex = Math.min(16, y0 - lo); if (ex > 0.4) { const m = vb(w2 + 0.6, ex + 0.4, d2 + 0.6, x, -1.12 - ex - 0.4, z, '#8f8a7c'); m.material = M.conc || m.material; } };
    if (q.kd === 'S' || q.kd === 'U') {
      if (q.kd === 'S') { const yd = o2.pad ? o2.pad.yd : Math.min(DP * 0.55, 70), yl = Math.min(L, 110), bw = Math.min(L * 0.85, 75), bu = -L * 0.05, dS = snowDeep(R); // v15.78f325 学校：校庭とまわりは ride_gakko.js
        const YK = GAKKO.put({ g, M, vb, x, x0: o2.x0, zAt, s, L, DP, yl, yd, D: yd + 26, bu, G: GH, cvU: o2.cvU, off: -1.0, pad: o2.pad, key: q.s + q.d * 3, sn: dS, light: LIGHT(), season: season(), grass: { spring: '#71864a', summer: '#5c753c', autumn: '#7f8448', winter: '#9a8f70' }[season()] || '#728a4a', hedge: { spring: '#6f8f4a', summer: '#5b7d3c', autumn: '#66793f', winter: '#5f6b42' }[season()] || '#66793f' });
        const zb0 = Math.min(DP, 60) * 0.5, seat = (n, uc, dc, h) => { const y = h - YK.G0(0, zb0); for (let k = n; k < g.children.length; k++) { const o = g.children[k]; if (o.userData.lx != null) continue; o.position.y += y; o.userData.lx = x; o.userData.lz = zAt(zb0); o.userData.rig = true; } }; // 建物ごとに、その場所の地面の高さにすえる
        let n = g.children.length; const hB = Math.max(YK.Y(bu, Math.min(yd + 2, YK.dE)), YK.Y(bu, Math.min(yd - 2, YK.dE)), ...[-0.5, 0.5].map((e) => Math.min(YK.Y(bu + e * bw, Math.min(yd + 2, YK.dE)), YK.Y(bu, Math.min(yd, YK.dE)) + 2.2))) /* v15.78f328 坂で高い方のはしが地面にうまらないように */, fl = L < 55 || (R.urban || 0) < 0.3 ? 3 : 4, hW = fl * 3.0 + 1.2;
        const kS = Math.round(q.len) * 7 + Math.round(q.dep) * 13, mk = hash2(kS, 5) /* どの列車から見ても同じ学校は同じ姿 */, UB = R.urban || 0, cold = R.region === 'hokkaido' || !!dS || R.region === 'snow';
        if (mk < (UB < 0.12 ? 0.55 : UB < 0.3 ? 0.38 : UB < 0.6 ? 0.16 : 0.04)) { // v15.78f328 木造の校舎。いなかほど多い（割合は作ったもの）
          const f2 = q.len > 75 || mk > 0.3 ? 2 : 1, w2 = Math.min(L * 0.8, f2 > 1 ? 62 : 50), ky = kS; mokuzo(g, x + bu, zAt(yd + 8), s, R, { w: w2, fl: f2, key: ky, dS, cold, door: w2 > 34 ? 0 : -w2 * 0.18 }); seat(n, bu, yd + 8, hB);
          const gz2 = Math.min(L / 2 - 11, w2 / 2 + 1); n = g.children.length; mokuzo(g, x + gz2, zAt(yd + 28), s, R, { w: 21, fl: 1, d: 12.5, key: ky, dS, cold: false }); seat(n, gz2, yd + 28, Math.max(hB, YK.Y(gz2, Math.min(yd + 18, YK.dE)))); // 講堂
          if (DP > yd + 34 && L > 60) { n = g.children.length; const wr = w2 * 0.62, ur = bu - w2 * 0.17; mokuzo(g, x + ur, zAt(yd + 25), s, R, { w: wr, fl: 1, key: ky, dS, cold }); seat(n, ur, yd + 25, hB); } // うしろの平屋の校舎
          if (!LIGHT()) for (let k = 0, m = Math.round(w2 / 4.2); k < m; k++) { const u = bu - w2 / 2 + (k + 0.5) * w2 / m; if (Math.abs(u - bu) < 4.5 || hash2(k, ky) < 0.25) continue; n = g.children.length; tree(g, vb, x + u, zAt(yd + 1.6), R, pick, 'bush'); for (let j = n; j < g.children.length; j++) { const o = g.children[j], f = 0.5 + hash2(k + 9, ky) * 0.3; o.scale.multiplyScalar(f); o.userData.lx = o.position.x; o.userData.lz = o.position.z; o.position.y += YK.Y(u, Math.min(yd + 1.6, YK.dE)) - YK.G0(u, yd + 1.6) + 0.4; } } // 校舎の前の植えこみ
        } else {
        const zb = block(bw, hW, 11, x + bu, yd + 8, ['#ecebe4', '#e3ddcf', '#dcdad2'][Math.floor(Math.abs(q.s) / 7) % 3], fl); vb(bw + 0.4, 4, 11.4, x + bu, -4.95, zb, '#9f9b90'); // 3〜4階の校舎と基礎
        { const c = new T.Mesh(cyl(0.95, 0.95, 0.1, 18), M.vc); c.rotation.x = Math.PI / 2; c.position.set(x + bu, hW - 2.62, zb - s * 5.62); c.userData.col = '#f8f8f2'; g.add(c); const f = new T.Mesh(cyl(1.08, 1.08, 0.08, 18), M.vc); f.rotation.x = Math.PI / 2; f.position.set(x + bu, hW - 2.62, zb - s * 5.59); f.userData.col = '#5a6064'; g.add(f); vb(0.09, 0.78, 0.05, x + bu, hW - 2.62, zb - s * 5.7, '#23262a'); vb(0.5, 0.11, 0.05, x + bu + 0.25, hW - 2.68, zb - s * 5.7, '#23262a'); } vb(6.4, 0.28, 3.4, x + bu, 2.15, zb - s * 7.1, '#d9d5ca', true); for (const e of [-2.8, 2.8]) vb(0.32, 3.15, 0.32, x + bu + e, -1.0, zb - s * 8.5, '#d9d5ca'); vb(4.6, 2.5, 0.08, x + bu, -0.95, zb - s * 5.6, '#4b555a'); /* 時計と玄関 */ vb(3.4, 2.0, 2.4, x + bu + bw * 0.3, hW - 0.7, zb, '#c4c8c6'); vb(5.5, 2.6, 5, x + bu - bw * 0.28, hW - 0.7, zb + s * 1.5, '#dcd8cd'); seat(n, bu, yd + 8, hB); // 屋上の水そうと塔屋
        n = g.children.length; const gu = Math.min(L / 2 - 14, bw / 2 + 4), gz = zAt(yd + 30); vb(26, 12, 20, x + gu, -5, gz, '#d9d4c8', true); const rf = box(g, 26.4, 1.2, 21, x + gu, 6.6, gz, M.vc); rf.userData.col = dS ? '#eef2f7' : '#6b7d86'; for (let k = 0; k < 5; k++) { const m = box(g, 3.4, 1.5, 0.06, x + gu - 9.6 + k * 4.8, 4.1, gz - s * 10.04, G); m.userData.col = '#55687a'; } seat(n, gu, yd + 30, Math.max(hB, YK.Y(gu, Math.min(yd + 18, YK.dE)))); } // 体育館
        for (let tx = x - yl / 2 + 3, k = 0; tx < x + yl / 2; tx += 9, k++) { const n2 = g.children.length, dd = 1.5 + rnd(); tree(g, vb, tx, zAt(dd + 0.9), R, pick, 'broad'); if (Math.abs(Math.sin(k * 7.3 + q.s * 0.31) * 43758.5) % 1 < 0.42) { while (g.children.length > n2) g.remove(g.children[g.children.length - 1]); continue; } for (let j = n2; j < g.children.length; j++) { const o = g.children[j]; o.userData.lx = o.position.x; o.userData.lz = o.position.z; o.position.y += YK.Y(tx - x, dd + 0.9) - YK.G0(tx - x, dd + 0.9); } } } // 校庭のまわりの桜
      else { const nb = 2 + Math.floor(rnd() * 3); for (let k = 0; k < nb; k++) block(24 + rnd() * 16, 12 + rnd() * 10, 14, x - L / 2 + (k + 0.5) * L / nb, 10 + rnd() * Math.min(40, DP * 0.5), pick(['#d8d2c4', '#c9b8a4', '#e4e0d6', '#b9b2a6']), 4 + Math.floor(rnd() * 2));
        for (let k = 0; k < 6; k++) tree(g, vb, x - L / 2 + rnd() * L, zAt(2 + rnd() * 8), R, pick, 'broad'); } }
    else if (q.kd === 'H') { const bw = Math.min(L * 0.8, 55), fH = bw > 44 && R.urban > 0.3 ? 6 : bw > 30 ? 4 : 3, hH = fH * 3 + 1, z = block(bw, hH, 15, x, Math.min(20, DP * 0.3) + 8, '#efe9dc', fH); vb(bw * 0.4, 3.2, 9, x - bw * 0.2, hH - 1, z, '#e4ddcc'); /* v15.78f145 小さい町の病院は3〜4階（1981年の姿） */
      const wS = Math.min(12, bw * 0.42), hS = wS / 6.4; for (const q of [-0.4, 0.4]) vb(0.14, 1.2, 0.14, x + q * wS, hH - 1, z - s * 7.2, '#6b6b6b'); vb(wS, hS, 0.16, x, hH - 0.5, z - s * 7.3, '#1f4f8f'); signPl(g, fH > 4 ? 17 : 16, false, wS * 0.97, hS * 0.78, x, hH - 0.5 + hS / 2, z - s * 7.4, s > 0 ? Math.PI : 0, NT); vb(L * 0.8, 0.12, Math.min(18, DP * 0.3), x, -1.08, zAt(Math.min(18, DP * 0.3) / 2 + 1), '#7a7a76'); } // 病院（看板と駐車場）
    else if (q.kd === 'C' && HAKA && GH && !LIGHT()) { const cl = Math.min(L, 56), cd = Math.min(DP, 34), dS = snowDeep(R), nS = winterSnow(R); HAKA.put({ g, M, vb, x, L: cl, D: cd, zAt, s, pad: o2.pad, key: q.s + q.d * 3, sn: dS || nS, G: GH, dirt: '#a99c84', grass: { spring: '#71864a', summer: '#5c753c', autumn: '#6c7f48', winter: '#9a8f70' }[season()] || '#728a4a', hedge: { spring: '#6f8f4a', summer: '#5b7d3c', autumn: '#66793f', winter: '#5f6b42' }[season()] || '#66793f', tree: (tx, tz, k) => tree(g, vb, tx, tz, R, pick, k) }); } // v15.78f324 村の墓地（ride_haka.js）
    else if (q.kd === 'C') { const deepS = snowDeep(R), cl = Math.min(L, 56), cd = Math.min(DP, 34); const nx = Math.max(1, Math.round(cl / 12)), cw = cl / nx, lift = (o, xx, zz) => { o.userData.lx = x - cl / 2 + (Math.min(nx - 1, Math.floor((xx + cl / 2) / cw)) + 0.5) * cw; o.userData.lz = zAt((Math.floor(zz / 5.2) + 0.5) * 5.2); return o; }; let nGr = 0;
      for (let a = 0; a < nx; a++) for (let b = 0; b < cd - 1; b += 5.2) lift(vb(cw + 0.05, 2.6, 5.25, x - cl / 2 + (a + 0.5) * cw, -3.53, zAt(b + 2.6), deepS ? '#e6ebf1' : '#a39e92'), -cl / 2 + (a + 0.5) * cw, b + 2.6); // v15.78f150 段々の墓地：ますごとに地面の高さに合わせる（斜面で1枚の板が宙に浮いていた） // 墓地：灰色の墓石の列
      for (let zz = 2; zz < cd - 1 && nGr < 170; zz += 2.6) for (let xx = -cl / 2 + 1; xx < cl / 2 - 1 && nGr < 170; xx += 1.9 + rnd() * 0.5) { if (rnd() < 0.12) continue; const h = 0.9 + rnd() * 0.5, c = pick(['#8d8c88', '#9a9893', '#6f6e6b', '#b0aea8', '#7d7b77']); lift(vb(0.9, 0.3, 0.8, x + xx, -1.0, zAt(zz), deepS ? '#e3e8ee' : '#b5b0a5'), xx, zz); if (deepS) lift(vb(0.54, 0.2, 0.46, x + xx, -0.72 + h, zAt(zz), '#e9eef4'), xx, zz); /* v15.78f277 墓石の上の雪 */ lift(vb(0.42, h, 0.36, x + xx, -0.7, zAt(zz), c), xx, zz); nGr++; }
      for (let k = 0; k < 4; k++) tree(g, vb, x - cl / 2 + rnd() * cl, zAt(cd + 2 + rnd() * 5), R, pick, rnd() < 0.5 ? 'cedar' : 'pine'); }
    else if (q.kd === 'D') { const fl = Math.min(L, 120), fd = Math.min(DP, 90); vb(fl, 0.12, fd, x, -1.08, zAt(fd / 2 + 4), '#5f8a42'); base(fl, fd, fd / 2 + 4); // 競技場：芝・スタンド・照明塔
      const st = vb(fl, 9, 14, x, -1.0, zAt(fd + 11), '#b8b3a8', true); st.rotation.x = s * 0.35; vb(fl * 0.6, 3, 5, x, 8, zAt(fd + 16), '#9c978c');
      for (const [ax, az] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const lx = x + ax * (fl / 2 + 2), lz = zAt(az ? fd + 6 : 2); vb(0.7, 34, 0.7, lx, -1.0, lz, '#8f949a', true); const lb = vb(5, 3, 0.8, lx, 33, lz, '#f5f5f0'); if (NT) lb.material = M.lit; } }
    for (let k = n0; k < g.children.length; k++) { const o = g.children[k]; if (o.userData.lx == null) { o.userData.lx = x; o.userData.lz = zAt(Math.min(DP, 60) * 0.5); } } };
  const landmark = (g, vb, q, x, zc, s, R, pick, GH) => { const M = rideMats(), n0 = g.children.length; if (window.__lmDbg) window.__lmDbg.push({ kd: q.kd, name: q.name, x, z: zc + s * (q.kd === "k" ? Math.max(150, Math.min(420, q.d)) : Math.max(16, Math.min(150, q.d)) + (q.kd === "t" ? 22 : 16)), zc, g });
    const cy = (r0, r1, h, px, py, pz, col) => { const m = new T.Mesh(cyl(r0, r1, h, 10), M.vc); m.userData.col = col; m.position.set(px, py + h / 2, pz); m.castShadow = true; g.add(m); return m; };
    const roof = (kind, w, d, px, y, pz, col, rise, over) => { const b = g.children.length, rf = putRoof(g, { kind, axis: 'x', rise, over }, w, d, px, y, pz, M.roofK, M.wallP); g.children.slice(b).forEach((m, k) => { m.userData.col = k === 0 ? col : '#e8e2d2'; m.castShadow = true; }); return rf; };
    const at = (z, from) => { const h = GH(x, z) - g.position.y; for (let k = from; k < g.children.length; k++) { const o = g.children[k]; o.position.y += h; o.userData.noLift = true; o.userData.lx = x; o.userData.lz = z; } }; // 高さはここで1回だけ（外の「地形にのせる」と二重にならないように）
    if (q.kd === 's') { const zt = zc + s * Math.max(16, Math.min(150, q.d)), zh = zt + s * 16, red = '#c8412c', b = g.children.length;
      for (const dx of [-2.6, 2.6]) cy(0.32, 0.38, 5.4, x + dx, -1.0, zt, red);
      vb(8.6, 0.42, 0.8, x, 4.35, zt, '#1f1a17', true); vb(7.6, 0.4, 0.6, x, 3.95, zt, red, true); vb(6.6, 0.32, 0.36, x, 3.0, zt, red, true); vb(0.5, 0.9, 0.18, x, 3.1, zt, '#1f1a17'); at(zt, b);
      const b2 = g.children.length; vb(3.2, 0.12, 14, x, -1.0, zt + s * 8, '#cfc8b4'); vb(7.5, 3.4, 6.5, x, -0.6, zh, '#7a5236', true); vb(8.2, 0.4, 7.2, x, -1.0, zh, '#8f8a7e'); roof('irimoya', 7.5, 6.5, x, 2.8, zh, pick(['#4f7a6a', '#5a4636', '#3d4246']), 0.6, 1.1); at(zh, b2);
      for (let k = 0; k < 9; k++) { const a = rnd() * Math.PI * 2, r = 9 + rnd() * 12; tree(g, vb, x + Math.cos(a) * r, zh + Math.sin(a) * r * 0.8, R, pick, 'cedar'); } // 鎮守の森
      return; }
    if (q.kd === 't') { const zg = zc + s * Math.max(18, Math.min(PAGODA_RE().test(q.name || '') ? 600 : 150, q.d)), zh = zg + s * 22, b = g.children.length;
      vb(7, 0.5, 4, x, -1.0, zg, '#8f8a7e'); for (const dx of [-2.4, 2.4]) vb(0.5, 4, 0.5, x + dx, -0.5, zg, '#6b4a30', true); roof('irimoya', 7, 4, x, 3.5, zg, '#3f4247', 0.55, 1.2); at(zg, b); // 山門
      const b2 = g.children.length; vb(4, 0.12, 18, x, -1.0, zg + s * 11, '#cfc8b4'); vb(15, 1.2, 12, x, -1.0, zh, '#8f8a7e'); vb(13, 4.8, 10, x, 0.2, zh, '#6e4a2e', true); vb(13.2, 0.4, 10.2, x, 4.4, zh, '#e8e2d2');
      roof('irimoya', 13, 10, x, 5.0, zh, '#3f4247', 0.62, 2.2); at(zh, b2);
      if (PAGODA_RE().test(q.name || '')) { const px = x + 20, b3 = g.children.length; let y = -1.0; vb(46, 0.12, 36, x + 8, -1.06, zh, '#bfb8a4'); for (let k = 0; k < 10; k++) { const a2 = 1.2 + rnd() * 3.9, tx = x + 8 + Math.cos(a2) * 26, tz = zh + Math.sin(a2) * 20; tree(g, vb, tx, tz, R, pick, rnd() < 0.5 ? 'pine' : 'broad'); } vb(12, 1.2, 12, px, y, zh, '#8f8a7e'); y += 1.2; /* 境内の砂利 */ // v15.78f22 五重塔（見どころの寺）
        for (let t = 0; t < 5; t++) { const w = 8.4 - t * 0.7, h = t ? 3.0 : 4.0; vb(w, h, w, px, y, zh, '#6b5338', true); vb(w + 0.3, 0.5, w + 0.3, px, y + h - 0.5, zh, '#e8e2d2'); y += h; const rf = roof('hip', w, w, px, y - 0.1, zh, '#4a4a48', 0.3, 3.4); y = y - 0.1 + rf.rise * 0.75; }
        vb(0.45, 10, 0.45, px, y, zh, '#8a6a3a'); for (let k = 0; k < 9; k++) vb(1.3, 0.16, 1.3, px, y + 2 + k * 0.8, zh, '#8a6a3a'); at(zh, b3); }
      for (let k = 0; k < 6; k++) { const a = rnd() * Math.PI * 2, r = 11 + rnd() * 10; tree(g, vb, x + Math.cos(a) * r, zh + Math.sin(a) * r * 0.8, R, pick, rnd() < 0.5 ? 'pine' : 'broad'); }
      return; }
    if (q.kd === 'k') { const z = zc + s * Math.max(150, Math.min(420, q.d)), b = g.children.length, hs = Math.abs(Math.sin((q.s || 0) * 0.013 + x * 0.001) * 43758.5) % 1; // v15.78f21 城：見本の区間（小田原城）と同じ作りを全国に。堀・段々の石垣・四重の天守（両面に窓）・しゃちほこ・松
      const B = (w, h, dd, y, col, m) => { const o = box(g, w, h, dd, x, y, z, m || M.vc); o.userData.col = col; o.castShadow = o.receiveShadow = true; return o; };
      B(66, 1.6, 60, -2.62, '#5f7a46'); const mw = B(60, 0.05, 54, -0.97, '#4d6470', M.water || M.vc); mw.castShadow = false; B(50, 2.2, 44, -2.7, '#5f7a46'); // 水堀と、その内の草地
      for (let k = 0; k < 4; k++) B(30 - k * 1.6, 2.4, 26 - k * 1.6, -1.0 + k * 2.4, '#a8a08c', M.stone || M.vc); // 石垣（反りの代わりに段々）
      const sc = 0.85 + hs * 0.35, wall = /^(松本|岡山|熊本|松江|広島|丸岡)/.test(q.name || '') ? '#2b2b2e' : '#f1efe8', fl = [[19, 15, 5.2], [16, 12.5, 4.2], [12.5, 10, 3.8], [9, 7.5, 3.6]].map(([w, dd, h]) => [w * sc, dd * sc, h]); let y = -1.0 + 9.6; // 黒い下見板の天守（松本城・岡山城・熊本城・松江城・広島城・丸岡城）
      fl.forEach(([w, dd, h], k) => { B(w, h, dd, y, wall, M.wallP || M.vc); if (wall !== '#f1efe8') B(w + 0.06, 0.55, dd + 0.06, y + h - 0.55, '#efece4'); /* 黒い天守も軒下は白い漆喰 */ for (const sz of [-1, 1]) for (let wx = -w / 2 + 1.6; wx < w / 2 - 1; wx += 2.6) { const o = box(g, 0.9, 0.9, 0.06, x + wx, y + h * 0.45, z + sz * (dd / 2 + 0.03), M.vc); o.userData.col = wall === '#f1efe8' ? '#2a2a2a' : '#d8d4c8'; }
        y += h; const rf = roof(k === 3 ? 'irimoya' : 'hip', w, dd, x, y, z, '#4a4f55', k === 3 ? 0.55 : 0.32, k === 3 ? 1.3 : 1.6); if (k < 3) y += 0.9; else y = rf.top; });
      for (const sx of [-1, 1]) { const o = box(g, 0.5, 1.4, 0.5, x + sx * 3.2 * sc, y - 1.0, z, M.vc); o.userData.col = '#c9a227'; } // しゃちほこ
      at(z, b);
      for (let k = 0; k < 9; k++) { const ang = rnd() * 6.28, r = 18 + rnd() * 3.5, tx = x + Math.cos(ang) * r, tz = z + Math.sin(ang) * r * 0.85; tree(g, vb, tx, tz, R, pick, rnd() < 0.7 ? 'pine' : null); } // 城の松
      return; }
  };
  // 景色の家（地域の屋根の色・壁の色）。夜は窓に明かり
  let LW = 0; // いま作った家の幅
  const house = (g, vb, x, z, R, pick, tall, dense, shop) => { if (LM_CLEAR.length && LM_CLEAR.some((c) => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1)) return 0; LW = 0; const n0 = g.children.length, ww = houseIn(g, vb, x, z, R, pick, tall, dense, shop);
    // v15.78f211 農村の大きめの家のうち少しを、かやぶきの農家に。ふつうの家を一度作ってから入れかえる（乱数の順が変わらず、ほかの家や木が動かない）
    if (KAYA && !tall && !dense && !shop && LW > 8.2 && !((R.urban || 0) > 0.3)) { const h = Math.abs(Math.sin(x * 1.93 + z * 4.57) * 7351.7) % 1, q = KAYA.pick(h, R.region); if (q) { const M = rideMats(), tr = Object.values(M.trees).filter((m) => m && m.isMaterial), old = g.children.splice(n0); for (const o of old) { if (tr.includes(o.material)) g.children.push(o); else o.parent = null; } KAYA.put(g, M, x, z, Math.sign(z - R.zc) || 1, { ...q, snow: winterSnow(R), dry: fine() && !R.night && !winterSnow(R), lit: R.night && h * 91 % 1 < 0.75 }); } }
    if (!dense && !shop && snowDeep(R)) fuki(g, x, z, R, n0);
    for (let k = n0; k < g.children.length; k++) { g.children[k].userData.lx = x; g.children[k].userData.lz = z; } return ww; };
  // v15.78f277 雪の深い地方の家の足もと：屋根から落ちた雪と吹きだまり（家が雪原に箱のように置いてあった）
  const fuki = (g, x, z, R, n0) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const M = rideMats();
    for (const o of g.children.slice(n0)) { const p = o.geometry && o.geometry.parameters, w = o.scale.x, h = o.scale.y, d = o.scale.z; if (!p || !p.width || !p.depth || o.rotation.y || p.height * h < 1.9 || p.width * w < 2.4 || p.depth * d < 2.4 || o.position.y - p.height * h / 2 > 0) continue; x0 = Math.min(x0, o.position.x - p.width * w / 2); x1 = Math.max(x1, o.position.x + p.width * w / 2); z0 = Math.min(z0, o.position.z - p.depth * d / 2); z1 = Math.max(z1, o.position.z + p.depth * d / 2); }
    const W = Math.round((x1 - x0) * 2) / 2, D = Math.round((z1 - z0) * 2) / 2; if (!(W > 3 && W < 22 && D > 3 && D < 20)) return; const v = Math.floor(Math.abs(Math.sin(x * 3.1 + z * 7.7) * 7351.7) % 3), fr = (R.zc != null && z < R.zc) ? 1 : -1; // fr＝線路の側（玄関が多いので低く）
    const ge = G(`fuki${W}_${D}_${v}`, () => { const P = [], N = [], U = [], n = 7, hs = (a) => { const q = Math.sin(a * 12.9898 + v * 31.7) * 43758.5453; return q - Math.floor(q); }, tri = (...L) => { const [a, b, c] = L, u = b.map((q, i) => q - a[i]), w = c.map((q, i) => q - a[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m) || 1; for (const q of L) { P.push(...q); N.push(m[0] / l * 0.5, (m[1] / l + 1) * 0.5, m[2] / l * 0.5); U.push(q[0] / 2, q[2] / 2); } }, quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
      const cor = [[-W / 2, D / 2], [W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]]; for (let e = 0; e < 4; e++) { const [ax, az] = cor[e], [bx, bz] = cor[(e + 1) % 4], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, ox = -tz * -1, oz = tx * -1, big = e === 2 ? 1 : e === 0 ? 0.45 : 0.7, H = (i) => big * (0.45 + 0.5 * hs(e * 10 + (i % n))) * (i === 0 || i === n ? 0.6 : 1), pt = (i, o, y) => { const t = i / n * L, k = o / 1.7 * (i === 0 ? -1 : i === n ? 1 : 0) * 1.2; return [ax + tx * (t + k) - ox * o * 1, y, az + tz * (t + k) - oz * o]; };
        for (let i = 0; i < n; i++) { const o1 = 0.75, o2 = 1.7 + big; quad(pt(i, o1, H(i) * 0.75), pt(i + 1, o1, H(i + 1) * 0.75), pt(i + 1, -0.02, H(i + 1)), pt(i, -0.02, H(i))); quad(pt(i, o2, -0.12), pt(i + 1, o2, -0.12), pt(i + 1, o1, H(i + 1) * 0.75), pt(i, o1, H(i) * 0.75)); } }
      { const S = {}, ky = (i) => `${Math.round(P[i] * 50)},${Math.round(P[i + 1] * 50)},${Math.round(P[i + 2] * 50)}`; for (let i = 0; i < P.length; i += 3) { const a = S[ky(i)] = S[ky(i)] || [0, 0, 0]; for (let q = 0; q < 3; q++) a[q] += N[i + q]; } for (let i = 0; i < P.length; i += 3) { const a = S[ky(i)], l = Math.hypot(...a) || 1; for (let q = 0; q < 3; q++) N[i + q] = a[q] / l; } } /* v15.78f378 角をならす */
      const g2 = new T.BufferGeometry(); for (const [k, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g2.setAttribute(k, new T.BufferAttribute(new Float32Array(A), c)); return g2; });
    const m = new T.Mesh(ge, M.snow || M.vc); m.userData.col = '#f1f4f8'; /* v15.78f378 まわりの雪原と同じ材料（白い板に見えた） */ m.position.set((x0 + x1) / 2, -1.02, (z0 + z1) / 2); m.rotation.y = fr > 0 ? 0 : Math.PI; m.receiveShadow = true; g.add(m); };
  const houseIn = (g, vb, x, z, R, pick, tall, dense, shop) => {
    const RL = REGION_LOOK[R.region] || REGION_LOOK.mild, M = rideMats();
    if (tall) return bldg(g, x, z, R, pick, M);
    // v15.74z18 家の形を作り直し：基礎・軒天と鼻隠し・アルミサッシの窓・雨戸と戸袋・霧除け庇・掃き出し窓と縁側・2階のベランダと物干し・玄関の庇・部分二階
    const w = shop ? 5.4 + rnd() * 2.2 : dense ? 5.8 + rnd() * 2.4 : 6.5 + rnd() * 4, d = shop ? 7.5 : 5.5 + rnd() * 2, two = shop || rnd() < (dense ? 0.6 : 0.45), WP = pick(RL.walls), RP = pick(roofsAt(R)), wall = aged(WP[0]), roof = aged(RP[0]);
    const wm = WP[1] === 'siding' ? M.wallS : M.wallP, rm = RP[1] === 'kawara' ? M.roofK : M.roofC, tw = Math.sign(z - R.zc) || 1; // tw：線路から見て奥へ
    LW = w; const Y0 = -1.0, BASE = 0.45, H1 = 2.85, part = !shop && two && rnd() < 0.4, h = two && !part ? 5.5 : H1, G = M.glass || M.vc, MT = G; // 枠もガラスと同じ材質（描く回数を減らす）
    const bx = (W, Hh, D, px, py, pz, mt, col) => { const m = box(g, W, Hh, D, px, py, pz, mt); m.userData.col = col; return m; };
    const pl = (W, D, px, py, pz, tilt, mt, col, side) => { const m = new T.Mesh(boxGeo(side ? D : W, 0.06, side ? W : D), mt); m.position.set(px, py, pz); if (side) m.rotation.z = tilt; else m.rotation.x = tilt; m.userData.col = col; g.add(m); if (snowDeep(R) && !side) { const c = new T.Mesh(boxGeo(W + 0.04, 0.15, D * 0.84), M.vc); c.position.set(px, py + 0.1 - D * 0.09 * Math.sin(Math.abs(tilt)), pz + Math.sign(tilt) * D * 0.09); c.rotation.x = tilt; c.userData.col = '#f1f5fa'; g.add(c); } /* v15.78f278 庇の雪 */ return m; };
    const zo = (o) => z - tw * (d / 2 + o); // 正面（線路側）の壁から o だけ外
    bx(w + 0.08, BASE, d + 0.08, x, Y0, z, M.conc, pick(['#8f8c85', '#9a968e', '#85827b'])); // 基礎
    const wb = bx(w, h - BASE, d, x, Y0 + BASE, z, wm, wall); wb.castShadow = wb.receiveShadow = true;
    const fas = rnd() < 0.55 ? '#3a3632' : '#e2ddd2', fasc = (len, px, py, pz, side) => bx(side ? 0.05 : len, 0.2, side ? len : 0.05, px, py, pz, M.vc, fas);
    const roofOn = (rw, rd, px, top, pz, lk) => { const before = g.children.length, rf = putRoof(g, lk, rw, rd, px, top, pz, rm, wm); g.children.slice(before).forEach((m, k) => { m.userData.col = k === 0 ? roof : wall; m.castShadow = m.receiveShadow = true; });
      const ov = lk.over, ax = lk.axis === 'z', ey = rf.eave - 0.05, sof = '#d9d3c6';
      if (ov > 0.01) {
        if (!ax) { for (const sd of [-1, 1]) { bx(rw + 2 * ov, 0.04, ov, px, ey, pz + sd * (rd / 2 + ov / 2), M.vc, sof); fasc(rw + 2 * ov, px, ey - 0.16, pz + sd * (rd / 2 + ov), false); }
          if (lk.kind !== 'gable') for (const sd of [-1, 1]) bx(ov, 0.04, rd, px + sd * (rw / 2 + ov / 2), ey, pz, M.vc, sof); }
        else { for (const sd of [-1, 1]) { bx(ov, 0.04, rd + 2 * ov, px + sd * (rw / 2 + ov / 2), ey, pz, M.vc, sof); fasc(rd + 2 * ov, px + sd * (rw / 2 + ov), ey - 0.16, pz, true); } }
      }
      // v15.78f150 棟瓦（トタンは棟の包み板）と、両はしの鬼瓦
      { const rw2 = ax ? rd : rw, rd2 = ax ? rw : rd, W2 = rw2 / 2 + ov, D2 = rd2 / 2 + ov, r = Math.max(0, W2 - D2), hL = lk.kind === 'gable' ? W2 : lk.kind === 'hip' ? r : 0; if (hL > 0.4 && ov > 0.01) { const kw = rm === M.roofK, kh = kw ? 0.17 : 0.06, kb = kw ? 0.24 : 0.3; bx(ax ? kb : hL * 2, kh, ax ? hL * 2 : kb, px, rf.top - 0.04, pz, rm, roof); if (kw) for (const e of [-1, 1]) bx(ax ? 0.3 : 0.1, 0.27, ax ? 0.1 : 0.3, px + (ax ? 0 : e * hL), rf.top - 0.06, pz + (ax ? e * hL : 0), rm, roof); } }
      return rf; };
    // v15.78f306 夜の窓の明かり：障子・厚いカーテン・レースと部屋のかげ・すりガラスの4つを1枚の絵に（平らなクリーム色の紙に見えた）。色あいは家ごと（電球と蛍光灯）
    const litA = () => amaC.lit || (amaC.lit = (() => { const hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); }, S = 128, t = cvT(S * 4, 160, (c, W, H) => {
      const glow = (i, cy, a, b) => { const X = i * S, gr = c.createRadialGradient(X + S / 2, H * cy, 6, X + S / 2, H * cy, H * 0.95); gr.addColorStop(0, a); gr.addColorStop(1, b); c.fillStyle = gr; c.fillRect(X, 0, S, H); };
      glow(0, 0.3, '#fff6dc', '#c9a870'); c.fillStyle = 'rgba(92,62,36,0.85)'; for (let i = 0; i <= 4; i++) c.fillRect(Math.min(S - 3, i * S / 4), 0, i % 4 ? 2.4 : 5, H); for (let i = 0; i <= 6; i++) c.fillRect(0, Math.min(H - 4, i * H / 6), S, i % 6 ? 2.4 : 5); c.fillStyle = 'rgba(70,48,30,0.92)'; c.fillRect(0, H * 0.86, S, H * 0.14);
      glow(1, 0.35, '#e8b878', '#8a5a34'); for (let i = 0; i < 15; i++) { const x = S + i * S / 15, w = S / 15; c.fillStyle = `rgba(60,30,14,${0.16 + hs(i, 1) * 0.2})`; c.fillRect(x, 0, w * 0.45, H); c.fillStyle = 'rgba(255,232,190,0.16)'; c.fillRect(x + w * 0.55, 0, w * 0.3, H); } c.fillStyle = 'rgba(255,240,205,0.95)'; c.fillRect(S * 1.5 - 2, 0, 4, H);
      glow(2, 0.18, '#fff8e6', '#b99560'); c.fillStyle = 'rgba(80,58,40,0.62)'; c.fillRect(S * 2 + 12, H * 0.5, 34, H * 0.5); c.fillRect(S * 2 + 78, H * 0.68, 50, H * 0.32); c.fillRect(S * 2 + 60, 0, 2, 22); c.fillStyle = '#fffdf4'; c.beginPath(); c.ellipse(S * 2 + 61, 27, 21, 6, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(58,44,34,0.55)'; c.beginPath(); c.arc(S * 2 + 66, H * 0.6, 9, 0, 7); c.fill(); c.fillRect(S * 2 + 54, H * 0.66, 25, H * 0.34); for (let i = 0; i < 12; i++) { c.fillStyle = `rgba(255,246,226,${0.1 + hs(i, 5) * 0.16})`; c.fillRect(S * 2 + i * S / 12, 0, S / 22, H); }
      glow(3, 0.4, '#f6ecd0', '#a08a62'); for (let i = 0; i < 90; i++) { c.fillStyle = hs(i, 7) < 0.5 ? 'rgba(255,250,232,0.10)' : 'rgba(90,72,48,0.10)'; c.fillRect(S * 3 + hs(i, 8) * (S - 12), hs(i, 9) * H, 5 + hs(i, 10) * 16, 5 + hs(i, 11) * 16); } c.fillStyle = 'rgba(86,70,52,0.6)'; c.fillRect(S * 3, H * 0.62, S, 3); }); t.anisotropy = 4; return new T.MeshBasicMaterial({ map: t, vertexColors: true }); })());
    const lC = ['#ffedc8', '#ffe0ac', '#f4f3e6', '#e8efe6'][Math.floor(Math.abs(Math.sin(x * 2.3 + z * 7.7) * 5113.7) % 4)];
    // 窓の明かりが、まわりの壁と前の地面にもれる（車窓だけ。station_walk3d.js の spill がまとめて1つの形にする）
    const PL = R.night && R.poolL && Math.abs(z - R.zc) < 90 ? R.poolL : null, leak = (px, py, W, Hh, a, gnd) => { if (!PL) return; PL.push({ v: 1, x: px, y: py, z: zo(0.02), w: W * 1.5 + 2.2, h: Hh * 1.5 + 2.0, a: a * 0.75, c: lC, hx: x, hz: z, t: py < Y0 + H1 && !(two && !part) ? Y0 + H1 - 0.12 : Y0 + (two ? 5.35 : H1 - 0.12) }); if (gnd) PL.push({ x: px, z: zo(gnd * 0.2), w: W * 1.4 + 1.2, d: gnd, a: a * 1.5, c: lC, hx: x, hz: z }); };
    const bxL = (W, Hh, D, px, py, pz, kd) => { const q = Math.abs(Math.sin(px * 5.13 + py * 9.7 + pz * 3.31) * 9127.3) % 1, k = kd != null ? kd : q < 0.34 ? 0 : q < 0.64 ? 1 : q < 0.84 ? 2 : 3, ge = new T.BoxGeometry(W, Hh, D), U = ge.attributes.uv; for (let i = 0; i < U.count; i++) U.setX(i, (k + 0.02 + U.getX(i) * 0.96) / 4); const m = new T.Mesh(ge, litA()); m.position.set(px, py + Hh / 2, pz); m.userData.col = lC; g.add(m); return m; };
    const kind0 = rnd() < 0.5 ? 'gable' : rnd() < 0.6 ? 'hip' : 'irimoya', ov0 = 0.55 + rnd() * 0.3;
    const sq = Math.abs(Math.sin(x * 4.37 + z * 2.91) * 6841.3) % 1, pH = sq < 0.62 ? 0.55 + sq * 0.5 : 1.15 + (sq - 0.62) * 0.7; /* v15.78f305 正面の立ち上がり：低いもの（うしろに瓦屋根が見える）が多い。手本：1982年の長崎の電車通りの写真 */ const lk = shop ? (sq < 0.62 ? { kind: 'gable', axis: 'x', rise: 0.35, over: 0.12 } : { kind: 'gable', axis: 'z', rise: Math.min(0.22, 1.85 / Math.max(4, w), (pH - 0.12) / (w / 2)), over: 0 }) : { kind: kind0, axis: kind0 === 'gable' && !dense && rnd() < 0.3 ? 'z' : 'x', rise: RL.rise || 0.45, over: ov0 };
    let rf = shop ? roofOn(w - 0.32, Math.max(1.6, d - 0.72), x, Y0 + h, z + tw * 0.36, lk) : roofOn(w, d, x, Y0 + h, z, lk); // v15.78f92 看板建築の切妻屋根と破風が正面の立ち上がり壁を突き抜けて黒い斜め線に浮いて見えていたのを壁の裏へ収める
    if (lk.kind === 'gable') wb.userData.gab = lk.axis === 'z' ? 'z' : 'x'; const gb = Math.abs(Math.sin(x * 2.71 + z * 6.13) * 8317.9) % 1; // v15.78f150 妻壁の換気口、軒の雨どい、プロパンガス、電気のメーター（無地の妻壁が紙の模型に見えた。乱数は使わない）
    if (lk.kind === 'gable' && !shop) for (const sd of [-1, 1]) { const ax = lk.axis === 'z', yy = Y0 + h + rf.rise * 0.34, o = (ax ? d : w) / 2 + 0.02; for (const [W, Hh, T2, c2] of [[0.62, 0.44, 0.06, '#8b8478'], [0.5, 0.32, 0.09, '#3c3a36']]) { const dy = (0.44 - Hh) / 2; if (ax) bx(W, Hh, T2, x, yy + dy, z + sd * o, M.vc, c2); else bx(T2, Hh, W, x + sd * o, yy + dy, z, M.vc, c2); } }
    if (!shop && lk.axis !== 'z') bx(w + 2 * ov0, 0.1, 0.12, x, rf.eave - 0.2, zo(ov0 + 0.07), M.vc, gb < 0.5 ? '#8f8b80' : '#6d6a62');
    if (!shop) { const sd = gb < 0.5 ? -1 : 1, px = x + sd * (w / 2 + 0.24), pz = zo(-d * 0.22); if (gb > 0.2 && gb < 0.72 && !(R.urban > 0.7)) for (const q of [0, 1]) { const c3 = new T.Mesh(cyl(0.17, 0.18, 1.12, 8), M.vc); c3.position.set(px, Y0 + 0.62, pz + q * 0.42); c3.userData.col = '#a7aaa6'; c3.castShadow = true; g.add(c3); bx(0.14, 0.12, 0.14, px, Y0 + 1.18, pz + q * 0.42, M.vc, '#6f726f'); } bx(0.14, 0.4, 0.28, x + sd * (w / 2 + 0.07), Y0 + 1.75, pz + tw * 0.95, M.vc, '#b7b4aa'); }
    if (part) { const w2 = w * (0.5 + rnd() * 0.15), d2 = d * 0.72, x2 = x + (rnd() < 0.5 ? -1 : 1) * (w - w2) / 2 * 0.8, z2 = z + tw * (d - d2) / 2; // 部分二階（1階の屋根から2階がのびる）
      const ub = bx(w2, 2.7, d2, x2, Y0 + H1, z2, wm, wall); ub.castShadow = true; rf = roofOn(w2, d2, x2, Y0 + H1 + 2.7, z2, { kind: rnd() < 0.6 ? 'gable' : 'hip', axis: 'x', rise: RL.rise || 0.45, over: 0.5 + rnd() * 0.2 });
      const lit2 = R.night && rnd() < 0.6, wx2 = x2 + (rnd() - 0.5) * w2 * 0.3, zf2 = z2 - tw * (d2 / 2 + 0.03); bx(1.7, 1.1, 0.06, wx2, Y0 + H1 + 0.95, zf2, MT, '#b9bcc0'); if (lit2) for (const q of [-1, 1]) bxL(0.76, 0.96, 0.05, wx2 + q * 0.4, Y0 + H1 + 1.02, zf2 - tw * 0.03, gb < 0.5 ? 1 : 2); else bx(1.56, 0.96, 0.05, wx2, Y0 + H1 + 1.02, zf2 - tw * 0.03, G, '#62717f'); }
    const lit = R.night && rnd() < 0.7, sash = pick(['#b9bcc0', '#c4c6c8', '#8a7a64']);
    // v15.78f303 雨戸と戸袋の絵：板張り（たて板と横の桟）と、トタン張り（細かい山と谷、すそのさび）。前は無地の板だった
    const amaM = (tin) => amaC[tin] || (amaC[tin] = (() => { const hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); }, t = cvT(128, 192, (c, W, H) => { const gy = (v, a = 1) => `rgba(${v},${v},${Math.round(v * 0.97)},${a})`; if (tin === 2) { const fr = '#8a6a48'; c.fillStyle = '#b9bdb6'; c.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { c.fillStyle = gy(i % 2 ? 150 : 225, 0.16); c.fillRect(hs(i, 2) * W, 0, 10 + hs(i, 3) * 26, H); } c.fillStyle = fr; for (let i = 1; i < 4; i++) c.fillRect(i * W / 4 - 1.5, 0, 3, H); for (let i = 1; i < 5; i++) c.fillRect(0, i * H / 5 - 1.5, W, 3); c.fillRect(0, 0, 7, H); c.fillRect(W - 7, 0, 7, H); c.fillRect(0, 0, W, 7); c.fillRect(0, H - 9, W, 9); return; } c.fillStyle = gy(226); c.fillRect(0, 0, W, H);
      if (tin) { for (let i = 0; i < 16; i++) { const x = i * W / 16; c.fillStyle = gy(250); c.fillRect(x + 1, 0, 3, H); c.fillStyle = gy(158); c.fillRect(x + 5, 0, 2, H); } for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(126,84,52,${0.10 + hs(i, 3) * 0.22})`; const h = 6 + hs(i, 4) * 26; c.fillRect(hs(i, 5) * W, H - h, 2 + hs(i, 6) * 5, h); } }
      else for (let i = 0; i < 8; i++) { const x = i * W / 8, v = 196 + Math.round(hs(i, 1) * 50); c.fillStyle = gy(v); c.fillRect(x, 0, W / 8, H); for (let k = 0; k < 9; k++) { c.fillStyle = gy(k % 2 ? 120 : 250, 0.16); c.fillRect(x + hs(k, i) * W / 8, hs(i, k + 9) * H * 0.5, 1, H * (0.3 + hs(k + 3, i) * 0.5)); } c.fillStyle = gy(122); c.fillRect(x, 0, 1.3, H); }
      for (let i = 0; i < 14; i++) { c.fillStyle = gy(110, 0.05 + hs(i, 21) * 0.07); const w = 4 + hs(i, 22) * 14; c.fillRect(hs(i, 23) * W, 0, w, H * (0.3 + hs(i, 24) * 0.7)); } // 雨だれ
      for (const y of tin ? [0.5] : [0.26, 0.5, 0.74]) { c.fillStyle = gy(tin ? 100 : 128); c.fillRect(0, y * H + 4, W, 2); c.fillStyle = gy(232); c.fillRect(0, y * H, W, 4); } // 桟
      c.fillStyle = gy(214); c.fillRect(0, 0, W, 6); c.fillRect(0, H - 8, W, 8); c.fillRect(0, 0, 6, H); c.fillRect(W - 6, 0, 6, H); c.fillStyle = gy(84); c.fillRect(6, 6, W - 12, 2); c.fillRect(6, 6, 2, H - 14); c.fillRect(W - 1.5, 0, 1.5, H); c.fillStyle = gy(60); c.fillRect(W - 14, H * 0.55, 5, 13); }); // わくと引き手
      t.anisotropy = 8; t.wrapS = T.RepeatWrapping; return new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: tin ? 0.62 : 0.9, metalness: 0 }); })());
    const bxA = (W, Hh, D, px, py, pz, mt, col) => { const ge = new T.BoxGeometry(W, Hh, D), U = ge.attributes.uv, n = Math.max(1, Math.round(W / 0.9)); for (let i = 16; i < 24; i++) U.setX(i, U.getX(i) * n); /* 1枚ずつ絵を合わせる（正面と裏） */ const m = new T.Mesh(ge, mt); m.position.set(px, py + Hh / 2, pz); m.userData.col = col; g.add(m); return m; };
    const win = (cx, y0, ww, hh, opt = {}) => { // 窓（枠・ガラス2枚・雨戸・戸袋・霧除け）
      bx(ww + 0.12, hh + 0.12, 0.06, cx, y0 - 0.06, zo(0.0), MT, sash);
      const L = opt.lit ?? lit, sh = !L && rnd() < (opt.shut ?? 0.3), half = ww / 2 - 0.04;
      const kW = Math.abs(Math.sin(cx * 3.9 + y0 * 6.1) * 7741.3) % 1, kL = hh > 1.5 ? (kW < 0.5 ? 0 : kW < 0.85 ? 1 : 2) : null;
      let nL = 0;
      for (const sd of [-1, 1]) { const covered = sh && (sd === 1 || rnd() < 0.5); if (!covered && L && rnd() < 0.8) { bxL(half, hh - 0.06, 0.04, cx + sd * ww / 4, y0 + 0.03, zo(0.05), kL === 2 && sd > 0 ? 1 : kL); nL += sd * 2 + 5; continue; } (covered ? bxA : bx)(half, hh - 0.06, 0.04, cx + sd * ww / 4, y0 + 0.03, zo(0.05), covered ? amaM(tinA) : G, covered ? opt.amado || '#8b7d6b' : '#62717f'); }
      if (nL) { const two2 = nL > 7; leak(cx + (two2 ? 0 : nL === 7 ? ww / 4 : -ww / 4), y0 + hh / 2, two2 ? ww : ww / 2, hh, 0.2, hh > 1.5 ? 4.6 : 0); }
      bx(0.05, hh, 0.05, cx, y0, zo(0.07), MT, sash); // 真ん中の召し合わせ
      if (!L && !sh && hh > 1.5 && sash === '#8a7a64') for (const sd of [-1, 1]) bxA(half, hh * 0.5, 0.03, cx + sd * ww / 4, y0 + hh * 0.47, zo(0.075), amaM(2), '#ffffff'); // v15.78f305 上半分は細い格子のすりガラス、下は透明（手本：1978年の知覧の家の写真）
      if (!L && !sh && rnd() < 0.5) bx(ww * 0.45, hh * 0.85, 0.03, cx - ww / 4, y0 + hh * 0.08, zo(0.03), M.vc, pick(['#a09c92', '#94897a', '#8b9294'])); // カーテン・障子（v15.78f364 ガラスの奥の明るさに）
      if (opt.tob !== false && (opt.tob || rnd() < 0.55)) { let sd = rnd() < 0.5 ? -1 : 1; const fit = (q) => Math.abs(cx + q * (ww + 0.15) - x) < w / 2; if (!fit(sd)) sd = -sd; if (fit(sd)) /* v15.78f150 家の角からはみ出さない側に */ bxA(ww / 2 + 0.1, hh + 0.18, 0.2, cx + sd * (ww * 0.75 + 0.1), y0 - 0.08, zo(0.1), opt.tobM || amaM(tinA), opt.amado || '#7d6f5e'), bx(ww / 2 + 0.2, 0.06, 0.28, cx + sd * (ww * 0.75 + 0.1), y0 + hh + 0.1, zo(0.12), M.vc, opt.amado || '#7d6f5e'), bx(ww / 2 + 0.16, 0.06, 0.24, cx + sd * (ww * 0.75 + 0.1), y0 - 0.13, zo(0.11), M.vc, '#6a6052'); /* 上の板と下の台 */ } // 戸袋
      if (opt.hood !== false && rnd() < 0.6) pl(ww + 0.5, 0.45, cx, y0 + hh + 0.16, zo(0.22), -tw * 0.32, M.vc, '#5d6167'); }; // 霧除け庇
    let doorX = null; const amado = pick(['#93836c', '#a9aca9', '#7f7160', '#bcb39c', '#8a745c', '#93a096']), tinA = ['#a9aca9', '#bcb39c', '#93a096'].includes(amado) ? 1 : 0, wR = rnd() < 0.5 ? -1 : 1;
    { const q0 = Math.abs(Math.sin(x * 7.13 + z * 3.71) * 9713.7) % 1; for (const sd of [-1, 1]) for (let f = 0; f < (h > 4 ? 2 : 1); f++) { const q = (q0 * 7.3 + f * 0.37 + (sd > 0 ? 0.51 : 0)) % 1; if (q < 0.22) continue; // v15.78f145 横の壁にも窓（枠・ガラス・庇）
      const wz = q < 0.6 ? 0.9 : 1.6, wh = f ? 0.95 : q < 0.6 ? 0.7 : 1.0, zz = z + ((q * 3.1) % 1 - 0.5) * (d - wz - 1.4), yy = Y0 + (f ? H1 + 0.85 : BASE + 1.0), sx = x + sd * w / 2; bx(0.06, wh + 0.12, wz + 0.12, sx + sd * 0.01, yy - 0.06, zz, MT, sash); if (lit && q > 0.5) bxL(0.05, wh, wz, sx + sd * 0.035, yy, zz, wz < 1 ? 3 : null); else bx(0.05, wh, wz, sx + sd * 0.035, yy, zz, G, '#5a6977'); bx(0.07, wh, 0.05, sx + sd * 0.04, yy, zz, MT, sash); bx(0.34, 0.05, wz + 0.4, sx + sd * 0.17, yy + wh + 0.12, zz, M.vc, '#5d6167'); } }
    if (shop) { // v15.74k3 商店（看板建築）：正面の壁を屋根より高く立て、看板・テントの庇・店先
      const fc = pick(['#c9c2b0', '#b7b3a8', '#d9d2c0', '#8c9a92', '#a89a86']); const tl = sq * 7 % 1 < 0.45, fm = tl ? M.tileW || wm : M.wallP; bx(w + 0.06, pH + 0.5, 0.3, x, Y0 + h - 0.5, zo(-0.12), fm, fc); bx(w + 0.16, 0.09, 0.42, x, Y0 + h + pH, zo(-0.1), M.vc, sq < 0.3 ? '#6f7377' : '#8d887c'); /* 笠木 */ if (sq > 0.2) bx(w + 0.08, 0.1, 0.1, x, Y0 + h - 0.12, zo(0.04), M.vc, aged(fc)); /* 横の見切り */ if (sq > 0.5) for (const sd of [-1, 1]) bx(0.32, h - 3.5 + pH, 0.12, x + sd * (w / 2 - 0.16), Y0 + 3.5, zo(0.05), fm, fc); /* 両はしの柱形 */ if (sq > 0.62) for (const q of [-1, 0, 1]) bx(w * 0.2, 0.34, 0.05, x + q * w * 0.27, Y0 + h + pH * 0.34, zo(0.05), M.vc, '#77736a'); /* 高い正面は、くぼみの飾り */ bx(w + 0.06, h - BASE, 0.14, x, Y0 + BASE, zo(-0.04), fm, fc).userData.gab = 'all'; /* v15.78f145 タイルは正面だけ、横は板壁やモルタル（窓のない緑の箱に見えた） */ // 正面の壁（屋根の前に立ち上がる）
      const sc = pick(['#f3efe4', '#1e3a8a', '#b91c1c', '#f5c400', '#14532d', '#fafafa']), oN = R.night && rnd() < 0.5, nl = oN && sq * 31 % 1 < 0.86; /* v15.78f307 夜は、開いている店だけ看板を光らせる */ const kS = signK(x, z); bx(w - 0.4, 0.75, 0.1, x, Y0 + 2.9, zo(0.2), nl ? M.lit : M.vc, nl ? mulC(SIGN_C[kS][0], litC(kS)) : SIGN_C[kS][0]); signPl(g, kS, false, Math.min(w - 0.5, 5.8), 0.72, x, Y0 + 3.275, zo(0.26), tw > 0 ? Math.PI : 0, nl); /* 看板 */ bx(w + 0.1, 0.95, 1.7, x, Y0 - 0.85, zo(0.8), M.conc, '#a5a198'); /* v15.78f144 店先のたたき（草の上にじかに建って見えた） */
      const ac = pick(['#c2410c', '#1d4ed8', '#15803d', '#b91c1c', '#a16207', '#7c2d12', '#e5e7eb']); { const a2 = `#${new T.Color(ac).lerp(new T.Color('#5f584e'), 0.2 + sq * 0.18).getHexString()}`, dy = Math.sin(0.38) * 0.65, dz = Math.cos(0.38) * 0.65, tent = (c, n, k) => { for (let i = 0; i < n; i++) { const W = (w - 0.3) / n; pl(W + 0.005, 1.3, x - (w - 0.3) / 2 + W * (i + 0.5), Y0 + 2.44, zo(0.78), -tw * 0.38, M.vc, k && i % 2 ? '#d8d2c2' : c); bx(W + 0.005, 0.2, 0.03, x - (w - 0.3) / 2 + W * (i + 0.5), Y0 + 2.44 - dy - 0.19, zo(0.78 + dz), M.vc, k && i % 2 ? '#cfc8b8' : `#${new T.Color(c).multiplyScalar(0.86).getHexString()}`); } }; tent(a2, (sq * 13) % 1 < 0.4 ? 2 * Math.round(w * 0.9) + 1 : 1, (sq * 13) % 1 < 0.4); } // テントの庇（v15.78f305 色をあせさせ、前の垂れと、しまもようの店も。看板の字を隠さない高さに）
      const o1 = rnd() < 0.75, open = R.night ? oN : o1; if (nl) leak(x, Y0 + 3.1, w - 0.4, 0.8, 0.2, 0); if (open && R.night) leak(x, Y0 + 1.3, w - 0.8, 2.0, 0.24, 6.5); bx(w - 0.6, 2.2, 0.05, x, Y0 + 0.2, zo(0.2), M.vc, '#5b5750'); frontPl(g, open ? kS : 16 + (kS & 1), w - 0.7, 2.16, x, Y0 + 1.3, zo(0.24), tw > 0 ? Math.PI : 0, open && R.night); // 店先（v15.78f146 店の種類の絵。閉まっている店はシャッター）
      if (open && !R.night && rnd() < 0.6) for (let q = 0; q < 3; q++) { rnd(); rnd(); pick(['', '', '', '', '']); } // 店先の品物（v15.78f146 色の箱をやめ、下の絵の小物に）
      { const q0 = Math.abs(Math.sin(x * 3.17 + z * 5.93) * 7919.3) % 1, ry = tw > 0 ? Math.PI : 0, L = [kS === 12 || q0 < 0.45 ? 0 : -1, kS === 0 || kS === 13 || q0 > 0.72 ? 2 : -1, kS === 0 || kS === 1 ? 3 : q0 > 0.3 && q0 < 0.6 ? 1 : -1]; let e = -1; for (const k of L) { if (k < 0 || (k < 2 && snowDeep(R))) continue; /* v15.78f278 雪の中に自転車と植木鉢は出さない */ propPl(g, k, x + e * (w / 2 - 1.05), Y0 + 0.1, zo(k === 0 ? 1.15 : 0.7), ry, R.night); if (k === 2 && R.night) leak(x + e * (w / 2 - 1.05), Y0 + 1.3, 0.8, 1.2, 0.2, 4.2); e += 2; if (e > 1) break; } }
      for (const sx of w > 6.4 ? [-w * 0.24, w * 0.24] : [0]) win(x + sx, Y0 + H1 + 0.75, 1.5, 1.1, { amado, shut: 0.3, tob: false, hood: false });
      if (rnd() < 0.35) { const xS = x + (rnd() < 0.5 ? -1 : 1) * (w / 2 - 0.3), lS = rnd() < 0.8 && nl; pick(['', '', '', '']); bx(0.22, 2.6, 0.8, xS, Y0 + 3.4, zo(0.55), lS ? M.lit : M.vc, lS ? mulC(SIGN_C[kS][0], litC(kS)) : SIGN_C[kS][0]); for (const q of [-1, 1]) signPl(g, kS, true, 0.76, 2.5, xS + q * 0.125, Y0 + 4.7, zo(0.55), q * Math.PI / 2, lS); } // 袖看板
      return w; }
    if (lk.kind === 'gable' && lk.axis === 'z' && !part) { bx(w + 0.05, 0.14, 0.09, x, Y0 + h - 0.1, zo(0.03), M.vc, '#5b5046'); if (WP[1] !== 'siding') { const c4 = ['#6b5a49', '#5f5247', '#776552'][Math.floor(gb * 3)]; bx(w + 0.03, 0.92, 0.05, x, Y0 + BASE, zo(0.0), M.wallS, c4); bx(w + 0.05, 0.05, 0.09, x, Y0 + BASE + 0.92, zo(0.01), M.vc, '#54483d'); } } // v15.78f304 線路に妻を向けた家：軒の高さの見切りと、板張りの腰壁（倉庫のように広く白い壁だった）
    // 1階：掃き出し窓と縁側、小窓、玄関
    { const ww = Math.min(w * 0.42, 2.6 + rnd() * 0.8), cx = x + wR * (w / 2 - ww / 2 - 0.9); win(cx, Y0 + BASE + 0.05, ww, 1.8, { amado, tob: true, hood: false });
      if (!dense && rnd() < 0.7) { bx(ww + 0.6, 0.07, 0.85, cx, Y0 + BASE - 0.02, zo(0.45), M.vc, '#8a6e50'); for (const sd of [-1, 1]) bx(0.08, BASE, 0.08, cx + sd * (ww / 2 + 0.2), Y0, zo(0.8), M.vc, '#6e5640'); if (gb > 0.35) bx(1.05, 0.26, 0.42, cx + (gb - 0.6) * ww * 0.5, Y0 - 0.02, zo(1.12), M.conc, '#8b877c'); /* くつぬぎ石 */ } // 縁側
      const sx = x - wR * (w / 2 - 1.3), gz = lk.kind === 'gable' && lk.axis === 'z'; if (gz && !(two && !part)) pl(ww + 0.7, 0.75, cx, Y0 + BASE + 2.1, zo(0.36), -tw * 0.3, M.vc, '#5a5d60'); /* v15.78f305 妻を向けた家の戸の上にもひさし */ if (rnd() < 0.55 || gz) { doorX = sx; // 玄関
        bx(1.0, 1.95, 0.05, sx, Y0 + BASE, zo(0.02), MT, rnd() < 0.5 ? '#9aa0a6' : '#6b5a48'); if (lit) bxL(0.75, 1.6, 0.03, sx, Y0 + BASE + 0.2, zo(0.05), 3); else bx(0.75, 1.6, 0.03, sx, Y0 + BASE + 0.2, zo(0.05), G, '#5a6672');
        pl(1.8, two && !part ? 0.8 : 0.5, sx, Y0 + BASE + (two && !part ? 2.2 : 1.96), zo(two && !part ? 0.4 : 0.27), -tw * 0.25, M.vc, '#4f5358'); bx(1.4, 0.12, 0.7, sx, Y0, zo(0.35), M.conc, '#a9a59c'); { const q0 = Math.abs(Math.sin(x * 5.71 + z * 2.13) * 6151.7) % 1, ry = tw > 0 ? Math.PI : 0; for (let q = 0; q < 4; q++) { const m = bx(0.62, 0.5, 0.42, sx + (q % 2 ? 0.04 : -0.04), Y0 - 0.48, zo(0.98 + q * 0.56), M.conc, q % 2 ? '#a19c91' : '#8f8b82'); m.rotation.y = (q0 - 0.5) * 0.24; } /* v15.78f146 飛び石・植木鉢・自転車（玄関の前に何もなく、草に置いた箱に見えた） */ if (snowDeep(R)) { /* 雪の中に植木鉢と自転車は出さない */ } else { if (q0 < 0.7) propPl(g, 1, sx + wR * 1.25, Y0, zo(0.3), ry); if (q0 > 0.55) propPl(g, 0, sx - wR * 0.2 + wR * 1.9, Y0, zo(0.75), ry); } } }
      else win(sx, Y0 + BASE + 0.95, 1.2, 0.9, { tob: false }); }
    // 2階
    if (two && !part) { const n2 = w > 8 ? 2 : 1 + (rnd() < 0.5 ? 1 : 0), y2 = Y0 + H1 + 0.75;
      for (let k = 0; k < n2; k++) { const cx = n2 === 1 ? x + (rnd() - 0.5) * w * 0.3 : x + (k ? 1 : -1) * w * 0.24, ww = 1.6 + rnd() * 0.3; win(cx, y2, ww, 1.1, { amado, shut: 0.35 });
        if (k === 0 && rnd() < 0.45) { const bw = ww + 1.0; bx(bw, 0.1, 0.85, cx, y2 - 0.45, zo(0.42), M.conc, '#b3afa6'); // ベランダ（手すり・物干し）
          for (const yy of [0.5, 0.95]) bx(bw, 0.05, 0.05, cx, y2 - 0.35 + yy, zo(0.84), MT, '#c9cbcd'); for (const sd of [-1, 0, 1]) bx(0.05, 1.0, 0.05, cx + sd * bw / 2, y2 - 0.35, zo(0.84), MT, '#c9cbcd');
          if (!R.night && rnd() < 0.6) { bx(bw - 0.2, 0.03, 0.03, cx, y2 + 1.25, zo(0.6), MT, '#bfc2c4'); for (let q = 0; q < 4; q++) { const a = 0.32 + rnd() * 0.25, b = 0.4 + rnd() * 0.35, c = pick(['#f2f2ee', '#d7e3ee', '#e8d6c6', '#c9d8c0', '#f0e6b8']); if (fine()) bx(a, b, 0.02, cx - bw / 2 + 0.35 + q * (bw - 0.6) / 3, y2 + 1.25 - 0.55, zo(0.6), M.vc, c); } } } } }
    // 横の壁の小窓・雨どい
    for (const sd of [-1, 1]) if (rnd() < 0.6) { const yy = Y0 + BASE + 1.0, zz = z + (rnd() - 0.5) * d * 0.4; bx(0.06, 0.9, 1.1, x + sd * (w / 2 + 0.02), yy, zz, MT, sash); if (lit) bxL(0.04, 0.78, 0.96, x + sd * (w / 2 + 0.05), yy + 0.06, zz, 3); else bx(0.04, 0.78, 0.96, x + sd * (w / 2 + 0.05), yy + 0.06, zz, G, '#62717f'); }
    bx(0.08, h - 0.2, 0.08, x + (rnd() < 0.5 ? -1 : 1) * (w / 2 + 0.05), Y0, zo(0.04), M.vc, '#8d8f8f'); // たてどい
    if (rnd() < 0.75) { const ax = x + (rnd() - 0.5) * w * 0.5, ay = rf.top - 0.2; vb(0.06, 4.0, 0.06, ax, ay - 1.6, z, '#8a8a88'); for (const [yy, ww] of [[2.0, 1.5], [1.6, 1.1], [1.25, 0.8]]) vb(ww, 0.04, 0.04, ax, ay + yy, z, '#8a8a88'); } // テレビのアンテナ
    // v15.78f152 門と庭：道に面した塀・生け垣は玄関の前で切って、門柱と鉄の門扉・表札・郵便受け。塀の内がわに刈りこんだ植木、物干し、裏に庭木とやぶ
    R._doorX = doorX; /* v15.78f408 庭から道への土とふたを、玄関の前に */
    const hg2 = (k) => Math.abs(Math.sin(x * 3.77 + z * 9.31 + k * 21.7) * 6917.3) % 1;
    // v15.78f378 雪国の冬：生け垣と塀の上に丸くのった雪、足もとの吹きだまり、屋根から落ちて軒下にたまった雪の山（緑の垣根に白い板が1枚のっているだけだった）。形と高さは作ったもの
    const yama = (L, X, Z, y, W, H, aZ, seed) => { if (L < 0.5) return; const nx = Math.max(3, Math.round(L / 0.45)), pr = [[-0.5, -0.12], [-0.47, 0.22], [-0.36, 0.62], [-0.16, 0.93], [0.08, 1], [0.3, 0.72], [0.45, 0.28], [0.5, -0.12]], nP = pr.length, P = [], U = [], I = [], n0 = (i) => { const v = Math.sin(i * 12.9898 + seed * 3.71) * 43758.5453; return v - Math.floor(v); }, ns = (t) => { let o = 0; for (const [p, a] of [[3.1, 0.62], [1.27, 0.26], [0.5, 0.12]]) { const q = t / p + 40, i = Math.floor(q), f = q - i, w = f * f * (3 - 2 * f); o += a * (n0(i + p * 100) * (1 - w) + n0(i + 1 + p * 100) * w); } return o; }; // 不ぞろいな高さ（正弦の波だと、布のふちのように同じ幅でくり返した）
      for (let i = 0; i <= nx; i++) for (let j = 0; j < nP; j++) { const t = i / nx, u = (t - 0.5) * L, e = Math.min(1, Math.sqrt(Math.min(t, 1 - t) * L / 0.55)), h = H * (0.62 + 0.76 * ns((aZ ? Z : X) + u)) * (0.12 + 0.88 * e), v = pr[j][0] * W * (0.9 + 0.2 * ns(u * 1.4 + 5 + j)) * (0.6 + 0.4 * e); P.push(aZ ? v : u, pr[j][1] * h, aZ ? -u : v); U.push((X + u) / 2, (Z + v) / 2); }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nP - 1; j++) { const a = i * nP + j, b = a + nP; I.push(a, a + 1, b, a + 1, b + 1, b); } const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); ge.setIndex(I); ge.computeVertexNormals(); const m = new T.Mesh(ge, M.snow || M.vc); m.position.set(X, y, Z); m.userData.col = '#f1f4f8'; m.receiveShadow = true; g.add(m); };
    const yuki = winterSnow(R) && !LIGHT() && Math.abs(z - (R.zc || 0)) < 90;
    const cap = (L, X, Z, y, W, D2) => { if (yuki) { yama(L + (W > 0.5 ? 0.5 : 0.1), X, Z, y - 0.07, W * (W > 0.5 ? 1.12 : 1.5), W > 0.5 ? 0.3 : 0.17, D2, X + Z); yama(L + 0.5, X, Z, -1.08, W + 1.4, W > 0.5 ? 0.4 : 0.3, D2, X * 2 + Z); return; } if (winterSnow(R)) bx(D2 ? W + 0.08 : L + 0.05, 0.14, D2 ? L + 0.05 : W + 0.08, X, y - 0.02, Z, M.vc, '#eef2f6'); }; // 雪国の冬は塀と生け垣に雪がのる
    const nearH = Math.abs(z - (R.zc || 0)) < 42; // 遠い家は、見えない細かい物（門扉の格子・植木・郵便受け）を作らない
    const gateX = () => doorX != null ? doorX : x + (hg2(1) - 0.5) * w * 0.6;
    const gated = (L0, X, Z, wall2, mk) => { const gx = gateX(), a = X - L0 / 2, b = X + L0 / 2, gw = 1.5, g0 = Math.max(a + 0.4, gx - gw / 2), g1 = Math.min(b - 0.4, gx + gw / 2); if (g0 - a > 0.3) mk(g0 - a, (a + g0) / 2, Z); if (b - g1 > 0.3) mk(b - g1, (b + g1) / 2, Z);
      const stn = hg2(2) < 0.5, pc = stn ? '#8d897f' : '#7d6a58'; for (const e of [g0, g1]) { bx(0.34, 1.62, 0.34, e, -1.2, Z, stn ? M.conc : M.tileW || M.conc, pc); bx(0.42, 0.07, 0.42, e, 0.42, Z, M.conc, '#a29d92'); } R._gate = [gx, Z]; /* v15.78f395 門の場所（station_walk3d.js が、道からの土の道をつなぐ） */ if (!nearH) return;
      bx(0.2, 0.12, 0.03, g1, 0.12, Z - tw * 0.185, M.vc, '#e6dfcc'); if (hg2(3) < 0.7) bx(0.26, 0.2, 0.14, g0, 0.02, Z - tw * 0.22, M.vc, hg2(4) < 0.6 ? '#a8362b' : '#8f9698');
      if (hg2(5) < 0.75) { const op = hg2(6) < 0.4, gc = hg2(7) < 0.5 ? '#3b4046' : '#6a4b36', n = 5, lw = (g1 - g0 - 0.34) / 2; for (const e of [0, 1]) for (let q = 0; q <= n; q++) { const t = q / n * lw, px = op ? (e ? g1 - 0.2 : g0 + 0.2) : e ? g1 - 0.17 - t : g0 + 0.17 + t, pz = op ? Z + tw * (0.17 + t) : Z; bx(0.03, 0.95, 0.03, px, -0.9, pz, M.vc, gc); if (q === 0) for (const y of [-0.85, -0.05]) bx(op ? 0.03 : lw, 0.05, op ? lw : 0.03, op ? px : e ? g1 - 0.17 - lw / 2 : g0 + 0.17 + lw / 2, y, op ? Z + tw * (0.17 + lw / 2) : Z, M.vc, gc); } } };
    const ball = (px, pz, rr, hh, c) => { const m = new T.Mesh(sph(1, 9, 6), M.hedge || M.vc); m.scale.set(rr, hh, rr); m.position.set(px, -1.05 + hh * 0.72, pz); m.rotation.y = px * 7; m.userData.col = c; m.castShadow = m.receiveShadow = true; g.add(m); };
    const snw = winterSnow(R), greens = ['#6f8f5a', '#5f8050', '#7d9560', '#56744a'];
    const yardFill = (zf, wide) => { if (snw || !nearH) return; const zmid = zo((Math.abs(zf - z) - d / 2) * 0.5), gap = Math.abs(zf - z) - d / 2; if (gap < 1.0) return; const n = dense ? 2 : 4; for (let q = 0; q < n; q++) { const px = x - wide / 2 + 0.9 + (q + hg2(q + 10) * 0.8) / n * (wide - 1.6); if (Math.abs(px - gateX()) < 1.35) continue; const rr = Math.min(0.34 + hg2(q + 15) * 0.3, gap * 0.34); ball(px, zmid + tw * (hg2(q + 20) - 0.5) * 0.16 * gap, rr, rr * (0.8 + hg2(q + 25) * 0.7), greens[Math.floor(hg2(q + 30) * 4)]); if (season() === 'spring' && hg2(q + 35) < 0.45) ball(px, zmid, rr * 1.02, rr * 0.95, hg2(q + 36) < 0.5 ? '#d8748c' : '#e6a9bb'); } };
    const back = () => { const Mt = M.trees, S = season(), wb = S === 'winter' && R.region !== 'south' && hg2(39) < 0.6, bc = { spring: ['#7ca44a', '#719743'], summer: ['#4b7733', '#558139'], autumn: ['#7b7f45', '#64723f'], winter: ['#71774f', '#83765d'] }[S] || ['#64723f', '#7b7f45'], tc = { spring: '#e6efd2', summer: '#c4cfb4', autumn: '#b3a98a', winter: '#9c8a74' }[S] || '#c4cfb4'; for (let q = 0; q < 6; q += nearH ? 1 : 2) { const h1 = hg2(q + 40), tall1 = q < 2, px = x + ((q + 0.5) / 6 - 0.5) * (w + 6) + (h1 - 0.5) * 2, pz = z + tw * (d / 2 + (tall1 ? 3.6 : 1.9) + hg2(q + 50) * 1.6), m = new T.Mesh(cardAt(px, pz), snw ? Mt.bareS || Mt.bare : tall1 && wb ? Mt.bare : tall1 ? Mt.broad : hg2(q + 60) < 0.3 ? Mt.bamboo : Mt.bush), H = tall1 ? 5.5 + h1 * 3 : 1.6 + h1 * 1.4, v = 0.78 + hg2(q + 70) * 0.24; m.scale.set(tall1 ? H * 0.92 : H * 1.25, H, tall1 ? H * 0.92 : H * 1.25); m.position.set(px, -1.3, pz); m.rotation.y = h1 * 3.1; m.userData.col = `#${new T.Color(m.material === Mt.bare || snw ? '#dcd6cc' : m.material === Mt.bush ? bc[q & 1] : m.material === Mt.bamboo ? '#dbe2c2' : tc).multiplyScalar(v + 0.1).getHexString()}`; m.castShadow = true; g.add(m); } };
    const wash = (px, pz) => { if (!nearH || hg2(120) < 0.25) return; if (R.night || snw) return; for (const e of [-1.1, 1.1]) { bx(0.05, 1.75, 0.05, px + e, -1.0, pz, M.vc, '#8f9498'); bx(0.05, 0.05, 0.5, px + e, 0.72, pz, M.vc, '#8f9498'); bx(0.34, 0.12, 0.34, px + e, -1.02, pz, M.conc, '#9b978c'); } for (const e of [-0.2, 0.2]) bx(2.6, 0.035, 0.035, px, 0.77, pz + e, M.vc, '#9fb0a0'); const CL = ['#f2f2ee', '#c9d6e4', '#e6cdbb', '#f2f2ee', '#8fa3b8', '#e9dfb8']; if (fine()) for (let q = 0; q < 5; q++) { const hh = 0.45 + hg2(q + 80) * 0.45; if (hg2(q + 90) < 0.85) bx(0.3 + hg2(q + 95) * 0.14, hh, 0.025, px - 0.98 + q * 0.49, 0.76 - hh, pz + (q % 2 ? 0.2 : -0.2), M.vc, CL[Math.floor(hg2(q + 85) * 6)]); } };
    // v15.78f403 生け垣のはし：丸くふくらんだ面を別に作り、葉の絵を正面から貼る（1列の点から扇に張り、葉が縦のしまに流れた：白馬）
    const { endG, endN } = window.__SW_KAKINE;
    // v15.78f365 生け垣：刈りこんだ葉のふくらみと丸い肩（角のまっすぐな緑の箱だった）
    const hedgeG = (m, L, H, D, aZ) => { if (LIGHT() || !nearH) return m; const nx = Math.max(2, Math.round(L / 0.42)), pr = [[-0.5, 0], [-0.53, 0.45], [-0.46, 0.86], [-0.27, 1], [0.27, 1], [0.46, 0.86], [0.53, 0.45], [0.5, 0]], nP = pr.length, P = [], U = [], I = [], X = m.position.x, Z = m.position.z, n = (a, b) => { const v = Math.sin((Math.round((X + a) * 5) * 12.9898) + b * 78.233 + Math.round(Z * 3)) * 43758.5453; return v - Math.floor(v) - 0.5; };
      for (let i = 0; i <= nx; i++) for (let j = 0; j < nP; j++) { const e = i === 0 || i === nx, u = (i / nx - 0.5) * L, k = n(u, j), q = e ? 0.72 : 1; P.push(u + (e ? 0 : k * 0.12), (pr[j][1] * (e && pr[j][1] > 0.8 ? 0.9 : 1) + (j && j < nP - 1 ? k * 0.09 : 0)) * H - H / 2, (pr[j][0] * q + Math.sign(pr[j][0]) * k * 0.13) * D); U.push(X + u, [0, 0.6, 1.1, 1.4, 1.9, 2.2, 2.7, 3.3][j] * H); }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nP - 1; j++) { const a = i * nP + j, b = a + nP; I.push(a, a + 1, b, a + 1, b + 1, b); } endG(P, U, I, nP, nx); // はしの面
      const ge = new T.BufferGeometry(); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); if (aZ) for (let q = 0; q < P.length; q += 3) { const t = P[q]; P[q] = P[q + 2]; P[q + 2] = -t; } ge.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); ge.setIndex(I); ge.computeVertexNormals(); endN(ge, nP, nx); ge.parameters = aZ ? { width: D, height: H, depth: L } : { width: L, height: H, depth: D }; m.geometry = ge; m.scale.set(1, 1, 1); return m; };
    const lot = (wall2) => { const ly = -1.0, lw0 = w + 3 + rnd() * 3, LX = R._lotX || [-1e9, 1e9], lA = Math.min(x - w / 2 - 0.7, Math.max(x - lw0 / 2, LX[0])), lB = Math.max(x + w / 2 + 0.7, Math.min(x + lw0 / 2, LX[1])), lw = lB - lA, xL = (lA + lB) / 2, /* v15.78f400 庭は、となりの田へはみ出さない */ ld = d + 4 + rnd() * 3, cz = z + tw * 0.6;
      if (R.region === 'hokkaido' && hg2(103) < 0.75) return; // 北海道の家は、塀も生け垣もない庭が多い
      const hg = (m) => { if (!wall2 && M.hedge) m.material = M.hedge; if (snw) m.userData.col = '#8d9482'; return m; };
      if (wall2) { /* v15.78f65 ブロック塀は約3mごとに分けて地面なりに段をつけ、笠木と下の汚れをつける（宙に置いた白い板に見えた） */ const blk = (L, X, Z, alongX) => { const n = Math.max(1, Math.round(L / 3)), sl = L / n; for (let k = 0; k < n; k++) { const o = -L / 2 + sl * (k + 0.5), px = alongX ? X + o : X, pz = alongX ? Z : Z + o; vb(alongX ? sl + 0.02 : 0.2, 1.15, alongX ? 0.2 : sl + 0.02, px, ly - 0.25, pz, '#9d988a').material = M.blockM || M.vc; vb(alongX ? sl + 0.04 : 0.26, 0.07, alongX ? 0.26 : sl + 0.04, px, ly + 0.9, pz, '#7f7b70'); vb(alongX ? sl + 0.03 : 0.22, 0.3, alongX ? 0.22 : sl + 0.03, px, ly - 0.3, pz, '#7a776c'); } };
        yardFill(cz - tw * ld / 2, lw); gated(lw, xL, cz - tw * ld / 2, true, (L, X, Z) => { blk(L, X, Z, true); cap(L, X, Z, ly + 0.97, 0.26); }); for (const sd of [-1, 1]) { blk(ld * 0.7, xL + sd * lw / 2, cz - tw * ld * 0.15, false); if (yuki) cap(ld * 0.7, xL + sd * lw / 2, cz - tw * ld * 0.15, ly + 0.97, 0.26, true); } return; }
      yardFill(cz - tw * ld / 2 + tw * 0.45, lw); gated(lw, xL, cz - tw * ld / 2, false, (L, X, Z) => { hedgeG(hg(vb(L, 1.3, 0.9, X, ly, Z, '#6f8f5a')), L, 1.3, 0.9); cap(L, X, Z, ly + 1.3, 0.9); }); // 道に面した生け垣（葉の絵）
      for (const sd of [-1, 1]) { hedgeG(hg(vb(0.9, 1.3, ld * 0.7, xL + sd * lw / 2, ly, cz - tw * ld * 0.15, '#6f8f5a')), ld * 0.7, 1.3, 0.9, true); cap(ld * 0.7, xL + sd * lw / 2, cz - tw * ld * 0.15, ly + 1.3, 0.9, true); } };
    let lotted = 0; if (!dense && rnd() < 0.7) { lot(R.region !== 'hokkaido' && rnd() < 0.6); lotted = 1; } else if (dense && rnd() < 0.5) { lotted = 1; const zf = z - tw * (d / 2 + 1.2); gated(w + 1, x, zf, true, (L, X, Z) => { bx(L, 1.1, 0.16, X, -1.0, Z, M.blockM || M.conc, '#a7a294'); bx(L + 0.04, 0.06, 0.22, X, 0.1, Z, M.conc, '#8b877c'); cap(L, X, Z, 0.16, 0.22); }); yardFill(zf, w); } // 町はブロック塀だけ
    if (!lotted) { const zf = z - tw * (d / 2 + (dense ? 1.2 : 2.6)); if (R.region !== 'hokkaido' && hg2(100) < 0.6) { const Hh = 0.75 + hg2(101) * 0.3, W2 = w + (dense ? 0.6 : 2.4); gated(W2, x, zf, false, (L, X, Z) => { const m = bx(L, Hh, dense ? 0.5 : 0.8, X, -1.02, Z, M.hedge || M.vc, snw ? '#8d9482' : greens[Math.floor(hg2(102) * 4)]); m.castShadow = m.receiveShadow = true; hedgeG(m, L, Hh, dense ? 0.5 : 0.8); cap(L, X, Z, Hh - 1.02, dense ? 0.5 : 0.8); }); yardFill(zf + tw * 0.4, w); } else yardFill(z - tw * (d / 2 + 2.2), w + 1); }
    if (yuki && !dense && !shop) { const ax = lk.kind === 'gable' && lk.axis === 'z', o1 = (lk.over || 0.6) + 0.45, H1 = 0.55 + hg2(130) * 0.45; // 軒下の雪の山（玄関の前はあける）
      if (ax) for (const sd of [-1, 1]) yama(d + 0.4, x + sd * (w / 2 + o1), z, -1.08, 2.0, H1, true, x + sd * 3); else { yama(w + 0.6, x, z + tw * (d / 2 + o1), -1.08, 2.0, H1 * 1.15, false, x); const gx = gateX(), a = x - w / 2 - 0.3, b = x + w / 2 + 0.3; for (const [p, q] of [[a, Math.min(b, gx - 0.95)], [Math.max(a, gx + 0.95), b]]) if (q - p > 0.8) yama(q - p, (p + q) / 2, zo(o1), -1.08, 1.7, H1 * 0.8, false, x + p); } }
    if (!dense) { if (R.region !== 'hokkaido' || hg2(110) < 0.4) back(); if (hg2(111) < 0.5) wash(x + wR * (w * 0.22), zo(1.75)); }
    else if (hg2(112) < 0.6) { const px = x + (hg2(113) < 0.5 ? -1 : 1) * (w / 2 + 0.62), pz = z + tw * (hg2(114) - 0.3) * d * 0.5, sc = ['#9aa39c', '#a8a08c', '#8b98a3'][Math.floor(hg2(115) * 3)]; bx(0.8, 1.75, 1.5, px, -1.0, pz, M.roofC || M.vc, sc); bx(0.9, 0.06, 1.6, px, 0.75, pz, M.vc, '#6d7276'); } // 横のすきまの鉄の物置
    if (!dense && rnd() < 0.35) { const sx = x + (rnd() < 0.5 ? -1 : 1) * (w / 2 + 2.2), sz = z + tw * (rnd() * 2); { const M = rideMats(), cS = pick(['#8a6a4c', '#a39c8e', '#7d6450']), fz = sz - tw * 1.3, ry = tw > 0 ? Math.PI : 0, q0 = Math.abs(Math.sin(sx * 4.31 + sz * 7.17) * 5179.3) % 1; const b0 = vb(3, 2.2, 2.6, sx, -1.0, sz, cS); b0.material = cS === '#a39c8e' ? (M.roofC || M.vc) : (M.wallS || M.vc); // v15.78f147 物置：板目かトタンの壁・引き戸・波板の屋根・立てかけた物（茶色一色の箱に見えた）
        const n1 = g.children.length; vb(1.7, 1.86, 0.05, sx - 0.45, -0.98, fz - tw * 0.02, '#4a3a2c'); for (const q of [0, 1]) { const d1 = vb(0.8, 1.76, 0.05, sx - 0.86 + q * 0.82, -0.94, fz - tw * (0.05 + q * 0.03), q0 < 0.5 ? '#9a8468' : '#8f9698'); d1.material = q0 < 0.5 ? (M.wallS || M.vc) : (M.roofC || M.vc); vb(0.8, 0.07, 0.03, sx - 0.86 + q * 0.82, -0.1, fz - tw * (0.09 + q * 0.03), '#5d4a38'); }
        const rf = vb(3.5, 0.1, 3.2, sx, 1.24, sz, pick(['#7a6e62', '#5d6670', '#7a3b2e'])); rf.material = M.roofC || M.vc; rf.rotation.x = tw * 0.09; if (snw) { const sy = vb(3.54, 0.26, 3.24, sx, 1.33, sz, '#eef2f6'); sy.material = M.snow || M.vc; sy.rotation.x = tw * 0.09; } if (q0 > 0.35) for (let k = 0; k < 3; k++) { const p1 = vb(0.09, 1.9 + k * 0.15, 0.05, sx + 0.75 + k * 0.2, -1.0, fz - tw * 0.16, ['#a08a68', '#8d7a5c', '#6d7276'][k]); p1.rotation.x = tw * 0.09; }
        propPl(g, q0 < 0.4 ? 3 : 1, sx + 1.0, -1.0, fz - tw * 0.45, ry); for (let k = n1; k < g.children.length; k++) { g.children[k].userData.lx = sx; g.children[k].userData.lz = sz; } b0.userData.lx = sx; b0.userData.lz = sz; } } // 物置
    if (rnd() < (dense ? 0.15 : 0.5)) { const n0 = g.children.length; const tr = rnd() - 0.5; tree(g, vb, x + Math.sign(tr) * (w / 2 + 0.9 + Math.abs(tr)), z - tw * (d / 2 + 0.6 + rnd()), R, pick); for (let k = n0; k < g.children.length; k++) { const o = g.children[k]; o.userData.lx = x; o.userData.lz = z; if (o.scale.y > 5.8) o.scale.multiplyScalar(5.8 / o.scale.y); } } // 庭木（v15.78f122 家の角に、屋根をこえない高さで）
  };
  // v15.78f94 駅舎内の立ちそば・うどん店（ご案内看板 y=2.27 より下に屋根を収める）
  const buildTachisoba = (ctx, scene, hw, zf, zb, H) => {
    const { mat, box, cyl, sph, sign, signTex, canvasTex, person, ctxTube, FONT, matCache } = H;
    const sz = -4.2, sw = 2.5, sd = 1.4, xW = hw - 0.17, xF = xW - sd;
    if (sz - sw / 2 < zf + 0.8 || sz + sw / 2 > zb - 0.4) return;
    const woodM = mat('#6e4c2e'), darkM = mat('#3b2a1c'), topM = mat('#b8926a'), creamM = mat('#e8e1d2'), steelM = matCache.rack || (matCache.rack = new T.MeshStandardMaterial({ color: '#c8ccd0', roughness: 0.3, metalness: 0.8 }));
    // 背板・左右袖壁・カウンター
    box(scene, 0.08, 2.15, sw, xW - 0.04, 0, sz, creamM);
    box(scene, 0.09, 0.96, sw, xW - 0.06, 0, sz, woodM);
    for (const s of [-1, 1]) {
      box(scene, sd, 0.98, 0.08, xF + sd / 2, 0, sz + s * (sw / 2 - 0.04), woodM);
      box(scene, sd * 0.65, 1.05, 0.08, xW - sd * 0.325, 0.98, sz + s * (sw / 2 - 0.04), woodM);
      box(scene, 0.09, 2.04, 0.09, xF + 0.05, 0, sz + s * (sw / 2 - 0.05), darkM);
    }
    // 立ち食いカウンター本体と天板
    box(scene, 0.46, 0.96, sw - 0.1, xF + 0.25, 0, sz, woodM);
    box(scene, 0.62, 0.05, sw + 0.04, xF + 0.24, 0.96, sz, topM);
    box(scene, 0.12, 0.1, sw - 0.12, xF + 0.04, 0.02, sz, darkM);
    // 軒・屋根（ご案内看板の下端 y=2.27 に絶対ぶつけない：最高点 y=2.20）
    const rf = new T.Mesh(boxGeo(sd + 0.32, 0.09, sw + 0.2), mat('#4b3a2e'));
    rf.position.set(xF + sd / 2 - 0.08, 2.11, sz); rf.rotation.z = 0.09; scene.add(rf);
    box(scene, 0.08, 0.16, sw + 0.22, xF - 0.22, 1.98, sz, darkM);
    // 天井の暖色蛍光灯
    const warmM = matCache.sobaTube || (matCache.sobaTube = new T.MeshBasicMaterial({ color: '#fff3d1' }));
    box(scene, 0.12, 0.05, 1.4, xF + 0.55, 2.02, sz, warmM);
    // 4連の紺色「のれん」（そば・うどん・名代 駅そば）
    const norenTex = (lbl) => canvasTex(128, 176, (g, w, h) => {
      g.fillStyle = '#1e2f4f'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f5f0e1'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 12, w, 6);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (lbl.length > 2) { g.font = `bold 30px ${FONT}`; lbl.split('').forEach((ch, i) => g.fillText(ch, w / 2, 42 + i * 32)); }
      else { g.font = `bold 52px ${FONT}`; lbl.split('').forEach((ch, i) => g.fillText(ch, w / 2, 62 + i * 62)); }
    });
    const labels = ['そば', 'うどん', '名代', '駅そば'];
    for (let i = 0; i < 4; i++) {
      const nz = sz + [-0.92, -0.40, 0.40, 0.92][i];
      sign(scene, norenTex(labels[i]), 0.46, 0.26, xF - 0.18, 1.89, nz, -Math.PI / 2, true);
    }
    // 縦書きお品書き（背板の上部）＆営業中札（軒先の正面に重ねず貼る）
    const menuTex = canvasTex(512, 192, (g, w, h) => {
      g.fillStyle = '#e7d5b0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a3a20'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
      const items = [['かけ', '140円'], ['月見', '170円'], ['きつね', '180円'], ['天ぷら', '210円'], ['うどん', '同額']];
      items.forEach(([nm, pr], i) => {
        const x = w - 58 - i * 96;
        g.fillStyle = '#2b1f14'; g.font = `bold 28px ${FONT}`; g.textAlign = 'center';
        [...nm].forEach((c, j) => g.fillText(c, x, 36 + j * 30));
        g.fillStyle = '#8b1e1e'; g.font = `bold 20px ${FONT}`; g.fillText(pr, x, 166);
      });
    });
    sign(scene, menuTex, 1.56, 0.58, xW - 0.09, 1.56, sz, -Math.PI / 2);
    const openTex = canvasTex(84, 240, (g, w, h) => {
      g.fillStyle = '#b91c1c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fde68a'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#fff7ed'; g.font = `bold 44px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['営', '業', '中'].forEach((ch, j) => g.fillText(ch, w / 2, 48 + j * 70));
    });
    sign(scene, openTex, 0.16, 0.46, xF - 0.02, 1.44, sz - sw / 2 + 0.06, -Math.PI / 2);
    // 厨房設備：茹で麺釜・湯気・冷水機・箸立て・七味缶・どんぶり2杯
    const pot = new T.Mesh(cyl(0.24, 0.22, 0.3, 14), steelM); pot.position.set(xW - 0.46, 1.06, sz - 0.58); scene.add(pot);
    const potRim = new T.Mesh(cyl(0.2, 0.2, 0.04, 14), mat('#dbeafe')); potRim.position.set(xW - 0.46, 1.2, sz - 0.58); scene.add(potRim);
    const steamM = matCache.steam || (matCache.steam = new T.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.32, depthWrite: false }));
    for (const [dy, dr, dz] of [[0.22, 0.12, 0.0], [0.4, 0.16, 0.04], [0.58, 0.19, -0.04]]) {
      const puff = new T.Mesh(new T.SphereGeometry(dr, 8, 6), steamM);
      puff.position.set(xW - 0.46, 1.24 + dy, sz - 0.58 + dz); puff.userData.keep = true; scene.add(puff);
    }
    box(scene, 0.32, 0.52, 0.32, xW - 0.42, 0.96, sz + 0.85, steelM); // 冷水機
    box(scene, 0.12, 0.12, 0.16, xF + 0.52, 1.02, sz + 0.85, mat('#f8fafc')); // 紙コップ
    const hs = new T.Mesh(cyl(0.055, 0.05, 0.16, 10), mat('#7c5a3a')); hs.position.set(xF + 0.28, 1.09, sz - 0.08); scene.add(hs); // 箸立て
    const sh = new T.Mesh(cyl(0.032, 0.032, 0.09, 10), mat('#b91c1c')); sh.position.set(xF + 0.22, 1.055, sz + 0.12); scene.add(sh); // 七味缶
    for (const bz of [sz - 0.38, sz + 0.44]) {
      const bowl = new T.Mesh(cyl(0.11, 0.06, 0.09, 12), mat('#1f2937')); bowl.position.set(xF + 0.22, 1.055, bz); scene.add(bowl);
      const broth = new T.Mesh(cyl(0.098, 0.098, 0.02, 12), mat('#7a4b24')); broth.position.set(xF + 0.22, 1.095, bz); scene.add(broth);
    }
    // 店主（のれんの中央のすき間に白い調理衣・紺の前掛け・和帽子で真っすぐ立つ）
    const cx = hw - 0.68, cz = sz;
    const cook = person(scene, cx, cz, -Math.PI / 2, { role: 'cook', still: true });
    const navyM = mat('#1e3a5f'), capW = mat('#f8fafc');
    box(cook, 0.34, 0.62, 0.08, 0, 0.56, 0.13, navyM); // 紺の前掛け
    const cap = new T.Mesh(cyl(0.125, 0.13, 0.09, 14), capW); cap.position.set(0, 1.79 * (cook.userData.k || 1), 0); cook.add(cap);
    void ctxTube;
    ctx.L.soba = { x: hw - 1.62, z: sz - 0.82 };
  };

  // v15.78f94 小さな木造無人駅（元の駅舎）を通り抜けでき、中に入れる待合室にする
  const buildSmallWaitingRoom = (ctx, scene, L, lk, name, H) => {
    const { mat, box, cyl, sign, signTex, canvasTex, glass, treeQ, FONT, matCache } = H;
    const OW = H.EK && L.staff ? lk.office : 0, w = 6 + (lk.seed % 3), d = 4.2, x = -3.2, z0 = -5.6, z1 = z0 + d, h = OW ? 3.3 : 2.9, zc = (z0 + z1) / 2;
    const x0 = x - w / 2, x1 = x + w / 2, dx = x1 - 1.6, dHalf = 0.8;
    const wM = H.EK ? H.EK.gable(lk) : mat(lk.wall[0], lk.wall[1]), dk = H.EK ? H.EK.frameM(lk) : mat('#3b2a1c'), concM = H.EK ? H.EK.plas('#a39c8d') : mat('#9a948a');
    const inLowM = mat('#5b4636'), inUpM = mat('#e7e0d0'), ceilM = mat('#c8b69b'), wx = x - 1.0, lwz = z0 + 1.35;
    const wn = matCache.roomGlass || (matCache.roomGlass = new T.MeshStandardMaterial({ color: '#b7cedb', roughness: 0.1, metalness: 0.15, transparent: true, opacity: 0.28, depthWrite: false }));
    void glass;
    // 土台・床・前後アプローチ
    box(scene, w, 0.25, d, x, -0.25, zc, concM);
    box(scene, w - 0.18, 0.02, d - 0.18, x, -0.005, zc, H.EK ? H.EK.lit(H.EK.doma(), 0.1) : mat('#b4aea2', 'concrete'));
    box(scene, 1.8, 0.25, 0.45, dx, -0.25, z0 - 0.22, concM);
    box(scene, 1.8, 0.25, Math.max(0.4, 0.2 - z1), dx, -0.25, (z1 + 0.2) / 2, concM);
    if (H.EK) { const S = H.EK.solid, Dr = [dx - dHalf, dx + dHalf, 0, 2.1]; S(scene, wM, h, 0.15, z0, x0 - 0.075, x1 + 0.075, 'x', [Dr, [wx - 0.8, wx + 0.8, 1.2, 2.1]]); S(scene, wM, h, 0.15, z1, x0 - 0.075, x1 + 0.075, 'x', [Dr]); S(scene, wM, h, 0.15, x0, z0, z1, 'z', [[lwz - 0.6, lwz + 0.6, 1.2, 2.1]]); S(scene, wM, h, 0.15, x1, z0, z1, 'z', OW ? [[z1 - 1.85, z1 - 0.85, 1.07, 1.9]] : []); } else {
    // 左外壁（窓を実際に抜く）と右外壁
    box(scene, 0.15, h, lwz - 0.6 - z0, x0, 0, (z0 + lwz - 0.6) / 2, wM);
    box(scene, 0.15, h, z1 - (lwz + 0.6), x0, 0, (lwz + 0.6 + z1) / 2, wM);
    box(scene, 0.15, 1.2, 1.2, x0, 0, lwz, wM);
    box(scene, 0.15, h - 2.1, 1.2, x0, 2.1, lwz, wM);
    box(scene, 0.15, h, d, x1, 0, zc, wM);
    // 正面（z0：窓と戸口を抜く）とホーム側（z1：戸口を抜く）
    box(scene, wx - 0.8 - x0, h, 0.15, (x0 + wx - 0.8) / 2, 0, z0, wM);
    box(scene, dx - dHalf - (wx + 0.8), h, 0.15, (wx + 0.8 + dx - dHalf) / 2, 0, z0, wM);
    box(scene, 1.6, 1.2, 0.15, wx, 0, z0, wM);
    box(scene, 1.6, h - 2.1, 0.15, wx, 2.1, z0, wM);
    box(scene, x1 - (dx + dHalf), h, 0.15, (dx + dHalf + x1) / 2, 0, z0, wM);
    box(scene, dHalf * 2, h - 2.1, 0.15, dx, 2.1, z0, wM);
    box(scene, dx - dHalf - x0, h, 0.15, (x0 + dx - dHalf) / 2, 0, z1, wM);
    box(scene, x1 - (dx + dHalf), h, 0.15, (dx + dHalf + x1) / 2, 0, z1, wM);
    box(scene, dHalf * 2, h - 2.1, 0.15, dx, 2.1, z1, wM); }
    const fd = H.EK ? 0.25 : 0.2, fw = H.EK ? 0.03 : 0; // わくは壁の面より少し出す（同じ面だと点線がちらつく）
    for (const zw of [z0, z1]) {
      for (const s of [-1, 1]) box(scene, H.EK ? 0.12 : 0.08, 2.12, fd, dx + s * (dHalf - 0.02), 0, zw, dk);
      box(scene, dHalf * 2 + 0.08, H.EK ? 0.1 : 0.08, fd, dx, 2.07, zw, dk);
    }
    // 外装：腰板・正面窓・左窓（中からも透けて見えるガラス＋十字さん）
    if (H.EK) { H.EK.small(scene, lk, { x0, x1, z0, z1, h, dx, dHalf, wx, lwz, office: OW }); if (OW) { H.EK.office(scene, lk, { x1, W: OW, z0, z1, h, dx, dHalf, wM, concM, glassM: glass('#94a3b8'), snow: H.stSnow, roofM: H.stSnow ? mat('#dfe5ec') : mat(lk.roof[0], lk.roof[1]) }); L.ticket = { x: x1 - 0.7, z: z1 - 1.35 }; } } else box(scene, dx - dHalf - x0, 0.7, 0.06, (x0 + dx - dHalf) / 2, 0, z0 - 0.09, dk);
    if (!H.EK) box(scene, x1 - (dx + dHalf), 0.7, 0.06, (dx + dHalf + x1) / 2, 0, z0 - 0.09, dk);
    box(scene, 1.6, 0.9, 0.03, wx, 1.2, z0, wn);
    box(scene, 1.74, 0.07, 0.22 + fw, wx, 2.1, z0, dk);
    box(scene, 1.74, 0.07, 0.24 + fw, wx, 1.15, z0, dk);
    for (const s of [-1, 1]) box(scene, 0.07 + fw, 0.92, 0.22 + fw, wx + s * 0.8, 1.2, z0, dk);
    box(scene, 0.05, 0.9, 0.06, wx, 1.2, z0, dk);
    box(scene, 1.6, 0.04, 0.06, wx, 1.65, z0, dk);
    box(scene, 0.03, 0.9, 1.2, x0, 1.2, lwz, wn);
    box(scene, 0.22 + fw, 0.07, 1.32, x0, 2.1, lwz, dk);
    box(scene, 0.24 + fw, 0.07, 1.32, x0, 1.15, lwz, dk);
    for (const s of [-1, 1]) box(scene, 0.22 + fw, 0.92, 0.07 + fw, x0, 1.2, lwz + s * 0.6, dk);
    box(scene, 0.06, 0.9, 0.05, x0, 1.2, lwz, dk);
    if (!H.EK) {
    // 内装：腰板・漆喰壁・天井・蛍光灯
    const inner = (pw, ph, px, py, pz, rot, m) => { if (pw < 0.05 || ph < 0.05) return; if (rot) box(scene, 0.03, ph, pw, px, py, pz, m); else box(scene, pw, ph, 0.03, px, py, pz, m); };
    for (const [zw, sg] of [[z0 + 0.095, 1], [z1 - 0.095, -1]]) {
      const aL = x0 + 0.09, bL = dx - dHalf, aR = dx + dHalf, bR = x1 - 0.09;
      inner(bL - aL, 0.85, (aL + bL) / 2, 0, zw, false, inLowM);
      inner(bR - aR, 0.85, (aR + bR) / 2, 0, zw, false, inLowM);
      inner(bR - aR, h - 0.93, (aR + bR) / 2, 0.85, zw, false, inUpM);
      inner(dHalf * 2, h - 2.18, dx, 2.1, zw, false, inUpM);
      if (sg > 0) {
        // 正面内側：窓をよけて漆喰を張る
        inner(wx - 0.8 - aL, h - 0.93, (aL + wx - 0.8) / 2, 0.85, zw, false, inUpM);
        inner(bL - (wx + 0.8), h - 0.93, (wx + 0.8 + bL) / 2, 0.85, zw, false, inUpM);
        inner(1.6, 0.35, wx, 0.85, zw, false, inUpM);
        inner(1.6, h - 2.18, wx, 2.1, zw, false, inUpM);
      } else {
        inner(bL - aL, h - 0.93, (aL + bL) / 2, 0.85, zw, false, inUpM);
      }
    }
    // 左壁内側（窓をよける）と右壁内側
    inner(d - 0.18, 0.85, x0 + 0.095, 0, zc, true, inLowM);
    inner(lwz - 0.6 - (z0 + 0.09), h - 0.93, x0 + 0.095, 0.85, (z0 + 0.09 + lwz - 0.6) / 2, true, inUpM);
    inner(z1 - 0.09 - (lwz + 0.6), h - 0.93, x0 + 0.095, 0.85, (lwz + 0.6 + z1 - 0.09) / 2, true, inUpM);
    inner(1.2, 0.35, x0 + 0.095, 0.85, lwz, true, inUpM);
    inner(1.2, h - 2.18, x0 + 0.095, 2.1, lwz, true, inUpM);
    inner(d - 0.18, 0.85, x1 - 0.095, 0, zc, true, inLowM);
    inner(d - 0.18, h - 0.93, x1 - 0.095, 0.85, zc, true, inUpM);
    }
    box(scene, w - 0.16, 0.06, d - 0.16, x, h - 0.08, zc, H.EK ? H.EK.lit(H.EK.tenjo(), 0.42) : ceilM);
    const tubeMat = matCache.roomTube || (matCache.roomTube = new T.MeshBasicMaterial({ color: '#fbfbf4' }));
    if (H.EK) { ctx.clockTex = canvasTex(256, 256, () => {}); ctx.clockTex.userData.lit = true; const sit = H.EK.room(scene, lk, { x0, x1, z0, z1, h, dx, dHalf, wx, lwz, names: H.names, tubeM: tubeMat, clockTex: ctx.clockTex, office: OW, person: H.person }); if (sit) L.smallRoom = sit; } else box(scene, 1.3, 0.05, 0.1, x - 0.6, h - 0.13, zc, tubeMat);
    // 通り抜けできる床区域（入口・待合室・ホーム側出口）
    L.regions.push(
      { x0: dx - 0.65, x1: dx + 0.65, z0: -6.1, z1: z0 + 0.35, h: 0, tag: 'door' },
      { x0: x0 + 0.45, x1: x1 - 0.45, z0: z0 + 0.25, z1: z1 - 0.25, h: 0, tag: 'hall' },
      { x0: dx - 0.65, x1: dx + 0.65, z0: z1 - 0.35, z1: 0.25, h: 0, tag: 'door' }
    );
    if (!H.EK) {
    // 家具：すべて通路（x >= dx - 0.9）の左側に収める
    // 1) 板張りの旧きっぷうりば（左壁奥側）
    const tx = x0 + 0.16, tz = z1 - 1.05;
    box(scene, 0.06, 0.82, 1.36, tx, 1.04, tz, mat('#7c5a3a'));
    for (let i = 0; i < 6; i++) box(scene, 0.08, 0.015, 1.32, tx + 0.01, 1.12 + i * 0.13, tz, dk);
    box(scene, 0.3, 0.06, 1.48, tx + 0.12, 0.98, tz, mat('#8b6844'));
    box(scene, 0.1, 0.96, 1.36, tx + 0.04, 0, tz, inLowM);
    sign(scene, signTex(['旧 きっぷうりば', { text: '無人駅・きっぷは車内で', size: 22 }], { bg: '#fef9c3', fg: '#111827', border: '#854d0e', w: 384, h: 120 }), 1.16, 0.36, tx + 0.08, 1.46, tz, Math.PI / 2);
    // 2) 前壁左側の木の長椅子＋青いビニールの座布団
    const bx = x0 + 1.75, bz = z0 + 0.52, bw = Math.min(2.6, dx - dHalf - 0.25 - (x0 + 0.45));
    if (bw > 1.2) {
      const seatM = mat('#2f5278', 'cloth'), wdM = mat('#7c5a3a');
      for (const lx of [-bw / 2 + 0.22, 0, bw / 2 - 0.22]) box(scene, 0.06, 0.4, 0.42, bx + lx, 0, bz, dk);
      box(scene, bw, 0.04, 0.44, bx, 0.4, bz, wdM);
      box(scene, bw - 0.08, 0.06, 0.38, bx, 0.44, bz + 0.01, seatM);
      box(scene, bw, 0.34, 0.04, bx, 0.58, bz - 0.2, wdM);
      L.smallRoom = { bx: bx - 0.15, bz: z0 + 0.56 };
    }
    // 3) 時刻表・運賃表・季節ポスター・小さな伝言板（奥壁左側）
    const rWallZ = z1 - 0.13;
    sign(scene, signTex([{ text: '時 刻 表', size: 36 }, { text: '上り 6:12 8:05 10:18 13:40', size: 20 }, { text: '下り 6:48 9:10 11:32 15:05', size: 20 }], { bg: '#f8fafc', fg: '#111827', border: '#1e3a8a', w: 512, h: 320 }), 1.15, 0.72, x0 + 0.95, 1.56, rWallZ, Math.PI);
    sign(scene, signTex(['運 賃 表', { text: 'おとな 100円〜', size: 24 }], { bg: '#f1f5f9', fg: '#111827', border: '#334155', w: 384, h: 256 }), 0.85, 0.58, x0 + 2.08, 1.62, rWallZ, Math.PI);
    if (x0 + 3.05 < dx - dHalf - 0.4) {
      sign(scene, signTex(['駅メモ・伝言板', { text: '次の列車までどうぞ', size: 20 }], { bg: '#1f3a2c', fg: '#f5f0e1', border: '#5a3a20', w: 384, h: 224 }), 0.82, 0.48, x0 + 3.0, 1.52, rWallZ, Math.PI);
    }
    sign(scene, signTex([{ text: 'いい日旅立ち', size: 34 }, { text: '国鉄', size: 22 }], { bg: '#b45309', fg: '#fff7ed', w: 256, h: 360 }), 0.55, 0.78, x1 - 0.13, 1.55, zc - 0.4, -Math.PI / 2);
    }
    // 4) 寒冷地・煙突付きの駅は黒い鋳物の「だるまストーブ」＋石炭バケツ
    if (lk.chimney || lk.region === 'hokkaido' || lk.region === 'snow') if (!H.EK || H.cold) {
      const sx = x0 + 1.95, sz = zc + 0.45, ironM = mat('#1f2326');
      box(scene, 0.92, 0.04, 0.92, sx, 0, sz, mat('#5a5650')); // 敷板
      const base = new T.Mesh(cyl(0.24, 0.28, 0.16, 12), ironM); base.position.set(sx, 0.12, sz); scene.add(base);
      const belly = new T.Mesh(cyl(0.22, 0.25, 0.56, 14), ironM); belly.position.set(sx, 0.48, sz); scene.add(belly);
      const neck = new T.Mesh(cyl(0.17, 0.22, 0.2, 12), ironM); neck.position.set(sx, 0.84, sz); scene.add(neck);
      const band = new T.Mesh(cyl(0.255, 0.255, 0.04, 14), mat('#3a3e42')); band.position.set(sx, 0.54, sz); scene.add(band);
      // 焚き口から覗く赤い熾火（おきび）
      box(scene, 0.04, 0.14, 0.18, sx + 0.23, 0.38, sz, matCache.ember || (matCache.ember = new T.MeshBasicMaterial({ color: '#ff6a2b' })));
      // 煙突管（天井まで）
      const pipe = new T.Mesh(cyl(0.055, 0.055, h - 0.92, 10), mat('#77797a')); pipe.position.set(sx, 0.92 + (h - 0.92) / 2, sz); scene.add(pipe); if (H.EK) { box(scene, 0.5, 0.025, 0.5, sx, h - 0.1, sz, mat('#a9a69c')); const fl = new T.Mesh(cyl(0.09, 0.09, 0.05, 12), ironM); fl.position.set(sx, h - 0.12, sz); scene.add(fl); } // 天井をぬける所のブリキ板
      // 安全ガード枠（4本柱＋2段の輪。THREE_JNR に TorusGeometry が無いので細棒12本で輪を作る）
      for (const a of [0.4, 2.0, 3.6, 5.2]) box(scene, 0.03, 0.82, 0.03, sx + Math.cos(a) * 0.44, 0.04, sz + Math.sin(a) * 0.44, ironM);
      for (const gy of [0.48, 0.84]) for (let k = 0; k < 12; k++) {
        const a = (k + 0.5) * Math.PI * 2 / 12, seg = new T.Mesh(boxGeo(0.245, 0.03, 0.03), ironM);
        seg.position.set(sx + Math.cos(a) * 0.44, gy, sz + Math.sin(a) * 0.44);
        seg.rotation.y = -a + Math.PI / 2; scene.add(seg);
      }
      // 石炭バケツ
      const bk = new T.Mesh(cyl(0.14, 0.11, 0.28, 10), mat('#3f464d')); bk.position.set(sx - 0.62, 0.14, sz + 0.12); scene.add(bk);
      const coal = new T.Mesh(cyl(0.12, 0.12, 0.04, 10), mat('#111315')); coal.position.set(sx - 0.62, 0.28, sz + 0.12); scene.add(coal);
    }
    // 屋根・外の煙突・駅名看板・脇の木
    const lkr = Object.assign({}, lk, { axis: 'x', kind: lk.kind === 'hip' ? 'hip' : 'gable', rise: lk.blk ? 0.1 : Math.min(lk.rise + 0.05, 0.6) * 0.82, over: lk.blk ? 0.5 : 0.27 });
    const rf = putRoof(scene, lkr, w + OW + 0.26, d + 0.26, x + OW / 2, h, zc, mat(lk.roof[0], lk.roof[1]), wM);
    if (H.stSnow) putRoof(scene, Object.assign({}, lkr, { over: lkr.over + 0.01 }), w + OW + 0.26, d + 0.26, x + OW / 2, h + (lk.blk ? 0.15 : 0.05), zc, mat('#dfe5ec'), wM);
    if (lk.chimney) box(scene, 0.36, rf.top - h + 0.45, 0.36, x0 + 1.95, h, zc + 0.45, mat('#525252'));
    if (H.EK && lk.blk && OW) H.EK.blockTrim(scene, lk, { x0, x1: x1 + OW, z0, z1, h, dx, dHalf, rise: rf.rise, eave: rf.eave, over: 0.5, name, roma: H.roma, line: H.line, snow: H.stSnow }); else if (H.EK) H.EK.smallSign(scene, lk, name, dx, z0, dHalf, mat(lk.roof[0], lk.roof[1])); else sign(scene, signTex([{ text: `${name}駅`, serif: true }], { bg: '#f5f0e1', fg: '#111827', border: '#1f2937', w: 512, h: 128 }), 1.95, 0.44, dx, 2.34, z0 - 0.11, Math.PI);
    sign(scene, signTex([OW ? '改 札 口' : 'のりば'], { bg: H.EK ? '#f3f0e6' : '#1e3a8a', fg: H.EK ? '#15181c' : '#fff', w: 256, h: 80 }), 1.1, 0.34, dx, 2.38, z1 + 0.11, 0);
    if (OW) H.EK.vent(scene, lk, x + OW / 2 - 1.2, rf.top, zc); if (OW) { const tx = x1 + OW + 3.3, tz = z0 - 1.9, iM = H.EK.ishi(); for (const s of [-1, 1]) { box(scene, 1.9, 0.32, 0.22, tx, 0, tz + s * 0.84, iM); box(scene, 0.22, 0.32, 1.46, tx + s * 0.84, 0, tz, iM); } box(scene, 1.46, 0.24, 1.46, tx, 0, tz, H.stSnow ? mat('#e4e8ed') : mat('#6a5b45', 'platsoil')); treeQ(scene, tx, tz, lk); if (ctx.pools) ctx.pools.push({ x: dx, y: 0.02, z: z0 - 1.6, w: 3.6, d: 3.2 }, { x: dx, y: 0.02, z: z1 + 2.0, w: 3.6, d: 2.8 }); } else treeQ(scene, x1 + 3.2, z0 - 1.5, lk);
  };

  return { bldg, bigPlace, landmark, house, houseIn, buildTachisoba, buildSmallWaitingRoom };
};
