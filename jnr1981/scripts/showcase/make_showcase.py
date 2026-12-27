# v15.74z15 見本の1区間（小田原→熱海）の手作りデータ。
#   python3 make_showcase.py /tmp/n05/paths.json ../../js/jnr1981_showcase.js
# 線路の形は 国土数値情報 N05（paths.json の '小田原|熱海'）。目印の位置は地図から読んだ経緯度（おおよそ）。
import json, math, sys
P = json.load(open(sys.argv[1]))['小田原|熱海']
K = math.cos(math.radians(35.2))
xy = lambda lon, lat: ((lon - 139.1) * 111320 * K, (lat - 35.2) * 110950)
Q = [xy(*p) for p in P]
c = [0]
for i in range(1, len(Q)): c.append(c[-1] + math.dist(Q[i-1], Q[i]))
L = c[-1]
def proj(lon, lat):
  x, y = xy(lon, lat); best = (1e18, 0, 0)
  for i in range(len(Q) - 1):
    ax, ay = Q[i]; bx, by = Q[i+1]; dx, dy = bx - ax, by - ay; L2 = dx*dx + dy*dy or 1
    t = max(0, min(1, ((x-ax)*dx + (y-ay)*dy) / L2)); px, py = ax + t*dx, ay + t*dy; dd = math.hypot(x-px, y-py)
    if dd < best[0]: best = (dd, c[i] + t*math.sqrt(L2), -1 if dx*(y-ay) - dy*(x-ax) > 0 else 1)
  return {'s': round(best[1]), 'side': best[2], 'd': round(best[0])}
def at(s):
  for i in range(1, len(c)):
    if c[i] >= s: t = (s - c[i-1]) / ((c[i] - c[i-1]) or 1); return (Q[i-1][0] + t*(Q[i][0]-Q[i-1][0]), Q[i-1][1] + t*(Q[i][1]-Q[i-1][1]))
  return Q[-1]
pts = [[round(s), *[round(v) for v in at(s)]] for s in range(0, int(L) + 1, 100)] + [[round(L), *[round(v) for v in Q[-1]]]]
# 線路の海面からの高さ（m、駅の標高などからの推定）
hs = [[0, 13], [1600, 8], [2300, 9], [3200, 16], [4600, 30], [6400, 45], [6900, 45], [8700, 52], [10500, 50], [11900, 45], [13500, 35], [15200, 25], [16200, 28], [18800, 62], [L, 72]]
near = [
  dict(k='castle', **proj(139.1533, 35.2508)),          # 小田原城 天守（1960年再建、三重四階）
  dict(k='port', s0=1850, s1=2500, **{kk: v for kk, v in proj(139.1475, 35.2380).items() if kk != 's'}),  # 早川の漁港
  dict(k='shiraito', s0=6626, s1=6832),                 # 白糸川橋梁（上路ワーレントラス 199m、国鉄時代は白）
  dict(k='road', s0=2500, s1=11600),                    # 国道135号（海ぞい）
  dict(k='mikan', s0=2600, s1=11800),                   # 斜面のみかん畑と石垣
  dict(k='onsen', s0=14300, s1=16200),                  # 湯河原の温泉旅館
  dict(k='hotels', s0=18750, s1=round(L)),                     # 熱海の大きなホテル
]
seaRef = proj(139.17, 35.04)  # 初島の側＝海の側
# 遠くの山・島（円すいの集まり：経度, 緯度, 高さm, すその半径m, 形 0=とがる〜1=台地）
far = {
  'oshima': [[139.396, 34.727, 758, 5200, 0.55], [139.380, 34.765, 420, 4200, 0.5], [139.405, 34.695, 430, 4200, 0.5], [139.365, 34.785, 120, 1800, 0.4], [139.435, 34.675, 120, 1800, 0.4]],
  'hatsushima': [[139.170, 35.040, 50, 900, 0.85]],
  'manazuru': [[139.150, 35.152, 95, 1300, 0.6], [139.162, 35.141, 55, 800, 0.6]],
  'izu': [[139.045, 35.070, 640, 4500, 0.4], [139.070, 35.015, 520, 4500, 0.4], [139.095, 34.965, 450, 4200, 0.4], [139.020, 34.880, 1400, 11000, 0.3]],
  'miura': [[139.640, 35.230, 200, 9000, 0.6]],
  'boso': [[139.880, 35.080, 350, 16000, 0.5]],
}
farL = {k: [[*[round(v) for v in xy(a, b)], h, r, f] for a, b, h, r, f in v] for k, v in far.items()}
out = {'小田原|熱海': {'L': round(L), 'sea': seaRef['side'], 'pts': pts, 'hs': [[round(a), b] for a, b in hs], 'near': near, 'far': farL}}
src = ('// v15.74z15 見本の1区間（小田原→熱海）の手作りデータ。scripts/showcase/make_showcase.py で作る。\n'
       '// 線路の形：「国土数値情報（鉄道時系列データ N05-22）」（国土交通省）を加工。目印の位置・線路の高さはおおよそ（推定）。\n'
       'window.JNR_SHOWCASE_DATA = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(sys.argv[2], 'w').write(src)
print(round(L), near, seaRef, len(src))
