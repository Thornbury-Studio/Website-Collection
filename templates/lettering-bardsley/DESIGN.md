# NELL BARDSLEY — design notes

A personal portfolio for a lettering artist and type designer in Leith: hand-painted
shop signs, gold leaf on glass, and four typefaces. The subject is fictional; Leith
is real because Scottish shopfront signwriting is a real and continuous trade.

## What changed after the human review (rated 1/10)

The first version was typography and nothing else: no picture of the work, a small
line drawing of a nib, numbered "movements" (01 The hand, 02 Releases), mono captions
such as "2023 · 6 styles · display serif", and a nib instrument nobody could read.
The boss: "there is nothing for me to see, there's only words."

This version shows the work on every screen. No photographs were added (downloads
were not approved), so the work is built in code as believable objects:

| Where | What is drawn |
|---|---|
| Hero | A bakery shopfront: green enamel fascia with gold-leaf lettering, gilded shop window, door, hanging bracket sign, sandstone tenement behind. |
| Signs and glass | Five jobs: a fishmonger's fascia (blocked and shaded), a pub window in gold leaf, bindery door glass, a removals lorry door, a 1928 fascia. |
| Typefaces | Each face on an object it is made for: a poster, a café menu, a red board, a café window. |
| Try the pen | The pen engine writes your word in gold on a green board, with the pen itself drawn turning as you move the slider. |
| About | The studio's own painted wall sign on brick, weathered. |

All lettering is set in Fraunces (its optical sizes, weights and WONK/SOFT axes) or
drawn by `js/nib.js`. Materials are SVG gradients defined once at the top of
`index.html`: gold leaf, matt gold, glass, enamel, brass, chrome, ashlar and brick.

The page chrome keeps the two calm tones (paper `#E6E3DC`, ink `#131211`). Colour
comes only from the work, so the signs are the brightest things on the page.

## Rules kept from the review

- First screen passes the five-second test: headline, one plain sentence saying what
  Nell does, a "Commission a sign" button, and the shopfront.
- No section numbers, no mono micro-labels, no release metadata. Nav and labels are
  plain words: Signs and glass, Typefaces, About, Commission a sign.
- The pen control has one slider ("Turn the pen", Flat to Upright), a sentence that
  says in words what the current angle does, four buttons that set the pen like each
  typeface, and the result redraws the whole word at once. Technical readouts
  (contrast ratios, stroke counts, nib widths) were removed.
- No loader: it held the first screen for up to 2.6 seconds.

## Parallax

`js/parallax.js`. Any element with `data-speed` moves at a different rate from the
page, measured against the centre of its nearest `[data-parallax]` container so it
never measures its own movement. Positive is foreground (faster), negative is
background (slower).

- Hero: stone wall slow (-0.08), shopfront at page speed, hanging sign fast (+0.14).
- Signs and glass: a very large faint ampersand behind (-0.18); each job drifts
  slightly (±0.02 to 0.03) so the grid separates as it scrolls.
- About: brick wall slow, cast-iron downpipe in front fast.

Turned off for `prefers-reduced-motion` (in the script and in CSS).

## The pen engine

`js/nib.js` stores every letter as a skeleton (the path the pen travelled) and
sweeps a flat edge along it at a fixed angle, so turning the angle moves the thick
and thin strokes. On wide screens the pen section pins and scroll moves the pen along
the word; once the visitor touches a control, the word is theirs and writes itself.
On phones it writes itself on arrival, and the board stays stuck to the top while the
controls scroll under it, so every change is seen.

## Failure directions

Everything hidden at start (the text wipes) is gated behind `.js` from `boot.js`.
With script off the page is a plain readable document and the SVG signs still show.
Anything not yet wiped after three seconds is shown regardless.

## Photographs to add later

Code-drawn signs are a stand-in. When real photographs are approved, the best are:
a finished painted fascia shot straight on in daylight; a gilded window shot at an
angle so the gold catches light; a close-up of the brush and mahlstick mid-stroke;
the gilder's tip lifting a leaf; a lettered van or lorry door; the studio interior
with the plan chest and pounce patterns; typeface specimens printed and in use.
