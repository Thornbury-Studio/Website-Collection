This project inherits ../../../../Design-System/DARK.md (verify it resolves). Below are this project's own tokens and brand-specific rules.

(From the main checkout at `D:\Company\Websites\Website-Collection\templates\exp-inugoya\`, the path resolves to `D:\Company\Design-System\DARK.md`. From a worktree under `.claude\worktrees\` it does not; use the absolute path there.)

# DESIGN.md: INUGOYA (concept demo)

## 1. Overview & Identity

INUGOYA is a boutique dog hotel, daycare and grooming & spa in a restored shophouse at 150 Joo Chiat Road. This is a **direct upgrade** of their Wix site for a private in-person demo: same five pages, same facts, same photographs, same logo, same black-and-beige palette and Cinzel titles. The owner should recognise it at once.

**Who it is for:** a dog owner in the east of Singapore deciding where to board their dog, book a daycare day or a groom. They want the price, the rules, and how to book.

**What changed, and why:**
- **Legibility.** The old site laid a dark wash over every photo and set thin text on top. Here the photos stay clear; text sits on solid black or beige, and only the hero carries a gradient, at the bottom, under the headline.
- **Prices in plain view.** Each service on the home page now ends with its real starting price. Grooming prices are one table by dog weight instead of six cards. Suites are listed with size, who they suit and price on one line each.
- **A booking route.** "Reservation" is in the header on every page; a three-step "How to book" (register, assessment test, pay in full) built from the old site's own rules; WhatsApp and the customer portal side by side on Contact; the registration form opens WhatsApp with the answers filled in.

**The one interaction:** *A day at INUGOYA* on the Hotel and Daycare pages. The old site's timetable is a list in a card. Here, as each hour scrolls to the middle of the screen its row is highlighted and the photo beside the list crossfades to INUGOYA's own picture of that part of the day: the dens at breakfast and night routine, a walk, dogs at play, Turbo asleep at naptime and lights out, the lobby at check-in. It uses only the real timetable and their own photos, and every row stays in the DOM as a plain list. On phones the photo is a short strip that sticks under the header and leaves with the last row; under reduced motion it swaps without fading.

**Layered parallax:** the home page keeps the old site's own composition (black section, title and text on the left, two staggered photos on the right, a wide photo band under them). The band drifts slower than the page and the two photos drift in opposite directions, so the three layers separate as you scroll. Page heroes and CTA bands drift gently. All of it stops under `prefers-reduced-motion`.

## 2. Colors

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--ink` | `#0d0c0b` | Black sections, body text on light | 15.8:1 on `--paper` |
| `--paper` | `#eee6dd` | Page ground (the old site's beige) | |
| `--blush` | `#f4eeea` | Light cards, form fields | ink 17.0:1 |
| `--sand` | `#e6cfc2` | Rose-sand cards (old site's card colour) | ink 13.1:1 |
| `--rose` | `#9c6868` | Accent fill (old site's submit button) | white on it 4.6:1; as a focus ring on `--paper` 3.7:1 |
| `--rose-deep` | `#7a4b4b` | Accent text on light | 5.8:1 on `--paper`; white on it 7.2:1 |
| `--ink-soft` | `#3a3431` | Secondary text on light | 9.9:1 on `--paper`, 8.2:1 on `--sand` |
| `--mute-on-dark` | `#cfc6bf` | Secondary text on black | 11.6:1 on `--ink` |
| focus ring on dark | `#f1d3c5` | Focus outline on black and over photos | 13.8:1 on `--ink` |

No other colours. Photos supply the warmth (wood, yellow walls).

## 3. Typography

- **Cinzel** 400 for titles, as on the old site. Its capitals-only design is the brand cue; keep titles short.
- **Noto Sans JP** 300 for ledes, 400 body, 500 for labels and prices. The old site used ExtraLight for body; 400 is used here so body text holds up on phones.
- Fluid scale `--step--1` to `--step-4` (0.84rem to 5.2rem). Prices use tabular figures.

## 4. Layout & Spacing

- Content width `min(100% - 2 * gutter, 1240px)`, gutter `clamp(1.25rem, 4vw, 4rem)`.
- Sections `clamp(4rem, 9vw, 7rem)` vertical padding. Alternating beige and black sections, as on the old site.
- Header: nav left, logo centred, contact and Reservation right (desktop); WhatsApp, logo, menu (phone). The logo is the largest thing in the header and shrinks once the page scrolls.
- Responsive from 360 to 1920 px. Grooming price table turns into stacked rows with size labels below 640 px.

## 5. Elevation & Depth

Depth comes from photos and parallax layers, not shadows. The only shadow is under the two staggered home-page photos, to lift them off the band behind. Cards are flat with an 18 px radius, like the old site's cards.

## 6. Components & States

- **Buttons:** pill, 48 px tall. Solid black on light, white on dark, rose for the form submit, outline for secondary. Hover darkens or shifts to rose.
- **Nav links:** underline on hover; current page underlined in `#f1d3c5`.
- **Focus:** 3 px outline, rose on light, `#f1d3c5` on dark, on every interactive element.
- **Suite rows, plan cards, info cards, steps, contact routes:** one tint, `--blush`. Alternating tints made every second card look recommended.
- **Form:** labelled fields, choice chips for checkboxes and radios (native inputs underneath, 44 px tall), one error line with `role="alert"` naming the first missing answer and moving focus to it.
- **Timetable:** inactive rows in `--ink-soft`, the active row in `--ink` at weight 500 with a rose bar on the left.

## 7. Do's and Don'ts

- Do keep every fact from `SOURCE-MAP.md`; add none. No reviews, awards, staff names or numbers the old site does not state.
- Do keep the old site's photos clear. Don't put a dark wash over a photo that has text on it; use solid ground or a bottom gradient.
- Do show the price next to the service. Don't hide prices behind "Learn more".
- Don't add icons to lists; the old site's icons were Wix stock and the lists read fine as text.
- Don't use the two Wix stock photos from the old Daycare page.
- Don't embed Google Maps or any third-party widget; link out.

## 8. Agent Instructions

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

Note on §8 rule 3 for this project: the brand here is the client's own, used with permission for a direct-upgrade demo. No libraries are used; the parallax and timetable are two small vanilla modules (`js/parallax.js`, `js/day.js`), which was enough for what they do.
