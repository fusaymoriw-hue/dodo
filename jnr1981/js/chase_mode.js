// 『1981年・日本列島リアル鉄道逃走サバイバル（🅰️チェックポイント脱出 ⇄ 🅱️時間サバイバル切替対応）』
// 実在246路線・全5,314駅・運賃＆ダイヤの上で追跡AI（鬼）の裏をかいて逃げ切るスリル満点のチェイスモード！
(function () {
  'use strict';

  const CHASE_CAR_RATES = {
    kiha:      { surPerKm: 0.0,  kmh: 44, stealth: true,  label: 'キハ40鈍行(隠密・44km/h)' },
    shonan:    { surPerKm: 0.0,  kmh: 55, stealth: true,  label: '115系普通(隠密・55km/h)' },
    retro:     { surPerKm: 4.2,  kmh: 68, stealth: false, label: '旧客急行(位置バレ・68km/h)' },
    limited:   { surPerKm: 8.5,  kmh: 92, stealth: false, label: 'L特急(位置バレ・爆速92km/h)' },
    bluetrain:    { surPerKm: 13.0, kmh: 82,  stealth: false, label: '寝台特急(位置バレ・82km/h)' },
    shinkansen_0: { surPerKm: 16.0, kmh: 195, stealth: false, label: '0系新幹線(位置バレ・超速195km/h)' },
  };

  // 🅰️ チェックポイント脱出型ステージ定義
  const CHECKPOINT_STAGES = [
    {
      id: 'c_kanto',
      diff: '初級',
      title: '🚨 首都圏・関東大包囲網を突破せよ！',
      startHub: '東京',
      checkpoints: ['小田原', '高崎'],
      goalHub: '水戸',
      hunters: 1,
      headStartMin: 35,
      budget: 7200,
      desc: '東京駅からスタート！地図の旗マークを目印に『小田原』と『高崎』の2駅を通ってから、ゴールの『水戸駅』に着けばクリア！（危ない方向には『⚠️鬼注意』、おすすめには『★推奨』が出るので路線を知らなくても遊べます！）',
    },
    {
      id: 'c_setouchi',
      diff: '中級',
      title: '⛴️ 瀬戸内・2つの連絡船と四国の罠',
      startHub: '岡山',
      checkpoints: ['高松', '広島'],
      goalHub: '松山',
      hunters: 2,
      headStartMin: 40,
      budget: 11800,
      desc: '追跡2部隊が出動！宇高連絡船（岡山〜高松）と仁堀連絡船（呉〜松山）の2つの海路を使い分け、瀬戸内海を挟んで追跡班を翻弄せよ！',
    },
    {
      id: 'c_michinoku',
      diff: '上級',
      title: '❄️ みちのく縦断・津軽海峡大脱出',
      startHub: '仙台',
      checkpoints: ['新潟', '秋田', '盛岡'],
      goalHub: '函館',
      hunters: 2,
      headStartMin: 45,
      budget: 16800,
      desc: '『新潟』『秋田』『盛岡』の3チェックポイントを回収し、青森から青函連絡船で北の大地『函館』へ逃げ切れ！L特急の使い所が生死を分ける！',
    },
    {
      id: 'c_alljapan',
      diff: '特級',
      title: '👑 日本列島・特命3大拠点ミッション',
      startHub: '大阪',
      checkpoints: ['静岡', '金沢', '下関'],
      goalHub: '博多',
      hunters: 3,
      headStartMin: 50,
      budget: 25500,
      desc: '追跡3部隊の全国包囲網！東海・北陸・山陰・山陽の全ルートと急行・L特急・鈍行ステルスを総動員して九州『博多』へ生還せよ！',
    },
  ];

  // 🅱️ 制限時間サバイバル型ステージ定義（ゴールなし・規定時刻まで逃げ切れば勝利！）
  const SURVIVAL_STAGES = [
    {
      id: 's_kyushu',
      diff: '初級・6時間耐久',
      title: '🌋 九州・筑豊ラビリンス 6時間逃走',
      startHub: '熊本',
      durationMin: 6 * 60, // 08:00 -> 14:00
      hunters: 2,
      headStartMin: 35,
      budget: 9200,
      desc: '熊本駅からスタート！朝08:00から昼14:00まで鬼（赤マーク）に捕まらずに逃げ切ればクリア！（行き止まりの終着駅に追い詰められないよう、分岐の多い駅へ乗り継ごう！）',
    },
    {
      id: 's_honshu',
      diff: '中級・10時間耐久',
      title: '⚡ 本州中央・環状ネットワーク 10時間逃走',
      startHub: '名古屋',
      durationMin: 10 * 60, // 08:00 -> 18:00
      hunters: 2,
      headStartMin: 40,
      budget: 14500,
      desc: '08:00〜18:00の10時間サバイバル！東海・関西・信州・北陸の無数の分岐路線を使い、L特急で振り切ってキハ40で姿を消せ！',
    },
    {
      id: 's_night',
      diff: '上級・12時間耐久',
      title: '🌙 全国3部隊包囲・夜20時まで12時間大逃走',
      startHub: '東京',
      durationMin: 12 * 60, // 08:00 -> 20:00
      hunters: 3,
      headStartMin: 45,
      budget: 19500,
      desc: '朝08:00から夜20:00までの12時間耐久サバイバル！精鋭3部隊の追跡網から日本列島2万キロの鉄路を使って最後まで逃げ延びろ！',
    },
  ];

  // 👮 鉄道公安官が常時巡回している全国10大ターミナル（長居すると通常の半分＝10分で検問通報される！）
  const MEGA_TERMINAL_PATROL = new Set([
    '東京', '上野', '新宿', '名古屋', '京都', '大阪', '天王寺', '岡山', '広島', '博多',
  ]);

  window.JNR_CHASE_RULES = { CHECKPOINT_STAGES, SURVIVAL_STAGES, MEGA_TERMINAL_PATROL, CHASE_CAR_RATES }; // 3D鬼ごっこ（oni_walk3d.js）も同じステージと決まりを使う

  class ChaseModeController {
    constructor(viewer) {
      this.viewer = viewer;
      this.data = window.JNR_1981_DATA;
      this.allSt = window.JNR_1981_ALL_STATIONS;

      // 特定地方交通線（全83線）エッジ集合を事前生成（潜り込むと『🏔️秘境シールド』獲得！）
      this.sp83EdgeSet = new Set();
      if (this.data && this.data.lines) {
        for (const ln of this.data.lines) {
          if (['sp1', 'sp2', 'sp3'].includes(ln.cat) && ln.edgeKeys) {
            for (const ek of ln.edgeKeys) this.sp83EdgeSet.add(ek);
          }
        }
      }

      this.active = false;
      this.pickerTab = 'checkpoint'; // 'checkpoint' | 'survival'
      this.ruleType = 'checkpoint';  // 'checkpoint' | 'survival'
      this.stageId = '';
      this.stageTitle = '';
      this.lastConfig = null;

      this.startMin = 8 * 60;
      this.simMin = 8 * 60;
      this.releaseMin = 8 * 60 + 35;
      this.endMin = 20 * 60; // survival clear time
      this.nextPingMin = 9 * 60 + 30;
      this.idleAtHubMin = 0;

      this.hasDepartedOnce = false;
      this.transferGraceSec = 0;
      this.radarWideMode = false;
      this.chaseTrailEdges = new Set();
      this.navUses = 0;
      this.navCooldownUntil = -1;

      this.initialBudget = 6000;
      this.money = 6000;
      this.traveledKm = 0;
      this.spentBaseFare = 0;
      this.spentSurcharge = 0;
      this.spentNav = 0;
      this.spentDecoy = 0;
      this.spentEmergency = 0;
      this.bonusHideout = 0;
      this._surAccum = 0;

      this.stealthShield = 0;
      this.visitedHideouts = new Set();
      this._hbRealCooldown = 0;
      this._lastOverlayTs = 0;

      this.historyLog = [];
      this._nextHistoryMin = 0;
      this.closestCall = null;
      this._replayRaf = null;

      this.checkpoints = [];
      this.collectedCPs = new Set();
      this.goalHub = '';
      this.hunters = [];
      this.huntersReleased = false;

      this.lastKnownHub = '東京';
      this.lastKnownLat = 35.681;
      this.lastKnownLon = 139.767;
      this.decoyHub = null;
      this.decoyActiveUntil = -1;
      this.emergencyUsed = 0;

      this.finished = false;
      this.outcome = ''; // 'clear' | 'caught' | 'bankrupt'
      this.dangerDistKm = 999;
      this._warnCooldown = 0;

      this.customStartIdx = 0;
      if (this.allSt && this.allSt.all) {
        const tk = this.allSt.all.findIndex((s) => s[0] === '東京');
        if (tk >= 0) this.customStartIdx = tk;
      }
    }

    formatClock(minVal = this.simMin) {
      const m = Math.max(0, Math.round(minVal));
      const hh = String(Math.floor((m % 1440) / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    }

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

    getCarRate() {
      const car = (this.viewer && this.viewer.windowView) ? this.viewer.windowView.carriage : 'kiha';
      return CHASE_CAR_RATES[car] || CHASE_CAR_RATES.kiha;
    }

    isPlayerMoving() {
      const tour = this.viewer && this.viewer.tour;
      return !!(tour && (tour.curLeg || tour.tripQueue.length > 0) && this.viewer.trainSpeed > 0);
    }

    isSpottedNow() {
      return this.isPlayerMoving() && !this.getCarRate().stealth;
    }

    // 路線グラフ上の単一始点最短距離マップ（海越え直線距離の誤判定を防ぎ、実際の鉄道路線距離で逃走先・おとり先を選ぶ）
    _railDistMap(srcHub) {
      const adj = this.viewer && this.viewer.tour && this.viewer.tour.adj;
      const dist = {};
      if (!adj || !adj[srcHub]) return dist;
      dist[srcHub] = 0;
      const vis = new Set();
      const q = [srcHub];
      while (q.length > 0) {
        let bi = 0;
        for (let i = 1; i < q.length; i++) if (dist[q[i]] < dist[q[bi]]) bi = i;
        const u = q.splice(bi, 1)[0];
        if (vis.has(u)) continue;
        vis.add(u);
        for (const e of (adj[u] || [])) {
          const isFerry = !!(this.viewer.windowView && this.viewer.windowView._isFerryPair(u, e.to));
          const w = e.degLen * (isFerry ? 2.4 : 1.0);
          const nd = dist[u] + w;
          if (nd < (dist[e.to] ?? 1e18)) {
            dist[e.to] = nd;
            q.push(e.to);
          }
        }
      }
      return dist;
    }

    startStageById(id) {
      const cp = CHECKPOINT_STAGES.find((x) => x.id === id);
      if (cp) {
        this._launchChase({
          ruleType: 'checkpoint',
          id: cp.id,
          title: cp.title,
          startHub: cp.startHub,
          checkpoints: cp.checkpoints.slice(),
          goalHub: cp.goalHub,
          hunterCount: cp.hunters,
          headStartMin: cp.headStartMin,
          budget: cp.budget,
          durationMin: 12 * 60,
          desc: cp.desc,
        });
        return;
      }
      const sv = SURVIVAL_STAGES.find((x) => x.id === id);
      if (sv) {
        this._launchChase({
          ruleType: 'survival',
          id: sv.id,
          title: sv.title,
          startHub: sv.startHub,
          checkpoints: [],
          goalHub: '',
          hunterCount: sv.hunters,
          headStartMin: sv.headStartMin,
          budget: sv.budget,
          durationMin: sv.durationMin,
          desc: sv.desc,
        });
      }
    }

    // 全5,314駅の好きな駅をスタート地点にしたカスタム逃走生成！
    startCustomChase(stIdx, ruleType = 'checkpoint') {
      if (!this.allSt || !this.allSt.all[stIdx]) return;
      const sEntry = this.allSt.all[stIdx];
      const [, sLat, sLon, , anchor, t1000] = sEntry;
      let startHub = '東京';
      if (t1000 === -1 && this.data.stations[anchor]) {
        startHub = anchor;
      } else if (anchor && anchor.includes('|')) {
        startHub = anchor.split('|')[0];
      }

      // スタート駅から程よい距離の主要hub駅を自動抽出してチェックポイント＆脱出駅に設定
      const cands = Object.keys(this.data.stations)
        .filter((k) => k !== startHub && (this.data.stations[k].deg >= 3 || this.data.stations[k].major))
        .map((k) => {
          const st = this.data.stations[k];
          const dKm = Math.hypot((st.lat - sLat) * 111, (st.lon - sLon) * 89);
          return { k, dKm, lat: st.lat, lon: st.lon };
        })
        .sort((a, b) => a.dKm - b.dKm);

      const midPool = cands.filter((c) => c.dKm >= 85 && c.dKm <= 260);
      const farPool = cands.filter((c) => c.dKm >= 190 && c.dKm <= 420);
      const cp1 = (midPool[Math.floor(midPool.length * 0.25)] || cands[4] || { k: '静岡' }).k;
      let cp2 = (midPool[Math.floor(midPool.length * 0.75)] || cands[8] || { k: '高崎' }).k;
      if (cp2 === cp1 && cands[10]) cp2 = cands[10].k;
      const goalHub = (farPool[Math.floor(farPool.length * 0.5)] || cands[cands.length - 1] || { k: '金沢' }).k;

      if (ruleType === 'survival') {
        this._launchChase({
          ruleType: 'survival',
          id: 'custom_surv',
          title: `⏱️ 自由サバイバル：${sEntry[0]}駅 8時間逃走`,
          startHub,
          startStIdx: stIdx,
          checkpoints: [],
          goalHub: '',
          hunterCount: 2,
          headStartMin: 40,
          budget: 10500,
          durationMin: 8 * 60,
          desc: `${sEntry[0]}駅から08:00〜16:00の8時間耐久サバイバル！追跡2部隊から逃げ切れば勝利！`,
        });
      } else {
        this._launchChase({
          ruleType: 'checkpoint',
          id: 'custom_cp',
          title: `🚩 自由脱出：${sEntry[0]}発 ➔ ${this.data.stations[goalHub].label}脱出`,
          startHub,
          startStIdx: stIdx,
          checkpoints: [cp1, cp2],
          goalHub,
          hunterCount: 2,
          headStartMin: 40,
          budget: 10500,
          durationMin: 12 * 60,
          desc: `『${this.data.stations[cp1].label}』『${this.data.stations[cp2].label}』の2駅を突破し、最終脱出駅『${this.data.stations[goalHub].label}』へ逃げ切れ！`,
        });
      }
    }

    _launchChase(cfg) {
      this.lastConfig = cfg;
      this.active = true;
      this.ruleType = cfg.ruleType;
      this.stageId = cfg.id;
      this.stageTitle = cfg.title;

      this.startMin = 8 * 60;
      this.simMin = this.startMin;
      this.releaseMin = this.startMin + (cfg.headStartMin || 35);
      this.endMin = this.startMin + (cfg.durationMin || 8 * 60);
      this.nextPingMin = this.startMin + 90;
      this.idleAtHubMin = 0;

      // 初見殺し防止：前回ステージの高速再生を必ず標準(1x)にリセットし、初回発車までは時計を待機＆走行軌跡も白紙リセット！
      this.hasDepartedOnce = false;
      this.transferGraceSec = 0;
      this.radarWideMode = false;
      this.chaseTrailEdges.clear();
      this.navUses = 0;
      this.navCooldownUntil = -1;
      if (this.viewer.setTrainSpeed) this.viewer.setTrainSpeed(1);
      else this.viewer.trainSpeed = 1;

      const btnPeek = document.getElementById('btnChasePeek');
      if (btnPeek) {
        btnPeek.classList.remove('active');
        btnPeek.textContent = '📡 全体図';
      }
      const dFrame = document.getElementById('chaseDangerFrame');
      if (dFrame) dFrame.classList.add('hidden');

      if (this._replayRaf) {
        cancelAnimationFrame(this._replayRaf);
        this._replayRaf = null;
      }

      this.initialBudget = cfg.budget;
      this.money = cfg.budget;
      this.traveledKm = 0;
      this.spentBaseFare = 0;
      this.spentSurcharge = 0;
      this.spentNav = 0;
      this.spentDecoy = 0;
      this.spentEmergency = 0;
      this.bonusHideout = 0;
      this._surAccum = 0;

      this.stealthShield = 0;
      this.visitedHideouts = new Set();
      this._hbRealCooldown = 0;
      this.historyLog = [];
      this._nextHistoryMin = this.startMin;
      this.closestCall = null;

      this.checkpoints = (cfg.checkpoints || []).slice();
      this.collectedCPs = new Set();
      this.pendingAutoStopHubs = new Set(this.checkpoints);
      this.goalHub = cfg.goalHub || '';
      this.decoyHub = null;
      this.decoyActiveUntil = -1;
      this.emergencyUsed = 0;
      this.finished = false;
      this.outcome = '';
      this.huntersReleased = false;
      this.dangerDistKm = 999;
      this._warnCooldown = 0;

      const modal = document.getElementById('chaseModal');
      if (modal) modal.classList.add('hidden');

      if (this.viewer.windowView) {
        this.viewer.windowView.skyMode = 'auto';
        this.viewer.windowView.setCarriage('kiha', true);
        if (!this.viewer.windowView.visible) this.viewer.windowView.setVisible(true);
        this.viewer.windowView.resize();
      }
      this.viewer._resizeCanvas();

      const tour = this.viewer.tour;
      const startStObj = this.data.stations[cfg.startHub] || this.data.stations['東京'];
      if (tour) {
        tour.active = true;
        tour.autoTour = false;
        tour.curLeg = null;
        tour.tripQueue = [];
        tour.reservedTransfer = null;
        if (typeof cfg.startStIdx === 'number') {
          tour.warpToAnyStation(cfg.startStIdx);
        } else if (this.allSt && this.allSt.hubIdx && typeof this.allSt.hubIdx[cfg.startHub] === 'number') {
          tour.warpToAnyStation(this.allSt.hubIdx[cfg.startHub]);
        } else {
          tour.currentStation = cfg.startHub;
          tour.playerLat = startStObj.lat;
          tour.playerLon = startStObj.lon;
        }
        tour.renderTransferBar();
      }

      this.lastKnownHub = cfg.startHub;
      this.lastKnownLat = startStObj.lat;
      this.lastKnownLon = startStObj.lon;

      // 追跡班（鬼）の初期配置：1号はスタート駅でハンデ待機、2号・3号は少し離れた主要幹線拠点で待機！
      this.hunters = [];
      const count = cfg.hunterCount || 1;
      const farBases = this._pickHunterBases(cfg.startHub, count);
      for (let i = 0; i < count; i++) {
        const hHub = i === 0 ? cfg.startHub : farBases[i - 1];
        const hSt = this.data.stations[hHub] || startStObj;
        this.hunters.push({
          idx: i,
          name: `追跡${i + 1}号`,
          curHub: hHub,
          prevHub: null,
          leg: null,
          legProgress: 0,
          lat: hSt.lat,
          lon: hSt.lon,
          angle: 0,
          targetHub: cfg.startHub,
          ferryWaitMin: 0,
          role: i === 0 ? 'direct' : (i === 1 ? 'ambush' : 'flank'),
        });
      }

      this._recordHistorySnapshot(true);

      // 開始直後に自車と周辺CP・待機鬼の位置関係が見渡せる絶妙なズーム(68)へフレーミング
      this.viewer.flyTo(startStObj.lat, startStObj.lon, 68);
      this.viewer.audio.playDepartureBell();
      if (tour) {
        const ruleHint = this.ruleType === 'checkpoint'
          ? `🚩CP回収➔脱出へ！（鬼出動まで${cfg.headStartMin}分・発車まで時計停止）`
          : `⏱️${this.formatClock(this.endMin)}迄サバイバル！（鬼${count}部隊・発車まで時計停止）`;
        tour.pushToast(`🚨 上の『🚉のりかえ(¥0)』か『🧭初回発車¥0』で開始！ ${ruleHint}`, 'gold');
      }
      this.refreshHud();
    }

    isOnFerrySeaNow() {
      const tour = this.viewer && this.viewer.tour;
      return !!(tour && tour.curLeg && this.viewer.windowView && this.viewer.windowView._isFerryPair(tour.curLeg.from, tour.curLeg.to));
    }

    // 国鉄連絡船の出航ダイヤ（20分間隔：毎時 00・20・40分出航）までの待ち分数
    getFerryWaitMin() {
      const mod = Math.round(this.simMin) % 20;
      return mod === 0 ? 0 : (20 - mod);
    }

    // ⛴️ 連絡船乗船時の出航待ちカウントダウン＆岸壁ギリギリ脱出ドラマ判定！
    handleFerryBoarding(hubName, opt, goFn) {
      if (!this.active || this.finished) { goFn(); return; }
      const waitM = this.getFerryWaitMin();
      if (waitM > 0) {
        this.hasDepartedOnce = true;
        this._advanceWorldByMinutes(waitM);
      }
      if (this.finished) return; // 出航前に岸壁で鬼に追いつかれた場合は確保！
      goFn();
      this.viewer.audio.playFerryHorn();
      if (this.viewer.tour) {
        if (this.huntersReleased && this.dangerDistKm <= 48) {
          this.viewer.tour.pushToast(`⛴️ 危機一髪で${opt.line.name}が出航！岸壁 ${this.dangerDistKm}km 先まで迫った鬼を振り切り海上無敵ゾーンへ脱出！！`, 'gold');
        } else {
          this.viewer.tour.pushToast(`⛴️ ${opt.line.name}が出航（港待${waitM}分）！対岸まで海上セーフゾーン（絶対確保なし）を航行！`, 'gold');
        }
      }
      this.refreshHud();
    }

    recordChaseEdge(edgeKey) {
      if (!edgeKey) return;
      this.chaseTrailEdges.add(edgeKey);
      // 🏔️ 特定地方交通線（廃止対象ローカル83線）を鈍行ステルスで走ると『秘境潜伏シールド』獲得！
      if (this.sp83EdgeSet.has(edgeKey) && this.getCarRate().stealth && this.stealthShield === 0 && !this.finished) {
        this.stealthShield = 1;
        if (this.viewer.tour) {
          this.viewer.tour.pushToast('🏔️ 特定地方交通線へ潜伏！『秘境シールド』獲得（次回の定時エリア通報を1回無効化！）', 'complete');
        }
        this.refreshHud();
      }
    }

    isChaseEdgeRidden(u, v) {
      const ek = u <= v ? `${u}|${v}` : `${v}|${u}`;
      return this.chaseTrailEdges.has(ek);
    }

    // 東海道本線など長大路線で未回収CP駅や解放済み脱出ゴール駅を通ったら自動的に途中下車して通り過ぎを防ぐ！
    shouldAutoStopAtHub(hubKey) {
      if (!this.active || this.finished || this.ruleType !== 'checkpoint') return false;
      if (this.pendingAutoStopHubs && this.pendingAutoStopHubs.has(hubKey)) {
        this.pendingAutoStopHubs.delete(hubKey);
        return true;
      }
      if (this.checkpoints.includes(hubKey) && !this.collectedCPs.has(hubKey)) return true;
      if (this.collectedCPs.size >= this.checkpoints.length && hubKey === this.goalHub) return true;
      return false;
    }

    _pickHunterBases(startHub, count) {
      if (count <= 1) return [];
      const s = this.data.stations[startHub];
      const candidates = Object.keys(this.data.stations)
        .filter((k) => k !== startHub && this.data.stations[k].major)
        .map((k) => {
          const st = this.data.stations[k];
          return { k, d: Math.hypot((st.lat - s.lat) * 111, (st.lon - s.lon) * 89) };
        })
        .filter((x) => x.d >= 110 && x.d <= 360)
        .sort((a, b) => a.d - b.d);
      const b1 = (candidates[0] || { k: '名古屋' }).k;
      const b2 = (candidates[Math.min(candidates.length - 1, 2)] || { k: '広島' }).k;
      return [b1, b2];
    }

    _recalcMoney() {
      this.money = Math.round(
        this.initialBudget + this.bonusHideout - this.spentBaseFare - this.spentSurcharge - this.spentNav - this.spentDecoy - this.spentEmergency
      );
    }

    onCarriageSwitched(carId) {
      if (!this.active || this.finished) return;
      const rate = CHASE_CAR_RATES[carId] || CHASE_CAR_RATES.kiha;
      if (!rate.stealth && this.isPlayerMoving() && this.decoyActiveUntil <= this.simMin) {
        this._syncLastKnownToPlayer();
        if (this.viewer.audio.playMorseAlert) this.viewer.audio.playMorseAlert();
      }
    }

    onPlayerArrivedAtStation(hubKey) {
      if (!this.active || this.finished) return;
      const st = this.data.stations[hubKey];
      const tour = this.viewer.tour;
      const isMega = MEGA_TERMINAL_PATROL.has(hubKey);
      // 通常駅では発車まで時計完全停止（作戦タイム）、10大ターミナル検問駅でも25秒の余裕を付与！
      this.transferGraceSec = isMega ? 25.0 : 9999.0;
      this.idleAtHubMin = 0;
      if (this.viewer.trainSpeed > 20 && this.huntersReleased && this.dangerDistKm <= 42) {
        // 超早送り(80x)中に鬼がすぐ近くにいる時だけ快速(12x)へ一段落として事故を防ぐ
        if (this.viewer.setTrainSpeed) this.viewer.setTrainSpeed(12);
      }

      if (st && tour) {
        // 🏔️ 真の盲腸線終着駅（隣接ハブが1方向のみ）の隠れ家ボーナス！（小田原のような途中駅は除外）
        const adjList = (tour.adj && tour.adj[hubKey]) ? tour.adj[hubKey] : [];
        const tfOpts = tour.getHubTransferOptions ? tour.getHubTransferOptions(hubKey) : [];
        const isTrueDeadEnd = adjList.length === 1 && tfOpts.length <= 1;
        if (isTrueDeadEnd && !this.visitedHideouts.has(hubKey)) {
          this.visitedHideouts.add(hubKey);
          this.stealthShield = 1;
          this.bonusHideout += 400;
          this._recalcMoney();
          this.viewer.audio.playLocalChime();
          tour.pushToast(`🏔️ 盲腸線終点『${st.label}駅』に潜伏！秘境シールド（次回通報無効）＆潜伏ボーナス+¥400獲得！（袋の鼠に注意！）`, 'complete');
        } else if (isMega && this.huntersReleased) {
          // 👮 10大ターミナル駅の鉄道公安官検問プレッシャー（25秒猶予つき）
          tour.pushToast(`👮 大都会『${st.label}駅』は公安官巡回中！25秒以内に次の逃走路を選んで発車しよう！`, 'ekiben');
        }
      }
      this.refreshHud();
    }

    // 🧭 指令ナビ発車（初回¥0、2回目以降は指令電報代¥350＋25分クールタイム！同一目的地走行中の二重課金防止付き！）
    embarkNextObjective() {
      if (!this.active || this.finished || !this.viewer.tour) return;
      const tour = this.viewer.tour;

      const isFreeFirst = this.navUses === 0;
      if (!isFreeFirst) {
        const cdLeft = Math.ceil(this.navCooldownUntil - this.simMin);
        if (cdLeft > 0) {
          tour.pushToast(`⏳ 指令ナビ冷却中（残${cdLeft}分）！上の『🚉のりかえ(¥0)』か地図タップで自力分岐しよう！`, 'ekiben');
          return;
        }
        if (this.money < 350) {
          tour.pushToast('💸 資金不足（¥350必要）！上の『🚉のりかえ(¥0)』バーなら無料で発車できます！', 'ekiben');
          return;
        }
      }

      let chosenHub = null;
      if (this.ruleType === 'checkpoint') {
        const rem = this.checkpoints.filter((cp) => !this.collectedCPs.has(cp));
        chosenHub = this.goalHub;
        if (rem.length > 0) {
          let best = rem[0];
          let bestScore = 1e9;
          for (const cp of rem) {
            const st = this.data.stations[cp];
            if (!st) continue;
            let d = Math.hypot(st.lat - tour.playerLat, (st.lon - tour.playerLon) * 0.8);
            for (const h of this.hunters) {
              const hd = Math.hypot(st.lat - h.lat, (st.lon - h.lon) * 0.8);
              if (hd < 0.35) d += 0.8;
            }
            if (d < bestScore) { bestScore = d; best = cp; }
          }
          chosenHub = best;
        }
      } else {
        const curHub = tour.curLeg ? tour.curLeg.to : tour.currentStation;
        const rMap = this._railDistMap(curHub);
        let bestScore = -1e9;
        for (const [k, st] of Object.entries(this.data.stations)) {
          if (st.deg < 3 || k === curHub) continue;
          const rDist = rMap[k];
          if (rDist === undefined || rDist < 0.45 || rDist > 1.95) continue;
          let minHunterDist = 1e9;
          for (const h of this.hunters) {
            const hd = Math.hypot(st.lat - h.lat, (st.lon - h.lon) * 0.8);
            if (hd < minHunterDist) minHunterDist = hd;
          }
          const score = minHunterDist - rDist * 0.15;
          if (score > bestScore) {
            bestScore = score;
            chosenHub = k;
          }
        }
      }

      if (!chosenHub || !this.data.stations[chosenHub]) return;
      const launchedLabel = this.data.stations[chosenHub].label;

      // すでに同じ目標駅へ向けて走行中なら二重課金せず案内のみ出す！
      const curFinalDest = tour.tripQueue.length > 0
        ? tour.tripQueue[tour.tripQueue.length - 1].to
        : (tour.curLeg ? tour.curLeg.to : null);
      if (this.isPlayerMoving() && curFinalDest === chosenHub) {
        tour.pushToast(`🧭 すでに目標『${launchedLabel}駅』への回避ルートを走行中です！（追加課金なし）`, 'info');
        return;
      }

      if (this.viewer.trainSpeed <= 0) {
        if (this.viewer.setTrainSpeed) this.viewer.setTrainSpeed(1);
        else this.viewer.trainSpeed = 1;
      }

      tour.embarkToStation(chosenHub);
      this.navUses++;
      if (!isFreeFirst) {
        this.spentNav += 350;
        this._recalcMoney();
        this.navCooldownUntil = this.simMin + 25;
        tour.pushToast(`🧭 指令ナビ(−¥350)：鬼回避ルートで『${launchedLabel}駅』方面へ発車！（自力乗換は¥0）`, 'info');
      } else {
        tour.pushToast(`🧭 初回無料ナビ：『${launchedLabel}駅』へ発車！（次からは上の『🚉のりかえ¥0』活用で資金節約！）`, 'info');
      }
      this.refreshHud();
    }

    // 🎭 おとり偽電報（¥600消費して45分間、自分の進行方向とは逆方向の主要駅へ鬼をおびき寄せる！）
    triggerDecoyTelegram() {
      if (!this.active || this.finished || !this.viewer.tour) return;
      const tour = this.viewer.tour;
      if (this.money < 600) {
        tour.pushToast('💸 逃走資金不足（¥600必要）でおとり偽電報を打てません！', 'ekiben');
        return;
      }

      const curHub = tour.curLeg ? tour.curLeg.from : tour.currentStation;
      const rMap = this._railDistMap(curHub);

      // 自分の進行ベクトル（次の目標または現在進行中レッグの方向）と逆向きを優遇！
      let moveLat = 0, moveLon = 0;
      if (tour.curLeg && this.data.stations[tour.curLeg.to]) {
        moveLat = this.data.stations[tour.curLeg.to].lat - tour.playerLat;
        moveLon = (this.data.stations[tour.curLeg.to].lon - tour.playerLon) * 0.8;
      } else if (this.ruleType === 'checkpoint') {
        const rem = this.checkpoints.filter((c) => !this.collectedCPs.has(c));
        const nextObj = rem[0] || this.goalHub;
        if (nextObj && this.data.stations[nextObj]) {
          moveLat = this.data.stations[nextObj].lat - tour.playerLat;
          moveLon = (this.data.stations[nextObj].lon - tour.playerLon) * 0.8;
        }
      }
      const moveNorm = Math.hypot(moveLat, moveLon) || 1;

      let pick = '名古屋';
      let bestScore = -1e9;
      for (const [k, st] of Object.entries(this.data.stations)) {
        if ((!st.major && st.deg < 3) || k === curHub) continue;
        const rDist = rMap[k];
        const dKm = Math.hypot((st.lat - tour.playerLat) * 111, (st.lon - tour.playerLon) * 89);
        if (dKm < 95 || dKm > 270) continue;
        if (rDist !== undefined && rDist > 3.2) continue;

        const vLat = st.lat - tour.playerLat;
        const vLon = (st.lon - tour.playerLon) * 0.8;
        const vNorm = Math.hypot(vLat, vLon) || 1;
        const cosSim = (moveLat * vLat + moveLon * vLon) / (moveNorm * vNorm);
        const score = (-cosSim * 180) + dKm * 0.45 + (rDist !== undefined ? 40 : -50);
        if (score > bestScore) {
          bestScore = score;
          pick = k;
        }
      }

      this.spentDecoy += 600;
      this._recalcMoney();
      this.decoyHub = pick;
      this.decoyActiveUntil = this.simMin + 45;
      this.lastKnownHub = pick;
      this.lastKnownLat = this.data.stations[pick].lat;
      this.lastKnownLon = this.data.stations[pick].lon;
      for (const h of this.hunters) h.leg = null;
      if (this.viewer.audio.playMorseAlert) this.viewer.audio.playMorseAlert();
      else this.viewer.audio.playLocalChime();
      tour.pushToast(`🎭 偽電報成功！45分間、全追跡班を『${this.data.stations[pick].label}駅』へ誘導中！（※誘導先へ向かう幹線上の鉢合わせに注意！）`, 'gold');
      this.refreshHud();
    }

    // 📡 戦場全体図（自車＋全鬼＋全CP＋おとりピンが1画面に収まる最適ズーム）⇄ 🔍 自車周辺ズームのトグル
    peekTacticalMap() {
      if (!this.active || !this.viewer.tour) return;
      const tour = this.viewer.tour;
      this.radarWideMode = !this.radarWideMode;
      const btn = document.getElementById('btnChasePeek');
      if (btn) {
        btn.classList.toggle('active', this.radarWideMode);
        btn.textContent = this.radarWideMode ? '🔍 自車追従' : '📡 全体図';
      }

      if (!this.radarWideMode) {
        this.viewer.flyTo(tour.playerLat, tour.playerLon, 92);
        this.viewer.audio.playClick();
        return;
      }

      // 自車・全鬼・未回収CP・ゴール・おとり地点をすべて含むバウンディングボックスを計算
      let minLat = tour.playerLat, maxLat = tour.playerLat;
      let minLon = tour.playerLon, maxLon = tour.playerLon;
      const expand = (lat, lon) => {
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
      };
      for (const h of this.hunters) expand(h.lat, h.lon);
      if (this.ruleType === 'checkpoint') {
        for (const cp of this.checkpoints) {
          if (this.data.stations[cp]) expand(this.data.stations[cp].lat, this.data.stations[cp].lon);
        }
        if (this.goalHub && this.data.stations[this.goalHub]) {
          expand(this.data.stations[this.goalHub].lat, this.data.stations[this.goalHub].lon);
        }
      }
      if (this.decoyActiveUntil > this.simMin && this.decoyHub && this.data.stations[this.decoyHub]) {
        expand(this.data.stations[this.decoyHub].lat, this.data.stations[this.decoyHub].lon);
      }

      const cLat = (minLat + maxLat) * 0.5;
      const cLon = (minLon + maxLon) * 0.5;
      const spanLat = Math.max(1.2, (maxLat - minLat) * 1.42);
      const spanLon = Math.max(1.2, (maxLon - minLon) * 0.793 * 1.42);
      const fitZoom = Math.max(30, Math.min(82, Math.min((this.viewer.viewH - 70) / spanLat, (this.viewer.viewW - 40) / spanLon)));
      this.viewer.flyTo(cLat, cLon, fitZoom);
      this.viewer.audio.playClick();
    }

    // 乗換案内バー向けに各路線の「鬼危険度（対向接近・前方コーン）」と「目標接近スコア」を精密評価（最良1路線のみ★推奨！）
    scoreTransferOption(hubKey, nextHubKey) {
      if (!this.active || this.finished || !nextHubKey) {
        return { danger: false, score: -999, towardTarget: false };
      }
      const nextSt = this.data.stations[nextHubKey];
      const curSt = this.data.stations[hubKey];
      if (!nextSt || !curSt) {
        return { danger: false, score: -999, towardTarget: false };
      }

      const dirLat = nextSt.lat - curSt.lat;
      const dirLon = (nextSt.lon - curSt.lon) * 0.8;
      const dirNorm = Math.hypot(dirLat, dirLon) || 1e-6;

      let danger = false;
      let minHunterToNext = 1e9;
      if (this.huntersReleased) {
        for (const h of this.hunters) {
          const onSameEdge = !!(h.leg && (
            (h.leg.from === hubKey && h.leg.to === nextHubKey) ||
            (h.leg.from === nextHubKey && h.leg.to === hubKey)
          ));
          const atNextHub = !h.leg && h.curHub === nextHubKey;
          const dNextH = Math.hypot(nextSt.lat - h.lat, (nextSt.lon - h.lon) * 0.8);
          const dCurH = Math.hypot(curSt.lat - h.lat, (curSt.lon - h.lon) * 0.8);
          if (dNextH < minHunterToNext) minHunterToNext = dNextH;

          const hVecLat = h.lat - curSt.lat;
          const hVecLon = (h.lon - curSt.lon) * 0.8;
          const hNorm = Math.hypot(hVecLat, hVecLon) || 1e-6;
          const cosSim = (dirLat * hVecLat + dirLon * hVecLon) / (dirNorm * hNorm);

          // 同じ線路上に対向・追走の鬼がいる／次ハブ付近に鬼がいる／前方58kmコーン内に鬼が迫っている場合は⚠️鬼注意！
          if (onSameEdge || atNextHub || dNextH < 0.24 || (dCurH < 0.54 && cosSim > 0.45)) {
            danger = true;
          }
        }
      }

      const hunterPenalty = (this.huntersReleased && minHunterToNext < 0.8)
        ? (0.8 - minHunterToNext) * 45
        : 0;

      if (this.ruleType === 'checkpoint') {
        const rem = this.checkpoints.filter((cp) => !this.collectedCPs.has(cp));
        const targets = rem.length > 0 ? rem : (this.goalHub ? [this.goalHub] : []);
        let nearestGain = -999;
        let nearestD = 1e9;
        let bestAnyGain = -999;
        for (const tKey of targets) {
          const tSt = this.data.stations[tKey];
          if (!tSt) continue;
          const dNow = Math.hypot(curSt.lat - tSt.lat, (curSt.lon - tSt.lon) * 0.8);
          const dNext = Math.hypot(nextSt.lat - tSt.lat, (nextSt.lon - tSt.lon) * 0.8);
          const gain = dNow - dNext;
          if (dNow < nearestD) {
            nearestD = dNow;
            nearestGain = gain;
          }
          if (gain > bestAnyGain) bestAnyGain = gain;
        }
        const towardTarget = bestAnyGain > 0.008;
        const score = (nearestGain * 100) + (bestAnyGain * 35) - hunterPenalty - (danger ? 250 : 0);
        return { danger, score, towardTarget };
      } else {
        let nearestH = null;
        let minD = 1e9;
        for (const h of this.hunters) {
          const d = Math.hypot(curSt.lat - h.lat, (curSt.lon - h.lon) * 0.8);
          if (d < minD) { minD = d; nearestH = h; }
        }
        if (!nearestH) {
          return { danger: false, score: (nextSt.deg || 1) * 5, towardTarget: (nextSt.deg || 1) >= 2 };
        }
        const dNext = Math.hypot(nextSt.lat - nearestH.lat, (nextSt.lon - nearestH.lon) * 0.8);
        const gain = dNext - minD;
        const towardTarget = gain > 0.008 && (nextSt.deg || 1) >= 2;
        const score = gain * 110 + Math.min(4, nextSt.deg || 1) * 6 - hunterPenalty - (danger ? 250 : 0);
        return { danger, score, towardTarget };
      }
    }

    isOptionRecommended(hubKey, nextHubKey) {
      const ev = this.scoreTransferOption(hubKey, nextHubKey);
      return !ev.danger && ev.towardTarget;
    }

    // プレイヤーが駅で立ち止まっている間の時計進行（通常駅は発車まで時間完全停止で作戦タイム！10大ターミナルのみ25秒猶予後に検問進行）
    onIdleTick(dt, speedMult) {
      if (!this.active || this.finished || speedMult <= 0) return;
      const modal = document.getElementById('chaseModal');
      if (modal && !modal.classList.contains('hidden')) return;

      if (!this.hasDepartedOnce) {
        this.refreshHud();
        return;
      }

      const curHub = this.viewer.tour ? this.viewer.tour.currentStation : '';
      const isMega = !!(curHub && MEGA_TERMINAL_PATROL.has(curHub) && this.huntersReleased);

      // 通常駅ではスマホで落ち着いて方角・鬼位置を確認できるよう発車まで時計を完全停止！
      if (!isMega) {
        this.refreshHud();
        return;
      }

      if (this.transferGraceSec > 0) {
        this.transferGraceSec = Math.max(0, this.transferGraceSec - dt);
        this.refreshHud();
        return;
      }

      const addMin = dt * Math.min(1.0, speedMult * 0.75);
      this.idleAtHubMin += addMin;
      if (this.idleAtHubMin >= 10 && this.viewer.tour) {
        this.idleAtHubMin = 0;
        if (this.viewer.audio.playMorseAlert) this.viewer.audio.playMorseAlert();
        const stLbl = this.data.stations[curHub] ? this.data.stations[curHub].label : curHub;
        this._revealPlayerPosition(`👮 ${stLbl}駅で鉄道公安官の検問に遭遇！大都会の長期停車により現在地が通報されました！`);
      }
      this._advanceWorldByMinutes(addMin);
      this.refreshHud();
    }

    // プレイヤー列車が deltaDeg 進んだ時の運賃消費・時計進行・追跡班AI更新・勝敗判定
    onAdvanceDegrees(deltaDeg, leg) {
      if (!this.active || this.finished || deltaDeg <= 0) return;
      this.hasDepartedOnce = true;
      this.transferGraceSec = 0;
      this.idleAtHubMin = 0;

      const deltaKm = deltaDeg * 104.0;
      const prevKm = this.traveledKm;
      this.traveledKm += deltaKm;

      const baseCost = Math.max(0, this.estimateBaseFare(this.traveledKm) - this.estimateBaseFare(prevKm));
      let cRate = this.getCarRate();
      if (!cRate.stealth && this.money < 1200 && this.viewer.windowView) {
        this.viewer.windowView.setCarriage('kiha', true);
        cRate = this.getCarRate();
        if (this.viewer.tour) {
          this.viewer.tour.pushToast('⚠️ 資金が¥1,200を切ったため、追加¥0の『キハ40鈍行（隠密ステルス）』へ自動切替しました！', 'gold');
        }
      }
      const isFerry = !!(leg && this.viewer.windowView && this.viewer.windowView._isFerryPair(leg.from, leg.to));
      const surCost = isFerry ? 0 : deltaKm * cRate.surPerKm;

      this.spentBaseFare += baseCost;
      this._surAccum += surCost;
      const surInt = Math.floor(this._surAccum / 10) * 10;
      if (surInt >= 10) {
        this._surAccum -= surInt;
        this.spentSurcharge += surInt;
      }
      this._recalcMoney();

      if (this.money < 0) {
        this.money = 0;
        this.finished = true;
        this.outcome = 'bankrupt';
        if (this.viewer.tour) {
          this.viewer.tour.curLeg = null;
          this.viewer.tour.tripQueue = [];
        }
        this.viewer.audio.playFerryHorn();
        this.openResultModal();
        this.refreshHud();
        return;
      }

      // 特急・急行・寝台乗車中はリアルタイムで現在位置が追跡班にバレる（ただし連絡船の海上航行中は隠密セーフ！）
      if (!isFerry && !cRate.stealth && this.decoyActiveUntil <= this.simMin) {
        this._syncLastKnownToPlayer();
      }

      const effKmh = isFerry ? 34 : cRate.kmh;
      const addMin = (deltaKm / effKmh) * 60.0;
      this._advanceWorldByMinutes(addMin);
      this.refreshHud();
    }

    _syncLastKnownToPlayer() {
      const tour = this.viewer.tour;
      if (!tour) return;
      this.lastKnownHub = tour.curLeg ? tour.curLeg.to : tour.currentStation;
      this.lastKnownLat = tour.playerLat;
      this.lastKnownLon = tour.playerLon;
    }

    _revealPlayerPosition(msg) {
      if (this.decoyActiveUntil > this.simMin) return;
      this._syncLastKnownToPlayer();
      if (msg && this.viewer.tour) {
        this.viewer.tour.pushToast(msg, 'ekiben');
      }
    }

    // 5分刻みの軽量チェイス軌跡スナップショット記録（決着後の10秒タイムラプス再生＆1枚戦績画像用！）
    _recordHistorySnapshot(force = false) {
      const tour = this.viewer && this.viewer.tour;
      if (!tour) return;
      if (!force && this.simMin < this._nextHistoryMin) return;
      this._nextHistoryMin = this.simMin + 5;
      const subName = (tour.currentSubStation && tour.currentSubStation.name)
        ? tour.currentSubStation.name
        : (this.data.stations[tour.currentStation] ? this.data.stations[tour.currentStation].label : tour.currentStation);
      this.historyLog.push({
        t: Math.round(this.simMin),
        p: [Number(tour.playerLat.toFixed(4)), Number(tour.playerLon.toFixed(4))],
        sp: this.isSpottedNow(),
        sea: this.isOnFerrySeaNow(),
        h: this.hunters.map((x) => [Number(x.lat.toFixed(4)), Number(x.lon.toFixed(4))]),
        dKm: this.huntersReleased ? this.dangerDistKm : 999,
        st: subName,
      });
    }

    // 分数を2分刻みでサブステップ進行（早送り・スキップ中でも追跡班とのすれ違い確保を逃さない！）
    _advanceWorldByMinutes(totalMin) {
      let rem = totalMin;
      while (rem > 1e-4 && !this.finished) {
        const step = Math.min(2.0, rem);
        rem -= step;
        this.simMin += step;

        // 1. ハンデ終了・鬼スタート判定
        if (!this.huntersReleased && this.simMin >= this.releaseMin) {
          this.huntersReleased = true;
          this.viewer.audio.playFerryHorn();
          if (this.viewer.tour) {
            this.viewer.tour.pushToast(`🚔 待機終了！追跡班（${this.hunters.length}部隊）が一斉に追跡を開始しました！！`, 'ekiben');
          }
        }

        // 2. 90分ごとの定時エリア通報（🏔️秘境シールドがあれば通報を完全ジャミング！）
        if (this.simMin >= this.nextPingMin) {
          this.nextPingMin += 90;
          if (this.stealthShield > 0) {
            this.stealthShield = 0;
            this.viewer.audio.playLocalChime();
            if (this.viewer.tour) {
              this.viewer.tour.pushToast(`🏔️ ${this.formatClock(this.simMin)} 秘境シールド発動！！山間ローカル線潜伏により定時エリア通報を完全無効化しました！`, 'complete');
            }
          } else {
            if (this.viewer.audio.playMorseAlert) this.viewer.audio.playMorseAlert();
            this._revealPlayerPosition(`📡 ${this.formatClock(this.simMin)} 定時エリア通報！現在地周辺が追跡班に察知されました！`);
          }
        }

        // 3. チェックポイント通過＆ゴール／時間サバイバル達成チェック
        this._checkObjectivesAndVictory();
        this._recordHistorySnapshot(false);
        if (this.finished) break;

        // 4. 追跡班AIの移動＆接触確保判定
        if (this.huntersReleased) {
          this._stepHunters(step);
          this._checkHunterProximityAndCapture(step);
        }
      }
    }

    _checkObjectivesAndVictory() {
      const tour = this.viewer.tour;
      if (!tour) return;

      if (this.ruleType === 'checkpoint') {
        for (const cp of this.checkpoints) {
          if (this.collectedCPs.has(cp)) continue;
          const st = this.data.stations[cp];
          if (!st) continue;
          const d = Math.hypot(tour.playerLat - st.lat, (tour.playerLon - st.lon) * 0.8);
          if (d <= 0.036 || tour.currentStation === cp) {
            this.collectedCPs.add(cp);
            this.viewer.audio.playLimitedChime();
            const left = this.checkpoints.length - this.collectedCPs.size;
            if (left > 0) {
              tour.pushToast(`🚩 チェックポイント『${st.label}駅』突破！（残り ${left}駅！）`, 'gold');
            } else {
              const gLbl = this.data.stations[this.goalHub] ? this.data.stations[this.goalHub].label : this.goalHub;
              tour.pushToast(`🚁 全チェックポイント回収完了！！最終脱出駅『${gLbl}駅』へ急行せよ！！`, 'gold');
            }
          }
        }

        if (this.collectedCPs.size >= this.checkpoints.length && this.goalHub) {
          const gSt = this.data.stations[this.goalHub];
          const gd = gSt ? Math.hypot(tour.playerLat - gSt.lat, (tour.playerLon - gSt.lon) * 0.8) : 999;
          if (tour.currentStation === this.goalHub || gd <= 0.007) {
            this.finished = true;
            this.outcome = 'clear';
            tour.curLeg = null;
            tour.tripQueue = [];
            if (gSt) {
              tour.currentStation = this.goalHub;
              tour.playerLat = gSt.lat;
              tour.playerLon = gSt.lon;
              tour.currentSubStation = { idx: -1, name: gSt.label, prevName: '', nextName: '' };
              if (this.viewer.windowView && this.viewer.windowView.showImmediateStationSign) {
                this.viewer.windowView.showImmediateStationSign(gSt.label);
              }
            }
            const dFrame = document.getElementById('chaseDangerFrame');
            if (dFrame) dFrame.classList.add('hidden');
            this._recordHistorySnapshot(true);
            this.viewer.audio.playLimitedChime();
            this.openResultModal();
          }
        }
      } else {
        if (this.simMin >= this.endMin) {
          this.finished = true;
          this.outcome = 'clear';
          tour.curLeg = null;
          tour.tripQueue = [];
          const dFrame = document.getElementById('chaseDangerFrame');
          if (dFrame) dFrame.classList.add('hidden');
          this._recordHistorySnapshot(true);
          this.viewer.audio.playLimitedChime();
          this.openResultModal();
        }
      }
    }

    _stepHunters(stepMin) {
      const tour = this.viewer.tour;
      if (!tour || !tour.adj) return;
      const hunterKmh = this.hunters.length <= 1 ? 53.0 : (this.hunters.length === 2 ? 58.0 : 62.0);

      for (const h of this.hunters) {
        // 鬼が連絡船に乗ろうとする場合は港で次便待ち（22分足止め）が発生し、海路脱出の優位性が生まれる！
        let effStepMin = stepMin;
        if (h.ferryWaitMin > 0) {
          if (h.ferryWaitMin >= effStepMin) {
            h.ferryWaitMin -= effStepMin;
            continue;
          } else {
            effStepMin -= h.ferryWaitMin;
            h.ferryWaitMin = 0;
          }
        }

        let rem = ((hunterKmh * (effStepMin / 60.0)) / 104.0);
        while (rem > 1e-6) {
          if (!h.leg) {
            h.leg = this._chooseNextHunterLeg(h);
            h.legProgress = 0;
            if (!h.leg) break;
            if (this.viewer.windowView && this.viewer.windowView._isFerryPair(h.leg.from, h.leg.to) && !h.leg._ferryWaited) {
              h.leg._ferryWaited = true;
              h.ferryWaitMin = 22;
              break;
            }
          }
          const left = h.leg.totalDeg - h.legProgress;
          if (rem >= left) {
            rem -= left;
            h.prevHub = h.leg.from;
            h.curHub = h.leg.to;
            const st = this.data.stations[h.curHub];
            if (st) { h.lat = st.lat; h.lon = st.lon; }
            h.leg = null;
            h.legProgress = 0;
          } else {
            h.legProgress += rem;
            rem = 0;
            const pos = tour._sampleLeg(h.leg, h.legProgress);
            h.lat = pos.lat;
            h.lon = pos.lon;
            h.angle = pos.angle;
          }
        }
        if (!h.leg && h.ferryWaitMin <= 0) {
          h.leg = this._chooseNextHunterLeg(h);
          h.legProgress = 0;
          if (h.leg) {
            const pos = tour._sampleLeg(h.leg, 0);
            h.angle = pos.angle;
          }
        }
      }
    }

    _shortestNextHubPure(src, dst) {
      const adj = this.viewer.tour && this.viewer.tour.adj;
      if (!adj || src === dst) return null;
      const dist = { [src]: 0 };
      const prev = {};
      const vis = new Set();
      const q = [src];
      while (q.length > 0) {
        let bi = 0;
        for (let i = 1; i < q.length; i++) if (dist[q[i]] < dist[q[bi]]) bi = i;
        const u = q.splice(bi, 1)[0];
        if (u === dst) break;
        if (vis.has(u)) continue;
        vis.add(u);
        for (const e of (adj[u] || [])) {
          const nd = dist[u] + e.degLen;
          if (nd < (dist[e.to] ?? 1e18)) {
            dist[e.to] = nd;
            prev[e.to] = u;
            q.push(e.to);
          }
        }
      }
      if (!(dst in prev)) return null;
      let cur = dst;
      while (prev[cur] && prev[cur] !== src) cur = prev[cur];
      return prev[cur] === src ? cur : null;
    }

    _chooseNextHunterLeg(h) {
      const tour = this.viewer.tour;
      const edges = (tour && tour.adj && tour.adj[h.curHub]) || [];
      if (edges.length === 0) return null;

      let targetHub = this.lastKnownHub;
      if (this.decoyActiveUntil > this.simMin && this.decoyHub) {
        targetHub = this.decoyHub;
      } else if (this.isSpottedNow()) {
        if (h.role === 'ambush' && tour.curLeg) {
          targetHub = tour.curLeg.to;
        } else {
          targetHub = tour.currentStation;
        }
      } else {
        if (h.curHub === this.lastKnownHub || h.role === 'ambush') {
          const remCPs = this.checkpoints.filter((cp) => !this.collectedCPs.has(cp));
          if (remCPs.length > 0) {
            targetHub = remCPs[h.idx % remCPs.length];
          } else if (this.goalHub) {
            targetHub = this.goalHub;
          }
        }
      }
      h.targetHub = targetHub;

      let nextHub = null;
      if (targetHub && targetHub !== h.curHub && this.data.stations[targetHub]) {
        nextHub = this._shortestNextHubPure(h.curHub, targetHub);
      }
      if (!nextHub) {
        const nonBack = edges.filter((e) => e.to !== h.prevHub);
        const pool = nonBack.length > 0 ? nonBack : edges;
        nextHub = pool[Math.floor(Math.random() * pool.length)].to;
      }

      const u = h.curHub, v = nextHub;
      const ek = u <= v ? `${u}|${v}` : `${v}|${u}`;
      let pts = this.data.edgePaths[ek];
      if (pts) pts = u <= v ? pts : pts.slice().reverse();
      else pts = [[this.data.stations[u].lat, this.data.stations[u].lon], [this.data.stations[v].lat, this.data.stations[v].lon]];

      const cum = [0];
      let total = 0;
      for (let k = 0; k < pts.length - 1; k++) {
        total += Math.hypot(pts[k + 1][0] - pts[k][0], (pts[k + 1][1] - pts[k][1]) * 0.793);
        cum.push(total);
      }
      return { from: u, to: v, pts, cum, totalDeg: Math.max(0.015, total) };
    }

    _checkHunterProximityAndCapture(stepMin) {
      const tour = this.viewer.tour;
      if (!tour) return;
      let minDeg = 999;
      let closestHunter = null;
      for (const h of this.hunters) {
        const d = Math.hypot(tour.playerLat - h.lat, (tour.playerLon - h.lon) * 0.80);
        if (d < minDeg) {
          minDeg = d;
          closestHunter = h;
        }
      }
      this.dangerDistKm = Math.round(minDeg * 108);

      // 🔥 戦績リプレイ用：試合中の「最接近ニアミス名場面」を更新記録！
      if (this.huntersReleased && (!this.closestCall || this.dangerDistKm < this.closestCall.km)) {
        const subName = (tour.currentSubStation && tour.currentSubStation.name)
          ? tour.currentSubStation.name
          : (this.data.stations[tour.currentStation] ? this.data.stations[tour.currentStation].label : tour.currentStation);
        this.closestCall = {
          km: Math.max(0, this.dangerDistKm),
          timeStr: this.formatClock(this.simMin),
          st: subName,
          lat: tour.playerLat,
          lon: tour.playerLon,
          hunterName: closestHunter ? closestHunter.name : '追跡班',
        };
      }

      // ⛴️ 国鉄連絡船で海峡を航行中は「海上絶対セーフゾーン」のため確保されない！
      if (this.isOnFerrySeaNow()) return;

      // 約3.0km以内（同一駅・同一単線上で鉢合わせ！）で確保！
      if (minDeg <= 0.028) {
        this.finished = true;
        this.outcome = 'caught';
        tour.curLeg = null;
        tour.tripQueue = [];
        const dFrame = document.getElementById('chaseDangerFrame');
        if (dFrame) dFrame.classList.add('hidden');
        this._recordHistorySnapshot(true);
        this.viewer.audio.playFerryHorn();
        this.openResultModal();
        return;
      }

      if (this._warnCooldown > 0) this._warnCooldown -= stepMin;
      if (this.dangerDistKm <= 42 && this._warnCooldown <= 0) {
        this._warnCooldown = 18;
        if (this.viewer.audio.playMorseAlert) this.viewer.audio.playMorseAlert();
        else this.viewer.audio.playDepartureBell();
        const destTxt = (closestHunter.leg && this.data.stations[closestHunter.leg.to])
          ? `（${this.data.stations[closestHunter.leg.to].label}方面へ進行中）`
          : '';
        tour.pushToast(`🚨 接近警報！${closestHunter.name}${destTxt}が ${this.dangerDistKm}km 先まで肉薄！分岐駅で別路線へかわせ！`, 'ekiben');
      }
    }

    refreshHud() {
      const bar = document.getElementById('chaseHudBar');
      if (!bar || !this.active) return;

      const elTarget = document.getElementById('chTargetLabel');
      const elClock = document.getElementById('chClockLabel');
      const elStealth = document.getElementById('chStealthBadge');
      const elDecoy = document.getElementById('chDecoyBadge');
      const elMoney = document.getElementById('chMoneyLabel');
      const elDistPill = document.getElementById('chDistPill');
      const elDist = document.getElementById('chDistLabel');
      const dFrame = document.getElementById('chaseDangerFrame');

      if (elTarget) {
        if (this.ruleType === 'checkpoint') {
          const rem = this.checkpoints.filter((c) => !this.collectedCPs.has(c));
          const gLbl = this.data.stations[this.goalHub] ? this.data.stations[this.goalHub].label : this.goalHub;
          if (rem.length > 0) {
            const names = rem.map((c) => this.data.stations[c] ? this.data.stations[c].label : c).join('・');
            elTarget.textContent = `🚩CP残${rem.length}(${names})➔${gLbl}`;
          } else {
            elTarget.textContent = `🚁脱出:${gLbl}駅へ急行!`;
          }
        } else {
          const remTotal = Math.max(0, Math.ceil(this.endMin - this.simMin));
          const rh = Math.floor(remTotal / 60);
          const rm = String(remTotal % 60).padStart(2, '0');
          elTarget.textContent = `⏱️残${rh}:${rm}(${this.formatClock(this.endMin)}迄)`;
        }
      }

      if (elClock) {
        const curHub = this.viewer.tour ? this.viewer.tour.currentStation : '';
        const isMega = !!(curHub && MEGA_TERMINAL_PATROL.has(curHub) && this.huntersReleased);
        if (!this.hasDepartedOnce) {
          elClock.textContent = `🕰️${this.formatClock(this.simMin)}(発車待機)`;
        } else if (!this.isPlayerMoving()) {
          if (isMega && this.transferGraceSec > 0 && this.transferGraceSec < 999) {
            elClock.textContent = `🕰️${this.formatClock(this.simMin)}(⏸検問${Math.ceil(this.transferGraceSec)}秒)`;
          } else {
            elClock.textContent = `🕰️${this.formatClock(this.simMin)}(⏸選択中)`;
          }
        } else if (!this.huntersReleased) {
          const left = Math.max(0, Math.ceil(this.releaseMin - this.simMin));
          elClock.textContent = `🕰️${this.formatClock(this.simMin)}(鬼出動${left}分)`;
        } else if (this.ruleType === 'survival') {
          const pingLeft = Math.max(0, Math.ceil(this.nextPingMin - this.simMin));
          elClock.textContent = `🕰️${this.formatClock(this.simMin)}(通報迄${pingLeft}分)`;
        } else {
          elClock.textContent = `🕰️${this.formatClock(this.simMin)}`;
        }
      }

      // 3. ステルス／位置バレ／連絡船海上無敵／秘境シールド表示！
      if (elStealth) {
        elStealth.classList.remove('is-stealth', 'is-standby-warn', 'is-spotted');
        const cRate = this.getCarRate();
        const shieldTag = this.stealthShield > 0 ? '・🏔️盾ON' : '';
        if (this.isOnFerrySeaNow()) {
          elStealth.classList.add('is-stealth');
          elStealth.textContent = `⛴️ 海上無敵航行中${shieldTag}`;
        } else if (this.isSpottedNow()) {
          elStealth.classList.add('is-spotted');
          elStealth.textContent = '📡 特急・位置バレ中!';
        } else if (!cRate.stealth) {
          elStealth.classList.add('is-standby-warn');
          elStealth.textContent = `⏸ 特急待機(発車でバレ)`;
        } else {
          elStealth.classList.add('is-stealth');
          elStealth.textContent = `🕵️ 鈍行・隠密中${shieldTag}`;
        }
      }

      if (elDecoy) {
        const decoyRem = Math.ceil(this.decoyActiveUntil - this.simMin);
        if (decoyRem > 0 && this.decoyHub && this.data.stations[this.decoyHub]) {
          elDecoy.classList.remove('hidden');
          elDecoy.textContent = `🎭${this.data.stations[this.decoyHub].label}誘導(${decoyRem}分)`;
        } else {
          elDecoy.classList.add('hidden');
        }
      }

      if (elMoney) {
        elMoney.textContent = `¥${this.money.toLocaleString()}`;
        elMoney.style.color = this.money < 1200 ? '#fb7185' : '#34d399';
      }

      const dBadge = document.getElementById('chaseDangerBadge');
      if (elDist && elDistPill) {
        elDistPill.classList.remove('dist-warn', 'dist-danger');
        if (!this.huntersReleased) {
          elDist.textContent = '鬼待機中';
          elDist.style.color = '#93c5fd';
          if (dFrame) dFrame.classList.add('hidden');
        } else {
          if (this.dangerDistKm <= 42 && !this.isOnFerrySeaNow()) {
            elDistPill.classList.add('dist-danger');
            elDist.textContent = `危険 ${this.dangerDistKm}km!`;
            elDist.style.color = '#ffffff';
            if (dFrame && !this.finished) {
              dFrame.classList.remove('hidden');
              dFrame.classList.toggle('critical', this.dangerDistKm <= 20);
            }
            if (dBadge) {
              dBadge.textContent = `🚨 DANGER! 鬼接近 ${this.dangerDistKm}km!`;
            }
          } else if (this.dangerDistKm <= 90) {
            elDistPill.classList.add('dist-warn');
            elDist.textContent = `接近 ${this.dangerDistKm}km`;
            elDist.style.color = '#fef08a';
            if (dFrame) dFrame.classList.add('hidden');
          } else {
            elDist.textContent = `${this.dangerDistKm}km先`;
            elDist.style.color = '#6ee7b7';
            if (dFrame) dFrame.classList.add('hidden');
          }
        }
      }

      const btnNav = document.getElementById('btnChaseGoNext');
      if (btnNav) {
        const cdLeft = Math.ceil(this.navCooldownUntil - this.simMin);
        if (this.navUses === 0) {
          btnNav.classList.remove('on-cooldown');
          btnNav.textContent = this.hasDepartedOnce ? '🧭 ナビ案内¥0' : '🧭 初回発車¥0';
        } else if (cdLeft > 0) {
          btnNav.classList.add('on-cooldown');
          btnNav.textContent = `⏳ナビ残${cdLeft}分`;
        } else {
          btnNav.classList.remove('on-cooldown');
          btnNav.textContent = '🧭 ナビ¥350';
        }
      }
    }

    // ラベル同士の重なりを防ぐ2次元（上下＋左右）自動オフセット配置ヘルパー
    _placeLabelBox(placedBoxes, cx, baseY, w, h) {
      const vw = this.viewer.viewW;
      const vh = this.viewer.viewH;
      const offsets2D = [
        [0, 0], [0, 22], [0, -23], [-72, 0], [72, 0],
        [0, 44], [0, -46], [-72, 22], [72, 22], [-72, -23], [72, -23],
      ];
      for (const [ox, oy] of offsets2D) {
        const x = Math.max(4, Math.min(vw - w - 4, cx - w * 0.5 + ox));
        const y = Math.max(38, Math.min(vh - h - 42, baseY + oy));
        const hit = placedBoxes.some((b) => !(x + w + 4 < b.x || x - 4 > b.x + b.w || y + h + 3 < b.y || y - 3 > b.y + b.h));
        if (!hit) {
          const box = { x, y, w, h };
          placedBoxes.push(box);
          return box;
        }
      }
      const fx = Math.max(4, Math.min(vw - w - 4, cx - w * 0.5));
      const fallback = { x: fx, y: Math.max(38, Math.min(vh - h - 42, baseY + 26)), w, h };
      placedBoxes.push(fallback);
      return fallback;
    }

    // マップ上にチェックポイント旗・脱出ゴール・おとり誘導ピン・追跡班（鬼）の予測進路＆方向矢印を描画！
    drawChaseOverlay(ctx) {
      if (!this.active) return;

      // 🔊 鬼が32km以内に肉薄している間はリアルタイムで心拍ドラム音（16km以内は高速心拍！）を鳴らして緊迫感を演出
      const nowMs = performance.now();
      const realDt = this._lastOverlayTs > 0 ? Math.min(0.1, (nowMs - this._lastOverlayTs) / 1000) : 0.016;
      this._lastOverlayTs = nowMs;
      if (!this.finished && this.huntersReleased && !this.isOnFerrySeaNow() && this.dangerDistKm <= 32 && this.viewer.trainSpeed > 0) {
        this._hbRealCooldown -= realDt;
        if (this._hbRealCooldown <= 0) {
          const isCrit = this.dangerDistKm <= 16;
          this._hbRealCooldown = isCrit ? 0.95 : 1.85;
          if (this.viewer.audio && this.viewer.audio.playHeartbeat) {
            this.viewer.audio.playHeartbeat(isCrit);
          }
        }
      }

      ctx.save();

      const placedBoxes = [];
      if (this.viewer.tour && this.viewer.tour.lastPlayerScreenLabelBox) {
        placedBoxes.push(this.viewer.tour.lastPlayerScreenLabelBox);
      }

      const decoyOn = this.decoyActiveUntil > this.simMin && this.decoyHub && this.data.stations[this.decoyHub];

      // 1. おとり偽電報ターゲットピン＆鬼を釣り上げる誘導ライン（または最終目撃地点リング）
      if (decoyOn) {
        const dst = this.data.stations[this.decoyHub];
        const [dx, dy] = this.viewer.project(dst.lat, dst.lon);

        // 各鬼からおとり地点への誘導点線
        ctx.save();
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -this.viewer.simClock * 24;
        for (const h of this.hunters) {
          const [hx, hy] = this.viewer.project(h.lat, h.lon);
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(dx, dy);
          ctx.stroke();
        }
        ctx.restore();

        const pr = 11 + ((this.viewer.simClock * 22) % 18);
        ctx.strokeStyle = 'rgba(240, 171, 252, 0.9)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(dx, dy, pr, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#c026d3';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx, dy, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const remM = Math.max(1, Math.ceil(this.decoyActiveUntil - this.simMin));
        const dlbl = `🎭 おとり:${dst.label}(${remM}分)`;
        ctx.font = 'bold 11.5px sans-serif';
        const tw = ctx.measureText(dlbl).width + 12;
        const box = this._placeLabelBox(placedBoxes, dx, dy - 26, tw, 18);
        ctx.fillStyle = 'rgba(112, 26, 117, 0.95)';
        ctx.strokeStyle = '#f0abfc';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(box.x, box.y, box.w, box.h, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fdf4ff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dlbl, box.x + box.w * 0.5, box.y + box.h * 0.5);
      } else if (this.huntersReleased) {
        const [kx, ky] = this.viewer.project(this.lastKnownLat, this.lastKnownLon);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(kx, ky, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 2. チェックポイント＆脱出ゴールマーカー（重なり自動回避）
      if (this.ruleType === 'checkpoint') {
        for (const cp of this.checkpoints) {
          const done = this.collectedCPs.has(cp);
          const st = this.data.stations[cp];
          if (!st) continue;
          const [cx, cy] = this.viewer.project(st.lat, st.lon);
          ctx.fillStyle = done ? 'rgba(52, 211, 153, 0.35)' : 'rgba(56, 189, 248, 0.34)';
          ctx.beginPath();
          ctx.arc(cx, cy, done ? 7 : 12 + Math.sin(this.viewer.simClock * 5) * 2.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = done ? '#10b981' : '#0284c7';
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          const lbl = done ? `✅ ${st.label}` : `🚩 CP:${st.label}`;
          ctx.font = 'bold 11.5px sans-serif';
          const tw = ctx.measureText(lbl).width + 10;
          const box = this._placeLabelBox(placedBoxes, cx, cy - 26, tw, 18);
          ctx.fillStyle = done ? 'rgba(6, 78, 59, 0.92)' : 'rgba(12, 74, 110, 0.96)';
          ctx.strokeStyle = done ? '#34d399' : '#38bdf8';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(box.x, box.y, box.w, box.h, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(lbl, box.x + box.w * 0.5, box.y + box.h * 0.5);
        }

        if (this.goalHub && this.data.stations[this.goalHub]) {
          const gst = this.data.stations[this.goalHub];
          const [gx, gy] = this.viewer.project(gst.lat, gst.lon);
          const unlocked = this.collectedCPs.size >= this.checkpoints.length;
          ctx.fillStyle = unlocked ? 'rgba(250, 204, 21, 0.38)' : 'rgba(148, 163, 184, 0.24)';
          ctx.beginPath();
          ctx.arc(gx, gy, 13 + (unlocked ? Math.sin(this.viewer.simClock * 6) * 3 : 0), 0, Math.PI * 2);
          ctx.fill();

          const glbl = unlocked ? `🚁 脱出:${gst.label}!` : `🔒 脱出:${gst.label}`;
          ctx.font = 'bold 12px sans-serif';
          const tw = ctx.measureText(glbl).width + 12;
          const box = this._placeLabelBox(placedBoxes, gx, gy - 27, tw, 19);
          ctx.fillStyle = unlocked ? 'rgba(120, 53, 15, 0.96)' : 'rgba(30, 41, 59, 0.92)';
          ctx.strokeStyle = unlocked ? '#fde047' : '#94a3b8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(box.x, box.y, box.w, box.h, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = unlocked ? '#fef08a' : '#cbd5e1';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(glbl, box.x + box.w * 0.5, box.y + box.h * 0.5);
        }
      }

      // 3. 追跡班（鬼）の進行予定レール赤破線（黒縁取り＋鮮烈マゼンタ赤でどの路線色とも混ざらない！）
      const flashRed = Math.sin(this.viewer.simClock * 12) >= 0;
      for (const h of this.hunters) {
        const [hx, hy] = this.viewer.project(h.lat, h.lon);

        if (this.huntersReleased && h.leg && h.leg.pts && h.leg.pts.length >= 2) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          let cumIdx = 0;
          while (cumIdx < h.leg.cum.length - 1 && h.leg.cum[cumIdx] <= h.legProgress) cumIdx++;
          for (let k = Math.max(1, cumIdx); k < h.leg.pts.length; k++) {
            const [px, py] = this.viewer.project(h.leg.pts[k][0], h.leg.pts[k][1]);
            ctx.lineTo(px, py);
          }
          // 背面の濃い縁取りで既存の路線色から浮き立たせる
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.lineWidth = 6.2;
          ctx.stroke();

          ctx.strokeStyle = '#ff2a55';
          ctx.lineWidth = 3.8;
          ctx.setLineDash([7, 4]);
          ctx.lineDashOffset = -this.viewer.simClock * 28;
          ctx.stroke();
          ctx.restore();
        }

        const pulseR = this.huntersReleased ? (12 + (this.viewer.simClock * 20) % 18) : 9;
        ctx.strokeStyle = this.huntersReleased ? 'rgba(244, 63, 94, 0.78)' : 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(hx, hy, pulseR, 0, Math.PI * 2);
        ctx.stroke();

        // 鬼の進行方向矢印ヘッド
        if (this.huntersReleased && typeof h.angle === 'number') {
          ctx.save();
          ctx.translate(hx, hy);
          ctx.rotate(h.angle);
          ctx.fillStyle = '#fecdd3';
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(16, 0);
          ctx.lineTo(7, -6);
          ctx.lineTo(9, 0);
          ctx.lineTo(7, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = !this.huntersReleased ? '#64748b' : (flashRed ? '#ef4444' : '#2563eb');
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(hx, hy, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        let nextLbl = '';
        if (this.huntersReleased && h.leg && this.data.stations[h.leg.to]) {
          nextLbl = `➔${this.data.stations[h.leg.to].label}`;
        }
        const decoyDstLbl = (decoyOn && this.decoyHub && this.data.stations[this.decoyHub])
          ? this.data.stations[this.decoyHub].label
          : '';
        const tag = this.huntersReleased
          ? (decoyDstLbl ? `🚔 ${h.name}(🎭${decoyDstLbl}へ誘導中)` : `🚔 ${h.name}${nextLbl}`)
          : `⏳ ${h.name}(待機)`;
        ctx.font = 'bold 11px sans-serif';
        const tw = ctx.measureText(tag).width + 10;
        const box = this._placeLabelBox(placedBoxes, hx, hy + 10, tw, 18);
        ctx.fillStyle = this.huntersReleased ? 'rgba(153, 27, 27, 0.95)' : 'rgba(51, 65, 85, 0.92)';
        ctx.strokeStyle = this.huntersReleased ? '#fecdd3' : '#cbd5e1';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(box.x, box.y, box.w, box.h, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, box.x + box.w * 0.5, box.y + box.h * 0.5);
      }

      ctx.restore();
    }

    // 🅰️ チェックポイント脱出 ⇄ 🅱️ 時間サバイバル 切り替え対応ステージ選択モーダル！
    openChasePickerModal() {
      const modal = document.getElementById('chaseModal');
      const body = document.getElementById('chaseModalBody');
      if (!modal || !body) return;
      modal.classList.remove('hidden');
      if (this.viewer && this.viewer.tour) {
        if (!this.stageTitle || this.finished) {
          this.viewer.tour.curLeg = null;
          this.viewer.tour.tripQueue = [];
        }
        this.viewer.tour.renderTransferBar();
      }

      const isCp = this.pickerTab === 'checkpoint';
      const sName = this.allSt && this.allSt.all[this.customStartIdx] ? this.allSt.all[this.customStartIdx][0] : '東京';

      const winRuleHtml = isCp
        ? '地図の旗マークの駅を通って<strong>ゴール駅に着けば勝ち</strong>！（赤い鬼マークに追いつかれると負け）'
        : 'ゴール駅なし！<strong>終了時刻まで赤い鬼マークに追いつかれず逃げ切れば勝ち</strong>！';

      let html = `
        <div class="howto-hero-box chase-theme">
          <div class="howto-goal-title">🎮 日本全国の列車を乗り継いで、追ってくる「鬼」から逃げ切る鬼ごっこゲーム！</div>
          <div class="howto-steps">
            <div><span class="howto-step-num">勝敗</span>${winRuleHtml}</div>
            <div><span class="howto-step-num">操作</span>駅に着くたびに出る<strong>『路線ボタン』を押して進む方向を選ぶだけ</strong>！（駅では発車するまで時計が止まります）</div>
            <div><span class="howto-step-num">コツ</span>普段は<strong>『🕵️鈍行（無料・鬼に居場所がバレない）』</strong>、迫られたら<strong>『🚄特急（超高速・居場所がバレる）』</strong>！</div>
          </div>
        </div>

        <div style="display:flex;gap:5px;margin:4px 0 2px;">
          <button id="tabChaseCp" class="app-mode-btn ${isCp ? 'active' : ''}" style="flex:1 1 0;min-width:0;padding:7px 4px;border:1px solid rgba(56,189,248,0.45);font-size:11px;">
            🅰️ 指定駅経由でゴール脱出
          </button>
          <button id="tabChaseSurv" class="app-mode-btn ${!isCp ? 'active' : ''}" style="flex:1 1 0;min-width:0;padding:7px 4px;border:1px solid rgba(251,191,36,0.45);font-size:11px;">
            🅱️ 制限時間まで逃げ切る
          </button>
        </div>

        <h4 style="font-size:13px;color:#fde047;margin:4px 0 2px;">🔰 ステージを1つ選んで鬼ごっこスタート！</h4>
        <div class="q-preset-list">
      `;

      const list = isCp ? CHECKPOINT_STAGES : SURVIVAL_STAGES;
      list.forEach((stg, idx) => {
        const isFirst = idx === 0;
        const subInfo = isCp
          ? `🚉 ${stg.startHub}発 ➔ 🚩 経由：${stg.checkpoints.join('・')} ➔ 🚁 ゴール：${stg.goalHub}（鬼${stg.hunters}部隊）`
          : `🚉 ${stg.startHub}発 ｜ ⏱️ 08:00〜${this.formatClock(8 * 60 + stg.durationMin)} まで逃げ切れば勝利（鬼${stg.hunters}部隊）`;
        html += `
          <div class="ht-card ${isFirst ? 'beginner-rec-card' : ''}">
            ${isFirst ? '<div><span class="beginner-rec-tag">🔰 はじめての人はまずコレ！</span></div>' : ''}
            <div class="ht-card-head">
              <strong>${stg.title}</strong>
              <span class="badge bg-sp-bus">${stg.diff}｜資金 ¥${stg.budget.toLocaleString()}</span>
            </div>
            <div style="font-size:12px;color:#fde047;font-weight:700;">${subInfo}</div>
            <p style="font-size:11.5px;color:#e2e8f0;line-height:1.45;">${stg.desc}</p>
            <div style="display:flex;justify-content:flex-end;">
              <button class="btn-dir-down ch-start-btn" data-cid="${stg.id}" style="background:linear-gradient(135deg,#e11d48,#be123c)!important;border-color:#fda4af!important;padding:8px 14px;font-size:13px;">
                ${isFirst ? '🎮 この初級ステージでゲーム開始 ▶' : '🚨 このステージでゲーム開始 ▶'}
              </button>
            </div>
          </div>
        `;
      });
      html += `
        </div>

        <details class="adv-collapse">
          <summary><span>🏡 自分の好きな駅・地元駅から逃走を始める（全5,314駅）</span><span>▼ 開く</span></summary>
          <div class="adv-collapse-body">
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
              <input type="search" id="chCustomSearch" class="ht-search-input" value="${sName}" placeholder="スタート駅を検索（例：尾道、新潟、鹿児島…）" />
              <button id="btnLaunchCustomChase" class="btn-dir-down" style="padding:8px 12px;font-size:12.5px;">
                🚨 ${sName}駅から${isCp ? '脱出戦' : 'サバイバル'}開始 ▶
              </button>
            </div>
            <div id="chCustomCandidates" class="ht-line-st-grid"></div>
          </div>
        </details>
      `;
      body.innerHTML = html;

      document.getElementById('tabChaseCp').addEventListener('click', () => {
        this.pickerTab = 'checkpoint';
        this.openChasePickerModal();
      });
      document.getElementById('tabChaseSurv').addEventListener('click', () => {
        this.pickerTab = 'survival';
        this.openChasePickerModal();
      });

      const normK = (str) => (str || '').trim().replace(/駅$/, '').replace(/餘/g, '余').replace(/萠/g, '萌').toLowerCase();
      const inp = document.getElementById('chCustomSearch');
      const box = document.getElementById('chCustomCandidates');
      const btnCustom = document.getElementById('btnLaunchCustomChase');
      inp.addEventListener('input', () => {
        const q = normK(inp.value);
        box.innerHTML = '';
        if (!q || !this.allSt) return;
        const hits = [];
        for (let i = 0; i < this.allSt.all.length && hits.length < 8; i++) {
          if (this.allSt.retired && this.allSt.retired.includes(i)) continue;
          if (normK(this.allSt.all[i][0]).includes(q)) hits.push(i);
        }
        if (hits.length > 0) {
          this.customStartIdx = hits[0];
          btnCustom.textContent = `🚨 ${this.allSt.all[hits[0]][0]}駅から${isCp ? '脱出戦' : 'サバイバル'}開始 ▶`;
        }
        for (const idx of hits) {
          const chip = document.createElement('button');
          chip.className = 'st-chip';
          chip.textContent = this.allSt.all[idx][0];
          chip.addEventListener('click', () => {
            this.customStartIdx = idx;
            inp.value = this.allSt.all[idx][0];
            box.innerHTML = '';
            btnCustom.textContent = `🚨 ${inp.value}駅から${isCp ? '脱出戦' : 'サバイバル'}開始 ▶`;
          });
          box.appendChild(chip);
        }
      });

      btnCustom.addEventListener('click', () => {
        this.startCustomChase(this.customStartIdx, this.pickerTab);
      });

      body.querySelectorAll('.ch-start-btn').forEach((btn) => {
        btn.addEventListener('click', () => this.startStageById(btn.dataset.cid));
      });
    }

    _renderReplayCanvas(canvas, ratio = 1.0, posterMeta = null) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const W = canvas.width;
      const H = canvas.height;
      const topPad = posterMeta ? 78 : 32;
      const botPad = posterMeta ? 64 : 26;
      const mapX = 14;
      const mapY = topPad;
      const mapW = W - 28;
      const mapH = Math.max(120, H - topPad - botPad);

      ctx.fillStyle = '#050b16';
      ctx.fillRect(0, 0, W, H);

      // マップ枠グラデーション背景
      const bgGrad = ctx.createLinearGradient(0, mapY, 0, mapY + mapH);
      bgGrad.addColorStop(0, '#091526');
      bgGrad.addColorStop(1, '#060e1a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(mapX, mapY, mapW, mapH);
      ctx.strokeStyle = 'rgba(56,189,248,0.28)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(mapX, mapY, mapW, mapH);

      const logs = this.historyLog.length > 0 ? this.historyLog : [{
        t: this.simMin,
        p: [this.lastKnownLat, this.lastKnownLon],
        sp: false,
        sea: false,
        h: this.hunters.map((x) => [x.lat, x.lon]),
        st: this.lastKnownHub,
      }];

      // 表示バウンディングボックス算出（プレイヤー軌跡＋鬼軌跡＋CP＋ゴール）
      let minLat = 90, maxLat = -90, minLon = 180, maxLon = -180;
      const expand = (la, lo) => {
        if (!Number.isFinite(la) || !Number.isFinite(lo)) return;
        if (la < minLat) minLat = la;
        if (la > maxLat) maxLat = la;
        if (lo < minLon) minLon = lo;
        if (lo > maxLon) maxLon = lo;
      };
      for (const item of logs) {
        expand(item.p[0], item.p[1]);
        for (const hp of (item.h || [])) expand(hp[0], hp[1]);
      }
      for (const cp of this.checkpoints) {
        if (this.data.stations[cp]) expand(this.data.stations[cp].lat, this.data.stations[cp].lon);
      }
      if (this.goalHub && this.data.stations[this.goalHub]) {
        expand(this.data.stations[this.goalHub].lat, this.data.stations[this.goalHub].lon);
      }
      if (minLat > maxLat) { minLat = 34.5; maxLat = 36.5; minLon = 138.5; maxLon = 140.5; }

      const midLat = (minLat + maxLat) * 0.5;
      const cosLat = Math.cos((midLat * Math.PI) / 180) || 0.8;
      const padLat = Math.max(0.22, (maxLat - minLat) * 0.18);
      const padLon = Math.max(0.26, (maxLon - minLon) * 0.18);
      minLat -= padLat; maxLat += padLat;
      minLon -= padLon; maxLon += padLon;

      const spanY = Math.max(0.3, maxLat - minLat);
      const spanX = Math.max(0.3, (maxLon - minLon) * cosLat);
      const scale = Math.min((mapW - 24) / spanX, (mapH - 24) / spanY);
      const cLon = (minLon + maxLon) * 0.5;
      const proj = (la, lo) => [
        mapX + mapW * 0.5 + (lo - cLon) * cosLat * scale,
        mapY + mapH * 0.5 - (la - midLat) * scale,
      ];

      ctx.save();
      ctx.beginPath();
      ctx.rect(mapX, mapY, mapW, mapH);
      ctx.clip();

      // 0. 国土地理院0.025度実測メッシュのバイリニア滑らか補間による高精細海岸線＆標高陰影マップ（瀬戸内等の局地戦ズームでもドット荒れゼロ！）
      const wv = this.viewer && this.viewer.windowView;
      if (wv && wv._ensureTopo && wv._ensureTopo() && wv.topoGrid && wv.topoSpec) {
        const cacheKey = `${mapW}x${mapH}:${minLat.toFixed(3)}:${maxLat.toFixed(3)}:${minLon.toFixed(3)}:${maxLon.toFixed(3)}`;
        if (!this._topoCache || this._topoCache.key !== cacheKey) {
          const bw = Math.max(240, Math.round(mapW * 0.75));
          const bh = Math.max(140, Math.round(mapH * 0.75));
          const offT = document.createElement('canvas');
          offT.width = bw;
          offT.height = bh;
          const tctx = offT.getContext('2d');
          const img = tctx.createImageData(bw, bh);
          const pxData = img.data;
          const sp = wv.topoSpec;
          const tg = wv.topoGrid;
          const gw = sp.w, gh = sp.h;

          const sampleCell = (r, c) => {
            if (r < 0 || r >= gh || c < 0 || c >= gw) return [0, 0];
            const code = tg[r * gw + c];
            if (code === 0) return [0, 0];
            if (code === 1) return [0.22, 0];
            const e = (code - 2) / 253;
            return [1, e];
          };

          for (let py = 0; py < bh; py++) {
            const sy = ((py + 0.5) / bh) * mapH;
            const la = midLat - (sy - mapH * 0.5) / scale;
            const rf = (sp.latTop - la) / sp.step - 0.5;
            const r0 = Math.floor(rf);
            const ty = rf - r0;
            for (let px = 0; px < bw; px++) {
              const sx = ((px + 0.5) / bw) * mapW;
              const lo = cLon + (sx - mapW * 0.5) / (cosLat * scale);
              const cf = (lo - sp.lonStart) / sp.step - 0.5;
              const c0 = Math.floor(cf);
              const tx = cf - c0;

              const a00 = sampleCell(r0, c0);
              const a10 = sampleCell(r0, c0 + 1);
              const a01 = sampleCell(r0 + 1, c0);
              const a11 = sampleCell(r0 + 1, c0 + 1);

              const land = (a00[0] * (1 - tx) + a10[0] * tx) * (1 - ty) + (a01[0] * (1 - tx) + a11[0] * tx) * ty;
              const elev = (a00[1] * (1 - tx) + a10[1] * tx) * (1 - ty) + (a01[1] * (1 - tx) + a11[1] * tx) * ty;
              const slope = (a11[1] - a00[1]) * 0.85;

              const idx = (py * bw + px) * 4;
              if (land < 0.42) {
                // 深海〜浅瀬の滑らかな海グラデーション
                const coastGlow = Math.max(0, (land - 0.16) / 0.26);
                pxData[idx] = Math.round(6 + coastGlow * 10);
                pxData[idx + 1] = Math.round(13 + coastGlow * 24);
                pxData[idx + 2] = Math.round(28 + coastGlow * 38);
                pxData[idx + 3] = 255;
              } else if (land < 0.54) {
                // くっきり滑らかな海岸線エッジ
                pxData[idx] = 36;
                pxData[idx + 1] = 74;
                pxData[idx + 2] = 108;
                pxData[idx + 3] = 255;
              } else {
                // 陸地＋標高段彩・陰影レリーフ
                const hVal = Math.min(1, elev * 1.45);
                const shade = Math.max(-0.18, Math.min(0.22, -slope));
                pxData[idx] = Math.max(14, Math.min(82, Math.round(20 + hVal * 38 + shade * 36)));
                pxData[idx + 1] = Math.max(24, Math.min(102, Math.round(33 + hVal * 44 + shade * 40)));
                pxData[idx + 2] = Math.max(38, Math.min(118, Math.round(50 + hVal * 30 + shade * 32)));
                pxData[idx + 3] = 255;
              }
            }
          }
          tctx.putImageData(img, 0, 0);
          this._topoCache = { key: cacheKey, canvas: offT };
        }
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this._topoCache.canvas, mapX, mapY, mapW, mapH);
      } else if (this.viewer && this.viewer.gridSpec && this.viewer.terrainNight) {
        const sp = this.viewer.gridSpec;
        const lonRight = sp.lonStart + sp.width * sp.lonStep;
        const latBottom = sp.latTop - sp.height * sp.latStep;
        const [tx0, ty0] = proj(sp.latTop, sp.lonStart);
        const [tx1, ty1] = proj(latBottom, lonRight);
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.viewer.terrainNight, tx0, ty0, tx1 - tx0, ty1 - ty0);
        ctx.restore();
      }

      // 1. 背景の1981年国鉄路線網（ln.paths 実座標ポリラインを淡く描画）
      ctx.strokeStyle = 'rgba(148,163,184,0.30)';
      ctx.lineWidth = posterMeta ? 1.15 : 0.95;
      ctx.beginPath();
      for (const ln of (this.data.lines || [])) {
        const b = ln.bbox;
        if (b && (b.maxLat < minLat - 0.5 || b.minLat > maxLat + 0.5 || b.maxLon < minLon - 0.5 || b.minLon > maxLon + 0.5)) continue;
        for (const poly of (ln.paths || [])) {
          if (!poly || poly.length < 2) continue;
          const [sx0, sy0] = proj(poly[0][0], poly[0][1]);
          ctx.moveTo(sx0, sy0);
          for (let k = 1; k < poly.length; k++) {
            const [sx, sy] = proj(poly[k][0], poly[k][1]);
            ctx.lineTo(sx, sy);
          }
        }
      }
      ctx.stroke();

      const maxIdxFloat = Math.max(0, Math.min(logs.length - 1, ratio * (logs.length - 1)));
      const maxIdx = Math.floor(maxIdxFloat);
      const frac = maxIdxFloat - maxIdx;
      const lerpPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

      // 2. 追跡班（鬼）の軌跡（赤破線）
      const hCount = (logs[0].h || []).length;
      for (let hi = 0; hi < hCount; hi++) {
        ctx.save();
        ctx.strokeStyle = hi === 0 ? 'rgba(251,113,133,0.88)' : 'rgba(244,63,94,0.74)';
        ctx.lineWidth = 2.1;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        let curHPt = null;
        for (let i = 0; i <= maxIdx; i++) {
          const hp = logs[i].h && logs[i].h[hi];
          if (!hp) continue;
          const [hx, hy] = proj(hp[0], hp[1]);
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
          curHPt = [hx, hy];
        }
        if (maxIdx + 1 < logs.length && logs[maxIdx].h[hi] && logs[maxIdx + 1].h[hi] && frac > 0) {
          const ip = lerpPt(logs[maxIdx].h[hi], logs[maxIdx + 1].h[hi], frac);
          curHPt = proj(ip[0], ip[1]);
          ctx.lineTo(curHPt[0], curHPt[1]);
        }
        ctx.stroke();
        ctx.restore();

        if (curHPt) {
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.arc(curHPt[0], curHPt[1], 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // 3. プレイヤーの逃走軌跡（隠密＝シアン発光／海上＝スカイブルー／特急位置バレ＝ゴールド）
      let curPPt = proj(logs[0].p[0], logs[0].p[1]);
      for (let i = 0; i < maxIdx; i++) {
        const a = proj(logs[i].p[0], logs[i].p[1]);
        const b = proj(logs[i + 1].p[0], logs[i + 1].p[1]);
        ctx.strokeStyle = logs[i + 1].sea ? '#38bdf8' : (logs[i + 1].sp ? '#fde047' : '#2dd4bf');
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
        curPPt = b;
      }
      if (maxIdx + 1 < logs.length && frac > 0) {
        const a = proj(logs[maxIdx].p[0], logs[maxIdx].p[1]);
        const ip = lerpPt(logs[maxIdx].p, logs[maxIdx + 1].p, frac);
        const b = proj(ip[0], ip[1]);
        ctx.strokeStyle = logs[maxIdx + 1].sea ? '#38bdf8' : (logs[maxIdx + 1].sp ? '#fde047' : '#2dd4bf');
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
        curPPt = b;
      }

      // 4. スタート・CP・脱出ゴール・最接近ニアミス地点ピン描画（2次元自動オフセット＆引き出し線でミニプレビューでも重なりゼロ！）
      const placedPins = [];
      const pinFont = posterMeta ? 'bold 11.5px sans-serif' : 'bold 10.5px sans-serif';
      const pinH = posterMeta ? 17 : 15.5;
      const pinPad = posterMeta ? 12 : 9;
      const offsets2D = [
        [0, -21], [0, 8], [-48, -22], [48, -22],
        [0, -40], [0, 27], [-56, 8], [56, 8],
        [-50, -40], [50, -40], [0, -58], [0, 45],
      ];
      const drawPin = (la, lo, label, bgCol, fgCol = '#0f172a') => {
        const [px, py] = proj(la, lo);
        ctx.font = pinFont;
        const tw = ctx.measureText(label).width + pinPad;
        const th = pinH;
        let bx = Math.max(mapX + 4, Math.min(mapX + mapW - tw - 4, px - tw * 0.5));
        let by = Math.max(mapY + 4, Math.min(mapY + mapH - th - 4, py - 21));
        for (const [ox, oy] of offsets2D) {
          const candX = Math.max(mapX + 4, Math.min(mapX + mapW - tw - 4, px - tw * 0.5 + ox));
          const candY = Math.max(mapY + 4, Math.min(mapY + mapH - th - 4, py + oy));
          const hit = placedPins.some((r) => !(candX + tw + 4 < r.x || candX > r.x + r.w + 4 || candY + th + 3 < r.y || candY > r.y + r.h + 3));
          if (!hit) {
            bx = candX;
            by = candY;
            break;
          }
        }
        placedPins.push({ x: bx, y: by, w: tw, h: th });

        const cxBox = bx + tw * 0.5;
        const cyBox = by + th * 0.5;
        if (Math.hypot(cxBox - px, cyBox - py) > 15) {
          ctx.save();
          ctx.strokeStyle = bgCol;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(cxBox, cyBox);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = bgCol;
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = bgCol;
        ctx.strokeStyle = 'rgba(15,23,42,0.85)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(bx, by, tw, th, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = fgCol;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cxBox, cyBox);
      };

      const sHub = this.lastConfig ? this.lastConfig.startHub : '';
      if (sHub && this.data.stations[sHub]) {
        drawPin(this.data.stations[sHub].lat, this.data.stations[sHub].lon, `🚉発:${this.data.stations[sHub].label}`, '#cbd5e1');
      }
      for (const cp of this.checkpoints) {
        if (this.data.stations[cp]) {
          const hit = this.collectedCPs.has(cp);
          drawPin(this.data.stations[cp].lat, this.data.stations[cp].lon, `🚩${this.data.stations[cp].label}`, hit ? '#34d399' : '#f59e0b');
        }
      }
      if (this.goalHub && this.data.stations[this.goalHub]) {
        drawPin(this.data.stations[this.goalHub].lat, this.data.stations[this.goalHub].lon, `🚁脱出:${this.data.stations[this.goalHub].label}`, '#065f46', '#fef08a');
      }
      if (this.closestCall && ratio >= 0.85) {
        drawPin(this.closestCall.lat, this.closestCall.lon, `⚡最接近${this.closestCall.km}km`, '#fb7185', '#ffffff');
      }

      // プレイヤー現在位置マーカー
      ctx.fillStyle = '#2dd4bf';
      ctx.beginPath();
      ctx.arc(curPPt[0], curPPt[1], 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();

      // 上部ヘッダー＆下部ステータス描画
      const curSnap = logs[Math.min(logs.length - 1, Math.round(maxIdxFloat))];
      if (posterMeta) {
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`🚨 1981年国鉄2万キロ逃走サバイバル｜${this.stageTitle}`, 16, 12);
        ctx.fillStyle = posterMeta.isClear ? '#6ee7b7' : '#fda4af';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(posterMeta.rankLabel, 16, 38);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('━━ 青:鈍行隠密 ／ ━━ 黄:特急突破 ／ ┈ ┈ 赤破線:追跡班AI軌跡', 16, 58);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13.5px sans-serif';
        ctx.fillText(posterMeta.statsLine1, 16, H - 48);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '12.5px sans-serif';
        ctx.fillText(posterMeta.statsLine2, 16, H - 25);
      } else {
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🎥 🕰️${this.formatClock(curSnap.t)}（${curSnap.st}）`, 16, 16);
        ctx.fillStyle = '#f1f5f9';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('━青:隠密 ━黄:特急 ╌赤:鬼', W - 16, 16);

        // 下部タイムライン進捗バー
        ctx.fillStyle = 'rgba(30,41,59,0.9)';
        ctx.fillRect(16, H - 15, W - 32, 6);
        ctx.fillStyle = '#2dd4bf';
        ctx.fillRect(16, H - 15, (W - 32) * Math.max(0.03, ratio), 6);
      }
    }

    _startTimelapseReplay() {
      if (this._replayRaf) {
        cancelAnimationFrame(this._replayRaf);
        this._replayRaf = null;
      }
      const canvas = document.getElementById('chaseReplayCanvas');
      if (!canvas) return;
      const durMs = 7500;
      const t0 = performance.now();
      this.viewer.audio.playClick();
      const step = (now) => {
        const c = document.getElementById('chaseReplayCanvas');
        if (!c) { this._replayRaf = null; return; }
        const r = Math.min(1.0, (now - t0) / durMs);
        this._renderReplayCanvas(c, r, null);
        if (r < 1.0) {
          this._replayRaf = requestAnimationFrame(step);
        } else {
          this._replayRaf = null;
        }
      };
      this._replayRaf = requestAnimationFrame(step);
    }

    _generateResultCardDataUrl(posterMeta) {
      const off = document.createElement('canvas');
      off.width = 760;
      off.height = 500;
      this._renderReplayCanvas(off, 1.0, posterMeta);
      return off.toDataURL('image/png');
    }

    openResultModal() {
      if (this._replayRaf) {
        cancelAnimationFrame(this._replayRaf);
        this._replayRaf = null;
      }
      // 決着時は背後の乗換バーを閉じて結果カードに集中させる
      if (this.viewer.tour) this.viewer.tour.renderTransferBar();

      const modal = document.getElementById('chaseModal');
      const body = document.getElementById('chaseModalBody');
      if (!modal || !body) return;
      modal.classList.remove('hidden');

      const survivedMin = Math.max(0, Math.round(this.simMin - this.startMin));
      const sh = Math.floor(survivedMin / 60);
      const sm = survivedMin % 60;

      const cc = this.closestCall;
      const closestHtml = cc
        ? `🔥 最接近ドラマ：<strong>${cc.timeStr} ${cc.st}駅付近</strong>で <strong>${cc.hunterName}まで残り ${cc.km} km</strong> の超ニアミス！`
        : `✨ 完璧な先読み：追跡班を一度も寄せ付けず完全逃走！`;
      const closestText = cc
        ? `最接近記録: ${cc.timeStr} ${cc.st}駅付近（${cc.hunterName}まで残り${cc.km}km）`
        : '最接近記録: 追跡班接近なし（完全隠密逃走！）';

      const bonusPart = this.bonusHideout > 0 ? ` ／ 🏔️秘境潜伏 <strong style="color:#34d399;">+¥${this.bonusHideout.toLocaleString()}</strong>` : '';
      const emPart = this.spentEmergency > 0 ? ` ／ ⚡緊急離脱 −¥${this.spentEmergency.toLocaleString()}` : '';
      const expenseHtml = `🎫運賃 −¥${Math.round(this.spentBaseFare).toLocaleString()} ／ 🚄特急 −¥${Math.round(this.spentSurcharge).toLocaleString()} ／ 🧭ナビ −¥${this.spentNav.toLocaleString()} ／ 🎭偽電報 −¥${this.spentDecoy.toLocaleString()}${bonusPart}${emPart}`;

      const replayBlockHtml = `
        <div class="chase-replay-wrap" style="margin:8px 0;">
          <canvas id="chaseReplayCanvas" width="640" height="310"></canvas>
          <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:6px;">
            <button id="btnPlayChaseReplay" class="btn-dir-up" style="padding:6px 11px;font-size:12px;">🎥 10秒チェイス軌跡リプレイ</button>
            <button id="btnSaveChaseCard" class="btn-dir-down" style="padding:6px 11px;font-size:12px;">📸 戦績リザルト画像を保存</button>
          </div>
        </div>
      `;

      const bindReplayButtons = (posterMeta) => {
        const c = document.getElementById('chaseReplayCanvas');
        if (c) this._renderReplayCanvas(c, 1.0, null);
        const btnPlay = document.getElementById('btnPlayChaseReplay');
        if (btnPlay) btnPlay.addEventListener('click', () => this._startTimelapseReplay());
        const btnSave = document.getElementById('btnSaveChaseCard');
        if (btnSave) {
          btnSave.addEventListener('click', () => {
            const off = document.createElement('canvas');
            off.width = 760;
            off.height = 500;
            this._renderReplayCanvas(off, 1.0, posterMeta);
            const fname = `jnr1981_chase_${this.formatClock(this.simMin).replace(':', '')}.png`;
            const triggerDl = (href, revoke) => {
              const a = document.createElement('a');
              a.href = href;
              a.download = fname;
              document.body.appendChild(a);
              a.click();
              a.remove();
              if (revoke) setTimeout(() => URL.revokeObjectURL(href), 2000);
            };
            if (off.toBlob) {
              off.toBlob((blob) => {
                if (blob) triggerDl(URL.createObjectURL(blob), true);
                else triggerDl(off.toDataURL('image/png'), false);
              }, 'image/png');
            } else {
              triggerDl(off.toDataURL('image/png'), false);
            }
            this.viewer.audio.playShutter();
            if (this.viewer.tour) this.viewer.tour.pushToast(`📸 戦績画像（${fname}）を保存しました！`, 'gold');
          });
        }
      };

      if (this.outcome !== 'clear') {
        const canEmergency = this.outcome === 'caught' && this.money >= 1500 && this.emergencyUsed === 0;
        const title = this.outcome === 'caught'
          ? '🚔 確保！！追跡班に駅で包囲されました…！'
          : '💸 逃走資金が完全に尽き、改札を出られなくなりました…！';
        body.innerHTML = `
          <div class="ht-card" style="border-color:#fb7185;background:rgba(127,29,29,0.45);text-align:center;padding:13px;">
            <h3 style="color:#fecdd3;font-size:16.5px;margin-bottom:5px;">${title}</h3>
            <div style="font-size:12px;color:#f8fafc;line-height:1.6;margin-bottom:6px;">
              逃走時間：<strong>${sh}時間${sm}分</strong>（時刻 ${this.formatClock(this.simMin)}）｜ 逃走距離：<strong>${this.traveledKm.toFixed(1)} km</strong>
              ${this.ruleType === 'checkpoint' ? ` ｜ CP突破：<strong>${this.collectedCPs.size}/${this.checkpoints.length}駅</strong>` : ''}<br/>
              <span style="color:#fde047;">${closestHtml}</span><br/>
              <span style="font-size:11px;color:#cbd5e1;">${expenseHtml}</span>
            </div>
            ${replayBlockHtml}
            <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:6px;">
              ${canEmergency ? `
                <button id="btnChaseEmergency" class="btn-dir-down" style="padding:9px 13px;font-size:12.5px;">
                  ⚡ 1回限定！跨線橋ダッシュ＆裏口タクシーで緊急離脱（−¥1,500）
                </button>
              ` : ''}
              <button id="btnChaseRetrySame" class="btn-dir-down" style="background:linear-gradient(135deg,#e11d48,#be123c)!important;padding:9px 13px;font-size:13px;">
                🔥 もう1回同じステージに挑む！
              </button>
              <button id="btnChasePickOther" class="btn-dir-up" style="padding:9px 13px;font-size:13px;">
                📋 別ルール・ステージを選ぶ
              </button>
            </div>
          </div>
        `;
        bindReplayButtons({
          isClear: false,
          rankLabel: title,
          statsLine1: `🕰️ 逃走 ${sh}時間${sm}分（${this.formatClock(this.simMin)}） ｜ 🛤️ 距離 ${this.traveledKm.toFixed(1)}km ｜ 💰 残金 ¥${this.money.toLocaleString()}`,
          statsLine2: closestText,
        });

        const emBtn = document.getElementById('btnChaseEmergency');
        if (emBtn) {
          emBtn.addEventListener('click', () => {
            if (this._replayRaf) { cancelAnimationFrame(this._replayRaf); this._replayRaf = null; }
            this.emergencyUsed++;
            this.spentEmergency += 1500;
            this._recalcMoney();
            this.finished = false;
            this.outcome = '';
            // 追跡班を30分間足止め混乱させ、駅停車中は時間停止で作戦立て直し可能！
            this.releaseMin = this.simMin + 30;
            this.huntersReleased = false;
            this.transferGraceSec = 25.0;
            this.idleAtHubMin = 0;
            const dFrame = document.getElementById('chaseDangerFrame');
            if (dFrame) dFrame.classList.add('hidden');
            modal.classList.add('hidden');
            if (this.viewer.tour) {
              const tour = this.viewer.tour;
              const hSt = this.data.stations[tour.currentStation];
              tour.curLeg = null;
              tour.tripQueue = [];
              if (hSt) {
                tour.playerLat = hSt.lat;
                tour.playerLon = hSt.lon;
                tour.currentSubStation = { idx: -1, name: hSt.label, prevName: '', nextName: '' };
              }
            }
            if (this.viewer.windowView) {
              this.viewer.windowView.setCarriage('kiha', true);
              if (this.viewer.windowView.resetTransientState) this.viewer.windowView.resetTransientState();
            }
            if (this.viewer.tour) {
              this.viewer.tour.renderTransferBar();
              const stName = this.data.stations[this.viewer.tour.currentStation]
                ? this.data.stations[this.viewer.tour.currentStation].label
                : this.viewer.tour.currentStation;
              this.viewer.tour.pushToast(`⚡ 緊急タクシー離脱で『${stName}駅』へ退避！鬼が30分間見失っている隙に別路線へ発車せよ！`, 'gold');
            }
            this.refreshHud();
          });
        }
        document.getElementById('btnChaseRetrySame').addEventListener('click', () => {
          if (this._replayRaf) { cancelAnimationFrame(this._replayRaf); this._replayRaf = null; }
          if (this.lastConfig) this._launchChase(this.lastConfig);
          else this.openChasePickerModal();
        });
        document.getElementById('btnChasePickOther').addEventListener('click', () => {
          if (this._replayRaf) { cancelAnimationFrame(this._replayRaf); this._replayRaf = null; }
          this.openChasePickerModal();
        });
        return;
      }

      // 逃走成功クリア！
      const rank = (this.emergencyUsed === 0 && this.money >= this.initialBudget * 0.25)
        ? '🏆 Sランク：神出鬼没の鉄道イリュージョニスト！！'
        : (this.emergencyUsed === 0 ? '🥇 Aランク：見事な完全逃走クリア！' : '🥈 Bランク：執念のギリギリ生還！');

      body.innerHTML = `
        <div class="ht-card" style="border-color:#fde047;background:rgba(6,78,59,0.88);color:#f8fafc;padding:13px;">
          <div style="text-align:center;margin-bottom:6px;">
            <span class="badge bg-sp-third" style="font-size:12px;">🚁 ESCAPE SUCCESS!! 完全逃走達成！</span>
            <h3 style="color:#fef08a;font-size:17.5px;margin:5px 0 2px;">${this.stageTitle}</h3>
            <div style="font-size:14px;font-weight:800;color:#a7f3d0;margin-top:3px;">${rank}</div>
          </div>
          <div style="background:rgba(15,23,42,0.92);color:#f8fafc;border-radius:8px;padding:9px 11px;font-size:12px;line-height:1.68;">
            <div>🕰️ 逃げ切り時刻：<strong>${this.formatClock(this.simMin)}</strong>（総逃走時間 ${sh}時間${sm}分） ｜ 🛤️ 総逃走距離：<strong>${this.traveledKm.toFixed(1)} km</strong></div>
            <div>💰 残った逃走資金：<strong style="color:#34d399;">¥${this.money.toLocaleString()}</strong> ｜ <span style="color:#fde047;">${closestHtml}</span></div>
            <div style="font-size:11.2px;color:#cbd5e1;">${expenseHtml}</div>
          </div>
          ${replayBlockHtml}
          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px;">
            <button id="btnChaseClearRetry" class="btn-dir-down" style="background:linear-gradient(135deg,#e11d48,#be123c)!important;padding:8px 13px;font-size:12.5px;">
              🔥 同じ舞台でもう1回記録更新！
            </button>
            <button id="btnChaseNextStage" class="btn-dir-up" style="padding:8px 13px;font-size:12.5px;">
              📋 別ルール・次の逃走ステージへ ▶
            </button>
          </div>
        </div>
      `;
      bindReplayButtons({
        isClear: true,
        rankLabel: `🚁 ESCAPE SUCCESS!! ${rank}`,
        statsLine1: `🕰️ 逃げ切り ${this.formatClock(this.simMin)}（${sh}時間${sm}分） ｜ 🛤️ 距離 ${this.traveledKm.toFixed(1)}km ｜ 💰 残金 ¥${this.money.toLocaleString()}`,
        statsLine2: closestText,
      });

      document.getElementById('btnChaseClearRetry').addEventListener('click', () => {
        if (this._replayRaf) { cancelAnimationFrame(this._replayRaf); this._replayRaf = null; }
        if (this.lastConfig) this._launchChase(this.lastConfig);
        else this.openChasePickerModal();
      });
      document.getElementById('btnChaseNextStage').addEventListener('click', () => {
        if (this._replayRaf) { cancelAnimationFrame(this._replayRaf); this._replayRaf = null; }
        this.openChasePickerModal();
      });
    }
  }

  window.ChaseModeController = ChaseModeController;
})();
