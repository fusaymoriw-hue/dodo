// v15.78f169 雪国の冬の駅：線路の雪（レールのきわだけ溝になり、わきはラッセル車が寄せた雪の土手）、ホームの雪（屋根の外に積もり、乗る所は踏みかためた道、うしろへ雪かきの山）、ベンチ・駅名板の上の雪
//   これまで雪国の冬でも、線路の枕木とホームの石だたみは雪のない姿のままだった
window.__SW_SNOW = (K) => {
  const { T, box, mat } = K, sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };
  const ns = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = sm(0, 1, x - i), v = sm(0, 1, z - j); return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v; }; // なめらかな乱れ（0〜1）
  const WHITE = [0.86, 0.89, 0.94], TROD = [0.47, 0.49, 0.54], DIRT = [0.30, 0.29, 0.29], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // 格子の面。xs・zs の交点の高さ y(x,z) と色 c(x,z)。y が null の所は面を張らない
  const sheet = (scene, M, xs, zs, y, c) => {
    const P = [], U = [], C = [], I = [], id = []; const nz = zs.length;
    xs.forEach((x) => zs.forEach((z) => { const h = y(x, z); if (h == null) { id.push(-1); return; } id.push(P.length / 3); P.push(x, h, z); U.push(x, z); C.push(...c(x, z)); }));
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < nz; j++) { const a = id[i * nz + j], b = id[i * nz + j + 1], d = id[(i + 1) * nz + j], e = id[(i + 1) * nz + j + 1]; if (a < 0 || b < 0 || d < 0 || e < 0) continue; I.push(a, b, e, a, e, d); }
    if (!I.length) return;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.setIndex(I); g.computeVertexNormals(); { const N = g.attributes.normal.array, A = g.attributes.color.array; for (let i = 0; i < A.length; i += 3) { const l = 0.30 * N[i] + 0.80 * N[i + 1] - 0.52 * N[i + 2], k = Math.max(0.42, Math.min(1.08, 0.36 + 0.82 * l)); A[i] *= k * 0.985; A[i + 1] *= k; A[i + 2] *= Math.min(1.1, k * 1.03); } } /* 曇りの空の下でも、雪のでこぼこが分かるように */
    const m = new T.Mesh(g, M); m.receiveShadow = true; scene.add(m);
  };
  const range = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
  // o: { L, M（雪の絵の材質）, heavy（日本海がわ 1・北海道 0.7）, yard（線路の向こうがヤード） }
  const tracks = (scene, o) => {
    const { L, M, heavy, yard } = o, xs = range(-130, 130, 2.6), last = L.tracks.reduce((a, b) => (b.zc > a.zc ? b : a)).zc;
    for (const t of L.tracks) {
      const nb = (e) => L.tracks.some((q) => Math.abs(q.zc - t.zc - e * 3.2) < 0.4), far = t.zc === last && !yard;
      const yB = (x) => -0.70 + heavy * 0.12 * ns(x / 5, t.zc), sec = [[0.575, -0.905], [0.70, -0.845], [1.1, null], [1.6, null]];
      const put = (e) => { const S = sec.slice(), top = far && e > 0; if (top) S.push([2.2, 1], [2.9, 2], [3.6, 3], [4.5, 4], [5.6, 5]);
        const q = S.map((v) => t.zc + e * v[0]).sort((a, b) => a - b), hOf = (x, z) => { const d = Math.abs(z - t.zc), n = ns(x / 4.2, z * 0.8 + 3), b = yB(x);
          if (d < 0.6) return -0.905; if (d < 0.75) return -0.845 + n * 0.015; if (d < 1.3) return b - 0.08 + n * 0.03; if (d < 1.7) return b;
          const k = heavy * (0.65 + 0.5 * ns(x / 9, 5)); return d < 2.4 ? -0.62 + k * 0.42 : d < 3.1 ? -0.62 + k * (0.62 + n * 0.2) : d < 3.9 ? -0.66 + k * (0.55 + n * 0.25) : d < 4.8 ? -0.86 + k * 0.3 : -1.03; };
        sheet(scene, M, xs, q, hOf, (x, z) => mix(WHITE, TROD, Math.abs(z - t.zc) < 0.75 ? 0.55 : 0.08 + 0.12 * ns(x / 3, z))); if (nb(e) && e < 0) return; };
      put(1); put(-1);
      sheet(scene, M, xs, [-0.485, -0.40, -0.15, 0.15, 0.40, 0.485].map((d) => t.zc + d), (x, z) => { const d = Math.abs(z - t.zc); return d > 0.45 ? -0.93 : d > 0.3 ? -0.865 : -0.85 + 0.018 * ns(x / 2, z); }, (x, z) => (Math.abs(z - t.zc) > 0.45 ? DIRT : mix(WHITE, TROD, 0.35 + 0.3 * ns(x / 6, 9))));
    }
  };
  const platforms = (scene, o) => {
    const { L, M, heavy, type } = o, hall = L.regions.filter((r) => /hall|door|gate|path/.test(r.tag)), small = type === 'small';
    const swept = (x) => (small && L.shelter && Math.abs(x - L.shelter.x) < 5.5) || hall.some((r) => x > r.x0 - 1.6 && x < r.x1 + 1.6), rl = small ? 8 : null;
    for (const p of L.platforms) { if (p.concourse) continue;
      const len = rl || p.len * 0.55, rx = small ? L.shelter.x : -len * 0.1, ra = rx - len / 2, rb = rx + len / 2, xs = range(-p.len / 2 + 0.02, p.len / 2 - 0.02, 0.9), zs = range(p.z0 + (p.island ? 0.26 : 0), p.z1 - 0.26, 0.3), st = p.stair;
      const out = (x) => Math.max(ra - x, x - rb), H = (x, z) => { const e = p.island ? Math.min(z - p.z0, p.z1 - z) : p.z1 - z, bk = p.island ? 1 - sm(1.5, 2.6, Math.abs(z - (p.z0 + p.z1) / 2) + 0.9) : sm(1.9, 3.6, e);
        let m = heavy * bk * (p.island ? 0.24 : 0.46) * (0.55 + 0.8 * ns(x / 3.1, z / 1.3 + 7)); if (!p.island) { let w = 1; for (let k = 0; k <= 4; k++) if (swept(x - k * 0.5) || swept(x + k * 0.5)) { w = k / 5; break; } m *= w; } if (st && x > 1 && x < 22) m = 0;
        const lane = 1 - sm(0.4, 0.75, Math.abs(e - 1.2 + 0.25 * (ns(x / 5, 3) - 0.5))), h = 0.034 + 0.10 * (1 - lane) * sm(0.24, 0.5, e) * (0.5 + ns(x / 1.7, z * 1.4)) + 0.016 * ns(x * 1.1, z * 2.3) + m; return { h, lane, m }; };
      sheet(scene, M, xs, zs, (x, z) => { const q = out(x) - ns(z * 1.1, 2) * 1.4 + 0.5; if (q < -0.9) return null; if (st && x > 3.2 && x < 20 && z > st.z0 - 0.4 && z < st.z1 + 0.4) return null; const k = sm(-0.3, 1.1, q); return H(x, z).h * k - 0.02 * (1 - k); },
        (x, z) => { const q = H(x, z), n = ns(x * 1.6, z * 2.1); return mix(mix(WHITE, TROD, q.lane * (0.45 + 0.5 * n) + (q.m < 0.03 ? 0.15 * n : 0)), DIRT, q.lane * (n > 0.72 ? 0.5 : 0)); });
      // 屋根のない所のベンチ・くず入れ・駅名板の上
      const zc = (p.z0 + p.z1) / 2, W = mat('#e6ebf2'), bz = zc + (p.island ? 0 : -1.2), cap = (x, y, z, w, d, h) => { if (out(x) > 1 && Math.abs(x) < p.len / 2) box(scene, w, h, d, x, y, z, W); };
      for (const x of [-16, 34, -44]) if (Math.abs(x) <= p.len / 2 - 3) cap(x, 0.455, bz, 2.1, 0.4, 0.05 * heavy + 0.02);
      cap(40, 0.85, zc + (p.island ? 0 : -1.4), 0.42, 0.42, 0.1 * heavy + 0.03); for (const x of small ? [9] : [-28, 28]) cap(x, 2.4, zc, 3.0, 0.14, 0.08 * heavy + 0.03);
    }
  };
  return { tracks, platforms };
};
