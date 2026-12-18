# 地図（2D）の線路を本物の線路の形にする。
#   python3 make_map_lines.py N05-22_RailroadSection2.geojson ../../js/jnr1981_data.js ../../js/jnr1981_maplines.js
# 出典：国土数値情報（鉄道時系列データ N05-22）。1981年に営業していた国鉄の線だけ（新幹線は新幹線の線だけで別に）。
# ゲームの区間（ハブ駅→ハブ駅）ごとに、まずそのゲームの線と同じ名前の N05 の線だけで最短の道をさがし、
# だめなら国鉄の全部の線で（遠回りしすぎないもの）、それもだめなら今までの直線のまま。
# 出力：区間ごとの点列（緯度経度 1e-4 度の差分の文字列）。読み込み時に edgePaths と lines.paths を作り直す。
import json, math, heapq, sys, collections
K = math.pi/180
G = json.load(open(sys.argv[1]))
src = open(sys.argv[2], encoding='utf-8').read()
D = json.loads(src.split('=', 1)[1].strip().rstrip(';'))
def norm(n):
    return n.replace('本線', '線')
def dist(a, b):  # (lon,lat)
    x = (b[0]-a[0])*K*math.cos((a[1]+b[1])/2*K); y = (b[1]-a[1])*K; return math.hypot(x, y)*6371000
def build(shin):
    nodes = {}; coords = []; adj = collections.defaultdict(dict)
    def nid(lon, lat):
        k = (round(lon, 6), round(lat, 6))
        if k not in nodes: nodes[k] = len(coords); coords.append((lon, lat))
        return nodes[k]
    for f in G['features']:
        p = f['properties']; op = p.get('N05_003') or ''
        if not ('国鉄' in op or '日本国有鉄道' in op): continue
        if not (int(p.get('N05_005b') or 0) <= 1981 <= int(p.get('N05_005e') or 9999)): continue
        isS = '新幹線' in (p.get('N05_002') or '')
        if isS != shin: continue
        name = p['N05_002']; g = f['geometry']
        for ln in (g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]):
            prev = None
            for lon, lat in ln:
                i = nid(lon, lat)
                if prev is not None and prev != i:
                    old = adj[prev].get(i)  # 同じ所を2つの線が通るときは両方の名前を持たせる
                    adj[prev][i] = adj[i][prev] = (dist(coords[prev], coords[i]), (old[1] if old else frozenset()) | {name})
                prev = i
    cell = 0.01; grid = collections.defaultdict(list)
    for i, (lon, lat) in enumerate(coords): grid[(int(lon/cell), int(lat/cell))].append(i)
    def near(lon, lat, r):
        cx, cy = int(lon/cell), int(lat/cell); R = int(r/800)+1; out = []
        for dx in range(-R, R+1):
            for dy in range(-R, R+1):
                for j in grid[(cx+dx, cy+dy)]:
                    d = dist((lon, lat), coords[j])
                    if d < r: out.append((d, j))
        return sorted(out)
    # 線の端は 250m 以内の別の点へつなぐ（N05 は線ごとに切れているため）
    nameOf = {i: min(next(iter(a.values()))[1]) for i, a in adj.items() if a}
    for i in [i for i in range(len(coords)) if len(adj[i]) == 1]:
        nb = next(iter(adj[i])); got = set()
        for d, j in near(*coords[i], 250):
            nm = nameOf.get(j)
            if j != i and j != nb and j not in adj[nb] and nm not in got:
                got.add(nm); adj[i][j] = adj[j][i] = (d, frozenset({'*'}))
    return coords, adj, near
