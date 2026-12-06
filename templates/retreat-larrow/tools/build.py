"""Write the four Larrow pages from one template and one table of log entries.

usage: python -P tools/build.py      (rewrites index.html, midday.html, dusk.html, night.html)
Edit the copy here, not in the HTML. Units get a no-break space so "13 °C" never splits.
"""
import os, re, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://templates.thornburystudio.com/templates/retreat-larrow/'
NAV = [('index.html', '05:12', 'Dawn'), ('midday.html', '12:40', 'Midday'), ('dusk.html', '20:47', 'Dusk'), ('night.html', '23:58', 'Night')]

PAGES = [
dict(file='index.html', hero_alt='Low sun over a sea of cloud filling the valley, with dark fir forest below.', key='dawn', time='05:12', entry=1, wind='430,0.45,0.2', dim='.06',
  title='Larrow, 05:12: cloud down to 640 metres',
  desc='Larrow is a twelve-room house at 1,240 m above a mountain lake. Its warden keeps a log; this is the 05:12 entry for 16 June. A fictional concept.',
  h1=['Cloud down to 640 metres.', 'The house is above it.'],
  lede='Valley cloud overnight, as forecast. It should lift by seven. Breakfast goes out to the doors at 06:30, and the kettle in the boot room is on from 05:40.',
  readings=[('Cloud base', '640 m, in the valley'), ('Visibility', '60 km over the cloud'), ('Pressure', 'rising'), ('Sun', 'up 05:12, down 21:09')],
  seen='Two deer on the top meadow at 04:50. Snow still lying in the gully at the second bend of the ridge path.',
  span='05:00 to 08:00', notes_title='What the house does before breakfast',
  hours=[('05:12', 'Sun over the east ridge. Rooms 1 to 4 face east and get it first. The blinds are thin on purpose; heavier ones are in the drawer under the bed.'),
         ('05:40', 'Kettle on in the boot room. Coffee and tea are there for whoever is up. Nobody needs to ask.'),
         ('06:30', "Breakfast to the doors in a basket: rye from yesterday's bake, eggs from the farm below the lake, butter, a flask. From 08:00 the long table is laid if you would rather sit."),
         ('07:10', 'The cloud starts to lift off the valley floor. The track down stays wet under the trees until about ten. Boots, not trainers.')],
  clips=[('dawn-stove', 'tall', 'Kindling catching behind the open door of a wood stove.', '04:55, the boot-room stove, lit before anyone is up.', ''),
         ('dawn-mist', 'band', 'Cloud moving up through fir forest on a steep slope.', '05:05, the top of the cloud, about two hundred metres below the house.', '')],
  house_kicker='The house', house_title='Twelve rooms, one long table, and no road for the last 3.2 km.',
  facts=[('Built', '1931, as a forestry hut. Rebuilt in 2009 on the old stone footings, in larch and fir from the slope below.'),
         ('Rooms', 'Twelve, each with its own washroom. Rooms 1 to 4 face east, 5 to 8 the lake, 9 to 12 the west ridge.'),
         ('Getting up', 'The road stops at the lower farm. From there it is 3.2 km and 290 m of climb, about an hour on foot. Bags go up on the cart.'),
         ('Signal', 'None above the lake. There is a landline in the boot room, and the warden carries a radio.')],
  next=('midday.html', 'midday', 'Next entry', '12:40, the lake at 13 °C', 'Read the midday entry')),

dict(file='midday.html', hero_alt='A long lake below forested slopes and a snow-streaked ridge, under high cloud.', key='midday', time='12:40', entry=2, wind='620,0.6,0.24', dim='.08',
  title='Larrow, 12:40: lake 13 °C at the jetty',
  desc="The 12:40 entry in the warden's log at Larrow, a twelve-room house above a mountain lake: the swim, the walk, lunch on the terrace. A fictional concept.",
  h1=['Lake 13 °C at the jetty.', 'Three swam before lunch.'],
  lede='The wind came round to the south-west at eleven. Lunch is on the terrace at one; if it gets up past 25 km/h we move it inside.',
  readings=[('Wind on the ridge', '20 km/h'), ('Visibility', '40 km, haze to the south'), ('Pressure', 'falling slowly'), ('UV index', '5, even through the cloud')],
  seen='One of the three went round the island. The bottom rung of the jetty ladder is loose again; mind it until it is fixed.',
  span='11:00 to 15:00', notes_title='The middle of the day',
  hours=[('11:00', 'The ridge path is dry by now. The loop over the top and back by the lake is 6.4 km with 310 m of climb, about three hours with stops.'),
         ('12:00', 'Swimming from the jetty, 13 °C today. Two towels per room and a bench by the boathouse. The sauna is not lit until five.'),
         ('13:00', 'Lunch on the terrace: soup, bread, cheese from the farm below, and whatever is left from last night’s supper.'),
         ('14:00', 'Quiet hours in the house until four. The library has the maps, the bird book and the old forestry logs back to 1968.')],
  clips=[('midday-isle', 'tall', 'The lake from above, with a small wooded island off the near shore.', '12:10, the lake from the ridge path. Swimmers go round the island.', '62% 50%'),
         ('midday-tarn', 'band', 'A shallow tarn in an open meadow with scattered firs, in hazy light.', '11:30, the upper tarn, forty minutes above the house, in the haze before lunch.', '50% 70%')],
  house_kicker='The lake and the walk', house_title='Larrow Water is 900 m long and never warmer than 16 °C.',
  facts=[('The lake', '1,186 m up, 900 m long, 22 m at its deepest. Warmest in early August, at about 16 °C.'),
         ('The upper tarn', 'Forty minutes above the house on the meadow path. Shallow, peaty, and a few degrees warmer than the lake.'),
         ('The boat', 'One rowing boat at the jetty. Life jackets hang inside the boathouse door.'),
         ('Paths', 'Marked with a red band on the trees and printed on the map in every room. The ridge path is closed when the warden says so.')],
  next=('dusk.html', 'dusk', 'Next entry', '20:47, light off the ridge', 'Read the dusk entry')),

dict(file='dusk.html', hero_alt='Evening light across a wide valley and a rocky outcrop, seen from above.', key='dusk', time='20:47', entry=3, wind='380,0.35,0.18', dim='.1',
  title='Larrow, 20:47: light off the west ridge',
  desc="The 20:47 entry in the warden's log at Larrow, a twelve-room house above a mountain lake: supper, the sauna, the ridge rooms. A fictional concept.",
  h1=['Light goes off the west ridge', 'eleven minutes before sunset.'],
  lede='Supper at 19:30 ran long, so coffee went out to the terrace. The wind has dropped and the lake is nearly flat.',
  readings=[('Wind', 'dropping'), ('Visibility', '70 km'), ('Sun', 'off the ridge 20:58, sets 21:09')],
  seen='Bats out over the lake from 20:30. The last two from supper went down to the sauna at twenty past eight.',
  span='17:00 to 22:00', notes_title='The evening, by the clock',
  hours=[('17:00', 'Sauna stove lit. Wood-fired, six at a time, and the lake for the cold part.'),
         ('19:30', 'Supper at the long table: one menu, fourteen seats, served all at once. Tell the kitchen before noon about anything you cannot eat.'),
         ('20:47', 'Rooms 9 to 12 face the west ridge. The light comes in level and goes off the far wall in about a quarter of an hour.'),
         ('21:30', 'Generator on until 23:00 for the washing up and hot water. After that the house runs on what the panels stored.')],
  clips=[('dusk-sauna', 'tall', 'A hand ladling water onto the hot stones of a sauna stove.', '17:20, the sauna by the jetty. Water on the stones every few minutes.', '28% 50%'),
         ('dusk-snag', 'band', 'Low sun behind two dead firs on a ridge, with forest falling away to the valley.', '20:30, the dead firs on the west shoulder. Lightning, August 1998. We leave them.', '50% 45%')],
  house_kicker='Supper and the sauna', house_title='Supper is one menu a night, cooked for the house only.',
  facts=[('Kitchen', 'Cooks for the house only, one menu a night. Bread every second day, meat from the farm below, fish from the lake when the warden has time.'),
         ('Sauna', 'Wood-fired, by the jetty, six at a time. Lit at 17:00 from May to September.'),
         ('Ridge rooms', '9 to 12, facing west, with the biggest windows in the house. Two of them have a stove.'),
         ('Bats', 'They roost in the boathouse eaves, so the boathouse light stays off after dusk.')],
  next=('night.html', 'night', 'Next entry', '23:58, no moon, no cloud', 'Read the night entry')),

dict(file='night.html', hero_alt='The Milky Way over the tops of fir trees.', key='night', time='23:58', entry=4, wind='300,0.08,0.05', dim='0',
  title='Larrow, 23:58: no moon, no cloud',
  desc="The 23:58 entry in the warden's log at Larrow, a twelve-room house above a mountain lake: the roof deck, the stars, the season. A fictional concept.",
  h1=['No moon, no cloud.', 'The Milky Way is overhead by one.'],
  lede='Clear from horizon to horizon, and no wind. Outside lights stay off after eleven so the sky stays dark.',
  readings=[('Moon', 'new on the 15th, not up'), ('Faintest star, by eye', 'magnitude 6.2'), ('Dew', 'on everything by 23:30')],
  seen='One long meteor low in the south-east at 23:41, and two satellites. Binoculars back on the hook at 23:50.',
  span='22:00 to 02:00', notes_title='After the generator goes off',
  hours=[('22:40', 'Last of the colour in the west. A pale band stays low in the north until about half past twelve.'),
         ('23:00', 'Generator off. The rooms run on the batteries until morning, and the reading lamps switch to red after midnight so your eyes stay used to the dark.'),
         ('23:30', 'Roof deck open until 02:00. Blankets are in the chest at the top of the stairs, and the star chart by the door is the one for June.'),
         ('01:00', 'The Milky Way is overhead. Binoculars hang by the boot-room door, 10x42. Please bring them back in; the dew gets into them.')],
  clips=[('night-lake', 'tall', 'Mountains and stars reflected in a still lake at night.', '23:20, the lake from the boathouse. No wind, so the ridge is in it twice.', '50% 30%'),
         ('night-boat', 'band', 'Stars between tall firs, with a small boat moored in a dark bay below.', '23:40, the bay below the boathouse, through the firs on the shore.', '50% 80%')],
  house_kicker='The season', house_title='Open from the middle of May to the middle of October.',
  facts=[('Season', '15 May to 15 October. From November the track is under snow, and the warden goes down to the farm.'),
         ('Arriving', 'Train to the valley, the post bus to the lower farm (two a day), then the 3.2 km on foot. The house letter has the times.'),
         ('Power', 'Solar panels and a battery store, with a generator for the evening only. Nothing above 1,000 watts, so no hair dryers.'),
         ('Dark', 'No town lights within 30 km, and the farm below switches its yard light off at ten. The torches by every bed are red.')],
  next=('index.html', 'dawn', 'Back to the first entry', '05:12, cloud down to 640 metres', 'Read the dawn entry')),
]

