// v15.78f172 列車の顔：1982〜83年の写真（とき・いなほ・白山・北越・立山・はまかぜ・妙高・キハ47）を見て作った先頭部
// 高さごとの輪切り（前へのふくらみ L・角の丸み n）をつないだ曲面に、面の上の場所（まん中からの長さ s・高さ y）で色をぬる
window.__SW_FACE = (K) => {
  const { T, Q, canvasTex, FONT, texCache, hashName, shortName, cyl, box, boxGeo, mat, planeGeo, lamp } = K;
  const WP = [[-0.62, 1.22], [-0.45, 1.3], [-0.1, 1.38], [0.2, 1.45], [2.2, 1.45], [2.34, 1.41], [2.44, 1.3], [2.5, 1.1], [2.54, 0.7], [2.56, 0.02]]; // 高さごとの半分の幅（車体の断面と同じ）
  const lerpT = (P, y) => { if (y <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return P[P.length - 1][1]; };
  // prof：下から上への [高さ, 前へのふくらみ]
  const SHAPE = {
    bonnet: { n: 2.7, prof: [[-0.42, 2.45], [-0.1, 2.72], [0.25, 2.95], [0.6, 3.0], [0.86, 2.88], [1.02, 2.5], [1.14, 2.0], [1.24, 1.5], [1.32, 1.16], [1.42, 1.06], [2.14, 0.66], [2.34, 0.42], [2.46, 0.2], [2.56, 0]] },
    kama: { n: 3.3, prof: [[-0.6, 0.66], [-0.1, 0.86], [0.3, 0.98], [0.9, 1.0], [1.3, 0.95], [2.14, 0.5], [2.34, 0.32], [2.46, 0.16], [2.56, 0]] },
    k583: { n: 5.4, prof: [[-0.6, 0.56], [-0.1, 0.72], [0.3, 0.78], [0.9, 0.8], [1.3, 0.78], [1.46, 0.72], [2.14, 0.36], [2.34, 0.24], [2.46, 0.12], [2.56, 0]] }, // f203 581・583系：電気釜形より平らで、角がはっきり
    k105: { n: 7.5, prof: [[-0.1, 0.2], [1.12, 0.2], [2.3, 0.18], [2.46, 0.08], [2.56, 0]] },
    k181: { n: 4.4, prof: [[-0.6, 0.38], [-0.1, 0.5], [0.4, 0.55], [1.15, 0.55], [2.1, 0.4], [2.36, 0.24], [2.48, 0.1], [2.56, 0]] },
    emu: { n: 4.6, prof: [[-0.1, 0.36], [0.5, 0.38], [1.12, 0.38], [2.05, 0.22], [2.36, 0.16], [2.48, 0.08], [2.56, 0]] },
    k58: { n: 4.2, prof: [[-0.1, 0.32], [1.12, 0.34], [2.05, 0.24], [2.36, 0.16], [2.48, 0.08], [2.56, 0]] },
    k40: { n: 7, prof: [[-0.1, 0.16], [2.2, 0.16], [2.4, 0.12], [2.5, 0.06], [2.56, 0]] },
  };
  const NC = 40;
  const smooth = (P) => { let q = P; for (let k = 0; k < 2; k++) { const o = [q[0]]; for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(q[q.length - 1]); q = o; } return q; };
  // 輪切り1つ：左の側面から前を回って右の側面まで、長さで等しく NC に分ける
  const slice = (y, L, n) => { const W = lerpT(WP, y), pts = [], N = 160; let len = 0; const acc = [0];
    for (let i = 0; i <= N; i++) { const a = Math.PI * i / N, c = Math.cos(a), s = Math.sin(a); pts.push([L * Math.pow(Math.max(0, s), 2 / n), -W * Math.sign(c) * Math.pow(Math.abs(c), 2 / n)]); if (i) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc.push(len); } }
    const o = []; let k = 0; for (let j = 0; j <= NC; j++) { const t = len * j / NC; while (k < N - 1 && acc[k + 1] < t) k++; const f = acc[k + 1] > acc[k] ? Math.min(1, (t - acc[k]) / (acc[k + 1] - acc[k])) : 0; o.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, y, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]); } return { p: o, S: len / 2 }; };
  const grids = {};
  const grid = (sh) => { if (grids[sh]) return grids[sh]; const { n, prof } = SHAPE[sh], P = smooth(prof), R = P.map(([y, L]) => slice(y, L, n)), V = [0]; for (let i = 1; i < P.length; i++) V.push(V[i - 1] + Math.max(0.02, Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))); const vt = V[V.length - 1];
    const pos = [], uv = [], I = [], C = NC + 1; R.forEach((r, i) => r.p.forEach((p, j) => { pos.push(p[0], p[1], p[2]); uv.push(j / NC, V[i] / vt); }));
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < NC; j++) { const a = i * C + j, b = a + 1, c = a + C, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.cached = true;
    return (grids[sh] = { g, R, V, vt, n, P }); };
  // 面の上で高さ y・横 z の所が、どれだけ前にあるか
  const frontX = (sh, y, z) => { const { n, P } = grid(sh), W = lerpT(WP, y), L = lerpT(P, y); return L * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(z) / W), n)), 1 / n); };
  // ---- ぬる ----
  const rgb = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
  const AA = 0.014, inn = (d) => Math.max(0, Math.min(1, 0.5 - d / AA));
  const rr = (s, y, cx, cy, hw, hh, r) => { const a = Math.abs(s - cx) - hw + r, b = Math.abs(y - cy) - hh + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
  const C = { black: rgb('#15181b'), rubber: rgb('#22262a'), sky: rgb('#7d93a6'), cream: rgb('#ead9b6'), skirt: rgb('#6d6b64'), dark: rgb('#26272a'), gold: rgb('#c6ad72'), silver: rgb('#b9bcbc') };
  const over = (c, k, a) => { if (a <= 0) return; c[0] += (k[0] - c[0]) * a; c[1] += (k[1] - c[1]) * a; c[2] += (k[2] - c[2]) * a; };
  // ガラス：上ほど空がうつり、ななめの明るい筋が1本
  const glass = (c, a, s, y, y0, y1) => { if (a <= 0) return; const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))), k = [0, 1, 2].map((i) => C.black[i] + (C.sky[i] - C.black[i]) * (0.12 + 0.42 * t * t)), b = ((s * 0.8 + y) % 0.9 + 0.9) % 0.9; if (b < 0.2) for (let i = 0; i < 3; i++) k[i] += 14; over(c, k, a); };
  const stripes = (y, y0, y1, n, w = 0.6) => { const t = (y - y0) / (y1 - y0) * n; if (t < 0 || t > n) return 0; const f = t - Math.floor(t); return inn((Math.abs(f - w / 2) - w / 2) * (y1 - y0) / n); };
  const vmark = (s, y, y0, w) => { const a = Math.abs(s); return Math.min(inn(a - w * Math.max(0, (y - y0) / 0.17)), inn(-(a - w * Math.max(0, (y - y0 - 0.12) / 0.17))), inn(y - y0 - 0.17)); }; // 特急の逆三角のしるし
  const PAINT = {
    // 特急（ボンネット・電気釜・583系）
    ltd: (c, q, k) => { const { s, y, x } = q, as = Math.abs(s), bo = k.sh === 'bonnet';
      over(c, k.band, Math.min(inn(0.63 - y), inn(y - 1.63), inn(x - (bo ? 0.1 : 0.04) - Math.max(0, 1.63 - y) * (bo ? 0.5 : 0.22)))); // 側面の帯はななめに終わる
      const lz = bo ? 1.0 : 0.98, wx = Math.abs(q.z); // ひげ：灯のうしろから側面へ4本
      if (bo ? x < 2.72 : wx > lz) over(c, k.band, Math.min(stripes(y, 0.33, 0.87, 4, k.blue ? 0.82 : 0.6), bo ? inn(1.0 - x + (y - 0.33) * 0.9) : 1));
      if (bo) { over(c, k.band, Math.min(inn(Math.abs(y - 0.94 - 0.1 * Math.min(1, Math.max(0, (2.7 - x) / 2.7))) - 0.03), inn(0.8 - wx))); over(c, k.band, Math.min(inn(rr(wx, y, 0.95, 0.56, 0.17, 0.33, 0.1)), inn(1.6 - x))); over(c, k.band, inn(Math.abs(y - 0.13) - 0.05)); over(c, C.dark, inn(y + 0.3)); }
      else { over(c, k.band, inn(Math.abs(y - 0.02) - 0.06)); over(c, C.skirt, inn(y + 0.06)); over(c, C.dark, Math.min(inn(as - 0.34), inn(y + 0.1))); }
      const y0 = 1.44, y1 = 2.1, P2 = bo ? [[0.035, 0.97], [1.06, q.S - 0.2]] : [[0.035, 1.12], [1.21, q.S - 0.2]];
      for (const [a, b] of P2) { const d = rr(as, y, (a + b) / 2, (y0 + y1) / 2, (b - a) / 2, (y1 - y0) / 2, 0.06); over(c, C.rubber, inn(d - 0.022)); glass(c, inn(d), s, y, y0, y1); }
      if (k.sh === 'k583') { over(c, C.dark, Math.min(inn(Math.abs(as - 0.44) - 0.008), inn(y - 1.42)) * 0.7); over(c, C.silver, Math.min(inn(Math.abs(y - 1.3) - 0.02), inn(Math.abs(as - 0.86) - 0.3))); } // 貫通の戸のつぎ目と手すり
      over(c, k.sh === 'k583' ? C.silver : C.gold, bo ? vmark(s, y, 0.93, 0.36) : vmark(s, y, 1.08, k.sh === 'k583' ? 0.36 : 0.42));
      if (!bo && k.sh !== 'k583') over(c, [150, 140, 118], Math.min(inn(Math.abs(y - 1.3) - 0.006), 0.6)); },
    // 気動車特急（キハ181・80系）
    k181: (c, q, k) => { const { s, y, x } = q, as = Math.abs(s);
      over(c, k.band, Math.min(inn(0.63 - y), inn(y - 1.63), inn(x - 0.02 - Math.max(0, 1.63 - y) * 0.16)));
      if (as > 0.5) over(c, k.band, Math.max(stripes(y, 0.42, 1.0, 4), Math.min(inn(0.42 - y), inn(y - 0.927), inn(1.0 + (0.93 - y) * 0.5 - as))));
      over(c, k.band, inn(Math.abs(y - 0.02) - 0.05)); over(c, C.skirt, inn(y + 0.05)); over(c, C.dark, Math.min(inn(as - 0.45), inn(y + 0.05)));
      const y0 = 1.2, y1 = 1.98, S1 = q.S - 0.24; over(c, C.rubber, inn(rr(as, y, (0.44 + S1) / 2, (y0 + y1) / 2, (S1 - 0.44) / 2 + 0.03, (y1 - y0) / 2 + 0.03, 0.08)));
      for (const [a, b] of [[0.44, 1.2], [1.26, S1]]) glass(c, inn(rr(as, y, (a + b) / 2, (y0 + y1) / 2, (b - a) / 2, (y1 - y0) / 2, 0.06)), s, y, y0, y1);
      door(c, q, 0.35, 2.12, 1.24, 1.92); },
    // 153・165・113・115・415・455・711系：角の丸い貫通形
    emu: (c, q, k) => { const { s, y, x } = q, as = Math.abs(s), e = Math.max(0, (as - 0.95) / Math.max(0.2, q.S - 0.95));
      if (k.mode === 'split') { over(c, k.low, inn(y - 0.5 - 0.13 * Math.min(1, e * 1.5))); over(c, k.low, Math.min(inn(1.63 - y), inn(x - 0.05 - (2.5 - y) * 0.05))); }
      else if (k.mode === 'belt') over(c, k.band, Math.min(inn(0.63 - y), inn(y - 1.63), inn(x - 0.06)));
      else over(c, k.cream, Math.min(inn(0.12 - y), inn(y - 0.7)));
      emuWin(c, q, 0.45, q.S - 0.16, 1.2, 1.98, 0.09); door(c, q, 0.35, 2.02, 1.24, 1.9); grime(c, y); },
    // f203 105系：黒い窓まわり・まん中に貫通の戸。福塩線は黄色に青の帯、宇部線・小野田線は朱色一色
    k105: (c, q, k) => { const { s, y } = q, as = Math.abs(s); if (k.line) over(c, k.line, inn(Math.abs(y - 0.7) - 0.16)); over(c, C.black, inn(rr(as, y, 0.86, 1.4, 0.42, 0.62, 0.06))); emuWin(c, q, 0.5, 1.22, 1.2, 1.94, 0.05); door(c, q, 0.36, 2.04, 1.2, 1.9); grime(c, y); void s; },
    // キハ58系（急行色）
    k58: (c, q, k) => { const { s, y } = q, as = Math.abs(s);
      over(c, k.band, Math.min(inn(0.63 - y), inn(y - 1.63 - 0.44 * Math.min(1, Math.max(0, q.x - 0.02) / 0.12)))); over(c, k.band, inn(Math.abs(y - 0.01) - 0.12));
      emuWin(c, q, 0.45, q.S - 0.12, 1.2, 1.96, 0.1); door(c, q, 0.35, 2.02, 1.24, 1.9); grime(c, y); void s; },
    // キハ40・20系：平らな顔、窓は1枚ずつ
    k40: (c, q, k) => { const { s, y } = q; if (k.lower) over(c, k.band, inn(y - 0.63)); emuWin(c, q, 0.5, 1.24, 1.18, 1.92, k.lower ? 0.05 : 0.03); door(c, q, 0.35, 2.02, 1.22, 1.9); grime(c, y); void s; },
  };
  const emuWin = (c, q, a, b, y0, y1, r) => { const as = Math.abs(q.s), d = rr(as, q.y, (a + b) / 2, (y0 + y1) / 2, (b - a) / 2, (y1 - y0) / 2, r); over(c, C.rubber, inn(d - 0.035)); glass(c, inn(d), q.s, q.y, y0, y1); over(c, C.dark, Math.min(inn(Math.abs(as - (a + b) / 2 - (q.y - y0) * 0.35) - 0.012), inn(q.y - y1 + 0.18), inn(y0 - q.y))); }; // ワイパー
  const door = (c, q, w, top, y0, y1) => { const as = Math.abs(q.s); over(c, C.dark, Math.min(inn(Math.abs(as - w) - 0.014), inn(q.y - top)) * 0.75); over(c, C.dark, Math.min(inn(Math.abs(q.y - top) - 0.012), inn(as - w)) * 0.75); const d = rr(as, q.y, 0, (y0 + y1) / 2, w - 0.12, (y1 - y0) / 2, 0.06); over(c, C.rubber, inn(d - 0.03)); glass(c, inn(d), q.s, q.y, y0, y1); };
  const grime = (c, y) => over(c, [70, 58, 44], Math.max(0, Math.min(0.32, (0.35 - y) * 0.6)));
  const faceTex = (sh, paint, k, key) => texCache[key] || (texCache[key] = (() => { const hi = Q(), w = hi ? 768 : 320, h = Math.round(w * (sh === 'bonnet' ? 0.62 : 0.42)), G = grid(sh);
    const t = canvasTex(w, h, (g) => { const im = g.createImageData(w, h), D = im.data, fn = PAINT[paint], q = {}, c = [0, 0, 0]; let r = G.R.length - 2;
      for (let py = 0; py < h; py++) { const v = (1 - (py + 0.5) / h) * G.vt; while (r > 0 && G.V[r] > v) r--; const f = (v - G.V[r]) / (G.V[r + 1] - G.V[r]), A = G.R[r], B = G.R[r + 1]; q.S = A.S + (B.S - A.S) * f; q.y = A.p[0][1] + (B.p[0][1] - A.p[0][1]) * f;
        for (let px = 0; px < w; px++) { const u = (px + 0.5) / w * NC, j = Math.min(NC - 1, u | 0), e = u - j, mix = (P, i) => P[j][i] + (P[j + 1][i] - P[j][i]) * e; q.x = mix(A.p, 0) * (1 - f) + mix(B.p, 0) * f; q.z = mix(A.p, 2) * (1 - f) + mix(B.p, 2) * f; q.s = (u / NC * 2 - 1) * q.S;
          c[0] = k.base[0]; c[1] = k.base[1]; c[2] = k.base[2]; fn(c, q, k); if (q.y > 2.46) over(c, k.roof, inn(2.5 - q.y)); const o = (py * w + px) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; } }
      g.putImageData(im, 0, 0); }); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1, 1); return t; })());
  // 愛称の絵の板（1978年からの絵入りヘッドマークらしく、名前と色の帯）
  const nameTex = (name, wide) => texCache[`fmk|${name}|${wide}`] || (texCache[`fmk|${name}|${wide}`] = canvasTex(256, wide ? 112 : 150, (g, w, h) => { const hue = hashName(name) % 360; g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, h * 0.35, 0, h); gr.addColorStop(0, `hsl(${hue},45%,82%)`); gr.addColorStop(1, `hsl(${hue},50%,46%)`); g.fillStyle = gr; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.72); g.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.55, h * 0.7); g.quadraticCurveTo(w * 0.8, h * 0.88, w, h * 0.62); g.lineTo(w, h); g.fill();
    g.font = `bold ${name.length > 4 ? 44 : 58}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#f7f4ea'; g.strokeText(name, w / 2, h * 0.5, w - 24); g.fillStyle = `hsl(${hue},60%,22%)`; g.fillText(name, w / 2, h * 0.5, w - 24); g.strokeStyle = '#77736a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); }));
  const destTex = (txt) => texCache[`fds|${txt}`] || (texCache[`fds|${txt}`] = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#f2efe2'; g.fillRect(0, 0, w, h); g.fillStyle = '#17191c'; g.font = `bold 42px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2, w - 16); g.strokeStyle = '#3a3d40'; g.lineWidth = 5; g.strokeRect(2, 2, w - 4, h - 4); }));
  const lit = (t, night, sh, key) => { const k = `${key}M`; if (sh[k]) return sh[k]; return (sh[k] = night ? new T.MeshBasicMaterial({ map: t }) : new T.MeshStandardMaterial({ map: t, roughness: 0.5 })); };
  // 車種ごとの顔。無ければ null（103・117系と客車は前の作りのまま）
  const faceOf = (look) => {
    if (look.face) return look.face;
    if (/105/.test(look.num || '')) return 'k105';
    if (look.kind === 'k113' || look.emu) return 'emu';
    if (look.kind === 'kiha') return /キハ58/.test(look.num || '') ? 'k58' : 'k40';
    return null;
  };
  const PF = { bonnet: 'ltd', kama: 'ltd', k181: 'k181', emu: 'emu', k58: 'k58', k40: 'k40', k583: 'ltd', k105: 'k105' };
  // fx＝車体の端、s＝向き（+1 で +x）
  const build = (g, look, tr, fx, s, night, M, sh) => {
    const f = faceOf(look), G = grid(f), o = new T.Group(); o.position.set(fx, 0, 0); if (s < 0) o.rotation.y = Math.PI; g.add(o);
    const mode = f === 'emu' ? look.front || 'split' : '', k = { sh: f, base: rgb(mode === 'split' ? look.band : look.body), band: rgb(look.band), low: rgb(look.body), cream: rgb('#e6d6b2'), roof: rgb('#6b7072'), mode, lower: look.lower, blue: /583/.test(look.label || ''), line: look.line ? rgb(look.line) : null };
    const mk = `face|${f}|${look.body}|${look.band}|${look.line || ''}|${mode}|${Q() ? 1 : 0}`, mm = `faceM|${mk}`; if (!sh[mm]) sh[mm] = Q() ? new T.MeshStandardMaterial({ map: faceTex(f, PF[f], k, mk), roughness: 0.36, metalness: 0.15 }) : new T.MeshLambertMaterial({ map: faceTex(f, PF[f], k, mk) });
    const m = new T.Mesh(G.g, sh[mm]); m.castShadow = m.receiveShadow = true; o.add(m);
    const at = (y, z) => frontX(f, y, z), L = (y, z, r, mt, ring) => lamp(o, at(y, z) - 0.055, y, z, r, 1, mt, ring || M.metal);
    const plate = (t, w, h, y, key, out = 0.015, tilt = 0) => { const p = new T.Mesh(planeGeo(w, h), lit(t, night, sh, key)); p.rotation.set(0, Math.PI / 2, 0); if (tilt) p.rotation.x = 0, p.rotation.z = 0; p.position.set(at(y, w / 2 * 0.9) + out, y, 0); o.add(p); box(o, 0.05, h + 0.06, w + 0.06, p.position.x - 0.032, y - h / 2 - 0.03, 0, key === 'mark' ? M.metal : M.hous); };
    const nm = String(shortName(tr) || '').replace(/[0-9０-９]+号$/, ''), dest = tr.dest || '';
    if (f === 'bonnet') {
      for (const z of [-0.92, 0.92]) { const x = at(0.55, z); lamp(o, x - 0.04, 0.7, z, 0.105, 1, M.hl, M.metal); lamp(o, x - 0.04, 0.42, z, 0.08, 1, M.tail, M.metal); }
      if (nm) plate(nameTex(nm, true), 1.02, 0.44, 0.56, 'mark', 0.1);
      const cv = new T.Mesh(cyl(0.15, 0.24, 0.32, 24), sh.bandM || (sh.bandM = mat(look.band))); cv.rotation.z = -Math.PI / 2; cv.scale.set(1, 1, 1.6); cv.position.set(at(-0.08, 0) + 0.08, -0.08, 0); o.add(cv); // 連結器のカバー
      const fh = new T.Mesh(cyl(0.115, 0.15, 0.3, 14), M.body); fh.rotation.z = -Math.PI / 2; fh.position.set(0.2, 2.58, 0); o.add(fh); box(o, 0.4, 0.14, 0.2, 0.14, 2.42, 0, M.body); lamp(o, 0.34, 2.58, 0, 0.095, 1, M.hl, M.metal);
      box(o, 1.9, 0.34, 1.9, 1.2, -0.7, 0, M.bogie);
    } else if (f === 'kama' || f === 'k583') {
      for (const z of [-1.0, 1.0]) { L(0.6, z, 0.115, M.hl); L(0.3, z, 0.085, M.tail); }
      if (nm) plate(nameTex(nm, false), 0.66, 0.38, 0.72, 'mark', 0.03);
      const fh = new T.Mesh(cyl(0.115, 0.15, 0.3, 14), M.body); fh.rotation.z = -Math.PI / 2; fh.position.set(0.06, 2.6, 0); o.add(fh); box(o, 0.4, 0.14, 0.2, 0.0, 2.45, 0, M.body); lamp(o, 0.2, 2.6, 0, 0.095, 1, M.hl, M.metal);
      box(o, 0.5, 0.25, 0.32, at(0, 0) + 0.12, -0.38, 0, M.under);
    } else if (f === 'k181') {
      for (const z of [-0.9, -0.64, 0.64, 0.9]) L(2.21, z, 0.085, M.hl); for (const z of [-1.0, 1.0]) L(0.26, z, 0.1, M.tail);
      if (nm) plate(nameTex(nm, false), 0.52, 0.36, 0.82, 'mark', 0.03);
      box(o, 0.5, 0.25, 0.32, at(0, 0) + 0.2, -0.38, 0, M.under);
    } else {
      const X0 = at(0.3, 0);
      if (f === 'emu') { for (const z of [-0.95, 0.95]) { L(0.92, z, 0.13, M.hl); L(0.4, z, 0.065, M.tail); } plate(destTex(tr.type === 'exp' || /急行/.test(tr.typeLabel || '') ? nm || '急行' : dest || '普通'), 0.78, 0.2, 2.2, 'dest', 0.02); }
      else if (f === 'k105') { for (const z of [-0.86, 0.86]) { L(0.93, z, 0.1, M.hl); L(0.42, z, 0.065, M.tail); } plate(destTex(dest || '普通'), 0.6, 0.18, 2.2, 'dest', 0.02); }
      else { const zz = f === 'k58' ? [-0.55, 0.55] : look.lower ? [0] : [-0.98, 0.98]; for (const z of zz) L(look.lower ? 2.28 : 2.24, z, 0.11, M.hl); for (const z of [-1.08, 1.08]) L(f === 'k58' ? 0.38 : 0.78, z, 0.07, M.tail);
        if (look.lower) plate(destTex(dest || '普通'), 0.5, 0.15, 0.95, 'dest', 0.03); else plate(destTex(f === 'k58' ? nm || '急行' : /快速/.test(tr.typeLabel || '') ? '快速' : dest || '普通'), f === 'k58' ? 0.72 : 0.7, 0.19, 2.22, 'dest', 0.02); }
      box(o, 0.55, 0.25, 0.32, X0 + 0.2, -0.38, 0, M.under); for (const z of [-0.95, -0.6, 0.6, 0.95]) { box(o, 0.1, 0.34, 0.08, X0 + 0.04, -0.46, z, M.under); }
      { const em = f === 'emu' || f === 'k105', pm = em ? mat('#6b7073') : mat('#454442'); box(o, 0.07, 0.2, 2.44, X0 - 0.1, -0.28, 0, pm); for (const z of [-1, 1]) { box(o, 0.07, 0.42, 0.9, X0 - 0.1, -0.68, z * 0.77, pm); box(o, 0.6, 0.5, 0.06, X0 - 0.42, -0.62, z * 1.19, pm); } box(o, 0.07, 0.12, 0.7, X0 - 0.1, -0.68, 0, pm); } // 排障器（f204 車体の下に付け、電車は灰色に）
      for (const z of [-1.2, 1.2]) box(o, 0.03, 0.7, 0.03, at(0.5, z) + 0.05, 0.1, z, M.metal); // 手すり
      for (const z of [-0.44, 0.44]) box(o, 0.03, 0.75, 0.03, at(0.5, z) + 0.04, 0.0, z, M.metal);
      for (const z of [-0.8, 0.8]) box(o, 0.14, 0.04, 0.34, X0 + 0.03, -0.14, z, M.under); // 足かけ
    }
    if (Q()) { // 乗務員の戸（細い片開き）と手すり、連結器の先・空気のホース
      if (!look.wdoor) for (const sz of [-1, 1]) { const z = sz * 1.452, x0 = -0.66, x1 = -0.12;
        for (const x of [x0, x1]) box(o, 0.016, 1.95, 0.02, x, 0.1, z, M.hous);
        box(o, x1 - x0, 0.016, 0.02, (x0 + x1) / 2, 2.05, z, M.hous); box(o, x1 - x0, 0.03, 0.05, (x0 + x1) / 2, 0.08, z, M.metal);
        box(o, 0.36, 0.56, 0.02, (x0 + x1) / 2, 1.28, z, M.metal); box(o, 0.31, 0.5, 0.026, (x0 + x1) / 2, 1.31, z, M.glass);
        for (const x of [x1 + 0.06]) box(o, 0.025, 0.85, 0.025, x, 0.35, sz * 1.485, M.metal); }
      if (f !== 'bonnet') { const X1 = at(0, 0) + 0.42; box(o, 0.16, 0.34, 0.26, X1, -0.43, 0, M.bogie); for (const z of [-0.42, 0.42]) { const x = at(0, 0.4) + 0.07; for (const d of [-0.11, 0.11]) box(o, 0.035, 0.24, 0.035, x, -0.42, z + d, M.under); box(o, 0.035, 0.035, 0.25, x, -0.45, z, M.under); } }
    }
    return true;
  };
  return { faceOf, build, len: (look) => { const f = faceOf(look); return f ? grid(f).P.reduce((a, p) => Math.max(a, p[1]), 0) : 0; } };
};
