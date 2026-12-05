# The Camera page's ultra-wide sample: one spot of light on a limestone step, from 2 cm, at 77% of the eclipse.
# The spot is a pinhole picture of the sun from a gap about 2.6 m up (24 mm across), bitten from the lower left,
# its edge softened by the width of the gap. The stone's own relief is lit by the spot and by the dim sky in the shade.
#   python tools/macro.py            writes img/macro.webp (1600 x 1200) and img/macro-sm.webp (800 x 600)
import numpy as np
from PIL import Image

W, H = 1600, 1200
PX_MM = 1600 / 40.0                      # the frame is 40 mm across at the plane of focus
rng = np.random.default_rng(11)
TAB = rng.random((512, 512)).astype(np.float32)


def vnoise(x, y):
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = TAB[yi % 512, xi % 512]; b = TAB[yi % 512, (xi + 1) % 512]
    c = TAB[(yi + 1) % 512, xi % 512]; d = TAB[(yi + 1) % 512, (xi + 1) % 512]
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy


def gblur(a, sig):
    """gaussian blur in float, through the FFT (no 8-bit rounding in the dark)"""
    p = int(3 * sig) + 1                                   # padded by reflection, so nothing wraps round the frame
    a2 = np.pad(a, ((p, p), (p, p)) + ((0, 0),) * (a.ndim - 2), mode='reflect')
    ky = np.fft.fftfreq(a2.shape[0])[:, None]; kx = np.fft.fftfreq(a2.shape[1])[None, :]
    g = np.exp(-2 * np.pi ** 2 * sig ** 2 * (kx ** 2 + ky ** 2))
    f = lambda c: np.real(np.fft.ifft2(np.fft.fft2(c) * g)).astype(np.float32)[p:-p, p:-p]
    return np.stack([f(a2[..., k]) for k in range(a2.shape[2])], -1) if a2.ndim == 3 else f(a2)


def fbm(x, y, octaves, gain=0.5, lac=2.03):
    s, a, n = 0.0, 1.0, 0.0
    for i in range(octaves):
        s = s + a * vnoise(x * lac ** i + i * 17.3, y * lac ** i - i * 9.1); n += a; a *= gain
    return s / n


y, x = np.mgrid[0:H, 0:W].astype(np.float32)
u, v = x / PX_MM, y / PX_MM                       # mm on the stone

# the stone: limestone with fine pits, a few fossil-shell flecks and a soft worn undulation
relief = 0.55 * fbm(u * 0.35, v * 0.35, 5) + 0.35 * fbm(u * 2.2, v * 2.2, 4) + 0.18 * fbm(u * 9.0, v * 9.0, 3)
pits = np.clip((fbm(u * 7.5 + 40, v * 7.5, 3) - 0.7) * 7.0, 0, 1)
relief = relief - 0.25 * pits
gy, gx = np.gradient(relief * 2.2)
nrm = np.stack([-gx * PX_MM * 0.13, -gy * PX_MM * 0.13, np.ones_like(gx)], -1)
nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
tone = 0.82 + 0.3 * (fbm(u * 0.8 + 7, v * 0.8, 4) - 0.5) - 0.18 * pits
albedo = np.stack([0.62 * tone, 0.5 * tone, 0.37 * tone], -1)
flecks = np.clip((fbm(u * 5 + 90, v * 5 + 3, 2) - 0.7) * 5, 0, 1)[..., None]
albedo = albedo * (1 - 0.35 * flecks) + np.array([0.7, 0.62, 0.5]) * 0.35 * flecks

# the spot: the sun's disc with the moon's bite, 24 mm across, upside down (bite at lower left), blurred by a 3 mm gap
cx, cy, R = 21.5, 19.0, 12.0
MOON_R, cover = 1.035, 0.77
off = 0.4113                                         # centre spacing (in sun radii) that covers about 77% of the disc
md = np.array([-0.62, 0.78])
disc = (np.hypot(u - cx, v - cy) < R).astype(np.float32)
moon = (np.hypot(u - (cx + md[0] * off * R), v - (cy + md[1] * off * R)) < R * MOON_R).astype(np.float32)
spot = np.clip(disc - moon, 0, 1)
# another gap's spot, a little lower down, its crescent just coming into the bottom left of the frame
d2 = (np.hypot(u - 0.5, v - 33.5) < 9.5).astype(np.float32) - (np.hypot(u - (0.5 + md[0] * off * 9.5), v - (33.5 + md[1] * off * 9.5)) < 9.5 * MOON_R).astype(np.float32)
spot = np.maximum(spot, np.clip(d2, 0, 1) * 0.8)
# limb darkening toward the edge of the picture
spot *= 0.78 + 0.22 * np.sqrt(np.clip(1 - (np.hypot(u - cx, v - cy) / R) ** 2, 0, 1))
gap_px = 1.6 * PX_MM                              # the gap's radius on the ground
spot = gblur(spot, gap_px * 0.55)

# light: the sun high and a little to the right; the shade lit only by sky through the leaves
L = np.array([0.6, -0.45, 0.66]); L /= np.linalg.norm(L)
lam = np.clip((nrm * L).sum(-1), 0, 1)
sun = np.array([1.0, 0.9, 0.74]) * 2.6
sky = np.array([0.22, 0.17, 0.12]) * 0.3 * (0.6 + 0.4 * nrm[..., 2:3])
img = albedo * (sun * (spot * lam)[..., None] + sky)
# bounce: a little of the spot's light spills across the stone
glow = gblur(np.clip(spot, 0, 1), 90)
img = img + albedo * np.array([1.0, 0.8, 0.55]) * 0.06 * glow[..., None]

# a 2 cm focus: sharp across the middle, softer toward the top and bottom of the frame
blur = gblur(img, 9)
far = np.clip(np.abs(v - 19.5) / 15.0, 0, 1)[..., None] ** 1.6
img = img * (1 - far) + blur * far

# the camera: a gentle tone curve that keeps the spot's centre off white and the shade's stone visible, vignette, grain
img = img / (1 + img * 0.42)
vig = 1 - 0.32 * (((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2)
img = img * vig[..., None]
img = img + rng.normal(0, 0.006, img.shape)
img = np.clip(img, 0, 1)
srgb = np.where(img <= 0.0031308, img * 12.92, 1.055 * np.power(img, 1 / 2.4) - 0.055)
out = Image.fromarray((np.clip(srgb, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB')
out.save('img/macro.webp', 'WEBP', quality=82, method=6)
out.resize((800, 600), Image.LANCZOS).save('img/macro-sm.webp', 'WEBP', quality=82, method=6)
print('wrote img/macro.webp, img/macro-sm.webp')
