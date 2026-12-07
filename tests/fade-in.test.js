import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fadeIn } from '../assets/js/fade-in.js';

// a stand-in <img>: complete or not, and what it was asked to animate
const image = (complete) => {
  const img = { complete, listeners: {}, animations: [], style: { opacity: '' } };
  img.addEventListener = (type, fn) => { img.listeners[type] = fn; };
  img.animate = (keyframes, options) => { img.animations.push({ keyframes, options }); };
  return img;
};

test('a photo still on its way fades in when it arrives, from 0 to whatever opacity the page gives it', () => {
  const late = image(false);
  fadeIn([late], false);
  assert.equal(late.animations.length, 0, 'nothing runs before it arrives');
  assert.equal(late.style.opacity, '0', 'hidden until it arrives: a slow image can be drawn a frame before its load event runs');
  late.listeners.load();
  assert.equal(late.style.opacity, '', 'its own opacity back, in the same task the fade starts');
  assert.deepEqual(late.animations[0].keyframes, [{ opacity: 0, offset: 0 }], 'no end keyframe: it ends on its own opacity, so a scroll-driven one is kept');
  assert.ok(late.animations[0].options.duration <= 500);
});

test('a photo that fails to load is shown again, not left hidden', () => {
  const broken = image(false);
  fadeIn([broken], false);
  broken.listeners.error();
  assert.equal(broken.style.opacity, '');
});

test('a photo already on screen, and every photo under reduced motion, is left alone', () => {
  const ready = image(true);
  fadeIn([ready], false);
  assert.deepEqual(ready.listeners, {});
  const late = image(false);
  fadeIn([late], true);
  assert.deepEqual(late.listeners, {});
});

test('the landing page loads the fade for every image', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<script type="module" src="assets\/js\/fade-in\.js"><\/script>/);
  const js = await readFile(new URL('../assets/js/fade-in.js', import.meta.url), 'utf8');
  assert.match(js, /fadeIn\(document\.querySelectorAll\('img'\)/);
});
