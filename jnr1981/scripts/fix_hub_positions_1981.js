#!/usr/bin/env node
// v15.74m3 主な駅（ハブ）の位置を本物（国土数値情報 N05 の1981年の国鉄の駅）へ。名前・番号は変えない。何度実行しても同じ。
//   python3 scripts/n05/hub_positions.py N05-22_Station2.geojson js/jnr1981_data.js scripts/n05/hub_moves.json
//   node scripts/fix_hub_positions_1981.js
//   python3 scripts/n05/make_map_lines.py N05-22_RailroadSection2.geojson js/jnr1981_data.js js/jnr1981_maplines.js
//   node scripts/fix_hub_positions_1981.js   （2回目：深名線の小駅の位置の割合を新しい線の形で）
//   node scripts/import_real_timetable.js     （本物の時刻の列車を新しい道すじで作り直す）
// あわせて深名線を本物の道すじに：ゲームでは 深川→石狩沼田→朱鞠内 だったが、本物は深川で留萠本線と分かれて石狩沼田を通らない。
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
const same = (p, q) => Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;
const ce = (a, b) => (a <= b ? `${a}|${b}` : `${b}|${a}`);

// ---- 1) ハブの位置 ----
const MV = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/n05/hub_moves.json'), 'utf8'));
let moved = 0;
for (const [H, [lat, lon]] of Object.entries(MV)) {
  const st = D.stations[H]; if (!st) continue;
  const old = [st.lat, st.lon], nw = [lat, lon];
  if (same(old, nw)) continue;
  st.lat = lat; st.lon = lon; moved++;
  const hi = A.hubIdx[H];
  if (hi != null && A.all[hi]) { A.all[hi][1] = lat; A.all[hi][2] = lon; }
  for (const k of Object.keys(D.edgePaths)) if (k.split('|').includes(H)) D.edgePaths[k] = D.edgePaths[k].map((p) => (same(p, old) ? nw.slice() : p));
  for (const l of D.lines) l.paths = (l.paths || []).map((pl) => pl.map((p) => (same(p, old) ? nw.slice() : p)));
}
console.log(`ハブの位置を動かした：${moved}駅`);

