# v15.74z16 写真のような絵を取りこむ。
#   python3 scripts/tex/make_tex.py 画像のフォルダ   （ファイル名＝種類: grass.png canopy.jpg kawara.webp …）
# つなぎ目なく並ぶように端をなじませ、512×512 にし、明るさをそろえ（色は少し残す）、js/jnr1981_tex_<種類>.js に。index.html の <!--TEX--> の間に読みこみを書く。
import sys, os, io, base64, re, glob
import numpy as np
from PIL import Image
KINDS = ['grass', 'canopy', 'kawara', 'corrugated', 'stucco', 'siding', 'concrete', 'slab', 'ballast', 'asphalt', 'wood', 'brick', 'tile', 'terrazzo', 'soil']
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = sys.argv[1]
def seamless(a):
  # 半分ずらした絵と、まん中ほど元の絵になるように混ぜる（端のつなぎ目を消す）
  h, w = a.shape[:2]; sh = np.roll(np.roll(a, h // 2, 0), w // 2, 1)
  y = np.abs(np.linspace(-1, 1, h))[:, None]; x = np.abs(np.linspace(-1, 1, w))[None, :]
  m = np.clip((np.maximum(x, y) - 0.55) / 0.4, 0, 1)[..., None]  # 端ほど1
  m = m * m * (3 - 2 * m)
  return a * (1 - m) + sh * m
done = []
for k in KINDS:
  fs = [f for f in glob.glob(os.path.join(src, k + '.*')) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))]
  if not fs: continue
  im = Image.open(fs[0]).convert('RGB'); s = min(im.size); im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width - s) // 2 + s, (im.height - s) // 2 + s)).resize((1024, 1024), Image.LANCZOS)
  a = np.asarray(im).astype(np.float32) / 255
  a = seamless(a)
  L = (a * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)
  a = L + (a - L) * 0.35                       # 色は少しだけ残す（色はゲームの側でつける）
  a = a * (0.86 / max(1e-3, float(L.mean())))  # 明るさの平均を 0.86 に
  a = np.clip(a, 0, 1)
  out = Image.fromarray((a * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS)
  b = io.BytesIO(); out.save(b, 'JPEG', quality=86); data = base64.b64encode(b.getvalue()).decode()
  js = f"// v15.74z16 写真のような絵「{k}」（{os.path.basename(fs[0])} から scripts/tex/make_tex.py で）\n(window.JNR_TEX = window.JNR_TEX || {{}}).{k} = 'data:image/jpeg;base64,{data}';\n"
  open(os.path.join(ROOT, 'js', f'jnr1981_tex_{k}.js'), 'w').write(js); done.append(k)
  out.save(os.path.join('/tmp', f'tex_{k}.jpg'))
  print(k, len(js) // 1024, 'KB')
idx = os.path.join(ROOT, 'index.html'); h = open(idx).read()
block = '<!--TEX-->\n' + ''.join(f'  <script src="./js/jnr1981_tex_{k}.js"></script>\n' for k in KINDS if os.path.exists(os.path.join(ROOT, 'js', f'jnr1981_tex_{k}.js'))) + '  <!--/TEX-->'
h = re.sub(r'<!--TEX-->.*?<!--/TEX-->', lambda m: block, h, flags=re.S)
open(idx, 'w').write(h); print('index.html', done)
