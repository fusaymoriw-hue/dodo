#!/usr/bin/env node
'use strict';
// 配布用パッケージを作る：
//   dist/release/itch/index.html  … itch.io 用（単体HTML 1ファイル）
//   dist/release/plicy/…          … PLiCy 用（全ファイル 500KB 未満に分割）。ふだんは作らない。--plicy を付けた時だけ
// 先に `node scripts/build_single_html.js` を実行しておくこと。
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(DIST, 'release');
const LIMIT = 480 * 1024; // PLiCy 上限 500KB に余裕を持たせる

fs.rmSync(OUT, { recursive: true, force: true });

// ---- itch.io：単体HTMLを index.html として置くだけ ----
const single = fs.readdirSync(DIST).find((f) => f.endsWith('.html'));
if (!single) throw new Error('dist/ に単体HTMLがありません。build_single_html.js を先に実行してください');
fs.mkdirSync(path.join(OUT, 'itch'), { recursive: true });
fs.copyFileSync(path.join(DIST, single), path.join(OUT, 'itch', 'index.html'));

console.log(`itch版: index.html ${(fs.statSync(path.join(OUT, 'itch', 'index.html')).size / 1024).toFixed(0)} KB`);
if (!process.argv.includes('--plicy')) return;

// ---- PLiCy：分割版。上限を超えるダイヤJSは trains を複数ファイルに分ける ----
const P = path.join(OUT, 'plicy');
const copyDir = (src, dst) => {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
};
copyDir(path.join(ROOT, 'css'), path.join(P, 'css'));
copyDir(path.join(ROOT, 'assets'), path.join(P, 'assets'));
fs.mkdirSync(path.join(P, 'js'), { recursive: true });

let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const f of fs.readdirSync(path.join(ROOT, 'js'))) {
  const src = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
  if (Buffer.byteLength(src) < LIMIT) { fs.writeFileSync(path.join(P, 'js', f), src); continue; }
  const m = src.match(/^([\s\S]*?)window\.(\w+) = (\{[\s\S]*\});?\s*$/);
  if (!m) throw new Error(`分割できない大きなファイル: ${f}`);
  const [, head, varName, json] = m;
  const obj = JSON.parse(json);
  if (!Array.isArray(obj.trains)) throw new Error(`trains がないため分割できません: ${f}`);
  // trains と estTrains（国電の推定ダイヤ）を、上限未満の塊に分けて push する
  const keys = ['trains', 'estTrains'].filter((k) => Array.isArray(obj[k]));
  const arrs = {}; for (const k of keys) { arrs[k] = obj[k]; obj[k] = []; }
  const parts = [`${head}window.${varName} = ${JSON.stringify(obj)};\n`];
  for (const k of keys) {
    let buf = [];
    const flush = () => { if (buf.length) parts.push(`window.${varName}.${k}.push(...${JSON.stringify(buf)});\n`); buf = []; };
    for (const t of arrs[k]) {
      buf.push(t);
      if (Buffer.byteLength(JSON.stringify(buf)) > LIMIT - 1024) { buf.pop(); flush(); buf.push(t); }
    }
    flush();
  }
  // 先頭パート（メタ＋路線）は小さいので2つ目に結合
  // （結合すると上限を超える場合は結合しない）
  const merged = parts.length > 1 && Buffer.byteLength(parts[0] + parts[1]) < LIMIT ? [parts[0] + parts[1], ...parts.slice(2)] : parts;
  const base = f.replace(/\.js$/, '');
  const names = merged.map((_, i) => `${base}_part${i + 1}.js`);
  merged.forEach((txt, i) => fs.writeFileSync(path.join(P, 'js', names[i]), txt));
  const tag = `<script src="./js/${f}"></script>`;
  if (!html.includes(tag)) throw new Error(`index.html に ${tag} がありません`);
  html = html.replace(tag, names.map((n) => `<script src="./js/${n}"></script>`).join('\n  '));
  console.log(`分割: ${f} → ${names.join(', ')}`);
}
// 地形グリッドもJSで読みこむ（パソコンで index.html を直接開いた時は fetch が使えないため）
fs.writeFileSync(path.join(P, 'js', 'japan_grid.js'), `window.EMBEDDED_JAPAN_GRID = ${fs.readFileSync(path.join(ROOT, 'assets', 'japan_grid.json'), 'utf8').trim()};\n`);
html = html.replace('<script src="./js/jnr1981_data.js"></script>', '<script src="./js/japan_grid.js"></script>\n  <script src="./js/jnr1981_data.js"></script>');
fs.writeFileSync(path.join(P, 'index.html'), html);

// ---- 検証 ----
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
let total = 0;
for (const f of walk(P)) {
  const sz = fs.statSync(f).size; total += sz;
  if (sz >= 500 * 1024) throw new Error(`500KB 超過: ${path.relative(P, f)} (${(sz / 1024).toFixed(1)} KB)`);
}
console.log(`PLiCy版: ${walk(P).length} ファイル・合計 ${(total / 1024).toFixed(0)} KB（全ファイル 500KB 未満）`);