// ---- 1c) まとめ駅を分ける（v15.74m4）：点の場所の駅名を表示にし、名前のほうの駅を本物の位置に小駅として足す ----
//   西脇_野村：点は野村（時刻も野村）→ 表示「野村」、西脇は鍛冶屋線の小駅
//   東唐津_唐津：点は唐津（唐津線の時刻も唐津）→ 表示「唐津」、東唐津は筑肥線の小駅
//   櫛ケ浜_徳山：表示は徳山だが一覧の名前が櫛ケ浜だった → 一覧も「徳山」、櫛ケ浜は山陽本線（柳井方）の小駅
//   三ノ宮_神戸・珠洲_蛸島・片町_京橋 は点を表示名の駅（三ノ宮・珠洲・片町）へ動かした（hub_positions.py）。神戸・蛸島・京橋はもとから小駅の点がある
{
  const SPLIT = [
    { key: '西脇_野村', label: '野村', add: '西脇', at: [34.98575, 134.96783], edge: ['西脇_野村', '鍛冶屋'] },
    { key: '東唐津_唐津', label: '唐津', add: '東唐津', at: [33.44777, 129.98769], edge: ['東唐津_唐津', '筑前前原'] },
    { key: '櫛ケ浜_徳山', label: '徳山', add: '櫛ケ浜', at: [34.03091, 131.82914], edge: ['柳井', '櫛ケ浜_徳山'] },
  ];
  const retired = new Set(A.retired || []);
  const drop = (ix) => { retired.add(ix); for (const k of Object.keys(A.edgeSeq)) A.edgeSeq[k] = A.edgeSeq[k].filter(([, i]) => i !== ix); for (const k of Object.keys(A.lineSeq)) A.lineSeq[k] = A.lineSeq[k].filter((i) => i !== ix); };
  for (const sp of SPLIT) {
    const st = D.stations[sp.key], hi = A.hubIdx[sp.key]; if (!st || hi == null) continue;
    st.label = sp.label; A.all[hi][0] = sp.label;
    // 同じ場所の同じ名前の小駅（二重）は外す
    A.all.forEach((r, i) => { if (i !== hi && r[0] === sp.label && r[5] !== -1 && !retired.has(i) && Math.hypot(r[1] - st.lat, r[2] - st.lon) < 0.01) drop(i); });
    if (A.all.some((r, i) => r[0] === sp.add && r[5] !== -1 && !retired.has(i) && Math.hypot(r[1] - sp.at[0], r[2] - sp.at[1]) < 0.01)) continue; // もう足してある
    const ek = ce(sp.edge[0], sp.edge[1]);
    const line = D.lines.find((l) => l.segs.some((sg) => sg.some((h, j) => j > 0 && ce(sg[j - 1], h) === ek)));
    const ix = A.all.length;
    A.all.push([sp.add, sp.at[0], sp.at[1], line.id, ek, 500]);
    (A.edgeSeq[ek] = A.edgeSeq[ek] || []).push([500, ix]);
    const ls = A.lineSeq[line.id];
    if (ls) { const pos = ls.indexOf(hi), other = A.hubIdx[sp.edge[0] === sp.key ? sp.edge[1] : sp.edge[0]], po = ls.indexOf(other); if (pos >= 0) ls.splice(po > pos || po < 0 ? pos + 1 : pos, 0, ix); }
    A.count = (A.count || 0) + 1;
    console.log(`まとめ駅を分けた：${sp.key} は「${sp.label}」、${sp.add} を ${ek} の小駅に（${line.name}）`);
  }
  A.retired = [...retired].sort((a, b) => a - b);
}
// 足した小駅の位置の割合（‰）は 2b のあとの「位置の割合」で
// ---- 2) 深名線：深川→朱鞠内→名寄 ----
const SHIN = D.lines.find((l) => l.name === '深名線');
const OLDK = ce('朱鞠内', '石狩沼田'), NEWK = ce('朱鞠内', '深川');
if (SHIN && SHIN.segs.some((s) => s.includes('石狩沼田'))) {
  SHIN.segs = SHIN.segs.map((s) => s.filter((h) => h !== '石狩沼田'));
  const a = D.stations['深川'], b = D.stations['朱鞠内'];
  delete D.edgePaths[OLDK];
  D.edgePaths[NEWK] = NEWK.startsWith('朱鞠内') ? [[b.lat, b.lon], [a.lat, a.lon]] : [[a.lat, a.lon], [b.lat, b.lon]];
  SHIN.paths = SHIN.segs.map((s) => s.map((h) => [D.stations[h].lat, D.stations[h].lon]));
  // 小駅：深川|石狩沼田 に入っていた深名線の駅（円山・上多度志・多度志）と 朱鞠内|石狩沼田 の駅を 朱鞠内|深川 へ
  const fromA = (A.edgeSeq[ce('深川', '石狩沼田')] || []);
  const moveIdx = fromA.filter(([, i]) => A.all[i][3] === SHIN.id).map(([, i]) => i);
  A.edgeSeq[ce('深川', '石狩沼田')] = fromA.filter(([, i]) => A.all[i][3] !== SHIN.id);
  const rest = (A.edgeSeq[OLDK] || []).map(([, i]) => i);
  delete A.edgeSeq[OLDK];
  A.edgeSeq[NEWK] = rest.concat(moveIdx).map((i) => { A.all[i][4] = NEWK; return [500, i]; });
  const hs = A.hubIdx['石狩沼田'];
  if (A.lineSeq[SHIN.id]) A.lineSeq[SHIN.id] = A.lineSeq[SHIN.id].filter((i) => i !== hs);
  console.log(`深名線：${SHIN.segs[0].join('→')}、小駅 ${A.edgeSeq[NEWK].length}駅を ${NEWK} へ`);
}
// 区間の並び（edgeSeq）に入っていない深名線の小駅（円山・上多度志・多度志）も 朱鞠内|深川 へ
if (SHIN && A.edgeSeq[NEWK]) {
  const have = new Set(A.edgeSeq[NEWK].map(([, i]) => i));
  A.all.forEach((r, i) => {
    if (r[3] === SHIN.id && r[5] !== -1 && (r[4] === ce('深川', '石狩沼田') || r[4] === OLDK) && !have.has(i)) { r[4] = NEWK; A.edgeSeq[NEWK].push([500, i]); console.log(`  ${r[0]} を ${NEWK} へ`); }
  });
}
// 小駅の位置の割合（‰、キーの左の駅から）を、いまの線の形で（maplines があれば本物の形）
{
  let M = null;
  try { global.window = {}; require(path.join(ROOT, 'js/jnr1981_maplines.js')); M = global.window.JNR_1981_MAPLINES; } catch (e) { M = null; }
  let pts = D.edgePaths[NEWK];
  if (M && M[NEWK]) { pts = []; let la = 0, lo = 0; for (const t of M[NEWK].split(' ')) { const c = t.split(','); la += +c[0]; lo += +c[1]; pts.push([la / 1e4, lo / 1e4]); } }
  if (pts && A.edgeSeq[NEWK]) {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], (pts[i][1] - pts[i - 1][1]) * 0.72));
    const tot = cum[cum.length - 1];
    A.edgeSeq[NEWK] = A.edgeSeq[NEWK].map(([, i]) => {
      const p = [A.all[i][1], A.all[i][2]]; let bd = 1e9, bs = 0;
      for (let k = 0; k + 1 < pts.length; k++) {
        const ay = pts[k][0], ax = pts[k][1] * 0.72, dy = pts[k + 1][0] - ay, dx = pts[k + 1][1] * 0.72 - ax, L = dx * dx + dy * dy;
        const t = L > 0 ? Math.max(0, Math.min(1, ((p[1] * 0.72 - ax) * dx + (p[0] - ay) * dy) / L)) : 0, d = Math.hypot(ax + dx * t - p[1] * 0.72, ay + dy * t - p[0]);
        if (d < bd) { bd = d; bs = cum[k] + (cum[k + 1] - cum[k]) * t; }
      }
      const pm = Math.max(1, Math.min(999, Math.round(bs / tot * 1000))); A.all[i][5] = pm; return [pm, i];
    }).sort((x, y) => x[0] - y[0]);
    console.log(NEWK, A.edgeSeq[NEWK].map(([p, i]) => A.all[i][0] + p).join(' '));
  }
}
// ---- 2b) 区間の割り当てちがいの小駅：本物の線の形から 2km 以上はなれていて、同じ線の区間かとなりの区間の線から 1km 以内なら、そちらへ移す ----
{
  let M = null;
  try { global.window = {}; delete require.cache[require.resolve(path.join(ROOT, 'js/jnr1981_maplines.js'))]; require(path.join(ROOT, 'js/jnr1981_maplines.js')); M = global.window.JNR_1981_MAPLINES; } catch (e) { M = null; }
  if (M) {
    const dec = (s) => { const out = []; let la = 0, lo = 0; for (const t of s.split(' ')) { const c = t.split(','); la += +c[0]; lo += +c[1]; out.push([la / 1e4, lo / 1e4]); } return out; };
    const P = {}; for (const k of Object.keys(M)) P[k] = dec(M[k]);
    const proj = (pts, p) => { // [km, 割合]
      const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], (pts[i][1] - pts[i - 1][1]) * 0.75));
      let bd = 1e9, bs = 0;
      for (let k = 0; k + 1 < pts.length; k++) {
        const ay = pts[k][0], ax = pts[k][1] * 0.75, dy = pts[k + 1][0] - ay, dx = pts[k + 1][1] * 0.75 - ax, L = dx * dx + dy * dy;
        const t = L > 0 ? Math.max(0, Math.min(1, ((p[1] * 0.75 - ax) * dx + (p[0] - ay) * dy) / L)) : 0, d = Math.hypot(ax + dx * t - p[1] * 0.75, ay + dy * t - p[0]);
        if (d < bd) { bd = d; bs = cum[k] + (cum[k + 1] - cum[k]) * t; }
      }
      return [bd * 111, bs / Math.max(1e-9, cum[cum.length - 1])];
    };
    const edgesOfLine = {};
    for (const l of D.lines) { const es = new Set(); for (const sg of l.segs) for (let i = 0; i + 1 < sg.length; i++) es.add(ce(sg[i], sg[i + 1])); edgesOfLine[l.id] = [...es].filter((e) => P[e]); }
    // ゲームにない線の駅（上砂川支線・品鶴線の新川崎）は、近くの別の線へ移すと別の線の列車が止まってしまうので動かさない
    const SKIP = new Set(['東鶉', '鶉', '下鶉', '上砂川', '新川崎']);
    const retired = new Set(A.retired || []); let nmv = 0;
    for (const [k, seq] of Object.entries(A.edgeSeq)) {
      const [u, v] = k.split('|'), ck = ce(u, v); if (!P[ck]) continue;
      for (const [, i] of seq.slice()) {
        const r = A.all[i]; if (retired.has(i) || r[5] === -1 || SKIP.has(r[0])) continue;
        const pt = [r[1], r[2]], [d0] = proj(P[ck], pt); if (d0 <= 2) continue;
        let best = null;
        const cands = new Set((edgesOfLine[r[3]] || []).concat(Object.keys(P).filter((e) => e.split('|').some((h) => h === u || h === v))));
        for (const e of cands) { if (e === ck) continue; const [d, t] = proj(P[e], pt); if (!best || d < best.d) best = { e, d, t }; }
        if (!best || best.d > 1) continue;
        A.edgeSeq[k] = A.edgeSeq[k].filter(([, j]) => j !== i);
        const pm = Math.max(1, Math.min(999, Math.round(best.t * 1000)));
        (A.edgeSeq[best.e] = A.edgeSeq[best.e] || []).push([pm, i]); A.edgeSeq[best.e].sort((a, b) => a[0] - b[0]);
        r[4] = best.e; r[5] = pm; nmv++;
        console.log(`  小駅 ${r[0]}：${k}（${d0.toFixed(1)}km はなれ）→ ${best.e}`);
      }
      if (!A.edgeSeq[k].length) delete A.edgeSeq[k];
    }
    console.log(`区間を移した小駅：${nmv}駅`);
    // 1c で足した小駅の位置の割合（キーの左の駅から）
    for (const nm of ['西脇', '東唐津', '櫛ケ浜']) {
      A.all.forEach((r, i) => {
        if (r[0] !== nm || r[5] === -1 || retired.has(i) || !P[r[4]]) return;
        const pm = Math.max(1, Math.min(999, Math.round(proj(P[r[4]], [r[1], r[2]])[1] * 1000)));
        r[5] = pm; A.edgeSeq[r[4]] = (A.edgeSeq[r[4]] || []).map(([q, j]) => [j === i ? pm : q, j]).sort((a, b) => a[0] - b[0]);
        console.log(`  ${nm} ${r[4]} ${pm}‰`);
      });
    }
  }
}
save(DF); save(AF);

