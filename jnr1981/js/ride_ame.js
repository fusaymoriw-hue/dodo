'use strict';
// 雨の日の、ぬれた地面・道・屋根（v15.78f336）
//   どの材料（MeshStandardMaterial）にも、同じ「ぬれ」の計算を足す。強さは uWt.x（0〜1、乗車中に雨が降っている間だけ）。
//   上を向いた面を暗くし、道・土・屋根はにぶく空の色を照り返す。道と土にはうすい水たまり。草と木は、あざやかさを少しおさえる。
//   uWt.y＝くもりの度合い：太陽の強い照り返し（池の光の帯など）を弱める。車内（uWc＝車体の中心と横向き、uWt.z＝屋根の高さ）はぬらさない。
window.__SW_AME = (K) => {
  const { T } = K, V4 = (x, y, z, w) => ({ x, y, z, w }), U = { uWt: { value: V4(0, 0, -99, 0) }, uWc: { value: V4(0, 0, 0, 1) }, uWm: { value: V4(0, 0, 0, 0) } }; // uWm.x＝時間、y＝もやの濃さ
  const HEAD = `
#if defined( USE_ALPHATEST ) || defined( USE_INSTANCING ) // 紅葉の木や茂みは光らせない
#define WT_RED 0.0
#else
#define WT_RED 0.4
#endif
uniform vec4 uWt; uniform vec4 uWc; uniform vec4 uWm;
float wtN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); vec4 h = fract( sin( vec4( dot( i, vec2( 12.99, 78.23 ) ), dot( i + vec2( 1.0, 0.0 ), vec2( 12.99, 78.23 ) ), dot( i + vec2( 0.0, 1.0 ), vec2( 12.99, 78.23 ) ), dot( i + 1.0, vec2( 12.99, 78.23 ) ) ) ) * 4375.85 ); return mix( mix( h.x, h.y, f.x ), mix( h.z, h.w, f.x ), f.y ); }
`;
  const BODY = `if ( uWt.x > 0.004 && roughnessFactor > 0.45 ) {
  vec3 wtP = cameraPosition + inverseTransformDirection( -vViewPosition, viewMatrix ) * length( vViewPosition ), wtV = normalize( vViewPosition );
  vec2 wtD = wtP.xz - uWc.xy; float wtIn = step( abs( dot( wtD, uWc.zw ) ), 1.75 ) * step( length( wtD ), 160.0 ) * step( wtP.y, uWt.z );
  float wt = uWt.x * ( 1.0 - wtIn ), up = clamp( inverseTransformDirection( normal, viewMatrix ).y, 0.0, 1.0 );
  vec3 wc = diffuseColor.rgb; float lu = dot( wc, vec3( 0.3, 0.55, 0.15 ) ), gn = clamp( ( wc.g - max( wc.r * 1.06, wc.b ) ) / max( wc.g, 0.004 ) * 4.0, 0.0, 1.0 );
  float mx = max( max( wc.r, wc.g ), 0.004 ), gs = max( 1.0 - smoothstep( 0.10, 0.34, ( mx - wc.b ) / mx ), WT_RED * smoothstep( 0.45, 0.65, ( wc.r - wc.g ) / mx ) ); // 灰色の道・コンクリートと赤い屋根はよく光り、土と枯れ草は暗くなるだけ
  float hu = ( 1.0 - gn ) * smoothstep( 0.55, 0.85, up ), hd = hu * gs, fl = smoothstep( 0.985, 0.998, up ) * hd;
  wc = mix( wc, vec3( lu ), wt * 0.34 * gn );
  wc *= 1.0 - wt * ( 0.10 * gn + 0.32 * hu );
  diffuseColor.rgb = wc;
  float c1 = 1.0 - clamp( dot( normal, wtV ), 0.0, 1.0 ), fr = c1 * c1 * c1; fr *= fr * 0.6 + 0.4;
  float pd = fl * smoothstep( 0.58, 0.84, wtN( wtP.xz * vec2( 0.55, 0.55 ) ) * 0.65 + wtN( wtP.xz * 1.9 + 7.0 ) * 0.35 ) * ( 1.0 - smoothstep( 40.0, 90.0, length( vViewPosition ) ) );
  #ifdef USE_FOG
  vec3 sk = fogColor;
  #else
  vec3 sk = vec3( 0.45 );
  #endif
  float rf = wt * hd * ( 0.03 + 0.42 * fr ) + wt * pd * ( 0.02 + 0.28 * fr );
  diffuseColor.rgb *= 1.0 - rf; totalEmissiveRadiance += sk * rf * 0.8;
}
`;
  // 雨のもや（v15.78f338）：遠いほど白く、山の中ほどには、ちぎれた白いもやがかかる
  const HAZE = `
#ifdef USE_FOG
if ( uWm.y > 0.004 ) { float hd0 = length( vViewPosition ); if ( hd0 > 60.0 ) { vec3 hp = cameraPosition + inverseTransformDirection( -vViewPosition, viewMatrix ) * hd0; float hz = 0.74 * ( 1.0 - exp( -( hd0 - 60.0 ) / 260.0 ) ), hh = hp.y - cameraPosition.y;
  vec2 hq = vec2( ( hp.x + hp.z * 0.6 ) / 95.0 + uWm.x * 0.012, ( hh + hp.z * 0.08 ) / 26.0 ); float hn = wtN( hq ) * 0.6 + wtN( hq * 2.3 + 11.0 ) * 0.28 + wtN( hq * 5.1 + 3.0 ) * 0.12;
  hz = max( hz, 0.0 ) + ( 1.0 - hz ) * 0.72 * smoothstep( 0.44, 0.70, hn ) * smoothstep( 5.0, 22.0, hh ) * smoothstep( 90.0, 240.0, hd0 );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * 0.97, hz * uWm.y ); } }
#endif
`;
  // 水面の雨の波紋（v15.78f338）：近くは広がる輪、遠くは細かいざらつき
  const RIPPLE = `
#ifdef USE_FOG /* v15.78f340 霧のない場面（連絡船の上など）では fogColor がなく、絵が出なかった */
  if ( uWt.x > 0.02 && roughnessFactor > 0.36 && roughnessFactor <= 0.45 && metalnessFactor < 0.2 ) { float rd0 = length( vViewPosition ); vec3 rp = cameraPosition + inverseTransformDirection( -vViewPosition, viewMatrix ) * rd0; vec2 rq = mod( rp.xz, 512.0 ); float rf0 = length( fwidth( rp.xz ) ), rs = 0.0;
  if ( inverseTransformDirection( normal, viewMatrix ).y > 0.9 ) { for ( int i = 0; i < 3; i ++ ) { float fi = float( i ), sz = 0.62 + 0.25 * fi; vec2 g = rq / sz + fi * 0.37, id = floor( g ), f = fract( g ) - 0.5; float h1 = fract( sin( dot( id + fi * 7.0, vec2( 12.99, 78.23 ) ) ) * 4375.85 ), t = uWm.x * 1.15 + h1 * 9.0, k = floor( t ), u = fract( t ), h2 = fract( h1 * 57.31 + k * 0.618 ), h3 = fract( h1 * 31.7 + k * 0.381 );
    float r0 = length( f - ( vec2( h2, h3 ) - 0.5 ) * 0.5 ) * sz, R = 0.015 + 0.17 * u, w = 0.012 + rf0 * 0.6; rs += ( 1.0 - smoothstep( 0.0, w, abs( r0 - R ) ) - 0.6 * ( 1.0 - smoothstep( 0.0, w, abs( r0 - R + 0.022 ) ) ) ) * ( 1.0 - u ) * ( 1.0 - u ); }
    rs *= 1.0 - smoothstep( 0.07, 0.24, rf0 );
    outgoingLight += fogColor * uWt.x * 0.38 * rs; } }
#endif
`;
  const P = T.MeshStandardMaterial.prototype, D0 = P.onBeforeCompile; // もとの空の関数
  const wrap = (u) => { const f = function (sh, r) { u.call(this, sh, r); if (sh.uniforms.uWt || !sh.fragmentShader.includes('#include <lights_physical_fragment>')) return; Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', () => '#include <common>\n' + HEAD).replace('#include <lights_physical_fragment>', () => BODY + '#include <lights_physical_fragment>').replace('#include <opaque_fragment>', () => `if ( uWt.y > 0.01 && roughnessFactor <= 0.45 && outgoingLight.b > outgoingLight.r * 1.12 ) outgoingLight = mix( outgoingLight, vec3( dot( outgoingLight, vec3( 0.3, 0.55, 0.15 ) ) ) * vec3( 1.10, 1.17, 1.23 ), uWt.y * 0.62 ); // くもりや雨の日の水は、空と同じ灰色\n${RIPPLE}#include <opaque_fragment>`).replace('#include <fog_fragment>', () => '#include <fog_fragment>' + HAZE).replace('#include <lights_fragment_end>', () => '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 1.0 - uWt.y;'); };
    f._u = u; f.toString = () => String(u); return f; };
  const F0 = wrap(D0);
  Object.defineProperty(P, 'onBeforeCompile', { configurable: true, get() { return this._wtF || F0; }, set(v) { Object.defineProperty(this, '_wtF', { value: v && v._u ? v : wrap(v), enumerable: false, configurable: true, writable: true }); } });
  // ---- 雨の日の車内の窓ガラス（v15.78f337）：くっついた水てきと、流れるすじ ----
  //   粒は上下さかさまの景色が映るので、上が暗く下が明るい。すじは、止まっていると下へ、走ると後ろへななめに流れる
  const W = { wT: { value: 0 }, wF: { value: 0 }, wA: { value: V4(0, -1, 0, 0) } }; // wT＝時間、wF＝すじの流れた長さ(m)、wA＝流れる向き(x,y)・ぬれ・夜の車内の明るさ
  let DM = null, ox = null, oz = 0, vs = 0;
  const dropM = () => { if (DM) return DM; DM = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: T.DoubleSide, fog: true }); DM.visible = false;
    DM.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, W); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 pS; varying vec2 vD, vS; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = position.xy; vS = pS; vL = ( modelMatrix * vec4( position, 1.0 ) ).xyz - cameraPosition;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', () => `#include <common>
