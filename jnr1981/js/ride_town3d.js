// v15.78f24 車窓の旅：着く駅・通過する駅のホームと駅前（station_walk3d.js から分けた。PLiCy の1ファイル上限のため）
(() => {
  const K = () => window.__swKit;
  const pick2 = (a) => a[Math.floor(Math.random() * a.length)];

  // v15.78f24 駅舎と駅前（見本の区間の駅前広場を全国の着く駅へ）：駅の大きさは町の度合い(R.urban)から。
  //   小：木造の駅舎と小さな広場・よろず屋（小駅）。中：モルタル2階の駅舎、広場にバス・タクシー、商店の並び。大：鉄筋の駅ビル、広場の先にビルの商店街。
  const SHOPS = ['たばこ', '食堂', 'みやげ', '旅館', '喫茶', '薬局', '書店', '酒店', 'パン', '時計', 'ふとん', '写真', '理容', '果物', '菓子', '電器'];
  const stationFront = (R, g, vb, ax, zm, V, len, M, name) => {
    const { putRoof, sign, signTex, stSteep, grassHex } = K(), steep = stSteep(R, ax, V), u = R.urban || 0, D = window.JNR_1981_DATA, st = D && D.stations && D.stations[name], size = steep ? 0 : st ? (st.major || u > 0.55 ? 2 : 1) : u > 0.4 ? 1 : 0, /* 主な駅（時刻表の駅）は中、major は大。小駅は町の度合いで */ rotF = V > 0 ? Math.PI : 0;
    const roof = (w, d, x, y, z, col, rise) => { const b0 = g.children.length; putRoof(g, { kind: 'gable', axis: 'x', rise: rise || 0.45, over: 0.6 }, w, d, x, y, z, M.vc, M.vc); g.children.slice(b0).forEach((m, k) => { m.userData.col = k === 0 ? col : '#e9e4d8'; }); };
    const z0 = zm + V * 3.4; // ホームの外の端
    // 駅舎
    const bw = [15, 26, 44][size], bd = [7, 10, 14][size], bh = [3.4, 6.6, 12.5][size], bx = ax + 6, bz = z0 + V * (bd / 2 + 0.6);
    const wall = [pick2(['#8b6a48', '#7a5a3a', '#6e5238']), pick2(['#e6dfcd', '#d8cdb0', '#ece6d6']), pick2(['#d9d4c8', '#c9c3b5', '#e2ddd2'])][size];
    vb(bw, bh, bd, bx, -1.0, bz, wall, true);
    if (size < 2) roof(bw, bd, bx, -1.0 + bh, bz, size ? '#4a4f57' : pick2(['#3f4c5a', '#5a3a2a', '#4a4f57']), size ? 0.35 : 0.5); else vb(bw + 0.6, 0.6, bd + 0.6, bx, -1.0 + bh, bz, '#a9a397');
    const fz = bz - V * (bd / 2 + 0.06); // ホーム側の壁
    for (let f = 0; f * 3.2 < bh - 1.5; f++) for (let x = -bw / 2 + 2; x < bw / 2 - 1.5; x += 2.6) if (!(f === 0 && Math.abs(x) < 2.4)) vb(1.6, 1.1, 0.08, bx + x, -1.0 + 1.2 + f * 3.2, fz, f === 0 && size === 0 ? '#5a6870' : '#4d5f6e');
    vb(3.6, 2.4, 0.1, bx, -1.0, fz, '#2b2f33'); // 改札口
    const rz = bz + V * (bd / 2 + 0.06); // 駅前側の正面：窓・入口・ひさし・駅名
    for (let f = 0; f * 3.2 < bh - 1.5; f++) for (let x = -bw / 2 + 2; x < bw / 2 - 1.5; x += 2.6) if (!(f === 0 && Math.abs(x) < 4)) vb(1.6, 1.1, 0.08, bx + x, -1.0 + 1.2 + f * 3.2, rz, '#4d5f6e');
    vb(6, 2.5, 0.1, bx, -1.0, rz, '#2b2f33'); vb(Math.min(bw * 0.8, 20), 0.2, 3, bx, 1.9, rz + V * 1.5, size ? '#e8e6e0' : '#6b5a48');
    { const tex = signTex([name + '駅'], { bg: '#ffffff', fg: '#111827', w: 512, h: 128, border: '#1f2937' }); sign(g, tex, Math.min(bw * 0.5, size ? 9 : 4.5), size ? 1.8 : 1.0, bx, size ? -1.0 + bh - 1.4 : 2.6, rz + V * 0.05, rotF + Math.PI, false); }
    vb(bw * 0.7, 0.15, 2.2, bx, 2.1, fz - V * 1.1, '#5b6470'); // ホーム側のひさし
    { const texS = signTex([`${name}駅`], { bg: '#f5f0e1', fg: '#111827', w: 384, h: 96, border: '#1f2937' });
      sign(g, texS, 2.4, 0.48, bx - 3, 1.54, fz - V * 0.08, rotF, false);
      if (size >= 1) sign(g, texS, 2.4, 0.48, bx - 15, 1.54, fz - V * 0.08, rotF, false);
      const texE = signTex(['出口・改札口'], { bg: '#1e3a8a', fg: '#ffffff', w: 384, h: 96 });
      sign(g, texE, 2.2, 0.46, bx + 3, 1.54, fz - V * 0.08, rotF, false); }
    if (size) { const tex = signTex([name + '駅'], { bg: '#ffffff', fg: '#111827', w: 512, h: 128, border: '#1f2937' }); sign(g, tex, Math.min(bw * 0.5, 7), 1.6, bx, -1.0 + bh - 1.4, fz - V * 0.05, rotF, false); }
    // 駅前の地面（広場＋町）
    const zP = bz + V * (bd / 2), pd = [10, 22, 30][size], pw = size ? Math.max(bw + 30, 60) : bw + 14;
    let rough = false; { const T = K().T, ms = []; for (const v of (R.chunks ? R.chunks.values() : [])) if (v && v.g && v.g !== g) v.g.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position) ms.push(o); }); const f = R.F(ax), sn = Math.sin(f.phi), cs = Math.cos(f.phi), pts = [];
      for (const du of [-50, -20, 10, 40]) for (const dd of [14, 30, 48]) { const w2 = V * (4.6 + dd); pts.push([f.x + du * cs + w2 * sn, f.z - du * sn + w2 * cs]); }
      const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]), X0 = Math.min(...xs) - 1, X1 = Math.max(...xs) + 1, Z0 = Math.min(...zs) - 1, Z1 = Math.max(...zs) + 1, A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0];
      const tf = (P, i, e, o2) => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); o2[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; o2[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; o2[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
      for (const o of ms) { if (rough) break; o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements, P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count;
        for (let t = 0; t + 2 < n && !rough; t += 3) { tf(P, I ? I.getX(t) : t, e, A); tf(P, I ? I.getX(t + 1) : t + 1, e, B); tf(P, I ? I.getX(t + 2) : t + 2, e, C); if (Math.max(A[1], B[1], C[1]) <= 0.8 || Math.max(A[0], B[0], C[0]) < X0 || Math.min(A[0], B[0], C[0]) > X1 || Math.max(A[2], B[2], C[2]) < Z0 || Math.min(A[2], B[2], C[2]) > Z1) continue;
          for (const [x, z] of pts) { const d = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]); if (Math.abs(d) < 1e-6) continue; const l1 = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / d, l2 = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / d, l3 = 1 - l1 - l2; if (l1 < 0 || l2 < 0 || l3 < 0) continue; if (l1 * A[1] + l2 * B[1] + l3 * C[1] > 0.8) { rough = true; break; } } } } } /* 区画がもう作られていて、駅前が山や家にかかるなら町は置かない */
    if (steep || rough) return; /* 裏が山の斜面の駅は駅舎だけ（地形はそのまま） */
    vb(len + 40, 0.02, 60, ax, -1.07, zm + V * 33, size ? '#7d7a70' : (grassHex ? grassHex(R, '#6f7f50') : '#6f7f50')); vb(pw, 2.1, pd, bx, -3.0, zP + V * pd / 2, '#6e6c66'); vb(bw + 2, 2.1, bd + 1.4, bx, -3.05, bz, '#8a877f'); // v15.78f93 駅まわりの草地も季節と雪に合わせる（冬の江差線で納屋の足元だけ夏の緑に見えていた）
    for (const ex of [-1, 1]) vb(0.3, 0.2, pd, bx + ex * pw / 2, -0.95, zP + V * pd / 2, '#b7b2a6');
    if (size) { const rx = bx + (size === 2 ? -6 : -bw / 2 - 2), rzz = zP + V * pd * 0.45; vb(16, 0.3, 4.5, rx, -1.0, rzz, '#a9a397'); vb(14, 0.06, 3.5, rx, -0.7, rzz, grassHex ? grassHex(R, '#5f7a42') : '#5f7a42'); for (const k of [-5, 0, 5]) { vb(0.3, 4.5, 0.3, rx + k, -0.7, rzz, '#4a5a48', true); vb(1.8, 1.8, 1.8, rx + k, 3.2, rzz, '#3f6a34'); } // ロータリーの島と木
      for (let x = -24; x <= 24; x += 4) vb(2.2, 0.02, 0.15, bx + x, -0.94, zP + V * (pd - 1.5), '#f2f0ea'); vb(3.2, 2.4, 1.2, rx + 9.5, -0.95, rzz, '#6b7280'); } // 白線・バス停の屋根
    vb(len + 60, 2.1, 7, ax, -3.0, zP + V * (pd + 3.5), '#5d5c58'); for (const x of [-30, 0, 30]) vb(3, 0.02, 0.15, bx + x, -0.88, zP + V * (pd + 3.5), '#f2f0ea'); // 駅前の通り
    if (size) { // バス・タクシー・植え込み・街灯
      vb(10.5, 2.9, 2.5, bx - bw / 2 - 8, -0.95, zP + V * (pd * 0.55), pick2(['#d9d2bf', '#e6dfcd'])).castShadow = true; vb(10.5, 0.7, 2.52, bx - bw / 2 - 8, -0.6, zP + V * (pd * 0.55), '#2f5d8a');
      for (let k = 0; k < 2 + size; k++) { const tx = bx + bw / 2 + 4 + k * 5.2, tz = zP + V * 4; vb(4.4, 0.8, 1.7, tx, -0.85, tz, pick2(['#e8e4da', '#f2c94c', '#2f5d8a'])); vb(2.4, 0.6, 1.6, tx + 0.2, -0.05, tz, '#3b4652'); }
      vb(8, 0.6, 3, bx, -1.0, zP + V * (pd * 0.5), grassHex ? grassHex(R, '#5f6e42') : '#5f6e42'); for (let k = -1; k <= 1; k++) vb(1.4, 1.5, 1.4, bx + k * 2.6, -0.4, zP + V * (pd * 0.5), '#3f5a32');
      for (const lx of [-bw / 2 - 2, bw / 2 + 2]) { vb(0.14, 5.5, 0.14, bx + lx, -1.0, zP + V * 1.5, '#6b7280'); vb(1.0, 0.25, 0.4, bx + lx, 4.4, zP + V * 1.5, '#e8e6e0'); } }
    else { vb(2.6, 0.08, 0.5, bx - bw / 2 - 3, -0.6, zP + V * 3, '#8a5a3a'); vb(0.14, 6.5, 0.14, bx + bw / 2 + 3, -1.0, zP + V * 2, '#5b4a3a'); }
    // 商店の並び（駅前の通りぞい、ホームと平行）
    const zS = zP + V * (pd + 8), nS = [3, 7, 9][size];
    for (let k = 0, x = bx - [16, 34, 46][size]; k < nS; k++) { const w = size === 2 && Math.random() < 0.4 ? 14 + Math.random() * 8 : 7 + Math.random() * 3, d = 8, fl = size === 2 ? (w > 13 ? 4 + Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 2)) : size ? 2 : 1 + (Math.random() < 0.4 ? 1 : 0), h = fl * 3.1, cz = zS + V * d / 2, cx2 = x + w / 2;
      const col = fl > 3 ? pick2(['#cfcac0', '#b9b4aa', '#d8d0bf', '#a7a298']) : pick2(['#e6dfcd', '#d8cdb0', '#c9b79a', '#8b6a48', '#ece6d6']);
      vb(w, h + 2, d, cx2, -3.0, cz, col, true); const fz2 = cz - V * (d / 2 + 0.06);
      vb(w - 0.6, 2.2, 0.1, cx2, -1.0, fz2, '#3b4146'); if (R.region === 'snow' && fl <= 3) { vb(w + 0.5, 0.3, 2.6, cx2, 1.75, fz2 - V * 1.3, pick2(['#5a4a3a', '#4f4234', '#6b5644'])); for (let px = -w / 2 + 0.3; px <= w / 2; px += 2.4) vb(0.18, 2.75, 0.18, cx2 + px, -1.0, fz2 - V * 2.5, '#5b4a3a'); } /* v15.78f50 雪国の町の雁木（店の前の木のアーケード） */ else vb(w, 0.35, 1.4, cx2, 1.25, fz2 - V * 0.65, pick2(['#b91c1c', '#1e3a8a', '#3f6212', '#9a6a2a', '#c2410c', '#e8e4da'])); // 店先（ガラス戸）とひさし
      for (let f = 1; f < fl; f++) for (let wx = -w / 2 + 1.6; wx < w / 2 - 1; wx += 2.6) vb(1.5, 1.1, 0.08, cx2 + wx, -1.0 + f * 3.1 + 0.9, fz2, '#55687a');
      const nm = SHOPS[Math.floor(Math.random() * SHOPS.length)];
      if (fl > 1 || size) sign(g, signTex([nm], { bg: pick2(['#ffffff', '#fef3c7', '#f2f0ea']), fg: pick2(['#111827', '#7f1d1d', '#1e3a8a']), w: 256, h: 96, border: '#374151' }), Math.min(w - 1, 3.6), 1.1, cx2, -1.0 + Math.min(h - 0.9, 3.6), fz2 - V * 0.05, rotF, false);
      if (fl === 1) roof(w, d, cx2, -1.0 + h, cz, pick2(['#3f4c5a', '#4a4f57', '#6b3a2a']), 0.4); else if (fl <= 3) roof(w, d, cx2, -1.0 + h, cz, pick2(['#3f4c5a', '#4a4f57', '#5a3a2a']), 0.3);
      if (k === Math.floor(nS / 2) - 1) x += Math.max(bw, 16) + 6; else x += w + 0.4 + Math.random() * 1.2; } // 駅の正面は通りが奥へのびる
    for (let x = -60; x <= 60; x += 30) { vb(0.24, 8.5, 0.24, bx + x, -1.0, zS - V * 1.2, '#6b5a48', true); vb(1.4, 0.1, 0.1, bx + x, 6.6, zS - V * 1.2, '#6b5a48'); } // 電柱
  };
  const arrivalPlatform = (R, ax, name, prev, next) => {
    const { T, rideMats, box, putRoof, sign, signTex, person, ctxTube, seaNat, staticMerge, matCache, grassHex } = K();
    const M = rideMats(), g = new T.Group(), V = R.view, zc = R.zc, ze = zc + V * 1.6, zm = zc + V * 4.6, len = 150;
    const vb = (w, h, d, x, y, z, col, cast) => { const m = box(g, w, h, d, x, y, z, M.vc); m.userData.col = col; m.receiveShadow = true; m.castShadow = !!cast; return m; };
    vb(len, 1.0, 6, ax, -1.0, zm, '#b8b2a7'); vb(len, 0.012, 0.18, ax, 0.0, ze + V * 0.25, '#f5f5f4');
    if (R.night) box(g, 70, 0.006, 5.6, ax, 0.0, zm, matCache.platLit || (matCache.platLit = new T.MeshBasicMaterial({ color: '#77736a' }))); // 夜は上屋の明かりに照らされたホーム vb(len, 0.02, 0.5, ax, -0.03, ze + V * 0.02, '#d8d4cc');
    for (let x = -32; x <= 32; x += 8) vb(0.18, 3.0, 0.18, ax + x, 0, zm + V * 1.3, '#6b7280', true);
    vb(66, 0.12, 4.6, ax, 3.0, zm + V * 0.4, '#4b5563', true); vb(66, 0.4, 0.08, ax, 2.7, zm - V * 1.9, '#3f4652');
    if (R.night) for (let x = -27; x <= 27; x += 6) { const t = box(g, 1.2, 0.06, 0.1, ax + x, 2.9, zm, ctxTube()); void t; }
    for (const bx of [-12, 10]) { vb(1.8, 0.08, 0.45, ax + bx, 0.42, zm + V * 1.8, '#8a5a3a'); vb(0.1, 0.42, 0.4, ax + bx - 0.8, 0, zm + V * 1.8, '#3a3a3a'); vb(0.1, 0.42, 0.4, ax + bx + 0.8, 0, zm + V * 1.8, '#3a3a3a'); }
    const tex = signTex([name, { text: `${prev ? `← ${prev}` : ''}　　${next ? `${next} →` : ''}`, size: 30, y: 0.8 }], { bg: '#ffffff', fg: '#111827', w: 512, h: 200, border: '#1f2937' }); if (R.night) tex.userData.lit = true;
    const zSign = zm - V * 0.25; // v15.78f96 吊り下げ看板を柱（zm+V*1.3）より線路側1.55m前に配置して柱にかぶらないように
    for (const sx of [-20, -4, 10, 24]) {
      sign(g, tex, 2.3, 0.72, ax + sx, 2.07, zSign, V > 0 ? Math.PI : 0, false);
      for (const hx of [-0.9, 0.9]) vb(0.04, 0.59, 0.04, ax + sx + hx, 2.41, zSign, '#374151');
    }
    const texEx = signTex(['出口・改札口'], { bg: '#1e3a8a', fg: '#ffffff', w: 384, h: 96 }); if (R.night) texEx.userData.lit = true;
    for (const sx of [-11, 3, 17]) {
      sign(g, texEx, 1.85, 0.46, ax + sx, 2.11, zSign, V > 0 ? Math.PI : 0, false);
      for (const hx of [-0.72, 0.72]) vb(0.04, 0.67, 0.04, ax + sx + hx, 2.34, zSign, '#374151');
    }
    for (const sx of [-42, 42]) { const sg = sign(g, tex, 2.6, 1.0, ax + sx, 1.9, ze + V * 1.4, V > 0 ? Math.PI : 0, false); void sg; vb(0.08, 1.4, 0.08, ax + sx - 1.1, 0, ze + V * 1.42, '#374151'); vb(0.08, 1.4, 0.08, ax + sx + 1.1, 0, ze + V * 1.42, '#374151'); }
    const seaQ = R.show && R.show.at((ax - R.uDep) * (R.dir || 1)), seaN = !R.show && seaNat(R, (ax - R.uDep) * (R.dir || 1), V), seaV = R.show ? !!(seaQ && R.show.loc(seaQ.p, seaQ.p.d.sea) === V && R.show.hsAt((ax - R.uDep) * (R.dir || 1), V) > 5) : !!(seaN && seaN.hs > 4 && seaN.shore < 120); // v15.78f18 全国：海が近くて線路が高い駅は海の見えるホームに
    if (seaV) { // v15.78f1 見本の区間：海の側のホーム（根府川）は駅舎を置かず、柵の向こうは崖と相模湾
      R.arrSeaX = ax; const fz = zm + V * 2.95; vb(len - 4, 0.06, 0.06, ax, 1.0, fz, '#e8e6e0'); vb(len - 4, 0.06, 0.06, ax, 0.55, fz, '#e8e6e0');
      for (let x = -len / 2 + 2; x <= len / 2 - 2; x += 2.5) vb(0.07, 1.05, 0.07, ax + x, 0, fz, '#d6d3cc');
      for (const px of [-40, -16, 8, 30]) { vb(1.6, 0.45, 0.5, ax + px, 0, zm + V * 2.4, '#8a6a4a'); for (let k = 0; k < 5; k++) vb(0.22, 0.22, 0.22, ax + px - 0.6 + k * 0.3, 0.5, zm + V * 2.4, pick2(['#e05a7a', '#f2c94c', '#f4f1ea', '#c86bd0'])); } } // 花壇
    else stationFront(R, g, vb, ax, zm, V, len, M, name);
    const seaWn = !R.show && seaNat(R, (ax - R.uDep) * (R.dir || 1), -V), seaW = R.show ? (seaQ && R.show.loc(seaQ.p, seaQ.p.d.sea) === -V) : !!(seaWn && seaWn.shore < 120); // v15.78f18 反対側が海なら、町や草原の板で海をふさがない
    if (seaW) { const zf = zc + (Math.sign(R.dz2 || 0) === -V ? R.dz2 : 0) - V * 3.4; for (let x = -len / 2; x <= len / 2; x += 2.5) vb(0.08, 1.1, 0.08, ax + x, -1.05, zf, '#d6d3cc'); for (const yy of [-0.5, 0.0]) vb(len, 0.05, 0.05, ax, yy, zf, '#e8e6e0');
      if (seaWn) { const hw = seaWn.hs, zs = zf - V * Math.max(3, Math.min(seaWn.shore - 7, 16)); vb(len + 20, 1.6, 2.4, ax, -1.9 - hw, zs, '#8e8a80'); for (let x = -len / 2 - 8; x < len / 2 + 8; x += 2.6) for (const k of [0, 1]) { const t = vb(1.7, 1.5, 1.7, ax + x + k * 1.3, -2.4 - hw, zs - V * (2.4 + k * 1.6), k ? '#85817a' : '#9c988f'); t.rotation.set(0.6, x * 0.7, 0.4); } } } // v15.78f18 海の側：波打ちぎわの護岸と消波ブロック（海と柵がまっすぐ接していた）
    else { const W = -V, city = (R.urban || 0) > 0.35; // v15.78f17 ホームの反対側（窓から見える側）：草原だけだった→向こうのホーム・線路・柵・町
      if (city) { const zi = zc + W * 8.7; vb(len, 1.0, 6, ax, -1.0, zi, '#b8b2a7'); for (const e of [-1, 1]) vb(len, 0.012, 0.18, ax, 0.0, zi + e * 2.75, '#f5f5f4');
        for (let x = -30; x <= 30; x += 6) vb(0.2, 3.0, 0.2, ax + x, 0, zi, '#6b7280', true); vb(66, 0.12, 5.2, ax, 3.0, zi, '#4b5563', true);
        for (const sx of [-20, 16]) vb(2.4, 0.9, 0.08, ax + sx, 1.9, zi, '#f4f4f0');
        const zt = zc + W * 13.4; vb(len + 60, 0.25, 3.4, ax, -1.3, zt, '#6b6255'); for (const e of [-0.53, 0.53]) vb(len + 60, 0.13, 0.07, ax, -1.05, zt + e, '#6e6a64'); for (let x = -len / 2 - 28; x < len / 2 + 30; x += 1.2) vb(0.22, 0.07, 2.1, ax + x, -1.08, zt, '#5b4636'); }
      const zf = zc + W * (city ? 16.5 : 7.5); for (let x = -len / 2; x <= len / 2; x += 2.5) vb(0.12, 1.4, 0.12, ax + x, -1.05, zf, '#a8a397'); for (const yy of [-0.4, 0.15]) vb(len, 0.05, 0.04, ax, yy, zf, '#5d6266');
      vb(len + 80, 0.02, 90, ax, -1.07, zf + W * 45, city ? '#8a857a' : (grassHex ? grassHex(R, '#6f7f50') : '#6f7f50')); // v15.78f93 駅反対側の草地も季節と雪に合わせる
      for (let x = -len / 2 - 20; x < len / 2 + 20;) { const bw = city ? 10 + Math.random() * 12 : 8 + Math.random() * 4, bd = city ? 9 + Math.random() * 6 : 7, h = city ? (Math.random() < 0.4 ? 10 + Math.random() * 14 : 4 + Math.random() * 4) : 3.2, bz = zf + W * (5 + bd / 2 + Math.random() * (city ? 6 : 20)), col = pick2(city ? ['#d8d2c4', '#c9c2b2', '#b9b4a8', '#e4ded0', '#a9a59a'] : ['#e9e4d8', '#d8cdb0', '#8b5a2b']);
        vb(bw, h, bd, ax + x + bw / 2, -1.0, bz, col, true);
        if (h > 6) for (let f = 1; f * 3 < h - 1; f++) vb(bw - 1, 1.1, 0.1, ax + x + bw / 2, -1.0 + f * 3 - 1.6, bz - W * (bd / 2 + 0.04), '#55687a');
        else { const before = g.children.length; putRoof(g, { kind: 'gable', axis: 'x', rise: 0.45, over: 0.5 }, bw, bd, ax + x + bw / 2, -1.0 + h, bz, M.vc, M.vc); g.children.slice(before).forEach((m, k) => { m.userData.col = k === 0 ? pick2(['#4a4f57', '#6b3a2a', '#3f4c5a']) : col; }); }
        x += bw + (city ? 1 + Math.random() * 3 : 6 + Math.random() * 14); } }
    const ppl = new T.Group(); for (let i = 0; i < 6; i++) {
      let dx = -25 + Math.random() * 50, pz = zm + V * (0.65 + Math.random() * 1.7);
      for (let t = 0; t < 8 && ((Math.abs(dx) <= 33 && Math.abs(dx - Math.round(dx / 8) * 8) < 1.05) || Math.abs(dx + 9) < 1.6 || Math.abs(dx - 3) < 1.6 || Math.abs(dx - 9.5) < 1.8); t++) dx += 1.45;
      if ((Math.abs(dx + 12) < 1.35 || Math.abs(dx - 10) < 1.35) && Math.abs(pz - (zm + V * 1.8)) < 0.65) pz = zm + V * 0.75;
      person(ppl, ax + dx, pz, V > 0 ? Math.PI : 0, {});
    }
    ppl.updateMatrixWorld(true); const ms = []; ppl.traverse((o) => { if (o.isMesh) ms.push(o); }); ms.forEach((o) => g.attach(o));
    const f = R.F(ax), G = new T.Group(), pg = new T.Group(); pg.position.set(f.x, 0, f.z); pg.rotation.y = f.phi; g.position.set(-ax, 0, -zc); pg.add(g); G.add(pg); // 線路の曲がりにそって置く
    G.updateMatrixWorld(true); const ms2 = []; G.traverse((o) => { if (o.isMesh) ms2.push(o); }); ms2.forEach((o) => G.attach(o)); G.remove(pg);
    staticMerge(G); return G;
  };
  window.__swRide = { arrivalPlatform };
})();
