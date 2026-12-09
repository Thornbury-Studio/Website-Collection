This project inherits D:\Company\Design-System\DARK.md (absolute path: the template sits inside a shared catalog repo; verified to resolve on BENCH 2026-12-05). Below are this project's own tokens and brand-specific rules.

# Mango

## 1. Overview & identity

**Mango** is a fictional slim phone. The site sells nothing: there is no shop, no price, no sign-up. Its only job is to stop a person and make them show the page to someone else. Every footer says Mango is a fictional concept.

**The one idea: the stone is the phone.** A mango stone is about 18 mm thick. Mango is 5.4 mm, and it sits where the stone would be. The landing page is that sentence made playable: a real-time mango you slice open with a finger, and a phone the blade cannot cut.

Four pages, one mechanism each:

| Page | File | Mechanism |
|---|---|---|
| Slice (landing) | `index.html` | A raymarched mango in raw WebGL2. Each stroke adds a cut plane; the off-cut falls away as a rigid piece; the blade turns until it lies along the phone. A caliper readout hangs from an index on a rule up the right edge and falls down it, from about 110 mm to 5.4, as the mango gets thinner. Then a share card made from the visitor's own reveal frame. |
| Slim | `slim.html` | A scroll-scrubbed turntable that ends exactly edge-on, with the width facing the camera read out in millimetres, then a true-scale check against a bank card. |
| Ripen | `ripen.html` | The four finishes are four stages of ripeness. Press the phone and the next finish spreads from that point. |
| Nectar | `nectar.html` | The software. Interface panels over a slow liquid; each panel is a lens that bends what is under it. |

**The art direction: a measuring bench, and real fruit in the air.** The site's subject is how thin the phone is, so its furniture is instruments that do a job, and only where there is something to measure: the landing hero has a gauge up its right edge (0 to 120 mm) with a red index at how thick the fruit still is, and Slim has a rule along the bottom that its caliper reads. The nav's engraved marks and Ripen's ripeness scale were rulers that measured nothing; a second fresh critic said so and they are gone. Around the content, photographed pieces of mango hang at three depths and move at different speeds on scroll (`js/float.js`), so the paper is never an empty flat layer. This replaced the first complete build's look after a fresh critic scored it 6.8 ("the idea is 8 or better, but the shell it sits in is still a 6": a product floating on empty cream inside a stock interface kit).

**What the bench does not have.** The human-review research (`D:\Company\Websites\Case-Studies\AI-Slop_Research.md`) marks down labels that look designed but tell a visitor nothing. So: no "Fig. N" captions, no caption under every picture, no corner marks, no section numbers, no codes or values that only look technical. A number appears only with its unit and a plain meaning, and only where it answers a question the visitor has ("how thin?").

**Two hard guardrails from the brief.** No solid blue and no sci-fi palette, anywhere. The landing page is not a scroll-scrubbed frame sequence: below the hero, its three door miniatures move on time or on the pointer, never on scroll position. The only scroll-scrubbed sequence is on Slim.

**The phone has a bible.** `tools/PHONE-BIBLE.md` fixes dimensions, mark, finishes and camera layout. The real-time hero, the Blender model and every still are checked against it; an asset that drifts is rejected, not corrected in copy.

**Every picture of the phone is a photograph of our own model.** Blender alone read as a 3D model (fresh render critics: 4 to 6.5 out of 10), and a product that looks like a model is what a human reviewer marks a phone site down for hardest. So Blender (Cycles) renders only the plate, which fixes the outline, the lens, the buttons and where the mark sits. One generation pass re-photographs the plate with no mark asked for; a script then fits the result back onto the plate, cuts it with the plate's own alpha and composites the mark from the plate's matte. Three scripts do it: `tools/finish.py` (the stills and the four Ripen finishes), `tools/sway.py` (the 35 photographs the landing reveal settles into: three key poses and one film between them) and `tools/turn.py` (the 81-frame Slim turntable: eight key poses and three films; the body's alpha stays Blender's, so the caliper measures the model and not the film). The live raymarched phone is on screen only while the visitor is cutting; once it is found and comes to rest it hands over to the photographs. Every job and its cost is in `tools/LEDGER.md`; licences are in `IMAGE-CREDITS.md`. Re-running `tools/blender/export_webp.py` overwrites the finished pictures in `img/` with plain renders: do not, unless the plates change.

