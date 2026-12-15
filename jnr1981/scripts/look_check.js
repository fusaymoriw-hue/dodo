#!/usr/bin/env node
'use strict';
// 駅ウォーク3Dの見た目を、駅・時刻・向きを決めて撮って並べる（「直した」と言う前に自分の目で見る）。
//   node scripts/build_single_html.js && node scripts/look_check.js [駅名 HH:MM]...
//   既定は 東京 08:10（大）・沼津 17:20（中・夕）・上総中川 21:00（小・夜）。dist/look/ に 駅_時_向き.png と描く回数を出す。
//   window.__SWQ=0 を付けて撮ると前の見た目（くらべる時）：環境変数 SWQ=0
// メモ：ヘッドレスはソフト描画（SwiftShader）なので速さは本物の端末と違う。見た目と描く回数(calls)だけを見る。
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const html = path.join(ROOT, 'dist', fs.readdirSync(path.join(ROOT, 'dist')).find((f) => f.endsWith('.html')));
const OUT = path.join(ROOT, 'dist', 'look'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2);
const jobs = args.length ? args.reduce((a, x, i) => (i % 2 ? a : a.concat([[x, args[i + 1]]])), []) : [['東京', '08:10'], ['沼津', '17:20'], ['上総中川', '21:00']];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [st, hm] of jobs) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    const [h, m] = hm.split(':').map(Number);
    await p.clock.install({ time: new Date(2026, 9, 15, h, m, 0) });
    if (process.env.SWQ === '0') await p.addInitScript(() => { window.__SWQ = 0; });
    await p.goto(`file://${html}`);
    await p.clock.runFor(4000); await p.waitForTimeout(2000);
    await p.waitForFunction(() => window.JNR_STATION_WALK && window.jnrApp && window.JNR_1981_ALL_STATIONS, null, { timeout: 60000 });
    const idx = await p.evaluate((n) => { const a = window.JNR_1981_ALL_STATIONS.all; const k = a.findIndex((s) => s[0] === n && s[5] === -1); return k >= 0 ? k : a.findIndex((s) => s[0] === n); }, st);
    await p.evaluate((i) => window.JNR_STATION_WALK.start(i), idx);
    await p.clock.runFor(1500); await p.waitForTimeout(800);
    const views = await p.evaluate(() => { const w = window.JNR_STATION_WALK, L = w.ctx.L, P = L.platforms[0], zc = (P.z0 + P.z1) / 2;
      const Q = L.platforms.find((q) => !q.concourse && q.tracks.length && q.island) || L.platforms.find((q) => !q.concourse && q.tracks.length) || P, qc = (Q.z0 + Q.z1) / 2; // 小物は売店のあるホームで
      const tx = L.building ? 0 : -3.2, tz = L.building ? -L.building.d / 2 : -3.5, ex = L.entry.x - (L.building ? L.building.w * 0.55 : 9), ez = L.entry.z + (L.building ? 4 : 6);
      return [{ n: '駅前', x: L.entry.x, z: L.entry.z, yaw: w.yaw, pitch: 0.05 }, { n: '駅前ななめ', x: ex, z: ez, yaw: Math.atan2(tx - ex, tz - ez), pitch: 0.12 }, ...(L.building ? [{ n: '駅舎の中', x: L.building.w / 2 - 6, z: -L.building.d / 2 - 0.8, yaw: -Math.PI / 2 - 0.25, pitch: -0.02 }, { n: '駅舎の中2', x: -1, z: -L.building.d / 2, yaw: Math.PI / 2 + 0.55, pitch: -0.04 }, { n: '駅舎の中3', x: 0, z: -L.building.d + 1, yaw: 0.55, pitch: 0 }] : []), { n: 'ホーム', x: -12, z: zc, yaw: Math.PI / 2 + 0.35, pitch: -0.05 }, { n: 'ホーム逆', x: 30, z: zc, yaw: -Math.PI / 2 + 0.45, pitch: -0.03 }, { n: 'ホームの小物', x: -7.5, z: (Q.island ? qc : qc - 1.3) + (Q.island ? 1.6 : 2.6), yaw: Math.PI - 0.95, pitch: -0.1 }]; });
    const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
    console.log(st, await p.evaluate(() => (document.querySelector('#stWalk .sw-title small') || {}).textContent));
    for (const v of views.filter((v) => !ONLY || ONLY.includes(v.n))) {
      await p.evaluate((q) => { const w = window.JNR_STATION_WALK; w.auto = false; Object.assign(w.pos, { x: q.x, z: q.z, h: 0 }); w.yaw = q.yaw; w.pitch = q.pitch; w.yawTarget = null; }, v);
      await p.clock.runFor(300); await p.waitForTimeout(400);
      await p.screenshot({ path: path.join(OUT, `${st}_${hm.replace(':', '')}_${v.n}.png`) });
    }
    if (ONLY && !process.env.RIDE) { await p.close(); continue; }
    // 列車が入って止まったところ
    await p.evaluate(() => { const w = window.JNR_STATION_WALK; const o = w._upcoming(10).find((x) => x.wait > 3) || w._upcoming(10)[0]; if (!o) return; w._choose(o); w.state.punched = true;
      const P = w._myPlatform(); Object.assign(w.pos, { x: -30, z: (P.z0 + P.z1) / 2, h: 0 }); w._wait(); w._ffTarget = null; w.clock = (o.dep - 2 + 1440) % 1440; });
    await p.clock.runFor(300); await p.waitForTimeout(300);
    await p.evaluate(() => { const w = window.JNR_STATION_WALK; if (w.train) w.train.t = 14.97; w.yaw = Math.PI / 2 + 0.55; w.pitch = -0.02; w.yawTarget = null; });
    await p.clock.runFor(400); await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(OUT, `${st}_${hm.replace(':', '')}_列車.png`) });
    // 列車の顔（先頭の少し先のホームから）と、近くの人
    const ok = await p.evaluate(() => { const w = window.JNR_STATION_WALK; if (!w.train) return false; const t = w.train, g = t.g, P = w._myPlatform(); const cars = t.cars, fx = t.dirSign < 0 ? g.position.x - 11 : g.position.x + (cars - 1) * 20.5 + 11;
      const e = P.edgeZ[w.state.pick.track], z = e > (P.z0 + P.z1) / 2 ? e - 1.4 : e + 1.4; Object.assign(w.pos, { x: fx + (t.dirSign < 0 ? -9 : 9), z, h: 0 }); w.yaw = Math.atan2(fx - w.pos.x, g.position.z - z); w.pitch = -0.05; w.yawTarget = null; return true; });
    if (ok) { await p.clock.runFor(300); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, `${st}_${hm.replace(':', '')}_列車の顔.png`) }); }
    const pp = await p.evaluate(() => { const w = window.JNR_STATION_WALK; const q = w.people.find((x) => !x.path) || w.people[0]; if (!q) return false; const g = q.g; const a = g.rotation.y; Object.assign(w.pos, { x: g.position.x + Math.sin(a) * 2.6 + 0.6, z: g.position.z + Math.cos(a) * 2.6, h: 0 }); w.yaw = Math.atan2(g.position.x - w.pos.x, g.position.z - w.pos.z); w.pitch = -0.12; w.yawTarget = null; return true; });
    if (pp) { await p.clock.runFor(300); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, `${st}_${hm.replace(':', '')}_人.png`) }); }
    if (process.env.RIDE) { // v15.74x 乗ってから：通路→席→車窓→次の駅→降りる
      const shot = async (n) => { await p.clock.runFor(200); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `${st}_${hm.replace(':', '')}_${n}.png`) }); };
      const sim = (sec, fn) => p.evaluate(([sec2, f]) => { const w = window.JNR_STATION_WALK; for (let i = 0; i < sec2 / 0.05 && w.open; i++) { w._step(0.05); if (!w.open) break; w._trainTick(0.05); } if (f) (0, eval)(f)(w); }, [sec, fn || null]);
      await p.evaluate(() => { const w = window.JNR_STATION_WALK; const P = w._myPlatform(), e = P.edgeZ[w.state.pick.track]; Object.assign(w.pos, { x: w.train.stopX + 2, z: e > (P.z0 + P.z1) / 2 ? e - 1.2 : e + 1.2, h: 0 }); w._board(); });
      await sim(3.2); await shot('車内_通路');
      await sim(10); await shot('席から');
      await p.evaluate(() => { const w = window.JNR_STATION_WALK; w.yawTarget = null; w.yaw = w.cine.seat.look; w.pitch = 0.0; });
      await sim(4); await shot('発車');
      await sim(50); await p.evaluate(() => { const w = window.JNR_STATION_WALK; w.yaw = (w.cine.view > 0 ? 0.1 : Math.PI - 0.1) + (w.cine.theta || 0); w.pitch = -0.08; w.yawTarget = null; }); await shot('車窓');
      await p.evaluate(() => { const w = window.JNR_STATION_WALK; w.yaw = (w.cine.view > 0 ? 0.9 * w.train.dirSign : Math.PI - 0.9 * w.train.dirSign) + (w.cine.theta || 0); w.pitch = -0.04; }); await shot('車窓ななめ');
      await p.evaluate(() => { const w = window.JNR_STATION_WALK; w.yaw = (w.train.dirSign > 0 ? Math.PI / 2 : -Math.PI / 2) + (w.cine.theta || 0); w.pitch = -0.05; }); await shot('車内の前');
      if (process.env.CURVE) { const shots = await p.evaluate(() => { const w = window.JNR_STATION_WALK, R = w.cine.R; const q = R.curv.find((c) => Math.abs(c.k * (c.b - c.a)) > 0.25) || R.curv[0]; return q ? q : null; });
        if (shots) { await p.evaluate((q) => { const w = window.JNR_STATION_WALK, t = w.train, c = w.cine; t.x = c.R.uDep + t.train_dummy0 || t.x; const target = (q.a + (q.b - q.a) * 0.5); t.x = c.R.uDep + t.dirSign * target - c.carX; for (const [k, ch] of c.R.chunks) { w.rw.remove(ch.g); c.R.chunks.delete(k); } }, shots);
          for (let k = 0; k < 40; k++) await sim(0.05);
          await p.evaluate(() => { const w = window.JNR_STATION_WALK, c = w.cine, t = w.train, k = Math.round(c.carX / 20.5), cg = t.carsG[k], f = { x: cg.position.x, z: cg.position.z }, ph = cg.rotation.y, d = t.dirSign;
            const fx = Math.cos(ph) * d, fz = -Math.sin(ph) * d; window.__swCam = [f.x - fx * 70 + fz * 25, 45, f.z - fz * 70 - fx * 25, f.x + fx * 90, 0, f.z + fz * 90]; });
          await shot('カーブ上から'); await p.evaluate(() => { window.__swCam = null; });
          await p.evaluate(() => { const w = window.JNR_STATION_WALK, t = w.train; w.yaw = (t.dirSign > 0 ? Math.PI / 2 : -Math.PI / 2) + w.cine.theta + (w.cine.view > 0 ? -0.55 : 0.55) * t.dirSign; w.pitch = -0.06; w.yawTarget = null; }); await shot('カーブ前方');
          await p.evaluate(() => { const w = window.JNR_STATION_WALK, t = w.train; w.yaw = (t.dirSign > 0 ? -Math.PI / 2 : Math.PI / 2) + w.cine.theta + (w.cine.view > 0 ? 0.55 : -0.55) * t.dirSign; }); await shot('カーブ後方'); } }
      console.log('ride', await p.evaluate(() => { const w = window.JNR_STATION_WALK, R = w.cine.R; return { v: R.v.toFixed(1), stop: R.stop && R.stop.st, chunks: R.chunks.size, hidden: R.hidden, style: w.cine.I.style, turns: R.turns, n05: R.n05, realL: R.realL, Dtot: R.Dtot && Math.round(R.Dtot), curv: R.curv.slice(0, 4).map((q) => [q.a | 0, q.b | 0, (q.k * 57.3 * (q.b - q.a)).toFixed(0) + '°']), theta: (w.cine.theta * 57.3).toFixed(1), calls: w.renderer.info.render.calls }; }));
      await p.evaluate(() => { const w = window.JNR_STATION_WALK; w._rideDo('ff'); });
      for (let k = 0; k < 40; k++) { await sim(5); const m = await p.evaluate(() => window.JNR_STATION_WALK.cine && window.JNR_STATION_WALK.cine.R.mode); if (m === 'stopped') break; }
      await p.evaluate(() => { const w = window.JNR_STATION_WALK; w.yaw = w.cine.view > 0 ? 0.3 : Math.PI - 0.3; w.pitch = -0.02; }); await shot('着いた駅');
      console.log('arrive', await p.evaluate(() => { const w = window.JNR_STATION_WALK, R = w.cine && w.cine.R; return R ? { mode: R.mode, stop: R.stop.st, clock: w.clock.toFixed(1), btns: document.querySelector('#stWalk .sw-act').textContent } : null; }));
      await p.evaluate(() => window.JNR_STATION_WALK._rideDo('alight')); await p.clock.runFor(1500); await p.waitForTimeout(1500);
      await p.clock.runFor(2000); await shot('降りた駅');
      await p.evaluate(() => { const w = window.JNR_STATION_WALK; w.yaw += Math.PI * 0.6; }); await p.clock.runFor(6000); await shot('見送り');
      console.log('after', await p.evaluate(() => { const w = window.JNR_STATION_WALK; return w.open ? { name: w.ctx.name, goal: document.querySelector('#stWalk .sw-goal').textContent } : 'closed'; }));
    }
    const info = await p.evaluate(() => { const r = window.JNR_STATION_WALK.renderer; return { calls: r.info.render.calls, tris: r.info.render.triangles, programs: r.info.programs.length }; });
    console.log(`${st} ${hm}`, JSON.stringify(info), errs.length ? `エラー: ${errs.slice(0, 3).join(' | ')}` : 'エラーなし');
    await p.close();
  }
  await b.close();
})();
