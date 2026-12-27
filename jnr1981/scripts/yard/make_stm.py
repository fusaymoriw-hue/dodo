#!/usr/bin/env python3
"""駅間の線路の形の上で、途中の駅が始まりから何 m の所にあるか（v15.78f194）。ヤード・貯木場の表のある駅間だけ。
入力 paths.json＝駅間の線路の形 [[経度, 緯度]…]、seq.json＝{s:{駅間:[[位置, 駅名, 緯度, 経度]…]}, h:{主な駅:[緯度, 経度]}, y・l:{駅間:長さ}, ye:[駅間…]}
出力 js/jnr1981_stm.js: {駅間:{位置(edgeSeq の値。両はしは 0 と 1000): m}}
使い方: make_stm.py paths.json seq.json"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); P = json.load(open(sys.argv[1])); Q = json.load(open(sys.argv[2])); out = {}; far = []; off = []
def near(path, la, lo):
    kx, ky, t, best = 111320*math.cos(math.radians(la)), 110950, 0, (1e9, 0)
    for (x0, y0), (x1, y1) in zip(path, path[1:]):
        ax, ay, bx, by = (x0-lo)*kx, (y0-la)*ky, (x1-lo)*kx, (y1-la)*ky; dx, dy = bx-ax, by-ay; c2 = dx*dx+dy*dy; L = math.hypot((x1-x0)*111320*math.cos(math.radians(y0)), (y1-y0)*110950)
        f = 0 if c2 == 0 else max(0, min(1, -(ax*dx+ay*dy)/c2)); d = math.hypot(ax+dx*f, ay+dy*f)
        if d < best[0]: best = (d, t+L*f)
        t += L
    return best, t
for key in sorted(set(Q['ye']) | set(Q['l'])):
    if key not in P: print('なし', key); continue
    a, b = key.split('|'); T = Q['l'].get(key) or Q['y'].get(key); E = out[key] = {}
    for pm, n, la, lo in [[0, a, *Q['h'][a]]] + sorted(Q['s'].get(key, [])) + [[1000, b, *Q['h'][b]]]:
        (d, m), tot = near(P[key], la, lo)
        if T and abs(tot-T) > 60: print('長さちがい', key, round(tot), T)
        if d > 400: far.append((n, key, round(d))); continue
        E[pm] = round(m); off.append(abs(m-pm/1000*tot))
s = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(HERE, '../../js/jnr1981_stm.js'), 'w', encoding='utf8').write('// 途中の駅が、駅間の線路の上で何 m の所にあるか（v15.78f194）。scripts/yard/make_stm.py で作る\nwindow.JNR_1981_STM = ' + s + ';\n')
off.sort(); print(len(out), '駅間', len(off), '駅', len(s), 'バイト。前の置き方とのずれ 中央', round(off[len(off)//2]), 'm 最大', round(off[-1]), '。遠い', len(far), far[:20])
