// v15.74z16 仕上げの画面処理（駅ウォーク・車窓）：
//   いったん画面の外（半精度の絵＋深さ）に描き、1枚の絵として仕上げる。
//   すきまの陰（SSAO）、遠くの空気の青み、色の調子（ACES・暖かい光と青い影）、まわりを少し暗く、輪郭を少しくっきり。
(function () {
  const T = window.THREE_JNR; if (!T || !T.ShaderMaterial || !T.WebGLRenderTarget) return;
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const FS = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tCol; uniform sampler2D tDep; uniform vec2 res; uniform float near; uniform float far; uniform float expo; uniform vec3 haze; uniform float aoK; uniform float tanF;
float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
vec3 aces(vec3 x){ const float a=2.51, b=0.03, c=2.43, d=0.59, e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0.0, 1.0); }
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 px = 1.0 / res; vec3 col = texture2D(tCol, vUv).rgb; float d0 = texture2D(tDep, vUv).r; float z0 = lin(d0);
  // すきまの陰（深さだけの SSAO）：まわりの点が手前にあるほど暗く
  float ao = 0.0; if (d0 < 1.0 && aoK > 0.0) {
    float rad = clamp(1.3 / (z0 * tanF) * 0.5, 2.0 * px.y, 0.08); float ang = hash(vUv * res) * 6.2832;
    for (int i = 0; i < 12; i++) { float fi = float(i); float a = ang + fi * 2.39996; float r = rad * (0.25 + 0.75 * fract(fi * 0.618 + 0.13));
      vec2 o = vec2(cos(a), sin(a)) * r * vec2(res.y / res.x, 1.0); float zs = lin(texture2D(tDep, vUv + o).r); float dz = z0 - zs;
      ao += smoothstep(0.05, 0.4, dz) * (1.0 - smoothstep(1.2, 4.0, dz)); }
    ao = ao / 12.0; }
  col *= 1.0 - aoK * ao * 0.85;
  // くっきり（輪郭）
  vec3 nb = texture2D(tCol, vUv + vec2(px.x, 0.0)).rgb + texture2D(tCol, vUv - vec2(px.x, 0.0)).rgb + texture2D(tCol, vUv + vec2(0.0, px.y)).rgb + texture2D(tCol, vUv - vec2(0.0, px.y)).rgb;
  col = max(col + (col - nb * 0.25) * 0.35, 0.0);
  // 遠くの空気の青み（霧とは別に、距離でゆるやかに）
  float hz = d0 < 1.0 ? 1.0 - exp(-z0 / 900.0) : 0.0; col = mix(col, haze, hz * 0.28);
  // 色の調子：露出→ACES→暖かい光と青い影、少しあざやかに
  col = aces(col * expo);
  float L = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(col, col * vec3(1.03, 1.0, 0.95), smoothstep(0.35, 0.9, L)); col = mix(col, col * vec3(0.94, 0.98, 1.05), 1.0 - smoothstep(0.05, 0.35, L));
  col = mix(vec3(L), col, 1.1);
  col = toSRGB(clamp(col, 0.0, 1.0));
  col = col * col * (3.0 - 2.0 * col) * 0.22 + col * 0.78; // ゆるいS字
  vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.35; // まわりを少し暗く
  gl_FragColor = vec4(col, 1.0);
}`;
  let rt = null, mat = null, quad = null, scene2 = null, cam2 = null;
  const ensure = (r) => {
    const sz = r.getDrawingBufferSize(new T.Vector2()); const w = sz.x, h = sz.y;
    if (!rt || rt.width !== w || rt.height !== h) {
      if (rt) rt.dispose(); const dt = new T.DepthTexture(w, h);
      rt = new T.WebGLRenderTarget(w, h, { type: 1016 /* HalfFloat */, depthTexture: dt, depthBuffer: true });
      if (!mat) { mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false,
        uniforms: { tCol: { value: null }, tDep: { value: null }, res: { value: new T.Vector2() }, near: { value: 0.1 }, far: { value: 1000 }, expo: { value: 1 }, haze: { value: new T.Color('#9fb3c8') }, aoK: { value: 1 }, tanF: { value: 0.6 } } });
        quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene2 = new T.Scene(); scene2.add(quad); cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); }
      mat.uniforms.res.value.set(w, h);
    }
  };
  window.JNR_POST = {
    on: false, ao: 1,
    render(r, scene, cam) {
      ensure(r); const U = mat.uniforms; U.tCol.value = rt.texture; U.tDep.value = rt.depthTexture; U.near.value = cam.near; U.far.value = cam.far; U.expo.value = r.toneMappingExposure || 1; U.aoK.value = this.ao; U.tanF.value = Math.tan((cam.fov || 60) * Math.PI / 360);
      if (scene.fog) U.haze.value.copy(scene.fog.color);
      const tm = r.toneMapping; r.toneMapping = T.NoToneMapping; r.setRenderTarget(rt); r.render(scene, cam); r.setRenderTarget(null); r.render(scene2, cam2); r.toneMapping = tm;
    },
  };
})();
