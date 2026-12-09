/* Experimental preview gate.
 *
 * A client-side password prompt in front of the private concept demos under
 * /templates/exp-*. It is a deterrent for casual visitors, not security: the
 * pages are plain static files and anyone who reads this script can get past
 * it. See experimental/README.md.
 *
 * One file, three roles, picked by the data-gate-role attribute on its tag:
 *   (none)  an experimental page. Hides the page before it paints and asks for
 *           the password, unless this tab is already unlocked.
 *   hub     the catalog hub. Cards marked data-gate ask before they open.
 *   admin   experimental/admin.html. Only exposes window.ExpGate.
 *
 * Storage:
 *   localStorage   expGate.hash  {"salt","hash"} for this browser; absent means
 *                                the default password (0000), whose salted
 *                                SHA-256 ships below.
 *   sessionStorage expGate.open  the hash this tab was unlocked against, so a
 *                                password change locks other tabs again.
 */
(function () {
  'use strict';

  var KEY_HASH = 'expGate.hash';
  var KEY_OPEN = 'expGate.open';
  var MIN_LENGTH = 4;
  // sha256('120ea100d14de1c40ce86f635ac1c4b5' + ':' + '0000')
  var DEFAULT_RECORD = {
    salt: '120ea100d14de1c40ce86f635ac1c4b5',
    hash: '3af9007451d094120fe2c99cbca619aeb9f16dbe3ac6781e4ebbc860168278a6'
  };

  var script = document.currentScript;
  var role = script ? script.getAttribute('data-gate-role') : null;
  var pageName = script ? script.getAttribute('data-gate-name') : null;
  // gate.js lives in /experimental/, so one level up is the catalog root.
  var hubUrl = script && script.src ? new URL('../', script.src).href : '/';

  /* ---------- storage (any of it may be blocked; never throw) ---------- */

  function readRecord() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY_HASH));
      if (r && /^[0-9a-f]{32}$/.test(r.salt) && /^[0-9a-f]{64}$/.test(r.hash)) return r;
    } catch (e) { /* fall through to the default */ }
    return DEFAULT_RECORD;
  }

  function isOpen() {
    try { return sessionStorage.getItem(KEY_OPEN) === readRecord().hash; }
    catch (e) { return false; }
  }

  function markOpen() {
    try { sessionStorage.setItem(KEY_OPEN, readRecord().hash); return true; }
    catch (e) { return false; }
  }

  /* ---------- hashing ---------- */

  function toHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }

  function digest(salt, password) {
    if (!window.crypto || !crypto.subtle) {
      return Promise.reject(new Error('no-crypto'));
    }
    var bytes = new TextEncoder().encode(salt + ':' + password);
    return crypto.subtle.digest('SHA-256', bytes).then(toHex);
  }

  function verify(password) {
    var r = readRecord();
    return digest(r.salt, password).then(function (h) { return h === r.hash; });
  }

  // Change or reset the password for this browser. Both need the current one.
  // Resolves { ok: true } or { ok: false, error: 'wrong' | 'short' | 'storage' }.
  function change(current, next) {
    if (String(next).length < MIN_LENGTH) return Promise.resolve({ ok: false, error: 'short' });
    return verify(current).then(function (good) {
      if (!good) return { ok: false, error: 'wrong' };
      var salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
      return digest(salt, next).then(function (hash) {
        try { localStorage.setItem(KEY_HASH, JSON.stringify({ salt: salt, hash: hash })); }
        catch (e) { return { ok: false, error: 'storage' }; }
        markOpen();
        return { ok: true };
      });
    });
  }

  function reset(current) {
    return verify(current).then(function (good) {
      if (!good) return { ok: false, error: 'wrong' };
      try { localStorage.removeItem(KEY_HASH); }
      catch (e) { return { ok: false, error: 'storage' }; }
      markOpen();
      return { ok: true };
    });
  }

  /* ---------- the prompt ---------- */

  var CSS = [
    '.xg,.xg *{box-sizing:border-box;margin:0;padding:0;letter-spacing:normal;text-transform:none;text-shadow:none}',
    '.xg{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;',
    'font:15px/1.55 Inter,"Segoe UI",system-ui,-apple-system,sans-serif;color:#f2f1ec;',
    'background:rgba(6,6,8,.8);-webkit-font-smoothing:antialiased;animation:xg-fade .2s ease}',
    '.xg--page{background:#0a0a0c}',
    '.xg .xg-box{width:min(420px,100%);background:#121215;border:1px solid #2c2d33;border-radius:16px;',
    'padding:28px 24px 24px;box-shadow:0 30px 80px -30px rgba(0,0,0,.9);animation:xg-in .24s cubic-bezier(.2,.9,.3,1)}',
    '.xg .xg-lock{display:block;width:22px;height:22px;color:#b6935f;margin-bottom:14px}',
    '.xg .xg-title{font:500 22px/1.25 Fraunces,Georgia,"Times New Roman",serif;color:#f2f1ec;margin-bottom:6px}',
    '.xg .xg-desc{color:#a3a3ad;margin-bottom:20px}',
    '.xg .xg-label{display:block;font-size:13px;font-weight:600;color:#d6d5cf;margin-bottom:6px}',
    '.xg .xg-input{display:block;width:100%;min-height:48px;padding:10px 14px;font:inherit;font-size:16px;',
    'color:#f2f1ec;background:#0a0a0c;border:1px solid #3a3b42;border-radius:10px;outline:none}',
    '.xg .xg-input:focus{border-color:#b6935f;box-shadow:0 0 0 3px rgba(182,147,95,.35)}',
    '.xg .xg-input[aria-invalid="true"]{border-color:#ff7a75}',
    '.xg .xg-err{min-height:22px;margin:8px 0 14px;font-size:14px;color:#ff8a85}',
    '.xg .xg-actions{display:flex;flex-wrap:wrap;gap:10px}',
    '.xg .xg-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 22px;',
    'font:inherit;font-weight:600;border-radius:999px;cursor:pointer;text-decoration:none;',
    'border:1px solid #3a3b42;background:transparent;color:#f2f1ec;transition:background .2s,border-color .2s,color .2s}',
    '.xg .xg-btn:hover{border-color:#b6935f}',
    '.xg .xg-btn--go{background:#f2f1ec;border-color:#f2f1ec;color:#0a0a0c}',
    '.xg .xg-btn--go:hover{background:#b6935f;border-color:#b6935f}',
    '.xg .xg-btn[disabled]{opacity:.6;cursor:progress}',
    '.xg .xg-btn:focus-visible{outline:2px solid #b6935f;outline-offset:3px}',
    '.xg .xg-shake{animation:xg-shake .4s ease}',
    '@keyframes xg-fade{from{opacity:0}to{opacity:1}}',
    '@keyframes xg-in{from{opacity:0;transform:translateY(12px) scale(.985)}to{opacity:1;transform:none}}',
    '@keyframes xg-shake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}',
    '@media (prefers-reduced-motion:reduce){.xg,.xg .xg-box,.xg .xg-shake{animation:none}.xg .xg-btn{transition:none}}',
    // Page role: nothing of the page shows or can be reached until unlocked.
    'html.xg-locked{overflow:hidden!important;background:#0a0a0c!important}',
    'html.xg-locked>body{visibility:hidden!important;opacity:0!important}'
  ].join('');

  function addStyle() {
    if (document.getElementById('xg-style')) return;
    var s = document.createElement('style');
    s.id = 'xg-style';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  var LOCK_SVG = '<svg class="xg-lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/>' +
    '<path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';

  var openPrompt = null;

  // Shows the password prompt. Resolves true once the right password is given
  // (this tab is then unlocked), false if the visitor closes it.
  //   opts.name         what is being opened, e.g. "Salon5"
  //   opts.page         true on an experimental page: nothing to go back to,
  //                     so it cannot be dismissed and offers a link to the hub
  //   opts.mount        element to attach to (default document.body)
  //   opts.returnFocus  element to focus again after closing
  function prompt(opts) {
    opts = opts || {};
    if (openPrompt) return openPrompt;
    addStyle();

    var root = document.createElement('div');
    root.className = 'xg' + (opts.page ? ' xg--page' : '');
    root.innerHTML =
      '<div class="xg-box" role="dialog" aria-modal="true" aria-labelledby="xg-title" aria-describedby="xg-desc">' +
        LOCK_SVG +
        '<h2 class="xg-title" id="xg-title">Password needed</h2>' +
        '<p class="xg-desc" id="xg-desc"></p>' +
        '<form class="xg-form" novalidate>' +
          '<label class="xg-label" for="xg-pass">Password</label>' +
          '<input class="xg-input" id="xg-pass" type="password" autocomplete="off" autocapitalize="off" ' +
            'spellcheck="false" aria-describedby="xg-err" aria-invalid="false">' +
          '<p class="xg-err" id="xg-err" role="alert"></p>' +
          '<div class="xg-actions">' +
            '<button class="xg-btn xg-btn--go" type="submit">Open</button>' +
            (opts.page
              ? '<a class="xg-btn" href="' + hubUrl + '">Back to the collection</a>'
              : '<button class="xg-btn" type="button" data-xg-close>Cancel</button>') +
          '</div>' +
        '</form>' +
      '</div>';

    var name = opts.name ? String(opts.name).trim() : '';
    root.querySelector('#xg-desc').textContent = name
      ? name + ' is a private concept preview. Enter the password to open it.'
      : 'This is a private concept preview. Enter the password to open it.';

    var box = root.querySelector('.xg-box');
    var form = root.querySelector('form');
    var input = root.querySelector('#xg-pass');
    var err = root.querySelector('#xg-err');
    var go = root.querySelector('.xg-btn--go');
    var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finish;

    openPrompt = new Promise(function (resolve) { finish = resolve; });

    function close(result) {
      document.removeEventListener('keydown', onKey, true);
      if (root.parentNode) root.parentNode.removeChild(root);
      if (!opts.page) document.documentElement.style.overflow = prevOverflow;
      openPrompt = null;
      if (opts.returnFocus && opts.returnFocus.focus) opts.returnFocus.focus();
      finish(result);
    }

    function fail(text) {
      err.textContent = text;
      input.setAttribute('aria-invalid', 'true');
      input.select();
      if (!reduced) {
        box.classList.remove('xg-shake');
        void box.offsetWidth;          // restart the animation
        box.classList.add('xg-shake');
      }
    }

    // Focus stays inside the dialog; Escape closes it where there is
    // somewhere to go back to. Keys never reach the page's own handlers.
    function onKey(e) {
      if (!root.contains(document.activeElement) && e.key !== 'Escape') {
        if (e.key === 'Tab') { e.preventDefault(); input.focus(); }
        return;
      }
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (!opts.page) { e.preventDefault(); close(false); }
        return;
      }
      if (e.key === 'Tab') {
        var f = root.querySelectorAll('input,button:not([disabled]),a[href]');
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      e.stopPropagation();
    }
    document.addEventListener('keydown', onKey, true);

    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-xg-close]') || (e.target === root && !opts.page)) close(false);
    });

    input.addEventListener('input', function () {
      if (input.getAttribute('aria-invalid') === 'true') {
        input.setAttribute('aria-invalid', 'false');
        err.textContent = '';
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!input.value) { fail('Enter the password.'); return; }
      go.disabled = true;
      verify(input.value).then(function (good) {
        go.disabled = false;
        if (!good) { fail('That password is not right.'); return; }
        var stored = markOpen();
        if (opts.page && !stored) unlockPage();     // storage blocked: open in place
        close(true);
      }, function () {
        go.disabled = false;
        fail('This browser cannot check the password here.');
      });
    });

    var prevOverflow = document.documentElement.style.overflow;
    if (!opts.page) document.documentElement.style.overflow = 'hidden';
    (opts.mount || document.body).appendChild(root);
    input.focus({ preventScroll: true });
    return openPrompt;
  }

  /* ---------- role: experimental page ---------- */

  var bodyWatch = null;

  function unlockPage() {
    if (bodyWatch) bodyWatch.disconnect();
    document.documentElement.classList.remove('xg-locked');
    if (document.body) document.body.inert = false;
  }

  function lockPage() {
    addStyle();
    document.documentElement.classList.add('xg-locked');
    // The body does not exist yet while this runs in <head>. Make it inert
    // as soon as the parser creates it, so nothing behind the prompt can be
    // focused or read out.
    var seal = function () {
      if (!document.body) return false;
      document.body.inert = true;
      return true;
    };
    if (!seal()) {
      bodyWatch = new MutationObserver(function () { if (seal()) bodyWatch.disconnect(); });
      bodyWatch.observe(document.documentElement, { childList: true });
    }
    // The prompt sits outside <body>, so hiding the body never hides it.
    prompt({ name: pageName, page: true, mount: document.documentElement }).then(function (ok) {
      if (!ok) return;
      try {
        if (sessionStorage.getItem(KEY_OPEN)) { location.reload(); return; }
      } catch (e) { /* storage blocked: already opened in place */ }
    });
  }

  /* ---------- role: hub ---------- */

  function syncHubCards() {
    var open = isOpen();
    document.querySelectorAll('a[data-gate]').forEach(function (card) {
      card.classList.toggle('is-unlocked', open);
      var badge = card.querySelector('.lock-badge');
      if (badge) badge.lastChild.textContent = open ? ' Unlocked' : ' Locked';
    });
  }

  function wireHub() {
    document.querySelectorAll('a[data-gate]').forEach(function (card) {
      card.addEventListener('click', function (e) {
        // New-tab clicks go straight through; the page asks on arrival.
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (isOpen()) return;
        e.preventDefault();
        var title = card.querySelector('h3');
        prompt({ name: title ? title.textContent : '', returnFocus: card }).then(function (ok) {
          if (ok) { syncHubCards(); location.href = card.href; }
        });
      });
    });
    syncHubCards();
    window.addEventListener('pageshow', syncHubCards);
  }

  /* ---------- start ---------- */

  window.ExpGate = {
    MIN_LENGTH: MIN_LENGTH,
    isOpen: isOpen,
    verify: verify,
    change: change,
    reset: reset,
    prompt: prompt
  };

  if (role === 'hub') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireHub);
    else wireHub();
  } else if (role !== 'admin' && !isOpen()) {
    lockPage();
  }
})();
