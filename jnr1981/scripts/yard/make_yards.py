#!/usr/bin/env python3
"""主な駅の貨物ヤード・機関区の表を作る（v15.78f165）。
yards.txt（1974〜78年の空中写真から人が読んだ値）＋ 線路の形 paths.json（make_curves.py の出力）→ js/jnr1981_yards.js
出力 e: 駅間キー → [側, 始m, 終m, 近い端m, 遠い端m] …（側 -1=左 1=右、キーの始めから終わりへ進む向き）
     t: 駅間の長さ（m）、h: 駅間キー → [側, 道のりm, 横m]（扇形庫の中心）、s: 機関庫（E）の [側, 始, 終, 近, 遠]
使い方: make_yards.py paths.json"""
import json, math, re, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
P = json.load(open(sys.argv[1])); ST = 25
NB = {}
for k in P:
    for x in k.split('|'): NB.setdefault(x, []).append(k)
def dist(p, q): return math.hypot((p[0]-q[0])*111320*math.cos(math.radians(p[1])), (p[1]-q[1])*110950)
def walk(L, D, st):
    out = [L[0]]; tgt = st; acc = 0
    for a, b in zip(L, L[1:]):
        d = dist(a, b)
        while acc+d >= tgt and tgt <= D:
            t = (tgt-acc)/d if d else 0; out.append([a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t]); tgt += st
        acc += d
        if tgt > D: break
    return out
def total(L): return sum(dist(a, b) for a, b in zip(L, L[1:]))
def oriented(hub):
    """(キー, 駅から出ていく向きの線, もとの向きのままか)。駅がどちらの端かは、ほかの線の端との近さで決める"""
    ks = NB[hub]
    if len(ks) == 1:
        k = ks[0]; a, b = P[k][0], P[k][-1]; o = [x for x in k.split('|') if x != hub][0]
        O = [(P[q][0], P[q][-1]) for q in NB[o] if q != k]; fw = True
        if O: fw = min(min(dist(a, x), dist(a, y)) for x, y in O) > min(min(dist(b, x), dist(b, y)) for x, y in O)
        return [(k, P[k] if fw else P[k][::-1], fw)]
    c = min((P[ks[0]][0], P[ks[0]][-1]), key=lambda p: sum(min(dist(p, P[k][0]), dist(p, P[k][-1])) for k in ks[1:]))
    r = []
    for k in ks:
        fw = dist(P[k][0], c) <= dist(P[k][-1], c); r.append((k, P[k] if fw else P[k][::-1], fw))
    return r
def az(L): w = walk(L, 400, 100); a, b = w[0], w[-1]; return math.atan2((b[0]-a[0])*math.cos(math.radians(a[1])), b[1]-a[1])
e, hh, ss = {}, {}, {}
def runs(vals):
    """[(m, 近, 遠)] を同じ値の続きにまとめる"""
    out = []
    for m, n, f in vals:
        if out and out[-1][1] == m and abs(out[-1][2]-n) <= 4 and abs(out[-1][3]-f) <= 6: out[-1][1] = m+ST
        else: out.append([m, m+ST, n, f])
    return out
