# The Mango mark: a diagonal mango with a toothed bite on its upper back and a slender leaf on a stem.
# One source of truth for the web SVG (img/mark.svg, favicon) and the raster the Blender back-plate uses.
# Usage: python mark.py <out_dir> [preview]
import math, sys, os
from PIL import Image, ImageDraw

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
os.makedirs(OUT, exist_ok=True)

ROT = -38.0                      # body tilt, degrees
PIV = (100.0, 100.0)
BODY = [(178, 92), [(176, 60), (150, 44), (110, 45)], [(70, 46), (40, 66), (27, 95)], [(23, 103), (19, 110), (20, 117)],
        [(28, 116), (35, 119), (41, 125)], [(60, 146), (86, 155), (114, 152)], [(152, 148), (180, 126), (178, 92)]]
BITES = [(90, 41.5, 13.5), (113, 42.5, 14.5)]          # two front teeth: a scalloped bite, never one clean scoop
STEM = [(155.0, 51.0), [(156.0, 45.0), (158.0, 41.0), (161.0, 37.0)]]
LEAF = [(160.0, 37.5), [(171, 20), (196, 9), (226, 12)], [(210, 25), (186, 38), (160.0, 37.5)]]

SQUASH = 0.84                    # mango, not egg: length about 1.45x width

def rot(p):
    a = math.radians(ROT); x, y = p[0] - PIV[0], (p[1] - PIV[1]) * SQUASH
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
stem_d = d_attr(STEM)  # open stroke
leaf_d = d_attr(LEAF)

# bounds and viewBox (square, padded)
allp = poly(BODY, rot) + poly(LEAF)
minx = min(p[0] for p in allp); maxx = max(p[0] for p in allp); miny = min(p[1] for p in allp); maxy = max(p[1] for p in allp)
side = max(maxx - minx, maxy - miny) * 1.06; cx = (minx + maxx) / 2; cy = (miny + maxy) / 2
vb = (cx - side / 2, cy - side / 2, side, side)

def svg(fill='currentColor', ident='m'):
    circles = ''.join('<circle cx="%.2f" cy="%.2f" r="%.2f"/>' % b for b in bites)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%.2f %.2f %.2f %.2f" fill="%s">'
            '<defs><mask id="%s-bite" maskUnits="userSpaceOnUse" x="%.2f" y="%.2f" width="%.2f" height="%.2f">'
            '<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="#fff"/><g fill="#000">%s</g></mask></defs>'
            '<path d="%s" mask="url(#%s-bite)"/>'
            '<path d="M%.2f %.2f C%.2f %.2f %.2f %.2f %.2f %.2f" fill="none" stroke="%s" stroke-width="4.2" stroke-linecap="round"/>'
            '<path d="%s"/></svg>') % (*vb, fill, ident, *vb, *vb, circles, body_d, ident,
                                        *STEM[0], *STEM[1][0], *STEM[1][1], *STEM[1][2], fill, leaf_d)

with open(os.path.join(OUT, 'mark.svg'), 'w') as fh: fh.write(svg())
if len(sys.argv) > 3:   # web copies: favicon in saffron, and an inline snippet for the pages
    with open(sys.argv[3], 'w') as fh: fh.write(svg('#f2a51c', 'fav'))
    print('INLINE', svg('currentColor', 'mk').replace('<svg xmlns=\"http://www.w3.org/2000/svg\" ', '<svg aria-hidden=\"true\" '))
print('viewBox', ['%.1f' % v for v in vb])

def raster(size, fg=255, bg=0, supersample=4):
    S = size * supersample; k = S / vb[2]
    T = lambda p: ((p[0] - vb[0]) * k, (p[1] - vb[1]) * k)
    im = Image.new('L', (S, S), bg); dr = ImageDraw.Draw(im)
    dr.polygon([T(p) for p in poly(BODY, rot)], fill=fg)
    for (x, y, r) in bites:
        X, Y = T((x, y)); R = r * k; dr.ellipse((X - R, Y - R, X + R, Y + R), fill=bg)
    sp = [T(p) for p in poly(STEM)]; dr.line(sp, fill=fg, width=int(4.2 * k));
    for e in (sp[0], sp[-1]):
        R = 2.1 * k; dr.ellipse((e[0] - R, e[1] - R, e[0] + R, e[1] + R), fill=fg)
    dr.polygon([T(p) for p in poly(LEAF)], fill=fg)
    return im.resize((size, size), Image.LANCZOS)

raster(2048).save(os.path.join(OUT, 'mark_2048.png'))
if len(sys.argv) > 2:
    a = raster(260); prev = Image.new('RGB', (560, 300), (242, 167, 27))
    prev.paste((21, 16, 12), (0, 0, 280, 300)); prev.paste((246, 234, 214), (10, 20), a)
    prev.paste((21, 16, 12), (290, 20), a)
    prev.save(os.path.join(OUT, 'mark_preview.png'))
