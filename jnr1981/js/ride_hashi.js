// v15.78f231 線路に並ぶ道が川をわたる所の橋（前は高い盛り土が川の中に立ち、草の垂直な板に見えた）。
// 形は昭和30〜40年代の地方の道の橋の一般の形（コンクリートのけた橋と、鉄のけた橋。角ばった橋脚と、低いらんかん）。写真の手本はまだない。どの橋がどの形かは作ったもの。
(function () {
  'use strict';
  window.__SW_HASHI = function (K) {
    const { T, cache } = K;
    const hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const mat = () => cache.hashi || (cache.hashi = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide }));
    const sr = (c) => c.map((v) => Math.pow(v, 2.2)), CON = sr([0.66, 0.645, 0.60]), IRON = [[0.50, 0.24, 0.18], [0.33, 0.44, 0.38], [0.45, 0.49, 0.52]].map(sr); // さび止めの赤茶・くすんだ緑・灰

    // o: { G, R, x0, L, s, on(u)＝川の上か, road(u)→{d,w,m}, y(u,d)＝道の面, gnd(u,d)＝橋のない地面, sOf, snow }
    const make = (o) => {
      const { R, x0, L, s } = o, NX = Math.round(L / 5), P = [], N = [], C = [], I = [], SP = 20, WP = [], WN = [], WU = [], WC = [], WI = [];
      const W3 = (u, d, y) => { const F = R.F(u); return [F.x + s * d * Math.sin(F.phi), y, F.z + s * d * Math.cos(F.phi)]; };
      let k0 = Math.round(x0 / 5), kc = k0; if (!o.path) while (kc <= k0 + NX && !o.on(kc * 5)) kc++; let ka = kc; if (!o.path) while (o.on((ka - 1) * 5) && kc - ka < 40) ka--; let kb = kc; if (!o.path) while (o.on((kb + 1) * 5) && kb - kc < 40) kb++;
      const id = o.path ? o.path.id : Math.round(o.sOf((ka + kb) * 2.5) / 20), steel = hs(id, 3) < 0.42, ir = IRON[Math.floor(hs(id, 5) * 3)], gc = steel ? ir : CON, white = hs(id, 7) < 0.3;
      // 道のまん中の点と、道の向きに直角な横の向き。a＝道にそった長さ（橋のはしから）
      const node = (k) => { const u = k * 5, q = o.road(u); if (!q) return null; const c = W3(u, q.d, 0), qa = o.road(u - 2.5) || q, qb = o.road(u + 2.5) || q, a = W3(u - 2.5, qa.d, 0), b = W3(u + 2.5, qb.d, 0), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return { x: c[0], z: c[2], tx: (b[0] - a[0]) / l, tz: (b[2] - a[2]) / l, y: o.y(u, q.d) + 0.03, g: o.gnd(u, q.d), w: q.w, a: 0 }; };
      const A = []; if (o.path) { const Q = o.path.pts; Q.forEach((n, i) => { const p = Q[Math.max(0, i - 1)], q = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, m = A[i - 1]; A.push({ x: n.x, z: n.z, y: n.y, g: n.g, w: n.w, wet: n.wy != null ? 1 : 0, wl: n.wy != null ? n.wy : n.g, tx: (q.x - p.x) / l, tz: (q.z - p.z) / l, a: m ? m.a + Math.hypot(n.x - m.x, n.z - m.z) : 0 }); }); } /* v15.78f238 線路から離れて川をわたる橋は、点の列でもらう */ else for (let k = ka - 1; k <= kb + 1; k++) { const n = node(k); if (!n) { if (k < ka || k > kb) continue; /* v15.78f285 はしの先に道がない橋は、橋のはしまで */ return null; } if (A.length) { const m = A[A.length - 1]; n.a = m.a + Math.hypot(n.x - m.x, n.z - m.z); } A.push(n); }
      const LN = A[A.length - 1].a, at = (a) => { let i = 0; while (i < A.length - 2 && A[i + 1].a < a) i++; const m = A[i], n = A[i + 1], f = Math.max(0, Math.min(1, (a - m.a) / Math.max(0.01, n.a - m.a))), q = {}; for (const c of ['x', 'z', 'tx', 'tz', 'y', 'g', 'w', 'wet', 'wl']) q[c] = m[c] + (n[c] - m[c]) * f; return q; };
      const pt = (q, v, y) => [q.x - q.tz * v, y, q.z + q.tx * v];
      const quad = (a, b, c, d, col, k0, k1) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, i = P.length / 3; for (const [p, k] of [[a, k0], [b, k0], [c, k1 ?? k0], [d, k1 ?? k0]]) { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); C.push(col[0] * k, col[1] * k, col[2] * k); } I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); };
      // 断面 (横 v0..v1、高さ y0..y1) を、道にそって a→b にのばした角材
      const beam = (qa, qb, v0, v1, y0, y1, col, ends) => { const p = (q, v, y) => pt(q, v, q.y + y); quad(p(qa, v1, y0), p(qb, v1, y0), p(qa, v1, y1), p(qb, v1, y1), col, 0.86, 1); quad(p(qb, v0, y0), p(qa, v0, y0), p(qb, v0, y1), p(qa, v0, y1), col, 0.86, 1); quad(p(qa, v0, y1), p(qa, v1, y1), p(qb, v0, y1), p(qb, v1, y1), o.snow > 0.45 ? [1.2, 1.24, 1.3] : col, 1.06); quad(p(qa, v1, y0), p(qa, v0, y0), p(qb, v1, y0), p(qb, v0, y0), col, 0.55); if (ends) for (const q of [qa, qb]) quad(p(q, v0, y0), p(q, v1, y0), p(q, v0, y1), p(q, v1, y1), col, 0.9); };
      // 橋脚・橋台：道に直角な壁。上は道の下、下は川の底の中まで
      const block = (q, hw, t, yT, yB, col, bat) => { const B = (e, v, y, x) => { const p = pt(q, v, y); return [p[0] + q.tx * e * (t / 2 + x), y, p[2] + q.tz * e * (t / 2 + x)]; }; for (const e of [-1, 1]) quad(B(e, -hw, yB, bat), B(e, hw, yB, bat), B(e, -hw, yT, 0), B(e, hw, yT, 0), col, 0.66, 1); for (const v of [-hw, hw]) quad(B(-1, v, yB, bat), B(1, v, yB, bat), B(-1, v, yT, 0), B(1, v, yT, 0), col, 0.62, 0.95); quad(B(-1, -hw, yT, 0), B(1, -hw, yT, 0), B(-1, hw, yT, 0), B(1, hw, yT, 0), col, 1); };
      const own = (a) => { const q = at(a), F = R.F(x0), E = R.F(x0 + L), f = (G) => (q.x - G.x) * Math.cos(G.phi) - (q.z - G.z) * Math.sin(G.phi); return f(F) >= 0 && f(E) < 0; }; // この区画の分だけ作る
      const GH = steel ? 1.15 : 0.95, n2 = Math.max(2, Math.round(LN / 2.5)), da = LN / n2; let any = 0;
      const asp = () => (o.snow > 0.45 ? [0.72, 0.75, 0.8] : A[0].w > 5 ? sr([0.42, 0.42, 0.42]) : sr([0.62, 0.6, 0.55]));
      if (o.path && o.path.wall) { const ST = sr([0.52, 0.51, 0.47]), GR = o.snow > 0.45 ? [0.8, 0.83, 0.88] : o.grass || sr([0.36, 0.42, 0.24]); for (let i = 1; i < n2; i++) { const a = i * da; if (!own(a + da / 2)) continue; any++; const p = at(a), q = at(a + da), hw = p.w / 2 + 0.45; quad(pt(p, -hw, p.y + 0.02), pt(p, hw, p.y + 0.02), pt(q, -hw, q.y + 0.02), pt(q, hw, q.y + 0.02), asp(), 1);
        if (i === 1) { const h = Math.max(0, p.y - 1.5 - p.g), w = hw * 1.06, o1 = w + Math.min(9, h * 1.15); if (o.wallM) { const b = WP.length / 3, w2 = w + 0.3 * h; for (const [v, y, z] of [[-w2, p.g, 1], [w2, p.g, 1], [-w, p.y - 0.48, 0], [w, p.y - 0.48, 0]]) { WP.push(...pt(p, v, y)); WN.push(-p.tx * 0.6, 0.8, -p.tz * 0.6); WU.push(v / 4.4, (z ? 0 : h) / 4.4); const kk = z ? 0.6 : 0.9; WC.push(kk, kk, kk); } WI.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } else { quad(pt(p, -o1, p.g), pt(p, o1, p.g), pt(p, -w, p.y - 1.5), pt(p, w, p.y - 1.5), GR, 0.7, 0.85); N.splice(N.length - 12, 12, ...[0, 1, 2, 3].flatMap(() => [0, 1, 0])); } { const e = o.wallM ? 0.5 : 1.5; quad(pt(p, -w, p.y - e), pt(p, w, p.y - e), pt(p, -hw, p.y), pt(p, hw, p.y), o.wallM ? CON : ST, 0.9); } } // 橋のがわの口をふさぐ（土手の中が黒く見えた）
        for (const v of [-hw, hw]) { const TP = o.wallM ? 0.5 : 1.5 /* v15.78f286 石積みは道のすぐ下まで（上に濃い灰色の太い帯が見えた） */, h0 = Math.max(0, p.y - TP - p.g), h1 = Math.max(0, q.y - TP - q.g), k = 0.94 + 0.08 * hs(id + i, 9), sl = Math.sign(v), of = (h) => v * 1.06 + sl * Math.min(9, h * 1.15); // 上は低い石垣、その下は草の土手（高い灰色の壁は、箱を置いたように見えた）
          quad(pt(p, v * 1.06, p.y - TP), pt(q, v * 1.06, q.y - TP), pt(p, v, p.y), pt(q, v, q.y), o.wallM ? CON : ST, (o.wallM ? 0.86 : 0.7) * k, k); if (h0 + h1 > 0.2 && o.wallM) { /* v15.78f285 川ぞいの道の下は、石積みの壁を川の岸まで（草の土手は、のっぺりした茶色の板に見えた） */ const b = WP.length / 3, ow = (h) => v * 1.06 + sl * 0.3 * h; for (const [m, h, a1] of [[p, h0, a], [q, h1, a + da]]) for (const [vv, y, z] of [[v * 1.06, m.y - TP + 0.02, 0], [ow(h), m.g, 1]]) { WP.push(...pt(m, vv, y)); WN.push(-m.tz * sl * 0.6, 0.8, m.tx * sl * 0.6); WU.push(a1 / 4.4, (z ? 0 : h) / 4.4); const kk = (z ? 0.62 : 0.95) * k; WC.push(kk, kk, kk); } if (sl > 0) WI.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); else WI.push(b, b + 2, b + 1, b + 2, b + 3, b + 1); } else if (h0 + h1 > 0.2) { const c = [[p, h0], [q, h1]]; if (sl < 0) c.reverse(); /* おもてを外へ向ける */ const at2 = (e, y) => { const [m, h] = c[e], b = m.y - TP; return pt(m, of(h) + (v * 1.06 - of(h)) * y, m.g + (b - m.g) * y); }, nz = (e, y) => 0.52 + 0.45 * hs(id * 3 + i * 2 + (sl < 0 ? 1 - e : e) * 2 + sl * 0.3, y * 7 + 1), RW = 4;
            for (let y = 0; y < RW; y++) { const i0 = P.length / 3; for (const [e, z] of [[0, y], [1, y], [0, y + 1], [1, y + 1]]) { const n = nz(e, z), w = hs(id + i * 2 + (sl < 0 ? 1 - e : e) * 2, z * 3 + 9) * 0.12; P.push(...at2(e, z / RW)); N.push(0, 1, 0); C.push(GR[0] * n * (1 + w), GR[1] * n, GR[2] * n * (1 - w * 0.3)); } I.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2); } /* 色を細かく変える（1枚の板に見えた） */ } // 草の土手は、日かげで真っ黒にならないように上向きの光で
          const e = Math.sign(v), x = (c, d) => (e > 0 ? [hw - d, hw - c] : [c - hw, d - hw]); beam(p, q, ...x(0, 0.35), -0.3, 0.2, CON); if (i % 2) beam(at(a + da / 2 - 0.12), at(a + da / 2 + 0.12), ...x(0.06, 0.28), 0.2, 0.75, CON); } } } // 石垣の上の道（山すそ）
      else for (let i = 0; i < n2; i++) { const a = i * da; if (!own(a + da / 2)) continue; any++; const p = at(a), q = at(a + da), hw = p.w / 2 + 0.45, E = i === 0 || i === n2 - 1;
        for (const e of [-1, 1]) { const v = (x, y) => (e > 0 ? [x, y] : [-y, -x]);
          beam(p, q, ...v(hw - 0.42, hw), -0.32, 0.18, CON); // 地覆（道のはしの低いふち）
          beam(p, q, ...v(hw - 0.75, hw - 0.45), -0.3 - GH, -0.3, gc); if (steel) beam(p, q, ...v(hw - 0.85, hw - 0.33), -0.36 - GH, -0.3 - GH, gc); // けた
          if (steel) { const m = at(a + da / 2), c = [gc[0] * 0.8, gc[1] * 0.8, gc[2] * 0.8]; beam(at(a + da / 2 - 0.05), at(a + da / 2 + 0.05), ...v(hw - 0.45, hw - 0.34), -0.3 - GH, -0.3, c); }
          const rc = white ? sr([0.86, 0.86, 0.82]) : steel ? gc : CON; // らんかん：柱と2本の横棒
          beam(at(a + da / 2 - 0.09), at(a + da / 2 + 0.09), ...v(hw - 0.3, hw - 0.12), 0.18, 0.92, rc); beam(p, q, ...v(hw - 0.29, hw - 0.13), 0.78, 0.9, rc); beam(p, q, ...v(hw - 0.26, hw - 0.16), 0.44, 0.54, rc); if (E) beam(at(i ? LN - 0.5 : 0), at(i ? LN : 0.5), ...v(hw - 0.46, hw + 0.06), -0.3, 1.12, CON, 1); } // 親柱
        if (o.path) { const f = (v0, v1, y, c) => quad(pt(p, v0, p.y + y), pt(p, v1, p.y + y), pt(q, v0, q.y + y), pt(q, v1, q.y + y), c, 1); f(-hw + 0.4, hw - 0.4, 0.02, asp()); if (p.w > 5 && i % 4 < 2 && o.snow <= 0.45) f(-0.07, 0.07, 0.05, sr([0.85, 0.85, 0.82])); } // 路面
        quad(pt(p, -hw + 0.1, p.y - 0.3), pt(p, hw - 0.1, p.y - 0.3), pt(q, -hw + 0.1, q.y - 0.3), pt(q, hw - 0.1, q.y - 0.3), CON, 0.45); }
      const wall = !!(o.path && o.path.wall), nP = wall ? 0 : Math.max(0, Math.round(LN / SP) - 1); for (let i = 1; i <= nP; i++) { const a = LN * i / (nP + 1); if (!own(a)) continue; const q = at(a), yT = q.y - 0.36 - GH, hw = q.w / 2 + 0.1; block(q, hw, 1.5, yT, yT - 0.7, CON, 0); block(q, o.path ? hw * 0.6 : hw - 0.55, o.path ? 1.3 : 1.05, yT - 0.6, Math.min(yT - 1.2, q.g - 1), CON, 0.16); if (q.wet > 0.5) { block(q, hw * 0.6 + 0.7, 2.6, q.wl + 0.45, q.g - 1, CON.map((c) => c * 0.62), 0.2); } /* 水ぎわの基礎 */ }
      if (!wall) for (const a of [0.4, LN - 0.4]) if (own(a)) { const q = at(a); block(q, q.w / 2 + 1.5, 0.9, q.y - 0.34, Math.min(q.y - 2, at(a < 5 ? 6 : LN - 6).g - 1.2), CON, 0.3); any++; }
      if (!any) return null;
      if (WI.length) { const g = new T.BufferGeometry(); for (const [n, D, z] of [['position', WP, 3], ['normal', WN, 3], ['uv', WU, 2], ['color', WC, 3]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(D), z)); g.setIndex(WI); const m = new T.Mesh(g, o.wallM); m.userData.keep = true; m.userData.noLift = true; m.receiveShadow = true; o.G.add(m); }
      const g = new T.BufferGeometry(); for (const [n, D] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(D), 3)); g.setIndex(I); const m = new T.Mesh(g, mat()); m.userData.keep = true; m.userData.noLift = true; m.userData.hashi = [x0 + L / 2, s, Math.round(LN), steel ? 1 : 0]; m.castShadow = m.receiveShadow = true; o.G.add(m); return m;
    };
    // v15.78f238 線路から離れて川をわたり、向こう岸の山すそへ続く道。pts＝橋の点の列、shelf＝向こう岸の石垣の道の点の列
    // o: { R, s, e＝道が川へ入る向き(±1), u0＝道の終わり, road(u), wt(u), gnd(u,d)＝地面, wy(u)＝水面, y0＝道の終わりの高さ, sOf }
    const far = (o) => {
      const { R, s, e, u0 } = o, a = o.road(u0), b = o.road(u0 - e * 8), w = o.wt(u0 + e * 13); if (!a || !b || !w) return null;
      const pos = (u, d) => { const F = R.F(u); return [F.x + s * d * Math.sin(F.phi), F.z + s * d * Math.cos(F.phi)]; }, y1 = Math.max(o.y0, o.wy(u0) + 5), sl = Math.max(0.85, (a.d - b.d) / 8), hw = a.w / 2;
      const edge = (u) => { const v = o.wt(u) || w; return v.d + v.w; }, bench = (u) => { const d0 = edge(u) + hw + 2; for (let d = d0; d < d0 + 26; d += 2) if (o.gnd(u, d + hw) > y1 - 0.4) return d; return d0 + 6; }; // 道の山がわのはしが、地面と同じ高さになる所
      let uF = u0, dF = w.d + w.w + 6; for (let i = 0; i < 4; i++) { uF = u0 + e * Math.min(150, (dF - a.d) / sl); /* 長い橋は、川にもっと直角に */ dF = (dF + bench(uF)) / 2; } dF = bench(uF);
      // 線路の鉄橋の下の川と重なる所：そこでは川の形がちがい、道が水の上に浮くので置かない。道の先だけが重なる時は、手前で終える
      const hit = (u) => (R.rivers || []).some((z) => { const q = o.sOf(u); return q > Math.min(z.a, z.b) - 45 && q < Math.max(z.a, z.b) + 45; }); for (let i = 0; i <= 8; i++) if (hit(u0 + (uF - u0) * i / 8)) return null;
      const inv = (x, z, u) => { let d = 0; for (let i = 0; i < 7; i++) { const F = R.F(u), p = x - F.x, q = z - F.z; d = s * (p * Math.sin(F.phi) + q * Math.cos(F.phi)); u += (p * Math.cos(F.phi) - q * Math.sin(F.phi)) * 0.8; } return [u, d]; };
      const p0 = pos(u0 - e * 8, b.d) /* 道の帯は最大10m手前で終わるので、少し重ねる */, pc = pos(u0 + e * 16, a.d + (a.d - b.d) * 2), p1 = pos(uF, dF), len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (len < 25 || len > 260) return null;
      const n = Math.round(len / 5), dl = Math.hypot(pc[0] - p0[0], pc[1] - p0[1]) || 1, pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, f = Math.pow(1 - Math.min(1, t * Math.max(2.2, len / 60)), 2), q = [0, 1].map((j) => { const l = p0[j] + (p1[j] - p0[j]) * t; return l + (p0[j] + (pc[j] - p0[j]) / dl * len * t - l) * f; }); /* はじめは道の向きのまま、すぐに向こう岸へ向く */ const [u, d] = inv(q[0], q[1], u0 + (uF - u0) * t), v = o.wt(u), wet = !!v && d > v.d - 1 && d < v.d + v.w + 1, wy = o.wy(u); pts.push({ x: q[0], z: q[1], y: o.y0 + (y1 - o.y0) * t * t * (3 - 2 * t), g: (wet ? wy : Math.min(y1 - 1, o.gnd(u, d))) - 1.5, wy: wet ? wy : null, w: a.w }); }
      // 向こう岸：等高線にそって曲がり、最後は斜面の中へ入って見えなくなる
      const sh = [pts[n - 1], pts[n]].map((q) => ({ ...q })); let d = dF; for (let i = 1; i <= 15; i++) { const u = uF + e * i * 5; if (hit(u)) break; const k = Math.max(0, 1 - i / 4), g = bench(u) + (i > 10 ? (i - 10) * 2.4 : 0); d += Math.max(-2.2, Math.min(2.6, g - d)) * (1 - k) + sl * 2.2 * k * 0.5; const q = pos(u, d); sh.push({ x: q[0], z: q[1], y: y1, g: Math.min(y1 - 0.5, o.gnd(u, d - hw - 0.5)) - 1.2, w: a.w }); }
      return { pts, shelf: sh, id: Math.round(o.sOf(u0) / 20) };
    };
    // v15.78f285 並ぶ道の橋をわたった先が急な山で、道を描けない所：橋のはしから、道の向きのまま岸へ上がり、山すそを等高線にそって続く道
    // （橋がそのまま山にぶつかって終わって見えた：飛騨金山）
    // o: { R, s, e＝橋から出ていく向き(±1), b0＝橋のはし, u0＝地図の道の終わり, yR(u)＝道の高さ, road(u), wt(u), gnd(u,d)＝地面, y0＝橋のはしの道の高さ, sOf }
    const tail = (o) => {
      const { R, s, e, u0 } = o, a = o.road(u0), b = o.road(u0 - e * 5), w0 = o.wt(u0) || o.wt(u0 - e * 10); if (!a || !b || !w0) return null;
      const pos = (u, d) => { const F = R.F(u); return [F.x + s * d * Math.sin(F.phi), F.z + s * d * Math.cos(F.phi)]; }, hw = a.w / 2;
      const hit = (u) => (R.rivers || []).some((z) => { const q = o.sOf(u); return q > Math.min(z.a, z.b) - 45 && q < Math.max(z.a, z.b) + 45; });
      const bench = (u, y) => { const v = o.wt(u) || w0, d0 = v.d + v.w + hw + 2; for (let d = d0; d < d0 + 60; d += 1.5) if (o.gnd(u, d + hw) > y - 0.4) return d; return d0 + 8; }; // 道の山がわのはしが、地面と同じ高さになる所
      const node = (u, d, y) => { const q = pos(u, d); return { x: q[0], z: q[1], y, g: Math.max(y - 17, Math.min(y - 0.5, ...[0.5, 2, 3.5, 5, 6.5].map((k) => o.gnd(u, d - hw - k))) - 1.2), w: a.w }; }; // 石積みの下は、川がわの低い地面まで
      const y1 = o.y0 + 0.02, sh = []; for (let v = o.b0 - e * 5; (u0 - v) * e >= 0; v += e * 5) { const q = o.road(v); if (q) sh.push(node(v, q.d, v === u0 ? y1 : o.yR(v) - 0.04)); } const n0 = sh.length; let u = u0, d = a.d, th = Math.atan2(a.d - b.d, 5); // th＝線路にそった向きから、奥へ何度か
      for (let i = 1; i <= 25; i++) { const y = y1 + Math.min(2.4, i * 0.12), far = i > 17 ? (i - 17) * 3.2 : 0 /* 終わりは山の中へ入って見えなくなる */, g = (bench(u + e * 4, y) + bench(u + e * 9, y) + bench(u + e * 14, y)) / 3 + far, t = Math.atan2(g - d, 14); th += Math.max(-0.55, Math.min(0.55, Math.max(-1.1, Math.min(1.2, t)) - th)); u += e * 5 * Math.cos(th); d = Math.min(d + 5 * Math.sin(th), (bench(u - 4, y) + bench(u, y) + bench(u + 4, y)) / 3 + 1.2 + far); /* 山の中へもぐらない */ if (hit(u)) break; sh.push(node(u, d, y)); }
      return sh.length < n0 + 6 ? null : { pts: [], shelf: sh, tail: 1, u0, b0: o.b0, e, s, id: Math.round(o.sOf(u0) / 20) };
    };
    return { make, far, tail };
  };
})();
