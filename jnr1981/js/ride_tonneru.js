// v15.78f273 車窓のトンネルの中：覆工（コンクリート・れんが・切り石）の壁に、打ちつぎ目・水のしみ・煤・待避所・灯り・電線。窓の明かりが壁を照らし、窓ガラスには車内が映る。
// 手本：古い鉄道トンネルの写真（れんがの壁が煤で黒く、上の方ほど暗い）。しみ・待避所・電線の場所と数は作ったもの。どの線がどの壁かは坑門（ride_komon.js）と同じ割りふり。
(function () {
  'use strict';
  window.__SW_TONNERU = function (K) {
    const { T, cache, canvasTex, texOf } = K, WIN0 = 0.85, WIN1 = 1.65, ZS = 1.42;
    const U = { uCar: { value: new T.Matrix4() }, uRng: { value: new T.Vector2(-10, 10) }, uBl: { value: 0 }, uSide: { value: 1 }, uRes: { value: new T.Vector2(1, 1) }, uIn: { value: null } }, PZ = 1.38;
    const NOISE = `
      float tnH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      float tnN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( tnH( i ), tnH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( tnH( i + vec2( 0.0, 1.0 ) ), tnH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`;
    const LAMP = { con: 25, renga: 50, ishi: 50 };
    const wallM = (kind) => cache['tonneru|' + kind] || (cache['tonneru|' + kind] = (() => {
      const m = new T.MeshBasicMaterial({ map: texOf(kind), fog: false }), con = kind === 'con';
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
          attribute vec4 aT; uniform mat4 uCar; varying vec4 vT; varying vec2 vS; varying vec3 vC, vCam, vNc;`)
          .replace('#include <project_vertex>', `#include <project_vertex>
          vT = aT; vS = uv; vC = ( uCar * modelMatrix * vec4( position, 1.0 ) ).xyz; vCam = ( uCar * vec4( cameraPosition, 1.0 ) ).xyz; vNc = mat3( uCar ) * mat3( modelMatrix ) * normal;`);
        // aT ＝ (高さ y, 左右 -1/1, 坑口からの外の明るさ, 壁の丸みの上の方 0〜1)
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          varying vec4 vT; varying vec2 vS; varying vec3 vC, vCam, vNc; uniform vec2 uRng; uniform float uBl;${NOISE}
          float tnE( float d, float y ) { return 0.5 * ( ( ${WIN1} - y ) / sqrt( d * d + ( ${WIN1} - y ) * ( ${WIN1} - y ) ) - ( ${WIN0} - y ) / sqrt( d * d + ( ${WIN0} - y ) * ( ${WIN0} - y ) ) ); }
          float tnBar( float x, float w ) { float a = uBl * 0.5 + fwidth( vS.x ) * 0.7 + 0.004; return ( smoothstep( -w - a, -w + a, x ) - smoothstep( w - a, w + a, x ) ) * min( 1.0, 2.0 * w / ( 2.0 * w + uBl ) + 0.12 ); }`)
          .replace('#include <map_fragment>', `
          float x = vS.x, y = vT.x, sd = vT.y; vec3 t = vec3( 0.0 );
          for ( int i = -3; i <= 3; i ++ ) t += texture2D( map, vec2( x + float( i ) * uBl * 0.16, vS.y ) * 0.25, uBl * 6.0 ).rgb;
          t /= 7.0; t = mix( t, texture2D( map, vec2( x, vS.y ) * 0.25, ${con ? '5.5' : '4.5'} ).rgb, ${con ? '0.62' : '0.42'} ); // 型わくの板の目・目地は、煤で半分ほど消える
          vec2 sv = vec2( x + sd * 371.0, vS.y );
          float big = tnN( sv * vec2( 0.22, 0.35 ) ) * 0.6 + tnN( sv * vec2( 0.9, 0.7 ) + 7.0 ) * 0.4;
          float run = tnN( vec2( sv.x * 2.6, sv.y * 0.22 ) ) * tnN( vec2( sv.x * 0.33 + 9.0, sv.y * 0.12 ) );
          t *= 0.72 + 0.5 * big; // むら${kind === 'renga' ? '\n          t = mix( vec3( dot( t, vec3( 0.3, 0.55, 0.15 ) ) ) * vec3( 1.06, 0.98, 0.9 ), t, 0.42 ) * mix( 1.0, 0.45, smoothstep( 0.42, 0.72, tnN( sv * vec2( 0.45, 0.8 ) + 21.0 ) ) ); // 煤けたれんが' : ''}
          float wet = smoothstep( 0.36, 0.56, run ) * smoothstep( 0.0, 0.8, 5.6 - vS.y );
          t *= mix( vec3( 1.0 ), vec3( 0.58, 0.56, 0.52 ), wet ); // 水のしみ
          ${con ? `float jx = mod( x + 2.0, 10.0 ) - 5.0, jh = tnH( vec2( floor( ( x + 2.0 ) / 10.0 ), sd ) ); // 打ちつぎ目は10mごと
          t *= 1.0 - 0.62 * tnBar( jx, 0.035 );
          float lk = tnBar( jx + 0.12 * ( tnN( vec2( 3.0, sv.y * 1.3 ) ) - 0.5 ), 0.10 + 0.22 * jh ) * step( 0.35, jh ) * smoothstep( 0.25, 0.75, tnN( vec2( sv.x * 5.0, sv.y * 1.1 ) ) + 0.18 );
          t = mix( t, jh > 0.72 ? vec3( 0.66, 0.64, 0.57 ) : vec3( 0.10, 0.085, 0.06 ), lk * 0.62 ); // つぎ目からの白い石灰・さびた水`
          : `float lk = smoothstep( 0.62, 0.8, tnN( vec2( sv.x * 0.8, sv.y * 0.5 ) + 40.0 ) ) * smoothstep( 0.3, 0.8, tnN( sv * vec2( 5.0, 1.6 ) ) ); t = mix( t, vec3( 0.52, 0.49, 0.43 ), lk * 0.4 ); // 目地からにじむ石灰`}
          t *= mix( 1.0, ${con ? '0.5' : '0.34'}, smoothstep( 1.4, 5.2, y + ( big - 0.5 ) * 1.6 ) ); // 煤：上ほど黒い
          t = mix( t, t * vec3( 0.5, 0.5, 0.42 ), smoothstep( 0.35, -1.0, y + ( big - 0.5 ) ) ); // すそは湿って黒い
          // 待避所：50mごと、壁をくりぬいた奥行き0.7mのくぼみ
          float lp = ${LAMP[kind]}.0, nx = mod( x - ( sd < 0.0 ? 9.0 : 34.0 ) + 25.0, 50.0 ) - 25.0; float nin = 0.0, nsh = 1.0;
          float nTop = 0.42 + sqrt( max( 0.0, 0.4225 - nx * nx ) ) * 0.8;
          if ( vT.w < 0.01 ) {
            nin = tnBar( nx, 0.65 ) * ( 1.0 - smoothstep( nTop - 0.02, nTop + 0.02, y ) );
            float rim = tnBar( nx, 0.81 ) * ( 1.0 - smoothstep( nTop + 0.14, nTop + 0.18, y ) );
            t *= 1.0 + 0.22 * ( rim - nin );
            if ( nin > 0.0 ) { vec3 r = normalize( vC - vCam ); float rz = max( abs( r.z ), 0.12 ), hx = nx + r.x / rz * 0.7, hy = y + r.y / rz * 0.7;
              nsh = abs( hx ) > 0.65 ? 0.24 : hy > nTop ? 0.12 : 0.42; vec3 bk = texture2D( map, vec2( x + r.x / rz * 0.7, hy ) * 0.25 ).rgb * 0.62; t = mix( t, bk * nsh, nin ); }
          }
          // 電線：受け金具のあいだで少したるむ
          if ( vT.w < 0.3 ) { float sp = ${con ? '5.0' : '4.0'}, f = fract( x / sp ), sag = 0.5 - 0.5 * cos( f * 6.2832 ), ya = fwidth( y ) * 0.8 + 0.002, c = 0.0, hi = 0.0, sw = 0.0;
            for ( int i = 0; i < 3; i ++ ) { float k = float( i ), yc = ( sd < 0.0 ? 1.42 : 1.24 ) + k * 0.13 - sag * ( 0.035 + 0.022 * tnH( vec2( floor( x / sp ), k + sd ) ) ), w = i == 1 ? 0.017 : 0.010; if ( sd > 0.0 && i == 2 ) continue;
              c = max( c, smoothstep( w + ya, w - ya, abs( y - yc ) ) ); hi = max( hi, smoothstep( w * 0.5 + ya, 0.0, abs( y - yc - w * 0.45 ) ) ); sw = max( sw, smoothstep( w * 2.6, 0.0, abs( y - yc + w * 2.2 ) ) ); }
            t *= 1.0 - 0.3 * sw * ( 1.0 - nin ); t = mix( t, mix( vec3( 0.05, 0.048, 0.044 ), vec3( 0.20, 0.195, 0.18 ), hi ), c );
            float hb = tnBar( ( f > 0.5 ? f - 1.0 : f ) * sp, 0.045 ) * smoothstep( 0.03, 0.0, abs( y - ( sd < 0.0 ? 1.54 : 1.3 ) ) - 0.2 ); t = mix( t, vec3( 0.13, 0.085, 0.06 ), hb * 0.95 ); }
          // 距離の標（白い板）
          if ( vT.w < 0.01 && sd > 0.0 ) { float px = mod( x - 21.0, 100.0 ) - 50.0; t = mix( t, vec3( 0.62, 0.61, 0.56 ) * ( 1.0 - 0.8 * tnBar( px, 0.03 ) * step( abs( y - 0.86 ), 0.1 ) ), tnBar( px, 0.13 ) * step( abs( y - 0.86 ), 0.17 ) ); }
          // 光：窓の明かり（帯の形の光源）、壁の灯り、坑口の外の光
          float d = max( abs( vC.z ) - ${ZS}, 0.2 ), al = smoothstep( uRng.x - 1.2, uRng.x + 1.6, vC.x ) * smoothstep( uRng.y + 1.2, uRng.y - 1.6, vC.x );
          float E = max( 0.0, tnE( d, vC.y ) ) * al * ( 1.0 + 0.16 * cos( vC.x * 4.2 ) * exp( -d * 0.5 ) );
          float lx = mod( x - ( sd < 0.0 ? 6.0 : ${LAMP[kind] === 25 ? '16.0' : '31.0'} ) + lp * 0.5, lp ) - lp * 0.5, lr = lx * lx + ( y - 2.2 ) * ( y - 2.2 );
          float La = 0.5 / ( 1.0 + 3.2 * lr ) * smoothstep( 36.0, 4.0, lr );
          vec3 L = vec3( 1.0, 0.95, 0.84 ) * E * ${con ? '0.36' : '0.5'} + vec3( 1.0, 0.86, 0.62 ) * La + vec3( 0.80, 0.88, 1.0 ) * vT.z + vec3( 0.012, 0.012, 0.011 );
          diffuseColor.rgb = t * L;`);
      };
      m.customProgramCacheKey = () => 'tonneru1' + kind; return m; })());
    // 10m（重ねつき）の覆工。zl/zr 壁の面、ar/ay 丸天井、x0〜x1 線路にそった位置、day(x) 坑口からの光
    const lining = (g, kind, o) => { const { x0, x1, zl, zr, ar, ay, day } = o, zm = (zl + zr) / 2, xc = (x0 + x1) / 2, P = [], N = [], Uv = [], A = [], I = [], ub = Math.floor(x0 / 2000) * 2000, e = 0.03;
      for (const sd of [-1, 1]) { const zw = sd < 0 ? zl + e : zr - e, hw = Math.abs(zw - zm), r = ar - e, a0 = Math.acos(Math.min(1, hw / r)), pf = [[-1.15, zw, 0, -sd, 0]]; // 高さ, z, 法線y, 法線z, 丸みの割合
        const y1 = ay + Math.sin(a0) * r; pf.push([y1, zw, 0, -sd, 0]); for (let i = a0 > 0.02 ? 0 : 1; i <= 9; i++) { const a = a0 + (Math.PI / 2 - a0) * i / 9; pf.push([ay + Math.sin(a) * r, zm + sd * Math.cos(a) * r, -Math.sin(a), -sd * Math.cos(a), 0.02 + 0.98 * i / 9]); }
        let s = 0; const ss = pf.map((p, i) => (i ? (s += Math.hypot(p[0] - pf[i - 1][0], p[1] - pf[i - 1][1])) : 0)), NX = 5;
        for (let i = 0; i <= NX; i++) { const x = x0 + (x1 - x0) * i / NX, dy = day(x), b = P.length / 3; pf.forEach((p, j) => { P.push(x - xc, p[0], p[1]); N.push(0, p[2], p[3]); Uv.push(x - ub, ss[j]); A.push(p[0], sd, dy, p[4]); if (i < NX && j < pf.length - 1) { const q = b + j, w = q + pf.length; I.push(...(sd < 0 ? [q, w, q + 1, w, w + 1, q + 1] : [q, q + 1, w, w, q + 1, w + 1])); } }); } }
      const q = new T.BufferGeometry(); for (const [n, B, c] of [['position', P, 3], ['normal', N, 3], ['uv', Uv, 2], ['aT', A, 4]]) q.setAttribute(n, new T.BufferAttribute(new Float32Array(B), c)); q.setIndex(I);
      const m = new T.Mesh(q, wallM(kind)); m.position.x = xc; m.userData.keep = true; m.userData.noLift = true; g.add(m); return m; };
    // 窓ガラスに映る車内：車内を窓の面でうら返して別の絵に描き（mirror）、ガラスの所にうすく足す
    const paneM = () => cache.winRefl || (cache.winRefl = (() => {
      const m = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending || 2, fog: false });
      m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uCar; varying vec3 vC, vCam; varying float vNz;').replace('#include <project_vertex>', '#include <project_vertex>\nvC = ( uCar * modelMatrix * vec4( position, 1.0 ) ).xyz; vCam = ( uCar * vec4( cameraPosition, 1.0 ) ).xyz; vNz = normal.z;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uIn; uniform vec2 uRes; uniform float uSide; varying vec3 vC, vCam; varying float vNz;').replace('#include <map_fragment>', `
          vec3 r = normalize( vC - vCam ); if ( uSide * vC.z < 0.0 || vNz * uSide > -0.5 ) discard; // 車内から見た面だけ
          diffuseColor.rgb = texture2D( uIn, gl_FragCoord.xy / uRes ).rgb * ( 0.14 + 0.5 * pow( 1.0 - abs( r.z ), 4.0 ) ) * 8.3; // 濃さ(opacity)は0.12まで上がるので、その分もどす
          `); };
      m.customProgramCacheKey = () => 'tonneruPane2'; return m; })());
    let rt = null, LD = [0, 0, 0], SK = 0; const V2 = new T.Vector2(), V3 = new T.Vector3(), CC = new T.Color(), MR = new T.Matrix4();
    const mirror = (rd, scene, cam, c, seated) => { const m = cache.winRefl, I = c.I; if (!m || !I || !I.g.parent) return; const warm = !I.mirW; if (!warm && m.opacity < 0.003) return; I.mirW = true;
      { const e = cam.matrixWorld.elements, d = LD[0] * e[8] + LD[1] * e[9] + LD[2] * e[10]; LD = [e[8], e[9], e[10]]; if (!warm && rt && d > 0.999995 && ++SK % 4) return; SK = 0; } // 顔を動かしていない間は、4コマに1回だけ描き直す
      rd.getDrawingBufferSize(V2); const w = Math.max(2, Math.round(V2.x * 0.7)), h = Math.max(2, Math.round(V2.y * 0.7)); if (!rt) rt = new T.WebGLRenderTarget(w, h, { type: 1016 }); else if (rt.width !== w || rt.height !== h) rt.setSize(w, h); U.uIn.value = rt.texture; U.uRes.value.copy(V2);
      cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, q = U.uCar.value.elements, fz = -(q[2] * e[8] + q[6] * e[9] + q[10] * e[10]); if (Math.abs(fz) > 0.02) U.uSide.value = fz > 0 ? 1 : -1;
      const hid = []; for (let o = I.g; o.parent; o = o.parent) for (const b of o.parent.children) if (b !== o && b.visible && !b.isLight) { b.visible = false; hid.push(b); }
      const g = I.g, bg = scene.background, au = scene.matrixWorldAutoUpdate, sa = rd.shadowMap.autoUpdate, sn = rd.shadowMap.needsUpdate, al = rd.getClearAlpha(); rd.getClearColor(CC);
      try { g.parent.updateWorldMatrix(true, false); g.updateMatrix(); MR.makeScale(1, 1, -1); MR.elements[14] = 2 * PZ * U.uSide.value; g.matrix.premultiply(MR); g.matrixAutoUpdate = false; g.updateMatrixWorld(true); if (I.me) { const q = c.seat; I.me.visible = seated && !!q; if (q) { I.me.position.set(q.x, 0, q.z); I.me.rotation.y = q.face; I.me.updateMatrixWorld(true); } }
        m.visible = false; scene.background = null; scene.matrixWorldAutoUpdate = false; rd.shadowMap.autoUpdate = false; rd.shadowMap.needsUpdate = false; rd.setClearColor(0x000000, 1); rd.setRenderTarget(rt); rd.clear(); rd.render(scene, cam);
      } finally { rd.setRenderTarget(null); rd.setClearColor(CC, al); rd.shadowMap.autoUpdate = sa; rd.shadowMap.needsUpdate = sn; scene.matrixWorldAutoUpdate = au; scene.background = bg; m.visible = true; if (I.me) I.me.visible = false; g.matrixAutoUpdate = true; g.updateMatrix(); g.updateMatrixWorld(true); for (const b of hid) b.visible = true; } };
    // 毎コマ：乗っている車両の向き・列車の長さ・速さ
    const tick = (c, t, v, CAR_LEN) => { const k = Math.round(c.carX / CAR_LEN), cg = t.carsG && t.carsG[k]; if (!cg) return; cg.updateMatrixWorld(); U.uCar.value.copy(cg.matrixWorld).invert(); U.uRng.value.set(-k * CAR_LEN - 9.6, (t.cars - 1 - k) * CAR_LEN + 9.6); U.uBl.value = Math.min(0.3, (v || 0) * 0.011); };
    const off = () => { U.uIn.value = null; }; // 「かるく」に替えた時
    return { lining, paneM, mirror, off, tick, LAMP };
  };
})();
