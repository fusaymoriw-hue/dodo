// v15.78f175 駅の線路わきの物：わたり線と転てつ機・出発信号機・器具箱・ケーブルのトラフ・ホームのはしの斜面・草むら
//   1985年の村上駅・間島駅と、1980年代前半の小松島港駅の写真を手本にした（場所と数は、写真のとおりではなく当時らしく置いたもの）
window.__SW_SIDE = (K) => {
  const { T, cache, MST } = K, { buf, bar, quad, boxB, drum } = MST.H;
  const hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); }, smo = (t) => t * t * (3 - 2 * t);
  const M = (k, o) => cache[k] || (cache[k] = new T.MeshStandardMaterial(o));
  const G = -0.95; // 砂利の上
  const build = (scene, o) => {
    const { L, type, snowy, season, code } = o, X = L.len / 2, tr = L.tracks, small = type === 'small', dk = buf(), rl = buf(), rt = buf(), gy = buf(), wh = buf(), sl = buf(), cc = buf(), bb = buf(), ye = buf(), rp = buf(), wr = buf(), cd = buf(), sigs = [];
    const isP = (z) => L.platforms.some((p) => z > p.z0 - 0.3 && z < p.z1 + 0.3);
    // ---- わたり線（となりあう2本の線路の間）。雪の季節は、線路の雪が厚く、レールの切れはしだけが出るので置かない
    const pairs = []; if (!snowy) for (let i = 0; i + 1 < tr.length; i++) { const d = tr[i + 1].zc - tr[i].zc; if (d < 4.5 && !(pairs.length && pairs[pairs.length - 1] === i - 1)) pairs.push(i); }
    const xe = X + 13, LEN = 27, sw = [];
    for (const e of [1, -1]) pairs.forEach((i, n) => { if (n > 2) return; const dir = hs(code + i, e + 3) < 0.5 ? 1 : -1, a = dir > 0 ? tr[i].zc : tr[i + 1].zc, b = dir > 0 ? tr[i + 1].zc : tr[i].zc, x0 = xe + n * 3, N = 54, at = (t) => [e * (x0 + LEN * t), a + (b - a) * smo(t)];
      for (const s of [-0.53, 0.53]) for (let k = 0; k < N; k++) { const p = at(k / N), q = at((k + 1) / N), mz = (p[1] + q[1]) / 2 + s; if (k > 8 && k < N - 9 && [a, b].some((c) => Math.abs(mz - c - 0.53) < 0.034 || Math.abs(mz - c + 0.53) < 0.034)) continue; /* 交わる所は車輪の通るすき間 */ bar(rl, [p[0], -0.868, p[1] + s], [q[0], -0.868, q[1] + s], 0.05, 0.13); quad(rt, ...(e > 0 ? [[p[0], -0.7905, p[1] + s + 0.032], [q[0], -0.7905, q[1] + s + 0.032], [q[0], -0.7905, q[1] + s - 0.032], [p[0], -0.7905, p[1] + s - 0.032]] : [[p[0], -0.7905, p[1] + s - 0.032], [q[0], -0.7905, q[1] + s - 0.032], [q[0], -0.7905, q[1] + s + 0.032], [p[0], -0.7905, p[1] + s + 0.032]])); }
      const zm = Math.min(a, b), zM = Math.max(a, b); // まくら木は2本の線路にまたがる長いもの
      for (let k = 0; -120 + k * 0.68 <= 120; k++) { const x = -120 + k * 0.68, u = x * e; if (u < x0 - 1 || u > x0 + LEN + 1) continue; const t = Math.max(0, Math.min(1, (u - x0) / LEN)), d = a + (b - a) * smo(t), z0 = t < 0.4 ? Math.min(a, d) : t > 0.6 ? Math.min(b, d) : zm, z1 = t < 0.4 ? Math.max(a, d) : t > 0.6 ? Math.max(b, d) : zM; boxB(sl, x, -0.99, -0.9, (z0 + z1) / 2, 0.24, z1 - z0 + 2.24); if (t < 0.4 || t > 0.6) { const c = t < 0.4 ? b : a, ze = c > (z0 + z1) / 2 ? z1 + 1.12 : z0 - 1.12, far = c > (z0 + z1) / 2 ? c + 1.12 : c - 1.12, near = c > (z0 + z1) / 2 ? Math.max(c - 1.12, ze + 0.02) : Math.min(c + 1.12, ze - 0.02); boxB(sl, x, -0.99, -0.9, (near + far) / 2, 0.24, Math.abs(far - near)); } } /* 分岐のまわりだけ長い */
      if (o.wire) for (let k = 0; k < N; k++) { const p = at(k / N), q = at((k + 1) / N); bar(wr, [p[0], 4.64, p[1]], [q[0], 4.64, q[1]], 0.016); bar(wr, [p[0], 5.0, p[1]], [q[0], 5.0, q[1]], 0.015); if (k % 12 === 6) bar(wr, [p[0], 4.64, p[1]], [p[0], 5.0, p[1]], 0.009); }
      for (const [t, z] of [[0.36, a], [0.64, b]]) for (const s of [-1, 1]) bar(rl, [e * (x0 + LEN * t - 1.5), -0.86, z + s * 0.46], [e * (x0 + LEN * t + 1.5), -0.86, z + s * 0.46], 0.04, 0.1); // 護輪のレール
      for (const [x, z, s] of [[x0 + 1.2, a, a < b ? -1 : 1], [x0 + LEN - 1.2, b, a < b ? 1 : -1]]) { sw.push([e * x, z, s]); const zz = z + s * 1.62; boxB(sl, e * x, -0.985, -0.9, z + s * 1.2, 0.5, 1.9);
        boxB(gy, e * x, -0.9, -0.62, zz, 0.62, 0.42); boxB(dk, e * x, -0.62, -0.58, zz, 0.52, 0.34); bar(dk, [e * x, -0.84, z + s * 0.53], [e * x, -0.84, zz], 0.04); bar(dk, [e * (x + 0.18), -0.84, z - s * 0.5], [e * (x + 0.18), -0.84, zz], 0.03); } });
    // ---- 出発信号機：進む向きの左。線路1本だけの駅にはない。となりに線路のある所には立てない
    const lampR = cache.sigR || (cache.sigR = new T.MeshBasicMaterial({ color: '#ff4a34', side: T.DoubleSide })), lampG = cache.sigG || (cache.sigG = new T.MeshBasicMaterial({ color: '#4fe6a8', side: T.DoubleSide }));
    if (tr.length > 1) for (const e of [1, -1]) for (const t of tr) { const zl = t.zc - e * 2.55; if (tr.some((q) => q !== t && Math.abs(q.zc - (t.zc - e * 3.2)) < 1.2)) continue; if (!L.platforms.some((p) => p.tracks.includes(t.no))) continue;
      const x = e * (X + 7.5), H = 4.3, f = -e; drum(gy, x, -1.0, H, zl, 0.09, 0.07, 10); // f＝運転士に向く面
      const y0 = H - 1.2, y1 = H + 0.05; boxB(bb, x + f * 0.12, y0, y1, zl, 0.05, 0.5); // 背板（上下は丸く）
      for (const [y, s] of [[y1, 1], [y0, -1]]) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI, b = (k + 1) / 6 * Math.PI, P = (t2) => [x + f * 0.146, y + s * Math.sin(t2) * 0.25, zl + Math.cos(t2) * 0.25]; quad(bb, [x + f * 0.146, y, zl], P(a), P(b), [x + f * 0.146, y, zl]); }
      const lens = (y, m) => { const b = buf(), P = (t2) => [x + f * 0.17, y + Math.sin(t2) * 0.085, zl + Math.cos(t2) * 0.085]; for (let k = 0; k < 12; k += 2) quad(b, [x + f * 0.17, y, zl], P(k / 12 * 6.2832), P((k + 1) / 12 * 6.2832), P((k + 2) / 12 * 6.2832)); return MST.mesh(scene, b, m, false); };
      const red = lens(y0 + 0.12, lampR), green = lens(y1 - 0.12, lampG); green.visible = false; sigs.push({ z: t.zc, e, red, green });
      for (const y of [y0 + 0.12, (y0 + y1) / 2, y1 - 0.12]) for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI, b = (k + 1) / 5 * Math.PI, P = (t2, d) => [x + f * (0.15 + d), y + Math.sin(t2) * 0.13, zl + Math.cos(t2) * 0.13]; quad(bb, P(a, 0), P(b, 0), P(b, 0.24), P(a, 0.24)); } // ひさし
      for (const s of [-0.14, 0.14]) bar(dk, [x - f * 0.16, -0.9, zl + s], [x - f * 0.16, y1, zl + s], 0.022); for (let y = -0.5; y < y1; y += 0.32) bar(dk, [x - f * 0.16, y, zl - 0.14], [x - f * 0.16, y, zl + 0.14], 0.02); // はしご
      boxB(wh, x + f * 0.1, 2.0, 2.42, zl, 0.02, 0.26); { const v = hs(t.no + code, e + 5), bx = x + e * (1.5 + v * 2.4), bh = 0.55 + hs(code, t.no) * 0.45, bw = 0.45 + v * 0.4; if (v < 0.8) { boxB(gy, bx, -0.5, -0.5 + bh, zl, 0.4, bw); for (const s of [-1, 1]) bar(dk, [bx, -1, zl + s * (bw / 2 - 0.06)], [bx, -0.5, zl + s * (bw / 2 - 0.06)], 0.05); } } // 番号の札と器具箱
    }
    // ---- 転てつ機のそばの器具箱
    sw.forEach(([x, z, s], i) => { if (hs(i, code) < 0.45 || Math.abs(z + s * 3.1 - z) > 9) return; const zz = z + s * 2.9; if (tr.some((t) => Math.abs(t.zc - zz) < 2.1)) return; const xx = x + 3 * Math.sign(x); boxB(gy, xx, -0.55, 0.2, zz, 0.6, 0.4); for (const q of [-0.22, 0.22]) bar(dk, [xx + q, -1, zz], [xx + q, -0.55, zz], 0.05); boxB(wh, xx, -0.05, 0.08, zz - Math.sign(zz - z) * 0.21, 0.2, 0.012); });
    // ---- ケーブルのトラフ：ふたの並んだコンクリートの溝（いちばん向こうの線路の外がわ）
    const zt = L.zMax + 1.25; if (!isP(zt)) for (let x = -129; x < 129; x += 1.02) boxB(hs(Math.round(x), 13) < 0.3 ? cd : cc, x + 0.5, -1.0, -0.875 - hs(Math.round(x), 7) * 0.012, zt + (hs(Math.round(x), 9) - 0.5) * 0.02, 0.985, 0.33);
    // ---- ホームのはしの斜面（小さな駅・中くらいの駅）。大きな駅は鉄の段
    for (const p of L.platforms) for (const e of [1, -1]) { const z0 = p.z0 + (p.island ? 0.35 : 0.05), z1 = p.z1 - 0.35, xa = e * X, xb = e * (X + (small ? 3.4 : 4.6));
      if (snowy) continue; // 雪の季節は、寄せた雪の下
      if (type !== 'large') { const A = [xa, -0.02, z0], B = [xa, -0.02, z1], C = [xb, -0.99, z1], D = [xb, -0.99, z0], a = [xa, -1, z0], b = [xa, -1, z1]; const q = (...v) => quad(rp, ...(e > 0 ? v : v.reverse())); q(A, B, C, D); const w = (...v) => quad(cd, ...(e > 0 ? v : v.reverse())); w(b, C, B, b); w(a, A, D, a); }
      else { const zc = (p.z0 + p.z1) / 2 + 1.2; for (let k = 0; k < 4; k++) boxB(ye, xa + e * (0.14 + k * 0.24), -0.24 - k * 0.2, -0.2 - k * 0.2, zc, 0.22, 0.8); for (const s of [-0.42, 0.42]) { bar(ye, [xa, -0.1, zc + s], [xa + e * 1.05, -0.97, zc + s], 0.05); bar(ye, [xa + e * 0.06, 0, zc + s], [xa + e * 0.06, 0.95, zc + s], 0.04); bar(ye, [xa + e * 0.95, -0.95, zc + s], [xa + e * 0.95, 0.05, zc + s], 0.04); bar(ye, [xa + e * 0.06, 0.95, zc + s], [xa + e * 0.95, 0.05, zc + s], 0.04); } } }
    // ---- 線路わきの草むら
    if (!snowy) { const col = { spring: ['#6f8f3c', '#88a04a'], summer: ['#4f7a30', '#6b8f3a'], autumn: ['#8f8a48', '#a8954e'], winter: ['#9a8a5c', '#a8976a'] }[season] || ['#6f8f3c', '#88a04a'], B = [buf(), buf()], n = small ? 210 : 290;
      for (let i = 0; i < n; i++) { const far = hs(i, 31) < 0.62, x = far ? -126 + hs(i, code) * 252 : (hs(i, 5) < 0.5 ? -1 : 1) * (X + 6 + hs(i, code + 1) * (120 - X)), z = far ? (hs(i, 44) < 0.45 ? L.zMax + 2.7 + hs(i, 33) * 0.6 : L.zMax + 0.75 + hs(i, 33) * 1.6) : tr[Math.floor(hs(i, 35) * tr.length)].zc + (hs(i, 36) < 0.5 ? -1 : 1) * (1.75 + hs(i, 37) * 0.4); if (Math.abs(z - zt) < 0.62 || (tr.some((t) => Math.abs(t.zc - z) < 1.6))) continue;
        const h = 0.1 + hs(i, 38) * 0.22, m = (16 + Math.floor(hs(i, 39) * 14)) >> (K.light && K.light() ? 1 : 0), b = B[i % 2]; for (let k = 0; k < m; k++) { const a = hs(i * 17 + k, 41) * 6.2832, r = hs(i * 17 + k, 42) * 0.34, l = 0.1 + hs(k, i) * 0.16, hh = h * (0.6 + hs(k * 3, i) * 0.6), px = x + Math.cos(a) * r * 1.6, pz = z + Math.sin(a) * r, wv = [-Math.sin(a) * 0.014, 0, Math.cos(a) * 0.014], t = [px + Math.cos(a) * l, G + hh, pz + Math.sin(a) * l]; quad(b, [px - wv[0], G - 0.04, pz - wv[2]], [px + wv[0], G - 0.04, pz + wv[2]], t, t); quad(b, [px + wv[0], G - 0.04, pz + wv[2]], [px - wv[0], G - 0.04, pz - wv[2]], t, t); } /* 裏おもてとも上向きの面として照らす */ }
      B.forEach((b, i) => { for (let k = 1; k < b.N.length; k += 3) { b.N[k - 1] *= 0.3; b.N[k + 1] *= 0.3; b.N[k] = 1; } MST.mesh(scene, b, M('sideGrs' + col[i], { color: col[i], roughness: 1 }), false); }); }
    MST.mesh(scene, rl, M('sideRail', { color: '#5f4a3d', roughness: 0.9, side: T.DoubleSide })); MST.mesh(scene, rt, M('sideRailT', { color: '#b0aba2', roughness: 0.35, metalness: 0.6, side: T.DoubleSide }), false);
    MST.mesh(scene, dk, M('sideDk', { color: '#34302c', roughness: 0.8, side: T.DoubleSide })); MST.mesh(scene, bb, M('sideBk', { color: '#1d1c1b', roughness: 0.85, side: T.DoubleSide })); MST.mesh(scene, gy, M('sideGy', { color: '#a3a59d', roughness: 0.7 })); MST.mesh(scene, wh, M('sideWh', { color: '#ece9de', roughness: 0.7 }));
    MST.mesh(scene, sl, M('sideSl' + (snowy ? 1 : 0), { color: snowy ? '#8d857c' : '#5a4a3c', roughness: 0.95 })); MST.mesh(scene, cc, M('sideCc' + (snowy ? 1 : 0), { color: snowy ? '#dfe4ea' : '#878276', roughness: 0.95 })); MST.mesh(scene, ye, M('sideYe', { color: '#c79a2c', roughness: 0.75, side: T.DoubleSide }));
    MST.mesh(scene, rp, o.ramp); MST.mesh(scene, cd, M('sideCd' + (snowy ? 1 : 0), { color: snowy ? '#cfd5dc' : '#968f81', roughness: 0.95 })); MST.mesh(scene, wr, M('mastWire', { color: '#2b2826', roughness: 0.8 }), false);
    return sigs;
  };
  return { build };
};
