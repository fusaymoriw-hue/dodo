# v15.74z19 沿線の目印（川・湖・山・島・岬・滝・峠・浜・谷・城・神社・寺）を地図データから取り出す
#   python3 make_marks.py paths.json ovdir out_prefix
#   paths.json: make_curves.py の区間キー 'u|v' → [[lon,lat],...]（u→v）
#   ovdir: Overture Maps（base テーマは OpenStreetMap 由来 ODbL、places は CDLA-Permissive-2.0）を
#          /tmp/ov/fetch.py・fetch_places.py で取り出した pkl（land water land_use places）
#   出力 window.JNR_1981_MARKS = {credit, e:{区間キー: "k,種別左右,距離m,名前[,標高]|..."}}
#     k = make_land.py と同じ 100m 行の番号（u→v）。左右 0=なし 1=左 2=右（u→v の向き）
#     種別 r川 q小川・用水 l湖 p山 i島 c岬 w滝 g峠 b浜 v谷 k城 s神社 t寺
import sys, json, math, pickle, collections, re
import shapely, numpy as np
import shapely.ops
from shapely import wkb, STRtree, LineString, Point
from shapely.ops import transform
paths = json.load(open(sys.argv[1])); OV = sys.argv[2]; OUTP = sys.argv[3]
K = math.pi / 180
JP = re.compile(r'[\u3040-\u30ff\u4e00-\u9fff]')
HANGUL = re.compile(r'[\uac00-\ud7af]')
def ok_name(n): return n and JP.search(n) and not HANGUL.search(n) and len(n) <= 16
def load(name): return pickle.load(open(f'{OV}/{name}.pkl', 'rb'))
cands = collections.defaultdict(list)  # kind → [(geom, name, ele, extra)]
print('loading', file=sys.stderr)
land = load('land')
for r in land:
    if not ok_name(r['n']): continue
    c = r['c']; g = wkb.loads(r['g'])
    if c in ('peak', 'volcano'):
        e = r.get('e')
        if e is None:
            try: e = float(r['t'].get('ele'))
            except Exception: e = None
        if e and e >= 300: cands['p'].append((g, r['n'], int(e), c == 'volcano'))
    elif c in ('island', 'islet'): cands['i'].append((g, r['n'], None, c))
    elif c == 'saddle': cands['g'].append((g, r['n'], None, None))
    elif c == 'beach': cands['b'].append((g, r['n'], None, None))
    elif c == 'valley': cands['v'].append((g, r['n'], None, None))
    elif c == 'cape': cands['c'].append((g, r['n'], None, None))
del land
water = load('water')
for r in water:
    if not ok_name(r['n']): continue
    s, c = r['s'], r['c']
    if s in ('river', 'stream') or (s == 'canal' and c == 'canal'):
        cands['r'].append((wkb.loads(r['g']), r['n'], None, s))
    elif s in ('lake', 'reservoir', 'pond') or (s == 'water' and c == 'water'):
        g = wkb.loads(r['g'])
        if g.geom_type in ('Polygon', 'MultiPolygon'): cands['l'].append((g, r['n'], None, s))
    elif c == 'cape': cands['c'].append((wkb.loads(r['g']), r['n'], None, None))
    elif c == 'waterfall': cands['w'].append((wkb.loads(r['g']), r['n'], None, None))
del water
lu = load('land_use')
for r in lu:
    if not ok_name(r['n']): continue
    t = r['t']
    if r['s'] == 'religious':
        rel = t.get('religion', '')
        k = 's' if rel == 'shinto' or re.search('神社|宮$|大社', r['n']) else 't' if rel == 'buddhist' or re.search('寺|院$', r['n']) else None
        if k: cands[k].append((wkb.loads(r['g']), r['n'], None, 'lu'))
    elif 'castle' in str(t) and '城' in r['n']: cands['k'].append((wkb.loads(r['g']), r['n'], None, 'lu'))
del lu
for r in load('places'):
    if not ok_name(r['n']) or (r.get('conf') or 0) < 0.6: continue
    c = r['c']; g = wkb.loads(r['g'])
    if c == 'shrine' or (c and 'shinto' in c): cands['s'].append((g, r['n'], None, 'pl'))
    elif c == 'buddhist_place_of_worship' or (c and 'temple' in c): cands['t'].append((g, r['n'], None, 'pl'))
    elif c == 'castle' and '城' in r['n'] and not re.search('ホテル|キャッスル|マンション|ハイツ|荘|館', r['n']): cands['k'].append((g, r['n'], None, 'pl'))
