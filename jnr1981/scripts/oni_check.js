#!/usr/bin/env node
'use strict';
// 3D鬼ごっこ（js/oni_walk3d.js）の確かめ：場面を作って撮る。dist/oni/ に png
//   node scripts/build_single_html.js && node scripts/oni_check.js [駅名]
//   1 はじめ（鬼レーダー） 2 駅で後ろから追ってくる鬼 3 着いたホームで待ちぶせ（車窓） 4 車内を探しに来る鬼 5 新聞で顔をかくす 6 つかまった画面
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const html = path.join(ROOT, 'dist', fs.readdirSync(path.join(ROOT, 'dist')).find((f) => f.endsWith('.html')));
const OUT = path.join(ROOT, 'dist', 'oni'); fs.mkdirSync(OUT, { recursive: true });
const ST = process.argv[2] || '沼津';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.clock.install({ time: new Date(2026, 9, 15, 10, 0, 0) });
  await p.goto(`file://${html}`);
  await p.clock.runFor(4000); await p.waitForTimeout(2000);
  await p.waitForFunction(() => window.JNR_ONI3D && window.JNR_STATION_WALK && window.JNR_STATION_WALK._oniWrapped && window.jnrApp, null, { timeout: 60000 });
  const shot = async (n) => { await p.clock.runFor(400); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, `${n}.png`) }); console.log('shot', n); };
  // 描かずに時間だけ進める（ヘッドレスの描画はおそいので）。鬼の動きは _stepPeople から
  const run = (ms) => p.evaluate((sec) => { const w = window.JNR_STATION_WALK; for (let i = 0; i < sec / 0.05 && w.open; i++) { w._step(0.05); if (!w.open) break; w._trainTick(0.05); w._stepPeople(0.05); } }, ms / 1000);
  // 1 はじめ
  console.log(await p.evaluate((st) => { window.JNR_ONI3D.begin({ id: 'free_t', rule: 'checkpoint', title: 'テスト', startHub: st, checkpoints: [], goalHub: '静岡', hunters: 2, headStartMin: 35, budget: 6000 }, 10 * 60); const G = window.JNR_ONI3D.state; return G && { goal: G.goal, onis: G.onis.map((o) => o.hub) }; }, ST));
  await run(1500); await shot('1_start');
  // 2 駅で追ってくる鬼：プレイヤーをホームへ、鬼をこの駅へ
  await p.evaluate(() => { const w = window.JNR_STATION_WALK, G = window.JNR_ONI3D.state, L = w.ctx.L, P = L.platforms[0], e = P.edgeZ[P.tracks[0]];
    Object.assign(w.pos, { x: -10, z: e > (P.z0 + P.z1) / 2 ? e - 2 : e + 2, h: 0 });
    for (let i = 0; i < 30; i++) G.trail.push({ x: 10 - i * 0.66, z: w.pos.z, h: 0 });
    G.release = 0; G.released = true; G.cool = 0; const o = G.onis[0]; o.hub = G.player.hub; o.leg = null; o.queue = []; o.state = 'idle'; w.yaw = Math.PI / 2; w.pitch = 0; });
  await run(2600);
  console.log('foot', await p.evaluate(() => { const G = window.JNR_ONI3D.state, f = G.foot; return f && { x: f.x.toFixed(1), z: f.z.toFixed(1), k: f.k }; }));
  await shot('2_foot');
  await run(4000);
  console.log('foot2', await p.evaluate(() => { const G = window.JNR_ONI3D.state, f = G.foot, w = window.JNR_STATION_WALK; return f && { d: Math.hypot(f.x - w.pos.x, f.z - w.pos.z).toFixed(1), ended: G.ended }; }));
  await shot('2b_foot_near');
  // 鬼を引っこめて、列車に乗る
  await p.evaluate(() => { const G = window.JNR_ONI3D.state; if (G.foot) { G.foot.g.parent.remove(G.foot.g); G.foot.o.state = 'idle'; G.foot.o.hub = 'zz'; G.foot = null; } G.onis.forEach((o) => { o.hub = 'zz'; o.leg = null; o.queue = []; o.state = 'idle'; }); G.cool = 1e9; });
  const ok = await p.evaluate(() => { const w = window.JNR_STATION_WALK; const o = w._upcoming(300).find((x) => x.tr.stops && x.next); if (!o) return false; w._choose(o); return o.tr.name + ' ' + o.tr.dest; });
  console.log('train', ok);
  await p.evaluate(() => { const w = window.JNR_STATION_WALK; const W = w._waitPoint(); Object.assign(w.pos, { x: W.x, z: W.z, h: 0 }); w.auto = false; });
  await run(800); await p.evaluate(() => { const w = window.JNR_STATION_WALK; w._wait(); w._ffTarget = null; w.clock = (w.state.pick.dep - 2 + 1440) % 1440; window.JNR_ONI3D.state.lastClock = w.clock; });
  for (let i = 0; i < 60; i++) { if (await p.evaluate(() => { const w = window.JNR_STATION_WALK; return w.train && w.train.state === 'stopped'; })) break; await run(1000); }
  await p.evaluate(() => window.JNR_STATION_WALK._board());
  for (let i = 0; i < 40; i++) { if (await p.evaluate(() => !!(window.JNR_STATION_WALK.cine && window.JNR_STATION_WALK.cine.R))) break; await run(500); }
  // 3 次の駅に鬼が待ちぶせ
  console.log('ride', await p.evaluate(() => { const w = window.JNR_STATION_WALK, G = window.JNR_ONI3D.state, R = w.cine.R; const o = G.onis[0]; o.hub = R.stop.st; o.state = 'idle'; o.leg = null; o.queue = []; o.wait = null; G.release = 0;
    G.onis.forEach((q) => { q.plan = 0; }); window.__noPlan = true; return R.stop.st; }));
  await p.evaluate(() => { const G = window.JNR_ONI3D.state; G.onis.forEach((o, i) => { if (i) { o.hub = 'zz'; o.state = 'foot'; } }); G.player.tr.car = 'limited'; window.JNR_ONI3D._t.replanAll(); });  // 確かめのため：位置バレの列車にして、追跡1号を次の駅で待たせる
  await p.evaluate(() => window.JNR_STATION_WALK._rideDo('ff'));
  for (let i = 0; i < 400; i++) { const m = await p.evaluate(() => window.JNR_STATION_WALK.cine.R.mode); if (m === 'brake' || m === 'stopped') break; await run(1000); }
  console.log('plat', await p.evaluate(() => !!window.JNR_ONI3D.state.plat));
  for (let i = 0; i < 200; i++) { const m = await p.evaluate(() => window.JNR_STATION_WALK.cine.R.mode); if (m === 'stopped') break; await run(1000); }
  await p.evaluate(() => { const w = window.JNR_STATION_WALK, P = window.JNR_ONI3D.state.plat; if (!P) return; const g = P.g.position; w.yaw = Math.atan2(g.x - w.pos.x, g.z - w.pos.z); w.pitch = -0.02; w.yawTarget = null; });
  await run(9000); await p.evaluate(() => { const w = window.JNR_STATION_WALK, P = window.JNR_ONI3D.state.plat; if (!P) return; const g = P.g.position; w.yaw = Math.atan2(g.x - w.pos.x, g.z - w.pos.z); w.pitch = 0.08; w.yawTarget = null; }); await shot('3_ambush');
  if (process.env.ALIGHT) { // 3b 待ちぶせの駅で降りる → ホームで追いかけっこ
    await p.evaluate(() => window.JNR_STATION_WALK._rideDo('alight')); await p.clock.runFor(1500); await p.waitForTimeout(1500); await p.clock.runFor(1500); await p.waitForTimeout(800);
    console.log('alight', await p.evaluate(() => { const w = window.JNR_STATION_WALK, G = window.JNR_ONI3D.state, f = G && G.foot; return { st: w.ctx.name, foot: !!f, d: f && Math.hypot(f.x - w.pos.x, f.z - w.pos.z).toFixed(1), stations: G.stats.stations }; }));
    await p.evaluate(() => { const w = window.JNR_STATION_WALK, f = window.JNR_ONI3D.state.foot; if (f) { w.yaw = Math.atan2(f.x - w.pos.x, f.z - w.pos.z); w.pitch = 0; w.yawTarget = null; } });
    await run(1500); await shot('3b_alight');
    await run(6000); console.log('after6s', await p.evaluate(() => { const G = window.JNR_ONI3D.state; return G && { ended: G.ended }; })); await shot('3c_caught_on_platform');
    console.log('errors', errs.slice(0, 10)); await b.close(); return; }
  // 4 乗ったまま → 鬼が乗ってくる
  await p.evaluate(() => { const G = window.JNR_ONI3D.state; G.L.board = 1; window.JNR_STATION_WALK._rideContinue(true); });
  await run(600);
  console.log('car', await p.evaluate(() => { const C = window.JNR_ONI3D.state.car; return C && { pos: C.pos.toFixed(1), dir: C.dir }; }));
  await p.evaluate(() => { const w = window.JNR_STATION_WALK, c = w.cine, C = window.JNR_ONI3D.state.car; if (!C) return; C.pos = c.carX + c.lx + 6; C.dir = -1; w.yaw = (c.theta || 0) + Math.PI / 2; w.pitch = -0.02; });
  await run(800); await shot('4_car');
  // 5 新聞
  await p.evaluate(() => { const w = window.JNR_STATION_WALK; const b = w.root.querySelector('.oni-act [data-o=hide]'); if (b) b.click(); });
  await run(600); await shot('5_news');
  // 6 つかまった
  await p.evaluate(() => { const G = window.JNR_ONI3D.state; G.L.hide = -1; G.hide = false; window.JNR_STATION_WALK._rideDo('stand'); });
  for (let i = 0; i < 30; i++) { if (await p.evaluate(() => window.JNR_ONI3D.state && window.JNR_ONI3D.state.ended)) break; await run(500); }
  await shot('6_caught');
  console.log('errors', errs.slice(0, 10));
  await b.close();
})();
