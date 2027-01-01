// 体験版（東京駅だけ）の軽くする仕組み・前半：three.js を読んだすぐあとに入れる。全部入りの版では使わない。
//   重さの元（2027-01-01、Intel HD 630 で計測）：①シェーダーの組み立て（約75本・1本が約7.7万字、しかも空の映りこみを付ける前と後で2回ずつ）②1画素ごとの計算 ③描く回数（約970回）④人の三角形
(function () {
  const T0 = window.THREE_JNR, T = Object.assign({}, T0), La = T0.MeshLambertMaterial;
  // つや・映りこみのある材質（1画素の計算も組み立ても重い）を、つや消しの材質で代わりに作る。色・絵・光り・透け方はそのまま
  const DROP = new Set(['roughness', 'metalness', 'envMapIntensity', 'roughnessMap', 'metalnessMap', 'clearcoat', 'clearcoatRoughness', 'transmission', 'thickness', 'ior', 'normalMap', 'normalScale', 'bumpMap', 'bumpScale']);
  class Karui extends La {
    constructor(p) { super(); this.isMeshStandardMaterial = true; this.roughness = 1; this.metalness = 0; if (p) { const q = {}; for (const k in p) if (DROP.has(k)) { if (typeof p[k] === 'number') this[k] = p[k]; } else q[k] = p[k]; this.setValues(q); } }
    copy(s) { super.copy(s); this.roughness = s.roughness; this.metalness = s.metalness; return this; }
  }
  T.MeshStandardMaterial = Karui; if (T0.MeshPhysicalMaterial) T.MeshPhysicalMaterial = Karui;
  window.THREE_JNR = T;
})();
