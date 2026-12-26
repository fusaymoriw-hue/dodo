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
  // 何をどこに置くか（地面の色・家の列の位置も、これを見て決める）
  const plan = (row, beta, L, type) => {
    const W = widths(row, beta), small = type === 'small', plaza = L.regions.find((r) => r.tag === 'plaza'), xB = Math.max(Math.abs(plaza.x0), Math.abs(plaza.x1)) + 5, y = {};
    for (const zs of [1, -1]) { const cap = zs > 0 ? 58 : 38, a = Math.min(cap, W[zs][1]), b = Math.min(cap, W[zs][-1]), m = Math.max(a, b); if (m < 14 || (small && zs < 0)) continue;
      y[zs] = { m, zc: zs > 0 ? L.zMax - 5.4 : 5.4, w: (x) => Math.max(a - Math.max(0, -x) / 4.5, b - Math.max(0, x) / 4.5) }; }
    const back = y[1] ? y[1].zc + y[1].m + 4.5 : L.zMax + (small ? 7 : 8.5), front = plaza.z0; // back＝線路の向こうの柵
    const side = y[-1] ? Math.min(front, y[-1].zc - y[-1].m - 4.5) : front;
    return { y, xB, small, plaza, back, roadB: back + 4.2, houseB: back + (small ? 9 : 14), front, roadF: small ? null : Math.min(front - 4.4, side - 4.4), houseF: small ? -44 : Math.min(front - 15, side - 15), type };
  };
  // 地面の「土と砂利」の度合い（0＝草、1.3＝ほとんど土）
  const soil = (P, L, urb, x, z) => {
    const town = urb > 0.6 ? 1.25 : urb > 0.3 ? 0.95 : 0.45, ed = (d) => Math.max(0, Math.min(1, d));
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
  return { widths, plan, soil, build };
};