cnt = 0
for ln in open(os.path.join(HERE, 'yards.txt'), encoding='utf8'):
    ln = ln.strip()
    if not ln or ln[0] == '#': continue
    hub, body = ln.split(':', 1); hub = hub.strip()
    if hub[0] == '@':   # v15.78f195 途中の駅など。駅間キーの向きで直接書いた行
        nm, k, m0 = hub[1:].split(); m0 = float(m0)
        if k not in P: print('なし', nm, k); continue
        T = total(P[k]); cnt += 1
        for it in body.split(';'):
            t = it.split(); sd = 1 if t[1 if t[0] == 'F' else 0] == 'R' else -1
            if t[0] == 'F': hh.setdefault(k, []).append([sd, round(m0+float(t[2])), round(float(t[3]))]); continue
            a, b, n, f = map(float, t[1:5]); a, b = max(0, m0+a), min(T, m0+b)
            if b-a > 20: e.setdefault(k, []).append([sd, round(a), round(b), round(n), round(f)])
        continue
    if hub not in NB: print('なし', hub); continue
    O = oriented(hub); cnt += 1
    if len(O) == 1: A, B = None, O[0]
    else:
        bst = min(((i, j) for i in range(len(O)) for j in range(i+1, len(O))), key=lambda p: abs(abs(((az(O[p[0]][1])-az(O[p[1]][1])+math.pi) % (2*math.pi))-math.pi)-math.pi))
        A, B = O[bst[0]], O[bst[1]]
    Y, Fs = [], []   # Y: (E?, 始, 終, 横lo, 横hi) 横は A→B の右が正
    for it in body.split(';'):
        t = it.split()
        if not t: continue
        if t[0] == 'F': sg = 1 if t[1] == 'R' else -1; Fs.append((float(t[2]), sg*float(t[3]))); continue
        E = t[0] == 'E'; t = t[1:] if E else t; sg = 1 if t[0] == 'R' else -1; a, b, n, f = map(float, t[1:5]); Y.append((E, a, b, *sorted((sg*n, sg*f))))
    # 通しの線（A の遠い方 → 駅 → B の遠い方）の点
    LA = walk(A[1], 1700, ST) if A else [B[1][0]]; LB = walk(B[1], 1700, ST); C = [(-i*ST, p) for i, p in enumerate(LA)][1:][::-1]+[(i*ST, p) for i, p in enumerate(LB)]
    k0 = math.cos(math.radians(C[0][1][1]))*111320; XY = [(m, p[0]*k0, p[1]*110950) for m, p in C]
    def frame(p):
        """点 p の、通しの線の上の道のりと横（右が正）と、その向き"""
        x, y = p[0]*k0, p[1]*110950; i = min(range(len(XY)), key=lambda i: (XY[i][1]-x)**2+(XY[i][2]-y)**2); a, b = XY[max(0, i-1)], XY[min(len(XY)-1, i+1)]
        tx, ty = b[1]-a[1], b[2]-a[2]; d = math.hypot(tx, ty) or 1; tx /= d; ty /= d; dx, dy = x-XY[i][1], y-XY[i][2]
        return XY[i][0]+dx*tx+dy*ty, dx*ty-dy*tx, (tx, ty)
    for k, L, fw in O:
        T = total(L); W = walk(L, min(1700, T/2), ST); V = {(-1, 0): [], (1, 0): [], (-1, 1): [], (1, 1): []}
        for i in range(len(W)-1):
            mid = [(W[i][0]+W[i+1][0])/2, (W[i][1]+W[i+1][1])/2]; m, o, t = frame(mid)
            if abs(o) > 70: continue
            dx, dy = (W[i+1][0]-W[i][0])*k0, (W[i+1][1]-W[i][1])*110950; q = math.hypot(dx, dy) or 1; co = (dx*t[0]+dy*t[1])/q
            if abs(co) < 0.9: continue
            sg = (1 if co > 0 else -1)*(1 if fw else -1); mm = i*ST if fw else T-(i+1)*ST; own = (A and k == A[0]) or k == B[0]
            if own: m = (-1 if A and k == A[0] else 1)*(i+.5)*ST; o = 0
            for E, a, b, lo, hi in Y:
                if not a <= m <= b: continue
                l2, h2 = sorted((sg*(lo-o), sg*(hi-o)))
                if h2 > 18: V[(1, int(E))].append((round(mm), round(max(10, l2)), round(min(125, h2))))
                if l2 < -18: V[(-1, int(E))].append((round(mm), round(max(10, -h2)), round(min(125, -l2))))
        for (sd, E), v in V.items():
            v.sort()
            for r in runs(v): (ss if E else e).setdefault(k, []).append([sd, *r])
        for m, y in Fs:
            i = min(range(len(W)), key=lambda i: abs(((-1 if A and k == A[0] else 1)*i*ST)-m)) if (A and k == A[0] and m < 0) or (k == B[0] and m >= 0) else None
            if i is None: continue
            sg = (1 if not (A and k == A[0]) else -1)*(1 if fw else -1); hh.setdefault(k, []).append([1 if sg*y > 0 else -1, round(i*ST if fw else T-i*ST), round(abs(y))])
D = {'t': {k: round(total(P[k])) for k in sorted(set(e) | set(hh) | set(ss))}, 'e': e, 'h': hh, 's': ss}; s = json.dumps(D, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(HERE, '../../js/jnr1981_yards.js'), 'w', encoding='utf8').write('// 主な駅の貨物ヤード・機関区・扇形庫の場所（v15.78f165）。国土地理院の空中写真（国土画像情報 1974〜78年）を見て読んだ値。scripts/yard/make_yards.py で作る\nwindow.JNR_1981_YARDS = '+s+';\n')
print(cnt, '駅', len(e), '駅間', sum(map(len, e.values())), '本', len(s), 'バイト 扇形庫', sum(map(len, hh.values())), '機関庫', sum(map(len, ss.values())))
