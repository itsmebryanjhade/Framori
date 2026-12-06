import { test } from 'node:test';
import assert from 'node:assert/strict';
import { follow, progressOf, holdAt, MAX_RATE, DONE } from '../assets/js/close-scene.js';

test('progressOf runs 0 to 1 between the two holds, and clamps outside them', () => {
  assert.equal(progressOf(1000, 2000, 4000), 0, 'not reached yet');
  assert.equal(progressOf(3000, 2000, 4000), 0.5);
  assert.equal(progressOf(5000, 2000, 4000), 1, 'scrolled past');
});

test('follow eases toward the scroll, both ways, and arrives', () => {
  let p = 0;
  for (let i = 0; i < 600; i++) p = follow(p, 0.4, 16);
  assert.ok(Math.abs(p - 0.4) < 0.001, `arrives, got ${p}`);
  for (let i = 0; i < 600; i++) p = follow(p, 0.1, 16);
  assert.ok(Math.abs(p - 0.1) < 0.001, `goes back, got ${p}`);
});

test('a fast flick never plays the scene faster than MAX_RATE', () => {
  assert.ok(follow(0, 1, 16) <= MAX_RATE * 0.016 + 1e-9);
  assert.ok(1 / MAX_RATE >= 2, 'the whole scene takes at least 2 seconds');
});

test('the page cannot leave the scene, either way, until the scene has caught up with that end', () => {
  // the scene plays from 2000 to 4000; the stage stays pinned for 500 more on each side
  const hold = (y, p) => holdAt(y, 2000, 4000, 500, p);
  assert.equal(hold(4300, 0.6), 4000, 'going down before it has finished: held at the end');
  assert.equal(hold(4300, 1), null, 'finished: free to go on');
  assert.equal(hold(4300, DONE), null, 'let go once the last beat has landed, not after the slow tail');
  assert.ok(DONE >= 0.97 && DONE < 1, 'the button arrives at 97% of the scene');
  assert.equal(hold(1700, 0.6), 2000, 'going up before it has played back: held at the start');
  assert.equal(hold(1700, 0), null, 'played back: free to go up');
  assert.equal(hold(1700, 1 - DONE), null);
  assert.equal(hold(3000, 0.2), null, 'inside the scene: scroll freely, both ways');
  assert.equal(hold(800, 0.6), null, 'far above the pinned stage (a link jumped there): not held');
  assert.equal(hold(6000, 0.6), null, 'far below it: not held');
});
