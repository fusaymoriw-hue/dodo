# v15.74f174 線路の砂利の絵を作る。使い方: python3 make_ballast.py → js/jnr1981_tex_ballast.js を書きかえる（make_tex.py は通さない）
# 1978〜84年の駅の写真（神戸・錦糸町・今治など）の道床を手本に、角ばった割り石（4〜7cm）を2m四方に積みかさねて描く。端はつながる。
import os, io, base64, math, random
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
N = 2048; PX = N / 2.0; random.seed(174)
im = Image.new('RGB', (N, N), (58, 54, 50)); d = ImageDraw.Draw(im)
LX, LY = -0.6, -0.8  # 光の向き（左上）
def stone(cx, cy, r, tone):
  n = random.randint(5, 7); a0 = random.random() * 6.28; sq = random.uniform(0.62, 0.95); ro = random.random() * 3.14
  pts = []
  for i in range(n):
    a = a0 + (i + random.uniform(-0.28, 0.28)) * 6.283 / n; q = r * random.uniform(0.82, 1.08); x, y = math.cos(a) * q, math.sin(a) * q * sq
    pts.append((x * math.cos(ro) - y * math.sin(ro), x * math.sin(ro) + y * math.cos(ro)))
  k = random.uniform(0.3, 0.55); ox, oy = random.uniform(-0.2, 0.2) * r, random.uniform(-0.2, 0.2) * r; top = [(x * k + ox, y * k + oy) for x, y in pts]
  tint = random.choice([(1, 0.97, 0.92), (1, 0.93, 0.84), (0.95, 0.98, 1), (1, 1, 1)])
  def col(v): return tuple(int(max(0, min(255, v * t))) for t in tint)
  for dx in (-N, 0, N):
    for dy in (-N, 0, N):
      X, Y = cx + dx, cy + dy
      if X < -r * 2 or X > N + r * 2 or Y < -r * 2 or Y > N + r * 2: continue
      d.polygon([(X + x * 1.05 + r * 0.16, Y + y * 1.05 + r * 0.2) for x, y in pts], fill=(38, 35, 33))
      for i in range(n):
        p, q = pts[i], pts[(i + 1) % n]; mx, my = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2; l = math.hypot(mx, my) or 1
        s = (mx * LX + my * LY) / l; d.polygon([(X + p[0], Y + p[1]), (X + q[0], Y + q[1]), (X + top[(i + 1) % n][0], Y + top[(i + 1) % n][1]), (X + top[i][0], Y + top[i][1])], fill=col(tone * (0.74 + 0.3 * s)))
      d.polygon([(X + x, Y + y) for x, y in top], fill=col(tone))
for lay, cnt in ((0, 3200), (1, 2600), (2, 2000)):
  for _ in range(cnt): stone(random.random() * N, random.random() * N, random.uniform(0.018, 0.036) * PX, random.gauss(150 + lay * 18, 30))
a = np.asarray(im).astype(np.int16); g = np.random.default_rng(1).normal(0, 9, (N, N, 1)); a = np.clip(a + g, 0, 255).astype(np.uint8)
f = np.asarray(Image.fromarray(a).resize((512, 512), Image.LANCZOS)).astype(np.float32) / 255
L = (f * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True); f = L + (f - L) * 0.6
f = np.clip(0.79 + (f - L.mean()) * 0.95, 0, 1)  # 色はゲームの側でかけるので、明るさの平均を 0.79 に
b = io.BytesIO(); Image.fromarray((f * 255).astype(np.uint8)).save(b, 'JPEG', quality=84)
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
open(os.path.join(root, 'js', 'jnr1981_tex_ballast.js'), 'w').write("// v15.74f174 線路の砂利（割り石）。scripts/tex/make_ballast.py で作る\n(window.JNR_TEX = window.JNR_TEX || {}).ballast = 'data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode() + "';\n")
