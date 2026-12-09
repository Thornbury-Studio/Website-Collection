"""MANGO: bring a photo-finished phone picture back onto its Blender plate.

The Blender render is the truth for geometry (outline, lens, buttons, where the mark sits). A
finishing pass (see tools/LEDGER.md) re-photographs that plate; it holds the design but may move
the picture by a few pixels and never draws the mark. This script:
  1. registers the finished picture to the plate (ECC, affine) and reports how well it fits,
  2. returns the background to the exact paper colour away from the phone, so no image edge shows,
  3. puts the mark on from the plate's own mark matte (never from the generator),
  4. writes a lossless master and the WebP the site ships.

  python -I tools/finish.py <site-packages> <finished.png> <plate-name> <out.webp> [--mark etched|none] [--q 92]
                            [--plate <render.png>] [--as <master-name>] [--bg <master.png>] [--screen]
                            [--scene] [--asis] [--fadetop 0.06,0.5]

<plate-name> picks tools/raw/passes/<name>_nomark.png, _phonematte.png and _markmatte.png.
--plate registers against another render from the same camera (another finish of the same pose),
--as names the master, --bg takes paper and shadow from an earlier master so a set shares one background,
--screen puts the plate's lit screen back (the generator never supplies words or interface),
--scene keeps the whole picture (a block, a floor) and only fades its border to paper,
--asis skips the registration (a macro with nothing laid over it, where a warp would bend a circle),
--fadetop a,b fades the picture into paper upward, from full at height fraction b to paper at a.
"""
import sys

sys.path.append(sys.argv[1])
import os
import numpy as np
import cv2

PAPER = np.array([234, 241, 244], np.float32)  # BGR of #F4F1EA
HERE = os.path.dirname(os.path.abspath(__file__))


def register(fin, plate):
    """affine that maps the finished picture onto the plate; coarse to fine"""
    warp = np.eye(2, 3, dtype=np.float32)
    for scale in (0.125, 0.25, 0.5):
        a = cv2.resize(cv2.cvtColor(plate, cv2.COLOR_BGR2GRAY), None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        b = cv2.resize(cv2.cvtColor(fin, cv2.COLOR_BGR2GRAY), None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        w = warp.copy(); w[:, 2] *= scale
        crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-7)
        try:
            _, w = cv2.findTransformECC(a, b, w, cv2.MOTION_AFFINE, crit, None, 5)
        except cv2.error as err:
            print('  ECC stopped at scale', scale, '-', str(err).strip().splitlines()[-1]); break
        w[:, 2] /= scale; warp = w
    return warp


def fg_mask(img):
    """what is not paper: by colour distance from the picture's own border"""
    h, w = img.shape[:2]; b = max(4, int(min(h, w) * 0.03))
    ring = np.concatenate([img[:b].reshape(-1, 3), img[-b:].reshape(-1, 3), img[:, :b].reshape(-1, 3), img[:, -b:].reshape(-1, 3)])
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    bg = cv2.cvtColor(np.median(ring, 0).reshape(1, 1, 3).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)[0, 0]
    d = np.sqrt(((lab[..., 1:] - bg[1:]) ** 2).sum(-1) * 1.0 + ((lab[..., 0] - bg[0]) * 0.35) ** 2)
    return d, np.median(ring, 0)


def flatten(out):
    """a scene keeps the whole generated picture, and its light falls off toward one side. Measure the bare
    surface in a band just inside the border, fit a smooth (second-degree) field to it and divide that out,
    so the picture's edge meets the page's paper without a visible frame. Low order on purpose: no halos."""
    H, W = out.shape[:2]
    ys, xs = np.mgrid[8:H:16, 8:W:16]
    e = np.minimum.reduce([xs, W - 1 - xs, ys, H - 1 - ys]) / float(min(W, H))
    sel = (e > 0.02) & (e < 0.11)
    x, y = xs[sel] / float(W) - 0.5, ys[sel] / float(H) - 0.5
    A = np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], 1)
    v = cv2.blur(out, (31, 31))[ys[sel], xs[sel]]
    keep = (np.abs(v - np.median(v, 0)).max(1) < 16)        # not a block, not a shadow
    X, Y = np.meshgrid(np.arange(W) / float(W) - 0.5, np.arange(H) / float(H) - 0.5)
    for c in range(3):
        k = np.linalg.lstsq(A[keep], v[keep, c], rcond=None)[0]
        field = k[0] + k[1] * X + k[2] * Y + k[3] * X * X + k[4] * X * Y + k[5] * Y * Y
        out[..., c] *= PAPER[c] / np.clip(field, PAPER[c] - 24, PAPER[c] + 12)
    print('  flattened from %d border samples (%d set aside)' % (int(keep.sum()), int((~keep).sum())))
    return np.clip(out, 0, 255)


