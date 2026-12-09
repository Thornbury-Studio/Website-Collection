"""Split the generated sheet of mango pieces (transparent PNG) into one trimmed WebP per piece.

    python tools/make-floats.py tools/raw/float/pieces-01.png img/float

Pieces are found as connected regions of the alpha channel on a quarter-size mask. Each is
cropped from the full-size sheet with a small margin, and anything in that crop that belongs
to a neighbouring piece is made transparent. Written largest first as p01.webp, p02.webp ...
The sheet itself stays in tools/raw/ (git-ignored); see tools/LEDGER.md for the generation.
"""
import os
import sys
from collections import deque

from PIL import Image, ImageChops, ImageFilter

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert("RGBA")
W, H = im.size
F = 4
small = im.split()[3].resize((W // F, H // F), Image.BOX)
w, h = small.size
px = small.load()
lab = [[0] * w for _ in range(h)]
found = []
idx = 0
for y0 in range(h):
    for x0 in range(w):
        if lab[y0][x0] or px[x0, y0] < 24:
            continue
        idx += 1
        q = deque([(x0, y0)])
        lab[y0][x0] = idx
        x1 = x2 = x0
        y1 = y2 = y0
        n = 0
        while q:
            x, y = q.popleft()
            n += 1
            x1, x2, y1, y2 = min(x1, x), max(x2, x), min(y1, y), max(y2, y)
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                a, b = x + dx, y + dy
                if 0 <= a < w and 0 <= b < h and not lab[b][a] and px[a, b] >= 24:
                    lab[b][a] = idx
                    q.append((a, b))
        if n > 60:
            found.append((n, idx, x1, y1, x2, y2))

found.sort(reverse=True)
alpha = im.split()[3]
for i, (n, label, x1, y1, x2, y2) in enumerate(found, 1):
    m = 3
    sx1, sy1, sx2, sy2 = max(0, x1 - m), max(0, y1 - m), min(w, x2 + 1 + m), min(h, y2 + 1 + m)
    own = Image.new("L", (sx2 - sx1, sy2 - sy1), 0)
    op = own.load()
    for y in range(sy1, sy2):
        row = lab[y]
        for x in range(sx1, sx2):
            if row[x] == label:
                op[x - sx1, y - sy1] = 255
    own = own.filter(ImageFilter.MaxFilter(5))
    box = (sx1 * F, sy1 * F, sx2 * F, sy2 * F)
    own = own.resize((box[2] - box[0], box[3] - box[1]), Image.BILINEAR)
    piece = im.crop(box)
    piece.putalpha(ImageChops.multiply(alpha.crop(box), own))
    name = "p%02d.webp" % i
    piece.save(os.path.join(out, name), quality=86, method=6)
    print(name, piece.size, os.path.getsize(os.path.join(out, name)) // 1024, "KB", "at", box[:2])
