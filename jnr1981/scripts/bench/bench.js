// 重さを測る道具（ブラウザの中で動かす）。
//   いまのページを、指定した版のゲームに置きかえて、読みこみ・駅に入るまで・1コマの時間を処理ごとに測る。
//   使い方：await BENCH.load('https://raw.githubusercontent.com/…/<コミット>/jnr1981/') → await BENCH.enter('東京', 490) → await BENCH.frames('ホーム')
// 画面がかくれていると requestAnimationFrame が1秒1回に落ちるので、自前の順番待ちで動かす。GPUの時間は readPixels で終わりを待って測る。
(function () {
  const B = (window.BENCH = { log: {}, errs: [] });
  const now = () => performance.now();
  // かくれた画面でも落ちない時計（Worker）。同じ所でずっと回すと、ほかの命令が入れなくなるので、間をあける
  const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 4)'])));
  let wait = []; wk.onmessage = () => { const w = wait; wait = []; w.forEach((f) => f()); };
  const tick = () => new Promise((r) => { wait.push(r); });
  B.sleep = async (ms) => { const t = now(); while (now() - t < ms) await tick(); };
  let q = []; B.manual = false;
  window.requestAnimationFrame = (f) => { q.push(f); return q.length; }; window.cancelAnimationFrame = () => {};
  B.pump = () => { const a = q; q = []; const t = now(); a.forEach((f) => { try { f(t); } catch (e) { B.errs.push(String(e && e.stack || e)); } }); };
  (async () => { let t = 0; for (;;) { await tick(); if (!B.manual && now() - t > (B.idle || 15)) { t = now(); B.pump(); const w = window.JNR_STATION_WALK; if (w && w.open && w.renderer) fin(w.renderer); } } })(); // GPU の仕事をためない（本物の画面は待ってくれるが、自前の時計は待たない）
  window.addEventListener('error', (e) => B.errs.push(e.message + ' @' + (e.filename || '').slice(-40) + ':' + e.lineno));

  // はじめて開いた人と同じ条件にする：ブラウザが覚えている組み立てずみのシェーダーを使わせない（毎回ちがう注を足す）
  B.fresh = () => { const P = window.WebGL2RenderingContext.prototype; if (P._ss) return; P._ss = P.shaderSource; const id = `n${Date.now()}`; P.shaderSource = function (sh, src) { const k = src.indexOf('void main'); return P._ss.call(this, sh, k < 0 ? src : `${src.slice(0, k)}const int ${id}=${Date.now() % 1000000};\n${src.slice(k)}`); }; B.nonce = id; };
  // 中の関数（外から包めない物）に時計を入れる：読みこむ前の文字を書きかえる
  B.timers = (txt) => { const k = 'js/station_walk3d.js'; if (!txt[k]) return; const rep = (a, b) => { if (txt[k].includes(a)) txt[k] = txt[k].replace(a, () => b); else B.errs.push('patch ' + a.slice(0, 40)); };
    window.__bt = (n, f) => { const t = now(); try { return f(); } finally { const e = (B.T[n] = B.T[n] || [0, 0]); e[0] += now() - t; e[1]++; } };
    rep('this.scene = buildScene(this.ctx);', "this.scene = __bt('├形を作る buildScene', () => buildScene(this.ctx));"); rep('try { r.compile(this.scene, this.camera); }', "try { __bt('├シェーダー compile', () => r.compile(this.scene, this.camera)); }"); rep('const rt = this._pm.fromScene(es, 0.04, 0.1, 100);', "const rt = __bt('├映りこみ PMREM', () => this._pm.fromScene(es, 0.04, 0.1, 100));"); };

  // 1. 読みこみ：<script src> を中身にかえて document.write（配布の1ファイル版と同じ形）。前後に時刻をとる
  B.load = async (base, opt) => {
    opt = opt || {}; const t0 = now(); const html0 = await (await fetch(base + 'index.html')).text();
    const srcs = [...html0.matchAll(/<script src="\.\/(js\/[^"]+)"><\/script>/g)].map((m) => m[1]);
    const txt = {}; for (let i = 0; i < srcs.length; i += 12) await Promise.all(srcs.slice(i, i + 12).map(async (s) => { const r = await fetch(base + s); if (!r.ok) throw new Error(s); txt[s] = await r.text(); }));
    const css = await (await fetch(base + 'css/style.css')).text(); const grid = html0.includes('jnr1981_data.js') ? await (await fetch(base + 'assets/japan_grid.json')).text() : 'null';
    B.log.fetchMs = now() - t0; B.log.bytes = Object.values(txt).reduce((a, x) => a + x.length, 0);
    if (opt.fresh !== false) B.fresh(); B.timers(txt); if (opt.patch) opt.patch(txt);
    let html = html0.replace(/<link rel="stylesheet" href="\.\/css\/style\.css" ?\/?>/, () => `<style>${css}</style>`);
    const safe = (s) => s; B.mk = []; const mark = (n) => `<script>BENCH.mk.push([${JSON.stringify(n)}, performance.now()])</script>`;
    html = html.replace(/<script src="\.\/(js\/[^"]+)"><\/script>/g, (_m, s) => `<script>\n${safe(txt[s])}\n</script>${mark(s)}`).replace(/<body[^>]*>/, (m) => `${m}<script>window.EMBEDDED_JAPAN_GRID=${grid};</script>`);
    await B.sleep(200); const t1 = now(); B.mk.push(['(始め)', t1]);
    document.open(); document.write(html); document.close();
    const t2 = now(); await new Promise((r) => { let n = 0; const f = () => { if (++n > 2) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
    const t3 = now(); let busy = t3; // 起動後のしごとが静まるまで
    B.log.writeMs = t2 - t1; B.log.firstFramesMs = t3 - t2;
    { let last = now(), quiet = now(), end = now(); while (now() - quiet < 1500) { await tick(); const n = now(); if (n - last > 30) { quiet = n; busy = n; } last = n; if (n - end > (opt.settle || 12000)) break; } }
    B.log.settleMs = Math.max(0, busy - t3);
    const grp = {}; for (let i = 1; i < B.mk.length; i++) { const d = B.mk[i][1] - B.mk[i - 1][1]; grp[B.mk[i][0]] = d; } B.log.scripts = grp;
    return B.sum();
  };
  B.sum = () => { const L = Object.assign({}, B.log); if (L.scripts) L.scripts = Object.entries(L.scripts).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => `${k} ${v.toFixed(0)}`); for (const k in L) if (typeof L[k] === 'number') L[k] = Math.round(L[k] * 10) / 10; L.errs = B.errs.slice(0, 6); return L; };

  // 関数の時間を積む（自分の中で呼んだ分もふくむ）
  B.wrap = (o, k, name) => { const f = o[k]; if (typeof f !== 'function') return; const T = B.T; name = name || k; o[k] = function (...a) { const t = now(); try { return f.apply(this, a); } finally { const e = (T[name] = T[name] || [0, 0]); e[0] += now() - t; e[1]++; } }; };
  B.T = {};
  const fin = (r) => { const g = r.getContext(), b = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); };

  // 2. 駅に入る：walk.start から、最初の1コマが GPU まで終わるまで
  B.enter = async (name, clock) => {
    const w = window.JNR_STATION_WALK, A = window.JNR_1981_ALL_STATIONS.all; let i = A.findIndex((s) => s[0] === name && s[5] === -1); if (i < 0) i = A.findIndex((s) => s[0] === name);
    B.T = {}; if (!B.wrapped) { B.wrapped = true; for (const k of ['_ui', '_three', '_applySky', '_applySkyQ', '_spawnPeople', '_nightLamps', '_refreshBoards', '_setGoal', '_step', '_trainTick', '_stepPeople', '_actions', '_route', '_aimSun']) { const f = w[k]; if (typeof f !== 'function') continue; w[k] = function (...a) { const t = now(); try { return f.apply(this, a); } finally { const e = (B.T[k] = B.T[k] || [0, 0]); e[0] += now() - t; e[1]++; } }; } }
    const say = (k, v) => console.log(`#${k} ${JSON.stringify(v)}`); // 画面が止まっていても、外から途中を読めるように
    B.manual = true; q = []; const t0 = now(); w.start(i, { clock }); const t1 = now(); say('start', { ms: Math.round(t1 - t0), parts: B.parts() });
    w.renderer.domElement.addEventListener('webglcontextlost', () => say('lost', now() - t0));
    // シェーダーの組み立て：1本ずつ終わりを待って測る
    const gl = w.renderer.getContext(), seen = new Set(), prog = []; const waitProg = async (tag) => { const s0 = now(); for (const p of w.renderer.info.programs) { if (seen.has(p)) continue; seen.add(p); const a = now(); gl.getProgramParameter(p.program, gl.LINK_STATUS); const d = now() - a; prog.push([Math.round(d), p.name, String(p.cacheKey).length]); if (d > 1500) say('prog', [Math.round(d), p.name]); await tick(); } const d = Math.round(now() - s0); say(tag, { ms: d, n: seen.size }); return d; };
    const sh1 = await waitProg('shader1'); const t2 = now(); B.pump(); const t3 = now(); say('frame1js', Math.round(t3 - t2)); const sh2 = await waitProg('shader2'); const t4 = now(); fin(w.renderer); const t5 = now(); say('frame1gpu', Math.round(t5 - t4));
    const more = []; for (let k = 0; k < 8; k++) { await tick(); const a = now(); B.pump(); fin(w.renderer); more.push(Math.round(now() - a)); } say('next', more);
    B.manual = false; prog.sort((x, y) => y[0] - x[0]); B.log.enter = { allMs: Math.round(t5 - t0), startMs: Math.round(t1 - t0), shader1: sh1, frame1js: Math.round(t3 - t2), shader2: sh2, frame1gpu: Math.round(t5 - t4), nextFrames: more, nprog: seen.size, prog: prog.slice(0, 12), parts: B.parts() };
    return B.log.enter;
  };
  B.parts = (n) => Object.fromEntries(Object.entries(B.T).sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => [k, `${(v[0] / (n || 1)).toFixed(n ? 2 : 0)}ms/${v[1]}回`]));

  B.at = (x, z, yaw, pitch, h) => { const w = window.JNR_STATION_WALK; w.auto = false; w.goPath = null; Object.assign(w.pos, { x, z, h: h || 0 }); w.yaw = yaw; w.pitch = pitch || 0; w.yawTarget = null; };
  B.views = () => { const w = window.JNR_STATION_WALK, L = w.ctx.L, P = L.platforms.find((q2) => !q2.concourse && q2.tracks.length && q2.island) || L.platforms[0], zc = (P.z0 + P.z1) / 2, b = L.building;
    return { 駅前: [L.entry.x, L.entry.z, 0, 0.05], ...(b ? { 駅舎の中: [b.w / 2 - 6, -b.d / 2 - 0.8, -Math.PI / 2 - 0.25, -0.02] } : {}), ホーム: [-30, zc, Math.PI / 2, 0], ホーム逆: [30, zc, -Math.PI / 2, 0] }; };

  // 3. 1コマ：画面の細かさを決めて n コマ。JS（計算）・描く命令・GPU をわける
  B.frames = async (view, n, o) => {
    o = o || {}; n = n || 20; const w = window.JNR_STATION_WALK, r = w.renderer; const V = typeof view === 'string' ? B.views()[view] : view; if (V) B.at(...V);
    const R = { js: [], draw: [], gpu: [], total: [] }; B.manual = true; B.T = {};
    const rr = r.render, I = r.info; I.autoReset = false; let dt = 0, cnt = 0; r.render = function (...a) { const t = now(); rr.apply(this, a); dt += now() - t; cnt++; };
    for (let k = 0; k < 4; k++) { await tick(); B.pump(); fin(r); } B.T = {}; let calls = 0, tris = 0, sh = 0; const sm = r.shadowMap.render;
    for (let k = 0; k < n; k++) { await tick(); dt = 0; I.reset(); const a = now(); B.pump(); const b = now(); fin(r); const c = now(); R.total.push(c - a); R.js.push(b - a - dt); R.draw.push(dt); R.gpu.push(c - b); calls = I.render.calls; tris = I.render.triangles; }
    r.render = rr; I.autoReset = true; const md = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
    const parts = B.parts(n); B.manual = false; const g = r.getContext();
    return { view: typeof view === 'string' ? view : '', size: [g.drawingBufferWidth, g.drawingBufferHeight], ms: +md(R.total).toFixed(1), fps: +(1000 / md(R.total)).toFixed(1), worst: +Math.max(...R.total).toFixed(1), js: +md(R.js).toFixed(1), draw: +md(R.draw).toFixed(1), gpu: +md(R.gpu).toFixed(1), calls, tris, people: (w.people || []).length, tex: I.memory.textures, geo: I.memory.geometries, prog: I.programs.length, parts: o.parts ? parts : undefined };
  };
  // 何を消すと速くなるか：名前をつけた切りかえで前後を測る
  B.ab = async (view, tests, n) => { const out = {}; out['そのまま'] = await B.frames(view, n); for (const [k, on, off] of tests) { on(window.JNR_STATION_WALK); for (let i = 0; i < 3; i++) { await tick(); } const f = await B.frames(view, n); off(window.JNR_STATION_WALK); out[k] = f; } return Object.fromEntries(Object.entries(out).map(([k, f]) => [k, `${f.ms}ms 計算${f.js} 命令${f.draw} GPU${f.gpu} 回数${f.calls} 三角${f.tris}`])); };
})();
