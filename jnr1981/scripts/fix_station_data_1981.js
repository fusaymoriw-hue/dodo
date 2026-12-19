#!/usr/bin/env node
// 駅データの手直し（v15.74）。何度実行しても同じ結果になる。
//  1) 位置がずれていた主要駅（国縫・登別・寺前・比立内・北進・八戸＝本八戸・口羽）を、国土数値情報N05の同名駅の位置へ動かす。
//     線路の描画（edgePaths・lines.paths）と、前後の小駅の並び（edgeSeq・lineSeq）も直す。
//  2) 主要駅と同じ場所に同じ名前の小駅が二重に入っていたもの（八戸・石勝高原・斜里・峰山・長門市・徳山など）は、
//     小駅のほうを地図・乗車の並びから外し（retired に記録）、検索にも出さない。
// 使い方：node scripts/fix_station_data_1981.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const load = (f, v) => {
  const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tag = `window.${v} = `;
  const i = t.indexOf(tag);
  return { f, head: t.slice(0, i + tag.length), obj: JSON.parse(t.slice(i + tag.length).trim().replace(/;\s*$/, '')) };
};
const save = (x) => fs.writeFileSync(path.join(ROOT, x.f), `${x.head}${JSON.stringify(x.obj)};\n`);
const DF = load('js/jnr1981_data.js', 'JNR_1981_DATA');
const AF = load('js/jnr1981_all_stations.js', 'JNR_1981_ALL_STATIONS');
const D = DF.obj, A = AF.obj;
const km = (a, b) => { const r = Math.PI / 180; return 6371 * Math.hypot((b[1] - a[1]) * r * Math.cos(a[0] * r), (b[0] - a[0]) * r); };
const same = (p, q) => Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;
const retired = new Set(A.retired || []);
const dropFromSeqs = (ix) => {
  retired.add(ix);
  for (const k of Object.keys(A.edgeSeq)) A.edgeSeq[k] = A.edgeSeq[k].filter(([, i]) => i !== ix);
  for (const k of Object.keys(A.lineSeq)) A.lineSeq[k] = A.lineSeq[k].filter((i) => i !== ix);
};
// 折れ線への投影：[距離km, 先頭からの割合0..1]
const project = (pts, p) => {
  let best = [Infinity, 0], total = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const l = km(pts[i - 1], pts[i]); seg.push(l); total += l; }
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const ky = 111.0, kx = 111.0 * Math.cos(a[0] * Math.PI / 180);
    const vx = (b[1] - a[1]) * kx, vy = (b[0] - a[0]) * ky, wx = (p[1] - a[1]) * kx, wy = (p[0] - a[0]) * ky;
    const L2 = vx * vx + vy * vy; let t = L2 ? (wx * vx + wy * vy) / L2 : 0; t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(wx - t * vx, wy - t * vy);
    if (d < best[0]) best = [d, total ? (acc + t * seg[i - 1]) / total : 0];
    acc += seg[i - 1];
  }
  return best;
};

