// v15.78d3 旅の記録を一本に：お題をつけない自由な旅でも、3Dで乗った区間は乗りつぶしの地図に塗られ、
//  通った駅の名物駅弁・記念硬券も手に入る（乗りつぶしの記録 jnr1981 の tour のセーブにそのまま入る）。
//  旅の手帳に、乗った線・駅弁・硬券・車窓クイズをまとめて出す。
(function () {
  'use strict';
  const W = () => window.JNR_STATION_WALK;
  const S = () => window.JNR_1981_ALL_STATIONS;
  const app = () => window.jnrApp;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isPlay = () => { const a = app(); return !!(a && a.tour && a.tour.active && a.appMode !== 'viewer' && a.appMode !== 'live'); };

  // 全駅番号 → 主な駅のキー（小駅は、あいだにある2つの主な駅）
  const keysOf = (idx) => { const r = S().all[idx]; if (!r) return []; if (r[5] === -1) return [r[4]]; return String(r[4] || '').split('|').filter(Boolean); };
  // 主な駅 u→v の区間（となりでなければ近い道をさがす）
  const pathEdges = (t, u, v) => {
    if (u === v) return [];
    const d = (t.adj[u] || []).find((e) => e.to === v); if (d) return [{ ek: d.edgeKey, to: v }];
    const prev = { [u]: null }, q = [u]; let found = false;
    for (let h = 0; h < q.length && q.length < 4000; h++) { const x = q[h]; for (const e of t.adj[x] || []) { if (e.to in prev) continue; prev[e.to] = { x, ek: e.edgeKey }; if (e.to === v) { found = true; break; } q.push(e.to); } if (found) break; }
    if (!found) return [];
    const out = []; let y = v; while (prev[y]) { out.unshift({ ek: prev[y].ek, to: y }); y = prev[y].x; }
    return out.length <= 14 ? out : [];
  };
  const record = (fromIdx, toIdx, tr) => {
    const a = app(), t = a && a.tour; if (!t || !t.adj || fromIdx == null || toIdx == null || fromIdx === toIdx) return null;
    const fk = keysOf(fromIdx), tk = keysOf(toIdx); if (!fk.length || !tk.length) return null;
    const stops = (tr && tr.stops ? tr.stops.map((q) => q.st) : []);
    let best = null;
    fk.forEach((f) => tk.forEach((g) => { const i = stops.indexOf(f), j = stops.indexOf(g); if (i >= 0 && j >= 0 && i !== j) { const sc = Math.abs(j - i); if (!best || sc < best.sc) best = { i, j, sc }; } }));
    let seq;
    if (best) { seq = best.i < best.j ? stops.slice(best.i, best.j + 1) : stops.slice(best.j, best.i + 1).reverse(); }
    else seq = [fk[0], tk[0]];
    // 小駅が端なら、その小駅のある区間も入れる
    if (fk.length === 2 && !seq.includes(fk[0])) seq.unshift(fk[0]); if (fk.length === 2 && !seq.includes(fk[1])) seq.unshift(fk[1]);
    if (tk.length === 2 && !seq.includes(tk[0])) seq.push(tk[0]); if (tk.length === 2 && !seq.includes(tk[1])) seq.push(tk[1]);
    const before = t.riddenEdges.size, eb0 = t.gotEkiben.size, tk0 = t.gotTickets.size;
    for (let k = 0; k + 1 < seq.length; k++) for (const e of pathEdges(t, seq[k], seq[k + 1])) { t.riddenEdges.add(e.ek); t.visitedStations.add(e.to); }
    seq.forEach((st) => { if (t.data.stations[st]) { t.visitedStations.add(st); try { t._checkStationCollectibles(st, true); } catch (_e) { /* なし */ } } });
    try { t._recomputeCompletedLines(true); } catch (_e) { /* なし */ }
    t.save();
    let pct = 0; try { pct = t.getStats().pct; } catch (_e) { /* なし */ }
    return { edges: t.riddenEdges.size - before, eb: t.gotEkiben.size - eb0, tk: t.gotTickets.size - tk0, pct };
  };

  const hook = () => {
    const w = W(), a = app(); if (!w || !a || !a.tour || !a.tour.adj) { setTimeout(hook, 300); return; }
    const oStart = w.start.bind(w);
    w.start = function (idx, opt) {
      const from = this.ctx ? this.ctx.stIdx : null;
      const free = !isPlay() && !(window.JNR_ONI3D && window.JNR_ONI3D.active);
      const r = oStart(idx, opt);
      if (free && opt && opt.arrive && from != null && this.open) {
        const res = record(from, idx, opt.arrive.tr);
        if (res && (res.edges > 0 || res.eb > 0 || res.tk > 0)) {
          const parts = [];
          if (res.edges > 0) parts.push(`🛤 乗った線 +${res.edges}区間（全線の${res.pct.toFixed(1)}%）`);
          if (res.eb > 0) parts.push(`🍱 名物駅弁 +${res.eb}`);
          if (res.tk > 0) parts.push(`🎫 記念硬券 +${res.tk}`);
          setTimeout(() => { if (this.open && this._toast) this._toast(esc(parts.join('　')) + '（旅の手帳に記録）', 4600); }, 2600);
        }
      }
      return r;
    };
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hook, 0)); else setTimeout(hook, 0);

  // 手帳の上に出す「旅のまとめ」（ride_play.js の手帳から呼ぶ）
  window.JNR_BOOK_SUMMARY = () => {
    const a = app(), t = a && a.tour; let st = null; try { st = t && t.getStats(); } catch (_e) { st = null; }
    const pl = window.JNR_PLAY, qz = pl && pl.B && pl.B.quiz;
    const J = window.JNR_JOURNEY && window.JNR_JOURNEY.J;
    if (!st) return '';
    return `<div class="num" style="font-size:14px;line-height:1.7">🛤 乗った線 <b>${st.riddenKm.toFixed(0)}km</b> / ${Math.round(st.totalKm).toLocaleString()}km（${st.pct.toFixed(1)}%・完乗 ${st.compLines}/${st.totalLines}線）<br>`
      + `🚉 降りた駅 ${t.visitedStations.size}駅　🍱 名物駅弁 ${st.ekibenCount}/${st.ekibenTotal}　🎫 記念硬券 ${st.ticketCount}/${st.ticketTotal}`
      + `${qz ? `　🧠 車窓クイズ ${qz.ok}/${qz.n}問正解` : ''}${J && J.last ? `<br>⏩ 最後に立った駅：${esc(J.last.name)}` : ''}<br>`
      + '<span style="color:#78716c">称号：' + esc(st.rank) + '</span>　<button data-mapbook="1" style="border:0;border-radius:999px;background:#b45309;color:#fff;padding:3px 10px;cursor:pointer">🗺 乗った線を地図で見る</button></div>';
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-mapbook]'); if (!b) return;
    const m = document.getElementById('jnrPlay'); if (m) m.remove();
    const w = W(); if (w && w.open) w.close();
    if (window.JNR_JOURNEY) window.JNR_JOURNEY.close();
    const bt = document.getElementById('btnModeTour'); if (bt) bt.click();
    const ti = document.getElementById('tourIntroModal'); if (ti) ti.classList.add('hidden');
  });
})();
