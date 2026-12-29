// v15.78f296 春の車窓：家の庭先のこいのぼり（竿・矢車・吹き流し・まごい・ひごい・小さいこい）
//   手本は、1967年5月に東武日光線の窓から撮られた写真（Wikimedia Commons、Roger Wollstadt）：黒と緑の大きいこいに赤や橙の小さいこい、風が弱く斜めにたれる、竿の先に矢車。
//   どの家に立つか、尾の数、竿の高さは作ったもの
window.__SW_KOI = (T) => {
  const U = { koT: { value: 0 } }, cache = new Map(), hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); }; let M = null;
  const make = (v) => { const P = [], C = [], S = [], c3 = new T.Color();
    const tri = (a, b, c, col) => { c3.set(col); for (const p of [a, b, c]) { P.push(p[0], p[1], p[2]); C.push(c3.r, c3.g, c3.b); S.push(p[3] || 0, p[4] || 0); } }, quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
    const H = 8.2 + hs(v, 1) * 2.6, big = 3.6 + hs(v, 2) * 1.3, WOOD = ['#a9977a', '#b3a68e', '#8f8f8a'][v % 3];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, b = (i + 1) / 6 * 6.2832, r0 = 0.07, r1 = 0.04; quad([Math.cos(a) * r0, -0.6, Math.sin(a) * r0], [Math.cos(a) * r1, H, Math.sin(a) * r1], [Math.cos(b) * r1, H, Math.sin(b) * r1], [Math.cos(b) * r0, -0.6, Math.sin(b) * r0], WOOD); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, d = 0.17, x = Math.cos(a), y = Math.sin(a); for (const z of [0.09, 0.13]) quad([x * 0.05, H - 0.15 + y * 0.05, z], [x * 0.3 - y * d * 0.35, H - 0.15 + y * 0.3 + x * d * 0.35, z], [x * 0.4, H - 0.15 + y * 0.4, z], [x * 0.3 + y * d * 0.35, H - 0.15 + y * 0.3 - x * d * 0.35, z], i % 2 ? '#c23a2c' : '#c9a63a'); } /* 矢車 */
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, b = (i + 1) / 6 * 6.2832; for (const [y, k] of [[0.12, 1], [0.32, -1]]) tri([0, H + 0.22 + k * 0.12, 0], [Math.cos(a) * 0.12, H + 0.22, Math.sin(a) * 0.12], [Math.cos(b) * 0.12, H + 0.22, Math.sin(b) * 0.12], '#d0b04a'); }
    // 布の筒：y0＝口の高さ、L＝長さ、R＝太さ、dr＝たれる角度、f(i,j)＝色
    const NS = 12, NR = 8, tube = (y0, L, R, dr, ph, prof, f) => { const g = []; let x = 0.12, y = y0; for (let i = 0; i <= NS; i++) { const t = i / NS, a = dr * (0.72 + 0.5 * t), r = R * prof(t), row = []; for (let j = 0; j < NR; j++) { const q = j / NR * 6.2832; row.push([x + Math.sin(a) * Math.cos(q) * r, y + Math.cos(a) * Math.cos(q) * r, Math.sin(q) * r * (1 - 0.45 * t), t, ph]); } g.push(row); if (i < NS) { x += Math.cos(a) * L / NS; y -= Math.sin(a) * L / NS; } }
      for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const k = (j + 1) % NR; quad(g[i][j], g[i + 1][j], g[i + 1][k], g[i][k], f(i, j)); } const e = g[NS], ax = dr * 1.22; return { x, y, ax, e }; };
    const dr = 0.42 + hs(v, 3) * 0.5; let y = H - 0.75;
    { const cs = ['#3d7a4c', '#c8402f', '#e6e2d4', '#d9b23a', '#3a4f94'], L = big * 0.8; tube(y, L, 0.26, dr + 0.08, v * 1.7, (t) => 1 - 0.25 * t, (i, j) => i < 2 ? '#e9e5da' : cs[(j + (i > 6 ? 0 : 0)) % 5]); y -= 0.95; } /* 吹き流し */
    const koi = (L, base, dk, fin, ph, d) => { const R = L * 0.105, e = tube(y, L * 0.82, R, d, ph, (t) => t < 0.12 ? 0.86 + t * 1.2 : 1 - Math.pow((t - 0.12) / 0.88, 1.5) * 0.62, (i, j) => { const top = Math.cos((j + 0.5) / NR * 6.2832); return i === 0 ? '#e8e2d2' : i <= 2 ? dk : top < -0.6 ? '#e4dccb' : (i + j) % 2 ? base : dk; });
      for (const s of [1, -1]) { const cx = 0.12 + Math.cos(d) * L * 0.1, cy = y - Math.sin(d) * L * 0.1 + R * 0.25, r = R * 0.27; for (const [k, o, c] of [[1.7, 0.97, '#efeade'], [0.9, 1.0, '#17171a']]) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, b = (i + 1) / 6 * 6.2832; tri([cx, cy, s * R * o, 0.1, ph], [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k, s * R * (o - 0.03), 0.1, ph], [cx + Math.cos(b) * r * k, cy + Math.sin(b) * r * k, s * R * (o - 0.03), 0.1, ph], c); } } /* 目 */
      { const c = Math.cos(e.ax), n = Math.sin(e.ax), pt = (u, w) => [e.x + c * u + n * w, e.y - n * u + c * w, 0, 1, ph], a = pt(-0.02, R * 0.36), b = pt(-0.02, -R * 0.36), m = pt(L * 0.10, 0); quad(a, pt(L * 0.21, R * 1.15), pt(L * 0.15, R * 0.45), m, fin); quad(b, pt(L * 0.21, -R * 1.15), pt(L * 0.15, -R * 0.45), m, fin); tri(a, m, b, fin); } /* 尾 */
      { const c = Math.cos(d), n = Math.sin(d), pt = (u, w) => [0.12 + c * u + n * w, y - n * u + c * w, 0, u / L, ph]; quad(pt(L * 0.3, R * 0.95), pt(L * 0.38, R * 1.6), pt(L * 0.55, R * 1.35), pt(L * 0.58, R * 0.8), fin); } /* 背びれ */ y -= R * 2 + 0.38; };
    koi(big, '#2c4a44', '#16211f', '#c9a340', v * 2.1, dr); koi(big * 0.78, '#cf4a34', '#a83022', '#d9a04a', v * 2.1 + 1.1, dr + 0.06); if (hs(v, 4) < 0.65) koi(big * 0.56, v % 2 ? '#d9763a' : '#3f5f9c', v % 2 ? '#b9552a' : '#2c4474', '#dcc06a', v * 2.1 + 2.3, dr + 0.12);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.setAttribute('sw', new T.BufferAttribute(new Float32Array(S), 2)); g.computeVertexNormals(); g.computeBoundingSphere(); g.userData = { cached: true }; return g; };
  const mat = () => { if (M) return M; M = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: T.DoubleSide }); M.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 sw; uniform float koT;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float w = sw.x, p = sw.y; transformed.z += w * ( sin( koT * 1.9 - w * 4.2 + p ) * 0.34 + sin( koT * 0.6 + p ) * 0.30 ); transformed.y += w * w * sin( koT * 1.1 - w * 2.0 + p * 1.7 ) * 0.30; }`); }; M.customProgramCacheKey = () => 'koi1'; return M; };
  // 庭先に1本。h＝場所の番号（0〜1）
  const put = (g, x, z, h, wd = 0) => { const v = Math.floor(h * 991) % 6; let q = cache.get(v); if (!q) cache.set(v, q = make(v)); const m = new T.Mesh(q, mat()); m.position.set(x, -1.0, z); m.rotation.y = (h * 37.7 % 1) * 0.5 - 0.25 + wd; m.userData.lx = x; m.userData.lz = z; m.userData.keep = true; m.castShadow = true; g.add(m); return m; };
  // 雨の日と夜は降ろしてある
  const show = (on) => { if (M) M.visible = on; };
  return { put, show, U };
};