**The mark** is a mango with a bite taken out, drawn here: a plump body with a round shoulder, a soft beak low on the right, and one bite on the left flank whose floor is flat, because whoever bit it hit the phone. No leaf, no stem. It was redrawn three times on 2026-12-05 until a fresh critic stopped reading it as another company's logo (final read: 3 in 10 for that confusion, down from 6). Master: `img/mark.svg`. Lab: `tools/mark-lab.html`.

**References actually opened during research, and the one mechanism taken from each:**
- Oryzo AI (Lusion): the loader's drawn ring becomes the real-time product, which then never leaves centre stage. Taken: one object, on stage from the first frame to the last.
- iyO: one form at the centre reshapes with scroll, and the whole interface is a single glass pill. Taken: the nav is one piece of glass and nothing else floats.
- Lando Norris (OFF+BRAND): a liquid cursor mask wipes a calm white surface to show a registered layer beneath. Taken: the calm surface with the loud layer underneath it.

## 2. Colours

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--paper` | `#F4F1EA` | Every page background; the studio backdrop of every still and of the WebGL canvas | |
| `--paper-hi` | `#FBF9F4` | Raised paper inside glass | |
| `--ink` | `#1A1712` | All headings and body text; dark chips | 16.1:1 on paper |
| `--ink-2` | `#5A5348` | Secondary text | 6.7:1 on paper |
| `--rule` | ink at 12% | Hairlines between door rows and above the footer | decorative |
| `--gold` | `#F5B11E` | Imagery only | never text |
| `--blush` | `#E4532B` | Imagery; the 8 px "sound on" dot; the index (needle) on a rule or scale, the one accent any instrument may carry | never text |
| `--leaf` | `#8FAE3A` | Imagery only | never text |
| `--glass` | `rgba(255,253,248,0.58)` + blur 22 px, saturate 1.7 | The nav rule and quiet chips | text on it is ink, above 12:1 over any backdrop the pages produce |

The surface is two colours, paper and ink. All colour belongs to the fruit and the phone. Stills are rendered so their outer 6 percent is the paper colour, which is why no image on the site has a visible edge.

No blue, purple or cyan in any token, light, reflection, lens coating or shader. The phone's four finishes (Ripe, Unripe, Stone, Night) and their frame colours are in the bible.

## 3. Typography

One family: **Mona Sans** variable (weight 200 to 900, width 75 to 125), self-hosted latin subset, 96 KB, SIL Open Font Licence 1.1 (`fonts/MonaSans-OFL.txt`). System sans as fallback.

Two voices and only two:

| Voice | Classes | Setting | Used for |
|---|---|---|---|
| Statement | `.display`, `.title`, `h1` | width 96, weight 520 to 560, tracking -0.035 to -0.042em, leading 0.96 to 1.02 | What the site says |
| Product | `.num`, `.wide`, `.gauge-num`, `.door-name`, `.next-name` | width 125, weight 300, tracking -0.045 to -0.055em, leading 0.8 | Measurements and page names: the phone speaking |

Body is 17 px, weight 420, leading 1.45. `.lede` is 18 to 23 px in ink-2. `.note` is 14 px. Hover on a door or a next link moves the product voice from weight 300 to 520 on the same width; nothing else animates in type.

Numerals are the font's default proportional figures; readouts that change are right-aligned or fixed-width boxes so they do not jitter.

## 4. Layout & spacing

