#!/usr/bin/env node
// Preview a built site in headless Chrome at desktop and mobile widths, test what a visitor does,
// and save screenshots. No dependencies: Chrome is driven over its debugging pipe.
//   node tools/preview_check.mjs [--site docs] [--out screenshots] [--chrome /path/to/chrome] [--password "…"]
// A site with a password page is unlocked with --password (which tests the page), or passed without it.
// Exits 1 if a check fails. Screenshots are for a person (or Claude) to look at: a script cannot judge layout.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { resolve, join, extname, sep } from 'node:path';
import { tmpdir } from 'node:os';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : fallback; };
const root = resolve(import.meta.dirname, '..');
const site = resolve(opt('site', join(root, 'docs')));
const shots = resolve(opt('out', join(root, 'screenshots')));
const chrome = opt('chrome', process.env.CHROME) || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(existsSync);
if (!existsSync(join(site, 'index.html'))) { console.error(`No built site at ${site}. Run: python tools/build_site.py`); process.exit(1); }
if (!chrome) { console.error('Chrome was not found. Pass --chrome /path/to/chrome or set CHROME.'); process.exit(1); }
mkdirSync(shots, { recursive: true });

// ---- a static file server for the built site
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.json': 'application/json',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.wasm': 'application/wasm', '.ipynb': 'application/json' };
const server = createServer((req, res) => {
  let file = join(site, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(site)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}/`;

// ---- Chrome over --remote-debugging-pipe: JSON messages ending in a zero byte on file descriptors 3 and 4
const profile = mkdtempSync(join(tmpdir(), 'preview-check-'));
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
  '--disable-gpu', '--hide-scrollbars', '--no-sandbox', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let nextId = 0, buffer = '';
const waiting = new Map(), listeners = new Set();
browser.stdio[4].on('data', (chunk) => {
  buffer += chunk.toString('utf8');
  let end;
  while ((end = buffer.indexOf('\0')) >= 0) {
    const message = JSON.parse(buffer.slice(0, end));
    buffer = buffer.slice(end + 1);
    if (message.id && waiting.has(message.id)) { const { done, fail } = waiting.get(message.id); waiting.delete(message.id); message.error ? fail(new Error(message.error.message)) : done(message.result); }
    else listeners.forEach((listen) => listen(message));
  }
});
const send = (method, params = {}, sessionId) => new Promise((done, fail) => {
  const id = ++nextId;
  waiting.set(id, { done, fail });
  browser.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
});
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const failures = [], report = [];
async function withPage(view, run) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cdp = (method, params) => send(method, params, sessionId);
  const problems = [];
  const listen = (m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') problems.push('script error: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n')[0]);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push('console error: ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 200));
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && m.params.response.url.startsWith(base)) problems.push(`HTTP ${m.params.response.status}: ${m.params.response.url.slice(base.length)}`);
  };
  listeners.add(listen);
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: view.width, height: view.height, deviceScaleFactor: view.scale, mobile: !!view.mobile });
  if (view.mobile) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
  const page = {
    view,
    async evaluate(expression) {
      const r = await cdp('Runtime.evaluate', { expression: `(async () => { ${expression} })()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async waitFor(expression, what, ms = 8000) {
      const until = Date.now() + ms;
      while (Date.now() < until) { if (await page.evaluate(`return !!(${expression})`)) return true; await sleep(100); }
      throw new Error(`timed out waiting for ${what}`);
    },
    async open(path) {
      await cdp('Page.navigate', { url: base + path });
      await page.waitFor(`document.readyState === 'complete'`, `${path} to load`);
      if (await page.evaluate(`return !!document.getElementById('gate')`)) {
        const hidden = await page.evaluate(`return getComputedStyle(document.getElementById('app')).display === 'none' && document.activeElement.id === 'gate-pw'`);
        expect(view, 'password page covers the site and takes focus', hidden);
        const password = opt('password', '');
        if (password) {
          await page.evaluate(`const i = document.getElementById('gate-pw'); i.value = 'not-' + ${JSON.stringify(password)}; i.form.requestSubmit(); return true`);
          await page.waitFor(`document.querySelector('#gate .err').textContent`, 'a wrong password to be refused');
          await page.evaluate(`const i = document.getElementById('gate-pw'); i.value = ${JSON.stringify(password)}; i.form.requestSubmit(); return true`);
          await page.waitFor(`!document.getElementById('gate')`, 'the password to unlock the site');
          expect(view, 'a wrong password is refused and the right one unlocks', true);
        } else {
          // no password given: mark this browser as unlocked, the way the page itself does
          await page.evaluate(`const g = window.COURSE.gate; localStorage.setItem(g.key || 'course-unlocked-' + g.hash.slice(0, 8), '1'); return true`);
          await cdp('Page.navigate', { url: base + path });
        }
      }
      await page.waitFor(`document.readyState === 'complete' && document.querySelector('#app') && document.querySelector('#app').children.length`, `${path} to render`);
      await page.evaluate(`await document.fonts.ready; return true`);
      await sleep(250);
    },
    async shot(name) {
      await sleep(350); // transitions and smooth scrolling
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
      const file = join(shots, `${view.name}-${name}.png`);
      writeFileSync(file, Buffer.from(data, 'base64'));
      return file;
    },
    key: (key, code) => cdp('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code }).then(() => cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code })),
    problems,
  };
  try { await run(page); }
  catch (e) { failures.push(`[${view.name}] ${e.message}`); try { await page.shot('failure'); } catch (e2) { /* page is gone */ } }
  problems.forEach((p) => failures.push(`[${view.name}] ${p}`));
  listeners.delete(listen);
  await send('Target.closeTarget', { targetId });
}

// A check that is true passes; anything else is recorded with its detail.
function expect(view, name, ok, detail = '') {
  report.push({ view: view.name, check: name, ok: !!ok, detail: String(detail) });
  if (!ok) failures.push(`[${view.name}] ${name}${detail ? ': ' + detail : ''}`);
}
// Layout facts every page must satisfy: nothing wider than the window, every picture loaded.
const LAYOUT = `
  const wide = [...document.querySelectorAll('body *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1 && getComputedStyle(el).position !== 'fixed' && !el.closest('.tl-scroll, pre, table, .katex, svg, .sr, dialog:not([open]), .presentation-dialog, [hidden]'); }).slice(0, 3).map((el) => el.tagName.toLowerCase() + '.' + String(el.getAttribute('class') || ''));
  const broken = [...document.images].filter((i) => i.offsetParent && i.complete && !i.naturalWidth).map((i) => i.getAttribute('src'));
  return { overflow: document.documentElement.scrollWidth - innerWidth, wide, broken };`;
async function layout(page, name) {
  const r = await page.evaluate(LAYOUT);
  expect(page.view, `${name}: no sideways scrolling`, r.overflow <= 1 && !r.wide.length, r.overflow > 1 || r.wide.length ? `page is ${r.overflow}px too wide; ${r.wide.join(', ')}` : '');
  expect(page.view, `${name}: pictures load`, !r.broken.length, r.broken.join(', '));
}

const VIEWS = [
  { name: 'desktop', width: 1440, height: 900, scale: 1 },
  { name: 'mobile', width: 390, height: 844, scale: 2, mobile: true },
];

for (const view of VIEWS) {
  await withPage(view, async (page) => {
    // ---- course page
    await page.open('index.html');
    const info = await page.evaluate(`const c = window.COURSE; return { title: c.title, chapters: c.chapters.length, lessons: (c.features || {}).lessons !== false, h1: document.querySelector('h1').innerText,
      sections: document.querySelectorAll('main section.chapter').length, links: document.querySelectorAll('#menu-list a').length, lang: document.documentElement.lang, docTitle: document.title }`);
    expect(view, 'course page shows the course title', info.h1.includes(info.title), info.h1);
    expect(view, 'page has a title and a language', info.docTitle.includes(info.title) && !!info.lang, `${info.docTitle} / ${info.lang}`);
    expect(view, 'one section per chapter', info.sections === info.chapters, `${info.sections} of ${info.chapters}`);
    expect(view, 'menu lists every chapter', info.links >= info.chapters + 2, `${info.links} links`);
    await layout(page, 'hero');
    await page.shot('01-hero');

    // navigation: a drawer behind a button on small screens, always visible on wide ones
    const menu = await page.evaluate(`const t = document.querySelector('.menu-toggle'), p = document.querySelector('.menu-panel'); return { toggle: getComputedStyle(t).display !== 'none', panel: getComputedStyle(p).display !== 'none' }`);
    if (view.width < 1180) {
      expect(view, 'menu is a closed drawer with a button', menu.toggle && !menu.panel);
      await page.evaluate(`document.querySelector('.menu-toggle').click(); return true`);
      await page.waitFor(`getComputedStyle(document.querySelector('.menu-panel')).display !== 'none'`, 'the menu drawer to open');
      const drawer = await page.evaluate(`const r = document.querySelector('.menu-panel').getBoundingClientRect(); return { fits: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, expanded: document.querySelector('.menu-toggle').getAttribute('aria-expanded') }`);
      expect(view, 'menu drawer fits the screen and reports that it is open', drawer.fits && drawer.expanded === 'true', JSON.stringify(drawer));
      await page.shot('02-menu');
      await page.key('Escape', 27);
      await page.waitFor(`getComputedStyle(document.querySelector('.menu-panel')).display === 'none'`, 'Escape to close the menu');
    } else expect(view, 'menu is visible beside the content', menu.panel && !menu.toggle);

    // a menu link brings its chapter to the top and marks itself as current
    await page.evaluate(`document.querySelector('.menu-toggle').click(); [...document.querySelectorAll('#menu-list a.ch')][0].click(); return true`);
    await page.waitFor(`Math.abs(document.querySelector('main section.chapter').getBoundingClientRect().top) < 4`, 'the first chapter to scroll into place');
    await page.waitFor(`document.querySelector('#menu-list a.ch').getAttribute('aria-current') === 'true'`, 'the menu to mark the current chapter');
    expect(view, 'menu link opens its chapter and marks it current', true);
    for (const id of ['contents', 'map', 'timeline']) {
      if (!await page.evaluate(`return !!document.getElementById('${id}')`)) continue;
      await page.evaluate(`document.getElementById('${id}').scrollIntoView({ behavior: 'instant' }); return true`);
      await layout(page, id);
      await page.shot(`03-${id}`);
    }

    // chapter cards open; a presentation opens, steps with the arrow keys and closes with Escape
    await page.evaluate(`document.querySelector('main section.chapter').scrollIntoView({ behavior: 'instant' }); document.querySelectorAll('main section.chapter')[0].querySelectorAll('details.card').forEach((d) => { d.open = true; }); return true`);
    await sleep(300);
    const cards = await page.evaluate(`return document.querySelectorAll('main section.chapter')[0].querySelectorAll('details.card[open]').length`);
    expect(view, 'chapter cards open', cards > 0, `${cards} cards`);
    await layout(page, 'chapter');
    await page.shot('04-chapter');
    if (await page.evaluate(`return !!document.querySelector('.presentation-link')`)) {
      await page.evaluate(`document.querySelector('.presentation-link').click(); return true`);
      await page.waitFor(`document.querySelector('dialog.presentation-dialog[open]')`, 'the presentation to open');
      await sleep(400);
      const deck = await page.evaluate(`const d = document.querySelector('dialog[open]'); return { counter: d.querySelector('.presentation-header span').innerText, focus: document.activeElement.className, dots: d.querySelectorAll('.presentation-dots button').length,
        stage: (() => { const s = d.querySelector('.presentation-stage').firstElementChild.getBoundingClientRect(); return s.width > 100 && s.height > 100; })() }`);
      expect(view, 'presentation opens on slide 1 with focus on Close', deck.counter.startsWith('1 /') && deck.focus === 'presentation-close' && deck.stage, JSON.stringify(deck));
      await page.shot('05-presentation');
      if (deck.dots > 1) {
        await page.key('ArrowRight', 39);
        await page.waitFor(`document.querySelector('dialog[open] .presentation-header span').innerText.startsWith('2 /')`, 'the right arrow to show slide 2');
        expect(view, 'arrow keys change the slide', true);
        for (let k = 2; k < deck.dots; k++) { await page.key('ArrowRight', 39); await sleep(250); await layout(page, `slide ${k + 1}`); await page.shot(`05-presentation-${k + 1}`); }
      }
      await page.key('Escape', 27);
      await page.waitFor(`!document.querySelector('dialog.presentation-dialog[open]')`, 'Escape to close the presentation');
      expect(view, 'Escape closes the presentation', true);
    }

    // ---- lessons
    if (!info.lessons) return;
    await page.open('lessons.html');
    await page.waitFor(`document.querySelectorAll('.unit .chapters a').length`, 'the lesson catalogue');
    const list = await page.evaluate(`return { units: document.querySelectorAll('.unit').length, lessons: [...document.querySelectorAll('.unit .chapters a')].map((a) => a.getAttribute('href')) }`);
    expect(view, 'lesson catalogue lists units and lessons', list.units > 0 && list.lessons.length > 0, `${list.units} units, ${list.lessons.length} lessons`);
    await layout(page, 'lessons');
    await page.shot('06-lessons');
    await page.evaluate(`const i = document.querySelector('#lib-search'); i.value = document.querySelector('.unit .chapters b').innerText.split(' ')[0]; i.dispatchEvent(new Event('input')); return true`);
    await page.waitFor(`document.querySelectorAll('.hits li').length`, 'search results');
    expect(view, 'search finds a lesson by a word of its title', true);

    // every lesson renders: text, equations without errors, code that scrolls inside its own box
    let shown = 0;
    for (const href of list.lessons) {
      await page.evaluate(`location.hash = ${JSON.stringify(href)}; return true`);
      await page.waitFor(`document.querySelector('.md') && document.querySelector('.md').children.length && document.querySelector('.toc-side a.on') && document.querySelector('.toc-side a.on').getAttribute('href') === ${JSON.stringify(href)}`, `lesson ${href}`);
      await page.evaluate(`await Promise.all([...document.images].map((i) => i.complete || new Promise((done) => { i.loading = 'eager'; i.onload = i.onerror = done; }))); return true`);
      const doc = await page.evaluate(`const md = document.querySelector('.md'); return { h1: (md.querySelector('h1') || {}).innerText || '', maths: md.querySelectorAll('.katex').length, bad: md.querySelectorAll('.katex-error').length,
        raw: (md.innerText.match(/\\$\\$|\\\\(frac|begin|sum|int)\\b/g) || []).length, code: md.querySelectorAll('pre').length, codeFocus: [...md.querySelectorAll('pre')].every((p) => p.tabIndex === 0),
        current: document.querySelector('.toc-side a.on').getAttribute('aria-current'), measure: Math.round(md.getBoundingClientRect().width / parseFloat(getComputedStyle(md).fontSize)),
        focused: document.activeElement === md, pager: document.querySelectorAll('.pager a').length, title: document.title, details: md.querySelectorAll('details').length, exercises: md.querySelectorAll('.exercise').length }`);
      expect(view, `lesson ${href} renders with a heading and its own page title`, !!doc.h1 && doc.title.includes(info.title) && doc.title !== info.docTitle, `${doc.h1} / ${doc.title}`);
      expect(view, `lesson ${href}: equations typeset`, doc.bad === 0 && doc.raw === 0, `${doc.maths} equations, ${doc.bad} errors, ${doc.raw} left as source`);
      expect(view, `lesson ${href}: reader marks its place and takes focus`, doc.current === 'page' && doc.focused && doc.pager > 0 && doc.codeFocus, JSON.stringify(doc));
      expect(view, `lesson ${href}: line length is readable`, doc.measure <= 45, `${doc.measure} em wide`);
      await layout(page, `lesson ${href}`);
      if (shown++ < 3) {
        await page.shot(`07-lesson-${shown}`);
        // the part of the lesson with equations, code or an exercise, whichever comes first after the fold
        const moved = await page.evaluate(`const el = document.querySelector('.md .exercise, .md .katex-display, .md pre'); if (!el) return false; el.scrollIntoView({ behavior: 'instant', block: 'start' }); scrollBy(0, -70); document.querySelectorAll('.md details').forEach((d) => { d.open = true; }); return true`);
        if (moved) { await layout(page, `lesson ${href} (opened)`); await page.shot(`07-lesson-${shown}-detail`); }
      }
    }
    // next / previous follow the catalogue order
    await page.evaluate(`location.hash = ${JSON.stringify(list.lessons[0])}; return true`);
    await page.waitFor(`document.querySelector('.toc-side a.on') && document.querySelector('.toc-side a.on').getAttribute('href') === ${JSON.stringify(list.lessons[0])} && document.querySelector('.pager a[rel=next]')`, 'the first lesson');
    if (list.lessons.length > 1) {
      await page.evaluate(`document.querySelector('.pager a[rel=next]').click(); return true`);
      await page.waitFor(`location.hash === ${JSON.stringify(list.lessons[1])}`, 'Next to open the second lesson');
      expect(view, 'Next opens the following lesson of the catalogue', true);
    }
    if (await page.evaluate(`return !!document.querySelector('.lib-tabs a[href="#/notebooks"]')`)) {
      await page.evaluate(`location.hash = '#/notebooks'; return true`);
      await page.waitFor(`document.querySelectorAll('.chapters a[href^="#/notebook/"]').length`, 'the notebook list');
      await layout(page, 'notebooks');
      await page.shot('08-notebooks');
      if (existsSync(join(site, 'jupyter/lab/index.html'))) {
        await page.evaluate(`document.querySelector('.chapters a[href^="#/notebook/"]').click(); return true`);
        await page.waitFor(`document.querySelector('iframe.notebook-frame') && document.querySelector('iframe.notebook-frame').contentDocument && document.querySelector('iframe.notebook-frame').contentDocument.querySelector('.jp-Notebook, .jp-NotebookPanel')`, 'JupyterLite to open the notebook', 60000);
        expect(view, 'notebook opens in JupyterLite', true);
        await sleep(1500);
        await page.shot('09-notebook');
      }
    }
  });
}

browser.kill();
server.close();
try { rmSync(profile, { recursive: true, force: true }); } catch (e) { /* Chrome may still hold it for a moment */ }
writeFileSync(join(shots, 'report.json'), JSON.stringify({ site, failures, checks: report }, null, 2));
const passed = report.filter((r) => r.ok).length;
console.log(`${passed} of ${report.length} checks passed at ${VIEWS.map((v) => `${v.name} ${v.width}×${v.height}`).join(' and ')}`);
failures.forEach((f) => console.log('FAIL  ' + f));
console.log(`screenshots and report.json: ${shots}`);
process.exit(failures.length ? 1 : 0);
