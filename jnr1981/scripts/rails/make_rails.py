# v15.74k9 車窓の「ほかの線路」と「単線・複線」
#   python3 -I make_rails.py paths.json rail_jp.json N05-22_RailroadSection2.geojson(UTF-8) ../../js/jnr1981_rails.js → js/jnr1981_rails_1.js …
#   rail_jp.json は scripts/n05/osm_rail.py の出力（OpenStreetMap の線路、Overture Maps 経由、ODbL）。
#   1981年にあったかどうかは 国土数値情報 N05（鉄道時系列）の 開始年〜終了年 で決める：OSM の線路の小片ごとに、50m 以内の
#   1981年に生きていた N05 の線を探し、なければ捨てる（1981年より後にできた線）。廃線は OSM に無いので出せない（N05 だけで補う）。
# 出力 window.JNR_1981_RAILS = {step:100, e:{区間キー:'レーン;…'}, x:{区間キー:'交差…'}}
#   e（100m行ごと、make_land と同じ行数）: 0 線路の本数(0=不明 1 単線 2 複線 3 三線 4 四線以上)
#        1 左のほかの線路の距離(5m単位, AL 1文字) 2 左の種類 3 右の距離 4 右の種類
#        種類 = AL[種別 + 8*高架]、種別 1 国鉄のほかの線 2 私鉄 3 路面電車 4 新幹線 5 新幹線(1981年は工事中・試運転) 6 モノレール・新交通・地下鉄の地上部
#   x: 交わるほかの線路「位置(行×10, 36進) 関係(O 上を越える / U 下をくぐる / L 平面) 種別」を ' ' でつなぐ。
import json, math, sys, os, collections, glob
import numpy as np, shapely
from shapely import STRtree
paths = json.load(open(sys.argv[1])); OSM = json.load(open(sys.argv[2])); N05 = json.load(open(sys.argv[3]))['features']; OUT = sys.argv[4]
ONLY = set(filter(None, os.environ.get('ONLY', '').split(',')))
AL = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~"
K = math.pi / 180
# --- N05: 1981年に生きていた線 ---
live = []; lkind = []; lname = []
for f in N05:
    p = f['properties']; b = int(p['N05_005b']); e = int(p['N05_005e']); t = p['N05_001']; nm = p['N05_002']
    k = None
    if t == '1':
        if b <= 1981 <= e: k = 4
        elif b == 1982 and nm in ('東北新幹線', '上越新幹線'): k = 5
    elif b <= 1981 <= e:
        k = 1 if t == '2' else 2
        if any(w in (p['N05_003'] or '') + nm for w in ('モノレール', '新交通', 'ニュートラム', 'ポートライナー')): k = 6
    if k is None: continue
    live.append(shapely.LineString(f['geometry']['coordinates'])); lkind.append(k); lname.append(nm)
live = np.array(live, dtype=object); lkind = np.array(lkind); ltree = STRtree(live)
print('n05 live', len(live), collections.Counter(lkind.tolist()), file=sys.stderr, flush=True)
# --- 路線ごとの区間の帯（OSM の小片をここで絞る）---
allP = [shapely.LineString(P) for P in paths.values() if len(P) >= 2]
pbuf = shapely.union_all(shapely.buffer(np.array(allP, dtype=object), 0.0026))
pbt = STRtree(shapely.get_parts(pbuf))
segA = []; segB = []; segK = []; segE = []; segT = []; segW = []
for wi, w in enumerate(OSM):
    c = w['c']
    if c in ('funicular',): continue
    g = np.array(w['p'], float)
    if len(g) < 2: continue
    if not len(pbt.query(shapely.LineString(g), predicate='intersects')): continue
    # 小片ごとの区間位置（0〜1）→ 橋・トンネル
    d = np.r_[0, np.cumsum(np.hypot(np.diff(g[:, 0]), np.diff(g[:, 1])))]; tot = d[-1] or 1
    for a in range(len(g) - 1):
        fm = (d[a] + d[a + 1]) / 2 / tot; br = tn = False
        for vals, bt in w['f']:
            if bt is None or bt[0] - 0.01 <= fm <= bt[1] + 0.01:
                if 'is_bridge' in vals: br = True
                if 'is_tunnel' in vals: tn = True
        segA.append(g[a]); segB.append(g[a + 1]); segE.append(br); segT.append(tn); segW.append(wi)
        segK.append({'subway': 6, 'monorail': 6, 'light_rail': 6, 'tram': 3}.get(c, 0))
