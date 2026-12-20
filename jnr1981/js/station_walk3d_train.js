// v15.78f90 駅ウォーク3Dの車両・機関車（station_walk3d.js が PLiCy の 480KB 上限を超えたため分割）
window.__SW_TRAIN = (K) => {
  const { T, CAR_LEN, shortName, FONT, canvasTex, Q, seed, rnd, matCache, mat, geoCache, boxGeo, staticMerge, box, G, cyl, hashName, carPlan } = K;
  // ---------- 列車 ----------
  // v15.74z6 車種(kind)ごとの顔と形：k103=103/101系、k113=113/115系、k117=117系、kiha=気動車、k485=485系ボンネット、k24=24系、kyu=旧型客車。loco=先頭の機関車
  const LOOK = {
    shonan: { body: '#2f7d32', band: '#f08300', roof: '#6b7280', label: '113系・115系（湘南色）', kind: 'k113', num: 'モハ115-' },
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
    [(tr) => /中央線/.test(tr.name || '') && /^(東京|御茶ノ水|中野|三鷹|武蔵小金井|国分寺|立川|豊田|八王子|高尾)$/.test(tr.dest || ''), { body: '#f08a24', band: '#f08a24', roof: '#6b7280', label: '101系（中央線快速・オレンジ）', kind: 'k103', num: 'モハ101-' }], // v15.78f15 新宿の中央線が113系だった
    [/普通（中央線）|篠ノ井線|大糸線/, { body: '#1f3a68', band: '#ece3c6', roof: '#6b7280', label: '115系（スカ色）', kind: 'k113', num: 'モハ115-' }],
    // v15.78f15 交流・交直流の区間の電車（奥羽線に113系が来ていた）。九州・常磐線は415系、東北・奥羽・羽越・北陸は急行形の455/475系が普通にも、北海道は711系
    [/鹿児島線|日豊線|長崎線|筑豊線|常磐線|水戸線/, { body: '#c45a6a', band: '#ece0bf', roof: '#6b7280', label: '415系（交直流・赤13号とクリーム）', kind: 'k113', num: 'モハ415-' }],
    [(tr) => /奥羽線|羽越線|仙山線|磐越西線|北陸線|もりおか|ときわ|仙山|ざおう|ばんだい|あいづ|まつしま|きたかみ|くりこま|立山|ゆのくに|越前|くずりゅう/.test(tr.name || '') || /北陸本線/.test(tr.name || '') || (/東北線/.test(tr.name || '') && !/上野|大宮|宇都宮|黒磯|小山|古河|赤羽|小金井/.test(tr.dest || '')), { body: '#c45a6a', band: '#ece0bf', roof: '#6b7280', label: '455系（交直流急行形・赤13号とクリーム）', kind: 'kiha', emu: true, num: 'モハ455-' }],
    [/函館線|千歳線|室蘭線/, { body: '#9e2f2a', band: '#eadfbf', roof: '#6b7280', label: '711系（北海道の交流電車）', kind: 'kiha', emu: true, num: 'クハ711-' }],
  ];
  // 気動車の普通は 首都圏色(朱色5号)のキハ40 か 一般色(クリームと朱色)のキハ20、旧型客車は ぶどう色2号 も（列車ごとに決まる）
  const KIHA_LOCAL = [{ body: '#d9643f', band: '#d9643f', roof: '#6b7280', label: 'キハ40系（首都圏色）', kind: 'kiha', num: 'キハ40-' }, { body: '#ece0c0', band: '#cf5a3c', roof: '#6b7280', label: 'キハ20系（一般色）', lower: true, kind: 'kiha', num: 'キハ20-' }];
  const RETRO_BROWN = { body: '#4a2a24', band: '#4a2a24', roof: '#3a3330', label: '旧型客車（ぶどう色・DD51がけん引）', kind: 'kyu', loco: 'dd51', num: 'オハフ33-' };
  // 乗り降りの戸の位置（車体の中心からのx、m）。103/101系は片側4扉、113/115系は3扉、ほかは2扉。外の絵と車内の両方がこれを使う
  const doorsOf = (look) => (look.kind === 'k103' ? [-7.15, -2.4, 2.4, 7.15] : look.kind === 'k113' ? [-6.6, 0, 6.6] : [-6, 6]);
  const nearDoor = (D, x, m) => D.some((d) => Math.abs(x - d) < m);
  const lookFor = (tr) => {
    if (tr.car === 'shonan') for (const [re, lk] of LIVERY) if (typeof re === 'function' ? re(tr) : re.test(tr.name || '')) return lk;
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
      const blue = tr.locoCol || '#2b4c9b', red = blue !== '#2b4c9b', cream = red ? blue : '#e9dfbf', lnm = tr.locoName || 'EF65', ck = 'ef65' + lnm;
      const LM = sh[ck] || (sh[ck] = {
        side: Q() ? new T.MeshStandardMaterial({ roughness: 0.4, metalness: 0.25, map: canvasTex(1024, 192, (gg, w, h) => { gg.fillStyle = blue; gg.fillRect(0, 0, w, h); gg.fillStyle = cream; gg.fillRect(0, h * 0.86, w, h * 0.05);
          for (let i = 0; i < 9; i++) { const lx = w * (0.22 + i * 0.065); gg.fillStyle = '#1e3570'; gg.fillRect(lx, h * 0.28, w * 0.05, h * 0.3); gg.strokeStyle = 'rgba(200,210,230,.5)'; for (let k = 0; k < 9; k++) { gg.beginPath(); gg.moveTo(lx + 2, h * (0.3 + k * 0.03)); gg.lineTo(lx + w * 0.05 - 2, h * (0.3 + k * 0.03)); gg.stroke(); } } // 通風口
          for (const ex of [0.04, 0.9]) { gg.fillStyle = '#1b2430'; gg.fillRect(w * ex, h * 0.28, w * 0.06, h * 0.2); gg.strokeStyle = '#c8ccd0'; gg.lineWidth = 3; gg.strokeRect(w * ex, h * 0.28, w * 0.06, h * 0.2); } // 運転室の窓
          for (const ex of [0.12, 0.84]) { gg.strokeStyle = 'rgba(0,0,0,.6)'; gg.lineWidth = 2; gg.strokeRect(w * ex, h * 0.2, w * 0.035, h * 0.62); } // 乗務員扉
          gg.fillStyle = '#c9b46a'; gg.fillRect(w * 0.46, h * 0.62, w * 0.08, h * 0.08); gg.fillStyle = '#222'; gg.font = `bold ${h * 0.06}px ${FONT}`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(`${lnm} ${(lnm === 'EF65' ? 1100 : lnm === 'EF64' ? 30 : lnm === 'EF81' ? 50 : lnm === 'ED75' ? 700 : 70) + (hashName(tr.id || tr.name || '') % 40)}`, w * 0.5, h * 0.66);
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
        seed(500 + i * 37 + (hashName(kind) % 97));
        for (let ux = -4.6; ux < 4.6;) { const lw = 0.8 + rnd() * 1.6, hh = 0.28 + rnd() * 0.24; if (rnd() < 0.8) box(g, lw, hh, 1.4 + rnd() * 0.8, x + ux + lw / 2, -0.1 - hh, (rnd() - 0.5) * 0.4, underM); ux += lw + 0.15 + rnd() * 0.4; }
        if (kind === 'kiha' && !look.emu) { box(g, 2.4, 0.5, 1.9, x - 2.5, -0.6, 0, M.bogie); const tk = new T.Mesh(cyl(0.3, 0.3, 1.8, 12), M.bogie); tk.rotation.z = Math.PI / 2; tk.position.set(x + 2.6, -0.42, 0.55); g.add(tk); } // エンジンと燃料タンク
        box(g, 19.4, 0.1, 0.05, x, -0.18, 1.36, M.bogie); box(g, 19.4, 0.1, 0.05, x, -0.18, -1.36, M.bogie); // すその台わく
        for (const b of [-6.9, 6.9]) bogie(g, x + b, M);
        if (i < cars - 1 && i + 1 !== locoAt) { for (const dx of [10.08, 10.25, 10.42]) box(g, 0.1, 2.0, 1.18, x + dx, 0.0, 0, M.bogie); box(g, 0.6, 0.22, 0.3, x + 10.25, -0.35, 0, underM); } // ほろ・連結器
        if (i + 1 === locoAt || i - 1 === locoAt) box(g, 1.2, 0.22, 0.3, x + (i + 1 === locoAt ? 10.4 : -10.4), -0.35, 0, underM); // 機関車との連結器
        const pc = elec && (i === Math.min(1, cars - 1) || (cars > 5 && i === cars - 2)); if (pc) panto(g, x + 3, M);
        if (kind === 'k485') for (let k = -3; k <= 3; k++) { const c = new T.Mesh(cyl(0.42, 0.5, 0.3, 12), M.metal); c.position.set(x + k * 2.3, 2.66, 0); c.scale.set(1.3, 1, 1); g.add(c); } // AU13 小さなクーラーの列
        else if (kind === 'k24') { for (const ax of [-5, 5]) box(g, 2.4, 0.35, 1.8, x + ax, 2.5, 0, mat('#b8bcc0')); }
        else if (kind === 'k113' || kind === 'k103' || kind === 'k117') { box(g, 2.6, 0.38, 2.0, x - (pc ? 4 : 0), 2.48, 0, mat('#b8bcc0')); for (const vx of [-7.5, 7.5]) { const v = new T.Mesh(cyl(0.3, 0.34, 0.2, 10), mat('#8a8c88')); v.position.set(x + vx, 2.62, 0); g.add(v); } } // AU75 クーラー
        else for (const vx of [-7.5, -2.5, 2.5, 7.5]) { const v = new T.Mesh(cyl(0.3, 0.34, 0.2, 10), mat('#8a8c88')); v.position.set(x + vx, 2.62, 0); g.add(v); } // 屋根の通風器
        if (kind === 'kiha' && !look.emu) { const ex = new T.Mesh(cyl(0.1, 0.12, 0.45, 8), M.pan); ex.position.set(x + 6, 2.68, 0.5); g.add(ex); box(g, 1.4, 0.18, 1.2, x - 6, 2.5, 0, M.under); } // 排気管・放熱器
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
  const wheelGeoM = new T.CylinderGeometry(0.43, 0.43, 0.12, 16); geoCache.wheelM = wheelGeoM; for (const q of [wheelGeo, wheelGeoL, wheelGeoM]) q.userData.cached = true;
  const carsFor = (tr, L) => {
    const max = Math.max(1, Math.floor((L.len - 6) / CAR_LEN));
    const want = { limited: 9, bluetrain: 10, shonan: tr.type === 'local' ? 4 : 6, retro: 5, kiha: tr.type === 'local' ? 2 : 4 }[tr.car] || 3;
    return Math.max(1, Math.min(max, want));
  };
  return { LOOK, doorsOf, nearDoor, lookFor, lamp, buildTrain, carsFor };
};
