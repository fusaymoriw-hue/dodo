# v15.74k9 車窓の高速道路：1981年に開通していた区間だけ（国土数値情報 高速道路時系列 N06）
#   python3 -I make_hwy.py paths.json N06-24_HighwaySection.geojson(UTF-8) ../../js/jnr1981_hwy.js → js/jnr1981_hwy_1.js
#   N06_001 供用開始年 ≤ 1981 かつ 設置期間 N06_002〜N06_003 に1981をふくむ区間。
# 出力 window.JNR_1981_HWY = {step:100, e:{区間キー:'左;右'}, x:{区間キー:'交差…'}}
#   e: 100m行ごとに 左・右のいちばん近い（線路とほぼ並ぶ 35°以内）高速道路の距離（5m単位、AL 1文字、0=なし、最大315m）。
#      都市高速（首都高速・阪神高速・名古屋高速・福岡高速・北九州高速）は距離の文字の次に 'h'… ではなく、種類レーンを別に持つ：
#      'Ldist;Lkind;Rdist;Rkind'、種類 1 高速道路（盛土・切土）/ 2 都市高速（高架）。
#   x: 線路と交わる所「位置(行×10, 36進) 種類」。
import json, math, sys, os, collections, glob
import numpy as np, shapely
from shapely import STRtree
paths = json.load(open(sys.argv[1])); F = json.load(open(sys.argv[2]))['features']; OUT = sys.argv[3]
AL = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~"
URB = ('首都高速', '阪神高速', '名古屋高速', '福岡高速', '北九州', '広島高速')
hw = []
for f in F:
    p = f['properties']
    if not ((p['N06_001'] or 9999) <= 1981 and (p['N06_002'] or 0) <= 1981 <= (p['N06_003'] or 9999)): continue
    g = f['geometry']; parts = g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]
    for c in parts:
        if len(c) >= 2: hw.append((2 if (p['N06_007'] or '').startswith(URB) else 1, c, p['N06_007']))
print('hwy 1981', len(hw), file=sys.stderr)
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
LL = np.array([shapely.LineString(c) for _, c, _ in hw], dtype=object); tree = STRtree(LL)
resE = {}; resX = {}; st = collections.Counter()
for key, P in paths.items():
    if len(P) < 2: continue
    lat0 = P[0][1]; cx0 = 111320 * math.cos(lat0 * K); cy0 = 110574
    pts = np.array(P, float); xy = np.c_[pts[:, 0] * cx0, pts[:, 1] * cy0]
    trk = shapely.LineString(xy); L = trk.length
    if L < 50: continue
    n = max(1, int(round(L / 100)))
    cand = tree.query(shapely.LineString(pts).buffer(0.004))
    lanes = [['0'] * n for _ in range(4)]; xs = []
    if len(cand):
        segs = []; kind = []
        LOC = []
        for j in cand:
            g = np.array(hw[j][1], float); g = np.c_[g[:, 0] * cx0, g[:, 1] * cy0]; LOC.append(shapely.LineString(g))
            for a in range(len(g) - 1): segs.append((g[a], g[a + 1])); kind.append(hw[j][0])
        S = shapely.linestrings(np.array(segs)); D = np.array([b - a for a, b in segs]); DL = np.hypot(D[:, 0], D[:, 1]); DL[DL == 0] = 1; D /= DL[:, None]; kind = np.array(kind); st2 = STRtree(S)
        sc = (np.arange(n) + 0.5) * L / n
        C = shapely.get_coordinates(shapely.line_interpolate_point(trk, sc)); A = shapely.get_coordinates(shapely.line_interpolate_point(trk, np.clip(sc - 60, 0, L))); B = shapely.get_coordinates(shapely.line_interpolate_point(trk, np.clip(sc + 60, 0, L)))
        H = B - A; hl = np.hypot(H[:, 0], H[:, 1]); hl[hl == 0] = 1; H /= hl[:, None]; N = np.c_[-H[:, 1], H[:, 0]]
        for side, sg in ((0, 1), (2, -1)):
            rays = shapely.linestrings(np.stack([C + N * sg * 6, C + N * sg * 315], axis=1))
            ri, si = st2.query(rays, predicate='intersects')
            if not len(ri): continue
            ok = np.abs((D[si] * H[ri]).sum(1)) > 0.82; ri, si = ri[ok], si[ok]
            if not len(ri): continue
            p = shapely.get_coordinates(shapely.centroid(shapely.intersection(rays[ri], S[si])))
            dist = np.hypot(p[:, 0] - C[ri, 0], p[:, 1] - C[ri, 1]); best = {}
            for r_, d_, s_ in zip(ri.tolist(), dist.tolist(), si.tolist()):
                if r_ not in best or d_ < best[r_][0]: best[r_] = (d_, s_)
            for r_, (d_, s_) in best.items(): lanes[side][r_] = AL[max(1, min(63, int(round(d_ / 5))))]; lanes[side + 1][r_] = str(kind[s_]); st['par'] += 1
        hit = shapely.intersection(trk, np.array(LOC, dtype=object))
        for j, h in zip(cand, hit):
            for q in shapely.get_parts(h):
                if q.geom_type != 'Point': continue
                xs.append((int(round(trk.project(q))), hw[j][0])); st['x'] += 1
    xs.sort(); ded = []
    for x in xs:
        if ded and abs(ded[-1][0] - x[0]) < 40: continue
        ded.append(x)
    resE[key] = ';'.join(rle(l) for l in lanes); resX[key] = ' '.join(f'{b36(int(round(s_ / L * n * 10)))}{k}' for s_, k in ded)
print(dict(st), file=sys.stderr)
resE = {k: v for k, v in resE.items() if set(v) - set('0a;bcdefghijklmnopqrstuvwxyz') or resX[k]}
base = OUT[:-3] if OUT.endswith('.js') else OUT
for f in glob.glob(base + '_*.js'): os.remove(f)
js = 'window.JNR_1981_HWY = ' + json.dumps({'credit': '国土数値情報（高速道路時系列 N06）を加工して作成', 'step': 100, 'e': resE, 'x': {k: resX[k] for k in resE}}, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(base + '_1.js', 'w').write(js); print('edges', len(resE), 'bytes', len(js.encode()), file=sys.stderr)
