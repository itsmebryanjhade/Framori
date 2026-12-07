import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const boot = html.match(/<script id="splash-boot">([\s\S]*?)<\/script>/)?.[1] ?? 'throw new Error("no #splash-boot")';
const flush = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); };
let refreshed = 0;
globalThis.__splashRefresh = () => { refreshed += 1; };

// runs the inline boot script against a stand-in page: a clock, the storage, the hero, the splash
function load({ seen = null, reduced = false, webdriver = false, ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1', storageThrows = false, start = 0 } = {}) {
  let now = start;
  const timers = [];
  const classes = new Set();
  const listeners = {};
  const hero = { attrs: { 'data-enter': '' }, setAttribute(n, v) { this.attrs[n] = v; } };
  const splash = { removed: false, remove() { this.removed = true; } };
  let fontsReady;
  const document = {
    documentElement: { classList: { add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)), contains: (c) => classes.has(c) } },
    readyState: 'loading',
    fonts: { ready: new Promise((r) => { fontsReady = r; }) },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    querySelector(sel) {
      if (sel === '.splash') return splash.removed ? null : splash;
      if (sel.startsWith('.hero')) return !sel.includes('"off"') || hero.attrs['data-enter'] === 'off' ? hero : null;
      return null;
    },
  };
  const store = new Map(seen ? [['framori:splash', seen]] : []);
  const localStorage = {
    getItem(k) { if (storageThrows) throw new Error('blocked'); return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { if (storageThrows) throw new Error('blocked'); store.set(k, v); },
  };
  const context = {
    document, localStorage, Promise, console,
    matchMedia: (q) => ({ matches: reduced && /reduce/.test(q) }),
    navigator: { userAgent: ua, webdriver },
    performance: { now: () => now },
    setTimeout: (fn, ms = 0) => { timers.push({ at: now + ms, fn }); return timers.length; },
  };
  // import() in a vm needs an experimental flag: the one import is swapped for a stand-in motion.js (its real path is pinned below)
  context.importMotion = () => Promise.resolve({ refresh: globalThis.__splashRefresh });
  vm.runInNewContext(boot.replace("import('./assets/motion/motion.js')", 'importMotion()'), context);
  return {
    classes, store, hero, splash,
    fontsReady: () => fontsReady(),
    async fire(type, state, event) { if (state) document.readyState = state; (listeners[type] || []).forEach((fn) => fn(event)); await flush(); },
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        timers.sort((a, b) => a.at - b.at);
        if (!timers.length || timers[0].at > end) break;
        const t = timers.shift();
        now = t.at;
        t.fn();
        await flush();
      }
      now = end;
      await flush();
    },
  };
}

test('every load splashes, a refresh and a return visit too, and nothing is stored', () => {
  for (const opts of [{}, { seen: '1' }, { storageThrows: true }]) {
    const page = load(opts);
    assert.ok(page.classes.has('m-enter'));
    assert.ok(page.classes.has('m-splash'), JSON.stringify(opts));
  }
  assert.equal(load().store.size, 0, 'no flag kept in the browser');
  assert.doesNotMatch(boot, /localStorage/);
});

test('reduced motion skips the splash', async () => {
  const cases = {
    reduced: { reduced: true },
  };
  for (const [name, opts] of Object.entries(cases)) {
    const page = load(opts);
    assert.ok(page.classes.has('m-enter'), `${name}: the entrance is still armed`);
    assert.ok(!page.classes.has('m-splash'), `${name}: no splash`);
    await page.advance(699);
    assert.ok(!page.classes.has('m-enter-done'), `${name}: the safety mark is not early`);
    await page.advance(1);
    assert.ok(page.classes.has('m-enter-done'), `${name}: the safety mark counts from the boot, as before`);
  }
});

test('a checker, a crawler and a person get the same page: nothing tests for automation', () => {
  // the taste gate fails a page that behaves differently for its checker (checker-gaming), and it is right to
  assert.doesNotMatch(boot, /webdriver|HeadlessChrome|Lighthouse|\bbot\b|crawl/i);
  assert.ok(load({ webdriver: true, ua: 'Mozilla/5.0 HeadlessChrome/130.0' }).classes.has('m-splash'));
});

