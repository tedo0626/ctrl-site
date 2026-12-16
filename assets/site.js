/* Ctrl · shared behaviour for the marketing pages. No dependencies.
   Load at the end of <body>:  <script src="assets/site.js"></script>  (../assets/ on inner pages)

   1  Mobile menu sheet           header.top  >  button.top-menu[aria-controls]  +  .sheet
   2  Header key                  [data-top-key] is the mint key only while no other .btn-key is on screen
   3  Before/after                [data-ba]  toggled by its .ba-key, or by the real Control key
   4  Live frame                  .frame--live  >  .frame-try  ("ცადეთ აქვე")
   5  Sliders                     .range > input[type=range]  keeps --p in sync for the filled track
   6  Segmented controls          [data-seg]  one pressed button, fires "seg:change"

   Public: window.Ctrl = { ba(el, state), closeMenu() }
*/
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); };
  var reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var fire = function (el, name, detail) { el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail })); };

  /* 1 · Mobile menu sheet ------------------------------------------------- */
  var top = $('header.top'), menuBtn = top && $('.top-menu', top);
  var sheet = menuBtn && doc.getElementById(menuBtn.getAttribute('aria-controls'));
  var menuOpen = false;

  function lockScroll(on) {
    if (on) {
      var bar = window.innerWidth - root.clientWidth;      /* keep the layout still when the scrollbar goes */
      root.classList.add('is-locked');
      if (bar > 0) doc.body.style.paddingRight = bar + 'px';
    } else {
      root.classList.remove('is-locked');
      doc.body.style.paddingRight = '';
    }
  }
  function setMenu(open, returnFocus) {
    if (!sheet || open === menuOpen) return;
    menuOpen = open;
    sheet.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    top.classList.toggle('is-open', open);
    lockScroll(open);
    if (open) { var first = $('a', sheet); if (first) first.focus(); }
    else if (returnFocus !== false) menuBtn.focus();
  }
  if (sheet) {
    sheet.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.addEventListener('click', function () { setMenu(!menuOpen); });
    /* a link inside the sheet closes it (same-page anchors included) */
    sheet.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false, false); });
    /* outside click or tap */
    doc.addEventListener('pointerdown', function (e) {
      if (menuOpen && !sheet.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false, false);
    });
    doc.addEventListener('keydown', function (e) {
      if (!menuOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); setMenu(false); return; }
      if (e.key !== 'Tab') return;
      /* focus stays in: the menu button and the sheet's links */
      var stops = [menuBtn].concat($$('a', sheet));
      var i = stops.indexOf(doc.activeElement);
      var next = e.shiftKey ? (i <= 0 ? stops.length - 1 : i - 1) : (i === stops.length - 1 ? 0 : i + 1);
      e.preventDefault();
      stops[next].focus();
    });
    /* leaving the mobile layout closes it */
    if (window.matchMedia) {
      var wide = window.matchMedia('(min-width: 960px)');
      var onWide = function () { if (wide.matches) setMenu(false, false); };
      if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);
    }
  }

  /* 2 · Header key -------------------------------------------------------- */
  /* One mint key per viewport: the header's audit button is written as .btn-line and becomes
     the .btn-key only while no page-level key is visible under the bar. */
  var topKey = $('[data-top-key]');
  if (topKey && 'IntersectionObserver' in window) {
    var visible = new Set();
    var paint = function () {
      var key = visible.size === 0;
      topKey.classList.toggle('btn-key', key);
      topKey.classList.toggle('btn-line', !key);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target); });
      paint();
    }, { rootMargin: '-56px 0px 0px 0px' });
    var keys = $$('.btn-key').filter(function (k) { return k !== topKey; });
    keys.forEach(function (k) { io.observe(k); });
    if (!keys.length) paint();
  }

  /* 3 · Before/after ------------------------------------------------------ */
  /* <figure class="ba ba--swap" data-ba data-state="before"> … <button class="ba-key key-xl" aria-pressed="false">ctrl</button>
     Click on the key, or a clean press of the real Control key (down and up with nothing in between), toggles.
     The cross-fade lives in CSS (200ms opacity); reduced motion makes it a cut. Fires "ba:change" {state}. */
  function setBA(el, state) {
    if (!el) return;
    state = state === 'toggle' ? (el.getAttribute('data-state') === 'after' ? 'before' : 'after') : state;
    if (el.getAttribute('data-state') === state) return;
    el.setAttribute('data-state', state);
    $$('.ba-key', el).forEach(function (k) { k.setAttribute('aria-pressed', String(state === 'after')); });
    $$('.ba-before', el).forEach(function (p) { p.setAttribute('aria-hidden', String(state === 'after')); });
    $$('.ba-after', el).forEach(function (p) { p.setAttribute('aria-hidden', String(state !== 'after')); });
    $$('[data-ba-label]', el).forEach(function (l) {
      var t = l.getAttribute(state === 'after' ? 'data-after' : 'data-before'); if (t != null) l.textContent = t;
    });
    fire(el, 'ba:change', { state: state });
  }
  var bas = $$('[data-ba]');
  bas.forEach(function (el) {
    if (!el.getAttribute('data-state')) el.setAttribute('data-state', 'before');
    var after = el.getAttribute('data-state') === 'after';
    $$('.ba-key', el).forEach(function (k) {
      k.setAttribute('aria-pressed', String(after));
      k.addEventListener('click', function () { setBA(el, 'toggle'); });
    });
    $$('.ba-before', el).forEach(function (p) { p.setAttribute('aria-hidden', String(after)); });
    $$('.ba-after', el).forEach(function (p) { p.setAttribute('aria-hidden', String(!after)); });
  });
  if (bas.length) {
    var armed = false;
    var inView = function (el) {
      var r = el.getBoundingClientRect();
      return r.width > 0 && r.bottom > 56 && r.top < window.innerHeight;
    };
    doc.addEventListener('keydown', function (e) {
      /* armed only by Control alone, outside text fields */
      var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) &&
        !(t.tagName === 'INPUT' && /^(checkbox|radio)$/.test(t.type));   /* a focused check box is not a text field */
      armed = e.key === 'Control' && !e.repeat && !e.altKey && !e.shiftKey && !e.metaKey && !typing ? true : (e.key === 'Control' ? armed : false);
    });
    doc.addEventListener('keyup', function (e) {
      if (e.key !== 'Control') return;
      if (armed) bas.filter(inView).forEach(function (el) { setBA(el, 'toggle'); });
      armed = false;
    });
    window.addEventListener('blur', function () { armed = false; });
    doc.addEventListener('pointerdown', function () { armed = false; });   /* ctrl+click is not a key press */
    window.addEventListener('wheel', function () { armed = false; }, { passive: true });   /* nor is ctrl+wheel (zoom) */
  }

  /* 4 · Live frame -------------------------------------------------------- */
  /* The iframe ignores the pointer until the cover button is pressed. It lets go when the mouse
     leaves the frame (so the page scrolls again), on a click outside, and on Esc while focus is
     still in the page (key presses inside the iframe never reach this document). */
  $$('.frame--live').forEach(function (fr) {
    var cover = $('.frame-try', fr), iframe = $('iframe', fr);
    if (!cover || !iframe) return;
    iframe.setAttribute('tabindex', '-1');
    var set = function (on) {
      fr.classList.toggle('is-live', on);
      iframe.setAttribute('tabindex', on ? '0' : '-1');
      if (on) { try { iframe.focus({ preventScroll: true }); } catch (e) { iframe.focus(); } }
      fire(fr, 'live:change', { live: on });
    };
    cover.addEventListener('click', function () { set(true); });
    fr.addEventListener('mouseleave', function () { if (fr.classList.contains('is-live')) set(false); });
    doc.addEventListener('pointerdown', function (e) { if (fr.classList.contains('is-live') && !fr.contains(e.target)) set(false); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fr.classList.contains('is-live')) { set(false); cover.focus(); } });
    /* Esc pressed inside the demo: demo-kit.js posts {source:'ctrl-demo', type:'esc'} when nothing in the demo used the key */
    window.addEventListener('message', function (e) {
      var m = e.data;
      if (e.source === iframe.contentWindow && m && m.source === 'ctrl-demo' && m.type === 'esc' && fr.classList.contains('is-live')) { set(false); cover.focus(); }
    });
    /* a page that swaps the demo calls: frame.dispatchEvent(new Event('live:reset')) */
    fr.addEventListener('live:reset', function () { set(false); });
  });

  /* 5 · Sliders ----------------------------------------------------------- */
  function syncRange(input) {
    var min = +input.min || 0, max = input.max === '' ? 100 : +input.max;
    var p = max > min ? (+input.value - min) / (max - min) : 0;
    input.parentNode.style.setProperty('--p', String(Math.max(0, Math.min(1, p))));
  }
  $$('.range > input[type=range]').forEach(function (input) {
    syncRange(input);
    input.addEventListener('input', function () { syncRange(input); });
  });

  /* 6 · Segmented controls ------------------------------------------------ */
  /* <div class="seg" role="group" aria-label="…" data-seg><button type="button" aria-pressed="true" data-value="…">
     Arrow keys move between segments. Listen for "seg:change" {value, index} on the group. */
  $$('[data-seg]').forEach(function (seg) {
    var btns = $$('button', seg);
    var pick = function (b, focus) {
      btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      if (focus) b.focus();
      fire(seg, 'seg:change', { value: b.getAttribute('data-value'), index: btns.indexOf(b) });
    };
    btns.forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('aria-pressed') !== 'true') pick(b); }); });
    seg.addEventListener('keydown', function (e) {
      var i = btns.indexOf(doc.activeElement); if (i < 0) return;
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      e.preventDefault();
      pick(btns[(i + d + btns.length) % btns.length], true);
    });
  });

  window.Ctrl = {
    ba: setBA,
    closeMenu: function () { setMenu(false, false); },
    syncRange: syncRange,
    reducedMotion: function () { return reduced.matches; }
  };
})();
