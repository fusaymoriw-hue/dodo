// v15.78f90 駅ウォーク3Dの車両・機関車（station_walk3d.js が PLiCy の 480KB 上限を超えたため分割）
// v15.78f94 車内の組み立て（buildInterior）を移し、側面の立体窓わく・ドア枠・サボ受け・地域別機関車・車内小物を追加
window.__SW_TRAIN = (K) => {
  const { T, CAR_LEN, shortName, FONT, canvasTex, Q, seed, rnd, matCache, mat, geoCache, boxGeo, meterUV, staticMerge, box, G, cyl, sph, hashName, person, sign, signTex, ctxTube, texCache, season } = K;
  // ---------- 列車 ----------
  // v15.74z6 車種(kind)ごとの顔と形：k103=103/101系、k113=113/115系、k117=117系、kiha=気動車、k485=485系ボンネット、k24=24系、kyu=旧型客車。loco=先頭の機関車
  const LOOK = {
    shonan: { body: '#2e6149', band: '#d9702c', roof: '#6b7280', label: '113系・115系（湘南色）', kind: 'k113', num: 'モハ115-' },
    kiha: { body: '#e9dabb', band: '#b8433a', roof: '#6b7280', label: 'キハ58系（急行色）', skirt: true, kind: 'kiha', num: 'キハ58-' },
    limited: { body: '#eadbb9', band: '#a5353d', roof: '#8d9296', label: '485系 特急形', nose: true, face: 'bonnet', skirt: true, kind: 'k485', num: 'モハ484-' },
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
    [/鹿児島線|日豊線|長崎線|筑豊線|常磐線|水戸線/, { body: '#a8505c', band: '#a8505c', front: 'low', roof: '#6b7280', label: '415系（交直流・赤13号）', kind: 'k113', num: 'モハ415-' }],
    [(tr) => /奥羽線|羽越線|仙山線|磐越西線|北陸線|もりおか|ときわ|仙山|ざおう|ばんだい|あいづ|まつしま|きたかみ|くりこま|立山|ゆのくに|越前|くずりゅう/.test(tr.name || '') || /北陸本線/.test(tr.name || '') || (/東北線/.test(tr.name || '') && !/上野|大宮|宇都宮|黒磯|小山|古河|赤羽|小金井/.test(tr.dest || '')), { body: '#a8505c', band: '#e6d6b2', front: 'belt', roof: '#6b7280', label: '455系（交直流急行形・赤13号とクリーム）', kind: 'kiha', emu: true, num: 'モハ455-' }],
    [/函館線|千歳線|室蘭線/, { body: '#94333a', band: '#94333a', front: 'low', roof: '#6b7280', label: '711系（北海道の交流電車）', kind: 'kiha', emu: true, num: 'クハ711-' }],
  ];
  // v15.78f173 急行の電車は 165系（車の端に片開きの戸）
  const LOOK165 = { body: '#2e6149', band: '#d9702c', roof: '#6b7280', label: '165系（湘南色・急行形）', kind: 'kiha', emu: true, num: 'モハ164-' };
  // 気動車の普通は 首都圏色(朱色5号)のキハ40 か 一般色(クリームと朱色)のキハ20、旧型客車は ぶどう色2号 も（列車ごとに決まる）
  const KIHA_LOCAL = [{ body: '#d9643f', band: '#d9643f', roof: '#6b7280', label: 'キハ47系（首都圏色）', kind: 'kiha', wdoor: true, num: 'キハ47-' }, { body: '#ece0c0', band: '#cf5a3c', roof: '#6b7280', label: 'キハ20系（一般色）', lower: true, kind: 'kiha', num: 'キハ20-' }];
  const RETRO_BROWN = { body: '#4a2a24', band: '#4a2a24', roof: '#3a3330', label: '旧型客車（ぶどう色・DD51がけん引）', kind: 'kyu', loco: 'dd51', num: 'オハフ33-' };
  // 乗り降りの戸の位置（車体の中心からのx、m）。103/101系は片側4扉、113/115系は3扉、ほかは2扉。外の絵と車内の両方がこれを使う
  // v15.78f173 特急・急行・旧型客車・寝台車は、車の両はしに細い片開きの戸（1982年の写真で確認）。ENDD＝その車種か、dwOf＝戸の幅の半分
  const ENDD = (look) => look.kind === 'k485' || look.kind === 'k24' || look.kind === 'kyu' || (look.kind === 'kiha' && !look.wdoor);
  const dwOf = (look) => (ENDD(look) ? 0.4 : 0.65);
  const doorsOf = (look) => (look.kind === 'k103' ? [-7.15, -2.4, 2.4, 7.15] : look.kind === 'k113' ? [-6.6, 0, 6.6] : ENDD(look) ? [-8.65, 8.65] : [-6, 6]);
  const nearDoor = (D, x, m) => D.some((d) => Math.abs(x - d) < m);
  // v15.78f172 特急は列車ごとに顔がちがう（ボンネット形・電気釜形・583系・気動車特急）。同じ名前の列車でも号ごとに決まる
  const LTD_KAMA = /しなの|くろしお|あずさ|さざなみ|わかしお|しおさい|あやめ|すいごう/, LTD_BONNET = /白山|はくたか|北越/, LTD_583 = /はつかり|雷鳥|有明/;
  const ltdLook = (tr, nm, hh) => { const L = LOOK.limited;
    if (tr.car === 'kiha') return Object.assign({}, L, /はまかぜ|やくも|しおかぜ|南風|おき/.test(nm) ? { label: 'キハ181系 特急形気動車', num: 'キハ180-' } : { label: 'キハ80系 特急形気動車', num: 'キハ80-' }, { face: 'k181', dsl: true });
    if (/しなの|くろしお/.test(nm)) return Object.assign({}, L, { face: 'kama', label: '381系 特急形', num: 'モハ381-' });
    if (/とき/.test(nm)) return Object.assign({}, L, hh % 2 ? { face: 'kama', label: '183系 特急形', num: 'モハ183-' } : { label: '181系 特急形', num: 'モハ181-' });
    if (LTD_KAMA.test(nm)) return Object.assign({}, L, { face: 'kama', label: '183系 特急形', num: 'モハ183-' });
    if (LTD_583.test(nm) && hh % 3 === 0) return Object.assign({}, L, { face: 'kama', band: '#2a4470', label: '583系 特急形', num: 'モハネ583-' });
    if (LTD_BONNET.test(nm)) return Object.assign({}, L, /白山|はくたか/.test(nm) ? { label: '489系 特急形', num: 'モハ489-' } : null);
    return hh % 5 < 2 ? L : Object.assign({}, L, { face: 'kama' }); };
  const isLtd = (tr) => tr.car === 'limited' || (tr.car === 'kiha' && (tr.type === 'ltd' || /特急/.test(tr.typeLabel || '')));
  const lookFor = (tr) => {
    const nm = String(tr.name || ''), hh = hashName(`${tr.id || ''}|${nm}|${tr.dest || ''}`);
    if (isLtd(tr)) return ltdLook(tr, nm, hh);
    if (tr.car === 'shonan') for (const [re, lk] of LIVERY) if (typeof re === 'function' ? re(tr) : re.test(nm)) return lk;
    if (tr.car === 'shonan' && (tr.type === 'exp' || /急行/.test(tr.typeLabel || ''))) return LOOK165;
    if (tr.car === 'kiha' && tr.type !== 'exp' && !/急行/.test(tr.typeLabel || '')) return KIHA_LOCAL[hh % 2];
    if (tr.car === 'bluetrain') { // v15.78f94 ブルートレインのけん引機を運転線区ごとに変える
      const base = LOOK.bluetrain;
      if (/日本海|つるぎ|北陸|ゆうづる/.test(nm)) return Object.assign({}, base, { loco: 'ef81', locoName: 'EF81', locoCol: '#c86d7c', label: '24系 ブルートレイン（EF81がけん引）' });
      if (/あけぼの|はくつる/.test(nm)) return Object.assign({}, base, { loco: 'ed75', locoName: 'ED75', locoCol: '#b8322a', label: '24系 ブルートレイン（ED75がけん引）' });
      if (/明星|あかつき|彗星/.test(nm)) return Object.assign({}, base, { loco: 'ef65', locoName: 'ED76', locoCol: '#b8322a', label: '24系 ブルートレイン（ED76がけん引）' });
      return base;
    }
    if (tr.car === 'retro') { // v15.78f94 旧型客車のけん引機を地域に合わせる（EF58・ED75・EF81・ED76・DE10・DD51）
      const base = hh % 3 === 0 ? RETRO_BROWN : LOOK.retro, colNm = hh % 3 === 0 ? 'ぶどう色' : '青15号';
      if (/奥羽|東北|仙山|磐越西|くりこま|まつしま|ばんだい|あいづ/.test(nm)) return Object.assign({}, base, { loco: 'ed75', locoName: 'ED75', locoCol: '#b8322a', label: `旧型客車（${colNm}・ED75がけん引）` });
      if (/北陸|羽越|信越/.test(nm)) return Object.assign({}, base, { loco: 'ef81', locoName: 'EF81', locoCol: '#c86d7c', label: `旧型客車（${colNm}・EF81がけん引）` });
      if (/鹿児島|日豊|長崎/.test(nm)) return Object.assign({}, base, { loco: 'ef65', locoName: 'ED76', locoCol: '#b8322a', label: `旧型客車（${colNm}・ED76がけん引）` });
      if (/東海道|山陽|高崎|上越|阪和|紀勢|中央/.test(nm)) return Object.assign({}, base, { loco: 'ef58', locoName: 'EF58', locoCol: hh % 3 === 0 ? '#4e2e24' : '#1f3b73', label: `旧型客車（${colNm}・EF58がけん引）` });
      if (hh % 3 === 1) return Object.assign({}, base, { loco: 'de10', locoName: 'DE10', label: `旧型客車（${colNm}・DE10がけん引）` });
      return base;
    }
    return LOOK[tr.car] || LOOK.kiha;
  };
  // ---------- 車内配置と座席（外の絵・立体窓わく・車内が同じ寸法を共有） ----------
  const seatStyle = (tr) => (isLtd(tr) ? 'recl' : tr.car === 'shonan' && (/山手線|京浜東北|根岸線|阪和線|武蔵野線/.test(tr.name || '') || lookFor(tr).kind === 'k103') ? 'long' : 'box');
  const carPlan = (tr) => {
    const style = seatStyle(tr), look = lookFor(tr), DOORS = doorsOf(look), DW = dwOf(look), one = ENDD(look);
    const ranges = []; { let a = -9.9; for (const d of DOORS) { ranges.push([a, d - DW]); a = d + DW; } ranges.push([a, 9.9]); }
    const isEnd = (r) => r[0] <= -9.8 || r[1] >= 9.8; // 車端の区画（ボックス席の車でもロングシート）
    const boxes = (r) => { const n = Math.max(1, Math.floor((r[1] - r[0] - 0.3) / 1.5)); return Array.from({ length: n }, (_, i) => (r[0] + r[1]) / 2 + (i - (n - 1) / 2) * 1.5); };
    const wins = []; for (const r0 of ranges) { if (one && r0[1] - r0[0] < 1.2) continue; const r = one ? [r0[0] + 0.45, r0[1] - 0.45] : r0; if (style === 'box' && !isEnd(r0)) { wins.push(...boxes(r)); continue; } const n = Math.max(1, Math.floor((r[1] - r[0] - 0.25) / 1.3)), st = (r[1] - r[0]) / n; for (let i = 0; i < n; i++) wins.push(r[0] + st * (i + 0.5)); }
    return { style, DOORS, DW, one, ranges, isEnd, boxes, wins };
  };
  // 外板の窓・ドア・サボ位置（0..1 正規化座標で trainCarTex と 3D 窓わくが完全一致するように共有）
  const carSideSpec = (look, tr) => {
    const kind = look.kind, wide = kind === 'k485' || kind === 'k24', small = kind === 'kyu', D = doorsOf(look);
    const uw = wide ? (kind === 'k24' ? 1.05 : 1.2) / 20 : small ? 21 / 512 : 1.1 / 20, dw = dwOf(look);
    const fy = small ? 0.31 : 0.33, fh = small ? 0.27 : 0.26;
    const xs = [];
    if (!small) {
      for (const c of carPlan(tr).wins) xs.push((c + 10) / 20 - uw / 2);
    } else {
      const step = 29 / 512, x0 = 52 / 512, xEnd = 1 - 70 / 512;
      for (let u = x0; u < xEnd; u += step) {
        if (D.some((d) => u < (d + dw + 0.2) / 20 + 0.5 && u + uw > (d - dw - 0.2) / 20 + 0.5)) continue;
        xs.push(u);
      }
    }
    const ed = [-10, ...D, 10]; let gx = 0, gl = 0;
    for (let k = 0; k < ed.length - 1; k++) { const a = ed[k] + (k ? dw : 0), b = ed[k + 1] - (k < ed.length - 2 ? dw : 0); if (b - a > gl) { gl = b - a; gx = (a + b) / 2; } }
    const suw = 1.2 / 20, su0 = (gx + 10) / 20 - suw / 2;
    return { wide, small, D, dWu: 2 * dw / 20, one: ENDD(look), uw, fy, fh, xs, su0, suw, sfy: 0.655, sfh: 0.086 };
  };
  const trainCarTex = (look, tr, night) => canvasTex(Q() ? 1024 : 512, Q() ? 192 : 128, (g, w, h) => {
    const q = Q(), u = w / 512, kind = look.kind, sp = carSideSpec(look, tr);
    const { wide, small, D, xs, uw, fy, fh, dWu } = sp;
    g.fillStyle = look.body; g.fillRect(0, 0, w, h);
    if (look.stripes) { g.fillStyle = '#f8fafc'; [0.78, 0.84, 0.9].forEach((y) => g.fillRect(0, h * y, w, 3 * u)); }
    else if (look.lower) { g.fillStyle = look.band; g.fillRect(0, h * 0.62, w, h * 0.38); }
    else { g.fillStyle = look.band; g.fillRect(0, h * 0.3, w, h * 0.32); if (look.skirt) g.fillRect(0, h * 0.78, w, h * 0.075); }
    if (q) { // 外板のつなぎ目・リベットの列・すその汚れ・屋根ぎわの影（同じ色でも「鉄の箱」に見える）
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1.2; for (let x = 0; x < w; x += 64 * u) { g.beginPath(); g.moveTo(x, h * 0.05); g.lineTo(x, h * 0.95); g.stroke(); }
      if (kind === 'kyu') { g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 6; x < w; x += 9 * u) { g.fillRect(x, h * 0.27, 1.5, 1.5); g.fillRect(x, h * 0.66, 1.5, 1.5); } }
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(0.12, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, 'rgba(60,40,20,0)'); gr.addColorStop(1, 'rgba(60,40,20,.45)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
    const ww = uw * w, wy = h * fy, wh = h * fh;
    for (let wi = 0; wi < xs.length; wi++) {
      const fu = xs[wi], wx = fu * w;
      if (q) { const fw = wide ? 1 : 2; g.fillStyle = small ? '#3a2a20' : '#9aa0a6'; g.fillRect(wx - fw * u, wy - fw * u, ww + 2 * fw * u, wh + 2 * fw * u); }
      if (night) { const gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#fff6cf'); gr.addColorStop(1, '#f2c96a'); g.fillStyle = gr; }
      else if (q) { const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gr.addColorStop(0, '#5b6f86'); gr.addColorStop(0.45, '#1f2937'); gr.addColorStop(0.55, '#334155'); gr.addColorStop(1, '#111827'); g.fillStyle = gr; }
      else g.fillStyle = '#1f2937';
      g.fillRect(wx, wy, ww, wh);
      if (q && !night) { // v15.74s / f95 昼の窓：向こう側の窓の明るさ、座席の背、窓ごとに自然なばらつきのある乗客シルエット、空の映り込み
        g.fillStyle = 'rgba(150,170,190,.35)'; g.fillRect(wx + ww * 0.12, wy + wh * 0.08, ww * 0.76, wh * 0.42);
        g.fillStyle = isLtd(tr) || tr.car === 'bluetrain' ? 'rgba(70,90,150,.75)' : 'rgba(60,95,80,.7)'; g.fillRect(wx, wy + wh * 0.72, ww, wh * 0.28);
        if (rnd() >= 0.35) {
          const nP = rnd() < 0.5 ? 1 : 2, bases = nP === 1 ? [rnd() < 0.5 ? 0.28 : 0.66] : [0.24, 0.68];
          for (const bxF of bases) {
            const pxF = bxF + rnd() * 0.1, cxP = wx + ww * pxF, cyP = wy + wh * (0.55 + rnd() * 0.09);
            const hr = Math.min(ww * 0.068, wh * 0.095) * (0.86 + rnd() * 0.24), al = (0.26 + rnd() * 0.12).toFixed(2);
            g.fillStyle = `rgba(22,28,36,${al})`;
            g.beginPath(); g.arc(cxP, cyP, hr, 0, 7); g.fill();
            g.beginPath(); g.ellipse(cxP, cyP + wh * 0.16, hr * 1.55, wh * 0.11, 0, Math.PI, 0); g.fill();
          }
        }
        g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(wx, wy + wh * 0.6); g.lineTo(wx + ww * 0.55, wy); g.lineTo(wx + ww * 0.75, wy); g.lineTo(wx, wy + wh * 0.95); g.fill(); }
      if (q) {
        if (!wide) { g.fillStyle = 'rgba(160,165,170,.9)'; g.fillRect(wx, wy + wh * 0.22, ww, 1.8 * u); } // 上下2段の窓のさん（車内の目の高さより上に合わせる）
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(wx, wy, ww, 2.5 * u); g.fillRect(wx, wy, 2 * u, wh); // 窓のくぼみの影（上と左）
        g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(wx - 2 * u, wy + wh + 2 * u, ww + 4 * u, 1.5 * u); // 窓の下の水切り
        if (night && rnd() >= 0.35) {
          const pxF = 0.28 + rnd() * 0.44, cyP = wy + wh * (0.56 + rnd() * 0.1);
          const hr = Math.min(ww * 0.08, wh * 0.12) * (0.86 + rnd() * 0.22), al = (0.34 + rnd() * 0.16).toFixed(2);
          g.fillStyle = `rgba(40,30,20,${al})`; g.beginPath(); g.arc(wx + ww * pxF, cyP, hr, 0, 7); g.fill(); g.beginPath(); g.ellipse(wx + ww * pxF, cyP + wh * 0.22, hr * 1.65, wh * 0.15, 0, Math.PI, 0); g.fill();
        } }
    }
    const dW = w * dWu;
    for (const d of D) { const x0 = w * ((d + 10) / 20) - dW / 2, dy0 = h * 0.2, dh = h * 0.62; g.fillStyle = small ? '#3a2a20' : sp.one ? '#6d675d' : '#374151'; g.fillRect(x0, dy0, dW, dh);
      if (q) { g.fillStyle = look.body; g.fillRect(x0 + 1.5 * u, dy0 + 1.5 * u, dW - 3 * u, dh - 3 * u); if (!look.stripes && !look.lower) { g.fillStyle = look.band; g.fillRect(x0 + 1.5 * u, h * 0.3, dW - 3 * u, h * 0.32); }
        g.fillStyle = night ? '#f6dc8a' : '#28323e'; if (sp.one) g.fillRect(x0 + dW * 0.24, dy0 + dh * 0.12, dW * 0.52, dh * 0.34); else for (const s of [0, 1]) g.fillRect(x0 + (s ? dW / 2 + 2.5 * u : 2.5 * u), dy0 + dh * 0.12, dW / 2 - 5 * u, dh * 0.34); // 両開きの戸の窓
        g.strokeStyle = sp.one ? 'rgba(0,0,0,.35)' : 'rgba(0,0,0,.6)'; g.lineWidth = 1.5; g.strokeRect(x0, dy0, dW, dh); if (!sp.one) { g.beginPath(); g.moveTo(x0 + dW / 2, dy0); g.lineTo(x0 + dW / 2, dy0 + dh); g.stroke(); } } }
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
    g.fillStyle = night ? '#fffbe0' : '#f4f4f0'; const by = kind === 'k113' || kind === 'kiha' ? Y(0.75) : kind === 'k103' ? Y(2.30) : Y(2.42); g.fillRect(w / 2 - 54, by, 108, 22); g.fillStyle = '#111'; g.font = `bold 14px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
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
  // ドア上の停車駅路線図（ロングシート通勤車用）
  const routeMapTex = (look, tr) => {
    const k = `rmap|${look.body}|${tr.name || ''}`;
    if (texCache[k]) return texCache[k];
    const stops = (tr.stops && tr.stops.length >= 2) ? tr.stops.slice(0, 14).map((s) => String(s.st || '').replace(/^\#m\d+$/, '')) : [];
    const nm = String(tr.name || '国電').replace(/^普通（|）$/g, '');
    const labels = stops.filter(Boolean).length >= 3 ? stops.filter(Boolean) : ['始発', '・', '・', '・', '・', '・', '主要駅', '・', '・', '・', '・', '・', tr.dest || '終点'];
    return (texCache[k] = canvasTex(512, 108, (g, w, h) => {
      g.fillStyle = '#f4f0e4'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6b7280'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
      g.fillStyle = look.body; g.fillRect(4, 4, w - 8, 22);
      g.fillStyle = '#ffffff'; g.font = `bold 13px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(`停車駅ご案内　${nm}`, 12, 15, w - 24);
      const x0 = 28, x1 = w - 28, yL = 44, n = Math.max(2, labels.length);
      g.strokeStyle = look.body; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, yL); g.lineTo(x1, yL); g.stroke();
      for (let i = 0; i < n; i++) {
        const px = x0 + (x1 - x0) * (i / (n - 1)), major = i === 0 || i === n - 1 || i % 3 === 0;
        g.fillStyle = major ? '#fff' : look.body; g.strokeStyle = '#1f2937'; g.lineWidth = 2;
        g.beginPath(); g.arc(px, yL, major ? 6.5 : 4, 0, 7); g.fill(); if (major) g.stroke();
        const lb = labels[i]; if (!lb || lb === '・') continue;
        g.fillStyle = '#111827'; g.font = `${major ? 'bold ' : ''}10px ${FONT}`; g.textAlign = 'center';
        for (let c = 0; c < Math.min(4, lb.length); c++) g.fillText(lb[c], px, 60 + c * 11);
      }
    }));
  };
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
  // v15.78f94 外向きの面だけを持つ箱（車内から見たとき背面カリングで100%見えなくなり、窓わくが視界をふさがない）
  const outBoxGeo = (w, h, d, sg) => G(`ob|${sg}|${+w.toFixed(3)}|${+h.toFixed(3)}|${+d.toFixed(3)}`, () => {
    const g0 = meterUV(new T.BoxGeometry(w, h, d)), N = g0.attributes.normal, ix = g0.index.array, keep = [];
    for (let i = 0; i < ix.length; i += 3) if (N.getZ(ix[i]) * sg > -0.5) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    g0.setIndex(keep); return g0;
  });
  const outBox = (g, w, h, d, px, py, pz, sg, m) => { const ms = new T.Mesh(outBoxGeo(w, h, d, sg), m); ms.position.set(px, py + h / 2, pz); g.add(ms); return ms; };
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
  // 台車：側わく・軸箱・ばね・まくらばり＋車輪4つ（3軸台車は o.ax3）
  const bogie = (g, bx, M, o = {}) => {
    const wb = o.wb || 2.1, yc = o.yc != null ? o.yc : -0.42, wg = o.wheel || wheelGeo;
    const axs = o.ax3 ? [-wb * 0.6, 0, wb * 0.6] : [-wb / 2, wb / 2];
    box(g, wb + 0.9, 0.24, 0.09, bx, yc - 0.2, 0.78, M.bogie); box(g, wb + 0.9, 0.24, 0.09, bx, yc - 0.2, -0.78, M.bogie);
    box(g, 0.5, 0.24, 1.62, bx, yc - 0.06, 0, M.bogie); // まくらばり
    for (const wx of axs) for (const wz of [-0.78, 0.78]) { box(g, 0.34, 0.28, 0.18, bx + wx, yc - 0.14, wz, M.bogie); const sp = new T.Mesh(cyl(0.085, 0.085, 0.2, 8), M.spring); sp.position.set(bx + wx, yc + 0.24, wz); g.add(sp); }
    for (const wx of axs) for (const wz of [-0.53, 0.53]) { const wh = new T.Mesh(wg, M.wheel); wh.rotation.x = Math.PI / 2; wh.position.set(bx + wx, yc, wz); g.add(wh); }
    for (const wz of [-0.7, 0.7]) box(g, 0.3, 0.18, 0.16, bx, yc - 0.1, wz, M.under); // ブレーキ
  };
  // 機関車（EF65・ED76・ED75・EF81・EF58・DD51・DE10）。列車の先頭の1両分の場所に置く
  const buildLoco = (g, kind, x, f, tr, night, M, sh) => {
    if (kind === 'ef65' || kind === 'ed75' || kind === 'ef81') {
      const isED = kind === 'ed75', is81 = kind === 'ef81';
      const blue = tr.locoCol || (is81 ? '#c86d7c' : isED ? '#b8322a' : '#2b4c9b');
      const red = blue !== '#2b4c9b', cream = is81 ? '#d8dce0' : isED ? '#c8ccd0' : red ? blue : '#e9dfbf';
      const lnm = tr.locoName || (is81 ? 'EF81' : isED ? 'ED75' : 'EF65');
      const len = is81 ? 18.2 : isED ? 14.6 : 16.4, ck = `${kind}|${lnm}|${blue}`;
      const numBase = lnm === 'EF65' ? 1100 : lnm === 'EF64' ? 30 : lnm === 'EF81' ? 50 : lnm === 'ED75' ? 700 : 70;
      const numStr = `${lnm} ${numBase + (hashName(tr.id || tr.name || '') % 40)}`;
      const LM = sh[ck] || (sh[ck] = {
        side: Q() ? new T.MeshStandardMaterial({ roughness: 0.4, metalness: 0.25, map: canvasTex(1024, 192, (gg, w, h) => {
          gg.fillStyle = blue; gg.fillRect(0, 0, w, h); gg.fillStyle = cream; gg.fillRect(0, h * (isED || is81 ? 0.8 : 0.86), w, h * (isED || is81 ? 0.04 : 0.05));
          const nLv = isED ? 7 : 9, lv0 = isED ? 0.24 : 0.22, lvS = isED ? 0.074 : 0.065;
          for (let i = 0; i < nLv; i++) { const lx = w * (lv0 + i * lvS); gg.fillStyle = is81 ? '#7d3a46' : isED ? '#6e1c16' : '#1e3570'; gg.fillRect(lx, h * 0.28, w * 0.05, h * 0.3); gg.strokeStyle = 'rgba(200,210,230,.5)'; for (let k = 0; k < 9; k++) { gg.beginPath(); gg.moveTo(lx + 2, h * (0.3 + k * 0.03)); gg.lineTo(lx + w * 0.05 - 2, h * (0.3 + k * 0.03)); gg.stroke(); } }
          for (const ex of [0.04, 0.9]) { gg.fillStyle = '#1b2430'; gg.fillRect(w * ex, h * 0.28, w * 0.06, h * 0.2); gg.strokeStyle = '#c8ccd0'; gg.lineWidth = 3; gg.strokeRect(w * ex, h * 0.28, w * 0.06, h * 0.2); }
          for (const ex of [0.12, 0.84]) { gg.strokeStyle = 'rgba(0,0,0,.6)'; gg.lineWidth = 2; gg.strokeRect(w * ex, h * 0.2, w * 0.035, h * 0.62); }
          gg.fillStyle = isED || is81 ? '#e5e7eb' : '#c9b46a'; gg.fillRect(w * 0.45, h * 0.62, w * 0.1, h * 0.085); gg.fillStyle = '#222'; gg.font = `bold ${h * 0.06}px ${FONT}`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(numStr, w * 0.5, h * 0.662);
          const gr = gg.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.3)'); gr.addColorStop(0.12, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(50,40,30,.45)'); gg.fillStyle = gr; gg.fillRect(0, 0, w, h);
        }) }) : mat(blue),
        front: Q() ? new T.MeshStandardMaterial({ roughness: 0.4, metalness: 0.25, map: canvasTex(256, 280, (gg, w, h) => {
          const Y = (y) => h * (2.83 - y) / 2.53;
          gg.fillStyle = blue; gg.fillRect(0, 0, w, h);
          if (!isED && !is81 && !red) { gg.fillStyle = cream; gg.fillRect(0, Y(1.5), w, h); } // PF形：前の下半分がクリーム
          else { gg.fillStyle = is81 ? '#d8dce0' : '#c8ccd0'; gg.fillRect(0, Y(1.42), w, 12); } // 交流機・交直流機の銀飾り帯
          for (const wx of [16, w - 112]) { gg.fillStyle = '#c8ccd0'; gg.fillRect(wx - 4, Y(2.32) - 4, 104, Y(1.6) - Y(2.32) + 8); const gr = gg.createLinearGradient(wx, Y(2.32), wx + 96, Y(1.6)); gr.addColorStop(0, '#7a90a8'); gr.addColorStop(0.5, '#1a222c'); gr.addColorStop(1, '#0c1014'); gg.fillStyle = gr; gg.fillRect(wx, Y(2.32), 96, Y(1.6) - Y(2.32)); }
          gg.strokeStyle = 'rgba(0,0,0,.25)'; gg.lineWidth = 2; gg.strokeRect(1, 1, w - 2, h - 2);
        }) }) : mat(blue),
      });
      const mats = [LM.front, LM.front, M.roofL, M.under, LM.side, LM.side];
      bodyMesh(g, len, LOCO_P, kind, mats, x, 0, 0.3, 2.53);
      if (Q()) for (const sg of [-1, 1]) { // v15.78f94 機関車側面の立体窓わく・通風よろい戸枠
        for (const fu of [0.07, 0.93]) { const cx = x + sg * (fu - 0.5) * len; outBox(g, len * 0.064, 0.03, 0.025, cx, 1.56, sg * 1.43, sg, M.metal); outBox(g, len * 0.064, 0.025, 0.02, cx, 2.09, sg * 1.43, sg, M.metal); }
        outBox(g, len * (isED ? 0.54 : 0.62), 0.03, 0.022, x, 1.32, sg * 1.43, sg, M.hous);
      }
      const bgs = isED ? [-4.1, 4.1] : is81 ? [-5.9, 0, 5.9] : [-5.6, 0, 5.6];
      for (const bx of bgs) bogie(g, x + bx, M, { wb: isED ? 2.5 : 2.8, yc: -0.24, wheel: wheelGeoL });
      box(g, len - 0.6, 0.5, 2.3, x, -0.2, 0, M.under);
      const px0 = isED ? 4.2 : is81 ? 5.6 : 4.9;
      for (const px of [-px0, px0]) panto(g, x + px, M, 2.82);
      box(g, px0 * 1.95, 0.05, 0.08, x, 2.87, 0.25, M.pan);
      for (const ax of is81 ? [-2.8, -1.2, 1.2, 2.8] : isED ? [-1.6, 0, 1.6] : [-2.2, 2.2]) { const c = new T.Mesh(cyl(0.11, 0.11, isED || is81 ? 0.36 : 0.3, 10), M.ins); c.position.set(x + ax, 3.0, -0.4); g.add(c); }
      const visorM = mat(blue); // v15.78f94 赤・ローズ色の機関車で青いひさしになっていたのを車体色に修正
      for (const s of [-1, 1]) {
        const fx = x + s * (len / 2);
        box(g, 0.35, 0.07, 2.6, fx + s * 0.12, 2.5, 0, visorM);
        lamp(g, fx + s * 0.06, 2.64, -0.25, 0.1, s, M.hl, M.hous); lamp(g, fx + s * 0.06, 2.64, 0.25, 0.1, s, M.hl, M.hous);
        lamp(g, fx + s * 0.02, 0.62, -1.05, 0.08, s, M.tail, M.hous); lamp(g, fx + s * 0.02, 0.62, 1.05, 0.08, s, M.tail, M.hous);
        for (const z of [-0.6, 0.6]) box(g, 0.04, 0.9, 0.04, fx + s * 0.08, 0.5, z * 1.7, M.metal);
        box(g, 0.5, 0.25, 0.3, fx + s * 0.25, -0.38, 0, M.under); box(g, 0.14, 1.0, 2.5, fx + s * 0.35, -0.72, 0, M.bogie);
        for (const z of [-0.85, -0.45, 0.45, 0.85]) box(g, 0.12, 0.3, 0.12, fx + s * 0.4, -0.1, z, M.under);
        for (const wz of [-0.75, 0.75]) rod(g, fx + s * 0.03, 1.65, fx + s * 0.03, 2.2, wz, 0.03, M.under);
        if (s === f) { const nm = shortName(tr); if (nm && Q()) { const hm = new T.Mesh(cyl(0.48, 0.48, 0.07, 24), M.metal); hm.rotation.z = Math.PI / 2; hm.position.set(fx + s * 0.06, 0.98, 0); g.add(hm); const mk = sh.mark || (sh.mark = new T.MeshStandardMaterial({ map: markTex(nm, LOOK.bluetrain), alphaTest: 0.5, roughness: 0.5 })); const pl = new T.Mesh(planeGeo(0.9, 0.9), mk); pl.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; pl.position.set(fx + s * 0.1, 0.98, 0); g.add(pl); } }
      }
      return;
    }
    if (kind === 'ef58') { // v15.78f94 EF58：丸みのある車体＋2枚窓の流線形前頭＋先台車デッキ＋中央1灯前照灯
      const col = tr.locoCol || '#1f3b73', brown = col === '#4e2e24', cream = brown ? col : '#e9dfbf';
      const bodyC = mat(col), trimC = mat(cream);
      bodyMesh(g, 14.8, LOCO_P, 'ef58b', [bodyC, bodyC, M.roofL, M.under, bodyC, bodyC], x, 0, 0.3, 2.53);
      for (const sg of [-1, 1]) {
        if (!brown) outBox(g, 14.6, 0.16, 0.03, x, 0.58, sg * 1.43, sg, trimC);
        for (let k = 0; k < 5; k++) outBox(g, 1.0, 0.52, 0.025, x - 4.0 + k * 2.0, 1.45, sg * 1.43, sg, M.hous);
        for (const wx of [-5.8, 5.8]) outBox(g, 1.1, 0.65, 0.03, x + wx, 1.65, sg * 1.43, sg, M.glass);
      }
      const NP = [[0, 0.3], [1.4, 0.3], [1.55, 1.3], [1.22, 2.55], [0, 2.83]];
      for (const s of [-1, 1]) {
        const fx = x + s * 7.4;
        const nose = new T.Mesh(prismGeo('ef58nose', NP, 2.8, { groups: false, crease: 0.72, zs: (p) => 1 - 0.1 * Math.pow(Math.max(0, p[0]) / 1.5, 2) }), bodyC);
        nose.position.set(fx, 0, 0); if (s < 0) nose.rotation.y = Math.PI; nose.castShadow = true; g.add(nose);
        for (const wz of [-0.62, 0.62]) { const gl = new T.Mesh(boxGeo(0.75, 0.04, 0.85), M.glass); gl.position.set(fx + s * 1.34, 2.08, wz); gl.rotation.z = -s * 1.3; g.add(gl); }
        if (!brown) box(g, 0.18, 0.28, 2.6, fx + s * 1.46, 0.62, 0, trimC);
        lamp(g, fx + s * 0.92, 2.68, 0, 0.16, s, M.hl, M.hous); // 屋根中央の大きな1灯
        lamp(g, fx + s * 1.5, 0.78, -0.98, 0.08, s, M.tail, M.hous); lamp(g, fx + s * 1.5, 0.78, 0.98, 0.08, s, M.tail, M.hous);
        box(g, 1.2, 0.16, 2.75, fx + s * 1.75, 0.18, 0, M.under); // 先台車デッキ
        for (const z of [-1.2, -0.5, 0.5, 1.2]) box(g, 0.04, 0.95, 0.04, fx + s * 2.25, 0.34, z, M.metal);
        box(g, 0.04, 0.04, 2.45, fx + s * 2.25, 1.28, 0, M.metal);
        box(g, 0.45, 0.25, 0.3, fx + s * 2.4, -0.36, 0, M.under);
        box(g, 0.14, 0.65, 2.5, fx + s * 1.9, -0.52, 0, M.bogie);
      }
      for (const px of [-4.6, 4.6]) panto(g, x + px, M, 2.82);
      for (const bx of [-5.8, 0, 5.8]) bogie(g, x + bx, M, { wb: 3.1, yc: -0.24, wheel: wheelGeoL, ax3: bx === 0 });
      box(g, 17.6, 0.42, 2.3, x, -0.18, 0, M.under);
      return;
    }
    if (kind === 'de10') { // v15.78f94 DE10：片寄った運転室（セミセンターキャブ）＋長短2つのボンネット
      const org = { body: Q() ? (matCache.dd51 || (matCache.dd51 = new T.MeshStandardMaterial({ color: '#d4512c', roughness: 0.45, metalness: 0.2 }))) : mat('#d4512c'), gray: mat('#a7aba8'), white: mat('#f2f0e8') };
      const HOOD_P = [[-1.08, 0.2], [1.08, 0.2], [1.08, 1.6], [1.0, 1.8], [0.72, 1.91], [0, 1.94], [-0.72, 1.91], [-1.0, 1.8], [-1.08, 1.6]];
      box(g, 14.2, 0.32, 2.86, x, -0.12, 0, M.under); box(g, 14.2, 0.06, 2.88, x, 0.2, 0, org.gray);
      const cabX = x - f * 1.65;
      box(g, 2.9, 2.48, 2.86, cabX, 0.2, 0, org.body); box(g, 3.0, 0.12, 2.96, cabX, 2.68, 0, org.gray);
      for (const s of [-1, 1]) { for (const z of [-0.62, 0.62]) box(g, 0.04, 0.6, 0.85, cabX + s * 1.46, 1.7, z, M.glass); box(g, 0.95, 0.6, 0.04, cabX + s * 0.65, 1.7, s * 1.44, M.glass); }
      const longL = 6.7, shortL = 3.1, lC = cabX + f * (1.45 + longL / 2), sC = cabX - f * (1.45 + shortL / 2);
      for (const [cx, L, s] of [[lC, longL, f], [sC, shortL, -f]]) {
        const hm = new T.Mesh(prismGeo(`de10h|${L}`, HOOD_P, L, { groups: false }), org.body); hm.rotation.y = Math.PI / 2; hm.position.set(cx, 0, 0); g.add(hm);
        box(g, L, 0.12, 2.18, cx, 0.32, 0, org.white); box(g, L + 0.02, 0.18, 2.2, cx, 0.2, 0, org.gray);
        for (const z of [-1.36, 1.36]) box(g, L - 0.3, 0.04, 0.04, cx, 0.94, z, M.metal);
        const fx = cx + s * (L / 2);
        lamp(g, fx + s * 0.02, 1.72, -0.28, 0.1, s, M.hl, M.hous); lamp(g, fx + s * 0.02, 1.72, 0.28, 0.1, s, M.hl, M.hous);
        box(g, 0.28, 0.55, 2.86, fx + s * 0.14, -0.35, 0, org.gray); lamp(g, fx + s * 0.29, 0.0, -1.12, 0.08, s, M.tail, M.hous); lamp(g, fx + s * 0.29, 0.0, 1.12, 0.08, s, M.tail, M.hous);
        box(g, 0.45, 0.25, 0.3, fx + s * 0.48, -0.4, 0, M.under);
      }
      const ex = new T.Mesh(cyl(0.12, 0.14, 0.34, 10), M.under); ex.position.set(cabX + f * 3.1, 2.08, 0); g.add(ex);
      bogie(g, x + f * 3.6, M, { wb: 2.9, yc: -0.37, wheel: wheelGeoM, ax3: true });
      bogie(g, x - f * 3.8, M, { wb: 2.2, yc: -0.37, wheel: wheelGeoM });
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
    void night;
  };
  // 側面の行先札（列車名と行先）と、形式の番号（先頭の車は クハ・キハ181 など）
  const HEADN = { 'モハ484-': 'クハ481-', 'モハ489-': 'クハ489-', 'モハ183-': 'クハ183-', 'モハ381-': 'クハ381-', 'モハ181-': 'クハ181-', 'モハネ583-': 'クハネ583-', 'モハ115-': 'クハ115-', 'モハ113-1': 'クハ111-1', 'モハ415-': 'クハ411-', 'モハ455-': 'クハ455-', 'モハ103-': 'クハ103-', 'モハ101-': 'クハ101-', 'モハ117-': 'クハ117-', 'キハ180-': 'キハ181-', 'キハ80-': 'キハ82-', 'モハ164-': 'クハ165-' };
  const sideCard = (look, tr, sh, night) => sh.sideCard || (sh.sideCard = (() => { const a = shortName(tr) || '', b = tr.dest || '', k = `scard|${a}|${b}|${tr.typeLabel || ''}`; const t = texCache[k] || (texCache[k] = canvasTex(320, 72, (g, w, h) => { g.fillStyle = '#f2efe4'; g.fillRect(0, 0, w, h); const nm = a || tr.typeLabel || '普通', ltd = !!a; g.fillStyle = ltd ? '#a02c2c' : '#1d2a44'; g.font = `900 46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm.replace(/[0-9０-９]+号$/, ''), w * 0.27, h / 2 + 2, w * 0.46); g.fillStyle = '#17191c'; g.font = `900 48px ${FONT}`; g.fillText(b, w * 0.75, h / 2 + 2, w * 0.45); })); return night ? new T.MeshBasicMaterial({ map: t, color: '#8f8b80' }) : new T.MeshStandardMaterial({ map: t, roughness: 0.6 }); })());
  const jnrMark = (look, sh) => sh.jnr || (sh.jnr = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: texCache[`jnr|${look.band}`] || (texCache[`jnr|${look.band}`] = canvasTex(192, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = look.band; g.font = `italic 900 62px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('JNR', w / 2, h / 2 + 3, w - 8); })) })); // 運転台のうしろの、ななめのしるし
  const sideNum = (look, tr, i, head, sh) => { const base = look.num || '', n = (head && HEADN[base]) || base, txt = `${n}${(hashName(`${tr.id || tr.name || ''}|${i}`) % 90) + 10}`, lum = new T.Color(look.lower ? look.band : look.skirt || /k485/.test(look.kind) ? look.body : look.body), light = lum.r + lum.g + lum.b > 1.1, k = `snum|${txt}|${light ? 1 : 0}`; if (sh[k]) return sh[k];
    const t = texCache[k] || (texCache[k] = canvasTex(416, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = light ? '#2a2724' : '#efe9d8'; g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 1, w - 6); })); return (sh[k] = new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false })); };
  const FACE = window.__SW_FACE({ T, Q, canvasTex, FONT, texCache, hashName, shortName, cyl, box, boxGeo, mat, planeGeo, lamp });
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
    const faced = FACE.faceOf(look), frontM = S0 ? S0.frontM : faced ? bodyM : Q() ? new T.MeshStandardMaterial({ map: frontTex(look, tr, night), roughness: 0.4, metalness: 0.2 }) : null;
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
    const sp = Q() ? carSideSpec(look, tr) : null, sashM = kind === 'kyu' ? mat('#4a3322') : M.metal, doorFr = mat('#6d675d'), frW = sp && sp.one ? 0.018 : 0.034;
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
        // v15.78f94/f95 側面の立体部品（窓わく・窓台・中桟・ドア枠・沓摺り・サボ受け）：乗った車両は非表示にできるよう trim{i} グループへ
        if (sh.skipTrim !== i) {
          const tg = new T.Group(); tg.name = 'trim' + i;
          const Yf = (fv) => 2.56 - 3.11 * fv;
          const wyTop = Yf(sp.fy), wyBot = Yf(sp.fy + sp.fh), wyH = wyTop - wyBot;
          const saboTop = Yf(sp.sfy), saboBot = Yf(sp.sfy + sp.sfh), saboH = saboTop - saboBot;
          const doorTop = Yf(0.2), doorBot = Yf(0.82), doorH = doorTop - doorBot;
          for (const sg of [-1, 1]) {
            const zW = sg * 1.462, zS = sg * 1.468;
            for (const fu of sp.xs) {
              const wx = (x + bx) + sg * (fu + sp.uw * 0.5 - 0.5) * blen, ww = sp.uw * blen;
              outBox(tg, ww + 0.08, 0.032, 0.036, wx, wyBot - 0.032, zS, sg, sashM); // 窓台（出っぱり）
              outBox(tg, ww + 0.08, 0.028, 0.022, wx, wyTop, zW, sg, sashM); // 上わく
              outBox(tg, 0.03, wyH + 0.03, 0.022, wx - ww * 0.5 - 0.015, wyBot, zW, sg, sashM);
              outBox(tg, 0.03, wyH + 0.03, 0.022, wx + ww * 0.5 + 0.015, wyBot, zW, sg, sashM);
              if (!sp.wide) outBox(tg, ww, 0.022, 0.024, wx, Yf(sp.fy + sp.fh * 0.22) - 0.011, zW, sg, sashM); // 2段窓の中桟
            }
            for (const d of sp.D) {
              const dx = (x + bx) + sg * d * blen / 20, dWm = sp.dWu * blen;
              outBox(tg, dWm + 0.08, 0.045, 0.042, dx, doorBot - 0.02, zS, sg, M.metal); // 沓摺り（ステンレス）
              outBox(tg, dWm + (sp.one ? 0.04 : 0.1), sp.one ? 0.025 : 0.042, 0.032, dx, doorTop, zW, sg, kind === 'kyu' ? sashM : sp.one ? doorFr : M.hous); // ドア上の水切り
              outBox(tg, frW, doorH, 0.028, dx - dWm * 0.5 - frW / 2, doorBot, zW, sg, kind === 'kyu' ? sashM : sp.one ? doorFr : M.hous);
              outBox(tg, frW, doorH, 0.028, dx + dWm * 0.5 + frW / 2, doorBot, zW, sg, kind === 'kyu' ? sashM : sp.one ? doorFr : M.hous);
              if (!sp.one) outBox(tg, 0.024, doorH - 0.04, 0.018, dx, doorBot + 0.02, sg * 1.459, sg, M.under); // 両開き戸のゴム当たり
              const dwBot = Yf(0.2 + 0.62 * 0.46), dwTop = Yf(0.2 + 0.62 * 0.12);
              for (const sd of sp.one ? [0] : [-1, 1]) {
                const gx = dx + sd * dWm * 0.25, gw = sp.one ? dWm * 0.56 : dWm * 0.42;
                outBox(tg, gw, 0.024, 0.02, gx, dwBot - 0.02, zW, sg, sp.one ? M.metal : M.hous);
                outBox(tg, gw, 0.024, 0.02, gx, dwTop, zW, sg, sp.one ? M.metal : M.hous);
              }
              if (sp.one) for (const ws of [-1, 1]) outBox(tg, 0.022, dwTop - dwBot + 0.02, 0.02, dx + ws * dWm * 0.27, dwBot - 0.01, zW, sg, M.metal);
              if (sp.one) for (const hs of [-1, 1]) outBox(tg, 0.028, 0.75, 0.05, dx + hs * (dWm * 0.5 + 0.08), 0.5, zS, sg, M.metal); // 戸のわきの手すり
            }
            const sx = (x + bx) + sg * (sp.su0 + sp.suw * 0.5 - 0.5) * blen, sw = sp.suw * blen;
            outBox(tg, sw + 0.06, 0.026, 0.026, sx, saboBot - 0.026, zW, sg, M.metal); // サボ受け（下）
            outBox(tg, 0.025, saboH + 0.02, 0.024, sx - sw * 0.5 - 0.012, saboBot - 0.01, zW, sg, M.metal);
            outBox(tg, 0.025, saboH + 0.02, 0.024, sx + sw * 0.5 + 0.012, saboBot - 0.01, zW, sg, M.metal);
            const stick = (m, w, h, px, py) => { const pl = new T.Mesh(planeGeo(w, h), m); pl.position.set(px, py, sg * 1.462); if (sg < 0) pl.rotation.y = Math.PI; tg.add(pl); };
            stick(sideCard(look, tr, sh, night), sw, saboH, sx, (saboTop + saboBot) / 2);
            const isLd = cabA || cabB; stick(sideNum(look, tr, i, isLd, sh), 1.3, 0.2, (x + bx) + sg * (sp.one ? 5.6 : sp.D.length > 2 ? 3.3 : 4.2), 0.32);
            if (isLd && kind === 'k485' && !look.dsl) stick(jnrMark(look, sh), 0.62, 0.2, (x + bx) + (cabA ? -1 : 1) * 7.75, 1.86);
          }
          tg.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          staticMerge(tg);
          g.add(tg);
        }
        // 床下の機器（大きさのちがう箱をならべる）と台車
        seed(500 + i * 37 + (hashName(kind) % 97));
        for (let ux = -4.6; ux < 4.6;) { const lw = 0.8 + rnd() * 1.6, hh = 0.28 + rnd() * 0.24; if (rnd() < 0.8) box(g, lw, hh, 1.4 + rnd() * 0.8, x + ux + lw / 2, -0.1 - hh, (rnd() - 0.5) * 0.4, underM); ux += lw + 0.15 + rnd() * 0.4; }
        if ((kind === 'kiha' && !look.emu) || look.dsl) { box(g, 2.4, 0.5, 1.9, x - 2.5, -0.6, 0, M.bogie); const tk = new T.Mesh(cyl(0.3, 0.3, 1.8, 12), M.bogie); tk.rotation.z = Math.PI / 2; tk.position.set(x + 2.6, -0.42, 0.55); g.add(tk); } // エンジンと燃料タンク
        box(g, 19.4, 0.1, 0.05, x, -0.18, 1.36, M.bogie); box(g, 19.4, 0.1, 0.05, x, -0.18, -1.36, M.bogie); // すその台わく
        for (const b of [-6.9, 6.9]) bogie(g, x + b, M);
        if (i < cars - 1 && i + 1 !== locoAt) { for (const dx of [10.08, 10.25, 10.42]) box(g, 0.1, 2.0, 1.18, x + dx, 0.0, 0, M.bogie); box(g, 0.6, 0.22, 0.3, x + 10.25, -0.35, 0, underM); } // ほろ・連結器
        if (i + 1 === locoAt || i - 1 === locoAt) box(g, 1.2, 0.22, 0.3, x + (i + 1 === locoAt ? 10.4 : -10.4), -0.35, 0, underM); // 機関車との連結器
        const pc = elec && (i === Math.min(1, cars - 1) || (cars > 5 && i === cars - 2)); if (pc) panto(g, x + 3, M);
        if (kind === 'k485' && !look.dsl) for (let k = -3; k <= 3; k++) { const c = new T.Mesh(cyl(0.42, 0.5, 0.3, 12), M.metal); c.position.set(x + k * 2.3, 2.66, 0); c.scale.set(1.3, 1, 1); g.add(c); } // AU13 小さなクーラーの列
        else if (kind === 'k24' || look.dsl) { for (const ax of [-5, 5]) box(g, 2.4, 0.35, 1.8, x + ax, 2.5, 0, mat('#b8bcc0')); }
        else if (kind === 'k113' || kind === 'k103' || kind === 'k117') { box(g, 2.6, 0.38, 2.0, x - (pc ? 4 : 0), 2.48, 0, mat('#b8bcc0')); for (const vx of [-7.5, 7.5]) { const v = new T.Mesh(cyl(0.3, 0.34, 0.2, 10), mat('#8a8c88')); v.position.set(x + vx, 2.62, 0); g.add(v); } } // AU75 クーラー
        else if (look.emu) for (let k = -3; k <= 3; k++) box(g, 1.1, 0.24, 1.3, x + k * 2.3 - (pc && k === 1 ? 0.6 : 0), 2.5, 0, mat('#9a9d9c')); // 急行形の小さなクーラーの列
        else for (const vx of [-7.5, -2.5, 2.5, 7.5]) { const v = new T.Mesh(cyl(0.3, 0.34, 0.2, 10), mat('#8a8c88')); v.position.set(x + vx, 2.62, 0); g.add(v); } // 屋根の通風器
        if ((kind === 'kiha' && !look.emu) || look.dsl) { const ex = new T.Mesh(cyl(0.1, 0.12, 0.45, 8), M.pan); ex.position.set(x + 6, 2.68, 0.5); g.add(ex); box(g, 1.4, 0.18, 1.2, x - 6, 2.5, 0, M.under); } // 排気管・放熱器
        for (const gz of [-1.44, 1.44]) box(g, 19.98, 0.035, 0.045, x, 2.215, gz, mat('#57544e')); // 雨どい
      }
      for (const [isCab, s] of [[cabA, -1], [cabB, 1]]) {
        if (!isCab) continue;
        if (faced) { FACE.build(g, look, tr, x + s * (nose ? 9.8 : 9.98), s, night, M, sh); continue; }
        const fx = x + s * 10.0;
        if (Q()) {
          if (kind === 'k103') { const d = new T.Mesh(cyl(0.14, 0.16, 0.22, 14), bodyM); d.rotation.z = Math.PI / 2; d.position.set(fx + s * 0.09, 2.43, 0); g.add(d); lamp(g, fx + s * 0.17, 2.43, 0, 0.105, s, M.hl, M.hous); } // 白熱灯1つ（方向幕にかぶらないよう高め・小ぶり）
          else if (kind === 'k117') { for (const z of [-0.95, 0.95]) { box(g, 0.1, 0.24, 0.62, fx + s * 0.05, 0.42, z, M.hous); lamp(g, fx + s * 0.08, 0.54, z - 0.15 * Math.sign(z), 0.09, s, M.hl, M.hous); } }
          const ty = kind === 'k117' ? 0.54 : kind === 'k24' || kind === 'kyu' ? 0.05 : 0.38;
          lamp(g, fx + s * 0.04, ty, kind === 'k117' ? -1.12 : -1.08, 0.08, s, M.tail, M.hous); lamp(g, fx + s * 0.04, ty, kind === 'k117' ? 1.12 : 1.08, 0.08, s, M.tail, M.hous);
          if (kind === 'k24') { lamp(g, fx + s * 0.04, ty + 0.25, -1.08, 0.08, s, M.tail, M.hous); lamp(g, fx + s * 0.04, ty + 0.25, 1.08, 0.08, s, M.tail, M.hous); const sn = shortName(tr); if (sn) { const mk = sh.mark || (sh.mark = new T.MeshStandardMaterial({ map: markTex(sn, look), alphaTest: 0.5, roughness: 0.5 })); const pl = new T.Mesh(planeGeo(0.7, 0.7), mk); pl.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; pl.position.set(fx + s * 0.03, 1.05, 0); g.add(pl); } } // テールマーク
          const dy = kind === 'k113' || kind === 'kiha' ? 0.5 : kind === 'k103' ? 2.06 : 2.18; // v15.78f94 前面の方向幕わく
          box(g, 0.036, 0.025, 1.28, fx + s * 0.02, dy + 0.24, 0, M.metal); box(g, 0.036, 0.025, 1.28, fx + s * 0.02, dy - 0.02, 0, M.metal);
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
  // ---------- v15.74x / v15.78f94 車内（乗った1両だけ作る）：小テーブル・灰皿・ひじ掛け・デッキ仕切り・背面テーブル・路線図・袖仕切り ----------
  const AD_TEXT = [['いい日旅立ち', '国鉄', '#b91c1c'], ['フルムーン', '夫婦グリーンパス', '#7c2d12'], ['秋の行楽は', '国鉄で', '#166534'], ['週刊 ニュース', '今週号 発売中', '#1e3a8a'], ['○○百貨店', '秋の大売出し', '#9a3412'], ['ディスカバー', 'ジャパン', '#334155']];
  const seasonW = () => ({ autumn: '秋', winter: '冬', spring: '春', summer: '夏' }[season()] || '秋');
  const adSeason = (t) => (season() === 'winter' && t === '秋の行楽は' ? 'スキーは' : season() === 'winter' && t === '秋の大売出し' ? '冬の大売出し' : t.replace('秋', seasonW())); // v15.78f58 中づり広告も季節で
  const adTex = (i) => { const S = season(), k = `ad${i}${S}`; if (texCache[k]) return texCache[k]; const [a0, b0, c] = AD_TEXT[i % AD_TEXT.length], a = adSeason(a0), b = adSeason(b0);
    return (texCache[k] = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.font = `bold 40px ${FONT}`; g.fillText(a, w / 2, h * 0.4, w - 20); g.fillStyle = '#222'; g.font = `bold 26px ${FONT}`; g.fillText(b, w / 2, h * 0.72, w - 20); })); };
  const buildInterior = (tr, night) => {
    const look = lookFor(tr), style = seatStyle(tr), retro = tr.car === 'retro', g = new T.Group(), doorsG = new T.Group(), seats = [];
    const wallM = retro ? mat('#7a5232', 'wood') : mat(isLtd(tr) ? '#e8e2d0' : '#cdd6c2');
    const floorM = retro ? mat('#5b4030', 'wood') : mat('#76786a'), ceilM = matCache.carCeil || (matCache.carCeil = new T.MeshStandardMaterial({ color: '#efeee6', roughness: 0.8, emissive: '#efeee6', emissiveIntensity: 0.42 })); // v15.78f173 天井がこげ茶に沈んでいた
    const seatM = mat(isLtd(tr) ? '#4a5f96' : '#3e5f8a', 'cloth'), seatBaseM = mat('#3a3f45'), metalM = Q() ? (matCache.rack || (matCache.rack = new T.MeshStandardMaterial({ color: '#c8ccd0', roughness: 0.3, metalness: 0.8 }))) : mat('#c8ccd0');
    const frameM = mat('#a8aca8'), sashInM = retro ? mat('#4e3420', 'wood') : frameM, coverM = mat('#f6f4ee'), doorM = mat(retro ? '#6a4630' : '#9aa0a0');
    const tblM = retro ? mat('#8a5e3b', 'wood') : mat('#d2c5ab'), armM = retro ? mat('#5c3c24', 'wood') : seatBaseM, darkM = mat('#25272a'), trayM = mat('#ded8c8');
    const { DOORS, DW, one, ranges, isEnd, boxes, wins } = carPlan(tr), WY0 = 0.85, WY1 = 1.65, ZW = 1.38, WH = style === 'box' ? 0.62 : 0.55, WW = WH * 2; // v15.78f3 ボックスの車は窓を少し広く（柱が海を隠しすぎていた）
    box(g, 19.8, 0.05, 2.8, 0, 0.1, 0, floorM); box(g, 19.8, 0.05, 2.8, 0, 2.3, 0, ceilM);
    const rmTex = style === 'long' && Q() ? routeMapTex(look, tr) : null;
    for (const sz of [-1, 1]) {
      const z = sz * ZW;
      for (const [a, b] of ranges) {
        box(g, b - a, WY0 - 0.15, 0.04, (a + b) / 2, 0.15, z, wallM); box(g, b - a, 2.3 - WY1, 0.04, (a + b) / 2, WY1, z, wallM);
        const ws = wins.filter((x) => x > a && x < b).sort((p, q) => p - q); let x = a;
        for (const wx of ws) { if (wx - WH > x) box(g, wx - WH - x, WY1 - WY0, 0.04, (x + wx - WH) / 2, WY0, z, wallM); x = wx + WH;
          box(g, WW, 0.026, 0.055, wx, WY0 - 0.026, z - sz * 0.015, sashInM);
          for (const sx of [-1, 1]) box(g, 0.03, WY1 - WY0, 0.036, wx + sx * (WH - 0.015), WY0, z - sz * 0.01, sashInM);
          if (style !== 'recl') box(g, WW, 0.016, 0.02, wx, 1.52, z, sashInM); // v15.78f15/f95 2段窓の合わせ目はさらに細く高く（景色を横切らない）
          if (!retro && style !== 'recl') box(g, WW, 0.1, 0.03, wx, WY1 - 0.1, z - sz * 0.02, mat('#d8d2bc')); // 巻き上げ式の日よけ（v15.78f85 窓の上の枠にぴったり付ける）
          box(g, WW, WY1 - WY0, 0.01, wx, WY0, z + sz * 0.01, matCache.winRefl || (matCache.winRefl = new T.MeshBasicMaterial({ color: '#cfc6ae', transparent: true, opacity: 0, depthWrite: false }))); } // v15.78f1 トンネルの中で窓ガラスに車内の明かりが映る
        if (b > x) box(g, b - x, WY1 - WY0, 0.04, (x + b) / 2, WY0, z, wallM);
      }
      for (const dx of DOORS) {
        box(g, DW * 2, 0.3, 0.04, dx, 2.0, z, wallM);
        if (rmTex) sign(g, rmTex, 1.16, 0.22, dx, 2.13, z - sz * 0.026, sz > 0 ? Math.PI : 0); // v15.78f94 ドア上の停車駅路線図
        if (one) { const lf = new T.Group(); lf.position.set(dx, 0, z - sz * 0.03); doorsG.add(lf); box(lf, DW * 2, 0.9, 0.03, 0, 0.15, 0, doorM); box(lf, DW * 2, 0.22, 0.03, 0, 1.78, 0, doorM); for (const s of [-1, 1]) box(lf, DW * 0.48, 0.73, 0.03, s * DW * 0.76, 1.05, 0, doorM); } // とびら（片開き）
        else for (const s of [-1, 1]) { const lf = new T.Group(); lf.position.set(dx + s * DW / 2, 0, z - sz * 0.03); doorsG.add(lf); // とびら（両開き）
          box(lf, DW, 0.9, 0.03, 0, 0.15, 0, doorM); box(lf, DW, 0.22, 0.03, 0, 1.78, 0, doorM); box(lf, 0.08, 0.73, 0.03, s * (DW / 2 - 0.04), 1.05, 0, doorM); box(lf, 0.08, 0.73, 0.03, -s * (DW / 2 - 0.04), 1.05, 0, doorM); }
      }
    }
    for (const ex of [-9.9, 9.9]) { // 妻の壁と貫通とびら
      box(g, 0.04, 2.15, 2.8, ex, 0.15, 0, wallM); box(g, 0.06, 1.85, 0.8, ex - Math.sign(ex) * 0.03, 0.15, 0, doorM); box(g, 0.07, 0.6, 0.5, ex - Math.sign(ex) * 0.04, 1.15, 0, mat('#2a3440'));
      if (style !== 'recl' && !(one && !look.lower)) sign(g, signTex(['シルバーシート'], { bg: '#9aa3ad', fg: '#fff', w: 256, h: 64 }), 0.8, 0.2, ex - Math.sign(ex) * 0.05, 1.95, 0.85, -Math.sign(ex) * Math.PI / 2);
    }
    // v15.78f94 特急・急行・ブルートレインのデッキ仕切り壁と引き戸（中央通路 z∈[-0.46,0.46], y<1.98 は全開）
    const hasDeck = style === 'recl' || (one && !look.lower) || tr.car === 'bluetrain' || (tr.car === 'kiha' && (tr.type === 'exp' || /急行/.test(tr.typeLabel || '')));
    if (hasDeck) for (const d of DOORS) {
      const sd = Math.sign(d), px = d - sd * (DW + 0.07), face = -sd * Math.PI / 2;
      for (const sz of [-1, 1]) {
        box(g, 0.05, 2.15, 0.91, px, 0.15, sz * 0.915, wallM); // 仕切り壁
        box(g, 0.065, 1.86, 0.04, px, 0.15, sz * 0.455, frameM); // 通路の引き戸枠（縦）
        box(g, 0.03, 0.03, 0.9, px, 0.15, sz * 0.92, darkM);
      }
      box(g, 0.05, 0.32, 0.92, px, 1.98, 0, wallM); // 鴨居（通路の上）
      box(g, 0.065, 0.04, 0.96, px, 1.96, 0, frameM);
      // 半開きのガラス引き戸（右側の戸袋へ収めた姿）
      box(g, 0.03, 0.82, 0.48, px - sd * 0.03, 0.15, 0.67, doorM);
      box(g, 0.03, 0.24, 0.48, px - sd * 0.03, 1.72, 0.67, doorM);
      box(g, 0.03, 0.75, 0.05, px - sd * 0.03, 0.97, 0.455, frameM);
      box(g, 0.02, 0.75, 0.38, px - sd * 0.03, 0.97, 0.68, matCache.winRefl || frameM);
      if (retro) continue;
      const carNo = `${(hashName(tr.id || tr.name || '') % 6) + 1}号車`;
      sign(g, signTex([carNo, { text: sd > 0 ? '自由席' : '指定席', size: 30 }], { bg: sd > 0 ? '#1e3a8a' : '#166534', fg: '#fff', w: 256, h: 128 }), 0.46, 0.23, px - sd * 0.035, 1.76, -0.72, face);
      if (sd < 0 && style === 'recl') sign(g, signTex(['禁煙席'], { bg: '#b91c1c', fg: '#fff', w: 220, h: 72 }), 0.34, 0.11, px - sd * 0.035, 1.55, -0.72, face);
      // ステンレスのくずもの入れ投入口
      box(g, 0.03, 0.32, 0.28, px - sd * 0.03, 0.62, -0.9, metalM);
      box(g, 0.036, 0.14, 0.2, px - sd * 0.032, 0.72, -0.9, darkM);
    }
    const longSeat = (a, b, sz) => {
      const cx = (a + b) / 2, L = b - a;
      box(g, L, 0.25, 0.42, cx, 0.15, sz * 1.12, seatBaseM); box(g, L, 0.12, 0.52, cx, 0.4, sz * 1.1, seatM); box(g, L, 0.45, 0.1, cx, 0.58, sz * 1.31, seatM);
      if (style === 'long' && Q()) for (const [ex, near] of [[a + 0.16, DOORS.some((d) => Math.abs(d - a) < 1.2)], [b - 0.16, DOORS.some((d) => Math.abs(d - b) < 1.2)]]) {
        if (!near) continue; // v15.78f94 ドア横の袖仕切りパイプ
        box(g, 0.03, 0.76, 0.03, ex, 0.4, sz * 1.02, metalM);
        box(g, 0.03, 0.03, 0.3, ex, 0.66, sz * 1.17, metalM);
        box(g, 0.03, 0.03, 0.3, ex, 0.84, sz * 1.17, metalM);
      }
      for (let x = a + 0.28; x < b - 0.2; x += 0.47) seats.push({ x, z: sz * 1.02, face: sz > 0 ? Math.PI : 0, look: sz > 0 ? Math.PI : 0 });
    };
    const bench = (x, f, sz) => { // f: 向く方向（+1で+x）。2人がけ
      box(g, 0.48, 0.25, 0.9, x + f * 0.02, 0.15, sz * 0.88, seatBaseM); box(g, 0.5, 0.12, 0.95, x, 0.4, sz * 0.88, seatM); box(g, 0.1, 0.62, 0.95, x - f * 0.3, 0.52, sz * 0.88, seatM);
      if (Q()) {
        if (style === 'box') { // v15.78f94 ボックス席の通路側ひじ掛けと背もたれ上の持ち手
          box(g, 0.38, 0.036, 0.055, x - f * 0.07, 0.585, sz * 0.42, armM);
          box(g, 0.03, 0.185, 0.03, x + f * 0.1, 0.4, sz * 0.42, metalM);
          box(g, 0.032, 0.12, 0.032, x - f * 0.3, 1.12, sz * 0.45, metalM);
          box(g, 0.032, 0.028, 0.14, x - f * 0.3, 1.22, sz * 0.50, metalM);
        } else if (style === 'recl') { // v15.78f94 特急席のひじ掛け・灰皿・背面テーブル
          for (const az of [0.41, 0.88, 1.34]) { box(g, 0.38, 0.036, 0.055, x - f * 0.06, 0.585, sz * az, armM); box(g, 0.03, 0.18, 0.03, x + f * 0.1, 0.4, sz * az, metalM); }
          box(g, 0.08, 0.045, 0.05, x + f * 0.12, 0.68, sz * 1.34, metalM);
          for (const tz of [0.66, 1.1]) {
            box(g, 0.018, 0.22, 0.34, x - f * 0.39, 0.72, sz * tz, trayM);
            box(g, 0.024, 0.028, 0.06, x - f * 0.395, 0.94, sz * tz, darkM);
          }
        }
      }
      if (style === 'recl') {
        box(g, 0.12, 0.42, 0.95, x - f * 0.33, 1.1, sz * 0.88, seatM);
        box(g, 0.128, 0.96, 0.024, x - f * 0.33, 0.54, sz * 0.88, seatBaseM);
        for (const cz of [0.66, 1.1]) {
          box(g, 0.138, 0.22, 0.38, x - f * 0.33, 1.315, sz * cz, coverM); // 前後どちらから見ても分かる白い枕カバー
          box(g, 0.144, 0.022, 0.386, x - f * 0.33, 1.516, sz * cz, coverM);
        }
      }
      for (const zz of [0.64, 1.12]) seats.push({ x: x + f * 0.04, z: sz * zz, face: f > 0 ? Math.PI / 2 : -Math.PI / 2, look: f > 0 ? Math.PI / 2 - sz * 1.12 : -Math.PI / 2 + sz * 1.12 }); // v15.78f1 窓のほうへ少し多めに
    };
    if (style === 'long') { for (const sz of [-1, 1]) ranges.forEach(([a, b]) => longSeat(a + 0.15, b - 0.15, sz)); }
    else if (style === 'box') {
      for (const sz of [-1, 1]) for (const r of ranges) {
        if (one && r[1] - r[0] < 1.2) continue;
        if (isEnd(r)) { longSeat(r[0] + 0.15, r[1] - 0.15, sz); continue; }
        for (const cx of boxes(r)) {
          bench(cx - 0.42, 1, sz); bench(cx + 0.42, -1, sz);
          if (Q()) { // v15.78f94 ボックス席の窓下小テーブルと金属の灰皿（WY0=0.85m より下に収め車窓を遮らない）
            box(g, 0.24, 0.026, 0.17, cx, 0.67, sz * 1.28, tblM);
            box(g, 0.04, 0.09, 0.08, cx, 0.58, sz * 1.33, metalM);
            box(g, 0.085, 0.048, 0.055, cx + 0.19, 0.695, sz * 1.33, metalM);
            box(g, 0.06, 0.015, 0.036, cx + 0.19, 0.74, sz * 1.33, darkM);
          }
        }
      }
    } else {
      const f = tr.dir === 'up' ? -1 : 1;
      for (const sz of [-1, 1]) for (const wx of wins) if (!nearDoor(DOORS, wx - f * 0.2, 0.85)) bench(wx - f * 0.2, f, sz); // v15.78f113 特急の席は窓1つに1列（席の間隔と窓の間隔が合わず、窓の間の壁が目の前に来る席があった）
    }
    for (const sz of [-1, 1]) { box(g, 19.4, 0.03, 0.36, 0, 1.94, sz * 1.16, metalM); box(g, 19.4, 0.03, 0.03, 0, 1.92, sz * 0.97, metalM); for (let x = -7.4; x <= 7.5; x += 1.85) { if (nearDoor(DOORS, x, 0.75)) continue; box(g, 0.03, 0.03, 0.38, x, 1.905, sz * 1.17, metalM); box(g, 0.03, 0.13, 0.03, x, 1.79, sz * 1.345, metalM); } } // 網棚と受けの金具
    if (retro) {
      const rlM = matCache.retroLamp || (matCache.retroLamp = new T.MeshBasicMaterial({ color: '#fff5d6' })), collarM = mat('#4e3c2c');
      for (let x = -8.5; x <= 8.5; x += 2.8) {
        const base = new T.Mesh(cyl(0.15, 0.17, 0.06, 14), collarM); base.position.set(x, 2.27, 0); g.add(base);
        const rim = new T.Mesh(cyl(0.145, 0.145, 0.024, 14), darkM); rim.position.set(x, 2.23, 0); g.add(rim);
        const b = new T.Mesh(sph(0.135, 14, 10), rlM); b.position.set(x, 2.16, 0); g.add(b);
      }
    }
    else for (let x = -8.4; x <= 8.4; x += 2.1) for (const z of [-0.55, 0.55]) box(g, 1.2, 0.05, 0.09, x, 2.24, z, ctxTube());
    if (style !== 'recl') {
      if (!retro && tr.car !== 'bluetrain') for (const x of [-7.5, -2.5, 2.5, 7.5]) { const fan = new T.Mesh(cyl(0.32, 0.32, 0.07, 18), mat('#d6d6cf')); fan.position.set(x, 2.25, 0); g.add(fan); const hub = new T.Mesh(cyl(0.08, 0.08, 0.12, 10), mat('#7b7f80')); hub.position.set(x, 2.18, 0); g.add(hub); } // 天井の扇風機
      if (!retro && tr.car !== 'bluetrain') for (let i = 0; i < 8; i++) { const x = -8.4 + i * 2.4 + 1.05; if (nearDoor(DOORS, x, 0.6)) continue; sign(g, adTex(i + (tr.no ? String(tr.no).length : 0)), 0.6, 0.36, x, 2.08, 0, 0, true); } // 中づり広告
      if (retro) for (let i = 0; i < 6; i++) { const x = -7.1 + i * 2.8; if (nearDoor(DOORS, x, 0.6)) continue; sign(g, adTex(i + 1), 0.52, 0.3, x, 2.04, 0, 0, true); } // 旧型客車は丸灯のちょうど中間へ小ぶりに配置
    }
    if (style === 'long') for (const z of [-0.7, 0.7]) { box(g, 19.4, 0.03, 0.03, 0, 2.0, z, metalM); for (let x = -9.3; x <= 9.3; x += 0.55) { box(g, 0.02, 0.2, 0.03, x, 1.8, z, mat('#e8e4d8')); box(g, 0.12, 0.12, 0.02, x, 1.68, z, mat('#e8e4d8')); } } // つり革
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    staticMerge(g); doorsG.children.forEach((lf) => staticMerge(lf)); g.add(doorsG); doorsG.visible = false;
    return { g, seats, doorsG, style, doors: DOORS, wins };
  };
  const seatedPeople = (g, seats, mine, frac) => { const ppl = new T.Group();
    for (const s of seats) { if (s === mine || Math.random() > frac) continue; s.taken = true; const p = person(ppl, s.x, s.z, s.face, { sit: true }); p.position.y = 0.6 - 0.86 * (p.userData.k || 1); }
    ppl.updateMatrixWorld(true); const ms = []; ppl.traverse((o) => { if (o.isMesh) ms.push(o); }); ms.forEach((o) => { o.castShadow = o.receiveShadow = false; ppl.attach(o); }); staticMerge(ppl); g.add(ppl); return ppl; };
  const standingPeople = (g, n, freeX, doorX = -6, out) => { const ppl = new T.Group(), placed = [];
    for (let i = 0; i < n; i++) { const x = -9 + Math.random() * 18, z = (Math.random() < 0.5 ? -1 : 1) * (0.48 + Math.random() * 0.24); if (Math.abs(x - doorX) < 1.2 || (freeX != null && Math.abs(x - freeX) < 3.4) || placed.some((q) => Math.hypot(q.x - x, q.z - z) < 0.85)) continue; placed.push({ x, z }); if (out) out.push({ x, z }); person(ppl, x, z, Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2, {}).position.y = 0.15; }
    ppl.updateMatrixWorld(true); const ms = []; ppl.traverse((o) => { if (o.isMesh) ms.push(o); }); ms.forEach((o) => { o.castShadow = o.receiveShadow = false; ppl.attach(o); }); staticMerge(ppl); g.add(ppl); return ppl; };

  const wheelGeo = new T.CylinderGeometry(0.38, 0.38, 0.12, 16); geoCache.wheel = wheelGeo;
  const wheelGeoL = new T.CylinderGeometry(0.56, 0.56, 0.12, 18); geoCache.wheelL = wheelGeoL; // 電気機関車の動輪
  const wheelGeoM = new T.CylinderGeometry(0.43, 0.43, 0.12, 16); geoCache.wheelM = wheelGeoM; for (const q of [wheelGeo, wheelGeoL, wheelGeoM]) q.userData.cached = true;
  const carsFor = (tr, L) => {
    const max = Math.max(1, Math.floor((L.len - 6) / CAR_LEN));
    const want = { limited: 9, bluetrain: 10, shonan: tr.type === 'local' ? 4 : 6, retro: 5, kiha: tr.type === 'local' ? 2 : 4 }[tr.car] || 3;
    return Math.max(1, Math.min(max, want));
  };
  return { LOOK, doorsOf, nearDoor, lookFor, lamp, buildTrain, carsFor, seatStyle, carPlan, buildInterior, seatedPeople, standingPeople };
};
