# v15.74z11 車窓の土地：区間（paths.json の線路の形）ごとに、線路ぞいの土地利用・山の高さ・トンネルを取り出す
#   python3 make_land.py paths.json L03-b-76のzipフォルダ G04-d-11のzipフォルダ ../../js/jnr1981_land.js  → js/jnr1981_land_1.js … _3.js
# 出典：国土数値情報「土地利用細分メッシュ（昭和51年度）」「標高・傾斜度5次メッシュ（平成21年度）」（国土交通省）
#   土地利用 L03-b-76 は旧日本測地系（TKY）→ 線路（N05, JGD）の点を旧測地系に直して引く。標高 G04-d は JGD。
# 出力 window.JNR_1981_LAND = {credit, step:100, lanes:[...], e:{区間キー: 文字列}}
#   区間キー 'u|v' の u→v の向きに 100m ごと。文字列は「レーン」を ';' でつなぐ。各レーンは連長圧縮：
#   値1文字 + くり返し数（2以上の時、数-1 を小文字 a..z の26進）。
#   レーン: 0 中心の土地 / 1..3 左 60・120・220m / 4..6 右 60・120・220m（土地は 16進1字：0なし,1田,2畑,3果樹,4茶桑,5森,6荒地,7建物密,8建物疎,9交通,A他,B湖沼,C川,D川敷利用,E海浜,F海）
#           7 トンネル（0/1） / 8..9 左の高さ 150・400m / 10..11 右の高さ 150・400m（線路からの高さを20m単位、'0'=-60m…'9'=+120m, 'A'..='+140m'…上限 'J'=+320m）
import json, math, sys, os, glob, zipfile, struct, array, collections
paths = json.load(open(sys.argv[1]))
L03 = sys.argv[2]; G04 = sys.argv[3]; OUT = sys.argv[4]
K = math.pi / 180
def jgd2tky(lat, lon):
    return (lat + 0.00010696 * lat - 0.000017467 * lon - 0.0046020, lon + 0.000046047 * lat + 0.000083049 * lon - 0.010041)
def dbf_records(zf, name):
    with zf.open(name) as f:
        d = f.read()
    n, hl, rl = struct.unpack('<IHH', d[4:12])
    for i in range(n):
        yield d[hl + i * rl + 1: hl + (i + 1) * rl]
LU = {}; EL = {}
def lu_grid(m1):
    if m1 in LU: return LU[m1]
    g = None; zs = glob.glob(os.path.join(L03, f'L03-b-76_{m1}_GML.zip'))
    if zs:
        g = bytearray(800 * 800)
        zf = zipfile.ZipFile(zs[0]); nm = [n for n in zf.namelist() if n.endswith('.dbf')][0]
        for r in dbf_records(zf, nm):
            c = r[:10].decode().strip(); v = r[10:11].decode()
            q, v2, rr, w, s, x = int(c[4]), int(c[5]), int(c[6]), int(c[7]), int(c[8]), int(c[9])
            g[(q * 100 + rr * 10 + s) * 800 + v2 * 100 + w * 10 + x] = int(v, 16) if v.strip() else 0
    LU[m1] = g; return g
def el_grid(m1):
    if m1 in EL: return EL[m1]
    g = None; zs = glob.glob(os.path.join(G04, f'G04-d-11_{m1}-jgd_GML.zip'))
    if zs:
        g = array.array('f', [-9999.0]) * (320 * 320)
        zf = zipfile.ZipFile(zs[0]); nm = [n for n in zf.namelist() if n.endswith('.dbf')][0]
        for r in dbf_records(zf, nm):
            c = r[:10].decode().strip()
            try: av = float(r[10:17].decode())
            except ValueError: continue
            q, v2, rr, w, m4, m5 = int(c[4]), int(c[5]), int(c[6]), int(c[7]), int(c[8]), int(c[9])
            row = (q * 10 + rr) * 4 + (2 if m4 in (3, 4) else 0) + (1 if m5 in (3, 4) else 0)
            col = (v2 * 10 + w) * 4 + (2 if m4 in (2, 4) else 0) + (1 if m5 in (2, 4) else 0)
            g[row * 320 + col] = av
    EL[m1] = g; return g
def lu_at(lat, lon):
    lat, lon = jgd2tky(lat, lon)
    p = int(lat * 1.5); u = int(lon) - 100; g = lu_grid(f'{p:02d}{u:02d}')
    if g is None: return 0
    row = int((lat * 1.5 - p) * 800); col = int((lon - int(lon)) * 800)
    return g[min(799, row) * 800 + min(799, col)]
def el_at(lat, lon):
    p = int(lat * 1.5); u = int(lon) - 100; g = el_grid(f'{p:02d}{u:02d}')
    if g is None: return None
    row = int((lat * 1.5 - p) * 320); col = int((lon - int(lon)) * 320)
    v = g[min(319, row) * 320 + min(319, col)]
    return None if v < -9000 else v
