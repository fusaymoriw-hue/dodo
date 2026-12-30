// v15.78f174 駅の架線柱・はり・碍子・架線。1978〜84年の駅の写真（神戸1982の白い組み鉄骨の柱と腕金、小倉・甲府・広島の鉄骨のはり、錦糸町のコンクリート柱）を手本にした
//   これまでは、飾りのない角柱と細い棒が、1番線のホームの白線の上に立っていた
window.__SW_MAST = (K) => {
  const { T, cache, canvasTex } = K;
  const buf = () => ({ P: [], N: [], I: [] });
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const quad = (B, a, b, c, d) => { const n = nrm(cross(sub(b, a), sub(c, a))), k = B.P.length / 3; for (const p of [a, b, c, d]) { B.P.push(...p); B.N.push(...n); } B.I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  // 2点を結ぶ棒（s=1 なら太さの分だけ角の4面、端はふさがない）
  const bar = (B, a, b, w, t = w) => { const u = nrm(sub(b, a)), h = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], v = nrm(cross(u, h)), q = cross(v, u);
    const c = (p, i, j) => add(add(p, v, i * w / 2), q, j * t / 2), k = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let i = 0; i < 4; i++) { const [p0, p1] = k[i], [q0, q1] = k[(i + 1) % 4]; quad(B, c(a, p0, p1), c(b, p0, p1), c(b, q0, q1), c(a, q0, q1)); } };
  const boxB = (B, x, y0, y1, z, w, d) => { bar(B, [x, y0, z], [x, y1, z], d, w); quad(B, [x - w / 2, y1, z - d / 2], [x - w / 2, y1, z + d / 2], [x + w / 2, y1, z + d / 2], [x + w / 2, y1, z - d / 2]); };
  // 平たい帯（レーシングバー）。面の向きは表裏どちらからも見える材料にまかせる
  const strap = (B, a, b, w, n) => { const u = nrm(sub(b, a)), v = cross(n, u); quad(B, add(a, v, w / 2), add(a, v, -w / 2), add(b, v, -w / 2), add(b, v, w / 2)); };
  const drum = (B, x, y0, y1, z, r0, r1, n = 10) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; quad(B, [x + Math.cos(b) * r0, y0, z + Math.sin(b) * r0], [x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0], [x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1], [x + Math.cos(b) * r1, y1, z + Math.sin(b) * r1]); } };
  const M = (k, o) => cache[k] || (cache[k] = new T.MeshStandardMaterial(o));

  // 組み鉄骨の柱：すみに山形鋼4本、4面に斜めの帯。上ほど細い
  const lattice = (S, x, z, y0, y1) => { const w0 = 0.25, w1 = 0.15, wa = (y) => w0 + (w1 - w0) * (y - y0) / (y1 - y0), n = Math.round((y1 - y0 - 0.5) / 0.46), ya = y0 + 0.4;
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bar(S, [x + i * w0, y0, z + j * w0], [x + i * w1, y1, z + j * w1], 0.07);
    boxB(S, x, y0, ya, z, w0 * 2 + 0.06, w0 * 2 + 0.06); // 根もとの板
    for (let k = 0; k < n; k++) { const a = ya + (y1 - ya) * k / n, b = ya + (y1 - ya) * (k + 1) / n, wA = wa(a), wB = wa(b), s = k % 2 ? 1 : -1;
      for (const f of [1, -1]) { strap(S, [x - s * wA, a, z + f * (wA + 0.02)], [x + s * wB, b, z + f * (wB + 0.02)], 0.055, [0, 0, f]); strap(S, [x + f * (wA + 0.02), a, z + s * wA], [x + f * (wB + 0.02), b, z - s * wB], 0.055, [f, 0, 0]); } }
    boxB(S, x, y1 - 0.06, y1, z, w1 * 2 + 0.08, w1 * 2 + 0.08); };
  // 組み鉄骨のはり
  const truss = (S, x, z0, z1, y, h, d) => { for (const i of [1, -1]) for (const v of [y, y + h]) bar(S, [x + i * d / 2, v, z0], [x + i * d / 2, v, z1], 0.07);
    const n = Math.max(2, Math.round((z1 - z0) / (h * 1.25))); for (let k = 0; k < n; k++) { const a = z0 + (z1 - z0) * k / n, b = z0 + (z1 - z0) * (k + 1) / n, s = k % 2;
      for (const i of [1, -1]) { strap(S, [x + i * d / 2, y + (s ? h : 0), a], [x + i * d / 2, y + (s ? 0 : h), b], 0.06, [i, 0, 0]); }
      strap(S, [x + (s ? 1 : -1) * d / 2, y, a], [x + (s ? -1 : 1) * d / 2, y, b], 0.05, [0, 1, 0]); strap(S, [x + (s ? 1 : -1) * d / 2, y + h, a], [x + (s ? -1 : 1) * d / 2, y + h, b], 0.05, [0, 1, 0]); } };
  // 碍子の連なり（下向き）
  const insul = (I, x, y1, z, n = 3) => { for (let k = 0; k < n; k++) { const y = y1 - k * 0.12; drum(I, x, y - 0.075, y - 0.02, z, 0.105, 0.045, 8); drum(I, x, y - 0.09, y - 0.075, z, 0.035, 0.105, 8); } return y1 - n * 0.12; };

  // tracks=[z…] 線路のまん中、zs=[手前の柱, 向こうの柱]、xs=柱の場所、base(x,i)=柱の根もとの高さ
  const build = (scene, o) => {
    const S = buf(), C = buf(), W = buf(), I = buf(), D = buf(), big = !!o.big, solo = o.tracks.length === 1 && !big, zA = solo ? o.tracks[0] - 1.35 : o.zs[0], zB = o.zs[1], span = zB - zA, h = big ? Math.min(0.9, 0.42 + span * 0.008) : 0.34, Yb = 6.05, topY = Yb + h + 0.75;
    const plates = [];
    const xs = o.xs.slice().sort((a, b) => a - b), MY = 5.62; // ちょう架線の、つり下げ点の高さ
    xs.forEach((x, n) => {
      [zA, zB].forEach((z, i) => { if (solo && !i) return; /* 単線は片側の柱から腕を出す */ const y0 = o.base(x, i);
        if (big) lattice(S, x, z, y0, topY); else { drum(C, x, y0, topY, z, 0.17, 0.115, 12); drum(C, x, topY - 0.001, topY, z, 0.115, 0.01, 12); for (const y of [Yb + 0.04, Yb + h - 0.04, y0 + 2.6]) drum(S, x, y - 0.03, y + 0.03, z, 0.165, 0.165, 12); }
        plates.push([x, 1.9, z, i ? -1 : 1, big ? 0.27 : 0.165, o.no0 + n * 2 + i]); });
      truss(S, x, zA, zB, Yb, h, big ? 0.42 : 0.26);
      if (solo) bar(S, [x, topY - 0.12, zB], [x, Yb + h, zA + 0.9], 0.03);
      // いちばん上の腕金と、き電線の碍子
      bar(S, [x, topY - 0.22, zB - 0.75], [x, topY - 0.22, zB + 0.75], 0.075); for (const dz of [-0.65, 0.65]) insul(I, x, topY + 0.2, zB + dz, 3);
      for (const z of o.tracks) { // 線路ごと：碍子でちょう架線をつり、わきの管からトロリ線をおさえる腕を出す
        const yi = insul(I, x, Yb, z, 3); bar(D, [x, yi + 0.04, z], [x, MY - 0.02, z], 0.045);
        const s = n % 2 ? 1 : -1, zp = z + s * 0.95; bar(S, [x, 4.8, zp], [x, Yb, zp], 0.06); insul(I, x, 5.05, zp, 2);
        bar(D, [x, 4.88, zp], [x, 4.78, z + s * 0.15], 0.04); bar(D, [x, 4.78, z + s * 0.15], [x, 4.63, z + s * 0.02], 0.022); }
    });
    // 架線：トロリ線はまっすぐ、ちょう架線は柱の間でたるむ
    const X0 = -130, X1 = 130, pt = [X0, ...xs, X1], sagY = (x) => { let i = 0; while (i < pt.length - 2 && x > pt[i + 1]) i++; const a = i ? pt[i] : pt[1] - 40, b = i < pt.length - 2 ? pt[i + 1] : pt[pt.length - 2] + 40, u = (x - a) / (b - a), L = (b - a) / 40; return MY - 2.6 * L * L * u * (1 - u); };
    for (const z of o.tracks) { for (let x = X0; x < X1; x += 13) bar(W, [x, 4.61, z], [x + 13, 4.61, z], 0.016);
      for (let x = X0; x < X1; x += 4) bar(W, [x, sagY(x), z], [Math.min(X1, x + 4), sagY(Math.min(X1, x + 4)), z], 0.015);
      for (let x = X0 + 2; x < X1; x += 5) { const y = sagY(x); if (y > 4.7) bar(W, [x, 4.61, z], [x, y, z], 0.009); } }
    const fy = (x) => { const y = sagY(x); return topY + 0.2 + (y - MY) * 0.7; };
    for (const dz of [-0.65, 0.65]) for (let x = X0; x < X1; x += 5) bar(W, [x, fy(x), zB + dz], [x + 5, fy(x + 5), zB + dz], 0.022);
    const mesh = (B, m) => { if (!B.I.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(B.P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(B.N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(B.P.length / 3 * 2), 2)); g.setIndex(B.I); const q = new T.Mesh(g, m); q.userData.keep = true; if (m !== wireM) q.castShadow = true; scene.add(q); return q; };
    const col = ['#a3a8a6', '#8e938f', '#77716a'][o.no0 % 3], wireM = M('mastWire', { color: '#2b2826', roughness: 0.8 });
    mesh(S, M('mastS' + col, { color: col, roughness: 0.75, metalness: 0.1, side: T.DoubleSide })); mesh(C, M('mastC', { color: '#a9a59b', roughness: 0.95 })); mesh(D, wireM); mesh(W, wireM);
    mesh(I, M('mastI', { color: '#e9e6dc', roughness: 0.35, side: T.DoubleSide }));
    // 柱の番号札（白地に黒の数字）。1枚の絵に全部を書いて、まとめて貼る
    const NC = 4, NR = Math.ceil(plates.length / NC), t = canvasTex(NC * 96, NR * 64, (g) => plates.forEach((p, k) => { g.save(); g.translate(k % NC * 96, (k / NC | 0) * 64); g.fillStyle = '#f1efe6'; g.fillRect(0, 0, 96, 64); g.strokeStyle = '#33383d'; g.lineWidth = 4; g.strokeRect(4, 4, 88, 56); g.fillStyle = '#15181b'; g.font = 'bold 42px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(p[5]), 48, 34); g.restore(); }));
    const B = buf(), U = []; plates.forEach(([x, y, z, s, r], k) => { const zz = z + s * (r + 0.02), w = 0.135 * s, u0 = k % NC / NC, v1 = 1 - (k / NC | 0) / NR, u1 = u0 + 1 / NC, v0 = v1 - 1 / NR; quad(B, [x - w, y, zz], [x + w, y, zz], [x + w, y + 0.18, zz], [x - w, y + 0.18, zz]); U.push(u0, v0, u1, v0, u1, v1, u0, v1); });
    const pm = mesh(B, new T.MeshStandardMaterial({ map: t, roughness: 0.6 })); if (pm) { pm.castShadow = false; pm.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); }
  };
  const mesh = (scene, B, m, sh) => { if (!B.I.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(B.P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(B.N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(B.P.length / 3 * 2).map((_, k) => B.P[(k >> 1) * 3 + (k & 1) * 2]), 2)); g.setIndex(B.I); const q = new T.Mesh(g, m); q.userData.keep = true; q.castShadow = sh !== false; q.receiveShadow = true; scene.add(q); return q; };
  // v15.78f370 走っている間の線路の架線柱。単線は片側のコンクリート柱から腕を出し、複線は両側の柱に組み鉄骨のはりをわたす。ちょう架線は碍子でつり、トロリ線はわきの腕でおさえる
  //   手本：大糸線の架線柱の写真（片側の柱から、斜めの支えのついた腕金。Commons の Ooito-Line-triangle-pole）
  const rideMast = (tz, ps, my, lite) => { const key = 'rm' + tz.map((z) => z.toFixed(2)) + ps + my.toFixed(2) + lite; if (cache[key]) return cache[key];
    const C = buf(), S = buf(), I = buf(), D = buf(), lo = Math.min(...tz), hi = Math.max(...tz), solo = tz.length === 1, Yb = 6.0, nd = lite ? 6 : 10;
    const post = (z, top) => { drum(C, 0, -2.0, top, z, 0.19, 0.12, nd); drum(C, 0, top - 0.001, top, z, 0.12, 0.005, nd); };
    if (solo) { const zt = tz[0], zp = zt + ps * 2.6; post(zp, 6.75);
      for (const dx of lite ? [0] : [-0.13, 0.13]) { bar(S, [dx, Yb, zp + ps * 0.22], [dx, Yb, zt - ps * 0.55], 0.09); bar(S, [dx, 5.05, zp], [dx, Yb, zt + ps * 1.3], 0.055); }
      if (!lite) for (const [y, z] of [[Yb, zp + ps * 0.18], [Yb, zt - ps * 0.5]]) bar(S, [-0.17, y, z], [0.17, y, z], 0.07);
    } else { const z0 = lo - 2.6, z1 = hi + 2.6; post(z0, 6.75); post(z1, 6.75);
      if (lite) bar(S, [0, Yb + 0.2, z0], [0, Yb + 0.2, z1], 0.3, 0.3);
      else { for (const dx of [-0.15, 0.15]) for (const y of [Yb, Yb + 0.42]) bar(S, [dx, y, z0], [dx, y, z1], 0.065); const n = Math.round((z1 - z0) / 0.55); for (let k = 0; k < n; k++) { const a = z0 + (z1 - z0) * k / n, b = z0 + (z1 - z0) * (k + 1) / n, u = k % 2; for (const dx of [-0.15, 0.15]) bar(S, [dx, Yb + (u ? 0.42 : 0), a], [dx, Yb + (u ? 0 : 0.42), b], 0.035); } } }
    if (!lite) for (const zt of tz) bar(S, [-0.19, Yb - 0.02, zt], [0.19, Yb - 0.02, zt], 0.09); // 碍子をつる受け金具
    for (const zt of tz) { const s = solo ? ps : zt <= (lo + hi) / 2 ? -1 : 1, zq = zt + s * 0.95, yi = lite ? Yb - 0.2 : insul(I, 0, Yb - 0.03, zt, 2); bar(D, [0, yi + 0.03, zt], [0, my, zt], 0.035);
      bar(S, [0, 4.98, zq], [0, Yb, zq], 0.055); if (!lite) insul(I, 0, 5.02, zq, 1); bar(D, [0, 4.92, zq], [0, 4.8, zt + s * 0.12], 0.035); bar(D, [0, 4.8, zt + s * 0.12], [0, 4.61, zt], 0.022); }
    const geo = (B) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(B.P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(B.N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(B.P.length / 3 * 2), 2)); g.setIndex(B.I); return g; };
    return (cache[key] = [[C, '#a5a198'], [S, '#666d69'], [I, '#dcd9cf'], [D, '#3a3836']].filter((q) => q[0].I.length).map(([B, c]) => [geo(B), c])); };
  return { build, mesh, rideMast, H: { buf, bar, quad, boxB, strap, drum } };
};
