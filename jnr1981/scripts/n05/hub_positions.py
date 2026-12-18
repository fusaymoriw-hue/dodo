# 主な駅（ハブ）の本物の位置を国土数値情報 N05（駅、1981年の国鉄）からさがす。
#   python3 hub_positions.py N05-22_Station2.geojson ../../js/jnr1981_data.js moves.json
# 名前（label・キー・キーの _ の前後）が同じで、そのハブを通るゲームの線と同じ名前の N05 の線の駅を優先。なければ 15km 以内の同名駅。
# 駅の点は N05 のホームの線の真ん中。
import json, math, sys, collections
K = math.pi/180
S = json.load(open(sys.argv[1]))
D = json.loads(open(sys.argv[2], encoding='utf-8').read().split('=', 1)[1].strip().rstrip(';'))
norm = lambda n: n.replace('本線', '線').replace('ヶ', 'ケ').replace('萌', '萠')
by = collections.defaultdict(list)
for f in S['features']:
    p = f['properties']; op = p.get('N05_003') or ''
    if not ('国鉄' in op or '日本国有鉄道' in op): continue
    if not (int(p.get('N05_005b') or 0) <= 1981 <= int(p.get('N05_005e') or 9999)): continue
    g = f['geometry']; c = g['coordinates']
    pts = c if g['type'] == 'LineString' else ([c] if g['type'] == 'Point' else [q for l in c for q in l])
    lon = sum(q[0] for q in pts)/len(pts); lat = sum(q[1] for q in pts)/len(pts)
    by[norm(p['N05_011'])].append((lat, lon, norm(p['N05_002'])))
def km(a, b): return math.hypot((a[0]-b[0])*110.95, (a[1]-b[1])*111.32*math.cos(a[0]*K))
linesOf = collections.defaultdict(set)
for ln in D['lines']:
    for s in ln['segs']:
        for h in s: linesOf[h].add(norm(ln['name']))
moves = {}; rep = []; miss = []
for k, s in D['stations'].items():
    names = [norm(x) for x in [s['label']] + [k] + k.split('_')]
    names = list(dict.fromkeys(names))
    # まとめ駅（キーに _）は、表示名（label）の駅の位置を先に。時刻表の時刻もその名前で書いてある（三ノ宮・珠洲・片町）。
    # ただし 西脇_野村・東唐津_唐津 は時刻表で野村・唐津の時刻をこの駅として書いているので、今の場所（近いほう）のまま
    if '_' in k and k not in ('西脇_野村', '東唐津_唐津') and by.get(names[0]): names = [names[0]]
    cand = [(c, n) for n in names for c in by.get(n, [])]
    cur = (s['lat'], s['lon'])
    on = [c for c, n in cand if any(c[2].startswith(l) or l.startswith(c[2]) for l in linesOf[k])]
    pool = on or [c for c, n in cand if km(cur, c) < 15]
    if not pool: miss.append(k); continue
    best = min(pool, key=lambda c: km(cur, c)); d = km(cur, best)
    if d > 25: miss.append(k + f'({d:.0f}km)'); continue
    moves[k] = [round(best[0], 5), round(best[1], 5), round(d, 2), best[2], bool(on)]
    rep.append((d, k, best[2], bool(on)))
rep.sort(reverse=True)
print('hubs', len(D['stations']), 'found', len(moves), 'miss', miss, file=sys.stderr)
B = [0.1, 0.3, 1, 3, 100]
print('dist hist', [sum(1 for r in rep if r[0] <= b) for b in B], file=sys.stderr)
for r in rep[:40]: print(f'{r[0]:.2f}km {r[1]} ({r[2]}) {"線一致" if r[3] else "名前のみ"}', file=sys.stderr)
json.dump(moves, open(sys.argv[3], 'w'), ensure_ascii=False)
