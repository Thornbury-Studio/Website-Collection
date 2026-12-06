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
(encoded values): G*min(f,1) + G*max(f-1,0) = G*f, up to the few star tips
brighter than white allows on this ground.
The stone is cut from the photograph at its full size (about 1000 px across),
in a fixed box, so the page can turn it about its own centre in the plane of
the card.

usage: python -E -P relight.py SRC OUTDIR
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

src, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)
GROUND = np.array([246, 246, 243]) / 255.0  # the page colour (--paper)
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
coefs = []
for c in range(3):
    y = a[::step, ::step, c][sel]
    keep = np.ones(len(y), bool)
    for _ in range(4):
        coef, *_ = np.linalg.lstsq(A[keep], y[keep], rcond=None)
        r = y - A @ coef
        sd = r[keep].std()
        keep = np.abs(r) < 2.5 * sd
    bg[..., c] = sum(cf * t for cf, t in zip(coef, terms))
    coefs.append(coef)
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

meta = {"ground": [246, 246, 243], "gain": GAIN, "view_w": 734, "view_h": round(734 * H / W)}
TS = 1.0  # thrown layers: 2.72 px per view unit
meta["shade"] = {"box_view": [round(c / s, 2) for c in tb], "px": save(shade, tb, "relight-shade", TS)}
meta["light"] = {"box_view": [round(c / s, 2) for c in tb], "px": save(light, tb, "relight-light", TS)}

# --- the stone at full size, in the fixed box the page expects --------------
STONE_BOX = (247.36, 293.97, 493.25, 470.13)  # view units
full = Image.open(src).convert("RGB")
s0 = W0 / 734.0
X0, Y0, X1, Y1 = [int(round(c * s0)) for c in STONE_BOX]
fa = np.asarray(full).astype(np.float32)[Y0:Y1, X0:X1] / 255.0
gy0, gx0 = np.mgrid[Y0:Y1, X0:X1].astype(np.float32)
U, V = gx0 / W0 - 0.5, gy0 / H0 - 0.5
TU = [np.ones_like(U), U, V, U * U, U * V, V * V, U ** 3, U * U * V, U * V * V, V ** 3]
bg0 = np.stack([sum(cf * t for cf, t in zip(coefs[c], TU)) for c in range(3)], -1)
f0 = fa / bg0
ddx, ddy = gx0 - SC[0] * s0, gy0 - SC[1] * s0
q0 = ((ddx * np.cos(STH) + ddy * np.sin(STH)) / (SA * s0)) ** 2 + ((-ddx * np.sin(STH) + ddy * np.cos(STH)) / (SB * s0)) ** 2
r0 = np.sqrt(q0)
g0y, g0x = np.gradient(r0)
d0 = (r0 - 1.003) / np.maximum(np.hypot(g0x, g0y), 1e-6)
a0 = np.clip(0.5 - d0 / 2.2, 0, 1)
meta["stone"] = {"box_view": list(STONE_BOX), "centre": [round((SC[0] * s0 - X0) / (X1 - X0), 4), round((SC[1] * s0 - Y0) / (Y1 - Y0), 4)],
                 "flatten": round(SA / SB, 4), "px": save(np.clip(f0 * GROUND, 0, 1), (0, 0, X1 - X0, Y1 - Y0), "relight-stone", 1.0, a0)}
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
