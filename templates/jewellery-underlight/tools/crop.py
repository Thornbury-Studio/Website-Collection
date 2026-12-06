"""Crop and size a photograph as it is: no grade, no retouch beyond the source.

usage: python crop.py SRC NAME fx,fy,fw,fh WIDTHS(comma) OUTDIR
       the box is given as shares of the source's width and height
"""
import sys, os
from PIL import Image

src, name, box, widths, outdir = sys.argv[1:6]
im = Image.open(src).convert("RGB")
W, H = im.size
fx, fy, fw, fh = (float(v) for v in box.split(","))
im = im.crop((round(fx * W), round(fy * H), round((fx + fw) * W), round((fy + fh) * H)))
os.makedirs(outdir, exist_ok=True)
for w in (int(v) for v in widths.split(",")):
    h = round(im.height * w / im.width)
    out = im.resize((w, h), Image.LANCZOS)
    out.save(os.path.join(outdir, f"{name}-{w}.webp"), quality=84, method=6)
    out.save(os.path.join(outdir, f"{name}-{w}.avif"), quality=62, speed=4)
    print(name, w, h)
