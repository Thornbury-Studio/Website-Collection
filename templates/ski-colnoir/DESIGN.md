---
name: COL NOIR
description: A freeride mountain whose site is its daily avalanche bulletin
colors:
  paper: "#f5f6f4"
  paper-dim: "#ecefec"
  ink: "#16181a"
  muted: "#667074"
  hair: "#d5dad7"
  red: "#d8272c"
  danger-1: "#4f9d5b"
  danger-2: "#e9c531"
  danger-3: "#ee8b2c"
  danger-4: "#d8272c"
  danger-5: "#1a1a1a"
typography:
  masthead:
    fontFamily: "Archivo, Helvetica Neue, sans-serif"
    fontSize: "clamp(2.6rem, 9.2vw, 8.6rem)"
    fontWeight: 900
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  section:
    fontFamily: "Archivo, Helvetica Neue, sans-serif"
    fontSize: "clamp(1.5rem, 3.4vw, 2.6rem)"
    fontWeight: 850
    lineHeight: 1.1
    letterSpacing: "0"
  stat:
    fontFamily: "Archivo, Helvetica Neue, sans-serif"
    fontSize: "clamp(2rem, 4.2vw, 3.4rem)"
    fontWeight: 250
    lineHeight: 1
    letterSpacing: "0"
  body:
    fontFamily: "Archivo, Helvetica Neue, sans-serif"
    fontSize: "clamp(1rem, 1.35vw, 1.15rem)"
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: "0"
  label:
    fontFamily: "Archivo, Helvetica Neue, sans-serif"
    fontSize: "13px to 14px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0"
  data:
    fontFamily: "Chivo Mono, Cascadia Mono, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: "0.12em"
rounded:
  none: "0px"
spacing:
  gut: "clamp(18px, 4vw, 56px)"
  section-y: "clamp(40px, 7vh, 84px)"
components:
  button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.data}"
    rounded: "{rounded.none}"
    padding: "15px 28px"
  button-hover:
    backgroundColor: "{colors.red}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "14px 22px"
  input-field:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "12px"
---

# COL NOIR design system

## Overview

A fictional high-alpine freeride ski resort whose home page is its **morning
mountain report**: new snow, weather, avalanche danger, lifts and the
patrol's notes, laid over full-bleed 4K mountain footage. The governing
mechanism is the deterministic per-date mountain model (`js/model.js`): every
number on every page (snowfall, depths, temperatures by lapse rate, wind,
danger ratings, lift states, area access, pass prices) derives from it. New UI
must read from the model, never invent a value.

**The model keeps the numbers consistent; the words make them clear.** A
human review (7/10) marked the first version down for labels that looked
designed but told a visitor nothing ("NEW 24 HOUR", "DGR4", "N56 km/h",
"Fig. 3", red 01/02/03). Consistent data is not the same as clear data. Every
label on this site is written for someone who has never skied here.

## Plain-language rules

1. Every label is in plain sentence-case words a first-time visitor would use:
   "New snow since yesterday", not "New · 24 h".
2. Every number carries a unit and a meaning: "Avalanche danger 4 of 5
   (high)", "Wind at the top, blowing from the north" + "56 km/h",
   "An adult day lift pass: CHF 72".
3. No abbreviations or codes without the full words: lifts are "Crête chair",
   not "TS Crête"; compass points are written out ("north-west") wherever a
   visitor reads them. Single letters stay only on the compass diagrams.
4. No section numbers and no "Fig. N" plates. A section title plus, where it
   helps, one plain aside or lead line saying what the section is for.
5. A caption stays only if it says something true and useful about today
   ("Fresh snow since yesterday: 12 cm", "Lifts running now: 5 of 7").
6. Show the resort's height range once, with a label, in the hero sentence
   ("Skiing from 1 840 to 3 260 m"). Never as a bare chip in the header.
7. Words over jargon: "mountain report", not "bulletin"; "ski areas", not
   "sectors"; "stopped for wind", not "wind hold". Navigation reads
   Today / Ski areas / Lift passes.

