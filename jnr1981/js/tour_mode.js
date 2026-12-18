// 『昭和56年・全国2万キロ乗りつぶし周遊モード』ゲームエンジン・駅弁26選・記念硬券24選
(function () {
  'use strict';

  const SAVE_KEY = 'jnr1981_tour_save_v1';

  // 昭和56年（1981年）全国名物駅弁コレクション（全26種）
  const EKIBEN_LIST = [
    { id: 'eb_01', st: '森', name: 'いかめし', region: '北海道', icon: '🦑', desc: '函館本線・森駅（阿部商店）。餅米を詰めたスルメイカを秘伝の甘辛ダレで炊き上げた北海道駅弁の横綱！' },
    { id: 'eb_02', st: '長万部', name: 'かにめし', region: '北海道', icon: '🦀', desc: '室蘭本線分岐・長万部駅（かなや）。噴火湾の毛ガニほぐし身を炒り煮にした香ばしい逸品。' },
    { id: 'eb_03', st: '釧路', name: 'いわしほっかぶり寿司', region: '北海道', icon: '🍣', desc: '根室本線・釧路駅。酢締めイワシの上に薄切り大根の甘酢漬けを乗せた道東の名物寿司。' },
    { id: 'eb_04', st: '稚内', name: '最北端うにめし', region: '北海道', icon: '🦔', desc: '宗谷本線終着・稚内駅。利尻・礼文の海を望みながら味わう磯の香り満点のウニ弁当。' },
    { id: 'eb_05', st: '厚床', name: 'ほたて弁当', region: '北海道', icon: '🐚', desc: '根室本線と標津線が交わる厚床駅。オホーツク・根室海峡の大粒ホタテを贅沢に使用。' },
    { id: 'eb_06', st: '八戸', name: '八戸小唄寿司', region: '東北', icon: '🍱', desc: '東北本線・八戸線接続駅。紅鮭と〆サバの押し寿司を付属の竹バサミで切り分けて食べる粋な駅弁。' },
    { id: 'eb_07', st: '大館', name: '鶏めし', region: '東北', icon: '🐓', desc: '奥羽本線・花輪線の大館駅（花善）。比内地鶏の旨味ダシで炊いたご飯と甘辛鶏煮の黄金コンビ！' },
    { id: 'eb_08', st: '盛岡', name: '鮭はらこめし', region: '東北', icon: '🐟', desc: '東北の要衝・盛岡駅。三陸産の秋鮭と輝くイクラを敷き詰めた北東北の宝石箱。' },
    { id: 'eb_09', st: '仙台', name: '網焼き牛たん弁当', region: '東北', icon: '🥩', desc: '仙台駅の名物。香ばしく焼き上げた厚切り牛たんと麦飯が旅の疲れを癒やす。' },
    { id: 'eb_10', st: '米沢', name: '牛肉弁当（米沢牛）', region: '東北', icon: '🐄', desc: '奥羽本線・板谷峠を越えた米沢駅の看板駅弁。甘辛い秘伝ダレの米沢牛そぼろと薄切り肉が絶品。' },
    { id: 'eb_11', st: '郡山', name: '海苔のりべん', region: '東北', icon: '🍙', desc: '磐越西線・東線が交わる郡山駅（福豆屋）。二段重ねの海苔とおかかの丁寧な手仕事弁当。' },
    { id: 'eb_12', st: '横川', name: '峠の釜めし', region: '関東・上信越', icon: '🍲', desc: '信越本線・横川駅（おぎのや）。碓氷峠EF63重連連結の停車時間に窓から買い求めた益子焼の温かい釜めし！' },
    { id: 'eb_13', st: '高崎', name: 'だるま弁当', region: '関東・上信越', icon: '🏮', desc: '上越・信越の分岐点・高崎駅。真っ赤な縁起だるま容器に山の幸がぎっしり詰まった名作。' },
    { id: 'eb_14', st: '千葉', name: '万葉軒ジャンボかつ弁当', region: '関東・上信越', icon: '🐷', desc: '房総各線の起点・千葉駅。黄色い掛け紙で親しまれたソース香る昭和の定番トンカツ弁当。' },
    { id: 'eb_15', st: '大船', name: '鯵の押寿し', region: '関東・上信越', icon: '🐟', desc: '東海道・横須賀線分岐の大船駅（大船軒）。大正2年誕生、相模湾の小鯵を使った伝統の押し寿司。' },
    { id: 'eb_16', st: '静岡', name: '元祖鯛めし', region: '東海・北陸', icon: '🐠', desc: '東海道本線・静岡駅（東海軒）。明治30年から愛される甘い鯛そぼろのロングセラー。' },
    { id: 'eb_17', st: '富山', name: 'ますのすし', region: '東海・北陸', icon: '🎋', desc: '北陸本線・富山駅（源）。青竹と笹の葉で包まれた丸い曲げわっぱを開く瞬間の高揚感は唯一無二！' },
    { id: 'eb_18', st: '福井', name: '越前かにめし', region: '東海・北陸', icon: '🦀', desc: '北陸本線・福井駅（番匠本店）。セイコガニの卵巣・味噌を炊き込んだご飯にズワイガニを満載。' },
    { id: 'eb_19', st: '松阪', name: '元祖特撰牛肉弁当', region: '関西', icon: '🥩', desc: '紀勢本線・名松線・参宮線が集う松阪駅（あら竹）。明治28年創業の貫禄を誇る黒毛和牛駅弁。' },
    { id: 'eb_20', st: '三ノ宮_神戸', name: '神戸の肉めし', region: '関西', icon: '🍛', desc: '東海道本線と山陽本線の境界・神戸エリア。ハイカラな港町ならではの洋風牛めし駅弁。' },
    { id: 'eb_21', st: '米子', name: '吾左衛門鮓', region: '中国', icon: '🍣', desc: '山陰本線・境線・伯備線の要衝・米子駅。肉厚の寒鯖と北海道産真昆布で巻いた江戸期伝来の棒寿司。' },
    { id: 'eb_22', st: '宮島口', name: 'あなごめし', region: '中国', icon: '🍱', desc: '宮島連絡船乗り場前・宮島口駅（うえの）。明治34年創業、アラの出汁で炊いたご飯と香ばしい焼き穴子！' },
    { id: 'eb_23', st: '高松', name: '連絡船讃岐うどん', region: '四国', icon: '🍜', desc: '宇高連絡船デッキと高松桟橋ホームの名物！瀬戸内の潮風を浴びながらすする熱々のいりこ出汁うどん。' },
    { id: 'eb_24', st: '折尾', name: 'かしわめし', region: '九州', icon: '🐔', desc: '鹿児島本線と筑豊本線が立体交差する折尾駅（東筑軒）。ホーム立ち売りの掛け声が響いた北九州の魂！' },
    { id: 'eb_25', st: '人吉', name: '栗めし・鮎ずし', region: '九州', icon: '🌰', desc: '肥薩線と湯前線の接続駅・人吉（人吉駅弁やまぐち）。赤い栗型容器の大粒栗めしと清流球磨川の鮎寿司。' },
    { id: 'eb_26', st: '西鹿児島', name: 'さつま黒豚弁当', region: '九州', icon: '🐖', desc: 'ブルートレイン『富士』『はやぶさ』の終着・西鹿児島駅。桜島を望む南国の甘辛黒豚角煮弁当。' },
  ];

  // 国鉄記念B型硬券きっぷ・到達証コレクション（全24種）
  const TICKET_STAMPS = [
    { id: 'tk_01', st: '稚内', title: '稚内駅 入場券', badge: '日本最北端', line: '宗谷本線', serial: '0001', desc: '北緯45度25分、線路が北の海へ途切れる日本最北端の終着駅。' },
    { id: 'tk_02', st: '根室', title: '根室駅 入場券', badge: '日本最東端', line: '根室本線', serial: '0002', desc: '朝日に一番近い街・納沙布岬の玄関口。滝川から443.8kmを走り抜いた証。' },
    { id: 'tk_03', st: '平戸口', title: '平戸口駅 入場券', badge: '日本最西端', line: '松浦線', serial: '0003', desc: '平戸瀬戸を望む国鉄最西端の駅（現・たびら平戸口駅）。' },
    { id: 'tk_04', st: '枕崎', title: '枕崎駅 入場券', badge: '日本最南端終着', line: '指宿枕崎線', serial: '0004', desc: '薩摩富士・開聞岳を回り込み辿り着く本土最南端の終着駅！' },
    { id: 'tk_05', st: '野辺山', title: '野辺山駅 入場券', badge: '国鉄最高地点', line: '小海線', serial: '1375', desc: '標高1,345.67m（最高地点1,375m）八ヶ岳高原の雲の上の駅。' },
    { id: 'tk_06', st: '愛国', title: '愛国 ➔ 幸福 乗車券', badge: '伝説の縁起切符', line: '広尾線', serial: '7777', desc: '「愛の国から幸福へ」で全国で1,000万枚以上売れた昭和最大のブーム硬券！' },
    { id: 'tk_07', st: '北進', title: '北進駅 到達証', badge: '廃止第1号終着', line: '白糠線', serial: '1983', desc: '1983年10月に特定地方交通線の廃止第1号となった白糠線の最奥終着駅。' },
    { id: 'tk_08', st: '仁宇布', title: '仁宇布駅 入場券', badge: '赤字日本一伝説', line: '美幸線', serial: '2120', desc: '営業係数4,700超を記録し「日本一の赤字線」として全国に名を馳せた終着駅。' },
    { id: 'tk_09', st: '十勝三股', title: '十勝三股駅 到達証', badge: '原生林の秘境', line: '士幌線', serial: '0783', desc: 'タウシュベツ川橋梁を越え大雪山系の樹海奥深くへ達した幻の終着駅。' },
    { id: 'tk_10', st: '朱鞠内', title: '朱鞠内駅 入場券', badge: '厳冬−41.2℃', line: '深名線', serial: '0412', desc: '豪雪のため特定地交線から除外され生き残った極寒の湖畔駅。' },
    { id: 'tk_11', st: '函館', title: '青函連絡船 乗船証', badge: '津軽海峡横断', line: '青函航路', serial: '0113', desc: 'ドラの音とテープに見送られ、津軽海峡113kmを渡った国鉄連絡船の証。' },
    { id: 'tk_12', st: '大畑', title: '大畑駅 入場券', badge: '本州最北盲腸線', line: '大畑線', serial: '0180', desc: '恐山と津軽海峡に近い下北半島の漁港町を結んだ終着駅。' },
    { id: 'tk_13', st: '熱塩', title: '熱塩駅 入場券', badge: '1日3往復の駅', line: '日中線', serial: '0116', desc: '朝・昼・夕の1日3往復のみ客車列車が走った会津の名盲腸線。' },
    { id: 'tk_14', st: '横川', title: '碓氷峠66.7‰ 通過証', badge: '急勾配の聖地', line: '信越本線', serial: '0667', desc: 'EF63形電気機関車の重連補機に押し上げられ越えた天下の険・横軽区間！' },
    { id: 'tk_15', st: '三保', title: '三保駅 入場券', badge: '客貨混合列車', line: '清水港線', serial: '0083', desc: '羽衣の松に近い港町へDD13機関車が貨車と旧型客車を牽いた名物路線。' },
    { id: 'tk_16', st: '珠洲_蛸島', title: '蛸島駅 到達証', badge: '奥能登最果て', line: '能登線', serial: '0611', desc: '恋路海岸を抜け能登半島の先端・珠洲蛸島まで伸びていた61.1kmの終点。' },
    { id: 'tk_17', st: '天橋立_峰山', title: '天橋立・峰山 入場券', badge: '日本三景鉄路', line: '宮津線', serial: '0836', desc: '由良川鉄橋と天橋立の松並木を駆け抜けた丹後半島縦貫線。' },
    { id: 'tk_18', st: '大社', title: '大社駅 入場券', badge: '宮殿造り名駅舎', line: '大社線', serial: '0075', desc: '出雲大社参拝の特別列車が発着した国の重要文化財・旧大社駅。' },
    { id: 'tk_19', st: '備後落合', title: '備後落合駅 乗換証', badge: '中国山地の秘境', line: '芸備・木次線', serial: '1935', desc: 'おろち三段スイッチバックを登り詰めた山奥で急行『ちどり』が交差した要衝！' },
    { id: 'tk_20', st: '堀江', title: '仁堀連絡船 乗船証', badge: '昭和57年廃止航路', line: '仁堀航路', serial: '1982', desc: '1982年6月に姿を消した安芸（仁方）〜伊予（堀江）70kmの幻の国鉄航路！' },
    { id: 'tk_21', st: '小松島', title: '小松島駅 入場券', badge: '国鉄最短1.9km', line: '小松島線', serial: '0019', desc: '中田〜小松島わずか1.9km！国鉄で最も短い営業路線だった港駅。' },
    { id: 'tk_22', st: '宇野', title: '宇高連絡船 乗船証', badge: '瀬戸内の大動脈', line: '宇高航路', serial: '0018', desc: '寝台特急『瀬戸』と四国特急群を1時間で繋いだ宇野〜高松の黄金航路。' },
    { id: 'tk_23', st: '高千穂', title: '高千穂駅 入場券', badge: '東洋一105m鉄橋', line: '高千穂線', serial: '0501', desc: '水面から105mの雲海鉄橋・高千穂橋梁を渡り神話の里へ至った終着駅。' },
    { id: 'tk_24', st: '古江_鹿屋', title: '古江・鹿屋 通過証', badge: '大隅半島98.3km', line: '大隅線', serial: '0983', desc: '志布志から鹿屋・桜島口を経て国分まで錦江湾岸を走破した長大ローカル線。' },
  ];

  function canonicalEdgeKey(a, b) {
    return a <= b ? `${a}|${b}` : `${b}|${a}`;
  }

  class TourModeController {
    constructor(viewer) {
      this.viewer = viewer;
      this.data = window.JNR_1981_DATA;
      this.allSt = window.JNR_1981_ALL_STATIONS || null;
      this.active = false;
      this.autoTour = false;
      this.bookSubTab = 'tickets'; // 'tickets' | 'ekiben' | 'album' | 'regions'

      // ネットワーク隣接リスト構築（st -> [{ to, edgeKey, degLen }]）
      this.adj = {};
      this._buildGraph();
      this.followHometown = false;
      this.autoTransfer = false;
      this.transferWaitTimer = 0;
      this.lastArrivedFromHub = null;
      this.reservedTransfer = null;

      // 全5,314駅ごとの所属全路線インデックス構築（乗換駅も複数路線すべて取得可能！）
      this.stationLines = {};
      if (this.allSt && this.allSt.lineSeq) {
        for (const [lidStr, seq] of Object.entries(this.allSt.lineSeq)) {
          const lid = Number(lidStr);
          for (let i = 0; i < seq.length; i++) {
            const sIdx = seq[i];
            if (!this.stationLines[sIdx]) this.stationLines[sIdx] = [];
            if (!this.stationLines[sIdx].includes(lid)) this.stationLines[sIdx].push(lid);
          }
        }
      }

      // セーブデータまたは初期状態
      this.currentStation = '東京';
      this.currentSubStation = { idx: -1, name: '東京', prevName: '', nextName: '' };
      this.visitedStations = new Set(['東京']);
      this.riddenEdges = new Set();
      this.completedLines = new Set();
      this.gotEkiben = new Set();
      this.gotTickets = new Set();

      // 現在進行中の移動アニメーションキュー
      this.tripQueue = []; // [{ from, to, edgeKey, pts, totalDeg, cum, stopFrac, stopStObj }]
      this.curLeg = null;
      this.legProgress = 0;
      this.playerLat = this.data.stations['東京'].lat;
      this.playerLon = this.data.stations['東京'].lon;
      this.playerAngle = 0;

      this._loadSave();
      if (this.data.stations[this.currentStation]) {
        this.currentSubStation.name = this.data.stations[this.currentStation].label;
      }
      this._recomputeCompletedLines(true);
    }

    // 新幹線だけの区間（東京〜新横浜など）は0系、在来線の区間では0系に乗らない（自動で車両を合わせ、降りたら元の車両に戻す）
    _syncCarForLeg(leg) {
      const wv = this.viewer && this.viewer.windowView;
      if (!leg || !wv || !wv.setCarriage) return;
      if (!this._shinEdgeSet) {
        this._shinEdgeSet = new Set(); this._railEdgeSet = new Set();
        for (const ln of this.data.lines) for (const ek of (ln.edgeKeys || [])) (ln.cat === 'shinkansen' ? this._shinEdgeSet : this._railEdgeSet).add(ek);
      }
      const shinOnly = this._shinEdgeSet.has(leg.edgeKey) && !this._railEdgeSet.has(leg.edgeKey);
      if (shinOnly && wv.carriage !== 'shinkansen_0') { this._carBeforeShin = wv.carriage; wv.setCarriage('shinkansen_0', true); if (this.pushToast) this.pushToast('🚅 ここは新幹線だけの線路なので、0系新幹線に乗りかえます', 'complete'); }
      else if (!shinOnly && wv.carriage === 'shinkansen_0' && this._shinEdgeSet.size && !this._shinEdgeSet.has(leg.edgeKey)) {
        wv.setCarriage(this._carBeforeShin && this._carBeforeShin !== 'shinkansen_0' ? this._carBeforeShin : 'limited', true);
        this._carBeforeShin = null;
        if (this.pushToast) this.pushToast('🚃 在来線の区間なので、0系新幹線から在来線の列車に乗りかえます', 'complete');
      }
    }

    _buildGraph() {
      for (const k of Object.keys(this.data.stations)) {
        this.adj[k] = [];
      }
      const seenPairs = new Set();
      for (const ln of this.data.lines) {
        ln.edgeKeys = [];
        for (const seg of ln.segs) {
          for (let i = 0; i < seg.length - 1; i++) {
            const u = seg[i];
            const v = seg[i + 1];
            const ek = canonicalEdgeKey(u, v);
            if (!ln.edgeKeys.includes(ek)) ln.edgeKeys.push(ek);
            if (!seenPairs.has(ek)) {
              seenPairs.add(ek);
              const rawPts = this.data.edgePaths[ek] || [
                [this.data.stations[u].lat, this.data.stations[u].lon],
                [this.data.stations[v].lat, this.data.stations[v].lon],
              ];
              let degLen = 0;
              for (let k = 0; k < rawPts.length - 1; k++) {
                degLen += Math.hypot(rawPts[k + 1][0] - rawPts[k][0], (rawPts[k + 1][1] - rawPts[k][1]) * 0.793);
              }
              degLen = Math.max(0.02, degLen);
              this.adj[u].push({ to: v, edgeKey: ek, degLen });
              this.adj[v].push({ to: u, edgeKey: ek, degLen });
            }
          }
        }
      }
    }

    _loadSave() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const obj = JSON.parse(raw);
        if (obj.currentStation && this.data.stations[obj.currentStation]) {
          this.currentStation = obj.currentStation;
          this.playerLat = this.data.stations[this.currentStation].lat;
          this.playerLon = this.data.stations[this.currentStation].lon;
        }
        if (Array.isArray(obj.visitedStations)) this.visitedStations = new Set(obj.visitedStations);
        if (Array.isArray(obj.riddenEdges)) this.riddenEdges = new Set(obj.riddenEdges);
        if (Array.isArray(obj.gotEkiben)) this.gotEkiben = new Set(obj.gotEkiben);
        if (Array.isArray(obj.gotTickets)) this.gotTickets = new Set(obj.gotTickets);
      } catch (_e) {
        // ignore storage errors
      }
    }

    save() {
      try {
        const payload = {
          currentStation: this.currentStation,
          visitedStations: Array.from(this.visitedStations),
          riddenEdges: Array.from(this.riddenEdges),
          gotEkiben: Array.from(this.gotEkiben),
          gotTickets: Array.from(this.gotTickets),
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      } catch (_e) {
        // ignore
      }
    }

    resetProgress(startStation = '東京') {
      this.tripQueue = [];
      this.curLeg = null;
      this.autoTour = false;
      this.currentStation = startStation;
      this.visitedStations = new Set([startStation]);
      this.riddenEdges = new Set();
      this.completedLines = new Set();
      this.gotEkiben = new Set();
      this.gotTickets = new Set();
      const st = this.data.stations[startStation];
      this.playerLat = st.lat;
      this.playerLon = st.lon;
      this._checkStationCollectibles(startStation, false);
      this.save();
      this.refreshUI();
      this.viewer.flyTo(st.lat, st.lon, 135);
      this.pushToast(`🚉 ${st.label}駅から昭和56年・全国乗りつぶしの旅を出発します！`, 'gold');
    }

    isEdgeRidden(u, v) {
      return this.riddenEdges.has(canonicalEdgeKey(u, v));
    }

    isLineComplete(ln) {
      return this.completedLines.has(ln.id);
    }

    getLineProgressRatio(ln) {
      if (!ln.edgeKeys || ln.edgeKeys.length === 0) return 0;
      // v15.78d3 区間の長さで重みづけ（短い区間1つで長い線の何割も塗られないように）
      if (!this._edgeLen) { this._edgeLen = {}; for (const u in this.adj) for (const e of this.adj[u]) this._edgeLen[e.edgeKey] = e.degLen; }
      let done = 0, all = 0;
      for (const ek of ln.edgeKeys) {
        const w = this._edgeLen[ek] > 0 ? this._edgeLen[ek] : 1;
        all += w;
        if (this.riddenEdges.has(ek)) done += w;
      }
      return all > 0 ? done / all : 0;
    }

    getStats() {
      let compLines = 0;
      let riddenKm = 0;
      let totalKm = 0;
      let spComp = 0;
      for (const ln of this.data.lines) {
        totalKm += ln.km;
        const ratio = this.getLineProgressRatio(ln);
        riddenKm += ln.km * ratio;
        if (ratio >= 0.999) {
          compLines++;
          if (['sp1', 'sp2', 'sp3'].includes(ln.cat)) spComp++;
        }
      }
      const pct = totalKm > 0 ? (riddenKm / totalKm) * 100 : 0;
      let rank = '週末の鈍行旅人';
      if (compLines >= this.data.lines.length) rank = '🏆 昭和56年・国鉄全線完全制覇王';
      else if (pct >= 80) rank = '👑 いい日旅立ち・鉄路の覇者';
      else if (pct >= 50) rank = '🌙 ブルートレイン全国踏破者';
      else if (pct >= 25) rank = '🎫 ワイド周遊券の達人';
      else if (pct >= 8) rank = '🚃 急行列車トラベラー';

      return {
        compLines,
        totalLines: this.data.lines.length,
        riddenKm,
        totalKm,
        pct,
        spComp,
        ekibenCount: this.gotEkiben.size,
        ekibenTotal: EKIBEN_LIST.length,
        ticketCount: this.gotTickets.size,
        ticketTotal: TICKET_STAMPS.length,
        rank,
      };
    }

    _recomputeCompletedLines(silent) {
      const inChase = !!(this.viewer && this.viewer.chase && this.viewer.chase.active && !this.viewer.chase.finished);
      const quiet = silent || inChase;
      const prevSpCount = Array.from(this.completedLines).filter((id) => {
        const l = this.data.lines[id - 1];
        return l && ['sp1', 'sp2', 'sp3'].includes(l.cat);
      }).length;
      const prevTotal = this.completedLines.size;

      for (const ln of this.data.lines) {
        if (this.completedLines.has(ln.id)) continue;
        if (ln.edgeKeys.every((ek) => this.riddenEdges.has(ek))) {
          this.completedLines.add(ln.id);
          if (!quiet) {
            this.pushToast(`💮 ${ln.name}（${ln.km.toFixed(1)}km）を完乗！`, 'complete');
          }
        }
      }

      if (!quiet) {
        const nowSpCount = Array.from(this.completedLines).filter((id) => {
          const l = this.data.lines[id - 1];
          return l && ['sp1', 'sp2', 'sp3'].includes(l.cat);
        }).length;
        if (prevSpCount < 83 && nowSpCount === 83) {
          this.viewer.audio.playLimitedChime();
          this.pushToast('🎊 快挙！特定地方交通線 全83線（3,153km）を完全踏破しました！！', 'gold');
        }
        if (prevTotal < this.data.lines.length && this.completedLines.size === this.data.lines.length) {
          this.viewer.audio.playLimitedChime();
          this.pushToast(`🏆 祝・昭和56年 国鉄全${this.data.lines.length}路線 完全乗りつぶし達成！！`, 'gold');
          this.autoTour = false;
        }
      }
    }

    // ネットワーク上の最短経路探索（未乗区間を少し優遇して自然に新ルートを通る）
    findStationChain(src, dst) {
      if (src === dst) return [src];
      const dist = { [src]: 0 };
      const prev = {};
      const visited = new Set();
      // 軽量ダイクストラ（604頂点なので配列スキャンでも<0.3ms）
      const queue = [src];

      while (queue.length > 0) {
        let bestIdx = 0;
        for (let i = 1; i < queue.length; i++) {
          if (dist[queue[i]] < dist[queue[bestIdx]]) bestIdx = i;
        }
        const u = queue.splice(bestIdx, 1)[0];
        if (u === dst) break;
        if (visited.has(u)) continue;
        visited.add(u);

        const dU = dist[u];
        const edges = this.adj[u] || [];
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          // 予算やりくり旅・逃走チェイス中は純粋最短距離、さらに逃走チェイス中は追跡班（鬼）がいる危険路線を迂回して裏道を引く！
          const cCtrl = (this.viewer && this.viewer.chase && this.viewer.chase.active && !this.viewer.chase.finished)
            ? this.viewer.chase
            : null;
          const isGame = !!(
            cCtrl ||
            (this.viewer && this.viewer.quest && this.viewer.quest.active && !this.viewer.quest.finished)
          );
          let w = (!isGame && !this.riddenEdges.has(e.edgeKey)) ? e.degLen * 0.72 : e.degLen;
          if (cCtrl && cCtrl.huntersReleased && this.data.stations[e.to]) {
            const stTo = this.data.stations[e.to];
            for (const h of cCtrl.hunters) {
              const hd = Math.hypot(stTo.lat - h.lat, (stTo.lon - h.lon) * 0.80);
              if (hd < 0.36) w += (0.40 - hd) * 7.5;
            }
          }
          const nd = dU + w;
          if (nd < (dist[e.to] ?? 1e18)) {
            dist[e.to] = nd;
            prev[e.to] = u;
            queue.push(e.to);
          }
        }
      }

      if (!(dst in prev)) return [src];
      const chain = [];
      let cur = dst;
      while (cur) {
        chain.push(cur);
        cur = prev[cur];
      }
      chain.reverse();
      return chain;
    }

    // 指定駅へ乗車出発
    embarkToStation(targetSt) {
      if (!this.data.stations[targetSt]) return;
      const startSt = this.curLeg ? this.curLeg.to : this.currentStation;
      const chain = this.findStationChain(startSt, targetSt);
      if (chain.length < 2) {
        this.pushToast(`📍 すでに ${this.data.stations[targetSt].label}駅 に滞在中です`, 'info');
        return;
      }
      this._enqueueStationChain(chain);
      this.viewer.audio.playLocalChime();
    }

    // 指定路線を端から端まで完乗するルートを組んで出発
    embarkCompleteLine(ln) {
      if (!ln) return;
      let cursor = this.curLeg ? this.curLeg.to : this.currentStation;
      const fullChain = [cursor];

      // 路線内の未乗セグメントを優先収集（全乗済ならメイン区間を再走）
      const pendingSegs = [];
      for (const seg of ln.segs) {
        const hasUnridden = seg.some((st, i) => i < seg.length - 1 && !this.isEdgeRidden(st, seg[i + 1]));
        if (hasUnridden || this.isLineComplete(ln)) {
          pendingSegs.push(seg);
        }
      }
      if (pendingSegs.length === 0) pendingSegs.push(ln.segs[0]);

      for (const seg of pendingSegs) {
        const firstSt = seg[0];
        const lastSt = seg[seg.length - 1];
        const chainToFirst = this.findStationChain(cursor, firstSt);
        const chainToLast = this.findStationChain(cursor, lastSt);

        if (chainToFirst.length <= chainToLast.length) {
          for (let i = 1; i < chainToFirst.length; i++) fullChain.push(chainToFirst[i]);
          for (let i = 1; i < seg.length; i++) fullChain.push(seg[i]);
          cursor = lastSt;
        } else {
          for (let i = 1; i < chainToLast.length; i++) fullChain.push(chainToLast[i]);
          for (let i = seg.length - 2; i >= 0; i--) fullChain.push(seg[i]);
          cursor = firstSt;
        }
      }

      if (fullChain.length >= 2) {
        this._enqueueStationChain(fullChain, true);
        if (ln.cat === 'ferry') this.viewer.audio.playFerryHorn();
        else if (ln.cat === 'trunk') this.viewer.audio.playLimitedChime();
        else this.viewer.audio.playLocalChime();
      }
    }

    // 1タップで「現在地から最も近い未乗路線（盲腸線・特定地交優先）」を見つけて出発！
    embarkNextNearbyUnridden(silentStart) {
      const origin = this.curLeg ? this.curLeg.to : this.currentStation;
      const origCoord = this.data.stations[origin];

      let bestLine = null;
      let bestScore = 1e18;

      for (const ln of this.data.lines) {
        if (this.isLineComplete(ln)) continue;
        // 路線内の最も近い駅との概算距離
        let minDeg = 1e18;
        for (const stKey of ln.stations) {
          const s = this.data.stations[stKey];
          const d = Math.hypot(s.lat - origCoord.lat, (s.lon - origCoord.lon) * 0.793);
          if (d < minDeg) minDeg = d;
        }
        // すぐそばの盲腸線・特定地交線を取りこぼさないようボーナス補正
        let factor = 1.0;
        if (['sp1', 'sp2', 'sp3'].includes(ln.cat) && minDeg < 1.2) factor = 0.68;
        else if (ln.stations.length <= 3 && minDeg < 0.8) factor = 0.72;
        const score = minDeg * factor;
        if (score < bestScore) {
          bestScore = score;
          bestLine = ln;
        }
      }

      if (!bestLine) {
        this.autoTour = false;
        this.pushToast(`🏆 すべての路線（${this.data.lines.length}線）を完乗済みです！おめでとうございます！`, 'gold');
        this.refreshUI();
        return;
      }

      if (!silentStart) {
        this.pushToast(`🚃 次の目標：『${bestLine.name}』（${bestLine.region}）へ向かいます！`, 'info');
      }
      this.embarkCompleteLine(bestLine);
    }

    // 全5,314駅の任意の駅から旅を出発（地元駅や秘境駅へ直接ワープ出発！）
    warpToAnyStation(stIdx) {
      if (!this.allSt || !this.allSt.all[stIdx]) return;
      const [name, lat, lon, _lid, anchor, t1000] = this.allSt.all[stIdx];
      this.tripQueue = [];
      this.curLeg = null;
      this.legProgress = 0;
      this.autoTour = false;
      this.playerLat = lat;
      this.playerLon = lon;
      if (t1000 === -1 && this.data.stations[anchor]) {
        this.currentStation = anchor;
      } else if (anchor && anchor.includes('|')) {
        const [u, v] = anchor.split('|');
        this.currentStation = t1000 < 500 ? u : v;
      }
      this.visitedStations.add(this.currentStation);
      this.currentSubStation = { idx: stIdx, name, prevName: '', nextName: '' };
      this._checkStationCollectibles(this.currentStation, false);
      this.save();
      this.refreshUI();
      this.viewer.flyTo(lat, lon, 175);
      this.pushToast(`📍 ${name}駅 に降り立ちました！`, 'gold');
    }

    // 任意の駅座標を特定路線の折れ線へ投影し、(segIdx, edgeIdx, frac) を返す
    _projectOnLine(stIdx, ln) {
      const s = this.allSt && this.allSt.all[stIdx];
      if (!s || !ln) return null;
      const [, lat, lon] = s;
      const cosLat = 0.793;
      const px = lon * cosLat, py = lat;
      let best = null;

      for (let sIdx = 0; sIdx < ln.segs.length; sIdx++) {
        const seg = ln.segs[sIdx];
        for (let m = 0; m < seg.length - 1; m++) {
          const u = seg[m], v = seg[m + 1];
          const ek = canonicalEdgeKey(u, v);
          let pts = this.data.edgePaths[ek];
          if (pts) pts = u <= v ? pts : pts.slice().reverse();
          else pts = [[this.data.stations[u].lat, this.data.stations[u].lon], [this.data.stations[v].lat, this.data.stations[v].lon]];

          let total = 0;
          const lens = [];
          for (let i = 0; i < pts.length - 1; i++) {
            const d = Math.hypot(pts[i + 1][0] - pts[i][0], (pts[i + 1][1] - pts[i][1]) * cosLat);
            lens.push(d);
            total += d;
          }
          total = Math.max(1e-6, total);

          let acc = 0;
          for (let i = 0; i < pts.length - 1; i++) {
            const ax = pts[i][1] * cosLat, ay = pts[i][0];
            const bx = pts[i + 1][1] * cosLat, by = pts[i + 1][0];
            const dx = bx - ax, dy = by - ay;
            const l2 = dx * dx + dy * dy;
            const uProj = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
            const dist = Math.hypot(px - (ax + uProj * dx), py - (ay + uProj * dy));
            if (!best || dist < best.dist) {
              best = { segIdx: sIdx, m, frac: (acc + uProj * lens[i]) / total, dist };
            }
            acc += lens[i];
          }
        }
      }
      return best;
    }

    // 指定駅の所属全路線と「上り（起点方面）／下り（終点方面）」の行き先名・発車可否を返す
    getStationDirections(stIdx) {
      if (!this.allSt || !this.allSt.all[stIdx]) return [];
      const s = this.allSt.all[stIdx];
      const normSt = (nm) => String(nm || '').replace(/駅$/, '').replace(/ケ/g, 'ヶ').replace(/ノ/g, '之');
      const curNorm = normSt(s[0]);
      let lids = this.stationLines[stIdx] ? this.stationLines[stIdx].slice() : [];
      if (lids.length === 0 && s[3] > 0) lids = [s[3]];

      const out = [];
      for (const lid of lids) {
        const ln = this.data.lines[lid - 1];
        if (!ln) continue;
        const proj = this._projectOnLine(stIdx, ln);
        if (!proj) continue;
        const seg = ln.segs[proj.segIdx];
        const isLoop = seg[0] === seg[seg.length - 1];
        const rawUp = this.data.stations[seg[0]] ? this.data.stations[seg[0]].label : seg[0];
        const rawDown = this.data.stations[seg[seg.length - 1]] ? this.data.stations[seg[seg.length - 1]].label : seg[seg.length - 1];
        let upLabel = rawUp;
        let downLabel = rawDown;
        let shortUp = rawUp;
        let shortDown = rawDown;
        if (ln.name === '山手線') {
          upLabel = '内回り（東京・渋谷方面）';
          downLabel = '外回り（新宿・池袋方面）';
          shortUp = '内回り';
          shortDown = '外回り';
        } else if (ln.name === '大阪環状線') {
          upLabel = '内回り（西九条・天王寺方面）';
          downLabel = '外回り（京橋・鶴橋方面）';
          shortUp = '内回り';
          shortDown = '外回り';
        } else {
          upLabel = `${rawUp} 方面`;
          downLabel = `${rawDown} 方面`;
        }
        const atStart = !isLoop && ((proj.m === 0 && proj.frac <= 0.04) || curNorm === normSt(rawUp));
        const atEnd = !isLoop && ((proj.m === seg.length - 2 && proj.frac >= 0.96) || curNorm === normSt(rawDown));
        const canUp = isLoop || !atStart;
        const canDown = isLoop || !atEnd;
        out.push({ line: ln, upLabel, downLabel, shortUp, shortDown, canUp, canDown });
      }
      return out;
    }

    // 好きな駅(stIdx)から指定路線(lineId)の「上り('up')」または「下り('down')」へ1タップ発車！
    startFromStationAlongLine(stIdx, lineId, dir = 'down') {
      if (!this.allSt || !this.allSt.all[stIdx]) return;
      const [stName, stLat, stLon] = this.allSt.all[stIdx];
      const ln = this.data.lines[lineId - 1];

      if (this.viewer.appMode === 'viewer') {
        document.getElementById('btnModeTour').click();
      }
      if (this.viewer.windowView && !this.viewer.windowView.visible) {
        this.viewer.windowView.setVisible(true);
      }
      if (dir !== 'stay' && this.viewer.trainSpeed <= 0) {
        if (this.viewer.setTrainSpeed) this.viewer.setTrainSpeed(1);
        else this.viewer.trainSpeed = 1;
      }

      if (!ln || dir === 'stay') {
        this.warpToAnyStation(stIdx);
        return;
      }

      const proj = this._projectOnLine(stIdx, ln);
      if (!proj) {
        this.warpToAnyStation(stIdx);
        return;
      }

      const seg = ln.segs[proj.segIdx];
      const isLoop = seg[0] === seg[seg.length - 1];
      let chain = [];
      let startFrac = 0;

      if (dir === 'down') {
        if (!isLoop && proj.m === seg.length - 2 && proj.frac >= 0.985) {
          this.warpToAnyStation(stIdx);
          this.pushToast(`🚉 ${stName}駅は${ln.name}の下り終着駅です（◀上り方面で発車できます）`, 'info');
          return;
        }
        if (proj.frac >= 0.985) {
          chain = seg.slice(proj.m + 1);
          startFrac = 0;
        } else {
          chain = seg.slice(proj.m);
          startFrac = proj.frac;
        }
        if (isLoop) chain = chain.concat(seg.slice(1));
      } else {
        if (!isLoop && proj.m === 0 && proj.frac <= 0.015) {
          this.warpToAnyStation(stIdx);
          this.pushToast(`🚉 ${stName}駅は${ln.name}の上り起点駅です（下り方面▶で発車できます）`, 'info');
          return;
        }
        if (proj.frac <= 0.015) {
          chain = seg.slice(0, proj.m + 1).reverse();
          startFrac = 0;
        } else {
          chain = seg.slice(0, proj.m + 2).reverse();
          startFrac = 1 - proj.frac;
        }
        if (isLoop) chain = chain.concat(seg.slice(0, seg.length - 1).reverse());
      }

      this.autoTour = false;
      this._enqueueStationChain(chain, true);
      if (this.tripQueue.length > 0) {
        const first = this.tripQueue[0];
        first.initProgress = first.totalDeg * Math.max(0, Math.min(0.99, startFrac));
        this.curLeg = this.tripQueue.shift();
        this._syncCarForLeg(this.curLeg);
        this.legProgress = this.curLeg.initProgress;
        this.currentStation = this.curLeg.from;
        this.visitedStations.add(this.currentStation);
        const pos = this._sampleLeg(this.curLeg, this.legProgress);
        this.playerLat = pos.lat;
        this.playerLon = pos.lon;
        this.playerAngle = pos.angle;
        this._updateSubStationAlongLeg(this.curLeg, this.legProgress);
      } else {
        this.playerLat = stLat;
        this.playerLon = stLon;
      }

      if (this.viewer.windowView && this.viewer.windowView.resetTransientState) {
        this.viewer.windowView.resetTransientState();
      }

      this.reservedTransfer = null;
      this.lastArrivedFromHub = null;
      this.transferWaitTimer = 0;
      this.followHometown = true;
      this.viewer.flyTo(stLat, stLon, 185);
      this.viewer.audio.playLocalChime();
      this.refreshUI();
      const dirWord = dir === 'up' ? '◀ 上り' : '下り ▶';
      const paceWord = this.viewer.trainSpeed >= 10 ? '快走発車します！' : '発車します！';
      this.pushToast(`🚃 『${stName}駅』から ${ln.name}（${dirWord}）で${paceWord}`, 'gold');
    }

    // 指定した主要接続駅(hubKey)から発車できる全路線・方向リストを返す（自駅行き重複を除外＋地図方角タグ付き！）
    _compassTagBetweenHubs(fromKey, toKey) {
      const a = this.data.stations[fromKey];
      const b = this.data.stations[toKey];
      if (!a || !b) return '';
      const dy = b.lat - a.lat;
      const dx = (b.lon - a.lon) * 0.80;
      if (Math.hypot(dx, dy) < 1e-4) return '';
      const deg = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
      const dirs = ['➡東', '↗北東', '⬆北', '↖北西', '⬅西', '↙南西', '⬇南', '↘南東'];
      return dirs[Math.round(deg / 45) % 8];
    }

    getHubTransferOptions(hubKey) {
      if (!this.allSt || !this.allSt.hubIdx || !this.data.stations[hubKey]) return [];
      const stIdx = this.allSt.hubIdx[hubKey];
      if (typeof stIdx !== 'number') return [];
      const hubName = this.data.stations[hubKey].label;
      const dirs = this.getStationDirections(stIdx);
      const opts = [];

      for (const d of dirs) {
        const proj = this._projectOnLine(stIdx, d.line);
        if (!proj) continue;
        const seg = d.line.segs[proj.segIdx];
        if (d.canDown) {
          const nextHub = (proj.frac >= 0.96 ? seg[proj.m + 2] : seg[proj.m + 1]) || seg[seg.length - 1];
          if (nextHub && nextHub !== hubKey) {
            const compass = this._compassTagBetweenHubs(hubKey, nextHub);
            opts.push({
              stIdx,
              hubKey,
              hubName,
              line: d.line,
              dir: 'down',
              nextHub,
              compass,
              shortTarget: d.shortDown,
              dirLabel: `${d.line.cat === 'ferry' ? '⛴️' : '🛤️'}${d.line.name}(${d.shortDown}▶)`,
            });
          }
        }
        if (d.canUp) {
          const nextHub = (proj.frac <= 0.04 ? seg[proj.m - 1] : seg[proj.m]) || seg[0];
          if (nextHub && nextHub !== hubKey) {
            const compass = this._compassTagBetweenHubs(hubKey, nextHub);
            opts.push({
              stIdx,
              hubKey,
              hubName,
              line: d.line,
              dir: 'up',
              nextHub,
              compass,
              shortTarget: d.shortUp,
              dirLabel: `${d.line.cat === 'ferry' ? '⛴️' : '🛤️'}${d.line.name}(◀${d.shortUp})`,
            });
          }
        }
      }
      return opts;
    }

    // 終着駅・乗換駅に着いた時、進行方向へ自然に繋がる次の路線へ自動乗り継ぎ！
    _pickSmartAutoTransfer(hubKey, fromHub) {
      const opts = this.getHubTransferOptions(hubKey);
      if (opts.length === 0) return;

      const curSt = this.data.stations[hubKey];
      const prevSt = fromHub ? this.data.stations[fromHub] : null;
      let inN = 0, inE = 0, hasIn = false;
      if (curSt && prevSt) {
        inN = curSt.lat - prevSt.lat;
        inE = (curSt.lon - prevSt.lon) * 0.80;
        const il = Math.hypot(inN, inE);
        if (il > 1e-5) { inN /= il; inE /= il; hasIn = true; }
      }

      let bestOpt = opts[0];
      let bestScore = -1e9;
      for (const opt of opts) {
        let score = 0;
        if (fromHub && opt.nextHub === fromHub) {
          score -= 1000; // 行き止まり終着駅以外は来た線路へすぐ引き返さない！
        }
        if (this.viewer && this.viewer.quest && this.viewer.quest.active && this.viewer.quest.isOptionTowardGoal(hubKey, opt.nextHub)) {
          score += 55; // 予算やりくり旅中はゴール駅方向の接続路線を優先！
        }
        if (this.viewer && this.viewer.chase && this.viewer.chase.active && this.viewer.chase.isOptionRecommended(hubKey, opt.nextHub)) {
          score += 60; // 逃走チェイス中は鬼がいない安全＆CP方向の接続路線を優先！
        }
        const nextSt = this.data.stations[opt.nextHub];
        if (hasIn && curSt && nextSt) {
          let outN = nextSt.lat - curSt.lat;
          let outE = (nextSt.lon - curSt.lon) * 0.80;
          const ol = Math.hypot(outN, outE);
          if (ol > 1e-5) {
            outN /= ol; outE /= ol;
            score += (inN * outN + inE * outE) * 38;
          }
        }
        if (opt.nextHub && !this.isEdgeRidden(hubKey, opt.nextHub)) score += 20;
        if (opt.line.cat === 'trunk') score += 8;
        if (opt.line.cat === 'ferry') score += 12;
        if (score > bestScore) {
          bestScore = score;
          bestOpt = opt;
        }
      }

      const doStart = () => this.startFromStationAlongLine(bestOpt.stIdx, bestOpt.line.id, bestOpt.dir);
      if (this.viewer && this.viewer.quest && this.viewer.quest.active && !this.viewer.quest.finished) {
        this.viewer.quest.handleTransferDeparture(bestOpt.hubName, bestOpt, doStart, true);
      } else {
        doStart();
      }
    }

    // 車窓直下の『🔀 のりかえ案内・乗継予約バー』を描画更新（方角タグ・鬼危険警告・🆕未乗/💮済・途中乗換駅自動認識対応！）
    renderTransferBar() {
      const bar = document.getElementById('transferBar');
      if (!bar) return;
      const winVis = !!(this.viewer && this.viewer.windowView && this.viewer.windowView.visible);
      const qModalOpen = !!(document.getElementById('questModal') && !document.getElementById('questModal').classList.contains('hidden'));
      const cModalOpen = !!(document.getElementById('chaseModal') && !document.getElementById('chaseModal').classList.contains('hidden'));
      const chaseFinished = !!(this.viewer && this.viewer.appMode === 'chase' && this.viewer.chase && this.viewer.chase.finished);
      if (!winVis || !this.active || chaseFinished || qModalOpen || cModalOpen) {
        bar.classList.add('hidden');
        return;
      }

      const qCtrl = (this.viewer && this.viewer.quest && this.viewer.quest.active && !this.viewer.quest.finished)
        ? this.viewer.quest
        : null;
      const cCtrl = (this.viewer && this.viewer.chase && this.viewer.chase.active && !this.viewer.chase.finished)
        ? this.viewer.chase
        : null;

      const isMoving = !!(this.curLeg || this.tripQueue.length > 0);
      const questAutoStopHub = (isMoving && qCtrl && qCtrl.findUpcomingTransferStopHub)
        ? qCtrl.findUpcomingTransferStopHub(this.curLeg, this.tripQueue)
        : null;
      const targetHub = isMoving
        ? (questAutoStopHub || (this.tripQueue.length > 0 ? this.tripQueue[this.tripQueue.length - 1].to : this.curLeg.to))
        : this.currentStation;
      const prevHub = isMoving
        ? (this.tripQueue.length > 0 ? this.tripQueue[this.tripQueue.length - 1].from : this.curLeg.from)
        : this.lastArrivedFromHub;

      if (this._lastTfHub !== targetHub) {
        this._lastTfHub = targetHub;
        this._tfExpanded = false;
      }

      const opts = this.getHubTransferOptions(targetHub);
      if (opts.length === 0) {
        bar.classList.add('hidden');
        return;
      }

      // 逃走モード＆やりくり旅モードともに「最良の1路線のみ★推奨」を事前評価して迷いをゼロにする！
      let bestChaseOpt = null;
      let bestChaseScore = -1e9;
      if (cCtrl && cCtrl.scoreTransferOption) {
        for (const opt of opts) {
          const ev = cCtrl.scoreTransferOption(targetHub, opt.nextHub);
          opt._chaseDanger = ev.danger;
          opt._chaseScore = ev.score;
          if (!ev.danger && ev.score > bestChaseScore && ev.towardTarget) {
            bestChaseScore = ev.score;
            bestChaseOpt = opt;
          }
        }
      }
      let bestQuestOpt = null;
      let bestQuestDist = 1e9;
      if (qCtrl) {
        for (const opt of opts) {
          if (!qCtrl.isOptionTowardGoal(targetHub, opt.nextHub)) continue;
          const rawD = (qCtrl.goalHubDist && typeof qCtrl.goalHubDist[opt.nextHub] === 'number')
            ? qCtrl.goalHubDist[opt.nextHub]
            : 999;
          const effD = rawD - (opt.line && opt.line.cat === 'trunk' ? 0.03 : 0);
          if (effD < bestQuestDist) {
            bestQuestDist = effD;
            bestQuestOpt = opt;
          }
        }
      }

      // 推奨方向・未乗路線・引き返し以外の接続路線を先頭に並べる
      opts.sort((a, b) => {
        if (qCtrl) {
          const aBest = a === bestQuestOpt ? 0 : 1;
          const bBest = b === bestQuestOpt ? 0 : 1;
          if (aBest !== bBest) return aBest - bBest;
          const aGoal = qCtrl.isOptionTowardGoal(targetHub, a.nextHub) ? 0 : 1;
          const bGoal = qCtrl.isOptionTowardGoal(targetHub, b.nextHub) ? 0 : 1;
          if (aGoal !== bGoal) return aGoal - bGoal;
        } else if (cCtrl) {
          const aBest = a === bestChaseOpt ? 0 : 1;
          const bBest = b === bestChaseOpt ? 0 : 1;
          if (aBest !== bBest) return aBest - bBest;
          const aDang = a._chaseDanger ? 1 : 0;
          const bDang = b._chaseDanger ? 1 : 0;
          if (aDang !== bDang) return aDang - bDang;
          if ((b._chaseScore || 0) !== (a._chaseScore || 0)) return (b._chaseScore || 0) - (a._chaseScore || 0);
        } else {
          // 乗りつぶしモード：未乗エッジ＞未完乗路線＞完乗済路線の順！
          const aRank = !this.isEdgeRidden(targetHub, a.nextHub) ? 0 : (!this.isLineComplete(a.line) ? 1 : 2);
          const bRank = !this.isEdgeRidden(targetHub, b.nextHub) ? 0 : (!this.isLineComplete(b.line) ? 1 : 2);
          if (aRank !== bRank) return aRank - bRank;
        }
        const aBack = prevHub && a.nextHub === prevHub ? 1 : 0;
        const bBack = prevHub && b.nextHub === prevHub ? 1 : 0;
        return aBack - bBack;
      });

      bar.innerHTML = '';
      bar.classList.remove('hidden');
      bar.scrollLeft = 0;
      const hubName = this.data.stations[targetHub] ? this.data.stations[targetHub].label : targetHub;
      const estRefMin = qCtrl ? (isMoving ? qCtrl.estimateArrivalMinForQueue() : qCtrl.simMin) : 0;

      const isMobile = window.innerWidth <= 820;
      if (isMoving) {
        this._sessionMovedOnce = true;
      }
      const needsFirstStepGuide = !isMoving && (
        (qCtrl && !qCtrl.hasDepartedQuest) ||
        (cCtrl && !cCtrl.hasDepartedOnce) ||
        (!qCtrl && !cCtrl && !this._sessionMovedOnce)
      );
      if (needsFirstStepGuide) {
        const step1 = document.createElement('div');
        step1.className = 'tf-step1-banner';
        if (qCtrl) {
          step1.textContent = '👆 まずは発車しよう！下の光っている『★推奨』路線ボタンを押すと汽車が走り出します（迷ったら上の『🧭目的へ』でもOK）';
        } else if (cCtrl) {
          step1.textContent = '👆 鬼が動き出す前に逃げよう！下の光っている『★推奨』路線ボタンを押すと発車します';
        } else {
          step1.textContent = '👆 全国の線路を乗って塗る旅！下の光っている『🆕路線ボタン』か上の『🎲未乗へ出発』を押すと発車します';
        }
        bar.appendChild(step1);
      }

      const lead = document.createElement('span');
      lead.className = 'transfer-lead';
      if (cCtrl) {
        lead.textContent = isMoving
          ? `🔀 ${hubName}予約(¥0):`
          : (isMobile ? `🚉 ${hubName}(¥0・⏸停止):` : `🚉 ${hubName}のりかえ(¥0・停車中は時間停止)：`);
      } else if (qCtrl && isMoving && questAutoStopHub) {
        lead.textContent = isMobile ? `🔀 ${hubName}下車➔次:` : `🔀 乗換・${hubName}駅で自動下車 ➔ 次予約：`;
      } else {
        lead.textContent = isMoving
          ? (isMobile ? `🔀 ${hubName}予約:` : `🔀 ${hubName}駅からの乗継予約：`)
          : (isMobile ? `🚉 ${hubName}発:` : `🚉 ${hubName}駅 のりかえ発車：`);
      }
      bar.appendChild(lead);

      if (isMoving) {
        const nextHubKey = this.curLeg ? this.curLeg.to : targetHub;
        const nextHubLbl = this.data.stations[nextHubKey] ? this.data.stations[nextHubKey].label : nextHubKey;
        const stopNextBtn = document.createElement('button');
        stopNextBtn.className = 'tf-pill stop-next';
        stopNextBtn.textContent = this.tripQueue.length > 0
          ? `🛑 次・${nextHubLbl}で下車`
          : `🛑 ${nextHubLbl}で停車`;
        stopNextBtn.addEventListener('click', () => {
          this.autoTour = false;
          this.autoTransfer = false;
          this.tripQueue = [];
          this.reservedTransfer = null;
          const btnAutoTf = document.getElementById('btnAutoTransfer');
          if (btnAutoTf) {
            btnAutoTf.classList.remove('active');
            btnAutoTf.textContent = window.innerWidth <= 820 ? '✋終点' : '✋ 終点選択';
          }
          this.viewer.audio.playClick();
          this.pushToast(`🛑 次の『${nextHubLbl}駅』で確実に停車・途中下車します！`, 'gold');
          this.renderTransferBar();
        });
        bar.appendChild(stopNextBtn);

        const skipBtn = document.createElement('button');
        skipBtn.className = 'tf-pill skip-junction';
        skipBtn.textContent = questAutoStopHub ? `⏭️ 乗換・${hubName}へ早着` : `⏭️ ${hubName}へ早着`;
        skipBtn.addEventListener('click', () => this.skipCurrentTrip());
        bar.appendChild(skipBtn);
      }

      const maxInitial = isMobile ? 2 : (cCtrl ? (isMoving ? 2 : 4) : opts.length);
      const visibleOpts = (!this._tfExpanded && opts.length > maxInitial)
        ? opts.slice(0, maxInitial)
        : opts;

      let pulsedFirstBtn = false;
      for (const opt of visibleOpts) {
        const btn = document.createElement('button');
        const isBestQuest = !!(qCtrl && opt === bestQuestOpt);
        const isBestChase = !!(cCtrl && opt === bestChaseOpt);
        const isDangerChase = !!(cCtrl && opt._chaseDanger);

        let prefix = '';
        if (cCtrl) {
          if (isDangerChase) prefix = '⚠️鬼注意 ';
          else if (isBestChase) prefix = '★推奨 ';
        } else if (qCtrl) {
          if (isBestQuest) prefix = '★推奨 ';
        } else {
          const unridden = !this.isEdgeRidden(targetHub, opt.nextHub) || !this.isLineComplete(opt.line);
          prefix = unridden ? '🆕' : '💮済 ';
        }

        let timeSuffix = '';
        if (qCtrl) {
          const dep = qCtrl.getNextDepartureInfo(opt.line, estRefMin);
          const verb = opt.line.cat === 'ferry' ? '出港' : '発';
          timeSuffix = ` [${dep.depTimeStr}${verb}]`;
        } else if (cCtrl && opt.line.cat === 'ferry') {
          const fWait = cCtrl.getFerryWaitMin ? cCtrl.getFerryWaitMin() : 0;
          timeSuffix = ` [出航${fWait}分・無敵]`;
        }
        const compStr = opt.compass ? `${opt.compass}` : '';
        const baseDirLbl = isMobile
          ? opt.dirLabel.replace(/方面/g, '').replace(/^🛤️\s*/, '')
          : opt.dirLabel;
        const dispLabel = `${prefix}${compStr ? compStr + ' ' : ''}${baseDirLbl}${timeSuffix}`;
        const isRes = !!(
          this.reservedTransfer &&
          this.reservedTransfer.lineId === opt.line.id &&
          this.reservedTransfer.dir === opt.dir &&
          this.reservedTransfer.stIdx === opt.stIdx
        );
        let cls = 'tf-pill';
        if (isRes) cls += ' reserved';
        else if (isDangerChase) cls += ' tf-danger';
        else if (isBestChase || isBestQuest) cls += ' tf-recommend';
        if (needsFirstStepGuide && !pulsedFirstBtn && !isDangerChase) {
          cls += ' tf-first-step-pulse';
          pulsedFirstBtn = true;
        }
        btn.className = cls;
        btn.textContent = (isRes ? '✅予約:' : '') + dispLabel;
        btn.addEventListener('click', () => {
          if (!isMoving) {
            const goFn = () => this.startFromStationAlongLine(opt.stIdx, opt.line.id, opt.dir);
            if (qCtrl) qCtrl.handleTransferDeparture(hubName, opt, goFn, false);
            else if (cCtrl && opt.line.cat === 'ferry' && cCtrl.handleFerryBoarding) cCtrl.handleFerryBoarding(hubName, opt, goFn);
            else goFn();
          } else if (isRes) {
            this.reservedTransfer = null;
            this.renderTransferBar();
          } else {
            this.reservedTransfer = {
              stIdx: opt.stIdx,
              lineId: opt.line.id,
              dir: opt.dir,
              hubName,
              line: opt.line,
              label: dispLabel,
            };
            this.viewer.audio.playClick();
            this.pushToast(`📌 ${hubName}駅から『${dispLabel}』へ乗継予約！`, 'gold');
            this.renderTransferBar();
          }
        });
        bar.appendChild(btn);
      }

      if (opts.length > maxInitial) {
        const moreBtn = document.createElement('button');
        moreBtn.className = 'tf-pill tf-more';
        const hiddenCount = opts.length - maxInitial;
        moreBtn.textContent = this._tfExpanded
          ? '▲たたむ'
          : (isMobile ? `▼他${hiddenCount}線` : `▼ 他${hiddenCount}路線`);
        moreBtn.addEventListener('click', () => {
          this._tfExpanded = !this._tfExpanded;
          this.viewer.audio.playClick();
          this.renderTransferBar();
          if (this.viewer._resizeCanvas) this.viewer._resizeCanvas();
        });
        bar.appendChild(moreBtn);
      }

      if (isMobile && this.viewer._resizeCanvas) {
        this.viewer._resizeCanvas();
      }
    }

    // 全5,314駅の任意の途中駅（例：幸福、下灘、驫木、余部など）を目的地にして乗車出発！
    embarkToAnyStation(stIdx) {
      if (!this.allSt || !this.allSt.all[stIdx]) return;
      const [name, lat, lon, _lid, anchor, t1000] = this.allSt.all[stIdx];
      if (t1000 === -1 && this.data.stations[anchor]) {
        this.embarkToStation(anchor);
        return;
      }
      if (!anchor || !anchor.includes('|')) {
        this.warpToAnyStation(stIdx);
        return;
      }
      const [u, v] = anchor.split('|');
      const startSt = this.curLeg ? this.curLeg.to : this.currentStation;
      const cU = this.findStationChain(startSt, u);
      const cV = this.findStationChain(startSt, v);

      let chain, finalFrom, finalTo, stopFrac;
      if (cU.length <= cV.length) {
        chain = cU;
        finalFrom = u;
        finalTo = v;
        stopFrac = Math.max(0.02, Math.min(0.98, u <= v ? t1000 / 1000 : 1 - t1000 / 1000));
      } else {
        chain = cV;
        finalFrom = v;
        finalTo = u;
        stopFrac = Math.max(0.02, Math.min(0.98, v <= u ? t1000 / 1000 : 1 - t1000 / 1000));
      }

      this._enqueueStationChain(chain.concat([finalTo]), true);
      if (this.tripQueue.length > 0) {
        const lastLeg = this.tripQueue[this.tripQueue.length - 1];
        lastLeg.stopFrac = stopFrac;
        lastLeg.stopStObj = { idx: stIdx, name, lat, lon };
      }
      this.viewer.audio.playLocalChime();
      this.pushToast(`🚃 『${name}駅』へ向けてゆったり出発します！`, 'info');
    }

    _enqueueStationChain(chain, replaceExisting = true) {
      const legs = [];
      for (let i = 0; i < chain.length - 1; i++) {
        const u = chain[i];
        const v = chain[i + 1];
        if (u === v) continue;
        const ek = canonicalEdgeKey(u, v);
        let pts = this.data.edgePaths[ek];
        if (pts) {
          pts = u <= v ? pts : pts.slice().reverse();
        } else {
          pts = [
            [this.data.stations[u].lat, this.data.stations[u].lon],
            [this.data.stations[v].lat, this.data.stations[v].lon],
          ];
        }
        const cum = [0];
        let total = 0;
        for (let k = 0; k < pts.length - 1; k++) {
          total += Math.hypot(pts[k + 1][0] - pts[k][0], (pts[k + 1][1] - pts[k][1]) * 0.793);
          cum.push(total);
        }
        legs.push({
          from: u,
          to: v,
          edgeKey: ek,
          pts,
          cum,
          totalDeg: Math.max(0.015, total),
          stopFrac: 1.0,
          stopStObj: null,
        });
      }

      if (replaceExisting) {
        this.tripQueue = legs;
        this.curLeg = null;
        this.legProgress = 0;
        if (this.viewer && this.viewer.windowView && this.viewer.windowView.resetTransientState) {
          this.viewer.windowView.resetTransientState();
        }
        if (legs.length > 0) {
          if (this.viewer) this.viewer._tickerIsRoutine = true;
          if (this.viewer && this.viewer.trainSpeed <= 0 && this.viewer.setTrainSpeed) {
            this.viewer.setTrainSpeed(1);
          }
          const st0 = this.data.stations[legs[0].from];
          const st1 = this.data.stations[legs[0].to];
          this.currentStation = legs[0].from;
          if (st0) {
            this.playerLat = st0.lat;
            this.playerLon = st0.lon;
            this.currentSubStation = {
              idx: -1,
              name: st0.label,
              prevName: '',
              nextName: st1 && st1.label !== st0.label ? st1.label : '',
            };
          }
          if (this.viewer && this.viewer.chase && this.viewer.chase.active && !this.viewer.chase.finished) {
            this.viewer.chase.hasDepartedOnce = true;
            this.viewer.chase.refreshHud();
          }
        }
      } else {
        this.tripQueue.push(...legs);
      }
      this.refreshUI();
    }

    // 進行中の旅程を一気に目的地までスキップ完走（予算やりくり旅中は区間ごとに運賃精算＆路銀ショート・ゴール到達で自動停止！）
    skipCurrentTrip() {
      if (!this.curLeg && this.tripQueue.length === 0) return;
      const items = [];
      if (this.curLeg) {
        items.push({ leg: this.curLeg, startDist: this.legProgress });
        this.curLeg = null;
      }
      while (this.tripQueue.length > 0) {
        const leg = this.tripQueue.shift();
        items.push({ leg, startDist: leg.initProgress || 0 });
      }
      this.legProgress = 0;

      let finalSub = null;
      let lastFrom = null;
      const qCtrl = (this.viewer && this.viewer.quest && this.viewer.quest.active && !this.viewer.quest.finished)
        ? this.viewer.quest
        : null;

      const cCtrl = (this.viewer && this.viewer.chase && this.viewer.chase.active && !this.viewer.chase.finished)
        ? this.viewer.chase
        : null;

      for (const { leg, startDist } of items) {
        const endDist = leg.totalDeg * (leg.stopFrac || 1.0);
        let goalDist = null;
        if (qCtrl) {
          if (leg.stopStObj && leg.stopStObj.idx === qCtrl.goalStIdx) {
            goalDist = endDist;
          } else if (this.allSt && this.allSt.hubIdx && this.allSt.hubIdx[leg.to] === qCtrl.goalStIdx) {
            goalDist = endDist;
          } else if (this.allSt && this.allSt.edgeSeq && this.allSt.edgeSeq[leg.edgeKey]) {
            for (const [t1000, sIdx] of this.allSt.edgeSeq[leg.edgeKey]) {
              if (sIdx === qCtrl.goalStIdx) {
                const gFrac = leg.from <= leg.to ? t1000 / 1000 : 1 - t1000 / 1000;
                const gd = leg.totalDeg * gFrac;
                if (gd >= startDist - 1e-4 && gd <= endDist + 1e-4) {
                  goalDist = gd;
                  break;
                }
              }
            }
          }
        }

        const travelDist = goalDist !== null ? Math.max(0, goalDist - startDist) : Math.max(0, endDist - startDist);
        lastFrom = leg.from;
        if (leg.stopStObj) finalSub = leg.stopStObj;
        this._completeLeg(leg, true);

        if (goalDist !== null && qCtrl) {
          finalSub = { idx: qCtrl.goalStIdx, name: qCtrl.goalName, lat: qCtrl.goalLat, lon: qCtrl.goalLon };
          this.playerLat = qCtrl.goalLat;
          this.playerLon = qCtrl.goalLon;
          this.currentSubStation = { idx: qCtrl.goalStIdx, name: qCtrl.goalName, prevName: '', nextName: '' };
        } else if (leg.stopStObj) {
          this.playerLat = leg.stopStObj.lat;
          this.playerLon = leg.stopStObj.lon;
        } else if (this.data.stations[leg.to]) {
          this.playerLat = this.data.stations[leg.to].lat;
          this.playerLon = this.data.stations[leg.to].lon;
        }

        const curIdxInItems = items.findIndex((x) => x.leg === leg);
        const nextQueuedLeg = (curIdxInItems >= 0 && curIdxInItems + 1 < items.length) ? items[curIdxInItems + 1].leg : null;
        if (qCtrl) {
          qCtrl.onAdvanceDegrees(travelDist, leg);
          if (qCtrl.pausedForSos || qCtrl.finished) {
            if (qCtrl.pausedForSos) finalSub = null;
            break;
          }
          if (goalDist !== null) break;
          if (nextQueuedLeg && qCtrl.shouldAutoStopAtTransferHub && qCtrl.shouldAutoStopAtTransferHub(leg.to, nextQueuedLeg)) {
            finalSub = null;
            const stMid = this.data.stations[leg.to];
            if (stMid) {
              this.pushToast(`🚉 乗換分岐『${stMid.label}駅』で下車しました！上の『🚉のりかえ発車』バーから目的方向へ乗り換えましょう！`, 'gold');
            }
            break;
          }
        }
        if (cCtrl) {
          cCtrl.onAdvanceDegrees(travelDist, leg);
          if (cCtrl.finished) {
            finalSub = null;
            break;
          }
          if (cCtrl.shouldAutoStopAtHub && cCtrl.shouldAutoStopAtHub(leg.to)) {
            finalSub = null;
            break;
          }
        }
        if (qCtrl && nextQueuedLeg) {
          qCtrl.onJunctionTransferBetweenLegs(leg, nextQueuedLeg, true);
        }
      }

      this._recomputeCompletedLines(false);
      if ((qCtrl && qCtrl.finished) || (cCtrl && cCtrl.finished)) {
        this.save();
        this.viewer.flyTo(this.playerLat, this.playerLon, Math.max(this.viewer.zoom, 145));
        this.refreshUI();
        return;
      }
      if (finalSub) {
        this.playerLat = finalSub.lat;
        this.playerLon = finalSub.lon;
        this.lastArrivedFromHub = null;
        this.currentSubStation = { idx: finalSub.idx, name: finalSub.name, prevName: '', nextName: '' };
      } else {
        const st = this.data.stations[this.currentStation];
        if (st) {
          this.playerLat = st.lat;
          this.playerLon = st.lon;
          this.lastArrivedFromHub = lastFrom;
          this.transferWaitTimer = this.reservedTransfer ? 1.5 : 3.5;
          this.currentSubStation = { idx: -1, name: st.label, prevName: '', nextName: '' };
        }
      }
      this.save();
      this.viewer.flyTo(this.playerLat, this.playerLon, Math.max(this.viewer.zoom, 135));
      this.viewer.audio.playClick();
      this.refreshUI();
    }

    _completeLeg(leg, batchMode) {
      this.riddenEdges.add(leg.edgeKey);
      if (this.viewer && this.viewer.chase && this.viewer.chase.active && this.viewer.chase.recordChaseEdge) {
        this.viewer.chase.recordChaseEdge(leg.edgeKey);
      }
      this.currentStation = leg.to;
      this.visitedStations.add(leg.to);
      if (leg.stopStObj) {
        this.currentSubStation = { idx: leg.stopStObj.idx, name: leg.stopStObj.name, prevName: '', nextName: '' };
      } else if (this.data.stations[leg.to]) {
        this.currentSubStation = { idx: -1, name: this.data.stations[leg.to].label, prevName: '', nextName: '' };
      }
      this._checkStationCollectibles(leg.from, batchMode);
      this._checkStationCollectibles(leg.to, batchMode);
      if (!batchMode) {
        this._recomputeCompletedLines(false);
        this.save();
        this.refreshUI();
      }
    }

    _checkStationCollectibles(stKey, quietSound) {
      const inChase = !!(this.viewer && this.viewer.chase && this.viewer.chase.active && !this.viewer.chase.finished);
      const isGameActive = !!(
        inChase ||
        (this.viewer && this.viewer.quest && this.viewer.quest.active && !this.viewer.quest.finished)
      );
      if (!isGameActive) {
        for (const eb of EKIBEN_LIST) {
          if (eb.st === stKey && !this.gotEkiben.has(eb.id)) {
            this.gotEkiben.add(eb.id);
            if (!quietSound) this.viewer.audio.playLocalChime();
            this.pushToast(`${eb.icon} 名物駅弁『${eb.name}』（${this.data.stations[stKey].label}駅）を入手！`, 'ekiben');
          }
        }
      }
      for (const tk of TICKET_STAMPS) {
        if (tk.st === stKey && !this.gotTickets.has(tk.id)) {
          this.gotTickets.add(tk.id);
          if (!inChase) {
            if (!quietSound) this.viewer.audio.playLimitedChime();
            this.pushToast(`🎫 記念硬券『${tk.title}』（${tk.badge}）に入鋏！`, 'ticket');
          }
        }
      }
    }

    // 走行中の現在比率から全5,314駅の正確な通過駅・前後駅名を算出
    _updateSubStationAlongLeg(leg, progressDist) {
      if (!this.allSt || !this.allSt.edgeSeq) return;
      const seq = this.allSt.edgeSeq[leg.edgeKey];
      if (!seq || seq.length === 0) {
        const fLbl = this.data.stations[leg.from].label;
        const tLbl = this.data.stations[leg.to].label;
        this.currentSubStation = { idx: -1, name: fLbl, prevName: '', nextName: tLbl };
        return;
      }
      const frac = Math.max(0, Math.min(1, progressDist / leg.totalDeg));
      const isFwd = leg.from <= leg.to;
      const canonT1000 = isFwd ? frac * 1000 : (1 - frac) * 1000;

      // canonT1000に最も近い駅を特定
      let bestK = 0;
      let bestDiff = 1e9;
      for (let k = 0; k < seq.length; k++) {
        const diff = Math.abs(seq[k][0] - canonT1000);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestK = k;
        }
      }
      const fmtK = (s) => s ? String(s).replace(/([一-龠々])ケ([一-龠々])/g, '$1ヶ$2') : '';
      const curIdx = seq[bestK][1];
      const curName = fmtK(this.allSt.all[curIdx][0]);
      const prevIdx = isFwd ? (bestK > 0 ? seq[bestK - 1][1] : -1) : (bestK < seq.length - 1 ? seq[bestK + 1][1] : -1);
      const nextIdx = isFwd ? (bestK < seq.length - 1 ? seq[bestK + 1][1] : -1) : (bestK > 0 ? seq[bestK - 1][1] : -1);
      const prevName = fmtK(prevIdx >= 0 ? this.allSt.all[prevIdx][0] : this.data.stations[leg.from].label);
      const nextName = fmtK(nextIdx >= 0 ? this.allSt.all[nextIdx][0] : this.data.stations[leg.to].label);
      const sameSt = (a, b) => a && b && a.replace(/ケ/g, 'ヶ').replace(/ノ/g, '之') === b.replace(/ケ/g, 'ヶ').replace(/ノ/g, '之');
      const oldName = this.currentSubStation ? this.currentSubStation.name : '';

      this.currentSubStation = {
        idx: curIdx,
        name: curName,
        prevName: !sameSt(prevName, curName) ? prevName : '',
        nextName: !sameSt(nextName, curName) ? nextName : '',
      };
      if (curName !== oldName) {
        const elSt = document.getElementById('tourCurStation');
        if (elSt) elSt.textContent = curName + '駅';
        if (this.viewer && this.viewer.onPassingStationChanged) {
          this.viewer.onPassingStationChanged(curName);
        }
      }
    }

    // 毎フレーム更新（ゆったり旅情スピード＆予算・1981ダイヤ・逃走鬼ごっこAI対応！）
    update(dt, speedMult) {
      if (!this.active) return;
      const qCtrl = (this.viewer && this.viewer.quest && this.viewer.quest.active) ? this.viewer.quest : null;
      const cCtrl = (this.viewer && this.viewer.chase && this.viewer.chase.active) ? this.viewer.chase : null;
      if (qCtrl && (qCtrl.pausedForSos || qCtrl.pausedForWait)) return;

      if (!this.curLeg && this.tripQueue.length > 0) {
        this.curLeg = this.tripQueue.shift();
        this._syncCarForLeg(this.curLeg);
        this.legProgress = this.curLeg.initProgress || 0;
        this._checkStationCollectibles(this.curLeg.from, true);
      }

      if (!this.curLeg) {
        if (cCtrl && !cCtrl.finished) {
          cCtrl.onIdleTick(dt, speedMult);
        }
        if (speedMult > 0 && !(qCtrl && qCtrl.finished) && !(cCtrl && cCtrl.finished)) {
          if (this.reservedTransfer) {
            this.transferWaitTimer -= dt;
            if (this.transferWaitTimer <= 0) {
              const rt = this.reservedTransfer;
              this.reservedTransfer = null;
              const goRt = () => this.startFromStationAlongLine(rt.stIdx, rt.lineId, rt.dir);
              if (qCtrl && rt.line) {
                qCtrl.handleTransferDeparture(rt.hubName || rt.label, rt, goRt, speedMult >= 15);
              } else {
                goRt();
              }
            }
          } else if (this.autoTour) {
            this.embarkNextNearbyUnridden(true);
          } else if (this.autoTransfer && this.lastArrivedFromHub && !cCtrl) {
            // 逃走鬼ごっこ中は勝手な自動発車による意図せぬ暴走・破産を防ぎ、プレイヤーの意思で分岐路線を選べるようにする！
            this.transferWaitTimer -= dt;
            if (this.transferWaitTimer <= 0) {
              const fromH = this.lastArrivedFromHub;
              this.lastArrivedFromHub = null;
              this._pickSmartAutoTransfer(this.currentStation, fromH);
            }
          }
        }
        return;
      }

      // ⏸停車(0)の時はその場で停止して景色をゆっくり眺められるようにする
      if (speedMult <= 0) return;

      // 駅密度に応じた「1駅ごとのゆったり旅情ペース」算出（都心の短距離駅間でも約8秒/駅、じっくりなら約22秒/駅！）
      const carMult = (this.viewer && this.viewer.windowView) ? this.viewer.windowView.getSpeedMultiplier() : 1.0;
      const isFerryLeg = this.viewer && this.viewer.windowView && this.viewer.windowView._isFerryPair(this.curLeg.from, this.curLeg.to);
      let degPerSec;
      if (isFerryLeg) {
        degPerSec = 0.018 * speedMult;
      } else if (speedMult <= 4) {
        const seq = (this.allSt && this.allSt.edgeSeq) ? this.allSt.edgeSeq[this.curLeg.edgeKey] : null;
        const stIntervals = Math.max(1, seq ? seq.length : 1);
        const avgGapDeg = this.curLeg.totalDeg / stIntervals;
        const secPerSt = 8.2 / (speedMult * Math.sqrt(carMult));
        degPerSec = Math.min(0.0022 * speedMult * carMult, avgGapDeg / secPerSt);
      } else {
        degPerSec = 0.0055 * speedMult * carMult;
      }
      const stepDeg = degPerSec * dt;
      let actualMovedDeg = stepDeg;
      this.legProgress += stepDeg;

      while (this.curLeg && this.legProgress >= (this.curLeg.totalDeg * (this.curLeg.stopFrac || 1.0))) {
        const curTarget = this.curLeg.totalDeg * (this.curLeg.stopFrac || 1.0);
        const leftover = this.legProgress - curTarget;
        const finished = this.curLeg;
        this.curLeg = null;
        this._completeLeg(finished, false);

        // クエスト目的地・最適乗換分岐駅（宮島口など）・または逃走モードのCP／脱出駅に到達したら自動で途中下車して通り過ぎを防ぐ！
        const hitQuestHub = qCtrl && !qCtrl.finished && (
          (finished.stopStObj && finished.stopStObj.idx === qCtrl.goalStIdx) ||
          (this.allSt && this.allSt.hubIdx && this.allSt.hubIdx[finished.to] === qCtrl.goalStIdx)
        );
        const hitQuestJunction = !hitQuestHub && qCtrl && !qCtrl.finished && this.tripQueue.length > 0 &&
          qCtrl.shouldAutoStopAtTransferHub && qCtrl.shouldAutoStopAtTransferHub(finished.to, this.tripQueue[0]);
        const hitChaseStop = cCtrl && !cCtrl.finished && cCtrl.shouldAutoStopAtHub && cCtrl.shouldAutoStopAtHub(finished.to);
        if (hitQuestHub || hitQuestJunction || hitChaseStop) {
          this.tripQueue = [];
          if (hitQuestJunction && !this.reservedTransfer) {
            const jSt = this.data.stations[finished.to];
            if (jSt) {
              this.pushToast(`🚉 乗換駅『${jSt.label}駅』で自動下車しました！上の『🚉のりかえ発車』バーから目的方面へ乗り換えましょう！`, 'gold');
            }
          }
        }

        if (this.tripQueue.length > 0) {
          this.curLeg = this.tripQueue.shift();
          this._syncCarForLeg(this.curLeg);
          this.legProgress = leftover;
          // 異路線・連絡船への乗り換え駅に到着した場合、1981年ダイヤの接続待ち（＆ホーム待合イベント）を発生！
          if (qCtrl && !qCtrl.finished) {
            const stMid = this.data.stations[finished.to];
            if (stMid) {
              this.playerLat = stMid.lat;
              this.playerLon = stMid.lon;
            }
            const paused = qCtrl.onJunctionTransferBetweenLegs(finished, this.curLeg, speedMult >= 20);
            if (paused) {
              actualMovedDeg = Math.max(0, stepDeg - leftover);
              this.legProgress = 0;
              this.renderTransferBar();
              break;
            }
          }
        } else {
          actualMovedDeg = Math.max(0, stepDeg - leftover);
          this.legProgress = 0;
          this.lastArrivedFromHub = finished.from;
          if (finished.stopStObj) {
            this.playerLat = finished.stopStObj.lat;
            this.playerLon = finished.stopStObj.lon;
            this.lastArrivedFromHub = null;
            if (!hitQuestHub && !hitChaseStop) this.pushToast(`🚉 『${finished.stopStObj.name}駅』に到着しました！`, 'complete');
          } else {
            const st = this.data.stations[this.currentStation];
            this.playerLat = st.lat;
            this.playerLon = st.lon;
            if (!hitQuestHub && !hitChaseStop) {
              if (this.reservedTransfer) {
                this.transferWaitTimer = 2.0;
                this.pushToast(`🚉 ${st.label}駅到着！予約中の『${this.reservedTransfer.label}』へ発車します`, 'gold');
              } else if (cCtrl) {
                this.pushToast(`🚉 ${st.label}駅に到着！上の『🚉のりかえ(¥0)』バーか地図タップで次の路線へ！`, 'info');
              } else if (this.autoTransfer) {
                this.transferWaitTimer = 3.5;
                this.pushToast(`🚉 ${st.label}駅に到着！まもなく続きの路線へ自動乗り継ぎします（上の乗換バーで変更可）`, 'info');
              } else {
                this.pushToast(`🚉 終点・${st.label}駅に到着！車窓下の『のりかえ発車』バーから続きの路線へ進めます！`, 'complete');
              }
            }
          }
          if (cCtrl && !cCtrl.finished && cCtrl.onPlayerArrivedAtStation) {
            cCtrl.onPlayerArrivedAtStation(this.currentStation);
          }
          this.renderTransferBar();
        }
      }

      if (this.curLeg) {
        const pos = this._sampleLeg(this.curLeg, this.legProgress);
        this.playerLat = pos.lat;
        this.playerLon = pos.lon;
        this.playerAngle = pos.angle;
        this._updateSubStationAlongLeg(this.curLeg, this.legProgress);

        // プレイヤーが画面端へ出そうになったら滑らかにカメラ追従（広域全体図モードでない時）
        const [px, py] = this.viewer.project(this.playerLat, this.playerLon);
        const pad = 75;
        const radarWide = !!(cCtrl && cCtrl.radarWideMode);
        if (!radarWide && (px < pad || px > this.viewer.viewW - pad || py < pad || py > this.viewer.viewH - pad)) {
          this.viewer.camLat += (this.playerLat - this.viewer.camLat) * 0.12;
          this.viewer.camLon += (this.playerLon - this.viewer.camLon) * 0.12;
        }
      }

      if (qCtrl && !qCtrl.finished) {
        qCtrl.onAdvanceDegrees(actualMovedDeg, this.curLeg);
      }
      if (cCtrl && !cCtrl.finished) {
        cCtrl.onAdvanceDegrees(actualMovedDeg, this.curLeg);
      }
    }

    _sampleLeg(leg, dist) {
      const cum = leg.cum;
      const pts = leg.pts;
      let lo = 0, hi = cum.length - 1;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] <= dist) lo = mid;
        else hi = mid;
      }
      const segLen = Math.max(1e-6, cum[hi] - cum[lo]);
      const t = Math.max(0, Math.min(1, (dist - cum[lo]) / segLen));
      const lat = pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t;
      const lon = pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t;
      const dy = -(pts[hi][0] - pts[lo][0]);
      const dx = (pts[hi][1] - pts[lo][1]) * 0.793;
      return { lat, lon, angle: Math.atan2(dy, dx) };
    }

    // キャンバス上への乗りつぶし専用オーバーレイ描画（予定ルート＆プレイヤー列車ビーコン）
    drawOverlay(ctx) {
      if (!this.active) return;
      const cCtrl = (this.viewer && this.viewer.chase && this.viewer.chase.active) ? this.viewer.chase : null;
      const spotted = !!(cCtrl && cCtrl.isSpottedNow());

      // 1. 進行予定キューの点線ルート（逃走位置バレ中はオレンジ赤、隠密・通常時はゴールド／シアン）
      const qCtrl = (this.viewer && this.viewer.appMode === 'quest' && this.viewer.quest && this.viewer.quest.active && !this.viewer.quest.finished)
        ? this.viewer.quest
        : null;

      if (this.curLeg || this.tripQueue.length > 0) {
        const legs = this.curLeg ? [this.curLeg, ...this.tripQueue] : this.tripQueue;

        // 現在位置から終着予定地点までの「これから走る線路」のみを抽出（黄色い幹線の上でもはっきり浮き上がるシアン発光ハロー＋白金アニメ破線！）
        const upcomingPts = [[this.playerLat, this.playerLon]];
        for (let li = 0; li < legs.length; li++) {
          const lg = legs[li];
          const startDist = (li === 0 && this.curLeg) ? this.legProgress : 0;
          const endDist = lg.totalDeg * (lg.stopFrac || 1);
          for (let i = 1; i < lg.pts.length; i++) {
            const d = lg.cum ? lg.cum[i] : endDist;
            if (d <= startDist + 1e-5) continue;
            if (d >= endDist - 1e-5) {
              const endPos = this._sampleLeg(lg, endDist);
              upcomingPts.push([endPos.lat, endPos.lon]);
              break;
            }
            upcomingPts.push(lg.pts[i]);
          }
        }

        if (upcomingPts.length >= 2) {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          // 外側ハイコントラスト発光ハロー（黄色い幹線とも明確に区別できるブルー／シアン／ローズ縁取り）
          ctx.strokeStyle = cCtrl
            ? (spotted ? 'rgba(244, 63, 94, 0.52)' : 'rgba(14, 165, 233, 0.55)')
            : (qCtrl ? 'rgba(2, 132, 199, 0.62)' : 'rgba(16, 185, 129, 0.55)');
          ctx.lineWidth = 7.2;
          ctx.beginPath();
          for (let i = 0; i < upcomingPts.length; i++) {
            const [x, y] = this.viewer.project(upcomingPts[i][0], upcomingPts[i][1]);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // 内側進行方向アニメーション破線
          ctx.strokeStyle = cCtrl ? (spotted ? '#fecdd3' : '#67e8f9') : (qCtrl ? '#fef08a' : '#a7f3d0');
          ctx.lineWidth = 3.0;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -this.viewer.simClock * 34;
          ctx.stroke();
          ctx.restore();
        }

        // 予定ルート上の「🔀乗換駅ピン」＆「🎯行先駅ピン」（横から見ている人にこれからどこで曲がり、どこへ向かうか一目瞭然にする！）
        ctx.save();
        const edgeLineId = (ek) => {
          for (let i = 0; i < this.data.lines.length; i++) {
            const ln = this.data.lines[i];
            if (ln.edgeKeys && ln.edgeKeys.includes(ek)) return ln.id;
          }
          return -1;
        };
        const transferHubs = [];
        for (let li = 0; li < legs.length - 1 && transferHubs.length < 2; li++) {
          const l1 = edgeLineId(legs[li].edgeKey);
          const l2 = edgeLineId(legs[li + 1].edgeKey);
          if (l1 !== l2 && this.data.stations[legs[li].to]) {
            transferHubs.push(legs[li].to);
          }
        }
        for (const tHub of transferHubs) {
          const tSt = this.data.stations[tHub];
          const [tx, ty] = this.viewer.project(tSt.lat, tSt.lon);
          if (tx < -40 || tx > this.viewer.viewW + 40 || ty < -20 || ty > this.viewer.viewH + 20) continue;
          const tLbl = `🔀乗換:${tSt.label}`;
          ctx.font = 'bold 10px sans-serif';
          const tw = ctx.measureText(tLbl).width + 10;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.roundRect(tx - tw * 0.5, ty + 8, tw, 16, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#bae6fd';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tLbl, tx, ty + 16);
        }

        const lastLeg = legs[legs.length - 1];
        const destName = lastLeg.stopStObj
          ? lastLeg.stopStObj.name
          : (this.data.stations[lastLeg.to] ? this.data.stations[lastLeg.to].label : lastLeg.to);
        const destPos = upcomingPts[upcomingPts.length - 1];
        const sameAsQuestGoal = !!(qCtrl && Math.hypot(destPos[0] - qCtrl.goalLat, destPos[1] - qCtrl.goalLon) < 0.03);
        const sameAsChasePin = !!(cCtrl && (cCtrl.checkpoints.includes(lastLeg.to) || cCtrl.goalHub === lastLeg.to));
        if (!sameAsQuestGoal && !sameAsChasePin) {
          const [dx, dy] = this.viewer.project(destPos[0], destPos[1]);
          if (dx >= -40 && dx <= this.viewer.viewW + 40 && dy >= -20 && dy <= this.viewer.viewH + 20) {
            ctx.fillStyle = '#38bdf8';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(dx, dy, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            const dTag = this.reservedTransfer
              ? `📌${destName}➔${this.reservedTransfer.line.name}`
              : `🎯行先：${destName}駅`;
            ctx.font = 'bold 11px sans-serif';
            const dtw = ctx.measureText(dTag).width + 12;
            const dbx = Math.max(4, Math.min(this.viewer.viewW - dtw - 4, dx - dtw * 0.5));
            const dby = Math.max(24, dy - 25);
            ctx.fillStyle = 'rgba(12, 74, 110, 0.94)';
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(dbx, dby, dtw, 18, 5);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#f0f9ff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(dTag, dbx + dtw * 0.5, dby + 9);
          }
        }
        ctx.restore();
      }

      // 2. 駅弁・硬券未取得駅の控えめなキラキラ目印（逃走鬼ごっこ中は戦術マップをスッキリさせるため非表示）
      if (this.viewer.zoom >= 55 && !cCtrl) {
        ctx.save();
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const tk of TICKET_STAMPS) {
          if (this.gotTickets.has(tk.id)) continue;
          const st = this.data.stations[tk.st];
          const [x, y] = this.viewer.project(st.lat, st.lon);
          if (x >= 0 && x <= this.viewer.viewW && y >= 0 && y <= this.viewer.viewH) {
            ctx.fillText('🎫', x, y - 10);
          }
        }
        for (const eb of EKIBEN_LIST) {
          if (this.gotEkiben.has(eb.id)) continue;
          const st = this.data.stations[eb.st];
          const [x, y] = this.viewer.project(st.lat, st.lon);
          if (x >= 0 && x <= this.viewer.viewW && y >= 0 && y <= this.viewer.viewH) {
            ctx.fillText('🍱', x, y + 11);
          }
        }
        ctx.restore();
      }

      // 3. プレイヤー現在位置ビーコン＆進行方向矢印（車両・目的地・課金/隠密状態が一目でわかる実況ラベル付き！）
      const [px, py] = this.viewer.project(this.playerLat, this.playerLon);
      const pulseR = spotted
        ? 10 + ((this.viewer.simClock * 26) % 22)
        : 9 + 6 * (0.5 + 0.5 * Math.sin(this.viewer.simClock * 5.5));
      ctx.save();
      ctx.strokeStyle = spotted ? 'rgba(251, 113, 133, 0.9)' : 'rgba(52, 211, 153, 0.85)';
      ctx.lineWidth = spotted ? 2.6 : 2.2;
      ctx.beginPath();
      ctx.arc(px, py, pulseR, 0, Math.PI * 2);
      ctx.stroke();

      if (this.curLeg && typeof this.playerAngle === 'number') {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(this.playerAngle);
        ctx.fillStyle = spotted ? '#fde047' : '#34d399';
        ctx.strokeStyle = '#0f172a';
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

      ctx.fillStyle = spotted ? '#f43f5e' : '#10b981';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const subName = (this.currentSubStation && this.currentSubStation.name)
        ? this.currentSubStation.name
        : this.data.stations[this.currentStation].label;
      const carId = (this.viewer && this.viewer.windowView) ? this.viewer.windowView.carriage : 'kiha';
      const isFerryNow = !!(this.curLeg && this.viewer.windowView && this.viewer.windowView._isFerryPair(this.curLeg.from, this.curLeg.to));
      const carTagMap = {
        kiha: '🚃キハ',
        shonan: '🍊115系',
        retro: '👑急行',
        limited: '🚄L特急',
        bluetrain: '🌙寝台',
      };
      const carTag = isFerryNow ? '⛴️連絡船' : (carTagMap[carId] || '🚃');
      const finalLeg = this.tripQueue.length > 0 ? this.tripQueue[this.tripQueue.length - 1] : this.curLeg;
      const finalDestName = finalLeg
        ? (finalLeg.stopStObj ? finalLeg.stopStObj.name : (this.data.stations[finalLeg.to] ? this.data.stations[finalLeg.to].label : finalLeg.to))
        : '';

      let curLabel;
      if (cCtrl) {
        if (isFerryNow) {
          curLabel = `⛴️ 海上無敵航行中➔${finalDestName}`;
        } else {
          curLabel = this.curLeg
            ? (spotted ? `📡 ${carTag}バレ:${subName}➔${finalDestName}` : `🕵️ 隠密:${subName}➔${finalDestName}`)
            : `📍 自車:${subName}駅(停車中)`;
        }
      } else if (qCtrl) {
        const isPaidCar = !isFerryNow && (carId === 'limited' || carId === 'retro' || carId === 'bluetrain');
        const costBadge = isPaidCar ? '(課金加速)' : '(¥0)';
        curLabel = this.curLeg
          ? `${carTag}${costBadge} ${subName}➔${finalDestName}`
          : `📍 ${subName}駅（次ルート選択中）`;
      } else {
        curLabel = this.curLeg
          ? `${carTag} ${subName}付近➔${finalDestName}行`
          : `📍 ${subName}駅（停車中）`;
      }
      ctx.font = 'bold 11.2px sans-serif';
      const tw = ctx.measureText(curLabel).width + 12;
      const bx = Math.max(4, Math.min(this.viewer.viewW - tw - 4, px - tw * 0.5));
      const by = Math.max(36, py - 28);
      this.lastPlayerScreenLabelBox = { x: bx, y: by, w: tw, h: 19 };

      ctx.fillStyle = spotted ? 'rgba(159, 18, 57, 0.96)' : 'rgba(6, 78, 59, 0.95)';
      ctx.strokeStyle = spotted ? '#fecdd3' : '#34d399';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 19, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(curLabel, bx + tw * 0.5, by + 9.5);
      ctx.restore();
    }

    // 全モード共通：地図を隠さない1行テレビ番組テロップバー＆地図上フローティングポップアップ演出！
    pushToast(msg, kind = 'info') {
      if (this.viewer && this.viewer.handleSpectatorEvent) {
        this.viewer.handleSpectatorEvent(msg, kind);
        return;
      }
    }

    // HUDと紀行帳ドロワーのDOM更新
    refreshUI() {
      const st = this.getStats();
      const subName = (this.currentSubStation && this.currentSubStation.name)
        ? this.currentSubStation.name
        : (this.data.stations[this.currentStation] ? this.data.stations[this.currentStation].label : this.currentStation);

      const elSt = document.getElementById('tourCurStation');
      if (elSt) elSt.textContent = subName + '駅';

      const elRank = document.getElementById('tourRankBadge');
      if (elRank) elRank.textContent = st.rank;

      const elProgText = document.getElementById('tourProgText');
      if (elProgText) {
        elProgText.textContent = `完乗 ${st.compLines}/${st.totalLines}線 ｜ ${Math.round(st.riddenKm).toLocaleString()} km (${st.pct.toFixed(1)}%)`;
      }

      const elProgFill = document.getElementById('tourProgFill');
      if (elProgFill) elProgFill.style.width = `${Math.min(100, st.pct).toFixed(1)}%`;

      const elEb = document.getElementById('btnOpenEkiben');
      if (elEb) elEb.textContent = `🍱 駅弁 ${st.ekibenCount}/${st.ekibenTotal}`;

      const elTk = document.getElementById('btnOpenTickets');
      if (elTk) elTk.textContent = `🎫 硬券 ${st.ticketCount}/${st.ticketTotal}`;

      const btnAuto = document.getElementById('btnAutoTour');
      if (btnAuto) {
        btnAuto.classList.toggle('active', this.autoTour);
        btnAuto.textContent = this.autoTour ? '🤖 自動周遊中' : '🤖 自動周遊';
      }

      const btnSkip = document.getElementById('btnSkipTrip');
      if (btnSkip) {
        const moving = !!(this.curLeg || this.tripQueue.length > 0);
        const winOpen = !!(this.viewer && this.viewer.windowView && this.viewer.windowView.visible);
        // 車窓が開いている間は車窓直下の乗換バーに『⏭️ 〇〇へ早着』が出るため、上下2重表示を防止！
        btnSkip.classList.toggle('hidden', !moving || winOpen);
      }

      this.renderTransferBar();
      this.renderBookPane();
      if (this.viewer && this.viewer._renderLineDrawerList) {
        this.viewer._renderLineDrawerList();
      }
    }

    resetAllProgress() {
      this.autoTour = false;
      this.curLeg = null;
      this.tripQueue = [];
      this.reservedTransfer = null;
      this.riddenEdges.clear();
      this.completedLines.clear();
      this.gotEkiben.clear();
      this.gotTickets.clear();
      this.currentStation = '東京';
      this.visitedStations = new Set(['東京']);
      const st = this.data.stations['東京'];
      if (st) {
        this.playerLat = st.lat;
        this.playerLon = st.lon;
        this.currentSubStation = { idx: -1, name: st.label, prevName: '', nextName: '' };
      }
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch (_e) { /* ignore */ }
      if (this.viewer && this.viewer.windowView) {
        this.viewer.windowView.photos = [];
        if (this.viewer.windowView._saveAlbum) this.viewer.windowView._saveAlbum();
        if (this.viewer.windowView.resetTransientState) this.viewer.windowView.resetTransientState();
      }
      if (this.viewer && this.viewer.audio) this.viewer.audio.playClick();
      this.refreshUI();
      if (st && this.viewer) this.viewer.flyTo(st.lat, st.lon, 98);
      this.pushToast('🔄 完乗・硬券・駅弁・写真の記録をすべて0%に初期化し、東京駅から新しい旅を始めました！', 'gold');
    }

    renderBookPane() {
      const container = document.getElementById('tourBookContent');
      if (!container) return;

      if (this.bookSubTab === 'album' && this.viewer && this.viewer.windowView) {
        this.viewer.windowView.renderAlbumList(container);
        return;
      }

      if (this.bookSubTab === 'tickets') {
        const frag = document.createDocumentFragment();
        const grid = document.createElement('div');
        grid.className = 'koken-grid';

        for (const tk of TICKET_STAMPS) {
          const unlocked = this.gotTickets.has(tk.id);
          const stObj = this.data.stations[tk.st];
          const card = document.createElement('div');
          card.className = 'koken-card' + (unlocked ? ' unlocked' : ' locked');
          card.innerHTML = `
            <div class="koken-top">
              <span class="koken-badge">${tk.badge}</span>
              <span class="koken-serial">No.${tk.serial}</span>
            </div>
            <div class="koken-title">${tk.title}</div>
            <div class="koken-line">${tk.line}｜昭和56.10.1</div>
            <p class="koken-desc">${unlocked ? tk.desc : `【未入鋏】${stObj.label}駅を通過・到着すると記念硬券に鋏が入ります。`}</p>
            <div class="koken-foot">
              <span class="koken-status">${unlocked ? '💮 入鋏済' : '🔒 未到達'}</span>
              <button class="mini-go-btn">🚃 向かう</button>
            </div>
          `;
          card.querySelector('.mini-go-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.innerWidth <= 820) {
              document.getElementById('sideDrawer').classList.add('closed');
              this.viewer._resizeCanvas();
            }
            this.viewer.flyTo(stObj.lat, stObj.lon, 130);
            this.embarkToStation(tk.st);
          });
          card.addEventListener('click', () => {
            this.viewer.flyTo(stObj.lat, stObj.lon, 145);
          });
          grid.appendChild(card);
        }
        frag.appendChild(grid);
        container.innerHTML = '';
        container.appendChild(frag);
      } else if (this.bookSubTab === 'ekiben') {
        const frag = document.createDocumentFragment();
        const list = document.createElement('div');
        list.className = 'ekiben-grid';

        for (const eb of EKIBEN_LIST) {
          const unlocked = this.gotEkiben.has(eb.id);
          const stObj = this.data.stations[eb.st];
          const card = document.createElement('div');
          card.className = 'ekiben-card' + (unlocked ? ' unlocked' : ' locked');
          card.innerHTML = `
            <div class="eb-icon">${unlocked ? eb.icon : '🥡'}</div>
            <div class="eb-body">
              <div class="eb-head">
                <strong>${eb.name}</strong>
                <span class="eb-st">${eb.region}・${stObj.label}駅</span>
              </div>
              <p class="eb-desc">${unlocked ? eb.desc : `${stObj.label}駅へ列車で訪れると購入・収録されます。`}</p>
            </div>
            <button class="mini-go-btn">🚃 向かう</button>
          `;
          card.querySelector('.mini-go-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.innerWidth <= 820) {
              document.getElementById('sideDrawer').classList.add('closed');
              this.viewer._resizeCanvas();
            }
            this.viewer.flyTo(stObj.lat, stObj.lon, 130);
            this.embarkToStation(eb.st);
          });
          list.appendChild(card);
        }
        frag.appendChild(list);
        container.innerHTML = '';
        container.appendChild(frag);
      } else {
        // 地域別＆特定地交83線達成率
        const regions = ['北海道', '東北', '関東・上信越', '東海・北陸', '関西', '中国', '四国', '九州'];
        let html = '<div class="reg-prog-list">';
        const spLines = this.data.lines.filter((l) => ['sp1', 'sp2', 'sp3'].includes(l.cat));
        const spDone = spLines.filter((l) => this.isLineComplete(l)).length;
        const spPct = ((spDone / spLines.length) * 100).toFixed(1);
        html += `
          <div class="bar-item highlight-box">
            <div class="bar-head"><span>🔥 特定地方交通線 全83線</span><strong>${spDone} / 83 線 (${spPct}%)</strong></div>
            <div class="bar-track"><div class="bar-fill sw-sp-bus" style="width:${spPct}%"></div></div>
          </div>
        `;
        for (const r of regions) {
          const rLines = this.data.lines.filter((l) => l.region === r);
          const rDone = rLines.filter((l) => this.isLineComplete(l)).length;
          const rPct = ((rDone / rLines.length) * 100).toFixed(1);
          html += `
            <div class="bar-item">
              <div class="bar-head"><span>${r}</span><strong>${rDone} / ${rLines.length} 線 (${rPct}%)</strong></div>
              <div class="bar-track"><div class="bar-fill sw-trunk" style="width:${rPct}%"></div></div>
            </div>
          `;
        }
        html += '</div>';
        container.innerHTML = html;
      }
    }
  }

  window.JNR_EKIBEN_REF = EKIBEN_LIST;
  window.TourModeController = TourModeController;
})();
