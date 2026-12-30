'use strict';
// 雨の日の、ぬれた地面・道・屋根（v15.78f336）
//   どの材料（MeshStandardMaterial）にも、同じ「ぬれ」の計算を足す。強さは uWt.x（0〜1、乗車中に雨が降っている間だけ）。
//   上を向いた面を暗くし、道・土・屋根はにぶく空の色を照り返す。道と土にはうすい水たまり。草と木は、あざやかさを少しおさえる。
//   uWt.y＝くもりの度合い：太陽の強い照り返し（池の光の帯など）を弱める。車内（uWc＝車体の中心と横向き、uWt.z＝屋根の高さ）はぬらさない。
window.__SW_AME = (K) => {
  const { T } = K, V4 = (x, y, z, w) => ({ x, y, z, w }), U = { uWt: { value: V4(0, 0, -99, 0) }, uWc: { value: V4(0, 0, 0, 1) } };
  const HEAD = `
#if defined( USE_ALPHATEST ) || defined( USE_INSTANCING ) // 紅葉の木や茂みは光らせない
#define WT_RED 0.0
#else
#define WT_RED 0.4
#endif
uniform vec4 uWt; uniform vec4 uWc;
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
  const P = T.MeshStandardMaterial.prototype, D0 = P.onBeforeCompile; // もとの空の関数
  const wrap = (u) => { const f = function (sh, r) { u.call(this, sh, r); if (sh.uniforms.uWt || !sh.fragmentShader.includes('#include <lights_physical_fragment>')) return; Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', () => '#include <common>\n' + HEAD).replace('#include <lights_physical_fragment>', () => BODY + '#include <lights_physical_fragment>').replace('#include <opaque_fragment>', () => `if ( uWt.y > 0.01 && roughnessFactor <= 0.45 && outgoingLight.b > outgoingLight.r * 1.12 ) outgoingLight = mix( outgoingLight, vec3( dot( outgoingLight, vec3( 0.3, 0.55, 0.15 ) ) ) * vec3( 1.10, 1.17, 1.23 ), uWt.y * 0.62 ); // くもりや雨の日の水は、空と同じ灰色\n#include <opaque_fragment>`).replace('#include <lights_fragment_end>', () => '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 1.0 - uWt.y;'); };
    f._u = u; f.toString = () => String(u); return f; };
  const F0 = wrap(D0);
  Object.defineProperty(P, 'onBeforeCompile', { configurable: true, get() { return this._wtF || F0; }, set(v) { Object.defineProperty(this, '_wtF', { value: v && v._u ? v : wrap(v), enumerable: false, configurable: true, writable: true }); } });
  // on＝いま雨が降っているか、wx＝空、nu＝昼の明るさ(0〜1)、e＝車内の置き場所の行列
  const step = (dt, on, wx, day, e) => { const q = U.uWt.value, t = on ? 1 : 0; q.x = Math.abs(t - q.x) < 0.01 || !dt ? t : q.x + (t - q.x) * Math.min(1, dt * 1.6); q.y = [0, 0, 0.45, 0.9][wx || 0] * day;
    if (e) { const l = Math.hypot(e[8], e[10]) || 1; Object.assign(U.uWc.value, V4(e[12], e[14], e[8] / l, e[10] / l)); q.z = e[13] + 3.3; } else q.z = -99; };
  return { U, step };
};
