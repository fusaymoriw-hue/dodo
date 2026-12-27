// v15.78f164 富士山だけの専用の形。山なみの表は5度おきなので、頂上が角度のあいだに落ちて低く、すその曲線もつぶれていた。45kmより遠い所からは出ていなかった
window.__SW_FUJI = (K) => {
  const { T, season } = K, LA = 35.3606, LO = 138.7274, RF = 206.5;
  // 頂上からの距離(km)と標高(m)
  const PR = [[0, 3710], [0.3, 3735], [0.42, 3690], [0.7, 3470], [1, 3240], [1.5, 2920], [2, 2660], [2.5, 2430], [3, 2230], [4, 1910], [5, 1660], [6.5, 1390], [8, 1160], [10, 920], [13, 660], [17, 430], [22, 260], [27, 130]];
  const prof = (r) => { let i = 1; while (i < PR.length - 1 && PR[i][0] < r) i++; const [a, b] = PR[i - 1], [c, d] = PR[i], t = Math.max(0, Math.min(1, (r - a) / (c - a))); return b + (d - b) * t; };
  const rel = (lat, lon) => { const dY = (LA - lat) * 111, dX = (LO - lon) * 111.3 * Math.cos((lat + LA) / 2 * Math.PI / 180); return { d: Math.hypot(dX, dY), b: Math.atan2(dX, dY) }; };
  // 見上げ角の正接。地球の丸み（大気の曲がりをふくむ）で沈む分を引く
  const tanAt = (h, d, eye) => (h - eye - 0.0675 * d * d) / (d * 1000);
  // 山なみの表の中で、富士山のすそに当たる所を低くする（専用の形より前にはみ出さないように）。愛鷹山や箱根のように、すそより高い山は残す
  const BD = [[0.4, 6], [6, 18], [18, 45]], RB = [150, 175, 205];
  const mask = (H, beta, lat, lon) => { const { d, b } = rel(lat, lon); if (!H || beta == null || d < 9 || d > 75) return H; const w = Math.min(85, Math.atan2(24, d) * 180 / Math.PI), c = b * 180 / Math.PI - beta, g0 = prof(d);
    H.forEach((A, bi) => { const N = A.length - 1, [n0, n1] = BD[bi], O = Float32Array.from(A); for (let i = 0; i <= N; i++) { const q = ((i / N * 360 - c) % 360 + 540) % 360 - 180; if (Math.abs(q) > w || A[i] <= 0) continue;
      const cs = Math.cos(q * Math.PI / 180); let m = 0; for (let k = 0; k <= 24; k++) { const r = n0 + (n1 - n0) * k / 24, e = Math.sqrt(Math.max(0, r * r + d * d - 2 * r * d * cs)); m = Math.max(m, tanAt(prof(e) + 40, r, g0)); }
      const f = m * RB[bi]; if (f < 1.5) continue; const hid = d >= n0 && Math.abs(q) < Math.atan2(13, d) * 180 / Math.PI + 5 && d < n1 + 4, t = hid && bi === 2 ? 0 : Math.max(0, Math.min(1, (A[i] / f - 1.45) / 0.5)), lo = Math.min(A[i], 1.2 + f * 0.16 + Math.sin(i * 0.9) * 0.3); A[i] = lo + (A[i] - lo) * t * t * (3 - 2 * t); }
      for (let p = 0; p < 2; p++) for (let i = 0; i < N; i++) { const j = p ? N - 1 - i : i, k = p ? j + 1 : (j + N - 1) % N; if (O[j] > 0 && A[k] - A[j] > 2.4) A[j] = Math.min(O[j], A[k] - 2.4); } A[N] = A[0]; }); return H; }; /* となりの山の端が、がけのように切り立たないように */
  const make = () => { const X = [], rows = 40; for (const [r] of PR) for (const k of [0, 0.5]) { const i = PR.findIndex((q) => q[0] === r), n = PR[i + 1]; X.push(k && n ? r + (n[0] - r) * k : r); } const xs = [...new Set(X)].sort((a, b) => a - b), cols = [...xs.slice(1).reverse().map((v) => -v), ...xs], P = [], U = [], I = [], nr = rows + 1;
    cols.forEach((x) => { for (let j = 0; j <= rows; j++) { P.push(0, 0, 0); U.push(x, j / rows); } }); for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < rows; j++) { const a = i * nr + j; I.push(a, a + nr, a + 1, a + 1, a + nr, a + nr + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('hh', new T.BufferAttribute(new Float32Array(U.length / 2), 1)); g.setIndex(I);
    const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { hz: { value: new T.Color('#9cc7e8') }, lit: { value: 0.85 }, km: { value: 25 }, az: { value: 0 }, snow: { value: 2500 }, dry: { value: 0 }, clear: { value: 1 }, warm: { value: 0 } },
      vertexShader: 'attribute float hh; varying vec2 vU; varying float vH; void main(){ vU = uv; vH = hh; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `uniform vec3 hz; uniform float lit, km, az, snow, dry, clear, warm; varying vec2 vU; varying float vH;
        float h1( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h1( i ), h1( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h1( i + vec2( 0.0, 1.0 ) ), h1( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
        float rOf( float h ) { float t = clamp( ( 3730.0 - h ) / 3730.0, 0.0, 1.0 ); return 0.42 + t * 2.7 + pow( t, 3.2 ) * 17.0; }
        void main() {
          float r = max( rOf( vH ), abs( vU.x ) + 0.02 ), f = asin( clamp( vU.x / r, -1.0, 1.0 ) ), th = az - f; /* 斜面の方角（見る側をまん中に） */
          float gu = n2( vec2( th * 17.0, vH / 2600.0 ) ) * 0.55 + n2( vec2( th * 39.0 + 7.0, vH / 1500.0 ) ) * 0.30 + n2( vec2( th * 90.0, vH / 700.0 ) ) * 0.15; /* 頂上から下る沢すじ */
          float sun = 0.76 + 0.34 * sin( f + 0.35 ) + ( gu - 0.5 ) * 0.55; /* 片がわに影 */
          vec3 rock = mix( vec3( 0.235, 0.205, 0.195 ), vec3( 0.300, 0.225, 0.190 ), n2( vec2( th * 11.0, 3.0 ) ) ), wood = mix( vec3( 0.090, 0.150, 0.095 ), vec3( 0.150, 0.140, 0.090 ), dry );
          float tl = 2350.0 + ( gu - 0.5 ) * 700.0; vec3 c = mix( wood * ( 0.8 + 0.4 * n2( vec2( th * 60.0, vH / 160.0 ) ) ), rock, smoothstep( tl - 180.0, tl + 180.0, vH ) );
          { vec2 q = vec2( ( th - 2.62 ) * r / 0.55, ( vH - 2560.0 ) / 260.0 ); float k = dot( q, q ); c *= 1.0 - 0.45 * ( 1.0 - smoothstep( 0.55, 1.15, k ) ); sun -= 0.20 * ( 1.0 - smoothstep( 0.1, 1.3, k ) ); } /* 宝永火口（南東の中腹） */
          float sl = snow + ( gu - 0.5 ) * 1500.0 + ( n2( vec2( th * 150.0, vH / 260.0 ) ) - 0.5 ) * 260.0 + 120.0 * cos( th - 3.2 ); float s = smoothstep( sl - 90.0, sl + 190.0, vH ); c = mix( c, mix( vec3( 0.40, 0.53, 0.74 ), vec3( 0.98, 0.98, 0.99 ), smoothstep( 0.42, 0.98, sun ) ), s * ( 0.97 - 0.42 * smoothstep( 0.52, 0.70, gu ) * ( 1.0 - smoothstep( snow + 500.0, 3500.0, vH ) ) ) );
          c *= sun * lit * mix( vec3( 1.0 ), vec3( 1.25, 0.86, 0.72 ), warm * 0.6 );
          float low = 1.0 - clamp( vH / 3700.0, 0.0, 1.0 ), k = 1.0 - exp( - km / 75.0 * ( 0.40 + 1.25 * low * low ) ); k = max( k, 1.0 - clear );
          c = mix( c, hz * mix( vec3( 0.55, 0.66, 0.78 ), vec3( 0.95, 0.98, 1.0 ), clamp( ( km - 15.0 ) / 95.0, 0.0, 1.0 ) ), k );
          gl_FragColor = vec4( c, 1.0 );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })); m.userData.keep = true; m.renderOrder = -2; m.frustumCulled = false; m.material.toneMapped = false; m.userData.cols = cols; m.userData.rows = rows; return m; };
  // 富士山のうしろだけ雲をうすくする。白い雪が白い雲にとけて、形が分からなかった
  const makeHalo = () => { const g = new T.BufferGeometry(), P = [], A = [], I = [], n = 24; for (let i = 0; i <= n; i++) for (let j = 0; j <= 8; j++) { P.push(0, 0, 0); A.push(i / n * 2 - 1, j / 8); } for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j; I.push(a, a + 9, a + 1, a + 1, a + 9, a + 10); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(A), 2)); g.setIndex(I);
    const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { hz: { value: new T.Color() }, k: { value: 0.8 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `uniform vec3 hz; uniform float k; varying vec2 vU; void main() { float r = length( vec2( vU.x, max( 0.0, vU.y ) ) ); gl_FragColor = vec4( hz * vec3( 0.86, 0.94, 1.03 ), k * ( 1.0 - smoothstep( 0.38, 1.0, r ) ) );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` })); m.userData.keep = true; m.renderOrder = -3; m.frustumCulled = false; m.material.toneMapped = false; return m; };
  // e＝いちばん遠い山なみの輪。beta＝世界のx軸の方角(度)、wx＝空もよう（3＝どんより）
  const update = (e, lat, lon, elev, beta, wx) => { if (!e || beta == null) return; const { d, b } = rel(lat, lon), S = season(), max = S === 'winter' ? 125 : S === 'summer' ? 70 : 100, on = d > 9 && d < max && !(wx === 3 && d > 14); if (!on) { if (e.fuji) e.fuji.visible = false; return; }
    let m = e.fuji; if (!m) { m = e.fuji = make(); e.m.add(m); m.add(m.userData.halo = makeHalo()); } m.visible = true; const c = b - beta * Math.PI / 180, { cols, rows } = m.userData, P = m.geometry.attributes.position, HH = m.geometry.attributes.hh, eye = Math.max(3, elev || 0) + 4, key = `${lat.toFixed(3)}|${lon.toFixed(3)}|${beta.toFixed(1)}`;
    if (m.userData.key !== key) { m.userData.key = key; cols.forEach((x, i) => { const a = c + Math.atan2(x, d), h = prof(Math.abs(x)) + (Math.abs(x) < 0.5 ? 26 * Math.sin(x * 19 + 1) : 0), w = RF, k = Math.hypot(1, x / d); for (let j = 0; j <= rows; j++) { const q = h * j / rows, y = j === 0 ? -3 : Math.max(-3 + j * 0.01, tanAt(q, d, eye) / k * w), n = i * (rows + 1) + j; P.setXYZ(n, Math.cos(a) * w, y, Math.sin(a) * w); HH.setX(n, q); } }); P.needsUpdate = HH.needsUpdate = true; const HP = m.userData.halo.geometry.attributes.position, top = Math.max(6, tanAt(3730, d, eye) * RF), wA = Math.max(0.22, Math.atan2(17, d)); for (let i = 0; i <= 24; i++) for (let j = 0; j <= 8; j++) { const a = c + (i / 12 - 1) * wA; HP.setXYZ(i * 9 + j, Math.cos(a) * 208, -2 + j / 8 * (top * 2.3 + 2), Math.sin(a) * 208); } HP.needsUpdate = true; }
    const u = m.material.uniforms; u.km.value = d; u.az.value = b + Math.PI; /* 見えている側の斜面の方角（北から時計まわり） */ u.snow.value = { winter: 1750, spring: 2350, summer: 9000, autumn: 3250 }[S]; u.dry.value = S === 'winter' ? 0.9 : S === 'autumn' ? 0.45 : 0; m.userData.halo.material.uniforms.k.value = wx === 2 ? 0.45 : 0.82; u.clear.value = wx === 2 ? 0.62 : S === 'summer' ? 0.75 : 1; paint(e); };
  const paint = (e) => { if (!e.fuji) return; const u = e.fuji.material.uniforms; if (e.haze) { u.hz.value.copy(e.haze); e.fuji.userData.halo.material.uniforms.hz.value.copy(e.haze); } if (e.lit != null) u.lit.value = e.lit * 1.12; u.warm.value = e.dusk || 0; };
  // 標高のあらい表を使う小駅のための版。富士山のすそに当たる点は低くする
  const low = (la, lo, h, e0) => { const { d } = rel(la, lo); if (d > 20) return h; const p = prof(d); return h > p * 1.7 + 250 ? h : Math.min(h, e0 + 60 + p * 0.12); };
  return { update, paint, mask, low, rel };
};
