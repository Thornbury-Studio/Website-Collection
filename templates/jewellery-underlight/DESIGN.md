This project inherits C:\School\Personal\Company\DESIGN-SYSTEM\DARK.md. Below are this project's own tokens and brand-specific rules.

# DESIGN.md — Underlight

## Overview & Identity

**Concept, in one sentence.** Underlight is a Singapore jewellery house that cuts stones for the light they throw onto whatever lies under them, and on this site the thing under the stone is the visitor's own screen.

**The physics it rests on (all true).** A cut transparent stone bends the light that passes through it. Under the stone, inside its shadow, that bent light gathers into small bright shapes (opticians call them caustics), and because each colour bends by a different amount, some of it arrives split into spectral flecks (jewellers call this fire). The light a stone throws only shows where there is shadow for it to land in.

**The unstated need behind "a masterpiece to get people looking".** A still photograph cannot sparkle. Sparkle only exists while the light or the eye is moving, so every jeweller online is reduced to the same dead, white, glossy picture. What makes a stranger stop scrolling is light that moves on their own screen because they moved. And the deeper need: nobody can judge a stone through a screen, so the house's honest answer is not a cart but a private viewing under one lamp. The site sells the viewing.

**How the concept carries every page.**
- Landing (`index.html`): a real stone falls onto the white page and comes to rest with its real shadow. Its fire scatters across the screen and follows the pointer (phone: tilt, after an explicit tap). Scrolling walks you into the stone's shadow, where the same light turns into caustics.
- Product (`band.html`): one real ring, The Band. The pointer is the lamp; moving it walks the fire round the stones. Scroll turns the ring through real photographs taken from different angles.
- Third page (`viewing.html`): the private viewing. A dark room and one lamp; the pointer is the lamp, and it reveals the ring photograph only where its light falls. The enquiry is a plain `mailto:` link.

**What it must never become.** A shop. No cart, no prices invented on the page, no counters, no numbered steps, no feature grid. The light effects are the decoration; nothing else is.

## Colors

One prime colour: **Shadow** — the cool slate of a shadow on white paper. Everything else is page white or real light.

| Token | Value | Use |
|---|---|---|
| `--paper` | `#F6F6F3` | Page white. Kept just under pure white so thrown light can read brighter than the page. |
| `--shadow` | `#1C2230` | The prime colour. Type on paper, and the only colour allowed in large areas besides white (the shadow band, the viewing room). |
| `--ink-2` | `#4F5666` | Secondary type on paper. |
| `--on-shadow` | `#F6F6F3` | Type inside shadow. |
| `--on-shadow-2` | `#A9B0BF` | Secondary type inside shadow. |

Spectral colour exists only as light drawn by the WebGL layer (red through violet, never a flat fill, never a gradient background). Gold and stone colour come only from the photographs.

**Contrast (WCAG 2.x, computed).** `--shadow` on `--paper` 14.68:1. `--ink-2` on `--paper` 6.79:1. `--on-shadow` on `--shadow` 14.68:1. `--on-shadow-2` on `--shadow` 7.31:1. Text set over video or photographs sits on a plate graded to page white or to shadow, never on raw footage.

## Typography

- **Spectral** (Production Type, SIL OFL 1.1, no Reserved Font Name) for display and body. Weight 200 for display, 300 for reading, 300 italic for the few spoken lines. It is a screen-first serif with sharp, small serifs that read like facet edges at large sizes.
- **Instrument Sans** (variable, SIL OFL 1.1) for the wordmark (wide-tracked capitals) and small labels only.
- Display: `clamp(2.6rem, 6.4vw, 6.2rem)`, line-height 1.02, tracking -0.01em. Body: 1.125rem / 1.6, max 34em. Labels: Instrument Sans 0.75rem, tracking 0.22em, uppercase.
- Never centred hero headlines in a sans; never Inter, Roboto or Space Grotesk.

## Layout & Spacing

- 12-column grid, 24 px gutters desktop, 16 px phone; outer margin `clamp(20px, 5vw, 72px)`.
- Sections are full-viewport scenes with one idea each; copy sits in narrow columns placed off-centre so the light has open white to land on.
- Spacing scale: 8, 16, 24, 40, 64, 104, 168 px.
- Grid rule from PATTERNS.md: if any child of a grid is placed, every child is placed (column and row).

## Elevation & Depth

There are no drop shadows, cards or glass. Depth comes from three layers only:
1. The page (paper or shadow).
2. Real footage or photographs, graded so their backdrop is exactly the page colour and they sit in the page rather than on it.
3. The light layer: one fixed, full-viewport WebGL2 canvas, `pointer-events: none`, drawing thrown light above everything. On paper it draws soft spectral flecks; inside shadow the same flecks glow and caustics appear.

## Components & States

- **Wordmark**: UNDERLIGHT in Instrument Sans, 0.32em tracking. Top left, links home.
- **Nav**: three text links. Current page underlined with a 1 px rule. Focus: 2 px `--shadow` outline offset 4 px (on shadow: `--on-shadow`).
- **Light switch** (phone): a text button "Let the stone follow your hand" that asks for motion permission where the browser needs it. Without it the light drifts slowly on its own.
- **Enquiry**: `mailto:` links with a prefilled subject. No forms, no backend.
- **Touch targets**: at least 44 × 44 px.
- **Reduced motion**: no video playback (landed frames are shown as stills), no Lenis, no scroll-scrubbing. The light layer draws one still scatter of fire per stone so the story still reads.

## Do's and Don'ts

- Do let every effect be light a real stone could throw. Don't add UI animation that is not light.
- Do keep every number true: the only numbers are optics constants. Don't add counters, step numbers, stats or scroll percentages.
- Do use only real footage and photographs (Pexels licence, credited in IMAGE-CREDITS.md). Don't generate, model or draw a ring, a pendant or a cut stone in WebGL, SVG or canvas.
- Do grade footage so its backdrop equals the page colour. Don't put text on ungraded footage.
- Do render the WebGL layer only while a light source is on screen and something changes; cap DPR at 2 (1.5 on phones); rebuild on `webglcontextrestored`.
- Don't show a flat single-colour area larger than a line of type unless it is paper or shadow.
