#!/usr/bin/env node
// 特急・急行の書き写し（timetable_src/優等/*.txt）を、取り込み用のCSV（timetable_src/900_優等_*.csv）にする。
//   書式（1列車＝見出し1行＋停車駅1行、空行で区切る。# から行末はコメント）：
//     31M | L特急 | やまびこ1号 | 東北本線 | down | p.292
//     上野 発6:33, 大宮 6:58/6:59, 宇都宮 7:53/7:55, ..., 盛岡 着13:01
//   主要駅（ゲームの駅）だけ書けばよい。間の主要駅は取り込み時に線路の最短経路で「通過」として補われる。
// 使い方：node scripts/named_trains_to_csv.js && node scripts/import_real_timetable.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'timetable_src');
const DIR = path.join(SRC, '優等');
for (const f of fs.readdirSync(SRC).filter((f) => /^900_優等_.*\.csv$/.test(f))) fs.unlinkSync(path.join(SRC, f));
let n = 0;
const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.txt') && !f.startsWith('_')).sort() : [];
for (const f of files) {
  const base = f.replace(/\.txt$/, '');
  const lines = fs.readFileSync(path.join(DIR, f), 'utf8').split(/\r?\n/).map((l) => l.replace(/#.*/, '').trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].split('|').map((x) => x.trim());
    if (h.length < 5) { console.error(`${f}: 見出しの形がちがいます：${lines[i]}`); process.exitCode = 1; continue; }
    const [no, kind, name, line, dir, page = ''] = h;
    const stops = (lines[++i] || '').split(/[,、]/).map((x) => x.trim()).filter(Boolean).map((s) => { const m = /^(\S+)\s+(\S+)$/.exec(s); return m ? [m[1], m[2]] : null; });
    if (!stops.length || stops.some((s) => !s)) { console.error(`${f}: ${no} ${name} の停車駅の形がちがいます`); process.exitCode = 1; continue; }
    const out = [
      `# 特急・急行の書き写し（${f} から自動生成。手で編集しない）`,
      `#line,${line}`, `#dir,${dir}`, `#page,時刻表復刻版 1980年10月号 ${page.replace(/（.*$/, '')}`, `#系統,優等_${no}_${name}`,
      `列車番号,${no}`, `種別,${kind}`, `列車名,${name}`,
      ...stops.map(([st, t]) => `${st},${t}`),
    ];
    if (/（/.test(page)) out.splice(1, 0, `# ${page}`);
    fs.writeFileSync(path.join(SRC, `900_優等_${base}_${String(++n).padStart(3, '0')}.csv`), out.join('\n') + '\n');
  }
}
console.log(`特急・急行 ${n} 本 → timetable_src/900_優等_*.csv`);
