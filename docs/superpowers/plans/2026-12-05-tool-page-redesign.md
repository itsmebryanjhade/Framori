# Framori Tool Page Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the framing tool off the landing page onto `/frame/`: a phone-first, three-step guided flow (Frames → Photos → Review & save) with frames remembered on the device and a finish that puts photos in the gallery or Messenger.

**Architecture:** Two static pages. `index.html` stays the landing page and loads no tool code. `frame/index.html` loads ES modules from `frame/js/`. The modules are split into pure logic (output math, frame rules, platform rules, steps, batch state) that is unit-tested in Node, and browser-only modules (canvas rendering, IndexedDB, export) that are checked with small self-check pages. `frame/js/app.js` wires the screens.

**Tech Stack:** Plain HTML/CSS/JavaScript (ES modules), Canvas, IndexedDB, Web Share API, JSZip 3.10.1 from cdnjs (tool page only). Tests use Node's built-in `node:test`, with no npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-05-tool-page-redesign-design.md`

**Before Task 1:** `main` has uncommitted work: the six critique fixes in `index.html`, `script.js` and `style.css`, plus the spec. With the user's OK, commit it on `main` first, then create the branch `feat/tool-page` for this plan. The fixes in `photoLimitedSize`, `.editor-header > div`, `--coral-dark`, `.photo-editor[open]` and the mobile `.photo-card-footer` must survive the move into the new files.

## Global Constraints

- Static files only. They must work on GitHub Pages (`.github/workflows/pages.yml`) and Vercel (`vercel.json`, `outputDirectory: dist`). `/frame/` is served as `frame/index.html`.
- No framework, build step or npm dependency. JSZip 3.10.1 from cdnjs is the only library, loaded only on `frame/index.html`.
- Nothing leaves the device except through the user's own share or download action. No analytics, uploads or accounts.
- Limits: 100 photos, 50 MB per photo, 25 MB per frame, output capped at 8192 px per side and 32,000,000 px total.
- Default output size: **2048 px long edge** (`resolution: 'social'`). Alternatives: `'photo'` (best from photo) and `'frame'` (frame dimensions).
- Photos accepted: JPG, PNG, WebP. Frames: PNG with a transparent area (alpha < 250 somewhere).
- Colors: keep `--coral-dark: #b9432b` for buttons and small coral text. Primary controls are at least 44 px tall on phones, and text contrast is at least 4.5:1.
- `npm run check` and `npm test` must both pass at the end of every task.
- ES modules mean the tool page needs a local server (`python -m http.server 8765`, already in `.claude/launch.json`). Opening the file directly from disk won't work. Update the README to say so (Task 10).

## Review Focus

1. **Editing after Prepare**: changing a crop, setting or frame after "Prepare" must bring back the Prepare button, never share old renders. Covered by the `batch` tests in Task 4.
2. **User cancels the share sheet**: this is not an error. The prepared photos and the done screen stay, and nothing is lost. Other share errors fall back to downloads. Covered by the `runShare` tests in Task 3.
3. **Saved frames unavailable** (private mode, in-app browser, quota): the tool still works for the session and says frames couldn't be saved. Covered by the `openFrameStore` test in Task 6.
4. **A photo that won't decode** (corrupt file, HEIC on Android): it's skipped with its name in the status, and the rest of the batch loads. Covered by the self-check in Task 5.
5. **Phone Back button while the crop editor is open**: closes the editor (discarding unapplied changes) and stays on Review. Covered by the stepper test in Task 4.

---

## File Structure

| File | Responsibility |
|------|----------------|
| `package.json` | Add `"type": "module"` and `"test": "node --test tests/"`. |
| `frame/js/output.js` | Pure: edit defaults, crop clamp, output size math, filenames, ZIP name, limits. |
| `frame/js/frames.js` | Pure: orientation, shape label, sorting saved frames, frame selection rules. |
| `frame/js/platform.js` | Pure (dependencies injected): device detection, finish actions and labels, `runShare`. |
| `frame/js/steps.js` | Step navigation on top of `history` (injected), including the editor overlay. |
| `frame/js/batch.js` | Pure: changed / prepared / saved state for the batch. |
| `frame/js/render.js` | Browser: decode photos and frames, previews, transparency check, `drawComposite`, `renderOutput`. |
| `frame/js/frame-store.js` | Browser: IndexedDB store of saved frames. |
| `frame/js/export.js` | Browser: `prepareBatch`, `downloadEach`, `downloadZip`. |
| `frame/js/app.js` | Browser: DOM wiring for all screens, dialogs and the banner. |
| `frame/index.html` | Tool page markup. |
| `frame/frame.css` | Tool-only styles (moved out of `style.css`, then reworked). |
| `tests/*.test.js` | Node unit tests for the pure modules. |
| `tests/browser/*.check.html` | Self-check pages for browser modules. Dev-only, not copied to `dist/`. |
| `index.html`, `style.css` | Landing page only. The workspace, editor dialog and tool scripts are removed. |
| `script.js` | Deleted in Task 10 once everything is ported. |
| `scripts/verify.mjs`, `scripts/build.mjs`, `.github/workflows/pages.yml`, `README.md`, `PRIVACY.md` | Updated for two pages and tests. |

