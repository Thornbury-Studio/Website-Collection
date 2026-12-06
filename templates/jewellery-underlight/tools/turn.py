"""Encode the turning stone for the landing hero.

Source: Pexels 8971888 (whiterecord), 3840x2160, 25 fps. Only 3.6 s to
7.44 s is used: before that the stone is out of focus and the camera is still
moving; from there on it holds its place and turns.

Grade: green and blue are lifted so the lamp's pink cast reads as a clear
stone under a warm lamp; everything below 7.5 % luminance is set to black,
so on the page (mix-blend-mode: screen over slate) the backdrop becomes the
page colour and only the stone, its flashes and its reflection remain.

Crops, all from the 4K frame:
  wide  2400x1350 window, the stone two thirds across -> 1920x1080, 1280x720
  tall  1215x2160 window, the stone centred          -> 720x1280
The reflection fades out a short way under the stone (it starts at 77-81 %
of the wide frame, 70-72 % of the tall one, as the stone settles), so it
sinks into the page instead of ending in a straight edge; one speck of dust
on the mirror, right of the stone, is taken down to black with it.
GOP 4, so the page can seek any frame quickly when the pointer turns it.
A still of the first frame of each crop is the poster (avif + webp).

usage: python turn.py SRC OUTDIR
"""
import subprocess, sys, os
from PIL import Image

src, outdir = sys.argv[1:3]
os.makedirs(outdir, exist_ok=True)
START, END = 3.6, 7.44
grade = ("colorchannelmixer=rr=1:gg=1.17:bb=1.2,"
         "curves=all='0/0 0.075/0 0.5/0.52 1/1'")
def sink(end, right):
    """fade to black from end-10% to end of the height; right of `right`
    (below 62% of the height) everything is black"""
    f = (f"clip(({end}*H-Y)/(0.10*H),0,1)"
         f"*if(lt(Y,0.62*H),1,clip(({right}*W-X)/(0.015*W),0,1))")
    return f"format=gbrp,geq=r='r(X,Y)*{f}':g='g(X,Y)*{f}':b='b(X,Y)*{f}'"

jobs = (
    ("turn-wide-1920", "crop=2400:1350:188:455", "scale=1920:1080:flags=lanczos", sink(0.92, 0.865), 22),
    ("turn-wide-1280", "crop=2400:1350:188:455", "scale=1280:720:flags=lanczos", sink(0.92, 0.865), 23),
    ("turn-tall-720", "crop=1215:2160:1213:0", "scale=720:1280:flags=lanczos", sink(0.83, 0.86), 23),
)
for name, crop, scale, fade, crf in jobs:
    out = os.path.join(outdir, name + ".mp4")
    vf = f"{crop},{grade},{scale},{fade},format=yuv420p"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(START), "-to", str(END), "-i", src, "-an",
                    "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
                    "-g", "4", "-keyint_min", "4", "-sc_threshold", "0", "-profile:v", "high",
                    "-movflags", "+faststart", out], check=True)
    still = os.path.join(outdir, name + ".png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out, "-frames:v", "1", still], check=True)
    im = Image.open(still).convert("RGB")
    im.save(os.path.join(outdir, name + ".avif"), quality=62, speed=4)
    im.save(os.path.join(outdir, name + ".webp"), quality=84, method=6)
    os.remove(still)
    print(out, os.path.getsize(out))
