// v15.78f360 車窓の木の影：本物の影は、見ている人から38mまでしか出ない（重いため）。その先の木の下に、日ざしの向きにのびた、ふちのぼけた影を地面にそって置く。
// 1つの区画の1つの側で1つの形にまとめる。近い所では消して、本物の影と二重にしない。「かるく」と夜は出さない。
(function () {
  'use strict';
  window.__SW_KAGE = function (K) {
    const { T } = K; let mat = null; const U = { kA: { value: 0.0 }, kC: { value: new T.Color(0.045, 0.075, 0.14) } };
    const getMat = () => mat || (mat = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
      vertexShader: 'varying vec2 vU; varying float vD; varying float vS; attribute float sd;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main() { vU = uv; vS = sd; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vD = length( mv.xyz ); gl_Position = projectionMatrix * mv;\n#include <logdepthbuf_vertex>\n}',
      fragmentShader: `uniform float kA; uniform vec3 kC; varying vec2 vU; varying float vD; varying float vS;
#include <common>
#include <logdepthbuf_pars_fragment>
float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h2( i + vec2( 0.0, 1.0 ) ), h2( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
void main() {
#include <logdepthbuf_fragment>
  float cn = step( 3.5, vS ) * step( vS, 5.0 ), bu = step( 5.5, vS ), c0 = mix( 0.52, 0.48, bu ); vec2 c = vec2( vU.x, ( vU.y - c0 ) / ( 1.0 - c0 ) ); float n = n2( vU * vec2( 3.0, 4.0 ) + vS * 37.0 ) - 0.5, r = length( c ) + n * 0.45, a = 1.0 - smoothstep( 0.55, 1.0, r ); /* 葉のかたまりの影 */ a = mix( a, ( 1.0 - smoothstep( 0.45, 1.0, ( abs( vU.x ) + n * 0.25 ) / max( 0.06, 0.92 * ( 1.0 - vU.y ) ) ) ) * smoothstep( 0.0, 0.05, vU.y ), cn ); /* 杉は、根元から先へ細くなる */
  float t = ( 1.0 - smoothstep( 0.05, 0.14, abs( vU.x ) ) ) * smoothstep( 0.0, 0.03, vU.y ) * ( 1.0 - smoothstep( 0.4, 0.6, vU.y ) ); /* 幹 */
  float br = step( 1.5, vS ) * step( vS, 3.0 ); { float q1 = abs( n2( vec2( vU.x * 7.0 + vS * 5.0, vU.y * 4.0 ) ) - 0.5 ), q2 = abs( n2( vec2( vU.x * 13.0 - vS * 9.0, vU.y * 9.0 + vU.x * 5.0 ) ) - 0.5 ); a *= mix( 1.0, 0.26 + 0.40 * ( 1.0 - smoothstep( 0.03, 0.12, min( q1, q2 ) ) ), br ); } /* 葉のない木は、枝のすけた影 */ a = max( a, t * 0.9 ) * kA * 0.38 * smoothstep( 33.0, 44.0, vD ) * ( 1.0 - smoothstep( 190.0, 330.0, vD ) ); if ( a < 0.01 ) discard;
  gl_FragColor = vec4( kC, a ); }` }));
    return {
      set: (k) => { U.kA.value = k; },
      // v15.78f403 雪国の冬：幹の根もとに、風で寄った低い雪のもり上がり（幹が雪の上で定規で切ったように終わっていた）。形は作ったもの
      ne(g, list, o) {
        const P = [], N = [], U = [], CT = [], I = [], X = o.M.trees || {}, no = new Set(['susuki', 'reed', 'turf', 'yasai', 'wildA', 'wildB', 'kudzu', 'bush'].map((k) => X[k]).flat()), seen = new Set(), RR = [0, 0.2, 0.42, 0.72, 1.05, 1.45], RH = [0.1, 0.62, 1, 0.5, 0.13, -0.07] /* 幹のきわは、すりばちにくぼむ */, NA = 11;
        for (const [m, u, z] of list) { const ge = m.geometry; if (!ge || no.has(m.material) || Math.abs(z - o.zc) > 75) continue; if (!ge.boundingBox) ge.computeBoundingBox(); const b = ge.boundingBox, h = (b.max.y - b.min.y) * m.scale.y, key = `${Math.round(u * 2)}|${Math.round(z * 2)}`; if (h < 2.6 || seen.has(key)) continue; seen.add(key); if (Math.abs(o.GH(u + 1, z) - o.GH(u - 1, z)) > 1.2 || Math.abs(o.GH(u, z + 1) - o.GH(u, z - 1)) > 1.2) continue;
          const q = Math.abs(Math.sin(u * 12.9898 + z * 78.233) * 43758.5453) % 1, r = Math.min(1.4, 0.5 + h * 0.07) * (0.8 + q * 0.4), H = 0.26 + Math.min(0.26, h * 0.026) * (0.7 + q * 0.6), wa = 0.6 + q * 0.9, k0 = P.length / 3;
          for (let i = 0; i < RR.length; i++) for (let a = 0; a < (i ? NA : 1); a++) { const t = a / NA * 6.2832, e = 1 + 0.12 * Math.sin(t * 2 + q * 9) + 0.08 * Math.sin(t * 3 + q * 23), l = RR[i] * r * e * (1 + 0.45 * Math.max(0, Math.cos(t - wa))), x = u + Math.cos(t) * l, y = z + Math.sin(t) * l, p = o.cvU(x, y); P.push(p[0], o.GH(x, y) - 1.07 + 0.02 + RH[i] * H * (i && i < 4 ? 1 + 0.38 * Math.sin(t) * Math.sign(o.zc - z) : 1) /* 線路がわを少し高く、幹の切り口にかぶせる */ - g.position.y, p[1]); const s = [-0.1, -0.75, 0.05, 0.4, 0.14, 0][i], f = Math.cos(t), v = Math.sin(t), L = Math.hypot(1, s); N.push(f * s / L, 1 / L, v * s / L); U.push(x / 2, y / 2); const w = [0.8, 0.9, 1.03, 0.975, 0.945, 0.93][i]; CT.push(w, w, w); }
          for (let a = 0; a < NA; a++) { const n = (a + 1) % NA; I.push(k0, k0 + 1 + n, k0 + 1 + a); for (let i = 0; i < RR.length - 2; i++) { const A = k0 + 1 + i * NA + a, B = k0 + 1 + i * NA + n; I.push(A, B, A + NA, B, B + NA, A + NA); } } }
        if (!P.length) return; const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); ge.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); ge.setAttribute('tint', new T.BufferAttribute(new Float32Array(CT), 3)); ge.setIndex(I); const m = new T.Mesh(ge, o.M.snow); m.userData.col = '#eceff3'; m.userData.noLift = true; m.receiveShadow = true; g.add(m);
      },
      add(g, list, o) {
        const D = new Map(), X = o.M.trees || {}, no = new Set(['susuki', 'reed', 'turf', 'yasai', 'wildA', 'wildB', 'kudzu'].map((k) => X[k]).flat()), cn = new Set(['cedar', 'cedarS'].map((k) => X[k])), br = new Set(['bare', 'bareF', 'bareS', 'bareSF', 'low', 'lowS'].map((k) => X[k])); for (const [m, u, z] of list) { const ge = m.geometry; if (!ge || no.has(m.material)) continue; if (!ge.boundingBox) ge.computeBoundingBox(); const b = ge.boundingBox, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * m.scale.x, h = b.max.y * m.scale.y; const k = Math.round(u) + '|' + Math.round(z), q = D.get(k); if (q) { q.w = Math.max(q.w, w); q.h = Math.max(q.h, h); } else D.set(k, { u, z, w, h, b: br.has(m.material) ? 2 : cn.has(m.material) ? 4 : h < w * 1.15 ? 6 : 0 }); } // 幹と葉が別の形の木は1本に
        const S = o.sun, hl = Math.hypot(S.x, S.z) || 1, ct = Math.min(2.2, hl / Math.max(0.1, S.y)), wx = -S.x / hl, wz = -S.z / hl, dx = wx * o.cs0 - wz * o.sn0, dz = wx * o.sn0 + wz * o.cs0, P = [], V = [], Q = [], I = [], NA = 4, NB = 2;
        for (const q of D.values()) { if (q.h < 1.6 || q.w < 0.8) continue; const ds = Math.abs(q.z - o.zc), len = Math.max(q.w * 0.7, q.h * ct + q.w * 0.25), hw = q.w * 0.5, k0 = P.length / 3, sd = Math.abs(Math.sin(q.u * 12.9898 + q.z * 78.233) * 43758.5453) % 1 * 0.9 + q.b; let bad = false; const tp = [];
          for (let a = 0; a <= NA && !bad; a++) for (let b = 0; b <= NB; b++) { const l = -hw * 0.3 + (len + hw * 0.3) * a / NA, c = (b / NB * 2 - 1) * hw, u = q.u + dx * l - dz * c, z = q.z + dz * l + dx * c, d = Math.abs(z - o.zc); if ((z - o.zc) * (q.z - o.zc) < 0 || d < 4 || o.block(u, d)) { bad = true; break; } const p = o.cvU(u, z); tp.push([p[0], o.GH(u, z) - 1.07 + 0.05 + Math.min(0.25, ds * 0.0016) - g.position.y, p[1], b / NB * 2 - 1, a / NA]); }
          if (!bad) for (let b = 0; b <= NB && !bad; b++) for (let a = 1; a < NA; a++) { const y = (i) => tp[i * (NB + 1) + b][1]; if (Math.abs(y(a - 1) + y(a + 1) - 2 * y(a)) > 0.5 + 0.03 * len) { bad = true; break; } } /* 尾根やがけの角では置かない（影の板が空に浮いた：日向沓掛） */ if (!bad) for (let a = 0; a <= NA; a++) { const y = (b) => tp[a * (NB + 1) + b][1]; if (Math.abs(y(0) + y(2) - 2 * y(1)) > 0.5 + 0.03 * q.w) { bad = true; break; } }
          if (bad) continue; for (const e of tp) { P.push(e[0], e[1], e[2]); V.push(e[3], e[4]); Q.push(sd); }
          for (let a = 0; a < NA; a++) for (let b = 0; b < NB; b++) { const i = k0 + a * (NB + 1) + b, j = i + NB + 1; I.push(i, j, i + 1, i + 1, j, j + 1); } }
        if (!P.length) return; const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(V), 2)); ge.setAttribute('sd', new T.BufferAttribute(new Float32Array(Q), 1)); ge.setIndex(I);
        if (o.snow) U.kC.value.setRGB(0.13, 0.21, 0.38); else U.kC.value.setRGB(0.045, 0.075, 0.12); /* 雪の上の影は青く */ const mt = getMat(); mt.side = T.DoubleSide; const m = new T.Mesh(ge, mt); m.userData.keep = true; m.userData.noLift = true; m.castShadow = m.receiveShadow = false; m.renderOrder = 1; g.add(m);
      }
    };
  };
})();
