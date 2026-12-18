# v15.74k7 車窓の地形と山なみを 30m の標高（Copernicus DEM GLO-30）から
#   python3 make_dem.py paths.json Copernicusのtif置き場 L03-b-76のzip置き場 ../../js/jnr1981_dem.js → js/jnr1981_dem_1.js …
# 出典: Copernicus DEM GLO-30（© DLR e.V. 2010-2014 / © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA）
# 出力 window.JNR_1981_DEM = {step:100, off:[線路からの距離m], e:{区間キー:'レーン;…'}, sky:{step:4000, dirs:72, bands:[[km,km]…], s:{区間キー:[点の文字列…]}}}
#   e のレーン: 0..6 = 左 off[i]、7..13 = 右 off[i]（進む向きの左右）。線路の高さからの差 h を asinh で1文字に: idx = round(asinh(h/4)*5.85)+31（0..62）。連長圧縮は make_land と同じ（小文字 a..z が くり返し数-1 の26進）。
#   sky: 区間の頭から 4km ごと（と終点）の点で、北から時計回り 5°ごと×3つの距離帯の見上げ角。1文字 = round(sqrt(角度/40)*62)（0..62）、63='~' は海（近い帯で水平線）。
import json, math, sys, os, glob, collections
import numpy as np, tifffile
paths = json.load(open(sys.argv[1])); COP = sys.argv[2]; L03 = sys.argv[3]; OUT = sys.argv[4]
AL = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:'<=>?@[]^_{|}~"
assert len(AL) >= 64 and '"' not in AL and '\\' not in AL, len(AL)
K = math.pi / 180
FULL = collections.OrderedDict(); DEC = {}
def tile(la, lo, dec=False):
    key = (la, lo)
    if dec:
        if key not in DEC:
            a = tile(la, lo)
            DEC[key] = None if a is None else a.reshape(1200, 3, 1200, 3).max(axis=(1, 3))
        return DEC[key]
    if key in FULL: FULL.move_to_end(key); return FULL[key]
    fn = os.path.join(COP, f'Copernicus_DSM_COG_10_N{la:02d}_00_E{lo:03d}_00_DEM.tif')
    a = tifffile.imread(fn).astype(np.float32) if os.path.exists(fn) else None
    FULL[key] = a
    while len(FULL) > 24: FULL.popitem(last=False)
    return a
def sample(lat, lon, dec=False):
    lat = np.asarray(lat, float); lon = np.asarray(lon, float); out = np.zeros(lat.shape, np.float32)
    la = np.floor(lat).astype(int); lo = np.floor(lon).astype(int); n = 1200 if dec else 3600
    for k in set(zip(la.ravel().tolist(), lo.ravel().tolist())):
        m = (la == k[0]) & (lo == k[1]); a = tile(k[0], k[1], dec)
        if a is None: continue  # 海（タイルなし）は 0
        y = (k[0] + 1 - lat[m]) * n - 0.5; x = (lon[m] - k[1]) * n - 0.5
        y = np.clip(y, 0, n - 1.001); x = np.clip(x, 0, n - 1.001); y0 = y.astype(int); x0 = x.astype(int); fy = y - y0; fx = x - x0
        out[m] = (a[y0, x0] * (1 - fx) + a[y0, x0 + 1] * fx) * (1 - fy) + (a[y0 + 1, x0] * (1 - fx) + a[y0 + 1, x0 + 1] * fx) * fy
    return out
# 1976年の土地利用（森は樹冠の高さ、町は建物の高さを引く）— make_land.py の読み方を流用
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'n05', 'make_land.py')).read()
ns = {'math': math, 'os': os, 'glob': glob}; exec('import zipfile, struct, array\n' + src[src.index('K = math.pi'):src.index('def el_grid')].replace("os.path.join(L03,", "os.path.join(L03_DIR,"), ns)
ns['L03_DIR'] = L03; LU = {}
for fname in ('lu_grid',): pass
def lu_at(lat, lon):
    lat2, lon2 = ns['jgd2tky'](lat, lon); p = int(lat2 * 1.5); u = int(lon2) - 100; g = ns['lu_grid'](f'{p:02d}{u:02d}')
    if g is None: return 0
    return g[min(799, int((lat2 * 1.5 - p) * 800)) * 800 + min(799, int((lon2 - int(lon2)) * 800))]
