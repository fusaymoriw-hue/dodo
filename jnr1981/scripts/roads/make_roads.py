# v15.74k8 車窓の道路：OpenStreetMap（Overture Maps transportation/segment, ODbL）の車道を線路ぞいのデータに
#   python3 make_roads.py paths.json roads_all.pkl land置き場(js) ../../js/jnr1981_roads.js → js/jnr1981_roads_1.js …
#   roads_all.pkl は (class, [(['is_bridge'|'is_tunnel'], between)], 座標[lon,lat]) の並び（/tmp/geo/roads_all.py で作る）
# 出力 window.JNR_1981_ROADS = {step:100, e:{区間キー:'レーン;…'}, x:{区間キー:'踏切…'}}
#   e: 100m行ごと（make_land と同じ行数）に 左の道の距離・左の道の種類・右の距離・右の種類。距離は5m単位（AL の1文字、0=なし、最大200m）。
#      種類 1 生活道路 / 2 県道級（tertiary・secondary）/ 3 国道級（primary・trunk）。線路とほぼ並ぶ（35°以内）いちばん近い車道。
#   x: 線路と交わる車道を「位置（100m行の単位×10、36進） 種類(L 踏切/O 跨線橋/U 線路の下) 道の種類」を ' ' でつなぐ。距離は区間の頭から。
#   高速道路（motorway）は1981年にあったか分からないので入れない。2026年の道なので、1981年より後のバイパスなどもふくむ。
import json, math, sys, os, pickle, collections, glob
import numpy as np, shapely
from shapely import STRtree
paths = json.load(open(sys.argv[1])); RD = pickle.load(open(sys.argv[2], 'rb')); OUT = sys.argv[4]
AL = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~"
CL = {'residential': 1, 'unclassified': 1, 'living_street': 1, 'tertiary': 2, 'secondary': 2, 'primary': 3, 'trunk': 3}
rd = [(CL[c], f, g) for c, f, g in RD if c in CL and len(g) >= 2]; del RD
print('roads', len(rd), file=sys.stderr, flush=True)
lines = np.array([shapely.LineString(g) for _, _, g in rd], dtype=object); tree = STRtree(lines)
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
def b36(n):
    s = ''
    while True:
        s = '0123456789abcdefghijklmnopqrstuvwxyz'[n % 36] + s; n //= 36
        if n == 0: return s