- `--pad: clamp(20px, 3.4vw, 56px)` is the only page margin. `--gap: clamp(72px, 12vw, 190px)` is the only section gap.
- The hero is one viewport (`100svh`, min 560 px). The object owns the centre; copy sits bottom-left, the gauge scale runs up the right edge and the readout rides it from top to bottom (under 720 px the scale is hidden and the readout sits bottom-left). On phones the copy is above the mango, the readout stays bottom-left. Hero text never covers the mango.
- No two pages share a hero composition: Slice has the vertical rule on the right, Slim a horizontal rule along the bottom, Ripen its list of four finishes, Nectar a phone-shaped screen with its controls beside it.
- Below the hero the landing page is four blocks: proof (a headline, one short line, and two sections drawn in millimetres at one scale), the back of the phone beside one statement, three door rows, share. A headline gets one short line at most; details are on the next click.
- Layered depth: `img.float` pieces of mango hang in three depths on all four pages. `far` sits behind the content, small and slightly soft, and lags the scroll; `mid` is sharp; `near` passes in front at the page edges, large and out of focus, and runs ahead. On the landing page a section takes `has-floats` and the pieces are its direct children; on the other three a section takes `has-layer` and the pieces sit in a `.float-layer` under the content (`.float-layer.over` for a near piece in front), so nothing in that section's own layout has to change. A piece is placed with `--l/--r/--t/--b/--w` in its `style`, and may carry `--ml/--mr/--mt/--mb/--mw` for a different spot under 720 px; `float-wide` pieces are hidden there. On a phone only the pieces that fit a real gap stay, and they drift a third as far. The landing hero has no floats, because the live mango throws its own pieces; on Slim the pieces are inside the pinned stage and rise as the phone turns.
- Door rows are full-width links, name in the product voice at up to 250 px, one sentence, one live miniature. They are rows, never a three-card grid.
- Stills run full-bleed (negative margin equal to `--pad`) and blend into the page.
- Breakpoints: 860 px (grids fold to one column, door figure moves beside the text) and 720 px (nav tightens, hero copy moves to the top).

## 5. Elevation & depth

Paper is flat. Only glass is raised: the nav rule and quiet chips, using one recipe (`--glass`, a white edge, an inset top highlight, one soft warm shadow `0 10px 34px rgba(70,45,10,0.09)`). The share card is a printed card lying on its plate and has the one other shadow on the site. There are no drop shadows on images or text. Depth otherwise comes from the renders' own contact shadows and from the WebGL scene.

The live phone has to read as glass, not as a painted card. Its shader reflects one long strip light held close to the phone (`STRIP` in `js/slice-shaders.js`, a finite plane, not a light at infinity), so a band of light slides across the flat back as the phone sways about its rest pose. A light at infinity gives a flat face one flat value, which is the "sticker" look this replaced.

## 6. Components & states

