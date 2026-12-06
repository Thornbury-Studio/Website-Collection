This project inherits `D:\Company\Design-System\DARK.md` (from this folder, once merged: `../../../../Design-System/DARK.md`; both checked to resolve on BENCH, 6 Dec 2026). Below are this project's own tokens and brand-specific rules.

# Mango Umbra

## Overview & Identity

Mango Umbra is a fictional phone, and this is a four-page launch site that sells nothing. Its job is to make people stop and show someone else.

**Concept: bite the sun.** Under a tree during a partial eclipse, every spot of light on the ground is a pinhole picture of the sun, so every one of them is bitten. The phone's camera module is the eclipse at its best moment: a black glass moon inside a thin gold ring, the corona, with the main lens set into the ring at 40°, where the diamond ring flashes at third contact.

- **Umbra (index.html):** a WebGL hero. Hold to finish the bite: the moon covers the sun, the crescents on the ground thin and go out, the camera pushes in and the corona fills the sky round the black glass moon, with the gold ring and the lens lit by it as metal and glass; let go and the first light back is a single bead on the main lens. One larger crescent always keeps its brightest part on the main lens, so the last light and the first light back are on the camera. Below it: a macro of the module with its specs as callouts, a 360° horizon over Luxor at totality (painted in code as if it were a photograph, with the section's words set in its dark sky), the three finishes, a Shade OS lock screen lying in the same dappled light, and the countdown to 2 August 2027.
- **Design:** the hardware. The module taken apart, the three materials, the mark, the dimensions.
- **Camera:** a working pinhole lab. The physics is real: the picture of the sun is its distance divided by 108.
- **Shade OS:** panels that work like leaves, the four contacts of an eclipse, and the totality dark mode, shown on the handset.
- Every page ends with one large link to the next page (Umbra → Design → Camera → Shade OS → Umbra) above the footer.

The phone carries no logo: the ring is its face. The mark, a mango with a bite of two overlapping rounds out of its right shoulder and a short stem, lives in the interface only. It is drawn in code (`img/mark.svg`, inline SVG in the nav).

## Colors

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--umbra` | `#120d08` | page ground, warm black | |
| `--umbra-2` | `#1b140d` | raised surface | |
| `--ink` | `#f6ecdc` | text on umbra | 16.4:1 |
| `--ink-2` | `#c9bba6` | secondary text | 9.6:1 |
| `--ink-3` | `#9a8b76` | tertiary text, footnotes | 5.6:1 |
| `--sun` | `#f2a51c` | saffron: accents, focus ring, eyebrows | 9.4:1 on umbra; never text on a light ground |
| `--sun-deep` | `#c97c06` | pressed states | |
| Shade ground | `#7a4214` → `#55290b` → `#2a1405` | the shade under the tree (Shade OS sections) | body `#ead9c0` 9.6:1, saffron eyebrow 6.1:1 on `#55290b` |
| Light | `#fff8e4` → `#ffe4a6` → `#ffbe68` | pinhole crescents, warm-white at their brightest | decoration only |

Finishes (Blender, linear): **Noon** warm white satin `(0.70, 0.668, 0.60)`, **Dusk** mango orange satin `(0.80, 0.33, 0.035)`, **Umbra** near-black satin `(0.0105, 0.0092, 0.0082)` at roughness 0.3. The ring is the same gold on all three `(0.88, 0.64, 0.34)`, brushed radially.

Never: solid blue, a sci-fi palette, neon, cold greys.

## Typography

One family, Instrument Sans (variable, SIL OFL 1.1, self-hosted `fonts/instrument-sans-normal.woff2`, weight 400–700, width 75–100%). The voice changes by width, not by a second family.

- Display: weight 600, width 78–80%, tracking −0.035em, leading 0.9. Hero `clamp(3rem, 7vw, 7.2rem)`.
- Body: 1.0625rem / 1.55, weight 420. Large body (`.body-l`) for section intros.
- Eyebrows: saffron, small, sentence case, never all caps.
- Numbers are tabular wherever they count (readout, countdown, lock-screen clock, spec list).

## Layout & Spacing

- Side padding `--pad: clamp(1.25rem, 4.6vw, 4.5rem)`; sections `clamp(4rem, 8vw, 7rem)` to `clamp(6rem, 13vw, 11rem)` top and bottom.
- Nav: a full-width shade bar 64px tall that gains glass on scroll; a Menu button below 760px.
- Two-column sections stack below 900px; the handset then sits under its words.
- Everything inside the handset screen is sized in container units (`cqw`) so the lock screen scales as one object.

## Elevation & Depth

Depth comes from light, not from boxes.

- The hero is a perspective ground plane: Blender sun and shade passes of the phone, relit in a fragment shader with the pinhole crescents rendered into a half-float buffer.
- Glass (Shade OS): `rgba(255, 246, 232, 0.14)` fill, 1px `rgba(255, 246, 232, 0.26)` edge, `backdrop-filter: blur(5cqw) saturate(1.35)`. The crescents move behind it.
- The handset's only shadow: `drop-shadow(0 40px 50px rgba(20, 8, 0, 0.6))` on the body render, so the glare layer can still blend.
- No card grids with drop shadows; no floating pills.

## Components & States

- **Hold (hero):** rest → holding → total → after. Mouse: hold anywhere on the hero. Touch: hold the button (the page still scrolls). A tap under 280 ms latches. Space or Enter on the button; Escape lets go. A live region reads the coverage ("Sun covered 77%"). At totality the button says "Keep holding" until the push-in has nearly arrived (zoom past 0.8, about a second, so "Let go" comes some three seconds into the hold), and only then "Let go", so everyone sees the steady corona; while it is held there the headline steps aside for one word, "Totality." (the `h1` stays in the document). The readout also keeps the time under the tree in Luxor, Egypt summer time: 12:48 at rest, 13:03 at second contact, six minutes of totality, then back out at the moon's real pace.
- **Module callouts (landing, 1200px and up):** the three specs sit along the top of the macro as dark glass labels, with 1px leader lines and saffron dots on the ultra-wide, the ring and the main camera. The lines are an SVG in the image's own coordinates (`preserveAspectRatio="xMidYMid slice"`, matching `object-fit: cover`); the labels follow the same crop through container units. Below 1200px they are a plain list under the copy.
- **Horizon (landing):** a 360° strip painted in code, far to near (`tools/horizon/paint.js`): sky with lit cloud bars, low hills in haze (blur 2.4px), the Theban hills and el-Qurn (1.7px), the far bank, palms and Karnak (1.1px), the Nile reflecting all of it in ripple slivers, then near trees, flat roofs with water tanks and rebar, reeds and people (0.6px), with halation (a blurred copy screened at 30%). It is baked once in headless Chrome (`tools/horizon/make.mjs`) into two WebP strips, 1150 and 760px tall at 6.6:1, because painting 7 megapixels in the page stalled a throttled phone for over 300 ms. On the page two copies sit side by side in a track the compositor slides (`translate3d`), so turning it paints nothing; a 256px grain tile screened over it gives the look of a three-second exposure. The strip is fetched and decoded after load, long before anyone scrolls to it. Under it: one plain caption (no shutter, aperture or ISO readout) and a compass tape that slides with the view; the first time the view comes into sight it swings a few degrees and settles (not with reduced motion). That is the whole cue to drag. A mouse press is cancelled and nothing in the view can be selected or dragged, so a drag can never carry the strip out of the page.
- **Finishes:** a tablist with roving tabindex, arrows, Home and End; images crossfade inside a round mask.
- **Explode (Design):** a button whose name changes, "Take it apart" / "Put it back" (so no `aria-pressed`, which would contradict the name); opens once by itself on first view unless motion is reduced. When open, numbered pins with leader lines sit on a flat layer over the tilted drawing (so the 3D never squashes them), and a numbered legend lists the five parts beside it, or under it on narrow screens.
- **Pinhole lab (Camera):** from 900px the lab fills the screen: the words top left in the shade, the measured spot in the middle, the three labelled ranges with `<output>`s and a polite live reading in a glass dock bottom right. Below it the ultra-wide frame (kept as it was), then one sample frame for the main camera and a plain spec sheet for the three cameras.
- **Lock screen (Shade OS):** built as a real system screen: a status bar clear of the front camera (place, signal, wi-fi, battery, one filled glyph style), a photograph for wallpaper, a live eclipse card (app row, bitten sun, countdown, progress track), one notification, the clock at the bottom left, a home bar. One type scale in `cqw` (status 3.9, labels 3.4, body 3.9, titles 4.3 at 600), one card radius (5.2cqw). Leaf, Canopy and Shade are shown as components in use (a timer and next song, a brightness slider and toggles, a message thread) on a photograph. The countdown thins every crescent as the bite grows; at "Totality now" the section's ground, the screen and its crescents go dark for six seconds and the clock turns corona white. The totality dark mode (`.handset.dim`) is the same screen held at totality: a black sun in a white ring, notifications waiting, the clock a dim amber glow.
- **Next page (`.pager`):** a full-width link, saffron "Next:" label, display-size title of the next page, a round arrow that fills saffron on hover.
- **Corona (hero shader):** K-corona falling steeply off the ring, four helmet streamers that taper and bend toward the sun's equator with height, fine plumes over the poles only. The ring at totality is brushed gold, dark on its flat top, with a white-gold shoulder on the inner edge catching the corona, a thin chamfer and one specular streak that slides with the push-in. The black glass moon carries a faint Fresnel reflection of the corona toward its rim and a bright bevel line; the lens glass stays near black with a thin reflected arc of corona at its edge. Before totality the phone is glass in shade: warm and dim where crescents fall on it, white-gold only on the ring and the lens, with a soft sheen along its rounded edge. v3 realism: the satin back mirrors the sky through the canopy as one broad gradient with faint handling marks and a few dust specks that show only in direct light; the polished chamfer keeps one crisp line all the way round; at totality the frame keeps a thin warm line from the horizon glow, the back a dim sky-to-orange gradient, and the ground stays a shade lighter than the phone so the outline never sinks. Side keys are pills 0.42 mm proud with round ends; the camera key is near flush (`tools/phone/build_phone.py`, hero and front passes re-rendered).
- **Layered depth (landing, next eclipse):** three planes at three speeds, set by `js/site.js` from `data-depth` and `data-drift`: the corona far off and slow, a hazy far bank drifting right to left, a darker near bank drifting faster; the words stay put. No transforms when motion is reduced.
- **Hero caption:** one line beside the phone says what the picture is.
- **Adaptive quality (hero):** the crescent buffer drops resolution in steps when frames run over 20 ms, goes back if a drop does not help, and steps up again (at most three times) after five seconds of headroom.
- **Focus:** 2px saffron outline, 3px offset, on every interactive element. Targets are at least 44px.

## Do's and Don'ts

Do:
- Keep every light effect physically true: pinhole crescents all bitten the same way (moon offset `(-0.62, 0.78)`), image size = distance / 108, the diamond on the main lens.
- Keep the climax to one bead and the flash budget under three a second: release ramp 1.05/s, glint decay 1.6 s, bloom pump ×0.45, the diamond only after 400 ms of totality and never within 1.6 s of the last one.
- Honour reduced motion: the hero becomes a still frame you can still step through, the dapples and tickers stop, the exploded view stays shut until asked.
- Keep sound off until the visitor turns it on.

Don't:
- Slice fruit, make the phone a stone, raymarch a fruit, headline thinness, spread finishes like ripening, bend liquid through glass lenses, use warm off-white paper with dark ink, Mona Sans, a single floating glass nav pill, a lone lens in a top corner, a flat-floored bite on the left, or a share card made from the reveal.
- Drive the landing page with a scroll-scrubbed frame sequence.
- Use Apple marks, fonts, copy or imagery; put a logo on the phone; copy an iOS lock-screen layout.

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
