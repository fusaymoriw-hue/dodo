# v15.74m5 日本の陸地の形：国土数値情報「土地利用細分メッシュ（昭和51年度, L03-b-76）」の100mメッシュから
#   全国の 陸/海/湖 の格子を作る（1976年＝1981年に近い海岸線。関西空港などの後年の埋め立ては入らない）
#   python3 l03_grid.py L03-b-76のzipフォルダ 出力.npy
#   格子：北 46.6667° から南 30° まで 1/1200°（約93m）ごと 20000 行、西 128° から 147° まで 1/800°（約88m）ごと 15200 列。
#   値 255 データなし（日本の外。make_coast.py で Natural Earth の陸を使う）、0 海（区分 F）、1 陸、2 区分 B、3 区分 C（河川地及び湖沼。琵琶湖・霞ヶ浦もここ）。旧日本測地系のまま（JGD への補正は vectorize 側）。
import sys, os, glob, zipfile, struct
import numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
R, C = 20000, 15200
g = np.full((R, C), 255, np.uint8)
for z in sorted(glob.glob(os.path.join(SRC, 'L03-b-76_*_GML.zip'))):
    m1 = os.path.basename(z).split('_')[1]
    zf = zipfile.ZipFile(z); nm = [n for n in zf.namelist() if n.endswith('.dbf')][0]
    d = zf.read(nm); n, hl, rl = struct.unpack('<IHH', d[4:12])
    a = np.frombuffer(d, np.uint8, n * rl, hl).reshape(n, rl)
    code = a[:, 1:11] - 48; val = a[:, 11]
    q, v2, rr, w, s, x = (code[:, k].astype(np.int32) for k in range(4, 10))
    row = q * 100 + rr * 10 + s; col = v2 * 100 + w * 10 + x
    la, lo = int(m1[:2]), int(m1[2:])
    gr = (69 - la) * 800 + (799 - row); gc = (lo - 28) * 800 + col
    v = np.where(val == ord('F'), 0, np.where(val == ord('B'), 2, np.where(val == ord('C'), 3, 1))).astype(np.uint8)
    v[(val == 32) | (val == 48)] = 255
    g[gr, gc] = v
    print(m1, n, file=sys.stderr)
np.save(OUT, g)
print('land', int((g == 1).sum()), 'B', int((g == 2).sum()), 'C', int((g == 3).sum()))
