#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
fs.mkdirSync(DIST, { recursive: true });

const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const cssText = fs.readFileSync(path.join(ROOT, 'css', 'style.css'), 'utf8');
const gridJson = fs.readFileSync(path.join(ROOT, 'assets', 'japan_grid.json'), 'utf8');
const dataJs = fs.readFileSync(path.join(ROOT, 'js', 'jnr1981_data.js'), 'utf8');
const allStJs = fs.readFileSync(path.join(ROOT, 'js', 'jnr1981_all_stations.js'), 'utf8');
const mapLinesJs = fs.readFileSync(path.join(ROOT, 'js', 'jnr1981_maplines.js'), 'utf8'); // 地図の線路の形（N05）
const coastJs = fs.readFileSync(path.join(ROOT, 'js', 'jnr1981_coast.js'), 'utf8'); // 日本の陸地の形（L03-b-76）
const mapElevJs = fs.readFileSync(path.join(ROOT, 'js', 'jnr1981_map_elev.js'), 'utf8'); // 地図の山の色（G04-a）
const stampJs = fs.readFileSync(path.join(ROOT, 'js', 'stamp_stations_1980.js'), 'utf8');
const topoJs = fs.readFileSync(path.join(ROOT, 'js', 'jnr1981_topo.js'), 'utf8');
const tourJs = fs.readFileSync(path.join(ROOT, 'js', 'tour_mode.js'), 'utf8');
const winJs = fs.readFileSync(path.join(ROOT, 'js', 'window_view.js'), 'utf8');
const questJs = fs.readFileSync(path.join(ROOT, 'js', 'quest_mode.js'), 'utf8');
const chaseJs = fs.readFileSync(path.join(ROOT, 'js', 'chase_mode.js'), 'utf8');
const v3SchedJs = fs.readFileSync(path.join(ROOT, 'js', 'v3_tokaido_schedule.js'), 'utf8');
const v5HkSchedJs = fs.readFileSync(path.join(ROOT, 'js', 'v5_hokkaido_schedule.js'), 'utf8');
const v6CsSchedJs = fs.readFileSync(path.join(ROOT, 'js', 'v6_chugoku_shikoku_schedule.js'), 'utf8');
const v7HkcSchedJs = fs.readFileSync(path.join(ROOT, 'js', 'v7_hokuriku_kansai_schedule.js'), 'utf8');
const v8KjSchedJs = fs.readFileSync(path.join(ROOT, 'js', 'v8_kanto_joshinetsu_schedule.js'), 'utf8');
const v9ThSchedJs = fs.readFileSync(path.join(ROOT, 'js', 'v9_tohoku_schedule.js'), 'utf8');
const v10KySchedJs = fs.readFileSync(path.join(ROOT, 'js', 'v10_kyushu_schedule.js'), 'utf8');
const v11ShSchedJs = fs.readFileSync(path.join(ROOT, 'js', 'v11_shinkansen_schedule.js'), 'utf8');
const v12ThSchedJs = fs.readFileSync(path.join(ROOT, 'js', 'v12_national_through_schedule.js'), 'utf8');
const v13HerSchedJs = fs.readFileSync(path.join(ROOT, 'js', 'v13_heritage_complete_schedule.js'), 'utf8');
const v15RealJs = fs.readFileSync(path.join(ROOT, 'js', 'v15_real_timetable.js'), 'utf8');
const v4FeatJs = fs.readFileSync(path.join(ROOT, 'js', 'v4_live_features.js'), 'utf8');
const v3LiveJs = fs.readFileSync(path.join(ROOT, 'js', 'v3_live_rail.js'), 'utf8');
const appJs = fs.readFileSync(path.join(ROOT, 'js', 'viewer_app.js'), 'utf8');
const quizJs = fs.readFileSync(path.join(ROOT, 'js', 'quiz_mode.js'), 'utf8');
const threeJs = fs.readFileSync(path.join(ROOT, 'js', 'vendor_three_r170_min.js'), 'utf8');
const walkJs = fs.readFileSync(path.join(ROOT, 'js', 'station_walk3d.js'), 'utf8');
const curvesJs = fs.readFileSync(path.join(ROOT, 'js', 'jnr1981_curves.js'), 'utf8');
const myStJs = fs.readFileSync(path.join(ROOT, 'js', 'my_station_now.js'), 'utf8');
const main3dJs = fs.readFileSync(path.join(ROOT, 'js', 'main3d.js'), 'utf8');
// v15.74z11 車窓の土地（いくつかのファイルに分かれている）
const landFiles = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => /^jnr1981_(land|dem|sky|roads|marks|rails|hwy|bldg|tnames|water|sea)_\d+\.js$/.test(f)); // v15.74z19 沿線の目印、v15.74k9 ほかの線路も