NET = {False: build(False), True: build(True)}
def route(net, a, b, names, limit, R=2500):
    coords, adj, near = net
    def cand(p):
        got = {}; res = []
        for d, j in near(p[0], p[1], R):
            nm = min(next(iter(adj[j].values()))[1]) if adj[j] else ''
            if len(res) < 30 or nm not in got: res.append((d, j)); got[nm] = 1
        return res
    A = cand(a); B = {j: d for d, j in cand(b)}
    if not A or not B: return None
    distm = {}; prev = {}; pq = []
    for d, j in A:
        if d*3 < distm.get(j, 1e18): distm[j] = d*3; heapq.heappush(pq, (d*3, j))
    best = None; bd = 1e18
    while pq:
        d, u = heapq.heappop(pq)
        if d > distm.get(u, 1e18): continue
        if d >= bd or d > limit: break
        if u in B and d + B[u]*3 < bd: bd = d + B[u]*3; best = u
        for v, (w, nm) in adj[u].items():
            if names is not None and '*' not in nm and not any(norm(m).startswith(n) for m in nm for n in names): continue
            nd = d + w
            if nd < distm.get(v, 1e18): distm[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
    if best is None: return None
    out = [best]
    while out[-1] in prev: out.append(prev[out[-1]])
    return [coords[q] for q in out[::-1]]
def plen(P): return sum(dist(P[i-1], P[i]) for i in range(1, len(P)))
def dp(P, tol):  # Douglas-Peucker（m）
    if len(P) < 3: return P
    xy = [((p[0])*111320*math.cos(p[1]*K), p[1]*110574) for p in P]
    keep = [False]*len(P); keep[0] = keep[-1] = True; st = [(0, len(P)-1)]
    while st:
        i, j = st.pop(); ax, ay = xy[i]; bx, by = xy[j]; dx, dy = bx-ax, by-ay; L = math.hypot(dx, dy); bi = -1; bm = tol
        for k in range(i+1, j):
            px, py = xy[k]
            d = abs(dx*(ay-py)-(ax-px)*dy)/L if L > 0 else math.hypot(px-ax, py-ay)
            if d > bm: bm = d; bi = k
        if bi >= 0: keep[bi] = True; st.append((i, bi)); st.append((bi, j))
    return [p for p, k in zip(P, keep) if k]
# 区間 → ゲームの線
edgeLines = collections.defaultdict(set)
for ln in D['lines']:
    for s in ln['segs']:
        for i in range(len(s)-1):
            a, b = s[i], s[i+1]; edgeLines[(a, b) if a <= b else (b, a)].add(ln['name'])
out = {}; stat = collections.Counter(); log = []
for (u, v), lns in sorted(edgeLines.items()):
    su, sv = D['stations'][u], D['stations'][v]
    a = (su['lon'], su['lat']); b = (sv['lon'], sv['lat']); chord = dist(a, b)
    if any('連絡船' in n for n in lns): stat['ferry'] += 1; continue
    shin = any('新幹線' in n for n in lns)
    names = sorted({norm(n) for n in lns}); net = NET[shin]
    P = route(net, a, b, names, chord*3.2 + 6000); how = 'name'
    if P and plen(P) > chord*3.0 + 5000: P = None
    if not P:
        P = route(net, a, b, None, chord*1.7 + 4000); how = 'any'
        if P and plen(P) > chord*1.6 + 3000: P = None
    if not P:  # ハブ駅の位置が本物から少しずれている所（恵良・愛国など）は、さがす半径を広げて同じ名前の線で
        P = route(net, a, b, names, chord*3.2 + 12000, 6000); how = 'wide'
        if P and plen(P) > chord*3.0 + 10000: P = None
    if not P: stat['keep'] += 1; log.append(('keep', u, v, sorted(lns))); continue
    stat[how] += 1
    if how != 'name': log.append(('any', u, v, sorted(lns), round(plen(P)/1000, 1), round(chord/1000, 1)))
    P = [a] + list(P) + [b]
    P = dp(P, 12)
    q = [(round(p[1]*1e4), round(p[0]*1e4)) for p in P]
    s = []; pl = (0, 0)
    for i, p in enumerate(q):
        if i and p == pl: continue
        s.append(f'{p[0]-pl[0]},{p[1]-pl[1]}' if i else f'{p[0]},{p[1]}'); pl = p
    out[f'{u}|{v}'] = ' '.join(s)
print(dict(stat), file=sys.stderr)
for l in log: print(l, file=sys.stderr)
js = ('// 地図の線路の形（1981年の国鉄。区間ごと、緯度経度 1e-4 度の差分）。\n'
      '// 出典：「国土数値情報（鉄道時系列データ N05-22）」（国土交通省）を加工して作成。作り方 scripts/n05/make_map_lines.py\n'
      'window.JNR_1981_MAPLINES=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(sys.argv[3], 'w', encoding='utf-8').write(js)
print('bytes', len(js.encode()), 'points', sum(x.count(' ')+1 for x in out.values()), file=sys.stderr)
