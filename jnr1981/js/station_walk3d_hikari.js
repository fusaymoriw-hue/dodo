// v15.78f234 夜の列車の前照灯の光。前は白い点だけで、にじみも、線路を照らす光もなかった（f233 の調べ役の指摘）。
//   1981年の前照灯はどれも電球色のシールドビームか白熱灯なので、少し黄色い光にした。にじみの大きさ・光のとどく長さは一般の見え方から決めた値（写真の手本はない）
window.__SW_HIKARI = (K) => {
  const { T } = K; let glowM = null, poolM = null;
  // 灯のにじみ：いつもカメラの方を向く四角。正面から見るほど強く、遠いほど（点が小さくならないよう）少し大きい
  const gm = () => glowM || (glowM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: 2, side: T.DoubleSide,
    vertexShader: `attribute vec3 cen; attribute vec2 cor; attribute float rad; attribute float fw; varying vec2 vC; varying float vI;
      void main(){ vec4 w = modelMatrix * vec4(cen, 1.0); vec3 to = cameraPosition - w.xyz; float d = length(to); vec3 f = normalize(mat3(modelMatrix) * vec3(fw, 0.0, 0.0)); float a = max(0.0, dot(f, to / d));
        vI = pow(a, 1.6) * mix(0.45, 1.0, smoothstep(3.0, 30.0, d)); vC = cor; float s = rad * (8.5 + d * 0.15); vec4 v = viewMatrix * w; v.xyz += normalize(-v.xyz) * 0.35; v.xy += cor * s; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec2 vC; varying float vI; void main(){ float r = length(vC); if (r > 1.0) discard; float k = pow(1.0 - r, 3.0) * 1.05 + smoothstep(0.14, 0.04, r) * 0.9; gl_FragColor = vec4(vec3(1.0, 0.9, 0.68) * k * vI, 1.0); }` }));
  // 線路と砂利を照らす光：先のとがっていない扇形
  //   足すだけだと黒いレールが黄土色の帯になったので、おもに地面の色を明るくする（2回かさねる）。足す光はうすく
  const PV = 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const PF = (c) => `varying vec2 vU; void main(){ float l = vU.x, w = mix(0.4, 1.0, smoothstep(0.0, 0.8, l)), c = abs(vU.y * 2.0 - 1.0) / w; float k = smoothstep(0.0, 0.03, l) * (0.3 + 0.7 * smoothstep(0.0, 0.2, l)) * pow(1.0 - l, 1.3) * (1.0 - smoothstep(0.2, 1.0, c)); gl_FragColor = vec4(vec3(${c}) * k, 1.0); }`;
  const pm = () => poolM || (poolM = [new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: 5, blendSrc: 208, blendDst: 201, blendEquation: 100, side: T.DoubleSide, vertexShader: PV, fragmentShader: PF('0.88, 0.73, 0.44') }),
    new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: 2, side: T.DoubleSide, vertexShader: PV, fragmentShader: PF('0.055, 0.047, 0.034') })]);
  // g=列車（まだまとめる前）、hl=ついている前照灯の材質、fw=進む向き（x の＋か−）
  const add = (g, hl, fw) => { g.updateMatrixWorld(true); const L = [], v = new T.Vector3(); g.traverse((o) => { if (o.isMesh && o.material === hl) { v.set(0, 0, 0).applyMatrix4(o.matrixWorld); const p = o.geometry.parameters || {}; L.push([v.x, v.y, v.z, Math.max(0.09, Math.min(0.17, p.radiusTop || 0.1))]); } });
    if (!L.length) return; const mx = Math.max(...L.map((q) => q[0] * fw)), F = L.filter((q) => q[0] * fw > mx - 1.6), P = [], C = [], O = [], R = [], W = [], I = [];
    F.forEach((q, i) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(q[0], q[1], q[2]); C.push(q[0], q[1], q[2]); O.push(a, b); R.push(q[3]); W.push(fw); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const G = new T.BufferGeometry(); for (const [k, A, n] of [['position', P, 3], ['cen', C, 3], ['cor', O, 2], ['rad', R, 1], ['fw', W, 1]]) G.setAttribute(k, new T.BufferAttribute(new Float32Array(A), n)); G.setIndex(I);
    const m = new T.Mesh(G, gm()); m.frustumCulled = false; m.userData.keep = m.userData.noSh = true; m.castShadow = m.receiveShadow = false; m.renderOrder = 6; g.add(m);
    const x0 = mx * fw + fw * 0.3, x1 = x0 + fw * 42, y = -0.64, z = 3.1;
    for (const [n, M] of pm().entries()) { const B = new T.BufferGeometry(); B.setAttribute('position', new T.BufferAttribute(new Float32Array([x0, y, -z, x1, y, -z, x1, y, z, x0, y, z]), 3)); B.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); B.setIndex(n ? [0, 1, 2, 0, 2, 3] : [0, 1, 2, 0, 2, 3, 0, 1, 2, 0, 2, 3]);
      const q = new T.Mesh(B, M); q.userData.keep = q.userData.noSh = true; q.castShadow = q.receiveShadow = false; q.renderOrder = 4 + n; g.add(q); } };
  return { add };
};
