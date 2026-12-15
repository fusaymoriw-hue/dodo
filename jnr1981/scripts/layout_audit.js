#!/usr/bin/env node
'use strict';
// 駅ウォーク3D：置いた物が、歩く道すじ・階段・跨線橋／地下通路・改札・出入口をふさいでいないかを機械で数える。
//   node scripts/build_single_html.js && NODE_PATH=$(npm root -g) node scripts/layout_audit.js [駅名...]
//   既定：史実の番線の駅すべて＋大・中・小の駅＋史実駅舎の駅いくつか。見つかった物を 駅・場所・色・大きさ で出す。
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const html = path.join(ROOT, 'dist', fs.readdirSync(path.join(ROOT, 'dist')).find((f) => f.endsWith('.html')));
const DEF = ['東京', '上野', '新宿', '名古屋', '大阪', '博多', '札幌', '京都', '青森', '岡山', '広島', '小倉', '仙台', '函館', '池袋', '沼津', '上総中川', '大社', '門司港', '奈良', '小樽', '長野', '原宿', '国立', '千葉', '高崎'];
const names = process.argv.slice(2).length ? process.argv.slice(2) : DEF;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 480, height: 270 } }); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript(() => { window.__swAudit = 1; });
  await p.clock.install({ time: new Date(2026, 9, 15, 12, 0, 0) });
  await p.goto(`file://${html}`); await p.clock.runFor(4000); await p.waitForFunction(() => window.jnrApp && window.JNR_STATION_WALK, null, { timeout: 60000 });
  let total = 0;
  for (const n of names) {
    const r = await p.evaluate((n) => {
      const A = window.JNR_1981_ALL_STATIONS.all, w = window.JNR_STATION_WALK; let i = A.findIndex((s) => s[0] === n && s[5] === -1); if (i < 0) i = A.findIndex((s) => s[0] === n); if (i < 0) return { n, skip: 1 };
      if (w.open && w.close) w.close(); w.start(i);
      const { floorAt, SX0, SX1, BX1, DECK_H } = w._audit, L = w.ctx.L, B = w.ctx.auditBoxes || [], type = w.ctx.type, out = [];
      const big = (q) => q.b[0] - q.a[0] > 25 || q.b[2] - q.a[2] > 25 || (q.t === 'PlaneGeometry' && q.b[0] - q.a[0] < 1.01 && q.b[1] - q.a[1] < 1.01 && Math.abs(q.a[0] + q.b[0]) < 0.01 && Math.abs(q.a[2] + q.b[2]) < 0.01); // 空・山・遠景・地面・空の板は数えない
      const hit = (x0, x1, y0, y1, z0, z1, why) => { for (const q of B) { if (big(q)) continue; if (q.b[0] < x0 || q.a[0] > x1 || q.b[1] < y0 || q.a[1] > y1 || q.b[2] < z0 || q.a[2] > z1) continue; if (q.sign && q.a[1] > y1 - 0.05) continue;
        const key = q.a.concat(q.b).map((v) => v.toFixed(2)).join(','); if (out.some((o) => o.key === key)) continue; out.push({ key, why, c: q.c, t: q.t, at: q.a.map((v, k) => +((v + q.b[k]) / 2).toFixed(2)), size: q.a.map((v, k) => +(q.b[k] - v).toFixed(2)) }); } };
      // 1) 歩く道すじ（入口→きっぷ→改札→各番線、各ホーム→駅前）
      const st0 = Object.assign({}, w.state), pos0 = Object.assign({}, w.pos), gaps = [];
      const walkPath = (pts, start, state, why) => { let x = start.x, z = start.z, h = start.h || 0;
        for (const q of pts) { const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(d / 0.25));
          for (let k = 1; k <= n; k++) { const nx = x + dx * k / n, nz = z + dz * k / n, nh = floorAt(L, nx, nz, h, state); if (nh == null) { gaps.push(`${why}: (${nx.toFixed(1)},${nz.toFixed(1)}) h=${h.toFixed(1)}`); return; } h = nh;
            const onSt = nx > SX0 - 0.1 && nx < SX1 + 0.1 && L.bridge; hit(nx - 0.22, nx + 0.22, h + (onSt ? 0.5 : 0.2), h + 1.9, nz - 0.22, nz + 0.22, why); }
          x = q.x; z = q.z; } };
      const tracks = [...new Set(L.platforms.flatMap((q) => q.tracks))];
      const setS = (o) => { Object.assign(w.state, { hasTicket: true, punched: true, pick: null, waiting: false, boarded: false, arrived: false }, o); };
      if (type !== 'small') { setS({ hasTicket: false, punched: false }); Object.assign(w.pos, { x: L.entry.x, z: L.entry.z, h: 0 }); walkPath(w._route(), w.pos, w.state, '入口→きっぷ'); }
      for (const t of tracks) { setS({ pick: { track: t } }); Object.assign(w.pos, { x: L.entry.x, z: L.entry.z, h: 0 }); walkPath(w._route(), w.pos, w.state, `入口→${t}番線`);
        const P = L.platforms.find((q) => q.tracks.includes(t)), wp = w._waitPoint(); setS({ arrived: true }); Object.assign(w.pos, { x: wp.x, z: wp.z, h: 0 }); walkPath(w._exitRoute(), w.pos, w.state, `${t}番線→駅前`); }
      // 2) 階段の中・階段の口・跨線橋／地下通路の中（道すじ以外も、人が通れる幅ぜんぶ）
      if (type !== 'small' && L.bridge) { const DH = L.deckH || DECK_H;
        for (const P of L.platforms) { if (!P.stair) continue; const z0 = P.stair.z0 + 0.2, z1 = P.stair.z1 - 0.2;
          for (let x = SX0 - 1.8; x <= SX1; x += 0.25) { if (x > SX0 - 0.15 && x < SX0) continue; const hh = x < SX0 ? 0 : DH * Math.max(0, Math.min(1, (x - SX0) / (SX1 - SX0))); hit(x - 0.12, x + 0.12, hh + (x < SX0 ? 0.2 : 0.5), hh + 1.95, z0, z1, x < SX0 ? `${P.tracks.join('・') || '通路'}番線の階段の口` : `${P.tracks.join('・') || '通路'}番線の階段`); } }
        hit(SX1 + 0.3, BX1 - 0.3, DH + 0.2, DH + 1.95, L.bridge.z0 + 0.2, L.bridge.z1 - 0.2, L.bridge.under ? '地下通路の中' : '跨線橋の中'); }
      if (L.building) { const Bd = L.building; hit(-Bd.doorW / 2 + 0.2, Bd.doorW / 2 - 0.2, 0.2, 1.95, -Bd.d - 1.2, -Bd.d + 0.3, '駅舎の出入口');
        for (const ln of L.gate.lanes) hit(ln - 0.3, ln + 0.3, 0.2, 1.6, -1.8, 0.2, '改札の通路'); }
      Object.assign(w.state, st0); Object.assign(w.pos, pos0);
      const res = { n, type, prof: !!L.profile, under: !!(L.bridge && L.bridge.under), boxes: B.length, hits: out, gaps: [...new Set(gaps)] };
      return res;
    }, n);
    if (r.skip) { console.log(`${n}: 駅が見つからない`); continue; }
    total += r.hits.length + r.gaps.length;
    console.log(`\n■ ${r.n}（${r.prof ? '史実の番線' : r.type}${r.under ? '・地下通路' : ''}） 置いた物 ${r.boxes}個 → ふさぐ物 ${r.hits.length}・道の切れ目 ${r.gaps.length}`);
    for (const h of r.hits) console.log(`   ${h.why}: ${h.t} ${h.c} 中心(${h.at.join(',')}) 大きさ(${h.size.join('×')})`);
    for (const g of r.gaps) console.log(`   道の切れ目 ${g}`);
  }
  console.log(`\n合計 ${total} 件`, errs.length ? errs.slice(0, 3) : 'エラーなし');
  await b.close();
})();
