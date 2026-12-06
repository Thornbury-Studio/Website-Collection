"""Fit an ellipse to the stone's outline and draw it over a crop, to judge the fit.
usage: python -E -P stone_outline.py SRC OUT.png
"""
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

src, outp = sys.argv[1:3]
im = Image.open(src).convert("RGB")
W0, H0 = im.size
W = 2000
H = round(H0 * W / W0)
im = im.resize((W, H), Image.LANCZOS)
a = np.asarray(im).astype(np.float64) / 255.0
s = W / 734.0
# the card near the stone is close to flat here; a local median is enough
ref = np.median(a[int(250 * s):int(280 * s), int(200 * s):int(540 * s)].reshape(-1, 3), 0)
dev = np.abs(a / ref - 1).max(-1)
d = np.asarray(Image.fromarray((np.clip(dev * 12, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))) / 255.0
yy, xx = np.mgrid[0:H, 0:W]
vx, vy = xx / s, yy / s
zone = ((vx - 370) / 140) ** 2 + ((vy - 382) / 105) ** 2 <= 1
m = (d > 0.36) & zone
# outline points: for each row above y=450 the leftmost and rightmost; for each column the topmost
pts = []
for y in range(int(300 * s), int(452 * s), 2):
    xs = np.where(m[y])[0]
    if len(xs) > 10:
        pts += [(xs[0], y), (xs[-1], y)]
for x in range(int(265 * s), int(480 * s), 2):
    ys = np.where(m[:, x])[0]
    if len(ys) > 10:
        pts.append((x, ys[0]))
P = np.array(pts, float)
x, y = P[:, 0], P[:, 1]
# algebraic conic fit, normalised so F = -1 ... use SVD of the design matrix
D = np.stack([x * x, x * y, y * y, x, y, np.ones_like(x)], 1)
for _ in range(3):
    _, _, Vt = np.linalg.svd(D, full_matrices=False)
    c = Vt[-1]
    r = np.abs(D @ c)
    keep = r < np.percentile(r, 90)
    D, x, y = D[keep], x[keep], y[keep]
A, B, C, Dd, E, F = c
den = B * B - 4 * A * C
cx = (2 * C * Dd - B * E) / den
cy = (2 * A * E - B * Dd) / den
num = 2 * (A * E * E + C * Dd * Dd - B * Dd * E + den * F)
r1 = -np.sqrt(num * ((A + C) + np.sqrt((A - C) ** 2 + B * B))) / den
r2 = -np.sqrt(num * ((A + C) - np.sqrt((A - C) ** 2 + B * B))) / den
th = 0.5 * np.arctan2(-B, C - A)
print("centre view", round(cx / s, 2), round(cy / s, 2), "axes view", round(r1 / s, 2), round(r2 / s, 2), "theta deg", round(np.degrees(th), 2))
crop = im.crop((int(230 * s), int(275 * s), int(510 * s), int(495 * s)))
dr = ImageDraw.Draw(crop)
ox, oy = int(230 * s), int(275 * s)
t = np.linspace(0, 2 * np.pi, 400)
for rr1, rr2 in ((r1, r2), (r2, r1)):
    ex = cx + rr1 * np.cos(t) * np.cos(th) - rr2 * np.sin(t) * np.sin(th)
    ey = cy + rr1 * np.cos(t) * np.sin(th) + rr2 * np.sin(t) * np.cos(th)
    dr.line([(px - ox, py - oy) for px, py in zip(ex, ey)], fill=(255, 0, 0) if rr1 == r1 else (0, 160, 255), width=2)
for px, py in pts[::6]:
    dr.point((px - ox, py - oy), fill=(0, 200, 0))
crop.save(outp)
