"""Encode the two bench clips as quiet loops (no sound, crossfaded seam).

usage: python bench.py SRC NAME START LENGTH ASPECT(w:h) WIDTHS(comma) OUTDIR
The last 0.8 s of the segment is crossfaded into its first 0.8 s, so the loop
has no jump. A poster (the first frame) is written as avif and webp.
"""
import subprocess, sys, os
from PIL import Image

src, name, start, length, aspect, widths, outdir = sys.argv[1:8]
start, length = float(start), float(length)
aw, ah = (int(v) for v in aspect.split(":"))
os.makedirs(outdir, exist_ok=True)
X = 0.8
for w in (int(v) for v in widths.split(",")):
    h = round(w * ah / aw / 2) * 2
    out = os.path.join(outdir, f"{name}-{w}.mp4")
    crop = f"crop='min(iw,ih*{aw}/{ah})':'min(ih,iw*{ah}/{aw})'"
    fc = (f"[0:v]trim=start={start}:duration={length + X},setpts=PTS-STARTPTS,{crop},scale={w}:{h}:flags=lanczos,"
          "fps=25,format=yuv420p,split[a][b];"
          f"[a]trim=start={X},setpts=PTS-STARTPTS[A];[b]trim=end={X},setpts=PTS-STARTPTS[B];"
          f"[A][B]xfade=transition=fade:duration={X}:offset={length - X},format=yuv420p[v]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-an", "-filter_complex", fc, "-map", "[v]",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-g", "50", "-profile:v", "high",
                    "-movflags", "+faststart", out], check=True)
    still = os.path.join(outdir, f"{name}-{w}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out, "-frames:v", "1", still], check=True)
    im = Image.open(still).convert("RGB")
    im.save(os.path.join(outdir, f"{name}-{w}.avif"), quality=58, speed=4)
    im.save(os.path.join(outdir, f"{name}-{w}.webp"), quality=80, method=6)
    os.remove(still)
    print(out, os.path.getsize(out))
