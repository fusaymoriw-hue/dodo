# v15.74k9 トンネル・鉄橋の名前（車内放送・字幕用）
#   python3 -I make_tnames.py paths.json tnames.pkl ../../js/jnr1981_tnames.js
#   tnames.pkl: OpenStreetMap（Overture Maps の線路の names.primary / names.rules。ODbL）でトンネル・橋の名前がついた線路の小片
#              [(T|B, 名前, [[lon,lat],...])]（/tmp/geo/tnames.py）。OSM に名前がない長いトンネルは下の FAMOUS（だいたいの中心）で補う。
# 出力 window.JNR_1981_TNAMES = {e:{区間キー:'k0,k1,T|B,名前|…'}}  k0〜k1 = make_land と同じ100m行（u→v）
import json, math, sys, pickle, re, collections
import numpy as np, shapely
from shapely import STRtree
paths = json.load(open(sys.argv[1])); TN = pickle.load(open(sys.argv[2], 'rb')); OUT = sys.argv[3]
# 1981年の国鉄の長いトンネル（名前・中心のだいたいの緯度経度）。OSM に名前がない時だけ使う（中心から2km以内の区間の、いちばん長いトンネル）
FAMOUS = [('丹那トンネル', 35.100, 139.010), ('清水トンネル', 36.850, 138.925), ('新清水トンネル', 36.845, 138.930), ('北陸トンネル', 35.700, 136.140),
          ('頸城トンネル', 37.125, 138.020), ('深坂トンネル', 35.560, 136.140), ('笹子トンネル', 35.618, 138.800), ('仙山トンネル', 38.310, 140.440),
          ('関門トンネル', 33.930, 130.930), ('新狩勝トンネル', 43.070, 142.780), ('東山トンネル', 34.985, 135.778), ('逢坂山トンネル', 34.990, 135.845),
          ('石北トンネル', 43.790, 143.070)]
def clean(n):
    n = re.sub(r'^(JR|国鉄)?\S*?線\s*', '', n) if re.match(r'^(JR|国鉄)\S*線\s', n) or re.match(r'^JR\S+線', n) else n
    n = re.sub(r'^(国重要文化財|登録有形文化財)\s*', '', n)
    return n.strip()
segs = [(k, clean(n), np.array(g, float)) for k, n, g in TN]
lines = np.array([shapely.LineString(g) for _, _, g in segs], dtype=object); tree = STRtree(lines)
K = math.pi / 180; res = collections.defaultdict(list); st = collections.Counter()
for key, P in paths.items():
    if len(P) < 2: continue
    lat0 = P[0][1]; cx0 = 111320 * math.cos(lat0 * K); cy0 = 110574
    pts = np.array(P, float); trk = shapely.LineString(np.c_[pts[:, 0] * cx0, pts[:, 1] * cy0]); L = trk.length
    if L < 50: continue
    n = max(1, int(round(L / 100)))
    got = {}
    for j in tree.query(shapely.LineString(pts).buffer(0.0004)):
        k, nm, g = segs[j]; G = np.c_[g[:, 0] * cx0, g[:, 1] * cy0]
        if not nm or max(trk.distance(shapely.Point(x, y)) for x, y in G) > 40: continue
        ss = [trk.project(shapely.Point(x, y)) for x, y in G]; a, b = min(ss), max(ss)
        if b - a < 20: continue
        q = got.get((k, nm)); got[(k, nm)] = (min(a, q[0]), max(b, q[1])) if q else (a, b)
    for (k, nm), (a, b) in got.items():
        ka, kb = min(n - 1, int(a / L * n)), min(n - 1, int(b / L * n))
        if k == 'B' and kb - ka > 15: continue  # 橋の印が一部だけの長い小片（どの橋か決められない）
        res[key].append((ka, kb, k, nm)); st[k] += 1
    for nm, la, lo in FAMOUS:
        if any(x[3] == nm for x in res[key]): continue
        p = shapely.Point(lo * cx0, la * cy0)
        if trk.distance(p) > 2000: continue
        s = trk.project(p); kk = min(n - 1, int(s / L * n)); res[key].append((kk, kk, 'F', nm)); st['F'] += 1
out = {k: '|'.join(f'{a},{b},{t},{nm}' for a, b, t, nm in sorted(v)) for k, v in res.items() if v}
js = 'window.JNR_1981_TNAMES = ' + json.dumps({'credit': 'OpenStreetMap（© OpenStreetMap contributors、ODbL、Overture Maps Foundation 配布）を加工して作成', 'e': out}, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(OUT[:-3] + '_1.js', 'w').write(js); print(dict(st), 'edges', len(out), 'bytes', len(js.encode()), file=sys.stderr)
