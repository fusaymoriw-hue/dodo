// v15.78f233 駅のホームを通りぬける貨物列車。1983年3月の小倉駅の写真（DD51 が黒いタンク車を長くつないで、ホームのすぐ横を走る）を手本にした。
//   小倉駅は写真のとおり DD51＋タンク車が先に来る。ほかの駅の機関車は、すれ違う貨物列車（ride_fun3d.js）と同じ地域の割りふり。
//   通過する時こく・両数・貨車の種類と、どの駅で通過するかは作ったもの（1981年の貨物の時刻表は入れていない）。
// station_walk3d.js の中の道具（window.__swKit）と ride_fun3d.js の貨車（__swKit.freight）を使う。ride_fun3d.js のあとに読む。
(function () {
  const K = window.__swKit; if (!K || !K.freight) return;
  const { ac, T, StationWalk, box, noise, disposeTree, skyFor, Q, esc, trackFor, gdir, Speech, SE, freight } = K;
  const hs = freight.hash, FAR = 330;
  // 山手線・大阪環状線の電車だけのホームには貨物列車は来ない
  const CITY = /山手|大阪環状|京浜東北|中央線快速|根岸/;
  const plan = (w) => { // この駅で通過があるか。[はじめの待ち（秒）, 間かく（秒）] か null
    const c = w.ctx, L = c.L; if (!L || !L.tracks || !L.tracks.length || c.onlyHS || !c.dirs || !c.dirs.some((d) => d.canUp && d.canDown)) return null; // 線路のはしの駅には通過がない
    const ln = c.dirs.map((d) => (d.line && d.line.name) || ''); if (ln.length && ln.every((n) => CITY.test(n))) return null;
    if (/^(東京|上野|新宿|渋谷|池袋|大阪|天王寺|高松|青森|函館|門司港|長崎)$/.test(c.name)) return null;
    const p = c.name === '小倉' ? 1 : c.electrified ? (c.type === 'large' ? 0.55 : 0.85) : (c.deps || []).length > 30 ? 0.75 : 0.4; // 汽車の多い線ほど、貨物も多い
    if (hs(`${c.name}|kamotsu-tsuuka`) >= p) return null;
    return { t: c.name === '小倉' ? 14 : 24 + hs(`${c.name}|t`) * 26, gap: c.electrified ? 130 : 210, n: 0 }; };
  const busy = (w, z) => { const s = w.state, t = w.train, lv = w._leave; if (t && Math.abs(t.g.position.z - z) < 1) return true; if (lv && lv.g.visible && Math.abs(lv.g.position.z - z) < 1) return true; return !!(s.waiting && s.pick && !t && w.ctx.L.tracks.some((q) => q.no === s.pick.track && Math.abs(q.zc - z) < 1)); };
  const pick = (w) => { // 通る線路と向き。時刻表の列車が使う線路と向きに合わせる
    const L = w.ctx.L, m = new Map(); for (const d of w.ctx.deps || []) { const no = trackFor(L, d.tr), q = m.get(no) || { up: 0, down: 0 }; q[gdir(d.tr)]++; m.set(no, q); }
    const all = L.tracks.map((t) => { const q = m.get(t.no); return { zc: t.zc, no: t.no, dir: q ? (q.up > q.down ? 'up' : 'down') : t.no % 2 ? 'down' : 'up' }; }).filter((t) => !busy(w, t.zc));
    return all.length ? all[Math.floor(hs(`${w.ctx.name}|${w._tsu.n}|${Math.floor(w.clock / 7)}`) * all.length)] : null; };
  const spawn = (w) => {
    const c = w.ctx, S = w._tsu, tk = pick(w); if (!tk) return false;
    const key = `${c.name}|${Math.floor(w.clock / 5)}|${S.n}`, at = window.__SW_AT || [35, 137], kok = c.name === '小倉' && S.n === 0;
    const kind = kok ? 'taki' : ['mix', 'taki', 'wam', c.electrified ? 'koki' : 'mix', 'mix'][Math.floor(hs(key + 'k') * 5)], n = Math.min(Q() ? 18 : 9, 9 + Math.floor(hs(key + 'n') * 10)), mv = tk.dir === 'up' ? -1 : 1;
    const o = { g: new T.Group(), parts: [], mv, z: tk.zc, no: tk.no, v: (c.type === 'large' ? 12 : 15.5) + hs(key + 'v') * 2.5, head: -mv * FAR, cl: 0 }, night = skyFor(w.clock).night >= 0.5;
    const lk = kok ? ['DD51'] : c.dirs.some((d) => d.line && d.line.name === '飯田線') && c.name !== '豊橋' ? ['ED62', '#2b4c9b'] : freight.loco(at[0], at[1], c.electrified, at[0] > 41.3 ? 'hokkaido' : at[0] > (at[1] < 137.6 ? 36.2 : 36.95) && at[1] < 139.6 ? 'snow' : '');
    freight.train(o, lk, kind, n, `t${Math.round(w.clock) + Math.floor(hs(c.name) * 9000)}`, tk.dir, night, mv < 0 ? 0 : 1, K.season() === 'winter' && L_snow(c.L));
    { const last = o.parts[o.parts.length - 1], half = last.half || 4.4, red = new T.MeshBasicMaterial({ color: '#e2231a' }); for (const s of [-1, 1]) box(last.g, 0.06, 0.17, 0.17, -mv * half, last.kd === 'yo' ? 0.75 : 0.3, s * (last.kd === 'yo' ? 0.93 : 0.95), red); }
    dress(o, night); // うしろの赤い標識
    o.len = o.parts[o.parts.length - 1].off + 6; for (const p of o.parts) { o.g.add(p.g); p.g.rotation.y = 0; p.x0 = null; } w.scene.add(o.g); S.o = o; S.n++; place(o);
    const loud = c.type !== 'small' || c.L.staff; o.name = `${lk[0]}＋${{ koki: 'コンテナ車', wam: '有がい車', taki: 'タンク車', mix: 'いろいろな貨車' }[kind]}`;
    if (loud) { SE.chime(); setTimeout(() => { if (w.open && !w.cine) Speech.say(`${tk.no}番線を、貨物列車が通過いたします。危ないですから、白線の内側まで、お下がりください。`); }, 1500); }
    w._toast(`📢 ${tk.no}番線を 貨物列車が 通過します。白線の内側へ`, 4200); return true; };
  // 近くで読めるタンク車の番号の札と、夜にホームの明かりが当たる側面
  const uL = { value: 0 }, LIT = new Map(), CACHE = {};
  const plate = (v) => CACHE[v] || (CACHE[v] = (() => { const t = K.canvasTex(384, 96, (g, W, H) => { g.fillStyle = '#d9d5c9'; g.fillRect(0, 0, W, H); g.fillStyle = '#26241f'; g.textBaseline = 'middle'; g.font = '700 50px "Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif'; g.fillText(`タキ${[35712, 45326, 35048, 43517][v]}`, 12, 50); g.font = '700 24px "Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif'; g.fillText('荷重 35t', 268, 30); g.fillText('自重 16t', 268, 66); g.fillStyle = 'rgba(70,55,40,0.22)'; for (let i = 0; i < 26; i++) g.fillRect((i * 83 + v * 31) % W, 0, 2 + i % 4, H); }); return new T.MeshStandardMaterial({ map: t, roughness: 0.9 }); })());
  const litOf = (m) => { if (!m.isMeshStandardMaterial) return m; let q = LIT.get(m); if (!q) { if (LIT.size > 160) { LIT.forEach((v) => v.dispose()); LIT.clear(); } q = m.clone(); q.onBeforeCompile = (s, r) => { if (m.userData.yuki) m.onBeforeCompile(s, r); s.uniforms.uTsL = uL; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTsP; varying vec3 vTsN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTsP = (modelMatrix * vec4(position, 1.0)).xyz; vTsN = mat3(modelMatrix) * normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTsL; varying vec3 vTsP; varying vec3 vTsN;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float e = 1.0 - smoothstep(26.0, 44.0, abs(vTsP.x)); float k = 0.35 + 0.65 * abs(normalize(vTsN).z); totalEmissiveRadiance += (diffuseColor.rgb + 0.012) * vec3(1.0, 0.98, 0.92) * uTsL * e * k * smoothstep(-0.9, 0.6, vTsP.y); }'); }; q.customProgramCacheKey = () => 'tsuuka' + (m.userData.yuki ? m.customProgramCacheKey() : ''); LIT.set(m, q); } return q; };
  const dress = (o, night) => { const pg = CACHE.pg || (CACHE.pg = (() => { const g = new T.PlaneGeometry(1.6, 0.4); g.userData.cached = true; return g; })());
    o.parts.forEach((p, i) => { if (p.kd === 'taki') for (const s of [-1, 1]) { const m = new T.Mesh(pg, plate((i + (o.no || 0)) % 4)); m.position.set(-2.6, 1.42, s * 1.215); if (s < 0) m.rotation.y = Math.PI; p.g.add(m); }
      if (night) p.g.traverse((q) => { if (q.isMesh && !Array.isArray(q.material) && !q.material.transparent) q.material = litOf(q.material); }); }); };
  const L_snow = (L) => !!(L.look && /hokkaido|snow/.test(L.look.region));
  const place = (o) => { for (const p of o.parts) { const x = o.head - o.mv * p.off; p.g.position.set(x, 0, o.z); p.g.visible = Math.abs(x) < FAR + 10; } };
  const drop = (w) => { const S = w._tsu; if (!S) return; if (S.o) { if (S.o.g.parent) S.o.g.parent.remove(S.o.g); disposeTree(S.o.g); S.o = null; } if (S.snd) { try { S.snd.s.stop(); } catch (_e) { /* ignore */ } S.snd = null; } };
  const sound = (w, o) => { // 走る音：いちばん近い車までの距離で大きさが変わる
    const S = w._tsu, a = ac(); if (!a) return; if (!S.snd) { const N = a.sampleRate * 2, b = a.createBuffer(1, N, a.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < N; i++) { q = q * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = q * 5; } const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(a.destination); s.start(); S.snd = { s, f, g }; }
    const rel = (o.head - w.pos.x) * o.mv, dx = rel < 0 ? -rel : rel > o.len ? rel - o.len : 0, dz = Math.abs(o.z - w.pos.z), r = Math.hypot(dx, dz), v = 0.34 / (1 + r / 9), t = a.currentTime; S.snd.g.gain.setTargetAtTime(v, t, 0.12); S.snd.f.frequency.setTargetAtTime(170 + 900 / (1 + r / 8), t, 0.12);
    while (o.cl < o.parts.length && rel > o.parts[o.cl].off) { const k = 0.2 / (1 + dz / 6); for (const e of [0, 0.13, 0.34, 0.47]) noise(0.05, k, 520 + (o.cl % 3) * 60, e); o.cl++; } }; // レールの継ぎ目
  StationWalk.prototype._tsuuka = function (dt) {
    if (!this.ctx || !this.scene) return; let S = this._tsu; if (!S || S.ctx !== this.ctx) { drop(this); S = this._tsu = Object.assign({ ctx: this.ctx, o: null }, plan(this) || { off: true }); }
    if (S.off) return; if (this.cine) { drop(this); S.t = 60; return; }
    const o = S.o; if (!o) { if (this._ffTarget != null || this.state.boarded) return; S.t -= dt; if (S.t <= 0 && !spawn(this)) S.t = 12; return; }
    uL.value = 0.25 * skyFor(this.clock).night * (this.ctx.type === 'small' ? 0.3 : 1);
    o.head += o.mv * o.v * dt; place(o); sound(this, o);
    if (!o.horn && o.head * o.mv > -170) { o.horn = true; SE.horn(); }
    if (!o.met && (o.head - this.pos.x) * o.mv > -12) { o.met = true; this._toast(`🚂 通過：貨物列車（${esc(o.name)} ${o.parts.length - 1}両）`, 3600); }
    if (o.head * o.mv - o.len > FAR) { drop(this); S.t = S.gap * (0.7 + 0.6 * hs(`${this.ctx.name}|g${S.n}`)); } };
  const tick0 = StationWalk.prototype._trainTick, close0 = StationWalk.prototype.close;
  StationWalk.prototype._trainTick = function (dt) { this._tsuuka(dt);
    const o = this._tsu && this._tsu.o, s = this.state; if (o && s.waiting && s.pick && !this.train && this._ffTarget == null) { const t = this.ctx.L.tracks.find((q) => q.no === s.pick.track) || this.ctx.L.tracks[0]; if (t && Math.abs(t.zc - o.z) < 1) return; } // 同じ線路を通過している間は、乗る列車を待たせる
    return tick0.call(this, dt); };
  StationWalk.prototype.close = function () { drop(this); this._tsu = null; return close0.apply(this, arguments); };
})();
