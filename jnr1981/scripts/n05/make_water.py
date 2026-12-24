# v15.74f102 車窓の川・湖：OpenStreetMap（Overture Maps base/water, ODbL）の水面を線路ぞいのデータに
#   python3 -I make_water.py paths.json water_jp.pkl ../../js/jnr1981_water.js → js/jnr1981_water_1.js …
#   water_jp.pkl は (subtype, class, is_intermittent, WKB) の並び（Overture の base/water を日本の範囲で切り出した物）
#   国土数値情報の土地利用（100mメッシュ）では幅100m未満の川がほとんど消えるため、川ぞいの線で川が見えなかった。
# 出力 window.JNR_1981_WATER = {step:100, e:{区間キー:'レーン;…'}}
#   e: 100m行ごと（make_land と同じ行数）に 左の水面までの距離・左の水面の幅・右の距離・右の幅（5m単位、AL の1文字、0=なし）。
#      距離は線路の中心から水面の手前の岸まで（300mまで）。幅は横に見た水面の長さ（川の線だけの所は川の種類から決めた幅）。
#      海（ocean）は入れない（海は土地利用のデータで描いている）。
import json, math, sys, os, pickle, collections, glob
import numpy as np, shapely
from shapely import STRtree
paths = json.load(open(sys.argv[1])); WD = pickle.load(open(sys.argv[2], 'rb')); OUT = sys.argv[3]
AL = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~"
POLY = {'river', 'canal', 'lake', 'reservoir', 'pond', 'water', 'lagoon'}
LINEW = {'river': 12, 'canal': 6}  # 川の線しかない所の幅（m）
geoms = []; kinds = []
for st_, cl, it, g in WD:
    if st_ == 'ocean' or cl in ('swimming_pool', 'fountain', 'wastewater', 'fish_pass', 'moat') : continue
    try: G = shapely.from_wkb(g)
    except Exception: continue
    if G is None or G.is_empty: continue
    if G.geom_type in ('Polygon', 'MultiPolygon') and (st_ in POLY or cl in POLY):
        if G.area < 2e-8: continue  # 約150m²より小さい池は入れない
        geoms.append(G); kinds.append(0)
    elif G.geom_type in ('LineString', 'MultiLineString') and not it and (cl in LINEW or st_ in LINEW):
        geoms.append(G); kinds.append(LINEW.get(cl, LINEW.get(st_, 0)))
del WD
print('water', len(geoms), collections.Counter(kinds), file=sys.stderr, flush=True)
geoms = np.array(geoms, dtype=object); kinds = np.array(kinds); tree = STRtree(geoms)
K = math.pi / 180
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
def proj(G, cx0, cy0):
    return shapely.transform(G, lambda c: np.c_[c[:, 0] * cx0, c[:, 1] * cy0])
resE = {}; st = collections.Counter()
for ki, (key, P) in enumerate(paths.items()):
    if len(P) < 2: continue
    lat0 = P[0][1]; cx0 = 111320 * math.cos(lat0 * K); cy0 = 110574
    pts = np.array(P, float); xy = np.c_[pts[:, 0] * cx0, pts[:, 1] * cy0]
    trk = shapely.LineString(xy); L = trk.length
    if L < 50: continue
    n = max(1, int(round(L / 100)))
    cand = tree.query(shapely.LineString(pts).buffer(0.0035))
    lanes = [['0'] * n for _ in range(4)]
    if len(cand):
        sc = (np.arange(n) + 0.5) * L / n
        C = shapely.get_coordinates(shapely.line_interpolate_point(trk, sc)); A = shapely.get_coordinates(shapely.line_interpolate_point(trk, np.clip(sc - 60, 0, L))); B = shapely.get_coordinates(shapely.line_interpolate_point(trk, np.clip(sc + 60, 0, L)))
        H = B - A; hl = np.hypot(H[:, 0], H[:, 1]); hl[hl == 0] = 1; H /= hl[:, None]; N = np.c_[-H[:, 1], H[:, 0]]
        GP = [proj(geoms[j], cx0, cy0) for j in cand]; KD = kinds[cand]
        GA = np.array(GP, dtype=object); t2 = STRtree(GA)
        for side, sg in ((0, 1), (2, -1)):
            rays = shapely.linestrings(np.stack([C + N * sg * 3, C + N * sg * 300], axis=1))
            ri, gi = t2.query(rays, predicate='intersects')
            best = {}
            for r_, g_ in zip(ri.tolist(), gi.tolist()):
                x = shapely.intersection(rays[r_], GA[g_])
                if x.is_empty: continue
                o = C[r_] + N[r_] * sg * 3
                if KD[g_] == 0:  # 水面：線分の手前の端と長さ
                    for q in shapely.get_parts(x):
                        cc = shapely.get_coordinates(q)
                        if len(cc) < 2: continue
                        ds = np.hypot(cc[:, 0] - o[0], cc[:, 1] - o[1]); d1 = float(ds.min()) + 3; w = float(ds.max() - ds.min())
                        if w < 4: continue
                        if r_ not in best or d1 < best[r_][0]: best[r_] = (d1, w)
                else:  # 川の線：交わる点を川のまん中とみる
                    for q in shapely.get_parts(x):
                        cc = shapely.get_coordinates(q)
                        d = float(np.hypot(cc[0, 0] - o[0], cc[0, 1] - o[1])) + 3; w = float(KD[g_]); d1 = max(6.0, d - w / 2)
                        if r_ not in best or d1 < best[r_][0] - 2: best[r_] = (d1, w)
            for r_, (d1, w) in best.items():
                lanes[side][r_] = AL[max(1, min(60, int(round(d1 / 5))))]; lanes[side + 1][r_] = AL[max(1, min(len(AL) - 1, int(round(w / 5))))]; st['hit'] += 1
    resE[key] = ';'.join(rle(l) for l in lanes); st['rows'] += n
    if ki % 50 == 0: print(ki, len(paths), key, dict(st), file=sys.stderr, flush=True)
head = 'window.JNR_1981_WATER = window.JNR_1981_WATER || ' + json.dumps({'credit': 'OpenStreetMap（© OpenStreetMap contributors、ODbL、Overture Maps Foundation 配布のデータ経由）を加工して作成', 'step': 100, 'e': {}}, ensure_ascii=False) + ';\n'
parts = []; cur = []; size = 0
for k in resE:
    if size > 380000: parts.append(cur); cur = []; size = 0
    cur.append(k); size += len(k.encode()) + len(resE[k]) + 10
if cur: parts.append(cur)
base = OUT[:-3] if OUT.endswith('.js') else OUT
for f in glob.glob(base + '_*.js'): os.remove(f)
tot = 0
for i, part in enumerate(parts):
    js = head + 'Object.assign(window.JNR_1981_WATER.e, ' + json.dumps({k: resE[k] for k in part}, ensure_ascii=False, separators=(',', ':')) + ');\n'
    open(f'{base}_{i + 1}.js', 'w').write(js); tot += len(js.encode())
print('files', len(parts), 'bytes', tot, dict(st), file=sys.stderr)
