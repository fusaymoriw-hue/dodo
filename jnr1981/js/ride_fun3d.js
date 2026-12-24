// v15.78f1 車窓の遊び：すれ違う列車（本物の24hダイヤ＋貨物列車）・単線の駅での行き違い・踏切の警報灯・並ぶ線路の列車。
// station_walk3d.js の中の道具（window.__swKit）を使って StationWalk に足す。station_walk3d.js のあとに読む。
(function () {
  const K = window.__swKit; if (!K) return;
  const { ac, T, rideMats, box, cyl, sph, staticMerge, StationWalk, landRowAt, skyFor, buildTrain, Q, carsFor, CAR_LEN, noise, beep, disposeTree, matCache, shortName, esc, RIDE_CH } = K;
  // ===== v15.78f1 車窓の遊び①：すれ違う列車（本物の24hダイヤ＋貨物列車）・単線の駅での行き違い・踏切の警報灯 =====
  let HUB_TR = null; // 駅（ハブ）→ そこに止まる・通る列車 [{tr, i}]
  const hubTrains = () => { if (HUB_TR) return HUB_TR; HUB_TR = new Map(); const rf = window.jnrApp && window.jnrApp.liveRail && window.jnrApp.liveRail.routeFinder, S = rf && rf.schedule; if (!S) return HUB_TR;
    for (const tr of S.trains) if (tr.type !== 'ferry' && tr.type !== 'shinkansen') tr.stops.forEach((s, i) => { let L = HUB_TR.get(s.st); if (!L) HUB_TR.set(s.st, L = []); L.push({ tr, i }); }); return HUB_TR; };
  const OPP_V = { limited: 29, bluetrain: 26, retro: 18, kiha: 19, shonan: 22 };
  const hsh1 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };
  // 自分の列車の区間 a→b（ハブ）で、b→a に走る列車と出会う時刻（分）。おたがい等速とみて、走った割合の和が1になる時
  const meetsOn = (tr, k, elec) => {
    const a = tr.stops[k], b = tr.stops[k + 1]; if (!a || !b) return [];
    const ta0 = a.dep, ta1 = b.arr; if (!(ta1 > ta0)) return [];
    const out = [], H = hubTrains(), seen = new Set();
    for (const { tr: o, i } of H.get(b.st) || []) { if (o === tr || seen.has(o)) continue; const j = o.stops.findIndex((q, jj) => jj > i && q.st === a.st); if (j < 0) continue; seen.add(o);
      let tb0 = o.stops[i].dep, tb1 = o.stops[j].arr; if (!(tb1 > tb0)) continue; const sh = Math.round(((ta0 + ta1) / 2 - (tb0 + tb1) / 2) / 1440) * 1440; tb0 += sh; tb1 += sh;
      const D1 = ta1 - ta0, D2 = tb1 - tb0, t = (1 + ta0 / D1 + tb0 / D2) / (1 / D1 + 1 / D2);
      if (t >= Math.max(ta0, tb0) && t <= Math.min(ta1, tb1)) out.push({ t, tr: o, v: (OPP_V[o.car] || 20) * (o.type === 'local' ? 0.85 : 0.95) }); }
    // 貨物列車（1981年はまだ多い）。時刻は区間と時間から決まる作り物（ダイヤにはないので、くじ引き）
    const perH = (elec ? 2.4 : 0.8) * (tr.car === 'shonan' && /国電|山手|中央線快速|京浜東北|総武|大阪環状/.test(tr.name || '') ? 0 : 1);
    for (let hr = Math.floor(ta0 / 60); hr <= Math.floor(ta1 / 60); hr++) { const key = `${a.st}|${b.st}|${hr}`, r = hsh1(key), n = r < perH - Math.floor(perH) ? Math.ceil(perH) : Math.floor(perH);
      for (let q = 0; q < n; q++) { const t = hr * 60 + hsh1(key + q) * 60; if (t > ta0 + 0.3 && t < ta1 - 0.3) out.push({ t, freight: true, kind: ['koki', 'wam', 'taki', 'koki', 'mix'][Math.floor(hsh1(key + 'k' + q) * 5)], n: 8 + Math.floor(hsh1(key + 'n' + q) * 14), v: 18 + hsh1(key + 'v' + q) * 6 }); } }
    return out;
  };
  // 貨車（かんたんな形を1つにまとめる）。長さ L・形の種類
  const WAGON = { wam: 9.9, taki: 13.6, koki: 19.6, yo: 7.6 };
  const buildWagon = (kind, k) => {
    const g = new T.Group(), M = rideMats(), L = WAGON[kind];
    const vb = (w, h, d, x, y, z, col) => { const m = box(g, w, h, d, x, y, z, M.vc); m.userData.col = col; return m; };
    const wh = (x) => { for (const z of [-0.8, 0.8]) { const c = new T.Mesh(cyl(0.43, 0.43, 0.14, 10), M.vc); c.rotation.x = Math.PI / 2; c.position.set(x, -0.62, z); c.userData.col = '#26231f'; g.add(c); } };
    const bog = (x) => { vb(2.4, 0.35, 2.1, x, -0.75, 0, '#1c1b19'); wh(x - 0.85); wh(x + 0.85); };
    if (kind === 'wam') { const col = ['#5b3326', '#5b3326', '#4e2c22', '#6a3a2a'][k % 4]; vb(L - 0.3, 0.35, 2.6, 0, -0.45, 0, '#222'); vb(L - 0.6, 2.55, 2.75, 0, -0.1, 0, col); vb(L - 0.5, 0.18, 2.85, 0, 2.45, 0, '#5d5a55');
      for (const z of [-1.39, 1.39]) { for (const dx of [-2.3, 2.3]) vb(2.0, 2.3, 0.04, dx, 0.0, z, '#4a281e'); for (let x = -4.2; x <= 4.2; x += 0.7) vb(0.06, 2.4, 0.05, x, -0.05, z, '#43241b'); }
      wh(-2.7); wh(2.7); vb(L - 1.5, 0.3, 1.6, 0, -0.75, 0, '#1c1b19'); }
    else if (kind === 'taki') { const col = ['#1d1f22', '#1d1f22', '#2d3a55', '#8a8f94'][k % 4]; vb(L - 0.4, 0.4, 2.4, 0, -0.45, 0, '#1a1a1a');
      const tk = new T.Mesh(cyl(1.32, 1.32, L - 1.6, 14), M.vc); tk.rotation.z = Math.PI / 2; tk.position.set(0, 1.25, 0); tk.userData.col = col; g.add(tk);
      for (const s of [-1, 1]) { const e = new T.Mesh(sph(1.32, 12, 8), M.vc); e.scale.set(0.35, 1, 1); e.position.set(s * (L / 2 - 0.8), 1.25, 0); e.userData.col = col; g.add(e); }
      vb(1.4, 0.5, 1.4, 0, 2.5, 0, col); vb(L - 2, 0.05, 0.6, 0, 2.6, 0, '#5d5a55'); bog(-L / 2 + 2.2); bog(L / 2 - 2.2); }
    else if (kind === 'koki') { vb(L - 0.3, 0.45, 2.5, 0, -0.45, 0, '#22252a'); vb(L - 0.3, 0.12, 2.6, 0, 0.0, 0, '#3a3f45');
      const CC = ['#3c5f86', '#7a3b2e', '#6b7d55', '#c8c2b0', '#3c5f86', '#a35a2a']; let n = 0;
      for (const cx of [-6.3, -2.1, 2.1, 6.3]) { if (hsh1(`c${k}|${cx}`) < 0.12) continue; const col = CC[Math.floor(hsh1(`cc${k}|${cx}`) * CC.length)]; vb(3.7, 2.45, 2.45, cx, 0.12, 0, col); vb(3.72, 0.1, 2.47, cx, 2.5, 0, '#d8d4ca'); for (const z of [-1.24, 1.24]) vb(0.05, 2.3, 0.04, cx, 0.2, z, '#2a2a2a'); n++; }
      void n; bog(-L / 2 + 2.3); bog(L / 2 - 2.3); }
    else { vb(L - 0.3, 0.35, 2.4, 0, -0.45, 0, '#222'); vb(L - 2.6, 2.5, 2.7, 0, -0.1, 0, '#2a2523'); vb(L - 2.4, 0.15, 2.8, 0, 2.4, 0, '#55524d'); vb(0.4, 0.5, 0.6, 1, 2.55, 0, '#3a3a3a'); // ヨ8000（車掌車）
      for (const z of [-1.36, 1.36]) for (const dx of [-1.6, 1.6]) vb(0.9, 0.7, 0.04, dx, 1.0, z, '#c9d4dc'); for (const s of [-1, 1]) { vb(1.2, 0.08, 2.5, s * (L / 2 - 0.7), 0.0, 0, '#333'); vb(0.06, 1.0, 2.5, s * (L / 2 - 0.15), 0.0, 0, '#333'); }
      wh(-2.0); wh(2.0); }
    staticMerge(g); return g; };

  StationWalk.prototype._rideFunStart = function () { // 乗り始めに、この先の区間ですれ違う列車を数える
    const c = this.cine, R = c.R, tr = this.state.pick.tr; R.opp = []; R.meets = []; R.pendX = []; R.meetN = R.meetN || 0;
    const k0 = Math.max(0, tr.stops.indexOf(this.state.pick.next) - 1);
    for (let k = k0; k < Math.min(tr.stops.length - 1, k0 + 40); k++) R.meets.push(...meetsOn(tr, k, R.elec));
    const now = this.clock; R.meets = R.meets.map((m) => { const sh = Math.round((now - m.t) / 1440) * 1440; return Object.assign(m, { t: m.t + sh }); }).filter((m) => m.t > now + 0.15).sort((a, b) => a.t - b.t);
  };
  // 線路（u）の上の、となりの線路（dz）の点
  const sideAt = (R, u, dz) => { const f = R.F(u); return { x: f.x + dz * Math.sin(f.phi), z: f.z + dz * Math.cos(f.phi), phi: f.phi }; };
  const dblAt = (R, u) => { const row = landRowAt(R, (u - R.uDep) * (R.dir || 1)), n = row && row.length > 30 && row[30] !== 255 && row[30] > 0 ? row[30] : 0; return n ? n >= 2 : R.double; };

  StationWalk.prototype._spawnOpp = function (m, how) {
    const c = this.cine, R = c.R, t = this.train, ds = t.dirSign, night = skyFor(this.clock).night >= 0.5, camU = t.x + c.carX + c.lx;
    const o = { m, parts: [], how, v: how === 'arrive' ? 13 : R.mode === 'stopped' || R.mode === 'brake' ? Math.min(m.v, 16) : m.v, g: new T.Group(), built: false };
    const dir = ds > 0 ? 'up' : 'down';
    if (m.freight) { const [la, lo] = R.envAt || [35, 137], lk = !R.elec || R.region === 'hokkaido' ? ['DD51'] : la < 34 && lo < 131.95 ? ['ED76', '#b8322a'] : la > 37.05 && lo > 139.95 ? ['ED75', '#b8322a'] : (la > 36.2 && lo < 139.6 && R.region === 'snow') || (la > 38.4 && lo < 140.3) ? ['EF81', '#d9798a'] : la > 35.3 && la < 36.7 && lo > 137.6 && lo < 139.15 ? ['EF64', '#2b4c9b'] : ['EF65', '#2b4c9b']; // v15.78f56 貨物の機関車は地域で（九州 ED76・東北 ED75・日本海側 EF81・中央線 EF64・非電化と北海道 DD51。どこでも EF65 だった）
      const fake = { id: `kamotsu${Math.round(m.t * 10)}`, name: '', dest: '', car: lk[0] === 'DD51' ? 'retro' : 'bluetrain', type: 'exp', dir, locoName: lk[0], locoCol: lk[1] };
      const lg = buildTrain(fake, 2, night, dir === 'up' ? 0 : 1, {}); o.parts.push({ g: lg, off: 9 });
      let off = 18.5, n = Math.min(m.n, Q() ? 22 : 12); for (let k = 0; k < n; k++) { const kind = m.kind === 'mix' ? ['wam', 'taki', 'wam', 'koki'][k % 4] : m.kind, L = WAGON[kind] + 0.6; o.parts.push({ g: buildWagon(kind, k + Math.round(m.t)), off: off + L / 2 }); off += L; }
      if (m.kind !== 'koki') o.parts.push({ g: buildWagon('yo', 1), off: off + WAGON.yo / 2 + 0.3 });
      o.label = `貨物列車（${lk[0]}＋${{ koki: 'コンテナ車', wam: '有がい車', taki: 'タンク車', mix: 'いろいろな貨車' }[m.kind]}）`; }
    else { const trP = Object.assign(Object.create(m.tr), { dir }), n = Math.min(carsFor(m.tr, { len: 400 }), Q() ? 12 : 7), sh = {};
      for (let j = 0; j < n; j++) { const cg = buildTrain(trP, n, night, j, sh); o.parts.push({ g: cg, off: (ds > 0 ? j : n - 1 - j) * CAR_LEN }); }
      o.label = `${m.tr.typeLabel || '普通'} ${shortName(m.tr) || ''} ${m.tr.dest}行`.replace(/\s+/g, ' '); }
    o.parts.forEach((p) => o.g.add(p.g)); this.rw.add(o.g);
    o.len = o.parts[o.parts.length - 1].off + 10;
    const dz = R.dz2; o.dz = dz;
    if (how === 'arrive') { // 駅で行き違い：となりの線に入って止まる（単線なら待避線を足して、こちらは相手が着くまで待つ）
      o.uHead = camU + ds * 420; o.stopAt = camU - ds * Math.min(60, o.len * 0.4); const single = !dblAt(R, camU); if (single) R.holdOpp = true; o.hold = single;
      if (single) {
      const lp = new T.Group(), M = rideMats(); for (let u = camU - 260; u <= camU + 260; u += 10) { const p = sideAt(R, u, dz), q = new T.Group(); q.position.set(p.x, 0, p.z); q.rotation.y = p.phi;
        const b = box(q, 10.2, 0.12, 3.2, 0, -1.03, 0, M.bal || M.vc); b.userData.col = '#8a8478'; for (let x = -4.5; x < 5; x += 1) { const s = box(q, 0.22, 0.07, 2.1, x, -0.92, 0, M.vc); s.userData.col = '#5a4a3a'; } for (const sd of [-0.53, 0.53]) box(q, 10.05, 0.13, 0.07, 0, -0.92, sd, M.rail); lp.add(q); }
      staticMerge(lp); o.loop = lp; this.rw.add(lp); } }
    else o.uHead = camU + ds * 560;
    R.opp.push(o); return o;
  };

  let SPD_AT = 0, SPD_V = -1, SPD_C = null; setInterval(() => { if (performance.now() - SPD_AT > 1500) { document.querySelectorAll('.sw-speed').forEach((e) => { e.style.display = 'none'; }); if (MOT) MOT.set(0, 0, 0); } }, 1000);
  // v15.78f3 走る音：電車はモーターのうなり（力行で高く大きく、惰行で静か）、気動車はエンジン、どの車もレールの転がる音
  let MOT = null;
  const motor = () => { if (MOT) return MOT; const a = ac(); if (!a) return null;
    const out = a.createGain(); out.gain.value = 0; out.connect(a.destination);
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(out);
    const o1 = a.createOscillator(), o2 = a.createOscillator(), g1 = a.createGain(), g2 = a.createGain(); o1.type = 'sawtooth'; o2.type = 'triangle'; g1.gain.value = 0; g2.gain.value = 0; o1.connect(g1); o2.connect(g2); g1.connect(lp); g2.connect(lp); o1.start(); o2.start();
    const n = a.sampleRate * 2, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 6; }
    const ns = a.createBufferSource(); ns.buffer = b; ns.loop = true; const nf = a.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 300; const ng = a.createGain(); ng.gain.value = 0; ns.connect(nf); nf.connect(ng); ng.connect(out); ns.start();
    const T0 = () => a.currentTime;
    MOT = { set: (vol, f, roll, kind) => { const t = T0() + 0.12; out.gain.setTargetAtTime(vol > 0 || roll > 0 ? 1 : 0, T0(), 0.2);
      if (kind === 'diesel') { o1.frequency.setTargetAtTime(28 + f * 0.6, T0(), 0.3); o2.frequency.setTargetAtTime(56 + f * 1.2, T0(), 0.3); } else { o1.frequency.setTargetAtTime(Math.max(30, f), T0(), 0.08); o2.frequency.setTargetAtTime(Math.max(30, f * 1.5), T0(), 0.08); }
      g1.gain.setTargetAtTime(vol, T0(), 0.15); g2.gain.setTargetAtTime(vol * 0.6, T0(), 0.15); ng.gain.setTargetAtTime(roll, T0(), 0.3); nf.frequency.setTargetAtTime(160 + roll * 2600, T0(), 0.3); void t; } };
    return MOT; };
  StationWalk.prototype._rideFun = function (dt) {
    const c = this.cine, R = c && c.R; if (!R || !this.rw) return; if (!R.meets) this._rideFunStart();
    const t = this.train, ds = t.dirSign, camU = t.x + c.carX + c.lx, now = this.clock;
    { const row = landRowAt(R, (camU - R.uDep) * ds), inT = !!(row && row[7] === 1) && R.mode !== 'stopped', m = matCache.winRefl; if (m) m.opacity += ((inT ? 0.12 : 0) - m.opacity) * Math.min(1, dt * 3); } // v15.78f1 トンネルでは窓に車内が映る
    if (matCache.surf) matCache.surf.opacity = 0.42 + 0.24 * Math.max(0, Math.sin(performance.now() / 1300)); // v15.78f3 波が寄せては返す
    { const m = motor(); if (m) { const car = this.state && this.state.pick && this.state.pick.tr && this.state.pick.tr.car, emu = car === 'shonan' || car === 'limited', dsl = car === 'kiha', kmh = R.v * 3.6, pwr = R.mode === 'run' && !R.coast && !R.cbrk && R.v > 0.3, brk = R.mode === 'brake' || R.cbrk, tun = (landRowAt(R, (camU - R.uDep) * ds) || [])[7] === 1;
      const roll = R.v < 0.3 ? 0 : Math.min(0.09, 0.012 + R.v * 0.0035) * (tun ? 1.8 : 1);
      if (emu) m.set(pwr ? 0.028 : brk && kmh > 8 ? 0.012 : 0, kmh * 13 + 40, roll, 'emu'); else if (dsl) m.set(R.mode === 'stopped' ? 0.02 : pwr ? 0.05 : 0.018, pwr ? 40 + kmh : 20, roll, 'diesel'); else m.set(0, 0, roll, 'loco'); } }
    { let el = this.root && this.root.querySelector('.sw-speed'); if (this.root && !el) { el = document.createElement('div'); el.className = 'sw-speed'; el.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:12px;background:rgba(15,23,42,.72);color:#e2e8f0;font:700 13px/1.2 system-ui,sans-serif;padding:5px 10px;border-radius:8px;pointer-events:none;z-index:5'; this.root.appendChild(el); }
      if (el) { SPD_AT = performance.now(); el.style.display = ''; const kmh = Math.round(R.v * 3.6); if (kmh !== SPD_V || (R.coast + 2 * !!R.cbrk) !== SPD_C) { SPD_V = kmh; SPD_C = R.coast + 2 * !!R.cbrk; el.textContent = R.mode === 'stopped' ? '停車中' : `時速 ${kmh} km${R.mode === 'brake' || R.cbrk ? '・ブレーキ' : R.coast ? '・惰行' : '・力行'}`; } } } // v15.78f1 速度計（乗り鉄むけ）
    // 早送りで過ぎたものは捨てる
    while (R.meets.length && R.meets[0].t < now - 0.4) R.meets.shift();
    if (R.meets.length && R.opp.filter((o) => !o.par).length < 2 && this._ffTarget == null) { const m = R.meets[0], lead = 560 / Math.max(8, (R.v || 0) + m.v) / 60;
      if (now >= m.t - lead) { R.meets.shift();
        let ok = true; for (let u = 0; u <= 560; u += 40) if (!dblAt(R, camU + ds * u)) { ok = false; break; }
        if (ok) this._spawnOpp(m, R.mode === 'stopped' && m.tr && (m.tr.type === 'local' || m.tr.type === 'mixed') ? 'arrive' : 'run'); else R.pendX.push(m); } }
    if (R.mode === 'stopped' && R.pendX.length && !R.opp.some((o) => !o.par) && R.stopT > 1.5) { const m = R.pendX.shift(); if (now - m.t < 15) this._spawnOpp(m, 'arrive'); }
    if (R.mode !== 'stopped' && R.pendX.length) R.pendX = R.pendX.filter((m) => now - m.t < 15);
    this._parTick(dt);
    // 見どころで向いた顔を11秒で元の向きへ（その間に自分で動かしたらそのまま）
    if (this._spotBack && (now > this._spotBack.at || now < this._spotBack.at - 1)) { const b = this._spotBack; this._spotBack = null; if (!this._dragging && this._lastDrag === b.drag && c.stage === 'seated') this.yawTarget = b.back + (c.theta || 0); }
    // 見本の区間（小田原→熱海）は、座ったら海の見える側の席へ
    if (R.show && !R.seaSeat && c.stage === 'seated' && R.mode !== 'stopped') { R.seaSeat = true; const q = R.show.at((camU - R.uDep) * ds);
      if (q && R.show.loc(q.p, q.p.d.sea) !== this._visZ() && this._swapSeat()) { this._toast('🌊 海の見える側の空いた席へ移ります', 3500); this._rideDo('swap'); } }
    // v15.78f39 全国の海ぞい：この先2kmが片がわだけ海なら、座ったときに一度だけ海の見える側の席へ（見本の区間と同じ）
    if (!R.show && !R.seaSeat && K.seaNat && c.stage === 'seated' && R.mode !== 'stopped' && now > (R.seaChkT || 0)) { R.seaChkT = now + 0.3; const cnt = { 1: 0, '-1': 0 };
      for (let k = 0; k <= 10; k++) { const sv = (camU + ds * k * 200 - R.uDep) * ds; for (const sd of [1, -1]) { const n = K.seaNat(R, sv, sd); if (n && n.shore < 150) cnt[sd]++; } }
      const best = cnt[1] >= 4 && cnt[-1] <= 1 ? 1 : cnt[-1] >= 4 && cnt[1] <= 1 ? -1 : 0;
      if (best) { R.seaSeat = true; if (best !== this._visZ() && this._swapSeat()) { this._toast('🌊 この先は海ぞい。海の見える側の空いた席へ移ります', 3500); this._rideDo('swap'); } } }
    for (const o of R.opp.slice()) { if (o.par) continue;
      if (o.how === 'arrive') { const rem = (o.uHead - o.stopAt) * ds; if (rem > 0.05) { o.v = Math.min(13, Math.max(0.6, Math.sqrt(2 * 0.55 * rem))); o.uHead -= ds * Math.min(rem, o.v * dt); } else { o.v = 0; o.stopT = (o.stopT || 0) + dt; if (o.stopT > 4 && o.hold) R.holdOpp = false; } }
      else o.uHead -= ds * o.v * dt;
      for (const p of o.parts) { const u = o.uHead + ds * p.off, q = sideAt(R, u, o.dz); p.g.position.set(q.x, 0, q.z); p.g.rotation.y = q.phi; }
      const dHead = (o.uHead - camU) * ds; // 正：前にいる
      if (!o.looked && o.how === 'run' && dHead < ((R.v || 0) + o.v) * 4.5 && c.stage === 'seated' && !this._dragging && !(this._lastDrag && performance.now() - this._lastDrag < 6000)) { o.looked = true; const vzO = Math.sign(o.dz) || 1; // 向かいの窓へ顔を向けて、来る列車を見る
        this._oppLook = { back: this.yawTarget != null ? this.yawTarget - (c.theta || 0) : (c.seat ? c.seat.look : null) }; const same = Math.sign(Math.cos(this.yaw - (c.theta || 0))) === vzO; o.side = vzO === ds ? '右' : '左'; if (same) { const fx = Math.sign(Math.sin(this.yaw - (c.theta || 0))) || ds; this.yawTarget = (vzO > 0 ? 0.3 * fx : Math.PI - 0.3 * fx) + (c.theta || 0); this.pitch = -0.02; } else this._oppLook = null; } // 反対側の窓なら向きは変えない（字幕で知らせる）
      if (o.looked && !o.unlooked && dHead < -(o.len + 10) && this._oppLook) { o.unlooked = true; if (!this._dragging && this._oppLook.back != null) this.yawTarget = this._oppLook.back + (c.theta || 0); this._oppLook = null; }
      if (!o.met && dHead < 25) { o.met = true; R.meetN++; this._toast(`↔ ${o.side ? `${o.side}の窓で` : ''}すれちがい：${esc(o.label)}`, 2600); if (o.how !== 'arrive') { const rel = (R.v || 0) + o.v, dur = Math.min(6, o.len / Math.max(5, rel));
          noise(Math.max(0.8, dur), 0.16, 900); noise(0.25, 0.22, 2400); c.bump = 0.7; for (let k = 0; k < Math.min(40, o.len / 10); k++) noise(0.04, 0.08, 1400, (k * 10) / Math.max(5, rel)); if (hsh1(o.label + Math.round(now)) < 0.3) { beep(300, 0.5, 'sawtooth', 0.025, 0.1); beep(360, 0.5, 'sawtooth', 0.02, 0.1); } } }
      if ((o.uHead - camU) * ds < -(o.len + 250) || (o.how === 'arrive' && R.mode !== 'stopped' && Math.abs(camU - o.stopAt) > 400)) { this.rw.remove(o.g); disposeTree(o.g); if (o.loop) { this.rw.remove(o.loop); disposeTree(o.loop); } R.opp.splice(R.opp.indexOf(o), 1); if (o.hold) R.holdOpp = false; }
    }
    // 踏切：近づくと赤い灯が交互に点く
    if (R.cross) { const blink = Math.floor(performance.now() / 420) % 2;
      for (const q of R.cross) { const near = Math.abs(camU - q.x) < 170;
        if (near && !q.lamp && q.cx != null) { const M = matCache.xOn || (matCache.xOn = new T.MeshBasicMaterial({ color: '#ff2a1a' })), Mo = matCache.xOff || (matCache.xOff = new T.MeshBasicMaterial({ color: '#3a0d0a' }));
          const f = R.F(q.cx), cs = Math.cos(f.phi), sn = Math.sin(f.phi), g = new T.Group(); q.ls = [];
          for (const s of q.sd || [-1, 1]) for (const dzl of [-0.27, 0.27]) { const lx = q.x - s * 3.0 + dzl - q.cx, lz = s * q.zo, m = new T.Mesh(sph(0.13, 12, 8), Mo); m.position.set(f.x + lx * cs + lz * sn, 1.3, f.z - lx * sn + lz * cs); g.add(m); q.ls.push({ m, k: dzl < 0 ? 0 : 1 }); }
          q.lamp = g; this.rw.add(g); }
        if (q.lamp) { for (const l of q.ls) l.m.material = l.k === blink ? matCache.xOn : matCache.xOff; if (!near && Math.abs(camU - q.x) > 260) { this.rw.remove(q.lamp); q.lamp = null; } } } }
  };

  // ===== v15.78f1 並ぶ線路を走る列車：新幹線（0系）と私鉄・路面電車 =====
  const parAt = (R, u, s, want) => { const e = R.parTr && R.parTr.get(`${Math.floor(u / RIDE_CH)}|${s}`); return e && e.n > 0 && want.includes(e.kd) ? e : null; }; // 並ぶ線路（景色の区画が描いた位置）
  const PAR_LOOK = [['#e8e2cf', '#1e3a8a'], ['#5a1a1a', '#5a1a1a'], ['#d9d4c3', '#c2410c'], ['#2f6f4f', '#e7dfc6'], ['#c9c4b4', '#b91c1c'], ['#8a8f96', '#1d4ed8']];
  const buildParCar = (kind, lead, tail, seed, night) => { // kind 'shin' | 'emu' | 'tram'
    const g = new T.Group(), M = rideMats(), vb = (w, h, d, x, y, z, col) => { const m = box(g, w, h, d, x, y, z, M.vc); m.userData.col = col; return m; };
    const win = night ? '#f5d98a' : '#2a3440';
    if (kind === 'shin') { const L = 24.6; vb(L, 2.9, 3.35, 0, 0.15, 0, '#f1efe8'); vb(L - 0.2, 0.75, 3.4, 0, 1.45, 0, '#1f4aa0'); for (let x = -L / 2 + 1.6; x < L / 2 - 1.2; x += 1.25) vb(0.85, 0.5, 3.42, x, 1.55, 0, win); vb(L, 0.45, 3.4, 0, 0.0, 0, '#1f4aa0'); vb(L - 0.4, 0.3, 3.0, 0, 3.05, 0, '#d9d6cd');
      for (const bx of [-8.8, 8.8]) vb(2.6, 0.6, 2.4, bx, -0.6, 0, '#2a2a2a');
      for (const [on, sgn] of [[lead, 1], [tail, -1]]) if (on) { const n = new T.Mesh(sph(1.7, 14, 10), M.vc); n.scale.set(2.6, 0.95, 1.0); n.position.set(sgn * (L / 2), 1.05, 0); n.userData.col = '#f1efe8'; g.add(n);
        const b = new T.Mesh(sph(1.72, 14, 10), M.vc); b.scale.set(2.62, 0.42, 1.01); b.position.set(sgn * (L / 2), 0.35, 0); b.userData.col = '#1f4aa0'; g.add(b);
        vb(1.4, 0.45, 2.6, sgn * (L / 2 + 1.3), 1.9, 0, '#1b2430'); const hl = new T.Mesh(sph(0.28, 8, 6), M.vc); hl.position.set(sgn * (L / 2 + 3.9), 0.85, 0); hl.userData.col = '#f6f1d0'; g.add(hl); } }
    else { const [body, band] = PAR_LOOK[seed % PAR_LOOK.length], L = kind === 'tram' ? 12.5 : 19.5, H = kind === 'tram' ? 2.6 : 2.9; vb(L, H, 2.8, 0, -0.35, 0, body); vb(L - 0.1, 0.45, 2.84, 0, 0.35, 0, band);
      for (let x = -L / 2 + 1.4; x < L / 2 - 1; x += 1.6) vb(1.0, 0.85, 2.86, x, 1.0, 0, win); for (const dx of [-L / 3, 0, L / 3]) vb(1.2, 1.9, 2.87, dx, -0.1, 0, '#3a3f45');
      vb(L - 0.3, 0.2, 2.5, 0, H - 0.35, 0, '#6b6f74'); if (kind !== 'tram') for (const bx of [-L / 2 + 2.6, L / 2 - 2.6]) vb(2.3, 0.6, 2.2, bx, -0.95, 0, '#222');
      if (lead || tail) for (const [on, sgn] of [[lead, 1], [tail, -1]]) if (on) vb(0.08, 0.9, 2.0, sgn * (L / 2 + 0.02), 1.0, 0, '#1b2430'); }
    staticMerge(g); return g; };

  StationWalk.prototype._parSpawn = function (kind, sameDir, label, v) { // 並ぶ線路に列車を出す
    const c = this.cine, R = c.R, t = this.train, ds = t.dirSign, camU = t.x + c.carX + c.lx, want = kind === 'shin' ? [4] : [1, 2, 3];
    let side = 0; for (const s of [-1, 1]) for (let u = 0; u <= 270; u += 25) if (!side && parAt(R, camU + ds * u, s, want)) side = s; if (!side) return null;
    let P0 = null; for (let u = 0; u <= 270 && !P0; u += 25) P0 = parAt(R, camU + ds * u, side, want); const kd = P0 ? P0.kd : 2, k2 = kind === 'shin' ? 'shin' : kd === 3 ? 'tram' : kd === 1 ? 'jnr' : 'emu';
    const night = skyFor(this.clock).night >= 0.5, n = k2 === 'shin' ? (Q() ? 16 : 8) : k2 === 'tram' ? 1 : (Q() ? 6 : 4), L = k2 === 'shin' ? 25 : k2 === 'tram' ? 13 : k2 === 'jnr' ? CAR_LEN : 20, seed = Math.floor(hsh1(`${R.seed}|${Math.round(camU / 3000)}`) * 6);
    const od = sameDir ? ds : -ds, o = { par: true, side, want, od, v, parts: [], g: new T.Group(), len: n * L, label };
    if (k2 === 'jnr') { o.label = o.label.replace('となりの線路の電車', 'となりの線路（国鉄）の電車'); o.jnr = true; }
    const fakeJ = { id: `par${Math.round(camU)}`, name: hsh1(`${camU}j`) < 0.5 ? '快速' : '普通', dest: '', car: 'shonan', type: 'local', dir: 'down' }, shJ = {};
    for (let j = 0; j < n; j++) { const cg = k2 === 'jnr' ? buildTrain(fakeJ, n, night, j, shJ) : buildParCar(k2, j === 0, j === n - 1, seed, night); cg.rotation.order = 'YXZ'; o.parts.push({ g: cg, off: (j + 0.5) * L }); o.g.add(cg); }
    o.uHead = sameDir ? camU - ds * (k2 === 'shin' ? 450 : 260) : camU + ds * (k2 === 'shin' ? 1000 : 600);
    this.rw.add(o.g); R.opp.push(o); return o; };

  StationWalk.prototype._parTick = function (dt) { // 並ぶ線路の列車を動かす・出す
    const c = this.cine, R = c.R, t = this.train, ds = t.dirSign, camU = t.x + c.carX + c.lx, now = this.clock;
    if (this._ffTarget == null && R.mode !== 'stopped' && !R.opp.some((o) => o.par)) {
      R.parNext = R.parNext || { shin: now + 0.6 + hsh1(`${R.seed}s`) * 2.5, emu: now + 0.4 + hsh1(`${R.seed}e`) * 3 };
      if (now > R.parNext.shin) { R.parNext.shin = now + 2.5 + hsh1(`${R.seed}|${Math.round(now * 10)}`) * 3.5; const same = hsh1(`${now}x`) < 0.35; const nm = same ? 'ひかり' : hsh1(`${now}k`) < 0.5 ? 'こだま' : 'ひかり';
        this._parSpawn('shin', same, `新幹線「${nm}」（0系）${same ? 'に追い抜かれる' : 'とすれちがい'}`, 55); }
      else if (now > R.parNext.emu) { R.parNext.emu = now + 2 + hsh1(`${R.seed}|${Math.round(now * 10)}e`) * 4; const same = hsh1(`${now}y`) < 0.45;
        this._parSpawn('emu', same, `となりの線路の電車${same ? 'と並走' : 'とすれちがい'}`, same ? Math.max(10, R.v || 15) + 4 + hsh1(`${now}z`) * 4 : 18); } }
    for (const o of R.opp.slice()) { if (!o.par) continue;
      o.uHead += o.od * o.v * dt; let vis = 0;
      for (const p of o.parts) { const u = o.uHead - o.od * p.off, P = parAt(R, u, o.side, o.want); if (!P) { p.g.visible = false; continue; } vis++;
        const zz = P.z + (P.n === 2 ? -2.1 * o.od : 0), q = sideAt(R, u, zz), slope = 0;
        p.g.visible = true; p.g.position.set(q.x, P.Hd, q.z); p.g.rotation.y = q.phi - slope + (o.od > 0 ? 0 : Math.PI); }
      const rel = (o.uHead - camU) * ds;
      if (!o.met && Math.abs(rel - (o.od === ds ? 0 : 0)) < 30 && vis) { o.met = true; R.parN = (R.parN || 0) + 1; this._toast(`${o.od === ds ? '⇉' : '↔'} ${esc(o.label)}`, 2600); noise(1.2, 0.08, o.parts.length > 8 ? 1500 : 900); }
      const gone = o.od === ds ? rel > 900 || (rel < -(o.len + 700)) : rel < -(o.len + 250);
      if (gone) { this.rw.remove(o.g); disposeTree(o.g); R.opp.splice(R.opp.indexOf(o), 1); } } };

})();
