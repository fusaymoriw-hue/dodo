# v15.74z 国土数値情報 N05-22 の線データから、ゲームの駅間区間ごとのカーブを取り出す。
#   python3 make_curves.py N05-22_RailroadSection2.geojson curves.json [paths.json]   → python3 encode_curves.py curves.json
#   paths.json（区間の線の形）は make_land.py（車窓の土地利用）で使う
# edges.json＝ゲームの区間（edgeSeq）ごとの [緯度,経度,駅名]（ハブ→途中駅→ハブ、ゲームの並び）
import json, math, heapq, sys, collections, os
HERE = os.path.dirname(os.path.abspath(__file__))
G = json.load(open(sys.argv[1]))
E = json.load(open(os.path.join(HERE, 'edges.json')))
def jnr(p):
    op = p.get('N05_003') or ''
    if not ('国鉄' in op or '日本国有鉄道' in op): return False
    if '新幹線' in (p.get('N05_002') or ''): return False
    b = int(p.get('N05_005b') or 0); e = int(p.get('N05_005e') or 9999)
    return b <= 1981 <= e
K = math.pi/180
def xy(lon, lat): return (lon*111320*math.cos(36.5*K), lat*110574)
nodes = {}; coords = []; adj = collections.defaultdict(dict)
def nid(lon, lat):
    k = (round(lon, 6), round(lat, 6))
    if k not in nodes: nodes[k] = len(coords); coords.append((lon, lat))
    return nodes[k]
def dist_ll(a, b):
    x = (b[0]-a[0])*K*math.cos((a[1]+b[1])/2*K); y = (b[1]-a[1])*K; return math.hypot(x, y)*6371000
def link(i, j, d): adj[i][j] = d; adj[j][i] = d
lineOf = {}
for f in G['features']:
    if not jnr(f['properties']): continue
    g = f['geometry']; lines = g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]
    for ln in lines:
        prev = None
        for lon, lat in ln:
            i = nid(lon, lat); lineOf.setdefault(i, f['properties']['N05_002'])
            if prev is not None and prev != i: link(prev, i, dist_ll(coords[prev], coords[i]))
            prev = i
cell = 0.002; grid = collections.defaultdict(list)
for i, (lon, lat) in enumerate(coords): grid[(int(lon/cell), int(lat/cell))].append(i)
def near_nodes(lon, lat, r):
    cx, cy = int(lon/cell), int(lat/cell); R = int(r/150)+1; out = []
    for dx in range(-R, R+1):
        for dy in range(-R, R+1):
            for j in grid[(cx+dx, cy+dy)]:
                d = dist_ll((lon, lat), coords[j])
                if d < r: out.append((d, j))
    return sorted(out)
# 線の端：いちばん近いほかの点へ（250m以内）
ends = [i for i in range(len(coords)) if len(adj[i]) == 1]
for i in ends:
    for d, j in near_nodes(*coords[i], 250):
        if j != i and j not in adj[i]:
            # 自分のすぐとなりの点（同じ線）ではないもの
            nb = next(iter(adj[i]))
            if j in adj[nb] or j == nb: continue
            link(i, j, d); break
# つながりの成分
comp = [-1]*len(coords); c = 0
for s in range(len(coords)):
    if comp[s] >= 0: continue
    st = [s]; comp[s] = c
    while st:
        u = st.pop()
        for v in adj[u]:
            if comp[v] < 0: comp[v] = c; st.append(v)
    c += 1
print('nodes', len(coords), 'comps', c, file=sys.stderr)
def cands(lat, lon):
    best = {}
    for r in (1200, 3000):
        for d, j in near_nodes(lon, lat, r):
            k = (comp[j], lineOf.get(j))
            if k not in best: best[k] = (d, j)
        if best: break
    return best
def path(A, B, limit):
    # A,B: {comp:(d,node)} 多始点ダイクストラ
    dist = {}; prev = {}; pq = []
    for cc, (d, j) in A.items():
        if any(c2[0] == cc[0] for c2 in B): dist[j] = min(dist.get(j, 1e18), d*2); heapq.heappush(pq, (d*2, j))
    tgt = {j: d*2 for cc, (d, j) in B.items()}
    if not dist: return None
    best = None; bd = 1e18
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist.get(u, 1e18): continue
        if d >= bd or d > limit: break
        if u in tgt and d + tgt[u] < bd: bd = d + tgt[u]; best = u
        for v, w in adj[u].items():
            nd = d + w
            if nd < dist.get(v, 1e18): dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
    if best is None: return None
    out = [best]
    while out[-1] in prev: out.append(prev[out[-1]])
    return out[::-1]
def resample(P, step=10):
    pts = [xy(*p) for p in P]; S = [0.0]
    for i in range(1, len(pts)): S.append(S[-1] + math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]))
    return pts, S
