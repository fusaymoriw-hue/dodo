// 駅ウォーク3Dのデータ（主要駅の1981年の配置 PROFILES・史実の駅舎 LANDMARKS）。station_walk3d.js から分けた（PLiCy の1ファイル上限対策）
window.__SW_DATA = (() => { const FASTT = (tr) => tr.type === 'ltd' || tr.type === 'exp' || tr.type === 'bluetrain'; return {
  PROFILES: {
    東京: {
      conn: 'under', elevated: true,
      building: { style: 'brick', title: '東京駅', sub: '丸の内駅舎（戦災復旧の2階建て）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }, { i: [9, 10] }, { t: 11 }, { e: [12] }],
      names: { 1: '中央線（高尾方面）', 2: '中央線（高尾方面）', 3: '京浜東北線（大宮方面）', 4: '山手線 内回り（上野方面）', 5: '山手線 外回り（品川方面）', 6: '京浜東北線（大船方面）', 7: '湘南電車', 8: '湘南電車', 9: '東海道線（特急・急行列車）', 10: '東海道線（特急・急行列車）', 12: '湘南電車' },
      rule: (tr) => {
        if (/横須賀|総武|わかしお|さざなみ|しおさい|あやめ/.test(tr.name)) return null;
        if (/中央/.test(tr.name)) return [1, 2];
        if (/山手/.test(tr.name)) return tr.dir === 'up' ? 4 : 5;
        if (tr.type === 'bluetrain' || FASTT(tr)) return [9, 10];
        return [7, 8, 12];
      },
      notices: ['総武・横須賀線と房総特急は 地下5階「総武地下1〜4番線」', '東海道新幹線は 14〜19番線（八重洲側）', '11番線は回送線（ホームなし）・13番線は1980年に使用停止'],
      facts: '在来線の地上ホームは丸の内側から 1・2（中央線）／3・4、5・6（京浜東北・山手）／7・8、9・10、12（東海道線）。ホームは高架上で、改札からは高架下の通路を通って各ホームへ上がる。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。同じ種類の列車の中でどの番線を使うかは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.426〜427「主な駅のご案内」（構内図・のりば案内）', ''], ['All About「東京駅に11〜13番線が存在しないワケ」', 'https://news.allabout.co.jp/articles/o/83753/'], ['Wikipedia「東京駅」（地上ホームの変遷・丸の内駅舎）', 'https://ja.wikipedia.org/wiki/東京駅']],
    },
    上野: {
      conn: 'bridge',
      building: { style: 'stone', title: '上野駅', sub: '2代目駅舎（1932年竣工）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }, { i: [9, 10] }, { i: [11, 12] }, { i: [13, 14] }, { i: [15, 16] }, { i: [17, 18] }, { e: [19] }],
      names: { 1: '京浜東北線（大宮方面）', 2: '山手線 内回り（池袋方面）', 3: '山手線 外回り（品川方面）', 4: '京浜東北線（大船方面）', 5: '高崎・上信越線 普通列車', 6: '高崎・上信越線 普通列車', 7: '高崎・上信越線 特急・急行', 8: '高崎・上信越線 特急・急行', 9: '高崎・上信越線 普通列車', 10: '常磐線 特急（ひたち）・急行（もりおか・ときわ）', 11: '常磐線 普通・取手方面快速', 12: '常磐線 普通・取手方面快速', 13: '東北線 普通列車', 14: '東北線 特急・急行', 15: '東北線 特急・急行', 16: '東北線 特急・急行', 17: '東北線 特急・急行', 18: '東北線 普通・常磐線 特急・急行', 19: '東北線 普通・常磐線 特急・急行' },
      rule: (tr) => {
        if (/山手/.test(tr.name)) return tr.dir === 'up' ? 2 : 3;
        if (/京浜東北/.test(tr.name)) return tr.dir === 'up' ? 1 : 4;
        const fast = FASTT(tr) || tr.type === 'bluetrain';
        if (/常磐|ひたち|ときわ|もりおか|十和田|ゆうづる|みちのく|奥久慈/.test(tr.name)) return fast ? (/ひたち|ときわ|もりおか/.test(tr.name) ? 10 : [18, 19]) : [11, 12];
        if (/高崎|上越|信越|両毛|吾妻|とき|はくたか|いなほ|あさま|白山|そよかぜ|佐渡|よねやま|能登|北陸|天の川|鳥海|越前|妙高|信州|志賀|ゆけむり|草津|軽井沢|あかぎ|榛名|新潟/.test(tr.name)) return fast ? [7, 8] : [5, 6, 9];
        return fast ? [14, 15, 16, 17] : [13, 18, 19];
      },
      notices: ['1〜12番線は高架ホーム、13〜19番線は地平の頭端式ホーム（特急・急行・寝台）', '20番線は1980年5月に廃止（19番線は1983年まで）'],
      facts: '高架ホーム1〜12番線（1〜8番線は島式4面8線、9〜12番線は櫛形）と、地平の頭端式13〜19番線。長距離の特急・急行・寝台は地平ホームから発着した。',
      guess: '高架と地平の段差は再現せず、1列に並べて跨線橋でつないでいる。番線の割当は時刻表 1980年10月号の「のりば案内」どおり（列車名から線区を判定）',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.426〜427「主な駅のご案内」（構内図・のりば案内）', ''], ['Wikipedia「上野駅」（高架・地平ホーム、番線の廃止年）', 'https://ja.wikipedia.org/wiki/上野駅']],
    },
    新宿: {
      conn: 'under',
      building: { style: 'modern', title: '新宿駅', sub: '東口・新宿ステーションビル（1964年）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }, { i: [9, 10] }],
      names: { 1: '中央線', 2: '中央線', 3: '中央線列車（朝）・東京方面 快速電車', 4: '中央線（昼）・東京方面 快速電車', 5: '中央線', 6: '中央線 高尾方面 快速電車', 7: '中央・総武線 御茶ノ水・千葉方面 各駅停車', 8: '山手線 内回り（渋谷・品川方面）', 9: '山手線 外回り（池袋・上野方面）', 10: '中央・総武線 三鷹方面 各駅停車' },
      rule: (tr) => {
        if (/山手/.test(tr.name)) return tr.dir === 'up' ? 8 : 9;
        if (FASTT(tr) || tr.type === 'bluetrain') return [1, 2, 5];
        if (/中央|あずさ|アルプス/.test(tr.name)) return tr.dir === 'up' ? [3, 4] : 6;
        return [1, 2];
      },
      notices: ['ホームどうしは地下通路（中央地下道）でつながる', '1986年の埼京線開業で、番線は2つずつずれて現在の番号になった'],
      facts: '1986年より前は1〜10番線。1・2番線が中央本線の特急・急行、3〜6番線が中央線快速、7・10番線が中央・総武線、8・9番線が山手線。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。駅舎側から1番線とした並びは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.426〜427「主な駅のご案内」（構内図・のりば案内）', ''], ['Yahoo!知恵袋（埼京線開業前の新宿駅の番線）', 'https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q11251768111'], ['Wikipedia「新宿駅」（1986年の番線変更・中央地下道）', 'https://ja.wikipedia.org/wiki/新宿駅']],
    },
    名古屋: {
      conn: 'under', elevated: true,
      building: { style: 'concrete', title: '名古屋駅', sub: '3代目駅舎（1937年・地上5階）' },
      rows: [{ s: [0] }, { t: 2 }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }, { t: 9 }, { i: [10, 11] }, { i: [12, 13] }],
      names: { 0: '東海道線 上り', 3: '東海道線', 4: '東海道線', 5: '東海道線 下り', 6: '東海道線 下り', 7: '中央線', 8: '中央線', 10: '関西線', 11: '関西線', 12: '関西線', 13: '関西線' },
      rule: (tr) => {
        if (/関西|南紀|かすが|いせ|紀伊/.test(tr.name)) return [10, 11, 12, 13];
        if (/中央|しなの|きそ|ちくま/.test(tr.name)) return [7, 8];
        return tr.dir === 'up' ? [0, 3, 4] : [3, 4, 5, 6];
      },
      notices: ['1937年に高架化。ホームは高架上、改札は高架下のコンコース', '0番線は1966年に1番線の駅舎側へ増設'],
      facts: '6面12線（0・1／3・4／5・6／7・8／10・11／12・13番線）。高架化時の割当は3・4番線が東海道上り、5・6番線が東海道下り、7・8番線が中央線、10・11番線が関西線。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり（構内図に1・2番線はなく、0番線のつぎが3番線）。2・9番線を通過線としたのは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.426〜427「主な駅のご案内」（構内図・のりば案内）', ''], ['Wikipedia「名古屋駅」（高架化・4面8線・番線の割当）', 'https://ja.wikipedia.org/wiki/名古屋駅'], ['懐かしい駅の風景〜線路配線図とともに「名古屋配線図」', 'https://senrohaisenzu.cocolog-nifty.com/blog/2010/08/post-cbfc.html'], ['Yahoo!知恵袋（0番線の増設）', 'https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q11308209081']],
    },
    大阪: {
      conn: 'under', elevated: true,
      building: { style: 'concrete', title: '大阪駅', sub: '3代目駅舎（1940年）・駅前は再開発の工事中' },
      rows: [{ i: ['環状1', '環状2'] }, { i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }, { i: [9, 10] }, { e: [11] }],
      names: { 1: '山陽線（岡山・宇野・四国方面）', 2: '福知山線', 3: '山陽・九州方面', 4: '山陽・九州方面', 5: '東海道線 下り（神戸方面）', 6: '東海道線 下り（神戸方面）', 7: '東海道線 上り（京都方面）', 8: '東海道線 上り（京都方面）', 9: '東海道線 上り（特急・急行）', 10: '東海道線 上り（特急・急行）', 11: '東海道線 上り（特急・急行）', 環状1: '環状線 内回り（西九条方面）', 環状2: '環状線 外回り（京橋方面）' },
      rule: (tr) => {
        if (/環状/.test(tr.name)) return /内回り/.test(tr.name) || (!/外回り/.test(tr.name) && tr.dir === 'down') ? '環状1' : '環状2';
        if (/福知山|まつかぜ|だいせん|丹波|やくも/.test(tr.name)) return 2;
        const fast = FASTT(tr) || tr.type === 'bluetrain';
        const kyoto = /雷鳥|白鳥|日本海|つるぎ|きたぐに|立山|北陸|ちくま|比叡|銀河|しらさぎ|湖西|ゆのくに|越前/.test(tr.name);
        if (kyoto || (tr.dir === 'up' && !/山陽|鷲羽|瀬戸|あかつき|彗星|明星|なは|安芸|阿蘇|雲仙|西海|日南|はやぶさ|富士|さくら|みずほ|あさかぜ|出雲|いなば/.test(tr.name))) return fast ? [9, 10, 11] : [7, 8];
        if (fast) return /鷲羽|瀬戸|宇野|四国|いなば/.test(tr.name) ? 1 : [3, 4];
        return [5, 6];
      },
      notices: ['ホームは高架上、改札は高架下（中央口・東口・西口）', '環状線は「環状1・2番のりば」（1982年に内回り・外回りへ改称）', '駅の南側は大阪駅前の再開発で工事中'],
      facts: '環状1・2番線と1〜11番線。1番線が岡山・宇野・四国方面、2番線が福知山線、3・4番線が山陽・九州方面、5・6番線が東海道線下り、7〜11番線が東海道線上り。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。7・8番線を普通、9〜11番線を特急・急行としたのは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', ''], ['Wikipedia「大阪駅」（高架・駅舎の変遷）', 'https://ja.wikipedia.org/wiki/大阪駅']],
    },
    博多: {
      conn: 'under', elevated: true,
      building: { style: 'modern', title: '博多駅', sub: '1963年の駅ビル（博多ステーションビル）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }],
      names: { 1: '筑肥線', 2: '筑肥線', 3: '鹿児島線 上り', 4: '鹿児島線 上り', 5: '鹿児島線 上り・下り・篠栗線', 6: '鹿児島線 上り・下り・篠栗線', 7: '鹿児島線 下り', 8: '鹿児島線 下り' },
      rule: (tr) => {
        if (/筑肥/.test(tr.name)) return [1, 2];
        if (/篠栗/.test(tr.name)) return [5, 6];
        const fast = FASTT(tr) || tr.type === 'bluetrain';
        if (tr.dir === 'up') return fast ? [3, 4] : [3, 4, 5, 6];
        return fast ? [7, 8] : [5, 6, 7, 8];
      },
      notices: ['1963年に現在地へ移転し高架駅に（4面8線）', '山陽新幹線は11〜14番線（在来線ホームの東側）', '筑肥線は博多始発（1983年の地下鉄直通化まで）'],
      facts: '高架の4面8線（1〜8番線）。1・2番線が筑肥線、3・4番線が鹿児島線上り、5・6番線が鹿児島線上下と篠栗線、7・8番線が鹿児島線下り。新幹線は11〜14番線。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。特急・急行と普通の使い分けは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', ''], ['Wikipedia「博多駅」（1963年移転・4面8線）', 'https://ja.wikipedia.org/wiki/博多駅']],
    },
    札幌: {
      conn: 'bridge',
      building: { style: 'concrete', title: '札幌駅', sub: '4代目駅舎（1952年・1965年に5階建て）' },
      rows: [{ s: [1] }, { i: [2, 3] }, { i: [4, 5] }, { i: [6, 7] }, { i: [8, 9] }],
      names: { 1: '千歳線ほか（0番線は千歳線の折返し）' },
      rule: (tr) => {
        if (/千歳/.test(tr.name) && !FASTT(tr)) return 1;
        if (/札沼/.test(tr.name)) return 9;
        if (FASTT(tr)) return tr.dir === 'up' ? [4, 5] : [6, 7];
        return tr.dir === 'up' ? [2, 3] : [8, 9];
      },
      notices: ['高架化（1988年）前の地上駅。駅舎側の単式ホーム＋島式4面', '跨線橋と地下連絡道の両方があった（跨線橋は1984年に廃止）', '0番線は千歳線の折返し用'],
      facts: '駅舎側の単式ホーム1面と島式4面、0番線を含め10線。ホームへは跨線橋と地下連絡道でつながっていた。',
      guess: '各番線の路線の割当は推定',
      sources: [['Wikipedia「札幌駅」（地上駅時代の構造・跨線橋廃止年）', 'https://ja.wikipedia.org/wiki/札幌駅']],
    },
    京都: {
      conn: 'bridge',
      building: { style: 'modern', title: '京都駅', sub: '3代目駅舎（1952年）' },
      rows: [{ s: [1] }, { i: [2, 3] }, { i: [4, 5] }, { i: [6, 7] }, { e: [8] }],
      names: { 1: '東海道線 上り（山陰線は西端の山陰1・2番線）', 2: '東海道線 上り・湖西線', 3: '東海道線 各駅停車電車（向日町・高槻方面）', 4: '東海道線 下り', 5: '東海道線 下り', 6: '東海道線 下り', 7: '東海道線 下り', 8: '奈良線' },
      rule: (tr) => {
        if (/奈良線/.test(tr.name)) return 8;
        if (/山陰|嵯峨|あさしお|白兎|丹後|まつかぜ/.test(tr.name)) return 1;
        if (/湖西/.test(tr.name)) return 2;
        if (tr.dir === 'up') return [1, 2];
        return FASTT(tr) || tr.type === 'bluetrain' || /快速/.test(tr.name) ? [4, 5, 6, 7] : 3;
      },
      notices: ['1番線は駅舎側。西の端に山陰線の「山陰1・2番線」（切欠きホーム）', '8番線（奈良線）の南が新幹線ホーム（11〜14番線）', 'ホームへは西跨線橋と東通路（地下）'],
      facts: '1番線（駅舎側の単式）、2・3番線、4・5番線、6・7番線の島式、8番線（奈良線）、山陰1・2番線。1・2番線が東海道線上り（2番線は湖西線も）、3番線が向日町・高槻方面の各駅停車、4〜7番線が東海道線下り。新幹線は11〜14番線。',
      guess: '山陰1・2番線は再現せず、山陰線の列車は1番線から発車させている。4〜7番線の使い分けは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.426〜427「主な駅のご案内」（構内図・のりば案内）', '']],
    },
    青森: {
      conn: 'bridge',
      building: { style: 'modern', title: '青森駅', sub: '4代目駅舎（1959年）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }],
      names: { 1: '東北線', 2: '東北線', 3: '奥羽線', 4: '奥羽線', 5: '奥羽線', 6: '津軽線' },
      rule: (tr) => {
        if (/津軽/.test(tr.name)) return 6;
        if (/奥羽|つがる|白鳥|日本海|あけぼの|いなほ|むつ|つばさ|津軽|五能/.test(tr.name)) return [3, 4, 5];
        return [1, 2];
      },
      notices: ['ホームへは本屋跨線橋。北の桟橋跨線橋は青函連絡船の第1・第2乗船口へ', '連絡船との乗りかえ標準時分は 東北線・奥羽線・津軽線とも20分'],
      facts: '島式3面6線。1・2番線が東北線、3〜5番線が奥羽線、6番線が津軽線。駅の北に青函連絡船の岸壁と自動車航送の待合室があった。',
      guess: '番線の割当と跨線橋は時刻表 1980年10月号の構内図どおり。ホームの長さなどは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', ''], ['Wikipedia「青森駅」（駅舎・連絡船）', 'https://ja.wikipedia.org/wiki/青森駅']],
    },
    岡山: {
      conn: 'bridge',
      building: { style: 'modern', title: '岡山駅', sub: '新幹線開業（1972年）のころの駅舎' },
      rows: [{ i: [5, 6] }, { i: [7, 8] }, { i: [10, 11] }, { i: [12, 13] }, { i: [14, 15] }],
      names: { 5: '山陽線 下り', 6: '山陽線 下り', 7: '伯備線', 8: '赤穂線', 10: '宇野線', 11: '宇野線', 12: '山陽線 上り', 13: '山陽線 上り', 14: '津山線', 15: '吉備線' },
      rule: (tr) => {
        if (/伯備|やくも|伯耆|おき/.test(tr.name)) return 7;
        if (/赤穂/.test(tr.name)) return 8;
        if (/宇野|鷲羽|瀬戸/.test(tr.name)) return [10, 11];
        if (/津山|砂丘|みまさか/.test(tr.name)) return 14;
        if (/吉備/.test(tr.name)) return 15;
        return tr.dir === 'up' ? [12, 13] : [5, 6];
      },
      notices: ['新幹線ホーム（1〜4番線）は3階', '在来線は連絡跨線橋と連絡地下道でつながる', '9番線（伯備線）は8番線ホームの切欠きで、再現していない'],
      facts: '在来線は5〜15番線。5・6番線が山陽線下り、7・9番線が伯備線、8番線が赤穂線、10・11番線が宇野線、12・13番線が山陽線上り、14番線が津山線、15番線が吉備線。新幹線は1・2番線が下り、3・4番線が上り。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。ホームの組み合わせは構内図からの読み取りで、9番線は省略',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', '']],
    },
    広島: {
      conn: 'under',
      building: { style: 'modern', title: '広島駅', sub: '1965年の駅ビル（広島ステーションビル）' },
      rows: [{ s: [1] }, { i: [2, 3] }, { i: [4, 5] }, { i: [6, 7] }, { i: [8, 9] }],
      names: { 1: '山陽線 下り', 2: '山陽線 下り', 3: '山陽線 上り・下り・呉線', 4: '山陽線 上り・下り・呉線', 5: '山陽線 上り・下り・呉線', 6: '山陽線 上り・呉線', 7: '山陽線 上り・呉線・芸備線', 8: '芸備線', 9: '芸備線' },
      rule: (tr) => {
        if (/芸備|ちどり|みよし|たいしゃく/.test(tr.name)) return [8, 9];
        if (/呉|安芸/.test(tr.name)) return [3, 4, 5, 6, 7];
        return tr.dir === 'up' ? [3, 4, 5, 6, 7] : [1, 2, 3];
      },
      notices: ['新幹線ホーム（11〜14番線）は3階、在来線の北側', 'ホームへは地下自由通路・地下道と連絡跨線橋', '1番線は駅舎（南口）側の単式ホーム'],
      facts: '在来線は1〜9番線。1・2番線が山陽線下り、3〜5番線が山陽線上下と呉線、6・7番線が山陽線上りと呉線（7番線は芸備線も）、8・9番線が芸備線。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。同じ線の中での使い分けは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', '']],
    },
    小倉: {
      conn: 'under',
      building: { style: 'modern', title: '小倉駅', sub: '3代目駅舎（1958年）' },
      rows: [{ i: [1, 2] }, { i: [3, 4] }, { i: [5, 6] }, { i: [7, 8] }],
      names: { 1: '日豊線・日田彦山線 下り', 2: '日豊線・日田彦山線 下り', 3: '日豊線・日田彦山線 上り', 4: '日豊線・日田彦山線 上り', 5: '鹿児島線 下り・日豊線折返し', 6: '鹿児島線 下り・日豊線折返し', 7: '鹿児島線 上り・日豊線折返し', 8: '鹿児島線 上り・日豊線折返し' },
      rule: (tr) => {
        if (/日豊|日田彦山|田川|添田|にちりん|彗星|富士|日南|高千穂|ゆのか|べっぷ|くにさき|ひこさん|みどり|ぶんご|ゆふ|やまびこ/.test(tr.name)) return tr.dir === 'up' ? [3, 4] : [1, 2];
        return tr.dir === 'up' ? [7, 8] : [5, 6];
      },
      notices: ['新幹線ホーム（11〜14番線）は3階、在来線の北側', 'ホームどうしは3本の連絡通路でつながる'],
      facts: '在来線は4面8線。1・2番線が日豊線・日田彦山線下り、3・4番線が同上り、5・6番線が鹿児島線下り、7・8番線が鹿児島線上り（5〜8番線は日豊線の折返しも）。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。ホームの組み合わせは構内図からの読み取り',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', '']],
    },
    仙台: {
      conn: 'bridge',
      building: { style: 'modern', title: '仙台駅', sub: '4代目駅舎（1977年）・2階に橋上コンコース' },
      rows: [{ s: [1] }, { i: [2, 3] }, { i: [4, 5] }, { i: [6, 7] }],
      names: { 1: '東北線 下り', 2: '東北線 下り・上り・常磐線 上り', 3: '東北線 下り・上り・常磐線 上り', 4: '東北線 上り', 5: '東北線 下り・上り・常磐線 上り・仙山線 上り', 6: '東北線 下り・上り・仙山線', 7: '東北線 下り・上り・仙山線' },
      rule: (tr) => {
        if (/仙石/.test(tr.name)) return null;
        if (/仙山|あおば|仙山/.test(tr.name)) return [5, 6, 7];
        if (/常磐|ひたち|ゆうづる|ときわ/.test(tr.name)) return [2, 3, 5];
        return tr.dir === 'up' ? [2, 3, 4, 5] : [1, 2, 3];
      },
      notices: ['ホームへは2階の連絡跨線橋（中央口・コンコース）から', '仙石線は駅の北東の別ホーム（このウォークでは扱わない）', '東北新幹線は1982年開業で、1981年はまだ工事中'],
      facts: '駅舎側の単式ホーム（1番線）と島式3面（2〜7番線）。1番線が東北線下り、2・3番線が東北線上下と常磐線上り、4番線が東北線上り、5番線は仙山線上りも、6・7番線が東北線上下と仙山線。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。同じ線の中での使い分けは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', '']],
    },
    函館: {
      conn: 'bridge',
      building: { style: 'concrete', title: '函館駅', sub: '3代目駅舎（1942年）' },
      rows: [{ s: [0] }, { i: [1, 2] }, { i: [3, 4] }],
      names: { 0: '江差線', 1: '函館線 普通列車', 2: '函館線 普通列車', 3: '函館線 特急・急行列車', 4: '函館線 特急・急行列車' },
      rule: (tr) => {
        if (/江差|松前/.test(tr.name)) return 0;
        return FASTT(tr) || tr.type === 'bluetrain' ? [3, 4] : [1, 2];
      },
      notices: ['ホームから乗船通路を通って青函連絡船の第1・第2乗船口へ', '連絡船との乗りかえ標準時分は 函館線・江差線とも20分'],
      facts: '0番線が江差線、1・2番線が函館線の普通列車、3・4番線が函館線の特急・急行。ホームの先は連絡船の乗船通路につながっていた。',
      guess: '番線の割当は時刻表 1980年10月号の「のりば案内」どおり。0番線を駅舎側の単式ホームとしたのは推定',
      sources: [['JTB『時刻表復刻版』1980年10月号 p.428〜430「主な駅のご案内」（構内図・のりば案内）', '']],
    },
  },
  LANDMARKS: {
    原宿: { wall: ['#efe8d8', 'stucco'], roof: ['#3f4a4f', 'corrugated'], kind: 'gable', axis: 'z', rise: 0.42, timber: true, spire: 'center', H: 4.6, note: '1924年の木造駅舎（英国風のハーフティンバー・屋根の中央に時計付きの尖塔）' },
    国立: { wall: ['#f1ece2', 'stucco'], roof: ['#b5442e', 'kawara'], kind: 'gable', axis: 'z', rise: 1.05, roundWin: 'half', H: 4.4, note: '1926年の駅舎（赤い大きな三角屋根と半円の窓）' },
    大社: { wall: ['#5a3a24', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'irimoya', rise: 0.62, over: 1.4, porchGable: true, chigi: true, lower: ['#4a3524', 1.1], H: 5.0, note: '1924年の駅舎（出雲大社を思わせる入母屋の瓦屋根と千木）' },
    奈良: { wall: ['#f1ece2', 'stucco'], roof: ['#3f4448', 'kawara'], kind: 'pyramid', rise: 0.75, sorin: true, porch: { pillars: 4, w: 7, d: 3.4, white: true }, H: 6.0, note: '1934年の駅舎（寺院風の方形屋根と相輪、4本柱の車寄せ）' },
    日光: { wall: ['#f4f1ea', 'siding'], roof: ['#5f6f6c', 'corrugated'], kind: 'hip', rise: 0.42, floors: 2, porch: { pillars: 4, round: true, white: true, flat: true, w: 9, d: 3.2 }, fgs: [{ w: 4.5, rise: 0.6, clock: true, white: true }], H: 7.2, note: '1912年の白い洋風木造駅舎（屋根の上に時計の小さな三角、列柱の車寄せ）' },
    門司港: { wall: ['#d9c9a8', 'stucco'], roof: ['#3f5a50', 'corrugated'], kind: 'hip', rise: 0.45, floors: 2, dormer: true, twinDomes: true, H: 8.0, note: '1914年の駅舎（左右対称、緑の角ドーム2つと中央の時計）' },
    鎌倉: { wall: ['#f1ece2', 'stucco'], roof: ['#a8452e', 'kawara'], kind: 'gable', rise: 0.42, fgs: [{ x: -4.5, w: 6, rise: 0.9 }], clockTower: true, H: 4.6, note: '1916年の洋風木造駅舎（左に大きな三角の玄関、屋根の中央にとんがり帽子の時計塔）' },
    二条: { wall: ['#efe8d8', 'stucco'], roof: ['#3f4448', 'kawara'], kind: 'irimoya', rise: 0.55, over: 1.0, floors: 2, timber: true, porchGable: true, H: 6.8, note: '1904年の木造2階建て駅舎（反りのある瓦の入母屋、寺社風の大きな車寄せ）' },
    長野: { wall: ['#e9e4d8', 'stucco'], roof: ['#3f4a4f', 'kawara'], kind: 'irimoya', rise: 0.6, over: 1.2, floors: 2, porchGable: true, fgs: [{ w: 9, rise: 0.6, clock: true }], timber: true, H: 7.6, note: '1936年の仏閣型駅舎（善光寺を思わせる大屋根、大破風の丸時計、唐破風の玄関）' },
    琴平: { lat: 34.2, wall: ['#f1ece2', 'stucco'], roof: ['#9a3a2a', 'kawara'], kind: 'hip', rise: 0.42, fgs: [{ w: 6, rise: 1.15, white: true }], porch: { pillars: 4, round: true, white: true, flat: true, w: 7, d: 3 }, H: 5.4, note: '1936年の洋風木造駅舎（赤い屋根から突き出る白い大三角、太い白柱4本の車寄せ）' },
    両国: { wall: ['#d8d0bd', 'stucco'], roof: ['#9ca3af', 'stucco'], kind: 'flat', floors: 2, archWin: true, H: 10, note: '1929年の鉄筋コンクリート2階建て駅舎（正面の大きなアーチ窓と時計）' },
    下関: { wall: ['#efe8d8', 'stucco'], roof: ['#2563eb', 'corrugated'], kind: 'gable', axis: 'z', rise: 0.62, porch: { flat: true, w: 12, d: 2.6 }, H: 5.6, note: '1942年の駅舎（鮮やかな青い大三角屋根と白い妻壁）' },
    小樽: { wall: ['#cfc8b6', 'stucco'], floors: 2, modern: { win: 'grid', center: { w: 13, extra: 2.6, clock: true }, canopy: 'deep' }, tallWins: 3, note: '1934年の鉄筋コンクリート駅舎（上野駅に似た左右対称、中央の3連の高い窓と丸時計）' },
    // ---- 表（ユーザーが別のAIで集めた写真の説明、12/15）から。写真はこちらで開けないので形は説明から推定。x・side の左右は駅前から見た向き（コードで反転） ----
    盛岡: { wall: ['#d6d3c4', 'stucco'], floors: 4, modern: { win: 'ribbon', band: '#e0b020', canopy: 'long', roofSign: '#1d4ed8' }, note: '1981年4月完成の高架一体の駅舎（屋上の縁の黄色い帯と連続窓）' },
    秋田: { wall: ['#cfc8bb', 'stucco'], floors: 2, modern: { win: 'louver', canopy: 'long', roofSign: '#b91c1c' }, note: '1961年の民衆駅（2階の細かい縦ルーバー、屋上の看板）' },
    山形: { wall: ['#8a4a35', 'stucco'], floors: 2, modern: { win: 'grid', frame: '#f4f1ea', tower: { side: -1, w: 5, extra: 3, white: true }, canopy: 'long', roofSign: '#1d4ed8' }, note: '1967年の民衆駅（赤茶のタイルと白い窓わく、左端の白い塔屋）' },
    福島: { lat: 37.8, wall: ['#e9e6df', 'stucco'], floors: 2, modern: { win: 'grid', canopy: 'deep', roofSign: '#c81e1e' }, note: '1962年の駅舎（平たい箱型、深い庇、屋上の赤い駅名）' },
    水戸: { wall: ['#c9c6bd', 'stucco'], floors: 2, modern: { win: 'ribbon', canopy: 'long', roofSign: '#1d4ed8' }, note: '1956年の駅舎（2階に観光デパート、横に続く窓）' },
    宇都宮: { wall: ['#eeeeea', 'stucco'], floors: 3, modern: { win: 'ribbon', canopy: 'long', roofSign: '#15803d' }, note: '1980年完成の白く長い駅ビル（連続窓）' },
    前橋: { wall: ['#f1ece2', 'stucco'], roof: ['#3f4a4f', 'kawara'], kind: 'gable', rise: 0.42, fgs: [{ x: -5, w: 4.5, rise: 1.3 }, { x: 5, w: 6, rise: 0.75, win: 'half' }], H: 4.8, note: '1927年の洋風木造駅舎（左に高い玄関の塔、右に半円窓の破風）' },
    浦和: { wall: ['#f1f1ee', 'stucco'], floors: 2, modern: { win: 'grid', canopy: 'long', canopyColor: '#2f7a4a', roofSign: '#1d4ed8' }, note: '1967年の白い箱型2階建て駅舎（並んだ四角窓と緑の帯の庇）' },
    千葉: { wall: ['#e9e6df', 'stucco'], floors: 6, modern: { win: 'ribbon', tower: { side: 1, w: 6, extra: 3.3, sign: true }, canopy: 'long' }, note: '1963年の駅ビル（右端の一段高い塔屋に動輪と駅名、各階の横連窓）' },
    横浜: { wall: ['#ecebe6', 'stucco'], floors: 9, modern: { win: 'ribbon', canopy: 'long', roofSign: '#1d4ed8' }, note: '1980年11月開業の東口駅ビル（上の階の横連窓、下は白い壁）' },
    新潟: { wall: ['#e9e6df', 'stucco'], floors: 4, modern: { win: 'grid', canopy: 'long', roofSign: '#1d4ed8', roofClock: true }, note: '1958年の万代口駅舎（横に長い箱型、細かい格子窓、屋上の駅名と時計）' },
    富山: { wall: ['#d8cbb0', 'stucco'], floors: 2, modern: { win: 'few', canopy: 'long', roofSign: '#1d4ed8' }, note: '1952年の駅舎（窓の少ない横長のデパート駅舎）' },
    金沢: { wall: ['#efede8', 'stucco'], floors: 2, modern: { win: 'ribbon', step: { side: 1, floors: 2 }, canopy: 'long', roofSign: '#1d4ed8', signX: -0.5 }, note: '1954年の駅舎（左2階・右4階の段ちがいの白いビル）' },
    福井: { wall: ['#e2e0da', 'stucco'], floors: 3, modern: { win: 'ribbon', canopy: 'long', roofSign: '#1d4ed8' }, note: '1952年の駅舎（横長3階建て、各階の横連窓）' },
    甲府: { wall: ['#e9e4d8', 'siding'], roof: ['#4b5563', 'kawara'], kind: 'gable', rise: 0.38, porch: { rise: 0.45 }, H: 4.4, note: '1928年ごろの木造平屋駅舎（中央の三角破風の車寄せ）' },
    岐阜: { wall: ['#cfcac0', 'stucco'], floors: 2, modern: { win: 'ribbon', center: { w: 10, extra: 2.4, clock: true }, canopy: 'long' }, note: '1959年の民衆駅（中央の屋上が一段高く時計と駅名）' },
    静岡: { wall: ['#e4e2dc', 'stucco'], floors: 7, modern: { win: 'grid', center: { w: 9, extra: 3 }, canopy: 'long' }, note: '1981年10月開業の7階建て駅ビル（屋上の塔屋）' },
    津: { wall: ['#ece4cc', 'stucco'], floors: 3, modern: { win: 'grid', tower: { side: -1, w: 4, extra: 2.4 }, tower2: true, canopy: 'long', roofSign: '#1d4ed8' }, note: '1973年の民衆駅ビル（両端の塔屋と並んだ四角窓）' },
    大津: { wall: ['#e8e0cc', 'stucco'], floors: 3, modern: { win: 'louver', canopy: 'long', roofSign: '#1d4ed8' }, note: '1975年の駅ビル（2・3階を縦格子でおおった箱型）' },
    神戸: { wall: ['#7a4a32', 'stucco'], floors: 2, modern: { win: 'grid', frame: '#f4f1ea', center: { w: 14, extra: 3.4, clock: true }, canopy: 'deep' }, tallWins: 5, note: '1934年の駅舎（中央が高く立ち上がり、白い5連の縦長窓と丸時計）' },
    三ノ宮: { wall: ['#ece6d6', 'stucco'], floors: 11, modern: { win: 'grid', tower: { side: -1, w: 4, extra: 3, white: true }, canopy: 'long', roofSign: '#1d4ed8' }, note: '1981年3月開業の高層駅ビル（左端の白い縦長の塔屋と並んだ小窓）' },
    和歌山: { wall: ['#efede8', 'stucco'], floors: 5, modern: { win: 'few', ribs: true, canopy: 'long', roofSign: '#1d4ed8' }, note: '1968年の百貨店型駅ビル（窓の少ない白い箱、左半分の縦ストライプ）' },
    鳥取: { wall: ['#ecebe6', 'stucco'], floors: 2, modern: { win: 'ribbon', frame: '#1f2937', canopy: 'long', roofSign: '#1d4ed8' }, note: '1978年の高架駅舎（白い2階建て、黒わくの帯窓）' },
    松江: { wall: ['#f1f1ee', 'stucco'], floors: 2, modern: { win: 'ribbon', canopy: 'long', roofSign: '#1d4ed8' }, note: '1978年の高架駅舎（白い横長2階建て、全長の庇）' },
    山口: { wall: ['#8a4a35', 'stucco'], floors: 2, modern: { win: 'few', glassCenter: true, canopy: 'thick', roofSign: '#7a2b22' }, note: '1978年の駅舎（赤茶タイルの壁と中央のガラスの玄関を厚い大屋根がおおう）' },
    徳島: { wall: ['#f1f1ee', 'stucco'], floors: 2, modern: { win: 'few', canopy: 'long', roofSign: '#1d4ed8' }, note: '1936年の白い横長の低い駅舎' },
    高松: { lat: 34.3, wall: ['#cfcfc8', 'stucco'], floors: 4, modern: { win: 'grid', frame: '#f4f1ea', canopy: 'long', roofSign: '#1d4ed8' }, note: '1959年の駅舎（宇高連絡船につながる、白い格子わくの横長4階建て）' },
    松山: { wall: ['#9ec5d6', 'stucco'], floors: 2, modern: { win: 'slit', canopy: 'deep', roofSign: '#b91c1c' }, note: '1953年の駅舎（水色の壁、2階の縦長のすき間窓、深い庇。三角屋根はまだない）' },
    高知: { wall: ['#efede8', 'stucco'], floors: 2, modern: { win: 'ribbon', step: { side: -1, floors: 1, w: 6 }, canopy: 'long', roofSign: '#1d4ed8' }, note: '1971年の駅舎（細長い白壁2階建て、左端だけ一段高い）' },
    佐賀: { wall: ['#8a6a50', 'stucco'], floors: 2, modern: { win: 'ribbon', canopy: 'deep', roofSign: '#1d4ed8' }, note: '1976年の高架駅舎（2階の連続窓、前へ突き出た平屋根の車寄せ）' },
    長崎: { wall: ['#f4f1ea', 'stucco'], roof: ['#5f6f6c', 'corrugated'], kind: 'gable', axis: 'z', rise: 0.55, clockGable: true, porch: { flat: true, w: 14, d: 2.4 }, H: 5.6, note: '1949年の駅舎（正面を向いた大きな白い三角屋根と丸時計）' },
    熊本: { wall: ['#ece6d6', 'stucco'], floors: 3, modern: { win: 'grid', center: { w: 10, extra: 2.4, clock: true }, canopy: 'long' }, note: '1958年の駅舎（白い横長3階建て、中央の玄関の上が高く時計と駅名）' },
    大分: { wall: ['#e6dcc0', 'stucco'], floors: 3, modern: { win: 'grid', canopy: 'long', roofSign: '#1d4ed8' }, note: '1958年の駅ビル（クリーム色の横長3階建て、並んだ四角窓）' },
    宮崎: { wall: ['#f4f1ea', 'stucco'], floors: 1, modern: { win: 'grid', center: { w: 9, extra: 2.2, clock: true }, band: '#1d4ed8', canopy: 'long' }, note: '1938年の白い平屋駅舎（中央が一段高く駅名と時計、駅前のヤシ並木）' },
    西鹿児島: { wall: ['#e9e4d8', 'stucco'], floors: 2, modern: { win: 'grid', center: { w: 10, extra: 3.2 }, canopy: 'deep' }, tallWins: 4, note: '1931年の駅舎（高く堂々とした中央の玄関棟に縦長窓、円形広場のヤシ）' },
    鹿児島: { lat: 31.6, wall: ['#b89a5a', 'stucco'], floors: 2, modern: { win: 'ribbon', canopy: 'long', roofSign: '#1d4ed8' }, note: '1976年の駅舎（2階の大きな連続ガラス窓と黄土色のタイル）' },
    室蘭: { wall: ['#f4f1ea', 'siding'], roof: ['#4a5a6a', 'corrugated'], kind: 'hip', rise: 0.42, floors: 2, dormer: true, porchGable: true, porchClock: true, H: 7.0, note: '1912年の木造2階建ての洋館（寄棟の三角ドーマー2つ、丸時計の破風の車寄せ）' },
    函館: { wall: ['#f1ece2', 'stucco'], roof: ['#4b5563', 'corrugated'], kind: 'gable', rise: 0.38, floors: 2, fgs: [{ w: 11, rise: 0.55, clock: 'blue', white: true }], porch: { flat: true, w: 18, d: 2.6 }, H: 7.2, note: '1942年の大きな木造駅舎（中央の白い大三角に青い大時計、長い庇）' },
    高尾: { wall: ['#3b2a1c', 'siding'], roof: ['#4f6658', 'corrugated'], kind: 'irimoya', rise: 0.55, over: 1.1, porchGable: true, fgs: [{ w: 7, rise: 0.6 }], H: 4.6, note: '1927年の社寺風の木造駅舎（二重の破風と銅板の屋根）' },
    大磯: { wall: ['#f4f1ea', 'stucco'], roof: ['#a8452e', 'kawara'], kind: 'gable', rise: 0.38, fgs: [{ x: 5, w: 6, rise: 0.95, win: 'slits', white: true }], H: 4.4, note: '1925年の洋館風の木造駅舎（右に白い大三角と3本の細窓、赤い洋瓦）' },
    南甲府: { wall: ['#efe6cf', 'stucco'], floors: 2, modern: { win: 'grid', center: { w: 8, extra: 2.2 }, canopy: 'deep' }, archWin: 'small', note: '1928年の旧身延鉄道本社をかねた駅舎（城館風の中央、アーチ窓）' },
    姨捨: { wall: ['#f4f1ea', 'siding'], roof: ['#4b5563', 'corrugated'], kind: 'hip', rise: 0.5, fgs: [{ x: -4, w: 6, rise: 0.6 }], H: 3.9, note: '1934年の山腹の木造駅舎（半切妻の屋根の組み合わせ）' },
    奈良井: { wall: ['#6e4a2e', 'siding'], roof: ['#8a2b22', 'corrugated'], kind: 'gable', rise: 0.38, porch: { rise: 0.5 }, H: 4.0, note: '1909年の宿場町の木造駅舎（赤い切妻屋根と三角の車寄せ）' },
    高山: { wall: ['#e9dcbc', 'stucco'], floors: 2, modern: { win: 'tall', center: { w: 9, extra: 1.6 }, canopy: 'long' }, note: '1934年の大型木造2階建て（ビル風の箱型、2階の縦長窓、長い庇）' },
    亀崎: { wall: ['#4a3524', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'hip', rise: 0.36, over: 1.0, porch: { rise: 0.3 }, H: 4.0, note: '明治の木造駅舎（国鉄最古級、瓦の寄棟と茶色の板張り）' },
    香呂: { wall: ['#efe8d8', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'hip', rise: 0.34, porch: { rise: 0.45, w: 4 }, H: 4.0, note: '1894年の木造平屋（なだらかな瓦の寄棟と小さな三角の車寄せ）' },
    美袋: { wall: ['#6e4a2e', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'gable', rise: 0.36, porch: { rise: 0.45, w: 4 }, H: 4.0, note: '1925年の大正の木造駅舎（瓦の切妻と茶色の板壁）' },
    尾道: { wall: ['#f1ece2', 'stucco'], roof: ['#3f4448', 'kawara'], kind: 'hip', rise: 0.32, fgs: [{ w: 8, rise: 0.4 }], lower: ['#8a8378', 1.0], H: 4.2, note: '1928年の和洋折衷の木造駅舎（横に長い瓦屋根、中央が一段高い）' },
    御来屋: { wall: ['#4a3524', 'siding'], roof: ['#8a4a30', 'kawara'], kind: 'gable', rise: 0.38, veranda: true, H: 4.0, note: '1902年の山陰最古の木造駅舎（赤茶の瓦の切妻、長い軒の庇）' },
    善通寺: { wall: ['#efe6cf', 'stucco'], roof: ['#4b5563', 'kawara'], kind: 'gable', rise: 0.38, porchGable: true, fgs: [{ x: 6, w: 5, rise: 0.7, timber: true }], H: 4.4, note: '1922年の木造駅舎（中央の大きな三角の車寄せ、右の木骨の妻）' },
    折尾: { wall: ['#e8cfc4', 'siding'], roof: ['#4b5563', 'corrugated'], kind: 'hip', rise: 0.4, floors: 2, fgs: [{ w: 5, rise: 0.5, clock: true, white: true }], porch: { round: true, white: true, flat: true, w: 6, d: 3 }, H: 7.0, note: '1916年の洋風木造2階建て（玄関の上の丸時計の破風、円柱の車寄せ）' },
    直方: { wall: ['#f4f1ea', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'hip', rise: 0.42, floors: 2, clerestory: true, porch: { round: true, white: true, rise: 0.4, w: 6 }, H: 6.8, note: '1910年の大きな洋風木造駅舎（瓦の2段の寄棟、円柱の三角破風の車寄せ）' },
    鳥栖: { wall: ['#efe6cf', 'siding'], roof: ['#4b5563', 'corrugated'], kind: 'hip', rise: 0.36, clerestory: true, porch: { rise: 0.38, w: 8, d: 3.2 }, H: 4.8, note: '1903年の大きな洋風木造駅舎（高窓のある2段の屋根、広い三角の車寄せ）' },
    肥前浜: { wall: ['#f4f1ea', 'stucco'], roof: ['#4b5563', 'kawara'], kind: 'hip', rise: 0.5, lower: ['#a98c6a', 1.1], porch: { x: 4, rise: 0.45, w: 4 }, H: 4.0, note: '1930年の木造駅舎（大きな半切妻の屋根、右の2本柱の三角の車寄せ）' },
    上熊本: { wall: ['#4a3524', 'siding'], roof: ['#4b5563', 'corrugated'], kind: 'hip', rise: 0.36, porch: { round: true, rise: 0.75, w: 5 }, H: 4.4, note: '1913年の木造駅舎（横長の寄棟と中央の急な三角の車寄せ）' },
    三角: { wall: ['#f4f1ea', 'stucco'], roof: ['#3f4448', 'kawara'], kind: 'hip', rise: 0.38, fgs: [{ w: 5.5, rise: 1.25, white: true, finial: true }], timber: true, H: 4.6, note: '1903年の木造駅舎（瓦屋根の中央に教会風の急な白い三角と尖塔）' },
    嘉例川: { wall: ['#3a2c22', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'gable', rise: 0.38, porch: { x: 4, rise: 0.3, w: 7, d: 3.4 }, H: 4.0, note: '1903年の鹿児島最古の木造駅舎（無塗装の杉板、瓦の切妻、右の深い車寄せ）' },
    大隅横川: { wall: ['#4a3524', 'siding'], roof: ['#3f4448', 'kawara'], kind: 'gable', rise: 0.38, porch: { x: 3, rise: 0.3, w: 6, d: 3 }, H: 4.0, note: '1903年の木造駅舎（嘉例川駅の兄弟、茶色の板壁と瓦の車寄せ）' },
  },
}; })();
