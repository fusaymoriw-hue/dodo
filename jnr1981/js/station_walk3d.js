// 1981年 国鉄駅 一人称3Dウォーク（v14.4、v15.74x で乗ったあとも続く：車内を歩いて席に座り、車窓の景色をながめ、次の駅で降りる／乗り続ける、v15.74q で質感を喫茶店づくりのやり方で作り直し、v15.74s〜t で山なみ・雲・駅前広場・売店・駅舎の内装・ラッシュ・道床など（自己評価のくり返し）、v15.74r で人・列車・線路まわりの実在感、v15.74u で駅舎を地域・駅名ごとに変え史実の駅舎8つ、v15.74v で5つ追加、v15.74w でユーザーの写真の表から計70駅）
// いまの時刻の「1981年10月の駅」に入り、24hダイヤの本物の列車を見て、きっぷを買い、改札を抜け、
// 跨線橋を渡ってホームで待ち、その列車に乗ってそのまま24hダイヤの旅へ出る。
// 構内配置は駅の規模（大・中・小）からつくった再現。ただし PROFILES の主要14駅は1981年ごろの番線・ホームの並びを資料にもとづいて再現（推定をふくむ）。
(function () {
  'use strict';
  const T = window.THREE_JNR;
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
    step: () => noise(0.07, 0.06, 420),
    punch: () => { noise(0.04, 0.6, 5000); beep(2600, 0.04, 'square', 0.05); },
    ticket: () => { beep(880, 0.08, 'sine', 0.06); beep(1320, 0.1, 'sine', 0.06, 0.09); noise(0.25, 0.05, 2500, 0.15); },
    bell: (sec) => { const n = Math.floor((sec || 4) / 0.075); for (let i = 0; i < n; i++) beep(i % 2 ? 1900 : 2150, 0.07, 'square', 0.03, i * 0.075); },
    chime: () => { [659, 523, 587, 392].forEach((f, i) => beep(f, 0.55, 'sine', 0.06, i * 0.42)); },
    door: () => { noise(0.9, 0.25, 1800); beep(180, 0.3, 'sine', 0.05, 0.6); },
    horn: () => { beep(330, 0.6, 'sawtooth', 0.04); beep(392, 0.6, 'sawtooth', 0.03); },
    rumble: (sec) => noise(sec || 4, 0.3, 220),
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
      this.src = s;
      if (kind !== 'ride' && (night || kind === 'small')) this.timer = setInterval(() => { if (Math.random() < 0.7) for (let i = 0; i < 3; i++) beep(4100 + Math.random() * 300, 0.03, 'sine', night ? 0.02 : 0.008, i * 0.06); }, 420);
    },
    stop() { if (this.src) { try { this.src.stop(); } catch (_e) { /* ignore */ } } this.src = null; clearInterval(this.timer); },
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
  const departuresAt = (stIdx) => {
    const app = window.jnrApp, lr = app && app.liveRail, rf = lr && lr.routeFinder;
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
    R(-bw / 2 + 0.5, bw / 2 - 0.5, -bd, -1.6, 0, 'hall');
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
  const PROFILES = {
    東京: {
      conn: 'under', elevated: true,
      building: { style: 'brick', title: '東京駅', sub: '丸の内駅舎（戦災復旧の2階建て）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }, { i: [9, 10] }, { t: 11 }, { e: [12] }],
      names: { 1: '中央線（高尾方面）', 2: '中央線（高尾方面）', 3: '京浜東北線（大宮方面）', 4: '山手線 内回り（上野方面）', 5: '山手線 外回り（品川方面）', 6: '京浜東北線（大船方面）', 7: '湘南電車', 8: '湘南電車', 9: '東海道線（特急・急行列車）', 10: '東海道線（特急・急行列車）', 12: '湘南電車' },
      rule: (tr) => {
        if (/横須賀|総武|わかしお|さざなみ|しおさい|あやめ/.test(tr.name)) return null;
        if (/中央/.test(tr.name)) return [1, 2];
        if (/山手/.test(tr.name)) return tr.dir === 'up' ? 4 : 5;
        if (tr.type === 'bluetrain' || FASTT(tr)) return [9, 10];
        return [7, 8, 12];
      },
      notices: ['総武・横須賀線と房総特急は 地下5階「総武地下1〜4番線」', '東海道新幹線は 14〜19番線（八重洲側）', '11番線は回送線（ホームなし）・13番線は1980年に使用停止'],
      facts: '在来線の地上ホームは丸の内側から 1・2（中央線）／3・4、5・6（京浜東北・山手）／7・8、9・10、12（東海道線）。ホームは高架上で、改札からは高架下の通路を通って各ホームへ上がる。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。同じ種類の列車の中でどの番線を使うかは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.426〜427「主な駅のご案内」（構内図・のりば案内）', ''], ['All About「東京駅に11〜13番線が存在しないワケ」', 'https://news.allabout.co.jp/articles/o/83753/'], ['Wikipedia「東京駅」（地上ホームの変遷・丸の内駅舎）', 'https://ja.wikipedia.org/wiki/東京駅']],
    },
    上野: {
      conn: 'bridge',
      building: { style: 'stone', title: '上野駅', sub: '2代目駅舎（1932年竣工）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }, { i: [9, 10] }, { i: [11, 12] }, { i: [13, 14] }, { i: [15, 16] }, { i: [17, 18] }, { e: [19] }],
      names: { 1: '京浜東北線（大宮方面）', 2: '山手線 内回り（池袋方面）', 3: '山手線 外回り（品川方面）', 4: '京浜東北線（大船方面）', 5: '高崎・上信越線 普通列車', 6: '高崎・上信越線 普通列車', 7: '高崎・上信越線 特急・急行', 8: '高崎・上信越線 特急・急行', 9: '高崎・上信越線 普通列車', 10: '常磐線 特急（ひたち）・急行（もりおか・ときわ）', 11: '常磐線 普通・取手方面快速', 12: '常磐線 普通・取手方面快速', 13: '東北線 普通列車', 14: '東北線 特急・急行', 15: '東北線 特急・急行', 16: '東北線 特急・急行', 17: '東北線 特急・急行', 18: '東北線 普通・常磐線 特急・急行', 19: '東北線 普通・常磐線 特急・急行' },
      rule: (tr) => {
        if (/山手/.test(tr.name)) return tr.dir === 'up' ? 2 : 3;
        if (/京浜東北/.test(tr.name)) return tr.dir === 'up' ? 1 : 4;
        const fast = FASTT(tr) || tr.type === 'bluetrain';
        if (/常磐|ひたち|ときわ|もりおか|十和田|ゆうづる|みちのく|奥久慈/.test(tr.name)) return fast ? (/ひたち|ときわ|もりおか/.test(tr.name) ? 10 : [18, 19]) : [11, 12];
        if (/高崎|上越|信越|両毛|吾妻|とき|はくたか|いなほ|あさま|白山|そよかぜ|佐渡|よねやま|能登|北陸|天の川|鳥海|越前|妙高|信州|志賀|ゆけむり|草津|軽井沢|あかぎ|榛名|新潟/.test(tr.name)) return fast ? [7, 8] : [5, 6, 9];
        return fast ? [14, 15, 16, 17] : [13, 18, 19];
      },
      notices: ['1〜12番線は高架ホーム、13〜19番線は地平の頭端式ホーム（特急・急行・寝台）', '20番線は1980年5月に廃止（19番線は1983年まで）'],
      facts: '高架ホーム1〜12番線（1〜8番線は島式4面8線、9〜12番線は櫛形）と、地平の頭端式13〜19番線。長距離の特急・急行・寝台は地平ホームから発着した。',
      guess: '高架と地平の段差は再現せず、1列に並べて跨線橋でつないでいる。番線の割当は時刻表 1980年10月号の「のりば案内」どおり（列車名から線区を判定）',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.426〜427「主な駅のご案内」（構内図・のりば案内）', ''], ['Wikipedia「上野駅」（高架・地平ホーム、番線の廃止年）', 'https://ja.wikipedia.org/wiki/上野駅']],
    },
    新宿: {
      conn: 'under',
      building: { style: 'modern', title: '新宿駅', sub: '東口・新宿ステーションビル（1964年）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }, { i: [9, 10] }],
      names: { 1: '中央線', 2: '中央線', 3: '中央線列車（朝）・東京方面 快速電車', 4: '中央線（昼）・東京方面 快速電車', 5: '中央線', 6: '中央線 高尾方面 快速電車', 7: '中央・総武線 御茶ノ水・千葉方面 各駅停車', 8: '山手線 内回り（渋谷・品川方面）', 9: '山手線 外回り（池袋・上野方面）', 10: '中央・総武線 三鷹方面 各駅停車' },
      rule: (tr) => {
        if (/山手/.test(tr.name)) return tr.dir === 'up' ? 8 : 9;
        if (FASTT(tr) || tr.type === 'bluetrain') return [1, 2, 5];
        if (/中央|あずさ|アルプス/.test(tr.name)) return tr.dir === 'up' ? [3, 4] : 6;
        return [1, 2];
      },
      notices: ['ホームどうしは地下通路（中央地下道）でつながる', '1986年の埼京線開業で、番線は2つずつずれて現在の番号になった'],
      facts: '1986年より前は1〜10番線。1・2番線が中央本線の特急・急行、3〜6番線が中央線快速、7・10番線が中央・総武線、8・9番線が山手線。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。駅舎側から1番線とした並びは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.426〜427「主な駅のご案内」（構内図・のりば案内）', ''], ['Yahoo!知恵袋（埼京線開業前の新宿駅の番線）', 'https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q11251768111'], ['Wikipedia「新宿駅」（1986年の番線変更・中央地下道）', 'https://ja.wikipedia.org/wiki/新宿駅']],
    },
    名古屋: {
      conn: 'under', elevated: true,
      building: { style: 'concrete', title: '名古屋駅', sub: '3代目駅舎（1937年・地上5階）' },
      rows: [{ s: [0] }, { t: 2 }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }, { t: 9 }, { i: [10, 11] }, { i: [12, 13] }],
      names: { 0: '東海道線 上り', 3: '東海道線', 4: '東海道線', 5: '東海道線 下り', 6: '東海道線 下り', 7: '中央線', 8: '中央線', 10: '関西線', 11: '関西線', 12: '関西線', 13: '関西線' },
      rule: (tr) => {
        if (/関西|南紀|かすが|いせ|紀伊/.test(tr.name)) return [10, 11, 12, 13];
        if (/中央|しなの|きそ|ちくま/.test(tr.name)) return [7, 8];
        return tr.dir === 'up' ? [0, 3, 4] : [3, 4, 5, 6];
      },
      notices: ['1937年に高架化。ホームは高架上、改札は高架下のコンコース', '0番線は1966年に1番線の駅舎側へ増設'],
      facts: '6面12線（0・1／3・4／5・6／7・8／10・11／12・13番線）。高架化時の割当は3・4番線が東海道上り、5・6番線が東海道下り、7・8番線が中央線、10・11番線が関西線。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり（構内図に1・2番線はなく、0番線のつぎが3番線）。2・9番線を通過線としたのは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.426〜427「主な駅のご案内」（構内図・のりば案内）', ''], ['Wikipedia「名古屋駅」（高架化・4面8線・番線の割当）', 'https://ja.wikipedia.org/wiki/名古屋駅'], ['懐かしい駅の風景〜線路配線図とともに「名古屋配線図」', 'https://senrohaisenzu.cocolog-nifty.com/blog/2010/08/post-cbfc.html'], ['Yahoo!知恵袋（0番線の増設）', 'https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q11308209081']],
    },
    大阪: {
      conn: 'under', elevated: true,
      building: { style: 'concrete', title: '大阪駅', sub: '3代目駅舎（1940年）・駅前は再開発の工事中' },
      rows: [{ i: ['環状1', '環状2'] }, { i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }, { i: [9, 10] }, { e: [11] }],
      names: { 1: '山陽線（岡山・宇野・四国方面）', 2: '福知山線', 3: '山陽・九州方面', 4: '山陽・九州方面', 5: '東海道線 下り（神戸方面）', 6: '東海道線 下り（神戸方面）', 7: '東海道線 上り（京都方面）', 8: '東海道線 上り（京都方面）', 9: '東海道線 上り（特急・急行）', 10: '東海道線 上り（特急・急行）', 11: '東海道線 上り（特急・急行）', 環状1: '環状線 内回り（西九条方面）', 環状2: '環状線 外回り（京橋方面）' },
      rule: (tr) => {
        if (/環状/.test(tr.name)) return /内回り/.test(tr.name) || (!/外回り/.test(tr.name) && tr.dir === 'down') ? '環状1' : '環状2';
        if (/福知山|まつかぜ|だいせん|丹波|やくも/.test(tr.name)) return 2;
        const fast = FASTT(tr) || tr.type === 'bluetrain';
        const kyoto = /雷鳥|白鳥|日本海|つるぎ|きたぐに|立山|北陸|ちくま|比叡|銀河|しらさぎ|湖西|ゆのくに|越前/.test(tr.name);
        if (kyoto || (tr.dir === 'up' && !/山陽|鷲羽|瀬戸|あかつき|彗星|明星|なは|安芸|阿蘇|雲仙|西海|日南|はやぶさ|富士|さくら|みずほ|あさかぜ|出雲|いなば/.test(tr.name))) return fast ? [9, 10, 11] : [7, 8];
        if (fast) return /鷲羽|瀬戸|宇野|四国|いなば/.test(tr.name) ? 1 : [3, 4];
        return [5, 6];
      },
      notices: ['ホームは高架上、改札は高架下（中央口・東口・西口）', '環状線は「環状1・2番のりば」（1982年に内回り・外回りへ改称）', '駅の南側は大阪駅前の再開発で工事中'],
      facts: '環状1・2番線と1〜11番線。1番線が岡山・宇野・四国方面、2番線が福知山線、3・4番線が山陽・九州方面、5・6番線が東海道線下り、7〜11番線が東海道線上り。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。7・8番線を普通、9〜11番線を特急・急行としたのは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', ''], ['Wikipedia「大阪駅」（高架・駅舎の変遷）', 'https://ja.wikipedia.org/wiki/大阪駅']],
    },
    博多: {
      conn: 'under', elevated: true,
      building: { style: 'modern', title: '博多駅', sub: '1963年の駅ビル（博多ステーションビル）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }],
      names: { 1: '筑肥線', 2: '筑肥線', 3: '鹿児島線 上り', 4: '鹿児島線 上り', 5: '鹿児島線 上り・下り・篠栗線', 6: '鹿児島線 上り・下り・篠栗線', 7: '鹿児島線 下り', 8: '鹿児島線 下り' },
      rule: (tr) => {
        if (/筑肥/.test(tr.name)) return [1, 2];
        if (/篠栗/.test(tr.name)) return [5, 6];
        const fast = FASTT(tr) || tr.type === 'bluetrain';
        if (tr.dir === 'up') return fast ? [3, 4] : [3, 4, 5, 6];
        return fast ? [7, 8] : [5, 6, 7, 8];
      },
      notices: ['1963年に現在地へ移転し高架駅に（4面8線）', '山陽新幹線は11〜14番線（在来線ホームの東側）', '筑肥線は博多始発（1983年の地下鉄直通化まで）'],
      facts: '高架の4面8線（1〜8番線）。1・2番線が筑肥線、3・4番線が鹿児島線上り、5・6番線が鹿児島線上下と篠栗線、7・8番線が鹿児島線下り。新幹線は11〜14番線。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。特急・急行と普通の使い分けは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', ''], ['Wikipedia「博多駅」（1963年移転・4面8線）', 'https://ja.wikipedia.org/wiki/博多駅']],
    },
    札幌: {
      conn: 'bridge',
      building: { style: 'concrete', title: '札幌駅', sub: '4代目駅舎（1952年・1965年に5階建て）' },
      rows: [{ s: [1] }, { i: [2, 3] }, { i: [4, 5] }, { i: [6, 7] }, { i: [8, 9] }],
      names: { 1: '千歳線ほか（0番線は千歳線の折返し）' },
      rule: (tr) => {
        if (/千歳/.test(tr.name) && !FASTT(tr)) return 1;
        if (/札沼/.test(tr.name)) return 9;
        if (FASTT(tr)) return tr.dir === 'up' ? [4, 5] : [6, 7];
        return tr.dir === 'up' ? [2, 3] : [8, 9];
      },
      notices: ['高架化（1988年）前の地上駅。駅舎側の単式ホーム＋島式4面', '跨線橋と地下連絡道の両方があった（跨線橋は1984年に廃止）', '0番線は千歳線の折返し用'],
      facts: '駅舎側の単式ホーム1面と島式4面、0番線を含め10線。ホームへは跨線橋と地下連絡道でつながっていた。',
      guess: '各番線の路線の割当は推定',
      sources: [['Wikipedia「札幌駅」（地上駅時代の構造・跨線橋廃止年）', 'https://ja.wikipedia.org/wiki/札幌駅']],
    },
    京都: {
      conn: 'bridge',
      building: { style: 'modern', title: '京都駅', sub: '3代目駅舎（1952年）' },
      rows: [{ s: [1] }, { i: [2, 3] }, { i: [4, 5] }, { i: [6, 7] }, { e: [8] }],
      names: { 1: '東海道線 上り（山陰線は西端の山陰1・2番線）', 2: '東海道線 上り・湖西線', 3: '東海道線 各駅停車電車（向日町・高槻方面）', 4: '東海道線 下り', 5: '東海道線 下り', 6: '東海道線 下り', 7: '東海道線 下り', 8: '奈良線' },
      rule: (tr) => {
        if (/奈良線/.test(tr.name)) return 8;
        if (/山陰|嵯峨|あさしお|白兎|丹後|まつかぜ/.test(tr.name)) return 1;
        if (/湖西/.test(tr.name)) return 2;
        if (tr.dir === 'up') return [1, 2];
        return FASTT(tr) || tr.type === 'bluetrain' || /快速/.test(tr.name) ? [4, 5, 6, 7] : 3;
      },
      notices: ['1番線は駅舎側。西の端に山陰線の「山陰1・2番線」（切欠きホーム）', '8番線（奈良線）の南が新幹線ホーム（11〜14番線）', 'ホームへは西跨線橋と東通路（地下）'],
      facts: '1番線（駅舎側の単式）、2・3番線、4・5番線、6・7番線の島式、8番線（奈良線）、山陰1・2番線。1・2番線が東海道線上り（2番線は湖西線も）、3番線が向日町・高槻方面の各駅停車、4〜7番線が東海道線下り。新幹線は11〜14番線。',
      guess: '山陰1・2番線は再現せず、山陰線の列車は1番線から発車させている。4〜7番線の使い分けは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.426〜427「主な駅のご案内」（構内図・のりば案内）', '']],
    },
    青森: {
      conn: 'bridge',
      building: { style: 'modern', title: '青森駅', sub: '4代目駅舎（1959年）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }],
      names: { 1: '東北線', 2: '東北線', 3: '奥羽線', 4: '奥羽線', 5: '奥羽線', 6: '津軽線' },
      rule: (tr) => {
        if (/津軽/.test(tr.name)) return 6;
        if (/奥羽|つがる|白鳥|日本海|あけぼの|いなほ|むつ|つばさ|津軽|五能/.test(tr.name)) return [3, 4, 5];
        return [1, 2];
      },
      notices: ['ホームへは本屋跨線橋。北の桟橋跨線橋は青函連絡船の第1・第2乗船口へ', '連絡船との乗りかえ標準時分は 東北線・奥羽線・津軽線とも20分'],
      facts: '島式3面6線。1・2番線が東北線、3〜5番線が奥羽線、6番線が津軽線。駅の北に青函連絡船の岸壁と自動車航送の待合室があった。',
      guess: '番線の割当と跨線橋は時刻表 1980年10月号の構内図どおり。ホームの長さなどは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', ''], ['Wikipedia「青森駅」（駅舎・連絡船）', 'https://ja.wikipedia.org/wiki/青森駅']],
    },
    岡山: {
      conn: 'bridge',
      building: { style: 'modern', title: '岡山駅', sub: '新幹線開業（1972年）のころの駅舎' },
      rows: [{ i: [5, 6] }, { i: [7, 8] }, { i: [10, 11] }, { i: [12, 13] }, { i: [14, 15] }],
      names: { 5: '山陽線 下り', 6: '山陽線 下り', 7: '伯備線', 8: '赤穂線', 10: '宇野線', 11: '宇野線', 12: '山陽線 上り', 13: '山陽線 上り', 14: '津山線', 15: '吉備線' },
      rule: (tr) => {
        if (/伯備|やくも|伯耆|おき/.test(tr.name)) return 7;
        if (/赤穂/.test(tr.name)) return 8;
        if (/宇野|鷲羽|瀬戸/.test(tr.name)) return [10, 11];
        if (/津山|砂丘|みまさか/.test(tr.name)) return 14;
        if (/吉備/.test(tr.name)) return 15;
        return tr.dir === 'up' ? [12, 13] : [5, 6];
      },
      notices: ['新幹線ホーム（1〜4番線）は3階', '在来線は連絡跨線橋と連絡地下道でつながる', '9番線（伯備線）は8番線ホームの切欠きで、再現していない'],
      facts: '在来線は5〜15番線。5・6番線が山陽線下り、7・9番線が伯備線、8番線が赤穂線、10・11番線が宇野線、12・13番線が山陽線上り、14番線が津山線、15番線が吉備線。新幹線は1・2番線が下り、3・4番線が上り。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。ホームの組み合わせは構内図からの読み取りで、9番線は省略',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', '']],
    },
    広島: {
      conn: 'under',
      building: { style: 'modern', title: '広島駅', sub: '1965年の駅ビル（広島ステーションビル）' },
      rows: [{ s: [1] }, { i: [2, 3] }, { i: [4, 5] }, { i: [6, 7] }, { i: [8, 9] }],
      names: { 1: '山陽線 下り', 2: '山陽線 下り', 3: '山陽線 上り・下り・呉線', 4: '山陽線 上り・下り・呉線', 5: '山陽線 上り・下り・呉線', 6: '山陽線 上り・呉線', 7: '山陽線 上り・呉線・芸備線', 8: '芸備線', 9: '芸備線' },
      rule: (tr) => {
        if (/芸備|ちどり|みよし|たいしゃく/.test(tr.name)) return [8, 9];
        if (/呉|安芸/.test(tr.name)) return [3, 4, 5, 6, 7];
        return tr.dir === 'up' ? [3, 4, 5, 6, 7] : [1, 2, 3];
      },
      notices: ['新幹線ホーム（11〜14番線）は3階、在来線の北側', 'ホームへは地下自由通路・地下道と連絡跨線橋', '1番線は駅舎（南口）側の単式ホーム'],
      facts: '在来線は1〜9番線。1・2番線が山陽線下り、3〜5番線が山陽線上下と呉線、6・7番線が山陽線上りと呉線（7番線は芸備線も）、8・9番線が芸備線。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。同じ線の中での使い分けは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', '']],
    },
    小倉: {
      conn: 'under',
      building: { style: 'modern', title: '小倉駅', sub: '3代目駅舎（1958年）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }],
      names: { 1: '日豊線・日田彦山線 下り', 2: '日豊線・日田彦山線 下り', 3: '日豊線・日田彦山線 上り', 4: '日豊線・日田彦山線 上り', 5: '鹿児島線 下り・日豊線折返し', 6: '鹿児島線 下り・日豊線折返し', 7: '鹿児島線 上り・日豊線折返し', 8: '鹿児島線 上り・日豊線折返し' },
      rule: (tr) => {
        if (/日豊|日田彦山|田川|添田|にちりん|彗星|富士|日南|高千穂|ゆのか|べっぷ|くにさき|ひこさん|みどり|ぶんご|ゆふ|やまびこ/.test(tr.name)) return tr.dir === 'up' ? [3, 4] : [1, 2];
        return tr.dir === 'up' ? [7, 8] : [5, 6];
      },
      notices: ['新幹線ホーム（11〜14番線）は3階、在来線の北側', 'ホームどうしは3本の連絡通路でつながる'],
      facts: '在来線は4面8線。1・2番線が日豊線・日田彦山線下り、3・4番線が同上り、5・6番線が鹿児島線下り、7・8番線が鹿児島線上り（5〜8番線は日豊線の折返しも）。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。ホームの組み合わせは構内図からの読み取り',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', '']],
    },
    仙台: {
      conn: 'bridge',
      building: { style: 'modern', title: '仙台駅', sub: '4代目駅舎（1977年）・2階に橋上コンコース' },
      rows: [{ s: [1] }, { i: [2, 3] }, { i: [4, 5] }, { i: [6, 7] }],
      names: { 1: '東北線 下り', 2: '東北線 下り・上り・常磐線 上り', 3: '東北線 下り・上り・常磐線 上り', 4: '東北線 上り', 5: '東北線 下り・上り・常磐線 上り・仙山線 上り', 6: '東北線 下り・上り・仙山線', 7: '東北線 下り・上り・仙山線' },
      rule: (tr) => {
        if (/仙石/.test(tr.name)) return null;
        if (/仙山|あおば|仙山/.test(tr.name)) return [5, 6, 7];
        if (/常磐|ひたち|ゆうづる|ときわ/.test(tr.name)) return [2, 3, 5];
        return tr.dir === 'up' ? [2, 3, 4, 5] : [1, 2, 3];
      },
      notices: ['ホームへは2階の連絡跨線橋（中央口・コンコース）から', '仙石線は駅の北東の別ホーム（このウォークでは扱わない）', '東北新幹線は1982年開業で、1981年はまだ工事中'],
      facts: '駅舎側の単式ホーム（1番線）と島式3面（2〜7番線）。1番線が東北線下り、2・3番線が東北線上下と常磐線上り、4番線が東北線上り、5番線は仙山線上りも、6・7番線が東北線上下と仙山線。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。同じ線の中での使い分けは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', '']],
    },
    函館: {
      conn: 'bridge',
      building: { style: 'concrete', title: '函館駅', sub: '3代目駅舎（1942年）' },
      rows: [{ s: [0] }, { i: [1, 2] }, { i: [3, 4] }],
      names: { 0: '江差線', 1: '函館線 普通列車', 2: '函館線 普通列車', 3: '函館線 特急・急行列車', 4: '函館線 特急・急行列車' },
      rule: (tr) => {
        if (/江差|松前/.test(tr.name)) return 0;
        return FASTT(tr) || tr.type === 'bluetrain' ? [3, 4] : [1, 2];
      },
      notices: ['ホームから乗船通路を通って青函連絡船の第1・第2乗船口へ', '連絡船との乗りかえ標準時分は 函館線・江差線とも20分'],
      facts: '0番線が江差線、1・2番線が函館線の普通列車、3・4番線が函館線の特急・急行。ホームの先は連絡船の乗船通路につながっていた。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。0番線を駅舎側の単式ホームとしたのは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', '']],
    },
  };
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
    R(-bw / 2 + 0.5, bw / 2 - 0.5, -bd, -1.6, 0, 'hall');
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
      const h = typeof r.h === 'function' ? r.h(x, z) : r.h;
      if (Math.abs(h - curH) > STEP) continue;
      if (L.conn === 'under' && r.tag === 'stair' && h < curH + 0.01) return h; // 地下通路へは階段を優先して下りる
      if (best === null || h > best) best = h; // 段差の範囲内なら高い方へ（階段をのぼれる）
    }
    return best;
  };
  const platformOfTrack = (L, no) => L.platforms.find((p) => p.tracks.includes(no));
  const trackFor = (L, tr) => {
    if (L.profile) return profileTrack(L.profile, tr);
    const fast = tr.type === 'ltd' || tr.type === 'exp' || tr.type === 'bluetrain' || tr.type === 'rapid';
    if (L.type === 'small') return 1;
    if (L.type === 'medium') return tr.dir === 'up' ? 1 : (fast ? 3 : 2);
    if (tr.dir === 'up') return fast ? 2 : 1;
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
  const PAINT = {
    rice(g, w, h, b) { srnd = 3131; g.fillStyle = shade(b, 0.3); g.fillRect(0, 0, w, h); const R8 = 8, bh = h / R8; // v15.74k4 稲の列（株の縦すじと穂）
      for (let r = 0; r < R8; r++) { const yc = (r + 0.5) * bh; g.fillStyle = shade(b, 0.7); g.fillRect(0, yc - bh * 0.3, w, bh * 0.6);
        for (let i = 0; i < 130; i++) { const x = rnd() * w, y = yc + (rnd() - 0.5) * bh * 0.7, L = 3 + rnd() * 6; g.strokeStyle = shade(b, 0.55 + rnd() * 0.6); g.lineWidth = 1 + rnd(); g.beginPath(); for (const ox of [0, -w, w]) { g.moveTo(x + ox, y + L / 2); g.lineTo(x + ox + (rnd() - 0.5) * 3, y - L / 2); } g.stroke(); }
        for (let i = 0; i < 40; i++) { const x = rnd() * w, y = yc + (rnd() - 0.5) * bh * 0.6; g.fillStyle = shade(b, 1.1 + rnd() * 0.2); g.fillRect(x, y, 2, 2); } } },
    stubble(g, w, h, b) { srnd = 4747; g.fillStyle = shade(b, 0.62); g.fillRect(0, 0, w, h); blotch(g, w, h, 14, [shade(b, 0.45), shade(b, 0.85)], 0.1, 0.22, 10, 40); const R8 = 8, bh = h / R8; // 刈り取った後の株と散らばるわら
      for (let r = 0; r < R8; r++) { const yc = (r + 0.5) * bh; for (let k = 0; k < 16; k++) { const xc = (k + 0.5) * w / 16 + (rnd() - 0.5) * 3; g.strokeStyle = shade(b, 0.95 + rnd() * 0.2); g.lineWidth = 1.2; g.beginPath(); for (let q = 0; q < 6; q++) { const x = xc + (rnd() - 0.5) * 5; g.moveTo(x, yc + 2); g.lineTo(x + (rnd() - 0.5) * 2, yc - 3 - rnd() * 2); } g.stroke(); } }
      g.globalAlpha = 0.55; for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 3.14, L = 4 + rnd() * 10; g.strokeStyle = shade(b, 1.15 + rnd() * 0.15); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } g.globalAlpha = 1; },
    concrete(g, w, h, b) { g.fillStyle = b; g.fillRect(0, 0, w, h); specks(g, w, h, w * h / 10, ['#000', '#fff', shade(b, 0.7)], 0.03, 0.12, 1, 3); blotch(g, w, h, 26, [shade(b, 0.75), shade(b, 1.12)], 0.04, 0.1, 20, 90);
      g.strokeStyle = shade(b, 0.55); g.globalAlpha = 0.6; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); g.globalAlpha = 1; },
    slab(g, w, h, b) { PAINT.concrete(g, w, h, b); g.strokeStyle = shade(b, 0.5); g.lineWidth = 3; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.globalAlpha = 1; blotch(g, w, h, 6, ['#3a3226'], 0.05, 0.1, 6, 26); },
    ballast(g, w, h, b) { g.fillStyle = shade(b, 0.8); g.fillRect(0, 0, w, h); for (let i = 0; i < w * h / 40; i++) { const x = rnd() * w, y = rnd() * h, r = 2 + rnd() * 4; const k = 0.6 + rnd() * 0.8; g.fillStyle = shade(rnd() < 0.3 ? '#8a6a4a' : '#8a8580', k); g.beginPath(); g.moveTo(x - r, y); g.lineTo(x - r * 0.3, y - r * 0.8); g.lineTo(x + r, y - r * 0.2); g.lineTo(x + r * 0.5, y + r * 0.8); g.closePath(); g.fill(); }
      blotch(g, w, h, 10, ['#3a2a1a'], 0.12, 0.25, 10, 50); },
    wood(g, w, h, b) { g.fillStyle = b; g.fillRect(0, 0, w, h); const dk = shade(b, 0.45); for (let i = 0; i < 700; i++) { const y = rnd() * h, l = 40 + rnd() * 260, x = rnd() * w; g.strokeStyle = rnd() < 0.55 ? dk : shade(b, 1.4); g.globalAlpha = 0.04 + rnd() * 0.08; g.lineWidth = 0.6 + rnd() * 1.6; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y + (rnd() - 0.5) * 6, x + l * 0.6, y + (rnd() - 0.5) * 6, x + l, y + (rnd() - 0.5) * 4); g.stroke(); }
      for (let i = 0; i < 4; i++) { const x = rnd() * w, y = rnd() * h; g.strokeStyle = dk; g.globalAlpha = 0.12; for (let r = 3; r < 22; r += 4) { g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r * 2.2, r * 0.5, 0, 0, 7); g.stroke(); } } g.globalAlpha = 1; },
    siding(g, w, h, b) { PAINT.wood(g, w, h, shade(b, 0.78)); specks(g, w, h, w * h / 12, ['#000', '#d8c8b0'], 0.03, 0.1, 1, 2); const n = 8, s = h / n; for (let i = 0; i < n; i++) { const y = i * s; const gr = g.createLinearGradient(0, y, 0, y + s); gr.addColorStop(0, 'rgba(0,0,0,.42)'); gr.addColorStop(0.18, 'rgba(0,0,0,.06)'); gr.addColorStop(0.85, 'rgba(255,240,210,.08)'); gr.addColorStop(1, 'rgba(255,240,210,.14)'); g.fillStyle = gr; g.fillRect(0, y, w, s); }
      blotch(g, w, h, 12, ['#1a0e06'], 0.05, 0.12, 20, 70); },
    brick(g, w, h, b) { g.fillStyle = '#cbbfae'; g.fillRect(0, 0, w, h); const rows = 16, bh = h / rows, bw = w / 4; for (let r = 0; r < rows; r++) for (let c = -1; c < 5; c++) { const x = c * bw + (r % 2 ? bw / 2 : 0); g.fillStyle = shade(b, 0.75 + rnd() * 0.45); g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3); }
      specks(g, w, h, w * h / 14, ['#000', '#fff'], 0.03, 0.08, 1, 2); blotch(g, w, h, 14, ['#2a1408', '#fff4e0'], 0.04, 0.08, 20, 60); },
    stucco(g, w, h, b) { g.fillStyle = b; g.fillRect(0, 0, w, h); specks(g, w, h, w * h / 6, ['#000', '#fff'], 0.02, 0.07, 1, 3); blotch(g, w, h, 30, [shade(b, 0.8), shade(b, 1.08)], 0.04, 0.09, 16, 80);
      for (let i = 0; i < 6; i++) { const x = rnd() * w; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,30,20,.0)'); gr.addColorStop(1, 'rgba(40,30,20,.10)'); g.fillStyle = gr; g.fillRect(x, 0, 6 + rnd() * 18, h); } },
    asphalt(g, w, h, b) { g.fillStyle = shade(b, 0.78); g.fillRect(0, 0, w, h); specks(g, w, h, w * h / 3, ['#000', '#fff', '#8a8a8a'], 0.05, 0.18, 1, 2.2); blotch(g, w, h, 20, ['#1e1e1e', '#d0d0d0'], 0.04, 0.09, 20, 110);
      g.strokeStyle = '#222'; g.globalAlpha = 0.25; g.lineWidth = 1.2; for (let i = 0; i < 4; i++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (rnd() - 0.5) * 50; y += (rnd() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; },
    grass(g, w, h, b) { g.fillStyle = b; g.fillRect(0, 0, w, h); blotch(g, w, h, 40, ['#7a6a48', shade(b, 0.7), shade(b, 1.2)], 0.12, 0.3, 14, 70); for (let i = 0; i < w * h / 5; i++) { g.globalAlpha = 0.1 + rnd() * 0.25; g.strokeStyle = shade(b, 0.55 + rnd() * 0.9); const x = rnd() * w, y = rnd() * h; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 2 - rnd() * 5); g.stroke(); } g.globalAlpha = 1; },
    corrugated(g, w, h, b) { for (let x = 0; x < w; x++) { const k = 0.78 + 0.28 * Math.sin((x / w) * Math.PI * 2 * 16); g.fillStyle = shade(b, k); g.fillRect(x, 0, 1, h); } blotch(g, w, h, 14, ['#6b3a1a', '#000'], 0.06, 0.16, 8, 40); },
    kawara(g, w, h, b) { g.fillStyle = shade(b, 0.7); g.fillRect(0, 0, w, h); const n = 8, s = w / n; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const gr = g.createLinearGradient(c * s, 0, c * s + s, 0); gr.addColorStop(0, shade(b, 0.7)); gr.addColorStop(0.5, shade(b, 1.25 + rnd() * 0.1)); gr.addColorStop(1, shade(b, 0.6)); g.fillStyle = gr; g.fillRect(c * s + 1, r * s + 2, s - 2, s - 3); } },
    tile(g, w, h, b) { g.fillStyle = shade(b, 0.7); g.fillRect(0, 0, w, h); const n = 8, s = w / n; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { g.fillStyle = shade(b, 0.95 + rnd() * 0.1); g.fillRect(c * s + 1.5, r * s + 1.5, s - 3, s - 3); } blotch(g, w, h, 8, ['#5a4a3a'], 0.04, 0.08, 20, 60); },
    terrazzo(g, w, h, b) { g.fillStyle = b; g.fillRect(0, 0, w, h); specks(g, w, h, w * h / 8, ['#3a3a3a', '#f4f0e8', '#8a6a5a', '#5a6a6a'], 0.25, 0.6, 1.5, 4); g.strokeStyle = '#6a6458'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); },
    steps(g, w, h, b) { PAINT.concrete(g, w, h, b); g.fillStyle = '#4a4036'; for (let y = 0; y < h; y += h / 8) g.fillRect(0, y, w, 3); },
    cloth(g, w, h, b) { g.fillStyle = b; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.globalAlpha = 0.06; g.fillStyle = y % 4 ? '#000' : '#fff'; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 3) { g.globalAlpha = 0.04; g.fillStyle = '#000'; g.fillRect(x, 0, 1, h); } g.globalAlpha = 1; blotch(g, w, h, 10, [shade(b, 0.8), shade(b, 1.15)], 0.05, 0.1, 10, 50); },
    oilbed(g, w, h, b) { PAINT.ballast(g, w, h, b); g.fillStyle = '#120c06'; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.08 + rnd() * 0.15; g.beginPath(); g.ellipse(rnd() * w, h / 2 + (rnd() - 0.5) * h * 0.5, 20 + rnd() * 60, 8 + rnd() * 20, 0, 0, 7); g.fill(); } g.globalAlpha = 1; },
    painted(g, w, h, b) { g.fillStyle = b; g.fillRect(0, 0, w, h); blotch(g, w, h, 18, [shade(b, 0.8), '#6b3a1a'], 0.05, 0.12, 6, 30); specks(g, w, h, w * h / 20, ['#000', '#fff'], 0.02, 0.06, 1, 2); },
    canopy(g, w, h, b) { g.fillStyle = shade(b, 0.42); g.fillRect(0, 0, w, h); // v15.74z13 森を上から見たこずえ（灰色、頂点の色をかける）
      for (let i = 0; i < 420; i++) { const x = rnd() * w, y = rnd() * h, r = 7 + rnd() * 13, k = 0.75 + rnd() * 0.5;
        for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const cx2 = x + ox, cy2 = y + oy; if (cx2 < -r || cx2 > w + r || cy2 < -r || cy2 > h + r) continue;
          const gr = g.createRadialGradient(cx2 - r * 0.3, cy2 - r * 0.35, r * 0.1, cx2, cy2, r); gr.addColorStop(0, shade(b, 1.12 * k)); gr.addColorStop(0.6, shade(b, 0.8 * k)); gr.addColorStop(1, shade(b, 0.45)); g.fillStyle = gr; g.beginPath(); g.arc(cx2, cy2, r, 0, 7); g.fill(); } } },
  };
  // 色 → 素材（[絵, 1枚の大きさm, つや(roughness), 金属]）。ここにない色はふつうの塗り
  const SURF = {
    '#b8b2a7': ['slab', 3, 0.92], '#6b6255': ['ballast', 1.6, 1], '#5b4636': ['wood', 2, 0.9], '#57534e': [null, 0, 0.55, 0.6],
    '#6f7f50': ['grass', 5, 1], '#9ca3af': ['asphalt', 4, 0.95], '#a8a29e': ['steps', 1.2, 0.9], '#8b5a2b': ['siding', 1.8, 0.85],
    '#9a3b2a': ['brick', 1.6, 0.88], '#d6cfc0': ['stucco', 3, 0.85], '#cfc8bb': ['stucco', 3, 0.85], '#e7e5e4': ['stucco', 3, 0.85],
    '#4b5563': ['corrugated', 2.5, 0.55, 0.4], '#374151': ['kawara', 2, 0.6, 0.1], '#d6d3d1': ['concrete', 2.5, 0.9], '#cbd5e1': ['tile', 1.6, 0.3],
    '#7c5a3a': ['wood', 1.5, 0.55], '#78716c': ['painted', 2, 0.5, 0.35], '#f1ece2': ['stucco', 2, 0.85], '#3f4a4f': ['corrugated', 2, 0.5, 0.45],
    '#a16207': ['siding', 2.4, 0.85], '#f5f5f4': [null, 0, 0.75], '#4d6b4a': [null, 0, 1],
    siding: ['siding', 1.8, 0.85], stucco: ['stucco', 3, 0.85], kawara: ['kawara', 2, 0.6, 0.1], corrugated: ['corrugated', 2.5, 0.55, 0.4],
    tile: ['terrazzo', 2, 0.35], hill: [null, 0, 1], cloth: ['cloth', 0.5, 0.95, 0], oilbed: ['oilbed', 1.6, 1],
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
  const matCache = {};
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
  const boxGeo = (w, h, d) => { const k = `${w}|${h}|${d}`; if (!geoCache[k]) geoCache[k] = meterUV(new T.BoxGeometry(w, h, d)); return geoCache[k]; };
  const rawBoxGeo = (w, h, d) => { const k = `raw|${w}|${h}|${d}`; if (!geoCache[k]) geoCache[k] = new T.BoxGeometry(w, h, d); return geoCache[k]; };
  // 店の動かない物を、同じ材質ごとに1つの形にまとめる（メイド喫茶 _engine.js staticMerge の考え方。ここでは材質の物そのものを鍵にする）
  let SNOW_K = 0;
  const staticMerge = (root) => {
    if (window.__SM === 0) return 0;
    root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(), M = new T.Matrix4();
    const B = new Map();
    root.children.slice().forEach((o) => {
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
      const Pp = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), Uu = new Float32Array(nv * 2), I = new Uint32Array(ni); let vo = 0, io = 0;
      for (const o of L) {
        const g = o.geometry, A = g.attributes, c = A.position.count; M.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(M); const flip = M.determinant() < 0;
        for (let i = 0; i < c; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(M); Pp[(vo + i) * 3] = v.x; Pp[(vo + i) * 3 + 1] = v.y; Pp[(vo + i) * 3 + 2] = v.z;
          v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); Nn[(vo + i) * 3] = v.x; Nn[(vo + i) * 3 + 1] = v.y; Nn[(vo + i) * 3 + 2] = v.z; Uu[(vo + i) * 2] = A.uv.getX(i); Uu[(vo + i) * 2 + 1] = A.uv.getY(i); }
        if (vc && !o.userData.col) { for (let i = 0; i < c; i++) { Cc[(vo + i) * 3] = A.color.getX(i); Cc[(vo + i) * 3 + 1] = A.color.getY(i); Cc[(vo + i) * 3 + 2] = A.color.getZ(i); } }
        else if (vc) { cc.set(o.userData.col); /* set() が sRGB→線形にするので重ねて変換しない */ for (let i = 0; i < c; i++) { Cc[(vo + i) * 3] = cc.r; Cc[(vo + i) * 3 + 1] = cc.g; Cc[(vo + i) * 3 + 2] = cc.b; } }
        if (vc && SNOW_K > 0) for (let i = 0; i < c; i++) { const j = vo + i, ny = Nn[j * 3 + 1]; if (ny > 0.55 && Pp[j * 3 + 1] > -0.7) { const k = SNOW_K * Math.min(1, (ny - 0.55) / 0.3); Cc[j * 3] += (0.82 - Cc[j * 3]) * k; Cc[j * 3 + 1] += (0.85 - Cc[j * 3 + 1]) * k; Cc[j * 3 + 2] += (0.9 - Cc[j * 3 + 2]) * k; } } // v15.74k9 冬：上を向いた面（屋根・こずえ）に雪
        const ix = g.index ? g.index.array : null, k = ix ? ix.length : c;
        for (let j = 0; j < k; j += 3) { const a = ix ? ix[j] : j, b = ix ? ix[j + 1] : j + 1, d = ix ? ix[j + 2] : j + 2; I[io++] = vo + a; I[io++] = vo + (flip ? d : b); I[io++] = vo + (flip ? b : d); }
        vo += c;
      }
      const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.BufferAttribute(Pp, 3)); ng.setAttribute('normal', new T.BufferAttribute(Nn, 3)); ng.setAttribute('uv', new T.BufferAttribute(Uu, 2)); ng.setIndex(new T.BufferAttribute(I, 1)); if (vc) ng.setAttribute('color', new T.BufferAttribute(Cc, 3));
      ng.computeBoundingSphere(); ng.computeBoundingBox();
      const mm = new T.Mesh(ng, L[0].material); mm.castShadow = L[0].castShadow; mm.receiveShadow = L[0].receiveShadow; mm.name = 'merged'; root.add(mm);
      for (const o of L) root.remove(o); // 形は geoCache で使い回すので捨てない
      n += L.length;
    }
    return n;
  };
  // 重い端末むけ「かるく」
  let LIGHTV = null;
  const LIGHT = () => { if (LIGHTV == null) { try { LIGHTV = localStorage.getItem('jnr1981_sw_light') === '1'; } catch (_e) { LIGHTV = false; } } return LIGHTV; };
  // 空：上の色・地平の色・光の色（時刻ごと）
  const SKY = {
    昼: { top: '#4f86c8', hor: '#d9e5ee', sun: '#fff4e0', exp: 1.0 },
    明け方: { top: '#33426e', hor: '#f0b088', sun: '#ffc08a', exp: 1.1 },
    夕方: { top: '#3c4a80', hor: '#f2a062', sun: '#ffb070', exp: 1.05 },
    日暮れ: { top: '#1a1d44', hor: '#a85a78', sun: '#ff9a70', exp: 1.15 },
    夜: { top: '#03071a', hor: '#1c2846', sun: '#9fb4ff', exp: 1.35 },
  };
  // v15.74s 空：グラデーションに雲の層（昼は白、夕方は下が茜色、夜はうす暗い雲）。シードを決めて毎回同じ空
  const CLOUD = { 昼: ['#ffffff', '#c9d3de', 0.75], 明け方: ['#ffd9bf', '#8a6f86', 0.7], 夕方: ['#ffe0c0', '#c7826e', 0.75], 日暮れ: ['#e9a08e', '#4a3554', 0.65], 夜: ['#2c3552', '#0b1020', 0.45] };
  const skyTex = (label) => { const S = SKY[label] || SKY.昼; const W = Q() ? 1024 : 32, c = cv(W, 512), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, S.top); gr.addColorStop(0.62, S.hor); gr.addColorStop(0.72, S.hor); gr.addColorStop(1, shade(S.hor, 0.7)); g.fillStyle = gr; g.fillRect(0, 0, W, 512);
    if (Q()) { const C = CLOUD[label] || CLOUD.昼; srnd = 4242; g.filter = 'blur(5px)';
      for (let i = 0; i < 70; i++) { const y = 70 + rnd() * rnd() * 230, x = rnd() * W, w = 40 + rnd() * 140 * (1 - y / 400), h = w * (0.12 + rnd() * 0.12);
        for (const dx of [0, -W, W]) { // 横につながるよう左右にも描く
          const gg = g.createRadialGradient(x + dx, y - h * 0.3, 1, x + dx, y, w); gg.addColorStop(0, C[0]); gg.addColorStop(0.55, C[1]); gg.addColorStop(1, 'rgba(0,0,0,0)');
          g.globalAlpha = C[2] * (0.35 + rnd() * 0.5) * Math.min(1, (330 - y) / 120); g.fillStyle = gg; g.beginPath(); g.ellipse(x + dx, y, w, h, 0, 0, 7); g.fill(); } }
      g.filter = 'none'; g.globalAlpha = 1; }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return t; };
  const starTex = () => { const c = cv(2048, 256), g = c.getContext('2d'); srnd = 99; for (let i = 0; i < 520; i++) { g.globalAlpha = 0.35 + rnd() * 0.65; g.fillStyle = rnd() < 0.2 ? '#ffe8c0' : '#ffffff'; const r = rnd() < 0.1 ? 1.6 : 1; g.beginPath(); g.arc(rnd() * 2048, rnd() * 230, r, 0, 7); g.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.set(2, 1); return t; };
  // 明かりのたまり（床にうつる蛍光灯・街灯の光）。四角を1つの形にまとめて1回で描く
  const poolTex = (() => { let t = null; return () => { if (t) return t; const c = cv(128, 128), g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(0.45, 'rgba(255,230,180,.45)'); r.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }; })();
  const aoTex = (() => { let t = null; return () => { if (t) return t; const c = cv(64, 64), g = c.getContext('2d'); g.filter = 'blur(7px)'; g.fillStyle = 'rgba(0,0,0,1)'; g.fillRect(17, 17, 30, 30); t = new T.CanvasTexture(c); return t; }; })();
  const quadsGeo = (qs) => { const P = new Float32Array(qs.length * 12), U = new Float32Array(qs.length * 8), I = new Uint32Array(qs.length * 6);
    qs.forEach((q, i) => { const { x, y, z, w, d } = q; P.set([x - w / 2, y, z - d / 2, x + w / 2, y, z - d / 2, x + w / 2, y, z + d / 2, x - w / 2, y, z + d / 2], i * 12); U.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); I.set([i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2], i * 6); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g; };
  const box = (parent, w, h, d, x, y, z, m) => { const ms = new T.Mesh(boxGeo(w, h, d), m); ms.position.set(x, y + h / 2, z); parent.add(ms); return ms; };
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
  const G = (k, mk) => (geoCache[k] || (geoCache[k] = mk()));
  const cyl = (rt, rb, h, s) => G(`c|${rt}|${rb}|${h}|${s || 8}`, () => new T.CylinderGeometry(rt, rb, h, s || 8));
  const sph = (r, ws, hs, ph) => G(`s|${r}|${ws}|${hs}|${ph || 0}`, () => (ph ? new T.SphereGeometry(r, ws, hs, 0, Math.PI * 2, 0, ph) : new T.SphereGeometry(r, ws, hs)));
  const SKIN = ['#e8b98a', '#dca77a', '#f0c49a', '#c99068'];
  const HAIR = ['#141414', '#1c1a18', '#2a2420', '#5a5550', '#8a8680'];
  const ROLES = [ // [役, 出る割合]
    ['salary', 34], ['ol', 16], ['gakuran', 10], ['sailor', 8], ['worker', 8], ['elder', 10], ['elderW', 8], ['casual', 6],
  ];
  const pickRole = () => { let r = Math.random() * 100; for (const [k, w] of ROLES) { if ((r -= w) < 0) return k; } return 'salary'; };
  const LOOKP = {
    salary: () => ({ top: ['#3a4250', '#2b2f36', '#4a4a48', '#2f3a4a', '#5a5246'][(Math.random() * 5) | 0], leg: null, shirt: '#f2f0ea', tie: ['#7a1f24', '#1f3a6a', '#4a3a20'][(Math.random() * 3) | 0], shoe: '#1a1714', bag: Math.random() < 0.6 ? 'brief' : Math.random() < 0.5 ? 'paper' : null, paper: Math.random() < 0.25 }),
    ol: () => ({ top: ['#e8d8c0', '#c9d6e0', '#d8c0c8', '#f0ece0'][(Math.random() * 4) | 0], skirt: ['#3a3a52', '#6a5040', '#2a3a3a', '#7a6a5a'][(Math.random() * 4) | 0], shoe: '#3a2a20', bag: 'shoulder', longHair: true }),
    gakuran: () => ({ top: '#16181c', leg: '#16181c', shoe: '#111', cap: 'gakusei', bag: 'school', buttons: true }),
    sailor: () => ({ top: '#1c2438', skirt: '#1c2438', collar: '#1c2438', scarf: '#9a1c24', shoe: '#1a1410', bag: 'school', longHair: Math.random() < 0.6 }),
    worker: () => ({ top: ['#4a5a3a', '#3a4a5a', '#6a6050'][(Math.random() * 3) | 0], leg: null, shoe: '#2a2420', cap: Math.random() < 0.6 ? 'work' : null, bag: Math.random() < 0.4 ? 'paper' : null }),
    elder: () => ({ top: ['#8a7a60', '#6a6a60', '#7a6a58'][(Math.random() * 3) | 0], leg: '#4a4640', shoe: '#2a2420', cap: Math.random() < 0.5 ? 'hat' : null, gray: true, bend: 0.12 }),
    elderW: () => ({ top: ['#6a4a5a', '#5a5a6a', '#7a5a40'][(Math.random() * 3) | 0], skirt: '#3a3a40', shoe: '#2a2420', gray: true, bend: 0.14, bag: 'furoshiki' }),
    casual: () => ({ top: ['#b0602a', '#2a6a8a', '#d0c080', '#8a2a3a'][(Math.random() * 4) | 0], leg: '#2a3a5a', shoe: '#e8e4d8', bag: Math.random() < 0.5 ? 'shoulder' : null }),
    staff: () => ({ top: '#1b2a44', leg: '#1b2a44', shirt: '#f2f0ea', tie: '#1b2a44', shoe: '#111', cap: 'staff' }),
  };
  const cloth = (c) => mat(c, 'cloth');
  let personM = null; const PERSON_M = () => personM || (personM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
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
    const P = LOOKP[role](); const k = role === 'gakuran' || role === 'sailor' ? 0.93 : (0.96 + Math.random() * 0.1); // 背の高さ
    const skin = mat(SKIN[(Math.random() * SKIN.length) | 0]), hair = mat(P.gray ? HAIR[3 + ((Math.random() * 2) | 0)] : HAIR[(Math.random() * 3) | 0]);
    const g = new T.Group(), body = new T.Group(); g.add(body); body.scale.setScalar(k);
    const M = (geo, m, px, py, pz, par) => { const ms = new T.Mesh(geo, PERSON_M()); ms.userData.col = m.userData.base || `#${m.color.getHexString()}`; ms.position.set(px, py, pz); (par || body).add(ms); return ms; };
    const legM = P.leg ? cloth(P.leg) : cloth(P.top), shoeM = mat(P.shoe);
    const limbs = {};
    // 脚（腰を軸に振る）。スカートの人は脚が細く、ひざから下が見える
    for (const s of [-1, 1]) {
      const hip = new T.Group(); hip.position.set(s * 0.1, 0.86, 0); body.add(hip);
      if (opt.sit) { // 座っている人：ももを前へ、すねは下へ（v15.74x 車内の乗客）
        M(cyl(0.08, 0.07, 0.44), P.skirt ? cloth(P.skirt) : legM, 0, 0, 0.2, hip).rotation.x = Math.PI / 2;
        M(cyl(0.065, 0.055, 0.42), P.skirt ? (role === 'sailor' ? mat('#1a1a1a') : skin) : legM, 0, -0.21, 0.42, hip);
        M(G('shoe', () => new T.BoxGeometry(0.1, 0.07, 0.24)), shoeM, 0, -0.42, 0.48, hip); limbs[s < 0 ? 'hl' : 'hr'] = hip; continue;
      }
      if (P.skirt) { M(cyl(0.055, 0.045, 0.5), skin, 0, -0.55, 0, hip); M(cyl(0.065, 0.06, 0.32), mat(role === 'sailor' ? '#1a1a1a' : '#c8a890'), 0, -0.62, 0, hip); }
      else { M(cyl(0.08, 0.07, 0.44), legM, 0, -0.22, 0, hip); M(cyl(0.07, 0.06, 0.42), legM, 0, -0.62, 0, hip); }
      const sh = M(G('shoe', () => new T.BoxGeometry(0.1, 0.07, 0.24)), shoeM, 0, -0.83, 0.04, hip);
      limbs[s < 0 ? 'hl' : 'hr'] = hip; void sh;
    }
    // 胴（上着）とスカート
    if (P.skirt && opt.sit) { const sk = M(cyl(0.17, 0.2, 0.2, 12), cloth(P.skirt), 0, 0.88, 0.04); sk.scale.z = 0.9; }
    else if (P.skirt) { const sk = M(cyl(0.16, 0.26, 0.48, 12), cloth(P.skirt), 0, 0.72, 0); sk.scale.z = 0.8; }
    else M(cyl(0.17, 0.16, 0.18, 10), legM, 0, 0.9, 0).scale.z = 0.72;
    const torso = new T.Group(); torso.position.y = 0.98; torso.rotation.x = P.bend || 0; body.add(torso);
    const tM = cloth(P.top);
    M(cyl(0.2, 0.165, 0.52, 12), tM, 0, 0.26, 0, torso).scale.z = 0.66;
    M(sph(0.2, 12, 6, Math.PI / 2), tM, 0, 0.5, 0, torso).scale.set(1, 0.35, 0.66); // 肩の丸み
    if (P.shirt) { M(cyl(0.07, 0.004, 0.22, 3), mat(P.shirt), 0, 0.41, 0.118, torso).scale.z = 0.3; if (P.tie) M(G('tie', () => new T.BoxGeometry(0.035, 0.2, 0.02)), mat(P.tie), 0, 0.4, 0.142, torso); }
    if (P.buttons) for (let i = 0; i < 4; i++) M(sph(0.012, 6, 4), mat('#c8a040'), 0, 0.12 + i * 0.1, 0.135, torso);
    if (P.collar) { M(G('collar', () => new T.BoxGeometry(0.36, 0.02, 0.2)), mat(P.collar), 0, 0.5, -0.06, torso); M(G('scarf', () => new T.BoxGeometry(0.08, 0.1, 0.03)), mat(P.scarf), 0, 0.38, 0.135, torso); M(G('collarW', () => new T.BoxGeometry(0.34, 0.012, 0.004)), mat('#f0f0f0'), 0, 0.485, 0.04, torso); }
    // 腕（肩を軸に振る）
    for (const s of [-1, 1]) {
      const sh = new T.Group(); sh.position.set(s * 0.23, 0.46, 0); torso.add(sh);
      M(cyl(0.055, 0.05, 0.3), tM, 0, -0.15, 0, sh); const fore = new T.Group(); fore.position.y = -0.3; sh.add(fore);
      M(cyl(0.05, 0.045, 0.26), tM, 0, -0.13, 0, fore); M(sph(0.045, 8, 6), skin, 0, -0.29, 0, fore);
      fore.rotation.x = -0.12; limbs[s < 0 ? 'sl' : 'sr'] = sh; limbs[s < 0 ? 'fl' : 'fr'] = fore;
    }
    // 首と頭
    M(cyl(0.05, 0.055, 0.1), skin, 0, 0.56, 0, torso);
    const head = new T.Group(); head.position.y = 0.72; torso.add(head);
    M(sph(0.11, 14, 10), skin, 0, 0, 0, head).scale.set(0.92, 1.12, 1);
    M(sph(0.022, 6, 4), skin, -0.1, 0, 0, head); M(sph(0.022, 6, 4), skin, 0.1, 0, 0, head); // 耳
    const hm = M(sph(0.118, 14, 8, Math.PI * 0.55), hair, 0, 0.012, -0.01, head); hm.scale.set(0.95, 1.08, 1.04); hm.rotation.x = -0.25;
    if (P.longHair) M(G('longhair', () => new T.BoxGeometry(0.22, 0.26, 0.06)), hair, 0, -0.1, -0.09, head);
    const capM = (c) => mat(c);
    if (P.cap === 'staff') { M(cyl(0.12, 0.115, 0.07, 14), capM('#1b2a44'), 0, 0.1, 0, head); M(cyl(0.13, 0.13, 0.02, 14), capM('#1b2a44'), 0, 0.14, 0, head); M(G('visor', () => new T.BoxGeometry(0.2, 0.012, 0.09)), capM('#0c0c0c'), 0, 0.07, 0.1, head); M(G('badge', () => new T.BoxGeometry(0.035, 0.03, 0.01)), mat('#d4a640'), 0, 0.11, 0.12, head); }
    if (P.cap === 'gakusei') { M(cyl(0.122, 0.118, 0.08, 14), capM('#101010'), 0, 0.1, 0, head); M(G('visor', () => new T.BoxGeometry(0.2, 0.012, 0.09)), capM('#0c0c0c'), 0, 0.07, 0.1, head); }
    if (P.cap === 'work') { M(sph(0.12, 12, 6, Math.PI / 2), capM('#4a5a3a'), 0, 0.03, 0, head); M(G('visor2', () => new T.BoxGeometry(0.18, 0.01, 0.1)), capM('#3a4a2a'), 0, 0.04, 0.11, head); }
    if (P.cap === 'hat') { M(cyl(0.1, 0.11, 0.08, 14), capM('#5a5040'), 0, 0.11, 0, head); M(cyl(0.17, 0.17, 0.01, 16), capM('#5a5040'), 0, 0.07, 0, head); }
    // 持ち物（右手）
    const rh = limbs.fr;
    if (P.bag === 'brief') M(G('brief', () => new T.BoxGeometry(0.08, 0.28, 0.4)), mat('#2a1a10', 'wood'), 0, -0.44, 0.04, rh);
    if (P.bag === 'paper') M(G('paperbag', () => new T.BoxGeometry(0.12, 0.3, 0.26)), mat('#c8a878'), 0, -0.46, 0.02, rh);
    if (P.bag === 'school') M(G('school', () => new T.BoxGeometry(0.09, 0.26, 0.36)), mat('#1a1410'), 0, -0.42, 0.04, rh);
    if (P.bag === 'furoshiki') M(sph(0.12, 8, 6), mat('#6a2a3a'), 0, -0.42, 0, rh);
    if (P.bag === 'shoulder') { const b = M(G('shbag', () => new T.BoxGeometry(0.08, 0.2, 0.24)), mat('#5a3a20'), -0.26, 0.22, 0, torso); void b; }
    if (P.paper && !opt.walk) { // 新聞を読む（両手を前に）
      limbs.sl.rotation.x = limbs.sr.rotation.x = -0.9; limbs.fl.rotation.x = limbs.fr.rotation.x = -0.7;
      const np = M(G('news', () => new T.BoxGeometry(0.5, 0.36, 0.01)), mat('#e8e2d0'), 0, 0.42, 0.34, torso); np.rotation.x = -0.2; limbs.news = true;
    }
    if (opt.sit && !limbs.news) { // 座った人の手はひざの上か、居眠り
      limbs.sl.rotation.x = limbs.sr.rotation.x = -0.35; limbs.fl.rotation.x = limbs.fr.rotation.x = -0.9; limbs.sl.rotation.z = 0.12; limbs.sr.rotation.z = -0.12;
      if (Math.random() < 0.3) { head.rotation.x = 0.45; head.rotation.z = (Math.random() - 0.5) * 0.5; } else head.rotation.y = (Math.random() - 0.5) * 1.2;
    } else if (!opt.walk && !limbs.news) { // 立ち方に個性：体重をかける脚・ポケットに手・腕時計を見る・腕を組む・よそ見
      const r = Math.random(), sd = Math.random() < 0.5 ? -1 : 1;
      body.rotation.z = sd * 0.035; limbs[sd < 0 ? 'hl' : 'hr'].rotation.z = -sd * 0.05; limbs[sd < 0 ? 'hr' : 'hl'].rotation.z = -sd * 0.09;
      head.rotation.y = (Math.random() - 0.5) * 0.9; head.rotation.x = (Math.random() - 0.4) * 0.25;
      const free = P.bag && P.bag !== 'shoulder' ? ['l'] : ['l', 'r'];
      if (r < 0.3) { const a = free[(Math.random() * free.length) | 0]; limbs['s' + a].rotation.x = 0.22; limbs['s' + a].rotation.z = (a === 'l' ? -1 : 1) * 0.12; limbs['f' + a].rotation.x = -0.55; }
      else if (r < 0.45) { limbs.sl.rotation.x = -0.75; limbs.sl.rotation.z = 0.35; limbs.fl.rotation.x = -1.55; head.rotation.x = 0.4; head.rotation.y = 0.15; }
      else if (r < 0.6 && free.length === 2) { for (const a of ['l', 'r']) { const s2 = a === 'l' ? 1 : -1; limbs['s' + a].rotation.x = -0.35; limbs['s' + a].rotation.z = s2 * 0.32; limbs['f' + a].rotation.x = -1.7; limbs['f' + a].rotation.y = s2 * 0.9; } }
    }
    g.userData.limbs = limbs; g.userData.k = k;
    g.position.set(x, 0, z); g.rotation.y = rotY || 0; parent.add(g);
    // 顔：目とまゆ（遠くからでも「人」に見える）
    const eyeM = mat('#1a1410');
    for (const sx of [-0.038, 0.038]) { M(sph(0.012, 6, 4), eyeM, sx, 0.01, 0.1, head); M(G('brow', () => new T.BoxGeometry(0.04, 0.008, 0.01)), hair, sx, 0.045, 0.1, head); }
    M(G('mouth', () => new T.BoxGeometry(0.035, 0.006, 0.01)), mat('#8a4a3a'), 0, -0.055, 0.098, head);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    // 色は頂点に焼いて材質を1つにし、動く部分（腰・肩・ひじ・胴）ごとに1つの形へ。立っているだけの人はまるごと1つに
    g.updateMatrixWorld(true);
    if (!opt.walk) { const ms = []; g.traverse((o) => { if (o.isMesh) ms.push(o); }); ms.forEach((o) => g.attach(o)); g.userData.limbs = null; }
    const piv = []; g.traverse((o) => { if (o.isGroup) piv.push(o); }); piv.forEach((q) => staticMerge(q));
    return g;
  };

  const skyFor = (min) => {
    const h = (min / 60) % 24;
    if (h < 4.5 || h >= 19.3) return { sky: '#0b1530', fog: '#0b1530', hemi: 0.5, sun: 0.0, night: 1, label: '夜' };
    if (h < 6.3) return { sky: '#d89a73', fog: '#c9a48a', hemi: 0.9, sun: 0.5, night: 0.5, label: '明け方' };
    if (h < 16.3) return { sky: '#9cc7e8', fog: '#b7d3ea', hemi: 1.6, sun: 1.6, night: 0, label: '昼' };
    if (h < 18.0) return { sky: '#f0a46a', fog: '#e8b48c', hemi: 1.1, sun: 1.0, night: 0.2, label: '夕方' };
    return { sky: '#3b3466', fog: '#3b3466', hemi: 0.7, sun: 0.2, night: 0.8, label: '日暮れ' };
  };

  // ---------- 構内の組み立て ----------
  // v15.74s 駅前広場：歩道・縁石・白線と横断歩道・マンホール・タクシー待ち・国鉄バス・電話ボックス・丸ポスト・植え込み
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
      if (type === 'large' || type === 'medium') { carQ(scene, cx + 9, P.z0 + 3.6, Math.PI, '#efe7d2', 'bus'); box(scene, 0.12, 2.2, 0.12, cx + 4.6, 0, P.z0 + 5.4, mat('#78716c')); sign(scene, signTex(['国鉄バス', { text: 'のりば', size: 30 }], { bg: '#1d4ed8', fg: '#fff', w: 256, h: 160 }), 0.8, 0.5, cx + 4.6, 2.3, P.z0 + 5.4, Math.PI, true); }
      // 電話ボックス（クリーム色のわく＋ガラス、中に黄電話）
      const bx = P.x1 - 3, bz = P.z0 + 6, fM = mat('#e9e4d8');
      for (const [dx, dz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) box(scene, 0.07, 2.2, 0.07, bx + dx, 0, bz + dz, fM);
      box(scene, 1.0, 0.14, 1.0, bx, 2.2, bz, fM); box(scene, 0.9, 0.25, 0.9, bx, 0, bz, fM);
      const gl = matCache.boothGlass || (matCache.boothGlass = new T.MeshStandardMaterial({ color: '#cfe3ea', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22 }));
      const pane = new T.Mesh(boxGeo(0.86, 1.9, 0.86), gl); pane.position.set(bx, 0.25 + 0.95, bz); pane.userData.keep = true; scene.add(pane);
      box(scene, 0.28, 0.32, 0.22, bx, 1.1, bz + 0.3, mat('#eab308'));
      sign(scene, signTex(['電話'], { bg: '#dc2626', fg: '#fff', w: 256, h: 64 }), 0.8, 0.2, bx, 2.24, bz - 0.51, Math.PI, true);
      // 丸ポスト
      const pM = mat('#c81e1e'), pz = P.z1 - 5.2, ppx = P.x1 - 5;
      const post = new T.Mesh(cyl(0.22, 0.22, 1.15, 14), pM); post.position.set(ppx, 0.575, pz); scene.add(post);
      const cap = new T.Mesh(sph(0.235, 14, 6, Math.PI / 2), pM); cap.position.set(ppx, 1.15, pz); scene.add(cap);
      box(scene, 0.22, 0.03, 0.02, ppx, 0.95, pz - 0.225, mat('#1c1917'));
      // 植え込みと木
      const tx = P.x1 - 9, tz = P.z0 + 10;
      const ring = new T.Mesh(cyl(2.4, 2.4, 0.3, 20), curbM); ring.position.set(tx, 0.15, tz); scene.add(ring);
      const soil = new T.Mesh(cyl(2.2, 2.2, 0.02, 20), mat('#6f7f50')); soil.position.set(tx, 0.31, tz); scene.add(soil);
      treeQ(scene, tx, tz, lk, 0.3);
  };
  // 駅前の木。地域で種類を変える（南国はソテツ・ヤシ、温暖地は松、北海道はエゾマツ）
  const treeQ = (scene, tx, tz, lk, y0 = 0) => {
      const kind = !lk ? 'broad' : lk.palm ? 'palm' : lk.pine ? 'pine' : lk.region === 'hokkaido' ? 'fir' : 'broad';
      const leafM = matCache.leaf || (matCache.leaf = new T.MeshStandardMaterial({ color: '#35522e', roughness: 0.95, flatShading: true }));
      const add = (g, m, x, y, z, ry, rz) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (ry) o.rotation.y = ry; if (rz) o.rotation.z = rz; scene.add(o); return o; };
      if (kind === 'palm') { const tr = mat('#7a6a55'), fr = matCache.frond || (matCache.frond = new T.MeshStandardMaterial({ color: '#3f6b2e', roughness: 0.9, flatShading: true, side: T.DoubleSide }));
        add(cyl(0.16, 0.24, 5.2, 8), tr, tx, y0 + 2.6, tz);
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, o = new T.Mesh(boxGeo(2.6, 0.04, 0.5), fr); o.position.set(tx + Math.cos(a) * 1.2, y0 + 5.0, tz + Math.sin(a) * 1.2); o.rotation.set(0, -a, -0.45); scene.add(o); }
        return; }
      if (kind === 'fir') { const tr = mat('#4a3a2c'), fm = matCache.fir || (matCache.fir = new T.MeshStandardMaterial({ color: '#25412c', roughness: 0.95, flatShading: true }));
        add(cyl(0.12, 0.2, 2, 6), tr, tx, y0 + 1, tz);
        [[2.0, 2.6, 2.2], [1.6, 2.4, 3.6], [1.1, 2.2, 4.9], [0.6, 1.8, 6.0]].forEach(([r, h, y]) => add(cyl(0, r, h, 7), fm, tx, y0 + y, tz));
        return; }
      const trunk = add(cyl(0.12, 0.18, 3.2, 8), mat(kind === 'pine' ? '#6b4a36' : '#5b4636'), tx, y0 + 1.6, tz);
      if (kind === 'pine') { trunk.rotation.z = 0.18; const pm = matCache.pineLeaf || (matCache.pineLeaf = new T.MeshStandardMaterial({ color: '#2c4a2a', roughness: 0.95, flatShading: true }));
        [[0.6, 3.6, 0, 1.5, 0.45], [-0.3, 2.9, 0.6, 1.1, 0.4], [0.9, 2.6, -0.5, 1.0, 0.4]].forEach(([dx, y, dz, r, sy]) => { const m = add(sph(r, 8, 5), pm, tx + dx, y0 + y, tz + dz); m.scale.y = sy; });
        return; }
      [[0, 4.2, 0, 1.6], [0.9, 3.6, 0.4, 1.1], [-0.8, 3.7, -0.3, 1.15], [0.2, 3.4, -0.9, 1.0]].forEach(([dx, y, dz, r]) => add(sph(r, 7, 5), leafM, tx + dx, y0 + y - 0.3, tz + dz));
  };
  // 車（タクシー・国鉄バス）。長さはx方向、rot で向きを変える
  const carQ = (scene, x, z, rot, col, kind) => {
      const g = new T.Group(), bM = mat(col), cgl = matCache.carGlass || (matCache.carGlass = new T.MeshStandardMaterial({ color: '#1d2730', roughness: 0.06, metalness: 0.7 })), tM = mat('#1c1917'), chM = matCache.chrome || (matCache.chrome = new T.MeshStandardMaterial({ color: '#d4d4d8', roughness: 0.2, metalness: 1 }));
      const bus = kind === 'bus', Ln = bus ? 10.5 : 4.6, W = bus ? 2.45 : 1.7, wr = bus ? 0.48 : 0.32;
      if (bus) { box(g, Ln, 2.5, W, 0, 0.35, 0, bM); box(g, Ln - 2.4, 0.95, W + 0.02, 0.6, 1.55, 0, cgl); box(g, 0.04, 1.0, W - 0.3, -Ln / 2 - 0.01, 1.5, 0, cgl); box(g, Ln + 0.02, 0.22, W + 0.03, 0, 1.05, 0, mat('#1d4ed8')); box(g, Ln + 0.02, 0.1, W + 0.03, 0, 0.75, 0, mat('#1d4ed8')); box(g, 0.9, 1.9, 0.04, -Ln / 2 + 1.6, 0.4, -W / 2 - 0.01, cgl); }
      else { box(g, Ln, 0.62, W, 0, 0.3, 0, bM); box(g, 2.2, 0.44, W - 0.14, -0.2, 0.92, 0, cgl); box(g, 2.3, 0.07, W - 0.1, -0.2, 1.36, 0, bM); for (const sx of [-1, 1]) box(g, 0.1, 0.15, W, sx * Ln / 2, 0.36, 0, chM); if (kind === 'taxi') box(g, 0.42, 0.16, 0.16, -0.2, 1.43, 0, mat('#fef3c7')); }
      const wg = cyl(wr, wr, bus ? 0.3 : 0.2, 12);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = new T.Mesh(wg, tM); w.rotation.x = Math.PI / 2; w.position.set(sx * (Ln / 2 - (bus ? 1.9 : 0.78)), wr, sz * (W / 2 - 0.06)); g.add(w); }
      const hl = matCache.headlamp || (matCache.headlamp = new T.MeshBasicMaterial({ color: '#fff7d6' }));
      for (const sz of [-1, 1]) box(g, 0.03, 0.14, 0.22, -Ln / 2 - 0.02, bus ? 0.65 : 0.5, sz * (W / 2 - 0.3), hl);
      g.position.set(x, 0, z); g.rotation.y = rot; g.updateMatrixWorld(true);
      g.children.slice().forEach((c) => { c.applyMatrix4(g.matrixWorld); scene.add(c); }); // 広場の物とまとめて描けるよう場面の直下へ
    };

  // ---------- v15.79 駅舎の見た目を駅ごとに（地域・規模・駅名から決める。史実の姿が分かる有名駅舎は個別に） ----------
  const hashName = (str) => { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const regionOf = (lat, lon) => {
    if (lat >= 41.35 && lon >= 139.4) return 'hokkaido';
    if (lat >= 39 || (lon >= 136.2 && lon < 137.5 && lat >= 35.8) || (lon >= 137.5 && lon <= 140 && lat >= 36.6 + (lon - 137.5) * 0.35) || (lon < 136.2 && lon >= 132.3 && lat >= 35.3) || (lon < 132.3 && lat >= 34.35 && lat < 36)) return 'snow';
    if (lat < 33.95 && lon < 132.2) return 'south';
    return 'mild';
  };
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
    const N = 240, H = new Float32Array(N + 1), e0 = topoAt(lat, lon).e, D = near ? [2.5, 4, 6, 9, 12, 15] : [12, 16, 21, 27, 34, 42, 52, 63, 75];
    for (let i = 0; i <= N; i++) { let best = 0, seaN = 0; for (const d of D) { const [la, lo] = llAt(lat, lon, beta + (i / N) * 360, d), t = topoAt(la, lo); if (t.sea || t.lake) seaN++; const th = (t.e - e0 - 15) / (d * 1000); if (th > best) best = th; } H[i] = seaN >= D.length - (near ? 1 : 2) && best < 0.002 ? -1.4 : Math.max(0, best * 175 * 1.8 - urban * 6); }
    const S = Float32Array.from(H); for (let i = 0; i <= N; i++) { const a = H[(i + N - 1) % N], b = H[(i + 1) % N]; S[i] = H[i] < 0 && a < 0 && b < 0 ? H[i] : (Math.max(0, a) + 2 * Math.max(0, H[i]) + Math.max(0, b)) / 4 + (H[i] < 0 ? -0.6 : 0); }
    S[N] = S[0]; return S;
  };
  // この駅の線路の向き（+x が下り列車の進む向き）を、北から時計まわりの度で
  const lineBearing = (stIdx, deps) => {
    const row = window.JNR_1981_ALL_STATIONS.all[stIdx], here = { lat: row[1], lon: row[2] }, ST = window.JNR_1981_DATA.stations;
    for (const d of deps || []) { const nx = d.next && ST[d.next.st]; if (!nx || (nx.lat === here.lat && nx.lon === here.lon)) continue; const b = brgOf(here, nx); return d.tr.dir === 'up' ? b + 180 : b; }
    return 90;
  };
  const REGION_LOOK = { // 壁 [色, 絵]・屋根 [色, 絵]・屋根の勾配・煙突/風除室/車寄せの出やすさ
    hokkaido: { walls: [['#e8dfc4', 'siding'], ['#cfdcc8', 'siding'], ['#d8cdb0', 'siding'], ['#e9e4d8', 'stucco'], ['#c9d6dc', 'siding']], roofs: [['#8a2b22', 'corrugated'], ['#2b4a7a', 'corrugated'], ['#3c6a4a', 'corrugated'], ['#5a3a2a', 'corrugated']], rise: 0.55, chimney: 0.9, windbreak: 0.95, porch: 0.15, label: '北海道の駅舎（とたん屋根・風除室・ストーブの煙突）' },
    snow: { walls: [['#8b5a2b', 'siding'], ['#6e4a2e', 'siding'], ['#e9e4d8', 'stucco'], ['#d8cdb0', 'siding']], roofs: [['#7a2b22', 'corrugated'], ['#3a4a6a', 'corrugated'], ['#374151', 'kawara'], ['#4a5a3a', 'corrugated']], rise: 0.5, chimney: 0.5, windbreak: 0.3, porch: 0.35, label: '雪国の駅舎（急な屋根）' },
    mild: { walls: [['#8b5a2b', 'siding'], ['#e7e5e4', 'stucco'], ['#d8cdb0', 'stucco'], ['#a16207', 'siding'], ['#6e4a2e', 'siding']], roofs: [['#374151', 'kawara'], ['#374151', 'kawara'], ['#4b5563', 'kawara'], ['#7a2b22', 'corrugated'], ['#3a4a6a', 'corrugated']], rise: 0.38, chimney: 0.05, windbreak: 0, porch: 0.45, label: '瓦屋根の木造駅舎' },
    south: { walls: [['#e7e5e4', 'stucco'], ['#efe8d8', 'stucco'], ['#8b5a2b', 'siding'], ['#d8cdb0', 'stucco']], roofs: [['#8a4a30', 'kawara'], ['#374151', 'kawara'], ['#6a3a28', 'kawara']], rise: 0.32, chimney: 0, windbreak: 0, porch: 0.4, label: '南国の駅舎（ゆるい瓦屋根・白壁）' },
  };
  // 史実の駅舎（1981年に建っていたもの）。形の特徴をとらえた再現で、細部は推定
  const LANDMARKS = {
    原宿: { wall: ['#efe8d8', 'stucco'], roof: ['#3f4a4f', 'corrugated'], kind: 'gable', axis: 'z', rise: 0.42, timber: true, spire: 'center', H: 4.6, note: '1924年の木造駅舎（英国風のハーフティンバー・屋根の中央に時計付きの尖塔）' },
    国立: { wall: ['#f1ece2', 'stucco'], roof: ['#b5442e', 'kawara'], kind: 'gable', axis: 'z', rise: 1.05, roundWin: 'half', H: 4.4, note: '1926年の駅舎（赤い大きな三角屋根と半円の窓）' },
    大社: { wall: ['#5a3a24', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'irimoya', rise: 0.62, over: 1.4, porchGable: true, chigi: true, lower: ['#4a3524', 1.1], H: 5.0, note: '1924年の駅舎（出雲大社を思わせる入母屋の瓦屋根と千木）' },
    奈良: { wall: ['#f1ece2', 'stucco'], roof: ['#3f4448', 'kawara'], kind: 'pyramid', rise: 0.75, sorin: true, porch: { pillars: 4, w: 7, d: 3.4, white: true }, H: 6.0, note: '1934年の駅舎（寺院風の方形屋根と相輪、4本柱の車寄せ）' },
    日光: { wall: ['#f4f1ea', 'siding'], roof: ['#5f6f6c', 'corrugated'], kind: 'hip', rise: 0.42, floors: 2, porch: { pillars: 4, round: true, white: true, flat: true, w: 9, d: 3.2 }, fgs: [{ w: 4.5, rise: 0.6, clock: true, white: true }], H: 7.2, note: '1912年の白い洋風木造駅舎（屋根の上に時計の小さな三角、列柱の車寄せ）' },
    門司港: { wall: ['#d9c9a8', 'stucco'], roof: ['#3f5a50', 'corrugated'], kind: 'hip', rise: 0.45, floors: 2, dormer: true, twinDomes: true, H: 8.0, note: '1914年の駅舎（左右対称、緑の角ドーム2つと中央の時計）' },
    鎌倉: { wall: ['#f1ece2', 'stucco'], roof: ['#a8452e', 'kawara'], kind: 'gable', rise: 0.42, fgs: [{ x: -4.5, w: 6, rise: 0.9 }], clockTower: true, H: 4.6, note: '1916年の洋風木造駅舎（左に大きな三角の玄関、屋根の中央にとんがり帽子の時計塔）' },
    二条: { wall: ['#efe8d8', 'stucco'], roof: ['#3f4448', 'kawara'], kind: 'irimoya', rise: 0.55, over: 1.0, floors: 2, timber: true, porchGable: true, H: 6.8, note: '1904年の木造2階建て駅舎（反りのある瓦の入母屋、寺社風の大きな車寄せ）' },
    長野: { wall: ['#e9e4d8', 'stucco'], roof: ['#3f4a4f', 'kawara'], kind: 'irimoya', rise: 0.6, over: 1.2, floors: 2, porchGable: true, fgs: [{ w: 9, rise: 0.6, clock: true }], timber: true, H: 7.6, note: '1936年の仏閣型駅舎（善光寺を思わせる大屋根、大破風の丸時計、唐破風の玄関）' },
    琴平: { lat: 34.2, wall: ['#f1ece2', 'stucco'], roof: ['#9a3a2a', 'kawara'], kind: 'hip', rise: 0.42, fgs: [{ w: 6, rise: 1.15, white: true }], porch: { pillars: 4, round: true, white: true, flat: true, w: 7, d: 3 }, H: 5.4, note: '1936年の洋風木造駅舎（赤い屋根から突き出る白い大三角、太い白柱4本の車寄せ）' },
    両国: { wall: ['#d8d0bd', 'stucco'], roof: ['#9ca3af', 'stucco'], kind: 'flat', floors: 2, archWin: true, H: 10, note: '1929年の鉄筋コンクリート2階建て駅舎（正面の大きなアーチ窓と時計）' },
    下関: { wall: ['#efe8d8', 'stucco'], roof: ['#2563eb', 'corrugated'], kind: 'gable', axis: 'z', rise: 0.62, porch: { flat: true, w: 12, d: 2.6 }, H: 5.6, note: '1942年の駅舎（鮮やかな青い大三角屋根と白い妻壁）' },
    小樽: { wall: ['#cfc8b6', 'stucco'], floors: 2, modern: { win: 'grid', center: { w: 13, extra: 2.6, clock: true }, canopy: 'deep' }, tallWins: 3, note: '1934年の鉄筋コンクリート駅舎（上野駅に似た左右対称、中央の3連の高い窓と丸時計）' },
    // ---- 表（ユーザーが別のAIで集めた写真の説明、12/15）から。写真はこちらで開けないので形は説明から推定。x・side の左右は駅前から見た向き（コードで反転） ----
    盛岡: { wall: ['#d6d3c4', 'stucco'], floors: 4, modern: { win: 'ribbon', band: '#e0b020', canopy: 'long', roofSign: '#1d4ed8' }, note: '1981年4月完成の高架一体の駅舎（屋上の縁の黄色い帯と連続窓）' },
    秋田: { wall: ['#cfc8bb', 'stucco'], floors: 2, modern: { win: 'louver', canopy: 'long', roofSign: '#b91c1c' }, note: '1961年の民衆駅（2階の細かい縦ルーバー、屋上の看板）' },
    山形: { wall: ['#8a4a35', 'stucco'], floors: 2, modern: { win: 'grid', frame: '#f4f1ea', tower: { side: -1, w: 5, extra: 3, white: true }, canopy: 'long', roofSign: '#1d4ed8' }, note: '1967年の民衆駅（赤茶のタイルと白い窓わく、左端の白い塔屋）' },
    福島: { lat: 37.8, wall: ['#e9e6df', 'stucco'], floors: 2, modern: { win: 'grid', canopy: 'deep', roofSign: '#c81e1e' }, note: '1962年の駅舎（平たい箱型、深い庇、屋上の赤い駅名）' },
    水戸: { wall: ['#c9c6bd', 'stucco'], floors: 2, modern: { win: 'ribbon', canopy: 'long', roofSign: '#1d4ed8' }, note: '1956年の駅舎（2階に観光デパート、横に続く窓）' },
    宇都宮: { wall: ['#eeeeea', 'stucco'], floors: 3, modern: { win: 'ribbon', canopy: 'long', roofSign: '#15803d' }, note: '1980年完成の白く長い駅ビル（連続窓）' },
    前橋: { wall: ['#f1ece2', 'stucco'], roof: ['#3f4a4f', 'kawara'], kind: 'gable', rise: 0.42, fgs: [{ x: -5, w: 4.5, rise: 1.3 }, { x: 5, w: 6, rise: 0.75, win: 'half' }], H: 4.8, note: '1927年の洋風木造駅舎（左に高い玄関の塔、右に半円窓の破風）' },
    浦和: { wall: ['#f1f1ee', 'stucco'], floors: 2, modern: { win: 'grid', canopy: 'long', canopyColor: '#2f7a4a', roofSign: '#1d4ed8' }, note: '1967年の白い箱型2階建て駅舎（並んだ四角窓と緑の帯の庇）' },
    千葉: { wall: ['#e9e6df', 'stucco'], floors: 6, modern: { win: 'ribbon', tower: { side: 1, w: 6, extra: 3.3, sign: true }, canopy: 'long' }, note: '1963年の駅ビル（右端の一段高い塔屋に動輪と駅名、各階の横連窓）' },
    横浜: { wall: ['#ecebe6', 'stucco'], floors: 9, modern: { win: 'ribbon', canopy: 'long', roofSign: '#1d4ed8' }, note: '1980年11月開業の東口駅ビル（上の階の横連窓、下は白い壁）' },
    新潟: { wall: ['#e9e6df', 'stucco'], floors: 4, modern: { win: 'grid', canopy: 'long', roofSign: '#1d4ed8', roofClock: true }, note: '1958年の万代口駅舎（横に長い箱型、細かい格子窓、屋上の駅名と時計）' },
    富山: { wall: ['#d8cbb0', 'stucco'], floors: 2, modern: { win: 'few', canopy: 'long', roofSign: '#1d4ed8' }, note: '1952年の駅舎（窓の少ない横長のデパート駅舎）' },
    金沢: { wall: ['#efede8', 'stucco'], floors: 2, modern: { win: 'ribbon', step: { side: 1, floors: 2 }, canopy: 'long', roofSign: '#1d4ed8', signX: -0.5 }, note: '1954年の駅舎（左2階・右4階の段ちがいの白いビル）' },
    福井: { wall: ['#e2e0da', 'stucco'], floors: 3, modern: { win: 'ribbon', canopy: 'long', roofSign: '#1d4ed8' }, note: '1952年の駅舎（横長3階建て、各階の横連窓）' },
    甲府: { wall: ['#e9e4d8', 'siding'], roof: ['#4b5563', 'kawara'], kind: 'gable', rise: 0.38, porch: { rise: 0.45 }, H: 4.4, note: '1928年ごろの木造平屋駅舎（中央の三角破風の車寄せ）' },
    岐阜: { wall: ['#cfcac0', 'stucco'], floors: 2, modern: { win: 'ribbon', center: { w: 10, extra: 2.4, clock: true }, canopy: 'long' }, note: '1959年の民衆駅（中央の屋上が一段高く時計と駅名）' },
    静岡: { wall: ['#e4e2dc', 'stucco'], floors: 7, modern: { win: 'grid', center: { w: 9, extra: 3 }, canopy: 'long' }, note: '1981年10月開業の7階建て駅ビル（屋上の塔屋）' },
    津: { wall: ['#ece4cc', 'stucco'], floors: 3, modern: { win: 'grid', tower: { side: -1, w: 4, extra: 2.4 }, tower2: true, canopy: 'long', roofSign: '#1d4ed8' }, note: '1973年の民衆駅ビル（両端の塔屋と並んだ四角窓）' },
    大津: { wall: ['#e8e0cc', 'stucco'], floors: 3, modern: { win: 'louver', canopy: 'long', roofSign: '#1d4ed8' }, note: '1975年の駅ビル（2・3階を縦格子でおおった箱型）' },
    神戸: { wall: ['#7a4a32', 'stucco'], floors: 2, modern: { win: 'grid', frame: '#f4f1ea', center: { w: 14, extra: 3.4, clock: true }, canopy: 'deep' }, tallWins: 5, note: '1934年の駅舎（中央が高く立ち上がり、白い5連の縦長窓と丸時計）' },
    三ノ宮: { wall: ['#ece6d6', 'stucco'], floors: 11, modern: { win: 'grid', tower: { side: -1, w: 4, extra: 3, white: true }, canopy: 'long', roofSign: '#1d4ed8' }, note: '1981年3月開業の高層駅ビル（左端の白い縦長の塔屋と並んだ小窓）' },
    和歌山: { wall: ['#efede8', 'stucco'], floors: 5, modern: { win: 'few', ribs: true, canopy: 'long', roofSign: '#1d4ed8' }, note: '1968年の百貨店型駅ビル（窓の少ない白い箱、左半分の縦ストライプ）' },
    鳥取: { wall: ['#ecebe6', 'stucco'], floors: 2, modern: { win: 'ribbon', frame: '#1f2937', canopy: 'long', roofSign: '#1d4ed8' }, note: '1978年の高架駅舎（白い2階建て、黒わくの帯窓）' },
    松江: { wall: ['#f1f1ee', 'stucco'], floors: 2, modern: { win: 'ribbon', canopy: 'long', roofSign: '#1d4ed8' }, note: '1978年の高架駅舎（白い横長2階建て、全長の庇）' },
    山口: { wall: ['#8a4a35', 'stucco'], floors: 2, modern: { win: 'few', glassCenter: true, canopy: 'thick', roofSign: '#7a2b22' }, note: '1978年の駅舎（赤茶タイルの壁と中央のガラスの玄関を厚い大屋根がおおう）' },
    徳島: { wall: ['#f1f1ee', 'stucco'], floors: 2, modern: { win: 'few', canopy: 'long', roofSign: '#1d4ed8' }, note: '1936年の白い横長の低い駅舎' },
    高松: { lat: 34.3, wall: ['#cfcfc8', 'stucco'], floors: 4, modern: { win: 'grid', frame: '#f4f1ea', canopy: 'long', roofSign: '#1d4ed8' }, note: '1959年の駅舎（宇高連絡船につながる、白い格子わくの横長4階建て）' },
    松山: { wall: ['#9ec5d6', 'stucco'], floors: 2, modern: { win: 'slit', canopy: 'deep', roofSign: '#b91c1c' }, note: '1953年の駅舎（水色の壁、2階の縦長のすき間窓、深い庇。三角屋根はまだない）' },
    高知: { wall: ['#efede8', 'stucco'], floors: 2, modern: { win: 'ribbon', step: { side: -1, floors: 1, w: 6 }, canopy: 'long', roofSign: '#1d4ed8' }, note: '1971年の駅舎（細長い白壁2階建て、左端だけ一段高い）' },
    佐賀: { wall: ['#8a6a50', 'stucco'], floors: 2, modern: { win: 'ribbon', canopy: 'deep', roofSign: '#1d4ed8' }, note: '1976年の高架駅舎（2階の連続窓、前へ突き出た平屋根の車寄せ）' },
    長崎: { wall: ['#f4f1ea', 'stucco'], roof: ['#5f6f6c', 'corrugated'], kind: 'gable', axis: 'z', rise: 0.55, clockGable: true, porch: { flat: true, w: 14, d: 2.4 }, H: 5.6, note: '1949年の駅舎（正面を向いた大きな白い三角屋根と丸時計）' },
    熊本: { wall: ['#ece6d6', 'stucco'], floors: 3, modern: { win: 'grid', center: { w: 10, extra: 2.4, clock: true }, canopy: 'long' }, note: '1958年の駅舎（白い横長3階建て、中央の玄関の上が高く時計と駅名）' },
    大分: { wall: ['#e6dcc0', 'stucco'], floors: 3, modern: { win: 'grid', canopy: 'long', roofSign: '#1d4ed8' }, note: '1958年の駅ビル（クリーム色の横長3階建て、並んだ四角窓）' },
    宮崎: { wall: ['#f4f1ea', 'stucco'], floors: 1, modern: { win: 'grid', center: { w: 9, extra: 2.2, clock: true }, band: '#1d4ed8', canopy: 'long' }, note: '1938年の白い平屋駅舎（中央が一段高く駅名と時計、駅前のヤシ並木）' },
    西鹿児島: { wall: ['#e9e4d8', 'stucco'], floors: 2, modern: { win: 'grid', center: { w: 10, extra: 3.2 }, canopy: 'deep' }, tallWins: 4, note: '1931年の駅舎（高く堂々とした中央の玄関棟に縦長窓、円形広場のヤシ）' },
    鹿児島: { lat: 31.6, wall: ['#b89a5a', 'stucco'], floors: 2, modern: { win: 'ribbon', canopy: 'long', roofSign: '#1d4ed8' }, note: '1976年の駅舎（2階の大きな連続ガラス窓と黄土色のタイル）' },
    室蘭: { wall: ['#f4f1ea', 'siding'], roof: ['#4a5a6a', 'corrugated'], kind: 'hip', rise: 0.42, floors: 2, dormer: true, porchGable: true, porchClock: true, H: 7.0, note: '1912年の木造2階建ての洋館（寄棟の三角ドーマー2つ、丸時計の破風の車寄せ）' },
    函館: { wall: ['#f1ece2', 'stucco'], roof: ['#4b5563', 'corrugated'], kind: 'gable', rise: 0.38, floors: 2, fgs: [{ w: 11, rise: 0.55, clock: 'blue', white: true }], porch: { flat: true, w: 18, d: 2.6 }, H: 7.2, note: '1942年の大きな木造駅舎（中央の白い大三角に青い大時計、長い庇）' },
    高尾: { wall: ['#3b2a1c', 'siding'], roof: ['#4f6658', 'corrugated'], kind: 'irimoya', rise: 0.55, over: 1.1, porchGable: true, fgs: [{ w: 7, rise: 0.6 }], H: 4.6, note: '1927年の社寺風の木造駅舎（二重の破風と銅板の屋根）' },
    大磯: { wall: ['#f4f1ea', 'stucco'], roof: ['#a8452e', 'kawara'], kind: 'gable', rise: 0.38, fgs: [{ x: 5, w: 6, rise: 0.95, win: 'slits', white: true }], H: 4.4, note: '1925年の洋館風の木造駅舎（右に白い大三角と3本の細窓、赤い洋瓦）' },
    南甲府: { wall: ['#efe6cf', 'stucco'], floors: 2, modern: { win: 'grid', center: { w: 8, extra: 2.2 }, canopy: 'deep' }, archWin: 'small', note: '1928年の旧身延鉄道本社をかねた駅舎（城館風の中央、アーチ窓）' },
    姨捨: { wall: ['#f4f1ea', 'siding'], roof: ['#4b5563', 'corrugated'], kind: 'hip', rise: 0.5, fgs: [{ x: -4, w: 6, rise: 0.6 }], H: 3.9, note: '1934年の山腹の木造駅舎（半切妻の屋根の組み合わせ）' },
    奈良井: { wall: ['#6e4a2e', 'siding'], roof: ['#8a2b22', 'corrugated'], kind: 'gable', rise: 0.38, porch: { rise: 0.5 }, H: 4.0, note: '1909年の宿場町の木造駅舎（赤い切妻屋根と三角の車寄せ）' },
    高山: { wall: ['#e9dcbc', 'stucco'], floors: 2, modern: { win: 'tall', center: { w: 9, extra: 1.6 }, canopy: 'long' }, note: '1934年の大型木造2階建て（ビル風の箱型、2階の縦長窓、長い庇）' },
    亀崎: { wall: ['#4a3524', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'hip', rise: 0.36, over: 1.0, porch: { rise: 0.3 }, H: 4.0, note: '明治の木造駅舎（国鉄最古級、瓦の寄棟と茶色の板張り）' },
    香呂: { wall: ['#efe8d8', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'hip', rise: 0.34, porch: { rise: 0.45, w: 4 }, H: 4.0, note: '1894年の木造平屋（なだらかな瓦の寄棟と小さな三角の車寄せ）' },
    美袋: { wall: ['#6e4a2e', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'gable', rise: 0.36, porch: { rise: 0.45, w: 4 }, H: 4.0, note: '1925年の大正の木造駅舎（瓦の切妻と茶色の板壁）' },
    尾道: { wall: ['#f1ece2', 'stucco'], roof: ['#3f4448', 'kawara'], kind: 'hip', rise: 0.32, fgs: [{ w: 8, rise: 0.4 }], lower: ['#8a8378', 1.0], H: 4.2, note: '1928年の和洋折衷の木造駅舎（横に長い瓦屋根、中央が一段高い）' },
    御来屋: { wall: ['#4a3524', 'siding'], roof: ['#8a4a30', 'kawara'], kind: 'gable', rise: 0.38, veranda: true, H: 4.0, note: '1902年の山陰最古の木造駅舎（赤茶の瓦の切妻、長い軒の庇）' },
    善通寺: { wall: ['#efe6cf', 'stucco'], roof: ['#4b5563', 'kawara'], kind: 'gable', rise: 0.38, porchGable: true, fgs: [{ x: 6, w: 5, rise: 0.7, timber: true }], H: 4.4, note: '1922年の木造駅舎（中央の大きな三角の車寄せ、右の木骨の妻）' },
    折尾: { wall: ['#e8cfc4', 'siding'], roof: ['#4b5563', 'corrugated'], kind: 'hip', rise: 0.4, floors: 2, fgs: [{ w: 5, rise: 0.5, clock: true, white: true }], porch: { round: true, white: true, flat: true, w: 6, d: 3 }, H: 7.0, note: '1916年の洋風木造2階建て（玄関の上の丸時計の破風、円柱の車寄せ）' },
    直方: { wall: ['#f4f1ea', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'hip', rise: 0.42, floors: 2, clerestory: true, porch: { round: true, white: true, rise: 0.4, w: 6 }, H: 6.8, note: '1910年の大きな洋風木造駅舎（瓦の2段の寄棟、円柱の三角破風の車寄せ）' },
    鳥栖: { wall: ['#efe6cf', 'siding'], roof: ['#4b5563', 'corrugated'], kind: 'hip', rise: 0.36, clerestory: true, porch: { rise: 0.38, w: 8, d: 3.2 }, H: 4.8, note: '1903年の大きな洋風木造駅舎（高窓のある2段の屋根、広い三角の車寄せ）' },
    肥前浜: { wall: ['#f4f1ea', 'stucco'], roof: ['#4b5563', 'kawara'], kind: 'hip', rise: 0.5, lower: ['#a98c6a', 1.1], porch: { x: 4, rise: 0.45, w: 4 }, H: 4.0, note: '1930年の木造駅舎（大きな半切妻の屋根、右の2本柱の三角の車寄せ）' },
    上熊本: { wall: ['#4a3524', 'siding'], roof: ['#4b5563', 'corrugated'], kind: 'hip', rise: 0.36, porch: { round: true, rise: 0.75, w: 5 }, H: 4.4, note: '1913年の木造駅舎（横長の寄棟と中央の急な三角の車寄せ）' },
    三角: { wall: ['#f4f1ea', 'stucco'], roof: ['#3f4448', 'kawara'], kind: 'hip', rise: 0.38, fgs: [{ w: 5.5, rise: 1.25, white: true, finial: true }], timber: true, H: 4.6, note: '1903年の木造駅舎（瓦屋根の中央に教会風の急な白い三角と尖塔）' },
    嘉例川: { wall: ['#3a2c22', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'gable', rise: 0.38, porch: { x: 4, rise: 0.3, w: 7, d: 3.4 }, H: 4.0, note: '1903年の鹿児島最古の木造駅舎（無塗装の杉板、瓦の切妻、右の深い車寄せ）' },
    大隅横川: { wall: ['#4a3524', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'gable', rise: 0.38, porch: { x: 3, rise: 0.3, w: 6, d: 3 }, H: 4.0, note: '1903年の木造駅舎（嘉例川駅の兄弟、茶色の板壁と瓦の車寄せ）' },
  };
  const landmarkOf = (name, lat) => { const m = LANDMARKS[name]; return m && (!m.lat || Math.abs(m.lat - lat) < 1) ? m : null; };
  const stationLook = (name, lat, lon, type) => {
    const h = hashName(name), pick = (a, k) => a[(h >>> k) % a.length], ch = (k) => ((h >>> k) & 255) / 255;
    const rg = regionOf(lat, lon), R0 = REGION_LOOK[rg], LM = landmarkOf(name, lat);
    const lk = { region: rg, seed: h, wall: pick(R0.walls, 3), roof: pick(R0.roofs, 7), kind: ch(11) < 0.6 ? 'gable' : 'hip', axis: 'x', rise: R0.rise * (0.9 + ch(13) * 0.25), over: 0.7,
      chimney: ch(15) < R0.chimney, windbreak: ch(17) < R0.windbreak, porch: ch(19) < R0.porch, palm: rg === 'south' && lat < 32.9 && ch(21) < 0.6, pine: rg === 'mild' && ch(23) < 0.35,
      H: 4.0 + ch(5) * 0.8, annex: ch(27) < 0.55 ? (ch(29) < 0.5 ? -1 : 1) : 0, label: R0.label, small: type === 'small' && ch(25) < 0.55 };
    if (type === 'large') { lk.wall = pick([['#cfc8bb', 'stucco'], ['#d6d3c4', 'stucco'], ['#b8b0a2', 'stucco'], ['#e2ddd0', 'stucco'], ['#c9c2b0', 'stucco']], 3); lk.kind = 'flat'; lk.bigVar = h % 3; lk.annex = 0; lk.label = ['鉄筋コンクリートの駅ビル（民衆駅）', '時計の塔屋がある駅ビル', '3階建ての駅ビル（民衆駅）'][lk.bigVar]; }
    if (LM) { const mod = !!LM.modern, nF = LM.floors || 1;
      Object.assign(lk, { wall: LM.wall, roof: LM.roof || ['#9ca3af', 'stucco'], kind: mod ? 'flat' : LM.kind, axis: LM.axis || 'x', rise: LM.rise || 0.4, over: LM.over || 0.7, H: LM.H || (mod ? 3.6 + (nF - 1) * 3.3 + 0.6 : 4.6), chimney: false, windbreak: false, porch: !!LM.porch, annex: 0, bigVar: 0, palm: lk.palm, landmark: LM, label: LM.note }); }
    return lk;
  };
  // 屋根の形（軒の高さ y=0）。gable 切妻・hip 寄棟・pyramid 方形・irimoya 入母屋（寄棟＋上に小さな切妻）。裏からも見えるよう両面
  const roofGeo = (kind, w, d, rise, over) => {
    const W = w / 2 + over, D = d / 2 + over, P0 = [], U0 = [], P1 = [], U1 = []; let P = P0, U = U0; const T3 = (a, b, c) => { P.push(...a, ...b, ...c, ...a, ...c, ...b); U.push(a[0] + a[2], a[1] * 2, b[0] + b[2], b[1] * 2, c[0] + c[2], c[1] * 2, a[0] + a[2], a[1] * 2, c[0] + c[2], c[1] * 2, b[0] + b[2], b[1] * 2); };
    const Q4 = (a, b, c, e) => { T3(a, b, c); T3(a, c, e); };
    if (kind === 'gable') {
      Q4([-W, 0, -D], [W, 0, -D], [W, rise, 0], [-W, rise, 0]); Q4([W, 0, D], [-W, 0, D], [-W, rise, 0], [W, rise, 0]);
      const e = rise * over / D; P = P1; U = U1; for (const x of [-w / 2, w / 2]) T3([x, e, -d / 2], [x, e, d / 2], [x, rise, 0]); P = P0; U = U0; // 妻の三角は壁の色
    } else {
      const r = kind === 'pyramid' ? 0 : Math.max(0, W - D);
      Q4([-W, 0, -D], [W, 0, -D], [r, rise, 0], [-r, rise, 0]); Q4([W, 0, D], [-W, 0, D], [-r, rise, 0], [r, rise, 0]);
      T3([-W, 0, D], [-W, 0, -D], [-r, rise, 0]); T3([W, 0, -D], [W, 0, D], [r, rise, 0]);
      if (kind === 'irimoya') { const y0 = rise * 0.55, w2 = r * 2 + D * 0.5, d2 = D * 0.9, r2 = rise * 0.5; // 上の切妻（妻の三角を壁色でなく屋根色で）
        Q4([-w2 / 2, y0, -d2 / 2], [w2 / 2, y0, -d2 / 2], [w2 / 2, y0 + r2, 0], [-w2 / 2, y0 + r2, 0]); Q4([w2 / 2, y0, d2 / 2], [-w2 / 2, y0, d2 / 2], [-w2 / 2, y0 + r2, 0], [w2 / 2, y0 + r2, 0]);
        for (const x of [-w2 / 2, w2 / 2]) T3([x, y0, -d2 / 2], [x, y0, d2 / 2], [x, y0 + r2, 0]); }
    }
    const mk = (A, B) => { if (!A.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(A), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(B), 2)); g.computeVertexNormals(); return g; };
    return { roof: mk(P0, U0), ends: mk(P1, U1) };
  };
  // 屋根を置く。y＝壁の上端。軒が壁より下がる分だけ下げる。axis 'z' は妻（三角）を正面に向ける
  const putRoof = (scene, lk, w, d, x, y, z, roofM, wallM) => {
    const ax = lk.axis === 'z', ww = ax ? d : w, dd = ax ? w : d, rise = Math.min(dd * lk.rise, 9), D = dd / 2 + lk.over;
    const G2 = roofGeo(lk.kind, ww, dd, rise, lk.over), y0 = y - rise * lk.over / D;
    for (const [g, mm] of [[G2.roof, roofM], [G2.ends, wallM]]) if (g) { const m = new T.Mesh(g, mm); m.position.set(x, y0, z); if (ax) m.rotation.y = Math.PI / 2; scene.add(m); }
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
    const lanes = raw.split(';').map(dec), t = lanes[0], n = t.length; let n1 = 0, n2 = 0; for (const v of t) { if (v >= 2) n2++; else if (v === 1) n1++; }
    // 本数：OSM は複線を1本の線で描くこともあるので、区間の半分以上が2本以上なら区間ぜんぶ複線。少ないときは300m以上続く所だけ複線（交換駅）
    const dbl = n1 + n2 ? n2 / (n1 + n2) >= 0.5 : null, out = new Array(n);
    for (let k = 0; k < n; k++) { if (dbl === null) { out[k] = 0; continue; } if (dbl) { out[k] = Math.max(2, t[k] || 2); continue; } let a = k, b = k; while (a > 0 && t[a - 1] >= 2) a--; while (b < n - 1 && t[b + 1] >= 2) b++; out[k] = t[k] >= 2 && b - a >= 2 ? 2 : 1; }
    lanes[0] = out;
    const x = ((D.x && D.x[key]) || '').split(' ').filter(Boolean).map((q) => ({ p: parseInt(q.slice(0, -2), 36) / 10, kind: q[q.length - 2], cls: +q[q.length - 1] }));
    return (RLC[key] = { lanes, x, dbl }); };
  // v15.74k9 1981年に開通していた高速道路だけ（国土数値情報 N06、jnr1981_hwy）：左右の距離・種類（1 高速道路 / 2 都市高速の高架）と交差
  const HWC = {};
  const hwyEdge = (key) => { if (key in HWC) return HWC[key]; const D = window.JNR_1981_HWY, raw = D && D.e[key]; if (!raw) return (HWC[key] = null); const AL = demAL() || "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~";
    const dec = (st) => { const out = []; let i = 0; while (i < st.length) { const v = AL.indexOf(st[i++]); let n = 0, had = false; while (i < st.length) { const c = st.charCodeAt(i); if (c < 97 || c > 122) break; n = n * 26 + c - 97; i++; had = true; } const k = had ? n + 1 : 1; for (let j = 0; j < k; j++) out.push(v); } return out; };
    const x = ((D.x && D.x[key]) || '').split(' ').filter(Boolean).map((q) => ({ p: parseInt(q.slice(0, -1), 36) / 10, kind: 'H', cls: +q[q.length - 1] }));
    return (HWC[key] = { lanes: raw.split(';').map(dec), x }); };
  const demH = (q) => 4 * Math.sinh((q - 31) / 5.85);
  const demSkyPts = (key) => { if (key in DEMS) return DEMS[key]; const D = window.JNR_1981_DEM, sk = D && D.s[key]; if (!sk) return (DEMS[key] = null); const AL = demAL();
    const pts = sk[1].map((st) => { const out = []; let i = 0; while (i < st.length) { const ch = st[i++]; let n = 0, had = false; while (i < st.length) { const c = st.charCodeAt(i); if (c < 97 || c > 122) break; n = n * 26 + c - 97; i++; had = true; } const k = had ? n + 1 : 1; const v = ch === '~' ? -1 : Math.pow(AL.indexOf(ch) / 62, 2) * 40; for (let j = 0; j < k; j++) out.push(v); } return out; });
    return (DEMS[key] = { ss: sk[0], pts }); };
  // 見上げ角（度、方角は北から5°ごと×3帯）→ 3つの輪の高さ。輪の半径に tan をかけるので、見える角度は本物どおり（強めない）
  const demRings = (ang, beta, urban) => { const D = window.JNR_1981_DEM, ND = D.sky.dirs, N = 240, RR = [150, 175, 205];
    return RR.map((Rr, b) => { const H = new Float32Array(N + 1);
      for (let i = 0; i <= N; i++) { const f = ((((beta + (i / N) * 360) % 360) + 360) % 360) / (360 / ND), j = Math.floor(f) % ND, j2 = (j + 1) % ND, t = f - Math.floor(f), A = ang[b * ND + j], B = ang[b * ND + j2];
        if (A < 0 || B < 0) { H[i] = (A < 0 && B < 0) || (t < 0.5 ? A < 0 : B < 0) ? -1.4 : Math.tan(Math.max(0, A < 0 ? B : A) * Math.PI / 180) * Rr; continue; }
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
    const ang = a.map((x, i) => (x < 0 || b[i] < 0 ? (t < 0.5 ? x : b[i]) : x + (b[i] - x) * t));
    return demRings(ang, R.beta, R.urban || 0); };
  const setRidge = (e, H0) => { const { m, R, N, ROWS } = e, P = m.geometry.attributes.position, C = m.geometry.attributes.color;
    const H = H0, at = (i) => H[((i % N) + N) % N];
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, h = H[i];
      // v15.74k5 山肌の陰影：尾根は明るく谷筋は暗く、斜面の向きで片側に日が当たる、森のまだら
      const cur = h - (at(i - 3) + at(i + 3)) / 2, sl = at(i + 1) - at(i - 1), base = Math.max(0.72, Math.min(1.22, 1 + cur * 0.035)) * Math.max(0.84, Math.min(1.16, 1 + sl * 0.03)) * (0.86 + nz2(i * 0.21 + (e.seed || 0), 3.7) * 0.28), hb = h > 0 ? (nz2(i * 1.9 + (e.seed || 0) * 3, 0.5) - 0.5) * Math.min(1.6, h * 0.08) : 0; // hb：木の並ぶ稜線のでこぼこ
      for (let r = 0; r <= ROWS; r++) { const t = r / ROWS, rr = R - t * t * 22, y = h < 0 ? -2 + t * (h + 2) : -2 + Math.sqrt(t) * (h + 2.3) + (r === ROWS ? hb : 0); P.setXYZ(i * (ROWS + 1) + r, Math.cos(a) * rr, y, Math.sin(a) * rr);
        if (C) { const fold = 0.78 + nz2(i * 0.33 + t * 1.6 + (e.seed || 0), 5.1 + t * 0.4) * 0.44; /* 斜面をくだる尾根と谷のすじ */ const v = (0.62 + 0.38 * t) * base * fold * (0.92 + nz2(i * 0.9 + 11, r * 1.7 + (e.seed || 0)) * 0.16); C.setXYZ(i * (ROWS + 1) + r, v, v * 1.01, v * 0.98); } } }
    P.needsUpdate = true; if (C) C.needsUpdate = true; m.geometry.computeBoundingSphere(); };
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
      const dome = new T.Mesh(new T.CylinderGeometry(240, 240, 260, 32, 1, true), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, toneMapped: false, depthWrite: false }));
      dome.position.y = 40; dome.renderOrder = -2; dome.userData.keep = true; scene.add(dome);
      const stars = new T.Mesh(new T.CylinderGeometry(235, 235, 120, 32, 1, true), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, toneMapped: false, depthWrite: false, transparent: true, map: starTex(), opacity: 0 }));
      stars.position.y = 110; stars.renderOrder = -1; stars.userData.keep = true; scene.add(stars);
      const gc = cv(128, 128), gg = gc.getContext('2d'), gr = gg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.08, 'rgba(255,255,255,.9)'); gr.addColorStop(0.25, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128);
      const glowT = new T.CanvasTexture(gc); glowT.colorSpace = T.SRGBColorSpace; // 太陽のまわりの光のにじみ（朝夕は大きく橙色）
      const glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glowT, transparent: true, blending: 2, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }));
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
    const poleM = mat('#78716c');

    // v15.74z5 地下通路の駅は、階段の穴のところだけ地面と道床をぬく（前は階段の途中に地面の板が見えていた）
    const holes = L.bridge && L.bridge.under ? L.platforms.filter((q) => q.stair).map((q) => [SX0, SX1 + 0.05, q.stair.z0, q.stair.z1]) : [];
    const holed = (x0, x1, z0, z1, fn) => { const hs = holes.filter((h) => h[1] > x0 && h[0] < x1 && h[3] > z0 && h[2] < z1); if (!hs.length) { fn(x0, x1, z0, z1); return; }
      const hx0 = Math.max(x0, Math.min(...hs.map((h) => h[0]))), hx1 = Math.min(x1, Math.max(...hs.map((h) => h[1])));
      if (hx0 > x0) fn(x0, hx0, z0, z1); if (x1 > hx1) fn(hx1, x1, z0, z1);
      let z = z0; for (const h of hs.slice().sort((a, b) => a[2] - b[2])) { const a = Math.max(z0, h[2]); if (a > z) fn(hx0, hx1, z, a); z = Math.max(z, Math.min(z1, h[3])); } if (z1 > z) fn(hx0, hx1, z, z1); };
    const groundM = mat('#6f7f50');
    holed(-250, 250, -250, 250, (a, b, c, d) => { const g = new T.Mesh(new T.PlaneGeometry(b - a, d - c), groundM); g.rotation.x = -Math.PI / 2; g.position.set((a + b) / 2, -1.0, (c + d) / 2); scene.add(g); });
    { const bedM = mat('#6b6255'), bz0 = (4.5 + L.zMax) / 2 - (L.zMax - 4.5 + 6) / 2, bz1 = bz0 + (L.zMax - 4.5 + 6); holed(-130, 130, bz0, bz1, (a, b, c, d) => box(scene, b - a, 0.05, d - c, (a + b) / 2, -1.0, (c + d) / 2, bedM)); }
    const plaza = L.regions.find((r) => r.tag === 'plaza');
    box(scene, plaza.x1 - plaza.x0, 1.0, plaza.z1 - plaza.z0, (plaza.x0 + plaza.x1) / 2, -1.0, (plaza.z0 + plaza.z1) / 2, mat('#9ca3af'));
    if (type === 'small') { const p = L.regions.find((r) => r.tag === 'path'); box(scene, p.x1 - p.x0, 1.0, p.z1 - p.z0, (p.x0 + p.x1) / 2, -1.0, (p.z0 + p.z1) / 2, mat('#a8a29e'));
      box(scene, 0.1, 2.0, 0.1, p.x1 + 0.3, 0, p.z0 - 0.4, poleM); sign(scene, signTex(['⇧ のりば'], { bg: '#1e3a8a', fg: '#fff', w: 256, h: 80 }), 1.0, 0.32, p.x1 + 0.3, 2.05, p.z0 - 0.46, Math.PI, true); } // v15.74z ホームへの坂道の入口

    // 駅前：街灯・赤電話・タクシー・バス停・ポスター
    const lampM = new T.MeshBasicMaterial({ color: '#9ca3af' }); ctx.nightMats.push(lampM);
    for (const x of [-12, 12]) { box(scene, 0.15, 4.5, 0.15, x, 0, plaza.z0 + 4, poleM); box(scene, 0.6, 0.15, 0.3, x, 4.5, plaza.z0 + 4, lampM); if (ctx.pools) ctx.pools.push({ x, y: 0.012, z: plaza.z0 + 4, w: 9, d: 9 }); }
    if (!Q() || type === 'small') box(scene, 0.6, 1.4, 0.5, plaza.x1 - 3, 0, plaza.z0 + 6, mat('#dc2626'));
    if (!Q() || type === 'small') sign(scene, signTex(['公衆電話'], { bg: '#dc2626', fg: '#fff', w: 256, h: 64 }), 0.7, 0.18, plaza.x1 - 3, 1.65, plaza.z0 + 5.74, Math.PI);
    if (Q() && type !== 'small') plazaQ(scene, plaza, type, L.look);
    else if (type !== 'small') {
      const taxi = new T.Group(); box(taxi, 4.4, 1.0, 1.7, 0, -0.6, 0, mat('#f59e0b')); box(taxi, 2.4, 0.6, 1.6, -0.2, 0.4, 0, mat('#fbbf24')); box(taxi, 0.5, 0.25, 0.3, -0.2, 1.0, 0, mat('#ffffff'));
      taxi.position.set(plaza.x0 + 7, 0.0, plaza.z0 + 8); scene.add(taxi);
      box(scene, 0.12, 2.2, 0.12, plaza.x0 + 4, 0, plaza.z1 - 3, poleM);
      sign(scene, signTex(['国鉄バス', { text: 'のりば', size: 30 }], { bg: '#1d4ed8', fg: '#fff', w: 256, h: 160 }), 0.8, 0.5, plaza.x0 + 4, 2.3, plaza.z1 - 3, Math.PI, true);
    } else {
      box(scene, 3.0, 1.6, 0.1, -16, 0, -10, mat('#f8fafc'));
      sign(scene, signTex(['国鉄で行こう', { text: '秋の旅', size: 40 }], { bg: '#b45309', fg: '#fff', w: 256, h: 160 }), 1.2, 0.75, -16, 0.9, -10.06, Math.PI);
    }

    // レール・枕木・架線
    const railM = mat('#57534e'), sleeperM = Q() && type !== 'small' ? mat('#7a756b', 'concrete') : mat('#5b4636'); // 大きな駅の本線はPC（コンクリート）まくら木
    const railTopM = Q() ? (matCache.railTop || (matCache.railTop = new T.MeshStandardMaterial({ color: '#b9b6b0', roughness: 0.32, metalness: 0.75 }))) : railM;
    L.tracks.forEach((t) => {
      box(scene, 260, 0.15, 0.08, 0, -0.95, t.zc - 0.53, railM);
      box(scene, 260, 0.15, 0.08, 0, -0.95, t.zc + 0.53, railM);
      if (Q()) { box(scene, 260, 0.012, 0.06, 0, -0.80, t.zc - 0.53, railTopM); box(scene, 260, 0.012, 0.06, 0, -0.80, t.zc + 0.53, railTopM); }
      for (let x = -120; x <= 120; x += Q() ? 0.9 : 1.8) box(scene, 0.22, 0.08, 2.1, x, -1.0, t.zc, sleeperM);
      if (Q()) box(scene, 260, 0.004, 1.5, 0, -0.951, t.zc, mat('#4a4038', 'oilbed'));
      if (Q()) { // v15.74s 道床：線路ごとに砂利を台形に盛る（肩が斜めに落ちて、線路の列が見分けられる）
        const P = [], U = [], sec = [[-1.95, -1.0], [-1.4, -0.958], [1.4, -0.958], [1.95, -1.0]];
        for (let k = 0; k < 3; k++) { const [z0, y0] = sec[k], [z1, y1] = sec[k + 1], X0 = -130, X1 = 130, a = [X0, y0, t.zc + z0], b = [X1, y0, t.zc + z0], c = [X1, y1, t.zc + z1], d = [X0, y1, t.zc + z1];
          P.push(...a, ...c, ...b, ...a, ...d, ...c); U.push(X0, z0, X1, z1, X1, z0, X0, z0, X0, z1, X1, z1); }
        const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); bg.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); bg.computeVertexNormals();
        scene.add(new T.Mesh(bg, mat('#6b6255')));
      }
      if (electrified) box(scene, 260, 0.03, 0.03, 0, 4.6, t.zc, mat('#292524'));
      if (electrified && Q()) { box(scene, 260, 0.025, 0.025, 0, 5.45, t.zc, mat('#292524')); for (let x = -118; x <= 118; x += 5) box(scene, 0.015, 0.85, 0.015, x, 4.6, t.zc, mat('#292524')); } // ちょう架線とハンガー
    });
    if (electrified) {
      const zs = [L.tracks[0].zc - 2.4, L.zMax + 0.6];
      for (let x = -120; x <= 120; x += 40) {
        zs.forEach((zz) => box(scene, 0.25, 6.0, 0.25, x, -1.0, zz, poleM));
        box(scene, 0.15, 0.2, zs[1] - zs[0], x, 4.9, (zs[0] + zs[1]) / 2, poleM);
      }
    }

    // ホーム
    const platM = mat('#b8b2a7'), edgeM = mat('#f5f5f4'), roofM = mat('#4b5563');
    const up = dirs.find((d) => d.canUp), dn = dirs.find((d) => d.canDown);
    const nmTex = canvasTex(768, 256, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f2937'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#111827'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 110px "Hiragino Mincho ProN","Yu Mincho",serif'; g.fillText(name, w / 2, h * 0.38, w - 60);
      g.fillStyle = '#1d4ed8'; g.fillRect(16, h * 0.68, w - 32, 10);
      g.fillStyle = '#111827'; g.font = `bold 36px ${FONT}`;
      g.textAlign = 'left'; g.fillText(up ? `◀ ${up.shortUp}方面` : '', 30, h * 0.85, w / 2 - 40);
      g.textAlign = 'right'; g.fillText(dn ? `${dn.shortDown}方面 ▶` : '', w - 30, h * 0.85, w / 2 - 40);
    });
    const underSt = L.bridge && L.bridge.under;
    L.platforms.forEach((p) => {
      const zc = (p.z0 + p.z1) / 2;
      if (underSt) { // 地下通路への階段口をあけてホームを置く
        const xa = SX0, xb = SX1 + 0.05, w0 = xa + p.len / 2, w1 = p.len / 2 - xb;
        box(scene, w0, 1.0, p.z1 - p.z0, -p.len / 2 + w0 / 2, -1.0, zc, platM);
        box(scene, w1, 1.0, p.z1 - p.z0, xb + w1 / 2, -1.0, zc, platM);
        if (p.stair.z0 > p.z0) box(scene, xb - xa, 1.0, p.stair.z0 - p.z0, (xa + xb) / 2, -1.0, (p.z0 + p.stair.z0) / 2, platM);
        if (p.z1 > p.stair.z1) box(scene, xb - xa, 1.0, p.z1 - p.stair.z1, (xa + xb) / 2, -1.0, (p.stair.z1 + p.z1) / 2, platM);
      } else box(scene, p.len, 1.0, p.z1 - p.z0, 0, -1.0, zc, platM);
      if (p.concourse) { p.board = null; return; }
      if (p.island) box(scene, p.len, 0.02, 0.3, 0, 0, p.z0 + 0.45, edgeM);
      box(scene, p.len, 0.02, 0.3, 0, 0, p.z1 - 0.45, edgeM);
      if (Q()) { // v15.74s ホームの線路側：へりの笠石（少し出っぱる）と、その下の影
        const cpM = mat('#c9c5ba'), shM = matCache.platShade || (matCache.platShade = new T.MeshStandardMaterial({ color: '#2e2b27', roughness: 1 }));
        for (const [fz, sg] of p.island ? [[p.z0, -1], [p.z1, 1]] : [[p.z1, 1]]) { box(scene, p.len, 0.12, 0.14, 0, -0.12, fz + sg * 0.05, cpM); box(scene, p.len, 0.5, 0.02, 0, -0.95, fz + sg * 0.012, shM); }
      }
      const roofLen = type === 'small' ? 8 : p.len * 0.55;
      const rx = -roofLen * 0.1;
      // v15.74z4 階段の口（x=SX0〜BX1、ホームの中央 stair.z0〜z1）には柱を立てない。跨線橋へのぼる階段は屋根をつき抜けるので、そこだけ屋根をあける
      const st = type !== 'small' && p.stair, inStair = (x, m) => st && x > SX0 - m * 1.9 && x < BX1 + m; // 階段の口の手前は広めにあける
      const cut = st && !underSt ? { x0: SX0 + 2.0, x1: BX1 + 0.3 } : null, rz0 = p.z0 + 0.3, rz1 = p.z1 - 0.3;
      const rpieces = []; const rxa = rx - roofLen / 2, rxb = rx + roofLen / 2;
      if (cut) { rpieces.push([rxa, cut.x0, rz0, rz1], [cut.x1, rxb, rz0, rz1]); if (st.z0 - 0.15 > rz0) rpieces.push([cut.x0, cut.x1, rz0, st.z0 - 0.15]); if (rz1 > st.z1 + 0.15) rpieces.push([cut.x0, cut.x1, st.z1 + 0.15, rz1]); }
      else rpieces.push([rxa, rxb, rz0, rz1]);
      for (const [a, b, c, d] of rpieces) if (b - a > 0.05 && d - c > 0.05) box(scene, b - a, 0.15, d - c, (a + b) / 2, 3.3, (c + d) / 2, roofM);
      if (Q()) { // v15.74s 屋根の裏：ホームの照り返しで明るい塗装の天井と、6mおきのはり（真っ黒な板に見えないように）
        const uM = matCache.roofUnder || (matCache.roofUnder = new T.MeshStandardMaterial({ color: '#cfccc2', roughness: 0.8, emissive: '#5a574e', emissiveIntensity: 0.55 }));
        for (const [a, b, c, d] of rpieces) if (b - a > 0.1 && d - c > 0.1) box(scene, b - a - 0.1, 0.02, d - c - 0.1, (a + b) / 2, 3.27, (c + d) / 2, uM);
        const rw = (p.z1 - p.z0) - 0.7;
        for (let x = rxa + 3; x <= rxb - 2; x += 6) if (!(cut && x > cut.x0 - 0.2 && x < cut.x1 + 0.2)) box(scene, 0.12, 0.22, rw, x, 3.05, zc, mat('#78716c'));
      }
      for (let x = rxa + 3; x <= rxb - 2; x += 6) {
        if (inStair(x, 1.6)) { for (const sg of p.island ? [-1, 1] : [-1]) box(scene, 0.18, 3.3, 0.18, x, 0, zc + sg * 1.65, poleM); continue; } // 階段の両わきに
        box(scene, 0.18, 3.3, 0.18, x, 0, zc, poleM);
        if (inStair(x + 3, 0.3)) continue; tube(x + 3, 3.2, zc - 0.6, 1.2); if (p.island) tube(x + 3, 3.2, zc + 0.6, 1.2); }
      const pn = L.profile && L.profile.names;
      const plabel = pn && p.tracks.some((t) => pn[t]) ? p.tracks.map((t) => ({ text: `${t}番線 ${pn[t] || ''}`, size: 34 })) : [`${p.tracks.join('・')}番線`];
      sign(scene, signTex(plabel, { bg: '#1e3a8a', fg: '#ffffff', w: pn ? 512 : 256, h: pn ? 128 : 96 }), pn ? 3.2 : 1.6, pn ? 0.8 : 0.6, -6, 2.8, zc, 0, true);
      for (const x of type === 'small' ? [9] : [-28, 28]) { // v15.74z5 小さな駅は坂道の上り口（x=-12）をさけて
        sign(scene, nmTex, 3.0, 1.0, x, 1.9, zc, 0, true);
        box(scene, 0.1, 1.4, 0.1, x - 1.4, 0, zc, poleM); box(scene, 0.1, 1.4, 0.1, x + 1.4, 0, zc, poleM);
      }
      if (!Q()) {
        for (const x of [-16, 34]) box(scene, 2.2, 0.45, 0.5, x, 0, zc + (p.island ? 0 : -1.2), mat('#2563eb'));
        box(scene, 0.5, 0.9, 0.5, 40, 0, zc + (p.island ? 0 : -1.4), mat('#16a34a'));
      } else { // ベンチ（板の座面・背もたれ・鉄の脚）、くず入れ、灰皿、時刻表、広告
        const bz = zc + (p.island ? 0 : -1.2);
        for (const x of [-16, 34, -44]) { if (Math.abs(x) > p.len / 2 - 3) continue;
          for (const lx of [-0.9, 0.9]) box(scene, 0.06, 0.42, 0.42, x + lx, 0, bz, mat('#2a2a2a'));
          for (let k = 0; k < 3; k++) box(scene, 2.2, 0.035, 0.12, x, 0.42, bz - 0.15 + k * 0.15, mat('#2563eb'));
          if (!p.island) for (let k = 0; k < 2; k++) box(scene, 2.2, 0.1, 0.03, x, 0.62 + k * 0.16, bz - 0.24, mat('#2563eb'));
        }
        const bin = new T.Mesh(cyl(0.24, 0.22, 0.8, 14), mat('#2f6b3a')); bin.position.set(40, 0.4, zc + (p.island ? 0 : -1.4)); scene.add(bin);
        const binTop = new T.Mesh(cyl(0.25, 0.25, 0.06, 14), mat('#78716c')); binTop.position.set(40, 0.82, bin.position.z); scene.add(binTop);
        const ash = new T.Mesh(cyl(0.04, 0.04, 0.8, 8), mat('#78716c')); ash.position.set(-24, 0.4, zc + (p.island ? 0.6 : -1.5)); scene.add(ash);
        const ashT = new T.Mesh(cyl(0.16, 0.12, 0.12, 14), mat('#c0c4c8')); ashT.position.set(-24, 0.86, ash.position.z); scene.add(ashT);
        if (type !== 'small') { // v15.74s 自動販売機・キヨスク・消火器・水飲み（階段 x=4〜19.5 をよける）
          const pm0 = rx - roofLen / 2 + 6, mid = (t) => { let m = pm0; while (m + 6 <= t + 3) m += 6; return Math.abs(m - t) <= Math.abs(m + 6 - t) || m + 6 + 1.4 > 4 ? m : m + 6; }; // 柱と柱のまん中（柱をよける）
          const kx = mid(-20), vx = kx - 1.95; // v15.74z4 キヨスク・自販機は階段の口（x=4〜）の前をふさがないよう、階段から離して柱のあいだに
          const vz = p.island ? zc : zc - 1.3;
          box(scene, 1.0, 1.8, 0.7, vx, 0, vz, mat('#b91c1c')); box(scene, 1.04, 0.08, 0.74, vx, 1.8, vz, mat('#78716c'));
          if (!ctx.vmTex) { ctx.vmTex = canvasTex(256, 460, (g, w, h) => { g.fillStyle = '#7f1d1d'; g.fillRect(0, 0, w, h); g.fillStyle = '#e5e7eb'; g.fillRect(14, 14, w - 28, 200);
            const cans = ['#dc2626', '#f59e0b', '#16a34a', '#1d4ed8', '#7c2d12', '#e5e7eb', '#0f766e', '#ca8a04'];
            for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { g.fillStyle = cans[(r * 6 + c * 5) % cans.length]; g.fillRect(24 + c * 36, 26 + r * 64, 24, 44); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(27 + c * 36, 30 + r * 64, 4, 36); g.fillStyle = '#ef4444'; g.fillRect(28 + c * 36, 72 + r * 64, 16, 6); }
            g.fillStyle = '#1d4ed8'; g.fillRect(14, 222, w - 28, 40); g.fillStyle = '#fff'; g.font = `bold 26px ${FONT}`; g.textAlign = 'center'; g.fillText('つめた〜い', w / 2, 252);
            g.fillStyle = '#111'; g.fillRect(150, 290, 70, 26); g.fillRect(40, 380, w - 80, 46); g.fillStyle = '#d4d4d8'; g.fillRect(48, 388, w - 96, 30); }); ctx.vmTex.userData.lit = true; }
          sign(scene, ctx.vmTex, 0.9, 1.62, vx, 0.95, vz + 0.36, 0);
          if (type === 'large' || p.island) { // キヨスク（ホームの売店）
            const kz = p.island ? zc : zc - 1.1, kM = mat('#e9e4d8');
            box(scene, 2.6, 1.0, 1.3, kx, 0, kz, kM); box(scene, 2.8, 0.06, 1.5, kx, 1.0, kz, mat('#78716c')); box(scene, 2.6, 0.9, 0.9, kx, 1.06, kz - 0.2, kM); box(scene, 2.9, 0.12, 1.6, kx, 2.2, kz, mat('#b91c1c'));
            if (!ctx.kioskTex) { ctx.kioskTex = signTex(['キヨスク', { text: '新聞・雑誌・たばこ・おみやげ', size: 20 }], { bg: '#b91c1c', fg: '#fff', w: 512, h: 112 }); }
            if (!ctx.newsTex) { ctx.newsTex = canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#f5f0e1'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = ['#fefce8', '#fff', '#fde68a', '#fecaca'][i % 4]; g.fillRect(8 + i * 56, 8, 50, 144); g.fillStyle = i % 3 ? '#111' : '#b91c1c'; g.font = `bold 24px ${FONT}`; g.fillText(['報', '知', '日', '刊', '週', '朝', '毎', '読', '夕'][i], 20 + i * 56, 40); g.fillStyle = '#6b7280'; for (let k = 0; k < 6; k++) g.fillRect(14 + i * 56, 56 + k * 14, 38, 4); } }); }
            sign(scene, ctx.kioskTex, 2.6, 0.55, kx, 1.95, kz + 0.66, 0); sign(scene, ctx.newsTex, 2.4, 0.75, kx, 1.5, kz + 0.26, 0);
          }
          let fx = rx - roofLen / 2 + 3; while (fx + 6 <= -8) fx += 6; fx += 0.28; const fz = zc; // 柱の足元の消火器
          const ext = new T.Mesh(cyl(0.075, 0.075, 0.44, 10), mat('#dc2626')); ext.position.set(fx, 0.22, fz); scene.add(ext);
          box(scene, 0.03, 0.08, 0.03, fx, 0.44, fz, mat('#1c1917'));
          const wx = -34, wz = p.island ? zc - 0.3 : zc - 1.6; // 水飲み
          box(scene, 0.35, 0.8, 0.35, wx, 0, wz, mat('#d6d3d1')); box(scene, 0.6, 0.12, 0.45, wx, 0.8, wz, mat('#c0c4c8'));
          sign(scene, signTex([{ text: '時 刻 表', size: 34 }, { text: '上り・下り　平日', size: 22 }, ...Array.from({ length: 5 }, (_, r) => ({ text: '５ ２０ ４０ ５５　６ ０８ ２５ ４４', size: 18, color: '#334155' }))], { bg: '#f8fafc', fg: '#111827', border: '#1e3a8a', w: 384, h: 420 }), 0.9, 1.0, 22, 1.6, zc + (p.island ? 0.0 : -1.75), 0, true);
          box(scene, 0.08, 1.1, 0.08, 22, 0, zc + (p.island ? 0 : -1.75), mat('#78716c'));
        }
      }
      const boardTex = canvasTex(1024, 256, () => {}); boardTex.userData.lit = true;
      sign(scene, boardTex, 4.2, 1.05, type === 'small' ? 0 : -12, 2.75, zc, 0, true);
      p.board = { tex: boardTex };
    });

    // 跨線橋
    if (L.bridge && L.bridge.under) {
      const B = L.bridge, DH = L.deckH, wallM = mat('#cbd5e1'), stepM = mat('#a8a29e'), tileM = mat('#9ca3af', 'tile');
      const zc0 = B.z0 - 1.5, zc1 = B.z1 + 1.5;
      box(scene, BX1 - SX1 + 0.8, 0.3, zc1 - zc0, (SX1 + BX1) / 2, DH - 0.3, (zc0 + zc1) / 2, tileM);
      box(scene, 0.3, 3.2, zc1 - zc0, BX1 + 0.4, DH, (zc0 + zc1) / 2, wallM);
      box(scene, BX1 - SX1 + 4, 0.3, zc1 - zc0, (SX1 - 3 + BX1 + 0.6) / 2, DH + 3.0, (zc0 + zc1) / 2, mat('#e5e7eb'));
      box(scene, BX1 - SX1 + 0.8, 3.2, 0.3, (SX1 + BX1) / 2, DH, zc0, wallM);
      box(scene, BX1 - SX1 + 0.8, 3.2, 0.3, (SX1 + BX1) / 2, DH, zc1, wallM);
      for (let zz = zc0 + 1.5; zz < zc1; zz += 3) tube((SX1 + BX1) / 2, DH + 2.85, zz, 1.4);
      { // v15.74z4 通路のホーム側の壁（階段の口だけあける）。前は横がぬけて外が見えていた
        const gaps = L.platforms.map((q) => [q.stair.z0, q.stair.z1]).sort((a, b) => a[0] - b[0]); let z = zc0;
        for (const [g0, g1] of gaps) { if (g0 - z > 0.05) box(scene, 0.3, 3.3, g0 - z, SX1 - 0.15, DH, (z + g0) / 2, wallM); z = Math.max(z, g1); }
        if (zc1 - z > 0.05) box(scene, 0.3, 3.3, zc1 - z, SX1 - 0.15, DH, (z + zc1) / 2, wallM);
        for (const [g0, g1] of gaps) box(scene, 0.3, 3.3 - 2.6, g1 - g0, SX1 - 0.15, DH + 2.6, (g0 + g1) / 2, wallM); // 口の上のはり
      }
      const nm = L.profile && L.profile.elevated ? '中央通路（高架下）' : '地下通路';
      for (let zz = zc0 + 8; zz < zc1 - 4; zz += 24) sign(scene, signTex([nm, { text: '各ホームへ', size: 30 }], { bg: '#1e3a8a', fg: '#fff', w: 384, h: 140 }), 1.8, 0.66, BX1 + 0.2, DH + 2.0, zz, -Math.PI / 2);
      L.platforms.forEach((p) => {
        const n = 16, dx = (SX1 - SX0) / n, zc = (p.stair.z0 + p.stair.z1) / 2, wz = p.stair.z1 - p.stair.z0;
        for (let i = 0; i < n; i++) { const top = DH * ((i + 0.5) / n); box(scene, dx + 0.02, top - DH + 0.2, wz, SX0 + dx * (i + 0.5), DH - 0.2, zc, stepM); }
        box(scene, SX1 - SX0, -DH + 1.0, 0.12, (SX0 + SX1) / 2, DH, p.stair.z0, wallM);
        box(scene, SX1 - SX0, -DH + 1.0, 0.12, (SX0 + SX1) / 2, DH, p.stair.z1, wallM);
        box(scene, 0.12, 1.0, wz, SX1 + 0.12, 0, zc, mat('#e7e5e4'));
        const lbl = p.concourse ? '⇩ 各ホームへ' : `⇩ ${p.tracks.join('・')}番線 → 出口`;
        sign(scene, signTex([lbl], { bg: '#1e3a8a', fg: '#fff', w: 384, h: 96 }), 1.8, 0.45, SX0 - 0.3, 2.4, zc, -Math.PI / 2, true);
        if (!p.concourse) sign(scene, signTex([`⇧ ${p.tracks.join('・')}番線`], { bg: '#1e3a8a', fg: '#fff', w: 256, h: 96 }), 1.2, 0.45, SX1 + 0.4, DH + 2.3, zc, Math.PI / 2);
      });
    } else if (L.bridge) {
      const B = L.bridge, wallM = mat('#d6d3d1'), stepM = mat('#a8a29e');
      box(scene, BX1 - SX1, 0.3, B.z1 - B.z0, (SX1 + BX1) / 2, DECK_H - 0.3, (B.z0 + B.z1) / 2, stepM);
      box(scene, BX1 - SX1, 1.1, 0.15, (SX1 + BX1) / 2, DECK_H, B.z0, wallM);
      box(scene, BX1 - SX1, 1.1, 0.15, (SX1 + BX1) / 2, DECK_H, B.z1, wallM);
      box(scene, 0.15, 1.1, B.z1 - B.z0, BX1, DECK_H, (B.z0 + B.z1) / 2, wallM);
      for (let zz = B.z0; zz <= B.z1; zz += 3) { box(scene, 0.15, 1.6, 0.15, BX1, DECK_H + 1.1, zz, poleM); }
      box(scene, BX1 - SX1 + 0.6, 0.2, B.z1 - B.z0 + 0.6, (SX1 + BX1) / 2, DECK_H + 2.7, (B.z0 + B.z1) / 2, roofM);
      for (let zz = B.z0 + 1; zz < B.z1; zz += 3) tube((SX1 + BX1) / 2, DECK_H + 2.55, zz, 1.4);
      L.platforms.forEach((p) => {
        const n = 16, dx = (SX1 - SX0) / n, zc = (p.stair.z0 + p.stair.z1) / 2;
        for (let i = 0; i < n; i++) box(scene, dx + 0.02, ((i + 1) / n) * DECK_H, p.stair.z1 - p.stair.z0, SX0 + dx * (i + 0.5), 0, zc, stepM);
        box(scene, SX1 - SX0, 1.0, 0.1, (SX0 + SX1) / 2, DECK_H / 2, p.stair.z0, wallM);
        box(scene, SX1 - SX0, 1.0, 0.1, (SX0 + SX1) / 2, DECK_H / 2, p.stair.z1, wallM);
        sign(scene, signTex([`⇧ ${p.tracks.join('・')}番線 のりば`], { bg: '#1e3a8a', fg: '#fff', w: 384, h: 96 }), 1.8, 0.45, SX0 - 0.3, 2.4, zc, -Math.PI / 2);
        sign(scene, signTex([`${p.tracks.join('・')}番線 ⇩`], { bg: '#1e3a8a', fg: '#fff', w: 256, h: 96 }), 1.2, 0.45, SX1 + 0.4, DECK_H + 2.35, zc, Math.PI / 2);
      });
    }

    // 駅舎
    if (L.building) {
      const LK = Q() && !L.profile ? L.look : null, LMk = LK && LK.landmark;
      const Bd = L.building, wallM = LK ? mat(LK.wall[0], LK.wall[1]) : mat(Bd.wood ? '#8b5a2b' : ({ brick: '#9a3b2a', stone: '#d6cfc0', concrete: '#cfc8bb' }[Bd.style] || '#e7e5e4')), floorM = Q() && !Bd.wood ? mat('#b8b0a2', 'tile') : mat(Bd.wood ? '#a8a29e' : '#d6d3d1');
      const zf = -Bd.d - 0.5, zb = -1.2, hw = Bd.w / 2, H = LK && (Bd.wood || LMk) ? LK.H : LK && LK.bigVar === 2 ? 10 : Bd.wood ? 4.2 : 7;
      const pitched = LK && LK.kind !== 'flat', twoF = !Bd.wood || (LMk && LMk.floors === 2);
      let RF = null; // 屋根の高さ（煙突などをのせる）
      box(scene, Bd.w, 0.05, Bd.d, 0, -0.04, (zf + zb) / 2, floorM);
      const side = (hw - Bd.doorW / 2);
      box(scene, side, H, 0.3, -hw + side / 2, 0, zf, wallM);
      box(scene, side, H, 0.3, hw - side / 2, 0, zf, wallM);
      box(scene, Bd.doorW, H - 2.8, 0.3, 0, 2.8, zf, wallM);
      const gx0 = Math.min(...L.gate.lanes) - 1.2, gx1 = Math.max(...L.gate.lanes) + 1.2;
      box(scene, gx0 + hw, H, 0.3, (-hw + gx0) / 2, 0, zb, wallM);
      box(scene, hw - gx1, H, 0.3, (gx1 + hw) / 2, 0, zb, wallM);
      box(scene, gx1 - gx0, H - 2.8, 0.3, (gx0 + gx1) / 2, 2.8, zb, wallM);
      box(scene, 0.3, H, Bd.d, -hw, 0, (zf + zb) / 2, wallM);
      box(scene, 0.3, H, Bd.d, hw, 0, (zf + zb) / 2, wallM);
      if (pitched) RF = putRoof(scene, LK, Bd.w, zb - zf, 0, H, (zf + zb) / 2, mat(LK.roof[0], LK.roof[1]), wallM);
      else box(scene, Bd.w + 1.2, 0.4, Bd.d + 1.2, 0, H, (zf + zb) / 2, LK ? mat(['#9ca3af', '#8a8f96', '#a8a29e'][LK.seed % 3]) : mat(Bd.wood ? '#374151' : '#9ca3af'));
      const eaveY = RF ? RF.eave : H; // 正面の軒の高さ
      const winM0 = glass('#94a3b8');
      if (Bd.style === 'brick') { // 赤れんが＋白い帯、両端に台形のドーム屋根（戦災復旧後の姿）
        const wM = mat('#f1ece2'), dM = mat('#3f4a4f');
        [2.6, 5.2].forEach((y) => box(scene, Bd.w + 0.4, 0.35, 0.2, 0, y, zf - 0.2, wM));
        for (const x of [-hw + 3, hw - 3]) { box(scene, 6, 1.6, 6, x, H + 0.4, zf + 3, dM); box(scene, 3.6, 1.2, 3.6, x, H + 2.0, zf + 3, dM); }
        box(scene, 7, 1.8, 6, 0, H + 0.4, zf + 3, dM);
      } else if (Bd.style === 'stone' || Bd.style === 'concrete') {
        box(scene, Bd.w * 0.5, 4.5, Bd.d * 0.6, 0, H + 0.4, (zf + zb) / 2 - 2, wallM);
        for (let x = -Bd.w * 0.25 + 1.5; x <= Bd.w * 0.25 - 1.5; x += 2.5) for (const y of [H + 1.2, H + 3.0]) box(scene, 1.4, 1.0, 0.05, x, y, (zf + zb) / 2 - 2 - Bd.d * 0.3 - 0.03, winM0);
      }
      const winM = Q() ? glass('#94a3b8') : new T.MeshBasicMaterial({ color: '#94a3b8' }); ctx.winMat = winM;
      for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > Bd.doorW / 2 + 1) box(scene, 1.6, 1.3, 0.05, x, 1.2, zf - 0.17, winM);
      const midGap = LMk && LMk.modern ? 999 : LMk && LMk.tallWins ? 7.6 : LMk && LMk.archWin ? 3.2 : 0;
      if (twoF) for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > midGap) box(scene, 1.6, 1.1, 0.05, x, 4.6, zf - 0.17, winM);
      if (H >= 9.5 && !LMk) for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > 5.5) box(scene, 1.6, 1.1, 0.05, x, 8.0, zf - 0.17, winM);
      if (Q()) { // v15.74s 窓わく・窓台・腰・ひさし・雨どい・ポスター（のっぺりした箱に見えないように）
        const frM = mat(Bd.wood ? '#4a3524' : '#e9e4d8'), sillM = mat(Bd.wood ? '#3b2a1c' : '#b8b2a7'), z = zf - 0.21;
        const frame = (x, y, w, h) => { box(scene, w + 0.24, 0.09, 0.09, x, y + h, z, frM); box(scene, w + 0.34, 0.07, 0.24, x, y - 0.07, zf - 0.26, sillM);
          for (const sx of [-1, 1]) box(scene, 0.09, h, 0.09, x + sx * (w / 2 + 0.05), y, z, frM);
          box(scene, 0.05, h, 0.06, x, y, z + 0.015, frM); box(scene, w, 0.05, 0.06, x, y + h * 0.6, z + 0.015, frM); };
        for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > Bd.doorW / 2 + 1) frame(x, 1.2, 1.6, 1.3);
        if (twoF) for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > midGap) frame(x, 4.6, 1.6, 1.1);
        if (H >= 9.5 && !LMk) for (let x = -hw + 2; x <= hw - 2; x += 3) if (Math.abs(x) > 5.5) frame(x, 8.0, 1.6, 1.1);
        const kM = mat(Bd.wood ? '#3b2a1c' : '#6b625a');
        for (const sx of [-1, 1]) box(scene, side, Bd.wood ? 0.9 : 0.65, 0.12, sx * (hw - side / 2), 0, zf - 0.2, kM);
        const dpM = mat('#57534e');
        for (const x of [-hw + 0.25, hw - 0.25]) box(scene, 0.12, H, 0.12, x, 0, zf - 0.3, dpM);
        if (!(LK && LK.axis === 'z')) box(scene, Bd.w + (RF ? 2 * LK.over : 1.2), 0.14, 0.16, 0, eaveY - 0.08, zf - (RF ? LK.over : 0.7), dpM);
        if (!Bd.wood) { const cM = mat('#d6d3d1'), cw = Bd.doorW + 2.4; box(scene, cw, 0.2, 2.6, 0, 3.0, zf - 1.3, cM); box(scene, cw, 0.35, 0.08, 0, 2.85, zf - 2.6, mat('#e9e4d8')); tube(-cw / 4, 2.94, zf - 1.3, 1.2); tube(cw / 4, 2.94, zf - 1.3, 1.2); }
        const px = Bd.doorW / 2 + 0.9;
        sign(scene, signTex([{ text: 'いい日旅立ち', size: 44 }, { text: '日本国有鉄道', size: 24 }], { bg: '#b45309', fg: '#fff7ed', w: 256, h: 360 }), 0.75, 1.05, -px, 1.5, zf - 0.17, Math.PI);
        sign(scene, signTex([{ text: 'フルムーン', size: 40 }, { text: '夫婦で旅を', size: 28 }], { bg: '#1e3a8a', fg: '#fde68a', w: 256, h: 360 }), 0.75, 1.05, px, 1.5, zf - 0.17, Math.PI);
      }
      sign(scene, signTex(['出 入 口'], { bg: '#1e3a8a', fg: '#fff', w: 256, h: 72 }), Math.min(1.6, Bd.doorW * 0.5 + 0.4), 0.42, 0, 2.62, zf - 0.32, Math.PI); // v15.74z 入口をはっきり
      const nmY = RF ? Math.min(H - 1.0, Math.max(3.05, eaveY - 1.05)) : H - 1.0, nmW = RF ? Math.min(Bd.w * 0.45, 6.5) : Math.min(Bd.w * 0.6, 9);
      if (!(LMk && (LMk.porchGable || LMk.modern))) sign(scene, signTex([{ text: `${name}駅`, serif: Bd.wood || !!LMk }], { bg: Bd.wood || LMk ? '#f5f0e1' : '#ffffff', fg: '#111827', border: '#1f2937', w: 768, h: 192 }), nmW, RF ? nmW * 0.25 : 1.6, 0, nmY, zf - 0.22, Math.PI);
      if (!Bd.wood && !(LMk && LMk.modern)) sign(scene, signTex(['日本国有鉄道'], { bg: '#1d4ed8', fg: '#fff', w: 512, h: 96 }), 4, 0.75, 0, H - 2.3, zf - 0.2, Math.PI);
      const ceilH = Math.min(H, 4.2) - 0.1;
      box(scene, Bd.w, 0.1, Bd.d, 0, ceilH, (zf + zb) / 2, Q() ? (matCache.ceil || (matCache.ceil = new T.MeshStandardMaterial({ color: '#ece9e2', roughness: 0.85, emissive: '#4a4740', emissiveIntensity: 0.6 }))) : mat('#f5f5f4'));
      for (let x = -hw + 3; x < hw - 2; x += 5) for (let zz = zf + 3; zz < zb - 1; zz += 4) tube(x, ceilH - 0.08, zz, 1.4);
      const tk = L.ticket;
      if (tk.machines) {
        const scr = new T.MeshBasicMaterial({ color: '#0f766e' });
        for (let i = 0; i < 4; i++) { box(scene, 0.5, 1.6, 0.9, -hw + 0.4, 0, tk.z - 2 + i * 1.2, mat('#e5e7eb')); box(scene, 0.05, 0.5, 0.6, -hw + 0.66, 1.0, tk.z - 2 + i * 1.2, scr); }
        sign(scene, signTex(['きっぷうりば', { text: '自動券売機・みどりの窓口', size: 30 }], { bg: '#065f46', fg: '#fff', w: 512, h: 160 }), 3, 0.95, -hw + 0.25, 2.8, tk.z, Math.PI / 2);
        sign(scene, signTex(['みどりの窓口'], { bg: '#15803d', fg: '#fff', w: 384, h: 96 }), 2.4, 0.6, -hw + 0.25, 2.8, tk.z - 5, Math.PI / 2);
      } else {
        box(scene, 0.6, 1.1, 3.2, -hw + 0.6, 0, tk.z, mat('#7c5a3a'));
        sign(scene, signTex(['出札', { text: 'きっぷうりば', size: 34 }], { bg: '#f5f0e1', fg: '#111827', border: '#7c5a3a', w: 384, h: 160 }), 1.8, 0.75, -hw + 0.25, 2.3, tk.z, Math.PI / 2);
        person(scene, -hw - 0.2, tk.z, Math.PI / 2, { body: '#1e3a5f', cap: '#1e3a5f' });
      }
      const lines = dirs.slice(0, 4).map((d) => `${d.line.name}：${d.shortUp} ⇔ ${d.shortDown}`);
      sign(scene, signTex([{ text: '路 線 案 内', size: 44 }, ...lines.map((f) => ({ text: f, size: 26 }))], { bg: '#fafaf9', fg: '#111827', border: '#57534e', w: 768, h: 320 }), 4.2, 1.75, -hw + 0.25, 2.6, tk.z + (tk.machines ? 4.2 : 3.2), Math.PI / 2);
      const latchM = mat('#e7e5e4');
      const latchXs = new Set(); L.gate.lanes.forEach((x) => { latchXs.add((x - 0.75).toFixed(2)); latchXs.add((x + 0.75).toFixed(2)); });
      [...latchXs].map(Number).forEach((x) => box(scene, 0.55, 1.0, 1.4, x, 0, -1.3, latchM));
      L.gate.lanes.forEach((x) => person(scene, x + 0.75, -0.6, Math.PI, { body: '#1e3a5f', cap: '#1e3a5f' }));
      sign(scene, signTex(['改 札 口'], { bg: '#1e3a8a', fg: '#fff', w: 384, h: 96 }), 2.2, 0.55, (gx0 + gx1) / 2, 3.15, zb - 0.2, Math.PI);
      ctx.clockTex = canvasTex(128, 128, () => {}); ctx.clockTex.userData.lit = true;
      sign(scene, ctx.clockTex, 0.8, 0.8, gx1 + 1.2, 3.1, zb - 0.2, Math.PI);
      ctx.hallBoardTex = canvasTex(1024, 384, () => {}); ctx.hallBoardTex.userData.lit = true;
      sign(scene, ctx.hallBoardTex, type === 'large' ? 5.6 : 4.2, type === 'large' ? 2.1 : 1.58, gx0 - (type === 'large' ? 3.2 : 2.4), 2.75, zb - 0.2, Math.PI);
      if (!Q()) box(scene, 3.2, 0.45, 0.6, hw - 3, 0, -Bd.d / 2 - 1, mat('#7c5a3a'));
      if (!Bd.wood && !Q()) box(scene, 0.8, 0.8, 0.8, hw - 1.5, 0, -Bd.d / 2 + 2, mat('#78716c'));
      if (Q()) { // v15.74s 駅舎の内壁：下はタイル（木造は腰板）、上はしっくい（外のれんがや下見板が中から見えないように）
        const lowM = Bd.wood ? mat('#5b4636') : mat('#cbd5e1'), upM = mat('#e9e4d8'), lh = Bd.wood ? 1.0 : 1.2, t = 0.03, ch = ceilH;
        const pan = (w, x0, z0, rot, y0, y1, m) => { if (w <= 0.05 || y1 - y0 <= 0.05) return; if (rot) box(scene, t, y1 - y0, w, x0, y0, z0, m); else box(scene, w, y1 - y0, t, x0, y0, z0, m); };
        const zfI = zf + 0.17, zbI = zb - 0.17, dl = Bd.doorW / 2;
        for (const [a, b] of [[-hw, -dl], [dl, hw]]) { pan(b - a, (a + b) / 2, zfI, false, 0, lh, lowM); }
        pan(Bd.w, 0, zfI, false, 2.85, ch, upM);
        for (const [a, b] of [[-hw, gx0], [gx1, hw]]) { pan(b - a, (a + b) / 2, zbI, false, 0, lh, lowM); pan(b - a, (a + b) / 2, zbI, false, lh, ch, upM); }
        pan(gx1 - gx0, (gx0 + gx1) / 2, zbI, false, 2.85, ch, upM);
        for (const sx of [-1, 1]) { const x = sx * (hw - 0.17), d = zb - zf; pan(d, x, (zf + zb) / 2, true, 0, lh, lowM); pan(d, x, (zf + zb) / 2, true, lh, ch, upM); }
      }
      if (Q()) { // v15.74s 待合：背中合わせの木の長いす、コインロッカー、伝言板、くず入れと灰皿
        const wdM = mat('#7c5a3a'), irM = mat('#2a2a2a');
        for (const [bz, f] of [[zf + 2.3, 1], [zf + 3.0, -1]]) { const bx = hw - 3.6;
          for (const lx of [-1.4, 0, 1.4]) box(scene, 0.06, 0.42, 0.4, bx + lx, 0, bz, irM);
          for (let k = 0; k < 3; k++) box(scene, 3.2, 0.035, 0.12, bx, 0.42, bz - 0.14 + k * 0.14, wdM);
          for (let k = 0; k < 2; k++) box(scene, 3.2, 0.11, 0.03, bx, 0.6 + k * 0.17, bz - f * 0.24, wdM); }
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
        const dx = Math.min(hw - 1.6, gx1 + 3.4); sign(scene, ctx.dengonTex, 1.7, 1.0, dx, 1.55, zb - 0.2, Math.PI);
        const bin = new T.Mesh(cyl(0.24, 0.22, 0.8, 14), mat('#2f6b3a')); bin.position.set(-hw + 1.2, 0.4, zb - 0.7); scene.add(bin);
        const ash = new T.Mesh(cyl(0.04, 0.04, 0.8, 8), mat('#78716c')); ash.position.set(-hw + 1.9, 0.4, zb - 0.7); scene.add(ash);
        const ashT = new T.Mesh(cyl(0.16, 0.12, 0.12, 14), mat('#c0c4c8')); ashT.position.set(-hw + 1.9, 0.86, zb - 0.7); scene.add(ashT);
      }
      else { box(scene, 0.7, 1.0, 0.7, hw - 1.8, 0, -Bd.d / 2 + 2, mat('#1f2937')); box(scene, 0.12, 2.2, 0.12, hw - 1.8, 1.0, -Bd.d / 2 + 2, mat('#374151')); }
      if (L.profile) {
        const P = L.profile;
        sign(scene, signTex([{ text: 'の り ば 案 内', size: 42 }, ...P.rows.filter((r) => !r.t).map((r) => { const ts = r.i || r.s || r.e; return { text: ts.map((t) => `${t}番線 ${P.names[t] || ''}`).join('　'), size: 22 }; }).slice(0, 10)], { bg: '#fafaf9', fg: '#111827', border: '#1e3a8a', w: 1024, h: 560 }), 5.6, 3.06, hw - 0.25, 2.4, -Bd.d / 2 - 4.5, -Math.PI / 2);
        sign(scene, signTex([{ text: 'ご 案 内', size: 40 }, ...P.notices.map((n) => ({ text: n, size: 22 }))], { bg: '#1e3a8a', fg: '#fff', w: 1024, h: 300 }), 5.0, 1.46, hw - 0.25, 3.0, -Bd.d / 2 + 2.6, -Math.PI / 2);
      }
      if (L.kiosk) {
        if (!Q()) { box(scene, 2.6, 1.1, 1.4, L.kiosk.x, 0, L.kiosk.z, mat('#f97316'));
        sign(scene, signTex(['KIOSK'], { bg: '#f97316', fg: '#fff', w: 256, h: 96 }), 2.2, 0.6, L.kiosk.x, 2.3, L.kiosk.z - 0.72, Math.PI); }
        else { const kx = L.kiosk.x, kz = L.kiosk.z, kM = mat('#e9e4d8'); // ホームのキヨスクと同じ作り（入口の方を向く）
          box(scene, 2.6, 1.0, 1.3, kx, 0, kz, kM); box(scene, 2.8, 0.06, 1.5, kx, 1.0, kz, mat('#78716c')); box(scene, 2.6, 0.9, 0.9, kx, 1.06, kz + 0.2, kM); box(scene, 2.9, 0.12, 1.6, kx, 2.2, kz, mat('#b91c1c'));
          if (!ctx.kioskTex) ctx.kioskTex = signTex(['キヨスク', { text: '新聞・雑誌・たばこ・おみやげ', size: 20 }], { bg: '#b91c1c', fg: '#fff', w: 512, h: 112 });
          sign(scene, ctx.kioskTex, 2.6, 0.55, kx, 1.95, kz - 0.66, Math.PI);
          if (ctx.newsTex) sign(scene, ctx.newsTex, 2.4, 0.75, kx, 1.5, kz - 0.26, Math.PI); }
        sign(scene, signTex(['立ちそば・うどん'], { bg: '#7f1d1d', fg: '#fff', w: 384, h: 96 }), 2.4, 0.6, hw - 0.25, 2.4, -4, -Math.PI / 2);
      }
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
          else putRoof(scene, { kind: 'gable', axis: 'z', rise: PO.rise || (LMk ? 0.28 : 0.42), over: 0.35 }, pw, pd, px, ph + 0.1, pz, mat(LK.roof[0], LK.roof[1]), PO.white ? white : wallM);
        }
        if (LK.bigVar === 1 && !Bd.wood) { // 駅ビルの中央の塔屋と時計
          box(scene, 8, 5.1, 5, 0, H - 0.1, zc - 1, wallM); // v15.74z5 屋上から上だけ（前は地面から立ち、駅舎の中の通り道に大きな箱があった） box(scene, 8.4, 0.3, 5.4, 0, H + 5, zc - 1, mat('#9ca3af'));
          if (ctx.clockTex) { const fr = new T.Mesh(cyl(1.1, 1.1, 0.1, 28), mat('#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(0, H + 3.2, zc - 3.55); scene.add(fr); sign(scene, ctx.clockTex, 1.9, 1.9, 0, H + 3.2, zc - 3.62, Math.PI); } }
        if (!LMk && LK.annex) { // 横の平屋（駅務室・荷物扱所）。片側だけに低く付く
          const sx = LK.annex, aw = 4 + (LK.seed % 3), ad = Math.min(8, zb - zf - 2), ah = Math.max(2.8, H - 1.2), ax = sx * (hw + aw / 2), az = zf + 0.6 + ad / 2;
          box(scene, aw, ah, ad, ax, 0, az, wallM); box(scene, aw, 0.7, 0.06, ax, 0, az - ad / 2 - 0.04, mat('#3b2a1c'));
          box(scene, 1.4, 1.1, 0.05, ax - sx * 0.4, 1.2, az - ad / 2 - 0.05, winM); box(scene, 0.9, 2.1, 0.05, ax + sx * (aw / 2 - 0.8), 0, az - ad / 2 - 0.05, mat('#4a3524'));
          putRoof(scene, Object.assign({}, LK, { axis: 'x', kind: 'hip', rise: 0.24, over: 0.4 }), aw, ad, ax, ah, az, mat(LK.roof[0], LK.roof[1]), wallM);
        }
        const LMx = LMk || {};
        if (LMx.modern) { // 鉄筋の駅ビル（民衆駅など）：階ごとの窓の並び・帯・庇・塔屋・屋上の看板
          const M = LMx.modern, nF = LMx.floors || 2, frM = mat(M.frame || '#e9e4d8'), fy = (k) => 3.6 + (k - 1) * 3.3, zW = zf - 0.17;
          const row = (x0, x1, k, st, zz) => { const z = zz == null ? zW : zz, y = fy(k) + 0.8, w = x1 - x0, cx = (x0 + x1) / 2; if (w < 1) return;
            if (st === 'ribbon') { box(scene, w, 1.45, 0.05, cx, y, z, winM); for (let x = x0; x <= x1 + 0.01; x += 1.6) box(scene, 0.08, 1.45, 0.07, x, y, z - 0.03, frM); box(scene, w + 0.2, 0.12, 0.25, cx, y - 0.12, z - 0.08, frM); }
            else if (st === 'louver') { box(scene, w, 2.4, 0.05, cx, fy(k) + 0.45, z, winM); for (let x = x0; x <= x1 + 0.01; x += 0.5) box(scene, 0.1, 2.7, 0.35, x, fy(k) + 0.3, z - 0.18, frM); }
            else if (st === 'slit') { for (let x = x0 + 0.4; x <= x1 - 0.3; x += 1.1) box(scene, 0.42, 2.2, 0.05, x, fy(k) + 0.5, z, winM); }
            else if (st === 'few') { for (const x of [x0 + 1.6, x1 - 1.6]) box(scene, 1.4, 1.1, 0.05, x, y, z, winM); }
            else if (st === 'tall') { for (let x = x0 + 1.0; x <= x1 - 0.8; x += 2.0) { box(scene, 0.95, 2.1, 0.05, x, fy(k) + 0.6, z, winM); box(scene, 1.1, 0.1, 0.14, x, fy(k) + 0.52, z - 0.06, frM); } }
            else { for (let x = x0 + 1.2; x <= x1 - 1.0; x += 2.4) { box(scene, 1.5, 1.3, 0.05, x, y, z, winM); box(scene, 1.66, 0.1, 0.14, x, y - 0.08, z - 0.06, frM); } } };
          const rx1 = M.ribs ? -0.6 : hw - 0.8; // 駅前から見て +x が左。縦の凹凸は左半分
          for (let k = 2; k <= nF; k++) row(-hw + 0.8, rx1, k, M.win);
          if (M.ribs) for (let x = 0.4; x < hw; x += 0.9) box(scene, 0.35, H - 3.4, 0.3, x, 3.2, zf - 0.3, frM); // 縦の凹凸の壁
          if (M.stripes) for (let k = 2; k <= nF; k++) box(scene, Bd.w + 0.2, 0.45, 0.14, 0, fy(k) - 0.1, zf - 0.22, mat(M.stripes));
          if (M.band) box(scene, Bd.w + 0.2, 0.7, 0.14, 0, H - 0.9, zf - 0.22, mat(M.band));
          box(scene, Bd.w + 0.3, 0.3, 0.3, 0, H - 0.2, zf - 0.15, frM); // 屋上の縁
          if (M.canopy) { const thick = M.canopy === 'thick', deep = M.canopy === 'deep' || thick, cl = M.canopy === 'long' || thick ? Bd.w + 1.2 : dW + 9, cd = deep ? 4.2 : 2.6, cM = mat(M.canopyColor || '#e5e2da');
            box(scene, cl, thick ? 0.8 : 0.28, cd, 0, thick ? 3.0 : 3.1, zf - cd / 2, cM); if (M.canopyColor) box(scene, cl, 0.35, 0.06, 0, 3.05, zf - cd - 0.03, cM);
            if (deep) for (const sx of [-1, 1]) for (const xx of [dW / 2 + 0.6, cl / 2 - 0.8]) if (xx < cl / 2) { const c = new T.Mesh(cyl(0.16, 0.16, 3.1, 10), frM); c.position.set(sx * xx, 1.55, zf - cd + 0.4); scene.add(c); } }
          if (M.glassCenter) { const gw = dW + 4, sw = (gw - dW) / 2; for (const sg of [-1, 1]) box(scene, sw, 2.9, 0.05, sg * (dW / 2 + sw / 2), 0.1, zf - 0.26, winM); box(scene, dW, 0.5, 0.05, 0, 2.5, zf - 0.26, winM); // v15.74z5 戸口はあける
            for (let x = -gw / 2; x <= gw / 2 + 0.01; x += 1.2) if (Math.abs(x) > dW / 2 - 0.05) box(scene, 0.07, 2.9, 0.08, x, 0.1, zf - 0.3, frM); }
          const tws = M.tower ? (M.tower2 ? [M.tower.side, -M.tower.side] : [M.tower.side]) : [];
          for (const sd of tws) { const t = M.tower, tw = t.w || 5, tx = -sd * (hw - tw / 2), th = H + t.extra, tM = t.white ? mat('#f4f1ea', 'stucco') : wallM; // 塔屋
            box(scene, tw, th - 4.15, 7, tx, 4.15, zf + 3.4, tM); box(scene, tw + 0.3, 0.3, 7.3, tx, th, zf + 3.4, frM);
            for (let y = 4.4; y < th - 1.2; y += 3.3) box(scene, Math.min(1.4, tw - 1.4), 1.3, 0.05, tx, y, zf - 0.18, winM);
            if (t.sign) sign(scene, signTex([`${name}駅`], { bg: '#ffffff', fg: '#1e3a8a', border: '#1e3a8a', w: 192, h: 640 }), Math.min(1.6, tw - 1.4), 5.3, tx, th - 3.4, zf - 0.2, Math.PI); }
          if (M.step) { const sw = M.step.w || hw, sx = -M.step.side * (hw - sw / 2), ex = M.step.floors * 3.3; box(scene, sw, ex, Bd.d, sx, H - 0.6, zc, wallM); box(scene, sw + 0.3, 0.3, Bd.d + 0.3, sx, H - 0.6 + ex, zc, frM);
            for (let k = nF + 1; k <= nF + M.step.floors; k++) row(sx - sw / 2 + 0.8, sx + sw / 2 - 0.8, k, M.win, zf - 0.17); }
          const C = M.center;
          if (C) { const cw = C.w || 10, cy = H + C.extra / 2; box(scene, cw, C.extra + 0.1, 7, 0, H - 0.1, zf + 3.4, wallM); box(scene, cw + 0.3, 0.3, 7.3, 0, H + C.extra, zf + 3.4, frM); // 中央の高い部分に駅名と時計
            const nw = Math.min(cw - (C.clock ? 3.4 : 1.6), 8), nh = Math.min(nw / 4, C.extra * 0.7);
            sign(scene, signTex([{ text: `${name}駅`, serif: true }], { bg: '#f8f6f0', fg: '#111827', border: '#1f2937', w: 768, h: 192 }), nw, nh, C.clock ? -1.2 : 0, cy, zf - 0.17, Math.PI);
            if (C.clock && ctx.clockTex) { const r = Math.min(0.85, C.extra * 0.32), cx = cw / 2 - 1.3; const fr = new T.Mesh(cyl(r + 0.1, r + 0.1, 0.1, 24), mat('#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(cx, cy, zf - 0.15); scene.add(fr); sign(scene, ctx.clockTex, r * 1.7, r * 1.7, cx, cy, zf - 0.22, Math.PI); } }
          else if (M.roofSign) { const sw = Math.min(11, Bd.w * 0.42), sh = sw * 0.2, sx = -(M.signX || 0) * hw, ty = H + (M.step && sx * M.step.side < 0 ? M.step.floors * 3.3 : 0); // 屋上の駅名看板
            for (const k of [-1, 1]) box(scene, 0.15, 0.7, 0.15, sx + k * sw * 0.35, ty, zf + 1.0, frM);
            sign(scene, signTex([`${name}駅`], { bg: M.roofSign, fg: '#ffffff', w: 768, h: 154 }), sw, sh, sx, ty + 0.7 + sh / 2, zf + 1.0, Math.PI);
            if (M.roofClock && ctx.clockTex) sign(scene, ctx.clockTex, sh * 1.1, sh * 1.1, sx + sw / 2 + sh, ty + 0.7 + sh / 2, zf + 1.0, Math.PI); }
          else if (!M.tower || !M.tower.sign) sign(scene, signTex([`${name}駅`], { bg: '#ffffff', fg: '#111827', border: '#1f2937', w: 768, h: 192 }), 6, 1.5, 0, H - 1.2, zf - 0.22, Math.PI);
        }
        if (LMx.floors === 2) box(scene, Bd.w + 0.3, 0.3, 0.12, 0, 3.9, zf - 0.2, Bd.wood ? dk : white); // 1階と2階の間の帯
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
          if (ctx.clockTex) sign(scene, ctx.clockTex, 1.1, 1.1, 0, ty + 1.5, zc - 2.02, Math.PI); }
        if (LMx.clockTower && RF) { const ty = RF.top - 1.2, tw = 2.4; box(scene, tw, 3.0, tw, 0, ty, zc, wallM); // 屋根の中央の時計塔（とんがり帽子）
          const c = new T.Mesh(cyl(0, 2.0, 2.6, 4), mat(LK.roof[0], LK.roof[1])); c.rotation.y = Math.PI / 4; c.position.set(0, ty + 3.0 + 1.3, zc); scene.add(c);
          if (ctx.clockTex) { const fr = new T.Mesh(cyl(0.85, 0.85, 0.1, 24), mat('#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(0, ty + 1.9, zc - tw / 2 - 0.04); scene.add(fr); sign(scene, ctx.clockTex, 1.4, 1.4, 0, ty + 1.9, zc - tw / 2 - 0.11, Math.PI); } }
        if (LMx.chigi && RF) { const r = Math.max(0.5, (Bd.w - (zb - zf)) / 2) + 0.4; for (const sx of [-1, 1]) for (const a of [-0.45, 0.45]) { const m = new T.Mesh(boxGeo(0.14, 2.0, 0.14), dk); m.position.set(sx * r, RF.top + 0.5, zc); m.rotation.x = a; scene.add(m); } } // 千木
        if (LMx.porchClock && ctx.clockTex) { const pd = 4.2; const fr = new T.Mesh(cyl(0.6, 0.6, 0.1, 24), white); fr.rotation.x = Math.PI / 2; fr.position.set(0, 5.6, zf - pd - 0.08); scene.add(fr); sign(scene, ctx.clockTex, 1.0, 1.0, 0, 5.6, zf - pd - 0.15, Math.PI); }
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
        if (LMx.clockGable && RF && ctx.clockTex) { const y = H + RF.rise * 0.4; const fr = new T.Mesh(cyl(0.72, 0.72, 0.1, 28), mat('#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(0, y, zf - 0.2); scene.add(fr); sign(scene, ctx.clockTex, 1.2, 1.2, 0, y, zf - 0.27, Math.PI); }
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
            if (ctx.clockTex) { const fr = new T.Mesh(cyl(0.7, 0.7, 0.1, 24), mat('#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(0, RF.eave + 0.45, zf - 0.68); scene.add(fr); sign(scene, ctx.clockTex, 1.2, 1.2, 0, RF.eave + 0.45, zf - 0.75, Math.PI); } } } // 付け柱
        for (const g of (LMx.fgs || (LMx.frontGable ? [{}] : []))) if (RF) { // 正面の妻（屋根から張り出す三角）。時計・窓・木骨・尖塔を付けられる
          const gw = g.w || (LK.axis === 'z' ? 6 : 7.5), gx = g.x != null ? -g.x : LK.axis === 'z' ? hw - 4 : 0, gr = g.rise || (LK.axis === 'z' ? 0.5 : 0.75), gm = g.white ? white : wallM, y0 = eaveY - 0.2, fz = zf - 0.6;
          const gR = putRoof(scene, { kind: 'gable', axis: 'z', rise: gr, over: 0.3 }, gw, 3.2, gx, y0, zf + 1.0, mat(LK.roof[0], LK.roof[1]), gm);
          if (LK.axis !== 'z') box(scene, gw, 0.6, 0.3, gx, eaveY - 0.8, zf - 0.45, gm);
          const gy = y0 + gR.rise * 0.3;
          if (g.clock && ctx.clockTex) { const r = Math.min(0.85, gw * 0.12); const fr = new T.Mesh(cyl(r + 0.12, r + 0.12, 0.1, 28), mat(g.clock === 'blue' ? '#1d4ed8' : '#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(gx, gy, fz - 0.05); scene.add(fr); sign(scene, ctx.clockTex, r * 1.7, r * 1.7, gx, gy, fz - 0.12, Math.PI); }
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
          if (ctx.clockTex && !LMx.modern) { const fr = new T.Mesh(cyl(0.75, 0.75, 0.1, 24), mat('#1f2937')); fr.rotation.x = Math.PI / 2; fr.position.set(aw / 2 + 2.6, H - 1.6, zf - 0.2); scene.add(fr); sign(scene, ctx.clockTex, 1.3, 1.3, aw / 2 + 2.6, H - 1.6, zf - 0.27, Math.PI); } }
        const nTW = LMx.tallWins === true ? 6 : LMx.tallWins || 0;
        for (let i = 0; i < nTW; i++) { const x = -(nTW - 1) * 1.25 + i * 2.5, y0 = 3.2, h = LMx.modern ? H - 3.8 : H - 5.2; // 正面の高い窓
          box(scene, 1.5, h + 0.2, 0.1, x, y0 - 0.1, zf - 0.2, white); box(scene, 1.2, h, 0.05, x, y0, zf - 0.27, winM); for (let k = 1; k < 4; k++) box(scene, 1.2, 0.05, 0.06, x, y0 + h * k / 4, zf - 0.3, white); }
      }
    } else {
      const s = L.shelter;
      box(scene, 4, 2.6, 0.15, s.x, 0, s.z - 1, mat('#8b5a2b'));
      box(scene, 0.15, 2.6, 2.2, s.x - 2, 0, s.z, mat('#8b5a2b'));
      box(scene, 0.15, 2.6, 2.2, s.x + 2, 0, s.z, mat('#8b5a2b'));
      box(scene, 4.6, 0.15, 2.8, s.x, 2.6, s.z, mat('#374151'));
      box(scene, 3.2, 0.45, 0.5, s.x, 0, s.z - 0.6, mat('#7c5a3a'));
      tube(s.x, 2.5, s.z, 1.2);
      sign(scene, signTex(['無人駅です', { text: 'きっぷは車内で車掌からお求めください', size: 24 }], { bg: '#fef9c3', fg: '#111827', border: '#a16207', w: 640, h: 180 }), 2.4, 0.7, s.x, 1.7, s.z - 0.85, 0);
      sign(scene, signTex([`${name}駅`], { bg: '#ffffff', fg: '#111827', border: '#1f2937', w: 512, h: 128 }), 2.4, 0.6, -12, 2.2, -5.6, Math.PI, true);
      box(scene, 0.1, 2.0, 0.1, -13.1, 0, -5.6, poleM); box(scene, 0.1, 2.0, 0.1, -10.9, 0, -5.6, poleM);
      const lk = Q() && L.look;
      if (lk && lk.small) { // v15.79 小さな木造の待合小屋（無人化された元の駅舎）。駅前を向いて建つ
        const w = 6 + (lk.seed % 3), d = 4.2, x = -3.2, z0 = -5.6, z1 = z0 + d, h = 2.9, wM = mat(lk.wall[0], lk.wall[1]), dk = mat('#3b2a1c');
        box(scene, w, 0.25, d, x, -0.25, (z0 + z1) / 2, mat('#9a948a'));
        box(scene, 0.15, h, d, x - w / 2, 0, (z0 + z1) / 2, wM); box(scene, 0.15, h, d, x + w / 2, 0, (z0 + z1) / 2, wM); box(scene, w, h, 0.15, x, 0, z1, wM);
        const dx = x + w / 2 - 1.6; box(scene, dx - 0.8 - (x - w / 2), h, 0.15, (x - w / 2 + dx - 0.8) / 2, 0, z0, wM); box(scene, x + w / 2 - (dx + 0.8), h, 0.15, (dx + 0.8 + x + w / 2) / 2, 0, z0, wM); box(scene, 1.6, h - 2.1, 0.15, dx, 2.1, z0, wM);
        box(scene, w - 0.1, 0.7, 0.08, x, 0, z0 - 0.08, dk); // 腰板
        const wn = glass('#94a3b8'); box(scene, 1.6, 0.9, 0.04, x - 1.0, 1.2, z0 - 0.08, wn); box(scene, 1.74, 0.07, 0.1, x - 1.0, 2.13, z0 - 0.1, dk); box(scene, 1.74, 0.07, 0.18, x - 1.0, 1.15, z0 - 0.12, dk); box(scene, 0.05, 0.9, 0.06, x - 1.0, 1.2, z0 - 0.1, dk);
        box(scene, 1.4, 0.9, 0.04, x - w / 2 - 0.08, 1.2, (z0 + z1) / 2, wn);
        const lkr = Object.assign({}, lk, { axis: 'x', kind: lk.kind === 'hip' ? 'hip' : 'gable', rise: Math.min(lk.rise + 0.05, 0.6), over: 0.5 });
        const rf = putRoof(scene, lkr, w, d, x, h, (z0 + z1) / 2, mat(lk.roof[0], lk.roof[1]), wM);
        if (lk.chimney) box(scene, 0.4, rf.top - h + 0.4, 0.4, x + w / 2 - 1.2, h, z1 - 1.2, mat('#6b6660'));
        sign(scene, signTex([{ text: `${name}駅`, serif: true }], { bg: '#f5f0e1', fg: '#111827', border: '#1f2937', w: 512, h: 128 }), 2.4, 0.6, x - 0.8, h - 0.42, z0 - 0.12, Math.PI);
        treeQ(scene, x + w / 2 + 3.2, z0 - 1.5, lk);
      }
    }

    // 遠景
    if (Q()) { // v15.74s 山なみ：とがった山を並べるのをやめ、つながった尾根を2重に。遠いほど空の色に近づく（色は時刻で _applySkyQ が決める）
      ctx.ridges = [];
      const row0 = window.JNR_1981_ALL_STATIONS.all[ctx.stIdx], beta0 = lineBearing(ctx.stIdx, ctx.deps), land0 = landAt(row0[1], row0[2], beta0);
      ctx.land = land0; ctx.beta = beta0;
      const ridge = (R, seed, k, near, band) => { const N = 240, ROWS = 8, Cc = [], I = [];
        for (let i = 0; i <= N; i++) { srnd = 1000 + i * 7 + seed * 13; const tone = 0.82 + rnd() * 0.18; for (let r = 0; r <= ROWS; r++) { const v = (0.62 + 0.38 * (r / ROWS)) * tone; Cc.push(v, v, v); } }
        for (let i = 0; i < N; i++) for (let r = 0; r < ROWS; r++) { const q = i * (ROWS + 1) + r, n = q + ROWS + 1; I.push(q, q + 1, n, n, q + 1, n + 1); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * (ROWS + 1) * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(Cc), 3)); g.setIndex(I);
        const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: T.DoubleSide }));
        m.userData.keep = true; m.renderOrder = -1; scene.add(m); const e = { m, k, R, near, N, ROWS, seed, band }; ctx.ridges.push(e); const DS = demSkyStation(ctx.name, beta0, land0.urban); setRidge(e, DS ? DS[band] : band === 2 ? new Float32Array(N + 1).fill(-1.4) : skyline(row0[1], row0[2], beta0, land0.urban, near)); };
      ridge(205, 7.7, 0.74, false, 2); // v15.74k7 山なみは3重：近い(0.4〜6km)・中(6〜18km)・遠い(18〜45km)。30m標高から前もって計算した見上げ角（jnr1981_dem）
      ridge(175, 1.3, 0.44, false, 1);
      ridge(150, 4.1, 0.13, true, 0);
    } else {
      const hillM = mat('#4d6b4a');
      for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, r = 170 + (i % 3) * 15; const m = new T.Mesh(new T.CylinderGeometry(0, 20 + (i % 4) * 6, 16 + (i % 5) * 7, 6), hillM); m.position.set(Math.cos(a) * r, 5, Math.sin(a) * r); scene.add(m); }
    }
    const houseM = [mat('#9ca3af'), mat('#a16207'), mat('#e7e5e4'), mat('#78716c')], roofHM = [mat('#1f2937'), mat('#7f1d1d'), mat('#334155')];
    const hwinM = glass('#475569');
    for (let i = 0; i < (type === 'large' ? 40 : 18); i++) {
      const x = -110 + Math.random() * 220, zz = (Math.random() < 0.5 ? -42 - Math.random() * 40 : L.zMax + 12 + Math.random() * 40);
      const hh = type === 'large' && Math.random() < 0.5 ? 8 + Math.random() * 20 : 3 + Math.random() * 3;
      const w = 6 + Math.random() * 6;
      box(scene, w, hh, 6 + Math.random() * 5, x, -1, zz, houseM[i % 4]);
      if (hh < 8) box(scene, 7, 0.6, 7, x, hh - 1, zz, roofHM[i % 3]);
      for (let yy = 0.6; yy < hh - 1.5; yy += 3) if (Math.random() < 0.6) box(scene, 1.2, 0.9, 0.05, x - w / 4, yy, zz + (zz < 0 ? 3.6 : -3.6), hwinM);
    }
    if (Q()) {
      // 影：光で色が変わる物（Standard）は影を落とす。地面・床は影を受ける
      scene.traverse((o) => { if (!o.isMesh || o.userData.keep) return; const m = o.material; if (m && !Array.isArray(m) && m.isMeshStandardMaterial && !m.transparent) o.castShadow = true; o.receiveShadow = true; });
      scene.children.forEach((o) => { if (o.material === groundM) o.castShadow = false; });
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
          const mg = Math.min(0.5, 0.18 + h * 0.08); qs.push({ x: (bb.min.x + bb.max.x) / 2, y: fy + 0.006, z: (bb.min.z + bb.max.z) / 2, w: w + mg * 2, d: d + mg * 2 }); });
        if (qs.length) { const aoM = new T.MeshBasicMaterial({ map: aoTex(), transparent: true, opacity: 0.5, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1 });
          const ao = new T.Mesh(quadsGeo(qs), aoM); ao.renderOrder = 0; ao.userData.keep = true; scene.add(ao); ctx.aoMat = aoM; }
      }
      if (ctx.pools.length) { const pm = new T.MeshBasicMaterial({ map: poolTex(), transparent: true, opacity: 0, depthWrite: false, blending: 2, fog: false, polygonOffset: true, polygonOffsetFactor: -2 }); const pool = new T.Mesh(quadsGeo(ctx.pools), pm); pool.renderOrder = 1; pool.userData.keep = true; scene.add(pool); ctx.poolMat = pm; }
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
  // v15.74z6 車種(kind)ごとの顔と形：k103=103/101系、k113=113/115系、k117=117系、kiha=気動車、k485=485系ボンネット、k24=24系、kyu=旧型客車。loco=先頭の機関車
  const LOOK = {
    shonan: { body: '#2f7d32', band: '#f08300', roof: '#6b7280', label: '113系（湘南色）', kind: 'k113', num: 'モハ113-2' },
    kiha: { body: '#efe2c4', band: '#c8372d', roof: '#6b7280', label: 'キハ58系（急行色）', skirt: true, kind: 'kiha', num: 'キハ58-' },
    limited: { body: '#f2e6c9', band: '#b91c1c', roof: '#9ca3af', label: '485系 特急形', nose: true, skirt: true, kind: 'k485', num: 'モハ484-' },
    bluetrain: { body: '#1e3a8a', band: '#f8fafc', roof: '#1e3a8a', label: '24系 ブルートレイン（EF65がけん引）', stripes: true, kind: 'k24', loco: 'ef65', num: 'オハネ25-' },
    retro: { body: '#1e3a5f', band: '#1e3a5f', roof: '#374151', label: '旧型客車（青15号・DD51がけん引）', kind: 'kyu', loco: 'dd51', num: 'オハ35-' },
  };
  // 1981年当時の通勤・近郊電車の塗色（列車名から判定。判定できなければ車種の既定色）
  const LIVERY = [
    [/山手線/, { body: '#86c454', band: '#86c454', roof: '#6b7280', label: '103系（ウグイス色）', kind: 'k103', num: 'モハ103-' }],
    [/京浜東北|根岸線|阪和線/, { body: '#5aa7de', band: '#5aa7de', roof: '#6b7280', label: '103系（スカイブルー）', kind: 'k103', num: 'モハ103-' }],
    [/横須賀/, { body: '#1f3a68', band: '#ece3c6', roof: '#6b7280', label: '113系（スカ色）', kind: 'k113', num: 'モハ113-1' }],
    [/武蔵野線/, { body: '#f08a24', band: '#f08a24', roof: '#6b7280', label: '101系（オレンジ）', kind: 'k103', num: 'モハ101-' }],
    [/新快速/, { body: '#efe6cf', band: '#7a2a2a', roof: '#6b7280', label: '117系（新快速）', kind: 'k117', num: 'モハ117-' }],
  ];
  // 気動車の普通は 首都圏色(朱色5号)のキハ40 か 一般色(クリームと朱色)のキハ20、旧型客車は ぶどう色2号 も（列車ごとに決まる）
  const KIHA_LOCAL = [{ body: '#d9643f', band: '#d9643f', roof: '#6b7280', label: 'キハ40系（首都圏色）', kind: 'kiha', num: 'キハ40-' }, { body: '#ece0c0', band: '#cf5a3c', roof: '#6b7280', label: 'キハ20系（一般色）', lower: true, kind: 'kiha', num: 'キハ20-' }];
  const RETRO_BROWN = { body: '#4a2a24', band: '#4a2a24', roof: '#3a3330', label: '旧型客車（ぶどう色・DD51がけん引）', kind: 'kyu', loco: 'dd51', num: 'オハフ33-' };
  // 乗り降りの戸の位置（車体の中心からのx、m）。103/101系は片側4扉、113/115系は3扉、ほかは2扉。外の絵と車内の両方がこれを使う
  const doorsOf = (look) => (look.kind === 'k103' ? [-7.15, -2.4, 2.4, 7.15] : look.kind === 'k113' ? [-6.6, 0, 6.6] : [-6, 6]);
  const nearDoor = (D, x, m) => D.some((d) => Math.abs(x - d) < m);
  const lookFor = (tr) => {
    if (tr.car === 'shonan') for (const [re, lk] of LIVERY) if (re.test(tr.name || '')) return lk;
    const hh = hashName(`${tr.id || ''}|${tr.name || ''}|${tr.dest || ''}`);
    if (tr.car === 'kiha' && tr.type !== 'exp' && !/急行/.test(tr.typeLabel || '')) return KIHA_LOCAL[hh % 2];
    if (tr.car === 'retro' && hh % 3 === 0) return RETRO_BROWN;
    return LOOK[tr.car] || LOOK.kiha;
  };
  const trainCarTex = (look, tr, night) => canvasTex(Q() ? 1024 : 512, Q() ? 192 : 128, (g, w, h) => {
    const q = Q(); const u = w / 512, kind = look.kind;
    g.fillStyle = look.body; g.fillRect(0, 0, w, h);
    if (look.stripes) { g.fillStyle = '#f8fafc'; [0.78, 0.84, 0.9].forEach((y) => g.fillRect(0, h * y, w, 3 * u)); }
    else if (look.lower) { g.fillStyle = look.band; g.fillRect(0, h * 0.62, w, h * 0.38); }
    else { g.fillStyle = look.band; g.fillRect(0, h * 0.3, w, h * 0.32); if (look.skirt) g.fillRect(0, h * 0.78, w, h * 0.075); }
    if (q) { // 外板のつなぎ目・リベットの列・すその汚れ・屋根ぎわの影（同じ色でも「鉄の箱」に見える）
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1.2; for (let x = 0; x < w; x += 64 * u) { g.beginPath(); g.moveTo(x, h * 0.05); g.lineTo(x, h * 0.95); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 6; x < w; x += 9 * u) { g.fillRect(x, h * 0.27, 1.5, 1.5); g.fillRect(x, h * 0.66, 1.5, 1.5); }
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(0.12, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, 'rgba(60,40,20,0)'); gr.addColorStop(1, 'rgba(60,40,20,.45)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
    const wide = kind === 'k485' || kind === 'k24', small = kind === 'kyu', D = doorsOf(look), dW = w * 1.3 / 20;
    const step = (wide ? 58 : small ? 29 : 44) * u, ww = wide ? 48 * u : small ? 21 * u : w * 1.1 / 20, x0 = (wide ? 40 : small ? 34 : 30) * u;
    const planW = !wide && !small ? carPlan(tr).wins.map((c) => w * ((c + 10) / 20) - w * 0.55 / 20) : null; // 車内の窓と同じ位置（幅1.1m）
    const xs = planW || []; if (!planW) for (let x = x0; x < w - 24 * u; x += step) xs.push(x);
    for (const x of xs) {
      if (!planW && D.some((d) => x < w * ((d + 0.85) / 20 + 0.5) && x + ww > w * ((d - 0.85) / 20 + 0.5))) continue; // 戸のところは窓なし
      const wx = x, wy = h * (small ? 0.31 : 0.33), wh = h * (small ? 0.27 : 0.26);
      if (q) { g.fillStyle = small ? '#3a2a20' : '#9aa0a6'; g.fillRect(wx - 2 * u, wy - 2 * u, ww + 4 * u, wh + 4 * u); }
      if (night) { const gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#fff6cf'); gr.addColorStop(1, '#f2c96a'); g.fillStyle = gr; }
      else if (q) { const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gr.addColorStop(0, '#5b6f86'); gr.addColorStop(0.45, '#1f2937'); gr.addColorStop(0.55, '#334155'); gr.addColorStop(1, '#111827'); g.fillStyle = gr; }
      else g.fillStyle = '#1f2937';
      g.fillRect(wx, wy, ww, wh);
      if (q && !night) { // v15.74s 昼の窓：向こう側の窓の明るさ、座席の背、乗っている人の頭、空の映り込み（中が見える窓に）
        g.fillStyle = 'rgba(150,170,190,.35)'; g.fillRect(wx + ww * 0.12, wy + wh * 0.08, ww * 0.76, wh * 0.42);
        g.fillStyle = tr.car === 'limited' || tr.car === 'bluetrain' ? 'rgba(70,90,150,.75)' : 'rgba(60,95,80,.7)'; g.fillRect(wx, wy + wh * 0.72, ww, wh * 0.28);
        if (rnd() < 0.55) { g.fillStyle = 'rgba(20,18,16,.6)'; g.beginPath(); g.ellipse(wx + ww * (0.3 + rnd() * 0.4), wy + wh * 0.66, ww * 0.13, wh * 0.17, 0, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(wx, wy + wh * 0.6); g.lineTo(wx + ww * 0.55, wy); g.lineTo(wx + ww * 0.75, wy); g.lineTo(wx, wy + wh * 0.95); g.fill(); }
      if (q) {
        if (!wide) { g.fillStyle = 'rgba(160,165,170,.9)'; g.fillRect(wx, wy + wh * 0.48, ww, 2 * u); } // 上下2段の窓のさん
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(wx, wy, ww, 2.5 * u); g.fillRect(wx, wy, 2 * u, wh); // 窓のくぼみの影（上と左）
        g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(wx - 2 * u, wy + wh + 2 * u, ww + 4 * u, 1.5 * u); // 窓の下の水切り
        if (night) { g.fillStyle = 'rgba(40,30,20,.55)'; g.beginPath(); g.ellipse(wx + ww * 0.5, wy + wh * 0.95, ww * 0.22, wh * 0.4, 0, 0, 7); g.fill(); } }
    }
    // 乗り降りの戸（車内の戸と同じ位置・幅1.3m。doorsOf）：戸の下はホームの高さ
    for (const d of D) { const x0 = w * ((d + 10) / 20) - dW / 2, dy0 = h * 0.2, dh = h * 0.62; g.fillStyle = small ? '#3a2a20' : '#374151'; g.fillRect(x0, dy0, dW, dh);
      if (q) { g.fillStyle = look.body; g.fillRect(x0 + 1.5 * u, dy0 + 1.5 * u, dW - 3 * u, dh - 3 * u); if (!look.stripes && !look.lower) { g.fillStyle = look.band; g.fillRect(x0 + 1.5 * u, h * 0.3, dW - 3 * u, h * 0.32); }
        g.fillStyle = night ? '#f6dc8a' : '#28323e'; for (const s of [0, 1]) g.fillRect(x0 + (s ? dW / 2 + 2.5 * u : 2.5 * u), dy0 + dh * 0.12, dW / 2 - 5 * u, dh * 0.34); // 両開きの戸の窓
        g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.5; g.strokeRect(x0, dy0, dW, dh); g.beginPath(); g.moveTo(x0 + dW / 2, dy0); g.lineTo(x0 + dW / 2, dy0 + dh); g.stroke(); } }
    // 行先のサボは戸と戸のいちばん広いあいだの真ん中に
    const ed = [-10, ...D, 10]; let gx = 0, gl = 0; for (let k = 0; k < ed.length - 1; k++) { const a = ed[k] + (k ? 0.65 : 0), b = ed[k + 1] - (k < ed.length - 2 ? 0.65 : 0); if (b - a > gl) { gl = b - a; gx = (a + b) / 2; } }
    const pw = Math.min(84 * u, w * (gl - 0.4) / 20), px = w * ((gx + 10) / 20) - pw / 2;
    g.fillStyle = '#ffffff'; g.fillRect(px, h * 0.645, pw, 20 * u); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.strokeRect(px, h * 0.645, pw, 20 * u); // 行先のサボ
    g.fillStyle = '#111827'; g.font = `bold ${13 * u}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(`${shortName(tr) || (tr.typeLabel || '普通')} ${tr.dest}`, px + pw / 2, h * 0.645 + 10 * u, pw - 4 * u);
    if (q) { // 形式と番号（すそに小さく）
      const lum = new T.Color(look.body); const light = lum.r + lum.g + lum.b > 1.4;
      g.fillStyle = light ? '#222' : '#f4f1e8'; g.font = `${8 * u}px ${FONT}`; g.textAlign = 'left';
      g.fillText(`${look.num || ''}${(hashName(`${tr.id || tr.name || ''}`) % 90) + 10}`, w * 0.27, h * 0.76);
      if (kind === 'k485' || kind === 'k24') { g.fillStyle = light ? '#7a1d1d' : '#f4f1e8'; g.font = `bold ${7 * u}px ${FONT}`; g.fillText('JNR', w * 0.03, h * 0.72); }
    }
  });
  // 運転台の顔（前の窓・行先・番号）。車体の端の面に貼る。ライト・連結器などは形で別に足す
  const frontTex = (look, tr, night) => canvasTex(256, 280, (g, w, h) => {
    const kind = look.kind; // 縦：y=2.56(上)〜−0.55(下)が 0〜h
    const Y = (y) => h * (2.56 - y) / 3.11;
    g.fillStyle = look.body; g.fillRect(0, 0, w, h);
    if (look.stripes) { g.fillStyle = '#f8fafc'; [0.78, 0.84, 0.9].forEach((y) => g.fillRect(0, h * y, w, 3)); }
    else if (look.lower) { g.fillStyle = look.band; g.fillRect(0, Y(0.55), w, h); }
    else if (look.band !== look.body) { g.fillStyle = look.band; g.fillRect(0, Y(2.0), w, Y(0.85) - Y(2.0)); }
    const win = (x, y, ww, hh) => { g.fillStyle = '#2a2e33'; g.fillRect(x - 4, y - 4, ww + 8, hh + 8); const gr = g.createLinearGradient(x, y, x + ww, y + hh); gr.addColorStop(0, night ? '#2a2a20' : '#7a90a8'); gr.addColorStop(0.45, '#1a222c'); gr.addColorStop(1, '#0c1014'); g.fillStyle = gr; g.fillRect(x, y, ww, hh); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 4, y + 3, ww * 0.5, 3); };
    const door = kind === 'k113' || kind === 'kiha' || kind === 'kyu' || kind === 'k24';
    const wy = Y(1.95), wh = Y(1.15) - Y(1.95);
    if (kind === 'k117') { g.fillStyle = '#16181b'; g.fillRect(8, wy - 6, w - 16, wh + 12); win(16, wy, 100, wh); win(w - 116, wy, 100, wh); } // 117系は黒い窓まわり
    else if (kind === 'k24' || kind === 'kyu') { win(26, wy + 8, 62, wh * 0.8); win(w - 88, wy + 8, 62, wh * 0.8); }
    else { win(12, wy, 86, wh); win(w - 98, wy, 86, wh); }
    if (door) { // 貫通扉（とびら）
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(w / 2 - 32, Y(2.15), 64, Y(-0.25) - Y(2.15)); g.fillStyle = look.body; g.fillRect(w / 2 - 29, Y(2.12), 58, Y(-0.22) - Y(2.12));
      if (!look.lower && !look.stripes && look.band !== look.body) { g.fillStyle = look.band; g.fillRect(w / 2 - 29, Y(2.0), 58, Y(0.85) - Y(2.0)); }
      if (look.lower) { g.fillStyle = look.band; g.fillRect(w / 2 - 29, Y(0.55), 58, Y(-0.22) - Y(0.55)); }
      win(w / 2 - 20, wy + 4, 40, wh * 0.78);
    } else if (kind === 'k103') { win(w / 2 - 18, wy, 36, wh * 0.62); g.fillStyle = '#f4f4f0'; g.fillRect(w / 2 - 16, wy + wh * 0.68, 32, 14); g.fillStyle = '#111'; g.font = `bold 11px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${(hashName(tr.id || '') % 60) + 1}A`, w / 2, wy + wh * 0.68 + 7); }
    // 行先・種別
    g.fillStyle = night ? '#fffbe0' : '#f4f4f0'; const by = kind === 'k113' || kind === 'kiha' ? Y(0.75) : Y(2.42); g.fillRect(w / 2 - 54, by, 108, 22); g.fillStyle = '#111'; g.font = `bold 14px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(`${shortName(tr) || (kind === 'k24' || kind === 'kyu' ? '' : tr.typeLabel || '')} ${tr.dest || ''}`.trim(), w / 2, by + 11, 102);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
    const gr = g.createLinearGradient(0, h * 0.8, 0, h); gr.addColorStop(0, 'rgba(40,30,20,0)'); gr.addColorStop(1, 'rgba(40,30,20,.5)'); g.fillStyle = gr; g.fillRect(0, h * 0.8, w, h * 0.2);
  });
  // ヘッドマーク（丸い板に列車名）
  const markTex = (name, look) => canvasTex(256, 256, (g, w) => {
    g.clearRect(0, 0, w, w); g.fillStyle = '#d8d8d4'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 2, 0, 7); g.fill();
    const hue = hashName(name) % 360; g.fillStyle = look.kind === 'k24' || look.loco ? '#1e3a8a' : `hsl(${hue},55%,38%)`; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 16, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = `bold ${name.length > 3 ? 54 : 70}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, w / 2 + 4, w - 50);
  });
  // 多角形（反時計回り）を三角形に分ける（耳切り）
  const earcut2 = (P) => {
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const V = P.map((_, i) => i), out = []; let guard = 0;
    while (V.length > 3 && guard++ < 400) {
      let cut = false;
      for (let i = 0; i < V.length; i++) {
        const a = V[(i + V.length - 1) % V.length], b = V[i], c = V[(i + 1) % V.length];
        if (cr(P[a], P[b], P[c]) <= 1e-9) continue;
        let ok = true; for (const k of V) { if (k === a || k === b || k === c) continue; const p = P[k]; if (cr(P[a], P[b], p) > -1e-9 && cr(P[b], P[c], p) > -1e-9 && cr(P[c], P[a], p) > -1e-9) { ok = false; break; } }
        if (!ok) continue; out.push(a, b, c); V.splice(i, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (V.length === 3) out.push(V[0], V[1], V[2]);
    return out;
  };
  // 断面 P（x,y の反時計回り）を z 方向に d だけのばした形。面の材質番号：0=+z のふた、1=−z のふた、ほか o.seg(辺) で決める（既定2）
  const prismGeo = (key, P, d, o = {}) => G(`prism|${key}`, () => {
    const n = P.length, pos = [], nor = [], uv = [], grp = new Map();
    const add = (mi, a, b, c) => { if (!grp.has(mi)) grp.set(mi, []); grp.get(mi).push(a, b, c); };
    const zs = o.zs || (() => 1);
    const segN = []; for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; segN.push([dy / l, -dx / l]); }
    const crease = o.crease != null ? o.crease : 0.8;
    const vN = (i, s) => { const a = segN[(i + n - 1) % n], b = segN[i % n]; if (a[0] * b[0] + a[1] * b[1] < crease) return segN[s]; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    for (let s = 0; s < n; s++) {
      const j = (s + 1) % n, mi = o.seg ? o.seg(s, P[s], P[j]) : 2, base = pos.length / 3;
      for (const [pt, nn] of [[P[s], vN(s, s)], [P[j], vN(j, s)]]) for (const z of [-d / 2, d / 2]) { pos.push(pt[0], pt[1], z * zs(pt)); nor.push(nn[0], nn[1], 0); const t = z > 0 ? 1 : 0; const w = o.sideUV ? o.sideUV(pt, t) : [t * d, pt[1]]; uv.push(w[0], w[1]); }
      add(mi, base, base + 2, base + 3); add(mi, base, base + 3, base + 1);
    }
    const tri = earcut2(P);
    for (const [z, mi] of [[d / 2, 0], [-d / 2, 1]]) {
      const base = pos.length / 3, f = z > 0;
      for (const pt of P) { pos.push(pt[0], pt[1], z * zs(pt)); nor.push(0, 0, f ? 1 : -1); const w = o.capUV ? o.capUV(pt, f) : [pt[0], pt[1]]; uv.push(w[0], w[1]); }
      for (let k = 0; k < tri.length; k += 3) f ? add(mi, base + tri[k], base + tri[k + 1], base + tri[k + 2]) : add(mi, base + tri[k], base + tri[k + 2], base + tri[k + 1]);
    }
    const g = new T.BufferGeometry(), I = [];
    for (const mi of [...grp.keys()].sort((a, b) => a - b)) { const L = grp.get(mi); if (o.groups !== false) g.addGroup(I.length, L.length, mi); for (const v of L) I.push(v); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  });
  // 車体の断面（すそは少しすぼまり、屋根は肩が丸い）。y＝−0.3(すそ)〜2.56(屋根)。窓や戸の絵の高さは前の箱と同じ
  const CAR_P = [[-1.38, -0.1], [1.38, -0.1], [1.45, 0.2], [1.45, 2.2], [1.41, 2.34], [1.3, 2.44], [1.1, 2.5], [0.7, 2.54], [0, 2.56], [-0.7, 2.54], [-1.1, 2.5], [-1.3, 2.44], [-1.41, 2.34], [-1.45, 2.2], [-1.45, 0.2]];
  const LOCO_P = [[-1.36, 0.3], [1.36, 0.3], [1.42, 0.45], [1.42, 2.55], [1.38, 2.67], [1.25, 2.75], [0.9, 2.81], [0, 2.83], [-0.9, 2.81], [-1.25, 2.75], [-1.38, 2.67], [-1.42, 2.55], [-1.42, 0.45]];
  // 材質の並び：0=+x の端、1=−x の端、2=屋根、3=床下、4=側面
  const bodyGeo = (len, P, key, y0 = -0.55, yh = 3.11) => prismGeo(`${key}|${len}`, P, len, {
    seg: (s, p, q) => (s === 0 ? 3 : Math.min(Math.abs(p[0]), Math.abs(q[0])) >= 1.35 && Math.max(p[1], q[1]) <= y0 + yh * 0.94 ? 4 : 2),
    sideUV: (pt, t) => (Math.abs(pt[0]) >= 1.3 && pt[1] <= y0 + yh * 0.94 ? [pt[0] < 0 ? t : 1 - t, (pt[1] - y0) / yh] : [t * len, pt[0]]),
    capUV: (pt, f) => [f ? (pt[0] + 1.45) / 2.9 : (1.45 - pt[0]) / 2.9, (pt[1] - y0) / yh],
  });
  const bodyMesh = (g, len, P, key, mats, x, y, y0, yh) => { const m = new T.Mesh(bodyGeo(len, P, key, y0, yh), mats); m.rotation.y = Math.PI / 2; m.position.set(x, y || 0, 0); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const planeGeo = (w, h) => G(`pl|${w}|${h}`, () => new T.PlaneGeometry(w, h));
  // 棒（2点を結ぶ細い角材）
  const rod = (g, x1, y1, x2, y2, z, th, m) => { const L = Math.hypot(x2 - x1, y2 - y1); const r = new T.Mesh(boxGeo(+L.toFixed(3), th, th), m); r.position.set((x1 + x2) / 2, (y1 + y2) / 2, z); r.rotation.z = Math.atan2(y2 - y1, x2 - x1); g.add(r); return r; };
  const lamp = (g, x, y, z, r, f, m, hm) => { const c = new T.Mesh(cyl(r * 1.25, r * 1.25, 0.14, 14), hm); c.rotation.z = Math.PI / 2; c.position.set(x, y, z); g.add(c); const l = new T.Mesh(cyl(r, r, 0.04, 14), m); l.rotation.z = Math.PI / 2; l.position.set(x + f * 0.07, y, z); g.add(l); };
  // ひし形パンタグラフ（PS16）：架線(4.6m)にとどく高さまで上げる
  const panto = (g, px, M, y0 = 2.56) => {
    box(g, 1.5, 0.08, 1.3, px, y0, 0, M.under);
    for (const sx of [-0.6, 0.6]) for (const sz of [-0.5, 0.5]) { const c = new T.Mesh(cyl(0.05, 0.075, 0.2, 8), M.ins); c.position.set(px + sx, y0 + 0.18, sz); g.add(c); }
    box(g, 1.35, 0.06, 1.15, px, y0 + 0.28, 0, M.pan);
    const yb = y0 + 0.34, ym = 3.75, yt = 4.5, hw = 0.72;
    for (const z of [-0.4, 0.4]) { rod(g, px, yb, px - hw, ym, z, 0.05, M.pan); rod(g, px, yb, px + hw, ym, z, 0.05, M.pan); rod(g, px - hw, ym, px, yt, z, 0.04, M.pan); rod(g, px + hw, ym, px, yt, z, 0.04, M.pan); }
    for (const x of [px - hw, px + hw]) box(g, 0.04, 0.04, 0.84, x, ym - 0.02, 0, M.pan);
    box(g, 0.06, 0.06, 0.84, px, yt - 0.03, 0, M.pan);
    box(g, 0.28, 0.05, 1.5, px, yt + 0.03, 0, M.pan); // すり板
    for (const s of [-1, 1]) { const h = new T.Mesh(boxGeo(0.28, 0.04, 0.4), M.pan); h.position.set(px, yt - 0.02, s * 0.92); h.rotation.x = s * 0.6; g.add(h); } // ホーン
  };
  // 台車：側わく・軸箱・ばね・まくらばり＋車輪4つ
  const bogie = (g, bx, M, o = {}) => {
    const wb = o.wb || 2.1, yc = o.yc != null ? o.yc : -0.42, wg = o.wheel || wheelGeo;
    box(g, wb + 0.9, 0.24, 0.09, bx, yc - 0.2, 0.78, M.bogie); box(g, wb + 0.9, 0.24, 0.09, bx, yc - 0.2, -0.78, M.bogie);
    box(g, 0.5, 0.24, 1.62, bx, yc - 0.06, 0, M.bogie); // まくらばり
    for (const wx of [-wb / 2, wb / 2]) for (const wz of [-0.78, 0.78]) { box(g, 0.34, 0.28, 0.18, bx + wx, yc - 0.14, wz, M.bogie); const sp = new T.Mesh(cyl(0.085, 0.085, 0.2, 8), M.spring); sp.position.set(bx + wx, yc + 0.24, wz); g.add(sp); }
    for (const wx of [-wb / 2, wb / 2]) for (const wz of [-0.53, 0.53]) { const wh = new T.Mesh(wg, M.wheel); wh.rotation.x = Math.PI / 2; wh.position.set(bx + wx, yc, wz); g.add(wh); }
    for (const wz of [-0.7, 0.7]) box(g, 0.3, 0.18, 0.16, bx, yc - 0.1, wz, M.under); // ブレーキ
  };
  // 機関車（EF65・DD51）。列車の先頭の1両分の場所に置く
  const buildLoco = (g, kind, x, f, tr, night, M, sh) => {
    if (kind === 'ef65') {
      const blue = '#2b4c9b', cream = '#e9dfbf';
      const LM = sh.ef65 || (sh.ef65 = {
        side: Q() ? new T.MeshStandardMaterial({ roughness: 0.4, metalness: 0.25, map: canvasTex(1024, 192, (gg, w, h) => { gg.fillStyle = blue; gg.fillRect(0, 0, w, h); gg.fillStyle = cream; gg.fillRect(0, h * 0.86, w, h * 0.05);
          for (let i = 0; i < 9; i++) { const lx = w * (0.22 + i * 0.065); gg.fillStyle = '#1e3570'; gg.fillRect(lx, h * 0.28, w * 0.05, h * 0.3); gg.strokeStyle = 'rgba(200,210,230,.5)'; for (let k = 0; k < 9; k++) { gg.beginPath(); gg.moveTo(lx + 2, h * (0.3 + k * 0.03)); gg.lineTo(lx + w * 0.05 - 2, h * (0.3 + k * 0.03)); gg.stroke(); } } // 通風口
          for (const ex of [0.04, 0.9]) { gg.fillStyle = '#1b2430'; gg.fillRect(w * ex, h * 0.28, w * 0.06, h * 0.2); gg.strokeStyle = '#c8ccd0'; gg.lineWidth = 3; gg.strokeRect(w * ex, h * 0.28, w * 0.06, h * 0.2); } // 運転室の窓
          for (const ex of [0.12, 0.84]) { gg.strokeStyle = 'rgba(0,0,0,.6)'; gg.lineWidth = 2; gg.strokeRect(w * ex, h * 0.2, w * 0.035, h * 0.62); } // 乗務員扉
          gg.fillStyle = '#c9b46a'; gg.fillRect(w * 0.46, h * 0.62, w * 0.08, h * 0.08); gg.fillStyle = '#222'; gg.font = `bold ${h * 0.06}px ${FONT}`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(`EF65 ${1100 + (hashName(tr.id || tr.name || '') % 40)}`, w * 0.5, h * 0.66);
          const gr = gg.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.3)'); gr.addColorStop(0.12, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(50,40,30,.45)'); gg.fillStyle = gr; gg.fillRect(0, 0, w, h); }) }) : mat(blue),
        front: Q() ? new T.MeshStandardMaterial({ roughness: 0.4, metalness: 0.25, map: canvasTex(256, 280, (gg, w, h) => { const Y = (y) => h * (2.83 - y) / 2.53; gg.fillStyle = blue; gg.fillRect(0, 0, w, h); gg.fillStyle = cream; gg.fillRect(0, Y(1.5), w, h); // PF形：前の下半分がクリーム
          for (const wx of [16, w - 112]) { gg.fillStyle = '#c8ccd0'; gg.fillRect(wx - 4, Y(2.32) - 4, 104, Y(1.6) - Y(2.32) + 8); const gr = gg.createLinearGradient(wx, Y(2.32), wx + 96, Y(1.6)); gr.addColorStop(0, '#7a90a8'); gr.addColorStop(0.5, '#1a222c'); gr.addColorStop(1, '#0c1014'); gg.fillStyle = gr; gg.fillRect(wx, Y(2.32), 96, Y(1.6) - Y(2.32)); }
          gg.strokeStyle = 'rgba(0,0,0,.25)'; gg.lineWidth = 2; gg.strokeRect(1, 1, w - 2, h - 2); }) }) : mat(blue),
      });
      const mats = [LM.front, LM.front, M.roofL, M.under, LM.side, LM.side];
      bodyMesh(g, 16.4, LOCO_P, 'ef65', mats, x, 0, 0.3, 2.53);
      for (const bx of [-5.6, 0, 5.6]) bogie(g, x + bx, M, { wb: 2.8, yc: -0.24, wheel: wheelGeoL });
      box(g, 15.8, 0.5, 2.3, x, -0.2, 0, M.under);
      for (const px of [-4.9, 4.9]) panto(g, x + px, M, 2.82);
      box(g, 9.6, 0.05, 0.08, x, 2.87, 0.25, M.pan); // 屋根の線
      for (const ax of [-2.2, 2.2]) { const c = new T.Mesh(cyl(0.12, 0.12, 0.3, 10), M.ins); c.position.set(x + ax, 2.99, -0.4); g.add(c); }
      for (const s of [-1, 1]) { // 両端の顔
        const fx = x + s * 8.2;
        box(g, 0.35, 0.07, 2.6, fx + s * 0.12, 2.5, 0, M.body2); // ひさし
        lamp(g, fx + s * 0.06, 2.64, -0.25, 0.1, s, M.hl, M.hous); lamp(g, fx + s * 0.06, 2.64, 0.25, 0.1, s, M.hl, M.hous);
        lamp(g, fx + s * 0.02, 0.62, -1.05, 0.08, s, M.tail, M.hous); lamp(g, fx + s * 0.02, 0.62, 1.05, 0.08, s, M.tail, M.hous);
        for (const z of [-0.6, 0.6]) box(g, 0.04, 0.9, 0.04, fx + s * 0.08, 0.5, z * 1.7, M.metal); // 手すり
        box(g, 0.5, 0.25, 0.3, fx + s * 0.25, -0.38, 0, M.under); box(g, 0.14, 1.0, 2.5, fx + s * 0.35, -0.72, 0, M.bogie); // 連結器・スカート
        for (const z of [-0.85, -0.45, 0.45, 0.85]) box(g, 0.12, 0.3, 0.12, fx + s * 0.4, -0.1, z, M.under); // ジャンパ・ホース
        for (const wz of [-0.75, 0.75]) rod(g, fx + s * 0.03, 1.65, fx + s * 0.03, 2.2, wz, 0.03, M.under); // ワイパー
        if (s === f) { const nm = shortName(tr); if (nm && Q()) { const hm = new T.Mesh(cyl(0.48, 0.48, 0.07, 24), M.metal); hm.rotation.z = Math.PI / 2; hm.position.set(fx + s * 0.06, 0.98, 0); g.add(hm); const mk = sh.mark || (sh.mark = new T.MeshStandardMaterial({ map: markTex(nm, LOOK.bluetrain), alphaTest: 0.5, roughness: 0.5 })); const pl = new T.Mesh(planeGeo(0.9, 0.9), mk); pl.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; pl.position.set(fx + s * 0.1, 0.98, 0); g.add(pl); } }
      }
      return;
    }
    // DD51：真ん中に運転室、前後に低いボンネット
    const org = { body: Q() ? (matCache.dd51 || (matCache.dd51 = new T.MeshStandardMaterial({ color: '#d4512c', roughness: 0.45, metalness: 0.2 }))) : mat('#d4512c'), gray: mat('#a7aba8'), white: mat('#f2f0e8') };
    const HOOD_P = [[-1.1, 0.2], [1.1, 0.2], [1.1, 1.62], [1.02, 1.82], [0.75, 1.93], [0, 1.96], [-0.75, 1.93], [-1.02, 1.82], [-1.1, 1.62]];
    box(g, 18, 0.32, 2.9, x, -0.12, 0, M.under); box(g, 18, 0.06, 2.92, x, 0.2, 0, org.gray); // 台わく・ランボード
    for (const s of [-1, 1]) {
      const hm = new T.Mesh(prismGeo('dd51hood', HOOD_P, 6.9, { groups: false }), org.body); hm.rotation.y = Math.PI / 2; hm.position.set(x + s * 5.25, 0, 0); g.add(hm);
      box(g, 6.9, 0.12, 2.22, x + s * 5.25, 0.32, 0, org.white); // 白い帯
      box(g, 6.92, 0.18, 2.24, x + s * 5.25, 0.2, 0, org.gray);
      for (let k = 0; k < 4; k++) for (const z of [-1.11, 1.11]) { box(g, 1.0, 0.28, 0.03, x + s * (3.0 + k * 1.4), 1.25, z, M.hous); box(g, 0.02, 1.15, 0.03, x + s * (2.48 + k * 1.4), 0.45, z, M.hous); } // よろい戸・点検とびらのすき間
      const ex = new T.Mesh(cyl(0.12, 0.14, 0.3, 10), M.under); ex.position.set(x + s * 4.2, 2.06, 0); g.add(ex); // 排気筒
      box(g, 0.5, 0.06, 1.6, x + s * 7.6, 1.97, 0, M.under); // ラジエーター
      const fx = x + s * 8.7;
      lamp(g, fx + s * 0.02, 1.72, -0.3, 0.1, s, M.hl, M.hous); lamp(g, fx + s * 0.02, 1.72, 0.3, 0.1, s, M.hl, M.hous);
      box(g, 0.3, 0.55, 2.9, x + s * 8.85, -0.35, 0, org.gray); lamp(g, x + s * 9.0, 0.0, -1.15, 0.08, s, M.tail, M.hous); lamp(g, x + s * 9.0, 0.0, 1.15, 0.08, s, M.tail, M.hous); // はり・尾灯
      box(g, 0.5, 0.25, 0.3, x + s * 9.2, -0.4, 0, M.under);
      for (const z of [-1.38, 1.38]) box(g, 6.6, 0.04, 0.04, x + s * 5.25, 0.95, z, M.metal); // 手すり
    }
    box(g, 3.3, 2.5, 2.9, x, 0.2, 0, org.body); box(g, 3.4, 0.12, 3.0, x, 2.7, 0, org.gray); // 運転室と屋根
    for (const s of [-1, 1]) { for (const z of [-0.65, 0.65]) box(g, 0.04, 0.6, 0.9, x + s * 1.66, 1.7, z, M.glass); box(g, 1.1, 0.6, 0.04, x + s * 0.8, 1.7, s * 1.46, M.glass); box(g, 0.6, 1.5, 0.04, x - s * 0.9, 0.5, s * 1.46, M.under); }
    for (const bx of [-6.0, 0, 6.0]) bogie(g, x + bx, M, { wb: 2.2, yc: -0.37, wheel: wheelGeoM });
    void f; void night;
  };
  const buildTrain = (tr, cars, night, only, shared) => {
    const look = lookFor(tr), kind = look.kind;
    const g = new T.Group();
    const S0 = shared && shared.sideM ? shared : null; // 1両ずつ作る時（曲がる線路で）は絵と材質を使い回す
    const sh = shared || {};
    const tex = S0 ? S0.tex : trainCarTex(look, tr, night);
    const sideM = S0 ? S0.sideM : Q() ? new T.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.25 }) : new T.MeshLambertMaterial({ map: tex });
    if (night && !S0) { sideM.emissive = new T.Color('#ffffff'); sideM.emissiveMap = tex; sideM.emissiveIntensity = Q() ? 0.22 : 0.35; }
    const bodyM = Q() ? (matCache[`car|${look.body}`] || (matCache[`car|${look.body}`] = new T.MeshStandardMaterial({ color: look.body, roughness: 0.38, metalness: 0.25 }))) : mat(look.body);
    const roofM = Q() ? mat(look.roof, 'corrugated') : mat(look.roof), underM = mat('#262626');
    const hlM = S0 ? S0.hlM : new T.MeshBasicMaterial({ color: night ? '#fff7c2' : '#e5e7eb' });
    const frontM = S0 ? S0.frontM : Q() ? new T.MeshStandardMaterial({ map: frontTex(look, tr, night), roughness: 0.4, metalness: 0.2 }) : null;
    if (shared && !S0) Object.assign(shared, { tex, sideM, hlM, frontM });
    const elec = tr.car === 'shonan' || tr.car === 'limited';
    const M = {
      under: underM, bogie: mat('#1c1c1c'), pan: mat('#2a2a2a'), ins: mat('#d9d3c4'), spring: mat('#3a3a38'),
      wheel: Q() ? (matCache.wheel || (matCache.wheel = new T.MeshStandardMaterial({ color: '#3a3836', roughness: 0.45, metalness: 0.8 }))) : underM,
      metal: Q() ? (matCache.rack || (matCache.rack = new T.MeshStandardMaterial({ color: '#c8ccd0', roughness: 0.3, metalness: 0.8 }))) : mat('#c8ccd0'),
      glass: Q() ? (matCache.cabGlass || (matCache.cabGlass = new T.MeshStandardMaterial({ color: '#1b2430', roughness: 0.08, metalness: 0.6 }))) : mat('#1b2430'),
      hl: hlM, tail: matCache[`tail|${night ? 1 : 0}`] || (matCache[`tail|${night ? 1 : 0}`] = new T.MeshBasicMaterial({ color: night ? '#ff4a3a' : '#7a1c16' })),
      hous: mat('#3a3a3a'), body: bodyM, body2: mat('#2b4c9b'), roofL: Q() ? mat('#55606a', 'corrugated') : mat('#55606a'),
    };
    const lead = tr.dir === 'up' ? 0 : cars - 1; // 進む向きの先頭
    const locoAt = look.loco && cars >= 2 ? lead : -1;
    g.userData = { label: look.label, loco: locoAt };
    for (let i = 0; i < cars; i++) {
      if (only != null && i !== only) continue;
      const x = only != null ? 0 : i * CAR_LEN;
      if (i === locoAt) { buildLoco(g, look.loco, x, i === 0 ? -1 : 1, tr, night, M, sh); continue; }
      const ends = [bodyM, bodyM];
      const cabA = i === 0 && locoAt !== 0, cabB = i === cars - 1 && locoAt !== cars - 1; // 運転台（または最後尾）の顔
      if (Q() && frontM) { if (cabA) ends[1] = frontM; if (cabB) ends[0] = frontM; }
      const nose = look.nose && (cabA || cabB);
      const nA = look.nose && cabA ? 1 : 0, nB = look.nose && cabB ? 1 : 0, blen = 20 - 0.2 * (nA + nB), bx = 0.1 * (nA - nB);
      bodyMesh(g, blen, CAR_P, 'car', [ends[0], ends[1], roofM, underM, sideM, sideM], x + bx, 0);
      if (!Q()) { box(g, 18, 0.45, 2.4, x, -0.55, 0, underM); for (const b of [-7, 7]) box(g, 2.6, 0.3, 2.0, x + b, -0.8, 0, M.bogie); }
      else {
        // 床下の機器（大きさのちがう箱をならべる）と台車
        srnd = 500 + i * 37 + (hashName(kind) % 97);
        for (let ux = -4.6; ux < 4.6;) { const lw = 0.8 + rnd() * 1.6, hh = 0.28 + rnd() * 0.24; if (rnd() < 0.8) box(g, lw, hh, 1.4 + rnd() * 0.8, x + ux + lw / 2, -0.1 - hh, (rnd() - 0.5) * 0.4, underM); ux += lw + 0.15 + rnd() * 0.4; }
        if (kind === 'kiha') { box(g, 2.4, 0.5, 1.9, x - 2.5, -0.6, 0, M.bogie); const tk = new T.Mesh(cyl(0.3, 0.3, 1.8, 12), M.bogie); tk.rotation.z = Math.PI / 2; tk.position.set(x + 2.6, -0.42, 0.55); g.add(tk); } // エンジンと燃料タンク
        box(g, 19.4, 0.1, 0.05, x, -0.18, 1.36, M.bogie); box(g, 19.4, 0.1, 0.05, x, -0.18, -1.36, M.bogie); // すその台わく
        for (const b of [-6.9, 6.9]) bogie(g, x + b, M);
        if (i < cars - 1 && i + 1 !== locoAt) { for (const dx of [10.08, 10.25, 10.42]) box(g, 0.1, 2.0, 1.18, x + dx, 0.0, 0, M.bogie); box(g, 0.6, 0.22, 0.3, x + 10.25, -0.35, 0, underM); } // ほろ・連結器
        if (i + 1 === locoAt || i - 1 === locoAt) box(g, 1.2, 0.22, 0.3, x + (i + 1 === locoAt ? 10.4 : -10.4), -0.35, 0, underM); // 機関車との連結器
        const pc = elec && (i === Math.min(1, cars - 1) || (cars > 5 && i === cars - 2)); if (pc) panto(g, x + 3, M);
        if (kind === 'k485') for (let k = -3; k <= 3; k++) { const c = new T.Mesh(cyl(0.42, 0.5, 0.3, 12), M.metal); c.position.set(x + k * 2.3, 2.66, 0); c.scale.set(1.3, 1, 1); g.add(c); } // AU13 小さなクーラーの列
        else if (kind === 'k24') { for (const ax of [-5, 5]) box(g, 2.4, 0.35, 1.8, x + ax, 2.5, 0, mat('#b8bcc0')); }
        else if (kind === 'k113' || kind === 'k103' || kind === 'k117') { box(g, 2.6, 0.38, 2.0, x - (pc ? 4 : 0), 2.48, 0, mat('#b8bcc0')); for (const vx of [-7.5, 7.5]) { const v = new T.Mesh(cyl(0.3, 0.34, 0.2, 10), mat('#8a8c88')); v.position.set(x + vx, 2.62, 0); g.add(v); } } // AU75 クーラー
        else for (const vx of [-7.5, -2.5, 2.5, 7.5]) { const v = new T.Mesh(cyl(0.3, 0.34, 0.2, 10), mat('#8a8c88')); v.position.set(x + vx, 2.62, 0); g.add(v); } // 屋根の通風器
        if (kind === 'kiha') { const ex = new T.Mesh(cyl(0.1, 0.12, 0.45, 8), M.pan); ex.position.set(x + 6, 2.68, 0.5); g.add(ex); box(g, 1.4, 0.18, 1.2, x - 6, 2.5, 0, M.under); } // 排気管・放熱器
        for (const gz of [-1.44, 1.44]) box(g, 19.6, 0.05, 0.06, x, 2.2, gz, mat('#3a3a38')); // 雨どい
      }
      for (const [isCab, s] of [[cabA, -1], [cabB, 1]]) {
        if (!isCab) continue;
        if (nose) { // 485系ボンネット：低い鼻・上にライトのこぶ・斜めの前窓
          const fx = x + s * 9.8;
          const NP = [[0, -0.1], [2.75, -0.1], [3.05, 0.12], [3.1, 0.45], [2.85, 0.82], [1.9, 1.06], [1.62, 1.38], [1.12, 1.44], [0.9, 1.34], [0, 2.45]];
          const nm = new T.Mesh(prismGeo('nose485', NP, 2.84, { groups: false, crease: 0.75, zs: (p) => 1 - 0.13 * Math.pow(Math.max(0, p[0] - 0.6) / 2.5, 2) }), bodyM); nm.position.set(fx, 0, 0); if (s < 0) nm.rotation.y = Math.PI; nm.castShadow = true; g.add(nm);
          const gl = new T.Mesh(boxGeo(1.38, 0.04, 2.3), M.glass); gl.position.set(fx + s * 0.47, 1.92, 0); gl.rotation.z = -s * Math.atan2(1.11, 0.9); g.add(gl); // 前窓
          box(g, 0.05, 0.16, 2.1, fx + s * 3.08, 0.42, 0, mat(look.band)); box(g, 2.9, 0.12, 2.6, fx + s * 1.45, -0.12, 0, mat(look.band)); // ひげ・すその赤
          lamp(g, fx + s * 1.5, 1.52, 0, 0.17, s, M.hl, M.hous); // こぶの上の前照灯
          lamp(g, fx + s * 2.98, 0.62, -0.95, 0.09, s, M.hl, M.hous); lamp(g, fx + s * 2.98, 0.62, 0.95, 0.09, s, M.hl, M.hous); lamp(g, fx + s * 3.02, 0.3, -0.95, 0.07, s, M.tail, M.hous); lamp(g, fx + s * 3.02, 0.3, 0.95, 0.07, s, M.tail, M.hous);
          box(g, 0.5, 0.25, 0.3, fx + s * 3.15, -0.38, 0, underM); box(g, 0.14, 0.6, 2.3, fx + s * 2.9, -0.72, 0, M.bogie); // 連結器・スカート
          const sn = shortName(tr); if (sn && Q()) { const mk = sh.mark || (sh.mark = new T.MeshStandardMaterial({ map: markTex(sn, look), alphaTest: 0.5, roughness: 0.5 })); const hm = new T.Mesh(cyl(0.36, 0.36, 0.06, 24), M.metal); hm.rotation.z = Math.PI / 2; hm.position.set(fx + s * 3.14, 0.3, 0); g.add(hm); const pl = new T.Mesh(planeGeo(0.68, 0.68), mk); pl.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; pl.position.set(fx + s * 3.18, 0.3, 0); g.add(pl); }
          continue;
        }
        const fx = x + s * 10.0;
        if (Q()) {
          if (kind === 'k113' || kind === 'kiha') { box(g, 0.22, 0.3, 0.95, fx + s * 0.1, 2.08, 0, bodyM); lamp(g, fx + s * 0.18, 2.23, -0.23, 0.1, s, M.hl, M.hous); lamp(g, fx + s * 0.18, 2.23, 0.23, 0.1, s, M.hl, M.hous); } // おでこの2灯
          else if (kind === 'k103') { const d = new T.Mesh(cyl(0.2, 0.22, 0.24, 14), bodyM); d.rotation.z = Math.PI / 2; d.position.set(fx + s * 0.1, 2.28, 0); g.add(d); lamp(g, fx + s * 0.18, 2.28, 0, 0.14, s, M.hl, M.hous); } // 白熱灯1つ
          else if (kind === 'k117') { for (const z of [-0.95, 0.95]) { box(g, 0.1, 0.24, 0.62, fx + s * 0.05, 0.42, z, M.hous); lamp(g, fx + s * 0.08, 0.54, z - 0.15 * Math.sign(z), 0.09, s, M.hl, M.hous); } }
          const ty = kind === 'k117' ? 0.54 : kind === 'k24' || kind === 'kyu' ? 0.05 : 0.38;
          lamp(g, fx + s * 0.04, ty, kind === 'k117' ? -1.12 : -1.08, 0.08, s, M.tail, M.hous); lamp(g, fx + s * 0.04, ty, kind === 'k117' ? 1.12 : 1.08, 0.08, s, M.tail, M.hous);
          if (kind === 'k24') { lamp(g, fx + s * 0.04, ty + 0.25, -1.08, 0.08, s, M.tail, M.hous); lamp(g, fx + s * 0.04, ty + 0.25, 1.08, 0.08, s, M.tail, M.hous); const sn = shortName(tr); if (sn) { const mk = sh.mark || (sh.mark = new T.MeshStandardMaterial({ map: markTex(sn, look), alphaTest: 0.5, roughness: 0.5 })); const pl = new T.Mesh(planeGeo(0.7, 0.7), mk); pl.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; pl.position.set(fx + s * 0.03, 1.05, 0); g.add(pl); } } // テールマーク
          box(g, 0.55, 0.25, 0.32, fx + s * 0.27, -0.38, 0, underM); for (const z of [-0.85, -0.5, 0.5, 0.85]) box(g, 0.1, 0.3, 0.1, fx + s * 0.1, -0.42, z, underM); // 連結器・ジャンパ
          if (kind === 'kiha' || kind === 'k117' || kind === 'k113') box(g, 0.12, 0.6, 2.4, fx + s * 0.35, -0.74, 0, M.bogie); // スカート・スノープロウ
          for (const wz of [-0.75, 0.75]) if (kind !== 'kyu' && kind !== 'k24') rod(g, fx + s * 0.03, 1.2, fx + s * 0.03, 1.85, wz, 0.03, underM); // ワイパー
          for (const z of [-0.42, 0.42]) if (kind !== 'k103' && kind !== 'k117') box(g, 0.05, 2.3, 0.07, fx + s * 0.02, -0.25, z, bodyM); // 貫通扉のふち
          box(g, 0.1, 0.05, 2.7, fx + s * 0.05, 2.2, 0, M.hous); // 雨どい
          for (const z of [-1.3, 1.3]) box(g, 0.04, 0.8, 0.04, fx + s * 0.08, 0.15, z, M.metal); // 手すり
        } else box(g, 0.08, 0.25, 0.4, fx, 0.0, -0.9, hlM), box(g, 0.08, 0.25, 0.4, fx, 0.0, 0.9, hlM);
      }
    }
    if (Q()) { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); staticMerge(g); } // 車輪や台車を材質ごとに1つにまとめる（10両で描画回数が百数十→十数回）
    return g;
  };
  const wheelGeo = new T.CylinderGeometry(0.38, 0.38, 0.12, 16); geoCache.wheel = wheelGeo;
  const wheelGeoL = new T.CylinderGeometry(0.56, 0.56, 0.12, 18); geoCache.wheelL = wheelGeoL; // 電気機関車の動輪
  const wheelGeoM = new T.CylinderGeometry(0.43, 0.43, 0.12, 16); geoCache.wheelM = wheelGeoM;
  const carsFor = (tr, L) => {
    const max = Math.max(1, Math.floor((L.len - 6) / CAR_LEN));
    const want = { limited: 9, bluetrain: 10, shonan: tr.type === 'local' ? 4 : 6, retro: 5, kiha: tr.type === 'local' ? 2 : 4 }[tr.car] || 3;
    return Math.max(1, Math.min(max, want));
  };


  // ---------- v15.74x 車内（乗った1両だけ作る）。車体の箱は外向きの面だけなので、中からは窓の穴ごしに外が見える ----------
  const seatStyle = (tr) => (tr.car === 'limited' ? 'recl' : tr.car === 'shonan' && /山手線|京浜東北|根岸線|阪和線|武蔵野線/.test(tr.name || '') ? 'long' : 'box');
  const AD_TEXT = [['いい日旅立ち', '国鉄', '#b91c1c'], ['フルムーン', '夫婦グリーンパス', '#7c2d12'], ['秋の行楽は', '国鉄で', '#166534'], ['週刊 ニュース', '今週号 発売中', '#1e3a8a'], ['○○百貨店', '秋の大売出し', '#9a3412'], ['ディスカバー', 'ジャパン', '#334155']];
  const adTex = (i) => { const k = `ad${i}`; if (texCache[k]) return texCache[k]; const [a, b, c] = AD_TEXT[i % AD_TEXT.length];
    return (texCache[k] = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.font = `bold 40px ${FONT}`; g.fillText(a, w / 2, h * 0.4, w - 20); g.fillStyle = '#222'; g.font = `bold 26px ${FONT}`; g.fillText(b, w / 2, h * 0.72, w - 20); })); };
  // 1両の中の割りふり：戸・戸と戸のあいだ・窓（ボックス席は窓をボックスの中心に）。車内と外の絵の両方で使う
  const carPlan = (tr) => {
    const style = seatStyle(tr), DOORS = doorsOf(lookFor(tr)), DW = 0.65;
    const ranges = []; { let a = -9.9; for (const d of DOORS) { ranges.push([a, d - DW]); a = d + DW; } ranges.push([a, 9.9]); }
    const isEnd = (r) => r[0] <= -9.8 || r[1] >= 9.8; // 車端の区画（ボックス席の車でもロングシート）
    const boxes = (r) => { const n = Math.max(1, Math.floor((r[1] - r[0] - 0.3) / 1.5)); return Array.from({ length: n }, (_, i) => (r[0] + r[1]) / 2 + (i - (n - 1) / 2) * 1.5); };
    const wins = []; for (const r of ranges) { if (style === 'box' && !isEnd(r)) { wins.push(...boxes(r)); continue; } const n = Math.max(1, Math.floor((r[1] - r[0] - 0.25) / 1.3)), st = (r[1] - r[0]) / n; for (let i = 0; i < n; i++) wins.push(r[0] + st * (i + 0.5)); }
    return { style, DOORS, DW, ranges, isEnd, boxes, wins };
  };
  const buildInterior = (tr, night) => {
    const style = seatStyle(tr), retro = tr.car === 'retro', g = new T.Group(), doorsG = new T.Group(), seats = [];
    const wallM = retro ? mat('#7a5232', 'wood') : mat(tr.car === 'limited' ? '#e8e2d0' : '#cdd6c2');
    const floorM = retro ? mat('#5b4030', 'wood') : mat('#76786a'), ceilM = mat('#efeee6');
    const seatM = mat(tr.car === 'limited' ? '#4a5f96' : '#3e5f8a', 'cloth'), seatBaseM = mat('#3a3f45'), metalM = Q() ? (matCache.rack || (matCache.rack = new T.MeshStandardMaterial({ color: '#c8ccd0', roughness: 0.3, metalness: 0.8 }))) : mat('#c8ccd0');
    const frameM = mat('#a8aca8'), coverM = mat('#f6f4ee'), doorM = mat(retro ? '#6a4630' : '#9aa0a0');
    const { DOORS, DW, ranges, isEnd, boxes, wins } = carPlan(tr), WY0 = 0.85, WY1 = 1.65, ZW = 1.38;
    box(g, 19.8, 0.05, 2.8, 0, 0.1, 0, floorM); box(g, 19.8, 0.05, 2.8, 0, 2.3, 0, ceilM);
    for (const sz of [-1, 1]) {
      const z = sz * ZW;
      for (const [a, b] of ranges) {
        box(g, b - a, WY0 - 0.15, 0.04, (a + b) / 2, 0.15, z, wallM); box(g, b - a, 2.3 - WY1, 0.04, (a + b) / 2, WY1, z, wallM);
        const ws = wins.filter((x) => x > a && x < b).sort((p, q) => p - q); let x = a;
        for (const wx of ws) { if (wx - 0.55 > x) box(g, wx - 0.55 - x, WY1 - WY0, 0.04, (x + wx - 0.55) / 2, WY0, z, wallM); x = wx + 0.55;
          box(g, 1.1, 0.03, 0.12, wx, WY0 - 0.03, z - sz * 0.05, frameM); box(g, 1.1, 0.04, 0.03, wx, 1.28, z, frameM); box(g, 1.1, 0.04, 0.03, wx, WY1 - 0.04, z, frameM);
          if (!retro && style !== 'recl') box(g, 1.1, 0.08, 0.03, wx, WY1 - 0.12, z - sz * 0.02, mat('#d8d2bc')); } // 巻き上げ式の日よけ
        if (b > x) box(g, b - x, WY1 - WY0, 0.04, (x + b) / 2, WY0, z, wallM);
      }
      for (const dx of DOORS) { box(g, DW * 2, 0.3, 0.04, dx, 2.0, z, wallM);
        for (const s of [-1, 1]) { const lf = new T.Group(); lf.position.set(dx + s * DW / 2, 0, z - sz * 0.03); doorsG.add(lf); // とびら（両開き）
          box(lf, DW, 0.9, 0.03, 0, 0.15, 0, doorM); box(lf, DW, 0.22, 0.03, 0, 1.78, 0, doorM); box(lf, 0.08, 0.73, 0.03, s * (DW / 2 - 0.04), 1.05, 0, doorM); box(lf, 0.08, 0.73, 0.03, -s * (DW / 2 - 0.04), 1.05, 0, doorM); } }
    }
    for (const ex of [-9.9, 9.9]) { // 妻の壁と貫通とびら
      box(g, 0.04, 2.15, 2.8, ex, 0.15, 0, wallM); box(g, 0.06, 1.85, 0.8, ex - Math.sign(ex) * 0.03, 0.15, 0, doorM); box(g, 0.07, 0.6, 0.5, ex - Math.sign(ex) * 0.04, 1.15, 0, mat('#2a3440'));
      if (style !== 'recl') sign(g, signTex(['シルバーシート'], { bg: '#9aa3ad', fg: '#fff', w: 256, h: 64 }), 0.8, 0.2, ex - Math.sign(ex) * 0.05, 1.95, 0.85, -Math.sign(ex) * Math.PI / 2);
    }
    const longSeat = (a, b, sz) => { const cx = (a + b) / 2, L = b - a; box(g, L, 0.25, 0.42, cx, 0.15, sz * 1.12, seatBaseM); box(g, L, 0.12, 0.52, cx, 0.4, sz * 1.1, seatM); box(g, L, 0.45, 0.1, cx, 0.58, sz * 1.31, seatM);
      for (let x = a + 0.28; x < b - 0.2; x += 0.47) seats.push({ x, z: sz * 1.02, face: sz > 0 ? Math.PI : 0, look: sz > 0 ? Math.PI : 0 }); };
    const bench = (x, f, sz) => { // f: 向く方向（+1で+x）。2人がけ
      box(g, 0.48, 0.25, 0.9, x + f * 0.02, 0.15, sz * 0.88, seatBaseM); box(g, 0.5, 0.12, 0.95, x, 0.4, sz * 0.88, seatM); box(g, 0.1, 0.62, 0.95, x - f * 0.3, 0.52, sz * 0.88, seatM);
      if (style === 'recl') { box(g, 0.12, 0.42, 0.95, x - f * 0.33, 1.1, sz * 0.88, seatM); box(g, 0.02, 0.24, 0.36, x - f * 0.26, 1.2, sz * 0.66, coverM); box(g, 0.02, 0.24, 0.36, x - f * 0.26, 1.2, sz * 1.1, coverM); }
      for (const zz of [0.64, 1.12]) seats.push({ x: x + f * 0.04, z: sz * zz, face: f > 0 ? Math.PI / 2 : -Math.PI / 2, look: f > 0 ? Math.PI / 2 - sz * 1.12 : -Math.PI / 2 + sz * 1.12 }); }; // v15.78f1 窓のほうへ少し多めに
    if (style === 'long') { for (const sz of [-1, 1]) ranges.forEach(([a, b]) => longSeat(a + 0.15, b - 0.15, sz)); }
    else if (style === 'box') {
      for (const sz of [-1, 1]) for (const r of ranges) { if (isEnd(r)) { longSeat(r[0] + (r[0] <= -9.8 ? 0.15 : 0.15), r[1] - 0.15, sz); continue; } for (const cx of boxes(r)) { bench(cx - 0.42, 1, sz); bench(cx + 0.42, -1, sz); } }
    } else {
      const f = tr.dir === 'up' ? -1 : 1;
      for (const sz of [-1, 1]) for (let x = -9.2; x <= 9.2; x += 0.98) if (!nearDoor(DOORS, x, 0.85)) bench(x, f, sz);
    }
    for (const sz of [-1, 1]) { box(g, 19.4, 0.03, 0.36, 0, 1.94, sz * 1.16, metalM); box(g, 19.4, 0.03, 0.03, 0, 1.92, sz * 0.97, metalM); } // 網棚
    if (retro) for (let x = -8.5; x <= 8.5; x += 2.8) { const b = new T.Mesh(sph(0.13, 10, 8), ctxTube()); b.position.set(x, 2.15, 0); g.add(b); }
    else for (let x = -8.4; x <= 8.4; x += 2.1) for (const z of [-0.55, 0.55]) box(g, 1.2, 0.05, 0.09, x, 2.24, z, ctxTube());
    if (style !== 'recl') {
      if (!retro && tr.car !== 'bluetrain') for (const x of [-7.5, -2.5, 2.5, 7.5]) { const fan = new T.Mesh(cyl(0.32, 0.32, 0.07, 18), mat('#d6d6cf')); fan.position.set(x, 2.25, 0); g.add(fan); const hub = new T.Mesh(cyl(0.08, 0.08, 0.12, 10), mat('#7b7f80')); hub.position.set(x, 2.18, 0); g.add(hub); } // 天井の扇風機
      for (let i = 0; i < 8; i++) { const x = -8.4 + i * 2.4 + 1.05; if (nearDoor(DOORS, x, 0.6)) continue; sign(g, adTex(i + (tr.no ? String(tr.no).length : 0)), 0.6, 0.36, x, 2.08, 0, 0, true); } // 中づり広告
    }
    if (style === 'long') for (const z of [-0.7, 0.7]) { box(g, 19.4, 0.03, 0.03, 0, 2.0, z, metalM); for (let x = -9.3; x <= 9.3; x += 0.55) { box(g, 0.02, 0.2, 0.03, x, 1.8, z, mat('#e8e4d8')); box(g, 0.12, 0.12, 0.02, x, 1.68, z, mat('#e8e4d8')); } } // つり革
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    staticMerge(g); doorsG.children.forEach((lf) => staticMerge(lf)); g.add(doorsG); doorsG.visible = false;
    return { g, seats, doorsG, style, doors: DOORS };
  };
  let tubeShared = null; const ctxTube = () => tubeShared || (tubeShared = new T.MeshBasicMaterial({ color: '#fbfbf4' }));
  const seatedPeople = (g, seats, mine, frac) => { const ppl = new T.Group();
    for (const s of seats) { if (s === mine || Math.random() > frac) continue; s.taken = true; const p = person(ppl, s.x, s.z, s.face, { sit: true }); p.position.y = 0.6 - 0.86 * (p.userData.k || 1); }
    ppl.updateMatrixWorld(true); const ms = []; ppl.traverse((o) => { if (o.isMesh) ms.push(o); }); ms.forEach((o) => { o.castShadow = o.receiveShadow = false; ppl.attach(o); }); staticMerge(ppl); g.add(ppl); return ppl; };
  const standingPeople = (g, n, freeX, doorX = -6) => { const ppl = new T.Group();
    for (let i = 0; i < n; i++) { const x = -9 + Math.random() * 18, z = (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.4); if (Math.abs(x - doorX) < 1.2 || (freeX != null && Math.abs(x - freeX) < 3.4)) continue; person(ppl, x, z, Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2, {}).position.y = 0.15; }
    ppl.updateMatrixWorld(true); const ms = []; ppl.traverse((o) => { if (o.isMesh) ms.push(o); }); ms.forEach((o) => { o.castShadow = o.receiveShadow = false; ppl.attach(o); }); staticMerge(ppl); g.add(ppl); return ppl; };

  // ---------- v15.74x 車窓の景色：線路にそって 50m ごとの区画を前に作り、後ろを捨てる（同じ番号は同じ景色） ----------
  const RIDE_CH = 50;
  const rideMats = () => {
    if (matCache.rideVC) return matCache.rideVC;
    const vc = Q() ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }) : new T.MeshLambertMaterial({ vertexColors: true });
    const water = Q() ? new T.MeshStandardMaterial({ color: '#4d6470', roughness: 0.12, metalness: 0.35 }) : mat('#4d6470');
    const lit = new T.MeshBasicMaterial({ color: '#ffd98a' });
    const red = new T.MeshBasicMaterial({ color: '#ff3b2f' });
    const cross = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.translate(w / 2, h / 2); for (const a of [0.78, -0.78]) { g.save(); g.rotate(a); for (let i = -5; i < 5; i++) { g.fillStyle = i % 2 ? '#111' : '#f5c400'; g.fillRect(i * 12, -9, 12, 18); } g.restore(); } });
    const crossM = new T.MeshBasicMaterial({ map: cross, transparent: true, alphaTest: 0.5, side: T.DoubleSide });
    // v15.74z13 地面・壁・瓦に細かい絵（灰色の絵×頂点の色）。絵：ふつう以上
    const detail = (kind, base, size, rough, noMac) => { if (!Q()) return vc; const t0 = surfTex(kind, base), t = t0.clone(), rp = t0.userData.photoM || size; t.colorSpace = 'srgb-linear'; t.repeat.set(1 / rp, 1 / rp); t.needsUpdate = true; const m = new T.MeshStandardMaterial({ vertexColors: true, map: t, roughness: rough });
      if (t0.userData.photoM && !noMac) { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\nvec4 sampledDiffuseColor = texture2D( map, vMapUv );\nvec3 mac = texture2D( map, vMapUv * 0.117 + 0.31 ).rgb;\nsampledDiffuseColor.rgb *= mix( vec3( 1.0 ), mac / 0.86, 0.75 );\ndiffuseColor *= sampledDiffuseColor;\n#endif'); }; m.customProgramCacheKey = () => 'photoMacro'; } // v15.74z16 遠くでも模様が消えないよう、同じ絵を約9倍の大きさでも重ねる
      return m; };
    const terr = detail('grass', '#e2e2e2', 6, 0.97), forest = detail('canopy', '#d6d6d6', 16, 0.98), soil = detail(window.JNR_TEX && window.JNR_TEX.soil ? 'soil' : 'grass', '#d8d8d8', 2.5, 0.97), wallS = detail('siding', '#e8e8e8', 1.8, 0.88), wallP = detail('stucco', '#f0f0f0', 3, 0.9), roofK = detail('kawara', '#d0d0d0', 2, 0.6), roofC = detail('corrugated', '#dadada', 2.5, 0.55);
    // v15.74z14 木は葉の絵の板（十字に2枚）。絵は広葉樹・杉・松・低木
    const card = (kind) => { const c = cv(256, 256), g = c.getContext('2d'); srnd = 991 + kind.length * 37; TREE_PAINT[kind](g, 256, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
      const o = { map: t, alphaTest: 0.42, vertexColors: true }; return Q() ? new T.MeshStandardMaterial(Object.assign(o, { roughness: 0.9 })) : new T.MeshLambertMaterial(o); };
    const trees = { broad: card('broad'), cedar: card('cedar'), pine: card('pine'), bush: card('bush') }, conc = detail('concrete', '#e0e0e0', 2.5, 0.92), stone = detail('slab', '#d8d8d8', 1.6, 0.95), green = new T.MeshBasicMaterial({ color: '#3cf08a' });
    const rice = detail('rice', '#bdbdbd', 3.2, 0.97, true), stub = detail('stubble', '#dcdcdc', 3.2, 0.97, true); const hedge = detail('canopy', '#cfcfcf', 3, 0.98); if (hedge.map) hedge.map.repeat.set(1 / 3, 1 / 3);
    const bal = detail('ballast', '#e6e6e6', 1.6, 1, true), asph = detail('asphalt', '#e6e6e6', 3, 0.95, true), tileW = detail('tile', '#e4e4e4', 2.4, 0.6, true); const glass = Q() ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.35 }) : vc, metal = Q() ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.5 }) : vc; // v15.74z16 道床の砂利・道の舗装にも絵
    return (matCache.rideVC = { trees, conc, stone, green, vc, bal, asph, glass, metal, hedge, tileW, rice, stub, water, lit, red, crossM, rail: matCache.railTop || mat('#9a968e'), terr, forest, soil, wallS, wallP, roofK, roofC });
  };
  const leafBlob = (g, x, y, r, base, n, light) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * r, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.85, up = (y - py) / r; // 上ほど明るい
      g.fillStyle = shade(base, 0.62 + 0.35 * rnd() + (light ? 0.28 * up - 0.12 * (px - x) / r : 0)); g.beginPath(); g.ellipse(px, py, 2.2 + rnd() * 3.5, 1.6 + rnd() * 2.6, rnd() * 3, 0, 7); g.fill(); } };
  const TREE_PAINT = {
    broad(g, w, h) { g.clearRect(0, 0, w, h); g.strokeStyle = '#4a3a2c'; g.lineCap = 'round';
      const br = (x, y, a, l, wd) => { if (l < 10) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); br(x2, y2, a - 0.4 - rnd() * 0.3, l * 0.7, wd * 0.65); br(x2, y2, a + 0.35 + rnd() * 0.3, l * 0.66, wd * 0.65); };
      br(w / 2, h, -Math.PI / 2, 70, 9);
      for (const [cx, cy, r] of [[128, 92, 62], [80, 120, 42], [176, 116, 44], [104, 62, 40], [156, 64, 38], [128, 140, 40]]) leafBlob(g, cx + (rnd() - 0.5) * 10, cy + (rnd() - 0.5) * 10, r, '#4f7a3a', 520, true); },
    cedar(g, w, h) { g.clearRect(0, 0, w, h); g.fillStyle = '#4a3a2c'; g.fillRect(w / 2 - 4, h * 0.55, 8, h * 0.45);
      for (let y = 10; y < h * 0.9; y += 5) { const t = y / (h * 0.9), hw = 8 + t * 74; for (let k = 0; k < 9; k++) { const x = w / 2 + (rnd() - 0.5) * 2 * hw; g.fillStyle = shade('#3a5a34', 0.6 + rnd() * 0.35 + (x < w / 2 ? 0.12 : -0.05)); g.beginPath(); g.ellipse(x, y + rnd() * 4, 3 + rnd() * 5, 2 + rnd() * 2.5, (x - w / 2) * 0.01, 0, 7); g.fill(); } } },
    pine(g, w, h) { g.clearRect(0, 0, w, h); g.strokeStyle = '#4e3a2a'; g.lineCap = 'round'; let x = w / 2, y = h; g.lineWidth = 9; g.beginPath(); g.moveTo(x, y); const pts = [];
      for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 30; y -= 34; g.lineTo(x, y); pts.push([x, y]); } g.stroke();
      for (const [px, py] of pts.slice(1)) { const d = rnd() < 0.5 ? -1 : 1, ex = px + d * (30 + rnd() * 40), ey = py - 10 + rnd() * 16; g.lineWidth = 4; g.beginPath(); g.moveTo(px, py); g.lineTo(ex, ey); g.stroke(); leafBlob(g, ex, ey - 4, 26, '#36532f', 170, true); }
      leafBlob(g, x, y - 8, 30, '#36532f', 200, true); },
    bush(g, w, h) { g.clearRect(0, 0, w, h); for (const [cx, cy, r] of [[128, 170, 80], [70, 200, 52], [186, 196, 56], [128, 120, 54]]) leafBlob(g, cx, cy, r, '#4c7236', 700, true); },
  };
  const cardGeo = () => G('treecard', () => { const P = [], N = [], U = [], I = []; for (const [ax, az] of [[1, 0], [0, 1]]) for (const f of [1, -1]) { const b = P.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push((u - 0.5) * ax, v, (u - 0.5) * az); N.push(-az * 0.45 * f, 0.89, ax * 0.45 * f); U.push(u, v); } if (f > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2); } // 表と裏を別の面に（裏も上向きの法線で暗くならない）
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); return g; });
  const RIDE_COL = { paddy: ['#c9a646', '#bf9c3e', '#d1b052'], cut: ['#9c8a52', '#8f7f4c'], soil: ['#6e5236', '#7a5c3c'], grass: ['#6f7f50', '#66784a', '#7b8a55'], crop: '#4f7a3a', aze: '#7b8f52', road: '#55565a', gravel: '#8a8478', ballast: '#6b6255', sleeper: '#5b4636', pole: '#5b4a3a', wire: '#2a2a2a', concrete: '#a8a49a', trunk: '#5b4636', leaf: ['#35522e', '#3f5e33', '#2c4a2a'], haze: '#c4a24a' };
  // v15.74z11 土地利用（昭和51年 国土数値情報）→ 車窓の帯の種類。0=データなし（今までの作り方）
  const LKIND = [null, 'paddy', 'field', 'orchard', 'orchard', 'grove', 'waste', 'town', 'village', 'open', 'open', 'water', 'water', 'waste', 'beach', 'sea'];
  // v15.74z13 車窓の地形：線路の左右を1枚のなめらかな起伏（標高データ＋ゆらぎ）にし、土地の色を頂点でぼかす
  const nzH = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const nz2 = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    return (nzH(xi, zi) * (1 - u) + nzH(xi + 1, zi) * u) * (1 - v) + (nzH(xi, zi + 1) * (1 - u) + nzH(xi + 1, zi + 1) * u) * v; };
  const fbm = (x, z) => nz2(x, z) * 0.5 + nz2(x * 2.03 + 17.1, z * 2.03 + 9.7) * 0.25 + nz2(x * 4.1 + 3.3, z * 4.1 + 41.9) * 0.125 + nz2(x * 8.3 + 71, z * 8.3 + 5) * 0.0625; // 0〜0.94
  const smo = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const landRows = (R, s) => { const L = R.landSegs; if (!L || !L.length) return null; let g = L[0]; for (const q of L) if (q.s0 <= s) g = q; const N = g.rows.length, f = (s - g.s0) / g.Dtot * N - 0.5;
    const k = Math.max(0, Math.min(N - 1, Math.floor(f))); return { a: g.rows[k], b: g.rows[Math.min(N - 1, k + 1)], t: Math.max(0, Math.min(1, f - k)), near: g.rows[Math.max(0, Math.min(N - 1, Math.round(f)))] }; };
  let LAND_PADDY = ['#b8a04e', '#a88f45', '#8f7f4c', '#c2a957', '#7f8a4c', '#9c8a4a'], LAND_FIELD = ['#6e5236', '#7a5c3c', '#5f7342', '#7b8a4c', '#8a6a48', '#6b7a40'];
  // v15.74k9 季節：時刻表は1981年10月なので「秋（実り・稲刈り）」がふつう。車内のボタンで 春（田植え）・夏（青田）・冬（雪）にもできる
  const SEASON_NAMES = { spring: '春（田植えのころ）', summer: '夏（青田）', autumn: '秋（実り・稲刈り）', winter: '冬（雪）' }, SEASON_ORDER = ['autumn', 'winter', 'spring', 'summer'];
  const SEASON_LAND = { spring: { paddy: ['#7f9490', '#8a9c96', '#6f8a80', '#93a39a', '#7c8f7a', '#869a8e'], field: ['#6e5236', '#7a5c3c', '#6a7a44', '#7b8a4c', '#8a6a48', '#5f7342'], rc: ['#8a9e98', '#7f948c', '#93a69f'], cut: 0 },
    summer: { paddy: ['#5f8a3a', '#6a9440', '#57803a', '#729c46', '#638e3c', '#4f7a34'], field: ['#5f7342', '#6b7a40', '#4f7a3a', '#7b8a4c', '#6e5236', '#58783c'], rc: ['#5f8a3a', '#6a9440', '#57803a'], cut: 0 },
    autumn: { paddy: LAND_PADDY.slice(), field: LAND_FIELD.slice(), rc: null, cut: 0.45 },
    winter: { paddy: ['#8a7a58', '#7d6f52', '#94835e', '#857556', '#9a8a66', '#7a6c50'], field: ['#6e5236', '#7a5c3c', '#76664a', '#6b5a40', '#8a6a48', '#73603f'], rc: ['#8a7a58', '#94835e'], cut: 1 } };
  let SEASON = 'autumn'; try { const v = localStorage.getItem('jnr1981_season'); if (SEASON_LAND[v]) SEASON = v; } catch (e) {}
  const setSeason = (v) => { if (!SEASON_LAND[v]) return; SEASON = v; LAND_PADDY = SEASON_LAND[v].paddy; LAND_FIELD = SEASON_LAND[v].field; try { localStorage.setItem('jnr1981_season', v); } catch (e) {} };
  setSeason(SEASON);
  const snowAmt = (R, h) => SEASON !== 'winter' ? 0 : R.region === 'hokkaido' ? 1 : R.region === 'snow' ? 0.9 : Math.max(0, Math.min(0.85, ((h || 0) + (R.hilly || 0) * 120 - 140) / 200)); // 雪国はまっ白、ほかは山の上だけ // v15.74k4 田（実り・刈り取り後・青田）と畑（土・作物）の区画の色
  const TCOL = { 0: '#6f7f50', 1: '#7b8a4c', 2: '#736a4a', 3: '#5f7342', 4: '#5f7342', 5: '#3c5632', 6: '#7f8a55', 7: '#85837a', 8: '#717c4c', 9: '#7f7d6c', 10: '#7e8a5a', 11: '#5a6150', 12: '#6a6e58', 13: '#7f8a55', 14: '#c9bb96', 15: '#5a625a' };
  const TCC = new Map(); const tcol = (hex) => { let c = TCC.get(hex); if (!c) { c = new T.Color(); c.set(hex); TCC.set(hex, c); } return c; };
  const rideChunk = (i, R) => {
    const M = rideMats(), G = new T.Group(), x0 = i * RIDE_CH, cx = x0 + RIDE_CH / 2, zc = R.zc, V = R.view;
    let g = null; // v15.74y 曲がった線路：10mごとの線路と、区画ごとの景色を、線路の形にそって置く
    const piece = (cu, fn) => { const f = R.F(cu), pg = new T.Group(), sg = new T.Group(); pg.position.set(f.x, 0, f.z); pg.rotation.y = f.phi; sg.position.set(-cu, 0, -zc); pg.add(sg); G.add(pg); g = sg; fn(); };
    srnd = ((R.seed * 31 + i * 7919) % 2147483000 + 2147483000) % 2147483000 + 1; rnd(); rnd();
    const vb = (w, h, d, x, y, z, col, cast) => { const m = box(g, w, h, d, x, y, z, M.vc); m.userData.col = col; m.receiveShadow = true; m.castShadow = !!cast; return m; };
    const vbS = (w, h, d, x, y, z, col) => { const m = vb(w, h, d, x, y, z, col); m.material = M.soil; return m; };
    const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
    const stD = Math.abs(cx - R.stX);
    const inStation = stD < 260, trackOK = (x) => Math.abs(x - R.stX) > 132;
    const pd = R.platX && R.platX.length ? Math.min(...R.platX.map((x) => Math.abs(cx - x))) : 1e9; // v15.74z10 途中の小駅のホーム
    const arr = (R.arriveX != null && Math.abs(cx - R.arriveX) < 120) || pd < 120;
    // v15.74z8 都心（東京・大阪の中心など）は高架：線路の高さはそのままで、まわりの土地を EL だけ下げ、高架橋を足す。駅の近くは少しずつ
    // v15.74z11 本物の土地（この区画の線路の所の100mの行）。ないときは今までどおり
    const sOf = (u) => (u - R.uDep) * (R.dir || 1), row = landRowAt(R, sOf(cx)), rowP = landRowAt(R, sOf(cx - RIDE_CH * (R.dir || 1)));
    const tun = !!(row && row[7] === 1 && !inStation && !arr);
    const wetRow = row && (row[0] === 11 || row[0] === 12);
    const brg = !!(row && row[7] === 2 && !inStation && !arr); // v15.74z12 鉄橋（OpenStreetMap の位置）：まわりを下げ、鋼の桁と橋脚
    const EL = tun ? 0 : brg ? ((R.show && R.show.elAt(sOf(cx))) || (wetRow ? 6 : 8)) : (R.via81 ? viaAt(R, sOf(cx)) : R.elev) ? 7 * Math.max(0, Math.min(1, (Math.min(stD, pd, R.arriveX != null ? Math.abs(cx - R.arriveX) : 1e9) - 240) / 160)) : 0;
    const rndRiver = !row && rnd() < 0.06, rx = x0 + 12 + rnd() * 26;
    const isRiver = !inStation && !arr && !EL && !tun && rndRiver; // データのある所の川の鉄橋は brg（OpenStreetMap）
    const wild = row && row[1] === 5 && row[4] === 5;
    const sA0 = sOf(x0), sB0 = sOf(x0 + RIDE_CH), sLo = Math.min(sA0, sB0), sHi = Math.max(sA0, sB0), hasRd = !!(row && row.length > 26 && row[26] !== 255); // v15.74k8 道のデータがある所は本物の踏切・跨線橋だけ
    const xq = hasRd && R.xings ? R.xings.filter((q) => q.s >= sLo && q.s < sHi) : [], realL = xq.find((q) => q.kind === 'L'), realO = xq.find((q) => q.kind === 'O');
    const isCross = hasRd ? !!realL && !inStation && !isRiver && !EL && !tun : !inStation && !isRiver && !EL && !tun && !wild && rnd() < (R.urban ? 0.22 : 0.12), crx = realL ? Math.max(x0 + 3, Math.min(x0 + RIDE_CH - 3, R.uDep + realL.s * (R.dir || 1))) : x0 + 6 + rnd() * 38;
    const solid = isRiver ? [[x0, rx - 12], [rx + 12, x0 + RIDE_CH]] : [[x0, x0 + RIDE_CH]];
    const elecH = R.elecSegs && R.elecSegs.length ? (R.elecSegs.filter((q) => q.a <= sOf(cx) + 1).pop() || R.elecSegs[0]).e : R.elec; // v15.74k9 電化・非電化は区間ごと（両端の駅に電車が来るか）
    const nTr = row && row.length > 30 && row[30] !== 255 && row[30] > 0 ? row[30] : 0, dbl = nTr ? nTr >= 2 : R.double; // v15.74k9 単線・複線は本物（OSM の線路の本数）、なければ駅の大きさから
    const tz = [zc].concat(dbl ? [zc + R.dz2] : []);
    // v15.74z13 地形（区画の線路の形にそって、左右それぞれ 5m×21段の起伏メッシュ）
    const sideH = (u, s) => { const q = landRows(R, sOf(u)); if (!q) return null; const rs = s === (R.dir || 1), L = (k) => ((q.a[k] + (q.b[k] - q.a[k]) * q.t) - 3) * 20;
      const b0 = rs ? 19 : 12, dem = q.a.length > 12 && q.a[b0] !== 255 && q.b[b0] !== 255 ? DEM_OFF.map((_, i) => demH(q.a[b0 + i]) * (1 - q.t) + demH(q.b[b0 + i]) * q.t) : null;
      const ro = q.near.length > 26 && q.near[26] !== 255 ? q.near[rs ? 28 : 26] : 0, rc = ro ? q.near[rs ? 29 : 27] : 0, rw = rc >= 3 ? 8.5 : rc === 2 ? 6.5 : 4.2, no = dbl && Math.sign(R.dz2) === s ? 8.5 : 5.5; // v15.74k8 並ぶ道（線路からの距離 d・幅 w・種類 c）
      const road = ro > 0 && ro < 30 && rc > 0 ? { d: no + Math.max(rw / 2 + 1.5, ro * 5 - no), w: rw, c: rc } : null;
      return { h1: L(rs ? 10 : 8), h2: L(rs ? 11 : 9), c: [q.near[rs ? 4 : 1], q.near[rs ? 5 : 2], q.near[rs ? 6 : 3]], tun: q.near[7] === 1, dem, road }; };
    const clsAt = (sh, d) => !sh ? 0 : sh.c[d < 90 ? 0 : d < 175 ? 1 : 2];
    const nbF = (k, f) => { const q = landRowAt(R, sOf(cx + k * RIDE_CH)); return !!(q && q[7] === f); };
    const elU = (u) => { if (tun) return 0; if (brg) { const tw = Math.max(14, EL * 0.9), a = nbF(-1, 2) ? 1 : smo((u - x0) / tw), b = nbF(1, 2) ? 1 : smo((x0 + RIDE_CH - u) / tw); return EL * Math.min(a, b); }
      if (!R.elev) return 0; const pdu = R.platX && R.platX.length ? Math.min(...R.platX.map((x) => Math.abs(u - x))) : 1e9; return 7 * Math.max(0, Math.min(1, (Math.min(Math.abs(u - R.stX), pdu, R.arriveX != null ? Math.abs(u - R.arriveX) : 1e9) - 240) / 160)); };
    const portalW = (u) => { if (!tun) return 1; const a = nbF(-1, 1) ? 1 : smo((u - x0) / 22), b = nbF(1, 1) ? 1 : smo((x0 + RIDE_CH - u) / 22); return Math.min(a, b); };
    const TH = (u, s, d, sh) => { // 線路の道床（-1.06）からの高さ
      let h1, h2; if (sh) { h1 = sh.h1; h2 = sh.h2; } else { const hl = R.hilly != null ? R.hilly : 0.4; h2 = hl * 70 * (fbm(u / 300, s * 3.7) - 0.25); h1 = Math.max(0, h2) * 0.2; }
      const seaArr = R.arrSeaX != null && Math.abs(cx - R.arrSeaX) < 220; if (arr && s === V && !seaArr) { h1 *= 0.15; h2 *= 0.5; }
      const c = clsAt(sh, d), flatC = c === 1 || c === 7 || c === 9 || c === 14 || c === 15 || c === 11;
      let h = d < 10 ? 0 : d < 150 ? h1 * (1 - Math.pow(1 - (d - 10) / 140, 1.7)) : d < 400 ? h1 + (h2 - h1) * smo((d - 150) / 250) : h2 + Math.max(0, h2) * 0.3 * Math.min(1, (d - 400) / 120);
      const demP = (dd) => { const Y = sh.dem, O = DEM_OFF; if (dd < 10) return 0; if (dd < O[0]) return Y[0] * smo((dd - 10) / (O[0] - 10)); if (dd >= O[6]) return Y[6] + (Y[6] - Y[5]) * Math.min(0.5, (dd - O[6]) / (O[6] - O[5])); let i = 0; while (dd >= O[i + 1]) i++; return Y[i] + (Y[i + 1] - Y[i]) * (dd - O[i]) / (O[i + 1] - O[i]); };
      const useDem = sh && sh.dem && !(arr && s === V && !seaArr); if (useDem) { const nat = d < DEM_OFF[0] ? sh.dem[0] : demP(d), dS = 4.2 + (dbl && Math.sign(R.dz2) === s ? 4 : 0); // v15.74k7 本物の地形（30m標高、左右7点を直線でつなぐ）
        h = d < dS ? 0 : nat > 0 ? Math.min(nat, (d - dS) * 1.0) : Math.max(nat, -(d - dS) / 1.5); } // v15.74k9 築堤（のり 1:1.5）と切り通し（1:1）：線路の肩から本物の地面まで
      const amp = (sh && sh.dem ? 0.35 : 1) * (1.2 + 0.2 * Math.abs(h) + (sh ? 0 : 0.6)) * Math.min(1, Math.max(0, (d - 12) / 70)) * (flatC ? 0.35 : 1);
      h += (fbm(u / 75, s * d / 75 + 5) - 0.47) * 2 * amp;
      const hsS = R.show && sh ? R.show.hsAt(sOf(u), s) : 0; // v15.74z15 見本の区間：崖の上を走る（海は線路より hs m 下）
      let seaF = null; if (hsS > 1.5) { const k = [0, 1, 2].find((j) => sh.c[j] === 15 || sh.c[j] === 14), shore = k == null ? null : [12, 90, 175][k];
        if (shore != null) { if (!(sh.dem && sh.dem[1] > 8)) seaF = (dd) => dd >= shore ? 1e9 : 1.2 - (hsS + 1) * Math.pow(Math.max(0, dd - 7) / Math.max(2, shore - 7), 0.8); // v15.78f1 線路の肩から海へ下る斜面（窓から崖の下の海が見えるように）
          if (d >= shore) h = c === 15 ? -hsS - 3.2 : c === 14 ? -hsS + 0.6 : -hsS + Math.max(0, h);
          else if (!seaF) h -= hsS * Math.pow(Math.max(0, d - 10) / Math.max(2, shore - 10), 1.5); // 岬（トンネルの山）はそのまま
          else h = Math.min(h, seaF(d)); } }
      if (c === 15) h = Math.min(h, -3.2); else if (c === 11 || c === 12) h = Math.min(h, -2.2); else if (c === 1) h -= 0.25;
      if (sh && !(hsS > 5 && d < 200) && (c === 5 || ((c === 0 || c === 6 || c === 10 || c === 13) && Math.abs(h) > 18)) && d > 16) h += (4.5 + 7 * nz2(u / 7.5, s * d / 7.5 + 3)) * Math.min(1, (d - 16) / 14); // 森：こずえの凹凸
      if (sh && sh.road && !tun && !(arr && s === V)) { const rd = sh.road, hw = rd.w / 2 + 1.3, ed = Math.abs(d - rd.d); if (ed < hw + 6) { const hr = Math.min(useDem ? demP(rd.d) : h, seaF ? seaF(rd.d) : 1e9); h += (hr - h) * (ed <= hw ? 1 : 1 - (ed - hw) / 6); } } // v15.74k8 道の所は平らに（山の斜面は削って棚に）
      return h; };
    const GH = (xl, zl) => { const d = Math.abs(zl - zc), s = zl >= zc ? 1 : -1, el = EL ? elU(xl) * (brg ? 1 - 0.25 * Math.min(1, d / 470) : d < 45 ? 1 : d < 110 ? 1 - (d - 45) / 65 : 0) : 0; return TH(xl, s, d, sideH(xl, s)) - el; }; // v15.74z15 橋の下の下げた土地にも物をのせる
    const terrain = (s) => {
      const DS = [2, 6, 10, 14, 19, 25, 32, 40, 50, 62, 76, 92, 110, 130, 155, 185, 220, 265, 320, 390, 470], D0 = (tun ? [0].concat(DS) : DS).concat([4.2 + (dbl && Math.sign(R.dz2) === s ? 4 : 0)]).sort((a, b) => a - b) /* v15.74k9 線路の肩（のりの始まり） */, rrC = (sideH(cx, s) || {}).road, D = rrC ? D0.concat([-7, -1.3, 0, 1.3, 7].map((o) => rrC.d + Math.sign(o) * (rrC.w / 2) * (o !== 0) + o)).filter((x) => x >= 0 && x <= 470).sort((a, b) => a - b).filter((x, j, A) => j === 0 || x - A[j - 1] > 0.8) : D0, U = []; // v15.74k8 道の両端に地形の段を足す
      for (let u = x0; u <= x0 + RIDE_CH + 0.01; u += 5) U.push(u);
      const pos = [], col = [], uv = [], idx = [], idxF = [], fv = [], nd = D.length; let water = null;
      for (const u of U) { const F = R.F(u), sh = sideH(u, s), el = elU(u), sn = Math.sin(F.phi), cs = Math.cos(F.phi);
        let top = 0; if (tun) { const hh = Math.max(30, sh ? (sideH(u, -s) ? (sh.h1 + sideH(u, -s).h1) / 2 : sh.h1) : 30), w = portalW(u); top = 9.5 + (hh - 9.5) * w; }
        for (const d of D) { let h = TH(u, s, d, sh); if (tun) h = Math.max(h, top - Math.max(0, d - 14) * 0.12);
          const wd = brg ? 1 - 0.25 * Math.min(1, d / 470) : d < 45 ? 1 : d < 110 ? 1 - (d - 45) / 65 : 0, y = -1.07 + h - el * wd; // v15.74z15 鉄橋の谷は線路と直角に（川の流れの向き）
          pos.push(F.x + s * d * sn, y, F.z + s * d * cs); uv.push(u, s * d);
          const c = clsAt(sh, d), n = fbm(u / 23 + 7, s * d / 23); let hex = d < 9 ? '#6d7550' : TCOL[c] || TCOL[0];
          if ((c === 0 || c === 6 || c === 10 || c === 13) && h > 18) hex = TCOL[5]; const fo = hex === TCOL[5] && d > 14; if (fo) hex = h > 70 ? '#4a6a45' : '#55744a'; fv.push(fo ? 1 : 0);
          const cc = tcol(hex), k = 0.8 + n * 0.42 + (nz2(u / 6.3 + 3, s * d / 6.3 + 11) - 0.5) * 0.16; let cr = cc.r * k, cg = cc.g * k, cb = cc.b * k; // v15.74k4 細かいまだら
          if (!fo && (c === 1 || c === 2 || c === 4) && h < 18) { const PU = c === 1 ? 28 : 19, PD = c === 1 ? 21 : 13, sd = s * d, pu = Math.floor(u / PU), pd = Math.floor(sd / PD), hs = Math.abs(Math.sin(pu * 127.1 + pd * 311.7 + s * 17) * 43758.5) % 1; // 田畑は区画ごとの色（パッチワーク）と畦
            const pal = c === 1 ? LAND_PADDY : LAND_FIELD, pc = tcol(pal[Math.floor(hs * pal.length)]), eu = Math.min(u - pu * PU, (pu + 1) * PU - u), ed = Math.min(sd - pd * PD, (pd + 1) * PD - sd), aze = Math.min(eu, ed) < 2.6 ? 0.55 : 0;
            const kk = 0.9 + n * 0.2; cr = cr * 0.3 + pc.r * kk * 0.7; cg = cg * 0.3 + pc.g * kk * 0.7; cb = cb * 0.3 + pc.b * kk * 0.7; if (aze) { const az = tcol('#6a7a46'); cr += (az.r - cr) * aze; cg += (az.g - cg) * aze; cb += (az.b - cb) * aze; } }
          else if (!fo && (c === 8 || c === 9 || c === 10 || c === 6)) { const m = Math.max(0, Math.min(1, (fbm(u / 14 + 5, s * d / 14 + 2) - 0.38) / 0.22)) * 0.65, gr = tcol(TCOL[0]); cr += (gr.r * k - cr) * m; cg += (gr.g * k - cg) * m; cb += (gr.b * k - cb) * m; } // 空き地や線路わきの土地に草のまだら
          { const sn = c === 15 || c === 11 || c === 12 ? 0 : snowAmt(R, h) * (fo ? 0.45 : 0.92) * (0.85 + n * 0.3); if (sn > 0) { cr += (0.86 - cr) * sn; cg += (0.89 - cg) * sn; cb += (0.93 - cb) * sn; } else if (SEASON === 'winter' && !fo && c !== 15) { const st2 = tcol('#8f8660'); cr += (st2.r * k - cr) * 0.4; cg += (st2.g * k - cg) * 0.4; cb += (st2.b * k - cb) * 0.4; } } // v15.74k9 冬の雪
          col.push(cr, cg, cb);
          if (c === 15 && (!water || d < water)) water = d; } }
      for (let a = 0; a < U.length - 1; a++) for (let b = 0; b < nd - 1; b++) { const p = a * nd + b, q = p + nd, L = fv[p] + fv[q] + fv[p + 1] + fv[q + 1] >= 2 ? idxF : idx; if (s < 0) L.push(p, q, p + 1, q, q + 1, p + 1); else L.push(p, p + 1, q, q, p + 1, q + 1); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); geo.setIndex(idx.concat(idxF)); geo.computeVertexNormals();
      for (const [L, mt] of [[idx, M.terr], [idxF, M.forest]]) { if (!L.length) continue; const g2 = new T.BufferGeometry(); for (const k of ['position', 'color', 'uv', 'normal']) g2.setAttribute(k, geo.attributes[k]); g2.setIndex(L); const m = new T.Mesh(g2, mt); m.receiveShadow = true; G.add(m); }
      if (water != null) { const wp = [], wu = [], wi = [], W0 = Math.max(10, water - 35); for (const u of U) { const F = R.F(u), sn = Math.sin(F.phi), cs = Math.cos(F.phi); const hsW = R.show ? R.show.hsAt(sOf(u), s) : 0; for (const d of [W0, 470]) { wp.push(F.x + s * d * sn, -1.22 - hsW, F.z + s * d * cs); wu.push(0, 0); } }
        for (let a = 0; a < U.length - 1; a++) { const p = a * 2; if (s < 0) wi.push(p, p + 2, p + 1, p + 2, p + 3, p + 1); else wi.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); }
        const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(new Float32Array(wp), 3)); wg.setAttribute('uv', new T.BufferAttribute(new Float32Array(wu), 2)); wg.setIndex(wi); wg.computeVertexNormals(); G.add(new T.Mesh(wg, R.show && Q() ? (matCache.seaShow || (matCache.seaShow = new T.MeshStandardMaterial({ color: '#2c6d8c', roughness: 0.22, metalness: 0.25 }))) : M.water)); } }; // v15.78f1 見本の区間の相模湾は青く
    const finish = () => { G.updateMatrixWorld(true); const ms = []; G.traverse((o) => { if (o.isMesh) ms.push(o); }); ms.forEach((o) => G.attach(o)); G.children.slice().forEach((o) => { if (!o.isMesh) G.remove(o); }); SNOW_K = snowAmt(R, 0) > 0.3 ? 0.85 : 0; staticMerge(G); SNOW_K = 0; return G; };
    // 線路（道床・まくら木・レール・架線・通信線）を10mずつ
    const pz = zc + V * (elecH ? 4.2 : 3.4);
    for (let q = 0; q < RIDE_CH / 10; q++) { const qa = x0 + q * 10, qb = qa + 10, qc = qa + 5;
      if (!trackOK(qc)) continue;
      const wet = isRiver && qb > rx - 12 && qa < rx + 12;
      piece(qc, () => {
        for (const z of tz) {
          if (!wet) { const m = vb(10.2, 0.12, 3.4, qc, -1.02, z, RIDE_COL.ballast); m.material = M.bal || M.vc; }
          for (let x = qa + 0.5; x < qb; x += 1.0) vb(0.22, 0.07, 2.1, x, -0.92, z, R.pc ? '#8a857b' : RIDE_COL.sleeper);
          for (const sd of [-0.53, 0.53]) { const r = box(g, 10.05, 0.13, 0.07, qc, -0.92, z + sd, M.rail); r.receiveShadow = true; }
          if (elecH) { vb(10.1, 0.03, 0.03, qc, 4.6, z, RIDE_COL.wire); vb(10.1, 0.025, 0.025, qc, 5.45, z, RIDE_COL.wire); }
        }
        for (const [y, dz] of [[6.12, -0.7], [6.12, -0.25], [6.12, 0.25], [6.12, 0.7], [5.42, -0.5], [5.42, 0.5]]) vb(10.1, 0.02, 0.02, qc, y, pz + dz, RIDE_COL.wire);
        if (EL > 0) { // 高架橋：床版・かべ（高欄）・橋脚と、その下の町の地面
          const z0 = Math.min(...tz) - 2.3, z1 = Math.max(...tz) + 2.3, zw = z1 - z0, zmid = (z0 + z1) / 2;
          if (brg && R.show && R.show.elAt(sOf(qc))) { /* v15.74z15 見本の区間の橋は showcase3d.js で */ } else if (brg) { // 鋼の桁（上路プレートガーダー）・歩み板・手すり、20mごとに石の橋脚
            for (const z of tz) { for (const sd of [-1, 1]) vb(10.15, 1.5, 0.22, qc, -2.65, z + sd * 0.8, '#5e2a22', true); vb(10.15, 0.12, 2.8, qc, -1.15, z, '#4a3a30'); }
            for (const ez of [z0 + 1.2, z1 - 1.2]) { vb(10.15, 0.06, 0.06, qc, 0.0, ez, '#5e2a22'); if (q % 2 === 0) vb(0.08, 1.1, 0.08, qa + 0.5, -1.06, ez, '#5e2a22'); }
            if (q % 2 === 0) vb(2.2, EL - 1.4, zw - 1.8, qa + 0.2, -1.06 - EL, zmid, '#8f8a7e', true);
            if (wetRow) box(g, 14.5, 0.02, 110, qc, -1.0 - EL, zmid, M.water); // 川（まわりの地面は地形で下げる）
          } else {
          vb(10.15, 0.75, zw, qc, -1.8, zmid, '#a8a49a'); for (const ez of [z0, z1]) vb(10.15, 1.05, 0.22, qc, -1.1, ez, '#b5b1a6', true);
          if (q % 2 === 0) vb(1.3, EL - 0.7, zw - 1.2, qa + 1, -1.06 - EL, zmid, '#9c988e', true);
          }
        } else {
        if (!inStation && !wet) vb(14.5, 0.02, 3, qc, -1.06, zc, RIDE_COL.grass[0]);
        }
        if (elecH && q === 0 && !tun) { const zs = [Math.min(...tz) - 2.6, Math.max(...tz) + 2.6];
          zs.forEach((z) => vb(0.25, 7.0, 0.25, qa + 0.5, -1.0, z, '#8a8a84', true)); vb(0.15, 0.25, zs[1] - zs[0], qa + 0.5, 4.9, (zs[0] + zs[1]) / 2, '#8a8a84'); }
        if ((q === 1 || q === 3) && !EL && !tun) { vb(0.22, 7.5, 0.22, qa + 2, -1.0, pz, RIDE_COL.pole, true); vb(0.1, 0.1, 1.6, qa + 2, 6.0, pz, RIDE_COL.pole); vb(0.1, 0.1, 1.2, qa + 2, 5.3, pz, RIDE_COL.pole); }
        // v15.74z14 線路わき：道床の肩・ケーブルのトラフ・切り通しの擁壁/石垣・町なかの柵・キロポスト・閉そく信号
        if (!EL && !tun && !inStation && !wet && !arr) {
          const zlo = Math.min(...tz) - 1.7, zhi = Math.max(...tz) + 1.7;
          vb(10.2, 0.22, 1.3, qc, -1.2, zlo - 0.55, '#5c554b'); vb(10.2, 0.22, 1.3, qc, -1.2, zhi + 0.55, '#5c554b');
          const tzz = V > 0 ? zhi + 1.0 : zlo - 1.0; vb(10.1, 0.3, 0.42, qc, -1.08, tzz, '#9a968c'); vb(10.1, 0.04, 0.46, qc, -0.78, tzz, '#8a867c'); // トラフ（ケーブルの溝）
          for (const sd of [-1, 1]) { const ez = sd > 0 ? zhi : zlo, hg = GH(qc, zc + sd * 16), hw = Math.min(2.6 + (i % 3) * 0.4, hg + 0.3);
            if (hg > 2.4) { const stoneW = (R.seed + i) % 5 < 2, w2 = box(g, 10.15, hw + 0.6, 0.7, qc, -1.6, ez + sd * 2.2, stoneW ? M.stone : M.conc); w2.userData.col = stoneW ? '#a39a88' : '#b3aea2'; w2.receiveShadow = true; w2.userData.noLift = true;
              if (!stoneW) vb(10.15, 0.25, 0.9, qc, hw - 1.0, ez + sd * 2.2, '#9e998e');
              for (let k = 0; k < 3; k++) { const n0 = g.children.length; tree(g, vb, qa + rnd() * 10, ez + sd * (3.2 + rnd() * 3), R, pick, 'bush'); for (let k2 = n0; k2 < g.children.length; k2++) g.children[k2].position.y += hw - 0.2; } } // 擁壁の天端と上のやぶ（のり面へ）
            else { const sh2 = sideH(qc, sd), c60 = sh2 ? sh2.c[0] : 0; if ((c60 === 7 || c60 === 8 || (!sh2 && R.urban > 0.35)) && hw > -1.5) { const fz2 = ez + sd * 3.0; // 町なかの柵（コンクリート柱と鉄の横棒）
                for (let x = qa + 1.25; x < qb; x += 2.5) vb(0.12, 1.5, 0.12, x, -1.05, fz2, '#a8a397'); for (const yy of [-0.35, 0.2]) vb(10.1, 0.05, 0.04, qc, yy, fz2, '#5d6266'); } } }
          const sA = sOf(qa), sB = sOf(qb), kp = Math.floor(Math.max(sA, sB) / 100);
          if (kp !== Math.floor(Math.min(sA, sB) / 100)) { const kx = R.uDep + (R.dir || 1) * kp * 100, kz = (V > 0 ? zhi : zlo) + V * 1.6; vb(0.16, kp % 5 ? 0.7 : 1.0, 0.16, kx, -1.05, kz, '#f2f0ea'); if (kp % 5 === 0) vb(0.5, 0.35, 0.06, kx, -0.4, kz, '#f2f0ea'); } // キロポスト（100mごと、500mは大きく）
          const sg = Math.floor(Math.max(sA, sB) / 1300); if (sg !== Math.floor(Math.min(sA, sB) / 1300) && sg > 0) { const lx = R.uDep + (R.dir || 1) * sg * 1300, ls = -(R.dir || 1), lz = (ls > 0 ? zhi : zlo) + ls * 1.4; // 閉そく信号（進む向きの左）
            vb(0.18, 4.6, 0.18, lx, -1.05, lz, '#7a7a74', true); vb(0.5, 1.3, 0.35, lx, 3.3, lz, '#151515', true); box(g, 0.24, 0.24, 0.04, lx + (R.dir || 1) * 0.2, 3.45, lz, M.green); vb(0.6, 0.06, 0.6, lx, 4.6, lz, '#151515'); }
        }
      });
    }
    if (inStation) return finish();
    terrain(-1); terrain(1);
    if (tun) { // v15.74z11 トンネル：内壁・天井・明かり、上に山。入口・出口は坑門
      const nb = (k) => { const q = landRowAt(R, sOf(cx + k * RIDE_CH)); return !!(q && q[7] === 1); };
      piece(cx, () => {
        const zl = Math.min(...tz) - 2.4, zr = Math.max(...tz) + 2.4, zm2 = (zl + zr) / 2, w = zr - zl, hh = Math.max(30, ((row[8] + row[10]) / 2 - 3) * 20);
        vb(RIDE_CH, 6.4, 0.7, cx, -1.1, zl - 0.35, '#3b3936'); vb(RIDE_CH, 6.4, 0.7, cx, -1.1, zr + 0.35, '#3b3936'); vb(RIDE_CH, 0.8, w + 1.4, cx, 5.3, zm2, '#2f2d2b'); vb(RIDE_CH, 0.12, w + 0.2, cx, -1.2, zm2, '#3a3733'); // v15.74z15 トンネルの床（すき間から空が見えないように）
        for (let x = x0 + 6; x < x0 + RIDE_CH; x += 25) { box(g, 0.5, 0.22, 0.08, x, 2.4, zl + 0.04, M.lit); }
        void hh; // 山は地形（terrain）で
        for (const [k, xe] of [[-1, x0], [1, x0 + RIDE_CH]]) if (!nb(k)) { // 坑門（コンクリートの面）
          vb(1.2, 7.6, 4, xe, -1.2, zl - 2.7, '#9c978b', true); vb(1.2, 7.6, 4, xe, -1.2, zr + 2.7, '#9c978b', true); vb(1.2, 4.6, w + 9.4, xe, 5.0, zm2, '#9c978b', true); vb(1.0, 0.5, w + 10.4, xe, 9.6, zm2, '#8a857a', true);
          }
      });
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
    if (isCross) {
      vb(5, 0.25, 90, crx, -1.12, zc, RIDE_COL.road).material = M.asph || M.vc; for (const z of tz) vb(5, 0.08, 2.6, crx, -0.95, z, '#6a6a66');
      for (const s of [-1, 1]) { const zz = zc + s * (dbl ? 6.5 : 3.6) + (s > 0 && R.dz2 > 0 ? R.dz2 : s < 0 && R.dz2 < 0 ? R.dz2 : 0) * 0;
        const px = crx + s * 3.0; vb(0.12, 3.2, 0.12, px, -1.0, zz, '#1a1a1a'); const sg = sign(g, M.crossTex || (M.crossTex = M.crossM.map), 1.1, 1.1, px, 2.0, zz, Math.PI / 2, false); sg.material = M.crossM;
        for (const dz of [-0.2, 0.2]) { const l = new T.Mesh(sph(0.12, 8, 6), M.red); l.position.set(px - s * 0.1, 1.3, zz + dz); g.add(l); }
        const arm = vb(0.07, 0.07, 4.6, crx - s * 0.6, -0.15, zz, '#f5c400'); arm.userData.col = '#f5c400'; }
      for (let z = 12; z < 160; z += 30) for (const s of [-1, 1]) { vb(0.24, 8.5, 0.24, crx + 3.6, -1.0, zc + s * z, RIDE_COL.pole, true); vb(1.2, 0.1, 0.1, crx + 3.6, 6.8, zc + s * z, RIDE_COL.pole); }
      if (rnd() < 0.55) carQ(g, crx - 1.2, zc + (rnd() < 0.5 ? -1 : 1) * (9 + rnd() * 4), Math.PI / 2, pick(['#e8e4da', '#b91c1c', '#1e3a8a', '#d6d3c8', '#3f6212']), rnd() < 0.2 ? 'taxi' : 'car');
      R.cross.push({ x: crx, cx, zo: dbl ? 6.5 : 3.6 }); // v15.78f1 灯を点滅させる位置
    }
    if (realO && !tun && !EL && !inStation) { const ox = Math.max(x0 + 5, Math.min(x0 + RIDE_CH - 5, R.uDep + realO.s * (R.dir || 1))), W = realO.cls >= 3 ? 9.5 : realO.cls === 2 ? 7.5 : 5.5, Hd = 6.4, CG = '#aaa69c'; // 跨線橋（道が線路をまたぐ）
      const zs = tz.map((z) => z - zc), zlo = Math.min(...zs) - 5.5, zhi = Math.max(...zs) + 5.5;
      vb(W, 1.1, 66, ox, Hd, zc, CG); vb(W - 0.7, 0.08, 66, ox, Hd + 1.1, zc, '#55534f').material = M.asph || M.vc;
      for (const sd of [-1, 1]) { vb(0.22, 1.1, 66, ox + sd * (W / 2 - 0.11), Hd + 1.1, zc, '#cfcbc1'); for (const zz of [zc + zlo, zc + zhi]) vb(1.0, Hd + 1, 1.0, ox + sd * (W / 2 - 1.2), -1.0, zz, CG, true); }
      for (const sd of [-1, 1]) { const L2 = 46, r = box(g, W, 1.0, L2, ox, Hd * 0.5 - 0.5, zc + sd * (33 + L2 / 2 - 1), M.vc); r.userData.col = CG; r.rotation.x = sd * Math.atan2(Hd + 0.4, L2); r.castShadow = true;
        const ra = box(g, W - 0.7, 0.08, L2, ox, Hd * 0.5 + 0.55, zc + sd * (33 + L2 / 2 - 1), M.asph || M.vc); ra.userData.col = '#55534f'; ra.rotation.x = r.rotation.x; }
      if (rnd() < 0.6) { const n0 = g.children.length; carQ(g, ox + (rnd() < 0.5 ? -1 : 1) * W * 0.22, zc + (rnd() - 0.5) * 30, Math.PI / 2, pick(['#e8e4da', '#b91c1c', '#1e3a8a', '#d6d3c8']), 'car'); for (let k = n0; k < g.children.length; k++) g.children[k].position.y += Hd + 1.18; } }
    if (R.rivers) for (const rv of R.rivers) { // v15.74k9 鉄橋の下の川：水の流れ（川はば）と両岸の堤防（上に砂利道）
      const ua = R.uDep + rv.a * (R.dir || 1), ub = R.uDep + rv.b * (R.dir || 1), lo = Math.min(ua, ub), hi = Math.max(ua, ub); if (hi < x0 - 20 || lo > x0 + RIDE_CH + 20) continue;
      const elv = EL || 6, yW = -1.0 - elv + 0.9, w = Math.max(12, Math.min(hi - lo - 30, rv.w > 0 ? rv.w : (hi - lo) * 0.45)), mid = (lo + hi) / 2, wa = Math.max(x0, mid - w / 2), wb = Math.min(x0 + RIDE_CH, mid + w / 2);
      if (wb > wa + 0.5) { const m = box(g, wb - wa, 0.06, 940, (wa + wb) / 2, yW, zc, M.water); m.userData.noLift = true; }
      if (rv.big || hi - lo >= 100) for (const [ue, dir] of [[lo + 7, 1], [hi - 7, -1]]) { if (ue < x0 || ue >= x0 + RIDE_CH) continue; // 堤防：天端は線路より少し低く、川の側へのり
        for (const sd of [-1, 1]) { const z1 = zc + sd * 6, L2 = 470; const top = vb(6, 0.5, L2, ue, -1.9, z1 + sd * L2 / 2, '#8a8478'); top.userData.noLift = true; const sl = vb(elv * 1.6, 0.4, L2, ue + dir * (3 + elv * 0.7), -1.9 - elv / 2, z1 + sd * L2 / 2, '#6f8150'); sl.rotation.z = dir * Math.atan2(elv, elv * 1.6); sl.userData.noLift = true; } } }
    { const rq = R.rxings && !tun && !inStation ? R.rxings.filter((q) => q.s >= sLo && q.s < sHi) : [];
      if (R.hxings && !tun && !inStation) for (const q of R.hxings.filter((q) => q.s >= sLo && q.s < sHi).slice(0, 1)) { const ox = Math.max(x0 + 12, Math.min(x0 + RIDE_CH - 12, R.uDep + q.s * (R.dir || 1))), W = q.cls === 2 ? 17 : 24, Hd = q.cls === 2 ? 10 : 7.8, under = EL > 0 || brg; // v15.74k9 高速道路が線路をまたぐ
        if (under) continue; vb(W, 1.5, 160, ox, Hd - 1.5, zc, '#a8a49a', true); vb(W - 1, 0.08, 160, ox, Hd, zc, '#55534f').material = M.asph || M.vc; for (const sd of [-1, 1]) vb(0.3, 1.2, 160, ox + sd * (W / 2 - 0.15), Hd, zc, '#bdb9ae');
        const zs = tz.map((z) => z - zc), zlo = Math.min(...zs) - 6.5, zhi = Math.max(...zs) + 6.5; for (const zz of [zc + zlo, zc + zhi, zc + zhi + 30, zc + zlo - 30, zc + zhi + 60, zc + zlo - 60]) { const p2 = vb(2.2, Hd - 0.5, W * 0.55, ox, -1.0, zz, '#a8a49a', true); p2.position.y += Math.abs(zz - zc) > 12 ? GH(ox, zz) : 0; } } // v15.74k9 交わるほかの線路（O＝上を越える、L＝ほか。自分が鉄橋・高架なら下をくぐらせる）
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
      const near0 = zc + s * (dbl && Math.sign(R.dz2) === s ? 8.5 : 5.5);
      if (arr && s === V) continue; // 着く駅のホームの側はホームの絵にまかせる
      const rightS = s === (R.dir || 1), h1 = row ? (row[rightS ? 10 : 8] - 3) * 20 : 0, h2 = row ? (row[rightS ? 11 : 9] - 3) * 20 : 0, valley = h1 <= -30;
      const nBefore = g.children.length, gSide = g;
      // v15.74k8 本物の並ぶ道（いちばん近い車道。5m単位の距離と種類）
      const rdS = hasRd ? (sideH(cx, s) || {}).road : null, rCls = rdS ? rdS.c : 0, rW = rdS ? rdS.w : 4.2;
      const realRoad = !!rdS && !tun && !(arr && s === V), zR = realRoad ? zc + s * rdS.d : 0;
      // v15.74k9 ほかの線路（1981年にあった新幹線・私鉄・路面電車・国鉄のほかの線、OSM＋N05）：距離 oD(5m)・種別 oKd・高架 oEl
      const oD = row && row.length > 31 && row[rightS ? 33 : 31] !== 255 ? row[rightS ? 33 : 31] : 0, oK = oD ? row[rightS ? 34 : 32] : 0, oKd = oK & 7, oEl = oK >= 8 || oKd === 4 || oKd === 5 || oKd === 6;
      const realRail = oD > 0 && oKd > 0 && oD < 40 && !tun && !inStation && !(arr && s === V), oW = oKd === 4 || oKd === 5 ? 11.6 : oKd === 6 ? 3 : oKd === 3 || oKd === 2 || (oKd === 1 && R.urban > 0.4) ? 8 : 4.4;
      let zO = 0; if (realRail) { zO = zc + s * Math.max(oD * 5, Math.abs(near0 - zc) + oW / 2 + 2); if (realRoad && Math.abs(zO - zR) < (rW + oW) / 2 + 2) zO = zR + s * ((rW + oW) / 2 + 2.5); }
      // v15.74k9 1981年にあった高速道路（N06）：hD(5m)・hK 1 高速道路 2 都市高速（高架）
      const hD = row && row.length > 35 ? row[rightS ? 37 : 35] : 0, hK = hD ? row[rightS ? 38 : 36] : 0, realHwy = hD > 0 && hK > 0 && !tun && !inStation && !(arr && s === V), hW = hK === 2 ? 17 : 24;
      let zH = 0; if (realHwy) { zH = zc + s * Math.max(hD * 5, Math.abs(near0 - zc) + hW / 2 + 3); for (const [on, zz, ww] of [[realRoad, zR, rW], [realRail, zO, oW]]) if (on && Math.abs(zH - zz) < (ww + hW) / 2 + 2) zH = zz + s * ((ww + hW) / 2 + 3); }
      const onRoad = (z, pad) => (realRoad && Math.abs(z - zR) < rW / 2 + (pad || 4)) || (realRail && Math.abs(z - zO) < oW / 2 + (pad || 4)) || (realHwy && Math.abs(z - zH) < hW / 2 + (pad || 4)), treeR = (g2, vb2, x, z, ...a) => (onRoad(z, 3) ? null : tree(g2, vb2, x, z, ...a));
      if (realRoad) { for (let q = 0; q < RIDE_CH / 10; q++) { const xq0 = x0 + q * 10 + 5, m = vb(10.3, 0.5, rW, xq0, -1.28, zR, '#5f5e5a'); m.material = M.asph || M.vc; m.userData.lx = xq0; m.userData.lz = zR; m.rotation.z = Math.atan2(GH(xq0 + 5, zR) - GH(xq0 - 5, zR), 10); // 坂は傾ける
          if (rCls >= 2) { const cl = vb(5, 0.03, 0.14, xq0 - 2.5, -0.78, zR, '#e8e6df'); cl.userData.lx = xq0; cl.userData.lz = zR; }
          for (const sd of [-1, 1]) { const sh2 = vb(10.05, 0.12, 0.9, xq0, -1.05, zR + sd * (rW / 2 + 0.45), rCls >= 2 ? '#8a877e' : '#7d7466'); sh2.userData.lx = xq0; sh2.userData.lz = zR; } }
        if (rCls <= 2) for (let px = x0 + 4 + ((i * 11) % 13); px < x0 + RIDE_CH; px += 30) { const pz = zR + s * (rW / 2 + 0.9); for (const o of [vb(0.26, 8.8, 0.26, px, -1.0, pz, '#8a857a', true), vb(1.6, 0.1, 0.1, px, 6.9, pz, '#4a4036')]) { o.userData.lx = px; o.userData.lz = pz; } }
        if (rnd() < (rCls >= 3 ? 0.7 : rCls === 2 ? 0.45 : 0.15)) { const n0 = g.children.length, cxz = x0 + 5 + rnd() * (RIDE_CH - 10), lane = rCls >= 2 ? (rnd() < 0.5 ? -1 : 1) * rW * 0.22 : 0; carQ(g, cxz, zR + lane, lane > 0 ? Math.PI : 0, pick(['#e8e4da', '#b91c1c', '#1e3a8a', '#d6d3c8', '#3f6212', '#0f766e']), rCls >= 3 && rnd() < 0.25 ? 'bus' : 'car');
          for (let k = n0; k < g.children.length; k++) { const o = g.children[k]; o.position.y += -0.78; o.userData.lx = cxz; o.userData.lz = zR; } } }
      LM_CLEAR = []; if (R.lm3 && !tun && !inStation && !arr) for (const q of R.lm3) { const u = R.uDep + q.s * (R.dir || 1); if (u < x0 - 30 || u >= x0 + RIDE_CH + 30 || !q.look || q.look * (R.dir || 1) !== s) continue; const dd = q.kd === 'k' ? Math.max(150, Math.min(420, q.d)) : Math.max(16, Math.min(150, q.d)), a = zc + s * (dd - (q.kd === 'k' ? 40 : 8)), b = zc + s * (dd + (q.kd === 'k' ? 40 : 36)); LM_CLEAR.push({ x0: u - (q.kd === 'k' ? 40 : 16), x1: u + (q.kd === 'k' ? 40 : 16), z0: Math.min(a, b), z1: Math.max(a, b) }); } // v15.74z19 目印の所は家を建てない
      if (R.blds && !tun && !inStation && !arr) for (const q of R.blds) { const u = R.uDep + q.s * (R.dir || 1); if (Math.abs(u - cx) > q.len / 2 + 80 || q.look * (R.dir || 1) !== s) continue; const a = zc + s * Math.max(12, q.d - 2), b = zc + s * (Math.max(12, q.d) + Math.min(q.dep, 120) + 4); LM_CLEAR.push({ x0: u - q.len / 2 - 4, x1: u + q.len / 2 + 4, z0: Math.min(a, b), z1: Math.max(a, b) }); } // v15.74k9 学校・病院・墓地の所は家を建てない
      for (const [b0, b1] of [[0, 26], [26, 72], [72, 150]]) {
        if (valley && b0 >= 72) continue; // 谷の底は地形と川で
        const zA = near0 + s * b0, zB = near0 + s * b1, zm = (zA + zB) / 2, dz = Math.abs(zB - zA);
        const town = R.urban + (R.nearSt || 0), r = rnd();
        const sea = R.sea && R.sea[s] && b0 >= 26; // 海ぞい：その側の中・遠い帯は海
        let kind = sea ? 'sea' : R.urban > 0.55 ? (r < 0.06 ? 'grove' : 'town') : b0 >= 72 && r < 0.4 * (R.hilly != null ? R.hilly : 0.6) ? 'hill' : r < 0.12 + town * 0.45 ? (R.urban > 0.4 && rnd() < 0.5 ? 'town' : 'village') : r < 0.2 + town * 0.45 ? 'grove' : r < 0.32 + town * 0.4 ? 'field' : 'paddy';
        if (row) { const right = s === (R.dir || 1), c = row[(right ? 4 : 1) + (b0 < 26 ? 0 : b0 < 72 ? 1 : 2)]; const k2 = LKIND[c]; if (k2) kind = k2 === 'town' && R.urban > 0.55 ? 'town' : k2 === 'grove' && b0 >= 72 && (row[right ? 10 : 8] - 3) * 20 >= 30 ? 'grove' : k2; }
        if (R.show) { const ov = R.show.kindAt(sOf(cx), s, b0, kind); if (ov === 'skip') continue; if (ov) kind = ov; } // v15.74z15 見本の区間の土地の読みかえ
        if (kind === 'sea') { if (!row) box(g, RIDE_CH + 0.2, 0.02, dz + 0.2, cx, -1.22, zm, M.water).userData.noLift = true; continue; }
        if (kind === 'water') { box(g, RIDE_CH + 0.2, 0.02, dz - 2, cx, -1.3, zm, M.water).userData.noLift = true; continue; } // 川・池（地形がくぼむ）
        if (kind === 'beach') { for (let k = 0; k < 2; k++) if (rnd() < 0.4) vb(4 + rnd() * 3, 0.6, 1.6, x0 + rnd() * RIDE_CH, -1.0, zA + s * rnd() * dz, '#6a5a44'); continue; } // 浜（砂の色は地形）と小舟
        if (kind === 'open') { // v15.74z14 空き地・工場・道：のこぎり屋根の工場や倉庫、金網、やぶ
          if (b0 < 26) { vb(RIDE_CH, 1.8, 0.05, cx, -1.0, zA + s * 1.2, '#6f7470'); for (let px = x0 + 1; px < x0 + RIDE_CH; px += 3) vb(0.07, 1.9, 0.07, px, -1.0, zA + s * 1.2, '#5a5e5a'); for (let k = 0; k < 3; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (3 + rnd() * (dz - 4)), R, pick, 'bush'); continue; }
          const rk = rnd();
          if (rk > (R.urban > 0.3 ? 0.6 : 0.3) && rk < 0.8) { // 学校（鉄筋三階の校舎と土の校庭）・公園
            if (rnd() < 0.55) { const Ls = Math.min(RIDE_CH - 2, 34 + rnd() * 12), sz = zA + s * (dz - 9), sx = x0 + RIDE_CH / 2; vb(Ls, 9.6, 9, sx, -1.0, sz, '#e8e4d8', true); vb(Ls + 0.4, 0.4, 9.4, sx, 8.6, sz, '#cfcabd');
              for (let f = 0; f < 3; f++) vb(Ls - 2, 1.3, 0.1, sx, -1.0 + f * 3.2 + 1.2, sz - s * 4.55, '#3a4656'); vbS(RIDE_CH, 0.6, Math.max(2, dz - 14), cx, -1.58, zA + s * (dz - 14) / 2, '#a89678'); }
            else for (let k = 0; k < 5; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (2 + rnd() * (dz - 4)), R, pick);
            continue; }
          if (rk <= (R.urban > 0.3 ? 0.6 : 0.3)) { const L = Math.min(RIDE_CH - 2, 22 + rnd() * 24), Wd = Math.max(8, Math.min(dz - 6, 12 + rnd() * 16)), H = 4.5 + rnd() * 3.5, fx = x0 + L / 2 + 1 + rnd() * Math.max(0, RIDE_CH - L - 2), fz = zA + s * (3 + Wd / 2 + rnd() * Math.max(0, dz - Wd - 6));
            const wc = pick(['#a9a59a', '#9c978a', '#b8b0a0', '#8e8a7e', '#9aa0a0']); vb(L, H, Wd, fx, -1.0, fz, wc, true);
            if (rnd() < 0.6) { const n = Math.max(2, Math.floor(Wd / 4.5)); for (let k = 0; k < n; k++) { const zk = fz - Wd / 2 + (k + 0.5) * Wd / n; vb(L, 1.5, Wd / n * 0.55, fx, -1.0 + H, zk + Wd / n * 0.2, '#6f7378'); vb(L, 1.2, 0.18, fx, -1.0 + H, zk - Wd / n * 0.08, '#3e4a55'); } } // のこぎり屋根（明かり窓）
            else vb(L + 0.6, 0.5, Wd + 0.6, fx, -1.0 + H, fz, pick(['#6a6f74', '#7a5a48', '#55606a']));
            for (let wx = fx - L / 2 + 2; wx < fx + L / 2 - 2; wx += 4) vb(2.2, 1.1, 0.12, wx, -1.0 + H * 0.55, fz - s * (Wd / 2 + 0.05), '#3e4a55'); // 線路側の窓
            if (rnd() < 0.35) { const ch = vb(1.1, 14 + rnd() * 10, 1.1, fx + L * 0.3, -1.0, fz + s * Wd * 0.2, '#8a5a44', true); void ch; } // れんがの煙突
            else if (rnd() < 0.4) { vb(3.2, 3, 3.2, fx - L * 0.3, -1.0 + H, fz, '#b0aea6'); } // 屋上の水槽
          } else { vb(RIDE_CH, 0.05, dz - 2, cx, -1.02, zm, '#8a857a'); if (rnd() < 0.5) for (let k = 0; k < 2 + Math.floor(rnd() * 3); k++) vb(6.5, 2.6, 2.3, x0 + rnd() * RIDE_CH, -1.0, zA + s * (4 + rnd() * (dz - 8)), pick(['#2f5d8a', '#b91c1c', '#e8e4da', '#3f6212']), true); } // 資材置き場・トラック
          for (let k = 0; k < 2; k++) if (rnd() < 0.6) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (1 + rnd() * 3), R, pick, 'bush');
          continue; }
        if (kind === 'waste') { for (let k = 0; k < 6; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * rnd() * dz, R, pick, 'bush'); // やぶ
          for (let k = 0; k < 2; k++) if (rnd() < 0.5) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (2 + rnd() * (dz - 3)), R, pick); continue; }
        if (kind === 'orchard') { if (!(row && Math.abs(GH(cx, zA + s * 2) - GH(cx, zB - s * 2)) > 2.5)) vbS(RIDE_CH, 0.6, dz, cx, -1.61, zm, pick(RIDE_COL.soil)); for (let x = x0 + 3; x < x0 + RIDE_CH; x += 6) for (let zz = 3; zz < dz - 2; zz += 6) treeR(g, vb, x + (rnd() - 0.5), zA + s * zz, R, pick, 'bush'); continue; }
        if (kind === 'paddy' || kind === 'field') { if (row && Math.abs(GH(cx, zA + s * 2) - GH(cx, zB - s * 2)) > 2.5) continue; // 斜面は地形の色だけ
          const n = 2 + Math.floor(rnd() * 2), wseg = RIDE_CH / n;
          for (let k = 0; k < n; k++) { const xa = x0 + k * wseg; const zz = zA + s * dz * 0.02, SL = SEASON_LAND[SEASON], cut = rnd() < SL.cut, snowP = snowAmt(R, 0) > 0.5;
            const col = snowP ? pick(['#eef1f4', '#e6eaee', '#f2f4f6']) : kind === 'field' ? pick(RIDE_COL.soil) : SL.rc && !cut ? pick(SL.rc) : cut ? pick(RIDE_COL.cut) : pick(RIDE_COL.paddy);
            { const pm = vbS(wseg - 0.6, 0.6, dz - 0.6, xa + wseg / 2, -1.61, zm, col); if (kind === 'paddy' && !snowP) pm.material = (cut ? M.stub : SEASON === 'spring' ? (M.water || M.rice) : M.rice) || pm.material; } // v15.74k4 稲の列・刈り株
            vb(0.5, 0.68, dz, xa + 0.25, -1.62, zm, RIDE_COL.aze);
            if (kind === 'field' && !snowP && SEASON !== 'winter') for (let q = 1; q < 8; q++) vb(wseg - 1.5, 0.12, 0.35, xa + wseg / 2, -1.02, zA + s * dz * q / 8, RIDE_COL.crop);
            else if (cut && SEASON === 'autumn' && b0 < 72 && rnd() < 0.55) { const hz = zA + s * (2 + rnd() * (dz - 4)), hl = Math.min(wseg - 3, 8 + rnd() * 8), hx = xa + wseg / 2; // はざ掛け
              for (let q = 0; q <= 4; q++) vb(0.08, 2.0, 0.08, hx - hl / 2 + q * hl / 4, -1.0, hz, '#6b5a40'); vb(hl, 0.9, 0.35, hx, 0.0, hz, RIDE_COL.haze, true); }
          }
        } else if (kind === 'village' || kind === 'town') {
          // v15.74z14 家は道にそって並ぶ（町は軒をつらね、村はまばら）。道ばたに電柱
          const city = R.urban > 0.55, dense = kind === 'town', tallP = city ? (b0 < 26 ? 0.06 : b0 < 72 ? 0.2 + (R.urban - 0.55) * 0.5 : 0.3 + (R.urban - 0.55) * 0.6) : 0.12;
          const roadZ = zA + s * 2.6, own = !(realRoad && (zR - zA) * s >= -4 && (zR - zB) * s <= 4); if (own) vb(RIDE_CH + 0.4, 0.3, dense ? 5 : 3.6, cx, -1.3, roadZ, dense ? '#6e6d68' : '#8a8274').material = dense ? (M.asph || M.vc) : (M.soil || M.vc); // 本物の道がこの帯にあれば作り話の道はやめる
          if (own) for (let px = x0 + 3 + ((i * 7) % 11); px < x0 + RIDE_CH; px += 30) { vb(0.26, 8.8, 0.26, px, -1.0, roadZ - s * 2.4, '#8a857a', true); vb(1.6, 0.1, 0.1, px, 6.9, roadZ - s * 2.4, '#4a4036'); vb(0.5, 0.7, 0.5, px + 0.35, 5.6, roadZ - s * 2.4, '#7a7a76'); } // 電柱と柱上の変圧器
          for (let rz = 9.5, row2 = 0; rz < dz - 4 && row2 < (dense ? 4 : 2); rz += dense ? 12 : 16, row2++) {
            let x = x0 + rnd() * (dense ? 2 : 8);
            while (x < x0 + RIDE_CH - 4) { const sp = dense ? 9 + rnd() * 3 : 13 + rnd() * 16; let ww = 0; const hz = zA + s * (rz + rnd() * (dense ? 0.8 : 3)); if (rnd() < (dense ? 0.92 : 0.55) && !onRoad(hz, 7)) ww = house(g, vb, x + 4.5, hz, R, pick, dense && rnd() < tallP, dense, dense && row2 === 0 && rnd() < (city ? 0.75 : 0.5)) || 0; x += sp + Math.max(0, ww - 10); } }
          if (!dense) for (let k = 0; k < 3; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, zA + s * (6 + rnd() * (dz - 8)), R, pick); // 屋敷林
        } else if (kind === 'grove') { const n = (row ? 2 : 4) + Math.floor(rnd() * 4); for (let k = 0; k < n; k++) treeR(g, vb, x0 + 2 + rnd() * (RIDE_CH - 4), zA + s * (2 + rnd() * (dz - 4)), R, pick); }
        else if (!row) for (let q = 0; q < 2; q++) { const h = new T.Mesh(sph(1, 12, 6, Math.PI / 2), M.vc); h.userData.col = pick(['#3f5a36', '#46603a', '#3a5232', '#4a5a34']); h.scale.set(RIDE_CH * (0.5 + rnd() * 0.5), 4 + rnd() * 9, dz * (0.3 + rnd() * 0.3)); h.position.set(x0 + rnd() * RIDE_CH, -1.5, zm + s * (rnd() - 0.3) * dz * 0.5); h.receiveShadow = true; g.add(h); } // 低い丘（里山）
      }
      // v15.74z13 山肌と谷は地形メッシュ（terrain）で。ここでは木と谷底の川だけ
      if (row && (h1 >= 30 || h2 >= 60)) { for (let k = 0; k < 64; k++) { const d = 13 + Math.pow(rnd(), 1.6) * 110; treeR(g, vb, x0 + rnd() * RIDE_CH, near0 + s * (d - 5), R, pick, rnd() < 0.55 ? 'cedar' : null); } for (let k = 0; k < 8; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, near0 + s * (8 + rnd() * 6), R, pick, 'bush'); } // 杉の植林と林の縁のやぶ
      else if (valley) { const wet = row[rightS ? 5 : 2] === 12 || row[rightS ? 6 : 3] === 12 || row[rightS ? 5 : 2] === 11;
        for (let k = 0; k < 5; k++) treeR(g, vb, x0 + rnd() * RIDE_CH, near0 + s * (12 + rnd() * 50), R, pick);
        if (wet) { const hb = Math.min(h1, h2 * 0.8) - 1.5; box(g, RIDE_CH + 0.4, 0.03, 34, cx, -1.05 + hb, near0 + s * 150, M.water).userData.noLift = true; } }
      { const cF = row ? row[(rightS ? 4 : 1) + 2] : (R.urban > 0.5 ? 7 : 0); // v15.74z14 遠くの町並み（150〜330m）：かんたんな家を道の格子に
        if ((cF === 7 || cF === 8) && !(arr && s === V)) { const RL = REGION_LOOK[R.region] || REGION_LOOK.mild, dens = cF === 7 ? (R.urban > 0.55 ? 0.9 : 0.75) : 0.3;
          for (let rd = 152; rd < 330; rd += 15) for (let x = x0 + 2 + rnd() * 4; x < x0 + RIDE_CH - 3; x += 9 + rnd() * 4) { if (rnd() > dens) continue;
            const w = 6 + rnd() * 3, dd = 6 + rnd() * 2, hh = rnd() < (R.urban > 0.6 ? 0.25 : 0.06) ? 9 + rnd() * 12 : rnd() < 0.5 ? 5.2 : 2.9, z2 = near0 + s * (rd - 5.5 + rnd() * 2);
            const a1 = vb(w, hh, dd, x, -1.0, z2, hh > 8 ? pick(['#b8b4a8', '#c8c2b2', '#a8a69e']) : pick(RL.walls)[0]); a1.castShadow = false; a1.userData.lx = x; a1.userData.lz = z2;
            if (hh < 8) { const a2 = vb(w + 0.7, 1.3, dd + 0.7, x, hh - 1.0, z2, pick(RL.roofs)[0]); a2.userData.lx = x; a2.userData.lz = z2; }
            else for (let fy = 1.2; fy < hh - 1.5; fy += 3.1) { const gw = box(gSide, w - 0.8, 1.3, 0.05, x, -1.0 + fy, z2 - s * (dd / 2 + 0.03), R.night && rnd() < 0.5 ? M.lit : (M.glass || M.vc)); gw.userData.col = '#5a6b7b'; gw.userData.lx = x; gw.userData.lz = z2; } } }
        else if (((cF >= 1 && cF <= 4) || cF === 6) && !(arr && s === V)) { // v15.74k6 遠くの田畑：散居の農家と屋敷林、送電線の鉄塔
          const RL = REGION_LOOK[R.region] || REGION_LOOK.mild, hsh = (a) => Math.abs(Math.sin(a * 12.9898 + 4.1) * 43758.5453) % 1, ka = x0, up = new T.Vector3(0, 1, 0);
          const put = (o, x, z) => { o.userData.lx = x; o.userData.lz = z; return o; };
          if (cF !== 6 && rnd() < 0.55) { const x = x0 + 8 + rnd() * (RIDE_CH - 16), z2 = near0 + s * (125 + rnd() * 310), n = 1 + Math.floor(rnd() * 3);
            for (let q = 0; q < n; q++) { const hx = x + (rnd() - 0.5) * 16, hz = z2 - s * rnd() * 6, w = 8 + rnd() * 4, dd = 6 + rnd() * 2.5, hh = rnd() < 0.45 ? 5.4 : 3.3, rf = pick(RL.roofs)[0];
              put(vb(w, hh, dd, hx, -1.0, hz, pick(RL.walls)[0]), hx, hz); put(vb(w + 0.9, 1.7, dd + 1.0, hx, hh - 1.0, hz, rf), hx, hz); put(vb(w * 0.55, 1.2, dd * 0.4, hx, hh + 0.4, hz, rf), hx, hz); }
            for (let q = 0, nq = 4 + Math.floor(rnd() * 4); q < nq; q++) { const t = new T.Mesh(sph(1, 9, 5, Math.PI / 2), M.vc), tx = x + (rnd() - 0.5) * 30, tz = z2 + s * (5 + rnd() * 12); // 屋敷林（家の裏をかこむ高い木）
              t.userData.col = pick(['#3d5634', '#455f38', '#364d30', '#4b6440', '#2f4529']); t.scale.set(4 + rnd() * 5, 8 + rnd() * 10, 4 + rnd() * 4); t.position.set(tx, -1.6, tz); g.add(put(t, tx, tz)); } }
          const seg = Math.floor(ka / 4200), on = hsh(seg * 3.7 + s * 1.3) < 0.4;
          if (on) { const dL = 170 + hsh(seg * 5.1 + s) * 170, zL = near0 + s * dL, kt = Math.ceil(ka / 320) * 320 - ka, H = 34 + hsh(seg) * 10, GR = '#8f949a';
            if (kt < RIDE_CH) { const tx = x0 + kt;
              for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const A = new T.Vector3(a * 3.4, 0, b * 3.4), B = new T.Vector3(a * 0.7, H, b * 0.7), dv = B.clone().sub(A), L = dv.length(), m = new T.Mesh(cyl(0.13, 0.22, L, 4), M.vc); m.userData.col = GR; m.quaternion.setFromUnitVectors(up, dv.normalize()); m.position.set(tx + (A.x + B.x) / 2, -1.0 + (A.y + B.y) / 2, zL + (A.z + B.z) / 2); g.add(put(m, tx, zL)); }
              for (let hy = 4; hy < H; hy += 5.5) { const r = 3.4 - (3.4 - 0.7) * hy / H; put(vb(r * 2, 0.12, 0.12, tx, -1.0 + hy, zL - r, GR), tx, zL); put(vb(r * 2, 0.12, 0.12, tx, -1.0 + hy, zL + r, GR), tx, zL); put(vb(0.12, 0.12, r * 2, tx - r, -1.0 + hy, zL, GR), tx, zL); put(vb(0.12, 0.12, r * 2, tx + r, -1.0 + hy, zL, GR), tx, zL); }
              for (const ay of [H - 14, H - 8.5, H - 3]) put(vb(0.5, 0.4, 13, tx, -1.0 + ay, zL, GR), tx, zL);
              put(vb(0.3, 3.5, 0.3, tx, -1.0 + H, zL, GR), tx, zL); }
            const sag = (x) => { const t = (((x % 320) + 320) % 320) / 320; return -6 * 4 * t * (1 - t); }, wire = (y0, z, th) => { for (let q = 0; q < 5; q++) { const xa = x0 + q * 10, xb = xa + 10.05, yA = y0 + sag(xa), yB = y0 + sag(xb), m = box(g, Math.hypot(xb - xa, yB - yA), th, th, (xa + xb) / 2, (yA + yB) / 2, z, M.vc); m.rotation.z = Math.atan2(yB - yA, xb - xa); m.userData.col = '#3e3f42'; put(m, x0 + RIDE_CH / 2, zL); } }; // 電線は鉄塔のあいだでたるむ
            for (const ay of [H - 14, H - 8.5, H - 3]) for (const oz of [-6.2, 6.2]) wire(-1.0 + ay - 1.6, zL + oz, 0.14);
            wire(-1.0 + H + 3.3, zL, 0.1); } } } // v15.74k3 遠くのビルにも窓の帯
      if (realRail) { // v15.74k9 ほかの線路をかく（10mずつ、坂は傾ける。高架は橋脚つき）
        const put = (o, x, z) => { o.userData.lx = x; o.userData.lz = z; return o; }, shin = oKd === 4 || oKd === 5, nT = oKd === 6 ? 0 : oW >= 8 ? 2 : 1, Hd = oEl ? (shin ? 8.5 : 6.5) : 0, elec = shin || oKd === 2 || oKd === 3 || (oKd === 1 ? elecH : false), CG = shin ? '#b9b5aa' : '#a9a59a';
        const tzs = nT === 2 ? [zO - 2.1, zO + 2.1] : [zO];
        (R.parTr = R.parTr || new Map()).set(`${i}|${s}`, { z: zO - zc, Hd, kd: oKd, n: nT }); // v15.78f1 並ぶ線路を走る列車がこの位置を使う
        for (let q = 0; q < RIDE_CH / 10; q++) { const xq0 = x0 + q * 10 + 5, tilt = Math.atan2(GH(xq0 + 5, zO) - GH(xq0 - 5, zO), 10), T_ = (o) => { o.rotation.z = tilt; return put(o, xq0, zO); };
          if (oKd === 6) { T_(vb(10.1, 1.5, 0.9, xq0, -1.0 + Hd + 3, zO, '#cfcac0')); continue; } // モノレールのけた
          if (oEl) { T_(vb(10.1, 0.9, oW, xq0, -1.0 + Hd - 0.9, zO, CG)); for (const sd of [-1, 1]) T_(vb(10.1, shin ? 2.1 : 1.1, 0.25, xq0, -1.0 + Hd, zO + sd * (oW / 2 - 0.12), shin ? '#c9c6bd' : '#bdb9ae')); }
          else if (oKd !== 3) T_(vb(10.2, 0.5, oW - 0.6, xq0, -1.38, zO, RIDE_COL.ballast)).material = M.bal || M.vc;
          else T_(vb(10.2, 0.3, oW, xq0, -1.2, zO, RIDE_COL.road)).material = M.asph || M.vc; // 路面電車は道の中
          for (const tz2 of tzs) { if (!shin && oKd !== 3) for (let x = xq0 - 4.5; x < xq0 + 5; x += 1.25) put(vb(0.22, 0.07, 2.1, x, -0.92 + Hd, tz2, RIDE_COL.sleeper), x, zO);
            if (shin) T_(vb(10.1, 0.25, 2.6, xq0, -0.98 + Hd, tz2, '#9c988e')); // スラブ軌道
            for (const sd of [-0.53, 0.53]) T_(box(g, 10.05, 0.13, 0.07, xq0, -0.86 + Hd, tz2 + sd, M.rail));
            if (elec) T_(vb(10.1, 0.03, 0.03, xq0, (shin ? 4.9 : 4.4) + Hd, tz2, RIDE_COL.wire)); } }
        if (oKd !== 6) for (const px of [x0 + 12.5, x0 + 37.5]) { // 電柱と橋脚
          if (elec && px < x0 + 25) { const pz2 = zO + s * (oW / 2 + 0.3); put(vb(0.3, (shin ? 7.2 : 6.6), 0.3, px, -1.0 + Hd, pz2, shin ? '#8d8f8c' : RIDE_COL.pole, true), px, zO); put(vb(0.14, 0.14, oW / 2 + 1.2, px, (shin ? 5.6 : 5.0) + Hd, zO + s * (oW / 4), '#6a6a66'), px, zO); }
          if (oEl) for (const sd of [-1, 1]) { const cz = zO + sd * (oW / 2 - 1.4); put(vb(1.2, Hd - 0.9, 1.2, px, -1.0, cz, CG, true), px, cz); } }
        if (oKd === 6) for (const px of [x0 + 12.5, x0 + 37.5]) put(vb(1.4, Hd + 2.2, 1.4, px, -1.0, zO, '#c4bfb4', true), px, zO);
        if (!R.oRailSeen) R.oRailSeen = {}; R.oRailSeen[oKd] = (R.oRailSeen[oKd] || 0) + 1; }
      if (realHwy) { // v15.74k9 高速道路（盛土の上の4車線・中央分離帯・ガードレール）／都市高速（高架）
        const put = (o, x, z) => { o.userData.lx = x; o.userData.lz = z; return o; }, AS = M.asph || M.vc;
        for (let q = 0; q < RIDE_CH / 10; q++) { const xq0 = x0 + q * 10 + 5, tilt = hK === 2 ? 0 : Math.atan2(GH(xq0 + 5, zH) - GH(xq0 - 5, zH), 10), T_ = (o) => { o.rotation.z = tilt; return put(o, xq0, zH); };
          if (hK === 2) { T_(vb(10.1, 1.5, hW, xq0, 8.6, zH, '#a8a49a')); T_(vb(10.1, 0.08, hW - 1, xq0, 10.1, zH, '#55534f')).material = AS; for (const sd of [-1, 1]) T_(vb(10.1, 1.3, 0.3, xq0, 10.1, zH + sd * (hW / 2 - 0.15), '#bdb9ae')); T_(vb(10.1, 0.8, 0.5, xq0, 10.1, zH, '#bdb9ae')); continue; }
          T_(vb(10.2, 2.2, hW + 6, xq0, -2.6, zH, '#6f7f50')); // 盛土（草）
          for (const sd of [-1, 1]) { const zz = zH + sd * 6.6; T_(vb(10.2, 0.12, 9.6, xq0, -0.42, zz, '#55534f')).material = AS; if (q % 2 === 0) T_(vb(5, 0.02, 0.14, xq0 - 2.5, -0.29, zz, '#e8e6df'));
            for (const ez of [zH + sd * 1.8, zH + sd * 11.6]) T_(vb(10.1, 0.32, 0.08, xq0, 0.1, ez, '#d9d9d4')); }
          T_(vb(10.2, 0.2, 3.4, xq0, -0.4, zH, '#5d7046')); }
        if (hK === 2) for (const px of [x0 + 12.5, x0 + 37.5]) { put(vb(2.0, 8.6, 2.2, px, -1.0, zH, '#a8a49a', true), px, zH); put(vb(2.0, 1.2, hW - 2, px, 7.4, zH, '#a8a49a'), px, zH); }
        else if (rnd() < 0.7) for (let k = 0, nk = 1 + Math.floor(rnd() * 3); k < nk; k++) { const n0 = g.children.length, cxz = x0 + 5 + rnd() * (RIDE_CH - 10), sd = rnd() < 0.5 ? -1 : 1, lz = zH + sd * (4.6 + (rnd() < 0.5 ? 0 : 3.6)); carQ(g, cxz, lz, sd * s > 0 ? Math.PI : 0, pick(['#e8e4da', '#b91c1c', '#1e3a8a', '#d6d3c8', '#3f6212', '#f5f5f0']), rnd() < 0.3 ? 'bus' : 'car');
          for (let k2 = n0; k2 < g.children.length; k2++) { const o = g.children[k2]; o.position.y += -0.36; put(o, cxz, zH); } } }
      if (R.lm3 && !tun && !inStation && !arr) for (const q of R.lm3) { const u = R.uDep + q.s * (R.dir || 1); if (u < x0 || u >= x0 + RIDE_CH || !q.look || q.look * (R.dir || 1) !== s) continue; landmark(g, vb, q, u, zc, s, R, pick, GH); } // v15.74z19 沿線の神社・寺・城
      if (R.blds && !tun && !inStation && !arr) for (const q of R.blds) { const u = R.uDep + q.s * (R.dir || 1); if (u < x0 || u >= x0 + RIDE_CH || q.look * (R.dir || 1) !== s) continue; bigPlace(g, vb, q, u, zc, s, R, pick); } // v15.74k9 本物の位置の学校・病院・墓地・競技場
      // 地形の上にのせる（家・木はその中心の高さで）
      for (let k = nBefore; k < gSide.children.length; k++) { const o = gSide.children[k]; if (o.userData.noLift) continue; const ux = o.userData.lx != null ? o.userData.lx : o.position.x, uz = o.userData.lz != null ? o.userData.lz : o.position.z; o.position.y += GH(ux, uz) - gSide.position.y; } // v15.74z19 高架・鉄橋の下で g を -EL 下げた組に入れた物は、GH が下げた分とで二重に沈んでいた（7m埋まる）
    }
    });
    if (R.show) piece(cx, () => R.show.chunk({ T, g, G, vb, box, tree, house, putRoof, M, GH, R, x0, cx, zc, sOf, rnd, pick, RIDE_CH, mat, sph, cyl, tun, brg, EL }));
    return finish();
  };
  // v15.74k3 町の大きい建物：団地・雑居ビル・事務所ビル。窓は1つずつ枠とガラス、夜は明かり。返り値は幅
  const bldg = (g, x, z, R, pick, M) => {
    const tw = Math.sign(z - R.zc) || 1, Y0 = -1.0, G = M.glass || M.vc, NT = R.night;
    const bx = (W, H, D, px, py, pz, mt, col) => { const m = box(g, W, H, D, px, py, pz, mt); m.userData.col = col; return m; };
    const r = rnd(), type = R.urban > 0.7 ? (r < 0.35 ? 'office' : r < 0.72 ? 'zakkyo' : 'danchi') : (r < 0.45 ? 'danchi' : r < 0.85 ? 'zakkyo' : 'office');
    const gl = () => (NT && rnd() < 0.55 ? M.lit : G);
    let w, d, h;
    if (type === 'danchi') { const fl = 4 + (rnd() < 0.45 ? 1 : 0), FH = 2.75; w = 16 + rnd() * 10; d = 9; h = fl * FH + 0.7;
      const b = bx(w, h, d, x, Y0, z, M.wallP, pick(['#e8e4da', '#ddd8cc', '#e4dccb', '#d8dcd6'])); b.castShadow = b.receiveShadow = true;
      const fz = z - tw * d / 2, U = 5.4, n = Math.max(2, Math.round(w / U)), uw = w / n, front = rnd() < 0.6; // 線路側がベランダ側か、廊下側か
      for (let f = 0; f < fl; f++) { const y = Y0 + 0.7 + f * FH;
        if (front) { bx(w - 0.3, 0.14, 1.1, x, y, fz - tw * 0.55, M.conc, '#c9c4b7'); bx(w - 0.3, 1.0, 0.1, x, y + 0.14, fz - tw * 1.1, M.wallP, '#e6e1d5'); // ベランダの床と手すり壁
          for (let k = 0; k <= n; k++) bx(0.1, FH - 0.2, 1.1, x - w / 2 + 0.15 + k * (w - 0.3) / n, y, fz - tw * 0.55, M.wallP, '#d6d1c4'); // 仕切り
          for (let k = 0; k < n; k++) { const ux = x - w / 2 + (k + 0.5) * uw; bx(uw * 0.62, 1.9, 0.04, ux - uw * 0.1, y + 0.2, fz - tw * 0.03, gl(), '#5e6e7d'); bx(uw * 0.22, 0.9, 0.04, ux + uw * 0.33, y + 1.0, fz - tw * 0.03, gl(), '#5e6e7d');
            if (!NT && rnd() < 0.3) bx(uw * 0.5, 0.55, 0.03, ux, y + 1.25, fz - tw * 0.85, M.vc, pick(['#f2f2ee', '#d7e3ee', '#e8d6c6', '#cfd8c0', '#f0e6b8'])); } } // 洗濯物
        else { bx(w - 0.3, 0.14, 1.4, x, y, fz - tw * 0.7, M.conc, '#c9c4b7'); bx(w - 0.3, 1.05, 0.12, x, y + 0.14, fz - tw * 1.4, M.wallP, '#e6e1d5'); // 廊下
          for (let k = 0; k < n; k++) { const ux = x - w / 2 + (k + 0.5) * uw; bx(0.85, 1.9, 0.05, ux - uw * 0.25, y + 0.14, fz - tw * 0.03, M.vc, pick(['#7a8a96', '#8a7a68', '#6b7d6b'])); bx(1.2, 0.8, 0.04, ux + uw * 0.15, y + 1.0, fz - tw * 0.03, gl(), '#5e6e7d'); } } }
      bx(w + 0.1, 0.5, d + 0.1, x, Y0 + h - 0.1, z, M.wallP, '#d2cdc0'); // 屋上の手すり壁
      if (rnd() < 0.6) bx(3.2, 2.4, 2.6, x + (rnd() - 0.5) * w * 0.5, Y0 + h + 0.4, z, M.wallP, '#c9c5bb'); // 高架水槽
      bx(0.06, 1.4, 1.0, x + w / 2 + 0.03, Y0 + h - 2.2, z, M.vc, '#2e5aa8'); // 号棟の番号（妻の青い板）
      return w; }
    if (type === 'zakkyo') { const fl = 3 + Math.floor(rnd() * (R.urban > 0.75 ? 5 : 3)), FH = 3.1; w = 7 + rnd() * 4; d = 10; h = fl * FH;
      const fc = pick(['#b9a48a', '#d3c7b0', '#a7a9a3', '#c9b9a0', '#9fa89a', '#c4a99a', '#e0dccf']), b = bx(w, h, d, x, Y0, z, M.tileW || M.wallP, fc); b.castShadow = b.receiveShadow = true;
      const fz = z - tw * d / 2, k = w > 9 ? 3 : 2, ww = (w - 1.2) / k - 0.4;
      for (let f = 1; f < fl; f++) { const y = Y0 + f * FH + 0.85; for (let q = 0; q < k; q++) { const wx = x - w / 2 + 0.6 + (q + 0.5) * (w - 1.2) / k; bx(ww + 0.14, 1.45, 0.06, wx, y - 0.07, fz - tw * 0.02, G, '#9a9d9f'); bx(ww, 1.3, 0.05, wx, y, fz - tw * 0.05, gl(), '#5d6e7e'); } }
      const sc = pick(['#f3efe4', '#1e3a8a', '#b91c1c', '#f5c400', '#14532d', '#fafafa', '#ea580c']); bx(w - 0.3, 0.8, 0.12, x, Y0 + 2.75, fz - tw * 0.1, NT && rnd() < 0.7 ? M.lit : M.vc, sc); // 1階の看板
      const op = NT ? rnd() < 0.5 : rnd() < 0.8; bx(w - 0.6, 2.3, 0.05, x, Y0 + 0.2, fz - tw * 0.04, op ? (NT ? M.lit : G) : M.vc, op ? '#4b5a66' : '#a3a6a8');
      const am = new T.Mesh(boxGeo(w - 0.3, 0.06, 1.2), M.vc); am.position.set(x, Y0 + 2.55, fz - tw * 0.6); am.rotation.x = -tw * 0.35; am.userData.col = pick(['#c2410c', '#1d4ed8', '#15803d', '#b91c1c', '#a16207']); g.add(am); // テントの庇
      if (rnd() < 0.55) { const sh = Math.min(h - 4, 3 + rnd() * 5); bx(0.28, sh, 0.9, x + (rnd() < 0.5 ? -1 : 1) * (w / 2 - 0.4), Y0 + 3.4, fz - tw * 0.55, NT && rnd() < 0.7 ? M.lit : M.vc, pick(['#dc2626', '#f5c400', '#1d4ed8', '#fafafa', '#16a34a'])); } // 袖看板
      bx(w + 0.1, 0.4, d + 0.1, x, Y0 + h - 0.05, z, M.wallP, '#cfcac0');
      if (rnd() < 0.35) { const bw = w * (0.6 + rnd() * 0.3); for (const sd of [-1, 1]) bx(0.12, 1.2, 0.12, x + sd * bw * 0.4, Y0 + h, z, M.vc, '#6b6b6b'); bx(bw, 2.0, 0.15, x, Y0 + h + 1.1, z - tw * 0.1, NT && rnd() < 0.5 ? M.lit : M.vc, pick(['#f5c400', '#b91c1c', '#fafafa', '#1e3a8a'])); } // 屋上の広告塔
      else if (rnd() < 0.5) bx(2.2, 2.0, 2.0, x + (rnd() - 0.5) * w * 0.4, Y0 + h + 0.35, z + tw * 1.5, M.wallP, '#c9c5bb');
      return w; }
    { const fl = 4 + Math.floor(rnd() * (R.urban > 0.75 ? 6 : 3)), FH = 3.4; w = 14 + rnd() * 8; d = 12; h = fl * FH + 0.6; // 事務所ビル（横長の窓・方立て）
      const b = bx(w, h, d, x, Y0, z, M.wallP, pick(['#cfcac0', '#bdb8ae', '#d8d3c8', '#a9adb0', '#c2b8a6'])); b.castShadow = b.receiveShadow = true;
      const fz = z - tw * d / 2, n = Math.max(3, Math.round((w - 1) / 2.4));
      for (let f = 1; f < fl; f++) { const y = Y0 + f * FH + 0.9; bx(w - 1.0, 1.55, 0.05, x, y, fz - tw * 0.03, NT && rnd() < 0.6 ? M.lit : G, '#5a6b7b');
        for (let q = 0; q <= n; q++) bx(0.12, 1.55, 0.12, x - (w - 1.0) / 2 + q * (w - 1.0) / n, y, fz - tw * 0.08, G, '#8d9296');
        bx(0.05, 1.55, d - 1.6, x + (tw > 0 ? 1 : -1) * (w / 2 + 0.03), y, z, NT && rnd() < 0.5 ? M.lit : G, '#5a6b7b'); }
      bx(w - 0.8, 2.6, 0.05, x, Y0 + 0.3, fz - tw * 0.03, NT ? M.lit : G, '#46525c'); const cn = new T.Mesh(boxGeo(5, 0.15, 2.2), M.vc); cn.position.set(x, Y0 + 3.1, fz - tw * 1.1); cn.userData.col = '#8a8d90'; g.add(cn); // 玄関の庇
      bx(w + 0.1, 0.6, d + 0.1, x, Y0 + h - 0.1, z, M.wallP, '#c3beb3'); bx(w * 0.3, 3.0, d * 0.35, x + w * 0.2, Y0 + h + 0.5, z + tw * 1.5, M.wallP, '#bdb8ae'); // 塔屋
      if (rnd() < 0.5) bx(3.0, 2.2, 3.0, x - w * 0.25, Y0 + h + 0.5, z, M.vc, '#9aa3a8'); // 冷却塔
      return w; }
  };
  // v15.74z19 地図データの目印を3Dで：神社（鳥居と社殿と杉）・寺（山門と本堂）・城（石垣と天守）。q.d＝線路からの距離
  // v15.74k9 学校（校庭・校舎・体育館・桜）・大学・病院・墓地・競技場を、地図データの位置と大きさで。q.d＝線路からいちばん近い所、q.len＝線路にそった長さ、q.dep＝奥行き
  const bigPlace = (g, vb, q, x, zc, s, R, pick) => { const M = rideMats(), n0 = g.children.length, NT = R.night, d0 = Math.max(14, q.d), L = Math.max(20, Math.min(q.len, 140)), DP = Math.max(16, Math.min(q.dep, 150));
    const zAt = (dd) => zc + s * (d0 + dd), G = M.glass || M.vc, gl = () => (NT && rnd() < 0.5 ? M.lit : G);
    const block = (w, h, dp, cx2, dd, wall, fl) => { const z = zAt(dd); vb(w, h, dp, cx2, -1.0, z, wall, true); const fz = z - s * (dp / 2 + 0.03); for (let f = 0; f < fl; f++) { const y = -1.0 + 1.0 + f * (h - 1.2) / fl; const m = box(g, w - 1.2, 1.35, 0.05, cx2, y, fz, gl()); m.userData.col = '#55687a'; } vb(w + 0.2, 0.5, dp + 0.2, cx2, h - 1.1, z, '#cfcbc0'); return z; };
    if (q.kd === 'S' || q.kd === 'U') {
      if (q.kd === 'S') { const yd = Math.min(DP * 0.55, 70), yl = Math.min(L, 110); vb(yl, 0.12, yd, x, -1.08, zAt(yd / 2), '#b9a27a'); // 校庭（土）
        for (let px = x - yl / 2; px <= x + yl / 2; px += 4) vb(0.08, 2.6, 0.08, px, -1.0, zAt(0.5), '#5d6266'); vb(yl, 2.4, 0.03, x, -0.9, zAt(0.5), '#4a5258'); // 金網のフェンス
        for (const gx of [x - yl / 2 + 6, x + yl / 2 - 6]) { vb(0.1, 2.4, 0.1, gx, -1.0, zAt(yd * 0.5 - 3.5), '#e8e8e8'); vb(0.1, 2.4, 0.1, gx, -1.0, zAt(yd * 0.5 + 3.5), '#e8e8e8'); vb(0.1, 0.1, 7, gx, 1.4, zAt(yd * 0.5), '#e8e8e8'); } // サッカーのゴール
        const bw = Math.min(L * 0.85, 75), zb = block(bw, 13.2, 11, x - L * 0.05, yd + 8, '#ecebe4', 4); // 4階の校舎
        vb(2.0, 2.0, 0.1, x - L * 0.05, 9.6, zb - s * 5.6, '#f8f8f4'); vb(1.4, 1.4, 0.12, x - L * 0.05, 9.9, zb - s * 5.62, '#2b2b2b'); // 時計
        const gx = x + Math.min(L / 2 - 14, bw / 2 + 4), gz = zAt(yd + 30); vb(26, 8, 20, gx, -1.0, gz, '#d9d4c8', true); const rf = box(g, 26.4, 1.2, 21, gx, 6.6, gz, M.vc); rf.userData.col = '#6b7d86'; rf.scale.y = 1; // 体育館
        for (let tx = x - yl / 2 + 3; tx < x + yl / 2; tx += 9) tree(g, vb, tx, zAt(1.5 + rnd()), R, pick, 'broad'); } // 校庭のまわりの桜
      else { const nb = 2 + Math.floor(rnd() * 3); for (let k = 0; k < nb; k++) block(24 + rnd() * 16, 12 + rnd() * 10, 14, x - L / 2 + (k + 0.5) * L / nb, 10 + rnd() * Math.min(40, DP * 0.5), pick(['#d8d2c4', '#c9b8a4', '#e4e0d6', '#b9b2a6']), 4 + Math.floor(rnd() * 2));
        for (let k = 0; k < 6; k++) tree(g, vb, x - L / 2 + rnd() * L, zAt(2 + rnd() * 8), R, pick, 'broad'); } }
    else if (q.kd === 'H') { const bw = Math.min(L * 0.8, 55), z = block(bw, 19, 15, x, Math.min(20, DP * 0.3) + 8, '#efe9dc', 6); vb(bw * 0.4, 4, 9, x - bw * 0.2, 18, z, '#e4ddcc');
      const sg = vb(bw * 0.45, 2.2, 0.15, x, 19.6, z - s * 7.6, NT ? '#f2f2f2' : '#1f4f8f'); if (NT) sg.material = M.lit; vb(L * 0.8, 0.12, Math.min(18, DP * 0.3), x, -1.08, zAt(Math.min(18, DP * 0.3) / 2 + 1), '#7a7a76'); } // 病院（看板と駐車場）
    else if (q.kd === 'C') { const cl = Math.min(L, 70), cd = Math.min(DP, 45); vb(cl, 0.15, cd, x, -1.08, zAt(cd / 2), '#a39e92'); let nGr = 0; // 墓地：灰色の墓石の列
      for (let zz = 2; zz < cd - 1 && nGr < 170; zz += 2.6) for (let xx = -cl / 2 + 1; xx < cl / 2 - 1 && nGr < 170; xx += 1.9 + rnd() * 0.5) { if (rnd() < 0.12) continue; const h = 0.9 + rnd() * 0.5, c = pick(['#8d8c88', '#9a9893', '#6f6e6b', '#b0aea8', '#7d7b77']); vb(0.9, 0.3, 0.8, x + xx, -1.0, zAt(zz), '#b5b0a5'); vb(0.42, h, 0.36, x + xx, -0.7, zAt(zz), c); nGr++; }
      for (let k = 0; k < 4; k++) tree(g, vb, x - cl / 2 + rnd() * cl, zAt(cd + 2 + rnd() * 5), R, pick, rnd() < 0.5 ? 'cedar' : 'pine'); }
    else if (q.kd === 'D') { const fl = Math.min(L, 120), fd = Math.min(DP, 90); vb(fl, 0.12, fd, x, -1.08, zAt(fd / 2 + 4), '#5f8a42'); // 競技場：芝・スタンド・照明塔
      const st = vb(fl, 9, 14, x, -1.0, zAt(fd + 11), '#b8b3a8', true); st.rotation.x = s * 0.35; vb(fl * 0.6, 3, 5, x, 8, zAt(fd + 16), '#9c978c');
      for (const [ax, az] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const lx = x + ax * (fl / 2 + 2), lz = zAt(az ? fd + 6 : 2); vb(0.7, 34, 0.7, lx, -1.0, lz, '#8f949a', true); const lb = vb(5, 3, 0.8, lx, 33, lz, '#f5f5f0'); if (NT) lb.material = M.lit; } }
    for (let k = n0; k < g.children.length; k++) { const o = g.children[k]; if (o.userData.lx == null) { o.userData.lx = x; o.userData.lz = zAt(Math.min(DP, 60) * 0.5); } } };
  const landmark = (g, vb, q, x, zc, s, R, pick, GH) => { const M = rideMats(), n0 = g.children.length; if (window.__lmDbg) window.__lmDbg.push({ kd: q.kd, name: q.name, x, z: zc + s * (q.kd === "k" ? Math.max(150, Math.min(420, q.d)) : Math.max(16, Math.min(150, q.d)) + (q.kd === "t" ? 22 : 16)), zc, g });
    const cy = (r0, r1, h, px, py, pz, col) => { const m = new T.Mesh(cyl(r0, r1, h, 10), M.vc); m.userData.col = col; m.position.set(px, py + h / 2, pz); m.castShadow = true; g.add(m); return m; };
    const roof = (kind, w, d, px, y, pz, col, rise, over) => { const b = g.children.length, rf = putRoof(g, { kind, axis: 'x', rise, over }, w, d, px, y, pz, M.roofK, M.wallP); g.children.slice(b).forEach((m, k) => { m.userData.col = k === 0 ? col : '#e8e2d2'; m.castShadow = true; }); return rf; };
    const at = (z, from) => { const h = GH(x, z) - g.position.y; for (let k = from; k < g.children.length; k++) { const o = g.children[k]; o.position.y += h; o.userData.noLift = true; o.userData.lx = x; o.userData.lz = z; } }; // 高さはここで1回だけ（外の「地形にのせる」と二重にならないように）
    if (q.kd === 's') { const zt = zc + s * Math.max(16, Math.min(150, q.d)), zh = zt + s * 16, red = '#c8412c', b = g.children.length;
      for (const dx of [-2.6, 2.6]) cy(0.32, 0.38, 5.4, x + dx, -1.0, zt, red);
      vb(8.6, 0.42, 0.8, x, 4.35, zt, '#1f1a17', true); vb(7.6, 0.4, 0.6, x, 3.95, zt, red, true); vb(6.6, 0.32, 0.36, x, 3.0, zt, red, true); vb(0.5, 0.9, 0.18, x, 3.1, zt, '#1f1a17'); at(zt, b);
      const b2 = g.children.length; vb(3.2, 0.12, 14, x, -1.0, zt + s * 8, '#cfc8b4'); vb(7.5, 3.4, 6.5, x, -0.6, zh, '#7a5236', true); vb(8.2, 0.4, 7.2, x, -1.0, zh, '#8f8a7e'); roof('irimoya', 7.5, 6.5, x, 2.8, zh, pick(['#4f7a6a', '#5a4636', '#3d4246']), 0.6, 1.1); at(zh, b2);
      for (let k = 0; k < 9; k++) { const a = rnd() * Math.PI * 2, r = 9 + rnd() * 12; tree(g, vb, x + Math.cos(a) * r, zh + Math.sin(a) * r * 0.8, R, pick, 'cedar'); } // 鎮守の森
      return; }
    if (q.kd === 't') { const zg = zc + s * Math.max(18, Math.min(150, q.d)), zh = zg + s * 22, b = g.children.length;
      vb(7, 0.5, 4, x, -1.0, zg, '#8f8a7e'); for (const dx of [-2.4, 2.4]) vb(0.5, 4, 0.5, x + dx, -0.5, zg, '#6b4a30', true); roof('irimoya', 7, 4, x, 3.5, zg, '#3f4247', 0.55, 1.2); at(zg, b); // 山門
      const b2 = g.children.length; vb(4, 0.12, 18, x, -1.0, zg + s * 11, '#cfc8b4'); vb(15, 1.2, 12, x, -1.0, zh, '#8f8a7e'); vb(13, 4.8, 10, x, 0.2, zh, '#6e4a2e', true); vb(13.2, 0.4, 10.2, x, 4.4, zh, '#e8e2d2');
      roof('irimoya', 13, 10, x, 5.0, zh, '#3f4247', 0.62, 2.2); at(zh, b2);
      for (let k = 0; k < 6; k++) { const a = rnd() * Math.PI * 2, r = 11 + rnd() * 10; tree(g, vb, x + Math.cos(a) * r, zh + Math.sin(a) * r * 0.8, R, pick, rnd() < 0.5 ? 'pine' : 'broad'); }
      return; }
    if (q.kd === 'k') { const z = zc + s * Math.max(150, Math.min(420, q.d)), k1 = 1.25, b = g.children.length; // 城：石垣の上に三重の天守
      vb(34 * k1, 2, 30 * k1, x, -1.0, z, '#4d5a3a'); vb(28 * k1, 10, 24 * k1, x, 0, z, '#8d877a', true); let y = 10, w = 20 * k1, d = 16 * k1;
      for (let t = 0; t < 3; t++) { const h = t === 2 ? 5.5 : 6; vb(w, h, d, x, y, z, '#f2efe6', true); for (let wx = -w / 2 + 2; wx < w / 2 - 1; wx += 3.2) vb(1.0, 1.1, 0.1, x + wx, y + h * 0.45, z - s * (d / 2 + 0.05), '#2a2a2a');
        const rf = roof(t === 2 ? 'irimoya' : 'hip', w, d, x, y + h, z, '#3b3f44', 0.42, 1.6); y = t === 2 ? rf.top : y + h + rf.rise * 0.45; w *= 0.72; d *= 0.72; }
      for (const dx of [-3, 3]) vb(0.6, 1.4, 0.6, x + dx, y - 1.2, z, '#c9a13c'); // しゃちほこ
      at(z, b); return; }
  };
  // 景色の家（地域の屋根の色・壁の色）。夜は窓に明かり
  let LM_CLEAR = [];
  const house = (g, vb, x, z, R, pick, tall, dense, shop) => { if (LM_CLEAR.length && LM_CLEAR.some((c) => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1)) return 0; const n0 = g.children.length, ww = houseIn(g, vb, x, z, R, pick, tall, dense, shop); for (let k = n0; k < g.children.length; k++) { g.children[k].userData.lx = x; g.children[k].userData.lz = z; } return ww; };
  const houseIn = (g, vb, x, z, R, pick, tall, dense, shop) => {
    const RL = REGION_LOOK[R.region] || REGION_LOOK.mild, M = rideMats();
    if (tall) return bldg(g, x, z, R, pick, M);
    // v15.74z18 家の形を作り直し：基礎・軒天と鼻隠し・アルミサッシの窓・雨戸と戸袋・霧除け庇・掃き出し窓と縁側・2階のベランダと物干し・玄関の庇・部分二階
    const w = shop ? 5.4 + rnd() * 2.2 : dense ? 5.8 + rnd() * 2.4 : 6.5 + rnd() * 4, d = shop ? 7.5 : 5.5 + rnd() * 2, two = shop || rnd() < (dense ? 0.6 : 0.45), WP = pick(RL.walls), RP = pick(RL.roofs), wall = WP[0], roof = RP[0];
    const wm = WP[1] === 'siding' ? M.wallS : M.wallP, rm = RP[1] === 'kawara' ? M.roofK : M.roofC, tw = Math.sign(z - R.zc) || 1; // tw：線路から見て奥へ
    const Y0 = -1.0, BASE = 0.45, H1 = 2.85, part = !shop && two && rnd() < 0.4, h = two && !part ? 5.5 : H1, G = M.glass || M.vc, MT = G; // 枠もガラスと同じ材質（描く回数を減らす）
    const bx = (W, Hh, D, px, py, pz, mt, col) => { const m = box(g, W, Hh, D, px, py, pz, mt); m.userData.col = col; return m; };
    const pl = (W, D, px, py, pz, tilt, mt, col, side) => { const m = new T.Mesh(boxGeo(side ? D : W, 0.06, side ? W : D), mt); m.position.set(px, py, pz); if (side) m.rotation.z = tilt; else m.rotation.x = tilt; m.userData.col = col; g.add(m); return m; };
    const zo = (o) => z - tw * (d / 2 + o); // 正面（線路側）の壁から o だけ外
    bx(w + 0.08, BASE, d + 0.08, x, Y0, z, M.conc, pick(['#8f8c85', '#9a968e', '#85827b'])); // 基礎
    const wb = bx(w, h - BASE, d, x, Y0 + BASE, z, wm, wall); wb.castShadow = wb.receiveShadow = true;
    const fas = rnd() < 0.55 ? '#3a3632' : '#e2ddd2', fasc = (len, px, py, pz, side) => bx(side ? 0.05 : len, 0.2, side ? len : 0.05, px, py, pz, M.vc, fas);
    const roofOn = (rw, rd, px, top, pz, lk) => { const before = g.children.length, rf = putRoof(g, lk, rw, rd, px, top, pz, rm, wm); g.children.slice(before).forEach((m, k) => { m.userData.col = k === 0 ? roof : wall; m.castShadow = m.receiveShadow = true; });
      const ov = lk.over, ax = lk.axis === 'z', ey = rf.eave - 0.05, sof = '#d9d3c6';
      if (!ax) { for (const sd of [-1, 1]) { bx(rw + 2 * ov, 0.04, ov, px, ey, pz + sd * (rd / 2 + ov / 2), M.vc, sof); fasc(rw + 2 * ov, px, ey - 0.16, pz + sd * (rd / 2 + ov), false); }
        if (lk.kind !== 'gable') for (const sd of [-1, 1]) bx(ov, 0.04, rd, px + sd * (rw / 2 + ov / 2), ey, pz, M.vc, sof); }
      else { for (const sd of [-1, 1]) { bx(ov, 0.04, rd + 2 * ov, px + sd * (rw / 2 + ov / 2), ey, pz, M.vc, sof); fasc(rd + 2 * ov, px + sd * (rw / 2 + ov), ey - 0.16, pz, true); } }
      return rf; };
    const kind0 = rnd() < 0.5 ? 'gable' : rnd() < 0.6 ? 'hip' : 'irimoya', ov0 = 0.55 + rnd() * 0.3;
    const lk = shop ? { kind: 'gable', axis: 'z', rise: 0.3, over: 0.3 } : { kind: kind0, axis: kind0 === 'gable' && !dense && rnd() < 0.3 ? 'z' : 'x', rise: RL.rise || 0.45, over: ov0 };
    let rf = roofOn(w, d, x, Y0 + h, z, lk);
    if (part) { const w2 = w * (0.5 + rnd() * 0.15), d2 = d * 0.72, x2 = x + (rnd() < 0.5 ? -1 : 1) * (w - w2) / 2 * 0.8, z2 = z + tw * (d - d2) / 2; // 部分二階（1階の屋根から2階がのびる）
      const ub = bx(w2, 2.7, d2, x2, Y0 + H1, z2, wm, wall); ub.castShadow = true; rf = roofOn(w2, d2, x2, Y0 + H1 + 2.7, z2, { kind: rnd() < 0.6 ? 'gable' : 'hip', axis: 'x', rise: RL.rise || 0.45, over: 0.5 + rnd() * 0.2 });
      const lit2 = R.night && rnd() < 0.6, wx2 = x2 + (rnd() - 0.5) * w2 * 0.3, zf2 = z2 - tw * (d2 / 2 + 0.03); bx(1.7, 1.1, 0.06, wx2, Y0 + H1 + 0.95, zf2, MT, '#b9bcc0'); bx(1.56, 0.96, 0.05, wx2, Y0 + H1 + 1.02, zf2 - tw * 0.03, lit2 ? M.lit : G, '#62717f'); }
    const lit = R.night && rnd() < 0.7, sash = pick(['#b9bcc0', '#c4c6c8', '#8a7a64']);
    const win = (cx, y0, ww, hh, opt = {}) => { // 窓（枠・ガラス2枚・雨戸・戸袋・霧除け）
      bx(ww + 0.12, hh + 0.12, 0.06, cx, y0 - 0.06, zo(0.0), MT, sash);
      const L = opt.lit ?? lit, sh = !L && rnd() < (opt.shut ?? 0.3), half = ww / 2 - 0.04;
      for (const sd of [-1, 1]) { const covered = sh && (sd === 1 || rnd() < 0.5); bx(half, hh - 0.06, 0.04, cx + sd * ww / 4, y0 + 0.03, zo(0.05), covered ? M.vc : (L && rnd() < 0.8 ? M.lit : G), covered ? opt.amado || '#8b7d6b' : '#62717f'); }
      bx(0.05, hh, 0.05, cx, y0, zo(0.07), MT, sash); // 真ん中の召し合わせ
      if (!L && !sh && rnd() < 0.5) bx(ww * 0.45, hh * 0.85, 0.03, cx - ww / 4, y0 + hh * 0.08, zo(0.03), M.vc, pick(['#e8e1cf', '#d9cbb0', '#cfd8d8'])); // カーテン・障子
      if (opt.tob !== false && (opt.tob || rnd() < 0.55)) { const sd = rnd() < 0.5 ? -1 : 1; bx(ww / 2 + 0.1, hh + 0.18, 0.2, cx + sd * (ww * 0.75 + 0.1), y0 - 0.08, zo(0.1), opt.tobM || M.vc, opt.amado || '#7d6f5e'); } // 戸袋
      if (opt.hood !== false && rnd() < 0.6) pl(ww + 0.5, 0.45, cx, y0 + hh + 0.16, zo(0.22), -tw * 0.32, M.vc, '#5d6167'); }; // 霧除け庇
    const amado = pick(['#8b7d6b', '#a3a5a6', '#7a6a55']), wR = rnd() < 0.5 ? -1 : 1;
    if (shop) { // v15.74k3 商店（看板建築）：正面の壁を屋根より高く立て、看板・テントの庇・店先
      const fc = pick(['#c9c2b0', '#b7b3a8', '#d9d2c0', '#8c9a92', '#a89a86']); bx(w + 0.06, 1.9, 0.3, x, Y0 + h - 0.5, zo(-0.12), M.tileW || wm, fc); wb.userData.col = fc; wb.material = M.tileW || wm; // 正面の壁（屋根の前に立ち上がる）
      const sc = pick(['#f3efe4', '#1e3a8a', '#b91c1c', '#f5c400', '#14532d', '#fafafa']), nl = R.night && rnd() < 0.6; bx(w - 0.4, 0.75, 0.1, x, Y0 + 2.75, zo(0.2), nl ? M.lit : M.vc, sc); // 看板
      const ac = pick(['#c2410c', '#1d4ed8', '#15803d', '#b91c1c', '#a16207', '#7c2d12', '#e5e7eb']); pl(w - 0.3, 1.3, x, Y0 + 2.55, zo(0.78), -tw * 0.38, M.vc, ac); // テントの庇
      const open = R.night ? rnd() < 0.3 : rnd() < 0.75; bx(w - 0.6, 2.2, 0.05, x, Y0 + 0.2, zo(0.22), open ? (R.night ? M.lit : G) : M.vc, open ? '#4b5a66' : '#a3a6a8'); // 店先（ガラス戸かシャッター）
      if (open && !R.night && rnd() < 0.6) for (let q = 0; q < 3; q++) bx(0.9 + rnd() * 0.6, 0.7 + rnd() * 0.4, 0.6, x - w / 2 + 0.8 + q * (w - 1.6) / 2.4, Y0, zo(0.6), M.vc, pick(['#d97706', '#65a30d', '#e5e7eb', '#9a3412', '#2563eb'])); // 店先の品物
      for (const sx of w > 6.4 ? [-w * 0.24, w * 0.24] : [0]) win(x + sx, Y0 + H1 + 0.75, 1.5, 1.1, { amado, shut: 0.3, tob: false, hood: false });
      if (rnd() < 0.35) bx(0.22, 2.6, 0.8, x + (rnd() < 0.5 ? -1 : 1) * (w / 2 - 0.3), Y0 + 3.4, zo(0.55), R.night && rnd() < 0.6 ? M.lit : M.vc, pick(['#dc2626', '#f5c400', '#1d4ed8', '#fafafa'])); // 袖看板
      return w; }
    // 1階：掃き出し窓と縁側、小窓、玄関
    { const ww = Math.min(w * 0.42, 2.6 + rnd() * 0.8), cx = x + wR * (w / 2 - ww / 2 - 0.9); win(cx, Y0 + BASE + 0.05, ww, 1.8, { amado, tob: true, hood: false });
      if (!dense && rnd() < 0.7) { bx(ww + 0.6, 0.07, 0.85, cx, Y0 + BASE - 0.02, zo(0.45), M.vc, '#8a6e50'); for (const sd of [-1, 1]) bx(0.08, BASE, 0.08, cx + sd * (ww / 2 + 0.2), Y0, zo(0.8), M.vc, '#6e5640'); } // 縁側
      const sx = x - wR * (w / 2 - 1.3); if (rnd() < 0.55) { // 玄関
        bx(1.0, 1.95, 0.05, sx, Y0 + BASE, zo(0.02), MT, rnd() < 0.5 ? '#9aa0a6' : '#6b5a48'); bx(0.75, 1.6, 0.03, sx, Y0 + BASE + 0.2, zo(0.05), lit ? M.lit : G, '#5a6672');
        pl(1.8, 0.8, sx, Y0 + BASE + 2.2, zo(0.4), -tw * 0.25, M.vc, '#4f5358'); bx(1.4, 0.12, 0.7, sx, Y0, zo(0.35), M.conc, '#a9a59c'); }
      else win(sx, Y0 + BASE + 0.95, 1.2, 0.9, { tob: false }); }
    // 2階
    if (two && !part) { const n2 = w > 8 ? 2 : 1 + (rnd() < 0.5 ? 1 : 0), y2 = Y0 + H1 + 0.75;
      for (let k = 0; k < n2; k++) { const cx = n2 === 1 ? x + (rnd() - 0.5) * w * 0.3 : x + (k ? 1 : -1) * w * 0.24, ww = 1.6 + rnd() * 0.3; win(cx, y2, ww, 1.1, { amado, shut: 0.35 });
        if (k === 0 && rnd() < 0.45) { const bw = ww + 1.0; bx(bw, 0.1, 0.85, cx, y2 - 0.45, zo(0.42), M.conc, '#b3afa6'); // ベランダ（手すり・物干し）
          for (const yy of [0.5, 0.95]) bx(bw, 0.05, 0.05, cx, y2 - 0.35 + yy, zo(0.84), MT, '#c9cbcd'); for (const sd of [-1, 0, 1]) bx(0.05, 1.0, 0.05, cx + sd * bw / 2, y2 - 0.35, zo(0.84), MT, '#c9cbcd');
          if (!R.night && rnd() < 0.6) { bx(bw - 0.2, 0.03, 0.03, cx, y2 + 1.25, zo(0.6), MT, '#bfc2c4'); for (let q = 0; q < 4; q++) bx(0.32 + rnd() * 0.25, 0.4 + rnd() * 0.35, 0.02, cx - bw / 2 + 0.35 + q * (bw - 0.6) / 3, y2 + 1.25 - 0.55, zo(0.6), M.vc, pick(['#f2f2ee', '#d7e3ee', '#e8d6c6', '#c9d8c0', '#f0e6b8'])); } } } }
    // 横の壁の小窓・雨どい
    for (const sd of [-1, 1]) if (rnd() < 0.6) { const yy = Y0 + BASE + 1.0, zz = z + (rnd() - 0.5) * d * 0.4; bx(0.06, 0.9, 1.1, x + sd * (w / 2 + 0.02), yy, zz, MT, sash); bx(0.04, 0.78, 0.96, x + sd * (w / 2 + 0.05), yy + 0.06, zz, lit ? M.lit : G, '#62717f'); }
    bx(0.08, h - 0.2, 0.08, x + (rnd() < 0.5 ? -1 : 1) * (w / 2 + 0.05), Y0, zo(0.04), M.vc, '#8d8f8f'); // たてどい
    if (rnd() < 0.75) { const ax = x + (rnd() - 0.5) * w * 0.5, ay = rf.top - 0.2; vb(0.06, 2.4, 0.06, ax, ay, z, '#8a8a88'); for (const [yy, ww] of [[2.0, 1.5], [1.6, 1.1], [1.25, 0.8]]) vb(ww, 0.04, 0.04, ax, ay + yy, z, '#8a8a88'); } // テレビのアンテナ
    const lot = (wall2) => { const ly = -1.0, lw = w + 3 + rnd() * 3, ld = d + 4 + rnd() * 3, cz = z + tw * 0.6;
      const hg = (m) => { if (!wall2 && M.hedge) m.material = M.hedge; return m; };
      hg(vb(lw, wall2 ? 1.15 : 1.3, wall2 ? 0.16 : 0.9, x, ly, cz - tw * ld / 2, wall2 ? '#a7a294' : '#6f8f5a')); // 道に面した塀・生け垣（生け垣は葉の絵）
      for (const sd of [-1, 1]) hg(vb(wall2 ? 0.16 : 0.9, wall2 ? 1.15 : 1.3, ld * 0.7, x + sd * lw / 2, ly, cz - tw * ld * 0.15, wall2 ? '#a7a294' : '#6f8f5a')); };
    if (!dense && rnd() < 0.7) lot(R.region !== 'hokkaido' && rnd() < 0.6); else if (dense && rnd() < 0.5) vb(w + 1, 1.1, 0.16, x, -1.0, z - (Math.sign(z - R.zc) || 1) * (d / 2 + 1.2), '#a7a294'); // 町はブロック塀だけ
    if (!dense && rnd() < 0.35) { const sx = x + (rnd() < 0.5 ? -1 : 1) * (w / 2 + 2.2), sz = z + tw * (rnd() * 2); vb(3, 2.2, 2.6, sx, -1.0, sz, pick(['#6e4a2e', '#8a8478', '#5b4636'])); vb(3.4, 0.12, 3.0, sx, 1.2, sz, pick(['#7a6e62', '#4b5563', '#7a2b22'])); } // 物置
    if (rnd() < (dense ? 0.15 : 0.5)) { const n0 = g.children.length; tree(g, vb, x + (rnd() - 0.5) * (w + 3), z - tw * (d / 2 + 1.5 + rnd()), R, pick); for (let k = n0; k < g.children.length; k++) { g.children[k].userData.lx = x; g.children[k].userData.lz = z; } } // 庭木
  };
  const tree = (g, vb, x, z, R, pick, force) => { // v15.74z14 葉の絵の板の木（十字）。force: 'cedar' など
    const M = rideMats(), kind = force || (R.region === 'hokkaido' ? 'cedar' : R.region === 'south' && rnd() < 0.2 ? 'palm' : rnd() < 0.22 ? 'pine' : rnd() < 0.3 ? 'cedar' : 'broad');
    const s = 0.8 + rnd() * 0.7;
    if (kind === 'palm') { const add = (geo, col, px, py, pz, sx, sy, sz) => { const m = new T.Mesh(geo, M.vc); m.userData.col = col; m.userData.lx = x; m.userData.lz = z; m.position.set(px, py, pz); m.scale.set(sx, sy, sz); g.add(m); return m; };
      add(cyl(0.12 * s, 0.2 * s, 3 * s, 6), RIDE_COL.trunk, x, -1 + 1.5 * s, z, 1, 1, 1); add(sph(1.6, 7, 4), '#3f6b2e', x, -1 + 3.2 * s, z, s, 0.4 * s, s); return; }
    const [W, H] = kind === 'cedar' ? [6, 17] : kind === 'pine' ? [8, 10] : kind === 'bush' ? [3.4, 2.2] : [10, 10.5];
    const m = new T.Mesh(cardGeo(), M.trees[kind]); const k = 0.86 + rnd() * 0.22; m.userData.col = `#${new T.Color(k, k * (0.96 + rnd() * 0.08), k * (0.9 + rnd() * 0.1)).getHexString()}`;
    m.userData.lx = x; m.userData.lz = z; m.position.set(x, -1.15, z); m.rotation.y = rnd() * 3.14; m.scale.set(W * s, H * s, W * s); m.castShadow = false; m.receiveShadow = false; g.add(m);
  };

  // 着く駅のホーム（車窓から見える側）。駅名標・上屋・待つ人・小さな駅舎
  const arrivalPlatform = (R, ax, name, prev, next) => {
    const M = rideMats(), g = new T.Group(), V = R.view, zc = R.zc, ze = zc + V * 1.6, zm = zc + V * 4.6, len = 150;
    const vb = (w, h, d, x, y, z, col, cast) => { const m = box(g, w, h, d, x, y, z, M.vc); m.userData.col = col; m.receiveShadow = true; m.castShadow = !!cast; return m; };
    vb(len, 1.0, 6, ax, -1.0, zm, '#b8b2a7'); vb(len, 0.012, 0.18, ax, 0.0, ze + V * 0.25, '#f5f5f4');
    if (R.night) box(g, 70, 0.006, 5.6, ax, 0.0, zm, matCache.platLit || (matCache.platLit = new T.MeshBasicMaterial({ color: '#77736a' }))); // 夜は上屋の明かりに照らされたホーム vb(len, 0.02, 0.5, ax, -0.03, ze + V * 0.02, '#d8d4cc');
    for (let x = -30; x <= 30; x += 6) vb(0.2, 3.0, 0.2, ax + x, 0, zm + V * 0.8, '#6b7280', true);
    vb(66, 0.12, 4.6, ax, 3.0, zm + V * 0.4, '#4b5563', true); vb(66, 0.4, 0.08, ax, 2.7, zm - V * 1.9, '#3f4652');
    if (R.night) for (let x = -27; x <= 27; x += 6) { const t = box(g, 1.2, 0.06, 0.1, ax + x, 2.9, zm, ctxTube()); void t; }
    for (const bx of [-12, 10]) { vb(1.8, 0.08, 0.45, ax + bx, 0.42, zm + V * 1.8, '#8a5a3a'); vb(0.1, 0.42, 0.4, ax + bx - 0.8, 0, zm + V * 1.8, '#3a3a3a'); vb(0.1, 0.42, 0.4, ax + bx + 0.8, 0, zm + V * 1.8, '#3a3a3a'); }
    const tex = signTex([name, { text: `${prev ? `← ${prev}` : ''}　　${next ? `${next} →` : ''}`, size: 30, y: 0.8 }], { bg: '#ffffff', fg: '#111827', w: 512, h: 200, border: '#1f2937' }); if (R.night) tex.userData.lit = true;
    for (const sx of [-22, 18]) { const sg = sign(g, tex, 2.6, 1.0, ax + sx, 1.9, ze + V * 1.4, V > 0 ? Math.PI : 0, false); void sg; vb(0.08, 1.4, 0.08, ax + sx - 1.1, 0, ze + V * 1.42, '#374151'); vb(0.08, 1.4, 0.08, ax + sx + 1.1, 0, ze + V * 1.42, '#374151'); }
    const seaQ = R.show && R.show.at((ax - R.uDep) * (R.dir || 1)), seaV = !!(seaQ && R.show.loc(seaQ.p, seaQ.p.d.sea) === V && R.show.hsAt((ax - R.uDep) * (R.dir || 1), V) > 5);
    if (seaV) { // v15.78f1 見本の区間：海の側のホーム（根府川）は駅舎を置かず、柵の向こうは崖と相模湾
      R.arrSeaX = ax; const fz = zm + V * 2.95; vb(len - 4, 0.06, 0.06, ax, 1.0, fz, '#e8e6e0'); vb(len - 4, 0.06, 0.06, ax, 0.55, fz, '#e8e6e0');
      for (let x = -len / 2 + 2; x <= len / 2 - 2; x += 2.5) vb(0.07, 1.05, 0.07, ax + x, 0, fz, '#d6d3cc');
      for (const px of [-40, -16, 8, 30]) { vb(1.6, 0.45, 0.5, ax + px, 0, zm + V * 2.4, '#8a6a4a'); for (let k = 0; k < 5; k++) vb(0.22, 0.22, 0.22, ax + px - 0.6 + k * 0.3, 0.5, zm + V * 2.4, pick2(['#e05a7a', '#f2c94c', '#f4f1ea', '#c86bd0'])); } } // 花壇
    else { const bw = 16, bd = 7, bzz = zm + V * (3 + bd / 2 + 0.5); vb(bw, 3.4, bd, ax + 6, -1.0, bzz, pick2(['#e9e4d8', '#d8cdb0', '#8b5a2b']), true);
    const before = g.children.length; putRoof(g, { kind: 'gable', axis: 'x', rise: 0.45, over: 0.6 }, bw, bd, ax + 6, 2.4, bzz, M.vc, M.vc); g.children.slice(before).forEach((m, k) => { m.userData.col = k === 0 ? '#4a4f57' : '#e9e4d8'; });
    vb(len + 40, 0.02, 60, ax, -1.06, zm + V * 33, '#6f7f50'); }
    const ppl = new T.Group(); for (let i = 0; i < 6; i++) person(ppl, ax - 25 + Math.random() * 50, zm + V * (-1 + Math.random() * 2.5), V > 0 ? Math.PI : 0, {});
    ppl.updateMatrixWorld(true); const ms = []; ppl.traverse((o) => { if (o.isMesh) ms.push(o); }); ms.forEach((o) => g.attach(o));
    const f = R.F(ax), G = new T.Group(), pg = new T.Group(); pg.position.set(f.x, 0, f.z); pg.rotation.y = f.phi; g.position.set(-ax, 0, -zc); pg.add(g); G.add(pg); // 線路の曲がりにそって置く
    G.updateMatrixWorld(true); const ms2 = []; G.traverse((o) => { if (o.isMesh) ms2.push(o); }); ms2.forEach((o) => G.attach(o)); G.remove(pg);
    staticMerge(G); return G;
  };
  const pick2 = (a) => a[Math.floor(Math.random() * a.length)];

  const hubIndex = (hub) => { if (typeof hub === 'string' && hub.startsWith('#m')) return +hub.slice(2); const A = window.JNR_1981_ALL_STATIONS.all; for (let i = 0; i < A.length; i++) if (A[i][5] === -1 && A[i][4] === hub) return i; return -1; };
  // ---------- v15.74y 線路の形：駅の位置（国土数値情報の駅座標）から、駅と駅のあいだの大きな曲がりを取り出す ----------
  // 駅の座標は約100m単位・駅間は平均3kmなので、細かいカーブはわからない。何kmもかけて向きを変える大きな曲がりだけ使う。
  const llDist = (a, b) => { const k = Math.PI / 180, x = (b[1] - a[1]) * k * Math.cos((a[0] + b[0]) / 2 * k), y = (b[0] - a[0]) * k; return Math.hypot(x, y) * 6371000; };
  let EDGE_G = null;
  const edgeGraph = () => { if (EDGE_G) return EDGE_G; const A = window.JNR_1981_ALL_STATIONS, D = window.JNR_1981_DATA, adj = {};
    for (const k in A.edgeSeq) { const [u, v] = k.split('|'), su = D.stations[u], sv = D.stations[v]; if (!su || !sv) continue;
      const mids = A.edgeSeq[k].slice().sort((a, b) => a[0] - b[0]).map(([, i]) => [A.all[i][1], A.all[i][2], i]);
      const pts = [[su.lat, su.lon, -1], ...mids, [sv.lat, sv.lon, -1]]; let len = 0; for (let j = 1; j < pts.length; j++) len += llDist(pts[j - 1], pts[j]);
      (adj[u] = adj[u] || []).push({ to: v, pts, len, key: k, rev: false }); (adj[v] = adj[v] || []).push({ to: u, pts: pts.slice().reverse(), len, key: k, rev: true }); }
    return (EDGE_G = adj); };
  const hubPath = (from, to) => { const adj = edgeGraph(); if (!adj[from] || !adj[to] || from === to) return null;
    const dist = { [from]: 0 }, prev = {}, done = new Set();
    for (let it = 0; it < 500; it++) { let u = null, best = Infinity; for (const k in dist) if (!done.has(k) && dist[k] < best) { best = dist[k]; u = k; } if (u == null || u === to || best > 500000) break; done.add(u);
      for (const e of adj[u]) { const nd = best + e.len; if (nd < (dist[e.to] == null ? Infinity : dist[e.to])) { dist[e.to] = nd; prev[e.to] = { u, e }; } } }
    if (!prev[to]) return null; const seq = []; let c = to; while (c !== from) { seq.unshift(prev[c].e); c = prev[c].u; }
    const pts = []; seq.forEach((e) => e.pts.forEach((q) => pts.push(q))); pts.edges = seq; return pts; };
  // v15.74z10 乗った列車の止まる駅の並び：時刻表は主な駅だけなので、あいだの小駅・駅を線路の順に足す
  //   普通（local/mixed）は全部に止まる（小駅の時刻は駅間の距離で割りふり、停車は約25秒）。快速・急行・特急は通過（pass）
  const RIDE_RS = new WeakMap();
  // v15.74z17 中距離電車（東海道・横須賀・東北・常磐・中央の列車線／快速線）は、となりを走る国電だけの駅には止まらない（1981年10月）
  const LOCAL_SKIP = [
    [/東海道線/, '有楽町 浜松町 田町 大井町 大森 蒲田 新川崎 鶴見 新子安 東神奈川 保土ヶ谷 保土ケ谷 東戸塚'], // 1980年10月のSM分離から 東京・新橋・品川・川崎・横浜・戸塚・大船
    [/横須賀線/, '有楽町 浜松町 田町 大井町 大森 蒲田 川崎 鶴見 新子安 東神奈川'], // 東京〜品川は地下、品川〜鶴見は品鶴線（新川崎）
    [/東北線/, '鶯谷 日暮里 西日暮里 田端 上中里 王子 東十条 川口 西川口 蕨 南浦和 北浦和 与野'], // 上野・(尾久)・赤羽・浦和・大宮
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
      P.edges.forEach((e, ei) => { for (let j = 1; j < e.pts.length; j++) { tot += llDist(e.pts[j - 1], e.pts[j]); const q = e.pts[j];
        if (j < e.pts.length - 1) { if (q[2] >= 0 && (window.JNR_1981_ALL_STATIONS.all[q[2]] || [])[5] !== -1) marks.push({ key: '#m' + q[2], d: tot }); } /* 線の途中の点がハブ自身のことがある（沼津など） */ else if (ei < P.edges.length - 1) marks.push({ key: e.to, d: tot }); } });
      if (tot <= 0) continue;
      for (const mk of marks) { if (hubIndex(mk.key) < 0) continue; const t = a.dep + (b.arr - a.dep) * mk.d / tot; out.push({ st: mk.key, arr: t, dep: t + 0.4, pass: !loc || skipsAt(tr, mk.key), extra: true }); } }
    RIDE_RS.set(tr, out); return out; };
  // v15.74z10 小駅（'#m'+番号）までの区間：同じ駅間（区間 e）の上で from から to まで
  const minorEdge = (toKey) => { const ti = +toKey.slice(2), lr = window.jnrApp && window.jnrApp.liveRail, m = lr && lr.minorMetaByIdx && lr.minorMetaByIdx[ti]; if (!m) return null;
    const e = (edgeGraph()[m.u] || []).find((x) => x.to === m.v); if (!e) return null; const kt = e.pts.findIndex((q) => q[2] === ti); return kt < 0 ? null : { e, kt, m }; };
  const posOn = (me, stIdx) => { const row = window.JNR_1981_ALL_STATIONS.all[stIdx]; if (!row) return -1; if (row[5] === -1) return row[4] === me.m.u ? 0 : row[4] === me.m.v ? me.e.pts.length - 1 : -1; return me.e.pts.findIndex((q) => q[2] === stIdx); };
  // ---------- v15.74z11 車窓の土地（国土数値情報：昭和51年の土地利用100m・標高250m → js/jnr1981_land.js、scripts/n05/make_land.py） ----------
  const LANDC = {};
  const landDec = (s) => { const out = []; let i = 0; while (i < s.length) { const v = parseInt(s[i++], 36); let n = 0, had = false; while (i < s.length) { const c = s.charCodeAt(i); if (c < 97) break; n = n * 26 + c - 97; i++; had = true; } const k = had ? n + 1 : 1; for (let j = 0; j < k; j++) out.push(v); } return out; };
  const landEdge = (key) => { if (key in LANDC) return LANDC[key]; const raw = window.JNR_1981_LAND && window.JNR_1981_LAND.e[key]; if (!raw) return (LANDC[key] = null); const lanes = raw.split(';').map(landDec); return (LANDC[key] = { n: lanes[0].length, lanes }); };
  const LSWAP = [0, 4, 5, 6, 1, 2, 3, 7, 10, 11, 8, 9]; // 逆向きに走る時は左右を入れかえ
  // 区間 e を e の向きの割合 f0→f1 だけ、100mごとの行 [中, 左60/120/220, 右60/120/220, トンネル, 左高150/400, 右高150/400] にして out へ
  const landPiece = (e, f0, f1, out) => { const d = landEdge(e.key); if (!d) return false; const n = d.n;
    const a = e.rev ? 1 - f0 : f0, b = e.rev ? 1 - f1 : f1, cl = (x) => Math.max(0, Math.min(n - 1, x));
    const ia = cl(Math.floor(a * n)), ib = cl(Math.floor(b * n - (b > a ? 1e-6 : -1e-6))), st = ib >= ia ? 1 : -1, sw = b < a;
    if (out.meta) out.meta.push({ key: e.key, n, ia, st, k0: out.length, k1: out.length + Math.abs(ib - ia) }); // v15.74z15 見本の区間の位置合わせ用
    const dm = demEdge(e.key), okD = dm && dm[0].length === n, rdE = roadEdge(e.key), okR = rdE && rdE.lanes[0].length === n; const rlE = railEdge(e.key), okL = rlE && rlE.lanes[0].length === n; const hwE = hwyEdge(e.key), okH = hwE && hwE.lanes[0].length === n; // v15.74k7 行の 12..18 = 左の高さ(30m標高、off の7点)、19..25 = 右。なければ 255
    for (let k = ia; ; k += st) { const row = new Uint8Array(39); for (let j = 0; j < 12; j++) row[j] = d.lanes[sw ? LSWAP[j] : j][k]; for (let j = 0; j < 14; j++) row[12 + j] = okD ? dm[sw ? (j + 7) % 14 : j][k] : 255; for (let j = 0; j < 4; j++) row[26 + j] = okR ? rdE.lanes[sw ? (j + 2) % 4 : j][k] : 255; row[30] = okL ? rlE.lanes[0][k] : 255; for (let j = 0; j < 4; j++) row[31 + j] = okL ? rlE.lanes[1 + (sw ? (j + 2) % 4 : j)][k] : 255; for (let j = 0; j < 4; j++) row[35 + j] = okH ? hwE.lanes[sw ? (j + 2) % 4 : j][k] : 0; out.push(row); if (k === ib) break; } // 26..29 = 左の道の距離(5m)・種類・右の距離・種類
    return true; };
  const edgeFrac = (e) => e._frac || (e._frac = (() => { const c = [0]; for (let j = 1; j < e.pts.length; j++) c.push(c[j - 1] + llDist(e.pts[j - 1], e.pts[j])); const L = c[c.length - 1] || 1; return c.map((x) => x / L); })());
  const pathLen = (P) => { let s = 0; if (!P) return Infinity; for (let j = 1; j < P.length; j++) s += llDist(P[j - 1], P[j]); return s; };
  const landRoute = (fromStIdx, toKey) => { if (!window.JNR_1981_LAND) return null; const A = window.JNR_1981_ALL_STATIONS, row = A.all[fromStIdx]; if (!row) return null; const out = []; out.meta = [];
    const hubs = (u, v) => { if (u === v) return true; const P = hubPath(u, v); if (!P || !P.edges) return false; for (const e of P.edges) if (!landPiece(e, 0, 1, out)) return false; return true; };
    const isM = typeof toKey === 'string' && toKey.startsWith('#m');
    if (row[5] === -1) {
      if (!isM) return hubs(row[4], toKey) && out.length ? out : null;
      const me = minorEdge(toKey); if (!me) return null; const ft = edgeFrac(me.e)[me.kt];
      if (row[4] === me.m.u) return landPiece(me.e, 0, ft, out) ? out : null;
      if (row[4] === me.m.v) return landPiece(me.e, 1, ft, out) ? out : null;
      return null; }
    const lr = window.jnrApp && window.jnrApp.liveRail, m = lr && lr.minorMetaByIdx && lr.minorMetaByIdx[fromStIdx]; if (!m) return null;
    const e = (edgeGraph()[m.u] || []).find((x) => x.to === m.v); if (!e) return null; const kf = e.pts.findIndex((q) => q[2] === fromStIdx); if (kf < 0) return null; const ff = edgeFrac(e)[kf];
    if (isM) { const me = minorEdge(toKey); if (!me || me.e.key !== e.key) return null; return landPiece(e, ff, edgeFrac(e)[me.kt], out) ? out : null; }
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
    [[33.6050, 130.4230], [33.5898, 130.4207], [33.5700, 130.4270]], // 博多（1963年に高架）
    [[34.7180, 137.7260], [34.7036, 137.7347], [34.6958, 137.7450]]]; // 浜松（1979年に高架）
  const viaPts = () => VIADUCT_1981._xy || (VIADUCT_1981._xy = VIADUCT_1981.map((L) => L.map(([la, lo]) => [lo * 111320 * Math.cos(35 * Math.PI / 180), la * 110574])));
  const nearVia = (lat, lon) => { const x = lon * 111320 * Math.cos(35 * Math.PI / 180), y = lat * 110574; for (const L of viaPts()) for (let i = 1; i < L.length; i++) { const [ax, ay] = L[i - 1], [bx, by] = L[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < 300) return true; } return false; };
  const viaAt = (R, s) => R.via81.some((q) => s >= q[0] && s <= q[1]);
  const viaRanges = (g) => { const out = []; const L = g.cum[g.cum.length - 1] || 1; let a = null;
    for (let j = 0; j < g.pts.length; j++) { const n = j ? Math.max(1, Math.ceil((g.cum[j] - g.cum[j - 1]) / 60)) : 1;
      for (let k = j ? 1 : 0; k <= n; k++) { const f = j ? k / n : 0, p0 = g.pts[j ? j - 1 : 0], p1 = g.pts[j], la = p0[0] + (p1[0] - p0[0]) * f, lo = p0[1] + (p1[1] - p0[1]) * f, cc = j ? g.cum[j - 1] + (g.cum[j] - g.cum[j - 1]) * f : 0, ss = g.s0 + cc / L * g.Dtot;
        if (nearVia(la, lo)) { if (a == null) a = ss; } else if (a != null) { out.push([a, ss]); a = null; } } }
    if (a != null) out.push([a, g.s0 + g.Dtot]); return out; };
  const STE = {};
  const stElec = (idx) => idx in STE ? STE[idx] : (STE[idx] = departuresAt(idx).some((d) => d.tr.car === 'shonan' || d.tr.car === 'limited'));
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
  const landRowAt = (R, s) => { const L = R.landSegs; if (!L || !L.length) return null; let g = L[0]; for (const q of L) if (q.s0 <= s) g = q; const N = g.rows.length; return g.rows[Math.max(0, Math.min(N - 1, Math.floor((s - g.s0) / g.Dtot * N)))]; };
  const routePts = (stIdx, toHub) => { const A = window.JNR_1981_ALL_STATIONS, row = A.all[stIdx]; if (!row) return null;
    if (typeof toHub === 'string' && toHub.startsWith('#m')) { const me = minorEdge(toHub); if (!me) return null; const kf = posOn(me, stIdx); if (kf < 0) return null;
      return kf <= me.kt ? me.e.pts.slice(kf, me.kt + 1) : me.e.pts.slice(me.kt, kf + 1).reverse(); }
    if (row[5] === -1) return hubPath(row[4], toHub);
    const lr = window.jnrApp && window.jnrApp.liveRail, m = lr && lr.minorMetaByIdx && lr.minorMetaByIdx[stIdx]; if (!m) return null;
    const e = (edgeGraph()[m.u] || []).find((x) => x.to === m.v); if (!e) return null; const k = e.pts.findIndex((q) => q[2] === stIdx); if (k < 0) return null;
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
  const n05Dir = (e) => { const d = n05Edge(e.key); if (!d) return null; if (!e.rev) return d;
    return { L: d.L, stops: d.stops.map((x) => d.L - x).reverse(), cur: d.cur.map(([st, l, a]) => [d.L - st - l, l, -a]).reverse() }; };
  // 区間の a〜b(m) の部分を切り出し、向きを rev で
  const n05Cut = (d, a, b) => { const out = []; if (b >= a) { for (const [st, l, ang] of d.cur) { const s0 = Math.max(st, a), s1 = Math.min(st + l, b); if (s1 - s0 > 5) out.push([s0 - a, s1 - s0, ang * (s1 - s0) / l]); } return { L: b - a, cur: out }; }
    for (const [st, l, ang] of d.cur) { const s0 = Math.max(st, b), s1 = Math.min(st + l, a); if (s1 - s0 > 5) out.push([a - s1, s1 - s0, -ang * (s1 - s0) / l]); } out.reverse(); return { L: a - b, cur: out }; };
  const n05Join = (list) => { if (list.some((x) => !x)) return null; let off = 0; const cur = []; for (const x of list) { x.cur.forEach(([st, l, a]) => cur.push([st + off, l, a])); off += x.L; } return { L: off, cur }; };
  const n05Hubs = (from, to) => { const P = hubPath(from, to); if (!P || !P.edges) return null; return n05Join(P.edges.map((e) => { const d = n05Dir(e); return d && { L: d.L, cur: d.cur }; })); };
  // 駅 stIdx から toHub までの本物の線路のカーブ（データのない区間があれば null）
  const n05Route = (stIdx, toHub) => { const A = window.JNR_1981_ALL_STATIONS, row = A.all[stIdx]; if (!row || !window.JNR_1981_CURVES) return null;
    if (typeof toHub === 'string' && toHub.startsWith('#m')) { const me = minorEdge(toHub); if (!me) return null; const d = n05Dir(me.e); if (!d || d.stops.length !== me.e.pts.length) return null;
      const kf = posOn(me, stIdx); return kf < 0 ? null : n05Join([n05Cut(d, d.stops[kf], d.stops[me.kt])]); }
    if (row[5] === -1) return n05Hubs(row[4], toHub);
    const lr = window.jnrApp && window.jnrApp.liveRail, m = lr && lr.minorMetaByIdx && lr.minorMetaByIdx[stIdx]; if (!m) return null;
    const e = (edgeGraph()[m.u] || []).find((x) => x.to === m.v); if (!e) return null; const d = n05Dir(e); if (!d || d.stops.length !== e.pts.length) return null;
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

  const disposeTree = (g) => { const keep = new Set(Object.values(geoCache)); g.traverse((o) => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); }); };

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
      let type = prof ? 'large' : classify(stIdx, deps);
      const row = allSt.all[stIdx];
      const LMs = !prof && landmarkOf(name, row[1]); if (LMs && !LMs.modern && LMs.kind !== 'flat') type = 'medium'; // 木造の史実駅舎は木造駅舎の大きさの型で（駅ビルの型だと形がくずれる）
      const L = prof ? buildLayoutProfile(prof) : buildLayout(type);
      if (!prof) L.look = stationLook(name, row[1], row[2], type);
      if (LMs && (LMs.modern || LMs.kind === 'flat') && L.building) L.building.wood = false; // 鉄筋の駅舎
      const electrified = deps.some((d) => d.tr.car === 'shonan' || d.tr.car === 'limited');
      const now = new Date();
      this.ctx = { stIdx, name, dirs, deps, type, L, electrified, onlyHS: !deps.length && deps.excluded > 0 };
      this.clock = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
      const arv = opt && opt.arrive; if (arv && arv.clock != null) this.clock = arv.clock; else if (opt && opt.clock != null) this.clock = ((opt.clock % 1440) + 1440) % 1440; // v15.74z 地図の24hダイヤの時刻のまま入る // v15.74x 列車で着いた駅：その時刻のまま
      this.timeRate = 1 / 60;
      this.train = null; this.cine = null; this.auto = false; this.route = null; this.yawTarget = null; this._walkT = 0; this._bob = 0; this._ffTarget = null; this._boardMin = null; this._skyLabel = null;
      this.state = { hasTicket: type === 'small', punched: type === 'small', pick: null, waiting: false, boarded: false };
      this._ui();
      this._three();
      this.open = true; { const f = document.getElementById('swEnterFab'); if (f) f.style.display = 'none'; }
      this._applySky(true); this._liteBtn();
      this._spawnPeople();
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
      const base = tr.dir === 'up' ? -Math.PI / 2 : Math.PI / 2; this.yaw = base - (e > mid ? 1 : -1) * 0.4 * Math.sign(base); this.pitch = 0; // 列車が出ていく向きを見る
      const trk = L.tracks.find((x) => x.no === tno);
      if (trk) { const cars = carsFor(tr, L), g = buildTrain(tr, cars, skyFor(this.clock).night >= 0.5), stopX = -((cars - 1) * CAR_LEN) / 2 + (L.type === 'small' ? -2 : 0);
        g.position.set(stopX, 0, trk.zc); this.scene.add(g); this._leave = { g, x: stopX, v: 0, t: 0, dir: tr.dir === 'up' ? -1 : 1 }; }
      setTimeout(() => { if (this.open) Speech.say(`${this.ctx.name}、${this.ctx.name}です。ご乗車、ありがとうございました。`); }, 600);
      setTimeout(() => { if (this.open) this._toast(`🚉 ${esc(this.ctx.name)}駅に着きました。改札を出て駅前へ。また乗るなら「乗る列車を選ぶ」`, 4200); }, 400);
    }

    _ui() {
      const { name, type, L } = this.ctx;
      const prof = L.profile;
      const lk = Q() ? L.look : null;
      const sub = prof ? `📚 1981年の番線とホームで再現（${prof.building.sub.replace(/（.*/, "")}）` : lk && lk.landmark ? `🏛 ${lk.label}（形は推定）` : lk && (type !== 'small' || lk.small) ? `${TYPE_LABEL[type]}｜${lk.label}` : TYPE_LABEL[type];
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
          <div class="sw-stick"><div class="sw-knob"></div></div>
          <button class="sw-auto">🧭 次へ自動で歩く</button>
        </div>
        ${prof ? '<button class="sw-memo">📚 史実メモ</button>' : ''}
        <div class="sw-note">${note}時刻・列車は本作の24hダイヤ。PC：クリックでそこへ歩く・ドラッグで見回し・右ボタン長押しで前へ・ホイールで前後／WASD・矢印も可／スマホ：タップでそこへ・左下スティック・画面ドラッグ</div>
        <div class="sw-pick hidden"></div>
        <div class="sw-fade hidden"></div>
        ${Q() ? '<button class="sw-lite" title="動きが重い時は「かるく」にすると、影と映り込みを省いて軽くなります">絵：ふつう</button>' : ''}`;
      document.body.appendChild(root);
      this.root = root;
      this.cv = root.querySelector('.sw-cv');
      root.querySelector('.sw-x').addEventListener('click', () => this.close());
      const film = root.querySelector('.sw-film');
      if (film) { // 写真のような周辺減光と、ごく弱い粒子（1981年のカラー写真の手ざわり）
        const c = document.createElement('canvas'); c.width = c.height = 128; const g2 = c.getContext('2d'); const im = g2.createImageData(128, 128);
        for (let i = 0; i < im.data.length; i += 4) { const v = (Math.random() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 22; }
        g2.putImageData(im, 0, 0); film.style.setProperty('--grain', `url(${c.toDataURL()})`);
      }
      const lite = root.querySelector('.sw-lite'); if (lite) lite.addEventListener('click', (e) => { e.stopPropagation(); this._setLight(!LIGHT()); });
      if (prof) root.querySelector('.sw-memo').addEventListener('click', () => this._showMemo());
      root.querySelector('.sw-auto').addEventListener('click', () => { this._cancelGo(); this.auto = !this.auto; this.route = this._route(); this._syncAuto(); });
      this._bindInput();
    }
    _syncAuto() { this.root.querySelector('.sw-auto').textContent = this.auto ? '⏸ 自動歩行をとめる' : '🧭 次へ自動で歩く'; }

    _three() {
      const { L } = this.ctx;
      const r = new T.WebGLRenderer({ canvas: this.cv, antialias: true });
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
      this.keys = {};
      this._kd = (e) => { if (!this.open) return; const k = e.key.toLowerCase(); this.keys[k] = true; if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); if (e.key === 'Escape') this.close(); };
      this._ku = (e) => { this.keys[e.key.toLowerCase()] = false; };
      window.addEventListener('keydown', this._kd); window.addEventListener('keyup', this._ku);
      // v15.74z16 マウス：ドラッグ＝見まわす／クリック（タップ）＝そこまで歩く／右ボタンを押している間＝前へ歩く／ホイール＝前後に少し
      let look = null, hoverT = 0;
      this.mouseFwd = false; this.goPath = null;
      this.cv.addEventListener('contextmenu', (e) => e.preventDefault());
      this.cv.addEventListener('pointerdown', (e) => {
        if (e.button === 2) { this.mouseFwd = true; this._cancelGo(); this.cv.setPointerCapture(e.pointerId); return; }
        if (e.button !== 0) return;
        look = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: performance.now(), id: e.pointerId, moved: false }; this.cv.setPointerCapture(e.pointerId); this._dragging = true; this._lastDrag = performance.now();
      });
      this.cv.addEventListener('pointermove', (e) => {
        if (!look || look.id !== e.pointerId) {
          if (e.pointerType === 'mouse' && !look) { const now = performance.now(); if (now - hoverT > 60) { hoverT = now; this._hoverAt(e.clientX, e.clientY); } }
          return;
        }
        if (Math.hypot(e.clientX - look.sx, e.clientY - look.sy) > 6) look.moved = true;
        this.yaw -= (e.clientX - look.x) * 0.005; this.pitch -= (e.clientY - look.y) * 0.004;
        this.pitch = Math.max(-1.1, Math.min(1.1, this.pitch)); look.x = e.clientX; look.y = e.clientY; if (!this.cine) this.yawTarget = null;
      });
      const up = (e) => {
        if (e.button === 2 || (this.mouseFwd && e.pointerType === 'mouse' && !look)) { this.mouseFwd = false; return; }
        if (look && look.id === e.pointerId && !look.moved && performance.now() - look.t0 < 600 && e.type === 'pointerup') this._clickGo(e.clientX, e.clientY);
        look = null; this._dragging = false;
      };
      this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
      this.cv.addEventListener('pointerleave', () => { if (this._mk && this._mk.userData.hover) this._mk.visible = false; });
      this.cv.addEventListener('wheel', (e) => { e.preventDefault(); this._cancelGo(); this._wheel = Math.max(-1.2, Math.min(1.2, (this._wheel || 0) - Math.sign(e.deltaY) * 0.6)); }, { passive: false });
      const stick = this.root.querySelector('.sw-stick'), knob = this.root.querySelector('.sw-knob');
      this.stick = { x: 0, y: 0 };
      let sp = null;
      const upd = (e) => {
        const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
        const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
        this.stick = { x: dx, y: dy }; knob.style.transform = `translate(${dx * 30}px,${dy * 30}px)`;
      };
      stick.addEventListener('pointerdown', (e) => { this._cancelGo(); sp = e.pointerId; stick.setPointerCapture(e.pointerId); this.auto = false; this._syncAuto(); upd(e); });
      stick.addEventListener('pointermove', (e) => { if (sp === e.pointerId) upd(e); });
      const end = () => { sp = null; this.stick = { x: 0, y: 0 }; knob.style.transform = ''; };
      stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    }

    // ---- マウスで歩く（v15.74z16） ----
    _cancelGo() { this.goPath = null; if (this.cine) this.cine.go = null; if (this._mk && !this._mk.userData.hover) this._mk.visible = false; }
    _marker() {
      if (this._mk && this._mk.parent === this.scene) return this._mk;
      const g = new T.Group(), mat = (o) => new T.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: o, depthWrite: false, fog: false });
      const disc = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.012, 28), mat(0.28)), rim = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.008, 28), mat(0.55));
      disc.position.y = 0.02; rim.position.y = 0.012; g.add(rim, disc); g.visible = false; g.renderOrder = 5;
      g.userData.set = (hover) => { g.userData.hover = hover; disc.material.opacity = hover ? 0.22 : 0.6; rim.material.opacity = hover ? 0.4 : 0.9; };
      this.scene.add(g); this._mk = g; return g;
    }
    // 画面の点 → 足もとの床の点（駅は床の区画をたどる。車内は自分の床の高さの面）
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
      const hit = this._floorRay(cx, cy);
      if (!hit || Math.hypot(hit.x - this.pos.x, hit.z - this.pos.z) < 0.6) { mk.visible = false; this.cv.style.cursor = ''; return; }
      mk.userData.set(true); mk.position.set(hit.x, hit.h, hit.z); mk.visible = true; this.cv.style.cursor = 'pointer';
    }
    _clickGo(cx, cy) {
      if (!this.open) return;
      const c = this.cine, hit = this._floorRay(cx, cy);
      if (!hit) return;
      if (c) { // 車内：通路を歩く（座っている間は何もしない）
        if (c.stage !== 'walk') return;
        const th = c.theta || 0, cs = Math.cos(th), sn = Math.sin(th), dX = hit.x - this.pos.x, dZ = hit.z - this.pos.z;
        c.go = { lx: Math.max(-9.5, Math.min(9.5, c.lx + dX * cs - dZ * sn)), lz: c.lz + dX * sn + dZ * cs }; c.go.sit = Math.abs(c.go.lz) > (c.I.style === 'long' ? 0.85 : 0.45);
        const mk = this._marker(); mk.userData.set(false); mk.position.set(hit.x, hit.h, hit.z); mk.visible = true; return;
      }
      if (Math.hypot(hit.x - this.pos.x, hit.z - this.pos.z) < 0.4) return;
      const path = this._pathTo(hit);
      if (!path) return;
      if (path.short && !this.state.hasTicket && this.ctx.L.gate && hit.z > this.ctx.L.gate.z && this.pos.z < this.ctx.L.gate.z) this._toast('✋ 改札の向こうへは、先にきっぷを買いましょう');
      this.auto = false; this._syncAuto(); this.route = null;
      this.goPath = path.pts;
      const mk = this._marker(), last = path.pts[path.pts.length - 1]; mk.userData.set(false); mk.position.set(last.x, last.h, last.z); mk.visible = true;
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
        const g = this.ctx.clockTex.userData.canvas.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke();
        const hA = ((this.clock / 60) % 12) / 12 * Math.PI * 2, mA = (this.clock % 60) / 60 * Math.PI * 2;
        g.lineWidth = 7; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(hA) * 28, 64 - Math.cos(hA) * 28); g.stroke();
        g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(mA) * 44, 64 - Math.cos(mA) * 44); g.stroke();
        this.ctx.clockTex.needsUpdate = true;
      }
      const drawBoard = (tex, items, title, rowsN) => {
        const c = tex.userData.canvas, g = c.getContext('2d'), w = c.width, h = c.height;
        g.fillStyle = '#0b0f19'; g.fillRect(0, 0, w, h); g.strokeStyle = '#334155'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
        g.fillStyle = '#93c5fd'; g.font = `bold 30px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(title, 16, 26, w - 32);
        const lh = (h - 56) / rowsN;
        items.forEach((d, i) => {
          const y = 56 + lh * (i + 0.5);
          g.font = `bold ${Math.min(46, lh * 0.62)}px ${FONT}`;
          g.fillStyle = '#fde68a'; g.textAlign = 'left'; g.fillText(hm(d.dep), 16, y, 130);
          const tl = (d.tr.typeLabel || '普通').replace('寝台特急', '寝台特');
          g.fillStyle = /特急/.test(tl) ? '#f87171' : /急行/.test(tl) ? '#60a5fa' : /快速/.test(tl) ? '#fb923c' : '#e5e7eb';
          g.fillText(tl, 150, y, 150);
          g.fillStyle = '#f8fafc'; g.fillText(shortName(d.tr), 310, y, w - 690);
          g.textAlign = 'right'; g.fillText(`${d.tr.dest}`, w - 140, y, 240);
          g.fillStyle = '#86efac'; g.fillText(`${d.track}番線`, w - 14, y, 120);
        });
        if (!items.length) { g.fillStyle = '#9ca3af'; g.font = `bold 38px ${FONT}`; g.textAlign = 'center'; g.fillText('しばらく列車はありません', w / 2, h / 2 + 20); }
        tex.needsUpdate = true;
      };
      if (this.ctx.hallBoardTex) drawBoard(this.ctx.hallBoardTex, list.slice(0, 4), `発車案内　${hm(this.clock)} 現在`, 4);
      L.platforms.forEach((p) => p.board && drawBoard(p.board.tex, list.filter((d) => p.tracks.includes(d.track)).slice(0, 2), `${p.tracks.join('・')}番線　つぎの列車`, 2));
      const bx = this.root.querySelector('.sw-deps');
      const mine = this.state.pick;
      bx.innerHTML = `<b>${esc(this.ctx.name)}駅　つぎの列車</b>` + (list.length ? list.slice(0, 3).map((d) =>
        `<div class="${mine && mine.tr === d.tr ? 'me' : ''}"><span>${hm(d.dep)}</span> ${esc(d.tr.typeLabel || '普通')} ${esc(shortName(d.tr))} <em>${esc(d.tr.dest)}行</em> <i>${d.track}番線</i>${d.wait < 60 ? ` <small>あと${Math.max(0, Math.ceil(d.wait))}分</small>` : ''}</div>`).join('') : (this.ctx.onlyHS ? '<div>新幹線・連絡船だけが止まる駅です（駅ウォークでは在来線の列車だけを走らせています）</div>' : '<div>この駅の列車データがありません</div>'));
      this.root.querySelector('.sw-clock').textContent = `🕘 ${hm(this.clock)}`;
    }

    _applySky(force) {
      const s = skyFor(this.clock);
      if (!force && this._skyLabel === s.label) return;
      this._skyLabel = s.label;
      const { lights, tubeMat, nightMats } = this.ctx;
      if (Q()) this._applySkyQ(s); else {
      this.scene.background = new T.Color(s.sky); this.scene.fog.color = new T.Color(s.fog);
      lights.hemi.intensity = s.hemi; lights.sun.intensity = s.sun; lights.lamp.intensity = s.night * 2.4; }
      tubeMat.color.set(s.night > 0.4 ? '#ffffff' : '#d1d5db');
      nightMats.forEach((m) => m.color.set(s.night > 0.4 ? '#fde68a' : '#64748b'));
      if (this.ctx.winMat && !this.ctx.winMat.isMeshStandardMaterial) this.ctx.winMat.color.set(s.night > 0.4 ? '#fcd34d' : '#94a3b8');
    }

    // 質感版の空と光：太陽は時刻で東→南→西へ回り、低い時は影が長くなる。空から映り込みの絵（PMREM）を作る
    _applySkyQ(s) {
      const { lights, sky } = this.ctx, S = SKY[s.label] || SKY.昼, r = this.renderer;
      if (sky) { if (sky.dome.material.map) sky.dome.material.map.dispose(); sky.dome.material.map = skyTex(s.label); sky.dome.material.needsUpdate = true; sky.stars.material.opacity = s.night >= 0.8 ? 0.9 : s.night >= 0.5 ? 0.35 : 0; }
      this.scene.background = new T.Color(S.top); this.scene.fog.color = new T.Color(S.hor);
      const h = (this.clock / 60) % 24, day = Math.max(0, Math.min(1, (h - 5.2) / 13.6)); // 5:12 日の出 → 18:48 日の入り
      const el = Math.max(0.12, Math.sin(day * Math.PI)) * 1.15, az = (day - 0.5) * Math.PI * 0.95;
      this._sunDir = new T.Vector3(Math.sin(az) * Math.cos(el) * -1, Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
      if (sky && sky.glow) { const G0 = { 昼: ['#fff3d6', 0.45, 60], 明け方: ['#ffb27a', 0.85, 150], 夕方: ['#ffb070', 0.85, 150], 日暮れ: ['#ff8a62', 0.6, 170], 夜: ['#000000', 0, 1] }[s.label] || ['#fff3d6', 0.45, 60];
        sky.glow.material.color.set(G0[0]); sky.glow.material.opacity = G0[1]; sky.glow.scale.setScalar(G0[2]); }
      const nt = s.night >= 0.8;
      lights.sun.color.set(S.sun); lights.hemi.color.set(nt ? '#46598a' : new T.Color('#fff4e2').lerp(new T.Color(S.hor), 0.35)); lights.hemi.groundColor.set(nt ? '#2a2620' : '#6a5f50');
      lights.sun.intensity = nt ? 0.35 : s.sun * 1.9; lights.hemi.intensity = nt ? 1.1 : s.hemi * 0.8;
      lights.lamp.intensity = s.night * 16; lights.lamp.distance = 26; lights.lamp.decay = 1.5;
      r.toneMappingExposure = S.exp;
      if (this.ctx.aoMat) this.ctx.aoMat.opacity = nt ? 0.45 : 0.62;
      if (this.ctx.poolMat) this.ctx.poolMat.opacity = nt ? 0.95 : s.night >= 0.5 ? 0.5 : 0;
      (this.ctx.glassMats || []).forEach((m) => { m.emissive.set(s.night > 0.4 ? '#f6c766' : '#000000'); m.emissiveIntensity = s.night > 0.4 ? 1.3 : 0; });
      if (!LIGHT()) { // 映り込み：空のつつと地面だけの小さな場面から作る
        const es = new T.Scene(); es.background = new T.Color(S.top);
        const d = new T.Mesh(new T.CylinderGeometry(40, 40, 60, 24, 1, true), new T.MeshBasicMaterial({ side: T.BackSide, map: sky ? sky.dome.material.map : null, color: sky ? '#ffffff' : S.hor })); d.position.y = 8; es.add(d);
        const gnd = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshBasicMaterial({ color: s.night >= 0.8 ? '#0c0c10' : '#4f4a40' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -2; es.add(gnd);
        if (!this._pm) this._pm = new T.PMREMGenerator(r);
        const rt = this._pm.fromScene(es, 0.04, 0.1, 100);
        if (this._envRT) this._envRT.dispose(); this._envRT = rt; this.scene.environment = rt.texture; this.scene.environmentIntensity = nt ? 0.3 : 0.45;
        d.geometry.dispose(); d.material.dispose(); gnd.geometry.dispose(); gnd.material.dispose();
      }
      { const lit = { 昼: 0.85, 明け方: 0.5, 夕方: 0.5, 日暮れ: 0.28, 夜: 0.1 }[s.label] ?? 0.85, haze = new T.Color(S.top).lerp(new T.Color(S.hor), s.label === '昼' ? 0.45 : 0.25).multiplyScalar(s.label === '昼' ? 1 : 0.62); // 山は空より暗い影絵、遠いほど空気の色
        (this.ctx.ridges || []).forEach(({ m, k, near }) => { m.material.color.set(near ? '#2f6034' : '#3b5a3c').multiplyScalar(lit).lerp(haze, k); }); }
      this.ctx.tubeMat.toneMapped = false; this.ctx.nightMats.forEach((m) => { m.toneMapped = s.night < 0.4; });
    }

    // ---- 人の気配 ----
    _spawnPeople() {
      const { L, type } = this.ctx;
      this.people = [];
      const hr = (this.clock / 60) % 24, rush = (hr >= 7 && hr < 9.5) || (hr >= 17 && hr < 19.5), late = hr >= 22.5 || hr < 5.5;
      const n = late ? (type === 'large' ? 10 : type === 'medium' ? 4 : 1) : type === 'large' ? 26 : type === 'medium' ? 9 : 2;
      for (let i = 0; i < n; i++) {
        const pls = L.platforms.filter((q) => q.tracks.length); const p = pls[i % pls.length];
        const walker = type !== 'small' && Math.random() < (type === 'large' ? 0.32 : 0.45); // 歩く人は手足ごとに描くので大きな駅は少なめ
        let x, z, path = null;
        if (walker && L.building && i % 2 === 0) {
          const B = L.building;
          path = [{ x: -B.doorW / 3, z: -B.d - 4 }, { x: (Math.random() - 0.5) * 6, z: -B.d / 2 }, { x: L.gate.lanes[i % L.gate.lanes.length], z: -2.4 }];
          if (Math.random() < 0.5) path.reverse();
          x = path[0].x; z = path[0].z;
        } else if (walker) {
          const zz = (p.z0 + p.z1) / 2 + (p.island ? (Math.random() - 0.5) * 1.5 : -0.8);
          path = [{ x: -p.len / 2 + 6, z: zz }, { x: SX0 - 2, z: zz }];
          if (Math.random() < 0.5) path.reverse();
          x = path[0].x; z = zz;
        } else {
          const tno = p.tracks[Math.floor(Math.random() * p.tracks.length)], e = p.edgeZ[tno];
          for (let tries = 0; tries < 8; tries++) { x = -p.len / 2 + 8 + Math.random() * (p.len / 2 - 14); if (!this.people.some((q) => !q.path && Math.abs(q.g.position.x - x) < 1.4)) break; } // 人どうしが重ならないように
          z = e > (p.z0 + p.z1) / 2 ? e - 1.3 : e + 1.3;
        }
        const g = person(this.scene, x, z, 0, { bag: Math.random() < 0.4, skirt: Math.random() < 0.3, walk: !!path });
        if (!path) { const e = z > (p.z0 + p.z1) / 2 ? 0 : Math.PI; g.rotation.y = e; }
        this.people.push({ g, path, seg: 1, speed: 1.0 + Math.random() * 0.6, phase: Math.random() * 6 });
      }
      if (Q() && rush && type !== 'small') { // v15.74s 朝夕のラッシュ：乗車口ごとに2列で並ぶ（整列乗車）
        let extra = 0; const cap = type === 'large' ? 80 : 26;
        for (const p of L.platforms) { if (!p.tracks.length || p.concourse) continue;
          for (const tno of p.tracks) { const e = p.edgeZ[tno], mid = (p.z0 + p.z1) / 2, sg = e > mid ? -1 : 1;
            for (let dx = -p.len / 2 + 10; dx < p.len / 2 - 8 && extra < cap; dx += 20) { if (dx > SX0 - 2 && dx < BX1 + 1) continue;
              const rows = type === 'large' ? 2 + ((Math.random() * 3) | 0) : 1 + ((Math.random() * 2) | 0);
              for (let r = 0; r < rows; r++) for (const c of [-0.36, 0.36]) { if (Math.random() < 0.15) continue; const zz = e + sg * (1.25 + r * 0.62);
                if (Math.abs(zz - mid) > Math.abs(e - mid)) continue;
                const g = person(this.scene, dx + c + (Math.random() - 0.5) * 0.12, zz, 0, { bag: Math.random() < 0.5 });
                g.rotation.y = e > mid ? 0 : Math.PI; g.rotation.y += (Math.random() - 0.5) * 0.4; this.people.push({ g, path: null }); extra++; } } } }
      }
      if (Q()) { // 立っている人は動かないので、全員を1つの形にまとめて1回で描く
        const crowd = new T.Group(); this.scene.add(crowd); this.scene.updateMatrixWorld(true);
        for (const pp of this.people) { if (pp.path) continue; pp.g.children.slice().forEach((c) => { if (c.isMesh) { c.applyMatrix4(pp.g.matrixWorld); crowd.add(c); } }); }
        staticMerge(crowd); crowd.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
      }
    }
    _stepPeople(dt) {
      for (const pp of this.people) {
        if (!pp.path) continue;
        const t = pp.path[pp.seg], dx = t.x - pp.g.position.x, dz = t.z - pp.g.position.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { pp.seg++; if (pp.seg >= pp.path.length) { pp.path.reverse(); pp.seg = 1; } continue; }
        pp.g.position.x += (dx / d) * pp.speed * dt; pp.g.position.z += (dz / d) * pp.speed * dt;
        pp.g.rotation.y = Math.atan2(dx, dz);
        pp.phase += dt * 6.2 * pp.speed; pp.g.position.y = Math.abs(Math.sin(pp.phase)) * 0.025;
        const lm = pp.g.userData.limbs; if (lm && lm.hl) { const a = Math.sin(pp.phase) * 0.5; lm.hl.rotation.x = a; lm.hr.rotation.x = -a; if (!lm.news) { lm.sl.rotation.x = -a * 0.7; lm.sr.rotation.x = a * 0.7; } }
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
      else if (!s.hasTicket) t = this.ctx.L.building && this.pos.z < -this.ctx.L.building.d - 0.6 ? '🚪 正面の「出入口」（黄色い線の先のひらいた戸口）から駅舎に入ろう' : '🎫 きっぷうりばで、乗る列車を選んできっぷを買おう（左の壁ぎわ）';
      else if (!s.punched) t = '🚶 改札口へ。駅員さんがきっぷに鋏を入れます';
      else if (!s.pick) t = type === 'small' ? (this.pos.z < -6 ? '🚉 駅舎の右わき「⇧のりば」の坂道からホームへ。乗る列車はホームで選び、きっぷは車内で買います' : '🚉 坂道をのぼってホームへ。乗る列車はホームで選び、きっぷは車内で買います') : '🚉 ホームへ';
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
      const title = type === 'small' ? 'つぎの列車' : L.ticket.machines ? 'きっぷうりば「どの列車に乗りますか？」' : '出札窓口「どちらまで？」';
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
        if (type === 'small') this._toast(`🚉 ${hm(o.dep)}発 ${esc(plainName(o.tr))} ${esc(o.tr.dest)}行。きっぷは車内で車掌さんから`, 3200);
        else {
          SE.ticket();
          const fast = /特急|急行/.test(o.tr.typeLabel || '');
          this._toast(`<div class="sw-kouken"><div>${esc(name)} から</div><div class="big">${esc(o.tr.dest)} ゆき</div><div>${fast ? `${esc(o.tr.typeLabel)}券　${esc(shortName(o.tr))}　` : '普通乗車券　'}${hm(o.dep)}発</div>${(() => { const V = window.JNR_V4_FEATURES; const seat = fast && V && V.seatAssign1980 ? V.seatAssign1980(o.tr) : null; if (!seat) return ''; const ft = V.formationText1980 ? V.formationText1980(o.tr, seat.car) : ''; return `<div>${esc(seat.text)}</div>${ft ? `<div style="font-size:10px;opacity:.8">編成 ${esc(ft)}</div>` : ''}`; })()}<div>昭和56年10月　当日限り有効</div><div class="jnr">日本国有鉄道</div></div>`, 4500);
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
      const s = this.state, { L } = this.ctx;
      const lv = this._leave;
      if (lv && lv.g.visible) { lv.t += dt; if (lv.t > 5) { if (!lv.go) { lv.go = true; SE.door(); setTimeout(() => { if (this.open) { SE.horn(); SE.rumble(6); } }, 1500); } if (lv.t > 7) { lv.v = Math.min(16, lv.v + dt * 1.2); lv.x += lv.dir * lv.v * dt; lv.g.position.x = lv.x; if (Math.abs(lv.x) > 420) lv.g.visible = false; } } }
      if (!s.pick || !s.waiting) return;
      const d = s.pick;
      if (!this.train && this._ffTarget == null) {
        const tr = L.tracks.find((t) => t.no === d.track) || L.tracks[0];
        const cars = carsFor(d.tr, L);
        const night = skyFor(this.clock).night >= 0.5;
        const g = buildTrain(d.tr, cars, night);
        const dirSign = d.tr.dir === 'up' ? -1 : 1;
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
      this._setGoal();
      const P = this._myPlatform(), edge = P.edgeZ[d.track], trk = L.tracks.find((x) => x.no === d.track);
      const side = edge < trk.zc ? 1 : -1; // ホームから見て線路のある向き（+z/−z）。窓の外をながめる側もこちら
      // いちばん近い戸から乗る（機関車の両はよける）
      const DS = doorsOf(lookFor(d.tr)); let k = 0, dE = DS[0], best = 1e9;
      for (let ci = 0; ci < t.cars; ci++) { if (t.g.userData.loco === ci) continue; for (const dd of DS) { const e = Math.abs(t.stopX + ci * CAR_LEN + dd - this.pos.x); if (e < best) { best = e; k = ci; dE = dd; } } }
      const carX = k * CAR_LEN;
      // 乗る車両の中を作る（座席・網棚・つり革・扇風機・中づり）と、乗っている人
      const night = skyFor(this.clock).night >= 0.5, I = buildInterior(d.tr, night);
      I.g.position.set(carX, 0, 0); t.g.add(I.g);
      const cand = I.seats.filter((q) => Math.sign(q.z) === (I.style === 'long' ? -side : side) && (I.style === 'long' || Math.abs(q.z) > 1.05)); // v15.78f1 ボックスの車両で戸口のロングシートに座って通路しか見えなかった
      const fwd = (q) => (I.style === 'long' || Math.sign(Math.sin(q.face)) === t.dirSign ? 0 : 6); // v15.78f1 ボックスは進行方向を向く席から
      cand.sort((a, b) => Math.abs(a.x - dE) + fwd(a) - Math.abs(b.x - dE) - fwd(b));
      const seat = cand[Math.min(cand.length - 1, Math.floor(Math.random() * 3))] || I.seats[0]; seat.taken = true;
      const h = (this.clock / 60) % 24, rush = (h >= 7 && h < 9.5) || (h >= 17 && h < 19.5), late = h >= 21.5 || h < 6;
      let frac = rush ? 0.85 : late ? 0.25 : 0.42; if (d.tr.car === 'kiha' || d.tr.car === 'retro') frac *= 0.6; if (L.type === 'small') frac *= 0.7;
      // 自分の向かいと前は空けておく（窓の外がよく見えるように）
      const clear = (q) => q === seat || (I.style === 'long' ? Math.abs(q.x - seat.x) < 3.2 && Math.sign(q.z) !== Math.sign(seat.z) : Math.abs(q.x - seat.x) < 1.0);
      I.seats.forEach((q) => { if (clear(q) && q !== seat) q.keepFree = true; });
      I.ppl = seatedPeople(I.g, I.seats.filter((q) => !clear(q)), null, frac);
      if (I.style === 'long' && rush && L.type !== 'small') standingPeople(I.g, 7, seat.x, dE);
      const doorZ = edge - side * 0.4 - trk.zc;
      this.cine = { stage: 'enter', t: 0, I, seat, side, view: side, carX, trk, wp: [
        { lx: dE, lz: doorZ, h: 0, world: true }, { lx: dE, lz: -side * 1.0, h: 0.15 }, { lx: dE, lz: 0, h: 0.15 }, { lx: seat.x, lz: 0, h: 0.15 }, { lx: seat.x, lz: seat.z * 0.92, h: -0.25, sit: true }] };
      this.cine.lx = this.pos.x - t.x - carX; this.cine.lz = this.pos.z - trk.zc; this.cine.h = this.pos.h;
      SE.bell(3.4);
      setTimeout(() => { if (this.open) Speech.say(`${d.track}番線、ドアが閉まります。ご注意ください。`); }, 700);
      this._toast(`🚃 ${esc(t.g.userData.label)}に乗りこみました。${I.style === 'long' ? 'ロングシート' : I.style === 'recl' ? 'リクライニングシート' : 'ボックスシート'}の空いた席へ`, 3200);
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
          if (dist <= 0.03 && Math.abs(w.h - c.h) < 0.02) { c.wp.shift(); if (w.sit) { c.stage = 'seated'; c.t = 0; c.sitting = c.seat; } }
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
      const R = { seed: hashName(`${this.ctx.name}|${d.tr.id}`) % 100000, zc: c.trk.zc, view: c.view, dz2: -c.view * 4.0, double: L.type !== 'small', elec: this.ctx.electrified || d.tr.car === 'shonan' || d.tr.car === 'limited', pc: L.type === 'large', region, urban, hilly: la.hilly, sea: la.sea, elev: la.elev || lb.elev, beta, night: skyFor(this.clock).night >= 0.5, stX: 0, arriveX: null, cross: [], chunks: new Map(), v: 0, vmax, a: 0.75, jd: 0, j: idx >= 0 ? idx : -1, stop: d.next || null, hidden: false };
      R.beta0 = beta; c.R = R; c.stage = c.stage === 'walk' ? 'walk' : 'seated';
      { // v15.74z10 止まる駅の並び（あいだの小駅を足したもの）。普通は次の小駅に止まる
        const full = rideStops(d.tr), seq = full.filter((q) => !(q.extra && q.pass));
        const cur = d.minor ? full.find((q) => q.st === '#m' + this.ctx.stIdx) : d.tr.stops[d.tr.stops.indexOf(d.next) - 1];
        const k = cur ? seq.indexOf(cur) : -1, stop = k >= 0 && seq[k + 1] ? seq[k + 1] : d.next;
        R.full = full; R.seq = seq; R.stop = stop; R.j = seq.indexOf(stop); R.prevStop = cur || null; }
      this.rw = new T.Group(); this.scene.add(this.rw);
      // v15.74y 線路の形（駅の位置からわかる大きな曲がり）と、1両ずつ曲がりにそって走る列車
      R.uDep = t.x + c.carX; R.dir = t.dirSign; R.curv = []; mkPath(R, t.dirSign); c.theta = 0;
      this._rideCurves(this.ctx.stIdx, R.stop, d.dep, 380, R.prevStop);
      const night = skyFor(this.clock).night >= 0.5, sh = {}, holder = new T.Group(); t.carsG = [];
      for (let i = 0; i < t.cars; i++) { const cg = buildTrain(d.tr, t.cars, night, i, sh); cg.position.set(t.x + i * CAR_LEN, 0, R.zc); holder.add(cg); t.carsG.push(cg); }
      t.g.remove(c.I.g); c.I.g.position.set(0, 0, 0); t.carsG[Math.round(c.carX / CAR_LEN)].add(c.I.g);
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
      const rt = n05Route(fromStIdx, stop.st); // 本物の線路の形（なければ駅の位置からの大きな曲がり）
      // v15.74z15 本物の線路の長さがわかる区間は、その長さを走る（速さは着く時刻に合わせ、止まる所は距離で決める）
      R.segEnd = null; R.vcur = null; if (rt && rt.L > 200) { Dtot = rt.L; R.segEnd = s0 + Dtot; const k = 1 / 1.1 + 1 / (2 * R.a), T1 = Math.max(30, T0 - 20), disc = T1 * T1 - 4 * k * Dtot; R.vcur = Math.max(6, Math.min(R.vmax * 1.1, disc > 0 ? (T1 - Math.sqrt(disc)) / (2 * k) : R.vmax * 1.1)); }
      const cv = (rt && rt.L > 200 ? n05Curves(rt, Dtot) : curvesFrom(routePts(fromStIdx, stop.st), Dtot, 0)).map((q) => ({ a: q.a + s0, b: q.b + s0, k: q.k }));
      R.curv.push(...cv); R.dist0 = s0; R.Dtot = Dtot; { const toIdx = typeof stop.st === 'string' && stop.st.startsWith('#m') ? +stop.st.slice(2) : hubIndex(stop.st), tr = this.state.pick && this.state.pick.tr, emu = tr && (tr.car === 'shonan' || tr.car === 'limited'); (R.elecSegs = R.elecSegs || []).push({ a: s0, e: !!(emu || (stElec(fromStIdx) && toIdx >= 0 && stElec(toIdx))) }); }
      { const gp = routePts(fromStIdx, stop.st); if (gp && gp.length > 1) { const cum = [0]; for (let j = 1; j < gp.length; j++) cum.push(cum[j - 1] + llDist(gp[j - 1], gp[j])); (R.geo = R.geo || []).push({ s0, Dtot, pts: gp, cum }); R.via81 = (R.via81 || []).concat(viaRanges({ s0, Dtot, pts: gp, cum })); } } // v15.74z17 走っている所の緯度経度（町の密度・山なみを走りながら変える）
      { const lr = landRoute(fromStIdx, stop.st);
        if (lr) for (const m of lr.meta || []) { const only = TUNNEL_ONLY[m.key]; if (only && !only.test(String(this.state.pick.tr.name || ''))) for (let k = m.k0; k <= m.k1 && k < lr.length; k++) if (lr[k][7] === 1) lr[k][7] = 0; }
        this._rideSpots(s0, Dtot, R.geo && R.geo[R.geo.length - 1] && R.geo[R.geo.length - 1].s0 === s0 ? R.geo[R.geo.length - 1] : null, lr);
        if (lr && lr.length) { const sg = { s0, Dtot, rows: lr, meta: lr.meta }; (R.landSegs = R.landSegs || []).push(sg); const NL = lr.length; // v15.74k8 本物の踏切・跨線橋を走る距離に
        for (const m of lr.meta || []) { const rd = roadEdge(m.key); if (!rd) continue; for (const q of rd.x) { const oc = m.st > 0 ? m.k0 + (q.p - m.ia) : m.k0 + (m.ia + 1 - q.p); if (oc < m.k0 || oc > m.k1 + 1) continue; (R.xings = R.xings || []).push({ s: s0 + oc / NL * Dtot, kind: q.kind, cls: q.cls }); } } for (const m of lr.meta || []) { for (const q of bldgOf(m.key)) { const off = (q.k - m.ia) * m.st; if (off < 0 || off > m.k1 - m.k0) continue; (R.blds = R.blds || []).push({ s: s0 + (m.k0 + off + 0.5) / NL * Dtot, kd: q.kd, look: (q.sd === 1) === (m.st > 0) ? -1 : 1, d: q.d, len: q.len, dep: q.dep, name: q.nm }); } } for (const m of lr.meta || []) { const hw = hwyEdge(m.key); if (!hw) continue; for (const q of hw.x) { const oc = m.st > 0 ? m.k0 + (q.p - m.ia) : m.k0 + (m.ia + 1 - q.p); if (oc < m.k0 || oc > m.k1 + 1) continue; (R.hxings = R.hxings || []).push({ s: s0 + oc / NL * Dtot, kind: 'H', cls: q.cls }); } } for (const m of lr.meta || []) { const rl = railEdge(m.key); if (!rl) continue; for (const q of rl.x) { const oc = m.st > 0 ? m.k0 + (q.p - m.ia) : m.k0 + (m.ia + 1 - q.p); if (oc < m.k0 || oc > m.k1 + 1) continue; (R.rxings = R.rxings || []).push({ s: s0 + oc / NL * Dtot, kind: q.kind, cls: q.cls }); } } if (window.JNR_SHOW) window.JNR_SHOW.attach(R, sg, lr.meta || []); } } // v15.74z11 本物の土地
      R.n05 = (R.n05 || 0) + (rt ? 1 : 0); R.realL = rt ? Math.round(rt.L) : null;
      R.turns = (R.turns || 0) + cv.length;
      // v15.74z10 通過する駅（快速・急行・特急）：ホームと駅名標を、走る距離の割合のところに置く
      if (prev && R.full) { const i0 = R.full.indexOf(prev), i1 = R.full.indexOf(stop), span = stop.arr - prev.dep;
        if (i0 >= 0 && i1 > i0 + 1 && span > 0) for (let k = i0 + 1; k < i1; k++) { const q = R.full[k]; if (!q.pass) continue; const f = (q.arr - prev.dep) / span;
          if (!(f > 0 && f < 1) || f * Dtot < 250 || (1 - f) * Dtot < 300) continue; const x = R.uDep + this.train.dirSign * (s0 + f * Dtot);
          (R.passes = R.passes || []).push({ x, name: stationLabel(q.st), prev: stationLabel(R.full[k - 1].st), next: stationLabel(R.full[k + 1].st), done: false }); (R.platX = R.platX || []).push(x); } }
    }

    _rideTick(dt) {
      const c = this.cine, R = c.R, t = this.train, d = this.state.pick;
      if (window.JNR_1981_DEM && R.landSegs && this.ctx.ridges) { const sNow = (t.x - (R.uDep || 0)) * (R.dir || 1); // v15.74k7 山なみを500mごとに本物の見上げ角へ
        if (R._skyS == null || Math.abs(sNow - R._skyS) > 500) { R._skyS = sNow; const H = demSkyRide(R, sNow); if (H) this.ctx.ridges.forEach((e) => { e.Ht = Float32Array.from(H[e.band]); if (!e.Hc || e.Hc.length !== e.Ht.length) e.Hc = Float32Array.from(e.Ht); }); } } // 少しずつ変える（z17 の Ht/Hc）
      const arrMin = R.stop ? ((R.stop.arr % 1440) + 1440) % 1440 : null;
      let rs = arrMin == null ? Infinity : ahead(arrMin, this.clock) * 60; if (rs > 600 * 60) rs = 0; // 遅れた時はすぐ止まる
      if (R.mode === 'stopped') {
        const depMin = ((R.stop.dep % 1440) + 1440) % 1440, w = ahead(depMin, this.clock); R.stopT = (R.stopT || 0) + dt;
        if (R.next && (w < 0.02 || w > 1000) && (R.wantGo || R.stopT > 25) && !R.holdOpp) this._rideContinue(true); // 停車が短い駅でも25秒は止まって、降りる時間をとる
      } else if (R.mode === 'brake') {
        const rem = R.brake.dist - Math.abs(t.x - R.brake.x0);
        R.v = rem > 0.05 ? Math.max(0.35, Math.sqrt(2 * R.a * rem)) : 0;
        if (rem <= 0.05) this._rideArrive();
      } else {
        R.v = Math.min(R.vcur || R.vmax, R.v + dt * (R.v < 8 ? 0.9 : 0.55));
        const sNow = ((t.x + c.carX) - R.uDep) * t.dirSign, remD = R.segEnd != null ? R.segEnd - sNow : null, bD = R.v * R.v / (2 * R.a) + R.v * 2;
        if (R.stop && (remD != null ? remD <= bD : rs <= R.v / R.a + 2) && (this._ffTarget == null || remD != null)) { if (this._ffTarget != null) { this._ffTarget = null; this.root.querySelector('.sw-ff').classList.add('hidden'); } // ブレーキ：止まる位置に着く駅のホームを置く
          const dist = remD != null ? Math.max(1, remD) : R.v * R.v / (2 * R.a) + R.v * 2; R.mode = 'brake'; R.brake = { x0: t.x, dist };
          R.arriveX = t.x + c.carX + t.dirSign * dist;
          for (const [k, ch] of R.chunks) if (Math.abs(ch.x - R.arriveX) < 170) { this.rw.remove(ch.g); disposeTree(ch.g); R.chunks.delete(k); }
          const prevName = this._rideLastName || this.ctx.name, nx = R.seq[R.j + 1];
          const ap = arrivalPlatform(R, R.arriveX, stationLabel(R.stop.st), prevName, nx ? stationLabel(nx.st) : ''); this.rw.add(ap); R.chunks.set(`A${R.j}`, { g: ap, x: R.arriveX });
          Speech.say(`まもなく、${stationLabel(R.stop.st)}です。${R.stop === R.seq[R.seq.length - 1] ? '終点です。' : ''}お出口は、${R.view === t.dirSign ? '右' : '左'}側です。`);
          this._toast(`🔔 まもなく ${esc(stationLabel(R.stop.st))}　${hm(arrMin)}着`, 4200);
        }
      }
      if (this._ffTarget != null && R.mode === 'run' && R.lastClock != null) { const jump = ahead(this.clock, R.lastClock) * 60 - dt; if (jump > 0 && jump < 3600) { if (R.v < (R.vcur || R.vmax)) R.v = R.vcur || R.vmax; /* v15.74z18 早送り中は巡航の速さで（発車直後に押すと遅いまま時計だけ進んで遅れていた） */ let dx = R.v * jump; if (R.segEnd != null) { const sN = ((t.x + c.carX) - R.uDep) * t.dirSign; dx = Math.min(dx, Math.max(0, R.segEnd - sN - (R.v * R.v / (2 * R.a) + R.v * 2) - 5)); } t.x += t.dirSign * dx; } } // 早送りの間も走った分だけ進む
      R.lastClock = this.clock;
      t.x += t.dirSign * R.v * dt;
      for (let i = 0; i < t.carsG.length; i++) { const f = R.F(t.x + i * CAR_LEN), cg = t.carsG[i]; cg.position.set(f.x, 0, f.z); cg.rotation.y = f.phi; }
      // 継ぎ目の音（タタン、タタン）と踏切
      R.jd += R.v * dt;
      if (R.jd > 25 && R.v > 3) { R.jd -= 25; const vol = Math.min(1, R.v / 22); noise(0.05, 0.22 * vol, 650); noise(0.05, 0.2 * vol, 650, 2.4 / R.v); noise(0.05, 0.12 * vol, 650, 17.8 / R.v); noise(0.05, 0.11 * vol, 650, 20.2 / R.v); c.bump = 0.4; }
      const camX = t.x + c.carX + c.lx; // 線路にそった位置（u）
      { const sE = ((t.x + c.carX) - R.uDep) * t.dirSign; if (R.envS == null || Math.abs(sE - R.envS) > 1200) this._rideEnv(sE); } // v15.74z17 1.2kmごとに、いま走っている所の町・山なみ
      this._spotTick(((t.x + c.carX) - R.uDep) * t.dirSign);
      if (this.ctx.ridges) for (const e of this.ctx.ridges) if (e.Ht && e.Hc) { const k = Math.min(1, dt * 0.5); let moving = false; for (let i = 0; i < e.Ht.length; i++) { const d2 = e.Ht[i] - e.Hc[i]; e.Hc[i] += d2 * k; if (Math.abs(d2) > 0.05) moving = true; } setRidge(e, e.Hc); if (!moving) e.Ht = null; }
      for (const q of R.cross) if (!q.done && Math.abs(camX - q.x) < 90 && Math.sign(q.x - camX) === t.dirSign && R.v > 2) { q.done = true; const tp = Math.abs(q.x - camX) / R.v, n = Math.min(24, Math.ceil((tp + 3) / 0.42));
        for (let i = 0; i < n; i++) { const tt = i * 0.42, after = tt > tp, near = 1 - Math.min(1, Math.abs(tt - tp) / (tp + 1)); beep(after ? 700 : 820, 0.22, 'square', 0.006 + 0.03 * near, tt); } }
      // 景色の区画を作る・捨てる（1コマに1つまで作る）
      let made = 0;
      const i0 = Math.floor((camX - 200) / RIDE_CH), i1 = Math.floor((camX + 280) / RIDE_CH);
      for (let i = t.dirSign > 0 ? i0 : i1; t.dirSign > 0 ? i <= i1 : i >= i0; i += t.dirSign) { const key = `c${i}`; if (R.chunks.has(key)) continue; if (made++ >= 1) break; const g = rideChunk(i, R); this.rw.add(g); R.chunks.set(key, { g, x: i * RIDE_CH + RIDE_CH / 2 }); }
      if (R.passes) for (const q of R.passes) if (!q.done && Math.abs(q.x - camX) < 300) { q.done = true; // 通過駅のホーム
        if (R.arriveX == null || Math.abs(q.x - R.arriveX) > 200) { const ap = arrivalPlatform(R, q.x, q.name, q.prev, q.next); this.rw.add(ap); R.chunks.set(`P${q.x.toFixed(1)}`, { g: ap, x: q.x }); this._toast(`💨 ${esc(q.name)} 通過`, 2200); } }
      for (const [k, ch] of R.chunks) if (Math.abs(ch.x - camX) > 330) { this.rw.remove(ch.g); disposeTree(ch.g); R.chunks.delete(k); }
      this._rideFun(dt); // v15.78f1 すれ違う列車・踏切の灯
      if (!R.hidden && Math.abs(camX) > 520) { R.hidden = true; this._hideStation(); }
    }

    // v15.74z17 長く乗ると景色の土地がらが始めの駅のままだった（東京から乗ると熱海まで都心の高架・山なみも大月のまま）→ 走っている所で決め直す
    _rideEnv(s) {
      const R = this.cine.R; R.envS = s; const g = (R.geo || []).filter((q) => q.s0 <= s + 1).pop(); if (!g) return;
      const L = g.cum[g.cum.length - 1]; if (!(L > 0)) return; const f = Math.max(0, Math.min(1, (s - g.s0) / g.Dtot)) * L;
      let j = 1; while (j < g.cum.length - 1 && g.cum[j] < f) j++;
      const a = g.pts[j - 1], b = g.pts[j], u = Math.max(0, Math.min(1, (f - g.cum[j - 1]) / Math.max(1e-6, g.cum[j] - g.cum[j - 1])));
      const lat = a[0] + (b[0] - a[0]) * u, lon = a[1] + (b[1] - a[1]) * u, hd = brgOf({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }) + (this.train.dirSign > 0 ? 0 : 180);
      const la = landAt(lat, lon, hd); R.urban = la.urban; R.elev = la.elev; R.hilly = la.hilly; R.sea = la.sea; R.region = regionOf(lat, lon); R.envAt = [+lat.toFixed(4), +lon.toFixed(4)];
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
            const hit = (k) => k >= 0 && k < N && (kind === 'sea' ? (side < 0 ? [1, 2, 3] : [4, 5, 6]).some((j) => lr[k][j] === 15 || lr[k][j] === 14) : lr[k][7] === kind);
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
              if (q.kd === 'q' && blen < 150 && q.d < 40 && !/川$/.test(q.nm)) continue; } // 名前のある用水路などは小さすぎるものを除く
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
        R.lm3 = (R.lm3 || []).filter((q) => q.s < s0).concat(cand.filter((c) => (c.kd === 's' || c.kd === 't') ? c.d <= 160 : c.kd === 'k' && c.d <= 1500 && KEEP.test(c.name))); } // 3Dで置く（神社の鳥居・寺の本堂・城）
      if (lr && lr.length > 2) { const N = lr.length, step = Dtot / N, near = (s) => add.concat(out).some((q) => Math.abs(q.s - s) < 1500);
        for (let k = 0; k < N;) { const f = lr[k][7]; if (f !== 1 && f !== 2) { k++; continue; } let e = k; while (e + 1 < N && lr[e + 1][7] === f) e++; const len = (e - k + 1) * step, s = s0 + k * step;
          const tn = tunnelName(lr, k, e, f), lenT = len >= 1000 ? `およそ${(len / 1000).toFixed(1)}キロ` : `およそ${Math.round(len / 10) * 10}メートル`; // v15.74k9 トンネル・鉄橋の名前（OSM、なければ有名な長いトンネル）
          if (tn && f === 1 && len >= 300) { if (!add.concat(out).some((q) => Math.abs(q.s - s) < (len >= 1500 ? 1500 : 600) && q.name !== '長いトンネル')) add.push({ s, name: tn, side: 0, text: `${tn}に入ります。長さ${lenT}`, minor: len < 1500 }); }
          else if (tn && f === 2 && len >= 100) { if (!add.concat(out).some((q) => Math.abs(q.s - s) < 1200)) add.push({ s: s - 60, name: tn, side: 0, text: `${tn}をわたります。長さ${lenT}`, minor: len < 280 }); }
          else if ((f === 1 && len >= 1500) || (f === 2 && len >= 280)) { if (!near(s)) add.push({ s: s - (f === 2 ? 80 : 0), name: f === 1 ? '長いトンネル' : '長い鉄橋', side: 0, text: f === 1 ? `長いトンネルに入ります。およそ${(len / 1000).toFixed(1)}キロ` : `長い鉄橋をわたります。およそ${Math.round(len / 10) * 10}メートル` }); }
          k = e + 1; }
        const seaAt = (k, sd) => k < N && (sd < 0 ? [1, 2] : [4, 5]).some((j) => lr[k][j] === 15 || lr[k][j] === 14); // 左60/120・右60/120（220mまでだと運河や港も拾う）
        for (const sd of [-1, 1]) { let dry = 30; for (let k = 0; k < N; k++) { const sea = seaAt(k, sd) && seaAt(k + 1, sd) && seaAt(k + 2, sd); // 300m続く海
            if (sea && dry >= 30) { const s = s0 + k * step; if (!add.concat(out).some((q) => Math.abs(q.s - s) < 3000) && s > s0 + 300) add.push({ s, name: sd > 0 ? '右手の海' : '左手の海', side: sd, text: `${sd > 0 ? '右手' : '左手'}に海が見えてきます` }); }
            dry = sea ? 0 : dry + 1; } } }
      for (const q of add) out.push(Object.assign(q, { done: false })); out.sort((a, b) => a.s - b.s);
    }
    _spotTick(sNow) {
      const c = this.cine, R = c.R; if (!R.spots) return; const lead = Math.max(450, R.v * 22);
      for (const sp of R.spots) { if (sp.done || sp.s - sNow > lead) continue; sp.done = true; if (this._ffTarget != null || sp.s - sNow < -200) continue;
        if (sp.minor) { this._toast(`📍 ${esc(sp.text)}`, 4500); continue; } // v15.74z19 小さな目印（神社・寺・小川）は字幕だけ
        Speech.say(sp.text.replace(/（[^）]*）/g, '')); this._toast(`${sp.mark ? '📍' : '👀'} ${esc(sp.text)}`, 6500);
        if (sp.side && c.stage === 'seated' && !this._dragging) { const vz = Math.sign(Math.cos(this.yaw - (c.theta || 0))) || this._visZ(), own = vz === this.train.dirSign ? 1 : -1; // その側の窓へ顔を少し向ける。反対側なら向きは変えず「空いた席へ移る」を出す（v15.78f1 通路ごしに車内を向いたままになっていた）
          if (sp.side === own) { const rel = this.yaw - (c.theta || 0), fx = Math.sign(Math.sin(rel)) || this.train.dirSign; // 後ろ向きの席なら後ろ寄りのまま（ふり返って窓の柱を見ないように）
            this._spotBack = { at: this.clock + 11 / 60, drag: this._lastDrag, back: rel }; this.yawTarget = (vz > 0 ? 0.25 * fx : Math.PI - 0.25 * fx) + (c.theta || 0); this.pitch = -0.03; }
          else if (this._swapSeat()) R.swapOffer = sp; } }
      if (R.swapOffer && sNow > R.swapOffer.s + 1500) R.swapOffer = null;
    }
    _visZ() { const c = this.cine, sz = Math.sign((c.seat && c.seat.z) || c.view) || 1; return c.I.style === 'long' ? -sz : sz; } // 座った席から見る窓の側（+z/−z）
    _swapSeat() { const c = this.cine, want = -this._visZ(), sz = c.I.style === 'long' ? -want : want; let best = null, bd = 1e9;
      for (const q of c.I.seats) { if (q.taken || Math.sign(q.z) !== sz || (c.I.style !== 'long' && Math.abs(q.z) <= 1.05)) continue; const d = Math.abs(q.x - c.lx); if (d < bd) { bd = d; best = q; } } return best; }
    _nextSpot(sNow) { const R = this.cine && this.cine.R; return R && R.spots ? R.spots.find((q) => !q.done && !q.minor && q.s > sNow) : null; }

    _hideStation() {
      const keep = new Set([this.train.g, this.rw, this.ctx.lights.sun.target]);
      if (this.ctx.sky) ['dome', 'stars', 'glow'].forEach((k) => keep.add(this.ctx.sky[k]));
      (this.ctx.ridges || []).forEach(({ m }) => keep.add(m));
      this.scene.children.forEach((o) => { if (!keep.has(o) && !o.isLight) o.visible = false; });
      (this.people || []).forEach((q) => { q.g.visible = false; });
    }

    _rideArrive() {
      const c = this.cine, R = c.R, t = this.train, d = this.state.pick;
      R.mode = 'stopped'; R.v = 0; R.stopT = 0; c.I.doorsG.visible = false; SE.door();
      const nm = stationLabel(R.stop.st); this._rideLastName = nm;
      R.next = R.seq[R.j + 1] || null;
      setTimeout(() => { if (this.open && this.cine) Speech.say(`${nm}、${nm}です。${R.next ? '' : 'ご乗車ありがとうございました。'}`); }, 900);
      this._toast(`🚉 ${esc(nm)}に着きました（${hm(((R.stop.arr % 1440) + 1440) % 1440)}）。${R.next ? `${hm(((R.stop.dep % 1440) + 1440) % 1440)}に発車します` : '終点です'}`, 4200);
      this._rideUI(true);
    }

    _rideContinue(auto) {
      const c = this.cine, R = c.R, d = this.state.pick;
      if (!R.next) return;
      const depMin = ((R.stop.dep % 1440) + 1440) % 1440, w = ahead(depMin, this.clock);
      if (!auto && w > 0.05 && w < 1000) { this._ffTarget = this.clock + w; this.root.querySelector('.sw-ff').classList.remove('hidden'); R.wantGo = true; this._rideUI(true); return; }
      const fromIdx = typeof R.stop.st === 'string' && R.stop.st.startsWith('#m') ? +R.stop.st.slice(2) : hubIndex(R.stop.st), depM = ((R.stop.dep % 1440) + 1440) % 1440, prevStop = R.stop;
      R.j += 1; R.stop = R.next; R.next = null; R.mode = 'run'; R.arriveX = null; R.wantGo = false;
      if (fromIdx >= 0) this._rideCurves(fromIdx, R.stop, depM, 250, prevStop);
      c.I.doorsG.visible = true; SE.door(); setTimeout(() => { if (this.open) SE.horn(); }, 1200);
      setTimeout(() => { if (this.open && this.cine && this.cine.R) Speech.say(`次は、${stationLabel(R.stop.st)}です。`); }, 3500);
      this._rideUI(true);
    }

    _rideUI(force) {
      const c = this.cine, R = c && c.R, bx = this.root.querySelector('.sw-act');
      if (!R && !(c && c.stage === 'walk')) return;
      let html = '';
      const sitBtn = c.stage === 'walk' ? (this._nearSeat() ? '<button data-r="sit" class="hot">💺 この席にすわる</button>' : '') : '<button data-r="stand">🚶 席を立って車内を歩く</button>';
      if (R && R.mode === 'stopped') {
        html = `<button data-r="alight" class="hot">🚶 ${esc(stationLabel(R.stop.st))}で降りる</button>${R.next ? `<button data-r="go">🚃 乗り続ける（次は${esc(stationLabel(R.next.st))}）</button>` : ''}<button data-r="map">🗺 地図の旅へ</button>`;
        if (R.wantGo) html = `<button data-r="alight" class="hot">🚶 ${esc(stationLabel(R.stop.st))}で降りる</button>`;
      } else if (R) {
        const arr = R.stop ? hm(((R.stop.arr % 1440) + 1440) % 1440) : '';
        const sN = ((this.train.x + c.carX) - R.uDep) * this.train.dirSign, sp = this._nextSpot(sN), spOK = sp && R.mode === 'run' && this._ffTarget == null && sp.s - sN > 1500 && R.segEnd != null && sp.s < R.segEnd - 600;
        const sw = R.swapOffer && c.stage === 'seated' ? `<button data-r="swap" class="hot">👀 ${R.swapOffer.side > 0 ? '右' : '左'}側の空いた席へ移る</button>` : '';
        html = `${sw}${spOK ? `<button data-r="spot" class="hot">⏩ 見どころ「${esc(sp.name)}」の手前まで</button>` : ''}${R.stop && R.mode !== 'brake' && this._ffTarget == null ? `<button data-r="ff">⏩ ${esc(stationLabel(R.stop.st))}（${arr}着）の手前まで</button>` : ''}${sitBtn}<button data-r="season" title="景色の季節を変える（これから見える所から）">🍂 ${esc(SEASON_NAMES[SEASON].split('（')[0])}</button>`;
      } else html = sitBtn;
      if (!force && bx.dataset.html === html) return;
      bx.dataset.html = html; bx.innerHTML = html;
      bx.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => this._rideDo(b.dataset.r)));
      const gl = this.root.querySelector('.sw-goal');
      if (R) gl.textContent = R.mode === 'stopped' ? `🚉 ${stationLabel(R.stop.st)}駅に停車中。降りる？ 乗り続ける？` : `🚃 ${plainName(this.state.pick.tr)} ${this.state.pick.tr.dest}行　つぎは ${R.stop ? stationLabel(R.stop.st) : '—'}${R.stop ? `（${hm(((R.stop.arr % 1440) + 1440) % 1440)}着）` : ''}${(() => { if (R.mode === 'stopped') return ''; const t = this.train, sN = ((t.x + c.carX) - R.uDep) * t.dirSign, sp = this._nextSpot(sN); return sp ? `　👀 見どころ「${sp.name}」まで${((sp.s - sN) / 1000).toFixed(1)}km` : '　ドラッグで車窓を見まわせます'; })()}`;
    }

    _rideDo(a) {
      const c = this.cine, R = c.R;
      if (a === 'ff' && R && R.stop) { const arr = ((R.stop.arr % 1440) + 1440) % 1440, w = ahead(arr, this.clock), lead = (R.vmax / R.a + 25) / 60; if (w > lead + 0.2 && w < 1000) { this._ffTarget = this.clock + (w - lead); this.root.querySelector('.sw-ff').classList.remove('hidden'); } }
      else if (a === 'spot' && R) { const t = this.train, sN = ((t.x + c.carX) - R.uDep) * t.dirSign, sp = this._nextSpot(sN), v = R.vcur || R.vmax; // v15.74z18 見どころの手前まで早送り
        if (sp) { const d = sp.s - sN - Math.max(450, R.v * 22) - 350; if (d > 200) { this._ffTarget = this.clock + d / v / 60; this.root.querySelector('.sw-ff').classList.remove('hidden'); } } }
      else if (a === 'swap' && R) { const s2 = this._swapSeat(); R.swapOffer = null; if (s2) { c.seat.taken = false; c.seat = s2; s2.taken = true; c.wp = [{ lx: c.lx, lz: 0, h: 0.15 }, { lx: s2.x, lz: 0, h: 0.15 }, { lx: s2.x, lz: s2.z * 0.92, h: -0.25, sit: true }]; c.stage = 'toSeat'; } }
      else if (a === 'season') { const k = SEASON_ORDER.indexOf(SEASON); setSeason(SEASON_ORDER[(k + 1) % SEASON_ORDER.length]); this._toast(`季節：${SEASON_NAMES[SEASON]}（これから見える景色から）`, 2600); }
      else if (a === 'stand') { c.stage = 'walk'; c.sitting = null; c.h = 0.15; c.lz = 0; c.seat.taken = false; this.pitch = 0; }
      else if (a === 'sit') { const s = this._nearSeat(); if (s) { c.seat.taken = false; c.seat = s; s.taken = true; c.wp = [{ lx: s.x, lz: 0, h: 0.15 }, { lx: s.x, lz: s.z * 0.92, h: -0.25, sit: true }]; c.stage = 'toSeat'; } }
      else if (a === 'alight') this._rideAlight();
      else if (a === 'go') this._rideContinue(false);
      else if (a === 'map') { const hub = R.stop.st, i = hubIndex(hub), arr = ((R.stop.arr % 1440) + 1440) % 1440; this._handoffAt(i, arr, this.state.pick.tr); return; }
      this._rideUI(true);
    }
    _nearSeat() { const c = this.cine; let best = null, bd = 0.9; for (const s of c.I.seats) { if (s.taken) continue; const dd = Math.hypot(s.x - c.lx, Math.max(0, Math.abs(s.z) - 0.5) * 0.3 + Math.abs(c.lz) * 0.2); if (dd < bd) { bd = dd; best = s; } } return best; }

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
        const dx = c.go.lx - c.lx, tz = Math.abs(dx) > 0.3 && !nearDoor(c.I.doors, c.lx, 0.6) ? 0 : Math.max(-1.15, Math.min(1.15, c.go.lz)), dz = tz - c.lz, dist = Math.hypot(dx, dz);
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
      const wide = nearDoor(c.I.doors, lx, 0.6), lim = wide ? 1.15 : (c.I.style === 'long' ? 0.75 : 0.36);
      let lz = Math.max(-lim, Math.min(lim, c.lz + mz * 2.2 * dt));
      if (!wide && Math.abs(c.lz) > 0.4) { lx = c.lx; lz = Math.max(-lim, Math.min(lim, lz)); }
      c.lx = lx; c.lz = lz; this._bob += dt * 9.5; this._walkT += dt; if (this._walkT > 0.45) { this._walkT = 0; SE.step(); }
      if (c.go) { this._goStuck = Math.hypot(lx - olx, lz - olz) < 0.002 ? (this._goStuck || 0) + dt : 0; if (this._goStuck > 0.4) { this._goStuck = 0; this._goArrive(); } }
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
      if (this._ffTarget != null) {
        const remain = this._ffTarget - this.clock;
        this.clock += Math.min(remain, Math.max(1.5, remain / 2.5) * dt);
        if (remain <= 0.01) { this._ffTarget = null; this.root.querySelector('.sw-ff').classList.add('hidden'); }
      } else this.clock += this.timeRate * dt;
      if (this.clock >= 1440) { this.clock -= 1440; if (this._ffTarget != null) this._ffTarget -= 1440; }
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
      this.yaw += turn * dt * 1.8;
      let mx = 0, mz = 0;
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      if (this.goPath && this.goPath.length) { // クリックした所へ歩く
        const tgt = this.goPath[0], dx = tgt.x - p.x, dz = tgt.z - p.z, dist = Math.hypot(dx, dz), lastPt = this.goPath.length === 1;
        if (dist < 0.05) { this.goPath.shift(); if (!this.goPath.length) this._cancelGo(); }
        else {
          const k = Math.min(1, dist / (3.4 * dt)); mx = dx / dist * k; mz = dz / dist * k; // 点をかすめずに通る（階段の入口で段を飛ばさない）
          if (!this._dragging) { const want = Math.atan2(dx, dz); let dd = want - this.yaw; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2; this.yaw += dd * Math.min(1, dt * 2.6); this.yawTarget = null; }
        }
      } else if (this.auto && this.route && this.route.length) {
        const tgt = this.route[0];
        const dx = tgt.x - p.x, dz = tgt.z - p.z, dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          this.route.shift();
          if (!this.route.length) {
            this.auto = false; this._syncAuto();
            if (tgt.faceYaw != null) this.yawTarget = tgt.faceYaw;
            else if (tgt.goal === 'wait' && s.pick) { const e = this._myPlatform().edgeZ[s.pick.track]; this.yawTarget = e > p.z ? 0 : Math.PI; }
          }
        } else {
          mx = dx / dist; mz = dz / dist;
          const want = Math.atan2(mx, mz);
          let dd = want - this.yaw; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2;
          this.yaw += dd * Math.min(1, dt * 4); this.pitch *= 0.95; this.yawTarget = null;
        }
      } else if (f || st) {
        const m = Math.hypot(f, st); f /= Math.max(1, m); st /= Math.max(1, m);
        mx = sy * f - cy * st; mz = cy * f + sy * st;
      }
      if (mx || mz) {
        const speed = 3.4, ox = p.x, oz = p.z;
        const nx = p.x + mx * speed * dt, nz = p.z + mz * speed * dt;
        let h = floorAt(L, nx, nz, p.h, s);
        if (h != null) { p.x = nx; p.z = nz; p.h = h; }
        else if ((h = floorAt(L, nx, p.z, p.h, s)) != null) { p.x = nx; p.h = h; }
        else if ((h = floorAt(L, p.x, nz, p.h, s)) != null) { p.z = nz; p.h = h; }
        else if (!s.hasTicket && L.gate && Math.abs(nz - L.gate.z) < 1.4) {
          if (!this._gateWarned || performance.now() - this._gateWarned > 3000) { this._gateWarned = performance.now(); this._toast('✋ 駅員さん「きっぷを拝見します」　先にきっぷを買いましょう'); }
        }
        this._walkT += dt; this._bob += dt * 9.5;
        if (this._walkT > 0.42) { this._walkT = 0; SE.step(); }
        if (this.goPath) { this._goStuck = Math.hypot(p.x - ox, p.z - oz) < speed * dt * 0.2 ? (this._goStuck || 0) + dt : 0; if (this._goStuck > 0.6) { this._goStuck = 0; this._cancelGo(); } }
      }
      if (L.gate && s.hasTicket && !s.punched && p.z > L.gate.z) {
        s.punched = true; SE.punch();
        { const si = window.JNR_STAMP_1980 && window.JNR_STAMP_1980.info(this.ctx.name); this._toast(`✂️ パチン！ 駅員さんがきっぷに鋏を入れました${si ? `<br>💮 改札脇に記念スタンプ台があります（${esc(si.lines[0])}の設置駅${si.note ? `・${esc(si.note)}` : ''}）` : ''}`, si ? 4200 : 2600); }
        this._setGoal();
      }
    }

    _loop() {
      let last = performance.now();
      const dir = new T.Vector3();
      const frame = (now) => {
        if (!this.open) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        this._step(dt);
        if (!this.open) return;
        this._trainTick(dt);
        this._stepPeople(dt);
        const p = this.pos;
        const bob = Math.sin(this._bob) * 0.035;
        const bob2 = bob + (this._sway || 0);
        this.camera.position.set(p.x, p.h + EYE + bob2, p.z);
        dir.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
        this.camera.lookAt(p.x + dir.x, p.h + EYE + bob2 + dir.y, p.z + dir.z);
        if (this.cine && this.cine.I) { const lm = this.ctx.lights.lamp; lm.position.set(p.x, 2.05, p.z); lm.intensity = Q() ? 2.6 : 1.0; } // 車内の明かり
        else this.ctx.lights.lamp.position.set(p.x, p.h + 3.0, p.z);
        if (this.cine && this.cine.R && this.ctx.ridges) this.ctx.ridges.forEach(({ m }) => { m.position.x = p.x; m.position.z = p.z; }); // 遠い山なみはいっしょに動く
        { const rideV = !!(this.cine && this.cine.R && this.cine.R.hidden), F = this.scene.fog; // v15.74z14 走っている間は遠くまで見通す（空気のかすみはゆるやかに）
          const far = rideV ? 820 : 260, near = rideV ? 70 : 30; if (F && (F.far !== far || F.near !== near)) { F.far = far; F.near = near; this.camera.far = rideV ? 1100 : 500; this.camera.updateProjectionMatrix(); if (this.ctx.sky) this.ctx.sky.dome.scale.set(rideV ? 3.8 : 1, rideV ? 1.4 : 1, rideV ? 3.8 : 1); (this.ctx.ridges || []).forEach(({ m }) => m.scale.setScalar(rideV ? 4.2 : 1)); }
          if (this.cine && this.cine.R && this.cine.R.show) this.cine.R.show.frame(this); } // 山なみも地形(〜470m)の外へ
        if (this.ctx.sky) { this.ctx.sky.dome.position.x = p.x; this.ctx.sky.dome.position.z = p.z; this.ctx.sky.stars.position.x = p.x; this.ctx.sky.stars.position.z = p.z; }
        if (this._sunDir && this.ctx.sky && this.ctx.sky.glow) { const gl = this.ctx.sky.glow; gl.position.copy(this.camera.position).addScaledVector(this._sunDir, 220); gl.lookAt(this.camera.position); }
        if (this._sunDir) { const sn = this.ctx.lights.sun, sx = Math.round(p.x / 4) * 4, sz = Math.round(p.z / 4) * 4; sn.target.position.set(sx, 0, sz); sn.position.set(sx + this._sunDir.x * 100, this._sunDir.y * 100, sz + this._sunDir.z * 100); }
        if (window.__swCam) { const q = window.__swCam; this.camera.position.set(q[0], q[1], q[2]); this.camera.lookAt(q[3], q[4], q[5]); } // 確かめ用（外から見る）
        const t0 = performance.now();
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
      const keepGeo = new Set(Object.values(geoCache).concat([headGeo, hairGeo])), keepMat = new Set(Object.values(matCache).concat(personM ? [personM] : []));
      const done = new Set();
      this.scene.traverse((o) => {
        if (o.geometry && !keepGeo.has(o.geometry) && !done.has(o.geometry)) { done.add(o.geometry); o.geometry.dispose(); }
        const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        ms.forEach((m) => { if (keepMat.has(m) || done.has(m)) return; done.add(m); if (m.map) m.map.dispose(); m.dispose(); });
      });
      if (this._envRT) { this._envRT.dispose(); this._envRT = null; } if (this._pm) { this._pm.dispose(); this._pm = null; }
      this.renderer.dispose();
      this.root.remove();
      this.cine = null; this.train = null; this._leave = null; this.rw = null; this._sway = 0; this._rideLastName = null;
    }
  }

  // ---------- スタイル ----------
  const css = `
  #stWalk{position:fixed;inset:0;z-index:9500;background:#000;font-family:${FONT};color:#f8fafc;touch-action:none;user-select:none;-webkit-user-select:none}
  #stWalk .sw-cv{position:absolute;inset:0;width:100%;height:100%;display:block}
  #stWalk .sw-top{position:absolute;left:8px;right:8px;top:8px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none}
  #stWalk .sw-title{background:rgba(15,23,42,.82);border:1px solid #facc15;border-radius:10px;padding:6px 10px;font-weight:800;font-size:15px}
  #stWalk .sw-clock{font-size:13px;color:#fde68a;margin-left:4px}
  #stWalk .sw-title small{display:block;font-weight:500;font-size:11px;color:#cbd5e1}
  #stWalk .sw-film{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 48%,rgba(0,0,0,0) 55%,rgba(20,12,4,.38) 100%)}
  #stWalk .sw-film::after{content:'';position:absolute;inset:0;background-image:var(--grain);opacity:.55;mix-blend-mode:overlay;animation:swGrain .5s steps(4) infinite}
  @keyframes swGrain{0%{background-position:0 0}25%{background-position:-37px 21px}50%{background-position:43px -17px}75%{background-position:-11px -41px}}
  @media (prefers-reduced-motion:reduce){#stWalk .sw-film::after{animation:none}}
  #stWalk .sw-lite{position:absolute;right:10px;bottom:100px;pointer-events:auto;background:rgba(15,23,42,.6);color:#e2e8f0;border:1px solid #64748b;border-radius:14px;font-size:12px;padding:4px 10px;cursor:pointer}
  #stWalk .sw-lite.warn{background:#fde68a;color:#1f2937;border-color:#f59e0b}
  #stWalk .sw-x{pointer-events:auto;background:rgba(15,23,42,.85);color:#fff;border:1px solid #64748b;border-radius:10px;font-size:18px;padding:6px 12px;cursor:pointer}
  #stWalk .sw-goal{position:absolute;left:8px;right:8px;top:66px;background:rgba(30,58,138,.88);border-radius:9px;padding:7px 10px;font-size:13.5px;font-weight:700;pointer-events:none;line-height:1.4}
  #stWalk .sw-goal:empty{display:none}
  #stWalk .sw-deps{position:absolute;right:8px;top:124px;width:min(330px,70vw);background:rgba(2,6,23,.74);border:1px solid #334155;border-radius:9px;padding:5px 8px;font-size:11.5px;line-height:1.55;pointer-events:none}
  #stWalk .sw-deps b{display:block;color:#93c5fd;font-size:11px}
  #stWalk .sw-deps span{color:#fde68a;font-weight:800}
  #stWalk .sw-deps em{font-style:normal;color:#f8fafc;font-weight:700}
  #stWalk .sw-deps i{font-style:normal;color:#86efac}
  #stWalk .sw-deps small{color:#94a3b8}
  #stWalk .sw-deps .me{background:rgba(250,204,21,.22);border-radius:5px;padding:0 3px}
  #stWalk .sw-toast{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);max-width:88vw;background:rgba(15,23,42,.92);border:2px solid #facc15;border-radius:12px;padding:12px 16px;font-size:15px;font-weight:700;text-align:center;pointer-events:none;line-height:1.5}
  #stWalk .sw-ff{position:absolute;left:50%;top:55%;transform:translateX(-50%);background:rgba(2,6,23,.75);color:#fde68a;border-radius:20px;padding:6px 14px;font-weight:800;font-size:14px;pointer-events:none;animation:swb 1s infinite}
  @keyframes swb{50%{opacity:.5}}
  #stWalk .hidden{display:none!important}
  #stWalk .sw-act{position:absolute;left:50%;bottom:168px;transform:translateX(-50%);display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:92vw;align-items:center}
  #stWalk .sw-act button,#stWalk .sw-auto{background:#facc15;color:#111827;border:0;border-radius:10px;padding:12px 16px;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45)}
  #stWalk .sw-act button.hot{background:#22c55e;color:#052e16;animation:swp 1s infinite}
  @keyframes swp{50%{transform:scale(1.07)}}
  #stWalk .sw-ctl{position:absolute;left:14px;right:14px;bottom:48px;display:flex;justify-content:space-between;align-items:flex-end;pointer-events:none}
  #stWalk .sw-stick{pointer-events:auto;width:112px;height:112px;border-radius:50%;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.4);display:flex;align-items:center;justify-content:center;touch-action:none}
  #stWalk .sw-knob{width:46px;height:46px;border-radius:50%;background:rgba(250,204,21,.9)}
  #stWalk .sw-auto{pointer-events:auto;font-size:14px;background:#38bdf8}
  #stWalk .sw-memo{position:absolute;right:58px;top:12px;background:#7c2d12;color:#fff;border:1px solid #fdba74;border-radius:8px;padding:5px 9px;font-size:12px;font-weight:700;cursor:pointer;z-index:3}
  #stWalk .sw-memo-box p{font-size:13px;line-height:1.55;margin:8px 0}
  #stWalk .sw-memo-box ul{font-size:12.5px;line-height:1.5;margin:6px 0;padding-left:18px}
  #stWalk .sw-memo-box a{color:#1d4ed8}
  #stWalk .sw-note{position:absolute;left:8px;right:8px;bottom:6px;font-size:10px;color:#cbd5e1;text-shadow:0 1px 2px #000;pointer-events:none;line-height:1.35}
  #stWalk .sw-pick{position:absolute;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center}
  #stWalk .sw-tk-box{background:#f5f0e1;color:#111827;border-radius:12px;padding:14px;width:min(440px,94vw);max-height:86vh;overflow:auto;display:flex;flex-direction:column;gap:7px}
  #stWalk .sw-tk-box .sub2{color:#57534e;font-size:11.5px}
  #stWalk .sw-tk-box button{border:1px solid #a8a29e;background:#fff;border-radius:9px;padding:9px 10px;font-size:15px;font-weight:700;text-align:left;cursor:pointer;color:#111827}
  #stWalk .sw-tk-box button .t{color:#b45309;font-weight:900}
  #stWalk .sw-tk-box button small{display:block;font-weight:500;color:#57534e;font-size:12px}
  #stWalk .sw-tk-box button.sub{background:#e7e5e4;text-align:center}
  #stWalk .sw-kouken{background:#f3d9a4;color:#3b2f1e;border-radius:6px;padding:10px 16px;font-family:"Hiragino Mincho ProN","Yu Mincho",serif;min-width:240px;border:2px dashed #8b6b3e;line-height:1.5}
  #stWalk .sw-kouken .big{font-size:24px;font-weight:900;margin:2px 0}
  #stWalk .sw-kouken .jnr{font-size:11px;margin-top:4px}
  #stWalk .sw-fade{position:absolute;inset:0;background:rgba(0,0,0,.86);display:flex;align-items:center;justify-content:center;text-align:center;font-size:17px;line-height:1.8;animation:swf 1.2s}
  #stWalk .sw-fade b{font-size:21px;color:#fde68a}
  @keyframes swf{from{opacity:0}to{opacity:1}}
  #btnWalkStation{background:#7c3aed!important;color:#fff!important}
  `;
  const stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);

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
    if (m.freight) { const fake = { id: `kamotsu${Math.round(m.t * 10)}`, name: '', dest: '', car: R.elec ? 'bluetrain' : 'retro', type: 'exp', dir };
      const lg = buildTrain(fake, 2, night, dir === 'up' ? 0 : 1, {}); o.parts.push({ g: lg, off: 9 });
      let off = 18.5, n = Math.min(m.n, Q() ? 22 : 12); for (let k = 0; k < n; k++) { const kind = m.kind === 'mix' ? ['wam', 'taki', 'wam', 'koki'][k % 4] : m.kind, L = WAGON[kind] + 0.6; o.parts.push({ g: buildWagon(kind, k + Math.round(m.t)), off: off + L / 2 }); off += L; }
      if (m.kind !== 'koki') o.parts.push({ g: buildWagon('yo', 1), off: off + WAGON.yo / 2 + 0.3 });
      o.label = `貨物列車（${R.elec ? 'EF65' : 'DD51'}＋${{ koki: 'コンテナ車', wam: '有がい車', taki: 'タンク車', mix: 'いろいろな貨車' }[m.kind]}）`; }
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

  StationWalk.prototype._rideFun = function (dt) {
    const c = this.cine, R = c && c.R; if (!R || !this.rw) return; if (!R.meets) this._rideFunStart();
    const t = this.train, ds = t.dirSign, camU = t.x + c.carX + c.lx, now = this.clock;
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
          for (const s of [-1, 1]) for (const dzl of [-0.2, 0.2]) { const lx = q.x + s * 3.0 - s * 0.16 - q.cx, lz = s * q.zo + dzl, m = new T.Mesh(sph(0.14, 8, 6), Mo); m.position.set(f.x + lx * cs + lz * sn, 1.3, f.z - lx * sn + lz * cs); g.add(m); q.ls.push({ m, k: dzl < 0 ? 0 : 1 }); }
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

  const walk = new StationWalk();
  window.JNR_STATION_WALK = walk;
  walk._depsFor = departuresAt;
  walk._profiles = PROFILES; walk._profileTrack = profileTrack;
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
