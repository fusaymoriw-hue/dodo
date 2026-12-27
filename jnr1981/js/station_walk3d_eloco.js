// v15.78f202 電気機関車（ED75・ED76・EF81・EF65・EF64・EF58）の外がわ
// v15.78f204 DF50（四国のディーゼル機関車。手本：1981年今治の DF50 37・26、高松の DF50 1、高知の機関区の写真）
// 手本：1982年大阪の EF81 114、1987年酒田の EF81 57、1985年大阪の EF58 126・岩代の EF58 147、1978年の EF65 511・1984年大船の EF65 520、1988年の ED75 1037（形・色・ならびだけ。写真そのものは使わない）
window.__SW_ELOCO = (K) => {
  const { T, Q, canvasTex, FONT, mat, box, cyl, G, lamp, bogie, panto, hashName, shortName } = K;
  const HW = 1.42, Y0 = 0.3, YT = 2.72, DARK = '#1b1c1d', GRAY = '#8d999d', SILVER = '#c9cdcb', CREAM = '#e8dcb6', BLUE = '#28487a', RED2 = '#a82c30', ROSE = '#b85c68';
  const std = (o) => (Q() ? new T.MeshStandardMaterial(Object.assign({ roughness: 0.45, metalness: 0.18 }, o)) : new T.MeshLambertMaterial({ map: o.map }));
  const UP = new T.Vector3(0, 1, 0);
  const tube = (g, a, b, r, m) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); const o = new T.Mesh(G(`tb|${r}|${L.toFixed(3)}`, () => new T.CylinderGeometry(r, r, L, 7)), m); o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.quaternion.setFromUnitVectors(UP, d.normalize()); g.add(o); };
  const pipe = (g, ps, r, m) => { for (let i = 0; i < ps.length - 1; i++) tube(g, ps[i], ps[i + 1], r, m); };
  // 車種ごとの寸法と顔。r＝前の角の丸み、R＝[高さ, 半分の幅, 前の面の引っこみ]、tx＝絵のある段の数、door＝前の貫通の戸
  const BOXR = [[0.3, 1.42, 0.03], [0.42, 1.42, 0], [1.62, 1.42, 0], [2.5, 1.41, 0.12], [2.72, 1.33, 0.2], [2.8, 1.12, 0.36], [2.84, 0.75, 0.62]];
  const R58 = [[0.3, 1.36, 0.06], [0.45, 1.42, 0], [1.5, 1.42, 0.02], [2.45, 1.38, 0.4], [2.72, 1.24, 0.62], [2.8, 1.02, 0.85], [2.84, 0.7, 1.15]];
  const SPEC = {
    ED75: { len: 14.3, r: 0.24, col: RED2, door: true, units: [5], band: SILVER, num: 700, bg: [-3.9, 3.9], wb: 2.5, px: 4.2 },
    ED78: { len: 17.9, r: 0.24, col: RED2, door: true, units: [6], band: SILVER, num: 1, span: 11, bg: [-6.0, 0, 6.0], wb: 2.2, px: 5.6 },
    ED76: { len: 17.0, r: 0.24, col: RED2, door: true, units: [6], band: SILVER, num: 60, bg: [-5.6, 0, 5.6], wb: 2.5, px: 5.4 },
    EF81: { len: 18.2, r: 0.28, col: ROSE, units: [8], band: '#d9dcd8', num: 50, bg: [-5.9, 0, 5.9], wb: 2.7, px: 5.6, cooler: true },
    EF65: { len: 16.5, r: 0.24, col: BLUE, units: [4, 4], num: 511, bg: [-5.4, 0, 5.4], wb: 2.7, px: 4.9, tok: true },
    ED62: { len: 14.4, r: 0.24, col: BLUE, units: [5], num: 1, mod: 18, bg: [-4.4, 0, 4.4], wb: 2.2, px: 4.0, low: true }, // v15.78f233 飯田線の貨物
    EF64: { len: 17.4, r: 0.24, col: BLUE, door: true, units: [4, 4], num: 30, bg: [-5.6, 0, 5.6], wb: 2.7, px: 5.2, low: true },
    DF50: { len: 15.6, r: 0.26, col: '#c8452e', door: true, df: true, units: [8], num: 2, mod: 60, bg: [-4.9, 0, 4.9], wb: 2.0, px: 4.2 },
    EF58: { len: 18.6, r: 0.42, col: BLUE, units: [3, 3], num: 60, rings: R58, px: 5.0, old: true },
  };
  // 前が丸い箱：前の面（角の丸みをふくむ）・横・屋根の3つの材質
  const hull = (key, len, r, R, tx) => G(`el|${key}`, () => {
    const W = HW, flat = W - r, half = flat + (Math.PI / 2) * r, C = [], pos = [], uv = [], I = [[], [], []];
    for (let i = 0; i <= 4; i++) C.push([-half + ((half - flat) * i) / 4]); for (const a of [-flat / 3, flat / 3]) C.push([a]); for (let i = 0; i <= 4; i++) C.push([flat + ((half - flat) * i) / 4]);
    for (const c of C) { const a = c[0], s = Math.sign(a) || 1, t = Math.max(0, Math.abs(a) - flat) / r; c[1] = s * (Math.min(Math.abs(a), flat) + r * Math.sin(t)); c[2] = r * (1 - Math.cos(t)); } // [道のり, z, 引っこみ]
    const strip = (cols, r0, r1, mi) => { const b = pos.length / 3, n = cols.length; for (let j = r0; j <= r1; j++) for (const f of cols) { const [x, z, u] = f(R[j]); pos.push(x, R[j][0], z); uv.push(u, (R[j][0] - Y0) / (YT - Y0)); } for (let j = 0; j < r1 - r0; j++) for (let i = 0; i < n - 1; i++) { const a = b + j * n + i; I[mi].push(a, a + 1, a + n + 1, a, a + n + 1, a + n); } };
    for (const [r0, r1, m] of [[0, tx, 0], [tx, R.length - 1, 2]]) {
      for (const s of [1, -1]) strip(C.map(([a, z, k]) => (q) => [s * (len / 2 - q[2] - k), -s * z * (q[1] / W), (a + half) / (2 * half)]), r0, r1, m);
      const Ls = len - 2 * r; for (const s of [1, -1]) strip([-1, 1].map((e) => (q) => { const X = Ls / 2 - q[2]; return [s * e * X, s * q[1], (e * X) / Ls + 0.5]; }), r0, r1, m === 0 ? 1 : 2);
    }
    { const q = R[R.length - 1], b = pos.length / 3, X = len / 2 - q[2]; for (const [x, z] of [[-X, q[1]], [X, q[1]], [X, -q[1]], [-X, -q[1]]]) { pos.push(x, q[0], z); uv.push(0, 0); } I[2].push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); let o = 0; I.forEach((L, i) => { g.addGroup(o, L.length, i); o += L.length; }); g.setIndex([].concat(...I)); g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  });
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const pane = (c, x, y, w, h, fr = 5, r = 9) => { c.fillStyle = '#c6cac7'; rr(c, x - fr, y - fr, w + 2 * fr, h + 2 * fr, r + fr); c.fill(); const gr = c.createLinearGradient(x, y, x + w * 0.6, y + h); gr.addColorStop(0, '#8296a4'); gr.addColorStop(0.42, '#3a4650'); gr.addColorStop(1, '#141b21'); c.fillStyle = gr; rr(c, x, y, w, h, r); c.fill(); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2.5; c.stroke(); };
  const grime = (c, w, h, k) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.14)'); gr.addColorStop(0.15, 'rgba(0,0,0,0)'); gr.addColorStop(0.6, 'rgba(48,34,22,0)'); gr.addColorStop(1, `rgba(48,34,22,${k})`); c.fillStyle = gr; c.fillRect(0, 0, w, h); };
  const front = (S, num, sty) => { const flat = HW - S.r, half = flat + (Math.PI / 2) * S.r; return canvasTex(640, 490, (c, w, h) => {
    const X = (a) => (w * (a + half)) / (2 * half), Y = (y) => (h * (YT - y)) / (YT - Y0), R = (a0, a1, y1, y0, f) => { c.fillStyle = f; c.fillRect(X(a0), Y(y1), X(a1) - X(a0), Y(y0) - Y(y1)); };
    const text = (t, a, y, hh, mw, col) => { c.font = `700 ${Y(0) - Y(hh)}px ${FONT}`; if ('letterSpacing' in c) c.letterSpacing = '3px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(0,0,0,.4)'; c.fillText(t, X(a) + 2, Y(y) + 2, X(mw) - X(0)); c.fillStyle = col; c.fillText(t, X(a), Y(y), X(mw) - X(0)); };
    c.fillStyle = sty.col; c.fillRect(0, 0, w, h); let nc = '#ecebe3';
    if (S.df) { // すその灰色と白い線。線は貫通の戸の下で一段さがる
      const dip = (y) => { c.beginPath(); c.moveTo(0, Y(y)); c.lineTo(X(-0.62), Y(y)); c.lineTo(X(-0.42), Y(y - 0.13)); c.lineTo(X(0.42), Y(y - 0.13)); c.lineTo(X(0.62), Y(y)); c.lineTo(w, Y(y)); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); };
      c.fillStyle = '#f4f1e8'; dip(0.96); c.fill(); c.fillStyle = '#8f9390'; dip(0.84); c.fill();
      for (const s of [-1, 1]) pane(c, X(s > 0 ? 0.42 : -half + 0.2), Y(2.34), X(half - 0.2) - X(0.42), Y(1.74) - Y(2.34), 7, 18); c.strokeStyle = '#101214'; c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * 0.52), Y(1.66)); c.lineTo(X(s * 0.98), Y(1.98)); c.stroke(); }
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 3; c.strokeRect(X(-0.28), Y(2.5), X(0.28) - X(-0.28), Y(0.8) - Y(2.5)); pane(c, X(-0.17), Y(2.38), X(0.17) - X(-0.17), Y(1.7) - Y(2.38), 4, 14);
      text(num, 0.78, 1.4, 0.18, 0.8, nc); for (const s of [-1, 1]) { c.strokeStyle = 'rgba(20,20,20,.7)'; c.lineWidth = 4; c.beginPath(); c.moveTo(X(s * 0.3), Y(1.55)); c.quadraticCurveTo(X(s * 0.22), Y(1.2), X(0), Y(1.26)); c.stroke(); } // 戸の前のくさり
      for (let k = 0; k < 6; k++) R(-0.24 + k * 0.09, -0.2 + k * 0.09, 0.68, 0.6, 'rgba(0,0,0,.4)');
    } else if (S.old) {
      if (!sty.brown) { R(-half, half, 1.52, 0.6, CREAM); nc = '#2d4366'; }
      c.fillStyle = '#9aa19f'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(0), Y(0.66)); c.quadraticCurveTo(X(s * 0.2), Y(1.1), X(s * 0.72), Y(1.18)); c.lineTo(X(s * half), Y(1.18)); c.lineTo(X(s * half), Y(1.3)); c.lineTo(X(s * 0.72), Y(1.3)); c.quadraticCurveTo(X(s * 0.12), Y(1.26), X(0), Y(0.66)); c.fill(); } // ひげのような飾り
      for (const s of [-1, 1]) pane(c, X(s > 0 ? 0.14 : -0.96), Y(2.34), X(0.82) - X(0), Y(1.74) - Y(2.34), 5, 16); text(num, 0, 1.41, 0.18, 0.95, nc);
    } else {
      if (sty.tok) { R(-half, half, 2.5, 0.78, CREAM); for (const s of [-1, 1]) { const q = S.door ? (s > 0 ? 1.02 : 0.3) : 0.6; R(s > 0 ? q : -half, s > 0 ? half : -q, 1.5, 1.38, '#5e7288'); } nc = '#34435c'; }
      else if (sty.low) { R(-half, half, 1.6, 0.36, CREAM); nc = '#34435c'; }
      else if (sty.band) for (const s of [-1, 1]) { c.fillStyle = sty.band; const a = S.door ? (s > 0 ? 1.0 : 0.3) : 0.62; c.beginPath(); c.moveTo(X(s * a), Y(1.36)); c.lineTo(X(s * (a + (S.door ? 0 : 0.08))), Y(1.52)); c.lineTo(X(s * half), Y(1.52)); c.lineTo(X(s * half), Y(1.36)); c.fill(); }
      const a0 = S.door ? 0.36 : 0.1;
      for (const s of [-1, 1]) { const x0 = X(s > 0 ? a0 : -half + 0.04), W = X(half - 0.04) - X(a0); pane(c, x0, Y(2.4), W, Y(1.82) - Y(2.4), 5, 12); c.fillStyle = '#c6cac7'; c.fillRect(X(s * (half - 0.42)) - 3, Y(2.4), 6, Y(1.82) - Y(2.4)); R(s > 0 ? a0 + 0.1 : -1.1, s > 0 ? 1.1 : -a0 - 0.1, 1.72, 1.69, 'rgba(0,0,0,.35)'); }
      if (S.door) { c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 3; c.strokeRect(X(-0.29), Y(2.56), X(0.29) - X(-0.29), Y(0.4) - Y(2.56)); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(X(-0.29) + 3, Y(2.56), 2, Y(0.4) - Y(2.56)); pane(c, X(-0.16), Y(2.42), X(0.16) - X(-0.16), Y(1.84) - Y(2.42), 4, 12); }
      text(num, S.door ? 0.66 : 0, 1.44, 0.19, S.door ? 0.64 : 1.0, nc);
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) R(s > 0 ? 0.62 : -0.86, s > 0 ? 0.86 : -0.62, 1.14 - k * 0.04, 1.12 - k * 0.04, 'rgba(0,0,0,.38)');
      R(-half, half, 0.4, 0.37, 'rgba(0,0,0,.35)');
    }
    if (sty.mark) { const x = X(0), y = Y(S.door ? 1.16 : 0.98), r = Y(0) - Y(S.door ? 0.33 : 0.3); c.fillStyle = '#d6d7d2'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = `hsl(${hashName(sty.mark) % 360},48%,34%)`; c.beginPath(); c.arc(x, y, r * 0.92, 0, 7); c.fill(); c.fillStyle = '#f4f1e6'; c.fillRect(x - r * 0.84, y - r * 0.34, r * 1.68, r * 0.68); c.fillStyle = '#1d2a44'; c.font = `900 ${r * 0.52}px ${FONT}`; if ('letterSpacing' in c) c.letterSpacing = '0px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(sty.mark, x, y + 2, r * 1.5); }
    c.strokeStyle = '#15181b'; c.lineWidth = 3; for (const s of [-1, 1]) { const a = S.old ? 0.5 : S.door ? 0.72 : 0.62; c.beginPath(); c.moveTo(X(s * a), Y(2.5)); c.lineTo(X(s * a * 0.84), Y(1.98)); if (!S.df) c.stroke(); } // ワイパー
    grime(c, w, h, 0.34);
  }); };
  const side = (S, num, sty) => canvasTex(Q() ? 1536 : 768, Q() ? 256 : 128, (c, w, h) => {
    const Ls = S.len - 2 * S.r, X = (m) => (w * m) / Ls, Y = (y) => (h * (YT - y)) / (YT - Y0), k = w / 1536, R = (m0, m1, y1, y0, f) => { c.fillStyle = f; c.fillRect(X(m0), Y(y1), X(m1) - X(m0), Y(y0) - Y(y1)); };
    c.fillStyle = sty.col; c.fillRect(0, 0, w, h);
    if (S.df) { R(0, Ls, 0.96, 0.84, '#f4f1e8'); R(0, Ls, 0.84, Y0, '#8f9390'); }
    if (sty.tok) { R(0, Ls, 1.0, 0.91, CREAM); for (const e of [0, 1]) R(e ? Ls - 0.42 : 0, e ? Ls : 0.42, 2.5, 0.78, CREAM); }
    for (const e of [0, 1]) { const M = (a, b) => (e ? [Ls - b, Ls - a] : [a, b]);
      if (S.band || S.old) { const [a, b] = M(0, 0.42); R(a, b, S.old ? 1.3 : 1.52, S.old ? 1.18 : 1.36, S.old ? '#9aa19f' : sty.band); }
      if (S.old && !sty.brown) { const [a, b] = M(0, 0.62); R(a, b, 1.52, 0.6, CREAM); R(a, b, 1.3, 1.18, '#9aa19f'); }
      { const [a, b] = M(0.1, S.old ? 0.6 : 0.42); pane(c, X(a), Y(2.36), X(b) - X(a), Y(1.7) - Y(2.36), 3 * k, 6 * k); }
      const [a, b] = M(0.7, 1.34); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(X(a), Y(2.5), X(b) - X(a), Y(0.36) - Y(2.5)); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2.5 * k; c.strokeRect(X(a), Y(2.5), X(b) - X(a), Y(0.36) - Y(2.5)); pane(c, X(a + 0.16), Y(2.34), X(0.32), Y(1.64) - Y(2.34), 3 * k, 5 * k); c.fillStyle = '#c9cdcb'; for (const q of [a - 0.06, b + 0.03]) c.fillRect(X(q), Y(1.6), X(0.035), Y(0.42) - Y(1.6)); }
    const m0 = S.old ? 2.3 : 2.0, span = Ls - 2 * m0, gap = S.units.length > 1 ? 1.3 : 0, n = S.units.reduce((p, q) => p + q, 0), U = (span - gap) / n; let m = m0;
    S.units.forEach((cnt, ui) => { for (let i = 0; i < cnt; i++, m += U) { const a = m + 0.08, W = U - 0.16; if (S.df) { if (i === cnt - 2) { R(a, a + W, 2.2, 1.3, '#4a3a34'); continue; } R(a, a + W, 2.42, 1.56, 'rgba(0,0,0,.5)'); const N = Q() ? 12 : 6; for (let j = 0; j < N; j++) { const yy = 2.42 - (0.86 * j) / N; R(a + 0.02, a + W - 0.02, yy, yy - 0.86 / N * 0.45, 'rgba(214,140,118,.7)'); } continue; } pane(c, X(a), Y(2.36), X(W), Y(2.14) - Y(2.36), 3 * k, 4 * k); c.fillStyle = '#c6cac7'; c.fillRect(X(a + W / 2) - 1.5 * k, Y(2.36), 3 * k, Y(2.14) - Y(2.36)); const y1 = S.old ? 1.36 : 2.02, y0 = S.old ? 0.72 : 1.18; R(a, a + W, y1, y0, 'rgba(0,0,0,.2)'); const N = Q() ? 11 : 6; for (let j = 0; j < N; j++) { const yy = y1 - ((y1 - y0) * j) / N; R(a, a + W, yy, yy - (y1 - y0) / N * 0.5, 'rgba(0,0,0,.45)'); R(a, a + W, yy - (y1 - y0) / N * 0.5, yy - (y1 - y0) / N * 0.64, 'rgba(255,255,255,.16)'); } } if (ui === 0) m += gap; });
    c.fillStyle = '#dfddd2'; c.font = `700 ${22 * k}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num, X(Ls / 2), Y(S.df ? 1.4 : S.units.length > 1 ? 1.62 : 0.86)); c.font = `700 ${11 * k}px ${FONT}`; c.fillText('日本国有鉄道', X(Ls / 2), Y(S.df ? 1.17 : 0.62));
    c.fillStyle = 'rgba(0,0,0,.18)'; for (const q of [1.7, Ls - 1.7]) c.fillRect(X(q), Y(1.1), 1.5 * k, Y(0.34) - Y(1.1));
    if (Q()) for (let i = 0; i < 26; i++) { const x = ((i * 0.6180339 + 0.13) % 1) * w, l = h * (0.12 + ((i * 0.37) % 1) * 0.25), g2 = c.createLinearGradient(0, 0, 0, l); g2.addColorStop(0, 'rgba(60,44,30,.13)'); g2.addColorStop(1, 'rgba(60,44,30,0)'); c.fillStyle = g2; c.fillRect(x, 0, 3 + (i % 5) * 2, l); }
    grime(c, w, h, 0.42);
  });
  const build = (g, name, x, f, tr, look, night, M, sh) => {
    const freight = /^kamotsu/.test(tr.id || ''), S0 = SPEC[name] || SPEC.EF65, S = S0.tok && !freight ? Object.assign({}, S0, { door: true, num: 1092, mod: 27 }) : S0.tok ? Object.assign({}, S0, { num: 60 }) : name === 'ED76' && (window.__SW_AT || [0])[0] > 41.4 ? Object.assign({}, S0, { num: 501, mod: 22 }) : S0, // 北海道は500番台
      // 寝台特急は貫通の戸がある1000番台
      brown = S.old && (look.locoCol || '') === '#4e2e24', col = brown ? '#4e3a32' : S.col;
    const nm = tr.car === 'bluetrain' && !freight ? String(shortName(tr) || '').replace(/[0-9０-９]+号?$/, '') : ''; // 前の丸い札は寝台特急だけ
    const sty = { col, brown, band: S.band, tok: S.tok && !freight, low: S.low || (S.tok && freight), mark: S.old ? '' : nm }, no = `${name.slice(0, 2)} ${name.slice(2)} ${S.num + (hashName(tr.id || tr.name || '') % (S.mod || 34))}`, key = `el|${no}|${freight ? 1 : 0}`;
    const L = sh[key] || (sh[key] = (() => { const lit = (map) => { const m = std({ map }); if (night && m.emissive) { m.emissive = new T.Color('#ffffff'); m.emissiveMap = map; m.emissiveIntensity = 0.07; } return m; }; return { front: lit(front(S, no, sty)), side: lit(side(S, no, sty)), roof: mat(S.df ? '#3a3c3e' : S.old || sty.tok || S.low ? '#4c5a66' : S.cooler ? '#8b6a6c' : '#6b4a48'), gray: mat(S.df ? '#8f9390' : GRAY), dark: mat(DARK), rail: mat('#d8d7cf'), box: mat('#5c6366'), body: mat(col), ins: mat(name === 'EF81' ? '#3f5c50' : '#5a4038'), step: mat('#83888a'), spr: mat('#3d4042'), off: mat('#c9ced0'), red: mat('#6d1a16') }; })());
    const H = S.len / 2, R = S.rings || BOXR; { const m = new T.Mesh(hull(name, S.len, S.r, R, 4), [L.front, L.side, L.roof]); m.position.set(x, 0, 0); m.castShadow = m.receiveShadow = true; g.add(m); }
    box(g, S.len - 1.6, 0.34, 1.9, x, -0.04, 0, L.dark); box(g, S.len - 3, 0.1, 2.76, x, 0.22, 0, L.dark);
    for (const s of [-1, 1]) { const fx = x + s * H, ahead = s === f, X = (d) => fx + s * d;
      if (S.df) { { const c = new T.Mesh(cyl(0.21, 0.26, 0.5, 18), L.body); c.rotation.z = (s * Math.PI) / 2; c.position.set(X(-0.34), 2.8, 0); g.add(c); } lamp(g, X(-0.07), 2.8, 0, 0.185, s, ahead ? M.hl : L.off, M.metal); for (const z of [-1.06, 1.06]) lamp(g, X(0.02), 0.62, z, 0.075, s, ahead ? L.red : M.tail, M.metal); }
      else if (S.old) { { const c = new T.Mesh(cyl(0.19, 0.24, 0.62, 16), L.body); c.rotation.z = (s * Math.PI) / 2; c.position.set(X(-0.88), 2.84, 0); g.add(c); box(g, 0.6, 0.14, 0.4, X(-0.8), 2.68, 0, L.body); } lamp(g, X(-0.55), 2.87, 0, 0.165, s, ahead ? M.hl : L.off, M.metal); for (const z of [-1.06, 1.06]) lamp(g, X(0.02), 0.86, z, 0.075, s, ahead ? L.red : M.tail, M.metal); }
      else for (const z of [-0.62, 0.62]) { lamp(g, X(-0.14), 2.7, z, 0.105, s, ahead ? M.hl : L.off, L.body); lamp(g, X(0.02), 0.86, z * 1.6, 0.075, s, ahead ? L.red : M.tail, M.metal); }
      if (S.old) { // 先台車のデッキと手すり
        box(g, 0.62, 0.05, 2.3, X(0.16), 0.12, 0, L.box); box(g, 0.08, 0.2, 2.36, X(0.45), -0.06, 0, L.box); box(g, 0.08, 0.3, 1.5, X(0.43), -0.36, 0, L.dark); for (const z of [-0.55, 0.55]) box(g, 0.9, 0.16, 0.12, X(0.02), -0.2, z, L.dark);
        pipe(g, [[X(0.45), 0.14, -0.95], [X(0.45), 0.62, -0.95], [X(0.45), 0.62, 0.95], [X(0.45), 0.14, 0.95]], 0.02, L.rail); for (const z of [-1.16, 1.16]) tube(g, [X(0.42), 0.0, z], [X(0.42), 1.05, z], 0.022, L.rail);
        box(g, 0.08, 0.2, 2.2, X(0.4), -0.76, 0, L.dark);
      } else {
        const sk = new T.Mesh(hull(`skt|${S.r}`, 1.3, S.r, [[-0.5, 1.16, 0.12], [-0.3, 1.24, 0.03], [0.3, 1.38, 0.02], [0.31, 1.3, 0.1]], 3), [L.gray, L.gray, L.dark]); sk.position.set(X(-0.67), 0, 0); g.add(sk);
        if (S.df) { for (const e of [-1, 1]) { box(g, 0.24, 0.05, 0.42, X(0.02), -0.62, e * 0.98, L.rail); for (const q of [0.62, 1.22]) pipe(g, [[X(0.01), 0.7, e * q], [X(0.08), 0.72, e * q], [X(0.08), 1.14, e * q], [X(0.01), 1.16, e * q]], 0.02, L.rail); for (const d of [0.62, 1.42]) tube(g, [X(-S.r - d), 0.42, e * 1.47], [X(-S.r - d), 1.75, e * 1.47], 0.02, L.rail); pipe(g, [[X(0.08), 0.02, e * 0.3], [X(0.3), -0.3, e * 0.46], [X(0.16), -0.42, e * 0.72], [X(0.05), 0.0, e * 0.9]], 0.035, L.dark); } }
        else box(g, 0.1, 0.27, 2.4, X(-0.08), -0.76, 0, L.dark); for (const e of [-1, 1]) box(g, 0.26, 0.03, 0.4, X(-0.04), -0.52, e * 1.14, L.step);
        pipe(g, [[X(0.05), 0.33, -1.1], [X(0.1), 0.4, -1.0], [X(0.1), 0.4, 1.0], [X(0.05), 0.33, 1.1]], 0.018, L.dark);
        if (!S.df) for (const e of [-1, 1]) pipe(g, [[X(0.02), 0.55, e * 1.28], [X(0.07), 0.58, e * 1.29], [X(0.07), 1.18, e * 1.29], [X(0.02), 1.21, e * 1.28]], 0.016, L.rail);
      }
      const D = S.old ? 0.46 : 0.0; box(g, 0.34, 0.26, 0.24, X(D + 0.15), -0.32, 0, L.dark); box(g, 0.2, 0.34, 0.34, X(D + 0.36), -0.36, 0, L.dark);
      for (const e of [-1, 1]) { box(g, 0.08, 0.22, 0.2, X(D + 0.03), 0.0, e * 0.72, M.hous); { const c = new T.Mesh(cyl(0.08, 0.08, 0.05, 12), M.metal); c.rotation.z = Math.PI / 2; c.position.set(X(D + 0.08), 0.1, e * 0.72); g.add(c); } for (const [z, y] of [[0.92, -0.12], [0.44, -0.16]]) { box(g, 0.08, 0.06, 0.06, X(D + 0.03), y, e * z, M.metal); pipe(g, [[X(D + 0.06), y + 0.02, e * z], [X(D + 0.15), y - 0.18, e * z * 0.94], [X(D + 0.12), y - 0.34, e * z * 0.78]], 0.022, L.dark); } }
    }
    // 屋根の上：パンタグラフの台、がいし、母線、まん中の箱
    if (S.df) { box(g, S.len - 3.4, 0.2, 1.5, x, 2.82, 0, L.roof); for (const q of [-0.32, -0.1, 0.12, 0.34]) box(g, 1.9, 0.07, 1.1, x + q * S.len, 3.02, 0, L.box); for (const q of [1.6, 2.1]) { const c = new T.Mesh(cyl(0.13, 0.15, 0.26, 12), L.dark); c.position.set(x + q, 3.12, 0.2); g.add(c); } } // 屋根の上の覆いと排気口
    else { for (const p of [-S.px, S.px]) panto(g, x + p, M, 2.84);
    const mid = S.px - 1.3; box(g, mid * 1.7, 0.16, 1.5, x, 2.84, 0, L.box); if (S.cooler) for (const q of [-0.5, 0.5]) box(g, mid * 0.66, 0.24, 1.3, x + q * mid * 0.86, 2.96, 0, mat('#9aa09c'));
    const ac = /ED7|EF81/.test(name), ni = ac ? 5 : 3; for (let i = 0; i < ni; i++) { const ix = x - mid * 0.8 + (mid * 1.6 * i) / (ni - 1), z = 0.82; for (let k = 0; k < 4; k++) { const c = new T.Mesh(cyl(0.09 - k * 0.008, 0.1 - k * 0.008, 0.035, 10), L.ins); c.position.set(ix, 2.88 + k * 0.07, z); g.add(c); } box(g, 0.05, 0.3, 0.05, ix, 2.84, z, L.ins); } box(g, mid * 1.75, 0.035, 0.035, x, 3.14, 0.82, M.pan); }
    { const c = new T.Mesh(cyl(0.16, 0.16, 0.36, 12), L.gray); c.position.set(x + f * (H - 1.7), 3.0, -0.75); g.add(c); }
    if (S.old) { for (const b of [-3.35, 3.35]) bogie(g, x + b, M, { wb: 3.1, yc: -0.24, wheel: K.wheelL(), ax3: true }); for (const b of [-7.7, 7.7]) bogie(g, x + b, M, { wb: 1.7, yc: -0.42 }); }
    else for (const b of S.bg) { bogie(g, x + b, M, { wb: S.wb, yc: -0.24, wheel: K.wheelL() }); for (const e of [-1, 1]) for (const q of [-0.42, 0.42]) { const c = new T.Mesh(cyl(0.13, 0.13, 0.42, 12), L.spr); c.position.set(x + b + q, -0.16, e * 1.12); g.add(c); } }
    for (let i = 0; i < 2; i++) for (const e of [-1, 1]) box(g, 1.3, 0.5, 0.45, x + (i ? 1 : -1) * (S.bg && S.bg.length === 3 ? S.bg[2] / 2 : 0.8), -0.62, e * 1.0, mat('#4b5051')), box(g, 1.34, 0.03, 0.47, x + (i ? 1 : -1) * (S.bg && S.bg.length === 3 ? S.bg[2] / 2 : 0.8), -0.4, e * 1.0, mat('#3a3835')), box(g, 0.03, 0.44, 0.46, x + (i ? 1 : -1) * (S.bg && S.bg.length === 3 ? S.bg[2] / 2 : 0.8), -0.59, e * 1.005, mat('#3a3835')); // v15.78f221 まん中の箱につぎめ
  };
  return { build, half: (n) => (SPEC[n] || SPEC.EF65).len / 2 + (SPEC[n] && SPEC[n].old ? 0.5 : 0) };
};