test('the hero waits behind the splash, then enters once it lifts', async () => {
  refreshed = 0;
  const page = load();
  await page.fire('readystatechange', 'interactive');
  assert.equal(page.hero.attrs['data-enter'], 'off', 'motion.js finds no hero to enter while the splash is up');
  await page.fire('DOMContentLoaded', 'interactive');
  page.fontsReady();
  await page.advance(649);
  assert.ok(!page.classes.has('m-splash-out'), 'the mark plays for 650ms');
  await page.advance(1);
  assert.ok(page.classes.has('m-splash-out'), 'ready and played: the fade starts');
  await page.advance(250);
  assert.ok(!page.classes.has('m-splash') && !page.classes.has('m-splash-out'));
  assert.ok(page.splash.removed);
  assert.equal(page.hero.attrs['data-enter'], '', 'the hero is given back to motion.js');
  assert.equal(refreshed, 1, 'motion.js is asked to enter it');
  await page.advance(699);
  assert.ok(!page.classes.has('m-enter-done'));
  await page.advance(1);
  assert.ok(page.classes.has('m-enter-done'), 'the safety mark counts from the lift');
});

test('the splash lifts by 2.5 s even if the page never finishes loading', async () => {
  refreshed = 0;
  const page = load();
  await page.advance(2499);
  assert.ok(!page.classes.has('m-splash-out'));
  await page.advance(1);
  assert.ok(page.classes.has('m-splash-out'));
  await page.advance(250);
  assert.ok(!page.classes.has('m-splash'));
  assert.ok(page.splash.removed);
  assert.equal(refreshed, 0, 'motion.js has not run yet: it enters the hero itself when it arrives');
  await page.fire('readystatechange', 'interactive');
  assert.equal(page.hero.attrs['data-enter'], '', 'a late parse does not hold the hero back again');
});

test('motion.js run before DOMContentLoaded (a later module still loading): the hero is still entered at the lift', async () => {
  // motion.js found the hero switched off and has nothing left to call enter(): the boot asks it once its script has run
  refreshed = 0;
  const page = load();
  await page.fire('readystatechange', 'interactive');
  await page.fire('load', null, { target: { matches: (sel) => /motion\/motion\.js/.test(sel) } });
  await page.advance(2750);
  assert.ok(!page.classes.has('m-splash'));
  assert.equal(refreshed, 1);
});

test('a load whose page arrives too late to play the mark gets no splash', () => {
  // the boot runs only once the head CSS is in: past 1.5 s the 2.5 s cap would cut the mark off part way
  const late = load({ start: 1600 });
  assert.ok(!late.classes.has('m-splash'));
  assert.ok(late.classes.has('m-enter'));
  assert.ok(load({ start: 1400 }).classes.has('m-splash'));
});

test('the splash shows only under its class, in the logo colours, and never takes pointer events while fading', () => {
  const css = html.match(/<style id="splash-style">([\s\S]*?)<\/style>/)?.[1] ?? '';
  assert.match(css, /\.splash \{[^}]*display: none/, 'hidden by default: no script, no splash');
  assert.match(css, /html\.m-splash \.splash \{[^}]*display: grid/);
  assert.match(css, /html\.m-splash-out \.splash \{[^}]*opacity: 0;[^}]*pointer-events: none/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /#f7f3ed/i, 'the canvas ground');
  assert.doesNotMatch(css, /linear-gradient\([^)]*(f76f52|7c5cff)[^)]*(f76f52|7c5cff)/i, 'no coral to violet gradient');
  assert.match(html, /<body[^>]*>\s*<div class="splash" aria-hidden="true">/, 'the first thing in the body, hidden from screen readers');
});

test('under the fading splash the hero waits as motion.css would hold it, so the handover shows no jump', () => {
  // with data-enter="off" motion.css lets go of the hero: the splash holds it the same way (words hidden, the window at .98)
  const css = html.match(/<style id="splash-style">([\s\S]*?)<\/style>/)?.[1] ?? '';
  assert.match(css, /html\.m-splash \.hero\[data-enter="off"\] \.hero-copy \{ opacity: 0; \}/);
  assert.match(css, /html\.m-splash \.hero\[data-enter="off"\] \.hero-stage \{ scale: \.98; \}/);
  const motionCss = html.indexOf('assets/motion/motion.css');
  assert.ok(motionCss > 0);
  assert.match(html, /<div class="hero-copy">[\s\S]*?<h1/, 'the words the splash holds are the hero copy, h1 included');
  assert.match(html, /<div class="hero-stage" data-hero-demo data-enter-media/, 'the picture it holds is the one motion.css settles');
});

test('the kit motion.js is untouched: the splash talks to it through refresh()', async () => {
  const motion = await readFile(new URL('../assets/motion/motion.js', import.meta.url), 'utf8');
  assert.doesNotMatch(motion, /splash/);
  assert.match(boot, /import\('\.\/assets\/motion\/motion\.js'\)/);
});
