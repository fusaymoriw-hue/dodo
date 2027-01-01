// 体験版（東京駅だけ）の入口と終わり。全部入りの版の地図・ダイヤの代わりに、東京駅を出る列車だけを渡す
(function () {
  'use strict';
  const TK = window.__TK, TR = window.JNR_TRIAL, D = window.JNR_1981_DATA, K = window.JNR_KARUI, W = window.JNR_STATION_WALK, byId = Object.fromEntries(D.lines.map((l) => [l.id, l])), $ = (s) => document.querySelector(s);
  TK.dirs.forEach((d) => { d.line = byId[d.line.id]; });
  window.jnrApp = { tour: { getStationDirections: () => TK.dirs }, liveRail: { routeFinder: { depIndex: { [TR.hub]: TK.dep.map(([i, k]) => ({ tr: TK.trains[i], stopIdx: k })) }, edgeLocalIndex: {} } } };
  const tick = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); requestAnimationFrame ? setTimeout(() => c.port2.postMessage(0), 20) : c.port2.postMessage(0); });
  const bar = (k, t) => { $('#tkBar i').style.width = `${Math.round(k * 100)}%`; if (t) $('#tkMsg').textContent = t; };
  let t0 = 0, busy = false;
  // 組み立てが終わってから、絵を出して動かし始める（window.JNR_TRIAL_GO は start() の最後に呼ばれる）
  window.JNR_TRIAL_GO = async (w) => {
    try { bar(0.35, '絵の描き方を準備しています'); await K.warm(w, (k, k2) => bar(0.35 + 0.35 * k + 0.25 * (k2 || 0))); bar(0.97, 'まもなく はいります'); await tick(); } catch (e) { console.error(e); }
    K.stat.ready = Math.round(performance.now() - t0); w._loop(); document.body.classList.add('tk-in'); $('#tkTop').hidden = true; busy = false;
  };
  const enter = async (clock) => {
    if (busy) return; busy = true; t0 = performance.now(); K.stat = {}; K.mark('0'); $('#tkTop').hidden = false; $('#tkPick').hidden = true; $('#tkLoad').hidden = false; $('#tkEnd').hidden = true; bar(0.05, '東京駅を組み立てています'); await tick(); await tick(); K.mark('wait');
    W.start(TR.idx, { clock });
  };
  const show = (id) => { document.body.classList.remove('tk-in'); $('#tkTop').hidden = false; for (const q of ['tkPick', 'tkLoad', 'tkEnd']) $('#' + q).hidden = q !== id; };
  document.querySelectorAll('[data-clock]').forEach((b) => b.addEventListener('click', () => enter(+b.dataset.clock)));
  $('#tkAgain').addEventListener('click', () => show('tkPick'));
  const close = W.close.bind(W); W.close = () => { close(); if (!$('#tkEnd').dataset.hold) show('tkPick'); };
  // 乗って、席に着いて、列車が動き出したら、体験版はそこまで
  window.JNR_TRIAL_RIDE = (w) => {
    const t = w.train; if (!t || t.state === 'depart') return; t.state = 'depart'; t.t = 0; t.v = 0; const d = w.state.pick; W._k.SE.rumble(8);
    $('#tkEndT').textContent = `${d && d.tr.dest ? (/回り$/.test(d.tr.dest) ? `山手線 ${d.tr.dest}の電車は` : `${d.tr.dest}行は`) : '列車は'}、東京駅を発車しました`;
    setTimeout(() => { if (w.open) document.body.classList.add('tk-fade'); }, 8200);
    setTimeout(() => { if (!w.open) return; $('#tkEnd').dataset.hold = 1; W.close(); delete $('#tkEnd').dataset.hold; show('tkEnd'); document.body.classList.remove('tk-fade'); }, 10200);
  };
  window.JNR_TRIAL_ENTER = enter; $('#tkPick').hidden = false; $('#tkBoot').hidden = true;
})();
