# v15.74m5 粗い格子 assets/japan_grid.json（小さな地図・古い車窓・海岸線データがない時の地図に使う）を 1976年の陸地から作り直す
#   python3 make_grid.py land.npy（make_coast.py の第5引数で出したもの） ../../assets/japan_grid.json
#   各マス（1/24°）の陸の割合が 半分以上→2（陸）、8%以上→1（海岸）、それ以外→0（海）。
import sys, json
import numpy as np, cv2
g = np.load(sys.argv[1]); OUT = sys.argv[2]
old = json.load(open(OUT)); sp = old['gridSpec']
land = np.load(sys.argv[1]).astype(np.float32)
TOP, WEST, DY, DX = 46 + 2 / 3, 128, 1 / 1200, 1 / 800
# 旧測地系の格子を世界測地系のマスで数える（日本付近で 緯度+約0.0032°, 経度-約0.0032°）
W, H = sp['width'], sp['height']
cells = []
for py in range(H):
    la1 = sp['latTop'] - py * sp['latStep']; la0 = la1 - sp['latStep']
    for px in range(W):
        lo0 = sp['lonStart'] + px * sp['lonStep']; lo1 = lo0 + sp['lonStep']
        r0 = int(round((TOP - (la1 - 0.0032)) / DY)); r1 = int(round((TOP - (la0 - 0.0032)) / DY))
        c0 = int(round((lo0 + 0.0032 - WEST) / DX)); c1 = int(round((lo1 + 0.0032 - WEST) / DX))
        r0, r1 = max(0, r0), min(land.shape[0], r1); c0, c1 = max(0, c0), min(land.shape[1], c1)
        f = float(land[r0:r1, c0:c1].mean()) if r1 > r0 and c1 > c0 else 0.0
        cells.append(2 if f >= 0.5 else 1 if f >= 0.08 else 0)
rle = []; i = 0
while i < len(cells):
    j = i
    while j < len(cells) and cells[j] == cells[i]: j += 1
    rle.append(str(cells[i]) if j - i == 1 else f'{cells[i]}:{j - i:x}'); i = j
old['gridRLE'] = ','.join(rle)
json.dump(old, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter; print(Counter(cells))
