// 使い方: node ride.js HTML JOBS.json OUTDIR SEASON
// JOBS: [{line, id, name, pairs:[[A,B],...]}]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [html, jobsF, OUT, SEASON] = process.argv.slice(2);
const jobs = JSON.parse(fs.readFileSync(jobsF, 'utf8'));
const FR = (process.env.FR || '0.3,0.7').split(',').map(Number);
fs.mkdirSync(OUT, { recursive: true });
const log = (o) => fs.appendFileSync(path.join(OUT, 'log.jsonl'), JSON.stringify(o) + '\n');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let p;
  const open = async () => {
    if (p) await p.close().catch(() => {});
    p = await b.newPage({ viewport: { width: 960, height: 540 } });
    p.on('pageerror', (e) => log({ pageerror: String(e).slice(0, 300) }));
    await p.addInitScript(() => { let a = 20261219; Math.random = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
    await p.addInitScript((s) => { try { localStorage.setItem('jnr1981_season', s); } catch (e) {} window.speechSynthesis && (window.speechSynthesis.speak = () => {}); }, SEASON || 'autumn');
    await p.clock.install({ time: new Date(2026, 9, 15, 10, 0, 0) });
    await p.goto('file://' + html);
    await p.clock.runFor(4000); await p.waitForTimeout(1500);
    await p.waitForFunction(() => window.JNR_STATION_WALK && window.jnrApp && window.JNR_1981_ALL_STATIONS, null, { timeout: 180000 });
    await p.addStyleTag({ content: '.sw-ff,.sw-toast{display:none !important}' }).catch(() => {});
  };
  await open();
  let n = 0;
  for (const J of jobs) {
    if (fs.existsSync(path.join(OUT, `L${String(J.id).padStart(3, '0')}.done`))) continue;
    const shots = [];
    for (const A of J.pts) { const B = '';
      if (++n % 25 === 0) await open(); // メモリを片づける
      let info;
      try {
        info = await p.evaluate(([si, lid, k]) => {
          const S = window.JNR_1981_ALL_STATIONS.all, w = window.JNR_STATION_WALK;
          if (w.open) w.close();
          w.start(si, { clock: 540 }); if (!w.open) return { err: 'noopen' };
          const all = w._upcoming(3000).filter((o) => o.next && o.tr.type !== 'shinkansen' && !/連絡船/.test(o.tr.name || ''));
          const day = (o) => { const m = ((o.dep % 1440) + 1440) % 1440; return m >= 500 + (k % 3) * 60 && m <= 960; };
          const onL = (o) => (o.tr.lineIds || []).includes(lid), dirOk = (o) => (o.tr.dir === 'up') === (k % 2 === 1);
          let o = all.find((o) => onL(o) && day(o) && dirOk(o)) || all.find((o) => onL(o) && day(o)) || all.find((o) => onL(o)) || all.find((o) => day(o)) || all[0];
          if (!o) return { err: 'notrain', n: w.ctx.deps.length };
          const dep = ((o.dep % 1440) + 1440) % 1440;
          w.close(); w.start(si, { clock: dep - 3 }); if (!w.open) return { err: 'noopen2' };
          const o2 = w._upcoming(80).find((x) => x.tr.id === o.tr.id && x.dep === o.dep); if (!o2) return { err: 'lost' };
          w._choose(o2); w.state.punched = true;
          const P = w._myPlatform(); Object.assign(w.pos, { x: -30, z: (P.z0 + P.z1) / 2, h: 0 }); w._wait(); w._ffTarget = null; w.clock = (o2.dep - 2 + 1440) % 1440;
          return { st: S[si][0], dep, tr: o2.tr.name, typeLabel: o2.tr.typeLabel, car: o2.tr.car, dest: o2.tr.dest, trid: o2.tr.id, next: String(o2.next.st), onLine: onL(o2) };
        }, [A, J.id, n]);
      } catch (e) { info = { err: 'eval ' + String(e).slice(0, 200) }; }
      if (info.err) { log({ line: J.name, A, B, ...info }); continue; }
      try {
        await p.evaluate(() => { const w = window.JNR_STATION_WALK; for (let i = 0; i < 4; i++) { w._step(0.05); w._trainTick(0.05); } if (w.train) w.train.t = 14.97; for (let i = 0; i < 4; i++) { w._step(0.05); w._trainTick(0.05); } });
        const bd = await p.evaluate(() => { const w = window.JNR_STATION_WALK; if (!w.train || w.train.state !== 'stopped') return 'notstopped ' + (w.train && w.train.state); const P = w._myPlatform(), e = P.edgeZ[w.state.pick.track]; Object.assign(w.pos, { x: w.train.stopX + 2, z: e > (P.z0 + P.z1) / 2 ? e - 1.2 : e + 1.2, h: 0 }); w._board();
          for (let i = 0; i < 1400 && w.open && !(w.cine && w.cine.R && w.cine.R.Dtot && w.cine.stage === 'seated'); i++) w._step(0.05);
          const R = w.cine && w.cine.R; if (!R || !R.Dtot) return 'noR ' + (w.cine && w.cine.stage); return null; });
        if (bd) { log({ line: J.name, A, B, err: bd }); continue; }
        for (const f of FR) {
          const meta = await p.evaluate(([f, process_env_ROWS]) => { const w = window.JNR_STATION_WALK, c = w.cine, R = c.R, t = w.train;
            const s = R.dist0 + f * R.Dtot; t.x = R.uDep + t.dirSign * s - c.carX; R.v = Math.min(R.vcur || R.vmax, 18);
            for (const [k, ch] of [...R.chunks]) { w.rw.remove(ch.g); R.chunks.delete(k); }
            R.envS = null; R._skyS = null; R.lastClock = null;
            for (let i = 0; i < 26; i++) w._step(0.04);
            if (w.ctx.ridges) for (const e of w.ctx.ridges) if (e.Ht) { e.Hc = Float32Array.from(e.Ht); e.Ht = null; }
            for (let i = 0; i < 4; i++) w._step(0.04);
            if (c.stage === "seated" || c.sitting) { const vz = w._visZ ? w._visZ() : 1, fx = t.dirSign, ob = c.I.style === "long" ? 0.12 : 0.3; w.yaw = (vz > 0 ? ob * fx : Math.PI - ob * fx) + (c.theta || 0); w.yawTarget = null; w.pitch = -0.03; }
            const tun = (() => { const L = R.landSegs; if (!L || !L.length) return null; let g = L[0]; for (const q of L) if (q.s0 <= s) g = q; const N = g.rows.length, k = Math.max(0, Math.min(N - 1, Math.round((s - g.s0) / g.Dtot * N - 0.5))); return g.rows[k][7] === 1; })(); const rowsDbg = process_env_ROWS ? (() => { const L = R.landSegs; let g = L[0]; for (const q of L) if (q.s0 <= s) g = q; const N = g.rows.length, k = Math.max(0, Math.min(N - 1, Math.round((s - g.s0) / g.Dtot * N - 0.5))); return [-2, -1, 0, 1, 2].map((d) => Array.from(g.rows[Math.max(0, Math.min(N - 1, k + d))]).slice(0, 26).join(',')); })() : null; return { spt: (R.spots || []).filter((q) => q.side).map((q) => { const L = R.landSegs || []; let g = L[0], r = null; for (const z of L) if (z.s0 <= q.s) g = z; if (g) { const N = g.rows.length, k = Math.max(0, Math.min(N - 1, Math.round((q.s - g.s0) / g.Dtot * N - 0.5))); r = g.rows[k]; } return [q.name, Math.round(q.s - R.dist0), r ? r[7] : null]; }), ttl: w._rideName && w._rideName(), rowsDbg, tun, vside: R.vside, vsea: R.vsea, beta: R.beta, dirS: t.dirSign, rdir: R.dir, vz: w._visZ(), s: Math.round(s - R.dist0), D: Math.round(R.Dtot), at: R.envAt, region: R.region, urban: R.urban && +R.urban.toFixed(2), sea: R.sea, mode: R.mode, stage: c.stage, realL: R.realL };
          }, [f, !!process.env.ROWS]);
          await p.clock.runFor(120); await p.waitForTimeout(250);
          const fn = `L${String(J.id).padStart(3, '0')}_${info.st}_${Math.round(f * 100)}.jpg`;
          await p.screenshot({ path: path.join(OUT, fn), type: 'jpeg', quality: 72 });
          if (process.env.PICK) { const pk = await p.evaluate((pts) => { const w = window.JNR_STATION_WALK, cam = w.camera, T = window.THREE_JNR; cam.updateMatrixWorld(); const out = [];
            const inv = cam.projectionMatrixInverse || new T.Matrix4().copy(cam.projectionMatrix).invert();
            for (const [nx, ny] of pts) { const o = new T.Vector3().setFromMatrixPosition(cam.matrixWorld), d = new T.Vector3(nx, ny, 0.5).applyMatrix4(inv).applyMatrix4(cam.matrixWorld).sub(o).normalize(); let best = null;
              const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), pv = new T.Vector3(), tv = new T.Vector3(), qv = new T.Vector3();
              w.scene.traverse((m) => { if (!m.isMesh || !m.visible || !m.geometry || !m.geometry.attributes.position) return; let vis = true; for (let q = m; q; q = q.parent) { if (!q.visible || q === w.train.g || (w.train.carsG || []).includes(q)) vis = false; } if (!vis) return; const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count; if (n > 300000) return; const M = m.matrixWorld;
                for (let k = 0; k < n; k += 3) { const i0 = I ? I.getX(k) : k, i1 = I ? I.getX(k + 1) : k + 1, i2 = I ? I.getX(k + 2) : k + 2; a.fromBufferAttribute(P, i0).applyMatrix4(M); b.fromBufferAttribute(P, i1).applyMatrix4(M); c.fromBufferAttribute(P, i2).applyMatrix4(M); e1.subVectors(b, a); e2.subVectors(c, a); pv.crossVectors(d, e2); const det = e1.dot(pv); if (Math.abs(det) < 1e-9) continue; const id = 1 / det; tv.subVectors(o, a); const u = tv.dot(pv) * id; if (u < 0 || u > 1) continue; qv.crossVectors(tv, e1); const v = d.dot(qv) * id; if (v < 0 || u + v > 1) continue; const t = e2.dot(qv) * id; if (t > 2.5 && (!best || t < best.t)) { const C = m.geometry.attributes.color; best = { t, m, vc: C ? [C.getX(i0), C.getY(i0), C.getZ(i0)].map((x) => Math.round(x * 255)) : null, tri: [a.y, b.y, c.y].map((x) => +x.toFixed(2)), nrm: +(Math.abs(new T.Vector3().crossVectors(e1, e2).normalize().y)).toFixed(2) }; } } });
              if (!best) { out.push(null); continue; } const m = best.m; m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, sz = new T.Vector3(); bb.getSize(sz); sz.multiply(m.scale); const wp = new T.Vector3().setFromMatrixPosition(m.matrixWorld);
              out.push({ vc: best.vc, tri: best.tri, ny: best.nrm, dist: +best.t.toFixed(1), col: m.userData.col || (m.material && m.material.color && '#' + m.material.color.getHexString()), size: [sz.x, sz.y, sz.z].map((x) => +x.toFixed(2)), wy: +wp.y.toFixed(2), ud: Object.keys(m.userData).join(','), tag: m.userData.tag || null, par: m.parent && m.parent.userData && m.parent.userData.tag || null }); }
            return out; }, process.env.PICK.split(';').map((q) => q.split(',').map(Number)));
            fs.writeFileSync(path.join(OUT, fn + '.pick.json'), JSON.stringify(pk)); }
          if (process.env.DEPTH) { const setD = (on) => p.evaluate((on) => { const w = window.JNR_STATION_WALK, T = window.THREE_JNR;
              if (!window.__dm) window.__dm = new T.ShaderMaterial({ vertexShader: 'varying vec3 vW; void main(){ vec4 p = vec4(position,1.0);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\nvec4 wp = modelMatrix * p; vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }', fragmentShader: 'varying vec3 vW; void main(){ float d = distance(vW, cameraPosition); gl_FragColor = d < 2.4 ? vec4(0.0,0.0,0.0,1.0) : (d < 40.0 && vW.y > cameraPosition.y - 1.0) ? vec4(0.0,1.0,0.0,1.0) : vec4(0.0,0.0,1.0,1.0); }', side: 2, fog: false });
              const sk = w.ctx.sky || {}; const P = window.JNR_POST; if (on) { window.__sv = { bg: w.scene.background, fog: w.scene.fog, post: P && P.on, dv: sk.dome && sk.dome.visible }; if (P) P.on = false; if (sk.dome) sk.dome.visible = false; if (sk.stars) sk.stars.visible = false; window.__hid = []; const own = new Set(); (w.train && w.train.carsG || []).forEach((cg) => cg.traverse((o) => own.add(o))); const mm = (o, f) => Array.isArray(o.material) ? o.material.some(f) : f(o.material); w.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine) && o.visible && o.material && (mm(o, (m) => m.transparent) || (own.has(o) && mm(o, (m) => m.alphaTest > 0 || m.map)))) { o.visible = false; window.__hid.push(o); } }); w.scene.background = new T.Color(0, 0, 1); w.scene.fog = null; w.scene.overrideMaterial = window.__dm; } else { if (P) P.on = window.__sv.post; if (sk.dome) sk.dome.visible = window.__sv.dv; if (sk.stars) sk.stars.visible = true; (window.__hid || []).forEach((o) => { o.visible = true; }); w.scene.background = window.__sv.bg; w.scene.fog = window.__sv.fog; w.scene.overrideMaterial = null; } }, on);
            await setD(true); await p.clock.runFor(600); await p.waitForTimeout(1500); await p.clock.runFor(120); await p.waitForTimeout(300); await p.clock.runFor(60); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, 'dA_' + fn.replace('.jpg', '.png')) });
            await setD(false); if (process.env.DEPTHSHOT) { await p.clock.runFor(60); await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, 'other_' + fn), type: 'jpeg', quality: 60 }); }
            }
          if (process.env.EXT) { await p.evaluate(() => { const w = window.JNR_STATION_WALK, c = w.cine; c._h0 = c.h; c.h = 12; w.pitch = -0.45; }); await p.clock.runFor(80); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, 'ext_' + fn), type: 'jpeg', quality: 70 }); await p.evaluate(() => { const w = window.JNR_STATION_WALK, c = w.cine; c.h = c._h0; w.pitch = -0.03; }); }
          shots.push({ file: fn, A, B, f, ...info, ...meta });
          if (process.env.DBG) { const dd = await p.evaluate(() => { const w = window.JNR_STATION_WALK, R = w.cine.R; const o = (R.opp || []).map((q) => ({ par: !!q.par, how: q.how, u: q.uHead })); (R.opp || []).forEach((q) => { q.g.visible = false; if (q.loop) q.loop.visible = false; }); return { o, camX: w.train.x, n: w.rw.children.length }; }); console.log(JSON.stringify(dd));
            await p.clock.runFor(60); await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, 'dbg_noopp_' + fn), type: 'jpeg' });
            await p.evaluate(() => { const w = window.JNR_STATION_WALK; w.rw.visible = false; }); await p.clock.runFor(60); await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, 'dbg_norw_' + fn), type: 'jpeg' });
            await p.evaluate(() => { const w = window.JNR_STATION_WALK; w.rw.visible = true; }); }
        }
      } catch (e) { log({ line: J.name, A, B, err: 'ride ' + String(e).slice(0, 200) }); await open(); }
    }
    fs.writeFileSync(path.join(OUT, `L${String(J.id).padStart(3, '0')}.json`), JSON.stringify({ id: J.id, name: J.name, region: J.region, season: SEASON, shots }, null, 1));
    fs.writeFileSync(path.join(OUT, `L${String(J.id).padStart(3, '0')}.done`), '');
    log({ done: J.name, shots: shots.length });
  }
  await b.close();
})();
