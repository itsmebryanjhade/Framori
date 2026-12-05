export function createBatchState() {
  let version = 0;
  let prepared = 0;
  let unsaved = false;

  return {
    markChanged() { version++; unsaved = true; },
    beginPrepare: () => version,
    markPrepared(token) { if (token === version) prepared = version; },
    isStale: () => prepared !== version,
    markSaved() { unsaved = false; },
    hasUnsaved: () => unsaved,
  };
}
