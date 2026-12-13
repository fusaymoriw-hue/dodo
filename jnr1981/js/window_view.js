// 『昭和56年・国鉄ボックス席リアルタイム車窓エンジン＆フィルム写真帖』
// 日本地図上の現在座標(lat, lon)・海陸グリッド・標高・緯度・連絡船判定と100%連動して車窓風景とジョイント音を生成
(function () {
  'use strict';

  // 実在の名峰ランドマーク座標（車窓遠景に距離・方角に応じて出現！東京・上野など遠距離での誤出現を防ぐ実測半径）
  const SCENIC_PEAKS = [
    { name: '富士山', lat: 35.36, lon: 138.73, radius: 0.56, snow: true, shape: 'fuji', smoke: false },
    { name: '桜島', lat: 31.58, lon: 130.66, radius: 0.36, snow: false, shape: 'sakurajima', smoke: true },
    { name: '開聞岳（薩摩富士）', lat: 31.18, lon: 130.53, radius: 0.32, snow: false, shape: 'fuji', smoke: false },
    { name: '羊蹄山（蝦夷富士）', lat: 42.83, lon: 140.81, radius: 0.44, snow: true, shape: 'fuji', smoke: false },
    { name: '利尻富士', lat: 45.18, lon: 141.24, radius: 0.52, snow: true, shape: 'fuji', smoke: false },
    { name: '鳥海山', lat: 39.10, lon: 140.05, radius: 0.46, snow: true, shape: 'fuji', smoke: false },
    { name: '岩手山', lat: 39.85, lon: 141.00, radius: 0.44, snow: true, shape: 'mountain', smoke: false },
    { name: '大山（伯耆富士）', lat: 35.37, lon: 133.54, radius: 0.42, snow: true, shape: 'fuji', smoke: false },
    { name: '阿蘇五岳', lat: 32.88, lon: 131.10, radius: 0.42, snow: false, shape: 'aso', smoke: true },
    { name: '北アルプス連峰', lat: 36.45, lon: 137.70, radius: 0.58, snow: true, shape: 'alps', smoke: false },
  ];

  // 大都市ネオン・ビル群エリア
  const URBAN_CENTERS = [
    { lat: 35.68, lon: 139.75, r: 0.34 }, // 東京・横浜
    { lat: 35.17, lon: 136.90, r: 0.22 }, // 名古屋
    { lat: 34.70, lon: 135.50, r: 0.28 }, // 京阪神
    { lat: 34.40, lon: 132.47, r: 0.16 }, // 広島
    { lat: 33.59, lon: 130.42, r: 0.20 }, // 博多・北九州
    { lat: 43.07, lon: 141.35, r: 0.18 }, // 札幌
    { lat: 38.26, lon: 140.88, r: 0.15 }, // 仙台
  ];

  // 選べる5種類の1981年（昭和56年）国鉄車両スペック＆車内インテリア定義
  const CARRIAGE_SPECS = {
    shinkansen_0: {
      id: 'shinkansen_0',
      name: '0系 東海道・山陽新幹線（団子鼻16両）',
      shortTag: '🚅 0系新幹線',
      speedMult: 2.35,
      frameTop: '#cbd5e1',
      frameSide: '#e2e8f0',
      sash: '#94a3b8',
      seat: '#1d4ed8',
      table: '#f1f5f9',
      drink: '🍛 8号車食堂車カレー＆珈琲',
      desc: '最高210km/h！丸みのある広幅連続窓と青×金モケットの転換クロスシートを備えた夢の超特急0系16両編成。',
    },
    kiha: {
      id: 'kiha',
      name: 'キハ40形 気動車ボックス席',
      shortTag: '🚃 キハ40気動車',
      speedMult: 1.0,
      wall: '#334155',
      sash: '#94a3b8',
      seat: '#1e3a8a',
      table: '#78350f',
      drink: '🍵 ポリ茶瓶',
      desc: 'タラコ色のローカル気動車。紺色モケットの4人掛けボックス席と四角いポリ茶瓶が旅情を誘います。',
    },
    shonan: {
      id: 'shonan',
      name: '115系 湘南色・近郊電車',
      shortTag: '🍊 115系湘南色',
      speedMult: 1.18,
      wall: '#4d6b58',
      sash: '#cbd5e1',
      seat: '#1d4ed8',
      table: '#57534e',
      drink: '🍾 瓶ラムネ＆みかん',
      desc: '懐かしい淡緑色（アッシュグリーン）の車内壁と二段窓、窓枠下の「瓶ジュース栓抜き」を備えた近郊電車！',
    },
    limited: {
      id: 'limited',
      name: '485系・183系 国鉄L特急',
      shortTag: '🚄 485系L特急',
      speedMult: 1.55,
      wall: '#44403c',
      sash: '#e7e5e4',
      seat: '#881337',
      table: '#f5f5f4',
      drink: '☕ ホットコーヒー',
      desc: '横長ワイド固定窓と横型ブラインド、エンジ色リクライニングシートで快走する花形L特急！',
    },
    bluetrain: {
      id: 'bluetrain',
      name: '24系25形 ブルートレイン寝台',
      shortTag: '🌙 24系ブルトレ',
      speedMult: 1.38,
      wall: '#172554',
      sash: '#94a3b8',
      seat: '#1e3a8a',
      table: '#451a03',
      drink: '🥃 珈琲＆懐中時計',
      desc: 'プリーツカーテンと上段寝台ハシゴを備え、機関車牽引ならではの静かなジョイント音が響く寝台特急！',
    },
    retro: {
      id: 'retro',
      name: 'マイテ・旧型客車 展望車',
      shortTag: '👑 旧型展望客車',
      speedMult: 0.92,
      wall: '#3b1806',
      sash: '#92400e',
      seat: '#7f1d1d',
      table: '#451a03',
      drink: '🫖 セイロン紅茶',
      desc: '重厚なニス塗りチーク材の3連窓枠と真鍮ブラケット灯、深紅のビロード席を備えたレトロ客車！',
    },
  };

  // 鉄道知識ゼロでも1タップで絶景区間へワープ乗車できるプリセットツアー
  const SCENIC_PRESETS = [
    { id: 'shinkansen_fuji', car: 'shinkansen_0', label: '🚅 0系ひかり・新丹那と富士山', from: '熱海', via: '三島', to: '静岡', sky: 'day', desc: '最高210km/h！新丹那トンネルを抜けて右窓（下り）に大迫力の富士山が広がる夢の超特急' },
    { id: 'gonou', car: 'kiha', label: '🌅 五能線・日本海の夕陽', from: '東能代', to: '五所川原', sky: 'sunset', desc: '白神山地と日本海の波打ち際ギリギリを走る絶景ローカル線' },
    { id: 'fuji', car: 'shonan', label: '🗻 東海道・富士山の車窓', from: '小田原', to: '静岡', sky: 'day', desc: '車窓いっぱいに雪化粧の富士山が迫る東海道本線の黄金区間' },
    { id: 'haboro', car: 'kiha', label: '❄️ 消えた羽幌線・北の海と雪原', from: '留萠', to: '幌延', sky: 'day', desc: '1987年に消えた日本海オロロンライン141kmと利尻富士の車窓' },
    { id: 'seikan', car: 'kiha', label: '⛴️ 青函連絡船・津軽海峡デッキ', from: '青森', to: '函館', sky: 'sunset', desc: 'ドラの音とともに青森を出港し津軽海峡を渡る連絡船デッキ旅' },
    { id: 'satsuma', car: 'kiha', label: '🌋 桜島と大隅・最南端枕崎', from: '志布志', via: '古江_鹿屋', to: '枕崎', sky: 'day', desc: '今は亡き大隅線で桜島を望み、開聞岳を回って最南端・枕崎へ' },
    { id: 'bluetrain', car: 'bluetrain', label: '🌌 夜汽車ブルートレイン紀行', from: '京都', to: '下関', sky: 'night', desc: '減光された車内から星空と遠くの街明かりを眺める寝台特急の夜' },
  ];

  const ALBUM_SAVE_KEY = 'jnr1981_photo_album_v1';

  class TrainWindowView {
    constructor(viewer) {
      this.viewer = viewer;
      this.data = window.JNR_1981_DATA;
      this.canvas = document.getElementById('windowCanvas');
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;

      this.visible = false;
      this.expanded = false;
      this.carriage = 'kiha'; // 'kiha' | 'shonan' | 'limited' | 'bluetrain' | 'retro'
      this.windowSide = 'auto'; // 'auto' | 'left' | 'right'
      this.resolvedSide = 'left';
      this.sideEvalTimer = 0;
      this.skyMode = 'auto'; // 'auto' | 'day' | 'sunset' | 'night'
      this.autoSkyClock = 0;

      // 地形サンプル用キャッシュ（viewer初期化後＆GSI実測標高メッシュ）
      this.rawGrid = null;
      this.gridSpec = null;
      this.topoGrid = null;
      this.topoSpec = null;
      this.topoLakes = [];
      this.topoRivers = [];
      this.activeRiverName = '';
      this.activeTunnelName = '';

      // スクロール位相＆イベント状態
      this.scrollDist = 0;
      this.inTunnel = false;
      this.tunnelTimer = 0;
      this.onBridge = false;
      this.bridgeTimer = 0;
      this.crossingX = -999; // 踏切通過X位置
      this.stationSign = null; // { label, prev, next, x, phase, dwell }
      this.signQueue = [];
      this.lastStationKey = null;
      this.flashAlpha = 0;

      // ジョイント音（「ガタン・ゴトン…」）リズムタイマー
      this.jointAccum = 0;
      this.jointStep = 0;

      // 鑑賞モードで特定の列車に「同乗」している場合の参照
      this.ridingTrain = null;

      // アルバム保存データ
      this.photos = [];
      this._loadAlbum();
    }

    _ensureTopo() {
      if (this.topoGrid) return true;
      const src = window.JNR_1981_TOPO;
      if (!src || !src.rle || !src.spec) return false;
      const sp = src.spec;
      this.topoSpec = sp;
      this.topoLakes = src.lakes || [];
      this.topoRivers = src.rivers || [];
      const total = sp.w * sp.h;
      const out = new Uint8Array(total);
      let idx = 0;
      const parts = src.rle.split(',');
      for (let i = 0; i < parts.length; i++) {
        const tk = parts[i];
        if (!tk) continue;
        const colon = tk.indexOf(':');
        if (colon < 0) {
          if (idx < total) out[idx++] = parseInt(tk, 10);
        } else {
          const v = parseInt(tk.slice(0, colon), 10);
          const len = parseInt(tk.slice(colon + 1), 16);
          for (let k = 0; k < len && idx < total; k++) out[idx++] = v;
        }
      }
      this.topoGrid = out;
      return true;
    }

    // 国土地理院オフライン標高メッシュから任意の(lat, lon)の海(0)・湖(1)・実測標高mを取得
    _sampleTopo(lat, lon) {
      if (!this._ensureTopo()) return { code: 2, elevM: 40 };
      const sp = this.topoSpec;
      const r = Math.floor((sp.latTop - lat) / sp.step);
      const c = Math.floor((lon - sp.lonStart) / sp.step);
      if (r < 0 || r >= sp.h || c < 0 || c >= sp.w) return { code: 0, elevM: 0 };
      const code = this.topoGrid[r * sp.w + c];
      if (code === 0) return { code: 0, elevM: 0 };
      if (code === 1) return { code: 1, elevM: 0 };
      const norm = (code - 2) / 253;
      return { code, elevM: norm * norm * 3800 };
    }

    setWindowSide(side) {
      if (!['auto', 'left', 'right'].includes(side)) return;
      this.windowSide = side;
      this.sideEvalTimer = 0;
      const sel = document.getElementById('selWindowSide');
      if (sel && sel.value !== side) sel.value = side;
      this.viewer.audio.playClick();
      if (this.viewer.tour) {
        const msg = side === 'left'
          ? '👈 進行方向・左側の窓席へ移りました！（上り・下りで海側／山側が実際に入れ替わります）'
          : (side === 'right'
            ? '👉 進行方向・右側の窓席へ移りました！（反対側の景色が見えます）'
            : '🪟 窓向きを『自動（海・湖・名峰が見える側）』に設定しました！');
        this.viewer.tour.pushToast(msg, 'info');
      }
    }

    attachGrid(rawGrid, gridSpec) {
      this.rawGrid = rawGrid;
      this.gridSpec = gridSpec;
    }

    _loadAlbum() {
      try {
        const s = localStorage.getItem(ALBUM_SAVE_KEY);
        if (s) this.photos = JSON.parse(s) || [];
      } catch (_e) {
        this.photos = [];
      }
    }

    _saveAlbum() {
      try {
        localStorage.setItem(ALBUM_SAVE_KEY, JSON.stringify(this.photos.slice(0, 12)));
      } catch (_e) {
        // ignore quota errors
      }
    }

    resize() {
      if (!this.canvas || !this.visible) return;
      const wrap = this.canvas.parentElement || document.getElementById('windowStage');
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = Math.max(220, rect.width);
      this.h = Math.max(58, rect.height);
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
      this.dpr = dpr;
    }

    setVisible(flag) {
      this.visible = flag;
      const stage = document.getElementById('windowStage');
      const btnToggle = document.getElementById('btnToggleWindow');
      if (stage) stage.classList.toggle('hidden', !flag);
      if (btnToggle) btnToggle.classList.toggle('active', flag);
      this.viewer._resizeCanvas();
      this.resize();
    }

    toggleExpand() {
      this.expanded = !this.expanded;
      const stage = document.getElementById('windowStage');
      if (stage) stage.classList.toggle('expanded', this.expanded);
      const btn = document.getElementById('btnExpandWindow');
      if (btn) btn.textContent = this.expanded ? '➖窓小' : '➕窓大';
      this.viewer._resizeCanvas();
      this.resize();
    }

    cycleSkyMode() {
      const order = ['auto', 'day', 'sunset', 'night'];
      const idx = (order.indexOf(this.skyMode) + 1) % order.length;
      this.skyMode = order[idx];
      const labels = {
        auto: '🌤️自動',
        day: '☀️昼',
        sunset: '🌇夕暮',
        night: '🌌夜',
      };
      const btn = document.getElementById('btnSkyMode');
      if (btn) btn.textContent = labels[this.skyMode];
      this.viewer.audio.playClick();
    }

    getCarriageSpec() {
      return CARRIAGE_SPECS[this.carriage] || CARRIAGE_SPECS.kiha;
    }

    getSpeedMultiplier() {
      return this.getCarriageSpec().speedMult;
    }

    showImmediateStationSign(label, prev = '', next = '') {
      this.signQueue = [];
      this.stationSign = {
        label,
        prev,
        next,
        x: Math.max(20, (this.w || 390) * 0.5 - 80),
        dwell: 3.5,
      };
    }

    setCarriage(carId, silent = false) {
      if (!CARRIAGE_SPECS[carId]) return;
      this.carriage = carId;
      const sel = document.getElementById('selCarriage');
      if (sel && sel.value !== carId) sel.value = carId;
      document.querySelectorAll('#chaseCarQuickBar [data-car]').forEach((b) => {
        b.classList.toggle('active', b.dataset.car === carId);
      });

      const inChase = !!(this.viewer && this.viewer.appMode === 'chase');

      if (!silent) {
        const sp = CARRIAGE_SPECS[carId];
        if (carId === 'shinkansen_0' || carId === 'limited' || carId === 'bluetrain') this.viewer.audio.playLimitedChime();
        else if (carId === 'retro') this.viewer.audio.playFerryHorn();
        else this.viewer.audio.playLocalChime();

        if (this.viewer.tour) {
          if (inChase) {
            const isStealthCar = (carId === 'kiha' || carId === 'shonan');
            if (isStealthCar) {
              this.viewer.tour.pushToast(`🕵️ ${sp.name}に乗換！追加¥0＆隠密ステルス発動（鬼からロスト）`, 'complete');
            } else {
              this.viewer.tour.pushToast(`📡 警告：${sp.name}は高速ですが走行中は鬼に現在地がリアルタイム通報されます！`, 'ekiben');
            }
            if (this.viewer.chase && this.viewer.chase.onCarriageSwitched) {
              this.viewer.chase.onCarriageSwitched(carId);
            }
          } else {
            this.viewer.tour.pushToast(`🚃 乗車車両を『${sp.name}』に切り替えました！（${sp.desc}）`, 'info');
          }
        }
      }
      if (this.viewer.chase && this.viewer.chase.active) {
        this.viewer.chase.refreshHud();
      }
      if (this.viewer.tour && this.viewer.tour.renderTransferBar) {
        this.viewer.tour.renderTransferBar();
      }
    }

    resetTransientState() {
      this.stationSign = null;
      this.signQueue = [];
      this.lastStationKey = null;
      this.onBridge = false;
      this.activeRiverName = '';
      this.bridgeTimer = 0;
      this.inTunnel = false;
      this.activeTunnelName = '';
      this.tunnelTimer = 0;
      this.crossingX = -999;
      this._winBadge = null;
      this.lastSpotTag = '';
    }

    _fmtStName(nm) {
      return nm ? String(nm).replace(/([一-龠々])ケ([一-龠々])/g, '$1ヶ$2') : '';
    }

    // 鑑賞モードの20名列車へ直接乗り込んで車窓を開く！
    boardFamousTrain(tr) {
      if (!tr) return;
      this.resetTransientState();
      this.ridingTrain = tr;
      if (tr.type === 'bluetrain') {
        this.setCarriage('bluetrain', true);
        this.skyMode = 'night';
      } else if (tr.type === 'shinkansen') {
        this.setCarriage('shinkansen_0', true);
        this.skyMode = 'day';
      } else if (tr.type === 'ltd') {
        this.setCarriage('limited', true);
        this.skyMode = 'day';
      } else if (tr.type === 'exp') {
        this.setCarriage('shonan', true);
        this.skyMode = 'sunset';
      } else {
        this.setCarriage('kiha', true);
      }
      const labels = { auto: '🌤️自動', day: '☀️昼', sunset: '🌇夕暮', night: '🌌夜' };
      const btn = document.getElementById('btnSkyMode');
      if (btn) btn.textContent = labels[this.skyMode];
      this.setVisible(true);
    }

    startScenicPreset(presetId) {
      const p = SCENIC_PRESETS.find((x) => x.id === presetId);
      if (!p) return;
      if (p.car) this.setCarriage(p.car, true);
      this.skyMode = p.sky;
      const labels = { auto: '🌤️自動', day: '☀️昼', sunset: '🌇夕暮', night: '🌌夜' };
      const btn = document.getElementById('btnSkyMode');
      if (btn) btn.textContent = labels[this.skyMode];

      // 鑑賞モード等で一時停止(⏸)していた場合も自動でゆったり走行(1x)を再開！
      if (this.viewer.trainSpeed <= 0 && this.viewer.setTrainSpeed) {
        this.viewer.setTrainSpeed(1);
      }

      // 乗りつぶしモードに切り替えて該当区間の起点へワープ後、終点へゆったり乗車！
      if (this.viewer.appMode !== 'tour') {
        document.getElementById('btnModeTour').click();
      }
      this.setVisible(true);
      this.resetTransientState();

      const tour = this.viewer.tour;
      if (tour) {
        tour.autoTour = false;
        tour.tripQueue = [];
        tour.curLeg = null;
        tour.currentStation = p.from;
        tour.visitedStations.add(p.from);
        const st = this.data.stations[p.from];
        tour.playerLat = st.lat;
        tour.playerLon = st.lon;
        tour.currentSubStation = { idx: -1, name: st.label, prevName: '', nextName: '' };
        this.viewer.flyTo(st.lat, st.lon, 118);
        if (p.via) {
          const c1 = tour.findStationChain(p.from, p.via);
          const c2 = tour.findStationChain(p.via, p.to);
          tour._enqueueStationChain(c1.concat(c2.slice(1)), true);
          tour.viewer.audio.playLocalChime();
        } else {
          tour.embarkToStation(p.to);
        }
        tour.refreshUI();
        tour.pushToast(`🪟 絶景車窓『${p.label}』へ出発進行！（${p.desc}）`, 'gold');
      }
    }

    // 現在の車窓ターゲット座標・移動速度・路線種別・全5,327駅中の直近駅を取得
    _getCurrentState() {
      const carSpec = this.getCarriageSpec();
      const tour = this.viewer.tour;
      if (this.viewer.appMode === 'live' && this.viewer.liveRail && this.viewer.liveRail.active) { return this.viewer.liveRail.getWindowViewState(); }
      const isPlayMode = this.viewer.appMode !== 'viewer';
      if (isPlayMode && tour) {
        const hasLegs = !!(tour.curLeg || tour.tripQueue.length > 0);
        const rawSpd = this.viewer.trainSpeed;
        const isMoving = hasLegs && rawSpd > 0;
        const fromSt = tour.curLeg ? tour.curLeg.from : tour.currentStation;
        const toSt = tour.curLeg ? tour.curLeg.to : tour.currentStation;
        const isFerry = this._isFerryPair(fromSt, toSt);
        const effSpd = isMoving ? rawSpd * carSpec.speedMult : 0;
        let latestEkiben = null;
        const ebSource = (this.viewer.appMode === 'quest' && this.viewer.quest && this.viewer.quest.boughtEkibenIds.size > 0)
          ? this.viewer.quest.boughtEkibenIds
          : ((this.viewer.appMode === 'tour') ? tour.gotEkiben : null);
        if (ebSource && ebSource.size > 0 && window.JNR_EKIBEN_REF) {
          const arr = Array.from(ebSource);
          const lastId = arr[arr.length - 1];
          latestEkiben = window.JNR_EKIBEN_REF.find((e) => e.id === lastId) || null;
        }
        const sub = tour.currentSubStation || { name: this.data.stations[tour.currentStation].label, prevName: '', nextName: '' };
        const stSeqText = sub.nextName ? `${sub.name} ➔ ${sub.nextName}` : `${sub.name}駅`;
        return {
          lat: tour.playerLat,
          lon: tour.playerLon,
          angle: tour.playerAngle || 0,
          moving: isMoving,
          speed: effSpd,
          isFerry,
          curStationKey: tour.currentStation,
          subStationName: sub.name,
          prevStationName: sub.prevName || '',
          nextStationName: sub.nextName || '',
          title: isFerry
            ? `⛴️ 国鉄連絡船（${this.data.stations[fromSt].label} ➔ ${this.data.stations[toSt].label}）`
            : (isMoving
              ? `${carSpec.shortTag}｜『${stSeqText}』走行中`
              : `${carSpec.shortTag}｜🚉 ${sub.name}駅 停車中`),
          ekiben: latestEkiben,
        };
      }

      // 鑑賞モード中：選択中の名列車、または先頭の寝台特急『富士』の車窓を表示
      const tr = this.viewer.selectedTrain || this.ridingTrain || this.data.trains[0];
      const moving = this.viewer.showTrains && this.viewer.trainSpeed > 0;
      const nearInfo = this._findNearestAllStation(tr.curLat, tr.curLon, tr.dir || 1);
      return {
        lat: tr.curLat,
        lon: tr.curLon,
        angle: tr.curAngle || 0,
        moving,
        speed: moving ? this.viewer.trainSpeed * tr.speed * carSpec.speedMult : 0,
        isFerry: tr.type === 'ferry',
        curStationKey: nearInfo.hubKey,
        subStationName: nearInfo.name,
        prevStationName: nearInfo.prevName,
        nextStationName: nearInfo.nextName,
        title: `${tr.type === 'ferry' ? '⛴️' : carSpec.shortTag}｜${tr.name}（${nearInfo.name}付近）`,
        ekiben: null,
      };
    }

    _isFerryPair(a, b) {
      if (!a || !b || a === b) return false;
      const s = new Set([a, b]);
      return (
        (s.has('青森') && s.has('函館')) ||
        (s.has('宇野') && s.has('高松')) ||
        (s.has('仁方') && s.has('堀江')) ||
        (s.has('宮島口') && s.has('宮島'))
      );
    }

    _findNearestAllStation(lat, lon, dir = 1) {
      let bestName = '東京';
      let bestIdx = -1;
      let bestD = 1e9;
      const allSt = window.JNR_1981_ALL_STATIONS;
      if (allSt && allSt.all) {
        for (let i = 0; i < allSt.all.length; i++) {
          const s = allSt.all[i];
          const d = Math.abs(s[1] - lat) + Math.abs(s[2] - lon);
          if (d < bestD) {
            bestD = d;
            bestIdx = i;
            bestName = s[0];
          }
        }
      }
      let prevName = '';
      let nextName = '';
      if (bestIdx >= 0 && allSt && allSt.lineSeq) {
        const lid = allSt.all[bestIdx][3];
        const seq = allSt.lineSeq[lid];
        if (seq) {
          const pos = seq.indexOf(bestIdx);
          if (pos >= 0) {
            const pIdx = dir >= 0 ? seq[pos - 1] : seq[pos + 1];
            const nIdx = dir >= 0 ? seq[pos + 1] : seq[pos - 1];
            if (typeof pIdx === 'number') prevName = allSt.all[pIdx][0];
            if (typeof nIdx === 'number') nextName = allSt.all[nIdx][0];
          }
        }
      }
      let bestHub = '東京';
      let bestHD = 1e9;
      for (const [k, st] of Object.entries(this.data.stations)) {
        const d = Math.abs(st.lat - lat) + Math.abs(st.lon - lon);
        if (d < bestHD) {
          bestHD = d;
          bestHub = k;
        }
      }
      return {
        name: this._fmtStName(bestName),
        hubKey: bestHub,
        prevName: this._fmtStName(prevName),
        nextName: this._fmtStName(nextName),
      };
    }

    // 特定方向の窓から見た海・湖・名峰の魅力度スコアを高速評価（自動窓向き選択用）
    _scoreWindowSide(lat, lon, lookN, lookE, baseM) {
      let score = 0;
      const kmToLat = 1 / 111.0;
      const kmToLon = 1 / (111.0 * 0.80);
      for (const dKm of [2.2, 4.5, 8.0, 14.0, 26.0, 42.0]) {
        const sLat = lat + lookN * dKm * kmToLat;
        const sLon = lon + lookE * dKm * kmToLon;
        const cell = this._sampleTopo(sLat, sLon);
        if (dKm <= 9 && cell.code === 0) score += 28;
        else if (dKm <= 9 && cell.code === 1) score += 32;
        else if (dKm >= 8 && cell.elevM > baseM + 180) {
          score += (cell.elevM - baseM) / (dKm * 1.4 + 12);
        }
      }
      for (const pk of SCENIC_PEAKS) {
        const dN = (pk.lat - lat) * 111;
        const dE = (pk.lon - lon) * 89;
        const dist = Math.hypot(dN, dE);
        if (dist > 1 && dist < pk.radius * 105) {
          const dot = (dN * lookN + dE * lookE) / dist;
          if (dot > 0.25) score += 65 * dot;
        }
      }
      return score;
    }

    // ご当地1981年原風景モチーフの判定
    _detectRegionalMotif(lat, lon, isUrban, nearSea) {
      if (isUrban) return { id: 'urban', tag: '🏙️ 昭和の街並み' };
      if (
        Math.hypot(lat - 33.72, lon - 130.76) < 0.26 ||
        Math.hypot(lat - 35.52, lon - 139.73) < 0.14 ||
        Math.hypot(lat - 42.34, lon - 140.99) < 0.15
      ) {
        return { id: 'industrial', tag: lat < 34.0 ? '🏭 北九州・筑豊炭田風景' : '🏭 臨海工業地帯' };
      }
      if (lat >= 41.35) return { id: 'hokkaido', tag: '🐄 北海道・サイロと牧草地' };
      if (lat >= 33.75 && lat <= 34.82 && lon >= 131.8 && lon <= 134.55 && nearSea) {
        return { id: 'setouchi', tag: '🍊 瀬戸内・多島美と段々畑' };
      }
      if (lat >= 34.4 && lat <= 35.65 && lon >= 131.3 && lon <= 134.3 && (lat > 34.95 || lon < 132.4)) {
        return { id: 'sekishu', tag: '🏘️ 山陰・石州赤瓦の里' };
      }
      if (lat >= 34.6 && lat <= 35.25 && lon >= 137.5 && lon <= 139.15) {
        return { id: 'tea', tag: '🍵 東海・段々茶畑とみかん山' };
      }
      if (lat >= 36.55 && (lat >= 37.3 || lon <= 138.3)) {
        return { id: 'snowcountry', tag: '🌾 雪国・はさ掛け水田と杉並木' };
      }
      if (lat <= 33.35 && (lon <= 131.8 || lon >= 132.4)) {
        return { id: 'southern', tag: '🌴 南国・蘇鉄と瓦屋根の里' };
      }
      if (lat >= 35.4 && lat <= 36.8 && lon >= 137.1 && lon <= 138.85) {
        return { id: 'highland', tag: '🏔️ 信州・白壁土蔵と高原' };
      }
      return { id: 'satoyama', tag: '🌾 昭和の里山・田園風景' };
    }

    // 国土地理院オフライン実測メッシュを使った34本レイキャスト稜線・島嶼・湖沼・46大河解析！
    _analyzeEnvironment(lat, lon, angle = 0, dt = 0.016) {
      this._ensureTopo();
      const here = this._sampleTopo(lat, lon);
      const baseM = here.code >= 2 ? here.elevM : 5;

      const fwdE = Math.cos(angle);
      const fwdN = -Math.sin(angle);
      const leftN = fwdE, leftE = -fwdN;
      const rightN = -fwdE, rightE = fwdN;

      if (this.windowSide === 'left') {
        this.resolvedSide = 'left';
      } else if (this.windowSide === 'right') {
        this.resolvedSide = 'right';
      } else {
        this.sideEvalTimer -= dt;
        if (this.sideEvalTimer <= 0) {
          this.sideEvalTimer = 1.4;
          const scL = this._scoreWindowSide(lat, lon, leftN, leftE, baseM);
          const scR = this._scoreWindowSide(lat, lon, rightN, rightE, baseM);
          if (Math.abs(scL - scR) > 8) {
            this.resolvedSide = scL >= scR ? 'left' : 'right';
          }
        }
      }

      const lookN = this.resolvedSide === 'left' ? leftN : rightN;
      const lookE = this.resolvedSide === 'left' ? leftE : rightE;
      const panSign = this.resolvedSide === 'left' ? 1 : -1;

      const COLS = 34;
      const farH = new Float32Array(COLS);
      const farSnow = new Uint8Array(COLS);
      const midH = new Float32Array(COLS);
      const islandH = new Float32Array(COLS);
      let seaVotes = 0;
      let lakeVotes = 0;
      let nearMaxM = baseM;

      const kmToLat = 1 / 111.0;
      const kmToLon = 1 / (111.0 * 0.80);

      for (let i = 0; i < COLS; i++) {
        const u = ((i / (COLS - 1)) - 0.5) * 1.15 * panSign;
        let rN = lookN + u * 0.62 * fwdN;
        let rE = lookE + u * 0.62 * fwdE;
        const rLen = Math.hypot(rN, rE) || 1;
        rN /= rLen;
        rE /= rLen;

        let rayHasNearWater = false;
        for (const dKm of [1.8, 3.6, 5.8]) {
          const c = this._sampleTopo(lat + rN * dKm * kmToLat, lon + rE * dKm * kmToLon);
          if (c.code === 0) { seaVotes++; rayHasNearWater = true; }
          else if (c.code === 1) { lakeVotes++; rayHasNearWater = true; }
          else if (c.elevM > nearMaxM) nearMaxM = c.elevM;
        }

        let bestMid = 0;
        let bestIsl = 0;
        for (const dKm of [7.5, 11.5, 16.5, 22.0]) {
          const c = this._sampleTopo(lat + rN * dKm * kmToLat, lon + rE * dKm * kmToLon);
          if (c.code >= 2) {
            const app = Math.max(0, (c.elevM - baseM * 0.42)) / (dKm * 18 + 65);
            if (rayHasNearWater && c.elevM > 14) {
              if (app > bestIsl) bestIsl = app;
            } else if (app > bestMid) {
              bestMid = app;
            }
          }
        }
        midH[i] = Math.min(0.30, bestMid);
        islandH[i] = Math.min(0.24, bestIsl);

        let bestFar = 0;
        let maxFarElev = 0;
        for (const dKm of [28.0, 38.0, 50.0, 64.0]) {
          const c = this._sampleTopo(lat + rN * dKm * kmToLat, lon + rE * dKm * kmToLon);
          if (c.code >= 2) {
            const app = Math.max(0, (c.elevM - baseM * 0.30)) / (dKm * 15 + 120);
            if (app > bestFar) bestFar = app;
            if (c.elevM > maxFarElev) maxFarElev = c.elevM;
          }
        }
        farH[i] = Math.min(0.36, bestFar);
        if (maxFarElev >= 1850 || (lat >= 40.5 && maxFarElev >= 1050)) farSnow[i] = 1;
      }

      const smooth = (arr) => {
        const cp = Float32Array.from(arr);
        for (let i = 1; i < COLS - 1; i++) {
          arr[i] = cp[i - 1] * 0.25 + cp[i] * 0.5 + cp[i + 1] * 0.25;
        }
      };
      smooth(farH);
      smooth(midH);
      smooth(islandH);

      const nearLake = lakeVotes >= 7;
      const nearSea = !nearLake && seaVotes >= 8;

      let lakeName = '';
      let bestLakeD = 1e9;
      if (nearLake && this.topoLakes) {
        for (const [nm, lLat, lLon, rad] of this.topoLakes) {
          const ld = Math.hypot(lat - lLat, (lon - lLon) * 0.8);
          if (ld <= rad + 0.08 && ld < bestLakeD) {
            bestLakeD = ld;
            lakeName = nm;
          }
        }
      }

      let riverName = '';
      let bestRivD = 0.013;
      if (this.topoRivers) {
        for (const [rName, pts] of this.topoRivers) {
          for (let k = 0; k < pts.length; k++) {
            const rd = Math.hypot(lat - pts[k][0], (lon - pts[k][1]) * 0.82);
            if (rd < bestRivD) {
              bestRivD = rd;
              riverName = rName;
            }
          }
        }
      }

      const isKanmonTunnel = Math.hypot(lat - 33.942, lon - 130.942) < 0.032;
      const isSnowy = lat >= 41.2 || (lat >= 36.8 && baseM >= 380);

      let isUrban = false;
      for (const u of URBAN_CENTERS) {
        if (Math.hypot(lat - u.lat, lon - u.lon) < u.r) {
          isUrban = true;
          break;
        }
      }

      let bestPeak = null;
      let bestPeakVisibility = 0;
      let peakScreenXRatio = 0.46;
      for (const pk of SCENIC_PEAKS) {
        const dN = (pk.lat - lat);
        const dE = (pk.lon - lon) * 0.80;
        const d = Math.hypot(dN, dE);
        if (d > 0.02 && d < pk.radius) {
          const dotLook = (dN * lookN + dE * lookE) / d;
          if (dotLook > 0.18) {
            const vis = (1 - (d / pk.radius) * 0.62) * Math.min(1, dotLook * 1.35);
            if (vis > bestPeakVisibility) {
              bestPeakVisibility = vis;
              bestPeak = pk;
              const dotFwd = ((dN * fwdN + dE * fwdE) / d) * panSign;
              peakScreenXRatio = Math.max(0.20, Math.min(0.80, 0.50 + dotFwd * 0.36));
            }
          }
        }
      }

      const nearMiyajima = Math.hypot(lat - 34.305, lon - 132.315) < 0.08 && (nearSea || this.resolvedSide === 'left');
      const motif = this._detectRegionalMotif(lat, lon, isUrban, nearSea);

      return {
        nearSea,
        nearLake,
        lakeName,
        riverName,
        isKanmonTunnel,
        baseM,
        nearMaxM,
        elev: Math.min(1.1, baseM / 900),
        isSnowy,
        isUrban,
        motif,
        farH,
        farSnow,
        midH,
        islandH,
        side: this.resolvedSide,
        peak: bestPeak,
        peakScale: bestPeakVisibility,
        peakX: peakScreenXRatio,
        nearMiyajima,
      };
    }

    // WebAudioで心地よい国鉄ジョイント音「ガタン・ゴトン…」と踏切音を鳴らす
    _tickRailSound(dt, state) {
      if (!this.visible || !this.viewer.audio.enabled) return;
      if (!state.moving || state.speed <= 0) return;

      if (state.isFerry) {
        // 連絡船は控えめな波音パルスのみ
        return;
      }

      // ホーム停車余韻中（駅名標が正面に止まっている間）はジョイント音も静かに休止
      if (this.stationSign && this.stationSign.phase === 'dwell') return;

      // 車両タイプごとのゆったりジョイント拍子（鈍行らしい落ち着いた「ガタン…ゴトン……」リズム）
      const rate = Math.min(1.65, 0.34 + Math.sqrt(Math.min(12, state.speed)) * 0.24);
      const prev = this.jointAccum;
      this.jointAccum += dt * rate;
      const cycle = 1.62;
      const offsets = this.carriage === 'retro'
        ? [0.0, 0.13, 0.26, 0.78, 0.91, 1.04]
        : [0.0, 0.15, 0.72, 0.87];

      const prevMod = prev % cycle;
      const nowMod = this.jointAccum % cycle;

      for (let i = 0; i < offsets.length; i++) {
        const off = offsets[i];
        const crossed = nowMod >= prevMod ? (prevMod < off && nowMod >= off) : (prevMod < off || nowMod >= off);
        if (crossed) {
          this._playJointClick(i % 2 === 0, this.onBridge, this.inTunnel);
        }
      }
    }

    _playJointClick(isFirstBeat, onBridge, inTunnel) {
      const ctx = this.viewer.audio._ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const car = this.carriage;

      if (onBridge) {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isFirstBeat ? 198 : 168, now);
        osc.frequency.exponentialRampToValueAtTime(72, now + 0.055);
        g.gain.setValueAtTime(0.028, now);
      } else if (inTunnel) {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isFirstBeat ? 115 : 92, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.07);
        g.gain.setValueAtTime(0.030, now);
      } else if (car === 'bluetrain') {
        // 24系寝台客車：機関車牽引ならではの静かで深い「コトン…コトン…」
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isFirstBeat ? 102 : 84, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.06);
        g.gain.setValueAtTime(0.017, now);
      } else if (car === 'shinkansen_0') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isFirstBeat ? 225 : 196, now);
        osc.frequency.exponentialRampToValueAtTime(78, now + 0.045);
        g.gain.setValueAtTime(0.014, now);
      } else if (car === 'limited') {
        // 485系L特急：軽快で澄んだ高速ジョイント＋ほのかなモーター倍音
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isFirstBeat ? 168 : 142, now);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.045);
        g.gain.setValueAtTime(0.020, now);
      } else if (car === 'shonan') {
        // 115系近郊電車：MT54抵抗制御電車らしい歯切れよいジョイント音
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(isFirstBeat ? 148 : 122, now);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.048);
        g.gain.setValueAtTime(0.013, now);
      } else if (car === 'retro') {
        // 旧型客車：重厚な木造・鋼体化客車の響き
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isFirstBeat ? 118 : 96, now);
        osc.frequency.exponentialRampToValueAtTime(44, now + 0.062);
        g.gain.setValueAtTime(0.025, now);
      } else {
        // キハ40気動車：温かみのあるローカル線ジョイント音
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isFirstBeat ? 136 : 110, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.052);
        g.gain.setValueAtTime(0.022, now);
      }

      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    _playCrossingBell() {
      if (!this.visible || !this.viewer.audio.enabled) return;
      // 遠くへ走り去る踏切警報機「カン・カン・カン…」ドップラー風減衰
      this.viewer.audio.playNotes([
        [740, 0.00, 0.12],
        [700, 0.22, 0.12],
        [665, 0.44, 0.12],
      ], 'sine', 0.024);
    }

    updateAndDraw(dt) {
      if (!this.visible || !this.ctx) return;
      if (!this.w || !this.h) this.resize();

      const state = this._getCurrentState();
      const curTrId = (this.viewer.appMode === 'viewer')
        ? ((this.viewer.selectedTrain || this.ridingTrain || this.data.trains[0] || {}).id || 'tr0')
        : '';
      const curCtxKey = `${this.viewer.appMode}:${curTrId}`;
      const jumpedFar = (typeof this._prevLat === 'number') &&
        Math.hypot(state.lat - this._prevLat, state.lon - this._prevLon) > 0.35;
      if (this._prevCtxKey !== curCtxKey || jumpedFar) {
        this.resetTransientState();
        this._prevCtxKey = curCtxKey;
      }
      this._prevLat = state.lat;
      this._prevLon = state.lon;

      const env = this._analyzeEnvironment(state.lat, state.lon, state.angle || 0, dt);

      this.autoSkyClock += dt * 0.022;
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.8);
      if (this._winBadge) {
        this._winBadge.age += dt;
        if (this._winBadge.age >= this._winBadge.dur) this._winBadge = null;
      }

      // 全5,327駅の駅名標キュー管理（早送り時は遅延なく現在駅へ即同期、通常時は1駅ずつ窓の中央で止まって見せる！）
      const isCompNow = this.h < 102;
      const signW = isCompNow ? 136 : 160;
      const centerX = Math.round((this.w - signW) * 0.5);
      const signKey = this._fmtStName(state.subStationName || state.curStationKey);
      if (signKey && signKey !== this.lastStationKey) {
        this.lastStationKey = signKey;
        if (!state.isFerry) {
          const item = {
            label: signKey,
            prev: this._fmtStName(state.prevStationName || ''),
            next: this._fmtStName(state.nextStationName || ''),
          };
          if (state.speed >= 14) {
            this.signQueue = [];
            this.stationSign = {
              label: item.label,
              prev: item.prev,
              next: item.next,
              x: centerX,
              phase: 'dwell',
              dwell: 0.35,
            };
          } else if (state.speed > 5) {
            this.signQueue = [item];
          } else {
            const lastQ = this.signQueue[this.signQueue.length - 1];
            if (!lastQ || lastQ.label !== item.label) {
              if (this.signQueue.length >= 3) this.signQueue.shift();
              this.signQueue.push(item);
            }
          }
        }
      }

      if (state.isFerry) {
        this.stationSign = null;
        this.signQueue = [];
      } else if (!state.moving && signKey) {
        this.signQueue = [];
        this.stationSign = {
          label: signKey,
          prev: this._fmtStName(state.prevStationName || ''),
          next: this._fmtStName(state.nextStationName || ''),
          x: centerX,
          phase: 'dwell',
          dwell: 999,
        };
      } else {
        if (!this.stationSign && this.signQueue.length > 0) {
          const nextItem = this.signQueue.shift();
          const dwellSec = state.speed <= 4
            ? Math.min(4.8, 2.7 / Math.max(0.32, Math.sqrt(state.speed)))
            : 0;
          this.stationSign = {
            label: nextItem.label,
            prev: nextItem.prev,
            next: nextItem.next,
            x: Math.max(centerX + 36, this.w - 34),
            phase: 'enter',
            dwell: dwellSec,
          };
        }

        if (this.stationSign) {
          const slideSpd = state.speed <= 4
            ? (54 + Math.sqrt(state.speed) * 20)
            : (140 + Math.min(340, state.speed * 6));
          if (this.stationSign.phase === 'enter') {
            this.stationSign.x -= slideSpd * dt;
            if (this.stationSign.x <= centerX) {
              if (this.stationSign.dwell > 0) {
                this.stationSign.x = centerX;
                this.stationSign.phase = 'dwell';
              } else {
                this.stationSign.phase = 'exit';
              }
            }
          } else if (this.stationSign.phase === 'dwell') {
            this.stationSign.dwell -= dt;
            if (this.stationSign.dwell <= 0 || (state.speed > 5 && state.speed < 14)) {
              this.stationSign.phase = 'exit';
            }
          } else {
            this.stationSign.x -= slideSpd * dt;
            if (this.stationSign.x < -signW - 28) {
              this.stationSign = null;
            }
          }
        }
      }

      const isDwellingAtPlatform = !!(this.stationSign && this.stationSign.phase === 'dwell' && state.moving && state.speed < 14);
      const rawMovePx = state.moving ? (11 + Math.min(130, Math.sqrt(state.speed) * 18)) * dt : 0;
      const movePx = isDwellingAtPlatform ? 0 : rawMovePx;
      this.scrollDist += movePx;

      // 実在の関門海底トンネル・山岳峠トンネル・全国46大河の鉄橋・踏切イベント（早送り時は通過後即クリア）
      const fastDecay = state.speed >= 10 ? 3.5 : 1.0;
      if (!state.isFerry && state.moving && !isDwellingAtPlatform) {
        if (env.isKanmonTunnel) {
          this.inTunnel = true;
          this.activeTunnelName = '関門海底トンネル';
          this.tunnelTimer = 0.4;
        } else if (this.activeTunnelName === '関門海底トンネル') {
          this.inTunnel = false;
          this.activeTunnelName = '';
          this.tunnelTimer = 0;
        } else if (this.tunnelTimer > 0) {
          this.tunnelTimer -= dt * fastDecay;
          if (this.tunnelTimer <= 0) {
            this.inTunnel = false;
            this.activeTunnelName = '';
          }
        } else if ((env.baseM >= 260 || env.nearMaxM - env.baseM >= 360) && !env.nearSea && !env.nearLake && Math.random() < dt * 0.14) {
          this.inTunnel = true;
          this.activeTunnelName = '山岳トンネル';
          this.tunnelTimer = 2.0;
        }

        if (env.riverName && !this.inTunnel) {
          this.onBridge = true;
          this.activeRiverName = env.riverName;
          this.bridgeTimer = state.speed >= 10 ? 0.45 : 1.5;
        } else if (this.bridgeTimer > 0) {
          this.bridgeTimer -= dt * fastDecay;
          if (this.bridgeTimer <= 0) {
            this.onBridge = false;
            this.activeRiverName = '';
          }
        }

        if (this.crossingX > -120) {
          this.crossingX -= movePx * 1.35;
        } else if (!this.inTunnel && !this.onBridge && env.baseM < 220 && Math.random() < dt * 0.15) {
          this.crossingX = this.w + 40;
          this._playCrossingBell();
        }
      } else {
        this.inTunnel = false;
        this.activeTunnelName = '';
        this.tunnelTimer = 0;
        if (!env.riverName || state.isFerry) {
          this.onBridge = false;
          this.activeRiverName = '';
          this.bridgeTimer = 0;
        }
      }

      this._tickRailSound(dt, state);
      this._renderScene(state, env);

      // 上部キャプション更新（左右どちらの窓か＆実在の海・湖・大河・名峰・ご当地風景を表示！）
      const sideBadge = state.isFerry ? '' : (env.side === 'left' ? '［👈左窓］' : '［👉右窓］');
      let biomeTag;
      if (state.isFerry) biomeTag = '🌊 海峡連絡船デッキ';
      else if (this.inTunnel) biomeTag = `🚇 ${this.activeTunnelName || '山岳トンネル'}通過中`;
      else if (this.onBridge && this.activeRiverName) biomeTag = `🌉 ${this.activeRiverName}橋梁 通過中`;
      else if (env.peak) biomeTag = `🗻 ${env.peak.name}を望む`;
      else if (env.nearLake) biomeTag = `🏞️ ${env.lakeName ? `${env.lakeName}畔` : '湖畔区間'}`;
      else if (env.nearSea) biomeTag = env.motif.id === 'setouchi' ? '🍊 瀬戸内海・多島美' : '🌊 海岸線車窓';
      else biomeTag = env.motif.tag;
      this.lastSpotTag = biomeTag;

      const capEl = document.getElementById('windowCaptionText');
      if (capEl) {
        let clockPrefix = '';
        if (this.viewer.appMode === 'quest' && this.viewer.quest && this.viewer.quest.active) {
          clockPrefix = `🕰️${this.viewer.quest.formatTimeShort()} `;
        } else if (this.viewer.appMode === 'chase' && this.viewer.chase && this.viewer.chase.active) {
          clockPrefix = `🚨${this.viewer.chase.formatClock()} `;
        }
        const nextTxt = `${clockPrefix}${state.title} ${sideBadge}｜${biomeTag}`;
        if (capEl.textContent !== nextTxt) capEl.textContent = nextTxt;
      }
    }

    _guessRegionLabel(lat) {
      if (lat > 41.3) return 'ほっかいどう';
      if (lat > 37.8) return 'とうほく';
      if (lat > 34.8) return 'ほんしゅう';
      return 'にしにほん';
    }

    _getEffectiveSky() {
      if (this.skyMode !== 'auto') return this.skyMode;
      let activeSimMin = null;
      if (this.viewer && this.viewer.appMode === 'live' && this.viewer.liveRail && this.viewer.liveRail.active) { activeSimMin = this.viewer.liveRail.simMin; } else if (this.viewer && this.viewer.appMode === 'quest' && this.viewer.quest && this.viewer.quest.active) {
        activeSimMin = this.viewer.quest.simMin;
      } else if (this.viewer && this.viewer.appMode === 'chase' && this.viewer.chase && this.viewer.chase.active) {
        activeSimMin = this.viewer.chase.simMin;
      }
      if (activeSimMin !== null) {
        const tod = ((activeSimMin || 480) % 1440 + 1440) % 1440;
        if (tod >= 330 && tod < 975) return 'day';
        if (tod >= 975 && tod < 1125) return 'sunset';
        return 'night';
      }
      const m = this.autoSkyClock % 3;
      if (m < 1.2) return 'day';
      if (m < 2.1) return 'sunset';
      return 'night';
    }

    _renderScene(state, env) {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      const sky = this._getEffectiveSky();

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. 空グラデーション＆太陽・夕陽・月と星
      const grad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      if (sky === 'day') {
        grad.addColorStop(0, env.isSnowy ? '#7dd3fc' : '#38bdf8');
        grad.addColorStop(0.65, env.isSnowy ? '#e0f2fe' : '#bae6fd');
        grad.addColorStop(1, '#fef9c3');
      } else if (sky === 'sunset') {
        grad.addColorStop(0, '#312e81');
        grad.addColorStop(0.42, '#be185d');
        grad.addColorStop(0.76, '#f97316');
        grad.addColorStop(1, '#fde047');
      } else {
        grad.addColorStop(0, '#020617');
        grad.addColorStop(0.55, '#0f172a');
        grad.addColorStop(1, '#1e293b');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 天体（夕陽・月・星・雲）
      if (sky === 'sunset') {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
        ctx.beginPath();
        ctx.arc(w * 0.68, h * 0.47, Math.min(w, h) * 0.11, 0, Math.PI * 2);
        ctx.fill();
      } else if (sky === 'night') {
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(w * 0.76, h * 0.22, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (let i = 0; i < 24; i++) {
          const sx = ((i * 97 + Math.floor(this.scrollDist * 0.02)) % (w - 40)) + 20;
          const sy = ((i * 43) % Math.floor(h * 0.42)) + 10;
          ctx.fillRect(sx, sy, i % 3 === 0 ? 2 : 1.3, i % 3 === 0 ? 2 : 1.3);
        }
      } else {
        // 昼の白い夏雲・ちぎり雲
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        for (let c = 0; c < 4; c++) {
          const cx = ((w * 0.25 * c - this.scrollDist * 0.05) % (w + 160) + (w + 160)) % (w + 160) - 80;
          const cy = h * (0.16 + (c % 2) * 0.09);
          ctx.beginPath();
          ctx.arc(cx, cy, 20, 0, Math.PI * 2);
          ctx.arc(cx + 18, cy - 5, 24, 0, Math.PI * 2);
          ctx.arc(cx + 38, cy + 1, 18, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. 遠景の名峰ランドマーク（窓の方角に本当にある時だけ、実際の見える横位置cxに出現！）
      if (env.peak) {
        this._drawLandmarkPeak(ctx, w, h, env.peak, env.peakScale, env.peakX || 0.46, sky);
      }

      // 3. 国土地理院の実測標高レイキャストによる本物の遠景・中景の山並み稜線！
      this._drawMountainRange(ctx, w, h, env, sky);

      // 4. 連絡船デッキモード vs 鉄道車窓モード
      if (state.isFerry) {
        this._drawFerryDeckScene(ctx, w, h, env, sky);
      } else {
        this._drawRailMidAndForeground(ctx, w, h, state, env, sky);
      }

      // 5. 『世界の車窓から』風・昭和テレビ旅番組テロップ字幕（📷フィルム撮影スナップ時はUI文字を焼き込まず純粋な車窓写真にする！）
      if (!this._capturingCleanPhoto) {
        this._drawTravelogueTelop(ctx, w, h, state, env);
      }

      // カメラシャッターフラッシュ演出
      if (this.flashAlpha > 0 && !this._capturingCleanPhoto) {
        ctx.fillStyle = `rgba(255, 255, 255, ${this.flashAlpha})`;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
    }

    triggerWindowBadge(title, sub = '', theme = 'gold') {
      this._winBadge = { title, sub, theme, age: 0, dur: 2.5 };
    }

    _drawTravelogueTelop(ctx, w, h, state, env) {
      const sp = this.getCarriageSpec();
      const car = sp.id;
      const isCompact = h < 102;
      const sideW = isCompact ? Math.max(14, Math.round(w * 0.032)) : Math.max(24, Math.round(w * ((car === 'limited' || car === 'shinkansen_0') ? 0.040 : 0.06)));
      const topH = isCompact ? 5 : ((car === 'limited' || car === 'shinkansen_0') ? 18 : 13);
      const winW = w - sideW * 2;

      let spotText;
      if (state.isFerry) spotText = '⛴️ 海峡連絡船デッキ航行中';
      else if (this.inTunnel) spotText = `🚇 ${this.activeTunnelName || '山岳トンネル'} 通過中`;
      else if (this.onBridge && this.activeRiverName) spotText = `🌉 ${this.activeRiverName}トラス鉄橋 通過中`;
      else if (env.peak) spotText = `🗻 名峰・${env.peak.name}（${env.motif.tag}）`;
      else if (env.nearLake) spotText = `🏞️ ${env.lakeName ? `${env.lakeName}の湖畔車窓` : '湖畔の車窓風景'}`;
      else if (env.nearSea) spotText = env.motif.id === 'setouchi' ? '🍊 瀬戸内海・多島美の海岸線' : '🌊 海沿いを走る絶景車窓';
      else spotText = `🪟 ${env.motif.tag}`;

      const carShortMap = {
        kiha: '🚃キハ40鈍行',
        shonan: '🍊115系湘南色',
        retro: '👑旧客急行',
        limited: '🚄485系L特急',
        bluetrain: '🌙24系寝台',
      };
      const carLabel = state.isFerry ? '⛴️連絡船' : (carShortMap[car] || sp.name);
      const sideLabel = state.isFerry ? '' : (env.side === 'left' ? '・左窓' : '・右窓');
      // state.title から先頭の車両タグ重複を除去して区間・駅名のみスッキリ抽出
      const secPart = (state.title.includes('｜') ? state.title.split('｜').slice(1).join('｜') : state.title).trim();

      ctx.save();

      // 右上祝賀・出費バッジのサイズを先に算出し、スマホ幅では表示中の2.3秒間だけ左テロップを譲って衝突を100%ゼロにする！
      let badgeBox = null;
      if (this._winBadge) {
        const b = this._winBadge;
        ctx.font = 'bold 11.2px sans-serif';
        const tw1 = ctx.measureText(b.title).width;
        ctx.font = 'bold 9.6px sans-serif';
        const tw2 = b.sub ? ctx.measureText(b.sub).width : 0;
        const rightMargin = (car === 'retro' ? Math.round(winW * 0.17) + 8 : (car === 'bluetrain' ? 54 : 7));
        const compactCap = (isCompact && this.stationSign)
          ? Math.max(115, winW - 146 - rightMargin)
          : w * 0.54;
        const bw = Math.min(compactCap, Math.max(tw1, tw2) + 16);
        const bh = b.sub ? 31 : 20;
        const rx = Math.max(sideW + 6, w - sideW - rightMargin - bw);
        badgeBox = { b, bw, bh, rx };
      }

      if (isCompact) {
        // 逃走小窓（高さ74px）：駅名標または祝賀バッジ表示中は完全に譲り、それ以外の走行中のみ黒背景ピルでクッキリ表示！
        if (!this.stationSign && !badgeBox) {
          const txt = `${spotText} ｜ ${secPart}`;
          ctx.font = 'bold 9.5px sans-serif';
          const maxTw = Math.min(winW - 14, ctx.measureText(txt).width + 14);
          const bx = sideW + (car === 'retro' ? Math.round(winW * 0.17) + 8 : 6);
          const by = topH + 3;
          ctx.fillStyle = 'rgba(6, 12, 24, 0.90)';
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(bx, by, maxTw, 15, 3);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.fillRect(bx, by, 3, 15);
          ctx.fillStyle = '#f8fafc';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, bx + 6, by + 7.5, maxTw - 9);
        }
      } else {
        // 標準・拡大車窓：旧客の左チーク窓柱(17%)やブルトレの左カーテン(28px)を避けた安全座標に配置
        const leftClear = car === 'retro' ? (Math.round(winW * 0.17) + 10) : (car === 'bluetrain' ? 30 : 8);
        const rightClear = car === 'retro' ? (Math.round(winW * 0.17) + 10) : (car === 'bluetrain' ? 54 : 8);
        const bx = sideW + leftClear;
        const by = topH + 4;
        const availRight = badgeBox ? (badgeBox.rx - 8) : (w - sideW - rightClear);
        const maxAllowedW = availRight - bx;

        // スマホ狭幅でバッジ出現中（残り幅130px未満）は2.3秒間だけ左テロップをスッと隠して文字衝突を完全防止
        if (maxAllowedW >= 135) {
          const line1 = `${carLabel}${sideLabel} ｜ ${secPart}`;
          const line2 = spotText;

          ctx.font = 'bold 9.6px sans-serif';
          const w1 = ctx.measureText(line1).width;
          ctx.font = 'bold 10.8px sans-serif';
          const w2 = ctx.measureText(line2).width;
          const boxW = Math.min(maxAllowedW, Math.max(w1, w2) + 16);
          const boxH = 30;

          ctx.fillStyle = 'rgba(6, 12, 26, 0.84)';
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(bx, by, boxW, boxH, 5);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(bx, by + 2, 3.2, boxH - 4);

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 9.5px sans-serif';
          ctx.fillStyle = '#bae6fd';
          ctx.fillText(line1, bx + 7.5, by + 9.2, boxW - 11);

          ctx.font = 'bold 10.8px sans-serif';
          ctx.fillStyle = '#fef9c3';
          ctx.fillText(line2, bx + 7.5, by + 21.8, boxW - 11);
        }
      }

      // 右上ポップアップ祝賀・出費バッジ描画
      if (badgeBox) {
        const { b, bw, bh, rx } = badgeBox;
        const u = b.age / b.dur;
        const fade = u < 0.12 ? (u / 0.12) : (u > 0.76 ? Math.max(0, (1 - u) / 0.24) : 1);
        const lift = Math.min(1, b.age * 4.5) * 2.5;
        ctx.globalAlpha = fade * 0.97;
        const ry = topH + (isCompact ? 3 : 5) + (2.5 - lift);

        const bgCol = b.theme === 'ekiben'
          ? 'rgba(154, 52, 18, 0.95)'
          : (b.theme === 'complete' ? 'rgba(6, 95, 70, 0.95)' : 'rgba(120, 53, 15, 0.95)');
        const bdCol = b.theme === 'complete' ? '#34d399' : '#fde047';

        ctx.fillStyle = bgCol;
        ctx.strokeStyle = bdCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(rx, ry, bw, bh, 6);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(b.title, rx + bw * 0.5, ry + 10, bw - 10);
        if (b.sub) {
          ctx.font = 'bold 9.4px sans-serif';
          ctx.fillStyle = '#fde047';
          ctx.fillText(b.sub, rx + bw * 0.5, ry + 22.5, bw - 10);
        }
      }
      ctx.restore();
    }

    _drawLandmarkPeak(ctx, w, h, peak, scale, xRatio, sky) {
      const baseY = h * 0.58;
      const cx = w * xRatio;
      const ph = h * (0.26 + 0.15 * scale);
      const pw = ph * (peak.shape === 'fuji' ? 2.15 : 2.5);

      ctx.save();
      ctx.fillStyle = sky === 'night' ? '#1e293b' : (sky === 'sunset' ? '#4c1d95' : '#475569');
      ctx.beginPath();
      ctx.moveTo(cx - pw, baseY);
      if (peak.shape === 'fuji') {
        ctx.quadraticCurveTo(cx - pw * 0.32, baseY - ph * 0.32, cx - pw * 0.11, baseY - ph);
        ctx.lineTo(cx + pw * 0.11, baseY - ph);
        ctx.quadraticCurveTo(cx + pw * 0.32, baseY - ph * 0.32, cx + pw, baseY);
      } else {
        ctx.lineTo(cx - pw * 0.25, baseY - ph * 0.88);
        ctx.lineTo(cx + pw * 0.05, baseY - ph);
        ctx.lineTo(cx + pw * 0.32, baseY - ph * 0.76);
        ctx.lineTo(cx + pw, baseY);
      }
      ctx.closePath();
      ctx.fill();

      if (peak.snow) {
        ctx.fillStyle = sky === 'sunset' ? '#fed7aa' : (sky === 'night' ? '#94a3b8' : '#f8fafc');
        ctx.beginPath();
        ctx.moveTo(cx - pw * 0.11, baseY - ph);
        ctx.lineTo(cx + pw * 0.11, baseY - ph);
        ctx.lineTo(cx + pw * 0.26, baseY - ph * 0.62);
        ctx.lineTo(cx + pw * 0.08, baseY - ph * 0.70);
        ctx.lineTo(cx, baseY - ph * 0.58);
        ctx.lineTo(cx - pw * 0.09, baseY - ph * 0.70);
        ctx.lineTo(cx - pw * 0.26, baseY - ph * 0.62);
        ctx.closePath();
        ctx.fill();
      }

      if (peak.smoke) {
        ctx.fillStyle = sky === 'sunset' ? 'rgba(253, 186, 116, 0.52)' : 'rgba(226, 232, 240, 0.52)';
        for (let k = 0; k < 4; k++) {
          const drift = ((this.scrollDist * 0.08 + k * 18) % 55);
          ctx.beginPath();
          ctx.arc(cx + 8 + drift * 0.7, baseY - ph - 8 - drift * 0.55, 10 + k * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 国土地理院の実測標高メッシュからレイキャストした本物の遠山・近山シルエットを描画！
    _drawMountainRange(ctx, w, h, env, sky) {
      const baseY = h * 0.585;
      const farH = env.farH;
      const midH = env.midH;
      if (!farH || !midH) return;
      const n = farH.length;

      // 1. 遠景の高山連峰（28〜64km先：霞がかった青紫・冠雪つき）
      ctx.fillStyle = sky === 'night'
        ? '#0f172a'
        : (sky === 'sunset' ? 'rgba(88, 28, 135, 0.78)' : 'rgba(100, 116, 139, 0.76)');
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * w;
        const ripple = Math.sin(x * 0.03 + this.scrollDist * 0.03) * 1.5;
        const y = baseY - farH[i] * h - (farH[i] > 0.01 ? ripple : 0);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, baseY);
      ctx.closePath();
      ctx.fill();

      // 高山帯の白い冠雪ハイライト（日本アルプス・大雪山・東北脊梁など）
      if (sky !== 'night') {
        ctx.strokeStyle = sky === 'sunset' ? 'rgba(254, 215, 170, 0.85)' : 'rgba(248, 250, 252, 0.88)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        let drawingSnow = false;
        for (let i = 0; i < n; i++) {
          if (env.farSnow[i] && farH[i] > 0.09) {
            const x = (i / (n - 1)) * w;
            const y = baseY - farH[i] * h + 1.5;
            if (!drawingSnow) { ctx.moveTo(x, y); drawingSnow = true; }
            else ctx.lineTo(x, y);
          } else {
            drawingSnow = false;
          }
        }
        ctx.stroke();
      }

      // 2. 中景の実測里山・渓谷稜線（7〜22km先：平野部では自然に低く開け、山間部では高く迫る！）
      if (!env.nearSea && !env.nearLake) {
        ctx.fillStyle = sky === 'night'
          ? '#172033'
          : (sky === 'sunset' ? '#4a1d4a' : (env.isSnowy ? '#cbd5e1' : '#334e3b'));
        ctx.beginPath();
        ctx.moveTo(0, baseY + 2);
        for (let i = 0; i < n; i++) {
          const x = (i / (n - 1)) * w;
          const micro = Math.sin(x * 0.045 + this.scrollDist * 0.09) * 2.2;
          const y = baseY - midH[i] * h - (midH[i] > 0.015 ? micro : 0);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, baseY + 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    _drawFerryDeckScene(ctx, w, h, env, sky) {
      const seaTop = h * 0.54;
      const seaGrad = ctx.createLinearGradient(0, seaTop, 0, h);
      if (sky === 'sunset') {
        seaGrad.addColorStop(0, '#9d174d');
        seaGrad.addColorStop(0.5, '#c2410c');
        seaGrad.addColorStop(1, '#1e1b4b');
      } else if (sky === 'night') {
        seaGrad.addColorStop(0, '#09152b');
        seaGrad.addColorStop(1, '#020617');
      } else {
        seaGrad.addColorStop(0, '#0284c7');
        seaGrad.addColorStop(1, '#0c4a6e');
      }
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, seaTop, w, h - seaTop);

      if (env.nearMiyajima) {
        const tx = w * 0.56;
        const ty = seaTop + 8;
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tx - 24, ty - 26);
        ctx.lineTo(tx + 24, ty - 26);
        ctx.moveTo(tx - 18, ty - 20);
        ctx.lineTo(tx + 18, ty - 20);
        ctx.moveTo(tx - 13, ty - 26);
        ctx.lineTo(tx - 13, ty + 4);
        ctx.moveTo(tx + 13, ty - 26);
        ctx.lineTo(tx + 13, ty + 4);
        ctx.stroke();
      }

      ctx.strokeStyle = sky === 'sunset' ? 'rgba(254, 240, 138, 0.65)' : 'rgba(224, 242, 254, 0.55)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 18; i++) {
        const wy = seaTop + 8 + (i * 11) % (h * 0.34);
        const wx = ((i * 73 - this.scrollDist * (0.45 + (i % 4) * 0.15)) % (w + 60) + (w + 60)) % (w + 60) - 30;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 24, wy);
        ctx.stroke();
      }

      ctx.strokeStyle = sky === 'night' ? '#94a3b8' : '#f8fafc';
      ctx.lineWidth = 1.8;
      for (let g = 0; g < 3; g++) {
        const gx = w * (0.28 + g * 0.22) + Math.sin(this.scrollDist * 0.02 + g) * 18;
        const gy = h * (0.28 + g * 0.06) + Math.cos(this.scrollDist * 0.03 + g) * 8;
        const flap = Math.sin(this.scrollDist * 0.09 + g * 2) * 5;
        ctx.beginPath();
        ctx.moveTo(gx - 9, gy + flap);
        ctx.quadraticCurveTo(gx - 4, gy - 4, gx, gy);
        ctx.quadraticCurveTo(gx + 4, gy - 4, gx + 9, gy + flap);
        ctx.stroke();
      }

      const railY = h * 0.73;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, h * 0.88, w, h * 0.12);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, railY);
      ctx.lineTo(w, railY);
      ctx.moveTo(0, railY + 18);
      ctx.lineTo(w, railY + 18);
      for (let x = 28; x < w; x += 68) {
        ctx.moveTo(x, railY);
        ctx.lineTo(x, h * 0.88);
      }
      ctx.stroke();

      const bx = w * 0.80;
      const by = railY + 16;
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(bx, by, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      for (let a = 0; a < 4; a++) {
        ctx.beginPath();
        ctx.arc(bx, by, 16, a * Math.PI * 0.5 - 0.25, a * Math.PI * 0.5 + 0.25);
        ctx.stroke();
      }
    }

    _drawRailMidAndForeground(ctx, w, h, state, env, sky) {
      const horizonY = h * 0.58;

      if (this.inTunnel) {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#18181b';
        for (let i = 0; i < 6; i++) {
          const rx = ((i * 140 - this.scrollDist * 2.2) % (w + 140) + (w + 140)) % (w + 140) - 70;
          ctx.fillRect(rx, 0, 18, h);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
          ctx.beginPath();
          ctx.arc(rx + 9, h * 0.48, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#18181b';
        }
        ctx.fillStyle = 'rgba(254, 243, 199, 0.12)';
        ctx.fillRect(w * 0.22, h * 0.16, w * 0.56, h * 0.10);
      } else {
        // 鉄橋で大河を渡っている瞬間は、眼下にきらめく広い川面を描画！
        if (this.onBridge && this.activeRiverName) {
          ctx.fillStyle = sky === 'night' ? '#0f172a' : (sky === 'sunset' ? '#c2410c' : '#0ea5e9');
          ctx.fillRect(0, horizonY, w, h * 0.28);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          for (let r = 0; r < 9; r++) {
            const rx = ((r * 78 - this.scrollDist * 0.4) % w + w) % w;
            ctx.fillRect(rx, horizonY + 8 + (r % 4) * 9, 26, 2);
          }
          ctx.fillStyle = '#57534e';
          ctx.fillRect(0, h * 0.80, w, h * 0.20);
        } else if (env.nearSea || env.nearLake) {
          // 実測の海または実在湖沼（琵琶湖・宍道湖・浜名湖・猪苗代湖など）＋沖に浮かぶ実測の島々！
          const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h * 0.84);
          if (sky === 'sunset') {
            seaGrad.addColorStop(0, '#db2777');
            seaGrad.addColorStop(0.5, '#ea580c');
            seaGrad.addColorStop(1, '#312e81');
          } else if (sky === 'night') {
            seaGrad.addColorStop(0, '#0b192c');
            seaGrad.addColorStop(1, '#020617');
          } else if (env.nearLake) {
            seaGrad.addColorStop(0, '#0d9488');
            seaGrad.addColorStop(1, '#0369a1');
          } else {
            seaGrad.addColorStop(0, '#0284c7');
            seaGrad.addColorStop(1, '#0369a1');
          }
          ctx.fillStyle = seaGrad;
          ctx.fillRect(0, horizonY, w, h * 0.28);

          // 水平線上に浮かぶ実測の島々・対岸半島（瀬戸内海の多島美、佐渡、桜島、天草など！）
          if (env.islandH) {
            const n = env.islandH.length;
            ctx.fillStyle = sky === 'night' ? '#1e293b' : (sky === 'sunset' ? '#4c1d95' : '#2d4a43');
            ctx.beginPath();
            ctx.moveTo(0, horizonY + 3);
            for (let i = 0; i < n; i++) {
              const x = (i / (n - 1)) * w;
              const y = horizonY + 2 - env.islandH[i] * h;
              ctx.lineTo(x, y);
            }
            ctx.lineTo(w, horizonY + 3);
            ctx.closePath();
            ctx.fill();
          }

          if (sky === 'sunset' || sky === 'night') {
            const rx = sky === 'sunset' ? w * 0.68 : w * 0.76;
            ctx.fillStyle = sky === 'sunset' ? 'rgba(254, 240, 138, 0.42)' : 'rgba(226, 232, 240, 0.22)';
            for (let s = 0; s < 7; s++) {
              const sw = 18 + s * 9 + Math.sin(this.scrollDist * 0.05 + s) * 6;
              ctx.fillRect(rx - sw * 0.5, horizonY + 4 + s * 9, sw, 3);
            }
          }

          // 瀬戸内なら港の造船クレーンや石積み護岸、それ以外は砂浜・雪浜
          ctx.fillStyle = env.isSnowy ? '#e2e8f0' : (sky === 'night' ? '#1e293b' : '#78716c');
          ctx.fillRect(0, h * 0.78, w, h * 0.22);
        } else {
          // 内陸の大地＋昭和56年のご当地8種原風景！
          const mId = env.motif ? env.motif.id : 'satoyama';
          ctx.fillStyle = env.isSnowy
            ? (sky === 'night' ? '#334155' : '#f1f5f9')
            : (sky === 'night' ? '#0f172a' : (sky === 'sunset' ? '#3f2e21' : (mId === 'hokkaido' ? '#4d7c0f' : '#3f6212')));
          ctx.fillRect(0, horizonY, w, h - horizonY);

          // 水田のあぜ道・畑の奥行きライン（昼・夕方に平野の広がりを表現）
          if (!env.isUrban && !env.isSnowy && sky !== 'night') {
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.22)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, horizonY + 14);
            ctx.lineTo(w, horizonY + 14);
            ctx.moveTo(0, horizonY + 28);
            ctx.lineTo(w, horizonY + 28);
            ctx.stroke();
          }

          if (mId === 'urban') {
            for (let b = 0; b < 16; b++) {
              const bx = ((b * 68 - this.scrollDist * 0.55) % (w + 80) + (w + 80)) % (w + 80) - 40;
              const bh = 28 + (b * 19) % 52;
              const by = h * 0.76 - bh;
              ctx.fillStyle = sky === 'night' ? '#1e293b' : '#334155';
              ctx.fillRect(bx, by, 44, bh);
              if (sky !== 'day') {
                ctx.fillStyle = b % 4 === 0 ? '#f472b6' : '#fde047';
                for (let wy = by + 6; wy < h * 0.74; wy += 9) {
                  for (let wx = bx + 6; wx < bx + 38; wx += 10) {
                    if ((wx + wy + b) % 3 !== 0) ctx.fillRect(wx, wy, 4, 5);
                  }
                }
              }
            }
          } else if (mId === 'industrial') {
            // 昭和の紅白煙突工場・ガスタンク・筑豊ボタ山シルエット
            for (let f = 0; f < 8; f++) {
              const fx = ((f * 135 - this.scrollDist * 0.52) % (w + 120) + (w + 120)) % (w + 120) - 60;
              const fy = h * 0.75;
              if (f % 3 === 0 && state.lat < 34.0) {
                // 筑豊のピラミッド型ボタ山
                ctx.fillStyle = sky === 'night' ? '#1e293b' : '#44403c';
                ctx.beginPath();
                ctx.moveTo(fx - 10, fy);
                ctx.lineTo(fx + 22, fy - 34);
                ctx.lineTo(fx + 54, fy);
                ctx.fill();
              } else {
                ctx.fillStyle = '#475569';
                ctx.fillRect(fx, fy - 20, 38, 20);
                ctx.fillStyle = '#f8fafc';
                ctx.fillRect(fx + 28, fy - 46, 6, 26);
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(fx + 28, fy - 44, 6, 6);
                ctx.fillRect(fx + 28, fy - 32, 6, 6);
              }
            }
          } else {
            // 地域別ご当地風景（北海道サイロ／雪国はさ掛け＆赤屋根／静岡茶畑／山陰石州赤瓦／南国蘇鉄／里山土蔵）
            for (let t = 0; t < 11; t++) {
              const tx = ((t * 96 - this.scrollDist * 0.58) % (w + 100) + (w + 100)) % (w + 100) - 50;
              const ty = h * 0.74;

              if (mId === 'hokkaido' && t % 3 === 0) {
                // 北海道：赤い三角屋根のレンガサイロと牧舎・牧草ロール
                ctx.fillStyle = '#991b1b';
                ctx.fillRect(tx, ty - 26, 13, 26);
                ctx.fillStyle = '#dc2626';
                ctx.beginPath();
                ctx.moveTo(tx - 2, ty - 26);
                ctx.lineTo(tx + 6.5, ty - 36);
                ctx.lineTo(tx + 15, ty - 26);
                ctx.fill();
                ctx.fillStyle = '#e7e5e4';
                ctx.fillRect(tx + 14, ty - 15, 26, 15);
                ctx.fillStyle = '#b91c1c';
                ctx.fillRect(tx + 12, ty - 19, 30, 5);
              } else if (mId === 'tea' && t % 2 === 0) {
                // 静岡・東海：丸く刈り込まれた緑の茶畑うね＆みかんの樹
                ctx.fillStyle = sky === 'night' ? '#064e3b' : '#15803d';
                for (let r = 0; r < 3; r++) {
                  ctx.beginPath();
                  ctx.arc(tx + r * 14, ty - 4, 9, Math.PI, 0);
                  ctx.fill();
                }
                if (t % 4 === 0 && sky !== 'night') {
                  ctx.fillStyle = '#fb923c';
                  ctx.fillRect(tx + 6, ty - 11, 3, 3);
                  ctx.fillRect(tx + 19, ty - 10, 3, 3);
                }
              } else if (mId === 'snowcountry' && t % 3 === 1 && !env.isSnowy) {
                // 東北・越後・北陸：黄金色の「はさ掛け（稲架掛け）」田んぼ！
                ctx.fillStyle = '#ca8a04';
                ctx.fillRect(tx, ty - 12, 34, 9);
                ctx.strokeStyle = '#713f12';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(tx - 2, ty); ctx.lineTo(tx + 4, ty - 14);
                ctx.moveTo(tx + 36, ty); ctx.lineTo(tx + 30, ty - 14);
                ctx.stroke();
              } else if (t % 3 === 0) {
                // ご当地の民家屋根カラー（石州赤瓦＝赤茶、雪国＝赤トタン、信州＝白壁土蔵、標準＝黒瓦）
                const wallCol = mId === 'highland' ? '#f8fafc' : (sky === 'night' ? '#1e293b' : '#d6d3d1');
                let roofCol = '#292524';
                if (env.isSnowy) roofCol = '#f8fafc';
                else if (mId === 'sekishu') roofCol = '#9a3412';
                else if (mId === 'snowcountry') roofCol = '#b91c1c';

                ctx.fillStyle = wallCol;
                ctx.fillRect(tx, ty - 14, 28, 14);
                ctx.fillStyle = roofCol;
                ctx.beginPath();
                ctx.moveTo(tx - 4, ty - 14);
                ctx.lineTo(tx + 14, ty - 25);
                ctx.lineTo(tx + 32, ty - 14);
                ctx.closePath();
                ctx.fill();
                if (sky !== 'day') {
                  ctx.fillStyle = '#fbbf24';
                  ctx.fillRect(tx + 8, ty - 9, 6, 5);
                }
              } else if (mId === 'southern') {
                // 南四国・南九州：フェニックス（蘇鉄・ヤシ）の葉シルエット
                ctx.fillStyle = '#422006';
                ctx.fillRect(tx + 9, ty - 20, 3.5, 20);
                ctx.strokeStyle = sky === 'night' ? '#064e3b' : '#15803d';
                ctx.lineWidth = 2.2;
                for (const ang of [-2.4, -1.9, -1.2, -0.7]) {
                  ctx.beginPath();
                  ctx.moveTo(tx + 10.5, ty - 20);
                  ctx.quadraticCurveTo(tx + 10.5 + Math.cos(ang) * 10, ty - 26, tx + 10.5 + Math.cos(ang) * 16, ty - 14);
                  ctx.stroke();
                }
              } else {
                // 白樺林・杉木立
                ctx.fillStyle = (env.isSnowy || mId === 'hokkaido') ? '#f1f5f9' : '#422006';
                ctx.fillRect(tx + 8, ty - 18, 3, 18);
                ctx.fillStyle = env.isSnowy ? '#cbd5e1' : (sky === 'night' ? '#064e3b' : '#166534');
                ctx.beginPath();
                ctx.arc(tx + 9.5, ty - 22, 11, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }

        // 踏切（カンカンカン…点滅警報機）
        if (this.crossingX > -80 && this.crossingX < w + 60) {
          const cx = this.crossingX;
          const cy = h * 0.78;
          // 黒と黄色の警報機柱
          ctx.fillStyle = '#facc15';
          ctx.fillRect(cx, cy - 48, 5, 48);
          ctx.fillStyle = '#18181b';
          for (let s = 0; s < 48; s += 10) ctx.fillRect(cx, cy - s, 5, 5);
          // 交互点滅する赤色灯
          const blink = Math.floor(this.viewer.simClock * 6) % 2 === 0;
          ctx.fillStyle = blink ? '#ef4444' : '#450a0a';
          ctx.beginPath(); ctx.arc(cx - 5, cy - 36, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = !blink ? '#ef4444' : '#450a0a';
          ctx.beginPath(); ctx.arc(cx + 10, cy - 36, 4.5, 0, Math.PI * 2); ctx.fill();
        }

        // 国鉄ホーロー駅名標＆駅ホーム縁石（全5,327駅対応：上部の旅番組字幕とも下部の小テーブルとも絶対に重ならない安全高さに配置！）
        if (this.stationSign) {
          const isComp = h < 102;
          const compSideW = Math.max(14, Math.round(w * 0.032));
          const sw = isComp ? 136 : 160;
          const sx = (isComp && this._winBadge)
            ? Math.min(this.stationSign.x, compSideW + 6)
            : this.stationSign.x;
          const topBarH = isComp ? 5 : ((this.carriage === 'limited' || this.carriage === 'shinkansen_0') ? 18 : 13);
          const botTableH = isComp ? 11 : Math.max(30, Math.round(h * 0.155));
          const minSy = isComp ? 8 : (topBarH + 39);
          const sy = Math.max(minSy, Math.min(isComp ? h * 0.18 : h * 0.46, h - botTableH - 50));
          const sh = 46;
          // ホームの石積み縁石と白線
          const platX = sx - 36;
          const platW = sw + 72;
          const platY = sy + sh + 20;
          ctx.fillStyle = sky === 'night' ? '#334155' : '#94a3b8';
          ctx.fillRect(platX, platY, platW, 18);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(platX, platY + 2, platW, 2.5);

          // 駅名標の鉄骨支柱
          ctx.fillStyle = '#475569';
          ctx.fillRect(sx + 20, sy + sh, 4.5, 22);
          ctx.fillRect(sx + sw - 24.5, sy + sh, 4.5, 22);

          // 白ホーロー看板本体＆国鉄紺色枠
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#1e3a8a';
          ctx.lineWidth = 2.6;
          ctx.fillRect(sx, sy, sw, sh);
          ctx.strokeRect(sx, sy, sw, sh);

          // 下段の紺帯
          ctx.fillStyle = '#1e3a8a';
          ctx.fillRect(sx, sy + 30, sw, 16);

          // 当駅名（文字数に応じて自動調整しスマホでも大きく鮮明に！）
          const stLbl = this.stationSign.label;
          const fontPx = stLbl.length >= 6 ? 13.5 : (stLbl.length >= 5 ? 15 : 16.5);
          ctx.fillStyle = '#0f296b';
          ctx.font = `bold ${fontPx}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(stLbl, sx + sw * 0.5, sy + 21);

          // ◀前駅　次駅▶
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 10.5px sans-serif';
          const prevTxt = this.stationSign.prev ? `◀ ${this.stationSign.prev}` : '';
          const nextTxt = this.stationSign.next ? `${this.stationSign.next} ▶` : '';
          if (prevTxt || nextTxt) {
            ctx.textAlign = 'left';
            ctx.fillText(prevTxt, sx + 6, sy + 41.5);
            ctx.textAlign = 'right';
            ctx.fillText(nextTxt, sx + sw - 6, sy + 41.5);
          } else {
            ctx.fillText('日本国有鉄道 1981', sx + sw * 0.5, sy + 41.5);
          }
          ctx.textAlign = 'start';
        }

        // 赤いトラス鉄橋（橋梁通過中）または木製電柱・架線柱（ゆったり流れる近景パララックス）
        if (this.onBridge) {
          ctx.strokeStyle = sky === 'night' ? '#991b1b' : '#dc2626';
          ctx.lineWidth = 5;
          const step = 104;
          const offset = -(this.scrollDist * 1.25) % step;
          ctx.beginPath();
          ctx.moveTo(0, h * 0.14);
          ctx.lineTo(w, h * 0.14);
          ctx.moveTo(0, h * 0.82);
          ctx.lineTo(w, h * 0.82);
          for (let x = offset - step; x < w + step; x += step) {
            ctx.moveTo(x, h * 0.82);
            ctx.lineTo(x + step * 0.5, h * 0.14);
            ctx.lineTo(x + step, h * 0.82);
          }
          ctx.stroke();
        } else {
          // ゆったり流れる架線柱・電信柱
          const poleSpan = 310;
          const px = ((w - (this.scrollDist * 1.15) % poleSpan) + poleSpan) % poleSpan;
          ctx.fillStyle = 'rgba(30, 41, 59, 0.68)';
          for (let x = px - poleSpan; x < w + poleSpan; x += poleSpan) {
            ctx.fillRect(x, h * 0.18, 5, h * 0.68);
            ctx.fillRect(x - 10, h * 0.24, 25, 3);
          }
        }

        // 北国・豪雪地帯の舞い散る粉雪エフェクト
        if (env.isSnowy) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
          for (let f = 0; f < 26; f++) {
            const fx = ((f * 61 - this.scrollDist * (0.9 + (f % 3) * 0.3)) % w + w) % w;
            const fy = ((f * 37 + this.viewer.simClock * (28 + (f % 4) * 10)) % (h * 0.85));
            ctx.beginPath();
            ctx.arc(fx, fy, (f % 2) + 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 5. 昭和の国鉄ボックス席・アルミ窓枠・モケット座席・窓辺の小テーブル＆駅弁・ポリ茶瓶！
      this._drawCabinInteriorFrame(ctx, w, h, state);
    }

    _drawCabinInteriorFrame(ctx, w, h, state) {
      const sp = this.getCarriageSpec();
      const car = sp.id;
      const isCompact = h < 102;
      const sideW = isCompact ? Math.max(14, Math.round(w * 0.032)) : Math.max(24, Math.round(w * ((car === 'limited' || car === 'shinkansen_0') ? 0.040 : 0.06)));
      const topH = isCompact ? 5 : ((car === 'limited' || car === 'shinkansen_0') ? 18 : 13);
      const botH = isCompact ? 10 : Math.max(30, Math.round(h * 0.155));
      const winW = w - sideW * 2;
      const winH = h - topH - botH;

      // 車両別の窓内部ディテール（窓枠を描く前に重ねるパーツ）
      if (car === 'kiha' || car === 'shonan') {
        // 国鉄二段上昇式アルミサッシの中央横桟＆つまみ金具
        const midY = topH + winH * 0.54;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
        ctx.fillRect(sideW, midY, winW, isCompact ? 2 : 3);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(sideW + 14, midY - 3, 9, 5);
        ctx.fillRect(w - sideW - 23, midY - 3, 9, 5);
      } else if (car === 'shinkansen_0') {
        ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
        ctx.fillRect(sideW + 2, topH + 1, winW - 4, 11);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(sideW + 2, topH + 10, winW - 4, 2.2);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(w * 0.5 - 11, topH + 12, 22, 4);
      } else if (car === 'limited') {
        // 485系特急の横型ベネシャンブラインド（上部に少し降りた銀スラット）
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
        ctx.lineWidth = 1.3;
        const maxBy = isCompact ? topH + 10 : topH + 20;
        for (let by = topH + 3; by <= maxBy; by += 4) {
          ctx.beginPath();
          ctx.moveTo(sideW, by);
          ctx.lineTo(w - sideW, by);
          ctx.stroke();
        }
      } else if (car === 'bluetrain') {
        // 24系ブルートレイン：左右に束ねたクリーム色のプリーツカーテン＆銀色の上段寝台ハシゴ！
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.moveTo(sideW, topH);
        ctx.lineTo(sideW + 26, topH);
        ctx.quadraticCurveTo(sideW + 14, topH + winH * 0.5, sideW + 22, topH + winH);
        ctx.lineTo(sideW, topH + winH);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(w - sideW, topH);
        ctx.lineTo(w - sideW - 26, topH);
        ctx.quadraticCurveTo(w - sideW - 14, topH + winH * 0.5, w - sideW - 22, topH + winH);
        ctx.lineTo(w - sideW, topH + winH);
        ctx.closePath();
        ctx.fill();

        // カーテンタッセル帯
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(sideW, topH + winH * 0.55, 19, 5);
        ctx.fillRect(w - sideW - 19, topH + winH * 0.55, 19, 5);

        // 右寄りに立つ折りたたみアルミ製「上段寝台ハシゴ」
        const lx = w - sideW - 48;
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(lx, topH);
        ctx.lineTo(lx, topH + winH);
        ctx.moveTo(lx + 16, topH);
        ctx.lineTo(lx + 16, topH + winH);
        for (let ry = topH + 22; ry < topH + winH; ry += 28) {
          ctx.moveTo(lx, ry);
          ctx.lineTo(lx + 16, ry);
        }
        ctx.stroke();
      } else if (car === 'retro') {
        // 旧型展望客車：重厚なニス塗りチーク材の3連アーチ窓柱（中央の駅名標に一切被らないよう左右17%/83%へ配置）＆真鍮読書灯ランプ！
        const p1 = sideW + winW * 0.17;
        const p2 = sideW + winW * 0.83;
        ctx.fillStyle = '#451a03';
        ctx.fillRect(p1 - 6, topH, 12, winH);
        ctx.fillRect(p2 - 6, topH, 12, winH);

        // 真鍮ブラケットランプの暖かい灯り
        for (const px of [p1, p2]) {
          const ly = topH + (isCompact ? 16 : 28);
          const glow = ctx.createRadialGradient(px, ly, 2, px, ly, 20);
          glow.addColorStop(0, 'rgba(253, 224, 71, 0.85)');
          glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, ly, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(px, ly, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 車内化粧板壁（アッシュグリーン／ベージュ／チーク木目／濃紺）
      ctx.fillStyle = sp.wall;
      ctx.fillRect(0, 0, sideW, h);
      ctx.fillRect(w - sideW, 0, sideW, h);
      ctx.fillRect(0, 0, w, topH);
      ctx.fillRect(0, h - botH, w, botH);

      // 窓枠サッシライン
      ctx.strokeStyle = sp.sash;
      ctx.lineWidth = isCompact ? 2.2 : (car === 'retro' ? 4 : 3);
      ctx.strokeRect(sideW, topH, winW, winH);

      // コンパクトワイプ表示時は小テーブルを省いてパノラマ車窓ガラスを最大限広く見せる！
      if (isCompact) {
        const seatW = Math.max(10, sideW * 0.88);
        const seatTop = h * 0.52;
        ctx.fillStyle = sp.seat;
        ctx.beginPath();
        ctx.roundRect(1, seatTop, seatW + 5, h - seatTop, 4);
        ctx.roundRect(w - seatW - 6, seatTop, seatW + 5, h - seatTop, 4);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(2, seatTop + 1, seatW + 4, 8);
        ctx.fillRect(w - seatW - 6, seatTop + 1, seatW + 4, 8);
        return;
      }

      // 115系湘南色名物：窓枠下の金属製「瓶ジュース栓抜き」金具！
      if (car === 'shonan') {
        const ox = w * 0.5 - 115;
        const oy = h - botH + 5;
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.fillRect(ox, oy, 12, 14);
        ctx.strokeRect(ox, oy, 12, 14);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(ox + 3, oy + 4, 6, 5);
      }

      // 左右のモケットシート背もたれ＆白いヘッドカバー
      const seatW = Math.max(18, sideW * 0.94);
      const seatTop = h * (car === 'bluetrain' ? 0.56 : 0.43);
      ctx.fillStyle = sp.seat;
      ctx.beginPath();
      ctx.roundRect(2, seatTop, seatW + 9, h - seatTop, 6);
      ctx.roundRect(w - seatW - 11, seatTop, seatW + 9, h - seatTop, 6);
      ctx.fill();

      // 白い枕カバー（特急・展望車は上品な白レース風）
      ctx.fillStyle = '#f8fafc';
      const covH = (car === 'shinkansen_0' || car === 'limited' || car === 'retro') ? 20 : 15;
      ctx.fillRect(3, seatTop + 2, seatW + 7, covH);
      ctx.fillRect(w - seatW - 10, seatTop + 2, seatW + 7, covH);

      // 窓下の小テーブル
      const tblW = Math.min(235, w * 0.52);
      const tblX = w * 0.5 - tblW * 0.5;
      const tblY = h - botH + 4;
      ctx.fillStyle = sp.table;
      ctx.strokeStyle = (car === 'limited' || car === 'shinkansen_0') ? '#cbd5e1' : '#b45309';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(tblX, tblY, tblW, botH - 5, 4);
      ctx.fill();
      ctx.stroke();

      // テーブル上の飲み物＆入手済み名物駅弁ラベル
      const ebPart = state.ekiben ? ` ＋ ${state.ekiben.icon}${state.ekiben.name}` : '';
      const tblText = `${sp.drink}${ebPart}`;
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = (car === 'limited' || car === 'shinkansen_0') ? '#1e293b' : '#fef3c7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tblText, w * 0.5, tblY + (botH - 6) * 0.5);
      ctx.textAlign = 'start';
    }

    // 現在の車窓をフィルムカメラで撮影して『旅の写真帖』に保存！（UIテロップ文字を除いた純粋な車窓フィルム写真として現像）
    capturePhoto() {
      if (!this.canvas || !this.visible) return;
      this.viewer.audio.playNotes([[1400, 0, 0.04], [920, 0.04, 0.06]], 'triangle', 0.05);

      const state = this._getCurrentState();
      const env = this._analyzeEnvironment(state.lat, state.lon);

      this._capturingCleanPhoto = true;
      this._renderScene(state, env);
      this._capturingCleanPhoto = false;

      // 軽量サムネイル(320x180)に縮小して保存
      const thumb = document.createElement('canvas');
      thumb.width = 320;
      thumb.height = 180;
      const tctx = thumb.getContext('2d');
      tctx.drawImage(this.canvas, 0, 0, 320, 180);

      // 通常フレーム＋シャッターフラッシュを再描画
      this.flashAlpha = 0.85;
      this._renderScene(state, env);

      // 右下に昭和のデートカメラ風オレンジ日付印字（'81 10 1）！
      tctx.font = 'bold 11px monospace';
      tctx.fillStyle = '#fb923c';
      tctx.fillText("'81 10  1", 248, 170);

      const stLabel = this.data.stations[state.curStationKey]
        ? this.data.stations[state.curStationKey].label
        : state.curStationKey;
      const spotTitle = env.peak
        ? `${stLabel}付近（${env.peak.name}を望む車窓）`
        : (state.isFerry ? `${stLabel}沖・連絡船デッキ` : `${stLabel}付近の車窓`);

      this.photos.unshift({
        id: 'ph_' + Date.now(),
        title: spotTitle,
        sub: state.title,
        dataUrl: thumb.toDataURL('image/jpeg', 0.78),
      });
      if (this.photos.length > 12) this.photos.length = 12;
      this._saveAlbum();

      if (this.viewer.quest && this.viewer.quest.active) {
        this.viewer.quest.onPhotoCaptured(state, env);
      } else if (this.viewer.tour) {
        this.viewer.tour.pushToast(`📷 パシャッ！『${spotTitle}』を旅の写真帖に収めました！（全${this.photos.length}枚）`, 'gold');
        this.viewer.tour.renderBookPane();
      }
      if (this.viewer.tour && this.viewer.quest && this.viewer.quest.active) {
        this.viewer.tour.renderBookPane();
      }
      const btnAlbum = document.getElementById('btnOpenAlbum');
      if (btnAlbum) btnAlbum.textContent = `📷 写真帖(${this.photos.length})`;
    }

    renderAlbumList(container) {
      if (!container) return;
      if (this.photos.length === 0) {
        container.innerHTML = `
          <div class="stat-note-box">
            <h4>📷 旅の写真帖（まだ0枚）</h4>
            <p style="font-size:12px;line-height:1.5;">車窓モードの右上にある <strong>「📷 撮影」</strong> ボタンを押すと、富士山や夕陽の日本海、連絡船デッキなどお気に入りの車窓風景をフィルム写真として12枚までアルバムに残せます！</p>
          </div>
        `;
        return;
      }
      const frag = document.createDocumentFragment();
      const wrap = document.createElement('div');
      wrap.className = 'photo-album-grid';
      for (const ph of this.photos) {
        const card = document.createElement('div');
        card.className = 'photo-card';
        card.innerHTML = `
          <img src="${ph.dataUrl}" alt="${ph.title}" class="photo-img" />
          <div class="photo-caption">
            <strong>${ph.title}</strong>
            <span>${ph.sub}</span>
          </div>
        `;
        wrap.appendChild(card);
      }
      frag.appendChild(wrap);
      container.innerHTML = '';
      container.appendChild(frag);
    }
  }

  window.SCENIC_PRESETS = SCENIC_PRESETS;
  window.TrainWindowView = TrainWindowView;
})();
