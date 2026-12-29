// v15.78f296 水を張った田の映りこみ：田の面で上下をうら返した景色を小さい絵に描き、水面にうつす（空・雲・奥の家・木・電柱）
//   手本は、1967年5月に東武日光線の窓から撮られた田植えの写真（Wikimedia Commons、Roger Wollstadt）。「かるく」では使わない
(function () {
  window.__SW_MIZU = (T) => {
    const U = { mzT: { value: null }, mzM: { value: new T.Matrix4() }, mzK: { value: 0 }, mzH: { value: 0.95 }, uMzN: { value: 0 } /* 夜は1 */ };
    let rt = null, cam2 = null, tick = 0, list = []; const P0 = new T.Matrix4(), V2 = new T.Vector2(), B = new T.Matrix4(), A = new T.Vector3(), D = new T.Vector3();
    // 区画ができた時：水の田のある網を覚える
    const add = (g, mat) => { if (!mat) return; g.traverse((o) => { if (!o.isMesh || o.material !== mat) return; const p = o.geometry.attributes.position, n = o.geometry.attributes.normal; if (!p) return; let y = 0, k = 0, x = 0, z = 0;
      for (let i = 0; i < p.count; i += 3) { if (n && n.getY(i) < 0.5) continue; y += p.getY(i); x += p.getX(i); z += p.getZ(i); k++; } if (k) list.push({ o, x: x / k, y: y / k, z: z / k }); }); };
    const alive = (o) => { while (o.parent) { if (!o.visible) return false; o = o.parent; } return o.isScene; };
    // 田に立つ人：低い所を切らずに写したいので、別に描き足す。q＝{g 区画, m 区画の中の行列, geo}
    let figs = [], fS = null, fH = null, pool = []; const fig = (q) => figs.push(q);
    const drawFig = (rd, cx, cy, cz, y0, mat, nt) => { figs = figs.filter((q) => q.g.parent); let n = 0; for (const q of figs) { if (n >= 24) break; A.setFromMatrixPosition(q.m).applyMatrix4(q.g.matrixWorld); const d = Math.hypot(A.x - cx, A.z - cz); if (d > 95) continue; if (!fS) { fS = new T.Scene(); fH = new T.HemisphereLight('#e8f0ff', '#8a8068', 2.6); fS.add(fH); } let o = pool[n]; if (!o) { o = new T.Mesh(q.geo, mat); o.matrixAutoUpdate = false; o.frustumCulled = false; pool.push(o); fS.add(o); } o.geometry = q.geo; o.visible = true; o.matrix.multiplyMatrices(q.g.matrixWorld, q.m); o.matrix.elements[13] += U.mzH.value * d / (25 + d) + 2 * (y0 - A.y) * 25 / (d + 25); n++; }
      for (let i = n; i < pool.length; i++) pool[i].visible = false; if (!n) return; fH.intensity = 2.6 * nt; const ac = rd.autoClear; rd.autoClear = false; rd.clearDepth(); rd.render(fS, cam2); rd.autoClear = ac; };
    const off = () => { U.mzK.value = 0; };
    const mirror = (rd, scene, cam, hideG, figMat) => {
      if (!list.length) return off(); cam.updateMatrixWorld(); A.setFromMatrixPosition(cam.matrixWorld); const e = cam.matrixWorld.elements, dx = -e[8], dz = -e[10]; let best = null, bw = 0, hiY = -1e9;
      if (tick % 60 === 0) list = list.filter((q) => q.o.parent); // 消えた区画
      for (const q of list) { if (!q.o.parent) continue; A.set(q.x, q.y, q.z).applyMatrix4(q.o.matrixWorld); const x = A.x - e[12], z = A.z - e[14], d = Math.hypot(x, z); if (d > 170 || e[13] - A.y < 0.6) continue; const c = (x * dx + z * dz) / (d || 1); if (c < 0.45 && d > 45) continue; const w = (0.2 + Math.max(0, c)) / (25 + d); if (w > bw && alive(q.o)) { bw = w; best = A.y; } if (d < 75 && A.y > hiY) hiY = A.y; }
      if (best == null) return off(); if (tick++ % 2 && rt && U.mzK.value) return; // 2コマに1回
      rd.getDrawingBufferSize(V2); const w = Math.max(2, Math.round(V2.x * 0.5)), h = Math.max(2, Math.round(V2.y * 0.5)); if (!rt) rt = new T.WebGLRenderTarget(w, h, { type: 1016 }); else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      if (!cam2) { cam2 = new T.PerspectiveCamera(); cam2.matrixAutoUpdate = true; }
      const y0 = best + 0.03, mzC = Math.min(1.7, Math.max(0.85, hiY - best + 0.62)); U.mzH.value = mzC + 0.1; cam2.near = cam.near; cam2.far = cam.far; cam2.position.set(e[12], 2 * y0 - e[13], e[14]); cam2.up.set(e[4], -e[5], e[6]); D.set(e[12] + dx, 2 * y0 - e[13] + e[9], e[14] + dz); cam2.lookAt(D); cam2.updateMatrixWorld(); cam2.matrixWorldInverse.copy(cam2.matrixWorld).invert(); cam2.projectionMatrix.copy(cam.projectionMatrix); cam2.projectionMatrix.elements[0] *= 0.88; cam2.projectionMatrix.elements[5] *= 0.74; /* 手前の水には高い空がうつるので、少し広く描く */
      B.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); U.mzM.value.copy(B).multiply(cam2.projectionMatrix).multiply(cam2.matrixWorldInverse);
      { // 田の面より下は描かない（近い面を、田の面にそって斜めに切る）
        const v = cam2.matrixWorldInverse.elements, nx = v[4], ny = v[5], nz = v[6], yc = y0 + mzC /* 低いあぜは写さない（田ごとに高さがちがい、あぜのうらが太い帯に写った） */, px = v[4] * yc + v[12], py = v[5] * yc + v[13], pz = v[6] * yc + v[14], nw = -(nx * px + ny * py + nz * pz), P = cam2.projectionMatrix.elements; P0.copy(cam2.projectionMatrix);
        const qx = (Math.sign(nx) + P[8]) / P[0], qy = (Math.sign(ny) + P[9]) / P[5], qz = -1, qw = (1 + P[10]) / P[14], s = 2 / (nx * qx + ny * qy + nz * qz + nw * qw); P[2] = nx * s; P[6] = ny * s; P[10] = nz * s + 1; P[14] = nw * s; cam2.projectionMatrixInverse.copy(cam2.projectionMatrix).invert(); }
      const rn = hideG[1] && hideG[1].parent && hideG[1].visible, hid = []; for (const o of hideG) if (o && o.visible) { o.visible = false; hid.push(o); } const wm = window.__SW_WIREM; if (wm) for (const m of wm) m.visible = false; const sa = rd.shadowMap.autoUpdate, sn = rd.shadowMap.needsUpdate, k0 = U.mzK.value; U.mzK.value = 0; U.mzT.value = null;
      try { rd.shadowMap.autoUpdate = false; rd.shadowMap.needsUpdate = false; rd.setRenderTarget(rt); rd.clear(); rd.render(scene, cam2); if (figs.length && figMat) { cam2.projectionMatrix.copy(P0); cam2.projectionMatrixInverse.copy(P0).invert(); drawFig(rd, e[12], e[13], e[14], y0, figMat, 1 - U.uMzN.value); } U.mzK.value = Math.min(rn ? 0.45 : 1 /* 雨つぶで水面が乱れる日は弱く */, k0 + 0.34); } finally { rd.setRenderTarget(null); rd.shadowMap.autoUpdate = sa; rd.shadowMap.needsUpdate = sn; for (const o of hid) o.visible = true; if (wm) for (const m of wm) m.visible = true; U.mzT.value = rt.texture; } };
    // 水の材料に足す
    const VS1 = '#include <common>\nvarying vec3 vMzW;', VS2 = '#include <begin_vertex>\nvMzW = ( modelMatrix * vec4( position, 1.0 ) ).xyz;';
    const patch = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', VS1).replace('#include <begin_vertex>', VS2); sh.fragmentShader = 'uniform sampler2D mzT; uniform mat4 mzM; uniform float mzK; uniform float uMzN, mzH; varying vec3 vMzW;\n' + sh.fragmentShader; };
    // q＝田の中の位置(m)、se＝見おろしの角の sin、N＝ノイズの関数の名
    const glsl = (N) => `if ( mzK > 0.0 ) { vec3 mr = normalize( vMzW - cameraPosition ); mr.y = abs( mr.y ); vec4 mp = mzM * vec4( vMzW + mr * 25.0 + vec3( 0.0, mzH, 0.0 ), 1.0 ); /* はね返った先の25mの所で合わせる（田ごとの高さのちがいで、岸のうらが帯に写った） */ vec2 mu = mp.xy / mp.w; float mw = length( fwidth( q ) ), mf = 1.0 - smoothstep( 0.15, 1.2, mw ), wa = ${N}( q / vec2( 9.0, 5.0 ) + 53.0 ); mu += vec2( ( ${N}( q / 0.9 + 3.0 ) - 0.5 ) * 0.22, ( ${N}( q / vec2( 1.3, 0.7 ) + 17.0 ) - 0.5 ) * 0.7 ) * 0.010 * ( 0.35 + wa ) * mf;
      if ( mp.w > 0.0 ) { vec3 mc = min( texture2D( mzT, clamp( mu, 0.002, 0.998 ) ).rgb, vec3( 1.2 - 1.0 * uMzN ) ); float mk = ( 0.20 + 0.74 * pow( 1.0 - min( se, 1.0 ), 2.4 ) ) * ( 1.0 - 0.18 * smoothstep( 0.45, 0.75, wa ) ); outgoingLight = mix( outgoingLight, mix( outgoingLight * 0.72, mix( vec3( dot( mc, vec3( 0.3, 0.59, 0.11 ) ) ), mc, 0.86 - 0.42 * uMzN ) * vec3( 0.90, 0.93, 0.93 ) * ( 1.0 - 0.25 * uMzN ), mk ), mzK ); } }`;
    // れんげ畑：緑の葉の上に、桃色の花。遠く（浅い角度）ほど花がかさなって一面の桃色に。咲き方のむらと、花のない筋がある
    const renge = (map, nt) => { const m = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 1 }), rp = (1 / map.repeat.x).toFixed(3);
      m.onBeforeCompile = (sh) => { sh.uniforms.uMzN = U.uMzN; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uMzN;
        float rgH( vec2 p ) { p = mod( p, 911.0 ); vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
        float rgN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( rgH( i ), rgH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( rgH( i + vec2( 0.0, 1.0 ) ), rgH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`).replace('#include <map_fragment>', `{ vec2 q = vMapUv * ${rp}; float fw = length( fwidth( q ) ), se = abs( dot( normalize( vViewPosition ), normalize( vNormal ) ) );
          float d = rgN( q / vec2( 11.0, 5.0 ) ) * 0.5 + rgN( q / 2.6 + 9.0 ) * 0.32 + rgN( q / 0.8 + 4.0 ) * 0.18 * ( 1.0 - smoothstep( 0.3, 1.2, fw ) ) + 0.09 * smoothstep( 0.3, 1.2, fw ), rw = rgN( vec2( q.x / 1.4 + rgN( q / 6.0 ) * 2.0, q.y / 9.0 ) + 60.0 ), bl = ( 1.0 - 0.75 * smoothstep( 0.52, 0.78, rw ) ) * smoothstep( 0.30, 0.66, d + 0.22 * ( 1.0 - smoothstep( 0.05, 0.35, se ) ) );
          vec2 c = q / 0.085, id = floor( c ); vec2 f = fract( c ) - 0.5 - ( vec2( rgH( id ), rgH( id + 7.0 ) ) - 0.5 ) * 0.7; float dt = ( 1.0 - smoothstep( 0.16, 0.34, length( f ) ) ) * step( rgH( id + 3.0 ), 0.25 + 0.75 * bl ), near = 1.0 - smoothstep( 0.02, 0.10, fw );
          float cl = rgN( q / 0.21 + 2.0 ), a = mix( bl * 0.92 * ( 0.34 + 0.40 * cl + 0.16 * ( rgN( q / vec2( 0.9, 0.35 ) + 70.0 ) - 0.5 ) ), dt * ( 0.4 + 0.6 * bl ), near );
          vec3 gn = mix( vec3( 0.070, 0.135, 0.032 ), vec3( 0.150, 0.235, 0.055 ), rgN( q / 0.13 ) * 0.6 + 0.4 * rgN( q / 1.9 + 5.0 ) ), pk = mix( vec3( 0.40, 0.105, 0.225 ), vec3( 0.62, 0.27, 0.42 ), rgN( q / 0.5 + 8.0 ) * 0.6 + 0.4 * rgH( id + 5.0 ) * near );
          vec3 rc = mix( gn, pk, clamp( a, 0.0, 1.0 ) ) * ( 0.80 + 0.42 * rgN( q / vec2( 1.7, 0.8 ) + 21.0 ) ); diffuseColor.rgb *= mix( rc, vec3( dot( rc, vec3( 0.3, 0.59, 0.11 ) ) ) * vec3( 0.50, 0.56, 0.38 ), 0.85 * uMzN ); }`); }; m.customProgramCacheKey = () => 'renge2'; return m; };
    return { renge, fig, add, mirror, off, patch, glsl, U };
  };
})();
