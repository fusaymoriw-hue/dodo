#!/usr/bin/env node
// 本物の時刻表（1981年10月号）の書き写しCSVを、ゲームのダイヤ形式に変換する。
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
  const line = lineByName.get(meta.line);
  if (!line) { warn(f, `#line「${meta.line}」がゲームの路線名にありません`); continue; }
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
  const hubs = (hubsByLabel.get(nm) || []);
  const onLine = hubs.find((h) => hs.has(h));
  if (onLine) return { hub: onLine };
  if (hubs.length) return { hub: hubs[0], offLine: true };
  const mins = minorByName.get(nm) || [];
  const mOn = mins.find((i) => { const [u, v] = String(A.all[i][4]).split('|'); return hs.has(u) && hs.has(v); });
  if (mOn != null) return { minor: mOn };
  if (mins.length) return { minor: mins[0], offLine: true };
  return null;
};

// ---- 列車を組み立てる（同じ列車番号はページをまたいでつなぐ） ----
const byNo = new Map();
for (const pg of pages) {
  const nos = pg.head['列車番号'];
  nos.forEach((no, c) => {
    if (!no) return;
    const key = `${no}|${pg.meta.dir}`;
    if (!byNo.has(key)) byNo.set(key, { no, dir: pg.meta.dir, name: '', kind: '', lines: new Set(), pts: [], files: new Set(), note: '' });
    const T = byNo.get(key);
    T.files.add(pg.file); T.lines.add(pg.line.id);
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
      T.pts.push(Object.assign({ name: r[0], file: pg.file }, where, cell));
    }
  });
}

// ---- ゲーム形式へ ----
const out = [];
const covered = new Map(); // lineId|dir -> Set(hub)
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
  const hubs = T.pts.filter((p) => p.hub);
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
  for (let i = 1; i < hubs.length; i++) { const ls = lineOfEdge(hubs[i - 1].hub, hubs[i].hub); const id = (ls.find((l) => T.lines.has(l.id)) || ls[0] || {}).id; if (id != null && !lineIds.includes(id)) lineIds.push(id); }
  const kind = T.kind || (/^(\d+)M$/.test(T.no) ? '普通' : '');
  const type = TYPE[kind] || (T.name ? 'ltd' : 'local');
  const bare = T.name ? T.name.replace(/^「|」$/g, '') : '';
  const named = bare ? gameTrains.filter((g) => g.dir === T.dir && g.name && (g.name === bare || g.name.includes(`「${bare.replace(/\d+号$/, '')}`))) : [];
  const label0 = D.stations[hubs[0].hub] ? D.stations[hubs[0].hub].label : hubs[0].hub;
  const labelN = D.stations[hubs[hubs.length - 1].hub] ? D.stations[hubs[hubs.length - 1].hub].label : hubs[hubs.length - 1].hub;
  const twin = named.find((g) => g.name === bare && g.origin === label0 && g.dest === labelN) || named.find((g) => g.origin === label0 && g.dest === labelN) || null;
  const same = twin || gameTrains.find((g) => g.no === T.no) || named[0];
  const electrified = gameTrains.some((g) => g.car === 'shonan' && (g.lineIds || []).some((id) => T.lines.has(id)));
  const car = same ? same.car : ({ ltd: 'limited', bluetrain: 'bluetrain', exp: 'retro', local: electrified ? 'shonan' : 'kiha', rapid: 'shonan', shinkansen: 'shinkansen_0' }[type]);
  const explicit = startMark && endMark; // 始発「発」と終着「着」が両方書かれていれば、この列車はこれで全区間
  const complete = !named.length || !!twin || explicit;
  const replaceId = twin ? twin.id : (explicit && named.length ? (named.find((g) => g.name === bare) || named[0]).id : null);
  if (!complete) warn([...T.files][0], `${T.no} ${bare}：${label0}〜${labelN}まで。ゲームの同名列車（${named.map((g) => `${g.origin}〜${g.dest}`).join('・')}）の全区間がそろうまでゲーム側のダイヤを使います`);
  const label = D.stations[hubs[0].hub] ? D.stations[hubs[0].hub].label : hubs[0].hub;
  const destL = D.stations[hubs[hubs.length - 1].hub] ? D.stations[hubs[hubs.length - 1].hub].label : hubs[hubs.length - 1].hub;
  const lineName = (D.lines.find((l) => l.id === lineIds[0]) || {}).name || '';
  const name = type === 'shinkansen' && bare ? bare : T.name ? `${kind === '寝台特急' ? '寝台特急' : kind || '特急'}「${T.name.replace(/^「|」$/g, '')}」` : `${kind || '普通'}（${lineName.replace(/本線$/, '線')}）`;
  const minorTimes = {};
  for (const p of T.pts) if (p.minor != null && !p.pass) minorTimes[p.minor] = [p.arr != null ? p.arr : p.dep, p.dep != null ? p.dep : p.arr];
  out.push({
    id: `R${String(++seq).padStart(4, '0')}`, no: T.no, name, type, typeLabel: kind || '普通', car, dir: T.dir, lineIds,
    origin: label, dest: destL, note: T.note || '', real: true, srcLabel: T.pages ? [...T.pages].join('・') : '', complete, replaces: replaceId, src: [...T.files],
    stops: hubs.map((p) => ({ st: p.hub, arr: p.arr, dep: p.dep, pass: !!p.pass })),
    minorTimes,
  });
  if (complete) for (const id of lineIds) { const k = `${id}|${T.dir}`; if (!covered.has(k)) covered.set(k, new Set()); hubs.forEach((p) => covered.get(k).add(p.hub)); }
}

