#!/usr/bin/env node
'use strict';
// 東京駅だけの体験版に要るデータを、全部入りのゲームを1度動かして抜き出す → trial/data_tokyo.js
//   node scripts/trial/snapshot.js   （ダイヤや駅のデータを変えた時だけ、やり直す）
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), NAME = '東京';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 320, height: 180 } });
  await p.goto(`file://${ROOT}/index.html`);
  await p.waitForFunction(() => window.JNR_STATION_WALK && window.jnrApp && window.jnrApp.liveRail && window.jnrApp.liveRail.routeFinder, null, { timeout: 40000 });
  const js = await p.evaluate((NAME) => {
    const A = window.JNR_1981_ALL_STATIONS, idx = A.all.findIndex((s) => s[0] === NAME && s[5] === -1), hub = A.all[idx][4], app = window.jnrApp, W = window.JNR_STATION_WALK;
    const deps = W._depsFor(idx), prof = W._profiles[NAME], use = deps.filter((d) => W._profileTrack(prof, d.tr) != null); // 車両の割りあても済んだ列車
    const slim = (t) => { const o = {}; for (const k of ['id', 'no', 'name', 'type', 'typeLabel', 'car', 'dir', 'lineIds', 'origin', 'dest', 'real', 'est', 'wire', 'm583', 'dloco']) if (t[k] !== undefined && t[k] !== '' && t[k] !== false) o[k] = t[k]; o.stops = t.stops.map((s) => { const q = { st: s.st, arr: s.arr, dep: s.dep }; if (s.pass) q.pass = true; return q; }); return o; };
    const trains = use.map((d) => slim(d.tr)), dep = use.map((d, i) => [i, d.tr.stops.findIndex((s) => s.st === hub && ((s.dep % 1440) + 1440) % 1440 === d.dep)]);
    const D = window.JNR_1981_DATA, line = (l) => ({ id: l.id, name: l.name, segs: l.segs, stations: l.stations, region: l.region, cat: l.cat });
    const dirs = app.tour.getStationDirections(idx).map((d) => Object.assign({}, d, { line: { id: d.line.id } })), lines = D.lines.map(line);
    const sub = (o, ks) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 50 ? Object.fromEntries(ks.filter((q) => q in v).map((q) => [q, v[q]])) : v]));
    const near = Object.keys(window.JNR_1981_ROUTE).filter((k) => k.split('|').includes(hub));
    const st = {}; for (const k in D.stations) { const s = D.stations[k]; st[k] = { lat: s.lat, lon: s.lon, label: s.label }; if (s.major) st[k].major = s.major; }
    const out = [`window.JNR_TRIAL={name:${JSON.stringify(NAME)},idx:${idx},hub:${JSON.stringify(hub)}};`];
    const put = (k, v) => out.push(`window.${k}=JSON.parse(${JSON.stringify(JSON.stringify(v)).replace(/<\//g, '<\\/')});`);
    put('JNR_1981_DATA', { stations: st, lines }); put('JNR_1981_ALL_STATIONS', { all: A.all, edgeSeq: A.edgeSeq, hubIdx: A.hubIdx, count: A.count });
    put('__TK', { trains, dep, dirs });
    put('JNR_1981_DEM', sub(window.JNR_1981_DEM, near)); put('JNR_1981_SKY', sub(window.JNR_1981_SKY, near)); put('JNR_1981_STM', Object.fromEntries(near.filter((k) => k in window.JNR_1981_STM).map((k) => [k, window.JNR_1981_STM[k]])));
    return out.join('\n');
  }, NAME);
  fs.writeFileSync(path.join(ROOT, 'trial/data_tokyo.js'), `// 自動で作ったファイル（scripts/trial/snapshot.js）。手で直さない\n${js}\n`); console.log('trial/data_tokyo.js', (js.length / 1024).toFixed(0), 'KB');
  await b.close();
})();
