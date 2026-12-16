/* Ctrl demo kit · one global `Kit` shared by every dashboard under /demos/.
   Classic script, no dependencies. Load after demo-bar.js and before the demo's inline script:
     <script src="../../assets/demo-kit.js"></script>
   Full reference with examples: KIT.md (redesign notes).

   PUBLIC API
   Language and text
     Kit.lang()                       -> 'ka' | 'en' (from <html lang>)
     Kit.setLang(l)                   set <html lang>, remember it (localStorage 'ctrl-demo-l', hash key lang)
     Kit.onLang(cb)                   cb(lang) after every language change (the KA|EN toggle is in the demo bar)
     Kit.dict({ka:{…}, en:{…}})       merge strings into the dictionary; values are strings ("{0}" slots) or functions
     Kit.t(key, …args)                translated string for the current language
   Numbers and dates (all output follows <html lang>; never en-US, never a hyphen-minus)
     Kit.fmt.num(v, dp)               12 480 / 12,480
     Kit.fmt.gel(v, dp)               12 480 ₾ / ₾12,480
     Kit.fmt.gelShort(v)              3,89 მლნ ₾ / ₾3.89M (3 significant figures)
     Kit.fmt.gelSigned(v)             +6 043 418 ₾ / +₾6,043,418 (explicit sign, for absolute differences)
     Kit.fmt.short(v)                 same without the currency: 3,89 მლნ / 3.89M
     Kit.fmt.pct(v, dp, sign, fixed)  v is a fraction: 0.164 -> 16,4%; a trailing ",0" is dropped unless fixed (table columns)
     Kit.fmt.delta(v, downIsGood, fixed) -> {text:'▲ +16,4%', cls:'good'|'bad'|'flat'}
     Kit.fmt.pp(v)                    +1,2 პ.პ. / +1.2 pp
     Kit.fmt.axis(ticks, kind)        -> labels for a y axis; unit only on the top label. kind: 'gel'|'num'|'pct'
     Kit.fmt.date(t, style)           t = UTC ms. styles: 'd' 13 დეკ · 'wd' შაბ, 13 დეკ · 'wdy' შაბ, 13 დეკ 2026 ·
                                      'dmy' 13 დეკ 2026 · 'm' დეკ · 'my' დეკ 2026 · 'q' IV კვ. 2026
     Kit.fmt.range(a, b)              1–13 დეკ / 14 ნოე – 13 დეკ (year added when it differs from 2026 data year)
     Kit.fmt.time(t, sec)             20:30 / 20:30:14 (24h, UTC clock of the demo)
     Kit.kpiValue(v, kind)            -> {html, title} for a KPI value ('gel'|'num'|'pct'), unit set smaller
   Scales and data
     Kit.niceTicks(min, max, n)       -> {min, max, step, ticks[]} with steps 1, 2, 2.5 or 5 × 10^k
     Kit.dateTicks(xs, end, grain, w) -> [{i, t, label}] 3 to 6 labels; grain 'day'|'week'|'month'
     Kit.seededRandom(seed)           -> rnd() in [0,1) plus rnd.normal(), rnd.range(a,b), rnd.int(a,b), rnd.pick(arr)
     Kit.scale.seq(v, lo, hi)         -> 'seq-1'…'seq-7' class for a sequential heat cell
     Kit.scale.div(v, maxAbs)         -> 'div-1'…'div-7' class (1 = worst/orange, 4 = neutral, 7 = best/blue)
     Kit.scale.legend(kind, lo, hi)   -> HTML for the scale shown above a heatmap
     Kit.assert(cond, msg)            console.assert wrapper used for reconciliation checks
   State (URL hash)
     Kit.state.init(defaults)         declare keys + defaults, read the hash; returns the state object
     Kit.state.get()                  -> current state (strings)
     Kit.state.set(patch)             merge, write the hash (defaults are omitted), notify listeners
     Kit.state.onChange(cb)           cb(state, changedKeys)
     Kit.state.url()                  absolute URL with the current hash
   Charts (each draws into a block element, redraws on resize and after fonts load)
     Kit.chart.line(el, opts)         line/area chart with crosshair tooltip, end labels, annotations
     Kit.chart.bars(el, opts)         vertical bars (same options; series default to type 'bar')
     Kit.chart.hbars(el, opts)        horizontal sorted bars with an optional signed-delta column; rows are filters
     Kit.chart.spark(el, opts)        28px sparkline (current + previous + end dot)
     Kit.chart.bullet(opts)           -> HTML string of a bullet bar (actual, target tick, bands)
     Kit.tooltip.attach(svg, opts)    low-level crosshair/keyboard/touch driver used by the charts
     Kit.tooltip.bind(root, sel, fn)  hover/focus tooltip for any HTML mark (heat cells, table rows)
     Kit.tooltip.html(obj)            -> tooltip markup from {title, rows:[{name,value,color,cls}], note, hint}
     Kit.asTable(panel, opts)         adds the „ცხრილად“ toggle to a panel header and renders the table view
   Components
     Kit.kpis(el, tiles)              KPI strip (one panel, tiles divided by rules, sparkline or bullet per tile)
     Kit.table(el, opts)              sortable table with numeric alignment, totals row and row click
     Kit.seg(el, opts)                segmented control
     Kit.chips(el, chips, onClear)    active-filter chips with a clear link
     Kit.fitSelect(select)            size a <select> to its selected option (keeps the filter bar on one line)
     Kit.findings(el, rows)           „მთავარი“ rows: status dot, one bold number, one sentence, „ჩვენება“
     Kit.builtFrom(el, files)         the 12px "built from" strip of file chips
     Kit.endBand()                    the shared ink band at the end of every demo
     Kit.empty(el, opts)              empty state with a reset link, at the height of the thing it replaces
     Kit.flash(root)                  180ms skeleton over every panel in root (call on filter change only)
     Kit.drawer.open(opts) / .close() right-hand drawer (bottom sheet on phones); focus trap, Esc, scrim
     Kit.sheet.open(opts)  / .close() bottom sheet
     Kit.filterSheet(btn, opts)       phone filter sheet: moves the real filter controls into a sheet and back
   Actions and helpers
     Kit.exportCSV(rows, name)        rows[0] = translated header; UTF-8 BOM; ; in KA and , in EN; returns the text
     Kit.copyLink(btn)                copy Kit.state.url(); the button shows „დაკოპირდა“ for 1.5s
     Kit.keys(map)                    page shortcuts: {Escape: fn, 'ctrl+k': fn, ArrowLeft: fn, ArrowRight: fn}
     Kit.rerender(root, fn)           run fn (which rebuilds root) and restore focus to the same [data-fk] element
     Kit.theme(v?)                    get or set 'light' | 'dark' on <html data-theme>
     Kit.esc(s)                       HTML-escape */
