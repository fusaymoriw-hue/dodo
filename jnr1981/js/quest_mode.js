// 『昭和56年・予算やりくり紀行チャレンジ（お題コース＆故郷ゴール自由設定モード）』
// すごろく・物件買収ではなく、1981年国鉄の本物の「運賃・遠距離逓減・特急/寝台料金・駅弁・車窓撮影」をやりくりして目的地を目指すオリジナルゲームモード！
(function () {
  'use strict';

  // 車両別の追加料金（1kmあたり円）・表定速度（km/h）＆旅情満足度レート
  const CARRIAGE_RATES = {
    kiha:      { surchargePerKm: 0.0,  satPerKm: 1.25, kmPerHour: 42, label: '鈍行（追加¥0・42km/h）' },
    shonan:    { surchargePerKm: 0.0,  satPerKm: 1.25, kmPerHour: 54, label: '普通（追加¥0・54km/h）' },
    retro:     { surchargePerKm: 4.2,  satPerKm: 2.30, kmPerHour: 64, label: '急行（+¥4/km・64km/h）' },
    limited:   { surchargePerKm: 8.5,  satPerKm: 3.00, kmPerHour: 88, label: 'L特急（+¥8.5/km・88km/h）' },
    bluetrain:    { surchargePerKm: 13.0, satPerKm: 4.40, kmPerHour: 78,  label: '寝台特急（+¥13/km・夜行◎）' },
    shinkansen_0: { surchargePerKm: 16.0, satPerKm: 4.60, kmPerHour: 185, label: '0系新幹線（+¥16/km・超高速185km/h）' },
  };

  // 名作お題コース8選（1981年昭和56年の象徴的な旅テーマ＋発車時刻・目標到着時刻）
  const QUEST_PRESETS = [
    {
      id: 'q_fuji',
      diff: '初級',
      title: '🗻 東海道・富士山と茶畑の旅',
      startName: '東京',
      goalName: '静岡',
      budget: 4200,
      targetSat: 480,
      startMin: 8 * 60,        // 1日目 08:00発
      targetMin: 11 * 60 + 30, // 1日目 11:30迄
      hint: '東京から静岡へ行く入門コース！無料の普通列車で進み、時間が足りなくなりそうなら途中で有料の『急行・特急』に切り替えてみましょう。',
    },
    {
      id: 'q_miyajima',
      diff: '初級',
      title: '⛩️ 瀬戸内多島美と安芸の宮島',
      startName: '岡山',
      goalName: '宮島',
      budget: 4600,
      targetSat: 520,
      startMin: 8 * 60 + 30,   // 1日目 08:30発
      targetMin: 12 * 60 + 45, // 1日目 12:45迄
      hint: '尾道水道の島々を眺め、宮島口から国鉄宮島連絡船（25分間隔）に乗り換えて厳島へ！接続待ちには駅スタンプやうどんも！',
    },
    {
      id: 'q_gonou',
      diff: '中級',
      title: '🌅 日本海の夕陽・五能線節約旅',
      startName: '秋田',
      goalName: '弘前',
      budget: 3300,
      targetSat: 500,
      startMin: 13 * 60,       // 1日目 13:00発（夕暮れに日本海通過！）
      targetMin: 18 * 60 + 30, // 1日目 18:30迄
      hint: '13:00秋田発！キハ40で海沿いの五能線を走ると、ちょうど16時台の夕暮れに日本海を通過できます！',
    },
    {
      id: 'q_koufuku',
      diff: '中級',
      title: '🍀 昭和大ブーム「愛の国から幸福へ」',
      startName: '札幌',
      goalName: '幸福',
      budget: 6400,
      targetSat: 650,
      startMin: 7 * 60 + 30,   // 1日目 07:30発
      targetMin: 14 * 60 + 45, // 1日目 14:45迄
      hint: '帯広から出る特定地交・広尾線は1日6本のみ！石勝線でL特急を使って帯広11時台の便に滑り込むと、数時間の接続待ちを短縮できます！',
    },
    {
      id: 'q_seikan',
      diff: '中級',
      title: '⛴️ 津軽海峡・青函連絡船で北の大地へ',
      startName: '仙台',
      goalName: '函館',
      budget: 9800,
      targetSat: 850,
      startMin: 7 * 60,        // 1日目 07:00発
      targetMin: 19 * 60 + 30, // 1日目 19:30迄
      hint: '青森港15:00出港の青函連絡船に間に合うかが勝負！鈍行のみだと数分差で乗り遅れて17:15便待ちになるため、一部区間のL特急活用がカギ！',
    },
    {
      id: 'q_shimonada',
      diff: '中級',
      title: '🌊 海に一番近い駅「下灘」を訪ねて',
      startName: '大阪',
      goalName: '下灘',
      budget: 8600,
      targetSat: 820,
      startMin: 7 * 60 + 30,   // 1日目 07:30発
      targetMin: 18 * 60,      // 1日目 18:00迄
      hint: '宇高連絡船（毎時15分出港）で四国へ渡り、ちょうど夕陽が沈む17時台の下灘駅を目指しましょう！',
    },
    {
      id: 'q_makurazaki',
      diff: '上級',
      title: '🌋 桜島と日本最南端・枕崎への旅',
      startName: '博多',
      goalName: '枕崎',
      budget: 9200,
      targetSat: 920,
      startMin: 7 * 60,        // 1日目 07:00発
      targetMin: 18 * 60 + 30, // 1日目 18:30迄
      hint: '西鹿児島でローカル線の指宿枕崎線に乗り換え！待ち時間があればホームで九州名物かしわうどんや駅スタンプをどうぞ。',
    },
    {
      id: 'q_bluetrain',
      diff: '特級',
      title: '👑 昭和56年・列島1,100km夜行大紀行',
      startName: '東京',
      goalName: '博多',
      budget: 21500,
      targetSat: 1650,
      startMin: 16 * 60 + 30,         // 1日目 16:30東京発（ブルトレ黄金ダイヤ！）
      targetMin: 1440 + 11 * 60 + 30, // 2日目 11:30迄
      hint: '16:30東京発の夜行ダイヤ！夜間(19:00〜05:30)を24系ブルートレイン寝台で走ると「夜行寝台快適ボーナス」が加算され翌朝九州へ到着します！',
    },
  ];

  class QuestModeController {
    constructor(viewer) {
      this.viewer = viewer;
      this.data = window.JNR_1981_DATA;
      this.allSt = window.JNR_1981_ALL_STATIONS;

      // エッジごとの所属路線マップ（乗換駅での異路線乗り継ぎ＆1981ダイヤ接続待ち判定用）
      this.edgeLines = {};
      if (this.data && this.data.lines) {
        for (const ln of this.data.lines) {
          for (const seg of ln.segs) {
            for (let i = 0; i < seg.length - 1; i++) {
              const a = seg[i], b = seg[i + 1];
              const ek = a <= b ? `${a}|${b}` : `${b}|${a}`;
              if (!this.edgeLines[ek]) this.edgeLines[ek] = [];
              if (!this.edgeLines[ek].includes(ln)) this.edgeLines[ek].push(ln);
            }
          }
        }
      }

      this.active = false;
      this.questTitle = '';
      this.startStIdx = 0;
      this.goalStIdx = 0;
      this.startName = '東京';
      this.goalName = '静岡';
      this.goalLat = 34.972;
      this.goalLon = 138.389;

      this.initialBudget = 4200;
      this.money = 4200;
      this.traveledKm = 0;
      this.spentBaseFare = 0;
      this.spentSurcharge = 0;
      this.spentEkiben = 0;
      this.spentPlatform = 0;
      this.boughtEkibenIds = new Set();
      this.stampedStations = new Set();
      this.eatenSobaStations = new Set();
      this.kioskStations = new Set();
      this.photoBonusCount = 0;
      this.satisfaction = 0;
      this.targetSat = 500;
      this.sosCount = 0;
      this.finished = false;
      this.pausedForSos = false;
      this.pausedForWait = false;

      // 1981年ダイヤ時計（Day 1 00:00 からの経過分数）
      this.startMin = 8 * 60;
      this.simMin = 8 * 60;
      this.targetMin = 12 * 60;
      this.waitTotalMin = 0;

      // 自由設定フォーム用の選択駅インデックス
      this.customStartIdx = this._findStationByName('東京');
      this.customGoalIdx = this._findStationByName('尾道');
    }

    _findStationByName(name) {
      if (!this.allSt || !this.allSt.all) return 0;
      const clean = (name || '').replace(/餘/g, '余').replace(/萠/g, '萌');
      const exact = this.allSt.all.findIndex((s) => s[0] === name || s[0].replace(/餘/g, '余').replace(/萠/g, '萌') === clean);
      if (exact >= 0) return exact;
      const part = this.allSt.all.findIndex((s) => s[0].replace(/餘/g, '余').replace(/萠/g, '萌').includes(clean));
      return part >= 0 ? part : 0;
    }

    formatSimClock(minVal = this.simMin, compact = false) {
      const m = Math.max(0, Math.round(minVal));
      const day = Math.floor(m / 1440) + 1;
      const hh = String(Math.floor((m % 1440) / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      return compact ? `${day}日 ${hh}:${mm}` : `${day}日目 ${hh}:${mm}`;
    }

    formatTimeShort(minVal = this.simMin) {
      const m = Math.max(0, Math.round(minVal));
      const hh = String(Math.floor((m % 1440) / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    }

    // 1981年（昭和56年）国鉄・遠距離逓減制にもとづく普通運賃計算
    estimateBaseFare(km) {
      if (km <= 0) return 0;
      // 本物の運賃表（時刻表 1980年10月号 p.381）があればそれを使う
      const v4 = window.JNR_V4_FEATURES;
      if (v4 && v4.calcBaseFare1981) return v4.calcBaseFare1981(km);
      const d1 = Math.min(km, 300);
      const d2 = Math.max(0, Math.min(km - 300, 300));
      const d3 = Math.max(0, km - 600);
      return Math.max(120, Math.round((110 + d1 * 10.2 + d2 * 7.8 + d3 * 5.6) / 10) * 10);
    }

    estimateRailKmBetween(stIdxA, stIdxB) {
      if (!this.allSt || !this.allSt.all[stIdxA] || !this.allSt.all[stIdxB]) return 150;
      const a = this.allSt.all[stIdxA];
      const b = this.allSt.all[stIdxB];
      const straightKm = Math.hypot((a[1] - b[1]) * 111, (a[2] - b[2]) * 89);
      // 鉄道の迂回係数（約1.28倍）を加味
      return Math.max(8, Math.round(straightKm * 1.28));
    }

    getCarriageRate() {
      const car = (this.viewer && this.viewer.windowView) ? this.viewer.windowView.carriage : 'kiha';
      return CARRIAGE_RATES[car] || CARRIAGE_RATES.kiha;
    }

    startPresetQuest(presetId) {
      const p = QUEST_PRESETS.find((x) => x.id === presetId) || QUEST_PRESETS[0];
      const sIdx = this._findStationByName(p.startName);
      const gIdx = this._findStationByName(p.goalName);
      this._launchQuest({
        title: p.title,
        startIdx: sIdx,
        goalIdx: gIdx,
        budget: p.budget,
        targetSat: p.targetSat,
        startMin: p.startMin || 8 * 60,
        targetMin: p.targetMin || 15 * 60,
        hint: p.hint,
      });
    }

    startCustomQuest(startIdx, goalIdx, diffMult = 1.55) {
      if (startIdx === goalIdx) {
        if (this.viewer.tour) this.viewer.tour.pushToast('⚠️ 出発駅とゴール駅は別の駅を選んでください！', 'info');
        return;
      }
      const mult = Number.isFinite(Number(diffMult)) ? Number(diffMult) : 1.55;
      const s = this.allSt.all[startIdx];
      const g = this.allSt.all[goalIdx];
      const estKm = this.estimateRailKmBetween(startIdx, goalIdx);
      const baseFare = this.estimateBaseFare(estKm);
      const budget = Math.max(500, Math.round((baseFare * mult + 500) / 100) * 100);
      const targetSat = Math.round(280 + estKm * 1.6);
      const startMin = estKm >= 650 ? 16 * 60 + 30 : 7 * 60 + 30;
      const targetMin = startMin + Math.round((estKm / 46) * 60 + 75);
      this._launchQuest({
        title: `🏡 自由紀行：${s[0]} ➔ ${g[0]}`,
        startIdx,
        goalIdx,
        budget,
        targetSat,
        startMin,
        targetMin,
        hint: `推定約${estKm}km・目標到着 ${this.formatSimClock(targetMin)}。鈍行と特急・連絡船の時刻をやりくりして『${g[0]}駅』を目指しましょう！`,
      });
    }

    _launchQuest(cfg) {
      const s = this.allSt.all[cfg.startIdx];
      const g = this.allSt.all[cfg.goalIdx];
      this.active = true;
      this.questTitle = cfg.title;
      this.startStIdx = cfg.startIdx;
      this.goalStIdx = cfg.goalIdx;
      this.startName = s[0];
      this.goalName = g[0];
      this.goalLat = g[1];
      this.goalLon = g[2];

      this.initialBudget = cfg.budget;
      this.money = cfg.budget;
      this.traveledKm = 0;
      this.spentBaseFare = 0;
      this.spentSurcharge = 0;
      this.spentEkiben = 0;
      this.spentPlatform = 0;
      this._surAccum = 0;
      this.boughtEkibenIds = new Set();
      this.stampedStations = new Set();
      this.eatenSobaStations = new Set();
      this.kioskStations = new Set();
      this.photoBonusCount = 0;
      this.satisfaction = 0;
      this.targetSat = cfg.targetSat;
      this.sosCount = 0;
      this.finished = false;
      this.pausedForSos = false;
      this.pausedForWait = false;
      this.hasDepartedQuest = false;

      this.startMin = cfg.startMin || 8 * 60;
      this.simMin = this.startMin;
      this.targetMin = cfg.targetMin || (this.startMin + 360);
      this.waitTotalMin = 0;

      // クエストモーダルを閉じ、車窓を開き（時間帯は1981年時計連動のauto！）、最初はキハ40鈍行でスタート駅に配置
      const modal = document.getElementById('questModal');
      if (modal) modal.classList.add('hidden');

      if (this.viewer.windowView) {
        this.viewer.windowView.skyMode = 'auto';
        const btnSky = document.getElementById('btnSkyMode');
        if (btnSky) btnSky.textContent = '🌤️自動';
        this.viewer.windowView.setCarriage('kiha', true);
        if (!this.viewer.windowView.visible) this.viewer.windowView.setVisible(true);
      }

      this.goalHubDist = this._computeGoalHubDist(g);

      const tour = this.viewer.tour;
      if (tour) {
        tour.active = true;
        tour.autoTour = false;
        tour.warpToAnyStation(cfg.startIdx);
        tour.renderTransferBar();
        tour.pushToast(`🎫 『${cfg.title}』発券！所持金 ¥${cfg.budget.toLocaleString()} で ${this.goalName}駅 を目指しましょう！`, 'gold');
        if (cfg.hint) {
          setTimeout(() => {
            if (this.active && !this.finished && !tour.curLeg && tour.tripQueue.length === 0) {
              tour.pushToast(`💡 ヒント：${cfg.hint}`, 'info');
            }
          }, 900);
        }
      }
      this.refreshHud();
    }

    _computeGoalHubDist(gEntry) {
      const tour = this.viewer && this.viewer.tour;
      if (!tour || !tour.adj || !gEntry) return null;
      const [, , , , anchor, t1000] = gEntry;
      const dist = {};
      const queue = [];

      if (t1000 === -1 && this.data.stations[anchor]) {
        dist[anchor] = 0;
        queue.push(anchor);
      } else if (anchor && anchor.includes('|')) {
        const [u, v] = anchor.split('|');
        const eObj = (tour.adj[u] || []).find((e) => e.to === v);
        const eLen = eObj ? eObj.degLen : 0.08;
        const fracU = u <= v ? t1000 / 1000 : 1 - t1000 / 1000;
        dist[u] = eLen * Math.max(0, fracU);
        dist[v] = eLen * Math.max(0, 1 - fracU);
        queue.push(u, v);
      } else {
        return null;
      }

      const visited = new Set();
      while (queue.length > 0) {
        let bIdx = 0;
        for (let i = 1; i < queue.length; i++) {
          if (dist[queue[i]] < dist[queue[bIdx]]) bIdx = i;
        }
        const cur = queue.splice(bIdx, 1)[0];
        if (visited.has(cur)) continue;
        visited.add(cur);
        const dCur = dist[cur];
        for (const e of (tour.adj[cur] || [])) {
          const nd = dCur + e.degLen;
          if (nd < (dist[e.to] ?? 1e18)) {
            dist[e.to] = nd;
            queue.push(e.to);
          }
        }
      }
      return dist;
    }

    // 今の駅からゴール駅へ近づく最短ルートへ1タップで出発（迷った時のお助けナビ！）
    embarkTowardGoal() {
      if (!this.active || this.finished || !this.viewer.tour) return;
      if (this.viewer.trainSpeed <= 0) {
        const sel = document.getElementById('selWindowSpeed');
        if (sel) { sel.value = '1'; sel.dispatchEvent(new Event('change')); }
        else this.viewer.trainSpeed = 1;
      }
      this.viewer.tour.embarkToAnyStation(this.goalStIdx);
    }

    // 現在地に一番近いご当地駅弁を購入（¥500〜¥750）
    buyNearbyEkiben() {
      if (!this.active || this.finished) return;
      const tour = this.viewer.tour;
      const ebList = window.JNR_EKIBEN_REF || [];
      if (!tour || ebList.length === 0) return;

      const info = this._findBestAvailableEkiben();
      if (!info) {
        tour.pushToast('🍱 近くの駅弁はすべて味わい尽くしました！', 'info');
        return;
      }
      const { eb, price } = info;
      if (this.money < price) {
        tour.pushToast(`💸 所持金不足…『${eb.name}（¥${price}）』を買うと帰りの運賃が足りなくなります！`, 'info');
        return;
      }

      this.money -= price;
      this.spentEkiben += price;
      this.boughtEkibenIds.add(eb.id);
      tour.gotEkiben.add(eb.id);
      this.satisfaction += 220;
      this.viewer.audio.playLocalChime();
      tour.pushToast(`${eb.icon} 名物駅弁『${eb.name}』（¥${price}）を購入！窓辺の小テーブルに並びました（満足度 +220）`, 'ekiben');
      this.refreshHud();
    }

    _findBestAvailableEkiben() {
      const tour = this.viewer.tour;
      const ebList = window.JNR_EKIBEN_REF || [];
      if (!tour || ebList.length === 0) return null;
      const extraQuestEkiben = [
        { id: 'qeb_okayama', st: '岡山', name: '桃太郎の祭ずし', region: '中国', icon: '🍑' },
        { id: 'qeb_hiroshima', st: '広島', name: 'しゃもじかきめし', region: '中国', icon: '🦪' },
        { id: 'qeb_nagoya', st: '名古屋', name: '名古屋コーチン幕の内', region: '東海・北陸', icon: '🍱' },
        { id: 'qeb_kyoto', st: '京都', name: '都の竹籠幕の内', region: '関西', icon: '🎋' },
        { id: 'qeb_osaka', st: '大阪', name: '八角浪花幕の内', region: '関西', icon: '🐙' },
        { id: 'qeb_hakata', st: '博多', name: '辛子明太子弁当', region: '九州', icon: '🥚' },
        { id: 'qeb_niigata', st: '新潟', name: '越後村上鮭めし', region: '関東・上信越', icon: '🐟' },
      ];
      const allPool = [...ebList, ...extraQuestEkiben];
      let best = null;
      let bestD = 1e9;
      for (let i = 0; i < allPool.length; i++) {
        const eb = allPool[i];
        if (this.boughtEkibenIds.has(eb.id)) continue;
        const st = this.data.stations[eb.st];
        if (!st) continue;
        const d = Math.hypot(tour.playerLat - st.lat, (tour.playerLon - st.lon) * 0.8);
        if (d < bestD) {
          bestD = d;
          const price = 500 + (i % 5) * 50; // 1981年実勢価格 ¥500〜¥700
          best = { eb, price, dist: d };
        }
      }
      return best;
    }

    // 車窓で📷撮影した時の絶景ボーナス加算
    onPhotoCaptured(state, env) {
      if (!this.active || this.finished) return;
      if (this.photoBonusCount >= 5) return;
      this.photoBonusCount++;
      let bonus = 90;
      let tag = '車窓スナップ';
      if (env && env.peak) { bonus = 220; tag = `${env.peak.name}の絶景ショット`; }
      else if (env && env.riverName) { bonus = 180; tag = `${env.riverName}橋梁ショット`; }
      else if (env && env.nearLake) { bonus = 170; tag = `${env.lakeName || '湖畔'}ショット`; }
      else if (env && env.nearSea) { bonus = 160; tag = '海沿い絶景ショット'; }
      this.satisfaction += bonus;
      if (this.viewer.tour) {
        this.viewer.tour.pushToast(`📷 ${tag}！（旅の満足度 +${bonus} pt ｜ 撮影ボーナス ${this.photoBonusCount}/5）`, 'gold');
      }
      this.refreshHud();
    }

    // 列車が deltaDeg 進んだ時のリアルタイム運賃・特急料金・1981年ダイヤ時計加算＆ゴール到達判定
    onAdvanceDegrees(deltaDeg, leg) {
      if (!this.active || this.finished || this.pausedForSos || this.pausedForWait || deltaDeg <= 0) return;
      this.hasDepartedQuest = true;

      // 1度あたり実営業キロ換算（約104km）
      const deltaKm = deltaDeg * 104.0;
      const prevKm = this.traveledKm;
      this.traveledKm += deltaKm;

      // 遠距離逓減の差分運賃（どこでスキップや倍速をしても1km単位で正確に一致！）
      const fareBefore = this.estimateBaseFare(prevKm);
      const fareAfter = this.estimateBaseFare(this.traveledKm);
      const baseCost = Math.max(0, fareAfter - fareBefore);

      const cRate = this.getCarriageRate();
      const isFerry = !!(leg && this.viewer.windowView && this.viewer.windowView._isFerryPair(leg.from, leg.to));
      const surCost = isFerry ? 0 : deltaKm * cRate.surchargePerKm;

      // 1981年ダイヤ時計の進行（連絡船は約32km/h、鉄道は車両別の表定速度42〜88km/h！）
      const effKmh = isFerry ? 32 : (cRate.kmPerHour || 42);
      const addMin = (deltaKm / effKmh) * 60.0;
      this.simMin += addMin;

      this.spentBaseFare += baseCost;
      this._surAccum = (this._surAccum || 0) + surCost;
      const surInt = Math.floor(this._surAccum / 10) * 10;
      if (surInt >= 10) {
        this._surAccum -= surInt;
        const prevBucket = Math.floor(this.spentSurcharge / 250);
        this.spentSurcharge += surInt;
        const nextBucket = Math.floor(this.spentSurcharge / 250);
        if (nextBucket > prevBucket && this.viewer.spawnPopup) {
          this.viewer.spawnPopup('🚄 特急・急行料金', `累計 −¥${this.spentSurcharge.toLocaleString()}`, 'ekiben');
        }
      }
      this._recalcMoney();

      // 夜間（19:00〜05:30）を24系ブルートレイン寝台で走ると「夜行寝台快適ボーナス」加算！
      const tod = ((this.simMin % 1440) + 1440) % 1440;
      const isNight = tod >= 1140 || tod < 330;
      const carId = (this.viewer && this.viewer.windowView) ? this.viewer.windowView.carriage : 'kiha';
      const nightBonus = (isNight && carId === 'bluetrain') ? 0.90 : 0.0;
      this.satisfaction += deltaKm * (cRate.satPerKm + nightBonus);

      // 路銀ショート判定（運賃が足りなければゴール手前で足止めSOS！）
      if (this.money < 0) {
        this.money = 0;
        this.pausedForSos = true;
        if (this.viewer.tour) {
          this.viewer.tour.curLeg = null;
          this.viewer.tour.tripQueue = [];
        }
        this.viewer.audio.playFerryHorn();
        this.openResultOrSosModal('sos');
        this.refreshHud();
        return;
      }

      // ゴール到達チェック
      this.checkGoalReached();
      if (this.finished) return;

      this.refreshHud();
    }

    _recalcMoney() {
      this.money = Math.round(
        this.initialBudget - this.spentBaseFare - this.spentSurcharge - this.spentEkiben - this.spentPlatform + this.sosCount * 3000
      );
    }

    // 1981年（昭和56年）国鉄の路線種別・連絡船別の次発時刻＆接続待ち分数を算出！
    getNextDepartureInfo(line, refMin = this.simMin) {
      const cur = Math.ceil(refMin);
      const minTransfer = 4; // ホーム乗り換え最低4分
      const baseDay = Math.floor(cur / 1440) * 1440;
      let slots = [];
      let freqLabel = '幹線ダイヤ';

      if (!line || line.cat === 'trunk') {
        const off = line ? (line.id * 7) % 25 : 5;
        // 昼間05:15〜23:40は約25分間隔＋深夜急行・夜行便3本
        slots = [35 + off, 175 + off, 295 + off];
        for (let m = 315 + off; m <= 1420; m += 25) slots.push(m);
        freqLabel = '約25分間隔';
      } else if (line.cat === 'ferry') {
        const nm = line.name || '';
        if (nm.includes('青函')) {
          // 1981年青函連絡船・実在規模の1日10便ダイヤ
          slots = [35, 290, 455, 610, 735, 900, 1035, 1160, 1335, 1410];
          freqLabel = '青函1日10便';
        } else if (nm.includes('仁堀')) {
          // 1982年廃止直前・伝説の仁堀連絡船（1日3便！）
          slots = [500, 820, 1095];
          freqLabel = '仁堀1日3便';
        } else if (nm.includes('宮島')) {
          for (let m = 360; m <= 1335; m += 25) slots.push(m);
          freqLabel = '25分間隔';
        } else {
          // 宇高連絡船（毎時15分出港＋深夜便）
          for (let m = 15; m < 1440; m += 60) slots.push(m);
          freqLabel = '毎時1便';
        }
      } else if (['sp1', 'sp2', 'sp3'].includes(line.cat)) {
        // 特定地方交通線83線：1日6本のみ！終電20時頃を逃すと翌朝一番列車まで駅待合！
        const off = (line.id * 17) % 34;
        slots = [395 + off, 560 + off, 685 + off, 855 + off, 1040 + off, 1185 + off];
        freqLabel = '閑散1日6本';
      } else {
        // 一般地方交通線92線：約75分間隔（05:40〜22:15）
        const off = (line.id * 13) % 45;
        for (let m = 340 + off; m <= 1335; m += 75) slots.push(m);
        freqLabel = '約75分間隔';
      }

      slots.sort((a, b) => a - b);
      let depMin = null;
      for (const s of slots) {
        if (baseDay + s >= cur + minTransfer) {
          depMin = baseDay + s;
          break;
        }
      }
      if (depMin === null) {
        depMin = baseDay + 1440 + slots[0];
      }
      const waitMin = Math.max(0, depMin - cur);
      return {
        depMin,
        waitMin,
        depTimeStr: this.formatTimeShort(depMin),
        freqLabel,
      };
    }

    // 現在走行中キューの終点到着予想時刻を算出（乗換予約バー表示用）
    estimateArrivalMinForQueue() {
      const tour = this.viewer && this.viewer.tour;
      if (!tour) return this.simMin;
      let remDeg = 0;
      if (tour.curLeg) {
        remDeg += Math.max(0, tour.curLeg.totalDeg * (tour.curLeg.stopFrac || 1) - tour.legProgress);
      }
      for (const l of tour.tripQueue) {
        remDeg += l.totalDeg * (l.stopFrac || 1);
      }
      const remKm = remDeg * 104.0;
      const kmh = this.getCarriageRate().kmPerHour || 42;
      return this.simMin + (remKm / kmh) * 60.0;
    }

    // 2つの連続エッジが別路線への乗り換えかどうかを判定し、強制モーダル停止なしでテンポよく1981年ダイヤ接続時間を加算
    onJunctionTransferBetweenLegs(prevLeg, nextLeg, _autoSkipMode) {
      if (!this.active || this.finished || !prevLeg || !nextLeg) return false;
      const linesA = this.edgeLines[prevLeg.edgeKey] || [];
      const linesB = this.edgeLines[nextLeg.edgeKey] || [];
      if (linesB.length === 0) return false;
      for (const la of linesA) {
        if (linesB.includes(la)) return false;
      }
      const nextLine = linesB[0];
      const hubSt = this.data.stations[prevLeg.to];
      const hubName = hubSt ? hubSt.label : prevLeg.to;
      const dep = this.getNextDepartureInfo(nextLine, this.simMin);

      this.simMin = dep.depMin;
      this.waitTotalMin += dep.waitMin;
      if (dep.waitMin >= 15 && this.viewer.tour) {
        const verb = nextLine.cat === 'ferry' ? '出港' : '発車';
        this.viewer.tour.pushToast(
          `⏱️ ${hubName}駅で『${nextLine.name}』（${dep.depTimeStr}${verb}・${dep.waitMin}分接続）へ乗換！（駅そば・印は『🍜そば・印』でいつでも可）`,
          'info'
        );
      }
      this.refreshHud();
      return false;
    }

    // 乗換案内バーから発車する際の1981年ダイヤ接続ハンドラ（毎回モーダルで止めず即座に発車！）
    handleTransferDeparture(hubName, opt, executeDepartFn) {
      if (!this.active || this.finished || !opt || !opt.line) {
        executeDepartFn();
        return;
      }
      const dep = this.getNextDepartureInfo(opt.line, this.simMin);
      this.simMin = dep.depMin;
      this.waitTotalMin += dep.waitMin;
      if (dep.waitMin >= 15 && this.viewer.tour) {
        this.viewer.tour.pushToast(
          `⏱️ ${hubName}駅で ${opt.line.name}（${dep.depTimeStr}発・${dep.waitMin}分待ち）に乗車しました！`,
          'info'
        );
      }
      this.refreshHud();
      executeDepartFn();
    }

    _getRegionalSobaName(lat, lon) {
      if (lat >= 41.3) return '北海道名物・鰊（にしん）そば';
      if (lat >= 37.5) return 'みちのく山菜・津軽駅そば';
      if (lon >= 138.4 && lat >= 34.8) return '関東濃い口・かき揚げ天玉そば';
      if (lon >= 136.5 && lon < 138.4 && lat < 35.6) return '名古屋ホーム名物・きしめん';
      if (lat < 34.4 && lon < 131.9) return '九州名物・かしわうどん＆丸天';
      if (lat < 34.45 && lon >= 132.8 && lon <= 134.7) return '瀬戸内・連絡船讃岐きつねうどん';
      return '関西昆布だし・きつね駅うどん';
    }

    // 昭和56年の駅ホーム・乗り継ぎ待合アクションシート（立ち食いそば・駅スタンプ・キヨスク・ストーブ休憩！）
    openPlatformWaitModal(hubNameArg, depInfoArg, nextLineArg, onDepartCallback) {
      if (!this.active || this.finished) return;
      const modal = document.getElementById('questModal');
      const body = document.getElementById('questModalBody');
      if (!modal || !body) return;
      modal.classList.remove('hidden');
      if (this.viewer.tour) this.viewer.tour.renderTransferBar();

      const tour = this.viewer.tour;
      const curStationName = hubNameArg || (tour && tour.currentSubStation && tour.currentSubStation.name) || '現在';
      const lat = tour ? tour.playerLat : 35.68;
      const lon = tour ? tour.playerLon : 139.76;
      const sobaName = this._getRegionalSobaName(lat, lon);

      const isTransferWait = !!(depInfoArg && nextLineArg);
      let targetDepMin = isTransferWait ? depInfoArg.depMin : (this.simMin + 20);

      const renderSheet = () => {
        const remainWait = Math.max(0, Math.round(targetDepMin - this.simMin));
        const hasStamp = this.stampedStations.has(curStationName);
        const stInfo = window.JNR_STAMP_1980 ? window.JNR_STAMP_1980.info(curStationName) : true;
        const hasSoba = this.eatenSobaStations.has(curStationName);
        const hasKiosk = this.kioskStations.has(curStationName);
        const verb = (nextLineArg && nextLineArg.cat === 'ferry') ? '出港' : '発車';

        body.innerHTML = `
          <div class="ht-card" style="border-color:#fde047;background:rgba(15,23,42,0.95);padding:13px;">
            <div class="ht-card-head">
              <strong>🚉 ${curStationName}駅 ホーム・売店</strong>
              <span class="badge bg-trunk">🕰️ ${this.formatSimClock(this.simMin)}</span>
            </div>
            <p style="font-size:12px;color:#e2e8f0;line-height:1.5;">
              ${isTransferWait
                ? `次の <strong>『${nextLineArg.name}』</strong> は <strong style="color:#fde047;">${this.formatTimeShort(targetDepMin)} ${verb}</strong>（あと <strong>${remainWait}分</strong>）です。`
                : `駅のホームで名物立ち食いそばや記念スタンプを楽しめます（所持金：<strong style="color:#34d399;">¥${this.money.toLocaleString()}</strong>）。`}
            </p>

            <div style="display:flex;flex-direction:column;gap:7px;margin-top:4px;">
              <button id="btnActSoba" class="ht-card" style="text-align:left;cursor:pointer;border-color:rgba(251,146,60,0.6);background:rgba(124,45,18,0.34);padding:9px 11px;" ${hasSoba ? 'disabled' : ''}>
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 8px;font-size:12.2px;font-weight:800;color:#fed7aa;">
                  <span>🍜 ${sobaName}</span>
                  <span style="white-space:nowrap;">${hasSoba ? '✅ 完食済' : '¥230・12分｜満足+95pt'}</span>
                </div>
                <div style="font-size:11px;color:#cbd5e1;">ホームに漂う熱いだし汁の香り！発車前の1杯で心も体もポカポカに。</div>
              </button>

              <button id="btnActStamp" class="ht-card" style="text-align:left;cursor:pointer;border-color:rgba(167,139,250,0.6);background:rgba(76,29,149,0.30);padding:9px 11px;${stInfo ? '' : 'opacity:0.55;'}" ${hasStamp || !stInfo ? 'disabled' : ''}>
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 8px;font-size:12.2px;font-weight:800;color:#ddd6fe;">
                  <span>💮 改札脇の『駅記念スタンプ』</span>
                  <span style="white-space:nowrap;">${hasStamp ? '✅ 押印済' : !stInfo ? '設置なし' : '無料¥0・8分｜満足+65pt'}</span>
                </div>
                <div style="font-size:11px;color:#cbd5e1;">${stInfo ? `紫インクの大きな丸型ゴム印を旅の手帳にポン！${stInfo.lines ? `（${stInfo.lines[0]}の設置駅${stInfo.note ? `・${stInfo.note}` : ''}）` : ''}（現在 ${this.stampedStations.size}駅収集）` : 'この駅は1980年10月号「記念スタンプ設置駅一覧」にのっていません'}</div>
              </button>

              <button id="btnActKiosk" class="ht-card" style="text-align:left;cursor:pointer;border-color:rgba(56,189,248,0.55);background:rgba(12,74,110,0.34);padding:9px 11px;" ${hasKiosk ? 'disabled' : ''}>
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 8px;font-size:12.2px;font-weight:800;color:#bae6fd;">
                  <span>🍊 キヨスク冷凍みかん＆瓶牛乳</span>
                  <span style="white-space:nowrap;">${hasKiosk ? '✅ 購入済' : '¥150・6分｜満足+60pt'}</span>
                </div>
                <div style="font-size:11px;color:#cbd5e1;">昭和の汽車旅の定番おやつ！ボックス席の窓辺に持っていこう。</div>
              </button>

              ${isTransferWait && remainWait >= 10 ? `
                <button id="btnActStove" class="ht-card" style="text-align:left;cursor:pointer;border-color:rgba(52,211,153,0.5);background:rgba(6,78,59,0.28);padding:9px 11px;">
                  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 8px;font-size:12.2px;font-weight:800;color:#a7f3d0;">
                    <span>🔥 待合室ベンチで発車まで休憩</span>
                    <span style="white-space:nowrap;">無料¥0｜+40pt</span>
                  </div>
                  <div style="font-size:11px;color:#cbd5e1;">時刻表をめくりながら発車ベルが鳴るまでゆっくり過ごします。</div>
                </button>
              ` : ''}
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:8px;">
              <button id="btnPlatformDepartNow" class="btn-dir-down" style="padding:9px 14px;font-size:13px;">
                ${isTransferWait
                  ? `🔔 ${this.formatTimeShort(Math.max(this.simMin, targetDepMin))}${verb}の列車に乗車する ▶`
                  : '🚃 車内に戻って旅を続ける ▶'}
              </button>
            </div>
          </div>
        `;

        const spendWaitMinutes = (mins) => {
          this.simMin += mins;
          this.waitTotalMin += mins;
          if (isTransferWait && this.simMin > targetDepMin) {
            // 立ち食いそば等に夢中で予定便を逃した場合は次の便へ自動繰り下げ！
            const nextDep = this.getNextDepartureInfo(nextLineArg, this.simMin);
            targetDepMin = nextDep.depMin;
            if (tour) {
              tour.pushToast(`😲 あっ！発車時刻を過ぎてしまい、次の ${nextDep.depTimeStr}発 へ変更になりました！`, 'info');
            }
          }
          this.refreshHud();
        };

        const btnSoba = document.getElementById('btnActSoba');
        if (btnSoba && !hasSoba) {
          btnSoba.addEventListener('click', () => {
            if (this.money < 230) {
              if (tour) tour.pushToast('💸 所持金が足りず立ち食いそばが買えません…！', 'info');
              return;
            }
            this.spentPlatform += 230;
            this._recalcMoney();
            this.eatenSobaStations.add(curStationName);
            this.satisfaction += 95;
            spendWaitMinutes(12);
            this.viewer.audio.playLocalChime();
            if (tour) tour.pushToast(`🍜 ${curStationName}駅ホームで『${sobaName}』（¥230）をすすりました！（満足度 +95pt）`, 'ekiben');
            renderSheet();
          });
        }

        const btnStamp = document.getElementById('btnActStamp');
        if (btnStamp && !hasStamp && stInfo) {
          btnStamp.addEventListener('click', () => {
            this.stampedStations.add(curStationName);
            this.satisfaction += 65;
            spendWaitMinutes(8);
            this.viewer.audio.playClick();
            if (tour) tour.pushToast(`💮 『${curStationName}駅』の記念スタンプを押印！（満足度 +65pt ｜ 通算${this.stampedStations.size}駅）`, 'ticket');
            renderSheet();
          });
        }

        const btnKiosk = document.getElementById('btnActKiosk');
        if (btnKiosk && !hasKiosk) {
          btnKiosk.addEventListener('click', () => {
            if (this.money < 150) {
              if (tour) tour.pushToast('💸 所持金が足りません…！', 'info');
              return;
            }
            this.spentPlatform += 150;
            this._recalcMoney();
            this.kioskStations.add(curStationName);
            this.satisfaction += 60;
            spendWaitMinutes(6);
            this.viewer.audio.playClick();
            if (tour) tour.pushToast(`🍊 キヨスクで冷凍みかん＆瓶牛乳（¥150）を購入！（満足度 +60pt）`, 'gold');
            renderSheet();
          });
        }

        const btnStove = document.getElementById('btnActStove');
        if (btnStove) {
          btnStove.addEventListener('click', () => {
            const rest = Math.max(5, targetDepMin - this.simMin);
            this.simMin = targetDepMin;
            this.waitTotalMin += rest;
            this.satisfaction += 40;
            modal.classList.add('hidden');
            this.viewer.audio.playDepartureBell();
            if (tour) tour.pushToast(`🔥 待合室でゆっくり暖まり、ホームへ戻りました！（満足度 +40pt）`, 'gold');
            this.refreshHud();
            if (onDepartCallback) onDepartCallback();
            if (tour) tour.renderTransferBar();
          });
        }

        document.getElementById('btnPlatformDepartNow').addEventListener('click', () => {
          if (isTransferWait && targetDepMin > this.simMin) {
            this.waitTotalMin += (targetDepMin - this.simMin);
            this.simMin = targetDepMin;
          }
          modal.classList.add('hidden');
          if (this.viewer.audio.playDepartureBell) this.viewer.audio.playDepartureBell();
          else this.viewer.audio.playClick();
          this.refreshHud();
          if (onDepartCallback) onDepartCallback();
          if (tour) tour.renderTransferBar();
        });
      };

      renderSheet();
    }

    checkGoalReached() {
      if (!this.active || this.finished || !this.viewer.tour) return false;
      const tour = this.viewer.tour;
      const sub = tour.currentSubStation;
      const distDeg = Math.hypot(tour.playerLat - this.goalLat, (tour.playerLon - this.goalLon) * 0.80);

      const hitByIdx = sub && sub.idx === this.goalStIdx;
      const hitByName = sub && sub.name === this.goalName && distDeg < 0.08;
      const hitByCoord = distDeg < 0.017;

      if (hitByIdx || hitByName || hitByCoord) {
        this.finished = true;
        this.pausedForWait = false;
        tour.curLeg = null;
        tour.tripQueue = [];
        tour.playerLat = this.goalLat;
        tour.playerLon = this.goalLon;
        tour.currentSubStation = { idx: this.goalStIdx, name: this.goalName, prevName: '', nextName: '' };
        if (this.viewer.windowView) {
          this.viewer.windowView.stationSign = null;
          this.viewer.windowView.signQueue = [];
          this.viewer.windowView.lastStationKey = null;
        }
        this.viewer.audio.playLimitedChime();
        this.refreshHud();
        this.openResultOrSosModal('clear');
        return true;
      }
      return false;
    }

    // 接続駅からの路線オプションが鉄道網上で本当にゴールへ近づくルートかどうか判定（乗換案内バーの🧭バッジ用）
    isOptionTowardGoal(hubKey, nextHubKey) {
      if (!this.active || this.finished || !nextHubKey) return false;
      const g = this.allSt && this.allSt.all[this.goalStIdx];
      if (g && g[4] && g[4].includes('|')) {
        const [u, v] = g[4].split('|');
        if ((hubKey === u && nextHubKey === v) || (hubKey === v && nextHubKey === u)) return true;
      }
      if (this.goalHubDist && (hubKey in this.goalHubDist) && (nextHubKey in this.goalHubDist)) {
        const tour = this.viewer && this.viewer.tour;
        const eObj = (tour && tour.adj && tour.adj[hubKey] || []).find((e) => e.to === nextHubKey);
        const stepLen = eObj ? eObj.degLen : 0.05;
        return this.goalHubDist[nextHubKey] + stepLen * 0.80 <= this.goalHubDist[hubKey] + 0.002;
      }
      const a = this.data.stations[hubKey];
      const b = this.data.stations[nextHubKey];
      if (!a || !b) return false;
      const dNow = Math.hypot(a.lat - this.goalLat, (a.lon - this.goalLon) * 0.8);
      const dNext = Math.hypot(b.lat - this.goalLat, (b.lon - this.goalLon) * 0.8);
      return dNext < dNow - 0.01;
    }

    // そのまま乗り続けるとゴールから遠ざかってしまう乗換分岐駅（例：山陽本線乗車中の『宮島口』や『岡山』など）を自動検知して途中下車させる！
    shouldAutoStopAtTransferHub(hubKey, nextQueuedLeg) {
      if (!this.active || this.finished || !hubKey || !nextQueuedLeg) return false;
      const nextHub = nextQueuedLeg.to;
      if (!nextHub || !this.goalHubDist) return false;
      const dCur = this.goalHubDist[hubKey];
      const dNext = this.goalHubDist[nextHub];
      if (typeof dCur === 'number' && typeof dNext === 'number') {
        return dNext > dCur + 0.012;
      }
      return false;
    }

    findUpcomingTransferStopHub(curLeg, tripQueue) {
      if (!this.active || this.finished || !this.goalHubDist) return null;
      const legs = curLeg ? [curLeg, ...(tripQueue || [])] : (tripQueue || []);
      for (let i = 0; i < legs.length - 1; i++) {
        if (this.shouldAutoStopAtTransferHub(legs[i].to, legs[i + 1])) {
          return legs[i].to;
        }
      }
      return null;
    }

    refreshHud() {
      const bar = document.getElementById('questHudBar');
      if (!bar || !this.active) return;

      const tour = this.viewer.tour;
      const remKm = tour
        ? Math.max(0, Math.round(Math.hypot((tour.playerLat - this.goalLat) * 111, (tour.playerLon - this.goalLon) * 89) * 1.18))
        : 0;
      const railRemKm = (tour && !tour.curLeg && this.goalHubDist && typeof this.goalHubDist[tour.currentStation] === 'number')
        ? Math.max(remKm, Math.round(this.goalHubDist[tour.currentStation] * 104))
        : remKm;
      const needBaseFare = this.finished
        ? 0
        : Math.max(0, this.estimateBaseFare(this.traveledKm + railRemKm) - Math.round(this.spentBaseFare));
      const freeMargin = this.money - needBaseFare;

      const elGoal = document.getElementById('qGoalLabel');
      const elRem = document.getElementById('qRemainKm');
      const elClock = document.getElementById('qClockLabel');
      const elDead = document.getElementById('qDeadlineLabel');
      const elMoney = document.getElementById('qMoneyLabel');
      const elMargin = document.getElementById('qMarginLabel');
      const elSat = document.getElementById('qScoreLabel');
      const btnEb = document.getElementById('btnQuestBuyEkiben');

      if (elGoal) elGoal.textContent = `${this.goalName}駅`;
      if (elRem) elRem.textContent = this.finished ? '到着' : `残${remKm}km`;
      if (elClock) elClock.textContent = this.formatSimClock(this.simMin, true);
      if (elDead) {
        const onTime = this.simMin <= this.targetMin;
        const tgtDay = Math.floor(this.targetMin / 1440) + 1;
        const tgtStr = tgtDay > 1 ? `${tgtDay}日${this.formatTimeShort(this.targetMin)}` : this.formatTimeShort(this.targetMin);
        elDead.textContent = onTime ? `(🎯${tgtStr}迄)` : `(⚠️延着)`;
        elDead.style.color = onTime ? '#fde047' : '#fb7185';
      }
      if (elMoney) {
        elMoney.textContent = `¥${this.money.toLocaleString()}`;
        elMoney.style.color = this.money < 600 ? '#fb7185' : (this.money < this.initialBudget * 0.25 ? '#fbbf24' : '#34d399');
      }
      if (elMargin) {
        if (this.finished) {
          elMargin.textContent = '';
        } else if (freeMargin >= 0) {
          elMargin.textContent = `(余裕+¥${freeMargin.toLocaleString()})`;
          elMargin.style.color = freeMargin >= 600 ? '#a7f3d0' : '#fde047';
          elMargin.title = `ゴールまでの残り普通運賃目安 約¥${needBaseFare.toLocaleString()} を引いた、駅弁・特急に安心して使える金額です`;
        } else {
          elMargin.textContent = `(⚠️運賃不足-¥${Math.abs(freeMargin).toLocaleString()})`;
          elMargin.style.color = '#fda4af';
          elMargin.title = `ゴールまでの普通運賃目安 約¥${needBaseFare.toLocaleString()} に対し残金が不足しています（鈍行節約または公衆電話SOSが必要）`;
        }
      }
      if (elSat) elSat.textContent = `${Math.round(this.satisfaction)} pt`;

      if (btnEb) {
        const nextEb = this._findBestAvailableEkiben();
        if (nextEb) {
          btnEb.textContent = `🍱 駅弁¥${nextEb.price}`;
          btnEb.title = `名物『${nextEb.eb.name}』（¥${nextEb.price}・満足度+220pt）を購入`;
        } else {
          btnEb.textContent = '🍱 完売';
          btnEb.title = '近くの駅弁はすべて購入済みです';
        }
      }
    }

    // 地図上に輝く『🏁 目的駅：〇〇（残XXkm）』ピン＆画面外でも方向がすぐわかる真の画面端エッジ・コンパス矢印を描画
    drawGoalMarker(ctx) {
      if (!this.active) return;
      const [gx, gy] = this.viewer.project(this.goalLat, this.goalLon);
      const tour = this.viewer.tour;
      const remKm = tour
        ? Math.max(0, Math.round(Math.hypot((this.goalLat - tour.playerLat) * 111, (this.goalLon - tour.playerLon) * 89) * 1.18))
        : 0;

      ctx.save();
      if (tour && !this.finished) {
        let anchorLat = tour.playerLat;
        let anchorLon = tour.playerLon;
        const lastLeg = tour.tripQueue.length > 0 ? tour.tripQueue[tour.tripQueue.length - 1] : tour.curLeg;
        if (lastLeg) {
          const endPos = tour._sampleLeg(lastLeg, lastLeg.totalDeg * (lastLeg.stopFrac || 1));
          anchorLat = endPos.lat;
          anchorLon = endPos.lon;
        }
        if (Math.hypot(anchorLat - this.goalLat, anchorLon - this.goalLon) > 0.04) {
          const [ax, ay] = this.viewer.project(anchorLat, anchorLon);
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.30)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(gx, gy);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      const W = this.viewer.viewW;
      const H = this.viewer.viewH;
      const onScreen = gx >= 14 && gx <= W - 14 && gy >= 22 && gy <= H - 48;

      if (onScreen) {
        const pulse = 7 + Math.sin(this.viewer.simClock * 5) * 2.5;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.beginPath();
        ctx.arc(gx, gy, pulse + 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(gx, gy, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const tag = this.finished ? `🏁 到着：${this.goalName}駅` : `🏁 目的：${this.goalName}駅（残${remKm}km）`;
        ctx.font = 'bold 11.5px sans-serif';
        const tw = ctx.measureText(tag).width + 14;
        const bx = Math.max(4, Math.min(W - tw - 4, gx - tw * 0.5));
        const by = Math.max(8, gy - 29);
        ctx.fillStyle = 'rgba(120, 53, 15, 0.95)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(bx, by, tw, 20, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, bx + tw * 0.5, by + 10);
      } else if (tour && !this.finished) {
        // ゴール駅が画面外にある時：マップ中央の駅名と被らないよう真の画面端（padding 8px・下部速度バー上52px）へピタッと吸着させる！
        const midX = W * 0.5;
        const midY = (H - 44) * 0.5;
        const dx = gx - midX;
        const dy = gy - midY;
        const arrow = Math.abs(dx) > Math.abs(dy)
          ? (dx > 0 ? '▶' : '◀')
          : (dy > 0 ? '▼' : '▲');
        const edgeTag = `${arrow === '◀' ? '◀ ' : ''}🏁目的:${this.goalName}(残${remKm}km)${arrow !== '◀' ? ' ' + arrow : ''}`;
        ctx.font = 'bold 10.8px sans-serif';
        const tw = ctx.measureText(edgeTag).width + 14;
        const minX = 8;
        const maxX = Math.max(8, W - tw - 8);
        // 左上レジェンドボタン(top:8..40, left:8..170)と下部速度バー(bottom:48px)を避ける境界
        const minY = 8;
        const maxY = Math.max(46, H - 56);

        let ex, ey;
        if (Math.abs(dx) / Math.max(1, W * 0.5) >= Math.abs(dy) / Math.max(1, H * 0.5)) {
          ex = dx > 0 ? maxX : minX;
          const t = Math.abs(dx) > 1 ? ((dx > 0 ? W - 8 : 8) - midX) / dx : 0;
          ey = Math.max(dx < 0 ? 46 : minY, Math.min(maxY, midY + dy * t - 10));
        } else {
          ey = dy > 0 ? maxY : minY;
          const t = Math.abs(dy) > 1 ? ((dy > 0 ? maxY + 10 : minY + 10) - midY) / dy : 0;
          ex = Math.max(dy < 0 ? 168 : minX, Math.min(maxX, midX + dx * t - tw * 0.5));
        }

        ctx.fillStyle = 'rgba(146, 64, 14, 0.96)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(ex, ey, tw, 20, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(edgeTag, ex + tw * 0.5, ey + 10);
      }
      ctx.restore();
    }

    // お題選択＆自由ゴール設定モーダルを開く
    openQuestPickerModal() {
      const modal = document.getElementById('questModal');
      const body = document.getElementById('questModalBody');
      if (!modal || !body) return;
      modal.classList.remove('hidden');
      if (this.viewer.tour) this.viewer.tour.renderTransferBar();

      const sName = this.allSt.all[this.customStartIdx][0];
      const gName = this.allSt.all[this.customGoalIdx][0];
      const estKm = this.estimateRailKmBetween(this.customStartIdx, this.customGoalIdx);
      const estFare = this.estimateBaseFare(estKm);

      let html = `
        <div class="howto-hero-box">
          <div class="howto-goal-title">🎮 お小遣いをやりくりして、目標時刻までにゴール駅を目指す汽車旅ゲーム！</div>
          <div class="howto-steps">
            <div><span class="howto-step-num">クリア</span>お小遣いが尽きないよう<strong>ゴール駅に着けばクリア</strong>！（目標時刻までに到着すると高得点ボーナス！）</div>
            <div><span class="howto-step-num">操作</span>駅に着くたびに出る<strong>『★推奨の路線ボタン』を押して乗り継ぐだけ</strong>！（迷ったら『🧭目的へ』でもOK）</div>
            <div><span class="howto-step-num">コツ</span>無料の普通列車で節約しつつ、余裕があれば<strong>『🍱駅弁』</strong>や<strong>『🚄特急（時間短縮）』</strong>で高得点！</div>
          </div>
        </div>

        <h4 style="font-size:13px;color:#fde047;margin:6px 0 2px;">🔰 コースを1つ選んでゲームスタート！</h4>
        <div class="q-preset-list">
      `;

      QUEST_PRESETS.forEach((p, idx) => {
        const isFirst = idx === 0;
        html += `
          <div class="ht-card q-preset-card ${isFirst ? 'beginner-rec-card' : ''}" data-qid="${p.id}">
            ${isFirst ? '<div><span class="beginner-rec-tag">🔰 はじめての人はまずコレ！</span></div>' : ''}
            <div class="ht-card-head">
              <strong>${p.title}</strong>
              <span class="badge bg-trunk">${p.diff}｜お小遣い ¥${p.budget.toLocaleString()}</span>
            </div>
            <div style="font-size:12px;color:#bae6fd;font-weight:700;">
              🚉 ${p.startName}駅（${this.formatTimeShort(p.startMin)}発）➔ 🏁 ${p.goalName}駅（🎯目標 ${this.formatSimClock(p.targetMin)}迄）
            </div>
            <p style="font-size:11.5px;color:#e2e8f0;line-height:1.45;">${p.hint}</p>
            <div style="display:flex;justify-content:flex-end;">
              <button class="btn-dir-down q-start-btn" data-qid="${p.id}" style="padding:8px 14px;font-size:13px;">
                ${isFirst ? '🎮 この初級コースでゲーム開始 ▶' : '🎫 このコースでゲーム開始 ▶'}
              </button>
            </div>
          </div>
        `;
      });
      html += `
        </div>

        <details class="adv-collapse">
          <summary><span>🏡 自分の好きな出発駅 ➔ ゴール駅を作って遊ぶ（全5,330駅）</span><span>▼ 開く</span></summary>
          <div class="adv-collapse-body">
            <div class="q-custom-grid">
              <div>
                <label class="q-mini-lbl">出発駅を検索：</label>
                <input type="search" id="qStartSearch" class="ht-search-input" value="${sName}" placeholder="例：東京、大阪…" />
                <div id="qStartCandidates" class="ht-line-st-grid"></div>
              </div>
              <div>
                <label class="q-mini-lbl">ゴール駅（故郷・目的地）を検索：</label>
                <input type="search" id="qGoalSearch" class="ht-search-input" value="${gName}" placeholder="例：尾道、新津、下灘…" />
                <div id="qGoalCandidates" class="ht-line-st-grid"></div>
              </div>
            </div>
            <div class="q-custom-foot">
              <select id="qCustomDiffSel" class="ht-pref-select">
                <option value="2.1">😊 ゆとり予算（特急・駅弁も満喫）</option>
                <option value="1.55" selected>🎫 標準やりくり（一部特急＋駅弁）</option>
                <option value="1.18">🔥 カツカツ鈍行縛り（最短ルート勝負！）</option>
              </select>
              <button id="btnLaunchCustomQuest" class="btn-dir-down" style="padding:8px 14px;font-size:13px;">
                🎫 ${sName} ➔ ${gName}（約${estKm}km / 目安運賃¥${estFare.toLocaleString()}）で出発！
              </button>
            </div>
          </div>
        </details>

        <details class="adv-collapse">
          <summary><span>📖 詳しい運賃・車両スピード表を見る（暗算不要）</span><span>▼ 開く</span></summary>
          <div class="adv-collapse-body" style="font-size:11.8px;line-height:1.6;color:#fef3c7;">
            🎫 <strong>基本運賃</strong>：1kmあたり約¥11（遠くへ行くほど割安）。画面上の<strong>『余裕+¥…』</strong>がプラスのうちは駅弁や特急を使ってもゴールまでお金が足ります！<br/>
            🚃 <strong>キハ40鈍行・115系普通</strong>：追加料金 ¥0（42〜54km/h）<br/>
            👑 <strong>旧客急行</strong>：+¥4/km（64km/h・満足度アップ）<br/>
            🚄 <strong>L特急</strong>：+¥8.5/km（88km/h・大幅に時間短縮！）<br/>
            🌙 <strong>24系寝台</strong>：+¥13/km（78km/h・夜19時〜朝5時半は夜行ボーナス！）
          </div>
        </details>
      `;
      body.innerHTML = html;

      const updateCustomBtnText = () => {
        const s = this.allSt.all[this.customStartIdx][0];
        const g = this.allSt.all[this.customGoalIdx][0];
        const km = this.estimateRailKmBetween(this.customStartIdx, this.customGoalIdx);
        const diff = parseFloat(document.getElementById('qCustomDiffSel').value || '1.55');
        const b = Math.max(500, Math.round((this.estimateBaseFare(km) * diff + 500) / 100) * 100);
        document.getElementById('btnLaunchCustomQuest').textContent =
          `🎫 ${s} ➔ ${g}（支給予算 ¥${b.toLocaleString()}）で出発！`;
      };

      const normK = (str) => (str || '').trim().replace(/駅$/, '').replace(/餘/g, '余').replace(/萠/g, '萌').toLowerCase();
      const resolveTypedStation = (raw) => {
        const clean = normK(raw);
        if (!clean) return -1;
        const exact = this.allSt.all.findIndex((s) => normK(s[0]) === clean);
        if (exact >= 0) return exact;
        return this.allSt.all.findIndex((s) => normK(s[0]).includes(clean));
      };

      const bindStationSuggest = (inpId, boxId, isStart) => {
        const inp = document.getElementById(inpId);
        const box = document.getElementById(boxId);
        const render = () => {
          const q = normK(inp.value);
          box.innerHTML = '';
          if (!q) return;
          const autoIdx = resolveTypedStation(inp.value);
          if (autoIdx >= 0) {
            if (isStart) this.customStartIdx = autoIdx;
            else this.customGoalIdx = autoIdx;
            updateCustomBtnText();
          }
          const exacts = [];
          const partials = [];
          for (let i = 0; i < this.allSt.all.length; i++) {
            if (this.allSt.retired && this.allSt.retired.includes(i)) continue;
            const nm = normK(this.allSt.all[i][0]);
            if (nm === q) exacts.push(i);
            else if (nm.includes(q) && partials.length < 8) partials.push(i);
          }
          for (const i of exacts.concat(partials).slice(0, 8)) {
            const nm = this.allSt.all[i][0];
            const chip = document.createElement('button');
            chip.className = 'st-chip';
            chip.textContent = nm;
            chip.addEventListener('click', () => {
              if (isStart) this.customStartIdx = i;
              else this.customGoalIdx = i;
              inp.value = nm;
              box.innerHTML = '';
              updateCustomBtnText();
            });
            box.appendChild(chip);
          }
        };
        inp.addEventListener('input', render);
      };

      bindStationSuggest('qStartSearch', 'qStartCandidates', true);
      bindStationSuggest('qGoalSearch', 'qGoalCandidates', false);
      document.getElementById('qCustomDiffSel').addEventListener('change', updateCustomBtnText);
      updateCustomBtnText();

      document.getElementById('btnLaunchCustomQuest').addEventListener('click', () => {
        const sTyped = resolveTypedStation(document.getElementById('qStartSearch').value);
        const gTyped = resolveTypedStation(document.getElementById('qGoalSearch').value);
        if (sTyped >= 0) this.customStartIdx = sTyped;
        if (gTyped >= 0) this.customGoalIdx = gTyped;
        const diff = parseFloat(document.getElementById('qCustomDiffSel').value || '1.55');
        this.startCustomQuest(this.customStartIdx, this.customGoalIdx, diff);
      });

      body.querySelectorAll('.q-start-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.startPresetQuest(btn.dataset.qid);
        });
      });
    }

    // ゴール到着時の『🎊 昭和56年・旅の決算書』または『📞 公衆電話SOS』モーダル表示
    openResultOrSosModal(kind) {
      const modal = document.getElementById('questModal');
      const body = document.getElementById('questModalBody');
      if (!modal || !body) return;
      modal.classList.remove('hidden');

      if (kind === 'sos') {
        body.innerHTML = `
          <div class="ht-card" style="border-color:#fb7185;background:rgba(127,29,29,0.38);text-align:center;padding:16px;">
            <h3 style="color:#fecdd3;font-size:17px;margin-bottom:6px;">💸 路銀（所持金）が尽きてしまいました！</h3>
            <p style="font-size:13px;color:#f8fafc;line-height:1.6;margin-bottom:12px;">
              特急・寝台料金や買い食いで予算を使い切り、途中の駅で足止めとなりました（現在時刻：${this.formatSimClock(this.simMin)}）。<br/>
              駅のホームにある<strong>昭和の10円青電話</strong>から実家にSOSして旅を続けますか？
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
              <button id="btnSosContinue" class="btn-dir-down" style="padding:9px 14px;font-size:13px;">
                📞 実家に電話して仕送り +¥3,000 で旅を続行！（評価-1段階・30分経過）
              </button>
              <button id="btnSosRetry" class="btn-dir-up" style="padding:9px 14px;font-size:13px;">
                🔄 別のお題・予算を選び直す
              </button>
            </div>
          </div>
        `;
        document.getElementById('btnSosContinue').addEventListener('click', () => {
          this.sosCount++;
          this.simMin += 30;
          this._recalcMoney();
          this.pausedForSos = false;
          modal.classList.add('hidden');
          if (this.viewer.windowView) this.viewer.windowView.setCarriage('kiha', true);
          if (this.viewer.tour) {
            this.viewer.tour.pushToast('📞 実家から電信為替 ¥3,000 が届きました！ここからはキハ40鈍行で節約してゴールを目指しましょう！', 'gold');
          }
          this.refreshHud();
        });
        document.getElementById('btnSosRetry').addEventListener('click', () => {
          this.openQuestPickerModal();
        });
        return;
      }

      // クリア決算書！（Sランクは定刻内到着＆仕送りゼロ必須、大幅延着はランク上限を調整！）
      const isOnTime = this.simMin <= this.targetMin;
      const delayMin = Math.max(0, Math.round(this.simMin - this.targetMin));
      const satInt = Math.round(this.satisfaction);
      const timeBonus = isOnTime ? 200 : 0;
      const savingBonus = Math.round(this.money * 0.12);
      const totalScore = Math.round(satInt + timeBonus + savingBonus);
      let rank = '🥈 Bランク：堅実な鈍行トラベラー';
      if (this.sosCount > 0) {
        rank = '🥉 Cランク：仕送り感謝のほろ苦帰省旅';
      } else if (delayMin > 180) {
        rank = `🥉 Cランク：波乱万丈の大延着旅（${Math.floor(delayMin / 60)}時間${delayMin % 60}分遅れ）`;
      } else if (delayMin > 45) {
        rank = `🥈 Bランク：道草ゆとりの鈍行旅人（${delayMin}分延着）`;
      } else if (isOnTime && totalScore >= this.targetSat * 1.25 && this.money >= this.initialBudget * 0.10) {
        rank = '🏆 Sランク：伝説の昭和紀行マイスター！';
      } else if (totalScore >= this.targetSat * 0.9) {
        rank = isOnTime ? '🥇 Aランク：粋な国鉄やりくり旅人！' : `🥇 Aランク：旅情満喫のやりくり旅人（軽微${delayMin}分遅れ）`;
      }

      const elapsedMin = Math.max(1, Math.round(this.simMin - this.startMin));
      const elH = Math.floor(elapsedMin / 60);
      const elM = elapsedMin % 60;

      body.innerHTML = `
        <div class="ht-card" style="border-color:#fde047;background:rgba(30,58,138,0.45);padding:14px;">
          <div style="text-align:center;margin-bottom:8px;">
            <span class="badge bg-trunk" style="font-size:12px;">🎊 目的地到着・旅の決算書</span>
            <h3 style="color:#fef08a;font-size:17.5px;margin:6px 0 2px;">🚉 ${this.startName}駅 ➔ 🏁 ${this.goalName}駅 完走！</h3>
            <div style="font-size:14.5px;font-weight:800;color:#6ee7b7;margin-top:4px;">${rank}</div>
          </div>

          <div style="background:rgba(15,23,42,0.88);color:#f8fafc;border-radius:8px;padding:10px 12px;font-size:12.2px;line-height:1.75;">
            <div>🕰️ 到着時刻：<strong>${this.formatSimClock(this.simMin)}</strong>（所要 ${elH}時間${elM}分 ／ 目標 ${this.formatSimClock(this.targetMin)}）${isOnTime ? ' <strong style="color:#fde047;white-space:nowrap;">⏱️定刻+200pt！</strong>' : ` <span style="color:#fda4af;white-space:nowrap;">（⚠️${delayMin}分延着・定刻加算なし）</span>`}</div>
            <div>🛤️ 実走行距離：<strong>${this.traveledKm.toFixed(1)} km</strong>（乗換・ホーム滞在 計${Math.round(this.waitTotalMin)}分）</div>
            <div>💴 当初予算：<strong>¥${this.initialBudget.toLocaleString()}</strong>${this.sosCount > 0 ? `（＋仕送り ¥${(this.sosCount * 3000).toLocaleString()}）` : ''}</div>
            <div>🎫 普通運賃：<span style="white-space:nowrap;">−¥${Math.round(this.spentBaseFare).toLocaleString()}</span> ／ 特急・寝台：<span style="white-space:nowrap;">−¥${Math.round(this.spentSurcharge).toLocaleString()}</span></div>
            <div>🍱 駅弁(${this.boughtEkibenIds.size}個)：<span style="white-space:nowrap;">−¥${this.spentEkiben.toLocaleString()}</span> ／ 🍜 ホーム売店：<span style="white-space:nowrap;">−¥${this.spentPlatform.toLocaleString()}</span> ／ 💮 駅印：${this.stampedStations.size}駅 ／ 📷 撮影：${this.photoBonusCount}枚</div>
            <div style="font-size:11.3px;color:#cbd5e1;margin-top:2px;">📊 スコア内訳：道中満足 ${satInt}pt ＋ 定刻ボーナス ${timeBonus}pt ＋ 残金節約ボーナス ${savingBonus}pt</div>
            <div style="border-top:1px solid rgba(148,163,184,0.3);margin-top:4px;padding-top:5px;font-size:13.5px;display:flex;flex-wrap:wrap;gap:2px 14px;align-items:baseline;">
              <span style="white-space:nowrap;">💰 残り路銀：<strong style="color:#34d399;">¥${this.money.toLocaleString()}</strong></span>
              <span style="white-space:nowrap;">✨ 総合旅情スコア：<strong style="color:#fde047;">${totalScore.toLocaleString()} pt</strong></span>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:10px;">
            <button id="btnSaveQuestPng" class="btn-dir-up" style="padding:8px 13px;font-size:12.5px;">📸 旅の決算書を画像保存</button>
            <button id="btnQuestNext" class="btn-dir-down" style="padding:8px 14px;font-size:13px;">🎫 次のお題・故郷ゴールを選ぶ ▶</button>
            <button id="btnQuestStay" class="btn-dir-stay" style="padding:8px 14px;font-size:13px;">🪟 この駅の車窓を眺める</button>
          </div>
        </div>
      `;

      const btnSavePng = document.getElementById('btnSaveQuestPng');
      if (btnSavePng) {
        btnSavePng.addEventListener('click', () => {
          const c = document.createElement('canvas');
          c.width = 720;
          c.height = 400;
          const g = c.getContext('2d');
          g.fillStyle = '#0b1324';
          g.fillRect(0, 0, 720, 400);
          g.strokeStyle = '#fbbf24';
          g.lineWidth = 3;
          g.strokeRect(14, 14, 692, 372);
          g.fillStyle = '#fde047';
          g.font = 'bold 20px sans-serif';
          g.fillText(`💴 昭和56年10月 国鉄やりくり紀行・旅の決算書`, 34, 52);
          g.fillStyle = '#f8fafc';
          g.font = 'bold 22px sans-serif';
          g.fillText(`🚉 ${this.startName}駅 ➔ 🏁 ${this.goalName}駅（${this.traveledKm.toFixed(1)} km）`, 34, 90);
          g.fillStyle = '#6ee7b7';
          g.font = 'bold 18px sans-serif';
          g.fillText(rank, 34, 126);
          const rows = [
            `🕰️ 到着時刻：${this.formatSimClock(this.simMin)}（所要 ${elH}時間${elM}分 ／ 目標 ${this.formatSimClock(this.targetMin)}）`,
            `💴 当初予算：¥${this.initialBudget.toLocaleString()} ➔ 💰 残り路銀：¥${this.money.toLocaleString()}`,
            `🎫 普通運賃：−¥${Math.round(this.spentBaseFare).toLocaleString()} ／ 🚄 特急・急行・寝台：−¥${Math.round(this.spentSurcharge).toLocaleString()}`,
            `🍱 駅弁(${this.boughtEkibenIds.size}個)：−¥${this.spentEkiben.toLocaleString()} ／ 🍜 ホーム売店：−¥${this.spentPlatform.toLocaleString()} ／ 💮 駅印：${this.stampedStations.size}駅`,
            `✨ 総合旅情スコア：${totalScore.toLocaleString()} pt（満足${satInt} ＋ 定刻${timeBonus} ＋ 残金節約${savingBonus}）`,
          ];
          g.fillStyle = '#e2e8f0';
          g.font = 'bold 14.5px sans-serif';
          rows.forEach((r, idx) => g.fillText(r, 34, 174 + idx * 38));
          const fname = `jnr1981_quest_${this.goalName}.png`;
          const dl = (href, rev) => {
            const a = document.createElement('a');
            a.href = href;
            a.download = fname;
            document.body.appendChild(a);
            a.click();
            a.remove();
            if (rev) setTimeout(() => URL.revokeObjectURL(href), 2000);
          };
          if (c.toBlob) c.toBlob((b) => dl(b ? URL.createObjectURL(b) : c.toDataURL('image/png'), !!b), 'image/png');
          else dl(c.toDataURL('image/png'), false);
          if (this.viewer.audio.playShutter) this.viewer.audio.playShutter();
        });
      }
      document.getElementById('btnQuestNext').addEventListener('click', () => this.openQuestPickerModal());
      document.getElementById('btnQuestStay').addEventListener('click', () => {
        modal.classList.add('hidden');
        if (this.viewer.tour) this.viewer.tour.renderTransferBar();
      });
    }
  }

  window.QuestModeController = QuestModeController;
})();
