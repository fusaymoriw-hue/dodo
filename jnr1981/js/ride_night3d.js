'use strict';
// 車窓で夜に着く駅の明かり（v15.78f185）
//   手本：1985年の長岡駅の夜のホーム（夜行「天の川」の写真）。屋根のふちに蛍光灯が長くならび、
//   ホームの上・屋根のうら・柱が明るく、屋根の外はすぐ暗くなる。
//   蛍光灯の並び（lines）から、頂点ごとに届く明るさを計算して、その駅の物だけ明るい材料に置きかえる。
window.__SW_NIGHT = (K) => {
  const { T, cache } = K, STEP = 1.5, REACH = 11, R2 = REACH * REACH;
  // 待合室の明かりがもれる窓：上のほうが明るく、下は暗い。片がわに寄せたカーテンと、張り紙の影
  const winMat = () => cache.stWinN || (cache.stWinN = (() => { const t = K.canvasTex(128, 192, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#e6e2c8'); l.addColorStop(0.35, '#c4bb98'); l.addColorStop(1, '#6f664e'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,245,.75)'; g.fillRect(w * 0.2, h * 0.1, w * 0.5, 5); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? 'rgba(120,96,62,.30)' : 'rgba(96,78,52,.38)'; g.fillRect(i * 6, 0, 6, h); } g.fillStyle = 'rgba(70,60,46,.35)'; g.fillRect(w * 0.62, h * 0.38, w * 0.2, h * 0.2); g.fillRect(0, h * 0.8, w, h * 0.2); }); t.repeat.set(0.9, 0.78); return new T.MeshBasicMaterial({ map: t }); })());
  // 灯具のまわりの光のにじみ
  const halo = (g, x, y, z, s, V) => { const m = cache.nHalo || (cache.nHalo = new T.MeshBasicMaterial({ map: K.canvasTex(64, 64, (c, w) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(235,242,255,.55)'); r.addColorStop(0.3, 'rgba(225,235,255,.16)'); r.addColorStop(1, 'rgba(225,235,255,0)'); c.fillStyle = r; c.fillRect(0, 0, w, w); }), transparent: true, blending: T.AdditiveBlending || 2, depthWrite: false, fog: false })), q = new T.Mesh(new T.PlaneGeometry(s, s), m); q.position.set(x, y, z); if (V > 0) q.rotation.y = Math.PI; q.userData.keep = true; g.add(q); };
  // 照らされた時の材料：もとの絵と色を引きつぎ、明るさは頂点の色で持つ
  const litMat = (m) => { const k = `nlit|${m.uuid}`; return cache[k] || (cache[k] = new T.MeshBasicMaterial({ map: m.map || null, vertexColors: true, side: m.side })); };
  // 蛍光灯の列を点の並びにする。{x0, x1, y, z, p=強さ(1mあたり)}
  const points = (lines) => { const P = []; for (const l of lines) { const n = Math.max(1, Math.round((l.x1 - l.x0) / STEP)), w = (l.x1 - l.x0 || 1) / n * l.p; for (let i = 0; i < n; i++) P.push([l.x0 + (l.x1 - l.x0) * (i + 0.5) / n, l.y, l.z, w]); } return P.sort((a, b) => a[0] - b[0]); };
  const glow = (P, x, y, z, nx, ny, nz) => { let e = 0, i = 0, j = P.length; while (i < j) { const k = (i + j) >> 1; if (P[k][0] < x - REACH) i = k + 1; else j = k; } for (; i < P.length; i++) { const q = P[i], dx = q[0] - x; if (dx > REACH) break; const dy = q[1] - y, dz = q[2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > R2) continue; const d = Math.sqrt(d2) || 1, c = (dx * nx + dy * ny + dz * nz) / d; e += q[3] * (Math.max(0, c) * 0.85 + (y < q[1] + 0.22 ? 0.15 : 0)) / (d2 + 0.35) * Math.max(0, 1 - d / REACH); } return e / (1 + e * 0.22); }; // 明るすぎる所はおさえる
  // root の下の物を照らす。inv＝駅の座標へもどす行列、zone＝{x0,x1,y0,y1,z0,z1}（駅の座標）
  const light = (root, inv, lines, zone, amb) => {
    const P = points(lines), M = new T.Matrix4(), N = new T.Matrix3(), v = new T.Vector3(), n = new T.Vector3(), F = ['r', 'g', 'b'], W = new T.Color('#fffef2');
    for (const o of root.children.slice()) {
      const m = o.material; if (!o.isMesh || Array.isArray(m) || !m.isMeshStandardMaterial || m.transparent || o.userData.keep || (m.emissiveMap && m.emissiveIntensity > 0.1) || (m.userData && m.userData.win)) continue;
      const g = o.geometry, A = g.attributes, I = g.index; if (!A.position || !A.normal || !A.uv || !I || (m.vertexColors && !A.color && !o.userData.col)) continue;
      o.updateMatrix(); M.multiplyMatrices(inv, o.matrix); N.getNormalMatrix(M); const cnt = A.position.count, S = new Uint8Array(cnt), pos = new Float32Array(cnt * 3);
      for (let i = 0; i < cnt; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(M); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; S[i] = v.x > zone.x0 && v.x < zone.x1 && v.y > zone.y0 && v.y < zone.y1 && v.z > zone.z0 && v.z < zone.z1 ? 1 : 0; }
      const X = [], Y = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), d = I.getX(i + 2); (S[a] && S[b] && S[d] ? X : Y).push(a, b, d); }
      if (!X.length) continue;
      // 照らす面：長い面は細かく割って、明かりのむらが出るようにする
      const own = m.vertexColors && !A.color ? new T.Color(o.userData.col) : null, V = [], XI = [], map = new Map(), half = new Map();
      const put = (i) => { let k = map.get(i); if (k !== undefined) return k; n.fromBufferAttribute(A.normal, i).applyMatrix3(N).normalize(); const u = A.color && m.vertexColors ? [A.color.getX(i), A.color.getY(i), A.color.getZ(i)] : own ? [own.r, own.g, own.b] : [1, 1, 1]; k = V.length; V.push([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], n.x, n.y, n.z, A.uv.getX(i), A.uv.getY(i), A.position.getX(i), A.position.getY(i), A.position.getZ(i), A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i), ...u]); map.set(i, k); return k; };
      const mid = (a, b) => { const h = a < b ? a * 1e6 + b : b * 1e6 + a; let k = half.get(h); if (k === undefined) { k = V.length; V.push(V[a].map((q, i) => (q + V[b][i]) / 2)); half.set(h, k); } return k; };
      const len2 = (a, b) => { const p = V[a], q = V[b]; return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; };
      const cut = (a, b, d, dep) => { const p = len2(a, b), q = len2(b, d), r = len2(d, a), L = Math.max(p, q, r); if (L < 11 || dep > 9) { XI.push(a, b, d); return; } if (L === p) { const e = mid(a, b); cut(a, e, d, dep + 1); cut(e, b, d, dep + 1); } else if (L === q) { const e = mid(b, d); cut(a, b, e, dep + 1); cut(a, e, d, dep + 1); } else { const e = mid(d, a); cut(a, b, e, dep + 1); cut(e, b, d, dep + 1); } };
      for (let i = 0; i < X.length; i += 3) cut(put(X[i]), put(X[i + 1]), put(X[i + 2]), 0);
      const nv = V.length, bp = new Float32Array(nv * 3), bn = new Float32Array(nv * 3), bu = new Float32Array(nv * 2), bc = new Float32Array(nv * 3);
      V.forEach((q, i) => { const e = glow(P, q[0], q[1], q[2], q[3], q[4], q[5]); bu[i * 2] = q[6]; bu[i * 2 + 1] = q[7]; for (let k = 0; k < 3; k++) { bp[i * 3 + k] = q[8 + k]; bn[i * 3 + k] = q[11 + k]; bc[i * 3 + k] = m.color[F[k]] * q[14 + k] * (e * W[F[k]] + amb[k]); } });
      const mk = (h, q) => { const r = new T.Mesh(h, q); r.matrixAutoUpdate = o.matrixAutoUpdate; r.position.copy(o.position); r.quaternion.copy(o.quaternion); r.scale.copy(o.scale); r.matrix.copy(o.matrix); r.userData = Object.assign({}, o.userData); r.castShadow = o.castShadow; r.receiveShadow = o.receiveShadow; r.name = o.name; h.computeBoundingSphere(); root.add(r); };
      { const h = new T.BufferGeometry(); h.setAttribute('position', new T.BufferAttribute(bp, 3)); h.setAttribute('normal', new T.BufferAttribute(bn, 3)); h.setAttribute('uv', new T.BufferAttribute(bu, 2)); h.setAttribute('color', new T.BufferAttribute(bc, 3)); h.setIndex(new T.BufferAttribute(new Uint32Array(XI), 1)); mk(h, litMat(m)); }
      if (Y.length) { const h = new T.BufferGeometry(); for (const k of Object.keys(A)) h.setAttribute(k, A[k]); h.setIndex(new T.BufferAttribute(new Uint32Array(Y), 1)); mk(h, m); }
      root.remove(o);
    }
  };
  // ---- 駅を歩く時の夜のホーム（v15.78f186）----
  // 昼と夜が動くので、届く明るさを頂点の値 nl に持たせ、夜の強さ uNL をかけて足す
  const uNL = cache.uNL || (cache.uNL = { value: 0 });
  const patched = (m, lv) => { const k = `nl2|${m.uuid}|${lv || ''}`; if (cache[k]) return cache[k]; const ud = m.userData; m.userData = {}; const c = m.clone(); m.userData = ud; c.userData = ud; const ob = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    c.onBeforeCompile = (sh, r) => { if (ob) ob.call(m, sh, r); sh.uniforms.uNL = uNL; if (!lv) { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float nl; varying float vNL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNL = nl;'); }
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uNL;${lv ? '' : ' varying float vNL;'}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${lv ? lv.toFixed(3) : 'vNL'} * uNL * vec3(1.0, 0.99, 0.91);`); };
    c.customProgramCacheKey = () => `${key}|nl${lv || ''}`; return (cache[k] = c); };
  // scene のじかの子のうち、zone にかかる物を照らす。skip＝ほかの所で明るさを変えている材料
  const dress = (scene, lines, zone, skip) => {
    const P = points(lines), Z = zone, v = new T.Vector3(), N = new T.Matrix3(); scene.updateMatrixWorld(true); let tris = 0;
    for (const o of scene.children) {
      const m = o.material; if (!o.isMesh || !o.visible || Array.isArray(m) || !m.isMeshStandardMaterial || (m.transparent && !m.polygonOffset) || skip.has(m)) continue;
      const g = o.geometry, A = g.attributes; if (!A.position || !A.normal) continue; if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox.clone().applyMatrix4(o.matrixWorld); if (bb.min.x > Z.x1 || bb.max.x < Z.x0 || bb.min.y > Z.y1 || bb.max.y < Z.y0 || bb.min.z > Z.z1 || bb.max.z < Z.z0) continue;
      const names = Object.keys(A), cnt = A.position.count, W = [], D = names.map((k) => { const a = A[k], n = a.itemSize, q = new Array(cnt * n); for (let i = 0; i < cnt; i++) for (let c = 0; c < n; c++) q[i * n + c] = a.getComponent ? a.getComponent(i, c) : a.array[i * n + c]; return q; });
      for (let i = 0; i < cnt; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(o.matrixWorld); W.push(v.x, v.y, v.z); }
      let nv = cnt; const half = new Map(), mid = (a, b) => { const h = a < b ? a * 4194304 + b : b * 4194304 + a; let k = half.get(h); if (k === undefined) { k = nv++; for (let j = 0; j < names.length; j++) { const n = A[names[j]].itemSize, q = D[j]; for (let c = 0; c < n; c++) q[k * n + c] = (q[a * n + c] + q[b * n + c]) / 2; } for (let c = 0; c < 3; c++) W[k * 3 + c] = (W[a * 3 + c] + W[b * 3 + c]) / 2; half.set(h, k); } return k; };
      const l2 = (a, b) => (W[a * 3] - W[b * 3]) ** 2 + (W[a * 3 + 1] - W[b * 3 + 1]) ** 2 + (W[a * 3 + 2] - W[b * 3 + 2]) ** 2, X = [];
      const out = (a, b, d) => { for (let c = 0; c < 3; c++) { const lo = [Z.x0, Z.y0, Z.z0][c], hi = [Z.x1, Z.y1, Z.z1][c], p = W[a * 3 + c], q = W[b * 3 + c], r = W[d * 3 + c]; if ((p < lo && q < lo && r < lo) || (p > hi && q > hi && r > hi)) return true; } return false; };
      let hit = false; const cut = (a, b, d, dep) => { const p = l2(a, b), q = l2(b, d), r = l2(d, a), L = Math.max(p, q, r); if (L < 13 || (L < 42 && (Math.min(p, q, r) < (W[a * 3 + 1] < 1 ? 0.12 : 0.0083) || Math.max(W[a * 3 + 1], W[b * 3 + 1], W[d * 3 + 1]) < -0.25)) || dep > 15 || out(a, b, d)) { if (!hit && !out(a, b, d)) hit = true; X.push(a, b, d); return; } if (L === p) { const e = mid(a, b); cut(a, e, d, dep + 1); cut(e, b, d, dep + 1); } else if (L === q) { const e = mid(b, d); cut(a, b, e, dep + 1); cut(a, e, d, dep + 1); } else { const e = mid(d, a); cut(a, b, e, dep + 1); cut(e, b, d, dep + 1); } };
      const I = g.index, ni = I ? I.count : cnt; const Nj = D[names.indexOf('normal')]; for (let i = 0; i + 2 < ni; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2, ny = Nj[a * 3 + 1], y = W[a * 3 + 1]; if ((ny < -0.7 && y < 1) || (ny > 0.7 && y > 3.24 && y < 4.4)) X.push(a, b, d); /* 床の裏と屋根の上は照らされない */ else cut(a, b, d, 0); }
      if (!hit) continue;
      // v15.78f270 となりの三角だけが割れた辺は、こちらも割る（辺の途中の点で小さなすき間が空き、壁や案内板に点線が出ていた）
      if (half.size) { const key = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a), S = X.splice(0); let lim = S.length * 4 + 3000; while (S.length) { const d = S.pop(), b = S.pop(), a = S.pop(); let e; if (lim-- > 0) { if ((e = half.get(key(a, b))) !== undefined) { S.push(a, e, d, e, b, d); continue; } if ((e = half.get(key(b, d))) !== undefined) { S.push(a, b, e, a, e, d); continue; } if ((e = half.get(key(d, a))) !== undefined) { S.push(a, b, e, e, b, d); continue; } } X.push(a, b, d); } }
      const nl = new Float32Array(nv), Nn = D[names.indexOf('normal')]; N.getNormalMatrix(o.matrixWorld); let any = false;
      for (let i = 0; i < nv; i++) { const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2]; if (x < Z.x0 || x > Z.x1 || y < Z.y0 || y > Z.y1 || z < Z.z0 || z > Z.z1) continue; v.set(Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2]).applyMatrix3(N).normalize(); const e = glow(P, x, y, z, v.x, v.y, v.z); if (e > 0.004) { nl[i] = y < -0.4 ? e * 2 : e; any = true; } /* 線路の上はホームの照り返しも足す */ }
      if (!any) continue;
      const h = new T.BufferGeometry(); names.forEach((k, j) => h.setAttribute(k, new T.BufferAttribute(new Float32Array(D[j]), A[k].itemSize))); h.setAttribute('nl', new T.BufferAttribute(nl, 1)); h.setIndex(new T.BufferAttribute(new Uint32Array(X), 1)); h.boundingBox = g.boundingBox; h.computeBoundingSphere(); h.userData = g.userData && g.userData.cached ? {} : g.userData; if (g.parameters) h.parameters = g.parameters; o.geometry = h; o.material = patched(m); tris += X.length / 3;
    }
    return { P, tris };
  };
  // 人：立っている所の明るさで3段階
  const dressPerson = (grp, P) => { if (grp.userData.nl) return; grp.userData.nl = 1; const p = grp.position, e = Math.max(glow(P, p.x, p.y + 1.2, p.z, 0, 0.6, 0.8), glow(P, p.x, p.y + 1.2, p.z, 0, 0.6, -0.8)), lv = e > 0.36 ? 0.5 : e > 0.16 ? 0.34 : e > 0.05 ? 0.16 : 0; if (lv) grp.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.material.transparent) o.material = patched(o.material, lv); }); };
  // 1つにまとめた人だかり：頂点ごとに、半歩ごとの場所と体の向き（前後左右・上）で明るさを決める
  const dressCrowd = (grp, P) => { if (grp.userData.nl) return; grp.userData.nl = 1; grp.updateMatrixWorld(true); const v = new T.Vector3(), n = new T.Vector3(), M3 = new T.Matrix3(), C = new Map();
    grp.traverse((o) => { if (!o.isMesh || !o.material.isMeshStandardMaterial || o.material.transparent) return; const A = o.geometry.attributes, c = A.position.count, nl = new Float32Array(c); M3.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < c; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(A.normal, i).applyMatrix3(M3).normalize(); const a = Math.round(v.x * 2), b = Math.round(v.y * 2), d = Math.round(v.z * 2), s = Math.abs(n.y) > 0.7 ? (n.y > 0 ? 4 : 5) : Math.abs(n.x) > Math.abs(n.z) ? (n.x > 0 ? 0 : 1) : n.z > 0 ? 2 : 3, k = ((a + 2048) * 4096 + d + 2048) * 128 + (b + 8) * 8 + s; let e = C.get(k);
        if (e === undefined) { const D = [[0.75, 0], [-0.75, 0], [0, 0.75], [0, -0.75], [0, 0], [0, 0]][s]; e = Math.min(0.62, s === 5 ? 0.35 * glow(P, a / 2, b / 2, d / 2, 0, 1, 0) : glow(P, a / 2, b / 2, d / 2, D[0], s === 4 ? 1 : 0.66, D[1])); C.set(k, e); } nl[i] = e; }
      o.geometry.setAttribute('nl', new T.BufferAttribute(nl, 1)); o.material = patched(o.material); }); };
  return { light, winMat, halo, dress, dressPerson, dressCrowd, uNL };
};