# the day's readings, one value per entry (05:12, 12:40, 20:47, 23:58)
SERIES = [('Air', '°C', ['4.1', '17.8', '12.6', '6.2']),
          ('Lake, at the jetty', '°C', ['9.4', '13.1', '13.4', '13.0']),
          ('Wind', 'km/h', ['NW 6', 'SW 11', 'W 4', 'calm']),
          ('Pressure', 'hPa', ['1021', '1018', '1017', '1017']),
          ('Cloud', 'eighths', ['1', '7', '2', '0']),
          ('Humidity', '%', ['92', '54', '61', '78'])]
DAY = [(5 * 60 + 12) / 1440, (12 * 60 + 40) / 1440, (20 * 60 + 47) / 1440, (23 * 60 + 58) / 1440]
SUN = ((5 * 60 + 12) / 1440, (21 * 60 + 9) / 1440)

UNITS = re.compile(r'(\d) (°C|km/h|hPa|km|m\b|metres|minutes|watts)')
def t(s):  # escape, then glue numbers to their units
    return UNITS.sub(lambda m: m.group(1) + '&nbsp;' + m.group(2), html.escape(s, quote=False))

ICON_PAUSE = '<svg class="i-pause" viewBox="0 0 14 14" aria-hidden="true"><rect x="2.5" y="2" width="3" height="10" rx=".6" fill="currentColor"/><rect x="8.5" y="2" width="3" height="10" rx=".6" fill="currentColor"/></svg><svg class="i-play" viewBox="0 0 14 14" aria-hidden="true" style="display:none"><path d="M3.5 2.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L4.4 1.7a.6.6 0 0 0-.9.5z" fill="currentColor"/></svg>'
ICON_SOUND = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1.5 5h2.2L7 2.2v9.6L3.7 9H1.5z" fill="currentColor"/><path d="M9.3 4.6c.8.7 1.2 1.5 1.2 2.4s-.4 1.7-1.2 2.4M11 3c1.3 1.1 2 2.5 2 4s-.7 2.9-2 4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>'
ARROW = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h11M10 4.5 14.5 9 10 13.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
PHONE = '(max-width: 860px) and (orientation: portrait)'

