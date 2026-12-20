// v15.78f46 駅ウォーク3Dの町の建物（団地・ビル・名所・家）。station_walk3d.js が 500KB に近づいたので分けた。
window.__SW_BLDG = (K) => {
  const { G, PAGODA_RE, REGION_LOOK, T, box, boxGeo, cyl, putRoof, rideMats, tree, rnd, LM_CLEAR } = K;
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
      for (let f = 0; f < fl; f++) { const y = Y0 + 0.7 + f * FH;
        if (front) { bx(w - 0.3, 0.14, 1.1, x, y, fz - tw * 0.55, M.conc, '#c9c4b7'); bx(w - 0.3, 1.0, 0.1, x, y + 0.14, fz - tw * 1.1, M.wallP, '#e6e1d5'); // ベランダの床と手すり壁
          for (let k = 0; k <= n; k++) bx(0.1, FH - 0.2, 1.1, x - w / 2 + 0.15 + k * (w - 0.3) / n, y, fz - tw * 0.55, M.wallP, '#d6d1c4'); // 仕切り
          for (let k = 0; k < n; k++) { const ux = x - w / 2 + (k + 0.5) * uw; bx(uw * 0.62, 1.9, 0.04, ux - uw * 0.1, y + 0.2, fz - tw * 0.03, gl(), '#5e6e7d'); bx(uw * 0.22, 0.9, 0.04, ux + uw * 0.33, y + 1.0, fz - tw * 0.03, gl(), '#5e6e7d');
            if (!NT && rnd() < 0.3) bx(uw * 0.5, 0.55, 0.03, ux, y + 1.25, fz - tw * 0.85, M.vc, pick(['#f2f2ee', '#d7e3ee', '#e8d6c6', '#cfd8c0', '#f0e6b8'])); } } // 洗濯物
        else { bx(w - 0.3, 0.14, 1.4, x, y, fz - tw * 0.7, M.conc, '#c9c4b7'); bx(w - 0.3, 1.05, 0.12, x, y + 0.14, fz - tw * 1.4, M.wallP, '#e6e1d5'); // 廊下
          for (let k = 0; k < n; k++) { const ux = x - w / 2 + (k + 0.5) * uw; bx(0.85, 1.9, 0.05, ux - uw * 0.25, y + 0.14, fz - tw * 0.03, M.vc, pick(['#7a8a96', '#8a7a68', '#6b7d6b'])); bx(1.2, 0.8, 0.04, ux + uw * 0.15, y + 1.0, fz - tw * 0.03, gl(), '#5e6e7d'); } } }
      bx(w + 0.1, 0.5, d + 0.1, x, Y0 + h - 0.1, z, M.wallP, '#d2cdc0'); // 屋上の手すり壁
      if (rnd() < 0.6) bx(3.2, 2.4, 2.6, x + (rnd() - 0.5) * w * 0.5, Y0 + h + 0.4, z, M.wallP, '#c9c5bb'); // 高架水槽
      bx(0.06, 1.4, 1.0, x + w / 2 + 0.03, Y0 + h - 2.2, z, M.vc, '#2e5aa8'); // 号棟の番号（妻の青い板）
      return w; }
    if (type === 'zakkyo') { const fl = 3 + Math.floor(rnd() * (R.urban > 0.75 ? 5 : 3)), FH = 3.1; w = 7 + rnd() * 4; d = 10; h = fl * FH;
      const fc = pick(['#b9a48a', '#d3c7b0', '#a7a9a3', '#c9b9a0', '#9fa89a', '#c4a99a', '#e0dccf']), b = bx(w, h, d, x, Y0, z, M.tileW || M.wallP, fc); b.castShadow = b.receiveShadow = true;
      const fz = z - tw * d / 2, k = w > 9 ? 3 : 2, ww = (w - 1.2) / k - 0.4;
      for (let f = 1; f < fl; f++) { const y = Y0 + f * FH + 0.85; for (let q = 0; q < k; q++) { const wx = x - w / 2 + 0.6 + (q + 0.5) * (w - 1.2) / k; bx(ww + 0.14, 1.45, 0.06, wx, y - 0.07, fz - tw * 0.02, G, '#9a9d9f'); bx(ww, 1.3, 0.05, wx, y, fz - tw * 0.05, gl(), '#5d6e7e'); } }
      const sc = pick(['#f3efe4', '#1e3a8a', '#b91c1c', '#f5c400', '#14532d', '#fafafa', '#ea580c']); bx(w - 0.3, 0.8, 0.12, x, Y0 + 2.75, fz - tw * 0.1, NT && rnd() < 0.7 ? M.lit : M.vc, sc); // 1階の看板
      const op = NT ? rnd() < 0.5 : rnd() < 0.8; bx(w - 0.6, 2.3, 0.05, x, Y0 + 0.2, fz - tw * 0.04, op ? (NT ? M.lit : G) : M.vc, op ? '#4b5a66' : '#a3a6a8');
      const am = new T.Mesh(boxGeo(w - 0.3, 0.06, 1.2), M.vc); am.position.set(x, Y0 + 2.55, fz - tw * 0.6); am.rotation.x = -tw * 0.35; am.userData.col = pick(['#c2410c', '#1d4ed8', '#15803d', '#b91c1c', '#a16207']); g.add(am); // テントの庇
      if (rnd() < 0.55) { const sh = Math.min(h - 4, 3 + rnd() * 5); bx(0.28, sh, 0.9, x + (rnd() < 0.5 ? -1 : 1) * (w / 2 - 0.4), Y0 + 3.4, fz - tw * 0.55, NT && rnd() < 0.7 ? M.lit : M.vc, pick(['#dc2626', '#f5c400', '#1d4ed8', '#fafafa', '#16a34a'])); } // 袖看板
      bx(w + 0.1, 0.4, d + 0.1, x, Y0 + h - 0.05, z, M.wallP, '#cfcac0');
      if (rnd() < 0.35) { const bw = w * (0.6 + rnd() * 0.3); for (const sd of [-1, 1]) bx(0.12, 1.2, 0.12, x + sd * bw * 0.4, Y0 + h, z, M.vc, '#6b6b6b'); bx(bw, 2.0, 0.15, x, Y0 + h + 1.1, z - tw * 0.1, NT && rnd() < 0.5 ? M.lit : M.vc, pick(['#f5c400', '#b91c1c', '#fafafa', '#1e3a8a'])); } // 屋上の広告塔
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
  const bigPlace = (g, vb, q, x, zc, s, R, pick) => { const M = rideMats(), n0 = g.children.length, NT = R.night, d0 = Math.max(22, q.d), L = Math.max(20, Math.min(q.len, 140)), DP = Math.max(16, Math.min(q.dep, 150));
    const zAt = (dd) => zc + s * (d0 + dd), G = M.glass || M.vc, gl = () => (NT && rnd() < 0.5 ? M.lit : G);
    const block = (w, h, dp, cx2, dd, wall, fl) => { const z = zAt(dd); vb(w, h, dp, cx2, -1.0, z, wall, true); const fz = z - s * (dp / 2 + 0.03); for (let f = 0; f < fl; f++) { const y = -1.0 + 1.0 + f * (h - 1.2) / fl; const m = box(g, w - 1.2, 1.35, 0.05, cx2, y, fz, gl()); m.userData.col = '#55687a'; } vb(w + 0.2, 0.5, dp + 0.2, cx2, h - 1.1, z, '#cfcbc0'); return z; };
    if (q.kd === 'S' || q.kd === 'U') {
      if (q.kd === 'S') { const yd = Math.min(DP * 0.55, 70), yl = Math.min(L, 110); vb(yl, 0.12, yd, x, -1.08, zAt(yd / 2), '#b9a27a'); // 校庭（土）
        for (let px = x - yl / 2; px <= x + yl / 2; px += 4) vb(0.08, 2.6, 0.08, px, -1.0, zAt(0.5), '#5d6266'); vb(yl, 2.4, 0.03, x, -0.9, zAt(0.5), '#4a5258'); // 金網のフェンス
        for (const gx of [x - yl / 2 + 6, x + yl / 2 - 6]) { vb(0.1, 2.4, 0.1, gx, -1.0, zAt(yd * 0.5 - 3.5), '#e8e8e8'); vb(0.1, 2.4, 0.1, gx, -1.0, zAt(yd * 0.5 + 3.5), '#e8e8e8'); vb(0.1, 0.1, 7, gx, 1.4, zAt(yd * 0.5), '#e8e8e8'); } // サッカーのゴール
        const bw = Math.min(L * 0.85, 75), zb = block(bw, 13.2, 11, x - L * 0.05, yd + 8, '#ecebe4', 4); // 4階の校舎
        vb(2.0, 2.0, 0.1, x - L * 0.05, 9.6, zb - s * 5.6, '#f8f8f4'); vb(1.4, 1.4, 0.12, x - L * 0.05, 9.9, zb - s * 5.62, '#2b2b2b'); // 時計
        const gx = x + Math.min(L / 2 - 14, bw / 2 + 4), gz = zAt(yd + 30); vb(26, 8, 20, gx, -1.0, gz, '#d9d4c8', true); const rf = box(g, 26.4, 1.2, 21, gx, 6.6, gz, M.vc); rf.userData.col = '#6b7d86'; rf.scale.y = 1; // 体育館
        for (let tx = x - yl / 2 + 3; tx < x + yl / 2; tx += 9) tree(g, vb, tx, zAt(1.5 + rnd()), R, pick, 'broad'); } // 校庭のまわりの桜
      else { const nb = 2 + Math.floor(rnd() * 3); for (let k = 0; k < nb; k++) block(24 + rnd() * 16, 12 + rnd() * 10, 14, x - L / 2 + (k + 0.5) * L / nb, 10 + rnd() * Math.min(40, DP * 0.5), pick(['#d8d2c4', '#c9b8a4', '#e4e0d6', '#b9b2a6']), 4 + Math.floor(rnd() * 2));
        for (let k = 0; k < 6; k++) tree(g, vb, x - L / 2 + rnd() * L, zAt(2 + rnd() * 8), R, pick, 'broad'); } }
    else if (q.kd === 'H') { const bw = Math.min(L * 0.8, 55), z = block(bw, 19, 15, x, Math.min(20, DP * 0.3) + 8, '#efe9dc', 6); vb(bw * 0.4, 4, 9, x - bw * 0.2, 18, z, '#e4ddcc');
      const sg = vb(bw * 0.45, 2.2, 0.15, x, 19.6, z - s * 7.6, NT ? '#f2f2f2' : '#1f4f8f'); if (NT) sg.material = M.lit; vb(L * 0.8, 0.12, Math.min(18, DP * 0.3), x, -1.08, zAt(Math.min(18, DP * 0.3) / 2 + 1), '#7a7a76'); } // 病院（看板と駐車場）
    else if (q.kd === 'C') { const cl = Math.min(L, 70), cd = Math.min(DP, 45); vb(cl, 0.15, cd, x, -1.08, zAt(cd / 2), '#a39e92'); let nGr = 0; // 墓地：灰色の墓石の列
      for (let zz = 2; zz < cd - 1 && nGr < 170; zz += 2.6) for (let xx = -cl / 2 + 1; xx < cl / 2 - 1 && nGr < 170; xx += 1.9 + rnd() * 0.5) { if (rnd() < 0.12) continue; const h = 0.9 + rnd() * 0.5, c = pick(['#8d8c88', '#9a9893', '#6f6e6b', '#b0aea8', '#7d7b77']); vb(0.9, 0.3, 0.8, x + xx, -1.0, zAt(zz), '#b5b0a5'); vb(0.42, h, 0.36, x + xx, -0.7, zAt(zz), c); nGr++; }
      for (let k = 0; k < 4; k++) tree(g, vb, x - cl / 2 + rnd() * cl, zAt(cd + 2 + rnd() * 5), R, pick, rnd() < 0.5 ? 'cedar' : 'pine'); }
    else if (q.kd === 'D') { const fl = Math.min(L, 120), fd = Math.min(DP, 90); vb(fl, 0.12, fd, x, -1.08, zAt(fd / 2 + 4), '#5f8a42'); // 競技場：芝・スタンド・照明塔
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
  const house = (g, vb, x, z, R, pick, tall, dense, shop) => { if (LM_CLEAR.length && LM_CLEAR.some((c) => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1)) return 0; const n0 = g.children.length, ww = houseIn(g, vb, x, z, R, pick, tall, dense, shop); for (let k = n0; k < g.children.length; k++) { g.children[k].userData.lx = x; g.children[k].userData.lz = z; } return ww; };
  const houseIn = (g, vb, x, z, R, pick, tall, dense, shop) => {
    const RL = REGION_LOOK[R.region] || REGION_LOOK.mild, M = rideMats();
    if (tall) return bldg(g, x, z, R, pick, M);
    // v15.74z18 家の形を作り直し：基礎・軒天と鼻隠し・アルミサッシの窓・雨戸と戸袋・霧除け庇・掃き出し窓と縁側・2階のベランダと物干し・玄関の庇・部分二階
    const w = shop ? 5.4 + rnd() * 2.2 : dense ? 5.8 + rnd() * 2.4 : 6.5 + rnd() * 4, d = shop ? 7.5 : 5.5 + rnd() * 2, two = shop || rnd() < (dense ? 0.6 : 0.45), WP = pick(RL.walls), RP = pick(RL.roofs), wall = WP[0], roof = RP[0];
    const wm = WP[1] === 'siding' ? M.wallS : M.wallP, rm = RP[1] === 'kawara' ? M.roofK : M.roofC, tw = Math.sign(z - R.zc) || 1; // tw：線路から見て奥へ
    const Y0 = -1.0, BASE = 0.45, H1 = 2.85, part = !shop && two && rnd() < 0.4, h = two && !part ? 5.5 : H1, G = M.glass || M.vc, MT = G; // 枠もガラスと同じ材質（描く回数を減らす）
    const bx = (W, Hh, D, px, py, pz, mt, col) => { const m = box(g, W, Hh, D, px, py, pz, mt); m.userData.col = col; return m; };
    const pl = (W, D, px, py, pz, tilt, mt, col, side) => { const m = new T.Mesh(boxGeo(side ? D : W, 0.06, side ? W : D), mt); m.position.set(px, py, pz); if (side) m.rotation.z = tilt; else m.rotation.x = tilt; m.userData.col = col; g.add(m); return m; };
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
      return rf; };
    const kind0 = rnd() < 0.5 ? 'gable' : rnd() < 0.6 ? 'hip' : 'irimoya', ov0 = 0.55 + rnd() * 0.3;
    const lk = shop ? { kind: 'gable', axis: 'z', rise: Math.min(0.22, 1.85 / Math.max(4, w)), over: 0 } : { kind: kind0, axis: kind0 === 'gable' && !dense && rnd() < 0.3 ? 'z' : 'x', rise: RL.rise || 0.45, over: ov0 };
    let rf = shop ? roofOn(w - 0.32, Math.max(1.6, d - 0.72), x, Y0 + h, z + tw * 0.36, lk) : roofOn(w, d, x, Y0 + h, z, lk); // v15.78f92 看板建築の切妻屋根と破風が正面の立ち上がり壁を突き抜けて黒い斜め線に浮いて見えていたのを壁の裏へ収める
    if (part) { const w2 = w * (0.5 + rnd() * 0.15), d2 = d * 0.72, x2 = x + (rnd() < 0.5 ? -1 : 1) * (w - w2) / 2 * 0.8, z2 = z + tw * (d - d2) / 2; // 部分二階（1階の屋根から2階がのびる）
      const ub = bx(w2, 2.7, d2, x2, Y0 + H1, z2, wm, wall); ub.castShadow = true; rf = roofOn(w2, d2, x2, Y0 + H1 + 2.7, z2, { kind: rnd() < 0.6 ? 'gable' : 'hip', axis: 'x', rise: RL.rise || 0.45, over: 0.5 + rnd() * 0.2 });
      const lit2 = R.night && rnd() < 0.6, wx2 = x2 + (rnd() - 0.5) * w2 * 0.3, zf2 = z2 - tw * (d2 / 2 + 0.03); bx(1.7, 1.1, 0.06, wx2, Y0 + H1 + 0.95, zf2, MT, '#b9bcc0'); bx(1.56, 0.96, 0.05, wx2, Y0 + H1 + 1.02, zf2 - tw * 0.03, lit2 ? M.lit : G, '#62717f'); }
    const lit = R.night && rnd() < 0.7, sash = pick(['#b9bcc0', '#c4c6c8', '#8a7a64']);
    const win = (cx, y0, ww, hh, opt = {}) => { // 窓（枠・ガラス2枚・雨戸・戸袋・霧除け）
      bx(ww + 0.12, hh + 0.12, 0.06, cx, y0 - 0.06, zo(0.0), MT, sash);
      const L = opt.lit ?? lit, sh = !L && rnd() < (opt.shut ?? 0.3), half = ww / 2 - 0.04;
      for (const sd of [-1, 1]) { const covered = sh && (sd === 1 || rnd() < 0.5); bx(half, hh - 0.06, 0.04, cx + sd * ww / 4, y0 + 0.03, zo(0.05), covered ? M.vc : (L && rnd() < 0.8 ? M.lit : G), covered ? opt.amado || '#8b7d6b' : '#62717f'); }
      bx(0.05, hh, 0.05, cx, y0, zo(0.07), MT, sash); // 真ん中の召し合わせ
      if (!L && !sh && rnd() < 0.5) bx(ww * 0.45, hh * 0.85, 0.03, cx - ww / 4, y0 + hh * 0.08, zo(0.03), M.vc, pick(['#e8e1cf', '#d9cbb0', '#cfd8d8'])); // カーテン・障子
      if (opt.tob !== false && (opt.tob || rnd() < 0.55)) { const sd = rnd() < 0.5 ? -1 : 1; bx(ww / 2 + 0.1, hh + 0.18, 0.2, cx + sd * (ww * 0.75 + 0.1), y0 - 0.08, zo(0.1), opt.tobM || M.vc, opt.amado || '#7d6f5e'); } // 戸袋
      if (opt.hood !== false && rnd() < 0.6) pl(ww + 0.5, 0.45, cx, y0 + hh + 0.16, zo(0.22), -tw * 0.32, M.vc, '#5d6167'); }; // 霧除け庇
    const amado = pick(['#8b7d6b', '#a3a5a6', '#7a6a55']), wR = rnd() < 0.5 ? -1 : 1;
    if (shop) { // v15.74k3 商店（看板建築）：正面の壁を屋根より高く立て、看板・テントの庇・店先
      const fc = pick(['#c9c2b0', '#b7b3a8', '#d9d2c0', '#8c9a92', '#a89a86']); bx(w + 0.06, 1.9, 0.3, x, Y0 + h - 0.5, zo(-0.12), M.tileW || wm, fc); wb.userData.col = fc; wb.material = M.tileW || wm; // 正面の壁（屋根の前に立ち上がる）
      const sc = pick(['#f3efe4', '#1e3a8a', '#b91c1c', '#f5c400', '#14532d', '#fafafa']), nl = R.night && rnd() < 0.6; bx(w - 0.4, 0.75, 0.1, x, Y0 + 2.75, zo(0.2), nl ? M.lit : M.vc, sc); // 看板
      const ac = pick(['#c2410c', '#1d4ed8', '#15803d', '#b91c1c', '#a16207', '#7c2d12', '#e5e7eb']); pl(w - 0.3, 1.3, x, Y0 + 2.55, zo(0.78), -tw * 0.38, M.vc, ac); // テントの庇
      const open = R.night ? rnd() < 0.3 : rnd() < 0.75; bx(w - 0.6, 2.2, 0.05, x, Y0 + 0.2, zo(0.22), open ? (R.night ? M.lit : G) : M.vc, open ? '#4b5a66' : '#a3a6a8'); // 店先（ガラス戸かシャッター）
      if (open && !R.night && rnd() < 0.6) for (let q = 0; q < 3; q++) bx(0.9 + rnd() * 0.6, 0.7 + rnd() * 0.4, 0.6, x - w / 2 + 0.8 + q * (w - 1.6) / 2.4, Y0, zo(0.6), M.vc, pick(['#d97706', '#65a30d', '#e5e7eb', '#9a3412', '#2563eb'])); // 店先の品物
      for (const sx of w > 6.4 ? [-w * 0.24, w * 0.24] : [0]) win(x + sx, Y0 + H1 + 0.75, 1.5, 1.1, { amado, shut: 0.3, tob: false, hood: false });
      if (rnd() < 0.35) bx(0.22, 2.6, 0.8, x + (rnd() < 0.5 ? -1 : 1) * (w / 2 - 0.3), Y0 + 3.4, zo(0.55), R.night && rnd() < 0.6 ? M.lit : M.vc, pick(['#dc2626', '#f5c400', '#1d4ed8', '#fafafa'])); // 袖看板
      return w; }
    // 1階：掃き出し窓と縁側、小窓、玄関
    { const ww = Math.min(w * 0.42, 2.6 + rnd() * 0.8), cx = x + wR * (w / 2 - ww / 2 - 0.9); win(cx, Y0 + BASE + 0.05, ww, 1.8, { amado, tob: true, hood: false });
      if (!dense && rnd() < 0.7) { bx(ww + 0.6, 0.07, 0.85, cx, Y0 + BASE - 0.02, zo(0.45), M.vc, '#8a6e50'); for (const sd of [-1, 1]) bx(0.08, BASE, 0.08, cx + sd * (ww / 2 + 0.2), Y0, zo(0.8), M.vc, '#6e5640'); } // 縁側
      const sx = x - wR * (w / 2 - 1.3); if (rnd() < 0.55) { // 玄関
        bx(1.0, 1.95, 0.05, sx, Y0 + BASE, zo(0.02), MT, rnd() < 0.5 ? '#9aa0a6' : '#6b5a48'); bx(0.75, 1.6, 0.03, sx, Y0 + BASE + 0.2, zo(0.05), lit ? M.lit : G, '#5a6672');
        pl(1.8, 0.8, sx, Y0 + BASE + 2.2, zo(0.4), -tw * 0.25, M.vc, '#4f5358'); bx(1.4, 0.12, 0.7, sx, Y0, zo(0.35), M.conc, '#a9a59c'); }
      else win(sx, Y0 + BASE + 0.95, 1.2, 0.9, { tob: false }); }
    // 2階
    if (two && !part) { const n2 = w > 8 ? 2 : 1 + (rnd() < 0.5 ? 1 : 0), y2 = Y0 + H1 + 0.75;
      for (let k = 0; k < n2; k++) { const cx = n2 === 1 ? x + (rnd() - 0.5) * w * 0.3 : x + (k ? 1 : -1) * w * 0.24, ww = 1.6 + rnd() * 0.3; win(cx, y2, ww, 1.1, { amado, shut: 0.35 });
        if (k === 0 && rnd() < 0.45) { const bw = ww + 1.0; bx(bw, 0.1, 0.85, cx, y2 - 0.45, zo(0.42), M.conc, '#b3afa6'); // ベランダ（手すり・物干し）
          for (const yy of [0.5, 0.95]) bx(bw, 0.05, 0.05, cx, y2 - 0.35 + yy, zo(0.84), MT, '#c9cbcd'); for (const sd of [-1, 0, 1]) bx(0.05, 1.0, 0.05, cx + sd * bw / 2, y2 - 0.35, zo(0.84), MT, '#c9cbcd');
          if (!R.night && rnd() < 0.6) { bx(bw - 0.2, 0.03, 0.03, cx, y2 + 1.25, zo(0.6), MT, '#bfc2c4'); for (let q = 0; q < 4; q++) bx(0.32 + rnd() * 0.25, 0.4 + rnd() * 0.35, 0.02, cx - bw / 2 + 0.35 + q * (bw - 0.6) / 3, y2 + 1.25 - 0.55, zo(0.6), M.vc, pick(['#f2f2ee', '#d7e3ee', '#e8d6c6', '#c9d8c0', '#f0e6b8'])); } } } }
    // 横の壁の小窓・雨どい
    for (const sd of [-1, 1]) if (rnd() < 0.6) { const yy = Y0 + BASE + 1.0, zz = z + (rnd() - 0.5) * d * 0.4; bx(0.06, 0.9, 1.1, x + sd * (w / 2 + 0.02), yy, zz, MT, sash); bx(0.04, 0.78, 0.96, x + sd * (w / 2 + 0.05), yy + 0.06, zz, lit ? M.lit : G, '#62717f'); }
    bx(0.08, h - 0.2, 0.08, x + (rnd() < 0.5 ? -1 : 1) * (w / 2 + 0.05), Y0, zo(0.04), M.vc, '#8d8f8f'); // たてどい
    if (rnd() < 0.75) { const ax = x + (rnd() - 0.5) * w * 0.5, ay = rf.top - 0.2; vb(0.06, 2.4, 0.06, ax, ay, z, '#8a8a88'); for (const [yy, ww] of [[2.0, 1.5], [1.6, 1.1], [1.25, 0.8]]) vb(ww, 0.04, 0.04, ax, ay + yy, z, '#8a8a88'); } // テレビのアンテナ
    const lot = (wall2) => { const ly = -1.0, lw = w + 3 + rnd() * 3, ld = d + 4 + rnd() * 3, cz = z + tw * 0.6;
      const hg = (m) => { if (!wall2 && M.hedge) m.material = M.hedge; return m; };
      if (wall2) { /* v15.78f65 ブロック塀は約3mごとに分けて地面なりに段をつけ、笠木と下の汚れをつける（宙に置いた白い板に見えた） */ const blk = (L, X, Z, alongX) => { const n = Math.max(1, Math.round(L / 3)), sl = L / n; for (let k = 0; k < n; k++) { const o = -L / 2 + sl * (k + 0.5), px = alongX ? X + o : X, pz = alongX ? Z : Z + o; vb(alongX ? sl + 0.02 : 0.2, 1.15, alongX ? 0.2 : sl + 0.02, px, ly - 0.25, pz, '#9d988a'); vb(alongX ? sl + 0.04 : 0.26, 0.07, alongX ? 0.26 : sl + 0.04, px, ly + 0.9, pz, '#7f7b70'); vb(alongX ? sl + 0.03 : 0.22, 0.3, alongX ? 0.22 : sl + 0.03, px, ly - 0.3, pz, '#7a776c'); } };
        blk(lw, x, cz - tw * ld / 2, true); for (const sd of [-1, 1]) blk(ld * 0.7, x + sd * lw / 2, cz - tw * ld * 0.15, false); return; }
      hg(vb(lw, 1.3, 0.9, x, ly, cz - tw * ld / 2, '#6f8f5a')); // 道に面した生け垣（葉の絵）
      for (const sd of [-1, 1]) hg(vb(0.9, 1.3, ld * 0.7, x + sd * lw / 2, ly, cz - tw * ld * 0.15, '#6f8f5a')); };
    if (!dense && rnd() < 0.7) lot(R.region !== 'hokkaido' && rnd() < 0.6); else if (dense && rnd() < 0.5) vb(w + 1, 1.1, 0.16, x, -1.0, z - (Math.sign(z - R.zc) || 1) * (d / 2 + 1.2), '#a7a294'); // 町はブロック塀だけ
    if (!dense && rnd() < 0.35) { const sx = x + (rnd() < 0.5 ? -1 : 1) * (w / 2 + 2.2), sz = z + tw * (rnd() * 2); vb(3, 2.2, 2.6, sx, -1.0, sz, pick(['#6e4a2e', '#8a8478', '#5b4636'])); vb(3.4, 0.12, 3.0, sx, 1.2, sz, pick(['#7a6e62', '#4b5563', '#7a2b22'])); } // 物置
    if (rnd() < (dense ? 0.15 : 0.5)) { const n0 = g.children.length; tree(g, vb, x + (rnd() - 0.5) * (w + 3), z - tw * (d / 2 + 1.5 + rnd()), R, pick); for (let k = n0; k < g.children.length; k++) { g.children[k].userData.lx = x; g.children[k].userData.lz = z; } } // 庭木
  };
  return { bldg, bigPlace, landmark, house, houseIn };
};
