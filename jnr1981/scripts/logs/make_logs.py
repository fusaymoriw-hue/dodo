#!/usr/bin/env python3
"""線路ぎわの貯木場の表を作る（v15.78f193）。logs.txt（空中写真から人が読んだ値）＋ 線路の形 paths.json → js/jnr1981_logs.js
出力 t: 駅間の長さ(m)、l: 駅間キー → [側(-1=左 1=右), 始m, 終m, 近い端m, 遠い端m, 山の向き(度)] …
使い方: make_logs.py paths.json"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); P = json.load(open(sys.argv[1])); T, L = {}, {}
def dist(p, q): return math.hypot((p[0]-q[0])*111320*math.cos(math.radians(p[1])), (p[1]-q[1])*110950)
for ln in open(os.path.join(HERE, 'logs.txt'), encoding='utf8'):
    ln = ln.strip()
    if not ln or ln[0] == '#': continue
    head, body = ln.split(':', 1); name, key, m0 = head.split(); m0 = float(m0)
    if key not in P: print('なし', name, key); continue
    tot = sum(dist(a, b) for a, b in zip(P[key], P[key][1:])); T[key] = round(tot)
    for it in body.split(';'):
        q = it.split(); a, b = max(0, m0+float(q[1])), min(tot, m0+float(q[2]))
        if b-a > 20: L.setdefault(key, []).append([1 if q[0] == 'R' else -1, round(a), round(b), int(q[3]), int(q[4]), int(q[5]) if len(q) > 5 else 90])
s = json.dumps({'t': T, 'l': L}, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(HERE, '../../js/jnr1981_logs.js'), 'w', encoding='utf8').write('// 線路ぎわの貯木場（v15.78f193）。国土地理院の空中写真（国土画像情報 1974〜78年）を見て読んだ値。scripts/logs/make_logs.py で作る\nwindow.JNR_1981_LOGS = ' + s + ';\n')
print(len(L), '駅間', sum(map(len, L.values())), 'か所', len(s), 'バイト')
