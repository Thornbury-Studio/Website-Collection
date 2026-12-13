This project inherits C:\School\Personal\Company\DESIGN-SYSTEM\DARK.md (relative: ../../../../DESIGN-SYSTEM/DARK.md). Below are this project's own tokens and brand-specific rules.

# DESIGN.md — Thornbury Studio, version 2

Dark engine (a process name, not a colour: the site is light). Built 2026-12-07.
A static copy of thornburystudio.com, reworked. Eight pages, no build step.

## 1. Overview & identity

Thornbury is a website design studio in Singapore. The line is "Websites worth
a second look."

**The one idea: the work is the page.** The home page is the headline, then
the studio's own film of the seven sites on the Work page, then the sites
themselves, then the price. The film rests as a still strip under the
headline, cut from the first site in it. Scrolling opens it into a framed window that holds under the
bar and plays. It never fills the screen and nothing is written over it. Every
page after that says one thing and stops.

What changed from the live site, and why:

- Captions that described pictures, "Fig." numbers and section labels are
  gone. A picture is shown or it is cut.
- The six case write-ups are gone. Each site is linked directly, because the
  site is better evidence than a paragraph about it.
- Services is one price list. Every service has its name, one line and its
  price on a single row; the detail opens under it.
- Studio is five short statements, three jobs the studio turns down and the
  two people, without a side rail, numbering or boxed notes.
- Questions is twelve rows that open, the same component as the price list.
  The price band, the comparison table and the numbers went.
- Nothing is numbered for decoration: not the menu, the work, the questions
  or the form.
- Both forms write the email for the visitor and open their mail app. The
  catalogue has no backend.

## 2. Colors

| Token | Value | Role |
|---|---|---|
| `--l-paper` | `#f6f5f1` | page ground |
| `--bg-2` | `#ecebe6` | quiet band |
| `--l-ink` | `#111110` | text, rules, the dark slabs |
| `--l-ink-2` | `rgba(17,17,16,.72)` | secondary text (7.3:1 on paper) |
| `--l-ink-3` | `rgba(17,17,16,.62)` | labels and small notes (5.1:1 on paper) |
| `--l-hair` | `rgba(17,17,16,.14)` | hairlines |
| `--l-hair-2` | `rgba(17,17,16,.3)` | stronger rules, frames |

Two colours: paper and ink. There is no accent colour. Colour comes from the
work shown, never from the interface.

## 3. Typography

- **Archivo** (variable) for headlines, names, prices and interface text.
- **Newsreader** (variable, with italic) for running text and the one italic
  word in a headline.

Two families. There is no mono face.

Headlines are large and tight (`clamp()` sizes, about 1.0 line height, max
width set in `ch` so lines break where they should). Running text is 1.05 to
1.2 rem serif at 1.5 line height, capped at 34 em.

## 4. Layout & spacing

- Gutter `--l-gutter: clamp(1.25rem, 4vw, 4.5rem)`. Content runs gutter to
  gutter; text columns are capped by measure, not by a centred box.
- Two-column sections use 7fr/5fr or 5fr/7fr, collapsing to one column at
  760 px.
- The Work grid is 12 columns: the first site full width, then pairs at 7/5
  and 5/7. More builds are a plain list below: name, line, trade.
- Sections are separated by space and a hairline, not by boxes.
- Phone sizes are set from width, not from `svh`/`lvh`.

## 5. Elevation & depth

Flat. No shadows on content, no glass, no rounded cards. Depth comes from two
things only: the film opening from a strip to a window, and sheets that slide
over each other on scroll (`[data-sheet]`, desktop only).

## 6. Components & states

- **Film** (`.v-reel`, `js/v2-home.js`): one ScrollTrigger sets `--p` from 0
  to 1; `--ct` and `--cb` say how much of the window is hidden while it is a
  strip; CSS does the rest. The window sits inside the gutters and sticks
  under the bar. The film plays only while the window is opening or open, and
  goes back to its still when closed. Desktop only. Phones and reduced motion
  get the film in the page at its natural size. The film is the seven Work
  sites, in page order, each filmed at its top and scrolled once (about 2.6 s
  a site, hard cuts, 18 s in all, no sound). Three sizes: 1440 for screens
  2000 px and wider, 1080, and 720 for phones. To recut it, film the sites
  again; do not add a site that the Work page does not list.
- **Work card** (`.v-work`): capture, name, trade with a small arrow, the
  site's own line. The whole card is the link and opens the live site. Hover
  scales the picture slightly; focus shows a 2 px ink outline. The home deck
  (`.l-deck-card`) keeps its phone capture inset.
- **Row that opens** (`details.v-rate`): name, one line, price, plus/minus
  marker. Native `<details>`, so it works without scripts and from the
  keyboard. The questions use the same row (`.v-q`) with the answer set to
  the right; a link to `faq.html#l-q08` opens that question.
- **Dark slab** (`.l-night`): ink ground, paper text. Used once per page at
  most, for the starting price.
- **Forms** (`#l-brief`, `#l-plan`): labels above fields, native validation
  messages, one button, "Send by email". After submit a note explains what
  happened and offers "Copy the brief" and "Open mail again".
- **Effects switch** (foot of every page): turns all motion off and is
  remembered. `prefers-reduced-motion` does the same without asking.
- **Foot**: the page links on the left, the three ways to reach the studio on
  the right, the name, then the legal line with the Effects switch. No
  sentence, and no Home link; the name in the bar goes home.
- **Menu**: a native `<dialog>`.

## 7. Do's and don'ts

Do:
- Say a thing once. If a sentence repeats what a picture or a heading already
  says, cut it.
- Show a real site and link to it.
- Put the price where the reader is looking.
- Keep every page working with scripts off and with motion off.

Don't:
- Caption or number pictures ("Fig. 3", "Plate IV"), or number a list that
  has no order.
- Define a thing by what it is not ("X, not Y"). Say what it is.
- Repeat the starting price. It is on Home, Services and once in Questions.
- Open a heading with a count ("Seven sites", "Three jobs"). Name the thing.
- Say the same sentence on two pages. Each page says its own thing once.
- Let the film fill the screen or run under the bar.
- Label a section with a word above its own heading.
- Add an accent colour, a gradient, a shadow or a rounded card.
- Write over the film.
- Add client names, testimonials or figures that are not real.
- Print the company's registered address; the site says "Singapore, GMT+8."

## 8. Motion

GSAP 3.15 (ScrollTrigger, SplitText, Flip) and Lenis 1.3, both vendored.
Headlines rise by line, once, as they come into view. The film opens on scroll. Sheets slide
over each other. Nothing loops except the two films, which pause off screen
and stop under reduced motion.
