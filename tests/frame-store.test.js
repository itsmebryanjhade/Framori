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

test('openFrameStore resolves null when the open request never settles', async () => {
  assert.equal(await openFrameStore({ open: () => ({}) }, 'x', 20), null);
});

test('openFrameStore resolves null when onsuccess throws', async () => {
  const req = { result: null };
  const idb = { open() { queueMicrotask(() => req.onsuccess?.()); return req; } };
  assert.equal(await openFrameStore(idb, 'x', 1000), null);
});

test('openFrameStore closes the db on versionchange', async () => {
  let closed = false;
  const db = { close() { closed = true; }, transaction() {} };
  const req = { result: db };
  const idb = { open() { queueMicrotask(() => req.onsuccess()); return req; } };
  assert.notEqual(await openFrameStore(idb, 'x', 1000), null);
  db.onversionchange();
  assert.equal(closed, true);
});
