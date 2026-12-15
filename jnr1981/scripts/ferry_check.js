#!/usr/bin/env node
'use strict';
// 連絡船（js/ferry_walk3d.js）の確かめ：港の駅で連絡船をえらび、甲板→航海中→着く手前→下船して駅へ。dist/ferry/ に png
//   node scripts/build_single_html.js && node scripts/ferry_check.js [港の駅] [時刻] [oni]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const html = path.join(ROOT, 'dist', fs.readdirSync(path.join(ROOT, 'dist')).find((f) => f.endsWith('.html')));
const OUT = path.join(ROOT, 'dist', 'ferry'); fs.mkdirSync(OUT, { recursive: true });
const ST = process.argv[2] || '宇野', HM = process.argv[3] || '10:00', ONI = process.argv[4] === 'oni';
const [hh, mm] = HM.split(':').map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.clock.install({ time: new Date(2026, 9, 15, 10, 0, 0) });
  await p.goto(`file://${html}`);
  await p.clock.runFor(4000); await p.waitForTimeout(2000);
  await p.waitForFunction(() => window.JNR_FERRY3D && window.JNR_STATION_WALK && window.JNR_STATION_WALK._ferryWrapped && window.jnrApp && window.jnrApp.liveRail && window.jnrApp.liveRail.routeFinder, null, { timeout: 60000 });
  const tag = `${ST}_${ONI ? 'oni' : 'walk'}`;
  const shot = async (n) => { await p.clock.runFor(300); await p.waitForTimeout(600); await p.screenshot({ path: path.join(OUT, `${tag}_${n}.png`) }); console.log('shot', n); };
  // 駅に入る
  console.log(await p.evaluate(([st, m, oni]) => { const w = window.JNR_STATION_WALK, k = w._k;
    if (oni) { const to = st === '宇野' ? '高松' : st === '青森' ? '函館' : st === '宮島口' ? '宮島' : '堀江';
      window.JNR_ONI3D.begin({ id: 'free_t', rule: 'checkpoint', title: 'テスト', startHub: st, checkpoints: [], goalHub: to === '宮島' ? '広島' : to, hunters: 2, headStartMin: 5, budget: 6000 }, m); }
    else w.start(k.hubIndex(st), { clock: m });
    return { open: w.open, clock: w.clock }; }, [ST, hh * 60 + mm, ONI]));
  await p.clock.runFor(1000);
  // 乗る列車を選ぶ→連絡船の便
  console.log(await p.evaluate(() => { const w = window.JNR_STATION_WALK; w._showPicker(); const fy = [...w.root.querySelectorAll('[data-fy]')].map((b) => b.textContent); return fy; }));
  await shot('0_picker');
  await p.evaluate(() => { const b = window.JNR_STATION_WALK.root.querySelector('[data-fy]'); b.click(); window.JNR_FERRY3D._t.stop(); });
  // 船の上は描かずに時間だけ進める（ヘッドレスの描画はおそいので）。撮るときだけ1枚描く
  const sim = (sec) => p.evaluate((s) => { const t = window.JNR_FERRY3D._t; for (let i = 0; i < s / 0.05 && window.JNR_FERRY3D.state; i++) t.step(0.05); }, sec);
  const simFF = async () => { for (let i = 0; i < 40; i++) { const ff = await p.evaluate(() => { const t = window.JNR_FERRY3D._t; for (let i = 0; i < 40 && window.JNR_FERRY3D.state && window.JNR_FERRY3D.state.ff != null; i++) t.step(0.05); return window.JNR_FERRY3D.state && window.JNR_FERRY3D.state.ff; }); if (ff == null) break; } };
  const snap = async (n) => { await p.evaluate(() => window.JNR_FERRY3D._t.render()); await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, `${tag}_${n}.png`) }); console.log('shot', n); };
  const view = (js) => p.evaluate(js);
  await sim(0.3);
  await snap('1_deck_before');
  await view(() => { const F = window.JNR_FERRY3D.state; F.yaw = Math.PI / 2; });
  await snap('2_deck_bow');
  await view(() => window.JNR_FERRY3D._t.act('ff')); await simFF(); await sim(4);
  console.log('sailed', await view(() => window.JNR_FERRY3D._t.progress()));
  await view(() => { const F = window.JNR_FERRY3D.state; F.yaw = -Math.PI / 2; F.pitch = -0.08; });
  await snap('3_sailing_stern');
  await view(() => { const F = window.JNR_FERRY3D.state; F.ff = (F.sail.dep + F.sail.dur * 0.5) % 1440; }); await simFF(); await sim(1);
  await view(() => { const F = window.JNR_FERRY3D.state; F.pos.z = F.R.B / 2 - 1.2; F.pos.x = F.ship.userData.c0 - 3; F.yaw = Math.PI / 2 - 0.5; F.pitch = -0.05; });
  console.log('mid', await view(() => window.JNR_FERRY3D._t.progress()));
  await snap('4_mid_side');
  await view(() => window.JNR_FERRY3D._t.act('ff')); await simFF(); await sim(100);
  await view(() => { const F = window.JNR_FERRY3D.state; F.pos.x = F.ship.userData.c0 - 4; F.pos.z = -(F.R.B / 2 - 1.2); F.yaw = Math.PI / 2; F.pitch = 0; });
  console.log('near', await view(() => window.JNR_FERRY3D._t.progress()));
  await snap('5_arriving');
  if (ONI) console.log('oni', await view(() => { const G = window.JNR_ONI3D.state; return G && { t: Math.round(G.t), mode: G.player.mode, onis: G.onis.map((o) => [o.hub, o.state, o.leg && o.leg.to, o.leg && o.leg.ferry]), money: G.money }; }));
  await view(() => window.JNR_FERRY3D._t.act('land'));
  await p.waitForTimeout(500);
  console.log('landed', await view(() => { const w = window.JNR_STATION_WALK, G = window.JNR_ONI3D && window.JNR_ONI3D.state; return { open: w.open, name: w.ctx && w.ctx.name, clock: w.clock, st: w.state, oni: G && { mode: G.player.mode, hub: G.player.hub, money: G.money, km: Math.round(G.km), stations: G.stats.stations, foot: !!G.foot, pending: !!G.pendingFoot } }; }));
  await p.clock.runFor(1500); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(OUT, `${tag}_6_landed.png`) });
  console.log('errors', errs.slice(0, 8));
  await b.close();
})();
