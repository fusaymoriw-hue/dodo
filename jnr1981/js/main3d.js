// v15.74z9 3Dが主役の画面：
//  ・2Dの車窓（ボックス席の絵）は全モードで廃止。車両えらび・速さ・のりかえバーだけ地図の上に残す
//  ・鑑賞／乗りつぶし／やりくり／逃走、どのモードでも駅から3Dに入って、乗った区間がそのままゲームに入る
//  ・3Dの中に折りたためる小さな地図、「🗺 地図」で地図を大きく ⇄「🚉 3Dにもどる」
(function () {
  'use strict';
  const walk = window.JNR_STATION_WALK;
  if (!walk) return;
  const A = () => window.JNR_1981_ALL_STATIONS;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = (tag, props, html) => { const e = document.createElement(tag); if (props) Object.assign(e, props); if (html != null) e.innerHTML = html; return e; };
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (_e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_e) { /* なし */ } } };
  const hm = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

  // ---------- 見た目 ----------
  const css = `
  #btnToggleWindow,#btnQuestToggleWin,#btnBoardTrainWindow,#windowStage .window-canvas-wrap,#windowStage .scenic-bar,#windowStage .window-caption,
  #btnExpandWindow,#btnCloseWindow,#btnSnapPhoto,#btnOpenAlbum,#selWindowSide,#btnSkyMode,#btnChasePipSize{display:none!important}
  #windowStage{height:auto!important;min-height:0!important;flex:0 0 auto!important}
  #windowStage .window-topbar{position:static!important}
  #m3Bar{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:905;display:none;flex-direction:column;gap:8px;align-items:center;max-width:94vw}
  #m3Bar button{border:0;border-radius:999px;padding:11px 20px;font-size:16px;font-weight:800;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.45);max-width:94vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #m3Bar .m3-main{background:#f59e0b;color:#111827;font-size:17px}
  #m3Bar .m3-sub{background:rgba(17,24,39,.92);color:#fde68a;font-size:14px;padding:9px 16px}
  #m3Bar .m3-x{background:rgba(17,24,39,.75);color:#cbd5e1;font-size:12px;padding:6px 12px}
  #stWalk .sw-mini{position:absolute;right:8px;bottom:134px;z-index:6;width:var(--mmw,230px);border-radius:12px;overflow:hidden;background:rgba(15,23,42,.88);box-shadow:0 4px 14px rgba(0,0,0,.5);pointer-events:auto;font-size:12px}
  #stWalk .sw-mini .mm-head{display:flex;align-items:center;gap:4px;padding:4px 6px}
  #stWalk .sw-mini .mm-head b{flex:1;color:#fde68a;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #stWalk .sw-mini button{border:0;border-radius:8px;background:#334155;color:#f8fafc;font-size:12px;padding:4px 7px;cursor:pointer}
  #stWalk .sw-mini button.mm-big{background:#f59e0b;color:#111827;font-weight:800}
  #stWalk .sw-mini canvas{display:block;width:100%;height:var(--mmh,160px);background:rgba(11,18,32,.98)}
  #stWalk .sw-mini .mm-game{padding:3px 7px 5px;color:#e2e8f0;line-height:1.35;white-space:normal}
  #stWalk .sw-mini.folded canvas,#stWalk .sw-mini.folded .mm-zoom,#stWalk .sw-mini.folded .mm-game{display:none}
  #m3Back{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9600;display:none;border:0;border-radius:999px;padding:12px 22px;font-size:17px;font-weight:800;background:#f59e0b;color:#111827;box-shadow:0 6px 18px rgba(0,0,0,.5);cursor:pointer;max-width:94vw;white-space:nowrap}
  @media (max-width:820px){#stWalk .sw-mini{right:6px;--mmw:132px;--mmh:104px}}
  @media (max-height:560px){#stWalk .sw-mini{--mmh:100px}}
  #stWalk.m3-ride .sw-act{bottom:10px;gap:5px;max-width:62vw}
  #stWalk.m3-ride .sw-act button{padding:6px 10px;font-size:12.5px;border-radius:8px;box-shadow:0 2px 6px rgba(0,0,0,.4)}
  #stWalk.m3-ride .sw-mini{bottom:10px;--mmw:150px;--mmh:92px;opacity:.92}
  #stWalk.m3-ride .sw-mini .mm-head{padding:2px 4px}
  #stWalk.m3-ride .sw-note,#stWalk.m3-ride .sw-auto{display:none}
  #stWalk.m3-ride .sw-ctl{bottom:10px}
  #stWalk.m3-ride .sw-lite{bottom:auto;top:104px;right:10px}
  #stWalk.m3-ride .sw-stick{width:72px;height:72px;opacity:.45}
  #stWalk.m3-ride .sw-knob{width:30px;height:30px}
  #stWalk.m3-ride .sw-toast{top:103px;font-size:12.5px;padding:4px 11px}
  @media (max-width:820px){#stWalk.m3-ride .sw-mini{--mmw:112px;--mmh:72px}#stWalk.m3-ride .sw-act{max-width:56vw}}`; /* v15.78f56 乗車中は窓の景色をふさがないよう、ボタンと小さな地図を下の端へ小さく（乗り鉄の感想：景色の4割が隠れていた） */
  const stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);

  const app = () => window.jnrApp;
  const isPlay = () => { const a = app(); return !!(a && a.tour && a.tour.active && a.appMode !== 'viewer' && a.appMode !== 'live'); };
  const oniOwns = () => !!(window.JNR_ONI3D && window.JNR_ONI3D.active); // 3D鬼ごっこ（別ブランチ）が入ったらそちらにまかせる
  const qOn = () => { const a = app(), q = a && a.quest; return q && q.active && !q.finished ? q : null; };
  const cOn = () => { const a = app(), c = a && a.chase; return c && c.active && !c.finished ? c : null; };
  const anyModalOpen = () => !!document.querySelector('.start-modal:not(.hidden)');

  // ゲームで今いる駅（全駅番号）
  const curIdx = () => {
    const a = app(), t = a && a.tour, S = A(); if (!t || !S) return -1;
    if (t.currentSubStation && t.currentSubStation.idx >= 0) return t.currentSubStation.idx;
    const h = S.hubIdx && S.hubIdx[t.currentStation]; return h != null ? h : -1;
  };
  const atIdx = (idx) => {
    const t = app().tour, S = A(), row = S.all[idx]; if (!row) return false;
    if (t.currentSubStation && t.currentSubStation.idx === idx) return true;
    return row[5] === -1 && row[4] === t.currentStation && !(t.currentSubStation && t.currentSubStation.idx >= 0 && t.currentSubStation.idx !== idx);
  };
  const moving = () => { const t = app() && app().tour; return !!(t && (t.curLeg || t.tripQueue.length)); };
  const gameClock = () => { const q = qOn(), c = cOn(); const m = q ? q.simMin : c ? c.simMin : null; return m == null ? null : ((m % 1440) + 1440) % 1440; };

  // ---------- 1. 車窓（2Dの絵）を止める ----------
  const killWindow = () => {
    const a = app(); if (!a || !a.windowView) { setTimeout(killWindow, 300); return; }
    a.windowView.updateAndDraw = function () { /* v15.74z9 車窓の絵は廃止（3Dの車窓へ） */ };
    a.windowView.capturePhoto = function () { return null; };
  };

  // ---------- 2. 3Dに入る ----------
  let enterClock = null; // 最後にゲームとそろえた3Dの時刻
  const enter3D = (idx, opt) => {
    const S = A(); if (!S || !S.all[idx]) return;
    hideBar();
    const ck = opt && opt.clock != null ? opt.clock : (isPlay() ? gameClock() : null);
    walk.start(idx, ck != null ? { clock: ck } : undefined);
  };
  window.JNR_MAIN3D = { enter3D };

  // 乗った区間をゲームへ（乗りつぶしの色・やりくりの運賃と時計・逃走の鬼と時計）
  const carOf = (tr) => {
    const a = app(), wv = a && a.windowView; if (!tr || !wv) return null;
    const ok = (k) => { try { return wv.getCarriageSpec && (wv.setCarriage(k, true), wv.carriage === k) ? k : null; } catch (_e) { return null; } };
    if (/新幹線/.test(tr.typeLabel || '') || /shinkansen/.test(tr.car || '')) return ok('shinkansen_0');
    if (tr.car === 'bluetrain' || /寝台/.test(tr.typeLabel || '')) return ok('bluetrain');
    if (tr.car === 'limited' || /特急/.test(tr.typeLabel || '')) return ok('limited');
    if (tr.car === 'retro' || /急行/.test(tr.typeLabel || '') || tr.type === 'exp') return ok('retro');
    if (tr.car === 'shonan') return ok('shonan');
    return ok('kiha');
  };
  const syncRide = (fromIdx, toIdx, tr) => {
    const a = app(), t = a && a.tour; if (!isPlay() || !t || oniOwns() || toIdx == null || toIdx < 0 || fromIdx === toIdx) return null;
    const q = qOn(), c = cOn();
    const before = { m: q ? q.money : c ? c.money : null, t: q ? q.simMin : c ? c.simMin : null, edges: t.riddenEdges.size };
    if (!atIdx(fromIdx) && !moving()) t.warpToAnyStation(fromIdx);
    carOf(tr);
    t.autoTour = false;
    t.embarkToAnyStation(toIdx);
    if (t.curLeg || t.tripQueue.length) t.skipCurrentTrip();
    // 3Dで過ごした時間（待ち時間・停車）がゲームの時計より長ければ、その分も進める
    if (enterClock != null && walk.clock != null) {
      const el3 = (((walk.clock - enterClock) % 1440) + 1440) % 1440;
      const q2 = qOn(), c2 = cOn();
      const used = q2 && before.t != null ? q2.simMin - before.t : c2 && before.t != null ? c2.simMin - before.t : 0;
      const extra = el3 - used;
      if (extra > 0.5 && extra < 1440) { if (q2) q2.simMin += extra; else if (c2 && c2._advanceWorldByMinutes) c2._advanceWorldByMinutes(extra); }
      if (q2 && q2.refreshHud) q2.refreshHud(); if (c2 && c2.refreshHud) c2.refreshHud();
    }
    enterClock = walk.clock;
    const q3 = a.quest, c3 = a.chase;
    const after = { m: q && q3 ? q3.money : c && c3 ? c3.money : null, edges: t.riddenEdges.size };
    const done = !!((q && q3 && (q3.finished || q3.pausedForSos)) || (c && c3 && c3.finished));
    return { fare: before.m != null && after.m != null ? before.m - after.m : null, money: after.m, newEdges: after.edges - before.edges, done };
  };
  const syncNote = (r) => {
    if (!r) return '';
    const a = app(), parts = [];
    if (a.appMode === 'tour') parts.push(r.newEdges > 0 ? `🛤 乗りつぶし +${r.newEdges}区間` : '🛤 乗った区間はもう乗りつぶし済み');
    if (r.fare != null) parts.push(`💴 運賃 −¥${Math.max(0, Math.round(r.fare)).toLocaleString()}（のこり ¥${Math.round(r.money).toLocaleString()}）`);
    return parts.join('　');
  };

  // 3Dの列車で着いた → ゲームに区間を入れる（降りた駅で3Dが続く）
  const oStart = walk.start.bind(walk);
  walk.start = function (stIdx, opt) {
    let note = '';
    if (opt && opt.arrive && this.ctx && isPlay()) {
      const r = syncRide(this.ctx.stIdx, stIdx, opt.arrive.tr);
      if (r && r.done) { suspendEnd(); showMapAfterGame(); return; }
      note = syncNote(r);
    }
    oStart(stIdx, opt);
    if (!this.open) return;
    if (!(opt && opt.arrive)) enterClock = this.clock;
    addMini();
    if (note) setTimeout(() => { if (this.open && this._toast) this._toast(esc(note), 4200); }, 1400);
  };
  // 途中で「地図の旅へ」：ゲーム中は、その駅まで乗ったことにして地図へ
  const oHand = walk._handoffAt.bind(walk);
  walk._handoffAt = function (stIdx, minute, tr) {
    if (!isPlay() || oniOwns()) return oHand(stIdx, minute, tr);
    const from = this.ctx && this.ctx.stIdx;
    this.close();
    const r = syncRide(from, stIdx, tr);
    showMapAfterGame(r);
  };
  const oClose = walk.close.bind(walk);
  walk.close = function () {
    const wasOpen = this.open;
    oClose();
    if (wasOpen) { suspendEnd(); mmStop(); }
  };
  const showMapAfterGame = (r) => {
    const a = app(), t = a && a.tour;
    if (t) { t.refreshUI(); a.flyTo(t.playerLat, t.playerLon, Math.max(a.zoom, 140)); }
    if (r && t) { const n = syncNote(r); if (n) t.pushToast(n, 'gold'); }
  };

  // ---------- 3. 3Dの中の小さな地図 ----------
  // 駅のキー（主な駅の名前、または小駅 '#m'+番号）→ 位置と名前
  const keyLL = (k) => { if (typeof k === 'string' && k.startsWith('#m')) { const r = A().all[+k.slice(2)]; return r && { lat: r[1], lon: r[2], label: r[0] }; } const a = app(), st = a && a.tour && a.tour.data && a.tour.data.stations; return st && st[k]; };
  let mmTimer = null, mmZoom = Number(LS.get('jnr_mm_zoom', 300)) || 300, rideFrom = null;
  const posNow = () => {
    const S = A(), w = walk, ctx = w.ctx; if (!S || !ctx) return null;
    const here = S.all[ctx.stIdx];
    const c = w.cine, R = c && c.R;
    if (R && R.stop && keyLL(R.stop.st)) {
      const nx = keyLL(R.stop.st);
      if (!rideFrom || rideFrom.R !== R || rideFrom.st !== R.stop.st) {
        const prev = rideFrom && rideFrom.R === R && rideFrom.st && keyLL(rideFrom.st) ? keyLL(rideFrom.st) : { lat: here[1], lon: here[2] };
        rideFrom = { R, st: R.stop.st, lat: prev.lat, lon: prev.lon, t0: w.clock };
      }
      const arr = ((R.stop.arr % 1440) + 1440) % 1440, tot = (((arr - rideFrom.t0) % 1440) + 1440) % 1440, el = (((w.clock - rideFrom.t0) % 1440) + 1440) % 1440;
      const f = R.mode === 'stopped' ? 1 : tot > 0.2 ? Math.max(0, Math.min(1, el / tot)) : 0;
      return { lat: rideFrom.lat + (nx.lat - rideFrom.lat) * f, lon: rideFrom.lon + (nx.lon - rideFrom.lon) * f, ride: true };
    }
    rideFrom = null;
    return { lat: here[1], lon: here[2], ride: false };
  };
  const gameLine = () => {
    const a = app(); if (!isPlay()) return '';
    const q = qOn(), c = cOn(), t = a.tour;
    if (q) return `💴 ¥${Math.round(q.money).toLocaleString()}　🏁 ${esc(q.goalName || '')}`;
    if (c) return `🏃 ¥${Math.round(c.money).toLocaleString()}　${c.huntersReleased ? `👹 鬼まで約${Math.round(c.dangerDistKm || 0)}km` : '👹 鬼はまだ待機中'}`;
    if (a.appMode === 'tour') { let n = 0; try { n = t.getStats().pct || 0; } catch (_e) { /* なし */ } return `🛤 乗りつぶし ${t.riddenEdges.size}区間${n ? `（${Number(n).toFixed(1)}%）` : ''}`; }
    return '';
  };
  const addMini = () => {
    const root = walk.root; if (!root || root.querySelector('.sw-mini')) return;
    const box = el('div', { className: 'sw-mini' + (LS.get('jnr_mm_fold', '0') === '1' ? ' folded' : '') },
      `<div class="mm-head"><button class="mm-fold" title="小さな地図をたたむ／ひらく">🗺</button><b class="mm-t">地図</b><span class="mm-zoom"><button class="mm-out" title="広く">−</button> <button class="mm-in" title="近く">＋</button></span><button class="mm-big" title="地図を大きく見る">地図⤢</button></div><canvas></canvas><div class="mm-game"></div>`);
    root.appendChild(box);
    ['pointerdown', 'touchstart', 'mousedown'].forEach((ev) => box.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));
    box.querySelector('.mm-fold').addEventListener('click', (e) => { e.stopPropagation(); const f = box.classList.toggle('folded'); LS.set('jnr_mm_fold', f ? '1' : '0'); });
    box.querySelector('.mm-in').addEventListener('click', (e) => { e.stopPropagation(); mmZoom = Math.min(2400, mmZoom * 1.6); LS.set('jnr_mm_zoom', mmZoom); });
    box.querySelector('.mm-out').addEventListener('click', (e) => { e.stopPropagation(); mmZoom = Math.max(40, mmZoom / 1.6); LS.set('jnr_mm_zoom', mmZoom); });
    box.querySelector('.mm-big').addEventListener('click', (e) => { e.stopPropagation(); suspend(); });
    box.querySelector('canvas').addEventListener('click', (e) => { e.stopPropagation(); suspend(); });
    mmStart();
  };
  const mmStop = () => { if (mmTimer) clearInterval(mmTimer); mmTimer = null; };
  const mmStart = () => { mmStop(); mmTimer = setInterval(mmTick, 250); mmTick(); };
  const mmTick = () => {
    const a = app(), root = walk.root; if (!walk.open || !root || !a) { mmStop(); return; }
    if (walk._m3Susp) return;
    const box = root.querySelector('.sw-mini'); if (!box) return;
    { // 乗車中は、乗った駅の名前と発車標を出したままにしない
      const R = walk.cine && walk.cine.R, ti = root.querySelector('.sw-title'), dp = root.querySelector('.sw-deps'), tn = ti && ti.firstChild;
      if (ti && !ti.dataset.orig && tn && tn.nodeType === 3) ti.dataset.orig = tn.textContent;
      if (tn && tn.nodeType === 3) { const want = R ? `🚃 ${walk.state && walk.state.pick ? (walk._rideName ? walk._rideName() : walk.state.pick.tr.name) : ''}に乗車中 ` : ti.dataset.orig; if (tn.textContent !== want) tn.textContent = want; }
      if (dp) dp.style.display = walk.cine ? 'none' : ''; root.classList.toggle('m3-ride', !!R);
      const sm = ti && ti.querySelector('small'); if (sm) sm.style.display = R ? 'none' : '';
    }
    const p = posNow(); if (!p) return;
    // 地図のカメラをいまいる所に（地図は3Dの下で描かれ続けている）
    a.followTrain = null; a.animCam = null;
    a.camLat = p.lat; a.camLon = p.lon; a.zoom = Math.max(a.minZoom || 1, Math.min(a.maxZoom || 1e9, mmZoom));
    const t = box.querySelector('.mm-t'); t.textContent = p.ride && walk.cine && walk.cine.R && walk.cine.R.stop ? `🚃 つぎ ${(keyLL(walk.cine.R.stop.st) || {}).label || ''}` : `📍 ${walk.ctx.name}駅`;
    const g = box.querySelector('.mm-game'), gl = gameLine(); g.textContent = gl; g.style.display = gl && !box.classList.contains('folded') ? '' : 'none';
    if (box.classList.contains('folded')) return;
    const cv = box.querySelector('canvas'), src = document.getElementById('mapCanvas'); if (!src || !src.width) return;
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g2 = cv.getContext('2d');
    const sr = src.getBoundingClientRect(), k = sr.width ? src.width / sr.width : 1;
    const sw = r.width * k, sh = r.height * k, sx = src.width / 2 - sw / 2, sy = src.height / 2 - sh / 2;
    g2.fillStyle = '#0b1220'; g2.fillRect(0, 0, W, H);
    try { g2.drawImage(src, sx, sy, sw, sh, 0, 0, W, H); } catch (_e) { /* 地図がまだ */ }
    // 自分の位置
    const cx = W / 2, cy = H / 2, pulse = 0.5 + 0.5 * Math.sin(performance.now() / 260);
    g2.beginPath(); g2.arc(cx, cy, (7 + pulse * 4) * dpr, 0, Math.PI * 2); g2.fillStyle = 'rgba(239,68,68,.25)'; g2.fill();
    g2.beginPath(); g2.arc(cx, cy, 4.5 * dpr, 0, Math.PI * 2); g2.fillStyle = '#ef4444'; g2.fill(); g2.lineWidth = 2 * dpr; g2.strokeStyle = '#fff'; g2.stroke();
  };

  // ---------- 4. 地図を大きく ⇄ 3Dにもどる ----------
  const back = el('button', { id: 'm3Back' });
  const suspend = () => {
    if (!walk.open || walk._m3Susp) return;
    walk._m3Susp = true;
    cancelAnimationFrame(walk.raf);
    walk.root.style.display = 'none';
    const a = app(), p = posNow();
    if (a && p) a.flyTo(p.lat, p.lon, Math.max(120, Math.min(mmZoom, 400)));
    back.textContent = `🚉 3Dにもどる（${walk.ctx.name}駅${walk.cine ? '・乗車中' : ''}）`;
    back.style.display = 'block';
    hideBar();
  };
  const resume = () => {
    if (!walk._m3Susp) return;
    walk._m3Susp = false; back.style.display = 'none';
    if (!walk.open) return;
    walk.root.style.display = '';
    if (walk._resize) walk._resize();
    walk._loop();
  };
  const suspendEnd = () => { walk._m3Susp = false; back.style.display = 'none'; };
  back.addEventListener('click', resume);
  window.addEventListener('keydown', (e) => { if (walk._m3Susp && (e.key === 'Escape' || e.key === 'm' || e.key === 'M')) resume(); else if (walk.open && !walk._m3Susp && (e.key === 'm' || e.key === 'M') && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) suspend(); });

  // ---------- 5. ゲーム中の地図：駅に入る大ボタン ----------
  const bar = el('div', { id: 'm3Bar' });
  let target = null; // 地図でタップした駅
  const hideBar = () => { bar.style.display = 'none'; };
  const fabOrig = () => document.getElementById('swEnterFab');
  const renderBar = () => {
    const a = app(), S = A();
    const show = a && S && isPlay() && !walk.open && !moving() && !anyModalOpen() && !oniOwns();
    if (!show) { hideBar(); return; }
    const ci = curIdx(); if (ci < 0) { hideBar(); return; }
    const f = fabOrig(); if (f) f.style.display = 'none';
    const cur = S.all[ci][0], tg = target != null && target !== ci && S.all[target] ? S.all[target][0] : null;
    const firstRide = a.appMode === 'tour' && a.tour.riddenEdges.size === 0;
    const key = `${ci}|${target}|${a.appMode}|${firstRide}`;
    if (bar.dataset.key !== key) {
      bar.dataset.key = key; bar.innerHTML = '';
      const add = (cls, txt, fn) => { const b = el('button', { className: cls, textContent: txt }); b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); bar.appendChild(b); };
      if (tg && a.appMode === 'tour') add('m3-main', `🚶 ${tg}駅から乗りつぶしを始める（3D）`, () => { const i = target; target = null; a.tour.warpToAnyStation(i); enter3D(i); });
      add(tg && a.appMode === 'tour' ? 'm3-sub' : 'm3-main', `🚶 ${cur}駅に入って列車に乗る（3D）`, () => { target = null; enter3D(curIdx()); });
      if (tg) add('m3-sub', `🗺 地図の旅で ${tg}駅へ向かう`, () => { const i = target; target = null; hideBar(); a.tour.autoTour = false; a.tour.embarkToAnyStation(i); });
      if (tg) add('m3-x', '✕ えらび直す', () => { target = null; renderBar(); });
    }
    bar.style.display = 'flex';
  };
  const barHook = () => {
    const a = app(); if (!a || !a.tour || !document.body || typeof a._handleTap !== 'function') { setTimeout(barHook, 300); return; }
    document.body.appendChild(bar); document.body.appendChild(back);
    // ゲーム中に駅をタップ：すぐ発車せず、「3Dで入る／地図の旅で向かう」をえらぶ
    const oTap = a._handleTap.bind(a);
    a._handleTap = function (mx, my) {
      if (isPlay() && !moving() && !oniOwns()) {
        const hit = this._hitTest(mx, my);
        if (hit && hit.kind === 'allStation') {
          if (walk._m3Susp && walk.cine) { this.tour.pushToast('🚃 いまは3Dで乗車中です。「🚉 3Dにもどる」から降りてください', 'info'); return; }
          if (walk._m3Susp) { walk.close(); }
          target = hit.item; bar.dataset.key = ''; renderBar(); this.audio.playClick(); return;
        }
      }
      if (walk._m3Susp && isPlay() && walk.cine) { const hit = this._hitTest(mx, my); if (hit && hit.kind === 'line') { this.tour.pushToast('🚃 いまは3Dで乗車中です。「🚉 3Dにもどる」から降りてください', 'info'); return; } }
      return oTap(mx, my);
    };
    // 3Dの間はゲームの時計を止める（3Dの時計で進める）。地図の旅が始まったら3Dは閉じる
    const oUp = a.tour.update.bind(a.tour);
    a.tour.update = function (dt, sp) {
      if (walk.open && !walk._m3Susp && this.active) return;
      if (walk.open && walk._m3Susp && (this.curLeg || this.tripQueue.length)) walk.close();
      return oUp(dt, sp);
    };
    // やりくり・逃走：ステージが決まったら、そのスタート駅から3Dで始める
    const wrapLaunch = (obj, m) => { if (!obj || typeof obj[m] !== 'function') return; const o = obj[m].bind(obj); obj[m] = (...args) => { const r = o(...args); setTimeout(() => { if (isPlay() && !walk.open && !moving() && !anyModalOpen() && curIdx() >= 0 && !oniOwns()) enter3D(curIdx()); }, 900); return r; }; };
    wrapLaunch(a.quest, '_launchQuest'); wrapLaunch(a.chase, '_launchChase');
    setInterval(renderBar, 400);
    document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.app-mode-btn,[data-pickmode]')) { target = null; bar.dataset.key = ''; } }, true);
  };

  const boot = () => { killWindow(); barHook(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0)); else setTimeout(boot, 0);
})();