uniform float wT, wF; uniform vec4 wA; varying vec2 vD, vS; varying vec3 vL;
vec3 wh( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yxz + 33.33 ); return fract( ( q.xxy + q.yzz ) * q.zyx ); }
#define wS ( floor( vS * 8.0 + 0.5 ) ) // 頂点から来る値の、ごく小さなずれを丸める（粒が砂目になった）
vec2 wOut = vec2( 0.0 ); // x＝濃さ、y＝明るさ
void wDrop( vec2 q, float k ) { float r = length( q ), a = ( 1.0 - smoothstep( 0.80, 1.05, r ) ) * k; if ( a <= wOut.x ) return;
  float b = mix( 1.12, 0.30, smoothstep( -0.75, 0.85, q.y ) ) * ( 1.0 - 0.30 * smoothstep( 0.55, 1.0, r ) ); b += 0.55 * ( 1.0 - smoothstep( 0.10, 0.28, length( q - vec2( -0.28, 0.42 ) ) ) ); wOut = vec2( a, b ); }
void wBead( float s, float den, float per, float sd ) { vec2 g = vD / s, i = floor( g ), f = fract( g ) - 0.5; vec3 h = wh( i + sd + wS * 31.0 ); float t = wT / ( per * ( 0.6 + h.z ) ) + h.x * 7.0; vec3 e = wh( i * 1.7 + floor( t ) * 13.7 + sd + wS * 17.0 );
  if ( e.x > den ) return; float R = 0.12 + 0.24 * e.y * e.y, u = fract( t ); wDrop( ( f - ( e.zy - 0.5 ) * ( 0.9 - 2.0 * R ) ) / vec2( R, R * ( 1.0 + 0.25 * h.y ) ), smoothstep( 0.0, 0.03, u ) * ( 1.0 - smoothstep( 0.82, 1.0, u ) ) ); }