def page(p):
    k = p['key']
    nav = '\n'.join(f'      <li><a href="{f}"{" aria-current=\"page\"" if f == p["file"] else ""}><span class="t">{tm}</span><span class="n">{n}</span></a></li>' for f, tm, n in NAV)
    readings = '\n'.join(f'        <div><dt>{t(a)}</dt><dd>{t(b)}</dd></div>' for a, b in p['readings'])
    cur = p['entry'] - 1
    heads = ''.join(f'<th scope="col" class="now">{tm}</th>' if i == cur else f'<th scope="col"><a href="{f}">{tm}</a></th>' for i, (f, tm, n) in enumerate(NAV))
    rows = '\n'.join(f'          <tr><th scope="row">{t(lbl)} <span>{t(unit)}</span></th>' + ''.join(f'<td{" class=\"now\"" if i == cur else ""}>{t(v)}</td>' for i, v in enumerate(vals)) + '</tr>' for lbl, unit, vals in SERIES)
    ticks = ''.join(f'<b class="{"now" if i == cur else ""}{" end" if i == 3 else ""}" style="left:{x * 100:.2f}%"><span>{NAV[i][1]}</span></b>' for i, x in enumerate(DAY))
    dayline = (f'<div class="dayline rv" style="--d:0" role="img" aria-label="16 June: sun up 05:12, down 21:09. This is entry {p["entry"]} of 4, at {p["time"]}.">'
               f'<i style="left:{SUN[0] * 100:.2f}%;width:{(SUN[1] - SUN[0]) * 100:.2f}%"></i>{ticks}</div>')
    hours = '\n'.join(f'        <li class="rv"><time>{a}</time><p>{t(b)}</p></li>' for a, b in p['hours'])
    def clip(name, shape, alt, cap, pos, ind='    '):
        st = f' style="object-position:{pos}"' if pos else ''
        return f'''{ind}<figure class="clip {shape} rv" data-film>
{ind}  <img src="img/{name}.webp" alt="{t(alt)}" width="1280" height="720" loading="lazy" decoding="async"{st}>
{ind}  <video muted loop playsinline preload="none" aria-hidden="true" data-src="video/{name}.mp4"{st}></video>
{ind}  <figcaption>{t(cap)}</figcaption>
{ind}</figure>'''
    clip_tall = clip(*p['clips'][0]); clip_band = clip(*p['clips'][1], ind='  ')
    facts = '\n'.join(f'      <div><dt>{t(a)}</dt><dd>{t(b)}</dd></div>' for a, b in p['facts'])
    nf, nk, nkick, nstrong, ngo = p['next']
    h1 = ' '.join(f'<span>{t(x)}</span>' for x in p['h1'])
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t(p['title'])}</title>
<meta name="description" content="{html.escape(p['desc'])}">
<meta name="theme-color" content="#0c0d0b">
<link rel="icon" href="img/mark.svg" type="image/svg+xml">
<link rel="preload" href="fonts/newsreader-roman.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="img/{k}.webp" as="image" media="not ({PHONE})">
<link rel="preload" href="img/{k}-phone.webp" as="image" media="{PHONE}">
<link rel="stylesheet" href="css/larrow.css">
<meta property="og:type" content="website">
<meta property="og:title" content="{html.escape(p['title'])}">
<meta property="og:description" content="{html.escape(p['desc'])}">
<meta property="og:url" content="{BASE}{p['file']}">
<meta property="og:image" content="{BASE}img/og-{k}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{BASE}img/og-{k}.jpg">
</head>
<body data-wind="{p['wind']}" style="--dim:{p['dim']}">
<a class="skip" href="#main">Skip to the entry</a>

