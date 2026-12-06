"""Grade, trim, loop and encode the Larrow films from the raw Pexels masters in tools/raw/clips.

usage:
  python -P tools/encode.py frames            graded-vs-raw comparison sheet -> tools/raw/grade-check.jpg
  python -P tools/encode.py encode [name ...] write video/*.mp4 and img/*.webp posters (all clips, or the named ones)

Every film gets the same grade (one world), a per-clip exposure trim, a seamless loop made by
crossfading its tail into its head, +faststart, no audio track. Heroes get a desktop 16:9 encode and a
portrait phone encode; secondary films get one 1280x720 encode that serves both.
"""
import os, subprocess, sys, json

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RAW = os.path.join(HERE, 'raw', 'clips')
VID = os.path.join(ROOT, 'video')
IMG = os.path.join(ROOT, 'img')

# one grade for the whole site: mild desaturation, cyan pulled down (night skies, glacial water),
# warm shadows, soft highlight roll-off, blacks kept deep to meet the page colour
GRADE = ("eq=saturation=0.86:contrast=1.03,"
         "huesaturation=saturation=-0.42:colors=c:strength=1,"
         "colorbalance=rs=0.03:bs=-0.03:rm=0.012:bm=-0.015,"
         "curves=master='0/0.01 0.25/0.23 0.75/0.765 1/0.985'")

# loop for moving cameras: dim to 40% and switch from tail to head in the darkest fifth of the dip, so the two
# camera positions never show as a ghost and the film never goes to black. P runs 1 -> 0 across the transition.
_K = "(1-0.6*sin(PI*(1-P)))"
_W = "clip((0.6-P)/0.2,0,1)"
_M = f"(A*(1-{_W})+B*{_W})"
DIP = f"'if(eq(PLANE,0),16+{_K}*({_M}-16),128+{_K}*({_M}-128))'"

# loop for short moving shots: ping-pong. The film runs forward then back, easing to a stop at each turn in three
# steps (x0.75, x0.5, x0.25 over EASE seconds), so a 6-11 s clip becomes a 20-30 s loop that never darkens or ghosts.
EASE = 1.2

# name: (raw id, start s, end s, speed, exposure EV, phone crop centre 0..1 or None for secondary, loop)
CLIPS = {  # loop s > 0: cross-dissolve (locked-off camera); < 0: dim-and-switch (long moving shots, see DIP); 0: ping-pong
    'dawn':        ('28903257', 0.0, 5.6, 0.5, 0.0, 0.12, 0),
    'dawn-stove':  ('40541767', 0.0, 11.0, 0.5, -0.1, None, 1.4),
    'dawn-mist':   ('28903381', 0.0, 11.8, 0.5, -0.1, None, -1.2),
    'midday':      ('26627517', 0.0, 10.2, 1.0, -0.1, 0.5, 0),
    'midday-isle': ('26627519', 0.0, 6.5, 1.0, -0.1, None, 0),
    'midday-tarn': ('27382981', 0.0, 8.0, 1.0, -0.15, None, 0),
    'dusk':        ('33628531', 0.0, 11.9, 0.5, -0.1, 0.5, -1.2),
    'dusk-sauna':  ('8339772', 12.0, 35.0, 1.0, 0.1, None, 1.6),
    'dusk-snag':   ('40458255', 0.0, 8.7, 0.5, -0.2, None, -1.2),
    'night':       ('13382270', 0.0, 24.0, 1.0, 0.0, 0.2, 1.5),
    'night-lake':  ('13423306', 0.0, 21.0, 1.0, 0.25, None, 1.5),
    'night-boat':  ('19078140', 8.0, 18.0, 1.0, 1.1, None, 1.4),
}

def run(args):
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr[-2000:])
    return r.stdout

def probe(path):
    return json.loads(run(['ffprobe', '-v', 'error', '-show_entries', 'stream=width,height,r_frame_rate:format=duration', '-of', 'json', path]))

def chain(spec, out_w, out_h, crop_cx=None):
    rid, ss, to, speed, ev, cx, xf = spec
    f = []
    if crop_cx is not None:  # portrait slice of a 16:9 master
        f.append(f"crop=ih*9/16:ih:(iw-ih*9/16)*{crop_cx}:0")
    f.append(f"scale={out_w}:{out_h}:flags=lanczos")
    if ev: f.append(f"exposure=exposure={ev}")
    f.append(GRADE)
    f.append(f"setpts={1/speed}*PTS")
    f.append("fps=30,format=yuv420p")
    return ",".join(f)

