import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoStep, statusText, framedShare, tiltProgress } from '../assets/js/hero-demo.js';

test('demoStep frames the next photo', () => {
  assert.deepEqual(demoStep({ framed: 0, phase: 'framing' }, 12), { framed: 1, phase: 'framing' });
});

test('demoStep holds once the last photo is framed', () => {
  assert.deepEqual(demoStep({ framed: 11, phase: 'framing' }, 12), { framed: 12, phase: 'hold' });
});

test('demoStep starts over after the hold', () => {
  assert.deepEqual(demoStep({ framed: 12, phase: 'hold' }, 12), { framed: 0, phase: 'framing' });
});

test('statusText counts while framing', () => {
  assert.equal(statusText(9, 12), 'Framed 9 of 12');
});

test('statusText says ready when all are framed', () => {
  assert.equal(statusText(12, 12), 'Ready · 12 of 12');
});

test('framedShare fills the phone progress line', () => {
  assert.equal(framedShare(2, 4), 0.5);
  assert.equal(framedShare(4, 4), 1);
  assert.equal(framedShare(0, 0), 0, 'no tiles: empty, not NaN');
});

test('tiltProgress is 0 while the window only peeks and 1 once its middle reaches the middle of the screen', () => {
  // the window's layout top 700, 500 tall, an 800px screen, a 76px peek: tilted until it is 116px in
  assert.equal(tiltProgress(0, 700, 500, 800, 76), 0, 'the page as it loads');
  assert.equal(tiltProgress(16, 700, 500, 800, 76), 0, 'starts where the window is peek + 40px into the screen');
  assert.equal(tiltProgress(550, 700, 500, 800, 76), 1, 'flat when its middle is at the middle of the screen');
  assert.equal(tiltProgress(283, 700, 500, 800, 76), 0.5);
  assert.equal(tiltProgress(5000, 700, 500, 800, 76), 1, 'scrolled past: stays flat');
  assert.equal(tiltProgress(0, 0, 0, 800, 900), 1, 'a range that does not run forward is flat, never NaN');
});

test('the window tilts from one scroll read on every engine: no CSS scroll timeline on the moving window', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../style.css', import.meta.url), 'utf8');
  // WebKit counts a view timeline subject's own transform (bugs.webkit.org 285990), and Safari before 26 has no
  // scroll timelines at all: the window is placed straight from --tilt-p, which hero-demo.js writes
  assert.doesNotMatch(css, /@keyframes hero-tilt/);
  const at = css.search(/\n\.demo-shell \{/);
  const shell = css.slice(at, css.indexOf('}', at));
  assert.match(shell, /--tilt-p: 1;/, 'flat by default: no script and reduced motion see it flat');
  assert.match(shell, /transform: translateY\(calc\(40px \* \(1 - var\(--tilt-p\)\)\)\) rotateX\(calc\(var\(--tilt\) \* \(1 - var\(--tilt-p\)\)\)\) scale\(calc\(0\.86 \+ 0\.14 \* var\(--tilt-p\)\)\);/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*(\/\*[\s\S]*?\*\/\s*)?html\.m-enter \.demo-shell \{\s*--tilt-p: 0;/, 'with the script on, it starts tilted, as the page loads, so nothing jumps');
  assert.doesNotMatch(css, /\.demo-shell \{[^}]*animation-timeline/);
  // the photo wall's drift stays a CSS scroll timeline behind its gate
  const start = css.indexOf('@supports (animation-timeline: scroll())');
  const block = css.slice(start, start + 800);
  assert.match(block, /prefers-reduced-motion: no-preference/);
  assert.match(block, /hero-wall-drift/);
  const heroAt = css.search(/\n\.hero \{/);
  const hero = css.slice(heroAt, css.indexOf('}', heroAt));
  assert.doesNotMatch(hero, /overflow: hidden/);
  const js = await readFile(new URL('../assets/js/hero-demo.js', import.meta.url), 'utf8');
  assert.match(js, /addEventListener\('scroll', [^,]+, \{ passive: true \}\)/);
  assert.match(js, /setProperty\('--tilt-p'/);
});
