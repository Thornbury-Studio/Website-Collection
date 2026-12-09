"""Small versions of the rendered stills for the landing page doors.
Run from anywhere: python tools/make-derivatives.py
Masters stay in tools/raw (git-ignored); this only reads the shipped WebP files."""
import os
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
JOBS = [
    ("img/ripen/unripe.webp", "img/ripen-s/unripe.webp", (480, 600), 82),
    ("img/ripen/ripe.webp", "img/ripen-s/ripe.webp", (480, 600), 82),
    ("img/still/front.webp", "img/still/front-s.webp", (480, 600), 82),
]
for src, dst, size, q in JOBS:
    a, b = os.path.join(ROOT, src), os.path.join(ROOT, dst)
    if not os.path.exists(a):
        print("missing", src)
        continue
    os.makedirs(os.path.dirname(b), exist_ok=True)
    im = Image.open(a).convert("RGB").resize(size, Image.LANCZOS)
    im.save(b, "WEBP", quality=q, method=6)
    print(dst, os.path.getsize(b) // 1024, "KB")