Shared types used across tasks:

```js
// Edit: per-photo crop state (unchanged from today)
{ zoom: number /*1..3*/, offsetX: number, offsetY: number, rotation: 0|90|180|270, fitMode: 'cover'|'contain' }
// Size
{ width: number, height: number }
// Selection: which saved frame(s) apply
{ mode: 'all', allId: string|null } | { mode: 'split', portraitId: string|null, landscapeId: string|null }
// SavedFrame (IndexedDB record)
{ id: string, name: string, blob: Blob, width: number, height: number, orientation: 'portrait'|'landscape', lastUsed: number }
// PhotoItem (in memory)
{ id: number, file: File, width: number, height: number, orientation: 'portrait'|'landscape', preview: ImageBitmap, edit: Edit, selected: boolean }
// Action
'save-photos' | 'download-each' | 'zip' | 'send'
```

---

### Task 1: Test setup and output math

**Files:**
- Modify: `package.json`, `.github/workflows/pages.yml` (add an `npm test` step after "Verify the release")
- Create: `frame/js/output.js`, `tests/output.test.js`

**Interfaces:**
- Produces (all exported from `frame/js/output.js`):
  - `MAX_PHOTOS = 100`, `MAX_PHOTO_BYTES = 52_428_800`, `MAX_FRAME_BYTES = 26_214_400`, `SOCIAL_LONG_EDGE = 2048`
  - `defaultEdit(): Edit`
  - `rotatedSize(size: Size, rotation: number): Size`
  - `clampEdit(photo: Size, edit: Edit, targetWidth: number, targetHeight: number): { scale: number }`: same math as `clampEdit` in today's `script.js`, and it mutates `edit.offsetX/offsetY`.
  - `constrainOutputSize(width: number, height: number): Size`
  - `photoLimitedSize(photo: Size, edit: Edit, frameRatio: number): Size`: port the fixed version from `script.js` (`Math.max` for contain, `Math.min` for cover).
  - `outputSize(photo: Size, edit: Edit, frame: Size, resolution: 'social'|'photo'|'frame'): Size`: same rules as `outputSizeForItem` today.
  - `outputName(originalName: string, index: number, pattern: 'original'|'sequence', usedNames: Set<string>, extension: 'jpg'|'png'): string`
  - `safeZipName(value: string): string`

