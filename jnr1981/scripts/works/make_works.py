#!/usr/bin/env python3
"""大きな工場の表を作る（v15.78f170）。works.txt（空中写真から人が読んだ場所）＋ 線路の形 paths.json ＋ 駅の表 st.json → js/jnr1981_works.js
出力 駅間キー → [道のりの割合(0-1), 側(-1=左 1=右), 線路からの横m, 種類] …、t: 駅間の長さ
使い方: make_works.py paths.json st.json"""
import json, math, sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); P = json.load(open(sys.argv[1])); ST = json.load(open(sys.argv[2])); out = {}; T = {}; nf = 0
for ln in open(os.path.join(HERE, 'works.txt'), encoding='utf8'):
    ln = ln.strip()
    if not ln or ln[0] == '#': continue
    hd, body = ln.split(':', 1); nm, la0 = hd.split(); c = sorted((q for q in ST if q[0] == nm), key=lambda q: abs(q[1]-float(la0)))
    if not c: print('なし', nm); continue
    _, la, lo = c[0]; kx = 111320*math.cos(math.radians(la)); ky = 110950
    for it in body.split(';'):
        E, N, k, L = map(float, it.split()); nf += 1; hit = 0
        for key, pts in P.items():
            q = [((p[0]-lo)*kx, (p[1]-la)*ky) for p in pts]
            if min(math.hypot(a[0], a[1]) for a in q) > 6000: continue
            tot = sum(math.dist(a, b) for a, b in zip(q, q[1:])); acc = 0; best = None
            for a, b in zip(q, q[1:]):
                d = math.dist(a, b)
                if d:
                    t = max(0, min(1, ((E-a[0])*(b[0]-a[0])+(N-a[1])*(b[1]-a[1]))/d/d)); p = (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t); r = math.hypot(E-p[0], N-p[1])
                    if best is None or r < best[0]: best = (r, acc+d*t, 1 if (b[0]-a[0])*(N-a[1])-(b[1]-a[1])*(E-a[0]) < 0 else -1)
                acc += d
            r, m, sd = best
            if r <= 400 and tot > 3000 and (m < 20 or m > tot-20): m = 220 if m < 20 else tot-220   # 終点の駅のわき
            if not 60 <= r <= 640 or m < 20 or m > tot-20: continue
            hit += 1; T[key] = round(tot)
            for j in range(int(L//400)):
                out.setdefault(key, []).append([round((m+(j-(L//400-1)/2)*400)/tot, 5), sd, round(r), int(k)])
        print(nm, int(E), int(N), '種類', int(k), '線路', hit)
js = '// 線路の近くの大きな工場の場所（v15.78f170）。国土地理院の空中写真（国土画像情報 1974〜78年）を見て読んだ値。scripts/works/make_works.py で作る\nwindow.JNR_1981_WORKS = ' + json.dumps({'t': T, 'f': out}, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(HERE, '../../js/jnr1981_works.js'), 'w', encoding='utf8').write(js); print(nf, '工場', len(out), '駅間', len(js), 'B')
