// 1981年（昭和56年10月1日）v4 体験深化エンジン：
// ① 24時間・時間依存 乗換検索（最速／急行バランス／鈍行節約¥0）
// ② 1981年国鉄 運賃・特急/急行/寝台料金・C案ご当地駅弁19選＆ホーム売店・駅スタンプ台帳
// ③ 24時間実列車「時刻表トリック鬼ごっこ」（鬼も6,436本の実在ダイヤ列車に乗って追跡！）
(function () {
  'use strict';

  function canonEdge(a, b) { return a <= b ? `${a}|${b}` : `${b}|${a}`; }
  function fmtMin(m) {
    const t = ((Math.floor(m) % 1440) + 1440) % 1440;
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  }

  // 本物の運賃表：JTB『時刻表復刻版』1980年10月号 p.381「鉄道普通旅客運賃表（営業キロ別）」（1980年10月時点の普通・おとな片道）
  // [営業キロの上限, 運賃円]。1キロ未満は切り上げ。3,000kmを超える分は表の続きと同じく40kmごとに200円を足す
  const REAL_FARE_1980 = [[3,100],[10,120],[15,150],[20,210],[25,270],[30,320],[35,380],[40,440],[45,490],[50,550],[60,630],[70,740],[80,860],[90,970],[100,1080],[120,1200],[140,1500],[160,1700],[180,1900],[200,2200],[220,2400],[240,2600],[260,2800],[280,3100],[300,3300],[320,3500],[340,3700],[360,3900],[380,4000],[400,4200],[420,4400],[440,4600],[460,4800],[480,4900],[500,5100],[520,5300],[540,5500],[560,5700],[580,5800],[600,6000],[640,6200],[680,6400],[720,6600],[760,6800],[800,7000],[840,7200],[880,7400],[920,7600],[960,7800],[1000,8000],[1040,8200],[1080,8400],[1120,8600],[1160,8800],[1200,9000],[1240,9200],[1280,9400],[1320,9600],[1360,9800],[1400,10000],[1440,10200],[1480,10400],[1520,10600],[1560,10800],[1600,11000],[1640,11200],[1680,11400],[1720,11600],[1760,11800],[1800,12000],[1840,12200],[1880,12400],[1920,12600],[1960,12800],[2000,13000],[2040,13100],[2080,13300],[2120,13500],[2160,13700],[2200,13900],[2240,14100],[2280,14300],[2320,14500],[2360,14700],[2400,14900],[2440,15100],[2480,15300],[2520,15500],[2560,15700],[2600,15900],[2640,16100],[2680,16300],[2720,16500],[2760,16700],[2800,16900],[2840,17100],[2880,17300],[2920,17500],[2960,17700],[3000,17900]];
  // 連絡船普通旅客運賃表（同じページ）。ホーバークラフトは表にないので営業キロで計算
  const FERRY_FARE_1980 = { '青函': 1300, '宇高': 340, '仁堀': 860, '宮島': 120 };
  function calcBaseFare1981(km) {
    if (km <= 0) return 0;
    const k = Math.ceil(km - 1e-9);
    for (const [max, yen] of REAL_FARE_1980) if (k <= max) return yen;
    return 17900 + Math.ceil((k - 3000) / 40) * 200;
  }
  function ferryFare1980(tr) {
    if (!tr || tr.type !== 'ferry') return null;
    const s = `${tr.no || ''}${tr.name || ''}`;
    if (/ホーバー/.test(s)) return FERRY_FARE_1980['宇高'];
    for (const k of Object.keys(FERRY_FARE_1980)) if (s.includes(k)) return FERRY_FARE_1980[k];
    return null;
  }

  // 本物の料金表：JTB『時刻表復刻版』1980年10月号 p.382〜387（新幹線各駅間・主要駅間の運賃・特急料金早見表、グリーン料金・寝台料金）
  // 特急料金は指定席の額（表の下段）。[営業キロの上限, 円]
  const LTD_FEE_1980 = [[100, 1200], [200, 1600], [400, 2000], [600, 2400], [800, 2800], [Infinity, 3200]];
  const SHINKANSEN_FEE_1980 = [[100, 1600], [200, 1900], [300, 2500], [400, 3100], [500, 3700], [600, 4200], [700, 4700], [800, 5200], [900, 5700], [1000, 6200], [1100, 6600], [Infinity, 7000]];
  const EXP_FEE_1980 = [[100, 500], [200, 700], [Infinity, 900]];
  // 自由席特急料金（p.392）。九州内相互の自由席は別の表（50kmまで600円…）
  const LTD_FREE_FEE_1980 = [[100, 1000], [200, 1400], [400, 1800], [600, 2200], [800, 2600], [Infinity, 3000]];
  const LTD_FREE_FEE_KYUSHU_1980 = [[50, 600], [100, 700], [200, 1100], [400, 1500], [Infinity, 1900]];
  // 宇高連絡船のホーバークラフトは運賃340円（p.381）＋急行料金1,000円（p.393）
  const HOVER_EXP_FEE_1980 = 1000;
  const GREEN_FEE_1980 = [[100, 1000], [200, 2000], [400, 3000], [600, 4000], [800, 5000], [Infinity, 6000]];
  // 寝台料金（1段分）。A寝台 上段7,000・下段8,000・個室10,000、B寝台 客車三段式3,500・電車三段式4,000（下段4,500）・客車二段式4,500
  const SLEEPER_FEE_1980 = { A_upper: 7000, A_lower: 8000, A_room: 10000, B_3tier: 3500, B_emu: 4000, B_emu_lower: 4500, B_2tier: 4500 };
  const band = (tbl, km) => { for (const [max, yen] of tbl) if (km <= max) return yen; return tbl[tbl.length - 1][1]; };
  function calcSurcharge1981(type, km) {
    if (km <= 0 || type === 'local' || type === 'rapid' || type === 'mixed' || type === 'ferry') return 0;
    if (type === 'exp') {
      // 急行料金（時刻表 1980年10月号 p.393）：100kmまで500円・200kmまで700円・201km以上900円
      // （北海道・四国・九州内の自由席50kmまでの400円の割引は、地域を判定していないので入れていない）
      return band(EXP_FEE_1980, Math.ceil(km - 1e-9));
    }
    const k = Math.ceil(km - 1e-9);
    if (type === 'ltd') return band(LTD_FEE_1980, k);
    if (type === 'shinkansen') return band(SHINKANSEN_FEE_1980, k);
    // 寝台特急：特急料金＋B寝台（客車二段式、1980年の寝台特急の主力の24系25形）
    if (type === 'bluetrain') return band(LTD_FEE_1980, k) + SLEEPER_FEE_1980.B_2tier;
    return 0;
  }
  // きっぷの有効日数（時刻表 1980年10月号 p.391）。100kmまでは当日限り、101km以上は200kmまで2日、以後200kmごとに1日（1,800kmまで10日、それ以上も200kmごと）。
  // 東京・大阪・福岡の近郊区間内は距離にかかわらず当日限り（近郊区間の判定はしていない）
  function ticketValidDays1980(km) {
    const k = Math.ceil(km - 1e-9);
    if (k <= 100) return 1;
    return 2 + Math.max(0, Math.ceil((k - 200) / 200));
  }
  // こどもの運賃・特急料金・急行料金はおとなの半額で5円の端数は切り捨て（グリーン・寝台・指定席料金は同額）
  function childFare1980(yen) { return Math.floor(yen / 2 / 10) * 10; }
  // 寝台特急ごとのB寝台の形式（時刻表 1980年10月号 p.415「指定席・寝台の席番ご案内」）
  const SLEEPER_KIND_1980 = [
    { kind: 'B_2tier', label: 'B寝台（客車二段式）', re: /はやぶさ|富士|あさかぜ|瀬戸|あかつき|つるぎ|出雲(1|4)号|彗星(2|3)号|明星(1|3|4|6)号|日本海(1|4)号|ゆうづる(2|6|11|13)号/ },
    { kind: 'B_emu', label: 'B寝台（電車三段式）', re: /なは|金星|はくつる|明星(2|5)号|彗星(1|4)号|ゆうづる(1|3|5|10|12|14)号/ },
    { kind: 'B_3tier', label: 'B寝台（客車三段式）', re: /さくら|みずほ|紀伊|北星|北陸|あけぼの|出雲(2|3)号|日本海(2|3)号|ゆうづる(4|7|8|9)号/ },
  ];
  function sleeperKind1980(tr) {
    const s = `${tr && tr.name || ''}`;
    return SLEEPER_KIND_1980.find((k) => k.re.test(s)) || SLEEPER_KIND_1980[0];
  }
  // 寝台料金の差（calcSurcharge1981 は二段式4,500円で計算しているので、三段式なら差額を足す）。電車三段式は上・中段4,000円
  function sleeperAdjust1980(tr) {
    if (!tr || tr.type !== 'bluetrain') return 0;
    return SLEEPER_FEE_1980[sleeperKind1980(tr).kind] - SLEEPER_FEE_1980.B_2tier;
  }
  // 列車の編成（時刻表 1980年10月号 p.416〜419「列車の編成ご案内」）。号車1から順に。
  // J=普通車自由席 S=普通車指定席 G=グリーン車 D=食堂車 B=ビュフェ A=A寝台 R=A寝台個室 2=B寝台客車二段式 E=B寝台電車三段式 3=B寝台客車三段式（電源車・荷物車は号車番号がないので省く）
  const FORMATION_1980 = [
    { re: /ひかり/, cars: 'JJJJJSSDBSSGGSSS' },
    { re: /こだま/, cars: 'JJJJJJJJBJJGSSSS' },
    { re: /さくら|みずほ|出雲[23]号|紀伊/, cars: '3A333D33333333' },
    { re: /はやぶさ|富士|あさかぜ[14]号/, cars: 'R222222D22222' },
    { re: /あさかぜ[23]号|瀬戸|あかつき/, cars: '2222222222222' },
    { re: /出雲[14]号/, cars: 'R222222D222' },
    { re: /銀河/, cars: 'A3333333333' },
    { re: /金星|なは|明星[25]号|彗星[14]号/, cars: 'EEEEGDEEEEEE' },
    { re: /明星[16]号|彗星[23]号/, cars: '222222222222' },
    { re: /明星[34]号/, cars: '2222222222' },
    { re: /あまぎ/, cars: 'SSSGGSSJJJ' },
    { re: /伊豆/, cars: 'SSSGGSSJJJJJSSS' },
    { re: /有明(3|9|32|36)号/, cars: 'SSSSGDJJJJJJ' },
    { re: /有明/, cars: 'SSSGJJJJJ' },
    { re: /にちりん(3|7|24|34)号/, cars: 'SSSSGDJJJJJJ' },
    { re: /にちりん/, cars: 'SSSGJJJJJ' },
    { re: /かもめ|みどり/, cars: 'SSSGJJJJJJSG' },
    { re: /かいもん/, cars: 'JJJJS33' },
    { re: /日南[34]号/, cars: 'JJJJJ33' },
    { re: /日南|ゆのか/, cars: 'JJSGJJ' },
    { re: /出島|弓張/, cars: 'JJGSJJJJJJGJ' },
    { re: /まつかぜ[14]号/, cars: 'SGDSSJJJGSSSS' },
    { re: /まつかぜ/, cars: 'SGSSJJ' },
    { re: /やくも(1|12)号/, cars: 'JJJGDSSS' },
    { re: /やくも/, cars: 'JJJGDSSSSSS' },
    { re: /はまかぜ/, cars: 'SGSSJJ' },
    { re: /あさしお/, cars: 'SGSSSSJJJ' },
    { re: /おき[25]号/, cars: 'JJJSSS' },
    { re: /おき/, cars: 'JJJGSS' },
    { re: /だいせん[56]号/, cars: 'SSS333333', note: '①〜⑧号車は米子〜大社間 自由席' },
    { re: /だいせん/, cars: 'JJJGSSJJJJJ' },
    { re: /白兎|大社/, cars: 'SGJJJJJJ' },
    { re: /さんべ/, cars: 'JJJS333' },
    { re: /しおかぜ[38]号/, cars: 'SGSJJJ' },
    { re: /しおかぜ/, cars: 'SGSSJJJ' },
    { re: /南風/, cars: 'SGSJJJ' },
    { re: /くろしお/, cars: 'SSSGSSJJJ' },
    { re: /南紀/, cars: 'SGSSJJ' },
    { re: /紀州[16]号/, cars: 'SGSJJJ' },
    { re: /白鳥/, cars: 'JJJSSGDSSSSS' },
    { re: /日本海[14]号/, cars: '22222222222' },
    { re: /日本海[23]号/, cars: '3333333333' },
    { re: /雷鳥(9|11|19|31|6|18|26|30)号/, cars: 'SSSSGDSSSJJJ' },
    { re: /雷鳥/, cars: 'SSSGGDSSSJJJ' },
    { re: /つるぎ/, cars: '22222222222' },
    { re: /加越/, cars: 'SSSGJJJ' },
    { re: /北越/, cars: 'SSSGGDSSSJJJ' },
    { re: /きたぐに/, cars: 'JJJJJS33A33' },
    { re: /立山/, cars: 'SSSGJJJJJJ' },
    // p.420〜424（北陸・高山・中央・房総・上越・信越・東北・常磐・奥羽）
    { re: /ゆのくに/, cars: 'SSSGJJJJJJ' },
    { re: /くずりゅう/, cars: 'SJJJJJ' },
    { re: /しらさぎ/, cars: 'SSSGGDSSSJJJ' },
    { re: /北アルプス/, cars: 'SSJJJS' },
    { re: /ひだ/, cars: 'SGSSJJJ' },
    { re: /たかやま/, cars: 'SGSJJJ' },
    { re: /のりくら[76]号/, cars: 'JJJJJJGS' },
    { re: /のりくら[354]号/, cars: 'SGSJJJJJ' },
    { re: /しなの/, cars: 'JJJSSGSSS' },
    { re: /赤倉/, cars: 'SSGGJJJJJJ' },
    { re: /つがいけ|きそ[3524]号/, cars: 'SSGJJJJJ' },
    { re: /ちくま[16]号/, cars: 'JJJSSSSSSS' },
    { re: /ちくま[32]号/, cars: 'SSSSSSSS' },
    { re: /ちくま[54]号/, cars: 'JJJSSSS333' },
    { re: /あずさ(1|5|11|13|15|6|8|10|18|20)号/, cars: 'JJJSSGGSSSSS' },
    { re: /あずさ/, cars: 'JJJSSSSGS' },
    { re: /アルプス(15|18)号/, cars: 'SSGGJJJJ' },
    { re: /アルプス|こまがね/, cars: 'SSGGJJJJJJJJ' },
    { re: /わかしお|さざなみ|しおさい|あやめ/, cars: 'SGSSJJJJJ' },
    { re: /ときわ[76]号|奥久慈/, cars: 'JJJJJSGJJJJJ' },
    { re: /ときわ|もりおか/, cars: 'SGJJJJJJGJJ' },
    { re: /とき(?!わ)/, cars: 'SSSSSGGSSJJJ', note: '12号車は禁煙車（1981年10月改正から）' },
    { re: /はくたか/, cars: 'SSSSSGGSSJJJ' },
    { re: /いなほ|ひばり|やまびこ|つばさ|やまばと/, cars: 'SSSSSGDSSJJJ' },
    { re: /北陸|北星/, cars: '3A3333333333' },
    { re: /天の川/, cars: 'AA33333333' },
    { re: /鳥海/, cars: '33AGJJJJJJ' },
    { re: /能登/, cars: 'A33333GSSJJJ' },
    { re: /佐渡|よねやま/, cars: 'SSSGGJJJJJJJ' },
    { re: /ゆけむり(7|10)号|軽井沢/, cars: 'JJJJSGSJJJJJGS' },
    { re: /ゆけむり|草津/, cars: 'JJJJSGSJJJJSGS' },
    { re: /あさま|白山/, cars: 'JJJSSGGSSSSS' },
    { re: /そよかぜ/, cars: 'SSSSSGGSSSSS' },
    { re: /越前/, cars: 'A33GJJJJJ' },
    { re: /妙高(9|10)号/, cars: '3A3JJJJJ' },
    { re: /妙高[34]号|志賀|信州(3|10)号/, cars: 'SSGGJJJJJJS' },
    { re: /妙高|信州/, cars: 'SSGGJJJJJJJ' },
    { re: /はつかり(1|5|7|4|6|12)号|みちのく/, cars: 'SSSSSGDSSSJJJ' },
    { re: /はつかり/, cars: 'SSSSSGDSSJJJ' },
    { re: /あいづ/, cars: 'GSSSSSJJJ' },
    { re: /はくつる|ゆうづる(1|3|5|10|12|14)号/, cars: 'EEEEEGDEEEEEE' },
    { re: /ゆうづる[78]号/, cars: '3333333333' },
    { re: /ゆうづる[94]号/, cars: '3A3333333333' },
    { re: /ゆうづる(11|13|2|6)号/, cars: '22222222222' },
    { re: /新星/, cars: 'A3333333' },
    { re: /八甲田/, cars: 'SJJJJJJJJ' },
    { re: /いわて|まつしま|ばんだい|あづま/, cars: 'JJSGJJJJSGJJ' },
    { re: /いいで|ざおう[14]号/, cars: 'SJJJGJJJJJJS' },
    { re: /ひたち(1|5|7|11|17|21|2|4|10|14|18|20)号/, cars: 'SSSSSGDJJJJJ' },
    { re: /ひたち/, cars: 'GSSSSSJJJ' },
    { re: /十和田[16]号/, cars: 'SSSSJJJJJJJJ' },
    { re: /十和田[34]号/, cars: 'SSS3A333333' },
    { re: /十和田[52]号/, cars: 'SSJJJJJJJJ' },
    { re: /あけぼの/, cars: 'AA333333333' },
    { re: /津軽[14]号/, cars: '--3ASJJJJJJ' },
    { re: /津軽[32]号/, cars: '333ASJJJJJJ' },
    { re: /おが[12]号/, cars: 'JJJSGJJJJ' },
    // p.425（奥羽・北海道）
    { re: /おが[34]号/, cars: 'SSSJJJJJJJ' },
    { re: /出羽/, cars: 'SJJJGJJJJJJJ' },
    { re: /北斗[16]号|オホーツク/, cars: 'JJSSDGS' },
    { re: /おおぞら|北海|おおとり|北斗/, cars: 'JJSSDGSSSS' },
    { re: /ライラック/, cars: 'JSJJJJ' },
    { re: /宗谷/, cars: 'SGSJJJJJ' },
    { re: /ニセコ/, cars: 'JJJSSGS' },
    { re: /夜行急行「まりも」/, cars: 'JSGA333333', note: '1980年の狩勝7・8号の編成（推定）' },
    { re: /まりも/, cars: 'SGJJJJJ', note: '1980年の狩勝の編成（推定）' },
    { re: /狩勝[78]号/, cars: 'JSGA333333' },
    { re: /狩勝/, cars: 'SGJJJJJ' },
    { re: /大雪[78]号/, cars: '333GSJJJ' },
    { re: /大雪|紋別|はぼろ/, cars: 'SJ-JJ-JGSSJJJ' },
    { re: /利尻/, cars: '333GSJJ' },
  ];
  const CAR_LABEL_1980 = { J: '自', S: '指', G: 'グ', D: '食', B: 'ビ', A: 'A', R: '個', 2: '寝', E: '寝', 3: '寝' };
  function formation1980(tr) {
    const s = `${tr && tr.name || ''}`;
    const f = s && FORMATION_1980.find((x) => x.re.test(s));
    return f ? f.cars : null;
  }
  function formationText1980(tr, mark) {
    const c = formation1980(tr); if (!c) return '';
    const t = [...c].map((x, i) => (x === '-' ? '' : `${i + 1 === mark ? '▶' : ''}${i + 1}${CAR_LABEL_1980[x]}`)).filter(Boolean).join(' ');
    const f = FORMATION_1980.find((x) => x.re.test(`${tr && tr.name || ''}`));
    return f && f.note ? `${t}（${f.note}）` : t;
  }
  // 指定席・寝台の席番（p.415の座席配置図、p.416〜419の編成にならう）。きっぷに書く「○号車 ○番○席」
  function seatAssign1980(tr, rnd = Math.random) {
    const r = (n) => 1 + Math.floor(rnd() * n), pick = (a) => a[Math.floor(rnd() * a.length)];
    if (!tr || !/^(shinkansen|ltd|exp|bluetrain)$/.test(tr.type)) return null;
    const cars = formation1980(tr);
    const carsOf = (re, dflt) => { const a = cars ? [...cars].map((x, i) => (re.test(x) ? i + 1 : 0)).filter(Boolean) : []; return a.length ? a : dflt; };
    if (tr.type === 'bluetrain') {
      const c = pick(carsOf(/[23E]/, [3, 4, 5, 6, 7, 8, 9, 10])), code = cars ? cars[c - 1] : null;
      const k = code === '2' ? SLEEPER_KIND_1980[0] : code === 'E' ? SLEEPER_KIND_1980[1] : code === '3' ? SLEEPER_KIND_1980[2] : sleeperKind1980(tr);
      return { car: c, text: k.kind === 'B_2tier' ? `${c}号車 ${r(17)}番 ${pick(['上段', '下段'])}　${k.label}` : `${c}号車 ${r(16)}番 ${pick(['上段', '中段', '下段'])}　${k.label}` };
    }
    const sCars = carsOf(/S/, []);
    if (!sCars.length && cars) { const c = pick(carsOf(/J/, [1])); return { car: c, text: `${c}号車 自由席` }; }
    const c = pick(sCars.length ? sCars : tr.type === 'shinkansen' ? [6, 7, 10, 11, 13, 14, 15, 16] : [1, 2, 3]);
    if (tr.type === 'shinkansen') return { car: c, text: `${c}号車 ${r(20)}番${pick(['A', 'B', 'C', 'D', 'E'])}席` };
    return { car: c, text: `${c}号車 ${r(18)}番${pick(['A', 'B', 'C', 'D'])}席${tr.type === 'exp' ? '（指定席）' : ''}` };
  }
  function seatNumber1980(tr, rnd) { const a = seatAssign1980(tr, rnd); return a ? a.text : null; }
  function hoverFee1980(tr) { return (tr && tr.type === 'ferry' && /ホーバー/.test(`${tr.no || ''}${tr.name || ''}`) ? HOVER_EXP_FEE_1980 : 0) + sleeperAdjust1980(tr); }
  function calcGreenFee1980(km) { return km > 0 ? band(GREEN_FEE_1980, Math.ceil(km - 1e-9)) : 0; }


  const C_AREA_EKIBEN = {
    '新横浜':      { id: 'v11eb_shinyoko', name: '崎陽軒・新幹線シウマイ弁当',   price: 550, icon: '🥟', desc: '新幹線ホーム売店の人気No.1！冷めても旨い伝統のシウマイ弁当。' },
    '三島':        { id: 'v11eb_mishima',  name: '桃中軒・港あじ鮨',             price: 600, icon: '🍣', desc: '伊豆・駿河湾の新鮮な真鯵と本わさびが香る三島駅の名物寿し。' },
    '岐阜羽島':    { id: 'v11eb_hashima',  name: '長良川名物・鮎ずし',           price: 600, icon: '🐟', desc: '清流長良川の若鮎を姿寿司に仕立てた岐阜羽島駅の隠れた逸品。' },
    '新大阪':      { id: 'v11eb_shinosk',  name: '水了軒・八角弁当',             price: 700, icon: '🍱', desc: '昭和50年誕生！八角形の折箱に関西風の上品な煮物を詰めた新大阪の看板駅弁。' },
    '新神戸':      { id: 'v11eb_shinkobe', name: '淡路屋・神戸名物肉めし',       price: 650, icon: '🥩', desc: '六甲トンネルの合間に味わう甘辛牛すじ・牛肉煮込みの神戸駅弁。' },
    '西明石':      { id: 'v11eb_nishiak',  name: '淡路屋・明石穴子寿し',         price: 600, icon: '🍱', desc: '明石海峡の焼き穴子を贅沢に敷き詰めた新幹線乗換駅の名物。' },
    '新岩国':      { id: 'v11eb_shiniwk',  name: '錦帯橋名物・岩国寿司',         price: 550, icon: '🍣', desc: '蓮根や錦糸卵を何層にも押し固めた城下町岩国の伝統押し寿司。' },
    '東京':        { id: 'v4eb_tokyo',     name: '日本食堂・特製幕の内弁当',     price: 600, icon: '🍱', desc: '東京駅ホーム売店の定番！経木の折箱に焼き魚と玉子焼き。' },
    '横浜':        { id: 'v4eb_yokohama',  name: '崎陽軒・シウマイ弁当',         price: 550, icon: '🥟', desc: '横浜駅名物！冷めても旨い俵ごはん＆あんず入り。' },
    '大船':        { id: 'v4eb_ofuna',     name: '大船軒・鯵の押寿し',           price: 600, icon: '🍣', desc: '大正2年誕生、相模湾の小鯵を使った伝統の押し寿司。' },
    '小田原':      { id: 'v4eb_odawara',   name: '東華軒・鯛めし',               price: 550, icon: '🐟', desc: '箱根越えの前に買い求める甘い鯛おぼろの名物駅弁。' },
    '沼津':        { id: 'v4eb_numazu',    name: '桃中軒・港あじ鮨',             price: 600, icon: '🍣', desc: '駿河湾の鯵と伊豆わさびが香る沼津ホームの逸品。' },
    '静岡':        { id: 'v4eb_shizuoka',  name: '東海軒・元祖鯛めし',           price: 550, icon: '🍱', desc: '明治30年から愛される静岡駅ホームのロングセラー！' },
    '浜松':        { id: 'v4eb_hamamatsu', name: '自笑亭・浜名湖うなぎ弁当',     price: 750, icon: '🍱', desc: '浜松停車中に手に入れたい香ばしい蒲焼きうなぎ飯。' },
    '豊橋':        { id: 'v4eb_toyohashi', name: '壺屋・稲荷寿し',               price: 450, icon: '🦊', desc: '飯田線乗換の前に買いたい甘辛油揚げの伝統いなり。' },
    '名古屋':      { id: 'v4eb_nagoya',    name: '松浦商店・名古屋コーチン弁当', price: 650, icon: '🍗', desc: '中京の要衝・名古屋駅で味わう鶏照り焼き幕の内。' },
    '岐阜':        { id: 'v4eb_gifu',      name: '長良川・鵜飼鮎ずし',           price: 650, icon: '🐟', desc: '高山本線乗換の岐阜駅名物、清流長良川の姿寿司。' },
    '米原':        { id: 'v4eb_maibara',   name: '井筒屋・湖北のおはなし',       price: 650, icon: '🍙', desc: '東海道と北陸の分岐点・米原駅の竹籠おこわ弁当。' },
    '京都':        { id: 'v4eb_kyoto',     name: '萩の家・都の竹籠幕の内',       price: 700, icon: '🎋', desc: '古都の風情あふれる出汁巻きと炊き合わせの京弁当。' },
    '大阪':        { id: 'v4eb_osaka',     name: '水了軒・八角弁当',             price: 650, icon: '🍱', desc: '関西出汁の旨味が詰まった大阪駅ホームの名作折詰。' },
    '甲府':        { id: 'v4eb_kofu',      name: '丸政・元気甲斐（そば＆釜飯）', price: 700, icon: '⛰️', desc: '中央線・身延線の要衝、甲州名物が詰まった贅沢弁。' },
    '小淵沢':      { id: 'v4eb_kobuchi',   name: '丸政・高原野菜とカツの弁当',   price: 600, icon: '🥗', desc: '昭和45年誕生！シャキシャキ高原野菜が話題の名作！' },
    '松本':        { id: 'v4eb_matsumoto', name: 'イイダヤ・山賊焼＆信州飯',     price: 600, icon: '⛰️', desc: 'アルプスの玄関口・松本駅ホームのボリューム名物。' },
    '高山':        { id: 'v4eb_takayama',  name: '金亀館・飛騨牛しぐれ寿し',     price: 700, icon: '🥩', desc: '飛騨高山の山里の味を笹の香りとともに楽しむ駅弁。' },
    '松阪':        { id: 'v4eb_matsusaka', name: 'あら竹・元祖特撰牛肉弁当',     price: 750, icon: '🥩', desc: '明治28年創業の貫禄！紀勢本線・松阪駅の横綱駅弁。' },
    '紀伊勝浦': { id: 'v4eb_katsuura', name: '勝浦港・めはり寿司と鮪弁当', price: 600, icon: '🍙', desc: '特急南紀・くろしお乗継の楽しみ、高菜包みめはり！' },
    '青森': { id: 'v5eb_aomori', name: '青森駅・陸奥湾ほたて釜めし', price: 650, icon: '🦪', desc: '青函連絡船乗船前に買い求める陸奥湾産ホタテの炊き込み飯！' },
    '函館': { id: 'v5eb_hakodate', name: 'みかど・海峡にしんみがき弁当', price: 600, icon: '🐟', desc: '青函桟橋から特急北斗・おおぞらへ乗り継ぐ旅人の定番！' },
    '森': { id: 'v5eb_mori', name: '阿部商店・元祖いかめし', price: 450, icon: '🦑', desc: '函館本線・森駅名物！秘伝の甘辛ダレで炊いた北海道駅弁の横綱！' },
    '長万部': { id: 'v5eb_oshamanbe', name: 'かなや・かにめし', price: 650, icon: '🦀', desc: '噴火湾の毛ガニほぐし身を炒り煮にした長万部名物！' },
    '札幌': { id: 'v5eb_sapporo', name: '札幌駅立売・石狩鮭めし', price: 600, icon: '🍣', desc: '大正12年発売！イクラと紅鮭をたっぷり敷き詰めた札幌の看板弁当。' },
    '旭川': { id: 'v5eb_asahikawa', name: '旭川駅立売・蝦夷わっぱ', price: 650, icon: '🍱', desc: '宗谷・石北・富良野への分岐駅・旭川で味わう道北の海の幸わっぱ。' },
    '帯広': { id: 'v5eb_obihiro', name: '帯広駅・十勝名物ぶた丼弁当', price: 600, icon: '🍖', desc: '石勝線おおぞら＆広尾線乗換の楽しみ、炭火香る甘辛十勝豚丼！' },
    '釧路': { id: 'v5eb_kushiro', name: '引田屋・いわしほっかぶり寿司', price: 600, icon: '🍣', desc: '酢締めイワシに薄切り大根を乗せた道東・釧路の名物押し寿司。' },
    '厚床': { id: 'v5eb_attoko', name: '根室海峡・ほたて弁当', price: 650, icon: '🦪', desc: '花咲線と特定地交・標津線が交わる厚床駅の大粒ホタテ弁当。' },
    '稚内': { id: 'v5eb_wakkanai', name: '最北端うにめし', price: 750, icon: '🦔', desc: '宗谷・天北線走破の祝杯！利尻・礼文の磯香る日本最北端駅弁！' },
    '岡山': { id: 'v6eb_okayama', name: '三好野・桃太郎の祭ずし', price: 700, icon: '🍑', desc: '山陽・伯備・宇野線の要衝！桃型容器に瀬戸内の魚介が彩る名作！' },
    '宮島口': { id: 'v6eb_miyajima', name: 'うえの・あなごめし', price: 750, icon: '🐟', desc: '明治34年創業！宮島連絡船乗船前に買いたい香ばしい焼き穴子飯！' },
    '鳥取': { id: 'v6eb_tottori', name: 'アベ鳥取堂・元祖かに寿し', price: 650, icon: '🦀', desc: '山陰本線・因美線乗換の名物！八角箱に詰まった日本海ズワイガニ。' },
    '米子': { id: 'v6eb_yonago', name: '米吾・吾左衛門鮓', price: 700, icon: '🍣', desc: '肉厚の寒鯖を真昆布で巻いた伯備・山陰本線乗継の逸品棒寿司！' },
    '下関': { id: 'v6eb_shimonoseki', name: '下関駅・ふくめし', price: 700, icon: '🐡', desc: '関門海峡と本州西端の玄関口・下関で味わうふぐ炊き込み弁当！' },
    '高松': { id: 'v6eb_takamatsu', name: '宇高連絡船・讃岐うどん＆稲荷', price: 500, icon: '🍜', desc: '瀬戸内の潮風を浴びながら味わう宇高航路＆高松桟橋の名物セット！' },
    '松山': { id: 'v6eb_matsuyama', name: '鈴木弁当店・名物醤油めし', price: 600, icon: '🍱', desc: '予讃本線・松山駅の看板！伊予の郷土味「醤油めし」とじゃこ天！' },
    '高知': { id: 'v6eb_kochi', name: '安藤商店・かつおたたき弁当', price: 650, icon: '🐟', desc: '特急南風で土佐高知へ！豪快な鰹たたきと土佐の皿鉢風おかず。' },
    '徳島': { id: 'v6eb_tokushima', name: '阿波すだち・鯛めし弁当', price: 600, icon: '🍋', desc: '高徳・徳島・牟岐・小松島線の拠点・徳島駅のすだち香る鯛めし！' },
    '宇和島': { id: 'v6eb_uwajima', name: '宇和海・鯛めしじゃこ天弁当', price: 650, icon: '🐠', desc: '予讃本線終着・宇和島で味わう南予名物の鯛めし＆揚げたてじゃこ天！' },
    '敦賀': { id: 'v7eb_tsuruga', name: '塩荘・元祖鯛鮨', price: 650, icon: '🐟', desc: '北陸本線・湖西線・小浜線が交わる敦賀駅の名物押し寿司！' },
    '福井': { id: 'v7eb_fukui', name: '番匠本店・越前かにめし', price: 700, icon: '🦀', desc: 'セイコガニの味噌と身を炊き込んだご飯にズワイガニ満載の北陸名作！' },
    '金沢': { id: 'v7eb_kanazawa', name: '大友楼・加賀百万石弁当', price: 700, icon: '🏯', desc: 'L特急雷鳥・しらさぎ・急行能登路が集う金沢駅の雅な治部煮入り折詰。' },
    '七尾': { id: 'v7eb_nanao', name: '能登半島・七尾湾ちらし寿し', price: 650, icon: '🍣', desc: '和倉温泉・奥能登へ走る急行能登路の車窓に似合う能登の海の幸！' },
    '富山': { id: 'v7eb_toyama', name: '源・ますのすし', price: 700, icon: '🍣', desc: '青竹と笹の葉で包まれた丸いわっぱ！北陸・高山本線乗継の横綱駅弁！' },
    '伊勢市': { id: 'v7eb_ise', name: '伊勢名物・てこね寿司弁当', price: 650, icon: '⛩️', desc: '参宮線・急行いせで訪れるお伊勢参りの定番！漬け鰹の郷土寿司。' },
    '天橋立_峰山': { id: 'v7eb_amanohashidate', name: '丹後・とり貝ばら寿司', price: 650, icon: '🐚', desc: '特定地交・宮津線と急行丹後で味わう日本三景・天橋立の郷土押し寿司！' },
    '播州赤穂': { id: 'v7eb_ako', name: '赤穂・塩味牡蠣めし弁当', price: 650, icon: '🦪', desc: '赤穂線・忠臣蔵の里で味わう瀬戸内産プリプリ牡蠣の炊き込み弁当！' },
    '上野': { id: 'v8eb_ueno', name: '日本食堂・北の旅立ち幕の内', price: 650, icon: '🍱', desc: '東北・上信越L特急群が発着する北の玄関口・上野駅の名物折詰！' },
    '高崎': { id: 'v8eb_takasaki', name: 'たかべん・だるま弁当', price: 650, icon: '🎎', desc: '高崎・上越・信越・両毛線が交わる上州の要衝！赤い縁起だるま容器！' },
    '横川': { id: 'v8eb_yokokawa', name: 'おぎのや・峠の釜めし', price: 700, icon: '🍲', desc: '碓氷峠EF63重連連結の停車中に窓から買い求めた益子焼の温かい釜めし！' },
    '千葉': { id: 'v8eb_chiba', name: '万葉軒・ジャンボかつ弁当', price: 550, icon: '🍖', desc: '房総特急わかしお・さざなみ・しおさいの拠点・千葉駅の黄色い掛け紙名作！' },
    '水戸': { id: 'v8eb_mito', name: '鈴木屋・水戸黄門印籠弁当', price: 650, icon: '🏯', desc: '常磐線L特急ひたち＆水郡線急行奥久慈の乗換駅・水戸の名物印籠型折詰！' },
    '宇都宮': { id: 'v8eb_utsunomiya', name: '松廼家・元祖とりめし', price: 550, icon: '🍗', desc: '明治18年日本初の駅弁発祥地・宇都宮駅で味わう伝統の甘辛鶏そぼろ飯！' },
    '長岡': { id: 'v8eb_nagaoka', name: '池田屋・越後長岡さけめし', price: 650, icon: '🐟', desc: '上越線と信越本線が合流する長岡駅の看板！脂の乗った塩鮭ほぐし身！' },
    '新潟': { id: 'v8eb_niigata', name: '新発田三新軒・鮭焼漬弁当', price: 700, icon: '🍣', desc: 'L特急とき終着・新潟駅の逸品！秘伝醤油ダレに漬け込んだ越後名物焼漬鮭！' },
    '郡山': { id: 'v9eb_koriyama', name: '福豆屋・海苔のりべん', price: 550, icon: '🍱', desc: '東北・磐越東西・水郡線が交わる郡山駅名物！二段重ね海苔の手仕事弁当！' },
    '会津若松': { id: 'v9eb_aizu', name: '伯養軒・会津わっぱめし', price: 650, icon: '🍲', desc: '特急あいづ＆只見線・会津線の拠点！ぜんまい・山菜彩る曲げわっぱ！' },
    '米沢': { id: 'v9eb_yonezawa', name: '松川弁当店・米沢牛肉弁当', price: 700, icon: '🥩', desc: '板谷峠4連続スイッチバックを越えた米沢駅の横綱！秘伝ダレの米沢牛！' },
    '仙台': { id: 'v9eb_sendai', name: 'こばやし・網焼き牛たん弁当', price: 750, icon: '🍖', desc: 'L特急ひばり・はつかりが集う杜の都・仙台駅の香ばしい厚切り牛たん！' },
    '一ノ関': { id: 'v9eb_ichinoseki', name: '斎藤松月堂・平泉うにめし', price: 700, icon: '🦔', desc: '大船渡線乗換・平泉の玄関口で味わう三陸産蒸しウニたっぷりの名物駅弁！' },
    '盛岡': { id: 'v9eb_morioka', name: '伯養軒・三陸鮭はらこめし', price: 700, icon: '🍣', desc: 'L特急やまびこ終着＆山田・田沢湖線分岐・盛岡駅の秋鮭イクラ弁当！' },
    '秋田': { id: 'v9eb_akita', name: '関根屋・特製牛めし', price: 650, icon: '🍱', desc: 'L特急つばさ・いなほが交わる秋田駅の老舗看板！甘辛牛煮と秋田米！' },
    '大館': { id: 'v9eb_odate', name: '花善・比内地鶏の鶏めし', price: 650, icon: '🍗', desc: '奥羽本線と花輪線の要衝・大館駅が誇る全国屈指の名作鶏めし！' },
    '小倉': { id: 'v10eb_kokura', name: '北九州駅弁当・玄海あなごめし', price: 650, icon: '🐟', desc: '鹿児島本線と日豊本線が交わる北九州の玄関・小倉駅の香ばしい穴子弁当！' },
    '折尾': { id: 'v10eb_orio', name: '東筑軒・名物かしわめし', price: 550, icon: '🐔', desc: '大正10年誕生！日本初の立体交差駅・折尾ホーム立ち売りの魂が宿る鶏炊き込み飯！' },
    '博多': { id: 'v10eb_hakata', name: '寿軒・博多辛子明太子弁当', price: 650, icon: '🌶️', desc: '九州L特急群とブルートレインが集う博多駅のピリ辛明太子＆筑前煮折詰！' },
    '長崎': { id: 'v10eb_nagasaki', name: '長崎駅・南蛮卓袱（しっぽく）弁当', price: 700, icon: '🏮', desc: 'L特急かもめ＆寝台特急さくら終着・異国情緒あふれる長崎の角煮入り和華蘭弁当！' },
    '別府': { id: 'v10eb_beppu', name: '別府駅・豊後牛めし＆とり天弁当', price: 650, icon: '♨️', desc: '湯けむり立ち上る温泉都市・別府駅で味わう甘辛豊後牛と大分名物とり天！' },
    '熊本': { id: 'v10eb_kumamoto', name: '熊本駅・阿蘇赤うし＆高菜めし', price: 650, icon: '🐂', desc: 'L特急有明と豊肥本線・急行火の山が交わる火の国・熊本の阿蘇高菜＆牛肉弁当！' },
    '人吉': { id: 'v10eb_hitoyoshi', name: 'やまぐち・栗めし＆球磨川鮎ずし', price: 650, icon: '🌰', desc: '肥薩線矢岳越えと湯前線の分岐駅・人吉の名物！赤い栗型容器のほくほく栗めし！' },
    '宮崎': { id: 'v10eb_miyazaki', name: '宮崎駅・元祖特製椎茸めし', price: 600, icon: '🍄', desc: '昭和28年発売！日向産の肉厚椎茸と鶏そぼろが絶妙な南国宮崎駅の看板駅弁！' },
    '西鹿児島': { id: 'v10eb_nishikagoshima', name: '西鹿児島駅・さつま黒豚角煮弁当', price: 700, icon: '🌋', desc: 'ブルートレイン富士・はやぶさ終着＆指宿枕崎線乗換！桜島を望む薩摩黒豚弁当！' },
  };

  function getRegionalNoodle(hubKey, stObj) {
    if (stObj && stObj.lat >= 41.3) return { name: '北海道名物・鰊（にしん）そば', price: 240 };
    if (stObj && stObj.lat < 33.948 && stObj.lon < 132.0) return { name: '九州ホーム名物・かしわうどん＆丸天', price: 220 };
    if (stObj && stObj.lat >= 37.0 && stObj.lon >= 139.2) return { name: 'みちのく山菜・津軽駅そば', price: 230 };
    if (stObj && stObj.lat >= 36.8 && stObj.lon >= 138.1 && stObj.lon <= 139.6) return { name: '越後名物・へぎそば＆かき揚げ', price: 240 };
    if (stObj && stObj.lat >= 35.55 && stObj.lon >= 135.4 && stObj.lon <= 138.3) return { name: '北陸名物・白えびかき揚げ＆越前そば', price: 240 };
    if (stObj && stObj.lon <= 134.8 && stObj.lat <= 34.45) return { name: '瀬戸内・連絡船讃岐きつねうどん', price: 220 };
    if (stObj && stObj.lon <= 134.8) return { name: '中国山地・山陰出雲かけそば', price: 230 };
    if (hubKey === '名古屋' || hubKey === '大府' || hubKey === '岡崎' || hubKey === '岐阜') return { name: '名古屋ホーム名物・きしめん', price: 240 };
    if (hubKey === '松本' || hubKey === '塩尻' || hubKey === '上諏訪' || hubKey === '小淵沢' || hubKey === '甲府') return { name: '信州・甲州 立ち食い山菜そば', price: 230 };
    if (stObj && stObj.lon < 136.35) return { name: '関西昆布だし・きつね駅うどん', price: 220 };
    return { name: '関東濃い口・かき揚げ天玉そば', price: 230 };
  }

  const LIVE_CHASE_STAGES = [
    {
      id: 'lc_hikari0', diff: '上級', title: '🚅 0系ひかり210km/h突破＆赤字ローカル潜伏作戦',
      startHub: '新大阪', startMin: 7 * 60 + 55, checkpoints: ['岐阜羽島', '三島'], goalHub: '東京',
      hunterStartHub: '新大阪', headStartMin: 18, budget: 14500,
      desc: '0系新幹線は圧倒的な210km/hでワープできるが乗車中はリアルタイム位置バレ＆高額特急料金！こだま停車駅や在来線鈍行へ巧みにスイッチして東京へ逃げ切れ！',
    },
    {
      id: 'lc_fuji', diff: '初級', title: '🗻 東海道・身延線 時刻表トリック脱出',
      startHub: '東京', startMin: 7 * 60 + 48, checkpoints: ['静岡', '甲府'], goalHub: '名古屋',
      hunterStartHub: '東京', headStartMin: 25, budget: 8500,
      desc: '07:48東京発！静岡と甲府を経由して名古屋へ逃げ切れ。鬼も同じ24時間ダイヤの列車に乗って追ってくる！急行「富士川」や「踊り子」の発車時刻を読み切り、鬼をホームに置き去りにせよ！',
    },
    {
      id: 'lc_chubu_surv', diff: '中級・6時間耐久', title: '🌲 中部ローカル＆特定地交 6時間耐久逃走',
      startHub: '名古屋', startMin: 8 * 60 + 0, checkpoints: [], goalHub: '', durationMin: 6 * 60,
      hunterStartHub: '岐阜', headStartMin: 15, budget: 7500,
      desc: '08:00〜14:00の6時間サバイバル！高山本線・中央西線・飯田線・明知線・越美南線の1日数本ダイヤを逆手に取り、1本差で鬼を振り切れ！',
    },
    {
      id: 'lc_tokaido_grand', diff: '上級・550km縦断', title: '🌙 東京→大阪550km＆大垣夜行 大脱走',
      startHub: '東京', startMin: 17 * 60 + 45, checkpoints: ['浜松', '京都'], goalHub: '天王寺',
      hunterStartHub: '横浜', headStartMin: 20, budget: 14500,
      desc: '夕方17:45東京発！ブルートレイン「富士・さくら・銀河」や23:30発「大垣夜行347M」、京阪神117系新快速を乗り継ぎ、夜の東海道550kmを逃げ切れ！',
    },
    { id: 'lc_tohoku_seikan', diff: '東北・津軽海峡脱出', title: '🍎 東北特急街道はつかり＆青函連絡船 津軽海峡大脱出', startHub: '上野', startMin: 7*60, checkpoints: ['仙台','盛岡'], goalHub: '函館', hunterStartHub: '上野', headStartMin: 25, budget: 13500, desc: '上野発！L特急「はつかり・ひばり・やまびこ」・常磐線「ひたち」・奥羽線「つばさ」を乗り継ぎ、仙台と盛岡を踏んで青函連絡船で函館へ脱出せよ！' },
    { id: 'lc_michinoku_sp12', diff: '東北・特定地交 6時間耐久', title: '🌲 みちのく三陸・会津・特定地交12線 6時間耐久逃走', startHub: '仙台', startMin: 8*60, checkpoints: [], goalHub: '', durationMin: 6*60, hunterStartHub: '福島', headStartMin: 20, budget: 9800, desc: '08:00〜14:00の東北サバイバル！仙山線・陸羽東線・三陸リアス線と丸森線・長井線・1日3往復の日中線など特定地交12線の秘境シールドで鬼を撒き続けろ！' },
    { id: 'lc_kanto_asama', diff: '関東・上信越脱出', title: '🗼 首都圏＆碓氷峠あさま・上越トリック脱出', startHub: '上野', startMin: 7*60+20, checkpoints: ['横川','長岡'], goalHub: '新潟', hunterStartHub: '上野', headStartMin: 25, budget: 11000, desc: '上野発！碓氷峠EF63重連のL特急「あさま」・L特急「とき」・飯山線・越後線を乗り継ぎ、横川と長岡を踏んで新潟へ脱出せよ！' },
    { id: 'lc_kitakanto_surv', diff: '関東・特定地交 6時間耐久', title: '🚂 北関東＆房総・特定地交5線 6時間耐久逃走', startHub: '東京', startMin: 8*60, checkpoints: [], goalHub: '', durationMin: 6*60, hunterStartHub: '上野', headStartMin: 20, budget: 9500, desc: '08:00〜14:00の関東サバイバル！山手・武蔵野・房総L特急と木原線・真岡線・足尾線・非電化八高線を駆使し、秘境シールドで鬼を翻弄せよ！' },
    { id: 'lc_hk_sekisho', diff: '北海道・脱出', title: '❄️ 石勝線新開業＆広尾線 時刻表トリック脱出', startHub: '札幌', startMin: 7*60+20, checkpoints: ['帯広','旭川'], goalHub: '函館', hunterStartHub: '札幌', headStartMin: 25, budget: 11000, desc: '1981年10月1日新開業の石勝線特急「おおぞら」やL特急「ライラック」を駆使して帯広・旭川を回り函館桟橋へ脱出せよ！' },
    { id: 'lc_hk_sp22', diff: '北海道・6時間耐久', title: '🌲 北海道・特定地交22線 6時間耐久逃走', startHub: '旭川', startMin: 8*60, checkpoints: [], goalHub: '', durationMin: 6*60, hunterStartHub: '札幌', headStartMin: 20, budget: 9500, desc: '08:00〜14:00の北の大地サバイバル！天北線・羽幌線・名寄本線・美幸線など特定地交22線へ潜り込み鬼を翻弄せよ！' },
    { id: 'lc_seto_ferry', diff: '瀬戸内・連絡船脱出', title: '⛴️ 宇高＆仁堀1日3便 瀬戸内海トリック脱出', startHub: '岡山', startMin: 6*60+20, checkpoints: ['高松','広島'], goalHub: '松山', hunterStartHub: '岡山', headStartMin: 25, budget: 10500, desc: '岡山発！毎時の宇高連絡船・1日3往復の幻の仁堀連絡船・急行鷲羽・特急しおかぜを乗り継ぎ、高松と広島を踏んで松山へ脱出せよ！' },
    { id: 'lc_chugoku_surv', diff: '中国・四国 6時間耐久', title: '🏔️ 山陰・木次・四国 6時間耐久逃走', startHub: '米子', startMin: 8*60, checkpoints: [], goalHub: '', durationMin: 6*60, hunterStartHub: '岡山', headStartMin: 20, budget: 9800, desc: '08:00〜14:00の西日本サバイバル！伯備線やくも・山陰本線・木次線・三江線・大社線を駆使して鬼を撒き続けろ！' },
    { id: 'lc_hokuriku_noto', diff: '北陸・奥能登脱出', title: '🦀 雷鳥＆能登線 日本海トリック脱出', startHub: '大阪', startMin: 7*60, checkpoints: ['金沢','富山'], goalHub: '珠洲_蛸島', hunterStartHub: '大阪', headStartMin: 25, budget: 11500, desc: '大阪発！湖西線L特急「雷鳥」・急行「能登路」を乗り継ぎ、金沢と富山を踏んで奥能登の特定地交・能登線終点（珠洲）へ脱出せよ！' },
    { id: 'lc_bantan_surv', diff: '近畿北部・6時間耐久', title: '🏯 播但・福知山・加古川支線 6時間耐久逃走', startHub: '姫路', startMin: 8*60, checkpoints: [], goalHub: '', durationMin: 6*60, hunterStartHub: '大阪', headStartMin: 20, budget: 9800, desc: '08:00〜14:00の北近畿サバイバル！特急はまかぜ・急行だいせん・特定地交の宮津線・高砂・三木・北条・鍛冶屋線を乗り継いで鬼を翻弄せよ！' },
    { id: 'lc_kyushu_makurazaki', diff: '九州縦断・最南端脱出', title: '🌋 九州L特急＆肥薩・指宿枕崎線 日本最南端・枕崎大脱出', startHub: '博多', startMin: 7*60, checkpoints: ['熊本','宮崎'], goalHub: '枕崎', hunterStartHub: '小倉', headStartMin: 25, budget: 13500, desc: '博多発！485系L特急「有明・にちりん」・キハ82系「おおよど」・急行「えびの」・快速「錦江」を乗り継ぎ、熊本と宮崎を踏んで本土最南端の終着駅・枕崎へ脱出せよ！' },
    { id: 'lc_chikuho_sp23', diff: '筑豊・九州特定地交 6時間耐久', title: '⚒️ 筑豊炭田ラビリンス＆九州特定地交23線 6時間耐久逃走', startHub: '折尾', startMin: 8*60, checkpoints: [], goalHub: '', durationMin: 6*60, hunterStartHub: '博多', headStartMin: 20, budget: 9800, desc: '08:00〜14:00の筑豊・九州サバイバル！折尾立体交差から香月・室木・宮田・伊田・糸田・上山田・漆生・添田・勝田線など特定地交23線の網の目へ潜り込み鬼を翻弄せよ！' },
  ];

  class TimetableRouteFinder {
    constructor(data, schedule, minorMetaByIdx = null) {
      this.data = data; this.schedule = schedule; this.minorMetaByIdx = minorMetaByIdx || {};
      this.depIndex = {}; this.edgeLocalIndex = {}; this.edgeKmCache = {}; this._buildIndex();
    }
    setMinorMeta(m) { this.minorMetaByIdx = m || {}; }
    parseToken(token) {
      const s = String(token || '');
      if (s.startsWith('minor:')) {
        const idx = Number(s.slice(6)), meta = this.minorMetaByIdx && this.minorMetaByIdx[idx];
        if (meta) return { kind: 'minor', key: `minor:${idx}`, stIdx: idx, meta, label: meta.name };
      }
      if (this.data && this.data.stations[s]) return { kind: 'hub', key: s, hubKey: s, label: this.data.stations[s].label };
      return null;
    }
    _edgeKm(u, v) {
      const ek = canonEdge(u, v);
      if (this.edgeKmCache[ek]) return this.edgeKmCache[ek];
      const sa = this.data.stations[u], sb = this.data.stations[v];
      return sa && sb ? Math.max(2.2, Math.hypot((sb.lat - sa.lat) * 111, (sb.lon - sa.lon) * 88) * 1.15) : 10;
    }
    _buildIndex() {
      if (!this.schedule || !this.data) return;
      for (const [ek, pts] of Object.entries(this.data.edgePaths || {})) {
        if (!pts || pts.length < 2) continue;
        let deg = 0;
        for (let i = 0; i < pts.length - 1; i++) deg += Math.hypot(pts[i + 1][0] - pts[i][0], (pts[i + 1][1] - pts[i][1]) * 0.793);
        this.edgeKmCache[ek] = Math.max(2.2, deg * 106.0);
        // v15.74m2 地図の線が本物の線路の形になったので、その長さを地球の上の km で測る（緯度ごとの経度の縮みも入れる）。
        // 本物の線路の長さは営業キロとほぼ同じ（東京〜大阪 554.8km/営業キロ556.4、上野〜青森 739.2/739.2、米原〜金沢 176.9/176.6）。
        if (this.data.meta && this.data.meta.mapLinesReal && pts.length > 2) {
          let km = 0;
          for (let i = 0; i < pts.length - 1; i++) km += Math.hypot((pts[i + 1][0] - pts[i][0]) * 110.95, (pts[i + 1][1] - pts[i][1]) * 111.32 * Math.cos((pts[i][0] + pts[i + 1][0]) * Math.PI / 360));
          this.edgeKmCache[ek] = Math.max(0.5, km);
        }
      }
      for (const tr of this.schedule.trains) {
        const stops = tr.stops, isLoc = (tr.type === 'local' || tr.type === 'mixed');
        for (let i = 0; i < stops.length - 1; i++) {
          const st = stops[i];
          if (!st.pass) { if (!this.depIndex[st.st]) this.depIndex[st.st] = []; this.depIndex[st.st].push({ tr, stopIdx: i, depMin: st.dep }); }
          if (isLoc && stops[i + 1].arr > st.dep) { const ek = canonEdge(st.st, stops[i + 1].st); if (!this.edgeLocalIndex[ek]) this.edgeLocalIndex[ek] = []; this.edgeLocalIndex[ek].push({ tr, edgeIdx: i }); }
        }
      }
      for (const list of Object.values(this.depIndex)) list.sort((a, b) => (a.depMin % 1440) - (b.depMin % 1440));
    }
    calcTrainSegmentKm(tr, fromIdx, toIdx, fromFrac = 0, toFrac = 0) {
      if (!tr || !tr.stops || tr.stops.length < 2) return 0;
      const stops = tr.stops;
      const cumAt = (idx, frac) => {
        let sum = 0; const lim = Math.max(0, Math.min(stops.length - 1, idx));
        for (let i = 0; i < lim; i++) sum += this._edgeKm(stops[i].st, stops[i + 1].st);
        if (frac > 0 && lim < stops.length - 1) sum += frac * this._edgeKm(stops[lim].st, stops[lim + 1].st);
        return sum;
      };
      return Math.max(0.5, Math.round(Math.max(0, cumAt(toIdx, toFrac) - cumAt(fromIdx, fromFrac)) * 10) / 10);
    }
    _solveSingle(fromToken, toToken, startMin, opts = {}) {
      if (!this.schedule || fromToken === toToken) return null;
      const srcInfo = this.parseToken(fromToken), dstInfo = this.parseToken(toToken);
      if (!srcInfo || !dstInfo || srcInfo.key === dstInfo.key) return null;
      const startKey = srcInfo.key, goalKey = dstInfo.key, dstMinor = dstInfo.kind === 'minor' ? dstInfo.meta : null, dstEk = dstMinor ? canonEdge(dstMinor.u, dstMinor.v) : null;
      const allowedTypes = opts.allowedTypes || null, transferPenalty = opts.transferPenalty ?? 10, costWeight = opts.costWeight ?? 0, minTransfer = opts.minTransfer ?? 4, maxH = 5760;
      const bestScore = { [startKey]: 0 }, prev = {}, pq = [], hubLbl = (hk) => (this.data.stations[hk] ? this.data.stations[hk].label : hk);
      if (srcInfo.kind === 'hub') pq.push({ hub: startKey, score: 0, arr: startMin, transfers: 0 });
      else {
        const mSrc = srcInfo.meta, srcEk = canonEdge(mSrc.u, mSrc.v), dayBase = Math.floor(startMin / 1440) * 1440;
        for (const { tr, edgeIdx } of (this.edgeLocalIndex[srcEk] || [])) {
          if (allowedTypes && !allowedTypes.has(tr.type)) continue;
          const stops = tr.stops, sA = stops[edgeIdx], sB = stops[edgeIdx + 1], fwd = (sA.st === mSrc.u && sB.st === mSrc.v), rev = (sA.st === mSrc.v && sB.st === mSrc.u);
          if (!fwd && !rev) continue;
          const bFrac = fwd ? (mSrc.permille / 1000) : (1 - mSrc.permille / 1000), rawDep = sA.dep + (sB.arr - sA.dep) * bFrac;
          let depAbs = dayBase + (((rawDep % 1440) + 1440) % 1440);
          if (depAbs < startMin - 0.05) depAbs += 1440;
          if (depAbs - startMin > 1440) continue;
          const shift = depAbs - rawDep, eKm0 = this._edgeKm(sA.st, sB.st);
          if (dstMinor && srcEk === dstEk) {
            const aFrac0 = fwd ? (dstMinor.permille / 1000) : (1 - dstMinor.permille / 1000);
            if (aFrac0 > bFrac + 0.002) {
              const km0 = Math.max(0.5, (aFrac0 - bFrac) * eKm0), arr0 = sA.dep + (sB.arr - sA.dep) * aFrac0 + shift, el0 = arr0 - startMin;
              if (el0 <= maxH && el0 < (bestScore[goalKey] ?? 1e18)) {
                bestScore[goalKey] = el0;
                prev[goalKey] = { fromHub: startKey, train: tr, boardIdx: edgeIdx, alightIdx: edgeIdx, boardHub: sA.st, boardMinorIdx: mSrc.stIdx, boardFrac: bFrac, boardLabel: mSrc.name, alightHub: sB.st, alightMinorIdx: dstInfo.stIdx, alightFrac: aFrac0, alightLabel: dstMinor.name, depAbs: Math.round(depAbs), arrAbs: Math.round(arr0), km: Math.round(km0 * 10) / 10, surcharge: 0 };
              }
            }
          }
          let segKm = (1 - bFrac) * eKm0;
          for (let j = edgeIdx + 1; j < stops.length; j++) {
            if (j > edgeIdx + 1) {
              const pSt = stops[j - 1], cSt = stops[j], eKm = this._edgeKm(pSt.st, cSt.st);
              if (dstMinor && canonEdge(pSt.st, cSt.st) === dstEk && cSt.arr > pSt.dep) {
                const fwdD = (pSt.st === dstMinor.u && cSt.st === dstMinor.v), aFrac = fwdD ? (dstMinor.permille / 1000) : (1 - dstMinor.permille / 1000);
                const kmM = Math.max(0.5, segKm + aFrac * eKm), arrM = pSt.dep + (cSt.arr - pSt.dep) * aFrac + shift, elM = arrM - startMin;
                if (elM <= maxH && elM < (bestScore[goalKey] ?? 1e18)) {
                  bestScore[goalKey] = elM;
                  prev[goalKey] = { fromHub: startKey, train: tr, boardIdx: edgeIdx, alightIdx: j - 1, boardHub: sA.st, boardMinorIdx: mSrc.stIdx, boardFrac: bFrac, boardLabel: mSrc.name, alightHub: cSt.st, alightMinorIdx: dstInfo.stIdx, alightFrac: aFrac, alightLabel: dstMinor.name, depAbs: Math.round(depAbs), arrAbs: Math.round(arrM), km: Math.round(kmM * 10) / 10, surcharge: 0 };
                }
              }
              segKm += eKm;
            }
            const sj = stops[j]; if (sj.pass) continue;
            const arrAbs = sj.arr + shift, el = arrAbs - startMin;
            if (el > maxH) break;
            if (el < (bestScore[sj.st] ?? 1e18)) {
              bestScore[sj.st] = el;
              prev[sj.st] = { fromHub: startKey, train: tr, boardIdx: edgeIdx, alightIdx: j, boardHub: sA.st, boardMinorIdx: mSrc.stIdx, boardFrac: bFrac, boardLabel: mSrc.name, alightHub: sj.st, alightMinorIdx: null, alightFrac: 0, alightLabel: hubLbl(sj.st), depAbs: Math.round(depAbs), arrAbs: Math.round(arrAbs), km: Math.max(0.5, Math.round(segKm * 10) / 10), surcharge: 0 };
              pq.push({ hub: sj.st, score: el, arr: arrAbs, transfers: 0 });
            }
          }
        }
      }
      while (pq.length > 0) {
        let bi = 0; for (let i = 1; i < pq.length; i++) if (pq[i].score < pq[bi].score) bi = i;
        const cur = pq.splice(bi, 1)[0];
        if (cur.score > (bestScore[cur.hub] ?? 1e18) + 1e-6) continue;
        if (cur.hub === goalKey) break;
        if (cur.arr - startMin > maxH) continue;
        const deps = this.depIndex[cur.hub]; if (!deps || deps.length === 0) continue;
        const needDep = cur.hub === startKey ? cur.arr : cur.arr + minTransfer, dayBase = Math.floor(needDep / 1440) * 1440;
        for (let d = 0; d < deps.length; d++) {
          const entry = deps[d], tr = entry.tr;
          if (allowedTypes && !allowedTypes.has(tr.type)) continue;
          let depAbs = dayBase + (((entry.depMin % 1440) + 1440) % 1440);
          if (depAbs < needDep) depAbs += 1440;
          if (depAbs - cur.arr > 720) continue;
          const shift = depAbs - entry.depMin, stops = tr.stops, isLoc = (tr.type === 'local' || tr.type === 'mixed'), nTf = cur.hub === startKey ? 0 : cur.transfers + 1;
          let segKm = 0;
          for (let j = entry.stopIdx + 1; j < stops.length; j++) {
            const pSt = stops[j - 1], sj = stops[j], eKm = this._edgeKm(pSt.st, sj.st);
            if (dstMinor && isLoc && canonEdge(pSt.st, sj.st) === dstEk && sj.arr > pSt.dep) {
              const fwdD = (pSt.st === dstMinor.u && sj.st === dstMinor.v), aFrac = fwdD ? (dstMinor.permille / 1000) : (1 - dstMinor.permille / 1000);
              const kmM = Math.max(0.5, segKm + aFrac * eKm), arrM = pSt.dep + (sj.arr - pSt.dep) * aFrac + shift, elM = arrM - startMin;
              if (elM <= maxH) {
                const scM = elM + nTf * transferPenalty;
                if (scM < (bestScore[goalKey] ?? 1e18)) {
                  bestScore[goalKey] = scM;
                  prev[goalKey] = { fromHub: cur.hub, train: tr, boardIdx: entry.stopIdx, alightIdx: j - 1, boardHub: cur.hub, boardMinorIdx: null, boardFrac: 0, boardLabel: hubLbl(cur.hub), alightHub: sj.st, alightMinorIdx: dstInfo.stIdx, alightFrac: aFrac, alightLabel: dstMinor.name, depAbs: Math.round(depAbs), arrAbs: Math.round(arrM), km: Math.round(kmM * 10) / 10, surcharge: 0 };
                  pq.push({ hub: goalKey, score: scM, arr: arrM, transfers: nTf });
                }
              }
            }
            segKm += eKm;
            if (sj.pass) continue;
            const arrAbs = sj.arr + shift, el = arrAbs - startMin;
            if (el > maxH) break;
            const sur = calcSurcharge1981(tr.type, segKm) + hoverFee1980(tr), nSc = el + nTf * transferPenalty + sur * costWeight;
            if (nSc < (bestScore[sj.st] ?? 1e18)) {
              bestScore[sj.st] = nSc;
              prev[sj.st] = { fromHub: cur.hub, train: tr, boardIdx: entry.stopIdx, alightIdx: j, boardHub: cur.hub, boardMinorIdx: null, boardFrac: 0, boardLabel: hubLbl(cur.hub), alightHub: sj.st, alightMinorIdx: null, alightFrac: 0, alightLabel: hubLbl(sj.st), depAbs: Math.round(depAbs), arrAbs: Math.round(arrAbs), km: Math.round(segKm * 10) / 10, surcharge: sur };
              pq.push({ hub: sj.st, score: nSc, arr: arrAbs, transfers: nTf });
            }
          }
        }
      }
      if (!prev[goalKey]) return null;
      const legs = []; let cursor = goalKey;
      while (cursor && cursor !== startKey && prev[cursor]) { legs.push(prev[cursor]); cursor = prev[cursor].fromHub; }
      legs.reverse(); if (legs.length === 0) return null;
      const totalKm = Math.round(legs.reduce((a, l) => a + l.km, 0) * 10) / 10, ferryYen = legs.reduce((a, l) => a + (ferryFare1980(l.train) || 0), 0), railKm = legs.reduce((a, l) => a + (ferryFare1980(l.train) != null ? 0 : l.km), 0), baseFare = calcBaseFare1981(railKm) + ferryYen, totalSurcharge = legs.reduce((a, l) => a + l.surcharge, 0);
      return {
        label: opts.label || '検索ルート', badge: opts.badge || '🚄', legs, fromLabel: srcInfo.label, toLabel: dstInfo.label,
        firstDep: legs[0].depAbs, lastArr: legs[legs.length - 1].arrAbs, waitInitial: Math.max(0, legs[0].depAbs - startMin),
        durationMin: Math.max(1, legs[legs.length - 1].arrAbs - legs[0].depAbs), totalFromQueryMin: Math.max(1, legs[legs.length - 1].arrAbs - startMin),
        transfers: Math.max(0, legs.length - 1), totalKm, baseFare, totalSurcharge, totalCost: baseFare + totalSurcharge,
        sig: legs.map((l) => `${l.train.id}:${l.boardMinorIdx !== null ? `m${l.boardMinorIdx}` : l.boardHub}-${l.alightMinorIdx !== null ? `m${l.alightMinorIdx}` : l.alightHub}`).join('>'),
      };
    }
    searchRoutes(fromHub, toHub, startMin) {
      const profiles = [
        { label: '超特急最速（0系新幹線・特急フル活用）', badge: '🚅最速', allowedTypes: null, transferPenalty: 8, costWeight: 0.001 },
        { label: '在来線特急・直通ブルートレイン（新幹線なし）', badge: '🚄在来特急', allowedTypes: new Set(['bluetrain', 'ltd', 'exp', 'rapid', 'local', 'mixed', 'ferry']), transferPenalty: 8, costWeight: 0.002 },
        { label: '急行・夜行急行・連絡船バランス', badge: '👑急行', allowedTypes: new Set(['exp', 'rapid', 'local', 'mixed', 'ferry']), transferPenalty: 10, costWeight: 0.01 },
        { label: '鈍行・連絡船 節約（特急料金¥0）', badge: '🚃節約¥0', allowedTypes: new Set(['rapid', 'local', 'mixed', 'ferry']), transferPenalty: 12, costWeight: 0.0 },
      ];
      const out = [], seen = new Set();
      for (const p of profiles) {
        const res = this._solveSingle(fromHub, toHub, startMin, p);
        if (res && !seen.has(res.sig)) { seen.add(res.sig); out.push(res); }
      }
      return out;
    }
    findFastestFirstLeg(fromHub, toHub, nowMin) {
      const res = this._solveSingle(fromHub, toHub, nowMin, { allowedTypes: null, transferPenalty: 4, costWeight: 0, minTransfer: 2 });
      return res && res.legs.length > 0 ? res.legs[0] : null;
    }
  }

  class LiveTravelLedger {
    constructor(data) { this.data = data; this.reset(12000); }
    reset(initialMoney = 12000) {
      this.initialMoney = initialMoney; this.money = initialMoney;
      this.totalKm = 0; this.railKm = 0; this.spentBaseFare = 0; this.spentSurcharge = 0; this.spentFood = 0;
      this.boughtEkiben = new Set(); this.eatenNoodles = new Set(); this.stampedHubs = new Set();
      this.history = []; this.lastEkiben = null;
    }
    recordRideCost(tr, km, fromLbl, toLbl, clockStr) {
      const ferry = ferryFare1980(tr);
      if (this.railKm == null) this.railKm = this.totalKm;
      const prevBase = calcBaseFare1981(this.railKm);
      this.totalKm = Math.round((this.totalKm + km) * 10) / 10;
      if (ferry == null) this.railKm = Math.round((this.railKm + km) * 10) / 10;
      const baseDiff = ferry != null ? ferry : Math.max(0, calcBaseFare1981(this.railKm) - prevBase);
      const sur = calcSurcharge1981(tr.type, km) + hoverFee1980(tr);
      const total = baseDiff + sur;
      this.spentBaseFare += baseDiff; this.spentSurcharge += sur; this.money -= total;
      this.history.unshift({ time: clockStr, kind: 'ride', text: `${tr.no} ${tr.name}（${fromLbl}➔${toLbl} ${km.toFixed(1)}km）運賃¥${baseDiff}` + (sur > 0 ? `＋料金¥${sur}` : ''), deltaYen: -total });
      if (this.history.length > 40) this.history.length = 40;
      return { baseDiff, sur, total };
    }
    getEkibenAt(hubKey) { return C_AREA_EKIBEN[hubKey] || null; }
    getNoodleAt(hubKey) { return getRegionalNoodle(hubKey, this.data.stations[hubKey]); }
    buyEkiben(hubKey, clockStr) {
      const eb = this.getEkibenAt(hubKey);
      if (!eb) return { ok: false, msg: 'この駅には登録駅弁がありません' };
      if (this.boughtEkiben.has(eb.id)) return { ok: false, msg: `『${eb.name}』はすでに購入済みです` };
      if (this.money < eb.price) return { ok: false, msg: `所持金が足りません（¥${eb.price}必要）` };
      this.money -= eb.price; this.spentFood += eb.price; this.boughtEkiben.add(eb.id); this.lastEkiben = eb;
      this.history.unshift({ time: clockStr, kind: 'ekiben', text: `${eb.icon} 駅弁『${eb.name}』購入`, deltaYen: -eb.price });
      return { ok: true, eb, msg: `${eb.icon} 名物駅弁『${eb.name}』（¥${eb.price}）を購入！車窓テーブルに並びました！` };
    }
    eatNoodle(hubKey, clockStr) {
      if (this.eatenNoodles.has(hubKey)) return { ok: false, msg: 'この駅の立ち食いそばはすでに完食済みです' };
      const nd = this.getNoodleAt(hubKey);
      if (this.money < nd.price) return { ok: false, msg: `所持金が足りません（¥${nd.price}必要）` };
      this.money -= nd.price; this.spentFood += nd.price; this.eatenNoodles.add(hubKey);
      this.history.unshift({ time: clockStr, kind: 'noodle', text: `🍜 ${nd.name}（${this.data.stations[hubKey].label}駅）`, deltaYen: -nd.price });
      return { ok: true, nd, msg: `🍜 ${this.data.stations[hubKey].label}駅ホームで『${nd.name}』（¥${nd.price}）をすすりました！` };
    }
    stampStation(hubKey, clockStr) {
      if (this.stampedHubs.has(hubKey)) return { ok: false, msg: 'この駅の記念スタンプは押印済みです' };
      const lbl = this.data.stations[hubKey] ? this.data.stations[hubKey].label : hubKey;
      const SP = window.JNR_STAMP_1980, si = SP ? (SP.info(lbl) || SP.info(hubKey)) : null;
      if (SP && !si) return { ok: false, msg: `${lbl}駅には記念スタンプがありません（1980年10月号「記念スタンプ設置駅一覧」にない駅）` };
      this.stampedHubs.add(hubKey);
      const realN = SP ? [...this.stampedHubs].filter((k) => SP.info(this.data.stations[k] ? this.data.stations[k].label : k) || SP.info(k)).length : this.stampedHubs.size;
      this.history.unshift({ time: clockStr, kind: 'stamp', text: `💮 ${lbl}駅 記念スタンプ押印${si ? `（${si.lines[0]}）` : ''}`, deltaYen: 0 });
      return { ok: true, msg: `💮 『${lbl}駅』の紫インク記念スタンプを旅帳へ押印！${si && si.note ? `（${si.note}）` : ''}（設置駅 ${realN}/${SP ? SP.total : '?'}駅）` };
    }
  }

  class LiveTimetableChase {
    constructor(liveRail, routeFinder) {
      this.lr = liveRail; this.rf = routeFinder; this.data = liveRail.data;
      this.active = false; this.finished = false; this.outcome = ''; this.stage = null;
      this.startAbsMin = 0; this.releaseAbsMin = 0; this.endAbsMin = 0; this.nextPingAbsMin = 0;
      this.checkpoints = []; this.collectedCPs = new Set(); this.goalHub = '';
      this.stealthShield = 0; this.decoyHub = null; this.decoyUntilAbsMin = -1;
      this.hunter = null; this.lastKnownHub = '東京'; this.lastKnownLat = 35.681; this.lastKnownLon = 139.767;
      this.dangerDistKm = 999; this.trickEscapes = 0; this._lastHunterCheckMin = -999;
    }
    getStages() { return LIVE_CHASE_STAGES; }
    getAbsMin() { return (this.lr.dayCount - 1) * 1440 + this.lr.simMin; }
    startStage(stageId) {
      const stg = LIVE_CHASE_STAGES.find((s) => s.id === stageId) || LIVE_CHASE_STAGES[0];
      this.stage = stg; this.active = true; this.finished = false; this.outcome = '';
      this.checkpoints = (stg.checkpoints || []).slice(); this.collectedCPs = new Set();
      this.goalHub = stg.goalHub || ''; this.stealthShield = 0; this.decoyHub = null; this.decoyUntilAbsMin = -1; this.trickEscapes = 0;
      this.lr.dayCount = 1; this.lr.simMin = stg.startMin;
      this.lr.ridingTrainId = null; this.lr.plannedAlightHub = null; this.lr.reservedBoardTrainId = null;
      this.lr.playerHub = stg.startHub;
      const pSt = this.data.stations[stg.startHub];
      this.lr.playerLat = pSt.lat; this.lr.playerLon = pSt.lon;
      if (this.lr.ledger) this.lr.ledger.reset(stg.budget);
      this.startAbsMin = stg.startMin; this.releaseAbsMin = stg.startMin + stg.headStartMin;
      this.endAbsMin = stg.durationMin ? (stg.startMin + stg.durationMin) : (stg.startMin + 16 * 60);
      this.nextPingAbsMin = stg.startMin + 90;
      this.lastKnownHub = stg.startHub; this.lastKnownLat = pSt.lat; this.lastKnownLon = pSt.lon;
      const hSt = this.data.stations[stg.hunterStartHub] || pSt;
      this.hunter = { name: '追跡班1号（時刻表AI）', hub: stg.hunterStartHub, lat: hSt.lat, lon: hSt.lon, ridingTrainId: null, alightHub: null, waitingTrainId: null, waitingDepAbs: -1, targetHub: stg.startHub, statusText: `待機中（${fmtMin(this.releaseAbsMin)}出動）` };
      this._lastHunterCheckMin = -999;
      this.dangerDistKm = Math.round(Math.hypot((pSt.lat - hSt.lat) * 111, (pSt.lon - hSt.lon) * 89));
      this.lr.setTimeRate(60); this.lr._updateAllSnapshots();
      this.lr.viewer.flyTo(pSt.lat, pSt.lon, 118);
      if (this.lr.viewer.setLiveTicker) this.lr.viewer.setLiveTicker('🚨 実ダイヤ鬼ごっこ開始！', `${stg.title}｜鬼も同じ${this.lr.schedule.trains.length.toLocaleString()}本の列車で追跡！普通は隠密・特急は位置バレ！`, 'ticker-danger', '#dc2626', 6.5);
      this.lr._lastRenderedBoardSig = ''; this.lr.renderPanel(); this.lr.refreshHud();
    }
    stopChase() { this.active = false; this.finished = false; this.hunter = null; this.lr._lastRenderedBoardSig = ''; this.lr.renderPanel(); }
    isPlayerSpotted() {
      if (!this.lr.ridingTrainId) return false;
      const tr = this.lr.trainById[this.lr.ridingTrainId];
      return !!(tr && (tr.type === 'shinkansen' || tr.type === 'ltd' || tr.type === 'exp' || tr.type === 'bluetrain'));
    }
    triggerDecoy() {
      if (!this.active || this.finished || !this.lr.ledger) return;
      if (this.lr.ledger.money < 600) { if (this.lr.viewer.setLiveTicker) this.lr.viewer.setLiveTicker('💴 資金不足', '偽電報には¥600必要です！', 'ticker-danger', '#dc2626', 3.5); return; }
      const POOLS = { hokkaido:['函館','長万部','東室蘭','札幌','岩見沢','旭川','名寄','稚内','帯広','釧路','網走'], tohoku:['郡山','会津若松','福島','米沢','山形','仙台','石巻','一ノ関','盛岡','宮古','青森','弘前','秋田','酒田'], kanto_joshinetsu:['上野','大宮','高崎','横川','長野','直江津','長岡','新潟','千葉','銚子','水戸','宇都宮'], hokuriku_kansai:['敦賀','福井','金沢','七尾','富山','直江津','福知山','豊岡','天橋立_峰山','姫路','伊勢市'], chugoku_shikoku:['岡山','広島','下関','鳥取','米子','出雲市','高松','徳島','松山','高知','宇和島'], kyushu:['小倉','折尾','博多','鳥栖','佐賀','長崎','佐世保','別府','大分','熊本','人吉','宮崎','都城','西鹿児島','枕崎'], honshu:['東京','甲府','松本','静岡','浜松','名古屋','岐阜','高山','京都','大阪','紀伊勝浦'] };
      const candidates = (POOLS[this.lr.activeArea] || POOLS.honshu).filter((k) => k !== this.lr.playerHub && this.data.stations[k]);
      candidates.sort((a, b) => {
        const sa = this.data.stations[a], sb = this.data.stations[b];
        return Math.abs(Math.hypot(sa.lat - this.lr.playerLat, (sa.lon - this.lr.playerLon) * 0.8) - 1.5) - Math.abs(Math.hypot(sb.lat - this.lr.playerLat, (sb.lon - this.lr.playerLon) * 0.8) - 1.5);
      });
      const pick = candidates[0] || '甲府';
      this.lr.ledger.money -= 600;
      this.lr.ledger.history.unshift({ time: fmtMin(this.lr.simMin), kind: 'decoy', text: `🎭 偽電報発信（鬼を${this.data.stations[pick].label}駅へ45分誘導）`, deltaYen: -600 });
      this.decoyHub = pick; this.decoyUntilAbsMin = this.getAbsMin() + 45;
      this.lastKnownHub = pick; this.lastKnownLat = this.data.stations[pick].lat; this.lastKnownLon = this.data.stations[pick].lon;
      if (this.hunter && !this.hunter.ridingTrainId) this.hunter.waitingTrainId = null;
      if (this.lr.viewer.audio.playMorseAlert) this.lr.viewer.audio.playMorseAlert();
      if (this.lr.viewer.setLiveTicker) this.lr.viewer.setLiveTicker('🎭 偽電報成功！', `45分間、鬼を『${this.data.stations[pick].label}駅』行きの実列車へ誤誘導！`, 'ticker-gold', '#7e22ce', 5.5);
      this.lr.renderPanel();
    }
    onPlayerBoardedTrain(tr) {
      if (!this.active || this.finished) return;
      const spIds = new Set([16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37, 65,66,67,68,69,70,71,72,73,74,75,76, 116,117,118,119,120, 136,137,138,139,140,141,142,143,144,161,162,163,164,165,166, 187,188,189,190,199,200, 220,221,222,223,224,225,226,227,228,229,230,231,232,233,234,235,236,237,238,239,240,241,242]);
      if (tr.lineIds.some((id) => spIds.has(id)) && this.stealthShield === 0) {
        this.stealthShield = 1;
        if (this.lr.viewer.setLiveTicker) this.lr.viewer.setLiveTicker('🌲 秘境シールド獲得！', '特定地方交通線へ潜伏！次回の90分定時通報を1回無効化します！', 'ticker-stealth', '#059669', 5.0);
      }
      if (this.hunter && this.getAbsMin() >= this.releaseAbsMin && this.dangerDistKm <= 30 && this.hunter.ridingTrainId !== tr.id) {
        this.trickEscapes++;
        if (this.lr.viewer.setLiveTicker) this.lr.viewer.setLiveTicker('⚡ 時刻表トリック決まった！', `鬼まで残り${this.dangerDistKm}kmで『${tr.name}』に飛び乗り成功！鬼はホームに置き去りだ！！`, 'ticker-gold', '#d97706', 5.5);
      }
    }
    update() {
      if (!this.active || this.finished || !this.hunter) return;
      const absNow = this.getAbsMin();
      if (this.decoyUntilAbsMin <= absNow) {
        if (this.isPlayerSpotted()) {
          const pTr = this.lr.trainById[this.lr.ridingTrainId];
          const snap = this.lr.activeSnapshots.find((s) => s.train.id === this.lr.ridingTrainId);
          if (pTr && snap) { this.lastKnownHub = pTr.stops[snap.nextStopIdx].st; this.lastKnownLat = snap.lat; this.lastKnownLon = snap.lon; }
        }
        if (absNow >= this.nextPingAbsMin) {
          this.nextPingAbsMin += 90;
          if (this.stealthShield > 0) {
            this.stealthShield = 0;
            if (this.lr.viewer.setLiveTicker) this.lr.viewer.setLiveTicker('🌲 秘境シールド発動！', `${fmtMin(this.lr.simMin)} の定時通報を無効化しました！`, 'ticker-stealth', '#059669', 4.5);
          } else {
            this.lastKnownHub = this.lr.playerHub; this.lastKnownLat = this.lr.playerLat; this.lastKnownLon = this.lr.playerLon;
            if (this.lr.viewer.audio.playMorseAlert) this.lr.viewer.audio.playMorseAlert();
            if (this.lr.viewer.setLiveTicker) {
              const lbl = this.data.stations[this.lastKnownHub] ? this.data.stations[this.lastKnownHub].label : this.lastKnownHub;
              this.lr.viewer.setLiveTicker('📡 定時エリア通報！', `${fmtMin(this.lr.simMin)}『${lbl}駅』付近の目撃情報が鬼へ送信された！`, 'ticker-danger', '#dc2626', 4.8);
            }
          }
        }
      }
      if (this.checkpoints.length > 0) {
        for (const cp of this.checkpoints) {
          if (this.collectedCPs.has(cp)) continue;
          const st = this.data.stations[cp];
          if (!st) continue;
          if (this.lr.playerHub === cp || Math.hypot(this.lr.playerLat - st.lat, (this.lr.playerLon - st.lon) * 0.8) <= 0.035) {
            this.collectedCPs.add(cp); this.lr.viewer.audio.playLimitedChime();
            if (this.lr.viewer.setLiveTicker) this.lr.viewer.setLiveTicker('🚩 CP突破！', `チェックポイント『${st.label}駅』を通過！`, 'ticker-gold', '#059669', 4.5);
          }
        }
        if (this.collectedCPs.size >= this.checkpoints.length && this.goalHub) {
          const gst = this.data.stations[this.goalHub];
          if (gst && (this.lr.playerHub === this.goalHub || Math.hypot(this.lr.playerLat - gst.lat, (this.lr.playerLon - gst.lon) * 0.8) <= 0.025)) {
            this._finish('clear', `🎊 脱出成功！『${gst.label}駅』へ生還（時刻表トリック成功 ${this.trickEscapes}回）！`);
            return;
          }
        }
      } else if (absNow >= this.endAbsMin) {
        this._finish('clear', `🎊 耐久逃走クリア！制限時刻 ${fmtMin(this.endAbsMin)} まで実ダイヤ網を逃げ切りました！`);
        return;
      }
      if (absNow < this.releaseAbsMin) { this.hunter.statusText = `出動待機（あと${Math.ceil(this.releaseAbsMin - absNow)}分）`; return; }
      this._updateHunterOnRealTrains(absNow);
      const dDeg = Math.hypot(this.lr.playerLat - this.hunter.lat, (this.lr.playerLon - this.hunter.lon) * 0.8);
      this.dangerDistKm = Math.round(dDeg * 108);
      const sameTrain = !!(this.lr.ridingTrainId && this.lr.ridingTrainId === this.hunter.ridingTrainId);
      const samePlatform = !this.lr.ridingTrainId && !this.hunter.ridingTrainId && this.lr.playerHub === this.hunter.hub;
      if (sameTrain || samePlatform || dDeg <= 0.018) {
        const lbl = this.data.stations[this.lr.playerHub] ? this.data.stations[this.lr.playerHub].label : this.lr.playerHub;
        this._finish('caught', `🚨 確保された！${fmtMin(this.lr.simMin)}『${lbl}』付近で鬼に追いつかれました…`);
      }
    }
    _updateHunterOnRealTrains(absNow) {
      const h = this.hunter;
      if (h.ridingTrainId) {
        const snap = this.lr.activeSnapshots.find((s) => s.train.id === h.ridingTrainId);
        if (!snap || snap.state === 'terminated') {
          const tr = this.lr.trainById[h.ridingTrainId];
          h.hub = (snap && snap.curHub) || (tr ? tr.stops[tr.stops.length - 1].st : h.hub);
          const st = this.data.stations[h.hub];
          if (st) { h.lat = st.lat; h.lon = st.lon; }
          h.ridingTrainId = null; h.alightHub = null; h.statusText = `${st ? st.label : h.hub}駅で次便探索中`;
        } else {
          h.lat = snap.lat; h.lon = snap.lon;
          if (snap.curHub) h.hub = snap.curHub;
          h.statusText = `${snap.train.no} ${snap.train.name} 乗車中`;
          if (snap.state === 'stopped' && h.alightHub && snap.curHub === h.alightHub) {
            h.ridingTrainId = null; h.alightHub = null; h.statusText = `${this.data.stations[h.hub].label}駅で乗換中`;
          }
        }
        return;
      }
      if (h.waitingTrainId) {
        if (absNow >= h.waitingDepAbs - 0.5 && absNow <= h.waitingDepAbs + 3.0) { h.ridingTrainId = h.waitingTrainId; h.waitingTrainId = null; return; }
        if (absNow > h.waitingDepAbs + 3.0) h.waitingTrainId = null;
        else { const wTr = this.lr.trainById[h.waitingTrainId]; h.statusText = `${this.data.stations[h.hub].label}駅待機（${fmtMin(h.waitingDepAbs)}発 ${wTr ? wTr.name : ''}待ち）`; return; }
      }
      if (absNow - this._lastHunterCheckMin < 2.5) return;
      this._lastHunterCheckMin = absNow;
      let tgt = this.decoyUntilAbsMin > absNow && this.decoyHub ? this.decoyHub : this.lastKnownHub;
      if (tgt === h.hub) {
        const remCP = this.checkpoints.find((c) => !this.collectedCPs.has(c));
        const FB = { hokkaido: h.hub==='札幌'?'旭川':'札幌', tohoku: h.hub==='仙台'?'盛岡':'仙台', kanto_joshinetsu: h.hub==='上野'?'高崎':'上野', hokuriku_kansai: h.hub==='金沢'?'富山':'金沢', chugoku_shikoku: h.hub==='岡山'?'広島':'岡山', kyushu: h.hub==='博多'?'熊本':'博多', honshu: h.hub==='東京'?'静岡':'東京' };
        tgt = remCP || this.goalHub || (FB[this.lr.activeArea] || FB.honshu);
      }
      h.targetHub = tgt;
      const firstLeg = this.rf.findFastestFirstLeg(h.hub, tgt, absNow);
      if (firstLeg) {
        h.waitingTrainId = firstLeg.train.id; h.waitingDepAbs = firstLeg.depAbs; h.alightHub = firstLeg.alightHub;
        h.statusText = `${this.data.stations[h.hub].label}駅で ${fmtMin(firstLeg.depAbs)}発 ${firstLeg.train.name} 待ち`;
      } else {
        h.statusText = `${this.data.stations[h.hub].label}駅で始発待ち`;
      }
    }
    _finish(outcome, msg) {
      this.finished = true; this.outcome = outcome; this.lr.setTimeRate(0);
      if (outcome === 'clear') this.lr.viewer.audio.playLimitedChime();
      else this.lr.viewer.audio.playFerryHorn();
      if (this.lr.viewer.setLiveTicker) this.lr.viewer.setLiveTicker(outcome === 'clear' ? '🎊 実ダイヤ逃走勝利！' : '🚨 追跡班に確保！', msg, outcome === 'clear' ? 'ticker-gold' : 'ticker-danger', outcome === 'clear' ? '#059669' : '#dc2626', 10.0);
      this.lr._lastRenderedBoardSig = ''; this.lr.renderPanel(); this.lr.refreshHud();
    }
    drawOverlay(ctx) {
      if (!this.active || !this.hunter) return;
      const viewer = this.lr.viewer;
      ctx.save();
      for (const cp of this.checkpoints) {
        const st = this.data.stations[cp]; if (!st) continue;
        const done = this.collectedCPs.has(cp);
        const [cx, cy] = viewer.project(st.lat, st.lon);
        ctx.fillStyle = done ? '#10b981' : '#0284c7'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        const tag = done ? `✅${st.label}` : `🚩CP:${st.label}`;
        ctx.font = 'bold 11px sans-serif'; const tw = ctx.measureText(tag).width + 10;
        ctx.fillStyle = done ? 'rgba(6,95,70,0.94)' : 'rgba(12,74,110,0.95)'; ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(cx - tw * 0.5, cy - 26, tw, 17, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tag, cx, cy - 17.5);
      }
      if (this.goalHub && this.data.stations[this.goalHub]) {
        const gst = this.data.stations[this.goalHub], [gx, gy] = viewer.project(gst.lat, gst.lon);
        const unlocked = this.collectedCPs.size >= this.checkpoints.length;
        const tag = unlocked ? `🏁脱出:${gst.label}!` : `🔒脱出:${gst.label}`;
        ctx.font = 'bold 11.5px sans-serif'; const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = unlocked ? 'rgba(120,53,15,0.96)' : 'rgba(30,41,59,0.92)'; ctx.strokeStyle = unlocked ? '#fde047' : '#94a3b8'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(gx - tw * 0.5, gy - 27, tw, 18, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = unlocked ? '#fef08a' : '#cbd5e1'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tag, gx, gy - 18);
      }
      const h = this.hunter, [hx, hy] = viewer.project(h.lat, h.lon);
      const released = this.getAbsMin() >= this.releaseAbsMin, flash = Math.sin(viewer.simClock * 12) >= 0;
      const pulseR = released ? (11 + (viewer.simClock * 20) % 16) : 9;
      ctx.strokeStyle = released ? 'rgba(244,63,94,0.85)' : 'rgba(148,163,184,0.5)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(hx, hy, pulseR, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = released ? (flash ? '#ef4444' : '#2563eb') : '#64748b'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(hx, hy, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const hTag = `🚔鬼: ${h.statusText}`;
      ctx.font = 'bold 10.8px sans-serif'; const htw = ctx.measureText(hTag).width + 12;
      ctx.fillStyle = 'rgba(153,27,27,0.95)'; ctx.strokeStyle = '#fecdd3'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(hx - htw * 0.5, hy + 10, htw, 18, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(hTag, hx, hy + 19);
      ctx.restore();
    }
  }

  window.JNR_V4_FEATURES = {
    calcBaseFare1981, ferryFare1980, REAL_FARE_1980, FERRY_FARE_1980, calcSurcharge1981, calcGreenFee1980, hoverFee1980, sleeperKind1980, seatNumber1980, seatAssign1980, formation1980, formationText1980, FORMATION_1980, SLEEPER_KIND_1980, EXP_FEE_1980, LTD_FREE_FEE_1980, LTD_FREE_FEE_KYUSHU_1980, ticketValidDays1980, childFare1980, LTD_FEE_1980, SHINKANSEN_FEE_1980, GREEN_FEE_1980, SLEEPER_FEE_1980, C_AREA_EKIBEN, LIVE_CHASE_STAGES,
    TimetableRouteFinder, LiveTravelLedger, LiveTimetableChase,
  };
})();
