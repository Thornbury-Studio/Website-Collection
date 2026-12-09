This project inherits ../../../../Design-System/DARK.md (verify it resolves). Below are this project's own tokens and brand-specific rules.

Resolves from the main checkout `D:\Company\Websites\Website-Collection\templates\exp-salon5\` to `D:\Company\Design-System\DARK.md` (checked). Absolute path on BENCH: `D:\Company\Design-System\DARK.md`.

# Salon5 concept: design notes

## Overview and identity
A direct upgrade of https://www.salon5.net for Salon5, a boutique hair salon and head spa at 231 Joo Chiat Road, Katong. The owner must recognise it at once as their own site, improved. So the brand stays exactly theirs: the teal-and-orange logo, the cream ground, olive uppercase headlines, sage colour blocks, brown buttons, peach offer panels, Wix Madefor type and the small underlined serif links. Same seven nav items, same pages, every price.

**The one idea:** walk through the door at 231. The site opens on the salon's own film (shop sign, red-curtained door, styling wall, colour chart), and the pages keep returning to real rooms and real hair, layered so the photos sit at different depths as you scroll.

**The one standout interaction:** the hair length chooser on Services. The old site hid the length chart in a pop-up image while 40 price lines quoted four lengths each. Now the visitor picks Short, Medium, Long or Extra long; a band slides over the salon's own length-chart photo to show where that length ends, and every length-priced table steps back to that one column. It answers the visitor's real question ("what will I pay?") in one tap.

## Colours
All sampled from the live site, plus one darker brown for the footer.

| Token | Hex | Role | Contrast |
| --- | --- | --- | --- |
| `--cream` | #f8f6f3 | Page ground (never pure white) | |
| `--paper` | #ede9e1 | Second ground for alternating sections | brown text 9.10:1 |
| `--olive` | #6a6a3a | Headlines | 5.21:1 on cream |
| `--olive-deep` | #5c5c30 | Current nav item, captions | 6.43:1 on cream |
| `--sage` | #999c68 | Colour blocks (team, rituals, recent work) | |
| `--sage-ink` | #3e2816 | Everything smaller than a heading on sage: body text, h3 titles (head spa steps, team names, ritual names), work captions, the outline WhatsApp button text and border | 4.81:1 on sage |
| `--brown` | #52361f | Body text, buttons, headings on sage | 10.21:1 on cream; 3.83:1 on sage, so on sage it is used only for h2 headings (large text, 3:1 rule) |
| `--brown-night` | #3a2a1c | Footer ground | cream text 12.74:1 |
| `--peach` | #e3c4b1 | Offer panels | brown text 6.71:1 |
| `--muted` | #6b5640 | Secondary text on cream and paper; never on sage (2.41:1) | 6.42:1 on cream |
| `--focus` | #3a2a1c | Focus ring, 3 px with offset; cream ring in the footer | 12.74:1 on cream, about 4.8:1 on sage |
| kicker orange | #9a4f17 | "New service" label, combo names | 5.55:1 on cream |
| footer labels | #c9cba3, #e3c4b1 | Footer headings, base line | 8.22:1 and 8.38:1 on footer ground |

## Typography
- Display: Wix Madefor Display 500, uppercase, tight leading, in olive. The live site's own headline face (OFL).
- Text: Wix Madefor Text 400/500 (OFL).
- Links: Libre Baskerville, small, uppercase, underlined. Stands in for the live site's Century Schoolbook links, which are not freely licensed.
- Sizes: h1 clamp(2.6rem, 6.2vw, 5.4rem); h2 clamp(2.1rem, 4.6vw, 4rem); body 17 px; prices use tabular figures.

## Layout and spacing
- Content width 1240 px, gutter clamp(20px, 4vw, 64px), section rhythm clamp(72px, 10vw, 140px).
- The live site's two-column "big heading left, paragraph right" pattern is kept as `.split`.
- Photo plus colour block pairs (`.film-block`, `.offer`) echo the live site's photo-plus-sage panels.
- Breakpoints: 1120 px (nav collapses to a menu button), 820 px (splits stack), 640 px (price tables become stacked rows with labelled lengths).

## Elevation and depth
- Depth comes from layering, not shadows: a smaller photo framed in the ground colour overlaps a larger one (`.layers`) and the two drift at different speeds with GSAP ScrollTrigger (`data-parallax`, percent of the element's own height).
- One soft shadow only: the floating Book now button.

## Components and states
- Buttons: brown fill or brown outline, 48 px tall (44 px in the header). Hover darkens or fills.
- Nav links: underline grows on hover; current page keeps its underline (`aria-current="page"`).
- Floating Book now: below 1121 px only (the header button is always visible above that); hides when another booking button or the footer is on screen.
- Films: muted, looped, play only while on screen, never autoplay under reduced motion. With Data Saver on or a 2g/3g connection (`navigator.connection`) they stay on the poster until the visitor presses Play film. Both films have a visible Pause/Play button.
- Header: below 1120 px the menu button and the hidden menu apply only under `.js`; without JavaScript the links show as a wrapped row. The footer repeats every page link.
- Team: the six portrait cards on sage mirror the original site's Team layout on purpose, so the owner recognises the page.
- Length chooser: native radio inputs styled as tiles; checked tile turns brown; focus ring on the tile; status line is `aria-live`.
- Price tables are real `<table>`s with captions and row headers. Below 640 px each row becomes a small grid with the length printed above each price.
- Reveals: content is visible without JavaScript; with motion allowed, sections fade up once and any reveal still pending 1.2 s after load is forced visible.

## Do's and don'ts
- Do keep every price, name and line from the live site. Do not add prices, awards, reviews or staff details.
- Do show their real photos and film. Do not generate images or use stock.
- Do keep the live site's palette and type. Do not introduce new accent colours; the logo teal stays in the logo.
- Do keep links exactly: Fresha booking, wa.me/6587690955, enquiry@salon5.net, Instagram, Facebook, the spa card PDF.
- Don't put text over the hero film. The film fills the first screen edge to edge and the headline, address line and two buttons sit on a solid cream band below it (no dark wash).
- Don't number sections. The only numbered list is the head spa's real four-step process.
- Photo reuse is deliberate and limited: the door photo appears on Home (as "where to find us") and on one promotion; the stylist photos repeat between Home and Promotions because the salon has a finite set of its own photos.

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
6. Read the AI-slop research file named in DARK.md §4
   (`Websites/Case-Studies/AI-Slop_Research.md` under the company root).
   It lists the problems a human has marked down and how to avoid them;
   its examples are dated evidence, not references. Every label, number
   and caption must pass its "informational choice or AI design choice?"
   test.
```
