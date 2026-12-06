"""Write CREDITS.md from the clip table in encode.py and the download manifest (tools/raw/manifest.tsv, untracked).

usage: python -P tools/credits.py
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import encode as E

man = {}
for line in open(os.path.join(HERE, 'raw', 'manifest.tsv'), encoding='utf-8'):
    rid, user, uslug, slug, lic, w, h, fps, url = line.rstrip('\n').split('|')
    man[rid] = dict(user=user, uslug=uslug, slug=slug, w=w, h=h, fps=fps, url=url)
pages = {'dawn': 'index.html', 'midday': 'midday.html', 'dusk': 'dusk.html', 'night': 'night.html'}
out = ["# Credits", "", "Every file in this template is listed here. A file without a line here does not ship.", "",
       "Larrow is a fictional place. The films are real footage from Pexels, used under the [Pexels License](https://www.pexels.com/license/) (free to use and modify; attribution is not required but is given here; no selling unaltered copies, no redistribution as stock). Every clip below was transformed for this template: trimmed, retimed, graded with one shared grade and a per-clip exposure trim, looped, re-encoded (H.264, no audio) and composed under type into a page. None is offered as a download.", "",
       "All sources accessed on 2026-12-06. Raw masters are kept out of the repo (`tools/raw/`, untracked).", "", "## Films and posters", "",
       "| Shipped files | Used on | Source | Author | What was done |", "|---|---|---|---|---|"]
for name, (rid, ss, to, speed, ev, cx, xf) in E.CLIPS.items():
    m = man[rid]; page = pages[name.split('-')[0]]; hero = cx is not None
    files = (f"`video/{name}.mp4`, `video/{name}-phone.mp4`, `img/{name}.webp`, `img/{name}-phone.webp`" if hero else f"`video/{name}.mp4`, `img/{name}.webp`")
    src = f"[pexels.com/video/{m['slug']}-{rid}](https://www.pexels.com/video/{m['slug']}-{rid}/) ({m['w']}×{m['h']}, {m['fps']} fps)"
    auth = f"[{m['user']}](https://www.pexels.com/@{m['uslug']}/)"
    sp = '' if speed == 1 else f", slowed to {speed:g}×"
    ex = '' if not ev else f", exposure {ev:+g} EV"
    loop = ('cross-dissolve loop (%g s)' % xf if xf > 0 else 'loop that dims to 40%% and switches tail to head at the darkest point (%g s)' % abs(xf) if xf < 0
            else 'ping-pong loop (forward then reversed, easing to a stop at each turn)')
    size = "1920×1080 desktop encode and a 720×1280 portrait crop for phones" if hero else "1280×720 encode"
    use = 'hero; its poster is also the next-entry link on the page before' if hero else 'film in the page'
    out.append(f"| {files} | {page}, {use} | {src} | {auth} | {ss:g} to {to:g} s{sp}, shared grade{ex}, {loop}, {size}, first frame as WebP poster |")
out += ["", "## Other files", "", "| File | Source | Licence | What was done |", "|---|---|---|---|",
        "| `img/og-dawn.jpg`, `img/og-midday.jpg`, `img/og-dusk.jpg`, `img/og-night.jpg` | Screenshots of each page's hero (the films above, with this template's type) | Pexels License for the films; type and layout are this template's own | Captured at 1200×630 by `tools/shot.mjs og` |",
        "| `img/hub-thumb.webp` (hub card) | Screenshot of `index.html` (the dawn film by Alex Moliski, with this template's type) | As above | Captured by `tools/shot.mjs thumb`, resized to 480×300 |",
        "| `img/grain.png` | Made for this template: Gaussian noise generated in code | Own work | 180×180 tile |",
        "| `img/mark.svg` | Made for this template: drawn in code | Own work | Favicon |",
        "| `fonts/newsreader-roman.woff2`, `fonts/newsreader-italic.woff2` | Newsreader by Production Type, [github.com/productiontype/Newsreader](https://github.com/productiontype/Newsreader) (copied from this repo's `templates/kiam/fonts/`) | SIL Open Font License 1.1, `fonts/Newsreader-OFL.txt` | Unchanged |",
        "| `fonts/hanken-grotesk-wght.woff2` | Hanken Grotesk by the Hanken Grotesk Project Authors, [github.com/marcologous/hanken-grotesk](https://github.com/marcologous/hanken-grotesk) (copied from this repo's `templates/bakery-proof-dark/fonts/`) | SIL Open Font License 1.1, `fonts/HankenGrotesk-OFL.txt` | Unchanged |",
        "", "## Sound", "", "There are no audio files. The wind is synthesised in the browser (`js/larrow.js`), off until the visitor turns it on.", ""]
open(os.path.join(os.path.dirname(HERE), 'CREDITS.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(out))
print('wrote CREDITS.md,', len(E.CLIPS), 'films')