// ---- 3) 時刻表：深名線の列車の石狩沼田（通過・停車とも、深川と朱鞠内のあいだ）をはずす ----
for (const f of ['js/v5_hokkaido_schedule.js']) { // v15_real_timetable.js は import_real_timetable.js で作り直す
  const p = path.join(ROOT, f), t = fs.readFileSync(p, 'utf8');
  const i = t.indexOf('{'), head = t.slice(0, i), obj = JSON.parse(t.slice(i).trim().replace(/;\s*$/, ''));
  let n = 0;
  const walk = (o) => {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o.stops) && o.stops.length > 2) {
      for (let k = 1; k + 1 < o.stops.length; k++) {
        const a = o.stops[k - 1].st, b = o.stops[k].st, c = o.stops[k + 1].st;
        if (b === '石狩沼田' && ((a === '深川' && c === '朱鞠内') || (a === '朱鞠内' && c === '深川'))) { o.stops.splice(k, 1); n++; k--; }
      }
    }
    if (Array.isArray(o.hubs) && o.hubs.includes('朱鞠内') && o.hubs.includes('石狩沼田') && (o.lineId === 15 || o.id === 15 || o.name === '深名線')) { o.hubs = o.hubs.filter((h) => h !== '石狩沼田'); n++; }
    for (const v of Object.values(o)) if (v && typeof v === 'object') walk(v);
  };
  walk(obj);
  fs.writeFileSync(p, `${head}${JSON.stringify(obj)};\n`);
  console.log(`${f}：深名線の石狩沼田を ${n} か所はずした`);
}
