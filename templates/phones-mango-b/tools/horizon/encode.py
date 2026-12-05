# Encodes the painted horizon strips (tools/raw/horizon-*.png, written by make.mjs) for the page.
#   python tools/horizon/encode.py
from PIL import Image
for SH, name, q in ((1150, 'horizon', 90), (760, 'horizon-sm', 88)):
    Image.open(f'tools/raw/horizon-{SH}.png').convert('RGB').save(f'img/{name}.webp', 'WEBP', quality=q, method=6)
    print('wrote', f'img/{name}.webp')
