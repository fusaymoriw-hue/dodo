// 連絡船から見える空・海・島と山（v15.78f224）。ferry_walk3d.js が使う。
// 地形は ferry_dem.js（国土地理院の標高タイルを加工）。船は動かさず、まわりの土地と海を動かす。
// 船の座標：x＝へさきの向き、z＝右舷。土地の座標：X＝東、Z＝南（m）。遠くの場面は、船とは別の奥行きで先に描く。
(() => {
  'use strict';
  const EARTH = 1.48e7; // 地球の丸み（空気の曲がりをふくめた半径の2倍）。遠い島のすそが水平線にかくれる
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rng = (seed) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

  // ---------- 高さの格子 ----------
  const decoded = {};
  const gridsOf = (key) => { if (decoded[key]) return decoded[key]; const D = window.JNR_FERRY_DEM && window.JNR_FERRY_DEM[key]; if (!D) return null;
    const H = new Float32Array(256); for (let q = 2; q < 256; q++) H[q] = Math.max(1.2, ((q - 1) / 254) ** 2 * 2200); H[0] = -6; H[1] = -3;
    const gs = D.g.map(([x0, y0, step, nx, ny, b64]) => { const s = atob(b64), h = new Float32Array(nx * ny).fill(-6); let o = 0;
      for (let i = 0; i < s.length && o < h.length; i++) { const q = s.charCodeAt(i); if (q) h[o++] = H[q]; else o += s.charCodeAt(++i); }
      return { x0, y0, step, nx, ny, h, x1: x0 + step * (nx - 1), y1: y0 + step * (ny - 1) }; }).sort((a, b) => a.step - b.step); // 細かい順
    return (decoded[key] = { gs, p: D.p, o: D.o }); };
  const inG = (g, x, y, m) => x >= g.x0 + m && x <= g.x1 - m && y >= g.y0 + m && y <= g.y1 - m;
  const sample = (g, x, y) => { const u = (x - g.x0) / g.step, v = (y - g.y0) / g.step, i = Math.max(0, Math.min(g.nx - 2, Math.floor(u))), j = Math.max(0, Math.min(g.ny - 2, Math.floor(v))), a = u - i, b = v - j, k = j * g.nx + i, h = g.h; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + g.nx] * (1 - a) + h[k + g.nx + 1] * a) * b; };
  const heightAt = (E, x, y) => { for (const g of E.gs) if (inG(g, x, y, 0)) return sample(g, x, y); return -6; };

  // ---------- 航路 ----------
  const pathOf = (E, rev) => { const P = rev ? E.p.slice().reverse() : E.p, S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const len = S[S.length - 1], at = (s) => { s = Math.max(0, Math.min(len, s)); let i = 1; while (i < P.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / Math.max(1e-6, S[i] - S[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
    const w = Math.min(600, len * 0.09); // かじをゆっくり切る
    const pose = (f) => { const s = f * len, a = at(s - w), b = at(s + w), m = at(s); return { x: m[0], y: m[1], th: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
    return { len, pose }; };

  // ---------- もようの絵 ----------
  let WT = null, NT = null;
  // 波：くり返しのつながる正弦波を重ね、R・G＝かたむき、B＝高さ
  const waveTex = (T) => { if (WT) return WT; const N = 256, r = rng(4649), W = []; for (let i = 0; i < 46; i++) { const k = 2 + Math.pow(r(), 1.7) * 34, a = (r() + r() - 1) * 1.7 + 0.5; W.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), r() * 6.283, 1 / Math.pow(k, 1.15)]); }
    const h = new Float32Array(N * N), gx = new Float32Array(N * N), gy = new Float32Array(N * N); let m = 0, mg = 0; const TP = 2 * Math.PI / N;
    for (const [a, b, p, A] of W) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const t = (a * x + b * y) * TP + p, i = y * N + x, s = Math.sin(t), c = Math.cos(t); h[i] += A * s; gx[i] += A * a * c; gy[i] += A * b * c; }
    for (let i = 0; i < N * N; i++) { m = Math.max(m, Math.abs(h[i])); mg = Math.max(mg, Math.abs(gx[i]), Math.abs(gy[i])); }
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), I = g.createImageData(N, N), D = I.data; for (let i = 0; i < N * N; i++) { D[i * 4] = 127.5 + gx[i] / mg * 127; D[i * 4 + 1] = 127.5 + gy[i] / mg * 127; D[i * 4 + 2] = 127.5 + h[i] / m * 127; D[i * 4 + 3] = 255; } g.putImageData(I, 0, 0);
    WT = new T.CanvasTexture(c); WT.wrapS = WT.wrapT = T.RepeatWrapping; WT.anisotropy = 8; WT.flipY = false; return WT; };
  // 木立・あわのむら：なめらかな乱数を4段かさねる（R＝細かい、G＝大きい、B＝ひび割れ形）
  const noiseTex = (T) => { if (NT) return NT; const N = 256, r = rng(1981), layer = (n) => { const v = new Float32Array(n * n); for (let i = 0; i < v.length; i++) v[i] = r(); return (x, y) => { const u = x / N * n, w = y / N * n, i = Math.floor(u), j = Math.floor(w), a = smooth(0, 1, u - i), b = smooth(0, 1, w - j), q = (p, s) => v[(s % n) * n + (p % n)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
    const L = [8, 16, 32, 64, 128].map(layer), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), I = g.createImageData(N, N), D = I.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = L.map((f) => f(x, y)), i = (y * N + x) * 4; D[i] = 255 * (v[2] * 0.25 + v[3] * 0.35 + v[4] * 0.4); D[i + 1] = 255 * (v[0] * 0.5 + v[1] * 0.3 + v[2] * 0.2); D[i + 2] = 255 * (1 - Math.min(1, (Math.abs(v[2] - 0.5) + Math.abs(v[3] - 0.5) * 0.7 + Math.abs(v[4] - 0.5) * 0.4) * 2.2)); D[i + 3] = 255; }
    g.putImageData(I, 0, 0); NT = new T.CanvasTexture(c); NT.wrapS = NT.wrapT = T.RepeatWrapping; NT.anisotropy = 4; NT.flipY = false; return NT; };

  // ---------- 材質 ----------
  const HAZE = `uniform vec3 uHor, uTop; uniform float uHaze, uLit; vec3 haze(vec3 c, float d){ float k = 1.0 - exp(-pow(d / uHaze, 1.15)); return mix(c, mix(uHor, uTop, 0.22) * mix(1.0, 0.93, 1.0 - k), k); }`;
  const landMat = (T, U) => new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide,
    vertexShader: `attribute vec3 col; attribute float tree; varying vec3 vC, vN; varying vec2 vP; varying float vT, vD, vH; void main(){ vC = col; vT = tree; vN = normal; vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); float d = length(w.xz - cameraPosition.xz); vD = d; w.y -= d * d / ${EARTH.toExponential()}; vH = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uNz; uniform vec3 uSunW, uSunC, uAmb; ${HAZE} varying vec3 vC, vN; varying vec2 vP; varying float vT, vD, vH;
      void main(){ if (vH < 0.12) discard; vec3 n = normalize(vN); vec3 c = vC;
        vec4 a = texture2D(uNz, vP / 190.0), b = texture2D(uNz, vP / 1130.0), e = texture2D(uNz, vP / 47.0); float near = 1.0 - smoothstep(900.0, 5000.0, vD);
        float sh = 1.0 - smoothstep(0.75, 1.3 + (a.r - 0.5) * 0.5, vH + vD * vD / 1.48e7); c = mix(c, vec3(0.40, 0.35, 0.255), sh * 0.7 * step(0.05, vT)); /* 岸の岩と砂 */
        float t = (a.r - 0.5) * 1.1 + (b.g - 0.5) * 0.7 + (e.r - 0.5) * 0.8 * near; c *= 1.0 + t * mix(0.28, 1.0, vT);
        n = normalize(n + vec3(a.g - 0.5, 0.0, a.r - 0.5) * (0.5 * vT + 0.1) + vec3(e.r - 0.5, 0.0, e.g - 0.5) * 0.7 * near * vT);
        float s = max(0.0, dot(n, uSunW)); c *= uAmb * (0.72 + 0.28 * n.y) + uSunC * s;
        gl_FragColor = vec4(haze(c, vD), 1.0);
        #include <colorspace_fragment>
      }` });
  const lampMat = (T, U) => new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: 2,
    vertexShader: `attribute vec3 ctr; attribute float tone; varying float vD, vT; void main(){ vT = tone; vec4 w = modelMatrix * vec4(ctr, 1.0); float d = length(w.xyz - cameraPosition); vD = d; w.xyz += (position - ctr) * max(1.0, d / 800.0); float q = length(w.xz - cameraPosition.xz); w.y -= q * q / ${EARTH.toExponential()}; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uLamp; varying float vD, vT; void main(){ gl_FragColor = vec4(mix(vec3(0.95, 0.50, 0.18), vec3(0.75, 0.78, 0.72), step(0.72, vT)) * (0.45 + 0.75 * vT) * uLamp * exp(-vD / 16000.0), 1.0);
        #include <colorspace_fragment>
      }` });
  const seaMat = (T, U) => new T.ShaderMaterial({ uniforms: U,
    vertexShader: 'varying vec3 vL; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vL = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uWv, uNz; uniform vec2 uOff[4]; uniform vec2 uRot; uniform vec3 uDeep, uSun, uSunG; uniform vec4 uShip; uniform float uT, uGo, uRough, uFoam; ${HAZE} varying vec3 vL;
      vec2 wv(vec2 w, vec2 o, float s, float a){ float c = cos(a), q = sin(a); vec2 p = (w + o) / s; return (texture2D(uWv, vec2(c * p.x - q * p.y, q * p.x + c * p.y)).xy - 0.5) * 2.0 * mat2(c, -q, q, c); }
      void main(){ vec2 l = vL.xz; vec2 w = vec2(uRot.x * l.x - uRot.y * l.y, uRot.y * l.x + uRot.x * l.y); /* 船の向き→方位 */
        vec3 vv = cameraPosition - vL; float d = length(vv); vec3 V = vv / d;
        vec2 s = wv(w, uOff[0], 97.0, 0.0) * 0.30 + wv(w, uOff[1], 31.0, 0.0) * 0.30 + wv(w, uOff[2], 11.0, 0.0) * 0.36 * (1.0 - smoothstep(60.0, 420.0, d));
        vec2 big = wv(w, uOff[3], 640.0, 0.0); s += big * 0.10;
        s *= uRough; vec2 sl = vec2(uRot.x * s.x + uRot.y * s.y, -uRot.y * s.x + uRot.x * s.y); vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y));
        float c = max(0.0, dot(N, V)); c = mix(max(c, 0.03), 0.30 + 0.10 * big.x + 0.16 * (sl.x + sl.y), smoothstep(120.0, 2200.0, d)); float F = 0.025 + 0.975 * pow(1.0 - clamp(c, 0.0, 1.0), 5.0);
        vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 sky = mix(mix(uHor, uTop, 0.30) * 0.92, uTop, smoothstep(0.0, 0.62, R.y));
        vec4 nb = texture2D(uNz, (w + uOff[3]) / 640.0); float up = clamp(0.5 + s.x * 0.9 + s.y * 0.5, 0.0, 1.0);
        vec3 col = uDeep * (0.78 + 0.34 * up + (nb.g - 0.5) * 0.35); col = mix(col, sky, F);
        vec3 Hf = normalize(uSun + V); float g = pow(max(0.0, dot(N, Hf)), mix(420.0, 60.0, smoothstep(50.0, 2500.0, d))); col += uSunG * g * mix(2.2, 0.5, smoothstep(100.0, 3000.0, d));
        // あわ：船の横・へさきの波・うしろの航跡
        float az = abs(l.y), hb = uShip.z * 0.5, bk = uShip.x - l.x, fr = uShip.y + uShip.z * 0.5 - l.x; vec2 fp = w + uOff[2]; float fz = texture2D(uNz, fp / 11.0).b * 0.62 + texture2D(uNz, fp / 2.75).b * 0.5 + (texture2D(uNz, fp / 44.0).g - 0.5) * 0.5;
        float bp = max(0.0, bk), fp0 = max(0.0, fr), lace = texture2D(uNz, vec2(fp.x, fp.y) / 5.5).b * 0.55 + texture2D(uNz, fp / 22.0).b * 0.45, big2 = texture2D(uNz, fp / 44.0).g;
        float side = (1.0 - smoothstep(0.2, 2.6, az - hb)) * step(0.0, fr) * step(bk, 0.0);
        float ww = hb * (0.80 + 0.10 * big2) + bp * 0.035 + (big2 - 0.5) * min(5.0, bp * 0.05), wk = step(0.0, bk) * (1.0 - smoothstep(ww * 0.72, ww * 1.12, az));
        float core = wk * exp(-bp / (uShip.w * 0.42)), tail = wk * exp(-bp / (uShip.w * 2.6)); // 船尾のすぐ後ろの白い泡と、ちぎれながら残る泡
        float vz = hb * 0.9 + bp * 0.21, vv2 = step(0.0, bk) * (1.0 - smoothstep(0.0, 0.7 + bp * 0.028, abs(az - vz))) * exp(-bp / (uShip.w * 2.2)); // V字の引き波
        float arm = hb + fp0 * 0.30, ab = (1.0 - smoothstep(0.0, 1.2 + fp0 * 0.022, abs(az - arm))) * step(0.0, fr) * exp(-fp0 / (uShip.w * 1.1));
        float foam = max(core * smoothstep(0.30, 0.75, fz * 0.7 + core * 0.62), max(tail * smoothstep(0.50, 0.92, lace * 0.75 + tail * 0.42), max(side * smoothstep(0.35, 0.8, fz * 0.8 + side * 0.25), (ab * 0.9 + vv2 * 0.55) * smoothstep(0.42, 0.85, lace + 0.12))));
        col *= 1.0 + uGo * vv2 * 0.35 * (s.x + s.y + 0.3); col = mix(col, mix(uDeep * 1.35, uHor, 0.16), uGo * wk * 0.55 * exp(-bp / (uShip.w * 5.0))); // 航跡の中はうすく明るく、遠くで消える
        float cap = smoothstep(0.80, 0.98, texture2D(uNz, (w + uOff[1]) / 31.0 + s * 0.05).b * (0.72 + 0.5 * nb.g)) * uFoam * (1.0 - smoothstep(200.0, 1400.0, d));
        col = mix(col, (uHor * 0.42 + vec3(0.52)) * uLit, clamp(foam * uGo + cap, 0.0, 0.88));
        float k = 1.0 - exp(-pow(d / (uHaze * 0.55), 1.2)); col = mix(col, mix(uHor, uTop, 0.12), k * 0.94);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }` });

  // 海の円板：足もとほど細かい輪（大きな四角1枚だと、手前の位置の計算があらくなって波が消えた）
  const discGeo = (T) => { const N = 48, Rr = [3, 8, 20, 50, 120, 300, 800, 2200, 6000, 16000, 45000, 120000], P = [0, 0, 0], I = []; Rr.forEach((r, k) => { for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; P.push(Math.cos(a) * r, 0, -Math.sin(a) * r); const n = (i + 1) % N, o = 1 + k * N, q = o - N; if (!k) I.push(0, o + i, o + n); else I.push(q + i, o + i, o + n, q + i, o + n, q + n); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(I), 1)); return g; };

  // ---------- 島と山 ----------
  const PAL = { autumn: { f: ['#37492a', '#4c5227', '#6a5a2c'], low: '#8a8250', town: '#9a968a' }, winter: { f: ['#34432f', '#51503a', '#5d5644'], low: '#8d8260', town: '#98958c' }, spring: { f: ['#3d5a2e', '#587238', '#7a8c4c'], low: '#7c9150', town: '#9a988c' }, summer: { f: ['#2c4f2a', '#365c2c', '#416a30'], low: '#5f8440', town: '#96968a' } };
  const buildLand = (T, E, mat, season, cold, ports) => { const g = new T.Group(), P = PAL[season] || PAL.autumn, C = (h) => new T.Color(h), F = P.f.map(C), low = C(P.low), town = C(P.town), rock = C('#8a8272'), yard = C('#8f8b80'), snow = C('#e9eef4'), snF = C('#8f9aa0'), c = new T.Color(), r = rng(77);
    E.gs.forEach((G, gi) => { const { x0, y0, step, nx, ny, h } = G, fine = E.gs.slice(0, gi), H = (i, j) => h[Math.max(0, Math.min(ny - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))], CH = 48;
      for (let cj = 0; cj < ny - 1; cj += CH) for (let ci = 0; ci < nx - 1; ci += CH) { const i1 = Math.min(nx - 1, ci + CH), j1 = Math.min(ny - 1, cj + CH), id = new Map(), pos = [], nor = [], col = [], tr = [], ix = [];
        const v = (i, j) => { const k = j * nx + i; let n = id.get(k); if (n != null) return n; n = id.size; id.set(k, n); const y = H(i, j), sx = (Math.max(0, H(i + 1, j)) - Math.max(0, H(i - 1, j))) / (2 * step), sy = (Math.max(0, H(i, j + 1)) - Math.max(0, H(i, j - 1))) / (2 * step), sl = Math.hypot(sx, sy), q = 1.7, L = Math.hypot(sx * q, sy * q, 1);
          pos.push(x0 + i * step, y, -(y0 + j * step)); nor.push(-sx * q / L, 1 / L, sy * q / L);
          const big = Math.sin((x0 + i * step) * 0.0021) * Math.sin((y0 + j * step) * 0.0017 + 1.3) * 0.5 + 0.5, n0 = r(); c.copy(F[0]).lerp(F[1], 0.25 + big * 0.45).lerp(F[2], Math.pow(n0, 2) * 0.55);
          let t = 1; const flat = (1 - smooth(0.03, 0.12, sl)) * (1 - smooth(25, 70, y)); if (flat > 0) { c.lerp(n0 < 0.5 ? low : town, flat * (0.45 + n0 * 0.45)); t = 1 - flat * 0.8; }
          if (sl > 0.62) c.lerp(rock, Math.min(0.5, (sl - 0.62) * 1.4));
          const pd = Math.min(...ports.map((q) => Math.hypot(x0 + i * step - q[0], y0 + j * step - q[1]) / q[2])); if (pd < 1 && y < 9 && y > 0) { c.lerp(yard, (1 - pd * pd) * 0.85); t = 0.05; } // 港のまわりは舗装した地面
          const sn = season === 'winter' ? (cold ? 1 : smooth(650, 1300, y)) : (season === 'spring' || season === 'autumn') ? smooth(cold ? 900 : 1700, cold ? 1500 : 2300, y) * (season === 'autumn' ? 0.35 : 0.9) : 0;
          if (sn > 0) { const open = Math.max(flat, y > 900 ? 0.75 : 0, y < 3 ? 0.3 : 0); c.lerp(open > 0.4 ? snow : snF, sn * (0.35 + 0.6 * open)); t *= 1 - 0.5 * sn * open; }
          col.push(c.r, c.g, c.b); tr.push(t); return n; };
        for (let j = cj; j < j1; j++) for (let i = ci; i < i1; i++) { const a = H(i, j), b = H(i + 1, j), d = H(i, j + 1), e = H(i + 1, j + 1); if (a <= 0 && b <= 0 && d <= 0 && e <= 0) continue; const X = x0 + i * step, Y = y0 + j * step; if (fine.some((f) => inG(f, X, Y, step * 0.5) && inG(f, X + step, Y + step, step * 0.5))) continue;
          const A = v(i, j), B = v(i + 1, j), D = v(i, j + 1), Q = v(i + 1, j + 1); if (Math.abs(a - e) < Math.abs(b - d)) ix.push(A, B, Q, A, Q, D); else ix.push(A, B, D, B, Q, D); }
        if (!ix.length) continue; const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); geo.setAttribute('col', new T.BufferAttribute(new Float32Array(col), 3)); geo.setAttribute('tree', new T.BufferAttribute(new Float32Array(tr), 1)); geo.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1)); geo.computeBoundingSphere(); g.add(new T.Mesh(geo, mat)); } });
    return g; };

  // ---------- 港町 ----------（どの家がどこかは作ったもの。平らで低い岸の近くだけに置く）
  const TOWN = { 函館: 620, 青森: 620, 高松: 620, 宇野: 260, 仁方: 130, 堀江: 150, 宮島口: 170, 宮島: 110 };
  const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]];
  const buildTown = (T, E, list, mat, lmat, seed, cold) => { const pos = [], nor = [], col = [], tr = [], ix = [], LP = [], LC = [], LT = [], LI = [], r = rng(seed), c = new T.Color(), WALL = ['#d5cfbf', '#c9c3b4', '#b7b2a6', '#dcd9cf', '#a99f8c', '#8f8a80'], ROOF = cold ? ['#7a4038', '#3f5a78', '#5b5f63', '#8a4a34'] : ['#4e5358', '#5c5f62', '#6f4a3c', '#46505c'];
    const quad = (p, n, hex, k) => { const o = pos.length / 3; p.forEach((q) => { pos.push(q[0], q[1], q[2]); nor.push(n[0], n[1], n[2]); c.set(hex).multiplyScalar(k); col.push(c.r, c.g, c.b); tr.push(0); }); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const place = (x, y, h0, w, d, h, a, flat) => { const ca = Math.cos(a), sa = Math.sin(a), V = (u, v, t) => [x + ca * u - sa * v, h0 + t, -(y + sa * u + ca * v)], N = (u, v) => [ca * u - sa * v, 0, -(sa * u + ca * v)], W = w / 2, D = d / 2, hx = WALL[Math.floor(r() * WALL.length)], rf = flat ? '#8d8d88' : ROOF[Math.floor(r() * ROOF.length)];
      const fl = Math.max(1, Math.round(h / 3.2)), wall = (A, B, n, len) => { const P0 = (t, z) => [A[0] + (B[0] - A[0]) * t, h0 + z, A[2] + (B[2] - A[2]) * t]; quad([P0(0, -6), P0(1, -6), P0(1, h), P0(0, h)], n, hx, 1); // 窓は階ごとの暗い帯
        const nx = n[0] * 0.12, nz = n[2] * 0.12, m = Math.max(1, Math.floor(len / 6)); for (let f = 0; f < fl; f++) for (let i = 0; i < m; i++) { const t0 = (i + 0.2) / m, t1 = (i + 0.78) / m, z = f * h / fl + h / fl * 0.32, q = [P0(t0, z), P0(t1, z), P0(t1, z + h / fl * 0.42), P0(t0, z + h / fl * 0.42)].map((v) => [v[0] + nx, v[1], v[2] + nz]); quad(q, n, '#3b444c', 1);
          if (r() < (fl > 3 ? 0.26 : 0.2)) { const tone = Math.pow(r(), 1.6), o = LP.length / 3, cx = (q[0][0] + q[2][0]) / 2 + nx * 3, cy = (q[0][1] + q[2][1]) / 2, cz = (q[0][2] + q[2][2]) / 2 + nz * 3; for (const [ax, ay, az] of [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) { LP.push(cx + ax * 0.9, cy + ay * 0.8, cz + az * 0.9); LC.push(cx, cy, cz); LT.push(tone); } LI.push(o, o + 1, o + 4, o + 1, o + 2, o + 4, o + 2, o + 3, o + 4, o + 3, o, o + 4, o + 1, o, o + 5, o + 2, o + 1, o + 5, o + 3, o + 2, o + 5, o, o + 3, o + 5); } } };
      const p1 = V(-W, -D, 0), p2 = V(W, -D, 0), p3 = V(W, D, 0), p4 = V(-W, D, 0); wall(p1, p2, N(0, -1), w); wall(p2, p3, N(1, 0), d); wall(p3, p4, N(0, 1), w); wall(p4, p1, N(-1, 0), d);
      if (flat) quad([V(-W, -D, h), V(W, -D, h), V(W, D, h), V(-W, D, h)], [0, 1, 0], rf, 1);
      else { const e = 0.6, rh = Math.min(w, d) * 0.3, R0 = V(-W - e, 0, h + rh), R1 = V(W + e, 0, h + rh), n1 = N(0, -0.5), n2 = N(0, 0.5); n1[1] = n2[1] = 0.86; quad([V(-W - e, -D - e, h - 0.2), V(W + e, -D - e, h - 0.2), R1, R0], n1, rf, 1); quad([V(W + e, D + e, h - 0.2), V(-W - e, D + e, h - 0.2), R0, R1], n2, rf, 1); for (const s of [-1, 1]) { const o = pos.length / 3, n = N(s, 0); [V(s * W, -D, h), V(s * W, D, h), V(s * W, 0, h + rh)].forEach((q) => { pos.push(...q); nor.push(...n); c.set(hx); col.push(c.r, c.g, c.b); tr.push(0); }); ix.push(o, o + 1, o + 2); } } };
    for (const { hub, x: px, y: py } of list) { const n = TOWN[hub] || 120, bigC = n > 500, R0 = bigC ? 2600 : 1300; let k = 0;
      for (let q = 0; q < n * 14 && k < n; q++) { const a = r() * 6.283, rr = Math.pow(r(), 0.75) * R0, x = px + Math.cos(a) * rr, y = py + Math.sin(a) * rr, h0 = heightAt(E, x, y); if (h0 < 1.25 || h0 > 32) continue; const e = 60, sl = Math.max(Math.abs(heightAt(E, x + e, y) - heightAt(E, x - e, y)), Math.abs(heightAt(E, x, y + e) - heightAt(E, x, y - e))) / (2 * e); if (sl > 0.14 || heightAt(E, x + 25, y) < 1 || heightAt(E, x - 25, y) < 1 || heightAt(E, x, y + 25) < 1 || heightAt(E, x, y - 25) < 1) continue;
        const u = r(), wh = rr < R0 * 0.5 && u > 0.86, bl = u < (bigC ? 0.2 : 0.07); if (wh) place(x, y, h0, 26 + r() * 26, 16 + r() * 8, 6 + r() * 3, r() * 3, false); else if (bl) place(x, y, h0, 14 + r() * 16, 11 + r() * 7, 9.6 + Math.floor(r() * (bigC ? 6 : 2)) * 3.2, r() * 3, true); else place(x, y, h0, 9 + r() * 6, 7 + r() * 3, r() < 0.75 ? 5.6 : 3.4, r() * 3, false); k++; } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); geo.setAttribute('col', new T.BufferAttribute(new Float32Array(col), 3)); geo.setAttribute('tree', new T.BufferAttribute(new Float32Array(tr), 1)); geo.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1));
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(LP), 3)); lg.setAttribute('ctr', new T.BufferAttribute(new Float32Array(LC), 3)); lg.setAttribute('tone', new T.BufferAttribute(new Float32Array(LT), 1)); lg.setIndex(new T.BufferAttribute(new Uint32Array(LI), 1));
    const m = new T.Mesh(geo, mat), l = new T.Mesh(lg, lmat); m.frustumCulled = l.frustumCulled = false; const g = new T.Group(); g.add(m, l); g.userData.lamps = l; return g; };

  // ---------- 組み立て ----------
  // o＝{T, sora（駅ウォークの空の部品）, from, to, R（船の大きさ）, U（船の形の寸法）, pier(sign)＝桟橋の形を作る関数}
  const create = (o) => { const { T, sora, R, U } = o, KEY = [`${o.from}|${o.to}`, `${o.to}|${o.from}`], DEM = window.JNR_FERRY_DEM || {}, key = KEY.find((q) => DEM[q]); if (!key || !sora) return null;
    const E = gridsOf(key), path = pathOf(E, key !== KEY[0]), season = sora.season(), cold = key === '青森|函館';
    const far = new T.Scene(), v3 = () => ({ value: new T.Vector3() }), cl = () => ({ value: new T.Color() }), nz = { value: noiseTex(T) };
    const SH = { uHor: cl(), uTop: cl(), uHaze: { value: 26000 }, uLit: { value: 1 }, uNz: nz }, UL = Object.assign({ uSunW: v3(), uSunC: cl(), uAmb: cl() }, SH);
    const US = Object.assign({ uWv: { value: waveTex(T) }, uOff: { value: [new T.Vector2(), new T.Vector2(), new T.Vector2(), new T.Vector2()] }, uRot: { value: new T.Vector2(1, 0) }, uDeep: cl(), uSun: v3(), uSunG: cl(), uShip: { value: { x: U.xs, y: U.xb, z: R.B, w: R.L } }, uT: { value: 0 }, uGo: { value: 0 }, uRough: { value: 1 }, uFoam: { value: 0 } }, SH);
    US.uShip.value = [U.xs, U.xb, R.B, R.L];
    const mL = landMat(T, UL), mS = seaMat(T, US), uLamp = { value: 0 }, mP = lampMat(T, { uLamp });
    const land = new T.Group(); far.add(land); const a = path.pose(0), b = path.pose(1), PR = R.L > 60 ? 900 : 350;
    // 船だまり：格子があらくて岸が船の下に入る所は、海に掘っておく
    if (window.__FERRY_MINATO && window.__FERRY_FUNE) for (const [P, sg] of [[a, 1], [b, -1]]) for (const G of E.gs) { const wd = R.L > 60 ? 110 : 42; if (G.step > 250) continue; for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) { const X = G.x0 + i * G.step - P.x, Y = G.y0 + j * G.step - P.y; if (Math.abs(X) > 400 || Math.abs(Y) > 400) continue; const u = (X * Math.cos(P.th) + Y * Math.sin(P.th)) * sg, w = X * Math.sin(P.th) - Y * Math.cos(P.th); if (u > -R.L / 2 - 8 && u < R.L * 1.3 && Math.abs(w) < wd + G.step * 0.4 && G.h[j * G.nx + i] > -3) G.h[j * G.nx + i] = -3; } }
     land.add(buildLand(T, E, mL, season, cold, [[a.x, a.y, PR], [b.x, b.y, PR]]));
    const town = buildTown(T, E, [{ hub: o.from, x: a.x, y: a.y }, { hub: o.to, x: b.x, y: b.y }], mL, mP, 1981 + key.length * 97, cold); land.add(town);
    // 桟橋：出る港は船尾の後ろ、着く港はへさきの先
    const put = (P, dist, sign) => { const g = o.pier(sign); g.position.set(P.x + Math.cos(P.th) * dist, 0, -(P.y + Math.sin(P.th) * dist)); g.rotation.y = P.th;
      if (window.__FERRY_MINATO && window.__FERRY_FUNE) { const dp = (sd) => { let v = 0; for (const u of [0, 15, 30, 45]) for (const w of [12, 20]) v += heightAt(E, P.x + Math.cos(P.th) * -sign * u + Math.sin(P.th) * sd * w, P.y + Math.sin(P.th) * -sign * u - Math.cos(P.th) * sd * w) > 0 ? 1 : 0; for (let q = 0; q < R.L * 2.2; q += 6) { const e = path.pose(sign < 0 ? q / path.len : 1 - q / path.len), X = e.x - P.x, Y = e.y - P.y, al = Math.abs(X * Math.cos(P.th) + Y * Math.sin(P.th)), la = (X * Math.sin(P.th) - Y * Math.cos(P.th)) * sd; if (la > 3 && al < R.L * 1.7) v += 3; } return v; }; if (dp(1) > dp(-1)) g.scale.z = -1; } // 乗り場は、海が開けていて、船が曲がって出ていくのと反対の横に
      land.add(g); return g; }; const MN = window.__FERRY_MINATO && window.__FERRY_FUNE ? window.__FERRY_MINATO : null, back = MN ? put(a, -R.L / 2 - 5, -1) : put(a, U.xs - 62, -1), front = MN ? put(b, R.L / 2 + 5, 1) : put(b, U.xb + R.B + 42, 1);
    if (MN && key === '宮島口|宮島') { const tq = MN.itsukushima(T); tq.position.set((132.31818 - E.o[1]) * Math.cos(E.o[0] * Math.PI / 180) * 111320, 0, -(34.29738 - E.o[0]) * 110950); land.add(tq); }
    // すれ違う船：反対の便の連絡船、貨物船、漁船、（宇高だけ）ホーバークラフト。どこを走るかは作ったもの
    const fleet = []; if (MN) { const r = rng(4711 + key.length), add = (m, L, B, f) => { m.add(MN.wakeMesh(T, L, B)); land.add(m); fleet.push(Object.assign({ m }, f)); };
      if (R.L > 60 && !R.hover) add(((m) => { [m.userData.lamp, m.userData.lamp2].forEach((l) => l && m.remove(l)); return m; })(window.__FERRY_FUNE.build({ T, R, seed: o.seed2 || 77 })), R.L, R.B, { kind: 'ferry', opp: 1, off: R.big ? 320 : 230 });
      if (key === '宇野|高松') add(MN.boat(T, 'hover', 1), 18, 9, { kind: 'hover', s0: path.len * 0.86, v: -16, off: 150 });
      const n = key === '宮島口|宮島' ? 0 : cold ? 5 : 9; for (let i = 0; i < n; i++) add(MN.boat(T, 'cargo', 11 + i * 7), 64, 10, { kind: 'cargo', s0: path.len * (0.06 + 0.88 * (i + r() * 0.7) / n), v: (r() < 0.5 ? -1 : 1) * (4 + r() * 2.5), off: (r() < 0.5 ? -1 : 1) * (420 + r() * 1500), turn: (r() - 0.5) * 1.6 });
      const nf = path.len < 6000 ? 4 : cold ? 9 : 14; for (let i = 0; i < nf; i++) add(MN.boat(T, 'fish', 5 + i * 3), 12, 3, { kind: 'fish', s0: path.len * (path.len < 6000 ? 0.2 + 0.6 * r() : r()), v: r() < 0.4 ? 0 : (r() < 0.5 ? -1 : 1) * (2 + r() * 2), off: (r() < 0.5 ? -1 : 1) * (path.len < 6000 ? 130 + r() * 260 : 110 + r() * 800), turn: r() * 6 }); }
    const sail = (st) => { for (const q of fleet) { let s, th0, off = q.off; if (q.opp) { s = 1 - st.f; } else s = (((q.s0 + q.v * st.t) % path.len) + path.len) % path.len / path.len; const P = path.pose(s); if (q.opp) { th0 = P.th + Math.PI; } else th0 = P.th + (q.v < 0 ? Math.PI : 0) + (q.turn || 0);
      const x = P.x + Math.sin(P.th) * -off, y = P.y + Math.cos(P.th) * off; const d = Math.hypot(x - st.x, y - st.y); let ok = d < 14000 && d > (q.opp ? 60 : 45); if (q.opp && (st.f < 0.06 || st.f > 0.94)) ok = false; if (ok) for (const [a1, b1] of [[0, 0], [90, 0], [-90, 0], [0, 90], [0, -90]]) if (heightAt(E, x + a1, y + b1) > -0.4) { ok = false; break; }
      q.m.visible = ok; if (!ok) continue; q.m.position.set(x, Math.sin(st.t * 0.7 + q.off) * 0.12 - d * d / EARTH, -y); q.m.rotation.y = th0; const wk = q.m.children[q.m.children.length - 1]; wk.visible = q.opp ? st.go > 0.3 : !!q.v; } };
    const sea = new T.Mesh(discGeo(T), mS); sea.frustumCulled = false; far.add(sea);
    const hemi = new T.HemisphereLight('#ffffff', '#40506a', 1), sun = new T.DirectionalLight('#ffffff', 1); far.add(hemi, sun); far.fog = new T.Fog('#ffffff', 2000, 40000);
    const RR = 60000, dome = new T.Mesh(new T.CylinderGeometry(RR, RR, RR * 260 / 240, 48, 1, true), new T.MeshBasicMaterial({ side: 1, fog: false, toneMapped: false, depthWrite: false, depthTest: false })); dome.renderOrder = -5; dome.frustumCulled = false; far.add(dome);
    const stars = new T.Mesh(new T.CylinderGeometry(RR * 0.98, RR * 0.98, RR / 2, 48, 1, true), new T.MeshBasicMaterial({ side: 1, fog: false, toneMapped: false, depthWrite: false, transparent: true, map: sora.star(), opacity: 0 })); stars.renderOrder = -4; stars.frustumCulled = false; far.add(stars);
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; { const g = gc.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, v] of [[0, 1], [0.03, 1], [0.045, 0.8], [0.12, 0.42], [0.35, 0.12], [1, 0]]) q.addColorStop(p, `rgba(255,255,255,${v})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
    const gt = new T.CanvasTexture(gc); gt.colorSpace = T.SRGBColorSpace; const glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: gt, transparent: true, blending: 2, depthWrite: false, fog: false, toneMapped: false })); glow.renderOrder = -3; glow.frustumCulled = false; far.add(glow);
    const cam2 = new T.PerspectiveCamera(65, 1, 3, 200000), CLK = E.o; let skyKey = '', th = 0;
    const kx = Math.cos(CLK[0] * Math.PI / 180) * 111320, sunv = new T.Vector3();
    // 空と光を、時刻と、いま船がいる所から決める
    const light = (clock, P) => { const Z = sora.at(CLK[0] + P.y / 110950, CLK[1] + P.x / kx, clock), s = Z.s, wx = Math.min(2, Z.wx), k = s.label + wx, nt = s.night >= 0.8;
      if (k !== skyKey) { skyKey = k; const m = dome.material; if (m.map) m.map.dispose(); m.map = sora.tex(s.label, wx); m.map.repeat.x = m.map.userData.rep || 3; m.needsUpdate = true; far.background = new T.Color(m.map.userData.top);
        stars.material.opacity = wx >= 2 ? 0 : s.night >= 1 ? 0.85 : nt ? 0.35 : 0;
        SH.uHor.value.set(sora.mix(Z.S.hor, wx)); SH.uTop.value.set(sora.mix(Z.S.top, wx)); far.fog.color.copy(SH.uHor.value);
        const lit = { 昼: 1, 明け方: 0.55, 夕方: 0.62, 薄暮: 0.36, 日暮れ: 0.13, 夜: 0.05 }[s.label] || 1, wk = wx >= 2 ? 0.35 : 1; SH.uLit.value = Math.max(0.09, lit); SH.uHaze.value = wx >= 2 ? 15000 : wx === 1 ? 27000 : 36000;
        UL.uAmb.value.set(sora.mix(Z.S.hor, wx)).lerp(new T.Color('#ffffff'), 0.35).multiplyScalar(lit * (wx >= 2 ? 0.8 : 0.62)); UL.uSunC.value.set(Z.S.sun).multiplyScalar(lit * 1.15 * wk * (s.label === '薄暮' || nt ? 0.12 : 1));
        US.uDeep.value.set(sora.sea({ seto: !cold })).lerp(SH.uTop.value, { 昼: 0.12, 明け方: 0.35, 夕方: 0.4, 薄暮: 0.55, 日暮れ: 0.5, 夜: 0.4 }[s.label] || 0).multiplyScalar({ 昼: 0.62, 明け方: 0.34, 夕方: 0.36, 薄暮: 0.24, 日暮れ: 0.1, 夜: 0.05 }[s.label] || 0.6); US.uSunG.value.set(Z.S.sun).multiplyScalar({ 昼: 1.1, 明け方: 0.9, 夕方: 1.3, 薄暮: 0, 日暮れ: 0, 夜: 0 }[s.label] * wk);
        US.uRough.value = cold ? (season === 'winter' ? 1.35 : 1.1) : 0.6; US.uFoam.value = cold ? (season === 'winter' ? 0.75 : 0.35) : wx >= 2 ? 0.2 : 0.06; uLamp.value = s.night >= 0.5 ? (nt ? 1.25 : s.label === '薄暮' ? 0.3 : 0.12) : 0; town.userData.lamps.visible = s.night >= 0.5; if (MN) { MN.night(T, s.night >= 0.5, cold && season === 'winter'); fleet.forEach((q) => { const u = q.m.userData; if (u && u.win) { const on = s.night >= 0.5; u.win.color.set(on ? '#ffe2a6' : '#8fa3b2'); u.win.emissive.set(on ? '#b98a42' : '#000000'); u.lampM.emissive.set(on ? '#ffe9bc' : '#000000'); } const wk = q.m.children[q.m.children.length - 1]; wk.material.color.copy(SH.uHor.value).lerp(new T.Color('#ffffff'), 0.85).multiplyScalar(Math.max(0.12, lit) * 1.15); }); }
        const G0 = { 昼: ['#fffaf0', 1, 0.8], 明け方: ['#ffb27a', 0.9, 0.62], 夕方: ['#ffb070', 0.9, 0.62], 薄暮: ['#ffa98c', 0.4, 0.8], 日暮れ: ['#ff8a62', 0.25, 0.8], 夜: ['#000000', 0, 0.01] }[s.label] || ['#fff3d6', 0.5, 0.5]; glow.material.color.set(G0[0]); glow.material.opacity = G0[1] * (wx >= 2 ? 0.25 : 1); glow.scale.setScalar(RR * G0[2]); }
      // 太陽：東から南をまわって西へ
      const h = (clock / 60) % 24, n = Z.sun, day = (h - n.rise) / (n.set - n.rise), dn = Math.max(-0.06, Math.min(1.06, day)), half = (90 + (n.set - n.rise - 12) * 7.4) * Math.PI / 180, az = Math.PI + (dn - 0.5) * 2 * half, el = Math.max(-0.05, Math.sin(dn * Math.PI) * n.top), up = Math.max(0.09, el);
      const e = Math.sin(az), no = Math.cos(az), L = (v, y) => v.set((Math.cos(th) * e + Math.sin(th) * no) * Math.cos(y), Math.sin(y), (Math.sin(th) * e - Math.cos(th) * no) * Math.cos(y)); L(sunv, el); glow.position.copy(sunv).multiplyScalar(RR * 0.9); L(US.uSun.value, up); UL.uSunW.value.set(e * Math.cos(up), Math.sin(up), -no * Math.cos(up)); sun.position.copy(US.uSun.value).multiplyScalar(500);
      return { s, S: Z.S, wx, dir: US.uSun.value }; };
    const TILE = [97, 31, 11, 640], VEL = [[2.6, 1.1], [1.5, 0.9], [0.8, 0.7], [3.0, 1.0]], fm = (v, m) => ((v % m) + m) % m;
    // st＝{clock, f（0〜1）, go（走っているか 0〜1）, t（秒）}
    const step = (st) => { const P = path.pose(st.f); th = P.th; const c = Math.cos(th), s = Math.sin(th); land.rotation.y = -th; land.position.set(-(c * P.x + s * P.y), 0, -(s * P.x - c * P.y));
      US.uRot.value.set(c, -s); /* 土地の Z は南向き */ US.uOff.value.forEach((v, i) => v.set(fm(P.x + VEL[i][0] * st.t, TILE[i] * 40), fm(-P.y + VEL[i][1] * st.t, TILE[i] * 40))); US.uGo.value = st.go; sail({ f: st.f, t: st.t, go: st.go, x: P.x, y: P.y }); const near = st.f < 0.5; back.visible = near || path.len < 6000; front.visible = !near || path.len < 6000;
      return light(st.clock, P); };
    // ship の場面より先に、遠くを描く
    const render = (renderer, cam, hemi0, sun0) => { hemi.color.copy(hemi0.color); hemi.groundColor.copy(hemi0.groundColor); hemi.intensity = hemi0.intensity; sun.color.copy(sun0.color); sun.intensity = sun0.intensity; cam2.fov = cam.fov; cam2.aspect = cam.aspect; cam2.updateProjectionMatrix(); cam2.position.copy(cam.position); cam2.quaternion.copy(cam.quaternion);
      sea.position.set(cam.position.x, 0, cam.position.z); dome.position.set(cam.position.x, RR * 40 / 240, cam.position.z); stars.position.set(cam.position.x, RR * 0.46, cam.position.z); glow.quaternion.copy(cam.quaternion); renderer.autoClear = true; renderer.render(far, cam2); renderer.autoClear = false; renderer.clearDepth(); };
    const dispose = () => { fleet.forEach((q) => { if (q.m.userData.dispose) q.m.userData.dispose(); q.m.children[q.m.children.length - 1].material.dispose(); }); if (MN) MN.dispose(); far.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); [mL, mS, mP, dome.material, stars.material, glow.material].forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); WT && WT.dispose(); NT && NT.dispose(); WT = NT = null; };
    return { km: path.len / 1000, fleet, step, render, dispose, far, lamps: town.userData.lamps }; };

  window.__FERRY_UMI = { create };
})();
