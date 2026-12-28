// v15.78f259 跨線橋：板ばりのかべと窓、階段の上のななめの屋根、下のあいた鉄の骨組み（前は屋根のない、むくのコンクリートの階段だった）
// 手本：Wikimedia Commons の1985年の厚木駅の写真（駅舎の右の跨線橋。ななめの屋根、上のかべのよごれた波板、四角い窓）。形だけの手本で、どの駅をどの色にするかは作ったもの
window.__SW_KAIDAN = (K) => {
  const { T, mat, cache } = K; // canvasTex は通路のタイルに使う
  const WALL = [['#d8d1bf', 'stucco'], ['#c9d0c6', 'siding'], ['#87694b', 'siding'], ['#b4c0ae', 'siding'], ['#d6cfbb', 'siding']], FRM = ['#e9e5d8', '#e4e2d8', '#5f4a37', '#e6e3d6', '#8b5f4a'];
  const glass = () => cache.kaidanGlass || (cache.kaidanGlass = new T.MeshStandardMaterial({ color: '#b4c8cb', transparent: true, opacity: 0.2, roughness: 0.18, metalness: 0.1, depthWrite: false, side: 2, userData: { yoru: '#4a3f28' } }));
  // 材質ごとに1つの面にまとめる
  const packer = (kf) => { const bag = new Map();
    // ななめの箱：x0〜x1 の間で、下の高さ b0→b1、上の高さ t0→t1
    const pr = (m, x0, x1, b0, b1, t0, t1, z0, z1, ox = 0, oy = 0) => { if (!bag.has(m)) bag.set(m, { P: [], N: [], U: [], k: kf ? kf(m) : 1 }); const G = bag.get(m), k9 = G.k, c = [[x0, b0, z0], [x1, b1, z0], [x1, t1, z0], [x0, t0, z0], [x0, b0, z1], [x1, b1, z1], [x1, t1, z1], [x0, t0, z1]];
      for (const [i, j, k, l] of [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]]) { const a = c[i], b = c[j], d = c[l], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], q = Math.hypot(...n); if (q < 1e-7) continue; const ax = Math.abs(n[0]) / q > 0.9, az = Math.abs(n[2]) / q > 0.9;
        for (const w of [i, j, k, i, k, l]) { const p = c[w]; G.P.push(...p); G.N.push(n[0] / q, n[1] / q, n[2] / q); G.U.push((ax ? p[2] : p[0]) * k9, (az || ax ? p[1] - oy : p[2]) * k9); } } };
    const flush = (scene) => { for (const [m, G] of bag) { const g = new T.BufferGeometry(); for (const [k, A, c] of [['position', G.P, 3], ['normal', G.N, 3], ['uv', G.U, 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A), c)); const q = new T.Mesh(g, m); q.castShadow = m !== glass(); q.receiveShadow = true; scene.add(q); } };
    return { pr, flush }; };
  // o: { L, SX0, SX1, BX1, DECK_H, seed, open（かべのない形）, roofM, snow }
  const build = (scene, o) => {
    const { L, SX0, SX1, BX1, DECK_H: DH } = o, B = L.bridge, v = o.seed % WALL.length, W = mat(...WALL[v]), F = mat(FRM[v]), FE = mat('#7d827b', 'painted'), IN = mat('#c6c0ae', 'siding'), ST = mat('#8f897d', 'stucco'), NS = mat('#b3a988', 'painted'), WD = mat('#6d5b48', 'wood'), TR = mat('#8e897d', 'corrugated'), SN = o.snow ? mat('#e6ebf2') : null;
    const P0 = packer((m) => (m === W || m === IN ? 1.9 : 1)), pr = P0.pr;
    const bx = (m, x0, x1, y0, y1, z0, z1) => pr(m, x0, x1, y0, y0, y1, y1, z0, z1), h = (x) => DH * (x - SX0) / (SX1 - SX0), sl = (m, x0, x1, lo, hi, z0, z1) => pr(m, x0, x1, h(x0) + lo, h(x1) + lo, h(x0) + hi, h(x1) + hi, z0, z1);
    const WA = 1.12, WB = 2.08, TP = 2.62, X0 = SX0 + 1.2;
    for (const p of L.platforms) { const z0 = p.stair.z0, z1 = p.stair.z1, n = 16, dx = (SX1 - SX0) / n;
      for (let i = 0; i < n; i++) { const t = (i + 1) / n * DH, x = SX0 + dx * i; bx(ST, x, x + dx + 0.01, Math.max(0, x > SX0 + 4.4 ? t - 0.5 : 0), t, z0, z1); bx(NS, x - 0.012, x + 0.045, t - 0.03, t + 0.006, z0 + 0.12, z1 - 0.12); } // 段の先のすべり止め
      for (const [za, zb] of [[z0 - 0.1, z0 + 0.02], [z1 - 0.02, z1 + 0.1]]) { const zi = (za + zb) / 2;
        pr(W, SX0 + 0.3, SX0 + 4.5, 0, 0, h(SX0 + 0.3), h(SX0 + 4.5), za + 0.015, zb - 0.015); // 低い所の下は板でふさぐ
        sl(FE, SX0 + 4.4, SX1, -0.62, 0.02, za - 0.01, zb + 0.01); // ななめの鉄のけた
        sl(W, SX0, SX1, -0.02, WA, za, zb); sl(F, SX0, SX1, WA, WA + 0.07, za - 0.025, zb + 0.025);
        const nb = 7, bw = (SX1 - X0) / nb; for (let k = 0; k <= nb; k++) { const x = Math.min(SX1 - 0.09, X0 + k * bw), e = k === 0 || k === nb ? 0.12 : 0.075; pr(F, x, x + e, h(x) + (k ? WA : 0), h(x + e) + (k ? WA : 0), h(x) + TP, h(x + e) + TP, za + 0.01, zb - 0.01); if (!o.open && k < nb) { const c = x + bw / 2; pr(F, c, c + 0.035, h(c) + WA, h(c) + WA, h(c) + WB, h(c) + WB, zi - 0.02, zi + 0.02); } }
        if (!o.open) { sl(F, X0, SX1, WB - 0.03, WB + 0.05, za - 0.015, zb + 0.015); sl(TR, X0, SX1, WB + 0.05, TP, za, zb); sl(glass(), X0 + 0.1, SX1, WA + 0.07, WB - 0.03, zi - 0.004, zi + 0.004); } else sl(F, X0, SX1, TP - 0.16, TP, za, zb);
        const hz = za < (z0 + z1) / 2 ? zb + 0.07 : za - 0.07; sl(WD, SX0 + 0.2, SX1, 0.86, 0.92, hz - 0.03, hz + 0.03); for (let x = SX0 + 0.35; x < SX1; x += 1.65) bx(FE, x, x + 0.04, h(x) + 0.8, h(x) + 0.87, Math.min(hz, zi), Math.max(hz, zi)); const pz = za < (z0 + z1) / 2 ? za : zb - 0.13; bx(F, SX0 - 0.02, SX0 + 0.11, 0, h(SX0) + WA + 0.1, pz, pz + 0.13); bx(F, SX1 - 0.07, SX1 + 0.075, DH, DH + TP, zi - 0.075, zi + 0.075); } // 手すりと受け金具、かべのはしの柱
      const ov = 0.32, r0 = X0 - 0.25, r1 = SX1 + 0.02; sl(o.roofM, r0, r1, TP + 0.05, TP + 0.1, z0 - ov, z1 + ov); sl(IN, r0 + 0.05, r1, TP + 0.02, TP + 0.045, z0 - ov + 0.03, z1 + ov - 0.03); if (SN) sl(SN, r0 - 0.05, r1, TP + 0.1, TP + 0.27, z0 - ov - 0.04, z1 + ov + 0.04);
      for (let x = X0 + 0.7; x < SX1 - 0.3; x += 1.5) pr(WD, x, x + 0.08, h(x) + TP - 0.12, h(x + 0.08) + TP - 0.12, h(x) + TP + 0.02, h(x + 0.08) + TP + 0.02, z0 + 0.03, z1 - 0.03);
      // 柱とすじかい：階段の中ほどと、橋の両がわ
      for (const x of [SX0 + 8, SX1 + 0.12, BX1 - 0.12]) { const tp = x < SX1 ? h(x) - 0.55 : DH - 0.3; for (const z of [z0 + 0.02, z1 - 0.02]) { bx(FE, x - 0.1, x + 0.1, 0, tp, z - 0.09, z + 0.09); bx(ST, x - 0.24, x + 0.24, 0, 0.12, z - 0.22, z + 0.22); } bx(FE, x - 0.06, x + 0.06, tp - 0.24, tp, z0, z1); }
      for (const z of [z0 + 0.02, z1 - 0.02]) { const a = SX1 + 0.12, b = BX1 - 0.12; pr(FE, a, b, 2.5, DH - 0.55, 2.58, DH - 0.47, z - 0.025, z + 0.025); pr(FE, a, b, DH - 0.55, 2.5, DH - 0.47, 2.58, z - 0.025, z + 0.025); bx(FE, a, b, 2.44, 2.54, z - 0.05, z + 0.05); } }
    // 橋の上：床、けた、かべと窓、天じょう
    bx(ST, SX1, BX1, DH - 0.3, DH, B.z0, B.z1); for (const x of [SX1 + 0.02, BX1 - 0.16]) bx(FE, x, x + 0.14, DH - 0.52, DH - 0.02, B.z0, B.z1);
    const side = (xa, xb, a, b) => { if (b - a < 0.1) return; const xi = (xa + xb) / 2; bx(W, xa, xb, DH - 0.02, DH + WA, a, b); bx(F, xa - 0.025, xb + 0.025, DH + WA, DH + WA + 0.07, a, b); const k = Math.max(1, Math.round((b - a) / 1.5)), d = (b - a) / k; for (let i = 0; i <= k; i++) { const z = Math.min(b - 0.05, Math.max(a + 0.05, a + i * d)); bx(F, xa + 0.01, xb - 0.01, DH + WA, DH + TP, z - 0.045, z + 0.045); if (!o.open && i < k) { const c = z + d / 2; if (c < b - 0.2) bx(F, xi - 0.02, xi + 0.02, DH + WA, DH + WB, c - 0.018, c + 0.018); } }
      if (!o.open) { bx(F, xa - 0.015, xb + 0.015, DH + WB - 0.03, DH + WB + 0.05, a, b); bx(TR, xa, xb, DH + WB + 0.05, DH + 2.7, a, b); bx(glass(), xi - 0.004, xi + 0.004, DH + WA + 0.07, DH + WB - 0.03, a, b); } };
    side(BX1 - 0.06, BX1 + 0.06, B.z0, B.z1); { let z = B.z0; for (const [a, b] of L.platforms.map((q) => [q.stair.z0, q.stair.z1]).sort((a, b) => a[0] - b[0])) { side(SX1 - 0.06, SX1 + 0.06, z, a); z = Math.max(z, b); } side(SX1 - 0.06, SX1 + 0.06, z, B.z1); }
    for (const z of [B.z0, B.z1]) { bx(W, SX1, BX1, DH - 0.02, DH + WA, z - 0.06, z + 0.06); bx(F, SX1, BX1, DH + WA, DH + WA + 0.07, z - 0.085, z + 0.085); for (const x of [SX1 + 0.05, (SX1 + BX1) / 2, BX1 - 0.05]) bx(F, x - 0.045, x + 0.045, DH + WA, DH + TP, z - 0.05, z + 0.05); if (!o.open) { bx(TR, SX1, BX1, DH + WB, DH + 2.7, z - 0.06, z + 0.06); bx(glass(), SX1, BX1, DH + WA + 0.07, DH + WB, z - 0.004, z + 0.004); } }
    bx(IN, SX1 - 0.25, BX1 + 0.25, DH + 2.67, DH + 2.695, B.z0 - 0.25, B.z1 + 0.25); for (let z = B.z0 + 0.7; z < B.z1; z += 1.5) bx(WD, SX1, BX1, DH + 2.55, DH + 2.67, z, z + 0.08);
    if (SN) bx(SN, SX1 - 0.36, BX1 + 0.36, DH + 2.9, DH + 3.12, B.z0 - 0.36, B.z1 + 0.36); if (o.glassMats && !o.glassMats.includes(glass())) o.glassMats.push(glass());
    P0.flush(scene);
  };
  // v15.78f260 地下・高架下の通路：10cm角のタイルのかべと色の帯、はりのある天じょう、市松の床、みぞ、階段の手すりとななめの天じょう（前は水色の床と、のっぺりした天じょうだけだった）
  //   手もとに1981年ごろの通路の写真がなく、形と色は作ったもの
  const TIL = [['#d9d2bd', '#7a5138', '#cfc7b0'], ['#c3d0c0', '#3f6a55', '#d6d8cc'], ['#d8dad5', '#3d5a80', '#d8d6cc'], ['#d6c9a8', '#8c3f2f', '#d3ccb8']];
  const hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };
  const shade = (c, k) => { const n = parseInt(c.slice(1), 16); return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`; };
  const texM = (key, w, h, rx, ry, rough, f) => cache[key] || (cache[key] = (() => { const t = K.canvasTex(w, h, f); t.wrapS = t.wrapT = T.RepeatWrapping || 1000; t.repeat.set(1 / rx, 1 / ry); t.anisotropy = 4; return new T.MeshStandardMaterial({ map: t, roughness: rough }); })());
  const tileW = (v, pl) => texM(`udTile${v}${pl ? 'p' : ''}`, 1024, 1536, 2, 3, 0.42, (g, w, h) => { const [c, b] = TIL[v], n = 20, m = 30, s = w / n; g.fillStyle = '#8f897b'; g.fillRect(0, 0, w, h); // よこ2m・たて3m
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const y = m - 1 - j, band = !pl && (y === 11 || y === 12), k = 0.93 + hs(i + v, j) * 0.1 - (hs(i, j + 40) > 0.985 ? 0.12 : 0); g.fillStyle = shade(band ? b : y > 24 ? shade0(c) : c, k); g.fillRect(i * s + 1.6, j * s + 1.6, s - 3.2, s - 3.2); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(i * s + 3, j * s + 3, s - 6, 3); }
    const e = g.createLinearGradient(0, h * 0.8, 0, h); e.addColorStop(0, 'rgba(70,58,40,0)'); e.addColorStop(1, 'rgba(70,58,40,.34)'); g.fillStyle = e; g.fillRect(0, h * 0.8, w, h * 0.2); for (let i = 0; i < 40; i++) { const x = hs(i, 3) * w, y = hs(i, 5) * h; g.fillStyle = `rgba(80,66,44,${(0.03 + hs(i, 7) * 0.06).toFixed(3)})`; g.fillRect(x, y, 3 + hs(i, 9) * 10, 60 + hs(i, 11) * 300); } });
  const shade0 = (c) => c;
  const floorM = () => texM('udFloor', 1024, 1024, 2.4, 2.4, 0.62, (g, w, h) => { const n = 8, s = w / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = shade((i + j) % 2 ? '#8f8674' : '#7d7566', 0.94 + hs(i, j) * 0.12); g.fillRect(i * s, j * s, s, s); g.strokeStyle = 'rgba(40,34,26,.4)'; g.lineWidth = 1.5; g.strokeRect(i * s, j * s, s, s); } for (let i = 0; i < 2600; i++) { g.fillStyle = i % 3 ? 'rgba(235,226,204,.16)' : 'rgba(40,34,26,.2)'; g.fillRect(hs(i, 1) * w, hs(i, 2) * h, 2 + hs(i, 3) * 4, 2 + hs(i, 4) * 3); } for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(46,40,32,.07)'; g.beginPath(); g.ellipse(hs(i, 21) * w, hs(i, 22) * h, 60 + hs(i, 23) * 120, 40 + hs(i, 24) * 60, hs(i, 25) * 3, 0, 7); g.fill(); } });
  // 通路はいつも蛍光灯の明かり：太陽や夜の暗さにあまり左右されないように、自分でも少し光る材質にする
  const lit = (key, m, k, c) => cache[`ud|${key}`] || (cache[`ud|${key}`] = (() => { const q = m.clone(); if (q.map) { q.emissive = new T.Color(c || '#fff6e4'); q.emissiveMap = q.map; } else q.emissive = q.color.clone(); q.emissiveIntensity = k; q.color.multiplyScalar(0.62); return q; })());
  // o: { L, SX0, SX1, BX1, seed, ad（広告の絵）, tube, elevated }
  const under = (scene, o) => {
    const { L, SX0, SX1, BX1 } = o, B = L.bridge, DH = L.deckH, v = o.seed % TIL.length, W = lit(`t${v}`, tileW(v), 0.4), WP = lit(`p${v}`, tileW(v, 1), 0.38), BD = lit(`b${v}`, mat(TIL[v][1]), 0.34), CB = lit('g', mat('#aaa596', 'stucco'), 0.34), FL = lit('f', floorM(), 0.42), TZ = lit('s', mat('#bdb5a4', 'stucco'), 0.36), DK = lit('d', mat('#4a463f'), 0.3), CP = lit('c', mat('#968e80', 'stucco'), 0.34), RL = lit('r', mat('#7a6650'), 0.34), IR = lit('i', mat('#8b8f88', 'painted'), 0.3), CE = lit('e', mat('#cfcabb', 'stucco'), 0.4), P = packer(), zc0 = B.z0 - 1.5, zc1 = B.z1 + 1.5, XB = BX1 + 0.25, H = 3.0;
    const bx = (m, x0, x1, y0, y1, z0, z1) => P.pr(m, x0, x1, y0, y0, y1, y1, z0, z1, 0, DH), pr = (m, ...a) => P.pr(m, ...a, 0, DH), h = (x) => DH * (x - SX0) / (SX1 - SX0);
    bx(FL, SX1 - 0.02, XB, DH - 0.2, DH, zc0, zc1); for (const x of [SX1 + 0.05, XB - 0.17]) { bx(DK, x, x + 0.12, DH, DH + 0.004, zc0, zc1); } // 床と、かべぎわのみぞ
    bx(CE, SX1 - 0.3, XB, DH + H, DH + H + 0.2, zc0, zc1); for (let z = zc0 + 0.15; z < zc1; z += 3) bx(CB, SX1, XB, DH + H - 0.24, DH + H + 0.01, z - 0.17, z + 0.17); for (const [a, b] of [[SX1, SX1 + 0.15], [XB - 0.15, XB]]) bx(IR, a, b, DH + H - 0.33, DH + H - 0.23, zc0, zc1); bx(IR, SX1 + 0.21, SX1 + 0.26, DH + H - 0.29, DH + H - 0.24, zc0, zc1); // 天じょうのはりと配管
    const wx = (xa, xb, a, b, y0 = DH, y1 = DH + H) => { if (b - a < 0.04) return; bx(W, xa, xb, y0, y1, a, b); }, sk = (x0, x1, a, b) => { if (b - a > 0.04) bx(CP, x0, x1, DH, DH + 0.12, a, b); };
    wx(XB, XB + 0.3, zc0, zc1); sk(XB - 0.02, XB, zc0, zc1); bx(W, SX1 - 0.3, XB + 0.3, DH, DH + H, zc0 - 0.3, zc0); bx(W, SX1 - 0.3, XB + 0.3, DH, DH + H, zc1, zc1 + 0.3);
    const gaps = L.platforms.map((q) => [q.stair.z0, q.stair.z1]).sort((a, b) => a[0] - b[0]); let z = zc0; for (const [a, b] of gaps) { wx(SX1 - 0.3, SX1, z, a); sk(SX1, SX1 + 0.02, z, a - 0.16); z = Math.max(z, b); wx(SX1 - 0.3, SX1, a, b, DH + 2.6, DH + H); for (const c of [a - 0.14, b]) bx(CP, SX1 - 0.02, SX1 + 0.035, DH, DH + 2.74, c, c + 0.14); bx(CP, SX1 - 0.31, SX1 + 0.035, DH + 2.58, DH + 2.74, a, b); } wx(SX1 - 0.3, SX1, z, zc1); sk(SX1, SX1 + 0.02, z + 0.16, zc1);
    const XC = SX0 + 2.6 / -DH * (SX1 - SX0); // ななめの天じょうが、ホームの床の高さに出る所
    for (const p of L.platforms) { const a = p.stair.z0, b = p.stair.z1, n = 26, dx = (SX1 - SX0) / n, c = (a + b) / 2;
      for (let i = 0; i < n; i++) { const t = DH * (i + 0.5) / n, x = SX0 + dx * i; bx(TZ, x, x + dx + 0.01, Math.max(DH - 0.2, t - 0.5), t, a, b); bx(DK, x + dx - 0.05, x + dx + 0.012, t - 0.02, t + 0.004, a + 0.1, b - 0.1); }
      for (const [za, zb] of [[a - 0.16, a + 0.015], [b - 0.015, b + 0.16]]) { const f = za < c ? zb : za, s = za < c ? 1 : -1; bx(WP, SX0 - 0.05, SX1, DH, 0.94, za, zb); pr(BD, SX0 + 0.5, SX1, h(SX0 + 0.5) + 0.93, h(SX1) + 1.02, h(SX0 + 0.5) + 1.11, h(SX1) + 1.2, Math.min(f, f + s * 0.005), Math.max(f, f + s * 0.005)); bx(CP, SX0 - 0.09, SX1 + 0.2, 0.94, 1.02, za - 0.04, zb + 0.04); pr(CP, SX0, SX1, 0, DH, 0.13, DH + 0.13, Math.min(f, f + s * 0.015), Math.max(f, f + s * 0.015));
        pr(RL, SX0 + 0.1, SX1 - 0.1, h(SX0 + 0.1) + 0.8, h(SX1 - 0.1) + 0.8, h(SX0 + 0.1) + 0.86, h(SX1 - 0.1) + 0.86, f + s * 0.09 - 0.03, f + s * 0.09 + 0.03); for (const x of [SX0 + 0.1, SX1 - 0.16]) bx(RL, x, x + 0.06, h(x) + 0.78, h(x) + 0.85, Math.min(f, f + s * 0.12), Math.max(f, f + s * 0.12)); for (let x = SX0 + 0.3; x < SX1; x += 1.6) bx(IR, x, x + 0.04, h(x) + 0.75, h(x) + 0.81, Math.min(f, f + s * 0.09), Math.max(f, f + s * 0.09)); }
      pr(CE, XC, SX1, 0.0, DH + 2.6, 0.2, DH + 2.8, a, b); bx(WP, XC - 0.02, XC + 0.18, 0, 0.94, a, b); bx(WP, SX1 + 0.02, SX1 + 0.2, 0, 0.94, a - 0.16, b + 0.16); bx(CP, XC - 0.06, SX1 + 0.24, 0.94, 1.02, a - 0.02, b + 0.02); // 階段のななめの天じょうと、上のふた
      o.tube(SX0 + 9.6, h(SX0 + 9.6) + 2.42, b - 0.22, 1.2, 1.4); for (const d of [-0.45, 0.45]) bx(IR, SX1 + 0.39, SX1 + 0.41, DH + 2.45, DH + H, c + d - 0.01, c + d + 0.01); }
    // かべの広告（のりばの口と出口の札をよける）
    if (o.ad) { const F = mat('#2e3432'); let k = o.seed % 20; for (let q = zc0 + 3.1; q < zc1 - 2; q += 3.4 + hs(q, 3) * 2.4) { if (L.platforms.some((p) => Math.abs((p.stair.z0 + p.stair.z1) / 2 - q) < 2.7)) continue; const e = 0.72 + hs(q, 9) * 0.28; if (Math.abs(((q - zc0 - 8 + 12) % 24 + 24) % 24 - 12) < 2.2) continue; if (hs(q, o.seed % 97) < 0.22) { k++; continue; } bx(F, XB - 0.05, XB, DH + 1.58 - 0.7 * e, DH + 1.58 + 0.7 * e, q - 1.2 * e, q + 1.2 * e); o.ad(k, 2.26 * e, 1.26 * e, XB - 0.056, DH + 1.58, q, -Math.PI / 2); k += 3; } }
    P.flush(scene);
  };
  return { build, under };
};
