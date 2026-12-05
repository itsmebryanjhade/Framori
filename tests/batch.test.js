import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBatchState } from '../frame/js/batch.js';

test('starts clean', () => {
  const b = createBatchState();
  assert.equal(b.isStale(), false);
  assert.equal(b.hasUnsaved(), false);
});

test('a change during prepare leaves the batch stale', () => {
  const b = createBatchState();
  b.markChanged();
  const t = b.beginPrepare();
  b.markChanged();
  b.markPrepared(t);
  assert.equal(b.isStale(), true);
});

test('prepared then saved', () => {
  const b = createBatchState();
  b.markChanged();
  b.markPrepared(b.beginPrepare());
  assert.equal(b.isStale(), false);
  assert.equal(b.hasUnsaved(), true);
  b.markSaved();
  assert.equal(b.hasUnsaved(), false);
});
