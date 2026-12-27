// v15.78f227 中くらいの駅のホームの上屋（三角の屋根・白い板のはし・波板のふち）と、駅員が線路をわたる板
// 手本：Wikimedia Commons の1981年の今治駅の写真2枚（DF50 Diesel locomotive at Imabari Station）。形・ならびだけで、写真そのものは使わない。色は白黒写真なので作ったもの
window.__SW_UWAYA = (K) => {
  const { T, box, mat, canvasTex, sign, cache, FONT } = K;
  const geo = (k, f) => cache[k] || (cache[k] = f());
  const RISE = 0.78, EV = 3.32; // 棟の高さと軒の高さ
  // 屋根の板を、棟から左右へ下がる2枚に。pieces＝[x0,x1,z0,z1]（階段の口をよけた形）
  const roof = (scene, p, pieces, roofM, underM, snow) => { const zc = (p.z0 + p.z1) / 2, H = (p.z1 - p.z0) / 2 - 0.3, an = Math.atan2(RISE, H), yAt = (z) => EV + RISE * (1 - Math.abs(z - zc) / H);
    const slope = (a, b, z0, z1, th, dy, m) => { const zm = (z0 + z1) / 2, s = Math.sign(zm - zc), o = box(scene, b - a, th, (z1 - z0) / Math.cos(an), (a + b) / 2, 0, zm, m); o.position.y = yAt(zm) + dy; o.rotation.x = s * an; return o; };
    const parts = []; for (const [a, b, c, d] of pieces) { if (b - a < 0.05 || d - c < 0.05) continue; if (c < zc - 0.01 && d > zc + 0.01) parts.push([a, b, c, zc], [a, b, zc, d]); else parts.push([a, b, c, d]); }
    for (const [a, b, c, d] of parts) { slope(a, b, c, d, 0.05, 0.03, roofM); slope(a + 0.04, b - 0.04, c, d, 0.02, -0.02, underM); if (snow) { const sM = mat('#e6ebf2'); slope(a - 0.09, b + 0.09, c, d, 0.17, 0.14, sM); if (Math.abs(c - zc) < 0.02) for (const s of [-1, 1]) { const o = box(scene, b - a + 0.18, 0.12, 0.3, (a + b) / 2, 0, zc + s * 0.12, sM); o.position.y = EV + RISE + 0.13; o.rotation.x = s * an * 0.5; } }
      const n = Math.max(1, Math.round((d - c) / 0.8)); for (let k = 0; k <= n; k++) { const z = c + 0.08 + (d - c - 0.16) * k / n; box(scene, b - a - 0.12, 0.08, 0.07, (a + b) / 2, yAt(z) - 0.13, z, mat('#7d776a', 'wood')); } // もや（長さの向きの細い桁）
      for (const [z, s] of [[c, -1], [d, 1]]) if (Math.abs(Math.abs(z - zc) - H) < 0.02) scallop(scene, a, b, z + s * 0.012, yAt(z) + 0.012); }
    return yAt; };
  // 軒のふち：波板の切り口（丸い歯がならぶ）
  const scallop = (scene, a, b, z, y) => { const m = geo('uw|scM', () => { const t = canvasTex(64, 32, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#8f8d84'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); for (let i = 32; i >= 0; i--) g.lineTo(w * i / 32, h * (0.62 - 0.34 * Math.cos(i / 32 * Math.PI * 2))); g.fill(); }); t.wrapS = T.RepeatWrapping; return new T.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.9 }); });
    const L = b - a, q = new T.PlaneGeometry(L, 0.1), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * L / 0.24); const o = new T.Mesh(q, m); o.position.set((a + b) / 2, y - 0.045, z); scene.add(o); };
  // 柱の上の小屋組：横のはりはもとのまま、その上に束と、斜めの垂木
  const truss = (scene, p, x) => { const zc = (p.z0 + p.z1) / 2, H = (p.z1 - p.z0) / 2 - 0.3, an = Math.atan2(RISE, H), m = mat('#6f6657', 'wood'); box(scene, 0.17, RISE + 0.02, 0.17, x, EV - 0.14, zc, m); for (const s of [-1, 1]) { const o = box(scene, 0.1, 0.13, H / Math.cos(an) - 0.1, x, 0, zc + s * H / 2, m); o.position.y = EV + RISE / 2 - 0.2; o.rotation.x = s * an; const q = box(scene, 0.08, 0.08, 1.05, x, 0, zc + s * 0.62, m); q.position.y = EV + 0.2; q.rotation.x = -s * 0.42; } };
  // 屋根のはし：白くぬった板を縦にならべる
  const gable = (scene, p, x, e) => { const zc = (p.z0 + p.z1) / 2, H = (p.z1 - p.z0) / 2 - 0.3, w = 0.21, n = Math.round(2 * H / w), an = Math.atan2(RISE, H), C = ['#f2efe4', '#e7e3d6', '#f6f3e9', '#dfdacb'];
    for (let i = 0; i < n; i++) { const z = zc - H + (i + 0.5) * 2 * H / n, y1 = EV + RISE * (1 - Math.abs(z - zc) / H) - 0.02, y0 = 2.92; box(scene, 0.035, y1 - y0, 2 * H / n - 0.012, x + e * 0.02, y0, z, mat(C[(i * 7 + 3) % 4])); }
    box(scene, 0.03, 0.5, 2 * H - 0.03, x, 2.95, zc, mat('#4d483f')); // 板のすき間の奥
    for (const s of [-1, 1]) { const o = box(scene, 0.07, 0.15, H / Math.cos(an) + 0.04, x + e * 0.05, 0, zc + s * H / 2, mat('#c4bfb0', 'wood')); o.position.y = EV + RISE / 2 - 0.02; o.rotation.x = s * an; } };
  // 柱の下のほうの白いペンキと、コンクリートの根もと
  const foot = (scene, x, z) => { box(scene, 0.19, 1.3, 0.19, x, 0.1, z, mat('#d8d4c7', 'wood')); box(scene, 0.32, 0.11, 0.32, x, 0, z, mat('#a39e92', 'concrete')); };
  // つり下げの駅名（線路の向きに見える）
  const nameHang = (scene, t0, x, z, yTop) => { const tx = Array.isArray(t0) ? t0 : [t0, t0]; box(scene, 0.05, 0.86, 1.08, x, 2.0, z, mat('#e9e6da')); for (const e of [-1, 1]) { sign(scene, tx[e > 0 ? 0 : 1], 1.05, 0.84, x + e * 0.028, 2.43, z, e * Math.PI / 2); box(scene, 0.03, yTop - 2.84, 0.03, x, 2.84, z + e * 0.4, mat('#3a3a38')); } };
  // 指さしの絵と「ヨシ」
  const yoshi = () => geo('uw|yoshi', () => canvasTex(384, 144, (g, w, h) => { g.fillStyle = '#e6e2d4'; g.fillRect(0, 0, w, h); const hand = () => { g.fillStyle = '#23211f'; g.fillRect(6, 42, 22, 56); g.fillStyle = '#e6e2d4'; g.strokeStyle = '#23211f'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(30, 46); g.lineTo(56, 40); g.lineTo(72, 22); g.lineTo(82, 28); g.lineTo(76, 44); g.lineTo(124, 46); g.lineTo(124, 60); g.lineTo(84, 62); g.lineTo(84, 98); g.lineTo(30, 94); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 4; for (const y of [73, 85]) { g.beginPath(); g.moveTo(62, y); g.lineTo(84, y); g.stroke(); } };
    hand(); g.save(); g.translate(w, 0); g.scale(-1, 1); hand(); g.restore(); g.fillStyle = '#23211f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 60px ${FONT}`; g.fillText('ヨ', w / 2, 38); g.fillText('シ', w / 2, 104); g.fillStyle = 'rgba(90,70,40,.16)'; for (let i = 0; i < 40; i++) g.fillRect((i * 71.3) % w, (i * 37.7) % h, 4 + (i * 13) % 40, 2); }));
  // 駅員が線路をわたる板：レールの間のコンクリートの板、ホームのふちの踏み段としま、左右を見る注意、ひし形の標
  const cross = (scene, pa, pb, tracks, x, snow) => { const z0 = pa.z1, z1 = pb.z0, cM = mat('#a8a397', 'concrete'), W = 1.25, top = -0.89, cuts = []; for (const t of tracks) for (const e of [-1, 1]) cuts.push(t.zc + e * 0.565); cuts.sort((a, b) => a - b);
    let z = z0 + 0.14; for (const c of [...cuts, z1 - 0.14 + 0.07]) { const a = z, b = c - 0.07; if (b - a > 0.12) { const n = Math.max(1, Math.round((b - a) / 1.0)); if (!snow) for (let i = 0; i < n; i++) box(scene, W, 0.12, (b - a) / n - 0.03, x, top - 0.12, a + (b - a) * (i + 0.5) / n, cM); } z = c + 0.07; }
    for (const [e, s] of [[z0, 1], [z1, -1]]) { box(scene, 0.95, 0.72, 0.03, x, -0.86, e + s * 0.012, mat('#5a564d', 'concrete')); for (const y of [-0.66, -0.36]) box(scene, 0.95, 0.07, 0.09, x, y, e + s * 0.055, cM); // 踏み段
      if (!snow) for (let i = 0; i < 12; i++) { const m = mat(i % 2 ? '#262523' : '#cfae3a'), X = x - 0.83 + i * 0.15; box(scene, 0.15, 0.012, 0.42, X, 0.004, e - s * 0.1, m); box(scene, 0.15, 0.125, 0.015, X, -0.115, e + s * 0.128, m); }
      const q = sign(scene, yoshi(), 0.92, 0.345, x + 1.25, -0.42, e + s * 0.03, s > 0 ? 0 : Math.PI); void q; }
    const zm = tracks.length > 1 ? (tracks[0].zc + tracks[1].zc) / 2 : (z0 + z1) / 2, wM = mat('#e4e1d5'); if (tracks.length > 1) { box(scene, 0.075, 0.82, 0.075, x + 2.4, -1.0, zm, wM); const d = box(scene, 0.03, 0.24, 0.24, x + 2.4, 0, zm, mat('#d2b23c')); d.position.y = -0.1; d.rotation.x = Math.PI / 4; const d2 = box(scene, 0.024, 0.29, 0.29, x + 2.4, 0, zm, mat('#262523')); d2.position.y = -0.1; d2.rotation.x = Math.PI / 4; } };
  // 軒の雨どいと、柱をつたう縦どい
  const gutter = (scene, p, a, b, posts) => { const m = mat('#77756c'), zc = (p.z0 + p.z1) / 2; for (const s of [-1, 1]) { const z = s < 0 ? p.z0 + 0.3 : p.z1 - 0.3; for (let x = a + 0.1; x < b - 0.1; x += 12) { const e = Math.min(b - 0.1, x + 12); box(scene, e - x, 0.075, 0.09, (x + e) / 2, EV - 0.085, z - s * 0.075, m); } }
    for (const x of posts) { box(scene, 0.06, 3.1, 0.06, x + 0.13, 0.1, zc + 0.13, m); const L = zc - p.z0 - 0.5, o = box(scene, 0.05, 0.05, L, x + 0.13, 0, zc + 0.13 + L / 2, m); o.position.y = 3.2; } };
  // 跨線橋の横の、白い斜めの骨組み（線路の上の所だけ）
  const lattice = (scene, x, y0, z0, z1) => { const m = mat('#e3e0d6'), h = 1.5, n = Math.max(2, Math.round((z1 - z0) / 1.6)), d = (z1 - z0) / n; for (const y of [y0, y0 + h]) box(scene, 0.09, 0.09, z1 - z0, x, y, (z0 + z1) / 2, m); for (let i = 0; i <= n; i++) box(scene, 0.08, h, 0.08, x, y0, z0 + i * d, m); for (let i = 0; i < n; i++) { const o = box(scene, 0.06, 0.07, Math.hypot(d, h), x, 0, z0 + (i + 0.5) * d, m); o.position.y = y0 + h / 2; o.rotation.x = (i % 2 ? 1 : -1) * Math.atan2(h, d); } };
  // 跨線橋の横の「安全第一」
  const anzen = (scene, x, y, z, ry) => { const tex = geo('uw|anzen', () => canvasTex(768, 128, (g, w, h) => { g.fillStyle = '#ece9dd'; g.fillRect(0, 0, w, h); g.fillStyle = '#23302a'; g.font = `900 92px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; ['安', '全', '', '第', '一'].forEach((c, i) => { const X = w * (i + 0.5) / 5; if (c) g.fillText(c, X, h / 2 + 4); else { g.fillStyle = '#2c7a45'; g.fillRect(X - 14, 20, 28, 88); g.fillRect(X - 44, 50, 88, 28); g.fillStyle = '#23302a'; } }); g.strokeStyle = 'rgba(60,54,44,.5)'; g.lineWidth = 3; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(w * i / 5, 0); g.lineTo(w * i / 5, h); g.stroke(); } g.fillStyle = 'rgba(96,74,44,.12)'; for (let i = 0; i < 60; i++) g.fillRect((i * 97.3) % w, (i * 41.7) % 60, 3, 12 + (i * 17) % 60); })); sign(scene, tex, 5.7, 0.95, x, y, z, ry); };
  return { roof, truss, gable, foot, nameHang, cross, anzen, gutter, lattice };
};
