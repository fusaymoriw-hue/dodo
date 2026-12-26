// 「いまの1981年（わたしの駅）」v15.72
// 地元・親の故郷・思い出の駅を「わたしの駅」として覚えておき、
// 現実のいまの時計に合わせて、その駅の1981年（昭和56年10月改正）の発車標を動かす。
// 発車標の列車をえらぶと、3Dの駅で待って乗るか、地図の24hダイヤでそのまま乗れる。
(function () {
  'use strict';
  const KEY = 'jnr1981_my_stations';
  const MAX = 5;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hm = (m) => { m = ((Math.floor(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  // 分→「○時間○分」（切り上げてから時と分に分けるので「4時間60分」にならない）
  const hmDur = (min, sp, rnd = Math.ceil) => { const t = rnd(min); const h = Math.floor(t / 60), m = t % 60; return h ? `${h}${sp}時間${sp}${m}${sp}分` : `${m}${sp}分`; };
  const ahead = (t, now) => ((t - now) % 1440 + 1440) % 1440;
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
  const plainName = (tr) => String(tr.name || '').replace(/[「」『』]/g, '').replace(/（.*?）/g, '');
  const shortName = (tr) => (tr.type === 'local' || tr.type === 'mixed' ? '' : plainName(tr).replace(/^(L特急|特急|急行|寝台特急|快速|夜行急行|新快速)/, ''));
  const TYPE_CLASS = (tr) => {
    const t = tr.typeLabel || '';
    if (/寝台/.test(t)) return 'blue';
    if (/特急/.test(t)) return 'ltd';
    if (/急行/.test(t)) return 'exp';
    if (/快速/.test(t)) return 'rapid';
    return 'local';
  };
  const WD = ['日', '月', '火', '水', '木', '金', '土'];

  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => x && typeof x.idx === 'number') : []; } catch (_e) { return []; } };
  const save = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch (_e) { /* ignore */ } };

  const lr = () => window.jnrApp && window.jnrApp.liveRail;
  const allRows = () => (window.JNR_1981_ALL_STATIONS && window.JNR_1981_ALL_STATIONS.all) || [];
  const hubLabel = (key) => { const s = window.JNR_1981_DATA && window.JNR_1981_DATA.stations[key]; return s ? s.label : String(key || '').replace(/_.*/, ''); };

  // 駅検索のヒットを発車データが引ける駅番号へ（拠点駅は row[5]===-1 の行へ寄せる）
  const normIdx = (hit) => {
    const rows = allRows();
    const r = rows[hit.stIdx];
    if (hit.hubKey && !(r && r[5] === -1 && r[4] === hit.hubKey)) {
      const j = rows.findIndex((x) => x[5] === -1 && x[4] === hit.hubKey);
      if (j >= 0) return j;
    }
    return hit.stIdx;
  };
  const stationName = (idx) => { const r = allRows()[idx]; if (!r) return '?'; return r[5] === -1 ? hubLabel(r[4]) : r[0]; };
  const lineNames = (idx) => {
    const app = window.jnrApp; const dirs = app && app.tour ? app.tour.getStationDirections(idx) : [];
    return [...new Set(dirs.map((d) => d.line && d.line.name).filter(Boolean))];
  };

  // その駅の1日の発車（3D駅ウォークと同じ24hダイヤの引き方）
  const cache = new Map();
  const depsOf = (idx) => {
    if (cache.has(idx)) return cache.get(idx);
    const w = window.JNR_STATION_WALK;
    const raw = w && w._depsFor ? w._depsFor(idx) : [];
    const rows = allRows(), row = rows[idx];
    const prof = w && w._profiles && row && row[5] === -1 ? w._profiles[row[0]] : null;
    const out = raw.map((d) => {
      const i = d.tr.stops.indexOf(d.next);
      const dirKey = d.next ? hubLabel(d.next.st) : '';
      const track = prof && w._profileTrack ? w._profileTrack(prof, d.tr) : null;
      return Object.assign({}, d, { nextIdx: i, dirKey, track });
    }).filter((d) => d.next || d.minor);
    // 行先が自駅（終着）の列車は「発車」ではないので外す
    const me = stationName(idx);
    const res = out.filter((d) => d.tr.dest !== me);
    cache.set(idx, res);
    return res;
  };

  const CSS = `
#myStBtn{background:linear-gradient(135deg,#16a34a,#065f46)!important;color:#fff!important;border-color:#86efac!important;font-weight:800!important}
#myStMini{position:fixed;left:10px;bottom:10px;z-index:1200;max-width:min(430px,calc(100vw - 20px));background:#0b0f0c;color:#fef3c7;border:2px solid #3f3f2a;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.45);font:13px/1.35 "Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif;cursor:pointer;display:flex;align-items:center;gap:8px;padding:6px 8px}
#myStMini.hidden{display:none}
#myStMini .ms-h{color:#a3e635;font-weight:800;white-space:nowrap}
#myStMini .ms-t{font-family:ui-monospace,Menlo,monospace;color:#fde047;font-weight:700}
#myStMini .ms-x{background:none;border:0;color:#9ca3af;font-size:14px;cursor:pointer;padding:0 2px}
#myStMini .ms-body{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#myStPanel{position:fixed;inset:0;z-index:2600;background:rgba(5,8,6,.9);display:flex;align-items:flex-start;justify-content:center;overflow:auto;font-family:"Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif}
#myStPanel.hidden{display:none}
.ms-wrap{width:min(980px,100%);margin:14px auto 30px;padding:0 10px;color:#e5e7eb}
.ms-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ms-chips{display:flex;gap:6px;flex-wrap:wrap;flex:1}
.ms-chip{background:#1f2937;color:#e5e7eb;border:1px solid #374151;border-radius:999px;padding:5px 12px;font-weight:700;cursor:pointer}
.ms-chip.on{background:#065f46;border-color:#34d399;color:#fff}
.ms-chip.add{background:#111827;border-style:dashed;color:#a7f3d0}
.ms-close{background:#374151;color:#fff;border:0;border-radius:8px;padding:6px 12px;font-size:15px;cursor:pointer}
.ms-board{margin-top:10px;background:#101410;border:6px solid #2b2b22;border-radius:6px;box-shadow:inset 0 0 0 2px #000,0 10px 30px rgba(0,0,0,.6);padding:10px 12px 12px}
.ms-head{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap;border-bottom:2px solid #2f3a2f;padding-bottom:8px}
.ms-stn{font-size:30px;font-weight:900;color:#fff;letter-spacing:.08em}
.ms-stn small{font-size:13px;color:#9ca3af;letter-spacing:0;font-weight:600;margin-left:8px}
.ms-memo{color:#fcd34d;font-size:13px;margin-top:2px}
.ms-clock{text-align:right}
.ms-clock .big{font:800 34px/1 ui-monospace,Menlo,monospace;color:#fde047;text-shadow:0 0 8px rgba(253,224,71,.35)}
.ms-clock .d{font-size:12px;color:#a3e635;margin-top:3px}
.ms-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px;margin-top:10px}
.ms-col h4{margin:0 0 4px;color:#fff;font-size:14px;background:#1e3a8a;padding:4px 8px;border-radius:3px}
.ms-col h4.dn{background:#7c2d12}
.ms-row{display:grid;grid-template-columns:54px 62px 1fr 34px;gap:6px;align-items:center;background:#000;border:1px solid #1f2620;margin-top:3px;padding:5px 6px;cursor:pointer;min-height:38px}
.ms-row:hover{border-color:#a3e635}
.ms-row .tm{font:800 18px/1 ui-monospace,Menlo,monospace;color:#fde047}
.ms-row .ty{font-weight:900;font-size:13px;text-align:center;border-radius:2px;padding:2px 0;color:#fff;background:#374151}
.ms-row .ty.ltd{background:#dc2626}.ms-row .ty.exp{background:#b91c1c;background:#c2410c}.ms-row .ty.blue{background:#1d4ed8}.ms-row .ty.rapid{background:#ea580c}.ms-row .ty.local{background:#4b5563}
.ms-row .ds{color:#fff;font-weight:800;font-size:15px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ms-row .ds small{color:#d1d5db;font-weight:600;font-size:11px;margin-left:5px}
.ms-row .tk{color:#86efac;font-weight:800;text-align:center;font-size:13px}
.ms-row .wt{grid-column:2/5;color:#9ca3af;font-size:11px;margin-top:-2px}
.ms-row.soon{animation:msBlink 1s steps(2) infinite}
.ms-row.soon .wt{color:#fde047;font-weight:800}
@keyframes msBlink{50%{border-color:#fde047}}
.ms-row.flip{animation:msFlip .45s ease}
@keyframes msFlip{0%{transform:rotateX(90deg)}100%{transform:rotateX(0)}}
.ms-empty{color:#9ca3af;font-size:13px;padding:8px}
.ms-info{margin-top:10px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}
.ms-card{background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:8px 10px;font-size:13px;color:#cbd5e1}
.ms-card b{color:#fff}
.ms-note{font-size:11px;color:#9ca3af;margin-top:8px;line-height:1.5}
.ms-tools{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.ms-tools button,.ms-dlg button{background:#1f2937;color:#e5e7eb;border:1px solid #374151;border-radius:6px;padding:6px 10px;cursor:pointer;font-weight:700}
.ms-tools button.on{background:#065f46;border-color:#34d399}
.ms-dlg{margin-top:12px;background:#f8fafc;color:#0f172a;border-radius:10px;padding:12px 14px}
.ms-dlg h3{margin:0 0 6px;font-size:18px}
.ms-dlg input{width:100%;box-sizing:border-box;font-size:17px;padding:8px 10px;border:2px solid #94a3b8;border-radius:8px}
.ms-dlg .hits{margin-top:6px;display:flex;flex-direction:column;gap:4px;max-height:46vh;overflow:auto}
.ms-dlg .hits button{text-align:left;background:#fff;color:#0f172a;border:1px solid #cbd5e1}
.ms-dlg .hits button small{color:#64748b;margin-left:6px}
.ms-dlg .go{background:#065f46!important;color:#fff!important;border-color:#065f46!important}
.ms-dlg .sub{color:#475569;font-size:12px}
.ms-stops{margin:8px 0;max-height:40vh;overflow:auto;border:1px solid #e2e8f0;border-radius:6px}
.ms-stops div{display:flex;justify-content:space-between;padding:3px 8px;border-bottom:1px solid #f1f5f9;font-size:14px}
.ms-stops div.me{background:#ecfdf5;font-weight:800}
.ms-stops div.pass{color:#94a3b8}
@media (max-width:560px){.ms-stn{font-size:24px}.ms-clock .big{font-size:26px}}
`;

  class MyStation {
    constructor() {
      this.list = load();
      this.cur = 0;
      this.voice = false;
      this._lastSig = '';
      this._said = new Set();
      this.miniClosed = false;
    }
    init() {
      const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      const ref = document.getElementById('btnHeaderHometown');
      const b = document.createElement('button');
      b.id = 'myStBtn'; b.className = 'pill-btn';
      b.title = '地元・親の故郷・思い出の駅の、いまの時刻の1981年の発車標';
      b.textContent = '🏠 わたしの駅';
      if (ref && ref.parentNode) ref.parentNode.insertBefore(b, ref); else document.body.appendChild(b);
      b.addEventListener('click', () => this.open());
      const mini = document.createElement('div');
      mini.id = 'myStMini'; mini.className = 'hidden';
      document.body.appendChild(mini);
      mini.addEventListener('click', (e) => { if (e.target.closest('.ms-x')) { this.miniClosed = true; mini.classList.add('hidden'); e.stopPropagation(); return; } this.open(); });
      this.mini = mini;
      const p = document.createElement('div'); p.id = 'myStPanel'; p.className = 'hidden';
      document.body.appendChild(p); this.panel = p;
      p.addEventListener('click', (e) => { if (e.target === p) this.close(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !p.classList.contains('hidden')) this.close(); });
      setInterval(() => this.tick(), 1000);
      this.tick();
    }

    get station() { return this.list[this.cur] || null; }

    open(addMode) {
      this.panel.classList.remove('hidden');
      this.mode = addMode || !this.station ? 'add' : 'board';
      this.detail = null;
      this.render(true);
    }
    close() { this.panel.classList.add('hidden'); try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (_e) { /* ignore */ } }

    addStation(idx, memo) {
      const name = stationName(idx);
      this.list = this.list.filter((x) => x.idx !== idx);
      this.list.unshift({ idx, name, memo: memo || '' });
      this.list = this.list.slice(0, MAX);
      this.cur = 0; save(this.list);
      this.miniClosed = false;
      this.mode = 'board'; this.render(true); this.tick();
    }
    removeStation(i) { this.list.splice(i, 1); save(this.list); this.cur = 0; this.mode = this.list.length ? 'board' : 'add'; this.render(true); this.tick(); }

    // ---- 発車標の中身 ----
    upcoming(idx, now, perDir) {
      const deps = depsOf(idx);
      const groups = new Map();
      for (const d of deps) {
        if (!groups.has(d.dirKey)) groups.set(d.dirKey, []);
        groups.get(d.dirKey).push(d);
      }
      const cols = [...groups.entries()].map(([k, arr]) => {
        const up = arr.filter((d) => d.tr.dir === 'up').length >= arr.length / 2;
        const items = arr.map((d) => Object.assign({}, d, { wait: ahead(d.dep, now) })).sort((a, b) => a.wait - b.wait).slice(0, perDir);
        return { key: k, up, total: arr.length, items };
      }).sort((a, b) => b.total - a.total).slice(0, 4);
      cols.sort((a, b) => (a.up === b.up ? b.total - a.total : a.up ? -1 : 1));
      return cols;
    }
    stats(idx, now) {
      const deps = depsOf(idx);
      if (!deps.length) return null;
      // 1日のはじまりは4時とみなして始発・終電を出す
      const k = (d) => (d.dep - 240 + 1440) % 1440;
      const sorted = deps.slice().sort((a, b) => k(a) - k(b));
      const past = deps.map((d) => ({ d, ago: ahead(now, d.dep) })).filter((x) => x.ago > 0 && x.ago < 60).sort((a, b) => a.ago - b.ago);
      const nHour = deps.filter((d) => Math.floor(d.dep / 60) === Math.floor(now / 60)).length;
      return {
        total: deps.length,
        real: deps.filter((d) => d.tr.real).length,
        est: deps.filter((d) => d.tr.est).length,
        fast: deps.filter((d) => /特急|急行/.test(d.tr.typeLabel || '')).length,
        first: sorted[0], last: sorted[sorted.length - 1],
        justLeft: past[0] || null, nHour,
      };
    }

    tick() {
      const s = this.station;
      const now = nowMin();
      if (!this.mini) return;
      if (s && !this.miniClosed && this.panel.classList.contains('hidden')) {
        const nx = depsOf(s.idx).map((d) => Object.assign({}, d, { wait: ahead(d.dep, now) })).sort((a, b) => a.wait - b.wait)[0];
        const body = nx ? `つぎは <span class="ms-t">${hm(nx.dep)}</span> ${esc(nx.tr.typeLabel || '普通')}${shortName(nx.tr) ? ' ' + esc(shortName(nx.tr)) : ''} ${esc(nx.tr.dest)}行　${nx.wait < 1 ? 'まもなく' : `あと${hmDur(nx.wait, '')}`}` : '発車する列車のデータがありません';
        this.mini.innerHTML = `<span class="ms-h">🏠 ${esc(s.name)}　1981</span><span class="ms-body">${body}</span><button class="ms-x" title="かくす">✕</button>`;
        this.mini.classList.remove('hidden');
      } else this.mini.classList.add('hidden');
      if (!this.panel.classList.contains('hidden') && this.mode === 'board' && !this.detail) this.renderBoard(false);
    }

    render(force) {
      const p = this.panel;
      const chips = this.list.map((x, i) => `<button class="ms-chip ${i === this.cur && this.mode === 'board' ? 'on' : ''}" data-ch="${i}">🏠 ${esc(x.name)}</button>`).join('')
        + (this.list.length < MAX ? `<button class="ms-chip add" data-add="1">＋ 駅を足す</button>` : '');
      p.innerHTML = `<div class="ms-wrap"><div class="ms-top"><div class="ms-chips">${chips}</div><button class="ms-close">✕ とじる</button></div><div class="ms-main"></div></div>`;
      p.querySelector('.ms-close').addEventListener('click', () => this.close());
      p.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => { this.cur = +b.dataset.ch; this.mode = 'board'; this.detail = null; this._lastSig = ''; this.render(true); }));
      const ad = p.querySelector('[data-add]'); if (ad) ad.addEventListener('click', () => { this.mode = 'add'; this.render(true); });
      if (this.mode === 'add') this.renderAdd(); else this.renderBoard(true);
    }

    renderAdd() {
      const m = this.panel.querySelector('.ms-main');
      m.innerHTML = `<div class="ms-dlg"><h3>🏠 「わたしの駅」をえらぶ</h3>
        <p class="sub">生まれた町の駅、親の故郷の駅、通学した駅、旅で降りた駅など。1981年（昭和56年）の国鉄の全5,314駅から探せます。いまの時計に合わせて、その駅の当時の発車標が動きます（最大${MAX}駅まで覚えます。この端末の中だけに保存）。</p>
        <input class="q" type="search" placeholder="駅名を入力（例：小樽、高山、指宿）" autocomplete="off">
        <input class="memo" type="text" maxlength="30" placeholder="ひとことメモ（なくてもOK・例：母の実家の最寄り）" style="margin-top:6px;font-size:14px">
        <div class="hits"></div>
        ${this.list.length ? '<div class="sub" style="margin-top:8px">覚えている駅：' + this.list.map((x, i) => `${esc(x.name)} <button data-rm="${i}" title="わすれる">✕</button>`).join('　') + '</div>' : ''}
      </div>`;
      const q = m.querySelector('.q'), hits = m.querySelector('.hits'), memo = m.querySelector('.memo');
      const run = () => {
        const L = lr(); const v = q.value.trim();
        if (!L || !v) { hits.innerHTML = v ? '' : '<div class="sub">駅名の一部でも探せます（漢字で入力）。</div>'; return; }
        const hs = L.searchAllStations(v, 14);
        hits.innerHTML = hs.length ? hs.map((h) => `<button data-idx="${normIdx(h)}">🚉 ${esc(h.name)}<small>${esc(h.lineName || '')}${h.isHub ? '' : '（中間駅）'}</small></button>`).join('') : '<div class="sub">見つかりません。1981年当時の駅名で探してみてください（例：小郡＝いまの新山口）。</div>';
        hits.querySelectorAll('[data-idx]').forEach((b) => b.addEventListener('click', () => this.addStation(+b.dataset.idx, memo.value.trim())));
      };
      q.addEventListener('input', run);
      q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = hits.querySelector('[data-idx]'); if (b) b.click(); } });
      m.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => this.removeStation(+b.dataset.rm)));
      run();
      setTimeout(() => q.focus(), 50);
    }

    renderBoard(force) {
      const s = this.station; if (!s) return;
      const m = this.panel.querySelector('.ms-main'); if (!m) return;
      const d = new Date(), now = nowMin();
      const sec = String(d.getSeconds()).padStart(2, '0');
      const cols = this.upcoming(s.idx, now, 4);
      const sig = cols.map((c) => c.items.map((x) => `${x.tr.id}:${Math.ceil(x.wait)}`).join(',')).join('|');
      const clockEl = m.querySelector('.ms-clock .big');
      if (!force && sig === this._lastSig && clockEl) { clockEl.textContent = `${hm(now)}:${sec}`; return; }
      const prevIds = new Set((this._lastIds || []));
      this._lastSig = sig;
      const day1981 = new Date(1981, d.getMonth(), Math.min(d.getDate(), d.getMonth() === 1 ? 28 : 31));
      const lines = lineNames(s.idx);
      const st = this.stats(s.idx, now);
      const ids = [];
      const colHtml = cols.map((c) => `<div class="ms-col"><h4 class="${c.up ? '' : 'dn'}">${c.up ? '上り' : '下り'}　${esc(c.key)} 方面</h4>${c.items.map((x) => {
        ids.push(x.tr.id);
        const soon = x.wait < 1.5;
        const wt = x.wait < 1 ? 'まもなく発車します' : `あと ${hmDur(x.wait, ' ')}`;
        return `<div class="ms-row ${soon ? 'soon' : ''} ${prevIds.size && !prevIds.has(x.tr.id) ? 'flip' : ''}" data-tr="${esc(x.tr.id)}">
          <span class="tm">${hm(x.dep)}</span><span class="ty ${TYPE_CLASS(x.tr)}">${esc((x.tr.typeLabel || '普通').replace('寝台特急', '寝台特'))}</span>
          <span class="ds">${esc(x.tr.dest)}<small>${esc(shortName(x.tr))}${x.tr.real ? ' 📖' : ''}</small></span><span class="tk">${x.track != null ? esc(x.track) + '<small>番</small>' : ''}</span>
          <span class="wt">${wt}${x.minor ? '（前後の駅の時刻からの目安）' : ''}</span></div>`;
      }).join('') || '<div class="ms-empty">本日の発車はおわりました</div>'}</div>`).join('');
      this._lastIds = ids;
      const info = st ? `<div class="ms-info">
          <div class="ms-card">🕰️ <b>さっき</b>：${st.justLeft ? `${hm(st.justLeft.d.dep)}発の ${esc(st.justLeft.d.tr.typeLabel || '普通')}${shortName(st.justLeft.d.tr) ? '「' + esc(shortName(st.justLeft.d.tr)) + '」' : ''} ${esc(st.justLeft.d.tr.dest)}行が、${Math.max(1, Math.round(st.justLeft.ago))}分前に出ていきました` : 'この1時間、発車した列車はありません'}</div>
          <div class="ms-card">📅 <b>1日</b> ${st.total}本の発車（特急・急行 ${st.fast}本）。いまの${Math.floor(now / 60)}時台は${st.nHour}本</div>
          <div class="ms-card">🌅 <b>始発</b> ${hm(st.first.dep)} ${esc(st.first.tr.dest)}行　🌙 <b>終電</b> ${hm(st.last.dep)} ${esc(st.last.tr.dest)}行</div>
          <div class="ms-card">📖 本物の時刻表どおりの列車：${st.real}本／${st.total}本${st.est ? `（うち山手線など国電${st.est}本は、時刻表の所要時間と運転間隔からの推定）` : ''}</div>
        </div>` : '';
      m.innerHTML = `<div class="ms-board">
          <div class="ms-head"><div><div class="ms-stn">${esc(s.name)}<small>${esc(lines.slice(0, 3).join('・'))}</small></div>${s.memo ? `<div class="ms-memo">📝 ${esc(s.memo)}</div>` : ''}</div>
          <div class="ms-clock"><div class="big">${hm(now)}:${sec}</div><div class="d">昭和56年（1981年）${day1981.getMonth() + 1}月${day1981.getDate()}日（${WD[day1981.getDay()]}）のいま</div></div></div>
          <div class="ms-cols">${colHtml || '<div class="ms-empty">この駅を発車する列車のデータがありません。</div>'}</div>
        </div>
        ${info}
        <div class="ms-tools"><button data-t="voice" class="${this.voice ? 'on' : ''}">🔔 接近放送 ${this.voice ? 'ON' : 'OFF'}</button><button data-t="walk">🚶 この駅を3Dで歩く</button><button data-t="map">🗾 地図でこの駅へ</button><button data-t="add">＋ 駅を足す・わすれる</button></div>
        <div class="ms-note">いまの時計（この端末の時刻）に合わせて、1981年（昭和56年10月改正）のダイヤを動かしています。📖は交通公社の時刻表から書き写した本物の時刻、それ以外はゲーム用に組んだ列車です。列車をタップすると、行き先までの停車駅と「乗る」ボタンが出ます。${this.list.length > 1 ? '上のボタンで駅を切りかえ。' : ''}</div>`;
      m.querySelectorAll('[data-tr]').forEach((b) => b.addEventListener('click', () => this.showDetail(b.dataset.tr)));
      m.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => this.tool(b.dataset.t)));
      if (this.voice) this.announce(cols);
    }

    announce(cols) {
      if (!window.speechSynthesis) return;
      for (const c of cols) {
        const x = c.items[0]; if (!x) continue;
        const key = `${x.tr.id}@${Math.floor(x.dep)}`;
        if (x.wait <= 2 && x.wait > 0.2 && !this._said.has(key)) {
          this._said.add(key);
          const nm = shortName(x.tr);
          const tp = /寝台/.test(x.tr.typeLabel || '') ? '寝台特急' : /特急/.test(x.tr.typeLabel || '') ? '特急' : /急行/.test(x.tr.typeLabel || '') ? '急行' : /快速/.test(x.tr.typeLabel || '') ? '快速' : '普通';
          try {
            const u = new SpeechSynthesisUtterance(`まもなく、${x.track != null ? x.track + '番線に、' : ''}${tp}${nm ? '、' + nm : ''}、${x.tr.dest}行きが、まいります。`);
            u.lang = 'ja-JP'; u.rate = 0.92; speechSynthesis.speak(u);
          } catch (_e) { /* ignore */ }
        }
      }
    }

    tool(t) {
      const s = this.station;
      if (t === 'voice') { this.voice = !this.voice; this.renderBoard(true); return; }
      if (t === 'add') { this.mode = 'add'; this.render(true); return; }
      if (t === 'walk') { this.close(); if (window.JNR_STATION_WALK) window.JNR_STATION_WALK.start(s.idx); return; }
      if (t === 'map') { this.close(); const app = window.jnrApp; if (app && app.selectAnyStation) app.selectAnyStation(s.idx, true); }
    }

    showDetail(trId) {
      const s = this.station; const now = nowMin();
      const d = depsOf(s.idx).find((x) => x.tr.id === trId); if (!d) return;
      this.detail = trId;
      const tr = d.tr, wait = ahead(d.dep, now);
      const rows = [`<div class="me"><span>🏠 ${esc(s.name)}</span><span>${hm(d.dep)} 発</span></div>`];
      for (let i = Math.max(0, d.nextIdx); i < tr.stops.length && i >= 0; i++) {
        const x = tr.stops[i];
        rows.push(`<div class="${x.pass ? 'pass' : ''}"><span>${esc(hubLabel(x.st))}</span><span>${x.pass ? 'レ（通過）' : (i === tr.stops.length - 1 ? `${hm(x.arr)} 着` : hm(x.dep))}</span></div>`);
      }
      const last = tr.stops[tr.stops.length - 1];
      const dur = ((last.arr - (d.nextIdx > 0 ? tr.stops[d.nextIdx - 1].dep : d.dep)) % 1440 + 1440) % 1440;
      const m = this.panel.querySelector('.ms-main');
      m.innerHTML = `<div class="ms-dlg">
        <h3>${esc(tr.typeLabel || '普通')}${shortName(tr) ? ' ' + esc(shortName(tr)) : ''} <small class="sub">${esc(tr.no || '')}</small> ${tr.real ? '📖' : ''}</h3>
        <div class="sub">${esc(s.name)} ${hm(d.dep)}発 → ${esc(tr.dest)} ${hm(last.arr)}着（${esc(s.name)}から約${hmDur(dur, '', Math.round)}）　発車まで ${wait < 1 ? 'まもなく' : `あと${hmDur(wait, '')}`}${d.track != null ? `　${esc(d.track)}番線` : ''}</div>
        <div class="ms-stops">${rows.join('')}</div>
        <div class="sub">主な停車駅だけを出しています（中間の小さな駅は省略）。</div>
        <div class="ms-tools">
          <button class="go" data-go="walk">🚶 3Dの駅でこの列車を待って乗る</button>
          <button class="go" data-go="map">🗾 地図の24hダイヤで、いまの時刻のまま乗る</button>
          <button data-go="back">← 発車標にもどる</button>
        </div>
        <div class="sub" style="margin-top:6px">3Dの駅：きっぷを買った状態でホームへ。乗ったあとは24hダイヤでそのまま旅が続きます。地図：いまの時刻のこの駅に立ち、列車が来たら自動で乗ります（待ち時間は実時間、長いときは早送り）。</div>
      </div>`;
      m.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
        const g = b.dataset.go;
        if (g === 'back') { this.detail = null; this._lastSig = ''; this.renderBoard(true); return; }
        if (g === 'walk') this.rideWalk(d); else this.rideMap(d);
      }));
    }

    rideWalk(d) {
      const s = this.station; this.close();
      const w = window.JNR_STATION_WALK; if (!w) return;
      if (w.startWithTrain) w.startWithTrain(s.idx, d.tr.id); else w.start(s.idx);
    }

    rideMap(d) {
      const s = this.station; this.close();
      const app = window.jnrApp, L = lr(); if (!app || !L) return;
      const btn = document.getElementById('btnModeLive');
      if (app.appMode !== 'live' && btn) btn.click();
      const now = nowMin();
      const wait = ahead(d.dep, now);
      // いまの時刻にこの駅へ。2時間以上先なら発車10分前へ進めておく
      const start = wait > 120 ? d.dep - 10 : now;
      L.warpPlayerToMinorStation(s.idx, start);
      L.autoBoardReserved = true;
      L.reservedBoardTrainId = d.tr.id;
      L.setTimeRate(wait > 120 ? 1 : wait > 15 ? 60 : 1);
      L._lastRenderedBoardSig = ''; if (L.renderPanel) L.renderPanel();
      if (app.setLiveTicker) app.setLiveTicker('🏠 わたしの駅から乗車', `${s.name}駅 ${hm(start)}。${hm(d.dep)}発『${plainName(d.tr)}』${d.tr.dest}行を乗車予約。${wait > 15 && wait <= 120 ? '発車までは早送り（60倍）。' : '時間は現実と同じ速さで流れます（右上の速度ボタンで変更可）。'}`, 'ticker-gold', '#059669', 7);
    }
  }

  const ms = new MyStation();
  window.JNR_MY_STATION = ms;
  const boot = () => { if (window.jnrApp && window.jnrApp.liveRail) ms.init(); else setTimeout(boot, 300); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
