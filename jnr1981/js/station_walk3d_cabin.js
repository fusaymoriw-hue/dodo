// station_walk3d_cabin.js : 乗った車両の車内（座席・窓わく・網棚・天井・扇風機・つり革・床）と、車内の光
// 手本：Wikimedia Commons の車内の写真（101系・115系・153系・455系・クハ481・181系・キハ20・キハ147・オハ47。多くは後の時代や保存車の写真）。寸法は外の絵(carPlan)に合わせて作ったもの
// 光：窓の並びを式で持ち、日ざしが床や座席に落ちる所・窓からのやわらかい明るさ・床のつやに映る窓を、点ごとに計算する（影の絵は使わない）
window.__SW_CABIN = (K) => {
  const { T, canvasTex, FONT, mat, matCache, texCache, hashName, sign, signTex, Q } = K;
  const Y0 = 0.15, WY0 = 0.85, WY1 = 1.65, ZW = 1.38, HL = 9.88; // 床・窓の下と上・側の壁・車端
  const CEIL = [[1.375, 2.02], [1.36, 2.09], [1.31, 2.16], [1.22, 2.225], [1.08, 2.28], [0.88, 2.325], [0.6, 2.36], [0.3, 2.38], [0, 2.386]]; // 天井の丸み [z, y]
  const ceilY = (z) => { const a = Math.abs(z); for (let i = 1; i < CEIL.length; i++) if (a >= CEIL[i][0]) { const p = CEIL[i - 1], q = CEIL[i], t = Math.min(1, (a - q[0]) / (p[0] - q[0])); return q[1] + (p[1] - q[1]) * t; } return 2.386; };
  // ---------- 車種ごとの色と造り（1981年の国鉄の標準的な内装。号車ごとの細かい違いは作ったもの） ----------
  const SPEC = (look, tr, style) => {
    const kd = look.kind, lb = look.label || '', o = { wall: '#c5cbb8', low: '#b3baa8', ceil: '#f0eee4', seat: '#27508c', frame: '#c9cbc4', arm: '#d8d6cc', door: '#b4b8b4', floor: '#7f827a', pole: '#d3d6d8', sash: '#c6cac9', grip: 'arc', fan: true, lamp: 'tube', net: true, strap: 'door' };
    if (style === 'recl') return Object.assign(o, { wall: '#e4dcc6', low: '#d3cab2', ceil: '#f2eee2', seat: /583/.test(lb) ? '#2b5a94' : '#214a90', door: '#cfc4a6', floor: '#6e7068', arm: '#cfd2d0', fan: false, ac: true, net: false, strap: '', curtain: /181|80系/.test(lb) ? '#a08a58' : '#8f8a78' });
    if (/583/.test(lb)) return Object.assign(o, { wall: '#e4dcc6', low: '#d3cab2', ceil: '#f2eee2', seat: '#2b5a94', frame: '#cfc6b0', door: '#cfc4a6', floor: '#6e7068', fan: false, ac: true, strap: '', cover: true, hi: 1, grip: 'none', noad: 1 });
    if (kd === 'k103') return Object.assign(o, /101/.test(lb) ? { wall: '#b4c6ae', low: '#a3b69e', door: '#a9bca4', seat: '#1f62a0' } : { wall: '#c0ccb6', low: '#aebba5', seat: '#235d9b' }, { strap: 'all' });
    if (kd === 'k113') return Object.assign(o, /105/.test(lb) ? { wall: '#ddd6c2', low: '#ccc4ae', ac: false, strap: 'all' } : { strap: 'door' });
    if (kd === 'k117') return Object.assign(o, { wall: '#e2d5b8', low: '#8a5f3e', wood: 1, seat: '#9a5f3a', frame: '#8a5f3e', arm: '#6d4630', door: '#c9bda0', floor: '#857a6a', fan: false, ac: true, strap: '', cover: true, grip: 'none' });
    if (kd === 'k50') return Object.assign(o, { wall: '#ddd5bd', low: '#cbc2a8', seat: '#2a4c88', floor: '#7b7d76', strap: '' });
    if (kd === 'k24') return Object.assign(o, { wall: '#dfd8c4', low: '#cbc3ad', seat: '#2c5590', fan: false, ac: true, strap: '', curtain: '#cbb489', net: false });
    if (kd === 'kyu') { const br = /ぶどう/.test(lb); return Object.assign(o, { wall: '#8a5535', low: '#794728', varnish: 1, ceil: br ? '#e9e4d4' : '#eceade', seat: br ? '#37765f' : '#2f5b86', frame: '#7a4629', arm: '#8a5230', door: '#84502f', floor: '#75604c', plank: 1, sash: '#7a4a2a', lamp: 'globe', grip: 'none', strap: '' }); }
    if (look.emu) return Object.assign(o, { wall: '#dccfb4', low: '#cbbd9f', ceil: '#efe8d6', frame: '#c9c0ac', fan: false, ac: true, strap: '', door: '#cbbd9f' }); // 急行形の電車
    if (/58系/.test(lb)) return Object.assign(o, { wall: '#d6ccb2', low: '#c4b99c', frame: '#c6bda8', strap: '', door: '#bfb494' });
    if (/20系/.test(lb)) return Object.assign(o, { wall: '#aebd99', low: '#9cac88', ceil: '#e6e8d6', seat: '#3b7389', frame: '#d7d6ca', arm: '#e2e0d4', door: '#a3b28f', floor: '#75695c', strap: '' });
    return Object.assign(o, { wall: '#dcd8c6', low: '#cac6b2', seat: '#2a478e', frame: '#d5d3c6', strap: 'door' }); // キハ40・47
  };
  // ---------- 絵（どれも灰色の濃淡。色は頂点の色でつける） ----------
  const tex = (k, w, h, f) => texCache[k] || (texCache[k] = (() => { const t = canvasTex(w, h, f); t.wrapS = t.wrapT = 1000; t.anisotropy = 8; return t; })());
  const R = (s) => { let a = s; return () => { a = (a * 16807) % 2147483647; return (a & 0xffffff) / 0xffffff; }; };
  const noisy = (g, w, h, base, amp, r, fx) => { const im = g.createImageData(w, h), d = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = base + (r() - 0.5) * amp + (fx ? fx(x, y) : 0), i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } g.putImageData(im, 0, 0); };
  const clothT = () => tex('cab|cloth', 256, 256, (g, w, h) => { const r = R(71), row = Array.from({ length: h }, () => (r() - 0.5) * 9); // モケット：短い毛の向きと、織りの細かいすじ
    noisy(g, w, h, 216, 46, r, (x, y) => ((x ^ y) & 1 ? 5 : -5) + (y % 4 === 0 ? -8 : 0) + row[y]);
    for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 14 + r() * 44, u = g.createRadialGradient(x, y, 1, x, y, q), dk = r() < 0.5; u.addColorStop(0, dk ? 'rgba(90,90,90,.13)' : 'rgba(255,255,255,.12)'); u.addColorStop(1, 'rgba(128,128,128,0)'); for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.save(); g.translate(dx, dy); g.fillStyle = u; g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); } } });
  const floorT = () => tex('cab|floor', 512, 512, (g, w, h) => { const r = R(37); noisy(g, w, h, 206, 26, r); // リノリウム：細かい斑点と、靴のすり傷
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(40,36,30,.16)'; g.fillRect(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 1.6); }
    for (let i = 0; i < 80; i++) { g.strokeStyle = `rgba(${r() < 0.6 ? '30,26,22' : '250,248,240'},${0.05 + r() * 0.1})`; g.lineWidth = 0.6 + r() * 1.3; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.quadraticCurveTo(x + 20 - r() * 40, y + r() * 14, x + (r() - 0.5) * 90, y + (r() - 0.5) * 26); g.stroke(); } });
  const panelT = () => tex('cab|panel', 256, 256, (g, w, h) => { const r = R(53); noisy(g, w, h, 240, 12, r); for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.6 ? 'rgba(120,112,96,.10)' : 'rgba(255,255,255,.4)'; g.fillRect(r() * w, r() * h, 1 + r() * 5, 1); } }); // 化粧板の細かい柄
  const netT = () => tex('cab|net', 128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; const s = 32; for (let i = -4; i <= 8; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s + h, h); g.stroke(); g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s - h, h); g.stroke(); } }); // 網棚のひし形の網
  // ---------- 車内の光 ----------
  const GL = `
    uniform vec4 uW[ 18 ]; uniform vec3 uLamp; uniform vec3 uWall; uniform float uGl;
    varying vec3 vCb, vCn, vCe; varying mat3 vCm;
    float cbWin( vec2 h, float b ) { float s = 0.0; for ( int i = 0; i < 18; i ++ ) { vec4 w = uW[ i ]; if ( w.y <= w.x ) break; s = max( s, smoothstep( w.x - b, w.x + b, h.x ) * smoothstep( w.y + b, w.y - b, h.x ) * smoothstep( w.z - b, w.z + b, h.y ) * smoothstep( w.w + b, w.w - b, h.y ) ); } return s; }
    float cbX( float x, float b ) { float s = 0.0; for ( int i = 0; i < 18; i ++ ) { vec4 w = uW[ i ]; if ( w.y <= w.x ) break; s += smoothstep( w.x - b, w.x + b, x ) * smoothstep( w.y + b, w.y - b, x ); } return min( 1.0, s ); }
    vec3 cbDir( vec3 d ) { return vCm * inverseTransformDirection( d, viewMatrix ); }
    // 日ざし：その点から太陽の方へのばした線が、窓の中を通るか
    float cbSun( vec3 p, vec3 d ) { if ( abs( d.z ) < 0.015 ) return 0.0; float t = max( 0.0, ( sign( d.z ) * ${ZW} - p.z ) / d.z ); return cbWin( p.xy + d.xy * t, 0.006 + 0.012 * t ); }
    // 窓からのやわらかい明るさ：窓の帯が見える角度
    float cbSky( vec3 p, vec3 n ) { float s = 0.0; for ( int i = 0; i < 2; i ++ ) { float sz = i == 0 ? 1.0 : -1.0, dz = max( ${ZW} - sz * p.z, 0.05 ); vec2 a = normalize( vec2( dz, ${WY0} - p.y ) ), b = normalize( vec2( dz, ${WY1} - p.y ) ), m = normalize( a + b ); float an = acos( clamp( dot( a, b ), -1.0, 1.0 ) ); s += an * max( 0.0, 0.2 + 0.8 * ( n.z * sz * m.x + n.y * m.y ) + 0.42 * abs( n.x ) ) * ( 0.3 + 0.7 * cbX( p.x, 0.16 + max( dz, abs( p.y - 1.25 ) * 1.1 ) * 0.6 ) ); } return s; }
    float cbTube( vec3 p, vec3 n ) { float s = 0.0; for ( int i = 0; i < 2; i ++ ) { vec2 d = vec2( ( i == 0 ? 0.5 : -0.5 ) - p.z, 2.3 - p.y ); float l = max( length( d ), 0.16 ); s += ( max( 0.0, ( n.z * d.x + n.y * d.y ) / l ) + 0.5 * abs( n.x ) ) / ( 0.45 + l ); } return s + 0.34; }
    vec3 cbDay() {
      #if NUM_HEMI_LIGHTS > 0
        return hemisphereLights[ 0 ].skyColor;
      #else
        return vec3( 0.6 );
      #endif
    }
    // つや：反射の先が、窓か、壁か、天井の灯りか
    vec3 cbEnv( vec3 p, vec3 r, float ro ) { float tz = abs( r.z ) < 0.001 ? 99.0 : max( 0.0, ( sign( r.z ) * ${ZW} - p.z ) / r.z ), ty = r.y > 0.001 ? ( 2.34 - p.y ) / r.y : r.y < -0.001 ? ( ${Y0} - p.y ) / r.y : 99.0; ty = max( ty, 0.0 ); vec3 day = cbDay(), am = day * 0.10 + uLamp * 0.22;
      if ( tz < ty ) { vec3 h = p + r * tz; return mix( uWall * am, day * ( 0.42 + 0.5 * smoothstep( 1.0, 1.5, h.y ) ), cbWin( h.xy, 0.015 + ro * 0.5 * min( tz, 2.0 ) ) ); }
      vec3 h = p + r * ty; if ( r.y < 0.0 ) return uWall * am * 0.45; float b = 0.03 + ro * 0.45 * ty; return vec3( 0.85, 0.84, 0.8 ) * am + uLamp * uGl * smoothstep( 0.05 + b, 0.02, abs( abs( h.z ) - 0.5 ) ) * 0.05 / ( 0.05 + b ); }
  `, RE = `
    void RE_CbDirect( const in IncidentLight dl, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial m, inout ReflectedLight rl ) {
      #if NUM_DIR_LIGHTS > 0
        if ( dot( dl.direction, directionalLights[ 0 ].direction ) < 0.99999 ) return; // 車内の点の灯りは使わない（蛍光灯は下の式で）
        float s = cbSun( vCb, cbDir( dl.direction ) ); if ( s < 0.004 ) return; IncidentLight q = dl; q.color *= s; RE_Direct_Physical( q, gp, gn, gv, gc, m, rl );
      #endif
    }
    void RE_CbDiffuse( const in vec3 ir, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial m, inout ReflectedLight rl ) { vec3 n = cbDir( gn ); RE_IndirectDiffuse_Physical( cbDay() * ( 0.13 + 1.05 * cbSky( vCb, n ) ) + uLamp * cbTube( vCb, n ), gp, gn, gv, gc, m, rl ); }
    void RE_CbSpecular( const in vec3 ra, const in vec3 ir, const in vec3 cc, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial m, inout ReflectedLight rl ) { vec3 n = cbDir( gn ), v = normalize( vCb - vCe ); RE_IndirectSpecular_Physical( cbEnv( vCb, reflect( v, n ), m.roughness ), vec3( 0.0 ), vec3( 0.0 ), gp, gn, gv, gc, m, rl ); }
    #undef RE_Direct
    #undef RE_IndirectDiffuse
    #undef RE_IndirectSpecular
    #define RE_Direct RE_CbDirect
    #define RE_IndirectDiffuse RE_CbDiffuse
    #define RE_IndirectSpecular RE_CbSpecular
  `;
  const patch = (m, U, key) => { m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCb, vCn, vCe; varying mat3 vCm;').replace('#include <project_vertex>', '#include <project_vertex>\nvCb = position; vCn = normal; vCe = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz; vCm = transpose( mat3( modelMatrix ) );');
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${GL}\n${RE}`); };
    m.customProgramCacheKey = () => 'cabin1' + (key || ''); return m; };
  // 1つの車両の材質ひとそろい（窓の並びと壁の色だけがちがう。シェーダーは共通）
  const mats = (id, W, S) => matCache[`cabin|${id}`] || (matCache[`cabin|${id}`] = (() => {
    const U = { uW: { value: new Float32Array(Array.from({ length: 18 }, (_, i) => W[i] || [0, 0, 0, 0]).flat()) }, uLamp: { value: new T.Color(S.lamp === 'globe' ? '#ffdca6' : '#f1f4ea').multiplyScalar(S.lamp === 'globe' ? 0.62 : 0.8) }, uWall: { value: new T.Color(S.wall) }, uGl: { value: S.lamp === 'globe' ? 3 : 9 } };
    const st = (o, k) => patch(new T.MeshStandardMaterial(Object.assign({ vertexColors: true, metalness: 0 }, o)), U, k), wood = S.varnish || S.wood ? mat('#ffffff', 'wood').map : null;
    return { U, isCabin: true, paint: st({ roughness: 0.42 }), ceil: st({ roughness: 0.7 }), panel: st({ roughness: 0.4, map: panelT() }), linen: st({ roughness: 0.9 }), cloth: st({ roughness: 0.96, map: clothT() }), floor: st({ roughness: S.plank ? 0.5 : 0.3, map: S.plank && wood ? wood : floorT() }), metal: st({ roughness: 0.26, metalness: 0.55 }), wood: wood ? st({ roughness: 0.24, map: wood }) : null, net: st({ roughness: 0.6, map: netT(), alphaTest: 0.4, side: T.DoubleSide }, 'n'), glow: new T.MeshBasicMaterial({ vertexColors: true }) }; })());
  // ---------- 形を作る道具：材質ごとに1つの形へためる ----------
  const mesher = () => { const G = {}, cc = new T.Color(), CM = {}; let tf = null;
    const col = (c) => CM[c] || (cc.set(c), CM[c] = [cc.r, cc.g, cc.b]), S = { cloth: 0.32, floor: 1.1, panel: 0.6, net: 0.17, wood: 1.1 };
    const g = (m) => G[m] || (G[m] = { P: [], N: [], U: [], C: [], I: [], s: 1 / (S[m] || 1) });
    const v = (q, x, y, z, a, b, c, k, C) => { if (tf) { const dx = x - tf.x, dy = y - tf.y; x = tf.x + dx * tf.c - dy * tf.s; y = tf.y + dx * tf.s + dy * tf.c; const a2 = a * tf.c - b * tf.s; b = a * tf.s + b * tf.c; a = a2; }
      const ax = Math.abs(a), ay = Math.abs(b), az = Math.abs(c); let u, w; if (ay >= ax && ay >= az) { u = x; w = z; } else if (ax >= az) { u = z; w = y; } else { u = x; w = y; } q.P.push(x, y, z); q.N.push(a, b, c); q.U.push(u * q.s, w * q.s); q.C.push(C[0] * k, C[1] * k, C[2] * k); return q.P.length / 3 - 1; };
    const tri = (q, a, b, c) => { const P = q.P, N = q.N, i = a * 3, j = b * 3, k = c * 3, ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], wx = P[k] - P[i], wy = P[k + 1] - P[i + 1], wz = P[k + 2] - P[i + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, d = nx * (N[i] + N[j] + N[k]) + ny * (N[i + 1] + N[j + 1] + N[k + 1]) + nz * (N[i + 2] + N[j + 2] + N[k + 2]); if (nx * nx + ny * ny + nz * nz < 1e-14) return; if (d >= 0) q.I.push(a, b, c); else q.I.push(a, c, b); };
    const quad = (m, c, p, n, k) => { const q = g(m), C = col(c), id = p.map((o, i) => v(q, o[0], o[1], o[2], n[0], n[1], n[2], Array.isArray(k) ? k[i] : k == null ? 1 : k, C)); tri(q, id[0], id[1], id[2]); tri(q, id[0], id[2], id[3]); };
    // 角を丸めた箱。y は底
    const rb = (m, c, w, h, d, x, y, z, r, o) => { const q = g(m), C = col(c), H = [w / 2, h / 2, d / 2]; r = Math.min(r == null ? 0.008 : r, H[0], H[1], H[2]); y += h / 2; const L = H.map((a) => (r >= a - 1e-6 ? [-a, a] : [-a, -a + r, a - r, a])), k0 = o && o.k0 != null ? o.k0 : 1, bulge = o && o.bulge;
      for (let ax = 0; ax < 3; ax++) { if (o && o.skip && o.skip.includes(ax * 2) && o.skip.includes(ax * 2 + 1)) continue; const u = (ax + 1) % 3, w2 = (ax + 2) % 3; for (const s of [-1, 1]) { if (o && o.skip && o.skip.includes(ax * 2 + (s > 0 ? 1 : 0))) continue; const id = [];
          for (const a of L[u]) for (const b of L[w2]) { const p = [0, 0, 0]; p[ax] = s * H[ax]; p[u] = a; p[w2] = b; const e = p.map((t, i) => Math.max(-H[i] + r, Math.min(H[i] - r, t))), n = p.map((t, i) => t - e[i]), l = Math.hypot(...n) || 1; const X = e.map((t, i) => t + n[i] / l * r); id.push(v(q, x + X[0], y + X[1], z + X[2], n[0] / l, n[1] / l, n[2] / l, k0 + (1 - k0) * (X[1] / H[1] * 0.5 + 0.5), C)); }
          const nb = L[w2].length; for (let i = 0; i < L[u].length - 1; i++) for (let j = 0; j < nb - 1; j++) { const a = id[i * nb + j], b = id[(i + 1) * nb + j], e = id[(i + 1) * nb + j + 1], f = id[i * nb + j + 1]; tri(q, a, b, e); tri(q, a, e, f); } } } };
    // 断面(x,y)を z の向きに押し出す（座ぶとん・背もたれ）。端は丸くすぼめる。crown＝まん中のふくらみ
    const cush = (m, c, pf, z0, z1, o) => { const q = g(m), C = col(c), n = pf.length, r = (o && o.r) || 0.03, cx = pf.reduce((a, p) => a + p[0], 0) / n, cy = pf.reduce((a, p) => a + p[1], 0) / n, ar = pf.reduce((a, p, i) => { const e = pf[(i + 1) % n]; return a + p[0] * e[1] - e[0] * p[1]; }, 0), sg = ar > 0 ? 1 : -1;
      const nm = pf.map((p, i) => { const a = pf[(i + n - 1) % n], b = pf[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l * sg, -dx / l * sg]; }), zs = [[z0, r, -0.95], [z0 + r * 0.3, r * 0.3, -0.7], [z0 + r, 0, -0.15], [(z0 + z1) / 2, 0, 0], [z1 - r, 0, 0.15], [z1 - r * 0.3, r * 0.3, 0.7], [z1, r, 0.95]], id = [], kf = (o && o.k) || (() => 1);
      for (const [z, inn, nz] of zs) { const row = []; for (let i = 0; i < n; i++) { const l = Math.sqrt(1 - nz * nz), x = pf[i][0] - nm[i][0] * inn, y = pf[i][1] - nm[i][1] * inn; row.push(v(q, x, y, z, nm[i][0] * l, nm[i][1] * l, nz, kf(x, y, z) * (inn > r * 0.9 ? 0.8 : 1), C)); } id.push(row); }
      for (let a = 0; a < zs.length - 1; a++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(q, id[a][i], id[a + 1][i], id[a + 1][j]); tri(q, id[a][i], id[a + 1][j], id[a][j]); }
      for (const e of [0, zs.length - 1]) { const nz = e ? 1 : -1, z = zs[e][0], c0 = v(q, cx, cy, z, 0, 0, nz, 0.85, C), ring = pf.map((p, i) => v(q, p[0] - nm[i][0] * r, p[1] - nm[i][1] * r, z, 0, 0, nz, 0.85, C)); for (let i = 0; i < n; i++) tri(q, c0, ring[i], ring[(i + 1) % n]); } };
    // 管（手すり・つり革の輪・扇風機のかご）
    const tube = (m, c, pts, r, sg, closed, k) => { const q = g(m), C = col(c), n = pts.length, rows = []; sg = sg || 6; let pu = null;
      for (let i = 0; i < n; i++) { const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1; t[0] /= l; t[1] /= l; t[2] /= l; let u = pu || (Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = [u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d]; const lu = Math.hypot(...u) || 1; u = u.map((e) => e / lu); pu = u; const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], row = []; for (let j = 0; j < sg; j++) { const an = j / sg * 6.2832, cs = Math.cos(an), sn = Math.sin(an), N = [u[0] * cs + w[0] * sn, u[1] * cs + w[1] * sn, u[2] * cs + w[2] * sn]; row.push(v(q, pts[i][0] + N[0] * r, pts[i][1] + N[1] * r, pts[i][2] + N[2] * r, N[0], N[1], N[2], k || 1, C)); } rows.push(row); }
      for (let i = 0; i < (closed ? n : n - 1); i++) { const A = rows[i], B = rows[(i + 1) % n]; for (let j = 0; j < sg; j++) { const e = (j + 1) % sg; tri(q, A[j], B[j], B[e]); tri(q, A[j], B[e], A[e]); } } };
    // 上から見て丸い物（扇風機の座・丸い電灯）。pf＝[半径, 高さ]
    const lathe = (m, c, pf, x, y, z, sg, k) => { const q = g(m), C = col(c), rows = pf.map((p, i) => { const a = pf[Math.max(0, i - 1)], b = pf[Math.min(pf.length - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1, nr = Math.abs(dy) / l * (p[0] > 0.001 ? 1 : 0), ny = -Math.abs(dr) / l; return Array.from({ length: sg }, (_, j) => { const an = j / sg * 6.2832, cs = Math.cos(an), sn = Math.sin(an); return v(q, x + cs * p[0], y + p[1], z + sn * p[0], cs * nr, ny || -0.001, sn * nr, k || 1, C); }); }); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < sg; j++) { const e = (j + 1) % sg; tri(q, rows[i][j], rows[i + 1][j], rows[i + 1][e]); tri(q, rows[i][j], rows[i + 1][e], rows[i][e]); } };
    const rot = (x, y, a) => { tf = a == null ? null : { x, y, c: Math.cos(a), s: Math.sin(a) }; };
    const flush = (root, MT) => { for (const k of Object.keys(G)) { const q = G[k]; if (!q.I.length || !MT[k]) continue; const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(q.P), 3)); b.setAttribute('normal', new T.BufferAttribute(new Float32Array(q.N), 3)); b.setAttribute('uv', new T.BufferAttribute(new Float32Array(q.U), 2)); b.setAttribute('color', new T.BufferAttribute(new Float32Array(q.C), 3)); b.setIndex(new T.BufferAttribute(new Uint32Array(q.I), 1)); b.computeBoundingSphere(); const ms = new T.Mesh(b, MT[k]); ms.name = 'cabin-' + k; ms.userData.keep = true; ms.castShadow = ms.receiveShadow = false; root.add(ms); } };
    return { quad, rb, cush, tube, lathe, rot, flush }; };
  const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const rrect = (cx, cy, z, w, h, r, n) => { const o = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; o.push([cx + sx * (w / 2 - r) + Math.cos(a) * r, cy + sy * (h / 2 - r) + Math.sin(a) * r, z]); } return o; };

  // ---------- 車内を組み立てる ----------
  const build = (tr, night, o) => {
    const { look, style, plan, adTex, routeTex, isLtd, retro, paneM } = o, { DOORS, DW, one, ranges, isEnd, boxes, wins } = plan, S = SPEC(look, tr, style), WH = style === 'box' ? 0.62 : 0.55, WW = WH * 2;
    const g = new T.Group(), doorsG = new T.Group(), seats = [], B = mesher(), D = mesher(), bunk = look.kind === 'k24', bs = bunk ? o.side || 1 : 0, AZ = bunk ? -0.9 * bs : 0, near = (x, m) => DOORS.some((d) => Math.abs(x - d) < m), h0 = hashName(`${tr.id || tr.name || ''}|cab`) >>> 3;
    // 窓と戸の窓（光の通り道）
    const op = wins.map((x) => [x - WH + 0.03, x + WH - 0.03, WY0, WY1 - 0.01]); for (const d of DOORS) if (one) op.push([d - DW * 0.52, d + DW * 0.52, 1.05, 1.78]); else for (const s of [-1, 1]) op.push([d + s * DW / 2 - DW / 2 + 0.1, d + s * DW / 2 + DW / 2 - 0.1, 1.05, 1.78]); op.sort((a, b) => a[0] - b[0]);
    const MT = mats(`${look.kind}|${style}|${S.wall}|${S.seat}|${DOORS.length}|${wins.length}`, op, S), wm = S.varnish ? 'wood' : 'panel', dk = '#2c2b28';
    // しばったカーテン。x の向きに広がり、z の向き(−sz)を向く
    const curt = (q, z0, sz, w, ya, yb, tied, c) => { const nP = Math.max(16, Math.round(w / 0.006)), H = yb - ya, pts = arc(nP, (t) => [q + (t - 0.5) * w, Math.sin(t * w / 0.23 * 6.2832 * 5) * 0.011 + Math.sin(t * w / 0.23 * 6.2832 * 2.3 + q) * 0.004]), lv = tied ? [[0, 1], [0.17, 0.86], [0.31, 0.6], [0.365, 0.58], [0.52, 0.76], [0.75, 0.94], [1, 1]] : [[0, 1], [1, 1]], at = (k, j) => [q + (pts[k][0] - q) * lv[j][1], ya + H * lv[j][0], z0 - sz * pts[k][1]], slope = (k) => { const A = pts[Math.max(0, k - 1)], C = pts[Math.min(nP, k + 1)]; return (C[1] - A[1]) / (C[0] - A[0]); };
      for (let k = 0; k < nP; k++) for (let j = 0; j < lv.length - 1; j++) { const d = (slope(k) + slope(k + 1)) / 2, l = Math.hypot(d, 1), sh = (i) => 0.88 + 9 * pts[i][1]; for (const f of bunk ? [1, -1] : [1]) B.quad('cloth', c || S.curtain, [at(k, j), at(k + 1, j), at(k + 1, j + 1), at(k, j + 1)], [-d * 0.8 / l * f, 0, -sz / l * f], [sh(k), sh(k + 1), sh(k + 1), sh(k)]); }
      if (tied) B.rb('cloth', c || S.curtain, w * 0.65, 0.028, 0.045, q, ya + H * 0.33, z0, 0.012); };
    // 床：座席の下と壁ぎわを暗く。まん中は人が歩いてすれた色
    { const sitZ = style === 'long' ? 0.86 : 0.42, nx = 80, zs = [-1.4, -1.25, -1.05, -0.85, -0.62, -0.44, -0.3, 0, 0.3, 0.44, 0.62, 0.85, 1.05, 1.25, 1.4]; const kf = (x, z) => { if (bunk) return near(x, DW + 0.12) ? 0.95 : z * bs > -0.4 ? 0.72 : Math.abs(z) > 1.3 ? 0.7 : 1; const a = Math.abs(z), dr = near(x, DW + 0.12); return dr ? (a > 1.3 ? 0.72 : 0.95) : a > sitZ + 0.1 ? 0.5 : a > sitZ - 0.05 ? 0.72 : a < 0.31 ? 1.05 : 0.95; };
      for (let i = 0; i < nx; i++) { const x0 = -9.9 + 19.8 * i / nx, x1 = -9.9 + 19.8 * (i + 1) / nx; for (let j = 0; j < zs.length - 1; j++) B.quad('floor', S.floor, [[x0, Y0, zs[j]], [x1, Y0, zs[j]], [x1, Y0, zs[j + 1]], [x0, Y0, zs[j + 1]]], [0, 1, 0], [kf(x0, zs[j]), kf(x1, zs[j]), kf(x1, zs[j + 1]), kf(x0, zs[j + 1])]); }
      for (const x of [-6.9, 0.4, 6.9]) { if (S.plank || bunk) continue; for (const [w, d, dx, dz] of [[0.9, 0.012, 0, 0.29], [0.9, 0.012, 0, -0.29], [0.012, 0.58, 0.45, 0], [0.012, 0.58, -0.45, 0]]) B.rb('metal', '#8d8f8b', w, 0.004, d, x + dx, Y0, dz, 0.002, { skip: [2] }); } } // 床下を見るふた
    // 天井：丸い断面。継ぎ目の押さえ
    { const pr = []; for (let i = 0; i < CEIL.length; i++) pr.push([-CEIL[i][0], CEIL[i][1]]); for (let i = CEIL.length - 2; i >= 0; i--) pr.push([CEIL[i][0], CEIL[i][1]]); const nn = pr.map((p, i) => { const a = pr[Math.max(0, i - 1)], b = pr[Math.min(pr.length - 1, i + 1)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy); return [dy / l, -dz / l]; }); // [nz, ny]
      const strip = (m, c, x0, x1, off, k) => { for (let i = 0; i < pr.length - 1; i++) { const p = pr[i], q = pr[i + 1], a = nn[i], b = nn[i + 1]; for (const [pp, qq, na, nb] of [[p, q, a, b]]) { const P = [[x0, pp[1] + na[1] * off, pp[0] + na[0] * off], [x1, pp[1] + na[1] * off, pp[0] + na[0] * off], [x1, qq[1] + nb[1] * off, qq[0] + nb[0] * off], [x0, qq[1] + nb[1] * off, qq[0] + nb[0] * off]]; B.quad(m, c, P, [0, (na[1] + nb[1]) / 2, (na[0] + nb[0]) / 2], k); } } };
      for (let x = -9.9; x < 9.85; x += 1.65) strip('ceil', S.ceil, x, x + 1.65, 0, 1); for (let x = -8.25; x < 8.4; x += 1.65) strip('paint', S.ceil, x - 0.014, x + 0.014, 0.006, 0.8); }
    // 側の壁
    for (const sz of [-1, 1]) { const z = sz * ZW, zi = z - sz * 0.02, n = [0, 0, -sz], wall = (x0, x1, y0, y1, c, m) => { if (x1 - x0 > 0.004) B.quad(m || wm, c, [[x0, y0, zi], [x1, y0, zi], [x1, y1, zi], [x0, y1, zi]], n, [y0 < 0.3 ? 0.6 : 1, y0 < 0.3 ? 0.6 : 1, 1, 1]); };
      for (const [a, b] of ranges) { const lowM = S.wood ? 'wood' : wm;
        wall(a, b, Y0, 0.42, S.low, lowM); wall(a, b, 0.42, WY0, S.low, lowM); wall(a, b, WY1, 2.05, S.wall); let x = a; const ws = wins.filter((q) => q > a && q < b).sort((p, q) => p - q);
        for (const wx of ws) { wall(x, wx - WH, WY0, WY1, S.wall); x = wx + WH; } wall(x, b, WY0, WY1, S.wall);
        B.rb(S.varnish ? 'wood' : 'metal', S.varnish ? '#7a4a2a' : '#b9bcb8', b - a, 0.022, 0.03, (a + b) / 2, WY0 - 0.055, zi - sz * 0.012, 0.006); // 腰の帯
        if (!retro) { B.rb('metal', '#8f9290', b - a - 0.02, 0.17, 0.09, (a + b) / 2, Y0, zi - sz * 0.045, 0.02, { k0: 0.5 }); for (let q = a + 0.25; q < b - 0.15; q += 0.09) B.quad('paint', '#1d1c1a', [[q, 0.2, zi - sz * 0.0915], [q + 0.045, 0.2, zi - sz * 0.0915], [q + 0.045, 0.27, zi - sz * 0.0915], [q, 0.27, zi - sz * 0.0915]], n, 0.7); } // 暖房のおおい
        for (const wx of ws) { // 窓わく：外がわの深い枠、窓台、上の窓の桟、つまみ、巻き上げの日よけ
          const fm = S.varnish ? 'wood' : 'metal', fc = S.sash, dz = z + sz * 0.012;
          for (const s of [-1, 1]) B.rb(fm, fc, 0.03, WY1 - WY0 + 0.05, 0.1, wx + s * (WH - 0.012), WY0 - 0.025, dz, 0.007, { skip: [2, 3] });
          B.rb(fm, fc, WW + 0.03, 0.03, 0.115, wx, WY0 - 0.03, dz - sz * 0.008, 0.009); B.rb(fm, fc, WW + 0.03, 0.028, 0.1, wx, WY1 - 0.008, dz, 0.007);
          if (style !== 'recl' && look.kind !== 'k24' && !S.noad) { for (const s of [-1, 1]) { B.rb(fm, fc, 0.016, WY1 - WY0, 0.02, wx + s * (WH - 0.036), WY0, z + sz * 0.004, 0.004, { skip: [2, 3] }); B.rb('metal', '#9da1a0', 0.05, 0.02, 0.02, wx + s * (WH - 0.09), 1.607, z - sz * 0.018, 0.007); } // つまみ
            B.rb(fm, fc, WW - 0.05, 0.018, 0.022, wx, 1.605, z, 0.005); B.rb(fm, fc, WW - 0.05, 0.02, 0.022, wx, WY0, z + sz * 0.006, 0.005);
            B.rb('paint', S.varnish ? '#cdbb92' : '#ded7c0', WW - 0.03, 0.055, 0.05, wx, WY1 + 0.03, zi - sz * 0.024, 0.022); B.rb('metal', '#c4c7c5', WW - 0.05, 0.014, 0.02, wx, WY1 + 0.012, zi - sz * 0.02, 0.005); B.rb('paint', '#e9e4d3', 0.05, 0.022, 0.014, wx, WY1 - 0.008, zi - sz * 0.03, 0.005); }
          const pn = new T.Mesh(new T.BoxGeometry(WW, WY1 - WY0, 0.01), paneM()); pn.position.set(wx, (WY0 + WY1) / 2, z + sz * 0.012); g.add(pn); }
        // 柱の帽子かけ、押さえの金具
        const pil = [a + 0.05].concat(ws.slice(1).map((q, i) => (ws[i] + q) / 2)); for (const q of pil) { if (q !== pil[0]) { B.tube('metal', '#c9cccb', [[q, 1.785, zi], [q, 1.78, zi - sz * 0.04], [q, 1.795, zi - sz * 0.055], [q, 1.82, zi - sz * 0.058]], 0.006, 5); B.lathe('metal', '#c9cccb', [[0.001, 0], [0.012, 0.004], [0.012, 0.012]], q, 1.77, zi - sz * 0.02, 8); }
          if (S.curtain && q !== pil[0]) { curt(q, zi - sz * 0.045, sz, 0.23, WY0 + 0.01, 1.725, true); } } // しばったカーテン
      }
      if (S.curtain) B.tube('metal', '#d0d2cf', [[-HL + 0.2, 1.735, zi - sz * 0.045], [HL - 0.2, 1.735, zi - sz * 0.045]], 0.009, 6);
      // 戸
      for (const dx of DOORS) { wall(dx - DW, dx + DW, 1.98, 2.05, S.wall); B.rb('metal', '#8c8f8d', DW * 2 + 0.06, 0.11, 0.09, dx, 1.965, zi - sz * 0.03, 0.02); // かもい（戸を動かす機械のふた）
        for (const s of [-1, 1]) B.rb(S.varnish ? 'wood' : 'metal', S.varnish ? '#7a4a2a' : '#aeb2b0', 0.045, 1.83, 0.09, dx + s * (DW + 0.012), Y0, z + sz * 0.005, 0.01, { skip: [2, 3] });
        B.rb('metal', '#9a9d9b', DW * 2, 0.008, 0.16, dx, Y0, z - sz * 0.06, 0.003); for (let k = 0; k < 3; k++) B.quad('paint', '#3a3936', [[dx - DW, Y0 + 0.0092, z - sz * (0.03 + k * 0.035)], [dx + DW, Y0 + 0.0092, z - sz * (0.03 + k * 0.035)], [dx + DW, Y0 + 0.0092, z - sz * (0.042 + k * 0.035)], [dx - DW, Y0 + 0.0092, z - sz * (0.042 + k * 0.035)]], [0, 1, 0]);
        if (routeTex) sign(g, routeTex, 1.16, 0.22, dx, 1.86 + 0.0, z - sz * 0.075, sz > 0 ? Math.PI : 0);
        const leaf = (cx, w) => { const y0 = Y0 + 0.01, y1 = 1.98, a = 1.05, b = 1.78, ww = one ? w * 0.52 : w - 0.2, m = S.varnish ? 'wood' : one ? 'panel' : 'metal', c = S.varnish ? S.door : one ? S.door : look.kind === 'k103' ? S.door : '#b2b6b4', M2 = look.kind === 'k103' ? 'panel' : m, zc = z - sz * 0.03;
          D.rb(M2, c, w, a - y0, 0.03, cx, y0, zc, 0.004, { k0: 0.7 }); D.rb(M2, c, w, y1 - b, 0.03, cx, b, zc, 0.004); for (const s of [-1, 1]) D.rb(M2, c, (w - ww) / 2, b - a, 0.03, cx + s * (w + ww) / 4, a, zc, 0.004);
          D.tube('paint', '#1f1f1e', rrect(cx, (a + b) / 2, zc - sz * 0.014, ww, b - a, 0.07, 4), 0.014, 5, true); for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) D.rb(M2, c, 0.032, 0.032, 0.026, cx + sx * (ww / 2 - 0.012), (sy > 0 ? b - 0.028 : a - 0.004), zc, 0.003); // ゴムぶちの丸い窓
          D.rb('metal', '#d5d8d6', 0.018, 0.2, 0.016, cx - Math.sign(cx - dx || 1) * (w / 2 - 0.05), 1.0 - 0.1, zc - sz * 0.02, 0.006); if (!one) D.rb('paint', '#1b1b1a', 0.012, y1 - y0, 0.036, cx - Math.sign(cx - dx) * (w / 2 - 0.004), y0, zc, 0.004); };
        if (one) leaf(dx, DW * 2); else for (const s of [-1, 1]) leaf(dx + s * DW / 2, DW); }
      if (bunk) continue;
      // 網棚
      const y = 1.9, zf = sz * 0.99, zb = zi - sz * 0.02, dkEnd = o.hasDeck ? Math.min(...DOORS.map(Math.abs)) - DW - 0.12 : HL - 0.1, seg = o.hasDeck ? [[-dkEnd, dkEnd]] : [[-dkEnd, dkEnd]];
      for (const [a, b] of seg) { const br = []; for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / Math.round((b - a) / 0.96)) br.push(x); const rm = 'metal', rc = S.varnish ? '#6e5a38' : '#ced1cf';
        B.tube(rm, rc, [[a, y + 0.012, zf], [b, y + 0.012, zf]], 0.013, 8); B.tube(rm, rc, [[a, y + 0.02, zb], [b, y + 0.02, zb]], 0.009, 6);
        if (S.net) { const nz = 5, sag = (t) => -0.035 * Math.sin(t * Math.PI); for (let i = 0; i < br.length - 1; i++) for (let k = 0; k < nz; k++) { const t0 = k / nz, t1 = (k + 1) / nz, Z = (t) => zf + (zb - zf) * t; B.quad('net', S.varnish ? '#4a3a22' : '#a7aaa2', [[br[i], y + 0.012 + sag(t0), Z(t0)], [br[i + 1], y + 0.012 + sag(t0), Z(t0)], [br[i + 1], y + 0.012 + sag(t1), Z(t1)], [br[i], y + 0.012 + sag(t1), Z(t1)]], [0, -1, 0]); } }
        else { for (let k = 1; k < 6; k++) B.tube(rm, rc, [[a, y + 0.008, zf + (zb - zf) * k / 6], [b, y + 0.008, zf + (zb - zf) * k / 6]], 0.007, 5); B.rb('paint', S.ceil, b - a, 0.05, 0.03, (a + b) / 2, y - 0.03, zf, 0.012); }
        for (const x of br) { B.tube(rm, rc, [[x, y + 0.012, zf], [x, y - 0.012, zf + sz * 0.1], [x, y - 0.045, zf + sz * 0.24], [x, y - 0.11, zb + sz * 0.012]], 0.0095, 6); B.rb(rm, rc, 0.034, 0.14, 0.014, x, y - 0.12, zb + sz * 0.012, 0.005); } } }
    // 車端の壁と、となりの車へのとびら
    const capPoly = (x, z0, z1, y0, nx, c, m) => { const n = 8; for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n; B.quad(m || wm, c, [[x, y0, a], [x, y0, b], [x, ceilY(b), b], [x, ceilY(a), a]], [nx, 0, 0], [y0 < 0.3 ? 0.65 : 1, y0 < 0.3 ? 0.65 : 1, 1, 1]); } };
    for (const s of [-1, 1]) { const x = s * HL, nx = -s; capPoly(x, -1.4, -0.42, Y0, nx, S.wall); capPoly(x, 0.42, 1.4, Y0, nx, S.wall); capPoly(x, -0.42, 0.42, 2.0, nx, S.wall);
      const xd = x + nx * 0.012, fm = S.varnish ? 'wood' : 'metal', fc = S.varnish ? '#7a4a2a' : '#aeb2b0', dm = S.varnish ? 'wood' : 'panel'; for (const zz of [-0.43, 0.43]) B.rb(fm, fc, 0.05, 1.87, 0.045, xd, Y0, zz, 0.01); B.rb(fm, fc, 0.05, 0.045, 0.9, xd, 2.0, 0, 0.01);
      B.rb(dm, S.door, 0.03, 0.88, 0.82, x, Y0, 0, 0.004, { k0: 0.7 }); B.rb(dm, S.door, 0.03, 0.22, 0.82, x, 1.78, 0, 0.004); for (const zz of [-0.325, 0.325]) B.rb(dm, S.door, 0.03, 0.75, 0.17, x, 1.03, zz, 0.004); B.quad('metal', '#39424a', [[x + nx * 0.002, 1.03, -0.24], [x + nx * 0.002, 1.03, 0.24], [x + nx * 0.002, 1.78, 0.24], [x + nx * 0.002, 1.78, -0.24]], [nx, 0, 0]);
      B.tube('paint', '#1f1f1e', rrect(0, 1.405, 0, 0.48, 0.75, 0.06, 4).map((p) => [x + nx * 0.016, p[1], p[0]]), 0.012, 5, true); B.rb('metal', '#d5d8d6', 0.03, 0.16, 0.022, x + nx * 0.03, 0.98, 0.35, 0.008);
      if (style !== 'recl' && !(one && !look.lower)) sign(g, signTex(['シルバーシート'], { bg: '#9aa3ad', fg: '#fff', w: 256, h: 64 }), 0.5, 0.125, x + nx * 0.02, 1.8, 0.93, nx * Math.PI / 2);
      sign(g, signTex([`${(look.num || '').replace(/-.*/, '')} ${(h0 % 280) + 11}`], { bg: '#e8e4d4', fg: '#23262a', w: 320, h: 64 }), 0.34, 0.068, x + nx * 0.02, 2.13, 0, nx * Math.PI / 2); // 車の番号の札
      { const pw = 0.5, ph = 0.36; const p = adTex((h0 + (s > 0 ? 2 : 0)) % 6); sign(g, p, pw, ph, x + nx * 0.02, 1.5, -0.9, nx * Math.PI / 2); for (const [a, b, c, d] of [[0, ph / 2 + 0.01, pw + 0.04, 0.02], [0, -ph / 2 - 0.01, pw + 0.04, 0.02], [pw / 2 + 0.01, 0, 0.02, ph], [-pw / 2 - 0.01, 0, 0.02, ph]]) B.rb(fm, fc, 0.016, d, c, x + nx * 0.02, 1.5 + b - d / 2, -0.9 + a, 0.005); } // 額に入った広告
      if (s > 0) { B.lathe('paint', '#b3261e', [[0.001, 0], [0.055, 0.004], [0.06, 0.03], [0.06, 0.34], [0.045, 0.39], [0.018, 0.41], [0.018, 0.45], [0.001, 0.452]], x + nx * 0.1, 0.3, 1.14, 14); B.tube('paint', '#1e1d1c', [[x + nx * 0.1, 0.74, 1.14], [x + nx * 0.16, 0.76, 1.12], [x + nx * 0.18, 0.62, 1.1], [x + nx * 0.175, 0.45, 1.1]], 0.01, 6); } } // 消火器
    // デッキの仕切り
    if (o.hasDeck) for (const d of DOORS) { const sd = Math.sign(d), px = d - sd * (DW + 0.07), fm = S.varnish ? 'wood' : 'metal', fc = S.varnish ? '#7a4a2a' : '#b4b8b6';
      for (const nx of [-1, 1]) { const x = px + nx * 0.025; if (AZ - 0.46 > -1.38) capPoly(x, -1.4, AZ - 0.46, Y0, nx, S.wall); if (AZ + 0.46 < 1.38) capPoly(x, AZ + 0.46, 1.4, Y0, nx, S.wall); capPoly(x, AZ - 0.46, AZ + 0.46, 2.0, nx, S.wall); if (!retro && !bunk) for (const s of [-1, 1]) B.rb('metal', '#8f9290', 0.012, 0.12, 0.88, x + nx * 0.004, Y0, s * 0.93, 0.004); }
      for (const zz of [-0.475, 0.475]) B.rb(fm, fc, 0.075, 1.87, 0.035, px, Y0, AZ + zz, 0.01); B.rb(fm, fc, 0.075, 0.04, 0.985, px, 2.0, AZ, 0.01);
      B.rb(S.varnish ? 'wood' : 'panel', S.door, 0.028, 1.84, 0.12, px, Y0, AZ + 0.4 * (bs || 1), 0.006); B.rb('metal', '#d8dbd9', 0.05, 0.3, 0.02, px, 0.95, AZ + 0.36 * (bs || 1), 0.008); // 開いた引き戸のはし
      if (retro || bunk) continue; const face = -sd * Math.PI / 2, xs = px - sd * 0.032, carNo = `${(hashName(tr.id || tr.name || '') % 6) + 1}号車`;
      sign(g, signTex([carNo, { text: sd > 0 ? '自由席' : '指定席', size: 30 }], { bg: sd > 0 ? '#1e3a8a' : '#166534', fg: '#fff', w: 256, h: 128 }), 0.36, 0.18, xs, 1.72, -0.78, face); if (sd < 0 && style === 'recl') sign(g, signTex(['禁煙席'], { bg: '#b91c1c', fg: '#fff', w: 220, h: 72 }), 0.28, 0.092, xs, 1.55, -0.78, face);
      { const p = adTex((h0 + (sd > 0 ? 3 : 1)) % 6); sign(g, p, 0.5, 0.36, xs, 1.5, 0.93, face); B.rb('metal', '#c3c6c4', 0.01, 0.4, 0.54, px - sd * 0.026, 1.3, 0.93, 0.004); }
      B.rb('metal', '#c3c6c4', 0.02, 0.32, 0.28, px - sd * 0.034, 0.62, -0.93, 0.01); B.rb('paint', dk, 0.01, 0.11, 0.2, px - sd * 0.044, 0.77, -0.93, 0.004); } // くずもの入れ
    // 座席
    const cl = S.seat, F = S.frame, under = (x, f, z0, z1, w) => { B.rb('paint', S.varnish ? '#3a241a' : '#4a4d4c', w || 0.4, 0.2, z1 - z0 - 0.06, x + f * 0.0, Y0 + 0.02, (z0 + z1) / 2, 0.01, { k0: 0.45 }); };
    const pad = (x, f) => [[-0.27, 0.36], [-0.27, 0.485], [-0.24, 0.505], [-0.08, 0.512], [0.1, 0.527], [0.2, 0.527], [0.245, 0.508], [0.262, 0.47], [0.258, 0.42], [0.235, 0.385], [0.19, 0.368]].map(([a, b]) => [x + f * a, b]); // 座ぶとんの横から見た形
    const longSeat = (a, b, sz) => { const L = b - a, n = Math.max(1, Math.round(L / 1.25)), w = L / n, U = [0.42, 0.527];
      for (let i = 0; i < n; i++) { const x0 = a + i * w + 0.004, x1 = x0 + w - 0.008; lgPad(x0, x1, sz); }
      B.rb('metal', '#8b8e8c', L - 0.06, 0.2, 0.03, (a + b) / 2, Y0 + 0.02, sz * 1.0, 0.008, { k0: 0.45 }); for (let q = a + 0.2; q < b - 0.2; q += 0.07) B.quad('paint', '#23211f', [[q, 0.24, sz * 0.984], [q + 0.035, 0.24, sz * 0.984], [q + 0.035, 0.31, sz * 0.984], [q, 0.31, sz * 0.984]], [0, 0, -sz], 0.6);
      for (const [ex, s, nr] of [[a, -1, DOORS.some((d) => Math.abs(d - a) < 1.2)], [b, 1, DOORS.some((d) => Math.abs(d - b) < 1.2)]]) { if (!nr) continue; if (style === 'long' || !one) { const px = ex + s * 0.03, zf = sz * 0.8, zb = sz * 1.33; // 戸のわきの、床から網棚までの棒と、ひじの高さの管
          B.tube('metal', S.pole, [[px, Y0, zf + sz * 0.05], [px, 0.4, zf], [px, 1.3, zf], [px, 1.78, zf + sz * 0.05], [px, 1.905, sz * 0.985]], 0.0155, 8); B.lathe('metal', S.pole, [[0.001, -0.002], [0.035, -0.001], [0.03, 0.012], [0.016, 0.014]].map(([q, y]) => [q, -y]), px, Y0 + 0.014, zf + sz * 0.05, 10); B.tube('metal', S.pole, [[px, 0.8, zf], [px, 0.8, zb]], 0.012, 7); B.tube('metal', S.pole, [[px, 0.45, zf], [px, 0.45, zb]], 0.012, 7); } }
      for (let x = a + 0.28; x < b - 0.2; x += 0.47) seats.push({ x, z: sz * 1.02, face: sz > 0 ? Math.PI : 0, look: sz > 0 ? Math.PI : 0 }); };
    // 長い座席の1区切り：断面は z-y。x の向きに押し出す
    const lgPad = (x0, x1, sz) => { const put = (pf, k) => { const C = mesherX(pf, x0, x1, sz, k); C(); }; put([[0.85, 0.37], [0.822, 0.41], [0.82, 0.465], [0.838, 0.505], [0.885, 0.527], [1.0, 0.525], [1.2, 0.508], [1.28, 0.5], [1.28, 0.37]]); put([[1.2, 0.5], [1.208, 0.62], [1.215, 0.76], [1.232, 0.9], [1.262, 0.985], [1.3, 1.01], [1.345, 1.0], [1.345, 0.5]]); };
    const mesherX = (pf, x0, x1, sz) => () => { const n = pf.length, r = 0.022, cz = pf.reduce((a, p) => a + p[0], 0) / n, cy = pf.reduce((a, p) => a + p[1], 0) / n; const nm = pf.map((p, i) => { const a = pf[(i + n - 1) % n], b = pf[(i + 1) % n]; let u = b[1] - a[1], w = -(b[0] - a[0]); const l = Math.hypot(u, w) || 1; u /= l; w /= l; if (u * (p[0] - cz) + w * (p[1] - cy) < 0) { u = -u; w = -w; } return [u, w]; });
      const st = [[x0, r, -0.9], [x0 + r * 0.35, r * 0.3, -0.6], [x0 + r, 0, -0.1], [x1 - r, 0, 0.1], [x1 - r * 0.35, r * 0.3, 0.6], [x1, r, 0.9]]; for (let a = 0; a < st.length - 1; a++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, pt = (s, q) => [s[0], pf[q][1] - nm[q][1] * s[1], sz * (pf[q][0] - nm[q][0] * s[1])], A = st[a], C = st[a + 1], nx = (A[2] + C[2]) / 2, l = Math.sqrt(1 - nx * nx), N1 = [(nm[i][0] + nm[j][0]) / 2, (nm[i][1] + nm[j][1]) / 2]; B.quad('cloth', cl, [pt(A, i), pt(C, i), pt(C, j), pt(A, j)], [nx, N1[1] * l, sz * N1[0] * l], a === 0 || a === st.length - 2 ? 0.78 : pf[i][1] < 0.45 ? 0.75 : 1); }
      for (const [s, k] of [[st[0], -1], [st[st.length - 1], 1]]) for (let i = 1; i < n - 1; i++) B.quad('cloth', cl, [[s[0], pf[0][1], sz * pf[0][0]], [s[0], pf[i][1], sz * pf[i][0]], [s[0], pf[i + 1][1], sz * pf[i + 1][0]], [s[0], pf[i + 1][1], sz * pf[i + 1][0]]], [k, 0, 0], 0.8); };
    const bench = (x, f, sz) => { const zA = sz * 0.405, zB = sz * 1.335, z0 = Math.min(zA, zB), z1 = Math.max(zA, zB), zc = (z0 + z1) / 2, W = z1 - z0; under(x, f, z0, z1, 0.4);
      if (style !== 'recl') { // 向かい合わせの2人がけ
        const top = S.varnish ? 1.2 : S.hi ? 1.3 : 1.15; B.cush('cloth', cl, pad(x, f), z0 + 0.025, z1 - 0.005, { r: 0.026, k: (a, b) => (b < 0.45 ? 0.72 : 1) });
        B.rb(S.varnish ? 'wood' : 'paint', S.varnish ? S.frame : F, 0.5, 0.045, W - 0.02, x - f * 0.0, 0.325, zc, 0.012); // 座の台わく
        B.rot(x - f * 0.27, 0.5, f * 0.075); // 背もたれは少し後ろへ
        B.cush('cloth', cl, [[-0.28, 0.5], [-0.226, 0.5], [-0.212, 0.6], [-0.206, 0.72], [-0.214, 0.9], [-0.226, 1.04], [-0.245, top - 0.05], [-0.28, top - 0.04]].map(([a, b]) => [x + f * a, b]), z0 + 0.045, z1 - 0.012, { r: 0.02, k: (a, b) => 0.72 + 0.28 * Math.min(1, (b - 0.5) / 0.16) });
        B.rb(S.varnish || S.wood ? 'wood' : 'panel', S.varnish || S.wood ? S.frame : F, 0.02, top - 0.42, W - 0.01, x - f * 0.288, 0.42, zc, 0.006); // 背の板
        B.rb(S.varnish ? 'wood' : 'paint', S.varnish ? S.frame : F, S.varnish ? 0.085 : 0.075, S.varnish ? 0.05 : 0.032, W + (S.varnish ? 0.0 : 0), x - f * 0.262, top - 0.045, zc, 0.014); B.rb(S.varnish ? 'wood' : 'paint', S.varnish ? S.frame : F, 0.078, top - 0.4, 0.028, x - f * 0.26, 0.4, zA + sz * 0.012, 0.01); // 上と通路がわのふち
        if (S.varnish) B.cush('wood', S.frame, [[-0.3, 0.86], [-0.17, 0.88], [-0.13, 0.95], [-0.125, 1.08], [-0.15, 1.15], [-0.22, 1.18], [-0.3, 1.18]].map(([a, b]) => [x + f * a, b]), Math.min(zA, zA + sz * 0.028), Math.max(zA, zA + sz * 0.028), { r: 0.006 }); // 通路がわの頭あて
        if (S.cover) for (const cz of [0.63, 1.1]) B.rb('linen', '#f3f0e6', 0.1, 0.2, 0.36, x - f * 0.252, top - 0.17, sz * cz, 0.02);
        if (S.grip === 'arc') B.tube('metal', '#d6d8d5', arc(8, (t) => [x - f * 0.262, top - 0.02 + Math.sin(t * Math.PI) * 0.085, zA + sz * (0.02 + t * 0.17)]), 0.0095, 6); // 通路の人がつかまる手すり
        B.rot();
        const am = S.varnish ? 'wood' : 'paint'; B.cush(am, S.arm, [[-0.22, 0.69], [-0.2, 0.722], [-0.05, 0.728], [0.12, 0.722], [0.165, 0.705], [0.172, 0.682], [0.15, 0.665], [-0.2, 0.672]].map(([a, b]) => [x + f * a, b]), zA - 0.026 + sz * 0.012, zA + 0.026 + sz * 0.012, { r: 0.01 }); B.tube(S.varnish ? 'wood' : 'metal', S.varnish ? S.arm : '#b5b9b7', [[x + f * 0.13, 0.67, zA + sz * 0.012], [x + f * 0.12, 0.5, zA + sz * 0.012], [x + f * 0.17, 0.33, zA + sz * 0.012], [x + f * 0.18, Y0, zA + sz * 0.02]], 0.014, 6); // ひじ掛けと脚
        if (Q()) B.rb(am, S.arm, 0.34, 0.03, 0.04, x - f * 0.04, 0.68, sz * 1.325, 0.012);
      } else { // 特急の2人がけ：1人ずつの背もたれ、白いカバー、背の小机
        for (const cz of [0.645, 1.105]) { const za = sz * cz - 0.218, zb = sz * cz + 0.218; B.cush('cloth', cl, pad(x, f), za, zb, { r: 0.03, k: (a, b) => (b < 0.45 ? 0.7 : 1) }); B.rot(x - f * 0.28, 0.48, f * 0.13);
          B.cush('cloth', cl, [[-0.35, 0.44], [-0.235, 0.46], [-0.212, 0.58], [-0.208, 0.72], [-0.226, 0.92], [-0.232, 1.12], [-0.222, 1.28], [-0.23, 1.42], [-0.262, 1.49], [-0.31, 1.49], [-0.345, 1.42], [-0.352, 1.1]].map(([a, b]) => [x + f * a, b]), za, zb, { r: 0.034, k: (a, b) => 0.7 + 0.3 * Math.min(1, (b - 0.46) / 0.2) });
          B.cush('linen', '#f6f4ec', [[-0.359, 1.2], [-0.218, 1.18], [-0.214, 1.28], [-0.222, 1.425], [-0.258, 1.499], [-0.314, 1.499], [-0.354, 1.426]].map(([a, b]) => [x + f * a, b]), za + 0.035, zb - 0.035, { r: 0.004 }); // 枕カバー
          B.rb('panel', '#4c5a72', 0.012, 0.42, 0.37, x - f * 0.354, 0.6, sz * cz, 0.006); B.rb('paint', '#d8d3c4', 0.016, 0.2, 0.33, x - f * 0.36, 0.9, sz * cz, 0.012); B.rb('metal', '#8a8d8b', 0.014, 0.022, 0.05, x - f * 0.368, 1.085, sz * cz, 0.005); B.rot(); } // 背の小机
        for (const az of [0.4, 0.875, 1.345]) { const z = sz * az; B.cush('metal', S.arm, [[-0.2, 0.69], [-0.18, 0.722], [0.12, 0.722], [0.175, 0.7], [0.172, 0.665], [0.14, 0.64], [-0.18, 0.655]].map(([a, b]) => [x + f * a, b]), z - 0.026, z + 0.026, { r: 0.01 }); B.rb('paint', '#5a5f63', 0.3, 0.3, 0.03, x - f * 0.04, 0.36, z, 0.012, { k0: 0.6 }); }
        B.rb('metal', '#c4c7c5', 0.075, 0.03, 0.044, x + f * 0.1, 0.722, sz * 0.4, 0.008); }
      for (const zz of [0.64, 1.12]) seats.push({ x: x + f * 0.04, z: sz * zz, face: f > 0 ? Math.PI / 2 : -Math.PI / 2, look: f > 0 ? Math.PI / 2 - sz * 1.12 : -Math.PI / 2 + sz * 1.12 }); };
    // 24系の2段のB寝台：片側が通路、寝台は線路と直角。昼は下の段が腰掛けになる
    if (bunk) { const n = wins.length, P = n > 1 ? (wins[1] - wins[0]) / 2 : 0.97, s = bs, Z = (z) => s * z, za = -0.4, zb = 1.35, span = (a, b) => [Math.min(Z(a), Z(b)), Math.max(Z(a), Z(b))], ct = '#cbb489', col = '#3f6ca8';
      const part = (x) => { for (const nx of [-1, 1]) { const [z0, z1] = span(za, 1.4); capPoly(x + nx * 0.018, z0, z1, Y0, nx, S.wall); } B.rb('metal', '#bcc0bd', 0.055, ceilY(za) - Y0, 0.045, x, Y0, Z(za - 0.005), 0.016); for (const nx of [-1, 1]) B.rb('metal', '#c6c9c6', 0.008, 0.035, zb - za - 0.05, x + nx * 0.021, 1.36, Z((za + zb) / 2), 0.003); };
      for (let i = 0; i <= n; i++) part(i < n ? wins[i] - P : wins[n - 1] + P);
      wins.forEach((cx, i) => { for (const e of [-1, 1]) { const X = (d) => cx + e * d, W = P - 0.02, wi = 0.335, [z0, z1] = span(za + 0.03, zb - 0.02), prof = (y, h) => [[W, y], [W, y + h - 0.012], [W - 0.03, y + h], [(W + wi) / 2, y + h + 0.012], [wi + 0.05, y + h], [wi + 0.012, y + h - 0.02], [wi, y + h - 0.055], [wi + 0.015, y]].map(([d, q]) => [X(d), q]);
          B.cush('cloth', col, prof(0.4, 0.12), z0, z1, { r: 0.03, k: (a, b) => (b < 0.44 ? 0.75 : 1) }); B.rb('panel', S.low, 0.02, 0.23, z1 - z0 - 0.04, X(wi + 0.05), Y0 + 0.01, (z0 + z1) / 2, 0.004, { k0: 0.5 }); B.rb('metal', '#b5b9b7', 0.03, 0.03, z1 - z0, X(wi + 0.02), 0.375, (z0 + z1) / 2, 0.008);
          for (const [y, h] of [[0.72, 0.19], [0.915, 0.19]]) B.cush('cloth', col, [[W, y], [W, y + h], [W - 0.03, y + h], [W - 0.06, y + h * 0.75], [W - 0.062, y + h * 0.3], [W - 0.04, y]].map(([d, q]) => [X(d), q]), z0 + 0.05, z1 - 0.03, { r: 0.018 }); // 背もたれ
          B.rb('panel', S.wall, W - wi, 0.03, z1 - z0, X((W + wi) / 2), 1.555, (z0 + z1) / 2, 0.008); B.rb('metal', '#bcc0bd', 0.026, 0.075, z1 - z0, X(wi), 1.55, (z0 + z1) / 2, 0.01); B.cush('cloth', col, prof(1.585, 0.075), z0, z1, { r: 0.025 }); // 上の段
          for (const [q, f] of [[0.42, 0], [0.86, 0]]) B.rb('cloth', '#2a3d5c', 0.006, ceilY(q) - 1.6, 0.04, X(wi + 0.004), 1.6, Z(q), 0.002); // 落ちないように張った帯
          for (const [y, zz, q] of [[0.53, zb - 0.26, 0.46], [1.672, zb - 0.3, 0.42]]) { const xx = X((W + wi) / 2 + 0.02); B.rb('linen', '#f1efe8', q, 0.05, 0.34, xx, y, Z(zz), 0.024); B.rb('linen', '#e9e6dd', q - 0.03, 0.045, 0.32, xx, y + 0.048, Z(zz), 0.022); B.rb('linen', '#f7f5ef', q - 0.07, 0.075, 0.25, xx, y + 0.09, Z(zz), 0.036); B.rb('linen', '#7f91aa', q - 0.16, 0.022, 0.2, xx, y + 0.162, Z(zz - 0.01), 0.01); } // たたんだ毛布と敷布、枕、浴衣
          const shut = night && ((h0 >>> (i * 2 + (e > 0 ? 1 : 0))) & 3) === 0; if (shut) curt(X((W + wi) / 2), Z(za + 0.04), s, W - wi, 1.6, ceilY(za) - 0.03, false, ct); else curt(X(W - 0.15), Z(za + 0.04), s, 0.27, 1.6, ceilY(za) - 0.03, true, ct); curt(X(W - 0.15), Z(za + 0.04), s, 0.27, 0.54, 1.55, true, ct);
          B.rb('metal', '#cfd2cf', 0.045, 0.1, 0.19, X(W - 0.02), 1.22, Z(zb - 0.2), 0.016); B.rb('glow', '#fff3d2', 0.018, 0.07, 0.14, X(W - 0.045), 1.235, Z(zb - 0.2), 0.008); // 枕もとの灯り
          B.tube('metal', '#cdd0ce', [[X(wi + 0.03), 0.5, Z(za + 0.03)], [X(wi + 0.03), 0.72, Z(za + 0.03)], [X(wi + 0.1), 0.76, Z(za + 0.03)], [X(wi + 0.24), 0.76, Z(za + 0.03)], [X(wi + 0.3), 0.72, Z(za + 0.03)], [X(wi + 0.3), 0.5, Z(za + 0.03)]], 0.011, 6);
          for (const zz of [0.62, 1.12]) seats.push({ x: X(0.6), z: Z(zz), face: e < 0 ? Math.PI / 2 : -Math.PI / 2, look: e < 0 ? Math.PI / 2 - s * 1.12 : -Math.PI / 2 + s * 1.12 }); }
        for (const d of [-0.13, 0.13]) B.tube('metal', '#c9ccca', [[cx + P - 0.13 + d * 0.6, Y0 + 0.25, Z(za - 0.055)], [cx + P - 0.13 + d * 0.6, 2.0, Z(za - 0.055)]], 0.011, 6); for (let k = 0; k < 5; k++) B.tube('metal', '#c9ccca', [[cx + P - 0.208, 0.6 + k * 0.29, Z(za - 0.055)], [cx + P - 0.052, 0.6 + k * 0.29, Z(za - 0.055)]], 0.009, 5); // はしご
        B.rb('panel', '#cfc5ab', 0.36, 0.024, 0.2, cx, 0.72, Z(1.255), 0.01); B.tube('metal', '#b5b9b7', [[cx, 0.72, Z(1.19)], [cx, 0.6, Z(1.34)]], 0.009, 5);
        sign(g, signTex([`${i + 1}`, { text: '上・下', size: 30 }], { bg: '#f4f2ea', fg: '#1e3a8a', w: 128, h: 128 }), 0.1, 0.1, cx - P + 0.1, 1.82, Z(za - 0.02), s > 0 ? Math.PI : 0);
        // 通路の、窓の下の折りたたみいす
        B.rb('cloth', col, 0.36, 0.05, 0.27, cx, 0.47, Z(-1.21), 0.02); B.rb('metal', '#b5b9b7', 0.34, 0.02, 0.25, cx, 0.452, Z(-1.215), 0.006); for (const d of [-0.12, 0.12]) B.tube('metal', '#b5b9b7', [[cx + d, 0.455, Z(-1.1)], [cx + d, 0.3, Z(-1.34)]], 0.008, 5);
        seats.push({ x: cx, z: Z(-1.16), face: s > 0 ? 0 : Math.PI, look: s > 0 ? 0 : Math.PI, fold: true }); });
      B.tube('metal', S.pole, [[wins[0] - P + 0.1, 0.8, Z(-1.31)], [wins[n - 1] + P - 0.1, 0.8, Z(-1.31)]], 0.012, 7); for (let x = wins[0] - P; x <= wins[n - 1] + P + 0.01; x += P * 2) B.tube('metal', S.pole, [[x + 0.1, 0.8, Z(-1.31)], [x + 0.1, 0.8, Z(-1.36)]], 0.009, 5);
      for (let x = -7.8; x <= 7.9; x += 1.3) { const y = ceilY(0.82) - 0.02; B.rb('metal', '#d9dad4', 1.28, 0.03, 0.15, x, y - 0.015, Z(-0.82), 0.01); B.rb('glow', '#fffdf2', 1.24, 0.035, 0.11, x, y - 0.045, Z(-0.82), 0.017); } }
    else if (style === 'long') { for (const sz of [-1, 1]) ranges.forEach(([a, b]) => longSeat(a + 0.15, b - 0.15, sz)); }
    else if (style === 'box') { for (const sz of [-1, 1]) for (const r of ranges) { if (one && r[1] - r[0] < 1.2) continue; if (isEnd(r)) { longSeat(r[0] + 0.15, r[1] - 0.15, sz); continue; }
        for (const cx of boxes(r)) { bench(cx - 0.42, 1, sz); bench(cx + 0.42, -1, sz); // 窓の下の小さな机と、灰皿・せんぬき
          const tm = S.varnish || S.wood ? 'wood' : 'panel'; B.rb(tm, S.varnish ? '#7a4a2a' : S.wood ? '#8a5f3e' : '#cfc5ab', 0.3, 0.024, 0.17, cx, 0.72, sz * 1.27, 0.01); B.tube('metal', '#b5b9b7', [[cx, 0.72, sz * 1.21], [cx, 0.63, sz * 1.34]], 0.009, 5); B.rb('metal', '#c4c7c5', 0.095, 0.055, 0.05, cx, 0.6, sz * 1.332, 0.012); B.rb('metal', '#e0e2e0', 0.1, 0.012, 0.056, cx, 0.654, sz * 1.33, 0.005); } } }
    else { const f = tr.dir === 'up' ? -1 : 1; for (const sz of [-1, 1]) for (const wx of wins) if (!DOORS.some((d) => Math.abs(wx - f * 0.2 - d) < 0.85)) bench(wx - f * 0.2, f, sz); }
    // 天井の物：蛍光灯、扇風機、冷房の吹き出し、丸い電灯
    if (bunk) { /* 灯りは通路の上だけ */ } else if (S.lamp === 'tube') for (const s of [-1, 1]) { const y = ceilY(0.5), cover = style === 'recl' || S.ac && look.kind !== 'k117'; for (let x = -8.6; x <= 8.65; x += cover ? 1.323 : 1.72) { if (cover) { B.rb('metal', '#d9dad4', 1.3, 0.03, 0.15, x, y - 0.03, s * 0.5, 0.01); B.rb('glow', '#fffdf2', 1.26, 0.035, 0.11, x, y - 0.058, s * 0.5, 0.017); } else { B.rb('paint', '#f4f3ec', 1.3, 0.035, 0.1, x, y - 0.035, s * 0.5, 0.012); B.tube('glow', '#fffef6', [[x - 0.59, y - 0.066, s * 0.5], [x + 0.59, y - 0.066, s * 0.5]], 0.0165, 8); for (const e of [-1, 1]) B.rb('paint', '#e6e5dc', 0.03, 0.05, 0.05, x + e * 0.605, y - 0.09, s * 0.5, 0.008); } } }
    else for (let x = -8.1; x <= 8.2; x += 1.8) for (const s of [-1, 1]) { const y = ceilY(0.46); B.lathe('metal', '#a99a72', [[0.115, 0.004], [0.12, -0.012], [0.1, -0.03]], x, y, s * 0.46, 18); B.lathe('glow', '#fff0cf', [[0.1, -0.026], [0.092, -0.06], [0.066, -0.088], [0.03, -0.1], [0.0001, -0.102]], x, y, s * 0.46, 18); }
    if (S.fan) for (const x of [-6.3, -2.1, 2.1, 6.3]) { const y = 2.386; B.lathe('paint', '#e9e7dc', [[0.27, 0.004], [0.275, -0.014], [0.25, -0.024], [0.1, -0.03], [0.075, -0.036], [0.07, -0.1], [0.045, -0.118], [0.0001, -0.12]], x, y, 0, 24); // 首をふる扇風機
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + (h0 % 7) * 0.2 + x, c = Math.cos(a), s = Math.sin(a), p = (r, w, t) => [x + c * r - s * w, y - 0.115 + t, s * r + c * w]; for (const n of [1, -1]) B.quad('paint', '#8fa3a0', [p(0.03, -0.022, -0.008), p(0.17, -0.055, -0.016), p(0.175, 0.05, 0.016), p(0.03, 0.022, 0.008)], [0, n, 0], 0.95); }
        for (const [r, dy] of [[0.225, -0.08], [0.212, -0.128], [0.15, -0.166], [0.075, -0.18]]) B.tube('metal', '#d5d6d0', arc(23, (t) => [x + Math.cos(t * 6.0214) * r, y + dy, Math.sin(t * 6.0214) * r]), 0.0035, 4, true); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832, c = Math.cos(a), s = Math.sin(a); B.tube('metal', '#d5d6d0', [[0.23, -0.03], [0.225, -0.08], [0.212, -0.128], [0.15, -0.166], [0.05, -0.183]].map(([r, dy]) => [x + c * r, y + dy, s * r]), 0.0025, 4); } B.lathe('paint', '#2f4f7c', [[0.045, -0.18], [0.045, -0.188], [0.0001, -0.19]], x, y, 0, 14); }
    if (S.ac && !bunk) for (let x = -6.6; x <= 6.7; x += 2.2) { const y = 2.372; B.rb('paint', '#e6e2d4', 1.0, 0.018, 0.66, x, y - 0.012, 0, 0.008); for (const s of [-1, 1]) { B.rb('paint', '#34332f', 0.86, 0.004, 0.13, x, y - 0.0145, s * 0.1, 0.001); for (let k = -4; k <= 4; k++) B.rb('metal', '#8b8a84', 0.01, 0.008, 0.13, x + k * 0.095, y - 0.02, s * 0.1, 0.002); B.rb('paint', '#4a4842', 0.34, 0.004, 0.11, x, y - 0.0145, s * 0.255, 0.001); for (let k = -5; k <= 5; k++) B.rb('metal', '#d2d0c6', 0.012, 0.012, 0.11, x + k * 0.031, y - 0.024, s * 0.255, 0.003); } }
    // 中づり広告：通路を横切る向きに、2枚ならべてつるす
    if (style !== 'recl' && look.kind !== 'k24' && !S.noad) { const xs = S.fan ? [-4.2, 0, 4.2] : [-5.5, -1.1, 3.3, 7.7]; xs.forEach((x, i) => { if (near(x, 0.2) && one) return; for (const s of [-1, 1]) { sign(g, adTex((h0 + i * 2 + (s > 0 ? 1 : 0)) % 6), 0.42, 0.262, x, 2.1, s * 0.215, Math.PI / 2, true); } B.tube('metal', '#cfd2d0', [[x, 2.236, -0.44], [x, 2.236, 0.44]], 0.007, 6); for (const s of [-1, 1]) B.tube('metal', '#cfd2d0', [[x, 2.236, s * 0.3], [x, 2.37, s * 0.3]], 0.005, 5); }); }
    // つり革
    if (S.strap) for (const s of [-1, 1]) { const z = s * 0.79, spans = S.strap === 'all' ? [[-HL + 0.3, HL - 0.3]] : DOORS.map((d) => [d - 1.0, d + 1.0]); for (const [a, b] of spans) { B.tube('metal', S.pole, [[a, 2.0, z], [b, 2.0, z]], 0.0135, 8); for (let x = a + 0.05; x <= b; x += Math.max(0.9, (b - a - 0.1) / Math.max(1, Math.round((b - a) / 1.9)))) { B.tube('paint', '#e4e2d8', [[x, 2.0, z], [x, 2.09, z + s * 0.04], [x, ceilY(z + s * 0.1), z + s * 0.1]], 0.014, 6); B.lathe('paint', '#e4e2d8', [[0.02, 0.02], [0.024, 0], [0.02, -0.02]], x, 2.0, z, 8); }
        for (let x = a + 0.2; x <= b - 0.1; x += 0.36) { const sw = Math.sin(x * 7.3 + h0) * 0.012; B.rb('paint', '#d9d5c6', 0.026, 0.19, 0.008, x + sw * 0.3, 1.815, z, 0.003); B.rb('paint', '#efece0', 0.034, 0.05, 0.022, x + sw * 0.6, 1.79, z, 0.008); B.tube('paint', '#f4f2e8', arc(13, (t) => [x + sw + Math.sin(t * 5.834) * 0.052, 1.742 - Math.cos(t * 5.834) * 0.056, z]), 0.0085, 5, true); } } }
    B.flush(g, MT); D.flush(doorsG, MT); g.add(doorsG); doorsG.visible = false; g.userData.cabin = { MT };
    return { g, seats, doorsG, style, doors: DOORS, wins, MT, aisle: AZ, bunk };
  };
  // 乗客の服や顔にも、車内と同じ光を当てる
  const people = (ppl, I) => { if (!ppl || !I.MT) return; ppl.traverse((q) => { if (!q.isMesh || Array.isArray(q.material) || !q.material.isMeshStandardMaterial || q.matrix.elements.some((e, i) => Math.abs(e - (i % 5 ? 0 : 1)) > 1e-4)) return; const m0 = q.material, k = `cab|${m0.uuid}`, c = I.MT.ppl || (I.MT.ppl = {}); if (!c[k]) { if (m0.onBeforeCompile && /\S/.test(String(m0.onBeforeCompile).replace(/^[^{]*\{|\}$/g, ''))) return; c[k] = patch(m0.clone(), I.MT.U, 'p'); } q.material = c[k]; }); };
  return { build, people, SPEC };
};
