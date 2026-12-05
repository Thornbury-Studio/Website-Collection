"""Crop, grade and size the photographs.

paper : estimate the backdrop with a grey closing at low resolution (removes the
        ring, keeps the light falloff), then divide by it so the backdrop turns
        white. The page shows these with mix-blend-mode: multiply, so only the
        ring and its real shadow remain on the paper.
plain : crop and size only, light tone curve.

usage: python photos.py SRC NAME MODE x,y,w,h WIDTHS(comma) OUTDIR
"""
import sys, os
import numpy as np
import cv2
from PIL import Image

src, name, mode, box, widths, outdir = sys.argv[1:7]
x, y, w, h = (int(v) for v in box.split(","))
im = cv2.imread(src, cv2.IMREAD_COLOR)[y:y + h, x:x + w].astype(np.float32) / 255.0

if mode == "paper":
    small = cv2.resize(im, (max(1, w // 8), max(1, h // 8)), interpolation=cv2.INTER_AREA)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))
    plate = cv2.morphologyEx(small, cv2.MORPH_CLOSE, k)
    plate = cv2.GaussianBlur(plate, (0, 0), 6)
    plate = cv2.resize(plate, (w, h), interpolation=cv2.INTER_CUBIC) * 0.97
    out = np.minimum(1.0, im / np.maximum(plate, 1e-3))
    out = np.clip(1.0 - 1.25 * (1.0 - out), 0, 1) ** 1.6
    # keep the ring and its cast shadow, let the rest of the set fall to white
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot((xx - w / 2) / w, (yy - h / 2) / w)
    keep = np.clip((0.34 - r) / 0.08, 0, 1)[..., None]
    keep = keep * keep * (3 - 2 * keep)
    out = 1.0 - (1.0 - out) * keep
    out[out.min(axis=2) > 0.985] = 1.0
else:
    out = np.clip(im, 0, 1)

rgb = cv2.cvtColor((out * 255 + 0.5).astype(np.uint8), cv2.COLOR_BGR2RGB)
pil = Image.fromarray(rgb)
os.makedirs(outdir, exist_ok=True)
for wd in (int(v) for v in widths.split(",")):
    if wd > w:
        continue
    r = pil.resize((wd, round(h * wd / w)), Image.LANCZOS)
    r.save(os.path.join(outdir, f"{name}-{wd}.avif"), quality=58, speed=4)
    r.save(os.path.join(outdir, f"{name}-{wd}.webp"), quality=80, method=6)
print(name, w, h)
