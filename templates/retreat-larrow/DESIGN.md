This project inherits `D:\Company\Design-System\DARK.md` (from this folder, once merged: `../../../../Design-System/DARK.md`; both checked to resolve on BENCH, 6 Dec 2026). Below are this project's own tokens and brand-specific rules.

# Larrow

## Overview & Identity

Larrow is a fictional twelve-room house at 1,240 m above a mountain lake, with no road for the last 3.2 km. It sells nothing and nothing can be booked. The site is the warden's log for one day, Tuesday 16 June 2026, told in four entries, one page each:

- **05:12 Dawn (`index.html`):** cloud down to 640 m, the house above it.
- **12:40 Midday (`midday.html`):** lake 13 °C at the jetty, three swam before lunch.
- **20:47 Dusk (`dusk.html`):** light off the west ridge eleven minutes before sunset.
- **23:58 Night (`night.html`):** no moon, no cloud.

Every page has the same shape: a full-screen real film with a day-line (the whole day as one hairline, daylight brighter, the four entries as ticks) above the entry's headline; the day's readings as one table, this entry's column lit; what the house does at that hour, with one film beside it; a second film the width of the page; plain facts about the house; one large link to the next entry; a footer that says the place is fictional and names the film-makers.

**Realism comes from real footage only.** Every moving image is a real Pexels clip, cut, retimed, graded and re-encoded (see `CREDITS.md`). Nothing is AI-generated and nothing is a hand-built 3D model. Code adds only type, layout, the grade-matching scrim, film grain, the glass header, pointer depth and the synthesised wind.

**What changed from the brief, and why.** The brief asked for one place shown at four times of day. No free clip set covers one real spot at dawn, noon, dusk and night without a recognisable landmark, so the site uses one landscape family instead (subalpine fir forest, tarns, a lake under a high ridge) and keeps each page internally coherent: dawn is one film-maker's misty-forest trip plus a stove, midday and dusk are the same film-maker's lake, tarn and ridge flights, night is one astrophotographer's lake, sky and bay. The sauna comes from a third film-maker. One grade over everything makes the colour match; the landforms still differ from page to page, which is the honest cost of real free footage.

## Colors

| Token | Value | Use | Contrast on `--ink` |
|---|---|---|---|
| `--ink` | `#0c0d0b` | page | — |
| `--ink-2` | `#141512` | film placeholders | — |
| `--paper` | `#eceae3` | headings, nav, data | 16.2:1 |
| `--soft` | `#d8d6ce` | reading text, ledes | 13.4:1 |
| `--muted` | `#b8b6ad` | secondary text | 9.6:1 |
| `--faint` | `#8f8d85` | small kickers | 5.7:1 |
| `--line` | `rgba(236,234,227,.16)` | hairlines | — |
| `--signal` | `#e2805c` | the current entry's underline only | 6.9:1 |

No blue fields, no cyan, no neon, no gold glow. The only colour on the page that is not grey-warm comes from the films.

**The film grade** (`tools/encode.py`, `GRADE`): saturation 0.86 and contrast 1.03, cyan pulled down by 42% (night skies and glacial water stay natural, not electric), a slight warm shadow / cool-free highlight balance, a soft highlight roll-off, blacks kept near the page colour. Every clip also gets its own exposure trim so the four pages sit together.

## Typography

- **Display and reading serif:** Newsreader (OFL), variable, `opsz` set per size. Headline weight 330 at `opsz 72`, `clamp(2.5rem, 1.1rem + 4.3vw, 5.6rem)`, line-height 1.01, tracking −0.024em. Section heads 340 at `opsz 48`. The hours and facts are set in the serif at 1.0625 to 1.125rem; the warden's "seen" note is the italic.
- **Labels, nav, data:** Hanken Grotesk (OFL), variable, 400 to 600, tabular and lining figures on.
- Numbers are always glued to their units with a no-break space (`tools/build.py`, `UNITS`).
- Copy is plain and specific: times, temperatures, distances, room numbers. No taglines in threes, no "where X meets Y", no dashes in prose.

## Layout & Spacing

- Side margin `--m: clamp(20px, 3.6vw, 56px)`; a 12-column grid with 24px gutters for the log, notes, house and footer.
- Hero: `100svh`, the entry bottom-left, the headline breaking into two lines from 1100px.
- Log: the heading and, under it, the warden's seen note in columns 1 to 4; the readings table (rows: air, lake, wind, pressure, cloud, humidity; columns: the four entries) and this entry's own notes from column 6.
- Notes: the hours in columns 1 to 5, a 4:5 film in columns 7 to 12. Then a 21:9 film band across the page (4:3 on phones).
- House: heading 1 to 5, facts 7 to 12.
- Below 860px everything is one column, the four entries move to a full-width bar fixed to the bottom of the screen (safe-area padded), and the Pause and Sound buttons keep only their icons (their names stay for screen readers).

## Elevation & Depth

Depth comes from the films and the light in them, not from boxes.

- Glass is used on navigation chrome only: the header turns to `rgba(12,13,11,.62)` with `blur(20px) saturate(1.15)` and a hairline once the hero has scrolled away, and the phone's bottom bar is the same glass. No glass cards.
- Text protection over the hero is two layers: a flat dim per entry (`--dim`, 0 to .16) and gradients only where type sits (the header band at the top, the entry at the bottom). Measured at 4.5:1 or better for every line on every frame we sampled.
- Pointer depth: the hero film moves up to 14px against the pointer, eased, on fine pointers only. It is never scroll-driven.
- Film grain: a 180px noise tile at 7% overlay, stepped six times a second. Its mean brightness is constant, so it reads as texture, never as flicker.

## Components & States

