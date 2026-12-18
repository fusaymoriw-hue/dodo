# v15.74k9 線路から見える大きな建物・場所を本物の位置に：学校・大学・病院・墓地・競技場
#   python3 -I make_bldg.py paths.json land_use.pkl ../../js/jnr1981_bldg.js → js/jnr1981_bldg_1.js …
#   land_use.pkl は Overture Maps base/land_use（OpenStreetMap 由来、ODbL）の日本分（/tmp/geo/fetch_base.py）。
#   2026年のデータなので1981年より後の学校・病院もふくむ（学校は多くが1981年にもあった）。工場は1976年の土地利用（L03）の区分で描いているので入れない。
# 出力 window.JNR_1981_BLDG = {e:{区間キー:'k,種別左右,距離m,長さm,奥行きm[,名前]|…'}}
#   k = make_land と同じ100m行（u→v）、左右 1=左 2=右（u→v の向き）。種別 S 学校 U 大学 H 病院 C 墓地 D 競技場。距離は線路からいちばん近い所。
import json, math, sys, os, pickle, collections, glob, re
import numpy as np, shapely
from shapely import STRtree, wkb
paths = json.load(open(sys.argv[1])); LU = pickle.load(open(sys.argv[2], 'rb')); OUT = sys.argv[3]
KIND = {'school': 'S', 'university': 'U', 'college': 'U', 'hospital': 'H', 'cemetery': 'C', 'grave_yard': 'C', 'stadium': 'D'}
MINA = {'S': 2500, 'U': 6000, 'H': 1500, 'C': 300, 'D': 8000}
JP = re.compile(r'[\u3040-\u30ff\u4e00-\u9fff]')
items = []
for r in LU:
    k = KIND.get(r['c'])
    if not k: continue
    g = wkb.loads(r['g'])
    if g.geom_type not in ('Polygon', 'MultiPolygon'): continue
    items.append((k, g, r['n'] if r['n'] and JP.search(r['n']) and len(r['n']) <= 18 else ''))
del LU
geoms = np.array([g for _, g, _ in items], dtype=object); tree = STRtree(geoms)
print('items', len(items), collections.Counter(k for k, _, _ in items), file=sys.stderr, flush=True)
K = math.pi / 180
res = {}; st = collections.Counter()
for key, P in paths.items():
    if len(P) < 2: continue
    lat0 = P[0][1]; cx0 = 111320 * math.cos(lat0 * K); cy0 = 110574
    pts = np.array(P, float); trk = shapely.LineString(np.c_[pts[:, 0] * cx0, pts[:, 1] * cy0]); L = trk.length
    if L < 50: continue
    n = max(1, int(round(L / 100)))
    cand = tree.query(shapely.LineString(pts).buffer(0.0032))
    out = []
    for j in cand:
        k, g, nm = items[j]
        G = shapely.transform(g, lambda a: np.c_[a[:, 0] * cx0, a[:, 1] * cy0])
        if G.area < MINA[k]: continue
        d = G.distance(trk)
        if d > 260 or G.intersects(trk): continue
        ex = shapely.get_coordinates(G.exterior if G.geom_type == 'Polygon' else G.convex_hull.exterior)
        ss = np.array([trk.project(shapely.Point(x, y)) for x, y in ex[:: max(1, len(ex) // 40)]])
        sa, sb = float(ss.min()), float(ss.max())
        if sb <= 0 or sa >= L: continue
        sa, sb = max(0, sa), min(L, sb)
        c = G.representative_point(); sc = trk.project(c); p0 = trk.interpolate(max(0, sc - 20)); p1 = trk.interpolate(min(L, sc + 20))
        cr = (p1.x - p0.x) * (c.y - p0.y) - (p1.y - p0.y) * (c.x - p0.x); side = 1 if cr > 0 else 2
        far = max(trk.distance(shapely.Point(x, y)) for x, y in ex[:: max(1, len(ex) // 40)])
        out.append((min(n - 1, int((sa + sb) / 2 / L * n)), k + str(side), int(d), int(min(400, sb - sa)), int(min(300, far - d)), nm.replace('|', '').replace(',', '')))
        st[k] += 1
    if out:
        out.sort(); res[key] = '|'.join(','.join(str(v) for v in o if v != '') for o in out)
print(dict(st), file=sys.stderr)
base = OUT[:-3] if OUT.endswith('.js') else OUT
for f in glob.glob(base + '_*.js'): os.remove(f)
head = 'window.JNR_1981_BLDG = window.JNR_1981_BLDG || ' + json.dumps({'credit': 'OpenStreetMap（© OpenStreetMap contributors、ODbL、Overture Maps Foundation 配布）を加工して作成', 'e': {}}, ensure_ascii=False) + ';\n'
parts = []; cur = {}; size = 0
for k, v in res.items():
    if size > 400000: parts.append(cur); cur = {}; size = 0
    cur[k] = v; size += len((k + v).encode()) + 8
if cur: parts.append(cur)
tot = 0
for i, part in enumerate(parts):
    js = head + 'Object.assign(window.JNR_1981_BLDG.e, ' + json.dumps(part, ensure_ascii=False, separators=(',', ':')) + ');\n'
    open(f'{base}_{i + 1}.js', 'w').write(js); tot += len(js.encode())
print('files', len(parts), 'bytes', tot, file=sys.stderr)
