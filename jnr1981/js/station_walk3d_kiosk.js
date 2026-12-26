'use strict';
// v15.78f187 ホームの売店（キヨスク）と、駅弁の売り場
//   手本：1971年の浜坂駅の売店（クリーム色の腰板・濃い色の柱・ガラスの中の棚・牛乳びんのケース・雑誌の台・たばこの札・アイスクリームの札）と、
//   1971年の静岡駅のホーム（ステンレスの腰・まわり全部がガラスの駅弁の売り場に赤い字、奥に品物のつまった売店、折りたたみの台と丸いす）の写真。
//   どちらも1981年より10年前の写真。品物・字・どの駅のどこにあるかは作ったもの。値段は書かない（1981年の値段を確かめていないため）
window.__SW_KIOSK = (K) => {
  const { T, cache, box, mat, canvasTex, sign, signTex, person, tube } = K, FONT = '"Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif', PI = Math.PI;
  const once = (k, f) => cache[k] || (cache[k] = f());
  const rnd = (s) => () => (s = (s * 7919 + 13) % 9973) / 9973;
  const txm = (t) => t.userData.kq || (t.userData.kq = new T.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12 }));
  const glassM = () => once('kioskGlass', () => new T.MeshStandardMaterial({ color: '#cfe0e2', roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.17, depthWrite: false }));
  // 棚の品物：上から、びんとかん、箱の菓子とみやげ、たばこ、本
  const shelf = () => once('kioskShelf', () => canvasTex(1024, 512, (g, w, h) => {
    const r = rnd(41), P = ['#96443a', '#bd9a4e', '#d8d1bb', '#4d6e58', '#4a5f80', '#b0714a', '#7c3b52', '#d8d4c6', '#4e8a9a'], pk = () => P[(r() * P.length) | 0];
    g.fillStyle = '#5b574e'; g.fillRect(0, 0, w, h);
    for (let q = 0; q < 4; q++) { const y0 = q * 128, b = y0 + 118; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y0, w, 26);
      for (let x = 4; x < w - 16;) {
        if (q === 0) { const c = ['#4a2414', '#1e4a2c', '#7a4a18', '#d9d5c4', '#a8301f'][(x / 170) % 5 | 0], bw = 17; g.fillStyle = c; g.fillRect(x, b - 62, bw, 62); g.fillRect(x + 5, b - 88, 7, 28); g.fillStyle = '#d8cfae'; g.fillRect(x, b - 42, bw, 22); g.fillStyle = '#b8322a'; g.fillRect(x + 5, b - 92, 7, 6); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 3, b - 60, 3, 58); x += bw + 4; }
        else if (q === 1) { const bw = 30 + r() * 46, bh = 40 + r() * 44, c = pk(); g.fillStyle = c; g.fillRect(x, b - bh, bw, bh); g.fillStyle = pk(); g.fillRect(x, b - bh * 0.62, bw, bh * 0.3); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x + bw * 0.2, b - bh * 0.54, bw * 0.6, 5); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + bw - 2, b - bh, 2, bh); x += bw + 3; }
        else if (q === 2) { const c = ['#e9e2cc', '#b8322a', '#2c4f86', '#d9a531', '#e9e2cc', '#2f6a4a'][(x / 92) % 6 | 0]; for (let k = 0; k < 4; k++) { const y = b - 25 - k * 25; g.fillStyle = c; g.fillRect(x, y, 19, 23); g.fillStyle = c === '#e9e2cc' ? '#3a4a78' : '#f0ead6'; g.beginPath(); g.arc(x + 9.5, y + 12, 5, 0, 7); g.fill(); } x += 23; }
        else { const bw = 9 + r() * 10, bh = 74 + r() * 26; g.fillStyle = pk(); g.fillRect(x, b - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x + bw * 0.35, b - bh + 10, Math.max(2, bw * 0.28), bh * 0.5); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + bw - 1, b - bh, 1, bh); x += bw + 0.6; }
      }
      if (q < 3) for (let x = 20; x < w; x += 58) { g.fillStyle = '#f3f0e2'; g.fillRect(x, b - 3, 26, 11); g.fillStyle = '#444'; g.fillRect(x + 4, b + 1, 17, 3); }
      g.fillStyle = '#d9d8cf'; g.fillRect(0, b + 5, w, 6); }
  }));
  // 雑誌の表紙8つ（実在の誌名は使わない）
  const covers = () => once('kioskCovers', () => canvasTex(1024, 384, (g, w, h) => {
    const N = [['週刊', '#b04a40', '#fbf3df'], ['小説', '#dcc272', '#8f362c'], ['時刻表', '#e8e4d4', '#1d3f7a'], ['野球', '#4d7599', '#f4f1e6'], ['家庭', '#d9adb0', '#7a1f3a'], ['映画', '#34363a', '#dcc272'], ['旅', '#5a9a72', '#fff'], ['将棋', '#d9b06a', '#2a1c10']];
    N.forEach(([s, bg, fg], i) => { const cw = w / 8, x = i * cw, r = rnd(17 + i * 61); g.fillStyle = bg; g.fillRect(x, 0, cw, h); g.fillStyle = fg; g.font = `900 ${s.length > 2 ? 40 : s.length > 1 ? 56 : 74}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + cw / 2, 52, cw - 10);
      if (i === 2 || i === 6) { g.fillStyle = i === 2 ? '#7fa6c4' : '#cfe0d6'; g.fillRect(x + 10, 110, cw - 20, 170); g.fillStyle = i === 2 ? '#b23a2c' : '#3a5a48'; g.beginPath(); g.moveTo(x + 10, 280); g.lineTo(x + cw * 0.45, 170); g.lineTo(x + cw - 10, 280); g.fill(); g.fillRect(x + 10, 262, cw - 20, 18); }
      else { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 6, 100, cw - 12, 200); g.fillStyle = ['#d8aa84', '#cf9c7a'][i % 2]; g.fillRect(x + cw / 2 - 11, 216, 22, 26); g.beginPath(); g.ellipse(x + cw / 2, 186, 31, 40, 0, 0, 7); g.fill(); g.fillStyle = '#2a201c'; g.beginPath(); g.ellipse(x + cw / 2, 158, 38, 30, 0, PI, 0); g.fill(); g.fillRect(x + cw / 2 - 38, 156, 9, i % 2 ? 60 : 24); g.fillRect(x + cw / 2 + 29, 156, 9, i % 2 ? 60 : 24); g.fillStyle = ['#f3efe2', '#31507e', '#7a2430'][i % 3]; g.beginPath(); g.ellipse(x + cw / 2, 288, 56, 62, 0, PI, 0); g.fill(); g.fillStyle = '#3a2620'; g.fillRect(x + cw / 2 - 17, 182, 8, 4); g.fillRect(x + cw / 2 + 9, 182, 8, 4); g.strokeStyle = '#a04a42'; g.lineWidth = 3; g.beginPath(); g.arc(x + cw / 2, 200, 10, 0.5, PI - 0.5); g.stroke(); }
      g.fillStyle = fg; for (let k = 0; k < 4; k++) g.fillRect(x + 12, 306 + k * 17, (cw - 24) * (0.5 + r() * 0.5), 8); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + cw - 2, 0, 2, h); });
  }));
  // 新聞：題字・見出し・段組みの灰色
  const paper = () => once('kioskPaper', () => canvasTex(512, 384, (g, w, h) => { const r = rnd(77); g.fillStyle = '#dcd7c6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) { const x = i * 256; g.fillStyle = '#1c1c1c'; g.fillRect(x + 208, 12, 38, 104); g.fillStyle = '#e8e3d3'; g.font = `900 30px ${FONT}`; g.textAlign = 'center'; [...(i ? '夕刊' : '新聞')].forEach((c, k) => g.fillText(c, x + 227, 50 + k * 42)); g.fillStyle = i ? '#a02a20' : '#1c1c1c'; g.fillRect(x + 14, 14, 180, 34); g.fillStyle = '#1c1c1c'; g.fillRect(x + 14, 60, 120, 18); g.fillStyle = '#8d897c'; g.fillRect(x + 14, 90, 92, 74); g.fillStyle = 'rgba(50,48,44,.55)'; for (let q = 0; q < 3; q++) for (let c = 0; c < 38; c++) { const yy = 176 + q * 66; if (q === 0 && c > 30) continue; g.fillRect(x + 14 + c * 6.2, yy, 2.6, 44 + r() * 14); } g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 254, 0, 2, h); } }));
  // 牛乳びんのケースの中：白・茶・だいだいのびんが2段、下は缶
  const milk = () => once('kioskMilk', () => canvasTex(256, 384, (g, w, h) => { g.fillStyle = '#23302f'; g.fillRect(0, 0, w, h); const l = g.createLinearGradient(0, 0, 0, 60); l.addColorStop(0, '#dfeee8'); l.addColorStop(1, 'rgba(223,238,232,0)'); g.fillStyle = l; g.fillRect(0, 0, w, 60);
    for (let q = 0; q < 3; q++) { const b = 118 + q * 126; for (let i = 0; i < 7; i++) { const x = 12 + i * 34; if (q < 2) { const c = ['#f3f1e6', '#f3f1e6', '#8a5a34', '#8a5a34', '#e8a24a', '#f3f1e6', '#5a3420'][(i + q * 3) % 7]; g.fillStyle = c; g.fillRect(x, b - 52, 25, 52); g.beginPath(); g.moveTo(x, b - 52); g.lineTo(x + 6, b - 72); g.lineTo(x + 19, b - 72); g.lineTo(x + 25, b - 52); g.fill(); g.fillStyle = ['#2c62a8', '#b8322a', '#2f6a4a'][(i + q) % 3]; g.fillRect(x + 4, b - 40, 17, 13); g.fillStyle = '#e9e4d4'; g.fillRect(x + 5, b - 78, 15, 7); } else { g.fillStyle = ['#b8322a', '#d9a531', '#2c4f86', '#7a3a1c'][i % 4]; g.fillRect(x, b - 58, 25, 58); g.fillStyle = '#e4e0d2'; g.fillRect(x, b - 58, 25, 4); g.fillRect(x + 4, b - 38, 17, 12); } } g.fillStyle = '#d9ded6'; g.fillRect(0, b, w, 7); }
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(110, 0); g.lineTo(20, h); g.lineTo(-50, h); g.fill(); }));
  // 駅弁の掛け紙6つ
  const wraps = () => once('kioskWraps', () => canvasTex(768, 256, (g, w, h) => { [['幕の内', '#e9dfc2', '#8a2a20'], ['お弁当', '#b8402e', '#f6ecd0'], ['すし', '#dfe6d2', '#2f5a3c'], ['とりめし', '#e6b85a', '#5a2414'], ['釜めし', '#d9c7a0', '#3a2418'], ['おべんとう', '#c9d6dc', '#234a72']].forEach(([s, bg, fg], i) => { const x = i * 128; g.fillStyle = bg; g.fillRect(x, 0, 128, h); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(x + 8, 8, 112, h - 16); g.fillStyle = fg; g.globalAlpha = 0.25; g.beginPath(); g.moveTo(x + 10, 216); g.lineTo(x + 50, 128); g.lineTo(x + 118, 216); g.fill(); g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = s.length, st = Math.min(54, 200 / n); g.font = `900 ${st * 0.86}px ${FONT}`; [...s].forEach((c, k) => g.fillText(c, x + 64, 128 + (k - (n - 1) / 2) * st)); }); }));

  // 置き場所 (X,Z) と向き d（1＝線路のある+z を向く、−1＝反対向き）
  const kit = (P, X, Z, d) => {
    const B = (w, h, dd, x, y, z, m) => box(P, w, h, dd, X + d * x, y, Z + d * z, typeof m === 'string' ? mat(m) : m);
    const S = (t, w, h, x, y, z, ry, both) => sign(P, t, w, h, X + d * x, y, Z + d * z, (ry || 0) + (d < 0 ? PI : 0), both);
    // 絵の一部 [u0,v0,u1,v1] をはった板。rx で上に向ける
    const Q = (t, uv, w, h, x, y, z, ry, rx) => { const g = new T.PlaneGeometry(w, h), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, uv[0] + U.getX(i) * (uv[2] - uv[0]), uv[1] + U.getY(i) * (uv[3] - uv[1])); if (rx) g.rotateX(-rx); g.rotateY((ry || 0) + (d < 0 ? PI : 0)); const m = new T.Mesh(g, txm(t)); m.position.set(X + d * x, y, Z + d * z); P.add(m); return m; };
    // ガラスは、1つの売店の分をまとめて1枚に（すける物は描く回数がふえやすいため）
    const gl = [], G = (w, h, dd, x, y, z) => gl.push([w, h, dd, X + d * x, y + h / 2, Z + d * z]);
    const glaze = () => { const p = [], n = [], u = [], I = []; for (const [w, h, dd, x, y, z] of gl) { const g = new T.BoxGeometry(w, h, dd), A = g.attributes, o = p.length / 3; for (let i = 0; i < A.position.count; i++) { p.push(A.position.getX(i) + x, A.position.getY(i) + y, A.position.getZ(i) + z); n.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)); u.push(0, 0); } for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + o); g.dispose(); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(I), 1)); const m = new T.Mesh(g, glassM()); m.userData.keep = true; m.renderOrder = 3; P.add(m); };
    const L = (len, x, y, z, p) => tube(X + d * x, y, Z + d * z, len, p);
    return { B, S, Q, G, L, glaze };
  };
  const cov = (i) => [(i % 8) / 8, 0, (i % 8 + 1) / 8, 1], news = (i) => [(i % 2) / 2, 0, (i % 2 + 1) / 2, 1], wrp = (i) => [(i % 6) / 6, 0, (i % 6 + 1) / 6, 1];

  // キヨスク：幅2.8 奥行1.7 高さ2.4
  const kiosk = (P, X, Z, d, o) => {
    const { B, S, Q, G, L, glaze } = kit(P, X, Z, d), post = '#2c3438', cream = '#d9ccb4', white = '#e9e6da', W = 1.4, D = 0.85, seam = '#4a4a44';
    B(2.76, 0.07, 1.66, 0, 0, 0, '#3a3a38');
    for (const [x, w] of [[-1.01, 0.68], [0.59, 1.52]]) { B(w, 0.76, 0.05, x, 0.07, D - 0.04, cream); B(w, 0.035, 0.06, x, 0.83, D - 0.035, seam); } // 腰板（まん中はびんのケース）
    for (const e of [-1, 1]) { B(0.05, 0.76, 1.56, e * (W - 0.04), 0.07, 0, cream); B(0.06, 0.035, 1.56, e * (W - 0.035), 0.83, 0, seam); }
    B(2.7, 0.76, 0.05, 0, 0.07, -D + 0.04, cream); B(2.7, 0.035, 0.06, 0, 0.83, -D + 0.035, seam);
    for (const x of [-W + 0.02, W - 0.02]) for (const z of [-D + 0.02, D - 0.02]) B(0.09, 2.12, 0.09, x, 0.05, z, post);
    B(2.98, 0.27, 1.88, 0, 2.13, 0, white); B(3.02, 0.03, 1.92, 0, 2.4, 0, '#b9b8ae'); B(2.76, 0.02, 1.66, 0, 2.105, 0, '#efeee4'); B(3.0, 0.035, 1.9, 0, 2.115, 0, '#8f3029');
    const nm = once('kioskName', () => signTex([{ text: '鉄道弘済会', size: 30, x: 0.17, color: '#3b4148', y: 0.52 }, { text: 'キ ヨ ス ク', size: 62, x: 0.55, color: '#a32c25', y: 0.52 }], { bg: '#e9e6da', w: 768, h: 72 }));
    S(nm, 2.7, 0.25, 0, 2.27, 0.945, 0); S(nm, 1.75, 0.162, W + 0.095, 2.27, 0, PI / 2); S(nm, 1.75, 0.162, -W - 0.095, 2.27, 0, -PI / 2); if (o.back) S(nm, 2.7, 0.25, 0, 2.27, -0.945, PI);
    // うしろの棚（中）と、うしろの壁（外）
    B(2.62, 1.26, 0.04, 0, 0.86, -D + 0.05, '#cfc9b9'); Q(shelf(), [0, 0, 1, 1], 2.56, 1.18, 0, 1.47, -D + 0.075);
    for (let q = 0; q < 3; q++) { const y = 1.17 + q * 0.295; B(2.56, 0.018, 0.17, 0, y - 0.02, -D + 0.16, '#d9d8cf'); }
    { const r = rnd(29), C = ['#96443a', '#bd9a4e', '#d8d1bb', '#4d6e58', '#4a5f80', '#b0714a'], CM = C.map((c) => mat(c)); // 棚の手前の品物
      for (let q = 0; q < 3; q++) for (let x = -1.2; x < 1.2;) { const w = 0.07 + r() * 0.1, h = 0.08 + r() * 0.12; if (x + w < 1.24 && r() < 0.72) B(w, h, 0.07, x + w / 2, 1.17 + q * 0.295, -D + 0.2, CM[(r() * 6) | 0]); x += w + 0.015; } }
    // 左：ガラスの中の本棚とアイスクリームの札
    G(0.66, 1.2, 0.015, -1.01, 0.88, D - 0.03); for (const y of [1.22, 1.55]) B(0.58, 0.015, 0.2, -1.01, y, D - 0.17, '#cfd2ca'); for (let i = 0; i < 3; i++) for (let q = 0; q < 3; q++) Q(covers(), cov(i * 3 + q * 5), 0.185, 0.27, -1.21 + i * 0.205, 1.03 + q * 0.335, D - 0.1 - q * 0.01, 0, 0.12);
    S(once('kioskIce', () => signTex([{ text: 'アイスクリーム', size: 44 }], { bg: '#c9506a', fg: '#fff5ea', w: 384, h: 96 })), 0.5, 0.125, -1.06, 0.95, D + 0.002, 0);
    G(0.015, 1.2, 1.5, -W + 0.03, 0.88, 0); Q(shelf(), [0, 0, 0.42, 0.5], 1.2, 0.56, -W + 0.09, 1.16, -0.05, -PI / 2);
    // まん中：牛乳びんのケース
    B(0.5, 1.16, 0.62, -0.42, 0.02, D - 0.27, '#e6e3d2'); Q(milk(), [0, 0, 1, 1], 0.42, 0.66, -0.42, 0.79, D + 0.046); B(0.46, 0.035, 0.02, -0.42, 1.125, D + 0.05, '#7c8a86'); B(0.46, 0.03, 0.02, -0.42, 0.43, D + 0.05, '#b9bcb0'); for (let k = 0; k < 4; k++) for (const e of [-1, 1]) B(0.15, 0.011, 0.006, -0.42 + e * 0.11, 0.17 + k * 0.03, D + 0.044, '#55524a'); B(0.56, 0.03, 0.66, -0.42, 1.18, D - 0.27, '#d3cfbd');
    // 右：新聞と雑誌の台
    B(1.52, 0.04, 0.56, 0.59, 0.86, D - 0.24, '#cfc6ae'); const st = [0.075, 0.05, 0.09, 0.06]; for (let i = 0; i < 4; i++) { B(0.32, st[i], 0.22, 0.04 + i * 0.37, 0.9, D - 0.1, '#d8d3c2'); Q(paper(), news(i), 0.315, 0.215, 0.04 + i * 0.37, 0.902 + st[i], D - 0.1, 0, PI / 2); }
    for (let q = 0; q < 2; q++) { B(1.44, 0.02, 0.03, 0.6, 0.93 + q * 0.13, D - 0.24 - q * 0.12, '#8d8a7c'); for (let i = 0; i < 7; i++) Q(covers(), cov(i + 2 + q * 3), 0.19, 0.26, -0.02 + i * 0.205, 1.045 + q * 0.14, D - 0.255 - q * 0.12, 0, 0.28); }
    B(0.62, 0.44, 0.2, 0.98, 0.86, D - 0.62, '#d9d3c0'); { const c = ['#a8524a', '#c9a75a', '#5f7f64', '#dcd7c8', '#536c8a', '#bd8558']; for (let i = 0; i < 6; i++) for (let q = 0; q < 2; q++) B(0.075, 0.05 + (i * 0.37 % 1) * 0.04, 0.09, 0.74 + i * 0.096, 1.3, D - 0.575 - q * 0.095, c[(i + q * 2) % 6]); } // ガムとあめ
    const tb = once('kioskTobacco', () => signTex([{ text: 'た ば こ', size: 72 }], { bg: '#b3261f', fg: '#fff7e8', w: 384, h: 112 })); S(tb, 0.52, 0.152, 0.62, 1.98, D - 0.05, 0, true); S(tb, 0.62, 0.18, W + 0.012, 1.98, -0.36, PI / 2, true);
    // 右の横：上は開いていて、雑誌をさげた針金の棚
    G(0.015, 1.2, 0.74, W - 0.03, 0.88, -D + 0.45); for (let q = 0; q < 3; q++) { B(0.03, 0.012, 1.1, W + 0.05, 0.2 + q * 0.27, -0.12, '#6f726c'); for (let i = 0; i < 5; i++) Q(covers(), cov(i * 3 + q + 1), 0.185, 0.25, W + 0.045, 0.33 + q * 0.27, -0.55 + i * 0.215, PI / 2, 0.1); }
    // うしろ：島のホームでは人が通るので、張り紙と新聞の針金かごを置く
    if (o.back) { B(2.62, 1.24, 0.03, 0, 0.87, -D + 0.02, '#ddd5c0'); for (const x of [-0.45, 0.45]) B(0.03, 1.24, 0.035, x, 0.87, -D + 0.018, '#8f8a7c');
      S(once('kioskPosterA', () => signTex([{ text: '冷たい', size: 54, y: 0.17, color: '#2c62a8' }, { text: '牛 乳', size: 92, y: 0.46, color: '#2c62a8' }, { text: 'コーヒー牛乳', size: 34, y: 0.76, color: '#7a4a2a' }], { bg: '#f1eee0', border: '#7fa6c4', w: 256, h: 340 })), 0.62, 0.82, -0.9, 1.5, -D - 0.004, PI);
      S(once('kioskPosterB', () => signTex([{ text: '旅の', size: 58, y: 0.16 }, { text: 'おみやげ', size: 58, y: 0.36 }, { text: '新聞・雑誌', size: 36, y: 0.64, color: '#3b4148' }, { text: 'おかし・たばこ', size: 32, y: 0.8, color: '#3b4148' }], { bg: '#efe3bd', fg: '#a32c25', w: 256, h: 340 })), 0.62, 0.82, 0.92, 1.5, -D - 0.004, PI);
      for (let i = 0; i < 4; i++) Q(covers(), cov(i * 3), 0.18, 0.25, -0.3 + i * 0.2, 1.72, -D - 0.012, PI, 0.06); for (let i = 0; i < 4; i++) Q(covers(), cov(i * 3 + 1), 0.18, 0.25, -0.3 + i * 0.2, 1.4, -D - 0.012, PI, 0.06); for (const y of [1.59, 1.27]) B(0.86, 0.02, 0.05, 0, y - 0.015, -D - 0.02, '#8d8a7c'); }
    L(1.3, 0.55, 2.06, D - 0.2, 1.1); L(1.3, -0.45, 2.06, -0.25, 1.1);
    glaze(); K.crew.push(person(P, X + d * 0.12, Z + d * -0.2, d > 0 ? 0.12 : PI + 0.12, { role: 'seller' }));
  };

  // 駅弁の売り場：幅2.6 奥行1.5。腰はステンレス、上はぐるりとガラス
  const bento = (P, X, Z, d) => {
    const { B, S, Q, G, L, glaze } = kit(P, X, Z, d), al = '#a9adac', W = 1.3, D = 0.75, cream = '#e3dcc8', steel = once('kioskSteel', () => new T.MeshStandardMaterial({ color: '#b4b8b7', roughness: 0.42, metalness: 0.35 }));
    B(2.5, 0.05, 1.4, 0, 0, 0, '#3a3a38'); for (const e of [-1, 1]) { B(2.6, 0.88, 0.04, 0, 0.05, e * (D - 0.02), steel); B(0.04, 0.88, 1.42, e * (W - 0.02), 0.05, 0, steel); } for (const e of [-1, 1]) { B(2.64, 0.04, 0.46, 0, 0.93, e * 0.54, '#8f9391'); B(0.5, 0.04, 0.62, e * 1.07, 0.93, 0, '#8f9391'); } // まん中は売り子の立つ所
    for (const z of [-D + 0.025, D - 0.025]) { for (const x of [-W + 0.025, -0.44, 0.44, W - 0.025]) B(0.05, 1.0, 0.05, x, 0.97, z, al); B(2.6, 0.04, 0.05, 0, 1.93, z, al); } for (const e of [-1, 1]) B(0.05, 0.04, 1.5, e * (W - 0.025), 1.93, 0, al);
    B(2.6, 0.27, 1.5, 0, 1.97, 0, cream); B(2.86, 0.08, 1.76, 0, 2.24, 0, '#d3cdb9'); B(2.88, 0.02, 1.78, 0, 2.32, 0, '#a5a296'); B(2.5, 0.015, 1.4, 0, 1.955, 0, '#efeee4');
    const fa = once('bentoFascia', () => signTex([{ text: 'お べ ん と う　お 茶　す し', size: 62 }], { bg: '#e3dcc8', fg: '#ab2c2a', w: 1024, h: 104 })), fs = once('bentoFasciaS', () => signTex([{ text: 'お弁当　お茶', size: 62 }], { bg: '#e3dcc8', fg: '#ab2c2a', w: 512, h: 104 }));
    const lo = once('bentoBody', () => canvasTex(1024, 340, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, '#aeb2b1'); l.addColorStop(0.3, '#c4c8c6'); l.addColorStop(0.55, '#a6aaa9'); l.addColorStop(1, '#bcc0be'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#b02a30'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `900 66px ${FONT}`; g.fillText('お弁当', 60, 62); g.fillText('お 茶', 760, 62); g.font = `bold 25px ${FONT}`; ['幕の内弁当', 'とりめし', '釜めし', 'いなりずし', 'サンドイッチ', 'お　茶'].forEach((s, k) => g.fillText(s, 66, 124 + k * 34)); g.fillStyle = '#26406e'; g.beginPath(); g.ellipse(650, 214, 190, 74, 0, 0, 7); g.fill(); g.fillStyle = '#f2efe4'; g.textAlign = 'center'; g.font = `900 84px ${FONT}`; g.fillText('駅 弁', 650, 218); g.fillStyle = 'rgba(80,70,50,.18)'; g.fillRect(0, h - 26, w, 26); }));
    for (const e of [1, -1]) { S(fa, 2.56, 0.26, 0, 2.105, e * (D + 0.004), e > 0 ? 0 : PI); S(lo, 2.56, 0.85, 0, 0.49, e * (D + 0.004), e > 0 ? 0 : PI); S(fs, 1.28, 0.26, e * (W + 0.004), 2.105, 0, e * PI / 2); }
    for (const x of [-0.87, 0.87]) for (const z of [-D + 0.02, D - 0.02]) G(0.82, 0.96, 0.012, x, 0.97, z); for (const e of [-1, 1]) G(0.012, 0.96, 1.4, e * (W - 0.02), 0.97, 0); // まん中は開いた引き戸
    for (let i = 0; i < 5; i++) { const n = 3 + (i * 2) % 4, x = -1.08 + i * 0.235, z = D - 0.24; for (let k = 0; k < n; k++) B(0.2, 0.046, 0.27, x, 0.97 + k * 0.052, z, k % 2 ? '#d9c79c' : '#cdb98a'); Q(wraps(), wrp(i), 0.195, 0.265, x, 0.973 + n * 0.052, z, 0, PI / 2); Q(wraps(), wrp(i), 0.17, 0.09, x, 1.02 + 0.02 * n, z + 0.138); }
    for (const [i, x] of [[1, -0.95], [3, -0.7], [4, 0.9], [2, 1.12]]) { const n = 4; B(0.21, 0.052 * n, 0.28, x, 0.97, -D + 0.26, '#cfbb8e'); Q(wraps(), wrp(i), 0.2, 0.27, x, 0.972 + 0.052 * n, -D + 0.26, 0, PI / 2); }
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { B(0.085, 0.09, 0.085, 0.62 + i * 0.13, 0.97, D - 0.2 - k * 0.13, '#cfe0b4'); B(0.05, 0.03, 0.05, 0.62 + i * 0.13, 1.06, D - 0.2 - k * 0.13, '#5a8a4a'); } // お茶の入れもの
    { const c = new T.Mesh(K.cyl(0.13, 0.15, 0.24, 16), mat('#b9bdbb')); c.position.set(X + d * 0.72, 1.09, Z); P.add(c); const k = new T.Mesh(K.cyl(0.04, 0.12, 0.05, 16), mat('#a9adab')); k.position.set(X + d * 0.72, 1.235, Z); P.add(k); } // やかん
    // 前に、折りたたみの台と丸いす
    for (const e of [-1, 1]) for (const q of [-1, 1]) { const b = B(0.018, 0.8, 0.018, -1.78 + e * 0.27, 0, 0.3, '#9da09c'); b.rotation.x = q * 0.3 * d; } B(0.62, 0.1, 0.4, -1.78, 0.78, 0.3, '#c9c4b0'); B(0.56, 0.012, 0.34, -1.78, 0.872, 0.3, '#8a8674'); for (let i = 0; i < 2; i++) { B(0.2, 0.05, 0.27, -1.92 + i * 0.27, 0.88, 0.3, '#d9c79c'); Q(wraps(), wrp(i * 3), 0.195, 0.265, -1.92 + i * 0.27, 0.934, 0.3, 0, PI / 2); }
    { const wd = mat('#6b4a30'), s = new T.Mesh(K.cyl(0.16, 0.16, 0.035, 18), wd); s.position.set(X + d * 1.62, 0.5, Z + d * (0.35)); P.add(s); for (const e of [-1, 1]) for (const q of [-1, 1]) B(0.03, 0.49, 0.03, 1.62 + e * 0.09, 0, 0.35 + q * 0.09, wd); }
    L(1.2, 0, 1.92, 0.15, 1.2);
    glaze(); K.crew.push(person(P, X + d * 0.1, Z - d * 0.12, d > 0 ? 0 : PI, { role: 'seller' }));
  };

  // 自動販売機のうしろと横（前は絵の板）
  const vending = (P, x, z, d) => { const { B, S } = kit(P, x, z, d), c = '#a8302a', w = '#ddd8c8'; B(1.0, 1.74, 0.66, 0, 0.06, 0, w); B(0.94, 0.06, 0.6, 0, 0, 0, '#33312e'); B(1.02, 0.34, 0.68, 0, 1.46, 0, c); B(1.03, 0.03, 0.69, 0, 1.8, 0, '#8b8a82'); for (let k = 0; k < 9; k++) B(0.62, 0.014, 0.012, 0, 0.2 + k * 0.035, -0.335, '#77736a'); for (let k = 0; k < 6; k++) B(0.62, 0.014, 0.012, 0, 1.12 + k * 0.035, -0.335, '#77736a'); B(0.02, 1.36, 0.01, 0.46, 0.08, -0.335, '#8b8a82'); B(0.03, 0.12, 0.02, 0.4, 0.8, -0.34, '#55524a');
    const t = once('vendSide', () => signTex([{ text: '冷たい', size: 58 }, { text: 'のみもの', size: 58 }], { bg: '#a8302a', fg: '#f6efdc', w: 512, h: 260 })); for (const e of [-1, 1]) S(t, 0.62, 0.315, e * 0.512, 1.63, 0, e * PI / 2); };
  return { kiosk, bento, vending };
};
