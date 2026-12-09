"""MANGO: the turntable on the Slim page, as photographs.

Blender renders the 81 turntable frames (img/turn/t_NNN.webp as export_webp.py ships them: RGBA, 1000x1400,
the phone with its floor shadow in the alpha) and, with `render_site.py -- --only turnmattes`, two mattes for
each (tools/raw/turn/phone_NNN.png, the phone alone, and mark_NNN.png). Those are the truth for the outline,
the shadow, the lens place and where the mark sits; the page's caliper reads the outline off the alpha, so
the alpha is never touched. This script changes only what is inside the phone, the same way tools/sway.py
does for the landing reveal (tools/LEDGER.md lists the generation jobs in between):

  backup <sp>                                keep the Cycles frames               -> raw/turn/cycles/t_NNN.webp
  plates <sp> <n> [<n> ...]                  key poses on paper at 1152x2048, no shadow, the mark painted
                                             out, ready for a finishing pass      -> raw/hf/turn-plate-NNN.jpg
  relit  <sp> <n> <base> <spot> [<spot>...]  a key pose's plate with the strip lights moved to where two
                                             films can meet: frame <base>'s picture on pose <n>'s outline,
                                             bands painted at <spot> of its width -> raw/hf/turn-plate-NNNb.jpg
  key    <sp> <n> <finished.png> [--outline] a finished key pose registered back onto its frame (by its
                                             outline alone for a relit pose); also the same picture cut on
                                             flat paper, an end frame for a film  -> raw/hf/turn-key-NNN.jpg
  film   <sp> <frames-dir> <first> <last> [--write]
                                             frames of a film that turns from pose <first> to pose <last>:
                                             each pose in between takes the film frame turned as far as it
                                             is, registered, cut and marked       -> raw/turn/film/t_NNN.png
  repool <sp>                                redraw the floor shadow under the finished frames (the
                                             picture inside the phone is untouched) -> raw/turn/film/t_NNN.png
  ship   <sp>                                the finished frames as the site loads them
                                                                                  -> img/turn, img/turn-s

<sp> is the site-packages path (the script runs under python -I). Pose n is turned -30 + 1.5 n degrees:
0 is the back square to the camera, 90 the button edge.
"""
import sys

sys.path.append(sys.argv[2])
import os
import glob
import shutil
import numpy as np
import cv2

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'raw')
TW = os.path.join(RAW, 'turn')
CY = os.path.join(TW, 'cycles')
IMG = os.path.join(HERE, '..', 'img')
PAPER = np.array([234, 241, 244], np.float32)      # BGR of #F4F1EA
N, FW, FH = 81, 1000, 1400
SW_, SH_ = 600, 840                                 # the small set
PW, PH = 1152, 2048                                 # the plate a finishing pass and a film both take (9:16)
K = PH / FH                                         # frame px -> plate px
OX = (PW - FW * K) / 2                              # the frame's middle sits in the plate; its sides fall outside
TO_PLATE = np.float32([[K, 0, OX], [0, K, 0]])
T0, STEP = -30.0, 1.5


def angle(i):
    return T0 + STEP * i


def frame(i):
    """the Cycles frame: straight colour, and the alpha the site ships (phone and floor shadow)"""
    im = cv2.imread(os.path.join(CY, 't_%03d.webp' % i), cv2.IMREAD_UNCHANGED).astype(np.float32)
    return im[..., :3], im[..., 3] / 255.0


