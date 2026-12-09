"""MANGO: the photographs the landing reveal settles into.

Blender renders 35 frames of the phone's resting sway (tools/raw/sway/s_NN.png, RGBA, 660x1200, with
mark_NN.png mattes). They are the truth for outline, lens place and where the mark sits. This script
turns them into photographs in three steps (see tools/LEDGER.md for the generation jobs in between):

  plates  <sp> <n> [<n> ...]                 key poses on paper at 1152x2048, the mark painted out,
                                             ready for a finishing pass          -> raw/hf/sway-plate-NN.jpg
  key     <sp> <n> <finished.png>            a finished key pose registered back onto its frame, cut with
                                             the frame's own alpha, mark put on  -> raw/sway/fin_NN.png
  film    <sp> <frames-dir> [--write]        frames of a film that turns between two finished key poses:
                                             each of the 35 poses takes the film frame that fits it best,
                                             registered, cut and marked          -> img/sway/s_NN.webp

<sp> is the site-packages path (the script runs under python -I).
"""
import sys

sys.path.append(sys.argv[2])
import os
import glob
import numpy as np
import cv2

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'raw')
SW = os.path.join(RAW, 'sway')
OUT = os.path.join(HERE, '..', 'img', 'sway')
PAPER = np.array([234, 241, 244], np.float32)      # BGR of #F4F1EA
N, FW, FH = 35, 660, 1200
PW, PH = 1152, 2048                                 # the plate a finishing pass and a film both take (9:16)
K = PH / FH                                         # frame px -> plate px
OX = (PW - FW * K) / 2                              # the frame sits centred in the plate
TO_PLATE = np.float32([[K, 0, OX], [0, K, 0]])


def frame(i):
    im = cv2.imread(os.path.join(SW, 's_%02d.png' % i), cv2.IMREAD_UNCHANGED).astype(np.float32)
    return im[..., :3], im[..., 3] / 255.0


