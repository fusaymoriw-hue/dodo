// v15.78f235 線路の向こうの柵ぞい：黒い板の柵と、ホームの方を向いた大きな広告の板の列
//   手本：1981年の今治駅の写真2枚（黒くぬった板をすきまなく立てた低い柵、そのうしろに並ぶ病院・外科・靴店・名所の絵の大きな板）。形とならびだけを手本にし、文字は業種だけで、実在の店の名は使わない。
//   今治のほかは、町の中の中くらいの駅の8割に置く。どの駅にどの板を置くかは作ったもの
window.__SW_SAKU = (K) => {
  const { T, canvasTex, mesher, rideMats, FONT } = K;
  const hs = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };
  // [並べ方, 地, 大きな字, 字, 小さな字, 帯や囲みの色]　並べ方 0＝左に小さな字・右に囲みの字、1＝大きな字と下の帯、2＝絵と字
  const D = [[0, '#ecebe2', '外科病院', '#1d1f22', '救急指定', '#1d1f22'], [1, '#eceadf', '内科 小児科', '#1d1f22', '駅前通り 徒歩三分', '#2a5f86'], [0, '#e9e8df', '産婦人科', '#1d1f22', '入院設備', '#a8322a'], [2, '#c9dbe2', '岬の灯台', '#22355a', '観光船のりば', 'light'],
    [1, '#e8e6da', '靴の専門店', '#a8322a', '学生靴 紳士靴', '#22262b'], [1, '#d9c25a', '学生服', '#1d1f22', '御入学の御用意に', '#7a2430'], [2, '#dfe3d2', '城下町', '#3b2f26', '名物 おみやげ', 'castle'], [0, '#ecebe2', '整形外科', '#1d1f22', '労災指定', '#1f5f4a'],
    [1, '#ebe6da', 'ふとん', '#a8322a', '製造直売 綿打直し', '#1f3f74'], [1, '#2f6a52', '相互銀行', '#f0eee2', '毎日のお積立', '#e9e6d8'], [2, '#e6dccb', '温泉郷', '#a8322a', '御一泊 御宴会', 'onsen'], [0, '#e8e9e4', '眼科', '#1d1f22', 'めがね処方', '#1f3f74'],
    [1, '#a8342b', '清酒', '#f4eeda', '郷土の銘酒', '#e6cf6a'], [1, '#e6e8e4', '自動車学校', '#1f3f74', '送迎バスあり', '#b3261c'], [1, '#ece8dc', 'タオル 呉服', '#7a2747', '御贈答品', '#7a2747'], [0, '#eceae0', '歯科', '#1d1f22', '駅前ビル二階', '#2a6a78']];
  const CO = 4, RO = 4, W = 480, H = 190; let M = null;
  const draw = (g) => D.forEach(([lay, bg, a, ac, b, bar], k) => { g.save(); g.translate((k % CO) * W, Math.floor(k / CO) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    const txt = (s, x, y, px, w, c, wt = 900) => { g.fillStyle = c; g.font = `${wt} ${px}px ${FONT}`; g.fillText(s, x, y, w); };
    if (lay === 0) { txt(b, 88, 66, 38, 140, bar === '#1d1f22' ? '#a8322a' : bar); g.fillStyle = '#4a4c4e'; g.fillRect(24, 100, 128, 3); txt('駅前', 88, 132, 40, 130, '#1d1f22'); g.fillStyle = bar; g.beginPath(); g.moveTo(236, 28); g.lineTo(404, 28); g.arc(400, 95, 67, -1.5708, 1.5708); g.lineTo(236, 162); g.arc(236, 95, 67, 1.5708, 4.7124); g.fill(); txt(a, 318, 98, a.length < 3 ? 100 : 68, 262, '#f2f0e6'); }
    else if (lay === 1) { txt(a, W / 2, 76, a.length < 4 ? 108 : 86, W - 44, ac); g.fillStyle = bar; g.fillRect(0, H - 54, W, 54); txt(b, W / 2, H - 25, 34, W - 60, /^#(e|f)/.test(bar) ? '#22262b' : '#f2f0e6'); }
    else { if (bar === 'light') { g.fillStyle = '#5f8ea6'; g.fillRect(0, 118, W, 72); g.fillStyle = '#6f7a58'; g.beginPath(); g.moveTo(0, 190); g.lineTo(0, 104); g.quadraticCurveTo(96, 84, 176, 150); g.lineTo(196, 190); g.fill(); g.fillStyle = '#f0eee4'; g.beginPath(); g.moveTo(66, 108); g.lineTo(74, 40); g.lineTo(102, 40); g.lineTo(112, 108); g.fill(); g.fillStyle = '#7d3a30'; g.fillRect(70, 32, 36, 8); g.fillRect(77, 14, 22, 18); }
      else if (bar === 'castle') { g.fillStyle = '#8a8676'; g.beginPath(); g.moveTo(20, 178); g.lineTo(44, 128); g.lineTo(156, 128); g.lineTo(180, 178); g.fill(); for (const [y, w] of [[128, 92], [92, 66], [60, 42]]) { g.fillStyle = '#efede2'; g.fillRect(100 - w / 2, y - 26, w, 26); g.fillStyle = '#4b5250'; g.beginPath(); g.moveTo(100 - w / 2 - 14, y - 22); g.lineTo(100 - w / 2 + 8, y - 40); g.lineTo(100 + w / 2 - 8, y - 40); g.lineTo(100 + w / 2 + 14, y - 22); g.fill(); } }
      else { g.fillStyle = '#7f9484'; g.beginPath(); g.moveTo(0, 150); g.lineTo(60, 60); g.lineTo(108, 112); g.lineTo(150, 78); g.lineTo(204, 150); g.fill(); g.strokeStyle = '#a8322a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.ellipse(100, 146, 58, 20, 0, 0.1, 3.04); g.stroke(); for (const x of [74, 100, 126]) { g.beginPath(); g.moveTo(x, 138); g.bezierCurveTo(x - 14, 116, x + 14, 100, x, 78); g.stroke(); } }
      txt(a, 338, 76, 82, 262, ac); txt(b, 338, 146, 36, 250, '#a8322a'); }
    // 雨のすじ、色あせ、さび、板の継ぎ目
    for (let i = 0; i < 60; i++) { g.fillStyle = i % 3 ? 'rgba(96,80,58,.07)' : 'rgba(255,252,240,.1)'; g.fillRect(hs(i, k) * W, hs(i, k + 20) * H * 0.7, 2 + hs(i, 3) * 6, 14 + hs(i, 4) * 70); }
    for (let i = 0; i < 8; i++) { const x = hs(i, k + 7) * W, y = hs(i, k + 9) < 0.5 ? 2 : H - 8; g.fillStyle = 'rgba(116,64,36,.4)'; g.fillRect(x, y, 5 + hs(i, 6) * 12, 6); g.fillStyle = 'rgba(116,64,36,.13)'; g.fillRect(x + 1, y, 5, 40); }
    g.fillStyle = 'rgba(60,54,46,.35)'; for (const q of [1, 2, 3]) g.fillRect(q * W / 4, 0, 1.5, H); g.strokeStyle = '#5b564b'; g.lineWidth = 7; g.strokeRect(0, 0, W, H); g.restore(); });
  const paint = () => M || (M = (() => { const t = canvasTex(CO * W, RO * H, draw); t.anisotropy = 8; return rideMats().vc.isMeshStandardMaterial ? new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.8 }) : new T.MeshLambertMaterial({ map: t, vertexColors: true }); })());
  const WX = 74; // 板の柵のはし（ここから先は前からの杭と針金）
  // どこに置くか：far＝線路の向こうの柵、side＝駅舎のわきの柵（ヤードのある所は、貨車の線路のじゃまになるので置かない）。side は 1＝+x、−1＝−x
  const use = (P, urb, name, code) => { if (P.small || !(name === '今治' || (urb > 0.3 && hs(code, 235) < 0.8))) return { far: false, side: [] }; const a = hs(code, 236); return { far: !P.y[1], side: P.y[-1] || (name === '今治') ? [] : P.y[1] || a < 0.35 ? (a < 0.4 ? [1] : a < 0.8 ? [-1] : [1, -1]) : [] }; };
  // o: scene, z＝柵の位置, y＝地面, x0・x1＝はしからはし, f＝板の向き（−1＝−z を向く、1＝+z）, code, snowy, ok(x,z)
  const add = (o) => { const { scene, z, y, x0, x1, f: F, code, snowy, ok } = o, Q = mesher(), dk = ['#423b33', '#4b433a', '#554c41', '#39332d', '#5e5548', '#514a42'], lo = ['#312b25', '#383129', '#40382f', '#2b2621', '#463e34', '#3c362f'], sn = '#e6ebf1';
    for (let x = x0, i = 0; x < x1 - 0.1; i++) { const w = 0.19 + hs(i, code) * 0.05, h = 1.02 + hs(i, code + 1) * 0.14 + (hs(i, code + 2) < 0.06 ? -0.22 : 0), a = x + 0.007, b = x + w - 0.007, t = y + h, d = (hs(i, code + 3) - 0.5) * 0.03, ci = Math.floor(hs(i, code + 4) * 6), c = dk[ci], m = y + 0.22 + hs(i, code + 6) * 0.3; x += w; if (!ok(a, z) || hs(i, code + 5) < 0.012) continue;
      const f = z - 0.03 + d, r = z + 0.03 + d; for (const [p, q, k] of [[y - 0.1, m, lo[ci]], [m, t, c]]) { Q.quad([b, p, f], [a, p, f], [a, q, f], [b, q, f], k); Q.quad([a, p, r], [b, p, r], [b, q, r], [a, q, r], k); } /* 下はしめって黒い */ Q.quad([b, t, f], [a, t, f], [a, t, r], [b, t, r], snowy ? sn : '#6b6153'); if (snowy) Q.bx((a + b) / 2, t - 0.01, z + d, w, 0.05 + hs(i, 8) * 0.03, 0.1, sn); }
    for (let x = x0; x < x1 - 1.9; x += 2) if (ok(x, z) && ok(x + 2, z)) for (const q of [0.3, 0.8]) Q.bx(x + 1, y + q, z - F * 0.07, 2, 0.09, 0.06, '#38322b'); // うしろの横木
    // 広告の板：2〜4枚ずつかたまって立つ
    const V = { P: [], N: [], U: [], C: [] }, used = []; let x = x0 + (x1 - x0 > 90 ? 16 : 3) + hs(code, 11) * 8, n = 0, pk = Math.floor(hs(code, 12) * D.length), run = 2 + Math.floor(hs(code, 13) * 3);
    while (x < x1 - (x1 - x0 > 90 ? 16 : 6)) { const w = 3.5 + hs(n, code + 21) * 0.7, h = w * H / W * 1.02, y0 = y + 1.28 + (hs(n, code + 22) - 0.5) * 0.24, cx = x + w / 2, zb = z - F * (0.85 + hs(n, code + 23) * 0.12); n++;
      if (ok(cx, zb) && ok(x, zb) && ok(x + w, zb)) { let k, tr = 0; do { pk = (pk + (++tr > 12 ? 1 : 1 + Math.floor(hs(n, code + 24) * 4))) % D.length; k = pk; } while (tr < 12 + D.length /* v15.78f244 とび番の決まり方によっては同じ数枚を回りつづけて、駅に入ると固まった（姨捨） */ && (used.slice(-6).includes(k) || (D[k][0] === 0 && used.length && D[used[used.length - 1]][0] === 0))); /* 医院の板ばかり続けない */ used.push(k);
        const wd = ['#6b5f50', '#5d5347', '#756a5a'][n % 3]; for (const e of [-0.4, 0, 0.4]) { Q.bx(cx + e * w, y - 0.1, zb - F * 0.09, 0.1, y0 + h * 0.96 - y, 0.1, wd); Q.bar([cx + e * w, y, zb - F * 1.0], [cx + e * w, y0 + h * 0.7, zb - F * 0.14], 0.04, wd); }
        Q.bx(cx, y0 - 0.03, zb - F * 0.02, w + 0.08, h + 0.06, 0.05, '#4d483f'); if (snowy) Q.bx(cx, y0 + h + 0.02, zb - F * 0.02, w + 0.06, 0.09, 0.14, sn);
        const u0 = (k % CO) / CO, v0 = 1 - (Math.floor(k / CO) + 1) / RO, e = 0.002, s = 0.74 + hs(n, code + 25) * 0.14, l = F < 0 ? x + w : x, r = F < 0 ? x : x + w, q = [[l, y0, 0, 0], [r, y0, 1, 0], [r, y0 + h, 1, 1], [l, y0 + h, 0, 1]]; for (const j of [0, 1, 2, 0, 2, 3]) { const p = q[j]; V.P.push(p[0], p[1], zb + F * 0.012); V.N.push(0, 0, F); V.U.push(u0 + (p[2] ? 1 / CO - e : e), v0 + (p[3] ? 1 / RO - e : e)); V.C.push(s, s, s); } }
      x += w + 0.35; if (--run <= 0) { x += 4 + hs(n, code + 26) * 9; run = 2 + Math.floor(hs(n, code + 27) * 3); } }
    scene.userData.saku = (scene.userData.saku || 0) + used.length; const put = (g, m) => { const o2 = new T.Mesh(g, m); o2.userData.keep = true; o2.castShadow = o2.receiveShadow = true; scene.add(o2); }; put(Q.done(), rideMats().vc);
    if (V.P.length) { const G = new T.BufferGeometry(); for (const [k, A, c] of [['position', V.P, 3], ['normal', V.N, 3], ['uv', V.U, 2], ['color', V.C, 3]]) G.setAttribute(k, new T.BufferAttribute(new Float32Array(A), c)); put(G, paint()); } };
  return { use, add, WX };
};
