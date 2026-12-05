import test from 'node:test';
import assert from 'node:assert/strict';
import { openFrameStore } from '../frame/js/frame-store.js';

test('openFrameStore resolves null without IndexedDB', async () => {
  assert.equal(await openFrameStore(undefined), null);
});

test('openFrameStore resolves null when open throws', async () => {
  assert.equal(await openFrameStore({ open() { throw new Error('denied'); } }), null);
});

test('openFrameStore resolves null when the open request errors', async () => {
  const req = {};
  const idb = { open() { queueMicrotask(() => req.onerror?.()); return req; } };
  assert.equal(await openFrameStore(idb), null);
});
