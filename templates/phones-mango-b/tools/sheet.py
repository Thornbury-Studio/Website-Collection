# Contact sheet: python tools/sheet.py <out.jpg> <cols> <cell_width> img1 img2 ...
import sys
from PIL import Image
out, cols, cw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
ims = [Image.open(p).convert('RGB') for p in sys.argv[4:]]
cells = [im.resize((cw, int(im.height * cw / im.width)), Image.LANCZOS) for im in ims]
ch = max(c.height for c in cells); rows = (len(cells) + cols - 1) // cols
sheet = Image.new('RGB', (cols * cw + (cols - 1) * 8, rows * ch + (rows - 1) * 8), (40, 40, 40))
for i, c in enumerate(cells):
    sheet.paste(c, ((i % cols) * (cw + 8), (i // cols) * (ch + 8)))
sheet.save(out, quality=88)
print(out, sheet.size)
