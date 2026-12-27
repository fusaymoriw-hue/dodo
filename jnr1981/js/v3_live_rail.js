// 1981年（昭和56年10月1日）v4 C案：東京〜名古屋〜大阪 24時間リアル運行・乗換検索・駅弁旅帳・時刻表トリック鬼ごっこ統合エンジン
// ※路線・全5,314駅・名列車名・運行系統は1981年10月当時の実在データです。
//   各駅の発着時刻は当時の運行本数・表定速度をもとに24時間整合構築した架空のダイヤです（当時の時刻表そのままではありません）。
(function () {
  'use strict';

  const TYPE_STYLES = {
    shinkansen:{ color: '#38bdf8', accent: '#ffffff', short: '新幹線', badge: '🚅0系', width: 3.1, radius: 6.6 },
    bluetrain: { color: '#3b82f6', accent: '#fde047', short: '寝台', badge: '🌙寝台', width: 2.8, radius: 6.2 },
    ltd:       { color: '#ef4444', accent: '#fde047', short: '特急', badge: '🚄特急', width: 2.5, radius: 5.8 },
    exp:       { color: '#f97316', accent: '#fef08a', short: '急行', badge: '👑急行', width: 2.1, radius: 5.2 },
    rapid:     { color: '#06b6d4', accent: '#ffffff', short: '新快', badge: '⚡新快', width: 2.0, radius: 5.0 },
    local:     { color: '#22c55e', accent: '#f8fafc', short: '普通', badge: '🚃普通', width: 1.4, radius: 4.1 },
    mixed:     { color: '#a16207', accent: '#fde68a', short: '混合', badge: '🚂混合', width: 1.7, radius: 4.5 },
    ferry:     { color: '#0ea5e9', accent: '#e0f2fe', short: '連絡船', badge: '⛴️連絡船', width: 2.6, radius: 6.4 },
  };

  function canonEdge(a, b) { return a <= b ? `${a}|${b}` : `${b}|${a}`; }
  function fmtMin(m) {
    const t = ((Math.floor(m) % 1440) + 1440) % 1440;
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  }
  function fmtMinSec(m) {
    const totalSec = ((Math.floor(m * 60) % 86400) + 86400) % 86400;
    return `${String(Math.floor(totalSec / 3600)).padStart(2, '0')}:${String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`;
  }

  class LiveRailController {
    constructor(viewer) {
      this.viewer = viewer;
      this.data = window.JNR_1981_DATA;
      this.schedule = this._mergeSchedules();
      this.activeArea = 'honshu';
      this.hubAreaSet = {};
      this.v4 = window.JNR_V4_FEATURES || null;
      this.active = false;

      this.simMin = 7 * 60 + 50;
      this.dayCount = 1;
      this.timeRate = 60;

      this.playerHub = '東京';
      this.playerLat = this.data.stations['東京'].lat;
      this.playerLon = this.data.stations['東京'].lon;
      this.playerAngle = 0;
      this.ridingTrainId = null;
      this.ridingBoardHub = null;
      this.ridingBoardStopIdx = 0; this.ridingBaseAbs = 0;
      this.plannedAlightHub = null;
      this.reservedBoardTrainId = null;
      this.autoBoardReserved = true;
      this.rideLog = [];
      this.followPlayer = true;

      this.panelTab = 'home';
      this.selectedLineId = 84;
      this.ttDir = 'down';
      this.ttWindow = 'all';
      this.ttTypeFilter = 'all';
      this.ttShowAllStations = false;
      this.rideShowAllStations = false;
      this.playerMinorIdx = null;
      this.plannedAlightMinorIdx = null;
      this.ridingBoardMinorIdx = null;
      this.ridingBoardEdgeFrac = 0;
      this.minorSearchQuery = '';
      this.searchTargetField = 'to';
      this.searchStationQuery = '';
      this.normEdgeSeq = {};
      this.minorMetaByIdx = {};
      this.famousMinors = [];
      this.diagWindowStart = 6 * 60;
      this.diagWindowSpan = 6 * 60;
      this.selectedTrainId = null;

      this.searchFrom = '東京';
      this.searchTo = '大阪';
      this.searchTimeMin = 7 * 60 + 50;
      this.searchResults = null;
      this.planLegs = [];

      this.trainById = {};
      this.lineMetaById = {};
      this.servedHubs = [];
      this.servedHubSet = new Set();
      this.edgeCache = {};
      this.activeSnapshots = [];
      this._uiSyncAccum = 0;
      this._lastRenderedBoardSig = '';

      this._initCache();
      this.routeFinder = (this.v4 && this.schedule) ? new this.v4.TimetableRouteFinder(this.data, this.schedule, this.minorMetaByIdx) : null;
      this.ledger = this.v4 ? new this.v4.LiveTravelLedger(this.data) : null;
      this.liveChase = (this.v4 && this.routeFinder) ? new this.v4.LiveTimetableChase(this, this.routeFinder) : null;
    }

    _mergeSchedules() {
      const packs = [window.JNR_V11_SHINKANSEN_SCHEDULE, window.JNR_V12_THROUGH_SCHEDULE, window.JNR_V13_HERITAGE_SCHEDULE, window.JNR_V3_SCHEDULE, window.JNR_V5_HOKKAIDO_SCHEDULE, window.JNR_V6_CHUGOKU_SHIKOKU_SCHEDULE, window.JNR_V7_HOKURIKU_KANSAI_SCHEDULE, window.JNR_V8_KANTO_JOSHINETSU_SCHEDULE, window.JNR_V9_TOHOKU_SCHEDULE, window.JNR_V10_KYUSHU_SCHEDULE].filter(Boolean);
      if (packs.length === 0) return null;
      const AMAP = { shinkansen_1981:'shinkansen', hokkaido_seikan:'hokkaido', chugoku_shikoku_ferries:'chugoku_shikoku', hokuriku_kansai_ext:'hokuriku_kansai', kanto_joshinetsu_ext:'kanto_joshinetsu', tohoku_ext:'tohoku', kyushu_ext:'kyushu' };
      const lines = [], trains = [], seen = new Set();
      // v15：本物の時刻表から取り込んだ列車（全区間そろったものだけ）で、ゲーム用ダイヤの同じ列車・同じ区間の普通列車を置き換える
      const real = window.JNR_V15_REAL_SCHEDULE;
      const realTrains = real ? (real.trains || []).filter((t) => t.complete !== false) : [];
      const replaced = new Set(realTrains.map((t) => t.replaces).filter(Boolean).concat((real && real.meta && real.meta.dropIds) || []));
      // coverage：{lineId, dir, hubs, from?, to?}。from/to（分）がある項目は、その時間帯に始発するゲームの普通列車だけを置き換える
      const cov = new Map();
      for (const c of ((real && real.meta && real.meta.coverage) || [])) {
        const k = `${c.lineId}|${c.dir}`; if (!cov.has(k)) cov.set(k, []);
        cov.get(k).push({ hubs: new Set(c.hubs), from: c.from, to: c.to });
      }
      const coveredLocal = (tr) => {
        if (!cov.size || !/^(local|rapid|mixed)$/.test(tr.type) || !(tr.lineIds || []).length || !tr.stops.length) return false;
        const t0 = tr.stops[0].dep != null ? tr.stops[0].dep : tr.stops[0].arr;
        return tr.lineIds.every((id) => (cov.get(`${id}|${tr.dir}`) || []).some((c) =>
          tr.stops.every((st) => c.hubs.has(st.st)) && (c.from == null || (t0 >= c.from - 15 && t0 <= c.to + 15))));
      };
      let dropped = 0;
      for (const pk of packs) {
        const tag = AMAP[(pk.meta && pk.meta.areaId) || ''] || 'honshu';
        for (const ln of (pk.lines || [])) { if (!seen.has(ln.id)) { seen.add(ln.id); lines.push(Object.assign({ area: tag }, ln)); } }
        for (const tr of (pk.trains || [])) { if (replaced.has(tr.id) || coveredLocal(tr)) { dropped++; continue; } trains.push(tr); }
      }
      for (const tr of realTrains) trains.push(tr);
      // 国電（山手線など）：時刻表の所要時間と運転間隔から組んだ電車（推定、📖なし）
      for (const tr of ((real && real.estTrains) || [])) trains.push(tr);
      // 始発・行先は1981年当時の駅名で出す（駅IDの「尻内」→八戸、「八戸」→本八戸、「トマム」→石勝高原 など）
      const ST = (this.data && this.data.stations) || {};
      const OLD = { 萩: '萩_長門市', 天橋立: '天橋立_峰山', 浜口: '浜口_口羽' }; // 以前の表示名（位置は長門市・峰山・口羽）
      const lab = (txt, hub) => (ST[txt] && ST[txt].label) || (OLD[txt] && OLD[txt] === hub && ST[hub] ? ST[hub].label : txt);
      // 位置を直した駅（国縫・登別など）を通るゲーム用ダイヤは、前後の駅との距離で通過・停車時刻を割り振り直す
      const kmOf = (a, b) => { const p = ST[a], q = ST[b]; if (!p || !q) return 0; const r = Math.PI / 180; return 6371 * Math.hypot((q.lon - p.lon) * r * Math.cos(p.lat * r), (q.lat - p.lat) * r); };
      for (const tr of trains) {
        if (tr.real || tr.est) continue; // 本物の時刻表の列車は取り込み時に駅名にしてある
        const ss = tr.stops || [];
        if (ss.length) { tr.origin = lab(tr.origin, ss[0].st); tr.dest = lab(tr.dest, ss[ss.length - 1].st); }
        if (tr.type === 'shinkansen' || tr.type === 'ferry') continue;
        for (let i = 1; i < ss.length - 1; i++) {
          const a = ss[i - 1], c = ss[i], b = ss[i + 1];
          const d1 = kmOf(a.st, c.st), d2 = kmOf(c.st, b.st), t1 = c.arr - a.dep, t2 = b.arr - c.dep;
          if (!(d1 > 0 && d2 > 0 && t1 >= 0 && t2 >= 0)) continue;
          if (Math.max(d1 / Math.max(t1, 0.5), d2 / Math.max(t2, 0.5)) * 60 <= 125) continue;
          const dwell = c.dep - c.arr, run = t1 + t2;
          c.arr = Math.round((a.dep + run * d1 / (d1 + d2)) * 10) / 10; c.dep = c.arr + dwell;
        }
      }
      this.realTimetableStats = { real: realTrains.length, dropped };
      return {
        meta: {
          areaId: 'all_japan_v14_complete', areaName: '1981年国鉄 全国248路線・全5,314駅＋全特急100%＆無人駅乗換検索完全統合版',
          era: '1981年（昭和56年）10月1日 石勝線開業＆特定地交83線廃止ゼロ・史上最長2万キロ完全ダイヤ',
          diagramLabel: `1981年10月 全国全${lines.length}路線・全5,314駅・計${trains.length.toLocaleString()}本（全特急100%＆伝説夜行・無人駅乗降＆乗換検索統合）`,
          diagramNotice: `※路線・全5,314駅・名列車・全4連絡船は1981年10月当時の実在データです。${realTrains.length.toLocaleString()}本は交通公社の時刻表（1980年10月号）から書き写した本物の時刻（📖）、残り${(trains.length - realTrains.length).toLocaleString()}本は当時の本数・表定速度から組んだゲーム用ダイヤです。中間の小駅の時刻は距離で補間しています。`,
          trainCount: trains.length,
        }, lines, trains,
      };
    }
    switchArea(areaId) {
      const CFG = {
        shinkansen: { hub:'東京', lat:34.85, lon:135.4, z:95, lid:247, sf:'東京', st:'博多' },
        honshu: { hub:'東京', lat:35.35, lon:138.1, z:118, lid:84, sf:'東京', st:'大阪' },
        kanto_joshinetsu: { hub:'上野', lat:36.35, lon:139.25, z:108, lid:79, sf:'上野', st:'新潟' },
        tohoku: { hub:'仙台', lat:39.0, lon:140.6, z:95, lid:38, sf:'上野', st:'青森' },
        hokuriku_kansai: { hub:'金沢', lat:36.05, lon:136.35, z:118, lid:122, sf:'大阪', st:'金沢' },
        chugoku_shikoku: { hub:'岡山', lat:34.35, lon:133.2, z:108, lid:167, sf:'岡山', st:'松山' },
        kyushu: { hub:'博多', lat:32.72, lon:130.72, z:102, lid:201, sf:'博多', st:'西鹿児島' },
        hokkaido: { hub:'札幌', lat:43.1, lon:142.3, z:88, lid:1, sf:'札幌', st:'釧路' },
      };
      this.activeArea = CFG[areaId] ? areaId : 'honshu';
      const c = CFG[this.activeArea], inChase = !!(this.liveChase && this.liveChase.active && !this.liveChase.finished);
      if (!inChase && !this.ridingTrainId) this.warpPlayerToHub(c.hub); else this.viewer.flyTo(c.lat, c.lon, c.z);
      this.selectedLineId = c.lid; this.searchFrom = c.sf; this.searchTo = c.st;
      this._lastRenderedBoardSig = ''; this.renderPanel();
    }
    _syncActiveAreaForHub(hubKey) {
      const s = this.hubAreaSet && this.hubAreaSet[hubKey];
      if (s && s.size > 0 && !s.has(this.activeArea)) this.activeArea = Array.from(s)[0];
    }
    _initCache() {
      if (!this.schedule || !this.data) return;
      for (const ln of (this.schedule.lines || [])) { this.lineMetaById[ln.id] = ln; for (const h of (ln.hubs || [])) { if (!this.hubAreaSet[h]) this.hubAreaSet[h] = new Set(); this.hubAreaSet[h].add(ln.area || 'honshu'); } }
      for (const tr of (this.schedule.trains || [])) {
        this.trainById[tr.id] = tr;
        for (const s of tr.stops) if (!s.pass && this.data.stations[s.st]) this.servedHubSet.add(s.st);
      }
      this.servedHubs = Array.from(this.servedHubSet).sort((a, b) => ((this.data.stations[b] && this.data.stations[b].lon) || 0) - ((this.data.stations[a] && this.data.stations[a].lon) || 0));
      const ep = this.data.edgePaths || {};
      for (const [ek, pts] of Object.entries(ep)) {
        if (!pts || pts.length < 2) continue;
        const cum = [0]; let total = 0;
        for (let i = 0; i < pts.length - 1; i++) { total += Math.hypot(pts[i + 1][0] - pts[i][0], (pts[i + 1][1] - pts[i][1]) * 0.793); cum.push(total); }
        this.edgeCache[ek] = { pts, cum, total: Math.max(1e-5, total) };
      }
      this._initNormalizedEdgeSeq();
    }

    // 小駅の行が「同じ名前のハブそのもの」か（湧網線の福島・大阪環状線の福島・七尾線の高松などは、名前が同じでも別の駅）
    _hubSelf(row) {
      const h = this.data.stations[row[0]];
      return !!h && Math.hypot(row[1] - h.lat, (row[2] - h.lon) * 0.793) < 0.08;
    }

    _initNormalizedEdgeSeq() {
      const allSt = window.JNR_1981_ALL_STATIONS;
      if (!allSt || !allSt.all || !allSt.edgeSeq) return;
      const all = allSt.all, assigned = new Set();
      for (const [rawKey, rawSeq] of Object.entries(allSt.edgeSeq)) {
        if (!rawSeq || rawSeq.length === 0 || !rawKey.includes('|')) continue;
        const parts = rawKey.split('|'), cU = parts[0] <= parts[1] ? parts[0] : parts[1], cV = parts[0] <= parts[1] ? parts[1] : parts[0];
        const cKey = `${cU}|${cV}`, su = this.data.stations[cU], sv = this.data.stations[cV];
        if (!su || !sv) continue;
        const firstE = all[rawSeq[0][1]], lastE = all[rawSeq[rawSeq.length - 1][1]];
        let flipped = false;
        if (firstE && lastE) {
          if (rawSeq.length >= 2) flipped = Math.hypot(lastE[1] - su.lat, (lastE[2] - su.lon) * 0.793) + 1e-6 < Math.hypot(firstE[1] - su.lat, (firstE[2] - su.lon) * 0.793);
          else { const dU = Math.hypot(firstE[1] - su.lat, (firstE[2] - su.lon) * 0.793), dV = Math.hypot(firstE[1] - sv.lat, (firstE[2] - sv.lon) * 0.793), cf = dU / Math.max(1e-5, dU + dV), pm0 = rawSeq[0][0]; flipped = (pm0 < 380 && cf > 0.62) || (pm0 > 620 && cf < 0.38); }
        }
        const items = [];
        for (let k = 0; k < rawSeq.length; k++) {
          const pmRaw = rawSeq[k][0], stIdx = rawSeq[k][1], row = all[stIdx];
          if (!row || row[5] === -1 || row[0] === cU || row[0] === cV || this._hubSelf(row)) continue;
          items.push({ permille: Math.max(5, Math.min(995, flipped ? (1000 - pmRaw) : pmRaw)), stIdx, name: row[0], lat: row[1], lon: row[2], lineId: row[3] });
          assigned.add(stIdx);
        }
        items.sort((a, b) => a.permille - b.permille);
        if (items.length > 0) {
          this.normEdgeSeq[cKey] = items;
          for (const it of items) if (!this.minorMetaByIdx[it.stIdx]) this.minorMetaByIdx[it.stIdx] = { stIdx: it.stIdx, name: it.name, lat: it.lat, lon: it.lon, lineId: it.lineId, u: cU, v: cV, permille: it.permille };
        }
      }
      const activeEdgeKeys = Object.keys(this.edgeCache);
      for (let idx = 0; idx < all.length; idx++) {
        const row = all[idx];
        if (!row || row[5] === -1 || assigned.has(idx) || this._hubSelf(row)) continue;
        let bestKey = null, bestDist = 0.25, bestPm = 500;
        const lineMeta = this.lineMetaById[row[3]], candKeys = [];
        if (lineMeta && lineMeta.hubs && lineMeta.hubs.length >= 2) for (let i = 0; i < lineMeta.hubs.length - 1; i++) candKeys.push(canonEdge(lineMeta.hubs[i], lineMeta.hubs[i + 1]));
        for (const ek of (candKeys.length > 0 ? candKeys : activeEdgeKeys)) {
          const parts = ek.split('|'), su = this.data.stations[parts[0]], sv = this.data.stations[parts[1]];
          if (!su || !sv) continue;
          const dU = Math.hypot(row[1] - su.lat, (row[2] - su.lon) * 0.793), dV = Math.hypot(row[1] - sv.lat, (row[2] - sv.lon) * 0.793), detour = (dU + dV) - Math.hypot(sv.lat - su.lat, (sv.lon - su.lon) * 0.793);
          if (detour < bestDist) { bestDist = detour; bestKey = ek; bestPm = Math.max(8, Math.min(992, Math.round((dU / Math.max(1e-5, dU + dV)) * 1000))); }
        }
        if (bestKey) {
          const parts = bestKey.split('|'), it = { permille: bestPm, stIdx: idx, name: row[0], lat: row[1], lon: row[2], lineId: row[3] };
          if (!this.normEdgeSeq[bestKey]) this.normEdgeSeq[bestKey] = [];
          this.normEdgeSeq[bestKey].push(it); this.normEdgeSeq[bestKey].sort((a, b) => a.permille - b.permille);
          this.minorMetaByIdx[idx] = { stIdx: idx, name: row[0], lat: row[1], lon: row[2], lineId: row[3], u: parts[0], v: parts[1], permille: bestPm };
        }
      }
      // 線区の途中にあとからハブ（新倉敷・新下関・三島・新横浜など）が入った区間では、
      // 古い「倉敷|福山」のような区間に小駅がぶら下がったままになり、列車が1本も通らない。
      // 普通列車の走る区間（u|X と X|v）のうち近いほうへ付けなおす。
      const ll = (s) => [s.lat, s.lon];
      const dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.793);
      const used = new Set();
      for (const tr of (this.schedule.trains || [])) {
        if (tr.type !== 'local' && tr.type !== 'mixed') continue;
        for (let i = 0; i + 1 < tr.stops.length; i++) used.add(canonEdge(tr.stops[i].st, tr.stops[i + 1].st));
      }
      const nbr = {};
      for (const ek of used) { const [a, b] = ek.split('|'); (nbr[a] = nbr[a] || []).push(b); (nbr[b] = nbr[b] || []).push(a); }
      for (const m of Object.values(this.minorMetaByIdx)) {
        const key = canonEdge(m.u, m.v);
        if (used.has(key)) continue;
        let best = null;
        for (const x of (nbr[m.u] || [])) {
          if (!(nbr[x] || []).includes(m.v)) continue;
          for (const [a, b] of [[m.u, x], [x, m.v]]) {
            const sa = this.data.stations[a], sb = this.data.stations[b];
            if (!sa || !sb) continue;
            const p = [m.lat, m.lon], dA = dist(p, ll(sa)), dB = dist(p, ll(sb)), det = dA + dB - dist(ll(sa), ll(sb));
            if (!best || det < best.det) best = { det, a, b, pm: Math.max(8, Math.min(992, Math.round(dA / Math.max(1e-5, dA + dB) * 1000))) };
          }
        }
        if (!best) continue;
        const nk = canonEdge(best.a, best.b), [cu, cv] = nk.split('|'), pm = cu === best.a ? best.pm : 1000 - best.pm;
        if (this.normEdgeSeq[key]) { this.normEdgeSeq[key] = this.normEdgeSeq[key].filter((it) => it.stIdx !== m.stIdx); if (!this.normEdgeSeq[key].length) delete this.normEdgeSeq[key]; }
        (this.normEdgeSeq[nk] = this.normEdgeSeq[nk] || []).push({ permille: pm, stIdx: m.stIdx, name: m.name, lat: m.lat, lon: m.lon, lineId: m.lineId });
        this.normEdgeSeq[nk].sort((a, b) => a.permille - b.permille);
        m.u = cu; m.v = cv; m.permille = pm;
      }
      this._snapMinorsToTrack();
      this.famousMinors = [];
      for (const [lbl, nm] of [['🍀幸福','幸福'],['🌅下灘','下灘'],['🌉餘部','餘部'],['🚉小幌','小幌']]) {
        const hit = Object.values(this.minorMetaByIdx).find((m) => m.name === nm);
        if (hit) this.famousMinors.push({ label: lbl, name: nm, stIdx: hit.stIdx });
      }
    }

    // 地図の線が本物の線路の形（jnr1981_maplines.js）になったので、小駅の「区間の何‰か」を、
    // その線の上で駅にいちばん近い所の長さの割合に合わせる（列車が地図上で駅の点を通るように）。
    // 線から 3km 以上はなれた駅（区間の割り当てちがい）は今の値のまま。
    _snapMinorsToTrack() {
      if (!(this.data.meta && this.data.meta.mapLinesReal)) return;
      for (const [key, list] of Object.entries(this.normEdgeSeq)) {
        const ec = this.edgeCache[key];
        if (!ec || ec.pts.length < 3) continue;
        const pts = ec.pts, cum = ec.cum;
        for (const it of list) {
          let bd = 0.03, bs = -1;
          for (let i = 0; i + 1 < pts.length; i++) {
            const ay = pts[i][0], ax = pts[i][1] * 0.793, dy = pts[i + 1][0] - ay, dx = pts[i + 1][1] * 0.793 - ax;
            const L = dx * dx + dy * dy, py = it.lat, px = it.lon * 0.793;
            const t = L > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
            const d = Math.hypot(ax + dx * t - px, ay + dy * t - py);
            if (d < bd) { bd = d; bs = cum[i] + (cum[i + 1] - cum[i]) * t; }
          }
          if (bs >= 0) it.permille = Math.max(5, Math.min(995, Math.round(bs / ec.total * 1000)));
        }
        list.sort((a, b) => a.permille - b.permille);
        for (const it of list) { const m = this.minorMetaByIdx[it.stIdx]; if (m && canonEdge(m.u, m.v) === key) m.permille = it.permille; }
      }
    }

    getOrderedMinorStations(fromHub, toHub) {
      const list = this.normEdgeSeq[canonEdge(fromHub, toHub)];
      if (!list || list.length === 0) return [];
      if (fromHub <= toHub) return list.map((m) => ({ stIdx: m.stIdx, name: m.name, lat: m.lat, lon: m.lon, permille: m.permille, frac: m.permille / 1000 }));
      const out = [];
      for (let i = list.length - 1; i >= 0; i--) { const m = list[i], pm = 1000 - m.permille; out.push({ stIdx: m.stIdx, name: m.name, lat: m.lat, lon: m.lon, permille: pm, frac: pm / 1000 }); }
      return out;
    }
    getCurrentStationLabel() {
      if (this.playerMinorIdx !== null && this.minorMetaByIdx[this.playerMinorIdx]) return this.minorMetaByIdx[this.playerMinorIdx].name;
      return this.data.stations[this.playerHub] ? this.data.stations[this.playerHub].label : this.playerHub;
    }
    getCurrentPlayerToken() { return (this.playerMinorIdx !== null && this.minorMetaByIdx[this.playerMinorIdx]) ? `minor:${this.playerMinorIdx}` : this.playerHub; }
    formatSearchTokenLabel(token, withLine = false) {
      const str = String(token || '');
      if (str.startsWith('minor:')) {
        const meta = this.minorMetaByIdx[Number(str.slice(6))];
        if (meta) { const ln = (meta.lineId && this.data.lines[meta.lineId - 1]) ? this.data.lines[meta.lineId - 1].name : '中間駅'; return withLine ? `・${meta.name}（${ln}）` : meta.name; }
      }
      return this.data.stations[str] ? this.data.stations[str].label : str;
    }
    searchAllStations(rawQuery, limit = 16) {
      const q = String(rawQuery || '').trim(); if (!q) return [];
      const allSt = window.JNR_1981_ALL_STATIONS; if (!allSt || !allSt.all) return [];
      const exact = [], prefix = [], partial = [];
      for (let idx = 0; idx < allSt.all.length; idx++) {
        const row = allSt.all[idx]; if (!row || !row[0].includes(q)) continue;
        if (allSt.retired && allSt.retired.includes(idx)) continue; // 主要駅と二重登録だった小駅
        const isHub = (row[5] === -1 && !!this.data.stations[row[4]]) || this._hubSelf(row);
        const hubKey = (row[5] === -1 && this.data.stations[row[4]]) ? row[4] : (this._hubSelf(row) ? row[0] : null);
        if (!isHub && !this.minorMetaByIdx[idx]) continue;
        const lnObj = (row[3] > 0 && this.data.lines[row[3] - 1]) ? this.data.lines[row[3] - 1] : null;
        const entry = { stIdx: idx, name: hubKey ? this.data.stations[hubKey].label : row[0], isHub, hubKey, lineName: lnObj ? lnObj.name : '' };
        if (entry.name === q || row[0] === q) exact.push(entry); else if (entry.name.startsWith(q) || row[0].startsWith(q)) prefix.push(entry); else partial.push(entry);
      }
      return exact.concat(prefix, partial).slice(0, limit);
    }

    formatClock() { return fmtMin(this.simMin); }
    isCoreLine(lineId) { return !!this.lineMetaById[lineId]; }

    _sampleEdge(u, v, frac) {
      const ec = this.edgeCache[canonEdge(u, v)], f = Math.max(0, Math.min(1, frac));
      if (!ec) {
        const sA = this.data.stations[u], sB = this.data.stations[v];
        if (!sA || !sB) return { lat: 35.681, lon: 139.767, angle: 0 };
        return { lat: sA.lat + (sB.lat - sA.lat) * f, lon: sA.lon + (sB.lon - sA.lon) * f, angle: Math.atan2(-(sB.lat - sA.lat), (sB.lon - sA.lon) * 0.793) };
      }
      const fwd = u <= v, target = (fwd ? f : 1 - f) * ec.total, cum = ec.cum, pts = ec.pts;
      let lo = 0, hi = cum.length - 1;
      while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= target) lo = mid; else hi = mid; }
      const t = Math.max(0, Math.min(1, (target - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo])));
      let dy = -(pts[hi][0] - pts[lo][0]), dx = (pts[hi][1] - pts[lo][1]) * 0.793;
      if (!fwd) { dy = -dy; dx = -dx; }
      return { lat: pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, lon: pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t, angle: Math.atan2(dy, dx) };
    }

    _evaluateTrainExact(tr, evalT, dayShift) {
      const stops = tr.stops;
      if (!stops || stops.length < 2) return null;
      const startM = stops[0].arr, endM = stops[stops.length - 1].dep;
      if (evalT < startM - 2 || evalT > endM + 1) return null;
      if (evalT < stops[0].dep) {
        const st = this.data.stations[stops[0].st]; if (!st) return null;
        return { train: tr, state: 'stopped', dayShift, evalT, curHub: stops[0].st, stopIdx: 0, nextStopIdx: 1, depMin: stops[0].dep, lat: st.lat, lon: st.lon, angle: 0, edgeFrom: stops[0].st, edgeTo: stops[1].st, edgeFrac: 0 };
      }
      const lastIdx = stops.length - 1;
      if (evalT >= stops[lastIdx].arr) {
        const st = this.data.stations[stops[lastIdx].st]; if (!st) return null;
        return { train: tr, state: 'terminated', dayShift, evalT, curHub: stops[lastIdx].st, stopIdx: lastIdx, nextStopIdx: lastIdx, depMin: stops[lastIdx].arr, lat: st.lat, lon: st.lon, angle: 0, edgeFrom: stops[lastIdx - 1].st, edgeTo: stops[lastIdx].st, edgeFrac: 1 };
      }
      for (let i = 0; i < stops.length; i++) {
        const s = stops[i];
        if (!s.pass && evalT >= s.arr && evalT <= s.dep) {
          const st = this.data.stations[s.st]; if (!st) return null;
          return { train: tr, state: 'stopped', dayShift, evalT, curHub: s.st, stopIdx: i, nextStopIdx: Math.min(lastIdx, i + 1), depMin: s.dep, lat: st.lat, lon: st.lon, angle: 0, edgeFrom: s.st, edgeTo: stops[Math.min(lastIdx, i + 1)].st, edgeFrac: 0 };
        }
        if (i < lastIdx) {
          const nxt = stops[i + 1];
          if (evalT >= s.dep && evalT < nxt.arr) {
            const frac = (evalT - s.dep) / Math.max(0.001, nxt.arr - s.dep);
            const pos = this._sampleEdge(s.st, nxt.st, frac);
            let nextStopIdx = i + 1;
            while (nextStopIdx < lastIdx && stops[nextStopIdx].pass) nextStopIdx++;
            return { train: tr, state: 'running', dayShift, evalT, curHub: null, stopIdx: i, nextStopIdx, depMin: stops[nextStopIdx].arr, lat: pos.lat, lon: pos.lon, angle: pos.angle, edgeFrom: s.st, edgeTo: nxt.st, edgeFrac: frac };
          }
        }
      }
      return null;
    }

    evaluateAllInstancesAt(tr, tMin) {
      const stops = tr.stops;
      if (!stops || stops.length < 2) return [];
      const endM = stops[stops.length - 1].dep;
      const out = [];
      const s0 = this._evaluateTrainExact(tr, tMin, 0);
      if (s0) out.push(s0);
      if (endM >= 1440) {
        const s1 = this._evaluateTrainExact(tr, tMin + 1440, 1440);
        if (s1) out.push(s1);
      }
      if (endM >= 2880) {
        const s2 = this._evaluateTrainExact(tr, tMin + 2880, 2880);
        if (s2) out.push(s2);
      }
      return out;
    }

    evaluateTrainAt(tr, tMin) {
      if (tr && this.ridingTrainId === tr.id && typeof this.ridingBaseAbs === 'number') {
        const absNow = (this.dayCount - 1) * 1440 + tMin;
        const evalT = absNow - this.ridingBaseAbs;
        const dayShift = (this.dayCount - 1) * 1440 - this.ridingBaseAbs;
        const exact = this._evaluateTrainExact(tr, evalT, dayShift);
        if (exact) return exact;
      }
      const list = this.evaluateAllInstancesAt(tr, tMin);
      return list.length > 0 ? list[0] : null;
    }

    enterLiveMode() {
      this.active = true;
      if (!this.ridingTrainId) {
        if (this.playerMinorIdx !== null && this.minorMetaByIdx[this.playerMinorIdx]) {
          this.playerLat = this.minorMetaByIdx[this.playerMinorIdx].lat; this.playerLon = this.minorMetaByIdx[this.playerMinorIdx].lon;
        } else {
          const st = this.data.stations[this.playerHub] || this.data.stations['東京'];
          if (st) { this.playerLat = st.lat; this.playerLon = st.lon; }
        }
      }
      this._updateAllSnapshots(); this._lastRenderedBoardSig = ''; this.renderPanel(); this.refreshHud();
      if (this.viewer.windowView) { if (!this.viewer.windowView.visible) this.viewer.windowView.setVisible(true); this.viewer.windowView.skyMode = 'auto'; this.viewer.windowView.resize(); }
      this.viewer.flyTo(35.35, 138.1, Math.max(105, Math.min(155, this.viewer.viewW / 6.2)));
      if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🕰️ 24hダイヤ v14 完全版', `祝・全国全${this.schedule.lines.length}路線・全5,314駅・計${this.schedule.trains.length.toLocaleString()}本！無人駅乗降＆全5,314駅発着の全国乗換検索に完全対応！`, 'ticker-tour', '#059669', 6.5);
    }
    leaveLiveMode() { this.active = false; }
    setTimeRate(rate) {
      this.timeRate = rate;
      document.querySelectorAll('#liveHudBar [data-lrate]').forEach((b) => b.classList.toggle('active', Number(b.dataset.lrate) === rate));
      this.refreshHud();
    }
    setSimTime(targetMin) {
      if (this.liveChase && this.liveChase.active && !this.liveChase.finished) {
        if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🚨 鬼ごっこ中', '実ダイヤ鬼ごっこ中はタイムスライダーによる時間操作はできません！', 'ticker-danger', '#dc2626', 3.2);
        return;
      }
      this.simMin = ((targetMin % 1440) + 1440) % 1440;
      this.ridingTrainId = null; this.plannedAlightHub = null; this.plannedAlightMinorIdx = null; this.reservedBoardTrainId = null;
      this._updateAllSnapshots(); this.refreshHud(); this._lastRenderedBoardSig = ''; this.renderPanel();
    }
    warpPlayerToHub(hubKey, optionalMin = null) {
      if (!this.data.stations[hubKey]) return;
      if (this.liveChase && this.liveChase.active && !this.liveChase.finished) {
        if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🚨 鬼ごっこ中', '実ダイヤ鬼ごっこ中は駅ワープ不可！実列車に乗って移動してください！', 'ticker-danger', '#dc2626', 3.2);
        return;
      }
      this.ridingTrainId = null; this.plannedAlightHub = null; this.plannedAlightMinorIdx = null; this.reservedBoardTrainId = null;
      this.playerMinorIdx = null; this.playerHub = hubKey;
      this.playerLat = this.data.stations[hubKey].lat; this.playerLon = this.data.stations[hubKey].lon;
      this._syncActiveAreaForHub(hubKey);
      if (typeof optionalMin === 'number') this.simMin = ((optionalMin % 1440) + 1440) % 1440;
      this.searchFrom = hubKey;
      this._updateAllSnapshots();
      this.viewer.flyTo(this.playerLat, this.playerLon, Math.max(135, this.viewer.zoom));
      this.viewer.audio.playClick(); this.refreshHud(); this._lastRenderedBoardSig = ''; this.renderPanel();
    }
    warpPlayerToMinorStation(stIdx, optionalMin = null) {
      if (this.liveChase && this.liveChase.active && !this.liveChase.finished) {
        if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🚨 鬼ごっこ中', '実ダイヤ鬼ごっこ中は駅ワープ不可！実列車に乗って移動してください！', 'ticker-danger', '#dc2626', 3.2);
        return;
      }
      const allSt = window.JNR_1981_ALL_STATIONS, row = allSt && allSt.all && allSt.all[stIdx];
      if (row && row[5] === -1 && this.data.stations[row[4]]) { this.warpPlayerToHub(row[4], optionalMin); return; }
      const meta = this.minorMetaByIdx[stIdx]; if (!meta) return;
      this.ridingTrainId = null; this.plannedAlightHub = null; this.plannedAlightMinorIdx = null; this.reservedBoardTrainId = null;
      this.playerMinorIdx = stIdx; this.playerHub = meta.u; this.playerLat = meta.lat; this.playerLon = meta.lon;
      this._syncActiveAreaForHub(meta.u);
      if (meta.lineId && this.lineMetaById[meta.lineId]) this.selectedLineId = meta.lineId;
      if (typeof optionalMin === 'number') this.simMin = ((optionalMin % 1440) + 1440) % 1440;
      this.searchFrom = `minor:${stIdx}`;
      this._updateAllSnapshots();
      this.viewer.flyTo(this.playerLat, this.playerLon, Math.max(185, this.viewer.zoom));
      this.viewer.audio.playClick();
      const uL = this.data.stations[meta.u] ? this.data.stations[meta.u].label : meta.u, vL = this.data.stations[meta.v] ? this.data.stations[meta.v].label : meta.v;
      if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🚉 中間・無人駅ホーム', `『${meta.name}駅』（${uL}〜${vL}間）のホームに立ちました！普通・混合列車に乗降できます。`, 'ticker-tour', '#0284c7', 4.5);
      this.refreshHud(); this._lastRenderedBoardSig = ''; this.renderPanel();
    }
    toggleReserveBoard(trainId) {
      if (this.reservedBoardTrainId === trainId) this.reservedBoardTrainId = null;
      else {
        this.reservedBoardTrainId = trainId;
        const tr = this.trainById[trainId];
        if (tr && this.viewer.setLiveTicker) this.viewer.setLiveTicker('🔔 乗車予約完了', `『${tr.no} ${tr.name}』を乗車予約！早送りしても到着直前で自動減速＆ホーム飛び乗りします！`, 'ticker-gold', '#0284c7', 4.2);
      }
      this.viewer.audio.playClick(); this._lastRenderedBoardSig = ''; this.renderPanel();
    }

    update(dt) {
      if (!this.active || !this.schedule) return;
      if (this.timeRate > 0) {
        const prevAbs = (this.dayCount - 1) * 1440 + this.simMin;
        this.simMin += (dt * this.timeRate) / 60.0;
        if (this.simMin >= 1440) { this.simMin -= 1440; this.dayCount += 1; }
        const nowAbs = (this.dayCount - 1) * 1440 + this.simMin;
        if (this.ridingTrainId) this._tickRidingTrain(prevAbs, nowAbs);
        else this._tickPlatformReservation();
      }
      this._updateAllSnapshots();
      if (this.liveChase && this.liveChase.active && !this.liveChase.finished) this.liveChase.update();

      if (this.ridingTrainId) {
        const trRide = this.trainById[this.ridingTrainId], snap = trRide ? this.evaluateTrainAt(trRide, this.simMin) : null;
        if (snap) {
          this.playerLat = snap.lat; this.playerLon = snap.lon; this.playerAngle = snap.angle;
          if (snap.curHub) this.playerHub = snap.curHub;
          if (this.followPlayer) { this.viewer.camLat += (this.playerLat - this.viewer.camLat) * 0.14; this.viewer.camLon += (this.playerLon - this.viewer.camLon) * 0.14; }
          if (snap.state === 'terminated') {
            const endHub = snap.curHub;
            this._completeAlight(endHub, `🏁 終点・${this.data.stations[endHub].label}駅に到着し、『${snap.train.name}』を下車しました！`);
          }
        } else {
          const tr = this.trainById[this.ridingTrainId];
          const endHub = tr ? tr.stops[tr.stops.length - 1].st : this.playerHub;
          this._completeAlight(endHub, `🏁 終点・${this.data.stations[endHub].label}駅に到着し下車しました！`);
        }
      }
      this._uiSyncAccum += dt;
      if (this._uiSyncAccum >= 0.35) {
        this._uiSyncAccum = 0;
        this.refreshHud();
        if (this.panelTab === 'home') this._renderHomePane(false);
        else if (this.panelTab === 'diagram') this._drawDiagramCanvas();
        else if (this.panelTab === 'chase' && this.liveChase && this.liveChase.active) this._renderChasePane();
      }
    }

    _edgeKm(u, v) {
      const ek = canonEdge(u, v);
      if (this.routeFinder && this.routeFinder.edgeKmCache && this.routeFinder.edgeKmCache[ek]) return this.routeFinder.edgeKmCache[ek];
      const sa = this.data.stations[u], sb = this.data.stations[v];
      return (sa && sb) ? Math.max(1.2, Math.hypot((sb.lat - sa.lat) * 111, (sb.lon - sa.lon) * 88) * 1.15) : 5.0;
    }
    _calcExactRideKm(tr, bStopIdx, bFrac, aEdgeIdx, aFrac) {
      if (!tr || !tr.stops || tr.stops.length < 2) return 0;
      const cumAt = (idx, frac) => {
        let sum = 0; const lim = Math.max(0, Math.min(tr.stops.length - 1, idx));
        for (let i = 0; i < lim; i++) sum += this._edgeKm(tr.stops[i].st, tr.stops[i + 1].st);
        if (frac > 0 && lim < tr.stops.length - 1) sum += frac * this._edgeKm(tr.stops[lim].st, tr.stops[lim + 1].st);
        return sum;
      };
      return Math.max(0.5, Math.round(Math.max(0, cumAt(aEdgeIdx, aFrac) - cumAt(bStopIdx, bFrac)) * 10) / 10);
    }
    _findMinorTargetOnTrain(tr, stIdx, minEvalT = -1e9) {
      if (!tr || (tr.type !== 'local' && tr.type !== 'mixed')) return null;
      const meta = this.minorMetaByIdx[stIdx]; if (!meta) return null;
      for (let i = Math.max(0, this.ridingBoardStopIdx || 0); i < tr.stops.length - 1; i++) {
        const fh = tr.stops[i].st, th = tr.stops[i + 1].st, fwd = (fh === meta.u && th === meta.v), rev = (fh === meta.v && th === meta.u);
        if (!fwd && !rev) continue;
        const sDep = tr.stops[i].dep, sArr = tr.stops[i + 1].arr; if (sArr <= sDep) continue;
        const frac = fwd ? (meta.permille / 1000) : (1 - meta.permille / 1000);
        if (i === this.ridingBoardStopIdx && this.ridingBoardMinorIdx !== null && frac <= (this.ridingBoardEdgeFrac || 0) + 0.002) continue;
        const evalT = sDep + (sArr - sDep) * frac; if (evalT < minEvalT - 0.5) continue;
        return { edgeIdx: i, frac, evalT, meta };
      }
      return null;
    }
    _tickPlatformReservation() {
      let targetTrId = this.reservedBoardTrainId;
      if (!targetTrId && this.planLegs.length > 0) {
        const leg = this.playerMinorIdx !== null ? this.planLegs.find((p) => p.boardMinorIdx === this.playerMinorIdx) : this.planLegs.find((p) => p.boardMinorIdx == null && p.boardHub === this.playerHub);
        if (leg) targetTrId = leg.trainId;
      }
      if (!targetTrId) return;
      const hit = this.getCurrentPlatformArrivals(this.simMin, 20).find((a) => a.train.id === targetTrId);
      if (!hit) return;
      if (hit.waitMin <= 3.5 && this.timeRate > 60) this.setTimeRate(60);
      if (hit.canBoardNow) {
        if (this.reservedBoardTrainId === targetTrId && this.autoBoardReserved) { this.reservedBoardTrainId = null; this.boardRealTrain(targetTrId); }
        else if (this.timeRate > 15 && this._lastSlowedForId !== targetTrId) { this._lastSlowedForId = targetTrId; this.setTimeRate(15); if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🔔 計画便が入線！', `${hit.train.no} ${hit.train.name} がホームに到着！`, 'ticker-gold', '#059669', 4.8); }
      }
    }
    _tickRidingTrain(prevAbs, nowAbs) {
      const tr = this.trainById[this.ridingTrainId]; if (!tr) { this.ridingTrainId = null; return; }
      const snap = this.evaluateTrainAt(tr, this.simMin), evalPrev = prevAbs - this.ridingBaseAbs, evalNow = nowAbs - this.ridingBaseAbs;
      if (this.plannedAlightMinorIdx !== null) {
        const mTarget = this._findMinorTargetOnTrain(tr, this.plannedAlightMinorIdx, evalPrev - 1.5);
        if (mTarget) {
          if (mTarget.evalT - evalNow > 0 && mTarget.evalT - evalNow <= 3.5 && this.timeRate > 60) this.setTimeRate(60);
          if (evalPrev < mTarget.evalT + 0.6 && evalNow >= mTarget.evalT) {
            const arriveAbs = this.ridingBaseAbs + mTarget.evalT;
            this.dayCount = Math.max(1, Math.floor(arriveAbs / 1440) + 1); this.simMin = ((arriveAbs % 1440) + 1440) % 1440;
            this._completeAlightMinor(this.plannedAlightMinorIdx, mTarget, `🚪 予定通り中間駅『${mTarget.meta.name}駅』で途中下車しました！（現在 ${fmtMin(this.simMin)}）`);
            if (this.timeRate > 60) this.setTimeRate(60);
            return;
          }
        }
      }
      if (!this.plannedAlightHub) return;
      const targetStop = tr.stops.find((st, idx) => idx > this.ridingBoardStopIdx && !st.pass && st.st === this.plannedAlightHub);
      if (!targetStop) return;
      if (targetStop.arr - evalNow > 0 && targetStop.arr - evalNow <= 3.5 && this.timeRate > 60) this.setTimeRate(60);
      const arrivedNow = (snap && snap.state === 'stopped' && snap.curHub === this.plannedAlightHub && snap.stopIdx > this.ridingBoardStopIdx) || (evalPrev < targetStop.dep && evalNow >= targetStop.arr);
      if (arrivedNow) {
        const arriveAbs = this.ridingBaseAbs + targetStop.arr + 0.3;
        this.dayCount = Math.max(1, Math.floor(arriveAbs / 1440) + 1); this.simMin = ((arriveAbs % 1440) + 1440) % 1440;
        const stLbl = this.data.stations[this.plannedAlightHub] ? this.data.stations[this.plannedAlightHub].label : this.plannedAlightHub;
        this._completeAlight(this.plannedAlightHub, `🚪 予定通り『${stLbl}駅』で下車しました！（現在 ${fmtMin(this.simMin)}）`);
        if (this.timeRate > 60) this.setTimeRate(60);
      }
    }
    _completeAlight(hubKey, toastMsg) {
      const tr = this.trainById[this.ridingTrainId], boardHub = this.ridingBoardHub, boardIdx = this.ridingBoardStopIdx, boardMinorIdx = this.ridingBoardMinorIdx, boardFrac = boardMinorIdx !== null ? (this.ridingBoardEdgeFrac || 0) : 0;
      this.ridingTrainId = null; this.ridingBoardHub = null; this.ridingBoardMinorIdx = null; this.ridingBoardEdgeFrac = 0; this.plannedAlightHub = null; this.plannedAlightMinorIdx = null;
      this.playerMinorIdx = null; this.playerHub = hubKey;
      const st = this.data.stations[hubKey]; if (st) { this.playerLat = st.lat; this.playerLon = st.lon; }
      let costNote = '';
      if (tr && this.ledger && (boardMinorIdx !== null || (boardHub && boardHub !== hubKey))) {
        let alightIdx = tr.stops.findIndex((x, i) => i > boardIdx && x.st === hubKey); if (alightIdx < 0) alightIdx = tr.stops.length - 1;
        const segKm = this._calcExactRideKm(tr, boardIdx, boardFrac, alightIdx, 0);
        const fromLbl = (boardMinorIdx !== null && this.minorMetaByIdx[boardMinorIdx]) ? this.minorMetaByIdx[boardMinorIdx].name : (this.data.stations[boardHub] ? this.data.stations[boardHub].label : boardHub);
        const paid = this.ledger.recordRideCost(tr, segKm, fromLbl, st ? st.label : hubKey, fmtMin(this.simMin));
        costNote = `｜精算 −¥${paid.total.toLocaleString()}（${segKm.toFixed(1)}km・残¥${this.ledger.money.toLocaleString()}）`;
      }
      if (tr) { this.rideLog.unshift({ time: fmtMin(this.simMin), trainName: tr.name, no: tr.no, alightHub: st ? st.label : hubKey }); if (this.rideLog.length > 20) this.rideLog.length = 20; }
      const nextLeg = this.planLegs.find((p) => p.boardMinorIdx == null && p.boardHub === hubKey); if (nextLeg) this.reservedBoardTrainId = nextLeg.trainId;
      this.viewer.audio.playLocalChime();
      if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🚪 下車・精算完了', toastMsg + costNote, 'ticker-tour', '#059669', 5.2);
      this._lastRenderedBoardSig = ''; this.renderPanel(); this.refreshHud();
    }
    _completeAlightMinor(stIdx, target, toastMsg) {
      const tr = this.trainById[this.ridingTrainId], meta = (target && target.meta) || this.minorMetaByIdx[stIdx], boardHub = this.ridingBoardHub, boardIdx = this.ridingBoardStopIdx, boardMinorIdx = this.ridingBoardMinorIdx, boardFrac = boardMinorIdx !== null ? (this.ridingBoardEdgeFrac || 0) : 0;
      this.ridingTrainId = null; this.ridingBoardHub = null; this.ridingBoardMinorIdx = null; this.ridingBoardEdgeFrac = 0; this.plannedAlightHub = null; this.plannedAlightMinorIdx = null;
      this.playerMinorIdx = stIdx; if (meta) { this.playerHub = meta.u; this.playerLat = meta.lat; this.playerLon = meta.lon; }
      let costNote = '';
      if (tr && this.ledger && meta && target && boardMinorIdx !== stIdx) {
        const segKm = this._calcExactRideKm(tr, boardIdx, boardFrac, target.edgeIdx, target.frac);
        const fromLbl = (boardMinorIdx !== null && this.minorMetaByIdx[boardMinorIdx]) ? this.minorMetaByIdx[boardMinorIdx].name : (this.data.stations[boardHub] ? this.data.stations[boardHub].label : boardHub);
        const paid = this.ledger.recordRideCost(tr, segKm, fromLbl, meta.name, fmtMin(this.simMin));
        costNote = `｜精算 −¥${paid.total.toLocaleString()}（${segKm.toFixed(1)}km・残¥${this.ledger.money.toLocaleString()}）`;
      }
      if (tr && meta) { this.rideLog.unshift({ time: fmtMin(this.simMin), trainName: tr.name, no: tr.no, alightHub: meta.name }); if (this.rideLog.length > 20) this.rideLog.length = 20; }
      this.viewer.audio.playLocalChime();
      if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🚪 無人・中間駅 下車精算', toastMsg + costNote, 'ticker-tour', '#059669', 5.2);
      this._lastRenderedBoardSig = ''; this.renderPanel(); this.refreshHud();
    }
    _updateAllSnapshots() {
      const out = [];
      if (!this.schedule) return;
      for (const tr of this.schedule.trains) { const snaps = this.evaluateAllInstancesAt(tr, this.simMin); for (let k = 0; k < snaps.length; k++) out.push(snaps[k]); }
      this.activeSnapshots = out;
    }

    getWindowViewState() {
      const tr = this.ridingTrainId ? this.trainById[this.ridingTrainId] : null, snap = tr ? this.evaluateTrainAt(tr, this.simMin) : null;
      const hubObj = this.data.stations[this.playerHub] || this.data.stations['東京'], curEkiben = this.ledger ? this.ledger.lastEkiben : null;
      const lblOf = (hk) => (this.data.stations[hk] ? this.data.stations[hk].label : (hk || ''));
      if (tr && snap) {
        const nextStKey = tr.stops[snap.nextStopIdx] ? tr.stops[snap.nextStopIdx].st : this.playerHub, nextStLbl = lblOf(nextStKey);
        const moving = snap.state === 'running' && this.timeRate > 0, isFerry = tr.type === 'ferry', isShinkansen = tr.type === 'shinkansen';
        let subName = snap.curHub ? lblOf(snap.curHub) : lblOf(snap.edgeFrom), prevName = lblOf(snap.edgeFrom), nextName = nextStLbl;
        if (!isFerry && !isShinkansen && snap.edgeFrom && snap.edgeTo) {
          const minors = this.getOrderedMinorStations(snap.edgeFrom, snap.edgeTo);
          const chain = [{ name: lblOf(snap.edgeFrom), frac: 0 }].concat(minors.map((m) => ({ name: m.name, frac: m.frac }))).concat([{ name: lblOf(snap.edgeTo), frac: 1 }]);
          if (snap.state === 'stopped' || snap.state === 'terminated') {
            subName = lblOf(snap.curHub || snap.edgeFrom);
            if (snap.stopIdx > 0) { const pH = tr.stops[snap.stopIdx - 1].st, pM = this.getOrderedMinorStations(pH, snap.curHub || snap.edgeFrom); prevName = pM.length > 0 ? pM[pM.length - 1].name : lblOf(pH); } else prevName = '';
            nextName = chain.length > 1 ? chain[1].name : (snap.stopIdx < tr.stops.length - 1 ? nextStLbl : '');
          } else {
            const f = Math.max(0, Math.min(1, snap.edgeFrac || 0)); let bestK = 0, bestDiff = 999;
            for (let k = 0; k < chain.length; k++) { const df = Math.abs(chain[k].frac - f); if (df < bestDiff) { bestDiff = df; bestK = k; } }
            subName = chain[bestK].name;
            if (bestK > 0) prevName = chain[bestK - 1].name;
            else if (snap.stopIdx > 0) { const pH = tr.stops[snap.stopIdx - 1].st, pM = this.getOrderedMinorStations(pH, snap.edgeFrom); prevName = pM.length > 0 ? pM[pM.length - 1].name : lblOf(pH); } else prevName = '';
            if (bestK < chain.length - 1) nextName = chain[bestK + 1].name;
            else if (snap.stopIdx + 1 < tr.stops.length - 1) { const nH = tr.stops[snap.stopIdx + 2].st, nM = this.getOrderedMinorStations(snap.edgeTo, nH); nextName = nM.length > 0 ? nM[0].name : lblOf(nH); } else nextName = '';
          }
        }
        const nextStopDisp = ((tr.type === 'local' || tr.type === 'mixed') && snap.state === 'running' && nextName) ? nextName : nextStLbl;
        return { lat: snap.lat, lon: snap.lon, angle: snap.angle || 0, moving, speed: moving ? Math.max(0.6, Math.min(18, (this.timeRate / 60) * 1.4)) : 0, isFerry, curStationKey: snap.curHub || snap.edgeFrom, subStationName: subName, prevStationName: prevName, nextStationName: nextName, title: `🕰️${fmtMin(this.simMin)} ${tr.no} ${tr.name}（${isFerry ? '着港' : '次停車'}：${nextStopDisp}）`, ekiben: curEkiben };
      }
      if (this.playerMinorIdx !== null && this.minorMetaByIdx[this.playerMinorIdx]) {
        const meta = this.minorMetaByIdx[this.playerMinorIdx], minors = this.getOrderedMinorStations(meta.u, meta.v), pos = minors.findIndex((m) => m.stIdx === meta.stIdx);
        return { lat: meta.lat, lon: meta.lon, angle: 0, moving: false, speed: 0, isFerry: false, curStationKey: meta.u, subStationName: meta.name, prevStationName: pos > 0 ? minors[pos - 1].name : lblOf(meta.u), nextStationName: (pos >= 0 && pos < minors.length - 1) ? minors[pos + 1].name : lblOf(meta.v), title: `🕰️${fmtMin(this.simMin)} 🚉 ${meta.name}駅（中間・無人駅）ホーム待機中`, ekiben: curEkiben };
      }
      return { lat: this.playerLat, lon: this.playerLon, angle: 0, moving: false, speed: 0, isFerry: false, curStationKey: this.playerHub, subStationName: hubObj ? hubObj.label : this.playerHub, prevStationName: '', nextStationName: '', title: `🕰️${fmtMin(this.simMin)} 🚉 ${hubObj ? hubObj.label : this.playerHub}駅 ホーム待機中`, ekiben: curEkiben };
    }
    getStationArrivals(hubKey, refMin = this.simMin, horizonMin = 360) {
      if (!this.schedule) return [];
      const list = [];
      for (const tr of this.schedule.trains) {
        const stops = tr.stops;
        for (let i = 0; i < stops.length - 1; i++) {
          const st = stops[i]; if (st.st !== hubKey || st.pass) continue;
          for (const shift of [0, -1440, -2880, 1440]) {
            const arr = st.arr + shift, dep = st.dep + shift, waitToDep = dep - refMin;
            if (waitToDep < -0.15 || waitToDep > horizonMin) continue;
            const canBoardNow = refMin >= (i === 0 ? dep - 3.0 : arr - 1.2) && refMin <= dep + 0.2;
            let nextStopIdx = i + 1; while (nextStopIdx < stops.length - 1 && stops[nextStopIdx].pass) nextStopIdx++;
            const nextStopHub = stops[nextStopIdx].st, termHub = stops[stops.length - 1].st;
            list.push({ train: tr, stopIdx: i, shift, arrMin: arr, depMin: dep, exactDepMin: dep, waitMin: Math.max(0, waitToDep), canBoardNow, event: st.event || '', nextStopHub, nextStopLabel: this.data.stations[nextStopHub] ? this.data.stations[nextStopHub].label : nextStopHub, termHub, termLabel: this.data.stations[termHub] ? this.data.stations[termHub].label : termHub, lineName: this.lineMetaById[tr.lineIds[0]] ? this.lineMetaById[tr.lineIds[0]].name : '', isMinorBoard: false });
            break;
          }
        }
      }
      list.sort((a, b) => (a.canBoardNow !== b.canBoardNow ? (a.canBoardNow ? -1 : 1) : a.depMin - b.depMin));
      return list;
    }
    getMinorStationArrivals(stIdx, refMin = this.simMin, horizonMin = 360) {
      const meta = this.minorMetaByIdx[stIdx]; if (!meta || !this.schedule) return [];
      const list = [];
      for (const tr of this.schedule.trains) {
        if (tr.type !== 'local' && tr.type !== 'mixed') continue;
        const stops = tr.stops;
        for (let i = 0; i < stops.length - 1; i++) {
          const fh = stops[i].st, th = stops[i + 1].st, fwd = (fh === meta.u && th === meta.v), rev = (fh === meta.v && th === meta.u);
          if (!fwd && !rev) continue;
          const sDep = stops[i].dep, sArr = stops[i + 1].arr; if (sArr <= sDep) continue;
          const edgeFrac = fwd ? (meta.permille / 1000) : (1 - meta.permille / 1000), rawMin = sDep + (sArr - sDep) * edgeFrac;
          for (const shift of [0, -1440, -2880, 1440]) {
            const passMin = rawMin + shift, dep = passMin + 0.35, waitToDep = dep - refMin;
            if (waitToDep < -0.15 || waitToDep > horizonMin) continue;
            const canBoardNow = refMin >= passMin - 1.2 && refMin <= dep + 0.25;
            const ordM = this.getOrderedMinorStations(fh, th), mPos = ordM.findIndex((m) => m.stIdx === stIdx), nxtM = (mPos >= 0 && mPos + 1 < ordM.length) ? ordM[mPos + 1] : null;
            let nextStopIdx = i + 1; while (nextStopIdx < stops.length - 1 && stops[nextStopIdx].pass) nextStopIdx++;
            const nextStopHub = stops[nextStopIdx].st, termHub = stops[stops.length - 1].st;
            list.push({ train: tr, stopIdx: i, edgeFrac, shift, arrMin: Math.round(passMin), depMin: Math.round(passMin), exactDepMin: passMin, waitMin: Math.max(0, passMin - refMin), canBoardNow, event: '', nextStopHub, nextStopLabel: nxtM ? nxtM.name : (this.data.stations[nextStopHub] ? this.data.stations[nextStopHub].label : nextStopHub), termHub, termLabel: this.data.stations[termHub] ? this.data.stations[termHub].label : termHub, lineName: this.lineMetaById[tr.lineIds[0]] ? this.lineMetaById[tr.lineIds[0]].name : '', isMinorBoard: true });
            break;
          }
        }
      }
      list.sort((a, b) => (a.canBoardNow !== b.canBoardNow ? (a.canBoardNow ? -1 : 1) : a.exactDepMin - b.exactDepMin));
      return list;
    }
    getCurrentPlatformArrivals(refMin = this.simMin, horizonMin = 360) {
      return this.playerMinorIdx !== null ? this.getMinorStationArrivals(this.playerMinorIdx, refMin, horizonMin) : this.getStationArrivals(this.playerHub, refMin, horizonMin);
    }
    boardRealTrain(trainId) {
      const tr = this.trainById[trainId]; if (!tr) return;
      const hit = this.getCurrentPlatformArrivals(this.simMin, 15).find((a) => a.train.id === trainId);
      if (!hit || !hit.canBoardNow) { if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('⚠️ 乗車不可', `『${tr.name}』はまだ到着前か発車済です！`, 'ticker-danger', '#dc2626', 4.0); return; }
      let boardStationLbl = this.getCurrentStationLabel(), matchedPlan = null;
      if (hit.isMinorBoard && this.playerMinorIdx !== null) {
        const bMinor = this.playerMinorIdx, mMeta = this.minorMetaByIdx[bMinor]; if (mMeta) boardStationLbl = mMeta.name;
        this.ridingTrainId = tr.id; this.ridingBoardHub = tr.stops[hit.stopIdx].st; this.ridingBoardMinorIdx = bMinor;
        this.ridingBoardStopIdx = hit.stopIdx; this.ridingBoardEdgeFrac = hit.edgeFrac; this.ridingBaseAbs = (this.dayCount - 1) * 1440 + hit.shift;
        this.playerMinorIdx = null; matchedPlan = this.planLegs.find((p) => p.trainId === tr.id && p.boardMinorIdx === bMinor);
      } else {
        const bStopRaw = tr.stops[hit.stopIdx], bDayShift = Math.round(((bStopRaw ? bStopRaw.dep : this.simMin) - this.simMin) / 1440) * 1440;
        this.ridingTrainId = tr.id; this.ridingBoardHub = this.playerHub; this.ridingBoardMinorIdx = null; this.ridingBoardEdgeFrac = 0;
        this.ridingBoardStopIdx = hit.stopIdx; this.ridingBaseAbs = (this.dayCount - 1) * 1440 - bDayShift;
        matchedPlan = this.planLegs.find((p) => p.trainId === tr.id && p.boardMinorIdx == null && p.boardHub === this.playerHub);
      }
      this.plannedAlightHub = null; this.plannedAlightMinorIdx = null; this.reservedBoardTrainId = null;
      if (matchedPlan) { if (typeof matchedPlan.alightMinorIdx === 'number') this.plannedAlightMinorIdx = matchedPlan.alightMinorIdx; else if (matchedPlan.alightHub) this.plannedAlightHub = matchedPlan.alightHub; }
      if (this.viewer.windowView) { this.viewer.windowView.setCarriage(tr.car || 'kiha', true); if (!this.viewer.windowView.visible) this.viewer.windowView.setVisible(true); }
      if (this.timeRate <= 0) this.setTimeRate(60);
      if (tr.type === 'ferry') this.viewer.audio.playFerryHorn(); else if (tr.type === 'shinkansen' || tr.type === 'ltd' || tr.type === 'bluetrain') this.viewer.audio.playLimitedChime(); else if (this.viewer.audio.playDepartureBell) this.viewer.audio.playDepartureBell(); else this.viewer.audio.playLocalChime();
      if (this.liveChase && this.liveChase.active && !this.liveChase.finished) this.liveChase.onPlayerBoardedTrain(tr);
      const alightHint = this.plannedAlightMinorIdx !== null && this.minorMetaByIdx[this.plannedAlightMinorIdx] ? `（行程メモ連携：${this.minorMetaByIdx[this.plannedAlightMinorIdx].name}駅で自動下車予約）` : (this.plannedAlightHub && this.data.stations[this.plannedAlightHub] ? `（行程メモ連携：${this.data.stations[this.plannedAlightHub].label}駅で自動下車予約）` : '');
      if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🚃 乗車成功！', `${fmtMin(this.simMin)} ${boardStationLbl}駅発 ${tr.no} ${tr.name}（${tr.dest}行）へ乗車しました！${alightHint}`, 'ticker-gold', '#d97706', 5.0);
      this._lastRenderedBoardSig = ''; this.renderPanel(); this.refreshHud();
    }
    jumpToTrainArrival(trainId) {
      if (this.ridingTrainId) return;
      const arrivals = this.getCurrentPlatformArrivals(this.simMin, 720), target = trainId ? arrivals.find((a) => a.train.id === trainId) : arrivals[0];
      if (!target) return;
      const targetTime = target.isMinorBoard ? Math.max(this.simMin, target.exactDepMin - 0.15) : Math.max(this.simMin, target.depMin - 1.0), deltaWait = targetTime - this.simMin;
      if (this.liveChase && this.liveChase.active && !this.liveChase.finished && deltaWait > 0) {
        let rem = deltaWait;
        while (rem > 0.01 && !this.liveChase.finished) { const step = Math.min(2.0, rem); rem -= step; this.simMin += step; if (this.simMin >= 1440) { this.simMin -= 1440; this.dayCount += 1; } this._updateAllSnapshots(); this.liveChase.update(); }
        if (this.liveChase.finished) return;
      } else {
        const prev = this.simMin; if (targetTime >= 1440) this.dayCount += Math.floor(targetTime / 1440);
        this.simMin = ((targetTime % 1440) + 1440) % 1440; if (this.simMin < prev && targetTime < 1440) this.dayCount += 1;
        this._updateAllSnapshots();
      }
      if (this.viewer.audio.playDepartureBell) this.viewer.audio.playDepartureBell(); else this.viewer.audio.playClick();
      if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🔔 まもなく発車', `${fmtMin(this.simMin)} ${this.getCurrentStationLabel()}駅ホームへ『${target.train.name}』が到着しました！`, 'ticker-gold', '#059669', 4.5);
      this._lastRenderedBoardSig = ''; this.renderPanel(); this.refreshHud();
    }
    setPlannedAlight(hubKey) {
      if (!this.ridingTrainId) return;
      const tr = this.trainById[this.ridingTrainId]; if (!tr) return;
      const snap = this.evaluateTrainAt(tr, this.simMin);
      if (snap && snap.state === 'stopped' && snap.curHub === hubKey) { this._completeAlight(hubKey, `🚪 ${this.data.stations[hubKey].label}駅で下車しました！`); return; }
      this.plannedAlightMinorIdx = null; this.plannedAlightHub = hubKey; this.viewer.audio.playClick();
      if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('📌 下車予約', `${this.data.stations[hubKey] ? this.data.stations[hubKey].label : hubKey}駅へ到着したら自動減速＆下車します`, 'ticker-tour', '#0284c7', 3.5);
      this._lastRenderedBoardSig = ''; this.renderPanel();
    }
    setPlannedAlightMinor(stIdx) {
      if (!this.ridingTrainId) return;
      const tr = this.trainById[this.ridingTrainId], meta = this.minorMetaByIdx[stIdx]; if (!tr || !meta) return;
      if (tr.type !== 'local' && tr.type !== 'mixed') { if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('⚠️ 優等通過駅', `『${tr.name}』は${meta.name}駅を通過します`, 'ticker-danger', '#dc2626', 4.0); return; }
      const snap = this.evaluateTrainAt(tr, this.simMin), target = this._findMinorTargetOnTrain(tr, stIdx, snap ? snap.evalT : 0);
      if (!target) { if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('⚠️ ルート外', `『${meta.name}駅』は今後の走行区間上にありません`, 'ticker-danger', '#dc2626', 3.8); return; }
      if (snap && Math.abs(target.evalT - snap.evalT) <= 0.35) { this._completeAlightMinor(stIdx, target, `🚪 中間駅『${meta.name}駅』で途中下車しました！`); return; }
      this.plannedAlightHub = null; this.plannedAlightMinorIdx = stIdx; this.viewer.audio.playClick();
      if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('📌 無人駅下車予約', `『${meta.name}駅』（${fmtMin(target.evalT)}頃着）で途中下車します！`, 'ticker-tour', '#0284c7', 3.8);
      this._lastRenderedBoardSig = ''; this.renderPanel();
    }
    jumpToNextStopWhileRiding() {
      if (!this.ridingTrainId) return;
      const tr = this.trainById[this.ridingTrainId]; if (!tr) return;
      const snap = this.evaluateTrainAt(tr, this.simMin); if (!snap) return;
      if (this.plannedAlightMinorIdx !== null) {
        const mTarget = this._findMinorTargetOnTrain(tr, this.plannedAlightMinorIdx, snap.evalT);
        if (mTarget) {
          const nextAbs = (this.dayCount - 1) * 1440 + this.simMin + Math.max(0, mTarget.evalT - snap.evalT);
          this.dayCount = Math.max(1, Math.floor(nextAbs / 1440) + 1); this.simMin = ((nextAbs % 1440) + 1440) % 1440;
          this._updateAllSnapshots();
          this._completeAlightMinor(this.plannedAlightMinorIdx, mTarget, `🚉 中間駅『${mTarget.meta.name}駅』に到着し途中下車しました！（${fmtMin(this.simMin)}）`);
          return;
        }
      }
      const targetHub = this.plannedAlightHub || tr.stops[snap.nextStopIdx].st;
      const stopEntry = tr.stops.find((st, idx) => idx >= snap.stopIdx && !st.pass && st.st === targetHub);
      if (!stopEntry) return;
      const jumpM = stopEntry.arr + 0.2, deltaRun = Math.max(0, jumpM - snap.evalT);
      if (this.liveChase && this.liveChase.active && !this.liveChase.finished && deltaRun > 0) {
        let rem = deltaRun;
        while (rem > 0.01 && !this.liveChase.finished) { const step = Math.min(2.0, rem); rem -= step; this.simMin += step; if (this.simMin >= 1440) { this.simMin -= 1440; this.dayCount += 1; } this._updateAllSnapshots(); const curSnap = this.activeSnapshots.find((x) => x.train.id === this.ridingTrainId); if (curSnap) { this.playerLat = curSnap.lat; this.playerLon = curSnap.lon; if (curSnap.curHub) this.playerHub = curSnap.curHub; } this.liveChase.update(); }
        if (this.liveChase.finished) return;
      } else {
        const nextAbs = (this.dayCount - 1) * 1440 + this.simMin + deltaRun;
        this.dayCount = Math.max(1, Math.floor(nextAbs / 1440) + 1); this.simMin = ((nextAbs % 1440) + 1440) % 1440;
        this._updateAllSnapshots();
      }
      if (this.plannedAlightHub === targetHub || stopEntry === tr.stops[tr.stops.length - 1]) this._completeAlight(targetHub, `🚉 ${this.data.stations[targetHub] ? this.data.stations[targetHub].label : targetHub}駅に到着し下車しました！（${fmtMin(this.simMin)}）`);
      else { this.viewer.audio.playLocalChime(); this._lastRenderedBoardSig = ''; this.renderPanel(); this.refreshHud(); }
    }
    runRouteSearch() { if (!this.routeFinder) return; this.searchResults = this.routeFinder.searchRoutes(this.searchFrom, this.searchTo, this.searchTimeMin); this.viewer.audio.playClick(); this._renderSearchPane(); }
    applySearchResultToPlan(resIdx, startImmediately = false) {
      if (!this.searchResults || !this.searchResults[resIdx]) return;
      const r = this.searchResults[resIdx];
      this.planLegs = r.legs.map((l) => ({ trainId: l.train.id, boardHub: l.boardHub, alightHub: l.alightHub, boardMinorIdx: typeof l.boardMinorIdx === 'number' ? l.boardMinorIdx : null, alightMinorIdx: typeof l.alightMinorIdx === 'number' ? l.alightMinorIdx : null, boardFrac: l.boardFrac || 0, alightFrac: l.alightFrac || 0, boardLabel: l.boardLabel || null, alightLabel: l.alightLabel || null, depMin: l.depAbs, arrMin: l.arrAbs, km: l.km || null }));
      if (startImmediately) this.startFromPlanFirstLeg();
      else { this.panelTab = 'plan'; this.viewer.audio.playClick(); if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('📌 検索ルート登録', `${r.label}（${r.legs.length}本・計¥${r.totalCost.toLocaleString()}）を行程メモへ一括登録！`, 'ticker-gold', '#d97706', 4.5); this.renderPanel(); }
    }
    addTrainToPlan(trainId, boardHub = null, alightHub = null) {
      const tr = this.trainById[trainId]; if (!tr) return;
      const stopList = tr.stops.filter((s) => !s.pass); if (stopList.length < 2) return;
      let bIdx = 0;
      if (boardHub) { const f = stopList.findIndex((s) => s.st === boardHub); if (f >= 0 && f < stopList.length - 1) bIdx = f; }
      else if (this.planLegs.length > 0) { const f = stopList.findIndex((s) => s.st === this.planLegs[this.planLegs.length - 1].alightHub); if (f >= 0 && f < stopList.length - 1) bIdx = f; }
      else { const f = stopList.findIndex((s) => s.st === this.playerHub); if (f >= 0 && f < stopList.length - 1) bIdx = f; }
      let aIdx = stopList.length - 1;
      if (alightHub) { const fa = stopList.findIndex((s, i) => i > bIdx && s.st === alightHub); if (fa > bIdx) aIdx = fa; }
      this.planLegs.push({ trainId: tr.id, boardHub: stopList[bIdx].st, alightHub: stopList[aIdx].st });
      this.viewer.audio.playClick();
      if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('📌 行程メモ追加', `${tr.no} ${tr.name}（${this.data.stations[stopList[bIdx].st].label}➔${this.data.stations[stopList[aIdx].st].label}）を計画に追加！`, 'ticker-gold', '#d97706', 3.8);
      this.renderPanel();
    }

    loadPresetPlan(presetId) {
      if (!this.schedule) return;
      this.planLegs = [];
      const findTrain = (kw, depAfter, boardSt, alightSt) => {
        const cands = [];
        for (const tr of this.schedule.trains) {
          if (kw && !tr.name.includes(kw) && !tr.no.includes(kw)) continue;
          const b = tr.stops.find((s) => !s.pass && s.st === boardSt), a = tr.stops.find((s) => !s.pass && s.st === alightSt);
          if (!b || !a || tr.stops.indexOf(b) >= tr.stops.indexOf(a)) continue;
          if (b.dep >= depAfter) cands.push({ tr, dep: b.dep, arr: a.arr });
        }
        cands.sort((x, y) => x.dep - y.dep);
        return cands[0] || null;
      };
      if (presetId === 'sanin_824_longest') {
        const l1 = findTrain('824', 300, '門司', '福知山'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '門司', alightHub: '福知山' });
      } else if (presetId === 'sleeper_kii') {
        const l1 = findTrain('紀伊', 1230, '東京', '紀伊勝浦'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '東京', alightHub: '紀伊勝浦' });
      } else if (presetId === 'asashio3_amanohashidate') {
        const l1 = findTrain('あさしお3号', 510, '京都', '鳥取'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '京都', alightHub: '鳥取' });
      } else if (presetId === 'hikari1_hakata') {
        const l1 = findTrain('ひかり1号', 5 * 60 + 50, '東京', '博多'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '東京', alightHub: '博多' });
      } else if (presetId === 'fuji_24h_direct') {
        const l1 = findTrain('はやぶさ', 16 * 60 + 15, '東京', '西鹿児島'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '東京', alightHub: '西鹿児島' });
      } else if (presetId === 'hakuchou_1040') {
        const l1 = findTrain('白鳥', 9 * 60 + 50, '大阪', '青森'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '大阪', alightHub: '青森' });
      } else if (presetId === 'hakutaka_noto') {
        const l1 = findTrain('はくたか1号', 8 * 60, '上野', '金沢'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '上野', alightHub: '金沢' });
        const l2 = findTrain('能登', 21 * 60, '金沢', '上野'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '金沢', alightHub: '上野' });
      } else if (presetId === 'fuji_alps') {
        const l1 = findTrain('東海', 7 * 60, '東京', '静岡'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '東京', alightHub: '静岡' });
        const l2 = findTrain('富士川', l1 ? l1.arr + 5 : 10 * 60, '静岡', '甲府'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '静岡', alightHub: '甲府' });
        const l3 = findTrain('あずさ', l2 ? l2.arr + 5 : 13 * 60, '甲府', '松本'); if (l3) this.planLegs.push({ trainId: l3.tr.id, boardHub: '甲府', alightHub: '松本' });
      } else if (presetId === 'kii_loop') {
        const l1 = findTrain('南紀', 7 * 60 + 30, '名古屋', '紀伊勝浦'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '名古屋', alightHub: '紀伊勝浦' });
        const l2 = findTrain('くろしお', l1 ? l1.arr + 5 : 11 * 60, '紀伊勝浦', '天王寺'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '紀伊勝浦', alightHub: '天王寺' });
      } else if (presetId === 'ogaki_night') {
        const l1 = findTrain('345M', 22 * 60, '東京', '大垣') || findTrain('大垣夜行', 22 * 60, '東京', '大垣'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '東京', alightHub: '大垣' });
        const l2 = findTrain('普通', l1 ? (l1.arr % 1440) + 3 : 7 * 60, '大垣', '米原'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '大垣', alightHub: '米原' });
        const l3 = findTrain('快速', l2 ? l2.arr + 4 : 7 * 60 + 30, '米原', '大阪') || findTrain('普通', l2 ? l2.arr + 4 : 7 * 60 + 30, '米原', '大阪'); if (l3) this.planLegs.push({ trainId: l3.tr.id, boardHub: '米原', alightHub: '大阪' });
      } else if (presetId === 'ueno_hatsukari_sap') {
        const l1 = findTrain('はつかり', 7 * 60, '上野', '青森'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '上野', alightHub: '青森' });
        const l2 = findTrain('青函連絡船', l1 ? l1.arr + 5 : 14 * 60 + 50, '青森', '函館'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '青森', alightHub: '函館' });
        const l3 = findTrain('北斗', l2 ? l2.arr + 5 : 19 * 60, '函館', '札幌') || findTrain('', l2 ? l2.arr + 5 : 19 * 60, '函館', '札幌') || findTrain('北斗', 0, '函館', '札幌'); /* その日の接続がなければ翌朝の北斗 */ if (l3) this.planLegs.push({ trainId: l3.tr.id, boardHub: '函館', alightHub: '札幌' });
      } else if (presetId === 'aomori_fukaura') {
        const l1 = findTrain('深浦', 8 * 60, '青森', '秋田'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '青森', alightHub: '秋田' });
      } else if (presetId === 'ueno_iide_nicchu') {
        const l1 = findTrain('いいで', 8 * 60, '上野', '喜多方'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '上野', alightHub: '喜多方' });
        const l2 = findTrain('日中線', l1 ? l1.arr + 5 : 13 * 60 + 30, '喜多方', '熱塩'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '喜多方', alightHub: '熱塩' });
      } else if (presetId === 'ueno_asama') {
        const l1 = findTrain('あさま', 7 * 60, '上野', '直江津'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '上野', alightHub: '直江津' });
      } else if (presetId === 'ueno_toki_akatani') {
        const l1 = findTrain('とき', 7 * 60, '上野', '新潟'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '上野', alightHub: '新潟' });
        const l2 = findTrain('白新線', l1 ? l1.arr + 4 : 11 * 60, '新潟', '新発田'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '新潟', alightHub: '新発田' });
        const l3 = findTrain('赤谷線', l2 ? l2.arr + 4 : 12 * 60, '新発田', '東赤谷'); if (l3) this.planLegs.push({ trainId: l3.tr.id, boardHub: '新発田', alightHub: '東赤谷' });
      } else if (presetId === 'tokyo_boso_kihara') {
        const l1 = findTrain('わかしお', 7 * 60, '東京', '大原'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '東京', alightHub: '大原' });
        const l2 = findTrain('木原線', l1 ? l1.arr + 4 : 8 * 60 + 50, '大原', '上総中野'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '大原', alightHub: '上総中野' });
      } else if (presetId === 'seikan_ozora') {
        const l1 = findTrain('青函連絡船', 4 * 60 + 40, '青森', '函館'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '青森', alightHub: '函館' });
        const l2 = findTrain('おおぞら', l1 ? l1.arr + 10 : 11 * 60, '函館', '釧路'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '函館', alightHub: '釧路' });
      } else if (presetId === 'sap_tenpoku') {
        const l1 = findTrain('天北', 10 * 60, '札幌', '稚内'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '札幌', alightHub: '稚内' });
      } else if (presetId === 'tokyo_uko') {
        const l1 = findTrain('瀬戸', 18 * 60, '東京', '宇野'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '東京', alightHub: '宇野' });
        const l2 = findTrain('宇高連絡船', l1 ? (l1.arr % 1440) + 10 : 7 * 60, '宇野', '高松'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '宇野', alightHub: '高松' });
      } else if (presetId === 'kure_nihori') {
        // 先に仁堀航路の船を決め、それに間に合う呉線の列車を選ぶ
        const l2 = findTrain('仁堀', 6 * 60, '仁方', '堀江');
        let l1 = null;
        for (const tr of this.schedule.trains) {
          if (!l2) break;
          const b = tr.stops.find((x) => !x.pass && x.st === '呉'), a = tr.stops.find((x) => !x.pass && x.st === '仁方');
          if (!b || !a || tr.stops.indexOf(b) >= tr.stops.indexOf(a) || a.arr > l2.dep - 5) continue;
          if (!l1 || b.dep > l1.dep) l1 = { tr, dep: b.dep, arr: a.arr };
        }
        if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '呉', alightHub: '仁方' });
        if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '仁方', alightHub: '堀江' });
        const l3 = findTrain('いよ', l2 ? l2.arr + 5 : 11 * 60, '堀江', '松山'); if (l3) this.planLegs.push({ trainId: l3.tr.id, boardHub: '堀江', alightHub: '松山' });
      } else if (presetId === 'kyoto_taisha') {
        const l1 = findTrain('まつかぜ', 8 * 60, '京都', '出雲市'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '京都', alightHub: '出雲市' });
        const l2 = findTrain('大社線', l1 ? l1.arr + 5 : 14 * 60, '出雲市', '大社'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '出雲市', alightHub: '大社' });
      } else if (presetId === 'osaka_noto') {
        const l1 = findTrain('雷鳥', 7 * 60, '大阪', '金沢'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '大阪', alightHub: '金沢' });
        const l2 = findTrain('能登路', l1 ? l1.arr + 5 : 12 * 60, '金沢', '穴水'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '金沢', alightHub: '穴水' });
        const l3 = findTrain('能登線', l2 ? l2.arr + 5 : 15 * 60, '穴水', '珠洲_蛸島'); if (l3) this.planLegs.push({ trainId: l3.tr.id, boardHub: '穴水', alightHub: '珠洲_蛸島' });
      } else if (presetId === 'osaka_ama') {
        const l1 = findTrain('はまかぜ', 9 * 60, '大阪', '豊岡'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '大阪', alightHub: '豊岡' });
        const l2 = findTrain('宮津線', l1 ? l1.arr + 5 : 12 * 60, '豊岡', '天橋立_峰山'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '豊岡', alightHub: '天橋立_峰山' });
      } else if (presetId === 'nagoya_ise') {
        const l1 = findTrain('いせ', 8 * 60, '名古屋', '鳥羽'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '名古屋', alightHub: '鳥羽' });
      } else if (presetId === 'moji_ariake_makurazaki') {
        const b1 = findTrain('有明', 7 * 60, '門司', '西鹿児島') ? '門司' : '小倉';
        const l1 = findTrain('有明', 7 * 60, b1, '西鹿児島'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: b1, alightHub: '西鹿児島' });
        const l2 = findTrain('錦江', l1 ? l1.arr + 5 : 12 * 60, '西鹿児島', '枕崎') || findTrain('', l1 ? l1.arr + 5 : 12 * 60, '西鹿児島', '枕崎'); if (l2) this.planLegs.push({ trainId: l2.tr.id, boardHub: '西鹿児島', alightHub: '枕崎' });
      } else if (presetId === 'hakata_hirado') {
        const l1 = findTrain('平戸', 8 * 60, '博多', '長崎'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '博多', alightHub: '長崎' });
      } else if (presetId === 'hakata_ooyodo') {
        const l1 = findTrain('おおよど', 9 * 60, '博多', '宮崎'); if (l1) this.planLegs.push({ trainId: l1.tr.id, boardHub: '博多', alightHub: '宮崎' });
      }
      this.panelTab = 'plan'; this.viewer.audio.playClick(); this.renderPanel();
    }

    startFromPlanFirstLeg() {
      if (this.planLegs.length === 0) return;
      if (this.liveChase && this.liveChase.active && !this.liveChase.finished) { this.panelTab = 'home'; this.reservedBoardTrainId = this.planLegs[0].trainId; this.renderPanel(); return; }
      const first = this.planLegs[0], tr = this.trainById[first.trainId]; if (!tr) return;
      if (typeof first.boardMinorIdx === 'number' && this.minorMetaByIdx[first.boardMinorIdx]) {
        const meta = this.minorMetaByIdx[first.boardMinorIdx];
        let depBase = typeof first.depMin === 'number' ? first.depMin : null;
        if (depBase === null) {
          for (let i = 0; i < tr.stops.length - 1; i++) {
            const fh = tr.stops[i].st, th = tr.stops[i + 1].st, fwd = (fh === meta.u && th === meta.v), rev = (fh === meta.v && th === meta.u);
            if (fwd || rev) { depBase = tr.stops[i].dep + (tr.stops[i + 1].arr - tr.stops[i].dep) * (fwd ? meta.permille / 1000 : 1 - meta.permille / 1000); break; }
          }
        }
        if (depBase === null) return;
        const startMin = ((Math.floor(depBase) - 4) % 1440 + 1440) % 1440;
        this.panelTab = 'home'; this.warpPlayerToMinorStation(first.boardMinorIdx, startMin);
        this.reservedBoardTrainId = tr.id; this.setTimeRate(60);
        if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🎒 無人駅から計画スタート！', `『${meta.name}駅』 ${fmtMin(startMin)}（発車4分前）へ移動＆『${tr.name}』を乗車予約！`, 'ticker-gold', '#059669', 5.5);
        this.renderPanel(); return;
      }
      const st = tr.stops.find((x) => !x.pass && x.st === first.boardHub); if (!st) return;
      const startMin = ((st.dep - 4) % 1440 + 1440) % 1440;
      this.panelTab = 'home'; this.warpPlayerToHub(first.boardHub, startMin);
      this.reservedBoardTrainId = tr.id; this.setTimeRate(60);
      if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🎒 計画スタート！', `${this.data.stations[first.boardHub].label}駅 ${fmtMin(startMin)}（発車4分前）へ移動＆『${tr.name}』を乗車予約！`, 'ticker-gold', '#059669', 5.5);
      this.renderPanel();
    }
    hitTestLiveTrain(mx, my) {
      if (!this.active) return null;
      let best = null, bestD = 14;
      for (const snap of this.activeSnapshots) {
        const [x, y] = this.viewer.project(snap.lat, snap.lon), d = Math.hypot(mx - x, my - y);
        if (d < bestD) { bestD = d; best = snap; }
      }
      return best;
    }

    hitTestLiveHub(mx, my) {
      if (!this.active) return null;
      let best = null, bestD = 15;
      for (const hk of this.servedHubs) {
        const st = this.data.stations[hk]; if (!st) continue;
        const [x, y] = this.viewer.project(st.lat, st.lon), d = Math.hypot(mx - x, my - y);
        if (d < bestD) { bestD = d; best = hk; }
      }
      return best;
    }

    handleMapTap(hit) {
      if (!this.active) return false;
      if (hit && hit.kind === 'liveTrain') {
        const tr = hit.item.train;
        this.selectedTrainId = tr.id;
        if (tr.lineIds && tr.lineIds.length > 0) this.selectedLineId = tr.lineIds[0];
        this.viewer.audio.playClick();
        if (this.viewer.setLiveTicker) this.viewer.setLiveTicker(`${TYPE_STYLES[tr.type].badge} ${tr.no}`, `${tr.name}（${tr.origin}➔${tr.dest}）｜右パネルから時刻表・計画追加できます`, 'ticker-gold', '#d97706', 5.0);
        this.renderPanel(); return true;
      }
      if (hit && hit.kind === 'liveHub') {
        const hk = hit.item;
        if (this.ridingTrainId) this.setPlannedAlight(hk);
        else if (this.liveChase && this.liveChase.active && !this.liveChase.finished) {
          this.searchFrom = this.playerHub; this.searchTo = hk; this.searchTimeMin = Math.floor(this.simMin);
          this.panelTab = 'search'; this.runRouteSearch(); this.renderPanel();
        } else { this.warpPlayerToHub(hk); this.panelTab = 'home'; this.renderPanel(); }
        return true;
      }
      if (hit && hit.kind === 'allStation') {
        const allSt = window.JNR_1981_ALL_STATIONS, entry = allSt && allSt.all[hit.item];
        if (entry) {
          const anchor = entry[4];
          if (entry[5] === -1 && this.data.stations[anchor] && this.servedHubSet.has(anchor)) return this.handleMapTap({ kind: 'liveHub', item: anchor });
          if (this.minorMetaByIdx[hit.item]) {
            if (this.ridingTrainId) this.setPlannedAlightMinor(hit.item);
            else if (this.liveChase && this.liveChase.active && !this.liveChase.finished) { this.searchFrom = this.getCurrentPlayerToken(); this.searchTo = `minor:${hit.item}`; this.searchTimeMin = Math.floor(this.simMin); this.panelTab = 'search'; this.runRouteSearch(); this.renderPanel(); }
            else { this.warpPlayerToMinorStation(hit.item); this.panelTab = 'home'; this.renderPanel(); }
            return true;
          }
          const hubKey = anchor && anchor.includes('|') ? anchor.split('|')[0] : null;
          if (hubKey && this.servedHubSet.has(hubKey)) return this.handleMapTap({ kind: 'liveHub', item: hubKey });
        }
      }
      if (hit && hit.kind === 'line' && this.isCoreLine(hit.item.id)) {
        this.selectedLineId = hit.item.id; this.panelTab = 'timetable'; this.viewer.audio.playClick(); this.renderPanel(); return true;
      }
      return false;
    }

    drawLiveOverlay(ctx) {
      if (!this.active || !this.schedule) return;
      const W = this.viewer.viewW, H = this.viewer.viewH;
      ctx.save();
      ctx.strokeStyle = 'rgba(251,191,36,0.16)'; ctx.lineWidth = Math.max(2.5, Math.min(5, this.viewer.zoom / 35));
      ctx.beginPath();
      for (const lnMeta of this.schedule.lines) {
        const ln = this.data.lines[lnMeta.id - 1]; if (!ln) continue;
        for (const poly of ln.paths) for (let i = 0; i < poly.length; i++) { const [x, y] = this.viewer.project(poly[i][0], poly[i][1]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      }
      ctx.stroke();

      if (this.viewer.zoom >= 70) {
        for (const hk of this.servedHubs) {
          const st = this.data.stations[hk]; if (!st) continue;
          const [sx, sy] = this.viewer.project(st.lat, st.lon);
          if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
          const hasEb = !!(this.ledger && this.ledger.getEkibenAt(hk));
          ctx.fillStyle = (this.playerMinorIdx === null && hk === this.playerHub) ? '#34d399' : (hasEb ? '#fbbf24' : '#38bdf8');
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(sx, sy, st.major ? 4.2 : 3.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }

      const focusId = this.ridingTrainId || this.selectedTrainId;
      if (focusId && this.trainById[focusId]) {
        const fTr = this.trainById[focusId], stStyle = TYPE_STYLES[fTr.type] || TYPE_STYLES.local;
        ctx.save(); ctx.strokeStyle = stStyle.color; ctx.lineWidth = 4.5; ctx.globalAlpha = 0.82; ctx.beginPath();
        let moved = false;
        for (let i = 0; i < fTr.stops.length - 1; i++) {
          const u = fTr.stops[i].st, v = fTr.stops[i + 1].st, ec = this.edgeCache[canonEdge(u, v)];
          const pts = ec ? (u <= v ? ec.pts : ec.pts.slice().reverse()) : [[this.data.stations[u].lat, this.data.stations[u].lon], [this.data.stations[v].lat, this.data.stations[v].lon]];
          for (let k = 0; k < pts.length; k++) { const [x, y] = this.viewer.project(pts[k][0], pts[k][1]); if (!moved) { ctx.moveTo(x, y); moved = true; } else ctx.lineTo(x, y); }
        }
        ctx.stroke(); ctx.restore();
      }

      const labelQueue = [];
      for (const snap of this.activeSnapshots) {
        const [x, y] = this.viewer.project(snap.lat, snap.lon);
        if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
        const tr = snap.train, stStyle = TYPE_STYLES[tr.type] || TYPE_STYLES.local;
        const isRiding = tr.id === this.ridingTrainId, isSel = tr.id === this.selectedTrainId || tr.id === this.reservedBoardTrainId;
        const r = isRiding ? stStyle.radius + 2.5 : (isSel ? stStyle.radius + 1.5 : stStyle.radius);
        ctx.save(); ctx.translate(x, y);
        if (snap.state === 'running') {
          ctx.rotate(snap.angle); ctx.fillStyle = stStyle.color; ctx.strokeStyle = isRiding ? '#ffffff' : stStyle.accent; ctx.lineWidth = isRiding ? 2.6 : 1.5;
          if (tr.type === 'shinkansen') {
            ctx.beginPath(); ctx.moveTo(r * 2.1, 0); ctx.quadraticCurveTo(r * 1.3, -r * 0.82, -r * 1.4, -r * 0.78); ctx.lineTo(-r * 1.4, r * 0.78); ctx.quadraticCurveTo(r * 1.3, r * 0.82, r * 2.1, 0); ctx.closePath();
            ctx.fillStyle = '#f8fafc'; ctx.fill(); ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.0; ctx.stroke();
            ctx.fillStyle = '#0284c7'; ctx.fillRect(-r * 1.1, -r * 0.24, r * 2.1, r * 0.48);
          } else if (tr.type === 'ferry') {
            ctx.beginPath(); ctx.moveTo(r * 1.9, 0); ctx.lineTo(r * 0.5, -r * 0.85); ctx.lineTo(-r * 1.6, -r * 0.75); ctx.lineTo(-r * 1.6, r * 0.75); ctx.lineTo(r * 0.5, r * 0.85); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.8, -r * 0.32, r * 1.1, r * 0.64);
          } else {
            ctx.beginPath(); ctx.roundRect(-r * 1.45, -r * 0.72, r * 2.9, r * 1.44, r * 0.72); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(r * 1.0, 0, Math.max(1.4, r * 0.28), 0, Math.PI * 2); ctx.fill();
          }
        } else {
          ctx.fillStyle = stStyle.color; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = isRiding ? 2.6 : 1.5;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
        if (isRiding || isSel || tr.type === 'ferry' || (this.viewer.zoom >= 100 && (tr.type === 'bluetrain' || tr.type === 'ltd' || tr.type === 'exp')) || this.viewer.zoom >= 210) {
          labelQueue.push({ x, y, text: isRiding ? `🚃乗車:${tr.name}` : tr.name.replace(/（[^）]+）/g, ''), priority: isRiding ? 100 : (isSel ? 90 : (tr.type === 'bluetrain' ? 70 : (tr.type === 'ltd' ? 60 : 30))), bg: isRiding ? 'rgba(6,95,70,0.96)' : 'rgba(15,23,42,0.88)', bd: isRiding ? '#fde047' : stStyle.color });
        }
      }
      labelQueue.sort((a, b) => b.priority - a.priority);
      const placed = []; ctx.font = 'bold 10.5px sans-serif';
      for (const item of labelQueue.slice(0, 24)) {
        const tw = ctx.measureText(item.text).width + 10, bx = item.x - tw * 0.5, by = item.y - 22;
        if (placed.some((p) => !(bx + tw + 4 < p.x || bx - 4 > p.x + p.w || by + 18 < p.y || by > p.y + p.h))) continue;
        placed.push({ x: bx, y: by, w: tw, h: 16 });
        ctx.fillStyle = item.bg; ctx.strokeStyle = item.bd; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(bx, by, tw, 16, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef9c3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(item.text, bx + tw * 0.5, by + 8);
      }
      if (!this.ridingTrainId) {
        const [px, py] = this.viewer.project(this.playerLat, this.playerLon);
        const pulse = 10 + 5 * (0.5 + 0.5 * Math.sin(this.viewer.simClock * 5.5));
        ctx.strokeStyle = 'rgba(52,211,153,0.9)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(px, py, pulse, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#10b981'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        const hubLbl = this.getCurrentStationLabel();
        const tag = `📍待機:${hubLbl}駅`; ctx.font = 'bold 11px sans-serif'; const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = 'rgba(6,78,59,0.95)'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(px - tw * 0.5, py + 10, tw, 18, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tag, px, py + 19);
      }
      if (this.liveChase && this.liveChase.active) this.liveChase.drawOverlay(ctx);
      ctx.restore();
    }

    refreshHud() {
      const bar = document.getElementById('liveHudBar'); if (!bar || !this.active) return;
      const elClock = document.getElementById('liveClockText'), elLoc = document.getElementById('liveLocText'), elMoney = document.getElementById('liveMoneyText'), elCount = document.getElementById('liveActiveCount'), slider = document.getElementById('liveTimeSlider');
      if (elClock) elClock.textContent = `${this.dayCount}日目 ${fmtMinSec(this.simMin)}`;
      if (elMoney && this.ledger) { elMoney.textContent = `💴 ¥${this.ledger.money.toLocaleString()}`; elMoney.style.color = this.ledger.money < 1500 ? '#fda4af' : '#6ee7b7'; }
      if (elCount) elCount.textContent = (this.liveChase && this.liveChase.active) ? `🚔鬼 ${this.liveChase.dangerDistKm}km` : `運行 ${this.activeSnapshots.length}本`;
      if (slider && document.activeElement !== slider) { slider.value = String(Math.floor(this.simMin)); slider.disabled = !!(this.liveChase && this.liveChase.active && !this.liveChase.finished); }
      if (elLoc) {
        if (this.ridingTrainId && this.trainById[this.ridingTrainId]) { const tr = this.trainById[this.ridingTrainId]; elLoc.textContent = `🚃 ${tr.no} ${tr.name}`; }
        else elLoc.textContent = `📍 ${this.getCurrentStationLabel()}駅ホーム`;
      }
    }

    renderPanel() {
      const panel = document.getElementById('liveRailPanel'); if (!panel || !this.active) return;
      panel.querySelectorAll('.lr-tab').forEach((btn) => btn.classList.toggle('active', btn.dataset.lrtab === this.panelTab));
      const map = { home: 'paneLiveHome', search: 'paneLiveSearch', timetable: 'paneLiveTimetable', diagram: 'paneLiveDiagram', plan: 'paneLivePlan', chase: 'paneLiveChase' };
      Object.values(map).forEach((id) => { const el = document.getElementById(id); if (el) el.classList.toggle('active', map[this.panelTab] === id); });
      if (this.panelTab === 'home') this._renderHomePane(true);
      else if (this.panelTab === 'search') this._renderSearchPane();
      else if (this.panelTab === 'timetable') this._renderTimetablePane();
      else if (this.panelTab === 'diagram') this._renderDiagramPane();
      else if (this.panelTab === 'plan') this._renderPlanPane();
      else if (this.panelTab === 'chase') this._renderChasePane();
    }

    _buildMinorSearchResultsHtml(query) {
      const hits = this.searchAllStations(query, 16);
      if (!String(query || '').trim()) return '';
      if (hits.length === 0) return '<div style="font-size:10.5px;color:#94a3b8;margin-top:4px;">該当する駅が見つかりませんでした。</div>';
      return `<div class="lr-minor-results">${hits.map((h) => h.isHub ? `<button type="button" class="lr-hub-chip" data-warphub="${h.hubKey}">🚉 ${h.name}<small style="opacity:0.75;">(${h.lineName})</small></button>` : `<button type="button" class="lr-minor-chip" data-warpminor="${h.stIdx}">・${h.name}<small style="opacity:0.8;">(${h.lineName})</small></button>`).join('')}</div>`;
    }
    _bindMinorSearchResultClicks(c) {
      if (!c) return;
      c.querySelectorAll('[data-warphub]').forEach((b) => b.addEventListener('click', () => { this.minorSearchQuery = ''; this.warpPlayerToHub(b.dataset.warphub); }));
      c.querySelectorAll('[data-warpminor]').forEach((b) => b.addEventListener('click', () => { this.minorSearchQuery = ''; this.warpPlayerToMinorStation(Number(b.dataset.warpminor)); }));
    }
    _renderHomePane(force = false) {
      const box = document.getElementById('paneLiveHome'); if (!box || !this.schedule) return;
      if (!force && document.activeElement && document.activeElement.id === 'inpMinorSearch') return;
      const arrivals = this.ridingTrainId ? [] : this.getCurrentPlatformArrivals(this.simMin, 240);
      const sig = `${this.ridingTrainId || ''}|${this.plannedAlightHub || ''}|${this.plannedAlightMinorIdx !== null ? this.plannedAlightMinorIdx : ''}|${this.rideShowAllStations ? 1 : 0}|${this.reservedBoardTrainId || ''}|${this.playerHub}|${this.playerMinorIdx !== null ? this.playerMinorIdx : ''}|${Math.floor(this.simMin)}|${this.ledger ? this.ledger.money : 0}|${arrivals.slice(0, 8).map((a) => `${a.train.id}:${a.canBoardNow ? 1 : 0}`).join(',')}`;
      if (!force && sig === this._lastRenderedBoardSig) return;
      this._lastRenderedBoardSig = sig;
      const isMinorWait = (this.playerMinorIdx !== null && !!this.minorMetaByIdx[this.playerMinorIdx]), minorMeta = isMinorWait ? this.minorMetaByIdx[this.playerMinorIdx] : null;
      const hubLbl = this.getCurrentStationLabel(), inChase = !!(this.liveChase && this.liveChase.active && !this.liveChase.finished);
      let html = `<div class="lr-notice-strip"><strong>${this.schedule.meta.diagramLabel}</strong><span>${this.schedule.meta.diagramNotice}</span></div>`;
      if (inChase) {
        const spotted = this.liveChase.isPlayerSpotted();
        html += `<div class="lr-chase-mini ${spotted ? 'is-spotted' : ''}"><div><strong>🚨 実ダイヤ鬼ごっこ中</strong>｜${spotted ? '⚠️特急バレ中!' : '🕵️普通・隠密中'}｜鬼まで <strong>${this.liveChase.dangerDistKm}km</strong></div><div class="lr-cm-sub">🚔 ${this.liveChase.hunter.statusText}</div><div class="lr-home-tools"><button type="button" class="lr-mini-btn" id="btnHomeChaseDecoy">🎭 偽電報(¥600)</button><button type="button" class="lr-mini-btn" id="btnHomeOpenChase">📋 戦況・ルール</button></div></div>`;
      }
      if (this.ridingTrainId && this.trainById[this.ridingTrainId]) {
        const tr = this.trainById[this.ridingTrainId], snap = this.evaluateTrainAt(tr, this.simMin), curIdx = snap ? snap.stopIdx : 0, stStyle = TYPE_STYLES[tr.type] || TYPE_STYLES.local;
        const canMinorStop = (tr.type === 'local' || tr.type === 'mixed'), resMinorMeta = (this.plannedAlightMinorIdx !== null && this.minorMetaByIdx[this.plannedAlightMinorIdx]) ? this.minorMetaByIdx[this.plannedAlightMinorIdx] : null;
        let stopButtonsHtml = '';
        if (canMinorStop && this.rideShowAllStations) {
          const btns = [];
          for (let idx = curIdx; idx < tr.stops.length; idx++) {
            const st = tr.stops[idx], skipPassedHub = (idx === curIdx && snap && snap.state === 'running');
            if (!st.pass && !skipPassedHub) {
              const lbl = this.data.stations[st.st] ? this.data.stations[st.st].label : st.st, isHere = !!(snap && snap.state === 'stopped' && snap.curHub === st.st), isRes = this.plannedAlightHub === st.st, hasEb = !!(this.ledger && this.ledger.getEkibenAt(st.st));
              btns.push(`<button type="button" class="lr-stop-btn ${isHere ? 'is-here' : ''} ${isRes ? 'is-reserved' : ''}" data-alight="${st.st}"><strong>${lbl}駅${hasEb ? '🍱' : ''}</strong><span>${fmtMin(st.arr)}着 / ${fmtMin(st.dep)}発</span><em>${isHere ? '🚪 今すぐ降りる' : (isRes ? '✅ 下車予約済' : 'ここで降りる')}</em></button>`);
            }
            if (idx < tr.stops.length - 1) {
              const sNext = tr.stops[idx + 1];
              for (const m of this.getOrderedMinorStations(st.st, sNext.st)) {
                if (idx === curIdx && snap && snap.state === 'running' && m.frac < (snap.edgeFrac || 0) - 0.005) continue;
                if (idx === this.ridingBoardStopIdx && this.ridingBoardMinorIdx !== null && m.frac <= (this.ridingBoardEdgeFrac || 0) + 0.002) continue;
                const interpM = Math.round(st.dep + (sNext.arr - st.dep) * m.frac), isResM = this.plannedAlightMinorIdx === m.stIdx;
                btns.push(`<button type="button" class="lr-stop-btn is-minor-stop ${isResM ? 'is-reserved' : ''}" data-alightminor="${m.stIdx}"><strong>・${m.name}駅<small style="color:#7dd3fc;">(中間)</small></strong><span>${fmtMin(interpM)}頃発着</span><em>${isResM ? '✅ 途中下車予約済' : '無人駅で降りる'}</em></button>`);
              }
            }
          }
          stopButtonsHtml = btns.join('');
        } else {
          const remainStops = tr.stops.slice(curIdx).filter((st, relIdx) => !st.pass && !(relIdx === 0 && snap && snap.state === 'running'));
          stopButtonsHtml = remainStops.map((st) => { const lbl = this.data.stations[st.st] ? this.data.stations[st.st].label : st.st, isHere = !!(snap && snap.state === 'stopped' && snap.curHub === st.st), isRes = this.plannedAlightHub === st.st, hasEb = !!(this.ledger && this.ledger.getEkibenAt(st.st)); return `<button type="button" class="lr-stop-btn ${isHere ? 'is-here' : ''} ${isRes ? 'is-reserved' : ''}" data-alight="${st.st}"><strong>${lbl}駅${hasEb ? '🍱' : ''}</strong><span>${fmtMin(st.arr)}着 / ${fmtMin(st.dep)}発</span><em>${isHere ? '🚪 今すぐ降りる' : (isRes ? '✅ 下車予約済' : 'ここで降りる')}</em></button>`; }).join('');
        }
        html += `<div class="lr-riding-card" style="border-color:${stStyle.color};"><div class="lr-rc-head"><span class="lr-type-pill" style="background:${stStyle.color};">${stStyle.badge}</span><strong>${tr.no} ${tr.name}</strong><span class="lr-rc-dest">${tr.origin} ➔ ${tr.dest}</span></div><p class="lr-rc-note">${tr.real ? `📖 本物の時刻表（${tr.srcLabel || '1980年10月号'}）どおりの時刻で走っています。` : ''}${tr.note || '1981年10月ダイヤの現役編成に乗車中！'}</p>${resMinorMeta ? `<div class="lr-conn ok">📌 中間・無人駅『<strong>${resMinorMeta.name}駅</strong>』で途中下車予約中！</div>` : ''}<div class="lr-rc-actions"><button type="button" class="tour-btn primary" id="btnLiveJumpStop">${resMinorMeta ? `⏭️ 予約駅(${resMinorMeta.name})へ早送り` : '⏭️ 次の停車駅へ早送り'}</button>${canMinorStop ? `<button type="button" class="tour-btn ${this.rideShowAllStations ? 'active' : ''}" id="btnToggleRideAllSt">🚉 全駅表示${this.rideShowAllStations ? 'ON' : 'OFF'}</button>` : ''}<button type="button" class="tour-btn" id="btnLiveOpenTtFromRide">📖 路線時刻表</button></div><div class="lr-stop-title">これからの停車駅（タップで下車予約／早送りでも自動減速＆確実に下車）：</div><div class="lr-stop-list">${stopButtonsHtml}</div></div>`;
      } else {
        const curArea = this.activeArea || 'honshu';
        const QHUBS = { shinkansen:['東京','新横浜','小田原','熱海','三島','静岡','浜松','豊橋','名古屋','岐阜羽島','米原','京都','新大阪','新神戸','西明石','姫路','岡山','福山','広島','新岩国','櫛ケ浜_徳山','小郡_新山口','新下関','小倉','博多'], hokkaido:['青森','函館','森','長万部','東室蘭','苫小牧','札幌','岩見沢','旭川','名寄','稚内','帯広','釧路','根室','網走','美深'], tohoku:['上野','宇都宮','郡山','会津若松','喜多方','福島','米沢','山形','新庄','仙台','石巻','気仙沼','一ノ関','盛岡','宮古','釜石','八戸','青森','弘前','大館','秋田','酒田','平_いわき'], kanto_joshinetsu:['東京','上野','新宿','大宮','横浜','千葉','高崎','横川','軽井沢','長野','直江津','越後湯沢','長岡','新潟','新発田','銚子','館山','宇都宮','日光','水戸'], hokuriku_kansai:['大阪','京都','米原','敦賀','福井','金沢','七尾','輪島','珠洲_蛸島','高岡','富山','直江津','小浜','東舞鶴','天橋立_峰山','福知山','姫路','播州赤穂','伊勢市','鳥羽'], chugoku_shikoku:['姫路','岡山','宇野','倉敷','福山','呉','仁方','広島','宮島口','宮島','下関','鳥取','米子','出雲市','高松','徳島','松山','高知','宇和島'], kyushu:['門司港','門司','小倉','折尾','直方','飯塚','田川伊田','博多','鳥栖','久留米','佐賀','東唐津_唐津','平戸口','佐世保','長崎','別府','大分','阿蘇','熊本','人吉','高千穂','宮崎','西鹿児島','指宿','枕崎'], honshu:['東京','新宿','静岡','甲府','松本','名古屋','岐阜','米原','京都','大阪','天王寺','清水','掛川','貴生川'] };
        const quickHubs = QHUBS[curArea] || QHUBS.honshu, stampKey = isMinorWait ? minorMeta.name : this.playerHub;
        const eb = (!isMinorWait && this.ledger) ? this.ledger.getEkibenAt(this.playerHub) : null, nd = (!isMinorWait && this.ledger) ? this.ledger.getNoodleAt(this.playerHub) : null;
        const gotEb = !!(eb && this.ledger.boughtEkiben.has(eb.id)), gotNd = !!(nd && this.ledger.eatenNoodles.has(this.playerHub)), gotSt = !!(this.ledger && this.ledger.stampedHubs.has(stampKey));
        const safeQ = String(this.minorSearchQuery || '').split('&').join('&amp;').split('"').join('&quot;').split('<').join('&lt;');
        const minorBadge = isMinorWait ? `<span class="lr-minor-badge">${(minorMeta.lineId && this.data.lines[minorMeta.lineId - 1]) ? `${this.data.lines[minorMeta.lineId - 1].name}・` : ''}${this.data.stations[minorMeta.u] ? this.data.stations[minorMeta.u].label : minorMeta.u}〜${this.data.stations[minorMeta.v] ? this.data.stations[minorMeta.v].label : minorMeta.v}間</span>` : '';
        html += `<div class="lr-station-bar"><div class="lr-st-head"><strong>🚉 ${hubLbl}駅 ホーム${minorBadge}</strong><span class="lr-st-clock">🕰️ ${fmtMin(this.simMin)}</span></div>${!inChase ? `<div class="lr-area-switch lr-area-7"><button type="button" class="lr-area-btn ${curArea === 'shinkansen' ? 'active' : ''}" data-swarea="shinkansen">🚅 0系新幹線(2)</button><button type="button" class="lr-area-btn ${curArea === 'honshu' ? 'active' : ''}" data-swarea="honshu">🗾 東京〜大阪(24)</button><button type="button" class="lr-area-btn ${curArea === 'kanto_joshinetsu' ? 'active' : ''}" data-swarea="kanto_joshinetsu">🗼 関東・信越(38)</button><button type="button" class="lr-area-btn ${curArea === 'tohoku' ? 'active' : ''}" data-swarea="tohoku">🍎 東北(39)</button><button type="button" class="lr-area-btn ${curArea === 'hokuriku_kansai' ? 'active' : ''}" data-swarea="hokuriku_kansai">🦀 北陸・近畿(28)</button><button type="button" class="lr-area-btn ${curArea === 'chugoku_shikoku' ? 'active' : ''}" data-swarea="chugoku_shikoku">⛩️ 中四国(37)</button><button type="button" class="lr-area-btn ${curArea === 'kyushu' ? 'active' : ''}" data-swarea="kyushu">🌋 九州(42)</button><button type="button" class="lr-area-btn ${curArea === 'hokkaido' ? 'active' : ''}" data-swarea="hokkaido">❄️ 北海道(38)</button></div><div class="lr-quick-hubs">${quickHubs.map((hk) => `<button type="button" class="lr-hub-chip ${(!isMinorWait && hk === this.playerHub) ? 'active' : ''}" data-warphub="${hk}">${this.data.stations[hk] ? this.data.stations[hk].label : hk}</button>`).join('')}</div><div class="lr-minor-search-wrap"><div class="lr-minor-search-row"><span style="font-size:11px;font-weight:700;color:#7dd3fc;white-space:nowrap;">🔎 全5,314駅検索</span><input type="text" id="inpMinorSearch" class="lr-minor-input" placeholder="無人駅・秘境駅・故郷の駅名…" value="${safeQ}" /></div><div class="lr-famous-minors"><span style="font-size:10px;color:#94a3b8;align-self:center;">名物小駅:</span>${this.famousMinors.map((fm) => `<button type="button" class="lr-minor-chip ${this.playerMinorIdx === fm.stIdx ? 'active' : ''}" data-warpminor="${fm.stIdx}">${fm.label}</button>`).join('')}</div><div id="minorSearchResultsBox">${this._buildMinorSearchResultsHtml(this.minorSearchQuery)}</div></div>` : ''}<div class="lr-kiosk-row">${eb ? `<button type="button" class="lr-kiosk-btn ${gotEb ? 'done' : ''}" id="btnBuyHomeEkiben">${eb.icon} ${gotEb ? '駅弁済' : `${eb.name.split('・').pop()} ¥${eb.price}`}</button>` : ''}${nd ? `<button type="button" class="lr-kiosk-btn ${gotNd ? 'done' : ''}" id="btnEatHomeNoodle">🍜 ${gotNd ? 'そば済' : `駅そば ¥${nd.price}`}</button>` : ''}${(() => { const SP = window.JNR_STAMP_1980, sl = this.data.stations[stampKey] ? this.data.stations[stampKey].label : stampKey, si = SP ? (SP.info(sl) || SP.info(stampKey)) : true; return si ? `<button type="button" class="lr-kiosk-btn ${gotSt ? 'done' : ''}" id="btnStampHome" title="${si.lines ? `${si.lines[0]}の記念スタンプ設置駅（1980年10月号）` : ''}">💮 ${gotSt ? '印済' : '駅記念スタンプ'}</button>` : `<button type="button" class="lr-kiosk-btn done" disabled title="1980年10月号「記念スタンプ設置駅一覧」にない駅">💮 スタンプなし</button>`; })()}</div><div class="lr-home-tools"><button type="button" class="tour-btn primary" id="btnLiveJumpNext">⏭️ 次の列車到着へ</button><button type="button" class="tour-btn" id="btnLiveOpenSearch">🔍 ここから乗換検索</button></div></div><div class="lr-arrival-head">これから ${hubLbl}駅 に発着する${isMinorWait ? '普通・混合列車' : '実列車'}（🔔予約で早送り自動減速＆自動乗車）：</div><div class="lr-arrival-list">`;
        if (arrivals.length === 0) html += `<div class="lr-empty">今後4時間に発車する${isMinorWait ? '普通・混合' : ''}列車はありません。</div>`;
        else {
          for (const a of arrivals.slice(0, 14)) {
            const tr = a.train, stStyle = TYPE_STYLES[tr.type] || TYPE_STYLES.local, inPlan = !isMinorWait && this.planLegs.some((p) => p.trainId === tr.id && p.boardMinorIdx == null && p.boardHub === this.playerHub), isRes = this.reservedBoardTrainId === tr.id;
            html += `<div class="lr-arr-card ${a.canBoardNow ? 'can-board' : ''} ${inPlan ? 'in-plan' : ''} ${isRes ? 'is-res' : ''}"><div class="lr-arr-top"><span class="lr-arr-time">${fmtMin(a.depMin)}<small>発</small></span><span class="lr-type-pill" style="background:${stStyle.color};">${stStyle.badge}</span><strong class="lr-arr-name">${tr.no} ${tr.name}</strong>${inPlan ? '<span class="lr-plan-mark">📌計画便</span>' : ''}${isRes ? '<span class="lr-res-mark">🔔自動乗車予約</span>' : ''}</div><div class="lr-arr-sub"><span>${a.lineName} ➔ 次駅:<strong>${a.nextStopLabel}</strong>（${a.termLabel}行）</span><span class="lr-arr-wait">${a.canBoardNow ? '🟢 ホーム在線中！' : `あと ${Math.ceil(a.waitMin)}分`}</span></div>${a.event ? `<div class="lr-arr-ev">⏳ ${a.event}</div>` : ''}<div class="lr-arr-btns">${a.canBoardNow ? `<button type="button" class="lr-board-now-btn" data-boardtr="${tr.id}">🚃 この列車に飛び乗る！</button>` : `<button type="button" class="lr-wait-jump-btn" data-jumptr="${tr.id}">⏭️ 到着まで待つ</button><button type="button" class="lr-mini-btn ${isRes ? 'active' : ''}" data-resboard="${tr.id}">${isRes ? '🔔予約解除' : '🔔乗車予約'}</button>`}${!isMinorWait ? `<button type="button" class="lr-mini-btn" data-addplan="${tr.id}">📌計画</button>` : ''}<button type="button" class="lr-mini-btn" data-focustr="${tr.id}">🗺️位置</button></div></div>`;
          }
        }
        html += `</div>`;
      }
      box.innerHTML = html;
      const bDecoy = box.querySelector('#btnHomeChaseDecoy'); if (bDecoy && this.liveChase) bDecoy.addEventListener('click', () => this.liveChase.triggerDecoy());
      const bOpenChase = box.querySelector('#btnHomeOpenChase'); if (bOpenChase) bOpenChase.addEventListener('click', () => { this.panelTab = 'chase'; this.renderPanel(); });
      const bEb = box.querySelector('#btnBuyHomeEkiben'); if (bEb && this.ledger) bEb.addEventListener('click', () => { const res = this.ledger.buyEkiben(this.playerHub, fmtMin(this.simMin)); if (res.ok) this.viewer.audio.playLocalChime(); if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🍱 名物駅弁', res.msg, res.ok ? 'ticker-gold' : 'ticker-danger', res.ok ? '#ea580c' : '#dc2626', 4.5); this._lastRenderedBoardSig = ''; this.renderPanel(); this.refreshHud(); });
      const bNd = box.querySelector('#btnEatHomeNoodle'); if (bNd && this.ledger) bNd.addEventListener('click', () => { const res = this.ledger.eatNoodle(this.playerHub, fmtMin(this.simMin)); if (res.ok) this.viewer.audio.playLocalChime(); if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('🍜 ホーム立ち食い', res.msg, res.ok ? 'ticker-quest' : 'ticker-danger', res.ok ? '#d97706' : '#dc2626', 4.2); this._lastRenderedBoardSig = ''; this.renderPanel(); this.refreshHud(); });
      const bSt = box.querySelector('#btnStampHome'); if (bSt && this.ledger) bSt.addEventListener('click', () => { const sk = (this.playerMinorIdx !== null && this.minorMetaByIdx[this.playerMinorIdx]) ? this.minorMetaByIdx[this.playerMinorIdx].name : this.playerHub; const res = this.ledger.stampStation(sk, fmtMin(this.simMin)); this.viewer.audio.playClick(); if (this.viewer.setLiveTicker) this.viewer.setLiveTicker('💮 駅記念スタンプ', res.msg, 'ticker-gold', '#7c3aed', 4.0); this._lastRenderedBoardSig = ''; this.renderPanel(); });
      const inpMinor = box.querySelector('#inpMinorSearch'), resBox = box.querySelector('#minorSearchResultsBox');
      if (inpMinor && resBox) {
        this._bindMinorSearchResultClicks(resBox);
        inpMinor.addEventListener('input', (e) => { this.minorSearchQuery = e.target.value; resBox.innerHTML = this._buildMinorSearchResultsHtml(this.minorSearchQuery); this._bindMinorSearchResultClicks(resBox); });
        inpMinor.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const hits = this.searchAllStations(this.minorSearchQuery, 1); if (hits.length > 0) { this.minorSearchQuery = ''; if (hits[0].isHub) this.warpPlayerToHub(hits[0].hubKey); else this.warpPlayerToMinorStation(hits[0].stIdx); } } });
      }
      const btnJumpNext = box.querySelector('#btnLiveJumpNext'); if (btnJumpNext) btnJumpNext.addEventListener('click', () => this.jumpToTrainArrival(null));
      const btnOpenSearch = box.querySelector('#btnLiveOpenSearch'); if (btnOpenSearch) btnOpenSearch.addEventListener('click', () => { this.searchFrom = this.getCurrentPlayerToken(); this.searchTimeMin = Math.floor(this.simMin); this.panelTab = 'search'; this.renderPanel(); });
      const btnJumpStop = box.querySelector('#btnLiveJumpStop'); if (btnJumpStop) btnJumpStop.addEventListener('click', () => this.jumpToNextStopWhileRiding());
      const btnToggleRideAll = box.querySelector('#btnToggleRideAllSt'); if (btnToggleRideAll) btnToggleRideAll.addEventListener('click', () => { this.rideShowAllStations = !this.rideShowAllStations; this.viewer.audio.playClick(); this._lastRenderedBoardSig = ''; this.renderPanel(); });
      const btnOpenTt = box.querySelector('#btnLiveOpenTtFromRide'); if (btnOpenTt) btnOpenTt.addEventListener('click', () => { const tr = this.trainById[this.ridingTrainId]; if (tr && tr.lineIds && tr.lineIds.length > 0) this.selectedLineId = tr.lineIds[0]; this.panelTab = 'timetable'; this.renderPanel(); });
      box.querySelectorAll('[data-swarea]').forEach((b) => b.addEventListener('click', () => this.switchArea(b.dataset.swarea)));
      box.querySelectorAll('.lr-quick-hubs [data-warphub]').forEach((b) => b.addEventListener('click', () => this.warpPlayerToHub(b.dataset.warphub)));
      box.querySelectorAll('.lr-famous-minors [data-warpminor]').forEach((b) => b.addEventListener('click', () => this.warpPlayerToMinorStation(Number(b.dataset.warpminor))));
      box.querySelectorAll('[data-boardtr]').forEach((b) => b.addEventListener('click', () => this.boardRealTrain(b.dataset.boardtr)));
      box.querySelectorAll('[data-jumptr]').forEach((b) => b.addEventListener('click', () => this.jumpToTrainArrival(b.dataset.jumptr)));
      box.querySelectorAll('[data-resboard]').forEach((b) => b.addEventListener('click', () => this.toggleReserveBoard(b.dataset.resboard)));
      box.querySelectorAll('[data-addplan]').forEach((b) => b.addEventListener('click', () => this.addTrainToPlan(b.dataset.addplan, this.playerHub, null)));
      box.querySelectorAll('[data-focustr]').forEach((b) => b.addEventListener('click', () => this._focusTrainOnMap(b.dataset.focustr)));
      box.querySelectorAll('[data-alight]').forEach((b) => b.addEventListener('click', () => this.setPlannedAlight(b.dataset.alight)));
      box.querySelectorAll('[data-alightminor]').forEach((b) => b.addEventListener('click', () => this.setPlannedAlightMinor(Number(b.dataset.alightminor))));
    }
    _buildSearchStationHitsHtml(query) {
      const hits = this.searchAllStations(query, 14);
      if (!String(query || '').trim()) return '';
      if (hits.length === 0) return '<div style="font-size:10.5px;color:#94a3b8;margin-top:4px;">該当する駅が見つかりませんでした。</div>';
      const roleWord = this.searchTargetField === 'from' ? '出発' : '到着';
      return `<div class="lr-minor-results">${hits.map((h) => `<button type="button" class="${h.isHub ? 'lr-hub-chip' : 'lr-minor-chip'}" data-picksttok="${h.isHub ? h.hubKey : `minor:${h.stIdx}`}" title="${roleWord}駅にセット">${h.isHub ? '🚉 ' : '・'}${h.name}<small style="opacity:0.8;">(${h.lineName})</small></button>`).join('')}</div>`;
    }
    _bindSearchStationPickClicks(c) {
      if (!c) return;
      c.querySelectorAll('[data-picksttok]').forEach((b) => b.addEventListener('click', () => {
        if (this.searchTargetField === 'from') this.searchFrom = b.dataset.picksttok; else this.searchTo = b.dataset.picksttok;
        this.searchStationQuery = ''; this.viewer.audio.playClick(); this._renderSearchPane();
      }));
    }
    _renderSearchPane() {
      const box = document.getElementById('paneLiveSearch'); if (!box || !this.routeFinder) return;
      const hubOpts = (selKey) => {
        const isM = String(selKey || '').startsWith('minor:'), pre = isM ? `<option value="${selKey}" selected>${this.formatSearchTokenLabel(selKey, true)}</option>` : '';
        return pre + this.servedHubs.map((hk) => `<option value="${hk}" ${(!isM && hk === selKey) ? 'selected' : ''}>${this.data.stations[hk] ? this.data.stations[hk].label : hk}</option>`).join('');
      };
      const hh = String(Math.floor(this.searchTimeMin / 60) % 24).padStart(2, '0'), mm = String(Math.floor(this.searchTimeMin % 60)).padStart(2, '0');
      const safeQ = String(this.searchStationQuery || '').split('&').join('&amp;').split('"').join('&quot;').split('<').join('&lt;'), roleLbl = this.searchTargetField === 'from' ? '出発駅' : '到着駅';
      let html = `<div class="lr-station-bar"><div class="lr-stop-title">🔍 1981年ダイヤ 全5,314駅・全国乗換案内（全${this.schedule.lines.length}線・${this.schedule.trains.length.toLocaleString()}本｜無人駅発着対応）</div><div class="lr-search-grid"><label>出発：<select id="selSearchFrom" class="lr-plan-sel">${hubOpts(this.searchFrom)}</select></label><label>到着：<select id="selSearchTo" class="lr-plan-sel">${hubOpts(this.searchTo)}</select></label></div><div class="lr-minor-search-wrap"><div class="lr-minor-search-row"><button type="button" class="dep-flt-btn ${this.searchTargetField === 'from' ? 'active' : ''}" data-stfield="from">出発に指定</button><button type="button" class="dep-flt-btn ${this.searchTargetField === 'to' ? 'active' : ''}" data-stfield="to">到着に指定</button><input type="text" id="inpRouteStSearch" class="lr-minor-input" placeholder="🔎 全5,314駅名で${roleLbl}を検索…" value="${safeQ}" /></div><div class="lr-famous-minors"><span style="font-size:10px;color:#94a3b8;align-self:center;">${roleLbl}へ1タップ:</span>${this.famousMinors.map((fm) => { const fTok = `minor:${fm.stIdx}`, isAct = (this.searchTargetField === 'from' ? this.searchFrom : this.searchTo) === fTok; return `<button type="button" class="lr-minor-chip ${isAct ? 'active' : ''}" data-picksttok="${fTok}">${fm.label}</button>`; }).join('')}</div><div id="routeStSearchResults">${this._buildSearchStationHitsHtml(this.searchStationQuery)}</div></div><div class="lr-tt-row" style="margin-top:5px;"><label style="font-size:11px;color:#cbd5e1;">時刻：<input type="time" id="inpSearchTime" class="lr-plan-sel" value="${hh}:${mm}" /></label><button type="button" class="lr-mini-btn" id="btnSearchNowTime">現在駅・時刻(${fmtMin(this.simMin)})</button><button type="button" class="lr-mini-btn" id="btnSearchSwap">⇄入替</button><button type="button" class="tour-btn primary" id="btnRunRouteSearch">🔍 検索する</button></div></div>`;
      if (this.searchResults === null) html += `<div class="lr-empty">主要613ハブ駅だけでなく、<strong>全5,314駅（幸福・下灘・餘部・小幌などの無人駅・中間小駅）</strong>を出発／到着に指定して <strong>「🔍 検索する」</strong> を押すと、最大4ルートを比較できます！</div>`;
      else if (this.searchResults.length === 0) html += `<div class="lr-empty">該当ルートが見つかりませんでした。別の駅または時間帯でお試しください。</div>`;
      else {
        html += `<div class="lr-plan-list">`;
        this.searchResults.forEach((r, idx) => {
          const h = Math.floor(r.durationMin / 60), m = Math.round(r.durationMin % 60), dayDiff = Math.floor(r.lastArr / 1440) - Math.floor(r.firstDep / 1440), dayTag = dayDiff > 1 ? `(+${dayDiff}日)` : (r.lastArr >= 1440 ? '(翌)' : '');
          const badgeBg = r.badge.includes('最速') ? '#0284c7' : (r.badge.includes('特急') ? '#ef4444' : (r.badge.includes('急行') ? '#f97316' : '#059669'));
          html += `<div class="lr-search-res-card"><div class="lr-sr-head"><span class="lr-type-pill" style="background:${badgeBg};">${r.badge}</span><strong>${fmtMin(r.firstDep)} ➔ ${fmtMin(r.lastArr)}${dayTag}</strong><span class="lr-sr-cost">¥${r.totalCost.toLocaleString()}</span></div><div class="lr-sr-meta">${r.fromLabel ? `${r.fromLabel}➔${r.toLabel} ｜ ` : ''}所要 ${h > 0 ? `${h}時間` : ''}${m}分 ／ 乗換 ${r.transfers}回 ／ ${r.totalKm.toFixed(1)}km（運賃¥${r.baseFare.toLocaleString()}＋料金¥${r.totalSurcharge.toLocaleString()}${this.v4 && this.v4.ticketValidDays1980 ? `・乗車券の有効${this.v4.ticketValidDays1980(r.totalKm) === 1 ? '当日限り' : `${this.v4.ticketValidDays1980(r.totalKm)}日`}` : ''}）</div><div class="lr-sr-legs">${r.legs.map((l) => { const stStyle = TYPE_STYLES[l.train.type] || TYPE_STYLES.local, bL = l.boardLabel || (this.data.stations[l.boardHub] ? this.data.stations[l.boardHub].label : l.boardHub), aL = l.alightLabel || (this.data.stations[l.alightHub] ? this.data.stations[l.alightHub].label : l.alightHub); return `<div class="lr-sr-leg"><span class="lr-type-pill" style="background:${stStyle.color};">${stStyle.short}</span><strong>${l.train.no} ${l.train.name}</strong><span>${l.boardMinorIdx != null ? `・${bL}` : bL}(${fmtMin(l.depAbs)})➔${l.alightMinorIdx != null ? `・${aL}` : aL}(${fmtMin(l.arrAbs)})</span></div>`; }).join('')}</div><div class="lr-arr-btns" style="margin-top:4px;"><button type="button" class="lr-board-now-btn" data-srstart="${idx}">🎒 このルートで旅開始 ▶</button><button type="button" class="lr-mini-btn" data-srplan="${idx}">📌 行程メモ登録</button></div></div>`;
        });
        html += `</div>`;
      }
      box.innerHTML = html;
      box.querySelector('#selSearchFrom').addEventListener('change', (e) => { this.searchFrom = e.target.value; });
      box.querySelector('#selSearchTo').addEventListener('change', (e) => { this.searchTo = e.target.value; });
      box.querySelectorAll('[data-stfield]').forEach((b) => b.addEventListener('click', () => { this.searchTargetField = b.dataset.stfield; this._renderSearchPane(); }));
      this._bindSearchStationPickClicks(box.querySelector('.lr-famous-minors'));
      const inpSt = box.querySelector('#inpRouteStSearch'), resSt = box.querySelector('#routeStSearchResults');
      if (inpSt && resSt) {
        this._bindSearchStationPickClicks(resSt);
        inpSt.addEventListener('input', (e) => { this.searchStationQuery = e.target.value; resSt.innerHTML = this._buildSearchStationHitsHtml(this.searchStationQuery); this._bindSearchStationPickClicks(resSt); });
        inpSt.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const hits = this.searchAllStations(this.searchStationQuery, 1); if (hits.length > 0) { const tok = hits[0].isHub ? hits[0].hubKey : `minor:${hits[0].stIdx}`; if (this.searchTargetField === 'from') this.searchFrom = tok; else this.searchTo = tok; this.searchStationQuery = ''; this._renderSearchPane(); } } });
      }
      box.querySelector('#inpSearchTime').addEventListener('change', (e) => { const parts = (e.target.value || '08:00').split(':'); this.searchTimeMin = (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0); });
      box.querySelector('#btnSearchNowTime').addEventListener('click', () => { this.searchFrom = this.getCurrentPlayerToken(); this.searchTimeMin = Math.floor(this.simMin); this._renderSearchPane(); });
      box.querySelector('#btnSearchSwap').addEventListener('click', () => { const tmp = this.searchFrom; this.searchFrom = this.searchTo; this.searchTo = tmp; this._renderSearchPane(); });
      box.querySelector('#btnRunRouteSearch').addEventListener('click', () => this.runRouteSearch());
      box.querySelectorAll('[data-srstart]').forEach((b) => b.addEventListener('click', () => this.applySearchResultToPlan(Number(b.dataset.srstart), true)));
      box.querySelectorAll('[data-srplan]').forEach((b) => b.addEventListener('click', () => this.applySearchResultToPlan(Number(b.dataset.srplan), false)));
    }
    _focusTrainOnMap(trainId) {
      this.selectedTrainId = trainId;
      const snap = this.activeSnapshots.find((s) => s.train.id === trainId);
      if (snap) this.viewer.flyTo(snap.lat, snap.lon, Math.max(130, this.viewer.zoom));
      else { const tr = this.trainById[trainId]; if (tr && tr.stops.length > 0 && this.data.stations[tr.stops[0].st]) { const s0 = this.data.stations[tr.stops[0].st]; this.viewer.flyTo(s0.lat, s0.lon, Math.max(115, this.viewer.zoom)); } }
      this.viewer.audio.playClick();
    }

    _getLineTrains(lineId, dir) {
      const lnMeta = this.lineMetaById[lineId]; if (!lnMeta || !this.schedule) return { orderedHubs: [], rows: [] };
      const orderedHubs = dir === 'down' ? lnMeta.hubs : lnMeta.hubs.slice().reverse(), hubPos = {};
      orderedHubs.forEach((h, i) => { hubPos[h] = i; });
      const matched = [];
      for (const tr of this.schedule.trains) {
        if (!tr.lineIds.includes(lineId)) continue;
        const onLine = tr.stops.filter((s) => hubPos[s.st] !== undefined);
        if (onLine.length < 2 || hubPos[onLine[0].st] >= hubPos[onLine[onLine.length - 1].st]) continue;
        matched.push({ tr, firstDep: onLine[0].dep % 1440, stopMap: Object.fromEntries(onLine.map((s) => [s.st, s])) });
      }
      matched.sort((a, b) => a.firstDep - b.firstDep);
      return { orderedHubs, rows: matched };
    }

    _renderTimetablePane() {
      const box = document.getElementById('paneLiveTimetable'); if (!box || !this.schedule) return;
      const lnMeta = this.lineMetaById[this.selectedLineId] || this.schedule.lines[0]; this.selectedLineId = lnMeta.id;
      const { orderedHubs, rows } = this._getLineTrains(lnMeta.id, this.ttDir);
      let totalStCount = orderedHubs.length; const segMinors = [];
      for (let i = 0; i < orderedHubs.length - 1; i++) { const ms = (lnMeta.cat === 'shinkansen' || lnMeta.cat === 'ferry') ? [] : this.getOrderedMinorStations(orderedHubs[i], orderedHubs[i + 1]); segMinors.push(ms); totalStCount += ms.length; }
      const filtered = rows.filter((item) => {
        const m = item.firstDep;
        if (this.ttWindow === 'morning' && !(m >= 0 && m < 480)) return false;
        if (this.ttWindow === 'day' && !(m >= 480 && m < 840)) return false;
        if (this.ttWindow === 'evening' && !(m >= 840 && m < 1140)) return false;
        if (this.ttWindow === 'night' && !(m >= 1140)) return false;
        if (this.ttTypeFilter === 'express' && !['bluetrain', 'ltd', 'exp', 'rapid', 'shinkansen'].includes(item.tr.type)) return false;
        return true;
      });
      const dirLabelDn = `${this.data.stations[lnMeta.hubs[0]].label} ➔ ${this.data.stations[lnMeta.hubs[lnMeta.hubs.length - 1]].label}`, dirLabelUp = `${this.data.stations[lnMeta.hubs[lnMeta.hubs.length - 1]].label} ➔ ${this.data.stations[lnMeta.hubs[0]].label}`;
      const areaMap = {shinkansen:'【0系新幹線】',hokkaido:'【北海道】',tohoku:'【東北】',kanto_joshinetsu:'【関東信越】',hokuriku_kansai:'【北陸近畿】',chugoku_shikoku:'【中四国】',kyushu:'【九州】'};
      let html = `<div class="lr-tt-controls"><select id="selLiveLine" class="carriage-select" style="max-width:100%;width:100%;">${this.schedule.lines.map((l) => `<option value="${l.id}" ${l.id === lnMeta.id ? 'selected' : ''}>${areaMap[l.area]||'【本州C】'}${l.name}（${l.km.toFixed(1)}km${l.cat === 'ferry' ? '・連絡船' : (l.singleTrack ? '・単線' : '・複線')}）</option>`).join('')}</select><div class="lr-tt-row"><button type="button" class="dep-flt-btn ${this.ttDir === 'down' ? 'active' : ''}" data-ttdir="down">下り: ${dirLabelDn}</button><button type="button" class="dep-flt-btn ${this.ttDir === 'up' ? 'active' : ''}" data-ttdir="up">上り: ${dirLabelUp}</button>${totalStCount > orderedHubs.length ? `<button type="button" class="dep-flt-btn ${this.ttShowAllStations ? 'active' : ''}" id="btnToggleTtAllSt">🚉 全駅時刻(${totalStCount}駅)</button>` : ''}</div><div class="lr-tt-row">${[['all','終日'],['morning','早朝0-8'],['day','昼8-14'],['evening','夕14-19'],['night','夜19-24']].map(([id, lbl]) => `<button type="button" class="dep-flt-btn ${this.ttWindow === id ? 'active' : ''}" data-ttwin="${id}">${lbl}</button>`).join('')}<button type="button" class="dep-flt-btn ${this.ttTypeFilter === 'express' ? 'active' : ''}" data-tttype="express">🚄優等のみ</button><button type="button" class="dep-flt-btn ${this.ttTypeFilter === 'all' ? 'active' : ''}" data-tttype="all">全種別(${filtered.length})</button></div></div><div class="lr-tt-caption">※${areaMap[lnMeta.area]||'【本州C】'}${lnMeta.name} 縦組み時刻表（<code>レ</code>＝通過 ／ 左列の駅名タップでホーム移動・途中下車予約）</div><div class="lr-tt-scroll">`;
      if (filtered.length === 0) html += `<div class="lr-empty">この条件に一致する列車はありません。</div>`;
      else {
        const displayCols = filtered.slice(0, 28);
        html += `<table class="jtb-table"><thead><tr><th class="jtb-st-col">駅名</th>`;
        for (const item of displayCols) { const tr = item.tr, stStyle = TYPE_STYLES[tr.type] || TYPE_STYLES.local; html += `<th class="jtb-tr-col ${tr.id === this.selectedTrainId ? 'selected' : ''}" data-tttr="${tr.id}"><div class="jtb-no">${tr.no}</div><div class="jtb-badge" style="background:${stStyle.color};">${stStyle.short}</div><div class="jtb-name">${tr.name.replace(/（[^）]+）/g, '').replace(/特急|急行/g, '')}</div><button type="button" class="jtb-add-btn" data-ttadd="${tr.id}">＋計画</button></th>`; }
        html += `</tr></thead><tbody>`;
        for (let hi = 0; hi < orderedHubs.length; hi++) {
          const hk = orderedHubs[hi], lbl = this.data.stations[hk] ? this.data.stations[hk].label : hk, isHere = (this.playerMinorIdx === null && hk === this.playerHub);
          html += `<tr class="${isHere ? 'jtb-player-row' : ''}"><th class="jtb-st-col" data-tthub="${hk}">${isHere ? '📍' : ''}${lbl}</th>`;
          for (const item of displayCols) { const st = item.stopMap[hk]; if (!st) html += `<td class="jtb-cell jtb-empty">‥</td>`; else if (st.pass) html += `<td class="jtb-cell jtb-pass">レ</td>`; else html += `<td class="jtb-cell" data-tttr="${item.tr.id}">${fmtMin(st.dep)}${st.event ? `<span class="jtb-ev" title="${st.event}">⏳</span>` : ''}</td>`; }
          html += `</tr>`;
          if (this.ttShowAllStations && hi < orderedHubs.length - 1 && segMinors[hi].length > 0) {
            const hNext = orderedHubs[hi + 1];
            for (const m of segMinors[hi]) {
              const isMHere = this.playerMinorIdx === m.stIdx;
              html += `<tr class="jtb-minor-row ${isMHere ? 'jtb-player-row' : ''}"><th class="jtb-st-col is-minor" data-ttminor="${m.stIdx}">${isMHere ? '📍' : '・'}${m.name}</th>`;
              for (const item of displayCols) { const sA = item.stopMap[hk], sB = item.stopMap[hNext]; if (!sA || !sB || sB.arr <= sA.dep) html += `<td class="jtb-cell jtb-empty">‥</td>`; else if (item.tr.type === 'local' || item.tr.type === 'mixed') html += `<td class="jtb-cell jtb-minor-time" data-tttr="${item.tr.id}">${fmtMin(Math.round(sA.dep + (sB.arr - sA.dep) * m.frac))}</td>`; else html += `<td class="jtb-cell jtb-pass">レ</td>`; }
              html += `</tr>`;
            }
          }
        }
        html += `</tbody></table>`;
      }
      html += `</div>`; box.innerHTML = html;
      box.querySelector('#selLiveLine').addEventListener('change', (e) => { this.selectedLineId = Number(e.target.value); this._renderTimetablePane(); });
      const btnAllSt = box.querySelector('#btnToggleTtAllSt'); if (btnAllSt) btnAllSt.addEventListener('click', () => { this.ttShowAllStations = !this.ttShowAllStations; this.viewer.audio.playClick(); this._renderTimetablePane(); });
      box.querySelectorAll('[data-ttdir]').forEach((b) => b.addEventListener('click', () => { this.ttDir = b.dataset.ttdir; this._renderTimetablePane(); }));
      box.querySelectorAll('[data-ttwin]').forEach((b) => b.addEventListener('click', () => { this.ttWindow = b.dataset.ttwin; this._renderTimetablePane(); }));
      box.querySelectorAll('[data-tttype]').forEach((b) => b.addEventListener('click', () => { this.ttTypeFilter = b.dataset.tttype; this._renderTimetablePane(); }));
      box.querySelectorAll('[data-ttadd]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); this.addTrainToPlan(b.dataset.ttadd); }));
      box.querySelectorAll('[data-tttr]').forEach((el) => el.addEventListener('click', () => { this._focusTrainOnMap(el.dataset.tttr); this._renderTimetablePane(); }));
      box.querySelectorAll('[data-tthub]').forEach((el) => el.addEventListener('click', () => { if (this.ridingTrainId) this.setPlannedAlight(el.dataset.tthub); else this.warpPlayerToHub(el.dataset.tthub); }));
      box.querySelectorAll('[data-ttminor]').forEach((el) => el.addEventListener('click', () => { const idx = Number(el.dataset.ttminor); if (this.ridingTrainId) this.setPlannedAlightMinor(idx); else this.warpPlayerToMinorStation(idx); }));
    }
    _renderDiagramPane() {
      const box = document.getElementById('paneLiveDiagram'); if (!box || !this.schedule) return;
      const lnMeta = this.lineMetaById[this.selectedLineId] || this.schedule.lines[0]; this.selectedLineId = lnMeta.id;
      box.innerHTML = `<div class="lr-tt-controls"><select id="selDiagLine" class="carriage-select" style="max-width:100%;width:100%;">${this.schedule.lines.map((l) => `<option value="${l.id}" ${l.id === lnMeta.id ? 'selected' : ''}>${({hokkaido:'【北海道】',tohoku:'【東北】',kanto_joshinetsu:'【関東信越】',hokuriku_kansai:'【北陸近畿】',chugoku_shikoku:'【中四国】',kyushu:'【九州】'})[l.area]||'【本州C】'}${l.name}（${l.cat === 'ferry' ? '連絡船' : (l.singleTrack ? '単線' : '複線')}）</option>`).join('')}</select><div class="lr-tt-row"><button type="button" class="dep-flt-btn" id="btnDiagPrev">◀ 3時間前</button><button type="button" class="dep-flt-btn" id="btnDiagNow">現在時刻へ</button><button type="button" class="dep-flt-btn" id="btnDiagNext">3時間後 ▶</button><button type="button" class="dep-flt-btn ${this.diagWindowSpan === 360 ? 'active' : ''}" data-dspan="360">6時間</button><button type="button" class="dep-flt-btn ${this.diagWindowSpan === 720 ? 'active' : ''}" data-dspan="720">12時間</button><button type="button" class="dep-flt-btn ${this.diagWindowSpan === 1440 ? 'active' : ''}" data-dspan="1440">24時間</button></div></div><div class="lr-tt-caption">横軸＝時刻（タップで時計ジャンプ）／縦軸＝駅｜赤＝特急・青＝寝台・橙＝急行・緑＝普通</div><div class="lr-diag-wrap"><canvas id="liveDiagramCanvas" width="420" height="380"></canvas></div>`;
      box.querySelector('#selDiagLine').addEventListener('change', (e) => { this.selectedLineId = Number(e.target.value); this._drawDiagramCanvas(); });
      box.querySelector('#btnDiagPrev').addEventListener('click', () => { this.diagWindowStart = Math.max(0, this.diagWindowStart - 180); this._drawDiagramCanvas(); });
      box.querySelector('#btnDiagNow').addEventListener('click', () => { this.diagWindowStart = Math.max(0, Math.min(1440 - this.diagWindowSpan, Math.floor(this.simMin / 60) * 60 - 60)); this._drawDiagramCanvas(); });
      box.querySelector('#btnDiagNext').addEventListener('click', () => { this.diagWindowStart = Math.min(1440 - this.diagWindowSpan, this.diagWindowStart + 180); this._drawDiagramCanvas(); });
      box.querySelectorAll('[data-dspan]').forEach((b) => b.addEventListener('click', () => { this.diagWindowSpan = Number(b.dataset.dspan); this.diagWindowStart = Math.max(0, Math.min(1440 - this.diagWindowSpan, this.diagWindowStart)); this._renderDiagramPane(); }));
      const canvas = box.querySelector('#liveDiagramCanvas');
      if (canvas) canvas.addEventListener('click', (e) => { const rect = canvas.getBoundingClientRect(), x = ((e.clientX - rect.left) / rect.width) * canvas.width; if (x >= 62 && x <= canvas.width - 12) this.setSimTime(this.diagWindowStart + ((x - 62) / (canvas.width - 74)) * this.diagWindowSpan); });
      this._drawDiagramCanvas();
    }

    _drawDiagramCanvas() {
      const canvas = document.getElementById('liveDiagramCanvas'); if (!canvas || !this.schedule) return;
      const lnMeta = this.lineMetaById[this.selectedLineId] || this.schedule.lines[0], ctx = canvas.getContext('2d');
      const W = canvas.width, H = canvas.height, padL = 62, padR = 12, padT = 22, padB = 18, plotW = W - padL - padR, plotH = H - padT - padB;
      ctx.fillStyle = '#091121'; ctx.fillRect(0, 0, W, H);
      const hubs = lnMeta.hubs, yByHub = {};
      for (let i = 0; i < hubs.length; i++) yByHub[hubs[i]] = padT + (hubs.length > 1 ? (i / (hubs.length - 1)) * plotH : plotH * 0.5);
      const t0 = this.diagWindowStart, t1 = t0 + this.diagWindowSpan, xOf = (m) => padL + ((m - t0) / this.diagWindowSpan) * plotW;
      ctx.font = '10px monospace'; ctx.textAlign = 'center';
      const stepH = this.diagWindowSpan >= 1440 ? 2 : 1;
      for (let h = Math.ceil(t0 / 60); h <= Math.floor(t1 / 60); h += stepH) {
        const x = xOf(h * 60); ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, H - padB); ctx.stroke();
        ctx.fillStyle = '#94a3b8'; ctx.fillText(`${String(h % 24).padStart(2, '0')}:00`, x, 14);
      }
      ctx.font = 'bold 9.8px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      const labelStep = Math.max(1, Math.ceil(hubs.length / 16));
      for (let i = 0; i < hubs.length; i++) {
        const hk = hubs[i], y = yByHub[hk];
        ctx.strokeStyle = hk === this.playerHub ? 'rgba(253,224,71,0.45)' : 'rgba(148,163,184,0.14)'; ctx.lineWidth = hk === this.playerHub ? 1.5 : 1;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
        if (i === 0 || i === hubs.length - 1 || i % labelStep === 0 || hk === this.playerHub) { ctx.fillStyle = hk === this.playerHub ? '#fde047' : '#cbd5e1'; ctx.fillText((this.data.stations[hk] ? this.data.stations[hk].label : hk).slice(0, 5), padL - 5, y); }
      }
      ctx.save(); ctx.beginPath(); ctx.rect(padL, padT - 2, plotW, plotH + 4); ctx.clip();
      for (const tr of this.schedule.trains) {
        if (!tr.lineIds.includes(lnMeta.id)) continue;
        const onLine = tr.stops.filter((s) => yByHub[s.st] !== undefined); if (onLine.length < 2) continue;
        const stStyle = TYPE_STYLES[tr.type] || TYPE_STYLES.local, isFocus = tr.id === this.ridingTrainId || tr.id === this.selectedTrainId;
        ctx.strokeStyle = isFocus ? '#ffffff' : stStyle.color; ctx.lineWidth = isFocus ? 3.2 : (tr.type === 'local' ? 1.1 : 2.0); ctx.globalAlpha = isFocus ? 1.0 : (tr.type === 'local' ? 0.62 : 0.92);
        for (const shift of [-1440, 0, 1440]) {
          if (onLine[onLine.length - 1].dep + shift < t0 || onLine[0].arr + shift > t1) continue;
          ctx.beginPath();
          for (let i = 0; i < onLine.length; i++) {
            const s = onLine[i], y = yByHub[s.st], xa = xOf(s.arr + shift), xd = xOf(s.dep + shift);
            if (i === 0) ctx.moveTo(xd, y); else { ctx.lineTo(xa, y); if (xd > xa) ctx.lineTo(xd, y); }
          }
          ctx.stroke();
        }
      }
      if (this.simMin >= t0 && this.simMin <= t1) { const nx = xOf(this.simMin); ctx.globalAlpha = 1.0; ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(nx, padT); ctx.lineTo(nx, H - padB); ctx.stroke(); ctx.setLineDash([]); }
      ctx.restore();
    }

    _renderPlanPane() {
      const box = document.getElementById('paneLivePlan'); if (!box || !this.schedule) return;
      let html = `<div class="lr-plan-presets"><div class="lr-stop-title">🔰 時刻表モデル行程（1タップで読み込み＆接続・運賃検証）：</div><div class="lr-tt-row"><button type="button" class="dep-flt-btn" data-presetplan="sanin_824_longest">🚂 山陰824レ 日本最長鈍行18h29m(門司→福知山)</button><button type="button" class="dep-flt-btn" data-presetplan="sleeper_kii">🌙 寝台特急紀伊 東京→亀山→紀伊勝浦</button><button type="button" class="dep-flt-btn" data-presetplan="asashio3_amanohashidate">🌉 特急あさしお3号 京都→天橋立→鳥取</button><button type="button" class="dep-flt-btn" data-presetplan="fuji_24h_direct">🌙 寝台特急はやぶさ 東京→西鹿児島 日本最長22h04m通し</button><button type="button" class="dep-flt-btn" data-presetplan="hakuchou_1040">🌊 特急白鳥 大阪→新潟→青森1,040km通し</button><button type="button" class="dep-flt-btn" data-presetplan="hakutaka_noto">❄️ 上越はくたか＆夜行能登 上野⇄金沢</button><button type="button" class="dep-flt-btn" data-presetplan="hikari1_hakata">🚅 07:00ひかり1号 東京→博多6h40m</button><button type="button" class="dep-flt-btn" data-presetplan="fuji_alps">🗻 東京→身延→あずさ松本</button><button type="button" class="dep-flt-btn" data-presetplan="kii_loop">🌊 名古屋→南紀→くろしお</button><button type="button" class="dep-flt-btn" data-presetplan="ogaki_night">🌙 23:30大垣夜行→新快速</button><button type="button" class="dep-flt-btn" data-presetplan="ueno_hatsukari_sap">🍎 上野はつかり→青函→札幌</button><button type="button" class="dep-flt-btn" data-presetplan="aomori_fukaura">🌅 青森→急行深浦(五能線)</button><button type="button" class="dep-flt-btn" data-presetplan="ueno_iide_nicchu">🚂 上野いいで→喜多方・日中線</button><button type="button" class="dep-flt-btn" data-presetplan="ueno_asama">🏔️ 上野あさま→横川・直江津</button><button type="button" class="dep-flt-btn" data-presetplan="ueno_toki_akatani">❄️ 上野とき→新潟・赤谷線</button><button type="button" class="dep-flt-btn" data-presetplan="tokyo_boso_kihara">🌊 東京わかしお→外房・木原線</button><button type="button" class="dep-flt-btn" data-presetplan="osaka_noto">⚡ 大阪雷鳥→金沢・能登線</button><button type="button" class="dep-flt-btn" data-presetplan="osaka_ama">🌊 大阪はまかぜ→天橋立</button><button type="button" class="dep-flt-btn" data-presetplan="nagoya_ise">⛩️ 名古屋いせ→伊勢・鳥羽</button><button type="button" class="dep-flt-btn" data-presetplan="seikan_ozora">⛴️ 青函→石勝おおぞら</button><button type="button" class="dep-flt-btn" data-presetplan="sap_tenpoku">❄️ 札幌→急行天北→稚内</button><button type="button" class="dep-flt-btn" data-presetplan="tokyo_uko">🌙 東京ブルトレ→宇高→高松</button><button type="button" class="dep-flt-btn" data-presetplan="kure_nihori">🚢 呉→幻の仁堀航路→松山</button><button type="button" class="dep-flt-btn" data-presetplan="kyoto_taisha">⛩️ 京都まつかぜ→出雲大社</button><button type="button" class="dep-flt-btn" data-presetplan="moji_ariake_makurazaki">🌋 門司有明→西鹿児島→最南端枕崎</button><button type="button" class="dep-flt-btn" data-presetplan="hakata_hirado">🏮 博多→急行平戸(最西端平戸口)</button><button type="button" class="dep-flt-btn" data-presetplan="hakata_ooyodo">⛰️ 博多→特急おおよど(肥薩線)</button></div></div>`;
      if (this.planLegs.length === 0) html += `<div class="lr-empty">行程メモが空です。<strong>「🔍 乗換検索」</strong>でルートを一括登録するか、<strong>「📖 時刻表」</strong>の <code>＋計画</code> から便を追加してください！</div>`;
      else {
        html += `<div class="lr-plan-list">`;
        let prevArr = null, prevHub = null, sumKm = 0, sumSur = 0;
        this.planLegs.forEach((leg, idx) => {
          const tr = this.trainById[leg.trainId]; if (!tr) return;
          const hasMB = typeof leg.boardMinorIdx === 'number' && this.minorMetaByIdx[leg.boardMinorIdx], hasMA = typeof leg.alightMinorIdx === 'number' && this.minorMetaByIdx[leg.alightMinorIdx];
          const stopList = tr.stops.filter((x) => !x.pass), bStop = stopList.find((x) => x.st === leg.boardHub) || stopList[0], aStop = stopList.find((x) => x.st === leg.alightHub) || stopList[stopList.length - 1];
          const bIdxAll = tr.stops.indexOf(bStop), aIdxAll = tr.stops.indexOf(aStop);
          const km = (typeof leg.km === 'number' && leg.km > 0) ? leg.km : ((this.routeFinder && aIdxAll > bIdxAll) ? this.routeFinder.calcTrainSegmentKm(tr, bIdxAll, aIdxAll) : 0);
          const sur = this.v4 ? this.v4.calcSurcharge1981(tr.type, km) + (this.v4.hoverFee1980 ? this.v4.hoverFee1980(tr) : 0) : 0; sumKm += km; sumSur += sur;
          const stStyle = TYPE_STYLES[tr.type] || TYPE_STYLES.local, curBTok = hasMB ? `minor:${leg.boardMinorIdx}` : bStop.st, curATok = hasMA ? `minor:${leg.alightMinorIdx}` : aStop.st;
          const curDep = typeof leg.depMin === 'number' ? leg.depMin : bStop.dep, curArr = typeof leg.arrMin === 'number' ? leg.arrMin : aStop.arr;
          let connHtml = '';
          if (idx > 0 && prevArr !== null) {
            if (prevHub !== curBTok) connHtml = `<div class="lr-conn bad">⚠️ 乗換駅が不一致</div>`;
            else { let diff = (curDep % 1440) - (prevArr % 1440); if (diff < -720) diff += 1440; if (diff < 0) connHtml = `<div class="lr-conn bad">❌ 乗り遅れ（${Math.abs(Math.round(diff))}分差）</div>`; else if (diff < 4) connHtml = `<div class="lr-conn warn">⚠️ ギリギリ接続（乗換 ${Math.round(diff)}分）</div>`; else connHtml = `<div class="lr-conn ok">✅ 接続OK（乗換待ち ${Math.round(diff)}分）</div>`; }
          }
          prevArr = curArr; prevHub = curATok;
          const selHtml = (hasMB || hasMA)
            ? `<div class="lr-rc-note" style="margin-top:4px;color:#e0f2fe;">乗: <strong>${hasMB ? `・${this.minorMetaByIdx[leg.boardMinorIdx].name}` : this.data.stations[bStop.st].label}</strong> (${fmtMin(curDep)}発) ➔ 降: <strong>${hasMA ? `・${this.minorMetaByIdx[leg.alightMinorIdx].name}` : this.data.stations[aStop.st].label}</strong> (${fmtMin(curArr)}着) <span class="lr-minor-badge">無人・中間駅連携</span></div>`
            : `<div class="lr-plan-sels"><label>乗:<select class="lr-plan-sel" data-pidx="${idx}" data-pfield="board">${stopList.slice(0, -1).map((x) => `<option value="${x.st}" ${x.st === bStop.st ? 'selected' : ''}>${this.data.stations[x.st].label} (${fmtMin(x.dep)}発)</option>`).join('')}</select></label><label>降:<select class="lr-plan-sel" data-pidx="${idx}" data-pfield="alight">${stopList.filter((x) => tr.stops.indexOf(x) > bIdxAll).map((x) => `<option value="${x.st}" ${x.st === aStop.st ? 'selected' : ''}>${this.data.stations[x.st].label} (${fmtMin(x.arr)}着)</option>`).join('')}</select></label></div>`;
          html += `${connHtml}<div class="lr-plan-card"><div class="lr-plan-head"><span class="lr-type-pill" style="background:${stStyle.color};">${stStyle.badge}</span><strong>${idx + 1}. ${tr.no} ${tr.name}</strong><span style="font-size:10.5px;color:#fde047;">${km.toFixed(1)}km${sur > 0 ? `/+¥${sur}` : ''}</span><button type="button" class="lr-del-btn" data-delplan="${idx}">✕</button></div>${selHtml}</div>`;
        });
        const estBase = this.v4 ? this.v4.calcBaseFare1981(sumKm) : 0;
        html += `</div><div class="lr-notice-strip" style="margin-top:6px;"><strong>💴 1981年 計画合計試算：¥${(estBase + sumSur).toLocaleString()}</strong><span>総距離 ${sumKm.toFixed(1)}km（普通運賃 ¥${estBase.toLocaleString()} ＋ 急行・特急・寝台料金 ¥${sumSur.toLocaleString()}）</span></div><div class="lr-home-tools" style="margin-top:6px;"><button type="button" class="tour-btn primary" id="btnStartFromPlan">🎒 最初の駅の4分前から旅開始 ▶</button><button type="button" class="tour-btn" id="btnClearPlan">🗑️ クリア</button></div>`;
      }
      box.innerHTML = html;
      box.querySelectorAll('[data-presetplan]').forEach((b) => b.addEventListener('click', () => this.loadPresetPlan(b.dataset.presetplan)));
      box.querySelectorAll('[data-delplan]').forEach((b) => b.addEventListener('click', () => { this.planLegs.splice(Number(b.dataset.delplan), 1); this.renderPanel(); }));
      box.querySelectorAll('.lr-plan-sel').forEach((sel) => sel.addEventListener('change', (e) => { const i = Number(sel.dataset.pidx); if (this.planLegs[i]) { if (sel.dataset.pfield === 'board') this.planLegs[i].boardHub = e.target.value; else this.planLegs[i].alightHub = e.target.value; this.renderPanel(); } }));
      const btnStart = box.querySelector('#btnStartFromPlan'); if (btnStart) btnStart.addEventListener('click', () => this.startFromPlanFirstLeg());
      const btnClear = box.querySelector('#btnClearPlan'); if (btnClear) btnClear.addEventListener('click', () => { this.planLegs = []; this.renderPanel(); });
    }

    _renderChasePane() {
      const box = document.getElementById('paneLiveChase'); if (!box || !this.liveChase || !this.ledger) return;
      const lc = this.liveChase;
      let html = '';
      if (lc.active) {
        const spotted = lc.isPlayerSpotted();
        const cpStr = lc.checkpoints.length > 0 ? lc.checkpoints.map((c) => `${lc.collectedCPs.has(c) ? '✅' : '🚩'}${this.data.stations[c].label}`).join(' / ') + ` ➔ 🏁${this.data.stations[lc.goalHub].label}` : `⏱️ ${fmtMin(lc.endAbsMin)} まで耐久逃走`;
        html += `<div class="lr-riding-card" style="border-color:${lc.finished ? (lc.outcome === 'clear' ? '#34d399' : '#fb7185') : '#ef4444'};"><div class="lr-rc-head"><strong>🚨 ${lc.stage.title}</strong></div>${lc.finished ? `<div class="lr-conn ${lc.outcome === 'clear' ? 'ok' : 'bad'}">${lc.outcome === 'clear' ? '🎊 脱出・逃走クリア！' : '🚨 追跡班に確保されました…'}（時刻表トリック ${lc.trickEscapes}回）</div>` : ''}<div class="lr-rc-note">目標：<strong>${cpStr}</strong><br/>状態：<strong>${spotted ? '🚨 特急・急行で位置バレ中' : '🕵️ 普通・隠密中'}</strong>${lc.stealthShield > 0 ? ' ／ 🌲秘境シールドON' : ''}<br/>追跡班：<strong>${lc.hunter.statusText}</strong>（距離 <strong>${lc.dangerDistKm}km</strong>）<br/>時刻表トリック成功：<strong>${lc.trickEscapes}回</strong></div><div class="lr-home-tools">${!lc.finished ? `<button type="button" class="tour-btn primary" id="btnLcDecoy">🎭 偽電報(¥600)</button>` : ''}<button type="button" class="tour-btn" id="btnLcGoHome">🚉 ホームへ戻る</button><button type="button" class="tour-btn" id="btnLcStop">🛑 終了</button></div></div>`;
      } else {
        html += `<div class="lr-station-bar"><div class="lr-stop-title">🚨 24時間実列車「時刻表トリック鬼ごっこ」（試作）</div><p class="lr-rc-note">鬼も同じ${this.schedule.trains.length.toLocaleString()}本のダイヤ列車に乗って追跡！普通列車は隠密、L特急・急行は高速だが位置バレ。1本差で先発列車に飛び乗り、鬼をホームに置き去りにしよう！</p>${lc.getStages().map((s) => `<div class="lr-arr-card"><div class="lr-arr-top"><span class="lr-type-pill" style="background:#dc2626;">${s.diff}</span><strong class="lr-arr-name">${s.title}</strong></div><div class="lr-rc-note">${s.desc}</div><div class="lr-arr-btns"><button type="button" class="lr-board-now-btn" data-lcstart="${s.id}">🚨 この舞台で開始（資金¥${s.budget.toLocaleString()}）▶</button></div></div>`).join('')}</div>`;
      }
      const ld = this.ledger;
      html += `<div class="lr-station-bar"><div class="lr-st-head"><strong>🍱 昭和56年 旅帳・収支</strong><strong style="color:#6ee7b7;">残 ¥${ld.money.toLocaleString()}</strong></div><div class="lr-rc-note">総乗距離：<strong>${ld.totalKm.toFixed(1)}km</strong>（運賃¥${ld.spentBaseFare.toLocaleString()}／特急料金¥${ld.spentSurcharge.toLocaleString()}／飲食¥${ld.spentFood.toLocaleString()}）<br/>収集：🍱駅弁 <strong>${ld.boughtEkiben.size}/79</strong> ／ 🍜そば <strong>${ld.eatenNoodles.size}</strong> ／ 💮駅スタンプ <strong>${ld.stampedHubs.size}</strong></div><div class="lr-home-tools"><button type="button" class="lr-mini-btn" id="btnLedgerRefill">💴 旅費補充(+¥10,000)</button><button type="button" class="lr-mini-btn" id="btnLedgerReset">🔄 旅帳リセット</button></div><div class="lr-ledger-log">${ld.history.length === 0 ? '<div class="lr-empty">まだ乗車・購入履歴はありません。</div>' : ld.history.slice(0, 12).map((h) => `<div class="lr-log-row"><span>${h.time} ${h.text}</span><strong>${h.deltaYen < 0 ? `−¥${Math.abs(h.deltaYen).toLocaleString()}` : '無料'}</strong></div>`).join('')}</div></div>`;
      box.innerHTML = html;
      box.querySelectorAll('[data-lcstart]').forEach((b) => b.addEventListener('click', () => { this.liveChase.startStage(b.dataset.lcstart); this.panelTab = 'home'; this.renderPanel(); }));
      const bDecoy = box.querySelector('#btnLcDecoy'); if (bDecoy) bDecoy.addEventListener('click', () => this.liveChase.triggerDecoy());
      const bHome = box.querySelector('#btnLcGoHome'); if (bHome) bHome.addEventListener('click', () => { this.panelTab = 'home'; this.renderPanel(); });
      const bStop = box.querySelector('#btnLcStop'); if (bStop) bStop.addEventListener('click', () => this.liveChase.stopChase());
      const bRefill = box.querySelector('#btnLedgerRefill'); if (bRefill) bRefill.addEventListener('click', () => { this.ledger.money += 10000; this.viewer.audio.playClick(); this.refreshHud(); this._renderChasePane(); });
      const bReset = box.querySelector('#btnLedgerReset'); if (bReset) bReset.addEventListener('click', () => { this.ledger.reset(12000); this.viewer.audio.playClick(); this.refreshHud(); this._renderChasePane(); });
    }
  }

  window.LiveRailController = LiveRailController;
})();
