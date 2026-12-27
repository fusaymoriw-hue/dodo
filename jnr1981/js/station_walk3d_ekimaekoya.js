// v15.78f232 小さな駅の駅前。1983年の道場駅の写真を手本に、入口のわきの板ばりの小屋（前があいた物置、はしは板の小部屋に貼り紙、足もとはコンクリート、
//   赤い板屋根に細いさん）、2段の丸い石積みの植えこみ、紙を何枚もつないだような大きな立て札、緑のわくの金網、駅舎の前のコンクリートの段を作る
//   （道場駅は写真のならびに合わせ、ほかの駅のどこに置くかは作ったもの）
window.__SW_EKIMAEKOYA = (K, E) => {
  const { T, cache, canvasTex, box, mat, cyl } = K, { tate, plas, ishi, buf, face, put } = E;
  const FM = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
  const C = (k, f) => cache['koya|' + k] || (cache['koya|' + k] = f());
  const snowM = () => mat('#e9edf1');
  const kami = (scene, k, tx, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), C('kami' + k, () => new T.MeshStandardMaterial({ map: tx, roughness: 0.9 }))); m.position.set(x, y, z - 0.004); m.rotation.y = Math.PI; m.receiveShadow = true; m.userData.keep = true; scene.add(m); }; // 光らない紙（夜は暗くなる）
  // ---- 前があいた板の小屋。中心 x,z、前は -z、flip で小部屋の側をかえる
  const koya = (scene, x, z, o) => {
    const w = 3.7, d = 1.7, zf = z - d / 2, zb = z + d / 2, sg = o.flip ? -1 : 1, W = tate('#5f5144'), P = tate('#4b3f35'), cn = plas('#a39c8d'), hB = 2.02, hF = 2.22;
    box(scene, w, 0.1, d, x, 0, z, cn); // 土間
    const rw = 1.15, rx = x + sg * (w / 2 - rw / 2); // 小部屋
    box(scene, rw, 0.5, d, rx, 0.1, z, cn); box(scene, rw - 0.04, hB - 0.55, d - 0.04, rx, 0.6, z, W);
    const ox = x - sg * (rw / 2), ow = w - rw; // あいた所：奥の板、わきの板、低いコンクリートの囲い
    box(scene, ow, hB - 0.05, 0.07, ox, 0.1, zb - 0.05, W); box(scene, 0.07, hB - 0.05, d - 0.1, x - sg * (w / 2 - 0.035), 0.1, z, W);
    box(scene, 0.95, 0.72, 0.62, ox - sg * 0.35, 0.1, zf + 0.42, cn); box(scene, 0.75, 0.02, 0.42, ox - sg * 0.35, 0.82, zf + 0.42, mat('#2b2722')); // 灰や石炭がらを入れる箱
    box(scene, 0.11, hF - 0.1, 0.11, x - sg * (w / 2 - 0.06), 0.1, zf + 0.06, P); box(scene, w, 0.13, 0.11, x, hF - 0.13, zf + 0.06, P); box(scene, w, 0.13, 0.11, x, hB - 0.05, zb - 0.06, P);
    // 中の道具：竹ぼうき、一輪車の箱、バケツ
    for (const [dx, a] of [[0.3, 0.1], [0.52, -0.07]]) { const s = new T.Mesh(cyl(0.014, 0.014, 1.35, 6), mat('#a88f5e')); s.position.set(ox + sg * dx, 0.98, zb - 0.2); s.rotation.set(0.1, 0, a); scene.add(s); const h = new T.Mesh(cyl(0.03, 0.13, 0.5, 8), mat('#6e5a3a')); h.position.set(ox + sg * dx + a * 0.7, 0.36, zb - 0.27); scene.add(h); }
    { const b = new T.Mesh(cyl(0.15, 0.11, 0.27, 12), mat('#8f979a')); b.position.set(ox + sg * 0.75, 0.24, zf + 0.6); scene.add(b); }
    // 屋根：前へ長い切妻。棟はよこ
    const zr = z + 0.12, yr = hF + 0.46, ov = 0.42, L = w + 0.7, R = buf(), S = buf(), U = buf();
    const ed = [[zf - ov, hF - 0.03], [zb + 0.3, hB - 0.02]];
    ed.forEach(([ze, ye], i) => { const dz = ze - zr, dy = ye - yr, l = Math.hypot(dz, dy), n = [0, Math.abs(dz) / l, (i ? 1 : -1) * Math.abs(dy) / l]; const t = 0.06;
      face(R, [[x - L / 2, yr + t, zr], [x + L / 2, yr + t, zr], [x + L / 2, ye + t, ze], [x - L / 2, ye + t, ze]], n, [[0, 0], [L, 0], [L, l], [0, l]]);
      face(U, [[x - L / 2, yr, zr], [x + L / 2, yr, zr], [x + L / 2, ye, ze], [x - L / 2, ye, ze]], n.map((v) => -v), [[0, 0], [L, 0], [L, l], [0, l]]);
      face(S, [[x - L / 2, ye, ze], [x + L / 2, ye, ze], [x + L / 2, ye + t, ze], [x - L / 2, ye + t, ze]], [0, 0, i ? 1 : -1], [[0, 0], [L, 0], [L, t], [0, t]]);
      if (!o.snow) for (let k = 0; k <= 10; k++) { const m = new T.Mesh(K.boxGeo(0.045, 0.035, l), o.saM); m.position.set(x - L / 2 + 0.03 + (L - 0.06) * k / 10, (yr + ye) / 2 + t + 0.012, (zr + ze) / 2); m.rotation.x = Math.atan2(-dy, dz); scene.add(m); } });
    for (const s of [-1, 1]) { const xe = x + s * L / 2, xw = x + s * (w / 2 - 0.02); face(S, [[xe, yr, zr], [xe, yr + 0.06, zr], [xe, ed[0][1] + 0.06, ed[0][0]], [xe, ed[0][1], ed[0][0]]], [s, 0, 0], [[0, 0], [0, 0.06], [1, 0.06], [1, 0]]); face(S, [[xe, yr, zr], [xe, yr + 0.06, zr], [xe, ed[1][1] + 0.06, ed[1][0]], [xe, ed[1][1], ed[1][0]]], [s, 0, 0], [[0, 0], [0, 0.06], [1, 0.06], [1, 0]]);
      face(S, [[xw, hB - 0.05, zf], [xw, hB - 0.05, zb], [xw, yr - 0.02, zr + 0.01], [xw, yr - 0.02, zr - 0.01]], [s, 0, 0], [[0, 0], [d, 0], [d / 2, 0.6], [d / 2, 0.6]]); }
    put(scene, R, o.snow ? snowM() : o.roofM); put(scene, U, P); put(scene, S, P); if (o.snow) box(scene, L - 0.1, 0.1, 0.5, x, yr + 0.02, zr, snowM());
    // 貼り紙（絵だけのポスター。実在の広告はのせない）
    const pt = C('poster' + o.v % 3, () => canvasTex(256, 360, (g, WW, HH) => { const [bg, a, b, t] = [['#dfe8ee', '#4d86b5', '#e9d9b0', '海へ'], ['#f0e6cf', '#c0632d', '#6f8a4c', '秋の旅'], ['#e6ebe2', '#3f7a58', '#cfd9e2', '山の駅']][o.v % 3]; g.fillStyle = bg; g.fillRect(0, 0, WW, HH); g.fillStyle = a; g.beginPath(); g.moveTo(16, 250); g.lineTo(90, 130); g.lineTo(140, 190); g.lineTo(190, 110); g.lineTo(240, 250); g.fill(); g.fillStyle = b; g.fillRect(16, 236, 224, 60); g.fillStyle = '#22303c'; g.font = `900 52px ${FM}`; g.textAlign = 'center'; g.fillText(t, WW / 2, 78); g.font = `700 22px ${FM}`; g.fillText('国鉄', WW / 2, 335); }));
    kami(scene, 'p' + o.v % 3, pt, 0.5, 0.7, rx, 1.45, zf + 0.012);
  };
  // ---- 赤さびたドラムかんと、足もとの石
  const drum = (scene, x, z, snow) => { const c = new T.Mesh(cyl(0.29, 0.29, 0.86, 16), C('sabi', () => { const t = canvasTex(256, 128, (g, W, H) => { g.fillStyle = '#7c4030'; g.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { const a = Math.sin(i * 12.9) * 43758.5, b = Math.sin(i * 78.2) * 12543.1, u = a - Math.floor(a), v = b - Math.floor(b); g.fillStyle = i % 3 ? '#5a2f22' : '#a0644a'; g.globalAlpha = 0.25; g.fillRect(u * W, v * H, 3 + v * 10, 4 + u * 22); } g.globalAlpha = 1; for (const y of [0.34, 0.66]) { g.fillStyle = '#4d2a20'; g.fillRect(0, y * H, W, 4); g.fillStyle = '#a2705a'; g.fillRect(0, y * H - 3, W, 2); } }); return new T.MeshStandardMaterial({ map: t, roughness: 0.85 }); })); c.position.set(x, 0.43, z); c.castShadow = true; scene.add(c); if (snow) { const s = new T.Mesh(cyl(0.27, 0.3, 0.1, 14), snowM()); s.position.set(x, 0.9, z); scene.add(s); } };
  // ---- 2段の丸い石積みの植えこみ
  const maru = (scene, x, z, r, o) => { const B = buf(), D = buf(), N = 28, ring = (r1, r0, y0, y1) => { for (let i = 0; i < N; i++) { const a = i / N * 6.28318, b = (i + 1) / N * 6.28318, p = (q, t, y) => [x + Math.cos(t) * q, y, z + Math.sin(t) * q], m = (a + b) / 2, ua = a * r1, ub = b * r1; face(B, [p(r1, a, y0), p(r1, b, y0), p(r1, b, y1), p(r1, a, y1)], [Math.cos(m), 0, Math.sin(m)], [[ua, y0], [ub, y0], [ub, y1], [ua, y1]]); face(o.snow ? D : B, [p(r1, a, y1), p(r1, b, y1), p(r0, b, y1), p(r0, a, y1)], [0, 1, 0], [[ua, 0], [ub, 0], [ub, r1 - r0], [ua, r1 - r0]]); } };
    ring(r, r - 0.42, 0, 0.3); ring(r - 0.38, r - 0.72, 0.28, 0.62);
    put(scene, B, ishi()); const e = new T.Mesh(cyl(r - 0.7, r - 0.7, 0.1, 24), o.snow ? snowM() : mat('#6a5b45', 'platsoil')); e.position.set(x, 0.53, z); e.receiveShadow = true; scene.add(e); if (o.snow) put(scene, D, snowM());
    if (o.snow) for (const [dx, dz, q, y] of [[0, 0, 1, 0.3], [0.32, 0.1, 0.62, 0.4], [-0.3, -0.16, 0.56, 0.37]]) { const R = r - 0.74, c = new T.Mesh(C('yukiC', () => new T.SphereGeometry(1, 24, 8, 0, 6.2832, 0, 1.5708)), snowM()); c.scale.set(R * q, y, R * q); c.position.set(x + dx * R, 0.57, z + dz * R); c.receiveShadow = true; scene.add(c); } // 植えこみをおおう、ひとつながりの雪
    if (!o.snow) { const n = r > 1.9 ? 6 : 5, rr = r - 1.12; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + 0.4; o.bush(x + Math.cos(a) * rr, z + Math.sin(a) * rr, 0.54); } }
  };
  // ---- 大きな立て札。墨の字をたてに書いた紙
  const TXT = [['お 願 い', '駅前の植木や花を', '大切にしましょう', '自転車は決められた', '場所においてください'], ['お 願 い', '線路の中に入ることは', '大変危険です', '小さなお子さまから', '目をはなさないよう', 'お願いいたします'], ['お知らせ', '踏切では一度とまって', '左右をたしかめて', 'おわたりください', '事故をなくすため', 'ご協力をお願いします']];
  const fuda = (scene, x, z, v, nm) => { const t = C('fuda' + v % 3 + nm, () => canvasTex(320, 700, (g, W, H) => { g.fillStyle = '#ece9df'; g.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(120,105,80,0.05)' : 'rgba(255,255,255,0.12)'; g.fillRect((i * 53) % W, (i * 97) % H, 30, 60); } g.strokeStyle = 'rgba(90,80,60,0.35)'; for (const y of [236, 470]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const L = TXT[v % 3], col = (s, cx, y0, px, st) => { g.font = `900 ${px}px ${FM}`; [...s].forEach((c, i) => g.fillText(c, cx, y0 + i * st)); }; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#b3261e'; col(L[0].replace(/ /g, ''), 280, 74, 62, 78); g.fillStyle = '#1b1a18'; const n = L.length - 1; for (let i = 0; i < n; i++) col(L[i + 1], 222 - i * 42, 52, 36, 42); if (n < 5) col(nm + '駅長', 32, 380, 34, 42); }));
    const wd = tate('#6b5b4b'); box(scene, 0.78, 1.86, 0.035, x, 0.12, z + 0.02, wd); kami(scene, 'f' + v % 3 + nm, t, 0.76, 1.84, x, 1.05, z); for (const s of [-1, 1]) { box(scene, 0.05, 1.0, 0.05, x + s * 0.33, 0, z + 0.07, wd); const m = new T.Mesh(K.boxGeo(0.045, 1.2, 0.045), wd); m.position.set(x + s * 0.33, 0.55, z + 0.33); m.rotation.x = -0.42; scene.add(m); } };
  // ---- 緑のわくの金網（x0〜x1 を z に）
  const kanaami = (scene, x0, x1, z, snow) => { const g = mat('#5f8f7a'), h = 1.45, n = Math.max(1, Math.round(Math.abs(x1 - x0) / 1.8)), net = C('ami', () => { const t = canvasTex(128, 128, (c, W) => { c.clearRect(0, 0, W, W); c.strokeStyle = '#86a898'; c.lineWidth = 5; for (let k = -1; k < 3; k++) { c.beginPath(); c.moveTo(k * 64, 0); c.lineTo(k * 64 + 128, 128); c.moveTo(k * 64 + 64, 0); c.lineTo(k * 64 - 64, 128); c.stroke(); } }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 5); t.anisotropy = 8; return new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.7, side: T.DoubleSide, depthWrite: false }); });
    for (let i = 0; i <= n; i++) box(scene, 0.05, h + 0.06, 0.05, x0 + (x1 - x0) * i / n, 0, z, g); const cx = (x0 + x1) / 2, w = Math.abs(x1 - x0); for (const y of [0.1, h]) box(scene, w, 0.04, 0.04, cx, y, z, g); box(scene, w, 0.09, 0.14, cx, 0, z, plas('#a39c8d')); const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array([x0, 0.12, z, x1, 0.12, z, x1, h, z, x0, h, z]), 3)); q.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1]), 3)); q.setAttribute('uv', new T.BufferAttribute(new Float32Array([x0, 0, x1, 0, x1, h, x0, h]), 2)); q.setIndex([0, 1, 2, 0, 2, 3]); scene.add(new T.Mesh(q, net)); if (snow) box(scene, w, 0.05, 0.08, cx, h + 0.04, z, snowM()); };
  // ---- 駅舎の前のコンクリートのたたきと、ふち石
  const tataki = (scene, x0, x1, z0, z1, snow) => { const w = x1 - x0, cx = (x0 + x1) / 2; box(scene, w, 0.03, z1 - z0, cx, 0, (z0 + z1) / 2, snow ? mat('#cfd5dd') : plas('#a8a294')); if (!snow) { const k = plas('#b9b3a5'), n = Math.round(w / 0.9); for (let i = 0; i < n; i++) box(scene, w / n - 0.012, 0.055, 0.15, x0 + (i + 0.5) * w / n, 0, z0 - 0.07, k); } };
  return { koya, drum, maru, fuda, kanaami, tataki };
};
