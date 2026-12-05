"""Grade a clip so it sits inside the page.

paper  : divide every frame by a blurred clean plate (an empty frame of the
         same shot), so the backdrop becomes exactly white. The page shows it
         with mix-blend-mode: multiply, so white turns into the page colour and
         only the stone and its real shadow remain.
shadow : map luminance onto the two page colours (shadow slate to paper), for
         the scene that takes place inside the stone's shadow.

usage:
  python grade.py paper  SRC OUT T0 T1 CROP SIZE PLATE_T [GOP]
  python grade.py shadow SRC OUT T0 T1 CROP SIZE - [GOP]
CROP = w:h:x:y in source pixels, SIZE = W:H output pixels.
Writes OUT (H.264) and OUT with .last.png (the final frame).
"""
import subprocess, sys
import numpy as np
from PIL import Image, ImageFilter

mode, src, out, t0, t1, crop, size, plate_t = sys.argv[1:9]
gop = int(sys.argv[9]) if len(sys.argv) > 9 else 0
W, H = (int(v) for v in size.split(":"))
vf = f"crop={crop},scale={W}:{H}:flags=lanczos,hqdn3d=2:2:4:4,unsharp=7:7:0.5"

def frames(start, dur):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start), "-i", src, "-t", str(dur),
           "-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb48le", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    n = W * H * 3 * 2
    while True:
        buf = p.stdout.read(n)
        if len(buf) < n:
            break
        yield np.frombuffer(buf, dtype="<u2").reshape(H, W, 3).astype(np.float32) / 65535.0

PAPER = np.array([0xF6, 0xF6, 0xF3], np.float32) / 255.0
SHADOW = np.array([0x1C, 0x22, 0x30], np.float32) / 255.0

if mode == "paper":
    plate = next(frames(float(plate_t), 0.05))
    img = Image.fromarray((plate * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(W / 60))
    plate = np.asarray(img).astype(np.float32) / 255.0 * 0.975
    K = 1.35
    G = float(__import__("os").environ.get("GAMMA", "2.2"))

    def grade(f):
        x = np.minimum(1.0, f / np.maximum(plate, 1e-3))
        x = 1.0 - K * (1.0 - x)
        x = np.clip(x, 0.0, 1.0) ** G
        x[x > 0.985] = 1.0
        return x
else:
    def grade(f):
        y = f @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        y = np.clip((y - 0.17) / 0.50, 0.0, 1.0)
        y = y * y * (3 - 2 * y)
        return SHADOW + (PAPER - SHADOW) * y[..., None]

enc = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
       "-r", "30", "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "21",
       "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709",
       "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart",
       "-vf", "scale=out_color_matrix=bt709:out_range=tv"]
if gop:
    enc += ["-g", str(gop), "-keyint_min", str(gop), "-sc_threshold", "0", "-bf", "0"]
e = subprocess.Popen(enc + [out], stdin=subprocess.PIPE)
last = None
count = 0
for f in frames(float(t0), float(t1) - float(t0)):
    g = (grade(f) * 255.0 + 0.5).astype(np.uint8)
    e.stdin.write(g.tobytes())
    last = g
    count += 1
e.stdin.close()
e.wait()
Image.fromarray(last).save(out.rsplit(".", 1)[0] + ".last.png")
print(out, count, "frames")
