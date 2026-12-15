#!/usr/bin/env node
// 本物の時刻表（1980年10月号）の書き写しCSVを、ゲームのダイヤ形式に変換する。
//   入力：timetable_src/*.csv（書式は timetable_src/README.md）
//   出力：js/v15_real_timetable.js（window.JNR_V15_REAL_SCHEDULE）と timetable_src/進捗.md
// 使い方：node scripts/import_real_timetable.js        （timetable_src/ を全部読む）
//         node scripts/import_real_timetable.js --check （出力せず検査だけ）
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = process.env.TT_SRC ? path.resolve(process.env.TT_SRC) : path.join(ROOT, 'timetable_src');
const OUT = process.env.TT_OUT ? path.resolve(process.env.TT_OUT) : path.join(ROOT, 'js', 'v15_real_timetable.js');
const REPORT = path.join(SRC, '進捗.md');
const CHECK_ONLY = process.argv.includes('--check');

// ---- ゲームのデータを読む ----
const sandbox = {};
const load = (f) => { const fn = new Function('window', fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')); fn(sandbox); };
load('jnr1981_data.js');
load('jnr1981_all_stations.js');
const D = sandbox.JNR_1981_DATA;
const A = sandbox.JNR_1981_ALL_STATIONS;
for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter((f) => /^v\d+_.*schedule\.js$/.test(f))) load(f);
const gameTrains = Object.keys(sandbox).filter((k) => /SCHEDULE$/.test(k)).flatMap((k) => sandbox[k].trains || []);

const canon = (a, b) => (a <= b ? `${a}|${b}` : `${b}|${a}`);
const lineByName = new Map(D.lines.map((l) => [l.name, l]));
const lineHubs = (l) => new Set((l.segs || []).flat());
const hubsByLabel = new Map();
for (const [k, v] of Object.entries(D.stations)) {
  for (const nm of new Set([v.label, k])) { if (!hubsByLabel.has(nm)) hubsByLabel.set(nm, []); hubsByLabel.get(nm).push(k); }
}
const minorByName = new Map();
A.all.forEach((r, i) => { if (r[5] !== -1) { if (!minorByName.has(r[0])) minorByName.set(r[0], []); minorByName.get(r[0]).push(i); } });
const edgeLen = (a, b) => {
  const p = D.edgePaths[canon(a, b)];
  if (!p) return null;
  let s = 0;
  for (let i = 1; i < p.length; i++) {
    const [la1, lo1] = p[i - 1], [la2, lo2] = p[i];
    const dy = (la2 - la1) * 111.0, dx = (lo2 - lo1) * 111.0 * Math.cos(((la1 + la2) / 2) * Math.PI / 180);
    s += Math.hypot(dx, dy);
  }
  return s;
};
// ハブの隣接（全路線）。時刻表に載らない途中の主要駅を最短経路で補うのに使う
const ADJ = new Map();
for (const l of D.lines) for (const sg of l.segs || []) for (let i = 1; i < sg.length; i++) {
  for (const [u, v] of [[sg[i - 1], sg[i]], [sg[i], sg[i - 1]]]) { if (!ADJ.has(u)) ADJ.set(u, []); ADJ.get(u).push({ v, line: l.id }); }
}
const SHIN = new Set(D.lines.filter((l) => /新幹線/.test(l.name)).map((l) => l.id));
// 在来線の列車は新幹線の線路を使わない
const adjOk = (a, b, shin) => (ADJ.get(a) || []).some((e) => e.v === b && (shin || !SHIN.has(e.line)));
const fillPath = (a, b, prefer, shin) => {
  const dist = new Map([[a, 0]]), prev = new Map(), done = new Set();
  while (true) {
    let u = null, du = Infinity;
    for (const [k, d] of dist) if (!done.has(k) && d < du) { u = k; du = d; }
    if (u == null || du > 1500) return null;
    if (u === b) break;
    done.add(u);
    for (const { v, line } of ADJ.get(u) || []) {
      if (!shin && SHIN.has(line)) continue;
      const w = (edgeLen(u, v) || 5) * (prefer.has(line) ? 1 : 4);
      if (du + w < (dist.has(v) ? dist.get(v) : Infinity)) { dist.set(v, du + w); prev.set(v, u); }
    }
  }
  const path = [b]; while (path[0] !== a) path.unshift(prev.get(path[0]));
  return path;
};
const lineOfEdge = (a, b) => D.lines.filter((l) => (l.segs || []).some((sg) => sg.some((x, i) => i > 0 && canon(sg[i - 1], x) === canon(a, b))));

// ---- 時刻のセル ----
// "5:20" 発 / "5:18/5:20" 着/発 / "着5:30" 到着のみ / "レ" 通過 / "‖" "=" 経由しない / "" 運転なし
const parseHM = (s) => { const m = /^(\d{1,2})[:：.](\d{2})$/.exec(s.trim()) || /^(\d{1,2})(\d{2})$/.exec(s.trim()); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const parseCell = (raw) => {
  const s = String(raw || '').trim().replace(/\s+/g, '');
  if (!s) return null;
  if (/^(レ|↓|通過)$/.test(s)) return { pass: true };
  if (/^(‖|=|＝|∥|・)$/.test(s)) return null;
  if (/^着/.test(s)) { const t = parseHM(s.slice(1)); return t == null ? { err: s } : { arr: t, dep: null }; }
  if (/^発/.test(s)) { const t = parseHM(s.slice(1)); return t == null ? { err: s } : { arr: null, dep: t }; }
  if (s.includes('/')) { const [a, d] = s.split('/'); const ta = parseHM(a), td = parseHM(d); return ta == null || td == null ? { err: s } : { arr: ta, dep: td }; }
  const t = parseHM(s);
  return t == null ? { err: s } : { arr: t, dep: t };
};

// ---- CSV ----
const splitCsv = (line) => {
  const out = []; let cur = '', q = false;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if (ch === ',' && !q) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
};
// 56-10改正：特急「あまぎ」と急行「伊豆」は1981年10月1日に統合されてエル特急「踊り子」（185系）になった。
// 号数はゲームの踊り子（東京発 下り奇数号）に合わせて時刻順に振った（推定）。
const REV_NOTE = '1980年10月号では「%s」。1981年10月改正で特急「あまぎ」と急行「伊豆」が統合されて踊り子に（時刻は1980年10月号のまま・号数は推定）';
const REV_5610 = [
  ['801M', '伊豆1号', '踊り子3号'], ['705M', '伊豆7号', '踊り子5号'], ['807M', '伊豆9号', '踊り子7号'], ['809M', '伊豆11号', '踊り子9号'], ['3005M', 'あまぎ5号', '踊り子11号'],
].map(([no, from, to]) => ({ no, from, to, kind: 'L特急', note: REV_NOTE.replace('%s', /あまぎ/.test(from) ? `特急${from}` : `急行${from}`) }));
const TYPE = { 普通: 'local', 快速: 'rapid', 新快速: 'rapid', 急行: 'exp', 特急: 'ltd', L特急: 'ltd', 寝台特急: 'bluetrain', 寝台急行: 'exp', 夜行急行: 'exp', 混合: 'mixed', 連絡船: 'ferry', ひかり: 'shinkansen', こだま: 'shinkansen' };

const problems = [];
const warn = (file, msg) => problems.push(`${file}: ${msg}`);
const pages = [];
const files = fs.existsSync(SRC) ? fs.readdirSync(SRC).filter((f) => f.endsWith('.csv') && !f.startsWith('_')).sort() : [];
for (const f of files) {
  const lines = fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  const meta = {}; const rows = [];
  for (const l of lines) {
    if (l.startsWith('#')) { const [k, ...v] = l.slice(1).split(','); meta[k.trim()] = v.join(',').trim(); continue; }
    rows.push(splitCsv(l));
  }
  const names = String(meta.line || '').split(/[・|｜]/).map((x) => x.trim()).filter(Boolean);
  const ls = names.map((n) => lineByName.get(n));
  if (!ls.length || ls.some((x) => !x)) { warn(f, `#line「${meta.line}」がゲームの路線名にありません`); continue; }
  const line = { id: ls[0].id, ids: ls.map((x) => x.id), segs: ls.flatMap((x) => x.segs || []) };
  if (!/^(up|down)$/.test(meta.dir || '')) { warn(f, '#dir は up（上り）か down（下り）'); continue; }
  const head = {}; const stRows = [];
  for (const r of rows) {
    if (['列車番号', '列車名', '種別', '始発', '終着', '号車', '備考', '運転日'].includes(r[0])) head[r[0]] = r.slice(1);
    else stRows.push(r);
  }
  if (!head['列車番号']) { warn(f, '「列車番号」の行がありません'); continue; }
  pages.push({ file: f, meta, line, head, stRows });
}

// ---- 駅名 → ハブ／中間駅 ----
const resolveStation = (name, line) => {
  const nm = name.replace(/\s/g, '').replace(/[（(].*?[)）]/g, '');
  const hs = lineHubs(line);
  // CSVはゲームの駅ID（尻内・八戸など）で書いてあるので、IDがそのまま路線上にあればそれを優先（表示名は1981年の名前に変えてある）
  if (D.stations[nm] && hs.has(nm)) return { hub: nm };
  const hubs = (hubsByLabel.get(nm) || []);
  const onLine = hubs.find((h) => hs.has(h));
  if (onLine) return { hub: onLine };
  // ゲームの駅名が古い呼び名のもの（1971年に尻内→八戸と改称。ゲームの東北本線は「尻内」）
  // 「萩」は長門市の位置の主要駅（萩_長門市）の旧表示名。CSVでは長門市の時刻を「萩」と書いてある
  const ALIAS = { 八戸: ['尻内'], 萩: ['萩_長門市'] };
  for (const al of ALIAS[nm] || []) { const h = (hubsByLabel.get(al) || []).find((x) => hs.has(x)); if (h) return { hub: h }; }
  const mins = minorByName.get(nm) || [];
  const mOn = mins.find((i) => { const [u, v] = String(A.all[i][4]).split('|'); return hs.has(u) && hs.has(v); });
  if (mOn != null) return { minor: mOn };
  if (hubs.length) return { hub: hubs[0], offLine: true };
  if (mins.length) return { minor: mins[0], offLine: true };
  return null;
};

// ---- 列車を組み立てる（同じ列車番号はページをまたいでつなぐ） ----
const byNo = new Map();
// ページ番号の順に処理する（ファイル名の順だと、ページをまたぐ列車のつながりの判断が狂う）
const pageNo = (pg) => { const m = String(pg.meta.page || '').match(/p\.(\d+)/); return m ? +m[1] : 0; };
pages.sort((a, b) => pageNo(a) - pageNo(b) || (a.file < b.file ? -1 : 1));
for (const pg of pages) {
  const nos = pg.head['列車番号'];
  nos.forEach((no, c) => {
    if (!no) return;
    // 列車番号は地域ちがいで重なることがある（例：4002＝さくら・日本海2号）ので、列車名もキーに入れる
    const nm0 = (pg.head['列車名'] && pg.head['列車名'][c]) || '';
    // 同じ番号でも地域ちがいの別列車（例：423M＝東海道の静岡地区と山陽の姫路地区）があるので、
    // 前のページの続きかどうかを「前ページ最後の時刻から6時間以内に始まる」で判断し、ちがえば別の列車にする
    const firstMin = (() => { for (const r of pg.stRows) { const c0 = parseCell(r[c + 1]); if (c0 && !c0.err) { const v = c0.dep != null ? c0.dep : c0.arr; if (v != null) return v; } } return null; })();
    const lastMin = (T0) => { for (let i = T0.pts.length - 1; i >= 0; i--) { const q = T0.pts[i]; const v = q.arr != null ? q.arr : q.dep; if (v != null) return v; } return null; };
    // 「#別列車,941M,567M」と書いた番号は、前のページの同じ番号とつなげない（時間が近くても地域ちがいの別列車）
    const sepNos = new Set(String(pg.meta['別列車'] || '').split(/[,\s]+/).filter(Boolean));
    // 「#系統,東京口上り」のように書いたページどうしは、同じ番号を同じ列車としてつなぐ（ほかのページの同番号とは混ぜない）
    const grp = String(pg.meta['系統'] || '').trim();
    let key = grp ? `${no}|${pg.meta.dir}|${nm0}@${grp}` : `${no}|${pg.meta.dir}|${nm0}`, k2 = 1;
    while (!grp && byNo.has(key)) {
      const T0 = byNo.get(key);
      if (T0.files.has(pg.file)) break;
      if (sepNos.has(no)) { key = `${no}|${pg.meta.dir}|${nm0}#${++k2}`; continue; }
      const lm = lastMin(T0);
      if (lm == null || firstMin == null) break;
      const gap = (((firstMin - lm) % 1440) + 1440) % 1440;
      if (gap <= 360) break;
      key = `${no}|${pg.meta.dir}|${nm0}#${++k2}`;
    }
    if (!byNo.has(key)) byNo.set(key, { no, dir: pg.meta.dir, name: '', kind: '', lines: new Set(), pts: [], files: new Set(), note: '' });
    const T = byNo.get(key);
    T.files.add(pg.file); pg.line.ids.forEach((id) => T.lines.add(id));
    if (pg.head['列車名'] && pg.head['列車名'][c]) T.name = pg.head['列車名'][c];
    if (pg.head['種別'] && pg.head['種別'][c]) T.kind = pg.head['種別'][c];
    if (pg.head['備考'] && pg.head['備考'][c]) T.note = pg.head['備考'][c];
    if (pg.meta.page) T.pages = (T.pages || new Set()).add(pg.meta.page);
    for (const r of pg.stRows) {
      const cell = parseCell(r[c + 1]);
      if (!cell) continue;
      if (cell.err) { warn(pg.file, `${no} ${r[0]} の時刻「${cell.err}」が読めません`); continue; }
      const where = resolveStation(r[0], pg.line);
      if (!where) { warn(pg.file, `駅名「${r[0]}」がゲームのデータにありません`); continue; }
      if (where.offLine && process.env.TT_DEBUG) console.log('offLine', pg.file, r[0]);
      T.pts.push(Object.assign({ name: r[0], file: pg.file }, where, cell));
    }
  });
}

// ---- ゲーム形式へ ----
const out = [];
const covered = new Map(); // lineId|dir -> Set(hub)
const localCov = new Map(); // file|lineId|dir -> {hubs, from, to}
let seq = 0;
for (const T of byNo.values()) {
  // 日付またぎ：時刻が戻ったら+1440
  let base = 0, last = -1;
  for (const p of T.pts) for (const k of ['arr', 'dep']) {
    if (p[k] == null) continue;
    let v = p[k] + base;
    if (v < last - 1) { base += 1440; v += 1440; }
    p[k] = v; last = Math.max(last, v);
  }
  let hubs = T.pts.filter((p) => p.hub);
  const shin = /^(ひかり|こだま)$/.test(T.kind);
  // 時刻表に載っていない途中の主要駅は、ゲームの線路の最短経路で補って「通過」扱いにする
  const filled = [];
  for (let i = 0; i < hubs.length; i++) {
    if (i > 0 && hubs[i - 1].hub !== hubs[i].hub && !adjOk(hubs[i - 1].hub, hubs[i].hub, shin)) {
      const path = fillPath(hubs[i - 1].hub, hubs[i].hub, T.lines, shin);
      if (path && path.length <= 60) for (const h of path.slice(1, -1)) filled.push({ hub: h, name: (D.stations[h] || {}).label || h, pass: true, filled: true });
    }
    if (i > 0 && hubs[i - 1].hub === hubs[i].hub) { const q = filled[filled.length - 1]; if (hubs[i].dep != null) q.dep = hubs[i].dep; continue; }
    filled.push(hubs[i]);
  }
  hubs = filled;
  // 始発・終着が主要駅でない（例：白浜）とき、端の通過扱いの主要駅をその駅の時刻で停車扱いにする（終端の近似）
  {
    const timed = T.pts.filter((p) => p.arr != null || p.dep != null);
    const fst = timed[0], lst = timed[timed.length - 1];
    if (hubs.length && hubs[hubs.length - 1].pass && lst && !lst.hub) { const h = hubs[hubs.length - 1]; h.pass = false; h.arr = lst.arr != null ? lst.arr : lst.dep; h.dep = null; h.approxEnd = lst.name; }
    if (hubs.length && hubs[0].pass && fst && !fst.hub) { const h = hubs[0]; h.pass = false; h.dep = fst.dep != null ? fst.dep : fst.arr; h.arr = null; h.approxEnd = fst.name; }
  }
  const startMark = T.pts.length && T.pts[0].arr == null && T.pts[0].dep != null;
  const endMark = T.pts.length && T.pts[T.pts.length - 1].dep == null && T.pts[T.pts.length - 1].arr != null;
  if (hubs.length < 2) { warn([...T.files][0], `${T.no}：主要駅が2つ未満なので取り込めません`); continue; }
  // 隣り合うハブがゲームの線路でつながっているか
  let ok = true;
  for (let i = 1; i < hubs.length; i++) if (!D.edgePaths[canon(hubs[i - 1].hub, hubs[i].hub)]) { ok = false; warn([...T.files][0], `${T.no}：${hubs[i - 1].hub}→${hubs[i].hub} はゲームの線路で隣どうしではありません（途中の主要駅が抜けていないか）`); }
  if (!ok) continue;
  // 通過駅の時刻を距離で補間
  const km = [0]; for (let i = 1; i < hubs.length; i++) km.push(km[i - 1] + (edgeLen(hubs[i - 1].hub, hubs[i].hub) || 1));
  for (let i = 0; i < hubs.length; i++) {
    const p = hubs[i];
    if (!p.pass) continue;
    let a = i - 1; while (a >= 0 && hubs[a].pass) a--;
    let b = i + 1; while (b < hubs.length && hubs[b].pass) b++;
    if (a < 0 || b >= hubs.length) { warn([...T.files][0], `${T.no}：通過駅 ${p.name} の前後に時刻がありません`); ok = false; break; }
    const ta = hubs[a].dep != null ? hubs[a].dep : hubs[a].arr, tb = hubs[b].arr != null ? hubs[b].arr : hubs[b].dep;
    const t = ta + (tb - ta) * ((km[i] - km[a]) / Math.max(0.01, km[b] - km[a]));
    p.arr = p.dep = Math.round(t * 10) / 10;
  }
  if (!ok) continue;
  for (const p of hubs) { if (p.arr == null) p.arr = p.dep; if (p.dep == null) p.dep = p.arr; }
  for (let i = 1; i < hubs.length; i++) if (hubs[i].arr < hubs[i - 1].dep) { warn([...T.files][0], `${T.no}：${hubs[i].name} の時刻が前の駅より早い`); ok = false; }
  if (!ok) continue;
  const lineIds = [];
  for (let i = 1; i < hubs.length; i++) { const ls = lineOfEdge(hubs[i - 1].hub, hubs[i].hub); const id = (ls.find((l) => T.lines.has(l.id)) || ls.find((l) => shin || !SHIN.has(l.id)) || {}).id; if (id != null && !lineIds.includes(id)) lineIds.push(id); }
  // 1981年10月改正（56-10）の読み替え：1980年10月号の列車のうち、1981年には名前が変わったもの（時刻は1980年のまま）
  const rev = REV_5610.find((r) => r.no === T.no && (T.name || '').includes(r.from));
  if (rev) { T.name = rev.to; T.kind = rev.kind; T.note = rev.note; }
  const kind = T.kind || (/^(\d+)M$/.test(T.no) ? '普通' : '');
  const type = TYPE[kind] || (T.name ? 'ltd' : 'local');
  const bare = T.name ? T.name.replace(/^「|」$/g, '') : '';
  const named = bare ? gameTrains.filter((g) => g.dir === T.dir && g.name && (g.name === bare || g.name.includes(`「${bare.replace(/\d+号$/, '')}`))) : [];
  const label0 = D.stations[hubs[0].hub] ? D.stations[hubs[0].hub].label : hubs[0].hub;
  const labelN = D.stations[hubs[hubs.length - 1].hub] ? D.stations[hubs[hubs.length - 1].hub].label : hubs[hubs.length - 1].hub;
  const sameEnds = (g) => (g.origin === label0 || g.origin === hubs[0].hub) && (g.dest === labelN || g.dest === hubs[hubs.length - 1].hub);
  const twin = named.find((g) => (g.name === bare || g.name.includes(`「${bare}」`)) && sameEnds(g)) || named.find(sameEnds) || null;
  const same = twin || gameTrains.find((g) => g.no === T.no) || named[0];
  const electrified = gameTrains.some((g) => g.car === 'shonan' && (g.lineIds || []).some((id) => T.lines.has(id)));
  const car = same ? same.car : ({ ltd: 'limited', bluetrain: 'bluetrain', exp: 'retro', local: electrified ? 'shonan' : 'kiha', rapid: 'shonan', shinkansen: 'shinkansen_0' }[type]);
  const explicit = startMark && endMark; // 始発「発」と終着「着」が両方書かれていれば、この列車はこれで全区間
  const complete = !named.length || !!twin || explicit;
  const replaceId = twin ? twin.id : (explicit && named.length ? ((named.find((g) => g.name === bare || (rev && g.name.includes(`「${bare}」`))) || {}).id || null) : null);
  if (!complete) warn([...T.files][0], `${T.no} ${bare}：${label0}〜${labelN}まで。ゲームの同名列車（${named.map((g) => `${g.origin}〜${g.dest}`).join('・')}）の全区間がそろうまでゲーム側のダイヤを使います`);
  const label = D.stations[hubs[0].hub] ? D.stations[hubs[0].hub].label : hubs[0].hub;
  const destL = D.stations[hubs[hubs.length - 1].hub] ? D.stations[hubs[hubs.length - 1].hub].label : hubs[hubs.length - 1].hub;
  const lineName = (D.lines.find((l) => l.id === lineIds[0]) || {}).name || '';
  const name = type === 'shinkansen' && bare ? bare : T.name ? `${kind === '寝台特急' ? '寝台特急' : kind || '特急'}「${T.name.replace(/^「|」$/g, '')}」` : `${kind || '普通'}（${lineName.replace(/本線$/, '線')}）`;
  const minorTimes = {};
  for (const p of T.pts) if (p.minor != null && !p.pass) minorTimes[p.minor] = [p.arr != null ? p.arr : p.dep, p.dep != null ? p.dep : p.arr];
  out.push({
    id: `R${String(++seq).padStart(4, '0')}`, no: T.no, name, type, typeLabel: kind || '普通', car, dir: T.dir, lineIds,
    origin: label, dest: destL, note: T.note || '', real: true, bare, srcLabel: T.pages ? [...T.pages].join('・') : '', complete, replaces: replaceId, src: [...T.files],
    stops: hubs.map((p) => ({ st: p.hub, arr: p.arr, dep: p.dep, pass: !!p.pass })),
    minorTimes,
  });
  // 普通列車の置き換え範囲は「普通列車も載ったページ」だけで決める（今は新幹線のみ。特急・寝台のページで在来線の普通列車を消さない）
  // 普通・快速：載っているページ（CSVファイル）ごとに、線区・方向・主要駅・始発時刻の範囲を記録。
  // ゲーム側の普通列車で「全停車駅がこの範囲の主要駅」かつ「始発時刻がこの範囲」のものを本物に置き換える
  if (complete && /^(local|rapid)$/.test(type)) {
    // ページごとに、そのページに載っている区間（主要駅）と、そのページでの最初の時刻を使う
    let cur = null; const byFile = new Map();
    for (const p of hubs) {
      if (p.file) cur = p.file; if (!cur) continue;
      if (!byFile.has(cur)) byFile.set(cur, { hubs: [], t0: null });
      const e = byFile.get(cur); e.hubs.push(p.hub);
      if (e.t0 == null && !p.pass) e.t0 = p.dep != null ? p.dep : p.arr;
    }
    for (const [f, e] of byFile) for (const id of lineIds) {
      if (e.t0 == null) continue;
      const t0 = ((e.t0 % 1440) + 1440) % 1440;
      const k = `${f}|${id}|${T.dir}`;
      if (!localCov.has(k)) localCov.set(k, { lineId: id, dir: T.dir, hubs: new Set(), from: t0, to: t0 });
      const c = localCov.get(k); e.hubs.forEach((h) => c.hubs.add(h)); c.from = Math.min(c.from, t0); c.to = Math.max(c.to, t0);
    }
  }
  if (complete && shin) for (const id of lineIds) { const k = `${id}|${T.dir}`; if (!covered.has(k)) covered.set(k, new Set()); hubs.forEach((p) => covered.get(k).add(p.hub)); }
}

// 新幹線：取り込んだページの時間帯（同じ始発駅・同じ方向）にあるゲームの列車は、本物と入れ替える
const dropIds = [];
for (const g of gameTrains.filter((g) => g.type === 'shinkansen')) {
  const deps = out.filter((t) => t.type === 'shinkansen' && t.complete && t.dir === g.dir && t.origin === g.origin).map((t) => t.stops[0].dep);
  if (!deps.length || out.some((t) => t.replaces === g.id)) continue;
  const d0 = g.stops[0].dep;
  if (d0 >= Math.min(...deps) - 1 && d0 <= Math.max(...deps) + 1) dropIds.push(g.id);
}
// 昼の特急：同じ愛称・同じ方向の列車を本物で取り込んだら、ゲーム側の同名列車（本物にない号数を含む）は本物に置き換える
const series = new Map();
for (const t of out) if (t.complete && (t.type === 'ltd' || t.type === 'exp') && t.bare) { const b = t.bare.replace(/\d+号$/, ''); series.set(`${b}|${t.dir}`, (series.get(`${b}|${t.dir}`) || new Set(t.lineIds))); t.lineIds.forEach((id) => series.get(`${b}|${t.dir}`).add(id)); }
for (const g of gameTrains) {
  // 愛称の中の（室蘭）などの注記は外してくらべる（「ライラック（室蘭）3号」→ ライラック）
  const m0 = /「([^」]+?)(\d+号)?」/.exec(g.name || '');
  const m = m0 && [m0[0], m0[1].replace(/（[^）]*）/g, ''), m0[2]];
  if ((g.type !== 'ltd' && g.type !== 'exp') || !m || g.type !== (out.find((t) => t.bare && t.bare.replace(/\d+号$/, '') === m[1]) || {}).type || out.some((t) => t.replaces === g.id) || dropIds.includes(g.id)) continue;
  // 時刻表とゲームで上り・下りの向きが逆の線区（釧網本線など）は、始発・終着が同じ本物があれば向きをまたいでくらべる
  const odir = g.dir === 'down' ? 'up' : 'down';
  const ls = series.get(`${m[1]}|${g.dir}`) || (out.some((t) => t.complete && t.dir === odir && t.bare && t.bare.replace(/\d+号$/, '') === m[1] && t.origin === g.origin && t.dest === g.dest) ? series.get(`${m[1]}|${odir}`) : null);
  // 急行は、同じ愛称の本物（全区間）が始発か終着をゲーム側と同じくしている時だけ（米原〜大阪だけ写した夜行急行などで消さない）
  const endsOk = g.type !== 'exp' || out.some((t) => t.complete && t.type === 'exp' && t.dir === g.dir && t.bare && t.bare.replace(/\d+号$/, '') === m[1] && (t.origin === g.origin || t.dest === g.dest)) || out.some((t) => t.complete && t.type === 'exp' && t.bare && t.bare.replace(/\d+号$/, '') === m[1] && t.origin === g.origin && t.dest === g.dest);
  if (ls && endsOk && (g.lineIds || []).some((id) => ls.has(id))) dropIds.push(g.id);
}
// 同じ列車を名前を変えて作っていた作り物（本物の別名の列車と二重に走る）：本物が取りこまれていれば外す
//   夜行急行「まりも」＝1980年の狩勝7・8号、夜行急行「大雪6号」（網走→札幌）＝大雪8号
const ALIAS_DROP = [
  { fake: /^夜行急行「まりも」/, real: /^狩勝[78]号$/ },
  { fake: /^夜行急行「大雪6号」/, real: /^大雪8号$/ },
];
for (const a of ALIAS_DROP) {
  if (!out.some((t) => t.complete && t.bare && a.real.test(t.bare))) continue;
  for (const g of gameTrains) if (a.fake.test(g.name || '') && !out.some((t) => t.replaces === g.id) && !dropIds.includes(g.id)) dropIds.push(g.id);
}
// 新幹線：1980年10月号の新幹線ページ（p.45〜49）は定期列車を全部書き写したので、ゲーム側の新幹線は全部本物に置き換える
if (out.some((t) => t.type === 'shinkansen' && t.complete)) {
  for (const g of gameTrains) if (g.type === 'shinkansen' && !out.some((t) => t.replaces === g.id) && !dropIds.includes(g.id)) dropIds.push(g.id);
}
// 特急・急行：線区ページの特急・急行欄まで書き写し終えた路線（_優等列車_完了.txt に1行1路線名）では、
// ゲーム側の名前つき列車（特急・急行・寝台）は、走る路線が全部「完了」なら本物にない列車として外す
const NAMED_TYPES = new Set(['ltd', 'exp', 'bluetrain']);
const namedDoneFile = path.join(SRC, '_優等列車_完了.txt');
const namedDone = new Set();
if (fs.existsSync(namedDoneFile)) for (const l of fs.readFileSync(namedDoneFile, 'utf8').split(/\r?\n/)) {
  const nm = l.replace(/#.*/, '').trim(); if (!nm) continue;
  const ln = lineByName.get(nm); if (ln) namedDone.add(ln.id); else problems.push(`_優等列車_完了.txt: 路線名「${nm}」がゲームにありません`);
}
for (const g of gameTrains) {
  if (!NAMED_TYPES.has(g.type) || !(g.lineIds || []).length || out.some((t) => t.replaces === g.id) || dropIds.includes(g.id)) continue;
  if (g.lineIds.every((id) => namedDone.has(id))) dropIds.push(g.id);
}
// 普通・快速・連絡船：ページの範囲（coverage）にまたがる長い作り物（例：豊橋〜名古屋〜米原の普通、東京23:30の大垣夜行）や作り物の連絡船も、
// 走る区間のすべて（4区間以上なら3/4以上）で、同じ向き・前後3時間以内に本物の列車が同じ区間を走っていれば外す（本物が書き写してある時間帯だけ消える）
{
  const LOCALISH = /^(local|rapid|mixed)$/;
  const segIdx = new Map(); // `${type群}|${a}>${b}` → 本物がaを出る時刻の一覧
  const grp = (t) => (t.type === 'ferry' ? 'F' : LOCALISH.test(t.type) ? 'L' : null);
  for (const t of out) {
    const gk = grp(t); if (!gk) continue;
    for (let i = 1; i < t.stops.length; i++) {
      const k = `${gk}|${t.stops[i - 1].st}>${t.stops[i].st}`;
      if (!segIdx.has(k)) segIdx.set(k, []);
      segIdx.get(k).push(t.stops[i - 1].dep);
    }
  }
  const near = (arr, m, w) => arr.some((x) => { const d = Math.abs(((x - m) % 1440 + 2160) % 1440 - 720); return 720 - d <= w; });
  let nSeg = 0;
  for (const g of gameTrains) {
    const gk = grp(g); if (!gk || !(g.stops || []).length || out.some((t) => t.replaces === g.id) || dropIds.includes(g.id)) continue;
    const w = gk === 'F' ? 720 : 180;
    // 区間の3/4以上（端の国電区間などを除く）で本物が走っていれば、その作り物は外す
    let hit = 0; const nS = g.stops.length - 1;
    for (let i = 1; i <= nS; i++) {
      const arr = segIdx.get(`${gk}|${g.stops[i - 1].st}>${g.stops[i].st}`);
      if (arr && near(arr, g.stops[i - 1].dep, w)) hit++;
    }
    if (nS >= 1 && (hit === nS || (nS >= 4 && hit / nS >= 0.75))) { dropIds.push(g.id); nSeg++; }
  }
  console.log(`区間ごとに本物がそろっている作り物の普通・連絡船：${nSeg} 本を外す`);
}
// 国電（山手線など）：1980年10月号には山手線の時刻が載っていない（主要駅までの所要時間と運転間隔だけ）。
// _国電.json の所要時間・運転間隔から1日の電車を組み立て、ゲーム側のその路線だけを走る普通列車と入れ替える（📖はつけない＝推定）
const kokudenFile = path.join(SRC, '_国電.json');
const estTrains = [];
if (fs.existsSync(kokudenFile)) {
  const K = JSON.parse(fs.readFileSync(kokudenFile, 'utf8'));
  for (const kd of K.lines || []) {
    const ln = lineByName.get(kd.line); if (!ln) { problems.push(`_国電.json: 路線名「${kd.line}」がゲームにありません`); continue; }
    if (kd.dropGame !== false) for (const g of gameTrains) if ((g.lineIds || []).length === 1 && g.lineIds[0] === ln.id && /^(local|rapid)$/.test(g.type) && !dropIds.includes(g.id)) dropIds.push(g.id);
    for (const [dir, run] of Object.entries(kd.runs)) {
      const hubOf = (nm) => { const r = resolveStation(nm, { segs: ln.segs || [] }); return r && r.hub; };
      const pat = run.stops.map(([nm, t]) => ({ st: hubOf(nm), t }));
      if (pat.some((p) => !p.st)) { problems.push(`_国電.json: ${kd.line} ${dir} の駅名がゲームにありません`); continue; }
      let n = 0;
      for (const [from, to, every] of kd.headways) {
        for (let t0 = parseHM(from) + (run.offset || 0), end = parseHM(to) + (parseHM(to) < parseHM(from) ? 1440 : 0); t0 < end; t0 += every) {
          const dwell = kd.dwell || 0.5;
          estTrains.push({
            id: `K${kd.idTag || ''}${ln.id}${dir === 'down' ? 'D' : 'U'}${String(++n).padStart(3, '0')}`, no: '', name: `普通（${kd.label || kd.line}・${kd.car || '103系'}）`, type: 'local', typeLabel: '普通', car: 'shonan', dir, lineIds: [ln.id],
            origin: run.originLabel || (D.stations[pat[0].st] || {}).label || pat[0].st, dest: run.destLabel || (D.stations[pat[pat.length - 1].st] || {}).label || pat[pat.length - 1].st,
            note: kd.note || '', real: false, est: true,
            stops: pat.map((p, i) => ({ st: p.st, arr: Math.round((t0 + p.t) * 10) / 10, dep: Math.round((t0 + p.t + (i && i < pat.length - 1 ? dwell : 0)) * 10) / 10, pass: false })),
          });
        }
      }
    }
  }
}
const coverage = [...covered.entries()].map(([k, s]) => { const [lineId, dir] = k.split('|'); return { lineId: +lineId, dir, hubs: [...s] }; });
for (const c of localCov.values()) coverage.push({ lineId: c.lineId, dir: c.dir, hubs: [...c.hubs], from: c.from, to: c.to });

// ---- 進捗表 ----
const report = [];
report.push('# 本物の時刻表（1980年10月号）取り込みの進捗', '');
report.push(`自動生成：${new Date().toISOString().slice(0, 10)}　CSV ${files.length} ファイル、取り込めた列車 ${out.length} 本`, '');
if (problems.length) { report.push('## 直すところ', ''); problems.slice(0, 300).forEach((p) => report.push(`- ${p}`)); report.push(''); }
report.push('普通列車と特急・急行を分けて数えます。「特急・急行」の「作り物」は、まだ本物の時刻表から書き写していないゲーム用の列車の本数です（0になれば完了）。', '');
report.push('## 路線ごと（ゲームの全路線）', '', '| 地域 | 路線 | 普通 下り | 普通 上り | 特急・急行 本物 | 特急・急行 作り物（残り） | ゲームの列車（参考） |', '|---|---|---|---|---|---|---|');
for (const l of D.lines) {
  const isNamed = (t) => NAMED_TYPES.has(t.type) || t.type === 'shinkansen';
  const cnt = (dir) => out.filter((t) => t.lineIds.includes(l.id) && t.dir === dir && !isNamed(t)).length;
  const g = gameTrains.filter((t) => (t.lineIds || []).includes(l.id)).length;
  const d = cnt('down'), u = cnt('up');
  const nReal = out.filter((t) => t.lineIds.includes(l.id) && isNamed(t)).length;
  const replacedIds = new Set(out.map((t) => t.replaces).filter(Boolean).concat(dropIds));
  const nFake = gameTrains.filter((t) => (t.lineIds || []).includes(l.id) && isNamed(t) && !replacedIds.has(t.id)).length;
  report.push(`| ${l.region || ''} | ${l.name} | ${d ? `✅ ${d}本` : '—'} | ${u ? `✅ ${u}本` : '—'} | ${nReal ? `${nReal}本` : '—'} | ${nFake ? `⚠ ${nFake}本` : '✅ 0'} | ${g}本 |`);
}

if (!CHECK_ONLY) {
  const pack = {
    meta: { areaId: 'real_1981_timetable', areaName: '本物の時刻表（交通公社の時刻表 1980年10月号）から取り込んだ列車', trainCount: out.length, coverage, dropIds },
    lines: [], trains: out, estTrains,
  };
  fs.writeFileSync(OUT, `// 自動生成：scripts/import_real_timetable.js（手で編集しない）\n// 出典：交通公社の時刻表 1980年10月号（timetable_src/ の書き写し）\nwindow.JNR_V15_REAL_SCHEDULE = ${JSON.stringify(pack)};\n`);
  fs.writeFileSync(REPORT, report.join('\n') + '\n');
}
console.log(`CSV ${files.length} ファイル → 列車 ${out.length} 本（ゲーム側の入れ替え ${out.filter((t) => t.replaces).length + dropIds.length} 本）／カバー ${coverage.length} 線区・方向／要修正 ${problems.length} 件`);
problems.slice(0, 30).forEach((p) => console.log('  ⚠ ' + p));
if (!CHECK_ONLY) console.log(`出力：${path.relative(ROOT, OUT)}、${path.relative(ROOT, REPORT)}`);
