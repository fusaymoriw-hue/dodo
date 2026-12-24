"""遠い山の肌の絵（js/jnr1981_tex_ridge.js）を作る。
雨水が谷をけずる計算（ridge_erosion.c）で尾根と谷の地形を作り、横から光をあてた陰を 512x256 の濃淡にする。
使い方: gcc -O2 scripts/tex/ridge_erosion.c -o /tmp/ridge -lm && /tmp/ridge > /tmp/ridge.bin && python3 scripts/tex/make_ridge.py /tmp/ridge.bin
"""
import base64
import sys

import numpy as np
from PIL import Image

z = np.fromfile(sys.argv[1], 'f4').reshape(384, 384)
dx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / 2
dy = np.gradient(z, axis=0)
s = np.median(np.abs(dx)) * 2.2
dx, dy = dx / s, dy / s
v = (0.75 + dx * 0.55 - dy * 0.12) / np.sqrt(1 + dx * dx + dy * dy)
v -= v.mean(1, keepdims=True)
v /= v.std(1, keepdims=True) + 0.05
v = np.asarray(Image.fromarray(v.astype('f4')).resize((512, 256), Image.LANCZOS))
q = np.clip(128 + v * 50, 0, 255).astype('uint8')  # 0行目がふもと
with open('js/jnr1981_tex_ridge.js', 'w', encoding='utf-8') as f:
    f.write('// v15.78f133 遠い山の尾根と谷の陰（scripts/tex/make_ridge.py で。512x256、1バイト＝濃淡、0行目がふもと）\n')
    f.write("window.JNR_RIDGE = '" + base64.b64encode(q.tobytes()).decode() + "';\n")
