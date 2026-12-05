# Pack Blender hero passes into web textures for the WebGL relight.
#   phone-<finish>-sun.webp / -shade.webp  RGBA, the phone lit by direct sun + sky, and by sky only
#   ground-<finish>.webp                   R = ground shadow factor under direct sun, G = under sky (contact AO),
#                                          B = screen-glow halo used at totality (the phone face-down becomes the corona)
# All three share one frame: 178 mm tall ortho, phone centred. Factors are stored sRGB-encoded for dark precision.
# Usage: python pack.py <renders_dir> <img_out_dir> [finish]
import sys, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

src, dst = sys.argv[1], sys.argv[2]
fin = sys.argv[3] if len(sys.argv) > 3 else 'noon'
os.makedirs(dst, exist_ok=True)

def lin(v): v = v / 255.0; return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
def enc(x): x = np.clip(x, 0, 1); return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055) * 255.0

def load(n): return np.asarray(Image.open(os.path.join(src, f'hero_{fin}_{n}.png'))).astype(np.float64)

sun, shade = load('sun'), load('shade')
gsun, gsky = lin(load('gsun')[..., 0]), lin(load('gsky')[..., 0])
gsun /= np.median(gsun[:40, :40]); gsky /= np.median(gsky[:40, :40])

alpha = sun[..., 3] / 255.0
glow = gaussian_filter(alpha, 9) * 1.1 + gaussian_filter(alpha, 26) * 0.45 + gaussian_filter(alpha, 52) * 0.3   # light leaking at the rim, fading into a wide wash
yy, xx = np.mgrid[0:alpha.shape[0], 0:alpha.shape[1]]
edge = np.minimum(np.minimum(xx, alpha.shape[1] - 1 - xx), np.minimum(yy, alpha.shape[0] - 1 - yy))
glow *= np.clip(edge / 120.0, 0, 1) ** 2      # reach zero before the frame ends, so no seam
glow = np.clip(glow * (1 - alpha), 0, 1) ** 1.15

ground = np.stack([enc(gsun), enc(gsky), enc(glow)], -1).astype(np.uint8)

for scale, tag in ((1.0, ''), (0.5, '-sm')):
    def out(arr, name, mode):
        im = Image.fromarray(arr.astype(np.uint8), mode)
        if scale != 1.0: im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
        p = os.path.join(dst, f'{name}{tag}.webp'); im.save(p, 'WEBP', quality=88 if mode == 'RGBA' else 90, method=6, alpha_quality=95)
        print(p, os.path.getsize(p) // 1024, 'KB', im.size)
    out(sun, f'phone-{fin}-sun', 'RGBA'); out(shade, f'phone-{fin}-shade', 'RGBA'); out(ground, f'ground-{fin}', 'RGB')
