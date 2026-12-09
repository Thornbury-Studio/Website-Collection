"""
The shipped pictures, from the rendered masters. Plain Python (numpy, OpenCV to read the
16-bit masters, Pillow to write WebP); no Blender.

    python export_webp.py                    every still, the turntable and the sway
    python export_webp.py stills             the opaque stills only
    python export_webp.py turn               the turntable only
    python export_webp.py sway               the landing page's sway frames only
    python export_webp.py stills --only hero,front

Reads   tools/raw/blender/<still>.png          16-bit masters written by render_site.py
        tools/raw/blender/turn/t_NNN.png        16-bit RGBA turntable masters
        tools/raw/blender/sway/s_NN.png         16-bit RGBA sway masters
Writes  img/still/{hero,edge,lens,front,four}.webp, img/still/front-s.webp (480 x 600)
        img/ripen/{ripe,unripe,stone,night}.webp
        img/turn/t_NNN.webp (1000 x 1400) and img/turn-s/t_NNN.webp (600 x 840), RGBA
        img/sway/s_NN.webp (660 x 1200), RGBA, and the same pixels without loss as
        tools/raw/sway/s_NN.png

Stills go out at quality 96, the turntable and the sway at 90 with alpha kept exactly, all
with the encoder's slowest method. A still whose paper border comes back more than two
steps off the page colour (the encoder's chroma rounding, at lower qualities) is written
again two points higher.
A file that would pass one megabyte is written again four points lower until it fits.
"""

import argparse
import io
import os
import sys

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import derive  # noqa: E402

RAW = os.path.normpath(os.path.join(HERE, "..", "raw", "blender"))
SITE = os.path.normpath(os.path.join(HERE, "..", "..", "img"))
LIMIT = 1024 * 1024
STILLS = {
    "hero": "still/hero.webp", "edge": "still/edge.webp", "lens": "still/lens.webp", "front": "still/front.webp",
    "four": "still/four.webp", "ripen_ripe": "ripen/ripe.webp", "ripen_unripe": "ripen/unripe.webp",
    "ripen_stone": "ripen/stone.webp", "ripen_night": "ripen/night.webp",
}
FRONT_SMALL = ("still/front-s.webp", 480, 600)
TURN_COUNT, TURN_SMALL = 81, (600, 840)
SWAY_COUNT = 35
SWAY_PLATES = os.path.normpath(os.path.join(HERE, "..", "raw", "sway"))


def read_master(path):
    """A 16-bit PNG as floats, row 0 at the bottom, RGB or RGBA."""
    px = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    if px is None:
        raise SystemExit(f"cannot read {path}")
    scale = 65535.0 if px.dtype == np.uint16 else 255.0
    px = px[..., [2, 1, 0] + ([3] if px.shape[2] == 4 else [])].astype(np.float64) / scale
    return px[::-1]


def eight_bit(px):
    """Eight bits a channel, top row first."""
    return np.clip(np.round(px[::-1] * 255.0), 0, 255).astype(np.uint8)


def write_webp(px, path, quality, exact=False):
    """WebP from eight bits; lower the quality only to stay under the limit. exact keeps
    the colour under fully transparent pixels as given."""
    data = eight_bit(px)
    image = Image.fromarray(data, "RGBA" if data.shape[2] == 4 else "RGB")
    while True:
        buffer = io.BytesIO()
        image.save(buffer, "WEBP", quality=quality, method=6, alpha_quality=100, exact=exact)
        if buffer.tell() <= LIMIT or quality <= 76:
            break
        quality -= 4
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as fh:
        fh.write(buffer.getvalue())
    return quality, buffer.tell()


def border(path):
    """Corner pixels and the worst departure from the paper colour in the outer 6 percent."""
    im = np.asarray(Image.open(path).convert("RGB")).astype(int)
    h, w = im.shape[:2]
    by, bx = int(round(h * 0.06)), int(round(w * 0.06))
    band = np.zeros((h, w), bool)
    band[:by] = band[-by:] = True
    band[:, :bx] = band[:, -bx:] = True
    worst = int(np.abs(im - np.round(derive.PAPER * 255)).max(axis=2)[band].max())
    corners = [tuple(int(v) for v in im[y, x]) for y, x in ((0, 0), (0, w - 1), (h - 1, 0), (h - 1, w - 1))]
    return corners, worst


def export_stills(only, quality):
    for name, target in STILLS.items():
        if only and name not in only and name.replace("ripen_", "") not in only:
            continue
        px = read_master(os.path.join(RAW, f"{name}.png"))[..., :3]
        jobs = [(px, target)]
        if name == "front":
            jobs.append((derive.area_resize(px, *FRONT_SMALL[1:]), FRONT_SMALL[0]))
        for pixels, rel in jobs:
            path = os.path.join(SITE, rel)
            ask = quality
            while True:
                used, size = write_webp(pixels, path, ask)
                corners, worst = border(path)
                if worst <= 2 or ask >= 100:
                    break
                ask += 2
            print(f"STILL {rel}: {pixels.shape[1]}x{pixels.shape[0]}, quality {used}, {size / 1024:.0f} KB, "
                  f"corners {corners}, worst in the outer 6% {worst}")


