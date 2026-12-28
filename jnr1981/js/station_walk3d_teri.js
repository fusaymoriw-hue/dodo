'use strict';
// v15.78f263 大きな駅の広間の光：床のぼんやりした映り込み（蛍光灯・出入口・柱）、物と人の足もとの陰、天井と壁の灯りのむらとすすけ
//   手本：1982年の高松駅の中の写真。明るい外に面した暗い広間、にぶく光る床、柱や植木ばちの足もとの陰。すすけの場所と強さは作ったもの。
//   もとの床・天井・壁の材質はそのままにして、すぐ手前に透ける板を1枚ずつ重ねる（板は、暗くする割合 a と、足す光 rgb を出す）。
window.__SW_TERI = (T) => {
  const NL = 28, NW = 22;
  const VS = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const FS = `
    precision highp float; varying vec3 vW;
    uniform float uM, uLin, uCeil, uHw, uZ0, uZ1, uDoor, uNl; uniform vec2 uGate; uniform vec3 uDay, uHome, uTile, uWall; uniform vec2 uLamp[${NL}]; uniform vec3 uCol[4]; uniform vec3 uWho[${NW}]; uniform sampler2D tAo;
    float h2( vec2 p ){ return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
    float n2( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h2( i + vec2( 0.0, 1.0 ) ), h2( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
    float fb( vec2 p ){ return n2( p ) * 0.55 + n2( p * 2.3 + 7.1 ) * 0.29 + n2( p * 5.1 + 3.7 ) * 0.16; }
    float win( float x, float a, float b, float s ){ return smoothstep( a - s, a + s, x ) * ( 1.0 - smoothstep( b - s, b + s, x ) ); }
    // 床の点 P から R の向きに見える色
    vec3 env( vec3 P, vec3 R ){
      vec2 iv = 1.0 / vec2( abs( R.x ) < 1e-4 ? 1e-4 : R.x, abs( R.z ) < 1e-4 ? 1e-4 : R.z );
      float tx = ( ( R.x > 0.0 ? uHw : -uHw + 1.15 ) - P.x ) * iv.x, tz = ( ( R.z > 0.0 ? uZ1 : uZ0 ) - P.z ) * iv.y, tc = ( uCeil - 0.1 ) / max( R.y, 1e-3 );
      float tw = min( tx, tz ), t = min( tw, tc ); vec3 H = P + R * tw; float s = 0.06 + 0.09 * tw;
      vec3 w = mix( uTile * 0.5, uWall * 0.5, smoothstep( 1.2 - s, 1.2 + s, H.y ) );
      if ( tz < tx ) { float o = R.z > 0.0 ? win( H.x, uGate.x, uGate.y, s ) : win( H.x, -uDoor, uDoor, s ); w = mix( w, ( R.z > 0.0 ? uHome : uDay ), o * ( 1.0 - smoothstep( 2.8 - s, 2.8 + s, H.y ) ) ); }
      vec3 C = P + R * tc, c = uWall * 0.42; vec2 D = normalize( R.xz + 1e-5 ); float k = 0.0, sp = 0.10 + 0.045 * tc, sl = sp * 2.6;
      for ( int i = 0; i < ${NL}; i++ ) { if ( float( i ) >= uNl ) break; vec2 d = uLamp[i] - C.xz; d.x -= clamp( d.x, -1.3, 1.3 ); float a = dot( d, D ) / sl, b = ( d.x * D.y - d.y * D.x ) / sp; k += exp( -a * a - b * b ); }
      c += vec3( 1.0, 0.99, 0.9 ) * k * 1.5 * ( 1.0 - 0.8 * smoothstep( 0.42, 0.75, R.y ) ) * min( 1.0, 0.24 / sp );
      vec3 r = mix( c, w, smoothstep( -0.6, 0.6, ( tc - tw ) / ( 0.3 + 0.2 * t ) ) );
      for ( int i = 0; i < 4; i++ ) { vec3 q = uCol[i]; if ( q.z <= 0.0 ) continue; float u = dot( q.xy - P.xz, D ), v = abs( ( q.x - P.x ) * D.y - ( q.y - P.z ) * D.x ); if ( u < 0.2 ) continue; float tq = u / max( 1e-3, length( R.xz ) ), bl = 0.03 + 0.05 * u; if ( tq > t ) continue; float y = P.y + R.y * tq; r = mix( r, mix( uTile * 0.42, uWall * 0.4, smoothstep( 1.5 - bl, 1.5 + bl, y ) ), 1.0 - smoothstep( 0.3 - bl, 0.3 + bl, v ) ); }
      // 人もうっすら映る
      for ( int i = 0; i < ${NW}; i++ ) { if ( uWho[i].z <= 0.0 ) break; vec2 q = uWho[i].xy - P.xz; float u = dot( q, D ), v = abs( q.x * D.y - q.y * D.x ); if ( u < 0.05 ) continue; float tq = u / max( 1e-3, length( R.xz ) ), bl = 0.04 + 0.05 * u; if ( tq > t ) continue; r = mix( r, vec3( 0.07, 0.07, 0.08 ), 0.8 * ( 1.0 - smoothstep( 0.2 - bl, 0.2 + bl, v ) ) * ( 1.0 - smoothstep( 1.55 - bl, 1.65 + bl, P.y + R.y * tq ) ) ); }
      return r;
    }
    void main(){
      vec3 add = vec3( 0.0 ); float a = 0.0; vec3 V = normalize( vW - cameraPosition );
      float edge = min( min( uHw - vW.x, vW.x + uHw - 1.15 ), min( uZ1 - vW.z, vW.z - uZ0 ) );
      float li = 0.0; for ( int i = 0; i < ${NL}; i++ ) { if ( float( i ) >= uNl ) break; vec2 d = uLamp[i] - vW.xz; d.x -= clamp( d.x, -1.3, 1.3 ); float y = uM < 0.5 ? 9.0 : uM < 1.5 ? 0.05 : 0.6 + ( uCeil - vW.y ) * ( uCeil - vW.y ); li += 1.0 / ( 1.0 + ( dot( d, d ) + y ) * ( uM > 0.5 && uM < 1.5 ? 5.0 : 1.2 ) ); }
      if ( uM < 0.5 ) {
        float cw = 1.0 - smoothstep( 1.2, 5.0, abs( vW.x ) ), wear = fb( vW.xz * 0.55 ), fine = fb( vW.xz * 3.1 );
        float ao = texture2D( tAo, vec2( ( vW.x + uHw ) / ( 2.0 * uHw ), ( vW.z - uZ0 ) / ( uZ1 - uZ0 ) ) ).r;
        for ( int i = 0; i < ${NW}; i++ ) { if ( uWho[i].z <= 0.0 ) break; float d = length( vW.xz - uWho[i].xy ); ao = max( ao, 0.62 * exp( -d * d * 9.0 ) ); }
        a = 0.10 + ao * 0.62 + 0.09 * smoothstep( 0.40, 0.75, wear ) * ( 1.0 - 0.6 * cw ) + 0.07 * h2( floor( vW.xz / 0.9 + 0.5 ) + 3.0 ) + 0.10 * exp( -edge * 1.6 ) + 0.05 * ( fine - 0.5 );
        vec3 R = vec3( V.x, -V.y, V.z ); float c = clamp( -V.y, 0.0, 1.0 ), F = 0.075 + 0.80 * pow( 1.0 - c, 3.6 );
        F *= ( 0.62 + 0.38 * cw ) * ( 0.78 + 0.5 * ( fine - 0.45 ) ) * ( 1.0 - 0.35 * smoothstep( 0.42, 0.75, wear ) ) * ( 1.0 - 0.35 * ao );
        // タイルの目地では映らない
        vec2 jt = abs( fract( vW.xz / 0.9 + 0.5 ) - 0.5 ) * 0.9, fw = fwidth( vW.xz ); F *= 1.0 - 0.45 * ( 1.0 - smoothstep( 0.004, 0.012 + max( fw.x, fw.y ), min( jt.x, jt.y ) ) ) * ( 1.0 - smoothstep( 0.01, 0.05, max( fw.x, fw.y ) ) );
        vec3 E = env( vW, R ); add = E * F; a = clamp( a + F * 0.55, 0.0, 0.92 );
        // 出入口と改札から入る光
        float g0 = exp( -( vW.z - uZ0 ) / 2.6 ) * win( vW.x, -uDoor, uDoor, 0.5 + ( vW.z - uZ0 ) * 0.5 ), g1 = exp( -( uZ1 - vW.z ) / 1.8 ) * win( vW.x, uGate.x, uGate.y, 0.5 + ( uZ1 - vW.z ) * 0.5 );
        add += ( uDay * 0.13 * g0 + uHome * 0.11 * g1 ) * ( 1.0 - ao );
      } else if ( uM < 1.5 ) {
        float bx = min( abs( vW.x - 6.2 ), abs( vW.x + 6.2 ) ), bz = min( abs( vW.z - uCol[0].y ), abs( vW.z - uCol[2].y ) ), e = min( edge, min( bx, bz ) - 0.17 );
        float so = fb( vW.xz * vec2( 0.45, 0.7 ) + 11.0 ); a = 0.12 + 0.26 * exp( -max( e, 0.0 ) * 2.2 ) + 0.07 * smoothstep( 0.42, 0.8, so ); vec2 pn = floor( vec2( vW.x + uHw - 0.17, vW.z - uZ0 ) / vec2( 0.45, 0.9 ) ); float ph = h2( pn + 1.3 ); a += 0.08 * ph + 0.03 * step( 0.965, ph ); /* 天井の板1枚ごとの色のちがいと、しみ */
        add = vec3( 1.0, 0.98, 0.88 ) * min( 0.20, li * 0.15 ); a *= 1.0 - 0.6 * min( 1.0, li * 0.6 );
      } else {
        float u = vW.x + vW.z, so = fb( vec2( u * 1.7, vW.y * 0.9 ) + 5.0 ); a = 0.05 + 0.24 * exp( -( uCeil - vW.y ) * 2.4 ) + 0.06 * smoothstep( 0.45, 0.8, so ) + 0.08 * exp( -max( vW.y - 1.2, 0.0 ) * 3.0 );
        add = vec3( 1.0, 0.98, 0.88 ) * min( 0.07, li * 0.05 );
      }
      if ( uLin > 0.5 ) a = 1.0 - pow( 1.0 - a, 1.9 );
      gl_FragColor = vec4( add * ( uLin > 0.5 ? 0.8 : 1.0 ), a );
    }`;
  // 足もとの陰の絵：床に立っている物の形から、離れるほどうすくなる陰を1枚に焼く
  const aoTex = (B, x0, x1, z0, z1) => {
    const W = 768, H = Math.max(64, Math.min(768, Math.round(W * (z1 - z0) / (x1 - x0)))), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), D = im.data, sx = (x1 - x0) / W, sz = (z1 - z0) / H, A = new Float32Array(W * H);
    for (const b of B) { const r = 0.95, i0 = Math.max(0, Math.floor((b[0] - r - x0) / sx)), i1 = Math.min(W - 1, Math.ceil((b[1] + r - x0) / sx)), j0 = Math.max(0, Math.floor((b[2] - r - z0) / sz)), j1 = Math.min(H - 1, Math.ceil((b[3] + r - z0) / sz)), k = Math.min(0.74, 0.35 + b[4] * 0.45), fall = b[4] < 0.6 ? 7 : 3.6;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + (i + 0.5) * sx, z = z0 + (j + 0.5) * sz, d = Math.hypot(Math.max(b[0] - x, x - b[1], 0), Math.max(b[2] - z, z - b[3], 0)); if (d > r) continue; const v = k * Math.exp(-d * fall) * (1 - d / r), q = j * W + i; A[q] = 1 - (1 - A[q]) * (1 - v * 0.9); } }
    for (let q = 0; q < A.length; q++) { D[q * 4] = D[q * 4 + 1] = D[q * 4 + 2] = Math.min(255, A[q] * 255); D[q * 4 + 3] = 255; } g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.flipY = false; return t; };
  // scene に置いた物を見て、床に立つ物の足もと [x0,x1,z0,z1,高さ] を集める（まとめる前によぶ）
  const feet = (scene, o) => { const L = [], v = new T.Vector3(); scene.updateMatrixWorld(true); scene.traverse((q) => { if (!q.isMesh || !q.geometry || (q.material && q.material.transparent)) return; const g = q.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, m = q.matrixWorld; let a = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m); a = [Math.min(a[0], v.x), Math.max(a[1], v.x), Math.min(a[2], v.z), Math.max(a[3], v.z), Math.min(a[4], v.y), Math.max(a[5], v.y)]; }
    if (a[4] > 0.4 || a[5] < 0.1 || a[1] < -o.hw || a[0] > o.hw || a[3] < o.z0 || a[2] > o.z1 || a[1] - a[0] > 14 || a[3] - a[2] > 14) return; const up = Math.max(0, a[4]); L.push([a[0], a[1], a[2], a[3], Math.min(1.2, a[5] - up) * (1 - up * 2)]); }); return L; };
  // o: { hw, zf, zb, ceil, dl, gx0, gx1, lamps, pz, tile, wall }
  const build = (scene, o) => {
    const z0 = o.zf + 0.185, z1 = o.zb - 0.185, lin = (c) => { const q = new T.Color(c); return new T.Vector3(q.r, q.g, q.b); }, v2 = (x, y) => new T.Vector2(x, y);
    const F = { z0, z1, hw: o.hw }, B = feet(scene, F).filter((b) => b[4] > 0.05), ao = aoTex(B, -o.hw, o.hw, z0, z1), lamps = o.lamps.slice(0, NL), day = new T.Vector3(1, 1, 1), home = new T.Vector3(1, 1, 1), who = Array.from({ length: NW }, () => new T.Vector3());
    const U = { uLin: { value: 0 }, uCeil: { value: o.ceil }, uHw: { value: o.hw }, uZ0: { value: z0 }, uZ1: { value: z1 }, uDoor: { value: o.dl }, uNl: { value: lamps.length }, uGate: { value: v2(o.gx0, o.gx1) }, uDay: { value: day }, uHome: { value: home }, uTile: { value: lin(o.tile) }, uWall: { value: lin(o.wall) }, uLamp: { value: Array.from({ length: NL }, (_, i) => lamps[i] ? v2(lamps[i][0], lamps[i][1]) : v2(999, 999)) }, uCol: { value: [[-6.2, o.pz[0]], [6.2, o.pz[0]], [-6.2, o.pz[1]], [6.2, o.pz[1]]].map(([x, z]) => new T.Vector3(x, z, 0.3)) }, uWho: { value: who }, tAo: { value: ao } };
    const mk = (m) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: Object.assign({ uM: { value: m } }, U), transparent: true, depthWrite: false, toneMapped: false, blending: 5, blendSrc: 201, blendDst: 205, blendEquation: 100, blendSrcAlpha: 200, blendDstAlpha: 201, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const put = (w, h, x, y, z, rx, ry, m) => { if (w < 0.05 || h < 0.05) return; const q = new T.Mesh(new T.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); q.renderOrder = -1; q.userData.keep = true; q.userData.teri = 1; q.onBeforeRender = (r) => { U.uLin.value = r.getRenderTarget() ? 1 : 0; }; scene.add(q); };
    const P = Math.PI, zc = (z0 + z1) / 2, d = z1 - z0, W = o.hw * 2, m2 = mk(2), Y = 1.21, H = o.ceil - Y, up = o.ceil - 2.8; put(W - 0.3, d, 0, 0.013, zc, -P / 2, 0, mk(0)); put(W - 0.36, d, 0, o.ceil - 0.018, zc, P / 2, 0, mk(1));
    const zI = [z0 + 0.004, z1 - 0.004], X = o.hw - 0.15;
    for (const [k, a, b] of [[0, -o.dl, o.dl], [1, o.gx0, o.gx1]]) { const z = zI[k], ry = k ? P : 0; put(a + X, H, (a - X) / 2, Y + H / 2, z, 0, ry, m2); put(X - b, H, (X + b) / 2, Y + H / 2, z, 0, ry, m2); put(b - a, up, (a + b) / 2, 2.8 + up / 2, z, 0, ry, m2); }
    // 昼夜で外の明るさを変える。c＝空のすその色、k＝外の明るさ
    const sky = (c, k) => { const q = new T.Color(c).lerp(new T.Color('#eef0f0'), 0.5); day.set(q.r, q.g, q.b).multiplyScalar(k); home.copy(day).multiplyScalar(0.62); home.set(Math.max(home.x, 0.24), Math.max(home.y, 0.24), Math.max(home.z, 0.22)); /* 夜もホームの灯りがあるので、改札の向こうは真っ暗にならない */ };
    // 歩いている人の足もと
    const step = (L) => { let n = 0; for (const q of L || []) { const p = q.g && q.g.position; if (!p || p.z < z0 - 0.3 || p.z > z1 + 0.3 || Math.abs(p.x) > o.hw || p.y > 0.3 || p.y < -0.2 /* 座っている人は、腰掛けの陰に入る */ || n >= NW) continue; who[n++].set(p.x, p.z, 1); } for (; n < NW; n++) who[n].z = 0; };
    return { sky, step, dispose: () => ao.dispose() };
  };
  return { build };
};
