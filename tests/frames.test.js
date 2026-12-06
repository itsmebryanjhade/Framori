import test from 'node:test';
import assert from 'node:assert/strict';
import {
  orientationOf, shapeLabel, sortByLastUsed, frameIdFor, selectionReady, missingOrientations, framesNextHint
} from '../frame/js/frames.js';

test('shapeLabel names common ratios', () => {
  assert.equal(shapeLabel(1080, 1080), 'Square');
  assert.equal(shapeLabel(1080, 1350), '4:5');
  assert.equal(shapeLabel(1350, 1080), '5:4');
  assert.equal(shapeLabel(1920, 1080), '16:9');
  assert.equal(shapeLabel(1080, 1920), '9:16');
  assert.equal(shapeLabel(1600, 1000), 'Landscape');
  assert.equal(shapeLabel(1000, 1600), 'Portrait');
});

test('orientationOf treats square as landscape', () => {
  assert.equal(orientationOf(1000, 1000), 'landscape');
  assert.equal(orientationOf(1000, 1200), 'portrait');
});

test('frameIdFor picks the frame for an orientation', () => {
  assert.equal(frameIdFor({ mode: 'all', allId: 'a' }, 'portrait'), 'a');
  assert.equal(frameIdFor({ mode: 'split', portraitId: null, landscapeId: 'l' }, 'portrait'), null);
  assert.equal(frameIdFor({ mode: 'split', portraitId: 'p', landscapeId: 'l' }, 'landscape'), 'l');
});

test('selectionReady', () => {
  assert.equal(selectionReady({ mode: 'all', allId: null }), false);
  assert.equal(selectionReady({ mode: 'all', allId: 'a' }), true);
  assert.equal(selectionReady({ mode: 'split', portraitId: 'p', landscapeId: null }), true);
  assert.equal(selectionReady({ mode: 'split', portraitId: null, landscapeId: null }), false);
});

test('missingOrientations', () => {
  const both = ['portrait', 'landscape'];
  assert.deepEqual(missingOrientations({ mode: 'split', portraitId: 'p', landscapeId: null }, both), ['landscape']);
  assert.deepEqual(missingOrientations({ mode: 'all', allId: 'a' }, both), []);
});

test('sortByLastUsed is newest first and does not mutate', () => {
  const input = [{ lastUsed: 1 }, { lastUsed: 3 }];
  assert.deepEqual(sortByLastUsed(input).map((f) => f.lastUsed), [3, 1]);
  assert.deepEqual(input.map((f) => f.lastUsed), [1, 3]);
});

test('next hint says why Next is off', () => {
  assert.equal(framesNextHint(0, { mode: 'all', allId: null }), 'Pick a frame first');
  assert.equal(framesNextHint(2, { mode: 'all', allId: null }), 'Pick a frame');
  assert.equal(framesNextHint(2, { mode: 'all', allId: 'a' }), '');
  assert.equal(framesNextHint(1, { mode: 'split', portraitId: null, landscapeId: 'b' }), '');
  assert.equal(framesNextHint(1, { mode: 'split', portraitId: null, landscapeId: null }), 'Pick a frame');
});