def export_turn(quality):
    totals = {"turn": 0, "turn-s": 0}
    largest = 0
    worst_edge = 0.0
    for i in range(TURN_COUNT):
        raw = read_master(os.path.join(RAW, "turn", f"t_{i:03d}.png"))
        px = derive.turn_grain(derive.clean_alpha(raw))
        small = derive.area_resize(px, *TURN_SMALL)
        for folder, pixels in (("turn", px), ("turn-s", small)):
            used, size = write_webp(pixels, os.path.join(SITE, folder, f"t_{i:03d}.webp"), quality)
            totals[folder] += size
            largest = max(largest, size)
            a = pixels[..., 3]
            h, w = a.shape
            worst_edge = max(worst_edge, float(a[:, : int(w * 0.05)].max()), float(a[:, -int(w * 0.05):].max()),
                             float(a[: int(h * 0.05)].max()), float(a[int(h * 0.95):].max()))
        if i % 10 == 0:
            print(f"TURN frame {i}: " + derive.turn_report(raw, px))
    for folder, total in totals.items():
        print(f"TURN {folder}: {TURN_COUNT} files, {total / 1e6:.2f} MB at quality {quality}")
    print(f"TURN largest file {largest / 1024:.0f} KB; alpha in the outer 5% of the frame on any side, over all "
          f"frames of both sizes, at most {worst_edge:.4f}")


def bleed(px):
    """Give every fully transparent pixel the colour of the nearest solid pixel of the
    phone, so that no encoder and no scaler can pull the phone's edge towards black."""
    solid = px[..., 3] > 0.5
    _, labels = cv2.distanceTransformWithLabels((~solid).astype(np.uint8), cv2.DIST_L2, 5,
                                                labelType=cv2.DIST_LABEL_PIXEL)
    index = np.zeros(int(labels.max()) + 1, dtype=np.int64)
    index[labels[solid]] = np.flatnonzero(solid)
    nearest = px[..., :3].reshape(-1, 3)[index[labels]]
    out = px.copy()
    out[..., :3] = np.where(px[..., 3:4] > 0.0, px[..., :3], nearest)
    return out


def export_sway(quality):
    """The sway frames: nothing but the phone. Alpha fainter than one step of eight bits
    goes to nothing, the grain is the turntable's, and the colour under the transparent
    part is the phone's own."""
    total = 0
    largest = 0
    outside = 0.0
    os.makedirs(SWAY_PLATES, exist_ok=True)
    for i in range(SWAY_COUNT):
        raw = read_master(os.path.join(RAW, "sway", f"s_{i:02d}.png"))
        px = raw.copy()
        px[..., 3] = np.where(px[..., 3] < 1.0 / 255.0, 0.0, px[..., 3])
        px = bleed(derive.turn_grain(px))
        used, size = write_webp(px, os.path.join(SITE, "sway", f"s_{i:02d}.webp"), quality, exact=True)
        Image.fromarray(eight_bit(px), "RGBA").save(os.path.join(SWAY_PLATES, f"s_{i:02d}.png"), optimize=True)
        total += size
        largest = max(largest, size)
        a = px[..., 3]
        far = cv2.distanceTransform((a < 0.5).astype(np.uint8), cv2.DIST_L2, 5) > 3.0
        outside = max(outside, float(a[far].max()))
        if i % 17 == 0:
            rows, cols = np.where((a > 0.5).any(axis=1))[0], np.where((a > 0.5).any(axis=0))[0]
            h = a.shape[0]
            print(f"SWAY frame {i}: phone x {cols.min()} to {cols.max()}, y {h - 1 - rows.max()} to {h - 1 - rows.min()} "
                  f"(pixels from the top left), quality {used}, {size / 1024:.0f} KB")
    print(f"SWAY sway: {SWAY_COUNT} files, {total / 1e6:.2f} MB at quality {quality}, largest {largest / 1024:.0f} KB; "
          f"alpha more than three pixels outside the phone, over all frames, at most {outside:.4f}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("what", nargs="*", default=["stills", "turn", "sway"])
    parser.add_argument("--only", default="")
    parser.add_argument("--still-quality", type=int, default=96)
    parser.add_argument("--turn-quality", type=int, default=90)
    args = parser.parse_args()
    only = [n.strip() for n in args.only.split(",") if n.strip()]
    if "stills" in args.what:
        export_stills(only, args.still_quality)
    if "turn" in args.what:
        export_turn(args.turn_quality)
    if "sway" in args.what:
        export_sway(args.turn_quality)


if __name__ == "__main__":
    main()
