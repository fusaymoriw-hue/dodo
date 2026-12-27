# v15.74f114 車窓の海：線路から本物の海（OpenStreetMap の海岸線、Overture Maps base/water の ocean, ODbL）までの距離を線路ぞいのデータに
#   python3 -I make_sea.py paths.json water_jp.pkl ../../js/jnr1981_land_ ../../js/jnr1981_sea_1.js
#   国土数値情報の土地利用の帯は線路から約250mまでなので、300〜470m先に海がある所の約9割が陸のままだった。
# 出力 window.JNR_1981_SEA = {step:100, unit:12, e:{区間キー:'左;右'}}
#   100m行ごと（jnr1981_land と同じ行数）に、線路の中心から海までの距離（12m単位、AL の1文字、0=720m以内に海なし）。
#   細い水路や港の奥は海とみなさない（その先200mの7割以上が海の所だけ）。1つだけ飛び出した行は前後の行でならす。
import json, math, pickle, re, sys, glob
import numpy as np, shapely
from shapely import STRtree
paths = json.load(open(sys.argv[1])); LAND = sys.argv[3]; OUT = sys.argv[4]
AL = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~"
UNIT = 12; MAXD = 720; K = math.pi / 180
G = [shapely.from_wkb(q[3]) for q in pickle.load(open(sys.argv[2], 'rb')) if q[0] == 'ocean']
G = np.array([shapely.make_valid(g) for g in G if g.geom_type in ('Polygon', 'MultiPolygon')], dtype=object); tree = STRtree(G)
rows = {}
for f in glob.glob(LAND + '*.js'):
    for l in open(f):
        if not l.startswith('Object.assign'): continue
        for k, v in json.loads(l[l.index('{'):l.rindex('}') + 1]).items():
            n = 0
            for m in re.finditer(r'[0-9A-Z]([a-z]*)', v.split(';')[0]):
                r = 0
                for ch in m[1]: r = r * 26 + ord(ch) - 97
                n += r + 1 if m[1] else 1
            rows[k] = n
def rle(vals):
    out = []; i = 0
    while i < len(vals):
        j = i
        while j + 1 < len(vals) and vals[j + 1] == vals[i]: j += 1
        out.append(vals[i]); n = j - i
        if n > 0:
            s = ''
            while True:
                s = chr(97 + n % 26) + s; n //= 26
                if n == 0: break
            out.append(s)
        i = j + 1
    return ''.join(out)
res = {}; hit = 0; ds = np.arange(6, MAXD + 211, 6)
for key, P in paths.items():
    if len(P) < 2 or key not in rows: continue
    cx = 111320 * math.cos(P[0][1] * K); cy = 110574; pts = np.array(P, float); trk = shapely.LineString(np.c_[pts[:, 0] * cx, pts[:, 1] * cy]); L = trk.length; n = rows[key]
    if L < 50: continue
    box = shapely.box(pts[:, 0].min() - .012, pts[:, 1].min() - .012, pts[:, 0].max() + .012, pts[:, 1].max() + .012)
    cand = tree.query(shapely.LineString(pts).buffer(0.011)); GP = [shapely.intersection(G[j], box) for j in cand]
    GP = [shapely.transform(g, lambda c: np.c_[c[:, 0] * cx, c[:, 1] * cy]) for g in GP if not g.is_empty]
    if not GP: continue
    U = shapely.union_all(GP); shapely.prepare(U); sc = (np.arange(n) + .5) * L / n
    at = lambda s: shapely.get_coordinates(shapely.line_interpolate_point(trk, np.clip(s, 0, L)))
    C = at(sc); H = at(sc + 60) - at(sc - 60); hl = np.hypot(H[:, 0], H[:, 1]); hl[hl == 0] = 1; H /= hl[:, None]; N = np.c_[-H[:, 1], H[:, 0]]; lanes = []
    for sg in (1, -1):  # 左、右（paths の進む向き）
        PT = C[:, None, :] + N[:, None, :] * sg * ds[None, :, None]; h = shapely.contains_xy(U, PT[..., 0].ravel(), PT[..., 1].ravel()).reshape(n, -1)
        cs = np.cumsum(np.c_[np.zeros(n), h], axis=1); w = 33; frac = (cs[:, w:] - cs[:, :-w]) / w; ok = h[:, :frac.shape[1]] & (frac >= .7); ok[:, ds[:frac.shape[1]] > MAXD] = False
        d = np.where(ok.any(1), np.maximum(1, np.round(ds[ok.argmax(1)] / UNIT)), 99).astype(int)
        q = d.copy()
        for i in range(1, n - 1): q[i] = sorted(d[i - 1:i + 2])[1]
        q[q == 99] = 0; q = np.minimum(q, 60); hit += int((q > 0).sum()); lanes.append(rle([AL[x] for x in q]))
    if any(l.strip('abcdefghijklmnopqrstuvwxyz') != '0' for l in lanes): res[key] = ';'.join(lanes)
js = 'window.JNR_1981_SEA = ' + json.dumps({'credit': 'OpenStreetMap（© OpenStreetMap contributors、ODbL、Overture Maps Foundation 配布のデータ経由）を加工して作成', 'step': 100, 'unit': UNIT, 'e': res}, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(OUT, 'w').write(js); print('区間', len(res), '海のある行', hit, 'bytes', len(js.encode()))
