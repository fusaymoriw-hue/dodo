'use strict';
// v15.78f189 大きな駅の駅舎（鉄筋の駅ビル）の外がわと、駅前広場
//   手本：1958年に建った新潟駅の駅ビルを写した1991年の写真（Commons の 910225新潟img017・019。白い壁、柱の間に4枚ずつならぶ窓、
//   長いひさしの下の店、屋上の大きな駅名と広告の板、たれ幕、ホームがわの窓）と、国土地理院の1974〜78年の空中写真
//   （札幌・博多・長野・米子の、長円の島のある広場と、ならんだ車。京都の車の列）。
//   京都の「2階建ての中央に8階の塔」は資料の文、階の数のほかの多くは一般の知識で未確認。店・広告・たれ幕の中身、物の数と場所は作ったもの（実在の会社名は使わない）。
window.__SW_BIRU = (K) => {
  const { T, cache, box, mat, cyl, sph, sign, signTex, canvasTex, tube, clockDisc } = K, PI = Math.PI, seed = K.seed >>> 7, FONT = '"Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif', FL = 3.3;
  const once = (k, f) => cache[k] || (cache[k] = f()), hs = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233 + seed % 97) * 43758.5453; return v - Math.floor(v); };
  const put = (P, geo, m, x, y, z, rx, rz) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; if (rz) o.rotation.z = rz; P.add(o); return o; };
  // 国鉄の主な駅（駅の配置の表がある駅）の駅ビル。壁の色・階・窓
  const SPEC = {
    仙台: { w: '#e6e2d8', f: 6, M: { win: 'ribbon', roofSign: '#1d4ed8' } }, 岡山: { w: '#dcd8cc', f: 3, M: { win: 'ribbon', roofSign: '#1d4ed8' } }, 広島: { w: '#dedacd', f: 7, M: { win: 'grid', roofSign: '#b3261f' } },
    小倉: { w: '#d8d2c2', f: 4, M: { win: 'grid', roofSign: '#1d4ed8' } }, 博多: { w: '#e4e2da', f: 8, M: { win: 'ribbon', roofSign: '#1d4ed8' } }, 新宿: { w: '#d5cfbf', f: 8, M: { win: 'grid', roofSign: '#b3261f' } },
    京都: { w: '#d9d3c4', f: 2, M: { win: 'grid', center: { w: 7, extra: 19.8, tall: true }, frame: '#d6d1c4' } }, 青森: { w: '#dcd7c8', f: 3, M: { win: 'grid', roofSign: '#1d4ed8' } }, 札幌: { w: '#c9bfa8', f: 5, M: { win: 'grid', roofSign: '#1d4ed8', roofClock: true } },
    名古屋: { w: '#cbbfa6', f: 5, M: { win: 'tall', roofClock: true, roofSign: '#1f3b66' } }, 大阪: { w: '#c4bba8', f: 4, M: { win: 'grid', roofSign: '#1f3b66' } }, 上野: { w: '#cfc6b2', f: 3, M: { win: 'tall', center: { w: 13, extra: 2.4, clock: true }, canopy: 'deep' } } };
  const spec = (name, LK, LM) => { if (LM) return { M: LM.modern, f: LM.floors || 2 }; const S = SPEC[name]; if (S) return { M: Object.assign({ canopy: 'long' }, S.M), f: S.f, w: S.w };
    const v = LK ? LK.bigVar : 0; return { f: v === 2 ? 3 : 2, M: { win: ['grid', 'grid', 'ribbon'][v], canopy: 'long', center: v === 1 ? { w: 9, extra: 2.6, clock: true } : null, roofSign: ['#1d4ed8', '#b3261f', '#1f3b66'][seed % 3] } }; };
  const height = (f) => 3.6 + (f - 1) * FL + 0.6, fy = (k) => 3.6 + (k - 2) * FL;

  // ---- 絵：1階の店の窓（品物のならぶ棚・食堂の見本・本・張り紙・カーテン）
  const SHOP = [['おみやげ', '#b3261f'], ['お食事', '#8a3a1c'], ['書籍・雑誌', '#234a72'], ['旅行案内', '#1f6a42'], ['喫茶', '#5a2f1c'], ['名産品', '#2f5a3c'], ['手荷物', '#234a72'], ['くだもの', '#b3261f']];
  const shopM = (k) => once('biruShop' + k, () => { const t = canvasTex(384, 256, (g, w, h) => { let s = 71 + k * 37; const r = () => (s = (s * 7919 + 13) % 9973) / 9973, R = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#8d8872'); l.addColorStop(1, '#3a372f'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    const C = ['#a8402f', '#d8c9a0', '#3f5f7f', '#c98a3a', '#e4dcc6', '#5f7a4f', '#7a4a38', '#b9b1a0'];
    if (k === 6) { R('#77736a', 0, 0, w, h); for (let x = 0; x < w; x += 9) { R(x % 18 ? '#cfc6ae' : '#bdb298', x, 0, 9, h); } }
    else if (k === 3) { R('#6b6a60', 0, 0, w, h); for (let i = 0; i < 6; i++) { const x = 12 + (i % 3) * 124, y = 14 + Math.floor(i / 3) * 118, c = C[i]; R('#efe9d8', x, y, 108, 104); R(c, x + 5, y + 5, 98, 58); R('#dfe7ea', x + 5, y + 5, 98, 22); for (let q = 0; q < 3; q++) R('#6b675c', x + 10, y + 72 + q * 10, 60 + r() * 26, 4); } }
    else for (let j = 0; j < 4; j++) { const y = 30 + j * 58; R('#5d5344', 0, y + 34, w, 6); for (let x = 6; x < w - 8;) { const a = k === 2 ? 7 + r() * 5 : k === 1 || k === 4 ? 26 + r() * 8 : 14 + r() * 20, b = k === 2 ? 26 + r() * 6 : k === 1 || k === 4 ? 9 + r() * 5 : 12 + r() * 18; if (k === 1 || k === 4) { g.fillStyle = '#ece8dc'; g.beginPath(); g.ellipse(x + a / 2, y + 28, a / 2, b / 2, 0, 0, 7); g.fill(); g.fillStyle = C[Math.floor(r() * 8)]; g.beginPath(); g.ellipse(x + a / 2, y + 25, a * 0.42, b * 0.44, 0, 0, 7); g.fill(); } else { R(C[Math.floor(r() * 8)], x, y + 34 - b, a, b); if (a > 18) R('#efe8d6', x + 3, y + 38 - b, a - 6, 4); } x += a + (k === 2 ? 1 : 4); } }
    g.globalAlpha = 0.16; g.fillStyle = '#dfeaf0'; g.beginPath(); g.moveTo(40, 0); g.lineTo(130, 0); g.lineTo(20, h); g.lineTo(-70, h); g.fill(); g.beginPath(); g.moveTo(250, 0); g.lineTo(280, 0); g.lineTo(170, h); g.lineTo(140, h); g.fill(); g.globalAlpha = 1; });
    t.userData.lit = k !== 6; return t; });
  const lit = (key, lines, o) => once('biru|' + key, () => { const t = signTex(lines, o); t.userData.lit = true; return t; });
  // 屋上の広告（会社の名は書かない）
  const ADS = [[['カラー', 'フィルム'], '#e2b33c', '#1f4f8a'], [['地酒', '清 酒'], '#f1ece0', '#8a1f1a'], [['家庭', '電 器'], '#b3261f', '#f6f1e4'], [['銘菓', 'おみやげに'], '#f3e7c8', '#7a2f1c'], [['百貨店', '駅前すぐ'], '#1f6a5a', '#f4f1e6'], [['温泉', '旅 館'], '#2f5f94', '#f4f1e6']];
  const adT = (i) => once('biruAd' + i, () => canvasTex(512, 224, (g, w, h) => { const [[a, b], bg, fg] = ADS[i]; g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 40px ${FONT}`; g.fillText(a, w / 2, 44); g.font = `900 ${b.length > 4 ? 78 : 100}px ${FONT}`; g.fillText(b, w / 2, 136); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20); g.globalAlpha = 0.1; g.fillStyle = '#3a3226'; for (let q = 0; q < 26; q++) g.fillRect((q * 83) % w, 0, 3, 30 + (q * 47) % 150); g.globalAlpha = 1; }));
  const nameT = (name, col) => once(`biruNm|${name}|${col}`, () => { const s = [...`${name}駅`]; return canvasTex(Math.max(640, s.length * 190), 200, (g, w, h) => { g.fillStyle = '#eceae0'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 158px ${FONT}`; const st = w / s.length; s.forEach((c, i) => g.fillText(c, st * (i + 0.5), h / 2 + 6)); g.strokeStyle = '#8d8f8a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); }); });
  const BAN = { autumn: ['秋の全国交通安全運動', '火の用心　火災予防運動'], winter: ['年末年始　輸送安全総点検', '火の用心　火災予防運動'], spring: ['春の全国交通安全運動', '新入学おめでとう'], summer: ['夏の交通事故防止運動', '海へ山へ　夏の旅'] };
  const banT = (s, col) => once(`biruBan|${s}|${col}`, () => canvasTex(96, 768, (g, w, h) => { g.fillStyle = '#f1eee4'; g.fillRect(0, 0, w, h); const c = [...s.replace('　', '')], st = Math.min(78, (h - 50) / c.length); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.min(66, st * 0.92)}px ${FONT}`; c.forEach((q, i) => g.fillText(q, w / 2, h / 2 + (i - (c.length - 1) / 2) * st)); g.fillStyle = 'rgba(70,66,56,0.18)'; for (let i = 0; i < 5; i++) g.fillRect(0, i * 170 + 40, w, 3); }));

  // ---- 駅ビル
  const front = (P, o) => {
    const { Bd, M, nF, name, zf, zb, H, wallM, winM, season, snowy, clock, tallGap = 0 } = o, hw = Bd.w / 2, dW = Bd.doorW, frM = mat(M.frame || '#e9e4d8'), zW = zf - 0.15, zc = (zf + zb) / 2, D = zb - zf;
    const sill = mat('#b8b2a7'), blind = [mat('#d2ccb8'), mat('#b9b49f')], conc = mat('#b5b0a4'), stl = mat('#6c706e'), slab = mat('#9ca3af');
    // 1つの階の窓。side＝1 はホームがわ
    const bays = (x0, x1, k, st, back) => { const s = back ? 1 : -1, z0 = back ? zb + 0.15 : zW, y = fy(k), w = x1 - x0, cx = (x0 + x1) / 2; if (w < 1.4) return; const B = (w0, h, d, x, y0, dz, m) => box(P, w0, h, d, x, y0, z0 + s * dz, m);
      const pane = (a, b, y0, h) => { const n = Math.max(1, Math.round((b - a) / 0.72)), pw = (b - a) / n; B(b - a, h, 0.04, (a + b) / 2, y0, 0.02, winM); for (let i = 0; i <= n; i++) B(i % n ? 0.05 : 0.08, h, 0.07, a + i * pw, y0, 0.05, frM); B(b - a, 0.05, 0.06, (a + b) / 2, y0 + h * 0.66, 0.05, frM); B(b - a, 0.08, 0.08, (a + b) / 2, y0 + h - 0.04, 0.05, frM);
        for (let i = 0; i < n; i++) { const q = hs(a + i * 3.1, k + (back ? 9 : 0)); if (q < 0.34) { const bh = h * (q < 0.1 ? 0.96 : 0.28 + q); B(pw - 0.1, bh, 0.02, a + (i + 0.5) * pw, y0 + h - bh - 0.04, 0.045, blind[q * 100 & 1]); } } };
      if (st === 'ribbon') { pane(x0, x1, y + 0.85, 1.6); B(w + 0.16, 0.12, 0.26, cx, y + 0.73, 0.1, sill); B(w + 0.16, 0.16, 0.3, cx, y + 2.47, 0.12, sill); return; }
      if (st === 'louver' && !back) { B(w, 2.5, 0.04, cx, y + 0.4, 0.02, winM); for (let x = x0; x <= x1 + 0.01; x += 0.5) B(0.09, 2.75, 0.32, x, y + 0.28, 0.18, frM); B(w + 0.1, 0.16, 0.36, cx, y + 0.2, 0.18, frM); B(w + 0.1, 0.16, 0.36, cx, y + 2.98, 0.18, frM); return; }
      const n = Math.max(1, Math.round(w / 3.3)), b = w / n;
      for (let i = 0; i < n; i++) { const a = x0 + i * b, m = a + b / 2;
        if (st === 'slit' && !back) { for (const e of [-0.33, 0, 0.33]) { B(0.4, 2.2, 0.04, m + e * b, y + 0.5, 0.02, winM); B(0.56, 0.08, 0.14, m + e * b, y + 0.42, 0.06, frM); } continue; }
        if (st === 'few' && !back && i > 0 && i < n - 1) { B(0.05, FL, 0.012, a, y, 0.006, sill); continue; }
        if (st === 'tall') { for (const e of [-0.25, 0.25]) { pane(m + e * b - 0.5, m + e * b + 0.5, y + 0.55, 2.15); B(1.2, 0.1, 0.18, m + e * b, y + 0.45, 0.08, sill); } continue; }
        pane(a + 0.32, a + b - 0.32, y + 0.85, 1.6); B(b - 0.5, 0.1, 0.2, m, y + 0.75, 0.09, sill); } 
      if (st === 'grid') { for (let i = 0; i <= n; i++) B(0.42, FL, 0.11, x0 + i * b, y, 0.055, wallM); B(w + 0.42, 0.5, 0.09, cx, y + 2.72, 0.045, wallM); } };
    const rx1 = M.ribs ? -0.6 : hw - 0.7, st = M.win, gap = tallGap, tq = M.tower ? (M.tower.w || 5) - 0.3 : 0, Lx = -hw + 0.7 + (M.tower && (M.tower2 || M.tower.side > 0) ? tq : 0), Rx = Math.min(rx1, hw - 0.7 - (M.tower && (M.tower2 || M.tower.side < 0) ? tq : 0));
    for (let k = 2; k <= nF; k++) { if (gap) { bays(Lx, -gap, k, st); bays(gap, Rx, k, st); } else bays(Lx, Rx, k, st); bays(-hw + 0.7, hw - 0.7, k, 'grid', true);
      for (const e of [-1, 1]) for (const zz of [0.25, 0.5, 0.75]) { const x = e * (hw + 0.15), z = zf + D * zz; box(P, 0.04, 1.4, 1.7, x + e * 0.02, fy(k) + 0.9, z, winM); for (const q of [-0.87, 0, 0.87]) box(P, 0.08, 1.4, 0.07, x + e * 0.05, fy(k) + 0.9, z + q, frM); box(P, 0.2, 0.1, 2.0, x + e * 0.08, fy(k) + 0.8, z, sill); box(P, 0.08, 0.08, 1.8, x + e * 0.05, fy(k) + 2.28, z, frM); } }
    if (M.ribs) for (let x = 0.4; x < hw; x += 0.9) box(P, 0.35, H - 3.4, 0.3, x, 3.2, zf - 0.3, frM); // 縦の凹凸の壁
    if (M.stripes) for (let k = 2; k <= nF; k++) box(P, Bd.w + 0.2, 0.45, 0.14, 0, fy(k) - 0.1, zf - 0.24, mat(M.stripes));
    if (M.band) box(P, Bd.w + 0.2, 0.62, 0.16, 0, H - 0.72, zf - 0.24, mat(M.band));
    // 屋上：ひくい手すり壁・階段の小屋・水の槽・冷やす塔・アンテナ
    const pH = 0.75, yR = H + 0.12; box(P, Bd.w + 0.3, 0.12, D + 0.3, 0, H, zc, mat(snowy ? '#e2e7ed' : '#8f8d86', 'concrete')); for (const e of [-1, 1]) { box(P, Bd.w + 0.34, pH, 0.18, 0, H, zc + e * (D / 2 + 0.08), wallM); box(P, 0.18, pH, D + 0.3, e * (hw + 0.08), H, zc, wallM); box(P, Bd.w + 0.5, 0.1, 0.3, 0, H + pH, zc + e * (D / 2 + 0.08), frM); box(P, 0.3, 0.1, D + 0.4, e * (hw + 0.08), H + pH, zc, frM); }
    if (!M.step) { const sx = seed & 1 ? 1 : -1, zp = zb - 3.2; box(P, 5.4, 2.7, 3.6, sx * hw * 0.36, yR, zp, wallM); box(P, 5.8, 0.16, 4, sx * hw * 0.36, yR + 2.7, zp, frM); box(P, 0.9, 1.95, 0.05, sx * (hw * 0.36 - 1.1), yR, zp - 1.82, mat('#6b7a78')); box(P, 1.3, 0.7, 0.05, sx * (hw * 0.36 + 1.1), yR + 1.1, zp - 1.82, winM);
      for (const e of [-0.8, 0.8]) for (const f of [-0.8, 0.8]) box(P, 0.12, 1.1, 0.12, -sx * hw * 0.53 + e, yR, zp + f, stl); box(P, 2.2, 0.12, 2.2, -sx * hw * 0.53, yR + 1.1, zp, stl); put(P, cyl(1.05, 1.05, 1.9, 18), mat('#c9ccc4'), -sx * hw * 0.53, yR + 2.17, zp); put(P, cyl(0.2, 1.08, 0.3, 18), mat('#b5b9b2'), -sx * hw * 0.53, yR + 3.27, zp);
      put(P, cyl(0.85, 1.0, 1.5, 16), mat('#7f9698'), -sx * hw * 0.77, yR + 0.75, zp); put(P, cyl(0.6, 0.6, 0.3, 16), stl, -sx * hw * 0.77, yR + 1.6, zp);
      const ax = sx * (hw * 0.36 + 1.9); box(P, 0.06, 4.6, 0.06, ax, yR + 2.8, zp, stl); for (let i = 0; i < 5; i++) box(P, 1.5 - i * 0.16, 0.03, 0.03, ax, yR + 5.4 + i * 0.34, zp, stl); }
    // 塔屋・段ちがい・中央の高い部分
    for (const sd of M.tower ? (M.tower2 ? [M.tower.side, -M.tower.side] : [M.tower.side]) : []) { const t = M.tower, tw = t.w || 5, tx = -sd * (hw - tw / 2), th = H + t.extra, tM = t.white ? mat('#f4f1ea', 'stucco') : wallM;
      box(P, tw, th - 4.15, 7, tx, 4.15, zf + 3.2, tM); box(P, tw + 0.3, 0.3, 7.3, tx, th, zf + 3.2, frM); for (let k = 2; fy(k) + 2.4 < th; k++) { box(P, Math.min(1.4, tw - 1.4), 1.3, 0.05, tx, fy(k) + 0.9, zf - 0.32, winM); box(P, Math.min(1.6, tw - 1.2), 0.1, 0.16, tx, fy(k) + 0.8, zf - 0.36, sill); if (t.sign && fy(k + 1) + 2.4 > th - 6.2) break; }
      if (t.sign) sign(P, signTex([`${name}駅`], { bg: '#ffffff', fg: '#1e3a8a', border: '#1e3a8a', w: 192, h: 640 }), Math.min(1.6, tw - 1.4), 5.3, tx, th - 3.4, zf - 0.38, PI); }
    if (M.step) { const sw = M.step.w || hw, sx = -M.step.side * (hw - sw / 2), ex = M.step.floors * FL; box(P, sw, ex, D + 0.3, sx, H, zc, wallM); box(P, sw + 0.3, 0.3, D + 0.6, sx, H + ex, zc, frM); for (let k = nF + 1; k <= nF + M.step.floors; k++) bays(sx - sw / 2 + 0.7, sx + sw / 2 - 0.7, k, M.win === 'few' ? 'few' : 'ribbon'); }
    const C = M.center, tyS = (x) => H + (M.step && x * M.step.side < 0 ? M.step.floors * FL : 0);
    if (C) { const cw = C.w || 10, cd = C.tall ? 6 : 7; box(P, cw, C.extra + 0.1, cd, 0, H - 0.1, zf + cd / 2 - 0.2, wallM); box(P, cw + 0.3, 0.3, cd + 0.3, 0, H + C.extra, zf + cd / 2 - 0.2, frM);
      if (C.tall) { for (let y = H + 2.6; y < H + C.extra - 2; y += FL) for (const e of [-1, 0, 1]) { box(P, 1.3, 1.6, 0.05, e * 2.1, y, zf - 0.22, winM); box(P, 1.5, 0.1, 0.16, e * 2.1, y - 0.1, zf - 0.26, sill); box(P, 0.06, 1.6, 0.07, e * 2.1, y, zf - 0.25, frM); for (const s of [-1, 1]) box(P, 0.05, 1.6, 1.3, s * (cw / 2 + 0.02), y, zf + cd / 2 - 0.2 + e * 1.9, winM); } }
      const nw = Math.min(cw - (C.clock ? 3.4 : 1.4), 8), nh = Math.min(nw / 4, (C.tall ? 2.2 : C.extra) * 0.7), cy = C.tall ? H + 1.3 : H + C.extra / 2; sign(P, nameT(name, '#1f3b66'), nw, nh, C.clock ? -1.2 : 0, cy, zf - 0.23, PI);
      if (C.clock && clock) { const r = Math.min(0.85, C.extra * 0.32), cx = cw / 2 - 1.3; put(P, cyl(r + 0.1, r + 0.1, 0.1, 24), mat('#1f2937'), cx, cy, zf - 0.22, PI / 2); clockDisc(P, clock, r * 0.96, cx, cy, zf - 0.29); } }
    // 屋上の駅名と広告の板（鉄骨の足つき）
    const board = (t, w, h, x, y0) => { const z = zf + 1.0; for (let q = -w / 2 + 0.4; q <= w / 2 - 0.3; q += Math.max(1.4, (w - 0.8) / 4)) { box(P, 0.1, h + 0.9, 0.1, x + q, y0, z + 0.12, stl); const s = put(P, cyl(0.04, 0.04, Math.hypot(h + 0.6, 1.7), 6), stl, x + q, y0 + (h + 0.6) / 2, z + 0.98, -Math.atan2(1.7, h + 0.6)); s.castShadow = true; } box(P, w + 0.1, h + 0.1, 0.1, x, y0 + 0.85, z + 0.03, stl); sign(P, t, w, h, x, y0 + 0.9 + h / 2, z - 0.04, PI); };
    let used = [];
    if (!C && M.roofSign) { const n = [...`${name}駅`].length, sh = 1.75, sw = Math.min(12, Math.max(6.6, n * 1.85)), sx = M.signX ? -M.signX * hw : 0, y0 = tyS(sx); board(nameT(name, M.roofSign), sw, sh, sx, y0); used.push([sx - sw / 2, sx + sw / 2]);
      if (M.roofClock && clock) { put(P, cyl(1.02, 1.02, 0.12, 24), mat('#1f2937'), sx + sw / 2 + 1.5, y0 + 1.8, zf + 1.0, PI / 2); clockDisc(P, clock, 0.94, sx + sw / 2 + 1.5, y0 + 1.8, zf + 0.92); box(P, 0.16, 1.2, 0.16, sx + sw / 2 + 1.5, y0, zf + 1.05, stl); used.push([sx + sw / 2, sx + sw / 2 + 2.7]); } }
    else if (C) used.push([-C.w / 2, C.w / 2]); else if (!M.tower || !M.tower.sign) sign(P, nameT(name, '#1f3b66'), 6, 1.4, 0, H - 0.4, zf - 0.34, PI);
    if (M.tower) for (const sd of M.tower2 ? [1, -1] : [M.tower.side]) { const x = -sd * (hw - (M.tower.w || 5) / 2); used.push([x - 3, x + 3]); }
    if (M.step) used.push([-hw, hw].map((x) => (x * M.step.side < 0 ? x : 0)).sort((a, b) => a - b));
    { const w = 5.2; [-1, 1].forEach((e, i) => { const x = e * (hw - 3.4); if (nF < 3 && i === (seed & 1) || used.some(([a, b]) => x + w / 2 > a && x - w / 2 < b)) return; board(adT((seed + i * 2 + 1) % ADS.length), w, 2.25, x, H); }); }
    // たれ幕：2階から上の柱に
    { const B = BAN[season] || BAN.autumn, z = zf - 0.36, L = Math.min(6.4, H - 4.3); if (nF >= 3 && M.win !== 'ribbon' && M.win !== 'louver') { const n = Math.max(1, Math.round((hw * 2 - 1.4) / 3.3)), b = (hw * 2 - 1.4) / n; [[1, 0, '#b3261f'], [2, 1, '#20303f']].forEach(([i, k, c]) => { const x = (seed & 2 ? 1 : -1) * (hw - 0.7 - i * b); if (M.ribs && x > 0) return; box(P, 1.0, 0.06, 0.1, x, H - 0.5, z, stl); sign(P, banT(B[k], c), 0.86, L, x, H - 0.55 - L / 2, z - 0.02, PI); }); }
      else if (nF > 1) { const s = B[seed & 1], w = 7.2; sign(P, once(`biruYo|${s}`, () => canvasTex(1024, 104, (g, W, h) => { g.fillStyle = '#f1eee4'; g.fillRect(0, 0, W, h); g.fillStyle = '#b3261f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 74px ${FONT}`; g.fillText(s, W / 2, h / 2 + 4); })), w, 0.72, (seed & 4 ? 1 : -1) * (hw - w / 2 - 1.2 - (M.tower ? 4 : 0)), M.win === 'louver' ? 7.12 : 6.74, zf - 0.42, PI); } }
    // 1階：店の窓
    { const n = Math.floor((hw - dW / 2 - 1.5) / 3.3), b = (hw - dW / 2 - 1.5) / n; for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const x = e * (dW / 2 + 1.5 + (i + 0.5) * b), k = (seed + i * 3 + (e > 0 ? 5 : 0)) % SHOP.length, z = zW, w = b - 0.5; const s = SHOP[k];
        sign(P, shopM(k), w, 1.72, x, 1.36, z - 0.03, PI); box(P, w + 0.16, 0.5, 0.14, x, 0, z - 0.07, conc); for (let q = 0; q <= 2; q++) box(P, 0.06, 1.78, 0.08, x + (q - 1) * w / 2, 0.5, z - 0.06, stl); box(P, w + 0.06, 0.06, 0.08, x, 2.2, z - 0.06, stl);
        sign(P, lit('sh' + k, [{ text: s[0], size: 74 }], { bg: '#efece0', fg: s[1], w: 512, h: 104 }), w, 0.5, x, 2.56, z - 0.16, PI); box(P, w + 0.06, 0.56, 0.14, x, 2.28, z - 0.075, stl); }
      for (const e of [-1, 1]) for (let i = 0; i <= n; i++) box(P, 0.42, 3.05, 0.12, e * (dW / 2 + 1.5 + i * b), 0, zW - 0.06, wallM); }
    // ひさし：駅ビルのはしからはしまで。鼻先に字、下に蛍光灯
    const thick = M.canopy === 'thick', deep = M.canopy === 'deep' || thick, full = !deep || thick, cl = full ? Bd.w + 1.0 : dW + 11, cd = o.depth || 4.0, cy = 3.08, th = thick ? 0.85 : 0.5, cM = mat(M.canopyColor || '#dedacd'); box(P, cl, 0.2, cd, 0, cy + th - 0.2, zf - 0.15 - cd / 2, mat(snowy ? '#e2e7ed' : '#a5a298', 'concrete')); box(P, cl, th, 0.12, 0, cy, zf - 0.15 - cd, cM); for (const e of [-1, 1]) box(P, 0.12, th, cd, e * (cl / 2 - 0.06), cy, zf - 0.15 - cd / 2, cM); box(P, cl - 0.2, 0.04, cd - 0.1, 0, cy + th - 0.25, zf - 0.15 - cd / 2, once('biruNoki', () => new T.MeshStandardMaterial({ color: '#d9d6ca', roughness: 0.9, emissive: '#4a4740', emissiveIntensity: 0.55 })));
    for (let x = dW / 2 + 1.6; x < cl / 2 - 0.4; x += (cl / 2 - 0.9 - dW / 2 - 1.6) / (full ? 2 : 1) - 0.01) for (const e of [-1, 1]) put(P, cyl(0.11, 0.11, cy, 12), mat('#c9c6ba'), e * x, cy / 2, zf - cd + 0.35);
    for (let x = -cl / 2 + 2.4; x <= cl / 2 - 2.3; x += (cl - 4.8) / Math.round((cl - 4.8) / 4.4)) tube(x, cy + th - 0.28, zf - 0.2 - cd / 2, 1.5, 3.4);
    if (full && !thick) { const T3 = [[-1, ['みどりの窓口'], '#1f6a42'], [1, ['お食事・おみやげ'], '#b3261f'], [0, ['日 本 国 有 鉄 道'], '#1f3b66']]; for (const [e, t, c] of T3) sign(P, lit('fa' + t[0], [{ text: t[0], size: 72 }], { bg: '#f1eee2', fg: c, w: 768, h: 90 }), e ? 4.2 : 5.4, e ? 0.42 : 0.46, e * (cl / 2 - 5.2), cy + 0.25, zf - 0.23 - cd, PI); }
  };

  // ---- 駅前広場。+x がわ＝バスのりばの島、−x がわ＝長円の植えこみの島・タクシー・止まっている車
  const plaza = (P, R, o) => {
    const { EP, carQ, treeQ, bush, person, crew, look, snowy, name, clock, lampM, pools } = o, zN = R.z0, zF = R.z1, W = R.x1, kerb = mat('#c4bfb2'), stl = mat('#7f8583'), wh = mat('#e4e2d8');
    const wz = zF - 4.8; // 歩道のはし
    if (!snowy) { const ln = []; for (let z = zN + 0.7; z < wz - 0.5; z += 1.1) ln.push([-2.1, 2.1, z, z + 0.5]); for (let i = 0; i <= 4; i++) ln.push([R.x0 + 0.5, R.x0 + 5.2, zN + 1.5 + i * 2.7, zN + 1.62 + i * 2.7]); ln.push([4.8, W - 1, zN + 3.9, zN + 4.02]); for (let i = 0; i < 4; i++) { const a = -W + 7 + i * 4.8; if (a + 4.6 < -3) { ln.push([a, a + 0.12, wz - 2.3, wz - 0.4]); ln.push([a, a + 4.8, wz - 2.42, wz - 2.3]); } } EP.pave(P, [R.x0, R.x1, zN, wz], false, ln); }
    box(P, R.x1 - R.x0, 0.03, zF - wz + 0.6, 0, 0, (wz + zF + 0.6) / 2, snowy ? mat('#cfd5dd') : mat('#aca696', 'tile')); box(P, R.x1 - R.x0, 0.05, 0.22, 0, 0, wz - 0.02, kerb);
    const isle = (cx, cz, rx, rz, h, m) => { const c = put(P, cyl(1, 1, h, 40), m, cx, h / 2, cz); c.scale.set(rx, 1, rz); return c; };
    // 長円の島
    const ix0 = -W + 6.6, ix1 = -3.4, cx = (ix0 + ix1) / 2, rx = (ix1 - ix0) / 2, cz = zN + 7.2, rz = 3.3; isle(cx, cz, rx, rz, 0.2, kerb); isle(cx, cz, rx - 0.25, rz - 0.25, 0.27, mat(snowy ? '#dfe4ea' : '#6f7f50'));
    if (name === '岡山') { put(P, cyl(1.9, 2.0, 0.62, 28), mat('#b9b3a4'), cx, 0.5, cz); put(P, cyl(1.7, 1.7, 0.04, 28), mat('#6f97a3'), cx, 0.8, cz); const jet = once('biruJet', () => new T.MeshStandardMaterial({ color: '#eef5f7', roughness: 0.4, transparent: true, opacity: 0.6 })); for (let i = 0; i < 11; i++) { const a = -1.25 + i * 0.25; let p = [0, 0]; for (let q = 1; q <= 5; q++) { const t = q / 5, x = Math.sin(a) * 1.55 * t, y = Math.cos(a) * 2.6 * t - 1.0 * t * t * (0.4 + Math.abs(a)), l = Math.hypot(x - p[0], y - p[1]); put(P, cyl(0.02 + t * 0.03, 0.02 + t * 0.025, l, 5), jet, cx + (x + p[0]) / 2, 0.8 + (y + p[1]) / 2, cz, 0, -Math.atan2(x - p[0], y - p[1])); p = [x, y]; } } } // 1975年に置かれた噴水（資料の文。形は作ったもの）
    else { treeQ(P, cx - rx * 0.45, cz, look, 0.25); treeQ(P, cx + rx * 0.5, cz + 0.3, look, 0.25);
      box(P, 0.9, 0.5, 0.9, cx, 0.25, cz, mat('#a39d90')); box(P, 0.2, 3.6, 0.2, cx, 0.7, cz, wh); box(P, 0.95, 0.95, 0.5, cx, 4.2, cz, wh); if (clock) for (const s of [-1, 1]) sign(P, clock, 0.78, 0.78, cx, 4.675, cz + s * 0.26, s > 0 ? 0 : PI); }
    if (!snowy) for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; bush(cx + Math.cos(a) * (rx - 0.9), cz + Math.sin(a) * (rz - 0.8), 0.2); }
    // 止まっている車とタクシー
    const CC = ['#d8d4c8', '#7d8f9c', '#8c3b30', '#e6e4dc', '#5f7a5c', '#3d4a5a', '#c9b98a']; for (let i = 0; i < 4; i++) if (hs(i, 3) < 0.86) carQ(P, R.x0 + 2.8 + hs(i, 7) * 0.3, zN + 2.9 + i * 2.7, i % 3 === 1 ? PI : 0, CC[Math.floor(hs(i, 5) * 7)], 'car');
    const tx = ['#d79a2b', '#1f2937', '#e7e0cc', '#3f6b4f']; for (let i = 0; i < 4; i++) { const x = -W + 9.4 + i * 4.8; if (x < -5) carQ(P, x, wz - 1.35, PI, tx[(i + seed) % 4], 'taxi'); }
    const pole = (x, z, t, c, s) => { box(P, 0.07, 2.08, 0.07, x, 0, z, stl); put(P, cyl(0.24, 0.26, 0.1, 14), mat('#8d897d'), x, 0.05, z); sign(P, signTex(t, { bg: c, fg: '#f6f3e8', w: 256, h: 144 }), 0.72, 0.42, x, 2.3, z, s, true); };
    pole(-6.6, wz + 0.45, ['タクシー', { text: 'のりば', size: 34 }], '#b3261f', PI);
    // バスのりばの島と屋根
    const bx0 = 5.2, bx1 = W - 1.6, bc = (bx0 + bx1) / 2, bl = bx1 - bx0, bz = zN + 8.9, sL = bl - 2.4, roof = snowy ? mat('#e2e7ed') : mat('#d3d6d0', 'corrugated'); box(P, bl, 0.16, 2.0, bc, 0, bz, kerb); box(P, bl - 0.3, 0.02, 1.7, bc, 0.16, bz, mat(snowy ? '#cfd5dd' : '#aca696', 'tile'));
    for (let i = 0; i <= 4; i++) { const x = bc - sL / 2 + 0.4 + i * (sL - 0.8) / 4; put(P, cyl(0.06, 0.06, 2.55, 10), wh, x, 1.43, bz); box(P, 0.07, 0.07, 2.2, x, 2.62, bz, wh); } box(P, sL, 0.08, 2.7, bc, 2.7, bz, roof); for (const e of [-1, 1]) box(P, sL, 0.16, 0.05, bc, 2.62, bz + e * 1.35, mat('#5f7f8d')); for (const e of [-0.25, 0.25]) tube(bc + e * sL, 2.63, bz, 1.4, 3.0);
    for (let i = 0; i < 2; i++) { const x = bc + (i ? 1 : -1) * sL * 0.25; sign(P, signTex([{ text: `${i + 1} ばんのりば`, size: 44 }], { bg: '#1d4f8f', fg: '#f6f3e8', w: 384, h: 84 }), 1.7, 0.37, x, 2.36, bz - 0.95, PI, true); box(P, 1.5, 0.05, 0.36, x + 1.4, 0.58, bz + 0.1, mat('#8a5f3a')); for (const e of [-0.6, 0.6]) box(P, 0.06, 0.42, 0.3, x + 1.4 + e, 0.17, bz + 0.1, stl); box(P, 0.08, 1.9, 0.08, x - 1.5, 0.17, bz - 0.7, stl); sign(P, signTex([{ text: '時 刻 表', size: 30 }, { text: '──────', size: 22 }, { text: '──────', size: 22 }, { text: '──────', size: 22 }], { bg: '#f1eee2', fg: '#2b3440', w: 160, h: 224 }), 0.5, 0.7, x - 1.5, 1.6, bz - 0.76, PI, true); }
    carQ(P, bc + 0.6, bz - 2.75, PI, '#efe7d2', 'bus'); carQ(P, bc - 1.6, bz + 2.85, 0, '#e9e4d6', 'bus');
    if (person) [[bc - 3.2, -0.15, 2.9, '#5b4a3a'], [bc - 2.3, 0.1, 3.4, '#8a5a4a'], [bc + 2.8, -0.2, 2.6, '#3f4f5f'], [-W + 11.6, wz + 0.9 - bz, 0.4, '#2a3550']].forEach(([x, dz, r, c]) => { const g = person(P, x, bz + dz, r, { body: c }); if (dz < 0.5) g.position.y += 0.17; if (crew) crew.push(g); });
    // 街灯：角ばったかさの水銀灯（新潟の写真の形）
    for (const [x, z] of [[-3.0, zN + 2.2], [3.4, zN + 2.2], [W - 1.0, wz + 1.0], [-W + 1.0, wz + 1.0]]) { put(P, cyl(0.06, 0.1, 5.4, 10), stl, x, 2.7, z); box(P, 0.05, 0.05, 1.1, x, 5.3, z + 0.45, stl); put(P, cyl(0.07, 0.36, 0.34, 4), stl, x, 5.24, z + 0.95).rotation.y = PI / 4; put(P, cyl(0.2, 0.15, 0.1, 4), lampM, x, 5.03, z + 0.95).rotation.y = PI / 4; if (pools) pools.push({ x, y: 0.02, z: z + 0.95, w: 9, d: 9 }); }
    // 電話ボックスと丸ポスト（歩道のはし）
    const px = W - 3.2, pz = zF - 1.6, fM = mat('#e9e4d8'); for (const a of [-0.45, 0.45]) for (const b of [-0.45, 0.45]) box(P, 0.07, 2.2, 0.07, px + a, 0, pz + b, fM); box(P, 1.0, 0.14, 1.0, px, 2.2, pz, mat('#a5241c')); box(P, 0.92, 0.25, 0.92, px, 0.02, pz, fM); const gl = cache.boothGlass || (cache.boothGlass = new T.MeshStandardMaterial({ color: '#cfe3ea', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22 })), gp = put(P, new T.BoxGeometry(0.86, 1.9, 0.86), gl, px, 1.2, pz); gp.userData.keep = true; box(P, 0.28, 0.32, 0.22, px, 1.1, pz + 0.3, mat('#d9b02c'));
    sign(P, signTex(['電 話'], { bg: '#f1eee2', fg: '#a5241c', w: 256, h: 64 }), 0.8, 0.13, px, 2.27, pz - 0.51, PI, true); const pm = mat('#b3261f'); put(P, cyl(0.2, 0.2, 1.12, 16), pm, px - 2.0, 0.6, pz); put(P, sph(0.23, 14, 6, PI / 2), pm, px - 2.0, 1.15, pz); put(P, cyl(0.24, 0.24, 0.06, 16), mat('#2a2522'), px - 2.0, 0.05, pz); box(P, 0.2, 0.03, 0.02, px - 2.0, 0.95, pz - 0.205, mat('#1c1917'));
  };
  return { spec, height, front, plaza };
};
