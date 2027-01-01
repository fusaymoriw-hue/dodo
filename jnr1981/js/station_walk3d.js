// 1981年 国鉄駅 一人称3Dウォーク（v14.4、v15.74x で乗ったあとも続く：車内を歩いて席に座り、車窓の景色をながめ、次の駅で降りる／乗り続ける、v15.74q で質感を喫茶店づくりのやり方で作り直し、v15.74s〜t で山なみ・雲・駅前広場・売店・駅舎の内装・ラッシュ・道床など（自己評価のくり返し）、v15.74r で人・列車・線路まわりの実在感、v15.74u で駅舎を地域・駅名ごとに変え史実の駅舎8つ、v15.74v で5つ追加、v15.74w でユーザーの写真の表から計70駅）
// いまの時刻の「1981年10月の駅」に入り、24hダイヤの本物の列車を見て、きっぷを買い、改札を抜け、
// 跨線橋を渡ってホームで待ち、その列車に乗ってそのまま24hダイヤの旅へ出る。
// 構内配置は駅の規模（大・中・小）からつくった再現。ただし PROFILES の主要14駅は1981年ごろの番線・ホームの並びを資料にもとづいて再現（推定をふくむ）。
(function () {
  'use strict';
  const T = window.THREE_JNR;
  const AME = window.__SW_AME ? window.__SW_AME({ T }) : null; window.__SW_AMEI = AME; // v15.78f336 雨の日の、ぬれた地面・道・屋根（ride_ame.js）
  if (!T) return;

  const BIG_STATIONS = new Set(['東京', '上野', '新宿', '池袋', '渋谷', '品川', '横浜', '大宮', '千葉', '名古屋', '京都', '大阪', '天王寺', '三ノ宮', '神戸', '岡山', '広島', '下関', '門司', '小倉', '博多', '熊本', '西鹿児島', '仙台', '盛岡', '青森', '函館', '札幌', '旭川', '新潟', '長野', '金沢', '富山', '静岡', '浜松', '高松', '松山', '高知', '徳島', '米子', '福知山', '姫路', '米原', '岐阜', '高崎', '水戸', '郡山', '福島', '秋田', '山形', '長崎', '鹿児島', '大分', '宮崎']);
  const EYE = 1.6, STEP = 0.6, DECK_H = 6.6, UNDER_H = 4.4;
  const SX0 = 4, SX1 = 16, BX1 = 19.5; // 階段 x=4→16、跨線橋 x=16→19.5
  const CAR_LEN = 20.5;

  // ---------- 小物 ----------
  const el = (tag, attrs, html) => { const e = document.createElement(tag); if (attrs) Object.assign(e, attrs); if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hm = (m) => { m = ((Math.floor(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const canon = (a, b) => (a <= b ? `${a}|${b}` : `${b}|${a}`);
  const ahead = (t, now) => ((t - now) % 1440 + 1440) % 1440; // now から t まで何分後か
  const plainName = (tr) => String(tr.name || '').replace(/[「」『』]/g, '').replace(/（.*?）/g, '');
  const shortName = (tr) => (tr.type === 'local' || tr.type === 'mixed' ? '' : plainName(tr).replace(/^(L特急|特急|急行|寝台特急|快速|夜行急行|新快速)/, ''));
  const FONT = '"Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif';

  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    tex.userData = { canvas: c };
    return tex;
  };
  const signTex = (lines, opt) => {
    opt = opt || {};
    return canvasTex(opt.w || 512, opt.h || 128, (g, w, h) => {
      g.fillStyle = opt.bg || '#f8fafc'; g.fillRect(0, 0, w, h);
      if (opt.border) { g.strokeStyle = opt.border; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }
      g.textBaseline = 'middle';
      const n = lines.length;
      lines.forEach((ln, i) => {
        const t = typeof ln === 'string' ? { text: ln } : ln;
        const size = t.size || Math.floor(h / (n + 0.6));
        g.font = `bold ${size}px ${t.serif ? '"Hiragino Mincho ProN","Yu Mincho",serif' : FONT}`;
        g.fillStyle = t.color || opt.fg || '#111827';
        g.textAlign = t.align || 'center';
        g.fillText(t.text, t.x != null ? t.x * w : w / 2, t.y != null ? t.y * h : (h / (n + 1)) * (i + 1), w - 24);
      });
    });
  };

  // ---------- 音（外部音声なし） ----------
  let actx = null;
  const ac = () => { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_e) { actx = null; } } if (actx && actx.state === 'suspended') actx.resume(); return actx; };
  const beep = (freq, dur, type, vol, delay) => {
    const a = ac(); if (!a) return;
    const t0 = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  };
  const noiseBuf = (sec) => { const a = ac(); const n = Math.floor(a.sampleRate * sec), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; };
  const noise = (dur, vol, lp, delay) => {
    const a = ac(); if (!a) return;
    const s = a.createBufferSource(); s.buffer = noiseBuf(dur);
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp || 800;
    const g = a.createGain(); const t0 = a.currentTime + (delay || 0);
    g.gain.setValueAtTime(vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(a.destination); s.start(t0);
  };
  const SE = {
    step: (fast) => noise(fast ? 0.055 : 0.07, fast ? 0.075 : 0.06, fast ? 540 : 420),
    punch: () => { noise(0.04, 0.6, 5000); beep(2600, 0.04, 'square', 0.05); },
    ticket: () => { beep(880, 0.08, 'sine', 0.06); beep(1320, 0.1, 'sine', 0.06, 0.09); noise(0.25, 0.05, 2500, 0.15); },
    bell: (sec) => { const n = Math.floor((sec || 4) / 0.075); for (let i = 0; i < n; i++) beep(i % 2 ? 1900 : 2150, 0.07, 'square', 0.03, i * 0.075); },
    chime: () => { [659, 523, 587, 392].forEach((f, i) => beep(f, 0.55, 'sine', 0.06, i * 0.42)); },
    door: () => { noise(0.9, 0.25, 1800); beep(180, 0.3, 'sine', 0.05, 0.6); },
    horn: () => { beep(330, 0.6, 'sawtooth', 0.04); beep(392, 0.6, 'sawtooth', 0.03); },
    rumble: (sec) => noise(sec || 4, 0.3, 220),
    joint: (v, k) => { const a = ac(); if (!a || !(v > 1)) return; [0, 2.1, 4.9, 7.0].forEach((x, i) => { const d = x / v; if (d > 1.2) return; noise(0.05, (i % 2 ? 0.16 : 0.2) * (k || 1), 650, d); beep(i % 2 ? 62 : 74, 0.07, 'sine', 0.07 * (k || 1), d); }); }, // v15.78f110 レールのつぎ目（25m）の「ガタンゴトン」：となりの車両の後ろの台車と自分の車両の前の台車の4つの車輪
  };
  const Ambience = {
    start(kind, night) {
      const a = ac(); if (!a) return;
      this.stop();
      const s = a.createBufferSource(); s.buffer = noiseBuf(4); s.loop = true;
      const f = a.createBiquadFilter(); f.type = 'bandpass';
      const g = a.createGain();
      if (kind === 'ride') { f.frequency.value = 170; f.Q.value = 0.35; g.gain.value = 0.09; } // 走る車内のごう音
      else if (kind === 'large') { f.frequency.value = 650; f.Q.value = 0.6; g.gain.value = 0.06; }
      else if (kind === 'medium') { f.frequency.value = 500; f.Q.value = 0.5; g.gain.value = 0.03; }
      else { f.frequency.value = 300; f.Q.value = 0.3; g.gain.value = 0.015; }
      s.connect(f); f.connect(g); g.connect(a.destination); s.start();
      this.src = s; this.g = kind === 'ride' ? g : null; this.f = kind === 'ride' ? f : null;
      if (kind !== 'ride' && (night || kind === 'small')) this.timer = setInterval(() => { if (Math.random() < 0.7) for (let i = 0; i < 3; i++) beep(4100 + Math.random() * 300, 0.03, 'sine', night ? 0.02 : 0.008, i * 0.06); }, 420);
    },
    stop() { if (this.src) { try { this.src.stop(); } catch (_e) { /* ignore */ } } this.src = null; this.g = null; clearInterval(this.timer); },
    speed(v, tun) { if (!this.g) return; const k = Math.min(1, v / 25); this.g.gain.value = (0.025 + 0.075 * k) * (tun ? 1.6 : 1); this.f.frequency.value = 120 + 90 * k; }, // v15.78f110 走る音は速さで大きく、トンネルの中はさらに大きく
  };
  const Speech = {
    say(text) {
      try {
        if (!window.speechSynthesis) return;
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ja-JP'; u.rate = 0.92; u.pitch = 1.05; u.volume = 0.9;
        const v = speechSynthesis.getVoices().find((x) => /ja/i.test(x.lang));
        if (v) u.voice = v;
        speechSynthesis.speak(u);
      } catch (_e) { /* ignore */ }
    },
    stop() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (_e) { /* ignore */ } },
  };
  const speakType = (tr) => {
    const t = tr.typeLabel || '';
    if (/L特急/.test(t)) return 'エル特急';
    if (/寝台/.test(t)) return '寝台特急';
    if (/特急/.test(t)) return '特急';
    if (/急行/.test(t)) return '急行';
    if (/快速/.test(t)) return '快速';
    return '普通';
  };

  // ---------- 時刻表（24hダイヤ） ----------
  let carsFixed = false; const fixCars = (rf) => { if (carsFixed || !rf.schedule || !rf.schedule.trains) return; carsFixed = true; const key = (q) => q.st ?? q.name ?? q.station, E = new Set(), TT = rf.schedule.trains; /* v15.78f41 時刻表の取りこみで「特急＝電車」「快速＝電車」としていたので、四国・山陰・北海道の特急や快速まで電車（架線つき）になっていた。普通の電車が止まらない駅ばかり走る特急・快速は気動車に */
    for (const t of TT) if (t.car === 'limited' && !/特急/.test(t.typeLabel || '')) t.car = 'shonan'; // v15.78f113 普通・急行が特急の車両（リクライニング席）で走っていた（仙石線・飯田線の普通、まつしま・立山など29本）
    for (const t of TT) if (t.stops && (t.car === 'shonan' || t.car === 'limited')) { const st = t.stops.filter((q) => !q.pass).map(key); let bad = (t.lineIds || []).some((id) => NONE_EL.has(id)); for (let i = 1; !bad && i < st.length; i++) bad = partNon(st[i - 1], st[i]) || noneEdge(st[i - 1], st[i]); if (bad) t.car = 'kiha'; }
    for (const t of TT) if (t.car === 'shonan' && t.type !== 'rapid' && t.stops) for (const q of t.stops) E.add(key(q));
    for (const t of TT) if (t.stops && ((t.car === 'shonan' && t.type === 'rapid') || t.car === 'limited') && t.stops.filter((q) => !q.pass && !E.has(key(q))).length >= 2) t.car = 'kiha';
    /* v15.78f203 時刻表の列車番号に車両を合わせる。D＝気動車、M＝電車、数字だけ・レ＝機関車が引く客車。普通・快速1,274本の車両が変わった */
    const badEl = (t) => { const st = (t.stops || []).filter((q) => !q.pass).map(key); if ((t.lineIds || []).some((id) => NONE_EL.has(id))) return true; for (let i = 1; i < st.length; i++) if (partNon(st[i - 1], st[i]) || noneEdge(st[i - 1], st[i])) return true; return false; };
    const kin = {}, base = (t) => (String(t.name || '').match(/「([^」0-9０-９]+)[0-9０-９]*号?」/) || [])[1];
    for (const t of TT) { const m = String(t.no || '').match(/^\d+([A-Zレ]?)$/), nm = String(t.name || ''); if (!m || /混合|SL|筑肥/.test(nm)) continue; const k = m[1], sleep = /寝台|特急/.test(t.typeLabel || ''); if (/寝台特急/.test(t.typeLabel || '') && t.car === 'limited') t.car = 'bluetrain'; // 彗星1号が座席の特急になっていた
     
      if (k === 'D') { if (/^(shonan|retro|bluetrain)$/.test(t.car) && !sleep) t.car = 'kiha'; }
      else if (k === 'M') { if (/L特急/.test(t.typeLabel || '')) { if (/^(bluetrain|shonan)$/.test(t.car)) t.car = 'limited'; } else if (sleep) { if (t.car === 'bluetrain') t.m583 = true; } else if (/^(retro|bluetrain|kiha)$/.test(t.car) && (t.car !== 'kiha' || t.type === 'local')) t.car = 'shonan'; }
      else if ((k === '' || k === 'レ') && !sleep && /^(shonan|kiha|retro)$/.test(t.car)) { t.wire = t.car === 'shonan'; t.car = 'retro'; if (badEl(t) || /山陰線|播但線|福知山線|姫新線|因美線|若桜線|津山線|吉備線|大社線|岩徳線|日中線|磐越東線|阿仁合線|男鹿線|小浜線|城端線|氷見線|久大線|豊肥線|肥薩線|吉都線|香月線|上山田線|高徳線|土讃線|予讃線/.test(nm)) { t.dloco = true; t.wire = false; } }
      if (/急行/.test(t.typeLabel || '') && (k === 'M' || k === 'D') && base(t)) kin[base(t)] = t.car; }
    for (const t of TT) if (t.car === 'retro' && /急行/.test(t.typeLabel || '') && !/\d+[A-Zレ]?$|レ/.test(String(t.no || '')) && kin[base(t)]) t.car = kin[base(t)]; }; // 番号のない急行は、同じ名前の列車に合わせる
  /* v15.78f62 乗り鉄の全線乗車「非電化の線に電車と架線」：1981年10月に架線のなかった線（全線）と、一部だけ電化の線の非電化の駅間。そこを走る電車は気動車に */
  const NONE_EL = new Set([4, 5, 13, 14, 19, 27, 32, 33, 46, 47, 48, 57, 58, 59, 62, 66, 67, 105, 113, 119, 125, 128, 130, 157, 168, 169, 173, 176, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 205, 207, 210, 211, 212, 213, 215, 216, 218, 219, 235, 236, 238]);
  const PART_EL = [['函館,五稜郭,大沼,森,八雲,国縫,長万部,黒松内,倶知安,小沢,余市,小樽,桑園,札幌', 'NNNNNNNNNNNE'], ['大沼,渡島砂原,森', 'NN'], ['長万部,伊達紋別,東室蘭,登別,白老,苫小牧,追分,志文,岩見沢', 'NNEEENNN'], ['郡山,会津若松,喜多方,新津', 'EEN'], ['松本,信濃大町,南小谷,糸魚川', 'EEN'],
    ['名古屋,四日市,河原田,亀山,柘植,木津,奈良,王寺,天王寺', 'NNNNNNEE'], ['亀山,津,松阪,尾鷲,熊野市,新宮,紀伊勝浦,串本,紀伊田辺,和歌山,和歌山市', 'NNNNNEEEEE'], ['尼崎,宝塚,篠山口,谷川,福知山', 'ENNN'], ['王寺,高田,橋本_和,和歌山', 'EEN'], ['福山,府中,塩町', 'EN']].map(([a, f]) => [a.split(','), f]);
  let STL = null; const noneEdge = (a, b) => { if (!STL) { STL = {}; for (const l of (window.JNR_1981_DATA || {}).lines || []) for (const sg of l.segs || []) for (const n of sg) (STL[n] = STL[n] || new Set()).add(l.id); } const A = STL[a], B = STL[b]; if (!A || !B) return false; const c = [...A].filter((x) => B.has(x)); return c.length > 0 && c.every((x) => NONE_EL.has(x)); }; // 駅と駅が非電化の線だけでつながる（線の名前が別の列車も）
  const partNon = (a, b) => { for (const [L, f] of PART_EL) { const i = L.indexOf(a), j = L.indexOf(b); if (i < 0 || j < 0 || i === j) continue; for (let k = Math.min(i, j); k < Math.max(i, j); k++) if (f[k] === 'N') return true; } return false; };
  /* 電車の走れない駅（普通の電車が来ない駅）に2つ以上止まるなら気動車 */
  const departuresAt = (stIdx) => {
    const app = window.jnrApp, lr = app && app.liveRail, rf = lr && lr.routeFinder;
    if (rf) fixCars(rf);
    const row = window.JNR_1981_ALL_STATIONS.all[stIdx];
    const out = [];
    if (!rf) return out;
    if (row[5] === -1 && rf.depIndex[row[4]]) {
      for (const e of rf.depIndex[row[4]]) {
        const st = e.tr.stops[e.stopIdx];
        out.push({ tr: e.tr, arr: ((st.arr % 1440) + 1440) % 1440, dep: ((st.dep % 1440) + 1440) % 1440, minor: false, next: e.tr.stops[e.stopIdx + 1] });
      }
    } else {
      const m = lr.minorMetaByIdx && lr.minorMetaByIdx[stIdx];
      if (m) {
        for (const { tr, edgeIdx } of rf.edgeLocalIndex[canon(m.u, m.v)] || []) {
          const a = tr.stops[edgeIdx], b = tr.stops[edgeIdx + 1];
          const fr = a.st === m.u ? m.permille / 1000 : 1 - m.permille / 1000;
          const t = ((a.dep + (b.arr - a.dep) * fr) % 1440 + 1440) % 1440;
          out.push({ tr, arr: t, dep: (t + 0.5) % 1440, minor: true, next: b });
        }
      }
    }
    const f = out.filter((d) => d.tr.type !== 'ferry' && d.tr.type !== 'shinkansen'); f.excluded = out.length - f.length; return f; // 新幹線と連絡船は駅ウォークでは走らせない
  };
  const stationLabel = (hub) => { if (typeof hub === 'string' && hub.startsWith('#m')) { const r = window.JNR_1981_ALL_STATIONS.all[+hub.slice(2)]; return r ? r[0] : ''; } const s = window.JNR_1981_DATA.stations[hub]; return s ? s.label : String(hub || '').replace(/_.*/, ''); };

  // ---------- 駅の型 ----------
  const classify = (stIdx, deps) => {
    const s = window.JNR_1981_ALL_STATIONS.all[stIdx];
    const name = s[0], isHub = s[5] === -1;
    const dirs = window.jnrApp && window.jnrApp.tour ? window.jnrApp.tour.getStationDirections(stIdx) : [];
    const nLines = new Set(dirs.map((d) => d.line.id)).size;
    if (BIG_STATIONS.has(name) || nLines >= 3 || deps.length > 160) return 'large';
    if (isHub || nLines >= 2 || deps.length > 50) return 'medium';
    return 'small';
  };
  const TYPE_LABEL = {
    large: '大きな駅（駅ビル・自動券売機・跨線橋で3面5線）',
    medium: '中くらいの駅（木造駅舎・出札窓口・跨線橋で2面3線）',
    small: '小さな駅（無人駅・棒線ホーム1面1線）',
  };

  // ---------- 構内レイアウト ----------
  // x＝線路方向、z＝駅舎(−)→ホーム(+)、y＝高さ。ホーム面・駅舎床＝0、レール面＝−0.9
  const buildLayout = (type) => {
    const L = { regions: [], platforms: [], tracks: [], bridge: null, building: null, gate: null, ticket: null, type };
    const R = (x0, x1, z0, z1, h, tag) => { const r = { x0, x1, z0, z1, h, tag }; L.regions.push(r); return r; };
    const nIslands = type === 'large' ? 2 : type === 'medium' ? 1 : 0;
    const len = type === 'large' ? 130 : type === 'medium' ? 90 : 46;
    L.len = len;
    L.platforms.push({ z0: 0, z1: 4.5, len, tracks: [1], island: false, edgeZ: { 1: 4.5 } });
    R(-len / 2, len / 2, 0, 4.5, 0, 'platform');
    let z = 4.5, trackNo = 1;
    L.tracks.push({ no: trackNo, zc: z + 1.6 }); z += 3.2;
    for (let i = 0; i < nIslands; i++) {
      trackNo++; L.tracks.push({ no: trackNo, zc: z + 1.6 }); z += 3.2;
      const p = { z0: z, z1: z + 7, len, tracks: [trackNo, trackNo + 1], island: true, edgeZ: { [trackNo]: z, [trackNo + 1]: z + 7 } };
      L.platforms.push(p); R(-len / 2, len / 2, z, z + 7, 0, 'platform'); z += 7;
      trackNo++; L.tracks.push({ no: trackNo, zc: z + 1.6 }); z += 3.2;
    }
    L.zMax = z;
    if (type === 'small') {
      R(-20, 20, -22, -6, 0, 'plaza');
      R(-14, -10, -6, 0.2, 0, 'path');
      L.shelter = { x: 4, z: 1.2 };
      L.entry = { x: 0, z: -18 };
      return L;
    }
    const bw = type === 'large' ? 30 : 20, bd = type === 'large' ? 16 : 12;
    R(-bw / 2 - 8, bw / 2 + 8, -bd - 22, -bd - 1, 0, 'plaza');
    const doorW = type === 'large' ? 8 : 3;
    R(-doorW / 2, doorW / 2, -bd - 1.2, -bd + 0.3, 0, 'door');
    R(-bw / 2 + (type === 'large' ? 1.6 : 0.5), bw / 2 - 0.5, -bd, -1.6, 0, 'hall');
    L.building = { w: bw, d: bd, doorW, wood: type === 'medium' };
    const lanes = type === 'large' ? [-4, 0, 4] : [0];
    L.gate = { lanes, z: -0.9 };
    lanes.forEach((x) => R(x - 0.45, x + 0.45, -1.8, 0.2, 0, 'gate'));
    L.ticket = { x: -bw / 2 + 2.2, z: -bd / 2 - 1, machines: type === 'large' };
    L.kiosk = type === 'large' ? { x: bw / 2 - 3, z: -bd / 2 } : null;
    L.entry = { x: 0, z: -bd - 16 };
    const lastP = L.platforms[L.platforms.length - 1];
    L.bridge = { z0: 1.0, z1: (lastP.z0 + lastP.z1) / 2 + 1.3 };
    L.regions.push({ x0: SX1, x1: BX1, z0: L.bridge.z0, z1: L.bridge.z1, h: DECK_H, tag: 'deck' });
    L.platforms.forEach((p) => {
      const zc = p.island ? (p.z0 + p.z1) / 2 : 2.25;
      p.stair = { z0: zc - 1.25, z1: zc + 1.25 };
      L.regions.push({ x0: SX0, x1: SX1 + 0.05, z0: zc - 1.25, z1: zc + 1.25, h: (x) => Math.max(0, Math.min(DECK_H, ((x - SX0) / (SX1 - SX0)) * DECK_H)), tag: 'stair' });
    });
    return L;
  };

  // ---------- 史実プロファイル（1981年10月ごろの主要駅） ----------
  // rows：駅舎側から順に。i＝島式ホーム[a,b]、s＝駅舎側の単式ホーム[a]、e＝線路の向こうの単式ホーム[a]、t＝ホームのない線路。
  // rule(tr)：番線（数値または候補配列）。null を返す列車はこのウォークで扱わない（地下ホームなど）。
  // 確度：番線の並びとホーム数は資料に基づく。路線の割当は資料にある範囲＋「推定」。
  const RX = (re) => (tr) => re.test(tr.name || '');
  const FASTT = (tr) => tr.type === 'ltd' || tr.type === 'exp' || tr.type === 'bluetrain';
  const PROFILES = (window.__SW_DATA || {}).PROFILES || {};;
  const hashStr = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const profileTrack = (P, tr) => {
    const r = P.rule(tr);
    if (r == null) return null;
    return Array.isArray(r) ? r[hashStr(tr.id) % r.length] : r;
  };

  // 史実プロファイルから構内をつくる（座標系は buildLayout と同じ）
  const buildLayoutProfile = (P) => {
    const L = { regions: [], platforms: [], tracks: [], bridge: null, building: null, gate: null, ticket: null, type: 'large', profile: P, conn: P.conn };
    const R = (x0, x1, z0, z1, h, tag) => { const r = { x0, x1, z0, z1, h, tag }; L.regions.push(r); return r; };
    const len = 150; L.len = len;
    let z = 0;
    const plat = (z0, z1, tracks, edgeZ, island, extra) => { const p = Object.assign({ z0, z1, len, tracks, island, edgeZ }, extra || {}); L.platforms.push(p); R(-len / 2, len / 2, z0, z1, 0, 'platform'); return p; };
    const track = (no) => { L.tracks.push({ no, zc: z + 1.6 }); z += 3.2; };
    if (!P.rows[0].s) { plat(0, 4.5, [], {}, false, { concourse: true }); z = 4.5; }
    for (const r of P.rows) {
      if (r.s) { plat(z, z + 4.5, r.s, { [r.s[0]]: z + 4.5 }, false); z += 4.5; track(r.s[0]); }
      else if (r.i) { track(r.i[0]); plat(z, z + 7, r.i, { [r.i[0]]: z, [r.i[1]]: z + 7 }, true); z += 7; track(r.i[1]); }
      else if (r.t != null) track(r.t);
      else if (r.e) { track(r.e[0]); plat(z, z + 4.5, r.e, { [r.e[0]]: z }, false, { far: true }); z += 4.5; }
    }
    L.zMax = z;
    const bw = 34, bd = 16;
    R(-bw / 2 - 8, bw / 2 + 8, -bd - 22, -bd - 1, 0, 'plaza');
    R(-4, 4, -bd - 1.2, -bd + 0.3, 0, 'door');
    R(-bw / 2 + 1.6, bw / 2 - 0.5, -bd, -1.6, 0, 'hall');
    L.building = { w: bw, d: bd, doorW: 8, wood: false, style: P.building.style, title: P.building.title, sub: P.building.sub };
    const lanes = [-4, 0, 4];
    L.gate = { lanes, z: -0.9 };
    lanes.forEach((x) => R(x - 0.45, x + 0.45, -1.8, 0.2, 0, 'gate'));
    L.ticket = { x: -bw / 2 + 2.2, z: -bd / 2 - 1, machines: true };
    L.kiosk = { x: bw / 2 - 3, z: -bd / 2 };
    L.entry = { x: 0, z: -bd - 16 };
    const lastP = L.platforms[L.platforms.length - 1];
    const under = P.conn === 'under', DH = under ? -UNDER_H : DECK_H;
    L.deckH = DH;
    L.bridge = { z0: 1.0, z1: (lastP.z0 + lastP.z1) / 2 + 1.3, under };
    R(SX1, BX1, L.bridge.z0, L.bridge.z1, DH, 'deck');
    L.platforms.forEach((p) => {
      const zc = (p.z0 + p.z1) / 2;
      p.stair = { z0: zc - 1.25, z1: zc + 1.25 };
      L.regions.push({ x0: SX0, x1: SX1 + 0.05, z0: zc - 1.25, z1: zc + 1.25, h: (x) => DH * Math.max(0, Math.min(1, (x - SX0) / (SX1 - SX0))), tag: 'stair' });
    });
    return L;
  };
  const floorAt = (L, x, z, curH, state) => {
    let best = null;
    for (const r of L.regions) {
      if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
      if (r.tag === 'gate' && !state.hasTicket) continue;
      if (r.tag === 'stair' && (z < r.z0 + 0.14 || z > r.z1 - 0.14)) continue;
      if (L.bridge && r.tag === 'platform' && x > SX0 + 0.15 && x < SX1 + 0.22 && L.platforms.some((p) => p.stair && z > p.stair.z0 - 0.14 && z < p.stair.z1 + 0.14)) continue;
      const h = typeof r.h === 'function' ? r.h(x, z) : r.h;
      if (Math.abs(h - curH) > STEP) continue;
      if (L.conn === 'under' && r.tag === 'stair' && h < curH + 0.01) return h; // 地下通路へは階段を優先して下りる
      if (best === null || h > best) best = h; // 段差の範囲内なら高い方へ（階段をのぼれる）
    }
    return best;
  };
  const platformOfTrack = (L, no) => L.platforms.find((p) => p.tracks.includes(no));
  // v15.78f180 駅舎のある向き（空中写真と1976年の土地の記録から：jnr1981_front.js）にあわせて、場面の +x を上りの向きにする駅がある。gdir/gtr＝場面の中での進む向き
  let FLIP = false, FDIR = new Map(); const gdir = (tr) => FDIR.get(tr) || (FLIP ? (tr.dir === 'up' ? 'down' : 'up') : tr.dir), gtr = (tr) => (gdir(tr) !== tr.dir ? Object.assign(Object.create(tr), { dir: gdir(tr) }) : tr); // v15.78f234 向きだけ変わる列車（直江津の白山など）の先頭に尾灯がついていた
  const trackFor = (L, tr) => {
    if (L.profile) return profileTrack(L.profile, tr);
    const fast = tr.type === 'ltd' || tr.type === 'exp' || tr.type === 'bluetrain' || tr.type === 'rapid';
    if (L.type === 'small') return 1;
    const fwd = gdir(tr) !== 'up'; // +x へ進む列車。左がわ通行なので、駅舎に近い線路（v15.78f180 右がわ通行になっていた）
    if (L.type === 'medium') return fwd ? 1 : (fast || hashName(tr.id || tr.name || '') % 4 ? 3 : 2);
    if (fwd) return fast ? 2 : 1;
    return fast ? 4 : (tr.type === 'local' ? 5 : 3);
  };

  // ---------- 3D 部品 ----------
  // v15.74 質感：メイド喫茶・純喫茶の店づくり（絵を手で描く素材・光と影・映り込み・まとめ描き）にならう。
  //  ・素材は色ごとに「描いた絵（木目・コンクリ・砂利・れんが…）＋つや」を決め、箱の面には1m=1の座標を貼る（絵の大きさが箱の大きさに引っぱられない）
  //  ・ACES の色調・やわらかい影・空から作った映り込み（PMREM）・時刻で動く太陽
  //  ・止まっている物は同じ材質ごとに1つにまとめて描く回数をへらす（staticMerge）
  //  ・重い端末むけ「かるく」（画面の細かさ1倍・影と映り込みなし）。window.__SWQ=0 で前の見た目（光らない単色）
  const Q = () => window.__SWQ !== 0;
  let srnd = 11; const rnd = () => { srnd = (srnd * 16807) % 2147483647; return (srnd & 0xffffff) / 0xffffff; };
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const shade = (hex, k) => { const c = new T.Color(hex); c.multiplyScalar(k); return `#${c.getHexString()}`; };
  const specks = (g, w, h, n, cols, a0, a1, s0, s1) => { for (let i = 0; i < n; i++) { g.globalAlpha = a0 + rnd() * (a1 - a0); g.fillStyle = cols[(rnd() * cols.length) | 0]; const s = s0 + rnd() * (s1 - s0); g.fillRect(rnd() * w, rnd() * h, s, s * (0.6 + rnd() * 0.8)); } g.globalAlpha = 1; };
  const blotch = (g, w, h, n, cols, a0, a1, r0, r1) => { for (let i = 0; i < n; i++) { g.globalAlpha = a0 + rnd() * (a1 - a0); g.fillStyle = cols[(rnd() * cols.length) | 0]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, r0 + rnd() * (r1 - r0), r0 + rnd() * (r1 - r0) * 0.7, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
  // 絵：どれも「元の色」を土台に描く（色合いは前の版と変えない）
  const PAINT = window.__SW_PAINT({ rnd, seed: (v) => { srnd = v; }, shade, specks, blotch }); // v15.78f38 絵は station_walk3d_paint.js へ
  // 色 → 素材（[絵, 1枚の大きさm, つや(roughness), 金属]）。ここにない色はふつうの塗り
  const SURF = {
    '#b8b2a7': ['slab', 3, 0.92], '#6b6255': ['ballast', 1.6, 1], '#5b4636': ['wood', 2, 0.9], '#57534e': [null, 0, 0.55, 0.6],
    '#6f7f50': ['grass', 5, 1], '#9ca3af': ['asphalt', 4, 0.95], '#a8a29e': ['steps', 1.2, 0.9], '#8b5a2b': ['siding', 1.8, 0.85],
    '#9a3b2a': ['brick', 1.6, 0.88], '#d6cfc0': ['stucco', 3, 0.85], '#cfc8bb': ['stucco', 3, 0.85], '#e7e5e4': ['stucco', 3, 0.85],
    '#4b5563': ['corrugated', 2.5, 0.55, 0.4], '#374151': ['kawara', 2, 0.6, 0.1], '#d6d3d1': ['concrete', 2.5, 0.9], '#cbd5e1': ['tile', 1.6, 0.3],
    '#7c5a3a': ['wood', 1.5, 0.55], '#78716c': ['painted', 2, 0.5, 0.35], '#f1ece2': ['stucco', 2, 0.85], '#3f4a4f': ['corrugated', 2, 0.5, 0.45],
    '#a16207': ['siding', 2.4, 0.85], '#f5f5f4': [null, 0, 0.75], '#4d6b4a': [null, 0, 1],
    siding: ['siding', 1.8, 0.85], stucco: ['stucco', 3, 0.85], kawara: ['kawara', 2, 0.6, 0.1], corrugated: ['corrugated', 2.5, 0.55, 0.4],
    postwood: ['wood', 1.5, 0.85], asphalt2: ['asphalt', 3, 0.95], platsoil: ['concrete', 2.5, 1], tile: ['terrazzo', 2, 0.35], hill: [null, 0, 1], cloth: ['cloth', 0.5, 0.95, 0], oilbed: ['oilbed', 1.6, 1], stbal: ['ballast', 1.6, 1],
  };
  const texCache = {};
  // v15.74z16 写真のような絵（js/jnr1981_tex_*.js、scripts/tex/make_tex.py で作る）があれば、手描きの絵の代わりに使う。PHOTO_M は絵1枚が何m四方か
  const PHOTO_M = { grass: 4, canopy: 30, kawara: 3, corrugated: 2.5, stucco: 2.5, siding: 2.5, concrete: 2.5, slab: 2.5, ballast: 2, asphalt: 3, wood: 1.2, brick: 1.6, tile: 2.4, terrazzo: 2, soil: 3 }, PHOTO = {};
  const photoImg = (kind) => { const src = window.JNR_TEX && window.JNR_TEX[kind]; if (!src) return null; const im = PHOTO[kind] || (PHOTO[kind] = Object.assign(new Image(), { src })); return im.complete && im.naturalWidth ? im : null; };
  if (window.JNR_TEX) Object.keys(window.JNR_TEX).forEach(photoImg); // 先に読みこんでおく
  const surfTex = (kind, base) => { const k = `${kind}|${base}`; if (texCache[k]) return texCache[k]; srnd = 7 + k.length * 131; let im = photoImg(kind); const pend = !im && window.JNR_TEX && window.JNR_TEX[kind] && PHOTO[kind]; if (pend) im = null; const N = (im || pend) ? 512 : 256, c = cv(N, N), g0 = c.getContext('2d');
    if (im) { g0.drawImage(im, 0, 0, N, N); g0.globalCompositeOperation = 'multiply'; g0.fillStyle = base; g0.fillRect(0, 0, N, N); g0.globalCompositeOperation = 'source-over'; } else (PAINT[kind] || PAINT.grass)(g0, 256, 256, base);
    const t = new T.CanvasTexture(c); if (im) t.userData.photoM = PHOTO_M[kind] || 2.5; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; texCache[k] = t;
    if (pend) { t.userData.photoM = PHOTO_M[kind] || 2.5; pend.addEventListener('load', () => { g0.clearRect(0, 0, N, N); g0.drawImage(pend, 0, 0, N, N); g0.globalCompositeOperation = 'multiply'; g0.fillStyle = base; g0.fillRect(0, 0, N, N); g0.globalCompositeOperation = 'source-over'; t.needsUpdate = true; }); } // 絵の読みこみ前に作られたら、読めたときに描きなおす
    return t; };
  const matCache = {}; let spillO = 1; // 夜の光のもれの強さ（夕暮れは弱く）
  // mat(色, 素材名) … 素材名を省くと SURF の色の表から決まる
  const mat = (color, kind) => {
    const key = `${color}|${kind || ''}|${Q() ? 1 : 0}`; if (matCache[key]) return matCache[key];
    if (!Q()) return (matCache[key] = new T.MeshLambertMaterial({ color }));
    const s = SURF[kind || color] || (PAINT[kind] ? [kind, 2, 0.55, 0.3] : [null, 0, 0.8, 0]);
    const o = { color: s[0] ? '#ffffff' : color, roughness: s[2], metalness: s[3] || 0 };
    if (s[0]) { const t = surfTex(s[0], color).clone(); const rp = t.userData.photoM || s[1]; t.repeat.set(1 / rp, 1 / rp); t.needsUpdate = true; o.map = t; }
    const m = new T.MeshStandardMaterial(o); m.userData.base = color; if (color === '#4d6b4a' || kind === 'hill') m.flatShading = true;
    return (matCache[key] = m);
  };
  // 箱の面に 1m=1 の uv を貼る（どの大きさの箱でも絵の目の細かさが同じ）
  const meterUV = (geo) => { const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i));
      if (ax > 0.5) U.setXY(i, z * Math.sign(N.getX(i)), y); else if (ay > 0.5) U.setXY(i, x, z); else U.setXY(i, x * Math.sign(N.getZ(i)), y); }
    U.needsUpdate = true; return geo; };
  const geoCache = {};
  // v15.78f151 箱は、ひな形（1m の箱）の点に寸法をかけて作る（車窓の区画ごとに千個以上作るので、毎回 BoxGeometry を組むと重い）。寸法ごとの覚えは 8000 個で捨てる（家の大きさはどれも違い、乗るほどたまり続けていた）
  let BOX0 = null, boxN = 0; const boxKeys = new Map();
  const boxGeo = (w, h, d) => { const k = w * 1.6180339887 + h * 1009.1234567 + d * 1000003.7654321, c0 = boxKeys.get(k); if (c0) { const q = c0.parameters; if (q.width === w && q.height === h && q.depth === d) return c0; }
    if (!BOX0) { const b = meterUV(new T.BoxGeometry(1, 1, 1)); BOX0 = { P: b.attributes.position.array, N: b.attributes.normal.array, U: b.attributes.uv.array, I: b.index.array, G: b.groups }; }
    const { P, N, U, I } = BOX0, n = P.length / 3, p = new Float32Array(n * 3), u = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const j = i * 3; p[j] = P[j] * w; p[j + 1] = P[j + 1] * h; p[j + 2] = P[j + 2] * d; const ax = Math.abs(N[j]) > 0.5, ay = Math.abs(N[j + 1]) > 0.5; u[i * 2] = U[i * 2] * (ax ? d : w); u[i * 2 + 1] = U[i * 2 + 1] * (ay ? d : h); }
    const ge = new T.BufferGeometry(); ge.type = 'BoxGeometry'; ge.parameters = { width: w, height: h, depth: d, widthSegments: 1, heightSegments: 1, depthSegments: 1 }; ge.setAttribute('position', new T.BufferAttribute(p, 3)); ge.setAttribute('normal', new T.BufferAttribute(N, 3)); ge.setAttribute('uv', new T.BufferAttribute(u, 2)); ge.setIndex(new T.BufferAttribute(I, 1)); ge.groups = BOX0.G; /* 向きと番号の並びはどの箱も同じなので、配列は共通 */ ge.userData.cached = true;
    if (++boxN > 8000) { boxKeys.clear(); boxN = 0; } boxKeys.set(k, ge); return ge; };
  const rawBoxGeo = (w, h, d) => { const k = `raw|${w}|${h}|${d}`; if (!geoCache[k]) (geoCache[k] = new T.BoxGeometry(w, h, d)).userData.cached = true; return geoCache[k]; };
  // 店の動かない物を、同じ材質ごとに1つの形にまとめる（メイド喫茶 _engine.js staticMerge の考え方。ここでは材質の物そのものを鍵にする）
  let SNOW_K = 0;
  // list を渡すと（車窓の区画）、root の下のどこにある物でも、つなぎ直さずにそのまままとめる。まとめた物は done に入れ、できた形を配列で返す（v15.78f151）
  // v15.78f450 線路ぞいの距離をそのまま絵の位置にした物は、始発から遠いほど数が大きくなり、計算の細かさが足りずに、岩に布目のような点の網目が出た（松本）。くり返す絵なので、整数回ぶんを引いて小さい数にする。位置からむらを作る材質（自前のシェーダー）は、区画のさかいで色が変わるのでさわらない（uvOK の印がある物だけ）
  const uvNear = (root) => root.traverse((o) => { const ge = o.isMesh && o.geometry, u = ge && ge.attributes.uv, m = o.material; if (!u || !m || Array.isArray(m) || !m.map || ge.userData.uvN || (m.onBeforeCompile !== T.MeshStandardMaterial.prototype.onBeforeCompile && !(m.userData && m.userData.uvOK))) return; const t = m.map, A = u.array; if (!A || u.isInterleavedBufferAttribute || u.itemSize !== 2) return; ge.userData.uvN = 1;
    const mp = [m.normalMap, m.roughnessMap, m.bumpMap, m.alphaMap, m.emissiveMap].filter((q) => q); for (const k of [0, 1]) { const ax = k ? 'y' : 'x', rp = t.repeat[ax]; if ((k ? t.wrapT : t.wrapS) !== 1000 || !rp) continue; let a = 1e12; for (let i = k; i < A.length; i += 2) if (A[i] < a) a = A[i]; const n = Math.floor(a * rp), d = n / rp; if (Math.abs(n) < 40 || mp.some((q) => (k ? q.wrapT : q.wrapS) !== 1000 || Math.abs(d * q.repeat[ax] - Math.round(d * q.repeat[ax])) > 1e-6)) continue; for (let i = k; i < A.length; i += 2) A[i] -= d; u.needsUpdate = true; } });
  const staticMerge = (root, list, done) => {
    if (window.__SM === 0) return list ? [] : 0;
    if (!list) root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(), M = new T.Matrix4();
    const B = new Map();
    const outM = []; (list || root.children.slice()).forEach((o) => {
      if (!o.isMesh || !o.geometry || Array.isArray(o.material) || o.userData.keep) return;
      const m = o.material; if (m.transparent || !m.colorWrite) return;
      const A = o.geometry.attributes; if (!A.position || !A.normal || !A.uv) return; if (m.vertexColors && !o.userData.col && !A.color) return;
      const key = `${m.uuid}|${o.castShadow}|${o.receiveShadow}`; if (!B.has(key)) B.set(key, []); B.get(key).push(o);
    });
    let n = 0; const nm = new T.Matrix3(), v = new T.Vector3();
    for (const L of B.values()) {
      if (L.length < 2 && !(L[0].material.vertexColors && !L[0].geometry.attributes.color)) continue; // 頂点の色の物は1つでもまとめる（色がつかず黒くなるのを防ぐ）
      let nv = 0, ni = 0; for (const o of L) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const vc = !!L[0].material.vertexColors, Cc = vc ? new Float32Array(nv * 3) : null, cc = new T.Color();
      const We = L[0].material.userData.wear ? new Float32Array(nv * 3) : null; const Pp = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), Uu = new Float32Array(nv * 2), I = new Uint32Array(ni); let vo = 0, io = 0;
      for (const o of L) {
        const g = o.geometry, A = g.attributes, c = A.position.count; M.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(M); const flip = M.determinant() < 0;
        { const pA = A.position.array, nA = A.normal.array, uA = A.uv.array, e = M.elements, f = nm.elements, raw = !A.position.isInterleavedBufferAttribute && !A.normal.isInterleavedBufferAttribute && !A.uv.isInterleavedBufferAttribute && !A.normal.normalized && !A.uv.normalized && !A.position.normalized;
          if (raw) for (let i = 0, j = 0, q = vo * 3, w = vo * 2; i < c; i++, j += 3, q += 3, w += 2) { // v15.78f151 配列をじかに読む（1点ごとに物を通すより速い。計算は同じ）
            const x = pA[j], y = pA[j + 1], z = pA[j + 2]; Pp[q] = e[0] * x + e[4] * y + e[8] * z + e[12]; Pp[q + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; Pp[q + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
            const a = nA[j], b = nA[j + 1], d = nA[j + 2], nx = f[0] * a + f[3] * b + f[6] * d, ny = f[1] * a + f[4] * b + f[7] * d, nz = f[2] * a + f[5] * b + f[8] * d, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; Nn[q] = nx / l; Nn[q + 1] = ny / l; Nn[q + 2] = nz / l; Uu[w] = uA[i * 2]; Uu[w + 1] = uA[i * 2 + 1]; }
          else for (let i = 0; i < c; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(M); Pp[(vo + i) * 3] = v.x; Pp[(vo + i) * 3 + 1] = v.y; Pp[(vo + i) * 3 + 2] = v.z;
            v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); Nn[(vo + i) * 3] = v.x; Nn[(vo + i) * 3 + 1] = v.y; Nn[(vo + i) * 3 + 2] = v.z; Uu[(vo + i) * 2] = A.uv.getX(i); Uu[(vo + i) * 2 + 1] = A.uv.getY(i); } }
        if (vc && !o.userData.col) { for (let i = 0; i < c; i++) { Cc[(vo + i) * 3] = A.color.getX(i); Cc[(vo + i) * 3 + 1] = A.color.getY(i); Cc[(vo + i) * 3 + 2] = A.color.getZ(i); } }
        else if (vc) { cc.set(o.userData.col); /* set() が sRGB→線形にするので重ねて変換しない */ for (let i = 0; i < c; i++) { Cc[(vo + i) * 3] = cc.r; Cc[(vo + i) * 3 + 1] = cc.g; Cc[(vo + i) * 3 + 2] = cc.b; } if (A.tint) { const t = A.tint.array; for (let i = 0; i < c * 3; i++) Cc[vo * 3 + i] *= t[i]; } /* v15.78f290 形が持つ濃淡（草の根元を暗く） */ }
        if (L[0].material.userData.win) { // v15.78f147 窓ガラス：1枚ごとに番号と、横の位置(m)・縦の割合を絵の座標に入れる（描く側でカーテンや空の映りこみを変える）。枠は -9
          const pr = g.parameters, cl = vc && o.userData.col ? cc : null, pane = pr && pr.width && cl && cl.b > cl.r * 1.08 && (cl.r + cl.g + cl.b) / 3 < 0.2, e = o.matrixWorld.elements, id = pane ? Math.floor((Math.abs(Math.sin(e[12] * 12.9898 + e[13] * 37.719 + e[14] * 78.233) * 43758.5453) % 1) * 240) : 0;
          for (let i = 0; i < c; i++) { const j = (vo + i) * 2; if (!pane) { Uu[j] = 0; Uu[j + 1] = -9; continue; } const wd = pr.width >= pr.depth; Uu[j] = id * 64 + Math.min(63, (wd ? A.position.getX(i) + pr.width / 2 : A.position.getZ(i) + pr.depth / 2) + 0.02); Uu[j + 1] = A.position.getY(i) / pr.height + 0.5; } }
        if (We) { if (!g.boundingBox) g.computeBoundingBox(); const y0 = g.boundingBox.min.y, H = g.boundingBox.max.y - y0, end = g.parameters ? 0 : 10, e = o.matrixWorld.elements, X = o.userData.lx ?? e[12], Z = o.userData.lz ?? e[14], id = Math.abs(Math.sin(X * 12.9898 + Z * 78.233) * 43758.5453) % 1, gab = o.userData.gab; // v15.78f150 建物の年季。妻の三角は、下の壁の続き（すそのどろはねを出さない）
          for (let i = 0; i < c; i++) { const j = (vo + i) * 3, n = gab === 'all' ? 1 : gab === 'x' ? Math.abs(A.normal.getX(i)) : gab === 'z' ? Math.abs(A.normal.getZ(i)) : 0; We[j] = A.position.getY(i) - y0 + end; We[j + 1] = H + end + (n > 0.5 ? 5 : 0); We[j + 2] = id; } }
        if (vc && SNOW_K > 0) for (let i = 0; i < c; i++) { const j = vo + i, ny = Nn[j * 3 + 1]; if (ny > 0.55 && Pp[j * 3 + 1] > -0.7) { const k = SNOW_K * Math.min(1, (ny - 0.55) / (SNOW_K > 0.9 ? 0.12 : 0.3)); /* v15.78f276 雪の深い所は、家の屋根（こう配40度ほど）もすっかり白く */ Cc[j * 3] += (0.82 - Cc[j * 3]) * k; Cc[j * 3 + 1] += (0.85 - Cc[j * 3 + 1]) * k; Cc[j * 3 + 2] += (0.9 - Cc[j * 3 + 2]) * k; } } // v15.74k9 冬：上を向いた面（屋根・こずえ）に雪
        const ix = g.index ? g.index.array : null, k = ix ? ix.length : c;
        for (let j = 0; j < k; j += 3) { const a = ix ? ix[j] : j, b = ix ? ix[j + 1] : j + 1, d = ix ? ix[j + 2] : j + 2; I[io++] = vo + a; I[io++] = vo + (flip ? d : b); I[io++] = vo + (flip ? b : d); }
        vo += c;
      }
      const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.BufferAttribute(Pp, 3)); ng.setAttribute('normal', new T.BufferAttribute(Nn, 3)); ng.setAttribute('uv', new T.BufferAttribute(Uu, 2)); ng.setIndex(new T.BufferAttribute(I, 1)); if (We) ng.setAttribute('wy', new T.BufferAttribute(We, 3)); if (vc) ng.setAttribute('color', new T.BufferAttribute(Cc, 3));
      ng.computeBoundingSphere(); ng.computeBoundingBox();
      const mm = new T.Mesh(ng, L[0].material); mm.castShadow = L[0].castShadow; mm.receiveShadow = L[0].receiveShadow; mm.name = 'merged'; if (list) outM.push(mm); else root.add(mm);
      if (list) for (const o of L) done.add(o); else for (const o of L) root.remove(o); // 形は geoCache で使い回すので捨てない
      n += L.length;
    }
    return list ? outM : n;
  };
  // 重い端末むけ「かるく」
  let LIGHTV = null;
  const LIGHT = () => { if (LIGHTV == null) { try { LIGHTV = localStorage.getItem('jnr1981_sw_light') === '1'; } catch (_e) { LIGHTV = false; } } return LIGHTV; };
  // 「かるく」の時は、縦横とも256px以上の canvas の絵を半分の大きさでGPUへ送る（絵のメモリが約3分の1〜4分の1）。もとの canvas は t.source.data にそのまま残る
  const sentTex = new Set(), halfCv = document.createElement('canvas'); let halfOf = null, halfVer = -1; // sentTex＝GPUへ送った絵（切りかえた時に送り直す）。縮める canvas は1枚を使い回す
  Object.defineProperty(T.CanvasTexture.prototype, 'image', { configurable: true,
    get() { const c = this.source.data; if (!c || !c.getContext) return c; if (!this._sent) { this._sent = true; sentTex.add(new WeakRef(this)); }
      if (!LIGHT() || Math.min(c.width, c.height) < 256) return c;
      if (halfOf !== this.source || halfVer !== this.source.version) { halfOf = this.source; halfVer = this.source.version; halfCv.width = c.width >> 1; halfCv.height = c.height >> 1; halfCv.getContext('2d').drawImage(c, 0, 0, halfCv.width, halfCv.height); }
      return halfCv; },
    set(v) { this.source.data = v; } });
  const resendTex = () => { const a = [...sentTex].map((w) => w.deref()).filter(Boolean); sentTex.clear(); halfOf = null; a.forEach((t) => { t._sent = false; t.dispose(); }); a.forEach((t) => { t.needsUpdate = true; }); };
  // 描画の土台（WebGLRenderer と canvas）は駅を移っても使い回す：シェーダーの組み立てと、共通の素材の送り直しを省く。
  // 使い回すと、捨て忘れた物が GPU に残り続けるので、送った形を liveGeo に覚えておき、駅を閉じる時にまとめて捨てる（three.js は送る時に 'dispose' を聞き始め、捨てると聞くのをやめる）
  let BASE3D = null, keepTimer = 0; const KEEP_MS = 90000, liveGeo = new Set(); // BASE3D＝{ r, pm }。閉じたまま90秒たったら手放す
  { const P = T.BufferGeometry.prototype, add = P.addEventListener, rem = P.removeEventListener;
    P.addEventListener = function (t, f) { if (t === 'dispose') liveGeo.add(this); return add.call(this, t, f); };
    P.removeEventListener = function (t, f) { const v = rem.call(this, t, f); if (t === 'dispose' && !this.hasEventListener('dispose', f)) liveGeo.delete(this); return v; }; }
  // keepT に入っていない絵と、keepG に入っていない形を GPU から捨てる（canvas と配列は残るので、また使う時は送り直される）
  const sweepGPU = (keepG, keepT) => { [...liveGeo].forEach((g) => { if (!keepG.has(g)) g.dispose(); });
    [...sentTex].forEach((w) => { const t = w.deref(); if (t && keepT.has(t)) return; sentTex.delete(w); if (t) { t._sent = false; t.dispose(); } }); halfOf = null; halfCv.width = halfCv.height = 1; };
  const dropKeep = () => { clearTimeout(keepTimer); keepTimer = 0; const k = BASE3D; BASE3D = null; if (!k) return; sweepGPU(new Set(), new Set()); Object.values(matCache).forEach((m) => { if (m && m.isMaterial) m.dispose(); }); if (k.pm) k.pm.dispose(); k.r.dispose(); k.r.forceContextLoss(); };
  // 空：上の色・地平の色・光の色（時刻ごと）
  const SKY = {
    昼: { top: '#4f86c8', hor: '#d9e5ee', sun: '#fff4e0', exp: 1.0 },
    明け方: { top: '#46598a', hor: '#ecc0a2', sun: '#ffd3ad', exp: 1.18 },
    夕方: { top: '#465a94', hor: '#f0ab74', sun: '#ffbd84', exp: 1.14 },
    薄暮: { top: '#6d6c94', hor: '#e2a9a6', sun: '#ffc9b4', exp: 1.03 },
    日暮れ: { top: '#1b2450', hor: '#73638a', sun: '#8f9fd0', exp: 1.22 },
    夜: { top: '#03071a', hor: '#1c2846', sun: '#9fb4ff', exp: 1.35 },
  };
  // v15.74s 空：グラデーションに雲の層（昼は白、夕方は下が茜色、夜はうす暗い雲）。シードを決めて毎回同じ空
  const CLOUD = { 昼: ['#ffffff', '#c9d3de', 0.75], 明け方: ['#ffd9bf', '#8a6f86', 0.7], 夕方: ['#ffe0c0', '#c7826e', 0.75], 薄暮: ['#f2c2b8', '#93809c', 0.55], 日暮れ: ['#9a8298', '#3f3b5c', 0.6], 夜: ['#2c3552', '#0b1020', 0.45] };
  const wxMix = (hex, wx) => { const k = [0, 0, 0.4, 0.6][wx || 0]; if (!k) return hex; const c = new T.Color(hex), gy = new T.Color('#a7adb3'); const lu = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; gy.multiplyScalar(Math.max(Math.min(0.25, 0.035 + lu * 1.6), lu) / 0.68); /* v15.78f335 くもりの夜の空が、地面よりずっと明るい灰色だった */ c.lerp(gy, k); const l2 = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; c.lerp(new T.Color(l2 * 0.96, l2, l2 * 1.08), wx >= 3 ? 0.55 : 0.35); /* v15.78f340 雨の夕暮れの空が、桃色に見えた */ return `#${c.getHexString()}`; };
  // v15.78f117 雲の絵。こぶ（|ノイズ|）を重ねて厚みを作り、左上からの日ざしで明るさをつける。x,by＝底のまん中、w・h＝大きさ（空の絵の 1024x512 の座標）、cT/cS＝明るい所/影の色、cS.hz＝地平のかすみの色
  const cloudPuff = (g, rnd, W, x, by, w, h, cT, cS, hz, al, tall) => {
    const PW = Math.max(48, Math.min(760, Math.round(w * 5))), PH = Math.max(24, Math.min(520, Math.round(h * 2 * 1.6))), c = document.createElement('canvas'); c.width = PW; c.height = PH; const q = c.getContext('2d'), im = q.createImageData(PW, PH), D = im.data;
    const N = 64, L = new Float32Array(N * N); for (let i = 0; i < N * N; i++) L[i] = rnd();
    const nz = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), i0 = i & 63, i1 = (i + 1) & 63, j0 = (j & 63) * N, j1 = ((j + 1) & 63) * N; return (L[j0 + i0] * (1 - s) + L[j0 + i1] * s) * (1 - t) + (L[j1 + i0] * (1 - s) + L[j1 + i1] * s) * t; };
    const nb = tall ? 3 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 3), B = []; for (let i = 0; i < nb; i++) B.push([((i + 0.5) / nb - 0.5) * 0.74 + (rnd() - 0.5) * 0.12, 0.13 + rnd() * 0.1, 0.35 + rnd() * 0.4]); B[Math.floor(rnd() * nb)][2] = 0.78;
    const as = w / h, F = tall ? 5 : 3.2, E = new Float32Array(PW); for (let i = 0; i < PW; i++) { const u = i / PW - 0.5; let m = 0.17 * Math.sqrt(Math.max(0, 1 - 4 * u * u)); for (const [k, s, a] of B) { const t = (u - k) / s; if (Math.abs(t) < 1) m = Math.max(m, a * Math.sqrt(1 - t * t)); } E[i] = m * Math.min(1, (0.5 - Math.abs(u)) * 5); }
    const lump = (a, b) => { let s = 0, m = 0.5, f = 1; for (let o = 0; o < 5; o++) { s += m * Math.abs(2 * nz(a * f + o * 17.3, b * f + o * 9.1) - 1); m *= 0.52; f *= 2.03; } return s; };
    const H = new Float32Array(PW * PH); // 目に近いほど大きい「厚み」。正の所が雲
    for (let j = 0; j < PH; j++) { const v = 1 - (j + 0.5) / PH; for (let i = 0; i < PW; i++) { const u = i / PW, b = lump(u * as * F, v * F), e = E[i] - v; H[j * PW + i] = e * 1.5 + (b - 0.3) * (0.5 + 0.35 * Math.min(1, v * 3)) * Math.max(0, Math.min(1, 1 + e * 4)) + Math.min(0, v - 0.04 - b * 0.42) * 3; } }
    for (let j = 0; j < PH; j++) { const v = 1 - (j + 0.5) / PH; for (let i = 0; i < PW; i++) { const k = j * PW + i, d = H[k]; if (d <= 0) continue; const st = Math.max(1, Math.round(PH / 90)), a = H[Math.max(0, j - st * 2) * PW + Math.max(0, i - st * 2)], b = H[Math.min(PH - 1, j + st) * PW + Math.min(PW - 1, i + st)];
      const li = Math.max(0, Math.min(1, 0.62 + (b - a) * (tall ? 2.2 : 1.5) * (90 / Math.max(90, PH) + 0.4) + (v - 0.45) * 0.55 - Math.min(0.25, d * 0.12))), hh = hz * Math.max(0, 1 - v * 2.4), o = k * 4;
      for (let z = 0; z < 3; z++) { const m = cS[z] + (cT[z] - cS[z]) * li; D[o + z] = m + (cS.hz[z] - m) * hh; } const s = Math.min(1, d / 0.24); D[o + 3] = 255 * al * s * s * (3 - 2 * s) * (1 - hh * 0.35); } }
    q.putImageData(im, 0, 0); for (const dx of [0, -W, W]) if (x + dx + w / 2 > 0 && x + dx - w / 2 < W) g.drawImage(c, x + dx - w / 2, by - h, w, h);
  };
  // v15.78f340 くもりと雨の雲：前は雲の絵を平たくつぶしていて、横すじの板に見えた。でこぼこのある雲の天井を、下から見上げた形に計算する（ぐるり1周で1枚）。
  // x,z＝雲の底の場所（高さを1とした距離）。底は厚い所ほど低くたれて、手前の面が見える。厚い所は暗く、うすい所は明るい
  const cloudDome = (g, rnd, W, rain, cT, cS, al) => {
    const PW = 1536, PH = 288, c = document.createElement('canvas'); c.width = PW; c.height = PH; const q = c.getContext('2d'), im = q.createImageData(PW, PH), D = im.data, L = new Float32Array(4096); for (let i = 0; i < 4096; i++) L[i] = rnd();
    const nz = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), i0 = i & 63, i1 = (i + 1) & 63, j0 = (j & 63) * 64, j1 = ((j + 1) & 63) * 64; return (L[j0 + i0] * (1 - s) + L[j0 + i1] * s) * (1 - t) + (L[j1 + i0] * (1 - s) + L[j1 + i1] * s) * t; };
    const F = rain ? 1.35 : 1.7, big = (x, z) => nz(x * F + 3.1, z * F + 7.7) * 0.62 + nz(x * F * 2.1 + 20.3, z * F * 2.1 + 11.9) * 0.38, det = (x, z, n) => { let s = 0, m = 0.5, f = F * 3.6; for (let o = 0; o < n; o++) { const v = nz(x * f + o * 13.7, z * f + o * 5.3); s += m * (o ? v * 0.75 + (1 - Math.abs(2 * v - 1)) * 0.3 : v); m *= 0.55; f *= 2.07; } return s; };
    const cl = (v) => Math.max(0, Math.min(1, v)), sg = (v) => 0.5 + 0.5 * Math.tanh((v - 0.5) * 2.3), am = rain ? 0.18 : 0.25;
    for (let i = 0; i < PW; i++) { const th = i / PW * Math.PI * 2, ct = Math.cos(th), st = Math.sin(th);
      for (let j = 0; j < PH; j++) { const e = (PH - j) / PH, tn = 0.72 * Math.pow(e + 0.03, 0.62) /* 本物の見え方（e に比例）より横すじになりにくくして、雲の丸みを見せる */; let rr = 0.75 / tn, h = 0; for (let o = 0; o < 4; o++) { h = big(rr * ct, rr * st); rr = rr * 0.35 + 0.65 * (1 - am * (h - 0.25)) / tn; }
        const x = rr * ct, z = rr * st, no = Math.min(5, 1 + Math.floor(e * 14)), d = det(x, z, no) * (1.1 / (1 - Math.pow(0.55, no))) * 0.5, h2 = big(x + ct * 0.17, z + st * 0.17), h1 = big(x - ct * 0.17, z - st * 0.17), th2 = h * 0.62 + d * 0.5 - 0.01; // th2＝厚み
        const li = sg((rain ? 0.4 : 0.42) - (th2 - 0.56) * (rain ? 2.4 : 2.6) + (h2 - h1) * (rain ? 0.3 : 0.5)), k = (j * PW + i) * 4, far = Math.pow(1 - cl(e * 2.1), 1.4) * 0.92, a = al * Math.min(1, e * 6);
        for (let y = 0; y < 3; y++) { const m = cS[y] + (cT[y] - cS[y]) * li; D[k + y] = m + (cS.hz[y] - m) * far; } D[k + 3] = 255 * a; } }
    q.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, W, 322); };
  const skyTex = (label, wx) => { wx = wx == null ? 1 : wx; const S0 = SKY[label] || SKY.昼, S = { top: wxMix(S0.top, wx), hor: wxMix(S0.hor, wx) }; if (SEASON === 'spring' && label === '昼' && wx <= 1) { S.top = `#${new T.Color(S.top).lerp(new T.Color('#c9d8e6'), 0.35).getHexString()}`; S.hor = `#${new T.Color(S.hor).lerp(new T.Color('#e6e4dc'), 0.4).getHexString()}`; } /* 春はかすんだ空 */ if (wx >= 2) S.top = `#${new T.Color(S.top).lerp(new T.Color(S.hor).multiplyScalar(wx >= 3 ? 0.8 : 0.86), wx >= 3 ? 0.86 : 0.62).getHexString()}`; /* v15.78f335 雨や雪の日は、真上も雲の色（真上だけ青く抜けていた） */ const W = Q() ? 1024 : 32, K = Q() ? 2 : 1, c = cv(W * K, 512 * K), g = c.getContext('2d'); g.scale(K, K);
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, S.top); gr.addColorStop(0.62, S.hor); gr.addColorStop(0.72, S.hor); gr.addColorStop(1, shade(S.hor, 0.7)); g.fillStyle = gr; g.fillRect(0, 0, W, 512);
    if (Q()) { const C0 = CLOUD[label] || CLOUD.昼, C = wx >= 2 ? [wxMix(C0[0], wx - 1), wxMix(C0[1], wx), Math.min(0.95, C0[2] + 0.12 * (wx - 1))] : C0; srnd = 4242 + wx * 977 + Math.floor(SNOW_LAT * 7 + SNOW_LON * 3); const RGB = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); }, cT = RGB(C[0]), cS = RGB(C[1]).map((v) => v * (label === '夜' ? 1 : 0.88)); cS.hz = RGB(S.hor); if (wx >= 3) for (let i = 0; i < 3; i++) { cT[i] *= 0.93; cS[i] *= 0.93; } else if (wx === 2) for (let i = 0; i < 3; i++) cT[i] *= 0.91; if (wx >= 2) S.top = `#${cT.map((v, i) => Math.round(cS[i] * 0.52 + v * 0.48).toString(16).padStart(2, '0')).join('')}`; // 真上は雲のまん中の色
      if (wx >= 2) cloudDome(g, rnd, W, wx >= 3, cT, cS, 1);
      else { g.filter = 'blur(8px)'; for (let i = 0; i < 9 + wx * 5; i++) { const y = 60 + rnd() * 170, x = rnd() * W, w = 60 + rnd() * 150; g.globalAlpha = 0.1 + rnd() * 0.16; g.fillStyle = C[0]; const hh = 2 + rnd() * 5; rnd(); rnd(); /* v15.78f420 絵のつなぎ目の左右で、筋雲の太さがちがい、縦に切れて見えた（乱数の数は前と同じ） */ for (const dx of [0, -W, W]) { g.beginPath(); g.ellipse(x + dx, y, w, hh, -0.05, 0, 7); g.fill(); } } g.filter = 'none'; g.globalAlpha = 1; // うすい筋雲
        const N = [], n = 4 + wx * 6; for (let i = 0; i < n; i++) N.push([110 + Math.pow(rnd(), 0.8) * 180, ((i + rnd() * 0.9) / n) * W]); N.sort((a, b) => b[0] - a[0]); // 遠くの低い雲から
        for (const [y, x] of N) { const q = (345 - y) / 235, w = (80 + rnd() * 130) * q; cloudPuff(g, rnd, W, x, y, w, w * (0.2 + rnd() * 0.14), cT, cS, 0.35 * (1 - q), C[2] * 1.2 > 1 ? 1 : C[2] * 1.2); } }
      if (SEASON === 'summer' && wx < 2 && (label === '昼' || label === '夕方')) { const n = 1 + Math.floor(rnd() * 2), x0 = rnd() * W; // 夏は地平線から入道雲（v15.78f59）
        for (let k = 0; k < n; k++) cloudPuff(g, rnd, W, (x0 + k * W * (0.42 + rnd() * 0.16)) % W, 322, 190 + rnd() * 170, k ? 60 + rnd() * 50 : 95 + rnd() * 75, cT, cS, 0.85, 1, 1); }
      g.filter = 'none'; g.globalAlpha = 1; }
    if (Q()) { const q = new T.Color(S.top), h = q.getHexString(), k = (i) => parseInt(h.slice(i, i + 2), 16), z = g.createLinearGradient(0, 0, 0, 170); for (const [p, v] of wx >= 2 ? [[0, 1], [0.06, 0.8], [0.2, 0.3], [0.42, 0.06], [1, 0]] : [[0, 1], [0.12, 1], [0.35, 0.72], [0.7, 0.22], [1, 0]]) z.addColorStop(p, `rgba(${k(0)},${k(2)},${k(4)},${v})`); g.fillStyle = z; g.fillRect(0, 0, W, 170); } // v15.78f164 空のつつの上のふちで、雲が弧の形にすぱっと切れて天井のように見えた。上へいくほど空の色にとかす
    const t = new T.CanvasTexture(c); t.userData.top = S.top; t.userData.rep = wx >= 2 && Q() ? 1 : 0; t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return t; };
  const starTex = () => { const c = cv(2048, 256), g = c.getContext('2d'); srnd = 99; for (let i = 0; i < 520; i++) { g.globalAlpha = 0.35 + rnd() * 0.65; g.fillStyle = rnd() < 0.2 ? '#ffe8c0' : '#ffffff'; const r = rnd() < 0.1 ? 1.6 : 1; g.beginPath(); g.arc(rnd() * 2048, rnd() * 230, r, 0, 7); g.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.set(2, 1); return t; };
  // 明かりのたまり（床にうつる蛍光灯・街灯の光）。四角を1つの形にまとめて1回で描く
  const poolTex = (() => { let t = null; return () => { if (t) return t; const c = cv(128, 128), g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(0.45, 'rgba(255,230,180,.45)'); r.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }; })();
  const aoTex = (() => { let t = null; return () => { if (t) return t; const c = cv(64, 64), g = c.getContext('2d'); g.filter = 'blur(7px)'; g.fillStyle = 'rgba(0,0,0,1)'; g.fillRect(17, 17, 30, 30); t = new T.CanvasTexture(c); return t; }; })();
  const quadsGeo = (qs) => { const P = new Float32Array(qs.length * 12), U = new Float32Array(qs.length * 8), I = new Uint32Array(qs.length * 6);
    qs.forEach((q, i) => { const { x, y, z, w, d } = q; P.set([x - w / 2, y, z - d / 2, x + w / 2, y, z - d / 2, x + w / 2, y, z + d / 2, x - w / 2, y, z + d / 2], i * 12); U.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); I.set([i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2], i * 6); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g; };
  const boxL = (parent, w, h, d, x, y, z, m) => { const n = Q() ? Math.max(1, Math.round(w / 16)) : 1; for (let i = 0; i < n; i++) box(parent, w / n, h, d, x - w / 2 + (i + 0.5) * w / n, y, z, m); }; // v15.78f169 細く長い物は16mごとに分ける（1本の長い三角形だと、手前の人の上に点線がすけて見えた）
  const box = (parent, w, h, d, x, y, z, m) => { const ms = new T.Mesh(boxGeo(w, h, d), m); ms.position.set(x, y + h / 2, z); parent.add(ms); return ms; };
  // 運賃表にならべる、近い順の駅名（42まで）。ストーブを出す季節か
  const nearNames = (i, name, n) => { const F = window.__SW_FARE ? window.__SW_FARE(i, n || 42) : []; if (F.length > 6) { const R = F.map((q) => q[0]); R.yen = F.map((q) => q[2]); return R; } /* v15.78f200 線路ぞいに近い順と、時刻表の運賃 */ const A = window.JNR_1981_ALL_STATIONS.all, r0 = A[i]; return [...new Set(A.filter((q) => q[0] !== name && Math.abs(q[1] - r0[1]) < 0.9 && Math.abs(q[2] - r0[2]) < 1.1).map((q) => [q[0], Math.hypot((q[1] - r0[1]) * 1.23, q[2] - r0[2])]).sort((a, b) => a[1] - b[1]).slice(0, 48).map((q) => q[0]))].slice(0, 42); };
  const coldNow = (lk) => SEASON === 'winter' || (lk.region === 'hokkaido' && SEASON !== 'summer');
  // 丸い時計の文字盤（−z を向く）。四角い絵のかどが、丸い縁からはみ出していた
  const clockDisc = (parent, tex, r, x, y, z) => { const ms = sign(parent, tex, r * 2, r * 2, x, y, z, Math.PI); ms.geometry = cyl(r, r, 0.012, 32); ms.rotation.set(0, 0, 0); ms.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, -1), new T.Vector3(-1, 0, 0))); return ms; };
  const sign = (parent, tex, w, h, x, y, z, rotY, both) => {
    const side = both ? T.FrontSide : T.DoubleSide;
    const mc = tex.userData.mc || (tex.userData.mc = {}); // 同じ絵の看板は材質を1つにして、まとめて描けるように
    const m = mc[side] || (mc[side] = !Q() || tex.userData.lit ? new T.MeshBasicMaterial({ map: tex, side, toneMapped: !tex.userData.lit || !Q() })
      : new T.MeshStandardMaterial({ map: tex, side, roughness: 0.6, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.18 }));
    const geo = new T.PlaneGeometry(w, h);
    const ms = new T.Mesh(geo, m);
    ms.position.set(x, y, z); ms.rotation.y = rotY || 0; parent.add(ms);
    if (both) { const b = new T.Mesh(geo, m); b.position.set(x, y, z); b.rotation.y = (rotY || 0) + Math.PI; parent.add(b); }
    return ms;
  };
  const CLOTHES = ['#374151', '#1f2937', '#4b5563', '#1e3a5f', '#6b4f3a', '#7c2d12', '#334155', '#78350f', '#14532d', '#1e293b', '#9f1239', '#a16207'];
  const headGeo = new T.CylinderGeometry(0.15, 0.15, 0.27, 10), hairGeo = new T.CylinderGeometry(0.16, 0.16, 0.08, 10);
  // v15.75 人：箱から人の形へ。1981年の駅にいそうな人（背広・学ラン・セーラー服・作業着・和装の年配・駅員）。手足は肩・腰を軸に振って歩く
  const G = (k, mk) => (geoCache[k] || ((geoCache[k] = mk()).userData.cached = true, geoCache[k]));
  const cyl = (rt, rb, h, s) => G(`c|${rt}|${rb}|${h}|${s || 8}`, () => new T.CylinderGeometry(rt, rb, h, s || 8));
  const sph = (r, ws, hs, ph) => G(`s|${r}|${ws}|${hs}|${ph || 0}`, () => (ph ? new T.SphereGeometry(r, ws, hs, 0, Math.PI * 2, 0, ph) : new T.SphereGeometry(r, ws, hs)));
  const SKIN = ['#ecc39a', '#e4b48a', '#f0c9a4', '#dba980'];
  const HAIR = ['#141414', '#1c1a18', '#2a2420', '#5a5550', '#8a8680'];
  const ROLES = [ // [役, 出る割合]
    ['salary', 34], ['ol', 16], ['gakuran', 10], ['sailor', 8], ['worker', 8], ['elder', 10], ['elderW', 8], ['casual', 6],
  ];
  const EKIBEN = new Set('森 長万部 遠軽 大館 一ノ関 米沢 横川 高崎 小淵沢 松本 長岡 新津 直江津 富山 敦賀 米原 松阪 亀山 沼津 静岡 浜松 米子 折尾 出水 人吉'.split(' ')); // v15.78f187 大きな駅のほかに駅弁の売り場を置く駅（駅弁で知られた駅。一般の知識）
  const pickRole = () => { let r = Math.random() * 100; for (const [k, w] of ROLES) { if ((r -= w) < 0) return k; } return 'salary'; };
  const LOOKP = {
    salary: () => ({ top: ['#3a4250', '#2b2f36', '#4a4a48', '#2f3a4a', '#5a5246'][(Math.random() * 5) | 0], leg: null, shirt: '#f2f0ea', tie: ['#7a1f24', '#1f3a6a', '#4a3a20'][(Math.random() * 3) | 0], shoe: '#1a1714', bag: Math.random() < 0.6 ? 'brief' : Math.random() < 0.5 ? 'paper' : null, paper: Math.random() < 0.25 }),
    ol: () => ({ top: ['#e8d8c0', '#c9d6e0', '#d8c0c8', '#f0ece0'][(Math.random() * 4) | 0], skirt: ['#3a3a52', '#6a5040', '#2a3a3a', '#7a6a5a'][(Math.random() * 4) | 0], shoe: '#3a2a20', bag: 'shoulder', longHair: true }),
    gakuran: () => ({ top: '#1f2228', leg: '#1f2228', shoe: '#111', cap: 'gakusei', bag: 'school', buttons: true }),
    sailor: () => ({ top: '#1c2438', skirt: '#1c2438', collar: '#1c2438', scarf: '#9a1c24', shoe: '#1a1410', bag: 'school', longHair: Math.random() < 0.6 }),
    worker: () => ({ top: ['#4a5a3a', '#3a4a5a', '#6a6050'][(Math.random() * 3) | 0], leg: null, shoe: '#2a2420', cap: Math.random() < 0.6 ? 'work' : null, bag: Math.random() < 0.4 ? 'paper' : null }),
    elder: () => ({ top: ['#8a7a60', '#6a6a60', '#7a6a58'][(Math.random() * 3) | 0], leg: '#4a4640', shoe: '#2a2420', cap: Math.random() < 0.5 ? 'hat' : null, gray: true, bend: 0.12 }),
    elderW: () => ({ top: ['#6a4a5a', '#5a5a6a', '#7a5a40'][(Math.random() * 3) | 0], skirt: '#3a3a40', shoe: '#2a2420', gray: true, bend: 0.14, bag: 'furoshiki' }),
    casual: () => ({ top: ['#b0602a', '#2a6a8a', '#d0c080', '#8a2a3a'][(Math.random() * 4) | 0], leg: '#2a3a5a', shoe: '#e8e4d8', bag: Math.random() < 0.5 ? 'shoulder' : null }),
    staff: () => ({ top: '#1b2a44', leg: '#1b2a44', shirt: '#f2f0ea', tie: '#1b2a44', shoe: '#111', cap: 'staff' }),
    seller: () => ({ top: '#e6e8e4', skirt: '#3a4a66', shoe: '#2a2420', cap: null, bag: null, longHair: Math.random() < 0.4 }),
    cook: () => ({ top: '#f5f3ee', leg: '#2b3440', shoe: '#1f2937', cap: null, bag: null }),
  };
  const cloth = (c) => mat(c, 'cloth');
  // v15.78f169 季節の服。冬は外套・えりまき・厚い靴下（学生と駅員も）、夏は半そで（背広を脱いだ白いシャツ・夏の制服・白い覆いの制帽）。これまでは雪の中でも一年じゅう同じ服だった
  const dress = (P, role) => {
    const any = (a) => a[(Math.random() * a.length) | 0], r = Math.random();
    if (role === 'cook' || role === 'seller') return P;
    if (SEASON === 'winter') {
      const legs = P.leg || P.top; P.leg = P.skirt ? null : legs; P.tights = role === 'sailor' ? null : any(['#4a3a34', '#8a6450', '#2a2624']);
      if (role === 'gakuran' || role === 'sailor') { P.coat = r < 0.55 ? any(['#1b2233', '#23252b', '#3a3226']) : null; P.muff = r < 0.75 ? any(['#8a2a2c', '#c9c2ae', '#2f4a6a', '#3f5a3c']) : null; }
      else if (role === 'staff') P.coat = '#172339';
      else if (role === 'worker') { P.coat = null; P.top = any(['#3c4a3a', '#2f3b4a', '#5a4f3c']); P.muff = any(['#d8d2c0', '#8f8a7c']); P.cap = r < 0.75 ? 'work' : 'knit'; P.shoe = '#17191a'; }
      else if (role === 'casual') { P.coat = r < 0.45 ? any(['#6a5236', '#4a5a4a', '#7a6a4c']) : null; P.top = P.coat || any(['#7a2f2a', '#2c4a66', '#7a5a28', '#39523f']); P.muff = r < 0.6 ? any(['#c9c2ae', '#a4442f', '#5a6a8a']) : null; if (r > 0.7) P.cap = 'knit'; }
      else { P.coat = role === 'ol' ? any(['#8a5a3a', '#7a2f35', '#3a4658', '#b59a72', '#5a4a5a']) : role === 'elderW' ? any(['#54404a', '#454754', '#5a4634']) : any(['#3d3a36', '#2c313a', '#5b4d3a', '#4a4b4d', '#25282d']); P.muff = r < 0.6 ? any(['#7a2a2a', '#c4bba4', '#4a5a72', '#8a7a58', '#5f6b58']) : null; if (role === 'elder' && !P.cap) P.cap = 'knit'; if (role === 'elderW' && r < 0.5) P.cap = 'knit'; }
      if (P.coat) { P.top = P.coat; P.shirt = P.muff ? null : P.shirt; P.buttons = role === 'staff' || role === 'gakuran'; P.collar = null; }
    } else if (SEASON === 'summer') {
      const legs = P.leg || P.top;
      if (role === 'salary') { if (r < 0.75) { P.leg = legs; P.top = any(['#eeeee8', '#e6ebf0', '#ece6d6']); P.shirt = null; P.bare = r < 0.5; } }
      else if (role === 'gakuran') { P.top = '#f1f1ec'; P.buttons = false; P.bare = true; }
      else if (role === 'sailor') { P.top = '#f1f2f2'; P.bare = true; }
      else if (role === 'staff') { P.top = '#d9dcdd'; P.shirt = null; P.tie = null; P.bare = true; P.capW = true; }
      else { P.leg = P.skirt ? null : legs; P.bare = true; if (role === 'ol') P.top = any(['#f0ece0', '#cfe0e6', '#ead0cc', '#e6e2b8']); if (role === 'elder') { P.top = any(['#eae6da', '#d8d8cf']); if (P.cap) P.cap = 'straw'; } if (role === 'elderW') P.top = any(['#cfc8bc', '#b9c0c4', '#d2c0b4']); if (role === 'worker') P.top = any(['#9aa394', '#8f9aa6', '#b0a68c']); }
    }
    return P;
  };
  let personM = null; const PERSON_M = () => personM || (personM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
  let hitoK = null; const HITO = () => hitoK || (hitoK = window.__SW_HITO({ T, G, light: LIGHT }));
  const person = (parent, x, z, rotY, opt) => {
    opt = opt || {};
    if (!Q()) { // 前の見た目
      const g = new T.Group();
      box(g, 0.42, 0.85, 0.26, 0, 0, 0, mat(opt.skirt ? '#1e3a5f' : '#1f2937'));
      box(g, 0.52, 0.7, 0.32, 0, 0.85, 0, mat(opt.body || CLOTHES[Math.floor(Math.random() * CLOTHES.length)]));
      const head = new T.Mesh(headGeo, mat('#e8b98a')); head.position.y = 1.7; g.add(head);
      const hair = new T.Mesh(hairGeo, mat(opt.cap || '#111827')); hair.position.y = 1.86; g.add(hair);
      if (opt.bag) box(g, 0.12, 0.35, 0.4, 0.32, 0.55, 0, mat('#3f2a1d'));
      g.position.set(x, 0, z); g.rotation.y = rotY || 0; parent.add(g); return g;
    }
    const role = opt.role || (opt.body === '#1e3a5f' ? 'staff' : pickRole());
    const P = dress(LOOKP[role](), role); const k = role === 'gakuran' || role === 'sailor' ? 0.93 : (0.96 + Math.random() * 0.1); // 背の高さ
    const skin = mat(SKIN[(Math.random() * SKIN.length) | 0]), hair = mat(P.gray ? HAIR[3 + ((Math.random() * 2) | 0)] : HAIR[(Math.random() * 3) | 0]);
    const g = new T.Group(), body = new T.Group(); g.add(body); body.scale.setScalar(k);
    const M = (geo, m, px, py, pz, par) => { const ms = new T.Mesh(geo, PERSON_M()); ms.userData.col = m.userData.base || `#${m.color.getHexString()}`; ms.position.set(px, py, pz); (par || body).add(ms); return ms; };
    const limbs = {};
    const { torso, head } = HITO().build({ M, P, role, body, limbs, skin, hairM: hair, mat, cloth, opt }); // v15.78f271 体・服・顔・髪・帽子の形（筒と玉の人形から、輪切りをつないだ形へ）
    // 持ち物（右手）
    const rh = limbs.fr;
    if (!opt.sit && !opt.still && !opt.empty) {
      if (P.bag === 'brief') M(G('brief', () => new T.BoxGeometry(0.08, 0.28, 0.4)), mat('#2a1a10', 'wood'), 0, -0.44, 0.04, rh);
      if (P.bag === 'paper') M(G('paperbag', () => new T.BoxGeometry(0.12, 0.3, 0.26)), mat('#c8a878'), 0, -0.46, 0.02, rh);
      if (P.bag === 'school') M(G('school', () => new T.BoxGeometry(0.09, 0.26, 0.36)), mat('#1a1410'), 0, -0.42, 0.04, rh);
      if (P.bag === 'furoshiki') { const u = Math.random(); if (u < 0.5) { const c = mat(['#c9a86a', '#b5915a', '#8a5a3a'][(Math.random() * 3) | 0]); M(G('kago', () => new T.BoxGeometry(0.15, 0.2, 0.32)), c, 0, -0.56, 0.02, rh); M(G('kagoF', () => new T.BoxGeometry(0.16, 0.025, 0.33)), mat('#7a5a34'), 0, -0.455, 0.02, rh); for (const z of [-0.1, 0.14]) M(G('kagoH', () => new T.BoxGeometry(0.02, 0.17, 0.02)), mat('#7a5a34'), 0, -0.385, z * 0.55 + 0.02, rh); }
        else { const c = mat(['#5b4a78', '#3f5f55', '#7a3f3a', '#3d5878'][(Math.random() * 4) | 0]); M(G('furo', () => new T.BoxGeometry(0.17, 0.17, 0.27)), c, 0, -0.53, 0.02, rh); const t = M(G('furoT', () => new T.CylinderGeometry(0.025, 0.13, 0.08, 4)), c, 0, -0.41, 0.02, rh); t.rotation.y = 0.785; for (const e of [-1, 1]) { const k = M(G('furoK', () => new T.BoxGeometry(0.03, 0.03, 0.09)), c, 0, -0.36, 0.02 + e * 0.05, rh); k.rotation.x = e * 0.6; } } } // v15.78f182 買い物かごと、四角い物を包んだふろしき（赤い玉に見えた）
    }
    if (P.bag === 'shoulder') { // v15.78f267 肩かけかばん：ひもを付けて腰の横に下げ、座った人はひざの上に置く（二の腕の横に茶色い箱が浮いていた）
      const bm = mat('#5a3a20'), st = mat('#3f2816'), bg = G('shbag', () => new T.BoxGeometry(0.08, 0.2, 0.24)), sg = G('shstr', () => new T.BoxGeometry(0.007, 0.46, 0.015));
      if (opt.sit) { const b = M(bg, bm, 0, 0.155, 0.27, torso); b.rotation.y = Math.PI / 2; b.scale.set(1, 0.85, 1); const f = M(G('shflap', () => new T.BoxGeometry(0.25, 0.07, 0.012)), st, 0, 0.2, 0.313, torso); void f; }
      else { M(bg, bm, -0.245, 0.0, -0.11, torso); M(G('shflap2', () => new T.BoxGeometry(0.012, 0.08, 0.246)), st, -0.288, 0.06, -0.11, torso); for (const e of [-1, 1]) { const s = M(sg, st, -0.196, 0.292, e > 0 ? 0.03 : -0.135, torso); s.rotation.set(e > 0 ? 0.28 : 0.12, 0, -0.26); } M(G('shtop', () => new T.BoxGeometry(0.015, 0.008, 0.166)), st, -0.137, 0.5, -0.01, torso).rotation.z = 0.5; }
    }
    if (P.paper && opt.sit) { // 座って手元の文庫本・折りたたみ新聞を読む（大きな白い板に見えないよう膝の上で斜め開きに）
      limbs.sl.rotation.x = limbs.sr.rotation.x = -0.52; limbs.fl.rotation.x = limbs.fr.rotation.x = -0.82;
      limbs.sl.rotation.z = 0.14; limbs.sr.rotation.z = -0.14;
      const pgG = G('bookP', () => new T.BoxGeometry(0.125, 0.18, 0.006)), inkG = G('bookI', () => new T.BoxGeometry(0.09, 0.018, 0.008)), colG = G('bookC', () => new T.BoxGeometry(0.09, 0.1, 0.007));
      for (const s of [-1, 1]) {
        const lf = new T.Group(); lf.position.set(s * 0.058, 0.2, 0.26); lf.rotation.set(-0.78, -s * 0.24, 0); torso.add(lf);
        M(pgG, mat('#dfd7c2'), 0, 0, 0, lf);
        M(inkG, mat('#475569'), 0, 0.055, 0.003, lf);
        M(colG, mat('#9c9584'), 0, -0.02, 0.002, lf);
      }
      limbs.news = true;
    }
    if (opt.sit && !limbs.news) { // 座った人の手はひざの上か、居眠り
      const lb = P.bag === 'shoulder'; limbs.sl.rotation.x = limbs.sr.rotation.x = lb ? 0.2 : 0.15; limbs.fl.rotation.x = limbs.fr.rotation.x = lb ? -1.84 : P.coat ? -1.62 : -1.55; /* ひじを引いて、手のひらをももの上へ */ limbs.sl.rotation.z = lb ? -0.1 : 0.12; limbs.sr.rotation.z = lb ? 0.1 : -0.12;
      if (Math.random() < 0.3) { const lh = P.longHair ? 0.35 : 1; /* 長い髪は頭といっしょに板のように傾くので、うつむきを浅く */ head.rotation.x = 0.45 * lh; head.rotation.z = (Math.random() - 0.5) * 0.5 * lh; } else head.rotation.y = (Math.random() - 0.5) * 1.2;
    } else if (!opt.walk && !opt.still && !limbs.news) { // 立ち方に個性：体重をかける脚・ポケットに手・腕時計を見る・腕を組む・よそ見
      const r = Math.random(), sd = Math.random() < 0.5 ? -1 : 1;
      body.rotation.z = sd * 0.035; limbs[sd < 0 ? 'hl' : 'hr'].rotation.z = -sd * 0.05; limbs[sd < 0 ? 'hr' : 'hl'].rotation.z = -sd * 0.09;
      head.rotation.y = (Math.random() - 0.5) * 0.9; head.rotation.x = (Math.random() - 0.4) * 0.25;
      const free = P.bag && P.bag !== 'shoulder' ? ['l'] : ['l', 'r'];
      if (r < 0.3) { const a = free[(Math.random() * free.length) | 0]; limbs['s' + a].rotation.x = 0.22; limbs['s' + a].rotation.z = (a === 'l' ? -1 : 1) * 0.12; limbs['f' + a].rotation.x = -0.55; }
      else if (r < 0.45) { limbs.sl.rotation.x = -0.52; limbs.sl.rotation.z = -0.1; limbs.fl.rotation.set(-0.6, 0, 1.3); head.rotation.x = 0.4; head.rotation.y = 0.15; }
      else if (r < 0.6 && free.length === 2) { for (const a of ['l', 'r']) { const s2 = a === 'l' ? 1 : -1; limbs['s' + a].rotation.x = -0.5; limbs['s' + a].rotation.z = -s2 * 0.1; limbs['f' + a].rotation.set(a === 'l' ? -0.62 : -0.4, 0, s2 * (a === 'l' ? 1.42 : 1.5)); } } // 腕を組む
    }
    g.userData.limbs = limbs; g.userData.k = k;
    g.position.set(x, 0, z); g.rotation.y = rotY || 0; parent.add(g);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    // 色は頂点に焼いて材質を1つにし、動く部分（腰・肩・ひじ・胴）ごとに1つの形へ。立っているだけの人はまるごと1つに
    g.updateMatrixWorld(true);
    if (!opt.walk) { const ms = []; g.traverse((o) => { if (o.isMesh) ms.push(o); }); ms.forEach((o) => g.attach(o)); g.userData.limbs = null; }
    const piv = []; g.traverse((o) => { if (o.isGroup) piv.push(o); }); piv.forEach((q) => staticMerge(q));
    return g;
  };

  // v15.78f223 日の出・日の入りを、季節と土地（緯度・経度）から計算する。前は1年中どこでも 18:00 に日が暮れていた。日の代表は秋11月3日・冬1月25日・春4月15日・夏8月1日
  const sunNow = (() => { const DAY = { autumn: 307, winter: 25, spring: 105, summer: 213 }, memo = {}; return () => { const la = Math.round(SNOW_LAT), lo = Math.round(SNOW_LON), k = `${SEASON}|${la}|${lo}`; if (memo[k]) return memo[k]; const n = DAY[SEASON] || 307, d = Math.PI / 180, b = 2 * Math.PI * (n - 81) / 364, eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), dc = 23.44 * Math.sin(2 * Math.PI * (284 + n) / 365) * d, H = Math.acos(Math.max(-1, Math.min(1, (Math.sin(-0.833 * d) - Math.sin(la * d) * Math.sin(dc)) / (Math.cos(la * d) * Math.cos(dc))))) / d / 15, noon = 12 - (lo - 135) / 15 - eot / 60; return (memo[k] = { rise: noon - H, set: noon + H, top: Math.PI / 2 - la * d + dc }); }; })();
  const skyFor = (min) => {
    const h = (min / 60) % 24;
    if (!Q()) {
      if (h < 4.5 || h >= 19.3) return { sky: '#0b1530', fog: '#0b1530', hemi: 0.5, sun: 0.0, night: 1, label: '夜' };
      if (h < 6.3) return { sky: '#d89a73', fog: '#c9a48a', hemi: 0.9, sun: 0.5, night: 0.5, label: '明け方' };
      if (h < 16.3) return { sky: '#9cc7e8', fog: '#b7d3ea', hemi: 1.6, sun: 1.6, night: 0, label: '昼' };
      if (h < 18.0) return { sky: '#f0a46a', fog: '#e8b48c', hemi: 1.1, sun: 1.0, night: 0.2, label: '夕方' };
      return { sky: '#3b3466', fog: '#3b3466', hemi: 0.7, sun: 0.2, night: 0.8, label: '日暮れ' };
    }
    const { rise, set } = sunNow();
    if (h < rise - 0.6 || h >= set + 0.95) return { sky: '#0b1530', fog: '#0b1530', hemi: 0.5, sun: 0.0, night: 1, label: '夜' };
    if (h < rise + 0.6) return { sky: '#d89a73', fog: '#c9a48a', hemi: 0.9, sun: 0.5, night: 0.5, label: '明け方' };
    if (h < set - 0.85) return { sky: '#9cc7e8', fog: '#b7d3ea', hemi: 1.6, sun: 1.6, night: 0, label: '昼' };
    if (h < set) return { sky: '#f0a46a', fog: '#e8b48c', hemi: 1.1, sun: 1.0, night: 0.2, label: '夕方' };
    if (h < set + 0.5) return { sky: '#9a86a0', fog: '#c99a9c', hemi: 1.0, sun: 0.05, night: 0.6, label: '薄暮' }; // 日が沈んですぐの、うす桃色とうす紫の明るい空（1984年11月の高砂駅の写真）
    return { sky: '#3b3466', fog: '#3b3466', hemi: 0.88, sun: 0.2, night: 0.8, label: '日暮れ' };
  };

  // ---------- 構内の組み立て ----------
  // v15.74s 駅前広場：歩道・縁石・白線と横断歩道・マンホール・タクシー待ち・国鉄バス・電話ボックス・丸ポスト・植え込み
  // v15.78f176 小さな駅・中くらいの駅の駅前：1983年の道場駅の写真を手本に、アスファルト（いなかの小駅は砂利まじりの土）・白線・電柱・植えこみ・便所・立て札
  const NOROAD = new Set(['坪尻', '田本', '小和田', '中井侍', '為栗', '金野', '千代']); // 車の入れる道が駅前まで来ていない駅
  const plazaEK = (scene, P, L, EK, o) => {
    const lk = L.look, sm = L.type === 'small', h = lk.seed >>> 4, s = h & 1 ? 1 : -1, zF = P.z1, dW = sm ? 0 : L.building.doorW, wild = NOROAD.has(L.stName), soil = sm && L.stName !== '道場' && (wild || (o.urb < 0.45 && h % 5 < 3)), noSn = !o.stSnow;
    const DJ = L.stName === '道場', KY = sm && lk.small && !wild && EK.EKO ? { x0: -3.2 - (6 + lk.seed % 3) / 2, dx: -3.2 + (6 + lk.seed % 3) / 2 - 1.6, koya: DJ || (h >>> 2) % 5 < 2, maru: DJ || (h >>> 5) % 5 < 2, fuda: L.staff && (DJ || (h >>> 8) % 2 > 0), ami: DJ || (h >>> 9) % 3 < 1, odan: !soil && (DJ || (h >>> 11) % 3 < 1) } : null; // v15.78f232 1983年の道場駅の駅前
    const bush = (x, z, y0) => { const hg = new T.Group(); tree(hg, null, x, z, { region: lk.region, zc: 0, urban: 0.5, hilly: 0 }, (a) => a[Math.floor(rnd() * a.length) % a.length], 'bush'); for (const q of hg.children.slice()) { q.scale.multiplyScalar((0.62 + (Math.abs(x * 7.3) % 1) * 0.2) / q.scale.y); q.position.y = y0; q.userData.leaf = true; scene.add(q); } };
    if (noSn) { const ln = []; if (!soil && !sm) { for (const x of [-1.7, 1.7]) ln.push([x - 0.075, x + 0.075, P.z0 + 0.6, zF - 3.2]); for (let z = P.z0 + 0.9; z < zF - 3.6; z += 0.95) ln.push([-1.63, 1.63, z, z + 0.46]); // 入口へまっすぐのびる横断歩道
        for (let i = 0; i < 4; i++) ln.push([P.x0 + 1.7 + i * 2.7, P.x0 + 1.82 + i * 2.7, P.z0 + 1.4, P.z0 + 6.2]); ln.push([P.x0 + 1.7, P.x0 + 9.92, P.z0 + 1.28, P.z0 + 1.4]); } else if (!soil) { if (KY && KY.odan) { for (const x of [-1.7, 1.55]) ln.push([KY.dx + x, KY.dx + x + 0.15, P.z0 + 3.2, -9.6]); for (let z = P.z0 + 3.4; z < -10; z += 0.95) ln.push([KY.dx - 1.5, KY.dx + 1.5, z, z + 0.45]); } for (let i = 0; i < 4; i++) ln.push([P.x0 + 3 + i * 2.7, P.x0 + 3.12 + i * 2.7, P.z0 + 1.6, P.z0 + 6.4]); }
      EK.pave(scene, [P.x0, P.x1, P.z0, P.z1], soil, ln); }
    if (!sm) { box(scene, P.x1 - P.x0, 0.03, 2.6, 0, 0, zF - 1.3, mat(o.stSnow ? '#cfd5dd' : '#a39d90', 'platsoil')); box(scene, P.x1 - P.x0, 0.05, 0.16, 0, 0, zF - 2.68, mat('#b9b3a6', 'platsoil')); }
    const gl = matCache.boothGlass || (matCache.boothGlass = new T.MeshStandardMaterial({ color: '#cfe3ea', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22 }));
    // 電柱の列（駅舎の前を横切る）。明かりはまん中の柱
    const zp = sm ? -10.6 : zF - 4.6, xs = sm ? [-29, KY && DJ ? KY.x0 + 1.9 : KY && KY.maru && L.staff && s > 0 ? 7.8 : s * 6.6, 31] : [-31, s * (L.building.w / 2 + 0.7), 30]; const mid = xs[1]; if (sm) for (const e of [1, -1]) for (let k = 1; k <= 5; k++) { const x = (e > 0 ? 31 : -29) + e * 34 * k, F = o.ctx.LF; if (F && (Math.abs(F.el(x, zp)) > 1.5 || F.any && F.past(x, zp) > -4 || /^(11|15)$/.test(F.cls(x, zp)))) break; if (e > 0) xs.push(x); else xs.unshift(x); } /* v15.78f197 電線が空中で切れていたので、駅の外へも電柱を立ててつなぐ */ EK.poles(scene, xs, zp, h % 4 === 0, o.lampM, sm ? mid : null); if (o.ctx.pools) o.ctx.pools.push({ x: mid, y: 0.02, z: zp - 1, w: 8, d: 8 });
    const rM = o.stSnow ? mat('#dfe5ec') : mat(lk.roof[0], lk.roof[1]);
    if (!sm) { // 中くらいの駅
      const bz = zF - 3.6; if (noSn) { EK.stoneBed(scene, -s * (dW / 2 + 4.6), bz, 4.6, 1.5, 0.55, bush); if (h % 3) EK.stoneBed(scene, s * (L.building.w / 2 + 3.3), bz, 3.4, 1.4, 0.4, bush); }
      const hw = L.building.w / 2, ax = lk.annex ? -lk.annex : -s; EK.shed(scene, ax * (hw + 4.6), zF - 1.7, rM); EK.booth(scene, s * (dW / 2 + 3.4), zF - 1.2, o.stSnow, o.ctx.pools);
      EK.notice(scene, -s * (dW / 2 + 1.35), zF - 0.62, [['お願い', '駅前広場での', '駐車はご遠慮ください', '駅長'], ['お知らせ', '列車の時刻は駅の', '係員におたずねください', '駅長'], ['お願い', '自転車は自転車置場に', 'きちんと置きましょう', '駅長']][h % 3]);
      const pM = mat('#b8261c'), px = s * (dW / 2 + 1.75), pz = zF - 1.0, po = new T.Mesh(cyl(0.2, 0.2, 1.05, 16), pM); po.position.set(px, 0.6, pz); scene.add(po); for (const [r0, y0, hh] of [[0.24, 0, 0.1], [0.235, 1.1, 0.06]]) { const c = new T.Mesh(cyl(r0, r0, hh, 16), pM); c.position.set(px, y0 + hh / 2, pz); scene.add(c); } { const c = new T.Mesh(sph(0.205, 14, 6, Math.PI / 2), pM); c.scale.y = 0.6; c.position.set(px, 1.16, pz); scene.add(c); } if (o.stSnow) { const c = new T.Mesh(sph(0.222, 14, 6, Math.PI / 2), mat('#e9edf1')); c.scale.y = 0.8; c.position.set(px, 1.185, pz); scene.add(c); } box(scene, 0.2, 0.03, 0.02, px, 0.98, pz - 0.2, mat('#1c1917')); box(scene, 0.16, 0.2, 0.01, px, 0.62, pz - 0.2, mat('#f1ece2'));
      if (EK.suiri && h % 5 < 3) EK.suiri(scene, -s * 2.25, zF - 5.5, h >>> 3, !noSn); if (lk.ita && o.ctx.pools) o.ctx.pools.push({ x: 0, y: 0.05, z: zF - 1.4, w: 3.8, d: 2.4 }); if (noSn) o.ctx.kmB = [s > 0 ? dW / 2 + 4.5 : -L.building.w / 2 - 1.1, s > 0 ? L.building.w / 2 + 0.7 : -dW / 2 - 4.9, zF - 3.55, 3 + h % 5]; if (noSn && L.stName === '高砂') Object.assign(o.ctx.kmB, s > 0 ? { 0: 2.6, 3: 10 } : { 1: -2.6, 3: 10 }); // v15.78f222 高砂駅の写真のように、横断歩道のわきへ標識と自転車
      treeQ(scene, -s * (dW / 2 + 6.4), zF - 3.6, lk, noSn ? 0.4 : 0);
      for (let i = 0; i < 2; i++) carQ(scene, P.x0 + 3.1 + i * 2.7, P.z0 + 3.9, Math.PI / 2, ['#f59e0b', '#e7e0cc'][i], i ? 'car' : 'taxi');
      const busX = P.x1 - 4.6, busZ = P.z0 + 4.4; carQ(scene, busX, busZ, Math.PI, '#efe7d2', 'bus'); box(scene, 0.07, 2.2, 0.07, busX - 1.6, 0, busZ + 2.2, mat('#78716c')); sign(scene, signTex(['国鉄バス', { text: 'のりば', size: 30 }], { bg: '#f1ede2', fg: '#1d3f8a', border: '#1d3f8a', w: 256, h: 160 }), 0.62, 0.39, busX - 1.6, 2.2, busZ + 2.15, Math.PI, true);
    } else { // 小さな駅
      if (KY) { const KO = EK.EKO, cx = DJ ? KY.x0 - 0.45 : -16.9, /* 道場駅のほかは、駅舎と「のりば」の札をかくさないように、坂道の向こうへ */ rc = DJ ? 0 : (h >>> 4) % 3; if (!soil && noSn) KO.tataki(scene, KY.x0, -6.4 - KY.x0 + (L.staff ? lk.office : 0), -6.95, -5.69, o.stSnow);
        if (KY.koya) { KO.koya(scene, cx, DJ ? -8.7 : -7.9, { snow: o.stSnow, flip: !DJ, v: h % 3, roofM: EK.plas(['#8a5743', '#6d6f6c', '#56675f'][rc]), saM: mat(['#6b4031', '#565856', '#44534c'][rc]) }); KO.drum(scene, cx - (DJ ? 2.25 : -2.2), DJ ? -8.5 : -8.0, o.stSnow); }
        if (KY.fuda) KO.fuda(scene, (KY.dx - 4.2) / 2, -6.5, DJ ? 0 : h >>> 3, L.stName); if (KY.ami) KO.kanaami(scene, KY.x0 - 0.1, -9.9, -5.75, o.stSnow); }
      if (!wild && h % 3 !== 1) EK.shed(scene, 15.6, -7.4, rM); if (KY && KY.maru) EK.EKO.maru(scene, L.staff ? 4.9 : -3.2 - KY.x0, L.staff ? -8.55 : -7.8, L.staff ? 2.0 : 1.55, { snow: o.stSnow, bush, tree: !L.staff }); else if (noSn && (lk.small || h % 4)) EK.stoneBed(scene, L.staff ? 4.9 : lk.small ? 3.6 : -4.4, -7.2, 4, 1.3, 0.42, bush);
      if (!wild) EK.wallPost(scene, L.staff ? 0.6 : lk.small ? 1.2 : -7.6, -6.7, o.stSnow); if (!wild && h % 2) EK.booth(scene, 8.6, -8.2, o.stSnow, o.ctx.pools);
      if (!wild && h % 3) carQ(scene, P.x0 + 4.35, P.z0 + 4.2, Math.PI / 2, ['#d8d4c8', '#7d8f9c', '#8c3b30', '#5f7a5c'][h % 4], 'car');
    }
  };
  const plazaQ = (scene, P, type, lk) => {
      const cx = (P.x0 + P.x1) / 2;
      const lineM = mat('#f1ece2'), curbM = mat('#d6d3d1');
      box(scene, P.x1 - P.x0, 0.02, 4, cx, 0, P.z1 - 2, mat('#b8b2a7')); // 駅舎前の歩道（平板）
      box(scene, P.x1 - P.x0, 0.14, 0.3, cx, 0, P.z0 + 0.15, curbM); for (const x of [P.x0 + 0.15, P.x1 - 0.15]) box(scene, 0.3, 0.14, P.z1 - P.z0, x, 0, (P.z0 + P.z1) / 2, curbM);
      for (let i = 0; i < 7; i++) box(scene, 0.45, 0.012, 3.2, -3 + i * 1.0, 0, P.z0 + 2.2, lineM); // 横断歩道
      for (let i = 0; i < 4; i++) box(scene, 0.12, 0.012, 3.2, P.x0 + 1.7 + i * 5.4, 0, P.z0 + 6.6, lineM); // タクシーのりばの区画
      box(scene, 0.12, 0.012, (P.z1 - 4) - (P.z0 + 1), cx, 0, (P.z1 - 4 + P.z0 + 1) / 2, mat('#e2b33c')); // センターの黄線
      const mhM = mat('#57534e'); [[cx + 4, P.z0 + 9], [P.x0 + 12, P.z1 - 9], [P.x1 - 10, P.z1 - 7]].forEach(([x, z]) => { const m = new T.Mesh(cyl(0.32, 0.32, 0.02, 14), mhM); m.position.set(x, 0.01, z); scene.add(m); });
      for (let i = 0; i < (type === 'large' ? 3 : 2); i++) carQ(scene, P.x0 + 4.4 + i * 5.4, P.z0 + 6.6, Math.PI / 2, ['#f59e0b', '#1f2937', '#e7e0cc'][i], 'taxi');
      if (type === 'large' || type === 'medium') { const busX = P.x1 - (type === 'large' ? 5.2 : 4.6), busZ = P.z0 + 5.6, poleX = busX - 2.4, poleZ = P.z0 + 7.2; carQ(scene, busX, busZ, Math.PI, '#efe7d2', 'bus'); box(scene, 0.12, 2.2, 0.12, poleX, 0, poleZ, mat('#78716c')); sign(scene, signTex(['国鉄バス', { text: 'のりば', size: 30 }], { bg: '#1d4ed8', fg: '#fff', w: 256, h: 160 }), 0.8, 0.5, poleX, 2.3, poleZ, Math.PI, true); }
      // 電話ボックス（クリーム色のわく＋ガラス、中に黄電話）
      const bx = P.x1 - 2.6, bz = P.z1 - 4.8, fM = mat('#e9e4d8');
      for (const [dx, dz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) box(scene, 0.07, 2.2, 0.07, bx + dx, 0, bz + dz, fM);
      box(scene, 1.0, 0.14, 1.0, bx, 2.2, bz, fM); box(scene, 0.9, 0.25, 0.9, bx, 0, bz, fM);
      const gl = matCache.boothGlass || (matCache.boothGlass = new T.MeshStandardMaterial({ color: '#cfe3ea', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22 }));
      const pane = new T.Mesh(boxGeo(0.86, 1.9, 0.86), gl); pane.position.set(bx, 0.25 + 0.95, bz); pane.userData.keep = true; scene.add(pane);
      box(scene, 0.28, 0.32, 0.22, bx, 1.1, bz + 0.3, mat('#eab308'));
      sign(scene, signTex(['電話'], { bg: '#dc2626', fg: '#fff', w: 256, h: 64 }), 0.8, 0.2, bx, 2.24, bz - 0.51, Math.PI, true);
      // 丸ポスト
      const pM = mat('#c81e1e'), pz = P.z1 - 4.6, ppx = P.x1 - 4.8;
      const post = new T.Mesh(cyl(0.22, 0.22, 1.15, 14), pM); post.position.set(ppx, 0.575, pz); scene.add(post);
      const cap = new T.Mesh(sph(0.235, 14, 6, Math.PI / 2), pM); cap.position.set(ppx, 1.15, pz); scene.add(cap);
      box(scene, 0.22, 0.03, 0.02, ppx, 0.95, pz - 0.225, mat('#1c1917'));
      // 植え込みと木（中央の正面アプローチを空けるため左側へ）
      const tx = P.x0 + 5.0, tz = P.z1 - 6.4;
      const ring = new T.Mesh(cyl(2.2, 2.2, 0.3, 20), curbM); ring.position.set(tx, 0.15, tz); scene.add(ring);
      const snowT = SEASON === 'winter' && lk && (lk.region === 'hokkaido' || lk.region === 'snow');
      const soil = new T.Mesh(cyl(2.0, 2.0, 0.02, 20), mat(snowT ? '#dce2ea' : '#6f7f50')); soil.position.set(tx, 0.31, tz); scene.add(soil);
      treeQ(scene, tx, tz, lk, 0.3);
  };
  // 駅前の木。地域で種類を変える（南国はソテツ・ヤシ、温暖地は松、北海道はエゾマツ）
  const treeQ = (scene, tx, tz, lk, y0 = 0) => {
      const kind = !lk ? 'broad' : lk.palm ? 'palm' : lk.pine ? 'pine' : lk.region === 'hokkaido' ? 'fir' : 'broad';
      const sn = SEASON === 'winter' && lk && (lk.region === 'hokkaido' || lk.region === 'snow');
      const add = (g, m, x, y, z, ry, rz) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (ry) o.rotation.y = ry; if (rz) o.rotation.z = rz; scene.add(o); return o; };
      if (kind === 'palm') { const tr = mat('#7a6a55'), fr = matCache.frond || (matCache.frond = new T.MeshStandardMaterial({ color: '#3f6b2e', roughness: 0.9, flatShading: true, side: T.DoubleSide }));
        add(cyl(0.13, 0.2, 5.2, 10), tr, tx, y0 + 2.6, tz); for (let i = 0; i < 9; i++) add(cyl(0.19 - i * 0.006, 0.165 - i * 0.006, 0.09, 10), tr, tx, y0 + 0.5 + i * 0.52, tz);
        { const P = [], N = [], U = [], tri = (...q) => { for (const v of q) { P.push(...v); N.push(0, 1, 0); U.push(0, 0); } }; // v15.78f176 しだれる葉：1本の軸に細い小葉をならべる（前は板8枚の傘に見えた）
          for (let k = 0; k < 15; k++) { const a = k * 2.39996, up = 0.9 - (k / 15) * 1.25, R = 2.1 + (k % 3) * 0.2, cx = Math.cos(a), cz = Math.sin(a), at = (t) => [cx * R * t, up * R * t * 0.75 - 1.25 * t * t, cz * R * t]; const n = 13;
            for (let i = 0; i < n; i++) { const t = 0.12 + 0.88 * i / n, p = at(t), q = at(t + 0.05), l = 0.62 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.82)) + 0.06; for (const sg of [-1, 1]) tri(p, q, [q[0] + cx * l * 0.5 - sg * cz * l, q[1] - l * 0.42, q[2] + cz * l * 0.5 + sg * cx * l]); const w = 0.03 * (1.1 - t); tri([p[0] - cz * w, p[1], p[2] + cx * w], [p[0] + cz * w, p[1], p[2] - cx * w], at(Math.min(1, t + 0.1))); } }
          const g = new T.BufferGeometry(); for (const [n, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(A), c)); fr.flatShading = false; add(g, fr, tx, y0 + 5.2, tz); const c = add(sph(0.26, 10, 8), mat('#6b5a3c'), tx, y0 + 5.22, tz); c.scale.y = 1.25; }
        return; }
      { const hg = new T.Group(), RQ = { region: lk ? lk.region : 'mild', zc: 0, urban: 0.5, hilly: 0 }, big = kind === 'fir'; tree(hg, null, tx, tz, RQ, (a) => a[Math.floor(rnd() * a.length) % a.length], big ? 'cedar' : kind); // v15.78f122 駅前の木も車窓と同じ枝と葉の絵に（前は角ばった濃い緑の玉）
        for (const o of hg.children.slice()) { const f = (big ? 6 : kind === 'pine' ? 4.6 : 4.8) / o.scale.y; o.scale.multiplyScalar(f); o.position.y = y0 - 0.06; o.userData.leaf = true; scene.add(o); } }
  };
  // 車（タクシー・国鉄バス）。長さはx方向、rot で向きを変える
  let CAR_R = null; const CAR_COL = { '#b91c1c': '#8f2f27', '#1e3a8a': '#34506f', '#0f766e': '#4b6d64', '#3f6212': '#55633f' }; // v15.78f388 絵の具のままのような色を、当時の塗装らしい落ち着いた色に
  const carQ = (scene, x, z, rot, col, kind, run) => { col = CAR_COL[col] || col; const snK = SEASON === 'winter' && (CAR_R ? snowAmt(CAR_R, 0) > 0.72 : yukiAt(SNOW_LAT, SNOW_LON));
      { // v15.78f129 角ばったセダン・ライトバン・軽トラック・トラック（種類は置く場所から決める。乱数の順は変えない）
        const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, v = kind === 'bus' ? 'bus' : kind === 'taxi' || h < 0.5 && kind !== 'truck' ? 'car' : kind === 'truck' ? 'truck' : h < 0.68 ? 'van' : h < 0.88 ? 'kei' : 'truck', P = carParts(v), c2 = v === 'kei' ? (h < 0.8 ? '#e4e3dc' : '#7f9fb0') : v === 'truck' ? (kind === 'truck' && col ? col : h < 0.94 ? '#2f5d8a' : '#3f6b4f') : v === 'bus' ? ['#e6dfcb', '#dcd8cc', '#e9e4d6'][Math.floor(h * 3)] : col, stripe = col === '#efe7d2' ? '#1d4f9e' /* 駅前の国鉄バスは青い帯 */ : ['#a5382c', '#2f5a94', '#2f6e4c', '#b5642a', '#8c3040'][Math.floor(h * 5)];
        const S = { body: () => mat(c2), cargo: () => mat(v === 'bus' ? stripe : v === 'kei' || v === 'truck' ? c2 : '#e9e8e0'), load: () => mat('#6b6a4c'), dark: () => mat('#1c1b1a'), red: () => mat('#a5241c'), amber: () => mat('#d5862a'), green: () => mat('#2f5a41'), roof: () => mat(v === 'bus' ? (h < 0.45 ? stripe : '#e4e1d6') : c2), lamp: () => mat('#e9e6d6'),
          glass: () => matCache.carGlass2 || (matCache.carGlass2 = new T.MeshStandardMaterial({ color: '#3a4a54', roughness: 0.12, metalness: 0.35 })), chrome: () => matCache.carTrim || (matCache.carTrim = new T.MeshStandardMaterial({ color: '#b9bcc0', roughness: 0.35, metalness: 0.5 })) };
        for (const k of Object.keys(P)) { const m = new T.Mesh(P[k], S[k]()); m.position.set(x, 0, z); m.rotation.y = rot; m.castShadow = k === 'body' || k === 'load' || k === 'dark'; m.receiveShadow = true; scene.add(m); }
        if (snK) { const m = new T.Mesh(carSnow(v, run || kind === 'taxi'), CAR_R && rideMats().snow || mat('#e9eef4')); m.position.set(x, 0, z); m.rotation.y = rot; m.receiveShadow = true; scene.add(m); }
        if (v === 'bus' && (col === '#efe7d2' || col === '#e9e4d6')) for (const e of [-1, 1]) { const o9 = col === '#e9e4d6', t = signTex([{ text: o9 ? '市内循環' : e < 0 ? '国 鉄' : '国鉄バス', size: e < 0 && !o9 ? 58 : 50 }], { bg: '#efece0', fg: '#1b1b1a', w: 256, h: e < 0 ? 44 : 58 }), q = sign(scene, t, e < 0 ? 1.18 : 0.86, 0.19, x + e * 5.145 * Math.cos(rot), 2.49, z - e * 5.145 * Math.sin(rot), rot + e * Math.PI / 2, false); } // v15.78f182 行き先の窓の字
        if (kind === 'taxi') { const m = new T.Mesh(boxGeo(0.2, 0.15, 0.46), mat('#fef3c7')); const o = 0.25; m.position.set(x + o * Math.cos(rot), 1.46, z - o * Math.sin(rot)); m.rotation.y = rot; scene.add(m); }
        return;
      }
    };

  // ---------- v15.79 駅舎の見た目を駅ごとに（地域・規模・駅名から決める。史実の姿が分かる有名駅舎は個別に） ----------
  const shelterKind = (name, reg) => { const sd = hashName(name) >>> 3; return [(reg === 'snow' || reg === 'hokkaido') && sd % 10 < 5 ? 4 : [0, 0, 0, 1, 1, 3, 3, 3, 2, 2][(sd >>> 4) % 10], sd]; }; // v15.78f184 待合所の形（駅を歩く時と車窓で同じ）
  // 車窓で着く小さな駅の待合所。g の中に置く組を返す
  const rideShelter = (name, idx, snow, night) => { if (!window.__SW_EKI) return null; const r0 = window.JNR_1981_ALL_STATIONS.all[idx], h = new T.Group(), [kind, seed] = shelterKind(r0 ? r0[0] : name, r0 ? regionOf(r0[1], r0[2]) : 'mild'); window.__SW_EKI({ T, cache: matCache, canvasTex, box, boxGeo, mat, cyl, sign, signTex, H: {} }).shelter(h, null, { x: 0, z: 0, kind, seed, snow, night, tube: (x, y, z, len) => box(h, len || 1.2, 0.06, 0.1, x, y, z, night ? ctxTube() : mat('#dfe3dc')) }); staticMerge(h); return h; };
  const hashName = (str) => { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  // v15.78f442 冬に雪の積もる所（平年の最も深い月でおよそ25cm以上）。国土数値情報の平年値メッシュ（1981〜2010年の最深積雪）と全国の駅を見くらべながら、手で引いた大まかな線（データそのものは入れていない）
  const yukiAt = (la, lo) => {
  if (la >= 41.35 && lo >= 139.4) return true;
  for (const [a, b, c, d] of [[39.15, 39.42, 141.3, 141.74], [36.54, 36.72, 139.34, 139.5], [35.15, 35.42, 135.82, 136.06], [34.48, 35.05, 132.1, 132.5], [34.58, 34.72, 132.45, 132.95], [34.72, 35.3, 132.45, 133.3], [35.1, 35.2, 134.7, 134.9]]) if (la >= a && la < b && lo >= c && lo < d) return true;
  if (lo >= 136) { for (const [l, e] of [[40, 143], [39.6, 142], [39.4, 141.5], [39.15, 141.36], [38.9, 141.05], [38.3, 140.8], [38, 140.62], [37.5, 140.42], [37.3, 140.32], [37.1, 140], [36.9, 139.72], [36.7, 139.15], [36.55, 138.98], [36.32, 138.72], [36.05, 137.5], [35.92, 137.86], [35.74, 137.8], [35.5, 137.06], [35.345, 136.56]]) if (la >= l) return lo < e; return false; }
  return (lo >= 135.5 ? la >= 35.38 : lo >= 133.95 ? la >= 35.2 : lo >= 133.3 ? la >= 35.07 && (la < 35.42 || lo > 133.9) : false);
};
  const regionOf = (lat, lon) => {
    if (lat >= 41.35 && lon >= 139.4) return 'hokkaido';
    if (lat >= 39 || (lon >= 136.2 && lon < 137.5 && lat >= 35.8) || (lon >= 137.5 && lon < 139.3 && lat >= 36.55) || (lon >= 139.3 && lon < 140.3 && lat >= 37.2) || (lon >= 140.3 && lon < 140.6 && lat >= 37.7) /* v15.78f62 湯沢・水上・猪苗代・山形も雪国（乗り鉄「真冬の上越線・磐越西線に雪がない」） */ || (lon < 136.2 && lon >= 132.3 && lat >= 35.3) || (lon < 132.3 && lat >= 34.35 && lat < 36)) return 'snow';
    if (lat < 33.95 && lon < 132.2) return 'south';
    return 'mild';
  };
  // v15.78f179 町の屋根の色と材料：1974〜78年のカラー空中写真（国土地理院）で全国60の町を見て決めた割合（20軒あたり）。どの家がどの色かは作ったもの
  //   北海道＝赤・だいだい・水色・緑のトタン、北東北＝赤と青に銀色、越後・関東＝灰色のかわらにトタンがまじる、北陸＝黒いかわら、石見＝赤茶の石州がわら、西日本＝ほとんど灰色のかわら
  const ROOF_ZONES = (() => { const t = (...c) => c.map((x) => [x, 'corrugated']), k = (...c) => c.map((x) => [x, 'kawara']), C = { red: t('#8f4236', '#a1513f', '#7c3a30'), org: t('#b0643f'), blu: t('#5f87a0', '#4a6f8c', '#7296a8'), grn: t('#557a5c', '#6a8a6c'), sil: t('#9ea3a2', '#8d9494'), brn: t('#6b5243', '#5b4a40'), K: k('#4a4d50', '#55585c', '#606366'), B: k('#34373a', '#3c4043'), S: k('#7a4a3a', '#865440', '#6c4335', '#74503f'), kb: k('#66564c') };
    const mk = (o) => { const L = []; for (const q in o) for (let i = 0; i < o[q]; i++) L.push(C[q][i % C[q].length]); return L; };
    return { hok: mk({ red: 6, org: 2, blu: 7, grn: 2, sil: 2, brn: 1 }), kita: mk({ red: 5, blu: 4, sil: 4, grn: 2, brn: 2, K: 3 }), minami: mk({ red: 4, blu: 3, sil: 2, grn: 1, brn: 2, K: 8 }), echigo: mk({ red: 2, blu: 2, sil: 2, grn: 1, brn: 1, K: 12 }), shinshu: mk({ red: 4, blu: 2, sil: 4, grn: 1, brn: 2, K: 7 }), hokuriku: mk({ B: 12, K: 3, sil: 2, red: 1, grn: 1, blu: 1 }), kanto: mk({ K: 10, red: 3, blu: 3, grn: 2, sil: 2 }), iwami: mk({ S: 10, K: 5, kb: 2, blu: 1, sil: 2 }), nishi: mk({ K: 15, kb: 1, red: 1, blu: 1, sil: 1, grn: 1 }) }; })();
  const roofZone = (la, lo) => la >= 41.35 && lo >= 139.4 ? 'hok' : la >= 39 || (la >= 38 && lo < 140.65) ? 'kita' : la >= 37.05 && lo >= 139.6 ? 'minami' : la >= 36.75 && lo >= 137.65 && lo < 139.6 ? 'echigo' : la >= 35.4 && la < 36.75 && lo >= 137.1 && lo < 138.75 ? 'shinshu' : la >= 35.95 && lo >= 136 && lo < 137.65 ? 'hokuriku' : lo >= 138.75 ? 'kanto' : lo >= 131.2 && lo < 132.6 && (la >= 34.75 || (la >= 34.42 && lo < 132)) ? 'iwami' : 'nishi';
  // 北陸・山陰の駅舎は、雪国でもかわら屋根
  const stRoofs = (rg, lat, lon) => { const z = roofZone(lat, lon); return rg === 'snow' && /^(hokuriku|iwami|nishi)$/.test(z) ? (z === 'iwami' ? ['#5f3c31', '#6b4538', '#55595c'] : z === 'hokuriku' ? ['#34373a', '#3f4346'] : ['#4a4d50', '#55585c']).map((c) => [c, 'kawara']) : null; };
  const canopyCol = (name, k) => (k === 0 && { 盛岡: '#8d6154', 八雲: '#94694f' }[name] || ['#cfcdc3', '#bcbab0', '#d8d6cc', '#a5a39a'][(hashName(name) >>> 5) % 4]); // 赤い屋根が写っていた2駅の1本のほかは灰色
  const ST_ROOF = { 横手: '#a05a42', 八雲: '#a8653f' }; // 空中写真で屋根の色が読めた木造駅舎
  const roofsAt = (R) => R.envAt ? ROOF_ZONES[roofZone(R.envAt[0], R.envAt[1])] : (REGION_LOOK[R.region] || REGION_LOOK.mild).roofs;
  // v15.74z8 まわりの土地を本物から：国土地理院の標高（ゲームに入っている JNR_1981_TOPO、2.5km目）と、近くの国鉄駅の数（町の密度）
  let TOPOG = null;
  const topoAt = (lat, lon) => {
    const src = window.JNR_1981_TOPO; if (!src || !src.rle || !src.spec) return { sea: false, e: 30 };
    const sp = src.spec;
    if (!TOPOG) { const out = new Uint8Array(sp.w * sp.h); let i = 0; for (const tk of src.rle.split(',')) { if (!tk) continue; const c = tk.indexOf(':'); if (c < 0) out[i++] = +tk; else { const v = +tk.slice(0, c), n = parseInt(tk.slice(c + 1), 16); out.fill(v, i, Math.min(out.length, i + n)); i += n; } } TOPOG = out; }
    const r = Math.floor((sp.latTop - lat) / sp.step), c = Math.floor((lon - sp.lonStart) / sp.step);
    if (r < 0 || r >= sp.h || c < 0 || c >= sp.w) return { sea: true, e: 0 };
    const v = TOPOG[r * sp.w + c]; if (v <= 1) return { sea: v === 0, lake: v === 1, e: 0 };
    const n = (v - 2) / 253; return { sea: false, e: n * n * 3800 };
  };
  const llAt = (lat, lon, brg, km) => { const r = brg * Math.PI / 180; return [lat + Math.cos(r) * km / 111, lon + Math.sin(r) * km / (111 * Math.cos(lat * Math.PI / 180))]; };
  const brgOf = (a, b) => Math.atan2((b.lon - a.lon) * Math.cos(a.lat * Math.PI / 180), b.lat - a.lat) * 180 / Math.PI; // 北から時計まわり（度）
  let STG = null;
  const stationsNear = (lat, lon, km) => {
    const A = window.JNR_1981_ALL_STATIONS.all;
    if (!STG) { STG = new Map(); const seen = new Set(); for (const s of A) { const id = `${s[0]}|${s[1]}|${s[2]}`; if (seen.has(id)) continue; seen.add(id); const k = `${Math.floor(s[1] * 10)}|${Math.floor(s[2] * 10)}`; if (!STG.has(k)) STG.set(k, []); STG.get(k).push(s); } }
    let n = 0; const cl = Math.cos(lat * Math.PI / 180), a0 = Math.floor(lat * 10), b0 = Math.floor(lon * 10);
    for (let a = a0 - 1; a <= a0 + 1; a++) for (let b = b0 - 1; b <= b0 + 1; b++) for (const s of STG.get(`${a}|${b}`) || []) { const dy = (s[1] - lat) * 111, dx = (s[2] - lon) * 111 * cl; if (dx * dx + dy * dy < km * km) n++; }
    return n;
  };
  // 大きな町の中心 [緯度, 経度, 半径km, 1981年に中心部の国鉄が高架か]。駅の数だけでは田舎の短い駅間と町の区別がつかないので
  const METROS = [[35.681, 139.767, 24, true], [34.702, 135.496, 12, true], [35.171, 136.882, 8, true], [35.466, 139.622, 8, false], [34.986, 135.758, 6, false], [34.695, 135.195, 6, true], [33.59, 130.42, 6, true], [43.069, 141.351, 6, false], [38.26, 140.882, 5, false], [34.397, 132.475, 5, false], [33.886, 130.883, 4, false], [36.39, 139.06, 3, false], [34.67, 133.918, 4, false], [32.79, 130.69, 4, false], [36.578, 136.648, 4, false], [37.912, 139.06, 4, false], [35.61, 140.113, 5, false]];
  // 町の密度 0〜1（東京・大阪の都心で1、地方の町で0.1前後）・起伏 0〜1・海の向き
  const landAt = (lat, lon, beta) => {
    const n = stationsNear(lat, lon, 6); let metro = 0, elev = false;
    for (const [mla, mlo, r, ev] of METROS) { const d = Math.hypot((lat - mla) * 111, (lon - mlo) * 111 * Math.cos(lat * Math.PI / 180)), v = Math.max(0, Math.min(1, 1.15 * (1 - d / r))); if (v > metro) metro = v; if (ev && v > 0.62) elev = true; }
    const urban = Math.max(metro, 0.6 * Math.max(0, Math.min(1, (n - 4) / 14)));
    let lo = 1e9, hi = -1e9; for (let k = 0; k < 8; k++) for (const d of [3, 7]) { const [la, lo2] = llAt(lat, lon, k * 45, d), t = topoAt(la, lo2); if (t.sea || t.lake) continue; lo = Math.min(lo, t.e); hi = Math.max(hi, t.e); }
    const e0 = topoAt(lat, lon).e; if (lo > hi) { lo = hi = e0; }
    const hilly = Math.max(0, Math.min(1, (hi - lo) / 250));
    const sea = {}; for (const sd of [-1, 1]) { let q = 0; for (const d of [0.8, 1.6, 3]) { const [la, lo2] = llAt(lat, lon, beta + sd * 90, d); if (topoAt(la, lo2).sea) q++; } sea[sd] = urban < 0.55 && q >= 2; } // +z（sd=1）は +x の右手（北から時計まわりに +90°）
    return { n, urban, hilly, sea, elev };
  };
  // 山なみの高さ（場面の高さ）を本物の標高から。角度 a（場面の x→z の向き）は 北から β+a の方角。near=近い尾根（2.5〜15km）
  const skyline = (lat, lon, beta, urban, near) => {
    const vK = FUJI.rel(lat, lon).d < 60 ? 1.1 : 1.8; // v15.78f164 富士山のまわりでは、ほかの山を高く見せない（愛鷹山が富士山より高く見えた）
    const N = 240, H = new Float32Array(N + 1), e0 = topoAt(lat, lon).e, D = near ? [2.5, 4, 6, 9, 12, 15] : [12, 16, 21, 27, 34, 42, 52, 63, 75];
    for (let i = 0; i <= N; i++) { let best = 0, seaN = 0; for (const d of D) { const [la, lo] = llAt(lat, lon, beta + (i / N) * 360, d), t = topoAt(la, lo); if (t.sea || t.lake) seaN++; const th = (FUJI.low(la, lo, t.e, e0) - e0 - 15) / (d * 1000); if (th > best) best = th; } H[i] = seaN >= D.length - (near ? 1 : 2) && best < 0.002 ? -1.4 : Math.max(0, best * 175 * vK - urban * 6); }
    const S = Float32Array.from(H); for (let i = 0; i <= N; i++) { const a = H[(i + N - 1) % N], b = H[(i + 1) % N]; S[i] = H[i] < 0 && a < 0 && b < 0 ? H[i] : (Math.max(0, a) + 2 * Math.max(0, H[i]) + Math.max(0, b)) / 4 + (H[i] < 0 ? -0.6 : 0); }
    S[N] = S[0]; return S;
  };
  // この駅の線路の向き（+x が下り列車の進む向き）を、北から時計まわりの度で
  // v15.78f167 となりの主な駅ではなく、すぐとなりの駅への向きを使う（曲がりくねった線では90度近くちがい、海や山が別の方に見えた：下灘など）
  const LBC = new Map(), LBF = new Set(), lineBearing = (stIdx, deps) => {
    if (LBC.has(stIdx)) { FLIP = LBF.has(stIdx); return LBC.get(stIdx); } const A = window.JNR_1981_ALL_STATIONS, row = A.all[stIdx], here = { lat: row[1], lon: row[2] }, ST = window.JNR_1981_DATA.stations, hub = row[5] === -1;
    const local = (to) => { const keys = hub ? [`${row[4]}|${to}`, `${to}|${row[4]}`].filter((k) => A.edgeSeq[k]) : [row[4]]; if (!keys.length) return null; const p = keys[0].split('|'); if (!p.includes(to)) return null; const e = p[1] === to ? 1 : -1, pm = hub ? (e > 0 ? 0 : 1000) : row[5];
      const q = A.edgeSeq[keys[0]].slice().sort((a, b) => (a[0] - b[0]) * e).filter((v) => (v[0] - pm) * e > 0).map((v) => A.all[v[1]]).filter((r) => r && (r[0] === to || !p.includes(r[0]))).concat([A.all[(A.hubIdx || {})[to]]]).find((r) => r && Math.hypot(r[1] - row[1], r[2] - row[2]) > 0.004); return q ? brgOf(here, { lat: q[1], lon: q[2] }) : null; };
    let out = null; for (const d of deps || []) { const nx = d.next && ST[d.next.st]; if (!nx || (nx.lat === here.lat && nx.lon === here.lon)) continue; const b0 = brgOf(here, nx); let b = local(d.next.st);
      if (b == null && !hub) { for (const to of row[4].split('|')) { const v = local(to); if (v != null && Math.cos((v - b0) * Math.PI / 180) >= 0) { b = v; break; } } } if (b == null) b = b0; else if (!hub) { const o = local(row[4].split('|').find((k) => k !== d.next.st) || ''); if (o != null) { const r = Math.PI / 180, x = Math.sin(b * r) - Math.sin(o * r), y = Math.cos(b * r) - Math.cos(o * r); if (Math.hypot(x, y) > 0.7) b = (Math.atan2(x, y) / r + 360) % 360; } } // 前後の駅の向きのまん中
      out = d.tr.dir === 'up' ? b + 180 : b; break; }
    if (out == null) { FLIP = false; return 90; }
    { const c = (window.JNR_1981_FRONT || '')[stIdx]; FLIP = !!c && c !== '.' && Math.cos((+c * 45 - (out - 90)) * Math.PI / 180) < 0; if (FLIP) { out += 180; LBF.add(stIdx); } } // 駅舎は −z がわ＝+x の左（北から時計まわりに β−90°）
    out = ((out % 360) + 360) % 360; LBC.set(stIdx, out); return out;
  };
  const REGION_LOOK = { // 壁 [色, 絵]・屋根 [色, 絵]・屋根の勾配・煙突/風除室/車寄せの出やすさ
    hokkaido: { walls: [['#e8dfc4', 'siding'], ['#cfdcc8', 'siding'], ['#d8cdb0', 'siding'], ['#e9e4d8', 'stucco'], ['#c9d6dc', 'siding']], roofs: [['#84392e', 'corrugated'], ['#5b7084', 'corrugated'], ['#4b6a54', 'corrugated'], ['#5e4538', 'corrugated']], rise: 0.55, chimney: 0.9, windbreak: 0.95, porch: 0.15, label: '北海道の駅舎（とたん屋根・風除室・ストーブの煙突）' },
    snow: { walls: [['#8b5a2b', 'siding'], ['#6e4a2e', 'siding'], ['#e9e4d8', 'stucco'], ['#d8cdb0', 'siding']], roofs: [['#78392f', 'corrugated'], ['#59666f', 'corrugated'], ['#45484c', 'kawara'], ['#4f5a44', 'corrugated']], rise: 0.5, chimney: 0.5, windbreak: 0.3, porch: 0.35, label: '雪国の駅舎（急な屋根）' },
    mild: { walls: [['#8b5a2b', 'siding'], ['#e7e5e4', 'stucco'], ['#d8cdb0', 'stucco'], ['#a16207', 'siding'], ['#6e4a2e', 'siding']], roofs: [['#45484c', 'kawara'], ['#6e4636', 'kawara'], ['#55585c', 'kawara'], ['#78392f', 'corrugated'], ['#59666f', 'corrugated']], rise: 0.38, chimney: 0.05, windbreak: 0, porch: 0.45, label: '瓦屋根の木造駅舎' },
    south: { walls: [['#e7e5e4', 'stucco'], ['#efe8d8', 'stucco'], ['#8b5a2b', 'siding'], ['#d8cdb0', 'stucco']], roofs: [['#45484c', 'kawara'], ['#55585c', 'kawara'], ['#45484c', 'kawara'], ['#80503a', 'kawara']], rise: 0.32, chimney: 0, windbreak: 0, porch: 0.4, label: '南国の駅舎（ゆるい瓦屋根・白壁）' },
  };
  // 史実の駅舎（1981年に建っていたもの）。形の特徴をとらえた再現で、細部は推定
  const LANDMARKS = (window.__SW_DATA || {}).LANDMARKS || {};;
  const landmarkOf = (name, lat) => { const m = LANDMARKS[name]; return m && (!m.lat || Math.abs(m.lat - lat) < 1) ? m : null; };
  const stationLook = (name, lat, lon, type) => {
    const h = hashName(name), pick = (a, k) => a[(h >>> k) % a.length], ch = (k) => ((h >>> k) & 255) / 255;
    const rg = regionOf(lat, lon), R0 = REGION_LOOK[rg], LM = landmarkOf(name, lat);
    const lk = { region: rg, seed: h, wall: pick(R0.walls, 3), roof: ST_ROOF[name] ? [ST_ROOF[name], 'corrugated'] : pick(stRoofs(rg, lat, lon) || R0.roofs, 7), kind: ch(11) < 0.6 ? 'gable' : 'hip', axis: 'x', rise: R0.rise * (0.9 + ch(13) * 0.25), over: 0.7,
      chimney: ch(15) < R0.chimney, windbreak: ch(17) < R0.windbreak, porch: ch(19) < R0.porch, palm: rg === 'south' && lat < 32.9 && ch(21) < 0.6, pine: rg === 'mild' && ch(23) < 0.35,
      H: 4.0 + ch(5) * 0.8, annex: ch(27) < 0.55 ? (ch(29) < 0.5 ? -1 : 1) : 0, label: R0.label, small: type === 'small' };
    if (type === 'small' && !LM && !NOROAD.has(name) && (hashName(`${name}|kamotsu`) >>> 7) % 100 < 62) lk.office = 6.4 + (h >>> 8) % 3 * 0.9; // v15.78f198 駅員のいる小さな駅：待合室のとなりに事務室がつく（どの駅かは作ったもの。貨物の荷さばき場がある駅は必ずこちら）
    if (type === 'small' && !LM && !NOROAD.has(name) && Q() && (name === '宇美' || (lk.office && !lk.windbreak && rg !== 'hokkaido' && rg !== 'snow' && (hashName(`${name}|block`) >>> 5) % 100 < 14))) Object.assign(lk, { blk: true, blkV: name === '宇美' ? 0 : 1 + (hashName(`${name}|block`) >>> 12) % 3, office: lk.office || 7.3, wall: ['#a3a298', 'stucco'], roof: ['#5b6054', 'corrugated'], kind: 'gable', chimney: false }); // f213 ブロック造りの平たい屋根の駅舎（宇美のほかは、どの駅かは作ったもの）
    if (type === 'medium' && !LM && Q() && window.__SW_ITA && (name === '高砂' || (rg !== 'hokkaido' && rg !== 'snow' && (hashName(`${name}|ita`) >>> 5) % 100 < 12))) { const v = name === '高砂' ? 0 : 1 + (hashName(`${name}|ita`) >>> 13) % 3; Object.assign(lk, { ita: true, itaV: v, wall: [['#5d6c63', '#b7ae95', '#7a6152', '#8c979c'][v], 'siding'], rise: 0.2, kind: 'gable', porch: false, windbreak: false, chimney: false, over: 0.7 }); } // f222 金属板ばりの正面（高砂のほかは、どの駅かは作ったもの）
    if (type === 'large') { lk.wall = pick([['#cfc8bb', 'stucco'], ['#d6d3c4', 'stucco'], ['#b8b0a2', 'stucco'], ['#e2ddd0', 'stucco'], ['#c9c2b0', 'stucco']], 3); lk.kind = 'flat'; lk.bigVar = h % 3; lk.annex = 0; lk.label = ['鉄筋コンクリートの駅ビル（民衆駅）', '時計の塔屋がある駅ビル', '3階建ての駅ビル（民衆駅）'][lk.bigVar]; }
    if (LM) { const mod = !!LM.modern, nF = LM.floors || 1;
      Object.assign(lk, { wall: LM.wall, roof: LM.roof || ['#9ca3af', 'stucco'], kind: mod ? 'flat' : LM.kind, axis: LM.axis || 'x', rise: LM.rise || 0.4, over: LM.over || 0.7, H: LM.H || (mod ? 3.6 + (nF - 1) * 3.3 + 0.6 : 4.6), chimney: false, windbreak: false, porch: !!LM.porch, annex: 0, bigVar: 0, palm: lk.palm, landmark: LM, label: LM.note }); }
    return lk;
  };
  // 屋根の形（軒の高さ y=0）。gable 切妻・hip 寄棟・pyramid 方形・irimoya 入母屋（寄棟＋上に小さな切妻）。裏からも見えるよう両面
  // v15.78f123 はざ掛けの稲束：竿から両がわへ開いた2枚の面に、束の絵をはる（10束で2.8m）
  // v15.78f210 1971年の写真（Commons の 71-1409a Japan 1971）の形に：上下2段の束、丸くふくらんだ背、長くつき出た丸太の柱と、ななめのつっかい
  const HZG = {};
  // v15.78f428 掛け方の地方差：手本は西村・牧野「稲架の分布とその意義」（人文地理11-4、1959年）の要旨（東北北部は杭掛け、日本海側の豪雪地帯は背の高い稲架）と、Commons の Inagi2005-9.jpg（2005年の杭掛け）。段の数・さかいの線は作ったもの
  //   0＝杭に積む、4＝4段、2＝2段、1＝1段
  const hasaKd = (v) => { const la = SNOW_LAT || 35, lo = SNOW_LON || 135; return la > 38.2 && la < 41.6 ? 0 : la > 34.9 && /snow/.test(regionOf(la, lo)) ? 4 : v % 3 === 1 ? 1 : 2; };
  const hasaTone = (t, hid) => { const top = Math.max(0, Math.min(1, (t - 0.45) / 0.5)), k = hid ? 0.62 + 0.38 * Math.min(1, (1 - t) * 1.7) : 1.02; return [k * (1 - 0.05 * top), k * (1 + 0.03 * top), k * (1 - 0.06 * top)]; };
  const hasaBuf = (F) => { const P = [], N = [], U = [], C = []; F((a, b, c) => { for (const q of [a, b, c]) { P.push(q[0], q[1], q[2]); N.push(q[3], q[4], q[5]); U.push(q[6], q[7]); const k = hasaTone(q[7], q[8]); C.push(k[0] * q[9], k[1] * q[9], k[2] * q[9]); } }); const g = new T.BufferGeometry(); for (const [q, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(q, new T.BufferAttribute(new Float32Array(A), c)); g.userData.cached = true; return g; };
  const hasaY = (kd) => kd === 1 ? [1.25] : kd === 4 ? [0.95, 1.72, 2.49, 3.26] : [1.0, 1.86];
  const hasaGeo = (len, v, kd) => { const key = `${len}|${v}|${kd}|${LIGHT()}`; if (HZG[key]) return HZG[key]; const L = len / 2, hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233 + v * 3.7) * 43758.5453; return q - Math.floor(q); }, n = Math.round(len / (LIGHT() ? 0.6 : 0.28)), Y = hasaY(kd);
    // 断面：[z, 棹からの高さ, 絵の縦, 法線y, 法線z]。束（28cm）ごとに、まん中がふくらみ、となりとの間がくぼむ
    const S = [[0.0, 0.10, 0.995, 1, 0.05], [0.12, 0.06, 0.93, 0.8, 0.6], [0.21, -0.12, 0.80, 0.35, 0.94], [0.27, -0.5, 0.45, 0.15, 0.99], [0.31, -0.96, 0, 0.05, 1]];
    return (HZG[key] = hasaBuf((tri) => Y.forEach((y0, ti) => { const hid = ti < Y.length - 1, k = hid ? 0.9 : 1, u0 = ti * 1.3;
      for (const sd of [-1, 1]) for (let i = 0; i < n * 2; i++) { const at = (m, [z, y, w, ny, nz], r) => { const b = Math.floor(m / 2), md = m % 2, h1 = hs(b, sd * 3 + y0), hz = md ? 1.0 + h1 * 0.4 : 0.8 + 0.18 * hs(m, 15 + y0), x = -L + len * m / (n * 2), gx = md ? 0 : 0.55 * (m % 4 ? 1 : -1); return [x + (md ? (h1 - 0.5) * 0.09 * r : 0), y0 + y * (y < 0 ? 0.9 + hs(b, 7 + y0) * 0.16 : md ? 1.2 + h1 * 0.5 : 0.4) + (hs(b, 9 + y0) - 0.5) * 0.05, sd * z * k * hz, gx, ny + 0.15, sd * nz, u0 + x / 2.8, w, hid, (0.88 + 0.24 * hs(b, 12 + y0 + sd)) * (md ? 1.04 : 0.84)]; };
        for (let r = 0; r < S.length - 1; r++) { const a = at(i, S[r + 1], r + 1), b = at(i + 1, S[r + 1], r + 1), c = at(i + 1, S[r], r), d = at(i, S[r], r); tri(a, b, c); tri(a, c, d); } }
      for (const e of [-1, 1]) for (let r = 0; r < S.length - 1; r++) { const at = (sd, q) => [e * (L + q[0] * 0.3), y0 + q[1], sd * q[0] * k * 0.8, e, 0.15, 0, u0 + sd * q[0] / 2.8, q[2], hid, 0.95]; const a = at(-1, S[r + 1]), b = at(1, S[r + 1]), c = at(1, S[r]), d = at(-1, S[r]); tri(a, b, c); tri(a, c, d); } }))); };
  // 杭掛け：1.7mおきの杭に、束を十字にずらしながら積み、いちばん上に束をかぶせる
  const kuiXs = (len) => { const n = Math.max(3, Math.round(len / 1.7)); return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 1.7); };
  const kuiGeo = (len, v) => { const key = `k${len}|${v}|${LIGHT()}`; if (HZG[key]) return HZG[key]; const hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233 + v * 3.7) * 43758.5453; return q - Math.floor(q); };
    return (HZG[key] = hasaBuf((tri) => kuiXs(len).forEach((x0, ki) => { const M = LIGHT() ? 7 : 12, LY = [0.62, 0.92, 1.22, 1.52, 1.78], tn = 0.9 + 0.2 * hs(ki, 40), lean = (hs(ki, 41) - 0.5) * 0.1;
      LY.forEach((y0, j) => { const last = j === LY.length - 1, S = last ? [[0.03, 0.18, 0.995], [0.16, 0.04, 0.85], [0.3, -0.2, 0.5], [0.36, -0.5, 0]] : [[0.06, 0.08, 0.99], [0.27, 0.05, 0.86], [0.38, -0.14, 0.6], [0.41, -0.56, 0]], ph = j * 0.7 + hs(ki, j) * 0.6;
        const at = (m, q, r) => { const mm = m % M, a = m / M * 6.2832, big = 1 + 0.2 * Math.cos(2 * (a - ph)) /* 十字にずらして積むので、段ごとに長い向きが変わる */, w = q[0] * (big + (hs(mm, ki * 9 + j) - 0.5) * 0.16), c = Math.cos(a), sn = Math.sin(a); return [x0 + c * w + lean * (y0 + q[1]), y0 + q[1] * (1 + (r === S.length - 1 ? (hs(mm, 20 + j + ki) - 0.5) * 0.35 : 0)), sn * w, c * 0.9, r ? 0.25 : 0.9, sn * 0.9, j * 0.37 + ki * 0.21 + m / M * 0.93, q[2], !last, tn * (0.86 + 0.26 * hs(mm, 30 + j + ki))]; };
        for (let m = 0; m < M; m++) for (let r = 0; r < S.length - 1; r++) { const a = at(m, S[r + 1], r + 1), b = at(m + 1, S[r + 1], r + 1), c = at(m + 1, S[r], r), d = at(m, S[r], r); tri(a, c, b); tri(a, d, c); } }); }))); };
  const hasaPole = (len, v, kd) => G(`hasaP${len}|${v}|${kd}`, () => { const Q = PORT.mesher(), L = len / 2, hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233 + v * 5.1) * 43758.5453; return q - Math.floor(q); }, n = Math.max(2, Math.round(len / 3)), C = ['#8f8169', '#9c8c70', '#7f725d'];
    if (!kd) { kuiXs(len).forEach((x, i) => { Q.bar([x, -0.3, 0], [x + (hs(i, 3) - 0.5) * 0.08, 2.1 + hs(i, 2) * 0.25, 0], 0.034, C[i % 3]); Q.quad([x - 0.5, 0.03, 0.5], [x + 0.5, 0.03, 0.45], [x + 0.45, 0.03, -0.5], [x - 0.45, 0.03, -0.45], '#6a5a34'); }); return Q.done(); }
    const Y = hasaY(kd), top = Y[Y.length - 1];
    for (let i = 0; i <= n; i++) { const x = -L + 0.15 + (len - 0.3) * i / n, c = C[i % 3], s = (i + v) % 2 ? 1 : -1, t = top + 0.4 + hs(i, 2) * 0.6; Q.bar([x, -0.3, 0], [x + (hs(i, 3) - 0.5) * 0.12, t, (hs(i, 4) - 0.5) * 0.1], 0.045, c); Q.bar([x + 0.3 + hs(i, 5) * 0.25, -0.2, s * (0.45 + top * 0.24 + hs(i, 6) * 0.2)], [x - 0.12, top + 0.75 + hs(i, 7) * 0.4, s * 0.05], 0.036, C[(i + 1) % 3]); }
    for (let i = 0; i < n * 3; i++) { const u = (len + 0.5) / (n * 3), x = -L - 0.25 + i * u, a = 0.42 + hs(i, 11) * 0.3, b = 0.42 + hs(i + 1, 11) * 0.3; Q.quad([x, 0.03, a], [x + u, 0.03, b], [x + u, 0.03, -a], [x, 0.03, -b], ['#6a5a34', '#5f5130', '#75643b'][i % 3]); } // 足もとの陰と、落ちたわら
    for (const y of Y) Q.bar([-L - 0.25, y, 0], [L + 0.25, y, 0], 0.032, '#85775e'); return Q.done(); });
  // x,z＝まん中、y＝田の面
  const hasaPut = (add, x, y, z, len, v, rot) => { const l = Math.max(4, Math.round(len)), kd = hasaKd(v); for (const o2 of kd ? [0] : [-1.6, 1.6]) for (const [g, m] of [[kd ? hasaGeo(l, v, kd) : kuiGeo(l, v + (o2 > 0 ? 3 : 0)), hasaMat()], [hasaPole(l, kd ? v : v + (o2 > 0 ? 3 : 0), kd), rideMats().vc]]) { const o = new T.Mesh(g, m); o.position.set(x + Math.sin(rot) * o2, y, z + Math.cos(rot) * o2); o.rotation.y = rot; o.castShadow = o.receiveShadow = true; o.userData.lx = o.position.x; o.userData.lz = o.position.z; add(o); } };
  const hasaMat = () => { if (matCache.hasa) return matCache.hasa; let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, W = 1024, H = 384, n = 10, bw = W / n;
    const tx = canvasTex(W, H, (q) => { q.clearRect(0, 0, W, H); q.lineCap = 'round'; const L = Array.from({ length: n }, () => [0.84 + rn() * 0.14, 0.92 + rn() * 0.16, (rn() - 0.5) * 0.4]); // 束ごとの長さ・明るさ・かたむき
      const ln = (x0, y0, x1, y1, w, c) => { for (const o of [-W, 0, W]) { if (Math.max(x0, x1) + o < -40 || Math.min(x0, x1) + o > W + 40) continue; q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.moveTo(x0 + o, y0); q.quadraticCurveTo(x0 + o, (y0 + y1) / 2, x1 + o, y1); q.stroke(); } };
      for (let b = 0; b < n; b++) { q.fillStyle = 'hsl(38,36%,24%)'; for (let y = 0; y < H * L[b][0] * 0.86; y += 6) q.fillRect(b * bw - 2, y, bw + 4, 7); } // 下地（束のすき間から向こうが見えた）
      // 上から：青みの残る茎と葉、その下に、たれた穂
      for (let i = 0; i < 2600; i++) { const b = Math.floor(rn() * n), [le, tone, tl] = L[b], a = rn() * 2 - 1, f = i / 2600, x0 = (b + 0.5 + a * 0.5) * bw, x1 = x0 + (a * 0.18 + tl * 0.3 + (rn() - 0.5) * 0.45) * bw; ln(x0, -4, x1, H * le * (0.7 + rn() * 0.26), 1.6 + rn() * 2.2, `hsl(${41 + rn() * 13},${30 + rn() * 14}%,${(23 + f * 26) * tone}%)`); }
      for (let i = 0; i < 1500; i++) { const b = Math.floor(rn() * n), [le, tone, tl] = L[b], f = i / 1500, x0 = (b + rn()) * bw, y0 = H * (0.24 + rn() * 0.5), l = H * (0.13 + rn() * 0.13), y1 = Math.min(H * le * (0.92 + rn() * 0.12), y0 + l), dx = (rn() - 0.5 + tl) * 12; if (y1 - y0 < 16) continue; const c = `hsl(${36 + rn() * 6},${40 + rn() * 12}%,${(26 + f * 25 + rn() * 6) * tone}%)`, k = Math.floor((y1 - y0) / 5); for (let t = 0; t < k; t++) { const g = t / k; ln(x0 + dx * g + (t % 2 ? 2 : -2), y0 + (y1 - y0) * g, x0 + dx * g + (t % 2 ? 3 : -3), y0 + (y1 - y0) * g + 4, 3.2 - g, c); } } });
    tx.wrapS = 1000; tx.anisotropy = 8; return (matCache.hasa = upLit(new T.MeshStandardMaterial({ map: tx, vertexColors: true, alphaTest: 0.45, roughness: 0.95, side: 2 }))); };
  // v15.78f123 田のあぜ：上が細く、すそが広い土手。上の面が y=0、長さは x の向き
  const AZG = {};
  // v15.78f279 定規で切った角材に見えたので、肩を丸くし、高さとはばを少しゆらがせ、両はしはなだらかに下げる
  const azW = (x, k) => Math.sin(x * 0.83 + k * 2.1) * 0.5 + Math.sin(x * 2.17 + k * 4.7) * 0.3 + Math.sin(x * 0.31 + k) * 0.2;
  const azP = (x) => { const h = 1.5, t = -0.035 + 0.035 * azW(x, 1), a = 0.13 + 0.03 * azW(x, 2); return [[a, t], [a + 0.13 + 0.03 * azW(x, 5), t - 0.075], [0.52 + 0.06 * azW(x, 3), -0.33 + 0.05 * azW(x, 4)], [0.17 + h * 0.95, -h]]; };
  const azeGeo = (len) => { if (AZG[len]) return AZG[len]; const L = len / 2, n = Math.max(1, Math.round(len / 1.6)), P = [], N = [], U = [], I = [], m = 8;
    for (let i = 0; i <= n; i++) { const x = -L + len * i / n, q = azP(x), R = [[-q[3][0], q[3][1]], [-q[2][0], q[2][1]], [-q[1][0], q[1][1]], [-q[0][0], q[0][1]], q[0], q[1], q[2], q[3]]; let v = R[0][0];
      for (let j = 0; j < m; j++) { const a = R[Math.max(0, j - 1)], b = R[Math.min(m - 1, j + 1)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy); if (j) v += Math.hypot(R[j][0] - R[j - 1][0], R[j][1] - R[j - 1][1]); P.push(x, R[j][1], R[j][0]); N.push(0, dz / l, -dy / l); U.push(x, v); }
      if (i) for (let j = 0; j < m - 1; j++) { const b = i * m + j, a = b - m; I.push(a, a + 1, b + 1, a, b + 1, b); } }
    for (const e of [0, n]) { const k = P.length / 3, o = e * m, sx = e ? 1 : -1; // はしは、土手がなだらかに下って終わる形（切り口が三角の板に見えた）
      for (const [dx, f, w] of [[0, 0, 1], [0.35, 0.3, 0.86], [1.05, 1, 0.4]]) for (let j = 0; j < m; j++) { const y = P[(o + j) * 3 + 1], z = P[(o + j) * 3 + 2]; P.push(P[o * 3] + sx * dx, y + (-1.5 - y) * f, z * w); const q = (o + j) * 3; N.push(N[q], N[q + 1], N[q + 2]); /* 明るさは土手の横の面と同じに（つぎ目に明るい線が出た） */ U.push(P[o * 3] + sx * dx * 1.4, z); }
      for (let r = 0; r < 2; r++) for (let j = 0; j < m - 1; j++) { const a = k + r * m + j, b = a + m; if (e) I.push(a, a + 1, b + 1, a, b + 1, b); else I.push(a, b + 1, a + 1, a, b, b + 1); } }
    const g = new T.BufferGeometry(); for (const [k, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A), c)); g.setIndex(I); g.userData.cached = true; return (AZG[len] = g); };
  // あぜの肩と斜面にはえる短い草の株（窓の近くのあぜだけ）
  const azeTM = (M) => M.turfZ || (M.turfZ = ((b) => { const f = b.clone(); f.onBeforeCompile = b.onBeforeCompile; f.customProgramCacheKey = b.customProgramCacheKey; (window.__SW_WIREM = window.__SW_WIREM || new Set()).add(f); /* 低い草は水にうつさない（田ごとの高さのちがいで、点々と浮いた） */ return f; })(M.trees.turf)); // 木の材質のままだと、家にかかる木を動かす処理にまきこまれる
  const AZT = {}, azeTuft = (len) => { if (AZT[len]) return AZT[len]; const P = [], N = [], U = [], I = [], h = (k) => Math.abs(Math.sin(k * 78.233 + len * 3.7) * 43758.5453) % 1, n = Math.round(len * 7.5);
    for (let k = 0; k < n; k++) { const x = (h(k + 1) - 0.5) * (len - 0.3), c = 0.5 + 0.5 * azW(x * 0.6, 7); if (h(k + 301) > 0.25 + 0.75 * c) continue; const q = azP(x), s = h(k + 601) < 0.5 ? -1 : 1, t = Math.pow(h(k + 901), 1.8), z = s * (t < 0.45 ? q[0][0] + (q[1][0] - q[0][0]) * t / 0.45 : q[1][0] + (q[2][0] - q[1][0]) * (t - 0.45) / 0.55), y = t < 0.45 ? q[0][1] + (q[1][1] - q[0][1]) * t / 0.45 : q[1][1] + (q[2][1] - q[1][1]) * (t - 0.45) / 0.55, w = 0.3 + h(k + 1201) * 0.4, hh = 0.1 + 0.27 * h(k + 1501) * (0.35 + 0.65 * c), r = h(k + 1801) * 3.14, vt = h(k + 2101) < 0.5 ? 0 : 1;
      for (let j = 0; j < 2; j++) { const ax = Math.cos(r + j * 1.571) * w / 2, az = Math.sin(r + j * 1.571) * w / 2, o = P.length / 3; for (const [e, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x + ax * e, y - 0.1 + v * (hh + 0.1), z + az * e); N.push(0, 0.93 - 0.35 * t, s * (0.3 + 0.55 * t)); /* 土手の面と同じ明るさに（日かげの土手で草だけ明るく浮いた） */ U.push((vt + (e + 1) / 2) / 2, v); } I.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); } }
    const g = new T.BufferGeometry(); for (const [k, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A), c)); g.setIndex(I); g.userData.cached = true; return (AZT[len] = g); };
  // v15.78f290 線路ぎわの土手のすそ：砂利や土の上へ、まばらに広がる草（さかいが定規で引いた直線に見えた）
  const AZE2 = {}, azeToe = (len, sd) => { const key = len + '|' + sd; if (AZE2[key]) return AZE2[key]; const P = [], N = [], U = [], I = [], C = [], h = (k) => Math.abs(Math.sin(k * 57.31 + len * 3.7 + sd * 11.9) * 43758.5453) % 1, n = Math.round(len * 22);
    for (let k = 0; k < n; k++) { const x = (h(k + 1) - 0.5) * len, c = 0.5 + 0.5 * azW(x * 0.8 + sd * 5, 3), z = (h(k + 301) + h(k + 601) - 1) * (0.28 + 0.62 * c * c); if (h(k + 901) > 0.3 + 0.7 * c) continue; const sz = 0.45 + 0.75 * Math.pow(h(k + 2401), 1.5), dr = h(k + 2701), br = 1.0 + 0.45 * h(k + 3001), TC = [br * (1 + 0.32 * dr * dr), br * (1 + 0.04 * dr), br * (1 - 0.2 * dr)], w = (0.2 + h(k + 1201) * 0.3) * sz, hh = (0.2 + 0.28 * h(k + 1501) * c) * sz * (h(k + 1701) > 0.94 ? 1.9 : 1), r = h(k + 1801) * 3.14, vt = h(k + 2101) < 0.5 ? 0 : 1;
      for (let j = 0; j < 2; j++) { const ax = Math.cos(r + j * 1.571) * w / 2, az = Math.sin(r + j * 1.571) * w / 2, o = P.length / 3; for (const [e, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x + ax * e, -0.05 + v * (hh + 0.05), z + az * e); N.push(0, 1, 0); U.push((vt + (e + 1) / 2) / 2, v); const q = v ? 1 : 0.6; C.push(TC[0] * q, TC[1] * q, TC[2] * q); } I.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); } }
    const g = new T.BufferGeometry(); for (const [k, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['tint', C, 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A), c)); g.setIndex(I); g.userData.cached = true; return (AZE2[key] = g); };
  const roofGeo = (kind, w, d, rise, over) => {
    const W = w / 2 + over, D = d / 2 + over, P0 = [], U0 = [], P1 = [], U1 = []; let P = P0, U = U0; const T3 = (a, b, c) => { P.push(...a, ...b, ...c, ...a, ...c, ...b); // v15.78f122 瓦とトタンの筋を、面ごとに棟から軒へまっすぐ（前は横＋奥で計算していて、どの屋根もななめの筋だった）
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0], nh = Math.hypot(nx, nz), k = nh > 1e-6 ? Math.hypot(nh, ny) / nh : 1, hx = nh > 1e-6 ? Math.abs(nz / nh) : 1, hz = nh > 1e-6 ? -Math.sign(nz || 1) * nx / nh : 0;
      const uv = (q) => [q[0] * hx + q[2] * hz, q[1] * k]; U.push(...uv(a), ...uv(b), ...uv(c), ...uv(a), ...uv(c), ...uv(b)); };
    const Q4 = (a, b, c, e) => { T3(a, b, c); T3(a, c, e); };
    if (kind === 'gable') {
      Q4([-W, 0, -D], [W, 0, -D], [W, rise, 0], [-W, rise, 0]); Q4([W, 0, D], [-W, 0, D], [-W, rise, 0], [W, rise, 0]);
      const e = rise * over / D; P = P1; U = U1; for (const x of [-w / 2, w / 2]) T3([x, e - 0.05, -d / 2], [x, e - 0.05, d / 2], [x, rise - 0.05, 0]); P = P0; U = U0; // 妻の三角は壁の色
    } else {
      const r = kind === 'pyramid' ? 0 : Math.max(0, W - D);
      Q4([-W, 0, -D], [W, 0, -D], [r, rise, 0], [-r, rise, 0]); Q4([W, 0, D], [-W, 0, D], [-r, rise, 0], [r, rise, 0]);
      T3([-W, 0, D], [-W, 0, -D], [-r, rise, 0]); T3([W, 0, -D], [W, 0, D], [r, rise, 0]);
      if (kind === 'irimoya') { const y0 = rise * 0.55, w2 = r * 2 + D * 0.86, d2 = D * 0.9, r2 = rise * 0.5; // 上の切妻（妻の三角を壁色でなく屋根色で）
        Q4([-w2 / 2, y0, -d2 / 2], [w2 / 2, y0, -d2 / 2], [w2 / 2, y0 + r2, 0], [-w2 / 2, y0 + r2, 0]); Q4([w2 / 2, y0, d2 / 2], [-w2 / 2, y0, d2 / 2], [-w2 / 2, y0 + r2, 0], [w2 / 2, y0 + r2, 0]);
        for (const x of [-w2 / 2, w2 / 2]) T3([x, y0, -d2 / 2], [x, y0, d2 / 2], [x, y0 + r2, 0]); }
    }
    const mk = (A, B) => { if (!A.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(A), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(B), 2)); g.computeVertexNormals(); return g; };
    return { roof: mk(P0, U0), ends: mk(P1, U1) };
  };
  // 屋根を置く。y＝壁の上端。軒が壁より下がる分だけ下げる。axis 'z' は妻（三角）を正面に向ける
  // v15.78f277 雪の深い地方：かわらやトタンの屋根に、厚みのある雪をのせる（かわらのすじが見えて、灰色の屋根に見えた）。屋根の形ごとに1回だけ作り、使い回す
  const capGeo = (g0) => { if (g0.userData.cap !== undefined) return g0.userData.cap; const p = g0.attributes.position, ix = g0.index ? g0.index.array : null, n = ix ? ix.length : p.count, V = (k) => { const i = ix ? ix[k] : k; return [p.getX(i), p.getY(i), p.getZ(i)]; }, P = [], N = [], U = [], C = [], E = new Map(), K = (a) => a.map((q) => Math.round(q * 50)).join(','), th = 0.4;
    const tri = (a, b, c, m) => { for (const q of [a, b, c]) { P.push(...q); N.push(...m); U.push(q[0], q[2]); C.push(1, 1.02, 1.06); } }, up = (q) => [q[0], q[1] + th, q[2]];
    for (let k = 0; k < n; k += 3) { const a = V(k), b = V(k + 1), c = V(k + 2), u = b.map((q, i) => q - a[i]), w = c.map((q, i) => q - a[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m); if (l < 1e-5 || m[1] / l < 0.58) continue; const nn = m.map((q) => q / l); tri(up(a), up(b), up(c), nn); for (const [e, f] of [[a, b], [b, c], [c, a]]) { const r = `${K(f)}|${K(e)}`; if (E.has(r)) E.delete(r); else E.set(`${K(e)}|${K(f)}`, [e, f]); } }
    if (!P.length) return (g0.userData.cap = null);
    for (const [a, b] of E.values()) { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); if (l < 0.02) continue; const m = [dz / l, 0, -dx / l]; tri(a, b, up(b), m); tri(a, up(b), up(a), m); }
    const g = new T.BufferGeometry(); for (const [k, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A), c)); return (g0.userData.cap = g); };
  const snowCaps = (root, M) => { const L = []; root.traverse((o) => { if (o.isMesh && (o.material === M.roofK || o.material === M.roofC) && o.geometry && !o.geometry.parameters) L.push(o); }); for (const o of L) { const g = capGeo(o.geometry); if (!g) continue; const m = new T.Mesh(g, M.snow || M.vc); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.receiveShadow = true; o.parent.add(m); m.updateMatrixWorld(true); } };
  const putRoof = (scene, lk, w, d, x, y, z, roofM, wallM) => {
    const ax = lk.axis === 'z', ww = ax ? d : w, dd = ax ? w : d, rise = Math.min(dd * lk.rise, 9), D = dd / 2 + lk.over;
    const G2 = roofGeo(lk.kind, ww, dd, rise, lk.over), y0 = y - rise * lk.over / (lk.kind === 'pyramid' ? Math.max(D, ww / 2 + lk.over) : D);
    for (const [g, mm] of [[G2.roof, roofM], [G2.ends, wallM]]) if (g) { const m = new T.Mesh(g, mm); m.position.set(x, y0 + (g === G2.roof ? 0.04 : 0), z); /* 壁の上の角が屋根の面にふれて、白い点線に見えていた */ if (ax) m.rotation.y = Math.PI / 2; scene.add(m); }
    return { rise, eave: ax ? y : y0, top: y0 + rise };
  };
  // 山なみの形を高さの列 H で作りなおす（上の段ほど高く。H<0 は海の向きで、地平線の下にしずめる）
  // v15.74k7 30m標高（Copernicus DEM）の車窓データ：線路わきの高さ（左右7点）と山なみの見上げ角
  const DEMC = {}, DEMS = {};
  const demAL = () => (window.JNR_1981_DEM && window.JNR_1981_DEM.al) || '';
  const demEdge = (key) => { if (key in DEMC) return DEMC[key]; const D = window.JNR_1981_DEM, raw = D && D.e[key]; if (!raw) return (DEMC[key] = null); const AL = demAL();
    const dec = (st) => { const out = []; let i = 0; while (i < st.length) { const v = AL.indexOf(st[i++]); let n = 0, had = false; while (i < st.length) { const c = st.charCodeAt(i); if (c < 97 || c > 122) break; n = n * 26 + c - 97; i++; had = true; } const k = had ? n + 1 : 1; for (let j = 0; j < k; j++) out.push(v); } return out; };
    return (DEMC[key] = raw.split(';').map(dec)); };
  const DEM_OFF = [20, 45, 80, 130, 200, 300, 460];
  const CANOPY = [0, 0, 0, 3, 6, 14, 5, 0, 0, 6, 6, 0, 0, 4, 0, 0]; // 土地の種類ごとの木や建物の高さのめやす（森・果樹・荒地・その他の用地）
  // v15.74k8 本物の道路（OpenStreetMap、jnr1981_roads）：100m行ごとの左右のいちばん近い並ぶ車道と、線路と交わる車道
  const RDC = {};
  const roadEdge = (key) => { if (key in RDC) return RDC[key]; const D = window.JNR_1981_ROADS, raw = D && D.e[key]; if (!raw) return (RDC[key] = null); const AL = demAL() || "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~";
    const dec = (st) => { const out = []; let i = 0; while (i < st.length) { const v = AL.indexOf(st[i++]); let n = 0, had = false; while (i < st.length) { const c = st.charCodeAt(i); if (c < 97 || c > 122) break; n = n * 26 + c - 97; i++; had = true; } const k = had ? n + 1 : 1; for (let j = 0; j < k; j++) out.push(v); } return out; };
    const x = ((D.x && D.x[key]) || '').split(' ').filter(Boolean).map((t) => ({ p: parseInt(t.slice(0, -2), 36) / 10, kind: t[t.length - 2], cls: +t[t.length - 1] }));
    return (RDC[key] = { lanes: raw.split(';').map(dec), x }); };
  // v15.74k9 ほかの線路（新幹線・私鉄・路面電車、1981年にあった物だけ）と線路の本数（jnr1981_rails、scripts/rails/make_rails.py）
  const RLC = {};
  const railEdge = (key) => { if (key in RLC) return RLC[key]; const D = window.JNR_1981_RAILS, raw = D && D.e[key]; if (!raw) return (RLC[key] = null); const AL = demAL() || "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~";
    const dec = (st) => { const out = []; let i = 0; while (i < st.length) { const v = AL.indexOf(st[i++]); let n = 0, had = false; while (i < st.length) { const c = st.charCodeAt(i); if (c < 97 || c > 122) break; n = n * 26 + c - 97; i++; had = true; } const k = had ? n + 1 : 1; for (let j = 0; j < k; j++) out.push(v); } return out; };
    const lanes = raw.split(';').map(dec), t = lanes[0], rawT = t.slice(), n = t.length; let n1 = 0, n2 = 0; for (const v of t) { if (v >= 2) n2++; else if (v === 1) n1++; }
    // 本数：OSM は複線を1本の線で描くこともあるので、区間の半分以上が2本以上なら区間ぜんぶ複線。少ないときは1.1km以上続く所だけ複線（交換駅・短い待避線は単線）
    const dbl = n1 + n2 ? n2 / (n1 + n2) >= 0.5 : null, out = new Array(n);
    for (let k = 0; k < n; k++) { if (dbl === null) { out[k] = 0; continue; } if (dbl) { out[k] = Math.max(2, t[k] || 2); continue; } let a = k, b = k; while (a > 0 && t[a - 1] >= 2) a--; while (b < n - 1 && t[b + 1] >= 2) b++; out[k] = t[k] >= 2 && b - a >= 10 ? 2 : 1; } // v15.78f93 単線区間の短い交換設備を複線とみなさない
    lanes[0] = out;
    // v15.78f93 自分の国鉄線が N05 と OSM で15〜50mずれたゴースト複線・孤立した短い高架桁を消す
    for (const [dIdx, kIdx] of [[1, 2], [3, 4]]) {
      const dA = lanes[dIdx], kA = lanes[kIdx];
      if (!dA || !kA) continue;
      for (let k = 0; k < n; k++) { if (rawT[k] === 0 && (kA[k] & 7) === 1 && dA[k] <= 10) { dA[k] = 0; kA[k] = 0; } }
      for (let k = 1; k < n - 1; k++) { if (dA[k] === 0 && kA[k - 1] >= 8 && kA[k + 1] === kA[k - 1] && Math.abs(dA[k - 1] - dA[k + 1]) <= 3) { dA[k] = dA[k - 1]; kA[k] = kA[k - 1]; } }
      for (let k = 0; k < n;) { if (kA[k] >= 8) { let e = k; while (e + 1 < n && kA[e + 1] >= 8) e++; if (e - k + 1 < 3) for (let j = k; j <= e; j++) { dA[j] = 0; kA[j] = 0; } k = e + 1; } else k++; }
    }
    const x = ((D.x && D.x[key]) || '').split(' ').filter(Boolean).map((q) => ({ p: parseInt(q.slice(0, -2), 36) / 10, kind: q[q.length - 2], cls: +q[q.length - 1] }));
    return (RLC[key] = { lanes, x, dbl }); };
  // v15.74k9 1981年に開通していた高速道路だけ（国土数値情報 N06、jnr1981_hwy）：左右の距離・種類（1 高速道路 / 2 都市高速の高架）と交差
  const HWC = {}, WTC = {}; // v15.78f102 川・湖（OSM の水面、jnr1981_water）：左右の水面までの距離・幅（5m）
  const alDec = (st) => { const AL = demAL() || "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~"; const out = []; let i = 0; while (i < st.length) { const v = AL.indexOf(st[i++]); let n = 0, had = false; while (i < st.length) { const c = st.charCodeAt(i); if (c < 97 || c > 122) break; n = n * 26 + c - 97; i++; had = true; } for (let j = 0, k = had ? n + 1 : 1; j < k; j++) out.push(v); } return out; };
  const waterEdge = (key) => { if (key in WTC) return WTC[key]; const D = window.JNR_1981_WATER, raw = D && D.e[key]; if (!raw) return (WTC[key] = null); return (WTC[key] = raw.split(';').map(alDec)); };
  const SEC = {}, seaEdge = (key) => { if (key in SEC) return SEC[key]; const D = window.JNR_1981_SEA, raw = D && D.e[key]; return (SEC[key] = raw ? raw.split(';').map(alDec) : null); }; // v15.78f114 本物の海までの距離（12m単位、左右）
  const surfMat = () => { if (matCache.surf) return matCache.surf; // v15.78f116 岸の波：寄せた泡の筋と、沖がわへ薄くちぎれる泡
    const W = 1024, H = 160, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), TAU = Math.PI * 2;
    /* v15.78f414 泡のむらを、四角い点からレースのような網目に */ const h2 = (x, y) => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); }, vn = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), e = x - i, b = y - j, u = e * e * (3 - 2 * e), v = b * b * (3 - 2 * b), m = (k) => ((k % p) + p) % p; return (h2(m(i), j) * (1 - u) + h2(m(i + 1), j) * u) * (1 - v) + (h2(m(i), j + 1) * (1 - u) + h2(m(i + 1), j + 1) * u) * v; };
    for (let x = 0; x < W; x++) { const a = x / W * TAU, w1 = 0.05 * Math.sin(a * 2 + 1) + 0.03 * Math.sin(a * 5), w2 = 0.07 * Math.sin(a * 3 + 2) + 0.04 * Math.sin(a * 7 + 1), br = 0.55 + 0.45 * Math.sin(a * 4 + 0.7) * Math.sin(a * 3);
      for (let y = 0; y < H; y++) { const v = y / (H - 1), l1 = Math.exp(-Math.pow((v - 0.42 - w1) / 0.13, 2)), l2 = Math.exp(-Math.pow((v - 0.74 - w2) / 0.06, 2)) * br, n1 = Math.abs(vn(x / W * 48, v * 14, 48) - 0.5) * 2, n2 = Math.abs(vn(x / W * 130, v * 34 + 9, 130) - 0.5) * 2, sp = 0.25 + 1.0 * Math.max(0, 1 - 1.7 * Math.min(n1, n2 + 0.12)) + 0.25 * vn(x / W * 400, v * 60 + 3, 400), k = (y * W + x) * 4;
        im.data[k] = 244; im.data[k + 1] = 247; im.data[k + 2] = 248; im.data[k + 3] = 255 * Math.min(1, (1.15 * l1 + 0.7 * l2) * sp) * Math.min(1, v * 6, (1 - v) * 6); } }
    g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.wrapT = 1001; t.flipY = false; t.anisotropy = 4;
    return (matCache.surf = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); };
  // v15.78f214 くだける波：岸と平行の、低い山の形の帯。白い所だけ見え、あいだは透ける（岸の泡の板は平らで、線路の高さからは線にもならなかった）
  const brkMat = () => { if (matCache.brk) return matCache.brk; const W = LIGHT() ? 1024 : 2048, H = LIGHT() ? 64 : 128, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), TAU = Math.PI * 2, h2 = (x, y) => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); }, vn = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), m = (k) => ((k % p) + p) % p; return (h2(m(i), j) * (1 - u) + h2(m(i + 1), j) * u) * (1 - v) + (h2(m(i), j + 1) * (1 - u) + h2(m(i + 1), j + 1) * u) * v; };
    /* v15.78f418 帯でなく、くずれた波の形に：岸がわ（v 0.1〜0.35）は巻いてくだける白い所で、ふちが不ぞろい。沖がわ（v 0.35〜1）は、波が通ったあとに残る泡の網で、だんだんほどける */
    for (let x = 0; x < W; x++) { const e = vn(x / W * 14 + 0.3, 3.1, 14) * 0.55 + vn(x / W * 37, 9.7, 37) * 0.45, len = Math.max(0, Math.min(1, (e - 0.43) / 0.16)), e2 = vn(x / W * 14 + 0.9, 3.4, 14) * 0.5 + vn(x / W * 29, 31.7, 29) * 0.5, tr = Math.max(0, Math.min(1, (e2 - 0.36) / 0.22)) * (0.35 + 0.65 * len), jag = vn(x / W * 120, 5.5, 120) * 0.6 + vn(x / W * 310, 8.5, 310) * 0.4, lo = 0.27 - 0.17 * len * (0.45 + jag), hi = 0.29 + 0.16 * len * (0.3 + 1.3 * vn(x / W * 90, 61.3, 90));
      for (let y = 0; y < H; y++) { const v = y / (H - 1), n1 = vn(x / W * 130, v * 11, 130), n2 = vn(x / W * 340, v * 27 + 40, 340), n3 = vn(x / W * 900, v * 60 + 9, 900), n = Math.max(0, Math.min(1, 0.5 + 2.1 * (n1 * 0.42 + n2 * 0.36 + n3 * 0.22 - 0.5))), k = (y * W + x) * 4;
        const mid = (lo + hi) / 2, hw = Math.max(0.02, (hi - lo) / 2), pr = 1 - Math.pow(Math.abs(v - mid) / (hw * 1.35), 1.5), body = Math.max(0, Math.min(1, (len * 1.12 * pr - 0.85 * n - 0.02) * 3.2)); /* ふちほど泡がちぎれる */
        const fr = v < 0.3 ? 0 : (v - 0.3) / 0.7, wx = x / W + 0.006 * (n1 - 0.5), r1 = 1 - Math.abs(vn(wx * 170, v * 9 + 11, 170) - 0.5) * 2, r2 = 1 - Math.abs(vn(wx * 420, v * 21 + 23, 420) - 0.5) * 2, net = v < 0.24 ? 0 : Math.max(0, Math.min(1, (tr * (1 - fr) * 1.25 - 0.55 * (1 - Math.max(r1, r2)) - 0.5 * n - 0.05) * 3.2)) * 0.62;
        const dk = Math.max(0, Math.min(1, n * 1.5 - 0.1)) * (0.55 + 0.45 * Math.max(0, Math.min(1, (mid - v) / hw + 0.6))); /* 泡のくぼみと、岸を向いた面のかげ */
        im.data[k] = 248 - 118 * dk; im.data[k + 1] = 250 - 88 * dk; im.data[k + 2] = 251 - 70 * dk; im.data[k + 3] = 255 * Math.min(1, Math.max(body, net)) * Math.min(1, v * 14, (1 - v) * 8); } }
    g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.wrapT = 1001; t.flipY = false; t.anisotropy = 4; const m = matCache.brk = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: 2 }); m.onBeforeCompile = (sh) => { sh.uniforms.sNt = NTU; sh.uniforms.sFa = SFU; sh.fragmentShader = 'uniform float sNt; uniform float sFa;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= mix( vec3( 1.0 ), vec3( 0.50, 0.61, 0.70 ), sFa ) * mix( vec3( 0.42, 0.5, 0.66 ), vec3( 1.0 ), smoothstep( 0.3, 0.7, sNt ) );\n#include <opaque_fragment>'); }; /* v15.78f417 曇りや雪の日と夜は、白波の明るさと黄みをおさえる */ m.customProgramCacheKey = () => 'brk417'; return m; };
  // 波の高さ（m）：外海・内海・季節。湾と瀬戸内はさざ波
  const surfH = (R) => { const la = SNOW_LAT, lo = SNOW_LON, inn = (R && R.seto) || (la > 35.25 && la < 35.75 && lo > 139.6 && lo < 140.15) || (la > 34.55 && la < 35.15 && lo > 136.5 && lo < 137.35) || (la > 34.2 && la < 34.75 && lo > 134.8 && lo < 135.5) || (la > 40.85 && la < 41.35 && lo > 140.6 && lo < 141.3) || (la > 32.1 && la < 33.2 && lo > 129.75 && lo < 130.75) || (la > 31.2 && la < 31.8 && lo > 130.5 && lo < 130.85); if (inn) return 0.14;
    const jp = (la > 35.3 && lo < 137.4) || (la > 36.8 && lo < 139.3) || (la > 38 && lo < 140.35) || (la > 33.3 && lo < 132.8) || (la > 42.9 && lo < 141.9), ok = la > 43.6 && lo > 142.4; if (ok) return SEASON === 'winter' ? 0.25 : 0.5; return jp ? (SEASON === 'winter' ? 1.15 : SEASON === 'autumn' ? 0.6 : 0.24) : la > 42 && lo < 141.1 ? 0.35 : SEASON === 'summer' ? 0.65 : 0.8; };
  // 浜の砂の色：1974〜78年の空中写真の明るさの順と、日高幌別の1978年の写真から（暗い灰色＝火山や山の川の砂、白っぽい＝花こう岩の砂）
  const sandHex = (R) => { const la = SNOW_LAT, lo = SNOW_LON; if (la > 41.35) return la < 43.4 && lo > 141 && !(la > 42.9 && lo < 141.9) ? '#77716a' : la < 42.75 && lo < 141.1 ? '#736d63' : la > 43.6 && lo > 142.4 ? '#958d7e' : '#a99d86'; if (la > 34.55 && la < 35.36 && lo > 138.1 && lo < 139.65) return '#8f8a80'; if (la > 33.5 && la < 34.05 && lo > 135.85 && lo < 136.35) return '#a7a398'; if ((R && R.seto) || lo < 132.9 && la > 33.3) return '#d2c6ab'; if (la > 35.3 && lo < 136) return '#cdbf9f'; if (la > 36 && lo < 138.9) return '#b0a68f'; return '#b9ae96'; };
  // v15.78f416 本物の海岸線（12mきざみ）から、行ごとの浜の始まり a と幅 b。土地のます（12・90・175mの3段）だけだと、岸が折れ線のように大きく角ばっていた。
  // 行の列 rows の k 番目。海のますが3行続くのに本物の海岸線がずっと先の所は、1981年より後の埋め立てとみて使わない。
  const coM = new WeakMap(), coRow = (rows, k, rs) => { const r = rows[k]; if (!r || r.length < 45) return null; let m = coM.get(r); if (!m) coM.set(r, m = {}); const key = rs ? 'r' : 'l'; if (key in m) return m[key]; const j0 = rs ? 4 : 1, B = [12, 90, 175], D = seaD(r, rs);
    const f15 = (q) => { for (let j = 0; j < 3; j++) if (q[j0 + j] === 15) return j; return -1; }, far = (q) => { if (!q) return true; const j = f15(q); return j >= 0 && seaD(q, rs) > B[j] + 115; };
    let v = null; const jS = [0, 1, 2].findIndex((j) => r[j0 + j] === 14 || r[j0 + j] === 15); if (D && jS >= 0 && !(r.length > 46 && r[rs ? 46 : 45]) && !(far(r) && far(rows[k - 1]) && far(rows[k + 1]))) { const pt = [0, 1, 2].some((j) => r[j0 + j] === 16), b = pt ? 0 : r[j0 + jS] === 14 ? Math.max(12, Math.min(45, D - B[jS])) : 0; v = { a: Math.max(12, D - b), b }; }
    return (m[key] = v); };
  const seaD = (r, rs) => { const v = r.length > 44 ? r[rs ? 44 : 43] : 0; return v ? v * 12 : 0; }, seaDist = (q, rs) => { const a = seaD(q.a, rs), b = seaD(q.b, rs); return a || b ? (a || 780) * (1 - q.t) + (b || 780) * q.t : 0; };
  const hwyEdge = (key) => { if (key in HWC) return HWC[key]; const D = window.JNR_1981_HWY, raw = D && D.e[key]; if (!raw) return (HWC[key] = null); const AL = demAL() || "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~";
    const dec = (st) => { const out = []; let i = 0; while (i < st.length) { const v = AL.indexOf(st[i++]); let n = 0, had = false; while (i < st.length) { const c = st.charCodeAt(i); if (c < 97 || c > 122) break; n = n * 26 + c - 97; i++; had = true; } const k = had ? n + 1 : 1; for (let j = 0; j < k; j++) out.push(v); } return out; };
    const x = ((D.x && D.x[key]) || '').split(' ').filter(Boolean).map((q) => ({ p: parseInt(q.slice(0, -1), 36) / 10, kind: 'H', cls: +q[q.length - 1] }));
    return (HWC[key] = { lanes: raw.split(';').map(dec), x }); };
  const demH = (q) => 4 * Math.sinh((q - 31) / 5.85);
  const demSkyPts = (key) => { if (key in DEMS) return DEMS[key]; const D = window.JNR_1981_DEM, sk = D && D.s[key]; if (!sk) return (DEMS[key] = null); const AL = demAL();
    const s2 = window.JNR_1981_SKY && window.JNR_1981_SKY.s[key]; if (s2 && s2.length === sk[0].length) { const cI = (c) => c - 35 - (c > 92 ? 1 : 0); return (DEMS[key] = { ss: sk[0], pts: s2.map((st) => { const n = 242, out = new Array(720); let o = 0; for (let b = 0; b < 3; b++) { const mx = (cI(st.charCodeAt(b * n)) * 90 + cI(st.charCodeAt(b * n + 1))) / 180 / 89; for (let i = 2; i < n; i++) { const c = st.charCodeAt(b * n + i); out[o++] = c === 126 ? -1 : cI(c) * mx; } } for (let i = 0; i < 240; i++) { const a = out[i], b = out[240 + i] = Math.max(out[240 + i], a - 1.5); out[480 + i] = Math.max(out[480 + i], Math.max(a, b) - 1.5); } /* 手前にかくれた山は、かくれたすぐ下に置く（走る時に地面から生えて来ないように） */ if (st.length > 726) { out.d = new Float32Array(240); for (let i = 0; i < 240; i++) out.d[i] = cI(st.charCodeAt(726 + i)) / 8; } return out; }) }); } /* v15.78f309 1.5度おきの山なみ（scripts/dem/make_sky.py。前の5度おきは頂上のあいだが平らにつながり、壁のように見えた） */
    const pts = sk[1].map((st) => { const out = []; let i = 0; while (i < st.length) { const ch = st[i++]; let n = 0, had = false; while (i < st.length) { const c = st.charCodeAt(i); if (c < 97 || c > 122) break; n = n * 26 + c - 97; i++; had = true; } const k = had ? n + 1 : 1; const v = ch === '~' ? -1 : Math.pow(AL.indexOf(ch) / 62, 2) * 40; for (let j = 0; j < k; j++) out.push(v); } return out; });
    return (DEMS[key] = { ss: sk[0], pts }); };
  // 見上げ角（度、方角は北から5°ごと×3帯）→ 3つの輪の高さ。輪の半径に tan をかけるので、見える角度は本物どおり（強めない）
  const stSteep = (R, ax, V) => { const row = landRowAt(R, (ax - R.uDep) * (R.dir || 1)); if (!row || row.length < 11) return false; return (row[V === (R.dir || 1) ? 10 : 8] - 3) * 20 > 12; }; // v15.78f24b 駅の裏が山の斜面か（青海川など。駅前の広場や町を置かず、地形も平らにしない）
  const seaHex = (R, far) => { // v15.78f59 海の色を海ごと・季節・天気で（どこも同じ青緑だった）。日本海は濃く、冬は鉛色。瀬戸内は緑がかって穏やか
    const la = SNOW_LAT, lo = SNOW_LON, jp = (R && R.region === 'snow') || (la > 35.3 && lo < 134.6) || (la > 39.3 && lo < 140.3), wx = wxNow(window.JNR_STATION_WALK ? window.JNR_STATION_WALK.clock : 600);
    let c = jp ? (SEASON === 'winter' ? '#3f5562' : SEASON === 'summer' ? '#1f6f98' : '#235c7e') : R && R.seto ? '#2b7a86' : la < 33 ? '#1d6a8e' : SEASON === 'winter' ? '#2a6c90' : '#2c6d8c';
    if (far) c = `#${new T.Color(c).lerp(new T.Color('#ffffff'), 0.08).getHexString()}`; return wx >= 2 ? `#${new T.Color(c).lerp(new T.Color(jp && SEASON === 'winter' ? '#5a646a' : '#6f7c84'), wx === 3 ? 0.58 : 0.22).getHexString()}` : c; };
  // v15.78f115 沖の海：近い海の板と遠い地面の輪・水平線を同じ色のもとから（板だけ明るい四角に見えた）
  const seaTint = (R) => { const w = window.JNR_STATION_WALK, fl = w && w.ctx && w.ctx.floor, c = new T.Color(seaHex(R, true)); return fl ? c.multiply(fl.material.color) : c; };
  const rippleTex = () => { if (matCache.ripple) return matCache.ripple; // さざ波の絵（遠くはならされて一色になるので、遠い輪とつながる）。平均の明るさで割って色をそろえる
      const n = 256, c = cv(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), per = (x, y, k) => Math.sin((x * k[0] + y * k[1]) * Math.PI * 2 / n + k[2]), WV = [[2, 9, 0.4], [-3, 13, 2.1], [5, 19, 4.0], [-7, 27, 1.2], [11, 34, 3.3], [-4, 41, 5.1], [17, 23, 0.9]]; let sum = 0;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; WV.forEach((k, j) => { v += per(x + 9 * per(x, y, [3, 2, j]), y + 7 * per(x, y, [1, 4, j * 2]), k) / (1 + j * 0.25); }); const b = Math.max(120, Math.min(255, 206 + v * 13)), q = (y * n + x) * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = b; im.data[q + 3] = 255; sum += Math.pow((b / 255 + 0.055) / 1.055, 2.4); }
      g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return (matCache.ripple = { t, mean: sum / n / n }); };
  // v15.78f123 川と水田の水：浅く見るほど空の色を映し、真下に近いほど水の色（灰色の舗装に見えた）。空の色はかすみの色から作るので、夕方や雨の日もついてくる
  // v15.78f144 川の水面の色。水の板だけでなく、岸の浅瀬（地面の側）も同じ色で描く（水の板のふちが、色のちがう定規の線に見えた）
  const RVU = { value: 0 }; // v15.78f249 雪の中の川：緑を消して、暗い灰色に（雪の白のとなりで、緑のペンキの帯に見えた）
  const SFU = { value: 0 }; // v15.78f372 空のくもり具合（0 晴れ〜1 雪・雨）。雪原の青い影の筋は、日が出ていない時は消える
  const NTU = { value: 1 }; // v15.78f288 水の明るさ：昼1、夜は下げる
  // v15.78f377 夕方・薄暮・日暮れの水面：すぐ下を見る所は真上の空の色、遠くほど地平の空の色（だいだいの霧に緑をかけて塗っていたので、川がオリーブ色の舗装に見えた）
  const YUU = { yuH: { value: new T.Vector3(1, 1, 1) }, yuT: { value: new T.Vector3(1, 1, 1) }, yuK: { value: 0 }, yuS: { value: new T.Vector3(0, 1, 0) } }, YU_GLSL = `
        #ifndef YUU_ON
        #define YUU_ON
        uniform vec3 yuH; uniform vec3 yuT; uniform float yuK;
        vec3 yuuW( vec3 c, float se ) { return mix( c, dot( c, vec3( 0.30, 0.59, 0.11 ) ) * mix( yuH, yuT, smoothstep( 0.0, 0.2, se ) ), yuK ); }
        #endif
`, YS_GLSL = YU_GLSL + `
        uniform vec3 yuS;
        /* v15.78f420 夕方の海：遠くは地平の空のだいだい、手前は真上の空の色。日の沈む方には、光の道（yuS＝日の方角と強さ）。V＝目からの向き、rp＝さざ波の明るさ */
        vec3 yuuS( vec3 c, vec3 V, float rp ) { float h = max( 0.001, length( V.xz ) ), se = max( 0.0, -V.y / length( V ) ), a = clamp( dot( V.xz / h, yuS.xy ), -1.0, 1.0 ), g = exp( ( a - 1.0 ) * 55.0 ) + 0.28 * exp( ( a - 1.0 ) * 7.0 );
          vec3 w = mix( yuuW( c, se * 0.9 ), c * vec3( 0.92, 0.80, 0.86 ), 0.42 * yuK * smoothstep( 0.03, 0.22, se ) ) * ( 1.0 + 0.55 * yuK * ( 1.0 - smoothstep( 0.0, 0.10, se ) ) ); return w + yuH * vec3( 1.0, 0.84, 0.52 ) * yuS.z * g * clamp( ( rp - 0.72 ) * 1.5, 0.08, 1.0 ) * ( 1.0 - smoothstep( 0.05, 0.45, se ) ); }
`;
  const RV_GLSL = YU_GLSL + `
        uniform float rvCold; uniform float rvNt;
        float rvH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float rvN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( rvH( i ), rvH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( rvH( i + vec2( 0.0, 1.0 ) ), rvH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
        float rvCap( vec2 p, float dn, float wb ) { vec2 b = floor( p - 0.5 ); float m = 0.0; for ( int j = 0; j < 4; j++ ) { vec2 c = b + vec2( mod( float( j ), 2.0 ), floor( float( j ) * 0.5 ) ); float h = rvH( c + 3.0 ); if ( h > dn ) continue; float h2 = rvH( c + 17.0 ), a = ( rvH( c + 31.0 ) - 0.5 ) * 1.1, ca = cos( a ), sa = sin( a ); vec2 d = p - c - 0.5 - ( vec2( h2, rvH( c + 47.0 ) ) - 0.5 ) * 0.5; d = vec2( ca * d.x - sa * d.y, sa * d.x + ca * d.y ); float l = 0.20 + 0.30 * h2, y = abs( d.y + wb ) / l, x = d.x + 0.16 * y * y + wb; m = max( m, smoothstep( -0.03, 0.015, x ) * exp( - max( x, 0.0 ) * ( 9.0 + 8.0 * h2 ) ) * ( 1.0 - smoothstep( 0.45, 1.0, y ) ) ); } return m; } /* 1つの波の頭：川上がわはくっきり、川下へうすく消える */
        #ifdef USE_FOG
        vec3 rvWater( vec2 q, float se ) { vec3 fgC = fogColor * mix( 1.0, rvNt, 0.8 );
        mat2 r1 = mat2( 0.80, 0.60, -0.60, 0.80 ), r2 = mat2( 0.28, 0.96, -0.96, 0.28 ); float fw = length( fwidth( q ) ), rf = smoothstep( 0.60, 0.84, rvN( q / 41.0 + 7.0 ) );
        vec2 qw = q + 1.6 * vec2( rvN( r2 * q / 4.3 ), rvN( r1 * q / 4.3 + 9.0 ) );
        float f1 = 1.0 - smoothstep( 0.5, 2.0, fw / 1.3 ), f2 = 1.0 - smoothstep( 0.5, 2.0, fw / 0.55 ), f3 = 1.0 - smoothstep( 0.12, 0.62, fw / 0.2 ), f0 = 1.0 - smoothstep( 0.5, 2.0, fw / 4.6 );
        vec2 q3 = qw + 0.42 * vec2( rvN( r1 * q / 0.83 + 2.0 ), rvN( r2 * q / 0.71 + 8.0 ) );
        float sl = ( rvN( r1 * qw / 4.6 ) - 0.5 ) * 0.7 * f0 + ( rvN( r2 * qw / 1.3 ) - 0.5 ) * 0.9 * f1 + ( rvN( r1 * qw / 0.55 + 3.0 ) - 0.5 ) * 0.7 * f2 + ( rvN( r2 * q3 / 0.23 + 6.0 ) + rvN( r1 * q3 / 0.155 + 13.0 ) - 1.0 ) * 0.42 * f3 /* f436 手前の細かいさざ波 */;
        float e2 = max( 0.0, se + sl * ( 0.13 + 0.10 * rf ) + 0.02 );
        float hl = 0.12 + 0.08 * rvN( q / 67.0 + 2.0 ), big = 0.86 + 0.28 * rvN( r2 * q / 27.0 );
        /* v15.78f237 川の色：青緑一色をやめ、灰色がかった緑に。深い淵は少し暗く。川底の透ける浅い所は岸ぎわだけ（ride_tani.js）（手本は1983年の武田尾の写真） */
        float dv = smoothstep( 0.30, 0.76, rvN( r1 * q / 24.0 + 4.0 ) * 0.7 + rvN( r2 * q / 9.0 ) * 0.3 );
        vec3 rSky = fgC * vec3( 0.405, 0.465, 0.485 ), rHil = fgC * vec3( 0.090, 0.128, 0.104 ), dp = fgC * mix( vec3( 0.038, 0.074, 0.069 ), vec3( 0.066, 0.100, 0.084 ), dv ) * big;
        vec3 rc = mix( mix( rHil, rSky, 0.42 * ( 1.0 - smoothstep( 0.015, 0.11, se ) ) ), rSky, smoothstep( hl - 0.05, hl + 0.09, e2 ) ); /* 遠くほど空の明るさがまざる */
        vec3 oc = mix( dp, rc, 0.05 + 0.95 * pow( 1.0 - min( e2, 1.0 ), 4.0 ) );
        /* v15.78f436 瀬の白波：流れを横切る短い波の頭が、あみ目のように細かくくだけ、川下へうすく消える（紙きれをまいたような白い斑点に見えた） */
        float fk = 0.0; if ( rf > 0.02 && fw < 1.1 ) { float wn = rvN( q / 0.31 + 4.0 ) - 0.5; fk = max( rvCap( q / 2.3 + 0.5 * vec2( rvN( q / 3.7 ), 0.0 ), 0.30 + 0.45 * rf, wn * 0.16 ), 0.8 * rvCap( r1 * q / 1.05 + 40.0, 0.18 + 0.34 * rf, wn * 0.26 ) );
          fk *= 0.30 + 0.70 * mix( 0.6, smoothstep( 0.30, 0.62, rvN( q / 0.13 ) * 0.6 + rvN( r1 * q / 0.06 + 3.0 ) * 0.4 ), 1.0 - smoothstep( 0.03, 0.14, fw ) ); fk *= smoothstep( 0.30, 0.62, rvN( r2 * q / 7.0 + 21.0 ) ); }
        float fo = rf * mix( 0.13, fk, 1.0 - smoothstep( 0.25, 1.1, fw ) );
        vec3 rr = mix( oc, fgC * 0.80, min( 1.0, fo * 0.72 ) ); if ( rvCold > 0.0 ) { /* v15.78f320 雪の中の川：灰色のむらが舗装に見えた→深い藍色の水に、横に寝たさざ波が冬の空を細く映す。遠くほど空の明るさ */
          float w1 = rvN( vec2( q.x / 3.4, q.y / 0.9 ) + 0.5 * rvN( q / 2.7 ) ), w2 = rvN( vec2( q.x / 1.1, q.y / 0.34 ) + 9.0 ), wa = ( w1 - 0.5 ) * f1 + 0.6 * ( w2 - 0.5 ) * f2, gz = 1.0 - smoothstep( 0.02, 0.42, se );
          vec3 cw = mix( fgC * vec3( 0.046, 0.066, 0.084 ) * big, fgC * vec3( 0.40, 0.47, 0.55 ), clamp( 0.10 + 0.62 * gz * gz + wa * ( 0.22 + 0.35 * gz ), 0.0, 1.0 ) );
          rr = mix( rr, mix( cw, fgC * 0.8, fo * 0.35 ), min( rvCold, 1.0 ) ); if ( rvCold > 1.5 ) { /* v15.78f331 凍った大沼・網走湖 */ vec2 iq = mat2( 0.92, 0.39, -0.39, 0.92 ) * q; float a = rvN( iq / vec2( 170.0, 44.0 ) + 3.0 ), b = rvN( iq / vec2( 38.0, 8.5 ) + 17.0 ), c = mix( rvN( iq / vec2( 9.0, 1.9 ) + 41.0 ), 0.5, smoothstep( 1.0, 4.0, fw ) ); float ba = smoothstep( 0.49, 0.60, a * 0.50 + b * 0.34 + c * 0.16 ); rr = fgC * mix( vec3( 0.765, 0.785, 0.815 ) * ( 1.0 + ( b - 0.5 ) * 0.17 + ( c - 0.5 ) * 0.17 ), vec3( 0.46, 0.56, 0.62 ) * ( 0.86 + 0.28 * c ), ba * 0.72 ); } } return yuuW( rr, se ); }
        #endif`;
  const rvShal = (sh, per) => { sh.uniforms.rvCold = RVU; sh.uniforms.rvNt = NTU; Object.assign(sh.uniforms, YUU); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#ifdef USE_FOG
      if ( swW > 0.0 ) outgoingLight = mix( outgoingLight, rvWater( vMapUv * ${per.toFixed(3)}, abs( dot( normalize( vViewPosition ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ) ) ), swW );
      #endif
      #include <opaque_fragment>`).replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + RV_GLSL); };
  // v15.78f320 雪国の川の岸の氷：流れのゆるい岸ぎわから張り出す、雪をのせた薄い氷。uv＝(線路ぞいの場所, 水ぎわからの距離m)。出入りがあり、とぎれる所もある
  const iceM = () => matCache.rvIce || (matCache.rvIce = (() => { const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: T.DoubleSide || 2 }); m.onBeforeCompile = (sh) => { sh.uniforms.sNt = NTU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vIc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIc = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float sNt; varying vec2 vIc;
      float icH( vec2 p ) { p = mod( p, 1024.0 ); vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      float icN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( icH( i ), icH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( icH( i + vec2( 0.0, 1.0 ) ), icH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = vIc; float fw = length( fwidth( q ) ), nf = 1.0 - smoothstep( 0.3, 1.2, fw ), gp = smoothstep( 0.30, 0.55, icN( vec2( q.x / 41.0, 3.0 ) ) );
        float e = ( 0.5 + 3.4 * icN( vec2( q.x / 13.0, 7.0 ) ) + 1.9 * ( icN( q / vec2( 4.2, 6.0 ) + 11.0 ) - 0.4 ) ) * gp - 0.6 * ( 1.0 - gp ) + ( icN( q / 0.9 + 21.0 ) - 0.5 ) * 0.7 * nf, k = e - q.y;
        if ( k < 0.0 ) discard;
        float sn = smoothstep( 0.25, 1.1, k + ( icN( q / 1.7 + 31.0 ) - 0.5 ) * 1.4 );
        diffuseColor.rgb = mix( vec3( 0.40, 0.49, 0.54 ), vec3( 0.76, 0.80, 0.86 ) * mix( vec3( 0.83, 0.86, 0.90 ), vec3( 1.0 ), smoothstep( -0.2, 3.4, q.y + 1.6 * icN( q / vec2( 4.0, 2.1 ) + 41.0 ) ) ) * ( 0.94 + 0.10 * icN( q / 2.6 + 5.0 ) ), sn ) * ( 0.80 + 0.20 * smoothstep( 0.0, 0.10 + fw, k ) ); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight = mix( outgoingLight, dot( outgoingLight, vec3( 0.30, 0.59, 0.11 ) ) * vec3( 0.88, 0.98, 1.22 ), 0.95 * ( 1.0 - sNt ) );\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'rvIce3'; return m; })());
  // v15.78f288 水を張った田と、その苗の明るさ：夜は、かすみの色のまま塗ると白く光って見えたので、空の暗さに合わせて下げる
  const wetMat = (deep, wave, size, lo, hi, riff) => { if (!Q()) return mat(deep); const { t: t0, mean } = rippleTex(), t = t0.clone(); t.repeat.set(1 / size, 1 / size); t.needsUpdate = true; const m = new T.MeshStandardMaterial({ color: deep, map: t, roughness: 0.4 });
    m.onBeforeCompile = (sh) => { sh.uniforms.uNt = NTU; Object.assign(sh.uniforms, YUU); sh.fragmentShader = 'uniform float uNt;\n' + YU_GLSL + sh.fragmentShader.replace('#include <opaque_fragment>', `#ifdef USE_FOG
      float wv = ( texture2D( map, vMapUv ).r + texture2D( map, vMapUv.yx * 0.43 + 0.2 ).r ) / ${(2 * mean).toFixed(3)} - 1.0;
      float wc = clamp( abs( dot( normalize( vViewPosition ), normal ) ) + wv * ${wave.toFixed(2)}, 0.0, 1.0 );
      vec3 wsky = fogColor * uNt * mix( vec3( ${lo} ), vec3( ${hi} ), clamp( wc * 2.2, 0.0, 1.0 ) );
      outgoingLight = mix( outgoingLight, wsky, 0.06 + 0.9 * pow( 1.0 - wc, 3.0 ) );
      ${riff ? `{ /* v15.78f134 川の水面：さざ波の傾きで、向こうの山の映りこみと空の明るさがまざる。波は向きのないノイズ（線路と直角の筋が放射状に見えていた） */
        vec2 q = vMapUv * ${size.toFixed(1)}; outgoingLight = rvWater( q, abs( dot( normalize( vViewPosition ), normal ) ) ); }` : 'outgoingLight = yuuW( outgoingLight, 0.28 * abs( dot( normalize( vViewPosition ), normal ) ) );'}
      #endif
      #include <opaque_fragment>`);
      if (riff) { sh.uniforms.rvCold = RVU; sh.uniforms.rvNt = NTU; } if (riff) sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + RV_GLSL); }; /* v15.78f126 川の瀬：浅い所のまばらな白波と、流れの色むら（池と田は前のまま） */ m.customProgramCacheKey = () => `wt4${riff ? 'R' : ''}${wave}|${mean.toFixed(3)}`; return m; };
  // v15.78f345 池と沼の静かな水面：空がなめらかに映り、風の当たる所だけ細かく波立つ（強いすじが放射状に流れ、川のように見えた）
  const calm = (m, size) => { if (!m.map) return m; const o0 = m.onBeforeCompile._u || m.onBeforeCompile /* 雨の波紋（ride_ame.js）は、この絵の後に足す */, k0 = m.customProgramCacheKey(); m.onBeforeCompile = (sh) => { o0(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        float cmH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float cmN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( cmH( i ), cmH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( cmH( i + vec2( 0.0, 1.0 ) ), cmH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`).replace('#include <opaque_fragment>', `#ifdef USE_FOG
        { vec2 q = vMapUv * ${size.toFixed(1)}; float se = abs( dot( normalize( vViewPosition ), normal ) ), fw = max( length( dFdx( q ) ), length( dFdy( q ) ) );
          float pt = cmN( q / vec2( 21.0, 9.0 ) + 31.0 ) * 0.62 + cmN( q / vec2( 8.0, 4.4 ) + 13.0 ) * 0.38, wk = smoothstep( 0.46, 0.66, pt ); // 風の当たる所
          float rp = ( cmN( q / vec2( 0.62, 0.40 ) + 5.0 ) * 0.6 + cmN( q.yx / vec2( 0.31, 0.27 ) + 9.0 ) * 0.4 - 0.5 ) * ( 1.0 - smoothstep( 0.10, 0.55, fw ) );
          float fr = pow( 1.0 - clamp( se * 0.92 + rp * ( 0.05 + 0.16 * wk ), 0.0, 1.0 ), 2.6 );
          vec3 sk = mix( vec3( 0.42, 0.53, 0.58 ), vec3( 0.19, 0.30, 0.36 ), smoothstep( 0.04, 0.46, se ) ) * ( 1.0 - 0.20 * wk );
          outgoingLight = fogColor * uNt * mix( vec3( 0.105, 0.145, 0.120 ) * ( 0.9 + 0.2 * cmN( q / 6.0 + 50.0 ) ), sk, clamp( 0.16 + 0.86 * fr, 0.0, 1.0 ) ); float cg = 1.0 - smoothstep( 0.02, 0.09, fogColor.b - fogColor.r ); outgoingLight = mix( outgoingLight, vec3( dot( outgoingLight, vec3( 0.3, 0.55, 0.15 ) ) ) * vec3( 0.74, 0.85, 0.89 ), 0.85 * cg * ( 1.0 - yuK ) ); /* 雨やくもりの日は、空と同じ灰色 */ outgoingLight = yuuW( outgoingLight, se ); }
        #endif
        #include <opaque_fragment>`); }; m.customProgramCacheKey = () => k0 + 'calm1'; return m; };
  // v15.78f140 田植えのあとの水田：水面に、30cmおきの苗の列（水の板が一色の厚い板に見えた）。遠くでは色だけがまざる
  const seedling = (m, bare) => { if (!m.onBeforeCompile || !m.map) return m; const o0 = m.onBeforeCompile, k0 = m.customProgramCacheKey(), rp = (1 / m.map.repeat.x).toFixed(3); m.onBeforeCompile = (sh) => { o0(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        float sdH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float sdN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( sdH( i ), sdH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( sdH( i + vec2( 0.0, 1.0 ) ), sdH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`).replace('#include <opaque_fragment>', `{ vec2 q = vMapUv * ${rp}; q += 0.05 * vec2( sdN( q / 1.7 ), sdN( q / 1.7 + 7.0 ) ); float se = abs( dot( normalize( vViewPosition ), normal ) ); vec2 fw = fwidth( q );
          /* v15.78f289 手本は植えたての田の写真：水面の遠い側には向こうの林や山が暗く映り、手前には空が映る。さざ波の所はむらになる（遠くまで白緑の一色だった） */
          { float pt = sdN( q / vec2( 13.0, 6.0 ) + 31.0 ) * 0.65 + sdN( q / 2.7 + 13.0 ) * 0.35, hr = ( 1.0 - smoothstep( 0.075, 0.21, se + 0.035 * ( pt - 0.5 ) ) ) * ( 0.70 + 0.16 * pt ); outgoingLight *= 1.0 + 0.16 * smoothstep( 0.45, 0.75, sdN( q / vec2( 9.0, 5.0 ) + 53.0 ) ) * smoothstep( 0.16, 0.30, se ); outgoingLight = mix( outgoingLight, fogColor * uNt * vec3( 0.135, 0.190, 0.150 ), hr ${MIZU ? '* ( 1.0 - mzK )' : ''} ); }
          ${MIZU ? MIZU.glsl('sdN') : ''} outgoingLight = yuuW( outgoingLight, 0.28 * se );
          ${bare ? `outgoingLight *= mix( vec3( 1.0 ), vec3( 1.0, 0.88, 0.70 ), smoothstep( 0.10, 0.42, se ) * ( 0.55 + 0.75 * sdN( q / vec2( 5.0, 2.6 ) + 8.0 ) ) ) * ( 0.93 + 0.14 * sdN( q / 0.6 + 4.0 ) ); { float ds = sdN( q / vec2( 0.16, 0.05 ) ) * sdN( q / 1.9 + 40.0 ); outgoingLight = mix( outgoingLight, fogColor * uNt * vec3( 0.20, 0.17, 0.11 ), 0.55 * smoothstep( 0.60, 0.74, ds ) * ( 1.0 - smoothstep( 0.03, 0.12, max( fw.x, fw.y ) ) ) ); } /* 浮いたわらくず */` : ''} /* v15.78f297 植える前の田は、水の下の泥の色が見える */
          float gr = 1.0 / max( 0.10, se ), cov = clamp( 0.06 + 0.036 * gr, 0.0, 0.42 ) * ( 0.75 + 0.5 * sdN( q / 6.0 ) );
          /* v15.78f154 苗は立った細い葉の束：画面の上向き(sT)へ高さの分だけ伸ばして、V字に開く葉を描く（丸い点の水玉模様に見えた） */
          vec2 sU = dFdy( q ), sT = sU / max( length( sU ), 1e-5 ), sP = vec2( - sT.y, sT.x ); float sx = length( dFdx( q ) ), ct = sqrt( max( 0.0, 1.0 - se * se ) ) / max( se, 0.07 ), hit = 0.0, sh = 0.0, tip = 0.0;
          float n1 = 1.0 - smoothstep( 0.030, 0.075, sx ), n2 = 1.0 - smoothstep( 0.10, 0.30, fw.y ), row = 1.0 - smoothstep( 0.03, 0.10, abs( fract( q.y / 0.30 ) - 0.5 ) * 0.30 );
          if ( n1 > 0.0 ${bare ? '&& false' : ''} ) for ( int k = 0; k < 10; k ++ ) { float h = k < 7 ? ( float( k ) + 0.5 ) * 0.024 : - ( float( k ) - 6.5 ) * 0.05; vec2 p = q - sT * h * ct, c = vec2( p.x / 0.17, p.y / 0.30 ), id = floor( c ), f = ( fract( c ) - 0.5 ) * vec2( 0.17, 0.30 ) + ( vec2( sdH( id ), sdH( id + 5.0 ) ) - 0.5 ) * 0.05;
            float ah = abs( h ), hh = 0.085 + 0.055 * sdH( id + 2.0 ), al = abs( dot( f, sT ) ), ac = dot( f, sP ) - ( sdH( id + 3.0 ) - 0.5 ) * 0.35 * ah, bl = min( abs( ac ), abs( abs( ac ) - 0.24 * ah ) ), lt = 1.0 - clamp( ah / hh, 0.0, 1.0 );
            float o = ( 1.0 - smoothstep( 0.0006 + 0.0028 * lt, 0.0014 + 0.0030 * lt + 0.8 * sx, bl ) ) * step( al, ( k < 7 ? 0.012 : 0.025 ) * ct + 0.008 ) * step( ah, hh ) * step( 0.06, sdH( id + 9.0 ) ); if ( k < 7 ) { if ( o > hit ) { hit = o; tip = h / hh; } } else sh = max( sh, o ); }
          hit *= mix( 1.0, 0.58, smoothstep( 0.004, 0.03, sx ) ); outgoingLight *= 1.0 - 0.26 * sh * n1 * ( 1.0 - hit );
          float a = mix( mix( cov, row * cov * 2.2, n2 ), hit, n1 )${bare ? ' * 0.0' : ''};
          outgoingLight = mix( outgoingLight, fogColor * uNt * mix( vec3( 0.175, 0.300, 0.050 ), vec3( 0.105, 0.225, 0.030 ) + vec3( 0.115, 0.170, 0.020 ) * tip, n1 ) * ( 0.85 + 0.3 * sdN( q / 3.0 + 3.0 ) ), clamp( a, 0.0, 0.92 ) ); if ( abs( inverseTransformDirection( normal, viewMatrix ).y ) < 0.5 ) outgoingLight = fogColor * uNt * vec3( 0.115, 0.130, 0.062 ) * ( 0.7 + 0.6 * sdN( vMapUv * 9.0 / 0.35 ) ); /* 横の面は土手の色 */ }
        #include <opaque_fragment>`); if (MIZU) MIZU.patch(sh); }; m.customProgramCacheKey = () => (bare ? 'sd8b' : 'sd7') + k0; return m; };
  // v15.78f140 稲と刈りあとの面：まっすぐなしまを弱め、場所ごとの濃淡（倒れ・むら）を足す（板張りの床に見えた）
  const cropFx = (m, k, tall, cut) => { if (!m || !m.map) return m; const rp = (1 / m.map.repeat.x).toFixed(3); m.onBeforeCompile = (sh) => { if (cut) sh.uniforms.uHk = { get value() { return SEASON === 'autumn' ? 1 : 0.15; } }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq;').replace('#include <project_vertex>', '#include <project_vertex>\nvWq = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWq;${cut ? ' uniform float uHk;' : ''}
        float cpH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
        float cpN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( cpH( i ), cpH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( cpH( i + vec2( 0.0, 1.0 ) ), cpH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`).replace('#include <map_fragment>', `vec2 cq = vMapUv * ${rp}; cq.y += 0.16 * ( cpN( vWq.xz / 2.6 ) - 0.5 ) + 0.10 * ( cpN( vWq.xz / 0.8 ) - 0.5 );
        vec4 sampledDiffuseColor = texture2D( map, cq / ${rp} ); vec3 cav = texture2D( map, vMapUv, 7.0 ).rgb; float cfw = length( fwidth( vWq.xz ) );
        float cn = cpN( vWq.xz / 7.0 ) * 0.5 + cpN( vWq.xz / 2.1 + 4.0 ) * 0.3 + cpN( vWq.xz / 0.45 + 8.0 ) * 0.2 * ( 1.0 - smoothstep( 0.15, 0.6, cfw ) ) + 0.1 * smoothstep( 0.15, 0.6, cfw );
        sampledDiffuseColor.rgb = mix( cav, sampledDiffuseColor.rgb, ${k.toFixed(2)} ) * ( 0.74 + 0.52 * cn );
        ${tall ? `/* v15.78f154 稲の株：上から見こむ線を株の間へ進めて、株の先は明るく、すき間は暗く（濃い緑の平らな板に見えた） */
        { vec2 q = vMapUv * ${rp}, sU = dFdy( q ), sT = sU / max( length( sU ), 1e-5 ), sP = vec2( - sT.y, sT.x ); vec3 V = cameraPosition - vWq; float sx = length( dFdx( q ) ), ct = min( 14.0, length( V.xz ) / max( V.y, 0.05 ) ), n1 = ( 1.0 - smoothstep( 0.035, 0.085, sx ) ) * step( 0.5, abs( inverseTransformDirection( normalize( vNormal ), viewMatrix ).y ) );
          if ( n1 > 0.0 ) { float br = 0.0, vr = 0.5; for ( int k = 0; k < 9; k ++ ) { float d = 0.012 + 0.0040 * float( k * k + 2 * k ); vec2 p = q + sT * d * ct, c = vec2( p.x / 0.17, p.y / 0.30 ), id = floor( c ), f = ( fract( c ) - 0.5 ) * vec2( 0.17, 0.30 ) + ( vec2( cpH( id ), cpH( id + 5.0 ) ) - 0.5 ) * 0.06;
              float tp = 0.10 * cpH( id + 2.0 ) + 0.05 * cpN( p / 1.3 ), bl = 0.5 + 0.5 * sin( dot( f, sP ) * 260.0 + 40.0 * cpH( id + 7.0 ) ), rr = ( d - tp ) * 0.75 + 0.03 * bl; if ( rr > 0.0 && length( f * vec2( 1.0, 0.72 ) ) < min( rr, 0.13 ) ) { br = 1.0 - d / 0.33; vr = 0.6 * cpH( id + 9.0 ) + 0.4 * mix( 0.5, bl, 1.0 - smoothstep( 0.006, 0.02, sx ) ); break; } }
            sampledDiffuseColor.rgb *= mix( vec3( 1.22, 1.14, 1.0 ), mix( vec3( 0.52, 0.56, 0.50 ), vec3( 1.95, 1.72, 1.30 ), br ) * ( 0.80 + 0.40 * vr ), n1 ); } }` : ''}
        ${cut ? `/* v15.78f246 刈ったあとの田：30cmおきの株の列、散らばったわら、刈り取り機の1.2mの筋、湿った土と、ひこばえの緑（一色の板に見えた） */
        { vec2 q = vMapUv * ${rp}; q.y += 0.10 * ( cpN( vWq.xz / 3.1 ) - 0.5 ) + 0.05 * ( cpN( vWq.xz / 0.9 ) - 0.5 );
          vec2 c = vec2( q.x / 0.18, q.y / 0.30 ), id = floor( c ), g = ( fract( c ) - 0.5 ) * vec2( 0.18, 0.30 ) + ( vec2( cpH( id ), cpH( id + 5.0 ) ) - 0.5 ) * vec2( 0.09, 0.07 );
          float px = length( dFdx( q ) ) + length( dFdy( q ) ), near = 1.0 - smoothstep( 0.05, 0.16, px ), rowv = 1.0 - smoothstep( 0.07, 0.26, length( vec2( dFdx( q.y ), dFdy( q.y ) ) ) );
          float tuft = ( 1.0 - smoothstep( 0.02, 0.05 + 0.04 * cpH( id + 13.0 ), length( g ) ) ) * ( 0.25 + 0.6 * cpH( id + 9.0 ) ), row = 0.5 + 0.5 * cos( ( c.y - floor( c.y ) - 0.5 ) * 6.2832 );
          float sw = q.y / 1.2, sid = floor( sw ), stripe = cpH( vec2( sid, 3.0 ) ) - 0.5, wh = smoothstep( 0.86, 0.97, abs( fract( sw ) * 2.0 - 1.0 ) );
          float wet = smoothstep( 0.52, 0.78, cpN( vWq.xz / 6.0 + 11.0 ) * 0.7 + cpN( vWq.xz / 1.7 ) * 0.3 ), str = smoothstep( 0.55, 0.85, cpN( vec2( q.x / 0.9, q.y / 0.22 ) + 21.0 ) * 0.55 + cpN( q / 0.16 ) * 0.45 ), gr = smoothstep( 0.56, 0.8, cpN( vWq.xz / 4.2 + 31.0 ) * 0.75 + cpN( vWq.xz / 0.6 ) * 0.25 );
          vec3 soil = vec3( 0.60, 0.55, 0.50 ), straw = vec3( 1.22, 1.17, 1.02 ); row *= 0.55 + 0.45 * smoothstep( 0.25, 0.6, cpN( vec2( q.x / 1.1, id.y * 3.7 ) ) );
          vec3 far = mix( soil, straw, 0.46 ), fin = mix( soil, straw, clamp( 0.16 + 0.12 * row + tuft * 0.62 + str * 0.42, 0.0, 1.0 ) ), midc = mix( soil, straw, 0.28 + 0.36 * row );
          vec3 st = mix( mix( far, midc, rowv ), fin, near );
          st *= 1.0 + 0.26 * stripe; st *= 1.0 - 0.20 * wh * ( 1.0 - smoothstep( 0.2, 0.6, px ) ); st = mix( st, st * vec3( 0.62, 0.60, 0.60 ), wet * 0.6 ); st = mix( st, st * vec3( 0.74, 1.02, 0.56 ), gr * 0.7 * uHk );
          sampledDiffuseColor.rgb = st * ( 0.86 + 0.28 * cpN( vWq.xz / 9.0 + 2.0 ) ) * 1.04; }` : ''}
        diffuseColor *= sampledDiffuseColor;`); }; m.customProgramCacheKey = () => 'crop' + rp + k + (tall ? 't' : cut ? 'c' : ''); return m; };
  // v15.78f451 海のさざ波：46mの同じ絵を格子にならべていたので、沖へ向かう放射状の筋に見えた（伊東）。向きと大きさのちがう3枚を重ね、ゆるく曲げて、並びをくずす。q＝位置/46m、k＝1/平均。返りは平均1の明るさ。近い海の板と、外の海の輪で同じ式
  const RP_GLSL = `float rpQ( sampler2D t, vec2 q, float k ) { vec2 w = vec2( sin( q.y * 1.9 + 1.4 * sin( q.x * 0.83 ) ), sin( q.x * 1.57 + 1.4 * sin( q.y * 0.71 + 2.0 ) ) ); float a = texture2D( t, mat2( 0.956, 0.292, -0.292, 0.956 ) * q + 0.035 * w ).r, b = texture2D( t, mat2( 0.891, -0.454, 0.454, 0.891 ) * q * 0.613 + 0.03 * w.yx + 0.37 ).r, c = texture2D( t, mat2( 0.995, 0.105, -0.105, 0.995 ) * q * 0.231 - 0.02 * w + 0.71 ).r; float f = smoothstep( 0.008, 0.05, length( fwidth( q ) ) ); /* 遠くは、大きい波の絵を主にして、くり返しの数をへらす */ return 1.0 + ( ( a * mix( 0.42, 0.12, f ) + b * mix( 0.36, 0.30, f ) + c * mix( 0.22, 0.58, f ) ) * k - 1.0 ) * 1.6; }
`;
  const seaMat = (R) => { let m = matCache.seaFlat; if (!m) { const w = rippleTex(); m = matCache.seaFlat = new T.MeshBasicMaterial({ color: '#ffffff', map: w.t, fog: true, toneMapped: false }); m.userData.mean = w.mean;
      /* v15.78f315 かすみは、板までの距離でなく、水平線からの角度で決める（板は沖の海より高い所にあり、ふちで海の色が段になった）。遠い海の輪（landRing）・奥の海（ridge のシェーダーの q9）と同じ式 */
      m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, YUU); sh.vertexShader = 'varying vec3 vSw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSw = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
        sh.fragmentShader = 'varying vec3 vSw; float seR = 1.0;\n' + RP_GLSL + YS_GLSL + sh.fragmentShader.replace('#include <map_fragment>', `seR = rpQ( map, vSw.xz / 46.0, ${(1 / w.mean).toFixed(4)} ); diffuseColor.rgb *= seR * ${w.mean.toFixed(4)};`).replace('#include <fog_fragment>', `#ifdef USE_FOG
          { vec3 V = vSw - cameraPosition; gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, 0.48 * exp( min( 0.0, V.y / length( V.xz ) ) / 0.021 ) ); if ( yuK > 0.0 ) gl_FragColor.rgb = yuuS( gl_FragColor.rgb, V, seR ); }
          #endif`); }; m.customProgramCacheKey = () => 'seaFlat451'; }
    m.color.copy(seaTint(R)).multiplyScalar(1 / m.userData.mean); { const w = window.JNR_STATION_WALK, fl = w && w.ctx && w.ctx.floor; if (fl) for (const k of ['surf', 'brk']) if (matCache[k]) { matCache[k].color.copy(fl.material.color); const q = YUU.yuK.value; matCache[k].color.r *= 1 - 0.10 * q; matCache[k].color.g *= 1 - 0.27 * q; matCache[k].color.b *= 1 - 0.33 * q; } /* v15.78f420 夕方の白波は、日の色 */ } /* v15.78f214 波の白も、海といっしょに夜は暗く */ return m; };
  // v15.78f331 凍った湖（冬の北海道のサロマ湖・能取湖など）：風の筋のある雪と、所々に雪が飛ばされて見える青黒い氷。手本は1966年2月のサロマ湖の調査（全面が氷、雪は5〜22cmとむら）と網走湖の冬の写真
  const ICE_C = '#cdd4dc', lakeIce = () => SEASON === 'winter' && SNOW_LAT > 41.4, iceBox = () => lakeIce() && [[43.915, 44.025, 144.11, 144.235] /* 網走湖 */, [41.93, 42.02, 140.62, 140.74] /* 大沼・小沼 */].some(([a, b, c, d]) => SNOW_LAT > a && SNOW_LAT < b && SNOW_LON > c && SNOW_LON < d), iceTint = () => { const w = window.JNR_STATION_WALK, fl = w && w.ctx && w.ctx.floor, c = new T.Color(ICE_C); return fl ? c.multiply(fl.material.color) : c; };
  const iceMat = () => { let m = matCache.lakeIce; if (!m) { m = matCache.lakeIce = new T.MeshBasicMaterial({ color: '#ffffff', map: rippleTex().t, fog: true, toneMapped: false });
      m.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 vSw; varying vec2 vIq;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSw = ( modelMatrix * vec4( position, 1.0 ) ).xyz; vIq = uv * 46.0;');
        sh.fragmentShader = `varying vec3 vSw; varying vec2 vIq; float icH( vec2 p ) { p = mod( p, 512.0 ); return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
          float icN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( icH( i ), icH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( icH( i + vec2( 0.0, 1.0 ) ), icH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
          ` + sh.fragmentShader.replace('#include <map_fragment>', `{ vec2 q = mat2( 0.92, 0.39, -0.39, 0.92 ) * vIq; float fw = length( fwidth( q ) ), dF = 1.0 - 0.9 * smoothstep( 300.0, 465.0, length( vSw.xz - cameraPosition.xz ) );
            q += 5.0 * vec2( icN( q / 31.0 ), icN( q / 27.0 + 9.0 ) );
            float a = icN( q / vec2( 170.0, 44.0 ) + 3.0 ), b = icN( q / vec2( 38.0, 8.5 ) + 17.0 ), c = icN( q / vec2( 9.0, 1.9 ) + 41.0 ), e = mix( 0.5, icN( q / vec2( 2.2, 0.5 ) ), 1.0 - smoothstep( 0.3, 1.2, fw ) ); c = mix( c, 0.5, smoothstep( 1.0, 4.0, fw ) );
            float bare = smoothstep( 0.49, 0.60, a * 0.50 + b * 0.34 + c * 0.16 ) * dF; float sn = 1.0 + ( ( b - 0.5 ) * 0.17 + ( c - 0.5 ) * 0.17 + ( e - 0.5 ) * 0.09 ) * dF;
            vec3 ic = vec3( 0.46, 0.56, 0.63 ) * ( 0.86 + 0.28 * c ); diffuseColor.rgb *= mix( vec3( sn ), ic, bare * 0.72 ); }`).replace('#include <fog_fragment>', `#ifdef USE_FOG
          { vec3 V = vSw - cameraPosition; gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, 0.48 * exp( min( 0.0, V.y / length( V.xz ) ) / 0.021 ) ); }
          #endif`); }; m.customProgramCacheKey = () => 'lakeIce1'; }
    m.color.copy(iceTint()); return m; };
  // v15.78f230 遠い地面の輪：陸の所は、のっぺりした1色でなく、林と畑がまだらに見える色に。かすみは山なみに合わせて弱く
  const landRing = (m) => { const uV = m.userData.uV = { v: { value: 0 }, c: { value: new T.Color('#ffffff') }, h: { value: new T.Color('#a9b8c4') }, s: { value: 0 } }; m.onBeforeCompile = (sh) => { const rp = rippleTex(); sh.uniforms.lgR = { value: rp.t }; sh.uniforms.lgM = { value: 1 / rp.mean }; sh.uniforms.lgS = uV.s; Object.assign(sh.uniforms, YUU); sh.uniforms.lgV = uV.v; sh.uniforms.lgC = uV.c; sh.uniforms.lgHz = uV.h; // v15.78f287 山あいでは、奥の山のすそと同じ色へつなぐ
    sh.vertexShader = 'varying vec3 vLg; varying float vLy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLy = ( modelMatrix * vec4( position, 1.0 ) ).y - cameraPosition.y; vLg = vec3( ( modelMatrix * vec4( position, 1.0 ) ).xz, 1.0 - smoothstep( -13.9, -13.0, position.y ) );');
    sh.fragmentShader = `varying vec3 vLg; varying float vLy; uniform float lgV; uniform vec3 lgC; uniform vec3 lgHz; uniform sampler2D lgR; uniform float lgM; uniform float lgS; float lgE = 0.0;
      ${RP_GLSL}${YS_GLSL}
      float lgH( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
      float lgN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( lgH( i ), lgH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( lgH( i + vec2( 0.0, 1.0 ) ), lgH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { /* v15.78f418 近い海の板（470m先まで）の外の海にも、同じさざ波と、荒れた日の白い波がしらを（のっぺりした1色で、板のふちが斜めの線に見えた） */
        float se = ( 1.0 - vLg.z ) * ( 1.0 - step( 0.56, vColor.r ) ); vec3 rp = vec3( rpQ( lgR, vLg.xy / 46.0, lgM ) ); diffuseColor.rgb *= mix( vec3( 1.0 ), rp, se ); lgE = se * rp.r;
        if ( lgS > 0.0 && se > 0.5 ) { vec2 c = mod( vLg.xy, 4096.0 ) / 21.0, i = floor( c ), f = fract( c ) - 0.5; float h1 = lgH( i ), h2 = lgH( i + 37.0 ), fc = max( length( dFdx( c ) ), length( dFdy( c ) ) ); vec2 dv = normalize( vLg.xy - cameraPosition.xz ), e = f - ( vec2( h2, lgH( i + 91.0 ) ) - 0.5 ) * 0.5; float al = dot( e, dv ), ac = dot( e, vec2( -dv.y, dv.x ) );
          float w = ( 1.0 - smoothstep( 0.6, 1.0, length( vec2( ac / ( 0.08 + 0.22 * h2 ), al / 0.10 ) ) ) ) * step( 1.0 - 0.16 * lgS, h1 ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * vec3( 0.56, 0.66, 0.74 ), w * 0.85 * ( 1.0 - smoothstep( 0.5, 2.5, fc ) ) ); } }
      { vec2 q = mod( vLg.xy, 4096.0 ); float fw = max( fwidth( q.x ), fwidth( q.y ) ), big = lgN( q / 95.0 ), mid = lgN( q / 31.0 + 7.0 ), sm = mix( lgN( q / 9.0 + 3.0 ), 0.5, smoothstep( 4.0, 16.0, fw ) ), wd = smoothstep( 0.26, 0.50, big * 0.7 + mid * 0.42 );
        float lsn = smoothstep( 0.42, 0.58, vColor.r ); /* v15.78f441 雪の日は、雪の田畑と葉の落ちた林の色（雪景色の奥に、緑の帯が見えた：高山） */ diffuseColor.rgb *= mix( vec3( 1.0 ), mix( mix( vec3( 1.02, 1.04, 0.86 ), vec3( 0.40, 0.60, 0.50 ), wd ) * ( 0.72 + 0.56 * sm ), mix( vec3( 1.0 ), vec3( 0.60, 0.585, 0.58 ), wd * 0.85 ) * ( 0.88 + 0.24 * sm ), lsn ), vLg.z );
        diffuseColor.rgb = mix( diffuseColor.rgb, mix( lgHz, lgC * vec3( 0.86, 1.10, 0.66 ) * ( 0.46 + 0.22 * big + 0.20 * mid + 0.12 * sm ), 0.92 ), vLg.z * lgV * ( 1.0 - lsn ) * smoothstep( 120.0, 560.0, length( vLg.xy - cameraPosition.xz ) ) ); }`).replace('#include <fog_fragment>', `#ifdef USE_FOG
      gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, mix( 0.48 * exp( min( 0.0, vLy / length( vLg.xy - cameraPosition.xz ) ) / 0.021 ), smoothstep( fogNear, fogFar, vFogDepth ) * 0.42, vLg.z ) ); if ( yuK > 0.0 && lgE > 0.0 ) gl_FragColor.rgb = yuuS( gl_FragColor.rgb, vec3( vLg.x - cameraPosition.x, vLy, vLg.y - cameraPosition.z ), lgE );
      #endif`); }; m.customProgramCacheKey = () => 'landRing451'; return m; };
  const floorSea = (fl, H0, R, s) => { if (!fl) return; const P = fl.geometry.attributes.position, C = fl.geometry.attributes.color, NR = P.count / 2 - 1, snF = snowAmt(R, 0) > 0.35, cL = new T.Color(snF ? '#dde4ec' : SEASON === 'winter' ? '#6c684e' : SEASON === 'autumn' ? '#70663a' : SEASON === 'spring' ? '#4a6f4a' : '#38632f' /* v15.78f382 奥の田の色に近づける（暗い緑の帯に見えた） */), cS = new T.Color(iceBox() ? ICE_C : seaHex(R, true)), cIc = new T.Color(ICE_C); // v15.78f25/f96 遠い地面の輪も季節・雪に合わせる
    let hs = 0; for (const sd of [-1, 1]) { const n = seaNat(R, s, sd); if (n) hs = Math.max(hs, n.hs); }
    const nr = []; if (R && R.F && s != null) for (const sd of [-1, 1]) { const q = landRows(R, s), rs = sd === (R.dir || 1), sw = (r) => [0, 1, 2].some((j) => { const v = r[(rs ? 4 : 1) + j]; return v === 14 || v === 15; }), o = q ? sw(q.a) && sw(q.b) ? 90 /* v15.78f314 表の升目が海の所も */ : seaDist(q, rs) : 0; if (o > 0 && o < 720) { const ph = R.F(R.uDep + s * (R.dir || 1)).phi; nr.push([sd * Math.sin(ph), sd * Math.cos(ph), q && lakeIce() && (q.a[rs ? 46 : 45] || q.b[rs ? 46 : 45] || iceBox()) ? 1 : 0]); } } // v15.78f114 すぐ先が海の側は、遠い地面の輪も海の色に（4kmごとの点では抜けていた）
    // v15.78f419 海ぞいのカーブの先も海に：前後2kmの線路の形と、本物の海岸線までの距離から、560m先と760m先が海かを見る（遠い輪の陸が、入り江の海の上に四角い平地になって出ていた：忠海）
    const cv = nr.length && R.landSegs ? (() => { const D = R.dir || 1, P0 = R.F(R.uDep + s * D), pt = []; for (let q = -2000; q <= 2000; q += 80) { const l = s + q < 0 ? null : landRows(R, s + q); if (!l) continue; const F = R.F(R.uDep + (s + q) * D); pt.push([F.x - P0.x, F.z - P0.z, Math.sin(F.phi), Math.cos(F.phi), seaDist(l, D === -1), seaDist(l, D === 1)]); }
      return (an) => [560, 760].every((r) => { const x = Math.cos(an) * r, z = Math.sin(an) * r; let b = 1e9, ok = false; for (const p of pt) { const dx = x - p[0], dz = z - p[1], d2 = dx * dx + dz * dz; if (d2 < b) { b = d2; const o = dx * p[2] + dz * p[3], sd = o < 0 ? p[4] : p[5]; ok = sd > 0 && sd < 440 && Math.abs(o) > sd + 20; } } return ok; }); })() : null;
    for (let i = 0; i <= NR; i++) { const an = i / NR * Math.PI * 2, sea = H0[Math.round(i / NR * (H0.length - 1))] < 0 || nr.some(([x, z]) => Math.cos(an) * x + Math.sin(an) * z > 0.2) || (cv && cv(an)), c = sea ? (nr.some(([x, z, f]) => f && Math.cos(an) * x + Math.sin(an) * z > 0.2) ? cIc : cS) : cL; for (const k of [0, 1]) { const v = i * 2 + k; P.setY(v, sea ? (-4.5 - hs) / 4.2 : -14) /* v15.78f59d 近い海より少し下に（近い海の上に遠い海の輪が段になって見えた） */; C.setXYZ(v, c.r, c.g, c.b); } }
    { const uV = fl.material.userData.uV; if (uV && uV.s) { const h = R && !iceBox() ? surfH(R) : 0; uV.s.value = h >= 0.6 ? Math.min(1.3, h) : 0; } }
    fl.userData.seaY = (-4.5 - hs) / 4.2; fl.userData.nr = nr; /* v15.78f314 すぐ先が海の側の向き（入り江の岸を描く） */ P.needsUpdate = true; C.needsUpdate = true; };
  const demRings = (ang, beta, urban) => { const ND = ang.length / 3, N = 240, RR = [150, 175, 205];
    return RR.map((Rr, b) => { const H = new Float32Array(N + 1); if (b === 0 && ang.d) { H.d = new Float32Array(N + 1); for (let i = 0; i <= N; i++) { const f = ((((beta + (i / N) * 360) % 360) + 360) % 360) / 1.5, j = Math.floor(f) % 240, t = f - Math.floor(f); H.d[i] = ang.d[j] + (ang.d[(j + 1) % 240] - ang.d[j]) * t; } } /* v15.78f310 近い山なみの稜線までの距離 */
      for (let i = 0; i <= N; i++) { const f = ((((beta + (i / N) * 360) % 360) + 360) % 360) / (360 / ND), j = Math.floor(f) % ND, j2 = (j + 1) % ND, t = f - Math.floor(f), A = ang[b * ND + j], B = ang[b * ND + j2];
        if (A < 0 && B < 0) { H[i] = -1.4; continue; }
        if (A < 0 || B < 0) { const pos = A < 0 ? B : A, u = A < 0 ? (t - 0.22) / 0.78 : (0.78 - t) / 0.78; H[i] = u <= 0 ? -1.4 : Math.max(0, Math.tan(pos * smo(u) * Math.PI / 180) * Rr - urban * (b === 0 ? 6 : 3)); continue; } // v15.78f93 遠くの山なみの端が垂直の崖のように切れて黒い影が入っていたのをなだらかに下ろす
        H[i] = Math.max(0, Math.tan((A + (B - A) * t) * Math.PI / 180) * Rr - urban * (b === 0 ? 6 : 3)); }
      H[N] = H[0]; return H; }); };
  const demSkyStation = (name, beta, urban) => { const D = window.JNR_1981_DEM; if (!D || !name) return null;
    for (const key in D.s) { const [u, v] = key.split('|'); if (u !== name && v !== name) continue; const P = demSkyPts(key); if (!P) continue; return demRings(u === name ? P.pts[0] : P.pts[P.pts.length - 1], beta, urban); }
    return null; };
  // 走る距離 s の山なみ（区間の4kmごとの点のあいだをまぜる）
  const demSkyRide = (R, s) => { const D = window.JNR_1981_DEM, Ls = R.landSegs; if (!D || !Ls || !Ls.length || R.beta == null) return null; let g = Ls[0]; for (const q of Ls) if (q.s0 <= s) g = q;
    const N = g.rows.length, k = Math.max(0, Math.min(N - 1, Math.floor((s - g.s0) / g.Dtot * N))), m = (g.meta || []).find((q) => q.k0 <= k && k <= q.k1); if (!m) return null;
    const P = demSkyPts(m.key); if (!P) return null; const L = P.ss[P.ss.length - 1], se = (m.ia + (k - m.k0) * m.st + 0.5) / m.n * L;
    let j = 0; while (j < P.ss.length - 2 && P.ss[j + 1] <= se) j++; const t = Math.max(0, Math.min(1, (se - P.ss[j]) / Math.max(1, P.ss[j + 1] - P.ss[j]))), a = P.pts[j], b = P.pts[Math.min(P.pts.length - 1, j + 1)];
    const ang = a.map((x, i) => (x < 0 || b[i] < 0 ? (t < 0.5 ? x : b[i]) : x + (b[i] - x) * t)); if (a.d && b.d) ang.d = a.d.map((x, i) => x + (b.d[i] - x) * t);
    return demRings(ang, R.beta, R.urban || 0); };
  const setRidge = (e, H0) => { const { m, R, N, ROWS } = e, P = m.geometry.attributes.position, C = m.geometry.attributes.color, UV = m.geometry.attributes.uv, uK = 4 / (Math.PI * 2 * R); e.H0 = H0;
    const snL = e.band < 2 && FUJI.rel(SNOW_LAT, SNOW_LON).d < 45 ? Math.max(1750, snowLine()) /* v15.78f164 愛鷹山や箱根が真っ白になって、富士山とつながって見えた */ : snowLine(), snS = [20, 69, 120][e.band] || 69, mc = m.material.color, sT = e.snowT; // v15.78f44 季節と緯度の雪線より高い山の頂に雪（大山・富士山・北アルプス・大雪山）
    const sea0 = (i) => H0[((i % N) + N) % N] <= -10, H = H0.map((h, i) => { if (h <= -10) return sea0(i - 1) && sea0(i + 1) ? h : -1.5; let k = 9; for (let d = 1; d < 9; d++) if (sea0(i - d) || sea0(i + d)) { k = d; break; } return k < 9 && h > 0 ? h * smo((k - 0.3) / 8.5) : h; }); /* v15.78f93 島や岬の端・山なみの落ち込みをなだらかに */
    const cliff = new Uint8Array(N + 1);
    for (let i = 0; i < N; i++) { const hi = H[i], hp = H[(i + N - 1) % N], hn = H[(i + 1) % N]; if (hi > -10 && ((hp > -10 && Math.abs(hi - hp) > 6 && Math.min(hi, hp) <= 0.5) || (hn > -10 && Math.abs(hi - hn) > 6 && Math.min(hi, hn) <= 0.5))) for (let d = -3; d <= 3; d++) cliff[(i + d + N) % N] = 1; }
    for (let pass = 0; pass < 2; pass++) { const tmp = Float32Array.from(H); for (let i = 0; i < N; i++) if (cliff[i] && tmp[i] > -10) { const a = tmp[(i + N - 1) % N], b = tmp[(i + 1) % N]; if (a > -10 && b > -10) H[i] = 0.25 * a + 0.5 * tmp[i] + 0.25 * b; } H[N] = H[0]; }
    const at = (i) => H[((i % N) + N) % N], sF = e.seaM && e.seaF ? e.seaF() : null, seC = (i) => sF && e.seaM[i % N] && !(e.band > 0) /* 近い帯だけ、頂点の色で海に */; if (sF && e.band > 0) for (let i = 0; i <= N; i++) if (e.seaM[i % N]) H[i] = 0.15; /* v15.78f316 海の列は、水平線の少し上まで。陸の形は rc の3つ目（稜線の高さ、海は水平線より下）で切る（海の列が空の色の板になって、島の両はしが白くぼけ、浮いて見えた）。海の色はシェーダーで塗る */
    const RHa = m.geometry.attributes.rh; if (RHa) { RHa.needsUpdate = true; if (m.userData.hz && e.haze) m.userData.hz.value.copy(e.haze); }
    const RDa = m.geometry.attributes.rd; if (RDa) { for (let i = 0; i <= N; i++) { const v = (e.band === 0 ? (e.dC ? 0.03 + 0.24 * (e.dC[i] * 0.5 + (e.dC[(i + 1) % N] + e.dC[(i + N - 1) % N]) * 0.25) : 0.08) * Math.min(1, 0.1 + 0.2 * Math.max(0, H[i % N])) : e.band === 1 ? 0.30 : 0.42) * (SEASON === 'winter' ? 0.55 : 1) /* 冬は空気が澄む */ + (e.band === 0 ? 0.005 : 0); for (let r = 0; r <= ROWS; r++) RDa.setX(i * (ROWS + 1) + r, seC(i) ? 0 : v); } RDa.needsUpdate = true; } /* v15.78f310 遠い稜線ほどかすませる */
    const RCa = m.geometry.attributes.rc; if (RCa) { if (sF) { m.userData.s0.value.copy(sF[0]); m.userData.s1.value.copy(sF[1]); m.userData.sy.value.set(sF[2], m.scale.x); }
      for (let i = 0; i <= N; i++) { let k = 18; if (sF) for (let d = 0; d < 18; d++) if (sea0(i - d) || sea0(i + d)) { k = d; break; } const c = e.band > 0 ? (sF && e.s0M && e.s0M(i) ? 0 : 1.01) : k > 17 ? 1.01 : Math.max(0, k - 1) / 16; /* 遠い島や山も、すそを海の色で切る */ let by = 0; if (sF && e.band === 0 && e.fl && e.fl.userData.nr) { const an = i / N * Math.PI * 2; for (const [x, z] of e.fl.userData.nr) by = Math.max(by, smo((Math.cos(an) * x + Math.sin(an) * z - 0.2) / 0.22)); } for (let q = 0; q <= ROWS; q++) RCa.setXY(i * (ROWS + 1) + q, c, by); /* by＝手前が海（入り江）の強さ */ } RCa.needsUpdate = true; }
    const RKa = m.geometry.attributes.rk; if (RKa) { for (let i = 0; i <= N; i++) { let q = 0; for (let d = -4; d <= 4; d++) q += Math.max(0, at(i + d)); const w = 0.5 + 0.5 * smo((q / 9 - 6) / 20); for (let r = 0; r <= ROWS; r++) RKa.setX(i * (ROWS + 1) + r, seC(i) ? 1 : w); } RKa.needsUpdate = true; }
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, h = H[i];
      // v15.74k5 山肌の陰影：尾根は明るく谷筋は暗く、斜面の向きで片側に日が当たる、森のまだら
      const base = 0.95 + nz2(i * 0.12 + (e.seed || 0), 3.7) * 0.1 /* v15.78f261 縦の列ごとの明るさの差をほとんどなくす（山全体が縦すじの幕に見えた）。陰影は絵(ridgeTex)で */, hb = h > 0 ? (nz2(i * 1.9 + (e.seed || 0) * 3, 0.5) - 0.5) * Math.min(1.6, h * (e.band > 0 ? 0.2 : 0.08)) : 0; // hb：木の並ぶ稜線のでこぼこ
      if (RCa) for (let r = 0; r <= ROWS; r++) RCa.setZ(i * (ROWS + 1) + r, sF && e.band > 0 ? (e.seaM[i % N] ? -1 : Math.max(0, h) + 0.32 + hb) : 99);
      let sN = 0; if (e.band === 0 && h < 7) for (let d = -6; d <= 6; d++) if (at(i + d) <= -10 || (e.seaM && e.seaM[(i + d + N) % N])) { sN = 1; break; } const hu = e.band === 0 && h > -10 && !sN && h < 7 ? 7 : h; if (RDa && sN) for (let r = 0; r <= ROWS; r++) { const q = i * (ROWS + 1) + r; if (RDa.getX(q) > 0) RDa.setX(q, 0.003); } /* v15.78f310 山のない向きは、奥の木立のぶんだけ高くしておく（木のない所はシェーダーで消す） */ for (let r = 0; r <= ROWS; r++) { const t = r / ROWS, rr = R - t * t * 22, y = hu > h ? (r === 0 ? -14 : -2 + Math.sqrt(t) * (hu + 2.3)) : h <= -10 ? -30 : r === 0 ? -14 : h < 0 ? -2 + t * (h + 2) : -2 + Math.sqrt(t) * (h + 2.3) + (r === ROWS ? hb : 0); /* v15.78f20 山なみの裾は地面の輪（-14）までおろす */ P.setXYZ(i * (ROWS + 1) + r, Math.cos(a) * rr, y, Math.sin(a) * rr); if (RHa) RHa.setXY(i * (ROWS + 1) + r, h > 0 || hu > h ? (y + 2) / (Math.max(0, h) + 2.3) : 0, seC(i) ? 0 : Math.max(0, h)); if (UV) { if (seC(i)) UV.setXY(i * (ROWS + 1) + r, Math.round(i / N * 4) + 0.004, 0.008); else UV.setXY(i * (ROWS + 1) + r, i / N * 4 + (e.band || 0) * 0.37, 0.06 + (y + 2) * uK * 2); }
        if (C) { const v = (UV ? (0.84 + 0.16 * t) / 0.7 : 0.62 + 0.38 * t) * base * (0.94 + nz2(i * 0.9 + 11, r * 1.7 + (e.seed || 0)) * 0.12); /* v15.78f121 山肌のひだと森は絵(ridgeTex)で。頂点の色だけだと縦じまの壁に見えた */ let cr = v, cg = v * 1.01, cb = v * 0.98; if (sT && (e.band > 0 || snL < 0) && h > 0 && r > 0 && snL < 9e4) { const ln = snL * (0.92 + nz2(i * 0.47 + (e.seed || 0), 2.3) * 0.16) - (i % 5 === 0 ? 0 : (nz2(i * 2.3, r * 1.1) - 0.5) * snL * 0.12), w = Math.max(0, Math.min(1, (y * snS + 100 - ln) / 90)) * (snL < 0 ? 0.40 + 0.45 * Math.min(1, Math.max(0, y * snS - 250) / 900) : 1); /* v15.78f142 雪国の冬は、遠い山もふもとから雪（林の色は残す） */ if (w > 0) { const f = (0.86 + 0.14 * base) * (0.9 + 0.1 * t) / (UV ? 0.78 : 1); cr += w * (sT.r * f / Math.max(0.02, mc.r) - cr); cg += w * (sT.g * f / Math.max(0.02, mc.g) - cg); cb += w * (sT.b * f / Math.max(0.02, mc.b) - cb); } } if (UV && e.haze && h > 0) { const w = Math.pow(1 - t, 1.6) * [0.09, 0.2, 0.22][e.band || 0] / 0.7; cr += w * (e.haze.r / Math.max(0.02, mc.r) - cr * 0.7); cg += w * (e.haze.g / Math.max(0.02, mc.g) - cg * 0.7); cb += w * (e.haze.b / Math.max(0.02, mc.b) - cb * 0.7); } /* ふもとほどかすむ */ if (seC(i)) { const q = 0.6 * Math.pow(Math.max(0, Math.min(1, (y - sF[2]) / (0.3 - sF[2]))), 1.3); cr = (sF[0].r + (sF[1].r - sF[0].r) * q) / Math.max(0.02, mc.r); cg = (sF[0].g + (sF[1].g - sF[0].g) * q) / Math.max(0.02, mc.g); cb = (sF[0].b + (sF[1].b - sF[0].b) * q) / Math.max(0.02, mc.b); if (UV) { cr /= 0.698; cg /= 0.698; cb /= 0.698; } } C.setXYZ(i * (ROWS + 1) + r, cr, cg, cb); } } }
    P.needsUpdate = true; if (C) C.needsUpdate = true; if (UV) UV.needsUpdate = true; m.geometry.computeBoundingSphere(); };
  const buildScene = (ctx) => {
    const { L, type, name, dirs, electrified } = ctx;
    const scene = new T.Scene();
    scene.background = new T.Color('#9cc7e8');
    scene.fog = new T.Fog('#9cc7e8', 50, 190);
    const hemi = new T.HemisphereLight('#ffffff', '#6b7280', 1.6); scene.add(hemi);
    const sun = new T.DirectionalLight('#fff6e0', 1.6); sun.position.set(30, 60, -20); scene.add(sun); scene.add(sun.target);
    const lamp = new T.PointLight('#fff5dd', 0, 26, 1.2); scene.add(lamp);
    ctx.lights = { hemi, sun, lamp };
    if (Q()) {
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 220; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
      // 空のつつ（地平線ほど明るい・夜は星）。カメラについて動く
      const dome = new T.Mesh(new T.CylinderGeometry(240, 240, 260, 32, 1, true), new T.MeshBasicMaterial({ side: T.BackSide || 1, fog: false, toneMapped: false, depthWrite: false }));
      dome.position.y = 40; dome.renderOrder = -2; dome.userData.keep = true; scene.add(dome);
      const stars = new T.Mesh(new T.CylinderGeometry(235, 235, 120, 32, 1, true), new T.MeshBasicMaterial({ side: T.BackSide || 1, fog: false, toneMapped: false, depthWrite: false, transparent: true, map: starTex(), opacity: 0 }));
      stars.position.y = 126.5; stars.scale.setScalar(1.15); stars.renderOrder = -1; stars.userData.keep = true; scene.add(stars);
      const gc = cv(256, 256), gg = gc.getContext('2d'), gr = gg.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.08, 'rgba(255,255,255,.9)'); for (let k = 0; k <= 12; k++) { const t = 0.25 + k / 12 * 0.75, q = (1 - t) / 0.75; gr.addColorStop(Math.min(1, t), `rgba(255,255,255,${(0.25 * q * q * (0.45 + 0.55 * q)).toFixed(4)})`); } /* v15.78f420 光の輪のふちが、縦の段に見えた */ gg.fillStyle = gr; gg.fillRect(0, 0, 256, 256);
      const glowT = new T.CanvasTexture(gc); glowT.colorSpace = T.SRGBColorSpace; // 太陽のまわりの光のにじみ（朝夕は大きく橙色）
      const glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glowT, transparent: true, blending: 2, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }));
      glow.material.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z = gl_Position.w * 0.99995;'); }; glow.material.customProgramCacheKey = () => 'glowFar'; /* v15.78f446 夕日は、いちばん遠くに（220m先に置いた板だったので、山の手前で光って見えた：水上） */
      glow.userData.keep = true; scene.add(glow);
      ctx.sky = { dome, stars, glow }; scene.fog.near = 30; scene.fog.far = 260; // 遠くほど空気でかすむ
      ctx.pools = [];
    }
    ctx.nightMats = []; ctx.glassMats = [];
    // 窓ガラス：昼は空がうつる黒っぽいガラス、夜は中の明かり
    const glass = (fallback) => { if (!Q()) { const m = new T.MeshBasicMaterial({ color: fallback }); ctx.nightMats.push(m); return m; } const m = new T.MeshStandardMaterial({ color: '#3a4856', roughness: 0.1, metalness: 0.45 }); ctx.glassMats.push(m); return m; };
    const tubeM = new T.MeshBasicMaterial({ color: '#e5e7eb' }); ctx.tubeMat = tubeM;
    const floorAt = (x, y, z) => { if (!ctx.pools) return; let fy = 0.012; if (y > DECK_H + 1) fy = DECK_H + 0.012; else if (L.deckH && y > L.deckH + 1) fy = L.deckH + 0.012; ctx.pools.push({ x, y: fy, z, w: 4.2, d: 4.2 }); };
    const tube = (x, y, z, len) => { floorAt(x, y, z); return box(scene, len || 1.2, 0.06, 0.1, x, y, z, tubeM); };
    const NLL = Q() && window.__SW_NIGHT ? (ctx.nlLines = []) : null; // v15.78f186 夜のホームの明かり（ride_night3d.js の dress）
    const ntube = (x, y, z, len, p) => { if (!NLL) return tube(x, y, z, len); NLL.push({ x0: x - len / 2, x1: x + len / 2, y: y - 0.13, z, p }); y -= 0.1; box(scene, len + 0.06, 0.05, 0.17, x, y + 0.06, z, mat('#c3c5bb')); return box(scene, len, 0.06, 0.1, x, y, z, tubeM); };
    const poleM = mat('#78716c');

    // v15.74z5 地下通路の駅は、階段の穴のところだけ地面と道床をぬく（前は階段の途中に地面の板が見えていた）
    const holes = L.bridge && L.bridge.under ? L.platforms.filter((q) => q.stair).map((q) => [SX0, SX1 + 0.05, q.stair.z0, q.stair.z1]) : [];
    const holed = (x0, x1, z0, z1, fn) => { const hs = holes.filter((h) => h[1] > x0 && h[0] < x1 && h[3] > z0 && h[2] < z1); if (!hs.length) { fn(x0, x1, z0, z1); return; }
      const hx0 = Math.max(x0, Math.min(...hs.map((h) => h[0]))), hx1 = Math.min(x1, Math.max(...hs.map((h) => h[1])));
      if (hx0 > x0) fn(x0, hx0, z0, z1); if (x1 > hx1) fn(hx1, x1, z0, z1);
      let z = z0; for (const h of hs.slice().sort((a, b) => a[2] - b[2])) { const a = Math.max(z0, h[2]); if (a > z) fn(hx0, hx1, z, a); z = Math.max(z, Math.min(z1, h[3])); } if (z1 > z) fn(hx0, hx1, z, z1); };
    const rowS = window.JNR_1981_ALL_STATIONS.all[ctx.stIdx];
    CAR_R = null; if (rowS) { SNOW_LAT = rowS[1]; SNOW_LON = rowS[2]; }
    const regS = rowS ? regionOf(rowS[1], rowS[2]) : 'mild', stSnow = SEASON === 'winter' && !!rowS && snowyAt(rowS[1], rowS[2]), stAut = SEASON === 'autumn' && (regS === 'hokkaido' || regS === 'snow');
    ctx.stSnow = stSnow;
    const landS = rowS && Q() ? landAt(rowS[1], rowS[2], lineBearing(ctx.stIdx, ctx.deps)) : null, ARP = landS ? ARD.plan(rowS, lineBearing(ctx.stIdx, ctx.deps), L, type) : null, urbS = Math.max(type === 'large' ? 0.75 : type === 'small' ? 0 : 0.35, landS ? landS.urban : 0), LF = ARP && urbS <= 0.6 ? (() => { const q = ARD.land(ctx.stIdx, lineBearing(ctx.stIdx, ctx.deps)); return q && ARD.field(q, ARP, L, hashName(name) % 97); })() : null; ctx.LF = LF; const KMT = LF && ARP.small && !L.profile && !NOROAD.has(name) && window.__SW_KAMOTSU ? {} : null; const hK = hashName(`${name}|kamotsu`) >>> 7; if (KMT && hK % 100 < 45) { const pd = window.__SW_KAMOTSU.place(LF, hK); if (pd) { ARP.pads.push(pd, { x0: pd.e * 46 - 3.4, x1: pd.e * 46 + 3.4, z0: ARP.houseF + 6.5, z1: -24 }); KMT.pd = ctx.KP = pd; } } /* v15.78f197 小さな駅の貨物の荷さばき場 */ // v15.78f166 駅のまわり・f167 本物の土地
    const groundM = mat(stSnow ? '#dfe5ec' : stAut ? '#7e7c4e' : '#6f7f50');
    holed(-250, 250, -250, 250, (a, b, c, d) => { if (!Q()) { const g = new T.Mesh(new T.PlaneGeometry(b - a, d - c), groundM); g.rotation.x = -Math.PI / 2; g.position.set((a + b) / 2, -1.0, (c + d) / 2); scene.add(g); return; }
      const nx = Math.max(1, Math.ceil((b - a) / (LF ? 6 : 9))), nz = Math.max(1, Math.ceil((d - c) / (LF ? 6 : 9))), P = [], N = [], U = [], C = [], I = [], bc = new T.Color(stSnow ? '#eef2f7' : SEASON === 'summer' ? '#5f8440' : SEASON === 'spring' ? '#78964a' : SEASON === 'winter' ? '#8c8660' : stAut ? '#9a9054' : '#7c8650'), dc = new T.Color(stSnow ? '#e2e8f0' : SEASON === 'winter' ? '#77694c' : '#7a7048'); // v15.78f122 駅のまわりの地面も車窓と同じ草の絵と色むらに（一色のぼやけた緑だった）
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = a + (b - a) * i / nx, z = c + (d - c) * j / nz, n = fbm(x / 26 + 3, z / 26 + 7), w = Math.max(0, Math.min(0.7, (n - 0.52) * 3.2)), k = 0.86 + n * 0.3; P.push(x, -1.0 - (LF ? LF.dy(x, z) - LF.el(x, z) : 0), z); const sd = LF && LF.any && !stSnow ? Math.max(0, Math.min(1, (LF.past(x, z) + 12) / 6)) : 0; N.push(0, 1, 0); U.push(x, z); C.push((bc.r + (dc.r - bc.r) * w) * k * (1 - sd) + sd * 0.62 * k, (bc.g + (dc.g - bc.g) * w) * k * (1 - sd) + sd * 0.53 * k, (bc.b + (dc.b - bc.b) * w) * k * (1 - sd) + sd * 0.38 * k); }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = i * (nz + 1) + j, q = p + nz + 1; I.push(p, p + 1, q, q, p + 1, q + 1); }
      const ge = new T.BufferGeometry(); for (const [k, A, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) ge.setAttribute(k, new T.BufferAttribute(new Float32Array(A), n)); ge.setIndex(I);
      if (LF && LF.hasH) ge.computeVertexNormals();
      const M = rideMats(), sG = !stSnow && ARP && M.terrG; if (sG) { const nV = P.length / 3, cy = new Float32Array(nV); for (let i = 0; i < nV; i++) cy[i] = ARD.soil(ARP, L, urbS, P[i * 3], P[i * 3 + 2], LF); ge.setAttribute('cty', new T.BufferAttribute(cy, 1)); ge.setAttribute('rvd', new T.BufferAttribute(new Float32Array(nV).fill(60), 1)); ge.setAttribute('wsh', new T.BufferAttribute(new Float32Array(nV), 1)); } /* v15.78f166 土と砂利の構内 */
      const g = new T.Mesh(ge, stSnow ? M.snow || M.terr : sG ? M.terrG : M.terr); g.userData.gnd = true; if (sG) g.userData.keep = true; scene.add(g); }); // keep＝まとめると土の割合(cty)が消える（地下通路の駅だけ緑に戻っていた）
    { const bedM = stSnow || !Q() ? mat(stSnow ? '#e4e9ef' : '#6b6255') : mat('#857c6d', 'stbal'), bz0 = (4.5 + L.zMax) / 2 - (L.zMax - 4.5 + 6) / 2, bz1 = bz0 + (L.zMax - 4.5 + 6); holed(-130, 130, bz0, bz1, (a, b, c, d) => box(scene, b - a, 0.05, d - c, (a + b) / 2, -1.0, (c + d) / 2, bedM)); }
    const plaza = L.regions.find((r) => r.tag === 'plaza');
    box(scene, plaza.x1 - plaza.x0, 1.0, plaza.z1 - plaza.z0, (plaza.x0 + plaza.x1) / 2, -1.0, (plaza.z0 + plaza.z1) / 2, mat(stSnow ? '#bfc6cf' : '#9ca3af'));
    if (type === 'small') { const p = L.regions.find((r) => r.tag === 'path'); box(scene, p.x1 - p.x0, 1.0, p.z1 - p.z0, (p.x0 + p.x1) / 2, -1.0, (p.z0 + p.z1) / 2, stSnow ? mat('#cfd5dd') : mat('#a39d90', 'platsoil')); // f213 前は、うす紫の波板のような絵になっていた
      const nx = name === '道場' ? p.x0 - 0.7 : p.x1 + 0.85; box(scene, 0.1, 2.06, 0.1, nx, 0, p.z0 - 0.4, poleM); sign(scene, signTex(['⇧ のりば'], { bg: '#f3f1e6', fg: '#1b1f24', border: '#3a3f45', w: 256, h: 80 }), 1.0, 0.32, nx, 2.12, p.z0 - 0.46, Math.PI, true); } // v15.74z/f96 ホームへの坂道の入口（ミニ地図と離す）

    const SGO = window.__SW_SHINGO ? window.__SW_SHINGO({ T, cache: matCache, canvasTex, person }) : null; ctx.SGO = SGO;
    const MST = Q() && window.__SW_MAST ? window.__SW_MAST({ T, cache: matCache, canvasTex }) : null;
    const EK = MST && window.__SW_EKI && type !== 'large' && !L.profile ? window.__SW_EKI({ T, cache: matCache, canvasTex, box, boxGeo, mat, cyl, sign, signTex, H: MST.H, mesh: MST.mesh, glassMats: ctx.glassMats, deps: ctx.deps, stLabel: stationLabel }) : null; // v15.78f176 木造の駅舎と駅前
    // 駅前：街灯・赤電話・タクシー・バス停・ポスター
    const lampM = new T.MeshBasicMaterial({ color: '#9ca3af' }); ctx.nightMats.push(lampM);
    const BRP = Q() && type === 'large' && L.building && window.__SW_BIRU && window.__SW_EKI, EP = EK || (Q() && window.__SW_EKI ? window.__SW_EKI({ T, cache: matCache, canvasTex, box, boxGeo, mat, cyl, sign, signTex, H: {} }) : null); // v15.78f189 大きな駅の広場は、駅舎といっしょに作る
    if (EP && type !== 'small') EP.apron(scene, plaza, stSnow ? mat('#cfd5dd') : null);
    if (!EK && !BRP) for (const x of [-12, 12]) { box(scene, 0.15, 4.5, 0.15, x, 0, plaza.z0 + 4, poleM); box(scene, 0.6, 0.15, 0.3, x, 4.5, plaza.z0 + 4, lampM); if (ctx.pools) ctx.pools.push({ x, y: 0.012, z: plaza.z0 + 4, w: 9, d: 9 }); }
    if (!EK && (!Q() || type === 'small')) box(scene, 0.6, 1.4, 0.5, plaza.x1 - 3, 0, plaza.z0 + 6, mat('#dc2626'));
    if (!EK && (!Q() || type === 'small')) sign(scene, signTex(['公衆電話'], { bg: '#dc2626', fg: '#fff', w: 256, h: 64 }), 0.7, 0.18, plaza.x1 - 3, 1.65, plaza.z0 + 5.74, Math.PI);
    ctx.EKon = !!EK; L.stName = name; if (EK) plazaEK(scene, plaza, L, EK, { stSnow, urb: urbS, lampM, ctx });
    else if (BRP) { } else if (Q() && type !== 'small') plazaQ(scene, plaza, type, L.look);
    else if (type !== 'small') {
      carQ(scene, plaza.x0 + 7, plaza.z0 + 8, 0, '#f59e0b', 'taxi');
      box(scene, 0.12, 2.2, 0.12, plaza.x0 + 4, 0, plaza.z1 - 3, poleM);
      sign(scene, signTex(['国鉄バス', { text: 'のりば', size: 30 }], { bg: '#1d4ed8', fg: '#fff', w: 256, h: 160 }), 0.8, 0.5, plaza.x0 + 4, 2.3, plaza.z1 - 3, Math.PI, true);
    } else {
      box(scene, 3.0, 1.6, 0.1, -16, 0, -10, mat('#f8fafc'));
      sign(scene, signTex(['国鉄で行こう', { text: `${SEASON_W()}の旅`, size: 40 }], { bg: '#b45309', fg: '#fff', w: 256, h: 160 }), 1.2, 0.75, -16, 0.9, -10.06, Math.PI);
    }

    // レール・枕木・架線
    const railM = mat('#57534e'), sleeperM = Q() && type !== 'small' ? mat('#7a756b', 'concrete') : mat('#5b4636'); // 大きな駅の本線はPC（コンクリート）まくら木
    const railW = mat('#5f4a3d'), railTopM = Q() ? (matCache.railTop || (matCache.railTop = new T.MeshStandardMaterial({ color: '#b9b6b0', roughness: 0.32, metalness: 0.75 }))) : railM;
    L.tracks.forEach((t) => {
      for (const s of [-0.53, 0.53]) if (!Q()) boxL(scene, 260, 0.15, 0.08, 0, -0.95, t.zc + s, railM);
        else { boxL(scene, 260, 0.03, 0.13, 0, -0.935, t.zc + s, railW); boxL(scene, 260, 0.08, 0.024, 0, -0.91, t.zc + s, railW); boxL(scene, 260, 0.045, 0.068, 0, -0.845, t.zc + s, railW); } // v15.78f174 底・腹・頭のあるレール
      if (Q()) { boxL(scene, 260, 0.012, 0.06, 0, -0.80, t.zc - 0.53, railTopM); boxL(scene, 260, 0.012, 0.06, 0, -0.80, t.zc + 0.53, railTopM); }
      for (let x = -120; x <= 120; x += Q() ? 0.68 : 1.8) box(scene, 0.22, 0.08, 2.1, x, Q() ? -0.988 : -1.0, t.zc, sleeperM);
      if (Q()) { // v15.74s 道床：線路ごとに砂利を台形に盛る（肩が斜めに落ちて、線路の列が見分けられる）
        const sec = [[-1.95, -0.96], [-0.72, -0.932], [0.72, -0.932], [1.95, -0.96]]; // v15.78f174 これまでは下の板にかくれて見えていなかった。レールの間は鉄粉のさび色
        for (let k = 0; k < 3; k++) { const [z0, y0] = sec[k], [z1, y1] = sec[k + 1], X0 = -130, X1 = 130, a = [X0, y0, t.zc + z0], b = [X1, y0, t.zc + z0], c = [X1, y1, t.zc + z1], d = [X0, y1, t.zc + z1];
          const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(new Float32Array([...a, ...c, ...b, ...a, ...d, ...c]), 3)); bg.setAttribute('uv', new T.BufferAttribute(new Float32Array([X0, z0, X1, z1, X1, z0, X0, z0, X0, z1, X1, z1]), 2)); bg.computeVertexNormals();
          const m = new T.Mesh(bg, mat(stSnow ? '#a9a5a0' : k === 1 ? '#87725f' : '#978a79', 'stbal')); m.receiveShadow = true; scene.add(m); }
      }
      if (electrified && !MST) boxL(scene, 260, 0.03, 0.03, 0, 4.6, t.zc, mat('#292524'));
      if (electrified && Q() && !MST) { boxL(scene, 260, 0.025, 0.025, 0, 5.45, t.zc, mat('#292524')); for (let x = -118; x <= 118; x += 5) box(scene, 0.015, 0.85, 0.015, x, 4.6, t.zc, mat('#292524')); } // ちょう架線とハンガー
    });
    ctx.sigs = MST && window.__SW_SIDE ? window.__SW_SIDE({ T, cache: matCache, MST, light: LIGHT }).build(scene, { L, type, snowy: stSnow, season: SEASON, code: hashName(name) % 997, wire: electrified, ramp: mat(stSnow ? '#dfe4ea' : type === 'small' ? '#a39c8c' : '#8f8b82', type === 'small' ? 'platsoil' : 'asphalt2') }) : null; // v15.78f175 線路わきの物
    if (electrified && MST) MST.build(scene, { tracks: L.tracks.map((t) => t.zc), zs: [L.platforms.length && L.platforms[0].z0 < 0.1 ? -0.42 : L.tracks[0].zc - 2.4, L.zMax + 0.6], xs: [-100, -60, -20, BX1 + 2.4, 60, 100], base: () => -1.0, big: type === 'large' || (type === 'medium' && hashName(name) % 2 === 0), no0: 101 + hashName(name) % 380 }); // v15.78f174
    else if (electrified) {
      const zs = [L.tracks[0].zc - 2.4, L.zMax + 0.6];
      for (let x = -120; x <= 120; x += 40) {
        zs.forEach((zz) => box(scene, 0.25, 6.0, 0.25, x, -1.0, zz, poleM));
        box(scene, 0.15, 0.2, zs[1] - zs[0], x, 4.9, (zs[0] + zs[1]) / 2, poleM);
      }
    }

    // ホーム
    const platM = mat('#b8b2a7'), edgeM = mat('#f5f5f4'), roofM = mat(canopyCol(name), 'corrugated'); // v15.78f179 ホームの屋根：1974〜78年の空中写真（25駅）では、ほとんどが白っぽい灰色か、うすよごれた灰色
    const up = dirs.find((d) => d.canUp), dn = dirs.find((d) => d.canDown);
    const { prevSt, nextSt } = (() => {
      const A = window.JNR_1981_ALL_STATIONS, adj = edgeGraph();
      const ptNm = (pt) => (pt && pt[2] >= 0 && A.all[pt[2]] ? A.all[pt[2]][0] : '');
      if (rowS && rowS[5] !== -1) {
        for (const u in adj) for (const e of adj[u]) {
          const j = e.pts.findIndex((pt) => pt[2] === ctx.stIdx);
          if (j >= 0) {
            const p0 = e.pts[j - 1], p1 = e.pts[j + 1];
            return { prevSt: p0 ? (p0[2] >= 0 ? ptNm(p0) : stationLabel(u)) : '', nextSt: p1 ? (p1[2] >= 0 ? ptNm(p1) : stationLabel(e.to)) : '' };
          }
        }
      } else if (rowS && rowS[4]) {
        const h = rowS[4], ln = dirs[0] && dirs[0].line;
        if (ln && ln.segs) for (const seg of ln.segs) {
          const m = seg.indexOf(h); if (m < 0) continue;
          const isLoop = seg[0] === seg[seg.length - 1];
          const uH = m > 0 ? seg[m - 1] : isLoop ? seg[seg.length - 2] : null;
          const dH = m < seg.length - 1 ? seg[m + 1] : isLoop ? seg[1] : null;
          const nb = (toH) => { if (!toH) return ''; const e = (adj[h] || []).find((q) => q.to === toH); return e && e.pts.length > 2 && e.pts[1][2] >= 0 ? ptNm(e.pts[1]) : stationLabel(toH); };
          return { prevSt: nb(uH), nextSt: nb(dH) };
        }
      }
      return { prevSt: '', nextSt: '' };
    })();
    const nmL = prevSt ? `◀ ${prevSt}` : (up ? `◀ ${up.shortUp}${/回り/.test(up.shortUp) ? '' : '方面'}` : '');
    const nmR = nextSt ? `${nextSt} ▶` : (dn ? `${dn.shortDown}${/回り/.test(dn.shortDown) ? '' : '方面'} ▶` : '');
    const HL = Q() && window.__SW_HALL && type === 'large' && L.building ? window.__SW_HALL({ T, cache: matCache, box, boxGeo, mat, cyl, sph, sign, signTex, canvasTex, person, tube: ntube, seed: hashName(name) }) : null; // v15.78f188 大きな駅の待合室
    const KS = Q() && window.__SW_KIOSK ? window.__SW_KIOSK({ T, box, mat, canvasTex, sign, signTex, person, cyl, cache: matCache, tube: ntube, crew: ctx.crew = [] }) : null; // v15.78f187 ホームの売店と駅弁の売り場
    const EKM = Q() && window.__SW_EKIMEI ? window.__SW_EKIMEI({ T, box, mat, canvasTex, sign, cache: matCache }) : null; // v15.78f183 当時の国鉄の駅名標
    const nmTex = EKM ? (() => { const A = window.JNR_1981_ALL_STATIONS.all, me = A[ctx.stIdx], be = lineBearing(ctx.stIdx, ctx.deps), on = (n) => { const i = n ? EKM.find(n, ctx.stIdx) : -1; return i < 0 ? 0 : Math.cos((brgOf({ lat: me[1], lon: me[2] }, { lat: A[i][1], lon: A[i][2] }) - be) * Math.PI / 180); }; const a = on(prevSt), b = on(nextSt), sw = (prevSt ? a : -b) > (nextSt ? b : -a), [mi, pl] = sw ? [nextSt, prevSt] : [prevSt, nextSt]; // 札の右と左は、その駅が本当にある方へ（表と裏で入れかわる）
      return [EKM.tex(name, ctx.stIdx, mi, pl), EKM.tex(name, ctx.stIdx, pl, mi)]; })() : canvasTex(768, 256, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f2937'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#111827'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 110px "Hiragino Mincho ProN","Yu Mincho",serif'; g.fillText(name, w / 2, h * 0.38, w - 60);
      g.fillStyle = '#1d4ed8'; g.fillRect(16, h * 0.68, w - 32, 10);
      g.fillStyle = '#111827'; g.font = `bold 36px ${FONT}`;
      g.textAlign = 'left'; g.fillText(nmL, 30, h * 0.85, w / 2 - 40);
      g.textAlign = 'right'; g.fillText(nmR, w - 30, h * 0.85, w / 2 - 40);
    });
    const underSt = L.bridge && L.bridge.under;
    const PLT = Q() && window.__SW_PLAT ? window.__SW_PLAT({ T, box, mat, canvasTex, cache: matCache }) : null, pSeed = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 5), postM = type === 'large' ? poleM : mat('#75664f', 'postwood'); // v15.78f171 ホームの床・側面・柱
    const KKU = PLT && type !== 'small' && window.__SW_KOUKOKU ? window.__SW_KOUKOKU({ T, box, mat, canvasTex, sign, cache: matCache, FONT }) : null; // v15.78f218 ホームの広告の板
    const HK = PLT && window.__SW_HOMEKO ? window.__SW_HOMEKO({ T, box, mat, canvasTex, sign, cyl, cache: matCache, FONT }) : null; // f205 番線の札・洗面台・木箱
    const UW = PLT && type === 'medium' && window.__SW_UWAYA ? window.__SW_UWAYA({ T, box, mat, canvasTex, sign, cache: matCache, FONT }) : null, uwS = Math.abs(hashName(`${name}|uw`)), imab = /^今治/.test(name), uwP = UW && (imab || uwS % 5 < 3), KD0 = PLT && L.bridge && window.__SW_KAIDAN ? window.__SW_KAIDAN({ T, mat, canvasTex, cache: matCache }) : null, KD = KD0 && !L.bridge.under ? KD0 : null, KU = KD0 && L.bridge.under ? KD0 : null, kdOpen = imab || uwS % 4 === 0; /* v15.78f259 跨線橋のかべと階段の屋根 */ // v15.78f227 三角の上屋・白い柱・わたり板
    if (PLT) PLT.skirt(scene, plaza, type, pSeed, String(name).replace(/[（(_].*/, '')); // f212 駅前広場の台の側面
    L.platforms.forEach((p) => {
      const zc = (p.z0 + p.z1) / 2;
      if (PLT) { const h = p.len / 2, xa = SX0, xb = SX1 + 0.05; PLT.deck(scene, p, type, underSt ? [[-h, xa, p.z0, p.z1], [xb, h, p.z0, p.z1], [xa, xb, p.z0, p.stair.z0], [xa, xb, p.stair.z1, p.z1]] : [[-h, h, p.z0, p.z1]], pSeed, String(name).replace(/[（(_].*/, ''), stSnow); }
      else if (underSt) { // 地下通路への階段口をあけてホームを置く
        const xa = SX0, xb = SX1 + 0.05, w0 = xa + p.len / 2, w1 = p.len / 2 - xb;
        box(scene, w0, 1.0, p.z1 - p.z0, -p.len / 2 + w0 / 2, -1.0, zc, platM);
        box(scene, w1, 1.0, p.z1 - p.z0, xb + w1 / 2, -1.0, zc, platM);
        if (p.stair.z0 > p.z0) box(scene, xb - xa, 1.0, p.stair.z0 - p.z0, (xa + xb) / 2, -1.0, (p.z0 + p.stair.z0) / 2, platM);
        if (p.z1 > p.stair.z1) box(scene, xb - xa, 1.0, p.z1 - p.stair.z1, (xa + xb) / 2, -1.0, (p.stair.z1 + p.z1) / 2, platM);
      } else box(scene, p.len, 1.0, p.z1 - p.z0, 0, -1.0, zc, platM);
      if (p.concourse) { p.board = null; return; }
      if (!PLT) { if (p.island) boxL(scene, p.len, 0.02, 0.3, 0, 0, p.z0 + 0.45, edgeM);
        boxL(scene, p.len, 0.02, 0.3, 0, 0, p.z1 - 0.45, edgeM); }
      if (Q()) { // v15.74s ホームの線路側：へりの笠石（少し出っぱる）と、その下の影
        const cpM = mat('#c9c5ba'), shM = matCache.platShade || (matCache.platShade = new T.MeshStandardMaterial({ color: '#2e2b27', roughness: 1 }));
        for (const [fz, sg] of p.island ? [[p.z0, -1], [p.z1, 1]] : [[p.z1, 1]]) { boxL(scene, p.len, 0.12, 0.14, 0, -0.115, fz + sg * 0.05, cpM); if (!PLT) boxL(scene, p.len, 0.5, 0.02, 0, -0.95, fz + sg * 0.012, shM); }
      }
      const SHL = type === 'small' && EK && Q(); // v15.78f184 小さな駅：待合所の上に、もう1枚の大きな屋根がかぶさっていた。待合所だけにする
      const roofLen = type === 'small' ? 8 : p.len * 0.55;
      const rx = type === 'small' ? L.shelter.x : -roofLen * 0.1;
      // v15.74z4 階段の口（x=SX0〜BX1、ホームの中央 stair.z0〜z1）には柱を立てない。跨線橋へのぼる階段は屋根をつき抜けるので、そこだけ屋根をあける
      const st = type !== 'small' && p.stair, inStair = (x, m) => st && x > SX0 - m * 1.9 && x < BX1 + m; // 階段の口の手前は広めにあける
      const cut = st && !underSt ? { x0: SX0 + 2.0, x1: BX1 + 0.3 } : null, rz0 = p.z0 + 0.3, rz1 = p.z1 - 0.3;
      const rpieces = []; const rxa = rx - roofLen / 2, rxb = rx + roofLen / 2;
      if (cut) { rpieces.push([rxa, cut.x0, rz0, rz1], [cut.x1, rxb, rz0, rz1]); if (st.z0 - 0.15 > rz0) rpieces.push([cut.x0, cut.x1, rz0, st.z0 - 0.15]); if (rz1 > st.z1 + 0.15) rpieces.push([cut.x0, cut.x1, st.z1 + 0.15, rz1]); }
      else if (!SHL) rpieces.push([rxa, rxb, rz0, rz1]);
      const uwR = UW && p.island && !p.concourse; if (uwR) { const uM = matCache.roofUnder || (matCache.roofUnder = Object.assign(mat('#a7a294', 'corrugated').clone(), { emissive: new T.Color('#5a574e'), emissiveIntensity: 0.38 })); UW.roof(scene, p, rpieces, roofM, uM, stSnow); UW.gable(scene, p, rxa, -1); UW.gable(scene, p, rxb, 1); if (!EKIBEN.has(String(name).replace(/[（(].*/, ''))) UW.nameHang(scene, nmTex, rxa + 6.4, zc + 1.75, 3.1); UW.gutter(scene, p, rxa, rxb, [rxa + 9, rxa + 27]); }
      else for (const [a, b, c, d] of rpieces) if (b - a > 0.05 && d - c > 0.05) box(scene, b - a, 0.15, d - c, (a + b) / 2, 3.3, (c + d) / 2, p === L.platforms[0] ? mat(canopyCol(name, 0), 'corrugated') : roofM);
      if (stSnow && !uwR) for (const [a, b, c, d] of rpieces) if (b - a > 0.05 && d - c > 0.05) box(scene, b - a + 0.05, 0.2, d - c + 0.05, (a + b) / 2, 3.44, (c + d) / 2, mat('#e6ebf2'));
      if (Q()) { // v15.74s 屋根の裏：ホームの照り返しで明るい塗装の天井と、6mおきのはり（真っ黒な板に見えないように）
        const uM = matCache.roofUnder || (matCache.roofUnder = Object.assign(mat('#a7a294', 'corrugated').clone(), { emissive: new T.Color('#5a574e'), emissiveIntensity: 0.38 }));
        if (!uwR) for (const [a, b, c, d] of rpieces) if (b - a > 0.1 && d - c > 0.1) box(scene, b - a - 0.1, 0.02, d - c - 0.1, (a + b) / 2, 3.27, (c + d) / 2, uM);
        if (uwR) for (const s of [-0.6, 0.6]) for (const [a, b, c, d] of rpieces) if (c < zc + s && d > zc + s) box(scene, b - a - 0.1, 0.05, 0.07, (a + b) / 2, 3.25, zc + s, mat('#6f6657')); // 蛍光灯をつる桁
        if (!uwR) for (const [a, b, c, d] of rpieces) if (b - a > 1 && d - c > 0.5) for (let n = Math.max(2, Math.round((d - c) / 1.15)), k = 0; k <= n; k++) box(scene, b - a - 0.14, 0.09, 0.06, (a + b) / 2, 3.18, c + 0.12 + (d - c - 0.24) * k / n, mat('#8a877c')); // 母屋（長さの向きの細い桁）
        const rw = (p.z1 - p.z0) - 0.7;
        for (let x = rxa + 3; x <= rxb - 2 && !SHL; x += 6) if (!(cut && x > cut.x0 - 0.2 && x < cut.x1 + 0.2)) { box(scene, 0.12, 0.22, rw, x, 3.05, zc, uwR ? mat('#6f6657', 'wood') : mat('#78716c')); if (uwR) UW.truss(scene, p, x); }
      }
      for (let x = rxa + 3; x <= rxb - 2 && !SHL; x += 6) {
        if (inStair(x, 1.6)) { for (const sg of p.island ? [-1, 1] : [-1]) { box(scene, 0.18, 3.3, 0.18, x, 0, zc + sg * 1.65, postM); if (uwP) UW.foot(scene, x, zc + sg * 1.65); } continue; } // 階段の両わきに
        box(scene, 0.18, 3.3, 0.18, x, 0, zc, postM); if (uwP) UW.foot(scene, x, zc); if (EKM && type !== 'small' && Math.round((x - rxa - 3) / 6) % 2 === 0) for (const e of [-1, 1]) sign(scene, EKM.tate(name, ctx.stIdx), 0.155, 0.775, x, 1.78, zc + e * 0.096, e > 0 ? 0 : Math.PI); if (PLT) PLT.struts(scene, x, zc, postM, p.island, [[type === 'small' ? 4 : -12, 2.12], [-6, L.profile && L.profile.names ? 1.62 : 0.82]]);
        if (inStair(x + 3, 0.3)) continue; for (const o of NLL ? type === 'large' ? [0.75, 2.25, 3.75, 5.25] : [1.5, 4.5] : [3]) { if (x + o > rxb - 0.7) continue; const q = (type === 'large' ? 0.95 : 1.6) * (p.island ? 1 : 1.7); ntube(x + o, 3.2, zc - 0.6, 1.2, q); if (p.island) ntube(x + o, 3.2, zc + 0.6, 1.2, q); } }
      if (NLL && SHL) for (const e of [-1, 1]) { const x = e * (p.len / 2 - 9.8), z = p.z0 + 0.3; box(scene, 0.13, 4.3, 0.13, x, 0, z, postM); box(scene, 0.07, 0.07, 1.0, x, 4.12, z + 0.45, poleM); box(scene, 0.38, 0.09, 0.38, x, 4.03, z + 0.95, mat('#c9ccc6')); box(scene, 0.32, 0.04, 0.32, x, 3.985, z + 0.95, tubeM); NLL.push({ x0: x - 0.2, x1: x + 0.2, y: 3.96, z: z + 0.95, p: 26 }); } // 小さな駅のホームの灯柱
      const pn = L.profile && L.profile.names;
      const plabel = pn && p.tracks.some((t) => pn[t]) ? p.tracks.map((t) => ({ text: `${t}番線 ${pn[t] || ''}`, size: 34 })) : [`${p.tracks.join('・')}番線`];
      if (!SHL) sign(scene, signTex(plabel, { bg: '#f3f1e6', fg: '#1b1f24', border: '#3a3f45', w: pn ? 512 : 256, h: pn ? 128 : 96 }), pn ? 3.2 : 1.6, pn ? 0.8 : 0.6, -6, 2.8, zc, 0, true);
      for (let x of type === 'small' ? [9] : [-28, 28]) { if (KS && type !== 'small') { const m0 = rx - roofLen / 2 + 6; x = m0 + 6 * Math.round((x - m0) / 6); } // 柱のまん前をよけて、柱と柱のまん中に // v15.74z5 小さな駅は坂道の上り口（x=-12）をさけて
        if (EKM) { const sm = type === 'small'; EKM.stand(scene, nmTex, x, sm ? 0.95 : zc, { s: sm ? 1 : 1.25, top: sm ? 2.2 : 2.35, wood: sm && pSeed % 4 === 1 }); continue; }
        sign(scene, nmTex, 3.0, 1.0, x, 1.9, zc, 0, true);
        box(scene, 0.1, 1.4, 0.1, x - 1.4, 0, zc, poleM); box(scene, 0.1, 1.4, 0.1, x + 1.4, 0, zc, poleM);
      }
      if (!Q()) {
        for (const x of [-16, 34]) box(scene, 2.2, 0.45, 0.5, x, 0, zc + (p.island ? 0 : -1.2), mat('#4a6b96'));
        box(scene, 0.5, 0.9, 0.5, 40, 0, zc + (p.island ? 0 : -1.4), mat('#16a34a'));
      } else { // ベンチ（板の座面・背もたれ・鉄の脚）、くず入れ、灰皿、時刻表、広告
        const kioskX = () => { const pm0 = rx - roofLen / 2 + 6, mid = (t) => { let m = pm0; while (m + 6 <= t + 3) m += 6; return Math.abs(m - t) <= Math.abs(m + 6 - t) || m + 6 + 1.4 > 4 ? m : m + 6; }; return mid(-20); }; // 柱と柱のまん中（柱をよける）
        const bz = zc + (p.island ? 0 : -1.2);
        for (let x of [-16, 34, -44]) { if (x === -16 && KS && (type === 'large' || p.island)) x = kioskX() + 4.5; if (Math.abs(x) > p.len / 2 - 3) continue;
          if (HK) { const bs = Math.abs(hashName(`${name}|isu`)); HK.bench(scene, x, bz, !!p.island, type === 'large' ? [2, 0, 1, 2, 0][bs % 5] : [0, 1, 0, 1, 2][bs % 5], (bs >>> 4) % 12, stSnow && !(typeof rxa === 'number' && x > rxa && x < rxb)); if (!(stSnow && !(x > rxa && x < rxb))) (ctx.isu = ctx.isu || []).push([x, bz, !!p.island]); continue; } // v15.78f220
          for (const lx of [-0.9, 0.9]) box(scene, 0.06, 0.42, 0.42, x + lx, 0, bz, mat('#2a2a2a'));
          for (let k = 0; k < 3; k++) box(scene, 2.2, 0.035, 0.12, x, 0.42, bz - 0.15 + k * 0.15, mat('#4a6b96'));
          if (!p.island) for (let k = 0; k < 2; k++) box(scene, 2.2, 0.1, 0.03, x, 0.62 + k * 0.16, bz - 0.24, mat('#4a6b96'));
        }
        const bin = new T.Mesh(cyl(0.24, 0.22, 0.8, 14), mat('#2f6b3a')); bin.position.set(type === 'small' ? Math.min(40, p.len / 2 - 6) : 40, 0.4, zc + (p.island ? 0 : -1.4)); scene.add(bin);
        const binTop = new T.Mesh(cyl(0.25, 0.25, 0.06, 14), mat('#78716c')); binTop.position.set(bin.position.x, 0.82, bin.position.z); scene.add(binTop);
        const ash = new T.Mesh(cyl(0.04, 0.04, 0.8, 8), mat('#78716c')); ash.position.set(-24, 0.4, zc + (p.island ? 0.6 : -1.5)); scene.add(ash);
        const ashT = new T.Mesh(cyl(0.16, 0.12, 0.12, 14), mat('#c0c4c8')); ashT.position.set(-24, 0.86, ash.position.z); scene.add(ashT);
        if (type !== 'small') { // v15.74s 自動販売機・キヨスク・消火器・水飲み（階段 x=4〜19.5 をよける）
          const kx = kioskX(), vx = kx - 1.95; // v15.74z4 キヨスク・自販機は階段の口（x=4〜）の前をふさがないよう、階段から離して柱のあいだに
          const vz = p.island ? zc : zc - 1.3;
          if (KS) KS.vending(scene, vx, vz, 1); else { box(scene, 1.0, 1.8, 0.7, vx, 0, vz, mat('#b91c1c')); box(scene, 1.04, 0.08, 0.74, vx, 1.8, vz, mat('#78716c')); }
          if (!ctx.vmTex) { ctx.vmTex = canvasTex(256, 460, (g, w, h) => { g.fillStyle = '#7f1d1d'; g.fillRect(0, 0, w, h); g.fillStyle = '#e5e7eb'; g.fillRect(14, 14, w - 28, 200);
            const cans = ['#dc2626', '#f59e0b', '#16a34a', '#1d4ed8', '#7c2d12', '#e5e7eb', '#0f766e', '#ca8a04'];
            for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { g.fillStyle = cans[(r * 6 + c * 5) % cans.length]; g.fillRect(24 + c * 36, 26 + r * 64, 24, 44); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(27 + c * 36, 30 + r * 64, 4, 36); g.fillStyle = '#ef4444'; g.fillRect(28 + c * 36, 72 + r * 64, 16, 6); }
            g.fillStyle = '#1d4ed8'; g.fillRect(14, 222, w - 28, 40); g.fillStyle = '#fff'; g.font = `bold 26px ${FONT}`; g.textAlign = 'center'; g.fillText('冷たい飲みもの', w / 2, 252, w - 40);
            g.fillStyle = '#111'; g.fillRect(150, 290, 70, 26); g.fillRect(40, 380, w - 80, 46); g.fillStyle = '#d4d4d8'; g.fillRect(48, 388, w - 96, 30); }); ctx.vmTex.userData.lit = true; }
          sign(scene, ctx.vmTex, 0.9, 1.62, vx, 0.95, vz + 0.36, 0);
          if (KS && (type === 'large' || p.island)) { const kz = p.island ? zc : zc - 0.95; KS.kiosk(scene, kx + 0.25, kz, 1, { back: true }); ctx.kioskAt = [kx + 0.25, kz]; if (type === 'large' || EKIBEN.has(String(name).replace(/[（(].*/, ''))) { KS.bento(scene, kx - 6, kz, 1); ctx.bentoAt = [kx - 6, kz]; } }
          else if (type === 'large' || p.island) { // キヨスク（ホームの売店）
            const kz = p.island ? zc : zc - 1.1, kM = mat('#e9e4d8');
            box(scene, 2.6, 1.0, 1.3, kx, 0, kz, kM); box(scene, 2.8, 0.06, 1.5, kx, 1.0, kz, mat('#78716c')); box(scene, 2.6, 0.9, 0.9, kx, 1.06, kz - 0.2, kM); box(scene, 2.9, 0.12, 1.6, kx, 2.2, kz, mat('#b91c1c'));
            if (!ctx.kioskTex) { ctx.kioskTex = signTex(['キヨスク', { text: '新聞・雑誌・たばこ・おみやげ', size: 20 }], { bg: '#b91c1c', fg: '#fff', w: 512, h: 112 }); }
            if (!ctx.newsTex) { ctx.newsTex = canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#f5f0e1'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = ['#fefce8', '#fff', '#fde68a', '#fecaca'][i % 4]; g.fillRect(8 + i * 56, 8, 50, 144); g.fillStyle = i % 3 ? '#111' : '#b91c1c'; g.font = `bold 24px ${FONT}`; g.fillText(['報', '知', '日', '刊', '週', '朝', '毎', '読', '夕'][i], 20 + i * 56, 40); g.fillStyle = '#6b7280'; for (let k = 0; k < 6; k++) g.fillRect(14 + i * 56, 56 + k * 14, 38, 4); } }); }
            sign(scene, ctx.kioskTex, 2.6, 0.55, kx, 1.95, kz + 0.66, 0, true); sign(scene, ctx.newsTex, 2.4, 0.75, kx, 1.5, kz + 0.26, 0);
          }
          let fx = rx - roofLen / 2 + 3; while (fx + 6 <= -8) fx += 6; fx += 0.28; const fz = zc; // 柱の足元の消火器
          if (HK) HK.fireBox(scene, fx, fz); else { const ext = new T.Mesh(cyl(0.075, 0.075, 0.44, 10), mat('#dc2626')); ext.position.set(fx, 0.22, fz); scene.add(ext);
          box(scene, 0.03, 0.08, 0.03, fx, 0.44, fz, mat('#1c1917')); }
          const wx = -34, wz = p.island ? zc - 0.3 : zc - 1.6; // 水飲み
          if (HK && type === 'large' && p.stair) { const word = { 神戸: '西出口', 大阪: '中央出口' }[String(name).replace(/[（(].*/, '')] || '出口', tk = (sg) => { const t = p.tracks.find((q) => p.edgeZ && p.edgeZ[q] != null && Math.sign(p.edgeZ[q] - zc) === sg); return t == null ? null : t; }, bay = (t) => { const b0 = rxa + 6; return b0 + 6 * Math.round((t - b0) / 6); };
            for (const [t, dir] of [[-9, 1], [-27, 1], [27, -1]]) { const x = bay(t); if (x < rxa + 1 || x > rxb - 1 || (x > SX0 - 2 && x < SX1 + 2)) continue; HK.guide(scene, x, zc + (p.island ? 1.5 : 0.9), dir, word, tk(-1), tk(1), 3.2, t === -9); /* すぐ横に番線の札があるので、うらは無地 */ } } // v15.78f216 黄色い出口の札
          if (KKU) { const kA = Math.abs(hashName(`${name}|kk`)) % 97 + (parseInt(p.tracks[0], 10) || 0) * 3, b0 = rxa + 6, bay = (t) => b0 + 6 * Math.round((t - b0) / 6); // v15.78f218
            if (p.island) { const q = type === 'large' ? [-15, 39] : [[-15, 21, 27, -27].find((t) => { const x = bay(t); return Math.abs(x - kioskX()) > 4 && x > rxa + 1 && x < rxb - 1 && !(x > SX0 - 2 && x < SX1 + 2); })].filter((t) => t != null); q.forEach((t, i) => { const x = bay(t); if (x > rxa + 1 && x < rxb - 1 && !(x > SX0 - 2 && x < SX1 + 2)) KKU.hang(scene, kA + i * 3, x, zc - 1.45, 3.2); }); }
            const wsh = rxa + 3 + 6 * Math.round((wx - rxa - 6) / 6) + 4.1, used = [[kioskX() + 4.5, 1.2], [-16, 1.2], [34, 1.2], [-44, 1.2], [40, 0.4], [-24, 0.3], [22, 0.8], [28, 1.3], [-28, 1.3], [wsh, 0.8], [46, 3.2]]; // ベンチ・くず入れ・駅名の札・洗面台などをよける
            for (const e of [-1, 1]) { if ((kA >> 1) % 3 === (e < 0 ? 0 : 1)) continue; let m = (e < 0 ? rxa : rxb) + e * 3.5; for (let t = 0; t < 30 && used.some(([x, w]) => Math.abs(x - m) < w + 1.7); t++) m += e * 0.5; if (Math.abs(m) < p.len / 2 - 5) KKU.stand(scene, kA + (e > 0 ? 4 : 9), m, p.island ? zc : zc - 0.9, stSnow); } }
          if (HK) { const p0 = rx - roofLen / 2 + 3, near = (t) => p0 + 6 * Math.round((t - p0 - 3) / 6) + 3; HK.wash(scene, near(wx) + 1.1, p.island ? zc : zc - 1.1);
            const posts = []; for (let x = p0; x <= rx + roofLen / 2 - 2; x += 6) if (!inStair(x, 1.6)) posts.push(x);
            for (const k of new Set([1, posts.length - 2 - (posts.length % 2 ? 0 : 1)])) if (posts[k] != null && Math.abs(posts[k] + 12) > 2.5) for (const t of p.tracks) { const e = p.edgeZ && p.edgeZ[t]; if (e == null) continue; HK.num(scene, t, posts[k], zc + Math.sign(e - zc) * 0.36); }
            posts.forEach((x, i) => { if (i % 3 === 0 && i < posts.length - 1 && Math.abs(x + 12) > 3.4) HK.horn(scene, x, 2.42, zc + 0.3); }); // v15.78f220 拡声器
            if (posts.length > 2) HK.tiger(scene, posts[posts.length - 1], zc);
            if (type === 'large' && p.island && p.len / 2 > 54 && (pSeed + (p.tracks[0] >> 1)) % 3 === 0) HK.crates(scene, near(46) + 0.4, zc, 6, (i) => ((pSeed * 7 + i * 37) % 97) / 97, stSnow); }
          if (!HK) box(scene, 0.35, 0.8, 0.35, wx, 0, wz, mat('#d6d3d1')); if (!HK) box(scene, 0.6, 0.12, 0.45, wx, 0.8, wz, mat('#c0c4c8'));
          const EKT = EK || (window.__SW_EKI && MST && window.__SW_EKI({ T, cache: matCache, canvasTex, box, boxGeo, mat, cyl, sign, signTex, H: MST.H, mesh: MST.mesh, glassMats: ctx.glassMats, deps: ctx.deps, stLabel: stationLabel })), jik = EKT ? ctx.jikT || (ctx.jikT = EKT.timeTex()) : null; // v15.78f216 ホームの時刻表も、この駅の本当の発車時刻に
          if (jik) { box(scene, 1.42, 1.08, 0.05, 22, 1.06, zc + (p.island ? 0.0 : -1.75), mat('#4a5560')); for (const e of [-1, 1]) sign(scene, jik, 1.34, 1.0, 22, 1.6, zc + (p.island ? 0.0 : -1.75) + e * 0.027, e > 0 ? 0 : Math.PI); }
          else sign(scene, signTex([{ text: '時 刻 表', size: 34 }, { text: '上り・下り　平日', size: 22 }, ...Array.from({ length: 5 }, (_, r) => ({ text: '５ ２０ ４０ ５５　６ ０８ ２５ ４４', size: 18, color: '#334155' }))], { bg: '#f8fafc', fg: '#111827', border: '#1e3a8a', w: 384, h: 420 }), 0.9, 1.0, 22, 1.6, zc + (p.island ? 0.0 : -1.75), 0, true);
          box(scene, 0.08, 1.1, 0.08, 22, 0, zc + (p.island ? 0 : -1.75), mat('#78716c'));
        }
      }
      const boardTex = canvasTex(1024, 256, () => {}); boardTex.userData.lit = type === 'large';
      if (SHL) { const bx = 13.2, bz = 0.9, pw = EK.tate('#6f6152'); for (const e of [-1, 1]) box(scene, 0.09, 2.2, 0.09, bx + e * 1.36, 0, bz, pw); box(scene, 2.63, 0.67, 0.04, bx, 1.42, bz, pw); for (const e of [-1, 1]) sign(scene, boardTex, 2.56, 0.64, bx, 1.755, bz + e * 0.023, e > 0 ? 0 : Math.PI); for (const e of [-1, 1]) { const q = box(scene, 3.1, 0.035, 0.32, bx, 2.24, bz + e * 0.14, pw); q.rotation.x = e * 0.35; if (stSnow) { const n = box(scene, 3.06, 0.1, 0.31, bx, 2.3, bz + e * 0.15, mat('#e6ebf2')); n.rotation.x = e * 0.35; } } } // 発車の案内は、小さな屋根つきの立て札に
      else if (type === 'small' || !Q()) sign(scene, boardTex, 4.2, 1.05, type === 'small' ? 4 : -12, 2.75, zc, 0, true);
      else { const cM = mat('#2b2f34'), by = 2.46; box(scene, 3.88, 1.03, 0.14, -12, by - 0.515, zc, cM); for (const e of [-1, 1]) { sign(scene, boardTex, 3.8, 0.95, -12, by, zc + e * 0.073, e > 0 ? 0 : Math.PI); box(scene, 0.04, 0.3, 0.04, -12 + e * 1.4, by + 0.5, zc, cM); } } // v15.78f216 はりに上の字がかくれていたので下げて、箱とつり棒もつける
      p.board = { tex: boardTex };
    });

    if (stSnow && Q() && window.__SW_SNOW) { const SN = window.__SW_SNOW({ T, box, mat }), M = rideMats(), o = { L, M: M.snow || M.terr, heavy: regS === 'snow' ? 1 : 0.7, type, yard: !!(ARP && ARP.y[1]) }; SN.tracks(scene, o); SN.platforms(scene, o); } // v15.78f169 雪国の冬：線路とホームの雪
    if (UW && !L.profile) { const Ps = L.platforms.filter((q) => !q.concourse); for (let i = 0; i + 1 < Ps.length; i++) if (imab || uwS % 4 < 3) UW.cross(scene, Ps[i], Ps[i + 1], L.tracks.filter((t) => t.zc > Ps[i].z1 && t.zc < Ps[i + 1].z0), -(L.len / 2 - 5), stSnow); if (L.bridge && !L.bridge.under && Ps[1] && (!KD || kdOpen)) for (const x of [SX1 - 0.03, BX1]) UW.lattice(scene, x, DECK_H + 1.1, Ps[0].z1 + 0.05, Ps[1].z0 - 0.05); if (L.bridge && !L.bridge.under && Ps[1] && (imab || uwS % 3 === 0)) for (const e of [-1, 1]) UW.anzen(scene, e > 0 ? BX1 + 0.09 : SX1 - 0.03, DECK_H + 0.55, (Ps[0].z1 + Ps[1].z0) / 2, e * Math.PI / 2); }
    // 跨線橋
    if (L.bridge && L.bridge.under) {
      const B = L.bridge, DH = L.deckH, wallM = mat('#cbd5e1'), stepM = mat('#a8a29e'), tileM = mat('#9ca3af', 'tile');
      const zc0 = B.z0 - 1.5, zc1 = B.z1 + 1.5;
      if (KU) KU.under(scene, { L, SX0, SX1, BX1, seed: uwS >>> 3, tube: ntube, ad: KKU && KKU.ad && ((...a) => KKU.ad(scene, ...a)) }); else {
      box(scene, BX1 - SX1 + 0.8, 0.3, zc1 - zc0, (SX1 + BX1) / 2, DH - 0.3, (zc0 + zc1) / 2, tileM);
      box(scene, 0.3, 3.2, zc1 - zc0, BX1 + 0.4, DH, (zc0 + zc1) / 2, wallM);
      box(scene, BX1 - SX1 + 4, 0.3, zc1 - zc0, (SX1 - 3 + BX1 + 0.6) / 2, DH + 3.0, (zc0 + zc1) / 2, mat('#e5e7eb'));
      box(scene, BX1 - SX1 + 0.8, 3.2, 0.3, (SX1 + BX1) / 2, DH, zc0, wallM);
      box(scene, BX1 - SX1 + 0.8, 3.2, 0.3, (SX1 + BX1) / 2, DH, zc1, wallM); }
      for (let zz = zc0 + 1.5; zz < zc1; zz += 3) ntube((SX1 + BX1) / 2, DH + 2.85, zz, 1.4, 1.6);
      if (!KU) { // v15.74z4 通路のホーム側の壁（階段の口だけあける）。前は横がぬけて外が見えていた
        const gaps = L.platforms.map((q) => [q.stair.z0, q.stair.z1]).sort((a, b) => a[0] - b[0]); let z = zc0;
        for (const [g0, g1] of gaps) { if (g0 - z > 0.05) box(scene, 0.3, 3.3, g0 - z, SX1 - 0.15, DH, (z + g0) / 2, wallM); z = Math.max(z, g1); }
        if (zc1 - z > 0.05) box(scene, 0.3, 3.3, zc1 - z, SX1 - 0.15, DH, (z + zc1) / 2, wallM);
        for (const [g0, g1] of gaps) box(scene, 0.3, 3.3 - 2.6, g1 - g0, SX1 - 0.15, DH + 2.6, (g0 + g1) / 2, wallM); // 口の上のはり
      }
      const nm = L.profile && L.profile.elevated ? '中央通路（高架下）' : '地下通路';
      for (let zz = zc0 + 8; zz < zc1 - 4; zz += 24) sign(scene, signTex([nm, { text: '各ホームへ', size: 30 }], { bg: '#f3f1e6', fg: '#1b1f24', border: '#3a3f45', w: 384, h: 140 }), 1.8, 0.66, BX1 + 0.2, DH + 2.0, zz, -Math.PI / 2);
      L.platforms.forEach((p) => {
        const n = 16, dx = (SX1 - SX0) / n, zc = (p.stair.z0 + p.stair.z1) / 2, wz = p.stair.z1 - p.stair.z0;
        if (!KU) { for (let i = 0; i < n; i++) { const top = DH * ((i + 0.5) / n); box(scene, dx + 0.02, top - DH + 0.2, wz, SX0 + dx * (i + 0.5), DH - 0.2, zc, stepM); }
        box(scene, SX1 - SX0, -DH + 1.0, 0.12, (SX0 + SX1) / 2, DH, p.stair.z0, wallM);
        box(scene, SX1 - SX0, -DH + 1.0, 0.12, (SX0 + SX1) / 2, DH, p.stair.z1, wallM);
        box(scene, 0.12, 1.0, wz, SX1 + 0.12, 0, zc, mat('#e7e5e4')); }
        const lbl = p.concourse ? '⇩ 各ホームへ' : `⇩ ${p.tracks.join('・')}番線 → 出口`;
        sign(scene, signTex([lbl], { bg: '#f3f1e6', fg: '#1b1f24', border: '#3a3f45', w: 384, h: 96 }), 1.8, 0.45, SX0 - 0.3, 2.4, zc, -Math.PI / 2, true);
        if (!p.concourse) sign(scene, signTex([`⇧ ${p.tracks.join('・')}番線`], { bg: '#f3f1e6', fg: '#1b1f24', border: '#3a3f45', w: 256, h: 96 }), 1.2, 0.45, SX1 + 0.4, DH + 2.3, zc, Math.PI / 2, !!KU);
      });
    } else if (L.bridge) {
      const B = L.bridge, wallM = mat('#d6d3d1'), stepM = mat('#a8a29e');
      if (KD) KD.build(scene, { L, SX0, SX1, BX1, DECK_H, seed: uwS >>> 3, open: kdOpen, roofM, snow: stSnow, glassMats: ctx.glassMats }); else {
      box(scene, BX1 - SX1, 0.3, B.z1 - B.z0, (SX1 + BX1) / 2, DECK_H - 0.3, (B.z0 + B.z1) / 2, stepM);
      box(scene, BX1 - SX1, 1.1, 0.15, (SX1 + BX1) / 2, DECK_H, B.z0, wallM);
      box(scene, BX1 - SX1, 1.1, 0.15, (SX1 + BX1) / 2, DECK_H, B.z1, wallM);
      box(scene, 0.15, 1.1, B.z1 - B.z0, BX1, DECK_H, (B.z0 + B.z1) / 2, wallM);
      for (let zz = B.z0; zz <= B.z1; zz += 3) { box(scene, 0.15, 1.6, 0.15, BX1, DECK_H + 1.1, zz, poleM); } }
      box(scene, BX1 - SX1 + 0.6, 0.2, B.z1 - B.z0 + 0.6, (SX1 + BX1) / 2, DECK_H + 2.7, (B.z0 + B.z1) / 2, roofM);
      for (let zz = B.z0 + 1; zz < B.z1; zz += 3) ntube((SX1 + BX1) / 2, DECK_H + (KD ? 2.34 : 2.55), zz, 1.4, 1.6);
      L.platforms.forEach((p) => {
        const n = 16, dx = (SX1 - SX0) / n, zc = (p.stair.z0 + p.stair.z1) / 2, span = SX1 - SX0, railLen = Math.hypot(span, DECK_H), railAng = Math.atan2(DECK_H, span);
        if (KD) ntube(SX0 + 7.2, 7.2 / span * DECK_H + 2.5, zc, 1.2, 1.6); else for (let i = 0; i < n; i++) box(scene, dx + 0.02, ((i + 1) / n) * DECK_H, p.stair.z1 - p.stair.z0, SX0 + dx * (i + 0.5), 0, zc, stepM);
        if (!KD) for (const zSide of [p.stair.z0, p.stair.z1]) {
          const pw = new T.Mesh(boxGeo(railLen, 1.04, 0.1), wallM); pw.position.set((SX0 + SX1) / 2, DECK_H / 2 + 0.42, zSide); pw.rotation.z = railAng; scene.add(pw);
          const hr = new T.Mesh(boxGeo(railLen, 0.07, 0.08), poleM); hr.position.set((SX0 + SX1) / 2, DECK_H / 2 + 0.96, zSide); hr.rotation.z = railAng; scene.add(hr);
        }
        sign(scene, signTex([`⇧ ${p.tracks.join('・')}番線 のりば`], { bg: '#f3f1e6', fg: '#1b1f24', border: '#3a3f45', w: 384, h: 96 }), 1.8, 0.45, SX0 - 0.3, 2.4, zc, -Math.PI / 2, true);
        sign(scene, signTex([`${p.tracks.join('・')}番線 ⇩`], { bg: '#f3f1e6', fg: '#1b1f24', border: '#3a3f45', w: 256, h: 96 }), 1.2, 0.45, SX1 + 0.4, DECK_H + 2.35, zc, Math.PI / 2, true);
      });
    }

    // 駅舎
    if (L.building) {
      let LK = Q() && (!L.profile || (L.look && L.look.landmark)) ? L.look : null; if (LK && EK && L.building.wood && !LK.landmark) LK = Object.assign({}, LK, { rise: LK.rise * 0.68 }); /* v15.78f176 屋根が高すぎた（道場駅は5寸ほどのゆるい勾配） */ const LMk = LK && LK.landmark;
      const Bd = L.building, wallM0 = LK && EK && Bd.wood && !LMk ? EK.gable(LK) : LK ? mat(LK.wall[0], LK.wall[1]) : mat(Bd.wood ? '#8b5a2b' : ({ brick: '#9a3b2a', stone: '#d6cfc0', concrete: '#cfc8bb' }[Bd.style] || '#e7e5e4')), floorM = Q() ? mat(Bd.wood ? '#a8a29e' : '#b8b0a2', Bd.wood ? 'concrete' : 'tile') : mat(Bd.wood ? '#a8a29e' : '#d6d3d1');
      const EKB = EK && LK && Bd.wood && !LMk ? EK : null; // v15.78f176 木造の駅舎の外がわ
      const BR = Q() && window.__SW_BIRU && (LMk ? LMk.modern : !Bd.wood && Bd.style !== 'brick') ? window.__SW_BIRU({ T, cache: matCache, box, mat, cyl, sph, sign, signTex, canvasTex, tube: ntube, clockDisc, seed: hashName(name) }) : null, BS = BR && BR.spec(name, LK, LMk); // v15.78f189 鉄筋の駅ビルの外がわ
      const wallM = BS && BS.w ? mat(BS.w, 'stucco') : wallM0;
      const zf = -Bd.d - 0.5, zb = -1.2, hw = Bd.w / 2, H = BS ? BR.height(BS.f) : LK && (Bd.wood || LMk) ? LK.H : LK && LK.bigVar === 2 ? 10 : Bd.wood ? 4.2 : 7;
      const pitched = LK && LK.kind !== 'flat', twoF = !Bd.wood || (LMk && LMk.floors === 2);
      let RF = null; // 屋根の高さ（煙突などをのせる）
      box(scene, Bd.w, 0.05, Bd.d, 0, -0.04, (zf + zb) / 2, EKB ? EKB.lit(EKB.doma(), 0.1) : HL ? HL.floorM() : floorM);
      if (HL) box(scene, Bd.w, 0.05, 0.96, 0, -0.045, -0.41, HL.floorM()); // 改札とホームの間のみぞをうめる
      const side = (hw - Bd.doorW / 2);
      if (EKB) EKB.shell(scene, { Bd, LK, zf, zb, H, wallM }); else { box(scene, side, H, 0.3, -hw + side / 2, 0, zf, wallM); box(scene, side, H, 0.3, hw - side / 2, 0, zf, wallM); }
      box(scene, Bd.doorW, H - 2.8, 0.3, 0, 2.8, zf, wallM);
      const gx0 = Math.min(...L.gate.lanes) - 1.2, gx1 = Math.max(...L.gate.lanes) + 1.2;
      box(scene, gx0 + hw, H, 0.3, (-hw + gx0) / 2, 0, zb, wallM);
      box(scene, hw - gx1, H, 0.3, (gx1 + hw) / 2, 0, zb, wallM);
      box(scene, gx1 - gx0, H - 2.8, 0.3, (gx0 + gx1) / 2, 2.8, zb, wallM);
      if (!EKB) for (const sx of [-1, 1]) box(scene, 0.3, H, zb - zf + 0.28, sx * hw, 0, (zf + zb) / 2, wallM);
      if (KKU && !EKB) { const sd = Math.abs(hashName(`${name}|ad`)); let k = sd % 20; const kS = [3, 7, 9, 11][(sd >>> 4) % 4], P0 = L.platforms.find((q) => !q.concourse), st0 = P0 && P0.stair; for (const [a, b] of [[-hw + 0.8, gx0 - 1.0], [Math.max(gx1 + 1.0, st0 && type === 'large' ? BX1 + 1 : 0), hw - 0.8]]) { const n = Math.min(6, Math.floor((b - a) / 2.9)); for (let i = 0; i < n; i++) if ((sd >>> i) % 5) KKU.wall(scene, k += kS, a + (b - a) * (i + 0.5) / n, zb + 0.15, false); } } // v15.78f218 壁の広告
      if (pitched) RF = putRoof(scene, Object.assign({}, LK, { over: LK.over - 0.15 }), Bd.w + 0.3, zb - zf + 0.3, 0, H, (zf + zb) / 2, mat(LK.roof[0], LK.roof[1]), wallM);
      else if (!BR) box(scene, Bd.w + 1.2, 0.4, Bd.d + 1.2, 0, H, (zf + zb) / 2, LK ? mat(['#9ca3af', '#8a8f96', '#a8a29e'][LK.seed % 3]) : mat(Bd.wood ? '#374151' : '#9ca3af'));
      if (RF && stSnow) putRoof(scene, Object.assign({}, LK, { over: LK.over - 0.14 }), Bd.w + 0.3, zb - zf + 0.3, 0, H + 0.09, (zf + zb) / 2, mat('#dfe5ec'), wallM); // v15.78f176 雪国の冬は屋根に雪
      const eaveY = RF ? RF.eave : H; // 正面の軒の高さ
      const winM0 = glass('#94a3b8');
      if (Bd.style === 'brick') { // 赤れんが＋白い帯、両端に台形のドーム屋根（戦災復旧後の姿）
        const wM = mat('#f1ece2'), dM = mat('#3f4a4f');
        [2.6, 5.2].forEach((y) => box(scene, Bd.w + 0.4, 0.35, 0.2, 0, y, zf - 0.2, wM));
        for (const x of [-hw + 3, hw - 3]) { box(scene, 6, 1.6, 6, x, H + 0.4, zf + 3, dM); box(scene, 3.6, 1.2, 3.6, x, H + 2.0, zf + 3, dM); }
        box(scene, 7, 1.8, 6, 0, H + 0.4, zf + 3, dM);
      } else if (!BR && !LK && (Bd.style === 'stone' || Bd.style === 'concrete')) {
        box(scene, Bd.w * 0.5, 4.5, Bd.d * 0.6, 0, H + 0.4, (zf + zb) / 2 - 2, wallM);
        for (let x = -Bd.w * 0.25 + 1.5; x <= Bd.w * 0.25 - 1.5; x += 2.5) for (const y of [H + 1.2, H + 3.0]) box(scene, 1.4, 1.0, 0.05, x, y, (zf + zb) / 2 - 2 - Bd.d * 0.3 - 0.03, winM0);
      }
      const winM = Q() ? glass('#94a3b8') : new T.MeshBasicMaterial({ color: '#94a3b8' }); ctx.winMat = winM;
      if (!EKB && !BR) for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > Bd.doorW / 2 + 1) box(scene, 1.6, 1.3, 0.05, x, 1.2, zf - 0.17, winM);
      const midGap = BR || (LMk && LMk.modern) ? 999 : LMk && LMk.tallWins ? 7.6 : LMk && LMk.archWin ? 3.2 : 0;
      if (twoF) for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > midGap) box(scene, 1.6, 1.1, 0.05, x, 4.6, zf - 0.17, winM);
      if (H >= 9.5 && !LMk && !BR) for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > 5.5) box(scene, 1.6, 1.1, 0.05, x, 8.0, zf - 0.17, winM);
      if (Q()) { // v15.74s 窓わく・窓台・腰・ひさし・雨どい・ポスター（のっぺりした箱に見えないように）
        const frM = mat(Bd.wood ? '#4a3524' : '#e9e4d8'), sillM = mat(Bd.wood ? '#3b2a1c' : '#b8b2a7'), z = zf - 0.21;
        const frame = (x, y, w, h) => { box(scene, w + 0.24, 0.09, 0.09, x, y + h, z, frM); box(scene, w + 0.34, 0.07, 0.24, x, y - 0.07, zf - 0.26, sillM);
          for (const sx of [-1, 1]) box(scene, 0.09, h, 0.09, x + sx * (w / 2 + 0.05), y, z, frM);
          box(scene, 0.05, h, 0.06, x, y, z + 0.015, frM); box(scene, w, 0.05, 0.06, x, y + h * 0.6, z + 0.015, frM); };
        if (!EKB && !BR) for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > Bd.doorW / 2 + 1) frame(x, 1.2, 1.6, 1.3);
        if (twoF) for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > midGap) frame(x, 4.6, 1.6, 1.1);
        if (H >= 9.5 && !LMk && !BR) for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > 5.5) frame(x, 8.0, 1.6, 1.1);
        const kM = mat(Bd.wood ? '#3b2a1c' : '#6b625a');
        if (!EKB && !BR) for (const sx of [-1, 1]) box(scene, side, Bd.wood ? 0.9 : 0.65, 0.12, sx * (hw - side / 2), 0, zf - 0.2, kM);
        const dpM = mat('#57534e');
        for (const x of [-hw + 0.25, hw - 0.25]) box(scene, 0.12, RF && LK.axis !== 'z' ? eaveY : H, 0.12, x, 0, zf - 0.3, dpM);
        if (EKB) box(scene, Bd.w + 2 * LK.over, 0.09, 0.11, 0, eaveY - 0.13, zf - LK.over + 0.02, mat('#4a4038')); else if (!BR && !(LK && LK.axis === 'z')) box(scene, Bd.w + (RF ? 2 * LK.over : 1.2), 0.14, 0.16, 0, eaveY - 0.08, zf - (RF ? LK.over : 0.7), dpM);
        if (!Bd.wood && !BR) { const cM = mat('#d6d3d1'), cw = Bd.doorW + 2.4; box(scene, cw, 0.2, 2.6, 0, 3.0, zf - 1.3, cM); box(scene, cw, 0.35, 0.08, 0, 2.85, zf - 2.6, mat('#e9e4d8')); tube(-cw / 4, 2.94, zf - 1.3, 1.2); tube(cw / 4, 2.94, zf - 1.3, 1.2); }
        const px = Bd.doorW / 2 + 0.9; if (EKB) EKB.medium(scene, { Bd, LK, name, zf, zb, H, eaveY, RF, glassM: winM, lits: LK.ita ? ctx.litMats || (ctx.litMats = new Set()) : null, roma: LK.ita && EKM ? ([].concat(EKM.roma(name))[1] || '') : '', snowM: stSnow ? mat('#dfe5ec') : null, porch: LK.porch && !LK.windbreak ? { z: zf - 2.9 } : null });
        else {
        sign(scene, signTex([{ text: 'いい日旅立ち', size: 44 }, { text: '日本国有鉄道', size: 24 }], { bg: '#b45309', fg: '#fff7ed', w: 256, h: 360 }), 0.75, 1.05, -px, 1.5, zf - 0.17, Math.PI);
        sign(scene, signTex([{ text: 'フルムーン', size: 40 }, { text: '夫婦で旅を', size: 28 }], { bg: '#1e3a8a', fg: '#fde68a', w: 256, h: 360 }), 0.75, 1.05, px, 1.5, zf - 0.17, Math.PI); }
      }
      if (!EKB) sign(scene, signTex(['出 入 口'], { bg: '#1e3a8a', fg: '#fff', w: 256, h: 72 }), Math.min(1.6, Bd.doorW * 0.5 + 0.4), 0.34, 0, 2.52, zf - 0.32, Math.PI, true); // v15.74z / f95 駅名看板と離して見やすく
      const nmW = RF ? Math.min(Bd.w * 0.45, 6.2) : Math.min(Bd.w * 0.6, 9), nmH = RF ? Math.min(1.12, nmW * 0.21) : 1.6;
      const nmG = RF && LMk && !Bd.wood && type === 'large'; // 函館：まん中の三角の下に駅名
      const nmY = nmG ? H - 2.35 : RF ? Math.min(H - 0.68, Math.max(2.82 + nmH / 2, eaveY - 0.78)) : H - 1.0;
      if (!EKB && !BR && !(LMk && (LMk.porchGable || LMk.modern))) sign(scene, signTex([{ text: `${name}駅`, serif: Bd.wood || !!LMk }], { bg: Bd.wood || LMk ? '#f5f0e1' : '#ffffff', fg: '#111827', border: '#1f2937', w: 768, h: 192 }), LMk && LMk.porch && !LMk.porch.flat ? Math.min(2.6, nmW) : nmW, LMk && LMk.porch && !LMk.porch.flat ? Math.min(2.6, nmW) * 0.24 : nmH, LMk && LMk.porch && !LMk.porch.flat ? -(LMk.porch.x || 0) : 0, LMk && LMk.porch && !LMk.porch.flat ? (LMk.porch.h || 2.9) + 0.48 : nmY, LMk && LMk.porch && !LMk.porch.flat ? zf - (LMk.porch.d || 2.8) - 0.16 : zf - (nmG ? 0.34 : 0.22), Math.PI);
      if (!Bd.wood && !BR && !nmG && !(LMk && LMk.modern)) sign(scene, signTex(['日本国有鉄道'], { bg: '#1d4ed8', fg: '#fff', w: 512, h: 96 }), 4, 0.75, 0, H - 2.3, zf - 0.2, Math.PI);
      const ceilH = Math.min(H, 4.2) - 0.1;
      box(scene, Bd.w, 0.1, zb - zf, 0, ceilH, (zf + zb) / 2, EKB ? EKB.lit(EKB.tenjo(), 0.42) : Q() ? (matCache.ceil || (matCache.ceil = new T.MeshStandardMaterial({ color: '#ece9e2', roughness: 0.85, emissive: '#4a4740', emissiveIntensity: 0.6 }))) : mat('#f5f5f4'));
      for (let x = -hw + (EKB && NLL ? 2.5 : 3); x < hw - 2; x += 5) for (let zz = zf + 3; zz < zb - 1; zz += 4) { if (NLL && type === 'large' && !EKB) { if (HL) { NLL.push({ x0: x - 1.3, x1: x + 1.3, y: ceilH - 0.16, z: zz, p: 3.2 }); HL.lamp(scene, x, ceilH - 0.03, zz); } else ntube(x, ceilH - 0.03, zz, 1.4, 3.2); if (HL && !LIGHT()) (ctx.teriL || (ctx.teriL = [])).push([x, zz]); ctx.nlZ = zf - (BR ? 15 : 0.1); } else if (NLL && EKB) { NLL.push({ x0: x - 0.7, x1: x + 0.7, y: ceilH - 0.2, z: zz, p: 2.4 }); box(scene, 1.4, 0.06, 0.1, x, ceilH - 0.12, zz, tubeM); ctx.nlZ = zf - 0.1; /* v15.78f270 夜の待合室：床の丸い光でなく、蛍光灯で人と腰掛けも明るく */ } else tube(x, ceilH - (EKB ? 0.12 : 0.08), zz, 1.4); } // v15.78f187 大きな駅の待合室も、夜は蛍光灯で明るく
      const tk = L.ticket;
      if (HL) { } else if (tk.machines) {
        const scr = new T.MeshBasicMaterial({ color: '#0f766e' });
        for (let i = 0; i < 4; i++) { box(scene, 0.5, 1.6, 0.9, -hw + 0.4, 0, tk.z - 2 + i * 1.2, mat('#e5e7eb')); box(scene, 0.05, 0.5, 0.6, -hw + 0.66, 1.0, tk.z - 2 + i * 1.2, scr); }
        sign(scene, signTex(['きっぷうりば', { text: '自動券売機・みどりの窓口', size: 30 }], { bg: '#065f46', fg: '#fff', w: 512, h: 160 }), 3, 0.95, -hw + 0.25, 2.8, tk.z, Math.PI / 2);
        sign(scene, signTex(['みどりの窓口'], { bg: '#15803d', fg: '#fff', w: 384, h: 96 }), 2.4, 0.6, -hw + 0.25, 2.8, tk.z - 5, Math.PI / 2);
      } else if (!EKB) {
        box(scene, 0.6, 1.1, 3.2, -hw + 0.6, 0, tk.z, mat('#7c5a3a'));
        sign(scene, signTex(['出札', { text: 'きっぷうりば', size: 34 }], { bg: '#f5f0e1', fg: '#111827', border: '#7c5a3a', w: 384, h: 160 }), 1.8, 0.75, -hw + 0.25, 2.3, tk.z, Math.PI / 2);
        person(scene, -hw - 0.2, tk.z, Math.PI / 2, { body: '#1e3a5f', cap: '#1e3a5f' });
      }
      const lines = dirs.slice(0, 4).map((d) => `${d.line.name}：${d.shortUp} ⇔ ${d.shortDown}`);
      if (HL) sign(scene, HL.plate('路 線 案 内', lines.map((f) => [[], f]), 1080, 448), 2.7, 1.12, -hw + 0.21, 2.0, -2.75, Math.PI / 2); else sign(scene, signTex([{ text: '路 線 案 内', size: 44 }, ...lines.map((f) => ({ text: f, size: 26 }))], { bg: '#fafaf9', fg: '#111827', border: '#57534e', w: 768, h: 320 }), EKB ? 2.8 : 4.2, EKB ? 1.17 : 1.75, -hw + (EKB ? 0.28 : 0.25), EKB ? 1.95 : 2.6, EKB ? tk.z + 3.75 : tk.z + (tk.machines ? 4.2 : 3.2), Math.PI / 2);
      if (EKB) EKB.hall(scene, { Bd, LK, zf, zb, ch: ceilH, gx0, gx1, tkz: tk.z, person, tubeM, names: nearNames(ctx.stIdx, name), cold: coldNow(LK) }); const HM = EKB && Q() && type === 'medium' && window.__SW_HALL ? window.__SW_HALL({ T, cache: matCache, box, boxGeo, mat, cyl, sph, sign, signTex, canvasTex, person, tube: ntube, seed: hashName(name) }) : null; if (HM) ctx.hallWait = HM.machiai(scene, { hw, zf, zb, tkz: tk.z, gx1, cold: coldNow(LK), late: ctx.lateHall, deps: ctx.deps, lab: stationLabel, name }); // v15.78f270 中くらいの駅の待合室
      const latchM = mat('#e7e5e4');
      const latchXs = new Set(); L.gate.lanes.forEach((x) => { latchXs.add((x - 0.75).toFixed(2)); latchXs.add((x + 0.75).toFixed(2)); });
      if (HL) HL.latches(scene, [...latchXs].map(Number)); else if (!EKB) [...latchXs].map(Number).forEach((x) => box(scene, 0.55, 1.0, 1.4, x, 0, -1.3, latchM));
      L.gate.lanes.forEach((x) => { const g = person(scene, x + 0.75, -0.6, Math.PI, { body: '#1e3a5f', cap: '#1e3a5f' }); if (ctx.crew) ctx.crew.push(g); });
      if (!EKB) for (const dx of HL ? [-4.15, 4.15] /* v15.78f264 真ん中は発車案内のかげになる */ : [0]) sign(scene, signTex(['改 札 口'], { bg: '#1e3a8a', fg: '#fff', w: 384, h: 96 }), 2.2, 0.55, (gx0 + gx1) / 2 + dx, 3.15, zb - 0.2, Math.PI);
      ctx.clockTex = canvasTex(256, 256, () => {}); ctx.clockTex.userData.lit = true;
      if (BR) BR.front(scene, { Bd, M: BS.M, nF: BS.f, name: String(name).replace(/[（(].*/, ''), zf, zb, H, wallM, winM, season: SEASON, snowy: stSnow, clock: ctx.clockTex, tallGap: LMk && LMk.tallWins ? (LMk.tallWins === true ? 6 : LMk.tallWins) * 1.25 + 0.4 : 0, depth: type === 'large' ? 4.0 : 2.5 });
      if (BRP) (BR || window.__SW_BIRU({ T, cache: matCache, box, mat, cyl, sph, sign, signTex, canvasTex, tube: ntube, clockDisc, seed: hashName(name) })).plaza(scene, plaza, { denwa: window.__SW_DENWA({ T, cache: matCache, canvasTex, box, mat, cyl, sign, signTex, glassMats: ctx.glassMats }), EP, carQ, treeQ, person, crew: ctx.crew, look: L.look, snowy: stSnow, name, clock: ctx.clockTex, lampM, pools: ctx.pools,
        bush: (x, z, y0) => { const hg = new T.Group(); tree(hg, null, x, z, { region: L.look ? L.look.region : 'mild', zc: 0, urban: 0.5, hilly: 0 }, (a) => a[Math.floor(rnd() * a.length) % a.length], 'bush'); for (const q of hg.children.slice()) { q.scale.multiplyScalar((0.7 + (Math.abs(x * 7.3) % 1) * 0.25) / q.scale.y); q.position.y = y0; q.userData.leaf = true; scene.add(q); } } });
      if (HL) box(scene, 0.88, 0.88, 0.07, gx1 + 1.2, 2.66, zb - 0.16, mat('#3a3c3c'));
      sign(scene, ctx.clockTex, 0.8, 0.8, gx1 + 1.2, 3.1, zb - (EKB ? 0.26 : 0.2), Math.PI);
      ctx.hallBoardTex = canvasTex(1024, 384, () => {}); ctx.hallBoardTex.userData.lit = type === 'large';
      if (!HL) sign(scene, ctx.hallBoardTex, type === 'large' ? 5.6 : 4.2, type === 'large' ? 2.1 : 1.58, gx0 - (type === 'large' ? 3.2 : 2.4), 2.75, zb - (EKB ? 0.3 : 0.2), Math.PI); if (EKB) box(scene, 4.32, 1.7, 0.05, gx0 - 2.4, 1.9, zb - 0.265, mat('#3b2a1c'));
      if (!Q()) box(scene, 3.2, 0.45, 0.6, hw - 3, 0, -Bd.d / 2 - 1, mat('#7c5a3a'));
      if (!Bd.wood && !Q()) box(scene, 0.8, 0.8, 0.8, hw - 1.5, 0, -Bd.d / 2 + 2, mat('#78716c'));
      if (EKB) box(scene, 0.94, 0.94, 0.05, gx1 + 1.2, 2.63, zb - 0.225, mat('#3b2a1c')); // 時計の木のわく
      if (Q() && !EKB) { // v15.74s 駅舎の内壁：下はタイル（木造は腰板）、上はしっくい（外のれんがや下見板が中から見えないように）
        const lowM = Bd.wood ? mat('#5b4636') : HL ? HL.tileM() : mat('#cbd5e1'), upM = mat(HL ? HL.wall : '#e9e4d8'), lh = Bd.wood ? 1.0 : 1.2, t = 0.03, ch = ceilH;
        const pan = (w, x0, z0, rot, y0, y1, m) => { if (w <= 0.05 || y1 - y0 <= 0.05) return; if (rot) box(scene, t, y1 - y0, w, x0, y0, z0, m); else box(scene, w, y1 - y0, t, x0, y0, z0, m); };
        const zfI = zf + 0.17, zbI = zb - 0.17, dl = Bd.doorW / 2;
        for (const [a, b] of [[-hw, -dl], [dl, hw]]) { pan(b - a, (a + b) / 2, zfI, false, 0, lh, lowM); pan(b - a, (a + b) / 2, zfI, false, lh, 2.85, upM); }
        pan(Bd.w, 0, zfI, false, 2.85, ch, upM);
        for (const [a, b] of [[-hw, gx0], [gx1, hw]]) { pan(b - a, (a + b) / 2, zbI, false, 0, lh, lowM); pan(b - a, (a + b) / 2, zbI, false, lh, ch, upM); }
        pan(gx1 - gx0, (gx0 + gx1) / 2, zbI, false, 2.85, ch, upM);
        for (const sx of [-1, 1]) { const x = sx * (hw - 0.17), d = zb - zf; pan(d, x, (zf + zb) / 2, true, 0, lh, lowM); pan(d, x, (zf + zb) / 2, true, lh, ch, upM); }
      }
      if (Q()) { // v15.74s 待合：背中合わせの木の長いす、コインロッカー、伝言板、くず入れと灰皿
        const wdM = mat('#7c5a3a'), irM = mat('#2a2a2a');
        if (HL) { for (const bx of [hw - 3.6, hw - 7.2]) for (const [bz, f] of [[zf + 2.3, -1], [zf + 2.95, 1]]) HL.seats(scene, bx, bz, f, 6); ctx.hallWait = HL.machi(scene, { zf, late: ctx.lateHall }); }
        else for (const [bz, f] of [[zf + 2.3, 1], [zf + 3.0, -1]]) { const bx = hw - 3.6;
          for (const lx of [-1.4, 0, 1.4]) box(scene, 0.06, 0.42, 0.4, bx + lx, 0, bz, irM);
          for (let k = 0; k < 3; k++) box(scene, 3.2, 0.035, 0.12, bx, 0.42, bz - 0.14 + k * 0.14, wdM);
          for (let k = 0; k < 2; k++) box(scene, 3.2, 0.11, 0.03, bx, 0.6 + k * 0.17, bz - f * 0.24, wdM); for (const lx of [-1.4, 0, 1.4]) box(scene, 0.05, 0.62, 0.035, bx + lx, 0.28, bz - f * 0.205, irM); /* 背もたれの支え */ }
        if (!ctx.lockerTex) ctx.lockerTex = canvasTex(256, 320, (g, w, h) => { g.fillStyle = '#c9ccc4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a7d76'; g.lineWidth = 3;
          for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = 6 + c * 82, y = 6 + r * 78; g.strokeRect(x, y, 78, 74); g.fillStyle = '#e8e4d8'; g.fillRect(x + 54, y + 30, 14, 10); g.fillStyle = '#b91c1c'; g.fillRect(x + 8, y + 8, 18, 8); g.fillStyle = '#3a3d38'; g.fillRect(x + 58, y + 33, 6, 4); } });
        const lx = hw - 1.6; box(scene, 2.4, 1.85, 0.5, lx, 0, zf + 0.42, mat('#9ca3a0')); sign(scene, ctx.lockerTex, 2.36, 1.8, lx, 0.92, zf + 0.68, 0);
        sign(scene, signTex(['コインロッカー', { text: '100円', size: 26 }], { bg: '#1e3a8a', fg: '#fff', w: 384, h: 120 }), 1.4, 0.44, lx, 2.15, zf + 0.68, 0);
        if (!ctx.dengonTex) ctx.dengonTex = canvasTex(512, 300, (g, w, h) => { g.fillStyle = '#5a3a20'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f3a2c'; g.fillRect(14, 50, w - 28, h - 64);
          g.fillStyle = '#f5f0e1'; g.font = `bold 30px ${FONT}`; g.textAlign = 'center'; g.fillText('伝 言 板', w / 2, 38);
          g.globalAlpha = 0.85; g.font = `24px ${FONT}`; g.textAlign = 'left'; const msg = ['ヨシコへ 先に行きます 9:40', '山田くん 喫茶店で待つ', '1時に駅前で ケン', 'みんなへ ごめん 次の列車で'];
          msg.forEach((m, i) => { g.save(); g.translate(30 + (i % 2) * 18, 92 + i * 52); g.rotate((i % 2 ? -1 : 1) * 0.03); g.fillText(m, 0, 0); g.restore(); });
          g.globalAlpha = 0.18; for (let i = 0; i < 30; i++) { g.fillStyle = '#fff'; g.fillRect(20 + Math.random() * (w - 60), 60 + Math.random() * (h - 80), 20 + Math.random() * 60, 2); } g.globalAlpha = 1;
          g.fillStyle = '#f5f0e1'; g.font = `14px ${FONT}`; g.fillText('※ 伝言は24時間で消します　駅長', w - 250, h - 18); });
        const dx = Math.min(hw - 1.6, gx1 + 3.4); sign(scene, ctx.dengonTex, 1.7, 1.0, dx, 1.55, zb - (EKB ? 0.26 : 0.2), Math.PI); if (EKB) box(scene, 1.7, 1.0, 0.05, dx, 1.05, zb - 0.225, mat('#3b2a1c'));
        if (!ctx.posterTex) { const PT = [['いい日旅立ち', '日本国有鉄道', ['#f3c59a', '#d9785a', '#5a3a50'], '#fff'], ['フルムーン', '夫婦グリーンパス', ['#1d2b5a', '#3a5a9a', '#e8d9a8'], '#fff7d6'], ['ふるさとへ', '国鉄で行こう', ['#bfe0f0', '#7fb87a', '#3f6a3a'], '#1f2a1a'], ['きっぷは早めに', 'みどりの窓口', ['#f5f2e8', '#e8e2d0', '#c3d8b8'], '#1f5a3a']]; // v15.78f111 待合の壁の上の方に国鉄の旅のポスター（がらんとした白い壁だった）
          ctx.posterTex = PT.map(([t1, t2, cs, fg]) => canvasTex(192, 272, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, cs[0]); gr.addColorStop(0.62, cs[1]); gr.addColorStop(1, cs[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
            g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.moveTo(0, h * 0.72); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.6 + 0.08 * Math.sin(x * 0.05 + t1.length))); g.lineTo(w, h); g.lineTo(0, h); g.fill();
            g.fillStyle = fg; g.textAlign = 'center'; g.font = `bold 30px ${FONT}`; g.fillText(t1, w / 2, 52); g.font = `16px ${FONT}`; g.fillText(t2, w / 2, h - 18); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); })); }
        if (HL) { const st = window.JNR_1981_ALL_STATIONS.all[ctx.stIdx] || []; HL.build(scene, { hw, zf, zb, ceil: ceilH - 0.02, tracks: [...new Set(L.platforms.flatMap((q) => q.tracks))].filter((n) => /^\d+$/.test(String(n))).sort((a, b) => a - b), name: String(name).replace(/[（(].*/, ''), near: nearNames(ctx.stIdx, name, 260), posters: ctx.posterTex, board: ctx.hallBoardTex, leaf: (P, x, y, z, k, r) => { const q = new T.Mesh(cardAt(x * 7.7 + z, z, true), rideMats().trees.bush); q.scale.setScalar(k); q.position.set(x, y, z); q.rotation.y = r; q.userData.col = ['#8fa878', '#7f9a6c', '#9aae7c'][Math.floor(r * 7) % 3]; P.add(q); }, stairy: st[2] < 136.6, crew: ctx.crew }); if (ctx.teriL) ctx.teriO = { hw, zf, zb, ceil: ceilH - 0.02, dl: Bd.doorW / 2, gx0, gx1, lamps: ctx.teriL, pz: [zf + 5.1, zf + 10.3], tile: HL.tile, wall: HL.wall }; }
        for (const sx of HL || HM ? [] : [-1, 1]) { const x = sx * (hw - (EKB ? 0.24 : 0.19)), d = zb - zf; (EKB ? (sx > 0 ? [0.42, 0.95] : [0.07]) : [0.32, 0.58]).forEach((f, i) => sign(scene, ctx.posterTex[(i * 2 + (sx > 0 ? 1 : 0) + (ctx.name || '').length) % 4], 0.62, 0.88, x, 1.95, zf + d * f, sx > 0 ? -Math.PI / 2 : Math.PI / 2)); }
        const bin = new T.Mesh(cyl(0.24, 0.22, 0.8, 14), mat('#2f6b3a')); bin.position.set(-hw + 1.2, 0.4, zb - 0.7); scene.add(bin);
        const ash = new T.Mesh(cyl(0.04, 0.04, 0.8, 8), mat('#78716c')); ash.position.set(-hw + 1.9, 0.4, zb - 0.7); scene.add(ash);
        const ashT = new T.Mesh(cyl(0.16, 0.12, 0.12, 14), mat('#c0c4c8')); ashT.position.set(-hw + 1.9, 0.86, zb - 0.7); scene.add(ashT);
      }
      else { box(scene, 0.7, 1.0, 0.7, hw - 1.8, 0, -Bd.d / 2 + 2, mat('#1f2937')); box(scene, 0.12, 2.2, 0.12, hw - 1.8, 1.0, -Bd.d / 2 + 2, mat('#374151')); }
      if (L.profile) {
        const P = L.profile;
        const gd = HL && HL.guide(P.rows.filter((r) => !r.t), P.names); if (gd) { sign(scene, gd, 5.2, 2.6, hw - 0.25, 2.62, -Bd.d / 2 - 4.5, -Math.PI / 2); box(scene, 0.06, 2.72, 5.32, hw - 0.21, 1.26, -Bd.d / 2 - 4.5, mat('#3a3d3a')); }
        else if (!HL) sign(scene, signTex([{ text: 'の り ば 案 内', size: 42 }, ...P.rows.filter((r) => !r.t).map((r) => { const ts = r.i || r.s || r.e; return { text: ts.map((t) => `${t}番線 ${P.names[t] || ''}`).join('　'), size: 22 }; }).slice(0, 10)], { bg: '#fafaf9', fg: '#111827', border: '#1e3a8a', w: 1024, h: 560 }), 5.6, 3.06, hw - 0.25, 2.4, -Bd.d / 2 - 4.5, -Math.PI / 2);
        sign(scene, signTex([{ text: 'ご 案 内', size: 40 }, ...P.notices.map((n) => ({ text: n, size: 22 }))], { bg: '#1e3a8a', fg: '#fff', w: 1024, h: 300 }), 4.5, 1.14, hw - 0.25, 2.81, -Bd.d / 2 + 2.6, -Math.PI / 2);
      }
      if (HL && Q()) HL.walls(scene, { hw, zf, zb, dl: Bd.doorW / 2, gx0, gx1, deps: ctx.deps, lab: stationLabel, name, shops: [...(L.kiosk ? [[L.kiosk.z - 1.7, L.kiosk.z + 1.7]] : []), [-5.7, -2.7]] }); // v15.78f241 発車時刻表とポスターの列
      if (L.kiosk) {
        if (!Q()) { box(scene, 2.6, 1.1, 1.4, L.kiosk.x, 0, L.kiosk.z, mat('#f97316'));
        sign(scene, signTex(['KIOSK'], { bg: '#f97316', fg: '#fff', w: 256, h: 96 }), 2.2, 0.6, L.kiosk.x, 2.3, L.kiosk.z - 0.72, Math.PI); }
        else if (KS) KS.kiosk(scene, L.kiosk.x, L.kiosk.z, -1, { back: true });
        else { const kx = L.kiosk.x, kz = L.kiosk.z, kM = mat('#e9e4d8'); // ホームのキヨスクと同じ作り（入口の方を向く）
          box(scene, 2.6, 1.0, 1.3, kx, 0, kz, kM); box(scene, 2.8, 0.06, 1.5, kx, 1.0, kz, mat('#78716c')); box(scene, 2.6, 0.9, 0.9, kx, 1.06, kz + 0.2, kM); box(scene, 2.9, 0.12, 1.6, kx, 2.2, kz, mat('#b91c1c'));
          if (!ctx.kioskTex) ctx.kioskTex = signTex(['キヨスク', { text: '新聞・雑誌・たばこ・おみやげ', size: 20 }], { bg: '#b91c1c', fg: '#fff', w: 512, h: 112 });
          sign(scene, ctx.kioskTex, 2.6, 0.55, kx, 1.95, kz - 0.66, Math.PI);
          if (ctx.newsTex) sign(scene, ctx.newsTex, 2.4, 0.75, kx, 1.5, kz - 0.26, Math.PI); }
        if (!Q()) sign(scene, signTex(['立ちそば・うどん'], { bg: '#7f1d1d', fg: '#fff', w: 384, h: 96 }), 2.4, 0.6, hw - 0.25, 2.4, -4, -Math.PI / 2);
      }
      if (Q()) buildTachisoba(ctx, scene, hw, zf, zb, { mat, box, cyl, sph, sign, signTex, canvasTex, person, ctxTube, FONT, matCache });
      if (LK) { // v15.79 駅ごとの外まわり：煙突・風除室・車寄せ、史実の駅舎は特徴の部品
        const zc = (zf + zb) / 2, dk = mat('#3b2a1c'), white = mat('#f4f1ea');
        if (LK.chimney && RF) { const cx = hw * 0.45, cz = zc + (zb - zf) * 0.22, y0 = RF.eave + RF.rise * 0.4;
          box(scene, 0.55, RF.top - y0 + 0.9, 0.55, cx, y0, cz, mat('#6b6660')); box(scene, 0.75, 0.12, 0.75, cx, RF.top + 0.9, cz, mat('#3f3f3f')); }
        const dW = Bd.doorW;
        if (LK.windbreak) { // 風除室（雪と風よけのガラスの小部屋）。まん中は開いた引き戸
          const fw = dW + 1.6, fd = 2.0, z0 = zf - fd, fM = mat('#e9e4d8'), gl = matCache.boothGlass || (matCache.boothGlass = new T.MeshStandardMaterial({ color: '#cfe3ea', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22 }));
          for (const sx of [-1, 1]) { box(scene, 0.1, 2.5, 0.1, sx * fw / 2, 0, z0, fM); box(scene, 0.1, 2.5, 0.1, sx * dW / 2, 0, z0, fM);
            const pa = new T.Mesh(boxGeo(0.04, 2.3, fd), gl); pa.position.set(sx * fw / 2, 1.25, zf - fd / 2); pa.userData.keep = true; scene.add(pa);
            const pf = new T.Mesh(boxGeo((fw - dW) / 2, 2.3, 0.04), gl); pf.position.set(sx * (fw + dW) / 4, 1.25, z0); pf.userData.keep = true; scene.add(pf); }
          box(scene, fw + 0.3, 0.18, fd + 0.3, 0, 2.5, zf - fd / 2, mat(LK.roof[0], LK.roof[1])); box(scene, dW, 0.3, 0.1, 0, 2.2, z0, fM);
        } else if (LK.porch && (Bd.wood || LMk)) { // 車寄せ（柱と小さな切妻、または平らな庇）。史実の駅舎は位置・幅・柱を指定
          const PO = LMk && typeof LMk.porch === 'object' ? LMk.porch : {}, pw = PO.w || dW + 2.6, pd = PO.d || 2.8, px = -(PO.x || 0), ph = PO.h || 2.9, pz = zf - pd / 2 - 0.1, pm = PO.white ? white : dk, fz = zf - pd + 0.3;
          const ks = PO.pillars === 4 ? [-1, -1 / 3, 1 / 3, 1] : [-1, 1];
          for (const k of ks) { const x = px + k * (pw / 2 - 0.4); if (PO.round) { const c = new T.Mesh(cyl(0.17, 0.2, ph, 10), pm); c.position.set(x, ph / 2, fz); scene.add(c); } else box(scene, 0.22, ph, 0.22, x, 0, fz, pm); }
          box(scene, pw, 0.2, 0.2, px, ph - 0.1, fz, pm);
          if (PO.flat) { box(scene, pw + 0.5, 0.28, pd + 0.4, px, ph + 0.05, zf - pd / 2, PO.white ? white : mat(LK.roof[0], LK.roof[1])); box(scene, pw + 0.5, 0.35, 0.08, px, ph - 0.05, zf - pd - 0.15, white); }
          else putRoof(scene, { kind: 'gable', axis: 'z', rise: PO.rise || (LMk ? 0.28 : 0.42), over: 0.35 }, pw, pd - 0.2, px, ph + 0.1, pz - 0.1, stSnow ? mat('#dfe5ec') : mat(LK.roof[0], LK.roof[1]), PO.white ? white : wallM);
        }
        if (LK.bigVar === 1 && !Bd.wood && !BR) { // 駅ビルの中央の塔屋と時計
          box(scene, 8, 5.1, 5, 0, H - 0.1, zc - 1, wallM); // v15.74z5 屋上から上だけ（前は地面から立ち、駅舎の中の通り道に大きな箱があった） box(scene, 8.4, 0.3, 5.4, 0, H + 5, zc - 1, mat('#9ca3af'));
          if (ctx.clockTex) { const fr = new T.Mesh(cyl(1.1, 1.1, 0.1, 28), mat('#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(0, H + 3.2, zc - 3.55); scene.add(fr); clockDisc(scene, ctx.clockTex, 1.9 * 0.54, 0, H + 3.2, zc - 3.62); } }
        if (!LMk && LK.annex) { // 横の平屋（駅務室・荷物扱所）。片側だけに低く付く
          const sx = LK.annex, aw = 4 + (LK.seed % 3), ad = Math.min(8, zb - zf - 2), ah = Math.max(2.8, H - 1.2), ax = sx * (hw + aw / 2), az = zf + 0.6 + ad / 2;
          box(scene, aw, ah, ad, ax, 0, az, wallM); if (EKB) EKB.annex(scene, LK, { ax, az, aw, ad, ah, sx, glassM: winM }); else box(scene, aw, 0.7, 0.06, ax, 0, az - ad / 2 - 0.04, mat('#3b2a1c'));
          if (!EKB) box(scene, 1.4, 1.1, 0.05, ax - sx * 0.4, 1.2, az - ad / 2 - 0.05, winM); if (!EKB) box(scene, 0.9, 2.1, 0.05, ax + sx * (aw / 2 - 0.8), 0, az - ad / 2 - 0.05, mat('#4a3524'));
          putRoof(scene, Object.assign({}, LK, { axis: 'x', kind: 'hip', rise: 0.24, over: 0.4 }), aw - 0.5, ad, ax + sx * 0.25, ah, az, stSnow ? mat('#dfe5ec') : mat(LK.roof[0], LK.roof[1]), wallM);
        }
        const LMx = LMk || {};
        if (LMx.floors === 2 && !BR) box(scene, Bd.w + 0.3, 0.3, 0.12, 0, 3.9, zf - 0.2, Bd.wood ? dk : white); // 1階と2階の間の帯
        if (LMx.timber) { // ハーフティンバー（白壁に黒い柱と筋かい）
          const tz = zf - 0.19;
          for (const y of [0.9, 2.95, H - 0.12]) { if (y > 2.5) { box(scene, Bd.w + 0.1, 0.16, 0.06, 0, y, tz, dk); continue; } // v15.74z5 腰の高さの横木は戸口であける
            const lw = (Bd.w + 0.1) / 2 - (dW / 2 + 0.2); for (const sg of [-1, 1]) box(scene, lw, 0.16, 0.06, sg * (dW / 2 + 0.2 + lw / 2), y, tz, dk); }
          for (let x = -hw + 0.1; x <= hw; x += 2.4) if (Math.abs(x) > dW / 2 + 0.2) box(scene, 0.16, H - 0.9, 0.06, x, 0.9, tz, dk);
          for (const sx of [-1, 1]) { const m = new T.Mesh(boxGeo(0.14, 2.6, 0.06), dk); m.position.set(sx * (hw - 2.2), 4.0 + (H - 4) / 2, tz); m.rotation.z = sx * 0.7; if (H > 4.5) scene.add(m); }
          if (RF) for (const k of [-1, 0, 1]) box(scene, 0.16, RF.rise * (1 - Math.abs(k) * 0.5) * 0.9, 0.06, k * (hw * 0.45), H, tz, dk);
        }
        if (LMx.spire === 'center' && RF) { const ty = RF.top - 0.6, sM = mat(LK.roof[0], LK.roof[1]); // 屋根の中央の八角の尖塔と時計
          const b = new T.Mesh(cyl(1.0, 1.0, 2.6, 8), wallM); b.position.set(0, ty + 1.3, zc - 1); scene.add(b);
          const c = new T.Mesh(cyl(0, 1.25, 3.4, 8), sM); c.position.set(0, ty + 2.6 + 1.7, zc - 1); scene.add(c); box(scene, 0.05, 0.9, 0.05, 0, ty + 6.0, zc - 1, mat('#2a2a2a'));
          if (ctx.clockTex) clockDisc(scene, ctx.clockTex, 1.1 * 0.54, 0, ty + 1.5, zc - 2.02); }
        if (LMx.clockTower && RF) { const ty = RF.top - 1.2, tw = 2.4; box(scene, tw, 3.0, tw, 0, ty, zc, wallM); // 屋根の中央の時計塔（とんがり帽子）
          const c = new T.Mesh(cyl(0, 2.0, 2.6, 4), mat(LK.roof[0], LK.roof[1])); c.rotation.y = Math.PI / 4; c.position.set(0, ty + 3.0 + 1.3, zc); scene.add(c);
          if (ctx.clockTex) { const fr = new T.Mesh(cyl(0.85, 0.85, 0.1, 24), mat('#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(0, ty + 1.9, zc - tw / 2 - 0.04); scene.add(fr); clockDisc(scene, ctx.clockTex, 1.4 * 0.54, 0, ty + 1.9, zc - tw / 2 - 0.11); } }
        if (LMx.chigi && RF) { const r = Math.max(0.5, (Bd.w - (zb - zf)) / 2) + 0.4; for (const sx of [-1, 1]) for (const a of [-0.45, 0.45]) { const m = new T.Mesh(boxGeo(0.14, 2.0, 0.14), dk); m.position.set(sx * r, RF.top + 0.5, zc); m.rotation.x = a; scene.add(m); } } // 千木
        if (LMx.porchClock && ctx.clockTex) { const pd = 4.2; const fr = new T.Mesh(cyl(0.6, 0.6, 0.1, 24), white); fr.rotation.x = Math.PI / 2; fr.position.set(0, 5.6, zf - pd - 0.08); scene.add(fr); clockDisc(scene, ctx.clockTex, 1.0 * 0.54, 0, 5.6, zf - pd - 0.15); }
        if (LMx.veranda) { const vw = Bd.w * 0.85, vr = new T.Mesh(boxGeo(vw, 0.12, 2.6), mat(LK.roof[0], LK.roof[1])); vr.position.set(0, 2.75, zf - 1.25); vr.rotation.x = -0.14; scene.add(vr); // 前に長く出た片流れの軒
          for (let x = -vw / 2 + 0.3; x <= vw / 2; x += 3.2) box(scene, 0.18, 2.55, 0.18, x, 0, zf - 2.4, dk); }
        if (LMx.clerestory && RF) { const cw = Bd.w * 0.55, cd = (zb - zf) * 0.35, y = RF.top - 0.7; box(scene, cw, 1.2, cd, 0, y, zc, wallM); box(scene, cw - 0.8, 0.55, 0.05, 0, y + 0.4, zc - cd / 2 - 0.03, winM); // 高窓のある2段目の屋根
          putRoof(scene, { kind: 'hip', axis: 'x', rise: 0.3, over: 0.4 }, cw, cd, 0, y + 1.2, zc, mat(LK.roof[0], LK.roof[1]), wallM); }
        if (LMx.lower) { const lw = (Bd.w + 0.04) / 2 - (Bd.doorW / 2 + 0.15), lm = mat(LMx.lower[0], 'siding'); for (const sg of [-1, 1]) box(scene, lw, LMx.lower[1], 0.06, sg * (Bd.doorW / 2 + 0.15 + lw / 2), 0, zf - 0.19, lm); } // 腰壁（v15.74z5 戸口はあける）
        if (LMx.spire === true && RF) { const sx = -hw + 1.0, sz = zf + 1.0; const ty = H + RF.rise * 0.6; box(scene, 2.2, ty, 2.2, sx, 0, sz, wallM); // 角の塔ととがり屋根
          const c = new T.Mesh(cyl(0, 1.75, 3.6, 4), mat(LK.roof[0], LK.roof[1])); c.position.set(sx, ty + 1.8, sz); c.rotation.y = Math.PI / 4; scene.add(c);
          box(scene, 0.06, 1.0, 0.06, sx, ty + 3.5, sz, mat('#2a2a2a')); }
        if (LMx.roundWin && RF) { const y = H + RF.rise * 0.38, z = zf - 0.2; // 妻の丸窓
          const fr = new T.Mesh(cyl(0.78, 0.78, 0.08, 28), white); fr.rotation.x = Math.PI / 2; fr.position.set(0, y, z); scene.add(fr);
          const gw = new T.Mesh(cyl(0.62, 0.62, 0.1, 28), winM); gw.rotation.x = Math.PI / 2; gw.position.set(0, y, z - 0.02); scene.add(gw);
          if (LMx.roundWin === 'half') box(scene, 1.9, 0.9, 0.06, 0, y - 0.9, z - 0.1, wallM); else { box(scene, 1.24, 0.06, 0.04, 0, y - 0.03, z - 0.08, white); box(scene, 0.06, 1.24, 0.04, 0, y - 0.62, z - 0.08, white); } }
        if (LMx.clockGable && RF && ctx.clockTex) { const y = H + RF.rise * 0.4; const fr = new T.Mesh(cyl(0.72, 0.72, 0.1, 28), mat('#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(0, y, zf - 0.2); scene.add(fr); clockDisc(scene, ctx.clockTex, 1.2 * 0.54, 0, y, zf - 0.27); }
        if (LMx.sorin && RF) { const bz = mat('#4a4a3e'); const ps = new T.Mesh(cyl(0.12, 0.16, 3.6, 10), bz); ps.position.set(0, RF.top + 1.8, zc); scene.add(ps); // 相輪
          for (let i = 0; i < 9; i++) { const r = new T.Mesh(cyl(0.48 - i * 0.03, 0.48 - i * 0.03, 0.08, 16), bz); r.position.set(0, RF.top + 0.7 + i * 0.28, zc); scene.add(r); }
          const hb = new T.Mesh(sph(0.22, 10, 8), bz); hb.position.set(0, RF.top + 3.7, zc); scene.add(hb); }
        if (LMx.porchGable) { const pw = dW + 5, pd = 4.2; // 大社：正面の大きな唐破風ふうの車寄せ
          for (const sx of [-1, 1]) for (const zz of [zf - pd + 0.4, zf - 0.4]) box(scene, 0.4, 3.4, 0.4, sx * (pw / 2 - 0.6), 0, zz, dk);
          box(scene, pw, 0.35, 0.35, 0, 3.3, zf - pd + 0.4, dk);
          putRoof(scene, { kind: 'gable', axis: 'z', rise: 0.55, over: 0.6 }, pw, pd, 0, 3.6, zf - pd / 2, mat(LK.roof[0], LK.roof[1]), dk);
          sign(scene, signTex([{ text: `${name}駅`, serif: true }], { bg: '#f5f0e1', fg: '#111827', border: '#1f2937', w: 512, h: 128 }), 3.2, 0.8, 0, 4.3, zf - pd - 0.06, Math.PI); } // 名札は車寄せの妻に
        if (LMx.dormer && RF) { const bM = mat(LK.roof[0], LK.roof[1]); // 門司港：中央の張り出しと屋根窓
          box(scene, 11, 1.5, 0.6, 0, RF.eave - 0.3, zf - 0.35, wallM); box(scene, 11.4, 0.25, 0.8, 0, RF.eave + 1.2, zf - 0.35, white); // 中央の屋上の飾り壁
          for (const x of (LMx.twinDomes ? [] : [-7, 7])) { box(scene, 1.4, 1.3, 1.6, x, RF.eave + RF.rise * 0.25, zf + 1.2, white); box(scene, 0.9, 0.8, 0.05, x, RF.eave + RF.rise * 0.25 + 0.25, zf + 0.38, winM);
            putRoof(scene, { kind: 'gable', axis: 'z', rise: 0.5, over: 0.15 }, 1.4, 1.6, x, RF.eave + RF.rise * 0.25 + 1.3, zf + 1.2, bM, white); }
          for (const x of [-dW / 2 - 0.5, dW / 2 + 0.5, -5.2, 5.2]) box(scene, 0.5, H, 0.14, x, 0, zf - 0.25, white);
          if (LMx.twinDomes) { const gM = mat('#4f7f6a'); for (const sx of [-1, 1]) { const tx = sx * (hw - 2.0), th = RF.eave + 1.8; box(scene, 3.4, th, 3.4, tx, 0, zf + 1.4, wallM); box(scene, 3.7, 0.25, 3.7, tx, th, zf + 1.4, white); // 左右の角ドーム
              const d = new T.Mesh(cyl(0.5, 2.3, 2.2, 4), gM); d.rotation.y = Math.PI / 4; d.position.set(tx, th + 1.35, zf + 1.4); scene.add(d); box(scene, 0.08, 1.0, 0.08, tx, th + 2.4, zf + 1.4, mat('#2a2a2a'));
              for (const y of [1.2, 4.6]) box(scene, 1.2, 1.3, 0.05, tx, y, zf - 0.32, winM); }
            if (ctx.clockTex) { const fr = new T.Mesh(cyl(0.7, 0.7, 0.1, 24), mat('#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(0, RF.eave + 0.45, zf - 0.68); scene.add(fr); clockDisc(scene, ctx.clockTex, 1.2 * 0.54, 0, RF.eave + 0.45, zf - 0.75); } } } // 付け柱
        for (const g of (LMx.fgs || (LMx.frontGable ? [{}] : []))) if (RF) { // 正面の妻（屋根から張り出す三角）。時計・窓・木骨・尖塔を付けられる
          const gw = g.w || (LK.axis === 'z' ? 6 : 7.5), gx = g.x != null ? -g.x : LK.axis === 'z' ? hw - 4 : 0, gr = g.rise || (LK.axis === 'z' ? 0.5 : 0.75), gm = g.white ? white : wallM, y0 = eaveY - 0.2, fz = zf - 0.6;
          const gR = putRoof(scene, { kind: 'gable', axis: 'z', rise: gr, over: 0.3 }, gw, 3.2, gx, y0, zf + 1.0, mat(LK.roof[0], LK.roof[1]), gm);
          if (LK.axis !== 'z') box(scene, gw, 0.6, 0.3, gx, eaveY - 0.8, zf - 0.45, gm);
          const gy = y0 + gR.rise * 0.3;
          if (g.clock && ctx.clockTex) { const r = Math.min(0.85, gw * 0.12); const fr = new T.Mesh(cyl(r + 0.12, r + 0.12, 0.1, 28), mat(g.clock === 'blue' ? '#1d4ed8' : '#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(gx, gy, fz - 0.05); scene.add(fr); clockDisc(scene, ctx.clockTex, r * 1.7 * 0.54, gx, gy, fz - 0.12); }
          if (g.win === 'half') { const r = Math.min(1.1, gw * 0.17), wf = new T.Mesh(cyl(r + 0.12, r + 0.12, 0.08, 24), white); wf.rotation.x = Math.PI / 2; wf.position.set(gx, gy - 0.3, fz - 0.05); scene.add(wf);
            const wg = new T.Mesh(cyl(r, r, 0.1, 24), winM); wg.rotation.x = Math.PI / 2; wg.position.set(gx, gy - 0.3, fz - 0.07); scene.add(wg); box(scene, 2 * r + 0.4, r + 0.2, 0.06, gx, gy - 0.3 - r - 0.2, fz - 0.14, gm); }
          if (g.win === 'slits') for (const k of [-1, 0, 1]) { box(scene, 0.42, 1.8, 0.05, gx + k * 0.8, gy - 1.3, fz - 0.06, winM); box(scene, 0.56, 0.08, 0.12, gx + k * 0.8, gy - 1.36, fz - 0.08, white); }
          if (g.timber) { box(scene, 0.16, gR.rise * 0.85, 0.06, gx, y0, fz - 0.06, dk); for (const sx of [-1, 1]) { const m = new T.Mesh(boxGeo(0.14, gR.rise * 0.8, 0.06), dk); m.position.set(gx + sx * gw * 0.2, y0 + gR.rise * 0.3, fz - 0.06); m.rotation.z = sx * 0.6; scene.add(m); } }
          if (g.finial) { const c = new T.Mesh(cyl(0, 0.35, 2.2, 6), mat('#3f4448')); c.position.set(gx, y0 + gR.rise + 0.9, fz + 0.3); scene.add(c); box(scene, 0.5, 0.5, 0.5, gx, y0 + gR.rise - 0.4, fz + 0.3, white); }
        }
        if (LMx.archWin) { const gl = winM, aw = LMx.archWin === 'small' ? 2.6 : 4.6, y0 = 3.3, y1 = y0 + (LMx.archWin === 'small' ? 1.6 : 2.4); // 正面の大きなアーチ窓と時計
          box(scene, aw + 0.5, y1 - y0 + 0.3, 0.12, 0, y0 - 0.15, zf - 0.2, white); box(scene, aw, y1 - y0, 0.05, 0, y0, zf - 0.28, gl);
          const ar = new T.Mesh(cyl(aw / 2 + 0.25, aw / 2 + 0.25, 0.12, 24), white); ar.rotation.x = Math.PI / 2; ar.position.set(0, y1, zf - 0.2); scene.add(ar);
          const ag = new T.Mesh(cyl(aw / 2, aw / 2, 0.06, 24), gl); ag.rotation.x = Math.PI / 2; ag.position.set(0, y1, zf - 0.29); scene.add(ag);
          for (let k = -1; k <= 1; k++) box(scene, 0.08, y1 - y0 + aw / 2, 0.06, k * aw / 4, y0, zf - 0.32, white);
          if (ctx.clockTex && !LMx.modern) { const fr = new T.Mesh(cyl(0.75, 0.75, 0.1, 24), mat('#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(aw / 2 + 2.6, H - 1.6, zf - 0.2); scene.add(fr); clockDisc(scene, ctx.clockTex, 1.3 * 0.54, aw / 2 + 2.6, H - 1.6, zf - 0.27); } }
        const nTW = LMx.tallWins === true ? 6 : LMx.tallWins || 0;
        for (let i = 0; i < nTW; i++) { const x = -(nTW - 1) * 1.25 + i * 2.5, y0 = 3.2, h = LMx.modern ? H - 3.8 : H - 5.2; // 正面の高い窓
          box(scene, 1.5, h + 0.2, 0.1, x, y0 - 0.1, zf - 0.2, white); box(scene, 1.2, h, 0.05, x, y0, zf - 0.27, winM); for (let k = 1; k < 4; k++) box(scene, 1.2, 0.05, 0.06, x, y0 + h * k / 4, zf - 0.3, white); }
      }
    } else {
      if (EK && Q()) { const [kind, sd] = shelterKind(name, regS); EK.shelter(scene, L.look, { x: L.shelter.x, z: 0.32, kind, seed: sd, snow: stSnow, tube, lits: ctx.litMats || (ctx.litMats = new Set()) }); if (NLL) NLL.push({ x0: L.shelter.x - 0.6, x1: L.shelter.x + 0.6, y: 2.1, z: 1.6, p: 2.2 }); } else {
      const s = L.shelter, shM = EK ? (L.look && L.look.seed % 2 ? EK.tate('#75675a') : EK.yoko('#7b6b59')) : mat('#8b5a2b');
      box(scene, 4, 2.6, 0.15, s.x, 0, s.z - 1, shM);
      box(scene, 0.15, 2.6, 2.2, s.x - 2, 0, s.z, shM);
      box(scene, 0.15, 2.6, 2.2, s.x + 2, 0, s.z, shM);
      box(scene, 4.6, 0.15, 2.8, s.x, 2.6, s.z, mat(stSnow ? '#cfd6df' : '#374151'));
      box(scene, 3.2, 0.45, 0.5, s.x, 0, s.z - 0.6, mat('#7c5a3a'));
      if (Q()) {
        const dk = mat('#3b2a1c'), wn = glass('#94a3b8');
        box(scene, 3.85, 0.85, 0.04, s.x, 0, s.z - 0.9, mat('#5b4636'));
        box(scene, 3.85, 1.72, 0.04, s.x, 0.85, s.z - 0.9, mat('#e7e0d0'));
        for (const sx of [-1, 1]) {
          box(scene, 0.05, 0.95, 1.1, s.x + sx * 2.0, 1.15, s.z, wn);
          box(scene, 0.18, 0.06, 1.24, s.x + sx * 2.0, 2.1, s.z, dk);
          box(scene, 0.18, 0.06, 1.24, s.x + sx * 2.0, 1.11, s.z, dk);
        }
        box(scene, 4.72, 0.12, 0.1, s.x, 2.62, s.z + 1.4, dk);
        sign(scene, signTex([{ text: '時刻表', size: 28 }, { text: '上り 6:12 8:05 10:18', size: 18 }, { text: '下り 6:48 9:10 11:32', size: 18 }], { bg: '#f8fafc', fg: '#111827', border: '#1e3a8a', w: 320, h: 200 }), 0.78, 0.48, s.x + 1.42, 1.65, s.z - 0.86, 0);
        const sbin = new T.Mesh(cyl(0.2, 0.18, 0.68, 12), mat('#2f6b3a')); sbin.position.set(s.x + 1.65, 0.34, s.z - 0.55); scene.add(sbin);
      }
      tube(s.x, 2.5, s.z, 1.2);
      sign(scene, signTex(['無人駅です', { text: 'きっぷは車内で車掌からお求めください', size: 24 }], { bg: '#fef9c3', fg: '#111827', border: '#a16207', w: 640, h: 180 }), 2.4, 0.7, s.x, 1.7, s.z - 0.85, 0);
      }
      const lk = Q() && L.look;
      if (!(lk && lk.small)) {
        sign(scene, signTex([`${name}駅`], { bg: '#ffffff', fg: '#111827', border: '#1f2937', w: 512, h: 128 }), 2.4, 0.6, -12, 2.2, -5.6, Math.PI, true);
        box(scene, 0.1, 2.0, 0.1, -13.1, 0, -5.6, poleM); box(scene, 0.1, 2.0, 0.1, -10.9, 0, -5.6, poleM);
      }
      if (lk && lk.small) buildSmallWaitingRoom(ctx, scene, L, lk, name, { mat, box, cyl, sign, signTex, canvasTex, glass, treeQ, FONT, matCache, stSnow, EK, names: EK && nearNames(ctx.stIdx, name), cold: coldNow(lk), person, roma: EKM && EKM.roma(name), line: ((dirs.find((q) => name === '宇美' && q.line && /勝田/.test(q.line.name)) || dirs[0] || {}).line || {}).name });
    }

    // 遠景
    if (Q()) { // v15.74s 山なみ：とがった山を並べるのをやめ、つながった尾根を2重に。遠いほど空の色に近づく（色は時刻で _applySkyQ が決める）
      ctx.ridges = [];
      ctx.rgZ = Math.min(60, L.zMax / 2); ctx.rgS = Math.max(1, Math.min(1.25, (L.zMax + 240) / 300)); // v15.78f166 ホームの多い駅（上野など）では、いちばん奥のホームが手前の山なみの輪の外にはみ出し、床が青緑の面でかくれていた。輪を駅のまん中に置き、広げる
      const row0 = window.JNR_1981_ALL_STATIONS.all[ctx.stIdx], beta0 = lineBearing(ctx.stIdx, ctx.deps), land0 = landAt(row0[1], row0[2], beta0);
      ctx.land = land0; ctx.beta = beta0; SNOW_LAT = row0[1]; SNOW_LON = row0[2];
      const softH = (H0) => { const H = Float32Array.from(H0), N = H.length - 1; for (let q = 0; q < 2; q++) { for (let i = 1; i <= N; i++) if (H[i] > 0) H[i] = Math.min(H[i], Math.max(0, H[i - 1]) + 2.6); H[0] = H[N]; for (let i = N - 1; i >= 0; i--) if (H[i] > 0) H[i] = Math.min(H[i], Math.max(0, H[i + 1]) + 2.6); H[N] = H[0]; } return H; }; // v15.78f167 山の端が崖のように切れないよう、稜線のかたむきをおさえる
      const ridge = (R, seed, k, near, band) => { const N = 240, ROWS = 8, Cc = [], I = [];
        for (let i = 0; i <= N; i++) { srnd = 1000 + i * 7 + seed * 13; const tone = 0.82 + rnd() * 0.18; for (let r = 0; r <= ROWS; r++) { const v = (0.62 + 0.38 * (r / ROWS)) * tone; Cc.push(v, v, v); } }
        for (let i = 0; i < N; i++) for (let r = 0; r < ROWS; r++) { const q = i * (ROWS + 1) + r, n = q + ROWS + 1; I.push(q, q + 1, n, n, q + 1, n + 1); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * (ROWS + 1) * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(Cc), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array((N + 1) * (ROWS + 1) * 2), 2)); g.setIndex(I);
        const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: ridgeTex(stSnow ? Math.min(2, (band || 0) + 1) : band || 0), vertexColors: true, fog: false, toneMapped: false, side: T.DoubleSide })); g.setAttribute('rd', new T.BufferAttribute(new Float32Array((N + 1) * (ROWS + 1)), 1)); g.setAttribute('rk', new T.BufferAttribute(new Float32Array((N + 1) * (ROWS + 1)).fill(1), 1)); g.setAttribute('rh', new T.BufferAttribute(new Float32Array((N + 1) * (ROWS + 1) * 2), 2));
        const rL = { value: new T.Vector3([1, 0.75, 0.45][band || 0] || 0.45, seed, [1, 2, 3][band || 0] || 2) }; m.userData.hz = { value: new T.Color('#a9b8c4') }; m.userData.s0 = { value: new T.Color() }; m.userData.s1 = { value: new T.Color() }; m.userData.sy = { value: new T.Vector2(-2, 1) }; m.userData.s2 = { value: new T.Color() }; m.onBeforeRender = (rd) => { const c = m.userData.s2.value.copy(m.userData.s1.value); if (!rd.getRenderTarget()) c.convertLinearToSRGB(); }; /* three のかすみの色と同じ扱い（画面へ直に描く時は、画面の色のまま混ぜる） */ g.setAttribute('rc', new T.BufferAttribute(new Float32Array((N + 1) * (ROWS + 1) * 3).fill(2), 3)); m.userData.fd = { value: new T.Color('#5a6b40') }; m.userData.vl = { value: 0 }; m.userData.vk = { value: 0 }; m.userData.nk = { value: 0 }; m.userData.ev = { value: new T.Vector3(1, 1, 1) }; m.userData.ek = { value: 0 };
        const rA = { get value() { return ctx.snowSt ? 0 : SEASON === 'autumn' ? [0.42, 0.27, 0.12][band || 0] || 0 : SEASON === 'winter' ? [0.4, 0.24, 0.1][band || 0] || 0 : 0; } }, rB = { get value() { return ctx.snowSt ? [1, 0.7, 0.3][band || 0] || 0.2 : [1, 0.5, 0.22][band || 0] || 0.2; } }, rWn = { get value() { return SEASON === 'winter' ? Math.max(0.3, Math.min(0.95, 0.3 + (SNOW_LAT - 33.3) * 0.18)) : 0; } }; /* v15.78f443 冬に葉の落ちる木の割合。暖かい土地ほど、冬も緑の照葉樹 */
        m.material.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, YUU); sh.uniforms.rA = rA; sh.uniforms.rWn = rWn; sh.uniforms.rFd = m.userData.fd; sh.uniforms.rSf = SFU; sh.uniforms.rVl = m.userData.vl; sh.uniforms.rVk = m.userData.vk; sh.uniforms.rNk = m.userData.nk; sh.uniforms.rEv = m.userData.ev; sh.uniforms.rEk = m.userData.ek; sh.uniforms.rSn = { get value() { return ctx.snowSt ? 1 : 0; } }; /* v15.78f442 乗った駅でなく、いま走っている所の雪で（雪の谷の奥に、金色の山が見えた：松本から北） */ sh.uniforms.rB = rB; sh.uniforms.rSe = { get value() { return { spring: 1, summer: 2, autumn: 3 }[SEASON] || 0; } }; sh.uniforms.rHz = m.userData.hz; sh.uniforms.rS0 = m.userData.s0; sh.uniforms.rS1 = m.userData.s1; sh.uniforms.rSy = m.userData.sy; sh.uniforms.rS2 = m.userData.s2; sh.uniforms.rL = rL; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float rk; varying float vRk; attribute float rd; varying float vRd; attribute vec3 rc; varying float vRc; varying float vRb; varying float vRs; attribute vec2 rh; varying vec2 vRh; varying vec3 vRw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRk = rk; vRd = rd; vRc = rc.x; vRb = rc.x > 1.5 ? 0.0 : rc.y; vRs = rc.x > 1.5 ? 99.0 : rc.z; vRh = rh; vRw = ( modelMatrix * vec4( position, 1.0 ) ).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          ${YS_GLSL} float rFw = 0.0; float rWs = 0.0; float rU9 = 0.0; float rPl = 0.0; uniform vec3 rEv; uniform float rEk; varying float vRk; varying float vRd; varying float vRc; varying float vRb; varying float vRs; uniform vec3 rS0; uniform vec3 rS1; uniform vec3 rS2; uniform vec2 rSy; varying vec3 vRw; uniform float rA; uniform float rWn; uniform float rSe; uniform float rSn; uniform float rVl; uniform float rVk; uniform float rNk; uniform vec3 rFd; uniform float rSf; uniform float rB; varying vec2 vRh; uniform vec3 rHz; uniform vec3 rL;
          void rOv( inout vec3 c, inout float a, vec3 x, float m ) { c = c * ( 1.0 - m ) + x * m; a = a * ( 1.0 - m ) + m; }
          float rH( vec2 p ) { p = mod( p, 4096.0 ); vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
          float rP( float x, float per, float o ) { x = mod( x, per ); float i = floor( x ), f = x - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( rH( vec2( i, o ) ), rH( vec2( mod( i + 1.0, per ), o ) ), f ); }
          float rS( float u, float n, float o ) { return ( rP( u * n, n * 4.0, o ) * 0.6 + ( 1.0 - abs( 2.0 * rP( u * n * 0.5, n * 2.0, o + 1.0 ) - 1.0 ) ) * 0.4 ) * 0.72 + rP( u * n * 3.0, n * 12.0, o + 3.0 ) * 0.22 + rP( u * n * 13.0, n * 52.0, o + 5.0 ) * 0.06; }
          /* v15.78f311 遠い木立：1本ずつ高さ・太さ・すき間のちがう木（3割はとがった杉）。x＝高さ0〜1、y＝その木の番号 */
          vec2 rC( float w, float o ) { float c = floor( w ), b = 0.0, n = 0.0; for ( int j = -1; j <= 1; j ++ ) { float k = c + float( j ), h1 = rH( vec2( k, o ) ), h2 = rH( vec2( k, o + 7.0 ) ), cd = step( 0.70, h2 ), x = abs( w - k - 0.2 - 0.6 * rH( vec2( k, o + 3.0 ) ) ) / mix( 0.50 + 0.45 * h2, 0.42, cd ), h = step( 0.16, h1 ) * ( 0.42 + 0.50 * h1 ) * mix( sqrt( max( 0.0, 1.0 - x * x ) ), max( 0.0, 1.0 - x ) * 1.25, cd ); if ( h > b ) { b = h; n = h2; } } return vec2( b, n ); }
          float rN( vec2 p );
          /* v15.78f317 低い山の尾根と沢：上から下へ走る沢が、くねって枝分かれする面。0＝沢の底、1＝尾根 */
          float rZ( vec2 p ) { p.x += 0.8 * rN( vec2( p.x * 0.6 + 3.0, p.y * 0.8 ) ); return abs( 2.0 * rN( vec2( p.x * 0.62 + p.y * 0.26, p.y * 0.20 + 11.0 ) ) - 1.0 ) + 0.42 * abs( 2.0 * rN( vec2( p.x * 1.7 - p.y * 0.55, p.y * 0.52 + 29.0 ) ) - 1.0 ); }
          /* v15.78f318 雪の山の林の濃さ：尾根と陰の側に多く、白い所は尾根から谷へ下る細長い沢の形に（丸いかたまりだと雲や迷彩に見えた）。q＝場所、s＝斜面の向き、u＝尾根からの下がり */
          float rW( vec2 q, float s, float u, float b, float c ) { float w = 0.7 * rN( vec2( q.x * 1.3, q.y * 1.1 + 60.0 ) ), g = rN( vec2( q.x * 1.25 + s * 1.5 * q.y + w, q.y * 0.55 ) ) * 0.68 + rN( vec2( q.x * 3.1 + s * 3.0 * q.y + 2.0 * w, q.y * 1.3 + 40.0 ) ) * 0.32; return smoothstep( 0.36, 0.66, 0.42 * exp( -u * 0.7 ) - 0.16 * s + 0.72 * g + 0.14 * b + 0.16 * c - 0.06 ); }
          float rN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( rH( i ), rH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( rH( i + vec2( 0.0, 1.0 ) ), rH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`).replace('#include <map_fragment>', `#ifdef USE_MAP
          /* v15.78f321 稜線の峰と鞍部：山なみのデータは1.5度ごとの最高点なので、あいだのくぼみがならされ、低い山の上が水平な崖のように見えた→峰の高さはそのまま、あいだを下げる。rTp＝その向きの稜線（1＝データの高さ） */
          float rTp = 1.0; if ( vRh.y > 2.5 ) { float o = rL.y + 61.0, a = rP( vMapUv.x * 3.0, 12.0, o + 9.0 ), p1 = rP( vMapUv.x * 11.0, 44.0, o ), p2 = rP( vMapUv.x * 27.0 + 0.6 * p1, 108.0, o + 2.0 ), p3 = rP( vMapUv.x * 71.0, 284.0, o + 4.0 ); rTp = 1.0 - smoothstep( 2.5, 6.0, vRh.y ) * mix( 1.0, 0.25, smoothstep( 14.0, 34.0, vRh.y ) ) * smoothstep( 0.4, 1.0, min( vRc, 1.0 ) ) * ( 0.20 + 0.22 * a ) * ( 1.0 - ( 0.58 * p1 + 0.30 * p2 + 0.12 * p3 ) ); }
          bool rCut = rL.x > 0.9 && vRh.x > 1.002; rFw = 0.0; rWs = 0.0; if ( vRh.y > 2.5 && vRh.x > rTp - rL.x * rL.x * ( 0.1 + 0.9 * rN( vec2( vMapUv.x * 90.0, rL.y + 5.0 ) ) ) * ( 0.26 * rN( vec2( vMapUv.x * 640.0, rL.y ) ) + 0.2 * rN( vec2( vMapUv.x * 1500.0, rL.y + 9.0 ) ) ) / ( vRh.y + 2.3 )) rCut = true; /* v15.78f261 稜線の木のぎざぎざ */ float rMix = 0.0, rBm = 0.0, rSa = 0.0; vec3 rSc = vec3( 0.0 ); vec3 rBc = vec3( 0.0 ); float rT = texture2D( map, vMapUv * rL.z ).r; if ( rSn < 0.5 ) rT = clamp( 0.70 + ( rT - 0.70 ) * 1.12, 0.0, 1.0 ); diffuseColor *= vec4( vec3( mix( 0.7, rT, vRk ) ), 1.0 );
          /* v15.78f142 遠い山：杉の植林と雑木のまだら、沢すじの濃い緑、秋の色づき、こずえのざらつき。遠い尾根ほど弱く */
          { vec2 q = vec2( vMapUv.x, vMapUv.y * 0.5 ) * 100.0; float w = rB * smoothstep( 0.012, 0.03, vMapUv.y ), n1 = rN( q * 0.55 ) * 0.7 + rN( q * 1.5 + 7.0 ) * 0.3, n2 = rN( q * 0.7 + 31.0 ) * 0.7 + rN( q * 2.1 + 3.0 ) * 0.3, fd = 1.0 - smoothstep( 0.3, 1.1, length( fwidth( q ) ) * 9.0 );
          float ced = smoothstep( 0.44, 0.72, n1 + ( 0.7 - rT ) * 0.35 + ( rN( q * 11.0 ) - 0.5 ) * 0.04 );
          diffuseColor.rgb *= mix( vec3( 1.0 ), mix( vec3( 1.035, 1.035, 1.0 ), vec3( 0.90, 0.93, 0.94 ), ced ), w );
          if ( rSn > 0.5 ) { /* v15.78f294 雪国の冬の山：雑木の斜面は雪で白く、杉の植林は濃く残る（山ぜんぶが同じ灰色だった） */ float r1 = abs( 2.0 * rN( vec2( q.x * 1.1 + q.y * 0.8, q.y * 0.55 + 21.0 ) ) - 1.0 ), r2 = abs( 2.0 * rN( vec2( q.x * 2.9 - q.y * 1.3, q.y * 1.2 + 43.0 ) ) - 1.0 ), pm = 1.0 - 0.8 * smoothstep( 8.0, 17.0, vRh.y ) /* 高く見える山は、もようを弱めて尾根と谷のかげを残す */, rv = mix( 0.8, 0.62 * smoothstep( 0.0, 0.7, r1 ) + 0.38 * smoothstep( 0.0, 0.7, r2 ), pm ), cd = 0.85 * mix( 0.6, 1.0, pm ) * smoothstep( 0.46, 0.70, n1 * 0.62 + 0.38 * rN( q * 2.3 + 3.0 ) + ( 0.62 - rv ) * 0.16 + ( 0.7 - rT ) * 0.3 + ( rN( q * 4.0 + 13.0 ) - 0.5 ) * 0.2 + ( rN( q * vec2( 13.0, 9.0 ) ) - 0.5 ) * 0.22 * fd ), op = ( 1.0 - cd ) * ( 0.74 + 0.26 * smoothstep( 0.3, 0.6, n2 ) ) + 0.18, tw = 1.0 - 0.34 * fd * rN( q * vec2( 13.0, 9.0 ) + 5.0 ); diffuseColor.rgb *= 1.0 - 0.14 * cd * rL.x; rSc = mix( rFd * 1.04, rHz, ( 1.0 - rL.x ) * 0.7 ) * mix( 0.32 + 0.84 * rT, 0.62 + 0.20 * rT + 0.26 * rv, pm ) * tw * ( 1.0 - 0.34 * rNk ); rSa = clamp( op, 0.0, 1.0 ) * 0.86 * smoothstep( 0.0, 0.03, vMapUv.y ); }
          diffuseColor.rgb *= 1.0 + ( ( rN( q * 9.0 ) - 0.5 ) * 0.20 + ( rN( q * vec2( 4.2, 5.6 ) + 17.0 ) - 0.5 ) * 0.16 ) * w * fd;
          if ( rSn < 0.5 ) { /* v15.78f308 森の山（手本：1985年8月の村上駅・間島駅の写真）：暗い青緑で、上から光の当たる木のこんもりが細かくならぶ */
            vec2 q9 = vec2( q.x * 0.82 + q.y * 0.45, q.y * 0.86 - q.x * 0.57 ), c1 = q9 * 13.0 + 2.6 * vec2( rN( q * 4.3 ), rN( q * 3.7 + 19.0 ) ), c2 = vec2( q.x * 0.9 - q.y * 0.4, q.y * 0.9 + q.x * 0.43 ) * 5.0 + 50.0 + 1.6 * rN( q * 1.9 ); float w1 = 1.0 - smoothstep( 0.35, 1.0, length( fwidth( q ) ) * 9.0 ), w2 = 1.0 - smoothstep( 0.35, 1.0, length( fwidth( c2 ) ) ), e1 = rN( c1 + vec2( 0.0, 0.3 ) ) - rN( c1 - vec2( 0.0, 0.3 ) ), e2 = rN( c2 + vec2( 0.0, 0.3 ) ) - rN( c2 - vec2( 0.0, 0.3 ) ), fk = smoothstep( 0.012, 0.03, vMapUv.y ) * rL.x;
            diffuseColor.rgb *= ( 1.0 - fk * ( 0.85 * e1 * w1 + 0.55 * e2 * w2 ) ) * mix( vec3( 1.0 ), mix( vec3( 0.86, 0.90, 0.82 ), vec3( 0.68, 0.78, 0.75 ), ced ), fk ); }
          diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 1.26, 1.03, 0.84 ), rA * ( 1.0 - 0.9 * ced ) * smoothstep( 0.25, 0.75, n2 ) * smoothstep( 0.012, 0.03, vMapUv.y ) ); }
          /* v15.78f317 低い山（高さ約7度より下）は、絵の谷がほとんど出ず、同じ模様の壁に見えた→沢と尾根を、日の当たる側と陰の側で描く */
          if ( vRh.y > 0.6 ) { vec2 q = vec2( vMapUv.x, vMapUv.y * 0.5 ) * 100.0 + rL.y * 13.0; float z0 = rZ( q ), zd = clamp( ( rZ( q + vec2( 0.14, 0.05 ) ) - rZ( q - vec2( 0.14, 0.05 ) ) ) * 1.9, -1.0, 1.0 ), kz = smoothstep( 0.6, 3.0, vRh.y ) * mix( 1.0, 0.35, smoothstep( 9.0, 22.0, vRh.y ) ) * mix( 0.45, 1.0, rL.x ) * ( 1.0 - 0.75 * smoothstep( 0.82, 1.0, vRh.x / rTp ) ) * ( 1.0 - 0.7 * rNk );
            diffuseColor.rgb *= 1.0 + kz * ( 0.17 * zd - 0.13 * ( 1.0 - smoothstep( 0.0, 0.42, z0 ) ) + 0.04 ); }
          /* v15.78f143 手前の尾根：1枚の幕でなく、低い尾根が2重に重なって、その奥ほどかすむ */
          { float ht = vRh.x, k = rL.x * smoothstep( 7.0, 20.0, vRh.y ); if ( k > 0.0 ) { float v1 = rP( vMapUv.x * 2.5, 10.0, rL.y + 21.0 ), v2 = rP( vMapUv.x * 3.5, 14.0, rL.y + 27.0 ), t1 = 0.10 + 0.24 * v1 + ( 0.34 + 0.34 * v2 ) * rS( vMapUv.x, 7.0, rL.y ), t2 = -0.10 + 0.24 * v2 + ( 0.24 + 0.34 * v1 ) * rS( vMapUv.x + 0.37, 10.0, rL.y + 11.0 ), aw = fwidth( ht ) + 0.004;
            float l1 = 1.0 - smoothstep( -aw, aw, ht - t1 ), l2 = 1.0 - smoothstep( -aw, aw, ht - t2 ), dn = mix( max( 0.0, ht - max( t1, t2 ) ), max( 0.0, ht - t2 ), l1 ), hz = ( 0.10 + 0.15 * v2 ) * mix( 0.92, 1.0, rSn ) * exp( -dn * ( 4.0 + 4.0 * v1 ) ) * ( 1.0 - l2 );
            float near = max( l1 * 0.5, l2 ); diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.84, 0.90, 0.82 ), near * k ); rMix = hz * k; } }
          /* v15.78f317 低い山にも、手前の尾根が3重に重なる。尾根のすぐ後ろの谷はかすみ、手前ほど濃い。山が低いほど尾根の幅もせまい */
          { float ht = vRh.x / rTp, k = mix( 0.6, 1.0, rL.x ) * smoothstep( 1.0, 3.0, vRh.y ) * ( 1.0 - smoothstep( 9.0, 18.0, vRh.y ) ); if ( k > 0.0 && ht > 0.02 ) { float aw = fwidth( ht ) + 0.006, tn = 1.0, dn = 9.0, sl = 0.0, fo = 0.0, dp = 1.0; vec2 qf = vec2( vMapUv.x, vMapUv.y * 0.5 ) * 100.0; float cr = rSn > 0.5 ? rN( qf * vec2( 12.0, 8.0 ) ) : 0.0, cb = rSn > 0.5 ? rN( qf * vec2( 3.4, 4.6 ) + 9.0 ) : 0.0; if ( rSn > 0.5 ) { float u0 = max( 0.0, 1.0 - ht ) * ( vRh.y + 2.3 ); sl = 0.8 * ( rN( vec2( qf.x * 0.9 + 0.5 * qf.y + 5.0, qf.y * 0.25 ) ) * 2.0 - 1.0 ); fo = rW( qf + vec2( 77.0, 0.0 ), sl * 0.6 + 0.5 * ( rN( vec2( qf.x * 0.4, 5.0 ) ) - 0.5 ), u0, cb, cr ); }
            for ( int j = 0; j < 3; j ++ ) { float J = float( j ), n = 17.0 + 7.0 * J, o = rL.y + 41.0 + 7.0 * J, x = vMapUv.x + 0.0029 * J * ht, en = rP( x * 5.0, 20.0, o + 2.0 ), t = ( 0.88 - 0.27 * J ) * ( 0.30 + 0.35 * en + 0.62 * rS( x, n, o ) ), t2 = ( 0.88 - 0.27 * J ) * ( 0.30 + 0.35 * en + 0.62 * rS( x + 0.0035, n, o ) ), l = 1.0 - smoothstep( -aw, aw, ht - t );
              tn = mix( tn, 0.95 - 0.055 * J, l ); dn = mix( min( dn, max( 0.0, ht - t ) ), 9.0, l ); sl = mix( sl, clamp( ( t2 - t ) * 9.0, -1.0, 1.0 ) * exp( -max( 0.0, t - ht ) * 5.0 ), l );
              if ( rSn > 0.5 ) { /* v15.78f318 雪の低い山（手本：1986年3月の飯山線・越後川口駅の写真）：白い斜面と、尾根にそった黒い杉林がくっきり分かれる */ float up = max( 0.0, t - ht ) * ( vRh.y + 2.3 ), s7 = clamp( ( rP( ( x + 0.03 ) * n, n * 4.0, o ) - rP( ( x - 0.03 ) * n, n * 4.0, o ) ) * 1.6, -1.0, 1.0 ); /* 稜線の細かいぎざぎざは使わない（縦の細いすじになった） */ sl = mix( sl, s7 * 0.75, l ); fo = mix( fo, rW( qf + vec2( J * 31.0, 0.0 ), s7, up, cb, cr ), l ); dp = mix( dp, 0.55 + 0.45 * exp( -up * 0.5 ), l ); } }
            diffuseColor.rgb *= mix( vec3( 1.0 ), mix( vec3( tn, mix( tn, 1.0, 0.25 ), tn ) * ( 1.0 + 0.15 * sl ), vec3( mix( 1.0, 0.52 + 0.26 * cr, fo ) ), rSn ), k ); if ( rSn > 0.5 ) { float b9 = clamp( 0.5 - 0.62 * sl + 0.35 * ( 1.0 - dp ), 0.0, 1.0 ); rSc *= mix( vec3( 1.0 ), ( vec3( 1.32, 1.26, 1.17 ) - vec3( 0.42, 0.33, 0.20 ) * b9 ) * ( 0.90 + 0.16 * cb ) /* 雑木の疎林のむら */, k ); rSa = mix( rSa, mix( 0.94, 0.20 + 0.16 * cb, fo ), k * 0.92 ); } rMix = max( rMix, k * 0.24 * mix( 1.0, 0.6, rSn ) * exp( -dn * 7.0 ) ); } }
          /* v15.78f381 雪のない季節の山も同じ地形の絵で：日の当たる面は明るい黄緑、かげの面は青い暗い緑に。手前の尾根のかすみは弱く（煙のような白い縦のむらに見えた） */
          if ( rSn < 0.5 && vRh.y > 1.0 ) { float cn = rL.x > 0.9 ? 0.40 : rL.x > 0.6 ? 0.32 : 0.26, wl = smoothstep( 11.0, 14.0, vRh.y ), re = ( mix( texture2D( map, vMapUv * 2.0 + vec2( rL.y * 0.29, 0.0 ) ).r, texture2D( map, vMapUv * rL.z, -0.5 ).r, wl ) / 0.7 - 1.0 ) / cn, li = smoothstep( -0.95, 0.75, re ), ky = smoothstep( 1.0, 4.0, vRh.y ) * mix( 0.55, 1.0, rL.x ) * ( 1.0 - 0.6 * rNk ) * ( 1.0 - 0.60 * rSf * rSf * rSf );
            diffuseColor.rgb *= ( 1.0 - 0.20 * rSf * rSf ) * mix( vec3( 1.0 ), mix( vec3( 0.56, 0.65, 0.76 ), rWn > 0.0 ? vec3( 1.40, 1.31, 1.18 ) : vec3( 1.42, 1.36, 1.16 ), li ), ky ); float c9 = 0.0; { /* v15.78f390 遠い山の森：濃い杉の植林・明るい雑木・若い植林が区画に分かれ、木の頭がこんもり並ぶ（フェルトの布のように見えた。手本：国土地理院の1970年代の空中写真の、杉と雑木の分かれ方） */
              vec2 qb = vec2( vMapUv.x, vMapUv.y * 0.5 ) * 100.0; float fw = length( fwidth( qb ) ), wb = rN( qb * 5.0 + 3.0 ) - 0.5, f7 = 1.0 - smoothstep( 0.35, 1.1, fw * 9.0 ), f8 = 1.0 - smoothstep( 0.35, 1.1, fw * 19.0 ), tq = rN( qb * vec2( 13.0, 11.0 ) + 61.0 ) - 0.5, ce = smoothstep( 0.49, 0.555, rN( qb * vec2( 0.38, 0.50 ) + 20.0 ) * 0.64 + rN( qb * vec2( 1.2, 1.6 ) + 44.0 ) * 0.36 + wb * 0.13 + tq * 0.20 * f7 - 0.10 * ( li - 0.5 ) );
              vec2 gq = mat2( 0.88, 0.47, -0.47, 0.88 ) * qb * vec2( 0.62, 0.85 ) + vec2( wb, rN( qb * 5.0 + 71.0 ) - 0.5 ) * 0.16 + rN( qb * 0.4 + 9.0 ) * 1.1, gi = floor( gq ); float g0 = fract( sin( dot( gi, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ), yg = step( g0, 0.055 ); ce = mix( ce, 1.0, 0.8 * step( 0.10, g0 ) * step( g0, 0.20 ) );
              float t7 = rN( qb * vec2( 8.4, 5.6 ) ) - rN( qb * vec2( 8.4, 5.6 ) - vec2( 0.22, 0.42 ) ), t8 = rN( qb * vec2( 21.0, 13.0 ) + 31.0 ) - rN( qb * vec2( 21.0, 13.0 ) + 31.0 - vec2( 0.2, 0.42 ) );
              vec3 kF = mix( vec3( 1.04, 1.04, 0.80 ), vec3( 0.58, 0.72, 0.68 ), ce ); kF = mix( kF, vec3( 1.26, 1.20, 0.84 ), yg * 0.7 ); if ( rWn > 0.0 ) { /* v15.78f443 雪のない冬：雑木は葉が落ちて灰茶、杉と照葉樹は濃い緑（紅葉のような黄色とだいだいのまだらだった） */ float nb = smoothstep( -0.10, 0.10, rN( qb * vec2( 0.9, 1.2 ) + 130.0 ) * 0.6 + rN( qb * vec2( 3.1, 3.7 ) + 140.0 ) * 0.4 - ( 0.72 - 0.56 * rWn ) ); kF = mix( mix( vec3( 0.66, 0.78, 0.64 ), vec3( 1.46, 1.10, 1.16 ), nb ), vec3( 0.54, 0.64, 0.58 ), ce ); } kF *= 1.0 + mix( 1.25, 0.65, ce ) * t7 * f7 + mix( 0.75, 1.5, ce ) * t8 * f8;
              diffuseColor.rgb *= mix( vec3( 1.0 ), kF, ky * mix( 0.45, 1.0, rL.x ) * ( 1.0 - 0.6 * clamp( rEk, 0.0, 1.0 ) ) ); c9 = ce; }
            if ( rA > 0.01 && rWn < 0.01 ) { vec2 qa = vec2( vMapUv.x, vMapUv.y * 0.5 ) * 100.0; float na = rN( qa * vec2( 0.9, 1.3 ) + 80.0 ) * 0.55 + mix( 0.5, rN( qa * vec2( 9.0, 8.0 ) + 90.0 ), 1.0 - smoothstep( 0.3, 1.0, length( fwidth( qa ) ) * 8.0 ) ) * 0.45; diffuseColor.rgb *= mix( vec3( 1.0 ), mix( vec3( 1.42, 1.06, 0.62 ), vec3( 1.50, 0.86, 0.60 ), smoothstep( 0.52, 0.62, rN( qa * 1.7 + 11.0 ) ) ), ky * min( 1.0, rA * 1.7 ) * rL.x * smoothstep( 0.36, 0.60, na ) * ( 1.0 - 0.75 * c9 ) * ( 1.0 + 0.25 * ( 1.0 - c9 ) ) ); } /* 秋の雑木の色づき */ rMix *= 1.0 - 0.75 * smoothstep( 1.0, 4.0, vRh.y ); rMix = max( rMix, 0.42 * rSf * rSf * rSf * ( 1.0 + 0.4 * ( 1.0 - vRh.x ) ) * ( 1.0 - 0.6 * rNk ) ); }
          /* v15.78f379 雪国の冬の山（手本：苗場山・白馬の冬の写真）：雨水がけずった地形の絵をを、山の高さに合う細かさで使い、日の当たる面は白く、かげの面は青く。林は低い所とかげの側に濃く、高い所は白い（どこも同じ灰色のまだらで、尾根と谷が読めなかった） */
          if ( rSn > 0.5 && vRh.y > 1.0 ) { float hd = vRh.y + 2.3, wl = smoothstep( 11.0, 14.0, vRh.y ), cn = rL.x > 0.9 ? 0.32 : 0.26; float re = ( mix( texture2D( map, vMapUv * 2.0 + vec2( rL.y * 0.29, 0.0 ) ).r, texture2D( map, vMapUv * rL.z, -0.5 ).r, wl ) / 0.7 - 1.0 ) / cn, li = smoothstep( -0.95, 0.70, re ), ky = smoothstep( 1.0, 4.0, vRh.y ) * mix( 1.0, 0.75, smoothstep( 15.0, 26.0, vRh.y ) );
            float hi = clamp( ( vRh.x * hd - 2.3 ) / 11.0, 0.0, 1.0 ); vec2 p9 = vec2( vMapUv.x, vMapUv.y * 0.5 ) * 90.0; float n9 = rN( p9 * vec2( 0.8, 1.1 ) + 50.0 ) * 0.6 + rN( p9 * vec2( 2.7, 3.6 ) + 70.0 ) * 0.4, f9 = 1.0 - smoothstep( 0.25, 0.8, length( fwidth( p9 ) ) * 8.0 ), tr = mix( 0.5, rN( p9 * vec2( 10.0, 8.0 ) ) * 0.55 + rN( p9 * vec2( 19.0, 15.0 ) + 33.0 ) * 0.45, f9 ), de = 0.16 + 0.46 * ( 1.0 - hi ) * ( 1.0 - 0.5 * hi ) - 0.40 * ( li - 0.5 ) + 0.34 * ( n9 - 0.5 ), wd = clamp( de * 0.62 + smoothstep( 0.62, 0.30, tr ) * clamp( de * 1.5, 0.0, 0.8 ) - 0.06, 0.0, 1.0 ) * smoothstep( 0.0, 0.10, de ); /* 葉の落ちた林の細かい粒。低い所とかげの側ほど濃い */
            vec3 s9 = rFd * mix( vec3( 0.56, 0.68, 0.90 ), vec3( 1.52, 1.43, 1.32 ), mix( li, 0.55, 0.62 * rSf ) ) * ( 1.0 - 0.34 * rNk ); s9 = mix( s9, vec3( dot( s9, vec3( 0.3, 0.59, 0.11 ) ) ) * vec3( 0.98, 1.0, 1.03 ), 0.7 * rSf ); s9 = mix( s9, rHz, ( 1.0 - rL.x ) * 0.45 );
            rSc = mix( rSc, s9, ky ); rSa = mix( rSa, 0.97 - wd * 0.80, ky ); rMix *= 1.0 - 0.45 * ky; }
          /* v15.78f265 山のすそ：平らな田から山が壁のように立っていたので、線路と平行な2枚の面（1300m先の低い丘と、430m先の屋敷林・集落）を見通して描く。w＝線路ぞいの場所なので、走ると正しい速さで流れる */
          /* v15.78f311 山のない向きも、同じ見通しの平野（田の区切り・集落・木立）に。vRd：0＝海、0.003＝海のそば（木と家なし） */ if ( rL.x > 0.9 && ( vRh.y > 3.0 || vRd > 0.0002 ) ) { vec3 V = vRw - cameraPosition; float rr = length( V.xz ), sz = abs( V.z ) / rr, eh = cameraPosition.y + 1.07, up = V.y / rr, sd = V.z > 0.0 ? 0.0 : 517.0, lnd = max( smoothstep( 0.0035, 0.0045, vRd ), smoothstep( 3.0, 8.0, vRh.y ) ), fg = max( smoothstep( 3.0, 8.0, vRh.y ), smoothstep( 0.0002, 0.0028, vRd ) ), fz = smoothstep( 0.06, 0.2, sz ) * fg, mt = ( vRh.y + 2.3 ) / rr; if ( fg > 0.0 ) { /* v15.78f299 地面は線路の先の向きでもとぎれさせない（fg）。丘は fz でうすく消す：前は fz が0になる所で、丘の色が縦にまっすぐ切れた */
            float kV = rVk, kT = ( 1.0 - smoothstep( 0.55, 0.95, rVk ) ) * lnd * smoothstep( 0.26, 0.5, vRc ); /* v15.78f287 山あいの谷では、奥に平野を描かず、山のすそが目の高さより下まで続く（まっ平らな緑の板と、四角い切れ目が見えた） */ float d2 = 1300.0 / max( sz, 0.05 ), h2 = up * d2 + eh, w2 = cameraPosition.x + 1300.0 * V.x / max( abs( V.z ), 1.0 ), n2 = rN( vec2( w2 / 520.0 + 40.0, sd + 3.0 ) ), t2 = ( 5.0 + 150.0 * n2 * n2 + 34.0 * rN( vec2( w2 / 150.0, sd + 9.0 ) ) + 9.0 * rN( vec2( w2 / 48.0, sd + 13.0 ) ) + 3.4 * rN( vec2( w2 / 9.0, sd ) ) ) * fz; if ( rSn < 0.5 ) t2 += fz * ( 34.0 * ( 1.0 - abs( 2.0 * rN( vec2( w2 / 330.0, sd + 73.0 ) ) - 1.0 ) ) + 7.0 * rC( w2 / 9.0, sd + 75.0 ).x ); t2 = min( t2 * ( 1.0 + 0.5 * kV ) + kV * fz * 90.0 * rN( vec2( w2 / 210.0, sd + 57.0 ) ), mt * d2 * ( mix( 0.26 + 0.24 * rN( vec2( w2 / 190.0, sd + 65.0 ) ) + 0.18 * rN( vec2( w2 / 70.0, sd + 67.0 ) ), 0.62, smoothstep( 0.2, 0.8, kV ) ) /* v15.78f300 低い丘の上が平らな板に見えた */ - 0.22 * kV + 0.4 * kV * rN( vec2( w2 / 330.0, sd + 63.0 ) ) + ( 1.0 + 0.5 * kV ) * ( 0.42 * ( 1.0 - abs( 2.0 * rN( vec2( w2 / 420.0, sd + 77.0 ) ) - 1.0 ) ) - 0.20 ) ) + ( 1.0 - 0.4 * rSn ) * fz * 6.0 * rC( w2 / 8.0, sd + 75.0 ).x ); /* v15.78f383 */
            float a2 = fwidth( h2 ) + 0.4, m2 = ( 1.0 - smoothstep( -a2, a2, h2 - t2 ) ) * mix( smoothstep( 0.0, 0.5, fz ), fz, kV ), g2 = rN( vec2( w2 / 34.0, h2 / 15.0 ) + sd ), c2 = 0.66 + 0.26 * g2 + 0.10 * ( rN( vec2( w2 / 8.0, h2 / 6.0 ) ) - 0.5 ) + 0.10 * smoothstep( 0.0, 1.0, h2 / max( t2, 1.0 ) ); { float sp = abs( 2.0 * rN( vec2( w2 / 150.0 + h2 / 210.0, h2 / 260.0 + sd ) ) - 1.0 ), s3 = abs( 2.0 * rN( vec2( w2 / 62.0 - h2 / 120.0, h2 / 110.0 + sd + 71.0 ) ) - 1.0 ); c2 *= 1.0 + kV * ( 1.0 - smoothstep( 5.0, 18.0, fwidth( w2 ) ) ) * ( 0.30 * ( smoothstep( 0.0, 0.55, sp ) - 0.75 ) + 0.16 * ( smoothstep( 0.0, 0.6, s3 ) - 0.6 ) ); } /* v15.78f287 沢すじ */
            float rH9 = rSn > 0.5 ? ( texture2D( map, vec2( w2 / 1100.0, h2 / 420.0 + 0.1 ) ).r / 0.7 - 1.0 ) * 3.4 : 0.0; c2 *= 1.0 + 0.10 * clamp( rH9, -1.0, 1.0 ); float sH = rSn * clamp( 0.44 + mix( 0.17, 0.36, kV ) * clamp( rH9, -1.0, 1.0 ) + 0.20 * smoothstep( 0.25, 0.75, g2 * 0.6 + 0.4 * rN( vec2( w2 / 9.0, h2 / 7.0 ) + sd ) ) + 0.62 * ( rN( vec2( w2 / 4.8, h2 / 4.2 ) + sd ) - 0.5 ) * ( 1.0 - smoothstep( 2.0, 7.0, fwidth( w2 ) ) ), 0.0, 1.0 ); /* v15.78f379 大きなまだらが迷彩に見えたので、木の粒を細かく */ /* v15.78f294 すその低い丘も雪と林のまだらに */ vec3 bs = diffuse; float lm = dot( diffuse, vec3( 0.3, 0.5, 0.2 ) ); vec3 hz = mix( rHz, vec3( 1.02, 1.0, 0.98 ) * dot( rHz, vec3( 0.4, 0.45, 0.15 ) ) * 0.92, rSn );
            vec3 lH = vec3( 1.0 ); if ( rSn < 0.5 ) { /* v15.78f383 山すその低い丘：水平な上のふちの、青緑の平らな帯に見えた→日の当たる面とかげの面、木のこんもり */ float rh = ( texture2D( map, vec2( w2 / 1500.0, h2 / 420.0 + 0.1 ) ).r / 0.7 - 1.0 ) / 0.40 * ( 1.0 + 1.2 * kV ), tq = 1.0 - smoothstep( 2.0, 7.0, fwidth( w2 ) ), tc = ( rN( vec2( w2 / 7.0, h2 / 5.0 ) + sd ) - rN( vec2( w2 / 7.0, h2 / 5.0 - 0.45 ) + sd ) ) * tq; lH = mix( vec3( 0.60, 0.69, 0.74 ), vec3( 1.36, 1.32, 1.02 ), smoothstep( -0.95, 0.75, rh ) ) * ( 1.0 + 0.75 * tc + 0.30 * ( rN( vec2( w2 / 19.0, h2 / 12.0 ) + sd + 5.0 ) - 0.5 ) ); lH = mix( lH, vec3( 0.95 ), 0.6 * rSf * rSf ) * ( 1.0 - 0.20 * kV ); }
            rOv( rBc, rBm, mix( hz, mix( bs * mix( vec3( 0.86, 1.10, 0.66 ), vec3( 1.0 ), rSn ), bs * ( rWn > 0.0 ? vec3( 1.30, 1.06, 0.88 ) : vec3( 1.5, 1.0, 0.62 ) ), rA * smoothstep( 0.45, 0.6, g2 ) * 1.6 ) * c2 * lH * mix( 1.0, 1.0 + 0.55 * g2, rSn ), mix( 0.93 - 0.49 * rSf * rSf * rSf, 0.52, rSn ) ) * ( 1.0 - sH ) + rFd * ( 0.70 + 0.34 * c2 ) * ( 1.0 - 0.34 * rNk ) * sH, m2 ); vec3 sB9 = mix( vec3( 1.0 ), vec3( 1.50, 1.38, 1.26 ) * ( 1.0 - 0.08 * rSf ) * ( 1.0 + 2.2 * rNk * ( 1.0 - rNk ) ), rSn ); /* v15.78f373 雪国の遠い平野を、手前の雪原と同じ明るさに（青灰色で、湖か海のように見えた） */ vec3 fd = rFd * sB9 * ( 0.86 + 0.2 * rN( vec2( w2 / 60.0, h2 * 2.0 ) ) ); rPl = ( 1.0 - smoothstep( -a2, 0.0, h2 ) ) * fg * ( 1.0 - kV ); rOv( rBc, rBm, fd, rPl );
            /* v15.78f300 平野の奥の木立（800m先）：平野と山のさかいが、定規で引いた水平線に見えた。とぎれとぎれの低い林で、さかいをかくす */
            { float dK = mix( 1180.0, 1700.0, rSn ), d5 = dK / max( sz, 0.05 ), h5 = up * d5 + eh, w5 = cameraPosition.x + dK * V.x / max( abs( V.z ), 1.0 ) + sd * 7.0, a5 = fwidth( h5 ) * 0.8 + 0.12, c5 = rN( vec2( w5 / 260.0, sd + 93.0 ) ) * 0.6 + rN( vec2( w5 / 70.0, sd + 95.0 ) ) * 0.4, k5 = smoothstep( 0.34, 0.56, c5 ) * kT, t5 = ( 1.5 + 13.0 * rC( w5 / 11.0, sd + 97.0 ).x * ( 0.5 + 0.7 * c5 ) ) * k5 * fz; /* v15.78f311 いちばん奥の木立（1700m先）。かすんで低い */
            rOv( rBc, rBm, mix( rHz, bs * mix( vec3( 0.80, 0.96, 0.66 ), vec3( 1.0 ), rSn ) * ( 0.62 + 0.20 * rN( vec2( w5 / 9.0, h5 / 5.0 ) + sd ) ), mix( 0.92, 0.66, rSn ) - 0.40 * rSf * rSf * rSf ), smoothstep( -2.0 * a5 - 0.5, 0.0, h5 ) * ( 1.0 - smoothstep( -a5, a5, h5 - t5 ) ) * smoothstep( 0.05, 0.3, k5 ) * smoothstep( 0.0, 0.3, fz ) ); }
            { float d3 = 800.0 / max( sz, 0.05 ), h3 = up * d3 + eh, w3 = cameraPosition.x + 800.0 * V.x / max( abs( V.z ), 1.0 ) + sd * 5.0, a3 = fwidth( h3 ) * 0.8 + 0.12, c3 = rN( vec2( w3 / 120.0, sd + 81.0 ) ) * 0.65 + rN( vec2( w3 / 37.0, sd + 83.0 ) ) * 0.35, k3 = smoothstep( 0.22, 0.46, c3 ) * kT, t3; vec2 tC = rC( w3 / 8.0, sd + 85.0 ); t3 = ( 1.4 + 12.0 * tC.x * ( 0.6 + 0.6 * rN( vec2( w3 / 50.0, sd + 87.0 ) ) ) ) * k3 * fz; float l3 = rN( vec2( w3 / 3.4, h3 / 3.0 ) + sd ), g3 = smoothstep( -2.0 * a3 - 0.5, 0.0, h3 ), c4 = tC.y;
            vec3 q3 = bs * mix( mix( vec3( 0.72, 0.92, 0.52 ), vec3( 1.0 ), rSn ), rWn > 0.0 ? vec3( 1.34, 1.10, 0.92 ) : vec3( 1.75, 1.02, 0.58 ), rA * step( 0.62, c4 ) * 1.4 ) * ( 0.52 + 0.24 * l3 + 0.02 * max( h3, 0.0 ) ); if ( rSn > 0.5 ) q3 = mix( rFd * mix( vec3( 0.42, 0.36, 0.32 ), vec3( 0.13, 0.19, 0.17 ), step( 0.70, c4 ) ) * ( 0.70 + 0.45 * l3 ), rFd * 1.3, 0.04 + 0.12 * smoothstep( 0.4, 0.8, l3 ) + 0.12 * rSf );
            if ( rSn < 0.5 ) q3 *= 0.78 + 0.62 * clamp( h3 / max( t3, 1.0 ), 0.0, 1.0 ) * ( 0.55 + 0.9 * l3 );
            rOv( rBc, rBm, mix( hz, q3, mix( 0.94, 0.80, rSn ) - 0.32 * rSf * rSf * rSf ), g3 * ( 1.0 - smoothstep( -a3, a3, h3 - t3 ) ) * smoothstep( 0.1, 0.35, k3 ) * smoothstep( 0.0, 0.3, fz ) );
            }
            float d1 = 430.0 / max( sz, 0.05 ), h1 = up * d1 + eh, w1 = cameraPosition.x + 430.0 * V.x / max( abs( V.z ), 1.0 ) + sd * 3.0, cl = rN( vec2( w1 / 95.0, sd + 21.0 ) ) * 0.7 + rN( vec2( w1 / 31.0, sd + 27.0 ) ) * 0.3, k1 = smoothstep( 0.44, 0.60, cl ) * kT, tr; vec2 tA = rC( w1 / 6.5, sd + 31.0 ), tB = rC( w1 / 9.0 + 0.4, sd + 35.0 ); tr = ( 1.6 + max( tA.x * 11.0, tB.x * ( 6.0 + 12.0 * rN( vec2( w1 / 45.0, sd ) ) ) ) + 1.1 * ( rN( vec2( w1 / 1.1, sd + 37.0 ) ) - 0.5 ) ) * k1 * fz;
            float a1 = fwidth( h1 ) * 0.8 + 0.12, gU = smoothstep( -2.0 * a1 - 0.5, 0.0, h1 ) /* v15.78f278 木立・家・生け垣は地面より上だけ（下まで塗ると色が負になり、川の先に黒い縦じまが出た：新庄） */, m1 = gU * ( 1.0 - smoothstep( -a1, a1, h1 - tr ) ) * smoothstep( 0.15, 0.4, k1 ) * smoothstep( 0.0, 0.2, fz ), lf = rN( vec2( w1 / 1.8, h1 / 1.5 ) ), cp = tA.x * 11.0 > tB.x * ( rSn > 0.5 ? 12.0 : 6.0 + 12.0 * rN( vec2( w1 / 45.0, sd ) ) ) ? tA.y : fract( tB.y * 7.3 ), sW = rSn * clamp( 0.40 + 0.34 * smoothstep( 0.35, 1.0, h1 / max( tr, 1.0 ) ) + 0.22 * ( lf - 0.5 ) * ( 1.0 - smoothstep( 0.8, 3.0, fwidth( w1 ) ) ) + 0.16 * fract( cp * 5.7 ) - 0.16 * step( 0.70, cp ), 0.0, 0.9 ) /* v15.78f312 雪は木の上の方に多く、細かいむらは弱く（灰色の四角い粒に見えた） */; /* v15.78f294 遠い木立にも雪 */
            /* v15.78f380 雪国の冬の遠い林：灰色のもやの四角いかたまりに見えた→葉の落ちた木は灰茶、杉は濃い緑で、上に雪。下のふちは雪の起伏で不ぞろいに */ float cW = tA.x * 11.0 > tB.x * 12.0 ? step( 0.70, tA.y ) : step( 0.70, tB.y ) /* とがった形の木だけを杉に */, hT = clamp( h1 / max( tr, 1.0 ), 0.0, 1.0 ); vec3 tW = rFd * mix( vec3( 0.40, 0.335, 0.29 ), vec3( 0.10, 0.155, 0.13 ), cW ) * ( 0.62 + 0.5 * lf + 0.22 * hT + 0.3 * ( fract( cp * 9.1 ) - 0.5 ) ); float sX = clamp( ( cW > 0.5 ? 0.05 + 0.26 * smoothstep( 0.35, 0.9, rN( vec2( w1 / 1.6, h1 / 0.9 ) ) ) * ( 1.0 - smoothstep( 1.0, 3.0, fwidth( w1 ) ) ) : 0.03 + 0.08 * hT ) + 0.12 * rSf, 0.0, 0.8 );
            if ( rSn > 0.5 ) { float bA = 4.2 * rN( vec2( w1 / 17.0, sd + 45.0 ) ) + 1.4 * rN( vec2( w1 / 3.4, sd + 47.0 ) ) - 1.6; m1 *= smoothstep( -a1, a1, h1 - bA ) * ( 1.0 - 0.40 * ( 1.0 - cW ) * smoothstep( 0.5, 1.0, hT ) * ( 1.0 - 0.6 * lf ) ); } vec3 gT = rSn > 0.5 ? mix( mix( tW, rFd * 1.34, sX ), rHz, 0.14 + 0.30 * rSf + 0.10 * cW ) : bs * mix( vec3( 0.68, 0.88, 0.46 ), rWn > 0.0 ? vec3( 1.40, 1.14, 0.96 ) : vec3( 1.9, 1.02, 0.55 ), rA * step( 0.6, cp ) * ( 0.5 + 1.7 * smoothstep( 0.35, 0.75, rN( vec2( w1 / 3.1, h1 / 2.4 ) + sd + 9.0 ) ) ) ) * ( 0.50 + 0.30 * lf + 0.022 * max( h1, 0.0 ) ) * ( 0.52 + 0.62 * smoothstep( 0.30, 0.75, 0.55 * hT + 0.60 * ( rN( vec2( w1 / 2.6, h1 / 2.0 ) + sd ) * 0.65 + lf * 0.35 ) ) ) /* v15.78f383 木のこんもりの、上の明るさと下のかげ */;
            rOv( rBc, rBm, gT, m1 );
            /* 集落の家：屋根と壁 */ float hc = floor( w1 / 17.0 ), hx = w1 - hc * 17.0 + 5.0 * ( rH( vec2( hc, 17.0 + sd ) ) - 0.5 ), q = rH( vec2( hc, 11.0 + sd ) ), q2 = rH( vec2( hc, 13.0 + sd ) ), hw = 4.0 + 2.6 * q2, dx = abs( hx - 8.5 ), aw = fwidth( w1 ) + 0.1, on = step( 0.62, q ) * smoothstep( 0.40, 0.52, cl ) * step( 0.5, fz ) * kT;
            float ro = on * ( 1.0 - smoothstep( -a1, a1, h1 - 6.3 ) ) * smoothstep( -a1, a1, h1 - 3.0 ) * ( 1.0 - smoothstep( -aw, aw, dx - hw + ( h1 - 3.0 ) * 0.75 ) ), wa = gU * on * ( 1.0 - smoothstep( -a1, a1, h1 - 3.0 ) ) * ( 1.0 - smoothstep( -aw, aw, dx - hw + 0.8 ) );
            vec3 rc = q2 < 0.55 ? vec3( 0.78, 0.82, 0.9 ) : q2 < 0.8 ? vec3( 1.7, 0.72, 0.55 ) : vec3( 0.72, 0.98, 1.2 ); rOv( rBc, rBm, lm * mix( rc * 1.15, vec3( 1.35, 1.4, 1.5 ), rSn ), ro ); rOv( rBc, rBm, mix( lm * vec3( 1.9, 1.8, 1.6 ) * ( 0.5 + 0.5 * q2 ) * mix( 1.0, 0.75, rSn ), rHz, rSn * ( 0.30 + 0.35 * rSf ) ), wa );
            float hg = ( 0.6 + 3.6 * rN( vec2( w1 / 4.0, sd + 41.0 ) ) ) * smoothstep( 0.3, 0.55, cl ); rOv( rBc, rBm, bs * mix( vec3( 0.84, 1.04, 0.52 ), vec3( 1.0 ), rSn ) * ( 0.52 + 0.25 * lf ) * ( 1.0 - sW ) + rFd * 0.92 * sW, gU * fz * kT * ( 1.0 - smoothstep( -a1, a1, h1 - hg ) ) * ( 1.0 - rSn ) ); /* 生け垣と庭木（雪国の冬は雪の下。茶色い板が並んで見えた） */
            /* v15.78f275 そこから手前の地面：1色の塗りが、川の先で黄色い壁に見えた→地面に見通して、田の区切りと、木立・やぶを描く（谷では木を多く） */
            { float dg = min( 2600.0 + 2400.0 * ( 1.0 - rSn ), mix( 22.0, 10.0, rSn ) / max( -up, 0.004 ) ); vec2 gp = vec2( cameraPosition.x, sd ) + V.xz / rr * dg; float ww = max( fwidth( gp.x ), fwidth( gp.y ) ), fa = 1.0 - smoothstep( 6.0, 26.0, ww ); vec2 cq = vec2( gp.x * 0.94 + gp.y * 0.34, gp.y * 0.94 - gp.x * 0.34 ) / vec2( 46.0, 19.0 ), cf = fract( cq ), ci = floor( cq ); float ca = rH( ci + 3.0 ), ln = min( min( cf.x, 1.0 - cf.x ) * 46.0, min( cf.y, 1.0 - cf.y ) * 19.0 );
              vec3 gc = rFd * ( 0.88 + 0.14 * rN( gp / 9.0 ) ) * mix( vec3( 1.0 ), mix( vec3( 1.07, 1.04, 0.96 ), vec3( 0.88, 0.94, 0.86 ), ca ), fa * ( 1.0 - rSn ) ); if ( rSn < 0.5 ) { /* v15.78f382 平野の奥の田（手本：1970年代の空中写真。六日町・穂高）：1枚ごとに色のちがう田、少し大きな区画、まっすぐな農道、点々とある木立。季節の色も手前の田に近づける（どの季節も無地の暗い緑の板だった） */
                vec2 cr = vec2( gp.x * 0.94 + gp.y * 0.34, gp.y * 0.94 - gp.x * 0.34 ), cb = cr / vec2( 184.0, 95.0 ), bi = floor( cb ), bf = fract( cb ); float wx = fwidth( cr.x ), wy = fwidth( cr.y ), f1 = 1.0 - smoothstep( 8.0, 30.0, wy ), f2 = 1.0 - smoothstep( 40.0, 170.0, wy ), c1 = rH( ci + 17.0 ), c2 = rH( bi + 29.0 ), va = 0.5 + ( c1 - 0.5 ) * f1, vb = 0.5 + ( c2 - 0.5 ) * f2, cv = smoothstep( 0.18, 0.82, mix( va, vb, 0.42 ) );
                vec3 kG = rSe > 2.5 ? mix( vec3( 1.10, 1.12, 0.95 ), vec3( 2.05, 1.62, 1.10 ), smoothstep( 0.25, 0.62, cv ) ) : rSe > 1.5 ? mix( vec3( 1.10, 1.25, 0.80 ), vec3( 2.10, 1.75, 0.80 ), cv ) : rSe > 0.5 ? mix( vec3( 1.15, 1.20, 0.85 ), vec3( 1.95, 1.60, 0.95 ), cv ) : mix( vec3( 0.88, 0.90, 0.88 ), vec3( 1.40, 1.30, 1.10 ), cv );
                gc = rFd * kG * ( 0.90 + 0.18 * rN( cr / vec2( 23.0, 9.0 ) ) );
                float az = rN( vec2( cr.x / 210.0 + 5.0 * floor( log( dg ) * 13.0 ), 3.0 ) ), al = abs( fract( log( dg ) * 13.0 + 0.35 * rN( vec2( cr.x / 160.0, 9.0 ) ) ) - 0.5 ) * 2.0, ar = ( 1.0 - smoothstep( 0.10, 0.26, al ) ) * smoothstep( 0.30, 0.5, az ) * ( 1.0 - f1 ); /* 遠くて1枚ずつ見えない田にも、あぜの緑の線をとぎれとぎれに */
                if ( rSe > 0.5 && rSe < 1.5 ) gc = mix( gc, mix( rHz, vec3( dot( rHz, vec3( 0.3, 0.55, 0.15 ) ) ), 0.55 ) * vec3( 0.66, 0.80, 0.70 ), ( 0.42 + 0.34 * step( 0.35, fract( az * 7.3 ) ) ) * ( 1.0 - 0.85 * ar ) * smoothstep( 0.36, 0.46, mix( 0.44, va * 0.7 + vb * 0.3, max( f1, f2 ) ) ) ); else gc *= 1.0 - 0.22 * ar;
                gc = mix( gc, rHz, 0.30 * rSf * rSf * rSf ); /* 水を張った田 */
                gc *= 1.0 - 0.30 * f1 * ( 1.0 - smoothstep( 0.5, 0.5 + max( 1.0, min( wx, wy ) ), ln ) );
                float rd = min( bf.y, 1.0 - bf.y ) * 95.0, re2 = min( bf.x, 1.0 - bf.x ) * 184.0; gc = mix( gc, dot( rFd, vec3( 0.3, 0.55, 0.15 ) ) * vec3( 2.5, 2.3, 1.95 ), 0.62 * max( ( 1.0 - smoothstep( 1.6, 1.6 + max( wy, 0.8 ), rd ) ) * min( 1.0, 3.2 / max( wy, 0.8 ) ), ( 1.0 - smoothstep( 1.4, 1.4 + max( wx, 0.8 ), re2 ) ) * min( 1.0, 2.8 / max( wx, 0.8 ) ) ) ); } if ( rSn > 0.5 ) { gc *= sB9 * ( 1.0 + 0.05 * fa * ( ca - 0.5 ) ) * mix( vec3( 1.0 ), vec3( 0.84, 0.89, 0.95 ), 0.8 * fa * ( 1.0 - smoothstep( 0.5, 0.5 + max( 1.4, ww ), ln ) ) * ( 1.0 - 0.6 * rSf ) ) * mix( vec3( 1.0 ), vec3( 0.93, 0.95, 0.98 ), smoothstep( 0.52, 0.8, rN( gp / vec2( 70.0, 23.0 ) + 9.0 ) ) * ( 1.0 - 0.5 * rSf ) ); } /* 雪の下のあぜと、ゆるいうねり */ gc = mix( gc, rHz, 0.20 * smoothstep( 300.0, 2400.0, dg ) );
              float wn = rN( gp / 62.0 + 5.0 ) * 0.62 + rN( gp / 19.0 + 11.0 ) * 0.38, wk = smoothstep( 0.0, 0.10, wn - mix( 0.66, 0.27, rVl ) ), lg = mix( 0.5, rN( gp / vec2( 5.0, 9.0 ) ) * 0.6 + rN( gp / 2.2 ) * 0.4, 1.0 - smoothstep( 1.5, 6.0, ww ) );
              vec3 tc = bs * mix( mix( vec3( 0.74, 0.92, 0.52 ), vec3( 1.0 ), rSn ), vec3( 1.7, 1.02, 0.58 ), rA * step( 0.62, rH( floor( gp / 11.0 ) ) ) * 1.3 ) * ( 0.56 + 0.42 * lg ) * mix( 1.0, 0.85 + 0.7 * lg, rSn );
              wk *= mix( 0.72 * ( 1.0 - 0.6 * smoothstep( 5.0, 22.0, ww ) ), 0.14, rSn ); rOv( rBc, rBm, mix( gc, tc, wk ), ( 1.0 - smoothstep( -a1, a1, h1 ) ) * fg * ( 1.0 - kV ) ); } } }
          /* v15.78f312 岬の先：陸の板が四角く切れていた→先へ行くほど水ぎわが水平線へ近づく海岸線に。vRc＝海までの向きの近さ（0＝海、2＝海なし） */
          if ( vRc < 1.0 || vRb > 0.001 ) { vec3 V = vRw - cameraPosition;
            /* v15.78f314 入り江の奥：手前が海（vRb）なのに、奥の陸が一色の板で、まっすぐ切れていた→線路と平行に約700m先の岸をおき、見通して描く。wb＝岸ぞいの場所 */
            float u9 = V.y / length( V.xz ), tb = abs( V.x ) / max( abs( V.z ), 1.0 ), sb = max( abs( V.z ) / length( V.xz ), 0.45 ), wb = cameraPosition.x + 700.0 * sign( V.x ) * ( tb < 1.0 ? tb : 1.0 + 2.0 * ( atan( tb ) - 0.7854 ) ) /* 線路の先の方では、岸を湾のように丸く */, eb = 0.0011 + 5.6 * sb / ( 700.0 * ( 0.52 + 0.95 * rN( vec2( wb / 330.0, 71.0 ) ) + 0.12 * rN( vec2( wb / 60.0, 73.0 ) ) ) ), bk = vRb * smoothstep( 0.30, 0.75, vRc ), bs9 = step( 0.66, vRc ) * step( 0.001, vRb ), gp9 = smoothstep( 0.0, 0.02, abs( vRc - 0.66 ) );
            float e9 = 0.0011 + 0.020 * smoothstep( 0.72, 1.0, vRc ) + 0.010 * vRc * vRc * ( 0.75 + 0.5 * rN( vec2( vMapUv.x * 60.0, 3.0 ) ) ) + 0.0012 * vRc * rN( vec2( vMapUv.x * 420.0, 9.0 ) ); e9 = mix( e9, eb, bk ); float a9 = fwidth( u9 ) * 0.8 + 0.0001, q9 = 0.48 * exp( min( 0.0, u9 ) / 0.021 ); /* v15.78f315 近い海の板・遠い海の輪と同じかすみの式で、そのまま水平線まで（奥の海が先に濃くなって、板のふちが明るい横線に見えた） */ /* 水平線のすぐ下が白っぽい帯に見えたので、うすく */
            /* v15.78f313 岬のふもと（手本：国土地理院の1974〜78年の空中写真、深浦・串本・江差）：波の白・磯か砂浜・田・道ぞいの家なみ・林。w8＝岸ぞいの長さ(m)、高さ10m＝角度 e9 */
            if ( rL.x > 0.9 && vRc > 0.02 ) { float w8 = mix( 700.0 * atan( 3.015 * vRc ) + 700.0 * floor( vMapUv.x * 4.0 ), wb, bs9 ), m9 = 5.6 / ( e9 + 0.0008 ), h8 = ( u9 + e9 ) * m9, p8 = fwidth( u9 ) * m9, x8 = fwidth( w8 ), hk = clamp( 0.46 - 0.55 * vRc, 0.12, 0.46 ), rk = smoothstep( 0.42, 0.58, rN( vec2( w8 / 130.0, 21.0 ) ) + 0.12 * smoothstep( 12.0, 30.0, vRh.y ) ), wd8 = max( 0.9 + 0.8 * rN( vec2( w8 / 40.0, 23.0 ) ), 1.8 * p8 ), ds = rN( vec2( w8 / 70.0, 25.0 ) ), nr = 1.0 - smoothstep( 5.0, 14.0, x8 );
              float lm8 = dot( diffuse, vec3( 0.3, 0.5, 0.2 ) );
              rOv( rBc, rBm, rFd * mix( vec3( 1.0 ), mix( vec3( 1.10, 1.05, 0.86 ), vec3( 0.80, 0.90, 0.74 ), step( 0.5, rN( vec2( floor( w8 / 34.0 ), floor( h8 / 0.7 ) + 31.0 ) ) ) ), nr * ( 1.0 - rSn ) ) * 0.98, 0.45 * smoothstep( -p8, p8, h8 ) * ( 1.0 - smoothstep( 3.0, 5.0, h8 ) ) * smoothstep( 0.02, 0.2, vRc ) * step( vRh.x, 1.0 ) * ( 1.0 - smoothstep( 0.5, 1.0, vRh.y > 0.0 ? h8 / 10.0 : 0.0 ) ) );
              vec2 t8 = rC( w8 / 8.0, 41.0 ); float f8 = smoothstep( 0.40, 0.52, rN( vec2( w8 / 60.0, 27.0 ) ) ) * ( 1.0 - smoothstep( 0.72, 0.84, vRc ) * ( 1.0 - bk ) ) * gp9, g8 = ( 1.2 + 9.5 * mix( t8.x, 0.5 + 0.3 * rN( vec2( w8 / 45.0, 29.0 ) ), smoothstep( 2.5, 7.0, x8 ) ) ) * f8, b8 = 2.6;
              rOv( rBc, rBm, mix( mix( diffuse * mix( vec3( 0.66, 0.86, 0.50 ), vec3( 1.55, 1.0, 0.60 ), min( 1.0, rA * 2.0 ) * step( 0.62, t8.y ) * ( 1.0 - rSn ) ) * ( 0.50 + 0.04 * h8 ), rFd * 0.9, rSn * 0.5 ), rHz, hk ), smoothstep( -p8, p8, h8 - b8 + 0.8 ) * ( 1.0 - smoothstep( -p8, p8, h8 - b8 - g8 ) ) * step( 0.05, f8 ) );
              float c8 = floor( w8 / 12.0 ), q8 = rH( vec2( c8, 43.0 ) ), r8 = rH( vec2( c8, 47.0 ) ), o8 = step( 0.25, q8 ) * smoothstep( 0.44, 0.50, ds ) * ( 1.0 - 0.7 * rk ) * nr * ( 1.0 - smoothstep( 0.72, 0.80, vRc ) * ( 1.0 - bk ) ) * gp9, d8 = abs( w8 - c8 * 12.0 - 6.0 - 2.0 * ( q8 - 0.6 ) ), v8 = 3.4 + 1.4 * r8, y8 = h8 - 1.9;
              vec3 rf = r8 < 0.55 ? vec3( 0.80, 0.84, 0.92 ) : r8 < 0.8 ? vec3( 1.7, 0.74, 0.56 ) : vec3( 0.74, 0.98, 1.2 );
              rOv( rBc, rBm, mix( lm8 * vec3( 1.9, 1.8, 1.6 ) * ( 0.55 + 0.45 * q8 ), rHz, hk ), o8 * smoothstep( -p8, p8, y8 ) * ( 1.0 - smoothstep( -p8, p8, y8 - 2.8 ) ) * ( 1.0 - smoothstep( -x8, x8, d8 - v8 + 0.6 ) ) );
              rOv( rBc, rBm, mix( lm8 * mix( rf * 1.1, vec3( 1.5, 1.55, 1.65 ), rSn ), rHz, hk ), o8 * smoothstep( -p8, p8, y8 - 2.8 ) * ( 1.0 - smoothstep( -p8, p8, y8 - 5.6 ) ) * ( 1.0 - smoothstep( -x8, x8, d8 - v8 + ( y8 - 2.8 ) * 0.7 ) ) );
              float j8 = rk * ( 0.4 + 1.9 * rN( vec2( w8 / 5.0, 51.0 ) ) * rN( vec2( w8 / 17.0, 53.0 ) ) ) * wd8, s8 = 1.0 - smoothstep( -p8, p8, h8 - mix( wd8, j8 + 0.5 * p8, rk ) );
              vec3 bc = mix( vec3( 0.86, 0.80, 0.66 ), vec3( 0.40, 0.37, 0.32 ) * ( 0.7 + 0.6 * rN( vec2( w8 / 3.0, h8 * 2.0 ) ) ), rk ) * dot( rHz, vec3( 0.34 ) ) * 1.02; rOv( rBc, rBm, mix( mix( bc, rFd * 0.96, rSn * mix( 0.75, 0.35, rk ) ), rHz, hk * 0.8 ), s8 * smoothstep( 0.03, 0.12, vRc ) ); }
            { float ws = 1.0 - smoothstep( -a9, a9, u9 + e9 ); if ( ws < 0.5 && vRw.y > vRs * rSy.y ) discard; rOv( rBc, rBm, rS0, ws ); rFw = ws * q9; rWs = ws; rU9 = u9; } /* かすみは、近い海の板と同じく最後にかける（fog_fragment の所） */ if ( rL.x > 0.9 && vRc > 0.03 ) { float w8 = mix( 700.0 * atan( 3.015 * vRc ), wb, bs9 ), z8 = u9 + e9, n8 = rN( vec2( w8 / 22.0, 61.0 ) ); rOv( rBc, rBm, vec3( 0.95, 0.98, 1.0 ) * dot( rHz, vec3( 0.34 ) ) * 1.12, 0.6 * smoothstep( 0.42, 0.66, n8 ) * smoothstep( 0.03, 0.12, vRc ) * ( 1.0 - smoothstep( 0.4, 1.3, abs( z8 / a9 + 0.6 ) * 0.6 ) ) * ( 1.0 - 0.5 * rNk ) );
              /* v15.78f314 磯：岸の少し手前の海に、黒っぽい岩がまばらに顔を出し、すそに白い波 */
              float m7 = 5.6 / ( e9 + 0.0008 ), h7 = ( u9 + e9 ) * m7, p7 = fwidth( u9 ) * m7, x7 = fwidth( w8 ), rk7 = smoothstep( 0.42, 0.56, rN( vec2( w8 / 130.0, 21.0 ) ) + 0.12 * smoothstep( 12.0, 30.0, vRh.y ) ) * ( 1.0 - smoothstep( 6.0, 16.0, x7 ) ), c7 = floor( w8 / 13.0 ), r7 = rH( vec2( c7, 81.0 ) ), y7 = h7 + 0.5 + 0.9 * rH( vec2( c7, 83.0 ) ), d7 = abs( w8 - c7 * 13.0 - 6.5 ) / ( 2.5 + 3.6 * r7 ), t7 = ( 0.9 + 2.3 * rH( vec2( c7, 85.0 ) ) ) * ( 1.0 - d7 * d7 ) * ( 0.72 + 0.5 * rN( vec2( w8 / 1.6, 87.0 ) ) ), o7 = step( 0.35, r7 ) * rk7 * smoothstep( 0.05, 0.15, vRc );
              rOv( rBc, rBm, mix( mix( vec3( 0.34, 0.32, 0.28 ) * ( 0.75 + 0.5 * rN( vec2( w8 / 1.8, h7 * 2.0 ) ) ), vec3( 0.9 ), 0.6 * rSn * smoothstep( 0.4, 1.0, y7 / max( t7, 0.3 ) ) ) * dot( rHz, vec3( 0.34 ) ), rHz, 0.14 ), o7 * smoothstep( -p7, p7, y7 ) * ( 1.0 - smoothstep( -p7, p7, y7 - t7 ) ) * step( d7, 1.0 ) );
              rOv( rBc, rBm, vec3( 0.95, 0.98, 1.0 ) * dot( rHz, vec3( 0.34 ) ) * 1.1, 0.55 * o7 * ( 1.0 - smoothstep( 0.8, 1.5, d7 ) ) * ( 1.0 - smoothstep( 0.0, 0.3 + p7, abs( y7 ) ) ) * ( 1.0 - 0.5 * rNk ) ); } /* 波打ちぎわの白 */ }
          if ( rCut && rBm < 0.5 ) discard;
          #endif`).replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_MAP\ndiffuseColor.rgb = mix( mix( mix( diffuseColor.rgb, rSc, rSa ), rHz, rMix ), rHz * vec3( 0.95, 0.985, 1.03 ), vRd * ( 1.0 - 0.45 * rNk ) );\ndiffuseColor.rgb = diffuseColor.rgb * ( 1.0 - rBm ) + rBc;\ndiffuseColor.rgb = mix( diffuseColor.rgb, dot( diffuseColor.rgb, vec3( 0.30, 0.59, 0.11 ) ) * vec3( 0.66, 1.0, 2.0 ), rSn * smoothstep( 0.45, 0.72, rNk ) ); /* v15.78f374 夜の雪の山が茶色だった */\n{ float eL = dot( diffuseColor.rgb, vec3( 0.30, 0.59, 0.11 ) ), eW = smoothstep( mix( 0.35, 0.75, rSn ), mix( 1.1, 2.1, rSn ), eL / max( 0.02, dot( rHz, vec3( 0.30, 0.59, 0.11 ) ) ) ) * mix( 1.0, 0.42 + 0.58 * smoothstep( 1.0, 14.0, ( vRw.y - cameraPosition.y ) * 180.0 / max( 1.0, length( vRw.xz - cameraPosition.xz ) ) ), rSn ); vec3 eT = mix( mix( mix( vec3( 0.74, 0.84, 1.02 ), vec3( 0.95, 0.92, 1.36 ), rSn ), mix( rEv, mix( vec3( 1.06, 0.98, 0.90 ), vec3( 1.32, 0.88, 0.94 ), rSn ), 0.45 ) * 1.10, eW ), mix( vec3( 0.80, 0.74, 0.80 ), mix( vec3( 1.10, 0.95, 1.04 ), vec3( 0.86, 0.99, 1.34 ), smoothstep( 0.4, 0.7, rNk ) ), rSn ), rPl ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( diffuseColor.rgb, vec3( eL ), mix( mix( 0.24, 0.6, rSn ), mix( 0.0, 0.9, rSn ), rPl ) ) * eT * mix( mix( 0.76, 1.0, rSn ), 1.0, rPl ), rEk * ( 1.0 - rWs ) ); } /* v15.78f391 雪のない山は、緑を残す（灰色の岩山に見えた） */ /* v15.78f376 夕方の山：明るい面は空のだいだいや桃色を、かげの面はうす紫を受ける（空だけ赤くて、山は灰緑のままだった） */\n#endif').replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix( gl_FragColor.rgb, rS2, rFw ); if ( yuK > 0.0 && rWs > 0.0 ) gl_FragColor.rgb = mix( gl_FragColor.rgb, yuuS( gl_FragColor.rgb, vec3( vRw.x - cameraPosition.x, length( vRw.xz - cameraPosition.xz ) * min( 0.0, rU9 ), vRw.z - cameraPosition.z ), 0.95 ), rWs );'); }; m.material.customProgramCacheKey = () => 'ridgeRk443'; // v15.78f133 低い山は谷の影を弱く（縦の黒いしみに見えた）
        m.userData.keep = true; m.renderOrder = -1; m.position.z = ctx.rgZ; m.scale.setScalar(ctx.rgS); scene.add(m); const e = { m, k, R, near, N, ROWS, seed, band }; if (!('snowSt' in ctx)) Object.defineProperty(ctx, 'snowSt', { get: () => rowS ? snowNow() : !!stSnow }); /* v15.78f121 雪国の冬の山は、木に雪がのって白っぽく */ ctx.ridges.push(e); const DS = demSkyStation(ctx.name, beta0, land0.urban); if (DS) FUJI.mask(DS, beta0, row0[1], row0[2]); if (DS && DS[band].d) e.dC = DS[band].d; setRidge(e, softH(DS ? DS[band] : band === 2 ? new Float32Array(N + 1).fill(-1.4) : skyline(row0[1], row0[2], beta0, land0.urban, near))); };
      { const fg = new T.BufferGeometry(), NR = 96, pp = [], ii = []; for (let i = 0; i <= NR; i++) { const a = i / NR * Math.PI * 2; for (const r of [40, 206]) pp.push(Math.cos(a) * r, -14, Math.sin(a) * r); } for (let i = 0; i < NR; i++) { const q = i * 2; ii.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } fg.setAttribute('position', new T.BufferAttribute(new Float32Array(pp), 3)); { const cl = new T.Color(stSnow ? '#cfd7e0' : '#2e4a30'), ca = []; for (let i = 0; i < pp.length / 3; i++) ca.push(cl.r, cl.g, cl.b); fg.setAttribute('color', new T.BufferAttribute(new Float32Array(ca), 3)); } fg.setIndex(ii); const fm = new T.Mesh(fg, landRing(new T.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, fog: true, toneMapped: false, side: T.DoubleSide }))); fm.userData.keep = true; fm.renderOrder = -2; scene.add(fm); ctx.floor = fm; } // v15.78f20 山なみの裾から手前の地面（ここがないと、地形の先と山のあいだに空の色が水色の帯になって見えていた）
      ridge(205, 7.7, 0.6, false, 2); // v15.74k7 山なみは3重：近い(0.4〜6km)・中(6〜18km)・遠い(18〜45km)。30m標高から前もって計算した見上げ角（jnr1981_dem）
      ridge(175, 1.3, 0.36, false, 1);
      ridge(150, 4.1, 0.16, true, 0); { const h0 = ctx.ridges[2].H0 = Float32Array.from(ctx.ridges[2].H0, (h) => h < 0 ? -20 : h); /* v15.78f317 駅でも、乗車中と同じく近い帯の海の列は出さない（沖に、色のちがう帯と縦じまの四角が見えた）。岬の海岸線も描かれる */ ctx.ridges.forEach((e) => { e.s0M = (i) => h0[i % 240] < 0 || h0[(i + 1) % 240] < 0 || h0[(i + 239) % 240] < 0; e.seaM = Array.from(e.H0, (h, i) => h0[i] < 0 && h > -10 && h <= 0.15); e.seaF = () => { return [seaTint({ region: regS }), scene.fog.color, -2]; }; }); } // v15.78f167 陸のない向きの水平線は海の色に（駅でも、海の上に暗い帯が見えた）
      // v15.78f82 近い山なみにも少し空気のかすみ（暗い緑の壁が窓いっぱいに立って見えた）
    } else {
      const hillM = mat('#4d6b4a');
      for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, r = 170 + (i % 3) * 15; const m = new T.Mesh(new T.CylinderGeometry(0, 20 + (i % 4) * 6, 16 + (i % 5) * 7, 6), hillM); m.position.set(Math.cos(a) * r, 5, Math.sin(a) * r); scene.add(m); }
    }
    if (Q()) { // v15.78f122 駅のまわりの家：窓も戸もない箱をやめ、車窓と同じ家・商店・団地・木を、道にそって並べる（駅ごとにいつも同じ並び）
      const hg = new T.Group(), M = rideMats(), pickQ = (a) => a[Math.floor(rnd() * a.length) % a.length], vbQ = (w, h, d, x, y, z, col) => { const m = box(hg, w, h, d, x, y, z, M.vc); m.userData.col = col; m.castShadow = m.receiveShadow = true; return m; };
      const urb = Math.max(type === 'large' ? 0.75 : type === 'small' ? 0 : 0.35, (ctx.land && ctx.land.urban) || 0), RQ = { region: regS, envAt: rowS ? [rowS[1], rowS[2]] : null, zc: 0, urban: urb, night: false, hilly: 0 };
      const KM = KMT && window.__SW_KAMOTSU({ T, mesher: PORT.mesher, G, M: Object.assign(Object.create(M), { vc2: matCache.kmRail || (matCache.kmRail = mat('#8a7565')) }), vb: vbQ, putRoof, host: hg, scene, RAIL, wagon: FRT.wagon, carQ: (x, z, rot, col, kd) => { const n0 = hg.children.length; carQ(hg, x, z, rot, col, kd); for (const o of hg.children.slice(n0)) o.position.y -= 1.0; } });
      srnd = hashName(`${name}|town`) % 2147483000 + 1;
      const yardTree = (x, z, kind) => { if (ARP && ARP.inLog(x, z, 3)) return; const n0 = hg.children.length; tree(hg, vbQ, x, z, RQ, pickQ, kind); for (const o of hg.children.slice(n0)) { if (o.scale.y > 5.6) o.scale.multiplyScalar(5.6 / o.scale.y); if (LF) o.position.y += LF.el(x, z); } }; // 庭の木は2階の屋根より低く
      const houseAt = []; const fill = urb > 0.6 ? 0.97 : urb > 0.3 ? 0.66 : 0.3, zN = ARP ? ARP.houseF : -44, zP = ARP ? ARP.houseB : L.zMax + 15, step = urb > 0.6 ? 11.5 : 14.5;
      // v15.78f181 空中写真（1974〜78年）で見た町の駅前：間口のせまい家が8〜10mごとにすき間なくならび、広場からまっすぐ町へ道がのびる
      let tnF = 0; const TOWN = (x, z) => { const c = LF ? LF.cls(x, z) : -1; return c === 7 ? 2 : c === 8 || c === 9 ? 1 : tnF >= 0.3 && z < 0 && z > zN - 46 && Math.abs(x) < 78 && c !== 15 && c !== 11 && c !== 14 && !(c === 5 && LF.el(x, z) > 2.5) ? 0.5 : 0; /* 町の駅の前は、100mごとの記録で田や空き地になっていても、家を続ける */ }, townOf = (z0, s) => { let n = 0; if (LF) for (const x of [-75, -45, -15, 15, 45, 75]) for (const d of [4, 22, 42]) n += TOWN(x, z0 + s * d) >= 1 ? 1 : 0; return n / 18; }, ST = !ARP ? null : LF ? ARD.street(LF, ARP, tnF = townOf(zN, -1)) : { x: (ARP.plaza.x0 + ARP.plaza.x1) / 2, z0: ARP.roadF - 3.5, z1: Math.max(-116, ARP.roadF - 104), w: 12, big: true, town: true }; if (ARP) ARP.st = ST;
      if (ST) for (let z = ST.z0; z > ST.z1; z -= 8) houseAt.push([ST.x, z]);
      const RC = [], hit = (x, z, a, b) => (ARP && ARP.inLog(x, z, 5)) /* v15.78f194 貯木場 */ || RC.some((q) => Math.abs(x - q[0]) < a + q[2] && Math.abs(z - q[1]) < b + q[3]); // 建てた家の四角（重ならないように）
      let nPad = 0; const pad = (x, z, w, d) => { if (!stSnow) vbQ(w, 0.3, d, x, -1.27 + (nPad++ % 9) * 0.002, z, ['#8f8c84', '#87847b', '#97938a'][nPad % 3]); }; // v15.78f182 ビルのまわりの舗装（裸の土の上に建って見えた）
      const put1 = (x, z, turn, shopP, dn, tall) => { { const a = tall ? 9 : 4, b = tall ? 6.5 : 4; if (hit(x, z, turn ? b : a, turn ? a : b)) return 0; } // 1軒おく。turn＝±1 なら、駅前からの道を向く
        const eH = LF && LF.hasH ? [[-6, -5], [6, -5], [6, 5], [-6, 5], [0, 0]].map((q) => LF.el(x + q[turn ? 1 : 0], z + q[turn ? 0 : 1])) : null, eHi = eH ? Math.max(...eH) : 0, eD = eH ? eHi - Math.min(...eH) : 0; if (eD >= 4) return 0;
        houseAt.push([x, z]); const nH = hg.children.length, w = house(hg, vbQ, x, z, RQ, pickQ, !!tall, dn || urb > 0.3, !tall && rnd() < shopP) || 0;
        if (turn) { const mr = new T.Matrix4().makeTranslation(x, 0, z).multiply(new T.Matrix4().makeRotationY(-turn * Math.PI / 2)).multiply(new T.Matrix4().makeTranslation(-x, 0, -z)); for (const o of hg.children.slice(nH)) { o.updateMatrix(); o.applyMatrix4(mr); if (o.userData.gab === 'x') o.userData.gab = 'z'; else if (o.userData.gab === 'z') o.userData.gab = 'x'; } }
        if (tall && w) pad(x, z, turn ? 20 : w + 4, turn ? w + 4 : 20); { const a = w / 2 + (tall ? 0.6 : 0.8), b = tall ? 6.8 : 4; RC.push([x, z, turn ? b : a, turn ? a : b]); } if (eHi || eD) { for (const o of hg.children.slice(nH)) o.position.y += eHi; if (eD > 0.25) { const hF = eD + 1.6, b0 = vbQ(turn ? 10.5 : w + (dn ? 0.7 : 6.5), hF, turn ? w + 0.7 : dn ? 10.5 : 13, x, -1 + eHi - hF - 0.02, z, ['#a9a294', '#98917f', '#b3ac9c'][houseAt.length % 3]); if (M.stone) b0.material = M.stone; } } /* v15.78f168 斜面の家は石垣の上に */
        return w; };
      const EKT = Q() && LF && ST && !ST.big && ARP && !ARP.small && tnF >= 0.5 ? { el: LF.el, end: {}, lim: tnF > 0.8 ? 66 : 46, town: (x, z) => TOWN(x, z) >= 0.5 && !(LF.any && LF.past(x, z) > -18) } : null, EKM = Q() && ARP && ST && (ST.big && !LF || EKT) && window.__SW_EKIMAE; // v15.78f190 大きな駅の駅前の町（すき間なくならぶ店とビル、歩道、駐車場）
      if (EKM) EKM({ T, cache: matCache, canvasTex, glass: glass('#475569'), vc: M.vc, wall: matCache.ekimaeWall || (matCache.ekimaeWall = (() => { const t = surfTex('stucco', '#f2f2f2').clone(); t.colorSpace = 'srgb-linear'; t.repeat.set(1, 1); t.needsUpdate = true; const m = new T.MeshStandardMaterial({ vertexColors: true, map: t, roughness: 0.92 }); m.color.setRGB(1.45, 1.45, 1.45); return m; })()), name, seed: hashName(name) >>> 7, urb, region: regS, snowy: stSnow }).build(ARP, ST, { RC, houseAt, yard: ARP.y[-1], hill: EKT, pools: ctx.pools, put: (g, m) => { const o = new T.Mesh(g, m); o.userData.keep = true; o.castShadow = o.receiveShadow = !m.isMeshBasicMaterial; scene.add(o); }, carQ: (x, z, dir, col) => { const n0 = scene.children.length; carQ(scene, x, z, dir * Math.PI / 2, col); for (const o of scene.children.slice(n0)) o.position.y -= 1.0; } });
      if (EKM && !EKT) { /* */ } else if (ST && ST.big) for (const e of [1, -1]) for (let z = Math.min(ST.z0 - 17, zN - 13) - rnd() * 3; z > ST.z1 + 8;) { const tall = rnd() < (urb > 0.85 ? 0.8 : 0.45), w = put1(ST.x + e * (ST.w / 2 + (tall ? 10.2 : 7.8)), z, e, 0.85, true, tall) || 9; z -= tall ? w / 2 + 9 : w / 2 + (rnd() < 0.5 ? 5.2 : 6); if (tall) z -= 3; } // 大きな駅の前の大通り
      else if (ST) for (const e of [1, -1]) for (let z = zN - 9.3 - rnd(); z > ST.z1 + 4;) { const x = ST.x + e * (ST.w / 2 + 6.4), t = TOWN(x, z); if (rnd() < (t === 2 ? 0.96 : t === 1 ? 0.85 : ST.town ? 0.6 : 0.4)) { const w = put1(x, z, e, t === 2 ? 0.55 : t ? 0.3 : 0.12, true); z -= Math.max(5, w / 2 + 4.1) + 1.5 + rnd() * (t === 2 ? 0.7 : 4); } else z -= 9; }
      if (ST) put1(ST.x + 1, ST.z1 - 7, 0, 0.5, true); // 道のつきあたりの家
      for (const [z0, s] of [[zN, -1], [zP, 1]]) { const tnS = townOf(z0, s), thick = tnS > 0.5; for (let row = 0; row < (thick ? 4 : 3); row++) { const zr = z0 + s * row * (thick ? 13 : 17);
        for (let x = -108 + rnd() * 6; x < 110; x += step + rnd() * 3) { if (EKM && s < 0 && !row) { if (!EKT) break; if (x > ST.x - (EKT.end[-1] || 0) - 5 && x < ST.x + (EKT.end[1] || 0) + 5) continue; } const tw0 = TOWN(x, zr), zh = zr + s * rnd() * (tw0 ? 1 : 3); if (type === 'small' && s > 0 && Math.abs(x) < 14) { rnd(); continue; }
          if (ST && s < 0 && Math.abs(x - ST.x) < ST.w / 2 + (row ? 15.5 : 5.2)) { if (tw0) x += 5.5 - step; continue; }
          if (tw0) { if (rnd() < (tw0 === 2 ? 0.95 : tw0 === 1 ? 0.84 : 0.6) && !(LF.any && LF.past(x, zh) > -20)) { const w = put1(x, zh, 0, s < 0 && row === 0 ? (tw0 >= 1 && ST && Math.abs(x - ST.x) < ST.w / 2 + 14 ? 0.9 : tw0 === 2 ? 0.5 : 0.25) : 0, true); if (rnd() < 0.2) yardTree(x + 2, zh + s * 6.2, rnd() < 0.6 ? 'bush' : undefined); x += Math.max(5, w / 2 + 4.1) + 1.4 + rnd() * (tw0 === 2 ? 0.8 : tw0 === 1 ? 4.5 : 8) - step; } else x += 9 - step; continue; }
          if (ST && ST.big && s < 0 && Math.abs(x - ST.x) < ST.w / 2 + (row ? 21 : 9)) continue; const f = LF ? ARD.dens(LF, x, zh, row) : fill * (Math.abs(x) < 60 ? 1 : 0.8) * (s > 0 && urb < 0.6 ? 0.7 : 1);
          const eH = LF && LF.hasH ? [[-6, -5], [6, -5], [6, 5], [-6, 5], [0, 0]].map((q) => LF.el(x + q[0], zh + q[1])) : null, eHi = eH ? Math.max(...eH) : 0, eD = eH ? eHi - Math.min(...eH) : 0;
          if (rnd() < f && eD < 4 && !hit(x, zh, 4, 4)) { houseAt.push([x, zh]); const nH = hg.children.length, tall = !hit(x, zh, 9.5, 6.5) && urb > 0.6 && row > 0 && rnd() < (urb > 0.85 ? 0.75 : 0.42) || !hit(x, zh, 9.5, 6.5) && (urb > 0.85 && row === 0 && hashName(`${name}${x | 0}`) % 10 < 4), w = house(hg, vbQ, x, zh, RQ, pickQ, tall, urb > 0.3, !tall && s < 0 && row === 0 && urb > 0.2 && rnd() < (ST && ST.big ? Math.abs(x - ST.x) < 24 ? 0.95 : 0.6 : 0.4)); RC.push([x, zh, (w || 8) / 2 + 0.5, tall ? 6.8 : 4]); if (tall && w && !eD) pad(x, zh, w + 3, 15); if (eHi || eD) { for (const o of hg.children.slice(nH)) o.position.y += eHi; if (eD > 0.25) { const hF = eD + 1.6, b0 = vbQ((w || 11) + 6.5, hF, 13, x, -1 + eHi - hF - 0.02, zh, ['#a9a294', '#98917f', '#b3ac9c'][houseAt.length % 3]); if (M.stone) b0.material = M.stone; } } /* v15.78f168 斜面の家は石垣の上に */ if (tall) x += Math.max(0, (w || 12) - step + 3); else if (urb > 0.6) x += Math.max(6, (w || 7) / 2 + 5.2) - step; if (tall) { /* */ } else if (rnd() < 0.5) yardTree(x + step * 0.5, zh + s * (3 + rnd() * 3), rnd() < 0.5 ? 'bush' : undefined); }
          else if (rnd() < 0.55 && !(LF && /^(1|2|11|14|15)$/.test(LF.cls(x, zh))) && !(LF && LF.any && LF.past(x, zh) > -26)) yardTree(x + rnd() * 5, zh + s * (3 + rnd() * 6), rnd() < 0.4 ? 'bush' : undefined); } } }
      if (ARP && Q() && SGO) { const q = SGO.place(ARP, L, name, hashName(name) % 9973), zq = q && q.z + (q.back ? -3 : 3); if (q && (q.isl || !(LF && LF.any && [-9, 0, 9].some((u) => LF.past(q.x + u, zq) > -8)) && !ARP.inLog(q.x, zq, 9))) { SGO.add({ ...q, scene, y: -1.0, snowy: !!stSnow }); scene.userData.shingo = [q.x, q.isl ? q.z + 2 : q.z]; if (q.back) ARP.sg = q; } } // v15.78f240 信号扱所
      if (ARP) ARD.build(scene, ARP, { L, region: regS, snowy: stSnow, urb, name, put: (g) => { const m = new T.Mesh(g, M.vc); m.userData.keep = true; m.castShadow = m.receiveShadow = true; scene.add(m); }, carQ: (x, z, col) => { const n0 = scene.children.length; carQ(scene, x, z, Math.PI / 2, col); for (const o of scene.children.slice(n0)) o.position.y -= 1.0; }, treeQ: (x, z) => { yardTree(x, z, undefined); }, sea: LF && LF.any ? (x, z) => LF.past(x, z) > -12 : null }); // v15.78f166
      if (LF) ARD.cover(scene, ARP, LF, { L, M, S: SEASON, snowy: stSnow, street: ST, houses: houseAt, hut: KOYA && ((x, z, kind, q, zs) => { const [kd, k0] = KOYA.pick(kind, regS, q), kv = (k0 + (LF.huts || []).length) % (kd === 'tin' || kd === 'ita' ? 4 : 3) /* となりと同じ形にしない */, m = new T.Mesh(stSnow ? KOYA.yuki(kd, kv) : KOYA.geo(kd, kv), M.vc); m.position.set(x, -1.0 + LF.el(x, z), z); m.rotation.y = (zs > 0 ? Math.PI : 0) + ((q * 57) % 1 - 0.5) * 0.5; m.castShadow = m.receiveShadow = true; scene.add(m); (LF.huts || (LF.huts = [])).push([x, m.position.y, z, kd]); }), ban: KBN && ((x, z, zs, id) => KBN.add({ g: scene, zc: 0, s: zs, x0: x - 25, L: 50, sOf: () => id * 50, GH: (u, v) => LF.el(u, v) + 0.05, cvU: (u, v) => [u, v], near: 0, snowy: !!stSnow, dens: 2, ok: () => true, seed: hashName(name) % 997, at: [x, zs * z], grass: SEASON === 'autumn' ? ['#8f8748', '#a39a58', '#6f7440'] : SEASON === 'winter' ? ['#8f8560', '#7d7450', '#a1966c'] : ['#5f7f3a', '#6f8f44', '#547235'] })), /* v15.78f208 */ code: hashName(name) % 97, pal: SEASON_LAND[SEASON], grass: new T.Color(SEASON === 'summer' ? '#5f8440' : SEASON === 'spring' ? '#78964a' : SEASON === 'winter' ? '#8c8660' : stAut ? '#9a9054' : '#7c8650').toArray(), fruit: regS === 'hokkaido' || regS === 'snow' ? 'apple' : regS === 'south' ? 'mikan' : 'fruit', hasa: (x, y, z, len, v, rot) => { (LF.hasa || (LF.hasa = [])).push([x, y, z, 'hasa']); hasaPut((o) => scene.add(o), x, y, z, len, v, rot); }, ine: () => (M.ineF && M.ineF.se === SEASON ? M.ineF.m : (M.ineF = { se: SEASON, m: ineMat() }).m), wet: () => M.paddyW || (M.paddyW = seedling(wetMat('#5c5a48', 0.14, 9, '0.50, 0.58, 0.62', '0.22, 0.33, 0.46'))), tree: (x, z, kd) => { const n0 = hg.children.length, e = LF.el(x, z); tree(hg, vbQ, x, z, RQ, pickQ, kd); if (e) for (const m of hg.children.slice(n0)) m.position.y += e; },
        put: (g) => { const m = new T.Mesh(g, M.vc); m.userData.keep = true; m.castShadow = m.receiveShadow = true; scene.add(m); }, putM: (t, mt) => { const g = new T.BufferGeometry(), n = t.P.length / 3, N = new Float32Array(n * 3); for (let i = 0; i < n; i++) N[i * 3 + 1] = 1; for (const [k, A, c] of [['position', t.P, 3], ['normal', N, 3], ['uv', t.U, 2], ['color', t.C, 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A), c)); const m = new T.Mesh(g, mt); m.userData.keep = true; m.receiveShadow = true; scene.add(m); },
        sea: (zs) => { const z0 = zs > 0 ? L.zMax + 12 : -12, g = new T.PlaneGeometry(480, 210); g.rotateX(-Math.PI / 2); g.translate(0, -2.3 - LF.hs0, z0 + zs * 105); { const U = g.attributes.uv, Pp = g.attributes.position; for (let i = 0; i < U.count; i++) U.setXY(i, Pp.getX(i) / 24, Pp.getZ(i) / 24); } const m = new T.Mesh(g, seaMat({ region: regS })); m.userData.keep = true; ctx.seaSt = { region: regS }; scene.add(m); } }); // v15.78f167
      ctx.ST = ST && ST.yAt ? ST : null; if (ctx.ST) { // v15.78f182 駅前からの道に止めた車（道の左がわに寄せる。坂の所には置かない）
        const h0 = hashName(`${name}|car`), n = ST.big ? 5 : ARP.small ? 1 : 3; for (let k = 0; k < n; k++) { const q = (h0 >>> (k * 5)) % 32 / 32, e = (h0 >>> (k + 3)) & 1 ? 1 : -1, z = ST.z0 - 14 - (ST.z0 - ST.z1 - 24) * (k + 0.25 + q * 0.5) / n; if (Math.abs(ST.yAt(z - 2) - ST.yAt(z + 2)) > 0.16) continue; const n0 = hg.children.length; carQ(hg, ST.x + e * (ST.w / 2 - (ARP.small ? 0.55 : 1.05)), z, e * Math.PI / 2, ['#e8e4da', '#7d8d99', '#c9c2ae', '#8a3b30', '#3f5a48', '#d9d6cc'][(h0 >>> (k * 3)) % 6], ST.big && k === 2 ? 'taxi' : 'car'); for (const o of hg.children.slice(n0)) o.position.y += ST.yAt(z); } }
      if (urb < 0.6 && !LF) for (let k = 0; k < 34; k++) { const s = rnd() < 0.5 ? -1 : 1; tree(hg, vbQ, -118 + rnd() * 236, (s < 0 ? zN : zP) + s * (50 + rnd() * 34), RQ, pickQ); } // 町のうしろの林
      if (KM && KMT.pd) KM.build(KMT.pd, { h: hK >>> 3, zMain: L.tracks[0].zc, snowy: !!stSnow, region: regS }); if (KM && !stSnow) { const n = 2 + hK % 5 + Math.round(tnF * 7); KM.bikes(hK, 1.5 + hK % 4, 18.6, -20.8, 0, n); }
      if (ctx.kmB && window.__SW_KAMOTSU && PORT) window.__SW_KAMOTSU({ T, mesher: PORT.mesher, G, M, vb: vbQ, putRoof, host: hg, scene, RAIL }).bikes(Math.abs(hashName(`${name}|bike`)), ctx.kmB[0], ctx.kmB[1], ctx.kmB[2], 0, ctx.kmB[3]); // v15.78f222 中くらいの駅の駅前の自転車
      SNOW_K = stSnow ? 0.85 : 0; staticMerge(hg); SNOW_K = 0;
      hg.children.slice().forEach((o) => { o.userData.keep = true; scene.add(o); });
    } else {
    const houseM = [mat('#9ca3af'), mat('#a16207'), mat('#e7e5e4'), mat('#78716c')], roofHM = stSnow ? [mat('#dce2e9'), mat('#d2dae2'), mat('#e2e7ee')] : [mat('#1f2937'), mat('#7f1d1d'), mat('#334155')];
    const hwinM = glass('#475569');
    for (let i = 0; i < (type === 'large' ? 40 : 18); i++) {
      const x = -110 + Math.random() * 220, zz = (Math.random() < 0.5 ? -42 - Math.random() * 40 : L.zMax + 12 + Math.random() * 40);
      if (type === 'small' && zz > 0 && Math.abs(x) < 12) continue;
      const hh = type === 'large' && Math.random() < 0.5 ? 8 + Math.random() * 20 : 3 + Math.random() * 3;
      const w = 6 + Math.random() * 6;
      box(scene, w, hh, 6 + Math.random() * 5, x, -1, zz, houseM[i % 4]);
      if (hh < 8) box(scene, 7, 0.6, 7, x, hh - 1, zz, roofHM[i % 3]);
      for (let yy = 0.6; yy < hh - 1.5; yy += 3) if (Math.random() < 0.6) box(scene, 1.2, 0.9, 0.05, x - w / 4, yy, zz + (zz < 0 ? 3.6 : -3.6), hwinM);
    }
    }
    if (Q()) {
      // 影：光で色が変わる物（Standard）は影を落とす。地面・床は影を受ける
      scene.traverse((o) => { if (!o.isMesh || o.userData.keep) return; const m = o.material; if (m && !Array.isArray(m) && m.isMeshStandardMaterial && !m.transparent) o.castShadow = true; o.receiveShadow = !o.userData.leaf; });
      scene.children.forEach((o) => { if (o.material === groundM || o.userData.gnd) o.castShadow = false; });
      { // v15.74s ホームの使いこみ：端ほどうす黒く、乗車口のあたりにガムのしみ、ところどころのよごれ（ホーム1本を1枚の絵でおおう）
        const qs = L.platforms.filter((p) => p.tracks.length && !p.concourse).map((p) => ({ x: 0, y: 0.004, z: (p.z0 + p.z1) / 2, w: p.len, d: p.z1 - p.z0 }));
        if (qs.length) { const c = cv(2048, 64), g = c.getContext('2d'); srnd = 777;
          const eg = g.createLinearGradient(0, 0, 0, 64); eg.addColorStop(0, 'rgba(25,20,15,.55)'); eg.addColorStop(0.12, 'rgba(25,20,15,.12)'); eg.addColorStop(0.35, 'rgba(0,0,0,0)'); eg.addColorStop(0.65, 'rgba(0,0,0,0)'); eg.addColorStop(0.88, 'rgba(25,20,15,.12)'); eg.addColorStop(1, 'rgba(25,20,15,.55)'); g.fillStyle = eg; g.fillRect(0, 0, 2048, 64);
          for (let i = 0; i < 160; i++) { g.globalAlpha = 0.05 + rnd() * 0.12; g.fillStyle = rnd() < 0.7 ? '#2a241c' : '#5a5040'; g.beginPath(); g.ellipse(rnd() * 2048, rnd() * 64, 8 + rnd() * 60, 2 + rnd() * 8, 0, 0, 7); g.fill(); }
          for (let i = 0; i < 900; i++) { const y = rnd() < 0.5 ? 6 + rnd() * 14 : 44 + rnd() * 14; g.globalAlpha = 0.25 + rnd() * 0.35; g.fillStyle = '#1e1a16'; g.fillRect(rnd() * 2048, y, 1.5, 1.2); } // ガムのしみ
          g.globalAlpha = 1; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
          const gm = new T.Mesh(quadsGeo(qs), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, opacity: 0.85 }));
          gm.userData.keep = true; gm.renderOrder = 0; scene.add(gm); }
      }
      { // v15.74s 接地の影（AO）：床に立つ物・壁の足元をうすく暗くして、物が浮いて見えないように。1つの形にまとめて1回で描く
        const floors = [0, DECK_H].concat(L.deckH ? [L.deckH] : []), qs = [];
        scene.updateMatrixWorld(true);
        scene.children.forEach((o) => { if (!o.isMesh || o.userData.keep || !o.geometry || !o.geometry.parameters) return; const m = o.material; if (!m || Array.isArray(m) || m.transparent || !m.isMeshStandardMaterial) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); const fy = floors.find((f) => Math.abs(bb.min.y - f) < 0.06); if (fy == null) return;
          const w = bb.max.x - bb.min.x, d = bb.max.z - bb.min.z, h = bb.max.y - bb.min.y; if (h < 0.25 || w * d > 40 || w < 0.04 || d < 0.04) return;
          const mg = Math.min(0.5, 0.18 + h * 0.08); qs.push({ x: (bb.min.x + bb.max.x) / 2, y: fy + 0.019, z: (bb.min.z + bb.max.z) / 2, w: w + mg * 2, d: d + mg * 2 }); });
        if (qs.length) { const aoM = new T.MeshBasicMaterial({ map: aoTex(), transparent: true, opacity: 0.5, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1 });
          const ao = new T.Mesh(quadsGeo(qs), aoM); ao.renderOrder = 0; ao.userData.keep = true; scene.add(ao); ctx.aoMat = aoM; }
      }
      if (ctx.pools.length) { const pm = new T.MeshBasicMaterial({ map: poolTex(), transparent: true, opacity: 0, depthWrite: false, blending: 2, fog: false, polygonOffset: true, polygonOffsetFactor: -2 }); const pool = new T.Mesh(quadsGeo(ctx.pools), pm); pool.renderOrder = 1; pool.userData.keep = true; scene.add(pool); ctx.poolMat = pm; }
      if (ctx.teriO && window.__SW_TERI) ctx.teri = (matCache.teriK || (matCache.teriK = window.__SW_TERI(T))).build(scene, ctx.teriO); // v15.78f263 大きな駅の広間の光
      if (window.__swAudit) { scene.updateMatrixWorld(true); ctx.auditBoxes = []; // 確かめ用：まとめる前の置いた物の箱（scripts/layout_audit.js）
        scene.children.forEach((o) => { if (!o.isMesh || !o.geometry) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
          const c = o.material && !Array.isArray(o.material) && o.material.color ? '#' + o.material.color.getHexString() : '?'; ctx.auditBoxes.push({ a: bb.min.toArray(), b: bb.max.toArray(), c, t: o.geometry.type, sign: !!(o.material && o.material.map) }); }); }
      ctx.merged = staticMerge(scene);
    }
    return scene;
  };

  const waitLabel = (w, clock) => {
    if (w < 1) return 'まもなく発車';
    if (w < 60) return `あと${Math.ceil(w)}分`;
    const h = Math.floor(w / 60), m = Math.ceil(w % 60);
    return `あと${h}時間${m ? `${m}分` : ''}`;
  };
  // ---------- 列車 ----------
  const SEASON_W = () => ({ autumn: '秋', winter: '冬', spring: '春', summer: '夏' }[SEASON] || '秋');
  let tubeShared = null; const ctxTube = () => tubeShared || (tubeShared = new T.MeshBasicMaterial({ color: '#fbfbf4' }));
  let TRAIN_AT = null; // f202 今いる駅の [緯度, 経度, 電化]。けん引する機関車を場所で決める
  // v15.78f242 列車に雪をつけるか：1＝今いる所が雪国、2＝雪国へ行き来する列車（うすく残る）、0＝なし
  const snowSt = new Map(), stSnow = (st) => { if (!snowSt.has(st)) { const n = String(stationLabel(st) || '').replace(/[（(].*/, ''), q = ((window.JNR_1981_ALL_STATIONS || {}).all || []).find((r) => r[0] === n); snowSt.set(st, !!q && snowyAt(q[1], q[2])); } return snowSt.get(st); };
  const trainSnow = (tr) => { if (SEASON !== 'winter') return 0; const R = walk && walk.cine && walk.cine.R, at = R ? [SNOW_LAT, SNOW_LON] : TRAIN_AT; if (!at) return 0; if (/hokkaido|snow/.test(regionOf(at[0], at[1]))) return 1; if (R) return 0;
    return (tr.stops || []).some((q) => stSnow(q.st)) ? 2 : 0; }; /* 終点で折り返す車両も、雪国から来た車両として扱う */
  const { doorsOf, nearDoor, lookFor, lamp, buildTrain, carsFor, seatStyle, carPlan, buildInterior, seatedPeople, standingPeople } = window.__SW_TRAIN({ T, light: LIGHT, CAR_LEN, shortName, FONT, canvasTex, Q, seed: (v) => { srnd = v; }, rnd: () => rnd(), matCache, mat, geoCache, boxGeo, meterUV, staticMerge, box, G, cyl, sph, hashName, person, sign, signTex, ctxTube, texCache, season: () => SEASON, where: () => TRAIN_AT, snowOn: (tr) => trainSnow(tr), tonneru: () => TONNERU }); // v15.78f94 車両・機関車・車内は station_walk3d_train.js へ分割

  // ---------- v15.74x 車窓の景色：線路にそって 50m ごとの区画を前に作り、後ろを捨てる（同じ番号は同じ景色） ----------
  const RIDE_CH = 50;
  const xDiscGeo = () => G('xDisc', () => { const c = new T.CylinderGeometry(0.2, 0.2, 0.05, 16); c.rotateX(Math.PI / 2); return c; });
  const stripeM = (h) => { const tx = canvasTex(h ? 256 : 16, h ? 16 : 256, (g, w, ht) => { const n = 2; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#1c1c1e' : '#eab90c'; h ? g.fillRect(i * w / n, 0, w / n + 1, ht) : g.fillRect(0, i * ht / n, w, ht / n + 1); } }); tx.wrapS = tx.wrapT = 1000; tx.repeat.set(2.2, 2.2); return new T.MeshStandardMaterial({ map: tx, roughness: 0.7 }); }; // v15.78f129 踏切の黄と黒のしま
  const steelGeo = (len, th) => G(`stl|${len.toFixed(2)}|${th}`, () => { const b = new T.BoxGeometry(len, th, th), uv = b.attributes.uv, n = Math.max(1, Math.round(len / th)); for (let k = 8; k < 24; k++) uv.setX(k, uv.getX(k) * n); return b; }); // 上下と前後の面は長さの向きにくり返す
  const FALL = () => wxNow((window.JNR_STATION_WALK || {}).clock || 600) >= 3; // v15.78f363 いま雪が降っている空か
  const rideMats = () => {
    if (matCache.rideVC) return matCache.rideVC;
    const vc = Q() ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }) : new T.MeshLambertMaterial({ vertexColors: true });
    const water = wetMat('#3a5450', 0.24, 17, '0.30, 0.41, 0.43', '0.14, 0.24, 0.31', true), pond = calm(wetMat('#3a5450', 0.24, 17, '0.30, 0.41, 0.43', '0.14, 0.24, 0.31'), 17); // v15.78f79 川の水を少し深い緑がかった色に（白っぽいシートに見えた）
    const lit = new T.MeshBasicMaterial({ color: '#ffd98a' });
    const red = new T.MeshBasicMaterial({ color: '#ff3b2f' });
    const cross = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.translate(w / 2, h / 2); for (const a of [0.78, -0.78]) { g.save(); g.rotate(a); for (let i = -5; i < 5; i++) { g.fillStyle = i % 2 ? '#111' : '#f5c400'; g.fillRect(i * 12, -9, 12, 18); } g.restore(); } });
    const crossM = new T.MeshBasicMaterial({ map: cross, transparent: true, alphaTest: 0.5, side: T.DoubleSide });
    // v15.74z13 地面・壁・瓦に細かい絵（灰色の絵×頂点の色）。絵：ふつう以上
    const detail = (kind, base, size, rough, noMac) => { if (!Q()) return vc; const t0 = surfTex(kind, base), t = t0.clone(), rp = t0.userData.photoM || size; t.colorSpace = 'srgb-linear'; t.repeat.set(1 / rp, 1 / rp); t.needsUpdate = true; const m = new T.MeshStandardMaterial({ vertexColors: true, map: t, roughness: rough });
      if (t0.userData.photoM && !noMac) { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\nvec4 sampledDiffuseColor = texture2D( map, vMapUv );\nvec3 mac = texture2D( map, vMapUv * 0.117 + 0.31 ).rgb;\nsampledDiffuseColor.rgb *= mix( vec3( 1.0 ), mac / 0.86, 0.75 );\ndiffuseColor *= sampledDiffuseColor;\n#endif'); }; m.customProgramCacheKey = () => 'photoMacro'; } // v15.74z16 遠くでも模様が消えないよう、同じ絵を約9倍の大きさでも重ねる
      else if (!noMac) { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\nvec4 sampledDiffuseColor = texture2D( map, vMapUv );\nvec3 mac = texture2D( map, vMapUv * 0.107 + 0.31 ).rgb;\nvec3 mac2 = texture2D( map, vMapUv * 0.037 + 0.17 ).rgb;\nsampledDiffuseColor.rgb *= clamp( 1.0 + ( mac - 0.56 ) * 1.45 + ( mac2 - 0.56 ) * 0.95, 0.68, 1.32 );\ndiffuseColor *= sampledDiffuseColor;\n#endif'); }; m.customProgramCacheKey = () => 'procMacro2'; } // v15.78f92 手描きの水田・刈り株の絵に約9倍と27倍の2段階の色むらを重ねる（遠くの水田の黄緑がベタ塗りに見えていた）
      return m; };
    // v15.78f150 建物の年季：壁は、軒下の雨だれ・すそのどろはね・色むら。板壁は日に焼けて灰色に、板ごとに色ちがい。瓦は1枚ごとの濃淡、トタンはさびと継ぎ目（どの家も新品の模型に見えた）
    // vWy＝(下からの高さ m, 全体の高さ m, 家ごとの番号)。staticMerge が入れる。まとめていない物は 0 で、色むらだけ
    const wear = (m, kd) => { if (!m.map) return m; const per = (1 / m.map.repeat.x).toFixed(3); m.userData.wear = true;
      m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wy;\nvarying vec3 vWy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWy = wy;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWy;
        float weH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
        float weN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( weH( i ), weH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( weH( i + vec2( 0.0, 1.0 ) ), weH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 q = vMapUv * ${per}; float id = vWy.z * 97.0, age = vWy.y > 0.0 ? 0.35 + 0.65 * weH( vec2( id, 3.0 ) ) : 0.3, fd = 1.0 - smoothstep( 0.12, 0.5, length( fwidth( q ) ) );
          vec3 c = diffuseColor.rgb; float lum = dot( c, vec3( 0.32, 0.58, 0.10 ) ), n1 = weN( q / 2.3 + id ), n2 = weN( q / 0.62 + id );
          ${kd === 'roofK' ? `
          vec2 t = floor( q / vec2( 0.1875 ) ); c *= 1.0 + fd * 0.34 * ( weH( t + id ) - 0.5 ) + 0.22 * ( n1 - 0.5 );
          c = mix( c, lum * vec3( 1.12, 1.10, 0.92 ) + 0.012, 0.35 * age * smoothstep( 0.45, 0.8, n1 * 0.6 + n2 * 0.4 ) );` : kd === 'roofC' ? `
          float ok = 1.0 - smoothstep( 0.55, 0.72, min( vColor.r, min( vColor.g, vColor.b ) ) );
          c = mix( c, vec3( lum ) * vec3( 1.10, 1.08, 1.05 ), 0.22 * age ); c *= 1.0 + 0.20 * ( n1 - 0.5 );
          float ru = smoothstep( 0.60, 0.80, weN( vec2( q.x / 0.17, q.y / 1.3 ) + id ) * 0.40 + n1 * 0.42 + n2 * 0.10 + age * 0.16 );
          c = mix( c, vec3( 0.130, 0.066, 0.038 ) * ( 0.75 + 0.6 * n2 ), 0.50 * ru * ok );
          float sm = abs( fract( q.y / 1.8 + id ) - 0.5 ) * 1.8; c *= 1.0 - 0.30 * fd * ( 1.0 - smoothstep( 0.01, 0.05, sm ) );` : `
          float hh = vWy.x, tp = vWy.y - vWy.x, x1 = weN( vec2( q.x / 0.21 + id, 1.0 ) ), x2 = weN( vec2( q.x / 0.85 + id, 5.0 ) );
          ${kd === 'wood' ? `vec2 b = vec2( floor( q.x / 1.82 + 0.37 * floor( q.y / 0.25 ) ), floor( q.y / 0.25 ) ); c *= 1.0 + fd * 0.30 * ( weH( b + id ) - 0.5 );
          c = mix( c, lum * vec3( 1.28, 1.20, 1.07 ), clamp( 0.22 + 0.5 * age * ( 0.5 + n1 ), 0.0, 0.8 ) );` : `c = mix( c, lum * vec3( 1.02, 1.0, 0.95 ), 0.25 * age );`}
          c *= 1.0 + 0.16 * ( n1 - 0.5 ) + 0.08 * ( n2 - 0.5 );
          if ( vWy.y > 0.9 ) { float st = smoothstep( 0.44, 0.80, x1 * 0.42 + x2 * 0.58 ) * smoothstep( 0.30, 0.62, weN( vec2( q.x / 2.6 + id, 9.0 ) ) ) * ( 1.0 - smoothstep( 0.1, 0.9 + 2.4 * x2, tp ) );
            c *= 1.0 - st * ( 0.08 + 0.20 * age ) * vec3( 0.92, 1.0, 1.08 );
            float mu = 1.0 - smoothstep( 0.05, 0.40 + 0.75 * x2, hh ); c = mix( c, c * vec3( 0.66, 0.60, 0.50 ), mu * ( 0.40 + 0.5 * age ) ); }`}
          diffuseColor.rgb = c; }`); }; m.customProgramCacheKey = () => 'wear3' + kd + per; return m; };
    const terr = detail('grass', '#e2e2e2', 6, 0.97), forest = detail('canopy', '#d6d6d6', 16, 0.98), soil = detail(window.JNR_TEX && window.JNR_TEX.soil ? 'soil' : 'grass', '#d8d8d8', 2.5, 0.97), wallS = wear(detail('siding', '#e8e8e8', 1.8, 0.88, true), 'wood'), wallP = wear(detail('stucco', '#f0f0f0', 3, 0.9, true), 'mortar'), roofK = wear(detail('kawara', '#d0d0d0', 2, 0.62, true), 'roofK'), roofC = wear(detail('corrugated', '#dadada', 2.5, 0.6, true), 'roofC'), snow = detail('stucco', '#f3f6fa', 8.5, 0.91);
    // v15.78f139 草地：草の株のでこぼこ（横からの光の陰）と、枯れた所・よく茂った所のまだら（引きのばした1枚の布のように見えていた）
    if (terr.map && terr.onBeforeCompile && terr.customProgramCacheKey) { const o0 = terr.onBeforeCompile, k0 = terr.customProgramCacheKey(), pr = (1 / terr.map.repeat.x).toFixed(3); terr.onBeforeCompile = (sh) => { o0(sh); sh.fragmentShader = sh.fragmentShader.replaceAll('vMapUv', 'gUvE'); /* v15.78f393 急な土手では、面にそった長さで草の絵を貼る（真上から貼っていて、斜面で縦にのびていた：新見） */ sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float gex; varying float vGex;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGex = gex;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        float glH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
        float glN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( glH( i ), glH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( glH( i + vec2( 0.0, 1.0 ) ), glH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`)
        .replace('#include <common>', `#include <common>\nvarying float vGex;\n#define gUvE ( vMapUv + vec2( 0.0, vGex / ${pr} ) )`).replace('diffuseColor *= sampledDiffuseColor;', `{ vec2 gq = gUvE * ${pr}; float gw = length( fwidth( gq ) ), g1 = 1.0 - smoothstep( 0.12, 0.55, gw ), g2 = 1.0 - smoothstep( 0.5, 2.4, gw ), g3 = 1.0 - smoothstep( 3.0, 9.0, gw ); vec3 gm = vec3( 1.0 );
          if ( g2 > 0.0 ) { vec2 w2 = gq + 0.8 * vec2( glN( gq / 2.3 ), glN( gq / 2.3 + 9.0 ) ); float a2 = glN( w2 / 1.5 ), b2 = glN( ( w2 - vec2( 0.38, 0.46 ) ) / 1.5 ); gm *= 1.0 + ( ( a2 - 0.5 ) * 0.07 + ( a2 - b2 ) * 0.13 ) * g2; }
          if ( g1 > 0.0 ) { vec2 w1 = gq + 0.3 * vec2( glN( gq / 0.8 ), glN( gq / 0.8 + 5.0 ) ); float a1 = glN( w1 / 0.36 ), b1 = glN( ( w1 - vec2( 0.09, 0.11 ) ) / 0.36 ); gm *= 1.0 + ( ( a1 - 0.5 ) * 0.16 + ( a1 - b1 ) * 0.34 ) * g1; }
          if ( g3 > 0.0 ) { float dr = smoothstep( 0.52, 0.72, glN( gq / 14.0 + 3.0 ) * 0.6 + glN( gq / 3.3 + 8.0 ) * 0.4 ), lu = smoothstep( 0.52, 0.70, glN( gq / 19.0 + 11.0 ) * 0.58 + glN( gq / 4.6 + 2.0 ) * 0.42 );
            gm *= mix( vec3( 1.0 ), vec3( 1.24, 1.08, 0.82 ), dr * 0.38 * g3 ) * mix( vec3( 1.0 ), vec3( 0.72, 0.86, 0.70 ), lu * 0.30 * g3 ); }
          sampledDiffuseColor.rgb *= gm; }
          diffuseColor *= sampledDiffuseColor;`).replace('#include <common>', '#include <common>\nuniform sampler2D ctyT; varying float vCty; varying float vFld; uniform float uAut; uniform float uSpr; uniform float uWin;').replace('#include <color_fragment>', `#include <color_fragment>
        /* v15.78f145 都会の空き地・線路の用地：土まじりの砂利の中に、草がまだらに残る（vCty＝都会の度合い） */
        if ( vCty > 0.01 ) { vec2 cq = vMapUv * ${pr}; float cw = glN( cq / 7.5 + 21.0 ) * 0.55 + glN( cq / 2.1 + 5.0 ) * 0.30 + glN( cq / 0.55 ) * 0.15, cg = smoothstep( 0.0, 0.10, cw - mix( 0.95, 0.35, vCty ) );
          vec3 cs = texture2D( ctyT, cq / 0.55 ).rgb * 0.6 + texture2D( ctyT, cq.yx / 1.45 + 0.3 ).rgb * 0.4; cs *= 0.78 + 0.44 * glN( cq / 0.24 );
          vec3 cc = mix( vec3( 0.350, 0.305, 0.225 ), vec3( 0.310, 0.292, 0.250 ), smoothstep( 0.35, 0.65, glN( cq / 11.0 + 40.0 ) ) ) * cs * ( 0.72 + 0.56 * glN( cq / 3.4 + 13.0 ) );
          diffuseColor.rgb = mix( mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.40, 0.50, 0.10 ) ) ) * vec3( 1.02, 0.98, 0.62 ), 0.45 * vCty ), cc, cg ); }
        /* v15.78f214 浜：vCty が負なら砂（-0.5＝かわいた砂、-1＝波にぬれる所）。草の絵の上に砂の色を掛けていて、浜が枯れ草の原に見えた */
        if ( vCty < -0.02 ) { vec2 cq = vMapUv * ${pr}; float sv = -vCty, cn = glN( cq / 9.0 + 71.0 ) * 0.5 + glN( cq / 2.4 + 15.0 ) * 0.32 + glN( cq / 0.7 + 3.0 ) * 0.18, gwS = length( fwidth( cq ) );
          float sa = smoothstep( 0.0, 0.05, sv - mix( 0.02, 0.50, cn ) ) * max( smoothstep( 0.66, 0.80, sv ) /* v15.78f414 水へ落ちる波打ちぎわは、急でもぬれた砂（浜のふちに枯れ草の帯が出ていた） */, smoothstep( 0.80, 0.90, ( vec4( normalize( vNormal ), 0.0 ) * viewMatrix ).y ) ) /* がけの面は砂にしない */, wetS = smoothstep( 0.80, 0.86, sv + ( cn - 0.5 ) * 0.10 );
          vec3 sc = vColor.rgb * ( 0.90 + 0.20 * glN( cq / 5.3 + 90.0 ) ) * ( 1.0 + 0.16 * ( glN( cq / 0.45 + 33.0 ) - 0.5 ) * ( 1.0 - smoothstep( 0.2, 0.9, gwS ) ) );
          float wr = 1.0 - smoothstep( 0.0, 0.016, abs( sv - 0.735 + ( cn - 0.5 ) * 0.09 ) ); sc *= 1.0 - 0.42 * wr * smoothstep( 0.42, 0.62, glN( cq / 1.6 + 7.0 ) ); /* 打ち上げられた海草や流木の筋 */
          sc = mix( sc, sc * vec3( 0.56, 0.58, 0.61 ), wetS ); diffuseColor.rgb = mix( diffuseColor.rgb, sc, sa ); diffuseColor.rgb *= mix( vec3( 0.60, 0.60, 0.52 ), vec3( 1.0 ), max( max( 1.0 - sv * 2.0, smoothstep( 0.66, 0.80, sv ) ), smoothstep( 0.60, 0.88, ( vec4( normalize( vNormal ), 0.0 ) * viewMatrix ).y ) ) ); }
          /* v15.78f357 遠い田畑：等高線にそって曲がる細長い田（手本：1970年代の空中写真。木曽福島・下伊那。幅10〜15m、長さ30〜50mほど）。あぜと、1枚ごとの色 */
          if ( abs( vFld ) > 0.02 ) { vec2 fq = vMapUv * FLDP; float pd = step( 0.0, vFld ); vec2 fr = fq; fr.y += ( glN( fq / 62.0 + 3.0 ) - 0.5 ) * 44.0 + ( glN( fq / 21.0 + 11.0 ) - 0.5 ) * 7.0; float rw = mix( 17.0, 12.5, pd ), ry = fr.y / rw, ri = floor( ry ), cl = 30.0 + 22.0 * glH( vec2( ri, 7.0 ) ), cx = ( fr.x + ( glN( fq / 15.0 + 5.0 ) - 0.5 ) * 5.0 ) / cl + glH( vec2( ri, 3.0 ) ) * 9.0, ci = floor( cx ), h1 = glH( vec2( ri * 1.7 + 0.3, ci + 5.0 ) ), h2 = glH( vec2( ci + 2.0, ri * 2.3 + 9.0 ) );
            float ey = min( fract( ry ), 1.0 - fract( ry ) ) * rw, ex = min( fract( cx ), 1.0 - fract( cx ) ) * cl;
            /* v15.78f429 ぼかす強さを、奥行きと横で別々に（横はまだ見分けられるのに、田の区切りがまるごと消えていた）。奥では3列ずつまとめた大きな区切りに */
            float gy = fwidth( fr.y ), gx = fwidth( fr.x ), aF = smoothstep( 0.3, 0.8, abs( vFld ) ), fF = 1.0 - smoothstep( 0.35, 1.0, max( gy / rw, gx / cl ) ), r2 = floor( ry / 3.0 ), c2 = floor( fr.x / 74.0 + glH( vec2( r2, 31.0 ) ) * 7.0 ), fC = 1.0 - smoothstep( 0.5, 1.6, max( gy / rw / 3.0, gx / 74.0 ) ), k1 = glH( vec2( r2 * 1.3 + 4.0, c2 + 15.0 ) ), k2 = glH( vec2( c2 + 6.0, r2 * 2.1 + 19.0 ) );
            float m1 = mix( mix( 0.5, k1, fC ), h1, fF ), m2 = mix( mix( 0.5, k2, fC ), h2, fF );
            vec3 tn = mix( vec3( 0.80, 0.92, 0.84 ), vec3( 1.20, 1.10, 1.02 ), m1 ) * mix( vec3( 1.0 ), vec3( 1.08, 0.98, 0.84 ), m2 ); diffuseColor.rgb *= mix( vec3( 1.0 ), mix( tn, tn * tn * vec3( 0.95, 1.0, 1.0 ), 1.0 - pd ), 0.85 * aF );
            if ( uSpr > 0.5 && pd > 0.5 ) { /* 田植えのころ：水を張った田と、まだの田 */ vec3 wa = mix( vec3( 0.27, 0.35, 0.33 ), vec3( 0.36, 0.43, 0.42 ), m2 ), gr = vec3( 0.13, 0.21, 0.06 ), av = mix( gr, wa, 0.82 ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( av, mix( mix( gr, wa, step( 0.16, k1 ) ), mix( gr, wa, step( 0.2, h1 ) ), fF ), max( fF, fC ) ) * mix( 0.95, 1.05, glN( fq / 19.0 + 23.0 ) ), 0.78 * aF ); }
            if ( uWin > 0.5 && pd > 0.5 ) { /* v15.78f443 冬の刈り田：さらされた切り株の灰色と、起こした土の田 */ vec3 ka = mix( vec3( 0.265, 0.215, 0.128 ), vec3( 0.315, 0.262, 0.162 ), m2 ), tu = vec3( 0.150, 0.112, 0.070 ), av = mix( ka, tu, 0.24 );
              vec3 pc = mix( av, mix( mix( ka, tu, step( 0.76, k1 ) ), mix( ka, tu, step( 0.76, h1 ) ), fF ), max( fF, fC ) ); diffuseColor.rgb = mix( diffuseColor.rgb, pc * ( 0.84 + 0.32 * glN( fq / 19.0 + 23.0 ) ) * mix( 0.94, 1.06, glN( fq / 3.1 ) ), 0.80 * aF ); }
            if ( uAut > 0.5 && pd > 0.5 ) { /* 秋の田：実った稲と、刈りあと（手前の田と同じ色の割合） */ vec3 ri = mix( vec3( 0.42, 0.262, 0.040 ), vec3( 0.46, 0.312, 0.062 ), m2 ), cu = mix( vec3( 0.235, 0.180, 0.064 ), vec3( 0.285, 0.232, 0.096 ), m2 ), av = mix( ri, cu, 0.42 ); float w1 = max( fF, fC );
              vec3 pc = mix( av, mix( mix( ri, cu, step( 1.0 - 0.42, k1 ) ), mix( ri, cu, step( 1.0 - 0.42, h1 ) ), fF ), w1 ); diffuseColor.rgb = mix( diffuseColor.rgb, pc * ( 0.84 + 0.32 * glN( fq / 19.0 + 23.0 ) ) * mix( 0.94, 1.06, glN( fq / 3.1 ) ), 0.80 * aF ); }
            float aw = mix( 0.35, 0.55, pd ), az = max( ( 1.0 - smoothstep( aw, aw + max( 0.35, gy * 1.1 ), ey ) ) * min( 1.0, 1.5 / max( gy, 0.2 ) ) * ( 1.0 - smoothstep( 0.2, 0.6, gy / rw ) ), ( 1.0 - smoothstep( aw, aw + max( 0.35, gx * 1.1 ), ex ) ) * min( 1.0, 1.5 / max( gx, 0.2 ) ) * fF ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * mix( mix( vec3( 0.60, 0.66, 0.52 ), vec3( 0.42, 0.60, 0.50 ), uAut ), vec3( 0.38, 0.52, 0.22 ), uSpr ), az * aF * mix( 0.5, 0.9, pd ) ); }`.replaceAll('FLDP', pr));
      sh.uniforms.uSpr = { get value() { return SEASON === 'spring' ? 1 : 0; } }; sh.uniforms.uAut = { get value() { return SEASON === 'autumn' ? 1 : 0; } }; sh.uniforms.uWin = { get value() { return SEASON === 'winter' && !snowNow() ? 1 : 0; } }; sh.uniforms.ctyT = { value: surfTex('ballast', '#e6e6e6') }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float cty; varying float vCty; attribute float fld; varying float vFld;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCty = cty; vFld = fld;'); }; terr.customProgramCacheKey = () => 'gl7f' + k0; }
    // v15.78f126 川岸：水ぎわからの距離(rvd)で、草の絵から河原の石へ移る（場所ごとに河原の広い所と、草が水ぎわまで来る所がある）
    const shoreT = surfTex('ballast', '#e6e6e6'), terrG = !Q() || !terr.map ? null : new T.MeshStandardMaterial({ vertexColors: true, map: terr.map, roughness: 0.97 }), mPer = terr.map ? 1 / terr.map.repeat.x : 1;
    if (terrG) { terrG.onBeforeCompile = (sh) => { terr.onBeforeCompile(sh); sh.uniforms.shoreT = { value: shoreT };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float rvd; attribute float wsh; varying float vRvd; varying float vWsh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRvd = rvd; vWsh = 10.0 - wsh;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D shoreT; varying float vRvd; varying float vWsh;
        /* v15.78f427 同じ絵のくり返しを消す：場所ごとに絵をずらして混ぜる（線路わきの砂利が石だたみに見えた） */
        vec3 noTi( sampler2D t, vec2 x, float k ) { float l = k * 9.0, i = floor( l ), f = fract( l ); vec2 oa = sin( vec2( 3.1, 7.3 ) * i ) * 3.0, ob = sin( vec2( 3.1, 7.3 ) * ( i + 1.0 ) ) * 3.0, dx = dFdx( x ), dy = dFdy( x ); vec3 a = textureGrad( t, x + oa, dx, dy ).rgb, b = textureGrad( t, x + ob, dx, dy ).rgb; return mix( a, b, smoothstep( 0.2, 0.8, f - 0.1 * dot( a - b, vec3( 1.0 ) ) ) ); }
        float shH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float shN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( shH( i ), shH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( shH( i + vec2( 0.0, 1.0 ) ), shH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        /* v15.78f149 線路ぎわの地面：道床からこぼれた砂利と土、見回りの人が歩く踏み分け道、枯れ草の株、土のはげた所。q.y＝線路からの距離（一面が刈りこんだ芝生に見えていた） */
        { vec2 q = vMapUv * ${mPer.toFixed(3)}; float dT = abs( q.y ); q.y += vGex; float gwT = length( fwidth( q ) );
          if ( dT < 60.0 && gwT < 1.6 ) { float nf = 1.0 - smoothstep( 0.25, 0.9, gwT ), n3 = shN( q / 3.1 + 60.0 ), n1 = shN( q / 0.9 + 31.0 ), n0 = mix( 0.5, shN( q / 0.32 + 12.0 ), nf ), far = 1.0 - smoothstep( 34.0, 60.0, dT );
            float lum = dot( diffuseColor.rgb, vec3( 0.32, 0.58, 0.10 ) );
            float dry = smoothstep( 0.46, 0.66, shN( q / 8.5 + 17.0 ) * 0.42 + n3 * 0.22 + n1 * 0.18 + n0 * 0.18 );
            float gK = smoothstep( 1.08, 1.45, diffuseColor.g / max( diffuseColor.r, 0.001 ) ); /* v15.78f394 青い草の季節は、枯れた所を黄緑に近く（夏の土手が赤茶だった） */ diffuseColor.rgb = mix( diffuseColor.rgb, lum * mix( vec3( 1.62, 1.20, 0.52 ), vec3( 1.30, 1.18, 0.50 ), gK ), mix( 0.52, 0.34, gK ) * dry * far );
            float n4 = mix( 0.5, shN( q / 0.13 + 77.0 ), 1.0 - smoothstep( 0.10, 0.34, gwT ) ), n5 = mix( 0.5, shN( q / 0.055 + 19.0 ), 1.0 - smoothstep( 0.04, 0.15, gwT ) ); /* v15.78f394 小石と草の粒（ぼけた大きなしみに見えた） */
            float weed = smoothstep( 0.60, 0.74, shN( q / 5.2 + 83.0 ) * 0.5 + n1 * 0.3 + n0 * 0.2 ); diffuseColor.rgb *= 1.0 - 0.34 * weed * far;
            vec2 qr = mat2( 0.788, 0.616, -0.616, 0.788 ) * q; vec3 gv = noTi( shoreT, qr / 1.35, shN( qr / 1.9 + 5.0 ) ); gv = mix( gv, vec3( dot( gv, vec3( 0.333 ) ) ), 0.35 ) * ( 0.84 + 0.32 * n0 ) * ( 0.84 + 0.32 * smoothstep( 0.22, 0.78, n4 * 0.55 + n5 * 0.45 ) ); vec3 soilC = vec3( 0.215, 0.168, 0.108 ) * ( 0.86 + 0.28 * n1 ) * mix( vec3( 1.0 ), gv * 1.3, 0.5 );
            float fl = smoothstep( 0.945, 0.99, ( vec4( normalize( vNormal ), 0.0 ) * viewMatrix ).y ); /* 平らな所だけ1（斜面に大きな土のはげや砂利が出ていた） */ float bare = smoothstep( 0.61, 0.71, shN( q / 3.1 + 47.0 ) * 0.46 + n1 * 0.30 + n0 * 0.24 ) * far * fl;
            float pw = abs( dT - 6.5 - ( shN( vec2( q.x / 11.0, 5.0 ) ) - 0.5 ) * 0.9 ), path = ( 1.0 - smoothstep( 0.16, 0.52, pw + ( n1 - 0.5 ) * 0.34 + ( n0 - 0.5 ) * 0.22 ) ) * smoothstep( 0.30, 0.50, shN( vec2( q.x / 23.0, 9.0 ) ) );
            float tf = smoothstep( 0.49, 0.70, n1 * 0.26 + n0 * 0.36 + n4 * 0.38 + ( shN( q / 0.55 + 4.0 ) - 0.5 ) * 0.10 ); diffuseColor.rgb = mix( diffuseColor.rgb, soilC, max( bare * 0.58, path * 0.8 * fl ) * ( 1.0 - 0.9 * tf ) );
            float sp = mix( 1.0 - smoothstep( 3.0, 3.8, dT ), 1.0, fl ) * ( 1.0 - smoothstep( 0.0, 0.6, dT - 3.7 - fl * 0.5 - n3 * 1.2 - ( n1 - 0.5 ) * 1.1 - ( n0 - 0.5 ) * 1.9 - ( n4 - 0.5 ) * 1.3 ) ) * ( 1.0 - 0.92 * tf );
            diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.275, 0.245, 0.205 ) * gv * 1.15 * ( 0.92 + 0.16 * n3 ), smoothstep( 0.12, 0.72, sp ) * 0.92 ); } }
        float swW = 0.0;
        if ( vRvd < 30.0 ) { vec2 q = vMapUv * ${mPer.toFixed(3)};
          float wd = mix( -3.0, 14.0, smoothstep( 0.25, 0.75, shN( q / 47.0 ) ) ), e = vRvd + ( shN( q / 6.5 ) - 0.5 ) * 7.0 + ( shN( q / 1.3 ) - 0.5 ) * 2.6;
          float g = smoothstep( 0.0, 1.4, wd - e ); vec3 st = texture2D( shoreT, q / 1.15 ).rgb * 0.5 + texture2D( shoreT, q.yx / 2.9 + 0.3 ).rgb * 0.5; st *= 0.72 + 0.56 * shN( q / 0.32 );
          vec3 gc = vec3( 0.40, 0.375, 0.335 ) * st * ( 0.75 + 0.5 * shN( q / 3.7 ) ); gc = mix( gc * 0.5, gc, smoothstep( -1.0, 2.5, e ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, gc, g );
          /* v15.78f139 浅瀬とぬれた縁：水面からの高さ(vWsh)で、浅い水の色、ぬれて暗い石、かわいた石の順に */
          float wt = vWsh - 0.10 + 0.6 * smoothstep( 0.0, 3.5, vRvd ) + ( shN( q / 6.0 + 2.0 ) - 0.5 ) * 0.50 + ( shN( q / 2.1 + 4.0 ) - 0.5 ) * 0.30 + ( shN( q / 0.7 ) - 0.5 ) * 0.12; /* v15.78f144 出入りを大きく（岸が定規の線・折れ線に見えた） */
          if ( wt < 0.8 ) { float nw = 1.0 - smoothstep( 1.5, 5.5, vRvd ); /* v15.78f144 水面より低い川底は、水の板が届かない所も水の面として描く（川底の砂利がむき出しだった：河山・上小川） */ diffuseColor.rgb *= mix( vec3( 1.0 ), mix( vec3( 0.50, 0.52, 0.50 ), vec3( 1.0 ), smoothstep( 0.20, 0.50, wt ) ), nw ); float sw = nw * ( 1.0 - smoothstep( 0.10, 0.19, wt ) ); swW = nw * ( 1.0 - smoothstep( 0.02, 0.17, wt ) ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.045, 0.105, 0.130 ), diffuseColor.rgb * vec3( 0.80, 1.05, 1.0 ), 0.55 * smoothstep( 0.0, 0.17, wt ) ), sw ); } }
        if ( vRvd > 190.0 ) { /* v15.78f435 中州：かわいた白っぽい砂利、流れの向きの砂の筋、ぬれた縁、高い所の草 */ vec2 q = vMapUv * ${mPer.toFixed(3)}; float gwB = length( fwidth( q ) ), dt = 1.0 - smoothstep( 0.25, 0.9, gwB );
          float n6 = shN( q / 5.3 + 11.0 ), n2 = shN( q / 1.7 + 41.0 ), nn = mix( 0.5, shN( q / 0.34 + 7.0 ), dt ), wt = vWsh + ( n6 - 0.5 ) * 0.16 + ( n2 - 0.5 ) * 0.12 + ( nn - 0.5 ) * 0.07;
          vec3 st = noTi( shoreT, q / 1.5, n2 ) * 0.6 + texture2D( shoreT, q.yx / 3.3 + 0.3 ).rgb * 0.4; st = mix( st, vec3( dot( st, vec3( 0.333 ) ) ), 0.45 );
          float sd = smoothstep( 0.50, 0.66, shN( vec2( q.x / 17.0, q.y / 3.2 ) + 23.0 ) * 0.7 + n2 * 0.3 );
          vec3 cB = mix( vec3( 0.66, 0.615, 0.545 ) * st * 1.06, vec3( 0.46, 0.425, 0.355 ) * ( 0.9 + 0.2 * nn ) * ( 0.85 + 0.25 * st.r ), sd * 0.8 ) * ( 0.76 + 0.44 * n6 );
          float gs = smoothstep( 0.53, 0.66, n6 * 0.45 + n2 * 0.25 + shN( q / 0.8 + 3.0 ) * 0.18 + nn * 0.12 ) * smoothstep( 0.45, 0.75, wt ); cB = mix( cB, diffuseColor.rgb * ( 0.8 + 0.4 * nn ), gs * 0.85 );
          cB *= mix( vec3( 0.46, 0.47, 0.46 ), vec3( 1.0 ), smoothstep( 0.10, 0.30, wt ) ); float sw = 1.0 - smoothstep( 0.03, 0.13, wt ); swW = 1.0 - smoothstep( 0.0, 0.11, wt );
          diffuseColor.rgb = mix( cB, mix( vec3( 0.045, 0.105, 0.130 ), cB * vec3( 0.80, 1.05, 1.0 ), 0.6 * smoothstep( -0.05, 0.12, wt ) ), sw ); }`); rvShal(sh, mPer); }; terrG.customProgramCacheKey = () => 'shore12' + (terr.userData.photo ? 1 : 0) + terr.customProgramCacheKey(); }
    // v15.78f144 雪の岸：雪は水ぎわの少し上で不ぞろいに終わり、下にぬれた石が見える（雪と水が折れ線で切り絵のように分かれていた）
    // v15.78f252 雪の面のうねり：風で寄せられたゆるいでこぼこ、斜面ではすべりかけた雪の横じわと、上から小さな雪がころがった筋（遠くまで平らな白い紙に見えた）
    if (snow.map) { const ob = snow.onBeforeCompile, ck = snow.customProgramCacheKey(), sp = (1 / snow.map.repeat.x).toFixed(3); snow.onBeforeCompile = (sh) => { ob(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `float sdK = 0.0; vec2 sdQ = vMapUv * ${sp}; { float fy = abs( dot( normalize( vNormal ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ) ); sdK = smoothstep( 0.93, 0.70, fy ) * step( 0.2, fy ); sdQ = vec2( sdQ.x + sdQ.y * 0.6, vSp.y * 1.15 + sdQ.y * 0.2 ); } /* v15.78f295 急な斜面では、真上からでなく横からの座標で模様をつける（縦に長く引きのびたすじに見えた） */
        if ( sdK > 0.0 ) { vec4 sT = texture2D( map, sdQ / ${sp} ); diffuseColor.rgb *= mix( vec3( 1.0 ), sT.rgb / max( texture2D( map, vMapUv ).rgb, vec3( 0.05 ) ), sdK ); }
        #include <color_fragment>`).replace('#include <common>', `#include <common>
        varying vec3 vSp;
        float sdH( vec2 p ) { p = mod( p, 1024.0 ); vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
        float sdN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ); return mix( mix( sdH( i ), sdH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( sdH( i + vec2( 0.0, 1.0 ) ), sdH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
        float sdS, sdF;
        float sdHt( vec2 q ) { float w = sdN( q / 7.0 + 1.7 ) * 6.0; vec2 a = vec2( q.x + w, q.y );
          float h = sdN( q / vec2( 4.6, 3.0 ) ) * 0.42 + sdN( q / vec2( 1.7, 1.1 ) + 9.0 ) * 0.11 * sdF; if ( sdS > 0.02 ) { 
            float c = sdN( vec2( a.x / 2.4, ( q.y + 0.8 * sdN( q / 2.6 ) ) / 0.62 ) + 21.0 ); h += sdS * ( c * 0.20 + 0.03 * sdN( q / 0.42 ) * sdF );
            float t = sdN( vec2( ( q.x + 0.5 * sdN( q / 3.1 ) ) / 0.55, q.y / 2.2 ) + 41.0 ); h -= sdS * sdF * smoothstep( 0.55, 0.95, t ) * 0.07; }
          return h; }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 q = vMapUv * ${sp}, qx = dFdx( q ), qy = dFdy( q ); float fw = max( length( qx ), length( qy ) ), fa = 1.0 - smoothstep( 0.35, 1.6, fw );
          if ( fa > 0.0 ) { float up = dot( normal, normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ); sdS = smoothstep( 0.97, 0.84, up ) * step( 0.2, up ); sdF = 1.0 - smoothstep( 0.05, 0.25, fw );
            float h = sdHt( q ), hx = sdHt( q + qx ) - h, hy = sdHt( q + qy ) - h; if ( sdK > 0.0 ) { float h2 = sdHt( sdQ ); hx = mix( hx, sdHt( sdQ + dFdx( sdQ ) ) - h2, sdK ); hy = mix( hy, sdHt( sdQ + dFdy( sdQ ) ) - h2, sdK ); h = mix( h, h2, sdK ); } vec3 dx = dFdx( - vViewPosition ), dy = dFdy( - vViewPosition ), r1 = cross( dy, normal ), r2 = cross( normal, dx ); float dt = dot( dx, r1 ) * faceDirection; fa *= step( 0.7, abs( dot( normalize( cross( dx, dy ) ), normal ) ) ); /* 区画のつなぎ目をかくす縦の板には、かけない（細い線が出た） */
            normal = normalize( abs( dt ) * normal - sign( dt ) * ( hx * r1 + hy * r2 ) * fa * 0.45 * ( 1.0 - 0.4 * sFa ) * step( 0.2, up ) );
            diffuseColor.rgb *= mix( vec3( 1.0 ), mix( vec3( 0.74, 0.80, 0.89 ), vec3( 1.02 ), smoothstep( 0.10, 0.50, h ) ), fa * step( 0.2, up ) * ( 1.0 - 0.62 * sFa ) ); } }`); };
      const ob2 = snow.onBeforeCompile; snow.onBeforeCompile = (sh) => { ob2(sh); sh.uniforms.sNt = NTU; sh.uniforms.sFa = SFU; sh.fragmentShader = 'uniform float sNt; uniform float sFa;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix( outgoingLight, dot( outgoingLight, vec3( 0.30, 0.59, 0.11 ) ) * vec3( 0.955, 0.995, 1.055 ), 0.85 * sFa );\noutgoingLight = mix( outgoingLight, dot( outgoingLight, vec3( 0.30, 0.59, 0.11 ) ) * vec3( 0.82, 0.98, 1.32 ), 0.72 * smoothstep( 0.62, 0.30, sNt ) ) * ( 1.0 + 0.7 * smoothstep( 0.55, 0.32, sNt ) );\n#include <opaque_fragment>'); }; // v15.78f288 夜の雪が、あざやかな青に見えた
      snow.customProgramCacheKey = () => ck + 'une6'; }
    const snowG = !terrG || !snow.map ? null : new T.MeshStandardMaterial({ vertexColors: true, map: snow.map, roughness: 0.95 }), sPer = snow.map ? 1 / snow.map.repeat.x : 1;
    if (snowG) { snowG.onBeforeCompile = (sh) => { snow.onBeforeCompile(sh); sh.uniforms.shoreT = { value: shoreT };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float rvd; attribute float wsh; varying float vRvd; varying float vWsh; attribute float fld; varying float vFld;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRvd = rvd; vWsh = 10.0 - wsh; vFld = fld;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D shoreT; varying float vRvd; varying float vWsh; varying float vFld;
        float shH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float shN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( shH( i ), shH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( shH( i + vec2( 0.0, 1.0 ) ), shH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float swW = 0.0;
        /* v15.78f359 雪の田：雪の下のあぜが、うっすらふくらんで見える（真っ平らな白い面だった）。風で消えた所もある */
        if ( vFld > 0.02 ) { vec2 q = vMapUv * ${sPer.toFixed(3)}; float fw = length( fwidth( q ) ), a = vFld * ( 1.0 - smoothstep( 2.5, 7.0, fw ) );
          if ( a > 0.0 ) { q += ( vec2( shN( q / 37.0 + 3.0 ), shN( q / 37.0 + 19.0 ) ) - 0.5 ) * 5.0; vec2 c = vec2( 40.0, 21.0 ); float ri = floor( q.y / c.y ); q.x += shH( vec2( ri, 4.0 ) ) * c.x; vec2 g = q / c, e = ( fract( g + 0.5 ) - 0.5 ) * c;
            float w = 0.42 + fw * 0.7, k = a * min( 1.0, 1.1 / max( w, 0.42 ) ) * ( 1.0 - 0.7 * sFa ), nx = 0.18 + 0.27 * shN( q / 11.0 + 7.0 ) /* 奥へのびる線はうすく（1本だけ目立った：白馬） */, ny = 0.45 + 0.55 * shN( q / 14.0 + 31.0 ); /* とぎれさせると、1本だけ残って、持ち主のない影に見えた */
            float sx = exp( - pow( ( e.x - w * 0.8 ) / w, 2.0 ) ) * nx, sy = exp( - pow( ( e.y - w * 0.8 ) / w, 2.0 ) ) * ny, lx = exp( - pow( ( e.x + w * 0.8 ) / w, 2.0 ) ) * nx, ly = exp( - pow( ( e.y + w * 0.8 ) / w, 2.0 ) ) * ny;
            diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.50, 0.60, 0.75 ), 0.85 * k * max( sx, sy ) * ( 0.7 + 0.3 * shN( q / 4.0 ) ) ) * ( 1.0 + 0.10 * k * max( lx, ly ) ); float tn = shH( vec2( floor( g.x + 0.0 ), ri + 9.0 ) ); diffuseColor.rgb *= 1.0 - 0.07 * a * tn; } }
        if ( vRvd < 12.0 && vWsh < 2.2 ) { vec2 q = vMapUv * ${sPer.toFixed(3)}; float n1 = shN( q / 6.0 + 2.0 ), n2 = shN( q / 2.1 + 4.0 ), n3 = shN( q / 0.7 );
          float nw = 1.0 - smoothstep( 2.0, 7.0, vRvd ), wt = vWsh - 0.10 + 0.6 * smoothstep( 0.0, 3.5, vRvd ) + ( n1 - 0.5 ) * 0.5 + ( n2 - 0.5 ) * 0.3 + ( n3 - 0.5 ) * 0.12;
          float fq = length( fwidth( q ) ), sf = 1.0 - smoothstep( 0.12, 0.45, fq ), ed = 0.16 + 0.34 * n1 * n1 + 0.34 * ( n2 - 0.5 ), hh = vWsh + ( n3 - 0.5 ) * 0.20 * ( 0.35 + 0.65 * sf ) + ( shN( q / 0.22 ) - 0.5 ) * 0.08 * sf, op = ( 1.0 - smoothstep( ed, ed + 0.03 + 0.12 * ( 1.0 - sf ), hh ) ) * smoothstep( 0.35, 0.5, nw );
          /* v15.78f249 雪は水ぎわ近くまでつもり、石は頭に雪をのせる（赤茶の石の帯が、はりつけた布に見えた） */
          float cp = shN( q / 0.85 + 11.0 ) * 0.65 + shN( q / 0.33 + 3.0 ) * 0.35; op *= 1.0 - smoothstep( 0.52 - 0.22 * ( 1.0 - sf ), 0.57 + 0.22 * ( 1.0 - sf ), cp + 0.35 * smoothstep( 0.0, 0.5, hh ) - 0.10 ); /* 遠くでは細かい点をならす（ちらつきよけ） */
          float nb = shN( q / 0.30 + 5.0 ); vec3 st = ( texture2D( shoreT, q / 1.15 ).rgb * 0.5 + texture2D( shoreT, q.yx / 2.9 + 0.3 ).rgb * 0.5 ) * vec3( 0.33, 0.34, 0.35 ) * ( 0.60 + 0.35 * n3 + 0.42 * smoothstep( 0.30, 0.70, nb ) ); st *= mix( 0.45, 1.0, smoothstep( 0.05, 0.6, wt ) );
          diffuseColor.rgb *= 1.0 - 0.16 * nw * ( 1.0 - smoothstep( ed + 0.05, ed + 0.55, vWsh ) ); /* 雪のへりの丸みの陰 */
          float dw = 1.0 - smoothstep( -1.0, -0.6, vWsh ); /* v15.78f320 浅い所は凍って雪がのる（暗い水を地面に塗ると、手前の岸に黒い線が出た）。深い所だけ水 */ diffuseColor.rgb = mix( diffuseColor.rgb, st, op * 0.7 * smoothstep( 0.25, 0.7, vWsh ) ); float sw = dw * nw * ( 1.0 - smoothstep( 0.10, 0.19, wt ) ); swW = dw * nw * ( 1.0 - smoothstep( 0.02, 0.17, wt ) ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.045, 0.105, 0.130 ), st, 0.45 * smoothstep( 0.0, 0.17, wt ) ), sw ); }`); rvShal(sh, sPer); }; snowG.customProgramCacheKey = () => 'snowShore8' + snow.customProgramCacheKey(); }
    // v15.78f131 山と草地をまとめて1枚で：森の絵は斜面の向きに合わせて3方向から貼り（急な斜面で縦に流れていた）、森と草地の境・杉の植林・紅葉は木1本ずつの細かさで分ける。lnd＝(森の割合, 紅葉の強さ)。模様は区画の中の位置でなく線路全体の座標(position)で決めるので、カーブの外がわでも伸びない
    const GL3 = '\nfloat shK( vec3 p ) { p = fract( mod( p, 911.0 ) * 0.1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }\nfloat sh3( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); vec2 e = vec2( 0.0, 1.0 ); return mix( mix( mix( shK( i ), shK( i + e.yxx ), f.x ), mix( shK( i + e.xyx ), shK( i + e.yyx ), f.x ), f.y ), mix( mix( shK( i + e.xxy ), shK( i + e.yxy ), f.x ), mix( shK( i + e.xyy ), shK( i + e.yyy ), f.x ), f.y ), f.z ); }\nvec3 lCrown( vec3 p ) { vec3 b = floor( p - 0.5 ), dA = vec3( 0.0 ); float h1 = -9.0, h2 = -9.0, id = 0.0; for ( int k = 0; k < 8; k ++ ) { vec3 c = b + vec3( float( k - ( k / 2 ) * 2 ), float( k / 2 - ( k / 4 ) * 2 ), float( k / 4 ) ); float r = shK( c ); vec3 q = p - c - 0.5 - ( vec3( fract( r * 13.7 ), fract( r * 57.3 ), fract( r * 191.9 ) ) - 0.5 ) * 0.66; float h = r * 0.30 - dot( q, q ); if ( h > h1 ) { h2 = h1; h1 = h; dA = q; id = r; } else if ( h > h2 ) h2 = h; } return vec3( clamp( ( 0.58 + dA.y * 0.75 ) * ( 0.52 + 0.48 * smoothstep( 0.0, 0.34, h1 - h2 ) ), 0.0, 1.0 ), id, 0.0 ); }';
    const landM = !terrG || !forest.map ? null : new T.MeshStandardMaterial({ vertexColors: true, map: terr.map, roughness: 0.97 });
    if (landM) { const cPer = (1 / forest.map.repeat.x).toFixed(3), V3 = (h) => { const c = new T.Color(); c.set(h); return `vec3( ${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)} )`; };
      landM.onBeforeCompile = (sh) => { terrG.onBeforeCompile(sh); sh.uniforms.canT = { value: forest.map };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lnd; varying vec3 vLnd; varying vec3 vLn; varying vec3 vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLnd = vec3( lnd, 0.0 ); vLn = normal; vLp = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D canT; varying vec3 vLnd; varying vec3 vLn; varying vec3 vLp;' + GL3)
          .replace('diffuseColor *= sampledDiffuseColor;', `vec3 lq = vLp, lgN = normalize( cross( dFdx( vLp ), dFdy( vLp ) ) ), lsN = normalize( vLn ), lw = pow( abs( mix( lgN, lsN, step( 0.55, abs( dot( lgN, lsN ) ) ) ) ), vec3( 3.0 ) ); /* 足したすそは法線が上の地面と同じなので、面の本当の向きを使う */
           lw /= lw.x + lw.y + lw.z;
          float lFo = 0.0;
          if ( vLnd.x > 0.002 ) { vec3 sp = lq + 500.0;
            lFo = vLnd.x > 0.998 ? 1.0 : smoothstep( 0.40, 0.60, vLnd.x + ( sh3( sp / 9.0 ) - 0.5 ) * 0.62 + ( sh3( sp / 2.6 ) - 0.5 ) * 0.34 );
            if ( lFo > 0.0 ) { vec3 cq = lq / ${cPer};
              vec3 ct = texture2D( canT, cq.xz ).rgb * lw.y + texture2D( canT, cq.xy ).rgb * lw.z + texture2D( canT, cq.zy ).rgb * lw.x;
              vec3 cm = texture2D( canT, cq.xz * 0.117 + 0.31 ).rgb * lw.y + texture2D( canT, cq.xy * 0.117 + 0.31 ).rgb * lw.z + texture2D( canT, cq.zy * 0.117 + 0.31 ).rgb * lw.x;
              ct *= mix( vec3( 1.0 ), cm / 0.86, 0.75 );
              float cdn = sh3( sp / 83.0 + 7.3 ) + ( sh3( sp / 11.0 ) - 0.5 ) * 0.16, ced = smoothstep( 0.56, 0.62, cdn );
              ct *= mix( vec3( 1.0 ), vec3( 0.74, 0.86, 0.88 ), ced );
              
              /* v15.78f132 こずえ：立体のますごとに1本の木の頭を置き、上は明るく、木と木のすき間は暗く。遠くて細かくなりすぎる所はならす。ますの大きさは場所で変えない（座標が大きいので、変えると粒々になる） */
              float cSc = 6.2, cFd = 1.0 - smoothstep( 0.13, 0.5, length( fwidth( lq ) ) / cSc ); vec3 cr3 = vec3( 0.5 );
              if ( cFd > 0.0 ) { float w1 = sh3( sp / 2.3 + 3.1 ) - 0.5, w2 = sh3( sp / 2.1 + 41.7 ) - 0.5; vec3 lwp = vec3( w1, w2, -w1 ) * 0.62; /* v15.78f142 木の頭の丸を枝ぶりでくずす（同じ丸のうろこに見えた） */
                vec3 c4 = lCrown( sp / vec3( cSc, cSc * 1.25, cSc ) + ( ct - 0.45 ) * 0.5 + lwp ); cr3 = mix( cr3, c4, cFd );
                float cF2 = 1.0 - smoothstep( 0.13, 0.5, length( fwidth( lq ) ) / 2.2 ); if ( cF2 > 0.0 ) ct *= mix( 1.0, 0.62 + 0.76 * lCrown( sp / 2.2 + lwp * 0.8 ).x, 0.7 * cF2 ); } /* 枝ごとの葉のかたまり */
              ct *= mix( 1.0, 0.36 + 1.28 * cr3.x, vLnd.y < 0.0 ? 0.55 : 1.0 ); /* 冬の雑木の山は陰を弱く（丸い岩に見えた） */ ct *= mix( 0.86, 1.14, cr3.y );
              /* v15.78f354 若い植林と、切ったあとの区画（手本：1970年代の空中写真。白川口・木曽福島・新見・日田の山に、50〜200mほどの、ふちのまっすぐな明るい区画が点々とある）。170mのますに、およそ4つに1つ、向きのちがう四角 */
              float lYg = 0.0, lCt = 0.0; if ( vLnd.x > 0.9 && vRvd < 57.0 ) { vec2 gw = sp.xz + ( vec2( sh3( sp / 46.0 + 3.0 ), sh3( sp / 46.0 + 33.0 ) ) - 0.5 ) * 52.0, gq = gw / 170.0, gi = floor( gq ); float g0 = shK( vec3( gi, 5.0 ) ); if ( g0 < 0.26 ) { float g1 = shK( vec3( gi, 17.0 ) ), g2 = shK( vec3( gi, 29.0 ) ), g3 = shK( vec3( gi, 43.0 ) ), an = g1 * 3.1416; vec2 gp = ( gq - gi - 0.5 ) * 170.0, hs = vec2( 17.0 + 24.0 * g2, 28.0 + 26.0 * g3 );
                gp = vec2( gp.x * cos( an ) + gp.y * sin( an ), gp.y * cos( an ) - gp.x * sin( an ) ); gp.x += gp.y * ( g3 - 0.5 ) * 0.7; float ge = min( hs.x - abs( gp.x ), hs.y - abs( gp.y ) ) + ( sh3( sp / 13.0 + 2.0 ) - 0.5 ) * 12.0 + ( sh3( sp / 3.4 ) - 0.5 ) * 6.0;
                lYg = smoothstep( -1.6, 1.6, ge ) * smoothstep( 0.9, 0.99, vLnd.x ) * lFo * smoothstep( 40.0, 52.0, vRvd ); lCt = step( g0, 0.06 );
                float fwp = length( fwidth( lq ) ), rw = 0.5, sd = 0.35; if ( lYg > 0.0 ) { float f3 = 1.0 - smoothstep( 0.16, 0.55, fwp / 2.6 ), f4 = 1.0 - smoothstep( 0.18, 0.60, fwp / 4.8 ); if ( f3 > 0.0 ) rw = mix( 0.5, lCrown( sp / 2.6 ).x, f3 );
                  if ( f4 > 0.0 ) { vec3 c5 = lCrown( vec3( sp.x, sp.y * 1.3, sp.z ) / 4.8 ); sd = mix( sd, smoothstep( 0.37, 0.61, c5.x + ( sh3( sp / 1.3 ) - 0.5 ) * 0.22 ) * step( lCt * 0.6, c5.y ), f4 ); } } /* 苗木と若木：1本ずつの濃い粒 */
                float bk = smoothstep( 0.54, 0.64, sh3( sp / 5.2 + 8.0 ) * 0.5 + sh3( sp / 17.0 + 6.0 ) * 0.5 ), au = max( vLnd.y, 0.0 ), wi = max( -vLnd.y, 0.0 ); /* 刈り残しのやぶ */
                vec3 cy = mix( vec3( 0.88, 0.86, 0.60 ), vec3( 1.12, 0.90, 0.62 ), lCt ) * mix( vec3( 1.0 ), vec3( 1.42, 1.02, 0.84 ), au ) * mix( vec3( 1.0 ), vec3( 0.92, 0.84, 0.74 ), wi ) * ( 0.46 + 0.40 * sh3( sp / 19.0 + 4.0 ) + 0.30 * sh3( sp / 3.6 ) ) * ( 0.62 + 0.76 * rw );
                cy = mix( cy, vec3( 0.30, 0.42, 0.32 ) * ( 0.55 + 0.75 * rw ), sd * mix( 0.88, 0.35, lCt ) ); cy = mix( cy, ct, 0.15 + 0.7 * bk );
                cy *= 1.0 - 0.26 * ( 1.0 - smoothstep( 0.5, 5.5, ge ) ) * step( 0.0, gp.x ); /* となりの高い林の陰 */
                ct = mix( ct * ( 1.0 - 0.10 * smoothstep( -6.0, -0.8, ge ) * ( 1.0 - smoothstep( -0.8, 0.8, ge ) ) ), cy, lYg * ( 0.72 + 0.2 * g2 ) * ( 1.0 - 0.52 * au ) ) /* 秋の紅葉の山では、うすく（板が浮いて見えた） */; } }
              lTint = vec4( 0.0 );
              if ( vLnd.y < -0.05 ) { float ev = -vLnd.y, g = max( ced, smoothstep( 0.62 - 0.26 * ev, 0.72 - 0.26 * ev, cr3.y * 0.34 + sh3( sp / 31.0 + 1.7 ) * 0.66 ) ); lTint = vec4( mix( ${V3('#4d6340')}, ${V3('#3a5238')}, ced ), g * ( 0.35 + 0.5 * ev ) * lFo ); } /* v15.78f142 冬の山：杉と、西ほど多い常緑の雑木（枯れ木の灰色一色で岩山に見えた） */
              if ( vLnd.y > 0.0 ) { /* v15.78f355 秋の雑木林：林ごとに染まり、中は1本ずつ、くすんだ黄緑・黄土・だいだい・少しの赤（濃い緑に赤茶の絵の具を散らした迷彩に見えた。手本：八幡平と栗駒山の秋の写真） */
                float h2 = sh3( sp / 31.0 + 1.7 ), br = 1.0 - smoothstep( 0.48, 0.55, cdn ), id = clamp( mix( ( sh3( sp / 7.0 + 60.0 ) - 0.5 ) * 1.5 + 0.5, fract( cr3.y * 7.3 ), cFd * 0.8 ) + ( h2 - 0.5 ) * 0.45, 0.0, 1.0 );
                vec3 tc = mix( mix( mix( ${V3('#7f8642')}, ${V3('#b09a40')}, smoothstep( 0.26, 0.42, id ) ), ${V3('#ae7434')}, smoothstep( 0.56, 0.70, id ) ), ${V3('#9c4a34')}, smoothstep( 0.84, 0.92, id ) );
                float a = br * ( 0.62 + 0.30 * id ) + ( 1.0 - br ) * ( 1.0 - ced ) * 0.55 * smoothstep( 0.80, 0.90, id );
                lTint = vec4( tc, a * vLnd.y * 0.80 * lFo ); }
              lTint.a *= 1.0 - ( vLnd.y > 0.0 ? 0.7 : 0.85 ) * lYg;
              { /* v15.78f437 平らな所の林：上から見た木の頭の絵でなく、木の下の地面（下草と落ち葉）。岸の林に、つぶれた葉のような濃い緑の面が寝て見えた */ float fd = length( vViewPosition ), ff = max( smoothstep( 0.885, 0.965, abs( lsN.y ) ) * ( 1.0 - smoothstep( 90.0, 190.0, fd ) ), 1.0 - smoothstep( 38.0, 85.0, fd + 14.0 * ( sh3( sp / 7.0 + 31.0 ) - 0.5 ) ) ); /* 近い斜面も */
                if ( ff > 0.0 ) { float u1 = sh3( sp / 4.1 + 12.0 ), u2 = sh3( sp / 0.9 + 5.0 ), u3 = mix( 0.5, sh3( sp / 0.23 ), 1.0 - smoothstep( 0.08, 0.3, length( fwidth( lq ) ) ) ), lt = smoothstep( 0.42, 0.62, u1 * 0.6 + u2 * 0.25 + u3 * 0.15 );
                  vec3 cf = sampledDiffuseColor.rgb * mix( vec3( 1.02, 1.0, 0.72 ), mix( vec3( 1.75, 1.12, 0.84 ), vec3( 2.05, 1.16, 0.74 ), max( vLnd.y, 0.0 ) ), lt ) * ( 0.50 + 0.30 * u2 + 0.30 * u3 ); ct = mix( ct, cf, ff ); lTint.a *= 1.0 - 0.8 * ff; } }
              sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb, ct, lFo ); } }
          diffuseColor *= sampledDiffuseColor;`)
          .replace('e = vRvd +', 'e = vRvd + 5.0 * lFo +') /* 森が水ぎわまで来る所は河原をせまく */
          .replace('#ifdef USE_MAP\nvec4 sampledDiffuseColor', 'vec4 lTint = vec4( 0.0 );\n#ifdef USE_MAP\nvec4 sampledDiffuseColor')
          .replace('#include <color_fragment>', '{ vec3 lTx = diffuseColor.rgb;\n#include <color_fragment>\ndiffuseColor.rgb = mix( diffuseColor.rgb, lTx * lTint.rgb, lTint.a ); }'); };
      { const o0 = landM.onBeforeCompile; landM.onBeforeCompile = (sh) => { o0(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( mix( normal, normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ), 0.42 * lFo ) ); /* v15.78f143 森の葉は上からの光も受ける（日の当たらない斜面が黒くつぶれていた） */'); }; }
      landM.customProgramCacheKey = () => 'land437' + terrG.customProgramCacheKey(); }
    // v15.78f152 ブロック塀：40×20cm のコンクリートブロックの目地と、1個ずつの色むら（打ちっぱなしの板に見えた）
    const blockM = (() => { if (!Q()) return vc; const c = cv(512, 512), q = c.getContext('2d'), h = (k) => Math.abs(Math.sin(k * 91.7) * 43758.5) % 1; q.fillStyle = '#b9b9b6'; q.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const v = 206 + h(x + y * 4 + 1) * 34; q.fillStyle = `rgb(${v},${v},${v - 3})`; q.fillRect(x * 128 + 3, y * 64 + 3, 122, 58); q.fillStyle = 'rgba(255,255,255,.22)'; q.fillRect(x * 128 + 3, y * 64 + 3, 122, 3); q.fillStyle = 'rgba(0,0,0,.2)'; q.fillRect(x * 128 + 3, y * 64 + 58, 122, 3); }
      for (let k = 0; k < 2600; k++) { q.fillStyle = `rgba(${k % 2 ? '255,255,255' : '40,40,36'},${0.05 + h(k + 9) * 0.1})`; q.fillRect(h(k * 3 + 50) * 512, h(k * 3 + 51) * 512, 1 + h(k * 3 + 52) * 4, 1 + h(k + 70) * 3); }
      const t = new T.CanvasTexture(c); t.colorSpace = 'srgb-linear'; t.wrapS = t.wrapT = 1000; t.anisotropy = 4; t.repeat.set(1 / 1.6, 1 / 1.6); return wear(new T.MeshStandardMaterial({ vertexColors: true, map: t, roughness: 0.95 }), 'mortar'); })();
    // v15.74z14 木は葉の絵の板（十字に2枚）。絵は広葉樹・杉・松・低木
    const card = (kind, gray) => { const one = kind === 'kudzu', c = cv(one ? 512 : 1024, 512), g = c.getContext('2d'); srnd = 991 + kind.length * 37; for (let v = 0; v < (one ? 1 : 2); v++) { g.save(); g.beginPath(); g.rect(v * 512, 0, 512, 512); g.clip(); g.translate(v * 512, 0); g.scale(2, 2); TREE_PAINT[kind](g, 256, 256, v); g.restore(); } if (gray) { /* v15.78f157 紅葉用：緑の葉を明るい灰色に（緑の絵に赤をかけると焦げ茶になっていた） */ const im = g.getImageData(0, 0, c.width, c.height), d = im.data; const nz = (x, y) => Math.sin(x * 0.041 + Math.sin(y * 0.033) * 2) * 0.5 + Math.sin(y * 0.052 + Math.sin(x * 0.027 + 2) * 2.4) * 0.5; for (let k = 0; k < d.length; k += 4) if (d[k + 3]) { const x = (k / 4) % c.width, y = Math.floor(k / 4 / c.width), l = d[k] * 0.3 + d[k + 1] * 0.6 + d[k + 2] * 0.1; if (d[k + 1] > d[k]) { const e = Math.max(0, Math.min(1, nz(x, y) * 0.75 + 0.42 + ((x * 7 + y * 13) % 11) * 0.02)), v = l * 1.48 + 10; d[k] = Math.min(255, v * (1.03 - e * 0.13)); d[k + 1] = Math.min(255, v * (0.93 + e * 0.3)); d[k + 2] = Math.min(255, v * 0.95); } /* 1本の中に、まだ黄や緑の葉をまぜる */ else { d[k] = Math.min(255, l * 1.5 + 12); d[k + 1] = Math.min(255, l * 1.72 + 12) /* v15.78f162 黄葉の木の幹が緑に見えた */; d[k + 2] = Math.min(255, l * 2.9 + 20); } /* 幹は、葉の色をかけても灰茶に見えるように */ } g.putImageData(im, 0, 0); } if (!one) miki(g, kind); /* v15.78f119 細かさ2倍、同じ種類の木を2本ぶん */ const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = 1001; /* v15.78f115 ClampToEdge。three の最小版に名前がなく効いておらず、木の幹の色が上のふちに回って空に黒い点線が出ていた */ t.anisotropy = 4; // v15.78f93 木の絵の端が反対側へ回り込まないように止める
      const o = { map: t, alphaTest: 0.42, vertexColors: true }; const m = Q() ? new T.MeshStandardMaterial(Object.assign(o, { roughness: 0.9 })) : new T.MeshLambertMaterial(o);
      // v15.78f128 真横から見た板は葉を薄くして消す（十字の板の片方が、木のまん中に立つ緑の棒や縦の筋に見えていた）
      const nr = kind === 'bush' ? 0.8 : kind === 'bamboo' ? 0.3 : 0, tl = /^(broad|cedar|sugi|pine|palm|fruit|apple|mikan)/.test(kind);
      m.onBeforeCompile = (sh) => { if (nr) sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 pzN = projectionMatrix * vec4( mvPosition.xyz * ( 1.0 - min( ' + nr.toFixed(1) + ', 0.12 * length( mvPosition.xyz ) ) / max( 0.1, length( mvPosition.xyz ) ) ), 1.0 ); gl_Position.z = pzN.z / pzN.w * gl_Position.w;'); /* 前後の判定だけ80cm手前に：斜面のふくらみが茂みのまん中をかくし、「人」の字に切れていた */ sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb /= mix( 1.0, max( 0.3, sampledDiffuseColor.a ), 0.75 * smoothstep( 0.6, 2.2, 512.0 * length( fwidth( vMapUv ) ) ) );' /* v15.78f139 絵のふちに、すき通った所の黒がまざって黒い輪かくになっていた */).replace('#include <alphatest_fragment>', tl ? '{ float gz = abs( dot( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), normalize( vViewPosition ) ) ); vec2 lc = floor( vMapUv * vec2( 56.0, 28.0 ) ); diffuseColor.a *= step( fract( sin( dot( lc, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) * 0.98 + 0.01, smoothstep( 0.20, 0.56, gz ) ); }\n#include <alphatest_fragment>' /* v15.78f256 ななめから見た板は、葉のかたまりごとに少しずつ消す（葉が縦に細くつぶれて、別の木が重なって見えた：穂高・上田） */ : 'diffuseColor.a *= smoothstep( 0.06, 0.30, abs( dot( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), normalize( vViewPosition ) ) ) );\n#include <alphatest_fragment>').replace('#include <aomap_fragment>', 'reflectedLight.directSpecular *= 0.12;\n#include <aomap_fragment>'); /* v15.78f253 逆光の低い日に、葉の板が粉をふいたように白く光っていた：葉のてりをおさえる */ }; m.customProgramCacheKey = () => 'edgeCard4' + nr + (tl ? 't' : ''); return m; };
    // v15.78f127 鉄橋の鋼：両ふちに山形鋼とリベット、まん中は板(P)か、ななめのレーシングバー(L)。横1くり返し＝部材の太さ
    const steelM = (lace) => { const c = cv(128, 128), q = c.getContext('2d'); q.fillStyle = '#d2d2d2'; if (!lace) q.fillRect(0, 0, 128, 128);
      if (lace) { q.lineCap = 'butt'; for (const [w, col] of [[24, '#8b8b8b'], [17, '#d0d0d0']]) { q.strokeStyle = col; q.lineWidth = w; q.beginPath(); for (const o of [-128, 0, 128]) { q.moveTo(o, 128); q.lineTo(o + 64, 0); q.lineTo(o + 128, 128); } q.stroke(); } }
      for (const y of [0, 100]) { q.fillStyle = '#e4e4e4'; q.fillRect(0, y, 128, 28); q.fillStyle = 'rgba(0,0,0,.34)'; q.fillRect(0, y ? 97 : 28, 128, 3); }
      for (const y of [14, 114]) for (const x of [32, 96]) { q.fillStyle = 'rgba(0,0,0,.36)'; q.beginPath(); q.arc(x + 1, y + 1.5, 5.8, 0, 7); q.fill(); q.fillStyle = '#f6f6f6'; q.beginPath(); q.arc(x, y, 4.6, 0, 7); q.fill(); }
      if (lace) q.globalCompositeOperation = 'source-atop';
      for (let k = 0; k < 60; k++) { q.fillStyle = `rgba(${k % 3 ? '70,50,35' : '255,255,255'},.05)`; q.fillRect(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 16, 2 + Math.random() * 9); }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = 1000; t.anisotropy = 8; const o = { vertexColors: true, map: t }; if (lace) { o.alphaTest = 0.35; o.side = 2; } /* 透かしの間から景色と向こうの面の組み棒が見える */ return Q() ? new T.MeshStandardMaterial(Object.assign(o, { roughness: 0.6 })) : new T.MeshLambertMaterial(o); }, steelP = steelM(false), steelL = steelM(true);
    const trees = { broad: card('broad'), get leafA() { return this.lA || (this.lA = card('broad', true)); }, get cedar() { const N = SNOW_LAT > 41.4, k = N ? 'ez' : 'sg', m = this[k] || (this[k] = card(N ? 'cedar' : 'sugi')); if (!N) m.color.set(SEASON === 'winter' ? '#e8cfa4' : SEASON === 'autumn' ? '#ece4c8' : '#ffffff'); return m; }, get cedarS() { const N = SNOW_LAT > 41.4, k = N ? 'ezS' : FALL() ? 'sgS' : 'sgT'; return this[k] || (this[k] = card(N ? 'cedarS' : k === 'sgS' ? 'sugiS' : 'sugiT')); }, /* v15.78f362 北海道はえぞ松・とど松、ほかは杉。杉は冬に赤茶ける */ pine: card('pine'), pineS: card('pineS'), bush: card('bush'), bare: card('kare'), get low() { return this.lw || (this.lw = card('bare')); }, get lowS() { if (SEASON !== 'winter') return null; const k = FALL() ? 'lwS' : 'lwL'; return this[k] || (this[k] = card(k === 'lwS' ? 'bareS' : 'bareL')); }, get bareS() { if (SEASON !== 'winter') return null; const k = FALL() ? 'brS' : 'brL'; return this[k] || (this[k] = card(k === 'brS' ? 'kareS' : 'kareL')); }, yama(far, dry) { const k = (dry || SEASON !== 'winter' ? 'yamaN' : FALL() ? 'yamaS' : 'yamaL') + (far ? 'F' : ''), c = this.ymC || (this.ymC = {}); if (!c[k]) { c[k] = card(k); if (far) c[k].alphaTest = 0.36; this['ym' + k] = c[k]; /* 木の材料の一覧（Object.values）に入れる */ } return c[k]; } /* v15.78f384 山の雑木 */, get bareSF() { const b = this.bareS; if (!b) return null; const k = b === this.brS ? 'brF' : 'brG'; if (!this[k]) { const f = this[k] = b.clone(); f.onBeforeCompile = b.onBeforeCompile; f.customProgramCacheKey = b.customProgramCacheKey; f.alphaTest = 0.42; } return this[k]; } /* v15.78f363 枝まで真っ白なのは雪が降っている時だけ */, bamboo: card('bamboo'), get bambooS() { return this.bS || (SEASON === 'winter' ? (this.bS = card('bambooS')) : null); }, get take() { return this.tk || (this.tk = LIGHT() ? null : card('take')); }, get takeS() { return this.tkS || (SEASON === 'winter' && !LIGHT() ? (this.tkS = card('takeS')) : null); }, kudzu: card('kudzu'), palm: card('palm'), fruit: card('fruit'), apple: card('apple'), mikan: card('mikan'), reed: card('reed'), susuki: card('susuki'), wildA: card('wildA'), wildB: card('wildB'), turf: card('turf'), get yasai() { if (!this.ysM) { const sv = srnd; this.ysM = card('yasai'); srnd = sv; } return this.ysM; } /* v15.78f406 畑の作物 */ }; { const b = trees.bare, f = b.clone(); f.onBeforeCompile = b.onBeforeCompile; f.customProgramCacheKey = b.customProgramCacheKey; f.alphaTest = 0.42; trees.bareF = f; } /* v15.78f142 遠い枯れ木：小さく写ると枝が消えて点々になるので、細い枝も残す */ const conc = detail('concrete', '#e0e0e0', 2.5, 0.92), stone = detail('slab', '#d8d8d8', 1.6, 0.95), green = new T.MeshBasicMaterial({ color: '#3cf08a' }); // v15.78f90 竹やぶ・くずの絵を追加
    const rice = cropFx(detail('rice', '#c6c6c6', 2.8, 0.94), 0.26, true), stub = cropFx(detail('stubble', '#dcdcdc', 3.2, 0.96), 0.75, false, true); const hedge = detail('canopy', '#cfcfcf', 3, 0.98); if (hedge.map) hedge.map.repeat.set(1 / 3, 1 / 3);
    const grv = detail('ballast', '#e6e6e6', 1.6, 1, true); if (grv.map) grv.map.repeat.multiplyScalar(3); // v15.78f140 細かい砂利（ホーム・駅前）
    // v15.78f145 村の砂利道：2本のわだちは明るく踏み固まり、まん中と両わきに草が生える（のっぺりした帯に見えた）
    const lane = !grv.map ? null : detail('ballast', '#e6e6e6', 1.6, 1, true); if (lane) { lane.map.repeat.copy(grv.map.repeat); lane.userData.gc = { value: new T.Color('#6f7a45') }; lane.userData.ga = { value: 0 }; const lP = (1 / lane.map.repeat.x).toFixed(4);
      lane.onBeforeCompile = (sh) => { sh.uniforms.lnG = lane.userData.gc; sh.uniforms.lnA = lane.userData.ga; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 lnG; uniform float lnA;
        float lnH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
        float lnN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( lnH( i ), lnH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( lnH( i + vec2( 0.0, 1.0 ) ), lnH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        { float lnE = clamp( ( 0.60 - vColor.b / max( vColor.r, 0.001 ) ) / 0.50, 0.0, 1.0 ); /* v15.78f399 道の終わり（頂点の色の青の割合で受けとる）：草がだんだん生い茂って、道が草にうもれる */ diffuseColor.b *= mix( 1.0, 0.66 * vColor.r / max( vColor.b, 0.001 ), step( 0.001, lnE ) );
          vec2 lq = vMapUv * ${lP}; float lv = lq.y - 1.8, ll = lq.x + 300.0, ln1 = lnN( vec2( ll / 1.7, lv / 0.5 ) ), ln2 = lnN( vec2( ll, lv ) / 0.22 ), ln3 = lnN( vec2( ll / 6.0, 4.0 ) );
          float rt = 1.0 - smoothstep( 0.16, 0.46, abs( abs( lv + ( lnN( vec2( ll / 5.0, 9.0 ) ) - 0.5 ) * 0.22 ) - 0.76 ) ); diffuseColor.rgb *= mix( 0.84, 1.14, rt ) * ( 0.86 + 0.28 * ln1 );
          float md = ( 1.0 - smoothstep( 0.10, 0.42, abs( lv ) ) ) * ( 0.55 + 0.6 * ln3 ), sd = smoothstep( 1.25, 1.85, abs( lv ) ), gr = smoothstep( 0.42, 0.62, max( md * 0.75, sd ) + ( ln1 - 0.5 ) * 0.5 + ( ln2 - 0.5 ) * 0.45 + lnE * mix( 0.95, 0.55, rt * ( 1.0 - lnE ) ) );
          float lnL = dot( lnG, vec3( 0.30, 0.59, 0.11 ) ); vec3 lnC = mix( lnG, vec3( lnL * 1.12, lnL, lnL * 0.52 ), 0.42 * ( 1.0 - lnE ) ) * ( 0.34 + 0.44 * ln2 + 0.16 * lnN( vec2( ll, lv ) / 0.07 ) ) * mix( 1.0, 0.62 + 0.42 * lnN( vec2( ll, lv ) / vec2( 0.05, 0.035 ) ) + 0.12 * lnN( vec2( ll, lv ) / 0.9 ), lnE ) * mix( vec3( 1.0 ), vec3( 1.42, 1.10, 0.72 ), lnE * lnA ); /* 終わりぎわは草の葉の細かさ、秋は枯れ色に */ /* v15.78f396 わだちの草は踏まれて低く、土ぼこりで黄みの草色（まわりより明るい黄緑の点が浮いた：飯山の春） */ diffuseColor.rgb = mix( diffuseColor.rgb, lnC, gr * ( 0.86 + 0.14 * lnE ) ); }`); }; lane.customProgramCacheKey = () => 'lane3'; }
    const laneX = !lane ? null : new T.MeshStandardMaterial({ vertexColors: true, map: lane.map, roughness: 1 }); if (laneX) { laneX.onBeforeCompile = (sh) => { lane.onBeforeCompile(sh); sh.fragmentShader = sh.fragmentShader.replace('mix( 0.84, 1.14, rt )', '1.06').replace('gr * ( 0.86 + 0.14 * lnE )', 'gr * 0.0'); }; laneX.customProgramCacheKey = () => 'laneX2'; }

    const bal = detail('ballast', '#e6e6e6', 1.6, 1, true); if (bal.map) { /* v15.78f427 道床の砂利も、くり返しを消し、場所ごとに濃淡（さび・土・新しい石）をつける */
      bal.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        float blH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float blN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( blH( i ), blH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( blH( i + vec2( 0.0, 1.0 ) ), blH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
        vec3 noTi( sampler2D t, vec2 x, float k ) { float l = k * 9.0, i = floor( l ), f = fract( l ); vec2 oa = sin( vec2( 3.1, 7.3 ) * i ) * 3.0, ob = sin( vec2( 3.1, 7.3 ) * ( i + 1.0 ) ) * 3.0, dx = dFdx( x ), dy = dFdy( x ); vec3 a = textureGrad( t, x + oa, dx, dy ).rgb, b = textureGrad( t, x + ob, dx, dy ).rgb; return mix( a, b, smoothstep( 0.2, 0.8, f - 0.1 * dot( a - b, vec3( 1.0 ) ) ) ); }`).replace('#include <map_fragment>', `{ vec2 q = vMapUv; vec3 t = noTi( map, q, blN( q * 0.9 + 3.0 ) ); float n = blN( q / 2.3 + 9.0 ) * 0.6 + blN( q / 0.7 + 21.0 ) * 0.4; diffuseColor.rgb *= t * ( 0.84 + 0.32 * n ); }`); }; bal.customProgramCacheKey = () => 'balNoTi'; }
    const asph = detail('asphalt', '#e6e6e6', 3, 0.95, true), tileW = wear(detail('tile', '#e4e4e4', 2.4, 0.6, true), 'tile'); const glass = Q() ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.35 }) : vc, metal = Q() ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.5 }) : vc; // v15.74z16 道床の砂利・道の舗装にも絵
    if (glass !== vc) { glass.userData.win = true; // v15.78f147 窓の中：レースや厚いカーテン・障子・暗い部屋と、空や向かいの家の映りこみ（どの窓も同じ青灰色の板だった）
      glass.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWin = uv;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vWin;
        float wnH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
        float wnN( float p, float k ) { float i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( wnH( vec2( i, k ) ), wnH( vec2( i + 1.0, k ) ), f ); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        if ( vWin.y > -1.0 ) { float id = floor( vWin.x / 64.0 ), um = vWin.x - id * 64.0, ce = floor( um / 1.15 ), cu = fract( um / 1.15 ), y = vWin.y, h1 = wnH( vec2( id + 3.0, ce * 7.0 + 1.0 ) ), h2 = wnH( vec2( id * 1.7 + 9.0, ce + 4.0 ) ), fd = 1.0 - smoothstep( 0.03, 0.12, fwidth( um ) );
          vec3 rm = diffuseColor.rgb * mix( 0.60, 0.92, y ), cc = rm; float cv = 0.0;
          float fold = 1.0 + ( 0.07 * sin( um * 46.0 + h2 * 9.0 ) + 0.045 * sin( um * 21.0 + h1 * 30.0 ) ) * fd;
          if ( h1 < 0.20 ) { cc = mix( vec3( 0.50, 0.50, 0.46 ), rm, 0.35 ) * fold; cv = 1.0; } // レースのカーテン
          else if ( h1 < 0.33 ) { cc = ( h2 < 0.35 ? vec3( 0.46, 0.38, 0.25 ) : h2 < 0.6 ? vec3( 0.30, 0.36, 0.28 ) : h2 < 0.8 ? vec3( 0.42, 0.26, 0.20 ) : vec3( 0.26, 0.31, 0.40 ) ) * fold; cv = 1.0; } // 厚いカーテン
          else if ( h1 < 0.42 ) { float gx = abs( fract( um / 0.28 ) - 0.5 ), gy = abs( fract( y * 5.0 ) - 0.5 ); cc = vec3( 0.58, 0.55, 0.46 ) * ( 1.0 - 0.28 * fd * max( smoothstep( 0.44, 0.49, gx ), smoothstep( 0.44, 0.49, gy ) ) ); cv = 1.0; } // 障子
          else if ( h1 < 0.66 ) { float ew = 0.16 + 0.16 * h2, sd = step( cu, ew ) + step( 0.55, h2 ) * step( 1.0 - ew, cu ); cv = min( 1.0, sd ); cc = mix( rm, ( h2 < 0.5 ? vec3( 0.48, 0.46, 0.38 ) : vec3( 0.40, 0.34, 0.24 ) ) * fold, cv ); } // 開けたカーテン
{ float ly = dot( cc, vec3( 0.3, 0.6, 0.1 ) ); cc = mix( cc, mix( vec3( ly ) * vec3( 0.98, 1.0, 1.0 ), cc, 0.55 ) * mix( 0.52, 0.30, smoothstep( 0.35, 1.0, y ) ), cv ); } /* v15.78f364 昼のカーテンや障子は、ガラスの奥・軒の影の中にある（日なたの壁より明るく、ともって見えた） */
/* 映りこみ：上は空、下は向かいの家並みの薄い影（四角い屋根の段。窓ごとに高さが違う） */
          float bx = um * 0.8 + id * 0.37, hz = 0.10 + 0.34 * wnH( vec2( floor( bx ), id ) ) + 0.16 * wnH( vec2( floor( bx * 2.3 ), id + 3.0 ) ), sk = smoothstep( hz - 0.03, hz + 0.05, y );
          vec3 rf = mix( vec3( 0.150, 0.165, 0.170 ), mix( vec3( 0.36, 0.42, 0.46 ), vec3( 0.24, 0.33, 0.43 ), clamp( y, 0.0, 1.0 ) ), sk );
          diffuseColor.rgb = mix( cc, rf, mix( 0.34, 0.14, cv ) * ( 0.7 + 0.6 * h2 ) ); }`); }; glass.customProgramCacheKey = () => 'win364'; }
    for (const m of new Set([terrG, landM, terr, forest, soil, rice, stub, hedge])) if (m && m.isMeshStandardMaterial) { const ob = m.onBeforeCompile, ck = m.customProgramCacheKey(); m.onBeforeCompile = (sh) => { ob(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', 'reflectedLight.directSpecular *= 0.3;\n#include <aomap_fragment>'); }; m.customProgramCacheKey = () => ck + 'ns'; } // v15.78f253 草・森・田の逆光のてりもおさえる
    return (matCache.rideVC = { blockM, steelP, steelL, terrG, snowG, landM, pond, trees, conc, stone, green, vc, grv, bal, asph, glass, metal, hedge, tileW, rice, stub, water, lit, red, crossM, lane, laneX, rail: matCache.railTop || mat('#9a968e'), terr, forest, soil, wallS, wallP, roofK, roofC, snow });
  };
  const SPR_AZE = ['#6f8443', '#788b48', '#667d3f', '#7d8a4e', '#70803f', '#74894a']; // v15.78f291 春、田の板のある範囲の地面は草の色（田の水の色が、線路ぎわやあぜの外の草地まで青白くしていた）
  const RIDE_COL = { paddy: ['#c9a646', '#bf9c3e', '#d1b052'], cut: ['#9c8a52', '#8f7f4c'], soil: ['#6e5236', '#7a5c3c'], grass: ['#6f7f50', '#66784a', '#7b8a55'], crop: '#4f7a3a', aze: '#7b8f52', road: '#55565a', gravel: '#8a8478', ballast: '#6b6255', sleeper: '#5b4636', pole: '#5b4a3a', wire: '#2a2a2a', concrete: '#a8a49a', trunk: '#5b4636', leaf: ['#35522e', '#3f5e33', '#2c4a2a'], haze: '#c4a24a' };
  let yamaGe = null; const yamaG = () => yamaGe || (yamaGe = new T.CylinderGeometry(0.1, 0.46, 0.34, 9, 1, true)); // 柱の根元に寄った雪
  let rmast = null; const RMAST = () => rmast || (rmast = window.__SW_MAST({ T, cache: {}, canvasTex }));
  const { miki, roundPole, TREE_PAINT, ridgeTex, cardAt, boatGeo, rockGeo, weed, slim, tree, cutSlope, carParts, carSnow, roadRibbon, poleWires, pondWater, precip } = window.__SW_SLOPE({ LIGHT: () => LIGHT(), T, G: (...a) => G(...a), box: (...a) => box(...a), cyl: (...a) => cyl(...a), sph: (...a) => sph(...a), rideMats: (...a) => rideMats(...a), rnd: () => rnd(), shade, season: () => SEASON, snowLat: () => SNOW_LAT, snowAmt: (...a) => snowAmt(...a), RIDE_COL, RIDE_CH }); // v15.78f90〜f92 斜面・道リボン・電柱電線・池の土手は station_walk3d_slope.js へ
  // v15.74z11 土地利用（昭和51年 国土数値情報）→ 車窓の帯の種類。0=データなし（今までの作り方）
  const LKIND = [null, 'paddy', 'field', 'orchard', 'orchard', 'grove', 'waste', 'town', 'village', 'open', 'open', 'water', 'water', 'waste', 'beach', 'sea', 'port', 'railyard'];
  // v15.74z13 車窓の地形：線路の左右を1枚のなめらかな起伏（標高データ＋ゆらぎ）にし、土地の色を頂点でぼかす
  const nzH = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const nz2 = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    return (nzH(xi, zi) * (1 - u) + nzH(xi + 1, zi) * u) * (1 - v) + (nzH(xi, zi + 1) * (1 - u) + nzH(xi + 1, zi + 1) * u) * v; };
  const fbm = (x, z) => nz2(x, z) * 0.5 + nz2(x * 2.03 + 17.1, z * 2.03 + 9.7) * 0.25 + nz2(x * 4.1 + 3.3, z * 4.1 + 41.9) * 0.125 + nz2(x * 8.3 + 71, z * 8.3 + 5) * 0.0625; // 0〜0.94
  const smo = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const landRows = (R, s) => { const L = R.landSegs; if (!L || !L.length) return null; let g = L[0]; for (const q of L) if (q.s0 <= s) g = q; const N = g.rows.length, f = (s - g.s0) / g.Dtot * N - 0.5;
    const k = Math.max(0, Math.min(N - 1, Math.floor(f))); return { a: g.rows[k], b: g.rows[Math.min(N - 1, k + 1)], t: Math.max(0, Math.min(1, f - k)), near: g.rows[Math.max(0, Math.min(N - 1, Math.round(f)))], st: g.Dtot / N, rows: g.rows, k }; };
  let LAND_PADDY = ['#b8a04e', '#a88f45', '#8f7f4c', '#c2a957', '#7f8a4c', '#9c8a4a'], LAND_FIELD = ['#6e5236', '#7a5c3c', '#5f7342', '#7b8a4c', '#8a6a48', '#6b7a40'];
  // v15.74k9 季節：時刻表は1981年10月なので「秋（実り・稲刈り）」がふつう。車内のボタンで 春（田植え）・夏（青田）・冬（雪）にもできる
  const SEASON_NAMES = { autumn: '1981年秋（10〜11月・実り・稲刈り）', winter: '1982年冬（1〜2月・雪）', spring: '1982年春（5月・田植えのころ）', summer: '1982年夏（7〜8月・青田）' }, SEASON_SHORT = { autumn: '81秋', winter: '82冬', spring: '82春', summer: '82夏' }, SEASON_ICON = { autumn: '🍂', winter: '❄', spring: '🌱', summer: '🌻' }, SEASON_KOUKEN = { autumn: '昭和56年10月', winter: '昭和57年1月', spring: '昭和57年5月', summer: '昭和57年7月' } /* v15.78f58 季節は1981年秋〜1982年夏の1年（ユーザーの方針） */, SEASON_ORDER = ['autumn', 'winter', 'spring', 'summer'];
  const SEASON_LAND = { spring: { paddy: ['#7b908c', '#879992', '#6c857c', '#8fa096', '#758a74', '#829589'], field: ['#6e5236', '#7a5c3c', '#6a7a44', '#7b8a4c', '#8a6a48', '#5f7342'], rc: ['#869b95', '#7b9088', '#8fa29b'], cut: 0 },
    summer: { paddy: ['#507c35', '#60893d', '#709646', '#577f39', '#688f42', '#5a823b'], field: ['#5f7342', '#6b7a40', '#4f7a3a', '#7b8a4c', '#6e5236', '#58783c'], rc: ['#4c7c34', '#5a873a', '#659040', '#518037', '#5f8b3d'], cut: 0 },
    autumn: { paddy: LAND_PADDY.slice(), field: LAND_FIELD.slice(), rc: null, cut: 0.45 },
    winter: { paddy: ['#857a64', '#7a705c', '#8e836b', '#7f7561', '#948972', '#766c5a'], field: ['#6e5236', '#7a5c3c', '#76664a', '#6b5a40', '#8a6a48', '#73603f'], rc: ['#8a7a58', '#94835e'], cut: 1 } };
  const WCUT = { k: ['#92866a', '#897f65', '#988b6c'], t: ['#857156', '#7a684f'] }; /* v15.78f443 冬の刈り田：雨と霜でさらされた灰色がかった切り株（k）と、起こした黒っぽい土の田（t）。秋の刈りあとの金色のままだった */
  let SEASON = 'autumn'; try { const v = localStorage.getItem('jnr1981_season'); if (SEASON_LAND[v]) SEASON = v; } catch (e) {}
  let SNOW_LON = 138; const wxNow = (clock) => { if (window.__WXF != null) return window.__WXF; // v15.78f56 その日・その土地の空模様（0 快晴・1 晴れ・2 くもり・3 どんより）。50kmほど・3時間ごとに変わる（いつも同じ雲の空だった）
    const la = SNOW_LAT, lo = SNOW_LON, rg = regionOf(la, lo), blk = Math.floor(((clock || 0) % 1440) / 180), h = Math.abs(Math.sin(Math.floor(la * 2) * 127.1 + Math.floor(lo * 2) * 311.7 + blk * 74.7) * 43758.5) % 1;
    const P = SEASON === 'winter' ? (rg === 'snow' || rg === 'hokkaido' ? [0, 0.1, 0.45] : [0.3, 0.75, 0.92]) : SEASON === 'summer' ? [0.15, 0.7, 0.9] : [0.2, 0.68, 0.9]; return h < P[0] ? 0 : h < P[1] ? 1 : h < P[2] ? 2 : 3; };
  let SNOW_LAT = 36; const snowLine = () => { const la = SNOW_LAT; return SEASON === 'winter' ? (yukiAt(SNOW_LAT, SNOW_LON) ? -400 : Math.max(350, 1550 - (la - 33) * 130)) : SEASON === 'spring' ? 2200 - (la - 35) * 150 : SEASON === 'autumn' ? 3300 - (la - 35) * 200 : 1e5; }; // v15.78f44 雪線（m）
  const setSeason = (v) => { if (!SEASON_LAND[v]) return; SEASON = v; LAND_PADDY = SEASON_LAND[v].paddy; LAND_FIELD = SEASON_LAND[v].field; try { localStorage.setItem('jnr1981_season', v); } catch (e) {} };
  setSeason(SEASON);
  const grassHex = (R, base) => { const sn = snowAmt(R, 0); if (sn > 0.5) return '#e8eef4'; return SEASON === 'winter' ? '#857c5c' : SEASON === 'autumn' ? '#6f7346' : SEASON === 'spring' ? '#6a8a3e' : base; }; // v15.78f59/f96 河川敷・堤防の草も季節で（冬の雪原に緑の帯が残っていた）
  const snAlt = (la, lo) => topoAt(la, lo).e - Math.max(350, 1550 - (la - 33) * 130), snowyAt = (la, lo) => yukiAt(la, lo) || snAlt(la, lo) > 75; /* v15.78f442 雪線は、遠い山と同じ高さに（野辺山のような高原も雪） */ const snH = { la: null, lo: null, y: false, a: 0 }, snAt = () => { if (snH.la !== SNOW_LAT || snH.lo !== SNOW_LON) { snH.la = SNOW_LAT; snH.lo = SNOW_LON; snH.y = yukiAt(SNOW_LAT, SNOW_LON); snH.a = snAlt(SNOW_LAT, SNOW_LON); } return snH; }, snowNow = () => SEASON === 'winter' && (snAt().y || snAt().a > 75); const snowAmt = (R, h) => { if (SEASON !== 'winter') return 0; const q = snAt(); return q.y ? (R.region === 'hokkaido' ? 1 : 0.9) : Math.max(0, Math.min(0.85, ((h || 0) + q.a) / 150)); }; // 雪国と東北の冬は雪、ほかは山の上だけ // v15.74k4 田（実り・刈り取り後・青田）と畑（土・作物）の区画の色
  const TCOL = { 0: '#6f7f50', 1: '#7b8a4c', 2: '#736a4a', 3: '#5f7342', 4: '#5f7342', 5: '#3c5632', 6: '#7f8a55', 7: '#85837a', 8: '#717c4c', 9: '#7f7d6c', 10: '#7e8a5a', 11: '#5c6b47', 12: '#66724c', 13: '#7f8a55', 14: '#c9bb96', 15: '#5a625a', 16: '#77705f', 17: '#756a5c', 18: '#8f7a62' };
  const TCC = new Map(); const tcol = (hex) => { let c = TCC.get(hex); if (!c) { c = new T.Color(); c.set(hex); TCC.set(hex, c); } return c; };
  const rideChunk = (i, R) => { CAR_R = R;
    const M = rideMats(), G = new T.Group(), x0 = i * RIDE_CH, cx = x0 + RIDE_CH / 2, zc = R.zc, V = R.view;
    let g = null; // v15.74y 曲がった線路：10mごとの線路と、区画ごとの景色を、線路の形にそって置く
    const piece = (cu, fn) => { const f = R.F(cu), pg = new T.Group(), sg = new T.Group(); pg.position.set(f.x, 0, f.z); pg.rotation.y = f.phi; sg.position.set(-cu, 0, -zc); pg.add(sg); G.add(pg); g = sg; fn(); };
    RVU.value = snowAmt(R, 0); if (iceBox()) RVU.value = 2; srnd = ((R.seed * 31 + i * 7919) % 2147483000 + 2147483000) % 2147483000 + 1; rnd(); rnd();
    const vb = (w, h, d, x, y, z, col, cast) => { const m = box(g, w, h, d, x, y, z, M.vc); m.userData.col = col; m.receiveShadow = true; m.castShadow = !!cast; return m; };
    const vbS = (w, h, d, x, y, z, col) => { const m = vb(w, h, d, x, y, z, col); m.material = M.soil; return m; };
    const vbG = (w, h, d, x, y, z, col) => { const m = vb(w, h, d, x, y, z, col); m.material = snowAmt(R, 0) > 0.5 ? M.snow : M.terr; return m; }; // v15.78f123 土手・河川敷は草の絵で（一色の板に見えた）
    const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
    const stD = Math.abs(cx - R.stX);
    const inStation = stD < 260, trackOK = (x) => Math.abs(x - R.stX) > 132;
    const pd = R.platX && R.platX.length ? Math.min(...R.platX.map((x) => Math.abs(cx - x))) : 1e9; // v15.74z10 途中の小駅のホーム
    const arr = (R.arriveX != null && Math.abs(cx - R.arriveX) < 120) || pd < 120;
    // v15.74z8 都心（東京・大阪の中心など）は高架：線路の高さはそのままで、まわりの土地を EL だけ下げ、高架橋を足す。駅の近くは少しずつ
    // v15.74z11 本物の土地（この区画の線路の所の100mの行）。ないときは今までどおり
    const sOf = (u) => (u - R.uDep) * (R.dir || 1), row = landRowAt(R, sOf(cx)), rowP = landRowAt(R, sOf(cx - RIDE_CH * (R.dir || 1)));
    const tun = !!(row && row[7] === 1 && !inStation && !arr); (R.tunC || (R.tunC = {}))[i] = tun; // v15.78f273 暗さと窓の映りこみは、本当にトンネルを作った区画だけで
    const wetRow = row && (row[0] === 11 || row[0] === 12);
    const brg = !!(row && row[7] === 2 && !inStation && !arr); // v15.74z12 鉄橋（OpenStreetMap の位置）：まわりを下げ、鋼の桁と橋脚
    const wetNear = () => { for (const k of [-1, 1]) for (let j = k; Math.abs(j) < 40; j += k) { const q = landRowAt(R, sOf(cx + j * RIDE_CH)); if (!q || q[7] !== 2) break; if (q[0] === 11 || q[0] === 12) return true; } return false; }; // v15.78f124 1つの鉄橋の下は同じ深さに（区画ごとに6mと8mが混じり、川の水面が段になった）
    let EL = tun ? 0 : brg ? ((R.showK && R.showK.elAt(sOf(cx))) || (wetRow || wetNear() ? 6 : 8)) : (R.via81 ? viaAt(R, sOf(cx)) : R.elev) ? 7 * Math.max(0, Math.min(1, (Math.min(stD, pd, R.arriveX != null ? Math.abs(cx - R.arriveX) : 1e9) - 240) / 160)) : 0;
    const rndRiver = !row && rnd() < 0.06, rx = x0 + 12 + rnd() * 26;
    const isRiver = !inStation && !arr && !EL && !tun && rndRiver; // データのある所の川の鉄橋は brg（OpenStreetMap）
    const wild = row && row[1] === 5 && row[4] === 5;
    const sA0 = sOf(x0), sB0 = sOf(x0 + RIDE_CH), sLo = Math.min(sA0, sB0), sHi = Math.max(sA0, sB0), hasRd = !!(row && row.length > 26 && row[26] !== 255); // v15.74k8 道のデータがある所は本物の踏切・跨線橋だけ
    const xq = hasRd && R.xings ? R.xings.filter((q) => q.s >= sLo && q.s < sHi) : [], realL = xq.find((q) => q.kind === 'L'), realO = xq.find((q) => q.kind === 'O');
    const wallB = [];
    const isCross0 = hasRd ? !!realL && !inStation && !isRiver && !EL && !tun : !inStation && !isRiver && !EL && !tun && !wild && rnd() < (R.urban ? 0.22 : 0.12), crx = realL ? Math.max(x0 + 3, Math.min(x0 + RIDE_CH - 3, R.uDep + realL.s * (R.dir || 1))) : x0 + 6 + rnd() * 38;
    const isCross = isCross0 && !(R.via81 && viaAt(R, sOf(cx))) /* v15.78f158 高架の区間には、駅のそばでも踏切を作らない（桜木町） */ && !(R.platX && R.platX.some((x) => Math.abs(x - crx) < 84)) /* v15.78f165 何本も側線のならぶ広いヤードを、踏切の道は横切らない */ && !(!R.show && [true, false].some((q) => { const y = FRT.at(R, sOf(crx), q); return y && y.w > 22; })); // v15.78f141 ホームの中に踏切の警報機を立てない（七飯）
    const solid = isRiver ? [[x0, rx - 12], [rx + 12, x0 + RIDE_CH]] : [[x0, x0 + RIDE_CH]];
    const elecH = R.elecSegs && R.elecSegs.length ? (R.elecSegs.filter((q) => q.a <= sOf(cx) + 1).pop() || R.elecSegs[0]).e : R.elec; // v15.74k9 電化・非電化は区間ごと（両端の駅に電車が来るか）
    const nTr = row && row.length > 30 && row[30] !== 255 && row[30] > 0 ? row[30] : 0, dbl = nTr ? nTr >= 2 : R.double; // v15.74k9 単線・複線は本物（OSM の線路の本数）、なければ駅の大きさから
    const tz = [zc].concat(dbl ? [zc + R.dz2] : []);
    // v15.74z13 地形（区画の線路の形にそって、左右それぞれ 5m×21段の起伏メッシュ）
    // v15.78f135 本物の水面の形がなく、土地データの100mますだけが川の所にも、同じ仕組みの川を作る（まっすぐな板の水面とベージュのふち・緑の堤防の板が、水路のように見えていた）。行ごとに [右の距離, 右の幅, 左の距離, 左の幅]（m）
    const synRow = (r) => { if (R.show || r.length < 43) return null; let M0 = R._synW; if (!M0) { M0 = R._synW = new Map(); const LB = [0, 26, 72, 150];
        for (const sg of R.landSegs || []) { const N = sg.rows.length, nb = (k) => { const q = sg.rows[k]; return !q || q[7] === 2; };
          for (const rs of [true, false]) { const jA = rs ? 4 : 1, wj = rs ? 41 : 39, b0 = rs ? 19 : 12, raw = sg.rows.map((q, k) => { if (nb(k)) return null; if (q[wj]) { /* 本物の水面：川の土地が2ます（100m）以上なら、幅10mの筋でなく28mの川に。線路の側へ広げる */ let n = 0; for (let j = 0; j < 3; j++) n += q[jA + j] === 12 ? 1 : 0; const w = q[wj + 1] * 5, w2 = q[wj + 1] > 0 && n >= 2 ? Math.max(w, 28) : w, d = q[wj] * 5, d2 = Math.max(Math.min(d, 16), d - (w2 - w) * 0.75); return [d2 + w2 / 2, w2, 1, n ? 1 : 0]; } if (q[7] === 1 || nb(k - 1) || nb(k + 1)) return null; /* v15.78f239 トンネルの行でも、本物の水面のデータは使う */ let ja = 0; while (ja < 3 && q[jA + ja] !== 12) ja++; if (ja === 3) return null; let jb = ja; while (jb < 2 && q[jA + jb + 1] === 12) jb++; const w = Math.min((LB[jb + 1] - LB[ja]) * 0.4, 26), c = 6 + (LB[ja] + LB[jb + 1]) / 2; let i = 0; while (i < 6 && DEM_OFF[i] < c) i++; if (q[b0 + i] === 255 || demH(q[b0 + i]) > 7) return null; return [c, w, 0]; });
            raw.forEach((v, k) => { if (!v) return; let c = 0, w = 0, n = 0; const rg = v[2] ? 1 : 3; for (let j = -rg; j <= rg; j++) { const q = raw[k + j]; if (!q || (v[2] && (!q[2] || Math.abs(q[0] - v[0]) > 60))) continue; const f = v[2] ? 2 - Math.abs(j) : 4 - Math.abs(j); c += q[0] * f; w += q[1] * f; n += f; } const q = sg.rows[k], o = M0.get(q) || [0, 0, 0, 0, 0, 0]; o[rs ? 4 : 5] = v[3] || 0; w /= n; o[rs ? 0 : 2] = Math.max(9, c / n - w / 2); o[rs ? 1 : 3] = w; M0.set(q, o); }); } } } return M0.get(r) || null; };
    const shM = [new Map(), new Map()], sideH = (u, s) => { const m = shM[s > 0 ? 1 : 0]; let r = m.get(u); if (r === undefined) m.set(u, r = sideH0(u, s)); return r; }; // v15.78f151 同じ所を何度も数えない（区画の中だけの覚え）
    // v15.78f165 貨物ヤードの土地：駅のホームの前後は、ホームと駅前にまかせる
    const ydDp = (u) => Math.min(Math.abs(u - R.stX), R.arriveX != null ? Math.abs(u - R.arriveX) : 1e9, ...(R.platX || []).map((x) => Math.abs(x - u))), ydSkip = (u) => ydDp(u) < 142, ydAt = (u, s) => { if (R.show || tun || brg || EL) return null; const e = ydDp(u); if (e < 122) return null; const y = FRT.at(R, sOf(u), s === (R.dir || 1)); if (y && e < 162) y.b *= (e - 122) / 40; return y; };
    // 並ぶ道と川の、前後の行からならした生の値（5m単位）
    const roAt = (q, rs) => { const roOf = (r) => (r.length > 26 && r[26] !== 255 && r[rs ? 28 : 26] > 0 && r[rs ? 28 : 26] < 30 && r[rs ? 29 : 27] > 0 ? r[rs ? 28 : 26] : 0), roFx = (r, k) => { const v = roOf(r), y0 = q.rows[k - 1], y1 = q.rows[k + 1]; if (R.show || !y0 || !y1) return v; const p = roOf(y0), n = roOf(y1); return p && n && Math.abs(p - n) < 4 && (!v || (Math.abs(v - p) > 7 && Math.abs(v - n) > 7 && (v > p) === (v > n))) ? (p + n) / 2 : v; } /* v15.78f284 1行だけ遠くの別の道を拾っている（または抜けている）所は、前後の行の道をつなぐ。道が100m先まで飛び出して戻り、川岸もつられて大きく折れていた（荘原） */, rA = roFx(q.a, q.k), rB = roFx(q.b, Math.min(q.rows.length - 1, q.k + 1)), ro = rA && rB ? rA + (rB - rA) * smo(q.t) : rA ? rA + 15 * q.t * q.t : rB ? rB + 15 * (1 - q.t) * (1 - q.t) : 0; return { rA, rB, ro }; };
    const wtAt = (q, rs) => { const wj = rs ? 41 : 39, yA = synRow(q.a), yB = synRow(q.b), yj = rs ? 0 : 2, wA = yA && yA[yj] ? yA[yj] / 5 : q.a.length > 42 ? q.a[wj] : 0, wB = yB && yB[yj] ? yB[yj] / 5 : q.b.length > 42 ? q.b[wj] : 0, wqA = yA && yA[yj] ? yA[yj + 1] / 5 : q.a.length > 42 ? q.a[wj + 1] : 0, wqB = yB && yB[yj] ? yB[yj + 1] / 5 : q.b.length > 42 ? q.b[wj + 1] : 0, syn = !!((yA && yA[yj]) || (yB && yB[yj])), kw = (yA ? yA[rs ? 4 : 5] : 0) * (1 - q.t) + (yB ? yB[rs ? 4 : 5] : 0) * q.t, f1 = wA ? q.t : 1 - q.t; let wd = wA && wB ? wA + (wB - wA) * q.t : wA || wB, bend = 0, ww = wA && wB ? wqA + (wqB - wqA) * q.t : (wA ? wqA * (1 - smo((q.t - 0.2) / 0.5)) : wqB * smo((q.t - 0.3) / 0.5)) /* v15.78f120 片方の行だけの水面は、先を細く */;
      if (!R.show && !wA !== !wB) { const wq = wA ? wqA : wqB, o = rs ? 39 : 41, r = wA ? q.b : q.a, yO = synRow(r), op = yO && yO[rs ? 2 : 0] ? yO[rs ? 2 : 0] / 5 : r.length > 42 ? r[o] : 0, rQ = roAt(q, rs), ro = wA ? rQ.rA : rQ.rB /* v15.78f440 道が川より遠いかどうかは、水のある行で見る（とちゅうで道が遠ざかると、そこで川がぷつりと切れていた：高山） */, c = r[(rs ? 4 : 1) + 2]; let bad = false; for (let j = -3; j <= 4 && !bad; j++) { const y = q.rows[q.k + j]; bad = !!y && (y[7] === 2 || (y[7] === 1 && (j === 0 || j === 1))); } /* 鉄橋の近くの川は、橋をくぐる方へ曲がるので、奥へはのばさない（2本に分かれて丘を上って見えた：名寄） */ if (wd >= 5 && wq > 0.8 && !(op && op < 12) && !(ro && ro > wd) && !bad && c !== 7) { bend = 30 * f1 * f1; wd += bend; ww = wq * (1 - smo((f1 - 0.72) / 0.28)); } } // v15.78f275 川は途中で終わらず、曲がって遠ざかる（1970年代の空中写真：会津坂下・名寄）。前は同じ距離のまま細くなり、三角にとがって消えていた
      if (!R.show && wA && wB) { // v15.78f284 川岸の線は、データの行（約100mおき）の所でかくんと折れていた→前後の行も見て、なめらかな曲線に（行きすぎないように傾きをおさえる）
        const vl = (j, k) => { const y = q.rows[q.k + j]; if (!y) return 0; const o = synRow(y); return o && o[yj] ? o[yj + k] / 5 : y.length > 42 ? y[wj + k] : 0; }, pP = vl(-1, 0), pN = vl(2, 0), t = q.t, h1 = t * t * (3 - 2 * t), h2 = t * (1 - t) * (1 - t), h3 = -t * t * (1 - t), tg = (a, b) => (a * b > 0 ? 2 * a * b / (a + b) : 0);
        const cv3 = (P0, A, B, N) => A + (B - A) * h1 + (pP ? tg(A - P0, B - A) : 0) * h2 + (pN ? tg(B - A, N - B) : 0) * h3; wd = cv3(pP, wA, wB, pN); ww = cv3(pP ? vl(-1, 1) : 0, wqA, wqB, pN ? vl(2, 1) : 0); }
      return { syn, kw, wd, ww, bend }; };
    // v15.78f238 川の中へ入ったまま、向こう岸に着かずに消える道（橋のとちゅうでデータの帯の外へ出る道）。川に出ている間は道を置かない（道の下に陸を作っていたので、三角の土手が川へ突き出していた：鶯巣）
    const rvInM = new Map(), rvIn = (k, s) => { const key = k * 4 + s; let v = rvInM.get(key); if (v !== undefined) return v; v = 9; const q = landRows(R, sOf(k * 10)); if (q) { const rs = s === (R.dir || 1), o = roAt(q, rs).ro, w = wtAt(q, rs); if (o && w.syn && w.wd && w.ww > 0.4) { const d = o * 5, a = Math.max(9, w.wd * 5), b = a + w.ww * 5; v = d + 9 < a ? 0 : d - 9 > b ? 1 : 5; } else if (o) v = 0; } rvInM.set(key, v); return v; }; // 0＝こちらの岸 1＝向こう岸 5＝川の中 9＝道がない
    const rdGoneM = new Map(), rdGone = (u, s) => { const k = Math.round(u / 10), key = k * 4 + s; let v = rdGoneM.get(key); if (v !== undefined) return v; v = false; if (rvIn(k, s) === 5) { let a = k, b = k; while (k - a < 40 && rvIn(a, s) === 5) a--; while (b - k < 40 && rvIn(b, s) === 5) b++; v = rvIn(a, s) === 9 || rvIn(b, s) === 9; for (let j = a + 1; j < b; j++) rdGoneM.set(j * 4 + s, v); } rdGoneM.set(key, v); return v; };
    const demPx = (sh, dd) => { const Y = sh.dem, O = DEM_OFF; if (dd < 10) return 0; if (dd < O[0]) return Y[0] * smo((dd - 10) / (O[0] - 10)); if (dd >= O[6]) return Y[6] + (Y[6] - Y[5]) * Math.min(0.5, (dd - O[6]) / (O[6] - O[5])); let i = 0; while (dd >= O[i + 1]) i++; let t = (dd - O[i]) / (O[i + 1] - O[i]); const r = Y[i + 1] - Y[i], g = r / (O[i + 1] - O[i]), gN = i < 5 ? (Y[i + 2] - Y[i + 1]) / (O[i + 2] - O[i + 1]) : 0; if (r > 12 && g > 0.22 && gN < g * 0.4) t = 1 - Math.pow(1 - t, 2.2); /* v15.78f31 崖の上が平らな所（海岸段丘など）は下で急に、上でゆるく（なだらかな草の坂に見えた） */ return Y[i] + r * t; };
    // v15.78f285 川をわたった先で、地図の道が急な山へまっすぐ上る所（標高が粗く、坂が15%をこえる）：その先の道は使わず、橋のはしから山すそにそう道にかえる（橋が山にぶつかって終わって見えた：飛騨金山）
    const rdUpM = new Map(), rdUp = (u, s) => { if (R.show || !HASHI) return false; const k = Math.round(u / 10), key = k * 4 + s; let v = rdUpM.get(key); if (v !== undefined) return v; v = false;
      if (rvIn(k, s) === 1) for (const e of [-1, 1]) { let a = 0; while (a < 12 && rvIn(k - e * a, s) === 1) a++; if (a >= 12 || rvIn(k - e * a, s) !== 5) continue; const k0 = k - e * (a - 1), hd = (j) => { const q = landRows(R, sOf((k0 + e * j) * 10)); if (!q || rvIn(k0 + e * j, s) !== 1) return null; const rs = s === (R.dir || 1), b0 = rs ? 19 : 12; if (!(q.a.length > 12 && q.a[b0] !== 255 && q.b[b0] !== 255)) return null; const d = roAt(q, rs).ro * 5; return [d, demPx({ dem: DEM_OFF.map((_, i) => demH(q.a[b0 + i]) * (1 - q.t) + demH(q.b[b0 + i]) * q.t) }, d)]; };
        for (let j = 0; j < 7 && !v; j++) { const A = hd(j), B = hd(j + 2); if (!A || !B) break; if ((B[1] - A[1]) / Math.hypot(20, B[0] - A[0]) > 0.15 && B[1] > 5) v = true; } }
      rdUpM.set(key, v); return v; };
    const sideH0 = (u, s) => { const q = landRows(R, sOf(u)); if (!q) return null; const rs = s === (R.dir || 1), L = (k) => ((q.a[k] + (q.b[k] - q.a[k]) * q.t) - 3) * 20;
      const b0 = rs ? 19 : 12, dem = q.a.length > 12 && q.a[b0] !== 255 && q.b[b0] !== 255 ? DEM_OFF.map((_, i) => demH(q.a[b0 + i]) * (1 - q.t) + demH(q.b[b0 + i]) * q.t) : null;
      if (dem) { const fr = Math.max(dem[2], dem[3]) + 2; for (let i = 0; i < 2; i++) if (dem[i] > fr && dem[i] > 3) dem[i] = fr + (dem[i] - fr) * 0.25; } // v15.78f60 線路のすぐ横だけが高い所（その先は低い）は、30m標高にふくまれる木や家の高さとみて低く（平らな町や田の中で、窓の前に草の丘がそびえていた）
      // v15.78f118 並ぶ道までの距離は前後の行でなめらかに。片方の行にしか道がない時は、道が線路から離れていく形に（区画の中で地面の棚と道の位置がずれ、道がぷつりと切れていた）
      const { rA, rB, ro } = roAt(q, rs), rc = ro ? (rA && (!rB || q.t < 0.5) ? q.a : q.b)[rs ? 29 : 27] : 0, rw = rc >= 3 ? 8.5 : rc === 2 ? 6.5 : 4.2, no = dbl && Math.sign(R.dz2) === s ? 8.5 : 5.5; // v15.74k8 並ぶ道（線路からの距離 d・幅 w・種類 c）
      const road = ro > 0 && rc > 0 && !(!R.show && rdGone(u, s)) ? { d: Math.max(no + rw / 2 + 4.5, ro * 5), w: rw, c: rc, m: Math.min(2, Math.hypot(1, rA && rB ? (rB - rA) * 0.3 * q.t * (1 - q.t) : 1.5 * (rA ? q.t : 1 - q.t))) /* 道のななめ具合 */ } : null;
      const shOf = (r) => { for (let j = 0; j < 3; j++) { const v = r[(rs ? 4 : 1) + j]; if (v === 14 || v === 15) return j === 2 && r.length > 46 && r[rs ? 46 : 45] && r[rs ? 5 : 2] === 11 ? 100 /* v15.78f330 高速道路のすぐ先から湖 */ : [12, 90, 175][j]; } return null; }, oD = R.show ? 0 : seaDist(q, rs), oc0 = oD > 0 && oD < 440, kB = Math.min(q.rows.length - 1, q.k + 1), cA = R.show ? null : coRow(q.rows, q.k, rs), cB = R.show ? null : coRow(q.rows, kB, rs), sA = (cA ? cA.a : shOf(q.a)) ?? (oc0 && seaD(q.a, rs) ? seaD(q.a, rs) - 15 : null), sB = (cB ? cB.a : shOf(q.b)) ?? (oc0 && seaD(q.b, rs) ? seaD(q.b, rs) - 15 : null), ow = (shOf(q.a) != null ? 1 - q.t : 0) + (shOf(q.b) != null ? q.t : 0), oc = oc0 && (shOf(q.a) == null || shOf(q.b) == null), shore1 = oc && shOf(q.a) == null && shOf(q.b) == null ? Math.max(40, oD - 15) : (sA == null || sB == null) && (sA != null || sB != null) && !R.show ? (sA ?? 470) + ((sB ?? 470) - (sA ?? 470)) * q.t : sA == null ? sB : sB == null ? sA : cA && cB ? (() => { const P = q.k > 0 && coRow(q.rows, q.k - 1, rs), N = coRow(q.rows, q.k + 2, rs), t = q.t, d = sB - sA, tg = (a, b) => (a * b > 0 ? 2 * a * b / (a + b) : 0); return sA + d * t * t * (3 - 2 * t) + (P ? tg(sA - P.a, d) : 0) * t * (1 - t) * (1 - t) - (N ? tg(d, N.a - sB) : 0) * t * t * (1 - t) + Math.min(6, Math.max(0, Math.min(sA, sB) - 24) * 0.12) * (fbm(sOf(u) / 34 + 7, s * 5.3) - 0.47) * 2; })() /* v15.78f416 前後の行も見て、なめらかな曲線に */ : sA + (sB - sA) * q.t, dg = !R.show && (sA == null) !== (sB == null); /* v15.78f116 海が終わる行へは波打ちぎわを沖へななめに（線路と直角に切れた角ばった岸になっていた） */ /* v15.78f114 土地の帯（250mまで）に海がなくても、本物の海岸線が440m以内なら海にする（300〜470m先の海の9割が陸だった） */ // v15.78f3 海までの距離は前後の行でなめらかに（区画の境に崖ができていた）
      const cc = [q.near[rs ? 4 : 1], q.near[rs ? 5 : 2], q.near[rs ? 6 : 3]], pq = (r) => { const j = rs ? 4 : 1; return r[j] === 16 || r[j + 1] === 16 || r[j + 2] === 16; }, bwOf = (r) => { if (pq(r)) return 0; /* v15.78f160 港は砂浜なし */ for (let j = 0; j < 3; j++) { const v = r[(rs ? 4 : 1) + j]; if (v === 14) return 45; if (v === 15) return 0; } return 45; }, bw1 = R.show ? null : (cA ? cA.b : oc && shOf(q.a) == null && !pq(q.a) ? 15 : bwOf(q.a)) * (1 - q.t) + (cB ? cB.b : oc && shOf(q.b) == null && !pq(q.b) ? 15 : bwOf(q.b)) * q.t; /* v15.78f23 砂浜は45mまで、その先は海（柿崎などで470mの砂原になっていた）。浜の幅も前後の行でなめらかに（浜の端が四角く切れていた） */
      const jA = rs ? 4 : 1, cp = [0, 1, 2].map((j) => (CANOPY[q.a[jA + j]] || 0) * (1 - q.t) + (CANOPY[q.b[jA + j]] || 0) * q.t), fw = [0, 1, 2].map((j) => (q.a[jA + j] === 5 ? 1 - q.t : 0) + (q.b[jA + j] === 5 ? q.t : 0)); /* v15.78f67 木の高さを引く量と森のこずえの盛り上げを前後の行でなめらかに（森と川・田の境で線路と直角の土の壁ができていた） */
      const { syn, kw, wd, ww, bend } = wtAt(q, rs), lake = !R.show && !!(q.a[rs ? 46 : 45] || q.b[rs ? 46 : 45]); let wt = wd && ww > 0.4 ? (() => { let d = Math.max(9, wd * 5), w = ww * 5; if (syn) { const e = d + w, A = Math.min(9, w * 0.45); d += (fbm(u / 41 + 2, s * 7.7) - 0.5) * 2 * A; w = e + (fbm(u / 53 + 31, s * 5.1) - 0.5) * 2.4 * A - d; d = Math.max(11 + 3.4 * fbm(u / 19 + 3, s * 2.9), d); if (road) { const h = road.w / 2 * road.m + 7, rv = (t) => roAt({ ...q, t: Math.max(0, Math.min(1, t)) }, rs).ro, kx = R.show ? 1 : 1 - smo((Math.abs(rv(q.t + 0.05) - rv(q.t - 0.05)) * 50 / q.st - 0.35) / 0.4); /* v15.78f284 川をななめにわたる道は、橋にまかせて岸を動かさない */ if (road.d < d + w / 2) d += Math.max(0, road.d + h - d) * kx; else w += Math.min(0, road.d - h - d - w) * kx; } if (w < 3) return null; } else if (!R.show && w > 5 && d > 13) { const A = Math.min(7, w * 0.16, (d - 11) * 0.5), S = sOf(u), w1 = (fbm(S / 47 + 5, s * 3.3) - 0.47) * 2.2 * A + (fbm(S / 15 + 9, s * 6.1) - 0.47) * 0.7 * A, w2 = (fbm(S / 58 + 71, s * 4.9) - 0.47) * 2.4 * A, near = (x) => road && Math.abs(road.d - x) < road.w / 2 * road.m + 8 + A; const sat = smo((d + w - 236) / 26) * smo((w - 50) / 60), lob = sat > 0 ? 0.68 * smo((fbm(S / 128 + 23, s * 2.7) - 0.28) / 0.42) + 0.32 * smo((fbm(S / 37 + 51, s * 8.3) - 0.25) / 0.45) : 0; /* v15.78f440 土地データは線路から270mまでしかなく、広い川や湖の向こう岸がそこで一直線に切れていた。入り江と出っぱりのある岸に */ const e = d + w - sat * lob * w * 0.44 + (near(d + w) ? 0 : w2); if (!near(d)) d += w1 + (bend ? (fbm(S / 26 + 13, s * 7.1) - 0.47) * Math.min(26, bend * 5 * 0.45) : 0); if (bend && road && road.d + road.w / 2 * road.m + 7 > d) d = Math.min(e - 3, road.d + road.w / 2 * road.m + 7); w = Math.max(3, e - d); } /* v15.78f275 本物の川の岸も、定規の直線でなくゆるくくねらせる */ return { d, w, kw, bend: bend * 5, u0: bend ? u + (q.a.length > 42 && (q.a[rs ? 41 : 39] || (synRow(q.a) || [])[rs ? 0 : 2]) ? -q.t : 1 - q.t) * q.st * (R.dir || 1) : null }; })() : null; /* v15.78f135 作った川は岸をくねらせ、並ぶ道をさける */ // v15.78f102 川・湖の水面（前後の行でなめらかに）
      let shore = shore1; if (lake && wt && shore != null && (wt.d + wt.w > shore - 60 || wt.w > 40 || wt.d > 60)) { if (wt.d < shore) shore += (wt.d - shore) * smo(wt.w / 45) * (1 - (q.a[rs ? 46 : 45] ? 0 : 1 - q.t) - (q.b[rs ? 46 : 45] ? 0 : q.t)); wt = null; } /* v15.78f330 湖の岸は、地図の水面の線に（川としては描かない） */
      const rdE = road && shore != null ? road.d + road.w / 2 : 0, shR = rdE && !R.show && rdE > shore - 8 && rdE < shore + 45 ? rdE + 8 : shore, bw = bw1 && shR > shore ? Math.max(Math.min(4, bw1), shore + bw1 - shR) : bw1; /* v15.78f416 道で浜の始まりを沖へ寄せても、波打ちぎわは動かさない（岸がぎざぎざになった：下灘） */ // v15.78f118 海ぎわの本物の道は、岸を道の外がわへ寄せて残す（道が浜の上でぷつりと切れていた）
      const port = !R.show && shR != null && PORT.portAt(R, sOf(u)) >= 0; const yd = ydAt(u, s); if (yd) { if (shR != null) yd.b = Math.min(yd.b, shR - 14); if (yd.b < 14) yd.b = 0; } const ydB = yd && yd.b > 0 ? yd.b : 0; /* v15.78f165 貨物ヤード */ if (ydB && wt) wt.d = Math.max(wt.d, ydB + 10); if (ydB && road) road.d = Math.max(road.d, ydB + road.w / 2 + 2.5); if (road && wt && road.d > wt.d + wt.w - 3 && (rdUp(u, s) || rdUp(u - 15, s) || rdUp(u + 15, s))) road.nf = 1; /* v15.78f285 橋の先の石積みの所は、土を盛らない（とがった緑の山が石積みから突き出た） */ const alS = !!(cA && cB) || !R.show && shR != null && [q.a, q.b].every((r) => { const v = [0, 1, 2].map((j) => r[(rs ? 4 : 1) + j]), k = v.findIndex((x) => x === 14 || x === 15); return k >= 0 && v.slice(k).every((x) => x === 14 || x === 15); }); /* v15.78f414 前後の行とも、岸から先がずっと海 */ const fr = R.show || shR == null || port || lake ? 0 : Math.max(0, Math.min(13 - bw, shR - 36, rdE && rdE < shR ? shR - rdE - 1.5 : 99)); /* 砂浜のない岸も、草がそのまま海に落ちず、せまい浜で終わる */ return { lake, alS, fr, yd: ydB ? yd : null, port, wt, oc, ow, dg, h1: L(rs ? 10 : 8), h2: L(rs ? 11 : 9), c: cc, cp, fw, bw: port ? 0 : bw, tun: q.near[7] === 1, dem, road: road && ((shR != null && road.d + road.w / 2 > shR - 4) || (rdUp(u, s) && (!wt || road.d > wt.d + wt.w + 9))) ? null : road, shore: shR }; }; // v15.78f18 海の上に道を置かない（笠島で国道が海の上の堤に見えた）
    const hsMemo = new Map(), hsLast = {}, hsNat = (u, s2) => { const k = s2 * 1e6 + Math.round(u / 8); let v = hsMemo.get(k); if (v == null) { const n = seaNat(R, sOf(Math.round(u / 8) * 8), s2); v = n && n.hs != null ? n.hs : (hsLast[s2] != null ? hsLast[s2] : 0); hsLast[s2] = v; hsMemo.set(k, v); } return v; }; /* v15.78f59d 海の高さが分からない所は前の値（0 にすると海面が段になった） */ // 区画の中は8mごとに覚えておく（頂点ごとに数えると重い）
    const hsSm = (u, s2) => { let t = 0; for (let d = -96; d <= 96; d += 32) t += hsNat(u + d, s2); return t / 7; }, hsOf = (u, s2) => (R.show ? R.show.hsAt(sOf(u), s2) : hsSm(u, s2)); /* v15.78f59d 海の高さを前後200mでならす（区画の境で海面が2m段になった） */
    const clsAt = (sh, d) => { if (!sh) return 0; const v = clsAt0(sh, d); return sh.yd && d >= sh.yd.a - 4.5 && d <= sh.yd.b ? (sh.yd.lg && d >= sh.yd.lg.a - 4 && d <= sh.yd.lg.b + 2 ? 18 : 17) /* v15.78f193 貯木場の土 */ : v === 14 && sh.port ? 16 : v; }, clsAt0 = (sh, d) => { const c = sh.c[d < 90 ? 0 : d < 175 ? 1 : 2]; if (sh.oc || sh.dg || sh.alS /* 岸の線は前後の行でなめらかに。土地のますの境で、岸が100m飛んでいた */ || (sh.lake && sh.shore != null)) return d >= sh.shore + sh.bw ? 15 : d >= sh.shore - (sh.fr || 0) ? 14 : c === 14 || c === 15 ? 0 : c; return (c === 14 || c === 15) && sh.bw != null && sh.shore != null ? (d < sh.shore + sh.bw ? 14 : 15) : c; };
    const nbF = (k, f) => { const q = landRowAt(R, sOf(cx + k * RIDE_CH)); return !!(q && q[7] === f); };
    const elU = (u) => { if (tun) return 0; if (brg) { const tw = Math.max(14, EL * 0.9), a = nbF(-1, 2) ? 1 : smo((u - x0) / tw), b = nbF(1, 2) ? 1 : smo((x0 + RIDE_CH - u) / tw); return EL * Math.min(a, b); }
      if (!EL) return 0; const eK = (k) => { const c2 = cx + k * RIDE_CH, q = landRowAt(R, sOf(c2)); return !(q && (q[7] === 1 || q[7] === 2)) && !!(R.via81 ? viaAt(R, sOf(c2)) : R.elev); }, eg = Math.min(eK(-1) ? 1 : smo((u - x0) / 40), eK(1) ? 1 : smo((x0 + RIDE_CH - u) / 40)); /* v15.78f148 高架かどうかを、柵や家と同じ場所ごとの表で決める（地面だけ路線全体の印で7m下がり、家や柵が宙に浮いていた：十条・板橋）。高架の端は築堤で下りる */ const pdu = R.platX && R.platX.length ? Math.min(...R.platX.map((x) => Math.abs(u - x))) : 1e9; return eg * 7 * Math.max(0, Math.min(1, (Math.min(Math.abs(u - R.stX), pdu, R.arriveX != null ? Math.abs(u - R.arriveX) : 1e9) - 240) / 160)); };
    const brRun = brg ? (() => { let b = 0, f = 0; while (b < 40 && nbF(-b - 1, 2)) b++; while (f < 40 && nbF(f + 1, 2)) f++; let w = 0; for (let k = -b; k <= f; k++) { const q = landRowAt(R, sOf(cx + k * RIDE_CH)); if (q && (q[0] === 11 || q[0] === 12)) w++; } return { n: b + f + 1, b, f, river: w >= 2 && b + f + 1 >= 3, col: ['#6f777b', '#4f6b5c', '#7b3d2e', '#8c9189'][(Math.abs(Math.round(sOf(x0 - b * RIDE_CH) / 50)) * 7) % 4] }; })() : null; // v15.78f15 鉄橋の長さ（150m以上は下路トラス、短いのは下路ガーダー）と色
    if (brg && EL && !R.show) { const lo = x0 - brRun.b * RIDE_CH, L = brRun.n * RIDE_CH; let m = 0; for (const s of [-1, 1]) for (let k = 0; k <= 4; k++) { const u = lo + L * k / 4, q = sideH(u, s); if (q && !q.lake && q.shore != null && q.shore < 260) m = Math.max(m, hsOf(u, s)); } if (m > EL) EL = Math.min(45, m + 0.3); } // v15.78f415 海ぎわの鉄橋の下は、海の高さまで下げる（川が海より20mも高い所を、板のように海の上へのびていた：根府川）
    const inRiverBrg = !!(brRun && brRun.river && brRun.b >= 1 && brRun.f >= 1); // v15.78f92 大きな川の鉄橋のまん中（道・電柱・遠くの農家が水面に突き出ていたのを防ぐ）
    R.twnC = 0; for (const sd of [-1, 1]) for (const u of [x0, cx, x0 + RIDE_CH]) { const q = sideH(u, sd); if (q && q.c) for (let k = 0; k < 2; k++) if (q.c[k] === 7 || q.c[k] === 8) R.twnC += 1 / 12; } // v15.78f162 この区画の町らしさ（両側110mほどの、町と村の割合）。町なかの木の種類に使う（R.urban は乗った区間全体の値で、山あいの町に高い杉が残っていた：長崎）
    const ptE = tun && !R.show ? [-1, 1].map((e) => { for (let k = 1; k <= 3; k++) if (!nbF(e * k, 1)) return e < 0 ? x0 - (k - 1) * RIDE_CH : x0 + k * RIDE_CH; return null; }) : [null, null], portalD = (u) => Math.min(ptE[0] != null ? u - ptE[0] : 1e9, ptE[1] != null ? ptE[1] - u : 1e9); // v15.78f348 いちばん近い坑口までの距離
    const portalW = (u) => { if (!tun) return 1; const a = nbF(-1, 1) ? 1 : smo((u - x0) / 22), b = nbF(1, 1) ? 1 : smo((x0 + RIDE_CH - u) / 22); return Math.min(a, b); };
    const bl3 = (A, d) => d < 75 ? A[0] : d < 105 ? A[0] + (A[1] - A[0]) * (d - 75) / 30 : d < 160 ? A[1] : d < 190 ? A[1] + (A[2] - A[1]) * (d - 160) / 30 : A[2]; // v15.78f68 60/120/220mの土地の帯の境も30mかけてなめらかに（線路と平行の段の壁）
    const wlM = new Map(), wRaw = (gi, s) => { const k = gi * 4 + s; let v = wlM.get(k); if (v == null) { const u = gi * 20, sh = sideH(u, s), W = sh && sh.wt; v = W ? Math.min(0, TH(u, s, Math.max(10, W.d - W.bend - 5), sh, 1), TH(u, s, W.d - W.bend + W.w + 5, sh, 1)) - 2.4 : 1e9; if (wlM.has(k)) v = wlM.get(k); /* v15.78f284 計算のとちゅうで同じ所をもう一度たずねると、2度目に3mほど低い値が入り、区画のさかいで水面が段になっていた */ else wlM.set(k, v); } return v; }, wMn = (gi, s) => { let m = 1e9; for (let j = -5; j <= 5; j++) m = Math.min(m, wRaw(gi + j, s)); return m; }, wSM = new Map(), wSm = (gi, s) => { const k = gi * 4 + s; let v = wSM.get(k); if (v === undefined) { let c = 0, n = 0; if (wRaw(gi, s) < 1e8 || wRaw(gi - 1, s) < 1e8 || wRaw(gi + 1, s) < 1e8) for (let j = -4; j <= 4; j++) { const m = wMn(gi + j, s); if (m < 1e8) { c += m; n++; } } v = n ? c / n : 1e9; wSM.set(k, v); } return v; } /* v15.78f136 水面の高さは前後180mでならす（川が坂を上るように見えた：角川） */,
      wEM = new Map(), wDw = (gi, s) => { const q = sideH(gi * 20, s), W = q && q.wt; return W ? W.d + W.w / 2 : null; }, wEn = (gi, s) => { const k = gi * 4 + s; let v = wEM.get(k); if (v !== undefined) return v; v = wSm(gi, s); if (v < 1e8 && !R.show) { const q = sideH(gi * 20, s), W = q && q.wt; if (W) { let m = v; for (const e of [-1, 1]) { let c = 0, d0 = wDw(gi, s); for (let j = 1; j <= 24; j++) { const d = wDw(gi + e * j, s); if (d == null) { if (j > 2) break; continue; } c += 0.5 + Math.max(0, Math.abs(d - d0) - 40) * 0.12; d0 = d; if (c > 24) break; const w = wSm(gi + e * j, s); if (w < 1e8) m = Math.min(m, w + c); } } v = Math.max(m, v - Math.max(0, W.d - 14) * 0.35); } } wEM.set(k, v); return v; } /* v15.78f434 水面は100mに2.5mより急にのぼらないように、低い方の高さに合わせる（岸の地面が高い所で、水が丘の斜面をのぼって見えた：水上）。川すじが横へとぶ所は別の川とみる。線路のすぐそばの川は、深い谷にしない */, wLv = (u, s, sh) => { if (sh && sh.wt && sh.wt.bend > 0) { const v0 = Math.round(sh.wt.u0), q0 = sideH(v0, s); if (q0 && q0.wt) return wLv0(v0, s, q0); } return wLv0(u, s, sh); } /* v15.78f275 曲がって遠ざかる所の水面は、曲がりはじめの高さのまま */, brN = (() => { let L = null; return (u) => { if (!L) { L = []; for (let k = -9; k <= 9; k++) if (nbF(k, 2)) L.push(x0 + k * RIDE_CH); } let m = 1e9; for (const a of L) m = Math.min(m, Math.max(0, a - u, u - a - RIDE_CH)); return m; }; })(), wLv0 = (u, s, sh) => { const v = wLv1(u, s, sh); if (R.show || v < -8.95) return v; const m = brN(u); if (m >= 300) return v; const W = sh && sh.wt; return v + (Math.max(-8.95, m > 0 && W ? v - Math.max(0, W.d - 3.5) * 0.95 * (1 + 3 * smo(1 - m / 30)) : -1e9) - v) * smo(1 - m / 300); } /* v15.78f275 鉄橋の下の川は線路より8m低いのに、橋の外の川は4mほどで、橋の先に水の丘ができていた（鷹ノ巣・渡）。橋へ300mかけて水面を下げる */, wLv1 = (u, s, sh) => { const gi = Math.floor(u / 20), f = u / 20 - gi, a = wEn(gi, s), b = wEn(gi + 1, s); if (a > 1e8 && b > 1e8) { const W = sh.wt; return Math.min(0, TH(u, s, Math.max(10, W.d - 5), sh, 1)) - 2.4; } return a > 1e8 ? b : b > 1e8 ? a : a + (b - a) * f; }; // v15.78f102 川の底の高さ（手前と向こうの岸の低い方から下げる）
    // v15.78f118 並ぶ道の路面の高さ：10mおきの本物の地面を前後50mでならす（道が急に折れて登ったり切れたりしていた）
    // v15.78f231 並ぶ道が川をわたる所：川のこちらと向こうで道の位置が入れかわる区間（160mまで）だけ、盛り土でなく橋にする
    let brT = false; const brM = new Map(), bwM = new Map(), brW = (k, s) => { const key = k * 4 + s; let v = bwM.get(key); if (v === undefined) { let a = 0, b = 0, n = 0; for (let j = -8; j <= 8; j += 2) { const q = sideH((k + j) * 5, s), W = q && q.wt; if (W && W.kw > 0.4) { a += W.d; b += W.d + W.w; n++; } } v = n > 2 ? [a / n, b / n] : null; bwM.set(key, v); } return v; } /* 川のはばは前後40mでならす（2つの流れのつなぎ目で、はばが0近くになる） */, brSd = (k, s) => { const q = sideH(k * 5, s); if (!q || !q.road) return null; const W = brW(k, s); return !W ? 9 : q.road.d < W[0] - 1 ? 0 : q.road.d > W[1] + 1 ? 1 : 5; };
    const brK = (k, s) => { const key = k * 4 + s; let v = brM.get(key); if (v !== undefined) return v; v = false; if (!HASHI || tun || brg || R.show) { brM.set(key, v); return v; } if (brSd(k, s) !== 5) { for (let j = 1; j <= 10; j++) { const z = brSd(k - j, s) === 5 ? k - j : brSd(k + j, s) === 5 ? k + j : null; if (z != null) { brK(z, s); break; } } v = !!brM.get(key); } else { let a = k, b = k; while (k - a < 34 && brSd(a, s) === 5) a--; while (b - k < 34 && brSd(b, s) === 5) b++; const A = brSd(a, s), B = brSd(b, s); v = b - a < 34 && ((A === 0 && B === 1) || (A === 1 && B === 0)); if (v) { let p0 = null, g0 = 9, g1 = -9; for (let j = a; j < b && v; j++) { const x = sideH(j * 5, s).road, y = (sideH((j + 1) * 5, s) || {}).road; if (!x || !y) { v = false; break; } const g = Math.atan2(y.d - x.d, 5); g0 = Math.min(g0, g); g1 = Math.max(g1, g); if ((p0 && Math.abs(g - p0[0]) > 0.42) || g1 - g0 > 0.8) v = false; p0 = [p0 ? p0[0] * 0.6 + g * 0.4 : g]; } } /* 急に曲がる道は、橋にしない */ for (let j = a + 1; j < b; j++) brM.set(j * 4 + s, v); if (v) for (const e of [-1, 1]) for (let q = 0, j = e < 0 ? a : b; q < 9; q++, j += e) { const sh = sideH(j * 5, s); if (!sh || !sh.road || !sh.wt) break; brT = true; const lo = TH(j * 5, s, sh.road.d, sh), hr = rdH(j * 5, s); brT = false; if (hr == null || hr - lo < 2.2) break; brM.set(j * 4 + s, true); } /* はしの先も、地面が道よりずっと低い間は橋をのばす */ } brM.set(key, v); return v; }, brO = (u, s) => brK(Math.round(u / 5), s);
    const rdM = new Map(), rdSm = new Map(), rdRaw = (gi, s) => { const k = gi * 4 + s; let v = rdM.get(k); if (v === undefined) { const q = sideH(gi * 10, s); v = q && q.road && q.dem ? natF(gi * 10, s, q.road.d, q, clsAt(q, q.road.d), demPx(q, q.road.d)) : null; rdM.set(k, v); } return v; }, rdNode = (gi, s) => { const k = gi * 4 + s; let v = rdSm.get(k); if (v === undefined) { let a = 0, w = 0; for (let j = -5; j <= 5; j++) { const h = rdRaw(gi + j, s); if (h != null) { const c = 6 - Math.abs(j); a += h * c; w += c; } } v = w ? a / w : null; rdSm.set(k, v); } return v; }, rdH = (u, s) => { const g = Math.floor(u / 10), f = u / 10 - g, a = rdNode(g, s), b = rdNode(g + 1, s); return a == null ? b : b == null ? a : a + (b - a) * f; };
    const rbM = new Map(), rbN = (gi, s) => { const key = gi * 4 + s; let v = rbM.get(key); if (v === undefined) { v = -1e9; if (HASHI) for (let j = -9; j <= 9; j++) if (brO((gi + j) * 10, s)) { const b = wSm(Math.round((gi + j) / 2), s); if (b < 1e8) v = Math.max(v, b + 6.6 - Math.max(0, Math.abs(j) - 1) * 0.8); } rbM.set(key, v); } return v; }, rdB = (u, s) => { const h = rdH(u, s); if (h == null) return h; const g = Math.floor(u / 10), f = u / 10 - g, a = rbN(g, s), b = rbN(g + 1, s); return a < -1e8 || b < -1e8 ? h : Math.max(h, a + (b - a) * f); }; // 橋の面は、水面より4mあまり上に。前後はゆるい坂で取りつく
    const kpM = new Map(), kapU = (u) => { const k = Math.round(u * 2); let v = kpM.get(k); if (v === undefined) kpM.set(k, v = (R.F(u + 60).phi - R.F(u - 60).phi) / 120); return v; }; // 線路の曲がり（前後60m）
    const phM = new Map(), phU = (k) => { let v = phM.get(k); if (v === undefined) phM.set(k, v = R.F(k * 5).phi); return v; };
    const cutM = new Map(), cutK = (u, s) => { const k = Math.round(u / 5) * 2 + (s > 0 ? 1 : 0); let v = cutM.get(k); if (v === undefined) { const k5 = Math.round(u / 5); v = { d: 1e9, sea: false, dl: 1e9 }; let ph0 = phU(k5 - 130); for (let q = -130; q < 130; q++) { const ph1 = phU(k5 + q + 1), kb = s * (ph1 - ph0), a = Math.abs(q); ph0 = ph1; if (kb < 0) { const e = 4.4 / -kb + Math.max(0, a - 4) * 9; if (a <= 24) v.d = Math.min(v.d, e); v.dl = Math.min(v.dl, 4.4 / -kb + Math.max(0, a - 4) * 9); } } /* v15.78f230 dl：山を下げはじめる目安。切る距離は急に無しに変わるので、もっと先までなめらかにのばす */ if (v.d < 480) v.sea = [-300, -200, -120, -60, 0, 60, 120, 200, 300].some((q) => { const h = sideH(k5 * 5 + q, s); return !!(h && h.shore != null); }); cutM.set(k, v); } return v; }; /* v15.78f215 急なカーブの内がわで地面を切る距離。前後120mのいちばん近いものから、離れるほど遠くへ（切り残した1列だけが細い板になって空へのびていた：大堂津） */
    // v15.78f229 谷川ぞいの壁：川が近く、少し先の地面が線路よりぐっと低い所だけ。10mごとに決めて前後でならす（トンネル・橋・駅・道の近くには作らない）
    let wlOff = false; const kbM = new Map(), kbS = new Map(), wlD = (s) => (dbl && Math.sign(R.dz2) === s ? 9.2 : 5.2), wlT = (u, s) => { const f = u / 10, g = Math.floor(f), a = wlRaw(g, s)[1], b = wlRaw(g + 1, s)[1]; return a + (b - a) * (f - g); };
    const wlRaw = (g, s) => { const key = g * 4 + s; let v = kbM.get(key); if (v) return v; const u = g * 10, ck = Math.floor((u - x0) / RIDE_CH + 0.001), q = sideH(u, s), W = q && q.wt; v = [0, 0]; if (W && !R.show && !EL && !q.yd && !q.port && W.d < 120 && W.d > 14 && W.kw > 0.4 && !(q.road && q.road.d < 27) && !(ck === 0 ? tun || brg : nbF(ck, 1) || nbF(ck, 2)) && clsAt(q, 20) !== 7 && (R.urban || 0) < 0.4) { wlOff = true; let a = TH(u, s, 21, q); wlOff = false; const pd = Math.min(R.arriveX != null ? Math.abs(u - R.arriveX) : 1e9, R.platX && R.platX.length ? Math.min(...R.platX.map((x) => Math.abs(u - x))) : 1e9); const ok = pd > 170 && a < -3.4, n = nz2(sOf(u) / 170 + 4, s * 3 + 11.5), sgK = (R.landSegs || []).find((e) => sOf(u) >= e.s0 && sOf(u) <= e.s0 + e.Dtot), wk = !!(sgK && sgK.wall.some((w, i) => w && Math.abs(sOf(u) - sgK.s0 - (i ? sgK.Dtot : 0)) < 2300)); v = [ok && a < (wk ? -3.8 : -4.6) && W.d < 85 && n > (wk ? 0.22 : 0.6) ? 1 : 0, Math.max(-11, Math.min(0, a)), ok ? 1 : 0]; } kbM.set(key, v); return v; };
    const wlN = (g, s, i) => { const key = (g * 4 + s) * 2 + (i ? 1 : 0); let v = kbS.get(key); if (v === undefined) { const q = i ? 2 : 0, w = i ? 1 : 2, m = (k) => { let a = 1; for (let j = -w; j <= w && a; j++) a = Math.min(a, wlRaw(k + j, s)[q]); return a; }; v = (m(g - 1) + m(g) * 2 + m(g + 1)) / 4; kbS.set(key, v); } return v; }, wlK = (u, s, i) => { const g = Math.floor(u / 10), f = u / 10 - g, a = wlN(g, s, i), b = wlN(g + 1, s, i); return a + (b - a) * f; }; // i=1：壁のない所の、なだらかに下がる土手
    const tunW = (sh) => !!(tun && !R.show && sh && sh.wt && sh.wt.d >= 22 && sh.wt.d < 290 && clsAt(sh, sh.wt.d + sh.wt.w / 2) < 14); // トンネルの区画のわきを流れる川
    const tunRM = new Map(), tunR = (u, s) => { const key = u * 2 + (s > 0 ? 1 : 0); let v = tunRM.get(key); if (!v) { v = []; if (!R.show) for (let du = -100; du <= 100; du += 20) { const q = sideH(u + du, s); if (tunW(q)) v.push({ du, d: q.wt.d, w: q.wt.w, bed: wLv(u + du, s, q) }); } tunRM.set(key, v); } return v; }; // 前後100mの水面
    // v15.78f322 平らな土地（町・田など）かどうかを、前後の区画となめらかにまぜた値（0〜1）
    const flM = new Map(), flSm = (u, s, d, own) => { const q0 = Math.round((u - cx) / RIDE_CH), dk = Math.round(d / 4); let a = 0, b = 0; for (let q = q0 - 2; q <= q0 + 2; q++) { const w = 1 - Math.abs(u - cx - q * RIDE_CH) / (RIDE_CH * 2); if (w <= 0) continue; const key = `${q}|${s}|${dk}`; let v = flM.get(key); if (v === undefined) { const S = sideH(cx + q * RIDE_CH, s), c = S ? clsAt(S, d) : -1; v = !S ? -1 : c === 1 || c === 7 || c === 8 || c === 9 || c === 14 || c === 15 || c === 11 || c === 12 ? 1 : 0; flM.set(key, v); } a += w * (v < 0 ? own : v); b += w; } return b > 0 ? a / b : own; };
    // v15.78f322 高速道路の下の地面：斜面を、道のはば（盛り土もふくむ）だけ平らな棚に。道の半分が丘に埋まり、残りの裏がわが黒い帯に見えていた（小淵沢）
    let hwOff = false; const hwM = new Map(), hwRow = (q, s) => { const w = landRowAt(R, sOf(cx + q * RIDE_CH)), k = s === (R.dir || 1) ? 37 : 35; return w && w.length > 35 && w[k] * 5 >= 32 && w[k + 1] === 1 && w[7] !== 1 && w[7] !== 2 ? w[k] * 5 : 0; };
    const hwAt = (u, s) => { const key = Math.round(u) * 2 + (s > 0 ? 1 : 0); let v = hwM.get(key); if (v !== undefined) return v; v = null; const f = (u - cx) / RIDE_CH, q0 = Math.floor(f), t = f - q0, a = hwRow(q0, s), b = hwRow(q0 + 1, s); if (a || b) { const k = a && b ? 1 : smo((a ? 1 - t : t) * 2); if (k > 0) { const d = a && b && Math.abs(a - b) < 37 ? a + (b - a) * t : a && (t < 0.5 || !b) ? a : b; hwOff = true; let h = 0; for (const e of [-24, -12, 0, 12, 24]) { const S = sideH(u + e, s); h += TH(u + e, s, d, S) / 5; } hwOff = false; v = { d, k, h }; } } hwM.set(key, v); return v; };
    // 30m標高（nat）から、木の高さを引き、平らな土地は線路の近くで低くならした高さ。v15.78f323 地面（TH）と道（rdRaw）で同じ式を使う（道だけ標高のままで、道のはばの切り立った草の壁が立っていた：小淵沢）
    const natF = (u, s, d, sh, c, nat) => { if (!(nat > 0)) return nat; const cw = R.show ? 0 : d < 120 ? 1 : d < 220 ? 1 - (d - 120) / 100 : 0, natC = nat - Math.min(nat, (sh.cp ? bl3(sh.cp, d) : CANOPY[c] || 0) * cw); /* v15.78f55 30m標高は木や建物の上の高さ（森は約14m）。線路わきの林や家を土の斜面とみなして、窓の外が擁壁と草の壁ばかりになっていた→木の高さを引いて地面に */
      const fl0 = c === 1 || c === 7 || c === 8 || c === 9 || c === 14 || c === 15 || c === 11 || c === 12 ? 1 : 0, flE = natC > 6 && d < 140 && !R.show ? smo((natC - 6) / 8) : 0, flK = flE ? fl0 + (flSm(u, s, d, fl0) - fl0) * flE : fl0; return natC > 0 && flK > 0 && d < 140 ? natC * (1 + (smo((d - 30) / 110) - 1) * flK) : natC; };
    // v15.78f350 斜面の学校：校庭と校舎の所を、段に切り開いて平らに（校庭が山の斜面にはりついて、30度ほど傾いていた：木曽福島）。低い側は土どめの上、高い側は切り取った斜面
    const schPad = (q) => { const C = R._schP || (R._schP = new Map()); let v = C.get(q); if (v !== undefined) return v; C.set(q, null); const s = q.look * (R.dir || 1), x = R.uDep + q.s * (R.dir || 1), d0 = Math.max(22, q.d), yl = Math.min(Math.max(20, q.len), 110), y0 = Math.min(Math.max(16, Math.min(q.dep, 150)) * 0.55, 70);
      const av = (A, B) => { let c = 0; for (const a of A) for (const b of B) c += TH(x + a * yl, s, d0 + b, sideH(x + a * yl, s), 1); return c / A.length / B.length; }, W = [-0.5, -0.25, 0, 0.25, 0.5], rs = Math.abs(av(W, [y0]) - av(W, [0])) / y0, E = (y) => [0, y / 3, y * 2 / 3, y], ru = Math.abs(av([0.5], E(y0)) - av([-0.5], E(y0))) / yl; if (Math.max(rs, ru) < 0.15) return null; /* ゆるい斜面は、地面にそった今までの形の方が自然 */
      const yd = Math.max(Math.min(y0, 26), y0 * Math.min(1, 0.13 / Math.max(rs, 0.01))), low = Math.min(av(W, [0]), av(W, [yd]), av([-0.5], E(yd)), av([0.5], E(yd))); v = { s, x, d0, yl, hw: Math.max(yl, Math.min(q.len, 140)) / 2 + 7 /* 体育館は校庭より外へ出る */, yd, D: yd + 42, H: Math.min(av(W, E(yd)), low + 3), k: rs < 0.05 ? 0 : av(W, [yd]) > av(W, [0]) ? 0.025 : -0.015 /* 高い側へ、ごくゆるく上がる */ }; C.set(q, v); return v; };
    const schL = {}, schCut = (u, s, d, h) => { if (d < 12 || R.show || !R.blds) return h; let L = schL[s]; if (!L) { L = schL[s] = []; for (const q of R.blds) if (q.kd === 'S' && q.look * (R.dir || 1) === s && Math.abs(R.uDep + q.s * (R.dir || 1) - cx) < 210) { const p = schPad(q); if (p) L.push(p); } } for (const p of L) { const a = Math.max(0, Math.abs(u - p.x) - p.hw), b = Math.max(0, p.d0 - 1 - d, d - p.d0 - p.D - 2), y = p.H + p.k * Math.max(0, Math.min(p.D, d - p.d0)) - 0.35 + Math.hypot(a, b) * 0.85; if (h > y) h += (y - h) * smo((d - 12) / 8); } return h; };
    const TH = (u, s, d, sh, noW) => { // 線路の道床（-1.06）からの高さ
      let h1, h2; if (sh) { h1 = sh.h1; h2 = sh.h2; } else { const hl = R.hilly != null ? R.hilly : 0.4; h2 = hl * 70 * (fbm(u / 300, s * 3.7) - 0.25); h1 = Math.max(0, h2) * 0.2; }
      const pdu0 = Math.min(R.arriveX != null ? Math.abs(u - R.arriveX) : 1e9, R.platX && R.platX.length ? Math.min(...R.platX.map((x) => Math.abs(u - x))) : 1e9);
      const seaArr = (R.arrSeaX != null && Math.abs(u - R.arrSeaX) < 220) || (pdu0 < 210 && s === V && stSteep(R, R.arriveX != null ? R.arriveX : u, V));
      const arrW = s === V && !seaArr ? smo((pdu0 - 90) / 55) : 1; // v15.78f93 駅手前の平らにする範囲を区画ごとのON/OFFではなく距離uで滑らかにつなぐ（川戸・木古内などで区画境に垂直の断崖ができていた）
      const c = clsAt(sh, d), flatC = c === 1 || c === 7 || c === 9 || c === 14 || c === 15 || c === 11 || c === 12;
      let h = d < 10 ? 0 : d < 150 ? h1 * (1 - Math.pow(1 - (d - 10) / 140, 1.7)) : d < 400 ? h1 + (h2 - h1) * smo((d - 150) / 250) : h2 + Math.max(0, h2) * 0.3 * Math.min(1, (d - 400) / 120);
      const demP = (dd) => demPx(sh, dd);
      const useDem = !!(sh && sh.dem); if (useDem) { const nat = d < DEM_OFF[0] ? sh.dem[0] : demP(d), oR = row && row.length > 33 && row[s === (R.dir || 1) ? 33 : 31] !== 255 ? row[s === (R.dir || 1) ? 33 : 31] * 5 : 0, oKq = oR ? row[s === (R.dir || 1) ? 34 : 32] : 0, dS = Math.max(4.2 + (dbl && Math.sign(R.dz2) === s ? 4 : 0), oR && oR <= 30 && (oKq & 7) && (oKq & 7) < 4 && oKq < 8 ? oR + 7 : 0); // v15.78f15 すぐ横を並ぶ線路は同じ高さに（となりの道床が高い所に乗って暗い壁になっていた） // v15.74k7 本物の地形（30m標高、左右7点を直線でつなぐ）
        const natU = natF(u, s, d, sh, c, nat); /* v15.78f322 高い所では、ならす強さを前後100mでなめらかに変える（田の区画と畑の区画のさかいで、20mの高さの草の壁が線路の横に立っていた：小淵沢） */ // v15.78f15 町・田の30m標高は建物や木の高さを含むので、線路の近くでは上げない（町なかで窓の下半分が切り通しの暗い壁になっていた）
        { const kS = 3 * Math.min(1, Math.max(0, (d - dS) / 8)), a = natU > 0 ? (d - dS) * 1.0 : -(d - dS) / 1.5, q = Math.sqrt((natU - a) * (natU - a) + kS * kS); h = d < dS ? 0 : natU > 0 ? 0.5 * (natU + a - q) : 0.5 * (natU + a + q); } } // v15.78f66 のり面と本物の地面のつなぎ目をなめらかに（切り通しや築堤の崖が箱を切ったような角に見えた） // v15.74k9 築堤（のり 1:1.5）と切り通し（1:1）：線路の肩から本物の地面まで
      const amp = (sh && sh.dem ? 0.35 : 1) * (1.2 + 0.2 * Math.abs(h) + (sh ? 0 : 0.6)) * Math.min(1, Math.max(0, (d - 12) / 70)) * (flatC ? 0.35 : 1);
      h += (fbm(u / 75, s * d / 75 + 5) - 0.47) * 2 * amp;
      const hsS = sh ? hsOf(u, s) : 0; // v15.74z15 見本の区間：崖の上を走る（海は線路より hs m 下）
      const hN = h; let seaF = null; if (hsS > 1.5) { const shore = sh.shore;
        if (shore != null) { if (!(sh.oc && !sh.ow) && !(sh.dem && sh.dem[1] > 8)) seaF = (dd) => dd >= shore ? 1e9 : 1.2 - (hsS + 1) * Math.pow(Math.max(0, dd - 7) / Math.max(2, shore - 7), 0.8); // v15.78f1 線路の肩から海へ下る斜面（窓から崖の下の海が見えるように）
          if (d >= shore) h = c === 15 ? -hsS - 3.2 : c === 14 ? -hsS + 0.6 : -hsS + Math.max(0, h);
          else if (!seaF) h -= hsS * Math.pow(Math.max(0, d - 10) / Math.max(2, shore - 10), 1.5); // 岬（トンネルの山）はそのまま
          else h = Math.min(h, seaF(d)); } }
      if (sh && sh.oc && sh.shore != null && d < sh.shore) { let hP = hN; const ln = 2.0 - (2.2 + hsS) * d / sh.shore, ex = hP - ln; if (ex > 0) hP = ln + (ex < 6 ? 0 : ex < 18 ? (ex - 6) * 1.5 : ex); if (d > sh.shore - 40) hP += (Math.min(hP, -hsS + 0.6) - hP) * smo((d - sh.shore + 40) / 40); h = hP + (h - hP) * Math.min(1, sh.ow * 1.5); } // v15.78f114 目から波打ちぎわへの線より6mまで高いだけの起伏（30m標高の木や家・ゆらぎ）はならして海が見えるように。本物の丘は残す
      if (sh && !R.show && sh.shore != null && d < sh.shore && d > 12) { const sA = sideH(u - 12, s), sB = sideH(u + 12, s), dS = ((sB && sB.shore != null ? sB.shore : sh.shore) - (sA && sA.shore != null ? sA.shore : sh.shore)) / 24, away = (sh.shore - d) / Math.hypot(1, dS), nr = fbm(u / 26 + 9, s * d / 26 + 4), top = -hsS + 0.8 + away * (0.62 + 0.75 * nr) + Math.max(0, away - 4) * 0.35; if (h > top) h = Math.max(top, h - (d - 12) * 1.2); if (c !== 11 && c !== 12 && c !== 15) h = Math.max(h, -hsS + 0.45); /* 岸より手前の陸は、海の面より上に（草だけが水の上に出ていた：三瀬） */ } // v15.78f215 海ぎわの陸は、岸からの本当の近さに合わせて下げる（入り江の両がわが、水路のコンクリートのような垂直の壁になっていた：土佐佐賀）
      if (sh && !R.show && !sh.lake && sh.shore != null && d > 4.5 && d <= 12 && d < sh.shore && c !== 11 && c !== 12 && c !== 15) h = Math.max(h, Math.min(-hsS + 0.45, 0.1)); // v15.78f414 線路の土手のすそが海の面より低く、海が細い水路のように入りこんでいた（千綿）
      if (c === 15) h = Math.min(h, -3.2); else if (c === 14 && !R.show) { h = Math.max(h, -hsS + 0.35); if (sh && !sh.lake && !R.dune && sh.shore != null && d >= sh.shore - (sh.fr || 0)) h = Math.min(h, -hsS + 0.8 + Math.max(0, sh.shore + (sh.bw || 0) - d) * 0.07); /* v15.78f415 浜は海へなだらかに。標高の点の高さのまま、板のように宙へ持ち上がっていた（根府川） */ } /* v15.78f23 砂浜は海の面より上に（30m標高では浜が海より低く、砂が水の下に沈んで波の帯が沖に浮いていた） */ else if (c === 11 || c === 12) { const lo = Math.min(h, -2.2 - 0.5 * smo((d - 10) / 14)); h = useDem && !R.show ? lo + (h - lo) * smo((h - 3) / 9) : lo; } /* v15.78f120 土地データの100mますでは川でも、30m標高で高い所は岸の山。ますの境で山が垂直に切れて0mへ落ちていた */ else if (c === 1) h -= 0.25;
      if (c === 14 && R.dune && sh && sh.shore != null && d > 25) { const wE = sh.shore + (sh.bw || 0), tp = Math.max(0, Math.min(1, (d - 25) / 35, (wE - d - 8) / 40)); h += tp * (1.5 + 8 * fbm(u / 70 + 3, d / 55)); } // v15.78f44 砂丘（鳥取・弓ヶ浜・庄内）：浜に低い砂の丘
      if (useDem && !R.show && h < 0 && h > -10 && d < 110 && sh.fw) h *= 1 - 0.65 * bl3(sh.fw, d) * smo((h + 10) / 4) * smo((110 - d) / 40); // v15.78f125 平地の林の中の浅いくぼみは浅く（窓のすぐ前にV字の穴ができていた）
      if (sh && !R.aso && !(hsS > 5 && d < 200) && d > 32) { const wF = (c === 0 || c === 6 || c === 10 || c === 13) && Math.abs(h) > 18 ? 1 : sh.fw ? bl3(sh.fw, d) : c === 5 ? 1 : 0; if (wF > 0) h += wF * (4.5 + 7 * nz2(u / 7.5, s * d / 7.5 + 3)) * Math.min(1, (d - 32) / 30) * (R.show ? 1 : 1 - 0.65 * smo((90 - d) / 30) * smo((8 - Math.abs(h)) / 5)); } /* v15.78f125 平らな土地の近い林は盛り上げを小さく（草のとがった山になった） */ // 森：こずえの凹凸（v15.78f61 線路から32mまでは盛らない：線路ぎわの林が緑の丘の壁になって窓をふさいでいた）
      if (sh && sh.wt && sh.wt.kw > 0 && !noW && !tun && !R.show && d > 12 && d < sh.wt.d) { const W = sh.wt, ln = 1.4 + (wLv(u, s, sh) + 1.2 - 1.4) * d / W.d, ex = h - ln; const rN = sh.road && !noW ? smo((W.d - sh.road.d) / 14) * (1 - smo((d - sh.road.d - sh.road.w / 2 * sh.road.m - 2) / 9)) : 0; /* v15.78f231 川より手前に道があれば、道までは下げない（道が草の高い壁の上に乗って見えた：一勝地） */ if (ex > 0 && ex < 14) h -= (ex < 6 ? ex : 6 * (14 - ex) / 8) * W.kw * smo((d - 12) / 14) * (1 - rN); } // v15.78f135 川の土地は、座った目から水面が見える高さまで河原を下げる（川が手前の草地のうしろにかくれていた）
      const oBr = !!(!noW && sh && sh.road && sh.wt && (brT || brO(u, s))); if (sh && sh.road && !tun && arrW > 0.35 && !oBr) { const rd = sh.road, hw = rd.w / 2 * rd.m + 1.3, ed = Math.abs(d - rd.d); if (ed < hw + 6) { const hr = Math.min(useDem ? (noW ? rdH(u, s) : rdB(u, s)) ?? demP(rd.d) : h, seaF ? seaF(rd.d) : 1e9); h += (rd.nf ? Math.min(0, hr - h) : hr - h) * (ed <= hw ? 1 : 1 - (ed - hw) / 6); } } // v15.74k8 道の所は平らに（山の斜面は削って棚に）
      if (arrW < 1 && c !== 11 && c !== 12 && c !== 15) h *= arrW + (1 - arrW) * (0.15 + 0.85 * smo((d - 75) / 60)); // v15.78f93 着く駅・途中駅の駅前を距離uで滑らかに平らにする（池・川・海の底は持ち上げない）
      if (!hwOff && !noW && !tun && !brg && !R.show && sh && d > 17 && d < 230) { const H = hwAt(u, s); if (H) { const ed = Math.abs(d - H.d); if (ed < 27) h += (H.h - h) * H.k * (1 - smo((ed - 15.5) / 11.5)) * smo((d - 17) / 12); } } // v15.78f330 着く駅の近くで、ならした地面が高速道路の上に出ないよう、棚は最後に
      if (sh && sh.wt && !noW && !(tun && !tunW(sh)) && !R.show && c < 14) { const W = sh.wt, hO = h, o = Math.max(W.d - d, d - W.d - W.w); if (o < 75) { const bed = wLv(u, s, sh), rdN = !oBr && !tun && sh.road && !sh.road.nf && Math.abs(d - sh.road.d) < sh.road.w / 2 * sh.road.m + 3; if (o > 0 && !rdN) { const cp = bed + 3.2 + o * 0.85, ex = h - cp; if (ex > 0) h = cp + ex * 0.12 + ex * 0.88 * smo((o - 25) / 50); } /* v15.78f137 川のきわの山は、岸から40度ほどの斜面で立ち上がる（18m進むあいだに40m上がる緑の壁が立っていた：白石） */ if (o < 7) h = Math.min(h, o <= 0 ? bed : bed + (h - bed) * smo(o / 7)); } if (!oBr && sh.road && sh.road.nf && d > W.d + W.w && o < 75) h = Math.min(h, wLv(u, s, sh) + 0.8 + o * 0.12 + Math.max(0, d - sh.road.d + 1) * 1.6); /* v15.78f285 橋のたもとの石積みの角から、土が突き出ないように */ if (oBr && !brT) { const e = Math.abs(d - sh.road.d) - (sh.road.w / 2 + 3) * sh.road.m, lo = Math.max(wLv(u, s, sh) + 2.5, (rdB(u, s) ?? 0) - 9); if (e < 9 && h > lo) h = lo + (h - lo) * smo(e / 9); } /* 橋の下は、川原の高さまで下げる */ if (W.bend > 0 && W.d > 240 && !oBr && h < hO) h += (hO - h) * smo((W.d - 240) / 90); /* v15.78f349 曲がって遠ざかる川の谷は、遠くで浅くして終わらせる（水面は290mまでしか描かないのに、谷だけが山を割って進み、急に止まって、縦のまっすぐな崖になっていた：木曽福島） */ } // v15.78f102 本物の川・湖の所は地面を下げる（土地データの100mますでは細い川が消えていた）
      if (d > 60 && h > 4 && !R.show) { const st = 1 + s * d * kapU(u); if (st < 0.6 && h < 70) h = 4 + (h - 4) * Math.max(smo((st - 0.1) / 0.5), smo((h - 32) / 38)); const cK = cutK(u, s); if (cK.sea && d > 0.45 * cK.d) h = 4 + (h - 4) * smo((1 - d / cK.d) / 0.5); else if (d > 0.62 * cK.dl) h = 4 + (h - 4) * smo((1 - d / cK.dl) / 0.38); /* v15.78f230 海でなくても、切れ目の手前で山をなだらかに下ろす（山が縦にまっすぐ切れて割れて見えた：平岡・渚） */ /* v15.78f215 カーブの内がわが海なら、山は切れ目の手前で岬のように下げる */ } if (sh && sh.yd && !tun) { const Y = sh.yd, k = smo((Y.b - 8) / 12), g = FRT.H * smo((d - 4.6) / 3) * k, e = d <= Y.b ? 0 : smo((d - Y.b) / (14 + Math.abs(h) * 1.4)); h = g + (h - g) * Math.max(e, 1 - k); } /* v15.78f165 ヤードは線路と同じ高さに平ら、その先で本物の地面へ */ if (KABE && !wlOff && d < 26) { const kb = wlK(u, s, 1); if (kb > 0) { const dw = wlD(s), e = d - dw, up = Math.min(0, h) * Math.min(1, kb * 4); if (e <= 0) h -= up; else { const k = wlK(u, s), rp = Math.min(1, e / 1.5), rb = smo((e - 1.8 * nz2(u / 13 + 7, s * 2 + 5.5)) / 10), hn = Math.min(h, wlT(u, s) * 0.94), h0 = h - up * (1 - rp), hb = h0 + (hn - h0) * kb * rb * smo((26 - d) / 4); h = hb + (h0 + (hn - h0) * rp * smo((26 - d) / 4) - hb) * k; h += kb * (1 - k) * smo((e - 1) / 3) * smo((22 - d) / 6) * ((nz2(u / 9 + 31, e / 5 + s * 9) - 0.45) * 3.4 + (nz2(u / 24 + 3, s * 4 + 0.5) - 0.4) * 3); /* 岸の線がまっすぐにならないよう、でこぼこに */ h = Math.min(h, 0.2 + Math.max(0, h0)); } } } /* v15.78f229 谷川ぞいの線路の足もとは、高い壁で落ちる */ // v15.78f124 急なカーブの内がわ：曲がりの中心に近いほど地面が横にちぢみ、丘が切り立った黒い台に見えたので、なだらかに下げる（高い山は切れこみになるのでそのまま）
      return noW ? h : schCut(u, s, d, h); };
    // v15.78f125 鉄橋の下の川：橋のまん中を通る1本の川。橋の先に本物の川の水面があれば、そこへ曲がってつながる（水面が地面の下にもぐり、四角い水たまりと板のような堤防だけが見えていた）
    const rvP = !brg || R.show ? null : (() => { const lo = x0 - brRun.b * RIDE_CH, hi = x0 + (brRun.f + 1) * RIDE_CH, mid = (lo + hi) / 2, ov = (z) => { const a = R.uDep + z.a * (R.dir || 1), b = R.uDep + z.b * (R.dir || 1); return Math.min(a, b) < hi - 10 && Math.max(a, b) > lo + 10; }, rv = (R.rivers || []).find(ov); if (!brRun.river && !rv && !wetRow) return null;
      const L = hi - lo, w = L < 60 ? 13 : Math.max(12, Math.min(L - 30, rv && rv.w > 0 ? rv.w : L * 0.34)), yW = -1.97 - EL, tw = Math.max(14, EL * 0.9), side = {};
      const out = (u, s) => { const q = sideH(u, s); return q && q.wt && q.wt.d < 260 ? { d: q.wt.d + q.wt.w / 2, w: q.wt.w, y: wLv(u, s, q) + 0.95 } : null; };
      for (const s of [-1, 1]) { const m = out(mid, s), E = m ? null : [lo - 2, hi + 2].map((u) => [u, out(u, s)]).filter((q) => q[1]).sort((a, b) => a[1].d - b[1].d)[0], P = [], sd = Math.sin(lo / 97 + s * 2) * Math.min(26, L * 0.1);
        if (m) for (let k = 0; k <= 6; k++) P.push([mid, m.d * k / 6, w / 2]);
        else if (E) for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI / 2, f = k / 14; P.push([mid + (E[0] - mid) * (1 - Math.cos(a)), E[1].d * Math.sin(a), (w + (Math.max(8, E[1].w) - w) * f) / 2]); }
        else for (let k = 0; k <= 16; k++) { const d = 470 * k / 16, u = mid + sd * Math.sin(d / 105) * smo(d / 90); if (k > 2 && [-0.35, 0, 0.35].some((f) => TH(u + f * w, s, d, sideH(u + f * w, s)) - EL > yW + 1.07 + 9)) break; /* 山にぶつかる所で終える（山を縦に切っていた） */ P.push([u, d, w / 2]); }
        if (!m && !E && P.length > 4 && P.length < 17) { const n = P.length, k0 = Math.floor(n * 0.5), dE = P[n - 1][1], hAt = (u) => TH(u, s, dE, sideH(u, s)), g = hAt(mid - w * 0.8) < hAt(mid + w * 0.8) ? -1 : 1; for (let k = k0; k < n; k++) { const f = (k - k0 + 1) / (n - k0); P[k][0] += g * f * f * Math.min(w * 0.75, L * 0.4); P[k][2] *= 1 - 0.72 * f; } } /* v15.78f134 山にぶつかる川は、低い方へ曲がりながら細くなって見えなくなる（ダムのふちのように横一線で切れていた） */
        side[s] = { P, yo: E ? E[1].y : yW }; }
      return { lo, hi, mid, yW, tw, side }; })();
    const rvK = (u) => Math.max(0, Math.min(1, smo((u - rvP.lo) / rvP.tw), smo((rvP.hi - u) / rvP.tw))), rvY = (u, s) => { const yo = rvP.side[s].yo; return yo + (rvP.yW - yo) * rvK(u); };
    const rvD = (u, s, d) => { const P = rvP.side[s].P; let m = 1e9; for (let k = 1; k < P.length; k++) { const [ua, da, wa] = P[k - 1], [ub, db, wb] = P[k], du = ub - ua, dd = db - da, t = Math.max(0, Math.min(1, ((u - ua) * du + (d - da) * dd) / (du * du + dd * dd || 1))); m = Math.min(m, Math.hypot(u - ua - du * t, d - da - dd * t) - wa - (wb - wa) * t); } return m < 40 ? m + (nz2(u / 34 + 3, s * d / 40) - 0.5) * 4 + (nz2(u / 62 + 8, s * d / 74) - 0.5) * Math.min(20, P[0][2] * 0.7) : m; }; /* v15.78f136 岸のゆらぎは、地面の網の目（奥ほど15〜50mおき）より大きな波だけに（細かいゆらぎを網の目が拾いきれず、のこぎりの歯のようにとがった） */ // 川岸からの距離（負は水の中）
    // v15.78f269 川岸の町らしさ（0〜1）：川から見て岸の奥 6〜32m が建物・空き地か。10mのますで覚えて、間はなめらかに
    const twB = new Map(), twC = (i, s, j) => { const k = `${i}|${s}|${j}`; let v = twB.get(k); if (v !== undefined) return v; const u = i * 10, d = Math.max(0, j * 10), e = u >= rvP.mid ? 1 : -1; let n = 0, m = 0; for (const o of [6, 14, 22, 32]) { const q = sideH(u + e * o, s); for (const g of [-16, 0, 16]) { m++; const c = q ? clsAt(q, Math.max(12, d + g)) : 0; if (c === 7 || c === 8 || ((c === 11 || c === 12) && q.c.includes(7) /* 川のますは、となりのますが町なら町 */)) n++; } } twB.set(k, v = smo((n / m - 0.25) / 0.3)); return v; };
    const tw1 = (u, s, d) => { if (!rvP || R.show || inStation || !window.__SW_GOGAN || d < 8) return 0; const a = u / 10, b = d / 10, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j; return ((twC(i, s, j) * (1 - f) + twC(i + 1, s, j) * f) * (1 - g) + (twC(i, s, j + 1) * (1 - f) + twC(i + 1, s, j + 1) * f) * g) * smo((d - 8) / 10); };
    const rvH = (u, s, d, h, sh) => { // 川のまわりの地面の高さ（線路の道床からの高さ）
      if (sh && !R.show && !sh.lake && sh.shore != null && d > sh.shore - 3) { const e = d - sh.shore - (sh.bw || 0); if (e >= -1) return Math.min(h, -2.6 - hsOf(u, s)); return Math.min(-0.6 - hsOf(u, s), Math.max(h, -hsOf(u, s) - 1.4)); } // v15.78f415 岸の先は海の底。川の岸として持ち上げない
      const yw = rvY(u, s) + 1.07, q = rvD(u, s, d), W = sh && sh.wt, bw0 = 5 + 11 * nz2(u / 70 + 17, s * d / 90 + 4);
      const bank = (q, y, K) => { const g0 = Math.max(h, y + 0.5), bw = bw0 * K, bk = 7 + (bw + 2 + Math.max(0, g0 - y - 4) * 1.3) * K, yb = Math.min(g0, y + 0.75); return q >= bk ? g0 : K > 0.3 && q < bw ? Math.min(g0, y - 1.6 + (yb - y + 1.6) * Math.min(1, Math.max(0, q + 1) / (bw * 0.75))) : K > 0.3 ? yb + (g0 - yb) * smo((q - bw) / (bk - bw)) : Math.min(g0, y - 1.6 + (g0 - y + 1.6) * smo(Math.max(0, q) / bk)); }, bankT = (q, y, K) => { const b = bank(q, y, K), wp = 2 + bw0 * 0.5; if (q <= wp || q > 90 || K < 0.5) return b; const k = tw1(u, s, d) * smo((K - 0.5) / 0.4); return k > 0 ? b + Math.max(0, Math.min(Math.max(h, y + 0.5 + 2.3 * smo((90 - q) / 50)), y + 4.4 + (q - wp) * 0.35) - b) * k * smo((q - wp) / 1.2) : b; }; /* v15.78f269 町の岸は、細い河原のすぐ後ろで護岸の高さまで上がる */ // v15.78f136 岸はまず浅い河原（幅5〜16m）、その先で土手へ上がる（草地がいきなり水に落ちていた）
      if (W) { const o = Math.max(W.d - d, d - W.d - W.w), k = 16, f = rvK(u) * Math.max(0, k - Math.abs(o - q)) / k, qm = Math.min(o, q) - f * f * k / 4; /* 2つの水面が合わさる角は丸く（草地が三角にとがって突き出ていた） */ if (o < q + k) { const yo = wLv(u, s, sh) + 2.02, y2 = yo + (rvP.yW + 1.07 - yo) * rvK(u); return bankT(qm, y2 + (yw - y2) * smo((o - q + k) / (2 * k)), rvK(u)); /* 橋の区画の端では、となりの区画と同じ岸の形に（境に裂け目ができた：河山） */ } }
      return bankT(q, yw, 1); };
    R._yama = null; R.poolL = R.night && Q() && !LIGHT() && !R.show ? [] : null; // v15.78f306 夜の光がもれる所
    const inSch = (u, s, d) => (R.blds || []).some((q) => q.kd === 'S' && q.look * (R.dir || 1) === s && Math.abs(R.uDep + q.s * (R.dir || 1) - u) < Math.min(Math.max(20, q.len), 110) / 2 + 1 && d > Math.max(22, q.d) - 1 && d < Math.max(22, q.d) + Math.min(Math.max(16, Math.min(q.dep, 150)) * 0.55, 70) + 42); // v15.78f325 学校の敷地の中か
    const pondCut = { '-1': [], 1: [] }, pondH = (u, s, d) => { let v = 1e9; for (const f of pondCut[s]) v = Math.min(v, f(u, d)); return v; }; // v15.78f347 池の所は、地面を水の下へ下げる
    const GH = (xl, zl, raw) => { const h = GH0(xl, zl, raw), q = zl >= zc ? 1 : -1; return !raw && pondCut[q].length ? Math.min(h, pondH(xl, q, Math.abs(zl - zc))) : h; };
    const GH0 = (xl, zl, raw) => { const d = Math.abs(zl - zc), s = zl >= zc ? 1 : -1, el = EL ? elU(xl) * (brg ? (brRun.river || rvP ? 1 : 1 - 0.25 * Math.min(1, d / 470)) : d < 45 ? 1 : d < 110 ? 1 - (d - 45) / 65 : 0) : 0; const sh = sideH(xl, s); if (!raw && sh && sh.road && brO(xl, s) && Math.abs(d - sh.road.d) < (sh.road.w / 2 + 2) * sh.road.m) { const ra = (sideH(xl - 4, s) || {}).road || sh.road, rb = (sideH(xl + 4, s) || {}).road || sh.road, sp = (rb.d - ra.d) / 8, hB = rdB(xl + sp * (d - sh.road.d) / (1 + sp * sp), s); /* 道に直角な向きには平ら */ if (hB != null) return hB - el; } /* v15.78f231 橋の上 */ const h0 = TH(xl, s, d, sh); const hG = (raw ? h0 : lift(xl, s, d, h0, sh, (sh || {}).road)) - el; return rvP ? rvH(xl, s, d, hG, sh) : hG; }; // raw: 擁壁を決めるときは坑口の山を入れない（窓が壁でふさがれていた） // v15.74z15 橋の下の下げた土地にも物をのせる
    const peakAt = (x, z) => { const h = GH(x, z); if (h - (GH(x - 22, z) + GH(x + 22, z) + GH(x, z - 22) + GH(x, z + 22)) / 4 > 2.4) return true; return h - Math.min(GH(x - 10, z), GH(x + 10, z), GH(x, z - 10), GH(x, z + 10)) > 2.8; }; // v15.78f304 とがった丘の頂上や尾根（家が宙に張り出す）
    let aprP = null; if (!tun && !EL && !isRiver) for (let k = 1; k <= 2 && aprP == null; k++) { if (nbF(k, 1)) aprP = x0 + k * RIDE_CH; else if (nbF(-k, 1)) aprP = x0 - (k - 1) * RIDE_CH; } // v15.78f5 いちばん近い坑口（3区画まで）
    const doE = tun ? [nbF(-1, 1) ? null : x0 - 0.5, nbF(1, 1) ? null : x0 + RIDE_CH + 0.5] : [], doC = new Map(), doRd = (u, s) => { const kq = `${u}|${s}`; let v = doC.get(kq); if (v !== undefined) return v; const ue = tun ? (doE[0] != null && u < x0 + 25 ? doE[0] : doE[1]) : aprP != null && Math.abs(u - aprP) < 40 ? (aprP <= x0 ? Math.max(aprP + 0.5, u) : Math.min(aprP - 0.5, u)) : null, q = ue == null ? null : sideH(ue, s), rd = q && q.road && q.road.d < 60 && KOMON && !R.show ? q.road : null; v = rd ? { d: rd.d, w: rd.w } : null; doC.set(kq, v); return v; };
    const doM = (u, s, d, h) => { const r = doRd(u, s), up = r ? 9.4 - Math.max(0, Math.abs(d - r.d) - 5) * 0.55 : 0; return up > 0 ? h + up : -99; }; /* もとの地面からの盛り上がりにする（道が山の上の方にある所で、線路の上に高い壁が立った：高山） */ /* v15.78f342 道のトンネルの口の上には、口より高く山をかぶせる */
    const rivM = (u, s, d, h0, sh, f) => { const rd = doRd(u, s), wd = sh && sh.wt ? sh.wt.d : 1e9; if (!rd || wd - rd.d <= 8 || d >= wd - 1) return -99; const o = Math.abs(d - rd.d) - 5, k = d > rd.d ? Math.max(0.55, 9.4 / Math.max(3, wd - 1 - rd.d - 5)) : 0.55, up = (9.4 - Math.max(0, o) * k) * f; return up > 0 ? h0 + up : -99; }; // v15.78f438 川ぞいの坑口の、道の上の小山
    const rivC = (u, s, d) => { let c = 1e9; if (d > 9) for (const V of tunR(u, s)) { const o0 = Math.max(V.d - d, d - V.d - V.w), o = V.du ? Math.hypot(V.du, Math.max(0, o0)) : o0; if (V.du && o < 14) continue; c = Math.min(c, o <= 0 ? V.bed : V.bed + 1.5 + o * (d < V.d ? Math.max(1.35, Math.min(6, (17 - V.bed) / (V.d - 15))) : 1.35)); } return c; };
    const lift = (u, s, d, h, sh, rrC) => { // v15.78f5 トンネルの山（坑口のまわりは左右へ下がる）と、坑口の手前の切り通し。地形と物の高さ(GH)で同じに
      const rs = s === (R.dir || 1), oq = row && row.length > 33 && row[rs ? 33 : 31] !== 255 && row[rs ? 33 : 31] < 40 && (row[rs ? 34 : 32] & 7) ? row[rs ? 33 : 31] * 5 : 0, oCap = oq >= 20 ? Math.max(0, Math.abs(d - oq) - 7) * 0.9 : 1e9; // v15.78f9 並ぶほかの線路も山にうめない
      const seaC = R.show || !sh ? 0 : Math.max(sh.shore != null ? Math.max(0, d - Math.max(16, sh.shore - 40)) * 1.15 : 0, sh.wt ? Math.max(0, d - Math.max(14, sh.wt.d - 42)) * 1.15 : 0); // v15.78f215 坑口の山も、海や川へはがけの坂で下りる（川の水が山の坂を上っていた：大歩危）
      if (tun) { const h0 = h, pw = portalW(u), sB = sideH(u, -s), hh = Math.max(30, sh ? (sB ? (sh.h1 + sB.h1) / 2 : sh.h1) : 30), top = Math.min(12.5 + (hh - 12.5) * pw, 12.5 + Math.max(0, portalD(u)) * 0.85); /* v15.78f348 坑口の上は、がけでなく山の坂で上がる（22mで90mも立ち上がる壁だった） */ let hT = Math.min(top - Math.max(0, d - (8 + 6 * pw)) * (0.22 - 0.1 * pw) - seaC, oCap); if (!R.show) { let lm = 1e9; for (const [sq, dd] of [[s, d], [-s, -d]]) for (const V of tunR(u, sq)) lm = Math.min(lm, V.bed + 3 + Math.hypot(V.du, Math.max(0, V.d - dd)) * 0.8); hT = Math.min(hT, Math.max(12.5 - Math.max(0, d - 8) * 0.22, lm)); } /* v15.78f439 川ぞいの山は、川から尾根まで1つの斜面に（線路の真上で山が四角く切り立っていた：高山） */ { const eu = Math.min(doE[0] != null ? u - x0 : 1e9, doE[1] != null ? x0 + RIDE_CH - u : 1e9); if (eu < 25) hT = Math.max(hT, Math.min(oCap, doM(u, s, d, h))); } if (d > 9) for (const V of tunR(u, s)) { const o0 = Math.max(V.d - d, d - V.d - V.w), o = V.du ? Math.hypot(V.du, Math.max(0, o0)) : o0; if (V.du && o < 14) continue; hT = Math.min(hT, o <= 0 ? V.bed : V.bed + 1.5 + o * (d < V.d ? Math.max(1.35, Math.min(6, (17 - V.bed) / (V.d - 15))) : 1.35)); if (V.du && o < 75) { const cp = V.bed + 3.2 + o * 0.85, ex = h - cp; if (ex > 0) h = cp + ex * 0.12 + ex * 0.88 * smo((o - 25) / 50); } } /* 坑口の上の土はのこし、川へは急な坂で。川が急に向きを変える所は、となりの水面からの距離でも下げる（縦すじの崖になった：白川口） */ { const eu = Math.min(doE[0] != null ? u - x0 : 1e9, doE[1] != null ? x0 + RIDE_CH - u : 1e9); if (eu < 25) hT = Math.max(hT, Math.min(oCap, rivM(u, s, d, h0, sh, smo((25 - eu) / 13)))); } /* v15.78f438 川ぞいの道のトンネル：口の上の山が川の所で削られ、坑門だけが宙に浮いた（高山） */ return Math.max(h, hT); } // v15.78f239 トンネルの山のわきにも、川を通す（川が、ダムのような山にふさがれて見えた：鶯巣）
      if (aprP == null) return h; const dp = Math.abs(aprP - u), apF = smo(1 - dp / 80), apD = (dbl && Math.sign(R.dz2) === s ? 8.2 : 4.2) + 0.8; if (apF <= 0 || d <= apD) return h;
      let cap = 1e9; if (rrC) { const e0 = rrC.d - rrC.w / 2 - 1.5, e1 = rrC.d + rrC.w / 2 + 1.5; const sl = 0.9 + 6 * smo(1 - dp / 12); cap = (d < e0 ? (e0 - d) * sl : d < e1 ? 0 : (d - e1) * sl) + (R.show ? 0 : Math.min(0, TH(u, s, rrC.d, sh))); /* v15.78f438 線路より低い道は、その低い高さのまま坑口へ（13m下の川ぞいの道が、坑口の前だけ土手にうまっていた：高山） */ } // 坑口の近くは道の両わきも切り立つ // 並ぶ道はうめない
      const hT = Math.min(Math.max(12.5 - Math.max(0, d - 8) * 0.22 - seaC, doM(u, s, d, h) - dp * 0.5), (d - apD) * (0.9 + 4 * smo(1 - dp / 20)), cap, oCap, !R.show && sh && sh.wt ? ((o) => o <= 0 ? h : Math.max(h, wLv(u, s, sh) + 2.5 + o * 1.35))(Math.max(sh.wt.d - d, d - sh.wt.d - sh.wt.w)) : 1e9 /* v15.78f434 坑口の手前の山も、川の所はあけておく（川の水が山といっしょに持ち上がり、丘をのぼっていた：水上） */); return R.show ? Math.max(h, apF * hT) : h >= 0 ? Math.max(h, apF * hT) : hT > h ? h + (hT - h) * apF : h; }; // v15.78f215 線路より低い土地（海や谷）からは、その高さから持ち上げる（0m から数えていて、海の中に線路と同じ高さの平らな台と垂直の壁ができていた：土佐佐賀・折居）
    // v15.78f365 村の家の庭：白っぽい土の庭と、門から道までの踏み跡（家が一面の草地に置いてあった）。手本：国土地理院の1974〜78年の空中写真（白馬・飯山）
    const topG = (tw) => { const TGn = tGA[tw]; return !TGn || !TGn.pos ? null : (u, z) => { const d = Math.abs(z - zc), fu = Math.max(0, Math.min(TGn.nu - 1.001, (u - x0) / RIDE_CH * (TGn.nu - 1))), a = Math.floor(fu), gu = fu - a, Y = (a2) => { const D = TGn.DU[a2]; let b = 0; while (b < TGn.nd - 2 && D[b + 1] < d) b++; const f = Math.max(0, Math.min(1, (d - D[b]) / Math.max(0.01, D[b + 1] - D[b]))); return TGn.pos[(a2 * TGn.nd + b) * 3 + 1] * (1 - f) + TGn.pos[(a2 * TGn.nd + b + 1) * 3 + 1] * f; }; const y = Y(a) * (1 - gu) + Y(a + 1) * gu + 1.07; return Math.min(y, GH(u, z) + 0.4); }; };
    const fldOff = (hx, hz, sd) => { const TG = tGrid[sd], fa = TG && TG.fdA && TG.fdA(); if (!fa || Math.abs(hz - zc) < 50) return; for (let a = 0; a < TG.nu; a++) for (let b = 0; b < TG.nd; b++) { const p = a * TG.nd + b; if (fa.array[p]) fa.array[p] *= smo((Math.hypot(TG.U[a] - hx, TG.DU[Math.min(a, TG.DU.length - 1)][b] - Math.abs(hz - zc)) - 15) / 8); } }; /* v15.78f429 家のまわりは庭の草地（田の色が庭まで入り、家が水につかって見えた：飯山） */
      const niwaAt = (x, z, onRoad, cvU, wH, rdO, gtL) => { if (!Q() || LIGHT() || R.show || tun || snowAmt(R, 0) > 0.4) return; const h = (k) => { const v = Math.sin(Math.round(sOf(x)) * 12.9898 + Math.round(z) * 78.233 + k * 37.7) * 43758.5453; return v - Math.floor(v); }, tw = Math.sign(z - zc) || 1, hw = Math.max(4, Math.min(8, (+wH || 9) / 2)); if (h(1) < 0.1) return;
      const xa = Math.max(x0 + 0.3, x - hw - 2.6 - h(2) * 2.4), xb = Math.min(x0 + RIDE_CH - 0.3, x + hw + 2.6 + h(3) * 2.4); let zf = z - tw * (7.6 + h(4) * 1.8); while (Math.abs(z - zf) > 4.2 && (onRoad(zf, 0.6) || Math.abs(zf - zc) < 7.5)) zf += tw * 0.4; const zb = z + tw * (4.6 + h(5) * 2), sh = sideH(x, tw), rd = rdO || (sh && sh.road); if (rd) { const lm = rd.d + (rd.w || 4) / 2 + (rdO ? 0 : 2.3); while (Math.abs(zf - zc) < lm && Math.abs(z - zf) > 4.2 && Math.abs(z - zc) > rd.d) zf += tw * 0.3; } /* 側溝にかぶせない */
      if (xb - xa < 5 || Math.abs(GH(x, zf) - GH(x, z)) > 1.6 || Math.abs(GH(xa, z) - GH(xb, z)) > 2) return; const c = ['#b7a583', '#ad9c7b', '#bcab8a', '#a59372'][Math.floor(h(6) * 4)]; const top = topG(tw); /* v15.78f409 描いた地面の網の目があらく、庭の土より上へ出た所は、その分だけ土を上げる（庭の前半分が草の下に消え、さかいが点々にちらついた：角館） */ YARD.ground({ g, GH, cvU, s: tw, top }, xa, xb, zf, zb, c, 1);
      if (rd) { const dr = Math.abs(zf - zc) - rd.d - (rd.w || 4) / 2, xg = Math.max(xa + 1.6, Math.min(xb - 1.6, rdO && R._doorX != null ? R._doorX : x + (h(7) - 0.5) * (rdO ? 0.8 : 5))), wl = rdO ? 2.5 : 1.5; if (dr > (rdO ? -0.5 : 0.8) && dr < 11 && !(rdO && R._gate)) { YARD.ground({ g, GH, cvU, s: tw, top }, xg - wl, xg + wl, zf - tw * (dr + 0.6), zf + tw * (rdO ? 3.2 : 1.4), c, 1); if (rdO && gtL) gtL.push([xg, zf + tw * 1.5]); /* v15.78f408 庭の土は側溝の手前まで。道へは、ふたの上を通す */ } else if (rdO && R._gate && Math.abs(R._gate[1] - zc) - rd.d - rd.w / 2 < 2.7) YARD.ground({ g, GH, cvU, s: tw, top }, R._gate[0] - 2.1, R._gate[0] + 2.1, zc + tw * (rd.d + rd.w / 2 - 0.9), R._gate[1] + tw * 1.6, c, 1); /* 道に近い門も、土で道へつなぐ（草で切れていた：白馬） */ } };
    const koiAt = (x, z, p) => { if (!KOI || SEASON !== 'spring' || !Q() || R.show) return; const q = Math.abs(Math.sin(Math.round(sOf(x)) * 0.917 + Math.round(z) * 2.31) * 24634.63) % 1; if (q > p * (window.__KOIK || 1)) return; const zs = z - Math.sign(z - zc) * 6.2, xs = x + (q * 53 % 1 < 0.5 ? 5.4 : -5.4); if (Math.abs(zs - zc) < 9 || Math.abs(GH(xs, zs) - GH(x, z)) > 1.2) return; KOI.put(g, xs, zs, q * 7919 % 1, Math.abs(Math.sin((R.Dtot || 1) * 0.0131)) < 0.55 ? 0 : Math.PI); }; /* v15.78f296 */
    const snT = [], snB = { bare: [[], [], [], [], []], bareF: [[], [], [], [], []], cedarS: [[], [], [], [], []], broad: [[], [], [], [], []], cedar: [[], [], [], [], []], leafA: [[], [], [], [], []], bareN: [[], [], [], [], []], kaju: [[], [], [], [], []] }, tGrid = {}, tGA = {}, tuftP = [], tuftN = [], tuftU = [], tuftC = [], tuftI = [], riceE = [], tahO = {};
    const snCard = (e, K2) => { if (e.kd) return MORI.card(e, snB[e.kd]); for (let j = 0; j < 2; j++) { const cx2 = Math.cos(e.r0 + j * 1.571) * e.w / 2, cz2 = Math.sin(e.r0 + j * 1.571) * e.w / 2, n0 = K2[0].length / 3; for (const [q, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { K2[0].push(e.X + cx2 * q, e.Y - 0.6 + y * (e.hh + 0.6), e.Z + cz2 * q); K2[1].push(0, 1, 0); K2[2].push((e.vt + (q + 1) / 2) / 2, y); K2[3].push(e.br, e.br * (e.ced ? 1 : 1.02), e.br * (e.ced ? 1 : 1.03)); } K2[4].push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3, n0, n0 + 2, n0 + 1, n0, n0 + 3, n0 + 2); } };
    const snMesh = () => { for (const kd of ['bare', 'bareF', 'cedarS', 'broad', 'cedar', 'leafA', 'bareN', 'kaju']) { const Q2 = snB[kd]; if (!Q2[4].length) continue; const ge = new T.BufferGeometry(); [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]].forEach(([nm, c], k) => ge.setAttribute(nm, new T.BufferAttribute(new Float32Array(Q2[k]), c))); ge.setIndex(Q2[4]); const m = new T.Mesh(ge, (kd === 'bare' || kd === 'bareF' || kd === 'bareN' ? M.trees.yama(kd !== 'bare', kd === 'bareN') : null) || (kd === 'kaju' ? kajuM().m : M.trees[kd])); m.userData.keep = true; G.add(m); } };
    const kajuM = () => { const cold = R.region === 'hokkaido' || R.region === 'snow' || SNOW_LAT > 35.75 || (SNOW_LAT > 35.3 && SNOW_LON > 137.5 && SNOW_LON < 138.3), kaki = !cold && SNOW_LAT > 35.25 && SNOW_LON < 138.6, w = SEASON === 'winter', bare = w && (cold || kaki), M3 = M.trees; return { warm: !cold && !kaki, bare, m: bare ? (snowAmt(R, 0) > 0.45 && M3.lowS) || M3.low : SEASON === 'autumn' || w ? (cold ? M3.apple : M3.mikan) : M3.fruit }; }; // v15.78f412 近い果樹園と同じ分け方（りんご・柿・みかん）
    const terrain = (s) => {
      const DS = [2, 6, 10, 14, 19, 25, 32, 40, 50, 62, 76, 92, 110, 130, 142, 155, 170, 185, 200, 220, 242, 265, 292, 320, 354, 390, 430, 470] /* v15.78f137 山の斜面は細かく、どの区画も同じ間隔に（となりの区画と間隔がちがい、境に縦の継ぎ目が立った） */, D0 = (tun ? [0].concat(DS) : DS).concat([4.2 + (dbl && Math.sign(R.dz2) === s ? 4 : 0)]).sort((a, b) => a - b) /* v15.74k9 線路の肩（のりの始まり） */, rrC = (sideH(cx, s) || {}).road, shC = R.show ? null : sideH(cx, s), wE = shC && shC.shore != null && shC.bw != null && (shC.bw > 0 || (!shC.port && !shC.lake)) /* v15.78f414 砂浜のない岸でも、網の目を岸の線にそわせる（階段のような岸になっていた） */ ? shC.shore + shC.bw : null, D1 = wE != null ? D0.concat([...(shC.bw > 2 && !LIGHT() ? [-45, -36, -28, -20, -16] : []) /* v15.78f416 砂と草のさかいも細かく（区画ごとに四角い段になっていた：田儀） */, -12, -6, 0, 6, 12].map((o) => wE + o).filter((x) => x > 5 && x < 470)).sort((a, b) => a - b) /* v15.78f114 線路から5m以内の地面の点まで消していて、浜のある海ぞいで窓のすぐ下に穴があき、空の青が板に見えた */ : D0 /* v15.78f23 波打ちぎわのまわりは細かく（浜の端がぎざぎざだった） */, wNr = shC && shC.wt && shC.wt.d < 130 && !rvP, D2 = wNr ? D1.concat([45, 56, 69, 84, 101, 120]).sort((a, b) => a - b) : rvP ? D1.concat([45, 56, 69, 84, 101, 120]).sort((a, b) => a - b) : D1, kbC = KABE && [-10, 0, 10, 20, 30, 40, 50, 60].some((o) => wlN(Math.round((x0 + o) / 10), s, 1) > 0), D3 = kbC ? D2.filter((x) => Math.abs(x - wlD(s)) > 0.85 && Math.abs(x - wlD(s) - 1.5) > 0.85).concat([wlD(s), wlD(s) + 1.5]).sort((a, b) => a - b) : D2, wtS = (() => { // v15.78f284 川岸の線に、地面の点をのせる。点は奥ほど5〜6mおきなので、岸が少し動いただけで水ぎわが次の点まで飛び、大きなV字に折れて見えた
        if (!wNr || wE != null || tun || shC.wt.w < 5) return null; const W0 = shC.wt; for (let u = x0; u <= x0 + RIDE_CH; u += 10) { const W = (sideH(u, s) || {}).wt; if (!W || Math.abs(W.d - W0.d) > 14 || Math.abs(W.d + W.w - W0.d - W0.w) > 16) return null; }
        const a = W0.d, b = W0.d + W0.w, nr = (x) => rrC && Math.abs(x - rrC.d) < rrC.w / 2 + 1.7; return { a, b, add: [a - 7.5, a - 5, a - 2.5, a + 0.5, b - 0.5, b + 2.5, b + 5, b + 7.5].filter((x) => x > 5.6 && !nr(x)) }; })(), D4 = wtS ? D3.filter((x) => !(x > 5.6 && ((x > wtS.a - 8.6 && x < wtS.a + 1.5) || (x > wtS.b - 1.5 && x < wtS.b + 8.6)))).concat(wtS.add).sort((a, b) => a - b) : D3, D = rrC ? D4.concat([-7, -1.3, 0, 1.3, 7].map((o) => rrC.d + Math.sign(o) * (rrC.w / 2) * (o !== 0) + o)).filter((x) => x >= 0 && x <= 470).sort((a, b) => a - b).filter((x, j, A) => j === 0 || x - A[j - 1] > 0.8) : D4.filter((x, j, A) => j === 0 || x - A[j - 1] > 0.8), U = []; // v15.74k8 道の両端に地形の段を足す
      for (let u = x0; u <= x0 + RIDE_CH + 0.01; u += 5) U.push(u);
      const sandC = sandHex(R), pos = [], col = [], uv = [], rvd = [], wsh = [], idx = [], idxF = [], cyV = [], fdV = [], fsV = [], cityG = !R.show && !tun && !!M.terrG && snowAmt(R, 0) <= 0.45, fv = [], nd = D.length, gOK = !R.show && !tun && !!M.terrG && (snowAmt(R, 0) <= 0.5 || !!M.snowG), lOK = !R.show && !!M.landM && snowAmt(R, 0) <= 0.5 && !(SNOW_K > 0), lAu = []; let rvN = 60; let water = null;
      const wLo = rrC ? rrC.d + rrC.w / 2 + 7.5 : wE != null ? Math.min(14, Math.max(8, wE - 4)) : 14, warp = wE != null && wE > wLo + (rrC ? 0.2 : 3) /* v15.78f416 道のすぐ先が岸の所も */ && wE < 455, rh = rrC ? rrC.w / 2 + 1.3 : 0, sh4 = 4.3 + (dbl && Math.sign(R.dz2) === s ? 4 : 0);
      const dOf = (sh, ed) => { if (!warp && !rrC && !(wtS && sh && sh.wt)) return D; const A = [[0, 0]]; // v15.78f116 地面の網の目を波打ちぎわの曲がりに、v15.78f118 並ぶ道の曲がりにもそわせる（元の距離→この場所での距離）
        if (rrC && sh && sh.road) A.push([sh4, sh4], [rrC.d - rh, Math.max(sh4 + 0.5, sh.road.d - rh)], [rrC.d + rh, Math.max(sh4 + 0.5 + rh * 2, sh.road.d + rh)]); else A.push([wLo, wLo]); if (!warp) { const e = A[A.length - 1], q = Math.max(e[0], e[1]) + 45; if (q < 400) { const Q = ed && !tun && !rvP && DS.find((x) => x >= Math.max(q - 39, 32)) || Math.max(130, q); /* v15.78f295 区画の端の列は、道のすぐ先から決まった距離に */ A.push([Q, Q]); } } /* v15.78f137 道にそわせるのは道のまわりだけ。その先の山は、どの区画も同じ距離の点に（区画の境で点の位置がずれ、山に縦の継ぎ目と裂け目ができていた） */
        if (warp) { const lo = A[A.length - 1][1] + (rrC ? 6 : 2.5), w = Math.max(lo, Math.min(455, sh && sh.shore != null ? sh.shore + (sh.bw || 0) - 0.05 /* v15.78f416 岸の点はいつも陸の側に（護岸の壁の内がわへ水が入っていた：千綿） */ /* v15.78f414 ちょうど境の点が、端数で浜になったり海になったりして、岸が階段になっていた（折居） */ : 455)); A.push([wE, w]); } A.push([470, 470]);
        if (wtS && sh && sh.wt) { const W = sh.wt, a = W.d, b = W.d + W.w, rd = rrC && sh.road; for (const [x, y] of [[wtS.a - 7.5, a - 7.5], [wtS.a + 0.5, a + 0.5], [wtS.b - 0.5, b - 0.5], [wtS.b + 7.5, b + 7.5]]) { if (x < 5.6 || y < 5.4 || (rd && (Math.abs(x - rrC.d) < rh + 0.4 || Math.abs(y - sh.road.d) < rh + 0.4))) continue; let k = 0; while (k < A.length && A[k][0] < x) k++; if (k && (x - A[k - 1][0] < 0.3 || y - A[k - 1][1] < 0.3)) continue; if (k < A.length && (A[k][0] - x < 0.3 || A[k][1] - y < 0.3)) continue; A.splice(k, 0, [x, y]); } }
        return D.map((d) => { if (d < 7 && kbC) return d; let k = 1; while (k < A.length - 1 && d > A[k][0]) k++; const [a0, b0] = A[k - 1], [a1, b1] = A[k]; return d >= 470 ? d : b0 + (d - a0) * (b1 - b0) / Math.max(0.01, a1 - a0); }); }, DU = []; // v15.78f116 地面の網の目を、波打ちぎわの曲がりにそわせる（岸がのこぎりの歯のようにぎざぎざだった）
      // v15.78f124 土地の種類の境を、線路と直角の直線でなく波打たせる（100mごとの行の境で、山の森と草地が縦の線ですぱっと分かれていた）。町・川・浜・海はそのまま
      // v15.78f154 この場所の町らしさ（前後150m・両側の土地のうち、建物・道・線路の割合。0〜0.8）。R.urban は乗った区間全体の値で、伊丹の町が田舎の草地になっていた
      const twM = new Map(), twn = (u) => { let v = twM.get(u); if (v !== undefined) return v; let w = 0, b = 0; for (let p = Math.ceil((u - 150) / 50) * 50; p < u + 150; p += 50) { const k = 1 - Math.abs(u - p) / 150; for (const sd of [-1, 1]) { const q = sideH(p, sd); if (!q || !q.c) continue; for (let i = 0; i < 3; i++) { w += k; if (q.c[i] >= 7 && q.c[i] <= 9) b += k; } } } v = w ? Math.max(0, Math.min(0.8, (b / w - 0.45) * 2.6)) : 0; twM.set(u, v); return v; };
      const rivC = (c, sh, u, d) => { /* v15.78f358 川のます（100m四方）は、本物の川が細い所では、手前の岸もまるごと暗い川原の色になり、田の中に暗い四角が見えた（木曽福島）。水より手前は、となりのますの田畑の色に */ if ((c !== 11 && c !== 12) || R.show || !sh.wt || d > sh.wt.d - 5) return c; const dry = (v) => v !== 11 && v !== 12 && v !== 14 && v !== 15; const e = [clsAt(sh, 60), clsAt(sh, 120)].reverse().find(dry); if (e !== undefined && e !== 7) return e; for (const o of [-100, 100, -200, 200]) { const q = sideH(Math.round((u + o) / 10) * 10, s), v = q ? clsAt(q, d) : 12; if (dry(v) && v !== 7) return v; } return c; };
      const shJ = new Map(), fixC = (c) => c === 7 || c === 16 || c === 17 || c === 18 || c === 11 || c === 12 || c === 14 || c === 15, hiC = (c, h) => ((c === 11 || c === 12) && h > 4 ? 5 : c), clsJ = (c0, u, d, off, h) => { const c = hiC(c0, h); if (R.show || d < 30 || fixC(c)) return c; const uj = Math.round((u + off + (fbm(u / 38 + 1, s * d / 38 + 9) - 0.5) * 150) / 10) * 10; let q = shJ.get(uj); if (q === undefined) shJ.set(uj, q = sideH(uj, s)); if (!q) return c; const v = hiC(clsAt(q, Math.max(20, d + (fbm(u / 45 + 20, s * d / 45) - 0.5) * Math.min(70, d * 0.4))), h); return fixC(v) || (v === 5 && d < 60) ? c : v; };
      // v15.78f295 区画の端の列は、どの区画にもある決まった距離の点（DS）をまっすぐ結んだ高さに（道にそわせた点の位置が区画ごとにちがい、境に1〜2mの段の壁が立っていた：遠野）
      const edH = (u, d, h, sh) => { if (R.show || tun || rvP || wE != null || (u !== U[0] && u !== U[U.length - 1]) || d <= 32 || d >= 200) return h; const rd = sh && sh.road, W = sh && sh.wt, d0 = Math.max(32, rd ? rd.d + rd.w / 2 + 6 : 0); if (d <= d0 || (W && d > W.d - 14 && d < W.d + W.w + 14)) return h;
        let k = 1; while (k < DS.length - 1 && DS[k] < d) k++; const a = DS[k - 1], b = DS[k], H = (x) => lift(u, s, x, TH(u, s, x, sh), sh, rd), f = (d - a) / (b - a), hc = H(a) * (1 - f) + H(b) * f; return h + (hc - h) * smo((d - d0) / 8); };
      const edOK = !R.show && !tun && !rvP && wE == null, edC = R.edC || (R.edC = new Map()), edO = (u) => { if (!edOK || (u !== U[0] && u !== U[U.length - 1])) return null; const o = edC.get(`${u}|${s}`); return o && o.x0 !== x0 ? o : null; };
      const gwD = (sh, u, d) => !!(UMIGAN && !R.show && !inStation && !arr && !brg && sh && !sh.lake && !sh.road && sh.shore != null && sh.shore < 40 && d < sh.shore - 1.5 && hsOf(u, s) <= UMH && [14, 15].includes(clsAt(sh, d))); // v15.78f414 護岸の壁より手前は、砂でなく草の土手
      const shoreU = []; // v15.78f3 波打ちぎわ（u ごとの海のはじまり、何番目の点か）
      for (const u of U) { const F = R.F(u), sh = sideH(u, s), el = elU(u), sn = Math.sin(F.phi), cs = Math.cos(F.phi); shoreU.push(null);
        let Dd = dOf(sh, u === U[0] || u === U[U.length - 1]); if (Dd === D) Dd = D.slice(); { const o = edO(u); if (o) { const rd = sh && sh.road; for (const [e, e2] of rd ? [[24, Math.min(205, rd.d - rd.w / 2 - 1.8)], [Math.max(24, rd.d + rd.w / 2 + 1.8), 205]] : [[24, 205]]) { if (e2 - e < 8) continue; const i0 = Dd.findIndex((d) => d > e), i1 = Dd.findIndex((d) => d > e2), n = i1 - i0, P = o.c.filter((q) => q[0] > e && q[0] <= e2); /* となりの端の点と同じ場所に、点を置き直す（多ければ、ほぼまっすぐな所からへらし、足りなければ広い間に足す） */
          if (i0 > 0 && i1 > 0 && n > 2 && P.length > 1) { while (P.length > n) { let m = 1e9, q = 0; for (let i = 0; i < P.length; i++) { const A = P[i - 1], B = P[i + 1], C = P[i], v = A && B ? Math.abs(A[1] + (B[1] - A[1]) * (C[0] - A[0]) / (B[0] - A[0]) - C[1]) : 9; if (v < m) { m = v; q = i; } } P.splice(q, 1); } while (P.length < n) { let m = 0, q = 1; for (let i = 1; i < P.length; i++) if (P[i][0] - P[i - 1][0] > m) { m = P[i][0] - P[i - 1][0]; q = i; } P.splice(q, 0, [(P[q][0] + P[q - 1][0]) / 2, (P[q][1] + P[q - 1][1]) / 2]); } if (P[0][0] - Dd[i0 - 1] > 0.3 && Dd[i1] - P[n - 1][0] > 0.3) for (let i = 0; i < n; i++) Dd[i0 + i] = P[i][0]; } } } } DU.push(Dd); let hP = null, dP = 0, cliffB = false, bkH = null, bkD = 0, loH = 0; for (let bi = 0; bi < nd; bi++) { const d = Dd[bi], h = edH(u, d, lift(u, s, d, TH(u, s, d, sh), sh, (sh || {}).road), sh), stp = hP != null && d - dP > 1 ? Math.abs(h - hP) / (d - dP) : 0; hP = h; dP = d; if (d > 30 && h < loH) loH = h; const hV = d > 60 ? h - loH : h; /* v15.78f353 谷の底からの高さ。線路より低い谷の向こうの斜面が、横長の草の帯で残っていた（白川口。1970年代の空中写真では、川ぎわの家と畑のほかは林） */
          const wd = brg ? (brRun.river || rvP ? 1 : 1 - 0.25 * Math.min(1, d / 470)) : d < 45 ? 1 : d < 110 ? 1 - (d - 45) / 65 : 0, y = -1.07 + (rvP ? rvH(u, s, d, h - el * wd, sh) : h - el * wd); // v15.74z15 鉄橋の谷は線路と直角に（川の流れの向き）
          pos.push(F.x + s * d * sn, y, F.z + s * d * cs); uv.push(u, s * d); { let q = 60, wq = 0; if (gOK && d > 6) { let lv = rvP ? rvY(u, s) : 1e9; if (rvP) q = rvD(u, s, d); const W = sh && sh.wt; if (W) { const o = Math.max(W.d - d, d - W.d - W.w); if (o < q) { q = o; lv = wLv(u, s, sh) + 0.95; if (rvP) lv += (rvP.yW - lv) * rvK(u); } } if (q < -1 && d > 12) { bkH = y; bkD = d; } /* 川の底：この先が向こう岸 */ if (q < 40) wq = Math.max(0, Math.min(14, 10 - (y - lv))); if (q < 40) q += Math.max(0, y - lv - 1.4) * 5; /* 水面より高い崖には石の絵を付けない */ if (q < 40 && !rvP && clsAt(sh, d) === 7) q = 60; q = Math.max(-20, Math.min(60, q - 4.5)); if (q < rvN) rvN = q; } rvd.push(q); wsh.push(wq); }
          const tT = tun && !R.show && d <= 14.5 && h > 6, c = tT ? 5 : gwD(sh, u, d) ? 0 : clsJ(rivC(clsAt(sh, d), sh, u, d), u, d, 0, h), n = fbm(u / 23 + 7, s * d / 23), lkG = !!(sh && sh.lake) && (c === 14 || c === 15); /* v15.78f330 湖の岸は砂浜でなく草地 */ let hex = tT ? TCOL[5] /* v15.78f219 トンネルの真上は林（左右で色がちがい、まん中に縦の境が見えた） */ : d < 9 && c < 17 ? '#6d7550' : TCOL[c] || TCOL[0]; if (c === 14 && R.dune && !R.show) hex = n > 0.55 ? '#d8c597' : n > 0.4 ? '#cfba8a' : '#dccc9f'; else if (c === 14 && (R.show || (sh && hsOf(u, s) > 6))) hex = n > 0.5 ? '#8f8a7e' : '#a39d8e'; /* v15.78f40 崖の下の浜は全国で石の浜 */ else if (c === 14 || (c === 15 && !R.show)) hex = lkG ? (n > 0.5 ? '#66744a' : '#5f6a44') : sandC; const abS = c === 14 && !R.show ? h + (sh ? hsOf(u, s) : 0) : 0, sandy = !R.show && !lkG && (c === 14 ? R.dune ? h < 12 : abS <= 4.5 : c === 15 && !cliffB); if (c === 14) cliffB = !sandy; if (c === 14 && !R.show && !R.dune && (h > 3 || abS > 4.5)) hex = stp > 0.3 || h > 9 ? TCOL[5] : TCOL[0]; if (c === 15 && cliffB && !lkG) hex = '#7d776a'; /* v15.78f214 海より4.5mより高い所は、がけの上の草地（砂の壁になっていた：土佐佐賀・折居） */ /* 線路より高い所の「浜」は草か森（青海川の先で山の斜面が砂色になっていた） */ // v15.78f3 見本の区間の浜は石の浜（根府川・真鶴）
          if ((c === 0 || c === 6 || c === 9 || c === 10 || c === 13) && (h > (R.sea && (R.sea[1] || R.sea[-1]) ? 9 : 18) || (stp > 0.55 && Math.abs(h) > 6 && d > 20))) hex = TCOL[5]; else if ((c === 1 || c === 2 || c === 4) && stp > 0.28 && h > 9 && d > 20) hex = TCOL[5]; else if (!R.show && !R.aso && d > 60 && c !== 3 && c !== 5 && c !== 14 && c !== 15 && stp > (c === 7 ? 0.34 : 0.24) + (n - 0.5) * 0.2 && (c === 7 ? h : hV) > (c === 7 ? 12 : 5) + (n - 0.5) * 8) hex = TCOL[5]; else if (!R.show && c === 7 && d > 60 && stp > 0.2 && h > 6) hex = n > 0.5 ? '#5f7148' : '#66784a'; /* v15.78f308 町の中の丘の斜面は、灰色の土でなく草と林（はげた砂利の山に見えた：木曽福島） */ /* v15.78f137 川や田のうしろの山の斜面は、すそから森（ゴルフ場のような一面の草山に見えた） */ else if (!R.show && ((c === 11 || c === 12) ? h > 4 : (c === 1 || c === 2 || c === 4) && (h > 22 || (hV > 22 && stp > 0.12)) && d > 60)) hex = TCOL[5]; /* v15.78f120 川のますの中の山と、線路よりずっと高い田畑のますも森 */ /* v15.78f31 急な斜面（崖）は草でなく森 */ /* v15.78f26 海ぞいの山の斜面は森（青海川で草原に見えた） */ if (bkH != null && !R.show && !(stp > 0.45 && snowAmt(R, h) > 0.45) /* 雪の急な壁には立てない */ && d > 28 && hex !== TCOL[5] && (c === 0 || c === 3 || c === 6 || c === 9 || c === 10 || c === 11 || c === 12 || c === 13)) { const up = y - bkH - 1.2; if (up > 3 + (n - 0.5) * 5 && up / (d - bkD) > 0.15 + (n - 0.5) * 0.12) hex = TCOL[5]; } /* v15.78f268 川の向こう岸から上がる斜面は、水ぎわの近くから林（1970年代の空中写真。芝生の坂に見えていた） */ if (!R.show && hex !== TCOL[5] && d > (tun ? 14 : 20) && h > 6 && c !== 3 && c !== 14 && c !== 15 && c < 16) { const su = tun ? 1 : Math.abs(TH(u + 12, s, d, sh) - TH(u - 12, s, d, sh)) / 24; if (tun || su > 0.36 + (n - 0.5) * 0.16) hex = TCOL[5]; } /* v15.78f341 線路と直角の向きの急な斜面も林（線路にそう向きの傾きだけを見ていた。トンネルの上の山は、まわりが田畑でも林。定規で引いたような、はげた斜面だった：木曽福島） */ if (R.aso && hex === TCOL[5] && h > 6) hex = SEASON === 'autumn' ? '#a39a5c' : SEASON === 'winter' ? '#a29672' : SEASON === 'spring' ? '#6f8a3c' : '#7f9a48'; /* v15.78f52 阿蘇の外輪山・カルデラは草原（野焼きの草地、秋はすすき） */ if (CHA && R.tea && !R.show && !tun && (c === 4 || c === 2) && d > 24) { if (h > 5 && d > 60 && CHA.grove(sOf(u), d, s) || stp > 0.5) hex = TCOL[5]; else hex = n > 0.5 ? '#8a7f58' : '#7c7650'; } /* v15.78f413 茶どころ：茶畑の台地と、間の林 */ if (KAJU && !R.show && !R.aso && !tun && d > 152 && (c === 3 || (c === 4 && !R.tea)) && hex !== TCOL[5]) { if (h > 6 && KAJU.grove(sOf(u), s * d)) hex = TCOL[5]; else hex = n > 0.52 ? '#6f7146' : '#7a744e'; } /* v15.78f412 奥の果樹園の丘は、段々の畑と林 */ const fo = hex === TCOL[5] && (d > 14 || tT) && (R.show || d > 38 || h > 2.5); /* v15.78f125 線路わきの平らな林の下は、こずえの絵でなく草地に（地面に黒いしみが付いて見えた） */ if (!fo && hex === TCOL[5] && d > 14 && !R.show) hex = n > 0.5 ? '#5f7148' : '#66784a'; if (fo) hex = SEASON === 'winter' ? (h > 70 ? '#4a524c' : '#585e56') : (h > 70 ? '#4a6a45' : '#55744a'); fv.push(fo ? 1 : 0);
          const stF = !R.show && !tun && c === 7 && d > 120 ? Math.max(stp, Math.abs(TH(u, s, d + 40, sh) - TH(u, s, d, sh)) / 40, Math.abs(TH(u + 25, s, d, sh) - TH(u - 25, s, d, sh)) / 50) : stp; if (c === 7 && !fo && d > 120 && stF > 0.16) hex = n > 0.5 ? '#5f7148' : '#66784a'; /* v15.78f308 丘のすそ・肩も（点と点の間が広く、灰色が斜面にのびていた） */
          const cc = tcol(hex), k = 0.8 + n * 0.42 + (nz2(u / 6.3 + 3, s * d / 6.3 + 11) - 0.5) * 0.16; let cr = cc.r * k, cg = cc.g * k, cb = cc.b * k; // v15.74k4 細かいまだら
          fdV.push(0); fsV.push(!fo && !R.show && !tun && (c === 1 || c === 2) && d > 9 && h < 18 && snowAmt(R, h) > 0.5 ? (c === 1 ? 1 : 0.6) * smo((d - 9) / 8) * (1 - smo((Math.max(stp, u > x0 ? Math.abs(y - pos[pos.length - 2 - nd * 3]) / 5 : 0) - 0.03) / 0.05)) * Math.max(0, Math.min(1, (rvd[rvd.length - 1] - 5) / 10)) : 0); /* v15.78f429 村のますの、線路から離れた所は、家のまわりも田や畑に（奥の平野が一面の草地だった：日田・長岡） */ const cV = (c === 8 || (c === 10 && !(R.urban > 0.3))) && !R.show && !tun && d > 176 && twn(u) < 0.25 && R.region !== 'hokkaido' ? (Math.abs(Math.sin(Math.floor(u / 95) * 47.3 + Math.floor(d / 80) * 91.1 + s * 5.7) * 7351.3) % 1 < 0.82 ? 1 : 2) : c; if (!fo && (cV === 1 || cV === 2 || cV === 4) && h < 18) { const spc = R.show || bi < 1 || bi > nd - 2 ? 0 : (Dd[bi + 1] - Dd[bi - 1]) / 2, kF = R.show ? 0 : Math.max(smo((spc - 7) / 8), smo((d - 40) / 24)), _f = fdV[fdV.length - 1] = R.show || tun ? 0 : (cV === 1 ? 1 : -1) * kF * smo((d - 75) / 25) /* 近い草の斜面に数本だけ出ると、タイヤの跡に見えた（松本） */ * (1 - smo((Math.max(stp, u > x0 ? Math.abs(y - pos[pos.length - 2 - nd * 3]) / 5 : 0) - 0.1) / 0.08)) * Math.max(0, Math.min(1, (rvd[rvd.length - 1] - 5) / 10)) * Math.max(0, 1 - 2 * snowAmt(R, h)), PU = cV === 1 ? 28 : 19, PD = cV === 1 ? 21 : 13, sd = s * d, pu = Math.floor(u / PU), pd = Math.floor(sd / PD), hs = Math.abs(Math.sin(pu * 127.1 + pd * 311.7 + s * 17) * 43758.5) % 1; // 田畑は区画ごとの色（パッチワーク）と畦
            const sW = cV === 1 && SEASON === 'spring' && !R.show ? smo((d - 100 + (n - 0.5) * 70) / 60) : 1; /* v15.78f358 春の水田の青白い色が、150mの所で急に始まって、川ぞいの白いもやに見えた（木曽福島）。だんだんに */
            const wF = cV === 1 || R.show ? 0 : Math.max(smo((d - 80) / 60), kF) * 0.9; const pcOf = (pal) => { let pc = !wF ? tcol(pal[Math.floor(hs * pal.length)]) : ((a) => { const m = { r: 0, g: 0, b: 0 }; for (const q of pal) { const e = tcol(q); m.r += e.r / pal.length; m.g += e.g / pal.length; m.b += e.b / pal.length; } { const e = tcol(SEASON === 'winter' ? '#8a8260' : SEASON === 'autumn' ? '#7a7a48' : '#637446'), k = 0.5 + 0.5 * smo((stp - 0.08) / 0.1); m.r += (e.r - m.r) * k; m.g += (e.g - m.g) * k; m.b += (e.b - m.b) * k; } return { r: a.r + (m.r - a.r) * wF, g: a.g + (m.g - a.g) * wF, b: a.b + (m.b - a.b) * wF }; })(tcol(pal[Math.floor(hs * pal.length)])) /* v15.78f352 遠い畑は点の間が広く、1点だけの土の色が、山の草地に赤茶のしみになってにじんだ（白川口） */; if (cV === 1 && kF > 0) { const q = tcol(pal[Math.floor(Math.abs(Math.sin(Math.floor(u / 90 + 0.3) * 91.7 + Math.floor(sd / 75) * 211.3 + s * 5) * 43758.5) % 1 * pal.length)]), m = [0, 0, 0]; for (const e0 of pal) { const e = tcol(e0); m[0] += e.r / pal.length; m[1] += e.g / pal.length; m[2] += e.b / pal.length; } pc = { r: pc.r + (m[0] * 0.65 + q.r * 0.35 - pc.r) * kF, g: pc.g + (m[1] * 0.65 + q.g * 0.35 - pc.g) * kF, b: pc.b + (m[2] * 0.65 + q.b * 0.35 - pc.b) * kF }; } return pc; }; let pc = pcOf(cV !== 1 ? LAND_FIELD : sW > 0 ? LAND_PADDY : SPR_AZE); if (sW > 0 && sW < 1) { const g0 = pcOf(SPR_AZE); pc = { r: g0.r + (pc.r - g0.r) * sW, g: g0.g + (pc.g - g0.g) * sW, b: g0.b + (pc.b - g0.b) * sW }; } const eu = Math.min(u - pu * PU, (pu + 1) * PU - u), ed = Math.min(sd - pd * PD, (pd + 1) * PD - sd), minE = Math.min(eu, ed), aze = (minE < 2.6 ? 0.58 : (cV === 1 && minE < 4.8 ? 0.2 : 0)) * (1 - kF); /* v15.78f356 遠くは地面の点の間が奥行きに15m以上あき、28mごとのあぜと田の色が、放射状のすじにのびていた（木曽福島）。大きなまとまりの色だけにする */
            const kk = cV === 1 ? 0.76 + n * 0.46 + (nz2(u / 9.1 + 13, sd / 9.1 + 5) - 0.5) * 0.16 : 0.9 + n * 0.2; cr = cr * 0.34 + pc.r * kk * 0.66; cg = cg * 0.34 + pc.g * kk * 0.66; cb = cb * 0.34 + pc.b * kk * 0.66; if (aze) { const az = tcol('#5f6d42'); cr += (az.r - cr) * aze; cg += (az.g - cg) * aze; cb += (az.b - cb) * aze; } } // v15.78f92 水田の頂点色に自然な濃淡と畦ぎわの影を足す（黄緑のベタ塗りに見えていた）
          else if (!fo && (c === 8 || c === 9 || c === 10 || c === 6)) { const m = Math.max(0, Math.min(1, (fbm(u / 14 + 5, s * d / 14 + 2) - 0.38) / 0.22)) * 0.65, gr = tcol(TCOL[0]); cr += (gr.r * k - cr) * m; cg += (gr.g * k - cg) * m; cb += (gr.b * k - cb) * m; } // 空き地や線路わきの土地に草のまだら
          if (cityG && !fo && sandy) { const e = sh && sh.shore != null ? sh.shore + (sh.bw || 0) - d : 0; cyV.push(c === 15 ? -1 : -(0.5 + 0.5 * Math.max(0, 1 - Math.max(0, e) / 40)) * Math.max(0.34 + 0.66 * smo((d - 14) / 30), Math.min(1, 1.25 - Math.max(0, e) / 7) /* v15.78f414 せまい浜も、水ぎわは砂 */)); } else cyV.push(cityG && !fo && (c === 16 || c === 17) ? Math.max(0, Math.min(1, (d - 3) / 4)) * Math.max(0, 1 - 2 * snowAmt(R, h)) * (c === 17 ? 1.3 : 0.95) : cityG && !fo && (c === 7 || c === 8 || c === 9 || (c === 10 && twn(u) > 0)) && stp < 0.5 ? ((h > 5 && d > 40) || d > 120 ? Math.max(0, Math.min(1, (0.24 - stF) / 0.14)) : 1) * Math.max(0, Math.min(1, (d - 3) / 4)) * Math.max(0, 1 - 2 * snowAmt(R, h)) * (c === 7 ? 0.62 + 0.38 * Math.max(0, Math.min(1, (R.urban - 0.1) / 0.35), twn(u)) : Math.max(0, Math.min(1, (R.urban - 0.3) / 0.15), twn(u))) : 0); /* v15.78f154 建物の多い土地(7)は、町の大きさによらず土と砂利をまぜる（伊丹の町が芝生の丘に見えた） */ // v15.78f145 都会の空き地・線路の用地・家のまわりは、草でなく土まじりの砂利（山手線の窓の下が一面の芝生だった）
          { const sn = c === 15 ? 0 : snowAmt(R, h) * (fo ? 0.68 : 0.94) * (0.85 + n * 0.3) * (sandy && c === 14 && sh && sh.shore != null ? 0.06 + 0.94 * smo((sh.shore + (sh.bw || 0) - d - 5 - n * 9) / 9) : 1) /* v15.78f214 波のとどく所は雪がとける */; if (sandy && c === 14 && sn < 0.4 && snowAmt(R, h) > 0.3) { cr *= 0.6; cg *= 0.62; cb *= 0.64; } if (sn > 0) { cr += (0.94 - cr) * sn; cg += (0.96 - cg) * sn; cb += (0.99 - cb) * sn; } else if (SEASON === 'winter' && !fo && c !== 15 && c !== 14 && c !== 18) { const st2 = tcol('#9a8b68'), w2 = 0.76; /* v15.78f149 冬の草地は枯れ色に（1月の関東・関西が緑の芝生だった） */ cr += (st2.r * k - cr) * w2; cg += (st2.g * k - cg) * w2; cb += (st2.b * k - cb) * w2; } else if (fo && (SEASON === 'winter' || (SEASON === 'autumn' && !lOK))) { const wt = SEASON === 'winter' ? 0.38 * (0.6 + n * 0.8) : Math.min(0.85, Math.max(0, n - 0.3) * 1.5), st3 = tcol(SEASON === 'winter' ? '#6a6050' : n > 0.66 ? '#a8402a' : n > 0.52 ? '#b0702a' : '#a8983a'); /* v15.78f59 秋の山の紅葉を強く（乗り鉄の感想：紅葉がない） */ cr += (st3.r - cr) * wt; cg += (st3.g - cg) * wt; cb += (st3.b - cb) * wt; } } // v15.78f93/f96 冬の川岸・渓谷の草地にも雪をのせる（水面自体はM.waterが上に乗るので川岸の雪の境目が出ない）
          if (SEASON === 'autumn' && !fo && c !== 15 && c !== 14 && c !== 11 && c !== 12 && c !== 7 && c !== 18 && !(c === 1 || c === 2 || c === 4)) { const la = SNOW_LAT || 36, w5 = Math.min(0.9, (la >= 41 ? 0.72 : la >= 38.5 ? 0.32 : la >= 36 ? 0.24 : 0.2) * (0.75 + n * 0.5)), st5 = tcol(n > 0.55 ? '#ad9a58' : '#9c8f55'); cr += (st5.r * k - cr) * w5; cg += (st5.g * k - cg) * w5; cb += (st5.b * k - cb) * w5; } // v15.78f88 秋の草地は北ほど枯れ色・すすき色に（北海道の10月が夏の緑の芝生に見えた）
          if ((SEASON === 'summer' || SEASON === 'spring') && c !== 15 && c !== 14 && c !== 11 && c !== 12 && c !== 7 && c !== 18 && !(c === 1 || c === 2 || c === 4) || ((SEASON === 'summer' || SEASON === 'spring') && fo)) { const st4 = tcol(fo ? (SEASON === 'summer' ? '#2f5a2a' : '#7aa04a') : SEASON === 'summer' ? '#4f8a34' : '#7fa24c'), w4 = fo ? (SEASON === 'summer' ? 0.25 : 0.32 * (0.5 + n)) : SEASON === 'summer' ? 0.3 : 0.26; cr += (st4.r * k - cr) * w4; cg += (st4.g * k - cg) * w4; cb += (st4.b * k - cb) * w4; } // v15.78f59 夏は濃い緑の草と森、春は若葉の新緑（夏・春が秋と同じ色だった）
          if (!fo && d > 30 && !fixC(c) && c !== 1 && h > 3 && (clsJ(c, u, d, 22, h) === 5 || clsJ(c, u, d, -22, h) === 5)) { const q = tcol(SEASON === 'winter' ? '#585e56' : SEASON === 'autumn' ? '#6f6a38' : '#456a38'), w = 0.5 * (1 - snowAmt(R, h)); cr += (q.r * k - cr) * w; cg += (q.g * k - cg) * w; cb += (q.b * k - cb) * w; } // 森のへりの草地は、やぶの色を混ぜる
          col.push(cr, cg, cb); lAu.push(SEASON === 'autumn' && !R.aso ? (1 - Math.min(1, snowAmt(R, h))) * Math.max(0.55, Math.min(1, 0.68 + ((SNOW_LAT || 36) - 34.5) * 0.08)) /* 10月は、北ほど濃く染まる */ : SEASON === 'winter' ? -(0.3 + 0.7 * Math.max(0, Math.min(1, (37.5 - SNOW_LAT) / 3.5))) : 0);
          if (c === 15 && (!water || d < water)) water = d; if (c === 15 && shoreU[shoreU.length - 1] == null) shoreU[shoreU.length - 1] = bi; } 
        if (edOK && (u === U[0] || u === U[U.length - 1])) { // v15.78f295 となりの区画が先にできていたら、その端の線の上に点をのせる（道の先の土手で、点の置き方がちがい、壁が立っていた）
          const Cm = edC, ky = `${u}|${s}`, o = Cm.get(ky), b0 = pos.length / 3 - nd; if (!o) Cm.set(ky, { x0, c: Dd.map((d, b) => [d, pos[(b0 + b) * 3 + 1]]) });
          else if (o.x0 !== x0) { let k = 1; for (let b = 0; b < nd; b++) { const d = Dd[b]; if (d < 24 || d > 200) continue; while (k < o.c.length - 1 && o.c[k][0] < d) k++; const A = o.c[k - 1], B = o.c[k], q = (b0 + b) * 3 + 1, dy = A[1] + (B[1] - A[1]) * (d - A[0]) / Math.max(0.01, B[0] - A[0]) - pos[q]; if (Math.abs(dy) < 6) pos[q] += dy * smo((d - 24) / 6); } } } }
      let fw = null; if (lOK) { const nu = U.length; fw = new Float32Array(nu * nd); const c0 = col.slice(); // v15.78f131 森と草地の境をぼかす（区画の端の列は、となりと同じ値になるよう線路と直角の向きだけ）
        for (let a = 0; a < nu; a++) for (let b = 0; b < nd; b++) { const r = Math.min(2, a, nu - 1 - a), i0 = a * nd + b; let w = 0, f = 0, x = 0, y = 0, z = 0; for (let i = -r; i <= r; i++) for (let j = -1; j <= 1; j++) { if (b + j < 0 || b + j >= nd) continue; const q = (a + i) * nd + b + j, k = j ? 0.5 : 1; w += k; f += fv[q] * k; x += c0[q * 3] * k; y += c0[q * 3 + 1] * k; z += c0[q * 3 + 2] * k; }
          fw[i0] = f / w; if (b < nd - 1 && !fv[i0] && fv[i0 + 1] && Math.abs(pos[i0 * 3 + 4] - pos[i0 * 3 + 1]) > 0.7 * (D[b + 1] - D[b])) fw[i0] = Math.max(fw[i0], 0.62); /* v15.78f137 急な山のすそは、斜面の下まで森（すそだけ暗い草の板に見えた：白石） */ if (f > 0 && f < w - 0.01) { col[i0 * 3] = x / w; col[i0 * 3 + 1] = y / w; col[i0 * 3 + 2] = z / w; } } }
      tGA[s] = { pos, nd, nu: U.length, DU, wd: fv }; if (gOK) tGrid[s] = { pos, col, rvd, fv, nd, nu: U.length, DU, U, fdA: () => geo.attributes.fld }; // v15.78f139 手前の低い草が、地面の高さと色をここから取る
      const rvD0 = !R.show && (!!rvP || !!(shC && shC.wt));
      for (let a = 0; a < U.length - 1; a++) for (let b = 0, cB = R.show ? 1e9 : cutK(U[a], s).d; b < nd - 1; b++) { if (!R.show && Math.max(DU[a][b], DU[a + 1][b]) > cB) { if (b && Math.max(DU[a][b - 1], DU[a + 1][b - 1]) <= cB) { const p = a * nd + b, q = p + nd, k = pos.length / 3; for (const z of [p, q]) { const dy = Math.max(2, pos[z * 3 + 1] + 14); pos.push(pos[z * 3], pos[z * 3 + 1] - dy, pos[z * 3 + 2]); col.push(col[z * 3] * 0.8, col[z * 3 + 1] * 0.8, col[z * 3 + 2] * 0.8); uv.push(uv[z * 2], uv[z * 2 + 1] + dy); rvd.push(60); wsh.push(0); cyV.push(0); fdV.push(0); fsV.push(0); /* v15.78f359 fld もそろえる（崖で切った所のある区画で、点の数がずれていた） */ } (fv[p] + fv[q] ? idxF : idx).push(p, q, k, q, k + 1, k, q, p, k, k + 1, q, k); } continue; } /* v15.78f125 切った所に下までの面を足す（山の下が抜けて、宙にかかる橋のように見えていた） */ /* v15.78f120 曲がりの内がわで中心より先は、地面が裏返しに折れて宙の黒い板に見えていた */ const p = a * nd + b, q = p + nd, L = fv[p] + fv[q] + fv[p + 1] + fv[q + 1] >= 2 ? idxF : idx; if (rvD0 && Math.min(rvd[p], rvd[q], rvd[p + 1], rvd[q + 1]) < 40 && Math.abs(pos[p * 3 + 1] - pos[q * 3 + 4]) < Math.abs(pos[q * 3 + 1] - pos[p * 3 + 4])) { if (s < 0) L.push(p, q, q + 1, p, q + 1, p + 1); else L.push(p, q + 1, q, p, p + 1, q + 1); } /* v15.78f136 川のそばの四角は、高さの近い2点を結ぶ向きで三角に割る（岸の線が網の目のななめの向きとずれて、ぎざぎざになった） */ else if (s < 0) L.push(p, q, p + 1, q, q + 1, p + 1); else L.push(p, p + 1, q, q, p + 1, q + 1); }
      if (tun && !R.show && M.terr.map) { const pr = 1 / M.terr.map.repeat.x, of = Math.ceil(66 / pr) * pr; for (let i = 1; i < uv.length; i += 2) uv[i] += uv[i] < 0 ? -of : of; } // v15.78f219 トンネルの上の山に、線路ぎわの砂利の帯が一すじ見えていた
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); geo.setIndex(idx.concat(idxF)); geo.computeVertexNormals();
      if (!R.show) { const nr = geo.attributes.normal.array; // v15.78f137 区画の端の点の法線は、となりの区画の側の高さも見て決める（片がわだけで決めていて、山肌の明るさが境で縦に切れていた）
        for (const [a, ug, sg] of [[0, x0 - 5, 1], [U.length - 1, x0 + RIDE_CH + 5, -1]]) { const F = R.F(ug), sh = sideH(ug, s), el = elU(ug), sn = Math.sin(F.phi), cs = Math.cos(F.phi), Dd = dOf(sh), a2 = a + sg;
          for (let b = 0; b < nd; b++) { const d = Dd[b], h = lift(ug, s, d, TH(ug, s, d, sh), sh, (sh || {}).road), wd = brg ? (brRun.river || rvP ? 1 : 1 - 0.25 * Math.min(1, d / 470)) : d < 45 ? 1 : d < 110 ? 1 - (d - 45) / 65 : 0, y = -1.07 + (rvP ? rvH(ug, s, d, h - el * wd, sh) : h - el * wd);
            const q = (a2 * nd + b) * 3, m = (a * nd + b) * 3, b0 = (a * nd + Math.max(0, b - 1)) * 3, b1 = (a * nd + Math.min(nd - 1, b + 1)) * 3, ax = pos[q] - (F.x + s * d * sn), ay = pos[q + 1] - y, az = pos[q + 2] - (F.z + s * d * cs), bx = pos[b1] - pos[b0], by = pos[b1 + 1] - pos[b0 + 1], bz = pos[b1 + 2] - pos[b0 + 2];
            let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) * (ny < 0 ? -1 : 1); if (Math.abs(l) < 1e-6) continue; nr[m] = nx / l; nr[m + 1] = ny / l; nr[m + 2] = nz / l; } } }
      { const nr = geo.attributes.normal.array, nn = Array.from(nr); for (const a of [0, U.length - 1]) { const k0 = pos.length / 3, nk = a ? 1 : -1, dp = !R.show && row && (nbF(nk, 2) !== brg || nbF(nk, 1) !== !!tun) ? 45 : 2.6; /* v15.78f125 鉄橋・トンネルの区画の境は深く（山の下が抜けて、緑の橋が宙にかかって見えていた） */ for (let b = 0; b < nd; b++) { const p = a * nd + b, yb = pos[p * 3 + 1], dpb = R.show ? dp : Math.max(dp, 0.7 * Math.max(b ? Math.abs(yb - pos[p * 3 - 2]) : 0, b < nd - 1 ? Math.abs(yb - pos[p * 3 + 4]) : 0)); /* v15.78f128 急な山ほど、すそを深く（となりの区画と網の目の間隔がちがい、山肌に細い裂け目ができて、向こうの空や川が白い線・水色の三角に見えていた） */ pos.push(pos[p * 3], tun && D[b] < sh4 + 0.1 ? Math.max(yb - dpb, 3.8 + Math.max((Math.max(...tz) - Math.min(...tz) + 4.8) / 2, 2.9)) /* v15.78f196 トンネルの口の前は、山のすそをアーチの上で止める（出口が岩の板でふさがって見えた） */ : tun && !nbF(nk, 1) && doRd(U[a], s) && ((q) => (DU[a][b + 1] || 999) > q.d - q.w / 2 - 0.8 && (DU[a][b - 1] || 0) < q.d + q.w / 2 + 0.8)(doRd(U[a], s)) ? yb - 0.2 /* v15.78f342 道のトンネルの口も */ : yb - dpb, pos[p * 3 + 2]); const kD = tun && !nbF(nk, 1) && doRd(U[a], s) ? 0.55 : 0.8; col.push(col[p * 3] * kD, col[p * 3 + 1] * kD, col[p * 3 + 2] * kD); uv.push(uv[p * 2] + dp, uv[p * 2 + 1]); rvd.push(rvd[p]); wsh.push(wsh[p]); cyV.push(cyV[p]); fdV.push(fdV[p]); fsV.push(fsV[p]); nn.push(nr[p * 3], nr[p * 3 + 1], nr[p * 3 + 2]); const j0 = Math.min(a, U.length - 2); if (b && (R.show || Math.max(DU[j0][b], DU[j0 + 1][b]) <= cutK(U[j0], s).d)) { const q = a * nd + b - 1, x = k0 + b - 1, y = k0 + b; idx.push(q, p, x, p, y, x, q, x, p, p, x, y); } } }
        geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(nn), 3)); } // v15.78f114 区画の両端に地面のすそ（となりの区画と高さがちがう所で、下から空が白い四角に透けていた）
      tGA[s].geo = geo; let gxA = null; if (Q() && !LIGHT() && !R.show) { const nv = U.length * nd, N3 = pos.length / 3, at = new Map(); gxA = new Float32Array(N3); // v15.78f393 線路から80mまで、面にそった長さと水平の長さの差をためる
        for (let a = 0; a < U.length; a++) { let e = 0; for (let b = 0; b < nd; b++) { const i = a * nd + b; if (b && DU[a][b] <= 80) { const dd = DU[a][b] - DU[a][b - 1], dh = pos[i * 3 + 1] - pos[i * 3 - 2]; e += Math.min(12, Math.hypot(dd, dh) - Math.abs(dd)); } gxA[i] = s * e; at.set(pos[i * 3] + '|' + pos[i * 3 + 2], gxA[i]); } }
        for (let i = nv; i < N3; i++) gxA[i] = at.get(pos[i * 3] + '|' + pos[i * 3 + 2]) || 0; geo.setAttribute('gex', new T.BufferAttribute(gxA, 1)); }
      const fdO = Q() && fdV.some((v) => v); const fsO = Q() && !LIGHT() && !!M.snowG && fsV.some((v) => v > 0.02); if (fdO) geo.setAttribute('fld', new T.BufferAttribute(new Float32Array(fdV), 1));
      if (cityG) for (let i = 0; i < rvd.length; i++) cyV[i] *= Math.max(0, Math.min(1, (rvd[i] - 6) / 8)); // 川岸は河原のまま
      if (cityG) geo.setAttribute('cty', new T.BufferAttribute(new Float32Array(cyV), 1));
      if (lOK && fv.some((v) => v)) { const nv = U.length * nd, N3 = pos.length / 3, ln = new Float32Array(N3 * 2), ed = N3 - nd * 2; // 足した点（すそ）は、もとの点と同じ値
        for (let i = 0; i < N3; i++) { const q = i < nv ? i : i >= ed ? (i - ed < nd ? i - ed : nv - nd + (i - ed - nd)) : -1; ln[i * 2] = q < 0 ? 1 : fw[q]; ln[i * 2 + 1] = q < 0 ? 0 : lAu[q]; }
        geo.setAttribute('lnd', new T.BufferAttribute(ln, 2)); geo.setAttribute('rvd', new T.BufferAttribute(new Float32Array(rvd), 1)); geo.setAttribute('wsh', new T.BufferAttribute(new Float32Array(wsh), 1)); geo.setIndex(idx.concat(idxF)); const m = new T.Mesh(geo, M.landM); m.userData.keep = true; m.receiveShadow = true; G.add(m); }
      else { for (const [L, mt] of [[idx, snowAmt(R, 0) > 0.5 ? (M.snow || M.terr) : M.terr], [idxF, snowAmt(R, 0) > 0.65 ? (M.snow || M.forest) : M.forest]]) { if (!L.length) continue; const g2 = new T.BufferGeometry(); for (const k of ['position', 'color', 'uv', 'normal']) g2.setAttribute(k, geo.attributes[k]); g2.setIndex(L); if (cityG && mt === M.terr) g2.setAttribute('cty', geo.attributes.cty); if (fdO && mt === M.terr) g2.setAttribute('fld', geo.attributes.fld); if (gxA && mt === M.terr) { g2.setAttribute('gex', geo.attributes.gex); } const gS = fsO && mt === M.snow; if (gS) g2.setAttribute('fld', new T.BufferAttribute(new Float32Array(fsV), 1)); const gv = (gS || rvN < 14 || (cityG && !LIGHT()) /* v15.78f330 線路ぎわの土と踏み分け道の絵は、川の近くだけでなく、どこでも（川のない所は一面の芝生だった） */) && (mt === M.terr || (mt === M.snow && M.snowG)); if (gv) { g2.setAttribute('rvd', new T.BufferAttribute(new Float32Array(rvd), 1)); g2.setAttribute('wsh', new T.BufferAttribute(new Float32Array(wsh), 1)); } const m = new T.Mesh(g2, gv ? (mt === M.terr ? M.terrG : M.snowG) : mt); if (gv || ((cityG || fdO || gxA) && mt === M.terr)) m.userData.keep = true; m.receiveShadow = true; G.add(m); } }
      if (MORI && Q() && !LIGHT() && !R.show && !R.aso && snowAmt(R, 0) <= 0.3) MORI.plant({ flat: tun || brg ? null : (u, d) => { const c = clsAt(sideH(u, s), d); return R.tea && (c === 2 || c === 4) ? !!CHA : !!KAJU && d > 152 && (c === 3 || c === 4); } /* v15.78f413 茶畑と果樹園の間の林は、ゆるい所にも木を植える（葉の模様の床に見えた） */, tun: tun ? (X, Y, ua) => Y < 11.5 || (doE[0] != null && ua - x0 < 3) || (doE[1] != null && x0 + RIDE_CH - ua < 3) : null, cut: (u) => cutK(u, s).d, pos, fv, rvd, nd, U, DU, s, season: SEASON, au: Math.max(0, ...lAu), bare: R.region === 'south' ? 0.12 : SNOW_LAT >= 39 || R.region === 'hokkaido' ? 0.9 : 0.5, out: snT }); // v15.78f361 山の森（ride_mori.js）
      if (KAJU && !R.show && !R.aso && !tun && !brg) { const km = kajuM(), oc = new Map(); KAJU.plant({ pos, fv, nd, U, DU, s, sOf, orch: (u, d) => { const k = Math.round(u / 10) * 10; let q = oc.get(k); if (q === undefined) oc.set(k, q = sideH(k, s) || null); const c = q ? clsAt(q, d) : 0; return c === 3 || (c === 4 && !R.tea); }, cut: (u) => cutK(u, s).d, warm: km.warm && snowAmt(R, 0) < 0.3, wall: [0.235, 0.215, 0.165], col: km.bare ? [[0.8, 0.74, 0.68], [0.7, 0.66, 0.6]] : SEASON === 'spring' ? [[0.86, 0.92, 0.72], [0.74, 0.84, 0.62], [0.95, 0.96, 0.7]] : SEASON === 'summer' ? [[0.7, 0.8, 0.62], [0.6, 0.72, 0.54], [0.8, 0.84, 0.62]] : [[0.68, 0.7, 0.52], [0.58, 0.63, 0.46], [0.8, 0.76, 0.52], [0.74, 0.66, 0.46]], light: LIGHT(), out: snT, M, G }); }
      // v15.78f142 雪国の冬の山に林を植える：落葉した雑木と雪をかぶった杉の絵を、種類ごとに1つの形にまとめる（木のない白い壁に見えた。地面に木の模様を描くと岩に見えた）
      if (!R.show && (!tun || Q()) /* v15.78f348 トンネルの上の山にも（林がなく、灰色の壁に見えた：高山） */ && M.trees.bare && M.trees.cedarS && snowAmt(R, 0) > 0.65) { const hs2 = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }, u0 = U[0], uL = U[U.length - 1] - u0;
        for (let b = 0; b < nd - 1; b++) { const d0 = Math.max(D[b], tun ? 0 : 24), d1 = Math.min(D[b + 1], Q() ? 468 : 330); /* v15.78f389 330mより奥の丘にも（すそにだけ木の帯があり、上は灰色の丸坊主で、帯が浮いて見えた：越後湯沢） */ if (d1 <= d0) continue; const n = Math.round(uL * (d1 - d0) / (d0 < 90 ? 30 : d0 < 180 ? 40 : d0 < 318 ? 44 : LIGHT() ? 120 : 54) * (tun ? (LIGHT() ? 0.4 : d0 < 60 ? 2.2 : 1.3) : 1));
          for (let k = 0; k < n; k++) { const eF = d0 >= 60 /* v15.78f389 奥の林は、すき間なくばらまく（ところどころ丸くはげていた） */, eJ = (v) => v - Math.floor(v), e1 = eF ? eJ(k * 0.75488 + hs2(b * 7.1 + s, u0 * 0.013) + 0.16 * hs2(k + 0.37, b * 7.1 + s + u0 * 0.013)) : hs2(k + 0.37, b * 7.1 + s + u0 * 0.013), e2 = eF ? eJ(k * 0.56984 + hs2(b * 3.3 + s * 2, u0 * 0.017) + 0.34 * hs2(k * 1.7 + 5.1, b * 3.3 + s * 2 + u0 * 0.017)) : hs2(k * 1.7 + 5.1, b * 3.3 + s * 2 + u0 * 0.017), e3 = hs2(k * 2.3 + 9.7, b + u0 * 0.011), ua = e1 * uL + u0; let a = 0; while (a < U.length - 2 && U[a + 1] < ua) a++;
            const q0 = a * nd + b, q1 = q0 + nd, fu = (ua - U[a]) / Math.max(0.01, U[a + 1] - U[a]), dq = d0 + (d1 - d0) * e2, fd = (dq - D[b]) / (D[b + 1] - D[b]); const vq = fu < 0.5 ? q0 + (fd > 0.5 ? 1 : 0) : q1 + (fd > 0.5 ? 1 : 0); if (!fv[vq]) { /* v15.78f145 森の土地でなくても、急な斜面には雑木を（山の片側だけ白い壁に見えた：会津中川） */ if (d0 < 30 || Math.abs(pos[q0 * 3 + 4] - pos[q0 * 3 + 1]) / Math.max(1, D[b + 1] - D[b]) < 0.24 || rvd[vq] < 6 || e3 > 0.25 + 0.75 * smo((nz2(ua / 31 + 5, s * dq / 31 + 2) - 0.3) / 0.35)) continue; const cv = clsAt(sideH(ua, s), dq); if (cv === 7 || cv === 14 || cv === 15 || ((cv === 11 || cv === 12) && pos[vq * 3 + 1] < 1.5)) continue; }
            const at3 = (c) => (pos[q0 * 3 + c] * (1 - fu) + pos[q1 * 3 + c] * fu) * (1 - fd) + (pos[q0 * 3 + 3 + c] * (1 - fu) + pos[q1 * 3 + 3 + c] * fu) * fd, dy = Math.abs(pos[q0 * 3 + 4] - pos[q0 * 3 + 1]) / Math.max(1, D[b + 1] - D[b]); if (dq > cutK(ua, s).d - 4) continue; /* v15.78f389 地面を切った先には立てない */ if (dy < 0.12 && !tun) continue; /* 平らな林は、これまでの木にまかせる */
            const X = at3(0), Y = at3(1), Z = at3(2), ced = nz2(ua / 38 + 3.1, s * dq / 30 + 8.7) + (e3 - 0.5) * 0.22 > 0.60, hV = dq > 150 ? 0.68 + 0.72 * hs2(k * 4.7 + 1.3, b * 2.9 + u0 * 0.023) : 1, hh = (ced ? 9 + e3 * 6 : 7.5 + e2 * 2 + e3 * 4.5) * hV, w = (ced ? hh * 0.42 : hh * (1.0 + e1 * 0.3)) * (dq > 320 ? 1.45 : dq > 180 ? 1.2 : 1), r0 = e2 * 3.14, vt = e3 > 0.5 ? 1 : 0, br = ced ? 0.80 + e1 * 0.2 : 0.72 + hs2(k * 3.1 + 2.7, b + u0 * 0.019) * 0.42 + Math.min(0.14, Math.max(0, dq - 60) / 900) /* v15.78f389 遠いほど白くしていて、桜の花のように見えた */;
            if (tun && (Y < 11.5 || (doE[0] != null && ua - x0 < 3) || (doE[1] != null && x0 + RIDE_CH - ua < 3))) continue; /* 坑口の前には立てない */
            snT.push({ s, u: ua, d: dq, X, Y, Z, ced, hh, w, r0, vt, br }); } } } // 道・家・水の上でないかは、あとで見る（下の snB）
      const lkS = !R.show && (iceBox() || !!(sideH(cx, s) || {}).lake); /* 湖には、くだける波を置かない */
      if (water != null) { const wp = [], wu = [], wi = [], W0 = Math.max(10, water - 35); for (const u of U) { const F = R.F(u), sn = Math.sin(F.phi), cs = Math.cos(F.phi); const hsW = hsOf(u, s); for (const d of [W0, 470]) { wp.push(F.x + s * d * sn, -1.22 - hsW, F.z + s * d * cs); wu.push((F.x + s * d * sn) / 46, (F.z + s * d * cs) / 46); } }
        for (let a = 0; a < U.length - 1; a++) { const p = a * 2; if (s < 0) wi.push(p, p + 2, p + 1, p + 2, p + 3, p + 1); else wi.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); }
        const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(new Float32Array(wp), 3)); wg.setAttribute('uv', new T.BufferAttribute(new Float32Array(wu), 2)); wg.setIndex(wi); wg.computeVertexNormals();
        { // 打ち寄せる白い波（v15.78f3）。v15.78f116 地面の網と海の面が本当に交わる所にそって、ふちのとけた波の絵を置く（地面の点の位置に合わせた白い板で、角ばっていた）
          const sd0 = [], fp = [], fu = [], fi = []; let run = 0;
          for (let a = 0; a < U.length; a++) { const ys = -1.2 - hsOf(U[a], s), Y = (b) => pos[(a * nd + b) * 3 + 1]; const Dd = DU[a]; let b = shoreU[a] != null ? shoreU[a] : -1; if (b < 1) { sd0.push(null); continue; }
            while (b > 1 && Y(b - 1) < ys) b--; const y0 = Y(b - 1), y1 = Y(b); sd0.push(y0 > ys && y1 < ys ? Dd[b - 1] + (Dd[b] - Dd[b - 1]) * (y0 - ys) / (y0 - y1) : Dd[b - 1]); }
          const sd = sd0.map((d, a) => (d != null && sd0[a - 1] != null && sd0[a + 1] != null ? (sd0[a - 1] + 2 * d + sd0[a + 1]) / 4 : d)), P = sd.map((d, a) => { if (d == null || (d > (surfH(R) < 0.2 ? 160 : 430) && !R.show)) return null; const F = R.F(U[a]); return [F.x + s * d * Math.sin(F.phi), F.z + s * d * Math.cos(F.phi)]; });
          for (let a = 0; a < U.length; a++) { const p = P[a]; if (!p) { run = 0; continue; } if (a && sd[a - 1] != null && Math.abs(sd[a] - sd[a - 1]) > 30) run = 0; /* 岸が急に飛ぶ所はつながない（海の中を泡の筋が横切った） */ const p0 = P[a - 1] || p, p1 = P[a + 1] || p; let tx = p1[0] - p0[0], tz2 = p1[1] - p0[1]; const tl = Math.hypot(tx, tz2); if (tl < 0.01) { run = 0; continue; } tx /= tl; tz2 /= tl;
            const y = -1.2 - hsOf(U[a], s), hb = R.show || lkS ? 0 : Math.min(1, surfH(R) * 1.4), w = 5 + 3 * nz2(U[a] / 9, s * 3.1) + 7 * hb; for (const [o, v] of [[-3, 0], [w, 1]]) { fp.push(p[0] - s * tz2 * o, v ? y : y + 0.5 * hb, p[1] + s * tx * o); fu.push(U[a] / 24, v); }
            if (run) { const k = fp.length / 3 - 4; if (s < 0) fi.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); else fi.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } run = 1; }
          if (fi.length && !(lkS && lakeIce())) { const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(new Float32Array(fp), 3)); fg.setAttribute('uv', new T.BufferAttribute(new Float32Array(fu), 2)); fg.setIndex(fi); fg.computeVertexNormals(); const fm = new T.Mesh(fg, surfMat()); fm.renderOrder = 1; G.add(fm); }
          if (!R.show && !lkS) { const H0 = surfH(R), bp = [], bu = [], bi2 = []; // v15.78f214 くだける波を沖へ2〜3列
            const sL = U.map((u) => { let t = 0; for (const q of [-105, -70, -35, 0, 35, 70, 105]) { const h = sideH(u + q, s); if (!h || h.shore == null || h.port) return null; t += h.shore + (h.bw || 0); } return t / 7; }); /* 岸の線は、となりの区画と同じ式から（地面の網から取ると、境で波が段になった） */
            for (const [j, o0, kH] of H0 < 0.2 ? [] /* v15.78f418 内海にはくだける波を出さない（1本だけの白い帯が、船の跡に見えた）。岸を洗う泡だけ */ : [[0, 14, 0.62], [1, 28, 1], [2, 47, 0.72]]) { let rn = 0; const dep = 2.2 + H0 * 4.2;
              for (let a = 0; a < U.length; a++) { const d = sL[a]; if (d == null || d > 430) { rn = 0; continue; }
                const F = R.F(U[a]), so = sOf(U[a]), o = d + o0 + 9 * (nz2(so / 47 + j * 9, s * 5 + j) - 0.5) + 4.5 * (nz2(so / 13 + j * 5, s * 7 + j) - 0.5), h = H0 * kH * (0.35 + 1.1 * nz2(so / 31 + j * 17, s * 2 + 3)), y = -1.2 - hsOf(U[a], s), u1 = so / 236 + j * 0.37;
                for (const [q, k, v] of [[0, 0.02, 0], [dep * 0.22, 0.9, 0.2], [dep * 0.42, 1, 0.32], [dep * 2.6, 0.04, 1]]) { bp.push(F.x + s * (o + q) * Math.sin(F.phi), y + h * k, F.z + s * (o + q) * Math.cos(F.phi)); bu.push(u1, v); }
                if (rn) { const k = bp.length / 3 - 8; for (let q = 0; q < 3; q++) bi2.push(k + q, k + 4 + q, k + 1 + q, k + 4 + q, k + 5 + q, k + 1 + q); } rn = 1; } }
            // v15.78f417 荒れた外海（冬の日本海など、波の高さ0.6m以上）は、沖にも白い波がしら。風で細かく立ち、遠いほどまばらに見える
            if (H0 >= 0.6) { const n = Math.round((LIGHT() ? 9 : 26) * Math.min(1.3, H0)); for (let i = 0; i < n; i++) { const q = (k) => { const v = Math.sin(Math.round(sOf(x0) / 5) * 3.17 + i * 12.9898 + k * 78.233 + s * 5) * 43758.5453; return v - Math.floor(v); }, u = x0 + q(1) * RIDE_CH, d0 = sideH(u, s); if (!d0 || d0.shore == null || d0.port || d0.lake) continue; const o = d0.shore + (d0.bw || 0) + 62 + Math.pow(q(2), 1.5) * 430; if (o > 640) continue; const L = (2.5 + 17 * Math.pow(q(3), 3)) * (1 + o / 420), dp = 0.9 + 2.6 * q(4) * q(4), h = (0.12 + 0.6 * q(5) * q(5)) * Math.min(1.2, H0), y = -1.2 - hsOf(u, s), u1 = q(6) * 40, tl = (q(7) - 0.5) * L * 0.35, k0 = bp.length / 3;
              for (const [e, z] of [[-1, 0], [-0.45, 1], [0.4, 0.9], [1, 0]]) { const uu = u + e * L / 2, F = R.F(uu), dd = o + e * tl; for (const [w, hh, v] of [[-dp * 0.2 * z, 0.02, 0.06], [dp * 0.25, h * z, 0.42], [dp * (0.4 + 0.6 * z), 0.03, 0.95]]) { bp.push(F.x + s * (dd + w) * Math.sin(F.phi), y + hh, F.z + s * (dd + w) * Math.cos(F.phi)); bu.push(u1 + e * L / 60, v); } }
              for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) { const k = k0 + a * 3 + b; bi2.push(k, k + 3, k + 1, k + 3, k + 4, k + 1); } } }
            if (bi2.length) { const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(new Float32Array(bp), 3)); bg.setAttribute('uv', new T.BufferAttribute(new Float32Array(bu), 2)); bg.setIndex(bi2); bg.computeVertexNormals(); const bm = new T.Mesh(bg, brkMat()); bm.renderOrder = 2; G.add(bm); } } }
        G.add(new T.Mesh(wg, !R.show ? (lkS && lakeIce() ? iceMat() : seaMat(R)) : Q() ? (matCache.seaShow || (matCache.seaShow = new T.MeshStandardMaterial({ color: seaHex(R), roughness: 0.22, metalness: 0.25 }))) : M.water)); } }; // v15.78f1 見本の区間の相模湾は青く
    const finish = () => { G.updateMatrixWorld(true); if (snowAmt(R, 0) > 0.72 && !LIGHT()) snowCaps(G, M); const ms = []; G.traverse((o) => { if (o.isMesh) ms.push(o); }); const done = new Set(); SNOW_K = snowAmt(R, 0) > 0.72 ? 0.96 : snowAmt(R, 0) > 0.3 ? 0.85 : 0; const mg = staticMerge(G, ms, done); SNOW_K = 0;
      const rest = ms.filter((o) => !done.has(o)); for (const o of rest) G.attach(o); const keep = new Set(rest); for (const o of G.children) if (!keep.has(o)) o.parent = null; G.children.length = 0; for (const o of rest) G.children.push(o); for (const o of mg) G.add(o); return G; }; // v15.78f151 まとめる物は、1つずつ G につなぎ直して外す手間をはぶく（千個以上あり、その出し入れが重かった）
    // 線路（道床・まくら木・レール・架線・通信線）を10mずつ
    const PS = -(R.seatZ || V), pz = zc + PS * ((dbl && Math.sign(R.dz2) === PS ? 4 : 0) + (elecH ? 4.2 : 3.4)); // v15.78f105 電柱・架線柱は座った窓の反対側に（窓のまん前を茶色の柱がふさいでいた。実際も片側だけ）
    // v15.78f369 通信線は柱から柱へたるませ、鉄橋・トンネル・高架の手前では柱で終わらせる（空中でぷつりと切れていた）。50mだけの鉄橋は、ひとまたぎに渡す
    const bareAt = (k) => { const c2 = cx + k * RIDE_CH, w = landRowAt(R, sOf(c2)), dS = Math.min(Math.abs(c2 - R.stX), R.platX && R.platX.length ? Math.min(...R.platX.map((x) => Math.abs(c2 - x))) : 1e9, R.arriveX != null ? Math.abs(c2 - R.arriveX) : 1e9); return w && (w[7] === 1 || w[7] === 2) && Math.abs(c2 - R.stX) >= 260 && dS >= 120 ? w[7] : dS > 240 && (R.via81 ? viaAt(R, sOf(c2)) : R.elev) ? 3 : 0; }, hopAt = (k) => bareAt(k) === 2 && !bareAt(k - 1) && !bareAt(k + 1);
    const wSp = (() => { if (tun || inStation || arr || R.show) return null; if (hopAt(0)) return [[-2.5, 52]]; if (EL) return []; const o = [], p = bareAt(-1), n = bareAt(1); if (!p) o.push([-28, 2]); else if (hopAt(-1)) o.push([-52.5, 2]); o.push([2, 22]); if (!n) o.push([22, 52]); else { o.push([22, 47.5]); if (hopAt(1)) o.push([47.5, 102]); } return o; })(), wEnd = wSp && !EL && bareAt(1) ? 47.5 : null;
    const wirePc = (qa, qc) => { const P = [], N = [], I = [], st = LIGHT() ? 5 : 2.5, r = 0.012, W = [[6.2, -0.7], [6.2, -0.25], [6.2, 0.25], [6.2, 0.7], [5.5, -0.5], [5.5, 0.5]]; for (const [a, b] of wSp) { const u0 = Math.max(a, qa - x0 - 0.02), u1 = Math.min(b, qa - x0 + 10.02); if (u1 - u0 < 0.1) continue; const n = Math.max(1, Math.ceil((u1 - u0) / st)), L = b - a, sg = Math.min(1.1, 0.00037 * L * L); for (const [y0, dz] of W) for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n, t = (u - a) / L, y = y0 - sg * (1 + dz * 0.12) * 4 * t * (1 - t), v = P.length / 3; for (const [dy, d2] of [[r, 0], [-r * 0.6, r], [-r * 0.6, -r]]) { P.push(x0 + u - qc, y + dy, pz + dz + d2); N.push(0, dy > 0 ? 1 : -0.4, d2 ? Math.sign(d2) * 0.9 : 0); } if (k) for (let j = 0; j < 3; j++) { const e = v + j, f = v + (j + 1) % 3; I.push(e - 3, f - 3, e, f - 3, f, e); } } }
      if (!I.length) return; const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); ge.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); ge.setIndex(I); const m = new T.Mesh(ge, M.vc); m.userData.col = RIDE_COL.wire; m.position.x = qc; g.add(m); };
    const stAt = (k) => { const c2 = cx + k * RIDE_CH; return Math.abs(c2 - R.stX) < 260 || (R.arriveX != null && Math.abs(c2 - R.arriveX) < 120) || !!(R.platX && R.platX.some((x) => Math.abs(c2 - x) < 120)); }, stP = stAt(-1), stN = stAt(1);
    const yM = (u) => { const a = u < 12 ? (stP ? 0 : -38) : 12, b = u < 12 ? 12 : stN ? RIDE_CH : 62, t = (u - a) / (b - a); return 5.5 - 0.56 * ((b - a) / 50) ** 2 * 4 * t * (1 - t); }; // v15.78f370 ちょう架線の高さ。柱は区画の12mの所
    const linePole = (u) => { const p = vb(0.22, 9.1, 0.22, u, -2.6, pz, '#66564a', true); roundPole(p, 9.1); if (snowAmt(R, 0) > 0.5 && Q() && !LIGHT()) { const h = GH(u, pz) - 1.07, m = new T.Mesh(yamaG(), M.vc); m.userData.col = '#e6ebf1'; m.position.set(u, h - 0.05, pz); m.receiveShadow = true; g.add(m); } /* v15.78f372 足もとを地面の中まで入れ、雪の日は根元に雪が寄る（宙に浮いて見えた） */
      vb(0.09, 0.09, 1.66, u, 6.0, pz, RIDE_COL.pole); vb(0.09, 0.09, 1.24, u, 5.3, pz, RIDE_COL.pole); if (Q() && !LIGHT()) for (const [y, dz] of [[6.09, -0.7], [6.09, -0.25], [6.09, 0.25], [6.09, 0.7], [5.39, -0.5], [5.39, 0.5]]) vb(0.075, 0.11, 0.075, u, y, pz + dz, '#dcd9cf'); };
    for (let q = 0; q < RIDE_CH / 10; q++) { const qa = x0 + q * 10, qb = qa + 10, qc = qa + 5;
      if (!trackOK(qc)) continue;
      const wet = isRiver && qb > rx - 12 && qa < rx + 12;
      piece(qc, () => {
        const opn = brg && EL > 0 && !R.show; // v15.78f196 鉄橋は砂利をしかず、桁の上に直接まくら木（すき間は暗い）
        if (!wet && !opn) { const za = Math.min(...tz), zb = Math.max(...tz), m = vb(10.2, 0.1, zb - za + 4.6, qc, -1.1, (za + zb) / 2, snowAmt(R, 0) > 0.5 && !tun ? '#dde1e6' : '#857e72'); m.material = snowAmt(R, 0) > 0.5 && !tun ? M.vc : M.bal || M.vc; } // v15.78f5 線路の間と肩のすき間（空が見えていた）
        for (const z of tz) {
          { const sk = snowAmt(R, 0) > 0.5 && !tun && !wet, v = Math.abs(Math.floor(qa / 10)) % 4, jt = ((qa % 25) + 25) % 25, put = (geo, mt) => { const m = new T.Mesh(geo, mt); m.position.set(qc, -0.92, z); m.receiveShadow = true; g.add(m); }; // v15.78f196 まくら木・レール・道床は _rail.js
            if (opn) { put(RAIL.track(false, v, 22, null, false, true), M.vc); put(RAIL.head(), M.rail); if (sk) put(RAIL.bsnow(v), M.vc); continue; }
            if (!wet) put(RAIL.bed(v, 1.95, -0.1, sk), sk ? M.snow || M.vc : M.bal || M.vc);
            put(RAIL.track(!!R.pc, v, R.double || dbl ? 16 : 15, jt === 0 ? -4.98 : jt > 15 ? 20 - jt : null, sk), M.vc); put(RAIL.head(), M.rail); }
          if (elecH && !tun) { vb(10.1, 0.022, 0.022, qc, 4.6, z, RIDE_COL.wire); if (inStation || arr || LIGHT()) vb(10.1, 0.025, 0.025, qc, 5.45, z, RIDE_COL.wire); else { for (const o of [0, 2.5, 5, 7.5]) { const a = q * 10 + o, y0 = yM(a), y1 = yM(a + 2.5), m = vb(2.52, 0.02, 0.02, qa + o + 1.25, (y0 + y1) / 2 - 0.01, z, RIDE_COL.wire); m.rotation.z = Math.atan2(y1 - y0, 2.5); if (o % 5 === 0) vb(0.012, yM(a + 2.5) - 4.61, 0.012, qa + o + 2.5, 4.61, z, RIDE_COL.wire); } } /* v15.78f369 ちょう架線もたるませ、ハンガーでトロリ線をつる */ }
        }
        if (wSp) { if (wSp.length) wirePc(qa, qc); } else if (!EL && !tun) for (const [y, dz] of [[6.12, -0.7], [6.12, -0.25], [6.12, 0.25], [6.12, 0.7], [5.42, -0.5], [5.42, 0.5]]) vb(10.1, 0.02, 0.02, qc, y, pz + dz, RIDE_COL.wire); // v15.78f92 高架橋・鉄橋では電柱がないため宙に通信線を浮かせない
        if (EL > 0) { // 高架橋：床版・かべ（高欄）・橋脚と、その下の町の地面
          const z0 = Math.min(...tz) - 2.3, z1 = Math.max(...tz) + 2.3, zw = z1 - z0, zmid = (z0 + z1) / 2;
          if (brg && !R.show && (q === 0 || q === 4)) vb(0.7, 1.12, Math.max(...tz) - Math.min(...tz) + 4.3, q ? qb : qa, -2.12, zmid, '#8f8a7e'); // v15.78f196 橋台の胸壁（道床の切れ目の下から空が見えないように）
          if (brg && R.showK && R.showK.elAt(sOf(qc))) { /* v15.74z15 見本の区間の橋は showcase3d.js で */ } else if (brg && brRun.n >= 3) { // v15.78f15 下路トラス（窓の外を斜めの部材が流れる）。1区画＝1連50m、つなぎ目に橋脚
            const C = brRun.col, Ht = elecH ? 7.4 : 6.4, stl = (len, th, x, y, z, rot, lace) => { const m = new T.Mesh(steelGeo(len, th), lace ? M.steelL : M.steelP); m.userData.col = C; m.position.set(x, y, z); m.rotation.z = rot; m.receiveShadow = true; g.add(m); return m; }, gus = (x, y, z) => { const m = new T.Mesh(steelGeo(1.25, 1.0), M.steelP); m.userData.col = C; m.position.set(x, y, z); m.scale.z = 0.62; g.add(m); }, yb = -1.35, yt = yb + Ht, zL = Math.min(...tz) - 2.75, zR = Math.max(...tz) + 2.75, zm = (zL + zR) / 2;
            const mb = (xa, ya, xb, yb2, z, th) => stl(Math.hypot(xb - xa, yb2 - ya) + th * 0.6, th, (xa + xb) / 2, (ya + yb2) / 2, z, Math.atan2(yb2 - ya, xb - xa), th < 0.5); // v15.78f127 形鋼をレーシングバーで組んだ斜材と、リベットの並ぶ端柱（一色の棒に見えていた）
            vb(10.15, 0.55, zR - zL, qc, yb - 0.6, zm, '#2b2a28'); for (const z of tz) for (const sd of [-0.6, 0.6]) vb(10.15, 0.42, 0.34, qc, -1.4, z + sd, '#3a3632'); for (let x = qa + 1.25; x < qb; x += 2.5) vb(0.3, 0.34, zR - zL - 0.3, x, -1.52, zm, '#4d4944'); /* v15.78f196 まくら木をのせる縦の桁 */
            for (const z of [zL, zR]) { vb(10.15, 0.6, 0.5, qc, yb - 0.3, z, C);
              if (q === 0) mb(qa, yb, qb, yt, z, 0.55); else if (q === 4) mb(qa, yt, qb, yb, z, 0.55);
              else { vb(10.15, 0.5, 0.5, qc, yt - 0.25, z, C); if (q !== 3) mb(qa, yt, qb, yb, z, 0.36); if (q !== 1) mb(qa, yb, qb, yt, z, 0.36); }
              if (q >= 1) { stl(Ht, 0.34, qa, yb + Ht / 2, z, Math.PI / 2, true); gus(qa, yt - 0.35, z); gus(qa, yb + 0.35, z); } }
            if (q >= 1) { vb(0.3, 0.3, zR - zL, qa, yt - 0.45, zm, C); if (q === 1 || q === 4) vb(0.5, 1.1, zR - zL, qa, yt - 1.6, zm, C); }
            for (const z of [zL + 0.9, zR - 0.9]) vb(10.15, 0.06, 0.06, qc, -0.1, z, C); // 歩み板の手すり
            if (q === 0) vb(3.2, EL - 0.6, zR - zL + 1.5, qa + 0.4, -1.35 - EL, zm, '#8f8a7e', true);
          } else if (brg) { // v15.78f15 下路プレートガーダー（窓の下を桁の腹が流れる）、20mごとに石の橋脚
            const C = brRun.col, zL = Math.min(...tz) - 2.15, zR = Math.max(...tz) + 2.15, zm = (zL + zR) / 2;
            vb(10.15, 0.5, zR - zL, qc, -1.95, zm, '#2b2a28'); for (const z of tz) for (const sd of [-0.6, 0.6]) vb(10.15, 0.42, 0.34, qc, -1.4, z + sd, '#3a3632'); for (let x = qa + 1.25; x < qb; x += 2.5) vb(0.3, 0.34, zR - zL - 0.3, x, -1.52, zm, '#4d4944'); /* v15.78f196 まくら木をのせる縦の桁 */
            for (const z of [zL, zR]) { vb(10.15, 1.85, 0.2, qc, -1.5, z, C, true); { const m = new T.Mesh(steelGeo(10.15, 0.5), M.steelP); m.userData.col = C; m.position.set(qc, 0.34, z); m.scale.y = 0.22; m.scale.z = 1.1; g.add(m); } /* 上フランジ：窓のすぐ下に見える面にリベットの列 */ for (let x = qa + 1.25; x < qb; x += 2.5) vb(0.1, 1.75, 0.16, x, -1.45, z + Math.sign(z - zm) * 0.16, C); }
            if (q % 2 === 0) vb(2.2, EL - 1.4, zw - 1.8, qa + 0.2, -1.06 - EL, zmid, '#8f8a7e', true);
            if (wetRow && !rvP) box(g, 14.5, 0.02, 110, qc, -1.0 - EL, zmid, M.water); // 川（まわりの地面は地形で下げる）
          } else {
          vb(10.15, 0.75, zw, qc, -1.8, zmid, '#a8a49a'); for (const ez of [z0, z1]) vb(10.15, 1.05, 0.22, qc, -1.1, ez, '#b5b1a6', true);
          if (q % 2 === 0) vb(1.3, EL - 0.7, zw - 1.2, qa + 1, -1.06 - EL, zmid, '#9c988e', true);
          }
        } else {
        if (!inStation && !wet) vb(14.5, 0.02, 3, qc, -1.06, zc, grassHex(R, RIDE_COL.grass[0]));
        }
        if (elecH && q === 1 && !tun && !inStation && !arr && !(brRun && brRun.n >= 3)) { const um = isCross && Math.abs(crx - x0 - 12) < 4.4 ? (crx - x0 >= 12 ? crx - x0 - 4.4 : crx - x0 + 4.4) : 12; for (const [ge, c] of RMAST().rideMast(tz, PS, yM(um), LIGHT())) { const m = new T.Mesh(ge, M.vc); m.userData.col = c; m.position.x = x0 + um; m.castShadow = c === '#a5a198'; m.receiveShadow = true; g.add(m); } } // v15.78f370 架線柱（station_walk3d_mast.js の rideMast）
        if ((q === 0 || q === 2) && !EL && !tun && !inStation && !arr) linePole(qa + 2); if (q === 4 && wEnd != null) { linePole(x0 + wEnd); const L = 5.6, st = vb(0.03, L, 0.03, x0 + wEnd - 1.75, 1.45 - L / 2 + 0.35, pz, '#4a4a48'); st.rotation.z = -Math.asin(3.5 / L); /* 引きとめの柱の支線 */ }
        // v15.74z14 線路わき：道床の肩・ケーブルのトラフ・切り通しの擁壁/石垣・町なかの柵・キロポスト・閉そく信号
        if (!EL && !tun && !inStation && !wet && !arr) {
          const zlo = Math.min(...tz) - 1.7, zhi = Math.max(...tz) + 1.7;
          const sk = snowAmt(R, 0) > 0.5; for (const [z, sd] of [[zlo, -1], [zhi, 1]]) { const xc = isCross && Math.abs(crx - qc) < 11 ? sd * Math.round((crx - qc) * 2) / 2 : null, m = new T.Mesh(sk ? RAIL.yose({ kH: Math.min(1, 0.4 + (snowAmt(R, 0) - 0.5) * 1.3), xc, hex: grassHex(R, '#ffffff'), nz: (x, k) => fbm((sOf(qc + sd * x) + sd * 700 + k * 90) / 3.2, 5.3 + k), gy: (x, d) => GH(qc + sd * x, z + sd * d) - 0.07, NX: LIGHT() ? 4 : 10 }) : RAIL.edge(Math.abs(Math.floor(qa / 10) + (sd > 0 ? 2 : 0)) % 4, sk, SEASON), sk ? M.snow || M.vc : M.bal || M.vc); m.position.set(qc, -1.0, z); if (sd < 0) m.rotation.y = Math.PI; m.receiveShadow = true; g.add(m); } // v15.78f196 肩は、砂利が草の中へまばらに消える形（一色の茶色の帯に見えた）
          const cutX = (a, b) => !isCross || crx + 3.2 <= a || crx - 3.2 >= b ? [[a, b]] : [[a, crx - 3.2], [crx + 3.2, b]].filter((q) => q[1] - q[0] > 0.4); /* v15.78f144 柵やケーブルの溝は、踏切の道の所で切る（柵が道をふさいでいた：早瀬） */ const tzz = V > 0 ? zhi + 1.0 : zlo - 1.0; if (!sk) /* v15.78f375 雪国の冬は、寄せた雪の下にうまる */ for (const [a, b] of cutX(qa - 0.05, qb + 0.05)) { vb(b - a, 0.3, 0.42, (a + b) / 2, -1.08, tzz, '#9a968c'); vb(b - a, 0.04, 0.46, (a + b) / 2, -0.78, tzz, sk ? '#e2e6ea' : '#8a867c'); } // トラフ（ケーブルの溝）
          for (const sd of [-1, 1]) { const ez = sd > 0 ? zhi : zlo, hg = GH(qc, zc + sd * 14, 1), hw = Math.min(1.05 + (i % 3) * 0.12, hg * 0.3); // v15.78f95 擁壁は窓の下（腰高）までに抑えて景色をふさがない
            if (hg > 4.2) { /* v15.78f432 壁は ride_yoheki.js（YOH） */
              for (let k = 0; k < 3; k++) { const n0 = g.children.length; const bx = qa + rnd() * 10, bz = ez + sd * (4.1 + rnd() * 2.6); tree(g, vb, bx, bz, R, pick, 'bush'); for (let k2 = n0; k2 < g.children.length; k2++) { const o = g.children[k2]; wallB.push([o, g, bx, bz]); o.position.y += hw - 0.55; o.scale.multiplyScalar(0.55); } } /* v15.78f128 小さくして天端の奥へ（壁の前へ大きな葉のかたまりがたれていた） */ } // 擁壁の天端と上のやぶ（のり面へ）
            else { const sh2 = sideH(qc, sd), c60 = sh2 ? sh2.c[0] : 0, cutF = (u) => [0, 5, -5].some((o) => GH(u + o, zc + sd * 12) - GH(u + o, zc + sd * 4.7) > 2.4); /* v15.78f250 切り通しの岩の前には、柵を立てない（岩につきぬけていた：森宮野原） */ if (!cutF(qc) && (c60 === 7 || c60 === 8 || (!sh2 && R.urban > 0.35)) && hw > -1.5 && !(sh2 && sh2.yd) /* v15.78f165 ヤードとの間には柵がない */) { const fz2 = ez + sd * 3.0; // 町なかの柵（コンクリート柱と鉄の横棒）
                const sn2 = sideH(qc + 10, sd), cn2 = sn2 ? sn2.c[0] : 0, last = !(cn2 === 7 || cn2 === 8 || (!sn2 && R.urban > 0.35)) || GH(qc + 10, zc + sd * 14, 1) > 4.2 || cutF(qc + 10); const cq = cutX(qa, qb), inX = (x) => cq.some((q) => x > q[0] - 0.05 && x < q[1] + 0.05); for (let x = qa; x < qb + (last ? 0.1 : -0.1); x += 2.5) if (inX(x)) vb(0.12, 1.5, 0.12, x, -1.05, fz2, '#a8a397'); for (const q of cq) for (const x of [q[0], q[1]]) if (x > qa + 0.3 && x < qb - 0.3) vb(0.12, 1.5, 0.12, x, -1.05, fz2, '#a8a397'); /* v15.78f123 端にも柱（横棒が宙で切れて見えた） */ for (const [a, b] of cq) for (const yy of [-0.35, 0.2]) vb(b - a + 0.1, 0.05, 0.04, (a + b) / 2, yy, fz2, '#5d6266'); } } }
          const sA = sOf(qa), sB = sOf(qb), kp = Math.floor(Math.max(sA, sB) / 100);
          if (kp !== Math.floor(Math.min(sA, sB) / 100)) { const kx = R.uDep + (R.dir || 1) * kp * 100, kz = (V > 0 ? zhi : zlo) + V * 1.6; vb(0.16, kp % 5 ? 0.7 : 1.0, 0.16, kx, -1.05, kz, '#f2f0ea'); if (kp % 5 === 0) vb(0.5, 0.35, 0.06, kx, -0.4, kz, '#f2f0ea'); } // キロポスト（100mごと、500mは大きく）
          const sg = Math.floor(Math.max(sA, sB) / 1300); if (sg !== Math.floor(Math.min(sA, sB) / 1300) && sg > 0) { const lx = R.uDep + (R.dir || 1) * sg * 1300, ls = -(R.dir || 1), lz = (ls > 0 ? zhi : zlo) + ls * 1.4; // 閉そく信号（進む向きの左）
            vb(0.18, 4.6, 0.18, lx, -1.05, lz, '#7a7a74', true); vb(0.5, 1.3, 0.35, lx, 3.3, lz, '#151515', true); box(g, 0.24, 0.24, 0.04, lx + (R.dir || 1) * 0.2, 3.45, lz, M.green); vb(0.6, 0.06, 0.6, lx, 4.6, lz, '#151515'); }
        }
      });
    }
    // v15.78f127 川の土手：川岸にそって曲がり、地面の高さについていく草の土手（まっすぐな箱が川の向こうまで横切り、濃い緑の帯に見えていた）
    if (rvP && brRun.river && (brRun.b === 0 || brRun.f === 0)) for (const e of [-1, 1]) { const F0 = R.F(cx), c0 = Math.cos(F0.phi), s0 = Math.sin(F0.phi), cvU = (u, z) => { const F = R.F(u), b = z - zc, dx = F.x + b * Math.sin(F.phi) - F0.x, dz = F.z + b * Math.cos(F.phi) - F0.z; return [dx * c0 - dz * s0 + cx, dx * s0 + dz * c0 + zc]; }; if (e < 0 ? brRun.b !== 0 : brRun.f !== 0) continue; for (const sd of [-1, 1]) {
      const path = rvP.side[sd].P, dEnd = path[path.length - 1][1], hBase = 2.1 + EL * 0.1, PO = [], CO = [], UV = [], IX = [], cG = new T.Color(grassHex(R, '#6f8a4c')), cR = new T.Color(snowAmt(R, 0) > 0.5 ? '#eef2f5' : '#a39c8c');
      const at = (d) => { for (let k = 1; k < path.length; k++) if (path[k][1] >= d) { const a = path[k - 1], b = path[k], f = (d - a[1]) / Math.max(0.01, b[1] - a[1]); return [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f]; } return null; };
      const uE = e < 0 ? x0 - 7 : x0 + RIDE_CH + 7; let n = 0;
      // v15.78f266 土手の始まりを地面から少しずつ盛り上げ、すそを波打たせて、まわりの地面の色へとかす（線路のそばで、明るい草が三角にとがって切れていた：直方）
      const TG = tGrid[sd], OS = [-1, -0.62, -0.3, 0, 0.12, 0.88, 1, 1.3, 1.62, 2], gCol = (u, d) => { if (!TG) return null; const a = Math.max(0, Math.min(TG.nu - 1, Math.round((u - x0) / 5))), A = TG.DU[a]; let b = 0; while (b < TG.nd - 1 && A[b + 1] <= d) b++; const q = (a * TG.nd + b) * 3; return [TG.col[q], TG.col[q + 1], TG.col[q + 2]]; };
      { let run = 0; for (let d = 8; d <= Math.min(dEnd, 430); d += 8) { const c = at(d); if (!c) break; const gM = GH(uE + (c[0] + e * (c[1] + 17) - uE) * smo((d - 12) / 70), zc + sd * d); if (gM > 7 || gM < -EL - 6) break; run = d; } if (run < 110) continue; } /* v15.78f392 川の線が短く、土手が60mほどで切れる所には置かない（田の中に、濃い緑の丸い丘が乗って見えた：角館） */
      for (let d = 8; d <= Math.min(dEnd, 430); d += d < 40 ? 4 : 9) { const c = at(d); if (!c) break; const far = c[0] + e * (c[1] + 17), u0 = uE + (far - uE) * smo((d - 12) / 70), z = zc + sd * d, gM = GH(u0, z); if (gM > 7 || gM < -EL - 6) break; const hh = hBase * smo((d - 6) / 10) * smo((7 - Math.abs(gM)) / 4) * smo((Math.min(dEnd, 430) - d) / 60), dip = (1 - smo((d - 8) / 11)) * 0.75;
        OS.forEach((t, k) => { const e0 = k < 5 ? 0 : 1, tt = e0 ? t - 1 : -t, out = tt > 0.001, wv = nz2(u0 / 9 + d / 7 + e0 * 31, sd * d / 11 + 5) - 0.5, W = 7.1 + wv * 5, o = (e0 ? 1 : -1) * (out ? 2.4 + tt * W : tt < -0.001 ? 1.15 : 2.4), pr = out ? (1 - tt) * (1 - tt * 0.25) : 1, u = u0 + o, g0 = GH(u, z), top = Math.max(g0 + 0.05, gM + hh), y = -1.07 + (tt > 0.99 ? g0 - 0.35 : Math.max(g0 + 0.05, g0 + (top - g0) * pr)) - dip * (0.8 + wv), q = cvU(u, z); PO.push(q[0], y, q[1]);
          const gB = gCol(u0, d), cB = gB ? new T.Color(gB[0], gB[1], gB[2]).multiplyScalar(0.94 + 0.16 * wv).lerp(cG, 0.12) : cG /* v15.78f392 土手の草も、まわりの地面と同じ明るさに（一色の濃い緑で、丸い丘を置いたように見えた：角館） */, col = k === 4 || k === 5 ? cB.clone().lerp(cR, 0.72 * smo((d - 15) / 14) * smo((Math.min(dEnd, 430) - d) / 40)) : cB /* v15.78f368 土手の上の道は、細い踏み跡に。線路ぎわと先は草にとける（幅の広い土の板が、田の中で切れていた：角館） */, gc = out || dip > 0 ? gCol(u, d) : null, f = gc ? Math.max(out ? Math.min(1, tt * 1.15 + wv * 0.5) : 0, Math.min(1, dip * 1.3)) : 0, F2 = Math.max(0, f); CO.push(col.r + ((gc ? gc[0] : 0) - col.r) * F2, col.g + ((gc ? gc[1] : 0) - col.g) * F2, col.b + ((gc ? gc[2] : 0) - col.b) * F2); UV.push(u, z); });
        const m = OS.length; if (n++) { const b = PO.length / 3 - m * 2; for (let k = 0; k < m - 1; k++) { const v = [b + k, b + k + m, b + k + 1, b + k + 1, b + k + m, b + k + m + 1]; if (sd < 0) v.reverse(); IX.push(...v); } } }
      if (n > 2) { const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.BufferAttribute(new Float32Array(PO), 3)); G2.setAttribute('color', new T.BufferAttribute(new Float32Array(CO), 3)); G2.setAttribute('uv', new T.BufferAttribute(new Float32Array(UV), 2)); G2.setIndex(IX); G2.computeVertexNormals(); const m = new T.Mesh(G2, snowAmt(R, 0) > 0.5 ? M.snow : M.terr); m.userData.noLift = true; m.receiveShadow = true; g.add(m); }
    } }
    if (rvP && rvP.mid >= x0 && rvP.mid < x0 + RIDE_CH) for (const s of [-1, 1]) { const Q = rvP.side[s].P, P = [], N = [], U = [], I = []; Q.forEach(([u, d, hw], k) => { const a = Q[Math.max(0, k - 1)], b = Q[Math.min(Q.length - 1, k + 1)], du = b[0] - a[0], dd = b[1] - a[1], l = Math.hypot(du, dd) || 1; for (const e of [-1, 1]) { const u16 = u + e * dd / l * (hw + 16), mg = hw + (u16 > rvP.lo && u16 < rvP.hi ? 16 : 5), uu = u + e * dd / l * mg, d2 = Math.max(0, d - e * du / l * mg), /* v15.78f130 水の板を河原の下まで広げ、水ぎわは地面の形で決める（川と河原の境がまっすぐな線だった：羽前椿） */ F = R.F(uu); P.push(F.x + s * d2 * Math.sin(F.phi), rvY(u, s), F.z + s * d2 * Math.cos(F.phi)); N.push(0, 1, 0); U.push(uu, s * d2); } if (k) { const z = k * 2 - 2; if (s > 0) I.push(z, z + 2, z + 1, z + 1, z + 2, z + 3); else I.push(z, z + 1, z + 2, z + 1, z + 3, z + 2); } });
      const ge = new T.BufferGeometry(); for (const [n, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) ge.setAttribute(n, new T.BufferAttribute(new Float32Array(A), c)); ge.setIndex(I); const m = new T.Mesh(ge, M.water); M.water.side = T.DoubleSide || 2; m.receiveShadow = true; G.add(m); } // v15.78f125 鉄橋の下の川の水面（1つの橋に1本）
    if (inStation) return finish();
    terrain(-1); terrain(1);
    R._iwa = null; if (IWA && Q() && !R.show && !tun && !arr && !brg && (R.urban || 0) < 0.4) { const po = (u) => aprP == null ? 0 : smo(1 - Math.abs(u - aprP) / 60); R._iwa = { zc }; for (const s of [-1, 1]) { const sh = sideH(cx, s); if (sh && (sh.yd || sh.port)) continue;
      R._iwa[s] = IWA.make({ G, R, TG: tGA[s], x0, L: RIDE_CH, s, zc, GH, sOf, dMin: 4.7 + (dbl && Math.sign(R.dz2) === s ? 4 : 0), snow: snowAmt(R, 0) > 0.45, moss: grassHex(R, '#5c7a3c'), rate: (u) => { const q = sideH(u, s); if (q && (clsAt(q, 20) === 7 || (q.road && q.road.d < 22))) return 0; const b = fbm((sOf(u) + s * 700) / 90 + (R.seed % 71), 4.4); return Math.max(0.95 * po(u), 0.2 + 0.75 * smo((b - 0.36) / 0.2)); } }); } } // v15.78f217 切り通しの岩はだ
    const yoh = {}; if (YOH && !EL && !tun && !arr) { const zlo = Math.min(...tz) - 1.7, zhi = Math.max(...tz) + 1.7, C0 = (u) => { const ic = Math.floor((u - x0) / RIDE_CH); if (ic === 0) return 1; const c = cx + ic * RIDE_CH, q = landRowAt(R, sOf(c)); if (Math.abs(c - R.stX) < 260 || (R.arriveX != null && Math.abs(c - R.arriveX) < 120) || (R.platX && R.platX.some((x) => Math.abs(c - x) < 120))) return 0; return q && q[7] === 1 ? 2 : (q && q[7] === 2) || (R.via81 ? viaAt(R, sOf(c)) : R.elev) ? 0 : 1; }, oc = {}, sw = snowAmt(R, 0) > 0.5; // v15.78f432 切り通しの壁（となりの区画が駅・鉄橋なら手前で低く終える。トンネルなら坑口までつづける）
      for (const s of [-1, 1]) { const tg = topG(s); if (tg) yoh[s] = YOH.make({ G, R, x0, L: RIDE_CH, s, d0: Math.abs((s > 0 ? zhi : zlo) - zc) + 1.85, on: (u) => { const k = Math.floor((u - x0) / RIDE_CH), n = k in oc ? oc[k] : (oc[k] = C0(u)); return n === 2 || (n === 1 && GH(u, zc + s * 14, 1) > 4.2 && !(isRiver && Math.abs(u - rx) < 17) && !(isCross && Math.abs(u - crx) < 8)); }, sOf, gy: (u, d) => tg(u, zc + s * d) - 1.07, gc: (u, d) => { const TG = tGrid[s]; if (!TG || !TG.col) return null; const fa = Math.max(0, Math.min(TG.nu - 1.001, (u - x0) / RIDE_CH * (TG.nu - 1))), a = Math.floor(fa), f = fa - a, C = [a, a + 1].map((k) => { const A = TG.DU[k]; let b = 0; while (b < TG.nd - 1 && A[b + 1] <= d) b++; return (k * TG.nd + b) * 3; }); return [0, 1, 2].map((k) => TG.col[C[0] + k] * (1 - f) + TG.col[C[1] + k] * f); }, M, snow: sw ? new T.Color(grassHex(R, '#ffffff')) : null, fbm }); } }
    if (KABE && !R.show && !tun && !brg) for (const s of [-1, 1]) if ([0, 10, 20, 30, 40, 50].some((o) => wlN(Math.round((x0 + o) / 10), s) > 0.3)) KABE.make({ G, R, x0, L: RIDE_CH, s, dW: wlD(s), k: (u) => wlK(u, s), g: (u, d) => GH(u, zc + s * d) - 1.07, sOf, snow: snowAmt(R, 0) }); // v15.78f229 谷川ぞいの壁と手すり
    if (YUKINO && Q() && !tun && !brg && !inStation && !arr && row && !R.show && snowAmt(R, 0) > 0.45 && (R.urban || 0) < 0.5) for (const s of [-1, 1]) { const at = {}, sd = (u) => at[Math.round(u)] || (at[Math.round(u)] = sideH(u, s) || {}); YUKINO.make({ G, R, x0, L: RIDE_CH, s, zc, sOf, snow: snowAmt(R, 0), amt: LIGHT() ? 0.4 : 1, g: (u, d) => GH(u, zc + s * d) - 1.07, near: 5.4 + (dbl && Math.sign(R.dz2) === s ? 4 : 0), edge: (u, d) => { const q = sd(u), W = q.wt; return [1, 2, 4, 5, 8, 9].includes(clsAt(q, d)) && !q.yd && !q.port && !(q.road && d > q.road.d - 4.5 && d < q.road.d + 4.5) && !(W && d > W.d - 3) && !(isCross && Math.abs(u - crx) < 4.5) && wlN(Math.round(u / 10), s) < 0.05 && !brO(u, s); }, paddy: (u, d) => clsAt(sd(u), d) === 1, ok: (u, d) => { const q = sd(u), W = q.wt; if (![1, 2, 4].includes(clsAt(q, d)) || q.yd || q.port) return false; if (q.road && Math.abs(d - q.road.d) < 5) return false; if (W && d > W.d - 5 && d < W.d + W.w + 5) return false; if (q.shore != null && d > q.shore - 6) return false; return !(isCross && Math.abs(u - crx) < 4.5) && !(d < 13 && dbl && Math.sign(R.dz2) === s && d < 9) && Math.abs(GH(u, zc + s * d)) < 6; } }); } // v15.78f274 雪の田畑の枯れ草の線・刈り株・足あと
    if (HASHI && !R.show && !tun && !brg) for (const s of [-1, 1]) if ([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].some((k) => brO(x0 + k * 5, s))) HASHI.make({ G, R, x0, L: RIDE_CH, s, on: (u) => brO(u, s), road: (u) => (sideH(u, s) || {}).road, y: (u, d) => GH(u, zc + s * d) - 1.07, gnd: (u, d) => TH(u, s, d, sideH(u, s)) - 1.07, sOf, snow: snowAmt(R, 0), grav: false }); // v15.78f231 並ぶ道の橋
    // v15.78f285 橋をわたった先が急な山で道を描けない所は、橋のはしから山すそにそって続く道を作る（ride_hashi.js の tail）
    if (HASHI && !R.show && !tun) for (const s of [-1, 1]) for (let k = Math.round(x0 / 5) - 26; k <= Math.round((x0 + RIDE_CH) / 5) + 26; k++) for (const e of [-1, 1]) if (brO(k * 5, s) && !brO((k + e) * 5, s)) {
      const KB = R.farBr || (R.farBr = new Map()), key = 'T' + (k * 8 + (s + 1) * 2 + (e + 1) / 2); let u0 = k * 5, Pt = KB.get(key);
      if (Pt === undefined) { const q = (u) => sideH(u, s) || {}; for (let j = 0; j < 5 && q(u0 + e * 5).road; j++) u0 += e * 5; /* 道のある最後の所から */ const a = q(u0), W = a.wt || q(u0 - e * 10).wt; Pt = null; if (a.road && W && a.road.d > W.d + W.w / 2 && !q(u0 + e * 5).road && (rdUp(u0, s) || rdUp(u0 + e * 5, s) || rdUp(u0 + e * 10, s))) Pt = HASHI.tail({ R, s, e, u0, b0: k * 5, yR: (u) => rdB(u, s) - 1.04, road: (u) => q(u).road, wt: (u) => q(u).wt, gnd: (u, d) => TH(u, s, d, q(u)) - 1.07, y0: rdB(u0, s) - 1.04, sOf }); KB.set(key, Pt); }
      if (Pt) HASHI.make({ G, R, x0, L: RIDE_CH, s, path: { pts: Pt.shelf, id: Pt.id, wall: true }, sOf, wallM: TANI && Q() ? TANI.wallM() : null, snow: snowAmt(R, 0), grass: ((c) => [c.r, c.g, c.b])(new T.Color(grassHex(R, '#5c6a3c')).multiplyScalar(0.62)) });
    }
    // v15.78f238 線路から離れていき、川の向こうへわたる道（データの帯の外へ出る）の橋。道の終わりから、道の向きにそって向こう岸まで
    if (HASHI && !R.show && !tun) for (const s of [-1, 1]) for (let k = Math.round(x0 / 10) - 20; k <= Math.round((x0 + RIDE_CH) / 10) + 20; k++) if (rdGone(k * 10, s)) for (const e of [-1, 1]) if (!rdGone((k - e) * 10, s) && rvIn(k - e, s) === 0) {
      const KB = R.farBr || (R.farBr = new Map()), key = k * 8 + (s + 1) * 2 + (e + 1) / 2; let Pt = KB.get(key);
      if (Pt === undefined) { const u0 = k * 10 - e * 7, q = (u) => sideH(u, s) || {}; Pt = q(u0).road && q(u0).wt ? HASHI.far({ R, s, e, u0, road: (u) => q(u).road, wt: (u) => q(u).wt, gnd: (u, d) => TH(u, s, d, sideH(u, s)) - 1.07, wy: (u) => (q(u).wt ? wLv(u, s, sideH(u, s)) : wLv(u0, s, sideH(u0, s))) + 0.95, y0: rdB(u0 - e * 8, s) - 0.98, sOf }) : null; KB.set(key, Pt); }
      if (Pt) for (const path of [Pt, { pts: Pt.shelf, id: Pt.id, wall: true }]) HASHI.make({ G, R, x0, L: RIDE_CH, s, path, sOf, snow: snowAmt(R, 0), grass: ((c) => [c.r, c.g, c.b])(new T.Color(grassHex(R, '#5c6a3c')).multiplyScalar(0.62)) });
    }
    const farHit = (u, s, d, r) => { if (!R.farBr) return false; const F = R.F(u), x = F.x + s * d * Math.sin(F.phi), z = F.z + s * d * Math.cos(F.phi); for (const P of R.farBr.values()) if (P) for (const A of [P.pts, P.shelf]) for (const n of A) if (Math.abs(n.x - x) < r && Math.abs(n.z - z) < r) return true; return false; }; // 向こう岸へわたる橋の上か（木と電柱を立てない）
    if (TANI && !R.show && !brg && (R.urban || 0) < 0.4) for (const s of [-1, 1]) { const q0 = sideH(cx, s); if (!q0 || !q0.wt || q0.yd || q0.port) continue; TANI.make({ G, R, x0, L: RIDE_CH, s, TG: tGA[s], GH: (u, k, d) => GH(u, zc + k * d), sOf, snow: snowAmt(R, 0), moss: grassHex(R, '#5c7a3c'), amt: LIGHT() ? 0.5 : 1, at: (u) => { const q = sideH(u, s), W = q && q.wt; return W && W.kw > 0.05 && !(rvP && Math.abs(u - rvP.mid) < 70) ? { d: W.d, w: W.w, y: wLv(u, s, q) + 0.95, kw: W.kw, road: q.road } : null; } }); } // v15.78f228 谷川の岩と瀬
    // v15.78f138 中州と砂州：川の中に、流れの向きに長い石の州を置く（川幅いっぱいに水があり、湖のように見えていた）。地面の網の目では粗くて板のように角ばるので、州だけの細かい形で。川にそった 84m ごとに1つまで
    const soilG = (() => { const c = new T.Color(grassHex(R, '#74764f')); return [c.r, c.g, c.b]; })(), twnC = (sh, d) => { const c = sh ? clsAt(sh, d) : 0; return c === 7 || c === 8 || ((c === 11 || c === 12) && sh.c.includes(7)); };
    if (GOGAN && TANI && !R.show && !brg && !tun) for (const s of [-1, 1]) { const q0 = sideH(cx, s), TG = tGA[s]; if (!q0 || !q0.wt || !TG || q0.yd || q0.port) continue; const row = (a, d) => { const D = TG.DU[a], n = TG.nd; let b = 0; while (b < n - 2 && D[b + 1] < d) b++; const f = Math.max(0, Math.min(1, (d - D[b]) / Math.max(0.01, D[b + 1] - D[b]))), p = (a * n + b) * 3 + 1; return TG.pos[p] + (TG.pos[p + 3] - TG.pos[p]) * f; };
      GOGAN.make({ G, L: RIDE_CH, at: (a) => { const q = sideH(x0 + a, s), W = q && q.wt; return W && W.kw > 0.4 && W.d < 150 ? { d: W.d, w: W.w, y: wLv(x0 + a, s, q) + 0.95 } : null; }, gr: (a, d) => { const f = Math.max(0, Math.min(TG.nu - 1.001, a / 5)), i = Math.floor(f), y0 = row(i, d), y1 = row(i + 1, d); return y0 + (y1 - y0) * (f - i); }, W3: (a, d, y) => { const F = R.F(x0 + a); return [F.x + s * d * Math.sin(F.phi), y, F.z + s * d * Math.cos(F.phi)]; }, town: (a, d) => twnC(sideH(x0 + a, s), d), X: (a) => sOf(x0 + a), snow: snowAmt(R, 0), seed: (R.seed || 0) % 53 + s, soil: soilG }); }
    if (TANI && rvP && !R.show && !inStation) for (const s of [-1, 1]) { // v15.78f236 鉄橋の下の川にも、岩と瀬と石ころの河原（ride_tani.js を、川にそった座標で使う）
      const TG = tGA[s], P0 = rvP.side[s].P, C = []; if (!TG || P0.length < 2) continue; let len = 0; P0.forEach((q, k) => { if (k) len += Math.hypot(q[0] - P0[k - 1][0], q[1] - P0[k - 1][1]); C.push(len); }); const Lr = Math.min(170, len); if (Lr < 14) continue;
      const TN = P0.map((_, k) => { const p = P0[Math.max(0, k - 1)], q = P0[Math.min(P0.length - 1, k + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }); // 曲がりでは向きを少しずつ変える（折れ目の外がわが空いて、岩が列に並んだ）
      const pt = (a) => { const v = Math.max(0, Math.min(len - 0.01, a)); let k = 1; while (k < C.length - 1 && C[k] < v) k++; const p = P0[k - 1], q = P0[k], l = Math.max(0.01, C[k] - C[k - 1]), f = (v - C[k - 1]) / l; return { u: p[0] + (q[0] - p[0]) * f, d: p[1] + (q[1] - p[1]) * f + (a > v ? a - v : 0), h: p[2] + (q[2] - p[2]) * f, ...((x, y) => { const n = Math.hypot(x, y) || 1; return { tu: x / n, td: y / n }; })(TN[k - 1][0] + (TN[k][0] - TN[k - 1][0]) * f, TN[k - 1][1] + (TN[k][1] - TN[k - 1][1]) * f) }; };
      const DC = 75, ud = (a, l) => { const p = pt(a); return [p.u + (l - DC) * p.td, p.d - (l - DC) * p.tu]; }, inC = (a, l) => { const [u, d] = ud(a, l); return u >= x0 && u < x0 + RIDE_CH && d > 3.2; };
      const row = (a, d) => { const D = TG.DU[a], n = TG.nd; let b = 0; while (b < n - 2 && D[b + 1] < d) b++; const f = Math.max(0, Math.min(1, (d - D[b]) / Math.max(0.01, D[b + 1] - D[b]))), p = (a * n + b) * 3 + 1; return TG.pos[p] + (TG.pos[p + 3] - TG.pos[p]) * f; };
      const gr = (a, l) => { const [u, d] = ud(a, l), f = Math.max(0, Math.min(TG.nu - 1.001, (u - x0) / 5)), i = Math.floor(f), y0 = row(i, Math.max(0, d)), y1 = row(i + 1, Math.max(0, d)); return y0 + (y1 - y0) * (f - i); };
      const eg = (p, e) => { let o = p.h - 12; for (; o < p.h + 16; o += 1) { const u = p.u + e * o * p.td, d = p.d - e * o * p.tu; if (rvD(u, s, Math.max(0, d)) > 3.4) break; } return Math.max(3, o); }; /* 本当の水ぎわ */
      if (GOGAN) GOGAN.make({ G, L: Lr, at: (a) => { const p = pt(a); if (p.h > 54 || p.d < 14) return null; const h0 = eg(p, -1) - 2, h1 = eg(p, 1) - 2; return { d: DC - h0, w: h0 + h1, y: rvY(p.u, s) }; }, gr, inC, W3: (a, l, y) => { const [u, d] = ud(a, l), F = R.F(u); return [F.x + s * d * Math.sin(F.phi), y, F.z + s * d * Math.cos(F.phi)]; }, far: true, town: (a, l) => { const [u, d] = ud(a, l); return d > 12 && tw1(u, s, d) > 0.35; }, X: (a) => Math.round(sOf(rvP.mid)) * 3 + s * 611 + a, snow: snowAmt(R, 0), seed: (R.seed || 0) % 53 + s, soil: soilG });
      if ((R.urban || 0) >= 0.4) continue; const kV = (() => { let m = 0; for (const z of [-1, 1]) { const Pz = rvP.side[z].P, y = rvY(rvP.mid, z), q = []; for (const [u, d, h] of Pz) { if (d < 30 || d > 150) continue; let v = 0; for (const e of [-1, 1]) for (const o of [30, 60, 110]) v = Math.max(v, (GH(u + e * (h + o), zc + z * d, true) - 1.07 - y) / o); q.push(v); } if (q.length) m = Math.max(m, q.reduce((a, b) => a + b, 0) / q.length); } return smo((m - 0.1) / 0.25); })(); if (kV < 0.18) continue; // 山あいの川だけ（両がわのどちらかの岸が高い）
      TANI.make({ G, R, x0: 0, L: Lr, s, sOf: (a) => Math.round(sOf(rvP.mid)) * 3 + s * 611 + a, snow: snowAmt(R, 0), moss: grassHex(R, '#5c7a3c'), amt: LIGHT() ? 0.5 : 1, at: (a) => { const p = pt(a); if (p.h > 54) return null; const h0 = eg(p, -1), h1 = eg(p, 1); return { d: DC - h0, w: h0 + h1, y: rvY(p.u, s), kw: 1, v: Math.max(0.65, kV) * smo((Lr - a) / (Lr < len ? 25 : 8)) * (p.h > 40 ? (54 - p.h) / 14 : 1) }; },
        rv: { gr, inC, rMax: Math.min(3.6, 1.5 + EL * 0.18), nK: Math.max(1, P0[0][2] / 16), W3: (a, l, y) => { const [u, d] = ud(a, l), F = R.F(u); return [F.x + s * d * Math.sin(F.phi), y, F.z + s * d * Math.cos(F.phi)]; } } }); }
    const bars = []; if (!R.show && !tun && M.terrG) for (const s of [-1, 1]) { const Q0 = rvP ? rvP.side[s].P : null, lnQ = (d) => { for (let k = 1; k < Q0.length; k++) if (Q0[k][1] >= d) { const a = Q0[k - 1], b = Q0[k], f = (d - a[1]) / Math.max(0.01, b[1] - a[1]); return [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f]; } return null; };
      if (Q0 && !(rvP.mid >= x0 && rvP.mid < x0 + RIDE_CH)) continue; if (!Q0 && (brg || nbF(-1, 2) || nbF(1, 2))) continue; const SL = Q0 ? 84 : 112, nb2 = !Q0 && (nbF(-2, 2) || nbF(2, 2)); /* v15.78f435 中州は、1970年代の空中写真（会津田島の阿賀川）のように、川幅の半分近くを占める葉の形で、右岸と左岸にかわるがわる寄せる（細長い黒い棒に見えた） */
      const kO = Q0 ? Math.round(sOf(rvP.mid) / 10) * 7 : 0, i0 = Q0 ? 0 : Math.floor((x0 - SL) / SL), i1 = Q0 ? 4 : Math.floor((x0 + RIDE_CH) / SL) + 1;
      for (let i = i0; i <= i1; i++) { const hs = (k) => Math.abs(Math.sin((i + kO) * 91.7 + k * 47.3 + s * 5.1) * 43758.5453) % 1; if (hs(1) > (Q0 ? 0.9 : 0.88)) continue; let hl = Q0 ? 20 + hs(2) * 17 : Math.min(nb2 ? 42 : 99, 28 + hs(2) * 25), a0 = (i + 0.5) * SL + (hs(4) - 0.5) * (SL - 6 - 2 * hl); if (!Q0 && !(a0 >= x0 && a0 < x0 + RIDE_CH)) continue;
        const at = Q0 ? (a) => { const c = a > 6 ? lnQ(a) : null; return c && { u: c[0], w: c[1] * 2, y: rvY(c[0], s) }; } : (a) => { const sh = sideH(a, s), W = sh && sh.wt; return W && W.kw > 0.5 && !(sh.road && sh.road.d > W.d - 8 && sh.road.d < W.d + W.w + 8) ? { u: W.d + W.w / 2, w: W.w, y: wLv(a, s, sh) + 0.95 } : null; };
        const c0 = at(a0); let cA = at(a0 - hl * 1.15), cB = at(a0 + hl * 1.15); for (let j = 0; j < 2 && !Q0 && (!cA || !cB); j++) { hl *= 0.72; cA = at(a0 - hl * 1.15); cB = at(a0 + hl * 1.15); } if (!c0 || !cA || !cB) continue; const wm = Math.min(c0.w, cA.w, cB.w); if (wm < 17 || wm > 150 || (Q0 && a0 + hl > Q0[Q0.length - 1][1] - 25)) continue;
        const hw = Math.min(26, hl * 0.42, wm * (0.19 + hs(3) * 0.1)), of = (hs(5) < 0.25 ? (hs(6) - 0.5) * 0.24 : ((i & 1) ^ (hs(5) < 0.4) ? -1 : 1) * (0.2 + hs(6) * 0.16)) * wm, sl = (hs(9) < 0.5 ? -1 : 1) * (0.25 + hs(10) * 0.45), NA = 80, NRg = [0, 0.25, 0.45, 0.6, 0.72, 0.82, 0.9, 0.96, 1, 1.05, 1.12], P = [], C = [], U = [], V = [], WQ = [], I = [], gc = new T.Color(snowAmt(R, 0) > 0.5 ? '#6d6f70' /* v15.78f385 ぬれた石。黄土色のふちに見えた */ : SEASON === 'winter' ? '#857c5c' : SEASON === 'autumn' ? '#6f6d46' : SEASON === 'spring' ? '#646b42' : '#566a3c').multiplyScalar(0.92); let bad = false; const put = (r, th) => { const sn = Math.sin(th), sP = Math.sign(sn) * Math.pow(Math.abs(sn), 1.12), wob = 1 + 0.44 * (nz2(Math.cos(th) * 1.6 + i * 7.3 + 50, Math.sin(th) * 1.6 + kO + 60) - 0.5) + 0.26 * sn * sn * (nz2(Math.cos(th) * 4 + i * 3.1 + 90, Math.sin(th) * 4 + 70) - 0.5) + 0.1 * sn * sn * (nz2(Math.cos(th) * 10 + i * 5.7 + 20, Math.sin(th) * 10 + 33) - 0.5), da = Math.cos(th) * r * wob * hl, a = a0 + da, q = at(a); if (!q) { bad = true; return null; } const c = of + sP * r * wob * hw + da / hl * hw * sl + Math.sin(da / hl * 1.7 + hs(7) * 6) * hw * 0.3, u = Q0 ? q.u + c : a, d = Q0 ? a : q.u + c, F = R.F(u); return [F.x + s * d * Math.sin(F.phi), q.y + (r > 1 ? -3 * (r - 1) : 1.05 * (1 - Math.pow(r, 2)) * (0.62 + 0.76 * nz2(a / 7, c / 5 + 30)) + Math.min(0.16, Math.max(0, 1 - r) * 0.5) * (nz2(a / 2.2 + 8, c / 2 + 3) - 0.5)), F.z + s * d * Math.cos(F.phi), u, d, q.y]; };
        for (const r of NRg) for (let k = 0; k <= NA; k++) { const v = put(r, (k % NA) / NA * 6.2832); if (!v) break; P.push(v[0], v[1], v[2]); U.push(v[3], s * v[4]); V.push(200); WQ.push(10 - (v[1] - v[5])); const n = 0.8 + 0.4 * nz2(v[3] / 6, v[4] / 6), sw = snowAmt(R, 0) > 0.5 ? smo((v[1] - v[5] - 0.12 - 0.22 * nz2(v[3] / 2.1 + 9, v[4] / 2.1)) / 0.16) : 0; /* v15.78f277 雪国の冬の州は、水ぎわの石だけ残して雪をかぶる（茶色い島に見えた） */ C.push(gc.r * n + (0.86 - gc.r * n) * sw, gc.g * n + (0.89 - gc.g * n) * sw, gc.b * n + (0.94 - gc.b * n) * sw); }
        if (bad) continue; for (let j = 0; j < NRg.length - 1; j++) for (let k = 0; k < NA; k++) { const a = j * (NA + 1) + k, b = a + NA + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
        { const f = I.slice(-6), X = (k) => [P[k * 3], P[k * 3 + 2]], [A, B, D] = [X(f[0]), X(f[1]), X(f[2])]; if ((B[1] - A[1]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[1] - A[1]) < 0) for (let k = 0; k < I.length; k += 3) { const z = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = z; } }
        const ge = new T.BufferGeometry(); for (const [n, A, c] of [['position', P, 3], ['color', C, 3], ['uv', U, 2], ['rvd', V, 1], ['wsh', WQ, 1]]) ge.setAttribute(n, new T.BufferAttribute(new Float32Array(A), c)); ge.setIndex(I); ge.computeVertexNormals(); const m = new T.Mesh(ge, snowAmt(R, 0) > 0.5 ? (M.snow || M.terr) : M.terrG); m.userData.keep = true; m.receiveShadow = true; G.add(m); bars.push({ s, put, hs, hl, hw }); } }
    const doL = {}; /* v15.78f438 道の坑門は、道を引いたあとで、道が坑口まで来ている時だけ（土手の途中に口だけがあいていた：高山） */ if (aprP === x0 || aprP === x0 + RIDE_CH) for (const s of [-1, 1]) { const rd = (sideH(cx, s) || {}).road; if (rd && rd.d < 60 && KOMON) doL[s] = (plain) => piece(aprP, () => { const k = aprP === x0 ? 1 : -1, r1 = (sideH(aprP + k * 0.5, s) || {}).road || rd, zR = zc + s * r1.d, gz = (z) => GH(aprP + k * 0.5, z) - 1.04, uQ = aprP + k * 0.5, shQ = sideH(uQ, s), gi = (z) => { const d = Math.abs(z - zc), hr = GH(uQ, z, true), sC = !shQ ? 0 : Math.max(shQ.shore != null ? Math.max(0, d - Math.max(16, shQ.shore - 40)) * 1.15 : 0, shQ.wt ? Math.max(0, d - Math.max(14, shQ.wt.d - 42)) * 1.15 : 0); return Math.max(gz(z), Math.max(Math.min(Math.max(12.5 - Math.max(0, d - 8) * 0.22 - sC, doM(uQ, s, d, hr)), rivC(uQ, s, d)), rivM(uQ, s, d, hr, shQ, 1)) - 1.04); }, sn = snowAmt(R, 0) > 0.5; KOMON.doro(g, { xe: aprP, k, zm: zR, w: Math.max(4.6, r1.w + 0.8), yb: gz(zR), hw: Math.min(r1.w / 2 + 11, r1.d - 5), hIn: (z) => { let m = gi(z); for (const a of [2, 4]) for (const b of [2, 4]) m = Math.max(m, (gi(z - a) * b + gi(z + b) * a) / (a + b)); return m + 0.45; } /* v15.78f441 山の面は数mごとの点をまっすぐ結ぶので、その高さまで土を上げる（口の上に、山のはしが白い切れはしになって浮いた） */, matG: sn ? M.snow || M.terr : M.terr, col: sn ? '#b9c4d0' : grassHex(R, '#566b38'), snow: sn, gLo: gz, plain, seed: Math.round(Math.abs(sOf(aprP))) % 97 }); }); /* v15.78f342 丸い口の坑門 */ else if (rd && rd.d < 60) piece(aprP, () => { const zR = zc + s * rd.d, ph = Math.max(6.2, 13.1 - Math.max(0, rd.d - rd.w / 2 - 14) * 0.22); vb(1.4, ph, rd.w + 12, aprP, -1.3, zR, '#9c978b', true); if (KOMON && Q()) KOMON.panel(g, 'con', { xe: aprP + (aprP === x0 ? 0.725 : -0.725), k: aprP === x0 ? 1 : -1, za: zR - rd.w / 2 - 6, zb: zR + rd.w / 2 + 6, y0: -1.3, y1: ph - 1.3 }); vb(1.5, 4.4, rd.w + 0.6, aprP, -1.25, zR, '#151413'); vb(1.5, 0.6, rd.w * 0.8, aprP, 3.1, zR, '#151413'); vb(1.5, 0.5, rd.w * 0.5, aprP, 3.65, zR, '#151413'); vb(1.6, 0.5, rd.w + 13, aprP, ph - 1.3, zR, '#8a857a'); { const sg = aprP === x0 ? -1 : 1, bm = vbG(7, 0.6, rd.w + 13, 0, 0, 0, grassHex(R, '#5d7a4c')); bm.position.set(aprP + sg * 3.4, ph + 0.4, zR); bm.rotation.z = sg * 0.45; } }); } // v15.78f5/f96 並ぶ道もトンネルへ（道の坑門。山のすき間をふさぐ）
    const rvMen = (s) => { const kapW = (R.F(x0 + RIDE_CH).phi - R.F(x0).phi) / RIDE_CH, F0 = R.F(cx), c0 = Math.cos(F0.phi), n0 = Math.sin(F0.phi), cvU = (u, z) => { const F = R.F(u), b = z - zc, dx = F.x + b * Math.sin(F.phi) - F0.x, dz = F.z + b * Math.cos(F.phi) - F0.z; return [dx * c0 - dz * n0 + cx, dx * n0 + dz * c0 + zc]; }; // v15.78f440 川の水面を描く所を1つにまとめ、トンネルの区画からも呼ぶ（トンネルのわきを流れる川が、坑口の所で一直線に切れていた：高山）
      // v15.78f320 描いてある地面の網の目が、水面から出る所（本当の水ぎわ）を、川のまん中から外へさがす
      const TGw = tGA[s], tgY = (f, d) => { const n = TGw.nu - 1, q = Math.min(n - 1e-6, Math.max(0, f * n)), c = Math.floor(q), e = (a) => { const D = TGw.DU[a]; let b = 1; while (b < TGw.nd - 1 && D[b] < d) b++; const i = (a * TGw.nd + b) * 3 + 1, h = TGw.pos[i - 3]; return h + (TGw.pos[i] - h) * Math.max(0, Math.min(1, (d - D[b - 1]) / Math.max(0.01, D[b] - D[b - 1]))); }; return e(c) * (1 - q + c) + e(c + 1) * (q - c); };
      const icW = [], icO = Q() && !LIGHT() && snowAmt(R, 0) > 0.5 && !!TGw, icE = (xm, d, w, y) => { const f = (xm - x0) / RIDE_CH, m = d + w / 2, go = (k, lim) => { for (let e = Math.max(0, w / 2 - 8); e < lim; e += 0.5) if (tgY(f, m + k * e) > y) return m + k * e; return m + k * lim; }; return [go(-1, w / 2 + Math.min(14, d * 0.5)), go(1, w / 2 + 14)]; };
      if ((!brg || rvP) && !R.show) { const P = [], I = [], Uw = [], icS = []; let prv = -1; for (let xm = x0; xm <= x0 + RIDE_CH + 0.01; xm += 5) { const shq = sideH(xm, s), W = shq && shq.wt; if (!W || (tun && !tunW(shq)) || W.d > 290 || clsAt(shq, W.d + W.w / 2) >= 14) { prv = -1; continue; } const dm = W.d + W.w / 2, wy = (rvP ? ((yo) => yo + (rvP.yW - yo) * rvK(xm))(wLv(xm, s, shq) + 0.95) - 0.05 : wLv(xm, s, shq) + 0.95 + (W.bend > 0 ? 0 : Math.min(...[0.2, 0.5, 0.8].map((f) => { const e = W.d + W.w * f; return GH(xm, zc + s * e, brO(xm, s) ? 1 : 0) - TH(xm, s, e, shq); }))) /* v15.78f284 道の橋の下では、橋の上の高さを使わない（水面が橋まで滝のようにつり上がった） */) - g.position.y, k = P.length / 3; if (1 + s * (W.d + W.w + 3.5) * kapW < 0.05) { prv = -1; continue; } const icQ = icO ? icE(xm, W.d, W.w, wy + g.position.y) : null, wa0 = icQ ? Math.min(W.d - 3.5, icQ[0] - 1) : W.d - 3.5, wa1 = icQ ? Math.max(W.d + W.w + 3.5, icQ[1] + 1) : W.d + W.w + 3.5; if (icQ) { icS.push([xm, wy, icQ[0], icQ[1] - icQ[0]]); icW.push([xm, icQ[0], icQ[1]]); } { const xe = xm === x0 ? x0 - 0.5 : xm /* v15.78f275 となりの区画と少し重ねる（つぎ目から川底が細い線で見えた） */, p0 = cvU(xe, zc + s * wa0), p1 = cvU(xe, zc + s * wa1); P.push(p0[0], wy, p0[1], p1[0], wy, p1[1]); Uw.push(xm, s * wa0, xm, s * wa1); } if (prv >= 0) { if (s < 0) I.push(prv, k, prv + 1, prv + 1, k, k + 1); else I.push(prv, prv + 1, k, prv + 1, k + 1, k); } prv = k; }
        if (I.length) { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length).map((_, j) => (j % 3 === 1 ? 1 : 0)), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(Uw), 2)); geo.setIndex(I); const m = new T.Mesh(geo, M.water); m.userData.noLift = true; m.material.side = T.DoubleSide || 2; g.add(m);
          if (icO) { const P2 = [], U2 = [], I2 = []; icS.forEach(([xm, wy, d, w], i) => { const w2 = Math.min(6.5, w * 0.45), k = P2.length / 3; for (const [a, b, o0, o1] of [[d - 1.2, d + w2, -1.2, w2], [d + w + 1.2, d + w - w2, -1.2, w2]]) { const A = cvU(xm, zc + s * a), B = cvU(xm, zc + s * b); P2.push(A[0], wy + 0.035, A[1], B[0], wy + 0.035, B[1]); const u = xm + (o0 && a > d ? 517 : 0) + s * 91; U2.push(u, o0, u, o1); } if (i && xm - icS[i - 1][0] < 5.1) for (const e of [0, 2]) { const p = k - 4 + e, q = k + e, X = (j) => P2[j * 3], Z = (j) => P2[j * 3 + 2]; /* 上から見て表に（裏返しだと暗い茶色になる） */ if ((Z(q) - Z(p)) * (X(p + 1) - X(p)) - (X(q) - X(p)) * (Z(p + 1) - Z(p)) > 0) I2.push(p, q, p + 1, p + 1, q, q + 1); else I2.push(p, p + 1, q, p + 1, q + 1, q); } });
            if (I2.length) { const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.BufferAttribute(new Float32Array(P2), 3)); g2.setAttribute('normal', new T.BufferAttribute(new Float32Array(P2.length).map((_, j) => (j % 3 === 1 ? 1 : 0)), 3)); g2.setAttribute('uv', new T.BufferAttribute(new Float32Array(U2), 2)); g2.setIndex(I2); const m2 = new T.Mesh(g2, iceM()); m2.userData.noLift = true; m2.userData.keep = true; m2.receiveShadow = true; g.add(m2); } } } } // v15.78f102 本物の川・湖の水面
      return icW; };
    if (tun) { if (!R.show) piece(cx, () => { for (const s of [-1, 1]) if ([x0, cx, x0 + RIDE_CH].some((u) => tunW(sideH(u, s)))) rvMen(s); }); // v15.74z11 トンネル：内壁・天井・明かり、上に山。入口・出口は坑門
      const nb = (k) => { const q = landRowAt(R, sOf(cx + k * RIDE_CH)); return !!(q && q[7] === 1); };
      const zl = Math.min(...tz) - 2.4, zr = Math.max(...tz) + 2.4, zm2 = (zl + zr) / 2, w = zr - zl, ar = Math.max(w / 2, 2.9), ay = 3.2;
      const am = matCache.tunArch || (matCache.tunArch = new T.MeshLambertMaterial({ color: '#3a3835', side: T.DoubleSide }));
      const bandM = matCache.tunBand || (matCache.tunBand = new T.MeshBasicMaterial({ color: '#433d34' }));
      const TNK = TONNERU && KOMON && Q() && !LIGHT() ? KOMON.kindOf(landKeyAt(R, sOf(cx))) : null, dyE = [-1, 1].filter((k) => !nb(k)).map((k) => [k, k < 0 ? x0 : x0 + RIDE_CH]), dayK = 1 - 0.97 * skyFor(R.lastClock != null ? R.lastClock : 720).night, dayF = (x) => { let v = 0; for (const [, e] of dyE) v += 0.2 * Math.exp(-Math.abs(x - e) / 6); return v * dayK; }; // v15.78f273 壁の中身は ride_tonneru.js
      for (let q = 0; q < 5; q++) { // v15.78f93 カーブのトンネルで50m壁の継ぎ目に縦のすき間が空いて外の空が見えていたのを10m分割＋重ねでふさぐ
        const qa = x0 + q * 10, qb = qa + 10, qc = qa + 5;
        const xA = q === 0 && !nb(-1) ? qa : qa - 0.75, xB = q === 4 && !nb(1) ? qb : qb + 0.75, segL = xB - xA, segC = (xA + xB) * 0.5;
        piece(qc, () => {
          vb(segL, 6.4, 0.7, segC, -1.1, zl - 0.35, '#3b3936'); vb(segL, 6.4, 0.7, segC, -1.1, zr + 0.35, '#3b3936');
          const gKey = 'ta' + ar.toFixed(2) + '|' + segL.toFixed(2);
          const ac = new T.Mesh((geoCache[gKey] || ((geoCache[gKey] = new T.CylinderGeometry(ar, ar, segL, 14, 1, true, 0, Math.PI)).userData.cached = true, geoCache[gKey])), am);
          ac.rotation.z = Math.PI / 2; ac.position.set(segC, ay, zm2); g.add(ac);
          vb(segL, 0.8, w + 1.4, segC, ay + ar + 0.1, zm2, '#2f2d2b');
          vb(segL, 0.14, w + 1.4, segC, -1.2, zm2, '#3a3733');
          if (TNK) { TONNERU.lining(g, TNK, { x0: xA, x1: xB, zl, zr, ar, ay, day: dayF }); return; }
          for (const zw of [zl + 0.03, zr - 0.03]) box(g, segL, 0.75, 0.02, segC, 0.75, zw, bandM); // 窓からもれる車内の明かりが壁に当たる帯
          for (const zw of [zl + 0.035, zr - 0.035]) for (let x = qa + 3; x < qb; x += 7 + (Math.floor(x) % 3)) vb(0.12, 0.75, 0.02, x, 0.75, zw, '#3a3834'); // 壁のすす・継ぎ目
        });
      }
      for (const [zw, off] of [[zl + 0.04, 6], [zr - 0.04, 16]]) for (let x = x0 + (TNK && TONNERU.LAMP[TNK] === 50 && off > 6 ? 31 : off); x < x0 + RIDE_CH; x += TNK ? TONNERU.LAMP[TNK] : 25) piece(x, () => { box(g, 0.32, 0.12, 0.08, x, 2.3, zw, M.lit); vb(0.42, 0.05, 0.14, x, 2.25, zw, '#3a3834'); }); // v15.78f112 明かりは小さく高く（窓の上に明るい板が浮いて見えた） v15.78f1 両側の壁に明かり（流れていく）
      for (const [k, xe] of [[-1, x0], [1, x0 + RIDE_CH]]) if (!nb(k)) piece(xe, () => { // 坑門（コンクリートの面）
        const top = 3.2 + ar + 2.2; const kD = KOMON && Q() ? 0.84 : 1.2, kmK = KOMON && Q() ? KOMON.kindOf(landKeyAt(R, sOf(xe - k * 5))) : null, kc = kmK ? KOMON.BASE[kmK] : ['#9c978b', '#8a857a']; const pb = nbF(k, 2) || !landRowAt(R, sOf(xe + k * 25)) ? 20 : 5 /* v15.78f217 横の地面が低い所で、坑門の下に空が見えた：大歩危 */; vb(kD, top + 1.2 + pb, 7, xe, -1.2 - pb, zl - 3.5, kc[0], true); vb(kD, top + 1.2 + pb, 7, xe, -1.2 - pb, zr + 3.5, kc[0], true); if (pb) vb(kD, pb, w + 0.2, xe, -1.2 - pb, zm2, kc[0]); // 鉄橋の先は坑門の足を谷まで // v15.78f5 坑門はアーチの口
        const NS = 24; for (let i = 0; i < NS; i++) { const z1 = zl + w * i / NS, z2 = zl + w * (i + 1) / NS, zc2 = (z1 + z2) / 2, dz = Math.min(ar, (kmK ? Math.min : Math.max)(Math.abs(z1 - zm2), Math.abs(z2 - zm2))), yb = 3.2 + Math.sqrt(Math.max(0, ar * ar - dz * dz)) + (kmK ? 0.03 : 0); vb(kD, top - yb, z2 - z1 + 0.02, xe, yb, zc2, kmK === 'con' ? '#8b8576' : kmK ? '#3a362f' : kc[0], true); }
        { const nC = kmK ? Math.round((w + 9.4) / 1.1) : 1, L1 = (w + 8.6) / nC, L2 = (w + 9.4) / nC, sd9 = Math.round(Math.abs(xe)) % 89; for (let q = 0; q < nC; q++) { const v = Math.abs(Math.sin((q + sd9) * 12.9898) * 43758.5453) % 1, c1 = kmK ? '#' + new T.Color(kc[1]).multiplyScalar(0.62 + 0.26 * v).lerp(new T.Color('#4a4a30'), 0.3 + 0.35 * ((v * 7.3) % 1)).getHexString() : kc[1]; vb(1.3, 0.35, L1 + (nC > 1 ? 0 : 0), xe, top, zm2 - (w + 8.6) / 2 + L1 * (q + 0.5), c1, true); vb(1.0, 0.5, L2, xe, top + 0.35, zm2 - (w + 9.4) / 2 + L2 * (q + 0.5), c1, true); } } // v15.78f346 笠石は1つずつ、しみとこけの色に
        if (kmK) KOMON.face(g, kmK, { xe, k, zl, zr, ar, ay, top, y0: -1.2 - pb, side: 7, seed: Math.round(Math.abs(xe)) % 97 });
        // v15.78f346 坑門の上のふち：山からかぶさる草とやぶ、壁へたれるつた。雪国の冬は雪をのせる（定規で引いた線で、山といきなり切りかわった）
        if (!R.show) { const sv = srnd, hv = (n) => { const v = Math.sin(Math.round(xe) * 0.713 + k * 3.1 + n * 47.137) * 43758.5453; return v - Math.floor(v); }, sn = snowAmt(R, 0) > 0.45, W2 = w / 2 + 6.6, nV = LIGHT() ? 8 : 44, put = (n0, y, x, sx, sy, sz) => { for (const o of g.children.slice(n0)) { o.position.set(x, y, o.position.z); o.scale.x *= sx; o.scale.y *= sy; o.scale.z *= sz; o.userData.noLift = true; o.userData.keepY = true; delete o.userData.shr; delete o.userData.lx; delete o.userData.lz; } };
          if (sn) { const nS = 40, V = [], CL = [], IX = [], sq = (n) => 0.5 + 0.5 * Math.sin(n * 0.42 + hv(300) * 6) * Math.cos(n * 0.17 + hv(301) * 6), col = new T.Color('#eef3f7'); // 雪の丸いふち
            for (let q = 0; q <= nS; q++) { const z = zm2 - W2 + 2 * W2 * q / nS, u = sq(q), h = 0.3 + 0.3 * u + 0.05 * hv(q + 300), lo = 0.04 + 0.34 * u * u; for (const [dx, dy] of [[-0.75, 0], [-0.62, h * 0.7], [-0.2, h], [0.3, h * 0.97], [0.66, h * 0.76], [0.86, h * 0.36], [0.88, 0], [0.8, -lo], [0.62, -lo]]) { V.push(xe + k * dx, top + 0.84 + dy, z); CL.push(col.r, col.g, col.b); } }
            for (let q = 0; q < nS; q++) for (let p = 0; p < 8; p++) { const a = q * 9 + p, b = a + 9; IX.push(...(k > 0 ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1])); }
            const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); sg.setAttribute('color', new T.BufferAttribute(new Float32Array(CL), 3)); sg.setAttribute('uv', new T.BufferAttribute(new Float32Array(V.length / 3 * 2), 2)); sg.setIndex(IX); sg.computeVertexNormals(); const sm9 = new T.Mesh(sg, M.vc); sm9.receiveShadow = true; sm9.userData.noLift = true; g.add(sm9); }
          for (let q = 0; q < (sn ? 0 : nV); q++) { const z = zm2 + (-1 + 2 * (q + hv(q)) / nV) * W2, cl = 0.5 + 0.5 * Math.sin(z * 0.62 + hv(900) * 6) + 0.3 * Math.sin(z * 1.7 + hv(901) * 6); if (cl < 0.12) continue; srnd = Math.floor(hv(q + 100) * 2e9) + 1; const n0 = g.children.length;
            if (hv(q + 200) < 0.52 && !sn) { weed(g, xe, z, R, hv(q + 400), hv(q + 210) < 0.5, false, 0.42 + 0.4 * Math.min(1, cl)); put(n0, top + 0.55, xe + k * (0.4 - hv(q + 500) * 0.9), 0.6, 1, 0.7); }
            else { tree(g, vb, xe, z, R, pick, 'bush'); const f = 0.36 + 0.36 * Math.min(1, cl) * hv(q + 600); put(n0, top + (sn ? 0.8 : 0.3), xe - k * (0.1 + hv(q + 500) * 0.9), f, f, f * 1.3); } }
          if (!sn && !LIGHT()) for (let q = 0; q < 16; q++) { const z = zm2 + (-1 + 2 * (q + hv(q + 700)) / 16) * W2, mid = Math.abs(z - zm2) < w / 2 + 0.6; if (hv(q + 710) < 0.42) continue; srnd = Math.floor(hv(q + 720) * 2e9) + 1; const n0 = g.children.length; tree(g, vb, xe, z, R, pick, 'bush'); const h = mid ? 0.24 : 0.3 + hv(q + 730) * 0.45; for (const o of g.children.slice(n0)) o.rotation.y = 0; put(n0, 0, xe + k * 0.74, 0.16, h, 0.2 + hv(q + 740) * 0.24); /* 上のはしを笠石の上にそろえる（下げすぎると、壁のまん中に株が浮いた） */ for (const o of g.children.slice(n0)) { if (!o.geometry) continue; o.geometry.computeBoundingBox(); o.position.y = top + 0.95 - o.geometry.boundingBox.max.y * o.scale.y; } }
          srnd = sv; }
        { const X = xe - k * 0.9, pw2 = w / 2 + 6, brgN = nbF(k, 2) || !landRowAt(R, sOf(xe + k * 25)); for (const sd of [-1, 1]) { const rM = doRd(X, sd); if (rM || tunW(sideH(X, sd))) { for (let q = 0; q < 12; q++) { const v = pw2 - 4.2 + q * 2.6 /* v15.78f346 口の中へはみ出さない（口の右はしに、緑や白の縦の帯が見えた） */, zq = zm2 + sd * v, tp = Math.min(5.5 - 0.34 * (v - pw2 - 10), GH(X, zq + sd * 1.3) - 1.6); if (tp > -30 && !(rM && Math.abs(Math.abs(zq - zc) - rM.d) < rM.w / 2 + 1.8) /* v15.78f438 道の口の中をふさがない */) vbG(1.0, tp + 40, 2.65, X, -40, zq, grassHex(R, '#5d7a4c')); } continue; } /* v15.78f239 川へ落ちる山の形に合わせる（板が宙に出ていた：那良口） */ const m = vbG(1.0, 40, 30, X, -20, 0, grassHex(R, '#5d7a4c')); m.position.set(X, -13, zm2 + sd * (pw2 + 10)); m.rotation.x = sd * 0.35; } if (brgN) vb(1.0, 38.6, 2 * pw2 + 1, X, -40, zm2, '#4f5a42');
          const bm = vbG(8, 0.6, w + 12, 0, 0, 0, grassHex(R, '#5d7a4c')); bm.position.set(xe - k * 3.6, top + 2.4, zm2); bm.rotation.z = -k * 0.45; } // v15.78f5/f96 鉄橋のすぐ先の坑口：山の端を岩の面で下までつなぐ（下が抜けて見えていた）
      });
      // v15.78f341 トンネルの上の山に木を植える（田畑の中の低い山は、定規で引いたような線の、はげた山に見えた）
      if (!R.show) for (const sd of [-1, 1]) for (let k = 0, N = LIGHT() ? 12 : 36; k < N; k++) { const hr = (n) => { const v = Math.sin(x0 * 0.371 + sd * 13.7 + k * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); }, eg = [!nb(-1), !nb(1)], ek = k % 2 && (eg[0] || eg[1]) ? eg[0] && (!eg[1] || k % 4 === 1) ? x0 + 7 + hr(1) * 9 : x0 + RIDE_CH - 7 - hr(1) * 9 /* 坑口の上のへりに多めに */ : null, x = ek != null ? ek : x0 + 1 + (k + hr(1)) / N * (RIDE_CH - 2), d = 10 + (ek != null ? (k + hr(2)) / N : Math.pow(hr(2), 1.5)) * 115, z = zc + sd * d, sh = sideH(x, sd), c = clsAt(sh, d); if (c === 7 || c === 11 || c === 12 || c === 14 || c === 15 || c > 15 || (sh && sh.road && Math.abs(d - sh.road.d) < sh.road.w / 2 + 3) || fbm(x / 26 + 5, sd * d / 26 + 3) < (ek != null ? 0.3 : 0.36)) continue;
        const y = GH(x, z) - 1.05; if (y < (d < 15 ? 9 : 5) || Math.abs(GH(x, z + 2) - GH(x, z - 2)) > 4) continue; srnd = Math.floor(hr(3) * 2e9) + 1; const n0 = g.children.length, Fx = R.F(x), kd = hr(4) < 0.22 ? 'bush' : R.region !== 'hokkaido' && hr(4) < 0.45 ? 'cedar' : undefined; tree(g, vb, x, z, R, pick, kd); for (const o of g.children.slice(n0)) { const f = kd === 'bush' ? 0.8 + hr(5) * 0.5 : 0.62 + hr(5) * 0.45; o.scale.multiplyScalar(f); o.position.set(Fx.x + sd * d * Math.sin(Fx.phi) + (o.position.x - x) * f, o.position.y * f + y + 0.1, Fx.z + sd * d * Math.cos(Fx.phi) + (o.position.z - z) * f); o.userData.noLift = true; G.add(o); } }
      for (const e of snT) { const sh = sideH(e.u, e.s), W = sh && sh.wt; if (W && e.d > W.d - 3 && e.d < W.d + W.w + 3) continue; snCard(e, snB[e.kd === 'kaju' ? 'kaju' : e.ced ? 'cedarS' : e.d > 60 ? 'bareF' : 'bare']); } snMesh(); // v15.78f348
      return finish();
    }
    piece(cx, () => {
    if (EL > 0) { const lg = new T.Group(); lg.position.y = -EL; g.add(lg); g = lg; } // 高架の下の町は下げて置く
    if (isRiver) { // 川と鉄橋
      vb(24, 0.05, 340, rx, -2.6, zc, '#3c4a4c'); const w = box(g, 24, 0.04, 340, rx, -2.3, zc, M.water); w.receiveShadow = true;
      for (const sd of [-1, 1]) { vb(0.5, 1.7, 340, rx + sd * 12.2, -2.6, zc, '#8a8478'); }
      for (const z of tz) { for (const sd of [-1, 1]) vb(24.4, 1.0, 0.28, rx, -1.95, z + sd * 0.75, '#6a2e24', true); vb(1.2, 2.2, 3.2, rx, -2.6, z, '#9a958a'); for (const sd of [-1, 1]) { const r = box(g, 24.4, 0.13, 0.07, rx, -0.92, z + sd * 0.53, M.rail); void r; } }
      for (const z of tz) for (const sd of [-1, 1]) vb(24.4, 0.06, 0.06, rx, -0.1, z + sd * 1.9, '#6a2e24'); // 手すり
    }
    if (isRiver) { for (let k = 0; k < 6; k++) { const tx = pick([rx - 14 - rnd() * 6, rx + 14 + rnd() * 6]), tz2 = zc + (rnd() < 0.5 ? -1 : 1) * (12 + rnd() * 60), n0 = g.children.length; tree(g, vb, tx, tz2, R, pick); const hh2 = GH(tx, tz2); for (let k2 = n0; k2 < g.children.length; k2++) g.children[k2].position.y += hh2; } return; }
    // 道と踏切
    // v15.78f425 400mごとに、砂利道になる割合。町の中（200mごとに見て、まわりの土地の3分の1以上が町）は、ほとんど舗装に（甲府・宇都宮の町の中の道まで砂利だった）
    const gravP = () => { const b = Math.floor(sOf(cx) / 200) * 200; let n = 0, t = 0; for (let k = 0; k < 2; k++) { const q = landRowAt(R, b + 50 + k * 100); if (q) for (const c of [1, 2, 4, 5]) { n++; if (q[c] === 7) t++; } } return n && t / n >= 0.37 ? 0.08 : R.region === 'hokkaido' || R.region === 'snow' ? 0.7 : 0.55; };
    let crR0 = null; const crLen = {}, bankCol = (u, s, d) => { if (snowAmt(R, 0) > 0.5) return grassHex(R, '#6f7a45'); const c0 = TCOL[((c) => (c === 5 || c > 10 ? 0 : c))(clsAt(sideH(u, s), d))] || TCOL[0]; return SEASON === 'winter' ? '#' + new T.Color(c0).lerp(new T.Color('#9a8b68'), 0.76).getHexString() : c0; }; /* v15.78f149 冬は枯れ色（道ばたに緑の帯が残った） */ const footC = (u, s, d) => { const b = bankCol(u, s, d); return snowAmt(R, 0) > 0.5 || clsAt(sideH(u, s), d) !== 5 ? '#' + new T.Color(b).multiplyScalar(0.9).getHexString() : '#' + new T.Color(b).lerp(new T.Color(SEASON === 'winter' ? '#6f6248' : SEASON === 'autumn' ? '#6d5f3a' : '#4d5230'), 0.75).getHexString(); }; // 道の土手は、まわりの地面と同じ色
    // v15.78f292 踏切の道が出る先の、並ぶ道までの坂（1mあたり何m下がるか）。道がずっと低くて坂ではつなげない所は、踏切を作らない（低い道の上に、草の盛り土が乗り上げて道が消えていた：瀬戸石）
    const xDrop = (q) => { const rd = (sideH(crx, q) || {}).road; return !rd || rd.d > 45 || rd.d <= 4.6 ? 0 : Math.max(0, -GH(crx, zc + q * rd.d) / Math.max(1.5, rd.d - 5)); };
    if (isCross && !R.show && [-1, 1].some((q) => { const rd = (sideH(crx, q) || {}).road; return rd && xDrop(q) > 0.3 + 0.6 / Math.max(1.5, rd.d - 5); })) crLen[-1] = crLen[1] = 0; else if (isCross) {
      const F0c = R.F(cx), F1c = R.F(crx), cs0 = Math.cos(F0c.phi), sn0 = Math.sin(F0c.phi), cvC = (u, z) => { const b = z - zc, e = u - crx, dx = F1c.x + e * Math.cos(F1c.phi) + b * Math.sin(F1c.phi) - F0c.x, dz = F1c.z - e * Math.sin(F1c.phi) + b * Math.cos(F1c.phi) - F0c.z; return [dx * cs0 - dz * sn0 + cx, dx * sn0 + dz * cs0 + zc]; };
      const snDc = !!YUKINO && Q() && !LIGHT() && !R.show && snowAmt(R, 0) > 0.72; /* v15.78f278 雪国の踏切の道も、ふみかためた雪とわだちに（雪の中で道だけ乾いた灰色だった） */ const crL = [-1, 1].map((s2) => { const sh2 = sideH(crx, s2); return sh2 && sh2.shore != null ? Math.max(0, Math.min(45, sh2.shore - 4)) : 45; }).map((L, i) => { const s2 = i ? 1 : -1, sh2 = sideH(crx, s2); if (sh2 && [11, 12].includes(clsAt(sh2, 13)) && !(sh2.wt && sh2.wt.d > 20)) return 0; const wL = sh2 && sh2.wt ? sh2.wt.d - 4 : 1e9; if (wL <= 45 || (sh2 && sh2.wt && !(sh2.road && sh2.road.d < wL - 3))) return Math.max(0, Math.min(L, wL)); /* 川の側へは道を出さない（水の上に車と電柱が立っていた：速星） */ if (L < 45 || !sh2 || !row) return L; if (sh2.road && sh2.road.d > 8 && sh2.road.d <= 110) L = Math.min(L, sh2.road.d); else for (; L < 110; L += 5) if (![1, 2, 4].includes(clsAt(sh2, L + 5))) break; if (sh2.road && sh2.road.d > 45 && sh2.road.d <= 140) { let z = 45; while (z < sh2.road.d && [1, 2, 3, 4, 6, 7, 8, 9, 10].includes(clsAt(sh2, z))) z += 5; if (z >= sh2.road.d && !(R.blds || []).some((q) => q.look * (R.dir || 1) === s2 && Math.abs(R.uDep + q.s * (R.dir || 1) - crx) < Math.min(q.len, 120) / 2 + 8 && Math.max(22, q.d) < sh2.road.d)) L = sh2.road.d; else if (sh2.road.d <= 110) L = 45; } /* v15.78f334 家なみや空き地の中でも、並ぶ道まで道をのばす（45mで、ぷつりと終わっていた） */ return L; }).map((L, i) => { const s2 = i ? 1 : -1, rd = (sideH(crx, s2) || {}).road; if (rd && rd.d > 4.6 && rd.d < L) return rd.d; /* v15.78f292 線路のすぐわき（8m以内）の道でも、そこで終わる（低い道の上に、踏切の道の盛り土がかぶさって道が消えていた：瀬戸石） */ for (let q = 9; q < L; q += 2) if (-0.13 * (q - 4) - GH(crx, zc + s2 * q, 1) > 2.4) return Math.max(8, q - 2); return L; }) /* v15.78f231 並ぶ道に出たらそこまで。土手が急に下がる所では、その手前まで（川へ下がる斜面の上に、草の高い板が横に立っていた：那良口） */, snCr = snowAmt(R, 0) > 0.55; /* v15.78f23 踏切の道と電柱は海の手前まで（浜や海の上に道が出ていた） */
      const zMinT = Math.min(...tz) - zc - 2.0, zMaxT = Math.max(...tz) - zc + 2.0;
      const crR = crR0 = {}, midPts = snCr && snowAmt(R, 0) > 0.5 && Q() ? Array.from({ length: 17 }, (_, i) => [crx, zc + zMinT - 2.1 + (zMaxT - zMinT + 4.2) * i / 16]) : [[crx, zc + zMinT - 1.5], [crx, zc + zMaxT + 1.5]], midH = midPts.length > 2 ? (x, z) => { const d = Math.max(0, Math.min(...tz) - 1.7 - z, z - Math.max(...tz) - 1.7), t = Math.max(0, 1 - d / 2); return 0.195 * t * t * (3 - 2 * t); } : () => 0; // v15.78f375 雪の日は、踏切の道を線路の雪の上に出す（道が線路の雪にうまって、両がわで切れていた）
      roadRibbon({ g, M, pts: midPts, w: 5.0, col: snCr ? '#91979e' : RIDE_COL.road, uvW: snDc ? 1 : 0, matR: snDc ? YUKINO.roadM(true) : M.asph || M.vc, shCol: snDc && M.snow ? '#eef1f5' : grassHex(R, '#6f7a45'), matS: snDc && M.snow ? M.snow : null, sw: 0.9, GH: midH, gy: 0, maxLat: 1, maxLon: 1, yOff: 0.04 });
      crLen[-1] = crL[0]; crLen[1] = crL[1];
      const crGv = (s2) => { if (!M.lane || R.show || snowAmt(R, 0) > 0.12 || (R.urban || 0) >= 0.35) return false; const rd = (sideH(cx, s2) || {}).road; if (rd && rd.c !== 1) return false; return (Math.abs(Math.sin(Math.floor(sOf(cx) / 400) * 91.7 + s2 * 3.1) * 4375.85) % 1) < gravP(); }; /* v15.78f367 出会う村の道が砂利道なら、踏切を出た先の道も砂利道に（舗装が砂利道の手前で丸く切れ、板のようだった：時又） */
      for (const [s2, L2] of [[-1, crL[0]], [1, crL[1]]]) if (L2 > 3) {
        const d0 = (s2 < 0 ? -zMinT : zMaxT) + 1.2, pts = [], gvS = crGv(s2); if (gvS) M.lane.userData.gc.value.set(grassHex(R, '#6f7a45'));
        const shK = 4.2 + (dbl && Math.sign(R.dz2) === s2 ? 4 : 0); for (const q0 of [d0, shK, 6, 10, 14, 19, 25, 32, 40, 50, 62, 76, 92, 110, 130].filter((q) => q >= d0 && q < L2 - 1).sort((a, b) => a - b).filter((q, i, A) => !i || q - A[i - 1] > 0.5)) pts.push([crx, zc + s2 * q0]); pts.push([crx, zc + s2 * L2]); // 地面の網の目と同じ刻みで（あいだで地面が路面の上に出ないように）
        if (pts.length >= 2) crR[s2] = [d0, roadRibbon({ g, M, pts, w: gvS ? 4.4 : 5.0, col: snCr ? '#91979e' : gvS ? '#8a8274' : RIDE_COL.road, uvW: snDc ? 1 : gvS ? 3.6 : 0, matR: snDc ? YUKINO.roadM(true) : gvS ? M.lane : M.asph || M.vc, shCol: snDc && M.snow ? '#eef1f5' : bankCol(crx, s2, 12), footCol: snDc && M.snow ? null : footC(crx, s2, 12), sw: 1.2, GH, gy: g.position.y, maxLat: 0.22, maxLon: 0.5, yOff: snDc ? 0.11 : 0.032, level: 0.45, join: Math.abs(((sideH(crx, s2) || {}).road || { d: -9 }).d - L2) < 0.5, whole: true, raise: (x, z) => { const d = Math.abs(z - zc); return d > 42 && d < L2 - 2 ? Math.max(GH(x - 2.5, z), GH(x + 2.5, z)) - GH(x, z) + Math.min(0.22, 0.05 + (d - 42) * 0.006) : 0; }, /* 遠くは地面の網の目があらく、草が道の上に出ていた */ end: [false, L2 > 14 && Math.abs(((sideH(crx, s2) || {}).road || { d: -9 }).d - L2) >= 0.5], /* v15.78f334 つながる道のない先は、細くして草や雪になじませる */ fall: xDrop(s2) ? Math.max(0.13, Math.min(0.3, xDrop(s2) + 0.02)) : 0.13, cv: cvC, matS: snDc && M.snow ? M.snow : snCr ? null : M.terr }), pts]; if (crR[s2]) crR[s2].gv = gvS; { const o1 = crR[s2] ? crR[s2][1].ok : [], kE = o1.indexOf(false); if (kE >= 0) crLen[s2] = kE ? Math.abs(pts[kE][1] - zc) : 0; } if (snDc && M.snow && crR[s2] && crR[s2][1].drawn) { const rr = crR[s2][1], at = (z) => { const q = Math.abs(z - zc); let k = 0; while (k < pts.length - 2 && Math.abs(pts[k + 1][1] - zc) < q) k++; const a = Math.abs(pts[k][1] - zc), b = Math.abs(pts[k + 1][1] - zc); return [k, Math.max(0, Math.min(1, (q - a) / (b - a || 1)))]; }, bk = YUKINO.bank({ pts: (() => { const A = []; for (let q = 8.5; q < L2 - 3; q += 3) A.push([zc + s2 * q, crx]); return A; })(), w: 5.6, y: (z, u) => { const [k, f] = at(z); return -1.07 + ((rr.up[k] || 0) * (1 - f) + (rr.up[k + 1] || 0) * f) * 0.6 + GH(u, z) - g.position.y; }, cv: (z, u) => cvC(u, z), sOf: (z) => z + 400, mat: M.snow, k0: 150 + s2, hg: 0.85 * Math.min(1, 0.6 + (snowAmt(R, 0) - 0.72) * 1.5), flip: s2 > 0, taper: 5, skip: (z) => !rr.ok[at(z)[0]] }); if (bk) g.add(bk); } /* v15.78f333 踏切の道にも除雪の壁 */ // v15.78f92 踏切の道も地形に沿うリボンに（10mの厚い板が田畑の上に浮いて見えた）
      }
      for (const z of tz) vb(5, 0.08, 2.6, crx, -0.95, z, '#6a6a66');
      const crS = [-1, 1].filter((q) => crR[q] && crR[q][1].ok.slice(0, 4).every((o) => o)); // 道が斜面で描けない側には、警報機も置かない（土手に向かって遮断棒だけがおりていた：長篠城）
      for (const s of crS) { const zz = zc + s * (dbl ? 6.5 : 3.6);
        const px = crx - s * 3.0, vS = M.crossV || (M.crossV = stripeM(false)), hS = M.crossH || (M.crossH = stripeM(true)); // v15.78f129 道の左がわに、しまの柱・道を向いた警報灯・道をふさぐ遮断棒（灯が赤い玉だけで宙に浮き、棒が道と平行だった）
        const post = vb(0.13, 3.7, 0.13, px, -1.0, zz, '#ffffff'); post.material = vS; const sg = sign(g, M.crossTex || (M.crossTex = M.crossM.map), 1.05, 1.05, px, 2.35, zz + s * 0.09, 0, false); sg.material = M.crossM;
        vb(0.66, 0.07, 0.07, px, 1.27, zz, '#26262a'); vb(0.34, 0.95, 0.3, px - s * 0.34, -1.0, zz, '#c9c6bb'); vb(0.4, 0.06, 0.36, px - s * 0.34, -0.05, zz, '#8f8d85');
        for (const dx of [-0.27, 0.27]) { const l = new T.Mesh(xDiscGeo(), M.vc); l.userData.col = '#1b1b1d'; l.position.set(px + dx, 1.3, zz); g.add(l); const r = new T.Mesh(sph(0.11, 10, 8), M.vc); r.userData.col = '#5a1512'; r.position.set(px + dx, 1.3, zz); g.add(r); vb(0.24, 0.03, 0.42, px + dx, 1.49, zz, '#1b1b1d'); }
        const arm = vb(4.9, 0.07, 0.05, crx - s * 0.45, -0.12, zz, '#ffffff'); arm.material = hS; }
      for (const s of [-1, 1]) { const sh2 = sideH(crx + 3.6, s), pls = [], lim = crLen[s] < 12 ? 0 : sh2 && sh2.shore != null ? sh2.shore - 4 : sh2 && sh2.wt ? sh2.wt.d - 4 : 45;
        const lC = crLen[s], nC = Math.max(2, Math.round((lC - 14) / 28) + 1); /* v15.78f367 電柱は、踏切の道のあるところまで（道が終わった先の田の水の中に立っていた：時又） */ if (lC >= 24) for (let k = 0; k < nC; k++) { const z = 10 + (lC - 14.5) * k / (nC - 1); if (lim < 45 && z > lim) break; const cZ = sh2 ? clsAt(sh2, z) : 0; if (cZ === 11 || cZ === 12 || cZ === 14 || cZ === 15) break; const pz2 = zc + s * z; if (inSch(crx + 3.6, s, z)) break; /* v15.78f325 校庭の中へは電柱をならべない */ if (Math.abs(GH(crx + 3.6, pz2 + 3) - GH(crx + 3.6, pz2 - 3)) > 2.2) break; pls.push([crx + 3.6, pz2]); }
        if (pls.length >= 2) poleWires({ g, vb, poles: pls.map(([x, z]) => cvC(x, z)), GH: (x, z) => { let b = pls[0], bd = 1e9; for (const q of pls) { const c = cvC(q[0], q[1]), d = Math.hypot(c[0] - x, c[1] - z); if (d < bd) { bd = d; b = q; } } return GH(b[0], b[1]); }, gy: g.position.y, poleCol: RIDE_COL.pole, armCol: RIDE_COL.pole, alongZ: true }); } // v15.78f92 踏切道の電柱も地面の高さに合わせ、柱から柱へ電線を張る（電線のない裸のT字柱が並んでいた）
      if (rnd() < 0.55) { const s2 = rnd() < 0.5 ? -1 : 1, dC = 9 + rnd() * 4, cC = pick(['#e8e4da', '#b91c1c', '#1e3a8a', '#d6d3c8', '#3f6212']), kC = rnd() < 0.2 ? 'taxi' : 'car', rC = crR[s2], k0 = rC ? rC[2].findIndex((q, i) => i < rC[2].length - 1 && Math.abs(q[1] - zc) <= dC && Math.abs(rC[2][i + 1][1] - zc) > dC) : -1;
        const hC = (i) => GH(rC[2][i][0], rC[2][i][1]) + rC[1].up[i], pC = k0 >= 0 ? (dC - Math.abs(rC[2][k0][1] - zc)) / Math.abs(rC[2][k0 + 1][1] - rC[2][k0][1]) : 0, yC = k0 >= 0 ? hC(k0) + (hC(k0 + 1) - hC(k0)) * pC : 0;
        if (k0 >= 0 && crS.includes(s2) && rC[1].ok[k0] && rC[1].ok[k0 + 1] !== false) { const n0 = g.children.length, cxC = crx - s2 * 1.2, zC = zc + s2 * dC; carQ(g, cxC, zC, -s2 * Math.PI / 2, cC, kC, 1); for (let k = n0; k < g.children.length; k++) { const o = g.children[k]; o.position.y += -1.03 + yC - g.position.y; const cq = cvC(cxC, zC), dT = F1c.phi - F0c.phi, ax = o.position.x - cxC, az = o.position.z - zC, c = Math.cos(dT), n = Math.sin(dT); o.position.x = cq[0] + ax * c + az * n; o.position.z = cq[1] - ax * n + az * c; o.rotation.y += dT; } } } // v15.78f129 踏切を待つ車は、道の左がわで線路を向き、道の上に（田の上に浮いていた）
      if (crS.length) R.cross.push({ x: crx, cx, zo: dbl ? 6.5 : 3.6, sd: crS }); // v15.78f1 灯を点滅させる位置
    }
    if (realO && !tun && !EL && !inStation) { const ox = Math.max(x0 + 5, Math.min(x0 + RIDE_CH - 5, R.uDep + realO.s * (R.dir || 1))), W = realO.cls >= 3 ? 9.5 : realO.cls === 2 ? 7.5 : 5.5, Hd = 6.4, CG = '#aaa69c'; // 跨線橋（道が線路をまたぐ）
      const zs = tz.map((z) => z - zc), zlo = Math.min(...zs) - 5.5, zhi = Math.max(...zs) + 5.5;
      if (Q() && !R.show) YARD.over({ grass: grassHex(R, '#6f7a45'), g, ox, zc, W, Hd, GH, zlo, zhi, snowy: snowAmt(R, 0) > 0.4, seed: Math.round(realO.s), road: (sd) => { const q = (sideH(ox, sd) || {}).road; return q ? [q.d, q.w] : null; } }); else {
      vb(W, 1.1, 66, ox, Hd, zc, CG); vb(W - 0.7, 0.08, 66, ox, Hd + 1.1, zc, '#55534f').material = M.asph || M.vc;
      for (const sd of [-1, 1]) { vb(0.22, 1.1, 66, ox + sd * (W / 2 - 0.11), Hd + 1.1, zc, '#cfcbc1'); for (const zz of [zc + zlo, zc + zhi]) vb(1.0, Hd + 1, 1.0, ox + sd * (W / 2 - 1.2), -1.0, zz, CG, true); }
      for (const sd of [-1, 1]) { const L2 = 46, r = box(g, W, 1.0, L2, ox, Hd * 0.5 - 0.5, zc + sd * (33 + L2 / 2 - 1), M.vc); r.userData.col = CG; r.rotation.x = sd * Math.atan2(Hd + 0.4, L2); r.castShadow = true;
        const ra = box(g, W - 0.7, 0.08, L2, ox, Hd * 0.5 + 0.55, zc + sd * (33 + L2 / 2 - 1), M.asph || M.vc); ra.userData.col = '#55534f'; ra.rotation.x = r.rotation.x; for (let k = 0; k < 6; k++) { const hk = (Hd + 0.4) * (1 - (k + 0.5) / 6) - 0.9; if (hk > 0.2) vb(W - 0.3, hk + 0.4, L2 / 6 + 0.05, ox, -1.0, zc + sd * (33 + (k + 0.5) * L2 / 6 - 1), '#a39f94'); } } /* v15.78f79 坂の下を擁壁で埋める（坂の板だけが宙に浮いた茶色い逆三角形に見えた） */
      }
      if (rnd() < 0.6) { const n0 = g.children.length; carQ(g, ox + (rnd() < 0.5 ? -1 : 1) * W * 0.22, zc + (rnd() - 0.5) * 30, Math.PI / 2, pick(['#e8e4da', '#b91c1c', '#1e3a8a', '#d6d3c8']), 'car', 1); for (let k = n0; k < g.children.length; k++) g.children[k].position.y += Hd + 1.18; } }
    const hxC = { R, x0, zc, sOf, G: (u, z) => GH(u, z), row: (u) => landRowAt(R, sOf(u)), elv: (u) => !!(R.via81 ? viaAt(R, sOf(u)) : R.elev), inSt: (u) => Math.abs(u - R.stX) < 260 || Math.min(R.arriveX != null ? Math.abs(u - R.arriveX) : 1e9, ...(R.platX || []).map((x) => Math.abs(u - x))) < 120, light: LIGHT(), cut: (u, s) => { const q = sideH(u, s) || {}, o = []; if (q.road) o.push([q.road.d, q.road.w / 2 * Math.max(1, q.road.m || 1)]); if (q.wt) o.push([q.wt.d + q.wt.w / 2, q.wt.w / 2]); return o; } }, hxP = R.hxings && !tun && !brg && !(EL > 0) && !inStation ? R.hxings.filter((q) => Math.abs(q.s - sOf(cx)) < 420).map((q) => MATAGI.plan(q, hxC)).filter((p) => p.ok) : [];
    { const rq = R.rxings && !tun && !inStation ? R.rxings.filter((q) => q.s >= sLo && q.s < sHi) : [];
      if (R.hxings && !tun && !inStation && !(EL > 0 || brg)) for (const q of R.hxings.filter((q) => q.s >= sLo && q.s < sHi).slice(0, 1)) { const p = MATAGI.plan(q, hxC); if (!p.ok) continue; const zs = tz.map((z) => z - zc); // v15.78f386 高速道路が線路をまたぐ（ride_matagi.js）
        const F0 = R.F(cx), c0 = Math.cos(F0.phi), n0 = Math.sin(F0.phi), cvU = (u, z) => { const F = R.F(u), b = z - zc, dx = F.x + b * Math.sin(F.phi) - F0.x, dz = F.z + b * Math.cos(F.phi) - F0.z; return [dx * c0 - dz * n0 + cx, dx * n0 + dz * c0 + zc]; };
        MATAGI.draw(p, Object.assign({ g, M, cvU, grass: grassHex(R, '#6f7f50'), med: grassHex(R, '#5d7046'), hedge: { spring: '#6f8f4a', summer: '#4f7038', autumn: '#5c6f3c', winter: '#5b6640' }[SEASON] || '#5c6f3c', sn: snowAmt(R, 0) > 0.5, tz: [Math.min(...zs), Math.max(...zs)] }, hxC)); } // v15.74k9 交わるほかの線路（O＝上を越える、L＝ほか。自分が鉄橋・高架なら下をくぐらせる）
      for (const q of rq.slice(0, 1)) { const ox = Math.max(x0 + 6, Math.min(x0 + RIDE_CH - 6, R.uDep + q.s * (R.dir || 1))), shin = q.cls === 4 || q.cls === 5, W = shin ? 11.6 : q.cls === 6 ? 3 : 5, under = EL > 0 || brg, over = !under && (q.kind === 'O' || shin), CG = shin ? '#b9b5aa' : '#a9a59a';
        const zs = tz.map((z) => z - zc), zlo = Math.min(...zs) - 6, zhi = Math.max(...zs) + 6;
        if (over) { const Hd = shin ? 9.5 : 7.2; vb(W, 1.2, 150, ox, Hd, zc, CG, true); for (const sd of [-1, 1]) vb(0.25, shin ? 2.1 : 1.1, 150, ox + sd * (W / 2 - 0.12), Hd + 1.2, zc, '#c9c6bd');
          for (const sd of [-1, 1]) for (const zz of [zc + zlo, zc + zhi, zc + zhi + 25, zc + zlo - 25, zc + zhi + 50, zc + zlo - 50]) { const p2 = vb(1.3, Hd + 1, 1.3, ox + sd * (W / 2 - 1.4), -1.0, zz, CG, true); p2.position.y += GH(ox, zz) * (Math.abs(zz - zc) > 12 ? 1 : 0); }
          for (const sd of [-1, 1]) { vb(W - 1.2, 0.12, 150, ox + 0, Hd + 1.25, zc, RIDE_COL.ballast); for (const r of [-0.53, 0.53]) box(g, 0.07, 0.13, 150, ox + sd * 2.1 + r, Hd + 1.4, zc, M.rail); } }
        else if (under) { for (const sd of [-1, 1]) { for (const r of [-0.53, 0.53]) box(g, 0.07, 0.13, 140, ox + sd * (W > 4 ? 2.1 : 0) + r, -1.0 - EL + 0.15, zc, M.rail); } vb(W, 0.4, 140, ox, -1.3 - EL, zc, RIDE_COL.ballast); }
        else { vb(W, 0.14, 120, ox, -1.08, zc, RIDE_COL.ballast); for (const sd of [-1, 1]) for (const r of [-0.53, 0.53]) box(g, 0.07, 0.13, 120, ox + sd * (W > 4 ? 2.1 : 0) + r, -0.86, zc, M.rail); } } }
    // 両側の土地：近い帯・中の帯・遠い帯
    const xr = (a, b) => [a, b].map((v) => Math.max(x0 + 0.3, Math.min(x0 + RIDE_CH - 0.3, v)));
    for (const s of [-1, 1]) {
      const near0 = zc + s * Math.max(arr && s !== V && !((R.urban || 0) > 0.35) ? 10.4 : 0 /* v15.78f279 駅の向かい側は、柵と草（ride_town3d.js、7.5m）の外から田畑を始める（刈り田の中に柵と草が立っていた：三次） */, dbl && Math.sign(R.dz2) === s ? 8.5 : 5.5);
      if (arr && s === V) continue; // 着く駅のホームの側はホームの絵にまかせる
      const rightS = s === (R.dir || 1), h1 = row ? (row[rightS ? 10 : 8] - 3) * 20 : 0, h2 = row ? (row[rightS ? 11 : 9] - 3) * 20 : 0, valley = h1 <= -30;
      const ydC = [x0, cx, x0 + RIDE_CH].some((u) => { const q = sideH(u, s); return q && q.yd; }), ydHit = (o, s) => { if (o.userData.ovr) return false; const ux = o.userData.lx != null ? o.userData.lx : o.position.x, uz = o.userData.lz != null ? o.userData.lz : o.position.z, d = (uz - zc) * s; if (d < 5.2 || d > 150) return false; const q = sideH(Math.max(x0, Math.min(x0 + RIDE_CH, ux)), s), y = q && q.yd; if (!y || !o.geometry) return false; const ge = o.geometry; if (!ge.boundingBox) ge.computeBoundingBox(); const b = ge.boundingBox, w = (b.max.x - b.min.x) * o.scale.x, e = (b.max.z - b.min.z) * o.scale.z; return d > y.a - 4.6 && d < y.b + Math.min(9, Math.max(w > 24 ? 0 : w, e) / 2); }; // v15.78f165 ヤードの中には、家・木・柵・田畑を残さない
      const nBefore = g.children.length, gSide = g, ovX = realO && !tun && !EL && !inStation ? Math.max(x0 + 5, Math.min(x0 + RIDE_CH - 5, R.uDep + realO.s * (R.dir || 1))) : null; // v15.78f156 跨線橋の坂と道の場所。家・木・空き地の物を置かない
      // v15.74k8 本物の並ぶ道（いちばん近い車道。5m単位の距離と種類）
      // v15.78f292 細い道の途中で、150m以下だけ広い国道になる所は、前後の細い道にそろえる（地図のますの読みとりの乱れ。舗装の太い道が急に現れて消えた：瀬戸石）
      const rdQ = (k) => { const w = landRowAt(R, sOf(cx + k * RIDE_CH)); return w && (w[7] === 1 || w[7] === 2) ? null : (sideH(cx + k * RIDE_CH, s) || {}).road; }, rdAt = (k) => { const m = rdQ(k); if (!m || R.show || m.c < 2) return m; let a = null, b = null, n = 1; for (let q = 1; q <= 3 && !a; q++) { const z = rdQ(k - q); if (!z) return m; if (z.c !== m.c) a = z; else n++; } for (let q = 1; q <= 3 && !b; q++) { const z = rdQ(k + q); if (!z) return m; if (z.c !== m.c) b = z; else n++; } return a && b && n <= 3 && a.c < m.c && a.c === b.c ? { ...m, c: a.c, w: a.w } : m; };
      const rdS = hasRd ? rdAt(0) || (sideH(cx, s) || {}).road : null, rCls = rdS ? rdS.c : 0, rW = rdS ? rdS.w : 4.2;
      const realRoad = !!rdS && !tun && !brg && !inRiverBrg && !(arr && s === V), zR = realRoad ? zc + s * rdS.d : 0, rdLo = realRoad ? Math.min(...[0, 0.25, 0.5, 0.75, 1].map((k) => { const q = (sideH(x0 + RIDE_CH * k, s) || {}).road; return q ? q.d : rdS.d; })) : 0, rdHi = realRoad ? Math.max(...[0, 0.25, 0.5, 0.75, 1].map((k) => { const q = (sideH(x0 + RIDE_CH * k, s) || {}).road; return q ? q.d : rdS.d; })) : 0; /* v15.78f92 鉄橋の区間では下の水面や堤防から道・電柱が突き出ないよう止める */ /* v15.78f59b 道が線路に重なって車が線路の上を走った→線路のわきまで離す */
      // v15.74k9 ほかの線路（1981年にあった新幹線・私鉄・路面電車・国鉄のほかの線、OSM＋N05）：距離 oD(5m)・種別 oKd・高架 oEl
      const oD = row && row.length > 31 && row[rightS ? 33 : 31] !== 255 ? row[rightS ? 33 : 31] : 0, oK = oD ? row[rightS ? 34 : 32] : 0, oKd = oK & 7, oEl = (oK >= 8 && !(oKd === 1 && !R.show && FRT.near(R, sOf(cx)))) /* v15.78f165 ヤードのある駅のまわりでは、並ぶ国鉄の線も地上に（奈良駅などの高架は後年のもの） */ || oKd === 4 || oKd === 5 || oKd === 6;
      const realRail = oD > 0 && oKd > 0 && oD < 40 && !tun && !inRiverBrg && !(aprP != null && Math.abs(aprP - cx) < 60) && !inStation && !(arr && s === V), oW = oKd === 4 || oKd === 5 ? 11.6 : oKd === 6 ? 3 : oKd === 3 || oKd === 2 || (oKd === 1 && R.urban > 0.4) ? 8 : 4.4;
      let zO = 0; if (realRail) { zO = zc + s * Math.max(oD * 5, Math.abs(near0 - zc) + oW / 2 + 2); if (realRoad && Math.abs(zO - zR) < (rW + oW) / 2 + 2) zO = zR + s * ((rW + oW) / 2 + 2.5); }
      // v15.74k9 1981年にあった高速道路（N06）：hD(5m)・hK 1 高速道路 2 都市高速（高架）
      const hD = row && row.length > 35 ? row[rightS ? 37 : 35] : 0, hK = hD ? row[rightS ? 38 : 36] : 0, realHwy = hD > 0 && hK > 0 && !tun && !inRiverBrg && !inStation && !(arr && s === V), hW = hK === 2 ? 17 : 24;
      let zH = 0; if (realHwy) { zH = zc + s * Math.max(hD * 5, Math.abs(near0 - zc) + hW / 2 + 3); for (const [on, zz, ww] of [[realRoad, zR, rW], [realRail, zO, oW]]) if (on && Math.abs(zH - zz) < (ww + hW) / 2 + 2) zH = zz + s * ((ww + hW) / 2 + 3); }
      const crPart = (xa, w, z0, z1) => { const o = crPart0(xa, w, z0, z1); if (!plotL.length) return o; const da = s > 0 ? z0 - zc : zc - z1, db = s > 0 ? z1 - zc : zc - z0; let r = o; for (const p of plotL) if (db > p[2] + 0.3 && da < p[3] - 0.3) r = r.flatMap(([x, w, c]) => x + w <= p[0] + 0.01 || x >= p[1] - 0.01 ? [[x, w, c]] : [...(p[0] - x >= 3 ? [[x, p[0] - x, true]] : []), ...(x + w - p[1] >= 3 ? [[p[1], x + w - p[1], true]] : [])]); return r; }, crPart0 = (xa, w, z0, z1) => { const L = isCross ? crLen[s] : 0, d = s > 0 ? z0 - zc : zc - z1; if (!(L > 0) || d > L + 0.5 || crx + 3.5 <= xa || crx - 3.5 >= xa + w) return [[xa, w, false]]; const o = []; if (crx - 3.5 - xa >= 3) o.push([xa, crx - 3.5 - xa, true]); if (xa + w - crx - 3.5 >= 3) o.push([crx + 3.5, xa + w - crx - 3.5, true]); return o; }; // v15.78f129 踏切の道の所で田畑を切る（稲が道をおおい、道が途中で消えていた）
      const hsL = []; // v15.78f280 ビニールハウスの帯 [まん中の z, はば]
      const wetAt = (u, z, sd) => { const W = (sideH(u, sd) || {}).wt, d = Math.abs(z - zc); if (W && d > W.d - 1 && d < W.d + W.w + 1) { if (window.__WET) window.__WET.push(Math.round(sOf(u))); return true; } return false; }; // v15.78f300 川の中か
      const onRoad = (z, pad) => (realRoad && Math.abs(z - zc) > rdLo - rW / 2 - (pad || 4) && Math.abs(z - zc) < rdHi + rW / 2 + (pad || 4)) || (realRail && Math.abs(z - zO) < oW / 2 + (pad || 4)) || (realHwy && Math.abs(z - zH) < hW / 2 + (pad || 4)) || hsL.some((q) => Math.abs(z - q[0]) < q[1] / 2 + Math.min(1.5, pad || 1.5)), fldB = ovX != null ? [[ovX - 5.5, ovX + 5.5, Math.min(zc, zc + s * 152), Math.max(zc, zc + s * 152)]] : [], ownR = [], gtL = [], siteB = [], onRdX = (x, r) => (realRail || realHwy ? onRoad : (z, pad) => [-1, -0.5, 0, 0.5, 1].some((k) => { const q = (sideH(Math.max(x0, Math.min(x0 + RIDE_CH, x + k * r)), s) || {}).road; return realRoad && q && Math.abs(Math.abs(z - zc) - q.d) < q.w / 2 + (pad || 4); })), /* v15.78f155 敷地の前だけの道 */ siteRd = () => (realRoad ? [zR, rW / 2 + (rdHi - rdLo) / 2] : null), inWet = (x, z) => (!R.show && ((q) => !!q && !q.lake && q.shore != null && Math.abs(z - zc) > q.shore + (R.dune ? Math.max(0, (q.bw || 0) - 5) : Math.min(2, q.bw || 0) - (q.bw ? 0 : 3)))(sideH(x, s))) /* v15.78f416 海の中 */ || (!!rvP && GH(x, z) < rvY(x, s) + 1.07 + 0.45) || ((W, d) => !!W && d > W.d - 1.5 && d < W.d + W.w + 1.5)((sideH(x, s) || {}).wt, Math.abs(z - zc)), /* v15.78f150 地図の川の中にも木を立てない */ inFld = (x, z) => inWet(x, z) || inPond(x, z, 0.3) || farHit(x, s, Math.abs(z - zc), 6) || (realRoad && brO(x, s) && ((q) => !!q && Math.abs(Math.abs(z - zc) - q.d) < (q.w / 2 + 3.5) * q.m)((sideH(x, s) || {}).road)) /* v15.78f231 橋の上と下 */ || (KABE && Math.abs(z - zc) > wlD(s) - 1.6 && Math.abs(z - zc) < wlD(s) + 3.4 && wlK(x, s) > 0.02) /* v15.78f229 壁のきわには木も茂みも置かない */ || !!(R._iwa && R._iwa[s] && R._iwa[s](x, Math.abs(z - zc)) > 0.4) || fldB.some((q) => x > q[0] - 1.5 && x < q[1] + 1.5 && z > q[2] - 1.5 && z < q[3] + 1.5), treeR = (g2, vb2, x, z, ...a) => { if (inFld(x, z)) return null; /* v15.78f130 描いた田畑の中には木や茂みを置かない（刈り田に釣鐘形の茂みが立っていた：豊後中川） */ if (onRoad(z, 3) || (isCross && Math.abs(x - crx) < 4 && Math.abs(z - zc) < (crLen[s] || 0) + 2)) return null; const n0 = g2.children.length, r = tree(g2, vb2, x, z, ...a), dT = Math.abs(z - zc), f = dT < 8 ? 0.4 : dT < 12 ? 0.62 : 1; if (f < 1) { const nw = g2.children.slice(n0); if (nw.some((o) => o.scale.y >= 4.2 || o.position.y >= 1.5)) for (const o of nw) { o.scale.multiplyScalar(f); o.position.y = -1.15 + (o.position.y + 1.15) * f; } } return r; }; /* v15.78f101 線路のすぐそば(12m内)の大木は若木の大きさに（窓を縦にふさいでいた）。乱数の順は変えない */
      const gravel = realRoad && rCls === 1 && (R.urban || 0) < 0.35 && (Math.abs(Math.sin(Math.floor(sOf(cx) / 400) * 91.7 + s * 3.1) * 4375.85) % 1) < gravP(); /* v15.78f33 1981年のいなかの細い道は砂利道が多い（全部アスファルトで今の道に見えた） */
      // v15.78f395 門から道までの、車1台ぶんの土の道（道が門の手前で消え、家がどこにもつながっていなかった：時又）。口は道のほうへ広げる
      const kdM = R._kado || (R._kado = { ln: new Map(), gt: new Map() }), kadoR = (gt, rd) => { if (!gt || !Q() || LIGHT() || R.show || snowAmt(R, 0) > 0.45 || !M.lane) return; const [gx, gz] = gt; if (!rd) { const kx = Math.floor((gx - x0) / RIDE_CH) * RIDE_CH + x0, near = (o) => (gz - o.z(gx)) * s - o.w / 2 > 0; rd = (kdM.ln.get(kx + '|' + s) || []).find(near); if (!rd) { for (const e of [-1, 1]) for (const o of kdM.ln.get((kx + e * RIDE_CH) + '|' + s) || []) if (kadoE(gt, o)) return; const kk = kx + '|' + s; if (!kdM.gt.has(kk)) kdM.gt.set(kk, []); kdM.gt.get(kk).push(gt); return; } } /* 門がとなりの区画の道に面する時は、道ができてからつなぐ */ const gRd1 = rd, k = Math.floor((gx - rd.x0) / 5), zr = gRd1.z(gx), L = (gz - zr) * s - gRd1.w / 2; if (k < 0 || k > 9 || !gRd1.ok[k] || L < 2.6 /* 近い門は、庭の土（niwaAt）が道まで届いている */ || L > 16 || onIwaD(gx, gz)) return;
        const n = Math.max(3, Math.round(L / 1.1)), hr = GH(gx, zr) + gRd1.up[k] + (gRd1.up[k + 1] - gRd1.up[k]) * ((gx - gRd1.x0) / 5 - k), pts = [], wf = [], bn = (Math.abs(Math.sin(gx * 3.1 + gz) * 917.3) % 1 - 0.5) * Math.min(1.6, L * 0.2); for (let j = 0; j <= n; j++) { const f = j / n, z = zr + s * (gRd1.w / 2 - 0.45 + (L + 1.0) * f); pts.push([gx + bn * Math.sin(f * 3.1416), z]); wf.push((1 + 1.1 * Math.pow(1 - Math.min(1, f * L / 2.4), 2)) * (1 - 0.18 * f)); }
        M.lane.userData.gc.value.set(grassHex(R, '#6f7a45')); roadRibbon({ g, M, pts, w: 2.5, wf, col: '#8f8676', uvW: 3.6, matR: M.lane, shCol: null, sw: 0, GH, gy: gSide.position.y, maxLat: 0.3, maxLon: 0.45, yOff: 0.036, cv: cvU, raise: (x, z) => { const f = Math.max(0, 1 - Math.abs(z - zr) / 5); return (hr - GH(x, zr)) * f; } }); };
      const kadoL = (o) => { o.x0 = x0; const k0 = x0 + '|' + s; if (!kdM.ln.has(k0)) kdM.ln.set(k0, []); kdM.ln.get(k0).unshift(o); const w = kdM.gt.get(k0); if (w) { kdM.gt.delete(k0); for (const t of w) kadoR(t); } for (const e of [-1, 1]) { const kk = (x0 + e * RIDE_CH) + '|' + s, a = kdM.gt.get(kk); if (a) kdM.gt.set(kk, a.filter((t) => !kadoE(t, o))); } };
      /* 道がとなりの区画で終わる時は、道の終わりから門まで曲げてつなぐ */ const kadoE = ([gx, gz], o) => { const hi = gx > o.x0 + RIDE_CH / 2, xe = hi ? o.x0 + RIDE_CH : o.x0, e = hi ? 1 : -1, dx = (gx - xe) * e, zr = o.z(xe - e * 0.1), L = (gz - zr) * s, k = hi ? 9 : 0; if (dx < 0 || dx > 26 || L < 0.8 || L > 16 || !o.ok[k] || wetAt(gx, gz, s) || wetAt((gx + xe) / 2, zr, s)) return false;
        const back = o.own ? 13 : 2.2, xa = xe - e * back, A = dx + back, n = Math.max(8, Math.round((A + L) / 1.3)), r = Math.min(dx + 2.2, L + 1, 5) * 0.6, zb = gz + s * 0.65, len = A + Math.abs(zb - zr), pts = [], wf = [], upAt = (x) => { const q = Math.max(0, Math.min(9.999, (x - o.x0) / 5)), a = Math.floor(q); return (o.up[a] || 0) + ((o.up[a + 1] || 0) - (o.up[a] || 0)) * (q - a); }; /* 終わりの13mは草色にぼけるので、その上から重ねて継ぎ目を消す */
        for (let j = 0; j <= n; j++) { const d = j / n * len, p = (v) => v < A ? [xa + e * v, zr] : [gx, zr + s * (v - A)], a = p(Math.max(0, d - Math.min(r, d))), b = p(Math.min(len, d + Math.min(r, len - d))), m = p(d); pts.push([(a[0] + b[0] + m[0]) / 3, (a[1] + b[1] + m[1]) / 3]); const f = Math.max(0, (d - back) / (len - back)); wf.push(1 - 0.16 * f); }
        M.lane.userData.gc.value.set(grassHex(R, '#6f7a45')); roadRibbon({ g, M, pts, w: Math.min(o.w, 3.6), wf, col: '#8a8274', uvW: 0, matR: M.lane, shCol: null, sw: 0, GH, gy: gSide.position.y, maxLat: 0.3, maxLon: 0.6, yOff: 0.05, cv: cvU, raise: (x, z) => upAt(x) * Math.max(0, 1 - Math.max(0, Math.hypot((x - xe) * e > 0 ? x - xe : 0, z - zr)) / 7) }); return true; };
      const onIwaD = (x, z) => !!(wetAt(x, z, s));
      const dRc = Math.abs(zR - zc), zRx = (xx) => { const r2 = realRoad ? (sideH(xx, s) || {}).road : null; return zc + s * (r2 ? r2.d : dRc); }; /* v15.78f59h 並ぶ道を区画の境でつなぐ（50mごとに横へ段になった） */
      // v15.78f118 線路が曲がる所では、区画ごとにまっすぐ置いた道が外がわで50mごとにすき間をあけ、地面の高さともずれていた→線路の曲がりにそった (u,z) を区画の中の位置に直す
      const wU = (u, z) => { const F = R.F(u), b = z - zc; return [F.x + b * Math.sin(F.phi), F.z + b * Math.cos(F.phi)]; }; /* v15.78f410 区画の外の入れ物（G）に置く物は、こちらの位置で（tuftP の草。cvU で置いた木の根もとの草が、カーブの先で空に浮いていた：日田） */ const F0c = R.F(cx), cs0 = Math.cos(F0c.phi), sn0 = Math.sin(F0c.phi), cvU = (u, z) => { const F = R.F(u), b = z - zc, dx = F.x + b * Math.sin(F.phi) - F0c.x, dz = F.z + b * Math.cos(F.phi) - F0c.z; return [dx * cs0 - dz * sn0 + cx, dx * sn0 + dz * cs0 + zc]; };
      if (realRoad) {
        const snRd = snowAmt(R, 0) > 0.55, rPts = [];
        for (let k = 0; k <= 10; k++) { const ux = x0 + k * 5; if ((sideH(ux, s) || {}).road) rPts.push([ux, zRx(ux)]); else if (rPts.length > 1) break; else rPts.length = 0; }
        const rdCol = snRd ? (gravel ? '#c2c8cf' : '#8d939a') : (gravel ? (M.lane ? '#8a8274' : '#a29a86') : '#5f5e5a'); const snP = YUKINO && Q() && !LIGHT() && !R.show && snowAmt(R, 0) > 0.72 && (R.urban || 0) < 0.5; /* v15.78f274 雪国の道は、ふみかためた雪とわだち */ const lnR = gravel && !snRd && !!M.lane; if (lnR) M.lane.userData.gc.value.set(grassHex(R, '#6f7a45')); // v15.78f256 地図の砂利道も、わだちと草のある道の絵に（まん中の草が、ペンキの線に見えた：木次）
        const shC2 = snRd && rCls >= 3 ? '#aeb4bc' : bankCol(cx, s, dRc);
        // v15.78f292 広い道と細い道のさかいは、両がわから15mかけて中間のはばに。道が本当に終わる所は、細くして草になじませる（50mの区画のさかいで、道が四角く切れていた）
        const rdNb = (q) => { const rw = landRowAt(R, sOf(cx + q * RIDE_CH)); if (rw && (rw[7] === 1 || rw[7] === 2)) return -1; const a = (sideH(q < 0 ? x0 - 5 : x0 + RIDE_CH + 5, s) || {}).road, b = rdAt(q); return a ? (b || a).w : 0; }, nbW = [rdNb(-1), rdNb(1)], rEnd = rPts.length ? [rPts[0][0] > x0 + 0.1 || !nbW[0], rPts[rPts.length - 1][0] < x0 + RIDE_CH - 0.1 || !nbW[1]] : null, rWf = nbW.some((v) => v > 0 && Math.abs(v - rW) > 0.3) ? rPts.map(([ux]) => { let f = 1; for (const [v, d] of [[nbW[0], ux - x0], [nbW[1], x0 + RIDE_CH - ux]]) if (v > 0 && d < 15) { const q = d / 15; f *= 1 + ((v / rW - 1) / 2) * (1 - q * q * (3 - 2 * q)); } return f; }) : null;
        const rr = roadRibbon({ uOff: ((x0 % 3000) + 3000) % 3000 + (rPts.length ? rPts[0][0] - x0 : 0), end: rEnd, wf: rWf, g, M, pts: rPts, w: rW, col: rdCol, uvW: snP ? 1 : lnR ? 3.6 : 0, matR: snP ? YUKINO.roadM(rCls >= 3) : lnR ? M.lane : gravel ? M.vc : (M.asph || M.vc), shCol: shC2, footCol: snRd ? null : footC(cx, s, dRc), sw: rCls >= 3 ? 0.9 : 1.5, GH, gy: gSide.position.y, maxLat: 0.2, maxLon: 0.4, yOff: 0.032, cv: cvU, level: 0.38, matS: snRd ? null : M.terr, noSh: (u) => brO(u, s) || (!!R.farBr && [...R.farBr.values()].some((P) => P && P.tail && P.s === s && (u - P.b0) * P.e >= -5 && (u - P.u0) * P.e <= 5)) }); // v15.78f92 並ぶ道は5m刻みの地形密着リボンに（10m板が田や雪面に浮いて見えた）
        { const k0 = rPts.length ? Math.round((rPts[0][0] - x0) / 5) : 0; rr.ok = Array.from({ length: 10 }, (_, k) => !!rr.ok[k - k0]); rr.up = Array.from({ length: 11 }, (_, k) => rr.up[k - k0] || 0); if (rr.tp) rr.tp = Array.from({ length: 11 }, (_, k) => rr.tp[k - k0] ?? 0); } const rUp = (u) => { const q = Math.max(0, Math.min(9.99, (u - x0) / 5)), k = Math.floor(q); return rr.up[k] + (rr.up[k + 1] - rr.up[k]) * (q - k); }; if (doL[s]) { const g0 = g, e = aprP === x0 ? 0 : 9, o = e ? -1 : 1; doL[s](!(rr.ok[e] && rr.ok[e + o] && rr.ok[e + 2 * o])); g = g0; doL[s] = null; } if (rr.drawn && rCls <= 3) kadoL({ z: zRx, w: rW, ok: rr.ok, up: rr.up });
        if (snP && rr.drawn && M.snow) { const b = YUKINO.bank({ pts: rPts, w: rW + (rCls >= 3 ? 1.4 : 0.2), y: (u, z) => -1.07 + rUp(u) * 0.6 + GH(u, z) - gSide.position.y, cv: cvU, sOf, mat: M.snow, k0: 140 + s, low: -s, hg: (rCls >= 3 ? 1.15 : rCls === 2 ? 1 : 0.72) * Math.min(1, 0.6 + (snowAmt(R, 0) - 0.72) * 1.5), skip: (u) => !rr.ok[Math.max(0, Math.min(9, Math.floor((u - x0) / 5)))] || (isCross && Math.abs(u - crx) < 6) || brO(u, s) }); if (b) g.add(b); }
        if (gravel && !lnR && !snRd && rr.drawn) {
          const gPts = rPts.filter((q) => { const k = Math.round((q[0] - x0) / 5); return rr.ok[Math.min(9, k)] || (k > 0 && rr.ok[k - 1]); });
          if (gPts.length >= 2) roadRibbon({ g, M, pts: gPts, w: 0.65, col: SEASON === 'winter' ? '#8a8270' : '#6f7a45', matR: M.vc, shCol: null, sw: 0, GH, gy: gSide.position.y, maxLat: 0.21, maxLon: 0.41, yOff: 0.044, cv: cvU, level: 0.38, lvW: rW });
        }
        if (rCls >= 2 && !snRd && rr.drawn) for (let q = 0; q < 5; q++) if (rr.ok[q * 2] && (!rr.tp || rr.tp[q * 2] > 0.98 && rr.tp[q * 2 + 1] > 0.98)) { const xq0 = x0 + q * 10 + 2.5, zq = zRx(xq0), cl = vb(4.6, 0.02, 0.14, xq0, -1.03 + rUp(xq0) + GH(xq0, zq) - gSide.position.y, zq, '#e8e6df'); cl.rotation.z = Math.atan2(GH(xq0 + 2.3, zq) - GH(xq0 - 2.3, zq), 4.6); { const a = cvU(xq0 - 2.3, zRx(xq0 - 2.3)), b = cvU(xq0 + 2.3, zRx(xq0 + 2.3)); cl.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); cl.position.x = (a[0] + b[0]) / 2; cl.position.z = (a[1] + b[1]) / 2; } cl.userData.noLift = true; }
        if (rCls <= 2 && rr.drawn >= 2 && Math.abs(zR - zc) <= 46) {
          const rNx = landRowAt(R, sOf(cx + RIDE_CH)), rdNx = hasRd && (!rNx || (rNx[7] !== 1 && rNx[7] !== 2)) ? rdAt(1) : null;
          const contNx = !!(rdNx && rdNx.c <= 2 && rdNx.d <= 45.5 /* v15.78f161 道が46mより離れる先には柱を立てないので、線もここで止める */ && rr.ok[9] && !(R.arriveX != null && s === V && Math.abs(cx + RIDE_CH - R.arriveX) < 120));
          const pls = [];
          for (const fk of [0, 5, 10]) if (rr.ok[Math.min(9, fk)] || (fk > 0 && rr.ok[fk - 1])) { const px = x0 + (fk === 0 ? 0 : fk === 10 ? (contNx ? RIDE_CH : RIDE_CH - 0.5) : 25); if (!inSch(px, s, Math.abs(zRx(px) - zc) + rW / 2 + 0.35) && !farHit(px, s, Math.abs(zRx(px) - zc) + rW / 2, 4) && !wetAt(px, zRx(px) + s * (rW / 2 + 0.35), s)) pls.push([px, zRx(px) + s * (rW / 2 + 0.35), fk === 10 && contNx]); }
          if (pls.length >= 2) { const pl2 = pls.map(([x, z, no]) => [...cvU(x, z), no]); poleWires({ g, vb, poles: pl2, GH: (x, z) => { let b = 0, bd = 1e9; pl2.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; b = i; } }); return GH(pls[b][0], pls[b][1]); }, gy: gSide.position.y }); }
        }
        if (rnd() < (rCls >= 3 ? 0.7 : rCls === 2 ? 0.45 : 0.15)) { const n0 = g.children.length, cxz = x0 + 5 + rnd() * (RIDE_CH - 10), sk = Math.min(9, Math.floor((cxz - x0) / 5)), lane = rCls >= 2 ? (rnd() < 0.5 ? -1 : 1) * rW * (snowAmt(R, 0) > 0.5 ? 0.165 : 0.22) /* v15.78f388 雪の道は、わきの雪の土手をよけて走る */ : 0; if (!rr.ok[sk] || Math.abs(zR - zc) > 55) { /* v15.78f92 道を描いた区間にだけ車を置く */ } else { const zC = zRx(cxz) + lane; carQ(g, cxz, zC, lane > 0 ? Math.PI : 0, pick(['#e8e4da', '#b91c1c', '#1e3a8a', '#d6d3c8', '#3f6212', '#0f766e']), rCls >= 3 && rnd() < 0.25 ? 'bus' : 'car', 1);
          for (let k = n0; k < g.children.length; k++) { const o = g.children[k]; o.position.y += -1.03 + rUp(cxz); o.userData.lx = cxz; o.userData.lz = zC; } { const q0 = cvU(cxz, zC), q1 = cvU(cxz + 1, zRx(cxz + 1) + lane), dy = -Math.atan2(q1[1] - q0[1], q1[0] - q0[0]), c0 = Math.cos(dy), s0 = Math.sin(dy); for (let k = n0; k < g.children.length; k++) { const o = g.children[k], ax = o.position.x - cxz, az = o.position.z - zC; o.position.x = q0[0] + ax * c0 + az * s0; o.position.z = q0[1] - ax * s0 + az * c0; o.rotation.y += dy; o.userData.cvd = true; } } } } }
      LM_CLEAR.length = 0; if (ovX != null) LM_CLEAR.push({ x0: ovX - 10, x1: ovX + 10, z0: Math.min(zc, zc + s * 152), z1: Math.max(zc, zc + s * 152) }); if (isCross && crLen[s] > 0) LM_CLEAR.push({ x0: crx - 9, x1: crx + 9, z0: Math.min(zc, zc + s * (crLen[s] + 4)), z1: Math.max(zc, zc + s * (crLen[s] + 4)) }); if (R.lm3 && !tun && !inStation && !arr) for (const q of R.lm3) { const u = R.uDep + q.s * (R.dir || 1); if (u < x0 - 30 || u >= x0 + RIDE_CH + 30 || !q.look || q.look * (R.dir || 1) !== s) continue; const dd = q.kd === 'k' ? Math.max(150, Math.min(420, q.d)) : Math.max(16, Math.min(q.kd === 't' && PAGODA_RE.test(q.name || '') ? 600 : 150, q.d)), a = zc + s * (dd - (q.kd === 'k' ? 40 : 8)), b = zc + s * (dd + (q.kd === 'k' ? 40 : 36)); LM_CLEAR.push({ x0: u - (q.kd === 'k' ? 40 : 16), x1: u + (q.kd === 'k' ? 40 : 16), z0: Math.min(a, b), z1: Math.max(a, b) }); } // v15.74z19 目印の所は家を建てない
      // v15.78f324 墓地・校庭・競技場などの敷地。ここには田や畑を作らない（お墓の列が、実った稲の中に立っていた：日田）
      const pondL = [], inPond = (x, z, m) => pondL.some((f) => f(x, z, m)); /* v15.78f327 池の水の中には草を立てない */ const plotL = []; if (R.blds && !tun && !inStation && !arr) for (const q of R.blds) { const u = R.uDep + q.s * (R.dir || 1); if (Math.abs(u - cx) > 110 || q.look * (R.dir || 1) !== s) continue; const L = Math.max(20, Math.min(q.len, 140)), DP = Math.max(16, Math.min(q.dep, 150)), d0 = Math.max(22, q.d), h = (q.kd === 'C' ? Math.min(L, 56) : q.kd === 'S' ? Math.min(L, 110) : q.kd === 'D' ? Math.min(L, 120) : L) / 2 + 1.2, dd = q.kd === 'C' ? Math.min(DP, 34) : q.kd === 'S' ? Math.min(DP * 0.55, 70) + 42 : q.kd === 'D' ? Math.min(DP, 90) + 20 : q.kd === 'H' ? Math.min(20, DP * 0.3) + 18 : 10 + Math.min(40, DP * 0.5) + 8; if (u - h < x0 + RIDE_CH - 0.5 && u + h > x0 + 0.5) plotL.push([u - h, u + h, d0 - 1.2, d0 + dd + 1.2]); }
      const inPlot = (x, d) => plotL.some((p) => x > p[0] && x < p[1] && d > p[2] && d < p[3]);
      if (R.blds && !tun && !inStation && !arr) for (const q of R.blds) { const u = R.uDep + q.s * (R.dir || 1); if (Math.abs(u - cx) > q.len / 2 + 80 || q.look * (R.dir || 1) !== s) continue; const a = zc + s * Math.max(12, q.d - 2), b = zc + s * (Math.max(12, q.d) + Math.min(q.dep, 120) + 4); LM_CLEAR.push({ x0: u - q.len / 2 - 4, x1: u + q.len / 2 + 4, z0: Math.min(a, b), z1: Math.max(a, b) }); } // v15.74k9 学校・病院・墓地の所は家を建てない
      const terr = (zA, dz, stone, fruit, floor, b0t) => { if (!DANDA) return 0; // v15.78f244 棚田・段々畑・果樹園の段（ride_danda.js）。前の箱の列は、まっすぐな板が斜面に浮いて見えた
        const dA = Math.abs(zA - zc), bd = dA - Math.abs(near0 - zc), ci = (s === (R.dir || 1) ? 4 : 1) + (bd < 25.9 ? 0 : bd < 71.9 ? 1 : 2), k0 = row ? row[ci] : -1, zE = zA + s * dz, sMin = floor && !stone ? 0 : 2.5, hD = (c2) => GH(c2, zE - s * 2) - GH(c2, zA + s * 2), stH = (v) => (Math.abs(v) / dz < 0.105 ? 0.7 : 1.4), sH = stH(hD(cx)), sp = SEASON === 'spring', wn = SEASON === 'winter', old = Math.abs(Math.sin(Math.floor(sOf(cx) / 250) * 57.3 + s * 2.1) * 4375.85) % 1, st = stone && old < 0.4; // 石垣と草の土手は250mごとに
        const sB = snowAmt(R, 0) > 0.45 && M.snow; /* v15.78f359 雪国の冬の棚田・段々畑も雪の下に（雪の山に、枯れ草と切り株の黄土色の帯が残っていた：高山） */
        const face = sB ? (k, n) => ({ m: M.snow, col: ['#eef3f7', '#f4f7fa', '#e9eff4'][Math.floor(n * 3)] }) : floor && !stone ? (k, n) => { const rip = SEASON === 'autumn' && k < 0.35, m = sp ? M.paddyW || (M.paddyW = seedling(wetMat('#5c5a48', 0.14, 9, '0.50, 0.58, 0.62', '0.22, 0.33, 0.46'))) : rip || SEASON === 'summer' ? M.rice : M.stub, c = rip ? RIDE_COL.paddy : floor; return { m, col: c[Math.floor(n * c.length)] }; }
          : floor ? (k, n) => k < (wn ? 0.3 : 0.6) ? { m: M.rice, col: (wn ? ['#6f7d48', '#7c8550'] /* 麦の芽 */ : ['#6f8a4a', '#64803f', '#7c8f50', '#8a8f52'])[Math.floor(n * (wn ? 2 : 4))] } : k > 0.8 ? { m: M.terr, col: grassHex(R, '#7b8a55') } : { m: M.soil, col: floor[Math.floor(n * floor.length)] }
            : (k, n) => ({ m: M.terr, col: grassHex(R, n < 0.5 ? '#6f7f50' : '#66784a') });
        return DANDA.make({ wild: (u, d) => { const G0 = tGA[s]; if (!G0) return false; const a = Math.max(0, Math.min(G0.nu - 1, Math.round((u - x0) / 5))), A = G0.DU[a]; let b = 0; while (b < G0.nd - 2 && A[b + 1] < d) b++; const w = (k) => G0.wd[a * G0.nd + Math.max(0, Math.min(G0.nd - 1, b + k))]; return !!(w(0) || w(1) || (d > 100 && (w(-1) || w(2)))); }, edge: LIGHT() || SEASON === 'winter' && snowAmt(R, 0) > 0.4 ? null : (u, d, v) => { if (u < x0 + 1 || u > x0 + RIDE_CH - 1 || d > 150) return; const z = zc + s * d, sv = srnd, n0 = g.children.length; let q = v * 9973; srnd = () => { q = Math.sin(q * 12.9898 + 78.233) * 43758.5453; return (q -= Math.floor(q)); }; tree(g, vb, u, z, R, pick, 'bush'); srnd = sv; for (let i = n0; i < g.children.length; i++) { const o = g.children[i]; if (o.userData.lx == null) { o.userData.lx = u; o.userData.lz = z; } } } /* v15.78f352 段々畑のはしに、やぶ（くしの歯のように林へ切れこんだ） */, flds: fldB, st: sH, g, M: sB ? { ...M, terr: M.snow, trees: null } : M, x0, L: RIDE_CH, s, zc, dA, dB: dA + dz, d0: b0t === 0 ? dA + 6 : dA, GH, cvU, sOf, light: LIGHT(), wall: st ? 'stone' : 'grass', stoneC: '#8f8772', grass: sB ? '#dfe7ee' : wn ? '#a89c74' : grassHex(R, '#6d7f45'), dry: sB ? '#cdd6dc' : { winter: '#8f8258', autumn: '#a89c4e', spring: '#8a9a50', summer: '#7f9a48' }[SEASON], max: stone ? 0.5 : 0.34, wide: floor && !stone ? 30 : 17, face,
          same: (u) => { const c2 = cx + Math.floor((u - x0) / RIDE_CH) * RIDE_CH, q = landRowAt(R, sOf(c2)); if (!q || q[ci] !== k0 || q[7] === 1 || q[7] === 2) return false; const v = hD(c2); if (stH(v) !== sH) return false; return sMin ? v > sMin : Math.abs(v) > 2.5; }, /* となりの区画にも段ができる時だけ、境まで続ける（続かない所は、はしを地面になじませる） */
          next: !!row && bd < 71.9 && row[ci + 1] === k0,
          block: (u, d, r) => { const z = zc + s * d, q = sideH(u, s) || {}, W = q.wt; return onRoad(z, 2 + r) || (isCross && Math.abs(u - crx) < 10 && d < crLen[s] + 6) || (q.shore != null && d > q.shore - 4) || (W && d > W.d - 4 - r && d < W.d + W.w + 4 + r) || (rvP && rvD(u, s, d) < 4 + r) || d > cutK(u, s).d - 6 || LM_CLEAR.some((p) => u > p.x0 - 4 && u < p.x1 + 4 && z > p.z0 - 4 && z < p.z1 + 4); },
          tree: fruit ? (tx, tz) => { if (rnd() > 0.6) return; const n0 = g.children.length; treeR(g, vb, tx, tz, R, pick, 'bush'); if (g.children.length > n0) for (let f = 0; f < 3; f++) { const m = vb(0.22, 0.22, 0.22, tx + (rnd() - 0.5) * 2.2, 0.5 + rnd() * 1.2, tz + (rnd() - 0.5) * 2.2, fruit); m.userData.lx = tx; m.userData.lz = tz; } } : null }); };
      if (UMIGAN && !R.show && !tun && !brg && !inStation && !arr) { /* v15.78f414 海ぞいの線路と浜のあいだの護岸と消波ブロック（ride_umigan.js）。線路が海から5mより高い所は立てない（f59g） */ const on = (c) => { const q = sideH(c, s); return !!(q && q.shore != null && q.shore < 40 && hsOf(c, s) <= UMH); }; if (on(cx)) for (let k = 0; k < 21; k++) rnd(); /* 乱数の順は前と合わせる */ if ([0, 0.25, 0.5, 0.75, 1].some((f) => on(x0 + RIDE_CH * f))) { const mD = new Map(), mT = new Map(), D0g = (u) => { const q = sideH(u, s); return Math.max(6, (q && q.shore != null ? Math.min(q.shore, 60) : 40) - 2); }, avg = (m, u, f, st) => { let v = m.get(u); if (v === undefined) { v = 0; for (const e of [-2, -1, 0, 1, 2]) v += f(u + e * st); m.set(u, v /= 5); } return v; }, D = (u) => avg(mD, u, D0g, 2.5);
        UMIGAN.wall({ g, x0, L: RIDE_CH, zc, s, sOf, cvU, D, top: (u) => avg(mT, u, (v) => { const h = hsOf(v, s), y = Math.min(-0.6, GH(v, zc + s * D(u)) - g.position.y + 0.5); return h > 5 ? Math.max(-1.22 - h - g.position.y + 2.2, Math.min(y, -1.22 - h - g.position.y + 4.2)) : y; }, 5), sea: (u) => -1.22 - hsOf(u, s) - g.position.y, ground: (u, d) => GH(u, zc + s * d) - g.position.y, tet: (u) => { const q = sideH(u, s); return !!q && !q.lake && q.shore != null && (q.bw != null ? q.bw : 45) < 25 && (surfH(R) >= 0.2 || fbm(sOf(u) / 90 + 63, s * 3.7) > 0.54); /* v15.78f419 波の静かな内海は、ブロックは所々だけ */ }, on, next: (e) => { const c = cx + e * RIDE_CH, q = landRowAt(R, sOf(c)); return !(q && (q[7] === 1 || q[7] === 2)); }, light: LIGHT(), snow: snowAmt(R, 0) > 0.4 }); } }
      if (row && !R.show && !tun && Q()) PORT.add({ g: gSide, R, x0, zc, s, L: RIDE_CH, sOf, sideH, GH, hsOf, cvU, F: R.F, snowy: snowAmt(R, 0) > 0.4 });
      { const shB2 = !R.show ? sideH(cx, s) : null; if (shB2 && shB2.shore != null && shB2.shore < 450 && rnd() < ((shB2.lake && lakeIce()) || iceBox() ? -1 : R.seto ? 0.14 : 0.05)) { /* v15.78f45 沖の船（瀬戸内はフェリー・貨物船も） */ const yS = -1.22 - hsOf(cx, s), bx = x0 + 6 + rnd() * (RIDE_CH - 12), bz = near0 + s * (shB2.shore + (shB2.bw || 0) + 40 + rnd() * 320), ad = (o) => { o.userData.noLift = true; return o; }; if (GH(bx, bz) > yS + 0.4 || GH(bx - 15, bz) > yS + 0.4 || GH(bx + 15, bz) > yS + 0.4) { /* 陸や島の上には置かない */ } else /* v15.78f45 沖の船（瀬戸内はフェリー・貨物船も多い） */
            if (R.seto && rnd() < 0.45) { const big = rnd() < 0.5, L2 = big ? 34 : 22; ad(vb(L2, 2.6, 6.5, bx, yS - 0.6, bz, big ? '#f2f2ee' : '#3d4a5c')); ad(vb(L2, 0.5, 6.6, bx, yS + 0.9, bz, big ? '#2d6fb0' : '#a33a2c')); if (big) { ad(vb(L2 * 0.55, 3.2, 5.6, bx - 2, yS + 2.0, bz, '#f4f4f0')); ad(vb(L2 * 0.4, 0.45, 5.7, bx - 2, yS + 3.6, bz, '#2b3440')); ad(vb(1.6, 2.4, 1.6, bx - L2 * 0.12, yS + 5.2, bz, '#d8d8d2')); } else { ad(vb(5, 4.2, 5.2, bx - L2 * 0.38, yS + 2.0, bz, '#f0ede4')); for (let k = 0; k < 3; k++) ad(vb(3.4, 1.6, 4.8, bx - 3 + k * 5, yS + 2.0, bz, pick(['#b8642c', '#4f6b8a', '#8a8a80']))); } }
            else { ad(vb(6.2, 1.0, 2.0, bx, yS - 0.5, bz, pick(['#f2f0ea', '#e8e4da', '#2f5d8a']))); ad(vb(1.8, 1.2, 1.5, bx + 1.1, yS + 0.4, bz, '#f4f1e8')); ad(vb(0.08, 3.0, 0.08, bx - 1.4, yS + 0.4, bz, '#5b4a3a')); } } }
      const gOKs = !R.show && !tun && !inStation && !arr && snowAmt(R, 0) <= 0.4;
      const kapW = (R.F(x0 + RIDE_CH).phi - R.F(x0).phi) / RIDE_CH; // v15.78f124 川の水面も線路の曲がりにそわせる（カーブの外がわで区画ごとに三角のすき間があき、草の帯が川を四角く区切っていた）
      const ribC = (z0, z1, y, mt, col) => { const P = [], N = [], U = [], I = []; for (let q = 0; q <= 5; q++) for (const z of [z0, z1]) { const u = x0 - 0.1 + q * (RIDE_CH + 0.2) / 5, p = 1 + (z - zc) * kapW > 0.05 ? cvU(u, z) : [u, z]; P.push(p[0], y, p[1]); N.push(0, 1, 0); U.push(u, z); if (q && z === z1) { const k = P.length / 3 - 4; if ((z1 - z0) > 0) I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); else I.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); } }
        const ge = new T.BufferGeometry(); for (const [n, A, c] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) ge.setAttribute(n, new T.BufferAttribute(new Float32Array(A), c)); ge.setIndex(I); const m = new T.Mesh(ge, mt); m.userData.noLift = true; if (col) m.userData.col = col; m.receiveShadow = true; g.add(m); return m; };
      const icW = rvMen(s); // v15.78f102 本物の川・湖の水面
      if (HAUSU && row && !R.show && !tun && !brg && !rvP && !inStation && !arr && !valley && ovX == null && !isCross && !R.tea && !R.grape && snowAmt(R, 0) <= 0.4) for (const e of HAUSU.plan(sOf(cx), rightS ? 1 : -1, SNOW_LAT, SNOW_LON, SEASON)) { // v15.78f280 ビニールハウス（ride_hausu.js）。まわりが田畑で、平らな所だけ
        const zM = near0 + s * (e.d0 + e.dd / 2), hh = []; let ok = !onRoad(zM, e.dd / 2 + 2);
        for (let a = 0; a <= 4 && ok; a++) for (let b = 0; b <= 6 && ok; b++) { const x = cx + (a / 4 - 0.5) * (e.w + 2), z = zM + (b / 6 - 0.5) * (e.dd + 2), sh = sideH(x, s), d = Math.abs(z - zc), c = clsAt(sh, d), q = (sh || {}).road; if ((c !== 1 && c !== 2 && c !== 4) || inWet(x, z) || (q && Math.abs(d - q.d) < q.w / 2 + 3)) ok = false; hh.push(GH(x, z)); }
        if (!ok || Math.max(...hh) - Math.min(...hh) > 1.1) continue;
        const yT = Math.max(...hh) - 0.15; hsL.push([zM, e.dd]); fldB.push([cx - e.w / 2 - 1, cx + e.w / 2 + 1, zM - e.dd / 2 - 1, zM + e.dd / 2 + 1]);
        for (const [o, l] of e.pcs) for (const [ge, mt] of [[HAUSU.roofG(e.n, l, e.pw), HAUSU.film()], [HAUSU.endG(e.n, l, e.pw), HAUSU.tsuma()]]) { const m = new T.Mesh(ge, mt); m.position.set(e.al ? cx : cx + o, -1.07 + yT - gSide.position.y, e.al ? zM + o : zM); m.scale.y = e.hy; if (e.al) m.rotation.y = Math.PI / 2; m.userData.col = e.col; m.userData.noLift = true; m.castShadow = m.receiveShadow = true; g.add(m); } }
      const chaS = [], hataQ = !!HATA && !R.show && !R.tea && !R.aso && !R.grape && Q() && snowAmt(R, 0) <= 0.3, hataK = hataQ && R.region === 'hokkaido', hataH = hataQ && !hataK /* v15.78f423 本州から九州 */;
      const tahE = []; // v15.78f448 となりへ続く田の辺：[0＝区画の境 1＝帯の境, 位置, はし, はし, 田の面, 田のある向き]
      for (const [b0, b1] of [[0, 26], [26, 72], [72, 150]]) {
        srnd = ((R.seed * 31 + i * 7919 + b0 * 104729 + (s > 0 ? 7 : 3) * 15485863) % 2147483000 + 2147483000) % 2147483000 + 1; rnd(); // v15.78f65 帯ごとに乱数をそろえる（ほかの帯の直しで木や家の置き場所がずれないように）
        if (valley && b0 >= 72) continue; // 谷の底は地形と川で
        if (arr && s === V && b0 < 72 && R.arriveX != null && Math.abs(cx - R.arriveX) < 110 && !stSteep(R, R.arriveX, V)) continue; // v15.78f24 駅前の町は ride_town3d.js で
        const zA = near0 + s * b0, zB = near0 + s * b1, zm = (zA + zB) / 2, dz = Math.abs(zB - zA);
        const town = R.urban + (R.nearSt || 0), r = rnd();
        const sea = R.sea && R.sea[s] && b0 >= 26; // 海ぞい：その側の中・遠い帯は海
        let kind = sea ? 'sea' : R.urban > 0.55 ? (r < 0.06 ? 'grove' : 'town') : b0 >= 72 && r < 0.4 * (R.hilly != null ? R.hilly : 0.6) ? 'hill' : r < 0.12 + town * 0.45 ? (R.urban > 0.4 && rnd() < 0.5 ? 'town' : 'village') : r < 0.2 + town * 0.45 ? 'grove' : r < 0.32 + town * 0.4 ? 'field' : 'paddy';
        if (row) { const right = s === (R.dir || 1), c = row[(right ? 4 : 1) + (b0 < 26 ? 0 : b0 < 72 ? 1 : 2)]; const k2 = LKIND[c]; if (k2) kind = k2 === 'town' && R.urban > 0.55 ? 'town' : k2 === 'grove' && b0 >= 72 && (row[right ? 10 : 8] - 3) * 20 >= 30 ? 'grove' : k2; }
        if (row && !R.show) { const y = (sideH(cx, s) || {}).yd; if (y && b0 + 8 < y.b) continue; } // v15.78f165 ヤードの中
        if (inRiverBrg) continue; // v15.78f16 大きな川のなか（水面）には物を置かない
        if (R.show) { const ov = R.show.kindAt(sOf(cx), s, b0, kind); if (ov === 'skip') continue; if (ov) kind = ov; } // v15.74z15 見本の区間の土地の読みかえ
        if (row && !R.show && (kind === 'beach' || kind === 'sea')) { const shL = sideH(cx, s); if (shL && shL.bw != null && shL.shore != null) { if (b0 >= shL.shore + shL.bw) kind = 'sea'; else if (kind === 'sea') kind = 'beach'; } } /* v15.78f23 浜と海の境は地形と同じに */
        if (kind === 'sea') { if (!row) box(g, RIDE_CH + 0.2, 0.7, dz + 0.2, cx, -1.92, zm, M.water).userData.noLift = true;
          continue; }
        if (kind === 'water') { let yw = -1.3, wRng = 0; const adjBrg = !brg && (nbF(-1, 2) || nbF(1, 2)); if (row) { let m = 1e9, mx = -1e9; for (const xx of [x0 + 5, cx, x0 + RIDE_CH - 5]) for (const f of [0.05, 0.2, 0.5, 0.8, 0.95]) { const hq = GH(xx, zA + s * dz * f); m = Math.min(m, hq); mx = Math.max(mx, hq); } wRng = mx - m; yw = Math.min(wRng < 2.5 ? -1.25 : -1.3, m + (wRng < 2.5 ? 0.04 : -0.3) - g.position.y); } /* v15.78f69 平らな川の土地では水面を一番低い所より少し上に（水面が地面の下にかくれて川が見えなかった） */ const rt0 = s === (R.dir || 1), jL0 = b0 < 26 ? 0 : b0 < 72 ? 1 : 2; if (!brg && row && row[(rt0 ? 4 : 1) + jL0] === 11) { /* v15.78f92 池・湖沼（土地11）はくぼみに沈めた厚い水面＋なだらかな土手と水辺の茂みに（平たい水色の板が浮いて見えていた） */ const inL = jL0 === 0 || row[(rt0 ? 4 : 1) + jL0 - 1] !== 11, otL = jL0 === 2 || row[(rt0 ? 4 : 1) + jL0 + 1] !== 11; /* v15.78f347 本物の形の湖が重なる区画には、池を置かない（湖の上に板がのった：能取） */ const lkOn = (c0, dj) => [1, 13, 25, 37, 49].some((o) => { const W = (sideH(c0 + o, s) || {}).wt, B = [0, 26, 72, 150], j = jL0 + (dj || 0), n = Math.abs(near0 - zc); return W && W.w >= 25 && W.d < n + B[j + 1] && W.d + W.w > n + B[j]; }); if (!lkOn(x0)) pondWater({ pondL, hw: (u) => { const H = hwOff ? null : hwAt(u, s); return H && H.k > 0.05 ? s * (zc - zA) + H.d : null; }, g, vb, box, M, R, x0, cx, zA, dz, s, GH, gy: g.position.y, onRoad, pick, grassHex, inL, otL, adjBrg, cvU, zc, bank: (u, d) => bankCol(u, s, d), GH0, carve: (f) => { // v15.78f347 池の下の地面が水面より高く残り、草の板が水を直線で切っていた（塘路）
            const at = (u, d) => { if (d < 8 || u < x0 - 0.01 || u > x0 + RIDE_CH + 0.01) return 1e9; const rd = (sideH(u, s) || {}).road, o = rd ? Math.abs(d - rd.d) - rd.w / 2 - 2 : 99; return o < 0 ? 1e9 : f(u, zc + s * d) + Math.max(0, 12 - d) * 1.2 + Math.max(0, 4 - o) * 1.5; }; pondCut[s].push(at);
            const A = tGA[s]; if (!A || !A.geo) return; const { pos, nd, nu, DU, geo } = A, P = geo.attributes.position.array, nr = geo.attributes.normal.array, n3 = P.length / 3, ch = new Set();
            for (let a = 0; a < nu; a++) for (let b = 0; b < nd; b++) { const d = DU[a][b]; if (d < 8 || d > 175) continue; const i = a * nd + b, c = at(x0 + a * RIDE_CH / (nu - 1), d) - 1.07; if (c >= P[i * 3 + 1]) continue; const dy = c - P[i * 3 + 1]; P[i * 3 + 1] = pos[i * 3 + 1] = c; if (a === 0) P[(n3 - 2 * nd + b) * 3 + 1] += dy; if (a === nu - 1) P[(n3 - nd + b) * 3 + 1] += dy; for (const j of [i, i - 1, i + 1, i - nd, i + nd]) ch.add(j); }
            for (const i of ch) { const a = Math.floor(i / nd), b = i - a * nd; if (a < 1 || a > nu - 2 || b < 1 || b > nd - 2) continue; const v = (p, q) => [0, 1, 2].map((k) => P[p * 3 + k] - P[q * 3 + k]), A1 = v(i + nd, i - nd), B1 = v(i + 1, i - 1); let x = A1[1] * B1[2] - A1[2] * B1[1], y = A1[2] * B1[0] - A1[0] * B1[2], z = A1[0] * B1[1] - A1[1] * B1[0]; const l = Math.hypot(x, y, z) * (y < 0 ? -1 : 1); if (Math.abs(l) > 1e-6) { nr[i * 3] = x / l; nr[i * 3 + 1] = y / l; nr[i * 3 + 2] = z / l; } } }, span: (c0, dj) => { const j = jL0 + (dj || 0), q = landRowAt(R, sOf(c0 + RIDE_CH / 2)), o = []; if (!q) return o; const B = [0, 26, 72, 150]; if (j >= 0 && j < 3 && q[(rt0 ? 4 : 1) + j] === 11 && !lkOn(c0, dj)) for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) o.push(near0 + s * (B[j] + (B[j + 1] - B[j]) * f)); return o; }, isPond: (c0) => { const q = landRowAt(R, sOf(c0 + RIDE_CH / 2)); return !!q && q[7] !== 1 && q[7] !== 2 && q[(rt0 ? 4 : 1) + jL0] === 11 && !lkOn(c0); } }); if (!adjBrg && wRng <= 4.2 && rnd() < 0.08 && !inL) { const bxp = x0 + rnd() * RIDE_CH, bzp = zA + s * dz * (0.3 + rnd() * 0.5), yBt = Math.min(-1.32 - g.position.y, yw - 0.08); for (const o of [vb(4.2, 0.6, 1.4, bxp, yBt - 0.1, bzp, '#6b5a44'), vb(0.06, 1.2, 0.06, bxp, yBt + 0.4, bzp, '#3a3a36')]) o.userData.noLift = true; } continue; }
          if (!brg && row && wRng >= 4) for (let k = 0; k < (b0 >= 26 ? 7 : 10); k++) { const tx = x0 + rnd() * RIDE_CH, tz = b0 >= 26 ? zA + s * dz * (0.05 + rnd() * 0.9) : zA + s * (5.5 + rnd() * (dz - 6.5)), hq = GH(tx, tz); if (hq - g.position.y < yw + 1.5 || inFld(tx, tz)) continue; tree(g, vb, tx, tz, R, pick, b0 >= 26 ? (rnd() < 0.35 ? 'bush' : undefined) : 'bush'); } /* v15.78f70 手前の川岸は茂みだけ（高い木が川の眺めをふさいだ） */ /* 高さは後でまとめて地面に合わせる（f66 では二重に持ち上げて宙に浮いていた） */ /* v15.78f66 川ぞいの急な岸（谷の壁）に木（土の箱の崖に見えた） */
          if (!brg && row) { if (wRng < 1.2 && !adjBrg) pick([0, 1, 2]); /* v15.78f133 平らな草の板はやめて地面のまま（区画の端で、草の色がまっすぐな線で切りかわっていた。乱数の順だけ合わせる） */ /* v15.78f64 傾いた河原は平らな草の板を置かず地面のまま */ const rt = rt0, jL = jL0, wl = [0, 1, 2].map((j) => !!row && LKIND[row[(rt ? 4 : 1) + j]] === 'water'); let ja = jL, jb = jL; while (ja > 0 && wl[ja - 1]) ja--; while (jb < 2 && wl[jb + 1]) jb++; const LB = [0, 26, 72, 150], ww = Math.min((LB[jb + 1] - LB[ja]) * 0.4, 26), wz = near0 + s * (LB[ja] + LB[jb + 1]) / 2; if (jL === Math.floor((ja + jb) / 2) && !adjBrg && !row) { let mS = 1e9; for (const xx of [x0 - 20, x0 + 4, cx, x0 + RIDE_CH - 4, x0 + RIDE_CH + 20]) for (const f of [-0.35, 0, 0.35]) mS = Math.min(mS, GH(xx, wz + f * ww)); /* v15.78f79 となりの区画まで見て水面の高さをそろえる */ const yS = Math.min(-1.28, mS - 0.14 - g.position.y); ribC(wz - ww / 2, wz + ww / 2, yS + 0.18, M.water); ribC(wz - ww / 2 - 2, wz + ww / 2 + 2, yS + 0.14, M.vc, '#77745f'); if (yw > -4 && ja !== jb) for (const e of [LB[ja] + 4, LB[jb + 1] - 4]) { const zE = near0 + s * e; if (onRoad(zE, 3) || e < 16) continue; /* v15.78f84 線路から16m内には堤防を置かない */ const lvC = grassHex(R, pick(['#62773f', '#6a7d45'])), lv = vb(RIDE_CH + 0.2, 2.2, 3.2, cx, -1.3, zE, lvC); lv.userData.lx = cx; lv.userData.lz = zE; for (const sg of [-1, 1]) { const sl = vb(RIDE_CH + 0.2, 0.4, 3.9, cx, -0.4, zE + sg * 2.9, lvC); sl.rotation.x = sg * 0.63; sl.userData.lx = cx; sl.userData.lz = zE; } const lt = vb(RIDE_CH + 0.2, 0.12, 3, cx, 0.95, zE, '#9a927c'); lt.userData.lx = cx; lt.userData.lz = zE; } } for (let k = 0; k < 3; k++) if (rnd() < 0.6) treeR(g, vb, x0 + rnd() * RIDE_CH, zm + s * (rnd() - 0.5) * dz * 0.9, R, pick, 'bush'); } else if (!adjBrg && !rvP && !row) box(g, RIDE_CH + 0.2, 0.7, dz - 2, cx, yw - 0.7, zm, M.water).userData.noLift = true; /* v15.78f127 本物の地形の所は、川の水面(sideH.wt)だけにまかせる（黒いふちの水の板が段になって出ていた：河山） */ continue; } // v15.78f92 水面は下へ厚みを持たせ鉄橋直後の段差棚を防ぐ
        if (kind === 'beach' && (sideH(cx, s) || {}).lake) continue; // v15.78f330 湖の岸には、海の浜の物を置かない
        if (kind === 'beach' && R.dune && !R.show) { for (let k = 0; k < 5; k++) if (rnd() < 0.55) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * Math.min(dz * 0.5, 14) * rnd(), R, pick, 'pine'); if (rnd() < 0.25) { const fx = x0 + rnd() * RIDE_CH, fz = zA + s * dz * (0.3 + rnd() * 0.4); for (let k = 0; k < 6; k++) { const o = vb(0.08, 1.1, 0.08, fx + k * 1.6, -0.2, fz, '#6b5a44'); o.userData.lx = fx; o.userData.lz = fz; } } } /* v15.78f44 砂丘の浜：内陸がわに砂防の松、砂よけの垣 */
        if (kind === 'beach') { const boat = (bx, bz, by, lift) => { if (lift && GH(bx, bz) > 1.2 - hsOf(cx, s)) return; /* v15.78f47 浜の舟は波打ちぎわの低い所だけ（丘の上に舟が乗っていた） */ const hc = pick(['#f2f0ea', '#e8e4da', '#2f5d8a', '#f2f0ea']); if (lift && Math.abs(bz - zc) < 15) return; /* v15.78f119 線路のすぐわきには置かない */
          const ry = lift ? Math.sin(bx * 1.7) * 0.5 + (Math.sin(bx * 5.1) > 0 ? 0 : 3.14) : 0, cs = Math.cos(ry), sn = Math.sin(ry), at = (o, dx, dy) => { o.position.set(bx + dx * cs, o.position.y + dy, bz - dx * sn); o.rotation.y = ry; if (lift) { o.userData.lx = bx; o.userData.lz = bz; } else o.userData.noLift = true; };
          const hull = new T.Mesh(boatGeo(hc), M.vc); hull.position.y = by; g.add(hull); at(hull, 0, 0);
          const cabin = Math.sin(bx * 3.3) > -0.2; if (cabin) { at(vb(1.15, 0.85, 0.95, bx, by + 0.48, bz, '#f1eee4'), -0.75, 0); at(vb(1.17, 0.3, 0.8, bx, by + 0.88, bz, '#33424a'), -0.75, 0); at(vb(1.4, 0.07, 1.12, bx, by + 1.33, bz, hc === '#2f5d8a' ? '#dcd8cc' : '#4d7391'), -0.75, 0); } at(vb(0.07, 1.7, 0.07, bx, by + 0.5, bz, '#5b4a3a'), cabin ? 0.15 : 1.2, 0); }; // v15.78f23 浜の舟（船体・操舵室・マスト）
          { const shB = sideH(cx, s), wE = shB && shB.shore != null && shB.bw != null ? shB.shore + shB.bw : null; if (wE != null && wE - 12 >= b0 && wE - 12 < b0 + dz) for (let k = 0; k < 2; k++) if (rnd() < 0.5) boat(x0 + 4 + rnd() * (RIDE_CH - 8), zc + s * (wE - 7 - rnd() * 6), -1.0, true); } /* 舟は波打ちぎわの近くに引き上げる */
          if (rnd() < 0.3 && !(sideH(cx, s) || {}).port) for (let k = 0, dN = R.show ? 1e9 : Math.min(...[0, 6, 12, 18].map((q) => { const h = sideH(x0 + 3 + q, s); return h && h.shore != null && h.bw != null ? h.shore + h.bw - 14 : 1e9; })); k < 3; k++) { const nx = x0 + 5 + k * 4, nz = zc + s * Math.min(R.show ? Math.abs(zA + s * dz * 0.3 - zc) : Math.max(Math.abs(zA + s * dz * 0.3 - zc), dN - 12), dN); if (dN < 15 || (!R.show && !(clsAt(sideH(nx, s), Math.abs(nz - zc)) === 14)) /* v15.78f416 草の上に網の棚が立っていた */ || (!R.show && row && GH(nx, nz) > 2.6 - hsOf(nx, s))) break; /* v15.78f215 岸がななめの所で、網の棚が海の中に立っていた */ for (const o5 of [vb(0.1, 1.8, 0.1, nx, -1.0, nz, '#5b4a3a'), vb(3.8, 0.05, 0.05, nx + 1.9, 0.7, nz, '#5b4a3a'), (() => { const m = PORT.net(k); m.position.set(nx + 1.9, 0.72, nz); g.add(m); return m; })(), vb(0.1, 1.8, 0.1, nx + 3.8, -1.0, nz, '#5b4a3a')]) { o5.userData.lx = nx; o5.userData.lz = nz; } } // 網を干す棚
          const shS = b0 >= 26 && i % 29 === 0 && !R.show ? sideH(cx, s) : null; let seaD = null; if (shS) for (let dd2 = 20; dd2 < 330; dd2 += 10) if (clsAt(shS, dd2) === 15) { seaD = dd2; break; }
          if (seaD != null) { const yS = -1.22 - hsOf(cx, s), zb0 = zc + s * (seaD - 4); // 漁港：浜から海へのびる防波堤・灯台・消波ブロック・泊まっている漁船
            const bw = vb(6, 2.6, 80, cx, yS - 1.4, zb0 + s * 38, '#a8a49a'); bw.userData.noLift = true; const bh = vb(2.2, 0.9, 80, cx - 1.6, yS + 1.2, zb0 + s * 38, '#b3aea2'); bh.userData.noLift = true;
            const zL = zb0 + s * 76; for (const o of [vb(1.2, 5.6, 1.2, cx, yS + 1.2, zL, '#d63a2f'), vb(1.7, 0.25, 1.7, cx, yS + 6.8, zL, '#f4f1e8'), vb(0.9, 0.9, 0.9, cx, yS + 7.05, zL, '#2b3a40'), vb(1.1, 0.35, 1.1, cx, yS + 7.95, zL, '#d63a2f'), vb(0.08, 0.6, 0.08, cx, yS + 8.3, zL, '#333')]) o.userData.noLift = true; /* 灯台（赤い塔・白い回廊・灯ろう・屋根） */
            for (let k = 0; k < 10; k++) { const t = vb(1.6, 1.4, 1.6, cx + 4.2 + rnd() * 1.2, yS - 1.0, zb0 + s * (8 + k * 7.5), '#b9b6ae'); t.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); t.userData.noLift = true; }
            for (let k = 0; k < 4; k++) boat(cx - 9 - rnd() * 14, zb0 + s * (12 + k * 13 + rnd() * 4), yS - 0.62, false); }
          continue; } // 浜（砂の色は地形）
        const upAt = (xx) => Math.max(GH(xx, zA + s * 10) - GH(xx, zA + s * 0.5), GH(xx, zA + s * 18) - GH(xx, zA + s * 1), GH(xx, zB - s * 2) - GH(xx, zA + s * 2));
        const upS0 = row && b0 < 26 ? Math.max(upAt(cx), upAt(x0 + 8), upAt(x0 + RIDE_CH - 8)) : 0; // v15.78f90 線路わきの上り斜面（区画の端だけ切り通しになる所や手前10〜18mの急斜面も含む）
        if (R.seto && (kind === 'grove' || kind === 'waste') && row && b0 < 150 && Math.abs(GH(cx, zA + s * 2) - GH(cx, zB - s * 2)) > 4 && Math.abs(Math.sin(Math.floor(sOf(cx) / 200) * 12.99 + s * 3.7) * 43758.5) % 1 < 0.45 && terr(zA, dz, true, SEASON === 'autumn' || SEASON === 'winter' ? '#e8901c' : '#3f6b2c')) continue; // v15.78f51 瀬戸内の島と海ぞいの斜面は石垣のみかんの段々畑に
        if (kind === 'open' && brg) continue; // v15.78f16 鉄橋の下（下げた地面）に金網や倉庫を浮かせない
        if (kind === 'open') { // v15.74z14 空き地・工場・道：のこぎり屋根の工場や倉庫、金網、やぶ
          if (b0 < 26) { if ((R.urban || 0) > 0.25 || upS0 <= 3.3) { const fM = matCache.fenceNet || (matCache.fenceNet = new T.MeshStandardMaterial({ color: '#a4aaae', roughness: 0.6, metalness: 0.3, transparent: true, depthWrite: false, side: 2, map: canvasTex(256, 160, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 1.3; for (let k = -12; k < 34; k++) { c.beginPath(); c.moveTo(k * 12.8, 0); c.lineTo(k * 12.8 + h, h); c.stroke(); c.beginPath(); c.moveTo(k * 12.8, 0); c.lineTo(k * 12.8 - h, h); c.stroke(); } c.fillStyle = '#fff'; c.fillRect(0, 0, w, 4); c.fillRect(0, h - 4, w, 4); }) })); // v15.78f15 金網は向こうが透けて見えるように（灰色の板で窓の下半分がふさがっていた）
              const fu = (R.urban || 0) > 0.25, fr = Math.abs(Math.sin(cx * 0.0731 + s * 1.7) * 43758.5) % 1; /* 乱数の順を変えない（ほかの木や家が動かないように） */ /* v15.78f100 窓をふさぐ金網：町の中だけ少し離して低め、田舎は低い杭と針金をまばらに */
              if (fu && fr < 0.7) { const fz = zA + s * 3.2; for (let px = x0 + 1; px < x0 + RIDE_CH; px += 3) { vb(0.07, 1.55, 0.07, px, -1.0, fz, '#5a5e5a'); }
                { const P = [], N = [], U = [], I = []; for (let q = 0; q <= 16; q++) { const u = x0 + 1 + q * 3, y0 = GH(u, fz) - gSide.position.y, c = cvU(u, fz); for (const [y, v] of [[-0.95, 0], [0.5, 1]]) { P.push(c[0], y + y0, c[1]); N.push(0, 0.6, -s * 0.8); U.push(u / 2.3, v); } if (q) { const k = q * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1); } } const ge = new T.BufferGeometry(); for (const [n, A, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) ge.setAttribute(n, new T.BufferAttribute(new Float32Array(A), k)); ge.setIndex(I); const m = new T.Mesh(ge, fM); m.userData.noLift = true; m.renderOrder = 1; g.add(m); } /* v15.78f148 金網を1枚の帯に。絵が下までとどかず灰色の板に、上は横じまのちらつきになっていた */ vb(RIDE_CH, 0.05, 0.05, cx, 0.5, fz, '#5a5e5a'); }
              else if (!fu && fr < 0.35) { const fz = zA + s * 2.6, sn = snowAmt(R, 0) > 0.6; for (let px = x0 + 1; px < x0 + RIDE_CH; px += 4) { const o = vb(0.09, sn ? 0.6 : 1.1, 0.09, px, -1.0, fz, '#6b5a44'); o.rotation.z = Math.sin(px * 3.1) * 0.04; } if (!sn) for (const wy of [-0.55, -0.15]) vb(RIDE_CH, 0.02, 0.02, cx, wy, fz, '#4a4a48'); } }
            if (upS0 > 3.0) cutSlope({ g, vb, box, R, x0, cx, zA, zB, dz, s, i, row, kind, upS: upS0, GH, sOf, top: topG(s), onRoad, pick, fldB, crX: isCross && (crLen[s] || 0) > 3 ? [crx, crLen[s] + 3, zc] : null }); else for (let k = 0; k < 3; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (3 + rnd() * (dz - 4)), R, pick, 'bush'); // v15.78f90 空き地の切り通し斜面も法枠・竹やぶ・くず・季節の茂みに（前は先に continue して草の斜面がそのまま出ていた）
            continue; }
          const rk0 = rnd(), rk = rk0 > (R.urban > 0.3 ? 0.6 : 0.3) && rk0 < 0.8 && WORKS.near(R, sOf(cx), s === (R.dir || 1)) ? 0.85 : rk0 /* v15.78f170 大きな工場の手前には学校を建てず、資材置き場に */, slpOpen = Math.max(Math.abs(GH(cx, zA + s * 2) - GH(cx, zB - s * 2)), Math.abs(GH(x0 + 3, zm) - GH(x0 + RIDE_CH - 3, zm))), flatOpen = slpOpen < 1.4; // v15.78f93 渓谷や斜面に50mの平らな空き地の板が突き出るのを防ぐ（磐越西線 山都など）
          if (rk > (R.urban > 0.3 ? 0.6 : 0.3) && rk < 0.8) { // 学校（鉄筋三階の校舎と土の校庭）・公園
            if (rnd() < 0.55 && slpOpen <= 3.5) { const Ls = Math.min(RIDE_CH - 2, 34 + rnd() * 12), sz = zA + s * (dz - 9), sx = x0 + RIDE_CH / 2, nS = g.children.length; vb(Ls, 13.6, 9, sx, -5.0, sz, '#e8e4d8', true); vb(Ls + 0.4, 0.4, 9.4, sx, 8.6, sz, '#cfcabd');
              for (let f = 0; f < 3; f++) { const yW = -1.0 + f * 3.2 + 1.2, nW = Math.max(4, Math.round((Ls - 2) / 2.2)); vb(Ls - 2, 1.3, 0.1, sx, yW, sz - s * 4.55, '#4a5a68'); for (let q = 0; q <= nW; q++) vb(q % 4 ? 0.09 : 0.55, 1.36, 0.08, sx - (Ls - 2) / 2 + q * (Ls - 2) / nW, yW - 0.03, sz - s * 4.62, q % 4 ? '#c6c9ca' : '#e8e4d8'); vb(Ls - 2, 0.07, 0.08, sx, yW + 0.85, sz - s * 4.62, '#c6c9ca'); }
              for (let q = nS; q < g.children.length; q++) { g.children[q].userData.lx = sx; g.children[q].userData.lz = sz; g.children[q].userData.rig = true; } /* v15.78f146 壁・窓・屋根を1つの建物として同じ高さに（坂の上で窓の帯だけが宙に浮いて見えた：東福間） */ if (Q() && !R.show) { for (const o of g.children.splice(nS + 2)) o.parent = null; const b = g.children[nS], k3 = Math.abs(Math.sin(sOf(sx) * 0.0917 + s * 3.3) * 43758.5) % 1, kd = k3 < 0.34 ? 1 : k3 < 0.67 ? 2 : 3; b.material = M.wallP || M.vc; b.userData.col = [0, '#e6e1d3', ['#d3cbb9', '#c9c6bd', '#d9d2c2'][Math.floor(k3 * 97) % 3], '#ddd8cb'][kd]; YARD.site({ g, x0, zc, s, L: RIDE_CH, GH, onRoad: onRdX(sx, Ls / 2 + 3), kind: kd, fx: sx, fz: sz, W: Ls, D: 9, H: 9.6, snowy: snowAmt(R, 0) > 0.4, zN: zA + s * 1.5, roadZ: siteRd(), urban: R.urban || 0, crx: isCross ? crx : null, taken: siteB }); if (ovX != null && Math.abs(sz - zc) < 158) for (const o of g.children.splice(nS)) o.parent = null; } /* v15.78f155 学校・事務所・社宅の3種類に */
              else if (flatOpen) vb(RIDE_CH, 0.6, Math.max(2, dz - 14), cx, -1.62, zA + s * (dz - 14) / 2, '#a89678'); } /* v15.78f76 校庭は畑のうねの模様なしで地面と同じ高さに（木の床・束ねた枕木に見えた） */
            else for (let k = 0; k < 5; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (2 + rnd() * (dz - 4)), R, pick);
            continue; }
          if (rk <= (R.urban > 0.3 ? 0.6 : 0.3) && slpOpen <= 3.5) { const L = Math.min(RIDE_CH - 2, 22 + rnd() * 24), Wd = Math.max(8, Math.min(dz - 6, 12 + rnd() * 16)), H = 4.5 + rnd() * 3.5, fx = x0 + L / 2 + 1 + rnd() * Math.max(0, RIDE_CH - L - 2), fz = zA + s * (3 + Wd / 2 + rnd() * Math.max(0, dz - Wd - 6));
            const nF = g.children.length, wc = pick(['#a9a59a', '#9c978a', '#b8b0a0', '#8e8a7e', '#9aa0a0']); vb(L, H + 4, Wd, fx, -5.0, fz, wc, true); /* v15.78f59g 下を埋める（坂で建屋が宙に浮いた板に見えた） */
            if (rnd() >= 0.6) { vb(L - 0.6, 0.12, Wd - 0.6, fx, -1.0 + H, fz, '#7a7c80'); for (let k = 0; k < 3; k++) vb(1.6 + rnd() * 2, 1.2 + rnd(), 1.6 + rnd() * 2, fx + (rnd() - 0.5) * (L - 6), -1.0 + H, fz + (rnd() - 0.5) * (Wd - 5), pick(['#8e8a7e', '#b8b4a8', '#6c7a84'])); } /* 平らな屋根に屋上の機械と色 */
            if (rnd() < 0.6) { const n = Math.max(2, Math.floor(Wd / 4.5)); for (let k = 0; k < n; k++) { const zk = fz - Wd / 2 + (k + 0.5) * Wd / n; vb(L, 1.5, Wd / n * 0.55, fx, -1.0 + H, zk + Wd / n * 0.2, '#6f7378'); vb(L, 1.2, 0.18, fx, -1.0 + H, zk - Wd / n * 0.08, '#3e4a55'); } } // のこぎり屋根（明かり窓）
            else vb(L + 0.6, 0.5, Wd + 0.6, fx, -1.0 + H, fz, pick(['#6a6f74', '#7a5a48', '#55606a']));
            const fS = Q() && !R.show && !(ovX != null && Math.abs(ovX - fx) < L / 2 + 6 && Math.abs(fz - zc) - Wd / 2 < 152); if (fS) g.children[nF].material = M.wallP || M.vc; else for (let wx = fx - L / 2 + 2; wx < fx + L / 2 - 2; wx += 4) vb(2.2, 1.1, 0.12, wx, -1.0 + H * 0.55, fz - s * (Wd / 2 + 0.05), '#3e4a55'); // 線路側の窓
            if (rnd() < 0.35) { const hC = 14 + rnd() * 10, xC = fx + L * 0.3, zC = fz + s * Wd * 0.2; for (const [y, h, r0, r1, col] of [[-1.0, hC, 0.85, 0.5, '#8a5a44'], [-1.0 + hC * 0.62, 0.35, 0.68, 0.67, '#6d6058'], [-1.0 + hC - 1.5, 1.5, 0.6, 0.58, '#6a4a3c'], [-1.0 + hC - 0.1, 0.3, 0.68, 0.68, '#4a3a33']]) { const m = new T.Mesh(cyl(r1, r0, h, 10), M.vc); m.userData.col = col; m.position.set(xC, y + h / 2, zC); m.userData.lx = xC; m.userData.lz = zC; m.castShadow = true; g.add(m); } /* v15.78f163 先の細い丸い煙突に（太い角材に見えた） */ } // れんがの煙突
            else if (rnd() < 0.4) { vb(3.2, 3, 3.2, fx - L * 0.3, -1.0 + H, fz, '#b0aea6'); } // 屋上の水槽
            for (let q = nF; q < g.children.length; q++) { g.children[q].userData.lx = fx; g.children[q].userData.lz = fz; g.children[q].userData.rig = true; } // v15.78f146  工場も1つの建物として同じ高さに
            if (ovX != null && !fS && Q() && !R.show) for (const o of g.children.splice(nF)) o.parent = null; // v15.78f156 跨線橋の坂と重なる工場は建てない
            if (fS) YARD.site({ g, x0, zc, s, L: RIDE_CH, GH, onRoad: onRdX(fx, L / 2 + 3), kind: 0, fx, fz, W: L, D: Wd, H, snowy: snowAmt(R, 0) > 0.4, zN: zA + s * 1.5, roadZ: siteRd(), urban: R.urban || 0, crx: isCross ? crx : null, taken: siteB });
          } else if (flatOpen) { if (snowAmt(R, 0) > 0.72 && !LIGHT()) { /* v15.78f333 深い雪の日は、まわりの雪のまま（一色の白い板が、道の上にもかぶさっていた：高山） */ } else if (LIGHT() || snowAmt(R, 0) > 0.4) vb(RIDE_CH, 0.05, dz - 2, cx, -1.02, zm, snowAmt(R, 0) > 0.4 ? '#dde3e8' : '#8a857a'); else YARD.ground({ g, GH, cvU, s }, x0, x0 + RIDE_CH, zA + s, zB - s, '#a09580'); /* v15.78f332 一色の板をやめて土と砂利に */ if (rnd() < 0.5) for (let k = 0; k < 2 + Math.floor(rnd() * 3); k++) { const o = vb(6.5, 2.6, 2.3, x0 + rnd() * RIDE_CH, -1.0, zA + s * (4 + rnd() * (dz - 8)), pick(['#4d6272', '#8a4a3a', '#b9b4a6', '#66794a']), true); if (Q() && !R.show) YARD.crate(g, o, s, GH); } } // 資材置き場・トラック
          else for (let k = 0; k < 4; k++) if (rnd() < 0.7) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (2 + rnd() * (dz - 4)), R, pick, 'bush');
          for (let k = 0; k < 2; k++) if (rnd() < 0.6) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (1 + rnd() * 3), R, pick, 'bush');
          continue; }
        if (R.bota && (kind === 'town' || kind === 'village') && b0 >= 20 && !onRoad(zm, 8) && rnd() < 0.7) { // v15.78f59 筑豊の炭住（同じ形の平屋の長屋が何列も並ぶ。乗り鉄の感想：町並みが少ない）
          const nr = Math.max(1, Math.min(4, Math.floor((dz - 4) / 10))), L = 26 + rnd() * 10, rc = pick(['#4a4f55', '#55585c', '#3f4448', '#6b4a3a']);
          for (let r = 0; r < nr; r++) { const z = zA + s * (5 + r * 10); if (onRoad(z, 4)) continue; for (let xq = x0 + 2 + rnd() * 4; xq + L < x0 + RIDE_CH + 8; xq += L + 4) { const x = xq + L / 2, n0 = g.children.length;
            const b2 = box(g, L, 2.9, 5.2, x, -1.0, z, M.wallP || M.vc); b2.userData.col = pick(['#8a7a62', '#7d6f5a', '#9a8a70']); b2.castShadow = b2.receiveShadow = true;
            const b4 = g.children.length; putRoof(g, { kind: 'gable', axis: 'x', rise: 0.45, over: 0.5 }, L, 5.2, x, 1.9, z, M.roofK || M.vc, M.wallP || M.vc); g.children.slice(b4).forEach((m, j) => { m.userData.col = j === 0 ? rc : '#8a7a62'; });
            for (let q = 0; q < Math.floor(L / 4.5); q++) { const dw = box(g, 0.9, 1.8, 0.06, x - L / 2 + 2.2 + q * 4.5, -1.0, z - s * 2.64, M.vc); dw.userData.col = '#3a332c'; } // 戸口
            for (let k2 = n0; k2 < g.children.length; k2++) { const o2 = g.children[k2]; o2.userData.lx = x; o2.userData.lz = z; } } }
          continue; }
        if (R.onsen && (kind === 'town' || kind === 'village') && b0 >= 26 && !onRoad(zm, 8) && rnd() < 0.6) { // v15.78f22 全国の温泉町：見本の区間（湯河原）の宿と同じ木造三〜四階・入母屋の旅館
          for (let k = 0; k < 2; k++) { if (k && rnd() < 0.4) continue; const hotel = rnd() < 0.3, fl = hotel ? 5 + Math.floor(rnd() * 4) : 2 + Math.floor(rnd() * 2), w = hotel ? 24 + rnd() * 14 : 22 + rnd() * 14, dd = hotel ? 13 : 12, h = fl * 3.1, x = x0 + 8 + rnd() * (RIDE_CH - 16), z = zA + s * Math.min(dz - 6, dd / 2 + 3 + rnd() * Math.max(1, dz - dd - 6)), n0 = g.children.length;
            const wc = hotel ? pick(['#f2efe6', '#e9e2d0', '#dcd8cc']) : pick(['#efe9da', '#e4dccb', '#d8cfbb', '#cbb89a']); const b2 = box(g, w, h, dd, x, -1.0, z, M.wallP || M.vc); b2.userData.col = wc; b2.castShadow = b2.receiveShadow = true;
            for (let f = 0; f < fl; f++) { const r2 = box(g, w + 0.8, 0.2, dd + 1.2, x, -1.0 + (f + 1) * 3.1 - 0.3, z, M.vc); r2.userData.col = '#6a5a48'; const wn = box(g, w - 2, 1.2, 0.06, x, -1.0 + f * 3.1 + 1.1, z - s * (dd / 2 + 0.04), R.night && rnd() < 0.8 ? M.lit : M.vc); if (wn.material === M.vc) wn.userData.col = '#3a3530'; }
            if (hotel) { const pr = box(g, w + 0.4, 0.6, dd + 0.4, x, h - 1.0, z, M.vc); pr.userData.col = '#d8d4ca'; for (let f = 0; f < fl; f++) { const bl = box(g, w + 0.2, 0.25, 1.0, x, -1.0 + f * 3.1 + 0.1, z - s * (dd / 2 + 0.45), M.vc); bl.userData.col = '#e8e4da'; } } else { const b4 = g.children.length; putRoof(g, { kind: 'irimoya', axis: 'x', rise: 0.3, over: 1.1 }, w, dd, x, h - 1.0, z, M.roofK, M.wallP); g.children.slice(b4).forEach((m, j) => { m.userData.col = j === 0 ? '#555a5e' : wc; }); for (let f = 1; f < fl; f++) { const bl = box(g, w - 1, 0.9, 1.1, x, -1.0 + f * 3.1, z - s * (dd / 2 + 0.55), M.vc); bl.userData.col = '#7a5a40'; } } // 大きな旅館は低く横に長い木造（手すりの縁）、3割は鉄筋のホテル
            if (hotel && rnd() < 0.6) { const sg = box(g, Math.min(10, w * 0.5), 2.2, 0.3, x, h - 0.4, z, M.vc); sg.userData.col = pick(['#f4f1e8', '#c81e1e', '#1d4ed8']); } // 屋上の看板
            for (let k2 = n0; k2 < g.children.length; k2++) { const o2 = g.children[k2]; o2.userData.lx = x; o2.userData.lz = z; } }
          for (let k = 0; k < 2; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (1 + rnd() * 3), R, pick, rnd() < 0.5 ? 'pine' : null);
          continue; }
        if (kind === 'waste') { if (upS0 > 3.0) { cutSlope({ g, vb, box, R, x0, cx, zA, zB, dz, s, i, row, kind, upS: upS0, GH, sOf, top: topG(s), onRoad, pick, fldB, crX: isCross && (crLen[s] || 0) > 3 ? [crx, crLen[s] + 3, zc] : null }); continue; } // v15.78f90 荒地の切り通し斜面も法枠・竹やぶ・くず・季節の茂みに（前はまばらなやぶだけで草の壁に見えた）
          for (let k = 0; k < 6; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * rnd() * dz, R, pick, 'bush'); // やぶ
          for (let k = 0; k < 2; k++) if (rnd() < 0.5) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (2 + rnd() * (dz - 3)), R, pick); continue; }
        if (CHA && R.tea && row && !R.show && !tun && !brg && (kind === 'field' || (kind === 'orchard' && row[(rightS ? 4 : 1) + (b0 < 26 ? 0 : b0 < 72 ? 1 : 2)] === 4)) && !(b0 < 26 && upS0 > 3.2)) { chaS.push([b0, b1]); continue; } // v15.78f413 茶どころの畑は、あとで茶畑に（下の CHA.plant）
        if (kind === 'orchard' && R.grape) { const cG = SEASON === 'autumn' ? ['#8a9a3c', '#9aa246', '#7f9138'] : SEASON === 'winter' ? null : ['#4f7a2e', '#5a8434', '#46702a']; let nG = 0; /* v15.78f32 ぶどう棚：高さ2mの平らな棚を柱で支える（勝沼など） */
          for (let x = x0 + 4; x < x0 + RIDE_CH - 2; x += 8) for (let zz = 5; zz < dz - 3; zz += 8) { const z = zA + s * zz; if (onRoad(z, 4) || Math.abs(GH(x - 3.5, z) - GH(x + 3.5, z)) > 6 || Math.abs(GH(x, z - 3.5) - GH(x, z + 3.5)) > 6) continue; nG++;
            if (cG) { const tz = Math.atan2(GH(x + 3.9, z) - GH(x - 3.9, z), 7.8), tx = -Math.atan2(GH(x, z + 3.9) - GH(x, z - 3.9), 7.8); for (const [qx, qz] of SEASON === 'spring' ? [[-2, -2], [2, -2], [-2, 2], [2, 2]] : [[0, 0]]) { if (SEASON === 'spring' && rnd() < 0.35) continue; const sz = SEASON === 'spring' ? 3.4 : 7.8, m = vb(sz, SEASON === 'spring' ? 0.25 : 0.42, sz, x + qx, 0.62, z + qz, pick(cG)); m.rotation.z = tz; m.rotation.x = tx; m.userData.lx = x + qx; m.userData.lz = z + qz; } } /* v15.78f59d 棚の葉を厚く・坂なりに傾け、春は芽吹きでまばら（遠くで宙のテーブルに見えた） */
            for (const [px, pz] of [[-3.9, -3.9], [0, 0], [3.9, 3.9]]) vb(0.1, 2.2, 0.1, x + px, -0.25, z + pz, '#6b5d4a'); }
          if (nG) { if (!row) vbS(RIDE_CH, 0.6, dz, cx, -1.61, zm, '#5b5440'); continue; } }
        if (kind === 'orchard') { const cold = R.region === 'hokkaido' || R.region === 'snow' || SNOW_LAT > 35.75 || (SNOW_LAT > 35.3 && SNOW_LON > 137.5 && SNOW_LON < 138.3) /* 伊那谷の南も */ /* v15.78f245 信州・福島などはりんご（姨捨にみかんが実っていた）。みかんは房総・湘南より南 */, kaki = !cold && SNOW_LAT > 35.25 && SNOW_LON < 138.6 /* v15.78f257 美濃・飛騨・丹波・山陰は柿畑（冬の飛騨金山にみかんが実っていた）。冬は葉も実も落ちる */, frC = SEASON === 'autumn' || (SEASON === 'winter' && !kaki) ? (cold ? '#b8322a' : kaki ? '#d9741e' : '#e8901c') : null; if (row && Math.abs(GH(cx, zA + s * 2) - GH(cx, zB - s * 2)) > 2.5 && terr(zA, dz, !cold, frC || '#3f6b2c')) continue; // 斜面の果樹園は段々に（暖かい所は石垣のみかん畑、寒い所は草の土手のりんご畑）
          if (b0 < 26 && upS0 > 3.2) { cutSlope({ g, vb, box, R, x0, cx, zA, zB, dz, s, i, row, kind, upS: upS0, GH, sOf, top: topG(s), onRoad, pick, fldB, crX: isCross && (crLen[s] || 0) > 3 ? [crx, crLen[s] + 3, zc] : null }); continue; }
          { const sc = pick(RIDE_COL.soil); if (!row) vbS(RIDE_CH, 0.6, dz, cx, -1.61, zm, sc); } /* v15.78f127 本物の地形の所は木の下を草地のまま（土の板が窓の前に茶色い梁のように浮いていた：時又） */ for (let x = x0 + 3; x < x0 + RIDE_CH; x += 6) for (let zz = 3; zz < dz - 2; zz += 6) if (!(plotL.length && [[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].some(([a, b]) => inPlot(x + a, Math.abs(zA + s * zz - zc) + b)))) treeR(g, vb, x + (rnd() - 0.5), zA + s * zz, R, pick, SEASON === 'winter' && (cold || kaki) ? 'bare' : SEASON === 'autumn' || (SEASON === 'winter' && !cold) ? (cold ? 'apple' : 'mikan') : 'fruit'); continue; }
        if ((kind === 'field' || kind === 'orchard') && R.tea) { let nT = 0; if (!row) vbS(RIDE_CH, 0.6, dz, cx, -1.61, zm, '#6a5238'); /* v15.78f36 茶畑：丸く刈りこんだ茶の木のうね（1.8mおき）と霜よけの扇風機 */
          for (let zz = 2; zz < dz - 1; zz += 1.8) for (let x = x0 + 6.25; x < x0 + RIDE_CH; x += 12.5) { const z = zA + s * zz; if (onRoad(z, 2)) continue; const t = vb(12.3, 0.9, 1.35, x, -0.9, z, pick(['#355f2e', '#3b6633', '#2f5829'])); t.userData.lx = x; t.userData.lz = z; nT++; }
          for (let x = x0 + 10; x < x0 + RIDE_CH; x += 25) { const z = zA + s * dz * 0.5; for (const o of [vb(0.14, 6.5, 0.14, x, -1.0, z, '#8d8a82'), vb(0.5, 0.5, 1.1, x, 5.0, z, '#5d5f62'), vb(0.06, 1.6, 0.06, x, 4.5, z - s * 0.6, '#9aa0a3')]) { o.userData.lx = x; o.userData.lz = z; } }
          if (nT) continue; }
        let hutM = null; /* v15.78f366 田の小屋：あとで、いちばん近いあぜぎわの土の台へ動かす */
        if ((kind === 'paddy' || kind === 'field') && b0 >= 26 && row && rnd() < 0.3) { const sv = srnd, hx = x0 + 6 + rnd() * (RIDE_CH - 12), hz = zA + s * (4 + rnd() * (dz - 8)); if (!onRoad(hz, 4) && Math.abs(GH(hx - 2, hz) - GH(hx + 2, hz)) < 0.5 && Math.abs(GH(hx, hz - 2) - GH(hx, hz + 2)) < 0.5) { const hw = 2.6 + rnd() * 1.4, ob = [vb(hw, 2.2, 2.2, hx, -1.0, hz, pick(['#7a6a52', '#6b5c48', '#8a7a62'])), vb(hw + 0.5, 0.12, 2.8, hx, 1.2, hz, pick(['#5f6a72', '#7a4a3a', '#6d6d6a']))]; if (KOYA) { for (const o of ob) g.remove(o); const q = Math.abs(Math.sin(sOf(hx) * 0.731 + hz * 1.93) * 4375.85) % 1, [kd, kv] = KOYA.pick(kind, R.region, q), m = new T.Mesh(snowAmt(R, 0) > 0.5 ? KOYA.yuki(kd, kv) : KOYA.geo(kd, kv), M.vc); m.position.set(hx, -1.0, hz); m.rotation.y = (s > 0 ? Math.PI : 0) + (q < 0.3 ? Math.PI / 2 : 0) + ((q * 57) % 1 - 0.5) * 0.7; m.castShadow = m.receiveShadow = true; m.userData.koya = kd; g.add(m); hutM = m; ob.length = 0; ob.push(m); } for (const o of ob) { o.userData.lx = hx; o.userData.lz = hz; } } if (snowAmt(R, 0)) srnd = sv; } /* v15.78f71 田畑の中の農小屋（田がどこまでも同じでのっぺりしていた） */
        if (kind === 'paddy' || kind === 'field') {
          const dzSlp = GH(cx, zB - s * 2) - GH(cx, zA + s * 2), absDz = Math.abs(dzSlp), dxSlp = Math.abs(GH(x0 + 3, zm) - GH(x0 + RIDE_CH - 3, zm)), snowF = snowAmt(R, 0) > 0.5;
          if (b0 >= 72 && row && !R.show && Math.abs(Math.sin(Math.floor(sOf(cx) / 50) * 91.7 + s * 5.3) * 43758.5) % 1 < 0.2) { const sv = srnd; srnd = (Math.floor(Math.abs(sOf(cx))) * 7 + (s > 0 ? 3 : 1)) % 2147483000 + 1; const hc = zA + s * dz * (0.35 + rnd() * 0.3), nH = 2 + Math.floor(rnd() * 2), hP = []; /* v15.78f104 田んぼの中の小さな集落（農家と屋敷の木、どこまでも同じ田が続いてのっぺりしていた） */
            for (let k = 0; k < nH; k++) { const hx = x0 + 6 + rnd() * (RIDE_CH - 12), hz = hc + s * (rnd() - 0.5) * 22; if (hP.some(([px, pz]) => Math.abs(px - hx) < 13 && Math.abs(pz - hz) < 13) || onRoad(hz, 6) || Math.abs(GH(hx - 4, hz) - GH(hx + 4, hz)) > 1 || Math.abs(GH(hx, hz - 4) - GH(hx, hz + 4)) > 1) continue; hP.push([hx, hz]); const wH = house(g, vb, hx, hz, R, pick, false, false, false); if (wH !== 0) { fldOff(hx, hz, s); koiAt(hx, hz, 0.34); niwaAt(hx, hz, onRoad, cvU, wH); } for (let t = 0; t < 2; t++) treeR(g, vb, hx + (rnd() - 0.5) * 14, hz + s * (6 + rnd() * 6), R, pick, R.region === 'hokkaido' ? undefined : rnd() < 0.5 ? 'cedar' : undefined); }
            srnd = sv; }
          if (hataQ && row && !tun && !brg && kind === 'field' && (hataK || Math.abs(GH(cx, zB) - GH(cx, zA)) < 5) && row[(rightS ? 4 : 1) + (b0 < 26 ? 0 : b0 < 72 ? 1 : 2)] === 2 && !(b0 < 26 && upS0 > 3.2)) { chaS.push([b0, b1]); continue; } // v15.78f422 北海道の畑は、あとで（下の HATA.plant）
          const allowTerr = row && !snowF && R.region !== 'hokkaido' /* v15.78f275 北海道に曲線の棚田はない */ && (kind === 'paddy' ? absDz > 2.5 : dzSlp > 2.5 && (R.region === 'south' || R.region === 'mild')); // v15.78f93 棚田（姨捨など）は維持し、北海道・雪国の傾斜畑や下り斜面には段々箱を置かない
          const tCol = snowF ? ['#f2f6fa', '#eaeff6'] : kind === 'paddy' ? (SEASON_LAND[SEASON].rc || (SEASON === 'autumn' ? RIDE_COL.cut : RIDE_COL.paddy)) : SEASON_LAND[SEASON].field;
          if (row && b0 < 26 && upS0 > 3.2) { const nTr = allowTerr && upS0 <= 4.6 ? terr(zA, dz, kind === 'field', null, tCol, b0) : 0; if (!nTr) cutSlope({ g, vb, box, R, x0, cx, zA, zB, dz, s, i, row, kind, upS: upS0, GH, sOf, top: topG(s), onRoad, pick, fldB, crX: isCross && (crLen[s] || 0) > 3 ? [crx, crLen[s] + 3, zc] : null }); continue; } // v15.78f90 田畑の100m区画でも線路わきが急な切り通し（棚田が置けない急斜面）なら法枠・竹やぶ・くず・茂みで覆う
          if (kind === 'paddy' && !snowF) { if (absDz > 2.5 || dxSlp > 1.5) { if (allowTerr) terr(zA, dz, false, null, tCol, b0); continue; } }
          else if (absDz > (snowF ? 0.9 : 1.5) || dxSlp > (snowF ? 0.9 : 1.2)) { if (allowTerr && absDz > 2.5) terr(zA, dz, true, null, tCol, b0); else if (kind === 'field' && !snowF) for (let q = 0; q < 2; q++) if (rnd() < 0.5) treeR(g, vb, x0 + 4 + rnd() * (RIDE_CH - 8), zA + s * (4 + rnd() * (dz - 8)), R, pick, 'bush'); continue; }
          if (TAH && kind === 'paddy' && !snowF && row && !R.show) { // v15.78f281 田の形：区画をまたいで続く、斜めの細長い田と、谷の不ぞろいな田（ride_ta.js）
            const dr = R.dir || 1, sd = s * dr, j0 = b0 < 26 ? 0 : b0 < 72 ? 1 : 2, SL = SEASON_LAND[SEASON], gy = gSide.position.y, pdy = (q, j) => !!q && q[7] !== 1 && q[7] !== 2 && j >= 0 && j < 3 && LKIND[q[(s === dr ? 4 : 1) + j]] === 'paddy';
            const o = tahO[s] || (tahO[s] = { sd, big: R.region === 'hokkaido', grid: (q) => { let n = 0; for (let k = -3; k <= 3; k++) { const w = landRowAt(R, q + k * 100) || row; if ((Math.max(w[8], w[10]) - 3) * 20 < 25) n++; } return n > 2 ? 0.8 : 0.22; } /* v15.78f447 田の並び方は、田のまとまりの7か所の土地で決める（50mの区画ごとに決めていて、となりの区画と田の形がちがい、色がまっすぐ切りかわった：日田） */, H: (q, d) => GH(R.uDep + q * dr, zc + s * d), memo: new Map() });
            const dA = Math.abs(zA - zc), dB = Math.abs(zB - zc); let subs = [[dA, dB]]; for (const [on, zz, ww] of [[realRoad, zc + s * (rdLo + rdHi) / 2, rW + 1.8 + rdHi - rdLo], [realRail, zO, oW + 1.8], [realHwy, zH, hW + 2.2], ...hsL.map(([z, w]) => [true, z, w + 0.6])]) if (on) { const c = Math.abs(zz - zc), r0 = c - ww / 2, r1 = c + ww / 2, nx = []; for (const [a, b] of subs) { if (b <= r0 || a >= r1) nx.push([a, b]); else { if (r0 - a >= 1.8) nx.push([a, r0]); if (b - r1 >= 1.8) nx.push([r1, b]); } } subs = nx; }
            const cL = isCross ? (crLen[s] || 0) + 0.5 : 0; if (cL > 0.5) subs = subs.flatMap(([a, b]) => cL > a + 1 && cL < b - 1 ? [[a, cL], [cL, b]] : [[a, b]]);
            const TY = -1.15; /* v15.78f290 地面から田までの高さ（前は -1.07。線路ぎわの土手がどこも高く厚かった） */
            const hutL = [], rowL = [] /* v15.78f426 株の列を立てる田 */, rowQ = Q() && !LIGHT() && !R.show && b0 < 26 && SEASON !== 'winter' && TAH.rows, rE0 = riceE.length, XZ = (q, d) => cvU(R.uDep + q * dr, zc + s * d), BG = new Map(), rb = TAH.bag(), azC = new T.Color(SEASON === 'winter' ? '#9a8f70' : SEASON === 'spring' ? '#637843' : grassHex(R, '#728a4a')), sm = [pdy(landRowAt(R, sOf(cx - RIDE_CH)), j0), pdy(landRowAt(R, sOf(cx + RIDE_CH)), j0)];
            for (const p of plotL) for (const e of [p[2], p[3]]) subs = subs.flatMap(([a, b]) => e > a + 0.6 && e < b - 0.6 ? [[a, e], [e, b]] : [[a, b]]);
            const plX = plotL.length ? (o) => { let r = o; for (const p of plotL) for (const e of [p[0], p[1]]) r = r.flatMap(([x, w, c]) => e > x + 0.6 && e < x + w - 0.6 ? [[x, e - x, c], [e, x + w - e, c]] : [[x, w, c]]); return r; } : (o) => o, onPX = (x) => plotL.some((p) => Math.abs(x - p[0]) < 0.01 || Math.abs(x - p[1]) < 0.01), onPD = (d) => plotL.some((p) => Math.abs(d - p[2]) < 0.01 || Math.abs(d - p[3]) < 0.01);
            for (const [a, b] of subs) for (const [xq, wq, xCut] of plX(crPart(x0, RIDE_CH, Math.min(zc + s * a, zc + s * b), Math.max(zc + s * a, zc + s * b)))) { const e0 = [xq, (xq <= x0 + 0.01 && sm[0]) || (onPX(xq) && !inPlot(xq - 0.05, (a + b) / 2)) ? 8 : 9], e1 = [xq + wq, (xq + wq >= x0 + RIDE_CH - 0.01 && sm[1]) || (onPX(xq + wq) && !inPlot(xq + wq + 0.05, (a + b) / 2)) ? 8 : 9], [q0, q1] = dr > 0 ? [e0, e1] : [e1, e0];
              const tg = (d, j) => (Math.abs(d - (j < j0 ? dA : dB)) < 0.01 && pdy(row, j)) || (cL > 0.5 && Math.abs(d - cL) < 0.01) || (onPD(d) && !inPlot(xq + wq / 2, d + (Math.abs(d - a) < 0.01 ? -0.05 : 0.05))) ? 8 : 9;
              for (const c of TAH.cells(o, [sOf(q0[0]), sOf(q1[0]), a, b, q0[1], q1[1], tg(a, j0 - 1), tg(b, j0 + 1)])) { { const P = c.P, n = P.length, qm = [Math.round(sOf(x0)), Math.round(sOf(x0 + RIDE_CH))]; for (let k = 0; k < n; k++) { const p = P[k], e = P[(k + 1) % n]; if (p[2] !== 8) continue; if (Math.abs(p[0] - e[0]) < 0.02 && qm.some((q) => Math.abs(q - p[0]) < 0.6)) tahE.push([0, p[0], Math.min(p[1], e[1]), Math.max(p[1], e[1]), c.l.f]); else if (Math.abs(p[1] - e[1]) < 0.02 && (Math.abs(p[1] - dA) < 0.02 || Math.abs(p[1] - dB) < 0.02)) tahE.push([1, Math.round(p[1] * 10) / 10, Math.min(p[0], e[0]), Math.max(p[0], e[0]), c.l.f, Math.abs(p[1] - dA) < 0.02 ? 1 : -1]); } } const l = c.l, h = (n) => TAH.hs(l.a0 + c.B.k * 7.1, l.b0 + sd * 3.3, n), ct = h(1) < SL.cut, pk = (A) => A[Math.floor(h(2) * A.length)], sp = SEASON === 'spring' && !ct;
                const rg = sp && MIZU && R.region !== 'hokkaido' && R.region !== 'snow' && (SNOW_LAT || 36) < 37.6 && h(8) < 0.03 + 0.16 * smo((nz2(sOf(cx) / 700 + 3, s * 4.7) - 0.45) / 0.25); /* v15.78f296 れんげ畑：すきこむ前の田（手本は1967年5月の東武日光線の車窓写真） */
                const bw = sp && !rg && MIZU && Q() && !LIGHT() && h(9) < 0.17; /* v15.78f297 植える前の、水だけの田 */
                const okT = ct && SEASON === 'winter' && h(17) < 0.24 /* v15.78f446 起こした田は、株の列のない土に */, mt = (okT ? M.soil : ct ? M.stub : rg ? M.renge || (M.renge = MIZU.renge(M.terr.map, NTU)) : bw ? M.paddyB || (M.paddyB = seedling(wetMat('#5f5240', 0.14, 9, '0.50, 0.58, 0.62', '0.24, 0.32, 0.42'), 1)) : sp ? M.paddyW || (M.paddyW = seedling(wetMat('#5c5a48', 0.14, 9, '0.50, 0.58, 0.62', '0.22, 0.33, 0.46'))) : M.rice) || M.soil, col = rg ? new T.Color().setScalar(0.86 + h(3) * 0.28) : new T.Color(SL.rc && !ct ? pk(SL.rc) : ct ? pk(SEASON === 'winter' ? (okT ? WCUT.t : WCUT.k) : RIDE_COL.cut) : pk(RIDE_COL.paddy)).multiplyScalar(0.8 + h(3) * 0.3); if (!BG.has(mt)) BG.set(mt, TAH.bag());
                if (c.thin) { TAH.plate(rb, c, XZ, TY - gy + (sp ? 0.29 : 0.22), azC); for (const L of TAH.lines(o, c)) TAH.ridge(rb, L, XZ, TY - gy + (sp ? 0.33 : 0.26), azC); continue; } /* 細い切れはしは草の土手に */ const yP = TY - gy + (sp ? 0.16 : 0.1); TAH.plate(BG.get(mt), c, XZ, yP, col, ct);
                for (const L of TAH.lines(o, c)) { const lw = L.t < 9 ? 0.07 : 0; /* 田の間のあぜは、外まわりより低く細く */ const nr = !lw && b0 < 26 && dA < 9 && (L[0][1] + L[L.length - 1][1]) / 2 < dA + 2; /* 線路ぎわの土手 */ TAH.ridge(rb, L, XZ, TY - gy + (sp ? 0.35 : 0.29) - lw, azC, lw ? 0.78 : 1, nr ? 2 : 1); if (hutM && !nr && c.A > 110) hutL.push([L, c, TY - gy + (sp ? 0.35 : 0.29) - lw]);
                  if (Q() && !LIGHT() && M.trees.turf) for (let k = 1; k < L.length; k++) { const p = L[k - 1], q = L[k], [xa, za] = XZ(p[0], p[1]), [xb, zb] = XZ(q[0], q[1]), ln = Math.hypot(xb - xa, zb - za), L2 = Math.round(ln * 2) / 2; if (L2 < 2 || Math.abs((za + zb) / 2 - zc) > 46) continue; const f = new T.Mesh(azeTuft(L2), azeTM(M)); f.position.set((xa + xb) / 2, TY + 0.26 - gy - lw + (p[2] + q[2]) / 2, (za + zb) / 2); f.scale.set(ln / L2, lw ? 0.75 : nr ? 0.8 + 0.8 * TAH.hs(Math.round(p[0]), 3, 1) : 1, lw ? 0.72 : 1); f.rotation.order = 'YXZ'; f.rotation.y = -Math.atan2(zb - za, xb - xa); f.rotation.z = Math.atan2(q[2] - p[2], ln); f.userData.col = `#${azC.clone().multiplyScalar(1.08).getHexString()}`; f.userData.noLift = true; f.receiveShadow = true; g.add(f);
                    if (nr) { const w = new T.Mesh(azeToe(L2, Math.floor(Math.abs(p[0]) / 7) % 5), azeTM(M)); w.position.set((xa + xb) / 2, -1.06 - gy + (o.H(p[0], 4.6) + o.H(q[0], 4.6)) / 2, (za + zb) / 2 - s * 0.82); w.scale.set(ln / L2, 1, 1); w.rotation.order = 'YXZ'; w.rotation.y = f.rotation.y; w.rotation.z = f.rotation.z; w.userData.col = f.userData.col; w.userData.noLift = true; w.receiveShadow = true; g.add(w); } } }
                if (bw && TAUE && !R.show && (l.a1 - l.a0) * (l.b1 - l.b0) > 150 && h(10) < 0.62 && l.f.d < 78) { const f = l.f, B = c.B, al = h(11) < 0.5 ? 1 : 0, nP = 2 + Math.floor(h(12) * 3), ex = [al ? B.c : -B.s, al ? B.s : B.c], ey = [al ? -B.s : B.c, al ? B.c : B.s], sd2 = h(13) < 0.5 ? 1 : -1, inL = (q, d, m) => { const [a, b] = TAH.inv(l, q, d); return a > l.a0 + m && a < l.a1 - m && b > l.b0 + m && b < l.b1 - m; }, inP = (q, d) => { let r = false; const P = c.P; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > d) !== (P[j][1] > d) && q < (P[j][0] - P[i][0]) * (d - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; }; /* 田は50mの区画と帯で切り分けて描くので、その切れはしの中に入る人だけを置く（二重に立ったり、となりの田の高さで沈んだりしない） */
                  const put2 = (kind, q, d, rot, sc) => { const [x, z] = XZ(q, d), y = yP + TAH.pl(f, q, d), m = new T.Mesh(TAUE.geo(kind), TAUE.mat()); m.position.set(x, y, z); m.rotation.y = rot; m.scale.setScalar(sc); m.castShadow = true; m.userData.keep = true; m.userData.noLift = true; m.updateMatrix(); g.add(m); if (MIZU) MIZU.fig({ g, m: m.matrix.clone(), geo: m.geometry }); };
                  let far = 0; for (let t = 1; t < 30; t += 0.7) if (inL(f.q + ey[0] * t * sd2, f.d + ey[1] * t * sd2, 1.3)) far = t; const [xa, za] = XZ(f.q, f.d), [xb, zb] = XZ(f.q + ey[0] * sd2, f.d + ey[1] * sd2), rot = -Math.atan2(zb - za, xb - xa); /* 田のはしを向いて、横にならぶ */
                  for (let k = 0; k < nP; k++) { const o = (k - (nP - 1) / 2) * (1.7 + h(14) * 0.8) + (h(20 + k) - 0.5) * 1.5, w = far - 0.4 - h(30 + k) * 2.3, q = f.q + ex[0] * o + ey[0] * sd2 * w, d = f.d + ex[1] * o + ey[1] * sd2 * w; if (inL(q, d, 0.7) && inP(q, d)) put2(Math.floor(h(40 + k) * 5 + (h(50 + k) < 0.06 ? 9 : 0)) > 8 ? 5 : Math.floor(h(40 + k) * 5), q, d, rot + (h(60 + k) - 0.5) * 1.5, 0.91 + h(70 + k) * 0.16); }
                  for (let k = 0; k < 9; k++) { const q = f.q + ex[0] * (h(80 + k) - 0.5) * 11 + ey[0] * sd2 * (far - 2.5 - h(90 + k) * 6), d = f.d + ex[1] * (h(80 + k) - 0.5) * 11 + ey[1] * sd2 * (far - 2.5 - h(90 + k) * 6); if (inL(q, d, 0.8) && inP(q, d)) { const [x, z] = XZ(q, d), m = new T.Mesh(TAUE.geo('nae'), TAUE.mat()); m.position.set(x, yP + TAH.pl(f, q, d), z); m.rotation.y = h(100 + k) * 6; m.userData.keep = true; m.userData.noLift = true; g.add(m); } } }
                const us = c.P.map((p) => R.uDep + p[0] * dr), ds = c.P.map((p) => zc + s * p[1]); fldB.push([Math.min(...us), Math.max(...us), Math.min(...ds), Math.max(...ds)]);
                if (rowQ && (!sp || rg) && Math.min(...ds.map((z) => Math.abs(z - zc))) < 26) rowL.push([c, yP, col, ct, rg]); if (!ct && !sp && SEASON !== 'winter' && b0 < 72) { const f = l.f; riceE.push({ pts: TAH.plants(c, dA > 8 ? near0 * s - zc * s : dA).filter((p) => !rowQ || p[1] > 26).map(([q, d, r, w, hh, v]) => [R.uDep + q * dr, zc + s * d, r * dr * s, w, hh, v]), xc: R.uDep + f.q * dr, zt: zc + s * f.d, slpX: f.gq * dr, slpZ: f.gd * s, gy, y: yP + f.h, col: `#${col.getHexString()}` }); }
                if (ct && SEASON === 'autumn' && b0 < 72 && c.A > 200 && h(4) < ((SNOW_LON || 135) < 132.1 ? 0.55 : 0.65) /* v15.78f428 九州は、地面に広げて干す事も多く、はざ掛けは少なめ */) { let q = 0, d = 0; for (const p of c.P) { q += p[0] / c.P.length; d += p[1] / c.P.length; } hasaPut((m) => g.add(m), R.uDep + q * dr, -1.0, zc + s * d, Math.abs(c.B.s) > 0.7 ? Math.max(6, (l.b1 - l.b0) * 0.62) : Math.min(14, Math.max(6, (l.a1 - l.a0) * 0.3)), Math.floor(h(5) * 3), -(c.B.th - (Math.abs(c.B.s) > 0.7 ? Math.PI / 2 : 0)) * dr * s); } } }
            if (hutM) { const hq = (hutM.position.x - R.uDep) * dr, hd = Math.abs(hutM.position.z - zc); let bs = null; for (const [L, c, y0] of hutL) for (let k = 1; k < L.length; k++) { const p = L[k - 1], q = L[k], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 7) continue; const tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l, t = Math.max(3.4, Math.min(l - 3.4, (hq - p[0]) * tx + (hd - p[1]) * ty)), x = p[0] + tx * t, y = p[1] + ty * t, e = Math.hypot(x - hq, y - hd); if (!bs || e < bs[0]) bs = [e, x, y, tx, ty, c, y0 + p[2] + (q[2] - p[2]) * t / l]; }
              const ds = bs && bs[0] < 22 ? KOYA_DAI(TAH, rb, hutM, bs, XZ, azC) : null; if (ds) { hutM.userData.lx = R.uDep + ds[0] * dr; hutM.userData.lz = zc + s * ds[1]; const r2 = ds[2] * ds[2]; for (let k = rE0; k < riceE.length; k++) riceE[k].pts = riceE[k].pts.filter((p) => (p[0] - hutM.userData.lx) ** 2 + (p[1] - hutM.userData.lz) ** 2 > r2); } }
            if (rowL.length) { const lx = hutM && hutM.userData.lx, lz = hutM && hutM.userData.lz, skip = hutM ? (q, d) => (R.uDep + q * dr - lx) ** 2 + (zc + s * d - lz) ** 2 < 14 : null, bR = TAH.bag(), bK = TAH.bag(), bG = TAH.bag(); for (const [c, y, cl, ct, rg] of rowL) for (const cross of ct || rg ? [0] : [0, 1] /* v15.78f428 列の向きに見ると、葉の帯が細い板に見えたので、横向きの帯もまぜる（高岡） */) TAH.rows(rg ? bG : ct ? bK : bR, c, XZ, y - 0.02, cl.clone().multiplyScalar(ct ? 1.5 : SEASON === 'summer' ? 1.14 : 1.10), rg ? { lim: 26, half: 14, h0: 0.24, h1: 0.12, seg: 0.25, jit: 0.24, mar: 0.12, uw: 1.6, skip } : ct ? { lim: 20, half: 13, h0: 0.15, h1: 0.10, seg: 0.36, amp: 0.06, mar: 0.3, turn: 1, uw: 2.88, skip } : { cross, lim: cross ? 17 : 26, half: SEASON === 'summer' ? 13 : 15, h0: SEASON === 'summer' ? 0.58 : 0.36, h1: SEASON === 'summer' ? 0.16 : 0.13, br: SEASON === 'summer' ? 0.3 : 0.05, seg: 0.25, jit: SEASON === 'summer' ? 0.10 : 0.11, mar: SEASON === 'summer' ? 0.24 : 0.34, uw: SEASON === 'summer' ? 2.6 : 1.7, skip });
              for (const [bg, mt] of [[bR, M.ineF && M.ineF.se === SEASON ? M.ineF.m : (M.ineF = { se: SEASON, m: ineMat() }).m], [bK, M.kiri || (M.kiri = kiriMat())], [bG, M.rengeH || (M.rengeH = rengeHMat())]]) if (bg.I.length) { const m = new T.Mesh(TAH.geo(bg), mt); m.userData.noLift = true; m.userData.keep = true; m.receiveShadow = true; g.add(m); } }
            for (const [mt, bg] of [...BG, [M.terr, rb]]) if (bg.I.length) { const m = new T.Mesh(TAH.geo(bg), mt); m.userData.noLift = true; m.receiveShadow = true; m.userData.ta = 1; g.add(m); }
            continue; }
          const n = 2 + Math.floor(rnd() * 2), wseg = RIDE_CH / n;
          for (let k = 0; k < n; k++) { const xa = x0 + k * wseg, xc = xa + wseg / 2, SL = SEASON_LAND[SEASON], cut = rnd() < SL.cut, snowP = snowF;
            const col = snowP ? pick(['#f2f6fa', '#eaeff6', '#f6f9fc']) : kind === 'field' ? pick(RIDE_COL.soil) : SL.rc && !cut ? pick(SL.rc) : cut ? pick(RIDE_COL.cut) : pick(RIDE_COL.paddy);
            const cropC = pick(['#5f8a45', '#7a9a50', '#4f7a48']), drawnZ = [], azG = SEASON === 'winter' ? '#9a8f70' : SEASON === 'spring' ? pick(['#5f7440', '#667a46', '#586c3a']) : grassHex(R, pick(['#728a4a', '#7c8f50', '#6a8246']));
            { const nz = Math.max(1, Math.ceil(dz / 16)); for (let j = 0; j < nz; j++) { const za0 = zA + s * dz * j / nz, zb0 = zA + s * dz * (j + 1) / nz;
              let subs = [[Math.min(za0, zb0), Math.max(za0, zb0)]];
              for (const [on, zz, ww] of [[realRoad, zc + s * (rdLo + rdHi) / 2, rW + 1.8 + rdHi - rdLo], [realRail, zO, oW + 1.8], [realHwy, zH, hW + 2.2], ...hsL.map(([z, w]) => [true, z, w + 0.6])]) if (on) {
                const r0 = zz - ww * 0.5, r1 = zz + ww * 0.5, nxS = [];
                for (const [a, b] of subs) { if (b <= r0 || a >= r1) nxS.push([a, b]); else { if (r0 - a >= 1.8) nxS.push([a, r0]); if (b - r1 >= 1.8) nxS.push([r1, b]); } }
                subs = nxS;
              }
              for (const [zLo, zHi] of subs) { const za2 = s > 0 ? zLo : zHi, zb2 = s > 0 ? zHi : zLo, dSub = zHi - zLo, zt = (zLo + zHi) * 0.5; // v15.78f15 田は16mごとの板に分け、下へ厚くして段の田に // v15.78f92 道の帯にかかる田は道の肩で切ってあぜで縁取る
                if (dSub < 1.8) continue;
                for (const [xa, wseg, xCut] of crPart(k * RIDE_CH / n + x0, RIDE_CH / n, zLo, zHi)) { const xc = xa + wseg / 2;
                const hAA = GH(xa + 1, za2), hBA = GH(xa + wseg - 1, za2), hAB = GH(xa + 1, zb2), hBB = GH(xa + wseg - 1, zb2), hCC = GH(xc, zt);
                const hMin = Math.min(hAA, hBA, hAB, hBB, hCC), hMax = Math.max(hAA, hBA, hAB, hBB, hCC), hAvg = (hAA + hBA + hAB + hBB) * 0.25;
                if (kind === 'paddy' && !snowP) { if (Math.abs(GH(xc, za2) - GH(xc, zb2)) > 1.25 || Math.abs(GH(xa + 1, zt) - GH(xa + wseg - 1, zt)) > 1.45) continue; }
                else if (snowP) { if (hMax - hMin > 0.55 || Math.abs(hCC - hAvg) > 0.15) continue; }
                else if (hMax - hMin > 0.72 || Math.abs(hCC - hAvg) > 0.18 || (b0 === 0 && Math.abs(GH(xc, za2 + s * Math.min(10, dSub)) - GH(xc, za2)) > 0.4)) continue; // v15.78f93 松前線の残りの横棒・江差線の雪厚板の段差浮きを止める
                if (!snowP && row && !R.show && [[xa - 4, za2, hAA], [xa + wseg + 4, za2, hBA], [xa - 4, zb2, hAB], [xa + wseg + 4, zb2, hBB], [xc, za2 - s * 4, (hAA + hBA) / 2], [xc, zb2 + s * 4, (hAB + hBB) / 2]].some(([x, z, h]) => GH(x, z) < h - 0.9)) continue; /* v15.78f136 すぐ外で地面が落ちる所（川岸・道の土手）には田畑の板を置かない（厚い板のふちが茶色い壁に見えた：磐城塙） */
                const sink = kind === 'paddy' && !snowP ? 0.015 : Math.max(0, hCC - Math.min(0.5 * (hAA + hBB), 0.5 * (hBA + hAB), 0.5 * (hAA + hBA), 0.5 * (hAB + hBB))) + 0.025;
                const slpZ = (GH(xc, zb2) - GH(xc, za2)) / (zb2 - za2), slpX = (GH(xa + wseg - 1, zt) - GH(xa + 1, zt)) / (wseg - 2), rz = -Math.atan(slpZ), rx = Math.atan(slpX);
                let rise = 0; if (kind === 'paddy' && !snowP) { for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) { const px = xa + 0.6 + (wseg - 1.2) * a / 4, pz = zLo + 0.3 + (dSub - 0.6) * b / 4; rise = Math.max(rise, GH(px, pz) - hCC - (px - xc) * slpX - (pz - zt) * slpZ); } if (rise > 0.6) continue; rise += SEASON === 'spring' && !cut ? 0.2 : rise > 0 ? 0.05 : 0; } // v15.78f123 地面のふくらみが田の面から草の島になって出ないよう、いちばん高い所まで田を上げる
                const c0 = g.children.length, yPad = (snowP ? -3.076 : -3.068) - sink;
                const pm = vbS(snowP ? wseg + 0.06 : wseg - 0.4, 2.0, snowP ? dSub + 0.06 : Math.max(0.8, dSub - 0.4), xc, yPad, zt, col); if (snowP) pm.material = M.snow || M.vc; if (kind === 'paddy' && !snowP) { pm.material = (cut ? M.stub : SEASON === 'spring' ? (M.paddyW || (M.paddyW = seedling(wetMat('#5c5a48', 0.14, 9, '0.50, 0.58, 0.62', '0.22, 0.33, 0.46')))) : M.rice) || pm.material; if (SEASON === 'spring' && !cut) pm.position.y -= 0.1; pm.userData.col = `#${new T.Color(col).multiplyScalar(0.76 + rnd() * 0.38).getHexString()}`; } /* v15.78f92/f96 田の面を畦より少し沈めて1枚ごとの色幅を広げる */
                const azC = snowP ? '#dce4ec' : SEASON === 'winter' ? '#867b5e' : '#57623c', yAz = (snowP ? -3.052 : -3.026) - sink, aze = (len, x, z, alongZ) => { const L2 = Math.max(1, Math.round(len * 2) / 2), m = new T.Mesh(azeGeo(L2), snowP ? M.snow || M.vc : M.terr); m.scale.x = len / L2; m.position.set(x, (snowP ? -0.99 : -0.84) - sink, z); if (alongZ) { m.rotation.order = 'XZY'; m.rotation.y = Math.PI / 2; } m.userData.col = snowP ? azC : azG; m.receiveShadow = true; g.add(m); if (!snowP && Q() && !LIGHT() && M.trees.turf && Math.abs(z - zc) < 46 && L2 >= 2) { const f = new T.Mesh(azeTuft(L2), azeTM(M)); f.scale.x = m.scale.x; f.position.copy(m.position); f.rotation.order = m.rotation.order; f.rotation.y = m.rotation.y; f.userData.col = `#${new T.Color(azG).multiplyScalar(1.08).getHexString()}`; f.receiveShadow = true; g.add(f); } }; // v15.78f123 あぜは草のはえた土手の形（緑の角材に見えた）
                aze(dSub - 0.8, xa + 0.25, zt, true); /* 先が手前のあぜの横から突き出ないよう、中に納める */ aze(wseg + 0.1, xc, za2 + s * 0.2); if (Math.abs(zb2 - zb0) > 0.25 || j === nz - 1) aze(wseg + 0.1, xc, zb2 - s * 0.2);
                if (j && !xCut && Math.abs(za2 - za0) < 0.25 && kind === 'paddy' && !snowP && b0 >= 26 && k === 0 && rnd() < 0.34) { for (const [w2, h2, c2] of [[RIDE_CH - 1, 2.03, '#9c998f'], [RIDE_CH - 1.2, 2.01, '#3d5560']]) vb(w2, h2, w2 === RIDE_CH - 1 ? 0.9 : 0.5, cx, yAz, za2 + s * 0.65, c2); } /* v15.78f71 ときどき畦ぞいにコンクリートの用水路 */
                for (let q = c0; q < g.children.length; q++) { const o = g.children[q]; o.rotation.x = rz; o.rotation.z = rx; o.position.y += (o.position.x - xc) * slpX + (o.position.z - zt) * slpZ + rise; o.userData.lx = xc; o.userData.lz = zt; } // v15.78f93 畦と田面を同じ基準点で傾け持ち上げる
                if (kind === 'paddy' && !snowP && !cut && SEASON !== 'spring' && SEASON !== 'winter' && b0 < 72) riceE.push({ xa: xa + 0.7, xb: xa + wseg - 0.7, z0: za2 + s * 0.55, z1: zb2 - s * 0.55, s, xc, zt, slpX, slpZ, gy: gSide.position.y, y: yPad + 2 + rise + hCC /* v15.78f154 田の板は後で地面の高さへ持ち上がる。株も同じだけ（低い田で株が宙に浮き、道の上に生えて見えた：信太山） */, col: pm.userData.col });
                drawnZ.push([zLo, zHi, rx, sink - rise]); fldB.push([xa, xa + wseg, zLo, zHi]); } } } }
            if (kind === 'field' && !snowP && SEASON !== 'winter') for (let q = 1; q < 8; q++) { const zc2 = zA + s * dz * q / 8, hit = drawnZ.find(([a, b]) => zc2 >= a + 0.6 && zc2 <= b - 0.6); if (!hit || Math.abs(GH(xc, zc2 + 1) - GH(xc, zc2 - 1)) >= 0.25) continue; for (const [xq, wq] of crPart(xa, wseg, zc2, zc2)) { const xc = xq + wq / 2, cl2 = Math.max(1, Math.round((wq - 1.5) * 2) / 2), cr = new T.Mesh(azeGeo(cl2), M.hedge || M.vc); cr.scale.set(1, 0.42, 0.42); cr.position.set(xc, -0.8 - hit[3], zc2); cr.userData.col = cropC; cr.receiveShadow = true; g.add(cr); cr.rotation.z = hit[2]; cr.userData.lx = xc; cr.userData.lz = zc2; } } /* v15.78f66 畑の作物の列は低く幅のあるうね（描いた平らな区画だけ） */
            else if (cut && SEASON === 'autumn' && b0 < 72 && rnd() < 0.55) { const hz = zA + s * (2 + rnd() * (dz - 4)), hl = Math.min(wseg - 3, 8 + rnd() * 8), hx = xa + wseg / 2; // はざ掛け
              hasaPut((o) => g.add(o), hx, -1.0, hz, hl, Math.floor(Math.abs(hx * 7.3 + hz)) % 3, 0); } /* v15.78f123 はざ掛けは、稲束を竿の両がわへ割って掛けた絵に（黄色い板が並んで見えた） */
          }
        } else if (kind === 'village' || kind === 'town') {
          if (b0 < 26 && upS0 > (kind === 'town' ? 4.2 : 3.2)) cutSlope({ g, vb, box, R, x0, cx, zA, zB, dz, s, i, row, kind, upS: upS0, GH, sOf, top: topG(s), onRoad, pick, fldB, crX: isCross && (crLen[s] || 0) > 3 ? [crx, crLen[s] + 3, zc] : null }); // v15.78f90 村・町の帯の切り通し斜面も法枠・竹やぶ・くず・季節の茂みで覆う
          // v15.74z14 家は道にそって並ぶ（町は軒をつらね、村はまばら）。道ばたに電柱
          const city = R.urban > 0.55, dense = kind === 'town', tallP = city ? (b0 < 26 ? 0.06 : b0 < 72 ? 0.2 + (R.urban - 0.55) * 0.5 : 0.3 + (R.urban - 0.55) * 0.6) : 0.12 * Math.max(0, Math.min(1, (R.urban - 0.3) / 0.15)); /* v15.78f143 山里の村に5階建てのビルを立てない（只見線） */
          const wetC = (c, z) => { for (let k = 0; k <= 10; k++) if (wetAt(c - RIDE_CH / 2 + k * 5, z, s)) return true; return false; }; // v15.78f300 村の道と電柱を川の中に作らない（川のまん中に電柱が立っていた：津和野）
          const rwS = dense ? 12 : 16, rwO = (c) => { if (brg || inRiverBrg || !row || R.show) return 0; const w0 = (q) => { const z = zA + s * q; return wetC(c, z); }; if (!w0(2.6)) return 0; for (let q = rwS; q + 9.5 < dz - 4 && q <= rwS * 3; q += rwS) if (!w0(q + 2.6) && !w0(q - 0.4)) return q; return 0; }, rwK = rwO(cx); // v15.78f326 川ぞいの町：川に近い列は作れないので、川に面した最初の列の前へ道をよせる（店が、道のない土の岸にじかに立っていた：日田）
          const roadZ = zA + s * (2.6 + rwK), own = !brg && !inRiverBrg && !(realRoad && (zR - zA) * s >= -4 && (zR - (dense ? Math.min(zB * s, (roadZ + s * 11) * s) * s : zB)) * s <= 4) /* v15.78f145 地図の道が家並みの裏にある町でも、店の前に道を（店が草地にじかに立っていた：二名） */ && !(b0 < 26 && upS0 > 3.8) && !wetC(cx, roadZ);
          // v15.78f425 線路より低い町：土手のすその坂に道がかかり、傾きが大きすぎて道が消え、店が荒れ地にじかに立っていた（甲府・飯田）。道と家並みを、すその先の平らな所へ 1.5m か 3m 寄せる
          const dlE = (c) => { if (!dense || !row || R.show || rwK) return 0; const q = landRowAt(R, sOf(c)); if (!q || q[7] === 1 || q[7] === 2 || q[rightS ? 4 : 1] !== 7) return -1; const mp = R._dlt || (R._dlt = new Map()), ky = s + ':' + Math.round(c); if (mp.has(ky)) return mp.get(ky); let r = 3; for (const e of [0, 1.5]) { let m = 0; for (const x of [-20, -10, 0, 10, 20]) { const z = zA + s * (2.6 + e); m = Math.max(m, Math.abs(GH(c + x, z - 2.5) - GH(c + x, z + 2.5)) / 5); } if (m < 0.22) { r = e; break; } } mp.set(ky, r); return r; };
          const dlO = (e) => { const c = cx + e * RIDE_CH, q = dlE(c); return q < 0 ? -1 : Math.max(q, dlE(c - RIDE_CH), dlE(c + RIDE_CH)); }, dl = own && b0 < 26 ? Math.max(0, dlO(0)) : 0, dlS = [-1, 1].map((e) => { if (!own || b0 >= 26) return 0; const q = dlO(e); return q < 0 ? dl : Math.min(q, dl); }), rdZ = (x) => { if (!dl) return roadZ; const e = Math.max(0, Math.min(1, (x - x0) / RIDE_CH)), f = e < 0.5 ? (0.5 - e) * 2 : (e - 0.5) * 2, t = Math.max(0, f - 0.4) / 0.6; return roadZ + s * (dl + (dlS[e < 0.5 ? 0 : 1] - dl) * t * t * (3 - 2 * t)); };
          let oDr = 0; const maR = [];
          if (own) {
            const snOw = snowAmt(R, 0) > 0.55, snDo = !!YUKINO && Q() && !LIGHT() && !R.show && snowAmt(R, 0) > 0.72, oPts = []; // v15.78f278 町や村の道も、ふみかためた雪とわだちに
            for (let k = 0; k <= 10; k++) oPts.push([x0 + k * 5, rdZ(x0 + k * 5)]);
            if (!dense && M.lane) { M.lane.userData.gc.value.set(grassHex(R, '#6f7a45')); M.lane.userData.ga.value = SEASON === 'autumn' || SEASON === 'winter' ? 1 : 0; }
            const laneAt = (e) => { const c2 = cx + e * RIDE_CH, q = landRowAt(R, sOf(c2)), k = q ? q[(rightS ? 4 : 1) + (b0 < 26 ? 0 : b0 < 72 ? 1 : 2)] : 0; if (arr || !row || R.show || Math.abs(c2 - R.uDep) < 120 || (R.arriveX != null && s === V && Math.abs(c2 - R.arriveX) < 170)) return true; if (!q || q[7] === 1 || q[7] === 2 || (k !== 7 && k !== 8) || rwO(c2) !== rwK) return false; const r2 = (sideH(c2, s) || {}).road, z2 = r2 ? zc + s * r2.d : 0; return !(r2 && (z2 - zA) * s >= -4 && (z2 - (dense ? Math.min(zB * s, (roadZ + s * 11) * s) * s : zB)) * s <= 4) && !(b0 < 26 && upAt(c2) > 3.8); }; // v15.78f255 となりの区画にも家並みの道が続くか
            const crS = isCross && crR0 && crR0[s] ? crR0[s] : null, crH = crS ? (() => { const Pz = crS[2], d = Math.abs(rdZ(crx) - zc); for (let k = 0; k < Pz.length - 1; k++) { const a = Math.abs(Pz[k][1] - zc), b = Math.abs(Pz[k + 1][1] - zc); if (d >= a && d <= b) return crS[1].ok[k] ? GH(crx, rdZ(crx)) + crS[1].up[k] + (crS[1].up[k + 1] - crS[1].up[k]) * (d - a) / Math.max(0.1, b - a) : null; } return null; })() : null;
            const nrW = dense && row && !R.show && [2, 6, 10, 14, 18].some((q) => [-20, 0, 20].some((e) => wetAt(cx + e, roadZ - s * q, s)));
            // v15.78f339 踏切の道のすぐ先で終わる道は、踏切の道でとめる（12mほどの切れはしが、雪原に浮いた板に見えた：高山）
            const oEnd = [!laneAt(-1), !laneAt(1)]; if (crH != null && oEnd[0] !== oEnd[1]) { if (oEnd[0] && crx - x0 < 24) { while (oPts.length > 2 && oPts[0][0] < crx + 3.5) oPts.shift(); oPts.unshift([crx + 2.1, rdZ(crx + 2.1)]); oEnd[0] = false; } else if (oEnd[1] && x0 + RIDE_CH - crx < 24) { while (oPts.length > 2 && oPts[oPts.length - 1][0] > crx - 3.5) oPts.pop(); oPts.push([crx - 2.1, rdZ(crx - 2.1)]); oEnd[1] = false; } }
            const TGo = !dense && !R.show ? tGA[s] : null /* v15.78f401 「かるく」でも */, dOw = Math.abs(roadZ - zc), overM = (x) => { if (!TGo) return 0; const fu = Math.max(0, Math.min(TGo.nu - 1.001, (x - x0) / RIDE_CH * (TGo.nu - 1))), a = Math.floor(fu), gu = fu - a, Y = (a2, d) => { const D = TGo.DU[a2]; let b = 0; while (b < TGo.nd - 2 && D[b + 1] < d) b++; const f = Math.max(0, Math.min(1, (d - D[b]) / Math.max(0.01, D[b + 1] - D[b]))); return TGo.pos[(a2 * TGo.nd + b) * 3 + 1] * (1 - f) + TGo.pos[(a2 * TGo.nd + b + 1) * 3 + 1] * f; }; let m = 0; const h0 = GH(x, roadZ); for (const o of [-1.8, -0.9, 0, 0.9, 1.8]) m = Math.max(m, Y(a, dOw + o) * (1 - gu) + Y(a + 1, dOw + o) * gu + 1.07 - h0); return Math.min(0.5, m); }; /* v15.78f396 描いた地面の網の目があらく、道より上へ出た所は、その分だけ道を上げる（草が三角に道へささった） */
            const hoso = dense || (!R.show && !snOw && gravP() < 0.1); /* v15.78f425 町の中では、家のまばらな所の道も舗装 */ const orr = roadRibbon({ cv: dense || R.show ? null : cvU /* v15.78f395 曲がった線路ぞいで、区画の境に三角のすき間があいていた */, noSh: crH == null ? null : (u) => Math.abs(u - crx) < 7.6 /* 踏切の道の上に、道ばたの雪や草を出さない */, uOff: ((oPts[0][0] % 3000) + 3000) % 3000, end: oEnd, pile: snDo && !LIGHT() ? M.snow || null : null, endCol: hoso && !snOw ? (SEASON === 'winter' ? '#a39276' : '#a89a78') : null, raise: crH == null && (dense || !TGo) ? null : (x, z) => { const ov = overM(x); if (crH == null) return ov; const e = x < crx ? crx - x0 : x0 + RIDE_CH - crx, q = Math.max(0, 1 - Math.max(0, Math.abs(x - crx) - 2.5) / Math.max(3, Math.min(14, e - 2.5))); const nr = !dense && Math.abs(x - crx) < 5.6; if (nr && !crS.gv && !snOw) return Math.min(Math.max(ov, (crH - GH(x, z)) * q), crH - GH(x, z) - 0.06); /* v15.78f401 舗装の道とは、舗装を上にして交わる（砂利の道が上にかぶさり、舗装がとがって切れて見えた：白馬） */ return Math.max(ov, (crH - GH(x, z)) * q) - (nr ? 0.016 /* v15.78f396 深くくぐらせると、踏切の道の両わきの草が、村の道を帯に切った（時又） */ : 0); /* 砂利の道は、踏切の舗装の下をくぐらせる */ }, g, M, pts: oPts, w: dense ? 5.0 : 3.6, col: snOw ? (dense ? '#959ba2' : '#c4cad1') : (hoso ? '#6e6d68' : '#8a8274'), uvW: snDo ? 1 : 0, matR: snDo ? YUKINO.roadM(dense) : hoso ? (M.asph || M.vc) : (!snOw && (M.lane || M.grv)) || M.vc, /* v15.78f144 村の道は細かい砂利の絵で（無地の板に見えた：早瀬） */ shCol: snDo && M.snow ? '#eef1f5' : snOw ? grassHex(R, '#6f7a45') : `#${new T.Color(bankCol(cx, s, Math.abs(roadZ - zc))).lerp(new T.Color(grassHex(R, '#6f7a45')), 0.3).getHexString()}` /* v15.78f256 まわりの地面の色に近く（舗装のわきに、明るい黄緑の帯がまっすぐ続いた：水上） */, matS: snDo && M.snow ? M.snow : !snOw && M.terr ? M.terr : null /* v15.78f146 道の両わきも草の絵で（無地の黄緑の線に見えた） */, sw: 1.1, GH, gy: gSide.position.y, maxLat: 0.12, maxLon: dense ? 0.22 : 0.3, yOff: 0.03, level: row && !R.show ? (nrW ? 0.6 : 0.3) : 0 /* v15.78f395 村の道も、横に傾いた所や区画の境のふくらみで切れないように */ /* v15.78f326 川岸の坂でも、道は平らにならして土手で受ける（店の前の道が、横の傾きのために取りやめになっていた：日田） */ });  if (orr && Math.abs(roadZ - zc) < 24) ownR.push([Math.abs(roadZ - zc) + dl, dense ? 2.5 : 1.8, orr.up, orr.ok]); // v15.78f92 村・町の道も50mの平たい板ではなく地形に沿うリボンに（能登線・甲などで雪の斜面に黒い板が浮いて見えていた）
            if (oPts.length < 11) { const k0 = Math.round((oPts[1][0] - x0) / 5) - 1, n = oPts.length - 1; orr.ok = Array.from({ length: 10 }, (_, k) => k >= k0 && k < k0 + n && !!orr.ok[k - k0]); orr.up = Array.from({ length: 11 }, (_, k) => orr.up[k - k0] || 0); if (orr.tp) orr.tp = Array.from({ length: 11 }, (_, k) => orr.tp[k - k0] ?? 0); }
            if (orr.drawn && !dense && crS && crS.gv && crH != null && M.lane && !snOw && snowAmt(R, 0) <= 0.12) { /* v15.78f396 砂利道どうしの出会う所：すみを丸く広げ、草の生えない踏みならした土に */
              const px = [], wq = []; for (let k = -12; k <= 12; k++) { const e = Math.abs(k) * 0.55, x = crx + k * 0.55; if (x < x0 + 0.3 || x > x0 + RIDE_CH - 0.3) continue; px.push([x, roadZ]); wq.push(e < 2.0 ? 2.05 : 0.8 + 1.25 * Math.pow(Math.max(0, 1 - (e - 2.0) / 4.4), 2.4)); }
              const qK = (x) => { const e = x < crx ? crx - x0 : x0 + RIDE_CH - crx; return Math.max(0, 1 - Math.max(0, Math.abs(x - crx) - 2.5) / Math.max(3, Math.min(14, e - 2.5))); }; if (px.length > 6) roadRibbon({ cv: cvU, g, M, pts: px, w: 3.6, wf: wq, col: '#8a8274', matR: M.laneX, shCol: null, sw: 0, GH, gy: gSide.position.y, maxLat: 0.6, maxLon: 0.6, yOff: 0.052, level: 0.3, raise: (x, z) => (crH - GH(x, z)) * qK(x) }); }
            if (orr.piles && orr.piles.length) (R._yama = R._yama || []).push(...orr.piles); oDr = orr.drawn; if (orr.drawn && !dense) kadoL({ z: () => roadZ, w: 3.6, ok: orr.ok, up: orr.up, own: true }); if (orr.drawn) fldB.push([x0, x0 + RIDE_CH, Math.min(roadZ, roadZ + s * dl) - (dense ? 1.8 : 1.1), Math.max(roadZ, roadZ + s * dl) + (dense ? 1.8 : 1.1)]); /* v15.78f145 道の上に草や木を置かない */
            const pzOw = roadZ - s * 2.4, pzA = (x) => rdZ(x) - s * 2.4;
            if (dense && orr.drawn && row && !R.show && Math.abs(roadZ - zc) < 110) { // v15.78f326 店の側の側溝と、川の側の柵（白いガードレール・鉄パイプ・低いコンクリート）
              const kG = Math.floor(Math.abs(Math.sin(Math.floor(sOf(cx) / 1500) * 12.9 + s * 3.7) * 43758.5) % 1 * 3), up = orr.up, yS = (k) => GH(x0 + k * 5, rdZ(x0 + k * 5)) + up[k], nearW = (u) => [-5, 0, 5].some((e) => [4, 7, 10, 13, 16].some((q) => wetAt(u + e, roadZ - s * q, s)));
              for (let k = 0; k < 10; k++) { if (!orr.ok[k] || (orr.tp && Math.min(orr.tp[k], orr.tp[k + 1]) < 0.95)) continue; const u = x0 + k * 5 + 2.5; if (isCross && Math.abs(u - crx) < 6.5) continue; const ya = yS(k), yb = yS(k + 1), sl = Math.atan((yb - ya) / 5), y = (ya + yb) / 2 - gSide.position.y - 1.07, put = (w, h, d, dx, dy, z, col, mt) => { const m = vb(w, h, d, u + dx, y + dy + dx * Math.sin(sl), z, col); if (mt) m.material = mt; m.rotation.z = sl; if (dl) m.rotation.y = -Math.atan((rdZ(u + 2.5) - rdZ(u - 2.5)) / 5); m.userData.noLift = true; m.userData.cvS = true; return m; };
                { const zg = rdZ(u) + s * 2.62; put(5.06, 0.3, 0.42, 0, -0.24, zg, snOw ? '#c9d0d7' : '#a5a196', M.conc); if (!LIGHT() && !snOw) for (let j = 0; j < 4; j++) put(0.5, 0.012, 0.26, -1.9 + j * 1.25, 0.062, zg, '#5f5f59'); }
                if (!nearW(u)) continue; const zf = rdZ(u) - s * 2.85; if (kG === 0) { put(5.06, 0.28, 0.05, 0, 0.42, zf, '#e6e6e0'); put(5.06, 0.07, 0.03, 0, 0.53, zf + s * 0.03, '#b9bbb6'); for (const dx of [-1.25, 1.25]) put(0.12, 1.3, 0.12, dx, -0.6, zf - s * 0.09, '#d6d6cf'); }
                else if (kG === 1) { for (const h of [0.45, 0.92]) put(5.06, 0.06, 0.06, 0, h, zf, '#8fa39b'); for (const dx of [-1.25, 1.25]) put(0.08, 1.55, 0.08, dx, -0.6, zf, '#8fa39b'); }
                else { put(5.06, 1.1, 0.2, 0, -0.6, zf, '#aaa69a', M.conc); put(5.06, 0.08, 0.28, 0, 0.5, zf, '#b8b4a8', M.conc); }
                if (snOw) put(5.06, 0.07, kG === 2 ? 0.28 : 0.1, 0, kG === 0 ? 0.7 : kG === 1 ? 0.98 : 0.58, zf, '#f1f5f9'); } }
            if (orr.drawn >= 6 && Math.abs(pzOw - zc) <= 46) {
              const rNx = landRowAt(R, sOf(cx + RIDE_CH)), cNx = rNx ? rNx[(rightS ? 4 : 1) + (b0 < 26 ? 0 : b0 < 72 ? 1 : 2)] : 0;
              const contOw = !!(orr.ok[9] && rNx && rNx[7] !== 1 && rNx[7] !== 2 && (cNx === 7 || cNx === 8) && rwO(cx + RIDE_CH) === rwK && !wetC(cx + RIDE_CH, roadZ) && laneAt(1) && !(R.arriveX != null && s === V && Math.abs(cx + RIDE_CH - R.arriveX) < 120));
              const pls = [];
              for (const fk of [0, 5, 10]) if (orr.ok[Math.min(9, fk)] || (fk > 0 && orr.ok[fk - 1])) if (!inPlot(x0 + fk * 5, Math.abs(pzOw - zc))) pls.push([x0 + (fk === 0 ? 0 : fk === 10 ? (contOw ? RIDE_CH : RIDE_CH - 0.5) : 25), pzA(x0 + fk * 5), fk === 10 && contOw]);
              if (pls.length >= 2) poleWires({ g, vb, poles: pls, GH, gy: gSide.position.y, xfm: true });
              if (R.poolL && pls.length >= 2) for (const [lx, lz, no] of pls) { const q = Math.abs(Math.sin(sOf(lx) * 0.731 + s * 5.3) * 6173.9) % 1; if (no || q > (dense ? 0.62 : 0.34)) continue; const y = GH(lx, lz) - gSide.position.y + 3.35, zL = lz + s * 0.62; /* v15.78f306 電柱の街灯：小さなかさと蛍光灯 */ for (const m of [vb(0.05, 0.05, 0.7, lx, y + 0.12, lz + s * 0.32, '#6d6f70'), vb(0.62, 0.05, 0.26, lx, y + 0.09, zL, '#8a8f90'), box(gSide, 0.54, 0.07, 0.14, lx, y, zL, M.lit)]) m.userData.noLift = true; R.poolL.push({ v: 1, x: lx, y: y - GH(lx, lz) + gSide.position.y, z: zL - s * 0.2, w: 2.2, h: 2.0, a: 0.34, c: '#e9f2e4', hx: lx, hz: lz }, { x: lx, z: zL + s * 0.6, w: 10, d: 8.5, a: 0.42, c: '#e4eed8', hx: lx, hz: lz }); }
            }
          }
          // v15.78f400 となりの区画が田畑や林の時は、庭と生け垣がはみ出さないように、家をさかいから離す（生け垣の内がわに田があった：時又）
          const mura = (e) => { if (dense || !row || R.show) return true; const q = landRowAt(R, sOf(cx + e * RIDE_CH)), k = q ? q[(rightS ? 4 : 1) + (b0 < 26 ? 0 : b0 < 72 ? 1 : 2)] : 7; return k === 7 || k === 8; }, xA0 = mura(-1) ? -1e9 : x0 + 9.2, xB0 = mura(1) ? 1e9 : x0 + RIDE_CH - 9.2;
          if (!(b0 < 26 && upS0 > 4.6)) for (let rz = 9.5 + dl, row2 = 0; rz < dz - 4 + (dl ? 1 : 0) && row2 < (dense ? 4 : 2); rz += dense ? (dl && !row2 ? 12.8 - dl : 12) : 16, row2++) {
            const maH = [];
            let x = x0 + rnd() * (dense ? 2 : 8), pvX = -1e9, pvS = false;
            while (x < x0 + RIDE_CH - 4) { let hX = x + 4.5, cutH = false; if (!dense) { hX = Math.min(xB0, Math.max(xA0, hX, pvS ? pvX + 14.5 : -1e9)); const o = x + 4.5; if (hX !== o && isCross && crLen[s] > 0 && Math.abs(o - crx) > 9 && Math.abs(hX - crx) < 9.1) hX = crx + Math.sign(o - crx) * 9.1; /* 踏切の道のわきには建てられない */ cutH = hX !== o && hX - pvX < 14; } R._lotX = dense ? null : [xA0 - 8.8, xB0 + 8.8]; const sp = dense ? 9 + rnd() * 3 : 13 + rnd() * 16; let ww = 0, hn = 0; const hz = zA + s * (rz + rnd() * (dense ? 0.8 : 3)); const nH = g.children.length; R._gate = null; R._doorX = null; const oR = onRdX(hX, 9); /* v15.78f421 家の前だけの道を見る（道が斜めに通る50mの区画で、家が1軒も建たず、広い空き地になっていた：甲府） */ if (rnd() < (dense ? 0.92 : 0.55) && !oR(hz, 7)) ww = (hn = house(g, vb, hX, hz, R, pick, dense && rnd() < tallP, dense, dense && row2 === 0 && rnd() < (city ? 0.75 : 0.5))) || 0; let dSh = 0, wReal = 0; if (dense && hn !== 0 && Q() && !R.show && g.children.length > nH) { /* v15.78f425 壁の本当の幅を測り、となりの家や、となりの区画の家と重ならないようにずらす。入らなければ建てない（盛岡） */
                let a = 1e9, b = -1e9; for (const o of g.children.slice(nH)) { const q = o.geometry && o.geometry.parameters; if (!q || !q.width || !q.depth || o.rotation.y || q.height * o.scale.y < 1.9 || q.width * o.scale.x < 2.4 || q.depth * o.scale.z < 2.4) continue; const h = q.width * o.scale.x / 2; a = Math.min(a, o.position.x - h); b = Math.max(b, o.position.x + h); }
                if (b > a && b - a < 30) { wReal = b - a; const lo = Math.max(x0 + 0.5, maH.length ? maH[maH.length - 1].r + 0.9 : -1e9), hi = x0 + RIDE_CH - 0.5; if (a < lo) dSh = lo - a; if (b + dSh > hi) dSh = hi - b; if (a + dSh < lo - 0.05) { while (g.children.length > nH) g.remove(g.children[g.children.length - 1]); hn = 0; dSh = 0; } else if (dSh) for (const o of g.children.slice(nH)) { o.position.x += dSh; if (o.userData.lx != null) o.userData.lx += dSh; } a += dSh; b += dSh; R._hR = b; R._hM = (a + b) / 2; } } if ((rwK && own && rz < 9.4 + rwK) || cutH) while (g.children.length > nH) g.remove(g.children[g.children.length - 1]); /* 道より川がわの列はなし */ if (hn !== 0 && !dense) { koiAt(hX, hz, 0.15); if (g.children.length > nH) { fldOff(hX, hz, s); niwaAt(hX, hz, oR, cvU, ww, own && !dense ? { d: Math.abs(roadZ - zc), w: 3.6 } : null, gtL); if (!row2) kadoR(R._gate); } } if (!row2 && R._gate && g.children.length > nH) gtL.push(R._gate); if (g.children.length > nH) { pvS = hX !== x + 4.5; pvX = hX; if (dense && hn !== 0) maH.push(wReal ? { x: R._hM, z: hz, w: wReal, r: R._hR } : { x: hX, z: hz, w: ww || 7, r: hX + (ww || 7) / 2 }); } x += sp + Math.max(0, ww - 10); }
            if (maH.length) maR.push({ z: zA + s * (rz + 0.4), h: maH, ext: row2 === 0 && !oDr, lane: (row2 > 0 && dl < 2) || (own && !oDr && !realRoad) }); }
          if (maR.length && Q() && !LIGHT() && !R.show && Math.abs(zA - zc) < 60) { const sv = srnd, mk = (x, z) => { const q = sideH(x, s), c = q ? clsAt(q, Math.abs(z - zc)) : 7; return (c === 7 || c === 8 || c === 9 || c === 10) && !inWet(x, z); };
            YARD.machi({ g, GH, cvU, s, x0, L: RIDE_CH, zc, rows: maR.filter((r) => Math.abs(r.z - zc) < 78), road: onRdX, ok: mk, top: topG(s), snowy: snowAmt(R, 0) > 0.4, deep: snowAmt(R, 0) > 0.45, city, hedge: R.region !== 'hokkaido', crx: isCross ? crx : null, crL: crLen[s] || 0, seed: Math.round(sOf(cx)), tree: (x, z, a, b) => { if (a > 0.62) return; srnd = Math.floor(a * 1e8) + 1; treeR(g, vb, x, z, R, pick, a < 0.42 ? 'bush' : null); } }); srnd = sv; } // v15.78f421
          R._lotX = null;
          if (!dense) for (let k = 0; k < 3; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (6 + rnd() * (dz - 8)), R, pick); // 屋敷林
        } else if (kind === 'grove') { const stp = row && b0 < 150 ? Math.max(Math.abs(GH(cx, zA + s * 2) - GH(cx, zB - s * 2)), Math.abs(GH(x0 + 3, zm) - GH(x0 + RIDE_CH - 3, zm)) * 1.5) : 0, n = (row ? 2 : 4) + Math.floor(rnd() * 4) + (stp > 6 && b0 >= 26 ? 8 : 0); const upS = row && b0 < 72 ? (b0 < 26 ? upS0 : GH(cx, zB - s * 2) - GH(cx, zA + s * 2)) : 0; if (b0 < 26 && upS > 2.8) { cutSlope({ g, vb, box, R, x0, cx, zA, zB, dz, s, i, row, kind, upS, GH, sOf, top: topG(s), onRoad, pick, fldB, crX: isCross && (crLen[s] || 0) > 3 ? [crx, crLen[s] + 3, zc] : null }); /* v15.78f90 線路わきから上る林の切り通し斜面は法枠・竹やぶ・くず・季節の茂みと雑木に */ } else if (stp > 6 && b0 < 26) for (let k = 0; k < 7; k++) treeR(g, vb, x0 + 2 + rnd() * (RIDE_CH - 4), zA + s * (5.5 + rnd() * (dz - 6.5)), R, pick, 'bush'); else if (upS > 3 && stp <= 6) for (let k = 0; k < 8; k++) treeR(g, vb, x0 + 2 + rnd() * (RIDE_CH - 4), zA + s * (2 + rnd() * (dz - 4)), R, pick); for (let k = 0; k < n; k++) treeR(g, vb, x0 + 2 + rnd() * (RIDE_CH - 4), zA + s * ((b0 < 26 && upS > 2.8 ? 6 : 2) + rnd() * (dz - (b0 < 26 && upS > 2.8 ? 8 : 4))), R, pick); }
        else if (!row) for (let q = 0; q < 2; q++) { const h = new T.Mesh(sph(1, 12, 6, Math.PI / 2), M.vc); h.userData.col = pick(['#3f5a36', '#46603a', '#3a5232', '#4a5a34']); h.scale.set(RIDE_CH * (0.5 + rnd() * 0.5), 4 + rnd() * 9, dz * (0.3 + rnd() * 0.3)); h.position.set(x0 + rnd() * RIDE_CH, -1.5, zm + s * (rnd() - 0.3) * dz * 0.5); h.receiveShadow = true; g.add(h); } // 低い丘（里山）
      }
      // v15.78f448 田のはしが、50mの区画や帯（26m・72m）の境にそろい、となりの区画に田がない時（道や斜面のつごう）は、あぜがなく、田とあぜがすぱっと切れて黒い三角に見えた。両がわを見くらべて、片がわだけの所に土手を置く
      if (TAH && row && !R.show && !tun && snowAmt(R, 0) <= 0.5) { const dr = R.dir || 1, sp = SEASON === 'spring', H = (q, d) => GH(R.uDep + q * dr, zc + s * d), XZ = (q, d) => cvU(R.uDep + q * dr, zc + s * d), ST = R._tahE || (R._tahE = new Map()), qa = Math.round(sOf(x0)), qb = Math.round(sOf(x0 + RIDE_CH)), rb = TAH.bag(), gy = gSide.position.y, azC = new T.Color(SEASON === 'winter' ? '#9a8f70' : sp ? '#637843' : grassHex(R, '#728a4a'));
        const uni = (A) => { const o = []; for (const [a, b] of A.map((e) => [e[2] - 0.3, e[3] + 0.3]).sort((x, y) => x[0] - y[0])) o.length && a <= o[o.length - 1][1] ? (o[o.length - 1][1] = Math.max(o[o.length - 1][1], b)) : o.push([a, b]); return o; }, put = (A, B) => { const U = uni(B); for (const e of A) { let S = [[e[2], e[3]]]; for (const [a, b] of U) S = S.flatMap(([x, y]) => b <= x || a >= y ? [[x, y]] : [[x, a], [b, y]].filter(([m, n]) => n - m > 0.9)); for (const [a, b] of S) if (b - a > 0.9) { const P = (t) => { const q = e[0] ? t : e[1], d = e[0] ? e[1] : t, y = TAH.pl(e[4], q, d); return [q, d, Math.max(y, Math.min(y + 0.25, H(q, Math.max(5.6, Math.min(149.5, d))) - 0.1))]; }; TAH.ridge(rb, [P(a), P((a + b) / 2), P(b)], XZ, -1.15 - gy + (sp ? 0.35 : 0.29), azC, 1, 1); } } };
        for (const [q, me, he] of [[qa, 'a', 'b'], [qb, 'b', 'a']]) { const k = `${s}:${q}`, A = tahE.filter((e) => !e[0] && Math.abs(e[1] - q) < 0.6), m = ST.get(k) || {}; m[me] = A; ST.set(k, m); if (m[he]) { put(A, m[he]); put(m[he], A); } }
        for (const d of new Set(tahE.filter((e) => e[0]).map((e) => e[1]))) { const A = tahE.filter((e) => e[0] && e[1] === d && e[5] > 0), B = tahE.filter((e) => e[0] && e[1] === d && e[5] < 0); put(A, B); put(B, A); }
        if (rb.I.length) { const m = new T.Mesh(TAH.geo(rb), M.terr); m.userData.noLift = true; m.receiveShadow = true; m.userData.ta = 1; gSide.add(m); } }
      // v15.74z13 山肌と谷は地形メッシュ（terrain）で。ここでは木と谷底の川だけ
      if (row && !R.aso && (h1 >= 30 || h2 >= 60)) { const plant = rnd() < 0.55, shT = sideH(cx, s), NOF = [1, 2, 3, 4, 7, 8, 11, 12, 14, 15]; /* v15.78f28 杉の植林はかたまりで（区画ごとに杉林か雑木林） */ for (let k = 0; k < 64; k++) { const d = 13 + Math.pow(rnd(), 1.6) * 110; const cT = shT ? clsAt(shT, d) : -1; if (NOF.includes(cT) || ((cT === 9 || cT === 10) && !shT.c.some((v) => v === 0 || v === 5 || v === 6 || v === 13) && rnd() < 0.8) || (arr && s === V && d < 170)) continue; treeR(g, vb, x0 + rnd() * RIDE_CH, near0 + s * (d - 5), R, pick, plant ? (rnd() < 0.9 ? 'cedar' : null) : (rnd() < 0.12 ? 'cedar' : 'broad')); } for (let k = 0; k < 8; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, near0 + s * (8 + rnd() * 6), R, pick, 'bush'); } // 杉の植林と林の縁のやぶ
      else if (valley && !inRiverBrg) { const wet = row[rightS ? 5 : 2] === 12 || row[rightS ? 6 : 3] === 12 || row[rightS ? 5 : 2] === 11;
        for (let k = 0; k < 5; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, near0 + s * (12 + rnd() * 50), R, pick);
        if (wet && !rvP && !nbF(-1, 2) && !nbF(1, 2) && !(sideH(cx, s) || {}).wt) { const zV = near0 + s * 150, mV = Math.min(GH(x0 + 5, zV), GH(cx, zV), GH(x0 + RIDE_CH - 5, zV)); box(g, RIDE_CH + 0.4, 0.04, 34, cx, mV - 1.19 - gSide.position.y, zV, M.water).userData.noLift = true; } } // v15.78f92 谷底の川も本物の地形高さに合わせて沈める（宙に板が浮くことがあった）
      if (!inRiverBrg) { const cF = row ? row[(rightS ? 4 : 1) + 2] : (R.urban > 0.5 ? 7 : 0); // v15.74z14 遠くの町並み（150〜330m）：大きな川の鉄橋のまん中（潮来など）では水面の中に家や鉄塔を置かない
        const putL = (o, x, z) => { o.userData.lx = x; o.userData.lz = z; return o; };
        const far = (kd, x, z, w, h, yo) => { const Mt = rideMats().trees, sn = snowAmt(R, 0) > 0.45, wr = Math.abs(Math.sin(x * 5.3 + z * 1.9) * 9173.7) % 1, ym = SEASON === 'winter' && Mt.yama && kd !== 'cedar' && h > 4.2 && wr < 0.92; if (kd !== 'cedar') w = ym ? h * (0.8 + 0.5 * wr) : SEASON === 'winter' ? Math.min(w, h * 1.25) : w; /* v15.78f385 低いのに横に広い木が、平たい傘の列に見えた */ const t = new T.Mesh(cardAt(x, z), kd === 'cedar' ? (sn ? Mt.cedarS : Mt.cedar) : sn ? (ym ? Mt.yama(1) : h < 4.2 && Mt.lowS ? Mt.lowS : Mt.bareS || Mt.bare) : Mt.broad), q = 0.74 + (Math.abs(Math.sin(x * 7.1 + z * 3.3) * 43758.5) % 1) * 0.24; t.userData.col = `#${new T.Color(q, q, q * 0.95).getHexString()}`; if (kd !== 'cedar' && !sn) { const e = Math.abs(Math.sin(x * 3.7 + z * 9.1) * 7351.9) % 1, c = Math.floor(e * 41) % 3, no = SNOW_LAT >= 39 || R.region === 'hokkaido', bare = SEASON === 'winter' && e < (R.region === 'south' ? 0.12 : no ? 0.9 : 0.5), red = SEASON === 'autumn' && e < (no ? 0.6 : R.region === 'south' ? 0.12 : 0.28); if (bare) { t.material = ym ? Mt.yama(1, 1) : Mt.bare; t.userData.col = ['#e6dfd6', '#d8d0c6', '#cbc2b7'][c]; } else { if (red && Mt.leafA) t.material = Mt.leafA; t.userData.col = (red ? ['#b8923f', '#a8733a', '#9a5f38'] : SEASON === 'winter' ? ['#7f8f68', '#75865f', '#8a9870'] : SEASON === 'autumn' ? ['#8c9c68', '#82925f', '#9aa66c'] : SEASON === 'spring' ? ['#c4d6a0', '#b4ca90', '#d0dea8'] : ['#c2ccb0', '#b2c0a0', '#ccd4b8'])[c]; } } /* v15.78f243 遠くの屋敷林だけ季節の色がつかず、秋も冬も夏の明るい緑だった */ t.position.set(x, -1.5 - (yo || 0), z); t.rotation.y = (x * 1.7 + z) % 3.14; t.scale.set(w, h, w); g.add(putL(t, x, z)); }; // v15.78f119 遠くの屋敷林・防風林も葉の絵の木に（前は緑の丸い玉と円すい）
        if (R.bota && ![11, 12, 14, 15].includes(cF) && !(arr && s === V) && rnd() < 0.07) { const fx = x0 + rnd() * RIDE_CH, fz = near0 + s * (240 + rnd() * 160), H = 35 + rnd() * 35, Rb = H * (1.15 + rnd() * 0.3), gq = [GH(fx, fz), GH(fx - Rb, fz), GH(fx + Rb, fz), GH(fx, fz - Rb), GH(fx, fz + Rb)]; if (Math.max(...gq) - Math.min(...gq) < 5) for (const [hh, rr, col] of [[H, Rb, pick(['#3d3f38', '#45473d', '#4b4c40'])]]) { const m = new T.Mesh(cyl(1.2, rr, hh, 16), M.vc); m.userData.col = col; m.position.set(fx, -4 + hh / 2, fz); m.userData.lx = fx; m.userData.lz = fz; g.add(m); } } /* v15.78f45 筑豊のボタ山（すそは草、上は黒いぼた） */
        const wk = arr && s === V ? null : WORKS.at({ R, s, cx, sOf, sideH, clsAt, TH }); if (wk) { const kI = `W${s}|I${wk.blk}`; if (!R.chunks.has(kI)) { const g3 = WORKS.make(wk, { R, s, snowy: snowAmt(R, 0) > 0.4 }); R.chunks.set(kI, { g: g3, x: wk.uc }); (R.addG = R.addG || []).push(g3); } } // v15.78f163 工業地帯の大きな工場（station_walk3d_works.js）
        if ((cF === 7 || cF === 8) && !(arr && s === V)) { const RL = REGION_LOOK[R.region] || REGION_LOOK.mild, dens = cF === 7 ? (R.urban > 0.55 ? 0.9 : 0.75) : 0.3;
          for (let rd = 152; rd < 330; rd += 15) for (let x = x0 + 2 + rnd() * 4; x < x0 + RIDE_CH - 3; x += 9 + rnd() * 4) { if (rnd() > dens) continue;
            const w = 6 + rnd() * 3, dd = 6 + rnd() * 2, hq = rnd(), hh = hq < (R.urban > 0.6 ? 0.25 : 0.06) ? (hq < 0.25 && R.urban > 0.6 || hq < 0.06 * Math.max(0, Math.min(1, (R.urban - 0.3) / 0.15)) ? 9 + rnd() * 12 : (rnd(), 5.2)) : rnd() < 0.5 ? 5.2 : 2.9, /* v15.78f143 山里の町の奥に、細いビルを立てない */ z2 = near0 + s * (rd - 5.5 + rnd() * 2);
            const stH = (wk && Math.abs(x - wk.uc) < 194 && s * (z2 - zc) > wk.d0 - 18 && s * (z2 - zc) < wk.d0 + 112) || Math.abs(GH(x, z2 + 7) - GH(x, z2 - 7)) > 3.6 || Math.abs(GH(x + 7, z2) - GH(x - 7, z2)) > 3.6 || peakAt(x, z2) /* v15.78f304 とがった頂上で、家が宙に張り出す */, /* v15.78f150 急な山の斜面や尾根に家を建てない（色えらびの乱数は同じだけ使う） */ a1 = vb(w, hh, dd, x, -1.0, z2, hh > 8 ? pick(['#b8b4a8', '#c8c2b2', '#a8a69e']) : aged(pick(RL.walls)[0])); a1.castShadow = false; if (stH) { a1.parent.remove(a1); if (hh < 8) pick(RL.roofs); else if (R.night) for (let fy = 1.2; fy < hh - 1.5; fy += 3.1) rnd(); continue; } a1.userData.lx = x; a1.userData.lz = z2;
            if (hh < 8 && !LIGHT()) { const qt = Math.abs(Math.sin(x * 8.3 + z2 * 3.7) * 24634.6) % 1, q3 = (qt * 617) % 1, tx = x + (qt < 0.5 ? -1 : 1) * (5.0 + q3 * 1.4), tz = z2 - s * ((qt * 97) % 1) * 5; if (qt < 0.3 || qt > 0.7) far(q3 < 0.14 ? 'cedar' : 'broad', tx, tz, (q3 < 0.14 ? 2.6 : 4.2) + ((qt * 331) % 1) * 2.4, 5.0 + ((qt * 1213) % 1) * 3.6); } /* v15.78f302 町の家の庭木 */
            if (hh < 8 && TOOI && !LIGHT()) { /* v15.78f299 遠くの町の家にも窓とひさし（ride_tooi.js） */ const rf = aged(pick(roofsAt(R))[0]), qh = Math.abs(Math.sin(x * 12.7 + z2 * 5.9) * 43758.5) % 1, kv = hh > 4 ? Math.floor(qh * 5) : 5 + Math.floor(qh * 3), kr = Math.floor(qh * 97) % 4, m = new T.Mesh(TOOI[snowAmt(R, 0) > 0.45 ? 'yuki' : 'geo'](rd < 230 ? 'machi' : 'machiF', kv, rf + '|' + a1.userData.col), M.vc); a1.parent.remove(a1); m.position.set(x, -1.0, z2); m.rotation.y = [0, Math.PI, Math.PI / 2, -Math.PI / 2][kr]; m.userData.lx = x; m.userData.lz = z2; g.add(m); if (R.night && (qh * 531) % 1 < 0.4) { const lw = box(gSide, 1.5, 1.05, 0.06, x + ((qh * 77) % 1 - 0.5) * 3, hh > 4 && (qh * 211) % 1 < 0.4 ? 2.45 : -0.35, z2 - s * ((kr < 2 ? TOOI.MD : TOOI.MW)[kv] / 2 + 0.16), M.lit); lw.userData.lx = x; lw.userData.lz = z2; } }
            else if (hh < 8) { farRoof(g, w, dd, x, hh - 1.0, z2, snRf(R, aged(pick(roofsAt(R))[0]))); }
            else for (let fy = 1.2; fy < hh - 1.5; fy += 3.1) { const gw = box(gSide, w - 0.8, 1.3, 0.05, x, -1.0 + fy, z2 - s * (dd / 2 + 0.03), R.night && rnd() < 0.5 ? M.lit : (M.glass || M.vc)); gw.userData.col = '#5a6b7b'; gw.userData.lx = x; gw.userData.lz = z2; } } }
        else if (((cF >= 1 && cF <= 4) || cF === 6) && !(arr && s === V)) { // v15.74k6 遠くの田畑：散居の農家と屋敷林、送電線の鉄塔
          const RL = REGION_LOOK[R.region] || REGION_LOOK.mild, put = putL;
          if (cF !== 6 && !(NOUKA && R.region === 'hokkaido') && rnd() < 0.55) { const x = x0 + 8 + rnd() * (RIDE_CH - 16), z2 = near0 + s * (125 + rnd() * 310), n = 1 + Math.floor(rnd() * 3), cols = [];
            for (let q = 0; q < n; q++) { const hx = x + (rnd() - 0.5) * 16, hz = z2 - s * rnd() * 6, w = 8 + rnd() * 4, dd = 6 + rnd() * 2.5, hh = rnd() < 0.45 ? 5.4 : 3.3, rf = aged(pick(roofsAt(R))[0]); if (TOOI) { cols.push(rf); pick(RL.walls); continue; }
              put(vb(w, hh, dd, hx, -1.0, hz, aged(pick(RL.walls)[0])), hx, hz); farRoof(g, w, dd, hx, hh - 1.0, hz, snRf(R, rf)); }
            if (TOOI) { const kq = Math.abs(Math.sin(x * 5.71 + z2 * 3.13) * 7351.9) % 1, zc2 = z2 - s * 3, ry0 = TOOI.face4(R.beta), cs0 = Math.cos(ry0), sn0 = Math.sin(ry0), sq = Math.abs(sn0) > 0.5 ? 0.8 : 1, sn = snowAmt(R, 0) > 0.45, nc = SEASON === 'winter' ? '#5f6b48' : SEASON === 'autumn' ? '#6b7440' : SEASON === 'spring' ? '#6f9448' : '#56803c'; /* v15.78f298 遠い農家を、窓のない箱から、大屋根と下屋のある母屋・納屋・土蔵・庭木に（ride_tooi.js） */
              const okT = (hx, hz, r) => { if (onRoad(hz, r)) return false; const sh = sideH(hx, s), d = s * (hz - zc), c = clsAt(sh, d); if (c === 0 || c === 5 || (c > 10 && c !== 13)) return false; return !(sh && sh.wt && d > sh.wt.d - 32 && d < sh.wt.d + sh.wt.w + 32); /* 河原には建てない */ };
              for (const [kd, kv, dx, dz, ry] of TOOI.plan(kq, n - 1)) { const hx = x + (dx * cs0 + dz * sn0) * sq, hz = zc2 + (-dx * sn0 + dz * cs0) * sq, e = kd === 'omo' ? 7 : 4, hh = [[-e, 0], [e, 0], [0, -4], [0, 4]].map(([a, b]) => GH(hx + a, hz + b)); if (Math.max(...hh) - Math.min(...hh) > (kd === 'omo' ? 3 : kd === 'niwa' ? 3.4 : 2) || !okT(hx, hz, 8)) { if (kd === 'omo') break; continue; }
                const m = new T.Mesh(TOOI[sn ? 'yuki' : 'geo'](kd, kv, kd === 'niwa' ? nc : cols[Math.min(cols.length - 1, kd === 'omo' ? 0 : 1)]), M.vc); m.position.set(hx, -1.0, hz); m.rotation.y = ry0 + ry; g.add(put(m, hx, hz));
                if (R.night && kd === 'omo' && kq < 0.8) for (const k of kq < 0.35 ? [-1, 1] : [1]) { const lw = box(gSide, Math.abs(sn0) > 0.5 ? 0.06 : 1.9, 1.3, Math.abs(sn0) > 0.5 ? 1.9 : 0.06, hx + sn0 * 4.05 + cs0 * k * 2.2, -0.35, hz + cs0 * 4.05 - sn0 * k * 2.2, M.lit); lw.userData.lx = hx; lw.userData.lz = hz; } } }
            { const snT = snowAmt(R, 0) > 0.45;
            if (R.yashiki === 'tsuiji') { const tc = pick(snT ? ['#5c6b67', '#687672', '#52615d'] : ['#2c4429', '#314a2c', '#28402a']); if (TSUIJI) { for (let q = 0; q < 15; q++) rnd(); const kq = Math.abs(Math.sin(x * 9.17 + z2 * 5.33) * 7351.9) % 1; for (const [ge, ox, oz, ry] of TSUIJI.plan(R.beta, 17, 13, kq, s)) { const m = new T.Mesh(ge, TSUIJI.leaf(SEASON === 'winter' && snowAmt(R, 0) > 0.15)), px = x + ox, pz = z2 - s * 2 + oz; m.position.set(px, -1.5, pz); m.rotation.y = ry; m.userData.col = (SEASON === 'winter' && snowAmt(R, 0) > 0.15 ? ['#f4f6f6', '#eceff0', '#fafbfb'] : SEASON === 'spring' ? ['#f4f6e4', '#e8eed6', '#fbf8e8'] : SEASON === 'autumn' ? ['#ece6cc', '#e2dfc6', '#f2ead0'] : SEASON === 'winter' ? ['#dedccc', '#d4d4c4', '#e6e2d2'] : ['#eef4e2', '#e2ead6', '#f4f8e8'])[Math.floor(kq * 31) % 3]; g.add(put(m, px, pz)); } for (let q = 0; q < 3; q++) { const h1 = Math.abs(Math.sin(kq * 97 + q * 31.7) * 431.3) % 1, h3 = Math.abs(Math.sin(kq * 53 + q * 17.3) * 773.1) % 1; if (q && h1 < 0.3) continue; far('broad', x + [-10, 12, 3][q] + (h1 - 0.5) * 6, z2 + s * (5 + h3 * 3), 6 + h1 * 4, 8.5 + h3 * 5); } /* 庭のかしやかきの木が、刈りこみの上に頭を出す */ if (TOOI) for (let q = 0; q < 3; q++) { const h1 = Math.abs(Math.sin(kq * 71 + q * 23.3) * 517.9) % 1, h3 = Math.abs(Math.sin(kq * 37 + q * 11.9) * 673.7) % 1; if (h1 < 0.3) continue; far(q === 1 ? 'cedar' : 'broad', x + [-19, 20, 15][q] + (h3 - 0.5) * 3, z2 - s * (6 + h1 * 9), q === 1 ? 4 : 5 + h3 * 3, 6 + h3 * 4.5); } /* v15.78f298 壁のはしにも木を立て、四角い箱に見えないように */ } else { for (let q = 0; q < 9; q++) { const hx2 = x - 15 + q * 3.8, hz2 = z2 + s * 11; put(vb(4.2, 12 + rnd() * 2.5, 4.5, hx2, -1.0, hz2, tc), hx2, hz2); } for (let q = 0; q < 6; q++) { const hx2 = x - 17, hz2 = z2 + s * (q * 3.8 - 9); put(vb(4.5, 12 + rnd() * 2.5, 4.2, hx2, -1.0, hz2, tc), hx2, hz2); } } } /* v15.78f47/f97/f282 出雲の築地松（ride_tsuiji.js） */
            else if (R.yashiki === 'igune') { for (let q = 0; q < 11; q++) { const lft = q < 4, tx = lft ? x - 17 + (rnd() - 0.5) * 7 : x - 18 + q * 3.6 + (rnd() - 0.5) * 3, tz = lft ? z2 + s * (q * 4 - 5 + rnd() * 2) : z2 + s * (8 + rnd() * 7), th = 11 + rnd() * 11, tw = 6 + rnd() * 2.5; if (rnd() < 0.3) far('broad', tx + 2, tz, 9 + rnd() * 5, 8 + rnd() * 5); far('cedar', tx, tz, tw, th); } } /* v15.78f47/f97 仙台平野の居久根・砺波のカイニョ */
            else for (let q = 0, nq = 4 + Math.floor(rnd() * 4); q < nq; q++) { const tx = x + (rnd() - 0.5) * 30, tz = z2 + s * (5 + rnd() * 12); { const kC = rnd() < 0.3, wT = 8 + rnd() * 4; far(kC && ((R.hilly || 0) >= 0.5 || (q % 3 === 0 && R.region !== 'south' && (SNOW_LAT || 36) > 35)) ? 'cedar' : 'broad', tx, tz, wT, 9 + rnd() * 6); } } // 屋敷林（家の裏をかこむ高い木）
            } }
          if (R.region !== 'hokkaido' && cF !== 6 && !R.show && R.beta !== undefined) { /* v15.78f358 田の間の林の列：等高線にそう細長い木立（手本：1970年代の空中写真。木曽福島・下伊那）。乱数は使わない（ほかの物の並びを変えない） */
            const hq = (k) => Math.abs(Math.sin(sOf(cx) * 0.137 + s * 3.7 + k * 17.31) * 43758.5) % 1, nR = hq(1) < 0.16 + 0.34 * Math.min(1, R.hilly || 0) ? 1 : 0;
            for (let r = 0; r < nR; r++) { const d0 = 100 + hq(2 + r) * 170, nT = 11 + Math.floor(hq(3 + r) * 11), sl = (hq(4 + r) - 0.5) * 0.5, xa = cx - nT * 1.35 + (hq(5 + r) - 0.5) * 16;
              for (let q = 0; q < nT; q += LIGHT() ? 2 : 1) { const h1 = hq(20 + q * 3), h2 = hq(21 + q * 3), h3 = hq(22 + q * 3), tx = xa + q * 2.7 + (h1 - 0.5) * 2.6, dz = d0 + (tx - cx) * sl + Math.sin(tx / 17 + hq(6) * 6) * 4 + (q % 2 ? 2.6 : -1.2) + (h2 - 0.5) * 3, tz = zc + s * dz, sh = sideH(Math.round(tx), s), cT = clsAt(sh, dz);
                if (onRoad(tz, 5) || !((cT >= 1 && cT <= 5) || cT === 8) || (sh && sh.wt && dz > sh.wt.d - 14 && dz < sh.wt.d + sh.wt.w + 14)) continue;
                const e = 1 - Math.abs(q / Math.max(1, nT - 1) - 0.5) * 0.9, kC = (R.hilly || 0) >= 0.5 && hq(9) < 0.3 && h3 < 0.7; far(kC ? 'cedar' : 'broad', tx, tz, kC ? 4 + h1 * 1.5 : 5 + h1 * 4.5, (kC ? 8 + h3 * 7 : 4.5 + h3 * h3 * 7) * (0.55 + 0.45 * e), kC ? 0.6 : 1.3); } } }
          if (R.region === 'hokkaido') { const mk = (geo, col, x, y, z) => { const m = new T.Mesh(geo, M.vc); m.userData.col = col; m.position.set(x, y, z); g.add(put(m, x, z)); return m; }; /* v15.78f35/f97 北海道の畑：防風林の列・赤いマンサード屋根の牛舎・サイロ */
            if (!(hataK && cF === 2) && Math.abs(Math.round(sOf(cx) / 50)) % 6 === 0) for (let dd = 40; dd < 420; dd += 4.5) { const tz = near0 + s * dd, tx = x0 + 25 + (rnd() - 0.5) * 1.5, th = 11 + rnd() * 10; if (onRoad(tz, 4) || rnd() < 0.08) continue; far('cedar', tx, tz, 5.6 + th * 0.12, th); }
            if (NOUKA) { const bl = Math.floor(sOf(cx) / 250), hq = (n) => { const e = Math.sin(bl * 12.9898 + s * 41.3 + n * 78.233) * 43758.5453; return e - Math.floor(e); }; // v15.78f276 250mに1軒：1970年代の空中写真では、農家は3〜6棟が固まり、となりまで数百mあった（前は100mに1軒、赤い筒と棒）
              if (Math.floor((sOf(cx) / 250 - bl) * 5) === Math.floor(hq(1) * 5) && hq(2) < 0.82) { const dairy = SNOW_LON > 143.4 || SNOW_LAT > 44.55 || (SNOW_LAT < 42.75 && SNOW_LON > 140.5) || hq(3) < 0.22, sn = snowAmt(R, 0) > 0.45, P = NOUKA.plan(dairy, hq(4)), ok = (x, z, r) => { if (onRoad(z, r)) return false; const sh = sideH(x, s), d = s * (z - zc), c = clsAt(sh, d); if ((c < 1 || c > 9 || c === 5) && c !== 10) return false; return !(sh && sh.wt && d > sh.wt.d - 14 && d < sh.wt.d + sh.wt.w + 14); };
                for (let t = 0; t < 4; t++) { const bz = near0 + s * (66 + Math.pow((hq(5) + t * 0.27) % 1, 1.5) * 230), at = (dx, dz) => [cx + dx, bz - s * dz], hh = [[-26, 8], [0, 0], [24, 0], [0, -20], [-20, -16]].map(([a, b]) => GH(...at(a, b))); if (Math.max(...hh) - Math.min(...hh) > 3.4 || P.some(([, , a, b]) => !ok(...at(a, b), 9))) continue;
                  for (const [kd, kv, dx, dz, ry] of P) { const [x, z] = at(dx, dz), m = new T.Mesh(sn ? NOUKA.yuki(kd, kv) : NOUKA.geo(kd, kv), M.vc); m.position.set(x, -1.0, z); m.rotation.y = (s > 0 ? Math.PI : 0) + ry; m.castShadow = m.receiveShadow = true; g.add(put(m, x, z)); if (R.night && kd === 'ie') { const lw = box(gSide, 1.5, 1.05, 0.06, x, 0.0, z - s * (ry ? 5.9 : 3.82), M.lit); lw.userData.lx = x; lw.userData.lz = z; } }
                  for (let q = 0; q < 11; q++) { const lf = q > 7, tx = lf ? -33 : -28 + q * 7.5 + hq(q + 20) * 3, tz = lf ? -18 + (q - 8) * 9 : -29 - hq(q + 40) * 5; if (hq(q + 60) < 0.15) continue; const [x, z] = at(tx, tz); if (ok(x, z, 4)) far(hq(6) < 0.6 ? 'cedar' : q % 3 ? 'broad' : 'cedar', x, z, 6 + hq(q + 80) * 3, 10 + hq(q + 90) * 7); } /* 北と西の防風の木 */ break; } } }
            else if (rnd() < 0.45) { const bx = x0 + 10 + rnd() * (RIDE_CH - 20), bz = near0 + s * (130 + rnd() * 250), w = 14 + rnd() * 6, col = pick(['#9b2d24', '#a3362a', '#7d6a55']);
              put(vb(w, 4.2, 9, bx, -1.0, bz, col), bx, bz); const rf = mk(cyl(4.7, 4.7, w + 0.6, 10), pick(['#6b2620', '#3f5a6b', '#7a2a22']), bx, 3.0, bz); rf.rotation.z = Math.PI / 2; rf.scale.set(1, 1, 0.62);
              const sx = bx + w / 2 + 3, sil = mk(cyl(2.1, 2.1, 13, 10), pick(['#cfc9bb', '#bdb6a6', '#8c8f8a']), sx, 5.3, bz); mk(sph(2.1, 10, 5, Math.PI / 2), '#6b2620', sx, 11.8, bz); void sil; } } }
        }
        // v15.78f127 川の鉄橋の区画だけ描いておらず、電線が空中で途切れていた
        // v15.78f92 送電線と鉄塔：地形(terrain)と同じ世界座標 G で鉄塔の腕金どうしを直線＋たるみで結ぶ（カーブ区間で50m区画ごとに座標が段違いにずれて空中に黒い破線が浮いて見えていた：鹿島線 香取など）
        if ((R.urban || 0) < 0.58) {
          const hsh = (a) => Math.abs(Math.sin(a * 12.9898 + 4.1) * 43758.5453) % 1, up = new T.Vector3(0, 1, 0), GR = '#8f949a';
          const clearX = [R.stX, ...(s === V && R.arriveX != null ? [R.arriveX] : []), ...(s === V && R.platX ? R.platX : [])];
          const twrAt = (tx) => {
            const sg = Math.floor(tx / 4200); if (hsh(sg * 3.7 + s * 1.3) >= 0.4 || clearX.some((qx) => Math.abs(tx - qx) < 260)) return null;
            const rT = landRowAt(R, sOf(tx)), cT = rT ? rT[(rightS ? 4 : 1) + 2] : (R.urban > 0.5 ? 7 : 1);
            if ((rT && (rT[7] === 1 || rT[7] === 2)) || !((cT >= 1 && cT <= 4) || cT === 6 || cT === 5 || cT === 9 || cT === 10)) return null;
            const zL = near0 + s * (170 + hsh(sg * 5.1 + s) * 170), H = 34 + hsh(sg) * 10, shT = sideH(tx, s);
            const yW = -1.07 + TH(tx, s, Math.abs(zL - zc), shT);
            return { sg, tx, zL, H, yW, F: R.F(tx) };
          };
          const tpOf = (T0, ox, oy, oz) => { const sn = Math.sin(T0.F.phi), cs = Math.cos(T0.F.phi), dz = T0.zL - zc + oz; return new T.Vector3(T0.F.x + ox * cs + dz * sn, T0.yW + oy, T0.F.z - ox * sn + dz * cs); };
          // 鉄塔の骨と電線は、1本ずつ物にせず、頂点をじかに並べて1つの形にする（1本ずつだと区画づくりが1割ほど長くなった）
          const seg3 = (P1, P2, th, col, rTop) => { const dx = P2.x - P1.x, dy = P2.y - P1.y, dz = P2.z - P1.z, L = Math.hypot(dx, dy, dz); if (L < 1e-3) return; const h = Math.hypot(dx, dz), ax = h > 1e-4 ? dz / h : 1, az = h > 1e-4 ? -dx / h : 0, bx = -az * dy / L, by = (az * dx - ax * dz) / L, bz = ax * dy / L, c = colOf(col), v0 = WG.P.length / 3;
            for (const [p, r] of [[P1, th * 0.5], [P2, (rTop || th) * 0.5]]) for (let k = 0; k < 4; k++) { const cs = k === 0 ? 1 : k === 2 ? -1 : 0, sn = k === 1 ? 1 : k === 3 ? -1 : 0, nx = ax * cs + bx * sn, ny = by * sn, nz = az * cs + bz * sn, w = SNOW_K > 0 && ny > 0.55 ? SNOW_K * Math.min(1, (ny - 0.55) / 0.3) : 0; WG.P.push(p.x + nx * r, p.y + ny * r, p.z + nz * r); WG.N.push(nx, ny, nz); WG.C.push(c.r + (0.82 - c.r) * w, c.g + (0.85 - c.g) * w, c.b + (0.9 - c.b) * w); }
            for (let k = 0; k < 4; k++) { const a = v0 + k, b = v0 + (k + 1) % 4; WG.I.push(a, a + 4, b, b, a + 4, b + 4); } };
          const colM = {}, colOf = (c) => colM[c] || (colM[c] = new T.Color(c)), newG = () => ({ P: [], N: [], C: [], I: [] });
          const putG = (key, x) => { const ge = new T.BufferGeometry(), nv = WG.P.length / 3; for (const [n, A] of [['position', WG.P], ['normal', WG.N], ['color', WG.C]]) ge.setAttribute(n, new T.BufferAttribute(new Float32Array(A), 3)); ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(nv * 2), 2)); ge.setIndex(WG.I); const m = new T.Mesh(ge, key[0] === 'W' && window.__SW_MIZU ? M.vcSen || (M.vcSen = ((b) => { const f = b.clone(); f.onBeforeCompile = b.onBeforeCompile; f.customProgramCacheKey = b.customProgramCacheKey; (window.__SW_WIREM = window.__SW_WIREM || new Set()).add(f); return f; })(M.vc)) /* v15.78f449 送電線は田の水にうつさない（細い線が、黒い短い棒に途切れて写った：八街） */ : M.vc), g2 = new T.Group(); m.name = 'merged'; g2.add(m); R.chunks.set(key, { g: g2, x }); (R.addG = R.addG || []).push(g2); };
          let WG = null; const spanValid = (t0, A0, B0) => !!(A0 && B0 && A0.sg === B0.sg && Math.abs(B0.yW - A0.yW) < 40 && !clearX.some((qx) => qx > t0 - 240 && qx < t0 + 560));
          // v15.78f161 鉄塔から次の鉄塔まで（320m）を1つの組にして、区画とは別に出し入れする（区画ごとに10mずつ張っていたので、まだ作っていない先の区画の手前で線が空中で切れていた：清水・室蘭）
          const tower = (T0) => { const { H } = T0;
            for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) seg3(tpOf(T0, a * 3.4, -3, b * 3.4), tpOf(T0, a * 0.7, H, b * 0.7), 0.42, GR, 0.25);
            for (let hy = 4; hy < H; hy += 5.5) { const r = 3.4 - (3.4 - 0.7) * hy / H; seg3(tpOf(T0, -r, hy, -r), tpOf(T0, r, hy, -r), 0.14, GR); seg3(tpOf(T0, -r, hy, r), tpOf(T0, r, hy, r), 0.14, GR); seg3(tpOf(T0, -r, hy, -r), tpOf(T0, -r, hy, r), 0.14, GR); seg3(tpOf(T0, r, hy, -r), tpOf(T0, r, hy, r), 0.14, GR); }
            for (const ay of [H - 14, H - 8.5, H - 3]) { seg3(tpOf(T0, 0, ay, -6.4), tpOf(T0, 0, ay, 6.4), 0.42, GR); for (const oz of [-6.2, 6.2]) seg3(tpOf(T0, 0, ay, oz), tpOf(T0, 0, ay - 1.6, oz), 0.18, '#c8ccd0'); }
            seg3(tpOf(T0, 0, H, 0), tpOf(T0, 0, H + 3.3, 0), 0.3, GR); };
          const tS = Math.floor(x0 / 320) * 320; for (const t0 of x0 + RIDE_CH > tS + 320 ? [tS, tS + 320] : [tS]) { const kW = `W${s}|${t0}`; if (R.chunks.has(kW)) continue; const A0 = twrAt(t0), B0 = twrAt(t0 + 320); if (!spanValid(t0, A0, B0)) continue;
            for (const [tx, T0] of [[t0, A0], [t0 + 320, B0]]) { const kT = `T${s}|${tx}`; if (R.chunks.has(kT)) continue; WG = newG(); tower(T0); putG(kT, tx); } // 線の両はしの鉄塔は、線と同時に必ず立てる
            WG = newG();
            const wire = (oyA, oyB, oz, th) => { const PA = tpOf(A0, 0, oyA, oz), PB = tpOf(B0, 0, oyB, oz), pt = (t) => new T.Vector3(PA.x + (PB.x - PA.x) * t, PA.y + (PB.y - PA.y) * t - 6.2 * 4 * t * (1 - t), PA.z + (PB.z - PA.z) * t); for (let q = 0; q < 16; q++) seg3(pt(q / 16), pt((q + 1) / 16), th, '#3e3f42'); };
            for (const off of [-14, -8.5, -3]) for (const oz of [-6.2, 6.2]) wire(A0.H + off - 1.6, B0.H + off - 1.6, oz, 0.13); wire(A0.H + 3.3, B0.H + 3.3, 0, 0.09);
            putG(kW, t0 + 160); }
        } // v15.74k3 遠くのビルにも窓の帯
      const nOvr = g.children.length;
      if (realRail) { // v15.74k9 ほかの線路をかく（10mずつ、坂は傾ける。高架は橋脚つき）
        const put = (o, x, z) => { o.userData.lx = x; o.userData.lz = z; return o; }, shin = oKd === 4 || oKd === 5, nT = oKd === 6 ? 0 : oW >= 8 ? 2 : 1, Hd = oEl ? (shin ? 8.5 : 6.5) : 0, elec = shin || oKd === 2 || oKd === 3 || (oKd === 1 ? elecH : false), CG = shin ? '#b9b5aa' : '#a9a59a';
        const dOc = Math.abs(zO - zc), dOn = (xx) => { const rq = landRowAt(R, sOf(xx)); if (!rq || rq.length <= 31 || rq[31] === 255) return dOc; const d2 = rq[rightS ? 33 : 31], k2 = d2 ? rq[rightS ? 34 : 32] : 0; if (!d2 || !(k2 & 7) || d2 >= 40) return dOc; const v = Math.max(d2 * 5, Math.abs(near0 - zc) + oW / 2 + 2); return Math.abs(v - dOc) < 25 ? v : dOc; };
        const dOs = (dOn(cx - RIDE_CH) + dOc) / 2, dOe = (dOn(cx + RIDE_CH) + dOc) / 2, zOx = (xx) => zc + s * (xx < cx ? dOs + (dOc - dOs) * (xx - x0) / (RIDE_CH / 2) : dOc + (dOe - dOc) * (xx - cx) / (RIDE_CH / 2)); // v15.78f93 隣の区画と位置・長さを滑らかにつないでカーブの高架桁が途切れないようにする
        const wpO = (u, z) => { const f = R.F(u), sn = Math.sin(f.phi), cs = Math.cos(f.phi), dz = z - zc; return [f.x + dz * sn, f.z + dz * cs]; };
        (R.parTr = R.parTr || new Map()).set(`${i}|${s}`, { z: zO - zc, Hd, kd: oKd, n: nT }); // v15.78f1 並ぶ線路を走る列車がこの位置を使う
        for (let q = 0; q < RIDE_CH / 10; q++) { const ua = x0 + q * 10, ub = ua + 10, xq0 = ua + 5, zA0 = zOx(ua), zB0 = zOx(ub), zmO = (zA0 + zB0) * 0.5, wa = wpO(ua, zA0), wb = wpO(ub, zB0);
          const segL = Math.max(9.2, Math.min(13.5, Math.hypot(wb[0] - wa[0], wb[1] - wa[1]) + 0.35)), yawO = -Math.atan2(zB0 - zA0, 10), tilt = Math.atan2(GH(xq0 + 5, zmO) - GH(xq0 - 5, zmO), 10);
          const T_ = (o) => { o.rotation.set(0, yawO, tilt); return put(o, xq0, zmO); };
          const tzs = nT === 2 ? [zmO - 2.1, zmO + 2.1] : [zmO];
          if (oKd === 6) { T_(vb(segL, 1.5, 0.9, xq0, -1.0 + Hd + 3, zmO, '#cfcac0')); continue; } // モノレールのけた
          if (oEl) { T_(vb(segL, 0.9, oW, xq0, -1.0 + Hd - 0.9, zmO, CG)); for (const sd of [-1, 1]) T_(vb(segL, shin ? 2.1 : 1.1, 0.25, xq0, -1.0 + Hd, zmO + sd * (oW / 2 - 0.12), shin ? '#c9c6bd' : '#bdb9ae')); }
          else if (oKd !== 3) { const sb = snowAmt(R, 0) > 0.5, bo = T_(vb(segL + 0.1, 1.3, oW - 0.2, xq0, -2.18, zmO, sb ? '#d8dce1' : RIDE_COL.ballast)); if (!sb) bo.material = M.bal || M.vc; } // v15.78f9 道床の肩を少し下まで // v15.78f87 雪国の冬はほかの線路の道床も雪をかぶる
          else T_(vb(segL + 0.1, 0.3, oW, xq0, -1.2, zmO, RIDE_COL.road)).material = M.asph || M.vc; // 路面電車は道の中
          for (const tz2 of tzs) { if (!shin && oKd !== 3) if (!(snowAmt(R, 0) > 0.5 && !Hd)) { const o = new T.Mesh(RAIL.track(false, q % 4, 15, null, false), M.vc); o.position.set(xq0, -0.855 + Hd, tz2); o.scale.x = segL / 10; o.receiveShadow = true; g.add(o); T_(o); } // v15.78f196 まくら木の間隔とレールの形

            if (shin) T_(vb(segL, 0.25, 2.6, xq0, -0.98 + Hd, tz2, '#9c988e')); // スラブ軌道
            if (shin || oKd === 3 || snowAmt(R, 0) > 0.5) for (const sd of [-0.53, 0.53]) T_(box(g, segL, 0.13, 0.07, xq0, -0.86 + Hd, tz2 + sd, M.rail)); else { const o = new T.Mesh(RAIL.head(), M.rail); o.position.set(xq0, -0.855 + Hd, tz2); o.scale.x = segL / 10; g.add(o); T_(o); }
            if (elec) T_(vb(segL, 0.03, 0.03, xq0, (shin ? 4.9 : 4.4) + Hd, tz2, RIDE_COL.wire)); } }
        if (oKd !== 6) for (const px of [x0 + 12.5, x0 + 37.5]) { const zOp = zOx(px); // 電柱と橋脚
          if (elec && px < x0 + 25) { const pz2 = zOp + s * (oW / 2 + 0.3); put(vb(0.3, (shin ? 7.2 : 6.6), 0.3, px, -1.0 + Hd, pz2, shin ? '#8d8f8c' : RIDE_COL.pole, true), px, zOp); put(vb(0.14, 0.14, oW / 2 + 1.2, px, (shin ? 5.6 : 5.0) + Hd, zOp + s * (oW / 4), '#6a6a66'), px, zOp); }
          if (oEl) for (const sd of [-1, 1]) { const cz = zOp + sd * (oW / 2 - 1.4); put(vb(1.2, Hd - 0.9, 1.2, px, -1.0, cz, CG, true), px, cz); } }
        if (oKd === 6) for (const px of [x0 + 12.5, x0 + 37.5]) put(vb(1.4, Hd + 2.2, 1.4, px, -1.0, zOx(px), '#c4bfb4', true), px, zOx(px));
        if (!R.oRailSeen) R.oRailSeen = {}; R.oRailSeen[oKd] = (R.oRailSeen[oKd] || 0) + 1; }
      if (realHwy) { // v15.74k9 高速道路（盛土の上の4車線・中央分離帯・ガードレール）／都市高速（高架）
        const put = (o, x, z) => { o.userData.lx = x; o.userData.lz = z; return o; }, AS = M.asph || M.vc;
        const dHc = Math.abs(zH - zc), dHn = (xx) => { const rq = landRowAt(R, sOf(xx)); if (!rq || rq.length <= 35) return dHc; const d2 = rq[rightS ? 37 : 35], k2 = d2 ? rq[rightS ? 38 : 36] : 0; if (!d2 || !k2) return dHc; const v = Math.max(d2 * 5, Math.abs(near0 - zc) + hW / 2 + 3); return (hK === 1 ? Math.abs(d2 - hD) * 5 < 37 : Math.abs(v - dHc) < 25) ? v : dHc; };
        const dHs = (dHn(cx - RIDE_CH) + dHc) / 2, dHe = (dHn(cx + RIDE_CH) + dHc) / 2, zHx = (xx) => zc + s * (xx < cx ? dHs + (dHc - dHs) * (xx - x0) / (RIDE_CH / 2) : dHc + (dHe - dHc) * (xx - cx) / (RIDE_CH / 2));
        const wpH = (u, z) => { const f = R.F(u), sn = Math.sin(f.phi), cs = Math.cos(f.phi), dz = z - zc; return [f.x + dz * sn, f.z + dz * cs]; };
        const hwN = (k) => { const q = landRowAt(R, sOf(cx + k * RIDE_CH)); return !!(q && q.length > 35 && q[rightS ? 37 : 35] && q[rightS ? 38 : 36] === 2 && q[7] !== 1); };
        if (hK === 2) PORT.expr({ g, x0, L: RIDE_CH, zc, s, cvU, GH, F: R.F, W: hW, dA: dHs, dC: dHc, dB: dHe, endA: !hwN(-1), endB: !hwN(1), tex: M.asph, mt: null }); // v15.78f158 都市高速はひと続きの形で
        let KS = null; if (hK !== 2 && !hxP.some((p) => p.sup.has(p.sk(cx, s)))) { // v15.78f329 ひと続きの形で（ride_kousoku.js）
          const dq = (k) => { const q = landRowAt(R, sOf(cx + k * RIDE_CH)); if (!q || q.length <= 35 || q[7] === 1) return null; const a = q[rightS ? 37 : 35], b = q[rightS ? 38 : 36]; if (!a || b !== 1) return null; return Math.abs(a - hD) * 5 < 37 ? Math.max(a * 5, Math.abs(near0 - zc) + hW / 2 + 3) : null; }, dN = [-1, 1].map((e) => { return dq(e); }), dg = [dHc]; // 区画の外の距離
          const dAt = (u) => { const f = (u - cx) / RIDE_CH, D = (k) => (k === 0 ? dHc : dN[k < 0 ? 0 : 1] == null ? dHc : dN[k < 0 ? 0 : 1]); if (f < -1 || f > 1) return D(f); return f < 0 ? dHc + (D(-1) - dHc) * -f : dHc + (D(1) - dHc) * f; };
          const KE = R._ksE || (R._ksE = new Map()), eg = (i, v) => { const k = Math.round(sOf(x0 + i * RIDE_CH) / 10) * 4 + (rightS ? 1 : 0); let e = KE.get(k); if (!e) KE.set(k, e = { d: v, y: null }); return e; }, eA = dN[0] == null ? null : eg(0, dHs), eB = dN[1] == null ? null : eg(1, dHe); // さかいの位置と高さは、先に作った区画に合わせる
          KS = KOUSOKU.put({ g, M, x0, zc, s, eA, eB, up: (u) => Math.max(-1e9, ...hxP.map((p) => MATAGI.lift(p, u, s))), hAt: (u) => { const H = hwAt(u, s); return H && H.k > 0.5 ? H.h : null; }, dA: eA && Math.abs(eA.d - dHs) < 40 ? eA.d : dHs, dC2: dHc, dB: eB && Math.abs(eB.d - dHe) < 40 ? eB.d : dHe, dAt, G: GH, cvU, endA: dN[0] == null, endB: dN[1] == null, grass: grassHex(R, '#6f7f50'), med: grassHex(R, '#5d7046'), hedge: { spring: '#6f8f4a', summer: '#4f7038', autumn: '#5c6f3c', winter: '#5b6640' }[SEASON] || '#5c6f3c', sn: snowAmt(R, 0) > 0.5, light: LIGHT(), uW: ((R.dir || 1) * sOf(x0) % 20 + 20) % 20 - x0 }); }
        if (hK === 2) { /* 橋脚は PORT.expr */ }
        else if (rnd() < 0.7 && KS) for (let k = 0, nk = 1 + Math.floor(rnd() * 3); k < nk; k++) { const n0 = g.children.length, cxz = x0 + 5 + rnd() * (RIDE_CH - 10), zHp = zHx(cxz), sd = rnd() < 0.5 ? -1 : 1, lz = zHp + sd * (4.6 + (rnd() < 0.5 ? 0 : 3.6)); if (Math.abs(lz - zc) > 55 || Math.abs(GH(cxz, lz) - GH(cxz, zHp)) > 0.6) continue; /* v15.78f77 斜面で車線が地面に埋まる所には車を置かない（種川で屋根だけが赤い逆三角形に見えた） */ carQ(g, cxz, lz, (sd * s > 0 ? Math.PI : 0) - (KS ? KS.dir(cxz) : 0), pick(['#e8e4da', '#b91c1c', '#1e3a8a', '#d6d3c8', '#3f6212', '#f5f5f0']), rnd() < 0.3 ? 'bus' : 'car', 1);
          for (let k2 = n0; k2 < g.children.length; k2++) { const o = g.children[k2]; if (KS) { o.position.y += KS.Y(cxz) - 0.05; o.userData.noLift = true; o.userData.cvS = true; delete o.userData.lx; continue; } o.position.y += -0.36; put(o, cxz, zHp); } } }
      if (ydC) for (let k = nOvr; k < g.children.length; k++) g.children[k].userData.ovr = 1; // v15.78f165 ヤードの中でも、並ぶ線路と高架は残す
      fldB.push(...siteB); // v15.78f155 工場・学校の構内には、野の草や空き地を置かない
      if (ydC && Q()) { const o2 = row && row[s === (R.dir || 1) ? 33 : 31] < 40 && row[s === (R.dir || 1) ? 33 : 31] > 0 && (row[s === (R.dir || 1) ? 34 : 32] & 7) ? row[s === (R.dir || 1) ? 33 : 31] * 5 : 0; FRT.add({ G, R, x0, s, L: RIDE_CH, sOf, F: R.F, sideH, crx: isCross ? crx : null, dbl: dbl && Math.sign(R.dz2) === s, skip: ydSkip, oq: [realRail ? [Math.abs(zO - zc), oW / 2 + 2.4] : [o2, o2 ? 3.6 : -1], ...(realHwy ? [[Math.abs(zH - zc), hW / 2 + 3]] : [])], oqN: [-1, 1].map((e) => { const r = landRowAt(R, sOf(cx + e * RIDE_CH)), k = s === (R.dir || 1) ? 33 : 31; return r && r.length > 34 && r[k] > 0 && r[k] < 40 && (r[k + 1] & 7) ? [[r[k] * 5, 4.6]] : []; }) /* となりの区画の並ぶ線路 */, snowy: snowAmt(R, 0) > 0.4 }); } // v15.78f165 貨物ヤード・機関区
      if (row && !R.show && !tun && !brg && !inStation && !arr && Q()) PORT.yard({ g: gSide, R, x0, zc, s, L: RIDE_CH, sOf, sideH, GH, hsOf, cvU, F: R.F, snowy: snowAmt(R, 0) > 0.4, clsAt, onRoad, inWet, dbl: dbl && Math.sign(R.dz2) === s, crx: isCross ? crx : null }); // v15.78f160 港の手前
      if (((CHA && R.tea && !R.show) || hataQ) && !tun && !brg && tGA[s]) { const Q3 = tGA[s], sc = new Map(), shq = (u) => { const k = Math.round(u / 5) * 5; let q = sc.get(k); if (q === undefined) sc.set(k, q = sideH(k, s) || null); return q; };
        const hsB = []; for (const o of g.children) { const p = o.position; if (o.userData.lx != null && Math.abs(p.z - zc) > 10) hsB.push([o.userData.lx, o.userData.lz]); }
        if (hataQ) { const n = new Map(); for (const q of hsB) { const k = q[0].toFixed(1) + '|' + q[1].toFixed(1); n.set(k, (n.get(k) || 0) + 1); } const L = []; for (const [k, v] of n) { const [a, b] = k.split('|').map(Number); L.push([a, b, v > 5 ? 8.5 : 2.6]); } hsB.length = 0; hsB.push(...L); } // v15.78f423 家（部品が多い）のまわりは、庭の分だけ畑をあける
        const pO = { pos: Q3.pos, fv: Q3.wd, nd: Q3.nd, U: Array.from({ length: Q3.nu }, (_, k) => x0 + k * RIDE_CH / (Q3.nu - 1)), DU: Q3.DU, s, sOf, d0: 9.5, tea: (u, d) => { if (d < 150) return chaS.some(([a, b]) => d >= a && d < b); const q = shq(u), c = q ? clsAt(q, d) : 0; return (c === 4 && !hataQ) || c === 2; }, free: (u, d) => { const z = zc + s * d, q = shq(u), rd = q && q.road, W = q && q.wt; return !onRoad(z, 2.2) && !inFld(u, z) && !(rd && Math.abs(d - rd.d) < rd.w / 2 * rd.m + 3) && !(W && d > W.d - 5 && d < W.d + W.w + 5) && !hsB.some(([a, b, r]) => Math.abs(a - u) < (r || 2.6) && Math.abs(b - z) < (r || 2.6)); }, cut: (u) => cutK(u, s).d, season: SEASON, light: LIGHT(), G, M }; if (hataQ) { pO.land = pO.tea; pO.hon = hataH; pO.freeR = (u, d) => { const z = zc + s * d, q = shq(u), rd = q && q.road, W = q && q.wt; return !(rd ? Math.abs(d - rd.d) < rd.w / 2 * rd.m - 0.4 : onRoad(z, 0.2)) && !(W && d > W.d - 5 && d < W.d + W.w + 5) && !hsB.some(([a, b, r]) => Math.abs(a - u) < r && Math.abs(b - z) < r); }; /* 農道は、道のふちまでつなぐ */ if (isCross) { pO.crx = crx; pO.crL = crLen[s] || 0; } HATA.plant(pO); } else CHA.plant(pO);
        for (const [a, b] of chaS) { const q = [x0, x0 + RIDE_CH, Math.min(zc + s * a, zc + s * b), Math.max(zc + s * a, zc + s * b)]; (gSide.userData.tsuL = gSide.userData.tsuL || []).push(q); } }
      if (gOKs && !brg && !inRiverBrg && !rvP && !valley && !arr && !cv0Lots(R, cx)) YARD.lots({ g: gSide, R, x0, zc, s, L: RIDE_CH, GH, clsAt, sideH, onRoad, inFld: chaS.length ? (x, z) => inFld(x, z) || chaS.some(([a, b]) => Math.abs(z - zc) >= a - 1 && Math.abs(z - zc) < b + 1) : inFld, fldB, cvU, crW: isCross ? crx : null, sOf, ownR, gtL, dbl: dbl && Math.sign(R.dz2) === s, crx: isCross ? crx : null, season: SEASON, urban: R.urban || 0, pick0: (A, q) => A[Math.floor(q * A.length) % A.length] }); // v15.78f148 線路ぎわの空き地に、菜園・駐車場・資材置き場など
      for (const e of snT) { if (e.s !== s) continue; const z = zc + s * e.d, sh = sideH(e.u, s), W = sh && sh.wt, K2 = snB[e.kd === 'kaju' ? 'kaju' : e.ced ? 'cedarS' : e.d > 60 ? 'bareF' : 'bare']; if (onRoad(z, 3) || inFld(e.u, z) || (sh && sh.road && Math.abs(e.d - sh.road.d) < sh.road.w / 2 * sh.road.m + 4) || (W && e.d > W.d - 3 && e.d < W.d + W.w + 3)) continue; // v15.78f142 雪の山の林
        snCard(e, K2); }
      for (const [a, b] of chaS) if (a >= 26 || hataQ) fldB.push([x0, x0 + RIDE_CH, Math.min(zc + s * a, zc + s * b), Math.max(zc + s * a, zc + s * b)]); // v15.78f413 茶畑には、このあとの草や木を置かない（林の木を植えたあとで）
      if (gOKs) { const sv = srnd, hq = (k) => Math.abs(Math.sin((x0 + k * 13.7) * 12.9898 + s * 4.1 + k * 78.233) * 43758.5453) % 1; // v15.78f126 川岸の草やぶ（乱数の順はもどす）
        for (let k = 0; k < 12; k++) { const u = x0 + hq(k) * RIDE_CH, sh = sideH(u, s), W = sh && sh.wt; if (!rvP && !W) continue; const want = 5.5 + hq(k + 40) * 7; let prev = null; for (let d = 11; d < 170; d += 2.5) { let q = rvP ? rvD(u, s, d) : 1e3; if (W) q = Math.min(q, Math.max(W.d - d, d - W.d - W.w)); if (prev != null && (prev - want) * (q - want) <= 0 && clsAt(sh, d) !== 7 && hq(k + 80 + d) < 0.7) { srnd = Math.floor(hq(k + d) * 2e9) + 1; const n0 = g.children.length, x = u, z = zc + s * d, f = 0.3 + hq(k + 120) * 0.35; if (!inFld(x, z) && !(sh && sh.road && Math.abs(d - sh.road.d) < (sh.road.w / 2 + 2.4) * sh.road.m)) /* v15.78f231 道の上には置かない */ tree(g, vb, x, z, R, pick, 'bush'); for (const o of g.children.slice(n0)) { o.scale.multiplyScalar(f); o.position.y = -1.12; } } prev = q; } }
        // v15.78f138 背の高い草・川ぞいの木・川原の石。川のそばと荒れ地に、まとまりを作って置く（一面の草地がゴルフ場のように見えていた）
        const rO = (x, z) => { const u = x, d = Math.abs(z - zc), sh = sideH(u, s), W = sh && sh.wt; let q = rvP ? rvD(u, s, d) : 1e3; if (W) q = Math.min(q, Math.max(W.d - d, d - W.d - W.w)); return [q, sh ? clsAt(sh, d) : 0, sh]; }, offR = (sh, d, z) => !(sh && sh.road && Math.abs(d - sh.road.d) < sh.road.w / 2 * sh.road.m + 2.2) && !onRoad(z, 2.2);
        if (R._iwa && R._iwa[s]) { const iw = R._iwa[s]; if (snowAmt(R, 0) < 0.45) for (let k = 0; k < 70; k++) { const x = x0 + (k + hq(k + 17700)) / 70 * RIDE_CH, d = iw.foot(x), z = d == null ? 0 : zc + s * (d - 0.05 - hq(k + 17800) * 0.3); if (d == null || GH(x, zc + s * 14, 1) > 4.2 /* 壁の上には生やさない */ || hq(k + 17900) < 0.25 || onRoad(z, 1)) continue; srnd = Math.floor(hq(k + 18000) * 2e9) + 1; weed(g, x, z, R, hq(k + 18100), false, true, 0.28 + hq(k + 18200) * 0.4); } /* v15.78f258 岩のすそに小さな草 */ for (let k = 0; k < 190; k++) { const x = x0 + hq(k + 17000) * RIDE_CH, d = 5.7 + (dbl && Math.sign(R.dz2) === s ? 4 : 0) + Math.pow(hq(k + 17100), 1.3) * 12, w = iw(x, d), nr = Math.max(iw(x - 1.7, d), iw(x + 1.7, d), iw(x, d - 1.3), iw(x, d + 1.3)), z = zc + s * d; if (nr < 0.25 || (w > 0.55 && hq(k + 17200) > 0.16) || onRoad(z, 2)) continue; srnd = Math.floor(hq(k + 17300) * 2e9) + 1; if (k % 3 === 0 || w > 0.3 /* v15.78f258 岩の上は草だけ（茂みは、岩のでこぼこに欠けて切り紙のように見えた） */) { const n1 = g.children.length; weed(g, x, z, R, hq(k + 17400), false, true, 0.7 + hq(k + 17500) * 0.5); if (w > 0.3) for (const o of g.children.slice(n1)) o.position.y += 0.35 * w; continue; } const n0 = g.children.length, f = 0.2 + hq(k + 17600) * 0.24; tree(g, vb, x, z, R, pick, 'bush'); for (const o of g.children.slice(n0)) { o.scale.multiplyScalar(f); o.position.y = -1.15 + (o.position.y + 1.15) * f; o.position.x = x + (o.position.x - x) * f; o.position.z = z + (o.position.z - z) * f; } } } // v15.78f217 岩のふちと割れ目の、小さなやぶと草
        for (let k = 0; k < 74; k++) { const x = x0 + hq(k + 300) * RIDE_CH, d = 9.5 + Math.pow(hq(k + 400), 1.45) * 125, z = zc + s * d, cl = fbm(x / 21 + 3, s * d / 15 + 8), pk = hq(k + 500); if (pk > smo((cl - 0.3) / 0.2)) continue; /* 重い計算の前に、まばらな所を先に落とす */ const [q, c, sh] = rO(x, z); if (q < 1.5 || c === 7 || c === 14 || c === 15 || !offR(sh, d, z)) continue; const riv = q < 42, wild = c !== 8; if (!riv && !wild) continue;
          const p = riv ? (q < (rvP ? 9 : 6) ? 0.12 : q < 16 ? 1.0 : 0.62) * smo((cl - 0.3) / 0.2) : 0.6 * smo((cl - 0.42) / 0.16); if (pk > p || inFld(x, z)) continue; for (let j = 0, nj = 2 + Math.floor(hq(k + 640) * 3); j < nj; j++) { const x2 = x + (j ? (hq(k * 5 + j + 900) - 0.5) * 5 : 0), z2 = z + (j ? (hq(k * 5 + j + 1300) - 0.5) * 4 : 0); if (j && (inFld(x2, z2) || !offR(sideH(x2, s), Math.abs(z2 - zc), z2) || x2 < x0 || x2 > x0 + RIDE_CH)) continue; if (isCross && Math.abs(x2 - crx) < 4.5 && Math.abs(z2 - zc) < (crLen[s] || 0) + 4) continue; /* v15.78f284 踏切の道の上に、よしが生えていた */ weed(g, x2, z2, R, hq(k * 5 + j + 1700), riv && q < 14, d < 55, (d < 20 ? 0.45 + 0.4 * (d - 9.5) / 10.5 : 1) * (j ? 0.6 + hq(k + j + 2100) * 0.4 : 1)); } /* 2〜4株のまとまり */ }
        // v15.78f344 水ぎわのよしの帯：池・湖・ゆるい川の岸に、とぎれとぎれの長い群れ。一部は浅い水の中に立つ（岸の線が、切り紙のようになめらかだった）
        if ((rvP || sideH(cx, s)?.wt) && !brg) { const nY = LIGHT() ? 22 : 62, rocky = rvP && (R.hilly || 0) > 0.5, yG = (x, d) => GH(x, zc + s * d) - 1.07; for (let k = 0; k < nY; k++) { const x = x0 + (k + hq(k + 2300)) / nY * RIDE_CH, cl = fbm(x / 26 + 61, s * 3.7 + 5) + (rocky ? -0.1 : 0.04); if (cl < 0.44) continue; const sh = sideH(x, s), W = sh && sh.wt, lv = (() => { const a = W ? wLv(x, s, sh) + 0.95 : null; return rvP ? (a == null ? rvY(x, s) : a + (rvP.yW - a) * rvK(x)) : a; })(); if (lv == null) continue;
          let pq = null, n = 0; for (let d = 9.5; d < 150 && n < 2; d += 2) { const q = rO(x, zc + s * d)[0]; if (pq != null && (pq > 0) !== (q > 0)) { n++; const e = q > 0 ? 1 : -1; /* e＝陸の向き */ let a = d - (q > 0 ? 2 : 0), b = null; for (let t = 0; t < 12; t++) { if (yG(x, a) > lv) { b = a; break; } a += e; if (a < 9) break; } if (b == null) { pq = q; continue; }
              const c = clsAt(sh, b + e * 2), rise = yG(x, b + e * 2) - lv, z0 = zc + s * b; if (c === 7 || c === 14 || c === 15 || rise > 2 || !offR(sh, b + e, z0) || (isCross && Math.abs(x - crx) < 5 && b < (crLen[s] || 0) + 6)) { pq = q; continue; } /* 護岸や急な崖には生やさない */
              const th = smo((cl - 0.44) / 0.16); for (let j = 0; j < (b > 55 ? 1 : 2) + (th > 0.6 ? 1 : 0); j++) { const o = (hq(k * 7 + j + 2400) - 0.42) * (1.2 + th * 2.4), dd = b + e * o, zz = zc + s * dd; if (dd < 9 || inFld(x, zz) || yG(x, dd) < lv - 0.7) continue; const n0 = g.children.length; weed(g, x, zz, R, hq(k * 7 + j + 2500 + n * 40), true, false, (dd < 18 ? 0.42 + 0.03 * (dd - 9) : 0.75) * (0.5 + 0.5 * th) * (0.8 + hq(k * 7 + j + 2600) * 0.4)); for (const m of g.children.slice(n0)) { m.position.y -= 0.12; slim(m, 0.7); } } }
            pq = q; } } }
        if (rvP || sideH(cx, s)?.wt) { for (let k = 0; k < 14; k++) { const x = x0 + hq(k + 700) * RIDE_CH, d = 26 + hq(k + 720) * 120, z = zc + s * d; if (fbm(x / 34 + 11, s * d / 30 + 2) < 0.47) continue; const [q, c, sh] = rO(x, z); if (q < 6 || q > 42 || c === 1 || c === 2 || c === 4 || c === 7 || c === 14 || c === 15 || !offR(sh, d, z) || inFld(x, z)) continue; srnd = Math.floor(hq(k + 740) * 2e9) + 1; const n0 = g.children.length, bam = R.region !== 'hokkaido' && !(SNOW_LAT >= 39.5) && fbm(x / 60 + 40, s * d / 60) > 0.52; if (bam && k % 3) continue; for (let j = 0; j < (bam ? 7 : 1); j++) tree(g, vb, x + (j ? (rnd() - 0.5) * 9 : 0), z + (j ? (rnd() - 0.5) * 7 : 0), R, pick, bam ? 'bamboo' : 'broad'); for (const o of g.children.slice(n0)) { o.scale.multiplyScalar(bam ? 0.75 + rnd() * 0.2 : 0.5 + hq(k + 760) * 0.3); if (bam) { const tk = !!o.geometry.userData.take, wd = tk ? 1 + rnd() * 0.15 : 1.35 + rnd() * 0.5; o.scale.x *= wd; o.scale.z *= wd; const v = new T.Color(o.userData.col).multiplyScalar((tk ? 0.86 + rnd() * 0.16 : 0.66 + rnd() * 0.16) * (o.material === M.trees.bS ? 1.3 : 1)); o.userData.col = `#${v.getHexString()}`; } } /* 竹は株をよせて、やぶに */ }
          if (h2 >= 25 || h1 >= 20) for (let k = 0; k < 16; k++) { const x = x0 + hq(k + 800) * RIDE_CH, d = 13 + hq(k + 820) * 80, z = zc + s * d; if (hq(k + 840) > 0.75) continue; const [q] = rO(x, z); if (q > 8 || q < -5) continue; const w = 0.7 + Math.pow(hq(k + 860), 3) * 2.6, m = new T.Mesh(rockGeo(k % 4), M.vc), gy = GH(x, z); m.userData.col = ['#8d897e', '#7d7a72', '#9a958a', '#86806f'][k % 4]; m.userData.noLift = true; m.userData.rock = 1; m.position.set(x, 0, z); m.rotation.y = hq(k + 880) * 6.28; m.scale.set(w, w * 0.8, w); m.userData.gy = gy; const c0 = cvU(x, z); m.position.set(c0[0], gy - 1.07 - gSide.position.y - w * 0.1, c0[1]); g.add(m); } }
        // v15.78f268 向こう岸の木の帯。1970年代の空中写真（江の川・球磨川）では、山ぎわは林が水ぎわまで来て、田と川の間にも細い木の帯がつづく（芝生の斜面に木が1本ずつ立っていた）。白い河原の広い所はあける
        const fvAt = (x, d) => { const G = tGrid[s]; if (!G || !G.fv) return 0; const a = Math.max(0, Math.min(G.nu - 1, Math.round((x - x0) / RIDE_CH * (G.nu - 1)))), D = G.DU[a]; let b = 0; while (b < G.nd - 2 && D[b + 1] < d) b++; return G.fv[a * G.nd + b]; };
        if (rvP || sideH(cx, s)?.wt) { const N = LIGHT() ? 13 : 24, snB2 = snowAmt(R, 0) > 0.45; for (let i = 0; i < N; i++) { const x = x0 + (i + hq(i + 21000)) / N * RIDE_CH; let wet = false, d0 = 0; for (let d = 9; d < 150; d += 3) { const q = rO(x, zc + s * d)[0]; if (q < -1) { wet = true; d0 = 0; } else if (wet && !d0 && q > 0) d0 = d; }
            if (!wet || !d0 || d0 < 24) continue; const yE = GH(x, zc + s * d0), rise = Math.max(GH(x, zc + s * (d0 + 24)), GH(x, zc + s * (d0 + 38))) - yE, n = fbm(x / 38 + 23, s * 5 + d0 / 60), hk = smo((rise - 3) / 8) * smo((n - 0.22) / 0.26), hill = hk > 0.25, bare = fbm(x / 70 + 61, s * 9); if (!hill && (n < 0.4 || bare > 0.6)) continue; // 平らな岸は、とぎれる所も作る
            const st = 4 + (hill ? 3 : 5) * hq(i + 21100) + (bare > 0.55 ? 7 : 0), bam = R.region !== 'hokkaido' && !(SNOW_LAT >= 39.5) && fbm(x / 60 + 40, s * d0 / 60) > 0.53;
            for (let j = 0, nj = hill ? 1 + Math.round(hk * 5) : 3; j < nj; j++) { const kx = hq(i * 7 + j + 21200), x2 = x + (hq(i * 7 + j + 21400) - 0.5) * 4, d = d0 + st + (j ? 2 + (j - 1 + kx) * (hill ? 5.5 : 3) : 0), z = zc + s * d; if (d > 165 || x2 < x0 || x2 > x0 + RIDE_CH) continue; const [q, c, sh] = rO(x2, z); if (q < 1.8 || c === 7 || c === 14 || c === 15 || !offR(sh, d, z) || inFld(x2, z) || (j && fvAt(x2, d)) /* もう森の絵になっている山には足さない */ || (!hill && j && (c === 1 || c === 2 || c === 4) && q > 12)) continue; if (Math.abs(GH(x2, zc + s * (d + 1.8)) - GH(x2, zc + s * (d - 1.8))) > (snB2 ? 2.3 : 2.7) || (!j && fbm(x2 / 9 + 51, s * 3) < 0.46)) continue; /* がけの面には立てない。水ぎわの低木は、とぎれとぎれに */ srnd = Math.floor(hq(i * 7 + j + 21600) * 2e9) + 1;
              const kd = j === 0 || kx < 0.2 ? 'bush' : bam && kx < 0.68 ? 'bamboo' : hill && kx > 0.82 && !snB2 ? 'cedar' : 'broad', n0 = g.children.length; tree(g, vb, x2, z, R, pick, kd); const f = kd === 'bush' ? 0.38 + Math.pow(hq(i * 7 + j + 21800), 1.6) * 0.95 : kd === 'broad' ? 0.42 + hq(i * 7 + j + 21800) * 0.36 : kd === 'bamboo' ? 0.7 + hq(i * 7 + j + 21800) * 0.3 : 0.5 + hq(i * 7 + j + 21800) * 0.35;
              for (const o of g.children.slice(n0)) { o.scale.multiplyScalar(f); if (kd === 'bamboo') { const tk = !!o.geometry.userData.take; o.scale.x *= tk ? 1.08 : 1.6; o.scale.z *= tk ? 1.08 : 1.6; const v = new T.Color(o.userData.col).multiplyScalar((tk ? 0.86 : 0.66) + hq(i * 7 + j + 22000) * 0.2); o.userData.col = `#${v.getHexString()}`; } else if (kd === 'broad' && SEASON !== 'spring' && SEASON !== 'summer' && R.region !== 'hokkaido' && SNOW_LAT < 37 && hq(i * 7 + j + 22200) < 0.5) { o.material = M.trees.broad; o.userData.col = ['#7f8f5c', '#74855a', '#8a9a66'][(i + j) % 3]; } /* 西の川岸は、かし・くすの緑を半分 */ } } } }
        for (const b of bars) if (b.s === s) for (let k = 0, nK = Math.round(Math.min(LIGHT() ? 20 : 44, 13 + b.hl * b.hw / 32)); k < nK; k++) { const rk = k > nK * 0.45, cl = 1 + Math.floor(b.hs(k + 20) * 3), v = b.put(rk ? 0.35 + b.hs(k + 20) * 0.58 : Math.min(0.72, b.hs(cl + 11) * 0.55 + (b.hs(k + 31) - 0.5) * 0.22), rk ? b.hs(k + 40) * 6.28 : b.hs(cl + 14) * 6.28 + (b.hs(k + 52) - 0.5) * 0.7); if (!v) continue; const n0 = g.children.length, c0 = cvU(v[3], zc + s * v[4]); if (rk) { const w = 0.28 + Math.pow(b.hs(k + 60), 3) * 1.1, m = new T.Mesh(rockGeo(k % 4), M.vc); m.userData.col = ['#8d897e', '#7d7a72', '#9a958a', '#86806f'][k % 4]; m.rotation.y = b.hs(k + 80) * 6.28; m.scale.set(w, w * 0.8, w); g.add(m); } else weed(g, v[0], v[2], R, b.hs(k + 100), true, false, 0.55 + b.hs(k + 120) * 0.35); for (const o of g.children.slice(n0)) { o.userData.noLift = true; o.userData.rock = 1; o.position.set(c0[0], v[1] - 0.08 - gSide.position.y, c0[1]); } } // 州の上の草と石
        // v15.78f139 手前の低い草：線路から45mまで、地面と同じ色の小さな草の株をまばらに（草地に丈がなく、じゅうたんのように見えていた）。1つの形にまとめて作る
        if (tGrid[s] && M.trees.turf) { const TG = tGrid[s], cr = isCross ? crLen[s] || 0 : 0; for (let k = 0; k < 460; k++) { const h1 = hq(k * 3 + 3001), h2 = hq(k * 3 + 3002), h3 = hq(k * 3 + 3003), d = 5.2 + Math.pow(h2, 1.4) * 33, fu = h1 * (TG.nu - 1.001), a = Math.floor(fu), x = x0 + fu * 5, z = zc + s * d, cl = fbm(x / 9 + 13, s * d / 7 + 4); if (h3 > smo((cl - 0.28) / 0.3)) continue; if (ydC && clsAt(sideH(x, s), d) >= 17 && h1 * 7919 % 1 > 0.12) continue;
            const Dd = TG.DU[a]; let b = 0; while (b < TG.nd - 2 && Dd[b + 1] < d) b++; const p = a * TG.nd + b, q = p + TG.nd, shq = sideH(x, s), c = clsAt(shq, d), stp = Math.abs(TG.pos[(p + 1) * 3 + 1] - TG.pos[p * 3 + 1]) / Math.max(0.3, Dd[b + 1] - Dd[b]); if (UMIGAN && shq && shq.shore != null && shq.shore < 40 && (d > shq.shore - 4.5 || stp > 0.55)) continue; /* v15.78f419 護岸の上や急な土手に、草の株がぽつぽつ浮いて見えた */ if (c === 11 || c === 14 || c === 15 || (c === 7 && h3 > 0.35) || (R.urban > 0.3 && (c === 7 || c === 8 || c === 9) && h3 > 0.1) || TG.rvd[p] < 4 || TG.fv[p] || onRoad(z, 1.0) || (cr > 0 && Math.abs(x - crx) < 5 && d < cr + 4) || inFld(x, z) || inPlot(x, d)) continue;
            const gu = fu - a, gd = Math.max(0, Math.min(1, (d - Dd[b]) / Math.max(0.01, Dd[b + 1] - Dd[b]))), L = (A, n, o) => (A[p * n + o] * (1 - gd) + A[(p + 1) * n + o] * gd) * (1 - gu) + (A[q * n + o] * (1 - gd) + A[(q + 1) * n + o] * gd) * gu, X = L(TG.pos, 3, 0), Y = L(TG.pos, 3, 1), Z = L(TG.pos, 3, 2), v = 0.98 + (hq(k + 5003) - 0.5) * 0.45, dry = hq(k + 5301) < 0.25 ? 1 : 0, C = [L(TG.col, 3, 0) * v * (dry ? 1.22 : 1), L(TG.col, 3, 1) * v * (dry ? 1.1 : 1.04), L(TG.col, 3, 2) * v * 0.9], w = 0.55 + hq(k + 5601) * 0.8, hh = Math.min(0.7, 0.24 + (d - 5) * 0.03) * (0.7 + hq(k + 5901) * 0.7), r0 = hq(k + 6201) * 3.14, vt = Math.floor(h1 * 997) & 1;
            for (let j = 0; j < 2; j++) { const ax = Math.cos(r0 + j * 1.571) * w / 2, az = Math.sin(r0 + j * 1.571) * w / 2, n0 = tuftP.length / 3; for (const [e, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { tuftP.push(X + ax * e, Y - 0.1 + y * (hh + 0.1), Z + az * e); tuftN.push(0, 1, 0); tuftU.push((vt + (e + 1) / 2) / 2, y); tuftC.push(C[0], C[1], C[2]); } tuftI.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3, n0, n0 + 2, n0 + 1, n0, n0 + 3, n0 + 2); } } }
        // v15.78f266 土手や切り通しの、空との境になる所（窓から見て、その向こうが低くなる肩）に、草の穂先をならべる。定規で切ったような線に見えていた
        if (tGrid[s] && M.trees.turf && snowAmt(R, 0) <= 0.45) { const TG = tGrid[s], nd = TG.nd, cr = isCross ? crLen[s] || 0 : 0, N = LIGHT() ? 70 : 150; for (let k = 0; k < N; k++) { const fu = (k + hq(k + 9001)) / N * (TG.nu - 1.001), a = Math.floor(fu), gu = fu - a, Da = TG.DU[a], Db = TG.DU[a + 1] || Da, Y = (b) => TG.pos[(a * nd + b) * 3 + 1] * (1 - gu) + TG.pos[((a + 1) * nd + b) * 3 + 1] * gu, D = (b) => Da[b] * (1 - gu) + Db[b] * gu;
            let y0 = null, mx = -9, cb = -1, rvC = false; /* v15.78f283 線路と同じ高さの岸でも、水ぎわへ落ちる肩には草を */ for (let b = 0; b < nd - 1 && D(b) < 70; b++) { const d = D(b); if (d < 4.5) continue; const y = Y(b); if (y0 == null) y0 = y; const an = (y - y0 - 3.0) / d; if (an > mx) { mx = an; const e = (Y(b + 1) - y0 - 3.0) / D(b + 1); if (e < an - 0.004 && (y - y0 > 1.7 || (y - y0 > -4 && TG.rvd && d > 5 && Math.min(...[1, 2, 3, 4].map((j) => TG.rvd[a * nd + Math.min(nd - 1, b + j)])) < 1.5 && y - Math.min(...[1, 2, 3, 4].map((j) => Y(Math.min(nd - 1, b + j)))) > 1.2))) { cb = b; rvC = y - y0 <= 1.7; } } else if (cb >= 0 && D(b) > D(cb) + 7) break; }
            if (cb < 0) continue; const x = x0 + fu * 5; { const q = sideH(x, s); if (UMIGAN && q && q.shore != null && q.shore < 40 && D(cb) > q.shore - 4 && hsOf(x, s) <= UMH) continue; } /* v15.78f419 護岸の壁のきわは、穂先をならべない（壁の上に、等間隔に浮いて見えた） */ let d = D(cb), sh = -1; for (const e of [0, -1, -2, -3]) if (!onRdX(x, 0.5)(zc + s * (d + e), 0.4)) { sh = -e; break; } if (sh < 0) continue; d -= sh; const z = zc + s * d, c = clsAt(sideH(x, s), d); /* 肩のすぐ先が道の所は、道の手前へ寄せる */ if (c === 14 || c === 15 || c === 7 || (R.urban > 0.3 && (c === 8 || c === 9)) || (cr > 0 && Math.abs(x - crx) < 6 && d < cr + 4) || (inFld(x, z) && inFld(x, z - s * 1.6)) || inPlot(x, d)) continue; const p = a * nd + cb, q = p + nd; if (TG.rvd[p] < (rvC ? 3.6 : 4)) continue; const fo = TG.fv[p] || TG.fv[q] ? 1 : 0;
            const gC = fo ? tcol(SEASON === 'winter' ? '#8a7c5c' : SEASON === 'autumn' ? '#7d7a44' : SEASON === 'spring' ? '#6d8a40' : '#4f7434') : null, cl = fbm(x / 6 + 31, s * 4 + 7) + fo * 0.08, tall = smo((cl - 0.45) / 0.22), low = smo((0.44 - cl) / 0.16), g2 = fbm(x / 2.6 + 57, s * 3 + 1), n = g2 < 0.36 ? (rvC ? 1 : 0) : tall > 0.3 && g2 > 0.5 ? 3 : low > 0.6 ? 1 : 2, hv = 0.55 + 1.1 * smo((g2 - 0.36) / 0.34); /* 高さとすき間をばらす（生け垣のようにそろって見えた） */ for (let j = 0; j < n; j++) { const e = k * 7 + j * 1301 + 9203, of = rvC ? (hq(e) - 0.35) * 0.6 : (hq(e) - 0.62) * 1.5, f2 = Math.max(0, Math.min(nd - 2, d + of < D(cb) ? cb - 1 : cb)), t = Math.max(0, Math.min(1, (d + of - D(f2)) / Math.max(0.01, D(f2 + 1) - D(f2)))), I3 = (A, o) => { const g2 = (b) => A[(a * nd + b) * 3 + o] * (1 - gu) + A[((a + 1) * nd + b) * 3 + o] * gu; return g2(f2) * (1 - t) + g2(f2 + 1) * t; }, X = I3(TG.pos, 0) + (hq(e + 1) - 0.5) * 0.5, Yy = I3(TG.pos, 1), Z = I3(TG.pos, 2), v = 0.86 + hq(e + 2) * 0.4, w = (0.8 + hq(e + 3) * 0.8) * (1 + 0.4 * tall) * (rvC ? Math.min(1, 0.3 + d / 16) : 1), hh = (0.2 + 0.42 * hq(e + 4)) * hv * (1 + 1.3 * tall) * (1 - 0.5 * low) * Math.min(1.25, 0.7 + d / 40), r0 = hq(e + 5) * 3.14, vt = Math.floor(hq(e + 6) * 97) & 1, C = gC ? [gC.r * v, gC.g * v, gC.b * v] : [I3(TG.col, 0) * v, I3(TG.col, 1) * v * 1.03, I3(TG.col, 2) * v * 0.9];
              for (let m = 0; m < 2; m++) { const ax = Math.cos(r0 + m * 1.571) * w / 2, az = Math.sin(r0 + m * 1.571) * w / 2, n0 = tuftP.length / 3; for (const [e2, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { tuftP.push(X + ax * e2, Yy - 0.12 + y * (hh + 0.12), Z + az * e2); tuftN.push(0, 1, 0); tuftU.push((vt + (e2 + 1) / 2) / 2, y); tuftC.push(C[0], C[1], C[2]); } tuftI.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3, n0, n0 + 2, n0 + 1, n0, n0 + 3, n0 + 2); } } } }
        if (tGrid[s]) YARD.wild({ edge: KABE && wlK(cx, s, 1) > 0.5 && wlK(cx, s) < 0.1, G, g: gSide, TG: tGrid[s], R, x0, zc, s, hq, fbm, smo, clsAt, sideH, onRoad, inFld: plotL.length ? (x, z) => inFld(x, z) || inPlot(x, Math.abs(z - zc)) : inFld, crx: isCross ? crx : null, crL: isCross ? crLen[s] || 0 : 0, season: SEASON, snowy: snowAmt(R, 0) > 0.45, old: R.region === 'hokkaido' || SNOW_LAT >= 41, urban: R.urban || 0, sOf }); // v15.78f152 丈のある草むらと季節の花
        srnd = sv; }
      if (R.lm3 && !tun && !inStation && !arr) for (const q of R.lm3) { const u = R.uDep + q.s * (R.dir || 1); if (u < x0 || u >= x0 + RIDE_CH || !q.look || q.look * (R.dir || 1) !== s) continue; landmark(g, vb, q, u, zc, s, R, pick, GH); } // v15.74z19 沿線の神社・寺・城
      if (pondL.length) for (let k = gSide.children.length - 1; k >= nBefore; k--) { const o = gSide.children[k], pw = o.geometry && o.geometry.parameters; if (!o.geometry || (pw && pw.width) || o.userData.pond || (o.userData.noLift && o.userData.lx == null) || !(o.position.x && o.position.z)) continue; const ux = o.userData.lx != null ? o.userData.lx : o.position.x, uz = o.userData.lz != null ? o.userData.lz : o.position.z; o.geometry.computeBoundingSphere(); const sr = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.z); if (sr < 9 && inPond(ux, uz, 0.2)) gSide.remove(o); }
      if (plotL.length) for (let k = gSide.children.length - 1; k >= nBefore; k--) { const o = gSide.children[k], pr = o.geometry && o.geometry.parameters; if (o.userData.noLift && !o.userData.lx && !(o.position.x && o.position.z)) continue; const ux = o.userData.lx != null ? o.userData.lx : o.position.x, uz = o.userData.lz != null ? o.userData.lz : o.position.z, w = pr && pr.width ? pr.width * o.scale.x : 1, dd = pr && pr.depth ? pr.depth * o.scale.z : 0; if (w > 34 || dd > 34 || (w < 0.5 && dd < 0.5 && pr && pr.height > 4)) continue; /* 電柱はのこす */ if (inPlot(ux, Math.abs(uz - zc))) gSide.remove(o); } // v15.78f325 学校・墓地などの敷地に重なった家・小屋・木・やぶは置かない
      if (R.blds && !tun && !inStation && !arr) for (const q of R.blds) { const u = R.uDep + q.s * (R.dir || 1); if (u < x0 || u >= x0 + RIDE_CH || q.look * (R.dir || 1) !== s) continue; bigPlace(g, vb, q, u, zc, s, R, pick, GH, { x0, cvU, pad: q.kd === 'S' ? schPad(q) : null }); } // v15.74k9 本物の位置の学校・病院・墓地・競技場
      for (const [o, pg, x, z] of wallB) if ((z - zc) * s > 0 && inFld(x, z)) pg.remove(o); // v15.78f130 石垣の上のやぶも、法枠の所には置かない（コンクリートの面から葉の切れ端が出ていた：人吉）
      if (KBN && row && !R.show && !tun && !brg && !inStation && !arr && Q()) { const obs = []; for (let k = nBefore; k < gSide.children.length; k++) { const o = gSide.children[k], pr = o.geometry && o.geometry.parameters; if (o.userData.noLift && !o.userData.rock) continue; const x = o.userData.lx != null ? o.userData.lx : o.position.x, z = o.userData.lz != null ? o.userData.lz : o.position.z, hh = pr && pr.height ? pr.height * o.scale.y : 1.6, w = pr && pr.width ? pr.width * o.scale.x : 1.5, dd = pr && pr.depth ? pr.depth * o.scale.z : 1.5; if (hh > 0.7 && !(w > 8 && hh < 2.15) /* 田の区画の箱 */) obs.push([x, Math.abs(z - zc), Math.min(w, 30) / 2, Math.min(dd, 30) / 2, hh]); }
        KBN.add({ g: gSide, zc, s, x0, L: RIDE_CH, sOf, GH, cvU, near: Math.abs(near0 - zc), snowy: snowAmt(R, 0) > 0.4, grass: SEASON === 'autumn' ? ['#8f8748', '#a39a58', '#6f7440'] : SEASON === 'winter' ? ['#8f8560', '#7d7450', '#a1966c'] : ['#5f7f3a', '#6f8f44', '#547235'], seed: R.seed % 997, dens: 0.16, ok: (u, d, r) => { const z = zc + s * d, sh = sideH(u, s), h0 = GH(u, z); if (!sh || sh.yd || sh.port || (sh.shore != null && sh.shore < d + 12) || (isCross && Math.abs(u - crx) < r + 9) || h0 < -4.5 || h0 > 1.2) return false; for (const [a, b] of [[-r, 0], [r, 0], [0, 2.4], [0, -2.4]]) { const c = clsAt(sideH(u + a, s), d + b); if ((c !== 1 && c !== 2) || Math.abs(GH(u + a, z + s * b) - h0) > 0.6 || inWet(u + a, z + s * b)) return false; } for (const t of [0.35, 0.6, 0.85]) if (GH(u, near0 + (z - near0) * t) > h0 + 1.1) return false; if (onRdX(u, r)(z, 2.5) || LM_CLEAR.some((q) => u > q.x0 - r && u < q.x1 + r && z > q.z0 - 3 && z < q.z1 + 3)) return false; return !obs.some(([x, e, w, dd, hh]) => Math.abs(x - u) < w + r - 0.6 && e - dd < d + 2 && e + dd > (hh > 2.3 ? d - 12 : d - 2.2)); } }); } // v15.78f206 田畑に立つ広告の板
      // 地形の上にのせる（家・木はその中心の高さで）
      const kap = (R.F(cx + 10).phi - R.F(cx - 10).phi) / 20, bend = !R.show && !tun && Math.abs(kap) > 1e-4; // v15.78f119 線路の曲がり（1mあたりの角度）
      const toCurve = (o, ux, uz) => { const st = 1 + (uz - zc) * kap; if (st < 0.25) return; // 曲がりの中心より内がわは動かさない
        const L = ((o.geometry && o.geometry.parameters && o.geometry.parameters.width) || 0) * o.scale.x; if ((L > 40 && Math.abs(uz - zc) < 130 && !o.userData.rig /* v15.78f155 建物の壁はのびちぢみさせない（カーブで窓が壁からはみ出した：寺田町） */) || o.userData.cvS) o.scale.x *= Math.min(1.4, st); // 区画いっぱいの田や土手は、外がわで足りない分をのばす
        const da = R.F(ux).phi - F0c.phi, c = Math.cos(da), n = Math.sin(da), q = cvU(ux, uz), ax = o.position.x - ux, az = o.position.z - uz; o.position.x = q[0] + ax * c + az * n; o.position.z = q[1] - ax * n + az * c; if (Math.abs(da) > 1e-4) o.rotateOnWorldAxis(new T.Vector3(0, 1, 0), da); };
      /* v15.78f282 竹の板は、4すみの1つだけ下げ止めがかかって折れ、つぶれて細く見えたので、平らなまま、はばも変えずに斜面にそわせる */ const shear = (o, ux, uz) => { const bm0 = o.material === M.trees.bamboo || o.material === M.trees.bambooS ? 0.99 : 1.3, cl = (v) => Math.max(-bm0, Math.min(bm0, v)), gx = cl((GH(ux + 2, uz) - GH(ux - 2, uz)) / 4), gz = cl((GH(ux, uz + 2) - GH(ux, uz - 2)) / 4); const sg = Math.hypot(gx, gz); if (o.geometry.userData.take) { if (sg < 0.05) return; const B = o.geometry.userData.take, ge = o.geometry.clone(), P = ge.attributes.position, c = Math.cos(o.rotation.y), n = Math.sin(o.rotation.y); ge.userData = {}; for (let k = 0; k < P.count; k++) { const x = B[k * 2] * o.scale.x, z = B[k * 2 + 1] * o.scale.z; P.setY(k, P.getY(k) + ((x * c + z * n) * gx + (z * c - x * n) * gz) / o.scale.y); } o.geometry = ge; return; } /* v15.78f424 竹は1本ずつ、立ったまま根もとの高さへ */ const nx = gx / sg, nz = gz / sg, fl = bm0 < 1 || o.geometry.userData.vol ? 1 : 1 - 0.7 * Math.max(0, Math.min(1, (sg - 0.4) / 0.6)); /* v15.78f262 葉の房を集めた茂みは厚みがあるので、つぶさない */ if (sg < 0.12) return; if (bm0 < 1) o.position.y -= Math.min(0.55, sg * 0.6); /* 根もとの草の下の線が、地面の上に「へ」の字に出ないように */ const ge = o.geometry.clone(), P = ge.attributes.position, c = Math.cos(o.rotation.y), n = Math.sin(o.rotation.y); ge.userData = {}; const vol = !!o.geometry.userData.vol; let ax = 0, az = 0; /* 茂みは、葉の板を1枚ずつ傾けずに上げ下げする（4つの角で1枚） */ for (let k = 0; k < P.count; k++) { if (vol && k % 4 === 0) { ax = az = 0; for (let j = k; j < k + 4 && j < P.count; j++) { ax += P.getX(j) * o.scale.x / 4; az += P.getZ(j) * o.scale.z / 4; } } const x = P.getX(k) * o.scale.x, z = P.getZ(k) * o.scale.z; let wx = x * c + z * n, wz = z * c - x * n; const cut = (wx * nx + wz * nz) * (1 - fl), hx = vol ? ax * c + az * n : null, hz = vol ? az * c - ax * n : 0; wx -= nx * cut; wz -= nz * cut; const kv = vol ? 1 / Math.sqrt(1 + sg * sg) : 1, al = vol ? (hx * nx + hz * nz) * (1 - kv) : 0; wx -= nx * al; wz -= nz * al; /* v15.78f284 急な斜面では、斜面にそった長さで大きさを決める（茂みが斜面の上下に長くのびて、道にかぶって見えた） */ P.setX(k, (wx * c - wz * n) / o.scale.x); P.setZ(k, (wx * n + wz * c) / o.scale.z); P.setY(k, P.getY(k) + Math.max(-9, vol ? (hx * gx + hz * gz) * kv : wx * gx + wz * gz) / o.scale.y); } o.geometry = ge; }; /* v15.78f128 急な斜面ほど、板を斜面の横の向きへ寄せる（斜面の上下の向きの板が大きくななめにひしゃげ、「人」の字に見えた） */ // v15.78f125 茂みと竹は、立ったまま根もとを斜面にそわせる（片がわの根もとが宙に浮き、反対がわは地面が葉を三角に突きぬけていた）
      const treeM = new Set(Object.values(M.trees || {}).flat()); const base = [], steep = new Set(), keyO = (o) => `${Math.round((o.userData.lx != null ? o.userData.lx : o.position.x) * 10)}|${Math.round((o.userData.lz != null ? o.userData.lz : o.position.z) * 10)}`; // v15.78f120 急な山の斜面に家が貼りついて浮いて見えたので、12mで4.5m以上かたむく所の家は建てない
      if (row && !R.show && !tun) for (let k = nBefore; k < gSide.children.length; k++) { const o = gSide.children[k], pr = o.geometry && o.geometry.parameters; if (o.userData.noLift || !pr || !pr.width || !pr.depth) continue; const w = pr.width * o.scale.x, dd = pr.depth * o.scale.z, hh = pr.height * o.scale.y; if (w < 4 || dd < 4 || w > 30 || dd > 30 || hh < 1.4) continue; const ux = o.userData.lx != null ? o.userData.lx : o.position.x, uz = o.userData.lz != null ? o.userData.lz : o.position.z; const nrH = Math.abs(uz - zc) < 60; const tl = Math.max(Math.abs(GH(ux - 6, uz) - GH(ux + 6, uz)), Math.abs(GH(ux, uz - 6) - GH(ux, uz + 6))); if (nrH) { if (tl > 3.4) steep.add(keyO(o)); continue; } /* v15.78f291 線路の近くでも、がけの途中には建てない（飯田の段丘で、家が埋まって屋根だけ出ていた） */ if (peakAt(ux, uz) || tl > (clsAt(sideH(ux, uz >= zc ? 1 : -1), Math.abs(uz - zc)) === 7 ? 4.2 : 2.6)) steep.add(keyO(o)); else if (tl > 0.8 && hh > 1.8 && o.position.y - hh / 2 < 1.2) base.push([o, ux, uz, w, dd, tl]); }
      // v15.78f269 川にかかる家は、部品ごとでなく家まるごと取る（壁だけ消えて、水そうや物置が川原に残っていた。水ぎわにまたがる家も）
      if (row && !R.show && !tun) { const wtA = [-1, 1].some((q) => [x0, cx, x0 + RIDE_CH].some((u) => (sideH(u, q) || {}).wt)); if (rvP || wtA) for (let k = nBefore; k < gSide.children.length; k++) { const o = gSide.children[k], pr = o.geometry && o.geometry.parameters; if (o.userData.noLift || !pr || !pr.width || !pr.depth || treeM.has(o.material)) continue; const w = pr.width * o.scale.x, dd = pr.depth * o.scale.z; if (w < 3 || dd < 3 || w > 34 || dd > 34 || pr.height * o.scale.y < 1.4) continue; const ux = o.userData.lx != null ? o.userData.lx : o.position.x, uz = o.userData.lz != null ? o.userData.lz : o.position.z, c = Math.cos(o.rotation.y), n = Math.sin(o.rotation.y); let hit = false;
        for (const [a, b] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = o.position.x + (a * w * c + b * dd * n) / 2, Z = o.position.z + (b * dd * c - a * w * n) / 2, q = Z >= zc ? 1 : -1, d = Math.abs(Z - zc), W = (sideH(X, q) || {}).wt; if ((W && d > W.d - 2.2 && d < W.d + W.w + 2.2) || (rvP && rvD(X, q, d) < 5)) { hit = true; break; } } if (!hit) { const q = uz >= zc ? 1 : -1, d = Math.abs(uz - zc), sh = sideH(ux, q), W = sh && sh.wt, r = rvP ? rvD(ux, q, d) : W ? Math.max(W.d - d, d - W.d - W.w) : 99; if (r < 22 && d > 12 && GH(ux, uz) - 1.07 - (rvP ? rvY(ux, q) : wLv(ux, q, sh) + 0.95) < 1.15) hit = true; } /* 水面とほとんど同じ高さの川原にも建てない（倉吉） */
        if (hit) steep.add(`${Math.round(ux * 10)}|${Math.round(uz * 10)}`); } }
      if (R.poolL && steep.size) R.poolL = R.poolL.filter((q) => !steep.has(`${Math.round(q.hx * 10)}|${Math.round(q.hz * 10)}`));
      for (const [o, ux, uz, w, dd, tl] of base) if (!steep.has(keyO(o))) { const h = tl * 0.75 + 0.5, b = box(gSide, w + 0.5, h, dd + 0.5, o.position.x, 0, o.position.z, M.stone || M.vc); b.position.y = o.position.y - o.geometry.parameters.height * o.scale.y / 2 + 0.05 - h / 2; b.rotation.copy(o.rotation); b.userData.col = '#9a927e'; b.userData.lx = ux; b.userData.lz = uz; b.receiveShadow = true; } /* v15.78f135 斜面の家の下に石積みの土台（谷がわが宙に浮いていた） */
      if (row && !tun) { const HB = [], TR = []; /* v15.78f254 家の中から生えて屋根をつきぬける木を取り、枝が屋根に深くかかる木は小さくする（置いた後で見るので、乱数の順は変わらない） */
        for (let k = nBefore; k < gSide.children.length; k++) { const o = gSide.children[k], ge = o.geometry; if (!ge || o.userData.noLift || o.userData.keep) continue; if (treeM.has(o.material)) { TR.push(o); continue; } if (o.userData.shr || o.userData.rock || o.material.alphaTest) continue; if (!ge.boundingBox) ge.computeBoundingBox(); const b = ge.boundingBox, w = (b.max.x - b.min.x) * o.scale.x, d = (b.max.z - b.min.z) * o.scale.z, h = (b.max.y - b.min.y) * o.scale.y; if (w < 2.2 || d < 2.2 || h < 1.8 || w > 45 || d > 45) continue;
          const c = Math.cos(o.rotation.y), n = Math.sin(o.rotation.y), mx = (b.max.x + b.min.x) / 2 * o.scale.x, mz = (b.max.z + b.min.z) / 2 * o.scale.z; HB.push([o.position.x + mx * c + mz * n, o.position.z - mx * n + mz * c, w / 2, d / 2, c, n]); }
        const gapH = (x, z) => { let g0 = 1e9, at = null; for (const q of HB) { const dx = x - q[0], dz = z - q[1]; if (Math.abs(dx) + Math.abs(dz) > q[2] + q[3] + 9) continue; const ax = Math.abs(dx * q[4] - dz * q[5]) - q[2], az = Math.abs(dx * q[5] + dz * q[4]) - q[3], g1 = ax < 0 && az < 0 ? Math.max(ax, az) : Math.hypot(Math.max(0, ax), Math.max(0, az)); if (g1 < g0) { g0 = g1; at = q; } } return [g0, at]; }; // 家のふちまでの距離（中はマイナス）
        if (HB.length) for (const o of TR) { const [g0, q] = gapH(o.position.x, o.position.z); if (!q) continue; if (o.scale.y <= 2.2) { if (g0 < 0) gSide.remove(o); continue; } const cr = o.scale.x * 0.46, need = (k) => cr * k - 0.35; if (g0 >= need(1)) continue; if (g0 >= need(0.7) && g0 > 0.5) { o.scale.multiplyScalar((g0 + 0.35) / cr); continue; }
          let best = null; for (const k of [0.85, 0.62]) { const e = Math.max(1, need(k)) + 0.15; for (const [a, b] of [[1, 0.3], [-1, 0.3], [1, -0.4], [-1, -0.4], [0.35, 1], [-0.35, 1], [0.35, -1], [-0.35, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const lx = Math.abs(a) === 1 ? a * (q[2] + e) : a * q[2], lz = Math.abs(b) === 1 ? b * (q[3] + e) : b * q[3], x = q[0] + lx * q[4] + lz * q[5], z = q[1] - lx * q[5] + lz * q[4]; if ((z - zc) * s < 13 || x < x0 || x > x0 + RIDE_CH || onRoad(z, 2) || inFld(x, z) || (isCross && Math.abs(x - crx) < 4) || gapH(x, z)[0] < need(k)) continue; const c = Math.hypot(x - o.position.x, z - o.position.z) + ((z - q[1]) * s < 0 ? 5 : 0); if (!best || c < best[0]) best = [c, x, z, k]; } if (best) break; }
          if (!best || (o.material === M.trees.bush && g0 < 0)) { gSide.remove(o); continue; } o.position.x = o.userData.lx = best[1]; o.position.z = o.userData.lz = best[2]; o.scale.multiplyScalar(best[3]); } } // 家のわき・うらの空いた所へ植えかえる（線路がわには寄せない）。空いた所がなければ取る
      const shT = Q() && !LIGHT() && !R.show && !tun && KAGE ? [] : null; /* v15.78f360 木の影（ride_kage.js） */
      for (let k = nBefore; k < gSide.children.length; k++) { const o = gSide.children[k]; if (realRoad && treeM.has(o.material)) { const ux = o.userData.lx != null ? o.userData.lx : o.position.x, uz = o.userData.lz != null ? o.userData.lz : o.position.z, q = (sideH(ux, uz >= zc ? 1 : -1) || {}).road; if (q && Math.abs(Math.abs(uz - zc) - q.d) < (q.w / 2 + 0.7) * q.m) { gSide.remove(o); k--; continue; } } /* v15.78f231 車道の上の木と茂みは取る */ if (hxP.length && o.geometry && (o.userData.lx != null || o.position.x || o.position.z)) { const ge = o.geometry; if (!ge.boundingBox) ge.computeBoundingBox(); const b = ge.boundingBox, w = (b.max.x - b.min.x) * o.scale.x, dd = (b.max.z - b.min.z) * o.scale.z, y1 = o.position.y + b.max.y * o.scale.y + (o.userData.noLift ? gSide.position.y - GH(o.position.x, o.position.z) : 0) + 1.07; if (w < 34 && dd < 34 && hxP.some((p) => MATAGI.hit(p, o.userData.lx != null ? o.userData.lx : o.position.x, (o.userData.lz != null ? o.userData.lz : o.position.z) - zc, y1, Math.min(w, dd) * 0.4))) { gSide.remove(o); k--; continue; } } /* v15.78f386 線路をまたぐ高速道路の下敷きになる物は取る */ if (ydC && ydHit(o, s)) { gSide.remove(o); k--; continue; } if (!o.userData.noLift && ((steep.size && steep.has(keyO(o))) || (bend && 1 + ((o.userData.lz != null ? o.userData.lz : o.position.z) - zc) * kap < 0.05))) { gSide.remove(o); k--; continue; } if (o.userData.noLift) { if (rvP && o.material !== M.water && o.geometry) { const ge = o.geometry; if (!ge.boundingBox) ge.computeBoundingBox(); const b = ge.boundingBox, ux = o.userData.lx != null ? o.userData.lx : o.position.x, uz = o.userData.lz != null ? o.userData.lz : o.position.z; if (!o.userData.rock && rvD(ux, uz >= zc ? 1 : -1, Math.abs(uz - zc)) < Math.min(26, Math.hypot((b.max.x - b.min.x) * o.scale.x, (b.max.z - b.min.z) * o.scale.z) * 0.45)) { gSide.remove(o); k--; continue; } } if (o.userData.cvS && bend) toCurve(o, o.position.x, o.position.z); continue; } const ux = o.userData.lx != null ? o.userData.lx : o.position.x, uz = o.userData.lz != null ? o.userData.lz : o.position.z; if (!R.show) { const dq = Math.abs(uz - zc), shO = sideH(ux, uz >= zc ? 1 : -1) || {}, W = shO.wt; if (dq > 100 && dq > cutK(ux, uz >= zc ? 1 : -1).d) { gSide.remove(o); k--; continue; } /* v15.78f215 地面を切った先の木や草（海の上に浮いていた） */ if (shO.oc && dq > shO.shore - 4) { gSide.remove(o); k--; continue; } if (icW.length && treeM.has(o.material) && (uz - zc) * s > 0 && icW.some((e) => Math.abs(e[0] - ux) < 2.6 && dq > e[1] - 0.6 && dq < e[2] + 0.6)) { gSide.remove(o); k--; continue; } /* v15.78f385 雪国の冬は水面が地面とぶつかる所まで広がるので、そこの木も取る（川の水の中に立っていた） */ if ((W && dq > W.d - 1.5 && dq < W.d + W.w + 1.5) || (rvP && rvD(ux, uz >= zc ? 1 : -1, dq) < 2 + Math.min(26, ((ge) => { if (!ge || o.material.alphaTest) return 0; if (!ge.boundingBox) ge.computeBoundingBox(); const b = ge.boundingBox; return Math.hypot((b.max.x - b.min.x) * o.scale.x, (b.max.z - b.min.z) * o.scale.z) * 0.45; })(o.geometry)))) { gSide.remove(o); k--; continue; } } /* v15.78f102 川・湖の中に家や木を置かない */ o.position.y += GH(ux, uz) - gSide.position.y; if (shT && treeM.has(o.material)) shT.push([o, ux, uz]); if (o.userData.shr && !R.show) shear(o, ux, uz); if (bend && !o.userData.cvd) toCurve(o, ux, uz); /* v15.78f119 家・木・田・ほかの線路も、線路の曲がりにそった位置と向きへ（50mごとにまっすぐ置いていて、外がわにすき間、地面と高さの違いが出ていた） */ } // v15.74z19 高架・鉄橋の下で g を -EL 下げた組に入れた物は、GH が下げた分とで二重に沈んでいた（7m埋まる）
      if (shT && snowAmt(R, 0) <= 0.3) { const tkP = shT.filter(([o, u, z]) => o.geometry && o.parent === gSide && (o.material === M.trees.take) && Math.abs(z - zc) < 75).map(([o, u, z]) => [u, z, Math.max(1.2, o.scale.x * 0.5)]); if (tkP.length) { const sl = gSide.userData.tsuL = gSide.userData.tsuL || []; for (const [u, z, r] of tkP) sl.push([u - r, u + r, z - r, z + r]); window.__SW_TAKE.litter({ T, g: gSide, GH, cvU, top: topG(s), zc, s, x0, L: RIDE_CH, ok: (x, z) => !onRdX(x, 0.5)(z, 0.3) && !inWet(x, z) }, tkP); } } /* v15.78f430 竹やぶの足もとは、草でなく枯れ葉と日陰 */
      if (yoh[s] && tGrid[s] && M.trees && M.trees.turf && snowAmt(R, 0) <= 0.45 && !LIGHT()) for (const [u, d, y, c, h1, h2, h3] of yoh[s].tufts()) { const p = wU(u, zc + s * d), w = 0.5 + h1 * 0.6, hh = 0.14 + h2 * h2 * 0.5, r0 = h3 * 9, vt = h3 > 0.5 ? 1 : 0, v = 0.84 + h1 * 0.34; // v15.78f432 壁のうしろの土の草
        for (let j = 0; j < 2; j++) { const ax = Math.cos(r0 + j * 1.571) * w / 2, az = Math.sin(r0 + j * 1.571) * w / 2, n0 = tuftP.length / 3; for (const [e, q] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const k = v * (q ? 1.1 : 0.66); tuftP.push(p[0] + ax * e, y - 0.06 + q * (hh + 0.06), p[1] + az * e); tuftN.push(0, 1, 0); tuftU.push((vt + (e + 1) / 2) / 2, q); tuftC.push(c[0] * k, c[1] * k * 1.03, c[2] * k * 0.9); } tuftI.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3, n0, n0 + 2, n0 + 1, n0, n0 + 3, n0 + 2); } }
      // v15.78f404 雪のない季節：木の幹の根もとに、刈り残した草の株（幹が草の上で定規で切ったように終わっていた）。色は、その場所の地面から取る
      if (shT && tGrid[s] && M.trees.turf && snowAmt(R, 0) <= 0.45) { const TG = tGrid[s], nd = TG.nd, seen = new Set(), noK = new Set(['susuki', 'reed', 'turf', 'yasai', 'wildA', 'wildB', 'kudzu', 'bush', 'bamboo', 'take', 'takeS'].map((k) => M.trees[k])); for (const [o, u, z] of shT) { const dz = Math.abs(z - zc); if (dz > 62 || dz < 5 || noK.has(o.material) || !o.geometry) continue; const ge = o.geometry; if (!ge.boundingBox) ge.computeBoundingBox(); const h = (ge.boundingBox.max.y - ge.boundingBox.min.y) * o.scale.y, ky = `${Math.round(u * 2)}|${Math.round(z * 2)}`; if (h < 2.8 || seen.has(ky)) continue; seen.add(ky);
          const fu = Math.max(0, Math.min(TG.nu - 1.001, (u - x0) / 5)), a = Math.floor(fu), DA = TG.DU[a]; let b0k = 0; while (b0k < nd - 2 && DA[b0k + 1] < dz) b0k++; const cp = (a * nd + b0k) * 3, hk = (n) => { const v = Math.sin(u * 12.9898 + z * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); }, n = dz < 30 ? 8 : 5, r = 0.16 + h * 0.022;
          for (let k = 0; k < n; k++) { const t = (k + hk(k) * 0.8) / n * 6.2832, l = r * (0.7 + hk(k + 20) * 0.9), x = u + Math.cos(t) * l, y = z + Math.sin(t) * l; if (onRdX(x, 0.3)(y, 0.2)) continue; const p = wU(x, y), Y = GH(x, y) - 1.07, w = 0.5 + hk(k + 30) * 0.5, hh = (0.26 + hk(k + 40) * 0.34) * Math.min(1.25, 0.7 + h * 0.05), v = 0.86 + hk(k + 50) * 0.3, r0 = hk(k + 60) * 3.14, vt = hk(k + 70) > 0.5 ? 1 : 0;
            for (let j = 0; j < 2; j++) { const ax = Math.cos(r0 + j * 1.571) * w / 2, az = Math.sin(r0 + j * 1.571) * w / 2, n0 = tuftP.length / 3; for (const [e, q] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const c = v * (q ? 1.05 : 0.62); tuftP.push(p[0] + ax * e, Y - 0.08 + q * (hh + 0.08), p[1] + az * e); tuftN.push(0, 1, 0); tuftU.push((vt + (e + 1) / 2) / 2, q); tuftC.push(TG.col[cp] * c, TG.col[cp + 1] * c * 1.03, TG.col[cp + 2] * c * 0.9); } tuftI.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3, n0, n0 + 2, n0 + 1, n0, n0 + 3, n0 + 2); } } } }
      // v15.78f407 刈り残した草：村や野の草地に、ひざくらいの草のむらを面で（草の絵を貼っただけで、じゅうたんのように平らだった）。畑・庭・塀のきわは濃く残す
      if (shT && tGrid[s] && M.trees.turf && snowAmt(R, 0) <= 0.45 && !inStation && !arr) { const TG = tGrid[s], nd = TG.nd, SL = gSide.userData.tsuL || [], HS = [], hk = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233 + s * 3.7) * 43758.5453; return v - Math.floor(v); }, S1 = sOf(cx), ub = (R.urban || 0) > 0.3, CO = []; /* 1mごとに、土地と道を1回だけ調べる */
        for (let k = nBefore; k < gSide.children.length; k++) { const o = gSide.children[k], ge = o.geometry; if (!ge || o.userData.noLift || treeM.has(o.material)) continue; if (!ge.boundingBox) ge.computeBoundingBox(); const b = ge.boundingBox, w = (b.max.x - b.min.x) * o.scale.x, dd = (b.max.z - b.min.z) * o.scale.z; if (Math.max(w, dd) < 1.2 || w > 45 || dd > 45) continue; const c = Math.abs(Math.cos(o.rotation.y)), n = Math.abs(Math.sin(o.rotation.y)); HS.push([o.userData.lx != null && Math.abs(o.userData.lx - o.position.x) > 30 ? o.userData.lx : o.position.x, o.position.z, (w * c + dd * n) / 2, (w * n + dd * c) / 2]); }
        const hi = SEASON === 'autumn' ? 1.15 : SEASON === 'summer' ? 1.1 : SEASON === 'spring' ? 0.85 : 0.75;
        for (let d = 9; d < 64; ) { const st = d < 26 ? 0.62 : d < 42 ? 0.85 : 1.15; for (let x = x0 + st / 2; x < x0 + RIDE_CH; x += st) { const u = x + (hk(x, d) - 0.5) * st, dj = d + (hk(d, x) - 0.5) * st, z = zc + s * dj, ph = S1 + (u - cx); let n = fbm(ph / 8 + 71, dj / 6 + s * 9) + (fbm(ph / 2.4 + 5, dj / 2.2) - 0.5) * 0.35; if (n < 0.3) continue;
            let e = 9; for (const q of SL) { const ax = Math.max(q[0] - u, u - q[1]), az = Math.max(q[2] - z, z - q[3]); e = Math.min(e, ax < 0 && az < 0 ? -1 : Math.hypot(Math.max(0, ax), Math.max(0, az))); } if (e < 0.25) continue; if (e < 1.8) n += 0.13; const p = smo((n - 0.43) / 0.14); if (hk(u * 1.7, dj * 2.3) > p * (ub ? 0.4 : 0.94)) continue;
            const k0 = Math.round(u - x0), co = CO[k0] = CO[k0] || [sideH(x0 + k0, s), onRdX(x0 + k0, 1)], c = clsAt(co[0], dj); if (c === 5 || (c === 7 && ub) || c === 11 || c === 14 || c === 15 || c >= 16 || (co[0] && co[0].shore != null && co[0].shore < 40 && dj > co[0].shore - 4)) continue; if (inFld(u, z) || (isCross && Math.abs(u - crx) < 4.6 && dj < (crLen[s] || 0) + 6) || co[1](z, 0.7) || inPlot(u, dj)) continue; const q0 = cvU(u, z); if (HS.some((q) => Math.abs(q0[0] - q[0]) < q[2] + 0.2 && Math.abs(q0[1] - q[1]) < q[3] + 0.2)) continue;
            const a = Math.max(0, Math.min(TG.nu - 2, Math.floor((u - x0) / RIDE_CH * (TG.nu - 1)))), DA = TG.DU[a]; let b = 0; while (b < nd - 2 && DA[b + 1] < dj) b++; const g0 = a * nd + b, cp = g0 * 3; if ((TG.rvd && TG.rvd[g0] < 4) || (TG.fv && TG.fv[g0])) continue;
            const q1 = wU(u, z), Y = GH(u, z) - 1.07, h1 = hk(u + 3, dj), hh = (0.18 + 0.56 * p * p) * (0.45 + h1 * h1 * 1.15) * hi, dr = hk(u + 31, dj + 3) < (SEASON === 'autumn' ? 0.5 : SEASON === 'winter' ? 0.6 : 0.2) ? 1 : 0, fl = hk(u + 41, dj) > 0.5 ? -1 : 1, w = st * (1.05 + hk(u, dj + 7) * 0.6), v = (0.94 + hk(u + 9, dj) * 0.32) * (1 + dr * 0.06), r0 = h1 * 9, vt = hk(u, dj + 13) > 0.5 ? 1 : 0;
            for (let j = 0; j < 2; j++) { const ax = Math.cos(r0 + j * 1.571) * w / 2, az = Math.sin(r0 + j * 1.571) * w / 2, n0 = tuftP.length / 3; for (const [e2, q] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const k = v * (q ? 1.12 + 0.24 * p * hk(u + 21, dj) : 0.7); tuftP.push(q1[0] + ax * e2, Y - 0.08 + q * (hh + 0.08), q1[1] + az * e2); tuftN.push(0, 1, 0); tuftU.push((vt + (e2 * fl + 1) / 2) / 2, q); tuftC.push(TG.col[cp] * k * (1 + dr * 0.16), TG.col[cp + 1] * k * (1.02 + dr * 0.04), TG.col[cp + 2] * k * 0.9); } tuftI.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3, n0, n0 + 2, n0 + 1, n0, n0 + 3, n0 + 2); } } d += st; } }
      if (shT && shT.length && M.snow && snowAmt(R, 0) > 0.65) KAGE.ne(gSide, shT, { GH, cvU, M, zc }); // v15.78f403 幹の根もとの雪
      if (shT && shT.length) KAGE.add(gSide, shT, { sun: SUNV, snow: snowAmt(R, 0) > 0.45, cs0, sn0, GH, cvU, M, block: (u, d) => { const q = sideH(u, s) || {}, W = q.wt; return (q.shore != null && d > q.shore - 2) || (W && d > W.d - 1 && d < W.d + W.w + 1) || (rvP && rvD(u, s, d) < 1) || d > cutK(u, s).d - 2; }, zc });
    }
    });
    // v15.78f140 稲の丈：田のふちと手前の列に、稲と同じ色の株を立てる（面だけで、厚い板に見えた）
    if (M.trees.turf) for (const e of riceE) { const L = e.pts ? 0 : e.xb - e.xa, D = e.pts ? 0 : Math.abs(e.z1 - e.z0), dn = Math.abs(e.z0 - zc), cc = new T.Color(e.col), rows = [[0, 0.42, 0.44], [0.45, 0.6, 0.5], ...(dn < 34 ? [[1.2, 0.7, 0.42], [2.2, 0.8, 0.4], [3.4, 0.9, 0.4], [4.8, 1.0, 0.4], [6.4, 1.1, 0.4], [8.2, 1.2, 0.4], [10.4, 1.4, 0.4], [13, 1.6, 0.4]] : [])].filter((r) => r[0] < D - 0.5), add = (x, z, rot, w, hh, q) => { const F = R.F(x), b = z - zc, X = F.x + b * Math.sin(F.phi), Z = F.z + b * Math.cos(F.phi), Y = e.y + (x - e.xc) * e.slpX + (z - e.zt) * e.slpZ + e.gy - 0.05, v = 0.98 + (q - 0.5) * 0.45, ax = Math.cos(rot) * w / 2, az = Math.sin(rot) * w / 2, n0 = tuftP.length / 3, vt = q > 0.5 ? 1 : 0; for (const [k, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { tuftP.push(X + ax * k, Y + y * hh, Z + az * k); tuftN.push(0, 1, 0); tuftU.push((vt + (k + 1) / 2) / 2, y); tuftC.push(cc.r * v, cc.g * v, cc.b * v); } tuftI.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3, n0, n0 + 2, n0 + 1, n0, n0 + 3, n0 + 2); };
      if (e.pts) { for (const p of e.pts) add(...p); continue; }
      for (const [o, st, hh] of rows) for (let k = 0; k * st < L; k++) { const q = Math.abs(Math.sin((e.xa + k * st) * 12.9898 + (e.z0 + o) * 78.233) * 43758.5453) % 1; add(e.xa + (k + 0.3 + q * 0.4) * st, e.z0 + e.s * (o + (q - 0.5) * 0.3), (q - 0.5) * 0.9, 0.85, hh * (0.8 + q * 0.4), q); }
      for (const x of [e.xa, e.xb]) for (let k = 0; k * 0.6 < Math.min(D, dn < 40 ? 24 : 10); k++) { const q = Math.abs(Math.sin((x + k) * 12.9898 + e.z0 * 78.233) * 43758.5453) % 1; add(x, e.z0 + e.s * k * 0.6, 1.571 + (q - 0.5), 0.8, 0.42 * (0.8 + q * 0.4), q); } }
    snMesh();
    // v15.78f306 窓・店・街灯の光が、地面と壁にもれる（足し算の光の板を1区画で1つの形に）
    if (R.poolL && R.poolL.length) { const P = [], U = [], C = [], I = [], cc = new T.Color(), at = (x, y, z) => { const F = R.F(x), b = z - zc; P.push(F.x + b * Math.sin(F.phi), y, F.z + b * Math.cos(F.phi)); };
      for (const q of R.poolL) { const ym = q.v || !R._yama ? [] : R._yama.filter((p) => Math.abs(p.x - q.x) < q.w / 2 + 4 && Math.abs(p.z - q.z) < q.d / 2 + 4), n0 = P.length / 3, n = q.v ? 1 : ym.length ? 16 : 3; cc.set(q.c).multiplyScalar(q.a); if (q.v) { const y = GH(q.hx, q.hz) + q.y; const jt = q.t == null ? 1 : Math.max(0.3, Math.min(1, (q.t - q.y) / q.h + 0.5)); /* 軒より上には出さない */ for (const [i, j] of [[0, 0], [1, 0], [0, jt], [1, jt]]) { at(q.x + (i - 0.5) * q.w, y + (j - 0.5) * q.h, q.z); U.push(i, j); C.push(cc.r, cc.g, cc.b); } } else for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = q.x + (i / n - 0.5) * q.w, z = q.z + (j / n - 0.5) * q.d; at(x, GH(x, z) - 0.85 + ym.reduce((v, p) => Math.max(v, p.h(x, z)), 0), z); U.push(i / n, j / n); C.push(cc.r, cc.g, cc.b); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = n0 + j * (n + 1) + i; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } }
      const ge = new T.BufferGeometry(); for (const [nm, A, k] of [['position', P, 3], ['uv', U, 2], ['color', C, 3]]) ge.setAttribute(nm, new T.BufferAttribute(new Float32Array(A), k)); ge.setIndex(I); const m = new T.Mesh(ge, matCache.spill || (matCache.spill = new T.MeshBasicMaterial({ map: canvasTex(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 63); for (let i = 0; i <= 16; i++) { const t = i / 16, v = Math.round(255 * Math.pow((1 + Math.cos(Math.PI * t)) / 2, 1.5)); r.addColorStop(t, `rgba(255,240,210,${(v / 255).toFixed(3)})`); } c.fillStyle = r; c.fillRect(0, 0, 128, 128); }), vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }))); matCache.spill.opacity = spillO; m.userData.keep = true; m.renderOrder = 3; G.add(m); }
    if (tuftI.length) { const ge = new T.BufferGeometry(); for (const [n, A, c] of [['position', tuftP, 3], ['normal', tuftN, 3], ['uv', tuftU, 2], ['color', tuftC, 3]]) ge.setAttribute(n, new T.BufferAttribute(new Float32Array(A), c)); ge.setIndex(tuftI); const m = new T.Mesh(ge, M.trees.turf); m.userData.keep = true; G.add(m); }
    if (R.showK) piece(cx, () => R.showK.chunk({ T, g, G, vb, box, tree, house, putRoof, M, GH, R, x0, cx, zc, sOf, rnd, pick, RIDE_CH, mat, sph, cyl, tun, brg, EL }));
    for (const s of [-1, 1]) if (doL[s]) doL[s](true);
    return finish();
  };
  // v15.78f150 家の色：赤茶やみかん色の板・青い瓦を、年季の入った色に（駅舎の色の表はそのまま）
  const AGED = { '#8b5a2b': '#74604a', '#a16207': '#84735a', '#6e4a2e': '#5a4a3c', '#374151': '#43464a', '#4b5563': '#54575a', '#3a4a6a': '#4c5b69', '#2b4a7a': '#3d5672', '#7a2b22': '#73392c', '#8a2b22': '#7c3a2e', '#8a4a30': '#7d5240' }, aged = (c) => AGED[c] || c;
  // 遠い家の屋根：平たい箱でなく、切妻か寄棟（置き場所で決め、乱数は使わない）
  const snRf = (R, col) => snowAmt(R, 0) > 0.72 ? '#eef3f8' : col; // v15.78f278 雪の深い地方は、遠い家の屋根も雪
  const farRoof = (g, w, d, x, y, z, col) => { const n0 = g.children.length, q = Math.abs(Math.sin(x * 3.7 + z * 9.1) * 7351.7) % 1, vc = rideMats().vc; putRoof(g, { kind: q < 0.6 ? 'gable' : 'hip', axis: q < 0.2 ? 'z' : 'x', rise: 0.44, over: 0.5 }, w, d, x, y, z, vc, vc); for (let k = n0; k < g.children.length; k++) { const o = g.children[k]; o.userData.col = k === n0 ? col : '#a8a294'; o.userData.lx = x; o.userData.lz = z; } };
  // 面のうらから見ても、頂点に書いた向きのまま明るくする
  const upLit = (m) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'); }; m.customProgramCacheKey = () => 'ine'; return m; };
  // v15.78f209 稲の株をならべた絵（横2.6m・高さ0.6mほど）。手本は Commons の 71-1409a Japan 1971・Rice field on Japan 20070829（細い葉がばらばらに立ち、秋は穂がたれる）。色は区画ごとにかける
  const ineMat = () => { const aut = SEASON === 'autumn', W = 1024, H = 192, t = canvasTex(W, H, (g) => { let a = 77; const rn = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; g.clearRect(0, 0, W, H); g.lineCap = 'round';
      const blade = (x, y0, dx, len, w, c) => { for (const o of [-W, 0, W]) { if (x + o < -90 || x + o > W + 90) continue; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x + o, y0); g.quadraticCurveTo(x + o + dx * 0.25, y0 - len * 0.7, x + o + dx, y0 - len); g.stroke(); } };
      const gy = (v, w = 0) => `rgb(${v + w},${v + w * 0.6},${v - w})`;
      for (let i = 0; i < 520; i++) blade(rn() * W, H + 6, (rn() - 0.5) * 30, 90 + rn() * 42, 5 + rn() * 4, gy(92 + rn() * 46)); // 奥の、こみあった株もと
      for (let i = 0; i < 620; i++) { const f = rn(); blade(rn() * W, H + 4, (rn() - 0.5) * 60, 104 + f * f * 78, 2.4 + rn() * 2.4, aut && rn() < 0.22 ? `rgb(${120 + rn() * 40 | 0},${165 + rn() * 50 | 0},95)` : gy(138 + rn() * 78, rn() * 14)); }
      if (aut) for (let i = 0; i < 150; i++) { const x = rn() * W, y = 30 + rn() * 56, s = rn() < 0.5 ? -1 : 1; for (const o of [-W, 0, W]) for (let k = 0; k < 9; k++) { const q = k / 8; g.fillStyle = gy(188 + rn() * 50, 16); g.beginPath(); g.ellipse(x + o + s * (Math.sin(q * 1.9) * 20), y - Math.sin(q * 2.6) * 9 + q * q * 34, 3.2, 4.6, 0, 0, 7); g.fill(); } }
      g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 0, 0, H * 0.7); gr.addColorStop(0, 'rgba(225,225,215,.72)'); gr.addColorStop(0.45, 'rgba(205,205,195,.55)'); gr.addColorStop(1, 'rgba(190,190,180,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }); // 葉先は、田の面の色に近い明るさに（暗い点々に見えた）
    t.wrapS = 1000; t.anisotropy = 8; const o = { map: t, alphaTest: 0.4, vertexColors: true, side: 2 }; return upLit(Q() ? new T.MeshStandardMaterial(Object.assign(o, { roughness: 0.95 })) : new T.MeshLambertMaterial(o)); };
  // v15.78f426 刈りあとの切り株の列（横 2.88m に16株、高さ 0.15m ほど）。まっすぐ切れた茎のたばと、根もとの落ちわら
  const kiriMat = () => { const W = 1024, H = 64, t = canvasTex(W, H, (g) => { let a = 41; const rn = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; g.clearRect(0, 0, W, H); g.lineCap = 'butt';
      for (let i = 0; i < 16; i++) { if (rn() < 0.05) continue; const x = (i + 0.5) * 64 + (rn() - 0.5) * 14, tp = 6 + rn() * 26, w = 9 + rn() * 7; for (let k = 0; k < 26; k++) { const f = (rn() - 0.5) * 2, v = 158 + rn() * 90 | 0; g.strokeStyle = `rgb(${v},${v * 0.94 | 0},${v * 0.72 | 0})`; g.lineWidth = 2.2 + rn() * 1.6; g.beginPath(); g.moveTo(x + f * w * 0.6, H + 2); g.lineTo(x + f * w * 1.5, tp + rn() * 14 + Math.abs(f) * 6); g.stroke(); } } });
    t.wrapS = 1000; t.anisotropy = 8; return upLit(new T.MeshStandardMaterial({ map: t, alphaTest: 0.35, vertexColors: true, side: 2, roughness: 0.95 })); };
  // v15.78f426 れんげの株の列（横 1.6m・高さ 0.2m）。低い葉の上に、赤紫の花が輪になって立つ
  const rengeHMat = () => { const W = 1024, H = 128, t = canvasTex(W, H, (g) => { let a = 97; const rn = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; g.clearRect(0, 0, W, H);
      for (let i = 0; i < 700; i++) { const x = rn() * W, y = H - rn() * rn() * 70, v = rn(); g.fillStyle = `rgb(${70 + v * 50 | 0},${105 + v * 55 | 0},${48 + v * 24 | 0})`; for (const o of [-W, 0, W]) { g.beginPath(); g.ellipse(x + o, y, 6 + rn() * 4, 3.5 + rn() * 2, rn() * 3, 0, 7); g.fill(); } }
      for (let i = 0; i < 74; i++) { const x = rn() * W, y = 14 + rn() * 52, r = 9 + rn() * 5; for (const o of [-W, 0, W]) { g.strokeStyle = '#6f8a48'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + o, H); g.lineTo(x + o, y); g.stroke(); for (let k = 0; k < 9; k++) { const q = (k / 8 - 0.5) * 2.6; g.fillStyle = k % 2 ? '#b04c90' : '#cd74ae'; g.beginPath(); g.ellipse(x + o + Math.sin(q) * r, y - Math.cos(q) * r * 0.55, 3.6, 6.5, q, 0, 7); g.fill(); } g.fillStyle = '#e4a8cb'; g.beginPath(); g.arc(x + o, y - 1, 3.0, 0, 7); g.fill(); } } });
    t.wrapS = 1000; t.anisotropy = 8; return upLit(new T.MeshStandardMaterial({ map: t, alphaTest: 0.35, vertexColors: true, side: 2, roughness: 0.95 })); };
  const KOMON = window.__SW_KOMON ? window.__SW_KOMON({ T, cache: matCache, canvasTex: (...a) => canvasTex(...a) }) : null; // v15.78f219 トンネルの入口の壁（ride_komon.js）
  const UMH = 13; /* v15.78f419 護岸を立てる、線路と海の高さの差（5mから。高い土手が、草のまま海へ落ちていた：忠海） */
  const UMIGAN = window.__SW_UMIGAN ? window.__SW_UMIGAN({ T }) : null; // v15.78f414 海ぞいの護岸と消波ブロック（ride_umigan.js）
  const HATA = window.__SW_HATAKE ? window.__SW_HATAKE({ T }) : null; // v15.78f422 北海道の畑（ride_hatake.js）
  const CHA = window.__SW_CHA ? window.__SW_CHA({ T }) : null; // v15.78f413 茶畑（ride_cha.js）
  const KAJU = window.__SW_KAJU ? window.__SW_KAJU({ T }) : null; // v15.78f412 奥の丘の果樹園（ride_kaju.js）
  const MORI = window.__SW_MORI ? window.__SW_MORI() : null; // v15.78f361 山の森（ride_mori.js）
  const SUNV = new T.Vector3(0.3, 0.8, 0.4), KAGE = window.__SW_KAGE ? window.__SW_KAGE({ T }) : null; // v15.78f360 車窓の木の影（ride_kage.js）
  const YUKINO = window.__SW_YUKINO ? window.__SW_YUKINO({ T, cache: matCache, canvasTex: (...a) => canvasTex(...a) }) : null; // v15.78f274 雪の田畑（ride_yukino.js）
  if (YUKINO) { const rm0 = YUKINO.roadM; YUKINO.roadM = (b) => { const m = rm0(b); if (!m._nt) { m._nt = 1; m.onBeforeCompile = (sh) => { sh.uniforms.sNt = NTU; sh.uniforms.sFa = SFU; sh.fragmentShader = 'uniform float sNt; uniform float sFa;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '{ vec3 lm = vec3( 0.30, 0.59, 0.11 ); float iL = dot( reflectedLight.indirectDiffuse, lm ), rL = dot( reflectedLight.directDiffuse, lm ) / max( iL, 0.001 ); outgoingLight += reflectedLight.indirectDiffuse * mix( vec3( 0.40, 0.33, 0.64 ), vec3( 0.72, 0.92, 1.18 ), smoothstep( 0.65, 0.95, sNt ) ) /* 夕方と明け方は、まわりの雪の藤色へ */ * ( 1.0 - smoothstep( 0.1, 1.3, rL ) ) * ( 1.0 - sFa ) * smoothstep( 0.36, 0.48, sNt ); } /* v15.78f396 日なたの雪に照らされて、道の上の影もまわりの雪の影と同じ明るさに（道の上だけ濃い灰色の四角だった：飯山） */\noutgoingLight = mix( outgoingLight, dot( outgoingLight, vec3( 0.30, 0.59, 0.11 ) ) * vec3( 0.84, 0.98, 1.28 ), 0.8 * smoothstep( 0.62, 0.30, sNt ) ) * ( 1.0 + 0.55 * smoothstep( 0.55, 0.32, sNt ) );\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'yukiRoadN5'; } return m; }; } // v15.78f377 日暮れと夜の雪道だけ、あざやかな紫だった
  const TAUE = window.__SW_TAUE ? window.__SW_TAUE(T) : null; // v15.78f297 田植えの人（ride_taue.js）
  const KOI = window.__SW_KOI ? window.__SW_KOI(T) : null; // v15.78f296 こいのぼり（ride_koi.js）
  const MIZU = window.__SW_MIZU ? window.__SW_MIZU(T) : null; // v15.78f296 水を張った田の映りこみ
  const TONNERU = KOMON && window.__SW_TONNERU ? window.__SW_TONNERU({ T, cache: matCache, canvasTex: (...a) => canvasTex(...a), texOf: KOMON.texOf }) : null; // v15.78f273 トンネルの中の壁と、窓に映る車内（ride_tonneru.js）
  const landKeyAt = (R, su) => { const L = R.landSegs; if (!L || !L.length) return ''; let q = L[0]; for (const e of L) if (e.s0 <= su) q = e; const i = Math.floor((su - q.s0) / q.Dtot * q.rows.length), m = (q.meta || []).find((e) => i >= e.k0 && i <= e.k1) || (q.meta || [])[0]; return (m && m.key) || ''; };
  const IWA = window.__SW_IWA ? window.__SW_IWA({ T, LIGHT, cache: matCache, canvasTex: (...a) => canvasTex(...a) }) : null; // v15.78f217 切り通しの岩はだ（ride_iwa.js）
  const DANDA = window.__SW_DANDA ? window.__SW_DANDA({ T }) : null; // v15.78f244 斜面の棚田と段々畑（ride_danda.js）
  const HASHI = window.__SW_HASHI ? window.__SW_HASHI({ T, cache: matCache }) : null; // v15.78f231 並ぶ道が川をわたる橋（ride_hashi.js）
  const YOH = window.__SW_YOHEKI ? window.__SW_YOHEKI({ T, LIGHT, cache: matCache, canvasTex: (...a) => canvasTex(...a) }) : null; // v15.78f432 切り通しの壁（ride_yoheki.js）
  const KABE = window.__SW_KABE ? window.__SW_KABE({ T, cache: matCache, canvasTex: (...a) => canvasTex(...a) }) : null; // v15.78f229 谷川ぞいの壁と手すり（ride_kabe.js）
  const GOGAN = window.__SW_GOGAN ? { k: null, make(o) { return (this.k || (this.k = window.__SW_GOGAN({ T, cache: matCache, canvasTex: (...a) => canvasTex(...a), stoneM: () => TANI.wallM(), vcM: rideMats().vc }))).make(o); } } : null; // v15.78f269 町の川の護岸（ride_gogan.js）
  const TANI = IWA && window.__SW_TANI ? window.__SW_TANI({ T, cache: matCache, canvasTex: (...a) => canvasTex(...a), rockM: IWA.rockM }) : null; // v15.78f228 谷川の岩と瀬（ride_tani.js）
  const KBN = window.__SW_KANBAN ? window.__SW_KANBAN({ T, canvasTex: (...a) => canvasTex(...a), mesher: () => PORT.mesher(), rideMats: (...a) => rideMats(...a), FONT }) : null; // v15.78f206 野立て看板
  const NOUKA = window.__SW_NOUKA ? window.__SW_NOUKA({ T, mesher: () => PORT.mesher(), G: (...a) => G(...a) }) : null; // v15.78f276 北海道の農家（ride_nouka.js）
  const TAH = window.__SW_TA ? window.__SW_TA({ T, azP: (x) => azP(x) }) : null; // v15.78f281 田の形（ride_ta.js）
  const HAUSU = window.__SW_HAUSU ? window.__SW_HAUSU({ T, cache: matCache, canvasTex: (...a) => canvasTex(...a), G: (...a) => G(...a), upLit: (m) => upLit(m) }) : null; // v15.78f280 ビニールハウス（ride_hausu.js）
  const TOOI = window.__SW_TOOI ? window.__SW_TOOI({ T, mesher: () => PORT.mesher(), G: (...a) => G(...a) }) : null; // v15.78f298 遠くの農家（ride_tooi.js）
  const TSUIJI = window.__SW_TSUIJI ? window.__SW_TSUIJI({ T, cache: matCache, canvasTex: (...a) => canvasTex(...a), G: (...a) => G(...a), upLit: (m) => upLit(m) }) : null; // v15.78f282 出雲の築地松（ride_tsuiji.js）
  // v15.78f366 田の小屋の土の台：あぜの内がわに張りだした、草の土手でかこんだ土の平場（小屋が水を張った田のまん中に浮いて見えた）
  const KOYA_DAI = (TA, b, m, [, x, y, tx, ty, c, yT], XZ, gc) => { const ge = m.geometry; if (!ge.boundingBox) ge.computeBoundingBox(); const B = ge.boundingBox, w = Math.min(4.6, (B.max.x - B.min.x) / 2 - 0.1), d = Math.min(3.4, (B.max.z - B.min.z) / 2 - 0.35), f = c.l.f; let nx = -ty, ny = tx; if ((f.q - x) * nx + (f.d - y) * ny < 0) { nx = -nx; ny = -ny; } const far = d * 0.86, cq = x + nx * far, cd = y + ny * far, N = 28, H = (a, k) => TA.hs(Math.round(cq * 3) + a, k, 5) - 0.5, v0 = b.P.length / 3, top = yT + 0.03;
    const R = [[0, 0.03, 0], [0.62, 0.05, 0], [0.9, 0.02, 0.35], [1, -0.05, 0.8], [1.12, -0.24, 1], [1.24, -0.75, 1]], P = []; for (let r = 0; r < R.length; r++) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), e = Math.pow(Math.pow(Math.abs(C), 4.5) + Math.pow(Math.abs(S), 4.5), -1 / 4.5) * R[r][0] * (1 + H(i, 1) * 0.09), u = C * e * w, v = S * e * d, q = cq + tx * u + nx * v, dd = cd + ty * u + ny * v, [X, Z] = XZ(q, dd), g = R[r][2], k = (1 + H(i, r + 3) * 0.24) * (r === 1 ? 0.95 : 1); P.push([X, top + R[r][1] + (r > 1 && r < 4 ? H(i, r + 9) * 0.05 : 0), Z]); b.U.push(q, dd + (r > 3 ? R[r][1] : 0)); b.C.push(k * (0.40 * (1 - g) + gc.r * g), k * (0.32 * (1 - g) + gc.g * g), k * (0.205 * (1 - g) + gc.b * g)); }
    const cr = (A, B2, C2) => [(B2[1] - A[1]) * (C2[2] - A[2]) - (B2[2] - A[2]) * (C2[1] - A[1]), (B2[2] - A[2]) * (C2[0] - A[0]) - (B2[0] - A[0]) * (C2[2] - A[2]), (B2[0] - A[0]) * (C2[1] - A[1]) - (B2[1] - A[1]) * (C2[0] - A[0])], up = cr(P[N], P[N + 1], P[2 * N])[1] < 0, NN = P.map(() => [0, 0, 0]); // 内→外の輪
    for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = r * N + i, e = r * N + j, F = a + N, h = e + N; for (const T3 of up ? [[a, F, e], [e, F, h]] : [[a, e, F], [e, h, F]]) { b.I.push(v0 + T3[0], v0 + T3[1], v0 + T3[2]); const n = cr(P[T3[0]], P[T3[1]], P[T3[2]]); for (const t of T3) for (let q = 0; q < 3; q++) NN[t][q] += n[q]; } }
    P.forEach((p, i) => { const n = NN[i], l = i < N ? 0 : Math.hypot(...n); b.P.push(...p); l > 1e-6 ? b.N.push(n[0] / l, n[1] / l, n[2] / l) : b.N.push(0, 1, 0); });
    const [X0, Z0] = XZ(cq, cd), [X1, Z1] = XZ(cq + tx, cd + ty); m.position.set(X0, top + 0.04, Z0); m.rotation.y = -Math.atan2(Z1 - Z0, X1 - X0) + (TA.hs(cq, 7, 3) < 0.5 ? Math.PI : 0); m.userData.noLift = true; m.userData.cvd = true; return [cq, cd, Math.max(w, d) * 1.1]; };
  const KOYA = window.__SW_KOYA ? window.__SW_KOYA({ T, mesher: () => PORT.mesher(), G: (...a) => G(...a) }) : null; // v15.78f207 田畑の小屋
  const PORT = window.__SW_PORT({ T, G: (...a) => G(...a), box: (...a) => box(...a), rideMats: (...a) => rideMats(...a) }); // v15.78f158 港の景色は station_walk3d_port.js
  const FUJI = window.__SW_FUJI({ T, season: () => SEASON }); // v15.78f164 富士山
  const WORKS = window.__SW_WORKS({ T, rideMats: (...a) => rideMats(...a) }, PORT.mesher); // v15.78f163 工業地帯の工場
  const RAIL = window.__SW_RAIL({ T, mesher: PORT.mesher, G });
  const FRT = window.__SW_FRT({ T, rideMats: (...a) => rideMats(...a), canvasTex: (...a) => canvasTex(...a), mesher: PORT.mesher, season: () => SEASON, photo: photoImg, photoWait: (k, f) => { if (PHOTO[k]) PHOTO[k].addEventListener('load', f); } }); // v15.78f165 貨物ヤード・機関区
  const ARD = window.__SW_ARD({ light: LIGHT, SAKU: window.__SW_SAKU ? window.__SW_SAKU({ T, canvasTex, mesher: PORT.mesher, rideMats: (...a) => rideMats(...a), FONT }) : null, FRT, mesher: PORT.mesher, rideMats: (...a) => rideMats(...a), brgOf, demH: (q) => demH(q), landRoute: (...a) => landRoute(...a) }); window.__ARD = ARD; // v15.78f166 駅のまわり
  const YARD = window.__SW_YARD({ T, box: (...a) => box(...a), cyl: (...a) => cyl(...a), carQ: (...a) => carQ(...a), weed, tree, rideMats: (...a) => rideMats(...a), matCache }), cv0Lots = (R, x) => [R.stX, R.arriveX, ...(R.platX || [])].some((q) => q != null && Math.abs(x - q) < 130); // v15.78f148 駅の前後はホームと駅前にまかせる
  const LM_CLEAR = []; // v15.78f46 町の建物は station_walk3d_bldg.js へ
  const KOUSOKU = window.__SW_KOUSOKU({ T }), MATAGI = window.__SW_MATAGI({ T });
  const { bigPlace, landmark, house, houseIn, buildTachisoba, buildSmallWaitingRoom } = window.__SW_BLDG({ fine: () => !((walk && walk._skyWx) >= 3) /* 雨や雪でない */, LIGHT: () => LIGHT(), HAKA: window.__SW_HAKA ? window.__SW_HAKA({ T }) : null, GAKKO: window.__SW_GAKKO({ T, canvasTex: (...a) => canvasTex(...a) }), KAYA: window.__SW_KAYA ? window.__SW_KAYA({ T, mesher: () => PORT.mesher(), G: (...a) => G(...a), box: (...a) => box(...a), canvasTex: (...a) => canvasTex(...a) }) : null, PAGODA_RE: () => PAGODA_RE, REGION_LOOK, roofsAt, T, G: (...a) => G(...a), box: (...a) => box(...a), boxGeo: (...a) => boxGeo(...a), cyl: (...a) => cyl(...a), sph: (...a) => sph(...a), cardAt: (...a) => cardAt(...a), winterSnow: (R) => snowAmt(R, 0) > 0.45, snowDeep: (R) => snowAmt(R, 0) > 0.72, season: () => SEASON, putRoof: (...a) => putRoof(...a), rideMats: (...a) => rideMats(...a), tree: (...a) => tree(...a), rnd: (...a) => rnd(...a), LM_CLEAR, aged }); // v15.78f94 立ちそば・小さな待合室を追加

  // 着く駅のホーム（車窓から見える側）。駅名標・上屋・待つ人・小さな駅舎
  const arrivalPlatform = (...a) => window.__swRide.arrivalPlatform(...a); // v15.78f24 着く駅のホームと駅前は js/ride_town3d.js へ（PLiCy の1ファイル上限）

  const hubIndex = (hub) => { if (typeof hub === 'string' && hub.startsWith('#m')) return +hub.slice(2); const A = window.JNR_1981_ALL_STATIONS.all; for (let i = 0; i < A.length; i++) if (A[i][5] === -1 && A[i][4] === hub) return i; return -1; };
  // ---------- v15.74y 線路の形：駅の位置（国土数値情報の駅座標）から、駅と駅のあいだの大きな曲がりを取り出す ----------
  // 駅の座標は約100m単位・駅間は平均3kmなので、細かいカーブはわからない。何kmもかけて向きを変える大きな曲がりだけ使う。
  const llDist = (a, b) => { const k = Math.PI / 180, x = (b[1] - a[1]) * k * Math.cos((a[0] + b[0]) / 2 * k), y = (b[0] - a[0]) * k; return Math.hypot(x, y) * 6371000; };
  let EDGE_G = null;
  const edgeGraph = () => { if (EDGE_G) return EDGE_G; const A = window.JNR_1981_ALL_STATIONS, D = window.JNR_1981_DATA, adj = {};
    for (const k in A.edgeSeq) { const [u, v] = k.split('|'), su = D.stations[u], sv = D.stations[v]; if (!su || !sv) continue;
      const rt = window.JNR_1981_ROUTE && window.JNR_1981_ROUTE[k]; // v15.78f159 本当の道すじ：駅の順と位置を線路の形から（前の表は約100の駅間で順がちがい、枝線へ寄り道していた：長崎の次が貨物駅の長崎港、和歌山〜天王寺が108km）
      if (rt) { const mk = (q, L, runs) => { const pts = [[su.lat, su.lon, -1]], sm = [0]; for (let j = 0; j < q.length; j += 2) { pts.push([A.all[q[j]][1], A.all[q[j]][2], q[j]]); sm.push(q[j + 1] * 10); } pts.push([sv.lat, sv.lon, -1]); sm.push(L * 10);
          const o = { key: k, len: L * 10, runs, T: rt[3] * 10 }, a = { ...o, to: v, pts, sm, rev: false }, b = { ...o, to: u, pts: pts.slice().reverse(), sm: sm.map((x) => L * 10 - x).reverse(), rev: true }; return [a, b]; };
        const [a, b] = mk(rt[1], rt[0], rt[2]); if (rt[4]) { const F = mk(rt[4], rt[3], 0); a.full = F[0]; b.full = F[1]; } (adj[u] = adj[u] || []).push(a); (adj[v] = adj[v] || []).push(b); continue; }
      const mids = A.edgeSeq[k].slice().sort((a, b) => a[0] - b[0]).map(([, i]) => [A.all[i][1], A.all[i][2], i]);
      const pts = [[su.lat, su.lon, -1], ...mids, [sv.lat, sv.lon, -1]]; let len = 0; for (let j = 1; j < pts.length; j++) len += llDist(pts[j - 1], pts[j]);
      (adj[u] = adj[u] || []).push({ to: v, pts, len, key: k, rev: false }); (adj[v] = adj[v] || []).push({ to: u, pts: pts.slice().reverse(), len, key: k, rev: true }); }
    for (const l of D.lines || []) { if (/新幹線/.test(l.name || '')) continue; for (let j = 1; j < l.stations.length; j++) { const u = l.stations[j - 1], v = l.stations[j], su = D.stations[u], sv = D.stations[v]; if (!su || !sv || (adj[u] || []).some((e) => e.to === v)) continue; // v15.78f16 あいだに駅のない主な駅どうし（新大阪〜大阪など）もつなぐ（なかったので大阪→新大阪が京都まわり81kmになっていた）
      const pts = [[su.lat, su.lon, -1], [sv.lat, sv.lon, -1]], len = llDist(pts[0], pts[1]); if (len > 12000) continue; const k = `${u}|${v}`;
      (adj[u] = adj[u] || []).push({ to: v, pts, len, key: k, rev: false }); (adj[v] = adj[v] || []).push({ to: u, pts: pts.slice().reverse(), len, key: k, rev: true }); } }
    return (EDGE_G = adj); };
  const hubPath = (from, to) => { const adj = edgeGraph(); if (!adj[from] || !adj[to] || from === to) return null;
    const dist = { [from]: 0 }, prev = {}, done = new Set();
    for (let it = 0; it < 500; it++) { let u = null, best = Infinity; for (const k in dist) if (!done.has(k) && dist[k] < best) { best = dist[k]; u = k; } if (u == null || u === to || best > 500000) break; done.add(u);
      for (const e of adj[u]) { const nd = best + e.len; if (nd < (dist[e.to] == null ? Infinity : dist[e.to])) { dist[e.to] = nd; prev[e.to] = { u, e }; } } }
    const dir = prev[to] && adj[from].find((e) => e.to === to && e.len < dist[to] * 1.6); if (dir) { const q = dir.pts.slice(); q.edges = [dir]; return q; } // v15.78f159 となりの主な駅なら、その線を走る（桜木町→大船が、根岸線でなく横浜まわりになる）
    if (!prev[to]) return null; const seq = []; let c = to; while (c !== from) { seq.unshift(prev[c].e); c = prev[c].u; }
    const pts = []; seq.forEach((e) => e.pts.forEach((q) => pts.push(q))); pts.edges = seq; return pts; };
  // v15.74z10 乗った列車の止まる駅の並び：時刻表は主な駅だけなので、あいだの小駅・駅を線路の順に足す
  //   普通（local/mixed）は全部に止まる（小駅の時刻は駅間の距離で割りふり、停車は約25秒）。快速・急行・特急は通過（pass）
  const RIDE_RS = new WeakMap();
  // v15.74z17 中距離電車（東海道・横須賀・東北・常磐・中央の列車線／快速線）は、となりを走る国電だけの駅には止まらない（1981年10月）
  const LOCAL_SKIP = [
    [/東海道線/, '有楽町 浜松町 田町 大井町 大森 蒲田 新川崎 鶴見 新子安 東神奈川 保土ヶ谷 保土ケ谷 東戸塚'], // 1980年10月のSM分離から 東京・新橋・品川・川崎・横浜・戸塚・大船
    [/横須賀線/, '有楽町 浜松町 田町 大井町 大森 蒲田 川崎 鶴見 新子安 東神奈川'], // 東京〜品川は地下、品川〜鶴見は品鶴線（新川崎）
    [/総武線各駅停車/, '新日本橋 馬喰町'], // 地下の快速線だけの駅
    [/東北線|高崎線/, '鶯谷 日暮里 西日暮里 田端 上中里 王子 東十条 川口 西川口 蕨 南浦和 北浦和 与野'], // 上野・(尾久)・赤羽・浦和・大宮
    [/常磐線/, '鶯谷 西日暮里 綾瀬 亀有 金町 北松戸 馬橋 新松戸 北小金 南柏 北柏'], // 中距離は 上野・日暮里・三河島・南千住・北千住・松戸・柏・我孫子
    [/中央線|中央東線/, '水道橋 飯田橋 市ケ谷 市ヶ谷 信濃町 千駄ケ谷 千駄ヶ谷 代々木 大久保 東中野'], // 快速線は 東京・神田・御茶ノ水・四ツ谷・新宿・中野
  ].map(([re, v]) => [re, new Set(v.split(' '))]);
  const skipsAt = (tr, key) => { const nm = String((tr && tr.name) || ''); for (const [re, set] of LOCAL_SKIP) if (re.test(nm)) return set.has(stationLabel(key)); return false; };
  // v15.74z17 国土数値情報＋OSMのトンネルが、同じ駅間の別の線のもの（地下の横須賀線）を拾っている区間：その線の列車だけトンネル
  const TUNNEL_ONLY = { '品川|東京': /横須賀線/ };
  // v15.74z18 車窓の見せ場：長い乗車を「見せ場から見せ場へ」。at＝線路の上の点、look＝見る物（左右はここから決める。なければ両側）
  //   ここにない区間も、土地データから長いトンネル・長い鉄橋・海が見えてくる所を自動で見せ場にする（_rideSpots）
  const RIDE_SPOTS = [
    { name: '多摩川', at: [35.539, 139.701], text: '多摩川をわたります。ここから神奈川県です' },
    { name: '相模川', at: [35.331, 139.375], text: '相模川（馬入川）の長い鉄橋です' },
    { name: '酒匂川', at: [35.277, 139.19], text: '酒匂川をわたります。正面の山は箱根' , look: [35.23, 139.03] },
    { name: '国府津の海', at: [35.279, 139.21], look: [35.255, 139.215], text: '{side}すぐに相模湾。国府津は海の見える駅です' },
    { name: '根府川の海', at: [35.209, 139.141], look: [35.2, 139.19], text: '{side}、崖の上から相模湾。白糸川の鉄橋をわたって根府川です。遠くに初島と大島' },
    { name: '丹那トンネル', at: [35.105, 139.062], text: '丹那トンネル、7804メートル。抜けると田方平野です' },
    { name: '富士山（三島）', at: [35.121, 138.929], look: [35.3606, 138.7274], text: '{side}に富士山が見えてきます' },
    { name: '千本松原', at: [35.112, 138.825], look: [35.085, 138.83], text: '{side}の松林の向こうは駿河湾、千本松原です' },
    { name: '富士川', at: [35.146, 138.626], look: [35.3606, 138.7274], text: '富士川をわたります。{side}に富士山' },
    { name: '由比の海岸', at: [35.075, 138.53], look: [35.06, 138.545], text: '{side}すぐに駿河湾。薩埵峠の下、海ぎわを走ります' },
    { name: '大井川', at: [34.8245, 138.1495], text: '大井川、1キロをこえる長い鉄橋です' },
    { name: '天竜川', at: [34.717, 137.793], text: '天竜川の長い鉄橋です' },
    { name: '浜名湖', at: [34.689, 137.612], text: '浜名湖の上を走ります。弁天島です' },
  ];
  const rideStops = (tr) => { let out = RIDE_RS.get(tr); if (out) return out; out = [];
    const S = tr.stops, loc = tr.type === 'local' || tr.type === 'mixed';
    for (let i = 0; i < S.length; i++) { const a = S[i], b = S[i + 1]; out.push(i > 0 && b && skipsAt(tr, a.st) ? Object.assign({}, a, { pass: true, extra: true }) : a); if (!b || !(b.arr > a.dep)) continue; // 本作のダイヤで止まる駅でも、1981年の中距離電車が通過した駅（東海道線の鶴見など）は通過
      const P = hubPath(a.st, b.st); if (!P || !P.edges) continue;
      let tot = 0; const marks = [];
      P.edges.forEach((e, ei) => { for (let j = 1; j < e.pts.length; j++) { tot += e.sm ? e.sm[j] - e.sm[j - 1] : llDist(e.pts[j - 1], e.pts[j]); const q = e.pts[j];
        if (j < e.pts.length - 1) { if (q[2] >= 0 && (window.JNR_1981_ALL_STATIONS.all[q[2]] || [])[5] !== -1) marks.push({ key: '#m' + q[2], d: tot }); } /* 線の途中の点がハブ自身のことがある（沼津など） */ else if (ei < P.edges.length - 1) marks.push({ key: e.to, d: tot }); } });
      if (tot <= 0) continue;
      for (const mk of marks) { if (hubIndex(mk.key) < 0) continue; const t = a.dep + (b.arr - a.dep) * mk.d / tot; out.push({ st: mk.key, arr: t, dep: t + 0.4, pass: !loc || skipsAt(tr, mk.key), extra: true }); } }
    RIDE_RS.set(tr, out); return out; };
  // v15.74z10 小駅（'#m'+番号）までの区間：同じ駅間（区間 e）の上で from から to まで
  const hubAlias = (fromStIdx, to) => { if (typeof to !== 'string' || to.startsWith('#m')) return to; const A = window.JNR_1981_ALL_STATIONS, row = A.all[fromStIdx]; if (!row || row[5] !== -1) return to; const h = row[4]; if (A.edgeSeq[`${h}|${to}`] || A.edgeSeq[`${to}|${h}`]) return to; // v15.78f16 主な駅が別の区間のあいだの駅でもある（大阪〜京都の新大阪）ときは、その区間の途中までを走る
    const ti = hubIndex(to); if (ti < 0) return to; const me = minorEdge('#m' + ti); return me && (me.m.u === h || me.m.v === h) ? '#m' + ti : to; };
  // 小駅 a・b がのっている区間 u→v。枝線の駅（海芝浦・上砂川など）なら、枝線もふくむ並びのほう
  const edgeOf = (u, v, a, b) => { const e = (edgeGraph()[u] || []).find((x) => x.to === v); if (!e || !e.full) return e || null; const has = (q, i) => i == null || q.pts.some((p) => p[2] === i); return has(e, a) && has(e, b) ? e : has(e.full, a) && has(e.full, b) ? e.full : e; };
  const minorEdge = (toKey, fromIdx) => { const ti = +toKey.slice(2), lr = window.jnrApp && window.jnrApp.liveRail, m = lr && lr.minorMetaByIdx && lr.minorMetaByIdx[ti]; if (!m) { const G2 = edgeGraph(); for (const u in G2) for (const e of G2[u]) { if (e.rev) continue; const kt = e.pts.findIndex((q, j) => j > 0 && q[2] === ti); if (kt > 0) return { e, kt, m: { u, v: e.to } }; } return null; } // v15.78f16 主な駅が別の区間のあいだにあるとき（新大阪）
    const fr = fromIdx != null && lr.minorMetaByIdx[fromIdx], e = edgeOf(m.u, m.v, ti, fr && fr.u === m.u && fr.v === m.v ? fromIdx : null); if (!e) return null; const kt = e.pts.findIndex((q) => q[2] === ti); return kt < 0 ? null : { e, kt, m }; };
  const posOn = (me, stIdx) => { const row = window.JNR_1981_ALL_STATIONS.all[stIdx]; if (!row) return -1; if (row[5] === -1) return row[4] === me.m.u ? 0 : row[4] === me.m.v ? me.e.pts.length - 1 : -1; return me.e.pts.findIndex((q) => q[2] === stIdx); };
  // ---------- v15.74z11 車窓の土地（国土数値情報：昭和51年の土地利用100m・標高250m → js/jnr1981_land.js、scripts/n05/make_land.py） ----------
  const LANDC = {};
  const landDec = (s) => { const out = []; let i = 0; while (i < s.length) { const v = parseInt(s[i++], 36); let n = 0, had = false; while (i < s.length) { const c = s.charCodeAt(i); if (c < 97) break; n = n * 26 + c - 97; i++; had = true; } const k = had ? n + 1 : 1; for (let j = 0; j < k; j++) out.push(v); } return out; };
  const landEdge = (key) => { if (key in LANDC) return LANDC[key]; const raw = window.JNR_1981_LAND && window.JNR_1981_LAND.e[key]; if (!raw) return (LANDC[key] = null); const lanes = raw.split(';').map(landDec); for (const [a, b] of NO_TUN[key] || []) for (let k = a; k < b && k < lanes[7].length; k++) if (lanes[7][k] === 1) lanes[7][k] = 0; for (const [a, b] of ADD_TUN[key] || []) for (let k = a; k < b && k < lanes[7].length; k++) lanes[7][k] = 1; for (const [a, b] of CITY_VIA[key] || []) for (let k = a; k <= b && k < lanes[7].length; k++) { if (lanes[7][k] === 2) lanes[7][k] = 0; if (lanes[0][k] === 11 || lanes[0][k] === 12) lanes[0][k] = 7; } { const B = lanes[7], W = (k) => [11, 12, 14, 15].some((v) => lanes[0][k] === v || lanes[1][k] === v || lanes[4][k] === v); for (let i = 0; i < B.length; i++) { if (B[i] !== 2) continue; let j = i, w = 0, t = 0; while (j < B.length && B[j] === 2) { if (W(j)) w++; if (lanes[0][j] >= 7 && lanes[0][j] <= 10) t++; j++; } if (j - i >= 5 && !w && t >= (j - i) * 0.8) for (let k = i; k < j; k++) B[k] = 0; i = j; } } /* v15.78f160 500m以上つづき水のない町の「鉄橋」は、後年の高架が地図にのったもの。地上の線に（国立〜立川・大分・豊岡・富山など約30か所） */ PORT.land(key, lanes, seaEdge(key)); { const S = seaEdge(key), n = lanes[0].length, sK = S && S[0].length === n, HE = hwyEdge(key), hK = HE && HE.lanes[0].length === n; lanes.lk = [new Uint8Array(n), new Uint8Array(n)]; for (const sd of [0, 1]) { const o = 3 + sd * 3, wt = (c) => c === 11 || c === 14 || c === 15; for (let k = 0; k < n; k++) { if (lanes[o][k] !== 11) continue; let j = k, q = 0, m = 0, e = k; while (j < n && j - e <= 6) { if (wt(lanes[o][j])) { q++; if (sK && S[sd][j]) m++; e = j; } j++; } if (q >= 8 && m < q * 0.3) for (let i = k; i <= e; i++) { let hd = 0; if (hK) for (let g = Math.max(0, i - 2); g <= Math.min(n - 1, i + 2); g++) hd = Math.max(hd, HE.lanes[sd * 2][g] * 5); for (let l = o; l > o - 3 && (l === o || !hd || [12, 90, 175][l - o + 2] > hd + 20 /* 高速道路の手前は、これまでの池のまま */); l--) if (lanes[l][i] === 11) { lanes[l][i] = 15; lanes.lk[sd][i] = 1; } } k = e; } } } /* v15.78f330 大きな湖（800mより長く続く。浜名湖・サロマ湖・木崎湖など）は、池の板でなく海の面で描く（湖の板のはしで、海の色が直角に変わっていた） */ return (LANDC[key] = { n: lanes[0].length, lanes }); };
  const NO_TUN = { '成東|銚子': [[310, 320]], '志文|追分': [[96, 112]], '吉浜|盛': [[172, 191]] }; // v15.78f64 標高から推しはかったトンネルのうち、本当はない所（総武本線 飯岡〜倉橋・室蘭本線 栗山〜志文・盛線 陸前赤崎〜盛（湾ぞいの地上）。乗り鉄の指摘）
  const CITY_VIA = { '諫早|長崎': [[501, 517]] /* v15.78f160 浦上〜長崎は浦上川ぞいの地上の線（全部が鉄橋になっていた） */, '大船|桜木町': [[179, 198]], '桜木町|横浜': [[0, 4]], '柳井|櫛ケ浜_徳山': [[337, 349]], '川西|櫛ケ浜_徳山': [[392, 404]], '坂出|多度津': [[51, 80]] /* 徳山・宇多津〜丸亀 は後年の高架 */ }; // v15.78f158 町の高架が「橋」、わきの細い運河が「川の上」になっていて、桜木町〜関内〜石川町の2kmが海の上の鉄橋に見えた。高架橋と町にする（VIADUCT_1981 と組）
  const ADD_TUN = { '諫早|長崎': [[368, 430]] }; // v15.78f159 長崎本線の新線の長崎トンネル（元の線路の形にない所）
  const LSWAP = [0, 4, 5, 6, 1, 2, 3, 7, 10, 11, 8, 9]; // 逆向きに走る時は左右を入れかえ
  // 区間 e を e の向きの割合 f0→f1 だけ、100mごとの行 [中, 左60/120/220, 右60/120/220, トンネル, 左高150/400, 右高150/400] にして out へ
  const landPiece = (e, f0, f1, out) => { const d = landEdge(e.key); if (!d) return false; const n = d.n;
    const a = e.rev ? 1 - f0 : f0, b = e.rev ? 1 - f1 : f1, N = e.runs ? Math.max(1, Math.round(e.len / 100)) : n, cl = (x) => Math.max(0, Math.min(N - 1, x));
    const ia = cl(Math.floor(a * N)), ib = cl(Math.floor(b * N - (b > a ? 1e-6 : -1e-6))), st = ib >= ia ? 1 : -1, bw = b < a;
    // v15.78f159 枝線への寄り道をのぞいた道すじ（e.runs）では、100mごとに、元のデータの何行目を・どちら向きに使うかを引く
    const rowOf = !e.runs ? (k) => [k, 1] : (k) => { let x = (k + 0.5) / N * e.runs.reduce((q, r) => q + Math.abs(r[1] - r[0]), 0); for (const r of e.runs) { const L = Math.abs(r[1] - r[0]); if (x <= L || r === e.runs[e.runs.length - 1]) { const dr = r[1] < r[0] ? -1 : 1, y = r[0] + dr * Math.min(x, L); return [Math.max(0, Math.min(n - 1, Math.floor(y * 10 / e.T * n))), dr]; } x -= L; } };
    if (out.meta && !e.runs) out.meta.push({ key: e.key, n, ia, st, k0: out.length, k1: out.length + Math.abs(ib - ia) }); // v15.74z15 見本の区間の位置合わせ用
    const dm = demEdge(e.key), okD = dm && dm[0].length === n, rdE = roadEdge(e.key), okR = rdE && rdE.lanes[0].length === n; const rlE = railEdge(e.key), okL = rlE && rlE.lanes[0].length === n; const hwE = hwyEdge(e.key), okH = hwE && hwE.lanes[0].length === n, wtE = waterEdge(e.key), okW = wtE && wtE[0].length === n, seE = seaEdge(e.key), okS = seE && seE[0].length === n; // v15.74k7 行の 12..18 = 左の高さ(30m標高、off の7点)、19..25 = 右。なければ 255
    for (let kk = ia; ; kk += st) { const [k, dr] = rowOf(kk), sw = bw !== (dr < 0), row = new Uint8Array(47); { const K = d.lanes.lk; if (K) { row[45] = K[sw ? 1 : 0][k]; row[46] = K[sw ? 0 : 1][k]; } }
      if (out.meta && e.runs) { const m = out.meta[out.meta.length - 1], s2 = st * dr; if (m && m.run === e && m.k1 === out.length - 1 && m.st === s2 && k === m.ia + (m.k1 - m.k0 + 1) * s2) m.k1++; else out.meta.push({ key: e.key, n, ia: k, st: s2, k0: out.length, k1: out.length, run: e }); } for (let j = 0; j < 12; j++) row[j] = d.lanes[sw ? LSWAP[j] : j][k]; for (let j = 0; j < 14; j++) row[12 + j] = okD ? dm[sw ? (j + 7) % 14 : j][k] : 255; for (let j = 0; j < 4; j++) row[26 + j] = okR ? rdE.lanes[sw ? (j + 2) % 4 : j][k] : 255; row[30] = okL ? rlE.lanes[0][k] : 255; for (let j = 0; j < 4; j++) row[31 + j] = okL ? rlE.lanes[1 + (sw ? (j + 2) % 4 : j)][k] : 255; for (let j = 0; j < 4; j++) row[35 + j] = okH ? hwE.lanes[sw ? (j + 2) % 4 : j][k] : 0; for (let j = 0; j < 4; j++) row[39 + j] = okW ? wtE[sw ? (j + 2) % 4 : j][k] : 0; if (okS) for (let j = 0; j < 2; j++) row[43 + j] = seE[sw ? 1 - j : j][k]; out.push(row); if (kk === ib) break; } // 26..29 = 左の道の距離(5m)・種類・右の距離・種類
    return true; };
  const edgeFrac = (e) => e._frac || (e._frac = (() => { if (e.sm) { const T = e.sm[e.sm.length - 1] || 1; return e.sm.map((x) => x / T); } const c = [0]; for (let j = 1; j < e.pts.length; j++) c.push(c[j - 1] + llDist(e.pts[j - 1], e.pts[j])); const L = c[c.length - 1] || 1; return c.map((x) => x / L); })());
  const pathLen = (P) => { let s = 0; if (!P) return Infinity; for (let j = 1; j < P.length; j++) s += llDist(P[j - 1], P[j]); return s; };
  const landRoute = (fromStIdx, toKey) => { if (!window.JNR_1981_LAND) return null; const A = window.JNR_1981_ALL_STATIONS, row = A.all[fromStIdx]; if (!row) return null; const out = []; out.meta = [];
    const hubs = (u, v) => { if (u === v) return true; const P = hubPath(u, v); if (!P || !P.edges) return false; for (const e of P.edges) if (!landPiece(e, 0, 1, out)) return false; return true; };
    const isM = typeof toKey === 'string' && toKey.startsWith('#m');
    if (row[5] === -1) {
      if (!isM) return hubs(row[4], toKey) && out.length ? out : null;
      const me = minorEdge(toKey, fromStIdx); if (!me) return null; const ft = edgeFrac(me.e)[me.kt];
      if (row[4] === me.m.u) return landPiece(me.e, 0, ft, out) ? out : null;
      if (row[4] === me.m.v) return landPiece(me.e, 1, ft, out) ? out : null;
      return null; }
    const lr = window.jnrApp && window.jnrApp.liveRail, m = lr && lr.minorMetaByIdx && lr.minorMetaByIdx[fromStIdx]; if (!m) return null;
    const tM = isM ? minorEdge(toKey, fromStIdx) : null, e = tM ? tM.e : edgeOf(m.u, m.v, fromStIdx); if (!e) return null; const kf = e.pts.findIndex((q) => q[2] === fromStIdx); if (kf < 0) return null; const ff = edgeFrac(e)[kf];
    if (isM) { const me = tM; if (!me || me.e.key !== e.key) return null; return landPiece(e, ff, edgeFrac(e)[me.kt], out) ? out : null; }
    const eL = pathLen(e.pts), viaV = (1 - ff) * eL + (m.v === toKey ? 0 : pathLen(hubPath(m.v, toKey))), viaU = ff * eL + (m.u === toKey ? 0 : pathLen(hubPath(m.u, toKey)));
    const ok = viaV <= viaU ? landPiece(e, ff, 1, out) && hubs(m.v, toKey) : landPiece(e, ff, 0, out) && hubs(m.u, toKey);
    return ok && out.length ? out : null; };
  // v15.74z19 沿線の目印（OpenStreetMap 系の地図データ → js/jnr1981_marks_*.js、scripts/n05/make_marks.py）
  //   区間キーごとに「100mの行, 種別と左右(1左 2右, u→v), 線路からの距離m, 名前[, 標高/面積]」
  const MARKC = {};
  // v15.74k9 トンネル・鉄橋の名前：lr の行 k〜e（f 1 トンネル / 2 鉄橋）に重なる、名前のついた所（jnr1981_tnames）
  const TNC = {};
  const tnamesOf = (key) => { if (key in TNC) return TNC[key]; const raw = window.JNR_1981_TNAMES && window.JNR_1981_TNAMES.e[key]; return (TNC[key] = raw ? raw.split('|').map((t) => { const a = t.split(','); return { k0: +a[0], k1: +a[1], t: a[2], nm: a.slice(3).join(',') }; }) : []); };
  const tunnelName = (lr, k, e, f) => { if (!lr || !lr.meta) return null; let best = null, bo = 0;
    for (const m of lr.meta) { const a = Math.max(k, m.k0), b = Math.min(e, m.k1); if (a > b) continue; const ea = m.ia + (a - m.k0) * m.st, eb = m.ia + (b - m.k0) * m.st, lo = Math.min(ea, eb), hi = Math.max(ea, eb);
      for (const q of tnamesOf(m.key)) { if (f === 1 ? q.t === 'B' : q.t !== 'B') continue; const fam = q.t === 'F', ov = fam ? (q.k0 >= lo - 3 && q.k0 <= hi + 3 && (e - k + 1) >= 15 ? 1 : 0) : Math.min(hi, q.k1) - Math.max(lo, q.k0) + 1;
        if (ov > bo || (ov > 0 && best && best.fam && !fam)) { bo = ov; best = { nm: q.nm, fam }; } } }
    return best ? best.nm : null; };
  const BDC = {};
  const bldgOf = (key) => { if (key in BDC) return BDC[key]; const raw = window.JNR_1981_BLDG && window.JNR_1981_BLDG.e[key]; return (BDC[key] = raw ? raw.split('|').map((t) => { const a = t.split(','); return { k: +a[0], kd: a[1][0], sd: +a[1][1], d: +a[2], len: +a[3], dep: +a[4], nm: a[5] || '' }; }) : []); };
  // v15.74k9 1981年にあった都市の高架（調べた区間だけ）。[緯度,経度] の折れ線と、まわり180m。ここ以外の町なかの長い高架は後年の連続立体交差として地平にする（make_land）
  const VIADUCT_1981 = [
    [[35.6812, 139.7671], [35.6750, 139.7630], [35.6663, 139.7583], [35.6555, 139.7570]], // 東京〜有楽町〜新橋〜浜松町（明治・大正のれんがの高架）
    [[35.6812, 139.7671], [35.6916, 139.7709], [35.6984, 139.7731], [35.7075, 139.7746], [35.7138, 139.7773]], // 東京〜神田〜秋葉原〜御徒町〜上野
    [[35.6916, 139.7709], [35.6997, 139.7650]], // 中央線 神田〜御茶ノ水
    [[35.6997, 139.7650], [35.6984, 139.7731], [35.6973, 139.7863], [35.6957, 139.7934]], // 総武線 御茶ノ水〜秋葉原〜浅草橋〜両国
    [[35.7056, 139.6658], [35.7050, 139.6496], [35.7053, 139.6363], [35.7046, 139.6200], [35.7031, 139.5998], [35.7027, 139.5797], [35.7027, 139.5607]], // 中央線 中野〜三鷹（1966〜69年に高架）
    [[34.7025, 135.4959], [34.6942, 135.4870], [34.6823, 135.4664], [34.6694, 135.4615], [34.6604, 135.4799], [34.6524, 135.5005], [34.6466, 135.5133], [34.6614, 135.5283], [34.6787, 135.5341], [34.6966, 135.5285], [34.7018, 135.5142], [34.7025, 135.4959]], // 大阪環状線
    [[35.1915, 136.8740], [35.1706, 136.8816], [35.1431, 136.9007]], // 名古屋のまわり（枇杷島〜名古屋〜金山）
    [[34.7072, 135.2147], [34.6946, 135.1958], [34.6893, 135.1878], [34.6797, 135.1781], [34.6676, 135.1700], [34.6566, 135.1468]], // 神戸（灘〜三ノ宮〜元町〜神戸〜兵庫〜鷹取）
    [[35.4602, 139.6235], [35.4511, 139.6309], [35.4443, 139.6362], [35.4395, 139.6425]], // 根岸線 高島町〜桜木町〜関内〜石川町（1964年開業の高架）
    [[33.6050, 130.4230], [33.5898, 130.4207], [33.5700, 130.4270]], // 博多（1963年に高架）
    [[34.7180, 137.7260], [34.7036, 137.7347], [34.6958, 137.7450]], // 浜松（1979年に高架）
    [[33.2619, 130.2850], [33.2641, 130.2974], [33.2654, 130.3040], [33.2662, 130.3066]], // 佐賀（1976年に高架）
    [[33.2741, 131.4998], [33.2763, 131.4991], [33.2786, 131.4999], [33.2817, 131.5013], [33.2848, 131.5015]]]; // 別府（1966年に高架）
  const viaPts = () => VIADUCT_1981._xy || (VIADUCT_1981._xy = VIADUCT_1981.map((L) => L.map(([la, lo]) => [lo * 111320 * Math.cos(35 * Math.PI / 180), la * 110574])));
  const nearVia = (lat, lon) => { const x = lon * 111320 * Math.cos(35 * Math.PI / 180), y = lat * 110574; for (const L of viaPts()) for (let i = 1; i < L.length; i++) { const [ax, ay] = L[i - 1], [bx, by] = L[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < 300) return true; } return false; };
  const viaAt = (R, s) => R.via81.some((q) => s >= q[0] && s <= q[1]);
  const viaRanges = (g) => { const out = []; const L = g.cum[g.cum.length - 1] || 1; let a = null;
    for (let j = 0; j < g.pts.length; j++) { const n = j ? Math.max(1, Math.ceil((g.cum[j] - g.cum[j - 1]) / 60)) : 1;
      for (let k = j ? 1 : 0; k <= n; k++) { const f = j ? k / n : 0, p0 = g.pts[j ? j - 1 : 0], p1 = g.pts[j], la = p0[0] + (p1[0] - p0[0]) * f, lo = p0[1] + (p1[1] - p0[1]) * f, cc = j ? g.cum[j - 1] + (g.cum[j] - g.cum[j - 1]) * f : 0, ss = g.s0 + cc / L * g.Dtot;
        if (nearVia(la, lo)) { if (a == null) a = ss; } else if (a != null) { out.push([a, ss]); a = null; } } }
    if (a != null) out.push([a, g.s0 + g.Dtot]); return out; };
  const STE = {};
  const EL_ST = /^(尼崎|宝塚)$/; // 電車の列車がこの表にないが、架線のある駅（尼崎〜宝塚は1981年に電化）
  const stElec = (idx) => idx in STE ? STE[idx] : (STE[idx] = EL_ST.test(((window.JNR_1981_ALL_STATIONS.all[idx] || [])[0]) || '') || departuresAt(idx).some((d) => (d.tr.car === 'shonan' && d.tr.type !== 'rapid') || d.tr.car === 'limited' || d.tr.wire || d.tr.m583));
  const marksOf = (key) => { if (key in MARKC) return MARKC[key]; const raw = window.JNR_1981_MARKS && window.JNR_1981_MARKS.e[key];
    return (MARKC[key] = raw ? raw.split('|').map((t) => { const a = t.split(','); return { k: +a[0], kd: a[1][0], sd: +a[1][1], d: +a[2], nm: a[3], v: a[4] != null ? +a[4] : null }; }) : []); };
  const KEEP = /^(弘前|松本|犬山|彦根|姫路|松江|備中松山|丸亀|松山|伊予松山|宇和島|高知|丸岡|大阪|名古屋|小田原|熊本|広島|岡山|和歌山|岐阜|浜松|岸和田|福山|若松|会津若松|鶴ヶ|鶴ケ|島原|平戸|小倉|唐津|中津|岩国|大垣|郡上八幡|伊賀上野|上野|洲本|今治|富山|松前|千葉|岡崎|熱海|伏見桃山|墨俣)城$/; // 1981年に天守（復興を含む）が立っていた城
  const MARK_MAJOR = { r: 9, k: 8, p: 7, l: 7, i: 6, w: 6, c: 5, g: 5, v: 5, b: 4 }; // 放送して窓へ向く。q 小川・s 神社・t 寺 は字幕だけ
  const markText = (m, side) => { const sd = side > 0 ? '右手' : side < 0 ? '左手' : '線路ぎわ', nm = m.nm;
    switch (m.kd) {
      case 'r': case 'q': return `${nm}をわたります`;
      case 'l': return m.d < 30 ? `${nm}のほとりを走ります` : `${sd}に${nm}`;
      case 'p': return `${m.d > 15000 ? `${sd}の遠くに` : `${sd}に`}${nm}（${m.v}m）`;
      case 'i': return `${sd}に${nm}`;
      case 'c': return `${sd}に${nm}`;
      case 'w': return `${sd}すぐに${nm}`;
      case 'g': return m.d < 400 ? `${nm}のあたりを越えます` : `${sd}の山に${nm}`;
      case 'v': return `${nm}を走ります`;
      case 'b': return `${sd}に${nm}`;
      case 'k': return KEEP.test(nm) ? `${sd}に${nm}の天守` : `${sd}に${nm}${/跡|址/.test(nm) ? '' : '跡'}`;
      case 's': return `${sd}に${nm}`;
      case 't': return `${sd}に${nm}`;
    } return nm; };
  // 走る距離 s（乗った所からの道のり）の土地の行
  const seaNat = (R, s, side) => { const q = landRows(R, s); if (!q) return null; const rs = side === (R.dir || 1), b0 = rs ? 19 : 12; // v15.78f18 全国の海ぞい：海までの距離と、線路が海よりどれだけ高いか（30m標高の海の点から）
    const shOf = (r) => { for (let j = 0; j < 3; j++) { const v = r[(rs ? 4 : 1) + j]; if (v === 14 || v === 15) return j === 2 && r.length > 46 && r[rs ? 46 : 45] && r[rs ? 5 : 2] === 11 ? 100 /* v15.78f330 高速道路のすぐ先から湖 */ : [12, 90, 175][j]; } return null; }, sA = shOf(q.a), sB = shOf(q.b), oD = seaDist(q, rs); let shore = sA == null ? sB : sB == null ? sA : sA + (sB - sA) * q.t; if (shore == null && oD > 0 && oD < 440) shore = Math.max(40, oD - 15); // v15.78f114
    if (shore == null || !(q.a.length > 12 && q.a[b0] !== 255 && q.b[b0] !== 255)) return null; let m = 0; DEM_OFF.forEach((o2, i2) => { if (o2 >= shore - 5) m = Math.min(m, demH(q.a[b0 + i2]) * (1 - q.t) + demH(q.b[b0 + i2]) * q.t); });
    const hh = Math.min(60, -m); return { shore, hs: hh > 2.5 ? hh - 1 : 0 }; };
  // v15.78f60 乗り鉄の全線乗車「窓の前が擁壁や草の斜面でふさがる」：乗り鉄は景色のよい側に座る。この先の区間の左右を、海・川・湖があるか、すぐ横が上り斜面（切り通し）か、下が見わたせるかで比べる
  const viewSide = (R, s0, s1) => { const sc = { 1: 0, '-1': 0 }, se = { 1: 0, '-1': 0 }; let n = 0; const step = Math.max(40, (s1 - s0) / 60);
    for (let s = s0 + step / 2; s < s1; s += step) { const q = landRows(R, s); if (!q || q.near[7] === 1) continue; n++;
      for (const sd of [1, -1]) { const rs = sd === (R.dir || 1), r = q.near, cc = [r[(rs ? 4 : 1)], r[(rs ? 5 : 2)], r[(rs ? 6 : 3)]]; let v = 0;
        const oS = seaDist(q, rs); if (cc.some((c) => c === 14 || c === 15) || (oS > 0 && oS < 300)) se[sd]++; if (oS > 0 && oS < 440) v = Math.max(v, oS < 300 ? 1.5 : 1.0); cc.forEach((c, j) => { if (c === 14 || c === 15) v = Math.max(v, [3, 2.5, 1.6][j]); else if (c === 11 || c === 12) v = Math.max(v, [1.5, 1.1, 0.6][j]); }); { const wj = rs ? 41 : 39; if (r.length > 42 && r[wj]) { const wd = r[wj] * 5, ww = r[wj + 1] * 5; v = Math.max(v, (wd < 60 ? 1.8 : wd < 150 ? 1.3 : 0.7) * Math.min(1, 0.4 + ww / 30)); } } /* v15.78f103 本物の川・湖（OSM）の見える側 */
        const b0 = rs ? 19 : 12; if (r.length > 25 && r[b0] !== 255) { const H = [0, 1, 2, 3].map((i) => demH(r[b0 + i]) - (CANOPY[cc[Math.min(2, i >> 1)]] || 0)), fr = Math.max(H[2], H[3]) + 2; for (let i = 0; i < 2; i++) if (H[i] > fr && H[i] > 3) H[i] = fr + (H[i] - fr) * 0.25; const up = Math.max(H[0], H[1] - 2, H[2] - 6);
          if (up > 3) v -= Math.min(3, (up - 3) / 4); if (H[2] < -6 || H[3] < -10) v += 1; }
        sc[sd] += v; } }
    return n ? { r: sc[1] / n, l: sc[-1] / n, sr: se[1] / n, sl: se[-1] / n } : null; };
  const PAGODA_RE = /^(善通寺|東寺|教王護国寺|法隆寺|明王院|仁和寺|醍醐寺|法観寺|備中国分寺|池上本門寺|輪王寺|海住山寺)$/; // v15.78f22 五重塔のある寺（遠くからも見える）
  let ONSEN_P = null; const ONSEN_N = new Set('鳴子 赤湯 越後湯沢 水上 湯檜曽 熱海 伊東 湯河原 上諏訪 下呂 由布院 別府 指宿 浅虫 天童 大鰐 月岡 あつみ温泉 作並 戸倉 石和 岩室 加賀温泉 粟津 芦原温泉 和倉温泉 白浜 紀伊勝浦 玉造温泉 温泉津 川棚温泉 城崎 湯田温泉 武雄温泉 海潟温泉 上山 かみのやま 飯坂温泉 湯野浜温泉 皆生 三朝 有馬温泉'.split(' ')); // v15.78f22 1981年の駅名で、駅のそばに温泉町がある所
  const GRAPE_B = [[35.52, 35.78, 138.42, 138.82], [38.0, 38.3, 140.08, 140.3], [36.07, 36.16, 137.88, 138.0], [34.63, 34.75, 133.65, 133.95]]; /* v15.78f32 ぶどう棚の産地（甲府盆地・山形の上山〜赤湯・塩尻の桔梗ヶ原・岡山） */
  const TEA_B = [[34.72, 35.02, 137.95, 138.42], [35.78, 35.9, 139.3, 139.5], [34.84, 34.96, 135.74, 135.86], [31.25, 31.65, 130.25, 130.65], [33.15, 33.3, 130.5, 130.75]]; /* v15.78f36 茶畑の産地（静岡の牧之原〜金谷・狭山・宇治・知覧・八女） */
  const teaAt = (lat, lon) => TEA_B.some(([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d);
  const IND_B = [[33.85, 33.92, 130.74, 130.88, 1], [35.48, 35.54, 139.66, 139.76, 2], [34.93, 35.0, 136.6, 136.66, 2], [42.3, 42.36, 140.95, 141.02, 1], [33.0, 33.06, 130.42, 130.47, 3], [35.55, 35.62, 140.05, 140.12, 1], [34.03, 34.065, 131.74, 131.82, 2], [35.14, 35.165, 138.64, 138.71, 3], [39.262, 39.285, 141.86, 141.89, 1], [42.625, 42.65, 141.57, 141.62, 3], [32.57, 32.6, 131.65, 131.69, 3], [33.94, 33.965, 131.23, 131.26, 3]]; /* v15.78f42/f163 工業地帯。1 製鉄（八幡・戸畑、室蘭、千葉、釜石）、2 石油化学（川崎・鶴見、四日市、徳山）、3 製紙・化学（大牟田、富士、苫小牧、延岡、宇部） */
  const DUNE_B = [[35.49, 35.56, 133.8, 134.3], [35.43, 35.55, 133.22, 133.33], [38.88, 39.06, 139.78, 139.9]]; /* v15.78f44 砂丘の浜（鳥取〜青谷、弓ヶ浜、庄内） */
  const duneAt = (lat, lon) => DUNE_B.some(([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d);
  const YASHIKI_B = [[37.9, 38.75, 140.75, 141.35, 'igune'], [36.55, 36.72, 136.85, 137.05, 'igune'], [35.3, 35.45, 132.6, 132.95, 'tsuiji']]; /* v15.78f47 屋敷林の地方（仙台平野・砺波・出雲） */
  const BOTA_B = [[33.55, 33.82, 130.6, 130.9]]; /* v15.78f45 筑豊炭田（飯塚・直方・田川）のボタ山 */
  const SETO_B = [[33.85, 34.5, 132.2, 134.5]]; /* v15.78f45 瀬戸内海 */
  const indAt = (lat, lon) => (IND_B.find(([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d) || [])[4] || 0;
  const grapeAt = (lat, lon) => GRAPE_B.some(([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d);
  const onsenNear = (lat, lon) => { if (!ONSEN_P) ONSEN_P = (window.JNR_1981_ALL_STATIONS.all || []).filter((r) => ONSEN_N.has(r[0])).map((r) => [r[1], r[2]]); let best = 1e9; for (const [a, b] of ONSEN_P) { const dy = (a - lat) * 111000, dx = (b - lon) * 111000 * Math.cos(lat * Math.PI / 180), d = dx * dx + dy * dy; if (d < best) best = d; } return Math.sqrt(best) < 1600 ? 1 : 0; };
  const landRowAt = (R, s) => { const L = R.landSegs; if (!L || !L.length) return null; let g = L[0]; for (const q of L) if (q.s0 <= s) g = q; const N = g.rows.length; return g.rows[Math.max(0, Math.min(N - 1, Math.floor((s - g.s0) / g.Dtot * N)))]; };
  const routePts = (stIdx, toHub) => { const A = window.JNR_1981_ALL_STATIONS, row = A.all[stIdx]; if (!row) return null;
    if (typeof toHub === 'string' && toHub.startsWith('#m')) { const me = minorEdge(toHub, stIdx); if (!me) return null; const kf = posOn(me, stIdx); if (kf < 0) return null;
      return kf <= me.kt ? me.e.pts.slice(kf, me.kt + 1) : me.e.pts.slice(me.kt, kf + 1).reverse(); }
    if (row[5] === -1) return hubPath(row[4], toHub);
    const lr = window.jnrApp && window.jnrApp.liveRail, m = lr && lr.minorMetaByIdx && lr.minorMetaByIdx[stIdx]; if (!m) return null;
    const e = edgeOf(m.u, m.v, stIdx); if (!e) return null; const k = e.pts.findIndex((q) => q[2] === stIdx); if (k < 0) return null;
    const towardV = e.pts.slice(k), towardU = e.pts.slice(0, k + 1).reverse();
    const viaV = m.v === toHub ? towardV : (hubPath(m.v, toHub) ? towardV.concat(hubPath(m.v, toHub)) : null), viaU = m.u === toHub ? towardU : (hubPath(m.u, toHub) ? towardU.concat(hubPath(m.u, toHub)) : null);
    const L = (P) => { let s = 0; if (P) for (let j = 1; j < P.length; j++) s += llDist(P[j - 1], P[j]); return P ? s : Infinity; };
    return L(viaV) <= L(viaU) ? viaV : viaU; };
  // ---------- v15.74z 本物の線路の曲がり（国土数値情報 N05 の1981年の国鉄線から、区間ごとのカーブを取り出したもの：js/jnr1981_curves.js） ----------
  const N05C = {};
  const n05Edge = (key) => { if (key in N05C) return N05C[key]; const raw = window.JNR_1981_CURVES && window.JNR_1981_CURVES[key]; if (!raw) return (N05C[key] = null);
    const parts = raw.split(';'), L = +parts[0] * 10, stops = [0, ...(parts[1] ? parts[1].split(' ').map((x) => +x * 10) : []), L], cur = []; let pos = 0;
    for (let j = 2; j < parts.length; j++) { if (!parts[j]) continue; const [g, l, a] = parts[j].split(',').map(Number); const st = pos + g * 10; cur.push([st, l * 10, a / 2]); pos = st + l * 10; }
    return (N05C[key] = { L, stops, cur }); };
  // 区間 e を向き（e.rev）どおりに：{L, stops(e.pts と同じ並び), cur[[始まり,長さ,角度]]}
  const n05Rt = (e) => { const d = n05Edge(e.key); if (!d || !e.sm) return d; if (e._n05) return e._n05; const f = d.L / e.T, sm = e.rev ? e.sm.map((x) => e.len - x).reverse() : e.sm;
    const j = e.runs ? n05Join(e.runs.map(([a, b]) => n05Cut(d, a * 10 * f, b * 10 * f))) : d; return (e._n05 = { L: j.L, cur: j.cur, stops: sm.map((x) => x / e.len * j.L) }); };
  const n05Dir = (e) => { const d = n05Rt(e); if (!d) return null; if (!e.rev) return d;
    return { L: d.L, stops: d.stops.map((x) => d.L - x).reverse(), cur: d.cur.map(([st, l, a]) => [d.L - st - l, l, -a]).reverse() }; };
  // 区間の a〜b(m) の部分を切り出し、向きを rev で
  const n05Cut = (d, a, b) => { const out = []; if (b >= a) { for (const [st, l, ang] of d.cur) { const s0 = Math.max(st, a), s1 = Math.min(st + l, b); if (s1 - s0 > 5) out.push([s0 - a, s1 - s0, ang * (s1 - s0) / l]); } return { L: b - a, cur: out }; }
    for (const [st, l, ang] of d.cur) { const s0 = Math.max(st, b), s1 = Math.min(st + l, a); if (s1 - s0 > 5) out.push([a - s1, s1 - s0, -ang * (s1 - s0) / l]); } out.reverse(); return { L: a - b, cur: out }; };
  const n05Join = (list) => { if (list.some((x) => !x)) return null; let off = 0; const cur = []; for (const x of list) { x.cur.forEach(([st, l, a]) => cur.push([st + off, l, a])); off += x.L; } return { L: off, cur }; };
  const n05Hubs = (from, to) => { const P = hubPath(from, to); if (!P || !P.edges) return null; return n05Join(P.edges.map((e) => { const d = n05Dir(e); return d && { L: d.L, cur: d.cur }; })); };
  // 駅 stIdx から toHub までの本物の線路のカーブ（データのない区間があれば null）
  const n05Route = (stIdx, toHub) => { const A = window.JNR_1981_ALL_STATIONS, row = A.all[stIdx]; if (!row || !window.JNR_1981_CURVES) return null;
    if (typeof toHub === 'string' && toHub.startsWith('#m')) { const me = minorEdge(toHub, stIdx); if (!me) return null; const d = n05Dir(me.e); if (!d || d.stops.length !== me.e.pts.length) return null;
      const kf = posOn(me, stIdx); return kf < 0 ? null : n05Join([n05Cut(d, d.stops[kf], d.stops[me.kt])]); }
    if (row[5] === -1) return n05Hubs(row[4], toHub);
    const lr = window.jnrApp && window.jnrApp.liveRail, m = lr && lr.minorMetaByIdx && lr.minorMetaByIdx[stIdx]; if (!m) return null;
    const e = edgeOf(m.u, m.v, stIdx); if (!e) return null; const d = n05Dir(e); if (!d || d.stops.length !== e.pts.length) return null;
    const k = e.pts.findIndex((q) => q[2] === stIdx); if (k < 0) return null; const x = d.stops[k];
    const viaV = m.v === toHub ? n05Join([n05Cut(d, x, d.L)]) : n05Join([n05Cut(d, x, d.L), n05Hubs(m.v, toHub)]);
    const viaU = m.u === toHub ? n05Join([n05Cut(d, x, 0)]) : n05Join([n05Cut(d, x, 0), n05Hubs(m.u, toHub)]);
    return !viaU ? viaV : !viaV ? viaU : viaV.L <= viaU.L ? viaV : viaU; };
  // 本物の長さ L の線路のカーブを、ゲームで走る距離 Dtot に合わせる（縮めすぎて半径150mより急にはしない）
  const n05Curves = (rt, Dtot) => { const sc = Dtot / rt.L, out = []; let last = 0;
    for (const [st, l, ang] of rt.cur) { const th = ang * Math.PI / 180; let a = st * sc, len = l * sc; const need = Math.abs(th) * 150; if (len < need) { a -= (need - len) / 2; len = need; }
      a = Math.max(a, last); if (a >= Dtot) break; out.push({ a, b: a + len, k: th / len }); last = a + len; }
    return out; };
  // 曲がり（左回りが＋）を、走る距離 Dtot に引きのばした区間 {a,b,k} にする
  const curvesFrom = (pts, Dtot, start) => { if (!pts || pts.length < 3) return [];
    const o = pts[0], k0 = Math.PI / 180, P0 = pts.map((q) => [(q[1] - o[1]) * k0 * Math.cos(o[0] * k0) * 6371000, (q[0] - o[0]) * k0 * 6371000]);
    const P = [P0[0]]; for (const q of P0) if (Math.hypot(q[0] - P[P.length - 1][0], q[1] - P[P.length - 1][1]) > 80) P.push(q); if (P.length < 3) return [];
    const cum = [0]; for (let j = 1; j < P.length; j++) cum.push(cum[j - 1] + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]));
    const sc = Dtot / cum[cum.length - 1], out = [];
    for (let j = 1; j < P.length - 1; j++) { const h1 = Math.atan2(P[j][1] - P[j - 1][1], P[j][0] - P[j - 1][0]), h2 = Math.atan2(P[j + 1][1] - P[j][1], P[j + 1][0] - P[j][0]);
      let th = h2 - h1; while (th > Math.PI) th -= 2 * Math.PI; while (th < -Math.PI) th += 2 * Math.PI;
      if (Math.abs(th) < 5 * k0) continue; th = Math.max(-80 * k0, Math.min(80 * k0, th)); // 5度より小さいのは座標の丸めの誤差とみなす
      const gap = Math.min(cum[j] - cum[j - 1], cum[j + 1] - cum[j]) * sc; const Lc = Math.max(Math.min(900, Math.max(150, gap * 0.7)), Math.abs(th) * 420);
      const a = Math.max(start, cum[j] * sc - Lc / 2); out.push({ a, b: a + Lc, k: th / Lc }); }
    return out; };
  // 線路の形（u＝駅での x の続き）→ 場所と向き。走り出しの駅のあたりはまっすぐ
  const mkPath = (R, dirSign) => { const ds = 2, X = [0], Z = [0], Ph = [0];
    const kap = (sg) => { let k = 0; for (const q of R.curv) if (sg >= q.a && sg < q.b) k += q.k; return k; };
    const ext = (n) => { while (X.length <= n) { const j = X.length - 1, ph = Ph[j], k = kap(j * ds + ds / 2), pm = ph + k * ds / 2; X.push(X[j] + dirSign * Math.cos(pm) * ds); Z.push(Z[j] - dirSign * Math.sin(pm) * ds); Ph.push(ph + k * ds); } };
    R.Fmax = () => (X.length - 1) * ds;
    R.F = (u) => { const sg = (u - R.uDep) * dirSign; if (sg <= 0) return { x: u, z: R.zc, phi: 0 }; const f = sg / ds, n = Math.floor(f), w = f - n; ext(n + 1);
      return { x: R.uDep + X[n] + (X[n + 1] - X[n]) * w, z: R.zc + Z[n] + (Z[n + 1] - Z[n]) * w, phi: Ph[n] + (Ph[n + 1] - Ph[n]) * w }; }; };

  const disposeTree = (g) => { g.traverse((o) => { if (o.geometry && !(o.geometry.userData && o.geometry.userData.cached)) o.geometry.dispose(); }); }; // v15.78f1 しるしで見分ける（毎回 Set を作ると重かった）
  const disposeLater = (R, g) => { (R.dq = R.dq || []).push(g); }; // 車窓の区画は次のこまから1つずつ片づける（スマホのつまずき減らし）

  // ---------- 本体 ----------
  class StationWalk {
    constructor() { this.open = false; }

    start(stIdx, opt) {
      const app = window.jnrApp, allSt = window.JNR_1981_ALL_STATIONS;
      if (!allSt || !allSt.all[stIdx]) return;
      const name = allSt.all[stIdx][0];
      const dirs = (app && app.tour) ? app.tour.getStationDirections(stIdx) : [];
      const prof = PROFILES[name] && allSt.all[stIdx][5] === -1 ? PROFILES[name] : null;
      let deps = departuresAt(stIdx);
      if (prof) deps = deps.filter((d) => profileTrack(prof, d.tr) != null);
      { // 場面の向き（FLIP）を先に決める。上り・下りの名前と本当の進む向きがちがう列車（線のつながる駅）は、次の駅のある方へ走らせる
        const be = lineBearing(stIdx, deps), rw = allSt.all[stIdx], ST = window.JNR_1981_DATA.stations; FDIR = new Map();
        for (const d of deps) { const nx = d.next && ST[d.next.st]; if (!nx || (nx.lat === rw[1] && nx.lon === rw[2])) continue; const c = Math.cos((brgOf({ lat: rw[1], lon: rw[2] }, nx) - be) * Math.PI / 180); if (Math.abs(c) > 0.5) FDIR.set(d.tr, c > 0 ? 'down' : 'up'); } }
      let type = prof ? 'large' : allSt.all[stIdx][0] === '宇美' ? 'small' : classify(stIdx, deps); // f213 宇美は写真のとおり、小さなブロック造りの駅舎
      const row = allSt.all[stIdx];
      const LMs = !prof && landmarkOf(name, row[1]); if (LMs && !LMs.modern && LMs.kind !== 'flat') type = 'medium'; // 木造の史実駅舎は木造駅舎の大きさの型で（駅ビルの型だと形がくずれる）
      const L = prof ? buildLayoutProfile(prof) : buildLayout(type);
      if (!prof || (landmarkOf(name, row[1]) && !landmarkOf(name, row[1]).modern)) { L.look = stationLook(name, row[1], row[2], type); if (Q() && L.look.office && L.shelter && window.__SW_EKI) { L.staff = true; L.shelter.x = 16; } }
      if (LMs && (LMs.modern || LMs.kind === 'flat') && L.building) L.building.wood = false; // 鉄筋の駅舎
      const electrified = EL_ST.test(name) || deps.some((d) => d.tr.car === 'shonan' || d.tr.car === 'limited' || d.tr.wire || d.tr.m583);
      const now = new Date();
      { const q = window.JNR_1981_ALL_STATIONS && window.JNR_1981_ALL_STATIONS.all[stIdx]; window.__SW_AT = TRAIN_AT = q ? [q[1], q[2], !!electrified] : null; }
      this.ctx = { stIdx, name, dirs, deps, type, L, electrified, onlyHS: !deps.length && deps.excluded > 0 };
      this.clock = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
      const arv = opt && opt.arrive; if (arv && arv.clock != null) this.clock = arv.clock; else if (opt && opt.clock != null) this.clock = ((opt.clock % 1440) + 1440) % 1440; // v15.74z 地図の24hダイヤの時刻のまま入る // v15.74x 列車で着いた駅：その時刻のまま
      { const h = this.clock / 60; this.ctx.lateHall = h >= 22.5 || h < 5.5; } // v15.78f267 夜ふけは広間の人と荷物を少なく
      this.timeRate = 1 / 60;
      this.train = null; this.cine = null; this.auto = false; this.route = null; this.yawTarget = null; this._walkT = 0; this._bob = 0; this._ffTarget = null; this._boardMin = null; this._skyLabel = null;
      this.runMode = false; this._goRun = false; this._vx = 0; this._vz = 0; this._spd = 0; this._vNow = 0; this._vyaw = 0; this._vpitch = 0; this._keyTurn = 0; this._bobAmp = 0; this._lastTapT = 0; this._lastLookDrag = 0;
      this.state = { hasTicket: type === 'small', punched: type === 'small', pick: null, waiting: false, boarded: false };
      this._ui();
      this._three();
      this.open = true; { const f = document.getElementById('swEnterFab'); if (f) f.style.display = 'none'; }
      this._applySky(true); this._liteBtn();
      this._spawnPeople(); if (Q()) this._nightLamps();
      if (arv) this._arriveSetup(arv);
      this._setGoal();
      this._refreshBoards(true);
      Ambience.start(type, skyFor(this.clock).night >= 0.8);
      if (type !== 'small' && !arv) setTimeout(() => { if (this.open) Speech.say(`本日も、国鉄をご利用いただきまして、ありがとうございます。${name}駅です。`); }, 900);
      this._loop();
    }

    // 列車で着いた：降りたホームに立ち、乗ってきた列車が出ていくのを見送る
    _arriveSetup(arv) {
      const { L } = this.ctx, s = this.state, tr = arv.tr;
      s.hasTicket = true; s.punched = true; s.arrived = true;
      const no = trackFor(L, tr), P = (no != null && platformOfTrack(L, no)) || L.platforms.find((q) => q.tracks.length) || L.platforms[0];
      const tno = no != null && P.tracks.includes(no) ? no : P.tracks[0], e = P.edgeZ[tno], mid = (P.z0 + P.z1) / 2;
      Object.assign(this.pos, { x: L.type === 'small' ? -2 : -6, z: e > mid ? e - 1.5 : e + 1.5, h: 0 });
      const base = gdir(tr) === 'up' ? -Math.PI / 2 : Math.PI / 2; this.yaw = base - (e > mid ? 1 : -1) * 0.4 * Math.sign(base); this.pitch = 0; // 列車が出ていく向きを見る
      const trk = L.tracks.find((x) => x.no === tno);
      if (trk) { const cars = carsFor(tr, L), g = buildTrain(gtr(tr), cars, skyFor(this.clock).night >= 0.5), stopX = -((cars - 1) * CAR_LEN) / 2 + (L.type === 'small' ? -2 : 0);
        g.position.set(stopX, 0, trk.zc); this.scene.add(g); this._leave = { g, x: stopX, v: 0, t: 0, dir: gdir(tr) === 'up' ? -1 : 1 }; }
      setTimeout(() => { if (this.open) Speech.say(`${this.ctx.name}、${this.ctx.name}です。ご乗車、ありがとうございました。`); }, 600);
      setTimeout(() => { if (this.open) this._toast(`🚉 ${esc(this.ctx.name)}駅に着きました。改札を出て駅前へ。また乗るなら「乗る列車を選ぶ」`, 4200); }, 400);
    }

    _ui() {
      const { name, type, L } = this.ctx;
      const prof = L.profile;
      const lk = Q() ? L.look : null;
      const sub = prof ? `📚 1981年の番線とホームで再現（${prof.building.sub.replace(/（.*/, "")}）` : lk && lk.landmark ? `🏛 ${lk.label}（形は推定）` : L.staff ? `小さな駅（駅員のいる木造駅舎・棒線ホーム1面1線）｜${lk.label}` : lk && (type !== 'small' || lk.small) ? `${TYPE_LABEL[type]}｜${lk.label}` : TYPE_LABEL[type];
      const note = prof ? '※ホームの並びと番線は資料にもとづく再現（推定をふくむ。「📚 史実メモ」で出典）。' : '※構内は駅の規模からつくった再現です（実際の配置とは異なります）。';
      const root = el('div', { id: 'stWalk' });
      root.innerHTML = `
        <canvas class="sw-cv"></canvas>${Q() ? '<div class="sw-film"></div>' : ''}
        <div class="sw-top">
          <div class="sw-title">🚶 ${esc(name)}駅 <span class="sw-clock"></span><small>${esc(sub)}</small></div>
          <button class="sw-x" title="閉じる">✕</button>
        </div>
        <div class="sw-goal"></div>
        <div class="sw-deps"></div>
        <div class="sw-toast hidden"></div>
        <div class="sw-ff hidden">▶▶ 時間を進めています</div>
        <div class="sw-act"></div>
        <div class="sw-ctl">
          <div class="sw-ctl-l">
            <div class="sw-stick"><div class="sw-knob"></div></div>
            <button class="sw-run" title="急ぎ足（小走り）に切り替え（Shiftキー・床のダブルタップでも小走り）">🏃 小走り</button>
          </div>
          <button class="sw-auto">🧭 次へ自動で歩く</button>
        </div>
        ${prof ? '<button class="sw-memo">📚 史実メモ</button>' : ''}
        <div class="sw-note">${note}時刻・列車は本作の24hダイヤ。PC：クリックでそこへ歩く（2回クリックやShiftで小走り）・券売機やキヨスク、止まった列車はクリックで使う・Space/Enterで「する」・ドラッグで見回し・右ボタン長押しで前へ・WASD/矢印も可／スマホ：タップでそこへ・左下スティック（外まで倒すか「小走り」で急ぎ足）・画面ドラッグ</div>
        <div class="sw-pick hidden"></div>
        <div class="sw-fade hidden"></div>
        ${Q() ? '<button class="sw-lite" title="動きが重い時は「かるく」にすると、影と映り込みを省いて軽くなります">絵：ふつう</button>' : ''}`;
      document.body.appendChild(root);
      this.root = root;
      this.cv = root.querySelector('.sw-cv');
      clearTimeout(keepTimer); keepTimer = 0; if (BASE3D && BASE3D.r.getContext().isContextLost()) dropKeep();
      if (BASE3D) { const c = BASE3D.r.domElement; c.className = this.cv.className; c.style.cssText = ''; c.title = ''; this.cv.replaceWith(c); this.cv = c; }
      root.querySelector('.sw-x').addEventListener('click', () => this.close());
      const film = root.querySelector('.sw-film');
      if (film) { // 写真のような周辺減光と、ごく弱い粒子（1981年のカラー写真の手ざわり）
        const c = document.createElement('canvas'); c.width = c.height = 128; const g2 = c.getContext('2d'); const im = g2.createImageData(128, 128);
        for (let i = 0; i < im.data.length; i += 4) { const v = (Math.random() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 22; }
        g2.putImageData(im, 0, 0); film.style.setProperty('--grain', `url(${c.toDataURL()})`);
      }
      const lite = root.querySelector('.sw-lite'); if (lite) lite.addEventListener('click', (e) => { e.stopPropagation(); this._setLight(!LIGHT()); });
      if (prof) root.querySelector('.sw-memo').addEventListener('click', () => this._showMemo());
      root.querySelector('.sw-run').addEventListener('click', (e) => { e.stopPropagation(); this.runMode = !this.runMode; if (!this.runMode) this._goRun = false; this._syncRun(this.stick && this.stick.fast); });
      root.querySelector('.sw-auto').addEventListener('click', () => { this._cancelGo(); this.auto = !this.auto; this.route = this._route(); this._syncAuto(); });
      this._bindInput();
    }
    _syncAuto() { this.root.querySelector('.sw-auto').textContent = this.auto ? '⏸ 自動歩行をとめる' : '🧭 次へ自動で歩く'; }
    _syncRun(stickFast) {
      const b = this.root && this.root.querySelector('.sw-run'), st = this.root && this.root.querySelector('.sw-stick');
      const on = !!(this.runMode || this._goRun || (this.keys && this.keys.shift) || stickFast);
      if (b) { b.classList.toggle('on', !!this.runMode); b.textContent = this.runMode ? '🏃 小走り中' : '🏃 小走り'; }
      if (st) st.classList.toggle('run', on);
    }

    _three() {
      const { L } = this.ctx;
      if (!BASE3D) BASE3D = { r: new T.WebGLRenderer({ canvas: this.cv, antialias: true }), pm: null }; const r = BASE3D.r; this._pm = BASE3D.pm;
      r.setPixelRatio(LIGHT() ? 1 : Math.min(2, window.devicePixelRatio || 1));
      if (Q()) { r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = !LIGHT(); r.shadowMap.type = T.PCFSoftShadowMap; }
      this.renderer = r;
      this.scene = buildScene(this.ctx);
      this.camera = new T.PerspectiveCamera(70, 1, 0.1, 500);
      if (Q()) { // 列車の描き方も先に作っておく（入線の瞬間に止まらないように。メイド喫茶の compileAsync と同じ考え）
        const fake = { car: 'shonan', type: 'local', name: '', dest: '', typeLabel: '普通' };
        const warm = buildTrain(fake, 1, false); warm.position.set(0, -50, 0); this.scene.add(warm);
        const warmN = buildTrain(fake, 1, true); warmN.position.set(0, -50, 0); this.scene.add(warmN);
        try { r.compile(this.scene, this.camera); } catch (_e) { /* 古い端末では最初の描画で作る */ }
        [warm, warmN].forEach((w) => { this.scene.remove(w); w.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { if (m.map && m.map.userData && m.map.userData.canvas) { m.map.dispose(); m.dispose(); } }); }); });
      }
      this.pos = { x: L.entry.x, z: L.entry.z, h: 0 };
      this.yaw = 0; this.pitch = 0.02;
      this._resize = () => { const w = window.innerWidth, h = window.innerHeight; r.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); };
      window.addEventListener('resize', this._resize); this._resize();
    }

    _bindInput() {
      if (this._inAb) this._inAb.abort(); this._inAb = new AbortController(); const sig = this._inAb.signal, on = (t, f, o) => this.cv.addEventListener(t, f, Object.assign({ signal: sig }, o)); // canvas を使い回すので、閉じる時に外す
      this.keys = {};
      this._kd = (e) => { if (!this.open) return; const k = e.key.toLowerCase(); this.keys[k] = true; if (k === 'shift') this._syncRun(this.stick && this.stick.fast); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); if (e.key === 'Escape') this.close(); if ((k === ' ' || k === 'enter') && !e.repeat) this._keyAct(); };
      this._ku = (e) => { const k = e.key.toLowerCase(); this.keys[k] = false; if (k === 'shift') this._syncRun(this.stick && this.stick.fast); };
      window.addEventListener('keydown', this._kd); window.addEventListener('keyup', this._ku);
      // v15.74z16 マウス：ドラッグ＝見まわす／クリック（タップ）＝そこまで歩く（2回で小走り）／右ボタンを押している間＝前へ歩く／ホイール＝前後に少し
      let look = null, hoverT = 0;
      this.mouseFwd = false; this.goPath = null;
      on('contextmenu', (e) => e.preventDefault());
      on('pointerdown', (e) => {
        if (e.button === 2) { this.mouseFwd = true; this._cancelGo(); this.cv.setPointerCapture(e.pointerId); return; }
        if (e.button !== 0 || (look && look.id !== e.pointerId)) return;
        const now = performance.now();
        this._vyaw = 0; this._vpitch = 0;
        look = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: now, lastT: now, vx: 0, vy: 0, id: e.pointerId, moved: false };
        this.cv.setPointerCapture(e.pointerId); this._dragging = true; this._lastDrag = now;
      });
      on('pointermove', (e) => {
        if (!look || look.id !== e.pointerId) {
          if (e.pointerType === 'mouse' && !look) { const now = performance.now(); if (now - hoverT > 60) { hoverT = now; this._hoverAt(e.clientX, e.clientY); } }
          return;
        }
        const slop = e.pointerType === 'touch' ? 14 : 6;
        if (!look.moved) {
          if (Math.hypot(e.clientX - look.sx, e.clientY - look.sy) <= slop) return;
          look.moved = true; look.x = e.clientX; look.y = e.clientY; look.lastT = performance.now(); return;
        }
        const now = performance.now(), dtM = Math.max(0.004, Math.min(0.08, (now - look.lastT) / 1000));
        const sx = e.pointerType === 'touch' ? 0.0062 : 0.005, sy = e.pointerType === 'touch' ? 0.0048 : 0.004;
        const dyaw = -(e.clientX - look.x) * sx, dpitch = -(e.clientY - look.y) * sy;
        this.yaw += dyaw; this.pitch = Math.max(-1.1, Math.min(1.1, this.pitch + dpitch));
        look.vx = look.vx * 0.4 + (dyaw / dtM) * 0.6; look.vy = look.vy * 0.4 + (dpitch / dtM) * 0.6;
        look.x = e.clientX; look.y = e.clientY; look.lastT = now; this._lastDrag = now; this._lastLookDrag = now; if (!this.cine) this.yawTarget = null;
      });
      const up = (e) => {
        if (e.button === 2 || (this.mouseFwd && e.pointerType === 'mouse' && !look)) { this.mouseFwd = false; return; }
        if (!look || look.id !== e.pointerId) return;
        const now = performance.now();
        if (!look.moved && now - look.t0 < 600 && e.type === 'pointerup') {
          const dbl = now - (this._lastTapT || 0) < 380; this._lastTapT = now;
          this._clickGo(e.clientX, e.clientY, dbl);
        } else if (look.moved && e.type === 'pointerup' && now - look.lastT < 48) {
          this._vyaw = Math.max(-3.0, Math.min(3.0, look.vx * 0.52));
          this._vpitch = Math.max(-1.8, Math.min(1.8, look.vy * 0.45));
        }
        look = null; this._dragging = false;
      };
      on('pointerup', up); on('pointercancel', up);
      on('pointerleave', () => { if (this._mk && this._mk.userData.hover) this._mk.visible = false; });
      on('wheel', (e) => { e.preventDefault(); this._cancelGo(); this._wheel = Math.max(-1.2, Math.min(1.2, (this._wheel || 0) - Math.sign(e.deltaY) * 0.6)); }, { passive: false });
      const stick = this.root.querySelector('.sw-stick'), knob = this.root.querySelector('.sw-knob');
      this.stick = { x: 0, y: 0, fast: false };
      let sp = null;
      const upd = (e) => {
        const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
        const m = Math.hypot(dx, dy);
        const kd = m > 1 ? 1 / m : 1;
        knob.style.transform = `translate(${dx * kd * 30}px,${dy * kd * 30}px)`;
        if (m < 0.10) { this.stick = { x: 0, y: 0, fast: false }; this._syncRun(false); return; }
        const mag = Math.min(1, (m - 0.10) / 0.90), ux = dx / m, uy = dy / m, fast = m > 0.88;
        this.stick = { x: ux * mag, y: uy * mag, fast }; this._syncRun(fast);
      };
      stick.addEventListener('pointerdown', (e) => { this._cancelGo(); sp = e.pointerId; stick.setPointerCapture(e.pointerId); this.auto = false; this._syncAuto(); upd(e); });
      stick.addEventListener('pointermove', (e) => { if (sp === e.pointerId) upd(e); });
      const end = () => { sp = null; this.stick = { x: 0, y: 0, fast: false }; knob.style.transform = ''; this._syncRun(false); };
      stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    }

    // ---- マウスで歩く（v15.74z16） ----
    _cancelGo() { this.goPath = null; this._goRun = false; this._goAct = null; if (this.cine) this.cine.go = null; if (this._mk && !this._mk.userData.hover) this._mk.visible = false; this._syncRun(this.stick && this.stick.fast); }
    _marker() {
      if (this._mk && this._mk.parent === this.scene) return this._mk;
      const g = new T.Group(), mat = (o) => new T.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: o, depthWrite: false, fog: false });
      const disc = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.012, 28), mat(0.28)), rim = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.008, 28), mat(0.55));
      disc.position.y = 0.02; rim.position.y = 0.012; g.add(rim, disc); g.visible = false; g.renderOrder = 5;
      g.userData.set = (hover, run) => { g.userData.hover = hover; const col = !hover && run ? '#fb923c' : '#facc15'; disc.material.color.set(col); rim.material.color.set(col); disc.material.opacity = hover ? 0.22 : 0.6; rim.material.opacity = hover ? 0.4 : 0.9; };
      this.scene.add(g); this._mk = g; return g;
    }
    // 画面の点 → 足もとの床の点（駅は床の区画をたどる。車内は自分の床の高さの面）
    // v15.78f99 駅の物に直接さわる：きっぷうりば・キヨスク・立ちそば・止まっている列車。画面の点に近い物を選び、遠ければそこまで歩いてから使う
    _spots() {
      const { L } = this.ctx, s = this.state, out = [];
      if (L.ticket) out.push({ k: 'ticket', x: L.ticket.x, z: L.ticket.z, h: 0, y: 1.3, r: 3.0, label: L.ticket.machines ? '🎫 きっぷうりば（券売機）' : '🎫 出札窓口' });
      if (L.kiosk) out.push({ k: 'kiosk', x: L.kiosk.x, z: L.kiosk.z, h: 0, y: 1.4, r: 2.4, label: '📰 キヨスク' });
      if (L.soba) out.push({ k: 'soba', x: L.soba.x, z: L.soba.z, h: 0, y: 1.3, r: 2.0, label: '🍜 立ちそば' });
      const t = this.train;
      if (t && t.state === 'stopped' && s.pick && !s.boarded) { const trk = L.tracks.find((q) => q.no === s.pick.track); if (trk) for (let ci = 0; ci < (t.cars || 1); ci++) for (let f = -0.4; f <= 0.41; f += 0.2) out.push({ k: 'train', x: t.x + ci * CAR_LEN + f * CAR_LEN, z: trk.zc, h: 0, y: 1.6, r: 0, label: '🚃 乗車する' }); }
      return out;
    }
    _spotAt(cx, cy) {
      if (!this.camera || !this.cv || !this.ctx || !this.ctx.L) return null;
      const r = this.cv.getBoundingClientRect(), cam = this.camera, p = this.pos; let best = null, bd = 1e9;
      for (const q of this._spots()) {
        const dist = Math.hypot(q.x - p.x, q.z - p.z); if (dist > (q.k === 'train' ? 45 : 32) || Math.abs(q.h - p.h) > 2.5) continue;
        const v = new T.Vector3(q.x, q.h + q.y, q.z).project(cam); if (v.z > 1 || v.z < -1) continue;
        const sx = r.left + (v.x + 1) / 2 * r.width, sy = r.top + (1 - v.y) / 2 * r.height, lim = q.k === 'train' ? 46 : Math.max(36, Math.min(110, 260 / Math.max(1, dist)));
        const e = Math.hypot(sx - cx, (sy - cy) * 0.75); if (e < lim && e + dist * 2 < bd) { bd = e + dist * 2; best = q; }
      }
      return best;
    }
    _useSpot(q, arrived, dbl) {
      const s = this.state, p = this.pos, dist = Math.hypot(q.x - p.x, q.z - p.z);
      if (q.k === 'train') { const P = this._myPlatform(); if (P && this._onPlatform(P)) this._board(); else this._toast(`🚃 ${s.pick.track}番線のホームへ行ってから乗りましょう`); return; }
      if (dist > q.r + 0.6 && !arrived) { // 遠ければ、物の手前（自分の側）まで歩く
        const ax = q.x + (p.x - q.x) / Math.max(0.01, dist) * q.r * 0.6, az = q.z + (p.z - q.z) / Math.max(0.01, dist) * q.r * 0.6, h = floorAt(this.ctx.L, ax, az, p.h, s);
        const path = this._pathTo({ x: ax, z: az, h: h == null ? q.h : h }); if (!path) { this._toast(`${q.label}はあちらです`); return; }
        this.auto = false; this._syncAuto(); this.route = null; this.goPath = path.pts; this._goRun = !!dbl; this._goAct = q;
        const mk = this._marker(), last = path.pts[path.pts.length - 1]; mk.userData.set(false, !!(this.runMode || this._goRun)); mk.position.set(last.x, last.h, last.z); mk.visible = true; this._syncRun(this.stick && this.stick.fast); return;
      }
      this.yawTarget = Math.atan2(q.x - p.x, q.z - p.z);
      if (q.k === 'ticket') { if (!s.hasTicket || (this.ctx.L.staff && !s.pick) || (s.arrived && !s.pick)) this._showPicker(); else this._toast(`🎫 きっぷはもう持っています。${s.pick ? `${s.pick.track}番線へ行きましょう` : ''}`); return; }
      const SW = { autumn: '秋', winter: '冬', spring: '春', summer: '夏' }[SEASON] || '秋';
      if (q.k === 'kiosk') { const it = { autumn: '新聞と週刊誌、ガムにのど飴', winter: '新聞と週刊誌、使いすてカイロ、あったかい缶コーヒー', spring: '新聞と週刊誌、旅のおともに文庫本', summer: '新聞と週刊誌、冷凍みかんと冷たい缶ジュース' }[SEASON] || '新聞と週刊誌'; this._toast(`📰 キヨスク：「いらっしゃい！」 ${it}が並んでいます（${SW}）`, 3800); return; }
      if (q.k === 'soba') { this._toast(`🍜 立ちそば：「かけそば一つ！」 だしの湯気。${SEASON === 'winter' ? '冷えた体があたたまります' : SEASON === 'summer' ? '暑い日は冷やしそばもあります' : 'さっと食べて列車へ'}`, 3800); return; }
    }
    _keyAct() { // v15.78f99 Space・Enter で、いま出ている「する」ボタンを押す（車内・列車選びの画面が開いているときは押さない）
      const pk = this.root && this.root.querySelector('.sw-pick'); if (pk && !pk.classList.contains('hidden')) return;
      const b = this.root && this.root.querySelector('.sw-act button'); if (b) { b.click(); return; }
      if (!this.cine) { const p = this.pos; let best = null, bd = 1e9; for (const q of this._spots()) { if (q.k === 'train') continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < q.r + 0.6 && d < bd) { bd = d; best = q; } } if (best) this._useSpot(best, true); }
    }
    _floorRay(cx, cy) {
      if (!this.camera || !this.cv) return null;
      const r = this.cv.getBoundingClientRect(), o = this.camera.position.clone();
      const d = new T.Vector3(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1, 0.5).unproject(this.camera).sub(o).normalize();
      if (d.y > -0.01) return null;
      if (this.cine) { const fy = this.pos.h, t = (o.y - fy) / -d.y; if (t > 30) return null; return { x: o.x + d.x * t, z: o.z + d.z * t, h: fy }; }
      const L = this.ctx.L;
      for (let t = 0.3; t < 110; t += t < 20 ? 0.08 : 0.2) {
        const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
        if (y < -UNDER_H - 2) return null;
        for (const rg of L.regions) {
          if (x < rg.x0 || x > rg.x1 || z < rg.z0 || z > rg.z1) continue;
          const h = typeof rg.h === 'function' ? rg.h(x, z) : rg.h;
          if (y <= h + 0.02 && y > h - 0.6) return { x, z, h, gate: rg.tag === 'gate' };
        }
      }
      return null;
    }
    _hoverAt(cx, cy) {
      if (!this.open || this._dragging) return;
      const c = this.cine, mk = this._marker();
      if ((this.goPath && this.goPath.length) || (c && c.go)) return; // 歩いている間は行き先の印を残す
      if (c && c.stage !== 'walk') { mk.visible = false; return; }
      if (!c) { const sp = this._spotAt(cx, cy); if (sp) { mk.visible = false; this.cv.style.cursor = 'pointer'; this.cv.title = sp.label; return; } this.cv.title = ''; } // v15.78f99 さわれる物の上ではその名前
      const hit = this._floorRay(cx, cy);
      if (!hit || Math.hypot(hit.x - this.pos.x, hit.z - this.pos.z) < 0.6) { mk.visible = false; this.cv.style.cursor = ''; return; }
      mk.userData.set(true); mk.position.set(hit.x, hit.h, hit.z); mk.visible = true; this.cv.style.cursor = 'pointer';
    }
    _clickGo(cx, cy, dbl) {
      if (!this.open) return;
      if (!this.cine) { const sp = this._spotAt(cx, cy); if (sp) { this._useSpot(sp, false, dbl); return; } } // v15.78f99 物を直接クリック／タップ
      const c = this.cine, hit = this._floorRay(cx, cy);
      if (!hit) return;
      if (c) { // 車内：通路を歩く（座っている間は何もしない）
        if (c.stage !== 'walk') return;
        const th = c.theta || 0, cs = Math.cos(th), sn = Math.sin(th), dX = hit.x - this.pos.x, dZ = hit.z - this.pos.z;
        c.go = { lx: Math.max(-9.5, Math.min(9.5, c.lx + dX * cs - dZ * sn)), lz: c.lz + dX * sn + dZ * cs }; c.go.sit = Math.abs(c.go.lz - (c.I.aisle || 0)) > (c.I.style === 'long' ? 0.85 : 0.45);
        const mk = this._marker(); mk.userData.set(false, false); mk.position.set(hit.x, hit.h, hit.z); mk.visible = true; return;
      }
      if (Math.hypot(hit.x - this.pos.x, hit.z - this.pos.z) < 0.4) return;
      const path = this._pathTo(hit);
      if (!path) return;
      if (path.short && !this.state.hasTicket && this.ctx.L.gate && hit.z > this.ctx.L.gate.z && this.pos.z < this.ctx.L.gate.z) this._toast('✋ 改札の向こうへは、先にきっぷを買いましょう');
      this.auto = false; this._syncAuto(); this.route = null;
      this.goPath = path.pts; this._goRun = !!dbl;
      const mk = this._marker(), last = path.pts[path.pts.length - 1]; mk.userData.set(false, !!(this.runMode || this._goRun)); mk.position.set(last.x, last.h, last.z); mk.visible = true;
      this._syncRun(this.stick && this.stick.fast);
    }
    // 床の区画の上を 50cm のます目でさがす（A*）。階段・跨線橋・地下通路も floorAt どおりに上り下りする
    _pathTo(goal) {
      const L = this.ctx.L, s = this.state, p = this.pos, G = 0.5;
      const hb = (h) => Math.round(h / 0.4), key = (ix, iz, h) => `${ix},${iz},${hb(h)}`;
      const gx = Math.round(goal.x / G), gz = Math.round(goal.z / G);
      const sx = Math.round(p.x / G), sz = Math.round(p.z / G);
      let sh = floorAt(L, sx * G, sz * G, p.h, s); if (sh == null) sh = p.h;
      const nodes = [{ ix: sx, iz: sz, h: sh, g: 0, prev: -1 }], seen = new Map([[key(sx, sz, sh), 0]]), heap = [];
      const hf = (n) => Math.hypot(n.ix - gx, n.iz - gz) * G + Math.abs(n.h - goal.h);
      const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m = k; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
      push(0, hf(nodes[0]) * 1.4);
      const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      let found = -1, best = 0, bestH = hf(nodes[0]), n = 0;
      while (heap.length && n < 70000) {
        const [, i] = pop(), a = nodes[i]; n++;
        const ha = hf(a); if (ha < bestH) { bestH = ha; best = i; }
        if (Math.abs(a.ix - gx) <= 1 && Math.abs(a.iz - gz) <= 1 && Math.abs(a.h - goal.h) < 0.7) { found = i; break; }
        for (const [dx, dz] of DIR) {
          const bx = a.ix + dx, bz = a.iz + dz, h = floorAt(L, bx * G, bz * G, a.h, s);
          if (h == null) continue;
          if (dx && dz && (floorAt(L, bx * G, a.iz * G, a.h, s) == null || floorAt(L, a.ix * G, bz * G, a.h, s) == null)) continue; // 角をかすめない
          const k = key(bx, bz, h), g = a.g + (dx && dz ? 1.414 : 1) * G, j = seen.get(k);
          if (j != null && nodes[j].g <= g) continue;
          const nb = { ix: bx, iz: bz, h, g, prev: i };
          if (j != null) { nodes[j] = nb; push(j, g + hf(nb) * 1.4); } else { nodes.push(nb); seen.set(k, nodes.length - 1); push(nodes.length - 1, g + hf(nb) * 1.4); }
        }
      }
      const end = found >= 0 ? found : best;
      if (end === 0) return null;
      const raw = []; for (let i = end; i >= 0; i = nodes[i].prev) raw.unshift({ x: nodes[i].ix * G, z: nodes[i].iz * G, h: nodes[i].h });
      if (found >= 0) raw[raw.length - 1] = { x: goal.x, z: goal.z, h: goal.h };
      // まっすぐ歩ける所は点をまとめる
      const clear = (A, B) => { const d = Math.hypot(B.x - A.x, B.z - A.z), m = Math.max(1, Math.ceil(d / 0.15)); let h = A.h; for (let k = 1; k <= m; k++) { const h2 = floorAt(L, A.x + (B.x - A.x) * k / m, A.z + (B.z - A.z) * k / m, h, s); if (h2 == null || Math.abs(h2 - h) > 0.2) return false; h = h2; } return Math.abs(h - B.h) < 0.5; };
      const pts = []; let i = 0;
      while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !clear(raw[i], raw[j])) j--; pts.push(raw[j]); i = j; }
      return { pts, short: found < 0 };
    }

    // ---- 時刻表まわり ----
    _upcoming(n) {
      return this.ctx.deps
        .map((d) => Object.assign({}, d, { wait: ahead(d.dep, this.clock), track: trackFor(this.ctx.L, d.tr) }))
        .sort((a, b) => a.wait - b.wait)
        .slice(0, n);
    }

    _refreshBoards(force) {
      const minute = Math.floor(this.clock);
      if (!force && minute === this._boardMin) return;
      this._boardMin = minute;
      const { L } = this.ctx;
      const list = this._upcoming(40);
      if (this.ctx.clockTex) {
        const cv = this.ctx.clockTex.userData.canvas, g = cv.getContext('2d'); g.setTransform(cv.width / 128, 0, 0, cv.width / 128, 0, 0);
        g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = g.strokeStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 13px sans-serif'; for (let i = 0; i < 60; i++) { const a = i / 30 * Math.PI, q = i % 5; g.fillRect(64 + Math.sin(a) * 51 - (q ? 0.5 : 1.2), 64 - Math.cos(a) * 51 - (q ? 0.5 : 1.2), q ? 1 : 2.4, q ? 1 : 2.4); if (!q) g.fillText(String(i / 5 || 12), 64 + Math.sin(a) * 41, 65 - Math.cos(a) * 41); } /* v15.78f199 数字と分の目もり */ g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke();
        const hA = ((this.clock / 60) % 12) / 12 * Math.PI * 2, mA = (this.clock % 60) / 60 * Math.PI * 2;
        g.lineWidth = 7; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(hA) * 28, 64 - Math.cos(hA) * 28); g.stroke();
        g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(mA) * 44, 64 - Math.cos(mA) * 44); g.stroke();
        this.ctx.clockTex.needsUpdate = true;
      }
      const drawBoard = (tex, items, title, rowsN) => {
        const c = tex.userData.canvas, g = c.getContext('2d'), w = c.width, h = c.height;
        const flap = L.type === 'large' || !Q(); // v15.78f171 大きな駅は反転フラップ（ぱたぱた）、ほかは白い板に黒と赤の字の差し札。光る色つきの文字の案内板は1981年にはまだなかった
        g.fillStyle = flap ? '#15171a' : '#efebdf'; g.fillRect(0, 0, w, h); g.strokeStyle = flap ? '#5b6066' : '#4a4f55'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
        if (flap) { g.fillStyle = '#e9e6da'; g.fillRect(6, 6, w - 12, 42); } else { g.fillStyle = '#33414f'; g.fillRect(6, 46, w - 12, 3); }
        g.fillStyle = '#20242a'; g.font = `bold 30px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(title, 16, 26, w - 32);
        const lh = (h - 56) / rowsN;
        items.forEach((d, i) => {
          const y = 56 + lh * (i + 0.5);
          g.font = `bold ${Math.min(46, lh * 0.62)}px ${FONT}`;
          const ink = flap ? '#f0eee4' : '#1c1f23', red = flap ? '#f2b8a8' : '#b3261e';
          if (flap) for (const [x0, x1] of [[12, 140], [146, 300], [306, w - 392], [w - 386, w - 136], [w - 130, w - 10]]) { g.fillStyle = '#24272b'; g.fillRect(x0, y - lh * 0.42, x1 - x0, lh * 0.84); g.strokeStyle = '#050607'; g.lineWidth = 2; g.strokeRect(x0, y - lh * 0.42, x1 - x0, lh * 0.84); }
          g.fillStyle = ink; g.textAlign = 'left'; g.fillText(hm(d.dep), 16, y, 122);
          const tl = (d.tr.typeLabel || '普通').replace('寝台特急', '寝台特');
          g.fillStyle = /特急|急行/.test(tl) ? red : ink;
          g.fillText(tl, 150, y, 150);
          g.fillStyle = ink; g.fillText(shortName(d.tr), 312, y, w - 710);
          g.textAlign = 'right'; g.fillText(`${d.tr.dest}`, w - 144, y, 236);
          g.fillText(`${d.track}番線`, w - 16, y, 110);
          if (flap) { g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(12, y - 1, w - 22, 2); }
        });
        if (!items.length) { g.fillStyle = flap ? '#c9c6ba' : '#3a3f45'; g.font = `bold 38px ${FONT}`; g.textAlign = 'center'; g.fillText('しばらく列車はありません', w / 2, h / 2 + 20); }
        tex.needsUpdate = true;
      };
      if (this.ctx.hallBoardTex) drawBoard(this.ctx.hallBoardTex, list.slice(0, 4), `発車案内　${hm(this.clock)} 現在`, 4);
      L.platforms.forEach((p) => p.board && drawBoard(p.board.tex, list.filter((d) => p.tracks.includes(d.track)).slice(0, 2), `${p.tracks.join('・')}番線　つぎの列車`, 2));
      const bx = this.root.querySelector('.sw-deps');
      if (bx) bx.classList.toggle('hidden', !!this.cine);
      const mine = this.state.pick;
      bx.innerHTML = `<b>${esc(this.ctx.name)}駅　つぎの列車</b>` + (list.length ? list.slice(0, 3).map((d) =>
        `<div class="${mine && mine.tr === d.tr ? 'me' : ''}"><span>${hm(d.dep)}</span> ${esc(d.tr.typeLabel || '普通')} ${esc(shortName(d.tr))} <em>${esc(d.tr.dest)}行</em> <i>${d.track}番線</i>${d.wait < 60 ? ` <small>あと${Math.max(0, Math.ceil(d.wait))}分</small>` : ''}</div>`).join('') : (this.ctx.onlyHS ? '<div>新幹線・連絡船だけが止まる駅です（駅ウォークでは在来線の列車だけを走らせています）</div>' : '<div>この駅の列車データがありません</div>'));
      this.root.querySelector('.sw-clock').textContent = `🕘 ${hm(this.clock)}`;
    }

    _applySky(force) {
      const s = skyFor(this.clock);
      s.wx = Q() ? wxNow(this.clock) : 1; const sk = s.label + s.wx + SEASON;
      if (!force && this._skyLabel === sk) { const c = this.ctx; if (c.nl && s.night > 0.1 && this.people) for (const q of this.people) c.nlKit.dressPerson(q.g, c.nl.P); return; } // あとから来た人にも明かりを
      this._skyLabel = sk; this._skyWx = s.wx;
      const { lights, tubeMat, nightMats } = this.ctx;
      if (Q()) this._applySkyQ(s); else {
      this.scene.background = new T.Color(s.sky); this.scene.fog.color = new T.Color(s.fog);
      lights.hemi.intensity = s.hemi; lights.sun.intensity = s.sun; lights.lamp.intensity = s.night * 2.4; }
      tubeMat.color.set(s.night > 0.4 ? '#ffffff' : '#d1d5db');
      nightMats.forEach((m) => m.color.set(s.night > 0.4 ? '#fde68a' : '#64748b'));
      if (this.ctx.winMat && !this.ctx.winMat.isMeshStandardMaterial) this.ctx.winMat.color.set(s.night > 0.4 ? '#fcd34d' : '#94a3b8');
    }

    // 質感版の空と光：太陽は時刻で東→南→西へ回り、低い時は影が長くなる。空から映り込みの絵（PMREM）を作る
    _aimSun() { // v15.78f420 太陽を本物の方角へ：線路の向き（beta＝+x の方位）から、東から出て西へ沈む（前は、線路の向きにかかわらず、いつも決まった側へ沈んでいた）
      if (!this._sunA) return; const R = this.cine && this.cine.R, b = R && R.beta != null ? R.beta : this.ctx && this.ctx.beta != null ? this.ctx.beta : 90; if (this._sunB != null && Math.abs(((b - this._sunB + 540) % 360) - 180) < 1.5) return; this._sunB = b;
      const [az, el, eg] = this._sunA, a = Math.PI + az - b * Math.PI / 180; this._sunDir = new T.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)).normalize(); this._glowDir = new T.Vector3(Math.cos(a) * Math.cos(eg), Math.sin(eg), Math.sin(a) * Math.cos(eg)); /* 見える太陽は、日の入りには水平線まで下りる */ SUNV.copy(this._sunDir); YUU.yuS.value.x = Math.cos(a); YUU.yuS.value.y = Math.sin(a); }
    _applySkyQ(s) {
      const { lights, sky } = this.ctx, S = SKY[s.label] || SKY.昼, r = this.renderer;
      if (sky) { if (sky.dome.material.map) sky.dome.material.map.dispose(); sky.dome.material.map = skyTex(s.label, s.wx); sky.dome.material.map.repeat.x = sky.dome.material.map.userData.rep || (sky.rideV ? 4 : 3); /* v15.78f117 駅でも雲が横に3倍のびないように */ sky.dome.material.needsUpdate = true; spillO = s.night >= 1 ? 1 : s.night >= 0.8 ? 0.75 : 0.42; if (matCache.spill) matCache.spill.opacity = spillO; sky.stars.material.opacity = (s.night >= 1 ? 0.9 : s.night >= 0.8 ? 0.4 : 0) * (s.wx >= 3 ? 0 : s.wx >= 2 ? 0 : 1); /* v15.78f288 くもりの夜は星を出さない */ }
      this.scene.background = new T.Color(sky && sky.dome.material.map ? sky.dome.material.map.userData.top : wxMix(S.top, s.wx)); /* v15.78f189 春の空だけ、真上に色のちがう丸が見えていた */ this.scene.fog.color = new T.Color(wxMix(S.hor, s.wx)); if ((s.wx || 1) >= 2 && s.night >= 0.8) this.scene.fog.color.multiplyScalar(s.label === '日暮れ' ? 0.42 : 0.6); /* v15.78f341 雨の夕暮れに、もやが空と同じ明るさで、近い山が灰色の板に見えた */
      const h = (this.clock / 60) % 24, sn = sunNow(), day = Math.max(0, Math.min(1, (h - sn.rise) / (sn.set - sn.rise)));
      const el = Math.max(0.12, Math.sin(day * Math.PI) * Math.max(0.62, Math.min(1.15, sn.top))), hd = (sn.set - sn.rise) * 7.5 * Math.PI / 180, la1 = SNOW_LAT * Math.PI / 180, dc1 = Math.atan(-Math.cos(hd) / Math.tan(la1)), az = (day - 0.5) * 2 * Math.acos(Math.max(-1, Math.min(1, -Math.sin(dc1) / Math.cos(la1))));
      this._sunA = [az, el, Math.max(0.056, Math.sin(day * Math.PI) * Math.max(0.62, Math.min(1.15, sn.top)))]; this._sunB = null; this._aimSun(); /* az＝南から西まわりの角度 */
      if (sky && sky.glow) { const G0 = { 昼: ['#fff3d6', 0.45, 60], 明け方: ['#ffb27a', 0.85, 150], 夕方: ['#ffb070', 0.85, 150], 薄暮: ['#ffa98c', 0.55, 190], 日暮れ: ['#ff8a62', 0.6, 170], 夜: ['#000000', 0, 1] }[s.label] || ['#fff3d6', 0.45, 60];
        sky.glow.material.color.set(G0[0]); sky.glow.material.opacity = G0[1]; sky.glow.scale.setScalar(G0[2]); }
      const nt = s.night >= 0.8;
      lights.sun.color.set(S.sun); lights.hemi.color.set(nt ? s.label === '日暮れ' ? '#6d7294' : '#46598a' : new T.Color('#fff4e2').lerp(new T.Color(S.hor), 0.35)); lights.hemi.groundColor.set(nt ? '#2a2620' : '#6a5f50'); if (!nt && this.ctx.snowSt) { lights.hemi.groundColor.set((s.wx || 1) >= 2 ? '#9b9c9d' : '#969ca2'); if ((s.wx || 1) >= 2) lights.hemi.color.lerp(new T.Color('#f2f1ee'), 0.7); } /* v15.78f417 雪の日は、雪の照り返しと曇り空で、壁や軒の下が青白く明るい（夏の土の色の照り返しのままで、護岸が黄土色だった） */ if (nt && this.ctx.snowSt) { lights.sun.color.lerp(new T.Color('#c3cbe0'), 0.7); if (s.label !== '日暮れ') lights.hemi.color.set('#545e7a'); lights.hemi.groundColor.set('#3c4150'); } /* v15.78f374 雪の夜は、雪の照り返しで、青の弱い灰色の明るさに（線路や屋根の雪だけ、あざやかな青だった） */
      const wk = [1.08, 1, 0.62, 0.38][s.wx || 1]; lights.sun.intensity = s.label === '日暮れ' ? 0.1 : nt ? 0.35 : s.sun * 1.9 * wk; lights.hemi.intensity = nt ? (s.label === '日暮れ' ? 1.7 /* v15.78f341 空がまだ明るいのに、地面が真っ黒だった */ : 1.1) : s.hemi * 0.8 * (s.wx === 3 ? 0.92 : wk < 1 ? 1.15 : 1); // くもりの日は日ざしを弱く（v15.78f109 雨・雪の日はさらに暗く）
      if ('intensity' in lights.sun.shadow) lights.sun.shadow.intensity = nt ? 1 : [1, 1, 0.55, 0.16][s.wx || 0]; if (KAGE) KAGE.set(nt ? 0 : [1, 1, 0.4, 0.1][s.wx || 0]); /* v15.78f335 くもりの影はうすく、雨や雪の日はほとんど出ない */ lights.hemi.userData.base = lights.hemi.intensity; lights.sun.userData.base = lights.sun.intensity; // v15.78f112 トンネルの中で暗くするときのもと
      if (sky && sky.glow && (s.wx || 1) >= 2) sky.glow.material.opacity *= 0.3;
      lights.lamp.intensity = s.night * 16; lights.lamp.distance = 26; lights.lamp.decay = 1.5;
      r.toneMappingExposure = S.exp;
      if (this.ctx.teri) this.ctx.teri.sky(nt ? '#8a94b0' : S.hor, nt ? 0.10 : s.night >= 0.5 ? 0.4 : [1.05, 1, 0.85, 0.7][s.wx || 1]);
      if (this.ctx.aoMat) this.ctx.aoMat.opacity = nt ? 0.45 : 0.62;
      if (this.ctx.poolMat) this.ctx.poolMat.opacity = nt ? 0.95 : s.night >= 0.5 ? 0.5 : 0;
      (this.ctx.glassMats || []).forEach((m) => { m.emissive.set(s.night > 0.4 ? m.userData.yoru || '#f6c766' : '#000000'); m.emissiveIntensity = s.night > 0.4 ? 1.3 : 0; });
      if (!LIGHT()) { // 映り込み：空のつつと地面だけの小さな場面から作る
        const es = new T.Scene(); es.background = new T.Color(S.top);
        const d = new T.Mesh(new T.CylinderGeometry(40, 40, 60, 24, 1, true), new T.MeshBasicMaterial({ side: T.BackSide || 1, map: sky ? sky.dome.material.map : null, color: sky ? '#ffffff' : S.hor })); d.position.y = 8; es.add(d);
        const gnd = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshBasicMaterial({ color: s.night >= 0.8 ? '#0c0c10' : '#4f4a40' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -2; es.add(gnd);
        if (!this._pm) this._pm = BASE3D.pm = new T.PMREMGenerator(r);
        const rt = this._pm.fromScene(es, 0.04, 0.1, 100);
        if (this._envRT) this._envRT.dispose(); this._envRT = rt; this.scene.environment = rt.texture; this.scene.environmentIntensity = nt ? 0.3 : 0.45;
        d.geometry.dispose(); d.material.dispose(); gnd.geometry.dispose(); gnd.material.dispose();
      }
      { const lit0 = { 昼: 0.85, 明け方: 0.5, 夕方: 0.5, 薄暮: 0.42, 日暮れ: 0.28, 夜: 0.1 }[s.label] ?? 0.85, wq = s.wx || 1, haze = new T.Color(wq >= 2 ? wxMix(S.top, wq) : S.top).lerp(new T.Color(wq >= 2 ? wxMix(S.hor, wq) : S.hor), Math.max(s.label === '昼' ? 0.45 : 0.25, wq >= 3 ? 0.72 : wq === 2 ? 0.55 : 0)) /* v15.78f335 雨の日の遠い山は、空と同じ灰色にかすむ */.multiplyScalar(s.label === '昼' ? 1 : 0.62); // 山は空より暗い影絵、遠いほど空気の色
        const nk = { 薄暮: 0.35, 日暮れ: 0.72, 夜: 0.8 }[s.label] || 0, lit = lit0 * (1 - 0.45 * nk), dkM = haze.clone().multiplyScalar(0.4); NTU.value = { 明け方: 0.62, 夕方: 0.6, 薄暮: 0.5, 日暮れ: 0.3, 夜: 0.28 }[s.label] ?? 1; // v15.78f288 夜の遠い山は、緑でなく、空より暗い青黒い影に
        if (this.ctx.floor) this.ctx.floor.material.color.set('#ffffff').multiplyScalar(lit); if (this.ctx.floor && wq >= 2) { const fc = this.ctx.floor.material.color, kw = wq >= 3 ? 1 : 0.5; fc.r *= 1 + 0.30 * kw; fc.g *= 1 + 0.05 * kw; fc.b *= 1 - 0.13 * kw; } /* v15.78f336 くもりや雨の日の海は、青くなく灰色 */ { const kw = ({ 夕方: 0.85, 明け方: 0.8, 薄暮: 0.85, 日暮れ: 0.85 }[s.label] || 0) * (wq >= 3 ? 0 : wq === 2 ? 0.4 : 1), nz = (h, q) => { const c = new T.Color(h), l = Math.max(0.01, 0.3 * c.r + 0.59 * c.g + 0.11 * c.b); return [c.r / l, c.g / l, c.b / l].map((v, i) => v * q + [0.96, 1, 1.1][i] * (1 - q)); }; YUU.yuK.value = kw; YUU.yuS.value.z = kw * ({ 夕方: 0.75, 明け方: 0.6, 薄暮: 0.18 }[s.label] || 0); YUU.yuH.value.set(...nz(S.hor, 0.7)); YUU.yuT.value.set(...nz(new T.Color(S.top).lerp(new T.Color(S.hor), 0.08), 0.4)); } { const ek = ({ 夕方: 0.8, 明け方: 0.6, 薄暮: 0.8, 日暮れ: 0.75 }[s.label] || 0) * (wq >= 3 ? 0 : wq === 2 ? 0.4 : 1), c = new T.Color(S.hor), l = Math.max(0.02, 0.3 * c.r + 0.59 * c.g + 0.11 * c.b); for (const e of this.ctx.ridges || []) if (e.m.userData.ev) e.m.userData.ev.value.set(c.r / l, c.g / l, c.b / l), e.m.userData.ek.value = ek; } for (const e of this.ctx.ridges || []) if (e.m.userData.fd) e.m.userData.nk.value = nk, e.m.userData.fd.value.set(this.ctx.snowSt ? '#c3ccd8' : { spring: '#5f7448', summer: '#4f7a34', autumn: '#8f8048', winter: '#7d7556' }[SEASON] || '#5f7448').multiplyScalar(lit * ({ 夕方: 0.9, 薄暮: 0.75, 日暮れ: 0.6, 夜: 0.6 }[s.label] ?? 1) * (s.wx >= 2 && nk > 0.4 ? 0.62 : 1)).lerp(new T.Color(this.ctx.snowSt ? '#a9aeb4' : '#3c4040').multiplyScalar(lit), s.wx >= 2 ? 0.35 : 0) /* v15.78f341 日暮れや雨に、遠い田だけ明るい黄緑の帯だった */; /* v15.78f265 山のすその手前の田の色 */ if (matCache.seaFlat && (this.cine && this.cine.R || this.ctx.seaSt)) seaMat(this.cine && this.cine.R || this.ctx.seaSt); (this.ctx.ridges || []).forEach((e) => { const { m, k, near } = e; m.material.color.set(SEASON === 'winter' ? (this.ctx.snowSt ? (near ? '#5f6a62' : '#737f7a') : near ? '#4a5040' : '#4c5446') : SEASON === 'autumn' ? (near ? '#4a5a30' : '#475838') : near ? '#456f2c' : '#4a6438') /* v15.78f265 夏の山が青緑に寄っていた */ /* v15.78f49 冬の山は落葉で灰茶色まじり、秋は少し黄ばむ */.multiplyScalar(lit).lerp(dkM, nk).lerp(haze, k * (1 - 0.35 * nk)); e.snowT = new T.Color('#f6f9fc').multiplyScalar(lit * 1.1).lerp(haze, k * 0.38); e.haze = haze.clone(); if (e.H0) setRidge(e, e.H0); if (e.band === 2) { e.lit = lit; e.dusk = s.label === '夕方' || s.label === '明け方' ? 1 : 0; const st0 = window.JNR_1981_ALL_STATIONS.all[this.ctx.stIdx]; if (!(this.cine && this.cine.R) && st0) FUJI.update(e, st0[1], st0[2], (this.ctx.land || {}).elev, this.ctx.beta, s.wx); FUJI.paint(e); } }); }
      this._nightLamps(s); if (this.ctx.SGO) this.ctx.SGO.paint(s.night); if (this.ctx.litMats) this.ctx.litMats.forEach((m) => { m.emissiveIntensity = 0.17 * s.night; }); this.ctx.tubeMat.toneMapped = false; this.ctx.nightMats.forEach((m) => { m.toneMapped = s.night < 0.4; });
    }

    // v15.78f186 夜のホームの明かり。はじめて暗くなった時に1度だけ計算する
    _nightLamps(s) {
      const c = this.ctx; if (!c.nlLines || !c.nlLines.length) return; const NK = c.nlKit || (c.nlKit = window.__SW_NIGHT({ T, cache: matCache, canvasTex })); NK.uNL.value = s ? s.night : NK.uNL.value;
      if (NK.uNL.value > 0.1 && !c.nl) { const L = c.L, len = Math.max(...L.platforms.map((p) => p.len || 0)), z1 = Math.max(...L.platforms.map((p) => p.z1)); c.nl = NK.dress(this.scene, c.nlLines, { x0: -len / 2 - 3, x1: len / 2 + 3, y0: -1.3, y1: 9.6 /* 跨線橋の天じょうまで */, z0: c.nlZ != null ? c.nlZ : -0.6, z1: z1 + 5 }, new Set([...(c.glassMats || []), ...(c.litMats || [])])); }
      if (c.nl && this.people) for (const q of this.people) NK.dressPerson(q.g, c.nl.P); if (c.nl && c.crew) for (const g of c.crew) NK.dressPerson(g, c.nl.P); if (c.nl && this.crowd && this.crowd.parent === this.scene) NK.dressCrowd(this.crowd, c.nl.P);
    }

    // ---- 人の気配 ----
    _spawnPeople() {
      const { L, type } = this.ctx;
      this.people = [];
      const hr = (this.clock / 60) % 24, rush = (hr >= 7 && hr < 9.5) || (hr >= 17 && hr < 19.5), late = hr >= 22.5 || hr < 5.5;
      const n = late ? (type === 'large' ? 10 : type === 'medium' ? 4 : 1) : type === 'large' ? 29 : type === 'medium' ? 11 : 2;
      for (let i = 0; i < n; i++) {
        const pls = L.platforms.filter((q) => q.tracks.length); const p = pls[i % pls.length];
        const walker = type !== 'small' && Math.random() < (type === 'large' ? 0.32 : 0.45); // 歩く人は手足ごとに描くので大きな駅は少なめ
        let x, z, path = null, zr = null;
        if (walker && L.building && i % 2 === 0) {
          const B = L.building;
          const gx = L.gate.lanes[(i >> 1) % L.gate.lanes.length], P0 = L.platforms[0], zw = P0 && P0.tracks.length && !P0.concourse && P0.z0 < 0.5 && P0.z1 < 6 ? P0.z1 - (rush ? 0.62 : 1.6) : null;
          path = [{ x: -B.doorW / 3, z: -B.d - 4 }, { x: (Math.random() - 0.5) * 6, z: -B.d / 2 }, { x: gx, z: -2.8 }, ...(zw != null ? [{ x: Math.min(gx, 3.3), z: zw, g: 1 }, { x: -P0.len / 2 + 7 + (i % 5) * 2.5, z: zw, p: 1 }] : [])]; // v15.78f272 改札を通ってホームの端まで行く。前は改札の手前でくるりと向きを変えていた
          if (zw != null) zr = [P0.z1 - 1.75, P0.z1 - 0.45]; if (Math.random() < 0.5) path.reverse();
          x = path[0].x; z = path[0].z;
        } else if (walker) {
          const mid = (p.z0 + p.z1) / 2, sd = p.island && Math.random() < 0.5 ? -1 : 1 /* 片側のホームは、柱と長いすがいつも手前（z の小さい側）にある */, hf = (p.z1 - p.z0) / 2, zz = mid + sd * (rush ? hf - 0.62 : p.island ? 1.6 : hf - 1.6); // v15.78f272 柱・長いす・売店の列と、待つ人の列のあいだ（朝夕は列の前）を歩く。前はまん中を歩いて柱をつきぬけていた
          path = [{ x: -p.len / 2 + 6 + (i % 4) * 2, z: zz, p: 1 }, { x: SX0 - 2 - (i % 3) * 1.3, z: zz, p: 1 }]; zr = [mid + sd * (p.island ? 1.35 : hf - 1.75), mid + sd * (hf - 0.45)].sort((a, b) => a - b);
          if (Math.random() < 0.5) path.reverse();
          x = path[0].x; z = zz;
        } else {
          const tno = p.tracks[Math.floor(Math.random() * p.tracks.length)], e = p.edgeZ[tno];
          for (let tries = 0; tries < 8; tries++) { x = -p.len / 2 + 8 + Math.random() * (p.len / 2 - 14); if (!this.people.some((q) => !q.path && Math.abs(q.g.position.x - x) < 1.4)) break; } // 人どうしが重ならないように
          { const q = p.island ? 1.2 : 0.95; z = e > (p.z0 + p.z1) / 2 ? e - q : e + q; }
        }
        const g = person(this.scene, x, z, 0, { bag: Math.random() < 0.4, skirt: Math.random() < 0.3, walk: !!path });
        if (!path) { const e = z > (p.z0 + p.z1) / 2 ? 0 : Math.PI; g.rotation.y = e; }
        { const pp = { g, path, zr, seg: 1, speed: 1.0 + Math.random() * 0.45, phase: Math.random() * 6 }; if (path) this._spread(pp); this.people.push(pp); }
      }
      if (Q() && rush && type !== 'small') { // v15.74s / f95 朝夕のラッシュ：全ホームの各番線に2列の整列乗車を配る（東京の山手線ホームなどが空っぽにならないように）
        const activeTracks = L.platforms.reduce((s, p) => s + (p.concourse ? 0 : p.tracks.length), 0);
        const perTrack = type === 'large' ? Math.max(14, Math.floor(190 / Math.max(1, activeTracks))) : 16;
        for (const p of L.platforms) { if (!p.tracks.length || p.concourse) continue;
          for (const tno of p.tracks) { const e = p.edgeZ[tno], mid = (p.z0 + p.z1) / 2, sg = e > mid ? -1 : 1; let tCount = 0;
            for (let dx = -34; dx <= 34 && tCount < perTrack; dx += 13.5) { if (dx > SX0 - 2 && dx < BX1 + 1) continue;
              const rows = type === 'large' ? 2 + ((Math.random() * 2) | 0) : 2;
              for (let r = 0; r < rows && tCount < perTrack; r++) for (const c of [-0.36, 0.36]) { if (Math.random() < 0.12) continue; const zz = e + sg * (1.25 + r * 0.62);
                if (Math.abs(zz - mid) > Math.abs(e - mid)) continue;
                const g = person(this.scene, dx + c + (Math.random() - 0.5) * 0.12, zz, 0, { bag: Math.random() < 0.55 });
                g.rotation.y = e > mid ? 0 : Math.PI; g.rotation.y += (Math.random() - 0.5) * 0.35; this.people.push({ g, path: null }); tCount++; } } } }
      }
      if (Q() && L.building) { // v15.78f94 待合室の長いすの客・立ちそばの客・伝言板／路線案内を見る客
        const Bd = L.building, hw = Bd.w / 2, zf = -Bd.d - 0.5, zb = -1.2, bx = hw - 3.6;
        const addP = (px, pz, ry, opt, sy) => { const g = person(this.scene, px, pz, ry, opt); if (sy != null) g.position.y = sy - 0.86 * (g.userData.k || 1); this.people.push({ g, path: null }); };
        const sf = type === 'large' ? Math.PI : 0; // 大きな駅のいすは背中合わせ
        addP(bx - 0.7, zf + 2.34 - (sf ? 0.06 : 0), sf, { sit: true }, 0.54);
        if (!late) addP(bx + 0.65, zf + 2.96, Math.PI - sf, { sit: true }, 0.54);
        if (type === 'large' && !late) { const gx0 = Math.min(...L.gate.lanes) - 1.2; addP(-2.6, zb - 7.9, 0.25, { bag: true }); addP(-1.7, zb - 8.5, 0.12, { bag: true }); addP(-9.4, zf + 10.6, 2.2, { bag: true }); addP(-8.25, zf + 10.15, -1.2, {}); addP(5.6, zb - 4.9, -0.6, { bag: true }); } // 発車の案内を見上げる人、待ち合わせの人
        if (type === 'large') { addP(bx - 4.4, zf + 2.28, Math.PI, { sit: true }, 0.54); if (!late) { addP(bx - 3.33, zf + 2.97, 0, { sit: true }, 0.54); addP(bx - 2.25, zf + 2.97, 0, { sit: true }, 0.54); } }
        if (this.ctx.hallWait) { const W = this.ctx.hallWait; for (const [x, z, r] of W.sit) addP(x, z, r, { sit: true }, 0.54); for (const [x, z, r] of W.stand) addP(x, z, r, { empty: true }); } // v15.78f267 広間の腰掛けで待つ人と、荷物を床に置いて立つ人
        if (this.ctx.isu) { let n = 0; for (const [x, z, two] of this.ctx.isu) { if (n >= (type === 'large' ? 9 : 4)) break; for (const q of late ? [0.55] : [-0.75, 0.55]) if (Math.random() < 0.5) { const s = two && Math.random() < 0.5 ? -1 : 1; addP(x + q, z + (two ? s * 0.3 : 0.02), s > 0 ? 0 : Math.PI, { sit: true }, 0.52); n++; } } } // v15.78f220 ホームの長いすで待つ人
        if (!late && L.soba) addP(L.soba.x - 0.28, L.soba.z, Math.PI / 2, { bag: true });
        if (!late && L.gate) { const gx1 = Math.max(...L.gate.lanes) + 1.2; addP(Math.min(hw - 1.6, gx1 + 3.4), zb - 1.15, 0, {}); }
        if (!late && type === 'large' && L.ticket) addP(-hw + 2.1, L.ticket.z - 1.9, -Math.PI / 2, {});
      }
      if (Q() && L.smallRoom && !late) {
        const g = person(this.scene, L.smallRoom.bx, L.smallRoom.bz, 0, { sit: true });
        g.position.y = 0.54 - 0.86 * (g.userData.k || 1);
        this.people.push({ g, path: null });
      }
      const ST = this.ctx.ST; if (Q() && ST) { // v15.78f182 駅前からの道の人：左はしを歩く人と、店の前で立ち話をする人
        const Lh = ST.z0 - ST.z1, sd = -1, wx = ST.x + sd * (ST.w / 2 + (ST.w > 5 ? 0.25 : -0.4)), nW = late ? 0 : type === 'large' ? 4 : type === 'medium' ? 3 : 1, nT = late ? 0 : type === 'small' ? 1 : 3, day = hr >= 8.5 && hr < 16, rl = () => (day ? ['elderW', 'casual', 'elder', 'elderW', 'ol', 'worker'][(Math.random() * 6) | 0] : undefined);
        for (let i = 0; i < nW; i++) { const z = ST.z0 - 4 - Math.random() * (Lh - 12), path = [{ x: wx, z: ST.z0 - 2 }, { x: wx, z: ST.z1 + 5 }]; if (i % 2) path.reverse(); const g = person(this.scene, wx, z, 0, { bag: Math.random() < 0.5, walk: true, role: rl() }); g.position.y = ST.yAt(z); { const pp = { g, path, seg: 1, speed: 0.9 + Math.random() * 0.5, phase: Math.random() * 6, yAt: ST.yAt, bz: z, bx: wx }; g.rotation.y = path[1].z > path[0].z ? 0 : Math.PI; this.people.push(pp); } }
        for (let i = 0; i < nT; i++) { const e = i % 2 ? -1 : 1, z = ST.z0 - 11 - 27 * i - 9 - Math.random() * 9, x = ST.x + e * (ST.w / 2 + 0.75); if (z < ST.z1 + 6) break; for (const q of [-1, 1]) { const g = person(this.scene, x + e * q * 0.16, z + q * 0.54, q > 0 ? Math.PI : 0, { bag: Math.random() < 0.6, role: rl() }); g.position.y = ST.yAt(z); this.people.push({ g, path: null }); if (Math.random() < 0.25) break; } } }
      if (Q()) { // 立っている人は動かないので、全員を1つの形にまとめて1回で描く
        const crowd = new T.Group(); this.scene.add(crowd); this.scene.updateMatrixWorld(true);
        for (const pp of this.people) { if (pp.path) continue; pp.g.children.slice().forEach((c) => { if (c.isMesh) { c.applyMatrix4(pp.g.matrixWorld); crowd.add(c); } }); }
        staticMerge(crowd); this.crowd = crowd; crowd.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
      }
    }
    // 歩く人を、道の途中のばらばらな所から始める（前は全員が道のはしから同時に出て、かたまって重なった）
    _spread(pp) {
      const P = pp.path; let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
      let s = (0.04 + Math.random() * 0.92) * L; for (let i = 1; i < P.length; i++) { const dx = P[i].x - P[i - 1].x, dz = P[i].z - P[i - 1].z, d = Math.hypot(dx, dz); if (s <= d || i === P.length - 1) { const k = Math.min(1, s / (d || 1)); pp.seg = i; pp.bx = P[i - 1].x + dx * k; pp.bz = P[i - 1].z + dz * k; pp.g.position.set(pp.bx, 0, pp.bz); pp.g.rotation.y = Math.atan2(dx, dz); return; } s -= d; }
    }
    // v15.78f272 歩く人：道すじの点（bx, bz）を進み、前に人がいれば横へよける（off）。よけられなければ歩みをゆるめる。道のはしでは少し立ち止まってから、体を回して戻る
    _stepPeople(dt) {
      if (this.ctx.teri) this.ctx.teri.step(this.people);
      const W = this._walkers && this._wkOf === this.people && this._wkN === this.people.length ? this._walkers : (this._wkOf = this.people, this._wkN = this.people.length, this._still = this.people.filter((q) => !q.path), this._walkers = this.people.filter((q) => q.path));
      const me = this.pos && !(this.state && this.state.boarded) && Math.abs(this.pos.h || 0) < 0.6 ? this.pos : null;
      for (const pp of W) {
        const gp = pp.g.position; if (pp.bx == null) { pp.bx = gp.x; pp.bz = gp.z; } if (pp.off == null) { pp.off = 0; pp.go = 1; }
        const t = pp.path[pp.seg], dx = t.x - pp.bx, dz = t.z - pp.bz, d = Math.hypot(dx, dz);
        if (pp.wait > 0) pp.wait -= dt;
        else if (d < 0.05 || (d < 0.3 && pp.seg < pp.path.length - 1)) { pp.seg++; if (pp.seg >= pp.path.length) { pp.wait = t.p ? 3 + Math.random() * 9 : 0.8 + Math.random() * 1.5; pp.path.reverse(); pp.seg = 1; } }
        const ux = d > 1e-4 ? dx / d : pp.ux || 0, uz = d > 1e-4 ? dz / d : pp.uz || 1; pp.ux = ux; pp.uz = uz; // 進む向き。右手は (-uz, ux)
        let want = 0, stop = 1;
        if (!(pp.wait > 0)) {
          const A = pp.path[pp.seg - 1], B = pp.path[pp.seg], onP = A.p || B.p, zr = onP && pp.zr, lim = !onP && (A.g || B.g) ? 0.2 : onP ? 1.0 : pp.yAt ? 0.6 : 0.8, near = [];
          const see = (q, x, z, vx, vz) => { const ax = x - pp.bx, az = z - pp.bz, f = ax * ux + az * uz, s = -ax * uz + az * ux; if (f < -0.35 || f > 2.8 || Math.abs(s) > 1.6) return; near.push([f, s, vx * ux + vz * uz, q]); };
          for (const q of this._still) { const c = q.g.position; if (Math.abs(c.x - pp.bx) < 3 && Math.abs(c.z - pp.bz) < 3) see(q, c.x, c.z, 0, 0); }
          for (const q of W) if (q !== pp) { const c = q.g.position; if (Math.abs(c.x - pp.bx) < 3 && Math.abs(c.z - pp.bz) < 3) { const m = q.wait > 0 ? 0 : q.speed; see(q, c.x, c.z, (q.ux || 0) * m, (q.uz || 0) * m); } }
          if (me) see(null, me.x, me.z, 0, 0);
          if (near.length) {
            let best = 1e9; for (let k = -4; k <= 4; k++) { const o = k / 4 * lim; let c = Math.abs(o) * 0.5 + Math.abs(o - pp.off) * 0.35 + (o > 0 ? 0.06 : 0); if (zr) { const z = pp.bz + ux * o; if (z < zr[0] || z > zr[1]) c += 20; } // 左へよけるのを少し好む
              for (const [f, s, v] of near) { const g = Math.abs(s - o); if (g < 0.62 && !(v > pp.speed * 0.9 && f > 0.7)) c += (0.62 - g) * 6 / (0.6 + Math.max(0, f)); } if (c < best) { best = c; want = o; } }
            for (const [f, s, v] of near) if (f > 0 && f < 1.0 && Math.abs(s - pp.off) < 0.46) stop = Math.min(stop, v > 0.2 ? Math.min(1, v / pp.speed) * 0.85 : Math.max(0.12, (f - 0.35) * 1.1));
          }
        } else stop = 0;
        pp.go += (stop - pp.go) * Math.min(1, dt * 5); if (pp.wait > 0) want = pp.off; pp.off += Math.max(-dt * 0.75, Math.min(dt * 0.75, want - pp.off));
        const go = pp.wait > 0 ? 0 : Math.min(d, pp.speed * pp.go * dt); pp.bx += ux * go; pp.bz += uz * go; // v15.78f175 こまが遅いと行きすぎて、ホームの先の宙に立っていた
        const nx = pp.bx - uz * pp.off, nz = pp.bz + ux * pp.off, ex = Math.hypot(nx - gp.x, nz - gp.z), k = Math.min(1, dt * 4, dt * 2 / (ex || 1)); gp.x += (nx - gp.x) * k; gp.z += (nz - gp.z) * k; // 角を曲がる時も、横の位置がとばない
        if (me && !this.cine) { const nr = Math.hypot(gp.x - me.x, gp.z - me.z) < 0.5; if (nr !== !!pp.hid) { pp.hid = nr; pp.g.visible = !nr; } } // 目の前でぶつかった人は消す（体の中が見えないように）
        const ry = Math.atan2(ux, uz); let da = ry - pp.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); if (!(pp.wait > 0.7)) pp.g.rotation.y += Math.max(-dt * 3.6, Math.min(dt * 3.6, da));
        pp.wk = (pp.wk == null ? 1 : pp.wk) + ((pp.wait > 0 ? 0 : Math.max(0.25, pp.go)) - (pp.wk == null ? 1 : pp.wk)) * Math.min(1, dt * 6); pp.phase += dt * 6.2 * pp.speed * Math.max(0.2, pp.wk); gp.y = Math.abs(Math.sin(pp.phase)) * 0.025 * pp.wk + (pp.yAt ? pp.yAt(gp.z) : 0);
        const lm = pp.g.userData.limbs; if (lm && lm.hl) { const a = Math.sin(pp.phase) * (lm.amp || 0.5) * pp.wk; lm.hl.rotation.x = a; lm.hr.rotation.x = -a; if (!lm.news) { lm.sl.rotation.x = -a * 0.7; lm.sr.rotation.x = a * 0.7; } }
      }
    }

    // ---- 目的地と自動歩行 ----
    _myPlatform() { const p = this.state.pick; return p ? platformOfTrack(this.ctx.L, p.track) : null; }
    _waitPoint() {
      const P = this._myPlatform(), e = P.edgeZ[this.state.pick.track];
      return { x: this.ctx.type === 'small' ? -2 : -4, z: e > (P.z0 + P.z1) / 2 ? e - 1.8 : e + 1.8 };
    }
    _route() {
      const { L, type } = this.ctx, s = this.state, pts = [];
      if (s.waiting || s.boarded) return pts;
      if (s.arrived && !s.pick) return this._exitRoute(); // v15.74z2 列車で着いた：ホーム→（階段・跨線橋）→改札→駅前
      if (type === 'small' && L.staff && L.ticket) { // v15.78f198 駅員のいる小さな駅：戸口→出札窓口→改札→ホーム
        const D = L.regions.find((r) => r.tag === 'door'), dx = (D.x0 + D.x1) / 2, p = this.pos, inR = p.z > -5.4 && p.z < -1.2 && Math.abs(p.x - dx) < 7;
        if (p.z < -0.5 && !s.pick) { if (!inR) pts.push({ x: dx, z: -7.2 }, { x: dx, z: -4.4 }); pts.push({ x: L.ticket.x, z: L.ticket.z, goal: 'ticket', faceYaw: Math.PI / 2 }); return pts; }
        if (p.z < -0.5) { if (!inR && p.z < -5) pts.push({ x: dx, z: -7.2 }); if (p.z < -2.4) pts.push({ x: dx, z: -2.6 }); pts.push({ x: dx, z: 1.2 }); }
        pts.push(s.pick ? Object.assign(this._waitPoint(), { goal: 'wait' }) : { x: -2, z: 3.0, goal: 'wait' }); return pts;
      }
      if (type === 'small') {
        if (this.pos.z < -0.5) pts.push({ x: -12, z: -8 }, { x: -12, z: 1.5 });
        pts.push(s.pick ? Object.assign(this._waitPoint(), { goal: 'wait' }) : { x: -2, z: 3.0, goal: 'wait' });
        return pts;
      }
      const Bd = L.building;
      if (!s.hasTicket) {
        if (this.pos.z < -Bd.d - 0.5) pts.push({ x: 0, z: -Bd.d - 2 }, { x: 0, z: -Bd.d + 1.5 });
        pts.push({ x: L.ticket.x + 1.6, z: L.ticket.z, goal: 'ticket', faceYaw: -Math.PI / 2 });
        return pts;
      }
      const lane = L.gate.lanes[Math.floor(L.gate.lanes.length / 2)];
      if (this.pos.z < -Bd.d - 0.5) pts.push({ x: 0, z: -Bd.d - 2 }, { x: 0, z: -Bd.d + 1.5 });
      if (this.pos.z < -1.9) pts.push({ x: lane, z: -2.6 });
      if (this.pos.z < 0.3) pts.push({ x: lane, z: 1.2 });
      const P = this._myPlatform();
      if (!P) return pts;
      const A = L.platforms[0], W = Object.assign(this._waitPoint(), { goal: 'wait' });
      if (P === A && Math.abs(this.pos.h) < 0.5 && this.pos.z < A.z1) { pts.push({ x: lane, z: W.z }, W); return pts; } // 柱の列をよけて、改札からまっすぐ出てから横へ
      const zP = (P.stair.z0 + P.stair.z1) / 2;
      const onP = Math.abs(this.pos.h) < 0.5 && this.pos.z > P.z0 && this.pos.z < P.z1;
      if (!onP) {
        if (Math.abs(this.pos.h) < 0.5) {
          const curP = L.platforms.find((pl) => this.pos.z > pl.z0 && this.pos.z < pl.z1) || A;
          const zC = (curP.stair.z0 + curP.stair.z1) / 2;
          pts.push({ x: SX0 - 1.5, z: zC }, { x: SX1 + 1.2, z: zC });
        }
        pts.push({ x: SX1 + 1.2, z: zP }, { x: SX0 - 1.5, z: zP });
      }
      pts.push(W);
      return pts;
    }

    _exitRoute() {
      const { L, type } = this.ctx, p = this.pos, pts = [];
      if (type === 'small' && L.staff) { const D = L.regions.find((r) => r.tag === 'door'), dx = (D.x0 + D.x1) / 2; if (p.z > -0.5) pts.push({ x: dx, z: 1.5 }); if (p.z > -6) pts.push({ x: dx, z: -7.2 }); pts.push({ x: 0, z: -14, goal: 'exit', faceYaw: Math.PI }); return pts; }
      if (type === 'small') { if (p.z > -0.5) pts.push({ x: -12, z: 1.5 }, { x: -12, z: -8 }); pts.push({ x: 0, z: -14, goal: 'exit', faceYaw: Math.PI }); return pts; }
      const Bd = L.building, A = L.platforms[0], lane = L.gate.lanes[Math.floor(L.gate.lanes.length / 2)], zA = A.stair ? (A.stair.z0 + A.stair.z1) / 2 : 2;
      const onAny = Math.abs(p.h) < 0.5 ? L.platforms.find((pl) => p.z > pl.z0 && p.z < pl.z1) : null;
      if (onAny === A && p.z > 0.3) pts.push({ x: lane, z: p.z }); // 柱の列をよけて、改札の前までまっすぐ
      if (p.z > 0.3 && onAny !== A) { // ほかのホーム、または跨線橋・地下通路の上
        if (onAny && onAny.stair) { const zc = (onAny.stair.z0 + onAny.stair.z1) / 2; pts.push({ x: SX0 - 1.5, z: zc }, { x: SX1 + 1.2, z: zc }); }
        pts.push({ x: SX1 + 1.2, z: zA }, { x: SX0 - 1.5, z: zA });
      }
      if (p.z > -1.9) pts.push({ x: lane, z: 1.2 }, { x: lane, z: -2.6 });
      if (p.z > -Bd.d - 0.5) pts.push({ x: 0, z: -Bd.d + 1.5 }, { x: 0, z: -Bd.d - 2 });
      pts.push({ x: 0, z: L.entry.z + 4, goal: 'exit', faceYaw: Math.PI });
      return pts;
    }

    _setGoal() {
      const s = this.state, { type } = this.ctx;
      let t;
      const P = this._myPlatform();
      if (s.boarded) t = '';
      else if (s.arrived && !s.pick) t = this.pos.z < (this.ctx.L.building ? -this.ctx.L.building.d - 0.6 : -6) ? `🚉 ${this.ctx.name}駅前に出ました。また乗るなら駅に入って「乗る列車を選ぶ」` : `🚶 ${this.ctx.name}駅に着きました。右下「次へ自動で歩く」で改札を出て駅前へ（${this.ctx.type === 'small' ? '駅舎の横の坂道' : '階段・跨線橋 → 改札'}）。また乗るなら「乗る列車を選ぶ」`;
      else if (!s.hasTicket) t = this.ctx.L.building && this.pos.z < -this.ctx.L.building.d - 0.6 ? `🚪 正面の入口（${this.ctx.EKon ? '白い線' : '黄色い線'}の先のひらいた戸口）から駅舎に入ろう` : '🎫 きっぷうりばで、乗る列車を選んできっぷを買おう（左の壁ぎわ）';
      else if (!s.punched) t = '🚶 改札口へ。駅員さんがきっぷに鋏を入れます';
      else if (!s.pick) t = this.ctx.L.staff && type === 'small' ? (this.pos.z < -1.5 ? '🚉 駅舎の戸口から待合室へ。出札窓口できっぷを買い、改札をぬけてホームへ（ホームで列車を選んでも乗れます）' : '🚉 ホームで、乗る列車を選びます') : type === 'small' ? (this.pos.z < -6 ? '🚉 駅舎の右わき「⇧のりば」の坂道からホームへ。乗る列車はホームで選び、きっぷは車内で買います' : '🚉 坂道をのぼってホームへ。乗る列車はホームで選び、きっぷは車内で買います') : '🚉 ホームへ';
      else if (this.train && this.train.state === 'stopped') t = `🚃 ${plainName(s.pick.tr)} が到着！「乗車する」で乗りこもう`;
      else if (s.waiting) t = `⏱ ${s.pick.track}番線で ${hm(s.pick.dep)}発 ${plainName(s.pick.tr)} を待っています`;
      else t = `🚉 ${s.pick.track}番線へ（${hm(s.pick.dep)}発 ${plainName(s.pick.tr)} ${s.pick.tr.dest}行）。${P && P !== this.ctx.L.platforms[0] ? '跨線橋の階段をのぼって渡ろう。' : ''}`;
      this.root.querySelector('.sw-goal').textContent = t;
      if (!this.auto) this.route = this._route();
    }

    _toast(msg, ms) {
      const t = this.root.querySelector('.sw-toast');
      t.innerHTML = msg; t.classList.remove('hidden');
      clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.add('hidden'), ms || 3200);
    }
    _onPlatform(pl) { const p = this.pos; return pl && Math.abs(p.h) < 0.3 && p.z > pl.z0 && p.z < pl.z1 && Math.abs(p.x) < pl.len / 2; }

    _actions() {
      const { L, type } = this.ctx, s = this.state, p = this.pos;
      const bx = this.root.querySelector('.sw-act');
      let html = '';
      if (!s.hasTicket && L.ticket && Math.hypot(p.x - L.ticket.x, p.z - L.ticket.z) < 3.4 && Math.abs(p.h) < 0.5) html = '<button data-a="ticket">🎫 きっぷを買う</button>';
      if (L.staff && !s.pick && L.ticket && Math.hypot(p.x - L.ticket.x, p.z - L.ticket.z) < 2.6 && p.z < -1) html = '<button data-a="ticket">🎫 きっぷを買う</button>';
      if (type === 'small' && !s.pick && this._onPlatform(L.platforms[0])) html = '<button data-a="ticket">🚃 乗る列車を選ぶ</button>';
      if (s.arrived && !s.pick && (L.platforms.some((q) => this._onPlatform(q)) || (L.ticket && Math.hypot(p.x - L.ticket.x, p.z - L.ticket.z) < 3.4))) html = '<button data-a="ticket">🚃 乗る列車を選ぶ</button>';
      const P = this._myPlatform();
      if (s.pick && P && this._onPlatform(P) && !s.waiting && !s.boarded) {
        const w = ahead(s.pick.dep, this.clock);
        html = `<button data-a="wait">⏱ ${w < 2.5 ? 'ここで列車を待つ' : `ここで待つ（あと${Math.ceil(w)}分・早送り）`}</button>`;
      }
      if (this.train && this.train.state === 'stopped' && !s.boarded && P && this._onPlatform(P)) html = '<button data-a="board" class="hot">🚃 乗車する</button>';
      if (bx.dataset.html !== html) {
        bx.dataset.html = html; bx.innerHTML = html;
        bx.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => this._do(b.dataset.a)));
      }
    }
    _do(a) { if (a === 'ticket') this._showPicker(); else if (a === 'wait') this._wait(); else if (a === 'board') this._board(); }

    _showMemo() {
      const P = this.ctx.L.profile, pk = this.root.querySelector('.sw-pick');
      const rows = P.rows.map((r) => r.i ? `島式 ${r.i.join('・')}番線` : r.s ? `単式 ${r.s[0]}番線（駅舎側）` : r.e ? `単式 ${r.e[0]}番線` : `${r.t}番線（ホームなし）`).join(' ／ ');
      pk.innerHTML = `<div class="sw-tk-box sw-memo-box"><b>📚 ${esc(this.ctx.name)}駅　1981年ごろの構内</b>
        <p>${esc(P.facts)}</p>
        <p class="sub2">駅舎側から：${esc(rows)}<br>ホームどうしの連絡：${P.conn === 'under' ? (P.elevated ? '高架下の通路' : '地下通路') : '跨線橋'}</p>
        <ul>${P.notices.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
        <p class="sub2">⚠ 推定の部分：${esc(P.guess)}。駅舎・ホームの形や長さ、売店などの小物は再現用のつくりです。</p>
        <p class="sub2">出典：${P.sources.map(([t, u]) => (u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t))).join('、')}</p>
        <button data-c="1" class="sub">とじる</button></div>`;
      pk.classList.remove('hidden');
      pk.querySelector('[data-c]').addEventListener('click', () => pk.classList.add('hidden'));
    }

    _showPicker() {
      const { name, L, type } = this.ctx;
      const pk = this.root.querySelector('.sw-pick');
      const opts = this._upcoming(8);
      const title = type === 'small' && !(L.staff && this.pos.z < -1) ? 'つぎの列車' : L.ticket.machines ? 'きっぷうりば「どの列車に乗りますか？」' : '出札窓口「どちらまで？」';
      pk.innerHTML = `<div class="sw-tk-box"><b>${title}</b><small class="sub2">いま ${hm(this.clock)}。本作の24hダイヤで、この駅を発車する列車です（📖＝本物の時刻表どおり）</small>
        ${opts.length ? opts.map((o, i) => `<button data-i="${i}"><span class="t">${this.clock + o.wait >= 1440 ? '<small>あす</small>' : ''}${hm(o.dep)}</span> ${o.tr.real ? '📖' : ''}${esc(o.tr.typeLabel || '普通')} ${esc(shortName(o.tr))}<small>${esc(o.tr.dest)}行・${o.track}番線　${waitLabel(o.wait, this.clock)}${o.next ? `　つぎは ${esc(stationLabel(o.next.st))}` : ''}</small></button>`).join('') : '<p>この駅を発車する列車のデータがありません。</p>'}
        <button data-c="1" class="sub">やめる</button></div>`;
      pk.classList.remove('hidden');
      pk.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => {
        pk.classList.add('hidden');
        this._choose(opts[+b.dataset.i]);
      }));
      pk.querySelector('[data-c]').addEventListener('click', () => pk.classList.add('hidden'));
    }

    // 列車をえらぶ（きっぷうりば・「わたしの駅」から共通）
    _choose(o) {
        const { name, type } = this.ctx;
        this.state.pick = o; this.state.hasTicket = true;
        if (type === 'small' && !(this.ctx.L.staff && this.pos.z < -1)) this._toast(`🚉 ${hm(o.dep)}発 ${esc(plainName(o.tr))} ${esc(o.tr.dest)}行。${this.ctx.L.staff ? '' : 'きっぷは車内で車掌さんから'}`, 3200);
        else {
          SE.ticket();
          const fast = /特急|急行/.test(o.tr.typeLabel || '');
          this._toast(`<div class="sw-kouken"><div>${esc(name)} から</div><div class="big">${esc(o.tr.dest)} ゆき</div><div>${fast ? `${esc(o.tr.typeLabel)}券　${esc(shortName(o.tr))}　` : '普通乗車券　'}${hm(o.dep)}発</div>${(() => { const V = window.JNR_V4_FEATURES; const seat = fast && V && V.seatAssign1980 ? V.seatAssign1980(o.tr) : null; if (!seat) return ''; const ft = V.formationText1980 ? V.formationText1980(o.tr, seat.car) : ''; return `<div>${esc(seat.text)}</div>${ft ? `<div style="font-size:10px;opacity:.8">編成 ${esc(ft)}</div>` : ''}`; })()}<div>${SEASON_KOUKEN[SEASON]}　当日限り有効</div><div class="jnr">日本国有鉄道</div></div>`, 4500);
        }
        this._setGoal(); this._refreshBoards(true);
    }

    // 「わたしの駅」の発車標から：駅に入って、えらんだ列車のきっぷを買った状態で始める
    startWithTrain(stIdx, trId) {
      this.start(stIdx);
      if (!this.open) return false;
      const o = this._upcoming(400).find((x) => x.tr.id === trId);
      if (!o) return false;
      setTimeout(() => { if (this.open && !this.state.pick) this._choose(o); }, 1400);
      return true;
    }

    _wait() {
      const s = this.state; s.waiting = true;
      const w = ahead(s.pick.dep, this.clock);
      const lead = 2.2;
      this._ffTarget = w > lead + 0.2 ? this.clock + (w - lead) : null;
      if (this._ffTarget != null) this.root.querySelector('.sw-ff').classList.remove('hidden');
      this.auto = false; this._syncAuto();
      const P = this._myPlatform(), e = P.edgeZ[s.pick.track];
      this.yawTarget = e > this.pos.z ? 0 : Math.PI; this.pitch = 0;
      this._setGoal();
    }

    _trainTick(dt) {
      if (this.ctx && this.ctx.sigs) for (const q of this.ctx.sigs) { const t = this.train, go = !!t && t.state !== 'approach' && t.dirSign === q.e && Math.abs(t.g.position.z - q.z) < 1 || (!!this._leave && this._leave.g.visible && this._leave.dir === q.e && Math.abs(this._leave.g.position.z - q.z) < 1); q.green.visible = go; q.red.visible = !go; } // v15.78f175 出発信号機
      const s = this.state, { L } = this.ctx;
      const lv = this._leave;
      if (lv && lv.g.visible) { lv.t += dt; if (lv.t > 5) { if (!lv.go) { lv.go = true; SE.door(); setTimeout(() => { if (this.open) { SE.horn(); SE.rumble(6); } }, 1500); } if (lv.t > 7) { lv.v = Math.min(16, lv.v + dt * 1.2); lv.x += lv.dir * lv.v * dt; lv.g.position.x = lv.x; if (Math.abs(lv.x) > 420) lv.g.visible = false; } } }
      if (!s.pick || !s.waiting) return;
      const d = s.pick;
      if (!this.train && this._ffTarget == null) {
        const tr = L.tracks.find((t) => t.no === d.track) || L.tracks[0];
        const cars = carsFor(d.tr, L);
        const night = skyFor(this.clock).night >= 0.5;
        const g = buildTrain(gtr(d.tr), cars, night);
        const dirSign = gdir(d.tr) === 'up' ? -1 : 1;
        const stopX = -((cars - 1) * CAR_LEN) / 2 + (L.type === 'small' ? -2 : 0);
        g.position.set(stopX - dirSign * 240, 0, tr.zc);
        this.scene.add(g);
        this.train = { g, stopX, dirSign, x: stopX - dirSign * 240, state: 'approach', t: 0, cars };
        SE.chime();
        const nm = shortName(d.tr);
        setTimeout(() => { if (this.open) Speech.say(`まもなく、${d.track}番線に、${speakType(d.tr)}${nm ? `、${nm}` : ''}、${d.tr.dest}行きが、まいります。危ないですから、白線の内側まで、お下がりください。`); }, 1700);
        this._toast(`📢 まもなく ${d.track}番線に ${esc(d.tr.typeLabel || '')} ${esc(shortName(d.tr))} ${esc(d.tr.dest)}行が まいります`, 4200);
        setTimeout(() => { if (this.open) SE.rumble(9); }, 5000);
      }
      const t = this.train; if (!t) return;
      if (t.state === 'approach') {
        t.t += dt;
        const u = Math.min(1, t.t / 15), e = 1 - Math.pow(1 - u, 3);
        t.x = t.stopX - t.dirSign * 240 * (1 - e);
        if (u >= 1) {
          t.state = 'stopped'; t.x = t.stopX; SE.door();
          this._toast(`🚃 ${esc(t.g.userData.label)}「${esc(plainName(d.tr))}」${esc(d.tr.dest)}行が到着。ドアが開きました`, 3600);
          setTimeout(() => { if (this.open && !this.state.boarded) Speech.say(`${this.ctx.name}、${this.ctx.name}です。`); }, 1500);
          this._setGoal();
        }
      } else if (t.state === 'depart') {
        t.t += dt; t.v = Math.min(14, (t.v || 0) + dt * 1.8); t.x += t.dirSign * t.v * dt;
      }
      if (t.state !== 'ride') t.g.position.x = t.x;
    }

    _board() {
      const s = this.state, t = this.train, d = s.pick, { L } = this.ctx;
      s.boarded = true; this.auto = false; this._syncAuto();
      const bx = this.root.querySelector('.sw-act'); bx.innerHTML = ''; bx.dataset.html = '';
      const dp = this.root.querySelector('.sw-deps'); if (dp) dp.classList.add('hidden');
      this._setGoal();
      const P = this._myPlatform(), edge = P.edgeZ[d.track], trk = L.tracks.find((x) => x.no === d.track);
      const side = edge < trk.zc ? 1 : -1; // ホームから見て線路のある向き（+z/−z）。窓の外をながめる側もこちら
      // いちばん近い戸から乗る（機関車の両はよける）
      const DS = doorsOf(lookFor(d.tr)); let k = 0, dE = DS[0], best = 1e9;
      for (let ci = 0; ci < t.cars; ci++) { if (t.g.userData.loco === ci) continue; for (const dd of DS) { const e = Math.abs(t.stopX + ci * CAR_LEN + dd - this.pos.x); if (e < best) { best = e; k = ci; dE = dd; } } }
      const carX = k * CAR_LEN;
      // 乗る車両の中を作る（座席・網棚・つり革・扇風機・中づり）と、乗っている人
      { const tg = t.g.getObjectByName && t.g.getObjectByName('trim' + k); if (tg) tg.visible = false; }
      const night = skyFor(this.clock).night >= 0.5, I = buildInterior(gtr(d.tr), night, side), az = I.aisle || 0; // az＝通路のまん中（寝台車は片側）
     
      I.g.position.set(carX, 0, 0); t.g.add(I.g);
      const cand = I.seats.filter((q) => Math.sign(q.z) === (I.style === 'long' ? -side : side) && (I.style === 'long' || Math.abs(q.z) > 1.05)); // v15.78f1 ボックスの車両で戸口のロングシートに座って通路しか見えなかった
      const fwd = (q) => (I.style === 'long' || Math.sign(Math.sin(q.face)) === t.dirSign ? 0 : 6); // v15.78f1 ボックスは進行方向を向く席から
      cand.sort((a, b) => Math.abs(a.x - dE) + fwd(a) - Math.abs(b.x - dE) - fwd(b));
      const seat = cand[Math.min(cand.length - 1, Math.floor(Math.random() * 3))] || I.seats[0]; seat.taken = true;
      const h = (this.clock / 60) % 24, rush = (h >= 7 && h < 9.5) || (h >= 17 && h < 19.5), late = h >= 21.5 || h < 6;
      let frac = rush ? 0.85 : late ? 0.25 : 0.42; if (d.tr.car === 'kiha' || d.tr.car === 'retro') frac *= 0.6; if (L.type === 'small') frac *= 0.7;
      // 自分の向かいと前は空けておく（窓の外がよく見えるように）
      const clear = (q) => q === seat || (I.style === 'long' ? Math.abs(q.x - seat.x) < 3.2 && Math.sign(q.z) !== Math.sign(seat.z) : Math.abs(q.x - seat.x) < (I.bunk ? 1.4 : 1.0) || (!rush && Math.abs(q.z) < 0.98 && Math.abs(q.x) < 1.8));
      I.seats.forEach((q) => { if (clear(q) && q !== seat) q.keepFree = true; });
      I.ppl = seatedPeople(I.g, I.seats.filter((q) => !clear(q)), null, frac);
      const swp = this._sitWp(seat, I); if (I.style === 'long' && rush && L.type !== 'small') standingPeople(I.g, 7, swp.lx, dE, (I.stand = [])); // 立つ人は自分が外を見る窓の前をよける
      if (TONNERU && Q() && !LIGHT()) { I.me = seatedPeople(I.g, [{ x: 0, z: 0, face: 0, role: 'casual' }], null, 1); I.me.visible = false; } // v15.78f273 自分の姿：トンネルの窓に映る時だけ
      const doorZ = edge - side * 0.4 - trk.zc;
      this.cine = { stage: 'enter', t: 0, I, seat, side, view: side, carX, trk, wp: [
        { lx: dE, lz: doorZ, h: 0, world: true }, { lx: dE, lz: -side * 1.0, h: 0.15 }, { lx: dE, lz: az, h: 0.15 }, { lx: seat.x, lz: az, h: 0.15 }, swp] };
      this.cine.lx = this.pos.x - t.x - carX; this.cine.lz = this.pos.z - trk.zc; this.cine.h = this.pos.h;
      SE.bell(3.4);
      setTimeout(() => { if (this.open) Speech.say(`${d.track}番線、ドアが閉まります。ご注意ください。`); }, 700);
      this._toast(`🚃 ${esc(t.g.userData.label)}に乗りこみました。${I.style === 'long' ? 'ロングシートの車両。向かいの窓の前で外をながめよう' : (I.style === 'recl' ? 'リクライニングシート' : I.bunk ? 'B寝台の下の段' : 'ボックスシート') + 'の空いた席へ'}`, 3200);
    }

    // 乗ったあと：通路を歩いて席へ → 発車 → 車窓 → 次の駅
    _cineTick(dt) {
      const c = this.cine, t = this.train, p = this.pos, d = this.state.pick;
      c.t += dt; c.tt = (c.tt || 0) + dt;
      if (c.stage === 'enter' || c.stage === 'toSeat') {
        const w = c.wp[0];
        if (w) { const dx = w.lx - c.lx, dz = w.lz - c.lz, dist = Math.hypot(dx, dz), sp = w.sit ? 0.9 : 1.5;
          if (dist > 0.03) { const m = Math.min(dist, sp * dt); c.lx += dx / dist * m; c.lz += dz / dist * m; if (!w.sit) this.yawTarget = Math.atan2(dx, dz) + (c.theta || 0); this._bob += dt * 9.5; this._walkT += dt; if (this._walkT > 0.45) { this._walkT = 0; SE.step(); } }
          c.h += (w.h - c.h) * Math.min(1, dt * (w.sit ? 3 : 6));
          if (w.sit) { this.yawTarget = c.seat.look + (c.theta || 0); this.pitch *= 0.9; }
          if (dist <= 0.03 && Math.abs(w.h - c.h) < 0.02) { c.wp.shift(); if (w.sit) { c.stage = 'seated'; c.t = 0; c.sitting = c.seat; if (!this._dragging) { const vz = this._visZ(), fx = this.train ? this.train.dirSign : 1; const ob = c.I.style === 'long' ? 0.12 : 0.3; this.yawTarget = (vz > 0 ? ob * fx : Math.PI - ob * fx) + (c.theta || 0); this.pitch = -0.03; } } } // v15.78f59 座ったら窓の外を向く（車内を向いたままのことがあった）
        }
      } else if (c.stage === 'seated' && !c.R) {
        if (c.t > 0.6 && !c.closed) { c.closed = true; c.I.doorsG.visible = true; SE.door(); }
        if (c.t > 2.2) this._rideStart();
      }
      if (c.R) this._rideTick(dt);
      // 自分の位置＝列車の位置＋車内の位置
      if (c.R) { const f = c.R.F(t.x + c.carX), cs = Math.cos(f.phi), sn = Math.sin(f.phi), dth = f.phi - (c.theta || 0);
        p.x = f.x + c.lx * cs + c.lz * sn; p.z = f.z - c.lx * sn + c.lz * cs; if (dth) { this.yaw += dth; if (this.yawTarget != null) this.yawTarget += dth; } c.theta = f.phi; }
      else { p.x = t.x + c.carX + c.lx; p.z = c.trk.zc + c.lz; }
      p.h = c.h;
      if (c.stage === 'walk') this._rideWalk(dt);
      this._sway = c.R && c.R.v > 1 ? Math.sin(c.tt * 2.3) * 0.006 * c.R.v / 20 + (c.bump > 0 ? Math.sin(c.bump * 40) * 0.012 * c.bump : 0) : 0;
      if (c.bump > 0) c.bump -= dt * 3;
    }

    _rideStart() {
      const c = this.cine, t = this.train, d = this.state.pick, { L } = this.ctx;
      const row = window.JNR_1981_ALL_STATIONS.all[this.ctx.stIdx], region = regionOf(row[1], row[2]);
      // v15.74z8 町の密度・起伏・海の向きは、この駅と次の駅のまん中あたりの本物の土地から
      const ST = window.JNR_1981_DATA.stations, nx = d.next && ST[d.next.st], here = { lat: row[1], lon: row[2] };
      const beta = nx ? brgOf(here, nx) + (t.dirSign > 0 ? 0 : 180) : (this.ctx.beta || 90), mlat = nx ? (here.lat * 2 + nx.lat) / 3 : here.lat, mlon = nx ? (here.lon * 2 + nx.lon) / 3 : here.lon;
      const la = landAt(mlat, mlon, beta), lb = landAt(here.lat, here.lon, beta), urban = Math.max(la.urban, lb.urban * 0.8);
      (this.ctx.ridges || []).forEach((e) => { e.Hc = e.band === 2 ? new Float32Array(e.N + 1).fill(-1.4) : skyline(mlat, mlon, beta, urban, e.near); e.Ht = null; setRidge(e, e.Hc); }); // 走り出すと _rideTick が30m標高の山なみに置きかえる
      const idx = d.tr.stops.indexOf(d.next);
      const vmax = { limited: 30, bluetrain: 27, retro: 18, kiha: d.tr.type === 'local' ? 17 : 22, shonan: d.tr.type === 'local' ? 20 : 25 }[d.tr.car] || 20;
      const R = { seed: hashName(`${this.ctx.name}|${d.tr.id}`) % 100000, zc: c.trk.zc, view: c.view, dz2: -c.view * 4.0, double: L.type !== 'small', elec: this.ctx.electrified || d.tr.car === 'shonan' || d.tr.car === 'limited' || !!(d.tr.wire || d.tr.m583), pc: L.type === 'large', region, urban, hilly: la.hilly, sea: la.sea, elev: la.elev || lb.elev, beta, night: skyFor(this.clock).night >= 0.5, stX: 0, arriveX: null, cross: [], chunks: new Map(), v: 0, vmax, a: 0.75, jd: 0, j: idx >= 0 ? idx : -1, stop: d.next || null, hidden: false };
      R.vtop = { limited: 33.4, bluetrain: 30.6, retro: 26.4, kiha: 26.4, shonan: 27.8 }[d.tr.car] || 27.8; // 120/110/95/95/100 km/h
      R.beta0 = beta; c.R = R; if (Q()) this._aimSun(); c.stage = c.stage === 'walk' ? 'walk' : 'seated';
      { // v15.74z10 止まる駅の並び（あいだの小駅を足したもの）。普通は次の小駅に止まる
        const full = rideStops(d.tr), seq = full.filter((q) => !(q.extra && q.pass));
        const cur = d.minor ? full.find((q) => q.st === '#m' + this.ctx.stIdx) : d.tr.stops[d.tr.stops.indexOf(d.next) - 1];
        const k = cur ? seq.indexOf(cur) : -1, stop = k >= 0 && seq[k + 1] ? seq[k + 1] : d.next;
        R.full = full; R.seq = seq; R.stop = stop; R.j = seq.indexOf(stop); R.prevStop = cur || null; }
      this.rw = new T.Group(); this.scene.add(this.rw);
      // v15.74y 線路の形（駅の位置からわかる大きな曲がり）と、1両ずつ曲がりにそって走る列車
      R.uDep = t.x + c.carX; R.dir = t.dirSign; R.curv = []; mkPath(R, t.dirSign); c.theta = 0;
      this._rideCurves(this.ctx.stIdx, R.stop, d.dep, 380, R.prevStop);
      { const vs = viewSide(R, R.dist0, R.dist0 + R.Dtot), cur = this._visZ(); R.vside = vs; if (vs) vs.sea = this._seaSide(R.dist0 + R.Dtot * 0.5); if (vs) { let p = 0, m = 0, k = 0; for (const f of [0.25, 0.5, 0.75]) { const D0 = demSkyRide(R, R.dist0 + R.Dtot * f); if (!D0) continue; const H = D0[0], N = H.length - 1; k++; for (let i = 0; i < N; i++) if (H[i] < 0) { if (i < N / 2) p += 2 / N; else m += 2 / N; } let mp = 0, mm = 0; for (const b of [1, 2]) for (let i = 0; i < N; i++) { const h = D0[b][i] * (b === 2 ? 1.3 : 1); if (i < N / 2) mp = Math.max(mp, h); else mm = Math.max(mm, h); } p += Math.min(1, mp / 22) * 0.5; m += Math.min(1, mm / 22) * 0.5; } if (k) { vs.r += 1.6 * p / k; vs.l += 1.6 * m / k; } } /* v15.78f86 反対側の窓に海ぞい(土地14/15)が2割以上あるか、その土地の海の向き(R.sea)が反対側だけなら、差が0.3でも海の側へ移る（大竹〜玖波で瀬戸内の反対の山側に座っていた） */ /* v15.78f63 6kmまでの山なみで海の見える向き（陸奥湾・瀬戸内など線路から220mより先の海）と、6〜45km先の高い山（羊蹄山・大山など）の見える向きも景色のよさに */ // v15.78f60 景色のよい側の窓が空いていれば、発車のときにそちらの席へ移る（乗り鉄の座り方）
        if (vs && (cur > 0 ? vs.l - vs.r : vs.r - vs.l) > ((cur > 0 ? vs.sl : vs.sr) >= 0.2 || (vs.sea && vs.sea[-cur] && !vs.sea[cur]) ? 0.3 : 0.6) && c.stage === 'seated' && !this._dragging) { const s2 = this._swapSeat(); if (s2) { c.seat.taken = false; c.seat = s2; s2.taken = true; c.wp = [{ lx: c.lx, lz: c.I.aisle || 0, h: 0.15 }, { lx: s2.x, lz: c.I.aisle || 0, h: 0.15 }, this._sitWp(s2)]; c.stage = 'toSeat'; this._toast(`👀 ${-cur * t.dirSign > 0 ? '右' : '左'}側の窓のほうが景色がよさそう。空いた席へ移ります`, 3800); } } } R.seatZ = this._visZ(); // v15.78f104b 座った窓の側（電柱は反対側に立てる）
      const night = skyFor(this.clock).night >= 0.5, kMe = Math.round(c.carX / CAR_LEN), sh = { skipTrim: kMe }, holder = new T.Group(); t.carsG = [];
      for (let i = 0; i < t.cars; i++) { const cg = buildTrain(gtr(d.tr), t.cars, night, i, sh); cg.position.set(t.x + i * CAR_LEN, 0, R.zc); holder.add(cg); t.carsG.push(cg); cg.userData.own = new Set(cg.children); } t.nightB = night; t.reb = null; t.trG = gtr(d.tr);
      t.g.remove(c.I.g); c.I.g.position.set(0, 0, 0); t.carsG[kMe].add(c.I.g);
      this.scene.remove(t.g); disposeTree(t.g); t.g = holder; this.scene.add(holder);
      t.state = 'ride';
      SE.horn(); Ambience.start('ride');
      setTimeout(() => { if (this.open && this.cine) Speech.say(`本日も、国鉄をご利用いただきまして、ありがとうございます。この列車は、${speakType(d.tr)}${shortName(d.tr) ? `、${shortName(d.tr)}` : ''}、${d.tr.dest}行きです。${R.stop ? `次は、${stationLabel(R.stop.st)}に止まります。` : ''}`); }, 4500);
      this._rideUI(true);
    }

    // 駅（または小駅）から次に止まる駅までの線路の曲がりを、走る距離に合わせて足す
    _rideCurves(fromStIdx, stop, depMin, startPad, prev) {
      const c = this.cine, R = c.R; if (!stop) return;
      const T0 = ahead(((stop.arr % 1440) + 1440) % 1440, depMin) * 60; let Dtot = Math.max(500, R.vmax * T0 * 0.92 - R.vmax * R.vmax / R.a);
      const s0 = Math.max(R.Fmax() + 20, ((this.train.x + c.carX) - R.uDep) * this.train.dirSign + startPad);
      const toK = hubAlias(fromStIdx, stop.st), rt = n05Route(fromStIdx, toK); // 本物の線路の形（なければ駅の位置からの大きな曲がり）
      // v15.74z15 本物の線路の長さがわかる区間は、その長さを走る（速さは着く時刻に合わせ、止まる所は距離で決める）
      R.segEnd = null; R.vcur = null; if (rt && rt.L > 200) { Dtot = rt.L; R.segEnd = s0 + Dtot; const k = 1 / 1.1 + 1 / (2 * R.a), T1 = Math.max(30, T0 - 20), disc = T1 * T1 - 4 * k * Dtot; R.vcur = Math.max(6, Math.min(R.vmax * 1.1, disc > 0 ? (T1 - Math.sqrt(disc)) / (2 * k) : R.vmax * 1.1)); }
      const cv = (rt && rt.L > 200 ? n05Curves(rt, Dtot) : curvesFrom(routePts(fromStIdx, toK), Dtot, 0)).map((q) => ({ a: q.a + s0, b: q.b + s0, k: q.k }));
      R.curv.push(...cv); R.dist0 = s0; R.Dtot = Dtot; { const toIdx = typeof stop.st === 'string' && stop.st.startsWith('#m') ? +stop.st.slice(2) : hubIndex(stop.st), tr = this.state.pick && this.state.pick.tr, emu = tr && (tr.car === 'shonan' || tr.car === 'limited' || tr.wire || tr.m583); (R.elecSegs = R.elecSegs || []).push({ a: s0, e: !!(emu || (stElec(fromStIdx) && toIdx >= 0 && stElec(toIdx))) }); }
      { const gp = routePts(fromStIdx, toK); if (gp && gp.length > 1) { const cum = [0]; for (let j = 1; j < gp.length; j++) cum.push(cum[j - 1] + llDist(gp[j - 1], gp[j])); (R.geo = R.geo || []).push({ s0, Dtot, pts: gp, cum }); R.via81 = (R.via81 || []).concat(viaRanges({ s0, Dtot, pts: gp, cum })); } } // v15.74z17 走っている所の緯度経度（町の密度・山なみを走りながら変える）
      { const lr = landRoute(fromStIdx, toK);
        if (lr) for (const m of lr.meta || []) { const only = TUNNEL_ONLY[m.key]; if (only && !only.test(String(this.state.pick.tr.name || ''))) for (let k = m.k0; k <= m.k1 && k < lr.length; k++) if (lr[k][7] === 1) lr[k][7] = 0; }
        this._rideSpots(s0, Dtot, R.geo && R.geo[R.geo.length - 1] && R.geo[R.geo.length - 1].s0 === s0 ? R.geo[R.geo.length - 1] : null, lr);
        (R.platX = R.platX || []).push(R.uDep + this.train.dirSign * (s0 + Dtot)); /* v15.78f27 止まる駅の位置も先に（駅前を平らにする区画が早く作られても） */ if (lr && lr.length) { const sg = { s0, Dtot, rows: WORKS.yards(lr, lr.meta), meta: lr.meta, wall: [fromStIdx >= 0 ? stationLabel('#m' + fromStIdx) : '', stationLabel(stop.st)].map((n) => n === '武田尾') }; /* wall：写真で高い擁壁がわかっている駅の前後（武田尾1983年） */ (R.landSegs = R.landSegs || []).push(sg); const NL = lr.length; // v15.74k8 本物の踏切・跨線橋を走る距離に
        for (const m of lr.meta || []) { const rd = roadEdge(m.key); if (!rd) continue; for (const q of rd.x) { const oc = m.st > 0 ? m.k0 + (q.p - m.ia) : m.k0 + (m.ia + 1 - q.p); if (oc < m.k0 || oc > m.k1 + 1) continue; (R.xings = R.xings || []).push({ s: s0 + oc / NL * Dtot, kind: q.kind, cls: q.cls }); } } for (const m of lr.meta || []) { for (const q of bldgOf(m.key)) { const off = (q.k - m.ia) * m.st; if (off < 0 || off > m.k1 - m.k0) continue; (R.blds = R.blds || []).push({ s: s0 + (m.k0 + off + 0.5) / NL * Dtot, kd: q.kd, look: (q.sd === 1) === (m.st > 0) ? -1 : 1, d: q.d, len: q.len, dep: q.dep, name: q.nm }); } } for (const m of lr.meta || []) { const hw = hwyEdge(m.key); if (!hw) continue; for (const q of hw.x) { const oc = m.st > 0 ? m.k0 + (q.p - m.ia) : m.k0 + (m.ia + 1 - q.p); if (oc < m.k0 || oc > m.k1 + 1) continue; (R.hxings = R.hxings || []).push({ s: s0 + oc / NL * Dtot, kind: 'H', cls: q.cls }); } } for (const m of lr.meta || []) { const rl = railEdge(m.key); if (!rl) continue; for (const q of rl.x) { const oc = m.st > 0 ? m.k0 + (q.p - m.ia) : m.k0 + (m.ia + 1 - q.p); if (oc < m.k0 || oc > m.k1 + 1) continue; (R.rxings = R.rxings || []).push({ s: s0 + oc / NL * Dtot, kind: q.kind, cls: q.cls }); } } if (window.JNR_SHOW) window.JNR_SHOW.attach(R, sg, lr.meta || []); } } // v15.74z11 本物の土地
      R.n05 = (R.n05 || 0) + (rt ? 1 : 0); R.realL = rt ? Math.round(rt.L) : null;
      R.turns = (R.turns || 0) + cv.length;
      // v15.74z10 通過する駅（快速・急行・特急）：ホームと駅名標を、走る距離の割合のところに置く
      if (prev && R.full) { const i0 = R.full.indexOf(prev), i1 = R.full.indexOf(stop), span = stop.arr - prev.dep;
        if (i0 >= 0 && i1 > i0 + 1 && span > 0) for (let k = i0 + 1; k < i1; k++) { const q = R.full[k]; if (!q.pass) continue; const f = (q.arr - prev.dep) / span;
          if (!(f > 0 && f < 1) || f * Dtot < 250 || (1 - f) * Dtot < 300) continue; const x = R.uDep + this.train.dirSign * (s0 + f * Dtot);
          (R.passes = R.passes || []).push({ x, name: stationLabel(q.st), prev: stationLabel(R.full[k - 1].st), next: stationLabel(R.full[k + 1].st), idx: hubIndex(q.st), done: false }); (R.platX = R.platX || []).push(x); } }
    }

    _rideTick(dt) {
      const c = this.cine, R = c.R, t = this.train, d = this.state.pick;
      if (R.vtop && R.v > R.vtop) R.v = R.vtop; // v15.78f16 車の最高速度（113系などは100km/h）をこえない
      { const sJ = ((t.x + c.carX) - R.uDep) * t.dirSign, v = R.mode === 'stopped' ? 0 : (R.v || 0), tn = R._tun = (() => { const tc = R.tunC && R.tunC[Math.floor((t.x + c.carX) / RIDE_CH)]; if (tc != null) return tc; const L = R.landSegs; if (!L || !L.length) return false; let g = L[0]; for (const q of L) if (q.s0 <= sJ) g = q; const N = g.rows.length, k = Math.max(0, Math.min(N - 1, Math.round((sJ - g.s0) / g.Dtot * N - 0.5))); return !!(g.rows[k] && g.rows[k][7] === 1); })(); if (R._jS != null && v > 1.5 && dt < 0.1 && this._ffTarget == null && Math.floor(sJ / 25) !== Math.floor(R._jS / 25)) SE.joint(v, tn ? 1.4 : 1); R._jS = sJ; Ambience.speed(v, tn); } // v15.78f110 つぎ目の音と走る音の大きさ
      R._uiT = (R._uiT || 0) + dt; if (R._uiT > 1.5) { R._uiT = 0; this._rideUI(false); } // v15.78f16 つぎの駅・見どころまでの距離をときどき書きかえる
      { const sE = ((t.x + c.carX) - R.uDep) * t.dirSign; if (R.envS == null || Math.abs(sE - R.envS) > 1200) this._rideEnv(sE); } // v15.74z17/f96 SNOW_LAT・regionを先に更新してから遠い地面・山なみを塗る
      if (this.ctx.ridges) { const sNow = (t.x - (R.uDep || 0)) * (R.dir || 1); // v15.74k7/f96 山なみを500mごとに本物の見上げ角へ（DEMが無くても遠い地面の輪は雪色に塗り直す）
        if (R._skyS == null || Math.abs(sNow - R._skyS) > 150) { const jp = R._skyS == null || Math.abs(sNow - R._skyS) > 900; R._skyS = sNow; const H = window.JNR_1981_DEM && R.landSegs ? demSkyRide(R, sNow) : null; if (H) { const LL = this._rideLL(sNow) || [SNOW_LAT, SNOW_LON]; FUJI.mask(H, R.beta, LL[0], LL[1]); for (const Hb of H) for (let i = 0; i < Hb.length; i++) if (Hb[i] < 0) Hb[i] = -20; { const fgC = this.scene.fog.color; this.ctx.ridges.forEach((e) => { e.fl = this.ctx.floor; { const h0 = H[0]; e.s0M = (i) => h0[i % 240] < 0 || h0[(i + 1) % 240] < 0 || h0[(i + 239) % 240] < 0; } e.seaM = Array.from(H[e.band], (h, i) => (H[0][i] < 0 || (e.band > 0 && (H[0][(i + 1) % 240] < 0 || H[0][(i + 239) % 240] < 0))) && h > -10 && h <= 0.15); e.seaF = () => { const fu = this.ctx.floor && this.ctx.floor.userData.nr; return [iceBox() || (fu && fu.some((q) => q[2])) ? iceTint() /* v15.78f331 凍った湖の向こうも氷 */ : seaTint(R), fgC, this.ctx.floor ? this.ctx.floor.userData.seaY || -2 : -2]; }; }); } /* v15.78f115 沖に陸のない向きの水平線は海の色に（高さ0の山なみが灰緑の壁に見えた） */ floorSea(this.ctx.floor, H[0], R, sNow); this.ctx.ridges.forEach((e) => { e.Ht = Float32Array.from(H[e.band]); e.dT = H[e.band].d || null; if (jp || !e.dC || !e.dT) e.dC = e.dT && Float32Array.from(e.dT); if (jp || !e.Hc || e.Hc.length !== e.Ht.length) { e.Hc = Float32Array.from(e.Ht); setRidge(e, e.Hc); } }); /* v15.78f309 乗りはじめは、粗い表の台地のような山なみから移らず、すぐ本物の山なみに */ this._valley(true, 0, jp); } else floorSea(this.ctx.floor, [1], R, sNow); } } // 少しずつ変える（z17 の Ht/Hc）
      const arrMin = R.stop ? ((R.stop.arr % 1440) + 1440) % 1440 : null;
      let rs = arrMin == null ? Infinity : ahead(arrMin, this.clock) * 60; if (rs > 600 * 60) rs = 0; // 遅れた時はすぐ止まる
      if (R.mode === 'stopped') {
        const depMin = ((R.stop.dep % 1440) + 1440) % 1440, w = ahead(depMin, this.clock); R.stopT = (R.stopT || 0) + dt;
        // v15.78f3 乗り鉄の感想「小駅でも停車がもっさり」：時刻表は1分きざみなので、着発が同じか1分差の駅は小駅20秒・ほか28秒で出る（待避など2分以上の停車は発車時刻まで）
        const gap = ahead(depMin, ((R.stop.arr % 1440) + 1440) % 1440), small = String(R.stop.st).startsWith('#m') || (R.stop.small), dMin = gap <= 1 ? (small ? 20 : 28) : 25, early = gap <= 1 ? 0.55 : 0.02;
        if (R.next && (w < early || w > 1000) && (R.wantGo || R.stopT > dMin) && !R.holdOpp) this._rideContinue(true); // 降りる時間はとる
      } else if (R.mode === 'brake') {
        const rem = R.brake.dist - Math.abs(t.x - R.brake.x0);
        R.v = rem > 0.05 ? Math.max(0.35, Math.sqrt(2 * R.a * rem)) : 0;
        if (rem <= 0.05) this._rideArrive();
      } else {
        const sNow = ((t.x + c.carX) - R.uDep) * t.dirSign, remD = R.segEnd != null ? R.segEnd - sNow : null;
        // v15.78f1 乗り鉄の感想「速さがずっと同じ」：カーブの手前で落とす・力行のあと惰行・遅れたら取り戻す
        R.curT = (R.curT || 0) - dt; if (R.curT <= 0) { R.curT = 0.25; let lim = 1e9; const u0 = t.x + c.carX, look = Math.max(120, R.v * R.v / 1.2 + 60);
          for (let d = 0; d <= look; d += 30) { const a = R.F(u0 + t.dirSign * d), b = R.F(u0 + t.dirSign * (d + 40)); let dp = Math.abs(b.phi - a.phi); if (dp > Math.PI) dp = Math.PI * 2 - dp; if (dp > 1e-4) { const rad = 40 / dp, vl = Math.sqrt(1.0 * rad); lim = Math.min(lim, Math.sqrt(vl * vl + 2 * 0.6 * Math.max(0, d - 20))); } }
          R.curLim = Math.max(9, lim); }
        let tgt = R.vcur || R.vmax; if (R.stop && remD != null && this._ffTarget == null) { const left = ahead(((R.stop.arr % 1440) + 1440) % 1440, this.clock) * 60 - R.v / R.a / 2 - 4; if (left > 8 && left < 3600) tgt = Math.min(R.vmax * 1.15, Math.max(tgt, remD / left)); }
        const cl = R.curLim || 1e9, pw = Math.min(cl, R.vmax * 1.2, Math.max(tgt * 1.15, tgt + 2)); // 力行はすこし上まで→惰行でゆっくり落ちる（平均は時刻表どおり）
        if (this._ffTarget != null) R.v = Math.min(R.vcur || R.vmax, R.v + dt * (R.v < 8 ? 0.9 : 0.55));
        else if (R.v > cl + 0.4) { R.v = Math.max(cl, R.v - dt * 0.55); R.coast = false; R.cbrk = true; } // カーブの手前のブレーキ
        else if (R.coast && R.v > 4) { R.cbrk = false; R.v -= dt * 0.045; if (R.v < Math.min(cl, tgt) * 0.9) R.coast = false; } // 惰行
        else { R.cbrk = false; R.v = Math.min(pw, R.v + dt * (R.v < 8 ? 0.9 : R.v < 16 ? 0.55 : 0.32)); if (R.v >= pw - 0.05 && pw >= tgt) R.coast = true; }
        const bD = R.v * R.v / (2 * R.a) + R.v * 2;
        if (R.stop && (remD != null ? remD <= bD : rs <= R.v / R.a + 2) && (this._ffTarget == null || remD != null)) { if (this._ffTarget != null) { this._ffTarget = null; this.root.querySelector('.sw-ff').classList.add('hidden'); } // ブレーキ：止まる位置に着く駅のホームを置く
          const dist = remD != null ? Math.max(1, remD) : R.v * R.v / (2 * R.a) + R.v * 2; R.mode = 'brake'; R.brake = { x0: t.x, dist };
          R.arriveX = t.x + c.carX + t.dirSign * dist;
          for (const [k, ch] of R.chunks) if (k[0] !== 'W' && k[0] !== 'T' && Math.abs(ch.x - R.arriveX) < 170) { this.rw.remove(ch.g); disposeLater(R, ch.g); R.chunks.delete(k); }
          const prevName = this._rideLastName || this.ctx.name, nx = R.seq[R.j + 1];
          const ap = arrivalPlatform(R, R.arriveX, stationLabel(R.stop.st), prevName, nx ? stationLabel(nx.st) : '', hubIndex(R.stop.st)); this.rw.add(ap); R.chunks.set(`A${R.j}`, { g: ap, x: R.arriveX });
          Speech.say(`まもなく、${stationLabel(R.stop.st)}です。${R.stop === R.seq[R.seq.length - 1] ? '終点です。' : ''}お出口は、${R.view === t.dirSign ? '右' : '左'}側です。`);
          this._toast(`🔔 まもなく ${esc(stationLabel(R.stop.st))}　${hm(arrMin)}着`, 4200);
        }
      }
      if (this._ffTarget != null && R.mode === 'run' && R.lastClock != null) { const jump = ahead(this.clock, R.lastClock) * 60 - dt; if (jump > 0 && jump < 3600) { if (R.v < (R.vcur || R.vmax)) R.v = R.vcur || R.vmax; /* v15.74z18 早送り中は巡航の速さで（発車直後に押すと遅いまま時計だけ進んで遅れていた） */ let dx = R.v * jump; if (R.segEnd != null) { const sN = ((t.x + c.carX) - R.uDep) * t.dirSign; dx = Math.min(dx, Math.max(0, R.segEnd - sN - (R.v * R.v / (2 * R.a) + R.v * 2) - 5)); } t.x += t.dirSign * dx; } } // 早送りの間も走った分だけ進む
      R.lastClock = this.clock;
      t.x += t.dirSign * R.v * dt;
      for (let i = 0; i < t.carsG.length; i++) { const f = R.F(t.x + i * CAR_LEN), cg = t.carsG[i]; cg.position.set(f.x, 0, f.z); cg.rotation.y = f.phi; }
      if (TONNERU) TONNERU.tick(c, t, R.v, CAR_LEN);
      // 継ぎ目の音（タタン、タタン）と踏切
      R.jd += R.v * dt;
      if (R.jd > 25 && R.v > 3) { R.jd -= 25; const vol = Math.min(1, R.v / 22); noise(0.05, 0.22 * vol, 650); noise(0.05, 0.2 * vol, 650, 2.4 / R.v); noise(0.05, 0.12 * vol, 650, 17.8 / R.v); noise(0.05, 0.11 * vol, 650, 20.2 / R.v); c.bump = 0.4; }
      const camX = t.x + c.carX + c.lx; // 線路にそった位置（u）
      this._spotTick(((t.x + c.carX) - R.uDep) * t.dirSign);
      this._valley(false, dt);
      if (this.ctx.ridges) for (const e of this.ctx.ridges) if (e.Ht && e.Hc) { e.tw = (e.tw || 0) + dt; if (e.tw < 0.1) continue; const k = Math.min(1, e.tw * 0.3); e.tw = 0; /* v15.78f310 山の形は少しずつ、いつも同じ速さで移る（500mごとに急に動いて止まっていた）。毎こまでなく0.1秒おきに直して軽く */ let moving = false; for (let i = 0; i < e.Ht.length; i++) { const d2 = e.Ht[i] - e.Hc[i]; e.Hc[i] += d2 * k; if (Math.abs(d2) > 0.05) moving = true; } if (e.dT && e.dC) for (let i = 0; i < e.dC.length; i++) e.dC[i] += (e.dT[i] - e.dC[i]) * k; setRidge(e, e.Hc); if (!moving) e.Ht = null; }
      for (const q of R.cross) if (!q.done && Math.abs(camX - q.x) < 90 && Math.sign(q.x - camX) === t.dirSign && R.v > 2) { q.done = true; const tp = Math.abs(q.x - camX) / R.v, n = Math.min(24, Math.ceil((tp + 3) / 0.42));
        for (let i = 0; i < n; i++) { const tt = i * 0.42, after = tt > tp, near = 1 - Math.min(1, Math.abs(tt - tp) / (tp + 1)); beep(after ? 700 : 820, 0.22, 'square', 0.006 + 0.03 * near, tt); } }
      // 景色の区画を作る・捨てる（1コマに1つまで作る）
      { const nt = skyFor(this.clock).night >= 0.5; if (R.night !== nt && !R.show) R.night = nt; } // v15.78f364 夜行で朝をむかえる・夕方から夜になる時、これから作る区画の家の窓や街灯を、いまの時刻に合わせる（乗った時刻のままで、昼も窓がともっていた）
      // v15.78f371 乗っている列車の前照灯・尾灯・窓の明かりも、いまの時刻に。1コマに1両ずつ作りかえる（車内や乗っている人は、そのまま新しい車体へ移す）
      if (t.carsG && t.trG && !R.show && t.nightB !== undefined) { if (R.night !== t.nightB) { t.nightB = R.night; t.reb = { i: 0, sh: { skipTrim: Math.round(c.carX / CAR_LEN) } }; }
        if (t.reb) { const i = t.reb.i++, old = t.carsG[i], nu = buildTrain(t.trG, t.cars, t.nightB, i, t.reb.sh); nu.position.copy(old.position); nu.rotation.copy(old.rotation); nu.visible = old.visible; nu.userData.own = new Set(nu.children); for (const o of old.children.slice()) if (!old.userData.own.has(o)) nu.add(o); old.parent.add(nu); old.parent.remove(old); disposeTree(old); t.carsG[i] = nu; if (t.reb.i >= t.cars) t.reb = null; } }
      let made = 0;
      const i0 = Math.floor((camX - 200) / RIDE_CH), i1 = Math.floor((camX + 280) / RIDE_CH);
      for (let i = t.dirSign > 0 ? i0 : i1; t.dirSign > 0 ? i <= i1 : i >= i0; i += t.dirSign) { const key = `c${i}`; if (R.chunks.has(key)) continue; if (made++ >= 1) break; const g = rideChunk(i, R); uvNear(g); this.rw.add(g); if (MIZU && SEASON === 'spring' && Q() && !LIGHT()) { MIZU.add(g, rideMats().paddyW); MIZU.add(g, rideMats().paddyB); } while (R.addG && R.addG.length) this.rw.add(R.addG.pop()); R.chunks.set(key, { g, x: i * RIDE_CH + RIDE_CH / 2 }); }
      if (R.passes) for (const q of R.passes) if (!q.done && Math.abs(q.x - camX) < 300) { q.done = true; // 通過駅のホーム
        if (R.arriveX == null || Math.abs(q.x - R.arriveX) > 200) { const ap = arrivalPlatform(R, q.x, q.name, q.prev, q.next, q.idx); this.rw.add(ap); R.chunks.set(`P${q.x.toFixed(1)}`, { g: ap, x: q.x }); this._toast(`💨 ${esc(q.name)} 通過`, 2200); } }
      for (const [k, ch] of R.chunks) if (k[0] === 'A' ? (ch.x - camX) * this.train.dirSign < -330 : Math.abs(ch.x - camX) > (k[0] === 'W' ? 480 : k[0] === 'T' ? 660 : 330)) { this.rw.remove(ch.g); disposeLater(R, ch.g); R.chunks.delete(k); } // v15.78f17 着く駅のホームはブレーキをかけた所（600m先にもなる）で置くので、前にあるうちは片づけない（新大阪などでホームが消えて草原に止まっていた）
      if (R.dq && R.dq.length) disposeTree(R.dq.shift());
      if (this._rideFun) this._rideFun(dt); // v15.78f1 すれ違う列車・踏切の灯
      if (!R.hidden && Math.abs(camX) > 520) { R.hidden = true; this._hideStation(); }
    }

    // v15.74z17 長く乗ると景色の土地がらが始めの駅のままだった（東京から乗ると熱海まで都心の高架・山なみも大月のまま）→ 走っている所で決め直す
    _seaSide(s) { const R = this.cine.R, g = (R.geo || []).filter((q) => q.s0 <= s + 1).pop(); if (!g) return null; // v15.78f86 発車の前に、その区間のまん中の海の向き（_rideEnv と同じ求め方）
      const L = g.cum[g.cum.length - 1]; if (!(L > 0)) return null; const f = Math.max(0, Math.min(1, (s - g.s0) / g.Dtot)) * L; let j = 1; while (j < g.cum.length - 1 && g.cum[j] < f) j++;
      const a = g.pts[j - 1], b = g.pts[j], u = Math.max(0, Math.min(1, (f - g.cum[j - 1]) / Math.max(1e-6, g.cum[j] - g.cum[j - 1])));
      const hd = brgOf({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }) + (this.train.dirSign > 0 ? 0 : 180); return landAt(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, hd).sea || null; }
    _rideLL(s) { const g = (this.cine.R.geo || []).filter((q) => q.s0 <= s + 1).pop(); if (!g) return null; const L = g.cum[g.cum.length - 1]; if (!(L > 0)) return null; // いま走っている所の緯度と経度（_rideEnv と同じ求め方）
      const f = Math.max(0, Math.min(1, (s - g.s0) / g.Dtot)) * L; let j = 1; while (j < g.cum.length - 1 && g.cum[j] < f) j++; const a = g.pts[j - 1], b = g.pts[j], u = Math.max(0, Math.min(1, (f - g.cum[j - 1]) / Math.max(1e-6, g.cum[j] - g.cum[j - 1]))); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
    // v15.78f287 深い谷だけ vk＝1：まわりの山なみの見上げの平均が高い所（盆地では、平野と遠い木立のある前の絵の方が自然だった）
    _valley(set, dt, jump) {
      const rs = this.ctx.ridges || [], e0 = rs.find((e) => e.band === 0 && e.m.userData.vk); if (!e0) return;
      if (set) { const Hq = e0.Ht || e0.Hc, q0 = Hq ? Array.from(Hq).reduce((a, b) => a + b, 0) / Hq.length : 0, t0 = Math.max(0, Math.min(1, (q0 - 33) / 8)); e0.vkT = t0 * t0 * (3 - 2 * t0) * Math.min(1, e0.m.userData.vl.value * 1.4); if (e0.vkN == null || jump) e0.vkN = e0.vkT; }
      if (dt) e0.vkN += Math.max(-dt * 0.4, Math.min(dt * 0.4, (e0.vkT || 0) - (e0.vkN || 0))); // 走りながら、ゆっくりうつる
      for (const e of rs) if (e.m.userData.vk) e.m.userData.vk.value = e0.vkN || 0;
      const uV = this.ctx.floor && this.ctx.floor.material.userData.uV; if (uV) { uV.v.value = this.ctx.snowSt ? 0 : e0.vkN || 0; uV.c.value = e0.m.material.color; uV.h.value = e0.m.userData.hz.value; }
    }
    _rideEnv(s) {
      const R = this.cine.R; R.envS = s; const g = (R.geo || []).filter((q) => q.s0 <= s + 1).pop(); if (!g) return;
      const L = g.cum[g.cum.length - 1]; if (!(L > 0)) return; const f = Math.max(0, Math.min(1, (s - g.s0) / g.Dtot)) * L;
      let j = 1; while (j < g.cum.length - 1 && g.cum[j] < f) j++;
      const a = g.pts[j - 1], b = g.pts[j], u = Math.max(0, Math.min(1, (f - g.cum[j - 1]) / Math.max(1e-6, g.cum[j] - g.cum[j - 1])));
      const lat = a[0] + (b[0] - a[0]) * u, lon = a[1] + (b[1] - a[1]) * u, hd = brgOf({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }) + (this.train.dirSign > 0 ? 0 : 180);
      const la = landAt(lat, lon, hd); R.urban = la.urban; R.elev = la.elev; SNOW_LAT = lat; SNOW_LON = lon; R.hilly = la.hilly; { const yk = snowNow(); if (R._yk !== yk) { R._skyS = null; this._applySky(true); } R._yk = yk; } /* v15.78f442 雪国に入った時、出た時は、遠い山もすぐ塗り直す */ for (const e of this.ctx.ridges || []) if (e.m.userData.vl) e.m.userData.vl.value = Math.max(0, Math.min(1, (la.hilly - 0.3) / 0.45)) * (1 - Math.min(1, la.urban * 1.5)); this._valley(true); R.sea = la.sea; R.region = regionOf(lat, lon); { const tm = rideMats().terr; if (tm && tm.color) tm.color.set(SEASON === 'winter' ? (snowAmt(R, 0) > 0.45 ? '#ffffff' : '#e8e2ce') : SEASON === 'autumn' ? (lat >= 41 ? '#f4d9a6' : lat >= 38.5 ? '#fcf6ea' : lat >= 36 ? '#fefaf2' : '#ffffff') : '#ffffff'); } /* v15.78f88/f95/f96 秋・冬の草の絵を季節色に */ R.envAt = [+lat.toFixed(4), +lon.toFixed(4)]; R.onsen = onsenNear(lat, lon); R.grape = grapeAt(lat, lon); R.ind = indAt(lat, lon); R.dune = duneAt(lat, lon); R.aso = lat > 32.85 && lat < 33.02 && lon > 131.025 && lon < 131.22; R.yashiki = (YASHIKI_B.find(([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d) || [])[4] || null; R.bota = BOTA_B.some(([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d); R.seto = SETO_B.some(([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d); R.tea = teaAt(lat, lon); if (matCache.seaShow) matCache.seaShow.color.set(seaHex(R)); if (matCache.seaFlat) seaMat(R);
      { const far = (this.ctx.ridges || []).find((e) => e.band === 2), dY = 31.585 - lat, dX = (130.657 - lon) * Math.cos(lat * Math.PI / 180), dk = Math.hypot(dX, dY) * 111; // v15.78f51 桜島の噴煙（鹿児島のまわり45km）
        FUJI.update(far, lat, lon, R.elev, R.beta, this._skyWx);
        if (far && dk < 45 && R.beta != null) { if (!far.plume) { const pg = new T.Group(); for (let q = 0; q < 16; q++) { const t = q / 15, m = new T.Mesh(new T.SphereGeometry(1, 9, 6), new T.MeshBasicMaterial({ color: t < 0.2 ? '#7f7a74' : t < 0.6 ? '#a8a39c' : '#c4c0ba', transparent: true, opacity: 0.42 - t * 0.22, fog: false, depthWrite: false, toneMapped: false })); m.position.set(t * t * 9 + Math.sin(q * 2.3) * (0.6 + t * 1.6), 0.8 + t * 15 + Math.cos(q * 1.7) * 0.6, Math.cos(q * 3.1) * (0.5 + t * 1.5)); const r0 = 0.9 + t * 3.2; m.scale.set(r0 * (0.8 + 0.4 * Math.abs(Math.sin(q * 5.1))), r0 * 0.7, r0 * (0.8 + 0.4 * Math.abs(Math.cos(q * 4.3)))); pg.add(m); } far.m.add(pg); far.plume = pg; }
          const bb = Math.atan2(dX, dY) * 180 / Math.PI, a = (bb - R.beta) * Math.PI / 180, Hh = far.Hc || far.H0, idx = ((Math.round((bb - R.beta) / 360 * far.N) % far.N) + far.N) % far.N, y = Hh ? Math.max(2, Hh[idx]) : 6; far.plume.position.set(Math.cos(a) * 200, y - 0.5, Math.sin(a) * 200); far.plume.scale.setScalar(Math.min(5, 36 / Math.max(6, dk))); far.plume.visible = true; }
        else if (far && far.plume) far.plume.visible = false; }
      if (R.beta0 != null && !(window.JNR_1981_DEM && demSkyRide(R, s))) (this.ctx.ridges || []).forEach((e) => { e.Ht = skyline(lat, lon, R.beta0, la.urban, e.near); if (!e.Hc) e.Hc = Float32Array.from(e.Ht); });
    }

    // v15.74z18 見せ場を区間に置く（s＝乗った所からの道のり）
    _rideSpots(s0, Dtot, geo, lr) {
      const R = this.cine.R, out = R.spots = R.spots || [], add = [];
      if (geo && geo.pts.length > 1) { const L = geo.cum[geo.cum.length - 1];
        for (const sp of RIDE_SPOTS) { let best = 2500, bs = null, hd = 0;
          for (let j = 1; j < geo.pts.length; j++) { const a = geo.pts[j - 1], b = geo.pts[j], seg = geo.cum[j] - geo.cum[j - 1]; if (!(seg > 0)) continue;
            const kx = Math.cos(a[0] * Math.PI / 180) * 111320, ky = 110540, ax = (b[1] - a[1]) * kx, ay = (b[0] - a[0]) * ky, px = (sp.at[1] - a[1]) * kx, py = (sp.at[0] - a[0]) * ky;
            const t = Math.max(0, Math.min(1, (px * ax + py * ay) / (ax * ax + ay * ay))), d = Math.hypot(px - ax * t, py - ay * t);
            if (d < best) { best = d; bs = geo.cum[j - 1] + seg * t; hd = brgOf({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }); } }
          if (bs == null || bs < 150 || bs > L - 150) continue;
          let side = 0; if (sp.look) { const rel = ((brgOf({ lat: sp.at[0], lon: sp.at[1] }, { lat: sp.look[0], lon: sp.look[1] }) - hd) % 360 + 360) % 360; side = rel < 180 ? 1 : -1; }
          let sS = s0 + bs / L * Dtot; // 駅の位置を結んだ線の上の割合なので数百mずれる→土地データの海・鉄橋・トンネルの始まりに合わせる
          if (lr && lr.length > 2) { const N = lr.length, step = Dtot / N, k0 = Math.round((sS - s0) / step), kind = /トンネル/.test(sp.name) ? 1 : /海|湾|松原|海岸/.test(sp.name + sp.text) && side ? 'sea' : /川|湖/.test(sp.name) ? 2 : 0;
            const hit = (k) => k >= 0 && k < N && (kind === 'sea' ? lr[k][7] !== 1 && (side < 0 ? [1, 2, 3] : [4, 5, 6]).some((j) => lr[k][j] === 15 || lr[k][j] === 14) : lr[k][7] === kind); // 海はトンネルの中の行を選ばない
            if (kind) { let kb = -1; for (let d = 0; d <= 18 && kb < 0; d++) { if (hit(k0 - d)) kb = k0 - d; else if (hit(k0 + d)) kb = k0 + d; }
              if (kb < 0 && kind !== 'sea') { let bl = 1; for (let k = 0; k < N;) { if (!hit(k)) { k++; continue; } let e = k; while (e + 1 < N && hit(e + 1)) e++; if (e - k + 1 > bl) { bl = e - k + 1; kb = k; } k = e + 1; } } /* 駅の並びがおかしい区間（品川〜川崎に新川崎）でも、区間でいちばん長い鉄橋・トンネルに */ if (kb >= 0) { while (kb > 0 && hit(kb - 1)) kb--; sS = s0 + kb * step - (kind === 2 ? 60 : 0); } } }
          add.push({ s: sS, name: sp.name, side, text: sp.text.replace('{side}', side > 0 ? '右手' : side < 0 ? '左手' : ''), real: true }); } }
      if (lr && lr.length > 2 && lr.meta && window.JNR_1981_MARKS) { const N = lr.length, step = Dtot / N, cand = []; // v15.74z19 地図データの沿線の目印
        for (const m of lr.meta) { const span = m.k1 - m.k0;
          for (const q of marksOf(m.key)) { if (/干潟|埋立|ふ頭|埠頭|号地/.test(q.nm)) continue; const off = (q.k - m.ia) * m.st; if (off < 0 || off > span) continue; const idx = m.k0 + off; if (idx < 0 || idx >= N) continue;
            const side = q.sd === 0 ? 0 : (q.sd === 1) === (m.st > 0) ? -1 : 1; let sS = s0 + (idx + 0.5) * step, text = markText(q, side), blen = 0;
            if (q.kd === 'r' || q.kd === 'q') { let kb = -1; for (let d = 0; d <= 4 && kb < 0; d++) { if (idx - d >= 0 && lr[idx - d][7] === 2) kb = idx - d; else if (idx + d < N && lr[idx + d][7] === 2) kb = idx + d; }
              if (kb >= 0) { let ke = kb; while (kb > 0 && lr[kb - 1][7] === 2) kb--; while (ke + 1 < N && lr[ke + 1][7] === 2) ke++; blen = (ke - kb + 1) * step; sS = s0 + kb * step - 60; if (blen >= 60 && !(R.rivers || []).some((z) => Math.abs(z.a - (s0 + kb * step)) < 50)) (R.rivers = R.rivers || []).push({ a: s0 + kb * step, b: s0 + (ke + 1) * step, w: q.d, big: q.kd === 'r' && blen >= 150 }); } // v15.74k9 川の流れ・堤防
              if (blen >= 280) text += `。鉄橋はおよそ${Math.round(blen / 10) * 10}メートル`; else if (q.d >= 150) text += `。川はばおよそ${Math.round(q.d / 10) * 10}メートル`;
              if (q.kd === 'q' && blen < 150 && q.d < 40 && !/川$/.test(q.nm)) continue; if (kb < 0 && (lr[idx][7] === 1 || q.d < 40)) continue; } // v15.78f56 鉄橋の見つからない小さな川・トンネルの中の川は案内しない（川が見えないのに「わたります」と出ていた） // 名前のある用水路などは小さすぎるものを除く
            else if (lr[idx][7] === 1) continue; // トンネルの中では見えない
            if ((q.kd === 'i' || q.kd === 'c') && (/埋立|号地|地区|ふ頭|埠頭|港$|干潟|台場/.test(q.nm) || !(() => { for (let k = Math.max(0, idx - 12); k < Math.min(N, idx + 13); k++) for (const j of side < 0 ? [1, 2, 3] : [4, 5, 6]) if (lr[k][j] === 15) return true; return false; })())) continue; // 島・岬は、その側に海が見える所だけ
            const big = (q.kd === 'r' || q.kd === 'q') ? blen >= 150 || q.d >= 40 : true, again = (q.kd === 'r' || q.kd === 'q') && (R.spots || []).concat(add).some((z) => z.name === q.nm && z.s < sS - 8000);
            if (again) text = 'ふたたび' + text;
            if ((q.kd === 's' || q.kd === 't') && /[区市]/.test(q.nm.slice(0, -2))) continue; // 「世田谷区豪徳寺」のような所の名前つき（位置があやしい）
            const pri = !big || again || (q.kd === 'k' && !KEEP.test(q.nm)) ? 0 : MARK_MAJOR[q.kd === 'q' ? 'r' : q.kd] || 0;
            cand.push({ s: sS, name: q.nm, side: pri ? side : 0, look: side, text, kd: q.kd, d: q.d, pri, minor: !pri, mark: true }); } }
        cand.sort((a, b) => b.pri - a.pri || a.d - b.d); const acc = [], all = () => add.concat(out, acc);
        for (const c of cand) { if (all().some((q) => q.name === c.name && Math.abs(q.s - c.s) < (/[rq]/.test(c.kd) ? 8000 : c.kd === 'p' ? 40000 : c.minor ? 12000 : 3000))) continue; // 手作りの見せ場（多摩川など）と同じ物は出さない
          if (all().some((q) => Math.abs(q.s - c.s) < (c.minor ? (q.minor ? 1500 : 500) : q.minor ? 300 : 900))) continue; acc.push(c); }
        for (const c of acc) add.push(c);
        R.lm3 = (R.lm3 || []).filter((q) => q.s < s0).concat(cand.filter((c) => (c.kd === 's' || c.kd === 't') ? c.d <= 160 || (c.kd === 't' && c.d <= 900 && PAGODA_RE.test(c.name || '')) : c.kd === 'k' && c.d <= 1500 && KEEP.test(c.name))); } // 3Dで置く（神社の鳥居・寺の本堂・城）
      if (lr && lr.length > 2) { const N = lr.length, step = Dtot / N, near = (s) => add.concat(out).some((q) => Math.abs(q.s - s) < 1500);
        for (let k = 0; k < N;) { const f = lr[k][7]; if (f !== 1 && f !== 2) { k++; continue; } let e = k; while (e + 1 < N && lr[e + 1][7] === f) e++; const len = (e - k + 1) * step, s = s0 + k * step;
          const tn = tunnelName(lr, k, e, f), lenT = len >= 1000 ? `およそ${(len / 1000).toFixed(1)}キロ` : `およそ${Math.round(len / 10) * 10}メートル`; // v15.74k9 トンネル・鉄橋の名前（OSM、なければ有名な長いトンネル）
          if (tn && f === 1 && len >= 300) { if (!add.concat(out).some((q) => Math.abs(q.s - s) < (len >= 1500 ? 1500 : 600) && q.name !== '長いトンネル')) add.push({ s, name: tn, side: 0, text: `${tn}に入ります。長さ${lenT}`, minor: len < 1500 }); }
          else if (tn && f === 2 && len >= 100) { if (!add.concat(out).some((q) => Math.abs(q.s - s) < 1200)) add.push({ s: s - 60, name: tn, side: 0, text: `${tn}をわたります。長さ${lenT}`, minor: len < 280 }); }
          else if ((f === 1 && len >= 1500) || (f === 2 && len >= 280)) { if (!near(s)) add.push({ s: s - (f === 2 ? 80 : 0), name: f === 1 ? '長いトンネル' : '長い鉄橋', side: 0, text: f === 1 ? `長いトンネルに入ります。およそ${(len / 1000).toFixed(1)}キロ` : `長い鉄橋をわたります。およそ${Math.round(len / 10) * 10}メートル` }); }
          k = e + 1; }
        const seaAt = (k, sd) => k < N && (sd < 0 ? [1, 2] : [4, 5]).some((j) => lr[k][j] === 15 || lr[k][j] === 14); // 左60/120・右60/120（220mまでだと運河や港も拾う）
        for (const sd of [-1, 1]) { let dry = 30; for (let k = 0; k < N; k++) { const sea = seaAt(k, sd) && seaAt(k + 1, sd) && seaAt(k + 2, sd) && [0, 1, 2].every((j) => !lr[k + j] || lr[k + j][7] !== 1); // 300m続く海（トンネルの中は数えない）
            if (sea && dry >= 30) { const s = s0 + k * step; if (!add.concat(out).some((q) => Math.abs(q.s - s) < 3000) && s > s0 + 300) add.push({ s, name: sd > 0 ? '右手の海' : '左手の海', side: sd, text: `${sd > 0 ? '右手' : '左手'}に海が見えてきます` }); }
            dry = sea ? 0 : dry + 1; } } }
      for (const q of add) out.push(Object.assign(q, { done: false })); out.sort((a, b) => a.s - b.s);
    }
    _spotTick(sNow) {
      const c = this.cine, R = c.R; if (!R.spots) return; const lead = Math.max(450, R.v * 22), rowN = landRowAt(R, sNow), inTun = !!(rowN && rowN[7] === 1);
      if (inTun && this.root) { const tt = this.root.querySelector('.sw-toast'), tx = (tt && tt.textContent) || ''; if (tt && !tt.classList.contains('hidden') && /^👀/.test(tx) && !/トンネル|わたります/.test(tx)) tt.classList.add('hidden'); } // v15.78f73 トンネルに入ったら「見えてきます」の字幕を消す
      for (const sp of R.spots) { if (sp.done) continue;
        // v15.78f1 乗り鉄の感想「案内と景色がずれる」：鉄橋・川は渡る直前（約7秒前）、トンネルは入る直前。見える物はトンネルの中や駅に止まっている間は待つ
        const cross = /わたります|に入ります/.test(sp.text || ''), ld = cross ? Math.max(110, R.v * 7) : lead;
        if (sp.s - sNow > ld) continue; const tunA = !/に入ります/.test(sp.text || '') && (() => { for (let q = sNow + 20; q < sp.s + (cross ? 0 : 120); q += 25) { const r2 = landRowAt(R, q); if (r2 && r2[7] === 1) return true; } return false; })(); /* v15.78f56 鉄橋の手前にトンネルがあれば、出てから（真っ暗な窓で「〜川をわたります」と出ていた） */ /* v15.78f73 海・山など見える物も、その先までにトンネルがあれば出てから（盛線でトンネルの中に「右手に海が見えてきます」） */ if (this._ffTarget == null && sp.s - sNow > -200 && ((R.mode === 'stopped' && sp.s - sNow > 60) || ((inTun || tunA) && !/に入ります/.test(sp.text || '')))) continue;
        sp.done = true; if (this._ffTarget != null || sp.s - sNow < -200) continue;
        if (sp.minor) { this._toast(`📍 ${esc(sp.text)}`, 4500); continue; } // v15.74z19 小さな目印（神社・寺・小川）は字幕だけ
        Speech.say(sp.text.replace(/（[^）]*）/g, '')); this._toast(`${sp.mark ? '📍' : '👀'} ${esc(sp.text)}`, 6500);
        if (sp.side && c.stage === 'seated' && !this._dragging) { const vz = Math.sign(Math.cos(this.yaw - (c.theta || 0))) || this._visZ(), own = vz === this.train.dirSign ? 1 : -1; // その側の窓へ顔を少し向ける。反対側なら向きは変えず「空いた席へ移る」を出す（v15.78f1 通路ごしに車内を向いたままになっていた）
          if (sp.side === own) { const rel = this.yaw - (c.theta || 0), fx = Math.sign(Math.sin(rel)) || this.train.dirSign; // 後ろ向きの席なら後ろ寄りのまま（ふり返って窓の柱を見ないように）
            this._spotBack = { at: this.clock + 11 / 60, drag: this._lastDrag, back: rel }; this.yawTarget = (vz > 0 ? 0.25 * fx : Math.PI - 0.25 * fx) + (c.theta || 0); this.pitch = -0.03; }
          else if (this._swapSeat()) R.swapOffer = sp; } }
      if (R.swapOffer && sNow > R.swapOffer.s + 1500) R.swapOffer = null;
    }
    // v15.74f72 「普通（宗谷線）」のような通しの線の名前を、いま走っている駅と駅の線の名前に（天北線・呉線など）
    _rideName() {
      const tr = this.state && this.state.pick && this.state.pick.tr, R = this.cine && this.cine.R, nm = (tr && tr.name) || '', m = /^(.*)（(.+)）$/.exec(nm);
      if (!m || !R || !R.stop) return nm;
      const full = R.full || tr.stops || [], hub = (q) => q && typeof q.st === 'string' && !q.st.startsWith('#m');
      const i = full.indexOf(R.stop); if (i < 0) return nm;
      let b = i; while (b < full.length && !hub(full[b])) b++;
      let a = i - 1; while (a >= 0 && !hub(full[a])) a--;
      if (a < 0 || b >= full.length) return nm;
      const ka = full[a].st, kb = full[b].st, k = ka + '|' + kb, C = this._lnCache || (this._lnCache = new Map());
      if (!C.has(k)) { const hits = []; for (const ln of window.JNR_1981_DATA.lines || []) { if (/新幹線|連絡船/.test(ln.name)) continue; let on = false; for (const sg of ln.segs || []) for (let j = 0; j + 1 < sg.length && !on; j++) if ((sg[j] === ka && sg[j + 1] === kb) || (sg[j] === kb && sg[j + 1] === ka)) on = true; if (on) hits.push(ln.name.replace(/本線$/, '線')); } C.set(k, hits); }
      const hits = C.get(k); if (!hits.length || hits.includes(m[2])) return nm; // 重なる区間（神戸〜姫路の東海道/山陽など）は列車の名前のままか、あとの線
      return `${m[1]}（${hits[hits.length - 1]}）`;
    }
    _sitWp(s, I) { I = I || this.cine.I; if (I.style !== 'long') return { lx: s.x, lz: s.z * 0.82, h: -0.25, sit: true };
      const vz = -Math.sign(s.z), st = I.stand || [], hitS = (x, z, r) => st.some((p) => Math.abs(p.x - x) < r && p.z * vz > z);
      const busy = (x) => (I.seats.some((q) => q !== s && q.taken && Math.sign(q.z) === vz && Math.abs(q.x - x) < 0.75) ? 30 : 0) + (hitS(x, -0.1, 0.72) ? 20 : 0); // 窓の前の席や立ち客がいない窓を選ぶ
      const ws = I.wins && I.wins.length ? I.wins : [s.x], wx = ws.reduce((b, x) => (Math.abs(x - s.x) + busy(x) < Math.abs(b - s.x) + busy(b) ? x : b), 1e9);
      if (busy(wx) === 0 || !(I.doors && I.doors.length)) return { lx: wx, lz: vz * 0.55, h: -0.26, sit: true }; // v15.78f85 ロングシートは向かいの窓の前（窓から0.85m、窓のまん中）にかがんで外を見る（座ったままだと通路ごしに車内ばかり、窓に寄りすぎると腰板が見えず吹き抜けに見えた）
      const fx = (this.train && this.train.dirSign) || 1, cand = [];
      for (const d of I.doors) for (const lf of [fx, -fx]) { const x = d + lf * 0.325 - fx * 0.04; cand.push({ x, pen: (lf === fx ? 0 : 1.2) + (hitS(x, 0.2, 0.65) ? 12 : 0) }); }
      const best = cand.reduce((b, q) => (Math.abs(q.x - s.x) + q.pen < Math.abs(b.x - s.x) + b.pen ? q : b), cand[0]);
      return { lx: best.x, lz: vz * 1.04, h: -0.34, sit: true }; } // v15.78f91 ラッシュで窓の前の席が全部ふさがっているときは、近くのドア窓の前に寄って外を見る（山手線の神田などで座っている人の頭が目の前に来ていた）
    _visZ() { const c = this.cine, sz = Math.sign((c.seat && c.seat.z) || c.view) || 1; return c.I.style === 'long' ? -sz : sz; } // 座った席から見る窓の側（+z/−z）
    _swapSeat() { const c = this.cine, want = -this._visZ(), sz = c.I.style === 'long' ? -want : want; let best = null, bd = 1e9;
      for (const q of c.I.seats) { if (q.taken || Math.sign(q.z) !== sz || (c.I.style !== 'long' && Math.abs(q.z) <= 1.05)) continue; const d = Math.abs(q.x - c.lx); if (d < bd) { bd = d; best = q; } } return best; }
    _nextSpot(sNow) { const R = this.cine && this.cine.R; return R && R.spots ? R.spots.find((q) => !q.done && !q.minor && q.s > sNow) : null; }

    _hideStation() {
      const keep = new Set([this.train.g, this.rw, this.ctx.lights.sun.target]);
      if (this.ctx.sky) ['dome', 'stars', 'glow'].forEach((k) => keep.add(this.ctx.sky[k]));
      (this.ctx.ridges || []).forEach(({ m }) => keep.add(m)); if (this.ctx.floor) keep.add(this.ctx.floor);
      this.scene.children.forEach((o) => { if (!keep.has(o) && !o.isLight) o.visible = false; });
      (this.people || []).forEach((q) => { q.g.visible = false; });
    }

    _rideArrive() {
      const c = this.cine, R = c.R, t = this.train, d = this.state.pick;
      R.mode = 'stopped'; R.v = 0; R.stopT = 0; c.I.doorsG.visible = false; SE.door();
      const nm = stationLabel(R.stop.st); this._rideLastName = nm;
      R.next = R.seq[R.j + 1] || null;
      setTimeout(() => { if (this.open && this.cine) Speech.say(`${nm}、${nm}です。${R.next ? '' : 'ご乗車ありがとうございました。'}`); }, 900);
      { const dM = ((R.stop.dep % 1440) + 1440) % 1440, aM = ((R.stop.arr % 1440) + 1440) % 1440, late = ahead(this.clock, aM), lateMin = late < 720 ? Math.round(late) : 0, gone = R.next && ahead(dM, this.clock) > 720; // v15.78f17 遅れて着いたときは「すぐに発車」（10:04に「10:02に発車します」と出ていた）
        this._toast(`🚉 ${esc(nm)}に着きました（${hm(aM)}着${lateMin >= 1 ? `・${lateMin}分遅れ` : ''}）。${!R.next ? '終点です' : gone ? '乗り降りがすんだら、すぐに発車します' : `${hm(dM)}に発車します`}`, 4200); }
      this._rideUI(true);
    }

    _rideContinue(auto) {
      const c = this.cine, R = c.R, d = this.state.pick;
      if (!R.next) return;
      const depMin = ((R.stop.dep % 1440) + 1440) % 1440, w = ahead(depMin, this.clock);
      if (!auto && w > 0.05 && w < 1000) { this._ffTarget = this.clock + w; this.root.querySelector('.sw-ff').classList.remove('hidden'); R.wantGo = true; this._rideUI(true); return; }
      const fromIdx = typeof R.stop.st === 'string' && R.stop.st.startsWith('#m') ? +R.stop.st.slice(2) : hubIndex(R.stop.st), depM = ((R.stop.dep % 1440) + 1440) % 1440, prevStop = R.stop;
      R.j += 1; R.stop = R.next; R.next = null; R.mode = 'run'; R.arriveX = null; R.wantGo = false; { const tt = this.root && this.root.querySelector('.sw-toast'); if (tt && /着きました/.test(tt.textContent || '')) tt.classList.add('hidden'); } // v15.78f59 発車したら「〜に着きました」を消す
      if (fromIdx >= 0) this._rideCurves(fromIdx, R.stop, depM, 250, prevStop);
      c.I.doorsG.visible = true; SE.door(); setTimeout(() => { if (this.open) SE.horn(); }, 1200);
      setTimeout(() => { if (this.open && this.cine && this.cine.R) Speech.say(`次は、${stationLabel(R.stop.st)}です。`); }, 3500);
      this._rideUI(true);
    }

    _rideUI(force) {
      const c = this.cine, R = c && c.R, bx = this.root.querySelector('.sw-act');
      if (!R && !(c && c.stage === 'walk')) return;
      let html = '';
      const sitBtn = c.stage === 'walk' ? (this._nearSeat() ? '<button data-r="sit" class="hot">💺 この席にすわる</button>' : '') : (c.stage === 'seated' ? `<button data-r="lean">${this._lean ? '🪑 座りなおす' : '🪟 窓に顔を寄せる'}</button>` : '') + '<button data-r="stand">🚶 席を立って車内を歩く</button>'; // v15.78f107 窓に顔を寄せて外を広く見る
      if (R && R.mode === 'stopped') {
        html = `<button data-r="alight" class="hot">🚶 ${esc(stationLabel(R.stop.st))}で降りる</button>${R.next ? `<button data-r="go">🚃 乗り続ける（次は${esc(stationLabel(R.next.st))}）</button>` : ''}<button data-r="map">🗺 地図の旅へ</button>`;
        if (R.wantGo) html = `<button data-r="alight" class="hot">🚶 ${esc(stationLabel(R.stop.st))}で降りる</button>`;
      } else if (R) {
        const arr = R.stop ? hm(((R.stop.arr % 1440) + 1440) % 1440) : '';
        const sN = ((this.train.x + c.carX) - R.uDep) * this.train.dirSign, sp = this._nextSpot(sN), spOK = sp && R.mode === 'run' && this._ffTarget == null && sp.s - sN > 1500 && R.segEnd != null && sp.s < R.segEnd - 600;
        const sw = R.swapOffer && c.stage === 'seated' ? `<button data-r="swap" class="hot">👀 ${R.swapOffer.side > 0 ? '右' : '左'}側の空いた席へ移る</button>` : '';
        html = `${sw}${spOK ? `<button data-r="spot" class="hot">⏩ 見どころ「${esc(sp.name)}」の手前まで</button>` : ''}${R.stop && R.mode !== 'brake' && this._ffTarget == null ? `<button data-r="ff">⏩ ${esc(stationLabel(R.stop.st))}（${arr}着）の手前まで</button>` : ''}${sitBtn}<button data-r="season" title="景色の季節を変える（これから見える所から）">${SEASON_ICON[SEASON]} ${esc(SEASON_SHORT[SEASON])}</button>`;
      } else html = sitBtn;
      const gl = this.root.querySelector('.sw-goal');
      if (R) { const tx = R.mode === 'stopped' ? `🚉 ${stationLabel(R.stop.st)}駅に停車中。降りる？ 乗り続ける？` : `🚃 ${plainName(this.state.pick.tr)} ${this.state.pick.tr.dest}行　つぎは ${R.stop ? stationLabel(R.stop.st) : '—'}${R.stop ? `（${hm(((R.stop.arr % 1440) + 1440) % 1440)}着）` : ''}${(() => { if (R.mode === 'stopped') return ''; const t = this.train, sN = ((t.x + c.carX) - R.uDep) * t.dirSign, sp = this._nextSpot(sN); return sp ? `　👀 見どころ「${sp.name}」まで${((sp.s - sN) / 1000).toFixed(1)}km` : '　ドラッグで車窓を見まわせます'; })()}`; if (gl.textContent !== tx) gl.textContent = tx; } // v15.78f16 つぎの駅・見どころの距離はボタンが変わらなくても毎回（表示が発車のときのまま残っていた）
      if (!force && bx.dataset.html === html) return;
      bx.dataset.html = html; bx.innerHTML = html;
      bx.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => this._rideDo(b.dataset.r)));
    }

    _rideDo(a) {
      const c = this.cine, R = c.R;
      if (a === 'ff' && R && R.stop) { const arr = ((R.stop.arr % 1440) + 1440) % 1440, w = ahead(arr, this.clock), lead = (R.vmax / R.a + 25) / 60; if (w > lead + 0.2 && w < 1000) { this._ffTarget = this.clock + (w - lead); this.root.querySelector('.sw-ff').classList.remove('hidden'); } }
      else if (a === 'spot' && R) { const t = this.train, sN = ((t.x + c.carX) - R.uDep) * t.dirSign, sp = this._nextSpot(sN), v = R.vcur || R.vmax; // v15.74z18 見どころの手前まで早送り
        if (sp) { const d = sp.s - sN - Math.max(450, R.v * 22) - 350; if (d > 200) { this._ffTarget = this.clock + d / v / 60; this.root.querySelector('.sw-ff').classList.remove('hidden'); } } }
      else if (a === 'swap' && R) { const s2 = this._swapSeat(); R.swapOffer = null; if (s2) { c.seat.taken = false; c.seat = s2; s2.taken = true; c.wp = [{ lx: c.lx, lz: c.I.aisle || 0, h: 0.15 }, { lx: s2.x, lz: c.I.aisle || 0, h: 0.15 }, this._sitWp(s2)]; c.stage = 'toSeat'; } }
      else if (a === 'season') { const k = SEASON_ORDER.indexOf(SEASON); setSeason(SEASON_ORDER[(k + 1) % SEASON_ORDER.length]); if (R) { for (const [k2, ch] of [...R.chunks]) { if (this.rw) this.rw.remove(ch.g); disposeTree(ch.g); R.chunks.delete(k2); } R._skyS = null; R.envS = null; if (this.train) { const sE = ((this.train.x + c.carX) - R.uDep) * this.train.dirSign; this._rideEnv(sE); floorSea(this.ctx.floor, [1], R, sE); } this._applySky(true); } this._toast(`季節：${SEASON_NAMES[SEASON]}（景色を切り替えました）`, 2600); }
      else if (a === 'lean') { this._lean = !this._lean; this._rideUI(true); }
      else if (a === 'stand') { this._lean = false; c.stage = 'walk'; c.sitting = null; c.h = 0.15; c.lz = c.I.aisle || 0; c.seat.taken = false; this.pitch = 0; }
      else if (a === 'sit') { const s = this._nearSeat(); if (s) { c.seat.taken = false; c.seat = s; s.taken = true; c.wp = [{ lx: s.x, lz: c.I.aisle || 0, h: 0.15 }, this._sitWp(s)]; c.stage = 'toSeat'; } }
      else if (a === 'alight') this._rideAlight();
      else if (a === 'go') this._rideContinue(false);
      else if (a === 'map') { const hub = R.stop.st, i = hubIndex(hub), arr = ((R.stop.arr % 1440) + 1440) % 1440; this._handoffAt(i, arr, this.state.pick.tr); return; }
      this._rideUI(true);
    }
    _nearSeat() { const c = this.cine; let best = null, bd = 0.9; for (const s of c.I.seats) { if (s.taken) continue; const dd = Math.hypot(s.x - c.lx, Math.max(0, Math.abs(s.z) - 0.5) * 0.3 + Math.abs(c.lz - (c.I.aisle || 0)) * 0.2); if (dd < bd) { bd = dd; best = s; } } return best; }

    // 走っている車内を歩く（通路だけ。ドアの前は少し広い）
    _rideWalk(dt) {
      const c = this.cine, k = this.keys; let f = 0, st = 0;
      if (k.w || k.arrowup) f += 1; if (k.s || k.arrowdown) f -= 1; if (k.a) st -= 1; if (k.d) st += 1;
      if (k.arrowleft) this.yaw += dt * 1.8; if (k.arrowright) this.yaw -= dt * 1.8;
      f += -this.stick.y; st += this.stick.x;
      if (f || st) { if (c.go) this._cancelGo(); this._wheel = 0; }
      if (this.mouseFwd) f += 1;
      if (this._wheel) { const w = this._wheel, m = Math.min(Math.abs(w), 2.2 * dt); f += Math.sign(w); this._wheel = Math.abs(w) - m < 0.01 ? 0 : w - Math.sign(w) * m; }
      let mx, mz;
      if (c.go) { // クリックした所へ（通路の中で）
        const dx = c.go.lx - c.lx, tz = Math.abs(dx) > 0.3 && !nearDoor(c.I.doors, c.lx, 0.6) ? c.I.aisle || 0 : Math.max(-1.15, Math.min(1.15, c.go.lz)), dz = tz - c.lz, dist = Math.hypot(dx, dz);
        if (dist < 0.1) { this._goArrive(); return; }
        const k = Math.min(1, dist / 0.4) / dist; mx = dx * k; mz = dz * k;
        if (!this._dragging && Math.abs(dx) > 0.3) { const want = Math.atan2(dx, 0) + (c.theta || 0); let dd = want - this.yaw; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2; this.yaw += dd * Math.min(1, dt * 2.2); }
      } else {
        if (!f && !st) return;
        const m = Math.hypot(f, st); f /= Math.max(1, m); st /= Math.max(1, m);
        const ry = this.yaw - (c.theta || 0), sy = Math.sin(ry), cy = Math.cos(ry); mx = sy * f - cy * st; mz = cy * f + sy * st;
      }
      const olx = c.lx, olz = c.lz;
      let lx = Math.max(-9.5, Math.min(9.5, c.lx + mx * 2.2 * dt));
      const wide = nearDoor(c.I.doors, lx, 0.6), az = c.I.aisle || 0, lim = wide ? 1.15 : (c.I.style === 'long' ? 0.75 : az ? 0.24 : 0.36), a0 = wide ? 0 : az;
      let lz = Math.max(a0 - lim, Math.min(a0 + lim, c.lz + mz * 2.2 * dt));
      if (!wide && Math.abs(c.lz - az) > 0.4) { lx = c.lx; }
      c.lx = lx; c.lz = lz;
      const moved = Math.hypot(lx - olx, lz - olz), vNow = dt > 1e-4 ? moved / dt : 0; this._vNow = vNow;
      if (vNow > 0.1) { this._bob += dt * 9.5 * Math.min(1.15, Math.max(0.45, vNow / 2.2)); this._walkT += moved; if (this._walkT > 1.0) { this._walkT = 0; SE.step(false); } }
      if (c.go) { this._goStuck = moved < 0.002 ? (this._goStuck || 0) + dt : 0; if (this._goStuck > 0.4) { this._goStuck = 0; this._goArrive(); } }
    }
    _goArrive() { const c = this.cine, sit = c.go && c.go.sit; this._cancelGo(); if (sit && this._nearSeat()) this._rideDo('sit'); else this._rideUI(false); } // 席をクリックしたら、そのまま座る

    _rideAlight() {
      const c = this.cine, R = c.R, d = this.state.pick, hub = R.stop.st, i = hubIndex(hub);
      if (i < 0) { this._handoffAt(i, ((R.stop.arr % 1440) + 1440) % 1440, d.tr); return; }
      const clock = this.clock, tr = d.tr;
      const f = this.root.querySelector('.sw-fade'); f.innerHTML = `<div>🚶 ${esc(stationLabel(hub))}で降ります</div>`; f.classList.remove('hidden');
      setTimeout(() => { this.close(); this.start(i, { arrive: { tr, clock } }); }, 700);
    }

    // 24hダイヤで同じ列車に乗ったまま旅を続ける（できなければ車窓の旅へ）
    _handoff() { const d = this.state.pick; this._handoffAt(this.ctx.stIdx, d.minor ? d.arr : d.dep - 0.1, d.tr); }
    _handoffAt(stIdx, minute, tr) {
      window.__swLastPick = tr ? { id: tr.id, name: tr.name, dest: tr.dest } : null;
      this.close();
      const app = window.jnrApp, lr = app && app.liveRail;
      try {
        const btn = document.getElementById('btnModeLive');
        if (lr && btn && stIdx >= 0) {
          if (app.appMode !== 'live') btn.click();
          lr.warpPlayerToMinorStation(stIdx, minute);
          lr.boardRealTrain(tr.id);
          if (lr.ridingTrainId === tr.id) return;
        }
      } catch (_e) { /* 予備ルートへ */ }
      if (app && typeof app.selectAnyStation === 'function' && stIdx >= 0) app.selectAnyStation(stIdx, false);
      const b = document.getElementById(tr.dir === 'up' ? 'btnDepartUp' : 'btnDepartDown');
      if (b && !b.classList.contains('hidden')) b.click();
    }

    _step(dt) {
      const p = this.pos, s = this.state, { L } = this.ctx;
      this._vNow = 0;
      if (this._ffTarget != null) {
        const remain = this._ffTarget - this.clock;
        this.clock += Math.min(remain, Math.max(1.5, remain / 2.5) * dt);
        if (remain <= 0.01) { this._ffTarget = null; this.root.querySelector('.sw-ff').classList.add('hidden'); }
      } else this.clock += this.timeRate * dt;
      if (this.clock >= 1440) { this.clock -= 1440; if (this._ffTarget != null) this._ffTarget -= 1440; }
      if (!this._dragging && (Math.abs(this._vyaw || 0) > 0.001 || Math.abs(this._vpitch || 0) > 0.001)) {
        this.yaw += (this._vyaw || 0) * dt;
        this.pitch = Math.max(-1.1, Math.min(1.1, this.pitch + (this._vpitch || 0) * dt));
        const dmp = Math.exp(-13 * dt); this._vyaw *= dmp; this._vpitch *= dmp;
      }
      if (this.yawTarget != null) {
        let dd = this.yawTarget - this.yaw; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2;
        this.yaw += dd * Math.min(1, dt * 4); if (Math.abs(dd) < 0.02) this.yawTarget = null;
      }
      if (this.cine) { this._cineTick(dt); return; }
      let f = 0, st = 0, turn = 0;
      const k = this.keys;
      if (k.w || k.arrowup) f += 1; if (k.s || k.arrowdown) f -= 1;
      if (k.a) st -= 1; if (k.d) st += 1;
      if (k.arrowleft) turn += 1; if (k.arrowright) turn -= 1;
      f += -this.stick.y; st += this.stick.x;
      if (f || st || turn) { if (this.goPath) this._cancelGo(); this._wheel = 0; }
      if (this.mouseFwd) f += 1;
      if (this._wheel) { const w = this._wheel, m = Math.min(Math.abs(w), 3.4 * dt); f += Math.sign(w); this._wheel = Math.abs(w) - m < 0.01 ? 0 : w - Math.sign(w) * m; }
      const running = !!(this.runMode || this._goRun || k.shift || (this.stick && this.stick.fast));
      const topSpd = running ? 5.6 : 3.4;
      const wantTurn = turn * (running ? 2.15 : 1.85);
      this._keyTurn = (this._keyTurn || 0) + (wantTurn - (this._keyTurn || 0)) * (1 - Math.exp(-14 * dt));
      if (Math.abs(this._keyTurn) > 0.002) this.yaw += this._keyTurn * dt;
      const lookFree = !this._dragging && (performance.now() - (this._lastLookDrag || 0) > 2200);
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      let dmx = 0, dmz = 0, pathMove = false;
      if (this.goPath && this.goPath.length) { // クリックした所へ歩く
        pathMove = true;
        const tgt = this.goPath[0], dx = tgt.x - p.x, dz = tgt.z - p.z, dist = Math.hypot(dx, dz), lastPt = this.goPath.length === 1;
        if (dist < 0.08) { this.goPath.shift(); if (!this.goPath.length) { const ga = this._goAct; this._cancelGo(); if (ga) this._useSpot(ga, true); } }
        else {
          this._spd = (this._spd || 0) + (topSpd - (this._spd || 0)) * (1 - Math.exp(-16 * dt));
          const slow = lastPt && dist < 0.55 ? Math.max(0.35, dist / 0.55) : 1;
          const mv = Math.min(dist, this._spd * slow * dt); dmx = dx / dist * mv; dmz = dz / dist * mv;
          this._vx = 0; this._vz = 0;
          if (lookFree) { const want = Math.atan2(dx, dz); let dd = want - this.yaw; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2; this.yaw += dd * Math.min(1, dt * 2.6); this.yawTarget = null; }
        }
      } else if (this.auto && this.route && this.route.length) {
        pathMove = true;
        const tgt = this.route[0], dx = tgt.x - p.x, dz = tgt.z - p.z, dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          this.route.shift();
          if (!this.route.length) {
            this.auto = false; this._syncAuto(); this._spd = 0;
            if (tgt.faceYaw != null) this.yawTarget = tgt.faceYaw;
            else if (tgt.goal === 'wait' && s.pick) { const e = this._myPlatform().edgeZ[s.pick.track]; this.yawTarget = e > p.z ? 0 : Math.PI; }
          }
        } else {
          this._spd = (this._spd || 0) + (topSpd - (this._spd || 0)) * (1 - Math.exp(-16 * dt));
          const mv = Math.min(dist, this._spd * dt); dmx = dx / dist * mv; dmz = dz / dist * mv;
          this._vx = 0; this._vz = 0;
          if (lookFree) { const want = Math.atan2(dx, dz); let dd = want - this.yaw; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2; this.yaw += dd * Math.min(1, dt * 4); this.pitch *= 0.95; this.yawTarget = null; }
        }
      } else {
        this._spd = 0;
        let mx = 0, mz = 0;
        if (f || st) {
          const m = Math.hypot(f, st); if (m > 1) { f /= m; st /= m; }
          mx = sy * f - cy * st; mz = cy * f + sy * st;
        }
        const tvx = mx * topSpd, tvz = mz * topSpd;
        const kAcc = 1 - Math.exp(-((f || st) ? 18 : 14) * dt);
        this._vx = (this._vx || 0) + (tvx - (this._vx || 0)) * kAcc;
        this._vz = (this._vz || 0) + (tvz - (this._vz || 0)) * kAcc;
        if (Math.hypot(this._vx, this._vz) < 0.02) { this._vx = 0; this._vz = 0; }
        dmx = this._vx * dt; dmz = this._vz * dt;
      }
      const ox = p.x, oz = p.z;
      const warnGate = () => {
        if (!this._gateWarned || performance.now() - this._gateWarned > 3000) { this._gateWarned = performance.now(); this._toast('✋ 駅員さん「きっぷを拝見します」　先にきっぷを買いましょう'); }
      };
      const tryMove = (dx, dz) => {
        const step = Math.hypot(dx, dz); if (step < 1e-5) return;
        if (!s.hasTicket && L.gate && p.z + dz > -1.65 && p.z <= -1.52 && Math.abs(p.x) < Math.max(...L.gate.lanes) + 1.5) warnGate();
        let h = floorAt(L, p.x + dx, p.z + dz, p.h, s);
        if (h != null) { p.x += dx; p.z += dz; p.h = h; return; }
        if (Math.abs(dx) > step * 0.18 && (h = floorAt(L, p.x + dx, p.z, p.h, s)) != null) { p.x += dx; p.h = h; return; }
        if (Math.abs(dz) > step * 0.18 && (h = floorAt(L, p.x, p.z + dz, p.h, s)) != null) { p.z += dz; p.h = h; return; }
        if (!s.hasTicket && L.gate && Math.abs(p.z + dz - L.gate.z) < 1.4 && Math.abs(p.x) < Math.max(...L.gate.lanes) + 1.5) warnGate();
        // 開口部へ自然にすべる（改札・出入口・階段口の角に引っかかりにくくする）
        const ux = dx / step, uz = dz / step, px = -uz, pz = ux, fwd = Math.max(0.30, step * 1.6);
        for (const off of [0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.15, -1.15]) {
          if (floorAt(L, p.x + ux * fwd + px * off, p.z + uz * fwd + pz * off, p.h, s) == null) continue;
          const sg = Math.sign(off), lat = step * 0.82 * sg;
          if ((h = floorAt(L, p.x + ux * step * 0.35 + px * lat, p.z + uz * step * 0.35 + pz * lat, p.h, s)) != null) { p.x += ux * step * 0.35 + px * lat; p.z += uz * step * 0.35 + pz * lat; p.h = h; return; }
          if ((h = floorAt(L, p.x + px * lat, p.z + pz * lat, p.h, s)) != null) { p.x += px * lat; p.z += pz * lat; p.h = h; return; }
        }
      };
      if (dmx || dmz) {
        const tot = Math.hypot(dmx, dmz), nSub = tot > 0.22 ? 2 : 1;
        for (let i = 0; i < nSub; i++) tryMove(dmx / nSub, dmz / nSub);
      }
      const moved = Math.hypot(p.x - ox, p.z - oz), vNow = dt > 1e-4 ? moved / dt : 0; this._vNow = vNow;
      if (vNow > 0.15) {
        const fastNow = vNow > 4.2;
        this._bob += dt * (fastNow ? 13.2 : 9.5) * Math.min(1.15, Math.max(0.45, vNow / (fastNow ? 5.6 : 3.4)));
        this._walkT += moved; if (this._walkT > (fastNow ? 1.55 : 1.42)) { this._walkT = 0; SE.step(fastNow); }
      }
      if (this.goPath) { this._goStuck = moved < (pathMove ? Math.max(0.4, this._spd) : topSpd) * dt * 0.2 ? (this._goStuck || 0) + dt : 0; if (this._goStuck > 0.6) { this._goStuck = 0; this._cancelGo(); } }
      if (L.gate && s.hasTicket && !s.punched && p.z > L.gate.z) {
        s.punched = true; SE.punch();
        { const si = window.JNR_STAMP_1980 && window.JNR_STAMP_1980.info(this.ctx.name); this._toast(`✂️ パチン！ 駅員さんがきっぷに鋏を入れました${si ? `<br>💮 改札脇に記念スタンプ台があります（${esc(si.lines[0])}の設置駅${si.note ? `・${esc(si.note)}` : ''}）` : ''}`, si ? 4200 : 2600); }
        this._setGoal();
      }
    }

    _loop() {
      let last = performance.now();
      const dir = new T.Vector3();
      const redMot = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
      const frame = (now) => {
        if (!this.open) return;
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
        this._step(dt);
        if (!this.open) return;
        this._trainTick(dt);
        this._stepPeople(dt);
        const p = this.pos;
        const wantAmp = redMot ? 0 : (!this.cine && this._vNow > 0.15 ? (this._vNow > 4.2 ? 0.044 : 0.034) : (this.cine && this.cine.stage === 'walk' && this._vNow > 0.1 ? 0.024 : 0));
        this._bobAmp = (this._bobAmp || 0) + (wantAmp - (this._bobAmp || 0)) * (1 - Math.exp(-12 * dt));
        const bob = Math.sin(this._bob) * this._bobAmp;
        const bob2 = bob + (this._sway || 0);
        const wantFov = !redMot && !this.cine && this._vNow > 4.2 ? 72.5 : this._lean && this.cine && this.cine.stage === 'seated' ? 76 : 70;
        if (Math.abs(this.camera.fov - wantFov) > 0.02) { this.camera.fov += (wantFov - this.camera.fov) * (1 - Math.exp(-8 * dt)); this.camera.updateProjectionMatrix(); }
        this.camera.position.set(p.x, p.h + EYE + bob2, p.z);
        { const lw = this._lean && this.cine && this.cine.stage === 'seated' ? 1 : 0; this._leanK = (this._leanK || 0) + (lw - (this._leanK || 0)) * (1 - Math.exp(-6 * dt)); if (this._leanK > 0.002) { const lk = this._leanK; this.camera.position.x += Math.sin(this.yaw) * 0.2 * lk; this.camera.position.z += Math.cos(this.yaw) * 0.2 * lk; this.camera.position.y -= 0.07 * lk; } } // v15.78f107 見ている向きへ顔を寄せる
        { const lt = this.ctx.lights, tw = this.cine && this.cine.R && this.cine.R._tun ? 1 : 0; this._tunK = (this._tunK || 0) + (tw - (this._tunK || 0)) * (1 - Math.exp(-9 * dt)); if (lt && lt.hemi.userData.base != null && (this._tunK > 0.001 || this._tunK0)) { lt.hemi.intensity = lt.hemi.userData.base * (1 - 0.82 * this._tunK); lt.sun.intensity = lt.sun.userData.base * (1 - 0.97 * this._tunK); } this._tunK0 = this._tunK > 0.001; } // v15.78f112 トンネルの中は外の光が入らず暗い（前は明るい茶色の壁だった）
        { const c2 = this.cine, rideOn = !!(c2 && c2.R && Q()); let pk = null; if (rideOn && !c2.R._tun && this._skyWx === 3) /* v15.78f153 いま見えている空がどんよりの時だけ（空がまだ青いうちに雨が降りだしていた） */ pk = SEASON === 'winter' && snowAmt(c2.R, 0) > 0.4 ? 'snow' : SEASON === 'winter' && c2.R.region !== 'south' && c2.R.region !== 'mild' ? 'snow' : 'rain'; // v15.78f108 どんよりの日は雨（雪国の冬は雪）が降る。乗っている間だけ（駅の屋根の下に降らないように）
          this._rain = pk === 'rain'; SFU.value = this._skyWx >= 3 ? 1 : this._skyWx === 2 ? 0.65 : 0; if (AME) AME.step(dt, this._rain, Q() ? this._skyWx : 0, Math.max(0, Math.min(1, (NTU.value - 0.28) / 0.32)), c2 && c2.I && c2.I.g ? c2.I.g.matrixWorld.elements : null, pk === 'snow'); if (AME) AME.glass(dt, c2 && c2.I && c2.I.g ? c2.I.g.matrixWorld.elements : null, Math.max(0, Math.min(1, (NTU.value - 0.28) / 0.32)), LIGHT());
          if (pk && (!this._px || this._px.m.parent !== this.scene)) { this._px = precip(); this.scene.add(this._px.m); } if (this._px) { this._px.set(pk); if (pk) { if (pk === 'rain') this._px.m.material.opacity = 0.78 * (0.34 + 0.66 * Math.max(0, Math.min(1, (NTU.value - 0.28) / 0.32))); /* v15.78f339 夜の雨のすじが、白い線に見えた */ const e = c2.I && c2.I.g && c2.I.g.matrixWorld.elements, zl = e ? Math.hypot(e[8], e[10]) || 1 : 1; this._px.update(dt, this.camera, this.yaw, e ? [e[8] / zl, e[10] / zl, e[12], e[14]] : null); } } }
        dir.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
        this.camera.lookAt(p.x + dir.x, p.h + EYE + bob2 + dir.y, p.z + dir.z);
        if (this.cine && this.cine.I) { const lm = this.ctx.lights.lamp; lm.position.set(p.x, 2.05, p.z); lm.intensity = (Q() ? 2.6 : 1.0) * (1 + 1.8 * (skyFor(this.clock).night || 0)); } // 車内の明かり（v15.78f173 夜は蛍光灯の車内らしく明るく）
        else this.ctx.lights.lamp.position.set(p.x, p.h + 3.0, p.z);
        if (this.cine && this.cine.R && this.ctx.ridges) { this.ctx.ridges.forEach(({ m }) => { m.position.x = p.x; m.position.z = p.z; }); const fl = this.ctx.floor, Rr = this.cine.R; if (fl) { fl.position.x = p.x; fl.position.z = p.z; fl.visible = !Rr.show; } } // 遠い山なみはいっしょに動く
        { const rideV = !!(this.cine && this.cine.R && this.cine.R.hidden), F = this.scene.fog; // v15.74z14 走っている間は遠くまで見通す（空気のかすみはゆるやかに）
          const far = rideV ? this._rain ? 950 : 1500 : 260, near = rideV ? this._rain ? 45 : 90 : 30; /* v15.78f336 雨の日は、遠くがかすむ */ if (F && (F.far !== far || F.near !== near)) { F.far = far; F.near = near; this.camera.far = rideV ? 1100 : 500; this.camera.updateProjectionMatrix(); if (this.ctx.sky) { this.ctx.sky.dome.scale.set(rideV ? 3.8 : 1, rideV ? 2.6 : 1, rideV ? 3.8 : 1); this.ctx.sky.dome.position.y = rideV ? 70 : 40; const sS = rideV ? 3.8 : 1.15; this.ctx.sky.stars.scale.setScalar(sS); this.ctx.sky.stars.position.y = 110 * sS; /* v15.78f288 星が山の手前に見えた */ const mp = this.ctx.sky.dome.material.map; if (mp) mp.repeat.x = mp.userData.rep || (rideV ? 4 : 3); this.ctx.sky.rideV = !!rideV; } /* v15.78f56 乗車中の空：雲が横に引きのばされないように */ (this.ctx.ridges || []).forEach(({ m }) => { m.scale.setScalar(rideV ? 4.2 : this.ctx.rgS || 1); m.userData.sy.value.y = m.scale.x; if (!rideV) { m.position.x = 0; m.position.z = this.ctx.rgZ || 0; } }); if (this.ctx.floor) { this.ctx.floor.scale.setScalar(rideV ? 4.2 : 1); this.ctx.floor.visible = !!rideV; } }
          if (this.cine && this.cine.R && this.cine.R.showK) this.cine.R.showK.frame(this); } // 山なみも地形(〜470m)の外へ
        if (this.ctx.sky) { this.ctx.sky.dome.position.x = p.x; this.ctx.sky.dome.position.z = p.z; this.ctx.sky.stars.position.x = p.x; this.ctx.sky.stars.position.z = p.z; }
        if (this._sunA) this._aimSun();
        if (this._sunDir && this.ctx.sky && this.ctx.sky.glow) { const gl = this.ctx.sky.glow; gl.position.copy(this.camera.position).addScaledVector(this._glowDir || this._sunDir, 220); gl.lookAt(this.camera.position); }
        if (this._sunDir) { const sn = this.ctx.lights.sun, shR = this.cine && this.cine.R ? 54 : 38, sCm = sn.shadow && sn.shadow.camera; if (sCm && sn.castShadow && sCm.right !== shR) { sCm.left = sCm.bottom = -shR; sCm.right = sCm.top = shR; sCm.updateProjectionMatrix(); } /* v15.78f445 乗っている間は、影を54mまで（陸橋の影が、斜面の途中で切れていた） */ const sx = Math.round(p.x / 4) * 4, sz = Math.round(p.z / 4) * 4; sn.target.position.set(sx, 0, sz); sn.position.set(sx + this._sunDir.x * 100, this._sunDir.y * 100, sz + this._sunDir.z * 100); }
        if (window.__swCam) { const q = window.__swCam; this.camera.position.set(q[0], q[1], q[2]); this.camera.lookAt(q[3], q[4], q[5]); } // 確かめ用（外から見る）
        const t0 = performance.now();
        if (TONNERU && (!Q() || LIGHT())) TONNERU.off(); else if (TONNERU && this.cine && this.cine.I) TONNERU.mirror(this.renderer, this.scene, this.camera, this.cine, this.cine.stage === 'seated' || !!this.cine.sitting);
        if (TAUE) TAUE.show(NTU.value > 0.55);
        if (KOI) { KOI.U.koT.value = (performance.now() / 1000) % 3600; KOI.show(NTU.value > 0.45 && !(this._px && this._px.m.visible)); }
        if (MIZU) MIZU.U.uMzN.value = Math.min(1, (1 - NTU.value) / 0.72);
        if (MIZU) { if (SEASON !== 'spring' || !Q() || LIGHT() || !this.rw || !this.cine || !this.cine.R || this.cine.R._tun) MIZU.off(); else { let tg = this.cine.I && this.cine.I.g; while (tg && tg.parent && tg.parent !== this.scene) tg = tg.parent; MIZU.mirror(this.renderer, this.scene, this.camera, [tg, this._px && this._px.m], TAUE && NTU.value > 0.55 ? TAUE.mat() : null); } }
        if (window.JNR_POST && window.JNR_POST.on) window.JNR_POST.render(this.renderer, this.scene, this.camera); else this.renderer.render(this.scene, this.camera); // v15.74z16 仕上げの画面処理
        this._perf(performance.now() - t0, dt);
        this._acc = (this._acc || 0) + dt;
        if (this._acc > 0.25) { this._acc = 0; { const out = this.pos.z < (this.ctx.L.building ? -this.ctx.L.building.d - 0.6 : -6); if (out !== this._outside) { this._outside = out; if (!this.cine) this._setGoal(); } } if (!this.cine) this._actions(); else this._rideUI(false); this._refreshBoards(false); this._applySky(false); if (!this.auto && !this.cine) this.route = this._route(); }
        this.raf = requestAnimationFrame(frame);
      };
      this.raf = requestAnimationFrame(frame);
    }

    // 重い時だけ「かるく」ボタンを光らせて知らせる（はじめから画質は下げない）
    _perf(ms, dt) {
      if (this._lhShown || LIGHT() || !Q()) return;
      this._ft = this._ft || []; this._ft.push(dt * 1000); if (this._ft.length < 90) return; this._ft.shift();
      const a = this._ft.reduce((x, y) => x + y, 0) / this._ft.length;
      if (a > (window.__SWMS || 45)) { this._lhShown = true; const b = this.root.querySelector('.sw-lite'); if (b) { b.classList.add('warn'); b.textContent = '🐢 重い時は ここで「かるく」'; setTimeout(() => this._liteBtn(), 9000); } }
    }
    _liteBtn() { const b = this.root && this.root.querySelector('.sw-lite'); if (!b) return; b.classList.remove('warn'); b.textContent = LIGHT() ? '絵：かるく' : '絵：ふつう'; }
    _setLight(on) {
      if (LIGHT() !== !!on) resendTex();
      LIGHTV = !!on; try { localStorage.setItem('jnr1981_sw_light', on ? '1' : '0'); } catch (_e) { /* なし */ }
      const r = this.renderer; r.setPixelRatio(on ? 1 : Math.min(2, window.devicePixelRatio || 1)); r.shadowMap.enabled = !on; this._resize();
      if (on) { this.scene.environment = null; } this._skyLabel = null; this._applySky(true);
      this.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); });
      this._liteBtn();
    }

    close() {
      if (!this.open) return;
      this.open = false;
      cancelAnimationFrame(this.raf);
      Ambience.stop(); Speech.stop();
      window.removeEventListener('resize', this._resize);
      window.removeEventListener('keydown', this._kd); window.removeEventListener('keyup', this._ku);
      { const pg = this.renderer.info.programs || []; if (pg.length < 260) pg.forEach((q) => { if (!q._pin) { q._pin = true; q.usedTimes++; } }); } // 組み立てたシェーダーは、使う素材がなくなっても残す（次の駅でそのまま使う）
      const keepGeo = new Set(Object.values(geoCache).concat([...boxKeys.values()], [headGeo, hairGeo])), keepMat = new Set(Object.values(matCache).concat(personM ? [personM] : []));
      const done = new Set(), inUse = new Set();
      this.scene.traverse((o) => {
        if (o.geometry && !keepGeo.has(o.geometry) && !done.has(o.geometry)) { done.add(o.geometry); o.geometry.dispose(); }
        const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        ms.forEach((m) => { if (keepMat.has(m)) { inUse.add(m); return; } if (done.has(m)) return; done.add(m); if (m.map) m.map.dispose(); m.dispose(); });
        if (o.isLight && o.shadow) o.dispose();
      });
      if (this.ctx && this.ctx.teri) { this.ctx.teri.dispose(); this.ctx.teri = null; }
      if (this._envRT) { this._envRT.dispose(); this._envRT = null; } this._pm = null; if (this._inAb) { this._inAb.abort(); this._inAb = null; }
      { const keepT = new Set(); inUse.forEach((m) => { for (const k in m) if (m[k] && m[k].isTexture) keepT.add(m[k]); }); sweepGPU(keepGeo, keepT); } // いまの駅で使った共通の素材だけ GPU に残す
      this.renderer.renderLists.dispose(); clearTimeout(keepTimer); keepTimer = setTimeout(() => { if (!this.open) dropKeep(); }, KEEP_MS);
      this.root.remove();
      this.cine = null; this.train = null; this._leave = null; this.rw = null; this._sway = 0; this._rideLastName = null;
    }
  }

  // ---------- スタイル ----------
  // 見た目（CSS）は js/station_walk3d_css.js

  window.__swKit = { rideShelter, ac, T, mat, canvasTex, stSteep, rideMats, putRoof, sign, signTex, person, ctxTube, seaNat, box, cyl, sph, staticMerge, StationWalk, landRowAt, skyFor, buildTrain, Q, carsFor, CAR_LEN, noise, beep, disposeTree, matCache, shortName, esc, RIDE_CH, lookFor, grassHex, house, tree, weed, carQ, trackFor, gdir, Speech, SE, season: () => SEASON }; // v15.78f1 車窓の遊び（すれ違い・並ぶ線路）は js/ride_fun3d.js へ分けた（PLiCy の1ファイル500KB制限）
  const walk = new StationWalk();
  window.JNR_STATION_WALK = walk;
  walk._depsFor = departuresAt;
  walk._profiles = PROFILES; walk._profileTrack = profileTrack;
  walk._k = { sora: { q: () => Q(), season: () => SEASON, at: (la, lo, min) => { SNOW_LAT = la; SNOW_LON = lo; const s = skyFor(min); return { s, S: SKY[s.label] || SKY.昼, sun: sunNow(), wx: wxNow(min) }; }, tex: skyTex, star: starTex, mix: wxMix, sea: seaHex }, person: (g, x, z, ry, o) => person(g, x, z, ry, o) /* v15.78f224 連絡船の空と海 */, T, CAR_LEN, EYE, esc, hm, ahead, el, beep, noise, SE, Speech, hubIndex, hubPath, edgeGraph, stationLabel, departuresAt, fab: () => ({ idx: fabIdx, clock: fabClock }) }; // 3D鬼ごっこ（oni_walk3d.js）と連絡船（ferry_walk3d.js）が使う部品
  window.__swDev = walk._dev = { buildTrain, lookFor, CAR_LEN, landRowAt, landRoute, edgeGraph, rideStops,
    houseDemo: (parent, xs, z, R, seed) => { srnd = seed || 5; const g = new T.Group(), M = rideMats(), pick = (a) => a[Math.floor(rnd() * a.length) % a.length]; // 確かめ用（家を並べて撮る）
      const vb = (w, h, d, x, y, z2, col, cast) => { const m = box(g, w, h, d, x, y, z2, M.vc); m.userData.col = col; m.receiveShadow = true; m.castShadow = !!cast; return m; };
      xs.forEach(([x, two, dense, tall, shop]) => house(g, vb, x, z, R, (a) => pick(a), !!tall, dense, !!shop)); staticMerge(g); parent.add(g); return g; } }; // 確かめ用（列車を外から撮る）
  walk._audit = { floorAt, SX0, SX1, BX1, DECK_H, platformOfTrack, trackFor }; // 確かめ用

  // ---------- 駅カルテに入口ボタン ----------
  const hook = () => {
    const app = window.jnrApp;
    const actions = document.querySelector('#inspectorCard .insp-actions');
    if (!app || !actions || typeof app.selectAnyStation !== 'function') { setTimeout(hook, 300); return; }
    const btn = el('button', { id: 'btnWalkStation', className: 'action-btn hidden', textContent: '🚶 駅に入って列車に乗る（3D）' });
    actions.insertBefore(btn, actions.firstChild);
    let cur = null;
    btn.addEventListener('click', () => { if (cur != null) walk.start(cur); });
    const origAny = app.selectAnyStation.bind(app);
    app.selectAnyStation = (idx, zoom) => { origAny(idx, zoom); cur = idx; btn.classList.remove('hidden'); };
    ['selectLine', 'selectTrain', 'selectStation'].forEach((m) => {
      if (typeof app[m] !== 'function') return;
      const o = app[m].bind(app);
      app[m] = (...a) => { const r = o(...a); if (app.selectedStationIdx == null) { btn.classList.add('hidden'); cur = null; } return r; };
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hook, 0)); else setTimeout(hook, 0);

  // ---------- v15.74z 地図の駅をタップ → その駅に3Dで入る（いちばん大きな入口）----------
  const fab = el('button', { id: 'swEnterFab', textContent: '' });
  fab.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:900;display:none;padding:12px 22px;border-radius:999px;border:0;background:#f59e0b;color:#111827;font-size:17px;font-weight:800;box-shadow:0 6px 18px rgba(0,0,0,.45);cursor:pointer;max-width:92vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  let fabIdx = null, fabClock = null;
  const showFab = (idx, clock) => { const A = window.JNR_1981_ALL_STATIONS; if (idx == null || idx < 0 || !A || !A.all[idx]) return; fabIdx = idx; fabClock = clock; fab.textContent = `🚶 ${A.all[idx][0]}駅に入って列車に乗る（3D）`; fab.style.display = 'block'; };
  const hideFab = () => { fab.style.display = 'none'; };
  fab.addEventListener('click', () => { if (fabIdx == null) return; hideFab(); const L = window.jnrApp && window.jnrApp.liveRail, ck = fabClock != null && L && L.active ? L.simMin : fabClock; walk.start(fabIdx, ck != null ? { clock: ck } : undefined); });
  const fabHook = () => {
    const app = window.jnrApp; if (!app || typeof app.selectAnyStation !== 'function' || !document.body) { setTimeout(fabHook, 300); return; }
    document.body.appendChild(fab);
    const o = app.selectAnyStation.bind(app); app.selectAnyStation = (idx, zoom) => { o(idx, zoom); if (!walk.open) showFab(idx, null); };
    ['selectLine', 'selectTrain'].forEach((m) => { if (typeof app[m] !== 'function') return; const f = app[m].bind(app); app[m] = (...a) => { const r = f(...a); hideFab(); return r; }; });
    const wrapLive = () => { const L = app.liveRail; if (!L || typeof L.handleMapTap !== 'function') { setTimeout(wrapLive, 500); return; }
      const h = L.handleMapTap.bind(L); L.handleMapTap = (hit) => { const r = h(hit); if (r && L.active && !L.ridingTrainId && hit && (hit.kind === 'liveHub' || hit.kind === 'allStation')) showFab(L.playerMinorIdx != null && L.minorMetaByIdx[L.playerMinorIdx] ? L.playerMinorIdx : hubIndex(L.playerHub), L.simMin); return r; }; };
    wrapLive();
    document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.app-mode-btn,[data-pickmode]')) hideFab(); }, true);
    // 最初の画面に「駅に入って乗る」を一番上に
    const grid = document.querySelector('#welcomeModal .welcome-mode-grid'), vb = document.querySelector('#welcomeModal [data-pickmode="viewer"]');
    if (grid && vb && !document.getElementById('swWelcomeWalk')) {
      const c = el('button', { id: 'swWelcomeWalk', className: 'welcome-mode-card', type: 'button' }, '<div class="wmc-head"><strong>🚶 1981年の駅に入って、列車に乗る（3D）</strong><span class="wmc-play-pill viewer">▶ 地図で駅をえらぶ</span></div><p>地図の好きな駅をタップ → 下の「駅に入って列車に乗る」。駅舎に入り、きっぷを買い、ホームで待って、来た列車に乗り、席から車窓をながめます（線路のカーブは本物の形）。</p>');
      c.style.borderColor = '#f59e0b';
      c.addEventListener('click', () => { vb.click(); setTimeout(() => { if (app.setLiveTicker) app.setLiveTicker('🚶 駅をえらぶ', '地図の駅をタップすると、下に「駅に入って列車に乗る」ボタンが出ます', 'ticker-gold'); const lb = document.querySelector('.sw-hint-banner'); if (!lb) { const b = el('div', { className: 'sw-hint-banner', textContent: '🚶 地図の好きな駅をタップしてください' }); b.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:899;padding:10px 18px;border-radius:999px;background:rgba(17,24,39,.88);color:#fde68a;font-weight:700;pointer-events:none'; document.body.appendChild(b); setTimeout(() => b.remove(), 6000); } }, 300); });
      grid.parentNode.insertBefore(c, grid.previousElementSibling || grid);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(fabHook, 0)); else setTimeout(fabHook, 0);

  // ---------- v15.74z 24hダイヤ：地図で駅をタップして立った駅に、3Dで入るボタン ----------
  const liveHook = () => {
    const pane = document.getElementById('paneLiveHome');
    if (!pane) { setTimeout(liveHook, 500); return; }
    const add = () => { const head = pane.querySelector('.lr-station-bar .lr-st-head'); if (!head || pane.querySelector('.sw-live-walk')) return;
      const L = window.jnrApp && window.jnrApp.liveRail; if (!L || L.ridingTrainId) return;
      const b = el('button', { className: 'sw-live-walk', textContent: '🚶 この駅に入る（3D）' });
      b.style.cssText = 'margin:6px 0;padding:8px 10px;width:100%;border-radius:10px;border:0;background:#f59e0b;color:#111827;font-weight:700;cursor:pointer';
      b.addEventListener('click', () => { const idx = L.playerMinorIdx != null && L.minorMetaByIdx[L.playerMinorIdx] ? L.playerMinorIdx : hubIndex(L.playerHub); if (idx >= 0) walk.start(idx, { clock: L.simMin }); });
      head.insertAdjacentElement('afterend', b); };
    new MutationObserver(add).observe(pane, { childList: true, subtree: true }); add();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(liveHook, 0)); else setTimeout(liveHook, 0);
})();
