// 1981年 国鉄駅 一人称3Dウォーク
// 駅前 → きっぷうりば → 改札 → 跨線橋の階段 → ホーム → 列車に乗る（→ 既存の車窓モードへ）
// 構内配置は駅の規模（大・中・小）からつくった再現であり、各駅の実際の配置ではない。
(function () {
  'use strict';
  const T = window.THREE_JNR;
  if (!T) return;

  const BIG_STATIONS = new Set(['東京', '上野', '新宿', '池袋', '渋谷', '品川', '横浜', '大宮', '千葉', '名古屋', '京都', '大阪', '天王寺', '三ノ宮', '神戸', '岡山', '広島', '下関', '門司', '小倉', '博多', '熊本', '西鹿児島', '仙台', '盛岡', '青森', '函館', '札幌', '旭川', '新潟', '長野', '金沢', '富山', '静岡', '浜松', '高松', '松山', '高知', '徳島', '米子', '福知山', '姫路', '米原', '岐阜', '高崎', '水戸', '郡山', '福島', '秋田', '山形', '長崎', '鹿児島', '大分', '宮崎']);
  const EYE = 1.6;
  const STEP = 0.6; // 段差として登れる高さ
  const DECK_H = 5.6;

  // ---------- 小物 ----------
  const el = (tag, attrs, html) => { const e = document.createElement(tag); if (attrs) Object.assign(e, attrs); if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const signTex = (lines, opt) => {
    opt = opt || {};
    const w = opt.w || 512, h = opt.h || 128;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = opt.bg || '#f8fafc'; g.fillRect(0, 0, w, h);
    if (opt.border) { g.strokeStyle = opt.border; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }
    g.fillStyle = opt.fg || '#111827'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = lines.length;
    lines.forEach((ln, i) => {
      const t = typeof ln === 'string' ? { text: ln } : ln;
      const size = t.size || Math.floor(h / (n + 0.6));
      g.font = `bold ${size}px "Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif`;
      g.fillStyle = t.color || opt.fg || '#111827';
      const y = t.y != null ? t.y * h : (h / (n + 1)) * (i + 1);
      const x = t.x != null ? t.x * w : w / 2;
      g.textAlign = t.align || 'center';
      g.fillText(t.text, x, y, w - 20);
    });
    if (opt.draw) opt.draw(g, w, h);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    return tex;
  };

  // ---------- 音（外部音声なし） ----------
  let actx = null;
  const ac = () => { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_e) { actx = null; } } return actx; };
  const beep = (freq, dur, type, vol, delay) => {
    const a = ac(); if (!a) return;
    const t0 = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  };
  const noise = (dur, vol, lp) => {
    const a = ac(); if (!a) return;
    const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(); s.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp || 800;
    const g = a.createGain(); g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(a.destination); s.start();
  };
  const SE = {
    step: () => noise(0.06, 0.05, 500),
    punch: () => { noise(0.04, 0.5, 4000); beep(2400, 0.05, 'square', 0.05); },
    ticket: () => { beep(880, 0.08, 'sine', 0.06); beep(1320, 0.1, 'sine', 0.06, 0.09); },
    bell: () => { for (let i = 0; i < 26; i++) beep(i % 2 ? 1900 : 2100, 0.07, 'square', 0.035, i * 0.075); },
    arrive: () => { noise(3.5, 0.35, 260); beep(330, 0.5, 'sawtooth', 0.03, 2.6); },
    chime: () => { [659, 523, 587, 392].forEach((f, i) => beep(f, 0.5, 'sine', 0.06, i * 0.45)); },
  };

  // ---------- 駅の型 ----------
  const classify = (stIdx, dirs) => {
    const s = window.JNR_1981_ALL_STATIONS.all[stIdx];
    const name = s[0];
    const isHub = s[5] === -1;
    const nLines = new Set(dirs.map((d) => d.line.id)).size;
    if (BIG_STATIONS.has(name) || nLines >= 3) return 'large';
    if (isHub || nLines >= 2) return 'medium';
    return 'small';
  };
  const TYPE_LABEL = {
    large: '大きな駅（駅ビル・自動券売機・跨線橋で3面5線）',
    medium: '中くらいの駅（木造駅舎・出札窓口・跨線橋で2面3線）',
    small: '小さな駅（無人駅・棒線ホーム1面1線）',
  };

  // ---------- 構内レイアウト ----------
  // 座標：x＝線路方向、z＝駅舎(−)→ホーム(+)、y＝高さ。ホーム面・駅舎床＝0、レール面＝−0.9
  const buildLayout = (type) => {
    const L = { regions: [], platforms: [], tracks: [], bridge: null, building: null, gate: null, ticket: null };
    const R = (x0, x1, z0, z1, h, tag) => { const r = { x0, x1, z0, z1, h, tag }; L.regions.push(r); return r; };
    const nIslands = type === 'large' ? 2 : type === 'medium' ? 1 : 0;
    let z = 0;
    const len = type === 'large' ? 120 : type === 'medium' ? 90 : 40;
    // 駅舎側の単式ホーム
    L.platforms.push({ z0: 0, z1: 4.5, len, tracks: [1], island: false });
    R(-len / 2, len / 2, 0, 4.5, 0, 'platform');
    z = 4.5;
    let trackNo = 1;
    L.tracks.push({ no: trackNo, zc: z + 1.6 }); z += 3.2;
    for (let i = 0; i < nIslands; i++) {
      trackNo++; L.tracks.push({ no: trackNo, zc: z + 1.6 }); z += 3.2;
      const p = { z0: z, z1: z + 7, len, tracks: [trackNo, trackNo + 1], island: true };
      L.platforms.push(p); R(-len / 2, len / 2, z, z + 7, 0, 'platform'); z += 7;
      trackNo++; L.tracks.push({ no: trackNo, zc: z + 1.6 }); z += 3.2;
    }
    L.zMax = z;
    if (type === 'small') {
      // 駅前の道から坂道でホームへ（改札なし）
      R(-20, 20, -22, -6, 0, 'plaza');
      R(-14, -10, -6, 0.2, 0, 'path');
      L.shelter = { x: 4, z: 1.2 };
      L.entry = { x: 0, z: -18 };
      return L;
    }
    // 駅前広場と駅舎
    const bw = type === 'large' ? 30 : 20, bd = type === 'large' ? 16 : 12;
    R(-bw / 2 - 8, bw / 2 + 8, -bd - 22, -bd - 1, 0, 'plaza');
    const doorW = type === 'large' ? 8 : 3;
    R(-doorW / 2, doorW / 2, -bd - 1.2, -bd + 0.3, 0, 'door');
    R(-bw / 2 + 0.5, bw / 2 - 0.5, -bd, -1.6, 0, 'hall');
    L.building = { w: bw, d: bd, doorW, wood: type === 'medium' };
    const lanes = type === 'large' ? [-4, 0, 4] : [0];
    L.gate = { lanes, z: -0.9 };
    lanes.forEach((x) => R(x - 0.45, x + 0.45, -1.8, 0.2, 0, 'gate'));
    L.ticket = { x: -bw / 2 + 2.2, z: -bd / 2 - 1, machines: type === 'large' };
    L.kiosk = type === 'large' ? { x: bw / 2 - 3, z: -bd / 2 } : null;
    L.entry = { x: 0, z: -bd - 16 };
    // 跨線橋：各ホームの x=6..16 に階段、x=16..19.5 に橋
    const sx0 = 6, sx1 = 16, bx1 = 19.5;
    const lastP = L.platforms[L.platforms.length - 1];
    L.bridge = { sx0, sx1, bx1, z0: 1.0, z1: (lastP.z0 + lastP.z1) / 2 + 1.3 };
    L.regions.push({ x0: sx1, x1: bx1, z0: L.bridge.z0, z1: L.bridge.z1, h: DECK_H, tag: 'deck' });
    L.platforms.forEach((p) => {
      const zc = p.island ? (p.z0 + p.z1) / 2 : 2.25;
      p.stair = { z0: zc - 1.25, z1: zc + 1.25 };
      L.regions.push({ x0: sx0, x1: sx1 + 0.05, z0: zc - 1.25, z1: zc + 1.25, h: (x) => Math.max(0, Math.min(DECK_H, ((x - sx0) / (sx1 - sx0)) * DECK_H)), tag: 'stair' });
    });
    return L;
  };

  const floorAt = (L, x, z, curH, state) => {
    let best = null;
    for (const r of L.regions) {
      if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
      if (r.tag === 'gate' && !state.hasTicket) continue;
      const h = typeof r.h === 'function' ? r.h(x, z) : r.h;
      if (Math.abs(h - curH) > STEP) continue;
      if (best === null || h > best) best = h; // 段差の範囲内なら高い方へ（階段をのぼれる）
    }
    return best;
  };

  // ---------- 3D の組み立て ----------
  const mat = (color, opt) => new T.MeshLambertMaterial(Object.assign({ color }, opt || {}));
  const box = (parent, w, h, d, x, y, z, m) => { const ms = new T.Mesh(new T.BoxGeometry(w, h, d), m); ms.position.set(x, y + h / 2, z); parent.add(ms); return ms; };
  const sign = (parent, tex, w, h, x, y, z, rotY) => {
    const ms = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }));
    ms.position.set(x, y, z); ms.rotation.y = rotY || 0; parent.add(ms); return ms;
  };
  const person = (parent, x, z, rotY, capColor) => {
    const g = new T.Group();
    box(g, 0.5, 0.9, 0.3, 0, 0, 0, mat('#1e293b'));
    box(g, 0.55, 0.7, 0.35, 0, 0.9, 0, mat('#1e3a5f'));
    const head = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.28, 12), mat('#f1c27d')); head.position.y = 1.75; g.add(head);
    const cap = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.1, 12), mat(capColor || '#1e3a5f')); cap.position.y = 1.93; g.add(cap);
    g.position.set(x, 0, z); g.rotation.y = rotY || 0; parent.add(g); return g;
  };

  const buildScene = (ctx) => {
    const { L, type, name, dirs, line } = ctx;
    const scene = new T.Scene();
    scene.background = new T.Color('#9cc7e8');
    scene.fog = new T.Fog('#9cc7e8', 40, 160);
    scene.add(new T.HemisphereLight('#ffffff', '#6b7280', 1.6));
    const sun = new T.DirectionalLight('#fff6e0', 1.6); sun.position.set(30, 60, -20); scene.add(sun);

    // 地面・道床
    const ground = new T.Mesh(new T.PlaneGeometry(400, 400), mat('#7c8c5a')); ground.rotation.x = -Math.PI / 2; ground.position.y = -1.0; scene.add(ground);
    box(scene, 200, 0.05, L.zMax - 4.5 + 6, 0, -1.0, (4.5 + L.zMax) / 2, mat('#6b6255'));
    // 駅前の舗装
    const plaza = L.regions.find((r) => r.tag === 'plaza');
    box(scene, plaza.x1 - plaza.x0, 1.0, plaza.z1 - plaza.z0, (plaza.x0 + plaza.x1) / 2, -1.0, (plaza.z0 + plaza.z1) / 2, mat('#9ca3af'));
    if (type === 'small') { const p = L.regions.find((r) => r.tag === 'path'); box(scene, p.x1 - p.x0, 1.0, p.z1 - p.z0, (p.x0 + p.x1) / 2, -1.0, (p.z0 + p.z1) / 2, mat('#a8a29e')); }

    // レール・枕木
    const railM = mat('#57534e'), sleeperM = mat('#5b4636');
    L.tracks.forEach((t) => {
      box(scene, 200, 0.15, 0.08, 0, -0.95, t.zc - 0.53, railM);
      box(scene, 200, 0.15, 0.08, 0, -0.95, t.zc + 0.53, railM);
      for (let x = -100; x <= 100; x += 1.6) box(scene, 0.22, 0.08, 2.1, x, -1.0, t.zc, sleeperM);
    });

    // ホーム・上屋・番線
    const platM = mat('#b8b2a7'), edgeM = mat('#f5f5f4'), roofM = mat('#4b5563'), poleM = mat('#78716c');
    L.platforms.forEach((p, pi) => {
      box(scene, p.len, 1.0, p.z1 - p.z0, 0, -1.0, (p.z0 + p.z1) / 2, platM);
      if (p.island) box(scene, p.len, 0.02, 0.3, 0, 0, p.z0 + 0.45, edgeM);
      box(scene, p.len, 0.02, 0.3, 0, 0, p.z1 - 0.45, edgeM);
      const roofLen = type === 'small' ? 8 : p.len * 0.55;
      const zc = (p.z0 + p.z1) / 2;
      box(scene, roofLen, 0.15, (p.z1 - p.z0) - 0.6, -roofLen * 0.1, 3.3, zc, roofM);
      for (let x = -roofLen * 0.6; x <= roofLen * 0.4; x += 6) box(scene, 0.18, 3.3, 0.18, x, 0, zc, poleM);
      // 番線標
      const nos = p.tracks.join('・');
      const noTex = signTex([`${nos}番線`], { bg: '#1e3a8a', fg: '#ffffff', w: 256, h: 96 });
      sign(scene, noTex, 1.6, 0.6, -6, 2.8, zc + 0.01, 0); sign(scene, noTex, 1.6, 0.6, -6, 2.8, zc - 0.01, Math.PI);
      // 駅名標（国鉄ホーロー風）
      const up = dirs.find((d) => d.canUp), dn = dirs.find((d) => d.canDown);
      const prev = up ? up.shortUp : '', next = dn ? dn.shortDown : '';
      const nmTex = signTex([], {
        w: 768, h: 256, bg: '#ffffff', border: '#1f2937',
        draw: (g, w, h) => {
          g.fillStyle = '#111827'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = 'bold 110px "Hiragino Mincho ProN","Yu Mincho",serif'; g.fillText(name, w / 2, h * 0.38, w - 60);
          g.fillStyle = '#1d4ed8'; g.fillRect(16, h * 0.68, w - 32, 10);
          g.fillStyle = '#111827'; g.font = 'bold 36px sans-serif';
          g.textAlign = 'left'; g.fillText(prev ? `◀ ${prev}方面` : '', 30, h * 0.85, w / 2 - 40);
          g.textAlign = 'right'; g.fillText(next ? `${next}方面 ▶` : '', w - 30, h * 0.85, w / 2 - 40);
        },
      });
      for (const x of type === 'small' ? [-6] : [-24, 24]) {
        sign(scene, nmTex, 3.0, 1.0, x, 1.9, zc, 0);
        sign(scene, nmTex, 3.0, 1.0, x, 1.9, zc - 0.02, Math.PI);
        box(scene, 0.1, 1.4, 0.1, x - 1.4, 0, zc, poleM); box(scene, 0.1, 1.4, 0.1, x + 1.4, 0, zc, poleM);
      }
      // ベンチ
      for (const x of [-14, 30]) box(scene, 2.2, 0.45, 0.5, x, 0, zc + (p.island ? 0 : -1.2), mat('#2563eb'));
      void pi;
    });

    // 跨線橋
    if (L.bridge) {
      const B = L.bridge, wallM = mat('#d6d3d1'), stepM = mat('#a8a29e');
      box(scene, B.bx1 - B.sx1, 0.3, B.z1 - B.z0, (B.sx1 + B.bx1) / 2, DECK_H - 0.3, (B.z0 + B.z1) / 2, stepM);
      box(scene, B.bx1 - B.sx1, 1.1, 0.15, (B.sx1 + B.bx1) / 2, DECK_H, B.z0, wallM);
      box(scene, B.bx1 - B.sx1, 1.1, 0.15, (B.sx1 + B.bx1) / 2, DECK_H, B.z1, wallM);
      box(scene, 0.15, 2.6, B.z1 - B.z0, B.bx1, DECK_H, (B.z0 + B.z1) / 2, wallM);
      box(scene, B.bx1 - B.sx1 + 0.6, 0.2, B.z1 - B.z0 + 0.6, (B.sx1 + B.bx1) / 2, DECK_H + 2.7, (B.z0 + B.z1) / 2, roofM);
      L.platforms.forEach((p) => {
        const n = 14, dx = (B.sx1 - B.sx0) / n;
        for (let i = 0; i < n; i++) box(scene, dx + 0.02, ((i + 1) / n) * DECK_H, p.stair.z1 - p.stair.z0, B.sx0 + dx * (i + 0.5), 0, (p.stair.z0 + p.stair.z1) / 2, stepM);
        box(scene, B.sx1 - B.sx0, 1.0, 0.1, (B.sx0 + B.sx1) / 2, DECK_H / 2, p.stair.z0, wallM);
        box(scene, B.sx1 - B.sx0, 1.0, 0.1, (B.sx0 + B.sx1) / 2, DECK_H / 2, p.stair.z1, wallM);
        sign(scene, signTex([`⇧ ${p.tracks.join('・')}番線 のりば`], { bg: '#1e3a8a', fg: '#fff', w: 384, h: 96 }), 1.8, 0.45, B.sx0 - 0.2, 2.4, (p.stair.z0 + p.stair.z1) / 2, -Math.PI / 2);
      });
      // 橋の上の案内
      L.platforms.forEach((p) => {
        const zc = (p.stair.z0 + p.stair.z1) / 2;
        sign(scene, signTex([`${p.tracks.join('・')}番線 ⇩`], { bg: '#1e3a8a', fg: '#fff', w: 256, h: 96 }), 1.2, 0.45, B.sx1 + 0.4, DECK_H + 2.1, zc, Math.PI / 2);
      });
    }

    // 駅舎
    if (L.building) {
      const Bd = L.building, wallM = mat(Bd.wood ? '#8b5a2b' : '#e7e5e4'), floorM = mat('#d6d3d1');
      const zf = -Bd.d - 0.5, zb = -1.2, hw = Bd.w / 2, H = Bd.wood ? 4.2 : 7;
      box(scene, Bd.w, 0.05, Bd.d, 0, -0.04, (zf + zb) / 2, floorM);
      // 正面（扉の開口つき）
      const side = (hw - Bd.doorW / 2);
      box(scene, side, H, 0.3, -hw + side / 2, 0, zf, wallM);
      box(scene, side, H, 0.3, hw - side / 2, 0, zf, wallM);
      box(scene, Bd.doorW, H - 2.8, 0.3, 0, 2.8, zf, wallM);
      // 背面（改札の開口つき）
      const gx0 = Math.min(...L.gate.lanes) - 1.2, gx1 = Math.max(...L.gate.lanes) + 1.2;
      box(scene, gx0 + hw, H, 0.3, (-hw + gx0) / 2, 0, zb, wallM);
      box(scene, hw - gx1, H, 0.3, (gx1 + hw) / 2, 0, zb, wallM);
      box(scene, gx1 - gx0, H - 2.8, 0.3, (gx0 + gx1) / 2, 2.8, zb, wallM);
      box(scene, 0.3, H, Bd.d, -hw, 0, (zf + zb) / 2, wallM);
      box(scene, 0.3, H, Bd.d, hw, 0, (zf + zb) / 2, wallM);
      box(scene, Bd.w + 1.2, 0.4, Bd.d + 1.2, 0, H, (zf + zb) / 2, mat(Bd.wood ? '#374151' : '#9ca3af'));
      // 駅名看板（正面）
      sign(scene, signTex([`${name}駅`], { bg: Bd.wood ? '#f5f0e1' : '#ffffff', fg: '#111827', border: '#1f2937', w: 768, h: 192 }), Math.min(Bd.w * 0.6, 9), 1.6, 0, H - 1.0, zf - 0.2, Math.PI);
      if (!Bd.wood) sign(scene, signTex(['日本国有鉄道'], { bg: '#1d4ed8', fg: '#fff', w: 512, h: 96 }), 4, 0.75, 0, H - 2.3, zf - 0.2, Math.PI);
      // 天井
      box(scene, Bd.w, 0.1, Bd.d, 0, Math.min(H, 4.2) - 0.1, (zf + zb) / 2, mat('#f5f5f4'));
      // きっぷうりば
      const tk = L.ticket;
      if (tk.machines) {
        for (let i = 0; i < 4; i++) box(scene, 0.15, 1.5, 0.9, -hw + 0.4, 0, tk.z - 2 + i * 1.2, mat('#e5e7eb'));
        sign(scene, signTex(['きっぷうりば', { text: '自動券売機・みどりの窓口', size: 30 }], { bg: '#065f46', fg: '#fff', w: 512, h: 160 }), 3, 0.95, -hw + 0.25, 2.8, tk.z, Math.PI / 2);
      } else {
        box(scene, 0.6, 1.1, 3.2, -hw + 0.6, 0, tk.z, mat('#7c5a3a'));
        sign(scene, signTex(['出札', { text: 'きっぷうりば', size: 34 }], { bg: '#f5f0e1', fg: '#111827', border: '#7c5a3a', w: 384, h: 160 }), 1.8, 0.75, -hw + 0.25, 2.3, tk.z, Math.PI / 2);
        person(scene, -hw + 0.1, tk.z, Math.PI / 2, '#1e3a5f').position.x = -hw - 0.2;
      }
      // 運賃表・時刻表
      const fares = dirs.slice(0, 3).map((d) => `${d.shortUp}方面 ／ ${d.shortDown}方面（${d.line.name}）`);
      sign(scene, signTex([{ text: '運 賃 表', size: 44 }, ...fares.map((f) => ({ text: f, size: 26 }))], { bg: '#fafaf9', fg: '#111827', border: '#57534e', w: 768, h: 320 }), 4.2, 1.75, -hw + 0.25, 2.6, tk.z + (tk.machines ? 4.2 : 3.2), Math.PI / 2);
      // 改札ラッチと駅員
      const latchM = mat('#e7e5e4');
      const lanesX = L.gate.lanes;
      const latchXs = [];
      lanesX.forEach((x) => { latchXs.push(x - 0.75, x + 0.75); });
      [...new Set(latchXs.map((v) => v.toFixed(2)))].map(Number).forEach((x) => box(scene, 0.55, 1.0, 1.4, x, 0, -1.3, latchM));
      lanesX.forEach((x) => person(scene, x + 0.75, -0.6, Math.PI, '#1e3a5f'));
      sign(scene, signTex(['改 札 口'], { bg: '#1e3a8a', fg: '#fff', w: 384, h: 96 }), 2.2, 0.55, (gx0 + gx1) / 2, 3.1, zb - 0.2, Math.PI);
      // 時計
      sign(scene, signTex([], { w: 128, h: 128, bg: '#ffffff', draw: (g) => { g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 22); g.moveTo(64, 64); g.lineTo(94, 70); g.stroke(); } }), 0.8, 0.8, (gx0 + gx1) / 2 + 2.2, 3.1, zb - 0.2, Math.PI);
      // 待合室ベンチ
      box(scene, 3.2, 0.45, 0.6, hw - 3, 0, -Bd.d / 2 - 1, mat('#7c5a3a'));
      if (L.kiosk) {
        box(scene, 2.6, 1.1, 1.4, L.kiosk.x, 0, L.kiosk.z, mat('#f97316'));
        sign(scene, signTex(['KIOSK'], { bg: '#f97316', fg: '#fff', w: 256, h: 96 }), 2.2, 0.6, L.kiosk.x, 2.3, L.kiosk.z - 0.72, Math.PI);
        sign(scene, signTex(['立ちそば・うどん'], { bg: '#7f1d1d', fg: '#fff', w: 384, h: 96 }), 2.4, 0.6, hw - 0.25, 2.4, -4, -Math.PI / 2);
      }
    } else {
      // 小さな駅：待合所と「整理券」の案内
      const s = L.shelter;
      box(scene, 4, 2.6, 0.15, s.x, 0, s.z - 1, mat('#8b5a2b'));
      box(scene, 0.15, 2.6, 2.2, s.x - 2, 0, s.z, mat('#8b5a2b'));
      box(scene, 0.15, 2.6, 2.2, s.x + 2, 0, s.z, mat('#8b5a2b'));
      box(scene, 4.6, 0.15, 2.8, s.x, 2.6, s.z, mat('#374151'));
      box(scene, 3.2, 0.45, 0.5, s.x, 0, s.z - 0.6, mat('#7c5a3a'));
      sign(scene, signTex(['無人駅です', { text: 'きっぷは車内で車掌からお求めください', size: 24 }], { bg: '#fef9c3', fg: '#111827', border: '#a16207', w: 640, h: 180 }), 2.4, 0.7, s.x, 1.7, s.z - 0.85, 0);
      const ekTex = signTex([`${name}駅`], { bg: '#ffffff', fg: '#111827', border: '#1f2937', w: 512, h: 128 });
      sign(scene, ekTex, 2.4, 0.6, -12, 2.2, -5.61, Math.PI); sign(scene, ekTex, 2.4, 0.6, -12, 2.2, -5.59, 0);
      box(scene, 0.1, 2.0, 0.1, -13.1, 0, -5.6, poleM); box(scene, 0.1, 2.0, 0.1, -10.9, 0, -5.6, poleM);
    }

    // 遠景の山並み
    const hillM = mat('#4d6b4a');
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, r = 140 + (i % 3) * 15;
      const m = new T.Mesh(new T.CylinderGeometry(0, 18 + (i % 4) * 6, 14 + (i % 5) * 6, 6), hillM);
      m.position.set(Math.cos(a) * r, 4, Math.sin(a) * r); scene.add(m);
    }
    void line;
    return scene;
  };

  // 列車（1981年の車両色）
  const buildTrain = (kind, cars) => {
    const g = new T.Group();
    const look = {
      emu115: { body: '#f08300', band: '#1f7a3a', label: '115系' },
      dc40: { body: '#e9dcc5', band: '#c0392b', label: 'キハ40' },
      ltd: { body: '#f2e6c9', band: '#b91c1c', label: '485系' },
    }[kind];
    for (let i = 0; i < cars; i++) {
      const x = i * 20.5;
      box(g, 20, 3.0, 2.9, x, -0.6, 0, mat(look.body));
      box(g, 20, 0.8, 2.95, x, 0.3, 0, mat(look.band));
      box(g, 20, 0.25, 2.7, x, 2.4, 0, mat('#9ca3af'));
      for (let w = -8; w <= 8; w += 2.4) { box(g, 1.6, 0.9, 2.98, x + w, 1.1, 0, mat('#1f2937')); }
      box(g, 1.2, 2.0, 2.99, x - 6, -0.2, 0, mat('#374151'));
      box(g, 1.2, 2.0, 2.99, x + 6, -0.2, 0, mat('#374151'));
    }
    g.userData.label = look.label;
    return g;
  };

  // ---------- 本体 ----------
  class StationWalk {
    constructor() { this.open = false; }

    start(stIdx) {
      const app = window.jnrApp;
      const allSt = window.JNR_1981_ALL_STATIONS;
      if (!allSt || !allSt.all[stIdx]) return;
      const name = allSt.all[stIdx][0];
      const dirs = (app && app.tour) ? app.tour.getStationDirections(stIdx) : [];
      if (!dirs.length) { alertBox('この駅は方面データがないため、まだ歩けません。'); return; }
      const type = classify(stIdx, dirs);
      const L = buildLayout(type);
      const line = dirs[0].line;
      this.ctx = { stIdx, name, dirs, type, L, line };
      this.train = null; this.auto = false; this.route = null; this.yawTarget = null; this._walkT = 0;
      this.state = { hasTicket: type === 'small', ticketDir: null, punched: type === 'small', trainArrived: false, boarded: false, waiting: false };
      this._ui();
      this._three();
      this.open = true;
      this._setGoal();
      this._loop();
    }

    _ui() {
      const { name, type } = this.ctx;
      const root = el('div', { id: 'stWalk' });
      root.innerHTML = `
        <canvas class="sw-cv"></canvas>
        <div class="sw-top">
          <div class="sw-title">🚶 ${esc(name)}駅を歩く <small>${esc(TYPE_LABEL[type])}</small></div>
          <button class="sw-x" title="閉じる">✕</button>
        </div>
        <div class="sw-goal"></div>
        <div class="sw-toast hidden"></div>
        <div class="sw-act"></div>
        <div class="sw-ctl">
          <div class="sw-stick"><div class="sw-knob"></div></div>
          <button class="sw-auto">🧭 次へ自動で歩く</button>
        </div>
        <div class="sw-note">※構内の配置は駅の規模からつくった再現です（実際の配置とは異なります）。PC：WASD／矢印キーで移動・ドラッグで見回し　スマホ：左下のスティックで移動・画面ドラッグで見回し</div>
        <div class="sw-ticket hidden"></div>`;
      document.body.appendChild(root);
      this.root = root;
      this.cv = root.querySelector('.sw-cv');
      root.querySelector('.sw-x').addEventListener('click', () => this.close());
      root.querySelector('.sw-auto').addEventListener('click', () => { this.auto = !this.auto; this._syncAuto(); });
      this._bindInput();
    }

    _syncAuto() { this.root.querySelector('.sw-auto').textContent = this.auto ? '⏸ 自動歩行をとめる' : '🧭 次へ自動で歩く'; }

    _three() {
      const { L } = this.ctx;
      const r = new T.WebGLRenderer({ canvas: this.cv, antialias: true });
      r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      this.renderer = r;
      this.scene = buildScene(this.ctx);
      this.camera = new T.PerspectiveCamera(70, 1, 0.1, 400);
      this.pos = { x: L.entry.x, z: L.entry.z, h: 0 };
      this.yaw = 0; this.pitch = 0; // yaw=0 で +z（ホーム方向）を向く
      this._resize = () => {
        const w = window.innerWidth, h = window.innerHeight;
        r.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
      };
      window.addEventListener('resize', this._resize); this._resize();
    }

    _bindInput() {
      this.keys = {};
      this._kd = (e) => { if (!this.open) return; this.keys[e.key.toLowerCase()] = true; if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault(); if (e.key === 'Escape') this.close(); };
      this._ku = (e) => { this.keys[e.key.toLowerCase()] = false; };
      window.addEventListener('keydown', this._kd); window.addEventListener('keyup', this._ku);
      // 見回し（画面ドラッグ）
      let look = null;
      this.cv.addEventListener('pointerdown', (e) => { look = { x: e.clientX, y: e.clientY, id: e.pointerId }; this.cv.setPointerCapture(e.pointerId); });
      this.cv.addEventListener('pointermove', (e) => {
        if (!look || look.id !== e.pointerId) return;
        this.yaw -= (e.clientX - look.x) * 0.005; this.pitch -= (e.clientY - look.y) * 0.004;
        this.pitch = Math.max(-1.1, Math.min(1.1, this.pitch)); look.x = e.clientX; look.y = e.clientY;
      });
      this.cv.addEventListener('pointerup', () => { look = null; });
      // 移動スティック
      const stick = this.root.querySelector('.sw-stick'), knob = this.root.querySelector('.sw-knob');
      this.stick = { x: 0, y: 0 };
      let sp = null;
      const upd = (e) => {
        const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
        const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
        this.stick = { x: dx, y: dy }; knob.style.transform = `translate(${dx * 30}px,${dy * 30}px)`;
      };
      stick.addEventListener('pointerdown', (e) => { sp = e.pointerId; stick.setPointerCapture(e.pointerId); this.auto = false; this._syncAuto(); upd(e); });
      stick.addEventListener('pointermove', (e) => { if (sp === e.pointerId) upd(e); });
      const end = () => { sp = null; this.stick = { x: 0, y: 0 }; knob.style.transform = ''; };
      stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    }

    // ---- 目的地と自動歩行ルート ----
    _platformFor(dir) {
      const { L } = this.ctx;
      if (L.platforms.length === 1) return L.platforms[0];
      return dir === 'up' ? L.platforms[0] : L.platforms[1];
    }

    _route() {
      const { L, type } = this.ctx, s = this.state;
      const pts = [];
      if (s.waiting || s.trainArrived) return pts;
      if (type === 'small') {
        if (this.pos.z < -0.5) pts.push({ x: -12, z: -8 }, { x: -12, z: 1.5 });
        pts.push({ x: -2, z: 3.2, goal: 'wait' });
        return pts;
      }
      const Bd = L.building;
      if (!s.hasTicket) {
        pts.push({ x: 0, z: -Bd.d - 2 }, { x: 0, z: -Bd.d + 1.5 }, { x: L.ticket.x + 1.6, z: L.ticket.z, goal: 'ticket', faceYaw: -Math.PI / 2 });
        return pts;
      }
      const lane = L.gate.lanes[Math.floor(L.gate.lanes.length / 2)];
      if (this.pos.z < -1.9) pts.push({ x: lane, z: -2.6 });
      if (this.pos.z < 0.3) pts.push({ x: lane, z: 1.2 });
      const P = this._platformFor(s.ticketDir);
      if (P === L.platforms[0]) {
        pts.push({ x: lane, z: 3.6, goal: 'wait' });
        return pts;
      }
      const B = L.bridge, A = L.platforms[0];
      const zA = (A.stair.z0 + A.stair.z1) / 2, zP = (P.stair.z0 + P.stair.z1) / 2;
      if (this.pos.h < 0.5 && this.pos.z < A.z1) pts.push({ x: B.sx0 - 1.5, z: zA }, { x: B.sx1 + 1.2, z: zA });
      if (this.pos.h > 0.5 || this.pos.z < A.z1) pts.push({ x: B.sx1 + 1.2, z: zP }, { x: B.sx0 - 1.5, z: zP });
      pts.push({ x: 0, z: P.z0 + 2.0, goal: 'wait' });
      return pts;
    }

    _setGoal() {
      const s = this.state, { type, dirs } = this.ctx;
      let t;
      if (!s.hasTicket) t = '🎫 まずは「きっぷうりば」できっぷを買おう（左の壁ぎわ）';
      else if (!s.punched) t = '🚶 改札口を通ってホームへ（駅員さんがきっぷに鋏を入れます）';
      else if (!s.ticketDir) t = '🚉 乗りたい方面のホームへ行こう';
      else if (s.boarded) t = '';
      else if (s.trainArrived) t = '🚃 列車が来ました！「乗車する」で発車します';
      else {
        const d = s.ticketDir === 'up' ? dirs.find((x) => x.canUp) : dirs.find((x) => x.canDown);
        const P = this._platformFor(s.ticketDir);
        t = `🚉 ${P.tracks.join('・')}番線へ（${d ? (s.ticketDir === 'up' ? d.upLabel : d.downLabel) : ''}）。ホームの白線の手前で列車を待とう`;
      }
      if (type === 'small' && !s.ticketDir) t = '🚉 坂道をのぼってホームへ。無人駅なので、きっぷは車内で買います';
      this.root.querySelector('.sw-goal').textContent = t;
      this.route = this._route();
    }

    _toast(msg, ms) {
      const t = this.root.querySelector('.sw-toast');
      t.innerHTML = msg; t.classList.remove('hidden');
      clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.add('hidden'), ms || 3200);
    }

    _actions() {
      // 近くにあるものに応じたボタン
      const { L, dirs, type } = this.ctx, s = this.state, p = this.pos;
      const box = this.root.querySelector('.sw-act');
      let html = '';
      const near = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
      if (!s.hasTicket && L.ticket && near(L.ticket.x, L.ticket.z, 3.2) && p.h < 0.5) html = '<button data-a="ticket">🎫 きっぷを買う</button>';
      const P = s.ticketDir ? this._platformFor(s.ticketDir) : null;
      const onPlatform = (pl) => p.h < 0.3 && p.z > pl.z0 && p.z < pl.z1 && Math.abs(p.x) < pl.len / 2;
      if (type === 'small' && !s.ticketDir && onPlatform(L.platforms[0])) {
        html = dirs.filter((d) => d.canUp || d.canDown).slice(0, 2).map((d) => `${d.canUp ? `<button data-a="dir" data-d="up">◀ ${esc(d.upLabel)}</button>` : ''}${d.canDown ? `<button data-a="dir" data-d="down">${esc(d.downLabel)} ▶</button>` : ''}`).join('');
        html = `<span>どちらへ乗りますか？</span>${html}`;
      }
      if (P && onPlatform(P) && !s.trainArrived && !s.waiting) html = '<button data-a="wait">⏱ ここで列車を待つ</button>';
      if (s.trainArrived && !s.boarded && P && onPlatform(P)) html = '<button data-a="board" class="hot">🚃 乗車する（車窓の旅へ）</button>';
      if (box.dataset.html !== html) {
        box.dataset.html = html; box.innerHTML = html;
        box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => this._do(b.dataset.a, b.dataset.d)));
      }
    }

    _do(a, d) {
      const { dirs, name } = this.ctx, s = this.state;
      if (a === 'ticket') { this._showTicketPicker(); return; }
      if (a === 'dir') { s.ticketDir = d; this._setGoal(); this._toast('🚉 白線の内側で列車を待ちましょう'); return; }
      if (a === 'wait') { this._arrive(); return; }
      if (a === 'board') {
        s.boarded = true; SE.chime();
        this._toast(`🚃 発車します！ ${esc(name)}駅から車窓の旅へ`, 1800);
        setTimeout(() => {
          this.close();
          const btn = document.getElementById(s.ticketDir === 'up' ? 'btnDepartUp' : 'btnDepartDown');
          if (btn && !btn.classList.contains('hidden')) btn.click();
        }, 1600);
      }
      void dirs;
    }

    _showTicketPicker() {
      const { dirs, name, L } = this.ctx;
      const pk = this.root.querySelector('.sw-ticket');
      const opts = [];
      dirs.forEach((d) => { if (d.canUp) opts.push({ dir: 'up', label: d.upLabel, line: d.line.name }); if (d.canDown) opts.push({ dir: 'down', label: d.downLabel, line: d.line.name }); });
      pk.innerHTML = `<div class="sw-tk-box"><b>${L.ticket.machines ? '自動券売機' : '出札窓口'}「どちらまで？」</b>
        ${opts.slice(0, 6).map((o, i) => `<button data-i="${i}">${esc(o.label)}<small>${esc(o.line)}</small></button>`).join('')}
        <button data-c="1" class="sub">やめる</button></div>`;
      pk.classList.remove('hidden');
      pk.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => {
        const o = opts[+b.dataset.i];
        this.state.hasTicket = true; this.state.ticketDir = o.dir;
        pk.classList.add('hidden'); SE.ticket();
        this._toast(`<div class="sw-kouken"><div>${esc(name)} から</div><div class="big">${esc(o.label.replace(/ 方面$/, ''))} 方面ゆき</div><div>${esc(o.line)}　昭和56年10月　当日限り有効</div><div class="jnr">日本国有鉄道</div></div>`, 4200);
        this._setGoal();
      }));
      pk.querySelector('[data-c]').addEventListener('click', () => pk.classList.add('hidden'));
    }

    _arrive() {
      const s = this.state, { L, line } = this.ctx;
      s.waiting = true;
      const P = this._platformFor(s.ticketDir);
      const trackNo = P.island ? P.tracks[0] : P.tracks[0];
      const tr = L.tracks.find((t) => t.no === trackNo);
      const kind = /^sp/.test(line.cat) || line.region === '北海道' ? 'dc40' : line.cat === 'trunk' ? 'emu115' : 'dc40';
      const cars = this.ctx.type === 'small' ? 2 : this.ctx.type === 'medium' ? 4 : 6;
      const train = buildTrain(kind, cars);
      train.position.set(-140, 0, tr.zc);
      this.scene.add(train);
      this.train = { g: train, x: -140, stopX: -((cars - 1) * 20.5) / 2, v: 18 };
      this._toast(`📢 まもなく${P.tracks[0]}番線に列車がまいります。白線の内側までお下がりください`, 3600);
      SE.chime(); setTimeout(() => SE.arrive(), 1200);
    }

    _step(dt) {
      const p = this.pos, s = this.state, { L } = this.ctx;
      // 入力 → 移動ベクトル（ローカル座標）
      let f = 0, st = 0, turn = 0;
      const k = this.keys;
      if (k.w || k.arrowup) f += 1; if (k.s || k.arrowdown) f -= 1;
      if (k.a) st -= 1; if (k.d) st += 1;
      if (k.arrowleft) turn += 1; if (k.arrowright) turn -= 1;
      f += -this.stick.y; st += this.stick.x;
      this.yaw += turn * dt * 1.8;
      let mx = 0, mz = 0;
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      if (this.auto && this.route && this.route.length) {
        const tgt = this.route[0];
        const dx = tgt.x - p.x, dz = tgt.z - p.z, dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          this.route.shift();
          if (!this.route.length) { this.auto = false; this._syncAuto(); if (tgt.faceYaw != null) this.yawTarget = tgt.faceYaw; }
        } else {
          mx = dx / dist; mz = dz / dist;
          const want = Math.atan2(mx, mz);
          let d = want - this.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
          this.yaw += d * Math.min(1, dt * 4); this.pitch *= 0.95;
        }
      } else if (f || st) {
        const m = Math.hypot(f, st); f /= Math.max(1, m); st /= Math.max(1, m);
        mx = sy * f - cy * st; mz = cy * f + sy * st;
      }
      if (this.yawTarget != null) {
        let d = this.yawTarget - this.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        this.yaw += d * Math.min(1, dt * 4); if (Math.abs(d) < 0.02) this.yawTarget = null;
      }
      const speed = 3.4;
      if (mx || mz) {
        const nx = p.x + mx * speed * dt, nz = p.z + mz * speed * dt;
        let h = floorAt(L, nx, nz, p.h, s);
        if (h != null) { p.x = nx; p.z = nz; p.h = h; }
        else if ((h = floorAt(L, nx, p.z, p.h, s)) != null) { p.x = nx; p.h = h; }
        else if ((h = floorAt(L, p.x, nz, p.h, s)) != null) { p.z = nz; p.h = h; }
        else if (!s.hasTicket && L.gate && Math.abs(nz - L.gate.z) < 1.4) {
          if (!this._gateWarned || performance.now() - this._gateWarned > 3000) { this._gateWarned = performance.now(); this._toast('✋ きっぷを買ってから改札を通りましょう'); }
        }
        this._walkT = (this._walkT || 0) + dt;
        if (this._walkT > 0.42) { this._walkT = 0; SE.step(); }
      }
      // 改札通過
      if (L.gate && s.hasTicket && !s.punched && p.z > L.gate.z) {
        s.punched = true; SE.punch();
        this._toast('✂️ パチン！ 駅員さんがきっぷに鋏を入れました。「いってらっしゃい」', 3000);
        this._setGoal();
      }
      // 列車の入線
      if (this.train && !s.trainArrived) {
        const t = this.train;
        const remain = t.stopX - t.x;
        t.v = Math.max(1.2, Math.min(18, remain * 0.35));
        t.x += t.v * dt;
        if (t.x >= t.stopX) { t.x = t.stopX; s.trainArrived = true; this._setGoal(); SE.bell(); this._toast(`🚃 ${t.g.userData.label}が到着しました。ドアが開きます`); }
        t.g.position.x = t.x;
      }
    }

    _loop() {
      let last = performance.now();
      const frame = (now) => {
        if (!this.open) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        this._step(dt);
        const p = this.pos;
        this.camera.position.set(p.x, p.h + EYE, p.z);
        const dir = new T.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
        this.camera.lookAt(p.x + dir.x, p.h + EYE + dir.y, p.z + dir.z);
        this.renderer.render(this.scene, this.camera);
        this._acc = (this._acc || 0) + dt;
        if (this._acc > 0.2) { this._acc = 0; this._actions(); if (!this.auto) this.route = this._route(); }
        this.raf = requestAnimationFrame(frame);
      };
      this.raf = requestAnimationFrame(frame);
    }

    close() {
      if (!this.open) return;
      this.open = false;
      cancelAnimationFrame(this.raf);
      window.removeEventListener('resize', this._resize);
      window.removeEventListener('keydown', this._kd); window.removeEventListener('keyup', this._ku);
      this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      this.renderer.dispose();
      this.root.remove();
    }
  }

  const alertBox = (msg) => { const t = el('div', { className: 'sw-alert' }, esc(msg)); document.body.appendChild(t); setTimeout(() => t.remove(), 2600); };

  // ---------- スタイル ----------
  const css = `
  #stWalk{position:fixed;inset:0;z-index:9500;background:#000;font-family:"Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif;color:#f8fafc;touch-action:none;user-select:none}
  #stWalk .sw-cv{position:absolute;inset:0;width:100%;height:100%;display:block}
  #stWalk .sw-top{position:absolute;left:8px;right:8px;top:8px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none}
  #stWalk .sw-title{background:rgba(15,23,42,.82);border:1px solid #facc15;border-radius:10px;padding:6px 10px;font-weight:800;font-size:15px}
  #stWalk .sw-title small{display:block;font-weight:500;font-size:11px;color:#fde68a}
  #stWalk .sw-x{pointer-events:auto;background:rgba(15,23,42,.85);color:#fff;border:1px solid #64748b;border-radius:10px;font-size:18px;padding:6px 12px;cursor:pointer}
  #stWalk .sw-goal{position:absolute;left:8px;right:8px;top:62px;background:rgba(30,58,138,.86);border-radius:9px;padding:7px 10px;font-size:13.5px;font-weight:700;pointer-events:none}
  #stWalk .sw-goal:empty{display:none}
  #stWalk .sw-toast{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);max-width:88vw;background:rgba(15,23,42,.92);border:2px solid #facc15;border-radius:12px;padding:12px 16px;font-size:15px;font-weight:700;text-align:center;pointer-events:none}
  #stWalk .sw-toast.hidden,#stWalk .sw-ticket.hidden{display:none}
  #stWalk .sw-act{position:absolute;left:50%;bottom:150px;transform:translateX(-50%);display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:92vw;align-items:center}
  #stWalk .sw-act span{background:rgba(15,23,42,.85);padding:6px 10px;border-radius:8px;font-size:13px}
  #stWalk .sw-act button,#stWalk .sw-auto{background:#facc15;color:#111827;border:0;border-radius:10px;padding:11px 14px;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)}
  #stWalk .sw-act button.hot{background:#22c55e;color:#052e16;animation:swp 1s infinite}
  @keyframes swp{50%{transform:scale(1.06)}}
  #stWalk .sw-ctl{position:absolute;left:14px;right:14px;bottom:44px;display:flex;justify-content:space-between;align-items:flex-end;pointer-events:none}
  #stWalk .sw-stick{pointer-events:auto;width:110px;height:110px;border-radius:50%;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.4);display:flex;align-items:center;justify-content:center;touch-action:none}
  #stWalk .sw-knob{width:46px;height:46px;border-radius:50%;background:rgba(250,204,21,.9)}
  #stWalk .sw-auto{pointer-events:auto;font-size:14px;background:#38bdf8}
  #stWalk .sw-note{position:absolute;left:8px;right:8px;bottom:6px;font-size:10.5px;color:#cbd5e1;text-shadow:0 1px 2px #000;pointer-events:none}
  #stWalk .sw-ticket{position:absolute;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center}
  #stWalk .sw-tk-box{background:#f5f0e1;color:#111827;border-radius:12px;padding:14px;width:min(420px,92vw);display:flex;flex-direction:column;gap:8px}
  #stWalk .sw-tk-box button{border:1px solid #a8a29e;background:#fff;border-radius:9px;padding:10px;font-size:15px;font-weight:700;text-align:left;cursor:pointer}
  #stWalk .sw-tk-box button small{display:block;font-weight:500;color:#57534e;font-size:12px}
  #stWalk .sw-tk-box button.sub{background:#e7e5e4;text-align:center}
  #stWalk .sw-kouken{background:#f3d9a4;color:#3b2f1e;border-radius:6px;padding:10px 16px;font-family:"Hiragino Mincho ProN","Yu Mincho",serif;min-width:240px;border:2px dashed #8b6b3e}
  #stWalk .sw-kouken .big{font-size:22px;font-weight:900;margin:4px 0}
  #stWalk .sw-kouken .jnr{font-size:11px;margin-top:4px}
  .sw-alert{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:9600;background:#0f172a;color:#fff;border:1px solid #facc15;border-radius:10px;padding:10px 14px;font-size:14px}
  #btnWalkStation{background:#7c3aed;color:#fff}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const walk = new StationWalk();
  window.JNR_STATION_WALK = walk;

  // ---------- 駅カルテに「駅の中を歩く」ボタンを追加 ----------
  const hook = () => {
    const app = window.jnrApp;
    const actions = document.querySelector('#inspectorCard .insp-actions');
    if (!app || !actions || typeof app.selectAnyStation !== 'function') { setTimeout(hook, 300); return; }
    const btn = el('button', { id: 'btnWalkStation', className: 'action-btn hidden', textContent: '🚶 駅の中を歩く（3D）' });
    actions.insertBefore(btn, actions.firstChild);
    let cur = null;
    btn.addEventListener('click', () => { if (cur != null) walk.start(cur); });
    const origAny = app.selectAnyStation.bind(app);
    app.selectAnyStation = (idx, zoom) => { origAny(idx, zoom); cur = idx; btn.classList.remove('hidden'); };
    const hideFor = ['selectLine', 'selectTrain', 'selectStation'];
    hideFor.forEach((m) => {
      if (typeof app[m] !== 'function') return;
      const o = app[m].bind(app);
      app[m] = (...a) => { const r = o(...a); if (app.selectedStationIdx == null) { btn.classList.add('hidden'); cur = null; } return r; };
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hook, 0)); else setTimeout(hook, 0);
})();