void wRun( float w, float len, float den, float sd ) { vec2 d = wA.xy, n = vec2( -d.y, d.x ); float c = dot( vD, n ), a = dot( vD, d ); c += 0.0035 * sin( a * 31.0 + wS.x * 5.0 ) + 0.0018 * sin( a * 83.0 );
  float j = floor( c / w ); vec3 h = wh( vec2( j, sd ) + wS * 23.0 ); float s = ( a - wF * ( 0.45 + 1.1 * h.x ) ) / len + h.y * 9.0, k = floor( s ), f = s - k; vec3 e = wh( vec2( j * 3.1 + sd, k ) + wS * 11.0 ); if ( e.x > den ) return;
  float x = ( fract( c / w ) - 0.5 ) * w - ( e.y - 0.5 ) * w * 0.5, R = 0.0016 + 0.0016 * e.z, hd = 0.9; float dl = ( hd - f ) * len;
  if ( dl > 0.0 ) { float tl = 1.0 - smoothstep( 0.1, 0.75, dl / len ), wd = R * ( 0.35 + 0.35 * tl ), m = ( 1.0 - smoothstep( wd * 0.6, wd, abs( x ) ) ) * tl * 0.42; if ( m > wOut.x ) wOut = vec2( m, 0.78 + 0.35 * x / wd ); } // 流れたあと
  vec2 q = n * x - d * dl; wDrop( q / ( R * 1.25 ), 0.95 ); }`).replace('#include <map_fragment>', () => `
{ float fw = length( fwidth( vD ) ), fa = 1.0 - smoothstep( 0.0025, 0.007, fw ); if ( fa < 0.01 ) discard;
  wRun( 0.034, 0.42, 0.42, 3.0 ); wRun( 0.071, 0.75, 0.40, 8.0 ); wBead( 0.0105, 0.27, 9.0, 0.0 ); wBead( 0.021, 0.21, 14.0, 5.0 );
  if ( wOut.x < 0.01 ) discard;
  #ifdef USE_FOG
  vec3 sk = fogColor;
  #else
  vec3 sk = vec3( 0.5 );
  #endif
  diffuseColor.rgb = sk * wOut.y * 0.88 + vec3( 0.13, 0.125, 0.105 ) * wA.w * wOut.y * wOut.y; float gd = ( 1.0 - smoothstep( -0.10, 0.04, normalize( vL ).y ) ); diffuseColor.rgb *= 1.0 - 0.16 * gd * ( 1.0 - wA.w ); diffuseColor.a = wOut.x * fa * wA.z * mix( 0.72, 0.44, gd * ( 1.0 - wA.w ) ); } // 地面の前では、うすく（白い丸に見えた）`).replace('#include <fog_fragment>', ''); };
    DM.customProgramCacheKey = () => 'ameDrop1'; return DM; };
  // 窓1枚ぶんの面（w×h m）。s1,s2＝窓ごとのちがい
  const pane = (w, h, s1, s2) => { const g = new T.PlaneGeometry(w, h), A = new Float32Array(8); for (let i = 0; i < 4; i++) { A[i * 2] = s1; A[i * 2 + 1] = s2; } g.setAttribute('pS', new T.BufferAttribute(A, 2)); const m = new T.Mesh(g, dropM()); m.renderOrder = 6; m.userData.keep = true; return m; };
  const glass = (dt, e, day, light) => { if (!DM) return; const on = U.uWt.value.x > 0.02 && !!e && !light; DM.visible = on; if (!e) { ox = null; return; } if (!dt) return;
    const l = Math.hypot(e[0], e[2]) || 1; if (ox != null) { const v = ((e[12] - ox) * e[0] + (e[14] - oz) * e[2]) / l / dt; if (Math.abs(v) < 80) vs += (v - vs) * Math.min(1, dt * 1.2); } ox = e[12]; oz = e[14]; if (!on) return;
    const sp = Math.min(30, Math.abs(vs)), an = Math.atan(sp * 0.13), q = W.wA.value; q.x = -Math.sign(vs || 1) * Math.sin(an); q.y = -Math.cos(an); q.z = U.uWt.value.x; q.w = 1 - day; W.wT.value = (W.wT.value + dt) % 5000; W.wF.value = (W.wF.value + dt * (0.02 + sp * 0.008)) % 900; };
  // on＝いま雨が降っているか、wx＝空、nu＝昼の明るさ(0〜1)、e＝車内の置き場所の行列
  const step = (dt, on, wx, day, e, snow) => { { const m = U.uWm.value, t = (on ? 1 : snow ? 0.8 : 0) * (0.22 + 0.78 * day) /* 夜は、もやが白く浮かないように */; m.x = (m.x + dt) % 3600; m.y = Math.abs(t - m.y) < 0.01 || !dt ? t : m.y + (t - m.y) * Math.min(1, dt * 1.6); } const q = U.uWt.value, t = on ? 1 : 0; q.x = Math.abs(t - q.x) < 0.01 || !dt ? t : q.x + (t - q.x) * Math.min(1, dt * 1.6); q.y = [0, 0, 0.45, 0.9][wx || 0] * day;
    if (e) { const l = Math.hypot(e[8], e[10]) || 1; Object.assign(U.uWc.value, V4(e[12], e[14], e[8] / l, e[10] / l)); q.z = e[13] + 3.3; } else q.z = -99; };
  return { U, step, pane, glass, W };
};
