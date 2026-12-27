// station_walk3d_yuki.js : 冬の雪国の列車につく雪（v15.78f242）
//   屋根につもった雪・床下と台車に凍りついた雪・すそと顔に吹きつけた粉雪。「ふつう」以上の画質だけ。
//   手本にした当時の写真はない（一般の知識）。量とむらは作ったもの。
window.__SW_YUKI = ({ T }) => {
  const GLSL = `
varying vec3 vYkP; varying vec3 vYkN;
float ykH(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float ykN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(ykH(i), ykH(i + vec3(1,0,0)), f.x), mix(ykH(i + vec3(0,1,0)), ykH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(ykH(i + vec3(0,0,1)), ykH(i + vec3(1,0,1)), f.x), mix(ykH(i + vec3(0,1,1)), ykH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
  const LV = [null, null, null], CA = new Map();
  // ax：車体のまわし方（1＝形の z が線路の向き）。lv：1＝雪国を走っている、2＝雪国から来た（うすく残る）
  const matOf = (m, ax, lv, oy) => { // oy：まとめられずに残った札やスカートの、車体の中での高さ
   
    if (!m || !m.isMeshStandardMaterial || m.transparent || m.userData.yuki || m.roughness < 0.15 /* 窓ガラス */) return m;
    const key = `${m.uuid}|${ax}|${lv}|${oy}`; let q = CA.get(key); if (q) return q;
    if (CA.size > 240) { CA.forEach((v) => v.dispose()); CA.clear(); }
    q = m.clone(); q.userData = Object.assign({}, m.userData, { yuki: 1 }); const o0 = m.onBeforeCompile, A = lv === 2 ? '0.42' : '1.0';
    q.onBeforeCompile = (s, r) => { if (o0) o0.call(q, s, r); s.uniforms.ykO = { value: oy };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float ykO; varying vec3 vYkP; varying vec3 vYkN;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvYkP = ${ax ? 'vec3(position.z, position.y, -position.x)' : 'position'}; vYkP.y += ykO; vYkN = ${ax ? 'vec3(normal.z, normal.y, -normal.x)' : 'normal'};`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL + '\nfloat ykK;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 p = vYkP, n = normalize(vYkN); float y = p.y, a = ${A}, big = ykN(p * vec3(1.1, 2.3, 1.7)), mid = ykN(p * vec3(5.0, 9.0, 6.0) + 7.0), fin = ykN(p * 19.0 + 3.0) * 0.6 + ykN(p.zxy * 41.0) * 0.4;
  float w = big * 0.52 + mid * 0.36 + fin * 0.12;
  float top = smoothstep(0.45, 0.8, n.y) * smoothstep(2.1, 2.35, y) * (1.0 - smoothstep(3.25, 3.4, y)) * smoothstep(0.4, 0.56, w + (a - 0.42) * 0.8);
  float lo = 1.0 - smoothstep(-0.12, 0.02, y);
  float und = lo * smoothstep(0.62 - 0.1 * a, 0.86 - 0.1 * a, w + 0.1 * max(n.y, 0.0) + 0.16 * (1.0 - smoothstep(-0.75, -0.35, y))) * 0.68;
  float st = ykN(vec3(p.x * 1.6, y * 7.0, 3.0)) * 0.55 + mid * 0.27 + fin * 0.18;
  vec3 pr = vec3(p.x * 0.83 + p.y * 0.56, p.y * 0.83 - p.x * 0.56, p.z); float gr = ykN(pr * 23.0) * 0.42 + ykN(pr.yxz * 47.0 + 5.0) * 0.33 + ykN((pr + pr.yzx * 0.4) * 88.0) * 0.25;
  float sid = (1.0 - lo) * (1.0 - smoothstep(0.0, 0.8, y)) * smoothstep(0.46 + (1.0 - a) * 0.24, 0.8 + (1.0 - a) * 0.24, st * 0.55 + gr * 0.45 + 0.34 * (1.0 - smoothstep(-0.1, 0.5, y))) * 0.7;
  float fr = step(0.6, abs(n.x)) * (1.0 - smoothstep(0.1, 2.0, y + (w - 0.5) * 1.3)) * (1.0 - smoothstep(1.75, 1.95, y)) * smoothstep(0.2, 0.66, w + 0.24 * (1.0 - smoothstep(-0.4, 0.7, y))) * 0.86;
  ykK = clamp(max(max(top * 0.95, und), max(sid, fr)) * mix(0.55, 1.0, a), 0.0, 0.96);
  vec3 sc = mix(vec3(0.80, 0.835, 0.88), vec3(0.60, 0.625, 0.66), lo) * (0.84 + 0.2 * mid + 0.08 * fin); if (y > 2.56) sc *= 0.76;
  diffuseColor.rgb = mix(diffuseColor.rgb, sc, ykK); }`)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - ykK;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.92, ykK);'); };
    q.customProgramCacheKey = () => `yuki${ax}${lv}|${m.customProgramCacheKey ? m.customProgramCacheKey() : ''}`; CA.set(key, q); return q;
  };
  // 屋根につもった雪：厚みに山と谷、ふちはでこぼこ。両はしと肩でうすくなって屋根につく
  const N = (x, k) => { const f = (t) => { const i = Math.floor(t), u = t - i, h = (n) => { const s = Math.sin((n + k * 57) * 127.1) * 43758.5453; return s - Math.floor(s); }; const w = u * u * (3 - 2 * u); return h(i) * (1 - w) + h(i + 1) * w; }; return f(x) * 0.6 + f(x * 2.7 + 9) * 0.4; };
  const roofY = (P, z) => { const a = Math.abs(z), U = P.filter((p) => p[0] >= 0 && p[1] > 2).sort((p, q) => p[0] - q[0]); for (let i = 1; i < U.length; i++) if (a <= U[i][0]) { const p = U[i - 1], q = U[i], t = (a - p[0]) / Math.max(1e-6, q[0] - p[0]); return p[1] + (q[1] - p[1]) * t; } return U[U.length - 1][1]; };
  const GE = new Map(), snowM = () => LV[0] || (LV[0] = (() => { const m = new T.MeshStandardMaterial({ color: '#e9eef3', roughness: 0.94 }); // 風の筋・くぼみの青み・屋根の波がうっすら透ける所・肩のかげ
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vYkP; varying vec3 vYkN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYkP = position; vYkN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 p = vYkP; float b = ykN(p * vec3(0.9, 1.0, 2.2) + 4.0), m = ykN(p * vec3(3.2, 1.0, 6.5)), f = ykN(p * 24.0), thin = smoothstep(0.58, 0.76, b * 0.6 + m * 0.4), rib = 0.5 + 0.5 * sin(p.x * 41.9);
  float d = smoothstep(0.25, 0.8, 1.0 - b) * 0.26 + (1.0 - m) * 0.2 + f * 0.07 + thin * (0.12 + 0.24 * rib) + 0.16 * smoothstep(1.02, 1.36, abs(p.z));
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.42, 0.52, 0.66), d); }`); }; m.customProgramCacheKey = () => 'yukiCap'; return m; })());
  const capGeo = (P, key, len, k) => { const id = `${key}|${len}|${k}`; let g = GE.get(id); if (g) return g; const nx = 56, nz = 12, p = [], u = [], ix = [];
    for (let i = 0; i <= nx; i++) { const x = -len / 2 + len * i / nx, eL = 1.3 + 0.1 * N(x * 1.3, k), eR = 1.3 + 0.1 * N(x * 1.3, k + 3), end = Math.min(1, Math.min(i, nx - i) / 1.6);
      for (let j = 0; j <= nz; j++) { const t = j / nz * 2 - 1, e = t < 0 ? eL : eR, z = t * e, sh = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 6))), h = (0.03 + 0.12 * N(x * 0.7 + j * 0.37, k + 5) + 0.03 * N(x * 2.9 - j * 0.8, k + 8)) * sh * Math.sqrt(end); p.push(x, roofY(P, z) + h - (1 - sh * end) * 0.012 + 0.004, z); u.push(x, z); } }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1)); g.computeVertexNormals(); g.userData.cached = true; GE.set(id, g); return g; };
  const cap = (g, P, key, len, x, k) => { const m = new T.Mesh(capGeo(P, key, len, k % 4), snowM()); m.position.set(x, 0, 0); g.add(m); return m; };
  // できあがった列車の材質を、雪のついた物に取りかえる（staticMerge のあとで呼ぶ）
  const paint = (g, lv) => g.traverse((o) => { if (!o.isMesh || o.material === LV[0] || (o.position.y > 0.3 && !Array.isArray(o.material) && o.material.map) /* 列車名の札は中の灯で雪が解ける。読めるように */) return; const ax = Math.abs(Math.sin(o.rotation.y)) > 0.7 ? 1 : 0, oy = Math.round(o.position.y * 20) / 20; o.material = Array.isArray(o.material) ? o.material.map((m) => matOf(m, ax, lv, oy)) : matOf(o.material, ax, lv, oy); });
  return { cap, paint };
};
