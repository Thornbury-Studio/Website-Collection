"""Encode the turning stone for the landing hero.

Source: Pexels 8971888 (whiterecord), 3840x2160, 25 fps. Only 3.6 s to
7.44 s is used: before that the stone is out of focus and the camera is still
moving; from there on it holds its place and turns.

Each frame, at the source's own resolution:
  dust   - dots smaller than 9 px in every direction that stand out from the
           facet around them (dust on the stone and the mirror) are filled from
           a median of their neighbourhood; facet edges, which are long in some
           direction, are left alone
  colour - the lamp's pink cast is taken out of the stone (red down, green and
           blue up), so it reads as a clear stone under a warm lamp; everything
           below 7.5 % is set to black, so on the page (mix-blend-mode: screen
           over slate) the backdrop becomes the page colour
  size   - scaled with Lanczos, then a light unsharp mask on the result
  sink   - the reflection fades out a short way under the stone, so it sinks
           into the page instead of ending in a straight edge

Crops, all from the 4K frame:
  wide  2016x1134 window: over the whole turn the stone stays between 11 %
        and 86 % of the height (the mirror line) and 51-93 % of the width
        -> 1920x1080 and 1280x720
  tall  1216x2160 window, the stone centred -> 720x1280
(every window has an even width and height and starts on an even pixel: the
source is 4:2:0, and ffmpeg would round anything else, shearing the frames)
GOP 4, so the page can seek any frame quickly when the pointer turns it.
A still of the first frame of each crop is the poster (avif + webp).

usage: python turn.py SRC OUTDIR
"""
import subprocess, sys, os
import numpy as np
import cv2
from PIL import Image

src, outdir = sys.argv[1:3]
os.makedirs(outdir, exist_ok=True)
START, END = 3.6, 7.44
GAIN = np.array([1.05, 1.03, 0.86], np.float32)          # B, G, R


def kernels(L, n=12):
    ks, c = [], L // 2
    for a in np.arange(0, 180, 180 / n):
        k = np.zeros((L, L), np.uint8)
        dx, dy = np.cos(np.radians(a)) * c, np.sin(np.radians(a)) * c
        cv2.line(k, (int(round(c - dx)), int(round(c - dy))), (int(round(c + dx)), int(round(c + dy))), 1, 1)
        ks.append(k)
    return ks
LINES = kernels(9)
GROW = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))


def dust(f, im8):
    lum = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
    op = np.zeros_like(lum)
    cl = np.ones_like(lum)
    for k in LINES:
        op = np.maximum(op, cv2.morphologyEx(lum, cv2.MORPH_OPEN, k))
        cl = np.minimum(cl, cv2.morphologyEx(lum, cv2.MORPH_CLOSE, k))
    med = cv2.medianBlur(im8, 9).astype(np.float32) / 255.0
    mb = cv2.GaussianBlur(cv2.dilate(((lum - op) > 0.035).astype(np.uint8), GROW).astype(np.float32), (0, 0), 1.0)[..., None]
    md = cv2.GaussianBlur(cv2.dilate(((cl - lum) > 0.04).astype(np.uint8), GROW).astype(np.float32), (0, 0), 1.0)[..., None]
    f = f * (1 - mb) + np.minimum(f, med) * mb
    return f * (1 - md) + np.maximum(f, med) * md


def tone(f):
    # the cast is in the mid tones; the brightest faces are already near white
    # and stay so (correcting them too would turn them cyan)
    lum = f.max(axis=2, keepdims=True)
    t = np.clip((lum - 0.72) / 0.26, 0, 1)
    keep = t * t * (3 - 2 * t)
    f = np.clip(f * (GAIN * (1 - keep) + keep), 0, 1)
    # black below 7.5 %, mids lifted a little: 0.075 -> 0, 0.5 -> 0.55
    x = np.clip((f - 0.075) / 0.925, 0, 1)
    return np.clip(x ** 0.83, 0, 1)


def sink(h, w, end, right):
    """fade to black from end-11% to end of the height (eased); below 62 %
    of the height, everything right of `right` is black"""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    f = np.clip((end * h - yy) / (0.11 * h), 0, 1)
    f = f * f * (3 - 2 * f)
    side = np.where(yy < 0.62 * h, 1.0, np.clip((right * w - xx) / (0.015 * w), 0, 1))
    return (f * side)[..., None]


def sharpen(f, sigma, amount):
    return np.clip(f + amount * (f - cv2.GaussianBlur(f, (0, 0), sigma)), 0, 1)


jobs = (
    # name, crop w, h, x, y, out w, h, sink end, sink right, crf
    ("turn-wide-1920", 2016, 1134, 348, 548, 1920, 1080, 0.975, 1.0, 22),
    ("turn-wide-1280", 2016, 1134, 348, 548, 1280, 720, 0.975, 1.0, 23),
    ("turn-tall-720", 1216, 2160, 1212, 0, 720, 1280, 0.83, 0.86, 22),
)
for name, cw, ch, cx, cy, ow, oh, end, right, crf in jobs:
    out = os.path.join(outdir, name + ".mp4")
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", str(START), "-to", str(END), "-i", src, "-an",
                            "-vf", f"crop={cw}:{ch}:{cx}:{cy}", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"],
                           stdout=subprocess.PIPE)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24",
                            "-s", f"{ow}x{oh}", "-r", "25", "-i", "-", "-an",
                            "-vf", "format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
                            "-g", "4", "-keyint_min", "4", "-sc_threshold", "0", "-profile:v", "high",
                            "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    fade = sink(oh, ow, end, right)
    first = None
    n = 0
    while True:
        buf = dec.stdout.read(cw * ch * 3)
        if len(buf) < cw * ch * 3:
            break
        im8 = np.frombuffer(buf, np.uint8).reshape(ch, cw, 3)
        f = dust(im8.astype(np.float32) / 255.0, im8)
        f = tone(f)
        f = cv2.resize(f, (ow, oh), interpolation=cv2.INTER_LANCZOS4 if ow > cw else cv2.INTER_AREA)
        f = sharpen(f, 1.1 * ow / 1920, 0.45)
        f = f * fade
        o8 = (np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8)
        if first is None:
            first = o8.copy()
        enc.stdin.write(o8.tobytes())
        n += 1
    enc.stdin.close()
    enc.wait()
    dec.wait()
    im = Image.fromarray(first[..., ::-1])
    im.save(os.path.join(outdir, name + ".avif"), quality=62, speed=4)
    im.save(os.path.join(outdir, name + ".webp"), quality=84, method=6)
    print(out, n, "frames", os.path.getsize(out))
