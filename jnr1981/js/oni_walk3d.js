// 『3D鬼ごっこ』— 駅ウォーク3D（station_walk3d.js）の一人称のまま、鬼から逃げる
//  ・鬼は全国の線路（駅と駅のつながり）を時刻どおりに移動し、あなたの乗った列車の先の駅へ先回りする
//  ・ホームに着くと、鬼が待っていることがある（降りる？ 乗ったままやり過ごす？）
//  ・乗ったままだと、鬼が乗りこんで車内を1両ずつ探しに来る（席で新聞で顔をかくす／となりの車両へ逃げる／次の駅で降りる）
//  ・駅にいると、鬼が後ろから追ってくる（あなたの歩いた道をたどる）。列車に乗って振り切れ
//  ・ルールは地図の『逃走鬼ごっこ』（chase_mode.js）と同じ：同じステージ表（🅰️チェックポイント脱出／🅱️時間サバイバル）、
//    鈍行は隠密・急行/特急/寝台は位置バレ、90分ごとの定時エリア通報、秘境シールド、10大ターミナルの公安官検問、予算と運賃（破産で負け）、
//    鬼の数・待機時間・速さ（時速53/58/62km）。つかまり方だけ3D（同じホーム・同じ車両で目の前まで来たら）
//  station_walk3d.js の中身は変えず、walk のメソッドを外から包んで足している（walk._k が部品の受けわたし口）
(function () {
  'use strict';

  const RULES = () => window.JNR_CHASE_RULES || {};
  const P3D = { foot: 2.95, car: 0.95, hide: 0.75, board: 0.75 }; // 3Dでのつかまり方（駅で走る速さ・車内を探す速さ・新聞の見落とし・乗りこむ確率）
  const hunterV = (n) => (n <= 1 ? 53 : n === 2 ? 58 : 62) * 1000 / 60; // 追跡班の速さ（地図の鬼ごっこと同じ時速、m/分）
  const ONI_NAMES = ['追跡1号', '追跡2号', '追跡3号'];
  const ROLES = ['direct', 'ambush', 'flank'];
  const RATE = (tr) => { const R = RULES().CHASE_CAR_RATES || {}; return R[tr && tr.car] || R.kiha || { surPerKm: 0, stealth: true, label: '鈍行' }; };
  const stealthy = (tr) => !!RATE(tr).stealth;
  const fare = (km) => { if (km <= 0) return 0; const v4 = window.JNR_V4_FEATURES; if (v4 && v4.calcBaseFare1981) return v4.calcBaseFare1981(km);
    const d1 = Math.min(km, 300), d2 = Math.max(0, Math.min(km - 300, 300)), d3 = Math.max(0, km - 600); return Math.max(120, Math.round((110 + d1 * 10.2 + d2 * 7.8 + d3 * 5.6) / 10) * 10); };
  let SP83 = null; // 特定地方交通線（廃止対象83線）の駅間
  const sp83 = () => { if (SP83) return SP83; SP83 = new Set(); for (const ln of (D().lines || [])) if (['sp1', 'sp2', 'sp3'].includes(ln.cat)) for (const seg of ln.segs || []) for (let i = 0; i + 1 < seg.length; i++) { SP83.add(`${seg[i]}|${seg[i + 1]}`); SP83.add(`${seg[i + 1]}|${seg[i]}`); } return SP83; };
  const yen = (n) => `¥${Math.round(n).toLocaleString('ja-JP')}`;

  let G = null; // いまの鬼ごっこ（null＝していない）

  const K = () => window.JNR_STATION_WALK && window.JNR_STATION_WALK._k;
  const W = () => window.JNR_STATION_WALK;
  const D = () => window.JNR_1981_DATA;
  const A = () => window.JNR_1981_ALL_STATIONS;
  const mod = (m) => ((m % 1440) + 1440) % 1440;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const hubLL = (hub) => { const s = D().stations[hub]; return s ? [s.lat, s.lon] : null; };
  const kmLL = (a, b) => { if (!a || !b) return 0; const k = Math.PI / 180, x = (b[1] - a[1]) * k * Math.cos((a[0] + b[0]) / 2 * k), y = (b[0] - a[0]) * k; return Math.hypot(x, y) * 6371; };
  const dir8 = (a, b) => { const k = Math.PI / 180, x = (b[1] - a[1]) * Math.cos((a[0] + b[0]) / 2 * k), y = b[0] - a[0]; const ang = (Math.atan2(x, y) / k + 360) % 360; return ['北', '北東', '東', '南東', '南', '南西', '西', '北西'][Math.round(ang / 45) % 8]; };

  // ---------- 線路の上の距離（駅から何km） ----------
  // 線路のつながり＋連絡船の航路（駅ウォークの線路グラフに、時刻表にある連絡船の港どうしを足したもの。地図の鬼ごっこと同じく追跡班も船で渡る）
  let ADJ = null;
  const graph = () => { if (ADJ) return ADJ; const base = K().edgeGraph(), lr = window.jnrApp && window.jnrApp.liveRail, rf = lr && lr.routeFinder; if (!rf) return base;
    ADJ = {}; for (const k in base) ADJ[k] = base[k].slice();
    const seen = new Set();
    for (const h in rf.depIndex) for (const e of rf.depIndex[h]) { if (e.tr.type !== 'ferry') continue; const n = e.tr.stops[e.stopIdx + 1]; if (!n || seen.has(`${h}|${n.st}`)) continue; seen.add(`${h}|${n.st}`);
      const a = hubLL(h), b = hubLL(n.st); if (!a || !b) continue; (ADJ[h] = ADJ[h] || []).push({ to: n.st, len: kmLL(a, b) * 1150, ferry: true, key: `ferry:${h}|${n.st}` }); }
    return ADJ; };
  const FERRY_MPM = 34 * 1000 / 60, FERRY_WAIT = 22; // 船は時速34km、港で次の便待ち22分（地図の鬼ごっこと同じ）
  const legMin = (e) => (e.ferry ? e.len / FERRY_MPM + FERRY_WAIT : e.len / G.L.v);
  const reach = (from, maxM) => { // 駅 from から maxM(m) までの各駅への距離
    const adj = graph(), dist = { [from]: 0 }, done = new Set();
    for (let it = 0; it < 4000; it++) { let u = null, best = Infinity; for (const k in dist) if (!done.has(k) && dist[k] < best) { best = dist[k]; u = k; } if (u == null || best > maxM) break; done.add(u);
      for (const e of adj[u] || []) { const nd = best + e.len; if (nd < (dist[e.to] == null ? Infinity : dist[e.to])) dist[e.to] = nd; } }
    return dist; };
  const PL = {};
  const pathOf = (a, b) => { if (a === b) return { len: 0, edges: [] }; const key = `${a}>${b}`; if (key in PL) return PL[key]; const adj = graph(); if (!adj[a] || !adj[b]) return (PL[key] = null);
    const dist = { [a]: 0 }, prev = {}, done = new Set();
    for (let it = 0; it < 1500; it++) { let u = null, best = Infinity; for (const k in dist) if (!done.has(k) && dist[k] < best) { best = dist[k]; u = k; } if (u == null || u === b || best > 900000) break; done.add(u);
      for (const e of adj[u] || []) { const nd = best + e.len; if (nd < (dist[e.to] == null ? Infinity : dist[e.to])) { dist[e.to] = nd; prev[e.to] = { u, e }; } } }
    if (!prev[b]) return (PL[key] = null); const edges = []; let c = b; while (c !== a) { edges.unshift(prev[c].e); c = prev[c].u; }
    return (PL[key] = { len: edges.reduce((x, e) => x + e.len, 0), edges }); };

  // ---------- 鬼の姿（紺のコートに赤い顔とつの。光る目） ----------
  const buildOni = (kind) => {
    const T = K().T, g = new T.Group(), body = new T.Group(); g.add(body); body.scale.setScalar(0.97);
    const face = kind === 1 ? '#2a5bd7' : kind === 2 ? '#3a3a3a' : '#c81e1e';
    const M = (geo, color, x, y, z, par, basic) => { const m = new T.Mesh(geo, basic ? new T.MeshBasicMaterial({ color }) : new T.MeshStandardMaterial({ color, roughness: 0.75, emissive: color === face ? face : '#000000', emissiveIntensity: color === face ? 0.35 : 0 })); m.position.set(x, y, z); m.castShadow = true; (par || body).add(m); return m; };
    const cyl = (a, b, h, s) => new T.CylinderGeometry(a, b, h, s || 10), sph = (r) => new T.SphereGeometry(r, 14, 10);
    const limbs = {};
    for (const s of [-1, 1]) { const hip = new T.Group(); hip.position.set(s * 0.11, 0.9, 0); body.add(hip);
      M(cyl(0.085, 0.075, 0.86), '#1b1b26', 0, -0.43, 0, hip); M(new T.BoxGeometry(0.12, 0.08, 0.27), '#0b0b0b', 0, -0.86, 0.04, hip); limbs[s < 0 ? 'hl' : 'hr'] = hip; }
    M(cyl(0.25, 0.33, 0.8, 14), '#262a36', 0, 1.05, 0).scale.z = 0.75; // 長いコート
    M(cyl(0.27, 0.25, 0.42, 14), '#262a36', 0, 1.5, 0).scale.z = 0.72;
    M(new T.BoxGeometry(0.22, 0.12, 0.05), '#7a1010', 0, 1.62, 0.17); // えり元の赤
    for (const s of [-1, 1]) { const sh = new T.Group(); sh.position.set(s * 0.31, 1.66, 0); body.add(sh);
      M(cyl(0.07, 0.06, 0.64), '#262a36', 0, -0.32, 0, sh); M(sph(0.06), face, 0, -0.68, 0.02, sh); sh.rotation.z = s * 0.12; limbs[s < 0 ? 'sl' : 'sr'] = sh; }
    M(cyl(0.06, 0.07, 0.1), face, 0, 1.75, 0);
    const head = M(sph(0.15), face, 0, 1.92, 0); head.scale.set(0.95, 1.1, 1);
    const hair = M(new T.SphereGeometry(0.16, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), '#0d0d0d', 0, 1.95, -0.01); hair.scale.set(1, 1.05, 1.05);
    for (const s of [-1, 1]) { const h = M(cyl(0.0, 0.04, 0.2, 8), '#efe3b0', s * 0.075, 2.12, 0.03); h.rotation.z = -s * 0.3; }
    for (const s of [-1, 1]) M(sph(0.026), '#ffd84a', s * 0.052, 1.95, 0.135, null, true); // 光る目
    for (const s of [-1, 1]) { const f = M(cyl(0.0, 0.014, 0.05, 6), '#ffffff', s * 0.035, 1.83, 0.14); f.rotation.x = Math.PI; }
    g.userData.limbs = limbs; return g;
  };
  const animOni = (g, ph, moving) => { const l = g.userData.limbs; if (!l) return; const a = moving ? Math.sin(ph) * 0.6 : 0; l.hl.rotation.x = a; l.hr.rotation.x = -a; l.sl.rotation.x = -a * 0.8; l.sr.rotation.x = a * 0.8; };

  // ---------- 音 ----------
  const heart = (vol) => { const k = K(); k.beep(58, 0.16, 'sine', 0.22 * vol); k.beep(52, 0.18, 'sine', 0.18 * vol, 0.2); };
  const sting = () => { const k = K(); [233, 220, 207, 196].forEach((f, i) => k.beep(f, 0.5, 'sawtooth', 0.05, i * 0.09)); k.noise(0.6, 0.25, 600); };

  // ---------- 画面 ----------
  const css = `
  #stWalk .oni-hud{position:absolute;left:8px;top:124px;width:min(270px,46vw);background:rgba(40,6,6,.82);border:1.5px solid #ef4444;border-radius:9px;padding:6px 8px;font-size:11.5px;line-height:1.5;pointer-events:none;z-index:2}
  #stWalk .oni-hud b{color:#fca5a5}
  #stWalk .oni-hud .g{color:#fde68a;font-weight:800}
  #stWalk .oni-hud .w{color:#fecaca;font-weight:800;animation:swb 1s infinite}
  #stWalk.oni-on .sw-deps{width:min(300px,48vw)}
  #stWalk .oni-act{position:absolute;left:50%;bottom:226px;transform:translateX(-50%);display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:92vw}
  #stWalk .oni-act button{background:#ef4444;color:#fff;border:0;border-radius:10px;padding:11px 15px;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45)}
  #stWalk .oni-act button.on{background:#e7e2d3;color:#111827}
  #stWalk .oni-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 45%,rgba(160,0,0,.75) 100%);opacity:0;transition:opacity .25s}
  #stWalk .oni-news{position:absolute;left:-4%;right:-4%;bottom:-6%;height:62%;pointer-events:none;transform:rotate(-2deg);background:#e9e4d4 repeating-linear-gradient(0deg,rgba(40,40,40,.0) 0 7px,rgba(40,40,40,.28) 7px 9px);box-shadow:0 -6px 30px rgba(0,0,0,.6);font-family:"Hiragino Mincho ProN","Yu Mincho",serif;color:#1f1f1f;overflow:hidden}
  #stWalk .oni-news div{position:absolute;top:10px;left:8%;right:8%;font-size:clamp(18px,4vw,34px);font-weight:900;letter-spacing:.06em;border-bottom:3px double #333;padding-bottom:4px}
  #stWalk .oni-news small{position:absolute;top:calc(clamp(18px,4vw,34px) + 26px);left:8%;font-size:12px;font-weight:700}
  #oniPick,#oniEnd{position:fixed;inset:0;z-index:9700;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,"Hiragino Sans","Yu Gothic",sans-serif}
  #oniPick .box,#oniEnd .box{background:#1c1212;color:#f8fafc;border:2px solid #ef4444;border-radius:14px;padding:16px;width:min(460px,94vw);max-height:90vh;overflow:auto;display:flex;flex-direction:column;gap:8px}
  #oniPick h3,#oniEnd h3{margin:0;font-size:19px}
  #oniPick p,#oniEnd p{margin:0;font-size:13px;line-height:1.6;color:#e5e7eb}
  #oniPick button,#oniEnd button{border:0;border-radius:10px;padding:11px 12px;font-size:15px;font-weight:800;cursor:pointer;text-align:left;background:#fef2f2;color:#111827}
  #oniPick button small,#oniEnd button small{display:block;font-weight:500;font-size:12px;color:#57534e}
  #oniPick button.sub,#oniEnd button.sub{background:#44403c;color:#fff;text-align:center}
  #oniPick .row{display:flex;gap:6px;flex-wrap:wrap}
  #oniPick .row button{flex:1 1 30%;text-align:center;padding:8px 6px;font-size:14px}
  #oniEnd .big{font-size:30px;font-weight:900;text-align:center}
  #oniFab{position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:900;display:none;padding:10px 20px;border-radius:999px;border:0;background:#dc2626;color:#fff;font-size:15px;font-weight:800;box-shadow:0 6px 18px rgba(0,0,0,.45);cursor:pointer;max-width:92vw;white-space:nowrap}
  `;
  const addCss = () => { if (document.getElementById('oniCss')) return; const s = document.createElement('style'); s.id = 'oniCss'; s.textContent = css; document.head.appendChild(s); };

  // ---------- はじめる ----------
  const hubOfIdx = (idx) => { const r = A().all[idx]; if (!r) return null; if (r[5] === -1) return r[4];
    const lr = window.jnrApp && window.jnrApp.liveRail, m = lr && lr.minorMetaByIdx && lr.minorMetaByIdx[idx]; if (!m) return null;
    const p = [r[1], r[2]]; return kmLL(p, hubLL(m.u)) <= kmLL(p, hubLL(m.v)) ? m.u : m.v; };

  const chooseGoal = (hub) => {
    const dist = reach(hub, 90000), k = K(); let cand = [];
    for (const [lo, hi] of [[25000, 70000], [15000, 90000], [6000, 90000]]) {
      cand = Object.keys(dist).filter((h) => dist[h] >= lo && dist[h] <= hi).map((h) => ({ h, i: k.hubIndex(h) })).filter((o) => o.i >= 0);
      cand.forEach((o) => { o.n = k.departuresAt(o.i).length; }); cand = cand.filter((o) => o.n >= 20); if (cand.length) break; }
    if (!cand.length) return null;
    cand.sort((a, b) => b.n - a.n); return pick(cand.slice(0, 4)).h; }; // 列車の多い駅をゴールに
  // 地図の鬼ごっこと同じ置き方：1号はスタート駅、2・3号は110〜360km先の主要駅
  const hunterBases = (startHub, count) => { const s = D().stations[startHub]; if (count <= 1 || !s) return [];
    const c = Object.keys(D().stations).filter((k) => k !== startHub && D().stations[k].major).map((k) => { const t = D().stations[k]; return { k, d: Math.hypot((t.lat - s.lat) * 111, (t.lon - s.lon) * 89) }; })
      .filter((x) => x.d >= 110 && x.d <= 360).sort((a, b) => a.d - b.d);
    return [(c[0] || { k: '名古屋' }).k, (c[Math.min(c.length - 1, 2)] || { k: '広島' }).k]; };
  const openPicker = (stIdx, clock) => {
    addCss(); closeEnd();
    const old = document.getElementById('oniPick'); if (old) old.remove();
    const k = K(), el = k.el, box = el('div', { id: 'oniPick' }), RR = RULES();
    const name = stIdx != null && A().all[stIdx] ? A().all[stIdx][0] : null, hub = stIdx != null ? hubOfIdx(stIdx) : null;
    const from = hub ? k.stationLabel(hub) : null;
    const stg = (st, kind) => `<button data-stage="${st.id}"><b>${k.esc(st.title)}</b><small>${k.esc(st.diff)}・${kind === 'c' ? `${k.esc(st.startHub)} → ${st.checkpoints.map(k.esc).join('・')} → ${k.esc(st.goalHub)}` : `${k.esc(st.startHub)}から ${st.durationMin / 60}時間`}・鬼${st.hunters}部隊・待機${st.headStartMin}分・予算${yen(st.budget)}</small></button>`;
    box.innerHTML = `<div class="box"><h3>👹 3D鬼ごっこ（駅ウォーク）</h3>
      <p>ルールは地図の『逃走鬼ごっこ』と同じです。<b>鈍行は隠密、急行・特急・寝台は位置バレ</b>（追跡班が先回り）。<b>90分ごとの定時エリア通報</b>、特定地方交通線や盲腸線の終点で<b>秘境シールド</b>、10大ターミナルに10分いると<b>公安官の検問</b>。運賃と料金を払い、お金が尽きたら負け。<br>
      3Dでは：ホームに着いたら追跡班が待っていることも／乗りこまれたら席で<b>🗞新聞で顔をかくす</b>か<b>となりの車両へ</b>／駅では<b>あなたの歩いた道をたどって</b>追ってくる。目の前まで来たら確保。</p>
      <p style="color:#fde68a">🅰️ チェックポイント脱出</p>${(RR.CHECKPOINT_STAGES || []).map((x) => stg(x, 'c')).join('')}
      <p style="color:#fde68a">🅱️ 時間サバイバル</p>${(RR.SURVIVAL_STAGES || []).map((x) => stg(x, 's')).join('')}
      ${from ? `<p style="color:#fde68a">🆓 フリー</p><button data-free="1"><b>${k.esc(from)}駅から、近くのゴールへ</b><small>${name && name !== from ? `${k.esc(name)}駅のいちばん近い大きな駅から・` : ''}鬼2部隊・待機35分・予算${yen(6000)}</small></button>` : '<p style="font-size:11.5px">地図で駅をタップして「👹 ここから3D鬼ごっこ」で、その駅からのフリーも遊べます。</p>'}
      <button class="sub" data-x="1">やめる</button></div>`;
    document.body.appendChild(box);
    const all = [...(RR.CHECKPOINT_STAGES || []).map((x) => Object.assign({ rule: 'checkpoint' }, x)), ...(RR.SURVIVAL_STAGES || []).map((x) => Object.assign({ rule: 'survival' }, x))];
    box.querySelectorAll('[data-stage]').forEach((b) => b.addEventListener('click', () => { const st = all.find((x) => x.id === b.dataset.stage); if (!st) return; box.remove(); begin(st, null); }));
    const fb = box.querySelector('[data-free]'); if (fb) fb.addEventListener('click', () => { const goal = chooseGoal(hub); if (!goal) { fb.textContent = 'この駅のまわりではゴールが見つかりませんでした'; return; } box.remove();
      begin({ id: `free_${hub}`, rule: 'checkpoint', title: `🆓 ${from}駅から${k.stationLabel(goal)}駅へ`, startHub: hub, checkpoints: [], goalHub: goal, hunters: 2, headStartMin: 35, budget: 6000 }, clock); });
    box.querySelector('[data-x]').addEventListener('click', () => box.remove());
  };

  const begin = (cfg, clock) => {
    const k = K(), w = W(); if (!k || !w || !cfg) return;
    const hub = cfg.startHub, idx = k.hubIndex(hub); if (idx < 0) { alert(`${hub}駅に入れませんでした`); return; }
    let ck = clock != null ? mod(clock) : 8 * 60; if (ck >= 23 * 60 || ck < 5.5 * 60) ck = 8 * 60; // 地図の鬼ごっこと同じ朝8時から（深夜は列車がないので朝に）
    const n = cfg.hunters || 2, starts = [hub, ...hunterBases(hub, n)].slice(0, n);
    G = { cfg, rule: cfg.rule || 'checkpoint', goal: cfg.rule === 'survival' ? null : cfg.goalHub, cps: (cfg.checkpoints || []).slice(), got: new Set(), endT: cfg.durationMin || null,
      L: Object.assign({ v: hunterV(n), label: cfg.diff || 'フリー' }, P3D),
      onis: starts.map((h, i) => ({ id: i, name: ONI_NAMES[i], role: ROLES[i] || 'flank', hub: h, prev: null, leg: null, queue: [], state: 'idle', wait: null })),
      t: 0, lastClock: null, release: cfg.headStartMin || 35, player: { mode: 'station', hub }, trail: [], foot: null, car: null, plat: null, pendingFoot: null,
      lastKnown: hub, nextPing: 90, shield: 0, hideouts: new Set(), megaIdle: 0, megaHub: null,
      money: cfg.budget || 6000, budget: cfg.budget || 6000, km: 0, spentBase: 0, spentSur: 0, bonus: 0,
      radarT: -99, radar: [], stats: { stations: [k.stationLabel(hub)], rides: 0, hides: 0, escapes: 0 }, transit: false, ended: false, hide: false, beatT: 0, replanT: 0 };
    w.start(idx, { clock: ck });
    const what = G.rule === 'survival' ? `<b>${hm2(ck + G.endT)}まで逃げきれ</b>（${G.endT / 60}時間）` : G.cps.length ? `🚩 <b>${G.cps.map(k.esc).join('・')}</b> を通って <b>${k.esc(k.stationLabel(G.goal))}駅</b>へ` : `ゴールは <b>${k.esc(k.stationLabel(G.goal))}駅</b>（${dir8(hubLL(hub), hubLL(G.goal))}へ約${Math.round(kmLL(hubLL(hub), hubLL(G.goal)))}km）`;
    setTimeout(() => { if (G && w.open) { w._toast(`👹 ${k.esc(cfg.title)}<br>${what}<br>追跡班${n}部隊は${G.release}分後に出動。鈍行なら隠密、急行・特急は位置バレ`, 6500); sting(); } }, 500);
  };
  const hm2 = (m) => K().hm(mod(m));

  // ---------- 鬼の動き（線路の上・時刻どおり） ----------
  const onTrainStops = () => { const w = W(), c = w.cine, R = c && c.R, d = w.state && w.state.pick; if (!R || !d) return null; return { tr: d.tr, j: R.j, R, S: R.seq || d.tr.stops }; }; // R.seq は途中の小駅（'#m'+番号）にも止まる並び
  const isMinor = (st) => typeof st === 'string' && st.startsWith('#m');
  const llOf = (st) => { if (isMinor(st)) { const r = A().all[+st.slice(2)]; return r ? [r[1], r[2]] : null; } return hubLL(st); };
  const hubOfSt = (st) => (isMinor(st) ? hubOfIdx(+st.slice(2)) : st); // 小駅はいちばん近い主な駅に読みかえる（追跡班は主な駅の間を動く）
  const spotted = () => G.player.mode === 'train' && G.player.tr && !stealthy(G.player.tr);
  const ferryF = () => { const P = G.player, since = K().ahead(W().clock, P.dep); if (since > 720) return 0; return Math.max(0, Math.min(1, since / Math.max(1, K().ahead(P.arr, P.dep)))); };
  const hereHub = () => { if (G.player.mode === 'ferry') return ferryF() < 0.5 ? G.player.from : G.player.to; const T = onTrainStops(); return T && T.R.stop ? hubOfSt(T.R.stop.st) : G.player.hub; };
  const reveal = (msg) => { G.lastKnown = hereHub() || G.lastKnown; replanAll(); if (msg) { W()._toast(msg, 3800); if (K()) K().beep(880, 0.12, 'square', 0.05); } };
  const roam = (o, base) => { const adj = (graph()[base] || []); if (!adj.length) return []; const nb = adj.filter((e) => e.to !== o.prev); const pool = nb.length ? nb : adj; return [pool[Math.floor(Math.random() * pool.length)]]; };
  // 追跡班の行き先：地図の鬼ごっこ（_chooseNextHunterLeg）と同じ考え方
  //  位置バレ中 → 列車の先の駅へ先回り（間に合う駅で待ちぶせ）／隠密中 → 最後に通報された駅へ。着いたら（または待ちぶせ役は）残りのチェックポイントかゴールを張る
  const plan = (o) => {
    if (!G || o.state === 'foot' || o.state === 'car' || o.state === 'plat' || o.state === 'ride' || o.state === 'ferry') return;
    if (G.t < G.release) return;
    const w = W(), base = o.leg ? o.leg.to : o.hub, baseT = o.leg ? o.leg.t1 : G.t, P = G.player;
    let target = null; o.wait = null;
    if (spotted()) {
      const T = onTrainStops(), S = T ? T.S : P.tr.stops, j0 = T ? T.j : P.j; let last = null;
      for (let j = Math.max(0, j0), n = 0; j < S.length && n < 7; j++) {
        const st = S[j]; if (isMinor(st.st)) continue; n++; // 待ちぶせは主な駅で（小駅は通りすぎる）
        let ah = K().ahead(mod(st.arr), w.clock); if (ah > 1000) { if (T && st === T.R.stop && T.R.mode !== 'stopped') ah = 0; else continue; } if (ah > 300) break; const arrT = G.t + ah; last = st.st; // 早送りで時刻をすぎても、列車がまだ着いていなければ、いま着く駅として待つ
        const p = pathOf(base, st.st); if (!p) continue;
        const eta = baseT + p.len / G.L.v; if (eta <= arrT - 0.4 || base === st.st) { target = st.st; o.wait = { hub: st.st, until: G.t + arrT + 3 }; break; } }
      if (!target) target = last;
    } else {
      target = G.lastKnown;
      if (base === G.lastKnown || o.role === 'ambush') { const rem = G.cps.filter((c) => !G.got.has(c)); if (rem.length) target = rem[o.id % rem.length]; else if (G.goal) target = G.goal; }
    }
    if (!target || target === base) { if (o.wait) { o.queue = []; o.target = base; return; } o.queue = roam(o, base); o.target = o.queue[0] ? o.queue[0].to : base; return; }
    const p = pathOf(base, target); o.queue = p ? p.edges.slice() : roam(o, base); o.target = target;
  };
  const replanAll = () => { if (G) G.onis.forEach(plan); };
  const canMeet = (o) => { const w = W(); return !w.cine && !G.foot && G.player.mode === 'station' && o.hub === G.player.hub && !(G.cool > G.t) && G.t >= G.release; };
  const stepOnis = () => {
    for (const o of G.onis) {
      if (o.state === 'foot' || o.state === 'car' || o.state === 'plat' || o.state === 'ferry') continue;
      if (G.t < G.release) continue;
      if (o.leg && G.t >= o.leg.t1) { o.prev = o.leg.from; o.hub = o.leg.to; o.leg = null; if (o.state === 'ride') o.state = 'idle';
        if (canMeet(o)) { spawnFoot(o, 'behind'); continue; }
        plan(o); }
      if (!o.leg && o.queue.length && !(o.wait && o.wait.hub === o.hub)) { const e = o.queue.shift(); o.leg = { from: o.hub, to: e.to, t0: G.t, t1: G.t + legMin(e), ferry: !!e.ferry }; }
    }
  };
  const oniLL = (o) => { if (!o.leg) return hubLL(o.hub); const a = hubLL(o.leg.from), b = hubLL(o.leg.to); if (!a || !b) return a || b; const f = Math.max(0, Math.min(1, (G.t - o.leg.t0) / Math.max(0.01, o.leg.t1 - o.leg.t0))); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const playerLL = () => { const w = W(), T = onTrainStops(); if (G.player.mode === 'ferry') { const a = hubLL(G.player.from), b = hubLL(G.player.to), f = ferryF(); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; } if (T && T.R.stop) { const S = T.S, prev = S[T.j - 1], nx = S[T.j]; if (T.R.mode === 'stopped' || !prev) return llOf(nx.st);
      const a = llOf(prev.st), b = llOf(nx.st); if (!a || !b) return a || b || hubLL(G.player.hub); const t0 = mod(prev.dep), t1 = mod(nx.arr), tot = K().ahead(t1, t0) || 1, f = Math.max(0, Math.min(1, K().ahead(w.clock, t0) / tot)); if (f > 0.999 && K().ahead(w.clock, t0) > 600) return a; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
    return hubLL(G.player.hub); };

  // ---------- 駅で追ってくる鬼（あなたの歩いた道をたどる） ----------
  const spawnFoot = (o, mode) => {
    const w = W(), p = w.pos, k = K(); if (G.foot) return false;
    const g = buildOni(o.id); let x = p.x, z = p.z, h = p.h, ki = 0;
    if (mode === 'platform') { const L = w.ctx.L, P = L.platforms.find((q) => p.z > q.z0 && p.z < q.z1) || L.platforms[0]; const half = P ? P.len / 2 - 3 : 30; x = Math.max(-half, Math.min(half, p.x + (p.x < 0 ? 1 : -1) * 10)); G.trail = [{ x, z, h }, { x: p.x, z: p.z, h: p.h }]; ki = 0; }
    else { const tr = G.trail; if (tr.length >= 6) { ki = Math.max(0, tr.length - 1 - 45); ({ x, z, h } = tr[ki]); } else { x = p.x + 14; z = p.z; h = p.h; G.trail = [{ x, z, h }, { x: p.x, z: p.z, h: p.h }]; ki = 0; } }
    g.position.set(x, h, z); w.scene.add(g); o.state = 'foot';
    G.foot = { o, g, k: ki, x, z, h, ph: 0, grace: 1.2 };
    sting(); w._toast(mode === 'platform' ? `😱 ${k.esc(o.name)}がホームに！ 走れ！` : `😱 ${k.esc(o.name)}が${k.esc(w.ctx.name)}駅に着いた！ 後ろから追ってくる…列車に乗って振り切れ`, 3600);
    return true;
  };
  const dropFoot = (stay) => { const f = G.foot; if (!f) return; if (!stay) { f.g.parent && f.g.parent.remove(f.g); }
    f.o.state = 'idle'; f.o.hub = G.player.hub || f.o.hub; f.o.leg = null; f.o.queue = []; G.cool = G.t + 1.5; G.foot = null; };
  const stepFoot = (dt) => {
    const f = G.foot, w = W(), p = w.pos; if (!f) return;
    if (w.cine) { animOni(f.g, 0, false); return; } // 乗りこんだあとはホームで見送る
    if (f.grace > 0) { f.grace -= dt; f.g.lookAt(p.x, f.h, p.z); return; }
    const tr = G.trail; let tx, tz, th;
    const dd = Math.hypot(p.x - f.x, p.z - f.z);
    if (dd < 3 && Math.abs(p.h - f.h) < 0.3) { tx = p.x; tz = p.z; th = p.h; } else if (f.k < tr.length) { ({ x: tx, z: tz, h: th } = tr[f.k]); } else { tx = p.x; tz = p.z; th = p.h; }
    const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz), sp = G.L.foot;
    if (d < 0.3 && f.k < tr.length) f.k++;
    else if (d > 0.01) { const m = Math.min(d, sp * dt); f.x += dx / d * m; f.z += dz / d * m; f.h += (th - f.h) * Math.min(1, m / Math.max(0.3, d)); }
    f.ph += dt * 9; f.g.position.set(f.x, f.h + Math.abs(Math.sin(f.ph)) * 0.03, f.z); f.g.rotation.y = Math.atan2(dx, dz); animOni(f.g, f.ph, true);
    const dist = Math.hypot(p.x - f.x, p.z - f.z);
    G.near = Math.min(G.near, dist);
    if (dist < 1.0 && Math.abs(p.h - f.h) < 0.6) caught(`${w.ctx.name}駅で`);
  };

  // ---------- ホームで待ちぶせ（列車が着く前に姿が見える） ----------
  const onBrake = (R) => {
    const w = W(), k = K(), hub = R.stop.st;
    const o = G.onis.find((q) => q.state === 'idle' && !q.leg && q.hub === hub && G.t >= G.release);
    if (!o) return;
    const T = k.T, g = buildOni(o.id), off = (Math.random() < 0.5 ? -1 : 1) * rnd(6, 10); // あなたの窓から少しはなれたところ。ドアが開くと窓の前まで来る
    w.rw.add(g); o.state = 'plat';
    G.plat = { o, g, off, R, ph: 0, lx: w.cine.lx };
    placePlat(); void T;
    setTimeout(() => { if (G && G.plat && W().open) { sting(); W()._toast(`😱 ${k.esc(k.stationLabel(hub))}のホームに…${k.esc(o.name)}が待っている！<br>降りる？ 乗ったままやり過ごす？`, 4800); } }, 1800);
  };
  const placePlat = (face) => { const P = G.plat, R = P.R; if (!R.arriveX) return; const u = R.arriveX + P.lx + P.off, f = R.F(u), lz = R.view * 2.6;
    P.g.position.set(f.x + lz * Math.sin(f.phi), 0, f.z + lz * Math.cos(f.phi)); P.g.rotation.y = f.phi + (face != null ? face : (R.view > 0 ? Math.PI : 0)); };
  const stepPlat = (dt) => { const P = G.plat; if (!P) return; const R = P.R;
    if (R.mode === 'stopped' && Math.abs(P.off) > 0.4) { const s = Math.sign(P.off); P.off -= s * Math.min(Math.abs(P.off) - 0.4, 1.2 * dt); P.ph += dt * 7; animOni(P.g, P.ph, true); placePlat(s > 0 ? -Math.PI / 2 : Math.PI / 2); }
    else { animOni(P.g, 0, false); if (R.mode === 'stopped') placePlat(); }
    const d = Math.abs(P.off); G.near = Math.min(G.near, d + 3); };

  // ---------- 車内を探しに来る鬼 ----------
  const startCar = (o, fromG, dirToward) => {
    const w = W(), c = w.cine; if (!c || !c.I) return;
    const g = buildOni(o.id); c.I.g.add(g); o.state = 'car';
    const cars = w.train ? w.train.cars : 1, my = c.carX + c.lx;
    const dir = dirToward ? Math.sign(my - fromG) || 1 : (Math.random() < 0.6 ? Math.sign(my - fromG) || 1 : -(Math.sign(my - fromG) || 1));
    G.car = { o, g, pos: fromG, dir, ends: 0, ph: 0, pause: 0, rolled: false, cars, minG: -9.3, maxG: (cars - 1) * K().CAR_LEN + 9.3 };
    G.hide = false; sting();
    w._toast(`👹 ${K().esc(o.name)}が乗ってきた！ 車内を1両ずつ探している…<br>席で「🗞 新聞で顔をかくす」か、となりの車両へ逃げろ`, 4800);
  };
  const carTrack = () => { const c = W().cine; return c ? c.carX + c.lx : 0; };
  const endCar = (msg) => { const C = G.car; if (!C) return; C.g.parent && C.g.parent.remove(C.g); const w = W(), T = onTrainStops();
    C.o.state = 'ride'; C.o.leg = T && T.R.stop ? { from: C.o.hub, to: hubOfSt(T.R.stop.st), t0: G.t, t1: G.t + K().ahead(mod(T.R.stop.arr), w.clock) + 0.1 } : null; C.o.queue = [];
    if (!C.o.leg) C.o.state = 'idle';
    G.car = null; G.hide = false; if (msg) w._toast(msg, 3600); };
  const stepCar = (dt) => {
    const C = G.car, w = W(), c = w.cine; if (!C || !c) return;
    const me = carTrack(), seated = c.stage === 'seated';
    if (C.pause > 0) { C.pause -= dt; animOni(C.g, 0, false);
      if (C.pause <= 0) { const ok = seated && (G.hide ? Math.random() < G.L.hide + (rushNow() ? 0.08 : 0) : Math.random() < 0.25);
        if (!ok) { caught(`${w.state.pick ? `${w.state.pick.tr.dest}行の車内で` : '車内で'}`); return; }
        G.stats.hides++; C.rolled = true; w._toast(G.hide ? '😮‍💨 …鬼は気づかずに通りすぎた' : '😮‍💨 …鬼は気づかなかった！', 2600); } }
    else {
      C.pos += C.dir * G.L.car * dt; C.ph += dt * 6; animOni(C.g, C.ph, true);
      if (C.pos > C.maxG || C.pos < C.minG) { C.pos = Math.max(C.minG, Math.min(C.maxG, C.pos)); C.dir *= -1; C.ends++; C.rolled = false;
        if (C.ends >= 2) { endCar(`😮‍💨 ${C.o.name}は探すのをあきらめ、別の車両へ去った。次の駅で降りるつもりらしい`); return; } }
      const gap = (me - C.pos) * C.dir; // 前方にいれば＋
      if (!C.rolled && gap > 0 && gap < (seated ? 1.2 : 0.9)) { if (seated) { C.pause = 1.6; heart(1.4); } else { caught('車内で'); return; } }
      if (C.rolled && gap < -1.5) C.rolled = 'past';
      if (C.rolled === 'past' && gap > 0 && gap < 0.9 && !seated) { caught('車内で'); return; }
    }
    const lx = C.pos - c.carX, az = c.I.aisle || 0; C.g.visible = Math.abs(lx) < 10.2; C.g.position.set(lx, 0.15, az + (Math.abs(lx) < 10.2 && C.pause > 0 ? 0.15 * Math.sign(c.seat ? c.seat.z - az : 1) : 0));
    C.g.rotation.y = C.pause > 0 ? (c.seat && c.seat.z > az ? 0 : Math.PI) : (C.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    G.near = Math.min(G.near, Math.abs(me - C.pos));
  };
  const rushNow = () => { const h = (W().clock / 60) % 24; return (h >= 7 && h < 9.5) || (h >= 17 && h < 19.5); };
  const moveCar = (sg) => { // となりの車両へ
    const w = W(), c = w.cine, t = w.train; if (!c || !c.R || !t || !t.carsG) return;
    const k = Math.round(c.carX / K().CAR_LEN) + sg; if (k < 0 || k >= t.carsG.length) return;
    t.carsG[k].add(c.I.g); c.carX = k * K().CAR_LEN; c.lx = -sg * 9.0; c.lz = c.I.aisle || 0;
    if (G.car) { if (G.car.g.parent !== c.I.g) c.I.g.add(G.car.g); }
    const f = w.root.querySelector('.sw-fade'); f.innerHTML = `<div>🚪 ${k + 1}号車へ</div>`; f.classList.remove('hidden'); setTimeout(() => f.classList.add('hidden'), 350);
    K().noise(0.5, 0.3, 900);
  };

  // ---------- つかまった／勝った ----------
  const closeEnd = () => { const e = document.getElementById('oniEnd'); if (e) e.remove(); };
  const finish = (win, where, why) => {
    if (!G || G.ended) return; G.ended = true; const k = K(), w = W(), st = G.stats, g = G;
    const mins = Math.round(G.t); addCss();
    const box = k.el('div', { id: 'oniEnd' });
    const winTxt = g.rule === 'survival' ? `${hm2((g.startClock || 480) + g.endT)}まで逃げきった！` : `${k.esc(k.stationLabel(g.goal))}駅へ脱出成功！`;
    const loseTxt = why === 'bankrupt' ? '所持金が尽きて、逃走を続けられなくなりました。' : `${k.esc(where || '')}${k.esc((g.foot || g.car || {}).o ? (g.foot || g.car).o.name : '追跡班')}に確保されました。`;
    box.innerHTML = `<div class="box"><div class="big">${win ? '🏁 逃げきった！' : why === 'bankrupt' ? '💸 破産…' : '👹 確保された！'}</div>
      <p style="text-align:center">${k.esc(g.cfg.title)}<br>${win ? winTxt : loseTxt}</p>
      <p>⏱ 逃げた時間 ${Math.floor(mins / 60)}時間${mins % 60}分　🚃 乗った列車 ${st.rides}本　🗞 やり過ごし ${st.hides}回　🏃 振り切り ${st.escapes}回<br>💴 運賃 ${yen(g.spentBase)}・料金 ${yen(g.spentSur)}・残り ${yen(g.money)}（${Math.round(g.km)}km）${g.cps.length ? `<br>🚩 チェックポイント ${g.got.size}/${g.cps.length}` : ''}<br>🚉 ${st.stations.map(k.esc).join(' → ')}</p>
      <button data-a="again">👹 もう一度（同じステージ）</button>
      <button data-a="pick">別のステージで</button>
      <button class="sub" data-a="map">地図にもどる</button></div>`;
    document.body.appendChild(box);
    box.querySelector('[data-a=again]').addEventListener('click', () => { closeEnd(); G = null; if (w.open) w.close(); begin(g.cfg, g.cfg.id.startsWith('free') ? g.startClock : null); });
    box.querySelector('[data-a=pick]').addEventListener('click', () => { closeEnd(); G = null; if (w.open) w.close(); openPicker(null, null); });
    box.querySelector('[data-a=map]').addEventListener('click', () => { closeEnd(); G = null; if (w.open) w.close(); });
    if (win) { [523, 659, 784, 1047].forEach((f, i) => k.beep(f, 0.3, 'square', 0.05, i * 0.13)); } else { sting(); k.beep(110, 1.2, 'sawtooth', 0.08, 0.3); }
  };
  const caught = (where) => finish(false, where);

  // ---------- 画面の鬼レーダーとボタン ----------
  const hud = () => {
    const w = W(), k = K(); if (!w.open || !w.root) return;
    let h = w.root.querySelector('.oni-hud');
    if (!h) { w.root.classList.add('oni-on'); h = k.el('div', { className: 'oni-hud' }); w.root.appendChild(h);
      w.root.appendChild(k.el('div', { className: 'oni-vig' })); const a = k.el('div', { className: 'oni-act' }); w.root.appendChild(a);
      a.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); act(b.dataset.o); }); }
    h.innerHTML = hudHTML();
    hudButtons(w);
  };
  const hudHTML = () => {
    const k = K(), me = playerLL();
    if (G.t - G.radarT >= 2 || !G.radar.length) { G.radarT = G.t; G.radar = G.onis.map((o) => ({ o, ll: oniLL(o), at: o.leg ? `${k.stationLabel(o.leg.from)}→${k.stationLabel(o.leg.to)}` : k.stationLabel(o.hub), ride: o.state === 'ride' })); }
    const left = G.release - G.t;
    const lines = G.radar.map((r) => { const o = r.o, km = kmLL(me, r.ll);
      const st = o.state === 'foot' ? '<span class="w">この駅であなたを追っている！</span>' : o.state === 'car' ? '<span class="w">この列車の中！</span>' : o.state === 'plat' ? '<span class="w">ホームで待っている！</span>'
        : o.state === 'ferry' ? '<span class="w">同じ船に乗っている！</span>'
        : left > 0 ? `${k.esc(r.at)}で待機` : `${k.esc(r.at)}${r.ride ? '（列車で）' : ''}　${km < 1 ? '1km以内' : `約${Math.round(km)}km`}`;
      return `<div><b>🚔 ${o.name}</b>　${st}</div>`; }).join('');
    // 目標
    let obj = '';
    if (G.rule === 'survival') { const r = Math.max(0, G.endT - G.t); obj = `⏱ ${hm2((G.startClock || 480) + G.endT)}まで逃げきれ（あと${Math.floor(r / 60)}時間${Math.floor(r % 60)}分）`; }
    else { const rem = G.cps.filter((c) => !G.got.has(c)), next = rem[0] || G.goal, ll = hubLL(next), gk = kmLL(me, ll);
      obj = `${G.cps.length ? `🚩 ${G.cps.map((c) => (G.got.has(c) ? `<s>${k.esc(k.stationLabel(c))}</s>✓` : k.esc(k.stationLabel(c)))).join('・')} → ` : ''}🏁 ${k.esc(k.stationLabel(G.goal))}<br>　次は${k.esc(k.stationLabel(next))}駅：${gk < 0.5 ? 'ここ！' : `${dir8(me, ll)}へ約${Math.max(1, Math.round(gk))}km`}`; }
    const T = onTrainStops(), rate = T ? RATE(T.tr) : null;
    const hide = G.player.mode === 'ferry' ? '⛴ 連絡船の上（海の上は安全地帯）' : G.player.mode === 'train' && rate ? (rate.stealth ? `🕶 隠密中（${k.esc(rate.label)}）` : `<span class="w">⚠ 位置バレ中（${k.esc(rate.label)}）</span>`) : '🚉 駅で潜伏中';
    const mega = G.megaHub && G.t >= G.release ? `<div>👮 公安官巡回中：検問まで あと${Math.max(0, Math.ceil(10 - G.megaIdle))}分</div>` : '';
    return `<div class="g">${obj}</div>
      <div>💴 ${yen(G.money)}　${hide}${G.shield ? '　🏔️シールド' : ''}</div>
      <div>📡 次の定時エリア通報まで ${Math.max(0, Math.ceil(G.nextPing - G.t))}分${G.lastKnown ? `（最後に知られた駅：${k.esc(k.stationLabel(G.lastKnown))}）` : ''}</div>${mega}
      ${left > 0 ? `<div>⏳ 追跡班の出動まで あと${Math.ceil(left)}分</div>` : ''}${lines}<div style="opacity:.7;font-size:10.5px">追跡班レーダー（2分ごと）</div>`;
  };
  const hudButtons = (w) => {
    const k = K();
    // ボタン
    const a = w.root.querySelector('.oni-act'), c = w.cine; let html = '';
    if (G.car && c && c.stage === 'seated') html += `<button data-o="hide" class="${G.hide ? 'on' : ''}">${G.hide ? '🗞 新聞をおろす' : '🗞 新聞で顔をかくす'}</button>`;
    if (c && c.R && c.stage === 'walk' && w.train && w.train.carsG) { const kk = Math.round(c.carX / K().CAR_LEN);
      if (c.lx > 8.6 && kk + 1 < w.train.carsG.length) html += '<button data-o="next">🚪 となりの車両へ →</button>';
      if (c.lx < -8.6 && kk > 0) html += '<button data-o="prev">← 🚪 となりの車両へ</button>'; }
    if (a.dataset.h !== html) { a.dataset.h = html; a.innerHTML = html; }
    // 新聞
    let n = w.root.querySelector('.oni-news'); const showN = G.hide && G.car && c && c.stage === 'seated';
    if (showN && !n) { n = k.el('div', { className: 'oni-news' }, '<div>國鐵、来春のダイヤ改正へ</div><small>昭和五十六年　夕刊　…（新聞で顔をかくしている）</small>'); w.root.insertBefore(n, w.root.querySelector('.sw-top')); }
    if (!showN && n) n.remove();
    if (!showN) G.hide = false;
    const v = w.root.querySelector('.oni-vig'); if (v) v.style.opacity = G.near < 25 ? String(Math.min(0.95, (25 - G.near) / 22)) : '0';
  };
  const act = (a) => { const w = W(), c = w.cine; if (!G) return;
    if (a === 'hide') { G.hide = !G.hide; if (G.hide) w.pitch = -0.35; }
    else if (a === 'next') moveCar(1); else if (a === 'prev') moveCar(-1);
    hud(); void c; };

  // ---------- 毎コマ ----------
  const tick = (w, dt) => {
    if (!G || G.ended) return;
    const k = K();
    if (G.lastClock == null) G.lastClock = w.clock;
    const d = k.ahead(w.clock, G.lastClock); if (d < 720) G.t += d; G.lastClock = w.clock;
    G.near = 999;
    // 歩いた道
    if (!w.cine) { const p = w.pos, tr = G.trail, l = tr[tr.length - 1]; if (!l || Math.hypot(p.x - l.x, p.z - l.z) > 0.6 || Math.abs(p.h - l.h) > 0.4) { tr.push({ x: p.x, z: p.z, h: p.h }); if (tr.length > 3000) { tr.splice(0, 500); if (G.foot) G.foot.k = Math.max(0, G.foot.k - 500); } } }
    stepOnis();
    G.replanT += dt; if (G.replanT > 4) { G.replanT = 0; G.onis.forEach((o) => { if (!o.leg && !o.queue.length) plan(o); }); }
    if (G.t >= G.release && !G.released) { G.released = true; replanAll(); w._toast(`🚔 待機終了！ 追跡班（${G.onis.length}部隊）が一斉に追跡を開始しました！`, 3200); k.beep(98, 0.8, 'sawtooth', 0.06); }
    // 駅にいる時：鬼が着いたら追ってくる
    if (!w.cine && !G.foot && G.player.mode === 'station' && !(G.cool > G.t)) { const o = G.onis.find((q) => q.state === 'idle' && !q.leg && q.hub === G.player.hub && G.t >= G.release); if (o) spawnFoot(o, 'behind'); }
    rules(w, d);
    stepFoot(dt); stepPlat(dt); stepCar(dt);
    if (G.ended) return;
    // ゴール：着いた駅のホームに追跡班がいなければ脱出成功。待ちぶせされていたら改札を出て駅前まで逃げきる
    if (G.rule !== 'survival' && G.goal && !w.cine && G.player.mode === 'station' && G.player.hub === G.goal) {
      const left = G.cps.filter((c) => !G.got.has(c));
      if (left.length) { if (!G.cpWarn) { G.cpWarn = true; w._toast(`🚩 まだチェックポイントが残っています：${left.map(K().stationLabel).join('・')}`, 3600); } }
      else { const B = w.ctx.L.building, out = w.pos.z < (B ? -B.d - 0.6 : -6); if ((!G.foot && !G.footSoon) || out) { finish(true); return; } } }
    if (G.rule === 'survival' && G.t >= G.endT) { finish(true); return; }
    // 心臓の音
    G.beatT -= dt; if (G.near < 30 && G.beatT <= 0) { const v = Math.max(0.25, 1 - G.near / 30); heart(v); G.beatT = 0.45 + G.near / 30 * 0.9; }
    G.hudT = (G.hudT || 0) + dt; if (G.hudT > 0.25) { G.hudT = 0; hud(); }
  };

  // ---------- 地図の鬼ごっこと同じ決まり（通報・検問・チェックポイント） ----------
  const rules = (w, d) => {
    const k = K();
    // 位置バレ中は、追跡班が列車の行き先を知っている
    if (spotted()) { const T = onTrainStops(); if (T && T.R.stop) G.lastKnown = hubOfSt(T.R.stop.st); }
    // 90分ごとの定時エリア通報（秘境シールドがあれば1回無効）
    if (G.t >= G.nextPing) { G.nextPing += 90;
      if (G.shield > 0) { G.shield = 0; w._toast(`🏔️ ${hm2(w.clock)} 秘境シールド発動！ 定時エリア通報を無効化しました`, 3600); k.beep(660, 0.4, 'sine', 0.06); }
      else reveal(`📡 ${hm2(w.clock)} 定時エリア通報！ 現在地（${k.stationLabel(hereHub())}付近）が追跡班に知られました`); }
    // 10大ターミナルの鉄道公安官：10分いると検問で通報
    const M = RULES().MEGA_TERMINAL_PATROL; const atMega = M && G.player.mode === 'station' && M.has(G.player.hub);
    if (atMega && G.t >= G.release) { if (G.megaHub !== G.player.hub) { G.megaHub = G.player.hub; G.megaIdle = 0; w._toast(`👮 大都会『${k.stationLabel(G.player.hub)}駅』は公安官巡回中！ 10分以内に発車しよう`, 3600); }
      G.megaIdle += d; if (G.megaIdle >= 10) { G.megaIdle = 0; reveal(`👮 ${k.stationLabel(G.player.hub)}駅で鉄道公安官の検問に遭遇！ 現在地が通報されました`); } }
    else if (!atMega) { G.megaHub = null; G.megaIdle = 0; }
    // チェックポイント（駅から約3.5km以内を通れば突破）
    if (G.rule !== 'survival') { const me = playerLL();
      for (const cp of G.cps) { if (G.got.has(cp)) continue; if ((G.player.mode === 'station' && G.player.hub === cp) || kmLL(me, hubLL(cp)) <= 3.5) { G.got.add(cp); const left = G.cps.length - G.got.size;
        w._toast(left ? `🚩 チェックポイント『${k.esc(k.stationLabel(cp))}駅』突破！（残り${left}駅）` : `🚩 全チェックポイント突破！ 最終脱出駅『${k.esc(k.stationLabel(G.goal))}駅』へ急げ！`, 3800);
        [784, 988, 1175].forEach((f, i) => k.beep(f, 0.18, 'square', 0.05, i * 0.1)); replanAll(); } } }
  };
  // 運賃と料金（駅に着くたび。地図の鬼ごっこと同じ：通算距離の運賃＋急行・特急などの料金/km）と秘境シールド
  const payRide = (fromHub, toHub, tr) => {
    const p = pathOf(fromHub, toHub); if (!p) return; const km = p.len / 1000, prev = G.km; G.km += km;
    const base = Math.max(0, fare(G.km) - fare(prev)), sur = Math.round(km * RATE(tr).surPerKm / 10) * 10;
    G.spentBase += base; G.spentSur += sur; G.money = G.budget + G.bonus - G.spentBase - G.spentSur;
    if (stealthy(tr) && !G.shield && p.edges.some((e) => sp83().has(e.key))) { G.shield = 1; W()._toast('🏔️ 特定地方交通線へ潜伏！『秘境シールド』獲得（次の定時エリア通報を1回無効化）', 3800); }
    if (G.money < 0) { G.money = 0; finish(false, '', 'bankrupt'); }
  };

  // ---------- 駅ウォークのメソッドを包む ----------
  const wrap = () => {
    const w = W(); if (!w || !w._k || w._oniWrapped) { if (!w || !w._k) setTimeout(wrap, 300); return; }
    w._oniWrapped = true; addCss();
    const P = Object.getPrototypeOf(w), orig = (n) => P[n];
    w.start = function (stIdx, opt) {
      orig('start').call(this, stIdx, opt);
      if (!G || G.ended || !this.open) return;
      G.transit = false; const s = this.state; s.hasTicket = true; s.punched = true; s.arrived = true; // きっぷは持っている：ホームか改札で「乗る列車を選ぶ」
      const hub = hubOfIdx(stIdx); G.player = { mode: 'station', hub }; G.paidHub = hub; G.trail = []; G.foot = null; G.car = null; G.plat = null; G.lastClock = this.clock;
      if (G.stats.stations[G.stats.stations.length - 1] !== K().stationLabel(hub)) G.stats.stations.push(K().stationLabel(hub));
      if (G.startClock == null) G.startClock = this.clock;
      { const adj = graph()[hub] || []; if (adj.length === 1 && !adj[0].ferry && hub !== G.cfg.startHub && !G.hideouts.has(hub)) { G.hideouts.add(hub); G.shield = 1; G.bonus += 400; G.money += 400;
        setTimeout(() => { if (G && this.open) this._toast(`🏔️ 盲腸線の終点『${K().esc(K().stationLabel(hub))}駅』に潜伏！ 秘境シールド＆潜伏ボーナス+¥400（袋のネズミに注意）`, 4200); }, 1200); } }
      replanAll(); this._setGoal();
      if (G.pendingFoot) { const o = G.pendingFoot.o, behind = G.pendingFoot.behind; G.pendingFoot = null; G.footSoon = true; setTimeout(() => { if (G) G.footSoon = false; if (G && !G.ended && this.open && !this.cine) { if (!spawnFoot(o, behind ? 'platform' : 'platform')) o.state = 'idle'; else if (behind) G.foot.grace = 0.3; } }, behind ? 300 : 900); }
      hud();
    };
    w._stepPeople = function (dt) { orig('_stepPeople').call(this, dt); if (G && !G.ended && this.open) tick(this, dt); };
    w._rideTick = function (dt) { const R = this.cine && this.cine.R, before = R && R.mode; orig('_rideTick').call(this, dt); if (G && !G.ended && R && before !== 'brake' && R.mode === 'brake' && R.stop) onBrake(R); };
    w._rideStart = function () { orig('_rideStart').call(this); if (!G || G.ended) return; const R = this.cine.R; G.player = { mode: 'train', tr: this.state.pick.tr, j: R.j }; G.stats.rides++; replanAll();
      if (G.foot) { const f = G.foot; G.stats.escapes++; dropFoot(true); this._toast(`🏃 振り切った！ ${f.o.name}をホームに残して発車`, 3200); }
    };
    w._board = function () {
      const near = G && G.foot && Math.hypot(this.pos.x - G.foot.x, this.pos.z - G.foot.z) < 12 ? G.foot : null;
      orig('_board').call(this);
      if (!G || G.ended) return;
      if (near) { const o = near.o; near.g.parent && near.g.parent.remove(near.g); G.foot = null; const c = this.cine, sg = Math.random() < 0.5 ? 1 : -1; startCar(o, c.carX + c.lx + sg * 16, true); }
    };
    w._rideContinue = function (auto) {
      const R = this.cine && this.cine.R, depart = R && R.next && (auto || !(K().ahead(mod(R.stop.dep), this.clock) > 0.05 && K().ahead(mod(R.stop.dep), this.clock) < 1000));
      if (G && !G.ended && depart && G.plat) { const P = G.plat; P.g.parent && P.g.parent.remove(P.g); G.plat = null;
        if (!G.car && Math.random() < G.L.board) { const c = this.cine; startCar(P.o, c.carX + c.lx + Math.sign(P.off || 1) * (Math.abs(P.off) + 9), true); }
        else { P.o.state = 'idle'; P.o.hub = hubOfSt(R.stop.st); G.cool = 0; setTimeout(() => { if (G && W().open) W()._toast(`😮‍💨 ${P.o.name}はホームに残った。ドアが閉まる…`, 3000); }, 300); G.stats.escapes++; } }
      orig('_rideContinue').call(this, auto);
      if (G && !G.ended && this.cine && this.cine.R) { G.player = { mode: 'train', tr: this.state.pick.tr, j: this.cine.R.j }; replanAll(); }
    };
    w._rideArrive = function () { orig('_rideArrive').call(this); if (!G || G.ended) return; const R = this.cine.R, tr = this.state.pick.tr, h = hubOfSt(R.stop.st);
      G.stats.stations.push(K().stationLabel(R.stop.st)); if (h && G.paidHub && h !== G.paidHub) { payRide(G.paidHub, h, tr); G.paidHub = h; } }; // 運賃は主な駅どうしの距離で
    // 乗り換えの列車えらび：地図の鬼ごっこと同じく『★推奨』『⚠️鬼注意』と、隠密/位置バレ・料金を書きそえる
    w._showPicker = function () {
      orig('_showPicker').call(this); if (!G || G.ended || !this.root) return;
      const k = K(), opts = this._upcoming(8), pk = this.root.querySelector('.sw-pick'), here = G.player.hub;
      const target = G.rule === 'survival' ? null : (G.cps.find((c) => !G.got.has(c)) || G.goal);
      const d0 = target && pathOf(here, target) ? pathOf(here, target).len : null;
      const info = opts.map((o) => { const S = o.tr.stops || [], j0 = S.indexOf(o.next); const nx = (j0 >= 0 ? S.slice(j0, j0 + 6).map((x) => x.st) : o.next ? [o.next.st] : []).map(hubOfSt).filter(Boolean);
        let gain = -Infinity; if (d0 != null) for (const h of nx) { const p = pathOf(h, target); if (p) gain = Math.max(gain, d0 - p.len); }
        if (G.rule === 'survival') { gain = 0; for (const h of nx) { let m = Infinity; for (const q of G.onis) { const p = pathOf(h, q.leg ? q.leg.to : q.hub); if (p) m = Math.min(m, p.len); } if (m < Infinity) gain = Math.max(gain, m); } }
        const danger = G.t >= G.release - 5 && G.onis.some((q) => { if (q.state === 'foot' || q.state === 'car') return false; const at = q.leg ? q.leg.to : q.hub; if (at === here) return false; return nx.slice(0, 3).includes(at) || (nx[0] && (pathOf(nx[0], at) || { len: 1e9 }).len < 12000); });
        return { gain, danger }; });
      let best = -1, bg = 0; info.forEach((x, i) => { if (!x.danger && x.gain > Math.max(bg, 4000)) { bg = x.gain; best = i; } });
      pk.querySelectorAll('[data-i]').forEach((b) => { const i = +b.dataset.i, o = opts[i], x = info[i]; if (!o) return; const r = RATE(o.tr);
        const tag = `${i === best ? '<b style="color:#15803d">★推奨</b> ' : ''}${x.danger ? '<b style="color:#b91c1c">⚠️鬼注意</b> ' : ''}${r.stealth ? '🕶隠密' : `⚠位置バレ・料金約${r.surPerKm}円/km`}`;
        const sm = b.querySelector('small'); if (sm) sm.insertAdjacentHTML('beforeend', `<br>${tag}`); });
      const sub = pk.querySelector('.sub2'); if (sub) sub.insertAdjacentHTML('beforeend', `<br>👹 ${target ? `${k.esc(k.stationLabel(target))}駅に近づく列車に★推奨` : '追跡班から遠ざかる列車に★推奨'}。行き先の近くに追跡班がいると⚠️鬼注意。乗る番線へは「🧭 次へ自動で歩く」で跨線橋を渡って案内します`);
    };
    // お金が¥1,200を切ったら、急行・特急（料金のかかる列車）には乗れない（地図の鬼ごっこでは鈍行に自動切替）
    w._choose = function (o) { if (G && !G.ended && o && o.tr && !stealthy(o.tr) && G.money < 1200) { this._toast(`💸 所持金が¥1,200を切っているので、料金のかかる${K().esc(o.tr.typeLabel || '列車')}には乗れません。鈍行で逃げよう`, 3600); return; }
      orig('_choose').call(this, o);
      if (G && !G.ended && o && o.tr) this._toast(stealthy(o.tr) ? `🕶 ${K().esc(RATE(o.tr).label)}：隠密。追跡班にはどの列車かわからない` : `⚠ ${K().esc(RATE(o.tr).label)}：位置バレ！ 追跡班が先の駅へ先回りしてくる（料金 約${RATE(o.tr).surPerKm}円/km）`, 4200); };
    w._rideAlight = function () {
      if (G && !G.ended) { G.transit = true; const c = this.cine;
        if (G.plat) { G.pendingFoot = { o: G.plat.o, behind: false }; G.plat = null; }
        else if (G.car) { const C = G.car; if (Math.abs(carTrack() - C.pos) < 9) { G.pendingFoot = { o: C.o, behind: true }; } else { endCar(null); G.stats.escapes++; setTimeout(() => { if (G && W().open) W()._toast(`😮‍💨 ドアが閉まり、${C.o.name}を乗せたまま列車は去っていった`, 3400); }, 1600); } G.car = null; }
        void c; }
      orig('_rideAlight').call(this);
    };
    w._rideDo = function (a) {
      if (G && !G.ended && (a === 'ff' || a === 'spot') && (G.car || G.plat)) { this._toast('👹 鬼が近くて、早送りできない！', 2000); return; }
      if (G && !G.ended && a === 'map') return;
      if (G && !G.ended && a === 'stand') G.hide = false;
      orig('_rideDo').call(this, a);
    };
    w._rideUI = function (force) { orig('_rideUI').call(this, force); if (!G || G.ended || !this.root) return; const bx = this.root.querySelector('.sw-act'); bx.querySelectorAll('[data-r="map"]').forEach((b) => b.remove()); if (G.car || G.plat) bx.querySelectorAll('[data-r="ff"],[data-r="spot"]').forEach((b) => b.remove()); };
    w._handoffAt = function (stIdx, minute, tr) { if (G && !G.ended) { G = null; } return orig('_handoffAt').call(this, stIdx, minute, tr); };
    w._setGoal = function () { orig('_setGoal').call(this); if (!G || G.ended || !this.root) return; const s = this.state, gl = this.root.querySelector('.sw-goal'); if (!gl || s.boarded) return;
      if (G.goal && G.player.hub === G.goal) gl.textContent = G.foot ? '🏁 ゴールの駅！ 追跡班をかわして改札を出て、駅前へ！' : '🏁 ゴールの駅！';
      else if (!s.pick) gl.textContent = G.rule === 'survival' ? '👹 時間サバイバル：ホームで「乗る列車を選ぶ」。鈍行は隠密、急行・特急は位置バレ' : `👹 鬼ごっこ中：ホームで「乗る列車を選ぶ」→ ${K().stationLabel(G.cps.find((c) => !G.got.has(c)) || G.goal)}駅の方へ。運賃は自動で払います`; };
    w.close = function () { orig('close').call(this); if (G && !G.transit && !G.ended) { G = null; } const f = document.getElementById('oniFab'); if (f) f.style.display = 'none'; };
  };

  // ---------- 入口：地図の駅タップ／最初の画面 ----------
  const entry = () => {
    const w = W(), app = window.jnrApp; if (!w || !w._k || !app || !document.body) { setTimeout(entry, 400); return; }
    addCss();
    const fab = K().el('button', { id: 'oniFab', textContent: '👹 ここから3D鬼ごっこ' }); document.body.appendChild(fab);
    const ef = () => document.getElementById('swEnterFab');
    const sync = () => { const e = ef(); const show = e && e.style.display !== 'none' && !w.open; fab.style.display = show ? 'block' : 'none'; if (show) { const st = w._k.fab(); fab.textContent = `👹 ${A().all[st.idx] ? A().all[st.idx][0] : ''}から3D鬼ごっこ`; } };
    const watch = () => { const e = ef(); if (!e) { setTimeout(watch, 500); return; } new MutationObserver(sync).observe(e, { attributes: true, attributeFilter: ['style'], childList: true, characterData: true, subtree: true }); sync(); };
    watch();
    fab.addEventListener('click', () => { const st = w._k.fab(); if (st.idx == null) return; const e = ef(); if (e) e.style.display = 'none'; fab.style.display = 'none'; const L = app.liveRail; openPicker(st.idx, st.clock != null && L && L.active ? L.simMin : st.clock); });
    const grid = document.querySelector('#welcomeModal .welcome-mode-grid'), modal = document.getElementById('welcomeModal');
    if (grid && !document.getElementById('oniWelcome')) {
      const c = K().el('button', { id: 'oniWelcome', className: 'welcome-mode-card', type: 'button' }, '<div class="wmc-head"><strong>👹 3D鬼ごっこ（駅と列車の中で逃げる）</strong><span class="wmc-play-pill">▶ はじめる</span></div><p>一人称のまま鬼から逃げる。ホームに着いたら鬼が待っていることも。車内では新聞で顔をかくしてやり過ごせ。</p>');
      c.style.borderColor = '#ef4444';
      c.addEventListener('click', () => { const close = modal && modal.querySelector('[data-pickmode="viewer"]'); if (close) close.click(); setTimeout(() => openPicker(null, null), 250); });
      const ref = document.getElementById('swWelcomeWalk'); if (ref && ref.parentNode) ref.parentNode.insertBefore(c, ref.nextSibling); else grid.parentNode.insertBefore(c, grid);
    }
  };

  // ---------- 連絡船（ferry_walk3d.js から呼ぶ）：海の上は安全地帯。追跡班は港で次の便を待って（22分）渡ってくる ----------
  const ferry = {
    active: () => !!(G && !G.ended),
    start(from, to, dep, arr, tr) { if (!G || G.ended) return; G.transit = true;
      if (G.foot) { const f = G.foot, o = f.o; f.g.parent && f.g.parent.remove(f.g); G.foot = null;
        if (K().ahead(dep, W().clock) > 1.5) { o.state = 'ferry'; o.leg = null; o.queue = []; setTimeout(() => ferry.toast(`😱 ${o.name}も同じ船に乗りこんできた！ 海の上では手を出せないが、下船したら追ってくる…`, 4200), 1500); } // 出航まで間があると、追ってきた鬼も乗ってくる
        else { o.state = 'idle'; o.hub = from; o.leg = null; o.queue = []; G.stats.escapes++; setTimeout(() => ferry.toast(`🏃 振り切った！ ${o.name}を桟橋に残して出航`), 1500); } }
      G.player = { mode: 'ferry', from, to, dep, arr, tr }; G.stats.rides++; G.lastClock = W().clock; G.megaHub = null; G.megaIdle = 0; replanAll(); },
    toast: (m, ms) => { const w = W(); if (w && w._toast) w._toast(m, ms); },
    tick(dt) { if (!G || G.ended || G.player.mode !== 'ferry') return; const w = W(), k = K();
      const d = k.ahead(w.clock, G.lastClock); if (d < 720) G.t += d; G.lastClock = w.clock;
      stepOnis(); G.replanT += dt; if (G.replanT > 4) { G.replanT = 0; G.onis.forEach((o) => { if (!o.leg && !o.queue.length) plan(o); }); }
      if (G.t >= G.release && !G.released) { G.released = true; replanAll(); w._toast(`🚔 待機終了！ 追跡班（${G.onis.length}部隊）が一斉に追跡を開始しました！`, 3200); }
      rules(w, d);
      // 出航前に追跡班が桟橋に着いたら、同じ船に乗りこんでくる（海の上では手を出せないが、下船したら追ってくる）
      const P = G.player; let boarded = null;
      if (k.ahead(w.clock, P.dep) > 720 && G.t >= G.release && !G.onis.some((o) => o.state === 'ferry')) { const o = G.onis.find((q) => q.state === 'idle' && !q.leg && q.hub === P.from); if (o) { o.state = 'ferry'; o.queue = []; boarded = o; w._toast(`😱 ${o.name}が桟橋に着いて、同じ船に乗りこんだ！ 海の上では手を出せないが、下船したら追ってくる…`, 4800); sting(); } }
      if (G.rule === 'survival' && G.t >= G.endT) finish(true);
      return boarded; },
    figure: (id) => buildOni(id), anim: (g, ph, mv) => animOni(g, ph, mv),
    html: () => (G && !G.ended ? hudHTML() : ''),
    land() { if (!G || G.ended || G.player.mode !== 'ferry') return; const P = G.player; G.stats.stations.push(K().stationLabel(P.to)); payRide(P.from, P.to, P.tr); G.paidHub = P.to; G.player = { mode: 'station', hub: P.to };
      const o = G.onis.find((q) => q.state === 'ferry'); if (o) { o.state = 'idle'; o.hub = P.to; o.leg = null; o.queue = []; G.pendingFoot = { o, behind: true }; } },
  };

  window.JNR_ONI3D = { open: openPicker, begin, ferry, get state() { return G; }, _t: { startCar, spawnFoot, plan, replanAll, hud } }; // _t は確かめ用
  const boot = () => { wrap(); setTimeout(entry, 600); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