(function () {
  'use strict';
  var DAY = 864e5, NB = ' ', MINUS = '−';
  var doc = document, root = doc.documentElement;
  var Kit = {};

  /* ---------- language ---------- */
  var langSubs = [];
  Kit.lang = function () { return (root.lang || 'ka').slice(0, 2) === 'en' ? 'en' : 'ka'; };
  Kit.setLang = function (l) {
    l = l === 'en' ? 'en' : 'ka';
    try { localStorage.setItem('ctrl-demo-l', l); } catch (e) {}
    if (root.lang !== l) root.lang = l;             // the observer below rewrites the hash and notifies listeners
  };
  Kit.onLang = function (cb) { langSubs.push(cb); };
  new MutationObserver(function () {
    if (stateReady) writeHash();
    langSubs.forEach(function (cb) { cb(Kit.lang()); });
  }).observe(root, { attributes: true, attributeFilter: ['lang'] });

  var D = { ka: {}, en: {} };
  Kit.dict = function (d) { ['ka', 'en'].forEach(function (l) { if (d[l]) Object.assign(D[l], d[l]); }); };
  Kit.t = function (key) {
    var v = D[Kit.lang()][key];
    if (v === undefined) v = D.ka[key];
    if (v === undefined) return key;
    var a = Array.prototype.slice.call(arguments, 1);
    if (typeof v === 'function') return v.apply(null, a);
    return a.length ? v.replace(/\{(\d)\}/g, function (_, i) { return a[+i]; }) : v;
  };
  Kit.dict({
    ka: {
      'kit.asTable': 'ცხრილად', 'kit.asChart': 'გრაფიკად', 'kit.csv': 'CSV', 'kit.link': 'ბმული', 'kit.copied': 'დაკოპირდა',
      'kit.filters': 'ფილტრები', 'kit.clear': 'გასუფთავება', 'kit.close': 'დახურვა', 'kit.show': 'ჩვენება',
      'kit.empty': 'ამ ფილტრით მონაცემი არ არის', 'kit.reset': 'ფილტრის გასუფთავება', 'kit.partial': '(არასრული)',
      'kit.clickFilter': 'დააჭირეთ ფილტრისთვის', 'kit.tap': 'შეეხეთ გრაფიკს და ზუსტ ციფრს ნახავთ',
      'kit.total': 'სულ', 'kit.other': 'სხვა', 'kit.main': 'მთავარი', 'kit.built': 'აწყობილია აქედან:',
      'kit.end': 'ეს გამოგონილი მონაცემებია.', 'kit.end2': 'ასეთ დეშბორდს თქვენს 1C‑ზე ან Excel‑ზე 10 სამუშაო დღეში ავაწყობ.',
      'kit.audit': 'უფასო აუდიტი · 20 წუთი', 'kit.allDemos': 'ყველა დემო →', 'kit.sortAsc': 'ზრდადობით', 'kit.sortDesc': 'კლებადობით',
      'kit.less': 'ნაკლები', 'kit.more': 'მეტი', 'kit.worse': 'უარესი', 'kit.better': 'უკეთესი'
    },
    en: {
      'kit.asTable': 'As table', 'kit.asChart': 'As chart', 'kit.csv': 'CSV', 'kit.link': 'Link', 'kit.copied': 'Copied',
      'kit.filters': 'Filters', 'kit.clear': 'Clear', 'kit.close': 'Close', 'kit.show': 'Show',
      'kit.empty': 'No data for this filter', 'kit.reset': 'Clear the filter', 'kit.partial': '(partial)',
      'kit.clickFilter': 'Click to filter', 'kit.tap': 'Tap the chart for exact values',
      'kit.total': 'Total', 'kit.other': 'Other', 'kit.main': 'Key points', 'kit.built': 'Built from:',
      'kit.end': 'This is invented data.', 'kit.end2': 'I build a dashboard like this on your 1C or Excel in 10 working days.',
      'kit.audit': 'Free audit · 20 minutes', 'kit.allDemos': 'All demos →', 'kit.sortAsc': 'ascending', 'kit.sortDesc': 'descending',
      'kit.less': 'less', 'kit.more': 'more', 'kit.worse': 'worse', 'kit.better': 'better'
    }
  });

  /* ---------- small helpers ---------- */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  var esc = Kit.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  var reducedMotion = function () { return matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var noHover = function () { return matchMedia('(hover: none)').matches; };
  Kit.assert = function (cond, msg) { console.assert(cond, '[Kit] ' + msg); return !!cond; };

  /* ---------- formatters (spec §7.5) ---------- */
  /* Hand-rolled on purpose: Intl falls back to English where the browser has no ka locale data.
     KA: 12 480,5 (U+00A0 groups, decimal comma). EN: 12,480.5. */
  function nf(dp) {
    var ka = Kit.lang() === 'ka';
    return { format: function (v) {
      var p = v.toFixed(dp).split('.');
      return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ka ? NB : ',') + (dp ? (ka ? ',' : '.') + p[1] : '');
    } };
  }
  var MON = {
    ka: ['იან', 'თებ', 'მარ', 'აპრ', 'მაი', 'ივნ', 'ივლ', 'აგვ', 'სექ', 'ოქტ', 'ნოე', 'დეკ'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  };
  var WDN = { ka: ['კვი', 'ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
  var ROMAN = ['I', 'II', 'III', 'IV'];
  var fmt = Kit.fmt = {
    num: function (v, dp) {                       // always grouped, even 4 digits, so table columns align
      var s = nf(dp || 0).format(Math.abs(v));
      return (v < 0 && +Math.abs(v).toFixed(dp || 0) !== 0 ? MINUS : '') + s;
    },
    gel: function (v, dp) {
      var s = fmt.num(Math.abs(v), dp), m = v < 0 ? MINUS : '';
      return Kit.lang() === 'ka' ? m + s + NB + '₾' : m + '₾' + s;
    },
    short: function (v, fixed) {                  // 3 significant figures with ათ./მლნ or K/M; fixed keeps trailing zeros (columns)
      var a = Math.abs(v), m = v < 0 ? MINUS : '';
      var u = a >= 1e6 ? [1e6, 'მლნ', 'M'] : a >= 1e3 ? [1e3, 'ათ.', 'K'] : [1, '', ''];
      var x = a / u[0], n = fmt.num(x, x < 10 ? 2 : x < 100 ? 1 : 0);
      if (!fixed && /[.,]/.test(n)) n = n.replace(/0+$/, '').replace(/[.,]$/, '');
      return Kit.lang() === 'ka' ? m + n + (u[1] ? NB + u[1] : '') : m + n + u[2];
    },
    gelSigned: function (v, dp) {                 // explicit sign for differences: +₾6,043,418 / +6 043 418 ₾ (never breaks after the sign)
      var s = fmt.num(Math.abs(v), dp), m = +Math.abs(v).toFixed(dp || 0) === 0 ? '' : v < 0 ? MINUS : '+';
      return Kit.lang() === 'ka' ? m + s + NB + '₾' : m + '\u2060₾' + s;
    },
    gelShort: function (v, fixed) {
      var s = fmt.short(Math.abs(v), fixed), m = v < 0 ? MINUS : '';
      return Kit.lang() === 'ka' ? m + s + NB + '₾' : m + '₾' + s;
    },
    pct: function (v, dp, sign, fixed) {          // fixed: keep the trailing ",0" (table columns, so decimals line up)
      if (dp == null) dp = 1;
      var s = fmt.num(Math.abs(v * 100), dp);
      if (dp && !fixed) s = s.replace(/[.,]0+$/, '');
      var zero = +Math.abs(v * 100).toFixed(dp) === 0;
      return (zero ? '' : v < 0 ? MINUS : sign ? '+' : '') + s + '%';
    },
    delta: function (v, downIsGood, fixed) {      // one decimal always (▲ +7,0%), so deltas line up across tiles and rows; fixed === false trims it
      fixed = fixed !== false;
      if (!isNum(v)) return { text: '–', cls: 'flat' };
      if (Math.abs(v) < 0.005) return { text: '=' + NB + fmt.pct(0, 1, false, fixed), cls: 'flat' };
      var up = v > 0;
      return { text: (up ? '▲' : '▼') + NB + fmt.pct(v, 1, true, fixed), cls: (up !== !!downIsGood) ? 'good' : 'bad' };
    },
    pp: function (v) { return fmt.pct(v, 1, true).replace('%', Kit.lang() === 'ka' ? NB + 'პ.პ.' : NB + 'pp'); },
    deltaPP: function (v, downIsGood) {           // delta between two percentages, in percentage points
      var u = Kit.lang() === 'ka' ? NB + 'პ.პ.' : NB + 'pp';
      if (Math.abs(v) < 0.0005) return { text: '=' + NB + fmt.pct(0, 1, false, true).replace('%', u), cls: 'flat' };
      var up = v > 0;
      return { text: (up ? '▲' : '▼') + NB + fmt.pct(v, 1, true, true).replace('%', u), cls: (up !== !!downIsGood) ? 'good' : 'bad' };
    },
    axis: function (ticks, kind) {
      var top = ticks[ticks.length - 1], ka = Kit.lang() === 'ka';
      if (kind === 'pct') {
        var step = ticks.length > 1 ? Math.round(Math.abs(ticks[1] - ticks[0]) * 1e8) / 1e6 : 1, pdp = step % 1 ? (step * 10 % 1 ? 2 : 1) : 0;   // rounded: 0.27 − 0.26 is not exactly 0.01
        return ticks.map(function (v, i) { return fmt.num(v * 100, pdp) + (i === ticks.length - 1 ? '%' : ''); });
      }
      var mx = Math.max(Math.abs(top), Math.abs(ticks[0]));
      var u = mx >= 1e6 ? [1e6, 'მლნ', 'M'] : mx >= 1e4 ? [1e3, 'ათ.', 'K'] : [1, '', ''];
      var st = (ticks.length > 1 ? Math.abs(ticks[1] - ticks[0]) : mx) / u[0];
      var dp = st % 1 === 0 ? 0 : (st * 10) % 1 === 0 ? 1 : 2;
      return ticks.map(function (v, i) {
        var n = fmt.num(v / u[0], v === 0 ? 0 : dp);
        if (i !== ticks.length - 1) return n;
        if (kind === 'gel') return ka ? n + (u[1] ? NB + u[1] : '') + NB + '₾' : '₾' + n + u[2];
        return ka ? n + (u[1] ? NB + u[1] : '') : n + u[2];
      });
    },
    date: function (t, style) {
      var d = new Date(t), l = Kit.lang(), ka = l === 'ka';
      var day = d.getUTCDate(), mo = MON[l][d.getUTCMonth()], y = d.getUTCFullYear(), wd = WDN[l][d.getUTCDay()];
      switch (style) {
        case 'm': return mo;
        case 'my': return mo + NB + y;
        case 'wd': return wd + (ka ? ', ' : ' ') + day + NB + mo;
        case 'wdy': return wd + (ka ? ', ' : ' ') + day + NB + mo + NB + y;
        case 'dmy': return day + NB + mo + NB + y;
        case 'q': return ka ? ROMAN[Math.floor(d.getUTCMonth() / 3)] + NB + 'კვ.' + NB + y : 'Q' + (Math.floor(d.getUTCMonth() / 3) + 1) + NB + y;
        default: return day + NB + mo;
      }
    },
    range: function (a, b, withYear) {
      var da = new Date(a), db = new Date(b), l = Kit.lang();
      var y = withYear ? NB + db.getUTCFullYear() : '';
      if (da.getUTCFullYear() === db.getUTCFullYear() && da.getUTCMonth() === db.getUTCMonth())
        return da.getUTCDate() + '\u2060–\u2060' + db.getUTCDate() + NB + MON[l][db.getUTCMonth()] + y;   // word joiners: never break at the dash
      var ya = withYear && da.getUTCFullYear() !== db.getUTCFullYear() ? NB + da.getUTCFullYear() : '';
      return fmt.date(a, 'd') + ya + NB + '– ' + fmt.date(b, 'd') + y;                                  // a line never starts with the dash
    },
    time: function (t, sec) {
      var d = new Date(t), p = function (n) { return String(n).padStart(2, '0'); };
      return p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + (sec ? ':' + p(d.getUTCSeconds()) : '');
    }
  };
  Kit.kpiValue = function (v, kind) {
    var ka = Kit.lang() === 'ka';
    if (kind === 'pct') return { html: esc(fmt.pct(v)), title: fmt.pct(v, 2) };
    var big = Math.abs(v) >= 1e6, s = big ? fmt.short(v) : fmt.num(v);
    if (kind !== 'gel') return { html: esc(s), title: fmt.num(v) };
    var m = s.match(/^(.*?\d)(\D*)$/), numPart = m ? m[1] : s, unit = m ? m[2] : '';
    return {
      html: ka ? esc(numPart) + '<small>' + esc(unit + NB + '₾') + '</small>' : '<small>₾</small>' + esc(numPart + unit),
      title: fmt.gel(v)
    };
  };

  /* ---------- ticks ---------- */
  Kit.niceTicks = function (min, max, n) {
    n = n || 5;
    if (!(max > min)) max = min + 1;
    var span = max - min, mag = Math.pow(10, Math.floor(Math.log10(span / n))), best = null;
    [1, 2, 2.5, 5, 10, 20, 25, 50].some(function (m) {
      var step = m * mag, lo = Math.floor(min / step + 1e-9) * step, hi = Math.ceil(max / step - 1e-9) * step;
      var count = Math.round((hi - lo) / step);
      if (count <= n) { best = { min: lo, max: hi, step: step, count: count }; return true; }
      return false;
    });
    var ticks = [], dp = Math.max(0, -Math.floor(Math.log10(best.step)) + 2);
    for (var i = 0; i <= best.count; i++) ticks.push(+(best.min + i * best.step).toFixed(dp));
    return { min: ticks[0], max: ticks[ticks.length - 1], step: best.step, ticks: ticks };
  };

  /* xs: array of bucket start times (UTC ms), or a start time with `end`. Returns about width/110 labels. */
  Kit.dateTicks = function (xs, end, grain, width) {
    if (!Array.isArray(xs)) {
      var a = [], t = xs;
      while (t <= end) {
        a.push(t);
        if (grain === 'month') { var d = new Date(t); t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); }
        else t += (grain === 'week' ? 7 : 1) * DAY;
      }
      xs = a;
    }
    var n = xs.length, want = clamp(Math.floor((width || 600) / 72), 3, 6), c = [], i;
    var D8 = function (t) { return new Date(t); };
    var fitAll = false;
    if (grain === 'month') {
      for (i = 0; i < n; i++) c.push(i);
      fitAll = (width || 600) / n >= 44;           // every month when there is room, quarters on a phone
      if (fitAll) { /* keep all */ }
      else if (c.length > want * 2) c = c.filter(function (j) { return D8(xs[j]).getUTCMonth() % 3 === 0; });
      else if (c.length > want + 2) c = c.filter(function (j) { return D8(xs[j]).getUTCMonth() % 2 === 0; });
    } else if (grain === 'week') {
      for (i = 0; i < n; i++) if (i === 0 ? D8(xs[0]).getUTCDate() <= 7 : D8(xs[i]).getUTCMonth() !== D8(xs[i - 1]).getUTCMonth()) c.push(i);
      if (c.length < 2) for (c = [], i = 0; i < n; i += Math.ceil(n / want)) c.push(i);
    } else {
      var mon = -1;
      for (i = 0; i < n; i++) if (D8(xs[i]).getUTCDay() === 1) { if (mon < 0) mon = i; c.push(i); }
      if (c.length < 3) {                          // short ranges: every k-th day, phase-locked to the Monday
        var k = Math.max(1, Math.ceil(n / want)); if (mon < 0) mon = 0;
        for (c = [], i = mon % k; i < n; i += k) c.push(i);
      }
    }
    if (!fitAll && c.length > want) { var s = Math.ceil(c.length / want); c = c.filter(function (_, j) { return j % s === 0; }); }
    var seenYear = false;
    return c.map(function (j) {
      var d = D8(xs[j]), label;
      if (grain === 'day') label = fmt.date(xs[j], 'd');
      else {
        var jan = d.getUTCMonth() === 0 && (grain === 'month' || d.getUTCDate() <= 7);
        label = fmt.date(xs[j], jan && !seenYear ? 'my' : 'm'); if (jan) seenYear = true;
      }
      return { i: j, t: xs[j], label: label };
    });
  };

  Kit.seededRandom = function (seed) {
    var a = (seed >>> 0) || 1;
    var rnd = function () {                         // mulberry32
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    rnd.range = function (lo, hi) { return lo + rnd() * (hi - lo); };
    rnd.int = function (lo, hi) { return Math.floor(rnd.range(lo, hi + 1)); };
    rnd.pick = function (arr) { return arr[Math.floor(rnd() * arr.length)]; };
    rnd.normal = function () { var u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    return rnd;
  };

  Kit.scale = {
    seq: function (v, lo, hi) { return 'seq-' + (hi > lo ? clamp(Math.floor((v - lo) / (hi - lo) * 7) + 1, 1, 7) : 1); },
    div: function (v, maxAbs) { return 'div-' + clamp(Math.round(v / (maxAbs || 1) * 3) + 4, 1, 7); },
    legend: function (kind, lo, hi) {
      var h = '<span class="scale"><span>' + esc(lo) + '</span><span class="scale-s" aria-hidden="true">';
      for (var i = 1; i <= 7; i++) h += '<i class="' + kind + '-' + i + '"></i>';
      return h + '</span><span>' + esc(hi) + '</span></span>';
    }
  };

  /* ---------- state in the URL hash ---------- */
  var S = {}, DEF = {}, extra = {}, stateSubs = [], stateReady = false;
  function readHash() {
    var o = {};
    location.hash.replace(/^#/, '').split('&').forEach(function (p) {
      var i = p.indexOf('='); if (i < 1) return;
      try { o[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1)); } catch (e) {}
    });
    return o;
  }
  function hashString() {
    var parts = [];
    Object.keys(DEF).forEach(function (k) { if (String(S[k]) !== String(DEF[k])) parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(S[k])); });
    if (Kit.lang() === 'en') parts.push('lang=en');
    return parts.length ? '#' + parts.join('&') : '';
  }
  function writeHash() {
    var h = hashString();
    if (h !== location.hash) history.replaceState(null, '', h || location.pathname + location.search);
  }
  function loadState() {
    var h = readHash(), changed = [];
    Object.keys(DEF).forEach(function (k) {
      var v = h[k] !== undefined ? h[k] : String(DEF[k]);
      if (S[k] !== v) { S[k] = v; changed.push(k); }
    });
    return changed;
  }
  Kit.state = {
    init: function (defaults) {
      DEF = Object.assign({}, defaults); S = {}; loadState(); stateReady = true;
      addEventListener('hashchange', function () {
        var h = readHash(); if (h.lang && h.lang !== Kit.lang()) Kit.setLang(h.lang);
        var ch = loadState(); if (ch.length) stateSubs.forEach(function (cb) { cb(Kit.state.get(), ch); });
      });
      return Kit.state.get();
    },
    get: function () { return Object.assign({}, S); },
    set: function (patch, opts) {
      var ch = [];
      Object.keys(patch).forEach(function (k) { var v = String(patch[k]); if (S[k] !== v) { S[k] = v; ch.push(k); } });
      if (!ch.length) return;
      writeHash();
      if (!(opts && opts.silent)) stateSubs.forEach(function (cb) { cb(Kit.state.get(), ch); });
    },
    onChange: function (cb) { stateSubs.push(cb); },
    url: function () { return location.origin + location.pathname + location.search + hashString(); }
  };
  (function initLang() {                            // hash > remembered choice > <html lang>
    var h = readHash().lang, saved = null;
    try { saved = localStorage.getItem('ctrl-demo-l'); } catch (e) {}
    var l = h || saved;
    if ((l === 'en' || l === 'ka') && l !== Kit.lang()) root.lang = l;
  })();

  Kit.theme = function (v) {
    if (v === undefined) return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    if (v === 'dark') root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
    return v;
  };

  /* ---------- chart plumbing ---------- */
  var live = new Set(), cv = null;
  var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(function (entries) {
    entries.forEach(function (e) {
      var el = e.target;
      if (!el.isConnected) { ro.unobserve(el); live.delete(el); return; }
      var w = Math.round(e.contentRect.width);
      if (el.__w !== w && el.__draw) { el.__w = w; el.__draw(); }
    });
  }) : null;
  function mount(el, draw) {
    live.forEach(function (x) { if (!x.isConnected) { live.delete(x); if (ro) ro.unobserve(x); } });
    el.__draw = draw; el.__w = Math.round(el.clientWidth); live.add(el);
    if (ro) ro.observe(el);
    draw();
  }
  function redrawAll() { live.forEach(function (el) { if (el.isConnected && el.__draw) el.__draw(); }); }
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(redrawAll);
  function fontPx() { return Kit.lang() === 'en' ? 12 : 13; }
  function measure(text, weight, px) {
    if (!cv) cv = doc.createElement('canvas').getContext('2d');
    cv.font = (weight || 400) + ' ' + (px || fontPx()) + 'px "Ctrl GO", sans-serif';
    return cv.measureText(text).width;
  }
  var ROLE = {
    primary: 'var(--d-primary)', compare: 'var(--d-compare)', context: 'var(--d-context)', other: 'var(--d-other)',
    c1: 'var(--d-c1)', c2: 'var(--d-c2)', c3: 'var(--d-c3)', c4: 'var(--d-c4)', c5: 'var(--d-c5)', c6: 'var(--d-c6)'
  };
  function seriesColor(s, bar) { return s.color || (s.role === 'primary' || !s.role ? (bar ? 'var(--d-primary-fill)' : ROLE.primary) : ROLE[s.role]); }
  function labelColor(s) { return !s.role || s.role === 'primary' ? 'var(--d-primary-text)' : s.role === 'compare' || s.role === 'context' ? 'var(--d-tick)' : 'var(--d-text)'; }
  function r1(v) { return Math.round(v * 10) / 10; }

  /* ---------- tooltip ---------- */
  var floatTip = null, touchMode = false;
  function hideFloat() { if (floatTip) floatTip.classList.remove('is-on'); }
  addEventListener('pointerdown', function (e) { touchMode = e.pointerType === 'touch'; hideFloat(); }, true);
  addEventListener('scroll', hideFloat, { passive: true, capture: true });
  var escUsed = false;                                                      // this Esc closed a floating tooltip (see the iframe hand-off at the end of the file)
  addEventListener('keydown', function (e) { if (e.key === 'Escape') { escUsed = !!(floatTip && floatTip.classList.contains('is-on')); hideFloat(); } }, true);
  function tipEl(host) {
    var t = host.querySelector(':scope > .tip');
    if (!t) { t = doc.createElement('div'); t.className = 'tip'; t.setAttribute('role', 'tooltip'); host.appendChild(t); }
    return t;
  }
  Kit.tooltip = {
    html: function (o) {
      if (typeof o === 'string') return o;
      var h = o.title ? '<div class="tip-h">' + esc(o.title) + '</div>' : '';
      (o.rows || []).forEach(function (r) {
        h += '<div class="tip-r">' + (r.color ? '<i class="' + (r.cls || '') + '" style="--c:' + r.color + '"></i>' : '') +
          '<span>' + esc(r.name) + '</span><b>' + esc(r.value) + '</b></div>';
      });
      if (o.note) h += '<div class="tip-n">' + esc(o.note) + '</div>';
      if (o.hint) h += '<div class="tip-c">' + esc(o.hint) + '</div>';
      return h;
    },
    /* place the tooltip inside `host` (position:relative), 12px beside x, flipping at the edge */
    show: function (host, content, x, y) {
      var t = tipEl(host); t.innerHTML = Kit.tooltip.html(content);
      var w = t.offsetWidth, h = t.offsetHeight, W = host.clientWidth, H = host.clientHeight;
      var left = x + 12; if (left + w > W) left = x - 12 - w; if (left < 0) left = clamp(x + 12, 0, Math.max(0, W - w));
      t.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(clamp(y - h / 2, 0, Math.max(0, H - h))) + 'px)';
      t.classList.add('is-on');
    },
    hide: function (host) { var t = host.querySelector(':scope > .tip'); if (t) t.classList.remove('is-on'); },
    /* Crosshair driver. opts: {host, count, xOf(i), content(i), onIndex(i|null), onClick(i), readout, start (index or fn: where keyboard focus lands; default 0)} */
    attach: function (svg, o) {
      var cur = null, host = o.host || svg.parentNode;
      function nearest(clientX) {
        var r = svg.getBoundingClientRect(), x = clientX - r.left, best = 0, bd = Infinity;
        for (var i = 0; i < o.count; i++) { var d = Math.abs(o.xOf(i) - x); if (d < bd) { bd = d; best = i; } }
        return best;
      }
      function set(i, clientY) {
        if (i === cur && (o.yOf || clientY === undefined)) return;
        cur = i; if (o.onIndex) o.onIndex(i);
        if (i == null) { Kit.tooltip.hide(host); return; }
        var c = o.content(i); if (!c) { Kit.tooltip.hide(host); return; }
        if (o.readout && (touchMode || noHover())) {
          o.readout.innerHTML = '<div class="tip-h">' + esc(c.title || '') + '</div><div class="tip-r"><b>' + esc(c.short || (c.rows || []).map(function (r) { return r.name + ' ' + r.value; }).join(' · ')) + '</b></div>';
          Kit.tooltip.hide(host); return;
        }
        var sr = svg.getBoundingClientRect(), hr = host.getBoundingClientRect();
        var y = o.yOf ? o.yOf(i) : (clientY !== undefined ? clientY - sr.top : sr.height / 2);
        Kit.tooltip.show(host, c, sr.left - hr.left + o.xOf(i), sr.top - hr.top + y);
      }
      svg.addEventListener('pointermove', function (e) { set(nearest(e.clientX), e.clientY); });
      svg.addEventListener('pointerdown', function (e) { touchMode = e.pointerType === 'touch'; set(nearest(e.clientX), e.clientY); });
      svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') set(null); });
      svg.addEventListener('click', function (e) { if (o.onClick && !touchMode) o.onClick(nearest(e.clientX)); });
      /* Keyboard: focus lands on the first point (or on o.start: the selected / current one), so the first → always moves. */
      function first() { var s = typeof o.start === 'function' ? o.start() : o.start; return isNum(s) && s >= 0 && s < o.count ? s : 0; }
      svg.addEventListener('focus', function () { if (cur == null && svg.matches(':focus-visible')) set(first()); });
      svg.addEventListener('blur', function () { set(null); });
      svg.addEventListener('keydown', function (e) {
        var i = cur == null ? first() : cur;
        if (e.key === 'ArrowRight') i = Math.min(o.count - 1, cur == null ? i : i + 1);
        else if (e.key === 'ArrowLeft') i = Math.max(0, cur == null ? i : i - 1);
        else if (e.key === 'Home') i = 0;
        else if (e.key === 'End') i = o.count - 1;
        else if (e.key === 'Escape') { if (cur != null) { set(null); e.stopPropagation(); } return; }
        else if (e.key === 'Enter' || e.key === ' ') { if (o.onClick && cur != null) { e.preventDefault(); o.onClick(cur); } return; }
        else return;
        e.preventDefault(); e.stopPropagation(); set(i);
      });
      return { set: set };
    },
    /* Hover/focus tooltip for HTML marks. fn(el) returns a tooltip object, HTML string or null. */
    bind: function (rootEl, selector, fn) {
      function show(el, e) {
        var c = fn(el); if (!c || touchMode) return hide();
        if (!floatTip) { floatTip = doc.createElement('div'); floatTip.className = 'tip'; floatTip.setAttribute('role', 'tooltip'); doc.body.appendChild(floatTip); }
        floatTip.innerHTML = Kit.tooltip.html(c);
        var r = el.getBoundingClientRect(), w = floatTip.offsetWidth, h = floatTip.offsetHeight;
        var x = e && e.clientX !== undefined ? e.clientX : r.left + r.width / 2, y = e && e.clientY !== undefined ? e.clientY : r.top + r.height / 2;
        var left = x + 12; if (left + w > innerWidth - 8) left = x - 12 - w;
        floatTip.style.transform = 'translate(' + Math.round(Math.max(8, left)) + 'px,' + Math.round(clamp(y - h / 2, 8, innerHeight - h - 8)) + 'px)';
        floatTip.classList.add('is-on');
      }
      var hide = hideFloat;
      rootEl.addEventListener('pointermove', function (e) { var el = e.target.closest(selector); if (el && rootEl.contains(el)) show(el, e); else hide(); });
      rootEl.addEventListener('pointerleave', hide);
      rootEl.addEventListener('focusin', function (e) { var el = e.target.closest(selector); if (el && el.matches(':focus-visible')) show(el); });
      rootEl.addEventListener('focusout', hide);
    }
  };

  /* ---------- line / area / vertical bar chart ----------
     opts: {
       x: [t…] UTC ms bucket starts (or category strings), grain: 'day'|'week'|'month'|null,
       fill: el => px   optional: wanted height of the whole chart block (lets a chart match a neighbouring panel),
       series: [{name, values:[…], type:'line'|'area'|'bar'|'tick', role:'primary'|'compare'|'context'|'c1'…'c6', label:false}],
       height, yKind:'gel'|'num'|'pct', yMax, ticks, compact:true (small multiple),
       yMin: number   optional, lines only (no bars, no area): the axis starts here instead of at zero (a rate such as margin),
       annotations: [{i, label, short} | {from, to, label, short}]   most important first (phones keep one and
                    prefer `short`); labels sit in rows above the plot, a rule or band marks the place,
       target: {value, label}, partial: [bucket indexes], barLabels: true | fn(v)->text, selected: index,
       tooltip: i => {title, rows, note, hint, short}, onClick: i => …, ariaLabel, xLabel: i => text,
       empty: {onReset}   shown when there is nothing to plot
     } */
  function xy(el, o, defType) {
    el.classList.add('chart');
    mount(el, function () { drawXY(el, o, defType); });
  }
  function drawXY(el, o, defType, forceH) {
    var W = Math.round(el.clientWidth); if (!W) return;
    var narrow = W < 520, compact = !!o.compact, n = o.x.length, fs = fontPx();
    var H = forceH || o.height || (compact ? 96 : narrow ? 220 : 280);
    var series = (o.series || []).filter(function (s) { return s && s.values; }).map(function (s) {
      var type = s.type || defType || 'line', bar = type === 'bar';
      return Object.assign({}, s, { type: type, c: seriesColor(s, bar), lc: labelColor(s) });
    });
    var all = []; series.forEach(function (s) { s.values.forEach(function (v) { if (isNum(v)) all.push(v); }); });
    if (!n || !all.length || all.every(function (v) { return v === 0; })) { Kit.empty(el, { height: H, onReset: o.empty && o.empty.onReset }); return; }
    var hasBars = series.some(function (s) { return s.type === 'bar'; });
    var partial = o.partial || [], isPartial = function (i) { return partial.indexOf(i) >= 0; };
    var vmax = Math.max.apply(null, all.concat(o.target ? [o.target.value] : [], isNum(o.yMax) ? [o.yMax] : []));
    var vmin = Math.min.apply(null, all.concat([isNum(o.yMin) && !hasBars ? o.yMin : 0]));   // yMin: line-only charts of a rate may start above zero
    /* a small multiple draws only its top and bottom gridline, so it can use a finer step and fill its height */
    var nt = Kit.niceTicks(vmin, vmax, o.ticks || (compact ? 4 : narrow ? 4 : 5));
    var ylab = fmt.axis(nt.ticks, o.yKind || 'num');
    /* bar-end values share the axis unit (the unit itself is on the top y label only) */
    var unitDiv = o.yKind === 'pct' ? .01 : nt.max >= 1e6 ? 1e6 : nt.max >= 1e4 ? 1e3 : 1;
    var barLabel = function (v) { var x = v / unitDiv; return fmt.num(x, unitDiv === 1 ? 0 : Math.abs(x) < 10 ? 2 : Math.abs(x) < 100 ? 1 : 0); };

    /* geometry */
    var lineSeries = series.filter(function (s) { return s.type !== 'bar' && s.type !== 'tick' && s.name && s.label !== false; });
    var useKey = !compact && (narrow || hasBars) && series.filter(function (s) { return s.name; }).length > 1;
    var endLabels = !compact && !useKey && lineSeries.length > 0;
    var mr = endLabels ? Math.ceil(Math.max.apply(null, lineSeries.map(function (s) { return measure(s.name, 600, fs); }))) + 14 : compact ? 4 : 8;
    var twoLine = !compact && partial.length > 0;
    var inset = compact ? 0 : Math.max(24, Math.ceil(Math.max.apply(null, ylab.slice(0, -1).map(function (s) { return measure(s, 400, fs); })) + 10));
    var x0 = hasBars ? inset : inset + 4, x1 = W - mr - (hasBars ? 0 : 5);
    var band = hasBars ? (x1 - x0) / n : (n > 1 ? (x1 - x0) / (n - 1) : 0);
    var X = function (i) { return hasBars ? x0 + band * (i + .5) : n > 1 ? x0 + band * i : (x0 + x1) / 2; };
    var bandL = hasBars ? 0 : x0 - 6;              // bands never run under the y labels

    /* Annotation labels sit in rows above the plot (row 0 shares the line of the top y label), so they never
       cover data and need no halo. The most important annotation comes first and gets the lowest free row. */
    var plotR = W - mr, annRows = 0, taken = [{ a: -1e6, b: measure(ylab[ylab.length - 1], 400, fs) + 10, row: 0 }];
    var anns = compact ? [] : (o.annotations || []).slice(0, narrow ? 1 : 3).map(function (a) {
      var isBand = a.from != null, text = narrow && a.short ? a.short : a.label, w = measure(text, 400, fs);
      var left = isBand ? (Math.max(bandL, X(a.from) - band / 2) + Math.min(plotR, X(a.to) + band / 2)) / 2 - w / 2 : X(a.i) - 1;
      if (!isBand && left + w > plotR) left = X(a.i) + 1 - w;          // flip to the left of its rule at the right edge
      left = clamp(left, 0, Math.max(0, plotR - w));
      var row = 0;
      while (taken.some(function (p) { return p.row === row && left < p.b + 10 && left + w > p.a - 10; })) row++;
      taken.push({ a: left, b: left + w, row: row }); annRows = Math.max(annRows, row);
      return Object.assign({}, a, { _x: left, _row: row, _text: text, _band: isBand });
    });
    var mt = (compact ? 16 : 20) + annRows * 17, mb = compact ? 20 : twoLine ? 40 : 24;
    var y0 = mt, y1 = H - mb;
    var Y = function (v) { return y1 - (v - nt.min) / (nt.max - nt.min) * (y1 - y0); };
    var g = '';

    /* annotation and partial-bucket bands sit under everything */
    anns.forEach(function (a) {
      if (!a._band) return;
      var xa = Math.max(bandL, X(a.from) - band / 2), xb = Math.min(plotR, X(a.to) + band / 2);
      g += '<rect class="ch-band" x="' + r1(xa) + '" y="' + y0 + '" width="' + r1(Math.max(2, xb - xa)) + '" height="' + (y1 - y0) + '"/>';
    });
    if (!hasBars) partial.forEach(function (i) {
      var xa = Math.max(bandL, X(i) - band / 2), xb = Math.min(plotR + 5, X(i) + band / 2);
      g += '<rect class="ch-band" x="' + r1(xa) + '" y="' + y0 + '" width="' + r1(xb - xa) + '" height="' + (y1 - y0) + '"/>';
    });
    /* gridlines and inside y labels */
    nt.ticks.forEach(function (v, i) {
      var y = Math.round(Y(v)) + .5, zero = v === 0;
      if (compact && i > 0 && i < nt.ticks.length - 1) return;
      g += '<line class="' + (zero ? 'ch-zero' : 'ch-grid') + '" x1="0" x2="' + (W - mr + (endLabels ? 0 : mr)) + '" y1="' + y + '" y2="' + y + '"/>';
      if (!compact || i === nt.ticks.length - 1) g += '<text class="ch-ylab" data-tick="' + v + '" x="0" y="' + (y - 4.5) + '">' + esc(ylab[i]) + '</text>';
    });
    /* x labels */
    var xt;
    if (o.xTicks) xt = o.xTicks;
    else if (compact) xt = [{ i: 0, label: o.grain ? fmt.date(o.x[0], o.grain === 'day' ? 'd' : 'm') : o.x[0] }, { i: n - 1, label: o.grain ? fmt.date(o.x[n - 1], o.grain === 'day' ? 'd' : 'm') : o.x[n - 1] }];
    else if (o.grain) xt = Kit.dateTicks(o.x, null, o.grain, x1 - x0);
    else xt = o.x.map(function (c, i) { return { i: i, label: String(c) }; });
    xt = xt.map(function (t) { return Object.assign({ forced: false }, t); });
    if (!compact) partial.forEach(function (i) {
      var hit = xt.filter(function (t) { return t.i === i; })[0];
      if (!hit) { hit = { i: i, label: fmt.date(o.x[i], o.grain === 'day' || o.grain === 'week' ? 'd' : 'm') }; xt.push(hit); }
      hit.forced = true; hit.sub = Kit.t('kit.partial');
    });
    var placed = [];
    xt.sort(function (a, b) { return (b.forced - a.forced) || (a.i - b.i); }).forEach(function (t) {
      var w = Math.max(measure(t.label, 400, fs), t.sub ? measure(t.sub, 400, fs) : 0);
      var cx = clamp(X(t.i), w / 2, W - w / 2), a = cx - w / 2 - 4, b = cx + w / 2 + 4;
      if (placed.some(function (p) { return a < p.b && b > p.a; })) return;
      placed.push({ a: a, b: b });
      g += '<text class="ch-xlab" text-anchor="middle" x="' + r1(cx) + '" y="' + (y1 + 17) + '">' + esc(t.label) +
        (t.sub ? '<tspan x="' + r1(cx) + '" dy="15">' + esc(t.sub) + '</tspan>' : '') + '</text>';
    });

    /* marks */
    var bw = Math.min(band * .64, 56);
    series.forEach(function (s, si) {
      var v = s.values, cls = s.role === 'compare' ? ' is-compare' : s.role === 'context' ? ' is-context' : '';
      if (s.type === 'bar') {
        for (var i = 0; i < n; i++) {
          if (!isNum(v[i])) continue;
          var ya = Y(Math.max(0, v[i])), yb = Y(Math.min(0, v[i])), h = Math.max(1, yb - ya), xa = X(i) - bw / 2, r = Math.min(2, h);
          var ctx = o.selected != null && o.selected !== i;
          g += '<path class="ch-bar' + (isPartial(i) ? ' is-partial' : '') + (ctx ? ' is-context' : '') + '" data-i="' + i + '" style="--c:' + s.c + '" d="M' + r1(xa) + ' ' + r1(ya + h) + 'V' + r1(ya + r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'h' + r1(bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + r1(ya + h) + 'z"/>';
          if (o.barLabels && band >= 44) g += '<text class="ch-val" text-anchor="middle" x="' + r1(X(i)) + '" y="' + r1(ya - 6) + '">' + esc(typeof o.barLabels === 'function' ? o.barLabels(v[i], i) : barLabel(v[i])) + '</text>';
        }
        return;
      }
      if (s.type === 'tick') {
        for (var j = 0; j < n; j++) if (isNum(v[j])) g += '<line class="ch-tickmark" style="--c:' + s.c + '" x1="' + r1(X(j) - bw / 2 - 3) + '" x2="' + r1(X(j) + bw / 2 + 3) + '" y1="' + r1(Y(v[j])) + '" y2="' + r1(Y(v[j])) + '"/>';
        return;
      }
      /* line or area: solid through complete buckets, dotted into partial ones */
      var solid = '', dotted = '', pen = false, last = -1;
      for (var k = 0; k < n; k++) {
        if (!isNum(v[k])) { pen = false; continue; }
        var pt = r1(X(k)) + ' ' + r1(Y(v[k]));
        if (pen && (isPartial(k) || isPartial(last))) dotted += 'M' + r1(X(last)) + ' ' + r1(Y(v[last])) + 'L' + pt;
        else solid += (pen ? 'L' : 'M') + pt;
        if (pen && (isPartial(k) || isPartial(last))) solid += 'M' + pt;
        pen = true; last = k;
      }
      if (s.type === 'area' && last >= 0) {
        var first = v.findIndex(isNum), ar = '';
        for (var q = first; q <= last; q++) if (isNum(v[q])) ar += (ar ? 'L' : 'M') + r1(X(q)) + ' ' + r1(Y(v[q]));
        g += '<path class="ch-area" style="--c:' + s.c + '" d="' + ar + 'L' + r1(X(last)) + ' ' + r1(Y(0)) + 'L' + r1(X(first)) + ' ' + r1(Y(0)) + 'z"/>';
      }
      g += '<g data-s="' + si + '"><path class="ch-line' + cls + '" style="--c:' + s.c + '" d="' + solid + '"/>' +
        (dotted ? '<path class="ch-line is-partial' + cls + '" style="--c:' + s.c + '" d="' + dotted + '"/>' : '');
      if (last >= 0 && s.role !== 'compare' && s.role !== 'context') g += '<circle class="ch-end-dot' + (isPartial(last) ? ' is-partial' : '') + '" style="--c:' + s.c + '" cx="' + r1(X(last)) + '" cy="' + r1(Y(v[last])) + '" r="3"/>';
      g += '</g>';
      s.endY = last >= 0 ? Y(v[last]) : null; s.endX = last >= 0 ? X(last) : null;
    });
    /* target line, labelled at the right end. Optional target.at(geo) -> bucket index where the label should end
       instead (geo = {X, Y, w: label width, h: label height, n}); for a line that crosses its target near the right edge */
    if (o.target) {
      var ty = Math.round(Y(o.target.value)) + .5;
      g += '<line class="ch-target" x1="' + x0 + '" x2="' + (W - mr) + '" y1="' + ty + '" y2="' + ty + '"/>';
      if (o.target.label) {
        var tgw = measure(o.target.label, 400, fs), tgx = W - mr - 2;
        if (typeof o.target.at === 'function') { var tgi = o.target.at({ X: X, Y: Y, w: tgw, h: fs + 4, n: n }); if (isNum(tgi)) tgx = clamp(X(tgi), Math.min(x0 + tgw + 2, tgx), tgx); }
        g += '<text class="ch-ann" text-anchor="end" x="' + r1(tgx) + '" y="' + (ty - 5) + '">' + esc(o.target.label) + '</text>';
      }
    }
    /* annotation rules (up to their label row) and labels */
    anns.forEach(function (a) {
      var ly = y0 - 4.5 - a._row * 17;
      if (!a._band) { var ax = Math.round(X(a.i)) + .5; g += '<line class="ch-rule" x1="' + ax + '" x2="' + ax + '" y1="' + (a._row ? ly + 4 : y0) + '" y2="' + y1 + '"/>'; }
      g += '<text class="ch-note" x="' + r1(a._x) + '" y="' + ly + '">' + esc(a._text) + '</text>';
    });
    /* direct end labels with collision nudging */
    if (endLabels) {
      var labs = lineSeries.filter(function (s) { return s.endY != null; }).map(function (s) { return { s: s, y0: s.endY, y: s.endY }; })
        .sort(function (a, b) { return a.y - b.y; });
      for (var a1 = 1; a1 < labs.length; a1++) if (labs[a1].y - labs[a1 - 1].y < 15) labs[a1].y = labs[a1 - 1].y + 15;
      var over = labs.length ? labs[labs.length - 1].y - (y1 - 2) : 0;
      if (over > 0) for (var a2 = labs.length - 1; a2 >= 0; a2--) { labs[a2].y -= over; if (a2 && labs[a2].y - labs[a2 - 1].y >= 15) break; }
      labs.forEach(function (lb) {
        var lx2 = W - mr + 10;
        if (Math.abs(lb.y - lb.y0) > 3) g += '<path class="ch-leader" fill="none" d="M' + r1(lb.s.endX + 5) + ' ' + r1(lb.y0) + 'L' + (lx2 - 3) + ' ' + r1(lb.y) + '"/>';
        g += '<text class="ch-end" style="--lc:' + lb.s.lc + '" x="' + lx2 + '" y="' + r1(lb.y + 4.5) + '">' + esc(lb.s.name) + '</text>';
      });
    }
    /* hover layer */
    g += '<line class="ch-cross" y1="' + y0 + '" y2="' + y1 + '" visibility="hidden"/><g class="ch-dots"></g><rect class="ch-hit" x="0" y="0" width="' + W + '" height="' + H + '"/>';

    var html = '';
    if (useKey) html += '<div class="ch-key">' + series.filter(function (s) { return s.name; }).sort(function (a, b) { return (a.role === 'compare') - (b.role === 'compare'); }).map(function (s) {
      return '<span><i class="' + (s.type === 'bar' ? 'is-bar' : s.type === 'tick' ? 'is-tick' : s.role === 'compare' ? 'is-compare' : '') + '" style="--c:' + s.c + '"></i>' + esc(s.name) + '</span>';
    }).join('') + '</div>';
    var wantReadout = !compact && noHover();
    if (wantReadout) html += '<div class="ch-readout" role="status">' + esc(Kit.t('kit.tap')) + '</div>';
    html += '<svg class="ch' + (o.onClick ? ' is-click' : '') + '" role="img" tabindex="0" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-label="' + esc(o.ariaLabel || '') + '">' + g + '</svg>';
    el.innerHTML = html; el.style.minHeight = '';
    var svg = el.querySelector('svg'), cross = svg.querySelector('.ch-cross'), dots = svg.querySelector('.ch-dots');
    var defTip = function (i) {
      return {
        title: o.xLabel ? o.xLabel(i) : o.grain ? fmt.date(o.x[i], o.grain === 'month' ? 'my' : 'wdy') : String(o.x[i]),
        rows: series.filter(function (s) { return isNum(s.values[i]) && s.name; }).map(function (s) {
          return { name: s.name, value: (o.yFormat || fmt.num)(s.values[i]), color: s.c, cls: s.role === 'compare' ? 'is-compare' : '', v: s.values[i] };
        }).sort(function (a, b) { return b.v - a.v; }),
        hint: o.onClick ? Kit.t('kit.clickFilter') : ''
      };
    };
    Kit.tooltip.attach(svg, {
      host: el, count: n, xOf: X, readout: el.querySelector('.ch-readout'), start: o.selected,
      yOf: function (i) {
        var ys = series.map(function (s) { return isNum(s.values[i]) ? Y(s.values[i]) : null; }).filter(isNum);
        return ys.length ? ys.reduce(function (a, b) { return a + b; }, 0) / ys.length : (y0 + y1) / 2;
      },
      content: o.tooltip || defTip,
      onIndex: function (i) {
        svg.querySelectorAll('.ch-bar').forEach(function (b) { b.classList.toggle('is-dim', i != null && +b.dataset.i !== i); });
        if (i == null) { cross.setAttribute('visibility', 'hidden'); dots.innerHTML = ''; return; }
        var cx = Math.round(X(i)) + .5;
        cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('visibility', hasBars ? 'hidden' : 'visible');
        dots.innerHTML = series.filter(function (s) { return s.type !== 'bar' && s.type !== 'tick' && isNum(s.values[i]); }).map(function (s) {
          return '<circle class="ch-dot" style="--c:' + s.c + '" cx="' + r1(X(i)) + '" cy="' + r1(Y(s.values[i])) + '" r="4"/>';
        }).join('');
      },
      onClick: o.onClick
    });
    /* fill: el => wanted height of the whole chart block (key + readout + svg), e.g. the bottom of a neighbouring panel */
    if (!forceH && o.fill) {
      var want = o.fill(el), h2 = isNum(want) && want > 0 ? Math.round(clamp(H + want - el.offsetHeight, 160, 560)) : H;
      if (Math.abs(h2 - H) > 1) drawXY(el, o, defType, h2);
    }
  }

  Kit.chart = {
    line: function (el, o) { xy(el, o, 'line'); },
    bars: function (el, o) { xy(el, o, 'bar'); },

    /* Horizontal sorted bars. opts: {
         rows: [{key, label, value, delta, valueText, deltaText}]  (already sorted by the caller),
         format: v => text, head: [labelHead, valueHead, deltaHead], selected: key|null, onClick: key => …,
         tooltip: row => tooltip object, ariaLabel, deltaDownIsGood } */
    hbars: function (el, o) {
      var rows = o.rows || [];
      if (!rows.length) { Kit.empty(el, { height: 200, onReset: o.empty && o.empty.onReset }); return; }
      var max = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.value); })) || 1;
      var hasDelta = rows.some(function (r) { return isNum(r.delta); });
      var dmax = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.delta || 0); }).concat([0.01]));
      var valW = Math.ceil(Math.max.apply(null, rows.map(function (r) { return measure(r.valueText || o.format(r.value), 400, 14); }))) + 10;
      var tag = o.onClick ? 'button' : 'div';
      var h = '<div class="hb" role="group" aria-label="' + esc(o.ariaLabel || '') + '">';
      if (o.head) h += '<div class="hb-head"><span>' + esc(o.head[0] || '') + '</span><span>' + esc(o.head[1] || '') + '</span><span>' + esc(o.head[2] || '') + '</span></div>';
      rows.forEach(function (r) {
        var ctx = o.selected != null && o.selected !== r.key, d = isNum(r.delta) ? fmt.delta(r.delta, o.deltaDownIsGood, true) : null;
        var dw = d ? clamp(Math.abs(r.delta) / dmax * 50, 2, 50) : 0;
        h += '<' + tag + ' class="hb-row' + (ctx ? ' is-context' : '') + (o.selected === r.key ? ' is-on' : '') + '" data-key="' + esc(r.key) + '" data-fk="hb-' + esc(r.key) + '" data-value="' + r.value + '"' +
          (o.onClick ? ' type="button" aria-pressed="' + (o.selected === r.key) + '"' : '') + '>' +
          '<span class="hb-l">' + esc(r.label) + '</span>' +
          '<span class="hb-t"><span class="hb-b" style="width:calc((100% - ' + valW + 'px) * ' + (Math.abs(r.value) / max).toFixed(4) + ')"></span><span class="hb-v">' + esc(r.valueText || o.format(r.value)) + '</span></span>' +
          (hasDelta ? '<span class="hb-d ' + (d ? d.cls : 'flat') + '">' + (d && d.cls !== 'flat' ? '<span class="hb-dv" aria-hidden="true"><i style="' + (r.delta < 0 ? 'right:50%' : 'left:50%') + ';width:' + dw.toFixed(1) + '%"></i></span>' : '<span class="hb-dv" aria-hidden="true"></span>') +
            '<span class="hb-dt">' + esc(r.deltaText || (d ? d.text : '–')) + '</span></span>' : '<span></span>') +
          '</' + tag + '>';
      });
      el.innerHTML = h + '</div>';
      if (o.onClick) el.querySelectorAll('.hb-row').forEach(function (b) { b.addEventListener('click', function () { o.onClick(b.dataset.key); }); });
      if (o.tooltip) Kit.tooltip.bind(el, '.hb-row', function (b) { return o.tooltip(rows.filter(function (r) { return String(r.key) === b.dataset.key; })[0]); });
    },

    /* Sparkline. opts: {values, compare, height} */
    spark: function (el, o) {
      mount(el, function () {
        var W = Math.round(el.clientWidth), H = o.height || 28; if (!W) return;
        var v = o.values || [], c = o.compare || [], all = v.concat(c).filter(isNum);
        if (all.length < 2) { el.innerHTML = ''; return; }
        var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all); if (hi === lo) hi = lo + 1;
        var n = Math.max(v.length, c.length);
        var X = function (i) { return 1 + i * (W - 5) / Math.max(1, n - 1); }, Y = function (x) { return H - 3 - (x - lo) / (hi - lo) * (H - 6); };
        var path = function (a) { var d = '', pen = false; a.forEach(function (x, i) { if (!isNum(x)) { pen = false; return; } d += (pen ? 'L' : 'M') + r1(X(i)) + ' ' + r1(Y(x)); pen = true; }); return d; };
        var li = v.length - 1; while (li > 0 && !isNum(v[li])) li--;
        el.innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
          (c.length ? '<path d="' + path(c) + '" fill="none" stroke="var(--d-zero)" stroke-width="1"/>' : '') +
          '<path d="' + path(v) + '" fill="none" stroke="var(--d-tick)" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>' +
          (isNum(v[li]) ? '<circle cx="' + r1(X(li)) + '" cy="' + r1(Y(v[li])) + '" r="3" fill="var(--d-primary)"/>' : '') + '</svg>';   // no end dot when the current series has no value yet
      });
    },

    /* Bullet bar. opts: {value, target, max, bands:[poorTo, okTo], label, status:'bad'|'warn'} -> HTML */
    bullet: function (o) {
      var max = o.max || Math.max(o.value, o.target || 0) * 1.2 || 1, p = function (v) { return clamp(v / max * 100, 0, 100).toFixed(1) + '%'; };
      var b = o.bands || [];
      return '<span class="bullet"><span class="bullet-t">' +
        (b[1] ? '<span class="b2" style="width:' + p(b[1]) + '"></span>' : '') + (b[0] ? '<span class="b1" style="width:' + p(b[0]) + '"></span>' : '') +
        '<span class="bv ' + (o.status || '') + '" style="width:' + p(o.value) + '"></span>' +
        (isNum(o.target) ? '<span class="bt" style="left:' + p(o.target) + '"></span>' : '') + '</span>' +
        (o.label ? '<span class="bullet-l">' + esc(o.label) + '</span>' : '') + '</span>';
    }
  };

  /* „ცხრილად“ toggle. panel must contain [data-view="chart"]; opts: {id, columns:[{label,num}], rows:[[…]], actions: el}.
     The button goes into opts.actions, or the panel's .panel-a (created inside .panel-h when missing). */
  var tableViews = {};
  Kit.asTable = function (panel, o) {
    var chart = panel.querySelector('[data-view="chart"]'), acts = o.actions || panel.querySelector('.panel-a');
    if (!acts) { acts = doc.createElement('div'); acts.className = 'panel-a'; panel.querySelector('.panel-h').appendChild(acts); }
    var btn = doc.createElement('button'); btn.type = 'button'; btn.className = 'link-go'; btn.dataset.fk = 'astable-' + o.id;
    var tv = doc.createElement('div'); tv.dataset.view = 'table'; tv.className = 'tbl-wrap';
    chart.after(tv); acts.appendChild(btn);
    function paint() {
      var on = !!tableViews[o.id];
      btn.textContent = Kit.t(on ? 'kit.asChart' : 'kit.asTable'); btn.setAttribute('aria-pressed', on);
      chart.hidden = on; tv.hidden = !on;
      if (on && !tv.firstChild) {
        tv.style.maxHeight = 'calc(36px + var(--row-h) * 7.5)'; tv.style.overflowY = 'auto';   // half a row shows there is more to scroll
        tv.tabIndex = 0; tv.setAttribute('role', 'region'); tv.setAttribute('aria-label', o.label || (panel.querySelector('.panel-t') || {}).textContent || Kit.t('kit.asTable'));
        tv.innerHTML = '<table class="tbl"><thead><tr>' + o.columns.map(function (c) { return '<th scope="col"' + (c.num ? ' class="n"' : '') + '>' + esc(c.label) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          o.rows.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td' + (o.columns[i].num ? ' class="n"' : '') + '>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
      }
      if (!on && chart.__draw) chart.__draw();
    }
    btn.addEventListener('click', function () { tableViews[o.id] = !tableViews[o.id]; paint(); });
    paint();
  };

  /* ---------- components ---------- */
  /* tiles: [{key, label, value:{html,title}|string, raw, delta:{text,cls}, abs, base, spark:{values,compare}, bullet:{…}, onClick}] */
  Kit.kpis = function (el, tiles) {
    el.classList.add('kpis'); el.style.setProperty('--kpi-n', tiles.length);
    el.innerHTML = tiles.map(function (t) {
      var v = typeof t.value === 'string' ? { html: esc(t.value), title: t.value } : t.value, tag = t.onClick ? 'button' : 'div';
      return '<' + tag + ' class="kpi" data-kpi="' + esc(t.key) + '"' + (isNum(t.raw) ? ' data-value="' + t.raw + '"' : '') + (t.onClick ? ' type="button" data-fk="kpi-' + esc(t.key) + '"' : '') + '>' +
        '<span class="kpi-l">' + esc(t.label) + '</span>' +
        '<span class="kpi-v" title="' + esc(v.title || '') + '">' + v.html + '</span>' +
        (t.delta ? '<span class="kpi-d num ' + t.delta.cls + '">' + esc(t.delta.text) + (t.abs ? ' <i aria-hidden="true">·</i> <span>' + esc(t.abs) + '</span>' : '') + '</span>' : '') +
        (t.base ? '<span class="kpi-b num">' + esc(t.base) + '</span>' : '') +
        (t.bullet ? Kit.chart.bullet(t.bullet) : t.spark ? '<span class="kpi-s"></span>' : '') +
        '</' + tag + '>';
    }).join('');
    tiles.forEach(function (t, i) {
      var tile = el.children[i];
      if (t.spark && !t.bullet) Kit.chart.spark(tile.querySelector('.kpi-s'), t.spark);
      if (t.onClick) tile.addEventListener('click', t.onClick);
    });
  };

  /* Sortable table. opts: {
       columns: [{key, label, num, html: row => html, value: row => sortable, hide:'m'|'t', sortable:false, title}],
       rows, rowKey: row => id, sort: {key, dir:'asc'|'desc'}, onSort: (key, dir) => …,
       total: {key: html}, onRow: row => …, rowClass: row => 'is-context', empty: {onReset} } */
  Kit.table = function (el, o) {
    var sort = o.sort || {}, rows = o.rows.slice(), col = o.columns.filter(function (c) { return c.key === sort.key; })[0];
    if (col) {
      var val = col.value || function (r) { return r[col.key]; }, dir = sort.dir === 'asc' ? 1 : -1;
      rows.sort(function (a, b) { var x = val(a), y = val(b); return (typeof x === 'string' ? x.localeCompare(y, Kit.lang()) : x - y) * dir; });
    }
    if (!rows.length) { Kit.empty(el, { height: 160, onReset: o.empty && o.empty.onReset }); return; }
    var hide = function (c) { return c.hide ? ' data-hide="' + c.hide + '"' : ''; };
    var h = '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + o.columns.map(function (c) {
      var on = c.key === sort.key, ar = on ? ' aria-sort="' + (sort.dir === 'asc' ? 'ascending' : 'descending') + '"' : '';
      var inner = c.sortable === false || !o.onSort ? esc(c.label) : '<button type="button" data-sort="' + esc(c.key) + '" data-fk="sort-' + esc(c.key) + '"' + (c.title ? ' title="' + esc(c.title) + '"' : '') + '>' + esc(c.label) + '<i aria-hidden="true">' + (on && sort.dir === 'asc' ? '▲' : '▼') + '</i></button>';
      return '<th scope="col" class="' + (c.num ? 'n' : '') + '"' + ar + hide(c) + '>' + inner + '</th>';
    }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r, i) {
      var k = o.rowKey ? o.rowKey(r) : i;
      h += '<tr data-row="' + esc(k) + '"' + (o.onRow ? ' tabindex="0" data-fk="row-' + esc(k) + '"' : '') + ' class="' + (o.rowClass ? o.rowClass(r) || '' : '') + '">' +
        o.columns.map(function (c) { return '<td class="' + (c.num ? 'n ' : '') + (c.cls || '') + '"' + hide(c) + '>' + (c.html ? c.html(r) : esc(r[c.key])) + '</td>'; }).join('') + '</tr>';
    });
    h += '</tbody>';
    if (o.total) h += '<tfoot><tr>' + o.columns.map(function (c, i) { return '<td class="' + (c.num ? 'n' : '') + '"' + hide(c) + '>' + (o.total[c.key] != null ? o.total[c.key] : i === 0 ? esc(Kit.t('kit.total')) : '') + '</td>'; }).join('') + '</tr></tfoot>';
    el.innerHTML = h + '</table></div>';
    if (o.onSort) el.querySelectorAll('[data-sort]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.sort, c = o.columns.filter(function (x) { return x.key === k; })[0];
        o.onSort(k, sort.key === k ? (sort.dir === 'asc' ? 'desc' : 'asc') : (c.num ? 'desc' : 'asc'));
      });
    });
    if (o.onRow) el.querySelectorAll('tr[data-row]').forEach(function (tr, i) {
      var go = function () { o.onRow(rows[i]); };
      tr.addEventListener('click', go);
      tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  };

  /* Segmented control. opts: {options:[{value,label,disabled,title}], value, onChange, label} */
  Kit.seg = function (el, o) {
    el.classList.add('seg'); el.setAttribute('role', 'group'); if (o.label) el.setAttribute('aria-label', o.label);
    el.innerHTML = o.options.map(function (p) {
      return '<button type="button" data-v="' + esc(p.value) + '" data-fk="seg-' + esc(el.id + p.value) + '" aria-pressed="' + (String(p.value) === String(o.value)) + '"' + (p.disabled ? ' disabled' : '') + (p.title ? ' title="' + esc(p.title) + '"' : '') + '><span>' + esc(p.label) + '</span></button>';
    }).join('');
    el.onclick = function (e) {
      var b = e.target.closest('button[data-v]');
      if (b) { if (!b.disabled && b.getAttribute('aria-pressed') !== 'true') o.onChange(b.dataset.v); return; }
      if (e.target === el && el.scrollWidth > el.clientWidth + 1) {                 // a press on an edge chevron pages the row
        var r = el.getBoundingClientRect(); el.scrollLeft += (e.clientX > r.left + r.width / 2 ? 1 : -1) * Math.round(el.clientWidth * .6);
      }
    };
    el.onscroll = function () { segEdges(el); };
    segReveal(el);
    if (segRO) segRO.observe(el);
  };
  /* A row wider than its box (phones, long Georgian options) scrolls sideways. The kit marks the edges that hide options
     (.can-l / .can-r: the CSS draws a chevron there) and keeps the pressed option in view after every rebuild, resize and font load. */
  function segEdges(el) {
    var max = el.scrollWidth - el.clientWidth;
    el.classList.toggle('can-l', max > 1 && el.scrollLeft > 1);
    el.classList.toggle('can-r', max > 1 && el.scrollLeft < max - 1);
  }
  function segReveal(el) {
    var on = el.querySelector('[aria-pressed=true]'), max = el.scrollWidth - el.clientWidth;
    if (on && max > 1) {
      var g = el.getBoundingClientRect(), r = on.getBoundingClientRect(), pad = 28;   // the chevron is 24px wide
      var a = r.left - g.left + el.scrollLeft, z = a + r.width, x = el.scrollLeft;
      if (!on.previousElementSibling) x = 0;
      else if (!on.nextElementSibling) x = max;
      else if (z + pad > x + el.clientWidth) x = z + pad - el.clientWidth;
      else if (a - pad < x) x = a - pad;
      el.scrollLeft = clamp(Math.round(x), 0, max);
    }
    segEdges(el);
  }
  var segRO = window.ResizeObserver ? new ResizeObserver(function (list) { list.forEach(function (en) { segReveal(en.target); }); }) : null;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { [].forEach.call(doc.querySelectorAll('.seg'), segReveal); });

  /* Size a <select> to its selected option, so a filter bar stays on one line. Call after setting .value. */
  var fitted = [];
  Kit.fitSelect = function (sel) {
    var o = sel.options[sel.selectedIndex];
    sel.style.width = o ? Math.ceil(measure(o.textContent, 500, 14)) + 40 + 'px' : '';
    if (fitted.indexOf(sel) < 0) fitted.push(sel);
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitted.forEach(Kit.fitSelect); });

  /* chips: [{label:'მაღაზია', value:'ვაკე', onRemove}] */
  Kit.chips = function (el, chips, onClear) {
    el.innerHTML = chips.map(function (c, i) {
      return '<button type="button" class="chip" data-i="' + i + '" aria-label="' + esc(c.label + ': ' + c.value + ' · ' + Kit.t('kit.clear')) + '"><span>' + esc(c.label) + ':</span>' + esc(c.value) + '<i aria-hidden="true">×</i></button>';
    }).join('') + (chips.length && onClear ? '<button type="button" class="link-go" data-clear title="Esc">' + esc(Kit.t('kit.clear')) + '</button>' : '');
    el.onclick = function (e) {
      var b = e.target.closest('.chip'); if (b) return chips[+b.dataset.i].onRemove();
      if (e.target.closest('[data-clear]')) onClear();
    };
  };

  /* rows: [{status:'good'|'bad'|'warn', num:'41%', text:'…', onShow: fn, showLabel}], max 3 */
  Kit.findings = function (el, rows) {
    rows = rows.filter(Boolean).slice(0, 3);
    el.innerHTML = '<div class="findings">' + rows.map(function (r, i) {
      return '<div class="finding"><i class="dot ' + esc(r.status || '') + '" aria-hidden="true"></i><p><b>' + esc(r.num) + '</b>' + esc(r.text) + '</p>' +
        (r.onShow ? '<button type="button" class="link-go" data-i="' + i + '" data-fk="finding-' + i + '">' + esc(r.showLabel || Kit.t('kit.show')) + '</button>' : '<span></span>') + '</div>';
    }).join('') + '</div>';
    el.querySelectorAll('button[data-i]').forEach(function (b) { b.addEventListener('click', function () { rows[+b.dataset.i].onShow(); }); });
  };

  Kit.builtFrom = function (el, files) {
    el.classList.add('built');
    el.innerHTML = '<span>' + esc(Kit.t('kit.built')) + '</span>' + files.map(function (f) { return '<code>' + esc(f) + '</code>'; }).join('');
  };

  Kit.empty = function (el, o) {
    o = o || {};
    el.innerHTML = '<div class="empty" style="min-height:' + (o.height || 200) + 'px"><b>' + esc(o.text || Kit.t('kit.empty')) + '</b>' +
      (o.onReset ? '<button type="button" class="link-go">' + esc(o.resetLabel || Kit.t('kit.reset')) + '</button>' : '') + '</div>';
    if (o.onReset) el.querySelector('button').addEventListener('click', o.onReset);
  };

  var endEl = null;
  function paintEnd() {
    if (!endEl) return;
    endEl.innerHTML = '<div class="wrap"><p>' + esc(Kit.t('kit.end')) + ' <span>' + esc(Kit.t('kit.end2')) + '</span></p><div class="endband-a">' +
      '<a class="btn btn-key" href="../../#audit">' + esc(Kit.t('kit.audit')) + '</a><a class="link-go" href="../">' + esc(Kit.t('kit.allDemos')) + '</a></div></div>';
  }
  Kit.endBand = function () {
    if (!endEl) {
      endEl = doc.createElement('section'); endEl.className = 'endband'; endEl.setAttribute('role', 'contentinfo'); doc.body.appendChild(endEl);
      Kit.onLang(paintEnd);
      if (typeof IntersectionObserver !== 'undefined')      // the demo bar demotes its mint key while this one is on screen
        new IntersectionObserver(function (en) { root.classList.toggle('endband-in-view', en[0].isIntersecting); }).observe(endEl);
    }
    paintEnd();
  };

  Kit.flash = function (rootEl) {
    if (reducedMotion()) return;
    (rootEl || doc).querySelectorAll('.panel, .kpis').forEach(function (p) {
      var old = p.querySelector(':scope > .skel'); if (old) old.remove();
      var s = doc.createElement('div'); s.className = 'skel'; s.setAttribute('aria-hidden', 'true');
      s.innerHTML = p.classList.contains('kpis') ? '<i class="skeleton" style="width:30%"></i><i class="skeleton is-tall" style="width:55%"></i><i class="skeleton" style="width:70%"></i>'
        : '<i class="skeleton" style="width:46%"></i><i class="skeleton" style="width:28%"></i><i class="skeleton is-tall"></i>';
      p.appendChild(s); setTimeout(function () { s.remove(); }, 180);
    });
  };

  /* ---------- overlays: drawer and bottom sheet ---------- */
  var ov = null;
  function openOverlay(kind, o) {
    closeOverlay(true);
    var opener = doc.activeElement;
    var scrim = doc.createElement('div'); scrim.className = 'scrim';
    var box = doc.createElement('div'); box.className = kind; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', o.title || '');
    box.innerHTML = '<div class="ov-h"><div><div class="ov-t">' + esc(o.title || '') + '</div>' + (o.sub ? '<div class="ov-s">' + esc(o.sub) + '</div>' : '') + '</div>' +
      '<button type="button" class="ov-x" aria-label="' + esc(Kit.t('kit.close')) + '">×</button></div><div class="ov-b"></div>';
    var body = box.querySelector('.ov-b');
    if (o.html) body.innerHTML = o.html;
    var sbw = innerWidth - root.clientWidth;                     // classic scrollbars: keep the page from jumping sideways
    doc.body.append(scrim, box); doc.body.classList.add('is-locked'); if (sbw > 0) doc.body.style.paddingRight = sbw + 'px';
    box.offsetWidth; scrim.classList.add('is-on'); box.classList.add('is-on');
    function key(e) {
      if (e.key === 'Escape') { e.stopPropagation(); closeOverlay(); return; }
      if (e.key !== 'Tab') return;
      var f = box.querySelectorAll('button,select,input,a[href],[tabindex="0"]'); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    doc.addEventListener('keydown', key, true);
    scrim.addEventListener('click', function () { closeOverlay(); });
    box.querySelector('.ov-x').addEventListener('click', function () { closeOverlay(); });
    ov = { box: box, scrim: scrim, key: key, opener: opener, onClose: o.onClose };
    box.querySelector('.ov-x').focus({ preventScroll: true });
    return { el: box, body: body, close: closeOverlay };
  }
  function closeOverlay(silent) {
    if (!ov) return;
    var o = ov; ov = null;
    doc.removeEventListener('keydown', o.key, true);
    if (o.onClose) o.onClose();
    o.box.remove(); o.scrim.remove(); doc.body.classList.remove('is-locked'); doc.body.style.paddingRight = '';
    if (!silent && o.opener && o.opener.isConnected && o.opener.focus) o.opener.focus({ preventScroll: true });
  }
  Kit.drawer = { open: function (o) { return openOverlay('drawer', o); }, close: function () { closeOverlay(); }, isOpen: function () { return !!ov; } };
  Kit.sheet = { open: function (o) { return openOverlay('sheet', o); }, close: function () { closeOverlay(); } };

  /* Phone filters: the real controls move into a bottom sheet and back, so listeners and values survive.
     opts: {title, nodes:[el…]} */
  Kit.filterSheet = function (btn, o) {
    btn.addEventListener('click', function () {
      var marks = o.nodes.map(function (n) { var m = doc.createComment('f'); n.before(m); return m; });
      var s = Kit.sheet.open({
        title: typeof o.title === 'function' ? o.title() : o.title || Kit.t('kit.filters'),
        onClose: function () { o.nodes.forEach(function (n, i) { marks[i].replaceWith(n); }); }
      });
      o.nodes.forEach(function (n) { s.body.appendChild(n); });
    });
  };

  /* ---------- actions ---------- */
  Kit.exportCSV = function (rows, name) {
    var ka = Kit.lang() === 'ka', sep = ka ? ';' : ',';
    var cell = function (v) {
      if (typeof v === 'number') return ka ? String(v).replace('.', ',') : String(v);
      var s = String(v == null ? '' : v);
      return /[";,\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    var text = '﻿' + rows.map(function (r) { return r.map(cell).join(sep); }).join('\r\n');
    var a = doc.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = /\.csv$/.test(name) ? name : name + '.csv';
    doc.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    Kit.exportCSV.last = text;
    return text;
  };

  Kit.copyLink = function (btn) {
    var url = Kit.state.url(), done = function () {
      if (!btn) return;
      var old = btn.dataset.label || btn.textContent; btn.dataset.label = old; btn.textContent = Kit.t('kit.copied');
      clearTimeout(btn.__t); btn.__t = setTimeout(function () { btn.textContent = btn.dataset.label; }, 1500);
    };
    var fallback = function () {
      var ta = doc.createElement('textarea'); ta.value = url; ta.style.cssText = 'position:fixed;opacity:0';
      doc.body.appendChild(ta); ta.select(); try { doc.execCommand('copy'); } catch (e) {} ta.remove(); done();
    };
    Kit.copyLink.last = url;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
  };

  /* Page shortcuts. Ignored while typing, inside a chart, or while a drawer/sheet is open (those handle Esc). */
  Kit.keys = function (map) {
    doc.addEventListener('keydown', function (e) {
      var t = e.target, typing = t.matches && t.matches('input, textarea, select, [contenteditable]');
      var combo = (e.ctrlKey || e.metaKey ? 'ctrl+' : '') + (e.key.length === 1 ? e.key.toLowerCase() : e.key);
      var fn = map[combo]; if (!fn || ov) return;
      if (combo.indexOf('ctrl+') !== 0) {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (typing && !(e.key === 'Escape')) return;
        if (t.closest && t.closest('.ch, .seg, .tabs') && e.key !== 'Escape') return;
      }
      if (fn(e) !== false) e.preventDefault();
    });
  };

  /* Rebuild part of the page without dropping keyboard focus: elements carry data-fk="stable-key". */
  Kit.rerender = function (rootEl, fn) {
    var a = doc.activeElement, fk = a && a.dataset ? a.dataset.fk : null, sy = scrollY, sel = null;
    try { if (fk && a.matches('input') && a.selectionStart != null) sel = [a.selectionStart, a.selectionEnd]; } catch (e) {}
    hideFloat();
    fn();
    if (fk) {
      var n = doc.querySelector('[data-fk="' + (window.CSS && CSS.escape ? CSS.escape(fk) : fk) + '"]');
      if (n && n !== doc.activeElement) n.focus({ preventScroll: true });
      if (n && sel) try { n.setSelectionRange(sel[0], sel[1]); } catch (e) {}      // typing in a search box survives the rebuild
    }
    if (Math.abs(scrollY - sy) > 1 && doc.documentElement.scrollHeight - innerHeight >= sy) scrollTo(0, sy);
  };

  /* Embedded demo (.frame--live on the marketing pages): key presses inside an iframe never reach the page around it.
     An Esc that nothing here used (no tooltip, overlay or filter to clear) is handed to the parent, which releases the frame.
     The parent listens for: message event, data = {source: 'ctrl-demo', type: 'esc'}, event.source === iframe.contentWindow. */
  if (window.self !== window.top) addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var used = e.defaultPrevented || escUsed; escUsed = false;
    if (!used) try { window.parent.postMessage({ source: 'ctrl-demo', type: 'esc' }, '*'); } catch (err) {}
  });

  window.Kit = Kit;
})();
