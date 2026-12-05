"""Encode the turning stones for the landing hero.

Colour is kept. Everything below 7.5 % luminance is set to black so the
footage's backdrop is exactly black; the page shows it with
mix-blend-mode: screen on slate, so black turns into the page colour and only
the rings, their fire and their reflection remain. The last 0.6 s is
crossfaded into the first 0.6 s so the loop has no seam. GOP 6 keeps
pointer scrubbing responsive.

usage: python stones.py SRC OUTDIR
"""
import subprocess, sys, os
from PIL import Image

src, outdir = sys.argv[1:3]
os.makedirs(outdir, exist_ok=True)
grade = "scale=in_range=tv:out_range=tv,curves=all='0/0 0.075/0 0.5/0.52 1/1'"
for size, crf in ((1080, 23), (720, 24)):
    out = os.path.join(outdir, f"stones-{size}.mp4")
    fc = (f"[0:v]{grade},scale={size}:{size}:flags=lanczos,format=yuv420p,split[a][b];"
          "[a]trim=start=0.6,setpts=PTS-STARTPTS[A];[b]trim=end=0.6,setpts=PTS-STARTPTS[B];"
          "[A][B]xfade=transition=fade:duration=0.6:offset=14.5,format=yuv420p[v]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-an", "-filter_complex", fc, "-map", "[v]",
                    "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-g", "6", "-keyint_min", "6",
                    "-sc_threshold", "0", "-profile:v", "high", "-movflags", "+faststart", out], check=True)
    still = os.path.join(outdir, f"stones-{size}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out, "-frames:v", "1", still], check=True)
    im = Image.open(still).convert("RGB")
    im.save(os.path.join(outdir, f"stones-{size}.avif"), quality=60, speed=4)
    im.save(os.path.join(outdir, f"stones-{size}.webp"), quality=82, method=6)
    os.remove(still)
    print(out)