def xy(lon, lat, lat0): return (lon * 111320 * math.cos(lat0 * K), lat * 110574)
def ll(x, y, lat0): return (y / 110574, x / (111320 * math.cos(lat0 * K)))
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
HX = '0123456789ABCDEFGHIJ'
STEP = 100; LAND_OFF = (60, 120, 220); EL_OFF = (150, 400); GRADE = 0.025
res = {}; stat = collections.Counter(); totalSteps = 0
for key, P in paths.items():
    if len(P) < 2: continue
    lat0 = P[0][1]; pts = [xy(lon, lat, lat0) for lon, lat in P]
    S = [0.0]
    for i in range(1, len(pts)): S.append(S[-1] + math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    L = S[-1]
    if L < 50: continue
    n = max(1, int(round(L / STEP)))
    def at(s):
        s = max(0, min(L, s)); j = 0
        lo, hi = 0, len(S) - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if S[mid] <= s: lo = mid
            else: hi = mid
        j = lo; t = 0 if S[j + 1] == S[j] else (s - S[j]) / (S[j + 1] - S[j])
        return (pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t)
    lanes = [[] for _ in range(12)]; Ec = []; side = []
    for k in range(n):
        s = (k + 0.5) * L / n; c = at(s); a = at(s - 150); b = at(s + 150)
        hx, hy = b[0] - a[0], b[1] - a[1]; hl = math.hypot(hx, hy) or 1; nx, ny = -hy / hl, hx / hl  # 左（進む向きの左）
        def LL(off): return ll(c[0] + nx * off, c[1] + ny * off, lat0)
        la, lo_ = LL(0); lanes[0].append(HX[lu_at(la, lo_)])
        for i, off in enumerate(LAND_OFF):
            lanes[1 + i].append(HX[lu_at(*LL(off))]); lanes[4 + i].append(HX[lu_at(*LL(-off))])
        e0 = el_at(la, lo_); Ec.append(e0)
        side.append([el_at(*LL(o)) for o in EL_OFF] + [el_at(*LL(-o)) for o in EL_OFF])
    # 線路の高さ：地面の高さの下側を、こう配 25‰ までの線でなぞる（山はトンネルでくぐる）
    E = [e if e is not None else 0.0 for e in Ec]
    T = list(E)
    for _ in range(2):
        for k in range(1, n): T[k] = min(T[k], T[k - 1] + GRADE * STEP)
        for k in range(n - 2, -1, -1): T[k] = min(T[k], T[k + 1] + GRADE * STEP)
    tun = []
    for k in range(n):
        deep = E[k] - T[k] > 28 and lanes[0][k] not in ('9', '7', 'C', 'B', 'F')
        tun.append('1' if deep else '0')
    # 短すぎるトンネル（100mだけ）は切り通しに、すき間100mはつなぐ
    for k in range(1, n - 1):
        if tun[k - 1] == '1' and tun[k + 1] == '1' and tun[k] == '0': tun[k] = '1'
    for k in range(n):
        if tun[k] == '1' and (k == 0 or tun[k - 1] == '0') and (k == n - 1 or tun[k + 1] == '0'): tun[k] = '0'
    lanes[7] = tun
    for k in range(n):
        for j in range(4):
            e = side[k][j]; h = 0 if e is None else e - T[k]
            q = int(round(h / 20)) + 3; q = max(0, min(19, q))
            lanes[8 + j].append(HX[q])
    stat['tunnelSteps'] += tun.count('1'); totalSteps += n
    res[key] = ';'.join(rle(l) for l in lanes)
# PLiCy の1ファイル500KB制限のため、約400KBずつのファイルに分ける（OUT が xxx.js なら xxx_1.js, xxx_2.js …）
head = 'window.JNR_1981_LAND = window.JNR_1981_LAND || ' + json.dumps({'credit': '「国土数値情報（土地利用細分メッシュ 昭和51年度・標高・傾斜度5次メッシュ）」（国土交通省）を加工して作成', 'step': STEP, 'e': {}}, ensure_ascii=False) + ';\n'
parts = []; cur = {}; size = 0
for k, v in res.items():
    if size > 400000: parts.append(cur); cur = {}; size = 0
    cur[k] = v; size += len(k.encode()) + len(v) + 8
if cur: parts.append(cur)
base = OUT[:-3] if OUT.endswith('.js') else OUT
for f in glob.glob(base + '_*.js'): os.remove(f)
total = 0
for i, part in enumerate(parts):
    js = head + 'Object.assign(window.JNR_1981_LAND.e, ' + json.dumps(part, ensure_ascii=False, separators=(',', ':')) + ');\n'
    open(f'{base}_{i + 1}.js', 'w').write(js); total += len(js.encode())
print('files', len(parts), file=sys.stderr)
print('edges', len(res), 'steps', totalSteps, 'tunnel%', round(100 * stat['tunnelSteps'] / max(1, totalSteps), 1), 'bytes', total, file=sys.stderr)
