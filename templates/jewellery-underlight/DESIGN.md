This project inherits C:\School\Personal\Company\DESIGN-SYSTEM\DARK.md. Below are this project's own tokens and brand-specific rules.

# DESIGN.md — Underlight

## Overview & Identity

**Concept, in one sentence.** Underlight is a Singapore jewellery house that cuts stones for the light they throw onto whatever lies under them, and on this site the visitor holds the lamp.

**The physics it rests on (all true).** A cut transparent stone bends the light that passes through it. Under the stone, inside its shadow, that bent light gathers into small bright shapes (opticians call them caustics), and because each colour bends by a different amount, some of it arrives split into spectral flecks (jewellers call this fire). The light a stone throws only shows where there is shadow for it to land in.

**The unstated need behind "a masterpiece to get people looking".** A still photograph cannot sparkle. Sparkle only exists while the light or the eye is moving, so every jeweller online is reduced to the same dead, white, glossy picture. What makes a stranger stop scrolling is light that moves on their own screen because they moved. And the deeper need: nobody can judge a stone through a screen, so the house's honest answer is not a cart but a private viewing under one lamp. The site sells the viewing.

**How the concept carries every page.**
- Landing (`index.html`): it opens in the dark on one real round stone standing on a black mirror, filmed in 4K on a turntable (the footage's black screened into the slate). The pointer turns it: where the pointer sits across the hero is how far the stone has turned, frame by real frame, so its flashes and its colours come and go under the visitor's hand (`tools/turn.py` cuts the clip, takes the dust off the stone frame by frame, takes the lamp's pink cast out of its mid tones, and gives it a key frame every four, so any frame can be shown at once; over the whole turn the stone stays clear of the header and of every line of type). On load it comes round once on its own, then rocks slowly to and fro, as a hand turning it would; a finger dragged across it turns it on phones, and tilting does where the browser allows it without asking. A short line under the headline says so, and fades once a hand has turned it. Below it, on paper, "Where the light goes": one real photograph of a round stone on white card, its shadow holding a star of caustic light and a rainbow running out of it, set beside the physics that makes both. The photograph is split into the stone and the light it throws (`tools/relight.py`: the card is flat-fielded, then whatever is darker than the card and whatever is brighter become two layers). Here the pointer is the lamp: the shadow, the star and the rainbow swing round the stone on the plane of the card (at most 18° either way, so the shadow stays under the stone as the photograph has it), longer when the lamp is further off, and the stone turns by the same angle. Left alone, the light drifts like a hand-held lamp. So the landing shows both halves of the concept in order: the light a stone sends back to the eye, then the light it throws onto what lies under it.
- Product (`band.html`): The Band in one full, real photograph (hard light, white ledges), never cut out, starting below the header so the nav always sits on paper. The pointer is a lamp over the ledge: the photograph falls off into slate shade away from it (multiply, so where the lamp is nothing changes); left alone, the lamp drifts. Scroll then shows the same band under three other lights, each new photograph sweeping in across the last the way a lamp moves across a table (if the scroll comes to rest part-way through a sweep, it eases on to the nearer light, so two photographs are never left half and half), and the reason a band set all the way round always has a stone facing the light. Here the photographs sit left and the words right, the reverse of the opening. Then "made once, to your size" set over a full-width playing loop of real bench footage (a file working a gold ring's shank; the copy says it is another ring on the same bench).
- Third page (`viewing.html`): the private viewing. A dark room and one lamp; the pointer (or a finger) is the lamp: a warm pool of light falls where it points, and the rest of the room stays dim. Left alone, the lamp sways slowly over the ring. The ring only throws fire while the pool of light is on it. How a viewing works is told as prose, not numbered steps. Then a full-width playing loop of a loupe held to a ring carries one line on why the salon uses a single small lamp. The enquiry sits on the page white, a plain `mailto:` link, the heading left and the ask right (the band page's enquiry is a single column, so the two endings differ).

**What it must never become.** A shop. No cart, no prices invented on the page, no counters, no numbered steps, no feature grid. The light effects are the decoration; nothing else is.

## Colors

One prime colour: **Shadow** — the cool slate of a shadow on white paper. Everything else is page white or real light.

| Token | Value | Use |
|---|---|---|
| `--paper` | `#F6F6F3` | Page white, and the card under the landing's second stone: the photograph is rebuilt on this colour, so the card and the page are one surface. Kept just under pure white so the light it throws can read brighter than the page (only the brightest star tips clip). |
| `--shadow` | `#1C2230` | The prime colour. Type on paper, and the only colour allowed in large areas besides white (the landing hero, the lamp table, the viewing room, the footer). |
| `--ink-2` | `#4F5666` | Secondary type on paper. |
| `--on-shadow` | `#F6F6F3` | Type inside shadow. |
| `--on-shadow-2` | `#A9B0BF` | Secondary type inside shadow. |

Spectral colour exists only as light: in the photographs, and drawn by the WebGL layer over dark photographs (never a flat fill, never a gradient background). Gold and stone colour come only from the photographs.

**Contrast (WCAG 2.x, computed).** `--shadow` on `--paper` 14.68:1. `--ink-2` on `--paper` 6.79:1. `--on-shadow` on `--shadow` 14.68:1. `--on-shadow-2` on `--shadow` 7.31:1. On the landing hero every line sits on plain slate: the stone and its reflection never pass behind type at any turn, so the headline and the two small lines measure 14.68:1 at 1440, 1280 and 390 wide. On the viewing hero, measured with the lamp's pool right behind each line: 6.4:1 or better (on phones the words sit on a slate scrim at the foot of the beam). Text set over a playing film sits on a gradient of shadow on the side the copy is on, measured against the brightest frames of the loop: 6.9:1 or better for every line (band) and 12.9:1 (viewing). On phones the copy moves below the film onto plain shadow.

## Typography

- **Spectral** (Production Type, SIL OFL 1.1, no Reserved Font Name) for display and body. Weight 200 for display, 300 for reading, 300 italic for the few spoken lines. It is a screen-first serif with sharp, small serifs that read like facet edges at large sizes.
- **Instrument Sans** (variable, SIL OFL 1.1) for the wordmark (wide-tracked capitals) and small labels only.
- Display: `clamp(2.5rem, 5.6vw, 5.4rem)`, line-height 1.02, tracking -0.012em, balanced wrapping. Body: 1.125rem / 1.6, max 34em. Labels and links: Instrument Sans 0.75-0.8125rem, tracking 0.14-0.22em, uppercase.
- Never centred hero headlines in a sans; never Inter, Roboto or Space Grotesk.

## Layout & Spacing

- 12-column grid, 24 px gutters desktop, 16 px phone; outer margin `clamp(20px, 5vw, 72px)`.
- Sections are full-viewport scenes with one idea each; copy sits in narrow columns placed off-centre so the light has open white to land on.
- Spacing scale: 8, 16, 24, 40, 64, 104, 168 px.
- Grid rule from PATTERNS.md: if any child of a grid is placed, every child is placed (column and row).

## Elevation & Depth

There are no drop shadows, cards or glass. Depth comes from three layers only:
1. The page (paper or shadow).
2. Real footage or photographs: either graded so their backdrop is exactly the page colour and they sit in the page rather than on it (the turning stone, the card), or full-bleed films that fill the width of the window.
3. The light layer: one fixed, full-viewport WebGL2 canvas, `pointer-events: none`, drawing thrown light over dark photographs only (the landing's lamp table and the viewing room). Each stone's light is clipped to its own photograph, stays within a few stone-widths of it, and fades to nothing near any block of words in the stone's section, so no fleck ever lands on type. It is never drawn on white or over the turning stone: there, the light is the real light in the footage and the photograph.

## Components & States

- **Wordmark**: UNDERLIGHT in Instrument Sans, 0.32em tracking. Top left, links home.
- **Nav**: two text links (The Band, A viewing); the wordmark is the way home. Current page underlined with a 1 px rule. The footer repeats them in the same tracked capitals. Focus: 2 px outline in the current text colour, offset 4 px.
- **Tilt button** (phones whose browser asks permission for motion, i.e. iOS Safari): "Tilt to move the lamp" on the viewing hero, in tracked capitals inside a 1 px outline, so it reads as a control, not a link. On the landing a finger dragged across the stone turns it, and one dragged across the card moves the lamp; tilt is used where the browser allows it without asking. Left alone, the stone rocks and the lamp drifts slowly on their own.
- **Enquiry**: `mailto:` links with a prefilled subject (and on the band and viewing pages a short prefilled body). No forms, no backend. One button per page, a filled slate bar with an italic Spectral label; the rest are text links.
- **Text links** ("Ask to see it", "See The Band"): Spectral 300 italic, 1.125rem, underlined 1 px; on hover the underline drops a little further from the words. At least 44 px tall.
- **Touch targets**: at least 44 × 44 px.
- **Reduced motion**: no video playback (landed frames are shown as stills), no Lenis, no scroll-scrubbing, no sticky scenes. The landing stone shows its first frame, and its film is only fetched once a hand reaches for it (as it also is with saved data); the pointer may then turn it, but nothing turns on its own; the card shows the photograph as taken (the pointer may still move the lamp); the bench loops stay posters; the band's opening lamp stays put; the band's three lights sit side by side; the viewing lamp stays still on the ring. The light layer draws one still scatter of fire per stone so the story still reads.

## Do's and Don'ts

- Do let every effect be light a real stone could throw. Don't add UI animation that is not light.
- Do keep every number true: optics constants, the karat of gold and what it means, the sun's apparent size, and the count of photographs shown. Don't add counters, step numbers, stats or scroll percentages.
- Do use only real footage and photographs (Pexels licence, credited in IMAGE-CREDITS.md). Don't generate, model or draw a ring, a pendant or a cut stone in WebGL, SVG or canvas.
- Do grade footage so its backdrop equals the page colour. Don't put text on ungraded footage.
- Do render the WebGL layer only while a light source is on screen and something changes; cap DPR at 2 (1.5 on phones); rebuild on `webglcontextrestored`.
- Don't show a flat single-colour area larger than a line of type unless it is paper or shadow.