<header class="top">
  <a class="mark" href="index.html"><b>Larrow</b><span>1,240&nbsp;m</span></a>
  <nav class="log-nav" aria-label="The log, 16 June">
    <ol>
{nav}
    </ol>
  </nav>
  <div class="ctl">
    <button type="button" data-pause>{ICON_PAUSE}<span class="lbl">Pause film</span></button>
    <button type="button" data-sound>{ICON_SOUND}<span class="lbl">Play wind</span></button>
  </div>
</header>

<main id="main">
  <section class="hero" aria-labelledby="entry-title">
    <div class="film" data-film data-hero>
      <picture>
        <source media="{PHONE}" srcset="img/{k}-phone.webp">
        <img src="img/{k}.webp" alt="{t(p['hero_alt'])}" width="1920" height="1080" fetchpriority="high">
      </picture>
      <video muted loop playsinline preload="none" aria-hidden="true" data-src="video/{k}.mp4" data-src-phone="video/{k}-phone.mp4"></video>
    </div>
    <div class="entry-head">
      {dayline}
      <p class="stamp rv" style="--d:0"><span class="now">{p['time']}</span><span>Tuesday 16 June 2026</span><span>Entry {p['entry']} of 4</span></p>
      <h1 id="entry-title" class="rv" style="--d:1">{h1}</h1>
      <p class="lede rv" style="--d:2">{t(p['lede'])}</p>
    </div>
  </section>

  <section class="log" aria-labelledby="log-title">
    <div class="log-head rv">
      <p class="kicker">The log, 16 June</p>
      <h2 id="log-title">Readings at {p['time']}</h2>
    </div>
    <div class="log-data rv">
      <table class="series">
        <caption>The day’s readings at each entry. This entry is {p['time']}.</caption>
        <thead><tr><td></td>{heads}</tr></thead>
        <tbody>
{rows}
        </tbody>
      </table>
      <dl class="readings">
{readings}
      </dl>
    </div>
    <div class="seen rv">
      <p>{t(p['seen'])}</p>
      <p class="sig">Initialled M. H., warden</p>
    </div>
  </section>

  <section class="notes" aria-labelledby="notes-title">
    <div class="notes-text">
      <div class="notes-head rv">
        <p class="kicker">{t(p['span'])}</p>
        <h2 id="notes-title">{t(p['notes_title'])}</h2>
      </div>
      <ol class="hours">
{hours}
      </ol>
    </div>
{clip_tall}
  </section>