def mark(i):
    return cv2.imread(os.path.join(SW, 'mark_%02d.png' % i), cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255.0


def on_paper(bgr, a):
    return bgr * a[..., None] + PAPER * (1 - a[..., None])


def etch(img, m):
    """the mark as a frosted patch in the glass (the recipe of tools/finish.py at this size: the mark is a third
    as wide here as in a still, so its hairlines are a third as wide too; at the stills' width the render
    critic read it as a sticker with a drawn outline)"""
    f = img.astype(np.float32)
    base = cv2.GaussianBlur(f, (0, 0), 4)
    frost = base * 0.93 + 255 * 0.07
    m3 = m[..., None]
    out = f * (1 - m3 * 0.86) + frost * (m3 * 0.86)
    sh = 0.45
    up = cv2.warpAffine(m, np.float32([[1, 0, sh], [0, 1, sh]]), (m.shape[1], m.shape[0]))
    dn = cv2.warpAffine(m, np.float32([[1, 0, -sh], [0, 1, -sh]]), (m.shape[1], m.shape[0]))
    out = out + np.clip(m - up, 0, 1)[..., None] * 46 - np.clip(m - dn, 0, 1)[..., None] * 38
    return np.clip(out, 0, 255)


def ecc(moving, fixed, scales=(0.25, 0.5, 1.0), init=None):
    """affine that maps `moving` onto `fixed` (both grey float or uint8, same size); returns (warp, score)"""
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


# ------------------------------------------------------------------------------------------ plates
def plates(ns):
    os.makedirs(os.path.join(RAW, 'hf'), exist_ok=True)
    for i in ns:
        bgr, a = frame(i)
        m = mark(i)
        hole = cv2.dilate((m > 0.08).astype(np.uint8) * 255, np.ones((9, 9), np.uint8))
        flat = np.clip(on_paper(bgr, a), 0, 255).astype(np.uint8)
        clean = cv2.inpaint(flat, hole, 6, cv2.INPAINT_TELEA)
        soft = (cv2.GaussianBlur(hole, (0, 0), 2) / 255.0)[..., None]
        clean = (clean * (1 - soft) + cv2.GaussianBlur(clean, (0, 0), 4) * soft).astype(np.uint8)
        big = cv2.warpAffine(clean, TO_PLATE, (PW, PH), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_CONSTANT, borderValue=PAPER.tolist())
        p = os.path.join(RAW, 'hf', 'sway-plate-%02d.jpg' % i)
        cv2.imwrite(p, big, [cv2.IMWRITE_JPEG_QUALITY, 95]); print('wrote', p, big.shape[1], 'x', big.shape[0])


# --------------------------------------------------------------------------------------------- key
_REF = {}


def ref_plate(i):
    """frame i on paper at plate size, grey: what a finished or filmed picture is registered against"""
    if i not in _REF:
        bgr, a = frame(i)
        _REF[i] = grey(cv2.warpAffine(np.clip(on_paper(bgr, a), 0, 255).astype(np.uint8), TO_PLATE, (PW, PH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=PAPER.tolist()))
    return _REF[i]


def as_plate(pic):
    return cv2.resize(pic, (PW, PH), interpolation=cv2.INTER_AREA if pic.shape[0] > PH else cv2.INTER_LANCZOS4)


def to_frame(big, i, label='', init=None, scales=(0.125, 0.25, 0.5), warp=None):
    """a finished or filmed picture at plate size -> frame space, registered on frame i; returns (bgr, score, warp)"""
    cc = 0.0
    if warp is None: warp, cc = ecc(grey(big), ref_plate(i), scales=scales, init=init)
    # frame px (at twice the size, then averaged down) -> plate px -> picture px; dst(x) = src(M x)
    H2 = np.float64([[0.5, 0, 0], [0, 0.5, 0], [0, 0, 1]])
    A = np.vstack([warp, [0, 0, 1]]).astype(np.float64) @ np.vstack([TO_PLATE, [0, 0, 1]]).astype(np.float64) @ H2
    out = cv2.warpAffine(big, A[:2].astype(np.float32), (FW * 2, FH * 2), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    out = cv2.resize(out, (FW, FH), interpolation=cv2.INTER_AREA)
    if label:
        sx, sy = float(np.hypot(warp[0, 0], warp[1, 0])), float(np.hypot(warp[0, 1], warp[1, 1]))
        print('  %s: affine %.4f x %.4f, shift %.1f, %.1f plate px, ecc %.4f' % (label, sx, sy, warp[0, 2], warp[1, 2], cc))
    return out.astype(np.float32), cc, warp


def silhouette(big):
    """what is the phone in a picture on paper: strongly coloured or very dark (a soft shadow is neither)"""
    lab = cv2.cvtColor(big, cv2.COLOR_BGR2LAB).astype(np.float32)
    b = 10; ring = np.concatenate([lab[:b].reshape(-1, 3), lab[-b:].reshape(-1, 3), lab[:, :b].reshape(-1, 3), lab[:, -b:].reshape(-1, 3)])
    bg = np.median(ring, 0)
    m = ((np.hypot(lab[..., 1] - bg[1], lab[..., 2] - bg[2]) > 9) | (lab[..., 0] < bg[0] - 60)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lbl, st, _ = cv2.connectedComponentsWithStats(m)
    if n > 1: m = (lbl == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    full = np.zeros_like(m); cv2.drawContours(full, cs, -1, 1, -1)
    return full


def box(m):
    ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]
    return (xs[0], xs[-1], ys[0], ys[-1]) if len(xs) and len(ys) else (0, 1, 0, 1)


def cut(bgr, i, with_mark=True):
    """frame-space picture -> RGBA with the Blender frame's own alpha, the paper taken out of the edge, the mark on"""
    _, a = frame(i)
    out = etch(bgr, mark(i)) if with_mark else bgr
    # un-mix the paper from partly covered edge pixels so the edge carries the phone's colour, not a pale rim
    a3 = np.clip(a, 0.35, 1)[..., None]
    un = np.clip((out - PAPER * (1 - a3)) / a3, 0, 255)
    return np.dstack([un, a * 255]).astype(np.uint8)


def key(i, path):
    big = as_plate(cv2.imread(path, cv2.IMREAD_COLOR))
    bgr, _, warp = to_frame(big, i, 'key %02d' % i)
    rgba = cut(bgr, i)
    p = os.path.join(SW, 'fin_%02d.png' % i); cv2.imwrite(p, rgba); print('wrote', p)
    # the same picture at plate size on flat paper, registered and cut but with no mark: an end frame for the film
    reg = cv2.warpAffine(big, warp, (PW, PH), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    _, a = frame(i)
    A = cv2.warpAffine(a, TO_PLATE, (PW, PH), flags=cv2.INTER_CUBIC)[..., None].clip(0, 1)
    flat = np.clip(reg * A + PAPER * (1 - A), 0, 255).astype(np.uint8)
    p = os.path.join(RAW, 'hf', 'sway-key-%02d.jpg' % i); cv2.imwrite(p, flat, [cv2.IMWRITE_JPEG_QUALITY, 96]); print('wrote', p)


# -------------------------------------------------------------------------------------------- film
def width_at(m):
    """the outline's width through its middle third over its height: the turn shows up as this ratio"""
    x0, x1, y0, y1 = box(m)
    rows = m[y0 + (y1 - y0) // 3: y1 - (y1 - y0) // 3]
    return float(rows.sum(1).mean()) / max(1.0, float(y1 - y0))


def film(folder, write):
    files = sorted(glob.glob(os.path.join(folder, '*.png')) + glob.glob(os.path.join(folder, '*.jpg')))
    print(len(files), 'film frames')
    bigs = [as_plate(cv2.imread(f, cv2.IMREAD_COLOR)) for f in files]
    sils = [silhouette(b) for b in bigs]
    refs = []
    for i in range(N):
        _, a = frame(i)
        refs.append((cv2.warpAffine(a, TO_PLATE, (PW, PH), flags=cv2.INTER_LINEAR) > 0.5).astype(np.uint8))
    rr = np.array([width_at(r) for r in refs]); fr = np.array([width_at(m) for m in sils])
    print('pose width/height (0, 17, 34): %.4f %.4f %.4f' % (rr[0], rr[17], rr[34]))
    print('film width/height (first, middle, last): %.4f %.4f %.4f' % (fr[0], fr[len(fr) // 2], fr[-1]))
    # the film starts on pose 0 and ends on pose 34: measure both along the same 0..1 scale, which also
    # cancels any constant difference in how the two outlines are found
    span = fr[-1] - fr[0]
    if abs(span) < 1e-4: print('the film does not turn'); return
    fu = (fr - fr[0]) / span; ru = (rr - rr[0]) / (rr[-1] - rr[0])
    back = int((np.diff(fu) < -0.02).sum()); print('film: turn runs from %.3f to %.3f, steps backwards: %d of %d' % (fu.min(), fu.max(), back, len(fu) - 1))
    pick = [int(np.argmin(np.abs(fu - u))) for u in ru]
    print('film frame for each pose:', pick)
    if not write: return
    os.makedirs(OUT, exist_ok=True); os.makedirs(os.path.join(SW, 'film'), exist_ok=True)
    scores = []
    for i in range(N):
        best = None
        for j in sorted(set(max(0, min(len(files) - 1, pick[i] + d)) for d in (-2, -1, 0, 1, 2))):
            # start from the two outlines' boxes (same height, same centre), then let the picture settle it
            fx0, fx1, fy0, fy1 = box(sils[j]); rx0, rx1, ry0, ry1 = box(refs[i])
            k = (fy1 - fy0) / max(1.0, float(ry1 - ry0))
            init = np.float32([[k, 0, (fx0 + fx1) / 2 - k * (rx0 + rx1) / 2], [0, k, (fy0 + fy1) / 2 - k * (ry0 + ry1) / 2]])
            w, cc = ecc(grey(bigs[j]), ref_plate(i), scales=(0.125, 0.25), init=init)
            if best is None or cc > best[0]: best = (cc, j, w)
        cc, j, w = best
        w, cc = ecc(grey(bigs[j]), ref_plate(i), scales=(0.5,), init=w)
        bgr, _, _ = to_frame(bigs[j], i, warp=w)
        sx, sy = float(np.hypot(w[0, 0], w[1, 0])), float(np.hypot(w[0, 1], w[1, 1]))
        print('  pose %02d <- film %03d: affine %.4f x %.4f, shift %.1f, %.1f, ecc %.4f' % (i, j, sx, sy, w[0, 2], w[1, 2], cc))
        scores.append(cc)
        rgba = cut(bgr, i)
        cv2.imwrite(os.path.join(SW, 'film', 's_%02d.png' % i), rgba)
        cv2.imwrite(os.path.join(OUT, 's_%02d.webp' % i), rgba, [cv2.IMWRITE_WEBP_QUALITY, 90])
    print('wrote', N, 'frames to', os.path.normpath(OUT), '; ecc min %.4f mean %.4f' % (min(scores), sum(scores) / len(scores)))


def main():
    cmd = sys.argv[1]
    if cmd == 'plates': plates([int(x) for x in sys.argv[3:]])
    elif cmd == 'key': key(int(sys.argv[3]), sys.argv[4])
    elif cmd == 'film': film(sys.argv[3], '--write' in sys.argv)
    else: print(__doc__)


main()
