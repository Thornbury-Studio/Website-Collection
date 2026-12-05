# The Mango mark, v3: the mango drawn the way Indian textiles draw it (the ambi, the paisley's source): a full head,
# a tapering tail curling away at the lower left, a thick stem nub on top, and a deep two-tooth bite taken from the
# head's crown, at one o'clock. No leaf. Unlike Apple's upright apple (side bite, leaf) and unlike the other build's
# left-side flat-floored bite. The bite is also the moon taking the sun.
# One source of truth for the web SVG (img/mark.svg, favicon, inline nav mark) and the raster the Blender back uses.
# Usage: python mark.py <out_dir> [preview] [favicon_path]
import math, sys, os
from PIL import Image, ImageDraw

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
os.makedirs(OUT, exist_ok=True)

ROT = 0.0                        # drawn at its natural lean; no extra tilt
PIV = (100.0, 100.0)
# body, clockwise from the crown: full head at upper right, belly, a short tail curling off at the lower left
BODY = [(148, 34), [(186, 54), (192, 112), (158, 146)], [(132, 170), (98, 177), (70, 170)], [(54, 166), (42, 170), (31, 181)],
        [(26, 158), (34, 133), (54, 113)], [(72, 95), (78, 60), (100, 42)], [(116, 30), (132, 28), (148, 34)]]
BITES = [(167, 49, 21.0), (189, 75, 18.5)]                 # two front teeth from above the shoulder: ~25% of the width
STEM = [(110, 41), (128, 31), (121, 9), (104, 15)]         # a thick wedge leaning back from the crown
def rot(p):
    a = math.radians(ROT); x, y = p[0] - PIV[0], p[1] - PIV[1]
    return (PIV[0] + x * math.cos(a) - y * math.sin(a), PIV[1] + x * math.sin(a) + y * math.cos(a))

def bez(p0, c1, c2, p1, n=48):
    out = []
    for i in range(1, n + 1):
        t = i / n; u = 1 - t
        out.append((u**3 * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t**3 * p1[0],
                    u**3 * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t**3 * p1[1]))
    return out

def poly(path, f=lambda p: p):
    pts = [f(path[0])]; cur = path[0]
    for seg in path[1:]:
        pts += [f(q) for q in bez(cur, *seg)]; cur = seg[2]
    return pts

def d_attr(path, f=lambda p: p):
    s = 'M%.2f %.2f' % f(path[0])
    for seg in path[1:]:
        s += ' C' + ' '.join('%.2f %.2f' % f(q) for q in seg)
    return s + ' Z'

body_d = d_attr(BODY, rot)
bites = [(*rot((x, y)), r) for (x, y, r) in BITES]
stem = [rot(p) for p in STEM]
# the stem's far end is rounded: a quad plus a circle on its tip edge
tip_c = ((stem[2][0] + stem[3][0]) / 2, (stem[2][1] + stem[3][1]) / 2)
tip_r = math.dist(stem[2], stem[3]) / 2
stem_d = 'M%.2f %.2f L%.2f %.2f L%.2f %.2f A%.2f %.2f 0 0 0 %.2f %.2f Z' % (*stem[0], *stem[1], *stem[2], tip_r, tip_r, *stem[3])

allp = poly(BODY, rot) + stem + [(tip_c[0] - tip_r, tip_c[1] - tip_r)]
minx = min(p[0] for p in allp); maxx = max(p[0] for p in allp); miny = min(p[1] for p in allp); maxy = max(p[1] for p in allp)
side = max(maxx - minx, maxy - miny) * 1.04; cx = (minx + maxx) / 2; cy = (miny + maxy) / 2
vb = (cx - side / 2, cy - side / 2, side, side)

def svg(fill='currentColor', ident='m'):
    circles = ''.join('<circle cx="%.2f" cy="%.2f" r="%.2f"/>' % b for b in bites)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%.2f %.2f %.2f %.2f" fill="%s">'
            '<defs><mask id="%s-bite" maskUnits="userSpaceOnUse" x="%.2f" y="%.2f" width="%.2f" height="%.2f">'
            '<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="#fff"/><g fill="#000">%s</g></mask></defs>'
            '<g mask="url(#%s-bite)"><path d="%s"/><path d="%s"/></g></svg>') % (
                *vb, fill, ident, *vb, *vb, circles, ident, body_d, stem_d)

with open(os.path.join(OUT, 'mark.svg'), 'w') as fh: fh.write(svg())
if len(sys.argv) > 3:   # web copies: favicon in saffron, and an inline snippet for the pages
    with open(sys.argv[3], 'w') as fh: fh.write(svg('#f2a51c', 'fav'))
    snippet = svg('currentColor', 'mk').replace('<svg xmlns="http://www.w3.org/2000/svg" ', '<svg aria-hidden="true" ')
    with open(os.path.join(OUT, 'inline.txt'), 'w') as fh: fh.write(snippet)
print('viewBox', ['%.2f' % v for v in vb])

def raster(size, fg=255, bg=0, supersample=4):
    S = size * supersample; k = S / vb[2]
    T = lambda p: ((p[0] - vb[0]) * k, (p[1] - vb[1]) * k)
    im = Image.new('L', (S, S), bg); dr = ImageDraw.Draw(im)
    dr.polygon([T(p) for p in poly(BODY, rot)], fill=fg)
    dr.polygon([T(p) for p in stem], fill=fg)
    X, Y = T(tip_c); R = tip_r * k; dr.ellipse((X - R, Y - R, X + R, Y + R), fill=fg)
    for (x, y, r) in bites:
        X, Y = T((x, y)); R = r * k; dr.ellipse((X - R, Y - R, X + R, Y + R), fill=bg)
    return im.resize((size, size), Image.LANCZOS)

raster(2048).save(os.path.join(OUT, 'mark_2048.png'))
if len(sys.argv) > 2:   # preview: large on light and dark, then the real small sizes at 1:1 and blown up 8x
    big = raster(260); prev = Image.new('RGB', (1000, 560), (242, 167, 27))
    prev.paste((21, 16, 12), (0, 0, 500, 560))
    prev.paste((246, 234, 214), (20, 20), big); prev.paste((21, 16, 12), (520, 20), big)
    prev.paste((21, 16, 12), (0, 290, 1000, 560)); x = 20
    for s in (16, 22, 28, 40):
        sm = raster(s); prev.paste((242, 165, 28), (x, 300), sm)
        up = sm.resize((s * 5, s * 5), Image.NEAREST); prev.paste((242, 165, 28), (x, 330), up)
        x += s * 5 + 24
    prev.save(os.path.join(OUT, 'mark_preview.png'))
