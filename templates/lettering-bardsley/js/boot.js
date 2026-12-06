/* Runs blocking in <head>, before the first paint.

   Everything on this page that starts hidden (the text wipes) is gated
   behind a `.js` class rather than being hidden in the stylesheet directly.
   If this file never arrives, or script is off, nothing is hidden and the
   page is a plain, fully readable document.

   It also marks reduced-motion visitors with data-still, which turns off the
   parallax and makes the pen section show its word already written.

   The CSP here is script-src 'self' with no inline scripts, so this is a real
   file loaded without defer rather than the usual inline snippet. */
(function () {
  'use strict';
  var el = document.documentElement;
  el.className += (el.className ? ' ' : '') + 'js';

  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.setAttribute('data-still', '1');
    }
  } catch (e) { /* very old browser: play it as normal */ }
})();
