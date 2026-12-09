# Salon5: old site to new site

Live site crawled on 2026-12-09: https://www.salon5.net (Wix). Every page, the nav, the footer, the pop-ups (lightboxes) and the linked spa card PDF were read. Nothing a customer needs was removed. No prices, names, hours or claims were added beyond what the old site (or the PDF it links to) states.

## Pages

| Old page (URL) | Old nav label | New page | Notes |
| --- | --- | --- | --- |
| `/` Home | HOME | `index.html` | Hero film, "Feel right at home", "We love what we do", "Your signature, perfected", "Above and beyond" (7-day guarantee), contact block, footer. |
| `/` (no own page; nav went to Home) | ABOUT | `index.html#about` | The old ABOUT link landed on the home page top. It now lands on the "We love what we do" section. |
| `/services` | SERVICES | `services.html` | Full price list, every line kept. |
| `/team` | THE TEAM | `team.html` | Six team members with roles, "The heart of Salon5", "Our works" link. |
| `/portfolio` (not in nav; reached by "OUR WORKS" on the team page) | none | `works.html` | Was an embedded Instagram feed. Now 12 of those posts as stills with the titles and stylist names their captions give. |
| `/headspa` | HEAD SPA | `headspa.html` | Intro, key benefits, what to expect, first-trial prices, spa card PDF link. |
| `/promotions` | PROMOTIONS | `promotions.html` | Bundle and save, combo sets, five discounts, first-time offer. |
| `/` (no own page; nav went to Home) | CONTACT US | `index.html#contact` | The old CONTACT US link also landed on the home page top. It now lands on a contact block. Contact details are in every footer too. |

## Pop-ups (lightboxes) on the old site

| Old pop-up | Where it showed | New home |
| --- | --- | --- |
| "First time customers": Hydra Fresh Hair Ritual from $119 (director) and from $99 | Auto-opened on Home, The Team, Promotions | A section on `index.html` and `promotions.html`. No auto-opening pop-up. |
| "New service: MARBB micro-bubble wash" (what it is, 6 reasons, "Perfect before") | Auto-opened on Services | Section `services.html#marbb`, linked from the category bar. |
| "Head spa first trial": Classic $138 (U.P. $188), Signature $188 (U.P. $288), Royal from $268 (U.P. $388) | Auto-opened on Head Spa | The three price cards on `headspa.html#rituals`. |
| "Hair length chart" image (Short above chin, Medium above collarbone, Long below collarbone, Extra long below bra line) | "HAIR LENGTH CHART" link on Services | The length chooser on `services.html#length`, using the same photo. Choosing a length filters every length-priced table. |
| "Combo set" flyer image (3 combos × S/M/L/XL prices, T&C) | "COMBO SET PROMOTION" link on Promotions | A real HTML table on `promotions.html#combo`, with all four T&C lines. |
| Home gallery slideshow "1/9" | Home | The salon photos are spread across the pages (home, team "Inside the salon", services, promotions). |

## Facts kept, by source page

### Home
- "Feel right at home" paragraph (lightly punctuated: the em dash became a comma).
- "We love what we do" and both paragraphs.
- "Your signature, perfected" paragraph.
- "Above and beyond", "7-Day Guarantee": come back within 7 days for a free retouching.
- Address: 231 Joo Chiat Road, #01-01, Katong, Singapore 427490.
- Opening hours: Weekdays 10am to 7:30pm, Weekend 10am to 7pm.
- © line: the old footer said "© 2024 Salon 5". The new footer says "© 2026 Salon 5" so it does not look stale; change back if the owner prefers.

### Services (every price line)
- Director stylists: haircut with wash/blow/finishing from $80.
- Creative stylists: Men $48, Ladies $60, Student men (18 and below) $40, Student ladies (18 and below) $50.
- Haircut only: Kids cut boy (4 to 8) $35, Kids cut girl (4 to 8) $40.
- Colour (S/M/L/XL): Re-growth 105/120/140/160; Whole head colour (1 tone) 150/180/210/240; Classic highlights 200/240/270/300; Partial highlights 168/198/228/258; Caucasian highlights 250/300/340/380; Partial Caucasian highlights 180/220/250/280; Balayage/Foilyage 258/298/338/388; Airtouch 328/378/428/478; Colour correction from $350 and above; Pre-lightening 100/140/180/220; Toner 80/100/120/140; Vegan colour 20/30/40/50.
- Texture: Fringe rebond from $95; Fringe perm from $120; Roots perm from $100; Down perm from $50; Iron perm from $180; Cold perm 150/200/250/280; Digital perm 250/290/330/380; Treatment perm 320/360/400/450; Spiral perm 360/400/450/500; Customise perm from $300; Rebonding perm 350/380/430/480; Straight rebond 200/230/260/300.
- Hair care: NANOPLASTY 388/448/498/558; Cezanne 288/338/388/448; Goldwell keratin 320/380/430/490; Shiseido intensive 85/100/120/150; ADVANTE water 168/188/228/248; Tokio Inkarami 1st Class 188/228/268/288; OLAPLEX standalone 80/90/100/110; OLAPLEX add-on 30/40/50/50; K18 Pro 90/120/150/150; K18 add-on 40/40/60/60.
- Scalp care: MORIMANA Exosome Hair Anagen Therapy from $375 per session; OWAY Detox Ritual (herbs and clay) from $138.
- Head spa: Classic from $188; Signature from $288; Royal hair and head spa from $388.
- Beauty: Make-up from $100; Updo styling from $70.
- Hair length chart definitions (from the chart image).
- MARBB micro-bubble wash text, all six reasons, "Perfect before" list.