- **Bench ink** (`css/style.css`, "bench" block): the SVG ink classes `.ink-line`, `.ink-thin`, `.ink-dash`, `.ink-fill`, `.paper-fill` (1 px non-scaling strokes) for figures drawn in millimetre units.
- **Floats** (`.float`, `js/float.js`): `data-k` is how much a piece resists the scroll (positive lags, negative runs ahead; inside a pinned stage, a negative value is how fast the piece rises), `data-r` is degrees of turn per screen height. Transform only, one `requestAnimationFrame` per scroll event, switched off under reduced motion. Decorative: empty `alt`, `aria-hidden`, no pointer events, not draggable. The pieces are cut from one generated photograph (see `IMAGE-CREDITS.md`); none of them shows the phone or the mark.
- **Nav**: a clear glass bar, 13 px corners, no marks on it; brand link plus three page links, 44 px tall targets; full width under 720 px. States: hover (white wash), `aria-current="page"` (solid white wash with an inset edge), focus-visible (2 px ink outline, 3 px offset).
- **Hero gauge scale and index** (`.rule`, `.rule-index`): 0 to 120 mm, one tick a millimetre, labelled only at its ends ("0" and "120 mm"). `js/slice.js` writes `--g` (value / 120) on the hero; CSS moves the index and the readout with `translate`, so nothing reflows.
- **Chip**: 44 px pill button or link. Dark (primary), quiet (glass). States: hover (lifts 1 px), active (scale 0.97), focus-visible, `aria-pressed` (sound: the dot fills blush), `hidden`.
- **Hero** (`.hero`): `is-live` (first frames drawn), `is-cut` (hint line gone), `is-started` (this mango has been cut), `is-melting`, `is-found` (copy swaps, "Another mango" and "Show someone" appear), `no-gl` (text fallback). "Slice for me" performs the same cut without a pointer. An `aria-live` line narrates each cut and the reveal.
- **Gauge**: how thick what is left is, as a caliper would read it, in the product voice: whole millimetres while there is fruit ("93 mm thick"), one decimal only at the phone ("5.4 mm thick"). `aria-hidden`; the live line carries the same number in words.
- **Landing** (`landed()` in `js/slice.js`): once the phone is found the camera comes in until it stands about two thirds of the screen tall (`ZOOM_FOUND`), it stops hovering, and the backdrop shader draws its shadow on the ground (`uSh`, the soft pool, and `uCt`, the tight line where the foot stands).
- **Section figure** (`.sect`): two inline SVGs, one unit per millimetre, both 26 units tall and sized from one `--mmpx`, so they share a scale: a hatched mango stone cut across (18 mm) and three phones cut across and stacked (16.2 mm), each between the same pair of dashed lines 18 mm apart.
- **Still figure** (`.still-fig`): the picture of the back beside one statement; folds to one column at 860 px.
- **Door** (`.door`): link row. States: hover (name gains weight, arrow appears), focus-visible (inset outline). Miniatures: Slim plays the small turntable, Ripen wipes between two finishes; both follow the pointer on fine pointers and drift on time otherwise.
- **Share card**: a 1080 x 1350 canvas lying flat on the paper. Default: the mark and "There is a phone in this mango." Ready (`.share.is-ready`): the visitor's own reveal frame, scaled so the whole phone stands 60% of the card tall above the words (where the frame ends inside the card it is feathered into the paper), with "Found in N cuts." Share uses the Web Share API with the picture where the browser allows files, otherwise the link; "Copy the link" and "Save the picture" are always there. The fewest cuts on this device are kept in `localStorage` (`mango.best`); nothing leaves the device unless the visitor shares it.
- **Next link** (`.next`): the following page's name in the product voice.
- **Footer**: the fictional-concept statement, four links, the copyright line. Licences live in `IMAGE-CREDITS.md` and `fonts/MonaSans-OFL.txt`, not in the footer.
- Slim adds the turntable stage, its horizontal rule and the true-scale calibrator; Ripen adds the ripening stage and a list of the four finishes (a radio group: swatch and name, no scale); Nectar adds the phone-shaped screen (frame and black border together 0.95 mm, as thin as on the photographed phone), its lens pieces and three liquid controls. Their states are documented at the top of each page's own stylesheet.

**Motion and the floor.** `prefers-reduced-motion` is honoured on every page: no camera shake, hit-stop or spin in the hero, no scrubbing on Slim (three stills instead), a plain cross-fade on Ripen, a frozen liquid on Nectar, and all CSS transitions collapse. Nothing flashes more than three times a second. Sound is off until the visitor turns it on. Both `webglcontextlost` and `webglcontextrestored` are handled on every canvas. Every WebGL scene pauses off-screen and when the tab is hidden.

## 7. Do's and don'ts

Do:
- Keep the surface to paper and ink. Let colour arrive only through the fruit, the phone and the liquid.
- Keep one object on stage per page and one gesture per page.
- Check every phone image against `tools/PHONE-BIBLE.md` before it ships: seen from the back, one lens top-left, the mark small in the bottom-right corner (bible revision 4), nothing on the centre line, buttons on the lens's long edge.
- Draw instruments in ink; the only colour an instrument may carry is the blush index. An instrument must do a visible job.
- Give every number its unit and a plain meaning, and every label plain words a stranger would use.
- Write body copy dry and short. "A mango stone, give or take a mango." is the register. One short line under a headline at most.
- Keep real fruit in the air around the content at three depths, and keep sections close: no large empty cream.
- Run the two tests in `D:\Company\Websites\Case-Studies\AI-Slop_Research.md` on a capture of the whole page before calling any change done: five seconds (what is it, who is it for, what is on offer), and "informational choice or AI design choice?" for every label, number and caption.
- Composite the mark from `img/mark.svg`. Never let a generator draw it.
- State numbers that are true of the design: 152 x 71.6 x 5.4 mm, 148 g, lens ring 21 mm standing 1.5 mm proud. No decimal that adds nothing ("152 mm", not "152.0").
- Keep the fictional-concept line in every footer.