def etch(img, m):
    """the mark as a frosted patch in the glass: the local colour without its sharp reflections, a touch lighter,
    with a hairline of light on its upper-left edge and of shade on its lower-right"""
    f = img.astype(np.float32)
    base = cv2.GaussianBlur(f, (0, 0), 7)
    frost = base * 0.90 + 255 * 0.10
    m3 = m[..., None]
    out = f * (1 - m3 * 0.86) + frost * (m3 * 0.86)
    sh = 1.3
    up = cv2.warpAffine(m, np.float32([[1, 0, sh], [0, 1, sh]]), (m.shape[1], m.shape[0]))
    dn = cv2.warpAffine(m, np.float32([[1, 0, -sh], [0, 1, -sh]]), (m.shape[1], m.shape[0]))
    hi = np.clip(m - up, 0, 1)[..., None]; lo = np.clip(m - dn, 0, 1)[..., None]
    out = out + hi * 46 - lo * 38
    return np.clip(out, 0, 255)


def main():
    fin_path, name, out_path = sys.argv[2], sys.argv[3], sys.argv[4]
    mark_mode = 'etched'; q = 92; plate_path = None; save_as = name; bg_path = None; fade_top = None
    keep_screen = '--screen' in sys.argv
    for i, a in enumerate(sys.argv):
        if a == '--bg': bg_path = sys.argv[i + 1]           # a finished master whose paper and shadow this one shares
        if a == '--fadetop': fade_top = [float(v) for v in sys.argv[i + 1].split(',')]
        if a == '--mark': mark_mode = sys.argv[i + 1]
        if a == '--q': q = int(sys.argv[i + 1])
        if a == '--plate': plate_path = sys.argv[i + 1]     # another render from the same camera (another finish)
        if a == '--as': save_as = sys.argv[i + 1]
    P = os.path.join(HERE, 'raw', 'passes')
    plate = cv2.imread(plate_path or os.path.join(P, name + '_nomark.png'), cv2.IMREAD_COLOR)
    matte = cv2.imread(os.path.join(P, name + '_phonematte.png'), cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255
    mark = cv2.imread(os.path.join(P, name + '_markmatte.png'), cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255
    H, W = plate.shape[:2]
    fin = cv2.imread(fin_path, cv2.IMREAD_COLOR)
    fin = cv2.resize(fin, (W, H), interpolation=cv2.INTER_LANCZOS4 if fin.shape[1] < W else cv2.INTER_AREA)

    warp = np.eye(2, 3, dtype=np.float32) if '--asis' in sys.argv else register(fin, plate)
    reg = cv2.warpAffine(fin, warp, (W, H), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    sx, sy = float(np.hypot(warp[0, 0], warp[1, 0])), float(np.hypot(warp[0, 1], warp[1, 1]))
    print('  affine: scale %.4f x %.4f, shift %.1f, %.1f px' % (sx, sy, warp[0, 2], warp[1, 2]))

    # how well the finished phone sits on the plate's phone
    d, ring = fg_mask(reg)
    core = (matte > 0.5)
    mine = cv2.morphologyEx((d > 14).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)) > 0
    # shadows are not the phone: only compare inside a band around the plate's outline
    band = cv2.dilate(core.astype(np.uint8), np.ones((41, 41), np.uint8)) > 0
    inter = (mine & core).sum(); union = ((mine & band) | core).sum()
    print('  fit: IoU %.4f (inside a 20 px band of the plate outline); plate phone %.1f%% covered' % (inter / max(union, 1), 100.0 * inter / max(core.sum(), 1)))

    out = reg.astype(np.float32)
    # the background: match the border to paper, then fade to exact paper away from the phone
    gain = PAPER / np.maximum(ring.astype(np.float32), 1)
    gain = np.clip(gain, 0.92, 1.08)
    out = np.clip(out * gain, 0, 255)
    dist = cv2.distanceTransform((matte < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    reach = 0.16 * max(W, H)
    k = np.clip(dist / reach, 0, 1); k = (k * k * (3 - 2 * k))[..., None]
    if '--scene' in sys.argv:
        # a scene (block, floor) keeps everything but its border; nothing behind the phone may be lighter than
        # the page, or the picture shows on the page as a pale box
        out = flatten(out)
        off = np.clip((dist - 2) / 4, 0, 1)[..., None]
        out = out * (1 - off) + np.minimum(out, PAPER) * off
    else: out = out * (1 - k) + PAPER * k
    edge = np.minimum.reduce([np.arange(W)[None, :].repeat(H, 0), (W - 1 - np.arange(W))[None, :].repeat(H, 0), np.arange(H)[:, None].repeat(W, 1), (H - 1 - np.arange(H))[:, None].repeat(W, 1)]).astype(np.float32)
    # a scene's floor shadows run to its border, so it gets a wider, eased fade than a phone alone on paper
    e = np.clip(edge / ((0.10 if '--scene' in sys.argv else 0.05) * min(W, H)), 0, 1)[..., None]
    if '--scene' in sys.argv: e = e * e * (3 - 2 * e)
    out = out * e + PAPER * (1 - e)

    if keep_screen:
        # a lit screen is ours, not the generator's: every word and shape on it comes back from the plate.
        # The screen is the largest bright area inside the phone (the black bezel parts it from the frame).
        lum = cv2.cvtColor(plate, cv2.COLOR_BGR2GRAY)
        lit = ((lum > 70) & (matte > 0.5)).astype(np.uint8)
        n, lbl, st, _ = cv2.connectedComponentsWithStats(lit)
        if n > 1:
            scr = (lbl == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
            cs, _ = cv2.findContours(scr, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
            full = np.zeros_like(scr); cv2.drawContours(full, cs, -1, 1, -1)
            s3 = cv2.GaussianBlur(cv2.erode(full, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.0)[..., None]
            # keep a breath of the finished glass over it (its soft reflection), the plate carries the content
            out = out * (1 - s3) + (plate.astype(np.float32) * 0.9 + out * 0.1) * s3
            print('  screen kept from the plate: %.1f%% of the picture' % (100.0 * full.mean()))

    if bg_path:
        # several finishes of one phone share one background, so nothing outside the phone moves when the
        # page changes finish: take paper and shadow from the given master, with its own phone lifted out
        # A finishing pass draws the side buttons and the frame a few pixels proud of the plate outline, so each
        # finish keeps its own picture for 12 px beyond the outline and reaches the shared background by 26 px.
        bg = cv2.imread(bg_path, cv2.IMREAD_COLOR)
        hole = (dist < 30).astype(np.uint8)
        small = 0.5
        clean = cv2.inpaint(cv2.resize(bg, None, fx=small, fy=small, interpolation=cv2.INTER_AREA),
                            cv2.resize(hole, None, fx=small, fy=small, interpolation=cv2.INTER_NEAREST), 6, cv2.INPAINT_TELEA)
        clean = cv2.resize(clean, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)
        h3 = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 2.0)[..., None]
        bgc = bg.astype(np.float32) * (1 - h3) + clean * h3
        t = np.clip((dist - 12) / 14, 0, 1); a = (1 - t * t * (3 - 2 * t))[..., None]
        out = out * a + bgc * (1 - a)

    if fade_top:
        # a macro whose far end runs out of focus: let it leave upward into the paper over a long ramp
        ramp = np.clip((np.arange(H, dtype=np.float32) / H - fade_top[0]) / (fade_top[1] - fade_top[0]), 0, 1)
        ramp = (ramp * ramp * (3 - 2 * ramp))[:, None, None]
        out = out * ramp + PAPER * (1 - ramp)

    if mark_mode == 'etched' and mark.max() > 0.2:
        out = etch(out, mark)
        ys, xs = np.where(mark > 0.5); print('  mark composited at x %d-%d, y %d-%d' % (xs.min(), xs.max(), ys.min(), ys.max()))
    out8 = np.clip(out + 0.5, 0, 255).astype(np.uint8)
    master = os.path.join(HERE, 'raw', 'finished'); os.makedirs(master, exist_ok=True)
    cv2.imwrite(os.path.join(master, save_as + '.png'), out8)
    cv2.imwrite(out_path, out8, [cv2.IMWRITE_WEBP_QUALITY, q])
    print('  wrote', out_path, '%.0f KB' % (os.path.getsize(out_path) / 1024))


main()
