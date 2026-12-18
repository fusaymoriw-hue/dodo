# v15.74m6 2Dの地図の山の色：国土数値情報「標高・傾斜度3次メッシュ（G04-a-11）」1kmメッシュの平均標高を、地図用の灰色の PNG にする
#   python3 make_map_elev.py G04-a-11のzipフォルダ ../../js/jnr1981_map_elev.js
#   zip は nlftp.mlit.go.jp/ksj/gml/data/G04-a/G04-a-11/G04-a-11_{1次メッシュ}-jgd_GML.zip（世界測地系）
#   格子：北 46.6667° から南 30° まで 1/120°（約0.9km）ごと 2000 行、西 128° から 146° まで 1/80°（約1.1km）ごと 1440 列。
#   画素の値 0 = データなし（海）、1..255 = 標高 h を sqrt(h/3800) で 1..255 に（低い所を細かく）。
#   読む側（viewer_app.js _buildElevTint）は色と陰影（北西からの光）をつけて、陸の形で切り抜いて描く。
#   PLiCy の 500KB 制限のため、北半分・南半分の2つの PNG（data: URL）に分けて1つの js に入れる。
import sys, os, glob, zipfile, struct, base64, json, math
import numpy as np, cv2
SRC, OUT = sys.argv[1], sys.argv[2]
R, C = 2000, 1440
h = np.full((R, C), np.nan, np.float32)
for z in sorted(glob.glob(os.path.join(SRC, 'G04-a-11_*-jgd_GML.zip'))):
    m1 = os.path.basename(z).split('_')[1].split('-')[0]
    la, lo = int(m1[:2]), int(m1[2:])
    if lo < 28 or lo >= 46 or la > 69: continue
    zf = zipfile.ZipFile(z); nm = [n for n in zf.namelist() if n.endswith('.dbf')][0]
    d = zf.read(nm); n, hl, rl = struct.unpack('<IHH', d[4:12])
    for i in range(n):
        r = d[hl + i * rl + 1: hl + (i + 1) * rl]
        c = r[0:8].decode().strip()
        try: av = float(r[8:15].decode())
        except ValueError: continue
        if av < -100: continue
        q, v, rr, w = int(c[4]), int(c[5]), int(c[6]), int(c[7])
        row = (69 - la) * 80 + (79 - (q * 10 + rr)); col = (lo - 28) * 80 + v * 10 + w
        if 0 <= row < R and 0 <= col < C: h[row, col] = av
img = np.zeros((R, C), np.uint8)
ok = ~np.isnan(h)
img[ok] = np.clip(np.round(np.sqrt(np.maximum(h[ok], 0) / 3800) * 254) + 1, 1, 255).astype(np.uint8)
print('cells', int(ok.sum()), 'max', float(np.nanmax(h)))
parts = []
for a, b in ((0, R // 2), (R // 2, R)):
    okp, png = cv2.imencode('.png', img[a:b], [cv2.IMWRITE_PNG_COMPRESSION, 9])
    parts.append({'row0': a, 'rows': b - a, 'png': 'data:image/png;base64,' + base64.b64encode(png.tobytes()).decode()})
    print('part', a, len(png))
D = {'credit': '国土数値情報「標高・傾斜度3次メッシュ」（国土交通省）を加工', 'top': 46 + 2 / 3, 'west': 128, 'dy': 1 / 120, 'dx': 1 / 80,
     'width': C, 'height': R, 'scale': 'sqrt(h/3800)*254+1', 'parts': parts}
open(OUT, 'w').write('// 2Dの地図の山の色（1kmメッシュの平均標高）。scripts/elev/make_map_elev.py で生成\nwindow.JNR_1981_MAP_ELEV=' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
