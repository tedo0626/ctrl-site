#!/usr/bin/env node
/* Ctrl · product-frame screenshots.

   Reads tools/shots.json, opens each page in Chromium (Playwright) and writes
   assets/shots/<name>@2x.webp. Shots are never scaled: one CSS px of the demo is
   one CSS px on the marketing page, so the <img> width is half the bitmap width.
   (The one exception is "fit":"scale", meant for the small gallery thumbnails.)

   Usage
     node tools/shots.mjs                 every shot in the manifest
     node tools/shots.mjs name1 name2     only these
     node tools/shots.mjs --list          names, urls and sizes
     node tools/shots.mjs --base http://localhost:8765/   use a running server
     node tools/shots.mjs --png           also keep the PNG next to the WebP

   Without --base the script serves the repo itself on a free local port, so it
   needs nothing but Node, Playwright and (for WebP) either `sharp` or python3 + Pillow.

   Manifest entry (see PARTIALS.md for the full description)
     { "name": "retail-kpi-trend",            file name: assets/shots/retail-kpi-trend@2x.webp
       "url": "demos/retail/#p=dec",          path under the repo root, hash state included
       "viewport": {"width":1280,"height":800},   optional, default 1280×800
       "selector": [".kpis", ".hero-chart"],  one selector or several: the crop is their union box
       "pad": 16,                              optional: px around the union box, or [top,right,bottom,left]
       "clip": {"x":0,"y":0,"width":1040,"height":520},   instead of selector: page coordinates
       "size": {"width":1040,"height":520},   optional output size in CSS px (crop from the top-left of the box)
       "fit": "crop" | "scale",               crop (default) never resizes; scale resizes the box to size
       "wait": ".chart svg path",             optional: selector that must exist before the shot
       "delay": 300,                           optional: ms to wait after fonts and "wait"
       "hide": ["#ctrl-bar"],                 optional: selectors made invisible (layout kept)
       "css": ".x{display:none}",             optional: extra CSS
       "actions": [{"click":".tab-2"},{"hover":".bar"},{"press":"Escape"},{"eval":"window.scrollTo(0,0)"},{"wait":200}],
       "dsf": 2, "quality": 82 }
*/
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'tools', 'shots.json');
const MAX_KB = 140;

/* ---- arguments ---- */
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const names = argv.filter((a, i) => !a.startsWith('--') && !['--base', '--out'].includes(argv[i - 1]));
const OUT = path.resolve(ROOT, opt('--out') || 'assets/shots');

function fail(msg) { console.error('shots: ' + msg); process.exit(1); }

/* ---- manifest ---- */
let manifest;
try { manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')); }
catch (e) { fail('cannot read tools/shots.json: ' + e.message); }
const defaults = manifest.defaults || {};
const all = (manifest.shots || []).map((s) => ({ ...defaults, ...s }));
const seen = new Set();
for (const s of all) {
  if (!s.name || !s.url) fail('every shot needs "name" and "url": ' + JSON.stringify(s));
  if (seen.has(s.name)) fail('duplicate shot name "' + s.name + '"');
  seen.add(s.name);
  if (!s.selector && !s.clip) fail('shot "' + s.name + '" needs "selector" or "clip"');
}
if (flag('--list')) {
  for (const s of all) console.log(s.name.padEnd(28), s.url.padEnd(40), s.size ? s.size.width + '×' + s.size.height : 'box');
  process.exit(0);
}
const unknown = names.filter((n) => !seen.has(n));
if (unknown.length) fail('no such shot: ' + unknown.join(', ') + '\n       known: ' + [...seen].join(', '));
const todo = names.length ? all.filter((s) => names.includes(s.name)) : all;
if (!todo.length) fail('nothing to do (the manifest has no shots)');

/* ---- Playwright ---- */
let chromium;
try { ({ chromium } = require('playwright')); }
catch { fail('Playwright is not installed where Node can find it (npm i -D playwright, or set NODE_PATH).'); }

/* ---- static server for the repo (used unless --base is given) ---- */
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.csv': 'text/csv', '.txt': 'text/plain' };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let f = path.join(ROOT, p);
      if (!f.startsWith(ROOT)) { res.writeHead(403).end(); return; }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) {
        if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' }).end(); return; }
        f = path.join(f, 'index.html');
      }
      fs.readFile(f, (err, buf) => {
        if (err) { res.writeHead(404).end('not found'); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(buf);
      });
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, base: 'http://127.0.0.1:' + srv.address().port + '/' }));
  });
}