{clip_band}

  <section class="house" aria-labelledby="house-title">
    <div class="house-head rv">
      <p class="kicker">{t(p['house_kicker'])}</p>
      <h2 id="house-title">{t(p['house_title'])}</h2>
    </div>
    <dl class="rv">
{facts}
    </dl>
  </section>

  <a class="next" href="{nf}">
    <img src="img/{nk}.webp" alt="" width="1920" height="1080" loading="lazy" decoding="async">
    <span class="next-in">
      <span><span class="kicker">{t(nkick)}</span><strong>{t(nstrong)}</strong></span>
      <span class="go">{t(ngo)} {ARROW}</span>
    </span>
  </a>
</main>

<footer class="foot">
  <p>Larrow is a fictional place, made for a website template. Nothing here can be booked. The films are real footage from Pexels by Alex Moliski, Dmitry Varennikov and L R.J., graded and cut for these pages.</p>
  <p><a href="../../index.html">Website Collection</a> by Thornbury Studio, 2026</p>
</footer>

<script src="js/larrow.js" defer></script>
</body>
</html>
'''

if __name__ == '__main__':
    for p in PAGES:
        with open(os.path.join(ROOT, p['file']), 'w', encoding='utf-8', newline='\n') as f: f.write(page(p))
        print('wrote', p['file'])
