import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultEdit, constrainOutputSize, photoLimitedSize, outputSize, outputName, safeZipName, extensionFor, exampleName } from '../frame/js/output.js';

const edit = (o = {}) => ({ ...defaultEdit(), ...o });

test('cover keeps the old size', () => {
  assert.deepEqual(outputSize({ width: 3000, height: 2000 }, edit(), { width: 1600, height: 1000 }, 'photo'), { width: 3000, height: 1875 });
});
test('fit photo, rotated, zoom 2 uses the photo pixels', () => {
  assert.deepEqual(photoLimitedSize({ width: 2000, height: 3000 }, edit({ rotation: 90, zoom: 2, fitMode: 'contain' }), 0.625), { width: 1500, height: 2400 });
});
test('fit photo, zoom 1', () => {
  assert.deepEqual(photoLimitedSize({ width: 3000, height: 2000 }, edit({ fitMode: 'contain' }), 1.6), { width: 3200, height: 2000 });
});
test('social caps at 2048 and never upscales', () => {
  assert.deepEqual(outputSize({ width: 3000, height: 2000 }, edit(), { width: 1600, height: 1000 }, 'social'), { width: 2048, height: 1280 });
  assert.deepEqual(outputSize({ width: 1000, height: 625 }, edit(), { width: 1600, height: 1000 }, 'social'), { width: 1000, height: 625 });
});
test('pixel cap', () => {
  assert.deepEqual(constrainOutputSize(10000, 10000), { width: 5656, height: 5656 });
});
test('names', () => {
  const used = new Set();
  assert.equal(outputName('IMG_1.jpg', 0, 'original', used, 'jpg'), 'IMG_1_framed.jpg');
  assert.equal(outputName('IMG_1.jpg', 1, 'original', used, 'jpg'), 'IMG_1_framed_2.jpg');
  assert.equal(outputName('a.jpg', 6, 'sequence', new Set(), 'png'), 'framori_007.png');
  assert.equal(outputName('a:b?.jpg', 0, 'original', new Set(), 'jpg'), 'a_b__framed.jpg');
});
test('backslash is sanitized', () => {
  assert.equal(outputName('a\\b.jpg', 0, 'original', new Set(), 'jpg'), 'a_b_framed.jpg');
  assert.equal(safeZipName('a\\b'), 'a_b.zip');
});
test('zip name', () => {
  assert.equal(safeZipName('my:batch.zip'), 'my_batch.zip');
  assert.equal(safeZipName('  ... '), 'framori-export.zip');
});

test('extension and example name', () => {
  assert.equal(extensionFor('jpeg'), 'jpg');
  assert.equal(extensionFor('png'), 'png');
  assert.equal(exampleName('u-diplomas.jpg', 'original', 'jpeg'), 'u-diplomas_framed.jpg');
  assert.equal(exampleName('IMG_9.webp', 'sequence', 'png'), 'framori_001.png');
});
