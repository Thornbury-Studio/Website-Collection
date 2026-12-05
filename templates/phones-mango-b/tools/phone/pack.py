# Pack Blender hero passes into web textures for the WebGL relight.
#   phone-<finish>-sun.webp / -shade.webp  RGBA, the phone lit by direct sun + sky, and by sky only
#   ground-<finish>.webp                   R = ground shadow factor under direct sun, G = under sky (contact AO)
#   crop-<finish>-sun.webp / -shade.webp   the eclipse module alone at 30 px/mm, for the push-in at totality
# The phone and ground share one frame: 178 mm tall ortho, phone centred. Factors are stored sRGB-encoded.
# Usage: python pack.py <renders_dir> <img_out_dir> [finish]
import sys, os
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
fin = sys.argv[3] if len(sys.argv) > 3 else 'umbra'
os.makedirs(dst, exist_ok=True)

def lin(v): v = v / 255.0; return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
def enc(x): x = np.clip(x, 0, 1); return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055) * 255.0
def load(n): return np.asarray(Image.open(os.path.join(src, n))).astype(np.float64)

sun, shade = load(f'hero_{fin}_sun.png'), load(f'hero_{fin}_shade.png')
gsun, gsky = lin(load(f'hero_{fin}_gsun.png')[..., 0]), lin(load(f'hero_{fin}_gsky.png')[..., 0])
gsun /= np.median(gsun[:40, :40]); gsky /= np.median(gsky[:40, :40])
ground = np.stack([enc(gsun), enc(gsky), np.zeros_like(gsun)], -1).astype(np.uint8)

def out(arr, name, mode, scale, tag):
    im = Image.fromarray(arr.astype(np.uint8), mode)
    if scale != 1.0: im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    p = os.path.join(dst, f'{name}{tag}.webp'); im.save(p, 'WEBP', quality=90 if mode == 'RGBA' else 90, method=6, alpha_quality=95)
    print(p, os.path.getsize(p) // 1024, 'KB', im.size)

for scale, tag in ((1.0, ''), (0.5, '-sm')):
    out(sun, f'phone-{fin}-sun', 'RGBA', scale, tag); out(shade, f'phone-{fin}-shade', 'RGBA', scale, tag); out(ground, f'ground-{fin}', 'RGB', scale, tag)
    if os.path.exists(os.path.join(src, f'crop_{fin}_sun.png')):
        out(load(f'crop_{fin}_sun.png'), f'crop-{fin}-sun', 'RGBA', scale, tag); out(load(f'crop_{fin}_shade.png'), f'crop-{fin}-shade', 'RGBA', scale, tag)
