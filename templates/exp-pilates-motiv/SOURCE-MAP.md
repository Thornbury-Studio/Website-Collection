# Source map: pilatesmotiv.com → exp-pilates-motiv

Crawled 2026-12-09 with headless Chrome (rendered DOM of every page). The live site has four real pages; "About" and "Come say hello" in its nav are anchors on the home page. The rebuild keeps that shape.

| Old page | Old URL | New page |
|---|---|---|
| Home (About Us + Contact Us) | `/` | `index.html` (`#about`, `#contact`) |
| Classes (tabs: Group Classes, Private/Duet Classes) | `/classes-1` | `classes.html` (`#group`, `#private-sessions`; both shown, no tabs) |
| Packages | `/packages-1` | `packages.html` |
| Schedule & Booking | `/schedule-booking` | `schedule.html` |
| Nav "About" (anchor) | `/` | `index.html#about` |
| Nav "Come say hello" (anchor) | `/` | `index.html#contact` |
| Cart | `/cart-page` | Not rebuilt: an empty Wix store cart; nothing is sold on the site itself. |

Nav order kept: Home, About, Classes, Packages, Schedule & Booking, Come say hello.

## Links kept exactly

- Book a class: `https://bookings.vibefam.com/pilatesmotiv/classes` (the group-class and Schedule page "Book a class" buttons)
- Private, Duet and Party Motiv "Book a Class" buttons: `https://bookings.vibefam.com/pilatesmotiv/packages`, as on the original, now labelled "Buy a private package", "Buy a duet package" and "Book a private group"
- Packages: `https://bookings.vibefam.com/pilatesmotiv/packages` (every "Learn More" on the packages page now reads "Buy")
- Email: `hello@pilatesmotiv.com`, plus the three enquiry mailtos with their original subject lines (Private, Duet, group with pals)
- Phone: 92737378 (now also a `tel:+6592737378` link)
- Instagram `https://www.instagram.com/pilates.motiv/`, TikTok `https://www.tiktok.com/@pilates.motiv?_t=8Y6mDzkP70k&_r=1`, Facebook `https://www.facebook.com/profile.php?id=100088584311570&mibextid=LQQJ4d`

## Facts kept

**Home / About Us.** Both About Us paragraphs verbatim. Address 195a East Coast Road, Singapore 428900. Email, phone, socials.
The "facts" list on the new About section restates only what the old site says elsewhere: group classes capped at six (Schedule page), private 1:1 / duet 2:1 / private group of minimum 3 (Classes page), sessions tailored to experience, injury history and goals (About Us), Contrology (About Us).

**Classes, group.** All six classes with their full descriptions: Tone & Lengthen, Open Reformer, Stretch & Sculpt Upper Body, Stretch & Sculpt Lower Body, Sweat with Motiv, Move with Motiv. Light copy edits only: punctuation, "Pilates" capitalised, and "legs, ass & core" softened to "legs, glutes & core".
The old site rates each class with unlabelled drop icons. Read from the rendered page: Tone & Lengthen 1 of 3, Open Reformer 1, Upper Body 2, Lower Body 2, Sweat with Motiv 2, Move with Motiv 3. Each row now carries the label "Sweat level n of 3". **Check with the owner:** on the old page Sweat with Motiv's third (empty) drop is misplaced over the text, so it reads as 2 of 3; it could be meant as 3.
"Start here" on Tone & Lengthen and the one-line "who it suits" lines on the home page come from each class's own description ("First time doing pilates…", "Been for a few classes…").

**Classes, private.** Private Session 1:1, Duet Motiv 2:1, Party Motiv private group (minimum 3), each with Book and Enquire. The shared-studio note for private sessions is kept. "Click the link below to book…" lines dropped (they describe the button next to them).

**Packages.** Every package, price, per-class price, validity and condition, unchanged:
Intro Group 3 classes $130 (1 month, once per client); Intro Private 3 classes $390 (2 months, once per client); Intro Duet 3 classes $480 (2 months, once per client).
Group: 1 $55 (2 weeks), 5 $200 ($40/class, 2 months from first purchase), 10 $370 ($37, 3 months), 20 $660 ($33, 5 months, shareable with one other person).
Private 1:1: 1 $140 (2 weeks), 5 $675 ($135, 2 months from first purchase), 10 $1300 ($130, 3 months), 20 $2500 ($125, 5 months).
Duet 2:1: 1 $180 for 2 ($90/person, 2 weeks), 5 $850 for 2 ($85/person, 2 months from first purchase), 10 $1600 for 2 ($80/person, 3 months).
No new prices, savings or totals are worked out.

**Schedule & Booking.** The page's sentence about a maximum of six clients, verbatim, and both Book buttons. Its four-photo gallery is now a still mosaic of the same photographs. New: a three-step "How to book" (choose a package, pick a class time on the booking page, come to the studio). It only describes the existing booking route.

## Removed, and why

- Wix template leftover on the Classes page: a "Minimalist Sets / Helvetica Light is an easy-to-read font…" block with a stock teacup photo. Placeholder text, not the studio's content.
- Wix chat widget ("Let's Chat!"): third-party script; email, phone and socials remain.
- Embedded Google Map: replaced by a "Get directions" link to Google Maps for the same address (no third-party embed in the demo).
- Cart icon and cart page (empty store).
- Three photos from the Packages header strip that show a different, dark-floored room (`c63f9e_4ad2b2…`, `c63f9e_6929ec…`, `c63f9e_b2a9db…`). Not clearly this studio, so left out; ask the owner.