// ファイルサイズの一覧（v15.78f116 PLiCy 版は作らないので 500KB の上限は見ない）
const checkFiles = [
  'index.html',
  'css/style.css',
  'assets/japan_grid.json',
  'js/jnr1981_data.js',
  'js/jnr1981_all_stations.js',
  'js/jnr1981_maplines.js',
  'js/jnr1981_coast.js',
  'js/jnr1981_map_elev.js',
  'js/jnr1981_topo.js',
  'js/tour_mode.js',
  'js/window_view.js',
  'js/quest_mode.js',
  'js/chase_mode.js',
  'js/viewer_app.js',
  'js/jnr1981_curves.js',
];

console.log('=== ファイルサイズ ===');
for (const rel of checkFiles) {
  const sz = fs.statSync(path.join(ROOT, rel)).size;
  const kb = (sz / 1024).toFixed(1);
  console.log(`  ${rel}: ${kb} KB`);
}

let single = indexHtml;
single = single.replace(
  '<link rel="stylesheet" href="./css/style.css" />',
  () => `<style>\n${cssText}\n</style>`
);
single = single.replace(
  '<script src="./js/jnr1981_data.js"></script>',
  () => `<script>\nwindow.EMBEDDED_JAPAN_GRID = ${gridJson.trim()};\n</script>\n<script>\n${dataJs}\n</script>`
);
single = single.replace(
  '<script src="./js/jnr1981_all_stations.js"></script>',
  () => `<script>\n${allStJs}\n</script>`
);
single = single.replace(
  '<script src="./js/jnr1981_maplines.js"></script>',
  () => `<script>\n${mapLinesJs}\n</script>`
);
single = single.replace(
  '<script src="./js/jnr1981_coast.js"></script>',
  () => `<script>\n${coastJs}\n</script>`
);
single = single.replace(
  '<script src="./js/jnr1981_map_elev.js"></script>',
  () => `<script>\n${mapElevJs}\n</script>`
);
single = single.replace(
  '<script src="./js/jnr1981_topo.js"></script>',
  () => `<script>\n${topoJs}\n</script>`
);
single = single.replace(
  '<script src="./js/tour_mode.js"></script>',
  () => `<script>\n${tourJs}\n</script>`
);
single = single.replace(
  '<script src="./js/window_view.js"></script>',
  () => `<script>\n${winJs}\n</script>`
);
single = single.replace(
  '<script src="./js/quest_mode.js"></script>',
  () => `<script>\n${questJs}\n</script>`
);
single = single.replace(
  '<script src="./js/chase_mode.js"></script>',
  () => `<script>\n${chaseJs}\n</script>`
);
single = single.replace(
  '<script src="./js/v3_tokaido_schedule.js"></script>',
  () => `<script>\n${v3SchedJs}\n</script>`
);
single = single.replace('<script src="./js/stamp_stations_1980.js"></script>', () => `<script>\n${stampJs}\n</script>`);
single = single.replace('<script src="./js/v5_hokkaido_schedule.js"></script>', () => `<script>\n${v5HkSchedJs}\n</script>`);
single = single.replace('<script src="./js/v6_chugoku_shikoku_schedule.js"></script>', () => `<script>\n${v6CsSchedJs}\n</script>`);
single = single.replace('<script src="./js/v7_hokuriku_kansai_schedule.js"></script>', () => `<script>\n${v7HkcSchedJs}\n</script>`);
single = single.replace('<script src="./js/v8_kanto_joshinetsu_schedule.js"></script>', () => `<script>\n${v8KjSchedJs}\n</script>`);
single = single.replace('<script src="./js/v9_tohoku_schedule.js"></script>', () => `<script>\n${v9ThSchedJs}\n</script>`);
single = single.replace('<script src="./js/v10_kyushu_schedule.js"></script>', () => `<script>\n${v10KySchedJs}\n</script>`);
single = single.replace('<script src="./js/v11_shinkansen_schedule.js"></script>', () => `<script>\n${v11ShSchedJs}\n</script>`);
single = single.replace('<script src="./js/v12_national_through_schedule.js"></script>', () => `<script>\n${v12ThSchedJs}\n</script>`);
single = single.replace('<script src="./js/v13_heritage_complete_schedule.js"></script>', () => `<script>\n${v13HerSchedJs}\n</script>`);
single = single.replace('<script src="./js/v15_real_timetable.js"></script>', () => `<script>\n${v15RealJs}\n</script>`);
single = single.replace(
  '<script src="./js/v4_live_features.js"></script>',
  () => `<script>\n${v4FeatJs}\n</script>`
);
single = single.replace(
  '<script src="./js/v3_live_rail.js"></script>',
  () => `<script>\n${v3LiveJs}\n</script>`
);
single = single.replace(
  '<script src="./js/viewer_app.js"></script>',
  () => `<script>\n${appJs}\n</script>`
);
single = single.replace(
  '<script src="./js/quiz_mode.js"></script>',
  () => `<script>\n${quizJs}\n</script>`
);
single = single.replace(
  '<script src="./js/vendor_three_r170_min.js"></script>',
  () => `<script>\n${threeJs}\n</script>`
);
single = single.replace(
  '<script src="./js/jnr1981_curves.js"></script>',
  () => `<script>\n${curvesJs}\n</script>`
);
single = single.replace(
  '<script src="./js/station_walk3d.js"></script>',
  () => `<script>\n${walkJs}\n</script>`
);
single = single.replace(
  '<script src="./js/my_station_now.js"></script>',
  () => `<script>\n${myStJs}\n</script>`
);
for (const f of ['jnr1981_showcase.js', 'showcase3d.js', 'post3d.js', 'ride_play.js', 'ride_fun3d.js', 'station_tsuuka3d.js', 'ride_night3d.js', 'ride_town3d.js', 'ride_kanban.js', 'ride_koya.js', 'ride_nouka.js', 'ride_hausu.js', 'ride_tsuiji.js', 'ride_haka.js', 'ride_gakko.js', 'ride_kousoku.js', 'ride_matagi.js', 'ride_ta.js', 'ride_kaya.js', 'ride_iwa.js', 'ride_danda.js', 'ride_tani.js', 'ride_gogan.js', 'ride_kabe.js', 'ride_yoheki.js', 'ride_hashi.js', 'ride_komon.js', 'ride_tonneru.js', 'ride_mizu.js', 'ride_koi.js', 'ride_taue.js', 'ride_tooi.js', 'ride_yukino.js', 'ride_kage.js', 'ride_mori.js', 'ride_kaju.js', 'ride_cha.js', 'ride_hatake.js', 'ride_take.js', 'ride_umigan.js', 'ride_ame.js', 'station_walk3d_data.js', 'station_walk3d_css.js', 'station_walk3d_paint.js', 'station_walk3d_bldg.js', 'station_walk3d_hikari.js', 'station_walk3d_teri.js', 'station_walk3d_hito.js', 'station_walk3d_cabin.js', 'station_walk3d_train.js', 'station_walk3d_slope.js', 'station_walk3d_yard.js', 'station_walk3d_port.js', 'jnr1981_works.js', 'station_walk3d_works.js', 'station_walk3d_fuji.js', 'jnr1981_yards.js', 'jnr1981_front.js', 'jnr1981_logs.js', 'jnr1981_stm.js', 'station_walk3d_rail.js', 'station_walk3d_log.js', 'station_walk3d_kamotsu.js', 'station_walk3d_fare.js', 'station_walk3d_eloco.js', 'station_walk3d_homeko.js', 'station_walk3d_uwaya.js', 'station_walk3d_kaidan.js', 'station_walk3d_dai.js', 'station_walk3d_ita.js', 'station_walk3d_ekimaekoya.js', 'station_walk3d_koukoku.js', 'station_walk3d_kyuk.js', 'station_walk3d_denwa.js', 'oni_walk3d.js', 'ferry_dem.js', 'ferry_umi.js', 'ferry_fune.js', 'ferry_minato.js', 'ferry_walk3d.js', 'station_walk3d_freight.js', 'station_walk3d_saku.js', 'station_walk3d_shingo.js', 'station_walk3d_yuki.js', 'station_walk3d_around.js', 'station_walk3d_snow.js', 'station_walk3d_plat.js', 'station_walk3d_face.js', 'station_walk3d_mast.js', 'station_walk3d_side.js', 'station_walk3d_ekisha.js', 'jnr1981_yomi.js', 'station_walk3d_ekimei.js', 'station_walk3d_kiosk.js', 'station_walk3d_hall.js', 'station_walk3d_ekibiru.js', 'station_walk3d_ekimae.js', 'jnr1981_route.js'].concat(fs.readdirSync(path.join(ROOT, 'js')).filter((n) => /^jnr1981_tex_\w+\.js$/.test(n)))) { const js = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'); single = single.replace(`<script src="./js/${f}"></script>`, () => `<script>\n${js}\n</script>`); } // v15.74z15 見本の区間 // v15.78f90 車両・斜面を分割
for (const f of landFiles) { const js = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'); single = single.replace(`<script src="./js/${f}"></script>`, () => `<script>\n${js}\n</script>`); }
single = single.replace(
  '<script src="./js/main3d.js"></script>',
  () => `<script>\n${main3dJs}\n</script>`
);

const outFile = path.join(DIST, '1981年国鉄在来線_24時間完全ダイヤ再現マップ_v14.html');
fs.writeFileSync(outFile, single, 'utf8');
const outKb = (fs.statSync(outFile).size / 1024).toFixed(1);
console.log(`\nGenerated Single HTML: ${outFile} (${outKb} KB)`);
