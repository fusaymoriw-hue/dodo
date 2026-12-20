// v15.78f90 車窓の木の絵・季節の茂みと広葉樹の色・切り通し斜面（法枠・竹やぶ・くず）。station_walk3d.js から分割（PLiCy の 480KB 上限対策）
window.__SW_SLOPE = (K) => {
  const { T, G, box, cyl, sph, rideMats, rnd, shade, season, snowLat, snowAmt, RIDE_COL, RIDE_CH } = K;

  const leafBlob = (g, x, y, r, base, n, light) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * r, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.85, up = (y - py) / r;
      g.fillStyle = shade(base, 0.62 + 0.35 * rnd() + (light ? 0.28 * up - 0.12 * (px - x) / r : 0));
      g.beginPath(); g.ellipse(px, py, 2.2 + rnd() * 3.5, 1.6 + rnd() * 2.6, rnd() * 3, 0, 7); g.fill();
    }
  };

  const TREE_PAINT = {
    broad(g, w, h) {
      g.clearRect(0, 0, w, h); g.strokeStyle = '#4a3a2c'; g.lineCap = 'round';
      const br = (x, y, a, l, wd) => { if (l < 10) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); br(x2, y2, a - 0.4 - rnd() * 0.3, l * 0.7, wd * 0.65); br(x2, y2, a + 0.35 + rnd() * 0.3, l * 0.66, wd * 0.65); };
      br(w / 2, h, -Math.PI / 2, 70, 9);
      for (const [cx, cy, r] of [[128, 92, 62], [80, 120, 42], [176, 116, 44], [104, 62, 40], [156, 64, 38], [128, 140, 40]]) leafBlob(g, cx + (rnd() - 0.5) * 10, cy + (rnd() - 0.5) * 10, r, '#4f7a3a', 520, true);
    },
    cedar(g, w, h) {
      g.clearRect(0, 0, w, h); g.fillStyle = '#4a3a2c'; g.fillRect(w / 2 - 4, h * 0.55, 8, h * 0.45);
      g.fillStyle = shade('#2f4a2b', 0.8); g.beginPath(); g.moveTo(w / 2, 8); for (let y = 14; y <= h * 0.8; y += 6) { const t = y / (h * 0.9); g.lineTo(w / 2 + (6 + t * 66) * (0.8 + rnd() * 0.25), y); } for (let y = h * 0.8; y >= 14; y -= 6) { const t = y / (h * 0.9); g.lineTo(w / 2 - (6 + t * 66) * (0.8 + rnd() * 0.25), y); } g.closePath(); g.fill();
      for (let y = 10; y < h * 0.82; y += 5) { const t = y / (h * 0.9), hw = 8 + t * 74; for (let k = 0; k < 6 + hw / 4; k++) { const x = w / 2 + (rnd() - 0.5) * 2 * hw; g.fillStyle = shade('#3a5a34', 0.6 + rnd() * 0.35 + (x < w / 2 ? 0.12 : -0.05)); g.beginPath(); g.ellipse(x, y + rnd() * 4, 3 + rnd() * 5, 2 + rnd() * 2.5, (x - w / 2) * 0.01, 0, 7); g.fill(); } }
    },
    pine(g, w, h) {
      g.clearRect(0, 0, w, h); g.strokeStyle = '#4e3a2a'; g.lineCap = 'round'; let x = w / 2, y = h; g.lineWidth = 9; g.beginPath(); g.moveTo(x, y); const pts = [];
      for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 30; y -= 34; g.lineTo(x, y); pts.push([x, y]); } g.stroke();
      for (const [px, py] of pts.slice(1)) { const d = rnd() < 0.5 ? -1 : 1, ex = px + d * (30 + rnd() * 40), ey = py - 10 + rnd() * 16; g.lineWidth = 4; g.beginPath(); g.moveTo(px, py); g.lineTo(ex, ey); g.stroke(); leafBlob(g, ex, ey - 4, 26, '#36532f', 170, true); }
      leafBlob(g, x, y - 8, 30, '#36532f', 200, true);
    },
    // v15.78f90 茂みの絵は無彩色寄りの明暗で描き、季節ごとの頂点色（秋の枯れ草色・紅葉・夏草・若葉）がそのまま出るように（前は夏の緑で描いていたので秋の枯れ色の中で緑が浮き、急斜面で裾が欠けて見えた）
    bush(g, w, h) {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = '#756b5d'; g.lineCap = 'round';
      for (let k = 0; k < 18; k++) {
        const x0 = 38 + rnd() * (w - 76), a = -Math.PI / 2 + (x0 - w / 2) / w * 0.75 + (rnd() - 0.5) * 0.4, l = 68 + rnd() * 92;
        g.lineWidth = 1.6 + rnd() * 1.4; g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo(x0 + Math.cos(a) * l * 0.5, h + Math.sin(a) * l * 0.5, x0 + Math.cos(a) * l, h + Math.sin(a) * l); g.stroke();
      }
      for (const [cx, cy, r, n] of [[128, 152, 82, 560], [66, 178, 60, 380], [190, 176, 60, 380], [88, 114, 54, 340], [168, 118, 52, 340], [128, 86, 50, 320], [42, 214, 44, 240], [214, 212, 44, 240], [128, 216, 84, 440], [74, 224, 56, 280], [182, 224, 56, 280], [102, 76, 34, 180], [156, 78, 34, 180]]) {
        leafBlob(g, cx + (rnd() - 0.5) * 10, cy + (rnd() - 0.5) * 8, r, '#acb2a4', n, true);
      }
    },
    bare(g, w, h) {
      g.clearRect(0, 0, w, h); g.lineCap = 'round';
      const br = (x, y, a, l, wd, dep) => {
        if (l < 5 || dep > 7) { if (rnd() < 0.7) { g.fillStyle = shade('#6a5d50', 0.8 + rnd() * 0.4); g.fillRect(x - 1.5, y - 1.5, 3, 3); } return; }
        const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.strokeStyle = shade('#5a4c40', 0.75 + rnd() * 0.35 + dep * 0.04); g.lineWidth = Math.max(1.6, wd); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + (rnd() - 0.5) * l * 0.25, (y + y2) / 2, x2, y2); g.stroke();
        const n = dep < 2 ? 3 : 2; for (let k = 0; k < n; k++) br(x2, y2, a + (k - (n - 1) / 2) * (0.55 + rnd() * 0.3) + (rnd() - 0.5) * 0.25, l * (0.68 + rnd() * 0.12), wd * 0.62, dep + 1);
      };
      br(w / 2, h, -Math.PI / 2 + (rnd() - 0.5) * 0.1, 64, 11, 0);
    },
    // v15.78f90 竹やぶ：節のある細い青竹の稈と、しだれる笹葉の房
    bamboo(g, w, h) {
      g.clearRect(0, 0, w, h); g.lineCap = 'round';
      const culms = [];
      for (let k = 0; k < 8; k++) {
        const x0 = w * (0.2 + k * 0.085 + (rnd() - 0.5) * 0.04), bend = (k - 3.5) * 7 + (rnd() - 0.5) * 14, yt = 14 + rnd() * 34;
        const col = k % 3 === 0 ? '#7b9448' : k % 2 ? '#6c863f' : '#859d52';
        for (let s = 0; s < 12; s++) {
          const t0 = s / 12, t1 = (s + 1) / 12, ya = h - (h - yt) * t0, yb = h - (h - yt) * t1;
          const xa = x0 + bend * t0 * t0, xb = x0 + bend * t1 * t1;
          g.strokeStyle = shade(col, 0.85 + t0 * 0.2); g.lineWidth = Math.max(1.6, 4.6 * (1 - t0 * 0.58));
          g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, yb); g.stroke();
          if (s > 0) { g.fillStyle = '#485c2b'; g.fillRect(xa - 2.4, ya - 0.9, 4.8, 1.5); g.fillStyle = '#a4b86c'; g.fillRect(xa - 2.2, ya - 2.0, 4.4, 1.0); }
        }
        culms.push([x0, bend, yt]);
      }
      for (const [x0, bend, yt] of culms) {
        for (let s = 3; s <= 12; s++) {
          const t = s / 12, cy = h - (h - yt) * t, cx = x0 + bend * t * t, r = 20 + (1 - Math.abs(t - 0.72) * 1.4) * 26;
          for (let j = 0; j < 46; j++) {
            const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * r, px = cx + Math.cos(a) * rr * 1.25, py = cy + Math.sin(a) * rr * 0.82;
            const up = (cy - py) / Math.max(12, r), side = px >= cx ? 1 : -1;
            g.fillStyle = shade('#5f8638', 0.66 + 0.36 * rnd() + 0.24 * up);
            g.beginPath(); g.ellipse(px, py, 5.2 + rnd() * 5.0, 1.25 + rnd() * 1.15, side * (0.45 + rnd() * 0.65), 0, 7); g.fill();
          }
        }
      }
    },
    // v15.78f90 斜面をはう葛（くず）：外周をちぎれた三出複葉とつる先で透過させ、四角い板の縁が出ないようにする
    kudzu(g, w, h) {
      g.clearRect(0, 0, w, h); g.lineCap = 'round';
      const lobes = [[128, 128, 56], [92, 114, 42], [166, 118, 42], [104, 158, 40], [156, 154, 40], [126, 88, 38], [76, 144, 30], [180, 142, 30]];
      const vines = [];
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * 6.283 + (rnd() - 0.5) * 0.35, r1 = 84 + rnd() * 24;
        const x1 = 128 + Math.cos(a) * r1, y1 = 128 + Math.sin(a) * r1 * 0.94;
        const xm = 128 + Math.cos(a + (rnd() - 0.5) * 0.5) * r1 * 0.52, ym = 128 + Math.sin(a + (rnd() - 0.5) * 0.5) * r1 * 0.52;
        g.strokeStyle = shade('#736a58', 0.78 + rnd() * 0.3); g.lineWidth = 1.6 + rnd() * 1.2;
        g.beginPath(); g.moveTo(128 + (rnd() - 0.5) * 28, 128 + (rnd() - 0.5) * 28); g.quadraticCurveTo(xm, ym, x1, y1); g.stroke();
        vines.push([xm, ym, x1, y1, a]);
      }
      for (const [cx, cy, r] of lobes) {
        for (let i = 0; i < 42; i++) {
          const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * r * 0.88;
          g.fillStyle = shade('#898f82', 0.46 + 0.24 * rnd());
          g.beginPath(); g.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 6 + rnd() * 4.5, 4.5 + rnd() * 3.5, rnd() * 3.14, 0, 7); g.fill();
        }
      }
      const triLeaf = (px, py, sc, brt) => {
        const a0 = rnd() * 6.283, flip = rnd() < 0.14;
        for (let j = 0; j < 3; j++) {
          const a = a0 + j * 2.09 + (rnd() - 0.5) * 0.35, d = (3.6 + rnd() * 2.2) * sc;
          g.fillStyle = shade(flip ? '#c4cabd' : '#afb5a7', brt * (0.86 + 0.26 * rnd()));
          g.beginPath(); g.ellipse(px + Math.cos(a) * d, py + Math.sin(a) * d, (4.8 + rnd() * 3.2) * sc, (3.6 + rnd() * 2.4) * sc, a, 0, 7); g.fill();
        }
      };
      for (const [cx, cy, r] of lobes) {
        const n = Math.round(r * 1.15);
        for (let i = 0; i < n; i++) {
          const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * r, px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
          triLeaf(px, py, 0.78 + rnd() * 0.38, 0.72 + 0.26 * rnd() + (128 - py) / 360);
        }
      }
      for (const [xm, ym, x1, y1] of vines) {
        for (let t = 0.35; t <= 1.01; t += 0.16) {
          const px = xm * (1 - t) + x1 * t + (rnd() - 0.5) * 7, py = ym * (1 - t) + y1 * t + (rnd() - 0.5) * 7;
          if (px > 16 && px < w - 16 && py > 16 && py < h - 16) triLeaf(px, py, 0.56 + (1 - t) * 0.32, 0.78 + 0.22 * rnd());
        }
      }
    },
  };

  const cardGeo = () => G('treecard', () => {
    const P = [], N = [], U = [], I = [];
    for (const [ax, az] of [[1, 0], [0, 1]]) for (const f of [1, -1]) {
      const b = P.length / 3;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push((u - 0.5) * ax, v, (u - 0.5) * az); N.push(-az * 0.45 * f, 0.89, ax * 0.45 * f); U.push(u, v); }
      if (f > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); return g;
  });

  // v15.78f90 斜面に沿う葛（くず）の波打つ曲面シート（表裏とも上向き法線にして逆光や稜線で黒つぶれしないようにする）
  const kudzuGeo = () => G('kudzu', () => {
    const P = [], N = [], U = [], I = [], YH = [[-0.14, -0.12, -0.11, -0.12, -0.14], [-0.12, 0.09, 0.13, 0.08, -0.12], [-0.11, 0.12, 0.16, 0.11, -0.11], [-0.12, 0.08, 0.12, 0.09, -0.12], [-0.14, -0.12, -0.11, -0.12, -0.14]];
    for (const f of [1, -1]) {
      const b = P.length / 3;
      for (let iz = 0; iz <= 4; iz++) for (let ix = 0; ix <= 4; ix++) {
        const u = ix / 4, v = iz / 4, x = u - 0.5, z = v - 0.5;
        P.push(x, YH[iz][ix], z);
        N.push(-x * 0.22 * f, 0.95, -z * 0.22 * f);
        U.push(u, 1 - v);
      }
      for (let iz = 0; iz < 4; iz++) for (let ix = 0; ix < 4; ix++) {
        const a = b + iz * 5 + ix, c = a + 5;
        if (f > 0) I.push(a, c, a + 1, a + 1, c, c + 1); else I.push(a, a + 1, c, a + 1, c + 1, c);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); return g;
  });

  const tree = (g, vb, x, z, R, pick, force, slopeDrop) => {
    const M = rideMats(), S = season(), la = snowLat() || 36;
    const kind = force || (R.region === 'hokkaido' ? 'cedar' : R.region === 'south' && rnd() < 0.2 ? 'palm' : rnd() < 0.22 ? 'pine' : rnd() < 0.3 ? 'cedar' : 'broad');
    const s = kind === 'cedar' ? (rnd() < 0.22 ? 0.45 + rnd() * 0.25 : 0.82 + rnd() * 0.45) : kind === 'bamboo' ? 0.78 + rnd() * 0.42 : 0.75 + rnd() * 0.55;
    if (kind === 'palm') {
      const add = (geo, col, px, py, pz, sx, sy, sz) => { const m = new T.Mesh(geo, M.vc); m.userData.col = col; m.userData.lx = x; m.userData.lz = z; m.position.set(px, py, pz); m.scale.set(sx, sy, sz); g.add(m); return m; };
      add(cyl(0.12 * s, 0.2 * s, 3 * s, 6), RIDE_COL.trunk, x, -1 + 1.5 * s, z, 1, 1, 1); add(sph(1.6, 7, 4), '#3f6b2e', x, -1 + 3.2 * s, z, s, 0.4 * s, s); return;
    }
    const [W, H] = kind === 'cedar' ? [6.2, 15.5] : kind === 'pine' ? [8, 10] : kind === 'bamboo' ? [4.8, 10.6] : kind === 'bush' ? [3.6, 2.9] : [10, 10.5];
    const m = new T.Mesh(cardGeo(), M.trees[kind] || M.trees.broad);
    const k = 0.86 + rnd() * 0.22;
    m.userData.col = `#${new T.Color(k, k * (0.96 + rnd() * 0.08), k * (0.9 + rnd() * 0.1)).getHexString()}`;
    if (kind === 'bamboo') { // v15.78f90 竹は年中青緑〜黄緑（春は竹の秋で少し黄み、秋冬も常緑）
      m.userData.col = S === 'spring' ? pick(['#f0f2c4', '#e6ecc0', '#f4eebe']) : S === 'autumn' ? pick(['#e2e8c0', '#d8e0b6', '#eaeec8']) : S === 'winter' ? pick(['#d4dcc0', '#cad2b4', '#dce2c6']) : pick(['#e4f0d2', '#daebc8', '#ecf6dc']);
    } else if (kind === 'bush') { // v15.78f90 茂みの色を季節と緯度に合わせる（秋の枯れ草の中で夏の緑が浮いていた）
      const sv = rnd();
      if (S === 'autumn') {
        m.userData.col = (R.region === 'hokkaido' || la >= 41) ? pick(['#ab9354', '#9c8349', '#b59d5d', '#907443', '#a66c3a'])
          : (la >= 38 || R.region === 'snow') ? (sv < 0.22 ? pick(['#a65e36', '#b0723a', '#9c5632']) : pick(['#8d844a', '#998b4e', '#7e7b43', '#a29152', '#827645']))
          : (sv < 0.16 ? pick(['#a06438', '#aa763c', '#967842']) : sv < 0.74 ? pick(['#7b7f45', '#878349', '#707740', '#91874d', '#7c7445']) : pick(['#64723f', '#6c7944']));
      } else if (S === 'winter') {
        m.userData.col = (R.region === 'south' && sv < 0.35) ? pick(['#5c6e43', '#657549']) : (R.region === 'mild' && sv < 0.2) ? pick(['#677149', '#71774f']) : pick(['#8f8167', '#83765d', '#998b70', '#796d57']);
      } else if (S === 'spring') {
        m.userData.col = sv < 0.55 ? pick(['#7ca44a', '#8ab054', '#94b85e']) : pick(['#678f3d', '#719743']);
      } else {
        m.userData.col = pick(['#4b7733', '#558139', '#416d2d', '#5e893f', '#4e7b35']);
      }
    } else if (kind === 'broad') {
      const sv = rnd();
      if (S === 'winter' && rnd() < (R.region === 'south' ? 0.1 : R.region === 'mild' ? 0.35 : 0.75)) {
        const q = new T.Mesh(cardGeo(), M.trees.bare), kb = 0.9 + rnd() * 0.25;
        q.userData.col = `#${new T.Color(kb, kb * 0.97, kb * 0.93).getHexString()}`; q.userData.lx = x; q.userData.lz = z; q.position.set(x, -1.15 - (slopeDrop || 0), z); q.rotation.y = rnd() * 3.14; q.scale.set(10 * s, 10.5 * s, 10 * s); g.add(q); return;
      } else if (S === 'winter') m.userData.col = pick(['#a8957e', '#9c8a74', '#b09c84', '#8f8270']);
      else if (S === 'autumn') m.userData.col = sv < 0.52 ? pick(['#f4b252', '#ec8c48', '#de6c40', '#ecc260']) : pick(['#c6ba76', '#b6b270', '#a8aa6c', '#d0bc74']); // v15.78f90 紅葉していない秋の広葉樹も落ち着いた深緑〜黄緑寄りに（夏色の明るい緑が浮いていた）
      else if (S === 'spring' && sv < 0.5) m.userData.col = pick(['#d8f0b0', '#e0f4c0']);
    }
    const drop = slopeDrop != null ? slopeDrop : (kind === 'bush' ? 0.12 : 0);
    m.userData.lx = x; m.userData.lz = z; m.position.set(x, -1.15 - drop, z); m.rotation.y = rnd() * 3.14; m.scale.set(W * s, H * s, W * s); m.castShadow = false; m.receiveShadow = false; g.add(m);
  };

  // v15.78f90 線路わきの切り通し斜面（upS > 3）：コンクリートの法枠・竹やぶ・斜面をはう葛（くず）・季節の茂みと雑木
  const cutSlope = (ctx) => {
    const { g, vb, R, x0, cx, zA, dz, s, i, kind, upS, GH, sOf, onRoad, pick } = ctx;
    const M = rideMats(), S = season(), la = snowLat() || 36, sn = snowAmt(R, 0), gy = g.position.y;
    const yS = (x, z) => -1.07 + GH(x, z) - gy;
    const z0 = zA - s * 0.9; // 切り通しの法尻（道床のすぐわき d≒4.6m）
    const onRise = (x, z) => GH(x, z) - GH(x, z0) > 0.28 || GH(x, z + s * 2.5) - GH(x, z - s * 0.8) > 0.35;
    // v15.78f75 で横に急な斜面（>0.12rad）には道を描かないため、そこでは onRoad で植生や法枠を消さない
    const hitRoad = (x, z, pad) => onRoad(z, pad) && Math.abs(GH(x, z + 2) - GH(x, z - 2)) <= 0.52;
    const sec = Math.floor(sOf(cx) / 60);
    const h1 = Math.abs(Math.sin(sec * 127.1 + s * 31.7 + (R.seed % 97) * 7.3) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(i * 73.1 + s * 19.3 + (R.seed % 53) * 3.1) * 15731.73) % 1;

    // 葛（くず）の群落：ちぎれた葉縁の透過シートを斜面の傾きに沿わせて重ねる（丸い岩や十字の板に見えず、のっぺりした草地を覆う）
    const kCols = S === 'summer' ? ['#4a7a30', '#568638', '#406f2a', '#60903e']
      : S === 'spring' ? ['#6e9942', '#7ca54c', '#628d3a', '#87ae55']
      : S === 'autumn' ? (la >= 40 ? ['#94824b', '#887745', '#9e8c52', '#7d6e40'] : ['#66773f', '#737d43', '#808147', '#5c6f3b', '#8b844b'])
      : ['#867960', '#7b6f57', '#908368', '#726751'];
    const putKudzu = (kx, kz, nL, cols, spZ) => {
      if (sn > 0.45) return;
      const pal = cols || kCols, geo = kudzuGeo(), matK = M.trees.kudzu || M.trees.bush, szR = spZ || 3.2;
      for (let q = 0; q < nL; q++) {
        const px = Math.max(x0 + 1.4, Math.min(x0 + RIDE_CH - 1.4, kx + (rnd() - 0.5) * 6.5));
        const pz = kz + s * (rnd() - 0.45) * szR;
        if ((pz - z0) * s < 0.4 || hitRoad(px, pz, 2.4) || !onRise(px, pz)) continue;
        const rx = -Math.atan2(GH(px, pz + 1.5) - GH(px, pz - 1.5), 3.0);
        const rz = Math.atan2(GH(px + 1.5, pz) - GH(px - 1.5, pz), 3.0);
        if (Math.hypot(rx, rz) < 0.08) continue;
        const m = new T.Mesh(geo, matK);
        m.userData.col = pick(pal);
        m.userData.noLift = true;
        m.scale.set(2.8 + rnd() * 1.9, 0.9 + rnd() * 0.4, 2.4 + rnd() * 1.6);
        m.position.set(px, yS(px, pz) + 0.07, pz);
        m.rotation.set(rx, rnd() * 6.283, rz, 'ZXY');
        m.castShadow = false; m.receiveShadow = false;
        g.add(m);
      }
    };

    const urb = (R.urban || 0) >= 0.55 || kind === 'town';
    const cribRise = Math.max(GH(cx, zA + s * 10) - GH(cx, z0), GH(x0 + 8, zA + s * 10) - GH(x0 + 8, z0), GH(x0 + RIDE_CH - 8, zA + s * 10) - GH(x0 + RIDE_CH - 8, z0));
    const cribP = urb ? 0.52 : cribRise > 5.5 ? 0.36 : (kind === 'open' || kind === 'village') ? 0.32 : 0.26;
    let isCrib = cribRise > 3.0 && sn < 0.75 && h1 < cribP;
    const cribMaxD = new Float32Array(16);

    // 1) コンクリート法枠工（急な切り通しの格子枠＋交点アンカー＋排水溝：法尻 zA-0.4m から車窓正面を覆う）
    if (isCrib) {
      const full = h2 < 0.62, nb = full ? 16 : 11, dx = RIDE_CH / 16, dzS = 2.1;
      const kStart = full ? 0 : (h2 < 0.81 ? 0 : 5);
      const cX0 = x0 + kStart * dx, mortar = h2 < 0.3;
      const act = Array.from({ length: nb }, () => [false, false, false, false, false]);
      let nCells = 0;
      for (let bi = 0; bi < nb; bi++) {
        const xa = cX0 + bi * dx, xb = xa + dx, xm = (xa + xb) * 0.5;
        for (let ti = 0; ti < 5; ti++) {
          const za = zA + s * (-0.4 + ti * dzS), zb = za + s * dzS, zm = (za + zb) * 0.5;
          if (hitRoad(xm, zm, 2.2)) continue;
          const y00 = yS(xa, za), y10 = yS(xb, za), y01 = yS(xa, zb), y11 = yS(xb, zb);
          const rise = ((y01 + y11) - (y00 + y10)) * 0.5;
          if (rise < 0.32 || rise > 5.8) continue;
          act[bi][ti] = true; nCells++;
          cribMaxD[kStart + bi] = -0.4 + (ti + 1) * dzS;
          const rx = -s * Math.atan2(rise, dzS), rz = Math.atan2((y10 + y11 - y00 - y01) * 0.5, dx);
          const mkV = (xx, ya, yb, chute) => {
            const L = Math.hypot(dzS, yb - ya) + 0.1, m = box(g, chute ? 0.5 : 0.24, 0.36, L, xx, 0, zm, M.conc);
            m.position.set(xx, (ya + yb) * 0.5 - 0.07, zm);
            m.rotation.x = -s * Math.atan2(yb - ya, dzS);
            m.userData.col = chute ? '#7a766c' : '#a6a194'; m.userData.noLift = true; m_noCast(m);
          };
          mkV(xa, y00, y01, bi === Math.floor(nb / 2));
          if (bi === nb - 1) mkV(xb, y10, y11, false);
          const mkH = (zz, ya, yb) => {
            const Lx = Math.hypot(dx, yb - ya) + 0.1, m = box(g, Lx, 0.34, 0.24, xm, 0, zz, M.conc);
            m.position.set(xm, (ya + yb) * 0.5 - 0.07, zz);
            m.rotation.set(rx, 0, Math.atan2(yb - ya, dx));
            m.userData.col = '#9c978b'; m.userData.noLift = true; m_noCast(m);
          };
          mkH(za, y00, y10);
          const cap = box(g, 0.38, 0.22, 0.38, xa, 0, za, M.conc);
          cap.position.set(xa, y00 + 0.02, za); cap.rotation.x = rx; cap.userData.col = '#807c71'; cap.userData.noLift = true; m_noCast(cap);
          if (mortar) {
            const mp = box(g, dx - 0.18, 0.2, Math.hypot(dzS, rise) - 0.12, xm, 0, zm, M.conc);
            mp.position.set(xm, (y00 + y10 + y01 + y11) * 0.25 - 0.13, zm);
            mp.rotation.set(rx, 0, rz); mp.userData.col = (bi + ti) % 2 ? '#918d83' : '#8b877d'; mp.userData.noLift = true; m_noCast(mp);
          } else if (rnd() < 0.28 && sn < 0.4) {
            putKudzu(xm, zm, 1, null, 1.4);
          }
        }
        for (let ti = 0; ti < 5; ti++) if (act[bi][ti] && (ti === 4 || !act[bi][ti + 1])) {
          const zb = zA + s * (-0.4 + (ti + 1) * dzS), y01 = yS(xa, zb), y11 = yS(xb, zb), za = zb - s * dzS;
          const rise = ((y01 + y11) - (yS(xa, za) + yS(xb, za))) * 0.5;
          const Lx = Math.hypot(dx, y11 - y01) + 0.1, m = box(g, Lx, 0.34, 0.24, xm, 0, zb, M.conc);
          m.position.set(xm, (y01 + y11) * 0.5 - 0.07, zb);
          m.rotation.set(-s * Math.atan2(rise, dzS), 0, Math.atan2(y11 - y01, dx));
          m.userData.col = '#989387'; m.userData.noLift = true; m_noCast(m);
        }
      }
      if (!nCells) isCrib = false;
    }

    const canBam = !isCrib && !urb && R.region !== 'hokkaido' && la < 39.8;
    const isBam = canBam && ((h1 >= cribP && h1 < cribP + 0.32) || (h1 < cribP && cribRise <= 3.0 && h2 < 0.45));
    let bamA = -1e9, bamB = -1e9;

    // 2) 竹やぶ（車窓正面 zA+0.3..8.5m に青竹の稈・笹と孟宗竹の群落を密に配置）
    if (isBam) {
      const bw = 26 + h2 * 18, bx0 = x0 + 2 + (1 - h2) * Math.max(0, RIDE_CH - bw - 4), bx1 = Math.min(x0 + RIDE_CH - 2, bx0 + bw);
      bamA = bx0; bamB = bx1;
      const nCard = Math.round(bw * 0.52);
      for (let k = 0; k < nCard; k++) {
        const xt = bx0 + (k + 0.15 + rnd() * 0.7) / nCard * (bx1 - bx0);
        const zt = zA + s * (k % 3 === 0 ? 5.5 + rnd() * Math.min(13, dz - 7) : 0.6 + rnd() * 6.5);
        if (!hitRoad(xt, zt, 2.6) && onRise(xt, zt)) tree(g, vb, xt, zt, R, pick, 'bamboo', 0.38);
      }
      const nCulm = Math.round(bw * 0.36);
      for (let k = 0; k < nCulm; k++) {
        const xt = bx0 + 1 + rnd() * Math.max(1, bx1 - bx0 - 2), zt = zA + s * (0.2 + rnd() * 4.8);
        if (hitRoad(xt, zt, 2.2) || !onRise(xt, zt)) continue;
        const ch = 5.5 + rnd() * 3.5, cm = new T.Mesh(cyl(0.045, 0.068, ch, 5), M.vc);
        cm.userData.col = pick(['#728c44', '#647e3c', '#80984c', '#5b7536']);
        cm.userData.noLift = true;
        cm.position.set(xt, yS(xt, zt) - 0.5 + ch * 0.5, zt);
        cm.rotation.set(s * (0.03 + rnd() * 0.1), 0, (rnd() - 0.5) * 0.16);
        cm.castShadow = false; cm.receiveShadow = true; g.add(cm);
      }
      for (let k = 0; k < 3; k++) putKudzu(bx0 + (k + 0.5) / 3 * (bx1 - bx0), zA + s * (1.2 + rnd() * 3.5), 4, S === 'winter' ? ['#586f37', '#4e6531', '#62783d'] : ['#507530', '#5d8138', '#476b2b'], 2.4);
    }

    // 3) 斜面全体（法枠・竹やぶ以外）：車窓に大きく映る手前（zA-0.2..6.8m）へ重点的にくず群落と季節の茂みを置き、その上（6..22m）に雑木と茂みを重ねる
    const inCrib = (x, z) => {
      if (!isCrib) return false;
      const col = Math.floor((x - x0) / (RIDE_CH / 16)), d = (z - zA) * s;
      return col >= 0 && col < 16 && cribMaxD[col] > 0 && d >= -0.8 && d <= cribMaxD[col] + 0.6;
    };
    const inBam = (x) => isBam && x >= bamA && x <= bamB;

    const nKudzuNear = S === 'summer' ? 13 : (S === 'autumn' || S === 'spring') ? 11 : 6;
    for (let k = 0; k < nKudzuNear; k++) {
      const kx = x0 + ((k + 0.15 + rnd() * 0.7) / nKudzuNear) * RIDE_CH;
      const kz = zA + s * (0.4 + ((k * 0.618 + rnd() * 0.25) % 1) * 6.2);
      if (inBam(kx) || inCrib(kx, kz)) continue;
      putKudzu(kx, kz, 4 + Math.floor(rnd() * 3), null, 2.6);
    }
    for (let k = 0; k < 5; k++) {
      const kx = x0 + ((k + 0.2 + rnd() * 0.6) / 5) * RIDE_CH, kz = zA + s * (7.2 + rnd() * Math.max(4, dz - 10));
      if (!inBam(kx) && !inCrib(kx, kz)) putKudzu(kx, kz, 3 + Math.floor(rnd() * 2), null, 3.6);
    }

    const nBushNear = 16;
    for (let k = 0; k < nBushNear; k++) {
      const xt = x0 + 1.5 + ((k + 0.15 + rnd() * 0.7) / nBushNear) * (RIDE_CH - 3);
      const zt = zA + s * (0.3 + ((k * 0.382 + rnd() * 0.35) % 1) * 5.8);
      if (inBam(xt) || inCrib(xt, zt)) continue;
      if (!hitRoad(xt, zt, 2.4) && onRise(xt, zt)) tree(g, vb, xt, zt, R, pick, 'bush', 0.18);
    }
    const nUpper = kind === 'grove' ? 14 : urb ? 6 : 10;
    for (let k = 0; k < nUpper; k++) {
      const xt = x0 + 2 + ((k + 0.15 + rnd() * 0.7) / nUpper) * (RIDE_CH - 4);
      const zt = zA + s * (5.2 + rnd() * Math.max(4, dz - 6.5));
      if (inCrib(xt, zt)) continue;
      if (!hitRoad(xt, zt, 2.8) && onRise(xt, zt)) tree(g, vb, xt, zt, R, pick, inBam(xt) ? 'bamboo' : (k % 2 === 0 ? 'bush' : undefined), k % 2 === 0 ? 0.2 : 0.42);
    }
  };

  const m_noCast = (m) => { m.castShadow = false; m.receiveShadow = true; };
  return { TREE_PAINT, cardGeo, tree, cutSlope };
};
