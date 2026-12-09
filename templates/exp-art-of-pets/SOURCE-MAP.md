# Source map: artofpets.com.sg → this demo

Crawled 2026-12-09: every page in the live site's `pages-sitemap.xml` (29 pages), the store sitemap (33 products) and every nav and footer link, with headless Chrome. Text, links and images were read from the rendered pages.

## Old navigation

Home · Grooming School (Professional Pet Grooming Course, Pet Owner Course, Instructors, Graduates, Affiliated School, Seminar, Registration, Copy of Registration, Resource) · Pet Salon (Professional Pet Grooming, Book a Groom, About our Groomers, Soofurmodel) · Puppies (Show Dogs link to Dog Show) · Shop · Contact. Floating WhatsApp button on every page. Footer: logo, Instagram, Facebook, SKC/KKF badge.

## New navigation

Header: ART OF PETS logo · School ▾ · Pet Salon ▾ · Puppies ▾ · Shop · Contact · WhatsApp us. Every drop-down item has a one-line plain description. Footer repeats every page, plus address, hours, phones, email, AVS licence, social links and the SKC/KKF badge. Floating WhatsApp button kept.

## Page by page

| Old page | New page | What is kept |
|---|---|---|
| `/` Home | `index.html` | Hero group photo, "Live to Groom", "Korean dog grooming school in Singapore"; the four doors (puppies, courses, grooming and spa, plus the shop); "Hello from the furry side" intro (since 2005, longest-running school); news: New champions made up (Sonador, Story) and FCI Grooming World Championship 2024 (Michelle Hutomo); Park Sang Hun teaser; Instagram and Facebook; WhatsApp. Added: the "we have moved" notice from the Contact page. |
| `/professional-pet-grooming-course` | `school.html` | Hero photo; "Why choose us" (all 7 points); credit card and instalments; course journey (20+20+20 = 60, optional Class C prep 20/40); certificate wording; what is not in the fee; all three fee options ($7,800 by stage, $6,630, $7,020) with their time limits; Class C prep $3,200; theory book $80; full syllabus for all three stages; schedule (day, night), monthly online booking, cap of 8, 3-day cancellation/MC rule, 1-student cancellation; payment methods; intake; Gold set $1,180 and Platinum set $1,590 with every item; Class B, A and Master Class preparation; FCI rules PDF; Our DNA, Accreditations, Flexibility, Achievements, Instructors, Internship, The big difference (kept in fold-outs); FAQ 1 to 7. "Aural hematomas" article moved to `for-groomers.html`. |
| `/book-classes` (Setmore embed for students) | `school.html#schedule`, `contact.html` | Link to `https://aopgsadmin.setmore.com/`; the cancellation rules. |
| `/registration` (Google Form) | `school.html`, `contact.html` | "Register now" links straight to the same Google Form. |
| `/copy-of-registration` (POWR form, in the nav as "Copy of Registration") | not carried | Looks like a leftover duplicate of Registration. The real Google Form is linked instead. Ask the owner. |
| `/pet-owner-course` | `owner-course.html` | Course text; its Google Form; both Google reviews (Madeleine Poh, Dan Koh) transcribed from the screenshot images. From inside the embedded Google Form (re-read 2026-12-09), now written on the page: One Day Basic Grooming Class, 2 hours, 40 Siglap Drive Singapore 456165; small dog $120, medium dog $180; course outline (nail clipping, nail filing, ear fur plucking, ear cleaning, shaving of paws, shaving of sanitary areas, shower demo, fluff drying demo, comb-through after shower, teeth brushing); equipment provided for on-site use; notes (dogs with ticks not allowed on site, only one small to medium dog per owner, minimum 1 and maximum 4 people); and what the form asks (name, dog's breed, mobile, email, whether you are bringing your dog). The nav description reads "One day, 2 hours, from $120". The image on the old page says "Owner class coming soon"; that text is not repeated. |
| `/instructors` | `teachers.html#park`, `#kimberly` | Park Sang Hun: titles, qualifications, full career text, judging career and year-by-year timeline (merged, see notes); photos. Kimberly Tan: titles, text, full competition record as a table. |
| `/affiliated-school` | `teachers.html#affiliated` | Mr Choi Deok Hwang: every title, book and career line. |
| `/graduates` | `teachers.html#graduates` | All 12 graduate photos with names. |
| `/seminar` | `teachers.html#seminar` | Artero Showoff, speaker Jang Sena, 24 May 2024, 1pm, 479 Joo Chiat Road Level 2, poster. Marked as past. The sign-up form is dropped because the event is over. |
| `/groomers-resource` | `for-groomers.html` | Grooming space ($15 per hour per table, room at a reasonable rate, bather $9 per hour), groomers and assistants, certification help (SKC, KKF, KCT), model dogs for rent (5 breeds), email. |
| `/professional-pet-grooming` | `salon.html` | Every rate for small, medium, large and poodles/doodles/huskies (now a size picker, all tables shown without JavaScript); price disclaimer; how to choose (groomer, senior, student); why we are different; how often to groom; packages (Silver, Gold, Platinum) and their terms; Ayurveda, medicated, CO2 Grooming Tab, nano-bubble and ozone spa text; non-anaesthetic dental text; full FAQ and terms; "updated 26 June 2018"; WhatsApp `wa.link/mhwuh6`; Book Online. |
| `/book-a-groom` (Setmore embed) | `salon.html#booking`, `contact.html` | Booking link `https://artofpets.setmore.com/`; the "times are automated" note; 24-hour cancellation. The old page's address (94 Guillemard Road) is out of date and not shown. |
| `/about-our-groomers` | `groomers.html` | All five groomers with titles and photos. |
| `/soofurmodel` | `student-grooming.html` | Intro; free styles; all style prices; student full groom $45 to $60; conditions; drop-off times (day and night class); how to WhatsApp 8222 7004 and in what format; all featured and style photos. |
| `/puppies-0` | `puppies.html` | Intro; AVS licence; all four current litters with every fact and puppy name; every earlier litter with its facts and sold status (folded); our story; show vs companion; why choose us; how to reserve (steps renumbered 1 to 6, the old list had two step 6s); breeds to expect in 2025; all 13 success stories; what are Mini Bichons. |
| `/dog-show` | `dog-shows.html` | Conformation, Noonbora text, Expo Dog Show 26 April 2025, SKC Dog Show Weekend 11 and 12 March 2023, a selection of the show photos, the Sonador poster and news. |
| `/shop` and product pages | `shop.html` | Intro, free shipping, all 20 listed products with prices and sale prices, each linking to its own product page on the live store (cart and checkout stay on the live store); the other 13 products in the store sitemap as links; link to the full store. |
| `/contact` | `contact.html`, footer | "We have moved", 40 Siglap Drive, Singapore 456165; school, salon and AVS licensed puppy sales; 8222 7004 / 9747 7889 (WhatsApp `wa.link/rx7jne`); licence AS25K00052; every day 10am to 7pm; artofpets@gmail.com; map link. |

## Live pages not in the old navigation (not carried)

These exist on the live site but are not linked from its menus, so they look retired or unfinished. Ask the owner before adding any of them.

- `/hotel`, `/copy-of-hotel`, `/daycare`, `/hotel-registration`, `/hotel-check-in`, `/hotel-check-out`: a pet hotel and daycare at 479 Joo Chiat Road #02-00 (AVS licence AVS00022), with rates. Not linked from the menu; the business has since moved.
- `/media`: TV and press (Kumar Goes Back to School 2014, Channel 8 2012, Straits Times 2011, Clubpets 2013, Artero videos). Good credibility content if the owner wants it back.
- `/copy-of-home`: an older home page with exam and competition results up to 2022 and the old two-address notice.
- `/copy-of-professional-pet-grooming`, `/copy-of-dog-show`: older copies of current pages.

## Links kept exactly

- General WhatsApp: `http://wa.link/qnvdfa` (header, floating button, school, puppies)
- Salon WhatsApp: `https://wa.link/mhwuh6`
- Contact WhatsApp: `http://wa.link/rx7jne`
- WhatsApp 8222 7004 (from Book a Groom): `https://wa.link/n1tskl`, used for student grooming, where the old page asked people to WhatsApp that number
- Groom booking: `https://artofpets.setmore.com/` · Class booking: `https://aopgsadmin.setmore.com/`
- Course registration and owner course Google Forms (same URLs as the embeds)
- Map: `https://maps.app.goo.gl/UEw6xmHUZQBR7od1A`
- Instagram `https://www.instagram.com/artofpets/`, Facebook `https://www.facebook.com/aopgs`
- FCI rules PDF on the live site's file store
- Email: shown as artofpets@gmail.com everywhere. On the old Contact page the visible text was artofpets@gmail.com but the link behind it was `artofpetshotel@gmail.com`; this demo uses the address people can read. The old Book a Groom page linked "info@mysite.com" (a Wix placeholder); not carried.

## Corrections and conflicts (for the owner to confirm)

### OWNER TO CONFIRM: typos on the live rate card that this demo normalised

| Live site (`/professional-pet-grooming`) | Shown in the demo (`salon.html`) | Why |
|---|---|---|
| Large dog, full groom by a senior groomer: "$305 to $255" | "$255 to $305" | Every other range runs low to high; the order looks reversed. Confirm the two numbers. |
| Small dog, full groom by a groomer, fully or part scissored: "$95 to $$125" | "$95 to $125" | Doubled dollar sign. |
| Small dog, full groom by a senior groomer, fully or part scissored: "$135 to $$185" | "$135 to $185" | Doubled dollar sign. |

### Other conflicts

- **Address.** The Contact page and the salon page both say "We have moved" to 40 Siglap Drive, Singapore 456165, for the school, salon and puppy sales. The Instagram bio and older pages still say 479 Joo Chiat Road #02 (school) and 94 Guillemard Road (salon). This demo uses 40 Siglap Drive throughout.
- **Bichon show clip (student):** the rate text says $90 (by students certified Class B or higher); the photo label says $60. The table shows $90; the photo tile shows no price.
- **Park Sang Hun's experience:** the live site says "more than 21 years" (home), "over 20 years of teaching since 2003" (instructors) and "over 25 years in the pet industry" (puppies). The demo says "taught since 2003" on the home page and keeps "over 25 years in the pet industry" where the puppies page said it.
- **Park Sang Hun's timeline:** the live page has two overlapping lists that disagree on some years. Merged into one: Elite 3rd Competition under 2016; "Appointed SKC Grooming Chairman" under 2013 and the JKC/KCT shadow judging under 2015, as the text of each line says.
- **Bichon litter of 13 June 2024:** text says "3 found good homes, 2 available"; all five photos are labelled sold. Both are kept as written.
- **"Breeds to expect in 2025"** is past; kept as written.
- **Pet owner course:** the old page image says "Owner class coming soon" while two reviews describe attending it. The demo offers the course form and WhatsApp, with no date or price, because the old site gives none.