## Color

Glacier paper ground, hard ink, and **one Swiss red** (`--red`) for document
structure (masthead tick, rules, active-nav underline, noted bars) and action
hover. The European danger-scale colors (`--d1…--d5`) are the only other
chroma and appear **exclusively as data** — scale steps, day-strip dots, state
dots — never as decoration. Level 5 renders as ink outlined in red. Footage
bands carry the site's visual chaos; the paper stays disciplined.

## Typography

Archivo variable carries the site: width 125 / weight 900 uppercase for
mastheads and band quotes, weight 850 / width 118 for section titles, weight
250 for big stat numerals, 400 for prose, and the `label` style (13-14px,
sentence case, muted) for every stat label, aside, caption, chip, lift state,
form label and error. Chivo Mono is kept for a few things that really are
codes or controls: navigation, buttons, the sound toggle and the pass number.
Tiny uppercase mono micro-labels are not used for information; a stranger
cannot read them.

## Layout & structure

A sticky masthead (ink border) with the wordmark only, a one-line strip that
says what the page is for today ("Mountain report for Sunday 6 December",
"Lifts running: 5 of 7"), then sections inside a 1290px grid with
`.sect-head` rows (title + optional plain aside; on narrow screens the aside
drops under the title). `.sect-lede` adds one sentence under a title when a
visitor needs to know what a block is for (the 3D map). Full-bleed `.band`
footage sections break the page between chapters; each has a sentence-case
caption that states a fact about today, sitting on the paper ridge at its
foot (see Motion). Diagrams live in bordered `.diagram` figures with a
caption that explains how to read them. Mobile gets a fixed bottom tab bar
instead of the masthead nav.

## Motion

Quiet by report standards, loud by data: reveals rise 22px on the standard
`cubic-bezier(0.16, 1, 0.3, 1)`; the wind-hold dot pulses (the only blinking
element — it means something); snowfall falls on the page only when the model
says it is snowing, drifting at the model's wind angle; the WebGL massif
drifts slowly and obeys drag. `prefers-reduced-motion` stops all of it.

**Layered parallax on the footage bands.** Each `.band` has four layers that
move at different speeds while scrolling, back to front: the footage
(`.band-bg`, 24% taller than the band, lags the page), a translucent far
ridge (`.ridge-far`), a solid paper near ridge with the caption
(`.ridge-near`, the fastest, and the soft edge where footage meets the page),
and the band quote (`.band-fg`). `U.parallax()` in `js/ui.js` writes one
custom property, `--p` (-1 to 1), per visible band on scroll inside
`requestAnimationFrame`; CSS turns it into `translate3d` transforms. All
layers are absolutely positioned and oversized from the first paint, so
there is no layout shift. Under `prefers-reduced-motion` (checked live) the
script stops and the CSS pins every layer.

## Signature pieces

- **The massif** (`js/massif.js`): procedural heightfield rendered as ink
  contour lines on paper in raw WebGL — the bulletin's map standing up.
  Sector hover highlights its band in red.
- **Value-true SVG figures**: depth bars, wind rose with lee-octant shading,
  danger-by-band pyramids, aspect roses — all drawn from model numbers.
- **The pass card** (`js/passes.js`): canvas-rendered day pass with a seeded
  gate matrix; wallet persists in `colnoir.passes.v1`.
- **Model-driven audio**: wind ambience gain follows the model's wind speed;
  a howl layer enters above 55 km/h; the gate beep is synthesized.

## Do / Don't

- Do derive every new number from `CN.build(date)`, and give it a unit and a
  plain-words label before it reaches the page.
- Do run the human test on every new label: would a first-time visitor read
  it as information, or as decoration? Decoration goes.
- Don't add section numbers, "Fig. N" plates, `///` separators or bare
  measurements as ornament.
- Do keep danger colors as data and red as structure/action; never mix roles.
- Don't add rounded corners, shadows, or a second accent; depth comes from
  ink rules and footage, not elevation.
- Don't blink anything except a live hold state.
