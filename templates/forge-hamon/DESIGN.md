# HAMON — a forge at Cleave Ford

A bladesmith's site. Not a foundry, not a knife shop, not a lookbook.

The whole site rests on one fact: a **hamon** is the visible boundary between
hardened and unhardened steel in a single blade. You cannot paint it on and you
cannot polish it in. It is the only mark on a knife that is evidence rather than
decoration. So the site's line is **"The line is the proof,"** and the structure,
the palette and the motion all serve that one claim.

## DNA (extracted, not copied)

| Source | What we took | What we refused |
|---|---|---|
| [Blenheim Forge](https://blenheimforge.co.uk/) | That a real shop states the numbers a buyer asks about (length, weight, price, wait) and lets them do the selling. Superseded: the craft's codes (grades, HRC) are no longer used as copy, see "Copy rules". | Their site, which is an ordinary product-grid shop. No cart, no tiles of knives on white, no "shop now." |
| Kramer / Zwilling Damascus (ladder pattern) | Pattern is *arithmetic*: layers double per fold, and the ladder is a real deformation of a real stack. We built the arithmetic rather than a picture of it. | The luxury-object framing. We refuse to imply a folded blade is a better blade — the fold table exists to say the opposite. |
| [Igloo](https://igloo.inc/) · [Lusion](https://lusion.co/) | Pacing: long quiet holds, one event per viewport, nothing competing. | Their WebGL. There is no canvas here except one small procedural pattern that is doing arithmetic, not atmosphere. |
| [DIKO](https://diko.paris/) · [teamLab](https://www.teamlab.art/) | Motion restraint — one signature, repeated exactly, never stacked. | Decorative ambient motion. Nothing moves on its own; the only motion is the reveal and the scroll-linked parallax layers. |

## Materials

Two states, both real: the forge is dark because it is worked at night off the
coal fire, and the bench is grey because finishing is done in flat north
daylight. `FORGE` is the default; `BENCH` is the same shop in the morning. Both
are authored palettes, not an inversion.

| Token | FORGE | BENCH | Role |
|---|---|---|---|
| `--ground` | `#0a0b0d` | `#cfcdc7` | page ground — cool black / cold workshop grey, never cream |
| `--ground-2` | `#131519` | `#dad8d2` | raised band |
| `--ground-3` | `#1b1e23` | `#c2c0ba` | inset well, spec tables |
| `--ink` | `#e9edf0` | `#14161a` | type |
| `--ink-dim` | `#98a3ac` | `#3f454b` | muted copy (7.6:1 / 5.8:1 on ground) |
| `--hamon` | `#dfe8ec` | `#4d565d` | **the line** — the one value reserved for a hardening boundary: the wordmark's rule, the reveal's leading edge, the hamon drawings |
| `--ember` | `#ff4b16` | `#9c2700` | steel above ~700 °C, and nothing else |
| `--scale` | `#3a4148` | `#9a988f` | forge scale — every hairline and border |
| `--quench` | `#5d8299` | `#2f5165` | the cold side — water, room temperature, finished states |

The bench column is not an inversion. Each value was re-picked to clear 4.5:1
on `#cfcdc7` — ember especially, which as a bright orange would land at 3:1 in
daylight and is dropped to a burnt red that still reads as hot steel.

`--ember` and `--quench` are a temperature pair and are never swapped: ember
describes steel that is hot *now*, quench describes steel at rest. A finished
blade is never drawn in ember.

Type: **Bodoni Moda** (display), **Instrument Sans** (voice), **DM Mono** (every
number, label, temperature and spec). The Didone is the risk and it is on
purpose — a Bodoni's stroke runs thick to hairline exactly the way a blade runs
spine to edge, so the display face is already a section drawing of the product.
Not Cinzel, not EB Garamond, not Courier Prime, not Inter, not Fraunces.

## Motion signature — **the polish**

Nothing fades in and nothing changes colour on arrival. A revealed element is
**uncovered along its long axis** by an animated `clip-path` inset, led by a
1 px `--hamon` rule that runs ahead of the content and leaves with it — a stone
passing down a blade. 0.85 s on `cubic-bezier(0.22, 1, 0.36, 1)`, stagger
0.09 s capped at three steps, gated on `.js-anim` with a no-IntersectionObserver
failsafe.

The distinction from a cooling reveal is the point: cooling says *this is
becoming finished*. Polishing says *this was already there and you could not see
it*. That is the same claim as the hamon.

`prefers-reduced-motion` removes the wipe entirely (content is simply present),
stops the spine readout travelling, turns the parallax off, and leaves the
fold toy fully usable.

## Copy rules (after the human review, 2026-12)

The first version used the craft's vocabulary as copy (steel grades, HRC,
cycle tables). A human reviewer marked it down as unreadable. The rules now:

- One headline and **one short line** per section. No paragraph above and below.
- No steel codes on the page (26C3, W2, 1084, 15N20). Steel is described in
  buyer's words: "carbon steel, sharpest edge", "hard core in a soft outer
  layer". The grade only travels in the commission e-mail, for the forge.
- No captions that repeat the text beside a picture.
- A number stays only if it answers a buyer's question: length, weight, price,
  weeks.
- The hero line is short so the knife in the photograph reads clearly.

## Structure — the making as a short story

The home page is one blade from bar to edge in seven short stages, told as
headline + one line, with a photograph or a simple drawing where there is one:
The bar · Folding · Hammering · Resting · Hardening · Tempering · Polishing.

Each stage still carries its **real working temperature** in `data-temp`, and a
fixed heat bar at ≥ 1000 px shows it (20 °C rising to 1250 °C and back), mixing
`--ember` → `--quench`. The temperature lives on the heat bar only, not in the
copy.

Hardening is shown as a side view of a knife with the hard edge and soft spine
labelled in plain words, not as a cross-section with dimensions.

## Layered parallax

On the home page three layers move at three speeds: a faint outline word
behind each stage (slowest), the photograph sliding inside its fixed frame,
and the words in front. The hero photograph drifts slower than the hero text.
All of it is switched off under `prefers-reduced-motion`.

## The fold toy

Sits inside the Folding stage. "Try it: fold the steel": one button folds, a
counter shows the layers (7, 14, 28 …), and one plain sentence says what is
happening. Past about ten folds the layers are too thin to see and the pattern
vanishes, which is why the shop stops at five. Layers are computed as 7 · 2ⁿ.

## Pages

1. `index.html` — the line, then one blade from bar to edge in seven stages.
2. `blades.html` — four models, each with one line and a short spec list.
3. `forge.html` — the shop, the two people, and how to tell a hamon from an etch.
4. `commission.html` — pick knife, blade length, steel and handle; a short sheet you can copy or send. No backend,
   no cart: it composes a spec and hands it to your mail client.

## What this is not

- Not HARLOWE. Different metal (steel, not bronze), different act (folding and
  quenching, not casting and tuning), different palette, different type trio,
  different motion signature, and an interactive that computes a limit instead
  of a price.
- Not a shop. Nothing adds to a cart; the commission page ends in a written
  specification, because that is how the real transaction starts.
- No faces. Hands, tools and hot steel only — a gloved hand on a pair of tongs
  is the closest the photography comes to a person, and that is the ceiling.
- No bronze, no gold, no amber wash, no glow, no rounded corners, no drop
  shadows, no ambient particles, no sparks, no fourth typeface.
- No claim that a folded blade is a better blade.
