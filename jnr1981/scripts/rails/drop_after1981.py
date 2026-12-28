# v15.78f280 車窓の「ほかの線路」から、1981年より後にできた線（九州・北陸・東北の新幹線など）を取りのぞく
#   python3 -I drop_after1981.py paths.json N05-24_RailroadSection2.geojson ../../js/jnr1981_rails_1.js
#   make_rails.py は OSM の線路のそば66mに1981年の線があれば「あった」とみなすので、在来線のすぐ横を走る新しい新幹線が、国鉄の高架として残っていた。
#   ここでは、その場所（自分の線路＋横の距離）から見て、1981年より後の線が、1981年の線（自分の線路をのぞく）よりはっきり近い物を消す。
import json, math, sys, re, collections
import numpy as np, shapely
from shapely import STRtree
paths = json.load(open(sys.argv[1])); F = json.load(open(sys.argv[2]))['features']; JS = sys.argv[3]
AL = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~"; K = math.pi / 180
old, new, newN = [], [], []
for f in F:
    p = f['properties']; b = int(p['N05_005b']); e = int(p['N05_005e']); g = f['geometry']; C = [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']
    for c in C:
        if len(c) < 2: continue
        L = shapely.LineString([(x * 111320 * math.cos(36 * K), y * 110574) for x, y, *_ in c])
        if b <= 1981 <= e: old.append(L)
        elif b > 1982 or (b == 1982 and p['N05_002'] not in ('東北新幹線', '上越新幹線')):
            if p['N05_001'] == '1' and b != 1991: new.append(L); newN.append(p['N05_002'] + str(b))  # 新幹線だけ。東京〜上野（1991年）は、もとからある高架とならぶので触らない（在来線の高架化・線路の付けかえは、もとの線と区別できないので触らない）
        elif b == 1982: old.append(L)  # 1981年に工事中だった線は残す
# 目で見て決めた分：埼京線（1985年開業。N05 では在来線）と、工事中の北海道新幹線（N05 にまだない）、盛岡の北の東北新幹線の残り
MAN = {'大宮|赤羽': [(1, 2, 0, 171), (3, 4, 0, 171)], '南浦和|立川': [(1, 2, 76, 91), (3, 4, 7, 20)], '国縫|長万部': [(1, 2, 41, 70)], '好摩|盛岡': [(1, 2, 0, 191), (3, 4, 0, 191)], '田沢湖|盛岡': [(1, 2, 0, 9999), (3, 4, 0, 9999)]}
ot, nt = STRtree(old), STRtree(new)
def dec(st):
    o = []; i = 0
    while i < len(st):
        v = st[i]; i += 1; n = 0; had = False
        while i < len(st) and 'a' <= st[i] <= 'z': n = n * 26 + ord(st[i]) - 97; i += 1; had = True
        o += [v] * (n + 1 if had else 1)
    return o
def rle(v):
    o = []; i = 0
    while i < len(v):
        j = i
        while j + 1 < len(v) and v[j + 1] == v[i]: j += 1
        o.append(v[i]); n = j - i
        if n:
            s = ''
            while True:
                s = chr(97 + n % 26) + s; n //= 26
                if n == 0: break
            o.append(s)
        i = j + 1
    return ''.join(o)
src = open(JS, encoding='utf8').read(); st = collections.Counter(); per = collections.Counter(); m1 = re.search(r'Object\.assign\(window\.JNR_1981_RAILS\.e, (\{.*?\})\);\n', src, re.S); m2 = re.search(r'Object\.assign\(window\.JNR_1981_RAILS\.x, (\{.*?\})\);', src, re.S)
E, X = json.loads(m1.group(1)), json.loads(m2.group(1))
for key in E:
    P = paths.get(key)
    if not P or len(P) < 2: st['nopath'] += 1; continue
    lat0 = P[0][1]; cx, cy = 111320 * math.cos(lat0 * K), 110574; T = shapely.LineString([(x * cx, y * cy) for x, y in P]); fx = 111320 * math.cos(36 * K) / cx
    W = lambda x, y: shapely.Point(x * fx, y)
    L = [dec(q) for q in E[key].split(';')]; n = len(L[0]); LEN = T.length; ch = False
    ang = lambda i, s: (lambda a, b: (np.array([b.x - a.x, b.y - a.y]) / (math.hypot(b.x - a.x, b.y - a.y) or 1)))(T.interpolate(max(0, s - 40)), T.interpolate(min(LEN, s + 40)))
    for di, ki, sg in ((1, 2, 1), (3, 4, -1)):
        hit = [False] * n
        for i in range(n):
            if L[di][i] == '0': continue
            v = AL.index(L[ki][i]); d = AL.index(L[di][i]) * 5; s = (i + 0.5) * LEN / n; c = T.interpolate(s); h = ang(i, s); q = W(c.x - h[1] * sg * d, c.y + h[0] * sg * d)
            if v & 7 not in (1, 2) or v < 8 or (35.6 < c.y / cy < 35.8 and 139.6 < c.x / cx < 139.85) or (39.70 < c.y / cy < 39.737 and 141.0 < c.x / cx < 141.2): continue  # 都心は、もとからある高架とならぶので触らない。盛岡のそばは MAN で
            a = nt.query_nearest(q, max_distance=32, return_distance=True, all_matches=False)
            if not len(a[0]): continue
            dn = float(a[1][0])
            # 1981年の線：自分の線路と重なる物は、横の距離ぶん離れて見えるはずなので、いちばん近い距離で比べる
            b = ot.query_nearest(q, max_distance=400, return_distance=True, all_matches=False); do = float(b[1][0]) if len(b[0]) else 999
            if dn < 30 and dn < do + 8: hit[i] = True; per[newN[int(a[0][0])]] += 1
        # あいだに残った短い切れはし（4行まで）も消す
        i = 0
        while i < n:
            if not hit[i] and i and hit[i - 1]:
                j = i
                while j < n and not hit[j]: j += 1
                if j < n and j - i <= 4: 
                    for k in range(i, j): hit[k] = L[di][k] != '0' and AL.index(L[ki][k]) == 9
                i = j
            else: i += 1
        for i in range(n):
            if hit[i]: L[di][i] = '0'; L[ki][i] = '0'; ch = True; st['row'] += 1
    for di, ki, i0, i1 in MAN.get(key, []):
        for i in range(i0, min(n, i1 + 1)):
            if AL.index(L[ki][i]) == 9: (lambda c: st.update(['mor']) or L[ki].__setitem__(i, AL[13]) if 39.70 < c.y / cy < 39.737 and 141.0 < c.x / cx < 141.2 else (st.update(['man']) or L[di].__setitem__(i, '0') or L[ki].__setitem__(i, '0')))(T.interpolate((i + 0.5) * LEN / n)); ch = True  # 盛岡駅から車両基地までの東北新幹線は1981年に工事中だったので、新幹線（工事中）として残す
    if ch: E[key] = ';'.join(rle(q) for q in L); st['key'] += 1
    xs = [q for q in X.get(key, '').split(' ') if q]; keep = []
    for q in xs:
        r, rel, c = q[:-2], q[-2], q[-1]; s = int(r, 36) / 10 / n * LEN; p = T.interpolate(min(LEN, s)); w = W(p.x, p.y); h = ang(0, s)
        if rel == 'O' and c in '12':
            def crosses(tree, G):
                o = []
                for j in tree.query(w.buffer(45)).tolist():
                    g = G[j]
                    if g.distance(w) > 45: continue
                    t = g.project(w); a, b = g.interpolate(max(0, t - 30)), g.interpolate(min(g.length, t + 30)); l = math.hypot(b.x - a.x, b.y - a.y) or 1
                    if abs((b.x - a.x) / l * h[0] + (b.y - a.y) / l * h[1]) < 0.94: o.append(g.distance(w))
                return min(o) if o else 999
            dn = min([new[j].distance(w) for j in nt.query(w.buffer(45)).tolist()] or [999]); do = crosses(ot, old)
            if dn < 40 and do > 40: st['cross'] += 1; continue
        keep.append(q)
    if len(keep) != len(xs): X[key] = ' '.join(keep)
print(dict(st), per.most_common(40))
d = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
a = src[:m1.start(1)] + d(E) + src[m1.end(1):m2.start(1)] + d(X) + src[m2.end(1):]
if '--dry' not in sys.argv: open(JS, 'w', encoding='utf8').write(a)
