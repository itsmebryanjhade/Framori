import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoStep, statusText, framedShare } from '../assets/js/hero-demo.js';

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

test('the window tilts with the scroll only where supported and motion is allowed', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../style.css', import.meta.url), 'utf8');
  const start = css.indexOf('@supports (animation-timeline: scroll())');
  assert.ok(start >= 0, 'the tilt sits behind @supports');
  const block = css.slice(start, start + 1200);
  assert.match(block, /prefers-reduced-motion: no-preference/);
  assert.match(block, /animation-timeline: view\(\)/);
  // flat once the window's middle reaches the screen's middle
  assert.match(block, /animation-range: entry calc\(var\(--peek\) \+ 40px\) cover 50%/);
  assert.match(css, /@keyframes hero-tilt/);
  // the photo wall's drift sits behind the same gate
  assert.match(block, /hero-wall-drift/);
  const hero = css.slice(css.indexOf('\n.hero {'), css.indexOf('}', css.indexOf('\n.hero {')));
  assert.doesNotMatch(hero, /overflow: hidden/);
});