// 新幹線：取り込んだページの時間帯（同じ始発駅・同じ方向）にあるゲームの列車は、本物と入れ替える
const dropIds = [];
for (const g of gameTrains.filter((g) => g.type === 'shinkansen')) {
  const deps = out.filter((t) => t.type === 'shinkansen' && t.complete && t.dir === g.dir && t.origin === g.origin).map((t) => t.stops[0].dep);
  if (!deps.length || out.some((t) => t.replaces === g.id)) continue;
  const d0 = g.stops[0].dep;
  if (d0 >= Math.min(...deps) - 1 && d0 <= Math.max(...deps) + 1) dropIds.push(g.id);
}
const coverage = [...covered.entries()].map(([k, s]) => { const [lineId, dir] = k.split('|'); return { lineId: +lineId, dir, hubs: [...s] }; });

// ---- 進捗表 ----
const report = [];
report.push('# 本物の時刻表（1981年10月号）取り込みの進捗', '');
report.push(`自動生成：${new Date().toISOString().slice(0, 10)}　CSV ${files.length} ファイル、取り込めた列車 ${out.length} 本`, '');
if (problems.length) { report.push('## 直すところ', ''); problems.slice(0, 300).forEach((p) => report.push(`- ${p}`)); report.push(''); }
report.push('## 路線ごと（ゲームの全路線）', '', '| 地域 | 路線 | 下り | 上り | ゲームの列車（参考） |', '|---|---|---|---|---|');
for (const l of D.lines) {
  const cnt = (dir) => out.filter((t) => t.lineIds.includes(l.id) && t.dir === dir).length;
  const g = gameTrains.filter((t) => (t.lineIds || []).includes(l.id)).length;
  const d = cnt('down'), u = cnt('up');
  report.push(`| ${l.region || ''} | ${l.name} | ${d ? `✅ ${d}本` : '—'} | ${u ? `✅ ${u}本` : '—'} | ${g}本 |`);
}

if (!CHECK_ONLY) {
  const pack = {
    meta: { areaId: 'real_1981_timetable', areaName: '本物の時刻表（交通公社の時刻表 1981年10月号）から取り込んだ列車', trainCount: out.length, coverage, dropIds },
    lines: [], trains: out,
  };
  fs.writeFileSync(OUT, `// 自動生成：scripts/import_real_timetable.js（手で編集しない）\n// 出典：交通公社の時刻表 1981年10月号（timetable_src/ の書き写し）\nwindow.JNR_V15_REAL_SCHEDULE = ${JSON.stringify(pack)};\n`);
  fs.writeFileSync(REPORT, report.join('\n') + '\n');
}
console.log(`CSV ${files.length} ファイル → 列車 ${out.length} 本（ゲーム側の入れ替え ${out.filter((t) => t.replaces).length + dropIds.length} 本）／カバー ${coverage.length} 線区・方向／要修正 ${problems.length} 件`);
problems.slice(0, 30).forEach((p) => console.log('  ⚠ ' + p));
if (!CHECK_ONLY) console.log(`出力：${path.relative(ROOT, OUT)}、${path.relative(ROOT, REPORT)}`);
