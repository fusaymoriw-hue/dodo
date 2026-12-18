// v15.78d2 旅のお題：駅ウォークの「いま立っている駅」から、やりくり旅・鬼ごっこ・乗りつぶし・乗り継ぎを始める。
//  ・3Dの中の「🎯 お題」から選ぶ（地図のモード切替を通らない）
//  ・乗っている間の「車窓クイズ」：つぎに止まる駅・行き先を、いま乗っている列車から出題する
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const W = () => window.JNR_STATION_WALK;
  const S = () => window.JNR_1981_ALL_STATIONS;
  const app = () => window.jnrApp;
  const P = () => window.JNR_PLAY;
  const TK = 'jnr1981_techou_v1';
  const bookSave = () => { const pl = P(); if (!pl || !pl.B) return; try { localStorage.setItem(TK, JSON.stringify(pl.B)); } catch (_e) { /* なし */ } };

  const css = `
  #stWalk .od-btn{position:absolute;right:8px;top:84px;z-index:7;border:0;border-radius:999px;background:#f59e0b;color:#111827;font-weight:800;font-size:13px;padding:6px 12px;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.4)}
  #stWalk .od-now{position:absolute;left:50%;top:108px;transform:translateX(-50%);z-index:7;background:rgba(17,24,39,.86);color:#fde68a;border-radius:12px;padding:6px 12px;font-size:13px;font-weight:700;pointer-events:none;display:none;max-width:90vw;text-align:center}
  #odPanel{position:fixed;inset:0;z-index:100040;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center}
  #odPanel.on{display:flex}
  #odPanel .od-box{width:min(560px,94vw);max-height:88vh;overflow:auto;background:#111827;color:#f8fafc;border-radius:16px;border:1px solid #f59e0b;padding:14px 14px 10px;font-size:14px}
  #odPanel h3{margin:0 0 4px;color:#fbbf24;font-size:18px}
  #odPanel p{margin:0 0 8px;color:#cbd5e1;font-size:13px;line-height:1.5}
  #odPanel .od-g{margin:10px 0 4px;font-weight:800;color:#fde68a}
  #odPanel .od-row{display:flex;flex-wrap:wrap;gap:6px}
  #odPanel .od-row button{flex:1 1 150px;border:1px solid #475569;border-radius:12px;background:#1e293b;color:#f8fafc;padding:9px 10px;text-align:left;cursor:pointer;font-size:14px;line-height:1.35}
  #odPanel .od-row button small{display:block;color:#94a3b8;font-size:12px}
  #odPanel .od-row button:hover{border-color:#f59e0b}
  #odPanel .od-x{float:right;border:0;background:#334155;color:#e2e8f0;border-radius:999px;padding:5px 11px;cursor:pointer}
  #stWalk .od-quiz{position:absolute;left:50%;bottom:150px;transform:translateX(-50%);z-index:8;width:min(440px,92vw);background:rgba(17,24,39,.93);border:1px solid #fbbf24;border-radius:14px;padding:10px 12px;color:#f8fafc;font-size:14px;box-shadow:0 6px 18px rgba(0,0,0,.5)}
  #stWalk .od-quiz b{color:#fbbf24}
  #stWalk .od-quiz .qa{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  #stWalk .od-quiz .qa button{flex:1 1 30%;border:0;border-radius:10px;background:#334155;color:#fff;padding:8px 6px;font-size:15px;cursor:pointer}
  #stWalk .od-quiz .qa button.ok{background:#16a34a}
  #stWalk .od-quiz .qa button.ng{background:#b91c1c}
  #stWalk .od-quiz .qx{float:right;border:0;background:none;color:#94a3b8;cursor:pointer;font-size:13px}
  @media (max-width:720px){#stWalk .od-btn{top:78px}#stWalk .od-quiz{bottom:330px}#stWalk .od-now{top:auto;bottom:326px;left:8px;right:8px;transform:none;max-width:none;font-size:12px;padding:5px 9px;background:rgba(17,24,39,.8)}}`;

  // ---------- 目的地えらび（主な駅を近い・中くらい・遠いから）----------
  const hubIdx = (name) => { const A = S(); if (!A) return -1; return A.all.findIndex((r) => r[0] === name && r[5] === -1); };
  const goals = (idx) => {
    const A = S(), a = app(), D = a && a.tour && a.tour.data && a.tour.data.stations; if (!A || !D) return [];
    const r0 = A.all[idx], here = r0[0];
    const c = Object.keys(D).filter((k) => (D[k].major || D[k].deg >= 3) && (D[k].label || k) !== here)
      .map((k) => ({ k, name: D[k].label || k, km: Math.round(Math.hypot((D[k].lat - r0[1]) * 111, (D[k].lon - r0[2]) * 89)) }))
      .filter((x) => hubIdx(x.name) >= 0).sort((p, q) => p.km - q.km);
    const pick = (lo, hi) => { const pool = c.filter((x) => x.km >= lo && x.km <= hi); if (!pool.length) return null; const maj = pool.filter((x) => D[x.k].major); const p2 = maj.length ? maj : pool; return p2[Math.floor(Math.random() * p2.length)]; };
    return [['🚶 近場', pick(40, 120)], ['🚃 半日', pick(150, 320)], ['🌙 一日がかり', pick(400, 800)]].filter((x) => x[1]);
  };

  const modeBtn = (id) => { const b = document.getElementById(id); if (b) b.click(); };
  const hideModals = () => ['questModal', 'chaseModal', 'tourIntroModal', 'welcomeModal'].forEach((id) => { const m = document.getElementById(id); if (m) m.classList.add('hidden'); });
  const O = window.JNR_ODAI = {};
  O.quest = (idx, goalName) => {
    const a = app(), w = W(), g = hubIdx(goalName); if (!a || !a.quest || g < 0) return;
    if (w && w.open) w.close();
    modeBtn('btnModeQuest'); hideModals();
    a.quest.startCustomQuest(idx, g);
    hideModals();
  };
  O.chase = (idx, rule) => {
    const a = app(), w = W(); if (!a || !a.chase) return;
    if (w && w.open) w.close();
    modeBtn('btnModeChase'); hideModals();
    a.chase.startCustomChase(idx, rule || 'checkpoint');
    hideModals();
  };
  O.tour = (idx) => {
    const a = app(), w = W(); if (!a || !a.tour) return;
    const ck = w && w.open ? w.clock : null;
    if (w && w.open) w.close();
    modeBtn('btnModeTour'); hideModals();
    a.tour.warpToAnyStation(idx);
    if (window.JNR_MAIN3D) window.JNR_MAIN3D.enter3D(idx, ck != null ? { clock: ck } : undefined);
  };
  O.stop = () => { const w = W(), idx = w && w.open && w.ctx ? w.ctx.stIdx : null, ck = w && w.open ? w.clock : null; if (w && w.open) w.close(); modeBtn('btnModeViewer'); hideModals(); if (idx != null && window.JNR_MAIN3D) window.JNR_MAIN3D.enter3D(idx, ck != null ? { clock: ck } : undefined); };
  const playing = () => { const a = app(); return a && ['quest', 'chase', 'tour'].includes(a.appMode) ? a.appMode : null; };

  // ---------- お題のパネル ----------
  let panel = null;
  O.open = () => {
    const w = W(); if (!w || !w.open || !w.ctx) return;
    const idx = w.ctx.stIdx, nm = w.ctx.name, gs = goals(idx), pm = playing();
    const NAMES = { quest: '💴 やりくり旅', chase: '🚨 鬼ごっこ', tour: '🎫 乗りつぶし' };
    panel.innerHTML = `<div class="od-box"><button class="od-x" data-a="x">✕</button><h3>🎯 ${esc(nm)}駅から、お題をつけて旅をする</h3>
      <p>いま立っているこの駅が出発駅です。お題をえらぶと、この駅のまま3Dで旅が続きます。</p>
      ${pm ? `<p style="color:#fde68a">いまのお題：<b>${NAMES[pm]}</b>　<button data-a="stop" style="border:0;border-radius:999px;background:#334155;color:#fff;padding:4px 10px;cursor:pointer">お題をやめて自由に旅する</button></p>` : ''}
      <div class="od-g">💴 お小遣いで目的地へ（やりくり旅）</div>
      <div class="od-row">${gs.map(([l, g]) => `<button data-q="${esc(g.name)}"><b>${esc(g.name)}駅まで</b><small>${l}・直線で約${g.km}km。運賃と特急料金をやりくり</small></button>`).join('') || '<p>近くに目的地の候補が見つかりませんでした</p>'}</div>
      <div class="od-g">🚨 鬼から逃げながら旅をする（鬼ごっこ）</div>
      <div class="od-row"><button data-c="checkpoint"><b>2つの駅を通って脱出</b><small>鬼が2組、40分後に追ってくる</small></button><button data-c="survival"><b>8時間にげきる</b><small>8:00〜16:00、つかまらなければ勝ち</small></button></div>
      <div class="od-g">🎫 乗った線を地図に塗っていく（乗りつぶし）</div>
      <div class="od-row"><button data-t="1"><b>${esc(nm)}駅から乗りつぶし</b><small>時間制限なし。乗った区間が塗られ、駅弁・記念きっぷも集まる</small></button></div>
      <div class="od-g">⏱ そのほか</div>
      <div class="od-row"><button data-a="chal"><b>定刻の乗り継ぎチャレンジ</b><small>降りた駅で数分後の列車に乗りかえる</small></button><button data-a="quiz"><b>車窓クイズ ${O.quizOn() ? 'ON' : 'OFF'}</b><small>乗っている間に、つぎの駅や行き先の問題が出ます</small></button></div>
    </div>`;
    panel.classList.add('on');
  };
  const onPanel = (e) => {
    if (e.target === panel) { panel.classList.remove('on'); return; }
    const b = e.target.closest && e.target.closest('button'); if (!b) return;
    const w = W(), idx = w && w.ctx ? w.ctx.stIdx : -1, d = b.dataset;
    if (d.a === 'x') { panel.classList.remove('on'); return; }
    if (d.a === 'quiz') { O.setQuiz(!O.quizOn()); O.open(); return; }
    panel.classList.remove('on');
    if (d.a === 'stop') { O.stop(); return; }
    if (d.a === 'chal') { if (P()) P().openMenu('chal'); return; }
    if (idx < 0) return;
    if (d.q) O.quest(idx, d.q); else if (d.c) O.chase(idx, d.c); else if (d.t) O.tour(idx);
  };

  // ---------- 車窓クイズ ----------
  const QK = 'jnr1981_quizride_v1';
  O.quizOn = () => { try { return localStorage.getItem(QK) !== '0'; } catch (_e) { return true; } };
  O.setQuiz = (v) => { try { localStorage.setItem(QK, v ? '1' : '0'); } catch (_e) { /* なし */ } };
  const label = (st) => { if (typeof st === 'string' && st.startsWith('#m')) { const r = S().all[+st.slice(2)]; return r ? r[0] : ''; } const D = window.JNR_1981_DATA && window.JNR_1981_DATA.stations; return (D && D[st] && D[st].label) || st; };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let qz = null, lastQ = -1e9;
  const makeQ = (w) => {
    const R = w.cine && w.cine.R, tr = w.state && w.state.pick && w.state.pick.tr; if (!R || !R.seq || !R.stop || !tr) return null;
    const ans = label(R.stop.st), pool = [];
    R.seq.forEach((q, k) => { if (k > R.j && k <= R.j + 4) pool.push(label(q.st)); }); if (pool.length < 2) R.seq.forEach((q, k) => { if (k < R.j - 1 && k >= R.j - 5) pool.push(label(q.st)); });
    const wrong = shuffle([...new Set(pool.filter((n) => n && n !== ans))]).slice(0, 2);
    if (ans && wrong.length === 2 && Math.random() < 0.7) return { t: `🚃 この${esc(tr.name || '列車')}が、つぎに止まる駅は？`, ans, ch: shuffle([ans].concat(wrong)), why: `つぎは${ans}。` };
    const dest = tr.dest; if (!dest) return null;
    const A = S(), names = shuffle(A.all.filter((r) => r[5] === -1 && r[0] !== dest).map((r) => r[0])).slice(0, 2);
    return { t: '🚃 いま乗っている列車の行き先は？', ans: dest, ch: shuffle([dest].concat(names)), why: `${dest}行きです（発車標と車両の行き先表示にも出ています）。` };
  };
  const quizTick = () => {
    const w = W(); if (!w || !w.open || !w.root) return;
    const R = w.cine && w.cine.R;
    if (qz && (!R || R !== qz.R)) { qz.el.remove(); qz = null; }
    if (qz && R && R.mode === 'stopped' && !qz.done) { qz.reveal(null); }
    if (!O.quizOn() || qz || !R || R.mode !== 'run' || w._ffTarget != null) return;
    const now = w.clock; const gap = (((now - lastQ) % 1440) + 1440) % 1440;
    if (gap < 5) return;
    if (R._qzLeg === R.j) return; R._qzLeg = R.j;
    if (Math.random() < 0.45) return;
    const q = makeQ(w); if (!q) return;
    lastQ = now;
    const el = document.createElement('div'); el.className = 'od-quiz';
    el.innerHTML = `<button class="qx">✕ 閉じる</button><b>車窓クイズ</b><div style="margin-top:4px">${q.t}</div><div class="qa">${q.ch.map((c) => `<button>${esc(c)}</button>`).join('')}</div>`;
    ['pointerdown', 'touchstart', 'mousedown'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));
    w.root.appendChild(el);
    qz = { el, R, done: false };
    qz.reveal = (pickB) => {
      if (qz.done) return; qz.done = true;
      const ok = pickB && pickB.textContent === q.ans;
      el.querySelectorAll('.qa button').forEach((b) => { if (b.textContent === q.ans) b.classList.add('ok'); else if (b === pickB) b.classList.add('ng'); b.disabled = true; });
      if (pickB) { const pl = P(); if (pl && pl.B) { pl.B.quiz = pl.B.quiz || { n: 0, ok: 0 }; pl.B.quiz.n += 1; if (ok) pl.B.quiz.ok += 1; bookSave(); } }
      const m = document.createElement('div'); m.style.cssText = 'margin-top:6px;color:#e2e8f0'; m.innerHTML = pickB ? (ok ? '⭕ 正解！ ' : '❌ ざんねん。') + esc(q.why) : `答え：${esc(q.ans)}`; el.appendChild(m);
      setTimeout(() => { if (qz && qz.el === el) { el.remove(); qz = null; } }, 5000);
    };
    el.querySelector('.qx').addEventListener('click', (e) => { e.stopPropagation(); el.remove(); qz = null; });
    el.querySelectorAll('.qa button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); qz && qz.reveal(b); }));
  };

  // ---------- 3Dの中のお題の表示 ----------
  const hm = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  const D = () => window.JNR_1981_DATA && window.JNR_1981_DATA.stations;
  const kmTo = (lat, lon, g) => Math.round(Math.hypot((g.lat - lat) * 111, (g.lon - lon) * 89));
  // この駅の発車標から、目的地へ近づく列車をひとつえらぶ
  const hintCache = { k: '', v: '' };
  const towardHint = (w, goalKey) => {
    const ST = D(), g = ST && ST[goalKey]; if (!g || !w.ctx) return '';
    const key = `${w.ctx.stIdx}|${goalKey}|${Math.floor(w.clock)}`; if (hintCache.k === key) return hintCache.v;
    const row = S().all[w.ctx.stIdx], here = row[5] === -1 ? [row[4]] : String(row[4] || '').split('|');
    const d0 = kmTo(row[1], row[2], g); let best = null;
    for (const o of w._upcoming(40)) {
      if (o.wait > 90) continue;
      const st = o.tr.stops.map((q) => q.st), k = Math.max(...here.map((h) => st.indexOf(h))); if (k < 0) continue;
      let bd = 1e9, via = '';
      for (let i = k + 1; i < st.length; i++) { if (o.tr.stops[i].pass) continue; const p = ST[st[i]]; if (!p) continue; const d = st[i] === goalKey ? 0 : kmTo(p.lat, p.lon, g); if (d < bd) { bd = d; via = p.label || st[i]; } }
      if (bd < d0 - 8 && (!best || bd < best.bd - 15 || (Math.abs(bd - best.bd) <= 15 && o.wait < best.o.wait))) best = { o, bd, via };
    }
    const v = best ? (best.bd === 0 ? `👉 ${hm(best.o.dep)}発 ${best.o.tr.name || ''} ${best.o.tr.dest}行（${best.o.track}番線）が直通` : `👉 ${hm(best.o.dep)}発 ${best.o.tr.dest}行（${best.o.track}番線）で${best.via}まで近づける`) : '👉 この駅から近づく列車は、しばらくありません。乗りかえ駅をさがそう';
    hintCache.k = key; hintCache.v = v; return v;
  };
  const nowTick = () => {
    const w = W(); if (!w || !w.open || !w.root) return;
    const b = w.root.querySelector('.od-btn'); const pm = playing();
    if (b) b.textContent = pm ? '🎯 お題中' : '🎯 お題';
    let el = w.root.querySelector('.od-now'); if (!el) { el = document.createElement('div'); el.className = 'od-now'; w.root.appendChild(el); }
    const a = app(), riding = !!(w.cine && w.cine.R), row = S().all[w.ctx.stIdx], ST = D();
    let line1 = '', goal = null;
    if (pm === 'quest' && a.quest && a.quest.active && !a.quest.finished) {
      const q = a.quest; goal = ST && Object.keys(ST).find((k) => (ST[k].label || k) === q.goalName);
      line1 = `💴 やりくり旅：🏁 ${q.goalName}まで 約${kmTo(row[1], row[2], { lat: q.goalLat, lon: q.goalLon })}km　¥${Math.round(q.money).toLocaleString()}　⏰ ${hm(q.targetMin)}までに`;
    } else if (pm === 'chase' && a.chase && a.chase.active && !a.chase.finished) {
      const c = a.chase, nx = (c.checkpoints || []).find((k) => !c.collectedCPs.has(k)) || c.goalHub;
      goal = nx && ST[nx] ? nx : null;
      const oni = c.huntersReleased ? `👹 鬼まで約${Math.round(c.dangerDistKm || 0)}km` : `👹 鬼は${hm(c.releaseMin)}に出発`;
      line1 = c.ruleType === 'survival' ? `🚨 鬼ごっこ：${hm(c.endMin)}までにげきる　${oni}` : `🚨 鬼ごっこ：${goal ? `${(c.collectedCPs.has(nx) ? '' : '🚩 ')}${ST[nx].label || nx}まで 約${kmTo(row[1], row[2], ST[nx])}km` : ''}　${oni}　¥${Math.round(c.money).toLocaleString()}`;
    } else if (pm === 'tour') {
      let st = null; try { st = a.tour.getStats(); } catch (_e) { /* なし */ }
      line1 = st ? `🎫 乗りつぶし：${st.pct.toFixed(1)}%　完乗 ${st.compLines}/${st.totalLines}線　🍱 ${st.ekibenCount}/${st.ekibenTotal}` : '';
    }
    if (!line1) { el.style.display = 'none'; return; }
    const hint = goal && !riding ? towardHint(w, goal) : '';
    el.innerHTML = esc(line1) + (hint ? `<div style="font-weight:600;color:#e2e8f0;margin-top:2px">${esc(hint)}</div>` : '');
    el.style.display = 'block';
  };

  const hook = () => {
    const w = W(); if (!w || !document.body || !app()) { setTimeout(hook, 300); return; }
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    panel = document.createElement('div'); panel.id = 'odPanel'; document.body.appendChild(panel);
    panel.addEventListener('click', onPanel);
    const oUi = w._ui.bind(w);
    w._ui = function () { const r = oUi(); const b = document.createElement('button'); b.className = 'od-btn'; b.textContent = '🎯 お題'; b.title = 'この駅から、やりくり旅・鬼ごっこ・乗りつぶしを始める'; b.addEventListener('click', (e) => { e.stopPropagation(); O.open(); }); this.root.appendChild(b); return r; };
    setInterval(() => { quizTick(); nowTick(); }, 500);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hook, 0)); else setTimeout(hook, 0);
})();