segA = np.array(segA); segB = np.array(segB); segE = np.array(segE); segT = np.array(segT); segW = np.array(segW); segK = np.array(segK)
mid = shapely.points((segA + segB) / 2)
# N05 で1981年にあったか、何の線か
ni, nd = ltree.query_nearest(mid, max_distance=0.0006, return_distance=True, all_matches=False)
kind = np.zeros(len(segA), int); kind[ni[0]] = lkind[ni[1]]
ok = kind > 0
# OSM 側が路面電車・モノレールと言うならそちらを優先（N05 の種別は事業者で決めているため）
kind = np.where((segK > 0) & ok & (kind != 4) & (kind != 5), segK, kind)
keep = ok & ~segT
print('osm segs', len(segA), 'in1981', int(ok.sum()), 'kept', int(keep.sum()), collections.Counter(kind[keep].tolist()), file=sys.stderr, flush=True)
segA = segA[keep]; segB = segB[keep]; segE = segE[keep]; segW = segW[keep]; kind = kind[keep]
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
SL = shapely.linestrings(np.stack([segA, segB], axis=1)); stree = STRtree(SL)
resE = {}; resX = {}; st = collections.Counter()
for ki, (key, P) in enumerate(paths.items()):
    if len(P) < 2 or (ONLY and key not in ONLY): continue
    lat0 = P[0][1]; cx0 = 111320 * math.cos(lat0 * K); cy0 = 110574
    pts = np.array(P, float); xy = np.c_[pts[:, 0] * cx0, pts[:, 1] * cy0]
    trk = shapely.LineString(xy); L = trk.length
    if L < 50: continue
    n = max(1, int(round(L / 100)))
    cand = stree.query(shapely.LineString(pts).buffer(0.0026))
    lanes = [['0'] * n for _ in range(5)]; xs = []
    if len(cand):
        a = segA[cand]; b = segB[cand]; A_ = np.c_[a[:, 0] * cx0, a[:, 1] * cy0]; B_ = np.c_[b[:, 0] * cx0, b[:, 1] * cy0]
        S = shapely.linestrings(np.stack([A_, B_], axis=1)); D = B_ - A_; DL = np.hypot(D[:, 0], D[:, 1]); DL[DL == 0] = 1; D /= DL[:, None]
        K_ = kind[cand]; E_ = segE[cand]; W_ = segW[cand]; st2 = STRtree(S)
        # 行ごと 3 か所で数える（駅の分岐を拾いすぎないよう中央値）
        cnts = []
        for off in (-30, 0, 30):
            sc = np.clip((np.arange(n) + 0.5) * L / n + off, 0, L)
            C = shapely.get_coordinates(shapely.line_interpolate_point(trk, sc)); A = shapely.get_coordinates(shapely.line_interpolate_point(trk, np.clip(sc - 40, 0, L))); B = shapely.get_coordinates(shapely.line_interpolate_point(trk, np.clip(sc + 40, 0, L)))
            H = B - A; hl = np.hypot(H[:, 0], H[:, 1]); hl[hl == 0] = 1; H /= hl[:, None]; N = np.c_[-H[:, 1], H[:, 0]]
            # 自分の線路の本数：中心から ±14m の横棒に当たる、ほぼ並ぶ国鉄（または種別のない）小片の数（OSM の way ごと）
            bars = shapely.linestrings(np.stack([C - N * 14, C + N * 14], axis=1))
            ri, si = st2.query(bars, predicate='intersects')
            c = np.zeros(n, int)
            if len(ri):
                okk = (np.abs((D[si] * H[ri]).sum(1)) > 0.9) & (K_[si] == 1)
                seen = collections.defaultdict(set)
                for r_, s_ in zip(ri[okk].tolist(), si[okk].tolist()): seen[r_].add(int(W_[s_]))
                for r_, ws in seen.items(): c[r_] = len(ws)
            cnts.append(c)
            if off != 0: continue
            # 左右のほかの線路（16〜200m、ほぼ並ぶ 35°以内）
            for side, sg in ((1, 1), (3, -1)):
                rays = shapely.linestrings(np.stack([C + N * sg * 16, C + N * sg * 200], axis=1))
                ri, si = st2.query(rays, predicate='intersects')
                if not len(ri): continue
                okk = np.abs((D[si] * H[ri]).sum(1)) > 0.82
                ri, si = ri[okk], si[okk]
                if not len(ri): continue
                p = shapely.get_coordinates(shapely.centroid(shapely.intersection(rays[ri], S[si])))
                dist = np.hypot(p[:, 0] - C[ri, 0], p[:, 1] - C[ri, 1])
                best = {}
                for r_, d_, s_ in zip(ri.tolist(), dist.tolist(), si.tolist()):
                    # 新幹線・私鉄を国鉄のほかの線より優先して見せる（近さが同じくらいなら）
                    pr = d_ - (25 if K_[s_] in (4, 5) else 0)
                    if r_ not in best or pr < best[r_][0]: best[r_] = (pr, d_, s_)
                for r_, (_, d_, s_) in best.items():
                    lanes[side][r_] = AL[max(1, min(40, int(round(d_ / 5))))]; lanes[side + 1][r_] = AL[int(K_[s_]) + 8 * int(E_[s_])]; st['par%d' % K_[s_]] += 1
        cc = np.median(np.array(cnts), axis=0).astype(int)
        for r_ in range(n): lanes[0][r_] = str(min(4, cc[r_])); st['trk%d' % min(4, cc[r_])] += 1
        # 交差：自分の線路と交わる、国鉄以外（または別の国鉄線で角度が大きい）小片
        hit = shapely.intersects(S, trk)
        for j in np.nonzero(hit)[0].tolist():
            q = shapely.intersection(S[j], trk)
            if q.geom_type != 'Point': continue
            s_ = trk.project(q); t0 = trk.interpolate(max(0, s_ - 20)); t1 = trk.interpolate(min(L, s_ + 20))
            hv = np.array([t1.x - t0.x, t1.y - t0.y]); hv /= (np.hypot(*hv) or 1)
            if abs((D[j] * hv).sum()) > 0.85: continue  # 並んで重なる（分岐・合流）は交差にしない
            rel = 'O' if E_[j] else 'L'
            xs.append((int(round(s_)), rel, int(K_[j]))); st['x' + rel] += 1
    xs.sort(); ded = []
    for x in xs:
        if ded and abs(ded[-1][0] - x[0]) < 25 and ded[-1][2] == x[2]: continue
        ded.append(x)
    resE[key] = ';'.join(rle(l) for l in lanes); resX[key] = ' '.join(f'{b36(int(round(s_ / L * n * 10)))}{k}{c}' for s_, k, c in ded)
    st['rows'] += n
    if ki % 50 == 0: print(ki, len(paths), key, dict(st), file=sys.stderr, flush=True)
