# The Camera page's Corona mode sample: a total eclipse as nine blended exposures would keep it.
# Same model as the hero shader (js/eclipse.js): a K-corona falling steeply off the limb, helmet streamers that
# taper and bend toward the sun's equator with height, fine plumes over the poles, plus what only a blended
# exposure shows: the pink chromosphere where the moon has just uncovered it, and a few prominences.
#   python tools/corona.py            writes img/corona.webp (2400 x 1350) and img/corona-sm.webp (1200 x 675)
import numpy as np
from PIL import Image

W, H = 2400, 1350
CX, CY = 1560.0, 650.0          # the sun's centre, px
RS = 205.0                       # the sun's radius, px
RM = RS * 1.035                  # the moon's radius
MX, MY = CX - 6.0, CY + 4.0      # the moon sits a touch low-left: the upper-right limb is about to come back
rng = np.random.default_rng(27)
TAB = rng.random((512, 512)).astype(np.float32)


def vnoise(x, y):
    """value noise on a wrapping 512 grid, smoothstep-interpolated"""
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = TAB[yi % 512, xi % 512]; b = TAB[yi % 512, (xi + 1) % 512]
    c = TAB[(yi + 1) % 512, xi % 512]; d = TAB[(yi + 1) % 512, (xi + 1) % 512]
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


y, x = np.mgrid[0:H, 0:W].astype(np.float32)
dx, dy = x - CX, y - CY
rpx = np.sqrt(dx * dx + dy * dy)
r = np.maximum(rpx / RS, 1.0)
ang = np.arctan2(dy, dx)
lx = np.log(r)
a2 = ang - (-0.32)                                   # the sun's equator, tilted
wa = a2 + 0.2 * np.sin(2 * a2) * np.minimum(lx, 1.1)   # field lines bend toward the equator low down, then run straight
cw, sw = np.cos(wa), np.sin(wa)

# the K-corona
base = (1.0 * r ** -7.0 + 0.1 * r ** -3.4) * (0.45 + 0.55 * np.cos(a2) ** 2)
# helmet streamers: (angle from the equator, width at the limb, strength)
strm = np.zeros_like(r)
for s0, w0, k in [(0.22, 0.24, 1.0), (-0.40, 0.17, 0.7), (0.66, 0.12, 0.42), (np.pi - 0.14, 0.27, 0.95),
                  (np.pi + 0.50, 0.15, 0.62), (np.pi - 0.66, 0.11, 0.38)]:
    d = np.abs(np.mod(wa - s0 + np.pi, 2 * np.pi) - np.pi)
    w = w0 * (0.3 + 0.7 * np.exp(-(r - 1.0) * 1.2))
    strm += k * np.exp(-(d * d) / (w * w)) * r ** -2.7
# fine structure, read round a circle so there is no seam
fil = vnoise(cw * 150 + 300, sw * 150 + 300 + lx * 0.8)
mid = vnoise(cw * 38 + 100, sw * 38 + 100 + lx * 0.5)
fine = 0.82 + 0.2 * fil + 0.2 * (mid - 0.5)
plumes = np.abs(np.sin(a2)) ** 6 * fil ** 2 * 0.55 * r ** -4.5
I = (base + 0.4 * strm) * fine + plumes

# nine exposures blended: the inner corona held just short of white, the outer streamers lifted out of the dark
L = np.maximum(1.0 - np.exp(-I * 6.0) - 0.012, 0.0) / 0.988
warm = smooth(1.15, 3.0, r)[..., None]
cor = np.array([1.0, 0.94, 0.86]) * (1 - warm) + np.array([0.95, 0.95, 0.95]) * warm
img = L[..., None] * cor * 0.96

# the sky: warm black with a slight lift toward the corona
sky = np.array([0.0042, 0.0036, 0.0032]) * (1.0 + 0.8 * np.exp(-((rpx / RS) - 1.0) / 2.0))[..., None]
img = img + sky

# the chromosphere and prominences, only outside the moon
dm = np.sqrt((x - MX) ** 2 + (y - MY) ** 2)
outside = np.clip(dm - RM + 0.5, 0, 1)
chrom = np.exp(-(((rpx - RS - 1.5) / 2.0) ** 2))
prom = np.zeros_like(r)
for pa, aw, hh in [(-0.95, 0.05, 22.0), (-0.55, 0.03, 13.0), (2.55, 0.045, 18.0), (1.65, 0.025, 10.0)]:
    d = np.abs(np.mod(ang - pa + np.pi, 2 * np.pi) - np.pi)
    lift = np.clip(rpx - RS, 0, None)
    tuft = 0.75 + 0.5 * vnoise(ang * 900 + 40, lift * 0.25)
    prom += np.exp(-(d / aw) ** 2) * np.exp(-lift / hh) * (rpx > RS - 1) * tuft
pink = np.array([1.0, 0.28, 0.36])
pa_ = (np.clip(chrom * 0.85 + prom * 1.3, 0, 0.9) * outside)[..., None]       # laid over the white, not added to it
img = img * (1 - pa_) + pink * 0.9 * pa_

# the moon: black, with the faintest earthshine
moon = 1.0 - outside
shine = (1 + 0.25 * (vnoise(x * 0.02, y * 0.02) - 0.5))[..., None] * np.array([0.0045, 0.0042, 0.004])
img = img * outside[..., None] + shine * moon[..., None]

# grain, then sRGB
img = img + rng.normal(0, 0.0025, img.shape)
img = np.clip(img, 0, 1)
srgb = np.where(img <= 0.0031308, img * 12.92, 1.055 * np.power(img, 1 / 2.4) - 0.055)
out = Image.fromarray((np.clip(srgb, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB')
out.save('img/corona.webp', 'WEBP', quality=80, method=6)
out.resize((1200, 675), Image.LANCZOS).save('img/corona-sm.webp', 'WEBP', quality=80, method=6)
print('wrote img/corona.webp, img/corona-sm.webp')