// ---- 1) 位置のずれた主要駅を動かす ----
const MOVE = ['国縫', '登別', '寺前', '比立内', '北進', '八戸', '浜口_口羽'];
for (const H of MOVE) {
  const st = D.stations[H]; const hi = A.hubIdx[H];
  const old = [st.lat, st.lon];
  const mi = A.all.findIndex((r, i) => r[5] !== -1 && r[0] === st.label && !retired.has(i) && km(old, [r[1], r[2]]) < 25);
  if (mi < 0) { console.log(`${H}：済み（同名の小駅なし）`); continue; }
  const nw = [A.all[mi][1], A.all[mi][2]];
  console.log(`${H}：${old.join(',')} → ${nw.join(',')}（${km(old, nw).toFixed(1)}km）`);
  st.lat = nw[0]; st.lon = nw[1];
  A.all[hi][1] = nw[0]; A.all[hi][2] = nw[1];
  const edges = Object.keys(D.edgePaths).filter((k) => k.split('|').includes(H));
  for (const k of edges) D.edgePaths[k] = D.edgePaths[k].map((p) => (same(p, old) ? nw.slice() : p));
  for (const l of D.lines) l.paths = (l.paths || []).map((pl) => pl.map((p) => (same(p, old) ? nw.slice() : p)));
  dropFromSeqs(mi);
  // 前後の小駅を、どちらの区間に入るか投影し直す
  const ms = new Set();
  for (const k of edges) for (const [, i] of (A.edgeSeq[k] || [])) ms.add(i);
  const by = Object.fromEntries(edges.map((k) => [k, []]));
  const keepHub = Object.fromEntries(edges.map((k) => [k, (A.edgeSeq[k] || []).filter(([, i]) => A.all[i][5] === -1)]));
  for (const i of ms) {
    if (A.all[i][5] === -1) continue; // 区間の並びに主要駅が入っている場合はそのまま
    const p = [A.all[i][1], A.all[i][2]];
    let best = null;
    for (const k of edges) { const [d, t] = project(D.edgePaths[k], p); if (!best || d < best.d) best = { k, d, t }; }
    const t1000 = Math.max(1, Math.min(999, Math.round(best.t * 1000)));
    A.all[i][4] = best.k; A.all[i][5] = t1000; by[best.k].push([t1000, i]);
  }
  for (const k of edges) A.edgeSeq[k] = by[k].concat(keepHub[k]).sort((a, b) => a[0] - b[0]);
  // 路線ごとの並び（lineSeq）：前後の主要駅のあいだを、折れ線上の位置で並べ直す
  for (const l of D.lines) {
    const seq = A.lineSeq[l.id]; if (!seq) continue;
    const pos = seq.indexOf(hi); if (pos <= 0 || pos >= seq.length - 1) continue;
    const isHub = (i) => A.all[i][5] === -1;
    let a = pos - 1; while (a > 0 && !isHub(seq[a])) a--;
    let b = pos + 1; while (b < seq.length - 1 && !isHub(seq[b])) b++;
    const P = seq[a], N = seq[b];
    const kp = [A.all[P][4], H].sort().join('|'), kn = [H, A.all[N][4]].sort().join('|');
    const pl1 = D.edgePaths[kp], pl2 = D.edgePaths[kn];
    if (!pl1 || !pl2 || !isHub(P) || !isHub(N)) continue;
    const o1 = same(pl1[pl1.length - 1], nw) ? pl1 : pl1.slice().reverse();
    const o2 = same(pl2[0], nw) ? pl2 : pl2.slice().reverse();
    const line = o1.concat(o2.slice(1));
    const inner = seq.slice(a + 1, b).map((i) => [project(line, [A.all[i][1], A.all[i][2]])[1], i]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    A.lineSeq[l.id] = seq.slice(0, a + 1).concat(inner, seq.slice(b));
  }
}

// ---- 1b) あとから足したハブ（三島・新大阪・新横浜・新倉敷・新下関・西明石）は行が小駅あつかい（[5]が数）のままだった
//         → 駅ウォーク・検索で列車が出ないので、ハブの印（-1）にする
for (const [nm, i] of Object.entries(A.hubIdx || {})) {
  const r = A.all[i];
  if (r && r[0] === nm && r[4] === nm && r[5] !== -1) { console.log(`ハブの印をつける：${nm}`); r[5] = -1; }
}

// ---- 2) 主要駅と同じ場所・同じ名前の小駅（二重登録）を外す ----
const hubs = A.all.map((r, i) => [r, i]).filter(([r]) => r[5] === -1);
A.all.forEach((r, i) => {
  if (r[5] === -1 || retired.has(i)) return;
  const h = hubs.find(([hr]) => hr[0] === r[0] && km([hr[1], hr[2]], [r[1], r[2]]) < 1.2);
  if (h) { console.log(`二重登録を外す：${r[0]}（${r[4]}）`); dropFromSeqs(i); }
});
A.retired = [...retired].sort((a, b) => a - b);
save(DF); save(AF);
console.log(`外した小駅 ${A.retired.length} 駅`);