head = 'window.JNR_1981_RAILS = window.JNR_1981_RAILS || ' + json.dumps({'credit': 'OpenStreetMap（© OpenStreetMap contributors、ODbL、Overture Maps Foundation 配布）と国土数値情報（鉄道時系列 N05）を加工して作成', 'step': 100, 'e': {}, 'x': {}}, ensure_ascii=False) + ';\n'
parts = []; cur = []; size = 0
for k in resE:
    if size > 380000: parts.append(cur); cur = []; size = 0
    cur.append(k); size += len(k.encode()) * 2 + len(resE[k]) + len(resX[k]) + 20
if cur: parts.append(cur)
base = OUT[:-3] if OUT.endswith('.js') else OUT
for f in glob.glob(base + '_*.js'): os.remove(f)
tot = 0
for i, part in enumerate(parts):
    js = head + 'Object.assign(window.JNR_1981_RAILS.e, ' + json.dumps({k: resE[k] for k in part}, ensure_ascii=False, separators=(',', ':')) + ');\nObject.assign(window.JNR_1981_RAILS.x, ' + json.dumps({k: resX[k] for k in part}, ensure_ascii=False, separators=(',', ':')) + ');\n'
    open(f'{base}_{i + 1}.js', 'w').write(js); tot += len(js.encode())
print('files', len(parts), 'bytes', tot, dict(st), file=sys.stderr)
