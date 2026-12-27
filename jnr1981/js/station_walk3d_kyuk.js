// v15.78f201 ディーゼル機関車（DD51・DE10）と旧型客車の外がわ
// 手本：1983年の小倉・肥前山口の DD51 864、1983年の肥前山口の オハフ33 と青い客車、1986年の和田岬線の DE10（形・色・ならびだけ。写真そのものは使わない）
window.__SW_KYUK = (K) => {
  const { T, Q, canvasTex, FONT, mat, matCache, box, boxGeo, cyl, G, lamp, bogie, prismGeo, planeGeo, outBox, hashName, Yf } = K;
  const RED = '#d24e30', GRAY = '#8f9698', WHITE = '#eeebe0', DARK = '#1b1c1d';
  const std = (o) => (Q() ? new T.MeshStandardMaterial(Object.assign({ roughness: 0.5, metalness: 0.15 }, o)) : new T.MeshLambertMaterial(Object.assign({}, o, { roughness: undefined, metalness: undefined })));
  // 2点を結ぶ丸棒
  const UP = new T.Vector3(0, 1, 0);
  const tube = (g, a, b, r, m) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); const o = new T.Mesh(G(`tb|${r}|${L.toFixed(3)}`, () => new T.CylinderGeometry(r, r, L, 7)), m); o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.quaternion.setFromUnitVectors(UP, d.normalize()); g.add(o); };
  const pipe = (g, ps, r, m) => { for (let i = 0; i < ps.length - 1; i++) tube(g, ps[i], ps[i + 1], r, m); };
  const grime = (c, w, h, k) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(30,22,16,0)'); gr.addColorStop(0.65, `rgba(40,28,18,${k * 0.25})`); gr.addColorStop(1, `rgba(40,28,18,${k})`); c.fillStyle = gr; c.fillRect(0, 0, w, h); };
  const louver = (c, x, y, w, h, n) => { for (let i = 0; i < n; i++) { const yy = y + (h * i) / n; c.fillStyle = 'rgba(20,8,4,.62)'; c.fillRect(x, yy, w, Math.max(1.5, h / n * 0.45)); c.fillStyle = 'rgba(255,210,180,.22)'; c.fillRect(x, yy + h / n * 0.5, w, 1); } };
  const H0 = 0.2, H1 = 2.13, HW = 1.16; // ボンネットの下・上・幅の半分
  const HOOD = [[-HW, H0], [HW, H0], [HW, 1.86], [1.1, 2.0], [0.94, 2.09], [0.6, 2.12], [0, H1], [-0.6, 2.12], [-0.94, 2.09], [-1.1, 2.0], [-HW, 1.86]];
  const CW = 1.42, C1 = 2.98;
  const CAB = [[-CW, H0], [CW, H0], [CW, 2.5], [1.36, 2.66], [1.2, 2.79], [0.8, 2.91], [0, C1], [-0.8, 2.91], [-1.2, 2.79], [-1.36, 2.66], [-CW, 2.5]];
  const BAND = [1.52, 1.84]; // 白い帯の高さ
  const doorLine = (c, x, y, w, h) => { c.strokeStyle = 'rgba(30,8,4,.55)'; c.lineWidth = 2; c.strokeRect(x, y, w, h); c.fillStyle = 'rgba(255,200,170,.16)'; c.fillRect(x + 2, y + 2, 1.5, h - 4); };
  // 前の面（番号・白い帯・点検のとびら・よろい窓）
  const frontOf = (num) => canvasTex(512, 424, (c, w, h) => {
    const Y = (y) => h * (H1 - y) / (H1 - H0), X = (z) => w * (z + HW) / (2 * HW);
    c.fillStyle = RED; c.fillRect(0, 0, w, h); c.fillStyle = GRAY; c.fillRect(0, 0, w, Y(BAND[1])); c.fillStyle = WHITE; c.fillRect(0, Y(BAND[1]), w, Y(BAND[0]) - Y(BAND[1]));
    c.fillStyle = RED; c.fillRect(X(-0.52), Y(1.92), X(0.52) - X(-0.52), Y(BAND[0]) - Y(1.92)); // 番号のところは朱色
    for (const z of [-0.46, 0]) doorLine(c, X(z), Y(1.46), X(0.46) - X(0), Y(0.28) - Y(1.46));
    for (const z of [-0.34, 0.2]) louver(c, X(z), Y(0.72), 30, Y(0.4) - Y(0.72), 8);
    c.fillStyle = 'rgba(40,20,14,.55)'; for (const [z, y] of [[-0.04, 1.3], [0.04, 1.3], [-0.04, 0.5], [0.04, 0.5]]) c.fillRect(X(z) - 3, Y(y), 6, 10);
    num = num.replace(/^(D.)/, '$1 '); c.font = `700 ${Y(1.6) - Y(1.86)}px ${FONT}`; if ('letterSpacing' in c) c.letterSpacing = '3px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(40,10,6,.6)'; c.fillText(num, w / 2 + 2, Y(1.72) + 3, X(0.48) - X(-0.48)); c.fillStyle = '#e4e3dc'; c.fillText(num, w / 2, Y(1.72), X(0.48) - X(-0.48));
    c.strokeStyle = 'rgba(20,8,4,.35)'; c.lineWidth = 3; c.strokeRect(1, 1, w - 2, h - 2); grime(c, w, h, 0.25);
  });
  // ボンネットの横（t=1 が前）。rad＝前のあみの長さ、boxes＝とびらの数
  const hoodSide = (L, o) => canvasTex(L > 5 ? 1024 : 512, 288, (c, w, h) => {
    const Y = (y) => h * (H1 - y) / (H1 - H0), X = (m) => w * (1 - m / L); // m＝前からの長さ
    c.fillStyle = RED; c.fillRect(0, 0, w, h); c.fillStyle = GRAY; c.fillRect(0, 0, w, Y(o.thin ? 1.9 : BAND[1]));
    c.fillStyle = WHITE; if (o.thin) c.fillRect(0, Y(1.9), w, Y(1.82) - Y(1.9)); else c.fillRect(0, Y(BAND[1]), w, Y(BAND[0]) - Y(BAND[1]));
    if (o.thin) c.fillRect(X(0.42), Y(BAND[1]), w, Y(BAND[0]) - Y(BAND[1]));
    const m0 = 0.42;
    if (o.rad) { const x0 = X(m0 + o.rad), x1 = X(m0), y0 = Y(o.thin ? 1.78 : 1.48), y1 = Y(0.34); c.fillStyle = '#141414'; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.fillStyle = 'rgba(150,140,125,.3)'; for (let x = x0; x < x1; x += 5) c.fillRect(x, y0, 1.5, y1 - y0); c.fillStyle = 'rgba(0,0,0,.4)'; for (let y = y0; y < y1; y += 6) c.fillRect(x0, y, x1 - x0, 1.5); c.fillStyle = o.thin ? RED : '#2a2422'; for (let k = 0; k <= 3; k++) c.fillRect(x0 + ((x1 - x0) * k) / 3 - 3, y0, 6, y1 - y0); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 3; c.strokeRect(x0, y0, x1 - x0, y1 - y0); }
    const a = m0 + (o.rad ? o.rad + 0.08 : 0), n = o.n, dw = (L - a - 0.08) / n;
    for (let i = 0; i < n; i++) { const x1 = X(a + dw * i), x0 = X(a + dw * (i + 1)), W = x1 - x0; doorLine(c, x0 + 2, Y(1.48), W - 4, Y(0.32) - Y(1.48)); louver(c, x0 + W * 0.2, Y(1.38), W * 0.6, Y(1.02) - Y(1.38), 7); if (i % 2) louver(c, x0 + W * 0.2, Y(0.66), W * 0.6, Y(0.42) - Y(0.66), 5); c.fillStyle = 'rgba(30,12,8,.8)'; c.fillRect(x0 + W * (i % 2 ? 0.1 : 0.82), Y(0.88), W * 0.08, 12); }
    grime(c, w, h, 0.32);
  });
  const pane = (c, x, y, w, h) => { c.fillStyle = '#c3c6c4'; c.fillRect(x - 5, y - 5, w + 10, h + 10); const gr = c.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#73899c'); gr.addColorStop(0.45, '#26313c'); gr.addColorStop(1, '#10161c'); c.fillStyle = gr; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x, y, w, 4); };
  const cabFront = () => canvasTex(384, 368, (c, w, h) => {
    const Y = (y) => h * (C1 - y) / (C1 - H0), X = (z) => w * (z + CW) / (2 * CW);
    c.fillStyle = RED; c.fillRect(0, 0, w, h); c.fillStyle = WHITE; c.fillRect(0, Y(BAND[1]), w, Y(BAND[0]) - Y(BAND[1])); c.fillStyle = GRAY; c.beginPath(); CAB.forEach(([z, y], i) => { if (i > 1) c.lineTo(X(z), Y(y)); }); c.lineTo(X(-CW), Y(2.42)); for (let i = CAB.length - 1; i > 1; i--) c.lineTo(X(CAB[i][0] * 0.97), Y(CAB[i][1] - 0.07)); c.fill();
    for (const [a, b] of [[-1.2, -0.34], [0.34, 1.2]]) pane(c, X(a), Y(2.6), X(b) - X(a), Y(2.16) - Y(2.6));
    c.strokeStyle = '#14161a'; c.lineWidth = 3; for (const z of [-0.78, 0.78]) { c.beginPath(); c.moveTo(X(z), Y(2.64)); c.lineTo(X(z * 0.72), Y(2.26)); c.stroke(); } grime(c, w, h, 0.3);
  });
  const cabSide = (L, num, one) => canvasTex(512, 424, (c, w, h) => {
    const Y = (y) => h * (C1 - y) / (C1 - H0), X = (m) => (w * m) / L;
    c.fillStyle = RED; c.fillRect(0, 0, w, h); c.fillStyle = WHITE; c.fillRect(0, Y(BAND[1]), w, Y(BAND[0]) - Y(BAND[1]));
    pane(c, X(L * 0.3), Y(2.46), X(L * 0.4), Y(1.96) - Y(2.46)); c.fillStyle = '#c3c6c4'; c.fillRect(X(L * 0.5) - 3, Y(2.46), 6, Y(1.96) - Y(2.46));
    for (const m of one ? [L * 0.86] : [L * 0.14, L * 0.86]) { const W = X(0.62), x = X(m) - W / 2; c.fillStyle = 'rgba(60,14,8,.35)'; c.fillRect(x, Y(2.5), W, Y(0.3) - Y(2.5)); doorLine(c, x, Y(2.5), W, Y(0.3) - Y(2.5)); pane(c, x + W * 0.2, Y(2.4), W * 0.6, Y(1.96) - Y(2.4)); c.fillStyle = '#d5d5cf'; c.fillRect(x + W * 0.82, Y(1.35), 5, 16); }
    c.font = `900 34px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#e4e3dc'; c.fillText(num, w / 2, Y(1.22), X(L * 0.42)); c.font = `700 14px ${FONT}`; c.fillText('日本国有鉄道', w / 2, Y(0.62));
    c.fillStyle = 'rgba(30,8,4,.3)'; c.fillRect(0, Y(0.32), w, 3); grime(c, w, h, 0.3);
  });
  const segHood = (s, p, q) => (Math.max(p[1], q[1]) <= 1.861 && s !== 0 ? 4 : s === 0 ? 3 : 2);
  const segCab = (s, p, q) => (s === 0 ? 3 : Math.max(p[1], q[1]) <= 2.501 ? 4 : 2);
  const kit = (sh, num, night, M) => { const k = `dl|${num}`; if (sh[k]) return sh[k];
    const lit = (map) => { const m = std({ map }); if (night) { m.emissive = new T.Color('#ffffff'); m.emissiveMap = map; m.emissiveIntensity = 0.07; } return m; };
    const o = (sh[k] = { lit, top: mat('#7f8688'), gray: mat(GRAY), white: mat(WHITE), dark: mat(DARK), rail: mat('#dedcd2'), front: lit(frontOf(num)), cabF: lit(cabFront()), red: mat(RED), step: mat('#8f3322'), lens: M.hl, refl: night ? new T.MeshBasicMaterial({ color: '#54472f' }) : mat('#cfd3d2') }); return o; };
  // ボンネット1つ：cx＝まん中、L＝長さ、s＝前の向き
  const hood = (g, cx, L, s, KT, sideM) => { const m = new T.Mesh(prismGeo(`dlh|${L}`, HOOD, L, { seg: segHood, sideUV: (pt, t) => [t, (pt[1] - H0) / (H1 - H0)], capUV: (pt, f) => [f ? (pt[0] + HW) / (2 * HW) : (HW - pt[0]) / (2 * HW), (pt[1] - H0) / (H1 - H0)] }), [KT.front, KT.red, KT.top, KT.dark, sideM]); m.rotation.y = (s * Math.PI) / 2; m.position.set(cx, 0, 0); g.add(m); };
  const cab = (g, cx, L, KT, sideM) => { const m = new T.Mesh(prismGeo(`dlc|${L}`, CAB, L, { seg: segCab, sideUV: (pt, t) => [pt[0] < 0 ? t : 1 - t, (pt[1] - H0) / (C1 - H0)], capUV: (pt, f) => [f ? (pt[0] + CW) / (2 * CW) : (CW - pt[0]) / (2 * CW), (pt[1] - H0) / (C1 - H0)] }), [KT.cabF, KT.cabF, KT.top, KT.dark, sideM]); m.rotation.y = Math.PI / 2; m.position.set(cx, 0, 0); g.add(m);
    for (const z of [-0.62, 0.62]) { const v = new T.Mesh(cyl(0.05, 0.05, 0.3, 8), KT.dark); v.rotation.z = Math.PI / 2; v.position.set(cx, C1 + 0.0, z); g.add(v); } };
  // 前の面の灯・手すり・はり・連結器。fx＝ボンネットの前の面、bx＝はりの前の面、s＝向き、ahead＝進む向き
  const nose = (g, fx, bx, s, KT, M, ahead, night) => {
    for (const z of [-0.77, 0.77]) { box(g, 0.05, 0.36, 0.38, fx + s * 0.02, 1.5, z, KT.white); box(g, 0.02, 0.27, 0.29, fx + s * 0.05, 1.545, z, KT.refl); const c = new T.Mesh(cyl(0.108, 0.108, 0.05, 18), night ? KT.refl : M.metal); c.rotation.z = Math.PI / 2; c.position.set(fx + s * 0.06, 1.68, z); g.add(c); const l = new T.Mesh(cyl(0.095, 0.095, 0.04, 18), ahead ? KT.lens : mat('#c9ced0')); l.rotation.z = Math.PI / 2; l.position.set(fx + s * 0.08, 1.68, z); g.add(l); }
    const X = (d) => bx + s * d;
    for (const e of [-1, 1]) {
      pipe(g, [[X(0.03), -0.22, e * 1.4], [X(0.05), 0.12, e * 1.42], [X(-0.02), 1.18, e * 1.1], [X(-0.02), 1.26, e * 1.02], [X(-0.02), 1.26, e * 0.5], [X(-0.02), 1.18, e * 0.43], [X(-0.02), 0.1, e * 0.43]], 0.026, KT.rail);
      pipe(g, [[X(-0.02), 1.26, e * 0.86], [X(-0.02), 0.2, e * 0.86]], 0.022, KT.rail);
      pipe(g, [[X(-0.6), 0.2, e * 1.4], [X(-0.6), 0.45, e * 1.4], [X(-0.72), 0.6, e * 1.4], [X(-0.72), 1.28, e * 1.4], [X(-0.62), 1.34, e * 1.36]], 0.026, KT.rail);
      { const c = new T.Mesh(cyl(0.1, 0.1, 0.1, 16), M.hous); c.rotation.z = Math.PI / 2; c.position.set(X(0.04), 0.0, e * 1.05); g.add(c); const l = new T.Mesh(cyl(0.075, 0.075, 0.04, 16), ahead ? mat('#7a1c16') : M.tail); l.rotation.z = Math.PI / 2; l.position.set(X(0.09), 0.0, e * 1.05); g.add(l); }
      box(g, 0.1, 0.26, 0.2, X(0.04), -0.08, e * 0.7, M.hous); { const c = new T.Mesh(cyl(0.09, 0.09, 0.06, 14), M.metal); c.rotation.z = Math.PI / 2; c.position.set(X(0.11), 0.04, e * 0.7); g.add(c); } // ジャンパせん
      for (const [z, y] of [[0.88, -0.2], [0.42, -0.22]]) { box(g, 0.09, 0.07, 0.07, X(0.05), y, e * z, M.metal); pipe(g, [[X(0.08), y + 0.02, e * z], [X(0.16), y - 0.2, e * z * 0.94], [X(0.14), y - 0.36, e * z * 0.8]], 0.022, KT.dark); } // ブレーキのホース
      box(g, 0.34, 0.05, 0.42, X(-0.3), -0.62, e * 1.2, KT.dark); pipe(g, [[X(-0.3), -0.6, e * 1.38], [X(-0.3), -0.2, e * 1.38]], 0.02, KT.dark); // ふみ段
    }
    box(g, 0.1, 0.62, 2.86, bx - s * 0.05, -0.42, 0, KT.gray); box(g, 0.86, 0.06, 2.78, bx - s * 0.56, 0.165, 0, KT.gray);
    box(g, 0.34, 0.26, 0.24, X(0.17), -0.32, 0, KT.dark); box(g, 0.2, 0.34, 0.34, X(0.38), -0.36, 0, KT.dark); box(g, 0.1, 0.24, 2.3, bx - s * 0.16, -0.66, 0, KT.dark); // 連結器・雪よけ
    for (let k = 0; k < 6; k++) { const a = -0.43 + k * 0.143, b = a + 0.143, y = (z) => 1.12 - 0.12 * (1 - (z / 0.43) ** 2); tube(g, [X(-0.02), y(a), a], [X(-0.02), y(b), b], 0.011, M.metal); } // くさり
  };
  const stack = (g, x, KT, top) => { box(g, 0.42, top - 2.08, 0.46, x, 2.08, 0, KT.gray); const c = new T.Mesh(cyl(0.2, 0.2, 0.1, 16), KT.dark); c.position.set(x, top + 0.02, 0); g.add(c); };
  const dd51 = (g, x, f, tr, night, M, sh) => {
    const num = `DD51 ${500 + (hashName(tr.id || tr.name || '') % 290)}`, KT = kit(sh, num, night, M), LH = 6.95;
    const sM = KT.sd || (KT.sd = KT.lit(hoodSide(LH, { rad: 1.9, n: 6 }))), cM = KT.cs || (KT.cs = KT.lit(cabSide(3.1, num)));
    box(g, 17.7, 0.3, 2.5, x, -0.14, 0, KT.dark); box(g, 17.76, 0.13, 2.92, x, 0.08, 0, KT.gray);
    cab(g, x, 3.1, KT, cM);
    for (const s of [-1, 1]) {
      hood(g, x + s * (1.5 + LH / 2), LH, s, KT, sM); stack(g, x + s * 1.86, KT, 2.92);
      for (const z of [-0.55, 0.55]) box(g, 1.6, 0.05, 0.8, x + s * 7.1, 2.09, z, KT.dark); { const c = new T.Mesh(cyl(0.5, 0.5, 0.08, 20), KT.dark); c.position.set(x + s * 5.4, 2.14, 0); g.add(c); } // 放熱器のふた
      for (const e of [-1, 1]) { box(g, 1.3, 0.62, 0.3, x + s * 2.35, 0.2, e * 1.27, KT.step); tube(g, [x + s * 1.7, 1.46, e * 1.21], [x + s * 5.9, 1.46, e * 1.21], 0.018, KT.rail); pipe(g, [[x + s * 1.62, 0.2, e * 1.4], [x + s * 1.62, 1.5, e * 1.44]], 0.022, KT.rail); }
      nose(g, x + s * (1.5 + LH), x + s * 9.0, s, KT, M, s === f, night);
    }
    if (K.DAI) for (const s of [-1, 1]) K.DAI.fuel(g, x + s * 2.95, 2.3); else for (const e of [-1, 1]) { box(g, 2.5, 0.62, 0.5, x + 2.7, -0.78, e * 0.95, KT.dark); box(g, 2.5, 0.62, 0.5, x - 2.7, -0.78, e * 0.95, KT.dark); }
    for (const bx of [-6.0, 0, 6.0]) bogie(g, x + bx, M, { wb: 2.2, yc: -0.37, wheel: K.wheel() });
  };
  const de10 = (g, x, f, tr, night, M, sh) => {
    const num = `DE10 ${1001 + (hashName(tr.id || tr.name || '') % 190)}`, KT = kit(sh, num, night, M), LA = 6.5, LB = 2.6, LC = 2.7, cx = x - f * 1.95;
    const sA = KT.sd || (KT.sd = KT.lit(hoodSide(LA, { rad: 1.7, n: 5, thin: true }))), sB = KT.sb || (KT.sb = KT.lit(hoodSide(LB, { n: 3, thin: true }))), cM = KT.cs || (KT.cs = KT.lit(cabSide(LC, num, true)));
    box(g, 13.1, 0.3, 2.5, x, -0.14, 0, KT.dark); box(g, 13.16, 0.13, 2.9, x, 0.08, 0, KT.white); box(g, 13.0, 0.02, 2.8, x, 0.2, 0, KT.gray);
    cab(g, cx, LC, KT, cM); hood(g, cx + f * (LC / 2 + LA / 2 - 0.05), LA, f, KT, sA); hood(g, cx - f * (LC / 2 + LB / 2 - 0.05), LB, -f, KT, sB);
    stack(g, cx + f * (LC / 2 + 0.3), KT, 2.92); box(g, 1.5, 0.05, 1.5, cx + f * 6.4, 2.09, 0, KT.dark);
    for (const e of [-1, 1]) { box(g, 1.7, 0.5, 0.26, cx + f * 2.3, 0.2, e * 1.28, KT.step); for (const d of [LC / 2 + 0.1, -LC / 2 - 0.1]) pipe(g, [[cx + d, 0.2, e * 1.4], [cx + d, 1.7, e * 1.42]], 0.022, KT.rail); if (!K.DAI) box(g, 1.8, 0.6, 0.5, x - f * 0.55, -0.78, e * 0.95, KT.dark); }
    if (K.DAI) K.DAI.fuel(g, x - f * 0.55, 1.8);
    nose(g, cx + f * (LC / 2 + LA - 0.05), x + f * 6.7, f, KT, M, true, night); nose(g, cx - f * (LC / 2 + LB - 0.05), x - f * 6.7, -f, KT, M, false, night);
    bogie(g, x + f * 3.6, M, { wb: 2.9, yc: -0.37, wheel: K.wheel(), ax3: true }); bogie(g, x - f * 3.9, M, { wb: 2.2, yc: -0.37, wheel: K.wheel() });
  };
  // ---------- 旧型客車 ----------
  const ROOF_P = [[-1.38, -0.1], [1.38, -0.1], [1.45, 0.2], [1.45, 2.05], [1.43, 2.21], [1.32, 2.4], [1.1, 2.57], [0.75, 2.71], [0.35, 2.78], [0, 2.8], [-0.35, 2.78], [-0.75, 2.71], [-1.1, 2.57], [-1.32, 2.4], [-1.43, 2.21], [-1.45, 2.05], [-1.45, 0.2]];
  const roofZ = (p) => (p[1] > 2.3 ? 1 - 0.034 * Math.pow((p[1] - 2.3) / 0.5, 1.6) : 1); // 屋根のはしは丸く下がる
  const shade = (hex, k) => { const c = new T.Color(hex); if (k > 0) c.lerp(new T.Color('#ffffff'), k); else c.multiplyScalar(1 + k); return `#${c.getHexString()}`; };
  // 側面の絵：まどの上下の帯とびょう、一段の窓、はしの戸口（おくまった戸）、便所の白いガラス、白い小さな字
  const side = (look, sp, night, rnd, vary) => canvasTex(Q() ? 2048 : 512, Q() ? 320 : 96, (c, w, h) => {
    const px = w / 20, Y = (y) => (h * (2.56 - y)) / 3.11, B = night ? shade(look.body, -0.45) : look.body, X = (m) => (m + 10) * px, th = (m) => Math.max(1, m * px);
    c.fillStyle = B; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,.16)'; for (let m = -8; m < 8.4; m += 2.94) c.fillRect(X(m), Y(2.2), 1.5, Y(-0.1) - Y(2.2));
    const wt = Yf(sp.fy), wb = Yf(sp.fy + sp.fh);
    for (const [y0, y1] of [[wt + 0.13, wt + 0.05], [wb - 0.05, wb - 0.15]]) { // 窓の上と下の帯
      c.fillStyle = shade(B, 0.07); c.fillRect(X(-8.1), Y(y0), X(8.1) - X(-8.1), Y(y1) - Y(y0)); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(X(-8.1), Y(y1), X(8.1) - X(-8.1), 2); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(X(-8.1), Y(y0) - 1, X(8.1) - X(-8.1), 1.5);
      if (Q()) { c.fillStyle = 'rgba(0,0,0,.34)'; for (let m = -8.05; m < 8.1; m += 0.11) c.fillRect(X(m), Y((y0 + y1) / 2) - 1, 2, 2); }
    }
    const fr = shade(B, -0.45), glass = (x, y, ww, hh, open) => {
      if (night) { const gr = c.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, '#ffeeb8'); gr.addColorStop(1, '#dcae58'); c.fillStyle = gr; c.fillRect(x, y, ww, hh); }
      else { const gr = c.createLinearGradient(x, y, x, y + hh); gr.addColorStop(0, '#5f7180'); gr.addColorStop(0.5, '#333e47'); gr.addColorStop(1, '#1c2227'); c.fillStyle = gr; c.fillRect(x, y, ww, hh); c.fillStyle = 'rgba(170,188,200,.3)'; c.fillRect(x + ww * 0.14, y + hh * 0.1, ww * 0.72, hh * 0.44); }
      c.fillStyle = night ? 'rgba(40,60,90,.75)' : 'rgba(34,54,92,.8)'; for (const u of [0, 0.86]) c.fillRect(x + ww * u, y + hh * 0.56, ww * 0.14, hh * 0.44); // 向かい合わせの席の背（青）
      if (rnd() > 0.45) { const px0 = x + ww * (rnd() < 0.5 ? 0.24 : 0.74), hr = ww * 0.085; c.fillStyle = night ? 'rgba(50,36,24,.75)' : 'rgba(24,24,26,.75)'; c.beginPath(); c.arc(px0, y + hh * 0.52, hr, 0, 7); c.fill(); c.beginPath(); c.ellipse(px0, y + hh * 0.95, hr * 1.9, hh * 0.32, 0, Math.PI, 0); c.fill(); }
      const bar = open ? 0.42 : 1; c.fillStyle = '#8c7a62'; c.fillRect(x, y + hh * bar - th(0.05), ww, th(0.05)); c.fillRect(x, y, th(0.03), hh * bar); c.fillRect(x + ww - th(0.03), y, th(0.03), hh * bar); // 木のわく（あけた窓は上に上がる）
      c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x, y, ww, th(0.05)); c.fillRect(x, y, th(0.02), hh);
      if (!open && !night) { c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(x, y + hh * 0.7); c.lineTo(x + ww * 0.55, y); c.lineTo(x + ww * 0.8, y); c.lineTo(x, y + hh); c.fill(); }
    };
    const ww = sp.uw * w, y = h * sp.fy, hh = h * sp.fh;
    for (const u of sp.xs) { const x = u * w; c.fillStyle = fr; c.fillRect(x - th(0.05), y - th(0.05), ww + th(0.1), hh + th(0.1)); glass(x, y, ww, hh, rnd() < vary); }
    { const x = X(7.47), W = th(0.42); c.fillStyle = fr; c.fillRect(x - th(0.04), y - th(0.04), W + th(0.08), hh + th(0.08)); c.fillStyle = night ? '#dcbc78' : '#dfe4e2'; c.fillRect(x, y, W, hh); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y, W, th(0.04)); c.fillRect(x, y + hh * 0.42, W, 2); } // 便所の白いガラス
    for (const d of sp.D) { const s = Math.sign(d), W = 0.86, x = X(d - W / 2), y0 = Y(2.06), y1 = Y(-0.12), WW = W * px; // 戸口：入り口のおくに戸がある
      c.fillStyle = '#15110f'; c.fillRect(x, y0, WW, y1 - y0); const xi = x + WW * (s > 0 ? 0.0 : 0.16), wi = WW * 0.84, yi = Y(1.98), yb = Y(0.02);
      c.fillStyle = night ? '#7d6a45' : '#a49d88'; c.fillRect(s > 0 ? x + wi : x, y0 + 4, WW * 0.16, y1 - y0 - 10); // 入り口の横のかべ
      c.fillStyle = shade(B, -0.18); c.fillRect(xi, yi, wi, yb - yi); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(xi, yi, wi, th(0.12)); c.fillStyle = fr; c.fillRect(xi + wi * 0.2, Y(1.72), wi * 0.6, Y(0.98) - Y(1.72)); c.fillStyle = night ? '#ecca7c' : '#4a565f'; c.fillRect(xi + wi * 0.25, Y(1.68), wi * 0.5, Y(1.02) - Y(1.68)); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; c.strokeRect(xi + wi * 0.18, Y(0.82), wi * 0.64, Y(0.16) - Y(0.82)); c.fillStyle = '#c4bfae'; c.fillRect(xi + wi * (s > 0 ? 0.1 : 0.84), Y(0.92), th(0.05), th(0.12));
      c.strokeStyle = shade(B, 0.12); c.lineWidth = th(0.05); c.strokeRect(x - th(0.03), y0 - th(0.03), WW + th(0.06), y1 - y0 + th(0.03)); }
    if (Q()) { c.fillStyle = '#ddd6c4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${th(0.09)}px ${FONT}`; for (const [m, yy, t] of [[7.6, 0.44, '自重 32.6'], [7.6, 0.33, '換算 3.5'], [-7.6, 0.4, '定員 88']]) c.fillText(t, X(m), Y(yy)); }
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.3)'); gr.addColorStop(0.2, 'rgba(0,0,0,0)'); gr.addColorStop(0.7, 'rgba(70,52,36,0)'); gr.addColorStop(1, 'rgba(70,52,36,.5)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    if (Q()) for (let i = 0; i < 46; i++) { const x = rnd() * w, y0 = Y(2.15 - rnd() * 0.3), l = h * (0.1 + rnd() * 0.3); const g2 = c.createLinearGradient(0, y0, 0, y0 + l); g2.addColorStop(0, 'rgba(150,140,125,.12)'); g2.addColorStop(1, 'rgba(150,140,125,0)'); c.fillStyle = g2; c.fillRect(x, y0, 2 + rnd() * 9, l); } // 屋根からのすじ
  });
  // はしの面：ほろのわくと貫通の戸、両がわの窓、びょうの列、はしご（行先の幕はない）
  const endTex = (look, night) => canvasTex(288, 312, (c, w, h) => {
    const B = night ? shade(look.body, -0.45) : look.body, Y = (y) => (h * (2.56 - y)) / 3.11, X = (z) => (w * (z + 1.45)) / 2.9, R = (z0, z1, y1, y0, f) => { c.fillStyle = f; c.fillRect(X(z0), Y(y1), X(z1) - X(z0), Y(y0) - Y(y1)); };
    c.fillStyle = B; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 2.3; y += 0.12) for (const z of [-1.36, 1.35]) c.fillRect(X(z), Y(y), 2, 2);
    for (const s of [-1, 1]) { const a = s * 0.98; R(a - 0.27, a + 0.27, 1.68, 0.86, shade(B, -0.4)); R(a - 0.22, a + 0.22, 1.63, 0.91, night ? '#a98f58' : '#36424c'); R(a - 0.22, a + 0.22, 1.63, 1.52, 'rgba(0,0,0,.4)'); }
    R(-0.6, 0.6, 2.1, -0.4, '#171514'); R(-0.52, 0.52, 2.02, -0.4, '#2c2826'); R(-0.42, 0.42, 1.94, -0.3, shade(B, -0.15)); R(-0.24, 0.24, 1.66, 0.86, '#1c1a18'); R(-0.2, 0.2, 1.62, 0.9, night ? '#c9a65c' : '#46525b'); R(0.28, 0.33, 0.78, 0.62, '#c4bfae');
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; c.strokeRect(X(-0.3), Y(0.62), X(0.3) - X(-0.3), Y(-0.16) - Y(0.62));
    c.fillStyle = '#ddd6c4'; c.font = `700 8px ${FONT}`; c.textAlign = 'center'; c.fillText('検 56-7', X(1.02), Y(0.4)); grime(c, w, h, 0.5);
  });
  const endGeo = () => G('kyuend', () => { const g = new T.PlaneGeometry(2.78, 2.36), P = g.attributes.position, U = g.attributes.uv; g.translate(0, 1.1, 0); for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + 1.45) / 2.9, (P.getY(i) + 0.55) / 3.11); return g; });
  // 屋根の通風器・はしの手すりとふみ段・台車まわりの部品
  const parts = (g, x, look, M, sp, blen, DAI) => {
    const vM = mat('#6f7064'), dk = M.bogie, iron = mat('#4a4844');
    for (let k = 0; k < 8; k++) { const vx = x - 7.0 + k * 2.0; box(g, 0.5, 0.14, 0.42, vx, 2.74, 0, vM); box(g, 0.78, 0.06, 0.62, vx, 2.87, 0, vM); }
    if (DAI) { DAI.steps(g, x, [-8.65, 8.65]); return; } // v15.78f221 床下は station_walk3d_dai.js
    for (const e of [-1, 1]) for (const s of [-1, 1]) { const dx = x + s * 8.65;
      box(g, 0.6, 0.03, 0.2, dx, -0.46, e * 1.3, iron); for (const q of [-0.29, 0.29]) box(g, 0.03, 0.36, 0.05, dx + q, -0.46, e * 1.36, iron); // ふみ段
      const b = x + s * 6.9; pipe(g, [[b - 1.3, -0.5, e * 0.88], [b - 0.9, -0.66, e * 0.88], [b + 0.9, -0.66, e * 0.88], [b + 1.3, -0.5, e * 0.88]], 0.045, iron); // つりあいばり
      for (let k = 0; k < 4; k++) box(g, 1.05 - k * 0.22, 0.045, 0.1, b, -0.42 + k * 0.05, e * 0.9, iron); // 板ばね
    }
    { const c = new T.Mesh(cyl(0.2, 0.2, 1.1, 14), dk); c.rotation.z = Math.PI / 2; c.position.set(x + 4.1, -0.42, 0.95); g.add(c); const d = new T.Mesh(cyl(0.2, 0.2, 1.1, 14), dk); d.rotation.z = Math.PI / 2; d.position.set(x - 4.1, -0.42, -0.95); g.add(d); }
    for (const e of [-1, 1]) box(g, 1.9, 0.52, 0.5, x + e * 1.4, -0.72, e * 1.05, dk);
  };
  const CARS = { blue: '#28487a', brown: '#4d3b34' };
  return { dd51, de10, side, endTex, endGeo, parts, ROOF_P, roofZ, CARS };
};