CAN = {5: 9.0, 7: 5.0, 8: 2.5}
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
OFF = [20, 45, 80, 130, 200, 300, 460]; STEP = 100; GRADE = 0.025
SKY_STEP = 4000; DIRS = 72
BANDS = [(0.4, 6, 0.15), (6, 18, 0.4), (18, 45, 1.0)]
def hq(h): return AL[max(0, min(62, int(round(math.asinh(h / 4) * 5.85)) + 31))]
ONLY = os.environ.get('ONLY'); resE = {}; resS = {}; keys = sorted([k for k in paths if not ONLY or k in ONLY.split(',')], key=lambda k: (math.floor(paths[k][0][1]), math.floor(paths[k][0][0])))
stat = collections.Counter()
for ki, key in enumerate(keys):
    P = paths[key]
    if len(P) < 2: continue
    lat0 = P[0][1]; pts = [xy(lon, lat, lat0) for lon, lat in P]; S = [0.0]
    for i in range(1, len(pts)): S.append(S[-1] + math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    L = S[-1]
    if L < 50: continue
    n = max(1, int(round(L / STEP))); Sa = np.array(S); px = np.array([p[0] for p in pts]); py = np.array([p[1] for p in pts])
    def at(s):
        s = np.clip(s, 0, L); return np.interp(s, Sa, px), np.interp(s, Sa, py)
    sc = (np.arange(n) + 0.5) * L / n
    cx, cy = at(sc); ax, ay = at(sc - 150); bx, by = at(sc + 150); hx, hy = bx - ax, by - ay; hl = np.hypot(hx, hy); hl[hl == 0] = 1; nx, ny = -hy / hl, hx / hl
    # 線路の高さ：区画の中の4点の低い方（木や建物を避ける）→ こう配 25‰ までの下側の線
    tq = []
    for d in (-37.5, -12.5, 12.5, 37.5):
        qx, qy = at(sc + d * L / n / 100); la, lo = ll(qx, qy, lat0); tq.append(sample(la, lo))
    T = np.min(np.array(tq), axis=0).astype(float)
    for _ in range(2):
        for k in range(1, n): T[k] = min(T[k], T[k - 1] + GRADE * STEP * L / n / 100 * 100 / STEP)
        for k in range(n - 2, -1, -1): T[k] = min(T[k], T[k + 1] + GRADE * STEP)
    lanes = []
    for sg in (1, -1):
        for o in OFF:
            la, lo = ll(cx + nx * o * sg, cy + ny * o * sg, lat0); e = sample(la, lo)
            col = []
            for k in range(n):
                c = lu_at(float(la[k]), float(lo[k])); h = float(e[k]) - CAN.get(c, 0) - T[k]
                if c in (11, 12, 15) or e[k] <= 0.3: h = min(h, -1.5)
                col.append(hq(h))
            lanes.append(rle(col))
    resE[key] = ';'.join(lanes)
    # 山なみ：区間の頭から 4km ごと
    ss = list(np.arange(0, L, SKY_STEP)) + [L]
    if len(ss) >= 2 and ss[-1] - ss[-2] < 1500: ss.pop(-2)
    sp = []
    for s in ss:
        qx, qy = at(np.array([s])); la0, lo0 = ll(float(qx[0]), float(qy[0]), lat0)
        k = min(n - 1, int(s / (L / n))); eye = T[k] + 3.0
        out = []
        for bi, (d0, d1, dd) in enumerate(BANDS):
            ds = np.arange(d0, d1 + 1e-6, dd); br = np.arange(DIRS) * 360 / DIRS
            B, D = np.meshgrid(br * K, ds, indexing='ij')
            la = la0 + np.cos(B) * D / 111.0; lo = lo0 + np.sin(B) * D / (111.0 * math.cos(la0 * K))
            e = sample(la, lo, dec=True); drop = (D * 1000) ** 2 / (2 * 6371000) * 0.87
            ang = np.degrees(np.arctan((e - drop - eye) / (D * 1000))).max(axis=1)
            sea = (e <= 0.5).mean(axis=1)
            for i in range(DIRS):
                a = float(ang[i])
                if bi == 0 and sea[i] > 0.55 and a < 0.3: out.append('~'); stat['sea'] += 1; continue
                out.append(AL[max(0, min(62, int(round(math.sqrt(max(0, a) / 40) * 62))))])
        sp.append(rle(out))
    resS[key] = [round(float(s)) for s in ss], sp
    stat['steps'] += n; stat['skyPts'] += len(ss)
    if ki % 40 == 0: print(ki, len(keys), key, dict(stat), flush=True)
# 400KB ごとのファイルに分ける
head = 'window.JNR_1981_DEM = window.JNR_1981_DEM || ' + json.dumps({'credit': 'Copernicus DEM GLO-30（© DLR e.V. 2010-2014、© Airbus Defence and Space GmbH 2014-2018、provided under COPERNICUS by the European Union and ESA）を加工して作成', 'step': STEP, 'off': OFF, 'al': AL, 'sky': {'step': SKY_STEP, 'dirs': DIRS, 'bands': [[b[0], b[1]] for b in BANDS]}, 'e': {}, 's': {}}, ensure_ascii=False) + ';\n'
parts = []; cur = {}; size = 0
for k in resE:
    if size > 380000: parts.append(cur); cur = {}; size = 0
    cur[k] = 1; size += len(k.encode()) * 2 + len(resE[k]) + sum(len(x) + 3 for x in resS[k][1]) + 40
if cur: parts.append(cur)
base = OUT[:-3] if OUT.endswith('.js') else OUT
for f in glob.glob(base + '_*.js'): os.remove(f)
tot = 0
for i, part in enumerate(parts):
    js = head + 'Object.assign(window.JNR_1981_DEM.e, ' + json.dumps({k: resE[k] for k in part}, ensure_ascii=False, separators=(',', ':')) + ');\nObject.assign(window.JNR_1981_DEM.s, ' + json.dumps({k: resS[k] for k in part}, ensure_ascii=False, separators=(',', ':')) + ');\n'
    open(f'{base}_{i + 1}.js', 'w').write(js); tot += len(js.encode())
print('files', len(parts), 'bytes', tot, dict(stat), file=sys.stderr)
