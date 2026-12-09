This project inherits ../../../../Design-System/DARK.md (verify it resolves). Below are this project's own tokens and brand-specific rules.

Checked 2026-12-09: from `Websites/Website-Collection/templates/exp-art-of-pets/` that path resolves to `D:\Company\Design-System\DARK.md` on BENCH. It does not resolve from inside a `.claude/worktrees/...` checkout, which sits three levels deeper.

# Art of Pets Grooming School: concept demo

## Overview & Identity

Art of Pets is Singapore's longest-running grooming school (since 2005). It is also a grooming salon and an AVS-licensed seller of show-line Poodles and Bichons, run by KKF Master Groomer Park Sang Hun. Their Wix site holds everything (course fees, a 60-lesson syllabus, four rate cards, litters, success stories, show results, a shop) across 29 pages, but you have to dig for it.

This demo is a direct upgrade of the same business, not a rebrand. It keeps the same logo, photos, words, prices, links and the brand's charcoal bar, white type and turquoise. The job is to make it navigable:

- Three plain doors (School, Pet Salon, Puppies) plus Shop and Contact, each drop-down item with a one-line description.
- One page per thing a visitor comes for, with a sticky "on this page" bar on the long pages.
- Rate cards and fees as real tables. The salon's four rate cards sit behind a size picker. Long text (FAQ, terms, earlier litters, timelines) folds away.

The audience is in three groups: would-be groomers comparing courses, Singapore dog owners booking a groom, and families buying a puppy. Each sees their next step (Register, Book online, WhatsApp) without scrolling.

## Colors

Taken from the live site: charcoal header, white logo type, turquoise accents, pale pink and cream panels. The yellow is the live site's "we have moved" banner.

| Token | Value | Use |
|---|---|---|
| `--bar` | #1b1d1e | Header, footer, dark sections |
| `--ground` | #f5f3ef | Page ground (never pure white) |
| `--panel` | #fffdf9 | Cards, tables |
| `--ink` / `--ink-2` | #1d2122 / #4a5153 | Body text 14.9:1 / secondary 7.4:1 on ground |
| `--teal` | #34c3c8 | Brand turquoise: button fills, text on `--bar` (8.1:1) |
| `--teal-ink` | #0b6e72 | Turquoise for text and links on light grounds (5.5:1) |
| `--teal-deep` | #0e2223 | Text on a turquoise fill (7.5:1) |
| `--teal-wash` | #e0f3f3 | School section tint, table group rows |
| `--pink` | #f8e3e7 | Salon section tint |
| `--cream` | #f6efd6 | Puppies section tint |
| `--notice` | #f5c400 | "We have moved" band only |
| `--sold` | #8a3b2e | Sold and gone-home tags (6.6:1) |

Each part of the business has a tint (school turquoise, salon pink, puppies cream) so visitors can tell where they are. Turquoise is never used for text on a light ground: use `--teal-ink`.

## Typography

- **Nunito Sans** 400/600/700/800 for everything. The live site uses Avenir, which is paid; Nunito Sans has the same round, friendly geometry.
- **Great Vibes** only for the brand's script lines that already exist on the live site: "Live to Groom" and "We love puppies". Never for headings or body text.
- Headings 800, slight negative tracking, `clamp()` sizes (h1 2.1 to 3.5 rem). Body 1.0625 rem, line height 1.65, measure at most 68ch.
- Prices use tabular figures and stay right-aligned in tables.

## Layout & Spacing

- Content width 1200 px, gutters `clamp(18px, 4vw, 40px)`, sections `clamp(56px, 7vw, 96px)` vertical padding.
- Inner page hero: text left, photo right (stacks under 900 px). Home hero: a full-bleed photo with the headline panel overlapping its bottom edge.
- The page-nav bar sticks under the header on long pages and scrolls sideways on phones; scroll-spy marks the current section.
- Grids: `grid-3` and `grid-4` drop to two columns under 960 px; `grid-2` and `grid-3` go to one column under 620 px, `grid-4` under 420 px. Galleries use `auto-fill`.
- The header turns into a full-screen menu sheet under 1040 px.
- Tested from 360 to 1920 px with no horizontal overflow.

## Elevation & Depth

- Cards: hairline border (`--line`) or a 1 px bottom line. The only soft shadow is on hover of linked cards and on hero photos.
- Depth comes from slow GSAP ScrollTrigger parallax on hero and feature photos (`[data-speed]` inside `[data-parallax]`), 7% travel at most. It is switched off under `prefers-reduced-motion`, and the photos are simply static without JavaScript.
- The standout interaction is the salon rate finder: four dog-size tabs with breed photos, arrow-key navigation and deep links (`salon.html#large`). Without JavaScript all four tables show.

## Components & States

- **Buttons:** `.btn-primary` (turquoise fill, `--teal-deep` text), `.btn-dark`, `.btn-line`, and a WhatsApp variant with the glyph as a CSS mask. All at least 44 px tall, with a visible 3 px focus ring (`:focus-visible`: `--teal-ink` on light grounds, `--teal` on dark).
- **Nav drop-downs:** buttons with `aria-expanded`; open on click or Enter, close on Esc, outside click or focus leaving.
- **Rate finder:** ARIA tabs (`role="tablist"`, roving tabindex, Home/End/arrow keys).
- **Fold (`details.fold`):** FAQ, terms, earlier litters, timelines. A plus/minus marker; the summary is the heading.
- **Tables:** `.table-wrap` scrolls sideways on narrow screens; group rows in `--teal-wash`.
- **Shop filter:** `aria-pressed` buttons with a polite live region ("4 products shown"). Hidden without JavaScript, so all products show.
- **Tags:** small pills for Sold and Gone home, only where the live site says so.
- **Floating WhatsApp button:** bottom right, 56 px, the live site's general WhatsApp link.

## Do's and Don'ts

**Do**
- Quote the live site. Every price, date, name, title and claim must be traceable in SOURCE-MAP.md.
- Keep real links: Setmore booking, Google Forms, wa.link WhatsApp links, live store product pages, map.
- Use the business's own photos (ASSETS.md) at sizes their resolution can hold.
- Write labels that say what something is: "Small dogs", "Fees", "How to reserve".

**Don't**
- Invent prices, awards, staff, hours, testimonials or statistics, or round numbers into a "stat row".
- Add decorative numbering (01/02/03) or labelled numbers that carry no information. The steps in "How to reserve" are numbered because order matters.
- Use the old 479 Joo Chiat Road or 94 Guillemard Road addresses as current; the business moved to 40 Siglap Drive.
- Use the nano-bubble promo banner or other images with baked-in text as photos.
- Add analytics, third-party form posts or a password gate.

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
2. Read this repo's own DESIGN.md AND ../../../../Design-System/DARK.md (the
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

On BENCH the absolute path is `D:\Company\Design-System\DARK.md`.

## Source of the pages

The HTML pages are static. They were assembled once from shared header and footer partials by a scratch build script, which is not in the repo. Edit the HTML files directly.
