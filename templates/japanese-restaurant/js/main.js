/* =====================================================================
   KIYO 清 — ordering flow.
   No dependencies. The menu renders from KIYO_MENU; the cart lives in
   localStorage so a refresh mid-order loses nothing. Checkout validates
   like the real thing and, deliberately, submits to nothing.
   ===================================================================== */
(function () {
  'use strict';

  var MENU = window.KIYO_MENU || [];
  var byId = {};
  MENU.forEach(function (m) { byId[m.id] = m; });

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var money = function (cents) { return '$' + (cents / 100).toFixed(2); };

  var DELIVERY_FEE = 390;

  /* ==================================================================
     1. Render the menu
     ================================================================== */

  var TAG_LABEL = { vegetarian: 'Vegetarian', vegan: 'Vegan', 'gluten-free': 'Gluten-free', spicy: 'Spicy' };

  function tagWords(tags) {
    return tags.filter(function (t) {
      return TAG_LABEL[t] && !(t === 'vegetarian' && tags.indexOf('vegan') !== -1);
    }).map(function (t) { return TAG_LABEL[t]; }).join(', ');
  }

  function renderMenu() {
    var grids = {};
    [].slice.call(document.querySelectorAll('.grid[data-cat]')).forEach(function (g) {
      grids[g.getAttribute('data-cat')] = g;
    });
    var lastSub = '';
    MENU.forEach(function (m) {
      var g = grids[m.cat];
      if (!g) return;
      if (m.sub && m.sub !== lastSub) {
        var sh = document.createElement('p');
        sh.className = 'drinks-sub';
        sh.textContent = m.sub;
        g.appendChild(sh);
        lastSub = m.sub;
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'item';
      b.setAttribute('data-id', m.id);
      b.setAttribute('data-tags', m.tags.join(' '));
      b.setAttribute('aria-label', m.name + ', ' + money(m.price) + ', view options');
      b.innerHTML =
        '<span class="item-info">' +
          '<span class="item-name">' + m.name + '</span>' +
          '<span class="item-desc">' + m.desc + '</span>' +
          '<span class="item-foot"><span class="item-price">' + money(m.price) + '</span>' +
          '<span class="item-tags">' + tagWords(m.tags) + '</span></span>' +
        '</span>' +
        '<span class="item-media">' +
          '<img src="' + m.img + '" alt="" width="96" height="96" loading="lazy" decoding="async">' +
          '<span class="item-add" aria-hidden="true">+</span>' +
        '</span>';
      b.addEventListener('click', function () { openMod(m.id); });
      g.appendChild(b);
    });
  }
  renderMenu();

  /* opening hours in Portland time: [open, close] in minutes, Sunday first */
  var HOURS = [[720, 1260], [690, 1290], [690, 1290], [690, 1290], [690, 1290], [690, 1350], [690, 1350]];

  function portlandNow() {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), mins: +p.hour * 60 + +p.minute };
  }
  function clock(m) { return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }

  function paintStatus() {
    var el = $('hdStatus');
    if (!el) return;
    var n = portlandNow(), h = HOURS[n.day];
    el.textContent = n.mins >= h[0] && n.mins < h[1] ? 'Open until ' + clock(h[1])
      : n.mins < h[0] ? 'Closed, opens ' + clock(h[0])
      : 'Closed, opens ' + clock(HOURS[(n.day + 1) % 7][0]) + ' tomorrow';
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ==================================================================
     2. Header, tabs, scrollspy
     ================================================================== */

  var hd = $('hd');
  var tabs = [].slice.call(document.querySelectorAll('.tab'));
  var ink = $('tabInk');
  var cats = [].slice.call(document.querySelectorAll('.cat'));

  function setTab(cat) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-cat') === cat;
      t.classList.toggle('is-active', on);
      if (on && ink) {
        ink.style.width = t.offsetWidth * 0.55 + 'px';
        ink.style.transform = 'translateX(' + (t.offsetLeft + t.offsetWidth * 0.225) + 'px)';
        // keep the active tab in view when the row scrolls horizontally
        t.parentElement.scrollTo({ left: t.offsetLeft - 60, behavior: reduced ? 'auto' : 'smooth' });
      }
    });
  }

  window.addEventListener('scroll', function () {
    if (hd) hd.classList.toggle('is-stuck', window.scrollY > 8);
    var line = window.scrollY + 140;
    var current = 'mains';
    cats.forEach(function (c) { if (c.offsetTop <= line) current = c.id.replace('c-', ''); });
    if (!tabs.some(function (t) { return t.classList.contains('is-active') && t.getAttribute('data-cat') === current; })) {
      setTab(current);
    }
  }, { passive: true });

  window.addEventListener('load', function () { setTab('mains'); });
  window.addEventListener('resize', function () {
    var on = tabs.filter(function (t) { return t.classList.contains('is-active'); })[0];
    if (on) setTab(on.getAttribute('data-cat'));
  });

  /* ==================================================================
     3. Dietary filters
     ================================================================== */

  var chips = [].slice.call(document.querySelectorAll('.chip'));
  var filterLive = $('filterLive');

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-pressed', String(on));
      });
      var f = chip.getAttribute('data-filter');
      var shown = 0, total = 0;
      [].slice.call(document.querySelectorAll('.item')).forEach(function (el) {
        total++;
        var tags = (el.getAttribute('data-tags') || '').split(' ');
        var hit = f === 'all' || tags.indexOf(f) !== -1 ||
                  (f === 'spicy' && tags.indexOf('spicy-option') !== -1) ||
                  (f === 'vegetarian' && tags.indexOf('vegan') !== -1) ||
                  (f === 'gluten-free' && tags.indexOf('gluten-free-option') !== -1);
        el.classList.toggle('is-dim', !hit);
        if (hit) shown++;
      });
      if (filterLive) {
        filterLive.textContent = f === 'all'
          ? 'Showing all ' + total + ' items.'
          : shown + ' of ' + total + ' items match ' + chip.textContent.trim() + '.';
      }
    });
  });

  /* ==================================================================
     4. Modifier drawer
     ================================================================== */

  var modDrawer = $('modDrawer'), modVeil = $('modVeil');
  var modForm = $('modForm');
  var qty = 1;
  var currentItem = null;
  var lastFocus = null;

  function openMod(id) {
    var m = byId[id];
    if (!m) return;
    currentItem = m;
    qty = 1;
    $('qtyOut').textContent = '1';
    $('modImg').src = m.img;
    $('modTitle').textContent = m.name;
    $('modJp').textContent = m.jp;
    $('modDesc').textContent = m.desc;

    modForm.innerHTML = m.mods.map(function (g, gi) {
      var name = 'g' + gi;
      var input = g.type === 'pick'
        ? '<input type="radio" name="' + name + '" value="%i"%c>'
        : '<input type="checkbox" name="' + name + '" value="%i">';
      return '<fieldset class="mgroup"><legend>' + g.name +
        (g.type === 'pick' ? '<small>Choose one</small>' : '<small>Optional</small>') +
        '</legend><div class="mrow">' +
        g.options.map(function (o, oi) {
          return '<label class="mopt">' +
            input.replace('%i', oi).replace('%c', oi === 0 ? ' checked' : '') +
            '<span class="mopt-name">' + o[0] + '</span>' +
            '<span class="mopt-price">' + (o[1] ? '+' + money(o[1]) : '') + '</span>' +
            '</label>';
        }).join('') +
        '</div></fieldset>';
    }).join('');

    updateModPrice();

    lastFocus = document.activeElement;
    show(modVeil); show(modDrawer);
    lockPage(true);
    $('modClose').focus();
  }

  modForm.addEventListener('change', updateModPrice);

  function readMods() {
    if (!currentItem) return { picked: [], extra: 0 };
    var picked = [], extra = 0;
    currentItem.mods.forEach(function (g, gi) {
      [].slice.call(modForm.querySelectorAll('[name="g' + gi + '"]:checked')).forEach(function (inp) {
        var o = g.options[+inp.value];
        // default radio choices are noise on a ticket; record non-defaults and all adds
        if (g.type === 'add' || +inp.value !== 0) picked.push(o[0]);
        extra += o[1];
      });
    });
    return { picked: picked, extra: extra };
  }

  function updateModPrice() {
    if (!currentItem) return;
    var r = readMods();
    $('modPrice').textContent = money((currentItem.price + r.extra) * qty);
  }

  $('qtyPlus').addEventListener('click', function () { qty = Math.min(qty + 1, 12); $('qtyOut').textContent = qty; updateModPrice(); });
  $('qtyMinus').addEventListener('click', function () { qty = Math.max(qty - 1, 1); $('qtyOut').textContent = qty; updateModPrice(); });

  $('modAdd').addEventListener('click', function () {
    if (!currentItem) return;
    var r = readMods();
    addToCart(currentItem.id, qty, r.picked, currentItem.price + r.extra);
    closeOver(modDrawer, modVeil);
    toast(currentItem.name + ' added');
  });

  /* ==================================================================
     5. Cart
     ================================================================== */

  var KEY = 'kiyo.cart.v1';
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { cart = []; }
  // drop anything that no longer matches the menu (stale storage)
  cart = cart.filter(function (l) { return byId[l.id]; });

  function saveCart() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }

  function addToCart(id, n, mods, unit) {
    var sig = id + '|' + mods.join(',');
    var line = cart.filter(function (l) { return l.sig === sig; })[0];
    if (line) line.n += n;
    else cart.push({ sig: sig, id: id, n: n, mods: mods, unit: unit });
    saveCart();
    paintCart(true);
  }

  function cartCount() { return cart.reduce(function (a, l) { return a + l.n; }, 0); }
  function cartSub()   { return cart.reduce(function (a, l) { return a + l.unit * l.n; }, 0); }

  var cartbar = $('cartbar'), hdCartN = $('hdCartN');

  function paintCart(popped) {
    var n = cartCount(), sub = cartSub();

    if (hdCartN) { hdCartN.hidden = n === 0; hdCartN.textContent = n; }
    if (cartbar) {
      cartbar.hidden = n === 0;
      $('cartbarN').textContent = n;
      $('cartbarTotal').textContent = money(sub);
      if (popped && !reduced) {
        cartbar.classList.remove('is-pop');
        cartbar.offsetWidth;
        cartbar.classList.add('is-pop');
      }
    }

    var list = $('cartList');
    if (list) {
      list.innerHTML = cart.map(function (l, i) {
        var m = byId[l.id];
        return '<li class="cline">' +
          '<img src="' + m.img + '" alt="" width="54" height="54" loading="lazy">' +
          '<span><span class="cline-name">' + m.name + '</span>' +
          (l.mods.length ? '<span class="cline-mods">' + l.mods.join(' · ') + '</span>' : '') +
          '</span>' +
          '<span class="cline-right">' +
            '<span class="cline-price">' + money(l.unit * l.n) + '</span>' +
            '<span class="cline-qty">' +
              '<button type="button" data-dec="' + i + '" aria-label="Remove one ' + m.name + '">&minus;</button>' +
              '<output aria-live="polite">' + l.n + '</output>' +
              '<button type="button" data-inc="' + i + '" aria-label="Add one ' + m.name + '">+</button>' +
            '</span>' +
          '</span></li>';
      }).join('');
    }
    $('cartEmpty').hidden = n !== 0;
    $('cartSums').style.display = n === 0 ? 'none' : '';
    $('toCheckout').disabled = n === 0;
    $('toCheckout').style.opacity = n === 0 ? '.4' : '';

    $('sumSub').textContent = money(sub);
    $('sumTotal').textContent = money(sub);
  }

  $('cartList').addEventListener('click', function (ev) {
    var inc = ev.target.getAttribute('data-inc');
    var dec = ev.target.getAttribute('data-dec');
    if (inc !== null) { cart[+inc].n = Math.min(cart[+inc].n + 1, 12); }
    if (dec !== null) {
      cart[+dec].n--;
      if (cart[+dec].n <= 0) cart.splice(+dec, 1);
    }
    if (inc !== null || dec !== null) { saveCart(); paintCart(false); }
  });

  $('cartClear').addEventListener('click', function () {
    cart = []; saveCart(); paintCart(false);
  });

  /* ==================================================================
     6. Overlays (shared open/close plumbing)
     ================================================================== */

  function lockPage(on) {
    [document.querySelector('.skip'), $('hd'), $('top'), document.querySelector('.ft'), $('cartbar')].forEach(function (el) { if (el) el.inert = on; });
    document.body.style.overflow = on ? 'hidden' : '';
  }

  function show(el) { if (el) el.hidden = false; }

  function closeOver(drawer, veil) {
    if (drawer) drawer.hidden = true;
    if (veil) veil.hidden = true;
    lockPage(false);
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); lastFocus = null; }
  }

  var cartDrawer = $('cartDrawer'), cartVeil = $('cartVeil');

  function openCart() {
    paintCart(false);
    lastFocus = document.activeElement;
    show(cartVeil); show(cartDrawer);
    lockPage(true);
    $('cartClose').focus();
  }

  $('hdCart').addEventListener('click', openCart);
  cartbar.addEventListener('click', openCart);
  $('cartClose').addEventListener('click', function () { closeOver(cartDrawer, cartVeil); });
  $('modClose').addEventListener('click', function () { closeOver(modDrawer, modVeil); });
  modVeil.addEventListener('click', function () { closeOver(modDrawer, modVeil); });
  cartVeil.addEventListener('click', function () { closeOver(cartDrawer, cartVeil); });

  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    if (!$('checkout').hidden) { $('coBack').click(); return; }
    if (!modDrawer.hidden) closeOver(modDrawer, modVeil);
    if (!cartDrawer.hidden) closeOver(cartDrawer, cartVeil);
  });

  /* ==================================================================
     7. Checkout
     ================================================================== */

  var checkout = $('checkout');
  var payMethod = 'card';

  $('toCheckout').addEventListener('click', function () {
    if (!cartCount()) return;
    closeOver(cartDrawer, cartVeil);
    buildTimes();
    paintSummary();
    show(checkout);
    lockPage(true);
    $('coBack').focus();
  });

  $('coBack').addEventListener('click', function () {
    checkout.hidden = true;
    openCart();
  });

  /* fulfillment switches */
  var coWhen = $('coWhen'), coAddr = $('coAddr');
  [].slice.call(document.querySelectorAll('input[name="fulfil"]')).forEach(function (r) {
    r.addEventListener('change', function () {
      coWhen.hidden = r.value !== 'later';
      coAddr.hidden = r.value !== 'delivery';
      paintSummary();
    });
  });

  function isOpen() {
    var n = portlandNow(), h = HOURS[n.day];
    return n.mins >= h[0] && n.mins < h[1];
  }
  function firstPickup() {
    var n = portlandNow(), h = HOURS[n.day];
    return n.mins < h[0] ? clock(h[0] + 15) : clock(HOURS[(n.day + 1) % 7][0] + 15) + ' tomorrow';
  }

  function buildTimes() {
    $('asapWhen').textContent = isOpen() ? 'In 15 minutes' : 'From ' + firstPickup();
    var sel = $('coTime');
    sel.textContent = '';
    // quarter-hour slots from 45 minutes out, never past today's closing time
    var n = portlandNow(), h = HOURS[n.day];
    var m = Math.ceil((Math.max(n.mins, h[0]) + 45) / 15) * 15;
    for (var i = 0; i < 12 && m <= h[1]; i++, m += 15) sel.appendChild(new Option(clock(m), clock(m)));
    if (!sel.options.length) sel.appendChild(new Option('Tomorrow ' + clock(HOURS[(n.day + 1) % 7][0] + 15), 'tomorrow'));
  }

  /* demo address validation: format checks + a plausibility read-back */
  var adStreet = $('adStreet'), adZip = $('adZip'), addrCheck = $('addrCheck');
  var addrTimer = null;

  function checkAddress() {
    var street = adStreet.value.trim(), zip = adZip.value.trim();
    if (!street && !zip) { addrCheck.textContent = ''; addrCheck.className = 'addr-check'; return; }
    var streetOk = /^\d+\s+\S+/.test(street);
    var zipOk = /^97[0-9]{3}$/.test(zip);
    if (streetOk && zipOk) {
      addrCheck.textContent = 'We deliver to this ZIP.';
      addrCheck.className = 'addr-check ok';
    } else if (zip.length === 5 && !zipOk) {
      addrCheck.textContent = 'We only deliver to Portland ZIP codes starting with 97.';
      addrCheck.className = 'addr-check bad';
    } else {
      addrCheck.textContent = '';
      addrCheck.className = 'addr-check';
    }
  }
  [adStreet, adZip].forEach(function (el) {
    el.addEventListener('input', function () {
      clearTimeout(addrTimer);
      addrTimer = setTimeout(checkAddress, 350);
    });
  });

  /* wallet buttons: selecting one sidelines the card box */
  function setPay(method) {
    payMethod = method;
    $('payApple').setAttribute('aria-pressed', String(method === 'apple'));
    $('payGoogle').setAttribute('aria-pressed', String(method === 'google'));
    $('cardBox').classList.toggle('is-off', method !== 'card');
    $('payNote').textContent = method === 'card'
      ? 'We accept Visa, Mastercard and American Express.'
      : 'You will be asked to confirm in ' +
        (method === 'apple' ? 'Apple Pay' : 'Google Pay') + '.';
  }
  $('payApple').addEventListener('click', function () { setPay(payMethod === 'apple' ? 'card' : 'apple'); });
  $('payGoogle').addEventListener('click', function () { setPay(payMethod === 'google' ? 'card' : 'google'); });

  /* live formatting for card fields */
  $('ccNum').addEventListener('input', function () {
    var d = this.value.replace(/\D/g, '');
    var amex = /^3[47]/.test(d);
    d = d.slice(0, amex ? 15 : 16);
    this.value = amex
      ? [d.slice(0, 4), d.slice(4, 10), d.slice(10)].join(' ').trim()
      : d.replace(/(.{4})/g, '$1 ').trim();
  });
  $('ccExp').addEventListener('input', function () {
    var d = this.value.replace(/\D/g, '').slice(0, 4);
    this.value = d.length > 2 ? d.slice(0, 2) + ' / ' + d.slice(2) : d;
  });
  $('ccCvc').addEventListener('input', function () {
    this.value = this.value.replace(/\D/g, '').slice(0, 4);
  });

  function paintSummary() {
    var f = document.querySelector('input[name="fulfil"]:checked').value;
    var sub = cartSub();
    var fee = f === 'delivery' ? DELIVERY_FEE : 0;
    var rows = cart.map(function (l) {
      return '<div class="row"><span>' + l.n + ' × ' + byId[l.id].name + '</span><span>' + money(l.unit * l.n) + '</span></div>';
    }).join('');
    if (fee) rows += '<div class="row"><span>Delivery</span><span>' + money(fee) + '</span></div>';
    rows += '<div class="row total"><span>Total</span><span>' + money(sub + fee) + '</span></div>';
    $('coSummary').innerHTML = rows;
    $('coTotal').textContent = money(sub + fee);
  }

  /* validation */
  function bad(id, errId, msg) {
    var el = $(id), er = $(errId);
    var wrap = el.closest('.fld');
    wrap.classList.add('is-bad');
    er.textContent = msg;
    return el;
  }
  function clearBad() {
    [].slice.call(checkout.querySelectorAll('.fld.is-bad')).forEach(function (f) { f.classList.remove('is-bad'); });
    [].slice.call(checkout.querySelectorAll('.err')).forEach(function (e) { e.textContent = ''; });
  }

  $('coForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    clearBad();
    var f = document.querySelector('input[name="fulfil"]:checked').value;
    var firstBad = null;
    var mark = function (el) { if (!firstBad) firstBad = el; };

    if ($('coName').value.trim().length < 2) mark(bad('coName', 'eName', 'Enter your name.'));
    if (!/^[\d\s()+-]{7,}$/.test($('coPhone').value.trim())) mark(bad('coPhone', 'ePhone', 'Enter a phone number we can text.'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('coEmail').value.trim())) mark(bad('coEmail', 'eEmail', 'Enter a valid email address.'));

    if (f === 'delivery') {
      if (!/^\d+\s+\S+/.test(adStreet.value.trim())) mark(bad('adStreet', 'eStreet', 'Street number and name, e.g. 214 Alder Street.'));
      if (!/^97[0-9]{3}$/.test(adZip.value.trim())) mark(bad('adZip', 'eZip', 'Enter a Portland ZIP starting with 97.'));
    }

    if (payMethod === 'card') {
      var card = $('ccNum').value.replace(/\D/g, '');
      if (card.length !== (/^3[47]/.test(card) ? 15 : 16)) mark(bad('ccNum', 'eCcNum', 'Enter the full card number.'));
      var exp = $('ccExp').value.replace(/\D/g, '');
      var expOk = exp.length === 4 && +exp.slice(0, 2) >= 1 && +exp.slice(0, 2) <= 12;
      if (!expOk) mark(bad('ccExp', 'eCcExp', 'Enter the expiry as MM / YY.'));
      if ($('ccCvc').value.length < 3) mark(bad('ccCvc', 'eCcCvc', 'Enter the 3 or 4 digits.'));
    }

    if (firstBad) {
      firstBad.focus({ preventScroll: false });
      firstBad.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      return;
    }

    /* place the "order" */
    var no = 'K-' + String(Math.floor(100 + Math.random() * 900));
    $('doneNo').textContent = no;
    $('doneLine').textContent = f === 'delivery'
      ? (isOpen() ? 'Heading to ' + adStreet.value.trim() + ' in about 35 minutes.' : 'We will deliver to ' + adStreet.value.trim() + ' after we open.')
      : f === 'later'
        ? 'Ready for pickup at ' + $('coTime').selectedOptions[0].textContent + '.'
        : isOpen() ? 'Ready for pickup in about 15 minutes.' : 'Ready for pickup from ' + firstPickup() + '.';
    checkout.hidden = true;
    show($('doneSheet'));
    cart = []; saveCart(); paintCart(false);
    $('doneClose').focus();
  });

  $('doneClose').addEventListener('click', function () {
    $('doneSheet').hidden = true;
    lockPage(false);
    window.scrollTo({ top: $('menu').offsetTop - 120, behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ==================================================================
     8. Toast
     ================================================================== */

  var toastEl = $('toast'), toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2200);
  }

  paintCart(false);
})();
