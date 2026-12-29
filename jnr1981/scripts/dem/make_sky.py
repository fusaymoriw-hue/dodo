# v15.78f309 山なみの見上げ角を、1.5度おき・3つの距離の帯で計算し直す（前は5度おきで、頂上のあいだが平らにつながって壁のように見えた）
#   python3 dl.py（Copernicus DEM GLO-30 を3×3マスの最高・最低に縮めた npy を /tmp/cop3 に）→ python3 make_sky.py paths.json 今のdem js(…/js/jnr1981_dem) 出力(…/js/jnr1981_sky)
# 出典: Copernicus DEM GLO-30（© DLR e.V. 2010-2014 / © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA）
# 出力 window.JNR_1981_SKY = {dirs:240, s:{区間キー:[点ごとの文字列…]}}。点の並びは JNR_1981_DEM.s と同じ。
# 2.5km より近くは、3×3マスの最低の値を使う（標高データは建物や木の上の高さなので、400m先の建物1つが、何十度も続く台地に見えていた）
#   1点 = 3帯 × (いちばん高い角 2文字 + 240文字)。角 = 最大 × idx/89。'~'＝海（近い帯）。最後の240文字 = 近い帯の稜線までの距離 0..8（0.7〜6km）。遠いほどかすませるのに使う
import json, math, sys, os, re, glob, numpy as np
from concurrent.futures import ProcessPoolExecutor
AL = ''.join(chr(c) for c in range(35, 126) if chr(c) not in '\\'); assert len(AL) == 90
DIRS = 240; K = math.pi / 180
BANDS = [np.concatenate([np.arange(0.7, 2.5, 0.05), np.arange(2.5, 6, 0.08)]), np.arange(6, 18, 0.12), np.arange(18, 45.1, 0.2)]
T = {}
def tile(la, lo):
    k = (la, lo)
    if k not in T:
        f = f'/tmp/cop3/{la}_{lo}.npy'; T[k] = np.load(f, mmap_mode='r') if os.path.exists(f) else None
    return T[k]
def smp(lat, lon, w):
    out = np.zeros(lat.shape, np.float32); la = np.floor(lat).astype(int); lo = np.floor(lon).astype(int); c = la * 1000 + lo
    for k in np.unique(c):
        t = tile(int(k) // 1000, int(k) % 1000)
        if t is None: continue
        m = c == k; y = np.clip((la[m] + 1 - lat[m]) * 1200 - 0.5, 0, 1198.99); x = np.clip((lon[m] - lo[m]) * 1200 - 0.5, 0, 1198.99); yi = y.astype(int); xi = x.astype(int); y -= yi; x -= xi; g = t[w]; out[m] = ((g[yi, xi] * (1 - x) + g[yi, xi + 1] * x) * (1 - y) + (g[yi + 1, xi] * (1 - x) + g[yi + 1, xi + 1] * x) * y) / 8
    return out
def job(a):
    key, P, ss = a; lat0 = P[0][1]; kx = 111320 * math.cos(lat0 * K); px = np.array([p[0] for p in P]) * kx; py = np.array([p[1] for p in P]) * 110574
    S = np.concatenate([[0], np.cumsum(np.hypot(np.diff(px), np.diff(py)))]); L = S[-1]; g = np.arange(0, L + 1, 100); gx = np.interp(g, S, px); gy = np.interp(g, S, py)
    e = smp(gy / 110574, gx / kx, 1).astype(float)
    for k in range(1, len(e)): e[k] = min(e[k], e[k - 1] + 2.5)
    for k in range(len(e) - 2, -1, -1): e[k] = min(e[k], e[k + 1] + 2.5)
    res = []
    for s in ss:
        la0 = np.interp(s, S, py) / 110574; lo0 = np.interp(s, S, px) / kx; eye = np.interp(s, g, e) + 3; st = ''
        near = np.full(DIRS, -9.0)
        for bi, D in enumerate(BANDS):
            br = (np.arange(DIRS * 2) - 0.25 + 0) * 180 / DIRS; B, DD = np.meshgrid(br * K, D, indexing='ij')
            LA = la0 + np.cos(B) * DD / 111.0; LO = lo0 + np.sin(B) * DD / (111.0 * math.cos(la0 * K)); d = DD * 1000
            if bi: h = smp(LA, LO, 0)
            else: j = 36; h = np.concatenate([smp(LA[:, :j], LO[:, :j], 1), smp(LA[:, j:], LO[:, j:], 0)], axis=1)
            A = np.degrees(np.arctan((h - d * d / 2 / 6371000 * 0.87 - eye) / d)); a = A.max(axis=1).reshape(DIRS, 2).max(axis=1)
            if bi == 0: G = np.clip(np.round((D[A.argmax(axis=1)].reshape(DIRS, 2).mean(axis=1) - 0.7) / 5.3 * 8), 0, 8).astype(int)
            sea = (h <= 0.5).mean(axis=1).reshape(DIRS, 2).mean(axis=1) > 0.55
            a = np.maximum(a, 0); sm = (bi == 0) & sea & (a < 0.3); hid = a < near - 1.0; near = np.maximum(near, a); a = np.where(hid | sm, 0, a); mx = min(44.0, max(0.2, float(a.max()))); q = int(math.ceil(mx * 180)); mx = q / 180
            st += AL[q // 90] + AL[q % 90] + ''.join('~' if sm[i] else AL[min(89, int(round(a[i] / mx * 89)))] for i in range(DIRS))
        st += ''.join(AL[i] for i in G)
        res.append(st)
    return key, res
if __name__ == '__main__':
    P = json.load(open(sys.argv[1])); s0 = {}
    for f in glob.glob(sys.argv[2] + '_[0-9]*.js'):
        for m in re.finditer(r'Object\.assign\(window\.JNR_1981_DEM\.s, (\{.*?\})\);\n', open(f).read()): s0.update(json.loads(m[1]))
    J = [(k, P[k], v[0]) for k, v in s0.items() if k in P]; print(len(J), 'なし:', [k for k in s0 if k not in P]); ONLY = os.environ.get('ONLY')
    if ONLY: J = [j for j in J if j[0] in ONLY.split(',')]
    with ProcessPoolExecutor(4) as ex: R = dict(ex.map(job, J, chunksize=8))
    json.dump(R, open('/tmp/skyw/sky.json', 'w'), ensure_ascii=False)
    out = sys.argv[3]; cur = {}; n = 0; i = 0
    def flush():
        global cur, n, i
        if not cur: return
        i += 1; open(f'{out}_{i}.js', 'w').write('window.JNR_1981_SKY = window.JNR_1981_SKY || {dirs:240,s:{}};\nObject.assign(window.JNR_1981_SKY.s, ' + json.dumps(cur, ensure_ascii=False, separators=(',', ':')) + ');\n'); cur = {}; n = 0
    for k, v in R.items():
        cur[k] = v; n += sum(map(len, v))
        if n > 950000: flush()
    flush(); print('files', i)