def clean(kd, nm):
    nm = re.sub(r'[（(].*?[)）]', '', nm).strip().split(' ')[0].split('\u3000')[0]
    if kd == 'k':
        m = re.match(r'^(.+?城)', nm); return m.group(1) if m else None
    if kd in ('s', 't'):
        if re.search('会館|斎場|学会|庫裡|会堂|教会|殿$|事務所|保育|幼稚園|墓', nm): return None
        if re.search('(神社|宮|社|稲荷|権現|八幡|天神|明神)$', nm): return nm if kd == 's' or '神社' in nm else nm
        if re.search('(寺|院|庵|堂|坊|不動|観音|大師)$', nm): return nm
        return None
    return nm
trees = {k: STRtree([x[0] for x in v]) for k, v in cands.items()}
print({k: len(v) for k, v in cands.items()}, file=sys.stderr)
# 種別ごとの「線路からの距離」の上限（m）
RAD = {'l': 3000, 'p': 60000, 'i': 9000, 'c': 3000, 'w': 400, 'g': 1500, 'b': 600, 'v': 1200, 'k': 2500, 's': 160, 't': 160}
def xy(lon, lat, lat0): return (lon * 111320 * math.cos(lat0 * K), lat * 110574)
res = {}; stat = collections.Counter()
for key, P in paths.items():
    if len(P) < 2: continue
    lat0 = P[0][1]
    pts = [xy(lon, lat, lat0) for lon, lat in P]
    line = LineString(pts); L = line.length
    if L < 50: continue
    n = max(1, int(round(L / 100)))
    SC = np.array([111320 * math.cos(lat0 * K), 110574.0]); proj = lambda g: shapely.transform(g, lambda a: a * SC)
    lons = [p[0] for p in P]; lats = [p[1] for p in P]
    def bbox(rad):
        dy = rad / 110574; dx = rad / (111320 * math.cos(lat0 * K))
        return shapely.box(min(lons) - dx, min(lats) - dy, max(lons) + dx, max(lats) + dy)
    def side_at(s, q):
        a = line.interpolate(max(0, s - 60)); b = line.interpolate(min(L, s + 60)); c = line.interpolate(s)
        cr = (b.x - a.x) * (q.y - c.y) - (b.y - a.y) * (q.x - c.x)
        return 1 if cr > 0 else 2  # 1=左 2=右
    rowk = lambda s: min(n - 1, max(0, int(s / L * n)))
    out = []
    # 川：線路と交わる所
    seen = []
    for gi in trees['r'].query(bbox(50)):
        g, nm, _, sub = cands['r'][gi]; G = proj(g)
        if not G.intersects(line): continue
        X = G.intersection(line) if G.geom_type in ('LineString', 'MultiLineString') else None
        if X is None:  # 川の面：わたる長さ＝川はば
            X2 = line.intersection(G)
            parts = getattr(X2, 'geoms', [X2])
            for p in parts:
                if p.is_empty or p.length <= 0: continue
                s = line.project(Point(p.coords[0])); seen.append((s, nm, p.length, sub))
            continue
        parts = getattr(X, 'geoms', [X])
        for p in parts:
            if p.is_empty: continue
            q = p if p.geom_type == 'Point' else Point(p.coords[0])
            seen.append((line.project(q), nm, 0, sub))
    seen.sort()
    acc = []
    for s, nm, w, sub in seen:
        same = [a for a in acc if a[1] == nm and abs(a[0] - s) < 600]
        if same:
            a = same[0]; a[2] = max(a[2], w); continue
        acc.append([s, nm, w, sub])
    for s, nm, w, sub in acc:
        kd = 'r' if sub == 'river' else 'q'; out.append((rowk(s), kd, 0, int(w), nm, None)); stat[kd] += 1
    # 面・点の目印：線路にいちばん近い所（区間で1つ。湖・島は形が長いので近づく所ごと）
    for kd in ('l', 'i', 'c', 'w', 'g', 'b', 'v', 'k', 's', 't'):
        if kd not in trees: continue
        rad = RAD[kd]; got = []
        for gi in trees[kd].query(bbox(rad)):
            g, nm, ele, ex = cands[kd][gi]; G = proj(g)
            if kd == 'l':
                A = G.area
                if A < 20000: continue
                r2 = 3000 if A > 5e6 else 1200 if A > 5e5 else 500
            elif kd == 'i': r2 = 9000 if ex == 'island' else 2500
            else: r2 = rad
            d = G.distance(line)
            if d > r2: continue
            if kd == 'i' and (d == 0 or nm in ('本州', '北海道', '九州', '四国')): continue
            nm = clean(kd, nm)
            if not nm: continue
            if kd in ('s', 't', 'k') and G.geom_type != 'Point': q = G.representative_point()
            else: q = shapely.ops.nearest_points(G, line)[0] if d > 0 else G.representative_point()
            s = line.project(q); sd = side_at(s, q) if d > 20 else 0
            if kd == 'l' and d == 0: sd = 0
            k2 = 's' if kd in ('s', 't') and re.search('(神社|宮|社|稲荷|権現|八幡|天神|明神)$', nm) else kd
            got.append((rowk(s), k2, sd, int(d), nm, int(G.area / 1e4) if kd == 'l' else None))
        # 同じ名前は区間で1つ（いちばん近い）
        best = {}
        for x in got:
            if x[4] not in best or x[3] < best[x[4]][3]: best[x[4]] = x
        for x in best.values(): out.append(x); stat[kd] += 1
    # 山：1kmごとに見上げる角度（標高/距離）がいちばんの山、左右それぞれ
    peaks = [(proj(cands['p'][gi][0]), cands['p'][gi]) for gi in trees['p'].query(bbox(60000))]
    if peaks:
        cand = []
        for s in [min(L, (j + 0.5) * 1000) for j in range(max(1, int(L // 1000)))] if L > 1000 else [L / 2]:
            c = line.interpolate(s)
            for G, (g, nm, ele, vol) in peaks:
                d = max(800, c.distance(G))
                sc = ele / d * (1.25 if vol else 1) * (1.1 if re.search('(山|岳|ヌプリ)$', nm) else 1)
                if d > 60000 or sc < (0.05 if ele < 2000 else 0.035): continue
                cand.append((sc, s, nm, ele, G, d))
        cand.sort(key=lambda x: -x[0]); acc = []
        for sc, s, nm, ele, G, d in cand:
            if any(a[2] == nm for a in acc): continue
            if any(a[4].distance(G) < 3000 for a in acc): continue
            sd = side_at(s, G)
            if any(abs(a[1] - s) < 5000 and a[6] == sd for a in acc): continue
            acc.append((sc, s, nm, ele, G, d, sd))
            if len(acc) >= max(2, int(L / 4000)): break
        for sc, s, nm, ele, G, d, sd in acc:
            out.append((rowk(s), 'p', sd, int(d), nm, ele)); stat['p'] += 1
    if not out: continue
    out.sort()
    res[key] = '|'.join(f"{k},{kd}{sd},{d},{re.sub('[|,]', '', nm)}" + (f",{e}" if e is not None else '') for k, kd, sd, d, nm, e in out)
print('edges', len(res), dict(stat), file=sys.stderr)
credit = '沿線の目印: © OpenStreetMap contributors (ODbL) via Overture Maps Foundation / Overture Maps places (CDLA-Permissive-2.0)'
items = sorted(res.items()); files = []; cur = {}; size = 0
for k, v in items:
    b = len(k.encode()) + len(v.encode()) + 8
    if size + b > 440000 and cur: files.append(cur); cur = {}; size = 0
    cur[k] = v; size += b
if cur: files.append(cur)
for i, f in enumerate(files, 1):
    js = ('/* ' + credit + ' */\n(function(){var M=window.JNR_1981_MARKS=window.JNR_1981_MARKS||{credit:' + json.dumps(credit, ensure_ascii=False) + ',e:{}};var e=' + json.dumps(f, ensure_ascii=False, separators=(',', ':')) + ';for(var k in e)M.e[k]=e[k];})();\n')
    open(f'{OUTP}_{i}.js', 'w').write(js); print(f'{OUTP}_{i}.js', len(js.encode()), file=sys.stderr)
