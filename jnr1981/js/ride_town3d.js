// v15.78f24 車窓の旅：着く駅・通過する駅のホームと駅前（station_walk3d.js から分けた。PLiCy の1ファイル上限のため）
(() => {
  const K = () => window.__swKit;
  // v15.78f140 一色の板だった所に絵を付ける（全国の着く駅・通過する駅のホームと駅前）
  const tx = (m, mt) => { if (m && mt) m.material = mt; return m; };
  const pick2 = (a) => a[Math.floor(Math.random() * a.length)];

  // v15.78f24 駅舎と駅前（見本の区間の駅前広場を全国の着く駅へ）：駅の大きさは町の度合い(R.urban)から。
  //   小：木造の駅舎と小さな広場・よろず屋（小駅）。中：モルタル2階の駅舎、広場にバス・タクシー、商店の並び。大：鉄筋の駅ビル、広場の先にビルの商店街。
  const SHOPS = ['たばこ', '食堂', 'みやげ', '旅館', '喫茶', '薬局', '書店', '酒店', 'パン', '時計', 'ふとん', '写真', '理容', '果物', '菓子', '電器'];
  const stationFront = (R, g, vb, ax, zm, V, len, M, name) => {
    const { putRoof, sign, signTex, stSteep, grassHex, house, tree, weed, carQ, Q } = K(), fine = !!(Q && Q()), gG = grassHex ? grassHex(R, '#6f7f50') : '#6f7f50', gMat = gG === '#e8eef4' ? M.snow : M.terr, steep = stSteep(R, ax, V), u = R.urban || 0, D = window.JNR_1981_DATA, st = D && D.stations && D.stations[name], size = steep ? 0 : st ? (st.major || u > 0.55 ? 2 : 1) : u > 0.4 ? 1 : 0, /* 主な駅（時刻表の駅）は中、major は大。小駅は町の度合いで */ rotF = V > 0 ? Math.PI : 0;
    const roof = (w, d, x, y, z, col, rise) => { const b0 = g.children.length; putRoof(g, { kind: 'gable', axis: 'x', rise: rise || 0.45, over: 0.6 }, w, d, x, y, z, fine ? M.roofK : M.vc, fine ? M.wallP : M.vc); g.children.slice(b0).forEach((m, k) => { m.userData.col = k === 0 ? col : '#e9e4d8'; }); };
    const z0 = zm + V * 3.4; // ホームの外の端
    // 駅舎
    const bw = [15, 26, 44][size], bd = [7, 10, 14][size], bh = [3.4, 6.6, 12.5][size], bx = ax + 6, bz = z0 + V * (bd / 2 + 0.6);
    const wall = [pick2(['#8b6a48', '#7a5a3a', '#6e5238']), pick2(['#e6dfcd', '#d8cdb0', '#ece6d6']), pick2(['#d9d4c8', '#c9c3b5', '#e2ddd2'])][size];
    tx(vb(bw, bh, bd, bx, -1.0, bz, wall, true), fine && (size ? M.wallP : M.wallS));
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
    tx(vb(len + 40, 0.02, 60, ax, -1.07, zm + V * 33, size ? (gMat === M.snow ? gG : '#928c7e') : gG), size && gMat !== M.snow ? M.grv : gMat); tx(vb(pw, 2.1, pd, bx, -3.0, zP + V * pd / 2, size ? '#7f7d77' : '#9d9584'), size ? M.asph : M.grv); tx(vb(bw + 2, 2.1, bd + 1.4, bx, -3.05, bz, '#8a877f'), M.conc); // v15.78f93 駅まわりの草地も季節と雪に合わせる（冬の江差線で納屋の足元だけ夏の緑に見えていた）
    for (const ex of [-1, 1]) vb(0.3, 0.2, pd, bx + ex * pw / 2, -0.95, zP + V * pd / 2, '#b7b2a6');
    if (size) { const rx = bx + (size === 2 ? -6 : -bw / 2 - 2), rzz = zP + V * pd * 0.45; vb(16, 0.3, 4.5, rx, -1.0, rzz, '#a9a397'); vb(14, 0.06, 3.5, rx, -0.7, rzz, grassHex ? grassHex(R, '#5f7a42') : '#5f7a42'); for (const k of [-5, 0, 5]) { if (fine) { const n0 = g.children.length; tree(g, vb, rx + k, rzz, Object.assign({}, R, { zc: 0 }), pick2, 'broad'); for (const o of g.children.slice(n0)) if (o.scale.y > 5) o.scale.multiplyScalar(5 / o.scale.y); continue; } vb(0.3, 4.5, 0.3, rx + k, -0.7, rzz, '#4a5a48', true); if (!fine) vb(1.8, 1.8, 1.8, rx + k, 3.2, rzz, '#3f6a34'); } // ロータリーの島と木
      for (let x = -24; x <= 24; x += 4) vb(2.2, 0.02, 0.15, bx + x, -0.94, zP + V * (pd - 1.5), '#f2f0ea'); vb(3.2, 2.4, 1.2, rx + 9.5, -0.95, rzz, '#6b7280'); } // 白線・バス停の屋根
    tx(vb(len + 60, 2.1, 7, ax, -3.0, zP + V * (pd + 3.5), '#6d6b66'), M.asph); for (const x of [-30, 0, 30]) vb(3, 0.02, 0.15, bx + x, -0.88, zP + V * (pd + 3.5), '#f2f0ea'); // 駅前の通り
    if (size) { // バス・タクシー・植え込み・街灯
      if (fine) { const X = bx - bw / 2 - 8, Z = zP + V * (pd * 0.55), c1 = pick2(['#e0d8c2', '#e6dfcd']), c2 = pick2(['#9a4038', '#35608c', '#4d7a54']); vb(10.2, 1.25, 2.45, X, -0.5, Z, c1, true); vb(10.22, 0.42, 2.47, X, -0.28, Z, c2); vb(10.1, 0.95, 2.36, X, 0.75, Z, c1); vb(10.2, 0.28, 2.42, X, 1.7, Z, c1, true); for (const e of [-1, 1]) { for (let k = 0; k < 8; k++) tx(vb(1.02, 0.78, 0.05, X - 4.3 + k * 1.22, 0.84, Z + e * 1.2, '#56666e'), M.glass); tx(vb(0.05, 0.9, 2.0, X + e * 5.08, 0.8, Z, '#56666e'), M.glass); for (const w of [-3.3, 3.0]) { const c = new (K().T).Mesh(K().cyl(0.46, 0.46, 0.28, 16), M.vc); c.rotation.x = Math.PI / 2; c.position.set(X + w, -0.44, Z + e * 1.12); c.userData.col = '#26282a'; g.add(c); } } }
      else { vb(10.5, 2.9, 2.5, bx - bw / 2 - 8, -0.95, zP + V * (pd * 0.55), pick2(['#d9d2bf', '#e6dfcd'])).castShadow = true; vb(10.5, 0.7, 2.52, bx - bw / 2 - 8, -0.6, zP + V * (pd * 0.55), '#2f5d8a'); }
      if (fine && carQ) for (let k = 0; k < 2 + size; k++) { const n0 = g.children.length; carQ(g, bx + bw / 2 + 4 + k * 5.4, zP + V * 4, 0, pick2(['#e4e0d4', '#d8b24a', '#3d5f86', '#9a3f38', '#c9ccc8']), k ? undefined : 'car'); for (const o of g.children.slice(n0)) o.position.y -= 0.9; }
      else for (let k = 0; k < 2 + size; k++) { const tx = bx + bw / 2 + 4 + k * 5.2, tz = zP + V * 4; vb(4.4, 0.8, 1.7, tx, -0.85, tz, pick2(['#e8e4da', '#f2c94c', '#2f5d8a'])); vb(2.4, 0.6, 1.6, tx + 0.2, -0.05, tz, '#3b4652'); }
      vb(8, 0.6, 3, bx, -1.0, zP + V * (pd * 0.5), grassHex ? grassHex(R, '#5f6e42') : '#5f6e42'); for (let k = -1; k <= 1; k++) if (fine) tree(g, vb, bx + k * 2.6, zP + V * (pd * 0.5), Object.assign({}, R, { zc: 0 }), pick2, 'bush'); else vb(1.4, 1.5, 1.4, bx + k * 2.6, -0.4, zP + V * (pd * 0.5), '#3f5a32');
      for (const lx of [-bw / 2 - 2, bw / 2 + 2]) { vb(0.14, 5.5, 0.14, bx + lx, -1.0, zP + V * 1.5, '#6b7280'); vb(1.0, 0.25, 0.4, bx + lx, 4.4, zP + V * 1.5, '#e8e6e0'); } }
    else { vb(2.6, 0.08, 0.5, bx - bw / 2 - 3, -0.6, zP + V * 3, '#8a5a3a'); vb(0.14, 6.5, 0.14, bx + bw / 2 + 3, -1.0, zP + V * 2, '#5b4a3a'); }
    if (fine) { // v15.78f140 駅舎の両わき：桜や植え込み、草の株（ホームの裏が一色の帯だった）
      const zb = zm + V * 4.6, R2 = Object.assign({}, R, { zc: 0 }), clear = (x) => Math.abs(x - bx) > pw / 2 + 2;
      for (let x = -len / 2 + 6; x < len / 2 - 4; x += 9 + Math.random() * 8) { const X = ax + x; if (Math.abs(X - bx) < bw / 2 + 4) continue; const n0 = g.children.length; tree(g, vb, X, zb + V * (1 + Math.random() * 3), R2, pick2, Math.random() < 0.55 ? 'bush' : 'broad'); for (const o of g.children.slice(n0)) if (o.scale.y > 5.2) o.scale.multiplyScalar(5.2 / o.scale.y); }
      if (gMat !== M.snow) for (let k = 0; k < 46; k++) { const X = ax + (Math.random() - 0.5) * (len + 20), Z = zm + V * (4.2 + Math.random() * (pd + 10)); if (!clear(X) || Math.abs(Z - (zP + V * (pd + 3.5))) < 4.2) continue; weed(g, X, Z, R2, k * 0.6180339 % 1, true, false, 0.45 + Math.random() * 0.3); } }
    // 商店の並び（駅前の通りぞい、ホームと平行）
    const zS = zP + V * (pd + 8), nS = [3, 7, 9][size];
    const shopQ = (xs, sd) => { // v15.78f140 看板建築ではない、瓦屋根の商店：ガラスの引き戸、色あせた日よけ、2階の窓、看板
      const w = 7 + Math.random() * 3, d = 8, fl = size || Math.random() < 0.4 ? 2 : 1, h = fl * 3.0, cx = xs + sd * w / 2, cz = zS + V * d / 2, f = cz - V * (d / 2), wd = Math.random() < 0.4, nm = SHOPS[Math.floor(Math.random() * SHOPS.length)];
      tx(vb(w, h + 2, d, cx, -3.0, cz, wd ? pick2(['#8b6a48', '#7a5a3e', '#94785a']) : pick2(['#ddd5c2', '#d3c8ae', '#cbbd9f', '#e0dacb']), true), wd ? M.wallS : M.wallP); roof(w, d, cx, -1.0 + h, cz, pick2(['#565c64', '#4d535b', '#5f5148', '#6a4438']), 0.42);
      vb(w - 0.7, 2.3, 0.06, cx, -0.95, f - V * 0.02, '#2f3335'); const n = Math.max(3, Math.round((w - 0.7) / 0.95)), pw2 = (w - 0.7) / n; for (let k = 0; k < n; k++) { const X = cx - (w - 0.7) / 2 + (k + 0.5) * pw2; tx(vb(pw2 - 0.12, 1.25, 0.05, X, -0.02, f - V * 0.06, k % 3 === 1 ? '#8d9896' : '#6f7d80'), M.glass); vb(pw2 - 0.12, 0.75, 0.05, X, -0.85, f - V * 0.06, wd ? '#7d6248' : '#a9aaa4'); }
      for (let k = 0; k < 3; k++) if (Math.random() < 0.7) vb(0.7 + Math.random() * 0.6, 0.45 + Math.random() * 0.35, 0.55, cx - w / 2 + 1.2 + k * (w - 2.2) / 2.2, -0.95, f - V * 0.5, pick2(['#a8845a', '#8f9a86', '#b79a6a', '#7f8d99'])); // 店先の台・木箱
      { const aw = vb(w - 0.3, 0.06, 1.5, cx, 1.62, f - V * 0.68, pick2(['#a2574a', '#4e6480', '#6d7f55', '#a98a5a', '#b9b2a0', '#77706a'])); aw.rotation.x = -V * 0.3 * -1; vb(w - 0.3, 0.22, 0.03, cx, 1.24, f - V * 1.4, '#cfc8b6'); }
      for (let q = 1; q < fl; q++) for (let wx = -w / 2 + 1.7; wx < w / 2 - 1; wx += 2.5) { vb(1.75, 1.25, 0.06, cx + wx, 2.9, f - V * 0.03, '#d6d2c6'); tx(vb(0.76, 1.08, 0.05, cx + wx - 0.41, 2.98, f - V * 0.07, '#6b7b84'), M.glass); tx(vb(0.76, 1.08, 0.05, cx + wx + 0.41, 2.98, f - V * 0.07, '#76858c'), M.glass); }
      sign(g, signTex([nm], { bg: pick2(['#f4f1e6', '#f3e6bd', '#e9ece6']), fg: pick2(['#1f2937', '#7f1d1d', '#1e3a6a']), w: 256, h: 96, border: '#5b6066' }), Math.min(w - 1.5, 3.4), 0.85, cx, fl > 1 ? 2.32 : 2.1, f - V * 0.12, rotF, false);
      return w; };
    if (fine) for (const sd of [-1, 1]) for (let k = 0, x = [9, 13, 15][size]; x < [38, 78, 92][size]; k++) { // v15.78f140 窓も戸もある家・商店・ビルを、駅の正面の道をあけて両がわへ並べる
      const tall = size === 2 && Math.random() < 0.4, shop = !tall && Math.random() < [0.45, 0.75, 0.85][size] * (x > 55 ? 0.6 : 1); if (Math.random() < [0.25, 0.1, 0.04][size]) { x += 9; continue; } if (shop) { x += shopQ(bx + sd * x, sd) + 0.5 + Math.random() * 1.5; continue; } const w = house(g, vb, bx + sd * (x + 5), zS + V * 5.5, R, pick2, tall, size > 0, false) || 0; x += (size ? 11.5 : 14) + Math.max(0, w - 10) + Math.random() * 2; }
    else for (let k = 0, x = bx - [16, 34, 46][size]; k < nS; k++) { const w = size === 2 && Math.random() < 0.4 ? 14 + Math.random() * 8 : 7 + Math.random() * 3, d = 8, fl = size === 2 ? (w > 13 ? 4 + Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 2)) : size ? 2 : 1 + (Math.random() < 0.4 ? 1 : 0), h = fl * 3.1, cz = zS + V * d / 2, cx2 = x + w / 2;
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
    const { T, rideMats, box, putRoof, sign, signTex, person, ctxTube, seaNat, staticMerge, matCache, grassHex, house, tree, weed, sph, Q } = K(), fine = !!(Q && Q());
    const M = rideMats(), g = new T.Group(), V = R.view, zc = R.zc, ze = zc + V * 1.6, zm = zc + V * 4.6, len = 150;
    const vb = (w, h, d, x, y, z, col, cast) => { const m = box(g, w, h, d, x, y, z, M.vc); m.userData.col = col; m.receiveShadow = true; m.castShadow = !!cast; return m; };
    const st0 = window.JNR_1981_DATA && window.JNR_1981_DATA.stations && window.JNR_1981_DATA.stations[name], rural = !st0 && (R.urban || 0) < 0.3, deck = (z, W) => { if (!fine) return; // v15.78f140 ホームの上：ふちの石、舗装（小さい駅は砂利）、つぎはぎの跡
      for (const e of W) for (let x = -len / 2 + 0.5; x < len / 2; x += 1) vb(0.985, 0.012, 0.86, ax + x, 0, z - e * 2.55, ['#c2bcaf', '#b9b3a6', '#c8c2b6', '#bdb7ab'][Math.floor(Math.abs(Math.sin(x * 12.9 + z)) * 4) % 4]).material = M.conc;
      const w0 = W.length > 1 ? 4.2 : 5.1, z1 = W.length > 1 ? z : z + W[0] * 0.45; tx(vb(len, 0.012, w0, ax, 0, z1, rural ? '#a9a192' : '#8b8883'), M.grv);
      if (!rural) for (let k = 0; k < 9; k++) tx(vb(0.8 + Math.random() * 2, 0.003, 0.4 + Math.random() * 0.8, ax + (Math.random() - 0.5) * (len - 12), 0.012, z1 + (Math.random() - 0.5) * (w0 - 2.4), pick2(['#85827d', '#888580', '#918e88'])), M.grv); };
    tx(vb(len, 1.0, 6, ax, -1.0, zm, '#b8b2a7'), fine && M.conc); deck(zm, [V]); vb(len, 0.012, 0.18, ax, fine ? 0.004 : 0.0, ze + V * (fine ? 0.98 : 0.25), '#f5f5f4');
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
    if (fine) { // v15.78f140 ホームの裏の柵、灯柱、花壇、ごみ箱（上屋のない所は、何もない一枚の板だった）
      const fz = zm + V * 2.92, bh = !st0 ? 9 : (st0.major || (R.urban || 0) > 0.55) ? 24 : 15;
      if (!seaV) { if (rural) for (let x = -len / 2 + 1; x <= len / 2 - 1; x += 0.27) { if (Math.abs(x - 6) < bh) continue; const q = Math.abs(Math.sin(x * 47.3)) , m = vb(0.2, 1.0 + q * 0.16, 0.13, ax + x, 0, fz, ['#5f5244', '#6b5d4d', '#54493d', '#72675a'][Math.floor(q * 3.99)]); m.rotation.z = (q - 0.5) * 0.04; } if (rural) for (const sd of [-1, 1]) { const a = 6 + sd * bh, b = sd * (len / 2 - 1), L = Math.abs(b - a); vb(L, 0.1, 0.06, ax + (a + b) / 2, 0.72, fz - V * 0.09, '#5a4d40'); } /* 古枕木の柵 */ else for (let x = -len / 2 + 1; x <= len / 2 - 1; x += 2) { if (Math.abs(x - 6) < bh) continue; vb(0.13, 1.15, 0.13, ax + x, 0, fz, '#bdb8ac').material = M.conc; } if (!rural) for (const sd of [-1, 1]) { const a = 6 + sd * bh, b = sd * (len / 2 - 1), L = Math.abs(b - a); for (const y of [0.3, 0.62, 0.94]) vb(L, 0.045, 0.045, ax + (a + b) / 2, y, fz, '#c6c1b5').material = M.conc; } }
      if (grassHex && grassHex(R, '#6f7f50') === '#e8eef4') for (const sd of [-1, 1]) { const L = len / 2 - 35; for (let k = 0; k < 17; k++) { const a = k * 0.618 % 1, m = new T.Mesh(sph(1, 16, 8), M.snow); m.scale.set(L / 17 * (1.1 + a * 0.7), 0.1 + a * 0.2, 0.75 + (k * 0.37 % 1) * 0.55); m.position.set(ax + sd * (35 + (k + 0.5) * L / 17), 0.0, zm + V * (2.45 - a * 0.35)); m.userData.col = '#eef2f7'; m.receiveShadow = true; g.add(m); } } // 屋根のない所は雪をよせてある
      for (let x = -len / 2 + 9; x < len / 2; x += 19) { if (Math.abs(x) < 34) continue; vb(0.13, 4.3, 0.13, ax + x, 0, fz - V * 0.35, rural ? '#5a4a3a' : '#767c82', true); vb(0.07, 0.07, 1.1, ax + x, 4.1, fz - V * 0.8, '#767c82'); vb(0.42, 0.12, 0.42, ax + x, 3.98, fz - V * 1.3, '#dfe3e0'); }
      if (!seaV && K().season() !== 'winter') for (const px of [-62, -46, 41, 58]) { vb(3.2, 0.24, 0.8, ax + px, 0, fz - V * 0.65, '#9a7a62').material = M.stone; vb(3.0, 0.05, 0.62, ax + px, 0.22, fz - V * 0.65, '#5a4632').material = M.soil; const FL = { spring: ['#e05a7a', '#f2c94c', '#f4f1ea', '#e8743c'], summer: ['#c8322c', '#e8963c', '#f0c040', '#c8322c'], autumn: ['#d88ab8', '#f0e6ec', '#b8508c', '#d8a040'] }[K().season()]; if (FL) for (let k = 0; k < 34; k++) { const sp = K().season() === 'spring', h = sp ? 0.1 + Math.random() * 0.2 : 0.06 + Math.random() * 0.1; if (!sp) vb(0.13, h, 0.16, ax + px - 1.4 + k * 0.085, 0.24, fz - V * (0.44 + (k * 0.618 % 1) * 0.42), k % 2 ? '#4f6f36' : '#5d7f40'); vb(0.035, h, 0.035, ax + px - 1.4 + k * 0.085, 0.26, fz - V * (0.44 + (k * 0.618 % 1) * 0.42), '#5a7a3c'); vb(0.085, 0.07, 0.085, ax + px - 1.4 + k * 0.085, 0.24 + h, fz - V * (0.44 + (k * 0.618 % 1) * 0.42), pick2(FL)); } }
      for (const px of [-53, 49]) { vb(0.5, 0.85, 0.5, ax + px, 0, fz - V * 0.6, '#5f7f8a', true); vb(0.54, 0.08, 0.54, ax + px, 0.85, fz - V * 0.6, '#d8d6cc'); vb(1.8, 0.08, 0.45, ax + px + 2.6, 0.42, fz - V * 0.6, '#8a5a3a'); for (const e of [-0.8, 0.8]) vb(0.1, 0.42, 0.4, ax + px + 2.6 + e, 0, fz - V * 0.6, '#3a3a3a'); } }
    const seaWn = !R.show && seaNat(R, (ax - R.uDep) * (R.dir || 1), -V), seaW = R.show ? (seaQ && R.show.loc(seaQ.p, seaQ.p.d.sea) === -V) : !!(seaWn && seaWn.shore < 120); // v15.78f18 反対側が海なら、町や草原の板で海をふさがない
    if (seaW) { const zf = zc + (Math.sign(R.dz2 || 0) === -V ? R.dz2 : 0) - V * 3.4; for (let x = -len / 2; x <= len / 2; x += 2.5) vb(0.08, 1.1, 0.08, ax + x, -1.05, zf, '#d6d3cc'); for (const yy of [-0.5, 0.0]) vb(len, 0.05, 0.05, ax, yy, zf, '#e8e6e0');
      if (seaWn) { const hw = seaWn.hs, zs = zf - V * Math.max(3, Math.min(seaWn.shore - 7, 16)); vb(len + 20, 1.6, 2.4, ax, -1.9 - hw, zs, '#8e8a80'); for (let x = -len / 2 - 8; x < len / 2 + 8; x += 2.6) for (const k of [0, 1]) { const t = vb(1.7, 1.5, 1.7, ax + x + k * 1.3, -2.4 - hw, zs - V * (2.4 + k * 1.6), k ? '#85817a' : '#9c988f'); t.rotation.set(0.6, x * 0.7, 0.4); } } } // v15.78f18 海の側：波打ちぎわの護岸と消波ブロック（海と柵がまっすぐ接していた）
    else { const W = -V, city = (R.urban || 0) > 0.35; // v15.78f17 ホームの反対側（窓から見える側）：草原だけだった→向こうのホーム・線路・柵・町
      if (city) { const zi = zc + W * 8.7; tx(vb(len, 1.0, 6, ax, -1.0, zi, '#b8b2a7'), fine && M.conc); deck(zi, [-1, 1]); for (const e of [-1, 1]) vb(len, 0.012, 0.18, ax, fine ? 0.004 : 0.0, zi + e * (fine ? 2.02 : 2.75), '#f5f5f4');
        for (let x = -30; x <= 30; x += 6) vb(0.2, 3.0, 0.2, ax + x, 0, zi, '#6b7280', true); vb(66, 0.12, 5.2, ax, 3.0, zi, '#4b5563', true);
        for (const sx of [-20, 16]) vb(2.4, 0.9, 0.08, ax + sx, 1.9, zi, '#f4f4f0');
        const zt = zc + W * 13.4; tx(vb(len + 60, 0.25, 3.4, ax, -1.3, zt, fine ? '#8d857a' : '#6b6255'), fine && M.bal); for (const e of [-0.53, 0.53]) vb(len + 60, 0.13, 0.07, ax, -1.05, zt + e, '#6e6a64'); for (let x = -len / 2 - 28; x < len / 2 + 30; x += 1.2) vb(0.22, 0.07, 2.1, ax + x, -1.08, zt, '#5b4636'); }
      const zf = zc + W * (city ? 16.5 : 7.5); for (let x = -len / 2; x <= len / 2; x += 2.5) vb(0.12, 1.4, 0.12, ax + x, -1.05, zf, '#a8a397'); for (const yy of [-0.4, 0.15]) vb(len, 0.05, 0.04, ax, yy, zf, '#5d6266');
      const gW = grassHex ? grassHex(R, '#6f7f50') : '#6f7f50', snW = gW === '#e8eef4'; if (city || !fine) tx(vb(len + 80, 0.02, 90, ax, -1.07, zf + W * 45, city && !snW ? '#928c7e' : gW), fine && (snW ? M.snow : M.grv)); // v15.78f93 駅反対側の草地も季節と雪に合わせる
      if (fine) { const R2 = R; if (city) for (let r = 0; r < 2; r++) for (let x = -len / 2 - 20; x < len / 2 + 20;) { const bz = zf + W * (8 + r * 17 + Math.random() * (city ? 3 : 14)); if (Math.random() < (city ? 0.1 : 0.45)) { tree(g, vb, ax + x + 4, bz, R2, pick2, Math.random() < 0.5 ? 'bush' : undefined); x += 7 + Math.random() * 6; continue; } const tall = city && Math.random() < (r ? 0.45 : 0.2), w = house(g, vb, ax + x + 6, bz, R2, pick2, tall, city, city && !tall && Math.random() < 0.3) || 0; x += (city ? 11.5 : 15) + Math.max(0, w - 10) + Math.random() * (city ? 2 : 8); }
        if (!snW) for (let k = 0; k < 40; k++) weed(g, ax + (Math.random() - 0.5) * (len + 30), zf + W * (0.6 + Math.random() * 1.6), R2, k * 0.6180339 % 1, true, false, 0.4 + Math.random() * 0.35); }
      else for (let x = -len / 2 - 20; x < len / 2 + 20;) { const bw = city ? 10 + Math.random() * 12 : 8 + Math.random() * 4, bd = city ? 9 + Math.random() * 6 : 7, h = city ? (Math.random() < 0.4 ? 10 + Math.random() * 14 : 4 + Math.random() * 4) : 3.2, bz = zf + W * (5 + bd / 2 + Math.random() * (city ? 6 : 20)), col = pick2(city ? ['#d8d2c4', '#c9c2b2', '#b9b4a8', '#e4ded0', '#a9a59a'] : ['#e9e4d8', '#d8cdb0', '#8b5a2b']);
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