resE = {}; resX = {}; st = collections.Counter()
for ki, (key, P) in enumerate(paths.items()):
    if len(P) < 2: continue
    lat0 = P[0][1]; cx0 = 111320 * math.cos(lat0 * K); cy0 = 110574
    pts = np.array(P, float); xy = np.c_[pts[:, 0] * cx0, pts[:, 1] * cy0]
    trk = shapely.LineString(xy); L = trk.length
    if L < 50: continue
    n = max(1, int(round(L / 100)))
    ll_buf = shapely.LineString(pts).buffer(0.0028)
    cand = tree.query(ll_buf)
    sc = (np.arange(n) + 0.5) * L / n
    C = shapely.get_coordinates(shapely.line_interpolate_point(trk, sc)); A = shapely.get_coordinates(shapely.line_interpolate_point(trk, np.clip(sc - 60, 0, L))); B = shapely.get_coordinates(shapely.line_interpolate_point(trk, np.clip(sc + 60, 0, L)))
    H = B - A; hl = np.hypot(H[:, 0], H[:, 1]); hl[hl == 0] = 1; H /= hl[:, None]; N = np.c_[-H[:, 1], H[:, 0]]
    lanes = [['0'] * n for _ in range(4)]; xs = []
    if len(cand):
        segs = []; cls = []; owner = []
        for j in cand:
            g = shapely.get_coordinates(lines[j]); g = np.c_[g[:, 0] * cx0, g[:, 1] * cy0]
            for a in range(len(g) - 1): segs.append((g[a], g[a + 1])); cls.append(rd[j][0]); owner.append(j)
        S = shapely.linestrings(np.array(segs)); D = np.array([b - a for a, b in segs]); DL = np.hypot(D[:, 0], D[:, 1]); DL[DL == 0] = 1; D /= DL[:, None]; cls = np.array(cls)
        st2 = STRtree(S)
        for side, sg in ((0, 1), (2, -1)):
            rays = shapely.linestrings(np.stack([C + N * sg * 3, C + N * sg * 200], axis=1))
            ri, si = st2.query(rays, predicate='intersects')
            if len(ri):
                ok = np.abs((D[si] * H[ri]).sum(1)) > 0.82
                ri, si = ri[ok], si[ok]
                p = shapely.get_coordinates(shapely.intersection(rays[ri], S[si]).centroid if False else shapely.intersection(rays[ri], S[si]))
                # intersection は点（まれに線）。点の数が合わない時は centroid
                if len(p) != len(ri): p = shapely.get_coordinates(shapely.centroid(shapely.intersection(rays[ri], S[si])))
                dist = np.hypot(p[:, 0] - C[ri, 0], p[:, 1] - C[ri, 1])
                best = {}
                for r_, d_, c_ in zip(ri.tolist(), dist.tolist(), cls[si].tolist()):
                    if r_ not in best or d_ < best[r_][0]: best[r_] = (d_, c_)
                for r_, (d_, c_) in best.items():
                    lanes[side][r_] = AL[max(1, min(40, int(round(d_ / 5))))]; lanes[side + 1][r_] = str(c_); st['par'] += 1
        # 踏切・跨線橋
        LOC = [shapely.LineString(np.c_[shapely.get_coordinates(lines[j])[:, 0] * cx0, shapely.get_coordinates(lines[j])[:, 1] * cy0]) for j in cand]; hit = shapely.intersection(trk, np.array(LOC, dtype=object))
        for j, h, rl in zip(cand, hit, LOC):
            if h.is_empty: continue
            for q in shapely.get_parts(h):
                if q.geom_type != 'Point': continue
                s_ = trk.project(q); fr = rl.project(q, normalized=True)
                kind = 'L'
                for vals, bt in rd[j][1]:
                    if bt is None or bt[0] - 0.02 <= fr <= bt[1] + 0.02: kind = 'O' if 'is_bridge' in vals else 'U' if 'is_tunnel' in vals else kind
                xs.append((int(round(s_)), kind, rd[j][0])); st['x' + kind] += 1
    xs.sort(); ded = []
    for x in xs:
        if ded and abs(ded[-1][0] - x[0]) < 12: continue
        ded.append(x)
    resE[key] = ';'.join(rle(l) for l in lanes); resX[key] = ' '.join(f'{b36(int(round(s_ / L * n * 10)))}{k}{c}' for s_, k, c in ded)
    st['rows'] += n
    if ki % 50 == 0: print(ki, len(paths), key, dict(st), file=sys.stderr, flush=True)
head = 'window.JNR_1981_ROADS = window.JNR_1981_ROADS || ' + json.dumps({'credit': 'OpenStreetMap（© OpenStreetMap contributors、ODbL、Overture Maps Foundation 配布のデータ経由）を加工して作成', 'step': 100, 'e': {}, 'x': {}}, ensure_ascii=False) + ';\n'
parts = []; cur = []; size = 0
for k in resE:
    if size > 380000: parts.append(cur); cur = []; size = 0
    cur.append(k); size += len(k.encode()) * 2 + len(resE[k]) + len(resX[k]) + 20
if cur: parts.append(cur)
base = OUT[:-3] if OUT.endswith('.js') else OUT
for f in glob.glob(base + '_*.js'): os.remove(f)
tot = 0
for i, part in enumerate(parts):
    js = head + 'Object.assign(window.JNR_1981_ROADS.e, ' + json.dumps({k: resE[k] for k in part}, ensure_ascii=False, separators=(',', ':')) + ');\nObject.assign(window.JNR_1981_ROADS.x, ' + json.dumps({k: resX[k] for k in part}, ensure_ascii=False, separators=(',', ':')) + ');\n'
    open(f'{base}_{i + 1}.js', 'w').write(js); tot += len(js.encode())
print('files', len(parts), 'bytes', tot, dict(st), file=sys.stderr)
