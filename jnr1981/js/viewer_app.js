// 1981年（昭和56年10月）国鉄在来線・史上最長ピーク完全再現マップ＆列車走行ビューア
(function () {
  'use strict';

  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) {
      this.rect(x, y, w, h);
    };
  }

  const DATA = window.JNR_1981_DATA;
  const COS_LAT = Math.cos((37.5 * Math.PI) / 180); // 日本列島標準緯度アスペクト補正

  // 地域ジャンプ定義
  const REGION_VIEWS = {
    '全国': { lat: 37.9, lon: 137.4, zoom: 42 },
    '北海道': { lat: 43.42, lon: 142.55, zoom: 112 },
    '東北': { lat: 39.25, lon: 140.65, zoom: 125 },
    '関東・上信越': { lat: 36.25, lon: 139.35, zoom: 165 },
    '東海・北陸': { lat: 35.75, lon: 137.25, zoom: 155 },
    '関西': { lat: 34.72, lon: 135.48, zoom: 205 },
    '中国': { lat: 34.75, lon: 132.75, zoom: 155 },
    '四国': { lat: 33.75, lon: 133.55, zoom: 195 },
    '九州': { lat: 32.58, lon: 130.78, zoom: 148 },
    '筑豊': { lat: 33.63, lon: 130.74, zoom: 280 },
  };

  // 全46都道府県（1981年国鉄在来線営業エリア）中心座標＆検索半径
  const PREF_LIST = [
    ['北海道', 43.35, 142.45, 2.8], ['青森県', 40.78, 140.82, 0.72], ['岩手県', 39.58, 141.25, 0.78],
    ['宮城県', 38.35, 140.92, 0.62], ['秋田県', 39.72, 140.18, 0.75], ['山形県', 38.45, 140.15, 0.68],
    ['福島県', 37.42, 140.25, 0.75], ['茨城県', 36.32, 140.35, 0.58], ['栃木県', 36.62, 139.88, 0.52],
    ['群馬県', 36.42, 139.02, 0.52], ['埼玉県', 35.98, 139.52, 0.42], ['千葉県', 35.52, 140.22, 0.62],
    ['東京都', 35.69, 139.62, 0.35], ['神奈川県', 35.42, 139.42, 0.38], ['新潟県', 37.55, 138.92, 0.92],
    ['富山県', 36.68, 137.22, 0.45], ['石川県', 36.78, 136.75, 0.68], ['福井県', 35.88, 136.18, 0.55],
    ['山梨県', 35.64, 138.62, 0.45], ['長野県', 36.15, 138.02, 0.78], ['岐阜県', 35.68, 137.05, 0.65],
    ['静岡県', 35.02, 138.38, 0.72], ['愛知県', 35.02, 137.08, 0.52], ['三重県', 34.58, 136.42, 0.68],
    ['滋賀県', 35.22, 136.12, 0.45], ['京都府', 35.18, 135.55, 0.58], ['大阪府', 34.66, 135.52, 0.36],
    ['兵庫県', 34.95, 134.85, 0.68], ['奈良県', 34.48, 135.82, 0.42], ['和歌山県', 33.92, 135.42, 0.65],
    ['鳥取県', 35.42, 133.85, 0.58], ['島根県', 35.05, 132.55, 0.85], ['岡山県', 34.85, 133.85, 0.58],
    ['広島県', 34.55, 132.75, 0.68], ['山口県', 34.18, 131.45, 0.72], ['徳島県', 34.02, 134.25, 0.52],
    ['香川県', 34.25, 133.95, 0.42], ['愛媛県', 33.65, 132.85, 0.72], ['高知県', 33.45, 133.35, 0.72],
    ['福岡県', 33.62, 130.65, 0.55], ['佐賀県', 33.28, 130.15, 0.45], ['長崎県', 33.05, 129.78, 0.58],
    ['熊本県', 32.65, 130.72, 0.62], ['大分県', 33.22, 131.45, 0.58], ['宮崎県', 32.08, 131.32, 0.72],
    ['鹿児島県', 31.62, 130.58, 0.78],
  ];

  // 日本の主要山系（段彩レリーフ陰影用）
  const MOUNTAINS = [
    { lat: 35.36, lon: 138.73, h: 1.0, rLat: 0.16, rLon: 0.18 },
    { lat: 35.65, lon: 138.15, h: 0.85, rLat: 0.42, rLon: 0.28 },
    { lat: 36.35, lon: 137.65, h: 0.9, rLat: 0.48, rLon: 0.26 },
    { lat: 36.82, lon: 138.92, h: 0.68, rLat: 0.32, rLon: 0.38 },
    { lat: 34.22, lon: 135.90, h: 0.58, rLat: 0.30, rLon: 0.34 },
    { lat: 35.30, lon: 134.30, h: 0.50, rLat: 0.28, rLon: 0.95 },
    { lat: 33.82, lon: 133.65, h: 0.62, rLat: 0.22, rLon: 0.62 },
    { lat: 32.85, lon: 131.12, h: 0.60, rLat: 0.42, rLon: 0.32 },
    { lat: 38.25, lon: 140.50, h: 0.62, rLat: 0.95, rLon: 0.28 },
    { lat: 39.85, lon: 140.90, h: 0.65, rLat: 0.85, rLon: 0.30 },
    { lat: 43.65, lon: 142.85, h: 0.78, rLat: 0.55, rLon: 0.48 },
    { lat: 42.55, lon: 142.90, h: 0.62, rLat: 0.45, rLon: 0.22 },
  ];

  const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // モード＆状況連動・オリジナル5曲WebAudioシンセBGMスコア定義（各曲8小節＝128ステップ構成）
  const BGM_TRACKS = {
    // ① 🗺️ 鑑賞モード：『昭和56年・中央列車指令室』（暖かみのあるCTC指令盤ローファイ・アンビエント）
    viewer: {
      title: '昭和56年・中央列車指令室',
      bpm: 84,
      chords: [
        [53, 60, 64, 69], // Fmaj7
        [52, 59, 62, 67], // Em7
        [50, 57, 60, 64], // Dm9
        [48, 55, 59, 62], // Cmaj9
        [46, 53, 57, 62], // Bbmaj7
        [45, 52, 55, 60], // Am7
        [43, 50, 53, 57], // Gm9
        [48, 53, 55, 60], // Csus4
      ],
      bass: [41, 40, 38, 36, 34, 33, 31, 36],
      arpOrder: [0, 1, 2, 3, 2, 1, 3, 2],
      melody: [
        [4, 72, 6], [12, 76, 4], [16, 74, 8], [26, 71, 6],
        [36, 69, 6], [44, 72, 4], [48, 71, 10],
        [68, 74, 6], [76, 77, 4], [80, 76, 8], [90, 72, 6],
        [98, 69, 6], [106, 72, 6], [112, 74, 8], [120, 76, 6],
      ],
      step(aud, st, t, sd) {
        const bar = st >> 4;
        const sub = st & 15;
        const ch = (bar === 7 && sub >= 8) ? [48, 52, 58, 60] : this.chords[bar];
        if (sub === 0) {
          aud._bgmPad(ch, t, sd * 15.5, 0.036);
          aud._bgmBass(this.bass[bar], t, sd * 13, 0.068, false);
        }
        if (sub === 8 && bar === 7) {
          aud._bgmPad(ch, t, sd * 7.8, 0.032);
        }
        if ((sub & 1) === 0) {
          const note = ch[this.arpOrder[(sub >> 1) & 7]] + 12;
          aud._bgmEpiano([note], t, sd * 2.6, 0.032, true);
        }
        for (let i = 0; i < this.melody.length; i++) {
          const m = this.melody[i];
          if (m[0] === st) aud._bgmLead(m[1], t, sd * m[2], 0.038, 'night');
        }
      },
    },

    // ② 🎫💴 乗りつぶし・予算やりくり旅（昼）：『陽だまりのボックス席と駅弁の旅』（昭和旅番組風ほっこりフォーク＆エレピ）
    travel_day: {
      title: '陽だまりのボックス席と駅弁の旅',
      bpm: 106,
      chords: [
        [60, 64, 67],     // C
        [59, 62, 67],     // G/B
        [57, 60, 64, 67], // Am7
        [55, 59, 62, 64], // Em7
        [53, 57, 60, 64], // Fmaj7
        [52, 55, 60, 64], // C/E
        [50, 53, 57, 60], // Dm7
        [55, 59, 62, 65], // G7
      ],
      bassPair: [
        [48, 55], [47, 55], [45, 52], [40, 47],
        [41, 48], [40, 48], [38, 45], [43, 50],
      ],
      melody: [
        [0, 76, 4], [4, 79, 4], [8, 81, 4], [12, 79, 4],
        [16, 74, 6], [22, 76, 2], [24, 79, 7],
        [32, 72, 4], [36, 76, 4], [40, 79, 4], [44, 81, 4],
        [48, 79, 6], [54, 76, 2], [56, 74, 7],
        [64, 81, 6], [70, 79, 2], [72, 77, 4], [76, 76, 4],
        [80, 79, 6], [86, 76, 2], [88, 72, 7],
        [96, 74, 4], [100, 76, 4], [104, 77, 4], [108, 81, 4],
        [112, 79, 11], [124, 74, 3],
      ],
      step(aud, st, t, sd) {
        const bar = st >> 4;
        const sub = st & 15;
        const ch = (bar === 7 && sub < 8) ? [55, 60, 62, 65] : this.chords[bar];
        const bp = this.bassPair[bar];
        if (sub === 0) aud._bgmPad(ch, t, sd * 15, 0.022);
        // 軽快な汽車旅ツービート・ウッドベース
        if (sub === 0 || sub === 8) aud._bgmBass(bp[0], t, sd * 3.6, 0.078, false);
        if (sub === 4 || sub === 12) aud._bgmBass(bp[1], t, sd * 3.2, 0.064, false);
        // 裏拍のエレピ・カッティング和音
        if (sub === 2 || sub === 6 || sub === 10 || sub === 14) {
          aud._bgmEpiano(ch, t, sd * 1.9, sub === 6 || sub === 14 ? 0.032 : 0.022, false);
        }
        // 汽車のリズムを刻む優しいブラシドラム
        if (sub === 0 || sub === 8) aud._bgmDrum('kick', t, 0.065);
        if (sub === 4 || sub === 12) aud._bgmDrum('brush', t, 0.036);
        if (sub === 2 || sub === 6 || sub === 10 || sub === 14 || sub === 15) aud._bgmDrum('hat', t, 0.018);
        for (let i = 0; i < this.melody.length; i++) {
          const m = this.melody[i];
          if (m[0] === st) aud._bgmLead(m[1], t, sd * m[2], 0.052, 'folk');
        }
      },
    },

    // ③ 🌙 乗りつぶし・予算やりくり旅（夕暮れ〜夜汽車・ブルートレイン）：『ブルートレイン・午前二時の車窓』（哀愁ローズエレピ＆ジャズバラード）
    travel_night: {
      title: 'ブルートレイン・午前二時の車窓',
      bpm: 76,
      chords: [
        [57, 60, 64, 67, 71], // Am9
        [53, 57, 60, 64, 69], // Dm9
        [53, 59, 62, 64, 69], // G13
        [52, 55, 59, 62, 67], // Cmaj9
        [53, 57, 60, 64],     // Fmaj7
        [53, 57, 59, 62],     // Bm7b5 (後半 E7b9)
        [57, 60, 64, 67, 71], // Am9
        [53, 57, 60, 64],     // Fmaj7 (後半 E7)
      ],
      bassWalk: [
        [45, 48, 52, 50], [50, 53, 57, 45], [43, 47, 50, 49], [48, 52, 55, 43],
        [41, 45, 48, 45], [47, 50, 40, 44], [45, 48, 52, 48], [41, 45, 40, 44],
      ],
      melody: [
        [2, 76, 6], [8, 72, 3], [11, 71, 2], [13, 69, 7],
        [22, 77, 5], [27, 76, 3], [30, 74, 8],
        [38, 79, 5], [43, 76, 3], [46, 74, 2], [48, 72, 12],
        [66, 81, 5], [71, 79, 3], [74, 77, 3], [77, 76, 5],
        [82, 74, 5], [87, 77, 3], [90, 76, 4], [94, 71, 4],
        [98, 72, 6], [104, 71, 3], [107, 69, 9],
        [118, 71, 8],
      ],
      step(aud, st, t, sd) {
        const bar = st >> 4;
        const sub = st & 15;
        let ch = this.chords[bar];
        if (bar === 5 && sub >= 8) ch = [52, 56, 59, 62, 65];
        if (bar === 7 && sub >= 8) ch = [52, 56, 59, 64];

        if (sub === 0) {
          aud._bgmEpiano(ch, t, sd * 8.5, 0.035, true);
          aud._bgmPad(ch.slice(0, 3), t, sd * 15.2, 0.022);
        }
        if (sub === 8 && (bar === 5 || bar === 7 || bar === 2)) {
          aud._bgmEpiano(ch, t, sd * 7.5, 0.032, true);
        }
        if (sub === 6 || sub === 14) {
          const topNote = ch[ch.length - 1];
          aud._bgmEpiano([topNote], t, sd * 2.5, 0.022, true);
        }
        // 深夜のしっとりウォーキング・ウッドベース
        if ((sub & 3) === 0) {
          aud._bgmBass(this.bassWalk[bar][sub >> 2], t, sd * 3.9, 0.072, false);
        }
        // 控えめなジャズライド＆ブラシ
        if (sub === 0 || sub === 4 || sub === 7 || sub === 8 || sub === 12 || sub === 15) {
          aud._bgmDrum('hat', t, sub % 4 === 0 ? 0.017 : 0.011);
        }
        if (sub === 8) aud._bgmDrum('brush', t, 0.024);

        for (let i = 0; i < this.melody.length; i++) {
          const m = this.melody[i];
          if (m[0] === st) aud._bgmLead(m[1], t, sd * m[2], 0.048, 'night');
        }
      },
    },

    // ④ 🚨 逃走鬼ごっこ（通常・鈍行ステルス潜伏中）：『鈍行列車に消えた影』（昭和刑事ドラマ風クール潜伏ジャズファンク）
    chase_stealth: {
      title: '鈍行列車に消えた影（潜伏テーマ）',
      bpm: 116,
      chords: [
        [53, 57, 60, 64], // Dm9
        [53, 57, 60, 64], // Dm9
        [53, 58, 62, 65], // Gm7
        [52, 58, 62, 64], // C9
        [53, 57, 60, 64], // Dm9
        [53, 57, 60, 64], // Dm9
        [53, 56, 58, 62], // Bb7
        [52, 55, 57, 61], // A7#9
      ],
      // シンコペーションの効いた刑事ドラマ風マイナー・ファンクベース（16ステップ×8小節）
      roots: [38, 38, 43, 36, 38, 38, 46, 45],
      melody: [
        [0, 69, 2], [3, 72, 2], [6, 74, 5], [12, 72, 2], [14, 69, 2],
        [18, 76, 3], [22, 74, 3], [26, 72, 4],
        [32, 70, 2], [35, 74, 2], [38, 77, 5], [44, 76, 3],
        [48, 74, 3], [52, 72, 3], [56, 69, 6],
        [64, 69, 2], [67, 72, 2], [70, 74, 4], [75, 77, 3], [78, 79, 4],
        [84, 77, 3], [88, 74, 6],
        [96, 77, 3], [100, 76, 3], [104, 74, 3], [108, 70, 3],
        [112, 73, 6], [120, 76, 4], [124, 73, 3],
      ],
      step(aud, st, t, sd) {
        const bar = st >> 4;
        const sub = st & 15;
        const ch = this.chords[bar];
        const r = this.roots[bar];

        // 渋いシンコペーション・ファンクベース
        const bassPat = [0, -1, -1, 3, -1, 0, 5, -1, 7, -1, 5, -1, 3, -1, 0, -2];
        const bOff = bassPat[sub];
        if (bOff !== -1) {
          aud._bgmBass(r + (bOff === -2 ? -2 : bOff), t, sd * 1.85, 0.082, true);
        }
        // クラビネット／ローズの鋭い裏拍コードスタブ
        if (sub === 3 || sub === 6 || sub === 11 || sub === 14) {
          aud._bgmEpiano(ch, t, sd * 1.35, sub === 6 ? 0.036 : 0.025, true);
        }
        // 尾行・張り込みグルーヴのタイトなドラム
        if (sub === 0 || sub === 7 || sub === 10) aud._bgmDrum('kick', t, 0.082);
        if (sub === 4 || sub === 12) aud._bgmDrum('snare', t, 0.052);
        if ((sub & 1) === 0 || sub === 15) aud._bgmDrum('hat', t, sub % 4 === 2 ? 0.026 : 0.016);

        for (let i = 0; i < this.melody.length; i++) {
          const m = this.melody[i];
          if (m[0] === st) aud._bgmLead(m[1], t, sd * m[2], 0.048, 'spy');
        }
      },
    },

    // ⑤ 🔥 逃走鬼ごっこ（鬼45km以内肉薄 or L特急・急行で位置バレ爆走中！）：『非常線突破！L特急緊急追跡』（緊迫16ビート・チェイス曲）
    chase_crisis: {
      title: '非常線突破！L特急緊急追跡（ピンチ＆特急チェイス）',
      bpm: 144,
      chords: [
        [52, 55, 59, 64], // Em
        [50, 55, 59, 64], // Em/D
        [48, 55, 59, 64], // Cmaj7
        [50, 57, 62, 66], // D
        [45, 52, 55, 60], // Am7
        [47, 54, 57, 62], // Bm7
        [48, 55, 60, 64], // C
        [47, 51, 54, 59], // B7
      ],
      roots: [40, 38, 36, 38, 33, 35, 36, 35],
      melody: [
        [0, 71, 2], [2, 76, 4], [6, 78, 2], [8, 79, 4], [12, 78, 2], [14, 76, 2],
        [16, 74, 6], [22, 76, 2], [24, 71, 6],
        [32, 72, 2], [34, 76, 4], [38, 79, 2], [40, 81, 4], [44, 79, 4],
        [48, 78, 6], [54, 79, 2], [56, 81, 6],
        [64, 83, 4], [68, 79, 2], [70, 76, 4], [74, 79, 2], [76, 81, 4],
        [80, 83, 6], [86, 81, 2], [88, 78, 6],
        [96, 79, 3], [99, 78, 3], [102, 76, 4], [106, 74, 2], [108, 72, 4],
        [112, 71, 8], [120, 75, 4], [124, 78, 4],
      ],
      step(aud, st, t, sd) {
        const bar = st >> 4;
        const sub = st & 15;
        const ch = (bar === 7 && sub < 8) ? [47, 52, 54, 59] : this.chords[bar];
        const r = this.roots[bar];

        // 疾走する16ビート・オクターブ・シンセベース
        const oct = (sub & 1) === 1 ? 12 : 0;
        if (sub !== 5 && sub !== 13) {
          aud._bgmBass(r + oct, t, sd * 0.92, (sub & 3) === 0 ? 0.088 : 0.066, true);
        }
        // 刑事アクション風シンセブラス・ヒット
        if (sub === 0 || sub === 6 || sub === 12) {
          aud._bgmPad(ch, t, sd * (sub === 0 ? 3.5 : 2.2), sub === 0 ? 0.048 : 0.036);
        }
        // 緊迫4つ打ちキック＋スネア＋16分ハイハット刻み
        if ((sub & 3) === 0 || sub === 14) aud._bgmDrum('kick', t, 0.095);
        if (sub === 4 || sub === 12) aud._bgmDrum('snare', t, 0.072);
        aud._bgmDrum(sub === 2 || sub === 10 ? 'openhat' : 'hat', t, (sub & 1) === 0 ? 0.025 : 0.015);

        for (let i = 0; i < this.melody.length; i++) {
          const m = this.melody[i];
          if (m[0] === st) aud._bgmLead(m[1], t, sd * m[2], 0.056, 'brass');
        }
      },
    },
  };

  // 昭和国鉄WebAudioチャイム＆5曲ダイナミックBGMシンセサイザー
  class JnrAudio {
    constructor() {
      let savedMode = 'all';
      try {
        const s = localStorage.getItem('jnr1981_audio_mode');
        if (s === 'all' || s === 'se' || s === 'mute') savedMode = s;
      } catch (_e) { /* ignore */ }

      this.audioMode = savedMode; // 'all' (🎵BGM+SE) | 'se' (🚃SEのみ) | 'mute' (🔇消音)
      this.enabled = savedMode !== 'mute';
      this.bgmEnabled = savedMode === 'all';

      this.ctx = null;
      this._noiseBuf = null;
      this.bgmDryBus = null;
      this.bgmEchoIn = null;
      this.bgmMasterGain = null;

      this.currentTrackId = 'viewer';
      this._bgmTimer = null;
      this._bgmNextNoteTime = 0;
      this._bgmStep = 0;
      this._bgmDuckUntil = 0;
      this._lastTrackSwitchMs = 0;
      this._inChaseCrisis = false;
    }

    _ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        } catch (_e) {
          this.ctx = null;
        }
        if (this.ctx) this._setupBgmBus();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _setupBgmBus() {
      const ctx = this.ctx;
      if (!ctx) return;

      // 1秒分のホワイトノイズバッファ（ブラシスネア・ハイハット・カメラシャッター共通利用）
      const sr = ctx.sampleRate;
      const buf = ctx.createBuffer(1, sr, sr);
      const chData = buf.getChannelData(0);
      for (let i = 0; i < sr; i++) chData[i] = Math.random() * 2 - 1;
      this._noiseBuf = buf;

      // 温かい1981年アナログテープ風マスターローパス＆ディレイ空間バス
      this.bgmDryBus = ctx.createGain();
      this.bgmEchoIn = ctx.createGain();
      const delay = ctx.createDelay(0.6);
      delay.delayTime.value = 0.27;
      const fb = ctx.createGain();
      fb.gain.value = 0.26;
      const echoLP = ctx.createBiquadFilter();
      echoLP.type = 'lowpass';
      echoLP.frequency.value = 1750;
      const echoWet = ctx.createGain();
      echoWet.gain.value = 0.22;

      const masterLP = ctx.createBiquadFilter();
      masterLP.type = 'lowpass';
      masterLP.frequency.value = 2850;
      masterLP.Q.value = 0.6;

      this.bgmMasterGain = ctx.createGain();
      this.bgmMasterGain.gain.value = this.bgmEnabled ? 0.36 : 0.0001;

      this.bgmDryBus.connect(masterLP);
      this.bgmEchoIn.connect(delay);
      delay.connect(echoLP);
      echoLP.connect(fb);
      fb.connect(delay);
      echoLP.connect(echoWet);
      echoWet.connect(masterLP);
      masterLP.connect(this.bgmMasterGain);
      this.bgmMasterGain.connect(ctx.destination);
    }

    // ユーザーの初回画面タップ／キー操作でAudioContextを解禁しBGMシーケンサを起動
    unlockAndStartBgm() {
      if (this.audioMode === 'mute') return;
      const ctx = this._ensure();
      if (!ctx) return;
      if (this.bgmEnabled && !this._bgmTimer) {
        this._startBgmLoop();
      }
    }

    setAudioMode(mode) {
      if (mode !== 'all' && mode !== 'se' && mode !== 'mute') mode = 'all';
      this.audioMode = mode;
      this.enabled = mode !== 'mute';
      this.bgmEnabled = mode === 'all';
      try { localStorage.setItem('jnr1981_audio_mode', mode); } catch (_e) { /* ignore */ }

      if (mode === 'mute') {
        this._stopBgmLoop();
        if (this.ctx && this.bgmMasterGain) {
          this.bgmMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
        }
      } else if (mode === 'se') {
        this._ensure();
        this._stopBgmLoop();
        if (this.ctx && this.bgmMasterGain) {
          this.bgmMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
        }
        this.playClick();
      } else {
        const ctx = this._ensure();
        if (ctx && this.bgmMasterGain) {
          this.bgmMasterGain.gain.setTargetAtTime(0.36, ctx.currentTime, 0.14);
        }
        this._startBgmLoop();
        this.playClick();
      }
    }

    cycleAudioMode() {
      const next = this.audioMode === 'all' ? 'se' : (this.audioMode === 'se' ? 'mute' : 'all');
      this.setAudioMode(next);
      return next;
    }

    getCurrentTrackTitle() {
      const tr = BGM_TRACKS[this.currentTrackId] || BGM_TRACKS.viewer;
      return tr.title;
    }

    setTrack(trackId, immediate = false) {
      if (!BGM_TRACKS[trackId] || this.currentTrackId === trackId) return false;
      const nowMs = performance.now();
      if (!immediate && nowMs - this._lastTrackSwitchMs < 1100) return false;
      this._lastTrackSwitchMs = nowMs;
      this.currentTrackId = trackId;
      this._bgmStep = 0;
      if (this.ctx && this.bgmMasterGain && this.bgmEnabled) {
        const now = this.ctx.currentTime;
        this.bgmMasterGain.gain.cancelScheduledValues(now);
        this.bgmMasterGain.gain.setTargetAtTime(0.14, now, 0.06);
        this.bgmMasterGain.gain.setTargetAtTime(0.36, now + 0.14, 0.18);
        this._bgmNextNoteTime = Math.max(this._bgmNextNoteTime, now + 0.05);
      }
      return true;
    }

    // モード・時間帯・逃走ピンチ状況に応じて5曲を自動選曲！
    syncContext(viewer, forceImmediate = false) {
      if (!viewer) return;
      let target = 'viewer';
      const wv = viewer.windowView;
      if (viewer.appMode === 'viewer') {
        if (wv && wv.visible && wv.ridingTrain) {
          const sky = wv._getEffectiveSky ? wv._getEffectiveSky() : 'day';
          target = (sky === 'night' || sky === 'sunset' || wv.carriage === 'bluetrain') ? 'travel_night' : 'travel_day';
        } else {
          target = 'viewer';
        }
      } else if (viewer.appMode === 'tour' || viewer.appMode === 'quest' || viewer.appMode === 'live') {
        const sky = (wv && wv._getEffectiveSky) ? wv._getEffectiveSky() : 'day';
        const isNightCar = !!(wv && wv.carriage === 'bluetrain');
        target = (sky === 'night' || sky === 'sunset' || isNightCar) ? 'travel_night' : 'travel_day';
      } else if (viewer.appMode === 'chase') {
        const c = viewer.chase;
        const activeMatch = !!(c && c.active && !c.finished);
        if (!activeMatch) {
          this._inChaseCrisis = false;
        } else if (c.isSpottedNow() || (c.huntersReleased && c.dangerDistKm <= 45 && !c.isOnFerrySeaNow())) {
          this._inChaseCrisis = true;
        } else if (!c.isSpottedNow() && (!c.huntersReleased || c.dangerDistKm >= 52 || c.isOnFerrySeaNow())) {
          this._inChaseCrisis = false;
        }
        target = this._inChaseCrisis ? 'chase_crisis' : 'chase_stealth';
      }
      this.setTrack(target, forceImmediate);
      if (this.bgmEnabled && this.ctx && this.ctx.state === 'running' && !this._bgmTimer) {
        this._startBgmLoop();
      }
    }

    _startBgmLoop() {
      if (this._bgmTimer || !this.bgmEnabled) return;
      const ctx = this._ensure();
      if (!ctx) return;
      this._bgmNextNoteTime = ctx.currentTime + 0.06;
      this._bgmTimer = setInterval(() => this._scheduleBgmTick(), 85);
    }

    _stopBgmLoop() {
      if (this._bgmTimer) {
        clearInterval(this._bgmTimer);
        this._bgmTimer = null;
      }
    }

    _scheduleBgmTick() {
      if (!this.bgmEnabled || !this.ctx || !this.bgmDryBus) return;
      if (typeof document !== 'undefined' && document.hidden) {
        this._bgmNextNoteTime = this.ctx.currentTime + 0.1;
        return;
      }
      if (this.ctx.state !== 'running') return;

      const track = BGM_TRACKS[this.currentTrackId] || BGM_TRACKS.viewer;
      const stepSec = 60 / track.bpm / 4; // 16分音符1ステップ秒数
      const now = this.ctx.currentTime;
      if (this._bgmNextNoteTime < now - 0.12) {
        this._bgmNextNoteTime = now + 0.03;
      }

      // チャイム放送ダッキング終了復帰
      if (this._bgmDuckUntil > 0 && now >= this._bgmDuckUntil && this.bgmMasterGain) {
        this._bgmDuckUntil = 0;
        this.bgmMasterGain.gain.setTargetAtTime(0.36, now, 0.25);
      }

      while (this._bgmNextNoteTime < now + 0.22) {
        track.step(this, this._bgmStep, this._bgmNextNoteTime, stepSec);
        this._bgmStep = (this._bgmStep + 1) & 127;
        this._bgmNextNoteTime += stepSec;
      }
    }

    // 車内チャイム・発車ベルが鳴る瞬間だけBGMを少し下げて放送を際立たせる（本物の車内放送感！）
    _duckBgm(durSec = 1.4) {
      if (!this.bgmEnabled || !this.ctx || !this.bgmMasterGain) return;
      const now = this.ctx.currentTime;
      this._bgmDuckUntil = Math.max(this._bgmDuckUntil, now + durSec);
      this.bgmMasterGain.gain.setTargetAtTime(0.14, now, 0.05);
    }

    // --- BGM専用シンセ楽器ボイス群 ---
    _bgmPad(midis, t, dur, vol) {
      const ctx = this.ctx;
      if (!ctx || !this.bgmDryBus) return;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1050, t);
      const g = ctx.createGain();
      const atk = Math.min(0.16, dur * 0.25);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + atk);
      g.gain.setValueAtTime(vol * 0.85, t + Math.max(atk, dur - 0.12));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.18);
      lp.connect(g);
      g.connect(this.bgmDryBus);

      for (let i = 0; i < midis.length; i++) {
        const hz = midiToHz(midis[i]);
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        o1.type = 'sawtooth';
        o2.type = 'triangle';
        o1.frequency.setValueAtTime(hz, t);
        o2.frequency.setValueAtTime(hz, t);
        o1.detune.setValueAtTime(-5, t);
        o2.detune.setValueAtTime(5, t);
        o1.connect(lp);
        o2.connect(lp);
        o1.start(t);
        o2.start(t);
        o1.stop(t + dur + 0.2);
        o2.stop(t + dur + 0.2);
      }
    }

    _bgmEpiano(midis, t, dur, vol, sendEcho = false) {
      const ctx = this.ctx;
      if (!ctx || !this.bgmDryBus) return;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * 0.22), t + dur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
      g.connect(this.bgmDryBus);
      if (sendEcho && this.bgmEchoIn) g.connect(this.bgmEchoIn);

      for (let i = 0; i < midis.length; i++) {
        const hz = midiToHz(midis[i]);
        const fund = ctx.createOscillator();
        fund.type = 'sine';
        fund.frequency.setValueAtTime(hz, t);
        fund.connect(g);
        fund.start(t);
        fund.stop(t + dur + 0.1);

        // ローズ・エレピ特有のベル倍音アタック
        const tine = ctx.createOscillator();
        const tg = ctx.createGain();
        tine.type = 'triangle';
        tine.frequency.setValueAtTime(hz * 2, t);
        tg.gain.setValueAtTime(0.28, t);
        tg.gain.exponentialRampToValueAtTime(0.01, t + Math.min(0.16, dur * 0.5));
        tine.connect(tg);
        tg.connect(g);
        tine.start(t);
        tine.stop(t + Math.min(0.22, dur + 0.05));
      }
    }

    _bgmBass(midi, t, dur, vol, snappy = false) {
      const ctx = this.ctx;
      if (!ctx || !this.bgmDryBus) return;
      const hz = midiToHz(midi);
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = snappy ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(hz, t);
      lp.type = 'lowpass';
      lp.Q.value = snappy ? 2.4 : 0.9;
      lp.frequency.setValueAtTime(snappy ? 920 : 440, t);
      lp.frequency.exponentialRampToValueAtTime(snappy ? 230 : 185, t + Math.min(0.18, dur * 0.8));

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.bgmDryBus);
      osc.start(t);
      osc.stop(t + dur + 0.06);
    }

    _bgmLead(midi, t, dur, vol, style = 'folk') {
      const ctx = this.ctx;
      if (!ctx || !this.bgmDryBus) return;
      const hz = midiToHz(midi);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      const g = ctx.createGain();

      if (style === 'brass') {
        lp.frequency.setValueAtTime(420, t);
        lp.frequency.linearRampToValueAtTime(2400, t + 0.035);
        lp.frequency.exponentialRampToValueAtTime(1150, t + dur);
        lp.Q.value = 1.4;
      } else if (style === 'spy') {
        lp.frequency.setValueAtTime(1850, t);
        lp.frequency.exponentialRampToValueAtTime(680, t + Math.min(0.24, dur));
        lp.Q.value = 2.2;
      } else if (style === 'night') {
        lp.frequency.setValueAtTime(1320, t);
        lp.Q.value = 0.8;
      } else {
        lp.frequency.setValueAtTime(1750, t);
        lp.Q.value = 0.7;
      }

      const atk = style === 'night' ? 0.045 : 0.018;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + atk);
      g.gain.setValueAtTime(vol * 0.82, t + Math.max(atk, dur * 0.72));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);

      lp.connect(g);
      g.connect(this.bgmDryBus);
      if (this.bgmEchoIn) g.connect(this.bgmEchoIn);

      const o1 = ctx.createOscillator();
      o1.type = (style === 'folk') ? 'triangle' : 'sawtooth';
      o1.frequency.setValueAtTime(hz, t);
      o1.connect(lp);
      o1.start(t);
      o1.stop(t + dur + 0.1);

      if (style === 'brass' || style === 'folk') {
        const o2 = ctx.createOscillator();
        o2.type = style === 'brass' ? 'sawtooth' : 'sine';
        o2.frequency.setValueAtTime(style === 'folk' ? hz * 2 : hz, t);
        if (style === 'brass') o2.detune.setValueAtTime(7, t);
        const o2g = ctx.createGain();
        o2g.gain.value = style === 'folk' ? 0.22 : 0.85;
        o2.connect(o2g);
        o2g.connect(lp);
        o2.start(t);
        o2.stop(t + dur + 0.1);
      }

      // 長音に心地よいビブラートを付与
      if (dur >= 0.28) {
        const lfo = ctx.createOscillator();
        const lfoG = ctx.createGain();
        lfo.frequency.value = 5.2;
        lfoG.gain.setValueAtTime(0.0, t);
        lfoG.gain.linearRampToValueAtTime(hz * 0.0065, t + 0.16);
        lfo.connect(lfoG);
        lfoG.connect(o1.frequency);
        lfo.start(t);
        lfo.stop(t + dur + 0.1);
      }
    }

    _bgmDrum(kind, t, vol) {
      const ctx = this.ctx;
      if (!ctx || !this.bgmDryBus) return;

      if (kind === 'kick') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(132, t);
        osc.frequency.exponentialRampToValueAtTime(44, t + 0.085);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        osc.connect(g);
        g.connect(this.bgmDryBus);
        osc.start(t);
        osc.stop(t + 0.15);
        return;
      }

      if (!this._noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();

      let dur = 0.05;
      if (kind === 'hat' || kind === 'openhat') {
        flt.type = 'highpass';
        flt.frequency.value = kind === 'openhat' ? 5200 : 6400;
        dur = kind === 'openhat' ? 0.13 : 0.042;
      } else if (kind === 'brush') {
        flt.type = 'bandpass';
        flt.frequency.value = 1450;
        flt.Q.value = 0.9;
        dur = 0.095;
      } else {
        // snare
        flt.type = 'highpass';
        flt.frequency.value = 1150;
        dur = 0.125;
        const body = ctx.createOscillator();
        const bg = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(185, t);
        body.frequency.exponentialRampToValueAtTime(92, t + 0.07);
        bg.gain.setValueAtTime(vol * 0.7, t);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        body.connect(bg);
        bg.connect(this.bgmDryBus);
        body.start(t);
        body.stop(t + 0.1);
      }

      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.bgmDryBus);
      src.start(t);
      src.stop(t + dur + 0.02);
    }

    // --- 効果音（SE）群 ---
    playNotes(notes, wave = 'triangle', gainPeak = 0.06) {
      const ctx = this._ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      notes.forEach(([freq, offset, dur]) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, now + offset);
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.exponentialRampToValueAtTime(gainPeak, now + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.03);
      });
    }
    // 客車・特急チャイム『ハイケンスのセレナーデ』モチーフ
    playLimitedChime() {
      this._duckBgm(1.9);
      this.playNotes([
        [587.33, 0.00, 0.24],
        [739.99, 0.20, 0.24],
        [880.00, 0.40, 0.30],
        [1174.66, 0.66, 0.46],
        [987.77, 1.05, 0.35],
        [880.00, 1.34, 0.52],
      ], 'sine', 0.058);
    }
    // 気動車オルゴール『アルプスの牧場』モチーフ
    playLocalChime() {
      this._duckBgm(1.1);
      this.playNotes([
        [523.25, 0.00, 0.16],
        [659.25, 0.15, 0.16],
        [783.99, 0.30, 0.22],
        [1046.50, 0.50, 0.36],
      ], 'triangle', 0.052);
    }
    // 連絡船ドラ・汽笛和音
    playFerryHorn() {
      this._duckBgm(1.0);
      this.playNotes([
        [146.83, 0.00, 0.65],
        [220.00, 0.02, 0.65],
      ], 'sawtooth', 0.038);
    }
    // 国鉄駅のホーム発車ベル『ジリリリリ…』金属電鈴シンセ
    playDepartureBell() {
      this._duckBgm(0.9);
      const strikes = [];
      for (let i = 0; i < 9; i++) {
        strikes.push([i % 2 === 0 ? 1175 : 1318, i * 0.055, 0.05]);
      }
      this.playNotes(strikes, 'triangle', 0.044);
    }
    playClick() {
      this.playNotes([[880, 0, 0.06]], 'sine', 0.03);
    }
    // 昭和の一眼レフ機械式フィルムシャッター音『カシャッ！』
    playShutter() {
      const ctx = this._ensure();
      if (!ctx) return;
      this.playNotes([[1680, 0, 0.025], [1240, 0.038, 0.03]], 'triangle', 0.036);
      if (this._noiseBuf) {
        const now = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = this._noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2600;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        src.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.06);
      }
    }
    // 昭和の電報モールス緊急信号音『ト・ト・ト・ツー・ツー…』
    playMorseAlert() {
      this.playNotes([
        [1046, 0.00, 0.055],
        [1046, 0.08, 0.055],
        [1046, 0.16, 0.055],
        [1046, 0.27, 0.14],
        [1046, 0.45, 0.14],
      ], 'square', 0.028);
    }
    // 鬼接近時の低音心拍ドラム『ドクン…ドクン…』
    playHeartbeat(critical = false) {
      const g = critical ? 0.078 : 0.054;
      this.playNotes([
        [62, 0.00, 0.09],
        [48, 0.13, 0.12],
      ], 'sine', g);
    }
    // 線路の継ぎ目『ガタン・ゴトン』（鉄橋通過時は金属共鳴音付き）
    playRailJoint(onBridge = false) {
      if (onBridge) {
        this.playNotes([
          [210, 0.00, 0.045],
          [165, 0.07, 0.05],
          [205, 0.24, 0.045],
          [160, 0.31, 0.05],
        ], 'triangle', 0.028);
      } else {
        this.playNotes([
          [118, 0.00, 0.038],
          [96,  0.07, 0.042],
          [114, 0.25, 0.038],
          [92,  0.32, 0.042],
        ], 'triangle', 0.022);
      }
    }
  }

  class Jnr1981Viewer {
    constructor() {
      this.canvas = document.getElementById('mapCanvas');
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.audio = new JnrAudio();

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.viewW = 800;
      this.viewH = 600;

      // カメラ状態（初期は全国俯瞰）
      this.camLat = 37.9;
      this.camLon = 137.4;
      this.zoom = 42; // 1度あたりのCSSピクセル数
      this.minZoom = 21;
      this.maxZoom = 1100;
      this.animCam = null;

      // 表示状態
      this.appMode = 'viewer'; // 'viewer' | 'tour' | 'quest'
      this.theme = 'night';    // 'night' | 'day'
      this.preset = 'all';     // 'all' | 'sp83' | 'vanished' | 'after'
      this.layers = {
        shinkansen: true,
        trunk: true,
        regional: true,
        sp_bus: true,
        sp_third: true,
        ferry: true,
      };
      this.showTrains = true;
      this.showLongestTicket = false;
      this.trainSpeed = 1; // 0, 1, 3, 8

      // 選択＆ホバー状態
      this.selectedLine = null;
      this.selectedTrain = null;
      this.hoveredLine = null;
      this.followTrain = null;
      this._tourGreeted = false;

      // フィルタリング状態（ドロワー）
      this.drawerCat = 'all';
      this.drawerSearch = '';

      // 地形オフスクリーンキャンバス（夜間・昼間）
      this.gridSpec = null;
      this.terrainNight = null;
      this.terrainDay = null;

      // 事前計算した路線バウンディングボックス＆列車累積距離テーブル
      this._prepareGeometry();
      this.tour = window.TourModeController ? new window.TourModeController(this) : null;
      this.windowView = window.TrainWindowView ? new window.TrainWindowView(this) : null;
      this.quest = window.QuestModeController ? new window.QuestModeController(this) : null;
      this.chase = window.ChaseModeController ? new window.ChaseModeController(this) : null;
      this.liveRail = window.LiveRailController ? new window.LiveRailController(this) : null;
      // 起動画面の本数表示を実際のダイヤから（古い固定の数字を出さない）
      try {
        const sc = this.liveRail && this.liveRail.schedule;
        if (sc) {
          const realN = sc.trains.filter((t) => t.real).length;
          document.querySelectorAll('.js-train-count').forEach((el) => { el.textContent = sc.trains.length.toLocaleString(); });
          document.querySelectorAll('.js-real-count').forEach((el) => { el.textContent = realN.toLocaleString(); });
        }
      } catch (_e) { /* ignore */ }

      this.lastTs = performance.now();
      this.simClock = 0;
    }

    _prepareGeometry() {
      // 各路線のBBoxとレイヤーキーを計算
      for (const ln of DATA.lines) {
        let minLat = 90, maxLat = -90, minLon = 180, maxLon = -180;
        for (const poly of ln.paths) {
          for (const [lat, lon] of poly) {
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
            if (lon < minLon) minLon = lon;
            if (lon > maxLon) maxLon = lon;
          }
        }
        ln.bbox = { minLat, maxLat, minLon, maxLon };
        if (ln.cat === 'shinkansen') ln.layerKey = 'shinkansen';
        else if (ln.cat === 'trunk') ln.layerKey = 'trunk';
        else if (ln.cat === 'regional') ln.layerKey = 'regional';
        else if (ln.cat === 'ferry') ln.layerKey = 'ferry';
        else ln.layerKey = ln.fate === 'bus' ? 'sp_bus' : 'sp_third';
      }

      // 列車ごとの累積距離配列と初期位相
      DATA.trains.forEach((tr, idx) => {
        const pts = tr.path;
        const cum = [0];
        let total = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          const dLat = pts[i + 1][0] - pts[i][0];
          const dLon = (pts[i + 1][1] - pts[i][1]) * COS_LAT;
          total += Math.hypot(dLat, dLon);
          cum.push(total);
        }
        tr.cum = cum;
        tr.totalDeg = Math.max(0.01, total);
        tr.phase = (idx * 0.173) % 1.0;
        tr.dir = idx % 2 === 0 ? 1 : -1;
        tr.curLat = pts[0][0];
        tr.curLon = pts[0][1];
        tr.curAngle = 0;
      });
    }

    async init() {
      const hideLoader = () => {
        const ov = document.getElementById('loadingOverlay');
        if (ov) ov.classList.add('hidden');
      };
      try {
        this._resizeCanvas();
        window.addEventListener('resize', () => {
          this._resizeCanvas();
          if (this.windowView) this.windowView.resize();
        });

        // モバイル幅では初期状態でドロワーと凡例をたたんで日本列島を広く見せる
        if (window.innerWidth <= 820) {
          document.getElementById('sideDrawer').classList.add('closed');
          const lg = document.getElementById('legendCard');
          const btnLg = document.getElementById('btnCollapseLegend');
          if (lg) lg.classList.add('collapsed');
          if (btnLg) btnLg.textContent = '＋';
          this.zoom = Math.max(28, Math.min(40, (window.innerWidth / 15.5)));
        } else {
          this._resizeCanvas();
          this.zoom = Math.max(34, Math.min(50, (this.viewH / 16.4)));
        }

        this._bindEvents();
        this._renderLineDrawerList();
        this._renderTrainDrawerList();
        if (this.tour) this.tour.refreshUI();
        this._updateKpis();

        // 先にローディング幕を下ろして即座に操作可能にする
        hideLoader();
        requestAnimationFrame((ts) => this._loop(ts));

        await this._loadAndRenderTerrain();
      } finally {
        hideLoader();
      }
    }

    _resizeCanvas() {
      const stage = document.getElementById('mapStage');
      const rect = stage.getBoundingClientRect();
      this.viewW = Math.max(200, rect.width);
      this.viewH = Math.max(160, rect.height);
      this.canvas.width = Math.round(this.viewW * this.dpr);
      this.canvas.height = Math.round(this.viewH * this.dpr);
    }

    async _loadAndRenderTerrain() {
      let gridData = window.EMBEDDED_JAPAN_GRID || null;
      if (!gridData) {
        try {
          const res = await fetch('./assets/japan_grid.json');
          gridData = await res.json();
        } catch (e) {
          console.warn('地形グリッドを読みこめませんでした（地形なしで続けます）', e);
          return;
        }
      }
      const sp = gridData.gridSpec;
      this.gridSpec = sp;
      const W = sp.width;
      const H = sp.height;
      const raw = this._decodeRLE(gridData.gridRLE, W * H);
      this._rawGrid = raw;
      if (this.windowView) this.windowView.attachGrid(raw, sp);

      // 等倍メッシュ＋GPUバイリニア補間で超高速（数ミリ秒）に夜間地形を生成（昼間は切替時に遅延生成）
      this.terrainNight = this._createTerrainBitmap(raw, W, H, true);
      this.terrainDay = null;
    }

    _decodeRLE(rle, total) {
      const out = new Uint8Array(total);
      let idx = 0;
      const parts = rle.split(',');
      for (let i = 0; i < parts.length; i++) {
        const tk = parts[i];
        if (!tk) continue;
        const sp = tk.split(':');
        const v = parseInt(sp[0], 10);
        const len = sp.length > 1 ? parseInt(sp[1], 16) : 1;
        for (let k = 0; k < len && idx < total; k++) out[idx++] = v;
      }
      return out;
    }

    _sampleMountain(lat, lon) {
      let elev = 0;
      for (let i = 0; i < MOUNTAINS.length; i++) {
        const m = MOUNTAINS[i];
        const dLat = (lat - m.lat) / m.rLat;
        const dLon = (lon - m.lon) / m.rLon;
        const d2 = dLat * dLat + dLon * dLon;
        if (d2 < 4.5) {
          elev += m.h * Math.exp(-d2);
        }
      }
      return Math.min(1.15, elev);
    }

    // v15.74m5 日本の陸地の形（1976年の海岸線と大きな湖、js/jnr1981_coast.js）を Path2D に。
    //   座標は X=経度×COS_LAT, Y=緯度（描く時に変換をかける）。旧日本測地系→世界測地系はここで直す。
    _buildCoast() {
      const C = window.JNR_1981_COAST;
      if (!C || typeof Path2D === 'undefined') return null;
      const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
      const V = new Int8Array(128);
      for (let i = 0; i < 64; i++) V[A.charCodeAt(i)] = i;
      const out = [];
      for (const L of C.lod) {
        const s = L.s;
        let i = 0;
        const rd = () => {
          let z = 0, sh = 0, c;
          do { c = V[s.charCodeAt(i++)]; z += (c & 31) * Math.pow(2, sh); sh += 5; } while (c & 32);
          return (z % 2) ? -(z + 1) / 2 : z / 2;
        };
        const path = new Path2D();
        while (i < s.length) {
          const n = rd();
          let x = 0, y = 0;
          for (let k = 0; k < n; k++) {
            x += rd(); y += rd();
            const lt = C.top - (y + 0.5) * C.dy;
            const lo = C.west + (x + 0.5) * C.dx;
            const lat = lt - 0.00010695 * lt + 0.000017464 * lo + 0.0046017;
            const lon = lo - 0.000046038 * lt - 0.000083043 * lo + 0.010040;
            if (k === 0) path.moveTo(lon * COS_LAT, lat); else path.lineTo(lon * COS_LAT, lat);
          }
          path.closePath();
        }
        out.push({ minZoom: L.minZoom || 0, path });
      }
      out.sort((a, b) => b.minZoom - a.minZoom);
      return out;
    }

    // v15.74m6 地図の山の色：1kmメッシュの本物の標高（js/jnr1981_map_elev.js の PNG）に色と陰影（北西からの光）をつける。
    //   できるまでは従来の格子の絵（作り物の山）を使う。
    _elevTint(isNight) {
      const E = window.JNR_1981_MAP_ELEV;
      if (!E || typeof Image === 'undefined') return null;
      if (!this._elevState) {
        const st = { left: E.parts.length, h: null, canvas: {} };
        this._elevState = st;
        const W = E.width, H = E.height;
        const all = new Uint8Array(W * H);
        E.parts.forEach((pt) => {
          const im = new Image();
          im.onload = () => {
            const c = document.createElement('canvas');
            c.width = W; c.height = pt.rows;
            const cx = c.getContext('2d');
            cx.drawImage(im, 0, 0);
            const d = cx.getImageData(0, 0, W, pt.rows).data;
            for (let i = 0, n = W * pt.rows; i < n; i++) all[pt.row0 * W + i] = d[i * 4];
            if (--st.left === 0) st.h = all;
          };
          im.src = pt.png;
        });
      }
      const st = this._elevState;
      if (!st.h) return null;
      const key = isNight ? 'n' : 'd';
      if (st.canvas[key]) return st.canvas[key];
      const W = E.width, H = E.height, v = st.h;
      const hm = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) { const t = v[i] ? (v[i] - 1) / 254 : 0; hm[i] = t * t * 3800; }
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const cx = c.getContext('2d');
      const img = cx.createImageData(W, H);
      const buf = img.data;
      // 1マスは 東西 約1.1km（1/80°×cos37.5°）・南北 約0.93km（1/120°）。陰影は高さを少し強めて見やすく
      const ex = 1 / (111320 * COS_LAT * E.dx) * 2.2, ey = 1 / (110940 * E.dy) * 2.2;
      const ramp = isNight
        ? [[0, 18, 29, 48], [300, 24, 38, 60], [900, 34, 50, 74], [1800, 46, 62, 86], [3000, 70, 84, 106]]
        : [[0, 229, 234, 205], [150, 226, 230, 196], [400, 236, 226, 186], [900, 225, 205, 160], [1600, 207, 180, 140], [2400, 190, 176, 160], [3200, 236, 234, 230]];
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const h0 = hm[i];
          const hx = (hm[y * W + Math.min(W - 1, x + 1)] - hm[y * W + Math.max(0, x - 1)]) * 0.5 * ex;
          const hy = (hm[Math.min(H - 1, y + 1) * W + x] - hm[Math.max(0, y - 1) * W + x]) * 0.5 * ey;
          // 北西・高さ45°の光。平らなら 1
          const nl = Math.sqrt(hx * hx + hy * hy + 1);
          const lit = ((-hx * -0.5) + (-hy * -0.5) + 0.7071) / nl / 0.7071;
          const sh = Math.max(0.55, Math.min(1.18, 0.35 + 0.65 * lit));
          let k = 0;
          while (k < ramp.length - 2 && h0 > ramp[k + 1][0]) k++;
          const a = ramp[k], b = ramp[k + 1];
          const t = Math.max(0, Math.min(1, (h0 - a[0]) / (b[0] - a[0])));
          const o = i * 4;
          buf[o] = Math.min(255, (a[1] + (b[1] - a[1]) * t) * sh);
          buf[o + 1] = Math.min(255, (a[2] + (b[2] - a[2]) * t) * sh);
          buf[o + 2] = Math.min(255, (a[3] + (b[3] - a[3]) * t) * sh);
          buf[o + 3] = 255;
        }
      }
      cx.putImageData(img, 0, 0);
      st.canvas[key] = c;
      return c;
    }

    _coastPath() {
      if (this._coastLods === undefined) this._coastLods = this._buildCoast();
      const L = this._coastLods;
      if (!L) return null;
      for (const l of L) if (this.zoom >= l.minZoom) return l.path;
      return L[L.length - 1].path;
    }

    _createTerrainBitmap(raw, W, H, isNight, allLand) {
      const off = document.createElement('canvas');
      off.width = W;
      off.height = H;
      const octx = off.getContext('2d');
      const img = octx.createImageData(W, H);
      const buf = img.data;
      const sp = this.gridSpec;

      let p = 0;
      let gIdx = 0;
      for (let py = 0; py < H; py++) {
        const lat = sp.latTop - (py + 0.5) * sp.latStep;
        for (let px = 0; px < W; px++) {
          const cell = allLand ? 2 : raw[gIdx++];
          let r, g, b;
          if (cell === 0) {
            if (isNight) { r = 7; g = 14; b = 28; }
            else { r = 196; g = 221; b = 236; }
          } else if (cell === 1) {
            if (isNight) { r = 24; g = 42; b = 68; }
            else { r = 186; g = 198; b = 188; }
          } else {
            const lon = sp.lonStart + (px + 0.5) * sp.lonStep;
            const elev = this._sampleMountain(lat, lon);
            if (isNight) {
              r = (18 + elev * 28) | 0;
              g = (29 + elev * 34) | 0;
              b = (48 + elev * 38) | 0;
            } else if (elev < 0.25) {
              const t = elev / 0.25;
              r = (229 + t * 12) | 0;
              g = (234 - t * 8) | 0;
              b = (205 - t * 18) | 0;
            } else if (elev < 0.65) {
              const t = (elev - 0.25) / 0.4;
              r = (241 - t * 16) | 0;
              g = (226 - t * 28) | 0;
              b = (187 - t * 34) | 0;
            } else {
              const t = Math.min(1, (elev - 0.65) / 0.45);
              r = (225 - t * 18) | 0;
              g = (198 - t * 22) | 0;
              b = (153 - t * 16) | 0;
            }
          }
          buf[p++] = r;
          buf[p++] = g;
          buf[p++] = b;
          buf[p++] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      return off;
    }

    // 座標変換（緯度経度 <-> CSSスクリーン座標）
    project(lat, lon) {
      const x = this.viewW * 0.5 + (lon - this.camLon) * COS_LAT * this.zoom;
      const y = this.viewH * 0.5 - (lat - this.camLat) * this.zoom;
      return [x, y];
    }

    unproject(x, y) {
      const lon = this.camLon + (x - this.viewW * 0.5) / (COS_LAT * this.zoom);
      const lat = this.camLat - (y - this.viewH * 0.5) / this.zoom;
      return [lat, lon];
    }

    flyTo(lat, lon, targetZoom) {
      this.followTrain = null;
      this._syncFollowBtn();
      this.animCam = {
        startLat: this.camLat,
        startLon: this.camLon,
        startZoom: this.zoom,
        endLat: lat,
        endLon: lon,
        endZoom: Math.max(this.minZoom, Math.min(this.maxZoom, targetZoom)),
        t0: performance.now(),
        dur: 480,
      };
    }

    focusLine(ln) {
      if (!ln) return;
      const b = ln.bbox;
      const cLat = (b.minLat + b.maxLat) * 0.5;
      const cLon = (b.minLon + b.maxLon) * 0.5;
      const spanLat = Math.max(0.28, (b.maxLat - b.minLat) * 1.65);
      const spanLon = Math.max(0.28, (b.maxLon - b.minLon) * COS_LAT * 1.65);
      const zLat = (this.viewH * 0.72) / spanLat;
      const zLon = (this.viewW * 0.72) / spanLon;
      this.flyTo(cLat, cLon, Math.min(480, Math.min(zLat, zLon)));
    }

    isLineVisible(ln) {
      if (!this.layers[ln.layerKey]) return false;
      if (this.preset === 'after' && ln.layerKey === 'sp_bus') return false;
      return true;
    }

    _updateKpis() {
      let count = 0;
      let km = 0;
      for (const ln of DATA.lines) {
        if (this.isLineVisible(ln)) {
          count++;
          km += ln.km;
        }
      }
      document.getElementById('kpiVisibleLines').textContent = `${count} 線`;
      document.getElementById('kpiVisibleKm').textContent = `${Math.round(km).toLocaleString()} km`;
    }

    // UIイベントバインディング
    _bindEvents() {
      // マウスドラッグ＆ホイールズーム
      let isDragging = false;
      let dragMoved = false;
      let startX = 0, startY = 0;
      let startLat = 0, startLon = 0;

      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        isDragging = true;
        dragMoved = false;
        startX = e.clientX;
        startY = e.clientY;
        startLat = this.camLat;
        startLon = this.camLon;
        this.animCam = null;
      });

      window.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        if (isDragging) {
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          if (Math.hypot(dx, dy) > 4) {
            dragMoved = true;
            this.followTrain = null;
            this._syncFollowBtn();
          }
          this.camLon = startLon - dx / (COS_LAT * this.zoom);
          this.camLat = startLat + dy / this.zoom;
          this._clampCamera();
          return;
        }

        if (mx >= 0 && mx <= this.viewW && my >= 0 && my <= this.viewH) {
          const hit = this._hitTest(mx, my);
          this.hoveredLine = hit && hit.kind === 'line' ? hit.item : null;
          this.canvas.style.cursor = hit ? 'pointer' : 'grab';
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (!isDragging) return;
        isDragging = false;
        if (!dragMoved) {
          const rect = this.canvas.getBoundingClientRect();
          this._handleTap(e.clientX - rect.left, e.clientY - rect.top);
        }
      });

      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.animCam = null;
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const [latBefore, lonBefore] = this.unproject(mx, my);
        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom * factor));
        if (!this.followTrain) {
          this.camLon = lonBefore - (mx - this.viewW * 0.5) / (COS_LAT * this.zoom);
          this.camLat = latBefore + (my - this.viewH * 0.5) / this.zoom;
          this._clampCamera();
        }
      }, { passive: false });

      // タッチ操作（1本指パン・タップ＋2本指ピンチズーム）
      let touchState = null;
      this.canvas.addEventListener('touchstart', (e) => {
        this.animCam = null;
        const rect = this.canvas.getBoundingClientRect();
        if (e.touches.length === 1) {
          const t = e.touches[0];
          touchState = {
            mode: 'pan',
            sx: t.clientX - rect.left,
            sy: t.clientY - rect.top,
            sLat: this.camLat,
            sLon: this.camLon,
            moved: false,
          };
        } else if (e.touches.length >= 2) {
          const t1 = e.touches[0], t2 = e.touches[1];
          const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
          const cx = (t1.clientX + t2.clientX) * 0.5 - rect.left;
          const cy = (t1.clientY + t2.clientY) * 0.5 - rect.top;
          const [latB, lonB] = this.unproject(cx, cy);
          touchState = { mode: 'pinch', dist, sZoom: this.zoom, latB, lonB };
        }
      }, { passive: true });

      this.canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        if (!touchState) return;
        const rect = this.canvas.getBoundingClientRect();
        if (touchState.mode === 'pan' && e.touches.length === 1) {
          const t = e.touches[0];
          const dx = (t.clientX - rect.left) - touchState.sx;
          const dy = (t.clientY - rect.top) - touchState.sy;
          if (Math.hypot(dx, dy) > 6) {
            touchState.moved = true;
            this.followTrain = null;
            this._syncFollowBtn();
          }
          this.camLon = touchState.sLon - dx / (COS_LAT * this.zoom);
          this.camLat = touchState.sLat + dy / this.zoom;
          this._clampCamera();
        } else if (touchState.mode === 'pinch' && e.touches.length >= 2) {
          const t1 = e.touches[0], t2 = e.touches[1];
          const dist = Math.max(12, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
          const cx = (t1.clientX + t2.clientX) * 0.5 - rect.left;
          const cy = (t1.clientY + t2.clientY) * 0.5 - rect.top;
          this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, touchState.sZoom * (dist / touchState.dist)));
          this.camLon = touchState.lonB - (cx - this.viewW * 0.5) / (COS_LAT * this.zoom);
          this.camLat = touchState.latB + (cy - this.viewH * 0.5) / this.zoom;
          this._clampCamera();
        }
      }, { passive: false });

      this.canvas.addEventListener('touchend', (e) => {
        if (touchState && touchState.mode === 'pan' && !touchState.moved && e.touches.length === 0) {
          this._handleTap(touchState.sx, touchState.sy);
        }
        if (e.touches.length === 0) touchState = null;
      });

      // 上部ボタン群
      const btnTheme = document.getElementById('btnTheme');
      const syncThemeBtnLabel = () => {
        const isMob = window.innerWidth <= 820;
        btnTheme.textContent = this.theme === 'night'
          ? (isMob ? '🌙 夜地図' : '🌙 現在:夜地図(昼へ)')
          : (isMob ? '📜 昼地図' : '📜 現在:昼地図(夜へ)');
      };
      syncThemeBtnLabel();
      btnTheme.addEventListener('click', () => {
        this.theme = this.theme === 'night' ? 'day' : 'night';
        document.body.classList.toggle('theme-day', this.theme === 'day');
        syncThemeBtnLabel();
        this.audio.playClick();
      });

      const quickBarEl = document.getElementById('viewerQuickBar');
      const quickBarIconEl = document.getElementById('quickBarToggleIcon');
      const btnToggleQuickBarEl = document.getElementById('btnToggleQuickBar');
      this._setQuickBarCollapsed = (collapsed) => {
        if (!quickBarEl) return;
        quickBarEl.classList.toggle('collapsed', !!collapsed);
        if (quickBarIconEl) quickBarIconEl.textContent = collapsed ? '▼ 開く' : '▲ たたむ';
        if (btnToggleQuickBarEl) btnToggleQuickBarEl.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        this._resizeCanvas();
      };
      if (btnToggleQuickBarEl && quickBarEl) {
        btnToggleQuickBarEl.addEventListener('click', () => {
          this._setQuickBarCollapsed(!quickBarEl.classList.contains('collapsed'));
          this.audio.playClick();
        });
      }

      const calcFullJapanZoom = () => Math.max(
        this.minZoom,
        Math.min((this.viewW - 22) / 13.3, (this.viewH - 86) / 15.8)
      );

      const collapseLegendOnMobile = () => {
        if (window.innerWidth <= 820) {
          const lg = document.getElementById('legendCard');
          const bLg = document.getElementById('btnCollapseLegend');
          if (lg) lg.classList.add('collapsed');
          if (bLg) bLg.textContent = '＋';
        }
      };

      const btnTicket = document.getElementById('btnLongestTicket');
      const ticketBanner = document.getElementById('ticketBanner');
      const toggleTicket = (forceVal) => {
        this.showLongestTicket = typeof forceVal === 'boolean' ? forceVal : !this.showLongestTicket;
        btnTicket.classList.toggle('active', this.showLongestTicket);
        ticketBanner.classList.toggle('hidden', !this.showLongestTicket);
        if (this.showLongestTicket) {
          this.audio.playLimitedChime();
          if (window.innerWidth <= 820) {
            if (this.windowView && this.windowView.visible) {
              this.windowView.setVisible(false);
            }
            collapseLegendOnMobile();
            // バナーは日本海側（左上幅202px）に収まるため、稚内・根室〜枕崎まで列島全域が重ならず一望できる！
            this.flyTo(38.1, 137.45, calcFullJapanZoom());
          } else {
            const rv = REGION_VIEWS['全国'];
            this.flyTo(rv.lat, rv.lon, Math.max(34, this.viewH / 16.2));
          }
        }
      };
      btnTicket.addEventListener('click', () => toggleTicket());
      document.getElementById('btnCloseTicket').addEventListener('click', () => toggleTicket(false));

      const btnAudio = document.getElementById('btnAudio');
      const btnTopFixedAudio = document.getElementById('btnTopFixedAudio');
      const btnChaseAudio = document.getElementById('btnChaseAudio');
      this._syncAudioButtons = () => {
        const mode = this.audio.audioMode;
        const trackTitle = this.audio.getCurrentTrackTitle();
        const topLabels = { all: '🎵 BGM+SE', se: '🚃 SEのみ', mute: '🔇 消音' };
        const fixedLabels = { all: '🎵', se: '🚃', mute: '🔇' };
        const chaseLabels = { all: '🎵BGM', se: '🚃SE', mute: '🔇消音' };
        const tip = mode === 'all'
          ? `♪ BGM再生中：『${trackTitle}』｜タップで 🚃SEのみ ➔ 🔇消音 へ切替`
          : (mode === 'se' ? '🚃 効果音・走行音のみ ON（BGMオフ）｜タップで 🔇消音 へ切替' : '🔇 すべて消音中｜タップで 🎵BGM+SE を再開');
        [
          [btnAudio, topLabels[mode]],
          [btnTopFixedAudio, fixedLabels[mode]],
          [btnChaseAudio, chaseLabels[mode]],
        ].forEach(([b, lbl]) => {
          if (!b) return;
          b.textContent = lbl;
          b.classList.remove('mode-all', 'mode-se', 'mode-mute');
          b.classList.add(`mode-${mode}`);
          b.title = tip;
        });
      };
      const onCycleAudio = () => {
        this.audio.syncContext(this, true);
        const next = this.audio.cycleAudioMode();
        this._syncAudioButtons();
        if (this.tour) {
          const msg = next === 'all'
            ? `🎵 BGM＋効果音 ON（♪ ${this.audio.getCurrentTrackTitle()}）`
            : (next === 'se' ? '🚃 効果音・走行音のみ ON（BGMオフ）' : '🔇 サウンドをすべて消音しました');
          this.tour.pushToast(msg, 'info');
        }
      };
      if (btnAudio) btnAudio.addEventListener('click', onCycleAudio);
      if (btnTopFixedAudio) btnTopFixedAudio.addEventListener('click', onCycleAudio);
      if (btnChaseAudio) btnChaseAudio.addEventListener('click', onCycleAudio);
      this._syncAudioButtons();

      // 初回タップ／クリック／キー操作でモバイルWebView含めWebAudio自動再生制限を確実に解除し現在のモード曲を開始
      const unlockEvents = ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'];
      const unlockOnce = () => {
        this.audio.syncContext(this, true);
        this.audio.unlockAndStartBgm();
        this._syncAudioButtons();
        if (this.audio.ctx && this.audio.ctx.state === 'running') {
          unlockEvents.forEach((ev) => {
            window.removeEventListener(ev, unlockOnce, true);
          });
        }
      };
      unlockEvents.forEach((ev) => {
        window.addEventListener(ev, unlockOnce, { capture: true, passive: true });
      });

      const sideDrawer = document.getElementById('sideDrawer');
      document.getElementById('btnToggleDrawer').addEventListener('click', () => {
        sideDrawer.classList.toggle('closed');
        this._resizeCanvas();
      });
      document.getElementById('btnCloseDrawer').addEventListener('click', () => {
        sideDrawer.classList.add('closed');
        this._resizeCanvas();
      });

      // 表示プリセットボタン（鉄道に詳しくない人にもすぐ伝わる1行解説つき！）
      const presetExplain = {
        all: ['✨ 全248路線（0系新幹線＆直通ブルトレ収録）', '1981年（昭和56年10月）在来線242線＋連絡船4航路＋東海道・山陽新幹線2線の全248路線を表示中！'],
        sp83: ['🔥 赤字83線とは', '国鉄末期に赤字対策で廃止・第三セクター転換の対象となったローカル83路線（ピンク＝バス化、緑＝三セク鉄道）を強調表示中！'],
        vanished: ['👻 消滅45線とは', '1980年代に鉄道が廃止されバス路線へ変わった幻の45路線（1,843km）をピンク色で強調表示中！'],
        after: ['📉 廃線後と比較', 'バス転換45線が消えた後の路線網を表示中！北海道や九州・筑豊炭田から支線網が消えた変化が一目でわかります'],
      };
      document.querySelectorAll('.mode-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.mode-chip').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.preset = btn.dataset.preset;
          // 全レイヤーを基本ONに戻しつつプリセット反映
          Object.keys(this.layers).forEach((k) => { this.layers[k] = true; });
          document.querySelectorAll('[data-layer]').forEach((chk) => {
            chk.checked = !(this.preset === 'after' && chk.dataset.layer === 'sp_bus');
          });
          this._updateKpis();
          const ex = presetExplain[this.preset];
          if (ex && this.setLiveTicker) {
            this.setLiveTicker(ex[0], ex[1], 'ticker-viewer', '#d97706', 7.5);
          }
          this.audio.playClick();
        });
      });

      // 地域ジャンプボタン
      document.querySelectorAll('.reg-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.reg-chip').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          collapseLegendOnMobile();
          const reg = btn.dataset.reg;
          const v = REGION_VIEWS[reg] || REGION_VIEWS['全国'];
          if (reg === '全国' && window.innerWidth <= 820) {
            this.flyTo(38.1, 137.45, calcFullJapanZoom());
          } else if (reg === '北海道' && window.innerWidth <= 820) {
            const hkZoom = Math.max(72, Math.min(v.zoom, (this.viewW - 20) / (5.1 * COS_LAT), (this.viewH - 80) / 4.2));
            this.flyTo(43.42, 142.55, hkZoom);
          } else {
            const z = reg === '全国' ? Math.max(32, this.viewH / 16.4) : v.zoom;
            this.flyTo(v.lat, v.lon, z);
          }
          if (reg === '筑豊' && this.setLiveTicker) {
            this.setLiveTicker('⛏️ 筑豊炭田路線網', '石炭輸送のために伊田・糸田・田川・上山田・宮田・香月・勝田線などが網の目のように密集していたエリア！', 'ticker-viewer', '#0284c7', 6.5);
          }
          this.audio.playClick();
        });
      });

      // 凡例折りたたみ＆チェックボックス
      const legendCard = document.getElementById('legendCard');
      const btnCollapse = document.getElementById('btnCollapseLegend');
      document.getElementById('legendToggleHeader').addEventListener('click', () => {
        const c = legendCard.classList.toggle('collapsed');
        btnCollapse.textContent = c ? '＋' : '−';
      });

      document.querySelectorAll('[data-layer]').forEach((chk) => {
        chk.addEventListener('change', () => {
          this.layers[chk.dataset.layer] = chk.checked;
          if (this.preset === 'after' && chk.dataset.layer === 'sp_bus' && chk.checked) {
            this.preset = 'all';
          }
          this._updateKpis();
        });
      });

      document.getElementById('chkTrains').addEventListener('change', (e) => {
        this.showTrains = e.target.checked;
      });

      // スピード切替（マップ右下ボタン＆車窓上部セレクト双方向同期）
      const applyTrainSpeed = (spd) => {
        this.trainSpeed = spd;
        document.querySelectorAll('.spd-btn').forEach((b) => {
          b.classList.toggle('active', Math.abs(parseFloat(b.dataset.spd) - spd) < 0.01);
        });
        const selWinSpd = document.getElementById('selWindowSpeed');
        if (selWinSpd) {
          const sStr = String(spd);
          if ([...selWinSpd.options].some((o) => o.value === sStr)) selWinSpd.value = sStr;
        }
      };
      this.setTrainSpeed = applyTrainSpeed;
      document.querySelectorAll('.spd-btn').forEach((btn) => {
        btn.addEventListener('click', () => applyTrainSpeed(parseFloat(btn.dataset.spd)));
      });
      const selWinSpdEl = document.getElementById('selWindowSpeed');
      if (selWinSpdEl) {
        selWinSpdEl.addEventListener('change', (e) => applyTrainSpeed(parseFloat(e.target.value)));
      }

      document.getElementById('btnZoomIn').addEventListener('click', () => {
        this.flyTo(this.camLat, this.camLon, this.zoom * 1.45);
      });
      document.getElementById('btnZoomOut').addEventListener('click', () => {
        this.flyTo(this.camLat, this.camLon, this.zoom / 1.45);
      });
      document.getElementById('btnResetView').addEventListener('click', () => {
        if (window.innerWidth <= 820) {
          this.flyTo(38.1, 137.45, calcFullJapanZoom());
        } else {
          const rv = REGION_VIEWS['全国'];
          this.flyTo(rv.lat, rv.lon, Math.max(32, this.viewH / 16.4));
        }
      });

      // アプリモード切替（鑑賞ビューア <-> 乗りつぶし紀行 <-> 予算やりくり旅 <-> 逃走鬼ごっこ）
      const setAppMode = (mode) => {
        this.appMode = mode;
        const isTour = mode === 'tour';
        const isQuest = mode === 'quest';
        const isChase = mode === 'chase';
        const isLive = mode === 'live';
        const isPlay = mode !== 'viewer' && !isLive;
        document.body.classList.toggle('mode-tour', isTour);
        document.body.classList.toggle('mode-quest', isQuest);
        document.body.classList.toggle('mode-chase', isChase);
        document.body.classList.toggle('mode-live', isLive);

        // モード切替時に前のモードの列車・路線カルテや車窓残像、最長片道切符バナーが画面に残らないよう一括リセット！
        this.selectedLine = null;
        this.selectedTrain = null;
        this.followTrain = null;
        this.mapPopups = [];
        this._tickerIsRoutine = false;
        this._syncFollowBtn();
        if (this.windowView) {
          this.windowView.ridingTrain = null;
          if (this.windowView.resetTransientState) this.windowView.resetTransientState();
        }
        const insp = document.getElementById('inspectorCard');
        if (insp) insp.classList.add('hidden');
        if (isPlay && this.showLongestTicket) {
          toggleTicket(false);
        }
        // 鑑賞モードで一時停止(⏸)したままゲームモードに入った場合は自動でゆったり走行(1x)へ復帰
        if (isPlay && this.trainSpeed <= 0 && this.setTrainSpeed) {
          this.setTrainSpeed(1);
        }

        document.getElementById('btnModeViewer').classList.toggle('active', mode === 'viewer');
        document.getElementById('btnModeTour').classList.toggle('active', isTour);
        const btnQuest = document.getElementById('btnModeQuest');
        if (btnQuest) btnQuest.classList.toggle('active', isQuest);
        const btnChase = document.getElementById('btnModeChase');
        if (btnChase) btnChase.classList.toggle('active', isChase);
        const btnLive = document.getElementById('btnModeLive');
        if (btnLive) btnLive.classList.toggle('active', isLive);

        this._tickerHoldUntil = 0;
        document.getElementById('tourHudBar').classList.toggle('hidden', !isTour);
        const qHud = document.getElementById('questHudBar');
        if (qHud) qHud.classList.toggle('hidden', !isQuest);
        const cHud = document.getElementById('chaseHudBar');
        if (cHud) cHud.classList.toggle('hidden', !isChase);
        const lHud = document.getElementById('liveHudBar');
        if (lHud) lHud.classList.toggle('hidden', !isLive);
        const lPanel = document.getElementById('liveRailPanel');
        if (lPanel) lPanel.classList.toggle('hidden', !isLive);
        if (isLive) { const sd = document.getElementById('sideDrawer'); if (sd) sd.classList.add('closed'); }

        const dFrame = document.getElementById('chaseDangerFrame');
        if (dFrame && !isChase) dFrame.classList.add('hidden');

        document.getElementById('presetGroup').classList.toggle('hidden', isPlay);
        document.getElementById('kpiStrip').classList.toggle('hidden', isPlay);
        const lgTitle = document.getElementById('legendTitleText');
        if (lgTitle) lgTitle.textContent = isPlay ? '🛤️ 完乗カラー＆表示' : '🛤️ 路線区分フィルター';

        if (isPlay && this.windowView && !this.windowView.visible) {
          if (window.innerWidth <= 820) {
            document.getElementById('legendCard').classList.add('collapsed');
            document.getElementById('btnCollapseLegend').textContent = '＋';
          }
          this.windowView.setVisible(true);
        } else if (!isPlay && window.innerWidth <= 820 && this.windowView && this.windowView.visible && !this.windowView.ridingTrain) {
          // スマホでゲームモードから鑑賞モードへ戻った際は自動で車窓を閉じて全国マップを広く表示する
          this.windowView.setVisible(false);
        }

        if (this.tour) {
          this.tour.active = isPlay;
          if (!isTour) this.tour.autoTour = false;
          if (
            (isQuest && this.quest && (!this.quest.questTitle || this.quest.finished)) ||
            (isChase && this.chase && (!this.chase.stageTitle || this.chase.finished))
          ) {
            // 新規ステージ選択モーダルを開く時は、前のモードで走っていた列車を停止して背後のちらつきを防ぐ
            this.tour.curLeg = null;
            this.tour.tripQueue = [];
          }
          this.tour.refreshUI();
          const tourIntroEl = document.getElementById('tourIntroModal');
          if (isTour) {
            if (!this._tourGreeted) {
              this._tourGreeted = true;
              const st = DATA.stations[this.tour.currentStation];
              if (this.tour.riddenEdges.size === 0 && st) {
                this.flyTo(st.lat, st.lon, 98);
              }
            }
            if (tourIntroEl && !this._tourIntroShown && this.tour.riddenEdges.size === 0 && !this.tour.curLeg) {
              this._tourIntroShown = true;
              tourIntroEl.classList.remove('hidden');
            }
          } else if (tourIntroEl) {
            tourIntroEl.classList.add('hidden');
          }
        }

        if (this.quest) {
          if (isQuest) {
            this.quest.active = true;
            if (!this.quest.questTitle || this.quest.finished) {
              this.quest.openQuestPickerModal();
            } else {
              this.quest.refreshHud();
            }
          } else {
            this.quest.active = false;
            const qm = document.getElementById('questModal');
            if (qm) qm.classList.add('hidden');
          }
        }

        if (this.chase) {
          if (isChase) {
            this.chase.active = true;
            if (!this.chase.stageTitle || this.chase.finished) {
              this.chase.openChasePickerModal();
            } else {
              this.chase.refreshHud();
            }
          } else {
            this.chase.active = false;
            const cm = document.getElementById('chaseModal');
            if (cm) cm.classList.add('hidden');
          }
        }

        if (this.liveRail) { if (isLive) this.liveRail.enterLiveMode(); else this.liveRail.leaveLiveMode(); }
        if (this.tour) this.tour.renderTransferBar();

        if (this.selectedLine) {
          document.getElementById('btnRideTarget').classList.toggle('hidden', !isPlay);
        }
        this._resizeCanvas();
        if (this.windowView) this.windowView.resize();
        this._updateAutoLiveTicker();
        this.audio.syncContext(this, true);
        if (this._syncAudioButtons) this._syncAudioButtons();
        this.audio.playClick();
      };

      document.getElementById('btnModeViewer').addEventListener('click', () => setAppMode('viewer'));
      document.getElementById('btnModeTour').addEventListener('click', () => setAppMode('tour'));
      const btnModeQuestEl = document.getElementById('btnModeQuest');
      if (btnModeQuestEl) btnModeQuestEl.addEventListener('click', () => setAppMode('quest'));
      const btnModeChaseEl = document.getElementById('btnModeChase');
      if (btnModeChaseEl) btnModeChaseEl.addEventListener('click', () => setAppMode('chase'));
      const btnModeLiveEl = document.getElementById('btnModeLive');
      if (btnModeLiveEl) btnModeLiveEl.addEventListener('click', () => setAppMode('live'));
      document.querySelectorAll('#liveHudBar [data-lrate]').forEach((btn) => { btn.addEventListener('click', () => { if (this.liveRail) { this.liveRail.setTimeRate(Number(btn.dataset.lrate)); this.audio.playClick(); } }); });
      const liveSliderEl = document.getElementById('liveTimeSlider');
      if (liveSliderEl) liveSliderEl.addEventListener('input', (e) => { if (this.liveRail) this.liveRail.setSimTime(Number(e.target.value)); });
      const btnToggleLivePanelEl = document.getElementById('btnToggleLivePanel');
      if (btnToggleLivePanelEl) btnToggleLivePanelEl.addEventListener('click', () => { const lp = document.getElementById('liveRailPanel'); if (lp) { lp.classList.toggle('hidden'); this._resizeCanvas(); if (this.windowView) this.windowView.resize(); this.audio.playClick(); } });
      document.querySelectorAll('#liveRailPanel .lr-tab').forEach((tab) => { tab.addEventListener('click', () => { if (!this.liveRail) return; this.liveRail.panelTab = tab.dataset.lrtab; this.liveRail.renderPanel(); this.audio.playClick(); }); });

      // 🎫 乗りつぶし収集ゲーム初回モーダルの操作イベント
      const tourIntroModalEl = document.getElementById('tourIntroModal');
      if (tourIntroModalEl) {
        const closeTourIntro = () => tourIntroModalEl.classList.add('hidden');
        const btnCloseTourIntro = document.getElementById('btnCloseTourIntroModal');
        if (btnCloseTourIntro) btnCloseTourIntro.addEventListener('click', closeTourIntro);
        tourIntroModalEl.addEventListener('click', (e) => {
          if (e.target === tourIntroModalEl) closeTourIntro();
        });
        const btnTourStartNow = document.getElementById('btnTourStartNow');
        if (btnTourStartNow) {
          btnTourStartNow.addEventListener('click', () => {
            closeTourIntro();
            if (this.tour) this.tour.embarkNextNearbyUnridden(false);
          });
        }
        const btnTourPickHometown = document.getElementById('btnTourPickHometown');
        if (btnTourPickHometown) {
          btnTourPickHometown.addEventListener('click', () => {
            closeTourIntro();
            if (this.openHometownModal) this.openHometownModal();
          });
        }
        const btnTourStayStation = document.getElementById('btnTourStayStation');
        if (btnTourStayStation) {
          btnTourStayStation.addEventListener('click', () => {
            closeTourIntro();
            if (this.tour) this.tour.renderTransferBar();
          });
        }
      }

      // 🎮 初回訪問＆右上『❓』＆鑑賞バー『🎮』ボタン：3つのゲーム＋路線図選択モーダル
      const welcomeModalEl = document.getElementById('welcomeModal');
      const openWelcome = () => {
        if (!welcomeModalEl) return;
        welcomeModalEl.classList.remove('hidden');
        this.audio.playClick();
      };
      const closeWelcome = () => {
        if (!welcomeModalEl) return;
        welcomeModalEl.classList.add('hidden');
        try { localStorage.setItem('jnr1981_welcomed_v2', '1'); } catch (_e) { /* ignore */ }
      };
      const btnOpenGuideEl = document.getElementById('btnOpenGuide');
      if (btnOpenGuideEl) btnOpenGuideEl.addEventListener('click', openWelcome);
      const btnQuickPlayEl = document.getElementById('btnQuickPlayGames');
      if (btnQuickPlayEl) btnQuickPlayEl.addEventListener('click', openWelcome);
      const btnCloseWelcomeEl = document.getElementById('btnCloseWelcomeModal');
      if (btnCloseWelcomeEl) btnCloseWelcomeEl.addEventListener('click', closeWelcome);
      if (welcomeModalEl) {
        welcomeModalEl.addEventListener('click', (e) => {
          if (e.target === welcomeModalEl) closeWelcome();
        });
        welcomeModalEl.querySelectorAll('.welcome-mode-card[data-pickmode]').forEach((card) => {
          card.addEventListener('click', () => {
            closeWelcome();
            setAppMode(card.dataset.pickmode);
          });
        });
        let seenWelcome = false;
        try { seenWelcome = !!localStorage.getItem('jnr1981_welcomed_v2'); } catch (_e) { /* ignore */ }
        if (!seenWelcome) {
          welcomeModalEl.classList.remove('hidden');
        }
      }

      const btnQuestGoEl = document.getElementById('btnQuestGoGoal');
      if (btnQuestGoEl) btnQuestGoEl.addEventListener('click', () => { if (this.quest) this.quest.embarkTowardGoal(); });
      const btnQuestEbEl = document.getElementById('btnQuestBuyEkiben');
      if (btnQuestEbEl) btnQuestEbEl.addEventListener('click', () => { if (this.quest) this.quest.buyNearbyEkiben(); });
      const btnQuestPlatEl = document.getElementById('btnQuestPlatform');
      if (btnQuestPlatEl) btnQuestPlatEl.addEventListener('click', () => { if (this.quest) this.quest.openPlatformWaitModal(); });
      const btnQuestToggleWinEl = document.getElementById('btnQuestToggleWin');
      if (btnQuestToggleWinEl) {
        btnQuestToggleWinEl.addEventListener('click', () => {
          if (!this.windowView) return;
          this.windowView.setVisible(!this.windowView.visible);
          if (this.tour) this.tour.renderTransferBar();
          this.audio.playClick();
        });
      }
      const btnOpenQuestEl = document.getElementById('btnOpenQuestModal');
      if (btnOpenQuestEl) btnOpenQuestEl.addEventListener('click', () => { if (this.quest) this.quest.openQuestPickerModal(); });
      const btnCloseQuestEl = document.getElementById('btnCloseQuestModal');
      if (btnCloseQuestEl) {
        btnCloseQuestEl.addEventListener('click', () => {
          document.getElementById('questModal').classList.add('hidden');
          if (this.tour) this.tour.renderTransferBar();
        });
      }

      const btnChaseGoEl = document.getElementById('btnChaseGoNext');
      if (btnChaseGoEl) btnChaseGoEl.addEventListener('click', () => { if (this.chase) this.chase.embarkNextObjective(); });
      const btnChaseDecoyEl = document.getElementById('btnChaseDecoy');
      if (btnChaseDecoyEl) btnChaseDecoyEl.addEventListener('click', () => { if (this.chase) this.chase.triggerDecoyTelegram(); });
      const btnChasePeekEl = document.getElementById('btnChasePeek');
      if (btnChasePeekEl) btnChasePeekEl.addEventListener('click', () => { if (this.chase) this.chase.peekTacticalMap(); });
      const btnOpenChaseEl = document.getElementById('btnOpenChaseModal');
      if (btnOpenChaseEl) btnOpenChaseEl.addEventListener('click', () => { if (this.chase) this.chase.openChasePickerModal(); });
      const btnCloseChaseEl = document.getElementById('btnCloseChaseModal');
      if (btnCloseChaseEl) {
        btnCloseChaseEl.addEventListener('click', () => {
          document.getElementById('chaseModal').classList.add('hidden');
          if (this.tour) this.tour.renderTransferBar();
        });
      }

      // 逃走鬼ごっこ専用：ワンタップ車両切替（鈍行ステルス ⇄ 特急ダッシュ）＆ワイプ拡縮
      document.querySelectorAll('#chaseCarQuickBar [data-car]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.windowView) this.windowView.setCarriage(btn.dataset.car, false);
        });
      });
      const btnChasePipSizeEl = document.getElementById('btnChasePipSize');
      if (btnChasePipSizeEl) {
        btnChasePipSizeEl.addEventListener('click', () => {
          const stg = document.getElementById('windowStage');
          if (!stg) return;
          const isLarge = stg.classList.toggle('chase-pip-large');
          btnChasePipSizeEl.textContent = isLarge ? '➖窓小' : '➕窓大';
          this._resizeCanvas();
          if (this.windowView) this.windowView.resize();
          this.audio.playClick();
        });
      }

      // 鑑賞モード（スマホ）で車窓やカルテが開いている間は上部クイックバーを自動で1行に畳んで地図を広く保つ！
      this._syncMobileViewerQuickBar = () => {
        if (window.innerWidth > 820 || this.appMode !== 'viewer' || !this._setQuickBarCollapsed) return;
        const winOpen = !!(this.windowView && this.windowView.visible);
        const inspEl = document.getElementById('inspectorCard');
        const inspOpen = !!(inspEl && !inspEl.classList.contains('hidden'));
        if (winOpen || inspOpen) {
          this._setQuickBarCollapsed(true);
        } else {
          this._setQuickBarCollapsed(false);
        }
      };

      // 車窓シート開閉・操作ボタン群
      document.getElementById('btnToggleWindow').addEventListener('click', () => {
        if (!this.windowView) return;
        const nextVis = !this.windowView.visible;
        if (nextVis && window.innerWidth <= 820) {
          document.getElementById('legendCard').classList.add('collapsed');
          document.getElementById('btnCollapseLegend').textContent = '＋';
        }
        this.windowView.setVisible(nextVis);
        this._syncMobileViewerQuickBar();
        if (this.tour) this.tour.renderTransferBar();
        this.audio.playClick();
      });
      document.getElementById('btnCloseWindow').addEventListener('click', () => {
        if (this.windowView) this.windowView.setVisible(false);
        this._syncMobileViewerQuickBar();
        if (this.tour) this.tour.renderTransferBar();
      });
      const btnAutoTf = document.getElementById('btnAutoTransfer');
      if (btnAutoTf) {
        const fmtAutoLbl = (on) => (window.innerWidth <= 820 ? (on ? '🔄自動' : '✋終点') : (on ? '🔄 自動乗継 ON' : '✋ 終点選択'));
        if (this.tour) {
          btnAutoTf.classList.toggle('active', !!this.tour.autoTransfer);
          btnAutoTf.textContent = fmtAutoLbl(this.tour.autoTransfer);
        }
        btnAutoTf.addEventListener('click', () => {
          if (!this.tour) return;
          this.tour.autoTransfer = !this.tour.autoTransfer;
          btnAutoTf.classList.toggle('active', this.tour.autoTransfer);
          btnAutoTf.textContent = fmtAutoLbl(this.tour.autoTransfer);
          this.audio.playClick();
          this.tour.pushToast(
            this.tour.autoTransfer
              ? '🔄 自動乗継 ON：終着駅に着いたあと続きの路線へ自動で乗り継ぎます！'
              : '✋ 終点選択モード：終着駅で自動停車し、下の『のりかえ発車』バーから好きな路線を選べます！',
            'info'
          );
          if (this.tour.autoTransfer && !this.tour.curLeg && this.tour.tripQueue.length === 0) {
            this.tour._pickSmartAutoTransfer(this.tour.currentStation, this.tour.lastArrivedFromHub);
          }
        });
      }
      document.getElementById('btnExpandWindow').addEventListener('click', () => {
        if (this.windowView) this.windowView.toggleExpand();
      });
      document.getElementById('btnSkyMode').addEventListener('click', () => {
        if (this.windowView) this.windowView.cycleSkyMode();
      });
      document.getElementById('btnSnapPhoto').addEventListener('click', () => {
        if (this.windowView) this.windowView.capturePhoto();
      });
      document.getElementById('selCarriage').addEventListener('change', (e) => {
        if (this.windowView) this.windowView.setCarriage(e.target.value, false);
      });
      const selWinSideEl = document.getElementById('selWindowSide');
      if (selWinSideEl) {
        selWinSideEl.addEventListener('change', (e) => {
          if (this.windowView) this.windowView.setWindowSide(e.target.value);
        });
      }
      document.getElementById('btnBoardTrainWindow').addEventListener('click', () => {
        if (this.windowView && this.selectedTrain) {
          this.followTrain = this.selectedTrain;
          this._syncFollowBtn();
          this.windowView.boardFamousTrain(this.selectedTrain);
          this._syncMobileViewerQuickBar();
        }
      });

      // 乗りつぶしHUDボタン群
      document.getElementById('btnNextUnridden').addEventListener('click', () => {
        if (this.tour) this.tour.embarkNextNearbyUnridden(false);
      });
      document.getElementById('btnAutoTour').addEventListener('click', () => {
        if (!this.tour) return;
        this.tour.autoTour = !this.tour.autoTour;
        if (this.tour.autoTour && !this.tour.curLeg && this.tour.tripQueue.length === 0) {
          this.tour.embarkNextNearbyUnridden(false);
        }
        this.tour.refreshUI();
      });
      document.getElementById('btnSkipTrip').addEventListener('click', () => {
        if (this.tour) this.tour.skipCurrentTrip();
      });

      const openBookSubTab = (sub) => {
        if (!this.tour) return;
        this.tour.bookSubTab = sub;
        document.querySelectorAll('.b-sub[data-bsub]').forEach((b) => b.classList.toggle('active', b.dataset.bsub === sub));
        document.querySelectorAll('.d-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === 'book'));
        document.querySelectorAll('.drawer-pane').forEach((p) => p.classList.toggle('active', p.id === 'paneTourBook'));
        document.getElementById('sideDrawer').classList.remove('closed');
        this.tour.renderBookPane();
        this._resizeCanvas();
      };

      document.getElementById('btnOpenTickets').addEventListener('click', () => openBookSubTab('tickets'));
      document.getElementById('btnOpenEkiben').addEventListener('click', () => openBookSubTab('ekiben'));
      document.getElementById('btnOpenAlbum').addEventListener('click', () => openBookSubTab('album'));

      document.querySelectorAll('.scenic-chip[data-scenic]').forEach((chip) => {
        chip.addEventListener('click', () => {
          if (this.windowView) this.windowView.startScenicPreset(chip.dataset.scenic);
        });
      });

      document.querySelectorAll('.b-sub[data-bsub]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!this.tour) return;
          document.querySelectorAll('.b-sub[data-bsub]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.tour.bookSubTab = btn.dataset.bsub;
          this.tour.renderBookPane();
        });
      });
      const btnResetProgEl = document.getElementById('btnResetTourProgress');
      if (btnResetProgEl) {
        // 1回押しで全記録が消えないよう、3秒以内の2回押しで初期化（ブラウザの確認ダイアログは使わない）
        let armTimer = null;
        const origLabel = btnResetProgEl.textContent;
        btnResetProgEl.addEventListener('click', () => {
          if (!armTimer) {
            btnResetProgEl.textContent = '⚠️ もう一度押すと全消去';
            btnResetProgEl.classList.add('armed');
            armTimer = setTimeout(() => {
              armTimer = null;
              btnResetProgEl.textContent = origLabel;
              btnResetProgEl.classList.remove('armed');
            }, 3000);
            return;
          }
          clearTimeout(armTimer);
          armTimer = null;
          btnResetProgEl.textContent = origLabel;
          btnResetProgEl.classList.remove('armed');
          if (this.tour && this.tour.resetAllProgress) {
            this.tour.resetAllProgress();
          }
        });
      }

      // ふるさと・好きな駅から乗る（全5,314駅・都道府県・上り/下り対応モーダル）
      const startModal = document.getElementById('tourStartModal');
      const htSearchInput = document.getElementById('htSearchInput');
      const htPrefSelect = document.getElementById('htPrefSelect');
      if (htPrefSelect && htPrefSelect.options.length <= 1) {
        PREF_LIST.forEach(([pName], idx) => {
          const opt = document.createElement('option');
          opt.value = String(idx);
          opt.textContent = pName;
          htPrefSelect.appendChild(opt);
        });
      }

      const openHometownModal = (initQuery = '') => {
        startModal.classList.remove('hidden');
        if (typeof initQuery === 'string' && initQuery) {
          htSearchInput.value = initQuery;
          htPrefSelect.value = '';
        }
        this._renderHometownResults(htSearchInput.value.trim(), htPrefSelect.value);
      };
      this.openHometownModal = openHometownModal;

      document.getElementById('btnHeaderHometown').addEventListener('click', () => openHometownModal());
      document.getElementById('btnWindowPickStation').addEventListener('click', () => openHometownModal());
      document.getElementById('btnTourResetMenu').addEventListener('click', () => openHometownModal());
      document.getElementById('btnCloseStartModal').addEventListener('click', () => {
        startModal.classList.add('hidden');
      });

      htSearchInput.addEventListener('input', () => {
        if (htSearchInput.value.trim()) htPrefSelect.value = '';
        this._renderHometownResults(htSearchInput.value.trim(), htPrefSelect.value);
      });
      htPrefSelect.addEventListener('change', () => {
        if (htPrefSelect.value !== '') {
          htSearchInput.value = '';
          const p = PREF_LIST[Number(htPrefSelect.value)];
          if (p) this.flyTo(p[1], p[2], p[0] === '北海道' ? 105 : 155);
        }
        this._renderHometownResults(htSearchInput.value.trim(), htPrefSelect.value);
      });

      document.querySelectorAll('.hub-mini-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          htSearchInput.value = btn.dataset.hub;
          htPrefSelect.value = '';
          this._renderHometownResults(btn.dataset.hub, '');
        });
      });

      document.getElementById('btnDepartUp').addEventListener('click', () => {
        if (!this.tour || typeof this.selectedStationIdx !== 'number') return;
        const dirs = this.tour.getStationDirections(this.selectedStationIdx);
        const target = dirs.find((d) => d.canUp) || dirs[0];
        if (target) this.tour.startFromStationAlongLine(this.selectedStationIdx, target.line.id, 'up');
      });

      document.getElementById('btnDepartDown').addEventListener('click', () => {
        if (!this.tour || typeof this.selectedStationIdx !== 'number') return;
        const dirs = this.tour.getStationDirections(this.selectedStationIdx);
        const target = dirs.find((d) => d.canDown) || dirs[0];
        if (target) this.tour.startFromStationAlongLine(this.selectedStationIdx, target.line.id, 'down');
      });

      document.getElementById('btnRideTarget').addEventListener('click', () => {
        if (!this.tour) return;
        if (!this.tour.active) setAppMode('tour');
        if (typeof this.selectedStationIdx === 'number') {
          this.tour.embarkToAnyStation(this.selectedStationIdx);
        } else if (this.selectedLine) {
          this.tour.embarkCompleteLine(this.selectedLine);
        }
      });

      document.getElementById('btnStartHere').addEventListener('click', () => {
        if (typeof this.selectedStationIdx === 'number' && window.JNR_1981_ALL_STATIONS) {
          const s = window.JNR_1981_ALL_STATIONS.all[this.selectedStationIdx];
          if (s) openHometownModal(s[0]);
        }
      });

      // カルテ操作
      document.getElementById('btnCloseInspector').addEventListener('click', () => {
        this.selectedLine = null;
        this.selectedTrain = null;
        this.selectedStationIdx = null;
        this.followTrain = null;
        document.getElementById('inspectorCard').classList.add('hidden');
        this._syncMobileViewerQuickBar();
        this._highlightDrawerSelection();
      });

      document.getElementById('btnFocusTarget').addEventListener('click', () => {
        if (typeof this.selectedStationIdx === 'number' && window.JNR_1981_ALL_STATIONS) {
          const s = window.JNR_1981_ALL_STATIONS.all[this.selectedStationIdx];
          if (s) this.flyTo(s[1], s[2], 240);
        } else if (this.selectedLine) {
          this.focusLine(this.selectedLine);
        } else if (this.selectedTrain) {
          this.flyTo(this.selectedTrain.curLat, this.selectedTrain.curLon, 185);
        }
      });

      document.getElementById('btnFollowTrain').addEventListener('click', () => {
        if (!this.selectedTrain) return;
        if (this.followTrain === this.selectedTrain) {
          this.followTrain = null;
        } else {
          this.followTrain = this.selectedTrain;
          if (this.zoom < 120) this.zoom = 145;
        }
        this._syncFollowBtn();
      });

      // ドローワータブ＆検索
      document.querySelectorAll('.d-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          document.querySelectorAll('.d-tab').forEach((t) => t.classList.remove('active'));
          document.querySelectorAll('.drawer-pane').forEach((p) => p.classList.remove('active'));
          tab.classList.add('active');
          const key = tab.dataset.tab;
          const mapPane = { lines: 'paneLines', book: 'paneTourBook', trains: 'paneTrains', stats: 'paneStats' };
          document.getElementById(mapPane[key] || 'paneLines').classList.add('active');
          if (key === 'book' && this.tour) this.tour.renderBookPane();
        });
      });

      document.getElementById('searchInput').addEventListener('input', (e) => {
        this.drawerSearch = e.target.value.trim();
        this._renderLineDrawerList();
      });

      document.querySelectorAll('.c-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          document.querySelectorAll('.c-pill').forEach((p) => p.classList.remove('active'));
          pill.classList.add('active');
          this.drawerCat = pill.dataset.cat;
          this._renderLineDrawerList();
        });
      });
    }

    _clampCamera() {
      this.camLat = Math.max(29.5, Math.min(46.2, this.camLat));
      this.camLon = Math.max(127.5, Math.min(146.5, this.camLon));
    }

    _hitTest(mx, my) {
      if (this.appMode === 'live' && this.liveRail && this.liveRail.active) {
        const hitTr = this.liveRail.hitTestLiveTrain(mx, my); if (hitTr) return { kind: 'liveTrain', item: hitTr };
        const hitHub = this.liveRail.hitTestLiveHub(mx, my); if (hitHub) return { kind: 'liveHub', item: hitHub };
      }
      const [tapLat, tapLon] = this.unproject(mx, my);
      const allSt = window.JNR_1981_ALL_STATIONS;

      // ズームイン時またはゲームモード時は駅タップ判定に対応（中低ズーム時は高崎等の主要乗換ハブ駅を北高崎等の隣接小駅より最優先！）
      if (allSt && allSt.all && (this.zoom >= 115 || this.appMode !== 'viewer')) {
        const degTol = 15 / this.zoom;
        let bestHubIdx = -1;
        let bestHubDist = 14.5;
        let bestSubIdx = -1;
        let bestSubDist = 9.5;
        const retiredT = (allSt.retiredSet || (allSt.retiredSet = new Set(allSt.retired || []))); // 主要駅と二重登録だった小駅（地図・検索に出さない）
        for (let i = 0; i < allSt.all.length; i++) {
          const s = allSt.all[i];
          if (retiredT.has(i)) continue;
          if (Math.abs(s[1] - tapLat) > degTol || Math.abs(s[2] - tapLon) > degTol * 1.4) continue;
          const isHub = s[5] === -1;
          if (this.zoom < 115 && !isHub) continue;
          const [sx, sy] = this.project(s[1], s[2]);
          const d = Math.hypot(mx - sx, my - sy);
          if (isHub) {
            if (d < bestHubDist) {
              bestHubDist = d;
              bestHubIdx = i;
            }
          } else if (d < bestSubDist) {
            bestSubDist = d;
            bestSubIdx = i;
          }
        }
        // 高ズーム(220以上)で小駅の真上(5px未満)を狙った時以外は、指の当たり範囲内の主要乗換駅を優先して誤爆を防ぐ！
        if (bestHubIdx >= 0 && (this.zoom < 220 || bestSubIdx < 0 || bestHubDist <= bestSubDist + 4.5)) {
          return { kind: 'allStation', item: bestHubIdx };
        }
        if (bestSubIdx >= 0) return { kind: 'allStation', item: bestSubIdx };
      }

      // 1. 走行中の列車判定（鑑賞モード時優先）
      if (this.showTrains && this.appMode === 'viewer') {
        let bestTr = null;
        let bestDist = 14;
        for (const tr of DATA.trains) {
          const [tx, ty] = this.project(tr.curLat, tr.curLon);
          const d = Math.hypot(mx - tx, my - ty);
          if (d < bestDist) {
            bestDist = d;
            bestTr = tr;
          }
        }
        if (bestTr) return { kind: 'train', item: bestTr };
      }

      // 2. 路線ポリラインとの最短距離判定
      const degMargin = 14 / this.zoom;
      let bestLine = null;
      let bestPx = 12.0;

      for (const ln of DATA.lines) {
        if (!this.isLineVisible(ln)) continue;
        const b = ln.bbox;
        if (
          tapLat < b.minLat - degMargin || tapLat > b.maxLat + degMargin ||
          tapLon < b.minLon - degMargin / COS_LAT || tapLon > b.maxLon + degMargin / COS_LAT
        ) {
          continue;
        }
        for (const poly of ln.paths) {
          for (let i = 0; i < poly.length - 1; i++) {
            const [x1, y1] = this.project(poly[i][0], poly[i][1]);
            const [x2, y2] = this.project(poly[i + 1][0], poly[i + 1][1]);
            const d = this._ptSegDistPx(mx, my, x1, y1, x2, y2);
            if (d < bestPx) {
              bestPx = d;
              bestLine = ln;
            }
          }
        }
      }

      if (bestLine) return { kind: 'line', item: bestLine };
      return null;
    }

    _ptSegDistPx(px, py, ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay;
      const len2 = dx * dx + dy * dy;
      if (len2 === 0) return Math.hypot(px - ax, py - ay);
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
      return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    }

    _handleTap(mx, my) {
      const hit = this._hitTest(mx, my);
      if (!hit) return;
      if (this.appMode === 'live' && this.liveRail && this.liveRail.active) { if (this.liveRail.handleMapTap(hit)) return; }
      const isPlay = this.appMode !== 'viewer' && this.appMode !== 'live';
      if (hit.kind === 'allStation') {
        if (isPlay && this.tour) {
          // ゲーム中は地図を1/3覆う駅カルテを出さず、ダイレクトにその駅へ向けて発車する！
          const insp = document.getElementById('inspectorCard');
          if (insp) insp.classList.add('hidden');
          this.tour.autoTour = false;
          this.tour.embarkToAnyStation(hit.item);
        } else {
          this.selectAnyStation(hit.item, false);
        }
        return;
      }
      if (hit.kind === 'train') {
        this.selectTrain(hit.item, false);
      } else if (hit.kind === 'line') {
        if (isPlay && this.tour) {
          const insp = document.getElementById('inspectorCard');
          if (insp) insp.classList.add('hidden');
          this.tour.autoTour = false;
          this.tour.embarkCompleteLine(hit.item);
        } else {
          this.selectLine(hit.item, false);
        }
      }
    }

    // ふるさと・好きな駅から乗るモーダルの検索＆都道府県別レンダリング
    _renderHometownResults(query, prefIdxStr) {
      const box = document.getElementById('htResultList');
      const allSt = window.JNR_1981_ALL_STATIONS;
      if (!box || !allSt || !this.tour) return;
      box.innerHTML = '';
      const frag = document.createDocumentFragment();
      const modal = document.getElementById('tourStartModal');

      const makeStationCard = (stIdx) => {
        const s = allSt.all[stIdx];
        if (!s) return null;
        const dirs = this.tour.getStationDirections(stIdx);
        const card = document.createElement('div');
        card.className = 'ht-card';
        const head = document.createElement('div');
        head.className = 'ht-card-head';
        head.innerHTML = `<strong>🚉 ${s[0]}駅</strong><span>${dirs.map((d) => d.line.region).filter((v, i, a) => a.indexOf(v) === i).join('・')}</span>`;
        card.appendChild(head);

        for (const d of dirs) {
          const row = document.createElement('div');
          row.className = 'ht-line-row';
          const tag = document.createElement('span');
          tag.className = 'ht-line-tag';
          tag.textContent = `🛤️ ${d.line.name}`;
          const btns = document.createElement('div');
          btns.className = 'ht-dir-btns';

          if (d.canUp) {
            const bUp = document.createElement('button');
            bUp.className = 'btn-dir-up';
            bUp.textContent = `◀ 上り（${d.upLabel}）`;
            bUp.addEventListener('click', () => {
              modal.classList.add('hidden');
              this.tour.startFromStationAlongLine(stIdx, d.line.id, 'up');
            });
            btns.appendChild(bUp);
          }
          if (d.canDown) {
            const bDn = document.createElement('button');
            bDn.className = 'btn-dir-down';
            bDn.textContent = `下り（${d.downLabel}） ▶`;
            bDn.addEventListener('click', () => {
              modal.classList.add('hidden');
              this.tour.startFromStationAlongLine(stIdx, d.line.id, 'down');
            });
            btns.appendChild(bDn);
          }
          const bStay = document.createElement('button');
          bStay.className = 'btn-dir-stay';
          bStay.textContent = '📍 停車';
          bStay.addEventListener('click', () => {
            modal.classList.add('hidden');
            this.tour.startFromStationAlongLine(stIdx, d.line.id, 'stay');
          });
          btns.appendChild(bStay);

          row.appendChild(tag);
          row.appendChild(btns);
          card.appendChild(row);
        }
        return card;
      };

      const makeLineExpandCard = (ln) => {
        const seq = allSt.lineSeq[ln.id] || [];
        const card = document.createElement('div');
        card.className = 'ht-card';
        card.innerHTML = `
          <div class="ht-card-head">
            <strong>🛤️ ${ln.name}（全${seq.length}駅）</strong>
            <span>${ln.region}｜${ln.section}</span>
          </div>
        `;
        const grid = document.createElement('div');
        grid.className = 'ht-line-st-grid';
        seq.forEach((sIdx) => {
          const s = allSt.all[sIdx];
          if (!s) return;
          const chip = document.createElement('button');
          chip.className = 'st-chip';
          chip.textContent = s[0];
          chip.addEventListener('click', () => {
            const inp = document.getElementById('htSearchInput');
            inp.value = s[0];
            document.getElementById('htPrefSelect').value = '';
            this._renderHometownResults(s[0], '');
          });
          grid.appendChild(chip);
        });
        card.appendChild(grid);
        return card;
      };

      const normKanji = (str) => (str || '').toLowerCase().replace(/駅$/, '').replace(/餘/g, '余').replace(/萠/g, '萌');
      const q = normKanji(query);
      if (q) {
        // 1. 駅名一致（完全一致・旧字異体字一致を最優先で上位20件）
        const exact = [];
        const partial = [];
        const retiredQ = (allSt.retiredSet || (allSt.retiredSet = new Set(allSt.retired || [])));
        for (let i = 0; i < allSt.all.length; i++) {
          if (retiredQ.has(i)) continue;
          const nm = normKanji(allSt.all[i][0]);
          if (nm === q) exact.push(i);
          else if (nm.includes(q) && partial.length < 20) partial.push(i);
        }
        const hits = exact.concat(partial).slice(0, 20);
        for (const sIdx of hits) {
          const c = makeStationCard(sIdx);
          if (c) frag.appendChild(c);
        }
        // 2. 路線名・解説一致
        const lineHits = DATA.lines.filter((ln) =>
          normKanji(`${ln.name} ${ln.region} ${ln.section} ${ln.note}`).includes(q)
        ).slice(0, 8);
        for (const ln of lineHits) {
          frag.appendChild(makeLineExpandCard(ln));
        }
        if (hits.length === 0 && lineHits.length === 0) {
          const empty = document.createElement('p');
          empty.className = 'modal-note';
          empty.textContent = `「${query}」に一致する1981年当時の国鉄駅が見つかりませんでした。都道府県メニューから路線・駅一覧を開くのもおすすめです！`;
          frag.appendChild(empty);
        }
      } else if (prefIdxStr !== '') {
        const pref = PREF_LIST[Number(prefIdxStr)];
        if (pref) {
          const [pName, pLat, pLon, pRad] = pref;
          const nearLines = DATA.lines.filter((ln) => {
            const seq = allSt.lineSeq[ln.id] || [];
            return seq.some((sIdx) => {
              const s = allSt.all[sIdx];
              return s && Math.hypot(s[1] - pLat, (s[2] - pLon) * 0.82) <= pRad;
            });
          });
          const lead = document.createElement('p');
          lead.className = 'modal-note';
          lead.innerHTML = `🗾 <strong>${pName}</strong>周辺の国鉄路線（${nearLines.length}線）：駅名をタップすると<strong>上り・下り発車ボタン</strong>が出ます！`;
          frag.appendChild(lead);
          for (const ln of nearLines) {
            frag.appendChild(makeLineExpandCard(ln));
          }
        }
      } else {
        // 初期表示：代表駅サンプル（山陰本線・余部鉄橋の正式駅名『餘部』を収録！）
        const picks = ['東京', '尾道', '新津', '下灘', '米沢', '餘部', '幸福', '人吉'];
        for (const pName of picks) {
          const idx = allSt.all.findIndex((s) => s[0] === pName);
          if (idx >= 0) {
            const c = makeStationCard(idx);
            if (c) frag.appendChild(c);
          }
        }
      }

      box.appendChild(frag);
    }

    // 全5,314駅の個別駅カルテを表示（上り発車・下り発車ボタン完備！）
    selectAnyStation(stIdx, shouldZoom) {
      const allSt = window.JNR_1981_ALL_STATIONS;
      if (!allSt || !allSt.all[stIdx]) return;
      const [name, lat, lon, lid] = allSt.all[stIdx];
      this.selectedStationIdx = stIdx;
      this.selectedLine = lid > 0 ? DATA.lines[lid - 1] : null;
      this.selectedTrain = null;
      this.followTrain = null;
      this._syncFollowBtn();

      this.audio.playClick();
      const dirs = this.tour ? this.tour.getStationDirections(stIdx) : [];
      const lineNames = dirs.length > 0 ? dirs.map((d) => d.line.name).join('・') : (this.selectedLine ? this.selectedLine.name : '国鉄在来線');
      const badgesEl = document.getElementById('inspBadges');
      badgesEl.innerHTML = `<span class="badge bg-regional">🚉 1981年 国鉄駅（全5,314駅）</span>`;
      if (this.selectedLine) {
        const b = this._getLineBadgeInfo(this.selectedLine);
        badgesEl.insertAdjacentHTML('beforeend', `<span class="badge ${b.fateCls}">${b.fateLabel}</span>`);
      }

      const startBtnLbl = dirs.length > 1 ? `🔀 全${dirs.length}路線・方面を選ぶ` : '🔀 方面・停車メニュー';
      document.getElementById('inspTitle').textContent = `${name}駅`;
      document.getElementById('inspMeta').textContent = `所属路線：${lineNames}`;
      document.getElementById('inspDesc').textContent =
        `『◀上り』『下り▶』でこの駅から好きな方向へすぐ車窓の旅を発車できます！（全路線・途中停車指定は『${startBtnLbl}』から選べます）`;

      document.getElementById('inspStationStrip').classList.add('hidden');
      document.getElementById('btnFollowTrain').classList.add('hidden');
      document.getElementById('btnBoardTrainWindow').classList.add('hidden');

      const btnUp = document.getElementById('btnDepartUp');
      const btnDn = document.getElementById('btnDepartDown');
      const dUp = dirs.find((d) => d.canUp);
      const dDn = dirs.find((d) => d.canDown);
      if (dUp) {
        btnUp.textContent = `◀ 上り（${dUp.upLabel}）`;
        btnUp.classList.remove('hidden');
      } else {
        btnUp.classList.add('hidden');
      }
      if (dDn) {
        btnDn.textContent = `下り（${dDn.downLabel}） ▶`;
        btnDn.classList.remove('hidden');
      } else {
        btnDn.classList.add('hidden');
      }

      const btnRide = document.getElementById('btnRideTarget');
      btnRide.classList.add('hidden');
      const btnStartHere = document.getElementById('btnStartHere');
      btnStartHere.textContent = startBtnLbl;
      btnStartHere.classList.remove('hidden');
      document.getElementById('inspectorCard').classList.remove('hidden');
      if (this._syncMobileViewerQuickBar) this._syncMobileViewerQuickBar();

      if (shouldZoom) {
        document.querySelectorAll('.reg-chip').forEach((b) => b.classList.remove('active'));
        this.flyTo(lat, lon, 220);
      }
    }

    selectLine(ln, shouldZoom) {
      this.selectedLine = ln;
      this.selectedStationIdx = null;
      this.selectedTrain = null;
      this.followTrain = null;
      this._syncFollowBtn();

      if (!this.layers[ln.layerKey]) {
        this.layers[ln.layerKey] = true;
        const chk = document.querySelector(`[data-layer="${ln.layerKey}"]`);
        if (chk) chk.checked = true;
        this._updateKpis();
      }

      if (this.appMode === 'live' && this.liveRail && this.liveRail.active) {
        const lr = this.liveRail;
        const msg = lr.ridingTrainId && lr.trainById[lr.ridingTrainId] ? `🕰️ ${lr.formatClock()}｜${lr.trainById[lr.ridingTrainId].no} ${lr.trainById[lr.ridingTrainId].name} 乗車中！（停車駅タップで自動減速＆下車）` : `🕰️ ${lr.formatClock()}｜${DATA.stations[lr.playerHub] ? DATA.stations[lr.playerHub].label : lr.playerHub}駅待機中｜C案運行中 ${lr.activeSnapshots.length}本（駅・列車・路線タップで即連動）`;
        this.setLiveTicker('🕰️ 24hリアルダイヤ', msg, 'ticker-tour', '#059669', 0); return;
      }
      if (this.appMode === 'viewer') {
        if (ln.cat === 'ferry') this.audio.playFerryHorn();
        else if (ln.cat === 'shinkansen' || ln.cat === 'trunk') this.audio.playLimitedChime();
        else this.audio.playLocalChime();
      }

      const badgesEl = document.getElementById('inspBadges');
      badgesEl.innerHTML = '';

      const catMeta = this._getLineBadgeInfo(ln);
      badgesEl.insertAdjacentHTML('beforeend', `<span class="badge ${catMeta.cls}">${catMeta.label}</span>`);
      badgesEl.insertAdjacentHTML('beforeend', `<span class="badge ${catMeta.fateCls}">${catMeta.fateLabel}</span>`);
      if (this.tour && this.tour.isLineComplete(ln)) {
        badgesEl.insertAdjacentHTML('beforeend', `<span class="badge bg-sp-third">💮 完乗済</span>`);
      }

      // 路線内の全1981年駅リストチップを生成！
      const stripEl = document.getElementById('inspStationStrip');
      const allSt = window.JNR_1981_ALL_STATIONS;
      const seq = allSt && allSt.lineSeq ? allSt.lineSeq[ln.id] : null;
      if (seq && seq.length > 0) {
        stripEl.innerHTML = '';
        seq.forEach((sIdx) => {
          const s = allSt.all[sIdx];
          if (!s) return;
          const btn = document.createElement('button');
          btn.className = 'st-chip';
          btn.textContent = s[0];
          btn.title = `${s[0]}駅へズーム・乗車`;
          btn.addEventListener('click', () => this.selectAnyStation(sIdx, true));
          stripEl.appendChild(btn);
        });
        stripEl.classList.remove('hidden');
      } else {
        stripEl.classList.add('hidden');
      }

      const stCountTxt = seq ? `全${seq.length}駅` : `${ln.stations.length}主要駅`;
      document.getElementById('inspTitle').textContent = ln.name;
      document.getElementById('inspMeta').textContent = `${ln.region} ｜ ${ln.section} ｜ ${ln.km.toFixed(1)} km（${stCountTxt}）`;
      document.getElementById('inspDesc').textContent = ln.note;
      document.getElementById('btnDepartUp').classList.add('hidden');
      document.getElementById('btnDepartDown').classList.add('hidden');
      document.getElementById('btnFollowTrain').classList.add('hidden');
      document.getElementById('btnBoardTrainWindow').classList.add('hidden');
      document.getElementById('btnStartHere').classList.add('hidden');
      const btnRide = document.getElementById('btnRideTarget');
      btnRide.classList.remove('hidden');
      btnRide.textContent = (this.tour && this.tour.isLineComplete(ln)) ? '🚃 もう一度ゆったり乗る' : '🚃 この路線をゆったり乗る！';
      document.getElementById('inspectorCard').classList.remove('hidden');
      if (this._syncMobileViewerQuickBar) this._syncMobileViewerQuickBar();

      this._highlightDrawerSelection();
      if (shouldZoom) {
        document.querySelectorAll('.reg-chip').forEach((b) => b.classList.remove('active'));
        this.focusLine(ln);
      }
    }

    selectTrain(tr, autoFollow) {
      this.selectedTrain = tr;
      this.selectedLine = null;
      this.selectedStationIdx = null;
      document.querySelectorAll('.reg-chip').forEach((b) => b.classList.remove('active'));
      if (this.windowView && this.windowView.resetTransientState) {
        this.windowView.resetTransientState();
      }
      if (tr.type === 'ferry') this.audio.playFerryHorn();
      else if (tr.type === 'kiha') this.audio.playLocalChime();
      else this.audio.playLimitedChime();

      const typeMap = {
        bluetrain: '🌙 寝台特急（ブルートレイン）',
        ltd: '🚄 特急・L特急',
        shinkansen: '🚅 0系新幹線（夢の超特急）',
        exp: '🟠 急行列車',
        ferry: '⛴️ 国鉄鉄道連絡船',
        kiha: '🚃 ローカル気動車（首都圏色）',
      };

      const badgesEl = document.getElementById('inspBadges');
      badgesEl.innerHTML = `<span class="badge bg-train">${typeMap[tr.type] || '国鉄列車'}</span>`;
      document.getElementById('inspTitle').textContent = tr.name;
      document.getElementById('inspMeta').textContent = `運行区間：${tr.from} ⇄ ${tr.to}`;
      document.getElementById('inspDesc').textContent = tr.desc;

      document.getElementById('inspStationStrip').classList.add('hidden');
      document.getElementById('btnDepartUp').classList.add('hidden');
      document.getElementById('btnDepartDown').classList.add('hidden');
      document.getElementById('btnRideTarget').classList.add('hidden');
      document.getElementById('btnStartHere').classList.add('hidden');
      document.getElementById('btnBoardTrainWindow').classList.remove('hidden');
      const btnFollow = document.getElementById('btnFollowTrain');
      btnFollow.classList.remove('hidden');
      if (autoFollow) {
        this.followTrain = tr;
        if (this.zoom < 125) this.zoom = 145;
        if (this.windowView && this.windowView.visible) {
          this.windowView.boardFamousTrain(tr);
        }
      }
      this._syncFollowBtn();
      document.getElementById('inspectorCard').classList.remove('hidden');
      if (this._syncMobileViewerQuickBar) this._syncMobileViewerQuickBar();
      this._highlightDrawerSelection();
    }

    _syncFollowBtn() {
      const btn = document.getElementById('btnFollowTrain');
      const isTracking = this.followTrain && this.followTrain === this.selectedTrain;
      btn.classList.toggle('tracking', !!isTracking);
      btn.textContent = isTracking ? '🎥 追跡中（解除）' : '🎥 カメラ追跡';
    }

    _getLineBadgeInfo(ln) {
      let label = '幹線系';
      let cls = 'bg-trunk';
      if (ln.cat === 'shinkansen') { label = '🚅 国鉄新幹線（0系）'; cls = 'bg-shinkansen'; }
      else if (ln.cat === 'regional') { label = '一般地方交通線'; cls = 'bg-regional'; }
      else if (ln.cat === 'sp1') { label = '第1次特定地方交通線'; cls = ln.fate === 'bus' ? 'bg-sp-bus' : 'bg-sp-third'; }
      else if (ln.cat === 'sp2') { label = '第2次特定地方交通線'; cls = ln.fate === 'bus' ? 'bg-sp-bus' : 'bg-sp-third'; }
      else if (ln.cat === 'sp3') { label = '第3次特定地方交通線'; cls = ln.fate === 'bus' ? 'bg-sp-bus' : 'bg-sp-third'; }
      else if (ln.cat === 'ferry') { label = '国鉄鉄道連絡船'; cls = 'bg-ferry'; }

      let fateLabel = 'JR継承';
      let fateCls = 'bg-regional';
      if (ln.fate === 'bus') {
        fateLabel = ln.cat === 'ferry' ? '航路廃止' : 'バス転換・廃止';
        fateCls = 'bg-sp-bus';
      } else if (ln.fate === 'third') {
        fateLabel = '第三セクター等鉄道転換';
        fateCls = 'bg-sp-third';
      }
      return { label, cls, fateLabel, fateCls };
    }

    // ドロワー一覧レンダリング（全5,314駅横断検索＋246路線フィルタ）
    _renderLineDrawerList() {
      const listEl = document.getElementById('lineList');
      const q = this.drawerSearch.toLowerCase();
      const allSt = window.JNR_1981_ALL_STATIONS;

      // 検索ワード入力時は全5,314駅から一致する駅を最大16件ピックアップ！
      const matchedStations = [];
      if (q && allSt && allSt.all) {
        const retiredD = (allSt.retiredSet || (allSt.retiredSet = new Set(allSt.retired || [])));
        for (let i = 0; i < allSt.all.length; i++) {
          const s = allSt.all[i];
          if (retiredD.has(i)) continue;
          if (s[0].toLowerCase().includes(q)) {
            matchedStations.push(i);
            if (matchedStations.length >= 16) break;
          }
        }
      }

      const filtered = DATA.lines.filter((ln) => {
        if (this.drawerCat === 'unridden' && this.tour && this.tour.isLineComplete(ln)) return false;
        if (this.drawerCat === 'sp_all' && !['sp1', 'sp2', 'sp3'].includes(ln.cat)) return false;
        if (this.drawerCat === 'sp_bus' && ln.layerKey !== 'sp_bus') return false;
        if (this.drawerCat === 'sp_third' && ln.layerKey !== 'sp_third') return false;
        if (this.drawerCat === 'shinkansen' && ln.cat !== 'shinkansen') return false;
        if (this.drawerCat === 'trunk' && ln.cat !== 'trunk') return false;
        if (this.drawerCat === 'regional' && ln.cat !== 'regional') return false;
        if (this.drawerCat === 'ferry' && ln.cat !== 'ferry') return false;
        if (q) {
          const hay = `${ln.name} ${ln.region} ${ln.section} ${ln.note}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const totalKm = filtered.reduce((acc, l) => acc + l.km, 0);
      document.getElementById('lineListCount').textContent = q
        ? `駅一致 ${matchedStations.length}件 ／ 路線一致 ${filtered.length}線`
        : `${filtered.length} 路線を表示中（全5,314駅・合計 ${totalKm.toFixed(1)} km）`;

      const frag = document.createDocumentFragment();

      // 駅検索ヒットカードを先頭に表示
      for (const sIdx of matchedStations) {
        const [sName, sLat, sLon, lid] = allSt.all[sIdx];
        const dirs = this.tour ? this.tour.getStationDirections(sIdx) : [];
        const lnText = dirs.length > 0 ? dirs.map((d) => d.line.name).join('・') : (lid > 0 && DATA.lines[lid - 1] ? DATA.lines[lid - 1].name : '国鉄駅');
        const row = document.createElement('div');
        row.className = 'st-search-card';
        row.innerHTML = `
          <div class="st-search-info">
            <strong>🚉 ${sName}駅</strong>
            <span>${lnText}</span>
          </div>
          <div class="st-search-btns">
            <button class="mini-go-btn btn-st-up" style="background:#2563eb">◀上り</button>
            <button class="mini-go-btn btn-st-down">下り▶</button>
          </div>
        `;
        row.addEventListener('click', () => {
          this.selectAnyStation(sIdx, true);
        });
        row.querySelector('.btn-st-up').addEventListener('click', (e) => {
          e.stopPropagation();
          if (window.innerWidth <= 820) {
            document.getElementById('sideDrawer').classList.add('closed');
            this._resizeCanvas();
          }
          const d = dirs.find((x) => x.canUp) || dirs[0];
          if (this.tour && d) this.tour.startFromStationAlongLine(sIdx, d.line.id, 'up');
        });
        row.querySelector('.btn-st-down').addEventListener('click', (e) => {
          e.stopPropagation();
          if (window.innerWidth <= 820) {
            document.getElementById('sideDrawer').classList.add('closed');
            this._resizeCanvas();
          }
          const d = dirs.find((x) => x.canDown) || dirs[0];
          if (this.tour && d) this.tour.startFromStationAlongLine(sIdx, d.line.id, 'down');
        });
        frag.appendChild(row);
      }

      for (const ln of filtered) {
        const b = this._getLineBadgeInfo(ln);
        const done = this.tour && this.tour.isLineComplete(ln);
        const stSeq = allSt && allSt.lineSeq ? allSt.lineSeq[ln.id] : null;
        const stCnt = stSeq ? `${stSeq.length}駅` : '';
        const card = document.createElement('div');
        card.className = 'list-card' + (this.selectedLine === ln ? ' selected' : '');
        card.dataset.lineId = ln.id;
        card.innerHTML = `
          <div class="lc-head">
            <span class="lc-title">${done ? '💮 ' : ''}${ln.name}</span>
            <span class="lc-km">${ln.km.toFixed(1)} km ${stCnt ? `(${stCnt})` : ''}</span>
          </div>
          <div class="lc-sub">
            <span>${ln.region}｜${ln.section}</span>
            <span class="badge ${done ? 'bg-sp-third' : b.fateCls}">${done ? '完乗済' : b.fateLabel}</span>
          </div>
        `;
        card.addEventListener('click', () => {
          if (window.innerWidth <= 820) {
            document.getElementById('sideDrawer').classList.add('closed');
            this._resizeCanvas();
          }
          this.selectLine(ln, true);
          if (this.appMode !== 'viewer' && this.tour) {
            this.tour.autoTour = false;
            this.tour.embarkCompleteLine(ln);
          }
        });
        frag.appendChild(card);
      }
      listEl.innerHTML = '';
      listEl.appendChild(frag);
    }

    _renderTrainDrawerList() {
      const listEl = document.getElementById('trainList');
      const frag = document.createDocumentFragment();
      for (const tr of DATA.trains) {
        const card = document.createElement('div');
        card.className = 'list-card';
        card.dataset.trainId = tr.id;
        card.innerHTML = `
          <div class="lc-head">
            <span class="lc-title">${tr.name}</span>
            <span class="lc-km">${tr.from}⇄${tr.to}</span>
          </div>
          <div class="lc-sub">
            <span>${tr.desc}</span>
          </div>
        `;
        card.addEventListener('click', () => {
          this.showTrains = true;
          document.getElementById('chkTrains').checked = true;
          if (window.innerWidth <= 820) {
            document.getElementById('sideDrawer').classList.add('closed');
            this._resizeCanvas();
          }
          this.selectTrain(tr, true);
        });
        frag.appendChild(card);
      }
      listEl.innerHTML = '';
      listEl.appendChild(frag);
    }

    _highlightDrawerSelection() {
      document.querySelectorAll('#lineList .list-card').forEach((el) => {
        el.classList.toggle('selected', !!(this.selectedLine && Number(el.dataset.lineId) === this.selectedLine.id));
      });
      document.querySelectorAll('#trainList .list-card').forEach((el) => {
        el.classList.toggle('selected', !!(this.selectedTrain && el.dataset.trainId === this.selectedTrain.id));
      });
    }

    // メインアニメーション＆描画ループ
    _loop(ts) {
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.simClock += dt;

      // カメラ補間
      if (this.animCam) {
        const u = Math.min(1, (ts - this.animCam.t0) / this.animCam.dur);
        const ease = 1 - Math.pow(1 - u, 3);
        this.camLat = this.animCam.startLat + (this.animCam.endLat - this.animCam.startLat) * ease;
        this.camLon = this.animCam.startLon + (this.animCam.endLon - this.animCam.startLon) * ease;
        this.zoom = this.animCam.startZoom + (this.animCam.endZoom - this.animCam.startZoom) * ease;
        if (u >= 1) this.animCam = null;
      }

      // 列車位置更新（鑑賞モードの名列車20本も車窓で駅名標がゆっくり読める速度で走行！）
      if (this.showTrains && this.trainSpeed > 0) {
        const baseDegPerSec = 0.0014 * Math.min(40, this.trainSpeed);
        for (const tr of DATA.trains) {
          const step = (baseDegPerSec * tr.speed * dt) / tr.totalDeg;
          tr.phase += step * tr.dir;
          if (tr.phase >= 1) {
            tr.phase = 1;
            tr.dir = -1;
          } else if (tr.phase <= 0) {
            tr.phase = 0;
            tr.dir = 1;
          }
          const pos = this._sampleAlongTrain(tr, tr.phase * tr.totalDeg);
          tr.curLat = pos.lat;
          tr.curLon = pos.lon;
          tr.curAngle = pos.angle + (tr.dir < 0 ? Math.PI : 0);
        }
      } else {
        for (const tr of DATA.trains) {
          if (!tr.curAngle) {
            const pos = this._sampleAlongTrain(tr, tr.phase * tr.totalDeg);
            tr.curLat = pos.lat;
            tr.curLon = pos.lon;
            tr.curAngle = pos.angle;
          }
        }
      }

      if (this.followTrain) {
        let latOffset = 0;
        if (window.innerWidth <= 820) {
          const inspEl = document.getElementById('inspectorCard');
          if (inspEl && !inspEl.classList.contains('hidden')) {
            const ih = inspEl.getBoundingClientRect().height || 150;
            latOffset = (ih * 0.42) / Math.max(25, this.zoom);
          }
        }
        this.camLat = this.followTrain.curLat - latOffset;
        this.camLon = this.followTrain.curLon;
      }

      if (this.liveRail && this.liveRail.active) { this.liveRail.update(dt); }
      if (this.tour) {
        this.tour.update(dt, this.trainSpeed);
      }

      if (this.windowView) {
        this.windowView.updateAndDraw(dt);
      }

      if (this.mapPopups && this.mapPopups.length > 0) {
        for (let i = this.mapPopups.length - 1; i >= 0; i--) {
          this.mapPopups[i].age += dt;
          if (this.mapPopups[i].age >= this.mapPopups[i].dur) {
            this.mapPopups.splice(i, 1);
          }
        }
      }

      this._bgmSyncAcc = (this._bgmSyncAcc || 0) + dt;
      if (this._bgmSyncAcc >= 0.35) {
        this._bgmSyncAcc = 0;
        const prevTrack = this.audio.currentTrackId;
        this.audio.syncContext(this, false);
        if (this.audio.currentTrackId !== prevTrack && this._syncAudioButtons) {
          this._syncAudioButtons();
        }
        this._updateAutoLiveTicker();
      }

      this._drawFrame();
      requestAnimationFrame((nextTs) => this._loop(nextTs));
    }

    _sampleAlongTrain(tr, targetDist) {
      const cum = tr.cum;
      const pts = tr.path;
      let lo = 0, hi = cum.length - 1;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] <= targetDist) lo = mid;
        else hi = mid;
      }
      const segLen = Math.max(1e-6, cum[hi] - cum[lo]);
      const t = Math.max(0, Math.min(1, (targetDist - cum[lo]) / segLen));
      const lat = pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t;
      const lon = pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t;
      const dy = -(pts[hi][0] - pts[lo][0]);
      const dx = (pts[hi][1] - pts[lo][1]) * COS_LAT;
      return { lat, lon, angle: Math.atan2(dy, dx) };
    }

    _drawFrame() {
      const ctx = this.ctx;
      const isNight = this.theme === 'night';
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. 海背景クリア
      ctx.fillStyle = isNight ? '#070e1c' : '#c4ddec';
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      // 2. 日本列島地形ビットマップ描画
      const sp = this.gridSpec;
      if (!isNight && !this.terrainDay && sp && this._rawGrid) {
        this.terrainDay = this._createTerrainBitmap(this._rawGrid, sp.width, sp.height, false);
      }
      const coastPath = this._coastPath();
      if (coastPath) {
        // 陸地を本物の海岸線で塗り、その中だけに山の色（格子の絵）を重ねる
        const key = isNight ? 'tintNight' : 'tintDay';
        if (!this[key] && sp && this._rawGrid) this[key] = this._createTerrainBitmap(this._rawGrid, sp.width, sp.height, isNight, true);
        const z = this.zoom;
        const tx = this.viewW * 0.5 - this.camLon * COS_LAT * z;
        const ty = this.viewH * 0.5 + this.camLat * z;
        ctx.save();
        ctx.transform(z, 0, 0, -z, tx, ty);
        const elev = this._elevTint(isNight);
        const tint = elev || this[key];
        // 山の色の格子（北緯46°・東経128〜146°）の外の陸（朝鮮半島・樺太・千島）は平地の色
        ctx.fillStyle = isNight ? '#121d30' : '#e5eacd';
        ctx.fill(coastPath, 'evenodd');
        if (tint) {
          ctx.clip(coastPath, 'evenodd');
          ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
          const E = window.JNR_1981_MAP_ELEV;
          const g = elev
            ? { top: E.top, left: E.west, bottom: E.top - E.height * E.dy, right: E.west + E.width * E.dx }
            : { top: sp.latTop, left: sp.lonStart, bottom: sp.latTop - sp.height * sp.latStep, right: sp.lonStart + sp.width * sp.lonStep };
          const [x0, y0] = this.project(g.top, g.left);
          const [x1, y1] = this.project(g.bottom, g.right);
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(tint, x0, y0, x1 - x0, y1 - y0);
        }
        ctx.restore();
        ctx.save();
        ctx.transform(z, 0, 0, -z, tx, ty);
        ctx.lineJoin = 'round';
        ctx.strokeStyle = isNight ? 'rgba(70, 130, 190, 0.55)' : 'rgba(80, 120, 150, 0.45)';
        ctx.lineWidth = (isNight ? 1.3 : 0.9) / z;
        ctx.stroke(coastPath);
        ctx.restore();
      }
      const bmp = isNight ? this.terrainNight : this.terrainDay;
      if (!coastPath && sp && bmp) {
        const lonRight = sp.lonStart + sp.width * sp.lonStep;
        const latBottom = sp.latTop - sp.height * sp.latStep;
        const [x0, y0] = this.project(sp.latTop, sp.lonStart);
        const [x1, y1] = this.project(latBottom, lonRight);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(bmp, x0, y0, x1 - x0, y1 - y0);
      }

      // 3. 経緯度グリッド線
      this._drawGraticule(ctx, isNight);

      // 4. 画面内バウンディング計算（カリング用）
      const [topLat, leftLon] = this.unproject(-30, -30);
      const [botLat, rightLon] = this.unproject(this.viewW + 30, this.viewH + 30);

      // 5. 全246路線の描画
      const drawOrder = ['ferry', 'regional', 'trunk', 'shinkansen', 'sp_third', 'sp_bus'];
      const pulse = 0.72 + 0.28 * Math.sin(this.simClock * 4.2);

      if (this.appMode !== 'viewer' && this.tour) {
        // 5A. ベース鉄路（逃走モードの『📡全体図』広域ズームや昼地図でも幹線・支線・航路がはっきり視認できる戦術配色！）
        const isChaseMap = this.appMode === 'chase';
        for (const lKey of drawOrder) {
          if (!this.layers[lKey]) continue;
          const style = this._getLayerStrokeStyle(lKey, isNight, 1.0);
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          if (isChaseMap) {
            if (lKey === 'trunk') {
              ctx.strokeStyle = isNight ? 'rgba(251, 191, 36, 0.56)' : 'rgba(180, 83, 9, 0.62)';
              ctx.lineWidth = Math.max(1.6, style.width * 0.9);
            } else if (lKey === 'ferry') {
              ctx.strokeStyle = isNight ? 'rgba(103, 232, 249, 0.72)' : 'rgba(2, 132, 199, 0.75)';
              ctx.lineWidth = Math.max(1.5, style.width * 0.92);
            } else if (lKey === 'sp_bus' || lKey === 'sp_third') {
              ctx.strokeStyle = isNight ? 'rgba(244, 114, 182, 0.45)' : 'rgba(190, 24, 93, 0.48)';
              ctx.lineWidth = Math.max(1.2, style.width * 0.8);
            } else {
              ctx.strokeStyle = isNight ? 'rgba(56, 189, 248, 0.46)' : 'rgba(3, 105, 161, 0.50)';
              ctx.lineWidth = Math.max(1.25, style.width * 0.82);
            }
          } else {
            ctx.strokeStyle = lKey === 'trunk'
              ? (isNight ? 'rgba(203, 213, 225, 0.48)' : 'rgba(71, 85, 105, 0.52)')
              : (isNight ? 'rgba(148, 163, 184, 0.40)' : 'rgba(100, 116, 139, 0.44)');
            ctx.lineWidth = Math.max(lKey === 'trunk' ? 1.45 : 1.15, style.width * 0.84);
          }
          if (style.dash) ctx.setLineDash(style.dash);
          ctx.beginPath();
          for (const ln of DATA.lines) {
            if (ln.layerKey !== lKey) continue;
            const b = ln.bbox;
            if (b.maxLat < botLat || b.minLat > topLat || b.maxLon < leftLon || b.minLon > rightLon) continue;
            for (const poly of ln.paths) {
              for (let i = 0; i < poly.length; i++) {
                const [x, y] = this.project(poly[i][0], poly[i][1]);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
            }
          }
          ctx.stroke();
          ctx.restore();
        }

        // 5B. 乗車済み区間（逃走モード中はその回の逃走軌跡のみをシアン緑で表示し、鬼の赤予測線との視認性＆リトライ時の白紙化を両立！）
        const inChaseTrail = this.appMode === 'chase' && this.chase && this.chase.active;
        for (const lKey of drawOrder) {
          if (!this.layers[lKey]) continue;
          const style = this._getLayerStrokeStyle(lKey, isNight, 1.0);
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = inChaseTrail ? '#14b8a6' : style.color;
          ctx.lineWidth = style.width * (inChaseTrail ? 1.55 : 1.42);
          ctx.globalAlpha = inChaseTrail ? 0.88 : 1.0;
          if (style.dash) ctx.setLineDash(style.dash);
          ctx.beginPath();
          for (const ln of DATA.lines) {
            if (ln.layerKey !== lKey) continue;
            const b = ln.bbox;
            if (b.maxLat < botLat || b.minLat > topLat || b.maxLon < leftLon || b.minLon > rightLon) continue;
            for (const seg of ln.segs) {
              for (let s = 0; s < seg.length - 1; s++) {
                const u = seg[s], v = seg[s + 1];
                if (inChaseTrail) {
                  if (!this.chase.isChaseEdgeRidden(u, v)) continue;
                } else {
                  if (!this.tour.isEdgeRidden(u, v)) continue;
                }
                const ek = u <= v ? `${u}|${v}` : `${v}|${u}`;
                const pts = DATA.edgePaths[ek] || [
                  [DATA.stations[u].lat, DATA.stations[u].lon],
                  [DATA.stations[v].lat, DATA.stations[v].lon],
                ];
                for (let i = 0; i < pts.length; i++) {
                  const [x, y] = this.project(pts[i][0], pts[i][1]);
                  if (i === 0) ctx.moveTo(x, y);
                  else ctx.lineTo(x, y);
                }
              }
            }
          }
          ctx.stroke();
          ctx.restore();
        }
      } else {
        for (const lKey of drawOrder) {
          if (!this.layers[lKey]) continue;
          if (this.preset === 'after' && lKey === 'sp_bus') continue;

          const style = this._getLayerStrokeStyle(lKey, isNight, pulse);
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = style.color;
          ctx.lineWidth = style.width;
          ctx.globalAlpha = style.alpha;
          if (style.dash) ctx.setLineDash(style.dash);

          ctx.beginPath();
          for (const ln of DATA.lines) {
            if (ln.layerKey !== lKey) continue;
            const b = ln.bbox;
            if (b.maxLat < botLat || b.minLat > topLat || b.maxLon < leftLon || b.minLon > rightLon) continue;
            for (const poly of ln.paths) {
              for (let i = 0; i < poly.length; i++) {
                const [x, y] = this.project(poly[i][0], poly[i][1]);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
            }
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      // 6. 史上最長片道切符（13,423.5km）ルート線オーバーレイ
      if (this.showLongestTicket) {
        this._drawLongestTicketRoute(ctx);
      }

      // 7. ホバー・選択中路線のグロー強調
      if (this.hoveredLine && this.hoveredLine !== this.selectedLine) {
        this._drawHighlightedLine(ctx, this.hoveredLine, false);
      }
      if (this.selectedLine) {
        this._drawHighlightedLine(ctx, this.selectedLine, true);
      }
      if (this.selectedTrain) {
        this._drawSelectedTrainRoute(ctx, this.selectedTrain);
      }

      // 8. 駅ドット＆非重複スマート駅名ラベル描画
      this._drawStations(ctx, topLat, botLat, leftLon, rightLon, isNight);

      // 8.5 最長片道切符の起終点ピン（駅名白文字ラベルがバッジにめり込まないよう駅描画の後に最前面へ描画！）
      if (this.showLongestTicket) {
        this._drawLongestTicketPins(ctx);
      }

      // 9. 1981年 名列車20本のリアルタイム走行編成描画
      if (this.showTrains && this.appMode === 'viewer') {
        this._drawTrains(ctx, isNight);
      }

      // 10. 乗りつぶし紀行＆予算やりくり旅＆逃走鬼ごっこオーバーレイ（予定ルート・旅人ビーコン・ゴール旗・追跡班パトライト）
      if (this.appMode !== 'viewer' && this.tour) {
        this.tour.drawOverlay(ctx);
      }
      if (this.appMode === 'quest' && this.quest && this.quest.active) {
        this.quest.drawGoalMarker(ctx);
      }
      if (this.appMode === 'chase' && this.chase && this.chase.active) {
        this.chase.drawChaseOverlay(ctx);
      }
      if (this.appMode === 'live' && this.liveRail && this.liveRail.active) {
        this.liveRail.drawLiveOverlay(ctx);
      }
      this._drawMapPopups(ctx);

      ctx.restore();
    }

    _drawGraticule(ctx, isNight) {
      ctx.save();
      ctx.strokeStyle = isNight ? 'rgba(148, 163, 184, 0.08)' : 'rgba(71, 85, 105, 0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let lon = 128; lon <= 146; lon += 2) {
        const [x] = this.project(38, lon);
        if (x >= 0 && x <= this.viewW) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, this.viewH);
        }
      }
      for (let lat = 30; lat <= 46; lat += 2) {
        const [, y] = this.project(lat, 137);
        if (y >= 0 && y <= this.viewH) {
          ctx.moveTo(0, y);
          ctx.lineTo(this.viewW, y);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    _getLayerStrokeStyle(lKey, isNight, pulse) {
      const zScale = Math.max(0.85, Math.min(2.6, Math.sqrt(this.zoom / 45)));
      let color, width, alpha = 0.94, dash = null;

      if (lKey === 'shinkansen') {
        color = isNight ? '#7dd3fc' : '#1d4ed8';
        width = 2.75 * zScale;
        dash = [9, 3];
      } else if (lKey === 'trunk') {
        color = isNight ? '#fbbf24' : '#b45309';
        width = 2.1 * zScale;
      } else if (lKey === 'regional') {
        color = isNight ? '#38bdf8' : '#0369a1';
        width = 1.45 * zScale;
      } else if (lKey === 'sp_bus') {
        color = isNight ? '#fb7185' : '#dc2626';
        width = 1.65 * zScale;
      } else if (lKey === 'sp_third') {
        color = isNight ? '#34d399' : '#059669';
        width = 1.65 * zScale;
      } else {
        color = isNight ? '#67e8f9' : '#0284c7';
        width = 1.5 * zScale;
        dash = [5, 5];
      }

      // プリセット別の減光・強調
      if (this.preset === 'sp83') {
        if (lKey === 'shinkansen' || lKey === 'trunk' || lKey === 'regional' || lKey === 'ferry') {
          alpha = 0.22;
          width *= 0.8;
        } else {
          width *= 1.45;
          alpha = 1.0;
        }
      } else if (this.preset === 'vanished') {
        if (lKey === 'sp_bus') {
          width *= 1.65;
          alpha = pulse;
        } else {
          alpha = 0.20;
          width *= 0.8;
        }
      }
      return { color, width, alpha, dash };
    }

    _drawLongestTicketRoute(ctx) {
      const pts = DATA.longestTicket.path;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 外側マゼンタグロー
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      pts.forEach(([lat, lon], i) => {
        const [x, y] = this.project(lat, lon);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // 内側アニメーション破線
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([9, 6]);
      ctx.lineDashOffset = -this.simClock * 34;
      ctx.stroke();
      ctx.restore();
    }

    _drawLongestTicketPins(ctx) {
      ctx.save();
      for (const [stKey, tag] of [['枕崎', '🎫起点：枕崎'], ['稚内', '🏁終点：稚内 (13,423.5km)']]) {
        const st = DATA.stations[stKey];
        if (!st) continue;
        const [x, y] = this.project(st.lat, st.lon);
        ctx.fillStyle = '#ec4899';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = 'bold 12px sans-serif';
        const tw = ctx.measureText(tag).width + 12;
        const lx = Math.max(6, Math.min(this.viewW - tw - 6, x + 9));
        const ly = Math.max(8, Math.min(this.viewH - 58, stKey === '枕崎' ? y - 28 : y - 11));
        ctx.fillStyle = 'rgba(88, 28, 135, 0.96)';
        ctx.fillRect(lx, ly, tw, 22);
        ctx.strokeRect(lx, ly, tw, 22);
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(tag, lx + 6, ly + 15.5);
      }
      ctx.restore();
    }

    _drawHighlightedLine(ctx, ln, isSelected) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = isSelected ? 'rgba(253, 224, 71, 0.48)' : 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = isSelected ? 10 : 7;
      ctx.beginPath();
      for (const poly of ln.paths) {
        poly.forEach(([lat, lon], i) => {
          const [x, y] = this.project(lat, lon);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
      }
      ctx.stroke();

      ctx.strokeStyle = isSelected ? '#ffffff' : '#fde047';
      ctx.lineWidth = isSelected ? 3.6 : 2.6;
      ctx.stroke();
      ctx.restore();
    }

    _drawSelectedTrainRoute(ctx, tr) {
      ctx.save();
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)';
      ctx.lineWidth = 5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      tr.path.forEach(([lat, lon], i) => {
        const [x, y] = this.project(lat, lon);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }

    _drawStations(ctx, topLat, botLat, leftLon, rightLon, isNight) {
      const placedBoxes = [];
      const selectedStations = new Set(this.selectedLine ? this.selectedLine.stations : []);

      ctx.save();
      ctx.font = '600 11px "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
      ctx.textBaseline = 'middle';

      for (const [stKey, st] of Object.entries(DATA.stations)) {
        if (st.lat < botLat || st.lat > topLat || st.lon < leftLon || st.lon > rightLon) continue;
        const isSel = selectedStations.has(stKey);
        const isSpFocus = (this.preset === 'sp83' || this.preset === 'vanished') && st.spEnd;

        // ズーム段階に応じた駅ドット表示条件
        const showDot = isSel || st.major || isSpFocus || (this.zoom >= 85 && st.deg >= 2) || this.zoom >= 155;
        if (!showDot) continue;

        const [x, y] = this.project(st.lat, st.lon);
        const r = isSel ? 4.0 : (st.major ? 2.8 : 2.1);
        ctx.fillStyle = isSel ? '#fde047' : (isSpFocus ? '#fb7185' : (isNight ? '#f8fafc' : '#1e293b'));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();

        // ラベル表示条件（最長片道切符の起終点バッジ表示中は『枕崎』『稚内』の通常白文字ラベルを隠して重なりゼロにする！）
        const skipForTicketPin = this.showLongestTicket && (stKey === '枕崎' || stKey === '稚内');
        const showLabel = !skipForTicketPin && (
          isSel ||
          (st.major && this.zoom >= 38) ||
          (isSpFocus && this.zoom >= 88) ||
          (st.deg >= 3 && this.zoom >= 105) ||
          this.zoom >= 195
        );

        if (showLabel) {
          const w = ctx.measureText(st.label).width;
          const bx = x + 5;
          const by = y - 7;
          const bw = w + 4;
          const bh = 14;
          let collide = false;
          if (!isSel) {
            for (let i = 0; i < placedBoxes.length; i++) {
              const b = placedBoxes[i];
              if (bx < b.x + b.w && bx + bw > b.x && by < b.y + b.h && by + bh > b.y) {
                collide = true;
                break;
              }
            }
          }
          if (!collide) {
            placedBoxes.push({ x: bx, y: by, w: bw, h: bh });
            ctx.lineWidth = 3;
            ctx.strokeStyle = isNight ? 'rgba(7, 14, 28, 0.88)' : 'rgba(247, 241, 227, 0.92)';
            ctx.strokeText(st.label, bx, y);
            ctx.fillStyle = isSel ? '#fde047' : (isNight ? '#e2e8f0' : '#0f172a');
            ctx.fillText(st.label, bx, y);
          }
        }
      }

      // ズームイン時または路線選択時に全5,314駅（中間駅・仮乗降場含む）をO(N)で高速描画！
      const allSt = window.JNR_1981_ALL_STATIONS;
      const selLineSeq = (this.selectedLine && allSt && allSt.lineSeq)
        ? new Set(allSt.lineSeq[this.selectedLine.id] || [])
        : null;

      if (allSt && allSt.all && (this.zoom >= 115 || selLineSeq || typeof this.selectedStationIdx === 'number')) {
        const retiredM = (allSt.retiredSet || (allSt.retiredSet = new Set(allSt.retired || [])));
        for (let i = 0; i < allSt.all.length; i++) {
          const s = allSt.all[i];
          if (retiredM.has(i)) continue;
          const isPickedSt = this.selectedStationIdx === i;
          const inSelLine = selLineSeq && selLineSeq.has(i);
          if (!isPickedSt && !inSelLine && (this.zoom < 115 || s[5] === -1)) continue;
          if (s[1] < botLat || s[1] > topLat || s[2] < leftLon || s[2] > rightLon) continue;

          const [sx, sy] = this.project(s[1], s[2]);
          ctx.fillStyle = isPickedSt ? '#34d399' : (inSelLine ? '#fde047' : (isNight ? 'rgba(226,232,240,0.82)' : 'rgba(30,41,59,0.78)'));
          ctx.beginPath();
          ctx.arc(sx, sy, isPickedSt ? 5.2 : (inSelLine ? 3.1 : 1.9), 0, Math.PI * 2);
          ctx.fill();

          const wantLbl = isPickedSt || (inSelLine && this.zoom >= 95) || this.zoom >= 185;
          if (wantLbl) {
            const w = ctx.measureText(s[0]).width;
            const bx = sx + 5;
            const by = sy - 7;
            const bw = w + 4;
            const bh = 14;
            let collide = false;
            if (!isPickedSt) {
              for (let k = 0; k < placedBoxes.length; k++) {
                const b = placedBoxes[k];
                if (bx < b.x + b.w && bx + bw > b.x && by < b.y + b.h && by + bh > b.y) {
                  collide = true;
                  break;
                }
              }
            }
            if (!collide) {
              placedBoxes.push({ x: bx, y: by, w: bw, h: bh });
              ctx.lineWidth = 3;
              ctx.strokeStyle = isNight ? 'rgba(7, 14, 28, 0.88)' : 'rgba(247, 241, 227, 0.92)';
              ctx.strokeText(s[0], bx, sy);
              ctx.fillStyle = isPickedSt ? '#6ee7b7' : (inSelLine ? '#fef08a' : (isNight ? '#cbd5e1' : '#1e293b'));
              ctx.fillText(s[0], bx, sy);
            }
          }
        }
      }
      ctx.restore();
    }

    _drawTrains(ctx, isNight) {
      ctx.save();
      for (const tr of DATA.trains) {
        const isSel = this.selectedTrain === tr;
        const [hx, hy] = this.project(tr.curLat, tr.curLon);
        if (hx < -50 || hx > this.viewW + 50 || hy < -50 || hy > this.viewH + 50) continue;

        // 複数車両編成の描画（線路上の後方ポイントをサンプル）
        const cars = tr.type === 'ferry' ? 1 : (tr.type === 'kiha' ? 2 : 4);
        const carGapDeg = Math.min(0.11, 5.5 / this.zoom);

        for (let c = cars - 1; c >= 0; c--) {
          const distBack = tr.phase * tr.totalDeg - tr.dir * c * carGapDeg;
          const clamped = Math.max(0, Math.min(tr.totalDeg, distBack));
          const p = this._sampleAlongTrain(tr, clamped);
          const [cx, cy] = this.project(p.lat, p.lon);
          const ang = p.angle + (tr.dir < 0 ? Math.PI : 0);

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(ang);

          if (tr.type === 'ferry') {
            // 連絡船船体シルエット
            ctx.fillStyle = tr.color;
            ctx.strokeStyle = '#0284c7';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(8, 0);
            ctx.lineTo(3, -4);
            ctx.lineTo(-7, -4);
            ctx.lineTo(-7, 4);
            ctx.lineTo(3, 4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else {
            // 先頭車の前照灯ビーム（夜間モードで美しく輝く）
            if (c === 0 && isNight) {
              const grad = ctx.createLinearGradient(2, 0, 18, 0);
              grad.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
              grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.moveTo(3, 0);
              ctx.lineTo(18, -5);
              ctx.lineTo(18, 5);
              ctx.closePath();
              ctx.fill();
            }

            // 車両ボディ
            ctx.fillStyle = tr.color;
            ctx.strokeStyle = isSel ? '#ffffff' : tr.accent;
            ctx.lineWidth = isSel ? 1.8 : 1.1;
            ctx.beginPath();
            ctx.roundRect(-4.5, -2.6, 9, 5.2, 1.5);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        // ヘッドマーク列車名タグ候補を収集（選択・追従中を最優先し、出雲・はやぶさ等の近接列車ラベルが重ならないよう自動オフセット！）
        const isFollow = this.followTrain === tr;
        if (isSel || isFollow) {
          const ringR = 11 + 4 * Math.sin(this.simClock * 6);
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(hx, hy, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (isSel || isFollow || this.zoom >= 82 || tr.type === 'bluetrain') {
          if (!this._trainLblItems) this._trainLblItems = [];
          this._trainLblItems.push({ tr, hx, hy, prio: (isSel || isFollow) ? 1 : 0 });
        }
      }

      if (this._trainLblItems && this._trainLblItems.length > 0) {
        this._trainLblItems.sort((a, b) => b.prio - a.prio);
        const placedTrBoxes = [];
        const trOffsets = [[0, -21], [0, 8], [-34, -36], [34, -36], [0, 24], [-42, 8], [42, 8]];
        for (const item of this._trainLblItems) {
          const { tr, hx, hy, prio } = item;
          const isFocus = prio > 0;
          const shortName = isFocus
            ? `🎥 注目：${tr.name}`
            : tr.name.replace(/ローカル気動車/, 'キハ').replace(/連絡船/, '');
          ctx.font = isFocus ? 'bold 11.5px sans-serif' : 'bold 10.5px sans-serif';
          const tw = ctx.measureText(shortName).width + 10;
          const hBox = isFocus ? 17 : 14;

          let bx = Math.max(4, Math.min(this.viewW - tw - 4, hx - tw * 0.5));
          let by = Math.max(6, Math.min(this.viewH - 54, hy - 21));
          let placed = false;
          for (const [ox, oy] of trOffsets) {
            const cx = Math.max(4, Math.min(this.viewW - tw - 4, hx - tw * 0.5 + ox));
            const cy = Math.max(6, Math.min(this.viewH - 54, hy + oy));
            const hit = placedTrBoxes.some((r) => !(cx + tw + 3 < r.x || cx > r.x + r.w + 3 || cy + hBox + 2 < r.y || cy > r.y + r.h + 2));
            if (!hit) {
              bx = cx;
              by = cy;
              placed = true;
              break;
            }
          }
          if (!placed && !isFocus && this.zoom < 80) continue;
          placedTrBoxes.push({ x: bx, y: by, w: tw, h: hBox });

          const midBx = bx + tw * 0.5;
          const midBy = by + hBox * 0.5;
          if (Math.hypot(midBx - hx, midBy - hy) > 16) {
            ctx.strokeStyle = isFocus ? '#fde047' : tr.accent;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(hx, hy);
            ctx.lineTo(midBx, midBy);
            ctx.stroke();
          }

          ctx.fillStyle = isFocus ? 'rgba(120, 53, 15, 0.95)' : 'rgba(15, 23, 42, 0.86)';
          ctx.strokeStyle = isFocus ? '#fde047' : tr.accent;
          ctx.lineWidth = isFocus ? 1.6 : 1;
          ctx.beginPath();
          ctx.roundRect(bx, by, tw, hBox, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef9c3';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(shortName, midBx, midBy);
          ctx.textAlign = 'start';
        }
        this._trainLblItems.length = 0;
      }
      ctx.restore();
    }

    // ===== 全モード対応：視聴者にも一目でわかる昭和TV番組テロップ実況 ＆ フローティングポップアップ演出 =====
    setLiveTicker(tag, text, themeClass = 'ticker-viewer', tagBg = '#0284c7', holdSec = 4.8) {
      const ticker = document.getElementById('chaseNewsTicker');
      const tagEl = document.getElementById('chaseNewsTag');
      const txtEl = document.getElementById('chaseNewsText');
      if (!ticker || !tagEl || !txtEl) return;
      ticker.classList.remove('ticker-viewer', 'ticker-tour', 'ticker-quest', 'ticker-danger', 'ticker-gold', 'ticker-stealth');
      if (themeClass) ticker.classList.add(themeClass);
      if (tagEl.textContent !== tag) tagEl.textContent = tag;
      tagEl.style.background = tagBg;
      if (txtEl.textContent !== text) txtEl.textContent = text;
      if (holdSec > 0) {
        this._tickerHoldUntil = performance.now() + holdSec * 1000;
      }
    }

    // 発車後、次の通過駅へ進んだ瞬間に定型発車アナウンスを解除して道中の生実況（通過駅・富士山・鉄橋・残り距離等）へ切り替える！
    onPassingStationChanged() {
      if (this._tickerIsRoutine) {
        this._tickerIsRoutine = false;
        this._tickerHoldUntil = 0;
        this._updateAutoLiveTicker();
      }
    }

    spawnPopup(title, sub = '', theme = 'gold', lat = null, lon = null) {
      const hasWinBadge = !!(this.windowView && this.windowView.visible && this.windowView.triggerWindowBadge);
      if (hasWinBadge) {
        this.windowView.triggerWindowBadge(title, sub, theme);
        // スマホで車窓が開いている時は車窓側バッジ1箇所に集約し、下の地図まで二重ポップアップで隠さない
        if (window.innerWidth <= 820) return;
      }

      if (!this.mapPopups) this.mapPopups = [];
      let pLat = lat;
      let pLon = lon;
      if (pLat === null || pLon === null) {
        if (this.appMode !== 'viewer' && this.tour) {
          pLat = this.tour.playerLat;
          pLon = this.tour.playerLon;
        } else if (this.selectedTrain) {
          pLat = this.selectedTrain.curLat;
          pLon = this.selectedTrain.curLon;
        } else {
          pLat = this.camLat;
          pLon = this.camLon;
        }
      }
      // 連続発生時に縦に少しずつずらして重ならないようにする
      const stackOffset = Math.min(3, this.mapPopups.length) * 26;
      this.mapPopups.push({
        title,
        sub,
        theme,
        lat: pLat,
        lon: pLon,
        yOff: stackOffset,
        age: 0,
        dur: 2.35,
      });
      if (this.mapPopups.length > 5) this.mapPopups.shift();
    }

    handleSpectatorEvent(msg, kind = 'info') {
      const m = msg || '';
      const qQuote = (() => {
        const hit = m.match(/『([^』]+)』/);
        return hit ? hit[1] : '';
      })();

      const isRoutineDep = (
        m.includes('発車します') ||
        m.includes('出発します') ||
        m.includes('出発進行') ||
        m.includes('まもなく続きの路線へ') ||
        m.includes('切り替えました') ||
        m.includes('乗車しました') ||
        m.includes('ヒント：') ||
        m.includes('発券！') ||
        m.includes('降り立ちました')
      );

      // 1. モード・イベント内容に応じたTVテロップ装飾決定
      let tag = '📺 旅の実況';
      let cls = this.appMode === 'quest' ? 'ticker-quest' : (this.appMode === 'tour' ? 'ticker-tour' : 'ticker-viewer');
      let bg = '#0284c7';
      let hold = isRoutineDep ? 2.1 : 4.2;

      if (this.appMode === 'chase') {
        if (kind === 'ekiben' || m.includes('警報') || m.includes('通報') || m.includes('追跡開始') || m.includes('検問')) {
          cls = 'ticker-danger'; tag = '🚨 緊急速報'; bg = '#dc2626'; hold = 5.0;
        } else if (kind === 'gold' || m.includes('偽') || m.includes('チェックポイント') || m.includes('出航')) {
          cls = 'ticker-gold'; tag = '📺 戦況速報'; bg = '#d97706'; hold = isRoutineDep ? 2.2 : 4.8;
        } else if (kind === 'complete' || m.includes('隠密') || m.includes('秘境')) {
          cls = 'ticker-stealth'; tag = '🕵️ 隠密作戦'; bg = '#059669'; hold = 4.6;
        } else {
          cls = 'ticker-viewer'; tag = '🧭 逃走実況'; bg = '#0284c7';
        }
      } else if (m.includes('完乗') || m.includes('完全踏破')) {
        cls = 'ticker-gold'; tag = '🎊 完乗速報'; bg = '#059669'; hold = 5.2;
      } else if (m.includes('名物駅弁')) {
        cls = 'ticker-gold'; tag = '🍱 名物駅弁'; bg = '#ea580c'; hold = 4.8;
      } else if (m.includes('そば') || m.includes('うどん') || m.includes('きしめん') || m.includes('冷凍みかん')) {
        cls = 'ticker-quest'; tag = '🍜 駅ホーム'; bg = '#d97706'; hold = 4.2;
      } else if (m.includes('記念硬券') || m.includes('記念スタンプ')) {
        cls = 'ticker-gold'; tag = '🎫 記念収集'; bg = '#7c3aed'; hold = 4.2;
      } else if (m.includes('ショット')) {
        cls = 'ticker-gold'; tag = '📷 車窓撮影'; bg = '#0284c7'; hold = 4.4;
      } else if (this.appMode === 'quest') {
        cls = 'ticker-quest'; tag = '💴 やりくり旅'; bg = '#b45309';
      } else if (this.appMode === 'tour') {
        cls = 'ticker-tour'; tag = '🎫 乗りつぶし'; bg = '#0d9488';
      } else {
        cls = 'ticker-viewer'; tag = '🗺️ 昭和56年解説'; bg = '#0369a1';
      }

      if (this.trainSpeed >= 8) {
        hold = Math.min(hold, isRoutineDep ? 1.1 : 2.3);
      }
      this._tickerIsRoutine = isRoutineDep;
      this.setLiveTicker(tag, m, cls, bg, hold);

      // 2. 視聴者がパッと見て盛り上がる瞬間は地図＆車窓にフローティング・ポップアップを弾けさせる！
      if (m.includes('を完乗！')) {
        const lnName = m.replace(/^💮\s*/, '').split('（')[0];
        this.spawnPopup(`🎊 ${lnName} 完乗!!`, '全区間踏破達成!', 'complete');
      } else if (m.includes('名物駅弁') && (m.includes('購入') || m.includes('入手'))) {
        const yen = (m.match(/¥[0-9,]+/) || [''])[0];
        const sub = yen ? `−${yen} ／ 満足+220pt` : '駅弁コレクション追加!';
        this.spawnPopup(`🍱 ${qQuote || '名物駅弁'}!`, sub, 'ekiben');
      } else if (m.includes('をすすりました')) {
        this.spawnPopup('🍜 ホーム立ち食いそば!', '−¥230 ／ 満足+95pt', 'ekiben');
      } else if (m.includes('記念スタンプを押印')) {
        this.spawnPopup(`💮 ${qQuote || '駅'}スタンプ!`, '無料¥0 ／ 満足+65pt', 'gold');
      } else if (m.includes('冷凍みかん')) {
        this.spawnPopup('🍊 冷凍みかん＆瓶牛乳!', '−¥150 ／ 満足+60pt', 'gold');
      } else if (m.includes('記念硬券') && m.includes('入鋏')) {
        this.spawnPopup(`🎫 硬券『${qQuote || '記念切符'}』`, '入鋏コレクション獲得!', 'gold');
      } else if (m.includes('ショット！')) {
        const pt = (m.match(/\+[0-9]+\s*pt/) || ['+ボーナス'])[0];
        this.spawnPopup('📷 絶景フィルム撮影!', `満足度 ${pt}`, 'gold');
      } else if (m.includes('チェックポイント') && m.includes('突破')) {
        this.spawnPopup(`🚩 ${qQuote || 'CP'}突破!!`, 'チェックポイント達成!', 'gold');
      } else if (m.includes('全チェックポイント回収完了')) {
        this.spawnPopup('🚁 全CPクリア!!', `最終脱出『${qQuote}』へ!`, 'gold');
      } else if (m.includes('秘境シールド発動')) {
        this.spawnPopup('🏔️ 秘境シールド発動!!', '定時エリア通報を無効化!', 'complete');
      } else if (m.includes('盲腸線終点')) {
        this.spawnPopup(`🏔️ 終点『${qQuote}』潜伏!`, '秘境盾 ＋ ボーナス+¥400!', 'complete');
      } else if (m.includes('秘境シールド』獲得')) {
        this.spawnPopup('🏔️ 秘境シールド獲得!', '次回エリア通報をブロック', 'complete');
      } else if (m.includes('連絡船') && m.includes('出航')) {
        this.spawnPopup('⛴️ 連絡船 出航!!', '海上無敵セーフゾーン突入!', 'gold');
      } else if (m.includes('偽電報を発信') || m.includes('偽の目撃電報')) {
        this.spawnPopup('🎭 偽電報おとり発動!', `−¥600 ／ ${qQuote || '別方面'}へ誘導`, 'gold');
      } else if (m.includes('煙幕ダッシュ成功')) {
        this.spawnPopup('⚡ 緊急離脱ダッシュ!!', '−¥1,500 ／ 鬼30分足止め!', 'ekiben');
      }
    }

    // イベント速報がない平時にも「今どのモードで・何に乗って・どこへ向かい・何の景色が見えているか」をリアルタイム番組実況！
    _updateAutoLiveTicker() {
      if (this._tickerHoldUntil && performance.now() < this._tickerHoldUntil) return;
      this._tickerIsRoutine = false;

      const carNameMap = {
        kiha: '🚃キハ40鈍行',
        shonan: '🍊115系湘南色',
        retro: '👑旧客急行',
        limited: '🚄485系L特急',
        bluetrain: '🌙24系ブルトレ',
      };
      const carId = (this.windowView && this.windowView.carriage) || 'kiha';
      const carShort = carNameMap[carId] || '🚃国鉄車両';

      if (this.appMode === 'viewer') {
        const focusTr = this.followTrain || this.selectedTrain;
        if (focusTr) {
          const dispTr = focusTr.name.includes('『') ? focusTr.name : `『${focusTr.name}』`;
          this.setLiveTicker(
            '🚆 名列車解説',
            `昭和56年の名列車 ${dispTr} に注目中｜詳細カードの『🪟車窓に乗る』で乗車できます！`,
            'ticker-gold', '#b45309', 0
          );
        } else if (this.selectedLine) {
          const ln = this.selectedLine;
          this.setLiveTicker(
            '🛤️ 路線解説',
            `『${ln.name}』（${ln.section}・営業キロ ${ln.km.toFixed(1)}km）を選択中｜${ln.note || '1981年10月時点で現役営業していた国鉄路線です'}`,
            'ticker-viewer', '#0284c7', 0
          );
        } else if (this.showLongestTicket) {
          this.setLiveTicker(
            '🎫 最長片道切符',
            '1982年成立・史上最長片道切符ルートを表示中：鹿児島県『枕崎』➔ 北海道『稚内』総延長 13,423.5km の一筆書き！',
            'ticker-gold', '#be185d', 0
          );
        } else if (this.preset === 'sp83') {
          this.setLiveTicker(
            '🔥 特定地交83線',
            '特定地方交通線・全83線（3,153km）を強調表示中：赤＝のちにバス転換された45線 ／ 緑＝三セク鉄道へ転換された38線が全て現役！',
            'ticker-danger', '#e11d48', 0
          );
        } else if (this.preset === 'vanished') {
          this.setLiveTicker(
            '👻 消えた45線',
            'のちにバス転換で姿を消した45路線（1,847km）を点滅表示中：白糠線・羽幌線・日中線・添田線など昭和の記憶を辿れます',
            'ticker-danger', '#be123c', 0
          );
        } else if (this.preset === 'after') {
          this.setLiveTicker(
            '📉 廃止後比較',
            'バス転換45線が消えた後の路線網と比較中：北海道や九州・筑豊炭田から毛細血管のような支線網が消えた変化が一目でわかります',
            'ticker-viewer', '#475569', 0
          );
        } else {
          this.setLiveTicker(
            '🗺️ 昭和56年解説',
            '国鉄史上最長ピーク 21,057km（在来線・連絡船246線＋新幹線2線・5,314駅）＋名列車22本が走行中｜気になる路線・駅・列車をタップして楽しめます',
            'ticker-viewer', '#0369a1', 0
          );
        }
        return;
      }

      const tour = this.tour;
      if (!tour) return;
      const subObj = tour.currentSubStation;
      const curSub = (subObj && subObj.name)
        ? subObj.name
        : (DATA.stations[tour.currentStation] ? DATA.stations[tour.currentStation].label : tour.currentStation);
      const nextSub = (subObj && subObj.nextName) ? subObj.nextName : '';
      const secTxt = nextSub ? `${curSub}➔${nextSub}` : `${curSub}駅`;
      const spotTxt = (this.windowView && this.windowView.visible && this.windowView.lastSpotTag)
        ? `（${this.windowView.lastSpotTag}）`
        : '';
      const isMoving = !!((tour.curLeg || tour.tripQueue.length > 0) && this.trainSpeed > 0);
      const finalLeg = tour.tripQueue.length > 0 ? tour.tripQueue[tour.tripQueue.length - 1] : tour.curLeg;
      const destName = finalLeg
        ? (finalLeg.stopStObj ? finalLeg.stopStObj.name : (DATA.stations[finalLeg.to] ? DATA.stations[finalLeg.to].label : finalLeg.to))
        : '';

      if (this.appMode === 'tour') {
        const st = tour.getStats();
        const pctStr = typeof st.pct === 'number' ? st.pct.toFixed(1) : st.pct;
        if (isMoving) {
          this.setLiveTicker(
            '🎫 旅番組実況',
            `${carShort}で『${secTxt}』走行中${spotTxt} ➔ 🎯${destName}方面｜完乗 ${st.compLines}/${st.totalLines}線(${pctStr}%)・駅弁${tour.gotEkiben.size}/26`,
            'ticker-tour', '#0d9488', 0
          );
        } else {
          this.setLiveTicker(
            '🎫 旅番組実況',
            `現在『${curSub}駅』ホームに停車中｜車窓下の乗換バー・地図タップ・『🎲近くの未乗路線へ出発』で全国2万キロ踏破へ！（完乗 ${st.compLines}/${st.totalLines}線）`,
            'ticker-tour', '#0f766e', 0
          );
        }
        return;
      }

      if (this.appMode === 'quest' && this.quest) {
        const q = this.quest;
        const remKm = Math.max(0, Math.round(Math.hypot((q.goalLat - tour.playerLat) * 111, (q.goalLon - tour.playerLon) * 89) * 1.18));
        const cRate = q.getCarriageRate();
        const costInfo = cRate.surchargePerKm > 0 ? `+¥${cRate.surchargePerKm}/km` : '追加¥0';
        if (isMoving) {
          this.setLiveTicker(
            '💴 やりくり実況',
            `${carShort}(${costInfo})で『${secTxt}』走行中${spotTxt} ➔ 🏁${q.goalName}まで残${remKm}km｜残¥${q.money.toLocaleString()}・${Math.round(q.satisfaction)}pt`,
            'ticker-quest', '#b45309', 0
          );
        } else {
          this.setLiveTicker(
            '💴 やりくり実況',
            `『${curSub}駅』でルート検討中（🏁目的『${q.goalName}駅』まで残${remKm}km）｜所持金 ¥${q.money.toLocaleString()}・🍱駅弁や🍜駅そばで満足度UP！`,
            'ticker-quest', '#92400e', 0
          );
        }
        return;
      }

      if (this.appMode === 'chase' && this.chase && this.chase.active && !this.chase.finished) {
        const c = this.chase;
        const distInfo = c.huntersReleased ? `鬼最接近 ${c.dangerDistKm}km` : `鬼出動まで待機中`;
        if (c.isOnFerrySeaNow()) {
          this.setLiveTicker(
            '⛴️ 海上セーフ',
            `国鉄連絡船で『${destName}港』へ海峡航行中（海上無敵ゾーン・確保なし）｜${distInfo}・資金 ¥${c.money.toLocaleString()}`,
            'ticker-gold', '#0284c7', 0
          );
        } else if (isMoving) {
          const sp = c.isSpottedNow();
          this.setLiveTicker(
            sp ? '📡 特急位置バレ' : '🕵️ 隠密逃走中',
            `${carShort}で『${curSub}』付近 ➔ 『${destName}』方面へ${sp ? '爆走中（鬼に位置通報中！）' : '隠密移動中（位置秘匿）'}｜${distInfo}・資金 ¥${c.money.toLocaleString()}`,
            sp ? 'ticker-danger' : 'ticker-stealth',
            sp ? '#dc2626' : '#059669',
            0
          );
        } else {
          this.setLiveTicker(
            '⏸ 分岐選択中',
            `『${curSub}駅』ホームで逃走ルート選択中！上の『🚉のりかえ(¥0)』または地図の駅タップで次の路線へ発車｜${distInfo}`,
            'ticker-viewer', '#0284c7', 0
          );
        }
      }
    }

    _drawMapPopups(ctx) {
      if (!this.mapPopups || this.mapPopups.length === 0) return;
      ctx.save();
      for (const p of this.mapPopups) {
        const u = p.age / p.dur;
        const alpha = u < 0.10 ? (u / 0.10) : (u > 0.72 ? Math.max(0, (1 - u) / 0.28) : 1);
        const rise = Math.pow(u, 0.75) * 38 + p.yOff;
        const popScale = u < 0.12 ? (0.78 + (u / 0.12) * 0.28) : (u < 0.22 ? (1.06 - ((u - 0.12) / 0.10) * 0.06) : 1.0);

        let [sx, sy] = this.project(p.lat, p.lon);
        // 画面外なら画面中央上寄りにクランプして視聴者が必ず見られるようにする
        sx = Math.max(84, Math.min(this.viewW - 84, sx));
        sy = Math.max(58, Math.min(this.viewH - 36, sy - 38 - rise));

        ctx.save();
        ctx.globalAlpha = alpha * 0.97;
        ctx.translate(sx, sy);
        ctx.scale(popScale, popScale);

        ctx.font = 'bold 12px sans-serif';
        const w1 = ctx.measureText(p.title).width;
        ctx.font = 'bold 10px sans-serif';
        const w2 = p.sub ? ctx.measureText(p.sub).width : 0;
        const bw = Math.max(w1, w2) + 20;
        const bh = p.sub ? 34 : 22;

        const bg = p.theme === 'ekiben'
          ? 'rgba(154, 52, 18, 0.96)'
          : (p.theme === 'complete' ? 'rgba(6, 95, 70, 0.96)' : 'rgba(113, 63, 18, 0.96)');
        const bd = p.theme === 'complete' ? '#6ee7b7' : '#fde047';

        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = bg;
        ctx.strokeStyle = bd;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 8);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(p.title, 0, p.sub ? -6.5 : 0);
        if (p.sub) {
          ctx.font = 'bold 10px sans-serif';
          ctx.fillStyle = '#fef08a';
          ctx.fillText(p.sub, 0, 8.5);
        }
        ctx.restore();
      }
      ctx.restore();
    }
  }

  const boot = () => {
    const app = new Jnr1981Viewer();
    window.jnrApp = app;
    app.init();
  };
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