def matte(kind, i):
    m = cv2.imread(os.path.join(TW, '%s_%03d.png' % (kind, i)), cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255.0
    return m if m.shape == (FH, FW) else cv2.resize(m, (FW, FH), interpolation=cv2.INTER_AREA)


def on_paper(i):
    """the phone alone on paper, no shadow"""
    bgr, _ = frame(i)
    p = matte('phone', i)[..., None]
    return bgr * p + PAPER * (1 - p)


def etch(img, m):
    """the mark as a frosted patch in the glass (the recipe of tools/finish.py at this size: the mark is a third
    as wide here as in a still, so its hairlines are a third as wide too, or it reads as a sticker with a drawn
    outline)"""
    f = img.astype(np.float32)
    base = cv2.GaussianBlur(f, (0, 0), 4.5)
    frost = base * 0.93 + 255 * 0.07
    m3 = m[..., None]
    out = f * (1 - m3 * 0.86) + frost * (m3 * 0.86)
    sh = 0.5
    up = cv2.warpAffine(m, np.float32([[1, 0, sh], [0, 1, sh]]), (m.shape[1], m.shape[0]))
    dn = cv2.warpAffine(m, np.float32([[1, 0, -sh], [0, 1, -sh]]), (m.shape[1], m.shape[0]))
    out = out + np.clip(m - up, 0, 1)[..., None] * 46 - np.clip(m - dn, 0, 1)[..., None] * 38
    return np.clip(out, 0, 255)


def ecc(moving, fixed, scales=(0.25, 0.5, 1.0), init=None):
    """affine that maps `moving` onto `fixed` (grey, same size); returns (warp, score)"""
    warp = np.eye(2, 3, dtype=np.float32) if init is None else init.copy()
    cc = 0.0
    for s in scales:
        a = cv2.resize(fixed, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        b = cv2.resize(moving, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        w = warp.copy(); w[:, 2] *= s
        try:
            cc, w = cv2.findTransformECC(a, b, w, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), None, 5)
        except cv2.error:
            break
        w[:, 2] /= s; warp = w
    return warp, float(cc)


def grey(bgr):
    return cv2.cvtColor(np.clip(bgr, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)


def to_plate(pic, flags=cv2.INTER_LINEAR):
    return cv2.warpAffine(pic, TO_PLATE, (PW, PH), flags=flags, borderMode=cv2.BORDER_CONSTANT, borderValue=PAPER.tolist())


# ------------------------------------------------------------------------------------------ backup
def backup():
    os.makedirs(CY, exist_ok=True)
    kept = 0
    for i in range(N):
        dst = os.path.join(CY, 't_%03d.webp' % i)
        if not os.path.exists(dst):
            shutil.copyfile(os.path.join(IMG, 'turn', 't_%03d.webp' % i), dst); kept += 1
    print('kept', kept, 'Cycles frames in', CY, '(those already there were left alone)')


# ------------------------------------------------------------------------------------------ plates
def plates(ns):
    os.makedirs(os.path.join(RAW, 'hf'), exist_ok=True)
    for i in ns:
        flat = np.clip(on_paper(i), 0, 255).astype(np.uint8)
        m = matte('mark', i)
        if m.max() > 0.2:
            hole = cv2.dilate((m > 0.08).astype(np.uint8) * 255, np.ones((11, 11), np.uint8))
            clean = cv2.inpaint(flat, hole, 7, cv2.INPAINT_TELEA)
            soft = (cv2.GaussianBlur(hole, (0, 0), 2.5) / 255.0)[..., None]
            flat = (flat * (1 - soft) + cv2.GaussianBlur(clean, (0, 0), 5) * soft).astype(np.uint8)
        big = to_plate(flat, cv2.INTER_LANCZOS4)
        p = os.path.join(RAW, 'hf', 'turn-plate-%03d.jpg' % i)
        cv2.imwrite(p, big, [cv2.IMWRITE_JPEG_QUALITY, 95]); print('wrote', p, '(%.1f degrees)' % angle(i))


# ------------------------------------------------------------------------------------------ relit
def relit(i, base, spots):
    """A key pose's plate with the strip lights where the films need them. Blender's own strips cross the
    glass every three or four frames; a film that joins two key poses can only slide a band one way, so the
    poses the films meet at carry a band leaving at one edge and the next arriving at the other. The picture
    is a neighbouring frame's (`base`, whose band is at the leaving edge), fitted to this pose's outline, with
    a band painted in at each of `spots` (fractions of the body's width)."""
    flat = np.clip(on_paper(base), 0, 255).astype(np.uint8)
    m = matte('mark', base)
    if m.max() > 0.2:
        hole = cv2.dilate((m > 0.08).astype(np.uint8) * 255, np.ones((11, 11), np.uint8))
        clean = cv2.inpaint(flat, hole, 7, cv2.INPAINT_TELEA)
        soft = (cv2.GaussianBlur(hole, (0, 0), 2.5) / 255.0)[..., None]
        flat = (flat * (1 - soft) + cv2.GaussianBlur(clean, (0, 0), 5) * soft).astype(np.uint8)
    pb, pi = matte('phone', base), matte('phone', i)
    bx0, bx1, by0, by1 = box(pb > 0.5); x0, x1, y0, y1 = box(pi > 0.5)
    kx, ky = (x1 - x0) / float(bx1 - bx0), (y1 - y0) / float(by1 - by0)
    A = np.float32([[kx, 0, x0 - kx * bx0], [0, ky, y0 - ky * by0]])
    pic = cv2.warpAffine(flat, A, (FW, FH), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=PAPER.tolist()).astype(np.float32)
    pic = pic * pi[..., None] + PAPER * (1 - pi[..., None])
    glass = cv2.erode((pi > 0.5).astype(np.uint8), np.ones((11, 11), np.uint8)).astype(np.float32)
    glass = cv2.GaussianBlur(glass, (0, 0), 1.5)
    band = np.zeros((FH, FW), np.float32)
    xs = np.arange(FW, dtype=np.float32)
    for y in range(y0, y1 + 1):
        row = np.where(pi[y] > 0.5)[0]
        if len(row) < 8: continue
        a, w = float(row[0]), float(row[-1] - row[0])
        for s in spots:
            d = np.abs(xs - (a + s * w)) / (0.075 * w)
            band[y] = np.maximum(band[y], np.clip((1.0 - d) / 0.22, 0, 1))
    band = cv2.GaussianBlur(band, (0, 0), 1.2) * glass * 0.62
    pic = pic + (np.float32([232, 244, 255]) - pic) * band[..., None]
    p = os.path.join(RAW, 'hf', 'turn-plate-%03db.jpg' % i)
    cv2.imwrite(p, to_plate(np.clip(pic, 0, 255).astype(np.uint8), cv2.INTER_LANCZOS4), [cv2.IMWRITE_JPEG_QUALITY, 95])
    print('wrote', p, '(pose %d, the picture of frame %d, bands painted at %s)' % (i, base, ' '.join('%.2f' % s for s in spots)))


# --------------------------------------------------------------------------------------------- key
_REF = {}


def ref_plate(i):
    """pose i on paper at plate size, grey: what a finished or filmed picture is registered against"""
    if i not in _REF:
        _REF[i] = grey(to_plate(np.clip(on_paper(i), 0, 255).astype(np.uint8)))
    return _REF[i]


def as_plate(pic):
    return cv2.resize(pic, (PW, PH), interpolation=cv2.INTER_AREA if pic.shape[0] > PH else cv2.INTER_LANCZOS4)


def to_frame(big, warp):
    """a picture at plate size, registered by `warp` -> frame space (at twice the size, then averaged down)"""
    H2 = np.float64([[0.5, 0, 0], [0, 0.5, 0], [0, 0, 1]])
    A = np.vstack([warp, [0, 0, 1]]).astype(np.float64) @ np.vstack([TO_PLATE, [0, 0, 1]]).astype(np.float64) @ H2
    out = cv2.warpAffine(big, A[:2].astype(np.float32), (FW * 2, FH * 2), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    return cv2.resize(out, (FW, FH), interpolation=cv2.INTER_AREA).astype(np.float32)


def scales_of(w):
    return float(np.hypot(w[0, 0], w[1, 0])), float(np.hypot(w[0, 1], w[1, 1]))


POOL = (0.5, 0.30)      # the floor shadow: how dark the line where the foot stands is, and the soft pool around it


def pool(a, p):
    """Blender's floor shadow is a hard dark line a few millimetres under a phone that stands on nothing, as
    wide at 90 degrees as at 0; two render critics read it as hovering, and as a blob far wider than an
    edge-on foot. So the shadow is drawn from the phone's own foot instead: a tight dark line along the flat
    of its bottom edge, where it stands, and a soft pool only a little wider than that, leaning away from
    the light. Above the phone's foot the alpha is left exactly as it was (the page's caliper reads the
    body's edges there, between 30 and 80 percent of the height)."""
    body = p > 0.5
    foot = int(np.where(body.any(1))[0].max())
    cols = np.where(body[foot - 110:foot + 1].any(0))[0]
    x0, x1 = int(cols.min()), int(cols.max()); w = x1 - x0 + 1
    # the bottom edge is straight between its rounded corners: fit it over the middle half of the foot
    xs = np.arange(int(x0 + 0.25 * w), int(x1 - 0.25 * w) + 1)
    yb = np.array([np.where(body[:, x])[0].max() for x in xs], np.float32)
    m, b = np.polyfit(xs, yb, 1) if len(xs) > 2 else (0.0, float(foot))
    at = lambda x, dy: (int(round(x)), int(round(m * x + b + dy)))

    def stroke(xa, xb, dy, thick, sx, sy):
        s = np.zeros((FH, FW), np.float32)
        cv2.line(s, at(xa, dy), at(xb, dy), 1.0, thick, cv2.LINE_AA)
        s = cv2.GaussianBlur(s, (0, 0), sigmaX=sx, sigmaY=sy)
        return s / max(float(s.max()), 1e-6)

    r = 0.15 * w                                             # the corner radius, where the foot leaves the floor
    line = stroke(x0 + r, x1 - r, 3, 4, 2.5 + 0.012 * w, 2.2)
    soft = stroke(x0 + r * 0.5 + 0.03 * w, x1 - r * 0.5 + 0.07 * w + 4, 9, 8, 9 + 0.06 * w, 7.0)
    sh = np.clip(line * POOL[0] + soft * POOL[1], 0, 0.8)
    # from here down the alpha is the phone and this shadow; a steeply turned foot's far corner stands well
    # above its near one, so the band is tall, but it never reaches the caliper's rows
    lip = max(foot - 150, int(FH * 0.81))
    out = a.copy()
    out[lip:] = np.clip(p[lip:] + (1 - p[lip:]) * sh[lip:], 0, 1)
    return out


def repool():
    """put the floor shadow above under frames that were cut with an older one: the picture inside the
    phone is kept, only the shadow's share of the alpha changes"""
    done = 0
    for i in range(N):
        src = os.path.join(TW, 'film', 't_%03d.png' % i)
        if not os.path.exists(src): continue
        f = cv2.imread(src, cv2.IMREAD_UNCHANGED).astype(np.float32)
        old = f[..., 3] / 255.0
        _, a = frame(i)
        p = matte('phone', i)
        new = pool(a, p)
        # colour is stored as the phone's share of what is there: phone * p / alpha
        f[..., :3] = np.clip(f[..., :3] * (old / np.maximum(new, 1e-3))[..., None], 0, 255)
        f[..., :3][new < 1e-3] = 0
        f[..., 3] = new * 255
        cv2.imwrite(src, f.astype(np.uint8)); done += 1
    print('new floor shadow under', done, 'frames')


def cut(bgr, i):
    """frame-space picture -> the shipped frame: the photograph inside the phone; the Cycles alpha of the body
    exactly as it was, so the page's caliper measures what it always measured; the floor shadow as a soft pool"""
    _, a = frame(i)
    p = matte('phone', i)
    a = pool(a, p)
    m = matte('mark', i)
    out = etch(bgr, m) if m.max() > 0.2 else bgr
    # un-mix the paper from partly covered edge pixels, so the edge carries the phone's colour and not a pale rim
    p3 = np.clip(p, 0.35, 1)[..., None]
    un = np.clip((out - PAPER * (1 - p3)) / p3, 0, 255)
    # the frame is the phone over its shadow: straight colour is the phone's share of what is there
    share = np.clip(p / np.maximum(a, 1e-3), 0, 1)[..., None]
    return np.dstack([un * share, a * 255]).astype(np.uint8)


def key(i, path, outline=False):
    big = as_plate(cv2.imread(path, cv2.IMREAD_COLOR))
    if outline:
        # a relit pose has its light where the Blender frame does not: fit the outlines, not the pictures
        soft = lambda m: cv2.GaussianBlur(m.astype(np.float32) * 255, (0, 0), 4).astype(np.uint8)
        warp, cc = ecc(soft(silhouette(big)), soft(hull(to_plate(matte('phone', i)) > 0.5)), scales=(0.125, 0.25, 0.5))
    else:
        warp, cc = ecc(grey(big), ref_plate(i), scales=(0.125, 0.25, 0.5))
    sx, sy = scales_of(warp)
    print('  key %03d: affine %.4f x %.4f, shift %.1f, %.1f plate px, ecc %.4f' % (i, sx, sy, warp[0, 2], warp[1, 2], cc))
    os.makedirs(os.path.join(TW, 'film'), exist_ok=True)
    cv2.imwrite(os.path.join(TW, 'key_%03d.png' % i), cut(to_frame(big, warp), i))
    # the same picture at plate size on flat paper, registered and cut but with no mark: an end frame for a film
    reg = cv2.warpAffine(big, warp, (PW, PH), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    A = np.clip(to_plate(matte('phone', i), cv2.INTER_CUBIC), 0, 1)[..., None]
    flat = np.clip(reg * A + PAPER * (1 - A), 0, 255).astype(np.uint8)
    p = os.path.join(RAW, 'hf', 'turn-key-%03d.jpg' % i); cv2.imwrite(p, flat, [cv2.IMWRITE_JPEG_QUALITY, 96]); print('wrote', p)


# -------------------------------------------------------------------------------------------- film
def silhouette(big):
    """what is the phone in a picture on paper: strongly coloured or very dark (a soft shadow or a grey halo is
    neither), closed to its convex hull. The hull matters: a strip light mirrored at the edge of the glass is
    as pale as the paper, and without it the outline loses that side and the fit goes with it."""
    lab = cv2.cvtColor(big, cv2.COLOR_BGR2LAB).astype(np.float32)
    b = 10; ring = np.concatenate([lab[:b].reshape(-1, 3), lab[-b:].reshape(-1, 3), lab[:, :b].reshape(-1, 3), lab[:, -b:].reshape(-1, 3)])
    bg = np.median(ring, 0)
    m = ((np.hypot(lab[..., 1] - bg[1], lab[..., 2] - bg[2]) > 8) | (lab[..., 0] < bg[0] - 45)).astype(np.uint8)
    return hull(m)


def hull(m):
    n, lbl, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8))
    full = np.zeros(m.shape, np.uint8)
    if n < 2: return full
    big_one = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    x, y, w, h = (st[big_one, k] for k in (cv2.CC_STAT_LEFT, cv2.CC_STAT_TOP, cv2.CC_STAT_WIDTH, cv2.CC_STAT_HEIGHT))
    pad = int(0.25 * w) + 8                # specks elsewhere on the paper are not the phone; a cut-off edge is
    keep = [k for k in range(1, n) if st[k, cv2.CC_STAT_AREA] >= 40 and st[k, cv2.CC_STAT_LEFT] + st[k, cv2.CC_STAT_WIDTH] > x - pad
            and st[k, cv2.CC_STAT_LEFT] < x + w + pad and st[k, cv2.CC_STAT_TOP] >= y - 8 and st[k, cv2.CC_STAT_TOP] + st[k, cv2.CC_STAT_HEIGHT] <= y + h + 8]
    pts = cv2.findNonZero(np.isin(lbl, keep).astype(np.uint8))
    cv2.fillConvexPoly(full, cv2.convexHull(pts), 1)
    return full


def box(m):
    ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]
    return (xs[0], xs[-1], ys[0], ys[-1]) if len(xs) and len(ys) else (0, 1, 0, 1)


def width_at(m):
    """the outline's width through its middle (clear of the lens ring) over its height: the turn shows as this"""
    x0, x1, y0, y1 = box(m)
    rows = m[y0 + int((y1 - y0) * 0.40): y0 + int((y1 - y0) * 0.80)]
    return float(rows.sum(1).mean()) / max(1.0, float(y1 - y0))


def film(folder, first, last, write):
    files = sorted(glob.glob(os.path.join(folder, '*.png')) + glob.glob(os.path.join(folder, '*.jpg')))
    poses = list(range(first, last + 1))
    print(len(files), 'film frames for poses', first, 'to', last, '(%.1f to %.1f degrees)' % (angle(first), angle(last)))
    bigs = [as_plate(cv2.imread(f, cv2.IMREAD_COLOR)) for f in files]
    sils = [silhouette(b) for b in bigs]
    refs = {i: hull(to_plate(matte('phone', i)) > 0.5) for i in poses}
    rr = np.array([width_at(refs[i]) for i in poses]); fr = np.array([width_at(m) for m in sils])
    ang = np.array([angle(i) for i in poses])
    print('pose width/height first, last: %.4f %.4f; film first, last: %.4f %.4f' % (rr[0], rr[-1], fr[0], fr[-1]))
    span = fr[-1] - fr[0]
    if abs(span) < 1e-4: print('the film does not turn'); return
    # The film starts on the first pose and ends on the last: put both on one 0..1 scale (which cancels any
    # constant difference in how the two outlines are found), read each film frame's turn off the poses'
    # own width-to-angle table, then fit one smooth turn through time. Near square-on the width hardly
    # changes with the angle, so those readings count for little and the fit carries the turn through.
    fu = (fr - fr[0]) / span; ru = (rr - rr[0]) / (rr[-1] - rr[0])
    order = np.argsort(ru)
    est = np.interp(np.clip(fu, ru.min(), ru.max()), ru[order], ang[order])
    slope = np.abs(np.gradient(ru, ang)); wt = np.interp(est, ang, slope / slope.max()) + 0.03
    t = np.linspace(0.0, 1.0, len(files))
    tt = np.concatenate([t, [0.0] * 8, [1.0] * 8]); ee = np.concatenate([est, [ang[0]] * 8, [ang[-1]] * 8]); ww = np.concatenate([wt, [3.0] * 8, [3.0] * 8])
    fit = np.polyval(np.polyfit(tt, ee, 3, w=ww), t)
    fit = np.maximum.accumulate(fit) if ang[-1] > ang[0] else np.minimum.accumulate(fit)
    print('film turn, read off the outline (every 10th frame):', ' '.join('%.1f' % v for v in est[::10]))
    print('film turn, fitted                (every 10th frame):', ' '.join('%.1f' % v for v in fit[::10]))
    print('largest difference between the two where the outline tells: %.2f degrees' % float(np.abs(est - fit)[wt > 0.5].max()))
    pick = [int(np.argmin(np.abs(fit - a))) for a in ang]
    print('film frame for each pose:', pick)
    if not write: return
    os.makedirs(os.path.join(TW, 'film'), exist_ok=True)
    scores = []
    soft = lambda m: cv2.GaussianBlur(m.astype(np.float32) * 255, (0, 0), 4).astype(np.uint8)
    for n, i in enumerate(poses):
        j = pick[n]
        # Start from the two outlines' boxes, then settle it on the outlines themselves. Not on the pictures:
        # the film's strip lights are not where Blender's are, and a fit by picture follows the light (it
        # shrank some frames by 15 percent to line one band up with another).
        fx0, fx1, fy0, fy1 = box(sils[j]); rx0, rx1, ry0, ry1 = box(refs[i])
        ky = (fy1 - fy0) / max(1.0, float(ry1 - ry0)); kx = (fx1 - fx0) / max(1.0, float(rx1 - rx0))
        init = np.float32([[kx, 0, (fx0 + fx1) / 2 - kx * (rx0 + rx1) / 2], [0, ky, (fy0 + fy1) / 2 - ky * (ry0 + ry1) / 2]])
        w, cc = ecc(soft(sils[j]), soft(refs[i]), scales=(0.125, 0.25, 0.5), init=init)
        sx, sy = scales_of(w)
        if not (0.85 < sx < 1.18 and 0.90 < sy < 1.08) or cc < 0.9:     # the boxes' fit stands
            w, note = init, ' (box fit kept)'
            sx, sy = scales_of(w)
        else: note = ''
        print('  pose %03d (%5.1f) <- film %03d: affine %.4f x %.4f, shift %.1f, %.1f, ecc %.4f%s' % (i, angle(i), j, sx, sy, w[0, 2], w[1, 2], cc, note))
        scores.append(cc)
        cv2.imwrite(os.path.join(TW, 'film', 't_%03d.png' % i), cut(to_frame(bigs[j], w), i))
    print('wrote poses', first, 'to', last, 'to', os.path.join(TW, 'film'), '; ecc min %.4f mean %.4f' % (min(scores), sum(scores) / len(scores)))


# -------------------------------------------------------------------------------------------- ship
def ship(q):
    done = 0
    for i in range(N):
        src = os.path.join(TW, 'film', 't_%03d.png' % i)
        if not os.path.exists(src): print('  pose %03d has no finished frame; the Cycles frame stays' % i); continue
        rgba = cv2.imread(src, cv2.IMREAD_UNCHANGED)
        cv2.imwrite(os.path.join(IMG, 'turn', 't_%03d.webp' % i), rgba, [cv2.IMWRITE_WEBP_QUALITY, q])
        # the small set: average colour by coverage, so no dark fringe comes off the transparent pixels
        f = rgba.astype(np.float32); a = f[..., 3:4] / 255.0
        pm = cv2.resize(f[..., :3] * a, (SW_, SH_), interpolation=cv2.INTER_AREA)
        sa = cv2.resize(a, (SW_, SH_), interpolation=cv2.INTER_AREA)[..., None]
        small = np.dstack([np.clip(pm / np.maximum(sa, 1e-3), 0, 255), sa * 255]).astype(np.uint8)
        cv2.imwrite(os.path.join(IMG, 'turn-s', 't_%03d.webp' % i), small, [cv2.IMWRITE_WEBP_QUALITY, q])
        done += 1
    size = lambda d: sum(os.path.getsize(f) for f in glob.glob(os.path.join(IMG, d, '*.webp'))) / 1e6
    print('shipped', done, 'of', N, 'frames; img/turn %.2f MB, img/turn-s %.2f MB' % (size('turn'), size('turn-s')))


def main():
    cmd = sys.argv[1]
    if cmd == 'backup': backup()
    elif cmd == 'plates': plates([int(x) for x in sys.argv[3:]])
    elif cmd == 'relit': relit(int(sys.argv[3]), int(sys.argv[4]), [float(x) for x in sys.argv[5:]])
    elif cmd == 'key': key(int(sys.argv[3]), sys.argv[4], '--outline' in sys.argv)
    elif cmd == 'film': film(sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), '--write' in sys.argv)
    elif cmd == 'repool': repool()
    elif cmd == 'ship': ship(90)
    else: print(__doc__)


main()
