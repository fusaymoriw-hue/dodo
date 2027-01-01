// 体験版（東京駅だけ）の軽くする仕組み・後半：場面ができたあとに、物をまとめ、人の遠近を切りかえ、影は要る時だけ描く。
//   場面の作り（station_walk3d.js）はそのままで、scripts/trial/build_tokyo.js が呼び出しを差しこむ。
(function () {
  'use strict';
  const T = window.THREE_JNR, K = (window.JNR_KARUI = { opt: { px: 950000, aa: true, near: 9, cell: 0.095, sky: 1.0, skyN: 0.12 }, stat: {} });
  const DEF = T.MeshStandardMaterial.prototype.onBeforeCompile;

  // ---- 画面の細かさ：画素の数に上限をおき、遅ければさらに下げる ----
  K.scale = 1; K.pr = () => { const w = innerWidth, h = innerHeight; return Math.min(Math.min(1.5, devicePixelRatio || 1), Math.sqrt(K.opt.px / (w * h))) * K.scale; };
  let ft = [], coolT = 0;
  const adapt = (w, dt) => { if (document.hidden || K.noAdapt) { ft = []; return; } coolT -= dt; if (dt > 0.3) return; ft.push(dt); if (ft.length < 45) return; const s = ft.slice().sort((a, b) => a - b).slice(0, 40), m = s.reduce((a, b) => a + b, 0) / s.length * 1000; /* 遅い1割をのぞいた平均 */ ft = [];
    if (coolT > 0) return; let q = K.scale; if (m > 27) q = Math.max(0.6, K.scale * 0.86); else if (m < 19 && K.scale < 1) { if ((K.upN = (K.upN || 0) + 1) > 4) { K.upN = 0; q = Math.min(1, K.scale * 1.1); } } if (q !== K.scale) { K.scale = q; coolT = 1.5; w.renderer.setPixelRatio(K.pr()); w._resize(); } };

  K.mark = (k) => { const n = performance.now(); (K.stat.steps = K.stat.steps || {})[k] = Math.round(n - (K.mt || n)); K.mt = n; };
  // 広間の灯りの絵（灯りの真上がいちばん明るい）
  K.lampTex = (lamps, hw, z0, z1) => { const W = 128, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) / W * 2 * hw - hw, z = z0 + (j + 0.5) / H * (z1 - z0); let li = 0; for (const [a, b] of lamps) { let dx = a - x; dx -= Math.max(-1.3, Math.min(1.3, dx)); li += 1 / (1 + (dx * dx + (b - z) * (b - z) + 0.05) * 5); } const q = (j * W + i) * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = Math.min(255, li * 200); im.data[q + 3] = 255; } g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.flipY = false; return t; };

  // ---- 1画素ごとの計算が重い材質（山・地面・壁の年季・窓・木の葉のふち）を、絵と頂点の色だけのふつうの材質にもどす ----
  const HEAVY = /^(shore|photoMacro|procMacro|wear3|win364|landRing|edgeCard)/, D0 = T.Material ? T.Material.prototype : null;
  const plainM = (m) => { if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') && HEAVY.test(m.customProgramCacheKey())) { delete m.onBeforeCompile; delete m.customProgramCacheKey; (K.stat.plain = K.stat.plain || []).push(1); } };
  const ridgeM = (ctx) => { for (const e of ctx.ridges || []) { const m = new T.MeshBasicMaterial({ color: '#8fa3b0', fog: false, toneMapped: false, side: T.DoubleSide }); e.m.material = m; } if (ctx.floor) ctx.floor.material = new T.MeshBasicMaterial({ fog: false, side: ctx.floor.material.side }); };
  const ridgeSky = (w, ctx, nt) => { (ctx.ridges || []).forEach((e) => { const c = e.m.material.color; c.copy(w.scene.fog.color).multiplyScalar(nt ? 0.72 : [0.84, 0.9, 0.95][e.band || 0] || 0.9); }); if (ctx.floor) ctx.floor.material.color.copy(w.scene.fog.color).multiplyScalar(nt ? 0.6 : 0.88); };

  // ---- 物をまとめる ----
  const white = new T.Color('#ffffff');
  const clean = (m) => m.onBeforeCompile === DEF && !m.polygonOffset && m.blending === 1 && m.depthWrite && m.depthTest && m.fog && m.toneMapped && m.colorWrite;
  const self = (m) => m.emissiveMap && m.emissiveMap === m.map;
  const dark = (m) => !m.emissive || (!m.emissiveMap && (m.emissive.r + m.emissive.g + m.emissive.b) * m.emissiveIntensity === 0);
  const glow = (m) => (self(m) ? Math.round(m.emissiveIntensity * 20) / 20 : 0);
  // L＝[{o, m, uv(u,v)→[u,v]}] を1つの形へ（色は頂点に焼く）
  const fuse = (L, mat, opt) => {
    let nv = 0, ni = 0; for (const { o } of L) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), U = opt.uv ? new Float32Array(nv * 2) : null, I = new Uint32Array(ni), n3 = new T.Matrix3(); let vo = 0, io = 0;
    for (const { o, m, rect } of L) { const g = o.geometry, A = g.attributes, c = A.position.count, e = o.matrixWorld.elements, pa = A.position.array, na = A.normal.array, ca = m.vertexColors && A.color ? A.color : null, ua = U && A.uv ? A.uv.array : null, f = n3.getNormalMatrix(o.matrixWorld).elements, flip = o.matrixWorld.determinant() < 0, col = m.color;
      for (let i = 0; i < c; i++) { const j = i * 3, q = (vo + i) * 3, x = pa[j], y = pa[j + 1], z = pa[j + 2]; P[q] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[q + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[q + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const a = na[j], b = na[j + 1], d = na[j + 2], nx = f[0] * a + f[3] * b + f[6] * d, ny = f[1] * a + f[4] * b + f[7] * d, nz = f[2] * a + f[5] * b + f[8] * d, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; N[q] = nx / l; N[q + 1] = ny / l; N[q + 2] = nz / l;
        C[q] = col.r * (ca ? ca.getX(i) : 1); C[q + 1] = col.g * (ca ? ca.getY(i) : 1); C[q + 2] = col.b * (ca ? ca.getZ(i) : 1);
        if (ua) { let u = ua[i * 2], v = ua[i * 2 + 1]; if (rect) { u = rect[0] + u * rect[2]; v = rect[1] + v * rect[3]; } U[(vo + i) * 2] = u; U[(vo + i) * 2 + 1] = v; } }
      const ix = g.index ? g.index.array : null, k = ix ? ix.length : c; for (let j = 0; j < k; j += 3) { const a = ix ? ix[j] : j, b = ix ? ix[j + 1] : j + 1, d = ix ? ix[j + 2] : j + 2; I[io++] = vo + a; I[io++] = vo + (flip ? d : b); I[io++] = vo + (flip ? b : d); }
      vo += c; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U || new Float32Array(nv * 2), 2)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    const ms = new T.Mesh(g, mat); ms.castShadow = opt.cast; ms.receiveShadow = opt.recv; ms.name = 'karui'; return ms;
  };
  // 絵の貼り合わせ（看板・貼り紙・札など、くり返さない絵を1枚の大きな絵に）
  const ATLAS = 2048, PAD = 3;
  const pack = (imgs) => { const pages = []; const L = imgs.map((im) => { const k = Math.min(1, 640 / Math.max(im.width, im.height)); return { im, w: Math.max(4, Math.round(im.width * k)), h: Math.max(4, Math.round(im.height * k)) }; }).sort((a, b) => b.h - a.h); const R = new Map();
    const page = () => { const c = document.createElement('canvas'); c.width = c.height = ATLAS; const pg = { c, g: c.getContext('2d'), x: 0, y: 0, rh: 0 }; pages.push(pg); return pg; }; let pg = null;
    for (const q of L) { const w = q.w + PAD * 2, h = q.h + PAD * 2; if (!pg) pg = page(); if (pg.x + w > ATLAS) { pg.x = 0; pg.y += pg.rh; pg.rh = 0; } if (pg.y + h > ATLAS) pg = page(); const x = pg.x + PAD, y = pg.y + PAD;
      for (const [dx, dy] of [[-PAD, 0], [PAD, 0], [0, -PAD], [0, PAD]]) pg.g.drawImage(q.im, x + dx, y + dy, q.w, q.h); pg.g.drawImage(q.im, x, y, q.w, q.h); // ふちを外へのばす（遠くでとなりの絵がにじまないように）
      R.set(q.im, { p: pages.length - 1, r: [x / ATLAS, 1 - (y + q.h) / ATLAS, q.w / ATLAS, q.h / ATLAS] }); pg.x += w; pg.rh = Math.max(pg.rh, h); }
    return { R, tex: pages.map((q) => { const t = new T.CanvasTexture(q.c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }) }; };

  K.scene = (scene, ctx) => {
    const t0 = performance.now(); scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach(plainM); }); ridgeM(ctx);
    const live = new Set([ctx.clockTex, ctx.hallBoardTex, ...ctx.L.platforms.map((p) => p.board && p.board.tex)].filter(Boolean)), lm = new Set([...(ctx.nightMats || []), ...(ctx.glassMats || []), ...(ctx.litMats || []), ctx.tubeMat, ctx.winMat, ctx.poolMat, ctx.aoMat].filter(Boolean)); // 時刻や明るさで変わる物はそのまま
    const moving = new Set(); (ctx.sigs || []).forEach((q) => [q.green, q.red].forEach((g) => g && g.traverse((o) => moving.add(o)))); [ctx.sky && ctx.sky.dome, ctx.sky && ctx.sky.stars, ctx.sky && ctx.sky.glow, ctx.floor, ...(ctx.ridges || []).map((e) => e.m)].forEach((o) => o && moving.add(o));
    const plain = new Map(), same = new Map(), sign = [], put = (M, k, v) => { if (!M.has(k)) M.set(k, []); M.get(k).push(v); };
    const before = { n: 0 }; let skip = {};
    for (const o of scene.children) { if (!o.isMesh || !o.visible || moving.has(o)) continue; before.n++; const m = o.material, A = o.geometry.attributes; const no = (k) => { skip[k] = (skip[k] || 0) + 1; };
      if (Array.isArray(m)) { no('multi'); continue; } if (!A.position || !A.normal || A.position.isInterleavedBufferAttribute || o.renderOrder) { no('geo'); continue; }
      const sh = `${o.castShadow}|${o.receiveShadow}|${m.side}`;
      if (lm.has(m) || m.isShaderMaterial || m.transparent || !m.fog) { if (A.uv) put(same, `${m.uuid}|${sh}`, { o, m }); continue; }
      if (!clean(m) || !(dark(m) || self(m)) || m.alphaTest > 0) { no(m.alphaTest > 0 ? 'alpha' : 'custom'); continue; }
      if (!m.map) { put(plain, `${m.isMeshStandardMaterial ? 'L' : 'B'}|${m.flatShading}|${sh}`, { o, m }); continue; }
      const t = m.map, im = t.source.data; if (live.has(t) || !im || !im.getContext || !A.uv) { no('live'); continue; }
      let in1 = t.repeat.x === 1 && t.repeat.y === 1 && !t.offset.x && !t.offset.y; if (in1) { const u = A.uv.array; for (let i = 0; i < u.length; i++) if (u[i] < -0.002 || u[i] > 1.002) { in1 = false; break; } }
      if (in1) sign.push({ o, m, im, k: `${m.isMeshStandardMaterial ? 'L' : 'B'}|${m.side}|${o.castShadow}|${o.receiveShadow}|${glow(m)}` }); else put(same, `${glow(m)}|${t.source.uuid}|${t.repeat.x}|${t.repeat.y}|${m.vertexColors}|${m.type}|${sh}`, { o, m });
    }
    const swap = (L, ms) => { L.forEach(({ o }) => scene.remove(o)); scene.add(ms); };
    const mk = (lit, side, o) => new (lit ? T.MeshStandardMaterial : T.MeshBasicMaterial)(Object.assign({ vertexColors: true, side }, o)); let nd = 0;
    for (const [k, L] of plain) { const q = k.split('|'); if (L.length < 2) continue; swap(L, fuse(L, mk(q[0] === 'L', +q[4], q[1] === 'true' ? { flatShading: true } : {}), { cast: q[2] === 'true', recv: q[3] === 'true' })); nd++; }
    if (sign.length) { const at = pack([...new Set(sign.map((q) => q.im))]), M = new Map(); for (const q of sign) { const r = at.R.get(q.im); q.rect = r.r; put(M, `${q.k}|${r.p}`, q); }
      for (const [k, L] of M) { const q = k.split('|'); swap(L, fuse(L, mk(q[0] === 'L', +q[1], Object.assign({ map: at.tex[+q[5]] }, +q[4] ? { emissiveMap: at.tex[+q[5]], emissive: '#ffffff', emissiveIntensity: +q[4] } : {})), { cast: q[2] === 'true', recv: q[3] === 'true', uv: 1 })); } K.stat.atlas = at.tex.length; }
    for (const L of same.values()) { if (L.length < 2) continue; const m = L[0].m; if (m.transparent || lm.has(m) || m.isShaderMaterial || !m.fog) { if (!m.isMeshStandardMaterial && !m.isMeshBasicMaterial || m.onBeforeCompile !== DEF) continue; const was = m.color.clone(); m.color.copy(white); const ms = fuse(L, m, { cast: L[0].o.castShadow, recv: L[0].o.receiveShadow, uv: 1 }); m.color.copy(was); if (!m.vertexColors) ms.geometry.deleteAttribute('color'); swap(L, ms); continue; }
      const nm = mk(m.isMeshStandardMaterial, m.side, Object.assign({ map: m.map }, self(m) ? { emissiveMap: m.map, emissive: '#ffffff', emissiveIntensity: m.emissiveIntensity } : {})); swap(L, fuse(L, nm, { cast: L[0].o.castShadow, recv: L[0].o.receiveShadow, uv: 1 })); }
    // 手前の物から描き、地面、空の順に（かくれる所の色を計算しない）
    for (const o of scene.children) { if (!o.isMesh || moving.has(o) || [].concat(o.material).some((m) => m.transparent) || o.renderOrder) continue; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).max.y < 0.1) o.renderOrder = 20; }
    [ctx.sky && ctx.sky.dome, ctx.floor, ...(ctx.ridges || []).map((e) => e.m)].forEach((o) => { if (o) o.renderOrder = o === ctx.floor ? 48 : o === ctx.sky.dome ? 50 : 49; });
    K.stat.scene = { ms: Math.round(performance.now() - t0), before: before.n, after: scene.children.filter((o) => o.isMesh).length, skip };
  };

  // ---- 立っている人：遠くは粗い形を1つにまとめて描き、近くの人だけ細かい形に入れかえる ----
  const coarse = (g, mw, cell) => { const A = g.attributes, P = A.position.array, N = A.normal.array, C = A.color.array, n = A.position.count, ix = g.index.array, ids = new Int32Array(n), key = new Map(), V = [], e = mw.elements;
    for (let i = 0; i < n; i++) { const j = i * 3, k = `${Math.round(P[j] / cell)},${Math.round(P[j + 1] / cell)},${Math.round(P[j + 2] / cell)},${Math.sqrt(C[j]) * 9 | 0},${Math.sqrt(C[j + 1]) * 9 | 0},${Math.sqrt(C[j + 2]) * 9 | 0}`; let q = key.get(k); if (q === undefined) { q = V.length; key.set(k, q); V.push([0, 0, 0, 0, 0, 0, C[j], C[j + 1], C[j + 2], 0]); } const v = V[q]; v[0] += P[j]; v[1] += P[j + 1]; v[2] += P[j + 2]; v[3] += N[j]; v[4] += N[j + 1]; v[5] += N[j + 2]; v[9]++; ids[i] = q; }
    const I = [], seen = new Set(); for (let i = 0; i < ix.length; i += 3) { const a = ids[ix[i]], b = ids[ix[i + 1]], c = ids[ix[i + 2]]; if (a === b || b === c || a === c) continue; const m = Math.min(a, b, c), k = m === a ? `${a},${b},${c}` : m === b ? `${b},${c},${a}` : `${c},${a},${b}`; if (seen.has(k)) continue; seen.add(k); I.push(a, b, c); }
    for (const v of V) { const x = v[0] / v[9], y = v[1] / v[9], z = v[2] / v[9], a = v[3], b = v[4], c = v[5]; v[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; const nx = e[0] * a + e[4] * b + e[8] * c, ny = e[1] * a + e[5] * b + e[9] * c, nz = e[2] * a + e[6] * b + e[10] * c, l = Math.hypot(nx, ny, nz) || 1; v[3] = nx / l; v[4] = ny / l; v[5] = nz / l; }
    return { V, I }; };
  K.crowd = (w) => { const t0 = performance.now(), scene = w.scene; scene.updateMatrixWorld(true); const L = []; let mat = null;
    const add = (g) => g.traverse((o) => { if (o.isMesh && o.geometry.index && o.geometry.attributes.color && o.material.vertexColors) { L.push({ o, p: new T.Vector3().setFromMatrixPosition(g.matrixWorld) }); mat = mat || o.material; } });
    for (const pp of w.people) if (!pp.path) add(pp.g); for (const g of w.ctx.crew || []) add(g);
    const grp = new T.Group(); scene.add(grp); if (!L.length) return grp; const parts = L.map((q) => coarse(q.o.geometry, q.o.matrixWorld, K.opt.cell)); let nv = 0, ni = 0; for (const q of parts) { nv += q.V.length; ni += q.I.length; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni); let vo = 0, io = 0;
    parts.forEach((q, k) => { q.V.forEach((v, i) => { const j = (vo + i) * 3; for (let c = 0; c < 3; c++) { P[j + c] = v[c]; N[j + c] = v[3 + c]; C[j + c] = v[6 + c]; } }); L[k].a = io; L[k].n = q.I.length; q.I.forEach((v) => { I[io++] = v + vo; }); vo += q.V.length; L[k].o.visible = false; L[k].o.castShadow = false; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(nv * 2), 2)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere();
    const ms = new T.Mesh(g, mat); ms.castShadow = true; grp.add(ms); K.people = { L, full: I.slice(), ms, ix: I, t: 0 }; K.stat.crowd = { ms: Math.round(performance.now() - t0), n: L.length, tris: ni / 3 }; return grp; };
  const swapPeople = (w) => { const S = K.people; if (!S || !S.ms.parent) return; const r = K.opt.near, c = w.camera.position; let ch = false;
    for (const q of S.L) { const d = Math.hypot(q.p.x - c.x, q.p.z - c.z), on = q.on ? d < r + 1 : d < r; if (on === !!q.on) continue; q.on = on; q.o.visible = on; if (on) S.ix.fill(0, q.a, q.a + q.n); else S.ix.set(S.full.subarray(q.a, q.a + q.n), q.a); ch = true; }
    if (ch) S.ms.geometry.index.needsUpdate = true; };

  // ---- 空の明るさ：映りこみの絵をやめた分を、空と地面の明かり（hemi）で足す ----
  K.sky = (w, nt) => { const h = w.ctx.lights.hemi; w.scene.environment = null; const a = nt ? K.opt.skyN : K.opt.sky, k = a / (h.intensity + a); h.color.lerp(new T.Color(nt ? '#3d4d78' : '#dbe6f4'), k); h.groundColor.lerp(new T.Color(nt ? '#1c1c22' : '#8f8d8a'), k); h.intensity += a; h.userData.base = h.intensity; K.nt = nt; K.far = 1; };

  // ---- 毎コマ ----
  K.frame = (w, dt) => { K.t = (K.t || 0) + dt; adapt(w, dt); K.pt = (K.pt || 0) - dt; if (K.pt <= 0) { K.pt = 0.15; swapPeople(w); if (K.far) { K.far = 0; ridgeSky(w, w.ctx, K.nt); } }
    // 影：駅の物は動かないので、見る所が4m動いた時・日が動いた時・列車が動く時だけ描き直す
    const sm = w.renderer.shadowMap, s = w.ctx.lights.sun; if (!sm.enabled) return; sm.autoUpdate = false; const t = w.train, k = `${s.target.position.x}|${s.target.position.z}|${s.position.x.toFixed(1)}|${s.position.y.toFixed(1)}|${w.scene.children.length}|${w._leave && w._leave.g.visible ? 1 : 0}`; K.sf = (K.sf || 0) + 1;
    if (k !== K.sk || (t && !w.cine && t.x !== K.tx && K.sf > 4)) { K.sk = k; K.tx = t ? t.x : 0; K.sf = 0; sm.needsUpdate = true; } };

  // ---- 組み立て：画面を止めずに、シェーダーをまとめて（並べて）組み立てる ----
  K.warm = async (w, say) => { const r = w.renderer, t0 = performance.now(), W = window.__swKit, tr = []; 
    for (const car of ['shonan', 'limited', 'bluetrain']) { try { const g = W.buildTrain({ car, type: car === 'shonan' ? 'local' : 'ltd', name: '', dest: '', typeLabel: '普通' }, 2, W.skyFor(w.clock).night >= 0.5); g.position.set(0, -50, 0); w.scene.add(g); tr.push(g); } catch (e) { console.warn(e); } }
    { const seen = new Set(); for (const d of w.ctx.deps) { const k = d.tr.car + (d.tr.type === 'local'); if (seen.has(k) || seen.size > 2) continue; seen.add(k); try { const g = W.inside(d.tr, W.skyFor(w.clock).night >= 0.5); g.position.set(0, -60, 0); w.scene.add(g); tr.push(g); } catch (e) { console.warn(e); } } } K.mark('inside'); // 乗りこむ時に止まらないように、車内も先に
    K.frame(w, 0); const hid = []; const km = new Set(); (K.people ? K.people.L : []).filter((q) => !km.has(q.o.material) && km.add(q.o.material)).forEach((q) => { if (!q.o.visible) { q.o.visible = true; hid.push(q.o); } });
    const p = r.compileAsync ? r.compileAsync(w.scene, w.camera) : Promise.resolve(r.compile(w.scene, w.camera)); let done = false; p.then(() => { done = true; }, () => { done = true; }); const gl = r.getContext(), ext = gl.getExtension('KHR_parallel_shader_compile'), all = (r.info.programs || []).slice();
    while (!done) { if (ext && say) say(all.filter((q) => gl.getProgramParameter(q.program, ext.COMPLETION_STATUS_KHR)).length / (all.length || 1)); await new Promise((s) => setTimeout(s, 60)); }
    K.mark('shader');
    // 絵を先に GPU へ送り、全部の物を1度ずつ描いておく（歩きはじめてから止まらないように）
    const rest = () => new Promise((q) => setTimeout(q, 0)), TX = new Set(); w.scene.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { for (const k of ['map', 'emissiveMap', 'alphaMap']) if (m[k]) TX.add(m[k]); }); }); let i = 0, ty = performance.now();
    for (const t of TX) { i++; if (!t.image || t.image.complete === false) continue; r.initTexture(t); if (performance.now() - ty > 80) { ty = performance.now(); if (say) say(1, i / TX.size * 0.5); await rest(); } } K.mark('texture');
    const px = new Uint8Array(4), all2 = []; w.scene.traverse((o) => { if (o.isMesh && o.visible) { all2.push([o, o.frustumCulled]); o.visible = false; o.frustumCulled = false; } }); w._resize(); const c = w.camera; c.position.set(0, 1.6, -40); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.setScissorTest(true); r.setScissor(0, 0, 2, 2);
    for (let j = 0; j < all2.length; j += 24) { const q = all2.slice(j, j + 24); q.forEach(([o]) => { o.visible = true; }); r.render(w.scene, c); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); q.forEach(([o]) => { o.visible = false; }); if (performance.now() - ty > 80) { ty = performance.now(); if (say) say(1, 0.5 + j / all2.length * 0.5); await rest(); } }
    r.setScissorTest(false); K.mark('draw1'); all2.forEach(([o, f]) => { o.visible = true; o.frustumCulled = f; }); r.shadowMap.needsUpdate = true; r.render(w.scene, c); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); K.mark('shadow'); tr.forEach((g) => w.scene.remove(g));
    hid.forEach((o) => { o.visible = false; }); K.stat.warm = { ms: Math.round(performance.now() - t0), prog: (r.info.programs || []).length }; };
})();
