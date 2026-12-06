"""Split the stone photograph into a stone and the light it throws.

The card is flat-fielded (divided by a fitted background) so it becomes one
even ground colour. Then:
  stone  - the stone alone, RGBA, drawn normally, fixed in place
  shade  - everything the stone does to the card that is darker than the card
           (its shadow, the blue of the shadow, the darker side of the rainbow);
           drawn with mix-blend-mode: multiply, white = no effect
  light  - everything brighter than the card (the star caustic's tips, the
           bright side of the rainbow); drawn with plus-lighter, black = no
           effect, stored at GAIN times and shown at opacity 1/GAIN
On the hero ground colour G the three layers rebuild the photograph exactly
(encoded values): G*min(f,1) + G*max(f-1,0) = G*f.

usage: python -E -P relight.py SRC OUTDIR
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

src, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)
GROUND = np.array([237, 238, 235]) / 255.0
GAIN = 8.0

im = Image.open(src).convert("RGB")
W0, H0 = im.size
W = 2000
H = round(H0 * W / W0)
im = im.resize((W, H), Image.LANCZOS)
a = np.asarray(im).astype(np.float64) / 255.0
s = W / 734.0  # view units (734 wide) -> working px

yy, xx = np.mgrid[0:H, 0:W]
vx, vy = xx / s, yy / s

def ell(cx, cy, ax, by):
    return ((vx - cx) / ax) ** 2 + ((vy - cy) / by) ** 2 <= 1

def band(x0, y0, x1, y1, hw):
    dx, dy = x1 - x0, y1 - y0
    L = np.hypot(dx, dy)
    t = ((vx - x0) * dx + (vy - y0) * dy) / (L * L)
    d = np.abs((vx - x0) * dy - (vy - y0) * dx) / L
    return (t >= -0.05) & (t <= 1.05) & (d <= hw)

stone_zone = ell(370, 382, 140, 105)
thrown_zone = ell(420, 565, 185, 135) | band(390, 460, 505, 890, 70)
obj = stone_zone | thrown_zone

# --- background: robust cubic per channel, fitted off the object ----------
u = xx / W - 0.5
v = yy / H - 0.5
terms = [np.ones_like(u), u, v, u * u, u * v, v * v, u ** 3, u * u * v, u * v * v, v ** 3]
step = 6
sel = (~obj)[::step, ::step]
A = np.stack([t[::step, ::step][sel] for t in terms], 1)
bg = np.zeros_like(a)
for c in range(3):
    y = a[::step, ::step, c][sel]
    keep = np.ones(len(y), bool)
    for _ in range(4):
        coef, *_ = np.linalg.lstsq(A[keep], y[keep], rcond=None)
        r = y - A @ coef
        sd = r[keep].std()
        keep = np.abs(r) < 2.5 * sd
    bg[..., c] = sum(cf * t for cf, t in zip(coef, terms))
f = a / bg

def L(arr):
    return Image.fromarray((np.clip(arr, 0, 1) * 255).round().astype(np.uint8))

def arr(img):
    return np.asarray(img).astype(np.float64) / 255.0

# --- the stone: an ellipse fitted to its outline (stone_outline.py) -------
SC, SA, SB, STH = (369.97, 381.89), 86.01, 120.72, np.radians(89.07)
dx, dy = (xx - SC[0] * s), (yy - SC[1] * s)
q = ((dx * np.cos(STH) + dy * np.sin(STH)) / (SA * s)) ** 2 + ((-dx * np.sin(STH) + dy * np.cos(STH)) / (SB * s)) ** 2
rho = np.sqrt(q)
gy, gx = np.gradient(rho)
dist = (rho - 1.003) / np.maximum(np.hypot(gx, gy), 1e-6)  # signed px from the rim
stone_a = np.clip(0.5 - dist / 2.2, 0, 1)
stone = stone_a > 0.5
dev = np.abs(f - 1).max(-1)

# --- what the stone throws: soft data mask inside the thrown zone ----------
tm = ((dev > 0.022) & thrown_zone & ~(rho < 1.02)).astype(np.uint8) * 255
tb_img = Image.fromarray(tm).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(9))
ImageDraw.floodfill(tb_img, (int(420 * s), int(565 * s)), 128)
blob = (np.asarray(tb_img) == 128).astype(np.uint8) * 255
timg = Image.fromarray(blob).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(12))
zone_soft = arr(Image.fromarray((thrown_zone * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18)))
hole = np.clip(0.5 - (dist - 3) / 2, 0, 1)  # the stone and 3 px round it
m = np.clip(arr(timg) * 1.4, 0, 1) * zone_soft * (1 - hole)
m3 = m[..., None]

shade = 1 - m3 * (1 - np.minimum(f, 1))
light = m3 * np.maximum(f - 1, 0) * GROUND * GAIN
stone_rgb = np.clip(f * GROUND, 0, 1)

def bbox(mask, thr, pad):
    ys, xs = np.where(mask > thr)
    return max(0, xs.min() - pad), max(0, ys.min() - pad), min(W, xs.max() + pad + 1), min(H, ys.max() + pad + 1)

tb = bbox(np.maximum(m, (shade < 0.995).any(-1) * 1.0), 0.004, 12)
sb = bbox(stone_a, 0.004, 4)

def save(rgb, box, name, scale, alpha=None):
    x0, y0, x1, y1 = box
    crop = rgb[y0:y1, x0:x1]
    img = Image.fromarray((np.clip(crop, 0, 1) * 255).round().astype(np.uint8))
    if alpha is not None:
        al = Image.fromarray((np.clip(alpha[y0:y1, x0:x1], 0, 1) * 255).round().astype(np.uint8))
        img = img.convert("RGBA")
        img.putalpha(al)
    w = round(img.width * scale)
    h = round(img.height * scale)
    img = img.resize((w, h), Image.LANCZOS)
    img.save(os.path.join(out, name + ".png"))
    if alpha is not None:
        img.save(os.path.join(out, name + ".webp"), quality=86, method=6, alpha_quality=90)
        img.save(os.path.join(out, name + ".avif"), quality=70, speed=4)
    else:
        img.save(os.path.join(out, name + ".webp"), quality=84, method=6)
        img.save(os.path.join(out, name + ".avif"), quality=66, speed=4)
    return w, h

meta = {"ground": [237, 238, 235], "gain": GAIN, "view_w": 734, "view_h": round(734 * H / W)}
TS = 0.76  # thrown layers: 2.07 px per view unit
SS = 0.90  # stone: 2.45 px per view unit
meta["shade"] = {"box_view": [round(c / s, 2) for c in tb], "px": save(shade, tb, "relight-shade", TS)}
meta["light"] = {"box_view": [round(c / s, 2) for c in tb], "px": save(light, tb, "relight-light", TS)}
meta["stone"] = {"box_view": [round(c / s, 2) for c in sb], "px": save(stone_rgb, sb, "relight-stone", SS, stone_a)}
print(json.dumps(meta, indent=1))
print("light max", light.max().round(3), "shade min", shade.min().round(3))

# a check render: the three layers recombined on the ground, and the residual
comp = np.ones_like(f) * GROUND
x0, y0, x1, y1 = tb
comp[y0:y1, x0:x1] = comp[y0:y1, x0:x1] * shade[y0:y1, x0:x1] + light[y0:y1, x0:x1] / GAIN
sa = stone_a[..., None]
comp = comp * (1 - sa) + stone_rgb * sa
Image.fromarray((np.clip(comp, 0, 1) * 255).round().astype(np.uint8)).resize((734, meta["view_h"]), Image.LANCZOS).save(os.path.join(out, "check-comp.png"))
ref = np.clip(f * GROUND, 0, 1)
res = np.abs(comp - ref).max(-1)
print("residual inside object p99", np.percentile(res[obj], 99).round(4), "max", res.max().round(3))
L(np.clip(res * 20, 0, 1)).resize((734, meta["view_h"])).save(os.path.join(out, "check-resid.png"))
L(m).resize((734, meta["view_h"])).save(os.path.join(out, "check-mask.png"))
L(stone_a).resize((734, meta["view_h"])).save(os.path.join(out, "check-stone.png"))
json.dump(meta, open(os.path.join(out, "relight.json"), "w"), indent=1)
