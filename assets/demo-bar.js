/* Ctrl demo bar: the 48px ink strip on top of every demo page (spec §5.11).
   Usage, first thing in <body>:
     <script src="../../assets/demo-bar.js"
       data-name="ElektroDemo" data-name-en="ElektroDemo"
       data-msg-ka="გამარჯობა! ვნახე ElektroDemo-ს დემო (გაყიდვები და მარაგი). მინდა ასეთი დეშბორდი ჩემს მონაცემებზე."
       data-msg-en="Hello! I saw the ElektroDemo demo (sales and stock). I want a dashboard like this on my data."></script>
   - Left: ← all demos (always visible), logo keycap (>= 640px), client name, the single demo-data label.
   - Right: KA | EN switch (sets <html lang>, remembered in localStorage 'ctrl-demo-l'), compact mint key to Messenger.
   - Hidden inside iframes and in print. Sets --bar-h on <html> (48px, or 0px when hidden) for sticky offsets.
   - Legacy pages that only pass data-name keep working: no language switch, not sticky, generic message. */
(function () {
  var s = document.currentScript, root = document.documentElement, d = (s && s.dataset) || {};
  if (window.self !== window.top) { root.style.setProperty('--bar-h', '0px'); return; }
  var modern = !!d.nameEn;                                   // migrated demos pass the bilingual attributes
  var name = { ka: d.name || document.title, en: d.nameEn || d.name || document.title };
  var T = {
    ka: { all: 'ყველა დემო', home: 'Ctrl-ის მთავარი გვერდი', demo: 'სადემონსტრაციო მონაცემები', demoS: 'დემო მონაცემები', demoX: 'დემო', cta: 'მინდა ასეთი', lang: 'ენა',
      msg: function (n) { return 'გამარჯობა! ვნახე დემო „' + n + '“. მინდა ასეთი დეშბორდი ჩემს მონაცემებზე.'; } },
    en: { all: 'All demos', home: 'Ctrl home page', demo: 'Demo data', demoS: 'Demo data', demoX: 'Demo', cta: 'I want this', lang: 'Language',
      msg: function (n) { return 'Hello! I saw the "' + n + '" demo. I want a dashboard like this on my data.'; } }
  };
  var lang = function () { return (root.lang || 'ka').slice(0, 2) === 'en' ? 'en' : 'ka'; };
  var F = '"Ctrl GO","Noto Sans Georgian","Segoe UI",system-ui,sans-serif';
  var css = '#ctrl-bar{position:' + (modern ? 'sticky' : 'relative') + ';top:0;z-index:60;display:flex;align-items:center;gap:8px;height:48px;padding:0 12px 0 2px;background:#15161A;color:#F4F2ED;border-bottom:1px solid #2A2C31;font:500 14px/1.2 ' + F + ';white-space:nowrap;box-sizing:border-box}' +
    '#ctrl-bar *{box-sizing:border-box}' +
    '#ctrl-bar a{color:inherit;text-decoration:none}' +
    '#ctrl-bar :focus-visible{outline:2px solid #3ED6A6;outline-offset:2px}' +
    '#ctrl-bar .cb-back{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:6px;font-size:17px;color:#A9ABB2;transition:color 150ms ease,background-color 150ms ease}' +
    '#ctrl-bar .cb-back:hover{color:#F4F2ED;background:#1C1D22}' +
    '#ctrl-bar .cb-logo{flex:none;display:inline-flex;align-items:center;height:28px;padding:0 8px;border-radius:6px;background:#2A2C31;box-shadow:inset 0 -2px 0 #0B0C0E;color:#3ED6A6;font:600 15px/1 ' + F + '}' +
    '#ctrl-bar .cb-id{display:flex;align-items:baseline;gap:10px;min-width:0;margin-left:4px;overflow:hidden}' +
    '#ctrl-bar .cb-name{overflow:hidden;text-overflow:ellipsis}' +
    '#ctrl-bar .cb-demo{font-weight:400;font-size:12px;color:#8A8F98;overflow:hidden;text-overflow:ellipsis}' +
    '#ctrl-bar .cb-demo .s,#ctrl-bar .cb-demo .x{display:none}' +
    '#ctrl-bar .cb-r{flex:none;margin-left:auto;display:flex;align-items:center;gap:8px}' +
    /* buttons and the key are the hit areas (44px tall on touch); their inner <span> is the visible 32px shape */
    '#ctrl-bar .cb-lang{position:relative;display:flex;align-items:center;height:32px;padding:0 1px}' +
    '#ctrl-bar .cb-lang::before{content:"";position:absolute;left:0;right:0;top:50%;height:32px;margin-top:-16px;border-radius:6px;background:#2A2C31}' +
    '#ctrl-bar .cb-lang button{position:relative;display:flex;align-items:center;min-width:38px;height:100%;padding:0 1px;border:0;background:none;color:#A9ABB2;font:500 14px/1 ' + F + ';cursor:pointer}' +
    '#ctrl-bar .cb-lang button span{display:flex;align-items:center;justify-content:center;width:100%;height:28px;padding:0 8px;border-radius:6px;transition:color 150ms ease,background-color 150ms ease}' +
    '#ctrl-bar .cb-lang button:hover{color:#F4F2ED}' +
    '#ctrl-bar .cb-lang button[aria-pressed=true] span{background:#F4F2ED;color:#15161A}' +
    '#ctrl-bar .cb-cta{display:inline-flex;align-items:center;height:32px;color:#15161A}' +
    '#ctrl-bar .cb-cta span{display:inline-flex;align-items:center;height:32px;padding:0 12px;border-radius:6px;background:#3ED6A6;box-shadow:inset 0 -2px 0 #1F9E78;transition:background-color 150ms ease,transform 150ms cubic-bezier(.23,1,.32,1)}' +
    '#ctrl-bar .cb-cta:hover span{background:#57DDB2}#ctrl-bar .cb-cta:active span{transform:scale(.97)}' +
    /* while the end band (with the page's primary key) is on screen, this key steps back to a line button */
    '.endband-in-view #ctrl-bar .cb-cta{color:#F4F2ED}.endband-in-view #ctrl-bar .cb-cta span{background:none;box-shadow:inset 0 0 0 1px rgba(244,242,237,.28)}' +
    '@media(max-width:639px){#ctrl-bar .cb-logo{display:none}#ctrl-bar .cb-id{flex-direction:column;align-items:flex-start;gap:1px;margin-left:0}#ctrl-bar .cb-name,#ctrl-bar .cb-demo{max-width:100%}#ctrl-bar .cb-demo .l{display:none}#ctrl-bar .cb-demo .s{display:inline}#ctrl-bar{gap:6px;padding-right:8px}#ctrl-bar .cb-r{gap:6px}#ctrl-bar .cb-cta span{padding:0 10px}}' +
    /* 360px phones: the full short label needs 107px; pull the name under the back button's empty half and tighten the gaps so it is never cut */
    '@media(max-width:379px){#ctrl-bar{gap:4px;padding-right:6px}#ctrl-bar .cb-back{margin-right:-10px}#ctrl-bar .cb-r{gap:4px}#ctrl-bar .cb-cta span{padding:0 8px}}' +
    '@media(max-width:355px){#ctrl-bar .cb-demo .s{display:none}#ctrl-bar .cb-demo .x{display:inline}}' +
    '@media(hover:none){#ctrl-bar .cb-lang,#ctrl-bar .cb-cta{height:44px}#ctrl-bar .cb-lang button{min-width:44px}}' +
    '@media print{#ctrl-bar{display:none}}';
  var b = document.createElement('div');
  b.id = 'ctrl-bar'; b.setAttribute('role', 'navigation'); b.setAttribute('aria-label', 'Ctrl');   /* the page's own <header> is the banner */
  b.innerHTML = '<style>' + css + '</style>' +
    '<a class="cb-back" href="../"><span aria-hidden="true">←</span></a>' +
    '<a class="cb-logo" href="../../">ctrl</a>' +
    '<span class="cb-id"><span class="cb-name"></span><span class="cb-demo"><span class="l"></span><span class="s"></span><span class="x"></span></span></span>' +
    '<span class="cb-r">' + (modern ? '<span class="cb-lang" role="group"><button type="button" data-l="ka"><span>KA</span></button><button type="button" data-l="en"><span>EN</span></button></span>' : '') +
    '<a class="cb-cta" target="_blank" rel="noopener"><span></span></a></span>';
  var q = function (sel) { return b.querySelector(sel); };
  function paint() {
    var l = lang(), t = T[l];
    q('.cb-back').setAttribute('aria-label', t.all); q('.cb-back').title = t.all;
    q('.cb-logo').setAttribute('aria-label', t.home);
    q('.cb-name').textContent = name[l];
    q('.cb-demo .l').textContent = t.demo; q('.cb-demo .s').textContent = t.demoS; q('.cb-demo .x').textContent = t.demoX;
    var c = q('.cb-cta'), msg = (l === 'en' ? d.msgEn : d.msgKa) || t.msg(name[l]);
    c.firstChild.textContent = t.cta; c.href = 'https://m.me/61594882449936?text=' + encodeURIComponent(msg);
    if (modern) {
      q('.cb-lang').setAttribute('aria-label', t.lang);
      b.querySelectorAll('.cb-lang button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.l === l)); });
    }
  }
  if (modern) q('.cb-lang').addEventListener('click', function (e) {
    var x = e.target.closest('button[data-l]'); if (!x) return;
    if (window.Kit && Kit.setLang) Kit.setLang(x.dataset.l);
    else { try { localStorage.setItem('ctrl-demo-l', x.dataset.l); } catch (err) {} root.lang = x.dataset.l; }
  });
  function put() {
    document.body.prepend(b); paint();
    new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }
  if (document.body) put(); else addEventListener('DOMContentLoaded', put);
})();