def curves_of(pts, S):
    L = S[-1]
    if L < 50: return L, []
    step = 10; n = int(L/step); res = []; j = 0
    for k in range(n+1):
        s = k*step
        while j < len(S)-2 and S[j+1] < s: j += 1
        t = 0 if S[j+1] == S[j] else (s-S[j])/(S[j+1]-S[j]); t = max(0, min(1, t))
        res.append((pts[j][0]+(pts[j+1][0]-pts[j][0])*t, pts[j][1]+(pts[j+1][1]-pts[j][1])*t))
    W = 4; hs = []
    for k in range(len(res)):
        a = res[max(0, k-W)]; b = res[min(len(res)-1, k+W)]
        hs.append(math.atan2(b[1]-a[1], b[0]-a[0]))
    ks = []
    for k in range(1, len(hs)):
        d = hs[k]-hs[k-1]
        while d > math.pi: d -= 2*math.pi
        while d < -math.pi: d += 2*math.pi
        ks.append(d)
    cur = []; i = 0
    while i < len(ks):
        if abs(ks[i]) / step > 1/4000:
            sg = 1 if ks[i] > 0 else -1; a = i; ang = 0
            while i < len(ks) and ks[i]*sg > 0 and abs(ks[i])/step > 1/6000: ang += ks[i]; i += 1
            if abs(ang) > 3*K: cur.append([a*step, (i-a)*step, round(ang/K, 1)])
        else: i += 1
    return L, cur
out = {}; stats = collections.Counter(); ratios = []; paths = {}  # v15.74z11 区間ごとの線路の形（車窓の土地利用を取るため）
for key, st in E.items():
    pts = []; omap = []
    for s in st:
        if pts and dist_ll((pts[-1][1], pts[-1][0]), (s[1], s[0])) < 60: omap.append(len(pts)-1); continue
        omap.append(len(pts)); pts.append(s)
    # まず両はしの駅を直接つなぐ。途中の駅が全部その線の近く(600m)にあれば、それを使う（ゲームの途中駅の並びは前後することがあるため）
    direct = None
    un, vn = key.split('|')
    eu = [p for p in st if p[2] == un] or [st[0]]; ev = [p for p in st if p[2] == vn] or [st[-1]]
    for pa in eu:
        for pb in ev:
            if direct: break
            sl = dist_ll((pa[1], pa[0]), (pb[1], pb[0]))
            sg = path(cands(*pa[:2]), cands(*pb[:2]), sl*3 + 5000)
            if not sg: continue
            Pd = [coords[q] for q in sg]; qd = [xy(*p) for p in Pd]; Sd = [0.0]
            for k in range(1, len(qd)): Sd.append(Sd[-1] + math.hypot(qd[k][0]-qd[k-1][0], qd[k][1]-qd[k-1][1]))
            pos = []; okd = True
            for s_ in st:
                if s_[2] == un: pos.append(0); continue
                if s_[2] == vn: pos.append(Sd[-1]); continue
                X = xy(s_[1], s_[0]); bd = 1e18; bp = 0
                for k in range(1, len(qd)):
                    ax, ay = qd[k-1]; bx, by = qd[k]; dx, dy = bx-ax, by-ay; ll = dx*dx+dy*dy
                    t = 0 if ll == 0 else max(0, min(1, ((X[0]-ax)*dx+(X[1]-ay)*dy)/ll))
                    d = math.hypot(ax+dx*t-X[0], ay+dy*t-X[1])
                    if d < bd: bd = d; bp = Sd[k-1] + math.sqrt(ll)*t
                if bd > 600: okd = False; break
                pos.append(bp)
            if okd: direct = (Pd, pos)
    if direct:
        q, S = resample(direct[0]); L, cur = curves_of(q, S)
        paths[key] = [[round(a, 5), round(b, 5)] for a, b in direct[0]]
        stats['direct'] += 1; out[key] = [round(L), cur, 0, [round(x) for x in direct[1]], [p[2] for p in st]]
        ratios.append((round(L/max(1, sl), 2), key, 0))
        continue
    P = []; bad = 0; stops = [0]; straightL = 0
    for i in range(1, len(pts)):
        straight = dist_ll((pts[i-1][1], pts[i-1][0]), (pts[i][1], pts[i][0])); straightL += straight
        seg = path(cands(*pts[i-1][:2]), cands(*pts[i][:2]), straight*1.8 + 2500)
        if seg is None: bad += 1; seg_ll = [(pts[i-1][1], pts[i-1][0]), (pts[i][1], pts[i][0])]
        else: seg_ll = [coords[q] for q in seg]
        P.extend(seg_ll)
        q = [xy(*p) for p in P]; stops.append(sum(math.hypot(q[k][0]-q[k-1][0], q[k][1]-q[k-1][1]) for k in range(1, len(q))))
    paths[key] = [[round(a, 5), round(b, 5)] for a, b in P]
    q, S = resample(P); L, cur = curves_of(q, S)
    stats['ok' if bad == 0 else 'part' if bad < len(pts)-1 else 'fail'] += 1
    ratios.append((round(L/max(1, straightL), 2), key, bad))
    out[key] = [round(L), cur, bad, [round(stops[m]) for m in omap], [p[2] for p in st]]
print(dict(stats), file=sys.stderr)
ratios.sort(); print('high', ratios[-15:], file=sys.stderr); print('low', ratios[:8], file=sys.stderr)
print('bad', [(k, v[2]) for k, v in out.items() if v[2]][:60], file=sys.stderr)
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
if len(sys.argv) > 3: json.dump(paths, open(sys.argv[3], 'w'), ensure_ascii=False, separators=(',', ':'))  # [[経度,緯度],...] u→v の向き
