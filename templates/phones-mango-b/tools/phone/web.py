# Turn the Blender stills into the page images: WebP, a full and a half size each.
# Usage: python tools/phone/web.py tools/raw/renders img
import sys, os
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]

def save(im, name, q=86):
    for scale, tag in ((1.0, ''), (0.5, '-sm')):
        o = im if scale == 1.0 else im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
        p = os.path.join(dst, f'{name}{tag}.webp'); o.save(p, 'WEBP', quality=q, method=6, alpha_quality=92)
        print(p, os.path.getsize(p) // 1024, 'KB', o.size)

def curve(im, g):   # deepen a black finish without touching its highlights much
    a = np.asarray(im).astype(np.float64) / 255.0
    return Image.fromarray((np.clip(a ** g, 0, 1) * 255 + 0.5).astype(np.uint8), im.mode)

save(Image.open(os.path.join(src, 'module_umbra.png')).convert('RGB'), 'module-umbra')
for f in ('noon', 'dusk', 'umbra'):
    im = Image.open(os.path.join(src, f'dark34_{f}.png')).convert('RGB')
    save(curve(im, 1.22) if f == 'umbra' else im, f'finish-{f}')
save(Image.open(os.path.join(src, 'front_umbra_body.png')).convert('RGBA'), 'front-umbra', q=88)
save(Image.open(os.path.join(src, 'front_umbra_glare.png')).convert('RGB'), 'front-umbra-glare', q=80)

save(Image.open(os.path.join(src, 'trio.png')).convert('RGB'), 'trio')
