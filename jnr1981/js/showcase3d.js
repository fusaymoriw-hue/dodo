// v15.74z15 見本の1区間（小田原→熱海）を手作りで作り込む。station_walk3d.js の車窓（rideChunk）から呼ばれる。
// データは js/jnr1981_showcase.js（scripts/showcase/make_showcase.py）。本物の線路の形の上の位置（s=小田原からのm）で物を置く。
(function () {
  const DATA = window.JNR_SHOWCASE_DATA; if (!DATA) return;
  const lerp = (a, b, t) => a + (b - a) * t, smo = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const tab = (A, x) => { if (x <= A[0][0]) return A[0][1]; for (let i = 1; i < A.length; i++) if (A[i][0] >= x) { const t = (x - A[i - 1][0]) / ((A[i][0] - A[i - 1][0]) || 1); return lerp(A[i - 1][1], A[i][1], t); } return A[A.length - 1][1]; };
  const ptAt = (d, r) => { const P = d.pts, k = Math.max(0, Math.min(P.length - 2, Math.floor(r / 100))), a = P[k], b = P[k + 1], t = Math.max(0, Math.min(1, (r - a[0]) / ((b[0] - a[0]) || 1)));
    return { x: lerp(a[1], b[1], t), y: lerp(a[2], b[2], t), th: Math.atan2(b[2] - a[2], b[1] - a[1]) }; };

  // ride の距離 sR ⇔ 本物の距離 r（区間ごとに一次式）
  function Show(R) { this.R = R; this.parts = []; this.far = null; }
  Show.prototype.add = function (sg, m, d) {
    const N = sg.rows.length, st = m.st, c0 = st > 0 ? -m.ia : m.ia + 1; // rowpos = k0 + st*F*n + c0
    const A = sg.s0 + (m.k0 + c0) / N * sg.Dtot, B = st * (m.n / d.L) / N * sg.Dtot; // sR = A + B*r
    const ra = (sg.s0 + m.k0 / N * sg.Dtot - A) / B, rb = (sg.s0 + (m.k1 + 1) / N * sg.Dtot - A) / B;
    this.parts.push({ d, A, B, sw: st < 0, r0: Math.max(0, Math.min(ra, rb)), r1: Math.min(d.L, Math.max(ra, rb)) });
  };
  Show.prototype.at = function (sR) { for (const p of this.parts) { const r = (sR - p.A) / p.B; if (r >= p.r0 - 1 && r <= p.r1 + 1) return { p, r: Math.max(0, Math.min(p.d.L, r)) }; }
    for (const p of this.parts) { const r = (sR - p.A) / p.B; if (r > p.r1 && r <= p.r1 + 320 && r <= p.d.L) return { p, r }; } return null; }; // v15.78f1 駅の先（次の区間のデータが来る前）も少し続ける
  Show.prototype.sOf = function (p, r) { return p.A + p.B * r; };
  // 線路の左右：データの side（+1 = 小田原→熱海の向きの右）→ この車窓のローカルの z の向き
  Show.prototype.loc = function (p, side) { return (p.sw ? -side : side) * (this.R.dir || 1); };
  Show.prototype.hsAt = function (sR, sl) { const q = this.at(sR); if (!q) return 0; if (this.loc(q.p, q.p.d.sea) !== sl) return 0; return tab(q.p.d.hs, q.r); };
  Show.prototype.elAt = function (sR) { const q = this.at(sR); if (!q) return 0; for (const n of q.p.d.near) if (n.k === 'shiraito' && q.r > n.s0 - 4 && q.r < n.s1 + 4) return 30; return 0; };

  // 土地の読みかえ：区分9（その他の用地）は城の公園・崖の斜面など。工場にしない
  Show.prototype.kindAt = function (sR, sl, b0, kind) { const q = this.at(sR); if (!q) return null; const d = q.p.d;
    for (const n of d.near) if (n.k === 'castle' && Math.abs(q.r - n.s) < 110 && this.loc(q.p, n.side) === sl && b0 >= 26) return 'skip';
    if (kind === 'open') return q.r > 2400 && q.r < 12000 ? 'waste' : 'grove'; return null; };
  // ───── 近くの物（区画ごと） ─────
  Show.prototype.chunk = function (a) {
    const R = this.R, dir = R.dir || 1, u0 = a.x0, u1 = a.x0 + a.RIDE_CH;
    const q0 = this.at(a.sOf(u0)), q1 = this.at(a.sOf(u1)); const q = q0 || q1; if (!q) return;
    if (!this.waterCol && a.M.water && a.M.water.color) this.waterCol = a.M.water.color.clone();
    const p = q.p, d = p.d, rA = Math.min(q0 ? q0.r : q.r, q1 ? q1.r : q.r), rB = Math.max(q0 ? q0.r : q.r, q1 ? q1.r : q.r);
    const uOf = (r) => R.uDep + dir * this.sOf(p, r), zOf = (side, dd) => a.zc + this.loc(p, side) * dd;
    const lift = (n0, x, z) => { const h = a.GH(x, z); for (let k = n0; k < a.g.children.length; k++) { const o = a.g.children[k]; o.position.y += h; } };
    const hsHere = tab(d.hs, (rA + rB) / 2), seaL = this.loc(p, d.sea), M = a.M, vb = a.vb, rnd = a.rnd, pick = a.pick;
    const shoreD = () => { const sh = [[12, 0], [90, 1], [175, 2]]; const row = window.__swDev && window.__swDev.landRowAt(R, a.sOf(a.cx)); if (!row) return null; const right = seaL === dir; for (const [dd, j] of sh) { const c = row[(right ? 4 : 1) + j]; if (c === 15 || c === 14) return dd; } return null; };
    for (const n of d.near) {
      if (n.k === 'castle' && n.s >= rA && n.s < rB) this.castle(a, uOf(n.s), zOf(n.side, n.d), lift);
      if (n.k === 'shiraito' && rB > n.s0 && rA < n.s1) this.truss(a, d, n, uOf, rA, rB);
      if (n.k === 'port' && rB > n.s0 && rA < n.s1) { const sd = this.loc(p, n.side); this.port(a, sd, hsHere); }
      if (n.k === 'road' && rB > n.s0 && rA < n.s1 && !a.tun && !a.EL) { const sh = shoreD(); if (sh != null) this.road(a, seaL, sh, hsHere); }
      if (n.k === 'mikan' && rB > n.s0 && rA < n.s1 && !a.tun) for (const sd of [-1, 1]) this.mikan(a, sd, lift);
      if (n.k === 'onsen' && rB > n.s0 && rA < n.s1 && !a.tun) this.onsen(a, -seaL, lift);
      if (n.k === 'hotels' && rB > n.s0 && rA < n.s1 && !a.tun) this.hotels(a, seaL, lift);
    }
  };
  // 小田原城の天守（三重四階、白い壁と黒っぽい瓦、石垣の天守台。1960年の再建）
  Show.prototype.castle = function (a, x, z, lift) {
    const g = a.g, M = a.M, n0 = g.children.length, B = (w, h, dd, y, col, m) => { const o = a.box(g, w, h, dd, x, y, z, m || M.vc); o.userData.col = col; o.castShadow = o.receiveShadow = true; return o; };
    for (let k = 0; k < 4; k++) { const o = B(30 - k * 1.6, 2.4, 26 - k * 1.6, -1.0 + k * 2.4, '#a8a08c', M.stone); o.userData.noLift = false; } // 石垣（反りの代わりに段々）
    const fl = [[19, 15, 5.2], [16, 12.5, 4.2], [12.5, 10, 3.8], [9, 7.5, 3.6]]; let y = -1.0 + 9.6;
    fl.forEach(([w, dd, h], k) => { B(w, h, dd, y, '#f1efe8', M.wallP); for (const sz of [-1, 1]) for (let wx = -w / 2 + 1.6; wx < w / 2 - 1; wx += 2.6) { const o = a.box(g, 0.9, 0.9, 0.06, x + wx, y + h * 0.45, z + sz * (dd / 2 + 0.03), M.vc); o.userData.col = '#2a2a2a'; }
      y += h; const lk = { kind: k === 3 ? 'irimoya' : 'hip', axis: 'x', rise: k === 3 ? 0.55 : 0.32, over: k === 3 ? 1.3 : 1.6 }, b4 = g.children.length;
      a.putRoof(g, lk, w, dd, x, y, z, M.roofK, M.wallP); g.children.slice(b4).forEach((m, j) => { m.userData.col = j === 0 ? '#4a4f55' : '#f1efe8'; m.castShadow = true; });
      if (k < 3) y += 0.9; });
    for (const sx of [-1, 1]) { const o = a.box(g, 0.5, 1.4, 0.5, x + sx * 3.2, y + 2.2, z, M.vc); o.userData.col = '#c9a227'; } // しゃちほこ
    lift(n0, x, z);
    for (let k = 0; k < 18; k++) { const ang = rnd2() * 6.28, r = 20 + rnd2() * 26, tx = x + Math.cos(ang) * r, tz = z + Math.sin(ang) * r, m0 = g.children.length; a.tree(g, a.vb, tx, tz, a.R, a.pick, rnd2() < 0.6 ? 'pine' : null); lift(m0, tx, tz); }
  };
  let sr = 7; const rnd2 = () => { sr = (sr * 16807) % 2147483647; return (sr - 1) / 2147483646; };
  // 白糸川橋梁：上路ワーレントラス（国鉄時代は白）、コンクリートの高い橋脚、谷の底に根府川の家と川
  Show.prototype.truss = function (a, d, n, uOf, rA, rB) {
    const g = a.g, R = this.R, tz = [a.zc].concat(R.double ? [a.zc + R.dz2] : []), z0 = Math.min(...tz) - 2.4, z1 = Math.max(...tz) + 2.4, zm = (z0 + z1) / 2, col = '#e6e4dc', H = 6.2, yT = -1.35, yB = yT - H;
    const uA = uOf(Math.max(n.s0, rA)), uB = uOf(Math.min(n.s1, rB)), ua = Math.min(uA, uB), ub = Math.max(uA, uB), us = Math.min(uOf(n.s0), uOf(n.s1)), ue = Math.max(uOf(n.s0), uOf(n.s1));
    const P = 7.6; // パネルの長さ
    for (const z of [z0 + 0.4, z1 - 0.4]) {
      a.vb(ub - ua, 0.5, 0.45, (ua + ub) / 2, yT - 0.5, z, col, true); a.vb(ub - ua, 0.6, 0.5, (ua + ub) / 2, yB, z, col, true);
      for (let k = Math.ceil((ua - us) / P); us + k * P <= ub; k++) { const x = us + k * P; if (x < ua - 0.01) continue;
        a.vb(0.32, H, 0.32, x, yB, z, col, true); // 垂直材
        if (x + P <= ue + 0.01 && x + P / 2 <= ub + P / 2) { const dg = a.vb(Math.hypot(P, H), 0.36, 0.36, x + P / 2, yB + H / 2 - 0.18, z, col, true); dg.rotation.z = (k % 2 ? 1 : -1) * Math.atan2(H, P); } } }
    for (let x = Math.ceil(ua / P) * P; x <= ub; x += P) a.vb(0.3, 0.3, z1 - z0, x, yB + 0.1, zm, col); // 下の横つなぎ
    a.vb(ub - ua, 0.14, z1 - z0 + 1.2, (ua + ub) / 2, -1.2, zm, '#4a3e34'); // 歩み板・まくら木の下
    for (const ez of [z0 - 0.3, z1 + 0.3]) a.vb(ub - ua, 0.06, 0.06, (ua + ub) / 2, -0.05, ez, '#8a8a86');
    const Lb = ue - us; for (const f of [1 / 3, 2 / 3]) { const px = us + Lb * f; if (px >= ua && px < ub) a.vb(4.2, 31, z1 - z0 + 2, px, yB - 31, zm, '#9e9a90', true); } // 橋脚
    for (const px of [us, ue]) if (px >= ua - 1 && px < ub + 1) a.vb(3, 9, z1 - z0 + 4, px, yB - 3, zm, '#a19c90', true); // 橋台
    const mid = (us + ue) / 2; if (mid >= ua && mid < ub) { const wt = a.box(g, 9, 0.05, 900, mid, -1.07 - 30 - 0.6, zm, a.M.water); wt.userData.noLift = true; for (let k = 0; k < 16; k++) { const bx = mid + (a.rnd() - 0.5) * 12, bz = zm + (a.rnd() - 0.5) * 300, rk = a.vb(1 + a.rnd() * 2, 0.8, 1 + a.rnd() * 2, bx, -1.07 - 30 - 0.7, bz, '#8f8a80'); rk.userData.noLift = true; } } // 白糸川の流れと川原の石
  };
  // 早川の漁港：防波堤・漁船・岸壁（海面は線路より hs 下）
  Show.prototype.port = function (a, sd, hs) {
    const g = a.g, M = a.M, yW = -1.22 - hs, x0 = a.x0, W = a.RIDE_CH;
    a.vb(W, 1.6, 10, x0 + W / 2, yW - 0.4, a.zc + sd * 120, '#a7a295').userData.noLift = true; // 岸壁
    a.vb(W, 2.2, 5, x0 + W / 2, yW - 0.6, a.zc + sd * 245, '#b4afa2').userData.noLift = true; // 防波堤
    for (let k = 0; k < 4; k++) { if (a.rnd() < 0.3) continue; const bx = x0 + 6 + a.rnd() * (W - 12), bz = a.zc + sd * (132 + a.rnd() * 90), L = 9 + a.rnd() * 6;
      const h = a.vb(L, 1.5, 2.8, bx, yW - 0.5, bz, '#f2f0ea', true); h.userData.noLift = true; const c = a.vb(2.6, 1.6, 2.0, bx - L * 0.15, yW + 1.0, bz, '#e9e6dc', true); c.userData.noLift = true;
      const m = a.vb(0.15, 4.5, 0.15, bx + L * 0.2, yW + 1.0, bz, '#d8d4c8'); m.userData.noLift = true; const st = a.vb(L, 0.25, 2.85, bx, yW + 0.2, bz, a.pick(['#2f5d8a', '#b91c1c', '#1f7a4a'])); st.userData.noLift = true; }
  };
  // 国道135号：海ぞいの崖の下を走る道。ガードレール・車・消波ブロック（テトラポッド）
  Show.prototype.road = function (a, sd, shore, hs) {
    const x0 = a.x0, W = a.RIDE_CH, dRoad = Math.max(18, shore - 7), yR = a.GH(a.cx, a.zc + sd * dRoad);
    const ok = yR < -6; if (!ok) return; // 崖の下にあるときだけ
    const o = a.vb(W + 0.4, 0.5, 7.5, a.cx, yR - 1.4, a.zc + sd * dRoad, '#6c6b66'); o.userData.noLift = true;
    for (const e of [-3.8, 3.8]) { const gr = a.vb(W, 0.3, 0.08, a.cx, yR - 0.5, a.zc + sd * (dRoad + e), '#e8e8e2'); gr.userData.noLift = true; }
    if (a.rnd() < 0.7) { const cz = a.zc + sd * (dRoad + (a.rnd() < 0.5 ? -1.8 : 1.8)), cx = x0 + a.rnd() * W; const c = a.vb(4.4, 1.4, 1.7, cx, yR - 0.9, cz, a.pick(['#e8e4da', '#b91c1c', '#1e3a8a', '#d6d3c8', '#3f6212', '#f5c400'])); c.userData.noLift = true; const c2 = a.vb(2.2, 0.6, 1.6, cx - 0.2, yR + 0.5, cz, '#2b3440'); c2.userData.noLift = true; }
    const yS = -1.22 - hs; for (let k = 0; k < 14; k++) { const t = a.vb(1.8, 1.8, 1.8, x0 + a.rnd() * W, yS - 0.9, a.zc + sd * (dRoad + 6 + a.rnd() * 7), '#b9b6ae'); t.userData.noLift = true; t.rotation.set(a.rnd() * 3, a.rnd() * 3, a.rnd() * 3); }
  };
  // みかん畑：斜面の石垣の段々と、低い木（実が色づく）
  Show.prototype.mikan = function (a, sd, lift) {
    const row = window.__swDev && window.__swDev.landRowAt(this.R, a.sOf(a.cx)); if (!row) return; const right = sd === (this.R.dir || 1);
    const cl = [row[(right ? 4 : 1)], row[(right ? 5 : 2)], row[(right ? 6 : 3)]]; const g = a.g, M = a.M;
    for (let dd = 16; dd < 170; dd += 8.5) { const c = cl[dd < 90 ? 0 : 1]; if (c !== 2) continue;
      for (let x = a.x0 + 0.5; x < a.x0 + a.RIDE_CH - 0.5; x += 10) { const z = a.zc + sd * dd, h0 = a.GH(x + 5, z), h1 = a.GH(x + 5, z + sd * 8.5); const hw = Math.abs(h1 - h0), lo = Math.min(h0, h1, a.GH(x + 0.5, z), a.GH(x + 9.5, z)); if (hw < 0.6 || hw > 6 || Math.max(h0, h1) - lo > hw + 1.5) continue; // v15.78f56 横に傾いた所は石垣を置かない（宙に浮いた台に見えた）、下は地面に埋める
        const w = a.box(g, 10.2, Math.max(h0, h1) - lo + 2.6, 0.6, x + 5, lo - 3.3, z + sd * 0.3, M.stone); w.userData.col = '#9a927e'; w.receiveShadow = true; w.userData.noLift = true; }
      for (let k = 0; k < 5; k++) { const tx = a.x0 + 2 + a.rnd() * (a.RIDE_CH - 4), tz = a.zc + sd * (dd + 2 + a.rnd() * 4), n0 = g.children.length; a.tree(g, a.vb, tx, tz, this.R, a.pick, 'bush'); lift(n0, tx, tz);
        for (let f = 0; f < 3; f++) { const m = a.vb(0.22, 0.22, 0.22, tx + (a.rnd() - 0.5) * 2.2, 0.3 + a.rnd() * 1.2, tz + (a.rnd() - 0.5) * 2.2, '#e8901c'); m.position.y += a.GH(tx, tz); m.userData.noLift = true; } } }
  };
  // 湯河原の温泉宿（木造三〜四階、入母屋の屋根）
  Show.prototype.onsen = function (a, sd, lift) {
    const g = a.g, M = a.M; for (let k = 0; k < 2; k++) { if (a.rnd() < 0.35) continue; const x = a.x0 + 8 + a.rnd() * (a.RIDE_CH - 16), z = a.zc + sd * (70 + a.rnd() * 160), fl = 3 + Math.floor(a.rnd() * 2), w = 16 + a.rnd() * 10, dd = 10, h = fl * 3.2, n0 = g.children.length;
      const b = a.box(g, w, h, dd, x, -1.0, z, M.wallP); b.userData.col = a.pick(['#efe9da', '#e4dccb', '#d8cfbb']); b.castShadow = b.receiveShadow = true;
      for (let f = 0; f < fl; f++) { const r = a.box(g, w + 0.8, 0.2, dd + 1.2, x, -1.0 + (f + 1) * 3.2 - 0.3, z, M.vc); r.userData.col = '#6a5a48'; const wn = a.box(g, w - 2, 1.2, 0.06, x, -1.0 + f * 3.2 + 1.1, z - sd * (dd / 2 + 0.04), this.R.night ? M.lit : M.vc); if (wn.material === M.vc) wn.userData.col = '#3a3530'; }
      const b4 = g.children.length; a.putRoof(g, { kind: 'irimoya', axis: 'x', rise: 0.5, over: 0.8 }, w, dd, x, h - 1.0, z, M.roofK, M.wallP); g.children.slice(b4).forEach((m, j) => { m.userData.col = j === 0 ? '#555a5e' : '#efe9da'; });
      lift(n0, x, z); }
  };
  // 熱海の大きなホテル（1960〜70年代の鉄筋、屋上に看板）
  Show.prototype.hotels = function (a, sd, lift) {
    const g = a.g, M = a.M; for (let k = 0; k < 3; k++) { if (a.rnd() < 0.3) continue; const x = a.x0 + 6 + a.rnd() * (a.RIDE_CH - 12), z = a.zc + sd * (60 + Math.pow(a.rnd(), 0.8) * 380), fl = 5 + Math.floor(a.rnd() * 9), w = 18 + a.rnd() * 22, dd = 12 + a.rnd() * 6, h = fl * 3.1, n0 = g.children.length;
      const b = a.box(g, w, h, dd, x, -1.0, z, M.wallP); b.userData.col = a.pick(['#f2efe6', '#e9e2d0', '#dcd8cc', '#efe6d6', '#cfd4d6']); b.castShadow = b.receiveShadow = true;
      for (let f = 0; f < fl; f++) for (const fs of [-1, 1]) { const wn = a.box(g, w - 1.4, 1.1, 0.06, x, -1.0 + f * 3.1 + 1.2, z + fs * sd * (dd / 2 + 0.04), this.R.night && a.rnd() < 0.7 ? M.lit : M.vc); if (wn.material === M.vc) wn.userData.col = '#3c4652'; const bl = a.box(g, w + 0.2, 0.25, 0.9, x, -1.0 + f * 3.1 + 0.1, z + fs * sd * (dd / 2 + 0.4), M.vc); bl.userData.col = '#d8d4ca'; } // 海の側にも窓とベランダ
      if (a.rnd() < 0.6) { const s = a.box(g, Math.min(14, w * 0.6), 2.4, 0.3, x, -1.0 + h + 0.8, z, M.vc); s.userData.col = a.pick(['#c81e1e', '#1d4ed8', '#f4f1e8']); a.box(g, 0.3, 0.9, 0.3, x, -1.0 + h, z, M.vc).userData.col = '#777'; }
      lift(n0, x, z); }
  };

  // ───── 遠くの島・半島（毎フレーム、カメラのまわりの輪に置く） ─────
  const RING = 700, KC = 48;
  Show.prototype.frame = function (w) {
    const R = this.R, T = window.THREE_JNR, cam = w.camera; if (!T || !cam || !R) return;
    const sR = ((w.train.x + w.cine.carX) - R.uDep) * (R.dir || 1), q = this.at(sR);
    if (!this.far) { this.far = {}; const any = this.parts[0]; if (!any) return; for (const k of Object.keys(any.d.far)) { const N = (KC + 1) * 2, geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); const I = []; for (let i = 0; i < KC; i++) { const p = i * 2; I.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); } geo.setIndex(I);
        const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: '#7a8a96', fog: false, toneMapped: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = -1; (w.rw || w.scene).add(m); this.far[k] = m; } }
    const rw = window.__swDev && window.__swDev.landRowAt(R, sR), vis = !!(q && R.hidden && !(rw && rw[7] === 1)); /* トンネルの中では出さない */ for (const k in this.far) this.far[k].visible = vis; if (this.band) this.band.visible = vis; if (!vis) return;
    const d = q.p.d, P = ptAt(d, q.r), th = P.th + (q.p.sw ? Math.PI : 0), dir = R.dir || 1, u = w.train.x + w.cine.carX, F = R.F(u), phi = F.phi;
    const hs = tab(d.hs, q.r), cp = cam.getWorldPosition(new T.Vector3()), camASL = hs + cp.y + 1.22, base = -0.0012; // 島は水平線の上（地形の海の端 -camASL/470 との間は海の帯）
    const rc = w.ctx && w.ctx.ridges && w.ctx.ridges[0] ? w.ctx.ridges[0].m.material.color : new T.Color('#5b6a5a'), fc = w.scene.fog ? w.scene.fog.color : new T.Color('#b8c4cc');
    for (const k in this.far) { const m = this.far[k], cones = d.far[k].map(([x, y, h, r, f]) => { const vx = x - P.x, vy = y - P.y, D = Math.hypot(vx, vy); let al = th - Math.atan2(vy, vx); al = Math.atan2(Math.sin(al), Math.cos(al)); return { al, D, E: 1.7 * h / D * smo((D - 1500) / 1500), W: r / D, f }; /* 遠い山は人の目には大きく見えるので高さを1.7倍 */ });
      let lo = 9, hi = -9, Dm = 0; cones.forEach((c) => { lo = Math.min(lo, c.al - c.W); hi = Math.max(hi, c.al + c.W); Dm += c.D / cones.length; });
      const pos = m.geometry.attributes.position.array;
      for (let i = 0; i <= KC; i++) { const al = lo + (hi - lo) * i / KC; let e = 0; for (const c of cones) { const t = Math.abs(al - c.al) / c.W; if (t < 1) e = Math.max(e, c.E * (1 - Math.pow(t, 1 + 3 * c.f))); }
        const lx = dir * Math.cos(al), lz = dir * Math.sin(al), wx = lx * Math.cos(phi) + lz * Math.sin(phi), wz = -lx * Math.sin(phi) + lz * Math.cos(phi);
        const X = cp.x + wx * RING, Z = cp.z + wz * RING; pos.set([X, cp.y + RING * (base - 0.004), Z, X, cp.y + RING * (base + (e > 0 ? e : -0.004)), Z], i * 6); }
      m.geometry.attributes.position.needsUpdate = true;
      m.material.color.copy(rc).lerp(fc, Math.min(0.8, 0.18 + Dm / 140000)); if (window.__showDbg) m.material.color.set('#ff0000'); }
    this.seaBand(w, T, q, th, phi, dir, cp, camASL, fc);
  };

  // 海の帯：地形の海（〜470m）の先から水平線までを、輪の上の帯で（遠くの海はかすんで空の色に近づく）
  Show.prototype.seaBand = function (w, T, q, th, phi, dir, cp, camASL, fc) {
    const KB = 64, d = q.p.d, sl = this.loc(q.p, d.sea) * dir; // ローカルの海の側（+1=右）
    if (!this.band) { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array((KB + 1) * 2 * 3), 3)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array((KB + 1) * 2 * 3), 3)); const I = []; for (let i = 0; i < KB; i++) { const p = i * 2; I.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); } geo.setIndex(I);
      this.band = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: T.DoubleSide })); this.band.frustumCulled = false; this.band.renderOrder = -2; (w.rw || w.scene).add(this.band); }
    const b = this.band; b.visible = camASL > 4; if (!b.visible) return;
    const wc = (this.waterCol || new T.Color('#3d6680')).clone(), c0 = wc.clone().lerp(fc, 0.12), c1 = wc.clone().lerp(fc, 0.4), pos = b.geometry.attributes.position.array, col = b.geometry.attributes.color.array, e0 = -camASL / 470 - 0.002, e1 = -0.0006;
    for (let i = 0; i <= KB; i++) { const al = sl * Math.PI / 2 + (i / KB - 0.5) * Math.PI * 0.98, lx = dir * Math.cos(al), lz = dir * Math.sin(al), wx = lx * Math.cos(phi) + lz * Math.sin(phi), wz = -lx * Math.sin(phi) + lz * Math.cos(phi);
      const X = cp.x + wx * (RING - 8), Z = cp.z + wz * (RING - 8);
      pos.set([X, cp.y + (RING - 8) * e0, Z, X, cp.y + (RING - 8) * e1, Z], i * 6); col.set([c0.r, c0.g, c0.b, c1.r, c1.g, c1.b], i * 6); }
    b.geometry.attributes.position.needsUpdate = true; b.geometry.attributes.color.needsUpdate = true;
  };

  window.JNR_SHOW = {
    attach(R, sg, meta) { for (const m of meta) { const d = DATA[m.key]; if (!d) continue; if (!R.show) R.show = new Show(R); R.show.add(sg, m, d); } },
    clear(scene) { /* 車窓の場面ごと消える */ },
  };
})();
