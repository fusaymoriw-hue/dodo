// 『連絡船に乗る』— 駅ウォーク3D（station_walk3d.js）の続き：港の駅で連絡船をえらび、甲板から海を渡って向こうの港の駅へ
//  ・青函（青森⇔函館）・宇高（宇野⇔高松）・仁堀（仁方⇔堀江）・宮島（宮島口⇔宮島）の4航路。時刻は本物の時刻表（1980年10月号）から取り込んだ便
//  ・駅の「乗る列車を選ぶ」に ⛴ 連絡船 の便が出る → 甲板に立って出航を待つ → 港が遠ざかり、向こうの港が近づく → 下船して駅へ
//  ・3D鬼ごっこ中は、地図の鬼ごっこと同じく海の上は安全地帯。追跡班は港で次の便を待って渡ってくる（出航前に桟橋に来たら同じ船に乗りこむ）
//  station_walk3d.js の中身は変えず、walk のメソッドを外から包んで足している（3D鬼ごっこの包みの外側にさらに包む）
(function () {
  'use strict';

  const W = () => window.JNR_STATION_WALK;
  const K = () => W() && W()._k;
  const A = () => window.JNR_1981_ALL_STATIONS;
  const D = () => window.JNR_1981_DATA;
  const ONI = () => window.JNR_ONI3D && window.JNR_ONI3D.ferry;
  const RF = () => { const lr = window.jnrApp && window.jnrApp.liveRail; return lr && lr.routeFinder; };
  const mod = (m) => ((m % 1440) + 1440) % 1440;
  const hubOf = (idx) => { const r = A() && A().all[idx]; return r && r[5] === -1 ? r[4] : null; };
  const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => { let x = seed || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const kmLL = (a, b) => { const k = Math.PI / 180, x = (b[1] - a[1]) * k * Math.cos((a[0] + b[0]) / 2 * k), y = (b[0] - a[0]) * k; return Math.hypot(x, y) * 6371; };
  const hubLL = (h) => { const s = D().stations[h]; return s ? [s.lat, s.lon] : null; };

  // 航路ごとの船の大きさ（1981年ごろ：青函は約8,000トン・長さ132m、宇高は約3,000トン・84m、仁堀・宮島は小さな船）
  const ROUTE = (a, b, dur) => { const k = [a, b].sort().join('|');
    if (k === '宇野|高松' && dur && dur < 35) return { name: '宇高ホーバークラフト', L: 26, B: 10, DH: 2.2, vis: 7000, hover: true }; // 1972年からの「かもめ」（23分）。甲板のない船だが、ここでは小さな船の上から見る
    if (k === '函館|青森') return { name: '青函連絡船', L: 132, B: 17.9, DH: 9.5, vis: 14000, big: true };
    if (k === '宇野|高松') return { name: '宇高連絡船', L: 84, B: 15, DH: 6.5, vis: 7000 };
    if (k === '仁方|堀江') return { name: '仁堀連絡船', L: 52, B: 11, DH: 4.2, vis: 9000 };
    if (k === '宮島|宮島口') return { name: '宮島連絡船', L: 36, B: 9, DH: 2.6, vis: 1200 };
    return { name: '連絡船', L: 60, B: 12, DH: 4.5, vis: 6000 }; };

  // この駅から出る連絡船の便（いまの時刻から近い順）
  const sailings = (hub, clock, n) => {
    const rf = RF(), k = K(); if (!rf || !hub || !rf.depIndex[hub]) return [];
    const out = [], seen = new Set();
    for (const e of rf.depIndex[hub]) { const tr = e.tr; if (tr.type !== 'ferry') continue; const s = tr.stops[e.stopIdx], nx = tr.stops[e.stopIdx + 1]; if (!s || !nx || seen.has(tr.id)) continue; seen.add(tr.id);
      out.push({ tr, from: hub, to: nx.st, dep: mod(s.dep), arr: mod(nx.arr), wait: k.ahead(mod(s.dep), clock), dur: k.ahead(mod(nx.arr), mod(s.dep)) }); }
    return out.sort((a, b) => a.wait - b.wait).slice(0, n);
  };

  // 空の色（駅ウォークと同じ時間帯）
  const skyFor = (min) => { const h = (min / 60) % 24;
    if (h < 4.5 || h >= 19.3) return { sky: '#0b1530', fog: '#0b1530', hemi: 0.45, sun: 0.0, night: 1, sea: '#0a1424' };
    if (h < 6.3) return { sky: '#d89a73', fog: '#c9a48a', hemi: 0.9, sun: 0.5, night: 0.5, sea: '#4a5a6e' };
    if (h < 16.3) return { sky: '#9cc7e8', fog: '#b7d3ea', hemi: 1.5, sun: 1.6, night: 0, sea: '#2f5f86' };
    if (h < 18.0) return { sky: '#f0a46a', fog: '#e8b48c', hemi: 1.1, sun: 1.0, night: 0.2, sea: '#4d5a74' };
    return { sky: '#3b3466', fog: '#3b3466', hemi: 0.7, sun: 0.2, night: 0.8, sea: '#1d2440' }; };

  // ---------- 音：波と機関のうなり（自前の小さな音） ----------
  const Sound = {
    ac: null, nodes: [],
    start() { try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const a = this.ac || (this.ac = new AC()); if (a.state === 'suspended') a.resume();
      const n = a.sampleRate * 2, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
      const src = a.createBufferSource(); src.buffer = b; src.loop = true; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; const g = a.createGain(); g.gain.value = 0.16; src.connect(lp).connect(g).connect(a.destination); src.start();
      const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 46; const lp2 = a.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 120; const g2 = a.createGain(); g2.gain.value = 0.0; o.connect(lp2).connect(g2).connect(a.destination); o.start();
      this.nodes = [src, o]; this.engine = g2; } catch (e) { /* 音なしで続ける */ } },
    run(on) { if (this.engine) this.engine.gain.value = on ? 0.05 : 0.012; },
    horn(delay) { const a = this.ac; if (!a) return; const t = a.currentTime + (delay || 0);
      [138, 174].forEach((f) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.value = f; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.15); g.gain.setValueAtTime(0.07, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 2.6); o.connect(lp).connect(g).connect(a.destination); o.start(t); o.stop(t + 2.7); }); },
    stop() { this.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* */ } }); this.nodes = []; this.engine = null; },
  };

  // ---------- 形づくり ----------
  let T = null;
  const M = {}; const mat = (c, opt) => { const key = c + JSON.stringify(opt || {}); return M[key] || (M[key] = new T.MeshLambertMaterial(Object.assign({ color: c }, opt || {}))); };
  const basic = (c, opt) => { const key = 'b' + c + JSON.stringify(opt || {}); return M[key] || (M[key] = new T.MeshBasicMaterial(Object.assign({ color: c }, opt || {}))); };
  const box = (g, w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); g.add(o); return o; };
  const cyl = (g, r0, r1, h, x, y, z, m, seg) => { const o = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg || 12), m); o.position.set(x, y + h / 2, z); g.add(o); return o; };
  // 細かい部品（手すりの柱など）は1つにまとめて描く
  const merged = (list, m) => { const pos = [], nor = [];
    for (const [w, h, d, x, y, z] of list) { const b = new T.BoxGeometry(w, h, d).toNonIndexed(), p = b.attributes.position.array, n = b.attributes.normal.array;
      for (let i = 0; i < p.length; i += 3) { pos.push(p[i] + x, p[i + 1] + y + h / 2, p[i + 2] + z); nor.push(n[i], n[i + 1], n[i + 2]); } b.dispose(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); return new T.Mesh(g, m); };
  const flagTex = () => { const c = document.createElement('canvas'); c.width = 96; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 96, 64); g.fillStyle = '#bc002d'; g.beginPath(); g.arc(48, 32, 19, 0, 7); g.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };

  // 船（へさきが +x）。甲板の高さ DH、歩けるのは後ろの遊歩甲板と両舷の通路
  const buildShip = (R, night, seed) => {
    if (window.__FERRY_FUNE && K().sora && K().sora.q()) return window.__FERRY_FUNE.build({ T, R, seed }); // v15.78f225 当時の写真を手本にした船
    const g = new T.Group(), L = R.L, B = R.B, DH = R.DH, hull = mat('#22384f'), white = mat('#eef0ea'), deck = mat(R.big ? '#6f8064' : '#8a7458'), red = mat('#9b2a22'), rail = mat('#f4f4ef'), dark = mat('#1f2933');
    const xs = -L / 2, xb = L / 2 - B * 0.85; // 船尾と、へさきの三角の付け根
    box(g, xb - xs, DH + 3, B, (xs + xb) / 2, -3, 0, hull); // 船体
    box(g, xb - xs, 0.9, B + 0.04, (xs + xb) / 2, -1.2, 0, red); // 喫水線の赤
    const bow = new T.Mesh(new T.CylinderGeometry(B / Math.sqrt(3), B / Math.sqrt(3), DH + 3, 3), hull); bow.position.set(xb + B / Math.sqrt(3) / 2, (DH + 3) / 2 - 3, 0); bow.rotation.y = -Math.PI / 2; g.add(bow);
    box(g, xb - xs, 0.08, B - 0.1, (xs + xb) / 2, DH - 0.04, 0, deck); // 甲板（船体の上に少し出す）
    const bdeck = new T.Mesh(new T.CylinderGeometry(B / Math.sqrt(3) - 0.05, B / Math.sqrt(3) - 0.05, 0.06, 3), deck); bdeck.position.set(bow.position.x, DH + 0.01, 0); bdeck.rotation.y = -Math.PI / 2; g.add(bdeck);
    // 手すり（舷側＋船尾）
    const posts = [], bars = [];
    for (let x = xs + 0.3; x < xb; x += 2.2) { posts.push([0.06, 1.1, 0.06, x, DH, B / 2 - 0.15]); posts.push([0.06, 1.1, 0.06, x, DH, -B / 2 + 0.15]); }
    for (let z = -B / 2 + 0.2; z < B / 2; z += 2.0) posts.push([0.06, 1.1, 0.06, xs + 0.2, DH, z]);
    bars.push([xb - xs, 0.06, 0.06, (xs + xb) / 2, DH + 1.06, B / 2 - 0.15], [xb - xs, 0.05, 0.05, (xs + xb) / 2, DH + 0.55, B / 2 - 0.15], [xb - xs, 0.06, 0.06, (xs + xb) / 2, DH + 1.06, -B / 2 + 0.15], [xb - xs, 0.05, 0.05, (xs + xb) / 2, DH + 0.55, -B / 2 + 0.15], [0.06, 0.06, B - 0.3, xs + 0.2, DH + 1.06, 0], [0.05, 0.05, B - 0.3, xs + 0.2, DH + 0.55, 0]);
    g.add(merged(posts.concat(bars), rail));
    // ブルワーク（へさき側の白い壁）
    box(g, B * 0.85, 1.1, 0.15, bow.position.x - B * 0.1, DH, B / 2 - 0.5, white).rotation.y = 0.5; box(g, B * 0.85, 1.1, 0.15, bow.position.x - B * 0.1, DH, -B / 2 + 0.5, white).rotation.y = -0.5;
    // 船室（上部構造）：遊歩甲板を後ろに残し、両舷に通路
    const c0 = xs + Math.max(10, L * 0.2), c1 = xb - Math.max(4, L * 0.08), cw = B - 4.6, ch = R.big ? 3.0 : 2.6;
    box(g, c1 - c0, ch, cw, (c0 + c1) / 2, DH, 0, white);
    const t2 = R.big ? 2 : 1; let top = DH + ch;
    for (let i = 0; i < t2; i++) { const s0 = c0 + (c1 - c0) * (0.08 + i * 0.12), s1 = c1 - (c1 - c0) * (0.05 + i * 0.08); box(g, s1 - s0, ch * 0.9, cw - 1.2 - i * 1.4, (s0 + s1) / 2, top, 0, white); top += ch * 0.9; }
    // 船室の窓（明かり）
    const winM = new T.MeshLambertMaterial({ color: '#24323f' }), wins = []; // 夜は明かりがつく（setNight）
    for (let x = c0 + 1.2; x < c1 - 1; x += 1.8) { wins.push([1.1, 0.8, 0.04, x, DH + 1.1, cw / 2 + 0.01], [1.1, 0.8, 0.04, x, DH + 1.1, -cw / 2 - 0.01]); }
    for (let z = -cw / 2 + 1; z < cw / 2 - 0.8; z += 1.8) wins.push([0.04, 0.8, 1.1, c0 - 0.01, DH + 1.1, z]);
    g.add(merged(wins, winM));
    // 船橋（ブリッジ）の窓
    box(g, 0.05, 0.9, cw - 3.2, c1 - (c1 - c0) * 0.13 + 0.03, top - ch * 0.9 + 0.9, 0, dark);
    // 煙突（国鉄の船らしい白に赤帯、上は黒）
    const fx = (c0 + c1) / 2 - (c1 - c0) * 0.12, fr = R.big ? 2.4 : R.L > 60 ? 1.7 : 0.9, fh = R.big ? 7 : R.L > 60 ? 5 : 2.6;
    const fn = cyl(g, fr * 0.92, fr, fh, fx, top, 0, white, 16); fn.scale.x = 1.5; const band = cyl(g, fr * 0.94, fr * 0.94, fh * 0.14, fx, top + fh * 0.55, 0, red, 16); band.scale.x = 1.5; const cap = cyl(g, fr * 0.9, fr * 0.92, fh * 0.12, fx, top + fh * 0.88, 0, dark, 16); cap.scale.x = 1.5;
    // マスト
    cyl(g, 0.12, 0.18, R.big ? 14 : 8, c1 - 1.5, top, 0, rail, 8); cyl(g, 0.08, 0.1, R.big ? 9 : 6, xb + B * 0.3, DH, 0, rail, 8);
    // 救命ボート（オレンジ、両舷に）
    const lb = mat('#e0662a'), nb = R.big ? 3 : R.L > 60 ? 2 : 1;
    for (let i = 0; i < nb; i++) for (const sd of [-1, 1]) { const x = nb === 1 ? (c0 + c1) / 2 : c0 + 4 + i * (c1 - c0 - 8) / (nb - 1); const b = new T.Mesh(new T.CylinderGeometry(0.65, 0.65, R.big ? 7.5 : 5.5, 10, 1, false, 0, Math.PI), lb); b.rotation.z = Math.PI / 2; b.rotation.x = Math.PI; b.position.set(x, DH + ch + 1.3, sd * (cw / 2 - 1.3)); g.add(b); }
    // 遊歩甲板のベンチ
    const ben = []; for (let i = 0; i < (R.big ? 4 : 2); i++) for (const sd of [-1, 1]) ben.push([2.2, 0.45, 0.5, xs + 3 + i * 2.8, DH, sd * (B / 2 - 1.2)]);
    g.add(merged(ben, mat('#8b5e34')));
    // 船尾の旗ざお・日の丸
    cyl(g, 0.04, 0.05, 3.2, xs + 0.6, DH, 0, rail, 6); const fl = new T.Mesh(new T.PlaneGeometry(1.2, 0.8), new T.MeshLambertMaterial({ map: flagTex(), side: T.DoubleSide })); fl.position.set(xs + 0.0, DH + 2.75, 0); fl.rotation.y = Math.PI / 2; g.add(fl);
    // 甲板の明かり（夜）
    const lp = new T.PointLight('#ffe2a8', 0, 30, 1.6); lp.position.set(c0 - 2, DH + 3, 0); g.add(lp);
    g.userData = { xs, xb, c0, c1, cw, flag: fl, win: winM, lamp: lp }; void night;
    return g;
  };

  // 港と山なみ（出た港は船尾の向こう、着く港はへさきの向こう）。地名ごとに少し形を変える
  const buildCoast = (hub, sign, night) => {
    const g = new T.Group(), r = rng(hashStr(hub) + 7), land = mat('#4f6b45'), rock = mat('#6b6a5e'), m1 = mat('#3e5a46'), m2 = mat('#53705a');
    box(g, 900, 5, 9000, sign * 450, -2, 0, land); // 岸
    box(g, 140, 3, 18, sign * -40, -1, 60, rock); // 防波堤
    const lh = cyl(g, 1.6, 2.0, 9, sign * -105, 2, 60, mat(sign > 0 ? '#c0392b' : '#f5f5f0'), 10); void lh; // 灯台（赤・白）
    // 町並み（岸辺の倉庫・ビル）
    const bl = [], lights = [];
    for (let i = 0; i < 70; i++) { const z = (r() - 0.5) * 1600, x = sign * (20 + r() * 220), w = 10 + r() * 26, h = 5 + r() * (r() < 0.15 ? 30 : 14), d = 10 + r() * 24; bl.push([w, h, d, x, 3, z]);
      if (r() < 0.8) lights.push([2.4, 1.6, 2.4, x - sign * (w / 2 + 0.3), 3 + h * (0.3 + r() * 0.5), z + (r() - 0.5) * d * 0.6]); }
    g.add(merged(bl, mat('#cfc8b8')));
    if (lights.length) { const lm = merged(lights, basic('#ffd27a', { fog: false })); lm.visible = !!night; g.add(lm); g.userData.lights = lm; }
    // 桟橋の上屋（連絡船の乗り場）と桟橋
    box(g, 26, 7, 60, sign * 16, 3, -10, mat('#e6e1d3')); box(g, 28, 0.6, 62, sign * 16, 10, -10, mat('#6b7280'));
    box(g, 60, 1.2, 10, sign * -30, 1.5, -10, mat('#9ca3af'));
    // 山なみ
    const hills = [];
    for (let i = 0; i < 26; i++) { const z = (r() - 0.5) * 8000, x = sign * (500 + r() * 2200), rr = 250 + r() * 700, h = 80 + r() * 380; hills.push([x, z, rr, h]); }
    if (hub === '函館') hills.push([sign * 520, 900, 700, 334]); // 函館山
    if (hub === '青森') for (let i = 0; i < 4; i++) hills.push([sign * (3800 + i * 300), -1500 + i * 900, 1500, 900 + i * 120]); // 八甲田の山なみ
    if (hub === '高松') hills.push([sign * 900, -2600, 900, 290]); // 屋島
    if (hub === '宮島') hills.push([sign * 1500, 300, 1200, 535]); // 弥山
    for (const [x, z, rr, h] of hills) { const o = new T.Mesh(new T.CylinderGeometry(rr * 0.12, rr, h, 9), r() < 0.5 ? m1 : m2); o.position.set(x, h / 2, z); g.add(o); }
    if (hub === '高松') { const o = new T.Mesh(new T.CylinderGeometry(820, 900, 40, 9), m1); o.position.set(sign * 900, 290, -2600); g.add(o); } // 屋島の平らな頂
    if (hub === '宮島') { const tm = mat('#d1432b'); const tg = new T.Group(); box(tg, 1.4, 16, 1.4, 0, 0, -5, tm); box(tg, 1.4, 16, 1.4, 0, 0, 5, tm); box(tg, 2.2, 1.6, 17, 0, 15.6, 0, mat('#2a2522')); box(tg, 1.4, 1.0, 13, 0, 12.6, 0, tm); tg.position.set(sign * -60, -1, -240); g.add(tg); } // 大鳥居（海の中）
    return g;
  };
  // 桟橋と、連絡船の乗り場の上屋・防波堤・灯台・大鳥居（本物の地形の上に置く。v15.78f224）
  const buildPier = (hub, sign) => { const g = new T.Group(); box(g, 140, 3.4, 9, sign * -20, -1.4, 210, mat('#8b8a80')); cyl(g, 1.5, 1.9, 9, sign * -86, 2, 210, mat(sign > 0 ? '#c0392b' : '#f5f5f0'), 10);
    box(g, 70, 3.6, 74, sign * 30, -1, -10, mat('#a7a397')); box(g, 24, 6, 56, sign * 22, 2.6, -10, mat('#ddd7c8')); box(g, 27, 0.5, 60, sign * 22, 8.6, -10, mat('#6b7280')); const w = []; for (let z = -34; z < 16; z += 5) w.push([0.1, 2.2, 3.4, sign * 9.95, 4.4, z]); g.add(merged(w, mat('#3b444c'))); box(g, 44, 1.2, 9, sign * -22, 1.4, -10, mat('#9ca3af'));
    if (hub === '宮島') { const tm = mat('#d1432b'), tg = new T.Group(); box(tg, 1.4, 16, 1.4, 0, 0, -5, tm); box(tg, 1.4, 16, 1.4, 0, 0, 5, tm); box(tg, 2.2, 1.6, 23, 0, 15.6, 0, mat('#2a2522')); box(tg, 1.4, 1.0, 17, 0, 12.6, 0, tm); tg.position.set(sign * -60, -1, sign * 420); g.add(tg); }
    return g; };
  // 瀬戸内の島（航路の両側を流れていく）
  const buildIslands = (seed, len) => { const g = new T.Group(), r = rng(seed), m1 = mat('#46624c'), m2 = mat('#5b775c'), sand = mat('#cdbf9a');
    for (let i = 0; i < 16; i++) { const u = 300 + r() * Math.max(300, len - 600), z = (r() < 0.5 ? -1 : 1) * (260 + r() * 2200), rr = 60 + r() * 320, h = 25 + r() * rr * 0.6;
      const o = new T.Mesh(new T.CylinderGeometry(rr * 0.15, rr, h, 8), r() < 0.5 ? m1 : m2); o.position.set(u, h / 2 - 1, z); g.add(o);
      const b = new T.Mesh(new T.CylinderGeometry(rr * 1.05, rr * 1.08, 1.4, 8), sand); b.position.set(u, 0, z); g.add(b); }
    return g; };

  // 海（波を動かす）
  const buildSea = () => {
    const geo = new T.PlaneGeometry(1400, 1400, 70, 70); geo.rotateX(-Math.PI / 2); const mt = new T.MeshLambertMaterial({ color: '#2f5f86' });
    const m = new T.Mesh(geo, mt); m.userData.base = geo.attributes.position.array.slice();
    const far = new T.Mesh(new T.PlaneGeometry(40000, 40000), mt); far.rotation.x = -Math.PI / 2; far.position.y = -0.4; m.add(far); // 遠くの海（波なし）
    return m; };
  const waveSea = (sea, t, travel, amp) => { const p = sea.geometry.attributes.position.array, b = sea.userData.base;
    for (let i = 0; i < p.length; i += 3) { const x = b[i] + travel, z = b[i + 2]; p[i + 1] = amp * (Math.sin(x * 0.045 + t * 1.3) * 0.5 + Math.sin(z * 0.06 - t * 0.9 + x * 0.02) * 0.35 + Math.sin((x + z) * 0.11 + t * 2.1) * 0.15); }
    sea.geometry.attributes.position.needsUpdate = true; sea.geometry.computeVertexNormals(); };

  // ---------- 画面 ----------
  const css = `
  #ferry3d{position:fixed;inset:0;z-index:9600;background:#000;color:#f8fafc;font-family:system-ui,'Hiragino Sans','Noto Sans JP',sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
  #ferry3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  #ferry3d .fy-top{position:absolute;left:8px;right:8px;top:8px;display:flex;justify-content:space-between;gap:8px;pointer-events:none}
  #ferry3d .fy-tt{background:rgba(15,23,42,.78);border-radius:10px;padding:7px 11px;font-size:13px;line-height:1.45;max-width:70%}
  #ferry3d .fy-tt b{font-size:15px}
  #ferry3d .fy-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.2);margin-top:5px;overflow:hidden}
  #ferry3d .fy-bar i{display:block;height:100%;background:#38bdf8}
  #ferry3d .fy-x{pointer-events:auto;background:rgba(15,23,42,.78);color:#fff;border:0;border-radius:10px;font-size:18px;width:42px;height:42px}
  #ferry3d .fy-oni{position:absolute;left:8px;top:96px;max-width:min(92vw,430px);background:rgba(40,8,8,.72);border:1px solid rgba(248,113,113,.5);border-radius:10px;padding:6px 10px;font-size:12px;line-height:1.5;pointer-events:none}
  #ferry3d .fy-oni .w{color:#fca5a5;font-weight:700}
  #ferry3d .fy-oni .g{color:#fde68a;font-weight:700}
  #ferry3d .fy-act{position:absolute;left:0;right:0;bottom:16px;display:flex;justify-content:center;gap:10px;flex-wrap:wrap;padding:0 10px}
  #ferry3d .fy-act button{background:rgba(15,23,42,.85);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:22px;padding:11px 18px;font-size:15px;font-weight:700}
  #ferry3d .fy-act button.hot{background:#0369a1;border-color:#7dd3fc}
  #ferry3d .fy-go{position:absolute;right:14px;bottom:84px;width:62px;height:62px;border-radius:50%;background:rgba(15,23,42,.7);border:1px solid rgba(255,255,255,.35);color:#fff;font-size:22px}
  #ferry3d .fy-toast{position:absolute;left:50%;top:38%;transform:translateX(-50%);background:rgba(15,23,42,.86);border-radius:12px;padding:10px 16px;font-size:14px;line-height:1.55;max-width:min(90vw,520px);text-align:center;pointer-events:none}
  #ferry3d .hidden{display:none}
  .sw-pick .fy-h{margin:10px 0 4px;font-weight:700;color:#0369a1;border-top:1px dashed #94a3b8;padding-top:8px}
  .sw-pick button.fy{border-left:4px solid #0284c7}`;
  const addCss = () => { if (document.getElementById('ferryCss')) return; const s = document.createElement('style'); s.id = 'ferryCss'; s.textContent = css; document.head.appendChild(s); };

  let F = null; // いま乗っている船（null＝乗っていない）

  const board = (w, sail) => {
    const k = K(); T = k.T; addCss();
    const oni = ONI() && ONI().active() ? ONI() : null;
    const R = ROUTE(sail.from, sail.to, sail.dur), km = (() => { const a = hubLL(sail.from), b = hubLL(sail.to); return a && b ? kmLL(a, b) : 10; })();
    const clock = w.clock;
    if (oni) oni.start(sail.from, sail.to, sail.dep, sail.arr, sail.tr);
    w.close();
    // 鬼ごっこの通報などの知らせは、船の画面に出す
    const root = k.el('div', { id: 'ferry3d' }, `<div class="fy-top"><div class="fy-tt"></div><button class="fy-x" title="やめる">✕</button></div><div class="fy-oni hidden"></div><div class="fy-toast hidden"></div><button class="fy-go" title="押している間、前へ歩く">⬆</button><div class="fy-act"></div>`);
    document.body.appendChild(root);
    const renderer = new T.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    root.insertBefore(renderer.domElement, root.firstChild);
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(65, 1, 0.1, 16000);
    const hemi = new T.HemisphereLight('#ffffff', '#40506a', 1.2), sun = new T.DirectionalLight('#fff4e0', 1.4); sun.position.set(300, 500, 200); scene.add(hemi, sun);
    const sky0 = skyFor(clock), night = sky0.night >= 0.5;
    const ship = buildShip(R, night, hashStr(sail.tr.id)), fune = !!ship.userData.ok; scene.add(ship);
    const umi = window.__FERRY_UMI && k.sora && k.sora.q() ? window.__FERRY_UMI.create({ T, sora: k.sora, from: sail.from, to: sail.to, R, U: ship.userData, seed2: hashStr(sail.tr.id) + 1, pier: (sg) => (window.__FERRY_MINATO && window.__FERRY_FUNE ? window.__FERRY_MINATO.port({ T, R, hub: sg < 0 ? sail.from : sail.to, sign: sg }) : buildPier(sg < 0 ? sail.from : sail.to, sg)) }) : null; // v15.78f224 本物の地形と空と海（質感版でない時は前のまま）
    if (umi) camera.far = 600;
    const sea = umi ? null : buildSea(); if (sea) scene.add(sea);
    const back = umi ? null : buildCoast(sail.from, -1, night), front = umi ? null : buildCoast(sail.to, 1, night); if (!umi) scene.add(back, front);
    const isl = umi || R.big ? null : buildIslands(hashStr(sail.from + sail.to), Math.min(R.vis, km * 1000)); if (isl) scene.add(isl);
    // 甲板の人（数人）
    const people = new T.Group(), pr = rng(hashStr(sail.tr.id)), U = ship.userData;
    if (fune && k.person) { // v15.78f225 駅と同じ作りの人。手すりぎわと甲板に、船といっしょにゆれる
      people.position.y = R.DH; ship.add(people); const n = R.big ? 9 : R.L > 60 ? 7 : 4; for (let i = 0, q = 0; i < n && q < 200; q++) { const x = U.xs + 2.2 + pr() * (U.c0 - U.xs - 2), sd = pr() < 0.5 ? -1 : 1, z = pr() < 0.6 ? sd * (R.B / 2 - 0.95) : (pr() - 0.5) * (R.B - 4); if (!U.ok(x, z) || !U.ok(x + 0.35, z) || !U.ok(x - 0.35, z) || !U.ok(x, z - Math.sign(z) * 0.35) || Math.hypot(x - U.xs - 3.5, z - R.B * 0.22) < 2.2 || people.children.some((c) => Math.hypot(c.position.x - x, c.position.z - z) < 0.8)) continue; k.person(people, x, z, Math.abs(z) > R.B / 2 - 1.2 ? (sd > 0 ? 0 : Math.PI) : pr() * 6.283, { skirt: pr() < 0.35, bag: pr() < 0.3 }); i++; }
      people.traverse((o) => { if (o.isMesh) o.castShadow = true; }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -30; sc.right = sc.top = 30; sc.near = 1; sc.far = 170; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun.target); }
    else for (let i = 0; i < (R.big ? 7 : 4); i++) { const p = new T.Group(), sd = pr() < 0.5 ? -1 : 1; cyl(p, 0.2, 0.24, 1.0, 0, 0.5, 0, mat(['#334155', '#6b4f3a', '#1e3a5f', '#7a2e2e', '#556b2f'][i % 5]), 8); cyl(p, 0.09, 0.1, 0.55, 0.06, 0, 0, mat('#1f2937'), 6); cyl(p, 0.09, 0.1, 0.55, -0.06, 0, 0, mat('#1f2937'), 6);
      const hd = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), mat('#e2b99a')); hd.position.y = 1.62; p.add(hd); const hr = new T.Mesh(new T.SphereGeometry(0.135, 10, 8, 0, 7, 0, 1.6), mat('#1c1917')); hr.position.y = 1.64; p.add(hr);
      p.position.set(U.xs + 2 + pr() * (U.c0 - U.xs - 3), R.DH, sd * (R.B / 2 - 0.7)); p.rotation.y = sd > 0 ? 0 : Math.PI; scene.add(p); people.add(p); }
    F = { people: fune ? people : null, umi, w, sail, R, km: umi ? umi.km : km, root, renderer, scene, camera, hemi, sun, ship, sea, back, front, isl, oni, oniFig: null,
      pos: { x: U.xs + 3.5, z: R.B * 0.22 }, yaw: -Math.PI / 2, pitch: -0.05, keys: {}, go: false, t: 0, ff: null, horned: false, arrSaid: false, landed: false, skyKey: '' };
    if (U.ok && !U.ok(F.pos.x, F.pos.z)) { let b = null; for (let x = U.xs + 1; x < U.c0; x += 0.25) for (let z = -R.B / 2; z < R.B / 2; z += 0.25) if (U.ok(x, z)) { const d = Math.hypot(x - F.pos.x, z - F.pos.z); if (!b || d < b[0]) b = [d, x, z]; } if (b) { F.pos.x = b[1]; F.pos.z = b[2]; } } // いすの上に立たない
    // 鬼ごっこの知らせは船の画面へ
    w._toast = (m, ms) => toast(m, ms);
    // 操作
    const cv = renderer.domElement; let drag = null;
    cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => { if (!drag || !F) return; F.yaw -= (e.clientX - drag.x) * 0.005; F.pitch = Math.max(-1.2, Math.min(1.1, F.pitch - (e.clientY - drag.y) * 0.004)); drag = { x: e.clientX, y: e.clientY }; });
    cv.addEventListener('pointerup', () => { drag = null; });
    const go = root.querySelector('.fy-go'); go.addEventListener('pointerdown', (e) => { e.stopPropagation(); F.go = true; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => go.addEventListener(ev, () => { if (F) F.go = false; }));
    F.kd = (e) => { if (F) F.keys[e.key] = true; }; F.ku = (e) => { if (F) F.keys[e.key] = false; }; window.addEventListener('keydown', F.kd); window.addEventListener('keyup', F.ku);
    F.rs = () => { const W0 = window.innerWidth, H0 = window.innerHeight; renderer.setSize(W0, H0, false); camera.aspect = W0 / H0; camera.updateProjectionMatrix(); }; F.rs(); window.addEventListener('resize', F.rs);
    root.querySelector('.fy-x').addEventListener('click', () => quit());
    root.querySelector('.fy-act').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act(b.dataset.a); });
    Sound.start(); Sound.run(false);
    const wait = k.ahead(sail.dep, clock);
    toast(`⛴ ${R.name}　${k.hm(sail.dep)}発 ${k.esc(k.stationLabel(sail.to))}行<br>${wait > 0.5 ? `桟橋から乗船しました。出航まで あと${Math.ceil(wait)}分` : 'まもなく出航です'}${oni ? '<br>🌊 海の上は安全地帯。追跡班は港で次の便を待つ（約22分）' : ''}`, 5200);
    setTimeout(() => { if (F && k.Speech) k.Speech.say(`本日は、${R.name}をご利用いただきまして、ありがとうございます。この船は、${k.stationLabel(sail.to)}行きです。`); }, 900);
    let last = performance.now();
    const frame = (now) => { if (!F) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); render(); F.raf = requestAnimationFrame(frame); };
    F.raf = requestAnimationFrame(frame);
    return F;
  };

  const toast = (m, ms) => { if (!F) return; const t = F.root.querySelector('.fy-toast'); t.innerHTML = m; t.classList.remove('hidden'); clearTimeout(F.tt); F.tt = setTimeout(() => t.classList.add('hidden'), ms || 3200); };

  // 0＝出航前、0〜1＝航海中、1＝着いた
  const progress = () => { const k = K(), s = F.sail, w = F.w; const since = k.ahead(w.clock, s.dep); if (since > 720) return { f: 0, before: true, left: k.ahead(s.dep, w.clock) }; const f = Math.min(1, since / Math.max(1, s.dur)); return { f, before: false, left: Math.max(0, s.dur - since) }; };

  const step = (dt) => {
    const k = K(), w = F.w, R = F.R, U = F.ship.userData;
    // 時刻：ふだんは実時間、早送りは1秒で約20分
    const P0 = progress();
    if (F.ff != null) { const left = k.ahead(F.ff, w.clock); if (left > 720 || left < 0.02) { F.ff = null; Sound.run(!P0.before); } else w.clock = mod(w.clock + Math.min(left, dt * 20)); }
    else w.clock = mod(w.clock + dt / 60);
    const P = progress(); F.t += dt;
    if (P0.before && !P.before && !F.horned) { F.horned = true; Sound.horn(0); Sound.horn(3.0); Sound.run(true); toast(`⛴ ${k.hm(F.sail.dep)} 出航！ ${k.esc(k.stationLabel(F.sail.from))}の港が遠ざかっていく`, 3600); }
    if (!P.before && P.left < 5 && !F.arrSaid) { F.arrSaid = true; Sound.horn(0); if (k.Speech) k.Speech.say(`まもなく、${k.stationLabel(F.sail.to)}に到着いたします。お忘れ物のないよう、ご注意ください。`); }
    // 鬼ごっこ
    if (F.oni) { if (!F.oni.active()) { close(); return; } F.oni.tick(dt); const G = window.JNR_ONI3D.state, o = G && G.onis.find((q) => q.state === 'ferry'); if (o && !F.oniFig) { const g = F.oni.figure(o.id); g.position.set(U.c1 - 2, R.DH, (R.B / 2 - 1.2)); g.rotation.y = -Math.PI / 2; F.scene.add(g); F.oniFig = g; }
      if (!F.oni.active()) { close(); return; } }
    // 歩く（遊歩甲板と両舷の通路）
    let mv = 0, st = 0; const kk = F.keys;
    if (kk.ArrowUp || kk.w || kk.W || F.go) mv = 1; if (kk.ArrowDown || kk.s || kk.S) mv = -1; if (kk.a || kk.A) st = -1; if (kk.d || kk.D) st = 1;
    if (kk.ArrowLeft) F.yaw += dt * 1.6; if (kk.ArrowRight) F.yaw -= dt * 1.6;
    if (mv || st) { const sp = 1.6 * dt, nx = F.pos.x + (Math.sin(F.yaw) * mv - Math.cos(F.yaw) * st) * sp, nz = F.pos.z + (Math.cos(F.yaw) * mv + Math.sin(F.yaw) * st) * sp;
      if (U.ok) { if (U.ok(nx, nz)) { F.pos.x = nx; F.pos.z = nz; } else if (U.ok(nx, F.pos.z)) F.pos.x = nx; else if (U.ok(F.pos.x, nz)) F.pos.z = nz; }
      const okZ = !U.ok && Math.abs(nz) < R.B / 2 - 0.6, inCabin = nx > U.c0 - 0.4 && nx < U.c1 + 0.4 && Math.abs(nz) < U.cw / 2 + 0.4, okX = nx > U.xs + 0.6 && nx < U.xb;
      if (okZ && okX && !inCabin) { F.pos.x = nx; F.pos.z = nz; } }
    // 港の位置（出た港は船尾の後ろ、着く港はへさきの先）
    const vis = Math.min(R.vis, F.km * 1000);
    if (!F.umi) { F.back.position.x = U.xs - 70 - P.f * vis; if (F.isl) F.isl.position.x = F.back.position.x; F.front.position.x = U.xb + R.B + 50 + (1 - P.f) * vis; }
    F.travel = (F.travel || 0) + (P.before || P.f >= 1 ? 0 : dt * (R.hover ? 22 : 9.4));
    // 空
    if (F.umi) { const running = !P.before && P.f < 1; F.go01 = (F.go01 || 0) + ((running ? 1 : 0) - (F.go01 || 0)) * Math.min(1, dt * 0.5); const q = F.umi.step({ clock: w.clock, f: P.f, go: running ? Math.max(F.go01, Math.min(1, P.f * 60)) : F.go01, t: F.t }), s = q.s, nt = s.night >= 0.8, key = s.label + q.wx;
      if (U.ok) { F.sun.target.position.set(F.pos.x, R.DH, F.pos.z); F.sun.target.updateMatrixWorld(); F.sun.position.copy(q.dir).multiplyScalar(90).add(F.sun.target.position); F.sun.castShadow = !(s.label === '薄暮' || nt); } else F.sun.position.copy(q.dir).multiplyScalar(500);
      if (key !== F.skyKey) { F.skyKey = key; const wk = q.wx >= 2 ? 0.62 : 1; F.hemi.color.set(nt ? (s.label === '日暮れ' ? '#6d7294' : '#46598a') : new T.Color('#fff4e2').lerp(new T.Color(q.S.hor), 0.35)); F.hemi.groundColor.set(nt ? '#1c2230' : '#7c8288'); F.hemi.intensity = nt ? 1.0 : s.hemi * 1.15; F.sun.color.set(q.S.sun); F.sun.intensity = nt ? 0.25 : s.sun * 1.7 * wk; F.renderer.toneMappingExposure = q.S.exp;
        const on = s.night >= 0.5, U2 = F.ship.userData; U2.win.color.set(on ? '#ffd98a' : '#24323f'); U2.win.emissive.set(on ? '#c89a4a' : '#000000'); U2.lamp.intensity = on ? 18 : 0; if (U2.lamp2) U2.lamp2.intensity = on ? 14 : 0; if (U2.lampM) { U2.lampM.emissive.set(on ? '#ffe9bc' : '#000000'); const yu = s.label === '夕方'; U2.win.color.set(on ? '#ffe2a6' : yu ? '#b3a59c' : '#8fa3b2'); U2.win.emissive.set(on ? '#b98a42' : yu ? '#2a1e12' : '#000000'); } } }
    const sk = skyFor(w.clock), key = sk.sky; if (!F.umi && key !== F.skyKey) { F.skyKey = key; F.scene.background = new T.Color(sk.sky); F.scene.fog = new T.Fog(sk.fog, 300, sk.night >= 0.5 ? 3200 : 5200); F.hemi.intensity = sk.hemi; F.sun.intensity = sk.sun; F.sea.material.color.set(sk.sea);
      const nt = sk.night >= 0.5, U2 = F.ship.userData; U2.win.color.set(nt ? '#ffd98a' : '#24323f'); U2.win.emissive.set(nt ? '#c89a4a' : '#000000'); U2.lamp.intensity = nt ? 18 : 0;
      [F.back, F.front].forEach((c) => { if (c.userData.lights) c.userData.lights.visible = nt; }); }
    // 船のゆれ
    F.roll = Math.sin(F.t * 0.6) * (R.big ? 0.012 : 0.022) * (P.before ? 0.3 : 1); F.heave = Math.sin(F.t * 0.45) * (R.big ? 0.12 : 0.2) * (P.before ? 0.3 : 1);
    if (F.oniFig) F.oni.anim(F.oniFig, 0, false);
    if (F.people) F.people.children.forEach((c) => { c.visible = Math.hypot(c.position.x - F.pos.x, c.position.z - F.pos.z) > 1.5; }); // すぐ前の人で画面がふさがらないように
    if (U.wave) U.wave(F.t, F.go01 || 0); else U.flag.rotation.x = Math.sin(F.t * 4) * 0.12;
    // 画面の文字（4回/秒）
    F.uiT = (F.uiT || 0) + dt; if (F.uiT > 0.25) { F.uiT = 0; ui(P); }
  };

  const render = () => { const R = F.R, cam = F.camera, eye = 1.55;
    if (!F.umi) { waveSea(F.sea, F.t, F.travel || 0, R.big ? 0.9 : 0.6); F.sea.position.set(F.pos.x, 0, F.pos.z); }
    F.ship.position.y = F.heave; F.ship.rotation.x = F.roll;
    cam.position.set(F.pos.x, R.DH + eye + F.heave, F.pos.z + F.roll * (R.DH + eye));
    cam.lookAt(F.pos.x + Math.sin(F.yaw) * Math.cos(F.pitch), R.DH + eye + F.heave + Math.sin(F.pitch), F.pos.z + Math.cos(F.yaw) * Math.cos(F.pitch));
    cam.rotateZ(F.roll);
    if (F.umi) F.umi.render(F.renderer, cam, F.hemi, F.sun);
    F.renderer.render(F.scene, cam); };

  const ui = (P) => {
    const k = K(), s = F.sail, w = F.w;
    F.root.querySelector('.fy-tt').innerHTML = `<b>⛴ ${F.R.name}</b>　${k.esc(k.stationLabel(s.from))} ${k.hm(s.dep)}発 → ${k.esc(k.stationLabel(s.to))} ${k.hm(s.arr)}着<br>いま ${k.hm(w.clock)}　${P.before ? `出航まで あと${Math.ceil(P.left)}分` : P.f >= 1 ? '着きました' : `${k.esc(k.stationLabel(s.to))}まで あと${Math.ceil(P.left)}分（約${Math.round(F.km * (1 - P.f))}km）`}<div class="fy-bar"><i style="width:${Math.round(P.f * 100)}%"></i></div>`;
    const oh = F.root.querySelector('.fy-oni'); if (F.oni) { oh.classList.remove('hidden'); oh.innerHTML = F.oni.html(); } else oh.classList.add('hidden');
    let html = '';
    if (P.f >= 1) html = `<button class="hot" data-a="land">🚶 下船して${k.esc(k.stationLabel(s.to))}駅へ</button>`;
    else if (F.ff == null) html = P.before ? `<button data-a="ff">⏩ 出航まで待つ（あと${Math.ceil(P.left)}分）</button>` : `<button data-a="ff">⏩ 着く手前まで早送り</button>`;
    else html = '<button data-a="stop">⏸ 早送りをやめる</button>';
    const a = F.root.querySelector('.fy-act'); if (a.dataset.h !== html) { a.dataset.h = html; a.innerHTML = html; }
    F.root.querySelector('.fy-x').classList.toggle('hidden', !P.before && !!F.oni); // 鬼ごっこ中は、海の上では降りられない
  };

  const act = (a) => { if (!F) return; const k = K(), s = F.sail, P = progress();
    if (a === 'ff') F.ff = P.before ? s.dep : mod(s.arr - 1.5);
    else if (a === 'stop') F.ff = null;
    else if (a === 'land') land(); };

  const close = () => { if (!F) return; const f = F; F = null; cancelAnimationFrame(f.raf); Sound.stop(); window.removeEventListener('keydown', f.kd); window.removeEventListener('keyup', f.ku); window.removeEventListener('resize', f.rs);
    delete f.w._toast; const K0 = K(); if (K0 && K0.Speech) K0.Speech.stop && K0.Speech.stop();
    f.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); if (f.umi) f.umi.dispose(); if (f.ship.userData.dispose) f.ship.userData.dispose(); Object.keys(M).forEach((kk) => { M[kk].dispose(); delete M[kk]; }); f.renderer.dispose(); f.root.remove(); return f; };

  // 下船：着いた港の駅に入る
  const land = () => { const f = close(); if (!f) return; const k = K(), w = f.w, s = f.sail, idx = k.hubIndex(s.to);
    if (f.oni) f.oni.land();
    if (idx < 0) return;
    w.start(idx, { clock: w.clock });
    if (!w.open) return; const st = w.state; st.hasTicket = true; st.punched = true; st.arrived = true;
    { const L = w.ctx.L, P = L.platforms && L.platforms[0]; if (P) { Object.assign(w.pos, { x: L.type === 'small' ? -2 : -6, z: (P.z0 + P.z1) / 2, h: 0 }); w.yaw = -Math.PI / 2; w.pitch = 0; } } // 連絡船から降りた客は連絡通路でホームへ（駅前からではない）
    w._setGoal();
    setTimeout(() => { if (w.open) w._toast(`⛴ ${k.esc(k.stationLabel(s.to))}に着きました。連絡船から${k.esc(k.stationLabel(s.to))}駅へ。また乗るなら「乗る列車を選ぶ」`, 4200); }, 600); };

  // やめる（出航前）：乗った港の駅にもどる。鬼ごっこでないなら航海中でも地図へ
  const quit = () => { const f = F; if (!f) return; const P = progress(), k = K();
    if (P.before) { close(); if (f.oni) { const G = window.JNR_ONI3D.state; if (G) { G.player = { mode: 'station', hub: f.sail.from }; G.stats.rides = Math.max(0, G.stats.rides - 1); } }
      const idx = k.hubIndex(f.sail.from); f.w.start(idx, { clock: f.w.clock }); if (f.w.open) { const st = f.w.state; st.hasTicket = true; st.punched = true; st.arrived = true; f.w._setGoal(); } return; }
    if (!f.oni) close(); };

  // ---------- 駅ウォークの「乗る列車を選ぶ」に連絡船の便を足す ----------
  const addSection = (w) => {
    if (!w.root || !w.ctx) return; const hub = hubOf(w.ctx.stIdx), list = sailings(hub, w.clock, 4); if (!list.length) return;
    const k = K(), pk = w.root.querySelector('.sw-pick'), boxEl = pk && pk.querySelector('.sw-tk-box'), cancel = boxEl && boxEl.querySelector('[data-c]'); if (!boxEl) return;
    const R = ROUTE(list[0].from, list[0].to), wl = (m) => (m < 1 ? 'まもなく' : m < 60 ? `あと${Math.ceil(m)}分` : `あと${Math.floor(m / 60)}時間${Math.ceil(m % 60)}分`);
    const sec = k.el('div', {}, `<div class="fy-h">⛴ ${R.name}（桟橋へ）</div>${list.map((s, i) => `<button class="fy" data-fy="${i}"><span class="t">${k.hm(s.dep)}</span> 📖${ROUTE(s.from, s.to, s.dur).hover ? 'ホーバークラフト' : '連絡船'} ${k.esc(k.stationLabel(s.to))}行<small>${k.hm(s.arr)}着（${Math.round(s.dur)}分）　${wl(s.wait)}${ONI() && ONI().active() ? '　🌊海の上は安全地帯' : ''}</small></button>`).join('')}`);
    const first = boxEl.querySelector('[data-i]'); boxEl.insertBefore(sec, first || cancel || null);
    sec.querySelectorAll('[data-fy]').forEach((b) => b.addEventListener('click', () => { pk.classList.add('hidden'); board(w, list[+b.dataset.fy]); }));
    const p = boxEl.querySelector('p'); if (p && /データがありません/.test(p.textContent)) p.textContent = 'この港の駅から出る列車はありません。連絡船に乗れます。';
  };

  const wrap = () => {
    const w = W(); if (!w || !w._k || (window.JNR_ONI3D && !w._oniWrapped)) { setTimeout(wrap, 350); return; }
    if (w._ferryWrapped) return; w._ferryWrapped = true; addCss();
    const prevPick = w._showPicker, prevStart = w.start;
    w._showPicker = function () { prevPick.call(this); addSection(this); };
    w.start = function (stIdx, opt) { prevStart.call(this, stIdx, opt); if (!this.open) return; const hub = hubOf(stIdx), s = sailings(hub, this.clock, 1);
      if (s.length) { const R = ROUTE(s[0].from, s[0].to); setTimeout(() => { if (this.open && !this.cine) this._toast(`⛴ この駅から${R.name}に乗れます（次は ${K().hm(s[0].dep)}発 ${K().esc(K().stationLabel(s[0].to))}行）。ホームか改札で「乗る列車を選ぶ」`, 4600); }, 5200); } };
  };

  window.JNR_FERRY3D = { board: (sail) => board(W(), sail), sailings, get state() { return F; }, _t: { progress, land, act, step: (dt) => F && step(dt), render: () => F && render(), stop: () => F && cancelAnimationFrame(F.raf) } }; // _t は確かめ用
  const boot = () => wrap();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
