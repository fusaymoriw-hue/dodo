// 昭和56年 乗り鉄クイズ（収録データから毎回ちがう10問を自動出題）
(function () {
  'use strict';

  const DATA = window.JNR_1981_DATA;
  if (!DATA) return;

  const QUESTIONS = 10;
  const rand = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[rand(a.length)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const railLines = DATA.lines.filter((l) => l.cat !== 'ferry');
  const spLines = railLines.filter((l) => /^sp/.test(l.cat));
  const FATE = { jr: 'JR線として引き継がれた', bus: '廃止されてバスに転換', third: '第三セクター鉄道に転換' };

  // 同じ地域の路線をなるべく混ぜた4択をつくる
  const distractLines = (ans, n, filter) => {
    const pool = railLines.filter((l) => l.id !== ans.id && l.name !== ans.name && (!filter || filter(l)));
    const same = shuffle(pool.filter((l) => l.region === ans.region));
    const other = shuffle(pool.filter((l) => l.region !== ans.region));
    return same.concat(other).slice(0, n);
  };


  // 『時刻表復刻版』1980年10月号「今月のトピックス」「特急運転系統図」から（1980年10月1日の全国ダイヤ改正）
  const FACTS = [
    { q: '1980年10月の改正で、新幹線の東京〜博多は最速何時間何分になった？', a: '6時間40分', d: ['6時間56分', '7時間20分', '5時間55分'], note: '三原〜博多間の速度制限が解除されて16分スピードアップ（時刻表復刻版 1980年10月号「今月のトピックス」）。' },
    { q: '1980年10月の改正で「ひかり」が新しく停まるようになった駅はどれ？', a: '浜松', d: ['熱海', '三島', '米原'], note: '小田原・浜松・豊橋・岐阜羽島に「ひかり」が停車するようになった（「今月のトピックス」）。' },
    { q: '1980年10月1日、「こだま」に誕生したものは？', a: '禁煙車', d: ['食堂車', '2階建て車両', 'ビュフェ'], note: '「こだま」の16号車が禁煙車に。「ひかり」の1号車禁煙車も10月1日から（「今月のトピックス」）。' },
    { q: '1980年10月、千歳線・室蘭本線の電化で旭川〜札幌〜室蘭に新設されたエル特急は？', a: 'ライラック', d: ['いしかり', 'すずらん', 'おおぞら'], note: '空港に直結した千歳空港駅もでき、空港〜札幌は35分に（「今月のトピックス」）。' },
    { q: '1980年10月、首都圏で始まった「分離運転」はどの線とどの線？', a: '東海道線と横須賀線', d: ['中央線と総武線', '京浜東北線と山手線', '東北線と高崎線'], note: 'あわせて横須賀線と総武快速線の直通運転が始まった（「今月のトピックス」）。' },
    { q: '1980年10月1日から、特急券・寝台券などの指定券は乗る日の何日前から買えるようになった？', a: '1か月前', d: ['1週間前', '2週間前', '2か月前'], note: '従来の1週間前発売から1か月前発売に変更（「今月のトピックス」）。' },
    { q: '1980年11月26日、工事のために新幹線のどの区間が半日運休した？', a: '東京〜新大阪', d: ['新大阪〜岡山', '岡山〜博多', '東京〜名古屋'], note: '1981年も1月・2月などに「半日運休日」があった（「今月のトピックス」）。' },
    { q: '時刻表の列車番号の末尾「M」は何を表す？', a: '電車', d: ['急行', '臨時列車', '気動車'], note: 'Dは気動車。時刻表の「いろいろな記号の説明」より。' },
    { q: '国鉄の時刻表で、上り列車の列車番号はふつう？', a: '偶数', d: ['奇数', '100番台', '1000番台'], note: '下りは奇数、上りは偶数（時刻表の「掲載の仕方」より）。' },
    { q: '1980年10月の特急運転系統図に載っている、東京〜宮崎の寝台特急は？', a: '富士', d: ['さくら', 'はやぶさ', 'みずほ'], note: '富士は1980年10月から東京〜宮崎に短縮。日本最長距離列車ははやぶさ（東京〜西鹿児島）に。' },
    { q: '上野〜青森を常磐線経由で結んでいた特急は？', a: 'みちのく', d: ['はつかり', 'やまびこ', 'つばさ'], note: '1980年10月の特急運転系統図より。昼行の常磐線経由で、1982年の東北新幹線開業で廃止。' },
    { q: '1980年10月、国鉄の普通運賃で東京〜大阪（営業キロ556.4km）はいくら？', a: '5,700円', d: ['4,200円', '6,400円', '3,300円'], note: '時刻表復刻版 1980年10月号 p.381「鉄道普通旅客運賃表」の541〜560kmの欄。特急料金は別に2,400円（p.384）。' },
    { q: '1980年10月、青函連絡船（青森〜函館）の運賃は？', a: '1,300円', d: ['340円', '860円', '2,200円'], note: '時刻表復刻版 1980年10月号 p.381「連絡船普通旅客運賃表」。宇高は340円、仁堀は860円、宮島は120円。' },
    { q: '1980年10月、新幹線の東京〜博多の特急料金（指定席）は？', a: '7,000円', d: ['4,200円', '5,700円', '3,200円'], note: '時刻表復刻版 1980年10月号 p.382「新幹線各駅間の運賃・特急料金早見表」。運賃は9,000円。' },
    { q: '1980年10月、寝台特急のB寝台（客車二段式）の寝台料金は？', a: '4,500円', d: ['3,500円', '7,000円', '8,000円'], note: '時刻表復刻版 1980年10月号 p.385の寝台料金表。客車三段式は3,500円、A寝台下段は8,000円。' },
    { q: '1980年10月のきまりで、営業キロ100kmまでの乗車券の有効期間は？', a: '発売当日だけ', d: ['2日', '3日', '1週間'], note: '時刻表復刻版 1980年10月号 p.391「きっぷの有効日数」。101km以上は200kmまで2日、以後200kmごとに1日ずつ増える。' },
    { q: '1980年10月のきまりで、小学生の運賃・特急料金はおとなの何分の何？', a: '半額（5円の端数は切り捨て）', d: ['3分の2', '4分の3', 'おとなと同じ'], note: '時刻表復刻版 1980年10月号 p.391「おとなとこども」。グリーン料金・寝台料金はおとなと同じ額。' },
    { q: '1980年10月、国鉄の入場券（おとな）はいくら？', a: '100円', d: ['30円', '50円', '120円'], note: '時刻表復刻版 1980年10月号 p.395「入場券」。こどもは50円、1か月の定期入場券は3,000円。' },
    { q: '1980年10月、急行券の料金で201km以上はいくら？', a: '900円', d: ['500円', '700円', '1,200円'], note: '時刻表復刻版 1980年10月号 p.393「急行料金」。100kmまで500円、200kmまで700円。' },
    { q: '1980年10月、宇高連絡船のホーバークラフトに乗るのに運賃のほかに必要だったのは？', a: '急行券（1,000円）', d: ['特急券（1,200円）', '寝台券（2,000円）', '何もいらない'], note: '時刻表復刻版 1980年10月号 p.393「連絡船の急行券（宇高ホーバー券）」。船便を指定して発売。' },
    { q: '1980年10月、東京の山手線内を自由に乗り降りできる「山手線内均一定期券」1か月の値段は？', a: '11,400円', d: ['3,000円', '6,300円', '22,690円'], note: '時刻表復刻版 1980年10月号 p.395「定期券」。' },
    { q: '1980年10月のきまりで、特急・急行が到着予定より何時間以上おくれると特急料金・急行料金が全額払いもどしになった？', a: '2時間', d: ['30分', '1時間', '3時間'], note: '時刻表復刻版 1980年10月号 p.399「事故などで列車がおくれた時」。新幹線も同じ。' },
    { q: '1980年10月号の「記念スタンプ設置駅一覧」。米坂線・手ノ子駅のスタンプは、どこの駅で保管されていた？', a: '羽前椿', d: ['今泉', '小国', '米沢'], note: '時刻表復刻版 1980年10月号「記念スタンプ設置駅一覧」。盛線の綾里・甫嶺・吉浜のスタンプも、いずれも盛駅で保管だった。' },
    { q: '1980年10月号の「記念スタンプ設置駅一覧」で、「夏期のみ」と書かれていた羽越本線の駅は？', a: '間島', d: ['村上', 'あつみ温泉', '象潟'], note: '時刻表復刻版 1980年10月号「記念スタンプ設置駅一覧」の羽越本線の欄に「間島（夏期のみ）」とある。' },
    { q: '1980年10月号の「記念スタンプ設置駅一覧」で、国鉄の航路のうちスタンプが「連絡船全便」に置かれていたのは青函・宇高と、あとひとつは？', a: '宮島航路', d: ['仁堀航路', '大島航路', '関門航路'], note: '時刻表復刻版 1980年10月号「記念スタンプ設置駅一覧」。宮島航路は宮島桟橋と連絡船全便。' },
    { q: '1980年10月、千歳空港〜札幌の「エアポートシャトルきっぷ」（特急・急行の自由席に乗れる）のねだんは？', a: '800円', d: ['380円', '1,200円', '1,600円'], note: '時刻表復刻版 1980年10月号 p.398。千歳空港〜苫小牧は700円。' },
    { q: '1980年10月、寝台特急「はやぶさ」「富士」のB寝台は何式だった？', a: '客車二段式', d: ['客車三段式', '電車三段式', '個室'], note: '時刻表復刻版 1980年10月号 p.415「指定席・寝台の席番ご案内」。「さくら」「みずほ」は客車三段式、「なは」「金星」は電車三段式。' },
    { q: '1980年10月、指定席特急券を出発日の2日前までに払いもどすと手数料はいくら？', a: '200円', d: ['100円', '500円', '30%'], note: '時刻表復刻版 1980年10月号 p.399「きっぷの払いもどし」。それより後で発車時刻までは30%（最低200円）。乗車券は100円。' },
  ];

  const makers = [
    () => { const f = pick(FACTS); return { q: f.q, choices: shuffle([f.a, ...f.d]), answer: f.a, line: null, note: f.note }; },
    // 区間 → 路線名
    () => {
      const ln = pick(railLines);
      return {
        q: `1981年、「${ln.section}」を結んでいた路線は？`,
        choices: shuffle([ln.name, ...distractLines(ln, 3).map((l) => l.name)]),
        answer: ln.name, line: ln,
        note: `${ln.name}（${ln.region}・${ln.km.toFixed(1)}km）。${ln.note || ''}`,
      };
    },
    // 駅 → 路線名（その駅を通る他路線はハズレ候補から外す）
    () => {
      const ln = pick(railLines.filter((l) => l.stations && l.stations.length >= 3));
      const st = pick(ln.stations);
      const wrong = distractLines(ln, 3, (l) => !(l.stations || []).includes(st));
      return {
        q: `「${(DATA.stations[st] && DATA.stations[st].label) || st}」駅を通っていた路線はどれ？`,
        choices: shuffle([ln.name, ...wrong.map((l) => l.name)]),
        answer: ln.name, line: ln,
        note: `${ln.name}：${ln.section}`,
      };
    },
    // 特定地方交通線のその後
    () => {
      const ln = pick(spLines.filter((l) => FATE[l.fate]));
      return {
        q: `赤字ローカル線に選ばれた「${ln.name}」（${ln.region}）。その後どうなった？`,
        choices: [FATE.jr, FATE.bus, FATE.third],
        answer: FATE[ln.fate], line: ln,
        note: `${ln.name}は1981年当時「${ln.section}」${ln.km.toFixed(1)}km。${ln.note || ''}`,
      };
    },
    // 営業キロ
    () => {
      const ln = pick(railLines.filter((l) => l.km >= 10));
      const k = ln.km;
      const opts = shuffle([0.45, 0.7, 1.5, 2.2]).slice(0, 3).map((r) => Math.round(k * r * 10) / 10);
      const fmt = (v) => `約${v >= 100 ? Math.round(v) : v.toFixed(1)}km`;
      const ans = fmt(k);
      return {
        q: `「${ln.name}」（${ln.section}）の営業キロに一番近いのは？`,
        choices: shuffle([ans, ...opts.map(fmt).filter((s) => s !== ans)]).slice(0, 4),
        answer: ans, line: ln,
        note: `（正確には ${k.toFixed(1)}km）`,
      };
    },
    // 名列車の終着駅
    () => {
      const trs = (DATA.trains || []).filter((t) => t.from && t.to && !/ローカル|連絡船/.test(t.name));
      const t = pick(trs);
      const allTo = [...new Set(trs.map((x) => x.to).concat(['青森', '博多', '金沢', '長崎', '新潟', '仙台']))].filter((s) => s !== t.to && s !== t.from);
      return {
        q: `1981年、${t.from}から出ていた${t.name}。行き先（終着駅）は？`,
        choices: shuffle([t.to, ...shuffle(allTo).slice(0, 3)]),
        answer: t.to, line: null,
        note: t.desc || '',
      };
    },
  ];

  const RANKS = [
    [10, '🏆 国鉄総裁級', '1981年の時刻表が頭に入っている！'],
    [8, '🚄 L特急運転士', 'かなりの乗り鉄。'],
    [6, '🚃 急行の車掌', 'いい線いってます。'],
    [4, '🎫 みどりの窓口係', 'もう少し旅に出よう。'],
    [0, '🚂 SL見習い機関助士', 'まずは鈍行で全国へ！'],
  ];

  // ---- 画面 ----
  const css = `
  #quizModal{position:fixed;inset:0;z-index:9000;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:12px}
  #quizModal.hidden{display:none}
  #quizModal .qz{width:min(560px,100%);max-height:94vh;overflow:auto;background:#0f172a;color:#e2e8f0;border:2px solid #facc15;border-radius:14px;padding:16px 16px 14px;box-shadow:0 10px 40px rgba(0,0,0,.6);font-family:inherit}
  #quizModal .qz-top{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#fde68a;margin-bottom:8px}
  #quizModal .qz-q{font-size:17px;font-weight:700;line-height:1.5;margin:6px 0 12px}
  #quizModal .qz-c{display:block;width:100%;text-align:left;margin:6px 0;padding:11px 12px;border-radius:9px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-size:15px;cursor:pointer}
  #quizModal .qz-c:hover{border-color:#facc15}
  #quizModal .qz-c.ok{background:#14532d;border-color:#4ade80}
  #quizModal .qz-c.ng{background:#7f1d1d;border-color:#f87171}
  #quizModal .qz-note{margin-top:10px;font-size:13px;line-height:1.55;color:#cbd5e1;background:#111827;border-left:3px solid #38bdf8;padding:8px 10px;border-radius:6px}
  #quizModal .qz-row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px}
  #quizModal .qz-btn{padding:9px 14px;border-radius:9px;border:0;background:#facc15;color:#111827;font-weight:700;font-size:14px;cursor:pointer}
  #quizModal .qz-btn.sub{background:#334155;color:#f8fafc}
  #quizModal .qz-rank{font-size:26px;font-weight:800;text-align:center;margin:10px 0 4px;color:#fde047}
  #quizModal .qz-score{text-align:center;font-size:15px;margin-bottom:8px}
  #quizModal .qz-close{background:none;border:0;color:#94a3b8;font-size:18px;cursor:pointer}
  `;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const modal = document.createElement('div'); modal.id = 'quizModal'; modal.className = 'hidden';
  modal.innerHTML = '<div class="qz" role="dialog" aria-label="昭和56年 乗り鉄クイズ"></div>';
  document.body.appendChild(modal);
  const box = modal.querySelector('.qz');

  let qs = [], idx = 0, score = 0, best = 0;
  try { best = +localStorage.getItem('jnr1981_quiz_best') || 0; } catch (_e) { /* ignore */ }

  const showOnMap = (ln) => {
    const app = window.jnrApp;
    if (!ln || !app || typeof app.selectLine !== 'function') return;
    try { app.selectLine(ln, true); } catch (_e) { /* 地図が準備中なら何もしない */ }
  };

  const makeSet = () => {
    const out = [], seen = new Set();
    let guard = 0;
    while (out.length < QUESTIONS && guard++ < 200) {
      const m = makers[out.length % makers.length];
      const q = m();
      if (!q || seen.has(q.q) || new Set(q.choices).size !== q.choices.length || !q.choices.includes(q.answer)) continue;
      seen.add(q.q); out.push(q);
    }
    return shuffle(out);
  };

  const renderQ = () => {
    const q = qs[idx];
    box.innerHTML = `
      <div class="qz-top"><span>🧠 昭和56年 乗り鉄クイズ　第${idx + 1}問／${qs.length}</span><span>正解 ${score}　<button class="qz-close" data-x>✕</button></span></div>
      <div class="qz-q">${esc(q.q)}</div>
      ${q.choices.map((c, i) => `<button class="qz-c" data-i="${i}">${'ABCD'[i]}．${esc(c)}</button>`).join('')}
      <div class="qz-slot"></div>`;
    box.querySelectorAll('.qz-c').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.i)));
    box.querySelector('[data-x]').addEventListener('click', close);
  };

  const answer = (i) => {
    const q = qs[idx];
    const btns = box.querySelectorAll('.qz-c');
    if (btns[0].disabled) return;
    const ok = q.choices[i] === q.answer;
    if (ok) score++;
    btns.forEach((b, j) => { b.disabled = true; if (q.choices[j] === q.answer) b.classList.add('ok'); else if (j === i) b.classList.add('ng'); });
    showOnMap(q.line);
    const last = idx === qs.length - 1;
    box.querySelector('.qz-slot').innerHTML = `
      <div class="qz-note">${ok ? '⭕ 正解！' : `❌ 正解は「${esc(q.answer)}」`}　${esc(q.note)}${q.line ? '<br>🗺️ 地図でこの路線を表示しています。' : ''}</div>
      <div class="qz-row"><button class="qz-btn" data-next>${last ? '結果を見る ▶' : '次の問題 ▶'}</button></div>`;
    box.querySelector('[data-next]').addEventListener('click', () => { if (last) result(); else { idx++; renderQ(); } });
  };

  const result = () => {
    const r = RANKS.find(([min]) => score >= min);
    const isBest = score > best;
    if (isBest) { best = score; try { localStorage.setItem('jnr1981_quiz_best', String(best)); } catch (_e) { /* ignore */ } }
    const share = `昭和56年 乗り鉄クイズで${qs.length}問中${score}問正解！称号は「${r[1].replace(/^\S+\s/, '')}」でした #1981年国鉄マップ`;
    box.innerHTML = `
      <div class="qz-top"><span>🧠 昭和56年 乗り鉄クイズ　結果</span><button class="qz-close" data-x>✕</button></div>
      <div class="qz-rank">${r[1]}</div>
      <div class="qz-score">${qs.length}問中 <b>${score}問</b> 正解。${r[2]}<br>${isBest ? '🎉 自己ベスト更新！' : `自己ベスト：${best}問`}</div>
      <div class="qz-row">
        <button class="qz-btn sub" data-copy>📋 結果をコピー</button>
        <button class="qz-btn sub" data-x2>地図に戻る</button>
        <button class="qz-btn" data-again>もう一度（問題は毎回ちがいます）</button>
      </div>`;
    box.querySelector('[data-x]').addEventListener('click', close);
    box.querySelector('[data-x2]').addEventListener('click', close);
    box.querySelector('[data-again]').addEventListener('click', start);
    box.querySelector('[data-copy]').addEventListener('click', (e) => {
      const done = () => { e.target.textContent = '✅ コピーしました'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(share).then(done, () => { e.target.textContent = share; });
      else e.target.textContent = share;
    });
  };

  const start = () => { qs = makeSet(); idx = 0; score = 0; modal.classList.remove('hidden'); renderQ(); };
  const close = () => modal.classList.add('hidden');

  window.JNR_QUIZ = { start, close, makeSet };

  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-quiz-start]');
    if (!t) return;
    // 地図ハイライトのため鑑賞モードに切り替えてから出題
    const viewerCard = document.querySelector('.welcome-mode-card[data-pickmode="viewer"]');
    if (viewerCard) viewerCard.click();
    start();
  });
})();
