// station_walk3d_hito.js : 駅や車内にいる人の体の形（v15.78f271）
// 筒と玉をつないだ人形のような体をやめ、輪切りをなめらかにつないだ胴・そで・ズボン・手・靴・頭・髪で作る。
// 形は種類ごとに1度だけ作り、色は人ごとに頂点へ焼く（station_walk3d.js の person の M と staticMerge）。
// 手本の写真はなく、大人の体つきのおよその寸法（頭の幅16cm・肩はば46cmほど）から作った形。
(function () {
  'use strict';
  window.__SW_HITO = (K) => {
    const T = K.T;
    // 「かるく」の時は、同じ形を粗い刻みで作る（輪切りの角の数・布の横の刻み・ボタンの玉）。形の覚えは別の名前で持つ
    const LT = () => !!(K.light && K.light()), G = (k, mk) => K.G(LT() ? `lt|${k}` : k, mk), LSEG = { 6: 5, 7: 5, 8: 6, 10: 6, 12: 8, 14: 8, 16: 10, 18: 12, 20: 12, 22: 12, 48: 24 };
    // 前後の輪をまっすぐつないだ面から4mmとはなれていない輪をぬく（布を貼る胴＝18角は、布が沈むのでそのまま）
    const thin = (R) => { const Q = [R[0]]; let a = 0; for (let i = 1; i < R.length - 1; i++) { const p = R[a], q = R[i + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let ok = true; for (let j = a + 1; j <= i && ok; j++) { const r = R[j], t = ((r[0] - p[0]) * (q[0] - p[0]) + (r[1] - p[1]) * (q[1] - p[1])) / (d * d); ok = t > 0 && t < 1 && [0, 1, 2, 3, 4].every((k) => Math.abs((r[k] || 0) - (p[k] || 0) - ((q[k] || 0) - (p[k] || 0)) * t) < 0.004); } if (!ok) { Q.push(R[i]); a = i; } } Q.push(R[R.length - 1]); return Q; };
    const btn = (r) => (LT() ? new T.SphereGeometry(r, 4, 2) : new T.SphereGeometry(r, 6, 4));
    const cr = (c, p) => Math.sign(c) * Math.pow(Math.abs(c), 2 / p);
    const geo = (pos, idx) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
      g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    // 輪切り R = [y, z, 横の半径, 前後の半径, x] を順につなぐ。o.p = 角ばり、o.floor = これより下へ出ない、o.f = 半径の変化
    const tube = (R, o) => {
      o = o || {}; const n0 = o.seg || 12, n = LT() ? LSEG[n0] || n0 : n0, p = o.p || 2, pos = [], idx = []; if (LT() && !o.f && n0 !== 18) R = thin(R); const N = R.length;
      for (let i = 0; i < N; i++) {
        const a = R[Math.max(0, i - 1)], b = R[Math.min(N - 1, i + 1)], r = R[i]; let ty = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(ty, tz) || 1; ty /= l; tz /= l;
        for (let j = 0; j < n; j++) {
          const t = j / n * Math.PI * 2, f = o.f ? o.f(j, i) : 1, u = cr(Math.cos(t), p) * r[2] * f, w = cr(Math.sin(t), p) * r[3] * f; let y = r[0] - tz * w;
          if (o.floor != null && y < o.floor) y = o.floor; pos.push((r[4] || 0) + u, y, r[1] + ty * w);
        }
      }
      for (let i = 0; i < N - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
      for (const [e, up] of [[0, 0], [N - 1, 1]]) { const c = pos.length / 3; pos.push(R[e][4] || 0, o.floor != null ? Math.max(R[e][0], o.floor) : R[e][0], R[e][1]); for (let j = 0; j < n; j++) { const a = e * n + j, b = e * n + (j + 1) % n; if (up) idx.push(a, c, b); else idx.push(a, b, c); } }
      return geo(pos, idx);
    };
    const V = (L) => L.map((r) => [r[0], r[3] || 0, r[1], r[2], r[4] || 0]); // [y, rx, rz, cz] の縦の筒
    const at = (L, y) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] < y) i++; const a = L[i], b = L[i + 1], k = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return [y, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, (a[3] || 0) * (1 - k) + (b[3] || 0) * k]; };
    const zAt = (L, x, y, p, back) => { const r = at(L, y), q = Math.min(0.995, Math.abs(x) / r[1]); return r[3] + (back ? -1 : 1) * r[2] * Math.pow(1 - Math.pow(q, p), 1 / p); };
    // 体の面にそって貼る布：Y の各高さで、左はし xa から右はし xb まで
    const patch = (L, p, Y, xa, xb, off, back, nx, fine) => {
      nx = nx || 3; if (LT() && !fine && nx > 2) nx = Math.ceil(nx / 2); const pos = [], idx = [];
      Y.forEach((y, i) => { for (let j = 0; j <= nx; j++) { const x = xa(i, y) + (xb(i, y) - xa(i, y)) * j / nx; pos.push(x, y, zAt(L, x, y, p, back) + (back ? -off : off)); } });
      for (let i = 0; i < Y.length - 1; i++) for (let j = 0; j < nx; j++) { const a = i * (nx + 1) + j, b = a + 1, c = a + nx + 1, d = c + 1, up = (Y[1] > Y[0]) !== !!back; if (up) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
      return geo(pos, idx);
    };

    // ---- 胴（腰骨の上 y=0、肩 y=0.47、首の付け根 y=0.53） ----
    const PT = 2.35, NECK = [[0.455, 0.172, 0.1, -0.004], [0.483, 0.136, 0.086, -0.006], [0.516, 0.082, 0.068, -0.006], [0.536, 0.058, 0.057, -0.004]];
    const BODY = {
      m: [[-0.03, 0.163, 0.114], [0.06, 0.152, 0.107], [0.14, 0.152, 0.107, 0.002], [0.24, 0.166, 0.116, 0.004], [0.33, 0.18, 0.123, 0.003], [0.395, 0.184, 0.119, 0], [0.43, 0.181, 0.11, -0.002], ...NECK],
      f: [[-0.03, 0.146, 0.112], [0.05, 0.13, 0.1], [0.12, 0.126, 0.096], [0.2, 0.138, 0.106, 0.004], [0.28, 0.15, 0.122, 0.012], [0.34, 0.156, 0.118, 0.01], [0.42, 0.159, 0.1, 0.002], ...NECK.map((r, i) => [r[0], r[1] * [0.88, 0.88, 0.93, 0.95][i], r[2] * 0.95, r[3]])],
    };
    const jac = (L, sit) => [...(sit ? [] : [[-0.17, L[0][1] * 1.1, L[0][2] * 1.12, 0], [-0.1, L[0][1] * 1.09, L[0][2] * 1.09, 0]]), ...L.map((r) => { const k = r[0] < 0.4 ? 1.035 : r[0] < 0.47 ? 1.03 : 1.02; return [r[0], r[1] * k, r[2] * k, r[3] || 0]; })];
    const PROF = {}; const prof = (sx, kind, sit) => { const k = `${sx}${kind}${sit ? 1 : 0}`; return PROF[k] || (PROF[k] = kind === 'j' ? jac(BODY[sx], sit) : kind === 'c' ? [...(sit ? [] : sx === 'f' ? [[-0.462, 0.228, 0.19, 0], [-0.455, 0.235, 0.198, 0], [-0.25, 0.21, 0.174, 0], [-0.1, 0.18, 0.146, 0]] : [[-0.462, 0.214, 0.182, 0], [-0.455, 0.22, 0.188, 0], [-0.25, 0.203, 0.165, 0], [-0.1, 0.191, 0.142, 0]]), ...jac(BODY[sx], true).map((r) => [r[0], r[1] * (r[0] < 0 && sx === 'f' ? 1.1 : 1.05), r[2] * (r[0] < 0 && sx === 'f' ? 1.13 : 1.08), r[3]])] : BODY[sx]); };
    const torso = (sx, kind, sit) => G(`hTo|${sx}${kind}${sit ? 1 : 0}`, () => tube(V(prof(sx, kind, sit)), { seg: 18, p: PT }));

    // ---- そで・腕・手 ----
    const w = (sx) => (sx === 'f' ? 0.86 : 1);
    const CAPS = [[0.05, 0.02, 0.016, 0, -0.072], [0.045, 0.04, 0.032, 0, -0.054], [0.032, 0.052, 0.045, 0, -0.036], [0.012, 0.054, 0.054, 0, -0.018], [-0.012, 0.054, 0.059, 0, -0.006]]; // 肩：首のほうへなだらかにつながる
    const sleeve = (sx, short, s) => G(`hSl|${sx}${short ? 1 : 0}${s}`, () => { const k = w(sx); return tube(V((short ? [...CAPS, [-0.035, 0.053, 0.062], [-0.1, 0.054, 0.061], [-0.19, 0.056, 0.062], [-0.192, 0.044, 0.05]] : [...CAPS, [-0.035, 0.053, 0.062], [-0.12, 0.051, 0.058], [-0.23, 0.046, 0.051], [-0.3, 0.043, 0.048], [-0.335, 0.03, 0.034]]).reverse().map((r) => [r[0], r[1] * k, r[2] * k, 0, (r[4] || 0) * s * k])), { seg: 14 }); });
    const armUp = (sx) => G(`hAu|${sx}`, () => { const k = w(sx); return tube(V([[-0.325, 0.016, 0.018], [-0.3, 0.027, 0.029], [-0.265, 0.0315, 0.0335], [-0.215, 0.037, 0.04], [-0.1, 0.042, 0.046]].map((r) => [r[0], r[1] * k, r[2] * k])), { seg: 10 }); });
    const fore = (sx, bare) => G(`hFo|${sx}${bare ? 1 : 0}`, () => { const k = w(sx); return tube(V((bare ? [[-0.262, 0.023, 0.028], [-0.2, 0.026, 0.031], [-0.09, 0.0365, 0.039], [0, 0.0372, 0.04], [0.028, 0.034, 0.037], [0.042, 0.026, 0.028]] : [[-0.248, 0.024, 0.028], [-0.25, 0.034, 0.039], [-0.24, 0.036, 0.041], [-0.12, 0.041, 0.046], [0, 0.043, 0.048], [0.036, 0.028, 0.032]]).map((r) => [r[0], r[1] * k, r[2] * k])), { seg: 12 }); });
    const cuff = () => G('hCu', () => tube(V([[-0.262, 0.028, 0.034], [-0.236, 0.03, 0.036]]), { seg: 10 }));
    const hand = (s) => G(`hHa|${s}`, () => { // 指はそろえて軽く曲げ、親指だけ前へはなす
      const a = [[-0.405, 0.036, 0.006, 0.012], [-0.396, 0.03, 0.011, 0.024], [-0.36, 0.018, 0.0135, 0.035], [-0.325, 0.008, 0.0155, 0.041], [-0.29, 0.003, 0.017, 0.037], [-0.262, 0, 0.02, 0.026], [-0.238, 0, 0.022, 0.026]].map((r) => [r[0], r[1], r[2], r[3], 0]);
      const th = [[-0.345, 0.058, 0.004, 0.005, -s * 0.013], [-0.336, 0.056, 0.0095, 0.01, -s * 0.013], [-0.31, 0.044, 0.0105, 0.011, -s * 0.011], [-0.278, 0.02, 0.011, 0.012, -s * 0.006]];
      const A = tube(a, { seg: 10, p: 2.6 }), B = tube(th, { seg: 6 }), pa = [...A.attributes.position.array, ...B.attributes.position.array], n = A.attributes.position.count; return geo(pa, [...A.index.array, ...[...B.index.array].map((i) => i + n)]);
    });

    // ---- 腰・脚・靴 ----
    const pelvis = () => G('hPe', () => tube(V([[-0.055, 0.06, 0.04], [-0.022, 0.142, 0.094], [0.008, 0.163, 0.112], [0.03, 0.161, 0.109], [0.045, 0.15, 0.1]]), { seg: 16, p: 2.3 }));
    const pelSit = () => G('hPz', () => tube([[0.03, -0.13, 0.09, 0.04], [0.015, -0.115, 0.145, 0.072], [0.0, -0.03, 0.168, 0.078], [-0.004, 0.07, 0.166, 0.076], [-0.004, 0.13, 0.14, 0.05]], { seg: 18, p: 2.7 }));
    const legP = () => G('hLe', () => tube(V([[-0.805, 0.056, 0.066, 0.006], [-0.8, 0.06, 0.072, 0.006], [-0.62, 0.059, 0.069, -0.002], [-0.42, 0.064, 0.071, 0.006], [-0.22, 0.076, 0.085, 0.004], [-0.06, 0.083, 0.104, 0], [0.0, 0.081, 0.105, 0], [0.045, 0.07, 0.1, 0], [0.056, 0.052, 0.078, 0]]), { seg: 12, p: 2.2 }));
    const legS = (from) => G(`hLs|${from}`, () => tube(V([[-0.835, 0.03, 0.036, 0.0], [-0.78, 0.028, 0.034, -0.004], [-0.7, 0.036, 0.042, -0.012], [-0.58, 0.046, 0.053, -0.016], [-0.47, 0.043, 0.048, -0.004], [-0.4, 0.047, 0.05, 0.004], [-0.25, 0.062, 0.066, 0.002]].filter((r) => r[0] <= from).map((r) => (from < -0.3 ? [r[0], r[1] + 0.005, r[2] + 0.005, r[3]] : r))), { seg: 12 }));
    // 座った脚：もも・ひざ・すねを1本の曲がった筒で
    const legSit = (thin) => G(`hLz|${thin ? 1 : 0}`, () => tube(thin ? [[0.0, 0.1, 0.062, 0.06], [0.004, 0.3, 0.054, 0.052], [-0.004, 0.385, 0.05, 0.05], [-0.04, 0.43, 0.047, 0.05], [-0.1, 0.434, 0.044, 0.048], [-0.2, 0.422, 0.046, 0.053], [-0.34, 0.424, 0.035, 0.042], [-0.485, 0.43, 0.029, 0.035]] : [[-0.01, -0.04, 0.084, 0.082], [0.0, 0.12, 0.083, 0.08], [0.004, 0.3, 0.073, 0.071], [-0.006, 0.385, 0.067, 0.066], [-0.045, 0.43, 0.064, 0.064], [-0.1, 0.434, 0.061, 0.064], [-0.28, 0.426, 0.057, 0.064], [-0.44, 0.428, 0.058, 0.068], [-0.445, 0.428, 0.05, 0.06]], { seg: 12, p: 2.1 }));
    const shoe = (kind) => G(`hSh|${kind}`, () => { const R = kind === 'pumps' ? [[0.012, -0.066, 0.012, 0.014], [0.016, -0.056, 0.03, 0.032], [0.014, 0, 0.034, 0.03], [0.002, 0.07, 0.041, 0.028], [-0.004, 0.13, 0.038, 0.024], [-0.01, 0.165, 0.024, 0.016], [-0.014, 0.176, 0.008, 0.006]] : [[0.012, -0.08, 0.018, 0.026], [0.018, -0.07, 0.036, 0.042], [0.022, 0, 0.042, 0.046], [0.006, 0.07, 0.049, 0.036], [-0.004, 0.13, 0.047, 0.028], [-0.01, 0.172, 0.034, 0.021], [-0.014, 0.19, 0.014, 0.01]]; return tube(R, { seg: 12, p: 2.3, floor: -0.03 }); });
    const sole = (kind) => G(`hSo|${kind}`, () => tube((kind === 'pumps' ? [[-0.03, -0.066, 0.016, 0.012], [-0.03, -0.05, 0.032, 0.012], [-0.03, 0.07, 0.042, 0.012], [-0.03, 0.14, 0.037, 0.012], [-0.03, 0.174, 0.014, 0.012]] : [[-0.03, -0.082, 0.022, 0.012], [-0.03, -0.068, 0.04, 0.012], [-0.03, 0.07, 0.051, 0.012], [-0.03, 0.145, 0.046, 0.012], [-0.03, 0.192, 0.018, 0.012]]), { seg: 8, p: 4 }));

    // ---- スカート・外套のすそ ----
    const skirt = (kind) => G(`hSk|${kind}`, () => { const pl = kind === 'pleat'; return tube(V(pl ? [[-0.36, 0.235, 0.2], [-0.355, 0.24, 0.205], [-0.18, 0.2, 0.168], [-0.04, 0.166, 0.13], [0.04, 0.134, 0.1], [0.09, 0.116, 0.082]] : [[-0.36, 0.2, 0.18], [-0.355, 0.205, 0.185], [-0.18, 0.186, 0.146], [-0.05, 0.165, 0.122], [0.04, 0.134, 0.1], [0.09, 0.116, 0.082]]), pl ? { seg: 48, f: (j, i) => 1 - (j % 2 ? [0.075, 0.075, 0.05, 0.02, 0.004, 0][i] : 0) } : { seg: 20, f: (j, i) => 1 + Math.sin(j * 1.9 + 0.6) * [0.022, 0.022, 0.012, 0.004, 0, 0][i] }); });
    const skirtSit = () => G('hSz', () => tube([[0.03, -0.145, 0.1, 0.07], [0.03, -0.122, 0.155, 0.1], [0.024, -0.05, 0.18, 0.107], [0.006, 0.1, 0.183, 0.092], [0.002, 0.26, 0.17, 0.077], [-0.006, 0.375, 0.158, 0.07], [-0.03, 0.44, 0.15, 0.06], [-0.045, 0.45, 0.13, 0.04]], { seg: 18, p: 2.7 }));
    const coatSit = () => G('hCz', () => tube([[0.03, -0.12, 0.13, 0.09], [0.024, -0.05, 0.197, 0.118], [0.01, 0.1, 0.202, 0.102], [0.006, 0.27, 0.186, 0.09], [-0.002, 0.39, 0.172, 0.082], [-0.03, 0.458, 0.16, 0.07], [-0.05, 0.468, 0.135, 0.05]], { seg: 18, p: 2.6 }));

    // ---- 首もと・えり・前立て ----
    const neck = (sx) => G(`hNe|${sx}`, () => { const k = sx === 'f' ? 0.86 : 1; return tube(V([[0.5, 0.055 * k, 0.056 * k, -0.006], [0.54, 0.043 * k, 0.045 * k, -0.003], [0.59, 0.039 * k, 0.044 * k, 0.002], [0.64, 0.042 * k, 0.048 * k, 0.006]]), { seg: 18, p: PT }); });
    const colR = (h) => G(`hCr|${h}`, () => tube(V([[0.49, 0.07, 0.066, -0.006], [0.522, 0.067, 0.066, -0.006], [0.53 + h, 0.058, 0.061, -0.002], [0.533 + h, 0.051, 0.054, -0.002]]), { seg: 18, p: PT }));
    const lerp = (a, b, k) => a + (b - a) * k;
    const VS = 14, VN = (y0) => Array.from({ length: VS + 1 }, (_, i) => y0 + (0.522 - y0) * i / VS), pl5 = (o, k) => { const q = k * (o.length - 1), i = Math.min(o.length - 2, Math.floor(q)); return lerp(o[i], o[i + 1], q - i); }; // こまかく刻む（粗いと、丸い胸に帯が沈んで切れ切れに見える）
    const vee = (sx, kind, sit, y0, wd) => G(`hVe|${sx}${kind}${sit ? 1 : 0}|${y0}|${wd}`, () => patch(prof(sx, kind, sit), PT, VN(y0), (i) => -lerp(0.004, wd, i / VS), (i) => lerp(0.004, wd, i / VS), 0.0065, false, 6)); // 前のV字の開き
    const lapel = (sx, kind, sit, y0, wd, s) => G(`hLa|${sx}${kind}${sit ? 1 : 0}|${y0}|${wd}|${s}`, () => { const o = [0.004, 0.03, 0.043, 0.05, 0.034, 0.018]; const a = (i) => lerp(0.002, wd, i / VS) * s, b = (i) => (lerp(0.002, wd, i / VS) + pl5(o, i / VS)) * s; return patch(prof(sx, kind, sit), PT, VN(y0), s > 0 ? a : b, s > 0 ? b : a, 0.012, false, 3); });
    const strip = (key, sx, kind, sit, y0, y1, x0, x1, wd0, wd1, off, back, nx) => G(`hSt|${key}|${sx}${kind}${sit ? 1 : 0}`, () => { const n = Math.max(3, Math.min(16, Math.ceil(Math.abs(y1 - y0) / 0.03))), Y = Array.from({ length: n + 1 }, (_, i) => lerp(y0, y1, i / n)); return patch(prof(sx, kind, sit), PT, Y, (i) => lerp(x0 - wd0, x1 - wd1, i / n), (i) => lerp(x0 + wd0, x1 + wd1, i / n), off, back, nx || 2); });

    // ---- 頭・顔・髪 ----
    const HD = [[-0.124, 0.012, 0.014, 0.05], [-0.118, 0.032, 0.032, 0.045], [-0.1, 0.05, 0.054, 0.03], [-0.07, 0.066, 0.078, 0.014], [-0.03, 0.076, 0.094, 0.003], [0.015, 0.081, 0.1, -0.002], [0.05, 0.082, 0.102, -0.004], [0.085, 0.072, 0.09, -0.006], [0.11, 0.05, 0.062, -0.007], [0.123, 0.02, 0.026, -0.008]], HP = 2.15;
    const head = () => G('hHd', () => tube(V(HD), { seg: 16, p: HP }));
    const ear = () => G('hEa', () => tube([[-0.034, 0.006, 0.006, 0.006], [-0.02, 0.0, 0.01, 0.014], [0.006, -0.004, 0.012, 0.02], [0.024, -0.006, 0.01, 0.016], [0.031, -0.006, 0.004, 0.006]], { seg: 7 }));
    const nose = () => G('hNo', () => { const z = zAt(HD, 0, -0.03, HP), y = 0.012; return geo([-0.007, y, z - 0.004, 0.007, y, z - 0.004, 0, y, z + 0.003, -0.0155, -0.044, z - 0.006, 0.0155, -0.044, z - 0.006, 0, -0.036, z + 0.0165, 0, -0.049, z + 0.002], [0, 3, 5, 0, 5, 2, 1, 5, 4, 1, 2, 5, 3, 6, 5, 6, 4, 5]); });
    const fp = (key, y0, y1, x, wd, off) => G(`hFp|${key}|${x}`, () => patch(HD, HP, [y0, y1], () => x - wd, () => x + wd, off, false, 4, true));
    const eye = (s) => fp('ey', -0.0105, 0.0015, s * 0.033, 0.0135, 0.0012), iris = (s) => fp('ir', -0.0105, 0.0012, s * 0.033, 0.0058, 0.0022), lid = (s) => fp('li', 0.0, 0.0042, s * 0.0335, 0.0155, 0.003), brow = (s) => fp('br', 0.021, 0.0285, s * 0.0345, 0.0185, 0.003), mouth = () => fp('mo', -0.0765, -0.0705, 0, 0.0195, 0.0016), lip = () => fp('lp', -0.083, -0.0765, 0, 0.0135, 0.0014);
    // 髪：頭の面から少しうかせ、向きごとに下のはしの高さを変える（前・横・うしろ）
    const HS = { short: { f: 0.066, s: 0.002, b: -0.084, t: 0.011 }, crop: { f: 0.074, s: 0.012, b: -0.072, t: 0.006 }, bob: { f: 0.045, s: -0.095, b: -0.125, t: 0.018 }, long: { f: 0.045, s: -0.125, b: -0.2, t: 0.016 }, perm: { f: 0.052, s: -0.05, b: -0.08, t: 0.02 }, under: { f: 0.05, s: -0.06, b: -0.085, t: 0.008 }, bald: { f: 0.115, s: 0.012, b: -0.055, t: 0.006 } };
    const hair = (kind) => G(`hHr|${kind}`, () => {
      const S = HS[kind], lt = LT(), n = lt ? 24 : 32, m = lt ? 6 : 9, pos = [], idx = [], LL = HD;
      for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) {
        const t = j / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); // s=1 が顔の側
        const fr = Math.max(0, Math.min(1, (s - (kind === 'bob' || kind === 'long' ? 0.16 : 0.42)) / 0.3)), bk = Math.max(0, Math.min(1, (-s + 0.1) / 0.5)); let yb = S.s + (S.b - S.s) * bk + (S.f - S.s) * fr * fr * (3 - 2 * fr);
        if (fr > 0.5) yb += Math.sin(t * 9 + 1) * 0.004 + (kind === 'short' ? c * 0.012 : 0); // 前髪のみだれと分け目
        if (kind === 'short' || kind === 'crop' || kind === 'bald') yb += bk * (0.024 * Math.min(1, Math.abs(c) / 0.6) - 0.02); // えり足：まん中が下がり、耳のうしろへ上がる
        if (kind === 'long' || kind === 'bob') yb += bk * (kind === 'long' ? 0.045 : 0.012) * (Math.min(1, Math.abs(c)) ** 2 - 0.5) + (1 - fr) * (Math.sin(t * 8) * (lt ? 0 : 0.005) + Math.sin(t * 5 + 1) * 0.004); // すそ：まん中が長く、毛先は少しふぞろい
        const top = 0.123, k = i / m, ym = Math.max(yb, 0.03), y = k <= 0.5 ? top + (ym - top) * k * k * 4 : ym + (yb - ym) * (k * 2 - 1), yy = Math.min(y, 0.1225);
        const h = at(LL, Math.max(yy, -0.02)), dn = yy < -0.02 ? Math.min(1, (-0.02 - yy) / 0.2) : 0; let rx = h[1], rz = h[2]; if (dn) { const q = kind === 'long' ? 0.24 : 0.06; rx *= 1 - dn * dn * q; rz *= 1 - dn * 0.1; }
        const lift2 = kind === 'perm' ? 1 + 0.22 * Math.sin(j * 1.3) * Math.cos(i * 1.3 + j * 0.5) : 1 + (0.16 * Math.sin(t * 8 + i * 0.2) + 0.12 * Math.sin(t * 5 + 1.7 - i * 0.15)) * (i > m - 2 ? 0.4 : 1) /* 毛の束 */, th = i === m ? 0.003 : S.t * lift2 * (0.75 + 0.25 * Math.min(1, k * 3));
        const u2 = Math.max(0, Math.min(1, (yy - 0.05) / 0.073)), vy = u2 * (th + (kind === 'bald' ? 0 : 0.011) * u2); /* てっぺんは丸く盛り上げる */ pos.push(cr(c, HP) * (rx + th), yy + vy, h[3] + cr(s, HP) * (rz + th) * 1);
      }
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
      const c0 = pos.length / 3; pos.push(0, 0.1235 + S.t + (kind === 'bald' ? 0 : 0.0135), -0.008); for (let j = 0; j < n; j++) idx.push(c0, (j + 1) % n, j);
      return geo(pos, idx);
    });

    // ---- 帽子 ----
    const CAP = { // [y, rx, rz, cz]
      staff: [[0.052, 0.094, 0.116, -0.004], [0.1, 0.094, 0.116, -0.004], [0.128, 0.122, 0.142, -0.002], [0.137, 0.123, 0.143, -0.002], [0.152, 0.1, 0.12, -0.002], [0.156, 0.03, 0.04, -0.002]],
      gaku: [[0.052, 0.094, 0.116, -0.004], [0.105, 0.095, 0.117, -0.004], [0.128, 0.112, 0.131, -0.004], [0.142, 0.106, 0.125, -0.004], [0.15, 0.03, 0.04, -0.004]],
      work: [[0.046, 0.095, 0.117, -0.004], [0.1, 0.096, 0.118, -0.004], [0.135, 0.092, 0.11, 0], [0.15, 0.066, 0.08, 0.002], [0.154, 0.02, 0.03, 0.002]],
      knit: [[0.03, 0.098, 0.12, -0.004], [0.075, 0.101, 0.122, -0.006], [0.12, 0.085, 0.102, -0.01], [0.15, 0.052, 0.062, -0.012], [0.163, 0.016, 0.02, -0.012]],
      hat: [[0.05, 0.094, 0.117, -0.004], [0.11, 0.09, 0.113, -0.004], [0.15, 0.075, 0.1, -0.004], [0.157, 0.05, 0.075, -0.004], [0.145, 0.02, 0.05, -0.004]],
    };
    for (const k in CAP) CAP[k].forEach((q) => { q[0] += 0.012; });
    const cap = (k) => G(`hCp|${k}`, () => tube(V(CAP[k]), { seg: 18 }));
    const band = (k, y0, y1, e) => G(`hBn|${k}|${y0}`, () => { const a = at(CAP[k], y0), b = at(CAP[k], y1); return tube(V([[y0, a[1] + e, a[2] + e, a[3]], [y1, b[1] + e, b[2] + e, b[3]]]), { seg: 18 }); });
    const visor = (k, len, y, drop) => G(`hVi|${k}`, () => { const r = at(CAP[k], y), pos = [], idx = [], n = 10; for (let i = 0; i <= n; i++) { const t = Math.PI * (0.13 + 0.74 * i / n), c = Math.cos(t), s = Math.sin(t), q = Math.pow(Math.sin(Math.PI * i / n), 0.6); for (const [e, h] of [[0, 0.004], [1, 0.004], [1, -0.003], [0, -0.003]]) pos.push(c * (r[1] + 0.001 + e * len * q * 0.3), y + h - e * drop * q, r[3] + s * (r[2] + 0.001) + e * len * q); } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4, c = a + 4, d = b + 4; idx.push(a, b, c, b, d, c); } return geo(pos, idx); });
    const brim = (k, wd) => G(`hBr|${k}|${wd}`, () => { const r = at(CAP[k], 0.066), z = r[3]; return tube(V([[0.06, r[1] - 0.004, r[2] - 0.004, z], [0.062, r[1] + wd * 0.6, r[2] + wd * 0.6, z], [0.068, r[1] + wd, r[2] + wd, z], [0.073, r[1] + wd, r[2] + wd, z], [0.069, r[1] + wd * 0.6, r[2] + wd * 0.6, z], [0.072, r[1] - 0.004, r[2] - 0.004, z]]), { seg: 22 }); });
    const muff = () => G('hMu', () => tube(V([[0.505, 0.075, 0.074, -0.004], [0.515, 0.095, 0.096, 0], [0.545, 0.094, 0.097, 0.002], [0.575, 0.08, 0.085, 0.004], [0.582, 0.062, 0.067, 0.004]]), { seg: 16, f: (j) => 1 + Math.sin(j * 2.1) * 0.02 }));

    // 1人ぶんを組み立てる。M(形, 色, x, y, z, 親) は person の部品を置く関数
    const build = (o) => {
      const { M, P, role, body, limbs, skin, hairM, mat, cloth, opt } = o, sx = P.skirt ? 'f' : 'm', sit = !!opt.sit;
      const jk = P.coat ? 'c' : !P.bare && (role === 'salary' ? P.shirt : role === 'gakuran' || role === 'staff') ? 'j' : 'b';
      const SHT = P.bare ? ['salary', 'gakuran', 'staff'].includes(role) : role === 'salary' && !P.shirt && !P.coat, legM = cloth(P.leg || P.top), tM = cloth(P.top), tk = P.tights ? mat(P.tights) : P.skirt && role === 'ol' ? mat('#c99f82') : skin, pump = P.skirt && role !== 'sailor';
      const sk = pump ? 'pumps' : 'shoe', shM = mat(P.shoe), soM = mat(role === 'casual' ? '#d8d2c2' : '#17120e');
      for (const s of [-1, 1]) {
        const hip = new T.Group(); hip.position.set(s * (P.skirt ? 0.072 : 0.084), 0.86, 0); body.add(hip); limbs[s < 0 ? 'hl' : 'hr'] = hip;
        if (sit) {
          M(legSit(!!P.skirt), P.skirt ? tk : legM, 0, 0, 0, hip);
          if (role === 'sailor') M(G('hSc', () => tube([[-0.485, 0.43, 0.0325, 0.0385], [-0.34, 0.424, 0.0395, 0.0465], [-0.2, 0.422, 0.0505, 0.0575], [-0.1, 0.433, 0.049, 0.053]], { seg: 12 })), mat('#1a1a1a'), 0, 0, 0, hip);
          M(shoe(sk), shM, 0, -0.485, 0.44, hip); M(sole(sk), soM, 0, -0.487, 0.44, hip); hip.rotation.y = s * 0.05; continue;
        }
        if (P.skirt) { M(legS(-0.2), tk, 0, 0, 0, hip); if (role === 'sailor') M(legS(-0.44), mat('#1a1a1a'), 0, 0, 0, hip); } else M(legP(), legM, 0, 0, 0, hip);
        M(shoe(sk), shM, 0, -0.83, 0, hip); M(sole(sk), soM, 0, -0.832, 0, hip); hip.rotation.y = s * (P.skirt ? 0.06 : 0.14);
      }
      if (P.skirt) { if (sit) M(skirtSit(), cloth(P.skirt), 0, 0.875, 0.0); else if (!P.coat) M(skirt(role === 'sailor' ? 'pleat' : 'flare'), cloth(P.skirt), 0, 0.92, 0); } else if (!sit) M(pelvis(), legM, 0, 0.94, 0); else M(pelSit(), legM, 0, 0.87, 0);
      if (P.coat && sit) M(coatSit(), tM, 0, 0.88, 0);
      const torsoG = new T.Group(); torsoG.position.y = sit ? 0.895 : 0.98; /* 座った人の座高を90cmほどに（前は1mをこえ、背もたれから肩ごと出た） */ torsoG.rotation.x = P.bend || 0; body.add(torsoG);
      const A = (g, m) => M(g, m, 0, 0, 0, torsoG), S = (key, y0, y1, x0, x1, a, b, off, back, nx) => strip(key, sx, jk, sit, y0, y1, x0, x1, a, b, off, back, nx);
      A(torso(sx, jk, sit), tM);
      // 前の開き・えり・前立て。色は上着より少し暗い線で
      const dk = (c, k) => { const q = new T.Color(c); q.multiplyScalar(k); return mat(`#${q.getHexString()}`); }, line = dk(P.top, 0.62), lp = dk(P.top, 0.86), bt = -0.02;
      if (P.collar) { // セーラー服：うしろの四角いえり、前のV、白い線、赤い布
        const cM = cloth(P.collar), wM = mat('#e9e9e6'); A(vee(sx, jk, sit, 0.33, 0.045), mat('#e9e9e6'));
        for (const s of [-1, 1]) { A(lapel(sx, jk, sit, 0.29, 0.04, s), cM); A(S(`sw${s}`, 0.31, 0.47, s * 0.04, s * 0.088, 0.0022, 0.0022, 0.0145), wM); A(S(`sc${s}`, 0.17, 0.3, s * 0.036, s * 0.004, 0.017, 0.007, 0.0165), mat(P.scarf)); }
        A(S('sk', 0.275, 0.318, 0, 0, 0.012, 0.015, 0.0215), mat(P.scarf));
        A(S('sb', 0.33, 0.505, 0, 0, 0.128, 0.085, 0.006, true, 8), cM); A(S('sbw', 0.342, 0.347, 0, 0, 0.12, 0.12, 0.009, true, 8), wM);
      } else if (P.shirt) {
        const y0 = P.coat ? 0.36 : 0.23; A(vee(sx, jk, sit, y0, 0.046), mat(P.shirt)); for (const s of [-1, 1]) A(lapel(sx, jk, sit, y0, 0.042, s), lp); A(colR(0.016), mat(P.shirt));
        if (P.tie) { A(S('ti', y0 + 0.01, 0.485, 0, 0, P.coat ? 0.013 : 0.022, 0.012, 0.0115), mat(P.tie)); A(S('tk', 0.483, 0.512, 0, 0, 0.013, 0.017, 0.0165), mat(P.tie)); }
        A(S(`fr${y0}`, sit ? bt : jk === 'c' ? -0.45 : bt - 0.13, y0 + 0.004, 0.004, 0.004, 0.0018, 0.0018, 0.003), line); for (let i = 0; i < 2; i++) M(G('hBt', () => btn(0.0085)), dk(P.top, 0.45), 0.004, y0 - 0.04 - i * 0.1, zAt(prof(sx, jk, sit), 0, y0 - 0.04 - i * 0.1, PT) + 0.003, torsoG);
      } else {
        if (P.buttons) { A(colR(0.026), tM); } else if (!P.muff) { A(colR(role === 'casual' ? 0.004 : 0.014), role === 'casual' ? lp : tM); if (role !== 'casual' && !P.coat) for (const s of [-1, 1]) A(S(`cl${s}`, 0.468, 0.518, s * 0.044, s * 0.022, 0.022, 0.018, 0.008), lp); }
        if (role !== 'casual') A(S('fl', jk === 'c' && !sit ? -0.45 : sit || jk === 'b' ? bt : bt - 0.13, 0.505, 0, 0, P.bare || role === 'ol' ? 0.012 : 0.0018, P.bare || role === 'ol' ? 0.012 : 0.0018, 0.003), P.bare || role === 'ol' ? lp : line);
        if (role === 'worker' || (P.bare && !P.skirt)) A(S('pk', 0.265, 0.345, 0.088, 0.088, 0.036, 0.036, 0.0035), lp);
        if (role === 'elderW' || role === 'ol' || role === 'elder' || P.bare) for (let i = 0; i < 4; i++) M(G('hBt2', () => btn(0.0062)), mat(role === 'ol' || P.bare ? '#d9d4c8' : '#3a2c22'), 0, 0.09 + i * 0.105, zAt(prof(sx, jk, sit), 0, 0.09 + i * 0.105, PT) + 0.004, torsoG);
      }
      if (P.buttons) for (let i = 0; i < 5; i++) M(G('hBg', () => btn(0.0105)), mat('#c8a040'), 0, 0.06 + i * 0.1, zAt(prof(sx, jk, sit), 0, 0.06 + i * 0.1, PT) + 0.004, torsoG);
      if (jk === 'b' && !P.skirt && !P.coat) A(G(`hHm|${sx}`, () => { const r = BODY[sx][0]; return tube(V([[-0.045, r[1] * 1.0, r[2] * 1.0], [-0.04, r[1] * 1.045, r[2] * 1.05], [-0.005, r[1] * 1.03, r[2] * 1.035], [0.0, r[1] * 0.97, r[2] * 0.97]]), { seg: 18, p: PT }); }), SHT ? mat('#2a2018') : lp); // すその折り返し。ワイシャツの人は革のベルト
      if (P.muff) { A(muff(), cloth(P.muff)); A(S('mf', 0.3, 0.52, 0.05, 0.035, 0.03, 0.03, 0.022), cloth(P.muff)); A(S('mf2', 0.36, 0.52, 0.022, 0.012, 0.028, 0.028, 0.016), dk(P.muff, 0.8)); }
      for (const s of [-1, 1]) {
        const sh = new T.Group(), fo = new T.Group(); sh.position.set(s * (sx === 'f' ? 0.148 : 0.173) * (P.coat ? 1.05 : 1), 0.428, -0.004); torsoG.add(sh); fo.position.y = -0.3; sh.add(fo); const wd = P.coat ? 1.12 : jk === 'j' ? 1.05 : 1;
        M(sleeve(sx, !!P.bare, s), tM, 0, 0, 0, sh).scale.set(wd, 1, wd); if (P.bare) M(armUp(sx), skin, 0, 0, 0, sh); M(fore(sx, !!P.bare), P.bare ? skin : tM, 0, 0, 0, fo).scale.set(wd, 1, wd);
        if (P.shirt && !P.bare) M(cuff(), mat(P.shirt), 0, 0, 0, fo); const h = M(hand(s), skin, 0, 0, 0, fo); if (sx === 'f') h.scale.set(0.9, 1, 0.88); if (sit && !P.paper) h.rotation.y = -s * 1.25; // 座った手はひざに伏せる
        sh.rotation.z = s * 0.085; fo.rotation.x = -0.16; fo.rotation.z = -s * 0.05; limbs[s < 0 ? 'sl' : 'sr'] = sh; limbs[s < 0 ? 'fl' : 'fr'] = fo;
      }
      A(neck(sx), skin);
      const hd = new T.Group(); hd.position.set(0, 0.693, 0.004); hd.scale.setScalar(1.05); limbs.amp = P.skirt || P.coat ? 0.34 : 0.5; torsoG.add(hd); const H = (g, m) => M(g, m, 0, 0, 0, hd);
      H(head(), skin); H(nose(), skin); const sc = `#${skin.color.getHexString()}`;
      for (const s of [-1, 1]) { const e = M(ear(), skin, s * 0.08, -0.012, -0.006, hd); e.rotation.y = s * 0.35; H(eye(s), mat('#d9d2c6')); H(iris(s), mat('#1a120d')); H(lid(s), mat('#1c1511')); H(brow(s), P.gray ? mat('#6a645c') : hairM); }
      H(mouth(), dk(sc, 0.52)); H(lip(), P.skirt && role !== 'sailor' ? mat('#a8564c') : dk(sc, 0.84));
      const cp = P.cap, hk = P.gray ? (P.skirt ? (cp ? 'under' : 'perm') : cp || Math.random() < 0.6 ? 'short' : 'bald') : P.skirt ? (P.longHair ? 'long' : 'bob') : cp || role === 'gakuran' ? 'crop' : 'short'; H(hair(hk), hairM);
      if (cp === 'staff') { H(cap('staff'), mat(P.capW ? '#eeeee8' : '#1b2a44')); H(band('staff', 0.066, 0.1, 0.0015), mat(P.capW ? '#1b2a44' : '#0f1828')); H(visor('staff', 0.055, 0.068, 0.024), mat('#0c0c0c')); M(G('hBd', () => new T.BoxGeometry(0.03, 0.03, 0.006)), mat('#d4a640'), 0, 0.106, 0.115, hd); }
      if (cp === 'gakusei') { H(cap('gaku'), mat('#101012')); H(band('gaku', 0.066, 0.094, 0.0015), mat('#050505')); H(visor('gaku', 0.05, 0.068, 0.022), mat('#0a0a0a')); M(G('hBd2', () => new T.BoxGeometry(0.022, 0.022, 0.006)), mat('#b8963e'), 0, 0.106, 0.116, hd); }
      if (cp === 'work') { H(cap('work'), mat('#4a5a3a')); H(visor('work', 0.062, 0.064, 0.018), mat('#3a4a2a')); }
      if (cp === 'knit') { const c = P.gray ? '#5a4a44' : '#7a3a34'; H(cap('knit'), mat(c)); H(band('knit', 0.042, 0.084, 0.004), dk(c, 0.85)); }
      if (cp === 'straw' || cp === 'hat') { const c = cp === 'straw' ? '#d8c48c' : '#5a5040'; for (const q of [H(cap('hat'), mat(c)), H(brim('hat', cp === 'straw' ? 0.07 : 0.05), mat(c)), H(band('hat', 0.076, 0.104, 0.0015), mat(cp === 'straw' ? '#2a2620' : '#2f2820'))]) { q.position.set(0, -0.012, -0.002); q.rotation.x = 0.07; } // 少し前へ深くかぶる
        }
      return { torso: torsoG, head: hd };
    };
    return { build };
  };
})();