### The Team
- Carrie (Founder/Creative Director), Aiden, Connie, Esther (Creative Stylists), Yang (Colourist/Treatment Therapist), Jia En (Make Up Artist/Technician). Same order as the old page.
- Quote "Your hair shines the same way your heart loves." and the paragraph under it.

### Our works (old /portfolio)
- Titles and stylist credits come from the salon's own Instagram captions shown on that page (Carrie for most, Connie for Butterfly Layers; two posts name no stylist and none is given).

### Head Spa
- Intro paragraph, the five key benefits, "Additional services" (arm and hand massages), the four "What to expect" steps.
- "View spa card" PDF link kept exactly: https://www.salon5.net/_files/ugd/71f420_029508842c664b018590271745c7f20c.pdf
- Ritual durations (Classic 60 minutes, Signature 90 minutes, Royal 120 minutes) and the "Who it helps" list come from that PDF, which the old page links to. They were not visible on the old page itself.

### Promotions
- "Bundle and save more" paragraph.
- Combo sets: Hydra Colour Refresh 188/228/268/308; Hydra Smooth Rebond Ritual 238/288/338/388; Hydra Curl Ritual 268/308/368/438; contents of each; T&C: only senior stylists, limited-time offers, one special offer per customer, strictly by appointment.
- Birthday month 20%; Review 10% next visit; Bring a friend 10% haircuts/hair wash and 15% chemical or treatment; First timer 10% all hair services (except wash/blow, student's/kid's haircut); Referral 10% for both.

## Verified against the salon's own files (re-checked 2026-12-09)

Each item below was re-read from the file itself (the image viewed, the PDF pages rendered), not from notes.

| Item on the demo | Where it sits | Source file | What the source shows |
| --- | --- | --- | --- |
| Combo set prices, all 12 cells (S/M/L/XL) | `promotions.html#combo` | Flyer image https://static.wixstatic.com/media/71f420_8737337efd0041d89dedddb9b5947143~mv2.png (1240×1753 PNG), opened from the "COMBO SET PROMOTION" link on https://www.salon5.net/promotions | Hydra Colour Refresh $188 $228 $268 $308; Hydra Smooth Rebond Ritual $238 $288 $338 $388; Hydra Curl Ritual $268 $308 $368 $438. Columns headed S, M, L, XL. Every cell on the demo matches. |
| Contents of each set | same table | same flyer image | Haircut + One-Tone Colour / Straight Rebond / Hot Perm + Micro Bubble Wash + Hydra Boost. Matches. |
| Terms (four lines) | `ul.terms` under the combo table | same flyer image, "T&C:" block | "Only apply to Senior Stylists", "Limited-time offers", "Special offers to One per customer", "Strictly by Appointment". The demo keeps all four, lightly regrammared (applies; are one per customer). |
| Ritual durations 60, 90 and 120 minutes | `headspa.html#rituals` | Spa card PDF https://www.salon5.net/_files/ugd/71f420_029508842c664b018590271745c7f20c.pdf (6 pages), linked as "View spa card" on https://www.salon5.net/headspa | Page 1 "CLASSIC Head SPA by OWAY … Duration 60 minutes"; page 3 "Signature Head SPA by OWAY … Duration 90 minutes"; page 5 "Royal Hair & Head SPA by OWAY & Advante … Duration 120 minutes". Matches. |

Nothing had to be removed: all three items trace to the salon's own material.

## Links kept exactly

| Link | Where on old site | Where on new site |
| --- | --- | --- |
| Fresha booking: `https://www.fresha.com/a/salon5-singapore-231-joo-chiat-road-3yosbama/booking?menu=true&dppub=true` | Every "BOOK NOW" | Header, hero, contact, page actions, floating button on small screens |
| WhatsApp `https://wa.me/6587690955` | Footer icon, every "BOOK YOUR TREATMENT NOW" | Same, plus hero and footer |
| Email `mailto:enquiry@salon5.net` | Footer icon, "GET IN TOUCH" | Same |
| Instagram `https://www.instagram.com/salon5.sg` | Footer icon | Footer, home "Recent work", works page |
| Facebook `https://www.facebook.com/SALON5hairsalon` | Footer icon | Footer |
| Spa card PDF | Head Spa | Head Spa (twice) |

## Added (links and wording only, no new facts)
- "Get directions": a Google Maps search for the salon's own address.
- Plain-language page intros and section notes (for example "Not priced by length", "Starting prices from our full price list"). Each restates something the price list already shows.
- "Six people look after you" on the team page counts the six people the old page lists.

## Not carried over
- The Wix stock images on the old Promotions page (a birthday cake and two friends at a cafe): these are Wix library images licensed for Wix sites, so the salon's own photos are used instead.
- The auto-opening pop-ups: their content is kept as sections (see above).
