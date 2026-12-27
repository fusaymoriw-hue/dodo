// v15.78f200 電話ボックス。NTT の資料館とデータブックの文（1969年に全国へ広がった組立式＝四方がガラス・クリーム色の体・赤い屋根。1972年からの黄色い100円公衆電話）を手本にした。
//   寸法、桟の数、電話帳の台、夜の明かりは一般の知識で作ったもの。z− がわが戸
window.__SW_DENWA = (K) => {
  const { T, cache, canvasTex, mat, sign, signTex, cyl, glassMats } = K, FG = '"Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif', box = K.box;
  // 夜に中の明かりで見える材質（昼はふつうの色）
  const lit = (key, col, night, o) => { const k = `dw|${key}`; const m = cache[k] || (cache[k] = new T.MeshStandardMaterial({ color: col, roughness: 0.6, emissive: new T.Color('#000000'), ...(o || {}) })); m.userData.yoru = night; if (glassMats && !glassMats.includes(m)) glassMats.push(m); return m; };
  const paneTex = () => cache['dw|pane'] || (cache['dw|pane'] = canvasTex(256, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(196,216,222,.16)'; g.fillRect(0, 0, w, h);
    for (const [x, d, a] of [[30, 58, 0.30], [104, 18, 0.24], [168, 34, 0.13]]) { g.fillStyle = `rgba(236,246,250,${a * 0.55})`; g.beginPath(); g.moveTo(x + 74, 0); g.lineTo(x + 74 + d, 0); g.lineTo(x + d - 60, h); g.lineTo(x - 60, h); g.fill(); }
    const l = g.createLinearGradient(0, h * 0.8, 0, h); l.addColorStop(0, 'rgba(150,140,120,0)'); l.addColorStop(1, 'rgba(150,140,120,.34)'); g.fillStyle = l; g.fillRect(0, h * 0.8, w, h * 0.2); })); // 下はすな汚れ
  const faceTex = () => cache['dw|face'] || (cache['dw|face'] = canvasTex(256, 288, (g, w, h) => { g.fillStyle = '#e0ab16'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,240,170,.35)'; g.fillRect(0, 0, w, 10); g.fillStyle = '#23262a'; g.fillRect(150, 22, 84, 36); g.fillStyle = '#d9d4c6'; g.font = `bold 20px ${FG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('10  100', 192, 40); g.fillStyle = '#c9c6ba'; g.beginPath(); g.arc(104, 166, 82, 0, 7); g.fill(); g.fillStyle = '#efece0'; g.beginPath(); g.arc(104, 166, 74, 0, 7); g.fill(); g.fillStyle = '#4a4438'; for (let i = 0; i < 10; i++) { const a = -0.9 - i * 0.5; g.beginPath(); g.arc(104 + Math.cos(a) * 52, 166 + Math.sin(a) * 52, 11, 0, 7); g.fill(); } g.fillStyle = '#e0ab16'; g.beginPath(); g.arc(104, 166, 26, 0, 7); g.fill(); g.fillStyle = '#8f8a7c'; g.fillRect(204, 226, 38, 40); g.fillStyle = '#24211c'; g.fillRect(210, 234, 26, 24); }));
  const booth = (P, bx, bz, o) => {
    const s = 0.45, H = 2.12, fM = lit('waku', '#ddd8c6', '#6e6b5c'), rM = lit('yane', '#b92a20', '#4c120d'), y0 = o.y || 0, add = (m, x, y, z) => { m.position.set(x, y0 + y, z); P.add(m); return m; }, B = (w, h, d, x, y, z, m) => box(P, w, h, d, bx + x, y0 + y, bz + z, m);
    B(0.98, 0.07, 0.98, 0, 0, 0, mat('#a5a196')); B(0.9, 0.02, 0.9, 0, 0.07, 0, lit('yuka', '#8f8c82', '#8f8c7c'));
    for (const a of [-s, s]) for (const b of [-s, s]) B(0.055, H - 0.07, 0.055, a, 0.07, b, fM);
    for (const y of [0.07, 0.52, H - 0.09]) for (const k of [-s, s]) { B(0.85, y === 0.52 ? 0.035 : 0.06, 0.035, 0, y, k, fM); B(0.035, y === 0.52 ? 0.035 : 0.06, 0.85, k, y, 0, fM); }
    B(0.03, H - 0.2, 0.03, 0, 0.1, -s, fM); B(0.025, 0.26, 0.05, -0.035, 0.98, -s - 0.035, fM); // 折れ戸のまん中と取っ手
    // ガラス4枚（うしろの2枚→手前の順にならなくても見えるよう depthWrite なし）
    const gM = cache['dw|glass'] || (cache['dw|glass'] = new T.MeshStandardMaterial({ map: paneTex(), transparent: true, depthWrite: false, roughness: 0.08, metalness: 0.1, side: T.DoubleSide }));
    const pg = cache['dw|pg'] || (cache['dw|pg'] = new T.PlaneGeometry(0.85, H - 0.2)); for (const [x, z, r] of [[0, -s, 0], [0, s, 0], [-s, 0, Math.PI / 2], [s, 0, Math.PI / 2]]) { const p = add(new T.Mesh(pg, gM), bx + x, H / 2, bz + z); p.rotation.y = r; p.userData.keep = true; }
    // 屋根：赤い箱、四方に「公衆電話」、天井の明かり
    B(1.02, 0.2, 1.02, 0, H - 0.03, 0, rM); B(0.9, 0.05, 0.9, 0, H + 0.17, 0, rM); B(0.62, 0.02, 0.62, 0, H - 0.055, 0, lit('akari', '#e9ebe2', '#f6ffe6'));
    const sg = cache['dw|sign'] || (cache['dw|sign'] = signTex(['公 衆 電 話'], { bg: '#f4f1e6', fg: '#1c2024', w: 384, h: 72 })); for (const [x, z, r] of [[0, -0.52, Math.PI], [0, 0.52, 0], [-0.52, 0, -Math.PI / 2], [0.52, 0, Math.PI / 2]]) sign(P, sg, 0.72, 0.135, bx + x, y0 + H + 0.07, bz + z, r, true);
    // 台、電話帳、黄色い電話機、受話器とコード
    const dM = lit('dai', '#b9b4a2', '#8f8b76'), yM = lit('ki', '#dba514', '#a87a0c'), bM = lit('kuro', '#26282b', '#141414'); B(0.8, 0.035, 0.3, 0, 0.86, 0.28, dM); B(0.8, 0.03, 0.26, 0, 0.6, 0.3, dM); B(0.03, 0.3, 0.28, -0.39, 0.6, 0.29, dM); B(0.03, 0.3, 0.28, 0.39, 0.6, 0.29, dM);
    [['#d8c24a', '#75681f'], ['#5b83a8', '#2c4258'], ['#d8d2bd', '#77735f']].forEach(([c, n], i) => B(0.23, 0.055, 0.2, -0.24 + i * 0.24, 0.63, 0.28, lit(`cho${i}`, c, n)));
    B(0.3, 0.34, 0.2, 0.1, 0.895, 0.31, yM); const fT = cache['dw|faceM'] || (cache['dw|faceM'] = new T.MeshStandardMaterial({ map: faceTex(), emissiveMap: faceTex(), roughness: 0.5, emissive: new T.Color('#000000') })); fT.userData.yoru = '#b4b4a8'; if (glassMats && !glassMats.includes(fT)) glassMats.push(fT);
    const f = add(new T.Mesh(cache['dw|fg'] || (cache['dw|fg'] = new T.PlaneGeometry(0.3, 0.34)), fT), bx + 0.1, 1.065, bz + 0.207); f.rotation.y = Math.PI;
    B(0.055, 0.24, 0.05, 0.29, 0.95, 0.25, bM); for (const y of [0.93, 1.15]) B(0.065, 0.06, 0.085, 0.29, y, 0.235, bM); B(0.015, 0.2, 0.015, 0.29, 0.76, 0.25, bM);
    if (o.snow) { const m = mat('#e9edf1'); B(1.02, 0.07, 1.02, 0, H + 0.17, 0, m); B(0.88, 0.05, 0.86, 0, H + 0.24, 0, m); }
    [[0.62, '#e9e4d2'], [0.62, '#26313c'], [0.62, '#5a5648']].forEach(([y, c], i) => B(0.2, 0.02, 0.005, -0.24 + i * 0.24, 0.648, 0.178, mat(c))); // 電話帳の背の字の帯
    { // 足もとにもれる明かり（夜だけ。昼は何も足さない）
      const gT = cache['dw|gT'] || (cache['dw|gT'] = canvasTex(128, 128, (g, w, h) => { const l = g.createRadialGradient(64, 64, 18, 64, 64, 64); l.addColorStop(0, '#ffffff'); l.addColorStop(0.45, '#8c8c8c'); l.addColorStop(1, '#000000'); g.fillStyle = l; g.fillRect(0, 0, w, h); }));
      const m = cache['dw|gM'] || (cache['dw|gM'] = new T.MeshStandardMaterial({ color: '#000000', roughness: 1, metalness: 0, emissive: new T.Color('#000000'), emissiveMap: gT, alphaMap: gT, transparent: true, blending: 2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.userData.yoru = '#8a8a78'; if (glassMats && !glassMats.includes(m)) glassMats.push(m);
      const p = add(new T.Mesh(cache['dw|gG'] || (cache['dw|gG'] = new T.PlaneGeometry(3, 3)), m), bx, 0.03, bz); p.rotation.x = -Math.PI / 2; p.userData.keep = true; }
  };
  return { booth };
};
