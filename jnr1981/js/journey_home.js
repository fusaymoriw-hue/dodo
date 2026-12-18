// v15.78d1 旅の入口：このゲームの中心は「駅に立つ → 列車に乗る → 車窓をながめる」。
//  ・最初の画面を「どこの駅から旅を始める？」にする（駅に立つ／景色の区間に乗る／前回の続き）
//  ・ほかの遊び（やりくり・鬼ごっこ・乗りつぶし・乗り継ぎ・クイズ・24hダイヤ・地図）は「旅のお題・旅の道具」として下にならべる
//  ・上の5つのモード切替はかくし、「🏠 旅の入口」からいつでも戻れる
(function () {
  'use strict';
  const LSK = 'jnr1981_journey_v1';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hm = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  const load = () => { try { return JSON.parse(localStorage.getItem(LSK) || '{}') || {}; } catch (_e) { return {}; } };
  const J = Object.assign({ last: null, recent: [], tod: 'now' }, load());
  const save = () => { try { localStorage.setItem(LSK, JSON.stringify(J)); } catch (_e) { /* 保存できなくても遊べる */ } };
  const S = () => window.JNR_1981_ALL_STATIONS;
  const W = () => window.JNR_STATION_WALK;
  const P = () => window.JNR_PLAY;
  const app = () => window.jnrApp;

  const css = `
  .app-mode-switch,#btnToggleWindow{display:none!important}
  #jhHome{position:fixed;inset:0;z-index:9400;display:none;overflow:auto;-webkit-overflow-scrolling:touch;color:#f8fafc;
    background:linear-gradient(180deg,rgba(12,18,32,.97),rgba(30,22,12,.97));font-family:inherit}
  #jhHome.on{display:block}
  #jhHome .jh-wrap{max-width:980px;margin:0 auto;padding:18px 16px 40px}
  #jhHome .jh-top{display:flex;align-items:flex-start;gap:10px}
  #jhHome .jh-top h1{flex:1;margin:0;font-size:24px;line-height:1.3;color:#fde68a;letter-spacing:.02em}
  #jhHome .jh-top h1 small{display:block;font-size:13px;color:#cbd5e1;font-weight:500;margin-top:4px;letter-spacing:0}
  #jhHome .jh-x{border:0;border-radius:999px;background:#334155;color:#e2e8f0;padding:8px 14px;font-size:13px;cursor:pointer;white-space:nowrap}
  #jhHome .jh-loop{margin:10px 0 14px;font-size:14px;color:#e2e8f0;line-height:1.6}
  #jhHome .jh-loop b{color:#fbbf24}
  #jhHome .jh-main{display:grid;grid-template-columns:1.25fr 1fr;gap:12px}
  #jhHome .jh-card{background:rgba(30,41,59,.85);border:1px solid rgba(251,191,36,.35);border-radius:16px;padding:14px}
  #jhHome .jh-card h2{margin:0 0 8px;font-size:18px;color:#fbbf24}
  #jhHome .jh-card p{margin:0 0 8px;font-size:13px;color:#cbd5e1;line-height:1.5}
  #jhHome .jh-search{display:flex;gap:6px}
  #jhHome .jh-search input{flex:1;min-width:0;font-size:18px;padding:10px 12px;border-radius:10px;border:2px solid #f59e0b;background:#0f172a;color:#fff}
  #jhHome .jh-sug{margin-top:6px;display:flex;flex-direction:column;gap:4px;max-height:220px;overflow:auto}
  #jhHome .jh-sug button{text-align:left;border:0;border-radius:10px;background:#1e293b;color:#f8fafc;padding:9px 12px;font-size:15px;cursor:pointer}
  #jhHome .jh-sug button:hover,#jhHome .jh-sug button:focus{background:#f59e0b;color:#111827}
  #jhHome .jh-sug button small{color:#94a3b8;margin-left:6px;font-size:12px}
  #jhHome .jh-sug button:hover small{color:#1f2937}
  #jhHome .jh-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  #jhHome .jh-chips button{border:0;border-radius:999px;background:#334155;color:#fde68a;padding:7px 12px;font-size:14px;cursor:pointer}
  #jhHome .jh-chips button.on{background:#f59e0b;color:#111827;font-weight:800}
  #jhHome .jh-lbl{font-size:12px;color:#94a3b8;margin:10px 0 0}
  #jhHome .jh-big{display:block;width:100%;border:0;border-radius:14px;background:#f59e0b;color:#111827;font-size:17px;font-weight:800;padding:13px 14px;cursor:pointer;text-align:left;margin-bottom:8px}
  #jhHome .jh-big small{display:block;font-size:12px;font-weight:600;color:#3b2f13;margin-top:2px}
  #jhHome .jh-big.sub{background:#1e293b;color:#fde68a;border:1px solid #475569}
  #jhHome .jh-big.sub small{color:#94a3b8}
  #jhHome .jh-routes{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;margin-top:6px}
  #jhHome .jh-routes button{border:0;border-radius:12px;background:#0f172a;color:#f8fafc;padding:10px 11px;text-align:left;cursor:pointer;border:1px solid #334155;font-size:14px;line-height:1.4}
  #jhHome .jh-routes button b{color:#fbbf24}
  #jhHome .jh-routes button small{display:block;color:#94a3b8;font-size:12px}
  #jhHome .jh-routes button.done{border-color:#22c55e}
  #jhHome .jh-routes button.done b::after{content:' ✔';color:#22c55e}
  #jhHome .jh-sec{margin:18px 0 6px;font-size:15px;color:#fde68a;font-weight:800}
  #jhHome .jh-sec small{font-weight:500;color:#94a3b8;font-size:12px;margin-left:6px}
  #jhHome .jh-modes{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}
  #jhHome .jh-modes button{border:1px solid #475569;border-radius:12px;background:rgba(15,23,42,.9);color:#e2e8f0;padding:10px 12px;text-align:left;cursor:pointer;font-size:14px;line-height:1.4}
  #jhHome .jh-modes button b{color:#f8fafc}
  #jhHome .jh-modes button small{display:block;color:#94a3b8;font-size:12px}
  #jhHomeBtn{border:0;border-radius:999px;background:#f59e0b;color:#111827;font-weight:800;padding:6px 12px;cursor:pointer;font-size:14px}
  #stWalk .jh-in3d{position:absolute;left:8px;top:106px;z-index:7;border:0;border-radius:999px;background:rgba(17,24,39,.8);color:#fde68a;font-size:13px;padding:6px 11px;cursor:pointer}
  @media (max-width:720px){#stWalk .jh-in3d{top:auto;bottom:162px}#jhHome .jh-main{grid-template-columns:1fr}#jhHome .jh-top h1{font-size:19px}#jhHome .jh-wrap{padding:12px 10px 32px}}`;

  // ---------- 駅をさがす ----------
  const segText = (row) => {
    if (row[5] === -1) return '';
    const seg = String(row[4] || '').split('|').filter(Boolean);
    return seg.length === 2 ? `${seg[0]}〜${seg[1]}の間` : seg[0] ? `${seg[0]}の近く` : '';
  };
  const findIdx = (q, max) => {
    const A = S(); if (!A || !q) return [];
    const out = [], pre = [], mid = [];
    A.all.forEach((r, i) => { const n = r[0]; if (n === q) out.push(i); else if (n.startsWith(q)) pre.push(i); else if (n.includes(q)) mid.push(i); });
    const hubFirst = (a, b) => (A.all[a][5] === -1 ? 0 : 1) - (A.all[b][5] === -1 ? 0 : 1);
    return out.sort(hubFirst).concat(pre.sort(hubFirst), mid.sort(hubFirst)).slice(0, max || 12);
  };
  const hubOf = (name) => { const A = S(); if (!A) return -1; let i = A.all.findIndex((r) => r[0] === name && r[5] === -1); if (i < 0) i = A.all.findIndex((r) => r[0] === name); return i; };

  // 時間帯（景色の見え方が変わる）
  const TODS = [['now', 'いまの時刻', null], ['morning', '🌅 朝 7時', 7 * 60], ['noon', '☀ 昼 11時', 11 * 60], ['eve', '🌇 夕方 16時半', 16 * 60 + 30], ['night', '🌙 夜 20時', 20 * 60]];
  const todClock = () => { const t = TODS.find((x) => x[0] === J.tod); return t ? t[2] : null; };

  const H = window.JNR_JOURNEY = { J };
  H.standAt = (idx, clock) => {
    const w = W(), A = S(); if (!w || !A || !A.all[idx]) return;
    H.close();
    const ck = clock != null ? clock : todClock();
    if (w.open) w.close();
    if (window.JNR_MAIN3D && window.JNR_MAIN3D.enter3D) window.JNR_MAIN3D.enter3D(idx, ck != null ? { clock: ck } : undefined);
    else w.start(idx, ck != null ? { clock: ck } : undefined);
  };
  const remember = (idx, clock) => {
    const A = S(); if (!A || !A.all[idx]) return;
    J.last = { idx, name: A.all[idx][0], clock: clock != null ? clock : null, at: Date.now() };
    J.recent = [idx].concat((J.recent || []).filter((x) => x !== idx)).slice(0, 6);
    save();
  };

  // ---------- 画面 ----------
  let root = null;
  const pickMode = (m) => { const c = document.querySelector(`#welcomeModal .welcome-mode-card[data-pickmode="${m}"]`); H.close(); if (c) c.click(); };
  const MODES = [
    ['quest', '💴 お小遣いで目的地へ', 'やりくり旅：決まったお金で特急と普通を使い分け、時間までにゴールの駅へ。'],
    ['chase', '🚨 追われながら旅をする', '鬼ごっこ：追ってくる鬼から逃げつつ、乗りついでゴールへ。'],
    ['tour', '🎫 全部の線に乗る', '乗りつぶし：乗った線路が地図で塗られていく。駅弁・記念きっぷも集まる。'],
    ['chal', '⏱ 定刻の乗り継ぎ', '降りた駅で、数分後に出る別の列車へ乗りかえる。'],
    ['quiz', '🧠 乗り鉄クイズ（10問）', '1981年の線路と列車の問題。答えると地図で光る。'],
    ['live', '🕰 24時間ダイヤを見る', '全国の列車が時刻どおりに走る地図。駅をえらべばそこから3Dへ。'],
    ['book', '📒 旅の手帳', '駅スタンプ・車窓の名所・おすすめ区間・すれちがった列車の記録。'],
    ['viewer', '🗺 地図だけ見る', '1981年の全248線の地図。好きな駅をタップして3Dへ入れる。'],
  ];
  const runMode = (m) => {
    if (m === 'chal' || m === 'book') { H.close(); if (P()) P().openMenu(m); return; }
    if (m === 'quiz') { const q = document.querySelector('[data-quiz-start]'); H.close(); if (q) q.click(); return; }
    pickMode(m);
  };

  const draw = () => {
    if (!root) return;
    const A = S(), pl = P(), routes = pl && pl.ROUTES ? pl.ROUTES : [], ok = (pl && pl.B && pl.B.ok) || {};
    const last = J.last && A && A.all[J.last.idx] ? J.last : null;
    const recent = (J.recent || []).filter((i) => A && A.all[i] && (!last || i !== last.idx)).slice(0, 5);
    const POP = ['東京', '上野', '新宿', '名古屋', '京都', '大阪', '博多', '札幌', '青森', '小田原', '根府川', '下灘', '餘部'];
    root.innerHTML = `<div class="jh-wrap">
      <div class="jh-top"><h1>🚉 昭和56年 国鉄の旅<small>1981年10月、全国248線・5,333駅。駅に立ち、列車に乗り、車窓をながめる。</small></h1><button class="jh-x" data-a="close">地図へ ✕</button></div>
      <div class="jh-loop">旅は <b>駅に立つ</b> → <b>きっぷを買って列車に乗る</b> → <b>車窓をながめる</b> → <b>降りた駅で次の列車へ</b> のくり返し。乗った線・押したスタンプ・見た景色は旅の手帳に残ります。</div>
      <div class="jh-main">
        <div class="jh-card">
          <h2>🚶 どこの駅に立つ？</h2>
          <p>駅の名前を入れてください（小さな無人駅も入れます）。</p>
          <div class="jh-search"><input id="jhQ" type="search" placeholder="例：餘部、下灘、上野" autocomplete="off" enterkeyhint="go" /></div>
          <div class="jh-sug" id="jhSug"></div>
          <div class="jh-chips">${POP.map((n) => `<button data-st="${esc(n)}">${esc(n)}</button>`).join('')}</div>
          <div class="jh-lbl">着く時刻（景色の明るさが変わります）</div>
          <div class="jh-chips">${TODS.map((t) => `<button data-tod="${t[0]}" class="${J.tod === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
          <div class="jh-lbl">地図から選ぶ</div>
          <div class="jh-chips"><button data-a="map">🗺 地図で駅をタップして入る</button></div>
        </div>
        <div class="jh-card">
          <h2>⏩ 旅のつづき</h2>
          ${last ? `<button class="jh-big" data-cont="1">🚉 ${esc(last.name)}駅から続ける<small>${last.clock != null ? `前回 ${hm(last.clock)} ごろ` : '前回の駅'}${segText(A.all[last.idx]) ? `・${esc(segText(A.all[last.idx]))}` : ''}</small></button>` : '<p>まだ旅をしていません。駅をえらぶか、下の景色の区間から始めましょう。</p>'}
          ${recent.length ? `<div class="jh-lbl">最近立った駅</div><div class="jh-chips">${recent.map((i) => `<button data-idx="${i}">${esc(A.all[i][0])}</button>`).join('')}</div>` : ''}
          <div class="jh-lbl">すぐ乗る</div>
          <button class="jh-big sub" data-route="2">🌊 小田原 → 熱海（約20分）<small>いちばん作り込んだ区間。相模湾の崖の上・みかん畑・鉄橋・トンネル</small></button>
        </div>
      </div>
      <div class="jh-sec">🏞 景色のよい区間に乗る<small>列車をえらんで、その駅のホームから乗ります（数分〜20分）</small></div>
      <div class="jh-routes">${routes.map((r, k) => `<button data-route="${k}" class="${ok[k] ? 'done' : ''}"><b>${esc(r.from)} → ${esc(r.to)}</b> <span style="color:#94a3b8;font-size:12px">約${r.min}分</span><small>${esc(r.t)}</small></button>`).join('')}</div>
      <div class="jh-sec">🎯 旅にお題をつける・旅の道具<small>どれも「駅に立って列車に乗る」旅の上で遊びます</small></div>
      <div class="jh-modes">${MODES.map((m) => `<button data-mode="${m[0]}"><b>${m[1]}</b><small>${m[2]}</small></button>`).join('')}</div>
    </div>`;
    const q = root.querySelector('#jhQ'), sug = root.querySelector('#jhSug');
    const showSug = () => {
      const v = q.value.trim(); if (!v) { sug.innerHTML = ''; return; }
      const r = findIdx(v, 12);
      sug.innerHTML = r.length ? r.map((i) => { const row = A.all[i]; const sub = segText(row); return `<button data-idx="${i}">🚉 ${esc(row[0])}駅${sub ? `<small>${esc(sub)}</small>` : ''}</button>`; }).join('') : '<p>その名前の駅は見つかりませんでした（1981年10月の駅だけです）</p>';
    };
    q.addEventListener('input', showSug);
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = sug.querySelector('button[data-idx]'); if (b) b.click(); } });
  };

  const onClick = (e) => {
    const b = e.target.closest && e.target.closest('button'); if (!b || !root.contains(b)) return;
    const d = b.dataset;
    if (d.a === 'close') { H.close(); return; }
    if (d.a === 'map') { pickMode('viewer'); const sb = document.getElementById('swWelcomeWalk'); if (sb) setTimeout(() => { const bn = document.createElement('div'); bn.textContent = '🚶 地図の好きな駅をタップしてください'; bn.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:899;padding:10px 18px;border-radius:999px;background:rgba(17,24,39,.88);color:#fde68a;font-weight:700;pointer-events:none'; document.body.appendChild(bn); setTimeout(() => bn.remove(), 5000); }, 300); return; }
    if (d.tod) { J.tod = d.tod; save(); root.querySelectorAll('[data-tod]').forEach((x) => x.classList.toggle('on', x.dataset.tod === J.tod)); return; }
    if (d.st) { const i = hubOf(d.st); if (i >= 0) H.standAt(i); return; }
    if (d.idx != null) { H.standAt(+d.idx); return; }
    if (d.cont) { const L = J.last; if (L) H.standAt(L.idx, J.tod === 'now' && L.clock != null ? L.clock : null); return; }
    if (d.route != null) { const pl = P(); if (pl && pl.startRoute) { H.close(); pl.startRoute(+d.route); } return; }
    if (d.mode) { runMode(d.mode); }
  };

  H.open = () => {
    if (!root) return;
    const w = W(); if (w && w.open) w.close();
    document.querySelectorAll('.start-modal:not(.hidden)').forEach((m) => m.classList.add('hidden'));
    draw(); root.classList.add('on'); root.scrollTop = 0;
  };
  H.close = () => { if (root) root.classList.remove('on'); };

  // ---------- つなぎこみ ----------
  const hook = () => {
    const w = W(), A = S();
    if (!document.body || !w || !A || !window.jnrApp) { setTimeout(hook, 250); return; }
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'jhHome'; document.body.appendChild(root);
    root.addEventListener('click', onClick);
    // 駅に立つたびに「つづき」を覚える（列車で着いた駅も）
    const oStart = w.start.bind(w);
    w.start = function (idx, opt) { const r = oStart(idx, opt); if (this.open) { remember(idx, this.clock); H.close(); } return r; };
    setInterval(() => { if (w.open && w.ctx && J.last && J.last.idx === w.ctx.stIdx && w.clock != null && !(w.state && w.state.boarded)) { J.last.clock = w.clock; save(); } }, 5000);
    // 3Dの中から旅の入口へ
    const oUi = w._ui && w._ui.bind(w);
    if (oUi) w._ui = function () { const r = oUi(); const b = document.createElement('button'); b.className = 'jh-in3d'; b.textContent = '🏠 旅の入口'; b.title = '駅をえらび直す・景色の区間・お題'; b.addEventListener('click', (e) => { e.stopPropagation(); H.open(); }); this.root.appendChild(b); return r; };
    // 上の「❓」「🎮」は旅の入口を開く。上に「🏠 旅の入口」
    ['btnOpenGuide', 'btnQuickPlayGames'].forEach((id) => { const b = document.getElementById(id); if (b) b.addEventListener('click', (e) => { e.stopImmediatePropagation(); e.preventDefault(); H.open(); }, true); });
    const util = document.querySelector('.top-fixed-util');
    if (util && !document.getElementById('jhHomeBtn')) { const b = document.createElement('button'); b.id = 'jhHomeBtn'; b.textContent = '🏠 旅の入口'; b.addEventListener('click', () => H.open()); util.insertBefore(b, util.firstChild); }
    // 地図の「🎮 3Dで遊ぶ」は旅の入口へまとめる
    const pb = document.getElementById('jnrPlayBtn'); if (pb) pb.style.display = 'none';
    // 起動したら旅の入口（URL に #map があれば地図のまま）
    if (!/map/.test(location.hash)) {
      try { localStorage.setItem('jnr1981_welcomed_v2', '1'); } catch (_e) { /* なし */ }
      H.open();
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hook, 0)); else setTimeout(hook, 0);
})();
