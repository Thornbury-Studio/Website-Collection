"""Worst-case text contrast over the hero films.

usage: python -P tools/contrast.py <page> <desktop|mobile>     (after: node tools/shot.mjs contrast <page>.html <mode>)

For each text box recorded by shot.mjs, take the 95th-percentile luminance of the bare frame (film + scrim, text hidden)
inside the box and report the contrast of the text colour against it. WCAG floor: 4.5:1 (3:1 for large text, 24px+ or 18.66px+ bold).
"""
import json, os, re, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))

def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def lum(rgb):
    r, g, b = rgb[:3]
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)

page, mode = sys.argv[1], sys.argv[2]
data = json.load(open(os.path.join(HERE, 'raw', 'shots', f'{page}-contrast-{mode}.json'), encoding='utf-8'))
worst = {}
for s in data['samples']:
    im = Image.open(s['file']).convert('RGB'); d = s['dpr']
    for b in s['boxes']:
        box = (int(b['x'] * d), int(b['y'] * d), int((b['x'] + b['w']) * d), int((b['y'] + b['h']) * d))
        c = im.crop(box)
        px = sorted(lum(p) for p in (c.get_flattened_data() if hasattr(c, 'get_flattened_data') else c.getdata()))
        if not px: continue
        bg = px[int(len(px) * 0.95) - 1]
        fg = lum(tuple(int(v) for v in re.findall(r'\d+', b['color'])[:3]))
        ratio = (max(fg, bg) + 0.05) / (min(fg, bg) + 0.05)
        large = b['px'] >= 24 or (b['px'] >= 18.66 and int(b['wt']) >= 700)
        k = b['el']
        if k not in worst or ratio < worst[k][0]: worst[k] = (ratio, large)
fails = 0
for k, (r, large) in sorted(worst.items(), key=lambda kv: kv[1][0]):
    need = 3 if large else 4.5
    flag = 'ok ' if r >= need else 'LOW'
    fails += r < need
    print(f'{flag} {r:5.2f}:1  need {need}  {k}')
print(f'{page} {mode}: {len(worst)} text boxes, {fails} below floor, worst {min(v[0] for v in worst.values()):.2f}:1')
