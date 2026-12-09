This project inherits ../../../../Design-System/DARK.md (verify it resolves). Below are this project's own tokens and brand-specific rules.

(On BENCH that path resolves to `D:\Company\Design-System\DARK.md`.)

# Pilates Motiv: concept rebuild

## Overview & Identity

A direct upgrade of pilatesmotiv.com, a boutique Pilates studio at 195A East Coast Road, Singapore. Same pages, same words, same sage circle logo, same cream ground and serif headings, so the owner recognises it as theirs. What changes: a booking path on every screen, classes and packages that can be read in one pass, and the studio's own photographs given room.

**The one idea: light through the curtains.** Every photograph the studio has is lit by its white-curtained windows. The site is built around that: a cream ground, the photographs stacked in layers that drift at different speeds (layered parallax in the home hero and in each page head), and a pinned "Inside the studio" film where scrolling walks the photographs sideways on wide screens. On phones and with reduced motion the film is a native swipe row.

**Photograph reuse is deliberate.** The studio has about twenty usable photographs. Some appear on two pages (for example `reformer-pole` in the home film and the Classes header, `class-leg` on Classes and Schedule) because there is no more real material, and generating or stock-sourcing studio photos would misrepresent the business.

## Colors

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `--cream` | #fdfbf4 | page ground (their cream, warmed) | |
| `--linen` | #efeae0 | bands (their contact band), footer | |
| `--sage-mist` | #dfe6dc | tinted panels | |
| `--sage` | #83a289 | logo green; rules only | 2.7:1 on cream, never text |
| `--sage-deep` | #44604c | buttons, links, labels | 6.7:1 cream, 5.8:1 linen, 5.5:1 mist |
| `--ink` | #2e2a26 | body text | 13.8:1 on cream |
| `--ink-soft` | #5c524c | secondary text | 7.3:1 cream, 6.3:1 linen, 6.0:1 mist |
| `--clay` | #74262c | their "Back to top" maroon; focus ring | 9.9:1 cream; cream ring on the green band |

No solid white anywhere. One dark band (`--sage-deep`) per page, for the booking call to action.

## Typography

- Headings: Cormorant Garamond 400/500, italic for the one emphasised phrase in the hero. Matches the serif headings on their Classes page.
- Body and UI: Raleway 400/600, which the live site already uses.
- Fluid scale `--step--1` to `--step-4` (clamp). Body 16 to 17.6 px, line height 1.65.

## Layout & Spacing

- Content width 1240 px, gutters `clamp(1.25rem, 4vw, 3.5rem)`; sections pad `clamp(4rem, 9vw, 8rem)`.
- Header is fixed. At the top it mirrors the old site (large logo centred, nav centred beneath, socials left, Book a class right); once scrolled it becomes one 76 px row with the logo left. `body` keeps the full header height so nothing jumps.
- Breakpoints: 1024 px (three-up grids go two-up), 860 px (single column, menu button), 640 px (price tables become stacked rows).

## Elevation & Depth

- Depth comes from layering photographs, not from shadows on cards. Only the hero photographs carry a soft shadow.
- `[data-depth]` sets each layer's parallax speed (GSAP ScrollTrigger, scrubbed). Hero: back -0.12, main 0.06, front 0.22.
- Radius 6 px on photographs and cards; buttons are pills; the hero's front photo is a circle, echoing the logo and the old site's round gallery.

## Components & States

- **Buttons:** filled sage-deep pill (primary: Book) and outline pill (secondary). Hover darkens to ink; focus shows a 3 px clay ring. Minimum height 44 to 48 px.
- **Sweat level:** the old site's unlabelled drops, now with "Sweat level n of 3" beside them. Explained once, on the row, nowhere else.
- **Class index (home):** a list, not cards; each row links to the class on the Classes page.
- **Private options (home):** one photograph beside a ruled list; intro packages are ruled columns of type, not boxed cards.
- **Studio film (home):** six photographs; on wide screens the pin lasts half the track's travel so it stays short.
- **Price tables:** real `<table>` with row headers; on phones each row stacks with inline labels. No bars or extra figures; the per-class price says it.
- **Reveal:** `[data-reveal]` fades in once on scroll. Content is hidden only when JS and motion are both on, and a timer reveals anything the observer missed.

## Do's and Don'ts

- Do keep every price, validity line and booking link identical to the studio's own (see SOURCE-MAP.md).
- Do send all booking to the Vibefam pages; this site never takes payment or posts a form.
- Don't add testimonials, instructor names, opening hours, timetables or numbers the studio has not published.
- Don't use the logo green for text; use `--sage-deep`.
- Don't number sections or add chips; the only numbered list is the real three-step booking process.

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
2. Read this repo's own DESIGN.md AND ../../../../Design-System/DARK.md
   (on BENCH: D:\Company\Design-System\DARK.md; the company-wide dark
   taste system). Treat both as hard constraints.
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
