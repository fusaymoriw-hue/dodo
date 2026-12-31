// v15.78f1 3Dの旅を短く遊ぶ入口：おすすめ区間（数分の車窓）・定刻の乗り継ぎチャレンジ・旅の手帳（駅スタンプ・車窓の名所・すれちがい）
// station_walk3d.js の駅ウォーク（window.JNR_STATION_WALK）を外から包む。手帳は localStorage に残す（外部通信なし）。
(function () {
  'use strict';
  const KEY = 'jnr1981_techou_v1';
  const B = (() => { let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_e) { o = {}; } return Object.assign({ st: {}, sp: {}, ok: {}, meet: 0, par: 0, chal: [] }, o); })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(B)); } catch (_e) { /* 保存できなくても遊べる */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hm = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  const today = () => { const d = new Date(); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`; };
  const A = () => window.JNR_1981_ALL_STATIONS && window.JNR_1981_ALL_STATIONS.all;
  const rf = () => window.jnrApp && window.jnrApp.liveRail && window.jnrApp.liveRail.routeFinder;
  const hubIdx = (st) => { const S = A(); if (typeof st === 'string' && st.startsWith('#m')) return +st.slice(2); for (let i = 0; i < S.length; i++) if (S[i][5] === -1 && S[i][4] === st) return i; return -1; };
  const nameOf = (i) => { const S = A(); return S && S[i] ? S[i][0] : ''; };
  const near = (name, i0) => { const S = A(), a = S[i0]; let best = -1, bd = 1e9; S.forEach((r, i) => { if (r[0] !== name) return; const d = Math.hypot(r[1] - a[1], r[2] - a[2]); if (d < bd) { bd = d; best = i; } }); return best; };

  // おすすめ区間（数分で乗れる車窓の名所）。from の駅から dest に向かう列車で to まで
  const ROUTES = [
    { from: '早川', to: '根府川', dest: /熱海|沼津|静岡|伊東|浜松/, t: '相模湾の崖の上を走る。根府川は海の見える駅', min: 4 },
    { from: '根府川', to: '真鶴', dest: /熱海|沼津|静岡|伊東|浜松/, t: '海の見える白糸川の鉄橋をわたる', min: 4 },
    { from: '小田原', to: '熱海', dest: /熱海|沼津|静岡|伊東|浜松|大垣/, t: '相模湾の海・みかん畑・鉄橋・トンネル', min: 20, local: true },
    { from: '熱海', to: '函南', dest: /沼津|静岡|浜松|大垣|豊橋/, t: '7.8kmの丹那トンネルをぬける', min: 8, local: true },
    { from: '由比', to: '興津', dest: /静岡|浜松|豊橋|大垣/, t: '薩埵峠の下、駿河湾と国道1号にそって', min: 5 },
    { from: '弁天島', to: '新居町', dest: /豊橋|大垣|名古屋|米原/, t: '浜名湖の上をわたる', min: 3 },
    { from: '横川', to: '軽井沢', dest: /長野|直江津|軽井沢|新潟/, t: '碓氷峠。66.7‰の急坂を機関車に押されて', min: 12 },
    { from: '稲荷山', to: '姨捨', dest: /松本|塩尻|中津川/, t: '善光寺平を見下ろしながら山をのぼる', min: 12 },
    { from: '嵯峨', to: '保津峡', dest: /福知山|綾部|浜田|出雲市|園部/, t: '保津川の谷とトンネル（1981年の旧線）', min: 5 },
    { from: '鎧', to: '餘部', dest: /浜田|米子|出雲市|門司|鳥取/, t: '日本海の上、余部鉄橋', min: 4 },
    { from: '鯨波', to: '青海川', dest: /直江津|長野|高崎|新井/, t: '日本海の岸ぞい、海の見える駅へ', min: 4 },
    { from: '越後寒川', to: '桑川', dest: /新潟|新津|村上/, t: '笹川流れの岩の海岸', min: 10 },
    { from: '浅虫', to: '野内', dest: /青森/, t: '陸奥湾にそって', min: 6 },
    { from: '張碓', to: '銭函', dest: /札幌|岩見沢|白石|滝川/, t: '石狩湾の波うちぎわ', min: 5 },
    { from: '塩狩', to: '和寒', dest: /名寄|稚内|音威子府|幌延/, t: '塩狩峠をくだる', min: 8 },
    { from: '尾道', to: '糸崎', dest: /三原|広島|岩国|下関/, t: '尾道水道と瀬戸内の島', min: 8 },
    { from: '須磨', to: '垂水', dest: /西明石|姫路|播州赤穂|上郡/, t: '明石海峡と淡路島', min: 5 },
    { from: '伊予上灘', to: '下灘', dest: /八幡浜|宇和島/, t: '伊予灘の目の前の駅', min: 4 },
    { from: '大歩危', to: '土佐岩原', dest: /高知|中村|須崎/, t: '吉野川の深い谷', min: 6 },
    { from: '重富', to: '竜ヶ水', dest: /西鹿児島|鹿児島/, t: '錦江湾ごしの桜島', min: 6 },
    { from: '下関', to: '門司', dest: /門司|小倉|博多|熊本|鹿児島|大分|宮崎|長崎|佐世保|久留米/, t: '関門トンネルで九州へ', min: 6 },
  ];
  const TOTAL_ST = () => (window.JNR_STAMP_1980 && window.JNR_STAMP_1980.total) || 0;

  // いま遊んでいること
  const P = window.JNR_PLAY = { mode: null, B, ROUTES };
  const W = () => window.JNR_STATION_WALK;

  // 列車をえらんで、その駅に入る（きっぷを持ってホームへ自動で歩き、来た列車に自動で乗る）
  const startRide = (idx, tr, depMin, mode) => {
    const w = W(); if (!w) return false;
    w.start(idx, { clock: depMin - 3 }); if (!w.open) return false;
    const o = w._upcoming(60).find((x) => x.tr.id === tr.id); if (!o) return false;
    w._choose(o); P.mode = Object.assign({ leg: 1, tr, auto: true, waited: false }, mode);
    w.auto = true; w.route = w._route(); w._syncAuto(); return true;
  };
  const nextDep = (idx, test, after) => { const w = W(); const deps = w._depsFor(idx); let best = null;
    for (const d of deps) { if (!test(d)) continue; let t = d.dep; while (t < after) t += 1440; if (!best || t < best.t) best = { d, t }; } return best; };
  const stopsAt = (tr, idxTo) => { const S = A(); const r = S[idxTo]; if (!r) return false; if (r[5] === -1) return tr.stops.some((q) => q.st === r[4] && !q.pass); return tr.type === 'local' || tr.type === 'mixed'; };
  P.startRoute = (k) => {
    const R0 = ROUTES[k], S = A(); if (!S) return;
    let i = S.findIndex((r) => r[0] === R0.from && r[5] === -1); if (i < 0) i = S.findIndex((r) => r[0] === R0.from);
    const j = near(R0.to, i); if (i < 0 || j < 0) { alert('この区間はデータが見つかりませんでした'); return; }
    const w = W(), now = w && w.open ? w.clock : 9 * 60, after = now >= 6 * 60 && now < 18 * 60 ? now + 3 : 9 * 60;
    const nx = nextDep(i, (d) => R0.dest.test(d.tr.dest) && stopsAt(d.tr, j) && (S[j][5] === -1 || d.tr.type === 'local' || d.tr.type === 'mixed'), after);
    if (!nx) { alert('この区間を走る列車が見つかりませんでした'); return; }
    closeMenu(); if (w && w.open) w.close();
    if (!startRide(i, nx.d.tr, nx.t, { kind: 'route', k, to: j, toName: R0.to })) alert('列車をえらべませんでした');
    else toast(`🚃 おすすめ区間：${R0.from} → ${R0.to}（約${R0.min}分）。${R0.t}`, 6000);
  };

  // 定刻の乗り継ぎ：前の駅 P → 乗り継ぎ駅 H（降りる）→ 別の列車（3〜8分後に発車）
  const HUBS = ['大船', '熱海', '小田原', '岡山', '米原', '高崎', '大宮', '新津', '長岡', '直江津', '塩尻', '甲府', '八王子', '千葉', '福知山', '姫路', '鳥栖', '小倉', '長野', '福島', '仙台', '盛岡', '青森', '岩見沢', '多度津', '豊橋', '静岡', '沼津', '国府津', '岐阜', '京都', '西明石', '倉敷', '広島', '下関', '門司', '博多', '大分', '宇都宮', '水戸', '上野', '新宿', '立川', '松本', '金沢', '富山', '敦賀', '柏崎', '秋田', '新庄', '郡山'];
  P.makeChal = () => {
    const S = A(), F = rf(); if (!S || !F) return null; const w = W(), now = w && w.open ? w.clock : null;
    const base = now != null && now >= 6 * 60 && now < 21 * 60 ? now : 8 * 60 + Math.floor(Math.random() * 600);
    for (let tries = 0; tries < 60; tries++) {
      const hn = HUBS[Math.floor(Math.random() * HUBS.length)], h = S.findIndex((r) => r[0] === hn && r[5] === -1); if (h < 0) continue; const hid = S[h][4];
      const list = (F.depIndex[hid] || []).slice(); if (list.length < 6) continue;
      // H に止まる列車（前の駅から来る）
      const cand = [];
      for (const tr of F.schedule.trains) { if (tr.type === 'shinkansen' || tr.type === 'ferry') continue; const k = tr.stops.findIndex((q) => q.st === hid && !q.pass); if (k < 1) continue;
        let kp = k - 1; while (kp >= 0 && tr.stops[kp].pass) kp--; if (kp < 0) continue; const run = tr.stops[k].arr - tr.stops[kp].dep; if (run < 3 || run > 14) continue;
        const ta = ((tr.stops[k].arr % 1440) + 1440) % 1440; if (ahead(ta, base) > 180) continue; cand.push({ tr, k, kp, ta }); }
      if (!cand.length) continue; const c = cand[Math.floor(Math.random() * cand.length)];
      const nextA = c.tr.stops[c.k + 1] ? c.tr.stops[c.k + 1].st : null, prevA = c.tr.stops[c.kp].st;
      const outs = list.filter((e) => { if (e.tr === c.tr || e.tr.type === 'shinkansen') return false; const dm = ((e.depMin % 1440) + 1440) % 1440, wv = ahead(dm, c.ta); const nx = e.tr.stops[e.stopIdx + 1]; return wv >= 3 && wv <= 8 && nx && nx.st !== nextA && nx.st !== prevA; });
      if (!outs.length) continue; const o = outs[Math.floor(Math.random() * outs.length)], pIdx = hubIdx(prevA); if (pIdx < 0) continue;
      return { p: pIdx, h, tr1: c.tr, dep1: ((c.tr.stops[c.kp].dep % 1440) + 1440) % 1440, arr1: c.ta, tr2: o.tr, dep2: ((o.depMin % 1440) + 1440) % 1440, wait: ahead(((o.depMin % 1440) + 1440) % 1440, c.ta) };
    }
    return null; };
  const ahead = (t, now) => ((t - now) % 1440 + 1440) % 1440;
  const trLabel = (tr) => `${tr.typeLabel || '普通'}${/普通/.test(tr.typeLabel || '普通') ? '' : ` ${String(tr.name || '').replace(/[「」]/g, '').replace(/（.*?）/g, '').replace(/^(特急|急行|快速|寝台特急)/, '')}`} ${tr.dest}行`;
  P.startChal = (c) => {
    const w = W(); closeMenu(); if (w && w.open) w.close();
    if (!startRide(c.p, c.tr1, c.dep1, { kind: 'chal', c, done: false })) { alert('列車をえらべませんでした'); return; }
    toast(`⏱ 乗り継ぎチャレンジ：${nameOf(c.h)}で降りて、${hm(c.dep2)}発の${esc(trLabel(c.tr2))}に乗りつごう（乗りかえ${c.wait}分）`, 7000);
  };

  // ---------- 画面 ----------
  const css = `
  #jnrPlayBtn{position:fixed;left:10px;bottom:10px;z-index:900;background:#0f766e;color:#fff;border:2px solid #5eead4;border-radius:12px;padding:9px 13px;font-size:14px;font-weight:800;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.35)}
  #stWalk .sw-play{position:absolute;right:8px;top:46px;z-index:4;background:#0f766e;color:#fff;border:1px solid #5eead4;border-radius:8px;padding:5px 9px;font-size:12px;font-weight:800;cursor:pointer}
  #stWalk .sw-chal{position:absolute;left:50%;transform:translateX(-50%);top:84px;z-index:4;background:rgba(127,29,29,.92);color:#fff;border:2px solid #fca5a5;border-radius:10px;padding:5px 12px;font-size:14px;font-weight:800;pointer-events:none;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis}
  #jnrPlay{position:fixed;inset:0;z-index:100050;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;font-family:system-ui,"Hiragino Sans","Yu Gothic",sans-serif}
  #jnrPlay .box{background:#f5f0e1;color:#1c1917;border-radius:14px;width:min(560px,95vw);max-height:90vh;overflow:auto;padding:14px 14px 10px}
  #jnrPlay h3{margin:4px 0 8px;font-size:18px} #jnrPlay h4{margin:12px 0 6px;font-size:15px;border-bottom:2px solid #d6cfb8;padding-bottom:3px}
  #jnrPlay .tabs{display:flex;gap:6px;margin-bottom:6px} #jnrPlay .tabs button{flex:1;border:1px solid #a8a29e;background:#fff;border-radius:9px;padding:8px 4px;font-weight:800;font-size:14px;cursor:pointer}
  #jnrPlay .tabs button.on{background:#0f766e;color:#fff;border-color:#0f766e}
  #jnrPlay .rt{display:block;width:100%;text-align:left;border:1px solid #d6d3d1;background:#fff;border-radius:9px;padding:8px 10px;margin:5px 0;cursor:pointer;font-size:14px;font-weight:700;color:#1c1917}
  #jnrPlay .rt small{display:block;font-weight:500;color:#57534e;font-size:12px} #jnrPlay .rt .ok{color:#15803d}
  #jnrPlay .x{float:right;border:0;background:#e7e5e4;border-radius:8px;padding:6px 10px;font-size:14px;cursor:pointer}
  #jnrPlay .card{background:#fff;border:2px dashed #b45309;border-radius:10px;padding:10px;margin:6px 0;font-size:14px;line-height:1.6}
  #jnrPlay .go{background:#b45309;color:#fff;border:0;border-radius:9px;padding:9px 14px;font-weight:800;font-size:15px;cursor:pointer;margin:4px 6px 0 0}
  #jnrPlay .stamps{display:flex;flex-wrap:wrap;gap:6px} #jnrPlay .stp{width:74px;height:74px;border-radius:50%;border:3px solid #7e22ce;color:#7e22ce;display:flex;align-items:center;justify-content:center;text-align:center;font-size:11.5px;font-weight:900;line-height:1.15;transform:rotate(-8deg);background:#fdf4ff;padding:4px}
  #jnrPlay .stp.sp{border-color:#0f766e;color:#0f766e;background:#f0fdfa;border-radius:12px} #jnrPlay .num{font-size:13px;color:#44403c;margin:4px 0}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  let menu = null;
  const closeMenu = () => { if (menu) { menu.remove(); menu = null; } };
  const toast = (msg, ms) => { const w = W(); if (w && w.open && w._toast) w._toast(msg, ms); };
  P.openMenu = (tab) => {
    closeMenu(); menu = document.createElement('div'); menu.id = 'jnrPlay'; document.body.appendChild(menu);
    menu.addEventListener('click', (e) => { if (e.target === menu) closeMenu(); });
    const draw = (tab2) => {
      const nOk = Object.keys(B.ok).length, nSt = Object.keys(B.st).length, nSp = Object.keys(B.sp).length, nCh = B.chal.filter((q) => q.ok).length;
      let body = '';
      if (tab2 === 'route') body = `<div class="num">3Dで駅に入り、きっぷを持ってホームへ。来た列車に乗って、名所の区間を乗ります（乗った区間 ${nOk}/${ROUTES.length}）</div>` + ROUTES.map((r, k) => `<button class="rt" data-k="${k}">${B.ok[k] ? '<span class="ok">✅</span> ' : ''}${esc(r.from)} → ${esc(r.to)}　<span style="color:#b45309">約${r.min}分</span><small>${esc(r.t)}</small></button>`).join('');
      else if (tab2 === 'chal') { const c = P._card; body = `<div class="num">前の駅から列車に乗り、乗り継ぎ駅で降りて、数分後に出る別の列車のホームへ歩いて乗りつぎます。本作の24hダイヤの時刻どおり（成功 ${nCh}回）</div>`
        + (c ? `<div class="card">🚉 <b>${esc(nameOf(c.p))}</b> ${hm(c.dep1)}発 ${esc(trLabel(c.tr1))}<br>↓ <b>${esc(nameOf(c.h))}</b> ${hm(c.arr1)}着で降りる<br>🏃 乗りかえ <b>${c.wait}分</b><br>🚃 <b>${esc(nameOf(c.h))}</b> ${hm(c.dep2)}発 <b>${esc(trLabel(c.tr2))}</b> に乗れたら成功</div><button class="go" data-go="1">この問題で遊ぶ</button>` : '<div class="card">問題が作れませんでした。もう一度どうぞ</div>')
        + '<button class="go" data-new="1" style="background:#57534e">べつの問題</button>' + (B.chal.length ? `<h4>これまで</h4>${B.chal.slice(-8).reverse().map((q) => `<div class="num">${q.ok ? '⭕' : '❌'} ${esc(q.t)}</div>`).join('')}` : ''); }
      else { const tot = TOTAL_ST();
        body = `<div class="num">💮 駅の記念スタンプ ${nSt}${tot ? ` / ${tot}駅（1980年10月の時刻表の設置駅）` : ''}　🏞 車窓の名所 ${nSp}　🚃 おすすめ区間 ${nOk}/${ROUTES.length}<br>↔ すれちがった列車 ${B.meet}本　⇉ となりの線路の列車 ${B.par}本　⏱ 乗り継ぎ成功 ${nCh}回</div>`
          + `<h4>💮 駅スタンプ</h4><div class="stamps">${Object.entries(B.st).slice(-60).reverse().map(([n, d]) => `<div class="stp" title="${esc(d)}">${esc(n)}<br>駅</div>`).join('') || '<div class="num">記念スタンプのある駅（3Dの駅）に入ると押せます</div>'}</div>`
          + `<h4>🏞 車窓の名所</h4><div class="stamps">${Object.entries(B.sp).slice(-60).reverse().map(([n, d]) => `<div class="stp sp" title="${esc(d)}">${esc(n.length > 12 ? n.slice(0, 12) + '…' : n)}</div>`).join('') || '<div class="num">3Dで乗って、案内の出る見どころを通ると集まります</div>'}</div>`; }
      menu.innerHTML = `<div class="box"><button class="x">✕</button><h3>🎮 3Dの旅であそぶ</h3><div class="tabs"><button data-t="route" class="${tab2 === 'route' ? 'on' : ''}">🚃 おすすめ区間</button><button data-t="chal" class="${tab2 === 'chal' ? 'on' : ''}">⏱ 乗り継ぎ</button><button data-t="book" class="${tab2 === 'book' ? 'on' : ''}">📒 旅の手帳</button></div>${body}</div>`;
      menu.querySelector('.x').addEventListener('click', closeMenu);
      menu.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.t === 'chal' && !P._card) P._card = P.makeChal(); draw(b.dataset.t); }));
      menu.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => P.startRoute(+b.dataset.k)));
      const g = menu.querySelector('[data-go]'); if (g) g.addEventListener('click', () => { const c = P._card; P._card = null; P.startChal(c); });
      const nw = menu.querySelector('[data-new]'); if (nw) nw.addEventListener('click', () => { P._card = P.makeChal(); draw('chal'); });
    };
    if (tab === 'chal' && !P._card) P._card = P.makeChal();
    draw(tab || 'route');
  };

  // ---------- 駅ウォークを包む ----------
  const hook = () => {
    const w = W(); if (!w) { setTimeout(hook, 300); return; }
    const oUi = w._ui.bind(w); w._ui = function () { const r = oUi(); const b = document.createElement('button'); b.className = 'sw-play'; b.textContent = '🎮 あそぶ・手帳'; b.addEventListener('click', (e) => { e.stopPropagation(); P.openMenu(P.mode && P.mode.kind === 'chal' ? 'chal' : 'route'); }); this.root.appendChild(b);
      const c = document.createElement('div'); c.className = 'sw-chal'; c.style.display = 'none'; this.root.appendChild(c); return r; };
    const oStart = w.start.bind(w); w.start = function (idx, opt) { const r = oStart(idx, opt); if (this.open) { // 記念スタンプ
        const si = window.JNR_STAMP_1980 && window.JNR_STAMP_1980.info(this.ctx.name); if (si && !B.st[si.name]) { B.st[si.name] = today(); save(); setTimeout(() => { if (!this.open || this.state.boarded || this.cine || (this.train && this.train.state === 'stopped')) return; toast(`💮 ${esc(si.name)}駅の記念スタンプを旅の手帳に押しました（${Object.keys(B.st).length}駅め）`, 3600); }, 900); }
        if (P.mode && P.mode.kind === 'chal' && opt && opt.arrive && idx === P.mode.c.h) { const c = P.mode.c; P.mode.leg = 2; P.mode.auto = false; // 乗り継ぎ駅に着いた：乗りつぐ列車のきっぷを持たせる
          const o = this._upcoming(30).find((x) => x.tr.id === c.tr2.id); if (o) { this._choose(o); toast(`🏃 乗りかえ！ ${hm(c.dep2)}発 ${esc(trLabel(c.tr2))}は ${o.track}番線。きっぷは持っています`, 5000); } }
        else if (P.mode && P.mode.started && (P.mode.done || !(opt && opt.arrive))) P.mode = null; } return r; };
    const oBoard = w._board.bind(w); w._board = function () { const m = P.mode, tr = this.state.pick && this.state.pick.tr; oBoard();
      if (m && m.kind === 'chal' && m.leg === 2 && !m.done && tr) { m.done = true; const ok = tr.id === m.c.tr2.id, left = ahead(m.c.dep2, this.clock), t = `${nameOf(m.c.p)}→${nameOf(m.c.h)} 乗りかえ${m.c.wait}分 → ${trLabel(m.c.tr2)}`;
        B.chal.push({ ok, t, d: today() }); save(); toast(ok ? `🎉 乗り継ぎ成功！ 発車${Math.max(0, Math.round(left * 60))}秒前に乗れました` : '❌ ちがう列車に乗りました（乗り継ぎ失敗）', 6000); } };
    const oSpot = w._spotTick && w._spotTick.bind(w); if (oSpot) w._spotTick = function (sNow) { const R = this.cine && this.cine.R, before = R && R.spots ? R.spots.filter((q) => !q.done) : []; oSpot(sNow);
      if (this._ffTarget == null) for (const q of before) if (q.done && !q.minor && q.text) { const k = String(q.text).replace(/（[^）]*）/g, '').replace(/^(左手|右手|左|右|前方|まもなく)(に|の|、|，)?/, '').replace(/[。！].*$/, '').slice(0, 24); if (!B.sp[k]) { B.sp[k] = today(); save(); } } };
    setInterval(tick, 400);
  };
  let lastR = null, mN = 0, pN = 0;
  const tick = () => {
    const w = W(); if (!w || !w.open) return; const m = P.mode, c = w.cine, R = c && c.R;
    if (R !== lastR) { lastR = R; mN = 0; pN = 0; }
    if (R) { if ((R.meetN || 0) > mN) { B.meet += R.meetN - mN; mN = R.meetN; save(); } if ((R.parN || 0) > pN) { B.par += R.parN - pN; pN = R.parN; save(); } }
    const hud = w.root && w.root.querySelector('.sw-chal');
    if (!m) { if (hud) hud.style.display = 'none'; return; }
    m.started = true;
    // 1本目：ホームへ自動で歩き、着いたら列車を待ち、来たら乗る
    if (m.leg === 1 && !w.state.boarded) { const s = w.state; if (s.pick && !s.waiting && !w.auto && !m.waited) { m.waited = true; w._wait(); }
      if (w.train && w.train.state === 'stopped' && s.pick && s.waiting && !m.boarding) { m.boarding = true; setTimeout(() => { if (w.open && !w.state.boarded) w._board(); }, 1200); } }
    if (m.kind === 'route' && R && R.mode === 'stopped' && R.stop && hubIdx(R.stop.st) === m.to && !m.done) { m.done = true; B.ok[m.k] = today(); save(); toast(`🎉 おすすめ区間「${esc(ROUTES[m.k].from)}→${esc(ROUTES[m.k].to)}」を乗りました（${Object.keys(B.ok).length}/${ROUTES.length}）`, 6000); }
    if (m.kind === 'chal' && hud) { const cc = m.c, left = ahead(cc.dep2, w.clock), sec = Math.round(left * 60);
      if (!m.done && left > 600) { m.done = true; B.chal.push({ ok: false, t: `${nameOf(cc.p)}→${nameOf(cc.h)} → ${trLabel(cc.tr2)}`, d: today() }); save(); toast('⌛ 乗りつぐ列車が出てしまいました（乗り継ぎ失敗）', 6000); }
      hud.style.display = m.done ? 'none' : 'block';
      if (!m.done) hud.textContent = m.leg === 1 ? `⏱ ${nameOf(cc.h)}で降りて → ${hm(cc.dep2)}発 ${trLabel(cc.tr2)}` : `⏱ ${hm(cc.dep2)}発 ${trLabel(cc.tr2)}　あと ${Math.floor(sec / 60)}分${String(sec % 60).padStart(2, '0')}秒`; }
    if (m.done && m.kind === 'route' && !R) P.mode = null;
  };
  // 地図の画面の入口
  const btnHook = () => { if (!document.body) { setTimeout(btnHook, 200); return; } const b = document.createElement('button'); b.id = 'jnrPlayBtn'; b.textContent = '🎮 3Dで遊ぶ'; b.title = 'おすすめ区間・乗り継ぎチャレンジ・旅の手帳'; b.addEventListener('click', () => P.openMenu('route')); document.body.appendChild(b); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { hook(); btnHook(); }); else { hook(); btnHook(); }
})();