- [ ] **Step 1: Add `"type": "module"` and `"test": "node --test tests/"` to `package.json`, then write `tests/output.test.js`**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultEdit, constrainOutputSize, photoLimitedSize, outputSize, outputName, safeZipName } from '../frame/js/output.js';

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
test('zip name', () => {
  assert.equal(safeZipName('my:batch.zip'), 'my_batch.zip');
  assert.equal(safeZipName('  ... '), 'framori-export.zip');
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL, cannot find `../frame/js/output.js`.
- [ ] **Step 3: Implement `frame/js/output.js`** by porting `rotatedDimensions`, `clampEdit`, `constrainOutputSize`, `photoLimitedSize`, `outputSizeForItem`, `outputNameForItem` and `safeZipName` from `script.js`, with the parameters above in place of the globals and DOM reads.
- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: all tests pass, and the check still passes (`script.js` is untouched).
- [ ] **Step 5: Commit**: `git add package.json .github/workflows/pages.yml frame/js/output.js tests/output.test.js` then `git commit -m "feat(frame): output math module with tests"`

### Task 2: Frame rules

**Files:** Create `frame/js/frames.js`, `tests/frames.test.js`

**Interfaces:**
- Produces:
  - `orientationOf(width: number, height: number): 'landscape'|'portrait'` (`width >= height` is landscape)
  - `shapeLabel(width: number, height: number): string`: within ±0.02 of the ratio, `1`→`'Square'`, `0.8`→`'4:5'`, `1.25`→`'5:4'`, `16/9`→`'16:9'`, `9/16`→`'9:16'`; otherwise `'Landscape'` or `'Portrait'`
  - `sortByLastUsed(frames: SavedFrame[]): SavedFrame[]` (new array, newest first)
  - `frameIdFor(selection: Selection, orientation): string|null`
  - `selectionReady(selection: Selection): boolean` (`all` needs `allId`; `split` needs at least one id)
  - `missingOrientations(selection: Selection, orientations: Iterable<'portrait'|'landscape'>): ('portrait'|'landscape')[]`

- [ ] **Step 1: Write `tests/frames.test.js`** covering:
  - `shapeLabel(1080,1080)==='Square'`, `shapeLabel(1080,1350)==='4:5'`, `shapeLabel(1600,1000)==='Landscape'`
  - `orientationOf(1000,1000)==='landscape'`
  - `frameIdFor({mode:'all',allId:'a'},'portrait')==='a'`
  - `frameIdFor({mode:'split',portraitId:null,landscapeId:'l'},'portrait')===null`
  - `selectionReady({mode:'all',allId:null})===false`, `selectionReady({mode:'split',portraitId:'p',landscapeId:null})===true`
  - `missingOrientations({mode:'split',portraitId:'p',landscapeId:null}, ['portrait','landscape'])` deep-equals `['landscape']`, and for `{mode:'all',allId:'a'}` equals `[]`
  - `sortByLastUsed` orders `[{lastUsed:1},{lastUsed:3}]` as 3, 1 and does not mutate its input
- [ ] **Step 2: Run `npm test`.** Expected: FAIL, module missing.
- [ ] **Step 3: Implement `frame/js/frames.js`.**
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "feat(frame): frame selection rules"` (add the two files)

### Task 3: Platform rules and sharing

**Files:** Create `frame/js/platform.js`, `tests/platform.test.js`

**Interfaces:**
- Produces:
  - `detectPlatform({ userAgent: string, maxTouchPoints: number }): { os: 'ios'|'android'|'other', touch: boolean, inApp: boolean }`
    - iOS: `/iPhone|iPad|iPod/`, or `/Macintosh/` with `maxTouchPoints > 1` (iPadOS)
    - `inApp`: `/FBAN|FBAV|FB_IAB|Messenger|Instagram/i`
  - `finishOptions({ os, canShareFiles: boolean }): { primary: Action, secondary: Action|null }`:

    | os | canShareFiles | primary | secondary |
    |----|---------------|---------|-----------|
    | ios | true | `save-photos` | `send` |
    | ios | false | `zip` | `download-each` |
    | android | true | `download-each` | `send` |
    | android | false | `download-each` | `zip` |
    | other | any | `zip` | `download-each` |
  - `actionLabel(action: Action, count: number, os): string`. Exact copy: `save-photos`→`Save ${count} to Photos`; `download-each`→ on android `Save ${count} to phone`, otherwise `Download ${count} photos`; `zip`→`Download ZIP`; `send`→`Send`.
  - `runShare(nav: { share: Function }, files: File[], title: string): Promise<'shared'|'cancelled'|'failed'>`. An `AbortError` means `'cancelled'`; any other rejection means `'failed'`.

- [ ] **Step 1: Write `tests/platform.test.js`**:
  - every row of the table above
  - `detectPlatform` for these user agents:
    - an iPhone Safari UA → `{os:'ios',touch:true,inApp:false}`
    - a Mac UA with `maxTouchPoints: 5` → `os:'ios'`
    - an Android Chrome UA → `os:'android'`
    - an Android UA containing `FB_IAB/FB4A;FBAV/450.0` → `inApp:true`
    - a Windows Chrome UA with `maxTouchPoints: 0` → `{os:'other',touch:false}`
  - `actionLabel('download-each', 24, 'android') === 'Save 24 to phone'` and `actionLabel('save-photos', 3, 'ios') === 'Save 3 to Photos'`
  - `runShare` with a fake `nav.share` that resolves → `'shared'`; that rejects `Object.assign(new Error('x'),{name:'AbortError'})` → `'cancelled'`; that rejects a `TypeError` → `'failed'`. The fake receives `{ files, title }`.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `frame/js/platform.js`.**
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "feat(frame): platform detection and finish actions"`

### Task 4: Step navigation and batch state

**Files:** Create `frame/js/steps.js`, `frame/js/batch.js`, `tests/steps.test.js`, `tests/batch.test.js`

**Interfaces:**
- Produces:
  - `STEPS = ['frames', 'photos', 'review', 'done']`
  - `createStepper({ history, target, onStep, onOverlayClose }): { start(step), go(step), current(): string, openOverlay(), closeOverlay(), destroy() }`
    - `start` calls `history.replaceState({ step }, '')` then `onStep(step)`
    - `go` calls `pushState({ step })` then `onStep(step)`
    - `openOverlay` calls `pushState({ step: current, overlay: true })`
    - `closeOverlay` calls `history.back()` only if an overlay entry is on top
    - on `popstate` from `target`: if an overlay was open, call `onOverlayClose()` and stay on the step; otherwise call `onStep(event.state.step)`
  - `createBatchState(): { markChanged(), beginPrepare(): number, markPrepared(token: number), isStale(): boolean, markSaved(), hasUnsaved(): boolean }`
    - starts not stale, with nothing unsaved
    - `markChanged` bumps a version and sets unsaved
    - `markPrepared(token)` counts only if `token` is still the current version

- [ ] **Step 1: Write the tests.** Use a fake `history` (an array stack whose `back()` pops and dispatches `new PopStateEvent`-like `{ state }` on an `EventTarget`) and record `onStep` and `onOverlayClose` calls. Cases:
  - `start('frames')`, `go('photos')`, `go('review')`, `back` → `onStep('photos')`
  - on review, `openOverlay()`, `back` → `onOverlayClose` called once, `current()==='review'`, and `onStep` **not** called again (Review Focus 5)
  - `openOverlay()` then `closeOverlay()` → stack back to its previous length, `onOverlayClose` called
  - batch: `markChanged(); const t = beginPrepare(); markChanged(); markPrepared(t); isStale()===true` (Review Focus 1)
  - batch: `markChanged(); markPrepared(beginPrepare()); isStale()===false; hasUnsaved()===true; markSaved(); hasUnsaved()===false`
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement both modules.**
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "feat(frame): step history and batch state"`

### Task 5: Rendering and light photo loading

**Files:** Create `frame/js/render.js`, `tests/browser/render.check.html`

**Interfaces:**
- Consumes: `clampEdit`, `outputSize`, `rotatedSize` (Task 1); `orientationOf` (Task 2)
- Produces:
  - `loadPhoto(file: File, previewLongEdge = 1200): Promise<{ width, height, orientation, preview: ImageBitmap }>`. Decodes with `createImageBitmap(file)`, records the full size, makes a preview no larger than `previewLongEdge`, and closes the full bitmap. Rejects with `Error('The image could not be decoded.')`.
  - `loadFrameImage(blob: Blob): Promise<{ image: ImageBitmap, width, height }>`
  - `hasTransparency(image: ImageBitmap): boolean` (port from `script.js`)
  - `drawComposite(canvas, width, height, source: { image, width, height }, edit: Edit, frameImage: ImageBitmap|null): void`. Same drawing as today: white fill, transformed photo, frame on top.
  - `renderOutput(photo: PhotoItem, frame: { image, width, height }, settings: { resolution, format: 'jpeg'|'png', quality: number }): Promise<Blob>`. Decodes `photo.file` at full size, draws at `outputSize(...)` on an `OffscreenCanvas` (or a detached canvas if unsupported), encodes, and closes the bitmap before resolving.

- [ ] **Step 1: Write `tests/browser/render.check.html`.** It's a page with a `<pre id="out">` that imports `../../frame/js/render.js`, generates test images on a canvas (a 3000×2000 JPG photo, and a 1600×1000 PNG frame with an opaque purple border and a transparent middle), and runs these asserts, printing `PASS`/`FAIL <name>` per line and `ALL PASS` at the end:
  - `loadPhoto` returns `width 3000, height 2000, orientation 'landscape'` and a preview with a long edge of 1200
  - `loadPhoto(new File(['nope'], 'x.heic', { type: 'image/heic' }))` rejects (Review Focus 4)
  - `hasTransparency` is true for the frame, and false for an opaque PNG
  - `renderOutput` with `resolution:'photo'` gives a blob that decodes to 3000×1875; the pixel at (5, 5) is the frame's purple (within ±3 per channel) and the center pixel is not
- [ ] **Step 2: Serve the repo** (`python -m http.server 8765`), open `http://localhost:8765/tests/browser/render.check.html`. Expected: FAIL lines (module missing).
- [ ] **Step 3: Implement `frame/js/render.js`.**
- [ ] **Step 4: Reload the check page.** Expected: `ALL PASS`. Run `npm test`: still PASS.
- [ ] **Step 5: Commit**: `git commit -m "feat(frame): rendering with preview-size photos"`

### Task 6: Saved frames store

**Files:** Create `frame/js/frame-store.js`, `tests/frame-store.test.js`, `tests/browser/frame-store.check.html`

**Interfaces:**
- Consumes: `orientationOf`, `sortByLastUsed` (Task 2)
- Produces:
  - `openFrameStore(idb = globalThis.indexedDB, dbName = 'framori'): Promise<FrameStore|null>`. Returns `null` when `idb` is missing, `open` throws, or the request errors. It never rejects. Version `1`, object store `'frames'`, keyPath `'id'`.
  - `FrameStore`:
    - `list(): Promise<SavedFrame[]>` (sorted by last used)
    - `add(file: File, size: Size): Promise<SavedFrame>` (id from `crypto.randomUUID()`, `lastUsed: Date.now()`)
    - `touch(id: string): Promise<void>`
    - `remove(id: string): Promise<void>`

- [ ] **Step 1: Write the tests.**
  - `tests/frame-store.test.js` (Node, no IndexedDB): `await openFrameStore(undefined)` is `null`; `await openFrameStore({ open() { throw new Error('denied'); } })` is `null` (Review Focus 3).
  - `tests/browser/frame-store.check.html`:
    - delete the database `'framori-check'`
    - `add` two frames, then `list()` returns 2 with the newest first
    - `touch` the older one, and it becomes first
    - `remove` one, and `list()` returns 1
    - the stored `blob` reads back with the same size
    - print `ALL PASS`

    Use `openFrameStore(indexedDB, 'framori-check')` so the real store isn't touched.
- [ ] **Step 2: Run `npm test` and open the check page.** Expected: FAIL.
- [ ] **Step 3: Implement `frame/js/frame-store.js`.**
- [ ] **Step 4: Run `npm test` (PASS) and reload the check page (`ALL PASS`).**
- [ ] **Step 5: Commit**: `git commit -m "feat(frame): saved frames in IndexedDB"`

### Task 7: Tool page shell and the Frames step

**Files:**
- Create: `frame/index.html`, `frame/frame.css`, `frame/js/app.js`
- Modify:
  - `style.css`: move every rule from `.workspace-shell` (line ~642) up to, but not including, `.privacy-section` into `frame/frame.css`. Also move tool-only rules inside the `@media` blocks (`.preview-*`, `.photo-*`, `.editor-*`, `.export-*`, `.template-*`, `.upload-*`, `.gallery-*`, `.workspace-*`, `#preview-gallery`).
  - `scripts/verify.mjs`: check both pages.
  - `scripts/build.mjs`: copy `frame/` recursively. `tests/` stays out of `dist/` because it isn't listed.

**Interfaces:**
- Consumes: Tasks 1–6.
- Produces DOM ids used by Tasks 8–9: `step-frames`, `step-photos`, `step-review`, `step-done` (each a `<section>` with an `h2` that gets focus on entry), `step-indicator`, `saved-frames`, `use-for-all`, `add-frame`, `frame-input`, `frames-next`, `frames-status`, `inapp-banner`.

`frame/index.html` requirements:
- `<meta name="robots" content="noindex">`
- links to `../style.css`, `frame.css`, `../assets/favicon.svg`, `../site.webmanifest`
- the JSZip `<script defer>` from the current `index.html`
- `<script type="module" src="js/app.js">`
- a slim header: brand linking to `../` (shows "‹ Home" under 520 px) and `#step-indicator` with 3 dots labelled Frames / Photos / Review
- `#inapp-banner` (hidden by default) with the copy "For saving to work, open Framori in Chrome or Safari." and "Tap ⋯ then Open in browser." plus a Dismiss button

Frames step behavior (app.js):
- On load:
  - `openFrameStore()`. If it returns null, set `#frames-status` to "Frames can't be saved on this device. They'll work until you close this tab." and keep frames in memory.
  - Render `#saved-frames` as tappable cards: name, `shapeLabel`, "Used <relative day>", and a delete button with `aria-label="Delete <name>"`.
- `#use-for-all` is a switch, on by default.
  - **On:** tapping a card sets `allId`.
  - **Off:** each card shows "Use for portrait" / "Use for landscape" according to its orientation, and sets `portraitId` / `landscapeId`.
- `#add-frame` opens `#frame-input` (`accept="image/png,.png"`). Each file is checked for size (25 MB) and for `hasTransparency`; failures go to `#frames-status` using today's wording. A good frame is passed to `store.add` (or kept in memory) and auto-selected.
- `#frames-next` is enabled only when `selectionReady(selection)` is true. It calls `touch` on the selected frame ids, then `stepper.go('photos')`.
- `detectPlatform(navigator)`: if `inApp`, show `#inapp-banner`.
- `stepper.start('frames')`.

- [ ] **Step 1: Update `scripts/verify.mjs`.**
  - Required files: add `frame/index.html`, `frame/frame.css` and every `frame/js/*.js` module from this plan.
  - Run the ID checks per page: `index.html` against nothing (landing has no app JS after Task 10, so skip until then), and `frame/index.html` against `getElementById` calls in `frame/js/*.js`.
  - Run `node --check` on each `frame/js/*.js`.
  - `frame/index.html` must contain `noindex` and `type="module"`.
- [ ] **Step 2: Run `npm run check`.** Expected: FAIL, listing the missing `frame/index.html`, `frame/frame.css` and `frame/js/app.js`.
- [ ] **Step 3: Build the page, the CSS move and the Frames step as specified above.**
- [ ] **Step 4: Verify.**
  - `npm run check` and `npm test` pass.
  - In the browser pane at 375×812:
    1. Add a PNG frame: it appears as a card, is selected, and Next enables.
    2. Reload: the frame is still listed.
    3. Delete it: it's removed.
    4. Turn the switch off with only a landscape frame: Next is still enabled.
    5. Press Next: the URL is unchanged, the Photos section shows, and Back returns to Frames.
  - `npm run build` creates `dist/frame/index.html`.
- [ ] **Step 5: Commit**: `git commit -m "feat(frame): tool page shell and frames step"`

### Task 8: Photos and Review steps with the editor and settings

**Files:** Modify `frame/index.html`, `frame/frame.css`, `frame/js/app.js`

**Interfaces:**
- Consumes:
  - `loadPhoto`, `drawComposite` (Task 5)
  - `frameIdFor`, `missingOrientations` (Task 2)
  - `createBatchState` (Task 4), `stepper.openOverlay/closeOverlay` (Task 4)
  - `MAX_PHOTOS`, `MAX_PHOTO_BYTES`, `defaultEdit` (Task 1)
- Produces DOM ids: `photo-input`, `choose-photos`, `photos-drop`, `review-grid`, `review-status`, `add-more`, `prepare-btn`, `settings-btn`, `settings-dialog`, `photo-editor` (keep today's editor ids: `editor-canvas`, `crop-zoom`, `zoom-value`, `rotate-left`, `rotate-right`, `reset-edit`, `apply-edit`, `close-editor`, `editor-file-name`, `[data-fit-mode]`), and the settings ids `export-resolution` (default `social`), `export-format`, `export-quality`, `quality-value`, `naming-pattern`, `zip-name`.

Behavior:
- **Photos step:**
  - `#choose-photos` is one large button opening `#photo-input` (`multiple`, `accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"`).
  - `#photos-drop` accepts drag-and-drop on wide screens.
  - Files are loaded one at a time with `loadPhoto`, with progress text like "Loading 3 of 24…". The 100-photo and 50 MB limits apply as today.
  - Files that fail are listed by name in `#review-status`. Unsupported types are reported, not silently dropped.
  - When loading finishes, `stepper.go('review')`.
- **Review step:**
  - `#review-grid` draws each preview with `drawComposite` at 360 px wide.
  - Cards whose orientation has no frame (`frameIdFor` is null) show "Needs a <orientation> frame", have a disabled edit button, and keep `#prepare-btn` disabled. Their status line says which frame to add, with a link back to Frames.
  - Tapping a card's image or edit button opens `#photo-editor` and calls `stepper.openOverlay()`. Apply and Cancel call `stepper.closeOverlay()`. `onOverlayClose` closes the dialog without applying.
  - Every card has a remove button. `#add-more` reopens `#photo-input` and appends.
  - Selecting several cards, plus remove-selected, is the builder's call; remove and add-more must exist.
  - Any edit, remove, add, frame change or setting change calls `batch.markChanged()`.
- **Settings:** `#settings-btn` (⚙︎) opens `#settings-dialog` containing today's export fields, with resolution defaulting to `social` and its label "2048 px long edge (Facebook)".
- **Leaving the page:** when `photos.length > 0 && batch.hasUnsaved()`, `beforeunload` calls `preventDefault()`.

- [ ] **Step 1: Write the manual check list into the commit body draft.** It's the Step 4 list below. There's no automated DOM test in this project.
- [ ] **Step 2: Build the markup, CSS and wiring.** Under 520 px, use the card layout from today's mobile fix (name bar under the preview, grid `align-items: start`) and 44 px tap targets for the card buttons. The editor keeps the fixed header/footer (`.photo-editor[open]` flex column) and `.editor-header > div { min-width: 0 }`.
- [ ] **Step 3: Run `npm run check` and `npm test`.** Expected: PASS.
- [ ] **Step 4: Verify in the browser pane at 375×812 and at 1024×768**, using generated files fed through the inputs as in the earlier session:
  1. Add 3 photos (one portrait, one with a 40-character name, plus a `.txt`) with a square frame and the switch on.
     - The grid shows 3 cards and the status names the `.txt` as skipped.
  2. Switch off with only a landscape frame.
     - The portrait card is flagged, its edit button is disabled, and Prepare is disabled.
  3. Open the editor.
     - Back closes it and stays on Review.
     - The long filename ends in "…".
     - Apply is visible without scrolling.
  4. Try to reload with photos loaded.
     - The browser asks for confirmation.
- [ ] **Step 5: Commit**: `git commit -m "feat(frame): photos and review steps"`

### Task 9: Prepare and finish

**Files:**
- Create: `frame/js/export.js`, `tests/browser/export.check.html`
- Modify: `frame/index.html`, `frame/frame.css`, `frame/js/app.js`

**Interfaces:**
- Consumes:
  - `renderOutput` (Task 5), `outputName`, `safeZipName` (Task 1)
  - `finishOptions`, `actionLabel`, `runShare`, `detectPlatform` (Task 3)
  - `createBatchState` (Task 4)
- Produces:
  - `prepareBatch(items: PhotoItem[], frameFor: (item) => {image,width,height}, settings, onProgress: (done: number, total: number) => void): Promise<{ files: File[], failures: string[] }>`. Renders one photo at a time and names files with `outputName` in grid order. The MIME type is `image/jpeg` or `image/png`.
  - `downloadEach(files: File[], delayMs = 350): Promise<void>`: one `<a download>` per file, revoking each object URL after 1 s.
  - `downloadZip(files: File[], zipName: string): Promise<void>`: uses the global `JSZip`, and throws `Error('The ZIP library did not load. Check your connection and refresh the page.')` if it's missing.
  - DOM ids: `done-title`, `finish-primary`, `finish-secondary`, `done-status`, `frame-more`, `start-over`.

Behavior:
- `#prepare-btn` reads "Prepare N photos". While working, it shows a progress bar and the step is locked: Back is ignored with the status "Preparing… please wait". Then:
  - `batch.markPrepared(token)`
  - `stepper.go('done')`
  - `#done-title` shows "N photos ready" (plus "M couldn't be framed: names" when there are failures)
- The finish buttons come from `finishOptions({ os, canShareFiles: !!navigator.canShare?.({ files: [files[0]] }) })` and `actionLabel`. Each action starts on its own tap:
  - `save-photos` and `send` → `runShare(navigator, files, 'Framori photos')`
    - `'shared'` → `batch.markSaved()` and status "Done."
    - `'cancelled'` → nothing changes (Review Focus 2)
    - `'failed'` → status "Sharing didn't work here, so the photos were downloaded instead." then `downloadEach` (iOS: `downloadZip`), and `markSaved()`
  - `download-each` → `downloadEach`, then `markSaved()`
  - `zip` → `downloadZip(files, safeZipName(zipName))`, then `markSaved()`
- If the user goes back from Done and changes anything, `isStale()` becomes true. Going forward again shows Review with "Prepare" (never jumps to Done with old files).
- `#frame-more`: clear the photos, keep the frames, `markSaved()`, `stepper.go('photos')`. `#start-over`: clear everything, `stepper.go('frames')`.

- [ ] **Step 1: Write `tests/browser/export.check.html`.**
  - `prepareBatch` on 3 generated photos (two share a name) gives 3 files named `a_framed.jpg`, `a_framed_2.jpg`, `b_framed.jpg`, with `type === 'image/jpeg'`.
  - `onProgress` is called with `(3, 3)` last.
  - A photo whose `file` is corrupt lands in `failures` while the others still render.
  - `downloadZip` with `JSZip` deleted rejects with the exact message above.
  - Print `ALL PASS`.
- [ ] **Step 2: Open the check page.** Expected: FAIL.
- [ ] **Step 3: Implement `export.js` and the Done screen wiring.**
- [ ] **Step 4: Verify.**
  - Reload the check page (`ALL PASS`); `npm test` and `npm run check` pass.
  - In the browser pane at 1024×768: Prepare → Done shows "Download ZIP" and "Download N photos"; the captured ZIP (intercept `HTMLAnchorElement.prototype.click` as in the earlier session) holds N files at 2048 px long edge.
  - Back from Done → change a crop → forward shows Prepare again.
  - At 375×812 with the user agent of a Pixel phone (the mobile preset), the buttons read "Save N to phone" / "Send".
- [ ] **Step 5: Commit**: `git commit -m "feat(frame): prepare and phone-first finish"`

### Task 10: Landing page, cleanup and docs

**Files:**
- Modify: `index.html`, `style.css`, `scripts/verify.mjs`, `scripts/build.mjs`, `README.md`, `PRIVACY.md`
- Delete: `script.js`

**Changes:**
- `index.html`:
  - Remove the `#workspace` section, the `<dialog id="photo-editor">`, the JSZip script and `script.js`.
  - Header nav: the "Workspace" link becomes "Start framing" → `frame/`. Every `href="#workspace"` becomes `href="frame/"`. The skip link targets `#how-it-works`.
  - How-it-works cards:
    1. "Pick your frame": "Add your PNG once. Framori remembers it on this phone for next time."
    2. "Choose your photos": "Pick up to 100 from your gallery. Each one is matched and framed for you."
    3. "Save or share": "Save straight to your gallery, send to Messenger, or download a ZIP on a laptop."
  - Privacy list: replace "No photo storage after you close the tab" with "Photos are cleared when you close the tab; frames you add can be remembered on this device".
- `style.css`: delete any tool-only rules left over from the Task 7 move.
- `scripts/build.mjs`: remove `script.js` from `publicFiles`.
- `scripts/verify.mjs`:
  - Remove `script.js` from the required files and the syntax check.
  - The landing page must not reference `script.js` or `jszip`.
  - The landing page must contain `href="frame/"`.
  - Keep the legacy-brand and `BRYAN JHADE EBUAN` checks on `index.html`.
- `README.md`:
  - The "Use it" steps match the three screens.
  - Development: `npm test`, `npm run check`, `npm run build`. Serve locally with `python -m http.server 8765` (the tool page uses ES modules and won't run from a `file://` URL).
- `PRIVACY.md`: add a bullet saying frames you add are stored in this browser's storage on this device only, and can be removed from the Frames screen or by clearing site data.

- [ ] **Step 1: Update `scripts/verify.mjs` first.** Run `npm run check`. Expected: FAIL ("landing page references script.js").
- [ ] **Step 2: Make the landing, build and doc changes above, and delete `script.js`.**
- [ ] **Step 3: Run `npm test`, `npm run check` and `npm run build`.** Expected: all pass, and `dist/` contains `index.html`, `frame/`, `assets/`, `style.css` but no `script.js` and no `tests/`.
- [ ] **Step 4: Verify in the browser pane.**
  - Every "Start framing" or "Open the workspace" link on the landing page opens `/frame/`.
  - The landing page's network requests contain no `jszip` and no `frame/js`.
  - There's no horizontal scroll at 375 px.
- [ ] **Step 5: Commit**: `git commit -m "feat: landing page links to the tool page; remove old workspace"`

### Task 11: Real-device check (needs the user's phones)

No code. The design requires this before the work counts as done. Run it on the deployed preview or a local network URL:

- [ ] **iPhone, Safari:**
  1. Frames → Photos (pick 10 from Photos, including HEIC) → Prepare.
  2. Tap "Save 10 to Photos": the share sheet opens and "Save 10 Images" puts them in the gallery.
  3. Tap "Send": Messenger is offered.
- [ ] **Android, Chrome:**
  1. Run the same flow.
  2. Tap "Save 10 to phone": allow multiple downloads once, and the photos appear in the gallery's Download folder.
  3. Tap "Send": Messenger is offered.
- [ ] **Messenger link:** open the `/frame/` link from a Messenger chat on each phone. The banner shows. Note what works there.
- [ ] **50 photos on the oldest phone available:** loading and Prepare finish without the tab reloading.
- [ ] Record the results in the PR description. Fix any failure through the owning task's module before merging.
