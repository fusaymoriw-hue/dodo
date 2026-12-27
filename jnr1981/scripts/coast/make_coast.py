# v15.74m5 日本の陸地の形：l03_grid.py の格子から海岸線と大きな湖の輪郭を作り、地図用の js にする
#   python3 make_coast.py grid.npy ne_10m_land.geojson ne_10m_minor_islands.geojson ../../js/jnr1981_coast.js [land.npy]
#   ・陸＝区分 F（海）以外。ただし B・C（湖沼・河川地）のうち、幅3マス（約300m）以上で 1km² 以上のかたまりは水（琵琶湖・霞ヶ浦・宍道湖・大きな川の河口など）。
#   ・国土数値情報のデータがない所（朝鮮半島・樺太・国後島など、日本のデータから500m以上はなれた所）は Natural Earth 10m の陸（パブリックドメイン）。
#     Natural Earth は raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ から。
#   ・輪郭は OpenCV で格子の点（1/1200°×1/800°）をたどり Douglas-Peucker で間引く。細かい版（地図を寄せた時）と粗い版（全国を見る時）の2つ。
#   ・輪の点は格子の整数のまま差分にして 64文字の可変長で書く（小さい差は1文字）。旧日本測地系→世界測地系の補正は読み込む側（viewer_app.js _buildCoast）。
#   ・land.npy（陸=1 の格子）は make_grid.py で粗い格子 assets/japan_grid.json を作るのに使う。
#   出力 window.JNR_1981_COAST = {credit, top, west, dy, dx, datum, lod:[{eps, minZoom, rings, pts, s}]}
import sys, json
import numpy as np, cv2
g0 = np.load(sys.argv[1]); OUT = sys.argv[4]
# l03_grid.py の格子（北46.67°・西128°）を まわりの国の分だけ広げる：北50°・西122°・東150°
TOP, WEST, DY, DX = 50, 122, 1 / 1200, 1 / 800
R0, C0 = 4000, 4800
g = np.full((24000, 22400), 255, np.uint8); g[R0:R0 + g0.shape[0], C0:C0 + g0.shape[1]] = g0
ne = np.zeros(g.shape, np.uint8)
for f in (sys.argv[2], sys.argv[3]):
    for ft in json.load(open(f))['features']:
        gm = ft['geometry']; polys = gm['coordinates'] if gm['type'] == 'MultiPolygon' else [gm['coordinates']]
        for poly in polys:
            for ri, ring in enumerate(poly):
                a = np.array(ring)
                if a[:, 0].max() < 120 or a[:, 0].min() > 152 or a[:, 1].max() < 28 or a[:, 1].min() > 52: continue
                # Natural Earth は世界測地系、格子は旧日本測地系（日本付近で 緯度-0.0032°, 経度+0.0032°）
                pts = np.stack([(a[:, 0] + 0.0032 - WEST) / DX, (TOP - (a[:, 1] - 0.0032)) / DY], 1).round().astype(np.int32)
                cv2.fillPoly(ne, [pts], 0 if ri else 1)
covered = (g != 255).astype(np.uint8)
near = cv2.dilate(covered, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
water_in = ((g == 2) | (g == 3)).astype(np.uint8)
k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
wide = cv2.morphologyEx(water_in, cv2.MORPH_OPEN, k3)
n, lab, st, _ = cv2.connectedComponentsWithStats(wide, connectivity=4)
keep = np.zeros(n, np.uint8); keep[1:] = (st[1:, cv2.CC_STAT_AREA] >= 100)
lakes = keep[lab]
land = (((g != 0) & (g != 255) & (lakes == 0)) | ((near == 0) & (ne == 1))).astype(np.uint8)
print('lakes kept', int(keep.sum()), 'land cells', int(land.sum()), 'from NE', int(((near == 0) & (ne == 1)).sum()))
if len(sys.argv) > 5: np.save(sys.argv[5], land[R0:R0 + g0.shape[0], C0:C0 + g0.shape[1]])
A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def enc(v, out):
    z = (v << 1) if v >= 0 else ((-v << 1) - 1)
    while True:
        c = z & 31; z >>= 5
        if z: out.append(A[c | 32])
        else: out.append(A[c]); break
cs, _ = cv2.findContours(land, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
lods = []
# 画面の点（devicePixelRatio 2 で 約0.7点）より細かい所は描かない：寄せた時ほど細かい版
for eps, minArea, minZoom in ((0.7, 2.5, 520), (2.0, 8, 200), (5.0, 40, 80), (12.0, 200, 0)):
    out = []; nv = nr = 0
    for c in cs:
        if abs(cv2.contourArea(c)) < minArea: continue
        p = cv2.approxPolyDP(c, eps, True).reshape(-1, 2)
        if len(p) < 3: continue
        enc(len(p), out); px, py = 0, 0
        for x, y in p:
            enc(int(x) - px, out); enc(int(y) - py, out); px, py = int(x), int(y)
        nv += len(p); nr += 1
    lods.append({'eps': eps, 'minZoom': minZoom, 'rings': nr, 'pts': nv, 's': ''.join(out)})
    print('eps', eps, 'rings', nr, 'pts', nv, 'chars', len(out))
D = {'credit': '国土数値情報「土地利用細分メッシュ（昭和51年度）」（国土交通省）を加工、日本の外は Natural Earth',
     'top': TOP, 'west': WEST, 'dy': DY, 'dx': DX, 'datum': 'tky', 'lod': lods}
open(OUT, 'w').write('// 日本の陸地の形（1976年の海岸線と大きな湖）。scripts/coast/make_coast.py で生成\nwindow.JNR_1981_COAST=' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