def encode(name, kind):
    rid, ss, to, speed, ev, cx, xf = CLIPS[name]
    src = os.path.join(RAW, rid + '.mp4')
    if kind == 'desk':   w, h, crf, maxr, cxv, suffix = 1920, 1080, 21, '7M', None, ''
    elif kind == 'phone': w, h, crf, maxr, cxv, suffix = 720, 1280, 27, '2M', cx, '-phone'
    else:                w, h, crf, maxr, cxv, suffix = 1280, 720, 26, '2.6M', None, ''
    if xf == 0 and kind == 'desk': crf += 2   # ping-pong heroes run ~28 s; keep the page under its 25 MB budget
    out = os.path.join(VID, f'{name}{suffix}.mp4')
    dur = (to - ss) / speed          # output length before looping
    base = chain(CLIPS[name], w, h, cxv)
    if xf == 0:  # ping-pong with eased turns
        e = EASE / 3
        segs = [(0, e, 4), (e, 2*e, 2), (2*e, 3*e, 4/3), (3*e, dur - 3*e, 1), (dur - 3*e, dur - 2*e, 4/3), (dur - 2*e, dur - e, 2), (dur - e, dur, 4)]
        n = len(segs)
        fc = f"[0:v]trim=start={ss}:end={to},setpts=PTS-STARTPTS,{base},split={n}" + ''.join(f'[s{i}]' for i in range(n)) + ';'
        fc += ''.join(f"[s{i}]trim=start={a:.4f}:end={b:.4f},setpts={k:.4f}*(PTS-STARTPTS)[t{i}];" for i, (a, b, k) in enumerate(segs))
        fc += ''.join(f'[t{i}]' for i in range(n)) + f"concat=n={n}:v=1:a=0,framerate=fps=30,format=yuv420p,split[f][g];[g]reverse[r];[f][r]concat=n=2:v=1:a=0[v]"
    else:  # seamless loop: A = graded[xf..dur], B = graded[0..xf]; xfade A->B over the last xf seconds
        fc = (f"[0:v]trim=start={ss}:end={to},setpts=PTS-STARTPTS,{base},split[a][b];"
              f"[a]trim=start={abs(xf)},setpts=PTS-STARTPTS[A];[b]trim=end={abs(xf)},setpts=PTS-STARTPTS[B];"
              f"[A][B]xfade={'transition=fade' if xf > 0 else 'transition=custom:expr=' + DIP}:duration={abs(xf)}:offset={dur - 2*abs(xf):.3f}[v]")
    run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', fc, '-map', '[v]', '-an',
         '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-crf', str(crf), '-maxrate', maxr,
         '-bufsize', maxr.replace('M', '') + 'M', '-g', '60', '-movflags', '+faststart', '-pix_fmt', 'yuv420p', out])
    # poster = first frame of the loop (what the video shows the moment it starts)
    poster = os.path.join(IMG, f'{name}{suffix}.webp')
    run(['ffmpeg', '-v', 'error', '-y', '-i', out, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '74', poster])
    return out, os.path.getsize(out), os.path.getsize(poster)

def frames():
    from PIL import Image, ImageDraw
    tmp = os.path.join(HERE, 'raw', 'gc'); os.makedirs(tmp, exist_ok=True)
    tiles = []
    for name, spec in CLIPS.items():
        rid, ss, to, speed, ev, cx, xf = spec
        t = ss + (to - ss) * 0.4
        src = os.path.join(RAW, rid + '.mp4')
        a = os.path.join(tmp, name + '-raw.png'); b = os.path.join(tmp, name + '-grade.png')
        run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.2f}', '-i', src, '-frames:v', '1', '-vf', 'scale=480:270', a])
        g = (f"scale=480:270" + (f",exposure=exposure={ev}" if ev else '') + ',' + GRADE)
        run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.2f}', '-i', src, '-frames:v', '1', '-vf', g, b])
        tiles.append((name, Image.open(a), Image.open(b)))
    cols = 2; W, H = 480, 270
    sheet = Image.new('RGB', (cols * (2 * W + 6) , ((len(tiles) + 1) // cols) * (H + 4)), (12, 12, 11))
    d = ImageDraw.Draw(sheet)
    for i, (n, a, b) in enumerate(tiles):
        x = (i % cols) * (2 * W + 6); y = (i // cols) * (H + 4)
        sheet.paste(a, (x, y)); sheet.paste(b, (x + W + 2, y))
        d.rectangle([x, y, x + 120, y + 13], fill=(0, 0, 0)); d.text((x + 3, y + 1), n + ' raw | graded', fill=(255, 255, 255))
    out = os.path.join(HERE, 'raw', 'grade-check.jpg'); sheet.save(out, quality=85); print(out)

if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'frames'
    if mode == 'frames': frames()
    else:
        os.makedirs(VID, exist_ok=True); os.makedirs(IMG, exist_ok=True)
        names = sys.argv[2:] or list(CLIPS)
        for n in names:  # name, or name:phone / name:desk for one encode of a hero
            n, _, only = n.partition(':')
            kinds = [only] if only else ['desk', 'phone'] if CLIPS[n][5] is not None else ['sec']
            for k in kinds:
                out, vs, ps = encode(n, k)
                print(f'{os.path.basename(out):24s} {vs/1048576:6.2f} MiB  poster {ps/1024:5.0f} KiB')