/* ---- PNG → WebP: sharp if present, otherwise python3 + Pillow ---- */
let sharp = null;
try { sharp = require('sharp'); } catch { /* fall through to Pillow */ }
const PY = `
import sys
from PIL import Image
src, dst, q, w, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
im = Image.open(src).convert('RGB')
if w and h and (im.width, im.height) != (w, h):
    im = im.resize((w, h), Image.LANCZOS)
im.save(dst, 'WEBP', quality=q, method=6)
`;
async function toWebp(png, out, quality, resize) {
  if (sharp) {
    let im = sharp(png);
    if (resize) im = im.resize(resize.width, resize.height, { fit: 'fill', kernel: 'lanczos3' });
    await im.webp({ quality, effort: 6 }).toFile(out);
    return;
  }
  const r = spawnSync('python3', ['-c', PY, png, out, String(quality), String(resize ? resize.width : 0), String(resize ? resize.height : 0)], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('WebP conversion failed. Install one of: `npm i sharp` or `pip install pillow`.\n' + (r.stderr || r.error || ''));
}

/* ---- one shot ---- */
const padBox = (pad) => Array.isArray(pad) ? pad : [pad || 0, pad || 0, pad || 0, pad || 0];

async function take(browser, base, s) {
  const vp = s.viewport || { width: 1280, height: 800 };
  const dsf = s.dsf || 2;
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: dsf, reducedMotion: 'reduce', locale: 'ka-GE', timezoneId: 'Asia/Tbilisi' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const url = new URL(s.url, base).href;
  try {
    const resp = await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    if (!resp || !resp.ok()) throw new Error('page did not load (HTTP ' + (resp ? resp.status() : 'no response') + '): ' + s.url);
    await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' + (s.css || '') });
    const sels = s.selector ? [].concat(s.selector) : [];
    const first = s.wait || sels[0];
    if (first) {
      try { await page.waitForSelector(first, { state: 'attached', timeout: s.timeout || 8000 }); }
      catch { throw new Error('selector not found: "' + first + '" on ' + s.url + '\n         (was the demo rebuilt? update "selector"/"wait" for this shot in tools/shots.json)'); }
    }
    for (const a of s.actions || []) {
      if (a.click) await page.click(a.click, { timeout: 5000 }).catch(() => { throw new Error('action click: nothing matches "' + a.click + '" on ' + s.url); });
      else if (a.hover) await page.hover(a.hover, { timeout: 5000 }).catch(() => { throw new Error('action hover: nothing matches "' + a.hover + '" on ' + s.url); });
      else if (a.press) await page.keyboard.press(a.press);
      else if (a.eval) await page.evaluate(a.eval);
      else if (a.wait) await page.waitForTimeout(a.wait);
    }
    await page.evaluate(() => document.fonts.ready);
    for (const h of s.hide || []) await page.addStyleTag({ content: h + '{visibility:hidden!important}' });
    await page.waitForTimeout(s.delay == null ? 250 : s.delay);

    /* the crop, in page coordinates */
    let box;
    if (s.clip) box = { ...s.clip };
    else {
      const found = await page.evaluate((list) => list.map((sel) => {
        const el = document.querySelector(sel); if (!el) return null;
        const r = el.getBoundingClientRect();
        return { sel, x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
      }), sels);
      const missing = sels.filter((_, i) => !found[i]);
      if (missing.length) throw new Error('selector not found: "' + missing.join('", "') + '" on ' + s.url + '\n         (was the demo rebuilt? update "selector" for this shot in tools/shots.json)');
      const empty = found.filter((f) => f.w < 1 || f.h < 1).map((f) => f.sel);
      if (empty.length) throw new Error('selector matches a hidden or empty element: "' + empty.join('", "') + '" on ' + s.url);
      const [pt, pr, pb, pl] = padBox(s.pad);
      const x0 = Math.min(...found.map((f) => f.x)) - pl, y0 = Math.min(...found.map((f) => f.y)) - pt;
      const x1 = Math.max(...found.map((f) => f.x + f.w)) + pr, y1 = Math.max(...found.map((f) => f.y + f.h)) + pb;
      box = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
    }
    const off = s.offset || {};
    box.x = Math.round(box.x + (off.x || 0)); box.y = Math.round(box.y + (off.y || 0));
    box.width = Math.round(box.width); box.height = Math.round(box.height);

    let resize = null, note = '';
    if (s.size && s.fit === 'scale') {
      /* thumbnails: cover-crop the box to the target ratio, then resize */
      const ratio = s.size.width / s.size.height;
      if (box.width / box.height > ratio) box.width = Math.round(box.height * ratio); else box.height = Math.round(box.width / ratio);
      resize = { width: s.size.width * dsf, height: s.size.height * dsf };
    } else if (s.size) {
      /* 1:1 crop: the box only says where the crop starts */
      if (box.width < s.size.width || box.height < s.size.height) note = ' (box ' + box.width + '×' + box.height + ' is smaller than size: neighbours are included)';
      box.width = s.size.width; box.height = s.size.height;
    }
    const doc = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
    box.x = Math.max(0, box.x); box.y = Math.max(0, box.y);
    if (box.x + box.width > Math.max(doc.w, vp.width) || box.y + box.height > Math.max(doc.h, vp.height))
      throw new Error('crop ' + box.width + '×' + box.height + ' at ' + box.x + ',' + box.y + ' runs outside the page (' + doc.w + '×' + doc.h + ') on ' + s.url);

    const png = path.join(os.tmpdir(), 'ctrl-shot-' + process.pid + '-' + s.name + '.png');
    await page.screenshot({ path: png, fullPage: true, clip: box, animations: 'disabled' });
    const out = path.join(OUT, s.name + '@2x.webp');
    let q = s.quality || 82, kb;
    for (;;) {                                   /* quality 82; step down only if the file is over budget */
      await toWebp(png, out, q, resize);
      kb = fs.statSync(out).size / 1024;
      if (kb <= MAX_KB || q <= 60) break;
      q -= 6;
    }
    if (flag('--png')) fs.copyFileSync(png, path.join(OUT, s.name + '@2x.png'));
    fs.rmSync(png, { force: true });
    const css = resize ? s.size : { width: box.width, height: box.height };
    const warn = (kb > MAX_KB ? '  OVER ' + MAX_KB + ' KB: crop tighter' : '') + (q !== (s.quality || 82) ? '  (quality lowered to ' + q + ')' : '') + (errors.length ? '  page errors: ' + errors.join(' | ') : '');
    console.log('ok   ' + s.name.padEnd(26) + ' ' + String(css.width).padStart(4) + '×' + String(css.height).padEnd(4) + ' ' + kb.toFixed(0).padStart(4) + ' KB' + note + warn);
    console.log('     <img src="assets/shots/' + s.name + '@2x.webp" width="' + css.width + '" height="' + css.height + '" alt="" loading="lazy" decoding="async">');
    return true;
  } finally { await ctx.close(); }
}

/* ---- run ---- */
fs.mkdirSync(OUT, { recursive: true });
let base = opt('--base'), srv = null;
if (base) { if (!base.endsWith('/')) base += '/'; } else ({ srv, base } = await serve());
const browser = await chromium.launch();
let failed = 0;
for (const s of todo) {
  try { await take(browser, base, s); }
  catch (e) { failed++; console.error('FAIL ' + s.name.padEnd(26) + ' ' + e.message); }
}
await browser.close();
if (srv) srv.close();
console.log((todo.length - failed) + ' of ' + todo.length + ' shots written to ' + path.relative(ROOT, OUT) + '/');
process.exit(failed ? 1 : 0);
