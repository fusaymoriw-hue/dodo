#!/usr/bin/env node
'use strict';
// 東京駅だけの体験版を1つの index.html に組み立てる（全部入りのゲームの js は変えない。ここで文字を置きかえる）
//   node scripts/trial/build_tokyo.js [出力先フォルダ]   ESBUILD=<esbuildの場所> があれば縮める
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../..'), OUT = path.resolve(process.argv[2] || path.join(ROOT, 'dist/trial')), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let es = null; try { es = require(process.env.ESBUILD || 'esbuild'); } catch (_e) { console.warn('esbuild なし：縮めずに組み立てます'); }
const order = [...rd('index.html').matchAll(/src="\.\/js\/([^"]+)"/g)].map((m) => m[1]);
const USE = /^(vendor_three_r170_min|stamp_stations_1980|jnr1981_(route|topo|front|logs|yomi)|station_walk3d.*|ride_.*)\.js$/, NO = /^(ride_(play|fun3d|ame))\.js$/, TEX = /^jnr1981_tex_(?!ridge)/;
const rep = (s, pairs, f) => pairs.reduce((a, [x, y]) => { const n = a.split(x).length - 1; if (n !== 1) throw new Error(`${f}: 置きかえる所が ${n} か所（1か所のはず）：${x.slice(0, 80)}`); return a.split(x).join(y); }, s);
const between = (s, a, b, y, f) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`${f}: ${a.slice(0, 60)} が見つからない`); return s.slice(0, i) + y + s.slice(j); };
const FIX = {
  'station_walk3d_teri.js': (s, f) => between(rep(s, [['const NL = 28, NW = 22;', 'const NL = 28, NW = 10;'], ['tAo: { value: ao } };', 'tAo: { value: ao }, tLp: { value: window.JNR_KARUI.lampTex(lamps, o.hw, z0, z1) } };']], f), '  const FS = `', '  // 足もとの陰の絵', `  const FS = \`${rd('trial/teri_fs.glsl')}\`;\n`, f), // 広間の光：1画素ごとに灯り28本を足す計算を、前もって焼いた絵に
  'vendor_three_r170_min.js': (s, f) => between(s, '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )\nvec2 texelSize', '#elif defined( SHADOWMAP_TYPE_VSM )\nshadow', `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
vec2 kuv = shadowCoord.xy * shadowMapSize - 0.5, kf = fract( kuv ), kt = 1.0 / shadowMapSize; kuv = ( floor( kuv ) + 0.5 ) * kt;
shadow = mix( mix( texture2DCompare( shadowMap, kuv, shadowCoord.z ), texture2DCompare( shadowMap, kuv + vec2( kt.x, 0.0 ), shadowCoord.z ), kf.x ), mix( texture2DCompare( shadowMap, kuv + vec2( 0.0, kt.y ), shadowCoord.z ), texture2DCompare( shadowMap, kuv + kt, shadowCoord.z ), kf.x ), kf.y );
`, f), // 影の境目：1画素あたり36回の読み取りを4回に
  'station_walk3d.js': (s, f) => between(rep(s, [
    ['      this._loop();\n    }\n\n    // 列車で着いた', '      window.JNR_TRIAL_GO(this);\n    }\n\n    // 列車で着いた'],
    ['this.scene = buildScene(this.ctx);', 'this.scene = buildScene(this.ctx); window.JNR_KARUI.mark("buildScene"); window.JNR_KARUI.scene(this.scene, this.ctx); window.JNR_KARUI.mark("matome");'],
    ['if (Q()) { // 列車の描き方も先に作っておく', 'if (false) { // 列車の描き方も先に作っておく'],
    ['antialias: true }), pm: null', "antialias: window.JNR_KARUI.opt.aa, powerPreference: 'high-performance' }), pm: null"],
    ['r.setPixelRatio(LIGHT() ? 1 : Math.min(2, window.devicePixelRatio || 1));\n', 'r.setPixelRatio(window.JNR_KARUI.pr());\n'],
    ['if (!LIGHT()) { // 映り込み', 'window.JNR_KARUI.sky(this, nt, S); if (false) { // 映り込み'],
    ['this._resize = () => { const w = window.innerWidth, h = window.innerHeight; r.setSize', 'this._resize = () => { const w = window.innerWidth, h = window.innerHeight; r.setPixelRatio(window.JNR_KARUI.pr()); r.setSize'],
    ['this._spawnPeople(); if (Q())', 'window.JNR_KARUI.mark("sky"); this._spawnPeople(); window.JNR_KARUI.mark("people"); if (Q())'],
    ['const crowd = new T.Group(); this.scene.add(crowd); this.scene.updateMatrixWorld(true);', 'this.crowd = window.JNR_KARUI.crowd(this); return; const crowd = new T.Group();'],
    ['if (window.JNR_POST && window.JNR_POST.on)', 'window.JNR_KARUI.frame(this, dt); if (false)'],
    ['window.__swKit = { rideShelter,', 'window.__swKit = { inside: (tr, night) => { const I = buildInterior(gtr(tr), night, 1); seatedPeople(I.g, I.seats.slice(0, 6), null, 1); return I.g; }, rideShelter,'],
    ['    _rideStart() {\n', '    _rideStart() { return window.JNR_TRIAL_RIDE(this);\n'],
  ], f), '  // ---------- 駅カルテに入口ボタン ----------', '\n})();', '', f),
};
const v4 = rd('js/v4_live_features.js'), fi = v4.indexOf('  function calcBaseFare1981(km) {'), fare = `(function(){${/const REAL_FARE_1980 = .*/.exec(v4)[0]}\n${v4.slice(fi, v4.indexOf('\n  }', fi) + 4).trim()}\nwindow.JNR_V4_FEATURES={calcBaseFare1981};})();`;
const js = [['trial/data_tokyo.js', rd('trial/data_tokyo.js')], ['fare', fare]];
for (const f of order) { if (!(USE.test(f) || TEX.test(f)) || NO.test(f)) continue; const s = rd('js/' + f); js.push([f, FIX[f] ? FIX[f](s, f) : s]); if (/^vendor/.test(f)) js.push(['trial/pre.js', rd('trial/pre.js')]); if (f === 'station_walk3d_data.js') js.push(['trial/karui.js', rd('trial/karui.js')]); }
js.push(['trial/shell.js', rd('trial/shell.js')]);
const raw = js.reduce((a, [, s]) => a + s.length, 0), mini = (f, s) => (es && !/^(vendor|jnr1981_tex|trial\/data)/.test(f) ? es.transformSync(s, { minify: true, target: 'es2020', charset: 'utf8' }).code : s);
const body = js.map(([f, s]) => `<script>/* ${f} */\n${mini(f, s).replace(/<\/script/gi, '<\\/script')}</script>`).join('\n');
fs.mkdirSync(OUT, { recursive: true }); const html = rd('trial/index.html').replace('<!--JS-->', () => body); fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log(`${OUT}/index.html  ${(Buffer.byteLength(html) / 1048576).toFixed(2)}MB（js ${js.length}本、縮める前 ${(raw / 1048576).toFixed(2)}MB）`);
