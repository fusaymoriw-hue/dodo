// v15.78f166 駅のホームから見えるまわり：線路の向こうと駅舎のわきの貨物ヤード（空中写真で読んだ jnr1981_yards.js の幅）、土と砂利の構内、柵、駅うらの道と駅前の通り、詰所・倉庫・自転車置場
//   これまで駅のまわりは、どこも一面の芝生に家がぽつぽつ立つだけだった
window.__SW_ARD = (K) => {
  const { FRT, mesher, rideMats, brgOf } = K, D = window.JNR_1981_YARDS || { t: {}, e: {}, h: {}, s: {} };
  const hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); }, Y = -1.0;
  // この駅のヤードの幅。w[z側][x側]（z側 1＝線路の向こう・−1＝駅舎がわ、x側 1＝+x のほう）。beta＝+x の向き（北から時計まわりの度）
  const widths = (row, beta) => {
    const A = window.JNR_1981_ALL_STATIONS, W = { 1: { 1: 0, '-1': 0 }, '-1': { 1: 0, '-1': 0 } }, hub = row[5] === -1, me = { lat: row[1], lon: row[2] };
    for (const key of Object.keys(D.e)) {
      const p = key.split('|'); if (hub ? !p.includes(row[4]) : key !== row[4]) continue;
      const t = FRT.tab(key); if (!t) continue; const len = t.len, pm = hub ? (p[0] === row[4] ? 0 : 1000) : row[5], m0 = pm / 1000 * len, seq = (A.edgeSeq[key] || []).slice().sort((a, b) => a[0] - b[0]);
      for (const e of [1, -1]) {
        if (hub && (pm === 0) !== (e === 1)) continue;
        const nx = (e > 0 ? seq : seq.slice().reverse()).map((q) => [q[0], A.all[q[1]]]).find((q) => q[1] && (q[0] - pm) * e > 0 && Math.hypot(q[1][1] - row[1], q[1][2] - row[2]) > 0.006) || [0, A.all[(A.hubIdx || {})[p[e > 0 ? 1 : 0]]]];
        if (!nx[1]) continue;
        const xs = Math.cos((brgOf(me, { lat: nx[1][1], lon: nx[1][2] }) - beta) * Math.PI / 180) >= 0 ? 1 : -1;
        for (const sd of [-1, 1]) { let w = 0; for (let d = 125; d <= 325; d += 25) { const k = Math.round((m0 + e * d) / 25); if (k >= 0 && k < t.n) w = Math.max(w, t[sd].w[k]); } const zs = sd * xs * e; W[zs][xs] = Math.max(W[zs][xs], w); }
      }
    }
    return W;
  };
  // v15.78f167 駅の両がわの本物の土地（1976年の土地利用）。c[z側][x側][列 0〜2＝線路から約60・120・220m][行＝100mごと]。値は車窓と同じ土地の種類
  const land = (stIdx, beta) => {
    const A = window.JNR_1981_ALL_STATIONS, row = A.all[stIdx], hub = row[5] === -1, me = { lat: row[1], lon: row[2] }, best = {}, out = { 1: {}, '-1': {} }; let any = false;
    const keys = hub ? Object.keys((window.JNR_1981_LAND || { e: {} }).e).filter((k) => k.split('|').includes(row[4])).map((k) => k.split('|').find((q) => q !== row[4])) : row[4].split('|');
    for (const to of keys) { let r = null; try { r = to && K.landRoute(stIdx, to); } catch (e) { r = null; } if (!r || !r.length) continue;
      const key = hub ? [`${row[4]}|${to}`, `${to}|${row[4]}`].find((k) => A.edgeSeq[k]) || '' : row[4], p = key.split('|'), pm = hub ? (p[0] === row[4] ? 0 : 1000) : row[5], e = to === p[1] ? 1 : -1, seq = (A.edgeSeq[key] || []).slice().sort((a, b) => (a[0] - b[0]) * e), q = seq.map((v) => [v[0], A.all[v[1]]]).find((v) => v[1] && (v[0] - pm) * e > 0 && Math.hypot(v[1][1] - row[1], v[1][2] - row[2]) > 0.004), h = q ? q[1] : A.all[(A.hubIdx || {})[to]]; if (!h) continue; const c = Math.cos((brgOf(me, { lat: h[1], lon: h[2] }) - beta) * Math.PI / 180), xs = c >= 0 ? 1 : -1; if (best[xs] && best[xs].c >= Math.abs(c)) continue; best[xs] = { c: Math.abs(c), r, xs }; }
    for (const xs of [1, -1]) { const b = best[xs]; if (!b) continue; any = true; for (const zs of [1, -1]) { const o = zs * xs > 0 ? 4 : 1; out[zs][xs] = [0, 1, 2].map((l) => [0, 1, 2].map((k) => b.r[Math.min(k, b.r.length - 1)][o + l])); } }
    if (!any) return null; for (const zs of [1, -1]) for (const xs of [1, -1]) if (!out[zs][xs]) out[zs][xs] = out[zs][-xs]; return out;
  };
  // 何をどこに置くか（地面の色・家の列の位置も、これを見て決める）
  const plan = (row, beta, L, type) => {
    const W = widths(row, beta), small = type === 'small', plaza = L.regions.find((r) => r.tag === 'plaza'), xB = Math.max(Math.abs(plaza.x0), Math.abs(plaza.x1)) + 5, y = {};
    for (const zs of [1, -1]) { const cap = zs > 0 ? 58 : 38, a = Math.min(cap, W[zs][1]), b = Math.min(cap, W[zs][-1]), m = Math.max(a, b); if (m < 14 || (small && zs < 0)) continue;
      y[zs] = { m, zc: zs > 0 ? L.zMax - 5.4 : 5.4, w: (x) => Math.max(a - Math.max(0, -x) / 4.5, b - Math.max(0, x) / 4.5) }; }
    const back = y[1] ? y[1].zc + y[1].m + 4.5 : L.zMax + (small ? 7 : 8.5), front = plaza.z0; // back＝線路の向こうの柵
    const side = y[-1] ? Math.min(front, y[-1].zc - y[-1].m - 4.5) : front;
    return { y, xB, small, plaza, back, roadB: back + 4.2, houseB: back + (small ? 9 : 14), front, roadF: small ? null : Math.min(front - 4.4, side - 4.4), houseF: small ? -44 : Math.min(front - 15, side - 15), type };
  };
  // v15.78f167 その土地を、場所 (x,z) から引く。境目は少しうねらせる（100mの四角に見えないように）。sh＝なぎさまでの距離、dy＝海へ下る地面の低さ
  const field = (LN, P, L, code) => {
    const wob = (x, z) => Math.sin(x * 0.071 + z * 0.043 + code) * 7 + Math.sin(x * 0.023 - z * 0.057 + code * 2) * 9, dOf = (x, z) => (z > L.zMax / 2 ? [1, z - L.zMax] : [-1, -z]);
    const cls = (x, z) => { const [zs, d] = dOf(x, z), w = wob(x, z), xx = x + w, dd = d + w * 0.8, q = LN[zs][xx >= 0 ? 1 : -1]; return q[dd < 90 ? 0 : dd < 170 ? 1 : 2][Math.min(2, Math.floor(Math.abs(xx) / 100))]; };
    const sea = (v) => v === 15 || v === 11, S = {}; for (const zs of [1, -1]) { const lo = zs > 0 ? P.roadB - L.zMax + (P.small ? 7 : 22) : P.small ? 17 : -P.roadF + 9; S[zs] = [-2, -1, 0, 1, 2, 3].map((i) => { const q = LN[zs][i > 0 ? 1 : -1], k = i > 0 ? i - 1 : -i, a = q[0][k], b = q[1][k], c = q[2][k]; return Math.max(lo, sea(a) ? 24 : a === 14 && sea(b) ? 40 : a === 14 && sea(c) ? 55 : sea(b) ? 88 : b === 14 && sea(c) ? 115 : sea(c) ? 150 : 330); }); }
    const any = [1, -1].some((zs) => S[zs].some((v) => v < 200));
    const sh = (x, z) => { const [zs] = dOf(x, z), f = Math.max(0, Math.min(4.999, (x + 250) / 100)), i = Math.floor(f), t = f - i, A = S[zs]; const v = A[i] + (A[i + 1] - A[i]) * t * t * (3 - 2 * t) + Math.sin(x * 0.05 + code) * 2.5; if (z > L.zMax / 2 || !P.small) return v; const g = Math.max(0, Math.min(1, (Math.abs(x) - P.xB - 2) / 16)); return Math.max(v, 17 + 27 * (1 - g * g * (3 - 2 * g))); }; /* 駅前の広場の所だけ岬のように残す */
    const past = (x, z) => dOf(x, z)[1] - sh(x, z); // 0より大きければ海の中
    const dy = (x, z) => { if (!any) return 0; const e = past(x, z); return e < -9 ? 0 : e > 9 ? 2.6 : 2.6 * Math.pow((e + 9) / 18, 1.2); };
    return { cls, any, past, sh, S, dy, seaSide: [1, -1].filter((zs) => S[zs].some((v) => v < 200)), dOf }; };
  // 家・木・田畑をその土地にあわせて置く時の、家のたちやすさ
  const DENS = { 7: 0.92, 8: 0.62, 9: 0.55, 10: 0.45, 16: 0.5, 17: 0.4, 0: 0.2, 1: 0.05, 2: 0.08, 3: 0.08, 4: 0.08, 5: 0.02, 6: 0.05, 13: 0.03 }, dens = (F, x, z, row) => { if (F.any && F.past(x, z) > -20) return 0; const c = F.cls(x, z), v = DENS[c] || 0, nr = Math.abs(x) < 75; return row === 0 && nr && z < 0 ? Math.max(v, c === 5 ? 0.42 : c === 13 ? 0.35 : 0.6) : row === 0 && nr ? Math.max(v, c === 5 || c === 13 ? 0 : 0.2) : row === 1 && nr && z < 0 && c !== 5 ? Math.max(v, 0.2) : v; }; // 駅前には、田のまん中でも何軒かの集落がある
  // 田・畑・果樹園・林・荒れ地
  const cover = (scene, P, F, o) => {
    const { L, M, S, snowy, houses, put, putM, code } = o, tree = (x, z, kd) => { if (!(snowy && kd === 'bush')) o.tree(x, z, kd); /* 雪の中の枝だけの茂みは、遠くで点々にちぎれる */ }, Q = mesher(), top = { P: [], U: [], C: [] }, aze = { P: [], U: [], C: [] }, gq = (a, b, c, d, col, k) => { const v = [a, b, c, d]; for (const j of [0, 1, 2, 0, 2, 3]) { aze.P.push(...v[j]); aze.U.push(v[j][0], v[j][2]); aze.C.push(col[0] * k, col[1] * k, col[2] * k); } }, R0 = (n, c) => hs(n * 1.7 + code, c), XM = 122, tint = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.pow(v / 255, 2.2); return [f(n >> 16), f((n >> 8) & 255), f(n & 255)]; };
    const pal = o.pal, busy = (x0, x1, z0, z1) => houses.some(([x, z]) => x > x0 - 9 && x < x1 + 9 && z > z0 - 9 && z < z1 + 9); let nT = 0; const cut = S === 'winter' ? 1 : S === 'autumn' ? (code % 10) / 10 < 0.5 ? 1 : 0 : 0;
    for (const zs of [1, -1]) { const start = zs > 0 ? P.roadB + (P.small ? 2.4 : 4.5) : P.small ? -9 : P.houseF - 4; let z = start; for (let r = 0; Math.abs(z - start) < 92; r++) { const dep = 11 + R0(r, 60 + zs) * 6, z1 = z + zs * dep, a = Math.min(z, z1), b = Math.max(z, z1); let x = -XM + R0(r, 61 + zs) * 8;
        for (let i = 0; x < XM - 12; i++) { const w = 17 + R0(r * 31 + i, 62 + zs) * 13, x1 = Math.min(XM, x + w), xc = (x + x1) / 2, zc = (a + b) / 2, near = zs < 0 && P.small && (b > -40 && x < P.xB + 3 && x1 > -P.xB - 3 || a < P.houseF + 11 && b > P.houseF + 5), c = F.cls(xc, zc), id = r * 57 + i + (zs > 0 ? 0 : 999), wet = F.any && F.past(xc, zs > 0 ? b : a) > -20;
          if (!near && !wet && !busy(x, x1, a, b)) {
            const y = Y + 0.02, bund = () => { const W = 0.62, H = 0.17, gc = snowy ? tint('#eef2f7') : o.grass, k1 = 0.8 + R0(id, 71) * 0.25, e = (p, q, n) => { const [X0, Z0] = p, [X1, Z1] = q; gq([X0 - n[0] * W, y - 0.02, Z0 - n[1] * W], [X1 - n[0] * W, y - 0.02, Z1 - n[1] * W], [X1, y + H, Z1], [X0, y + H, Z0], gc, k1); gq([X1 + n[0] * W, y - 0.02, Z1 + n[1] * W], [X0 + n[0] * W, y - 0.02, Z0 + n[1] * W], [X0, y + H, Z0], [X1, y + H, Z1], gc, k1 * 1.08); }; e([x, b], [x1, b], [0, -1]); e([x, a], [x1, a], [0, -1]); e([x, b], [x, a], [-1, 0]); };
            if (c === 1) { bund(); const h = cut || snowy ? 0.05 : S === 'spring' ? 0.08 : 0.34, col = tint(snowy ? '#e6ebf1' : pal.paddy[Math.floor(R0(id, 63) * pal.paddy.length)]), k = 0.8 + R0(id, 64) * 0.35, A = [x + 0.6, b - 0.6], B = [x1 - 0.6, a + 0.6], v = [[A[0], y + h, A[1]], [B[0], y + h, A[1]], [B[0], y + h, B[1]], [A[0], y + h, B[1]]]; for (const j of [0, 1, 2, 0, 2, 3]) { top.P.push(...v[j]); top.U.push(v[j][0], v[j][2]); top.C.push(col[0] * k, col[1] * k, col[2] * k); }
              if (h > 0.2) { const sc = S === 'summer' ? '#3f6a2a' : '#8a7434'; for (const [p, q] of [[v[0], v[1]], [v[1], v[2]], [v[2], v[3]], [v[3], v[0]]]) Q.quad([p[0], y, p[2]], [q[0], y, q[2]], q, p, sc); } }
            else if (c === 2 || (((c >= 7 && c <= 10) || c === 6 || c === 0) && R0(id, 70) < (c === 7 ? 0.35 : 0.5))) { const so = snowy ? '#dfe4ea' : ['#6e5236', '#7a5c3c', '#66503a'][Math.floor(R0(id, 65) * 3)], crop = snowy ? null : R0(id, 66) < (S === 'winter' ? 0.35 : 0.75) ? ['#4f7236', '#5f7f3e', '#6d8a44', '#48663a'][Math.floor(R0(id, 67) * 4)] : null; Q.quad([x + 0.5, y, b - 0.5], [x1 - 0.5, y, b - 0.5], [x1 - 0.5, y, a + 0.5], [x + 0.5, y, a + 0.5], so); for (let q = a + 1; q < b - 0.8; q += 1.15) { const h = crop ? 0.34 : 0.17, t = crop || so, X0 = x + 0.9, X1 = x1 - 0.9; Q.quad([X0, y, q + 0.42], [X1, y, q + 0.42], [X1, y + h, q + 0.1], [X0, y + h, q + 0.1], t); Q.quad([X0, y + h, q + 0.1], [X1, y + h, q + 0.1], [X1, y + h, q - 0.1], [X0, y + h, q - 0.1], t); Q.quad([X1, y, q - 0.42], [X0, y, q - 0.42], [X0, y + h, q - 0.1], [X1, y + h, q - 0.1], t); } }
            else if (c === 3 || c === 4) { for (let u = x + 3; u < x1 - 1; u += 5.6) for (let v = a + 3; v < b - 1; v += 5.6) if (nT < 230) { nT++; tree(u + (hs(u, v) - 0.5), v + (hs(v, u) - 0.5), o.fruit); } }
            else if (c === 5) { for (let u = x + 2; u < x1; u += 7.4) for (let v = a + 2; v < b; v += 7) if (nT < 230 && hs(u * 3.1, v) < (r < 3 ? 0.95 : 0.6)) { nT++; tree(u + (hs(u, v) - 0.5) * 5, v + (hs(v, u) - 0.5) * 4, r === 0 && hs(v, u + 3) < 0.5 ? 'bush' : hs(id, 68) < 0.45 ? 'cedar' : undefined); } }
            else if ((c === 6 || c === 13 || c === 0 || (c >= 7 && c <= 10)) && nT < 230) { for (let q = 0; q < 3; q++) if (hs(id, q) < 0.6) { nT++; tree(x + hs(id, q + 4) * (x1 - x), a + hs(id, q + 8) * (b - a), hs(id, q + 12) < 0.6 ? 'bush' : undefined); } } }
          x = x1 + 0.1; }
        z = z1 + (r % 3 === 2 ? zs * 2.8 : 0); } }
    // 小さな駅の前：集落の家の前を通る道と、広場からの道、電柱
    if (P.small) { const zr = P.houseF + 7.5, col = snowy ? '#cdd2d8' : code % 3 ? '#8c8371' : '#6b6963', y = Y + 0.035, ok = (x) => !(F.any && F.past(x, zr) > -14); for (let x = -232; x < 232; x += 8) if (ok(x) && ok(x + 8)) Q.quad([x, y, zr + 2], [x + 8, y, zr + 2], [x + 8, y, zr - 2], [x, y, zr - 2], col); const xp = (P.plaza.x0 + P.plaza.x1) / 2; if (P.plaza.z0 > zr + 2 && ok(xp)) Q.quad([xp - 2.2, y + 0.002, P.plaza.z0 + 0.2], [xp + 2.2, y + 0.002, P.plaza.z0 + 0.2], [xp + 2.2, y + 0.002, zr], [xp - 2.2, y + 0.002, zr], col);
      let q = null; for (let x = -126 + (code % 9); x < 130; x += 33) { if (!ok(x)) { q = null; continue; } const z = zr + 2.9, h = 7.6; Q.bar([x, Y, z], [x, Y + h, z], 0.12, '#8d887e'); Q.bx(x, Y + h - 0.6, z, 0.09, 0.09, 1.3, '#6b665d'); if (q != null) for (const e of [-0.5, 0.5]) { let p0 = [q, Y + h - 0.46, z + e]; for (let i = 1; i <= 5; i++) { const t = i / 5, p1 = [q + (x - q) * t, Y + h - 0.46 - Math.sin(t * Math.PI) * 0.6, z + e]; Q.bar(p0, p1, 0.011, '#2b2927'); p0 = p1; } } q = x; } }
    // なぎさ：波のあわ、砂浜でない所はコンクリートの護岸と消波ブロック
    if (F.any) for (const zs of F.seaSide) { const Z = (x, e) => (zs > 0 ? L.zMax + F.sh(x, L.zMax + 1) + e : -F.sh(x, -1) - e), wall = !(F.S[zs].some((v) => v > 38 && v < 57)), yW = -2.3; for (let x = -236; x < 236; x += 4) { const s0 = F.sh(x, zs > 0 ? 1e3 : -1), s1 = F.sh(x + 4, zs > 0 ? 1e3 : -1); if (Math.max(s0, s1) > 190) continue; const qd = (a, b, c, d, col) => (zs > 0 ? Q.quad(b, a, d, c, col) : Q.quad(a, b, c, d, col));
        for (const [e, w, col] of [[1.2, 0.9, '#e9eeee'], [5.5, 0.5, '#c9d6d8'], [10.5, 0.35, '#b4c5ca']]) { const j = (v) => e + (hs(v, e) - 0.5) * 2.4, a = [x, yW + 0.05, Z(x, j(x))], b = [x + 4, yW + 0.05, Z(x + 4, j(x + 4))], c = [x + 4, yW + 0.05, Z(x + 4, j(x + 4) + w)], d = [x, yW + 0.05, Z(x, j(x) + w)]; qd(a, b, c, d, col); }
        if (wall) { const t = (v, e, y) => [v, y, Z(v, e)], yT = -0.35, c1 = '#a7a398', c2 = '#8f8b80'; qd(t(x, -5, yT), t(x + 4, -5, yT), t(x + 4, -4.4, yT), t(x, -4.4, yT), snowy ? '#e6ebf1' : '#b9b5aa'); qd(t(x, -5, -2.6), t(x + 4, -5, -2.6), t(x + 4, -5, yT), t(x, -5, yT), c1); const u = [t(x, -4.4, yT), t(x + 4, -4.4, yT), t(x + 4, -2.6, yW - 0.6), t(x, -2.6, yW - 0.6)]; qd(u[0], u[1], u[2], u[3], c2);
          if (hs(x, code) < 0.85) { const p = [x + 1 + hs(x, 3) * 2, yW - 0.1 + hs(x, 4) * 0.5, Z(x + 2, -0.6 + hs(x, 5) * 2.2)], v = (k) => hs(x * 1.3, k) * 6.28; for (let k = 0; k < 3; k++) { const a = v(k) , l = 0.75; Q.bar([p[0] - Math.cos(a) * l * 0.8, p[1] - 0.25, p[2] - Math.sin(a) * l * 0.8], [p[0] + Math.cos(a) * l, p[1] + 0.5, p[2] + Math.sin(a) * l], 0.32, k ? '#98968e' : '#a5a298'); } } } } }
    put(Q.done()); if (aze.P.length) putM(aze, snowy ? M.vc : M.terr); if (top.P.length) putM(top, snowy ? M.vc : cut ? M.stub : S === 'spring' ? o.wet() : M.rice);
    if (F.any) for (const zs of F.seaSide) o.sea(zs); };
  // 地面の「土と砂利」の度合い（0＝草、1.3＝ほとんど土）
  const soil = (P, L, urb, x, z, F) => {
    const c = F ? F.cls(x, z) : -1, town = F ? (F.any && F.past(x, z) > -13 ? 1.15 : { 7: 1.0, 8: 0.7, 9: 0.8, 10: 0.55, 5: 0.55, 16: 1.1 }[c] || 0.3) : urb > 0.6 ? 1.25 : urb > 0.3 ? 0.95 : 0.45, ed = (d) => Math.max(0, Math.min(1, d));
    const top = P.back + 1, bot = P.small ? -9 : -14; const rail = ed((z - bot) / 5) * ed((top - z) / 4) * ed((190 - Math.abs(x)) / 60);
    let v = town + (1.3 - town) * rail; if (!P.small && z < 0 && z > P.houseF) v = Math.max(v, 1.12); if (P.small && Math.abs(x) < 30 && z < 0 && z > -30) v = Math.max(v, 0.9); return v;
  };
  const build = (scene, P, o) => {
    const { L, region, snowy, urb, name, carQ, treeQ, put } = o, small = P.small, Q = mesher(), sw = (h) => (snowy ? '#dfe4ea' : h), code = [...name].reduce((q, c) => (q * 31 + c.charCodeAt(0)) % 9973, 7);
    // ---- ヤード
    for (const zs of [1, -1]) { const y = P.y[zs]; if (!y) continue; const key = `stn|${name}|${zs}`; D.t[key] = 400; D.e[key] = [[zs, 0, 400, 10, y.m]];
      const R = { dir: 1, region, landSegs: [{ s0: -200, rows: { length: 4 }, Dtot: 400, meta: [{ key, k0: 0, k1: 3, ia: 0, st: 1, n: 4 }] }] };
      const sideH = (u) => (zs < 0 && Math.abs(u) < P.xB ? null : { yd: { a: 10, b: y.m + 4.5, w: y.w(u) } });
      for (const [x0, len] of zs > 0 ? [[-140, 70], [-70, 70], [0, 70], [70, 70]] : [[-140, 52], [-88, 88 - P.xB], [P.xB, 88 - P.xB], [88, 52]]) FRT.add({ G: scene, R, x0, s: zs, L: len, sOf: (u) => u, F: (u) => ({ x: u, z: y.zc, phi: 0 }), sideH, crx: null, dbl: false, skip: () => false, oq: [[0, -1]], oqN: [[], []], snowy, gy: Y + 0.02 }); }
    // ---- 線路の向こうの柵（ヤードのある所は FRT.add が立てる）と、駅うらの道
    const post = (x, z, h) => Q.bx(x, Y - 0.1, z, 0.16, h, 0.18, '#5d5042'), wire = (x0, x1, z, y) => Q.bar([x0, Y + y, z], [x1, Y + y, z], 0.012, '#6f6b64');
    if (!P.y[1]) { for (let x = -138; x <= 138; x += small ? 3 : 2.2) post(x, P.back, 1.25 + hs(x, 3) * 0.15); for (const y of [0.5, 0.95]) wire(-138, 138, P.back, y); }
    const road = (z, w, col) => { Q.quad([-235, Y + 0.03, z + w / 2], [235, Y + 0.03, z + w / 2], [235, Y + 0.03, z - w / 2], [-235, Y + 0.03, z - w / 2], col); }, asp = snowy ? '#c3c8ce' : '#66655f', grv = snowy ? '#d3d8de' : '#8c8371';
    const poles = (z, dz, h) => { let q = null; for (let x = -132 + hs(code, 5) * 8; x < 136; x += 31) { Q.bar([x, Y, z], [x, Y + h, z], 0.13, '#8d887e'); Q.bx(x, Y + h - 0.7, z, 0.1, 0.1, 1.7, '#6b665d'); if (hs(x, code) < 0.3) { Q.bar([x + 0.35, Y + h - 2.6, z], [x + 0.35, Y + h - 1.7, z], 0.24, '#8f9492'); } if (q != null) for (const e of [-0.75, 0, 0.75]) { const n = 5; let p0 = [q, Y + h - 0.55, z + e]; for (let i = 1; i <= n; i++) { const t = i / n, p1 = [q + (x - q) * t, Y + h - 0.55 - Math.sin(t * Math.PI) * 0.55, z + e]; Q.bar(p0, p1, 0.011, '#2b2927'); p0 = p1; } } q = x; } };
    if (small) road(P.roadB, 2.6, grv); else { road(P.roadB, 5, urb > 0.3 ? asp : grv); poles(P.roadB + 3.1, 1, 8.2); }
    if (!small) { road(P.roadF, 7, asp); for (let x = -232; x < 232; x += 9) Q.quad([x, Y + 0.036, P.roadF + 0.07], [x + 4.5, Y + 0.036, P.roadF + 0.07], [x + 4.5, Y + 0.036, P.roadF - 0.07], [x, Y + 0.036, P.roadF - 0.07], snowy ? '#d8dce1' : '#cfcabd'); poles(P.roadF - 4.2, -1, 8.6);
      const z1 = P.front, z0 = P.roadF + 3.5; if (z1 - z0 > 0.3) Q.quad([-6, Y + 0.034, z1], [6, Y + 0.034, z1], [6, Y + 0.034, z0], [-6, Y + 0.034, z0], asp); }
    // ---- 駅舎のわき：線路ぎわの柵、詰所・倉庫・自転車置場・止めた車・枕木の山
    if (!small) for (const e of [-1, 1]) { const yd = P.y[-1], zf = -3.6; const seg = (x) => e * x;
      if (!yd) { for (let x = P.xB - 3; x < 138; x += 2.2) post(seg(x), zf, 1.3 + hs(x, 7) * 0.12); for (const y of [0.5, 0.95]) wire(Math.min(seg(P.xB - 3), seg(138)), Math.max(seg(P.xB - 3), seg(138)), zf, y);
        const zm = (zf + P.front) / 2; let x = P.xB + 7 + hs(code, 11 + e) * 5; for (let i = 0; x < 120 && i < 8; i++) { const v = hs(code + i * 7, 21 + e), c = [seg(x), Y, zf - 6.5 - hs(i, code) * 4], ph = 0;
          if (v < 0.3) { FRT.B2(Q, c, ph, 7.7, 4.4, 2.75, ['#8a7a63', '#a39a86', '#7d6a55'][i % 3], sw('#6d7577')); x += 17; }
          else if (v < 0.5) { const p = [c[0] + e * 3, Y, zm], wl = ['#9a9484', '#8b8473', '#7f6f5c'][Math.floor(hs(i, code + 8) * 3)], dr = ['#5f7268', '#7a5a48', '#6b7078'][Math.floor(hs(i, code + 9) * 3)]; FRT.rb(Q, p, 0, 0, 0, 0, 17, 4.6, 9, wl); FRT.gab(Q, p, 0, 4.6, 17, 9, 2.1, sw('#75604f'), wl); for (const z of [-1, 1]) for (const a of [-5.2, 0.4, 5.6]) { FRT.rb(Q, p, 0, a, 0, z * 4.5, 3.2, 3.1, 0.12, dr); FRT.rb(Q, p, 0, a, 1.5, z * 4.57, 0.08, 0.5, 0.08, '#cfc9bb'); FRT.rb(Q, p, 0, a, 3.25, z * 4.95, 4.0, 0.08, 1.1, sw('#6f6b62')); } x += 24; } /* 倉庫：引き戸とひさし */
          else if (v < 0.68) { const w = 12; FRT.gab(Q, [c[0], Y, c[2]], 0, 2.3, w, 2.6, 0.35, sw('#6f8077'), '#8b887f'); for (let k = 0; k <= 4; k++) for (const z of [-1, 1]) Q.bx(c[0] - w / 2 + k * w / 4, Y, c[2] + z, 0.08, 2.3, 0.08, '#6d7577'); for (let k = 0; k < 16; k++) { if (hs(k, code + i) < 0.25) continue; const bx = c[0] - w / 2 + 0.5 + k * 0.72, col = ['#2f3f52', '#7a2f2a', '#39443a', '#8b8f92'][k % 4]; for (const z of [-0.5, 0.52]) { const n = 12, o = [bx, Y + 0.34, c[2] + z], q = (t) => [bx, o[1] + Math.sin(t) * 0.31, o[2] + Math.cos(t) * 0.31]; for (let a = 0; a < n; a++) Q.bar(q(a / n * 6.2832), q((a + 1.1) / n * 6.2832), 0.022, '#23211f'); for (let a = 0; a < 3; a++) Q.bar(q(a * 1.0472), q(a * 1.0472 + 3.1416), 0.005, '#9a9a96'); } Q.bar([bx, Y + 0.6, c[2] - 0.45], [bx, Y + 0.6, c[2] + 0.45], 0.03, col); Q.bar([bx, Y + 0.33, c[2] - 0.45], [bx, Y + 0.88, c[2] - 0.3], 0.025, col); Q.bx(bx, Y + 0.88, c[2] - 0.32, 0.14, 0.06, 0.24, '#1c1b1a'); } x += 16; }
          else if (v < 0.86) { for (let k = 0; k < 3; k++) if (hs(k + i, code) < 0.8) carQ(c[0] + k * 2.7 * e, zm, ['#e7e5e0', '#7d8d99', '#8a3b30', '#c9c2ae', '#3f5a48'][Math.floor(hs(k, code + i) * 5)]); x += 13; }
          else { for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) FRT.rb(Q, c, (k % 2) * Math.PI / 2, 0, k * 0.2, (j - 2) * 0.48, 2.2, 0.17, 0.24, ['#5b4c3e', '#66564a', '#51443a'][(k + j) % 3], sw('#6a5b4d')); x += 8; }
          if (hs(i, code + 3) < 0.55) treeQ(seg(x - 3), P.front + 4 + hs(i, 9) * 4); } } }
    const g = Q.done(); put(g); };
  return { widths, plan, soil, build, land, field, dens, cover };
};