Don't:
- No blue, purple, cyan, neon or "tech" gradients; no dark sci-fi mode.
- No scroll-scrubbed frame sequence on the landing page.
- No third typeface or third type voice; no badges above headlines; no icon-topped feature grids; no stat-banner rows.
- No other company's marks, fonts, copy or product imagery. No leaf on the mark, no bite on its right side, and never the mark on the back's centre line.
- No two pages with the same hero composition. No tilted cards, no stock sliders or swatch pills where a drawn instrument can do the job.
- No rule, tick marks or scale that measures nothing; no second or third measuring device where one already answers the question.
- No fruit piece over words, links or the share card.
- No "Fig. N" captions, no caption under every picture, no corner marks, no 01/02/03, no tiny uppercase chips, no codes or values that only look technical, no paragraph explaining an obvious step.
- No fake operating system. The Nectar screen shows the liquid, one line and the glass pieces, nothing that pretends to be working software.
- No copy that sounds like a careful assistant.
- No drop shadows on images; no visible image rectangles.
- No tracking, analytics, forms or network calls. The share card is drawn locally.

## Review record

Fresh-context critics, given only captures of the four pages (desktop and phone), three reference captures, DARK.md sections 4 and 9 and, from round 2, the AI-slop research. Scores are theirs; the catalogue rating is the boss's and is not set here.

| Round | Weighted score | Largest gap it named | What was done about it |
|-------|----------------|----------------------|------------------------|
| 1 | 6.8 | No art-directed world | The measuring bench, fruit at three depths, photographs of the phone in place of plain renders |
| 2 (2026-12-09) | 6.9 | The slice and the reveal are the site's one moment and had its weakest pictures; decorative rulers; fruit over words | The found phone stands two thirds of the screen tall on the ground with a shadow, and that frame is the share card; rulers that measured nothing removed; gauge reads whole millimetres "thick"; no fruit over words; Nectar's frame as thin as the photographed phone; the turntable's shadow follows the foot |
| 3 (2026-12-09, after those fixes) | 7.0 | The phone is not one object: its look changes between pictures, and the landing reveal and Nectar's drawn frame read as a model and a drawing | Its label fixes only (below). Remaking every picture from one master phone is new generation: not done, the boss's call |

Round 3 in its own words: "it is about a 7.0, not a 6, and not close to 9"; Home and Slim near 8, Nectar about 5.5 (a stranger cannot say what the software does). Applied after it scored: Slim's big number shows only when the phone is edge-on (the rule and its index do the measuring on the way, since "62.8 mm wide from here" was a number nobody asked for), no edge gauge on a phone-size landing, plainer words on four labels, a solid stone in the section drawing.

**Three rounds moved the score from 6.8 to 7.0, so the concept was questioned.** The idea is not the cap: all three critics scored creativity at 7.5 to 8 and called the slice, the cut count you pass on and the bank-card check more original than the references. The cap is picture-making. A mango that can be cut along any line has to be drawn live, and a live raymarched fruit reads as a game asset beside the photographed scenes the references use; and the phone photographs, made by re-photographing Blender plates, still read as renders to a fresh eye in most turntable poses (4 to 6.5 out of 10, `tools/LEDGER.md`). Reaching 8 or more needs the hero rebuilt as a lit, photographed scene (a filmed or path-traced mango with a small set of authored cuts, and turntable films with one reflection that stays in the glass through the whole turn). That is new generation or new 3D work, and under DARK.md section 3 it is the boss's decision, not a finishing touch.

**Measured (2026-12-09, Chrome):** desktop 1440 x 900: 144 frames a second in every phase of the landing (the display's refresh rate), worst frame 7.6 ms. Phone profile 390 x 844 at 3x with the CPU slowed four times: 141 to 144 frames a second, worst frame 27.8 ms. The GPU in both was this desktop's; no real phone was measured. No console errors and no sideways overflow on any page at either size.

**Generation:** 254 of the 300 approved credits were spent (`tools/LEDGER.md` lists every job). The last 42 were quoted to the boss before they ran, as DARK.md section 3 now requires; nothing was generated after that.

## Agent Instructions (DARK.md §8, verbatim except the path)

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

Project note on rule 3 and the no-hand-geometry rule: the brief for this build waived the no-hand-geometry rule, and the engines here are raw WebGL2 with no library, by choice: the hero is a signed-distance raymarcher, which the usual scene-graph stack does not help with. There are no third-party scripts on any page.
