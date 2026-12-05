import { orientationOf, sortByLastUsed } from './frames.js';

const STORE = 'frames';

const request = (req) =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const done = (tx) =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });

// Resolves null (never rejects) when storage is unavailable, e.g. private mode or in-app browsers.
export function openFrameStore(idb = globalThis.indexedDB, dbName = 'framori') {
  return new Promise((resolve) => {
    if (!idb) return resolve(null);
    let req;
    try {
      req = idb.open(dbName, 1);
    } catch {
      return resolve(null);
    }
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(makeStore(req.result));
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
}

function makeStore(db) {
  const objects = (mode) => {
    const tx = db.transaction(STORE, mode);
    return { os: tx.objectStore(STORE), tx };
  };
  return {
    async list() {
      const { os } = objects('readonly');
      return sortByLastUsed(await request(os.getAll()));
    },
    async add(file, size) {
      const frame = {
        id: crypto.randomUUID(),
        name: file.name,
        blob: file,
        width: size.width,
        height: size.height,
        orientation: orientationOf(size.width, size.height),
        lastUsed: Date.now()
      };
      const { os, tx } = objects('readwrite');
      os.put(frame);
      await done(tx);
      return frame;
    },
    async touch(id) {
      const { os, tx } = objects('readwrite');
      const frame = await request(os.get(id));
      if (frame) os.put({ ...frame, lastUsed: Date.now() });
      await done(tx);
    },
    async remove(id) {
      const { os, tx } = objects('readwrite');
      os.delete(id);
      await done(tx);
    }
  };
}