- **Header:** the mark (Larrow, 1,240 m), the four entries as time + name, Pause film, Sound. The current entry has a signal underline under its time. Clear over the film, glass after.
- **Films (`[data-film]`):** a poster `<img>` is the first paint; the `<video>` has no `src` until the film is near the viewport (hero: at once). Phones in portrait get a 720×1280 hero encode; everyone else gets 1920×1080. Films pause when off-screen, when the tab is hidden, and when the visitor presses Pause (remembered in `localStorage`). With reduced motion no film ever loads.
- **Day-line (hero):** a 1px line for 24 hours, a brighter 3px segment from sun-up 05:12 to sun-down 21:09, a tick for each entry at its true time, this entry's tick in `--signal`. On phones only this entry's label shows. One `role="img"` with a plain label.
- **Stamp (hero):** time, date, entry number.
- **Log table:** the six readings that change through the day, one column per entry; the other entries' times are links to their pages; this entry's column is `--paper` and 600, the rest `--faint`. Each entry's own notes (cloud base, UV, moon) sit under it as a ruled list. The seen note is in italic, initialled by the warden.
- **Clip:** a film with a dated caption on a bottom gradient. `.tall` 4:5 beside the notes; `.band` 21:9 across the page.
- **Next entry:** a full-bleed still of the next page's film with its time and headline; the image creeps in on hover.
- **Pause film / Play wind:** both buttons name the action they will take, so neither uses `aria-pressed`.
- **Sound:** browser-synthesised wind (brown noise through a slowly wandering band-pass), different per entry, off by default, fades in and out.
- **Focus:** 2px `--paper` outline with a dark halo, 3px offset, on every interactive element. Every target is at least 44px.

## Motion floor

- Films play at their own pace, never driven by scroll (five are slowed to half speed in the encode), on a seamless loop: cross-dissolve for locked-off shots; ping-pong for short moving shots (forward, then reversed, easing to a stop at each turn, so a 6 to 11 s clip becomes a 20 to 30 s loop); for long moving shots the frame dims to 40% and switches at the darkest point, so nothing ghosts and nothing goes black. Nothing is scroll-scrubbed.
- Reveals: 18px rise and fade, once.
- Page changes use cross-document view transitions.
- `prefers-reduced-motion: reduce`: posters only, no grain animation, no reveals, no view transitions, Pause hidden.
- Nothing flashes more than three times a second.

## Film pipeline

- Raw masters live in `tools/raw/clips/` (never committed; `tools/.gitignore`), with `tools/raw/manifest.tsv` recording id, author, licence, size and download URL.
- `python -P tools/encode.py encode [name]` trims, retimes, grades, loops and encodes: H.264 High, `+faststart`, no audio, GOP 60; desktop CRF 21 capped at 7 Mb/s, phone CRF 27 at 2 Mb/s, secondary films 1280×720 CRF 26 at 2.6 Mb/s; a WebP poster from the first frame.
- `python -P tools/boxes.py` checks every MP4 has `moov` before `mdat`.
- `python -P tools/build.py` writes the four pages from one table of entries; edit copy there, not in the HTML.
- `python -P tools/credits.py` rewrites `CREDITS.md` from the clip table and the download manifest; run it whenever a clip changes.
- `node tools/serve.mjs` serves the repo with HTTP Range on port 4175; `node tools/shot.mjs page <page> desktop|mobile` captures and checks a page.
- Budget: each page's desktop films stay under 25 MB and every file under 25 MiB.

## Do's and Don'ts

Do:
- Keep every film real, credited, and transformed (cut, retimed, graded, composed into the page).
- Keep one grade for everything; trim exposure per clip, never the grade.
- Keep the copy factual and consistent across pages: 12 rooms, 1,240 m, the lake 900 m long and 22 m deep, sun up 05:12 and down 21:09. Nothing in an entry's seen note or film captions happens after the entry's own time.
- Keep sound off until asked and films off under reduced motion.

Don't:
- Use AI-generated images or video, or model real places or objects in 3D.
- Show readable brands, signs, faces, or a recognisable landmark; name a real place.
- Add prices, booking, sign-up, a shop, or anything that implies the house can be visited.
- Put glass cards over the films, add particles or lens flares, or grade towards gold or cyan.
- Scroll-scrub the films.

## Agent Instructions

```
# UI Generation Rules (DARK engine)
Before writing, editing, or restyling any front-end UI in this repo:
1. This project is DARK-engine (see .claude/engine-mode). Do NOT invoke
   `frontend-design`, `impeccable`, or `web-design-guidelines`, and do
   NOT read DESIGN-SYSTEM/DESIGN.md — those belong to the light engine
   only, mixing them in is exactly what the engine split exists to
   prevent. The over-constraint rule, the accessibility & motion floor,
   the no-hand-geometry rule and the ask-before-generating gate are
   restated in DARK.md §3 — read that, they are hard constraints here
   too. Nothing from DESIGN.md is needed (it may not exist on this machine).
2. Read this repo's own DESIGN.md AND D:\Company\Design-System\DARK.md (the
   company-wide dark taste system — adjust the `../` depth to match
   this project's actual nesting, or use an absolute path if nested
   inside a shared catalog repo, see the note above). Treat both as
   hard constraints.
3. Reach for the real open-source stack named in DARK.md §5 by default
   rather than hand-rolling the effect from scratch. Compose from real
   licensed scaffolding (§1.2) — original execution and content on top,
   never a copy of a finished real brand.
4. Check licensing as each dependency/asset is added (DARK.md §2), not
   as cleanup at the end.
5. Before calling any UI work done: take real screenshots (desktop +
   mobile) and check them against DARK.md §4's checklist directly
   against the image, not just the code (DARK.md §6).
```
