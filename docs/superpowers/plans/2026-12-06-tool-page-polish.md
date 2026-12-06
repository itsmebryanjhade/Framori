# Tool Page Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `/frame/` look and work like the app window shown in the landing demo, on every screen and every device, without changing the flow, saving or crop maths.

**Architecture:** This is mostly a rewrite of `frame/index.html` markup and `frame/frame.css`, on top of the landing tokens in `../style.css`.
- Two small pure helpers are added to existing modules (`frames.js`, `output.js`) and unit-tested in Node.
- `frame/js/app.js` gets the spec's nine small behaviour changes and nothing else.
- Each step becomes a paper window with a heading, content and a bottom bar. On phones the window goes edge to edge and the bar is pinned.

**Tech Stack:** Plain HTML, CSS and ES modules. JSZip 3.10.1 (already loaded). Tests use `node:test` with string tests in the style of `tests/landing.test.js`. Browser checks use the `framori` server in `.claude/launch.json` (`python -m http.server 8765`).

**Spec:** `docs/superpowers/specs/2026-12-06-tool-page-polish-design.md` (approved). Brand rules: `docs/brand/framori-logo-design-system.md`.

## Before Task 1 (needs the user)
1. **Commit the landing work first.** The landing redesign is uncommitted on `feat/tool-page`. With the user's OK, commit it on its own first, so this plan's diffs stay separate.
   - Add `.taste-skill/` to `.gitignore` in that commit, because it holds a Chrome profile with cookies and login data.
   - Never stage `.claude/` or `dist/`.
2. **Taste skill: open question.** The spec (approved) pauses the taste skill's checks. `CLAUDE.md` says to run the skill and its `copy-lint`, `consistency` and `gate` checks for any change to how `/frame/` looks. Ask the user which one applies before Task 2. If the checks apply, run them in Task 9, Step 3.

## Global Constraints
- No new library, framework, build step or npm dependency. JSZip stays the only library, on this page only.
- Colours and shapes:
  - The main action is coral with navy text (`.button-coral`). Secondary actions are paper with a 1px hairline and navy text. Quiet actions are text links.
  - No violet on controls, no white text on coral, and no second accent colour.
  - A selection is a 2px coral ring (frame or photo tile) or a navy fill with white text (segmented control). The switch is coral when on.
- Type: Instrument Sans (`--sans`) everywhere on the tool page.
- Focus: a 2px navy outline with a 3px gap.
- Breakpoints:
  - Keep 980, 760 and 520px.
  - Grids are 2 across up to 520px, 3 up to 980px, and 4 above.
  - Settings is a bottom sheet up to 760px and a 400px right-hand panel from 761px.
- Phones: controls are at least 44px tall, text inputs are 16px, and the step's main button is always visible.
- Accessibility kept from the earlier spec:
  - statuses are announced (`role="status"`);
  - the step `h2` gets focus on a step change;
  - arrow keys nudge the crop;
  - text contrast is 4.5:1 or more.
- Reduced motion: nothing moves; state changes are instant.
- These stay exactly as they are: the flow (Frames → Photos → Review & save → Done), saving and sharing, the crop maths, the limits, what is stored, the setting values (`social`/`photo`/`frame`, `jpeg`/`png`, `original`/`sequence`), and the in-app banner's logic.
- `npm test` and `npm run check` pass at the end of every task. `scripts/verify.mjs` fails if `app.js` calls `getElementById` on an id the HTML lacks.

## Rulings (decided here; cost if wrong)
- **The example file name** uses the existing naming code, which gives `u-diplomas_framed.jpg`. The spec's sample `u-diplomas-framed.jpg` is a typo. Cost if wrong: one string.
- **The progress line** is the native `<progress id="prepare-progress">`, always shown in the bar and restyled as a thin line, instead of a new element driven by a CSS variable. It keeps its accessible value without extra code. Cost if wrong: swap the element.
- **Phone header:** a CSS-only change. Under 760px the step labels hide except the current one (`.is-active`). No script is added.
- **Back on Photos** calls `stepper.go('frames')`, not `history.back()`. After "Frame more photos", the entry before Photos is Done, which redirects.
- **Old tool rules in `style.css`** are deleted in Task 2, so the tool's look lives only in `frame.css`.
  - These rules were left behind when the workspace moved to `/frame/`: `.photo-editor*`, `.icon-button`, `.segmented-control*`, `.editor-*`, `.export-*`, `.quality-field`, `.zoom-control`, `.reset-edit-button`, `.preview-*`, `.photo-card-*`, `.photo-action`, `.orientation-badge`, `.upload-status`, `.button-primary`, plus their `@media` and `:focus-visible` copies.
  - Before deleting each selector, grep that it isn't used in `index.html` or `credits.html`.

## Review Focus
1. **Adding a frame twice:** a second tap on "+ Add frame" while a frame is still being checked must not start a second check. The tile is disabled together with `#add-frame` (Task 3).
2. **Settings changed after Prepare:** changing any radio, the slider or the ZIP name after Prepare must bring back the Prepare button. Done must never share old files (Task 7).
3. **The Done stack and memory:** object URLs are revoked on re-Prepare, "Frame more photos" and "Start over". With 1 or 2 photos, the stack shows what there is (Task 6).
4. **A phone in landscape (844×390):** the pinned bottom bar, the settings sheet and the crop editor must keep the main button on screen, with their bodies scrolling (Tasks 2, 7 and 8).
5. **Long file names** (up to 100 characters, no spaces) in review cards, the example name and the editor head are cut with an ellipsis and never widen the page at 360px (Tasks 5, 7 and 8).

---

## File Structure

| File | Change |
|---|---|
| `frame/js/frames.js` | Add `framesNextHint`. |
| `frame/js/output.js` | Add `extensionFor` and `exampleName`. |
| `frame/js/export.js` | Use `extensionFor` instead of its inline rule. |
| `frame/js/app.js` | The nine behaviour changes, in Tasks 3 to 8. |
| `frame/index.html` | Markup reshaped screen by screen. |
| `frame/frame.css` | Rewritten around the window, bar, tiles and dialogs. |
| `style.css` | `.tool-page` gets `--sans`. The old tool-only rules are removed. |
| `tests/frames.test.js`, `tests/output.test.js` | Helper tests. |
| `tests/tool-page.test.js` (new) | String tests on `frame/index.html`, `frame/frame.css` and `style.css`. |

---

### Task 1: Pure helpers

**Files:**
- Modify: `frame/js/frames.js`, `frame/js/output.js`, `frame/js/export.js:11`
- Test: `tests/frames.test.js`, `tests/output.test.js`

**Interfaces:**
- Produces:
  - `framesNextHint(frameCount: number, selection) -> '' | 'Pick a frame first' | 'Pick a frame'`, in `frames.js`.
  - `extensionFor(format: 'jpeg'|'png') -> 'jpg'|'png'`, in `output.js`.
  - `exampleName(fileName: string, naming: 'original'|'sequence', format: 'jpeg'|'png') -> string`, in `output.js`. It is the first output name of a batch.

- [ ] **Step 1: Write the failing tests**

```js
// tests/frames.test.js
test('next hint says why Next is off', () => {
  assert.equal(framesNextHint(0, { mode: 'all', allId: null }), 'Pick a frame first');
  assert.equal(framesNextHint(2, { mode: 'all', allId: null }), 'Pick a frame');
  assert.equal(framesNextHint(2, { mode: 'all', allId: 'a' }), '');
  assert.equal(framesNextHint(1, { mode: 'split', portraitId: null, landscapeId: 'b' }), '');
  assert.equal(framesNextHint(1, { mode: 'split', portraitId: null, landscapeId: null }), 'Pick a frame');
});

// tests/output.test.js
test('extension and example name', () => {
  assert.equal(extensionFor('jpeg'), 'jpg');
  assert.equal(extensionFor('png'), 'png');
  assert.equal(exampleName('u-diplomas.jpg', 'original', 'jpeg'), 'u-diplomas_framed.jpg');
  assert.equal(exampleName('IMG_9.webp', 'sequence', 'png'), 'framori_001.png');
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL, because `framesNextHint`, `extensionFor` and `exampleName` are not exported.
- [ ] **Step 3: Implement the three helpers.**
  - `framesNextHint` returns `''` when `selectionReady(selection)` is true. Otherwise it returns `'Pick a frame first'` when `frameCount === 0`, and `'Pick a frame'` when frames exist.
  - `exampleName` calls `outputName(fileName, 0, naming, new Set(), extensionFor(format))`.
  - In `export.js`, replace the inline extension rule with `extensionFor(settings.format)`.
- [ ] **Step 4: Run `npm test`.** Expected: PASS, with all tests green.
- [ ] **Step 5: Commit.** `git commit -m "feat(frame): helpers for the next hint and the example file name"`

### Task 2: Shared look, header and the app window

**Files:**
- Modify: `frame/index.html` (header, banner, `.tool-step` wrappers, headings, button classes), `frame/frame.css` (rewrite the base, header, window and bar), `style.css` (font selector; remove the old tool rules, see Rulings)
- Test: `tests/tool-page.test.js` (new)

**Interfaces:**
- Produces markup that Tasks 3 to 8 fill:
  - Each `section.tool-step` holds `div.step-window`, which holds the `h2` (with `<span class="muted">` for its quieter half), the content, and `div.step-bar`. `.step-bar` replaces `.step-action` and sits inside the window.
  - Main buttons use `class="button button-coral"`.
  - Secondary buttons use `button button-secondary`, restyled in `frame.css` as paper, a 1px hairline and navy text.
  - Quiet actions use `.link-button`.
- Keeps every existing id.

- [ ] **Step 1: Write the failing test in `tests/tool-page.test.js`**

```js
const page = (name) => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
test('the tool shares the landing look', async () => {
  const html = await page('frame/index.html');
  const css = await page('frame/frame.css');
  assert.match(await page('style.css'), /\.tool-page[^{]*\{[^}]*font-family:\s*var\(--sans\)|\.landing,\s*\.tool-page/);
  assert.doesNotMatch(html, /button-primary|section-kicker/);
  for (const id of ['frames-next', 'choose-photos', 'prepare-btn', 'finish-primary', 'apply-edit'])
    assert.match(html, new RegExp(`class="button button-coral"[^>]*id="${id}"|id="${id}"[^>]*class="button button-coral"`));
  assert.doesNotMatch(css, /var\(--violet/);
  assert.equal((html.match(/class="step-bar"/g) || []).length, 4, 'every step has a bottom bar');
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL on the font selector and on `button-primary`.
- [ ] **Step 3: Build the shared look.**
  - **Font:** add `.tool-page` to the `.landing` font rule in `style.css`, then remove the old tool rules from `style.css` (see Rulings).
  - **Ground:** the canvas colour with the dot texture (already on `body::before`), plus a soft warm radial light behind the window.
  - **Header:** a floating bar like `.nav`, the same width as the window.
    - The brand links to `../`, and "‹ Home" shows on hover and focus.
    - `#step-indicator` is centred, and each `li` has a short line: coral when `.is-complete` or `.is-active`, grey ahead.
    - Under 760px, the dots sit at the right and only the `.is-active` label shows.
  - **Banner:** `#inapp-banner` is a navy strip above the bar. Dismiss is a coral text link.
  - **Window:** paper, a hairline, a soft shadow, at most 960px wide (1040 on `#step-review`), with `.step-bar` under a hairline.
  - **Window on phones (≤760px):** no inset card, and `.step-bar` is `position: sticky; bottom: 0` with `padding-bottom: env(safe-area-inset-bottom)`.
  - **Headings:** write each step's `h2` in the landing voice, quieter half in `.muted`. For example: "Add your frame. <span class="muted">A transparent PNG, saved on this device.</span>"
  - **Focus ring:** 2px navy with a 3px offset on every control.
  - **Motion** (inside `@media (prefers-reduced-motion: no-preference)`):
    - a shown step's window fades in and rises 8px;
    - `:active` buttons scale to 0.98;
    - on hover-capable screens, tiles lift 2px on hover.
- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: PASS.
- [ ] **Step 5: Check in the browser.** Start `preview_start {name: "framori"}`, open `/frame/`, and look at 360×640, 390×844, 768×1024, 1440×900 and 844×390.
  - The header shows its steps correctly at each size.
  - The Frames window and its bar fit, with nothing cut.
  - On phones the bar stays visible while scrolling.
  - The console shows no errors.
- [ ] **Step 6: Commit.** `git commit -m "feat(frame): landing look, floating header and app window"`

### Task 3: Frames screen

**Files:**
- Modify: `frame/index.html` (`#step-frames`, `#frame-card-template`), `frame/frame.css`, `frame/js/app.js` (frames section)
- Test: `tests/tool-page.test.js`

**Interfaces:**
- Consumes: `framesNextHint` from Task 1.
- Produces:
  - new ids `frames-drop`, `add-frame-tile`, `frames-hint` and `use-for-all-row` (the switch's label row);
  - `dropZone(element, onFiles)` in `app.js`, which Task 4 reuses for photos;
  - `setAddingFrames(on)`.

- [ ] **Step 1: Write the failing test.**
  - `#frames-drop` contains `id="add-frame"` with the text "Choose a PNG frame" and "Transparent PNG · up to 25 MB".
  - `#frames-next` has `aria-describedby="frames-hint"`.
  - `#use-for-all-row` contains "Use this frame for every photo. Turn off to pick one portrait and one landscape frame."
  - `#saved-frames` contains `id="add-frame-tile"`.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Build the screen.**
  - **No frames:** `#frames-drop` shows the checkerboard (the same pattern as `.how-frame` on the landing page), the coral `#add-frame` button and the help line. `#saved-frames` and `#use-for-all-row` are `hidden`.
  - **With frames:** `#frames-drop` is hidden, and `#saved-frames` is a grid (see Global Constraints).
    - Each tile shows the frame on the checkerboard, its name, and `shapeLabel · usedLabel`.
    - `.frame-use` reads "For portrait photos" or "For landscape photos", shown only in split mode.
    - `.is-selected` gets the coral ring and a small check.
    - `.frame-delete` is a small icon button. It is always visible under `(hover: none)`, and shows on `:hover` or `:focus-within` otherwise.
  - **The "+ Add frame" tile** is a static `li.frame-add` holding `button#add-frame-tile`. `renderFrames` appends it after the cards and drops the `.frames-empty` item.
  - **`dropZone(element, onFiles)`:** moves today's `photosDrop` dragover, dragleave and drop code into one function. It is used for `#frames-drop` with `addFrames` and for `#photos-drop` with `addPhotos`.
  - **`setAddingFrames(on)`:** disables both `#add-frame` and `#add-frame-tile`. It is used in `addFrames` and `loadSavedFrames` where `addFrameButton.disabled` is set today.
  - **`updateFrameSelection`:** also sets `#frames-hint` to `framesNextHint(frames.length, selection)`.
- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: PASS.
- [ ] **Step 5: Check in the browser** at 390×844 and 1440×900, with a test PNG frame drawn on a canvas in the console (transparent middle).
  - To feed a file in, build `const dt = new DataTransfer(); dt.items.add(file)`, set `input.files = dt.files`, then dispatch a `change` event. Tasks 4 to 9 add photos the same way.
  1. With no frames, the drop area shows, the switch is hidden, and the hint reads "Pick a frame first".
  2. Add a frame: the grid shows the tile plus the "+ Add frame" tile, the tile is selected, and Next enables.
  3. Tap "+ Add frame" twice quickly: only one file picker opens or check runs.
  4. Drop a `.jpg` on the drop area: you get the "Please choose a transparent PNG frame." error.
  5. Delete the last frame: focus lands on `#add-frame`.
  6. Turn split mode on: tiles show "For … photos".
- [ ] **Step 6: Commit.** `git commit -m "feat(frame): frames screen leads with adding a frame"`

### Task 4: Photos screen

**Files:**
- Modify: `frame/index.html` (`#step-photos`), `frame/frame.css`, `frame/js/app.js` (photos section)
- Test: `tests/tool-page.test.js`

**Interfaces:**
- Consumes: `dropZone` from Task 3.
- Produces: id `photos-back`.

- [ ] **Step 1: Write the failing test.**
  - `#photos-drop` contains `class="photo-fan"` with three children.
  - The help text is "JPG, PNG or WebP · up to 50 MB each · up to 100", with `<span class="drop-hint"> · or drop them here</span>`.
  - `#photos-back` is a `link-button` inside `#step-photos .step-bar`.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Build the screen.**
  - The large paper drop area holds a fan of three blank prints in CSS (the How it works step 2 motif), `#choose-photos` in coral, and the help line.
  - `.drop-hint` shows only under `(hover: hover)`.
  - `.dragover` gets a coral dashed line.
  - `#photos-back` calls `stepper.go('frames')`.
  - `#photos-next` stays at the right of the bar.
- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: PASS.
- [ ] **Step 5: Check in the browser** at 390×844 and 1440×900: choosing photos still moves straight to Review, and Back returns to Frames.
- [ ] **Step 6: Commit.** `git commit -m "feat(frame): photos screen"`

### Task 5: Review screen and the prepare bar

**Files:**
- Modify: `frame/index.html` (`#step-review`, `#photo-card-template`), `frame/frame.css`, `frame/js/app.js` (`photoCard`, `renderReview`, `setPreparing`, `prepare`, `updateReviewStatus`)
- Test: `tests/tool-page.test.js`

**Interfaces:**
- Produces: id `prepare-count`. `#add-more` becomes the button inside a static `li.photo-add` that `renderReview` appends after the cards.

- [ ] **Step 1: Write the failing test.**
  - `#settings-btn` contains an svg icon and `<span class="settings-label">Settings</span>`.
  - `#prepare-progress` has no `hidden` attribute.
  - `id="prepare-count"` sits inside `#step-review .step-bar`.
  - `#review-grid` contains `id="add-more"`.
  - In `#photo-card-template`, `.photo-card-footer` comes after the `<canvas`.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Build the screen.**
  - **Head:** "Review & save" and "Tap a photo to fix its crop."
  - **Settings button:** its label hides under 520px, and its `aria-label` stays "Output settings".
  - **Cards:**
    - the name and actions sit on paper under the photo, never over it, and the name gets an ellipsis;
    - the warning uses the brand warning style;
    - `.orientation-badge` is `hidden` unless `selection.mode === 'split'`.
  - **Add tile:** `renderReview` does `reviewGrid.replaceChildren(...photos.map(photoCard), addMoreItem)`, where `addMoreItem` is the static `li.photo-add`. `removePhoto`'s focus fallback still lands on `#add-more`.
  - **Bar:** `<progress>` restyled as a thin line, plus `#prepare-count` and the coral `#prepare-btn`.
    - At rest, `#prepare-count` reads `plural(photos.length, 'photo')`. While preparing it reads "Preparing 3 of 6…", in place of the button's text.
    - `setPreparing` no longer hides the progress bar; it resets its value to 0.
- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: PASS.
- [ ] **Step 5: Check in the browser.** Load 6 test photos, generated as canvas blobs in the console, then check at 360×640, 768×1024 and 1440×900.
  - The grid is 2, 3 and 4 across.
  - A 100-character file name doesn't widen the page.
  - Prepare fills the line, the count reads "Preparing n of 6…", and Done opens.
- [ ] **Step 6: Commit.** `git commit -m "feat(frame): review cards and the prepare bar"`

### Task 6: Done screen

**Files:**
- Modify: `frame/index.html` (`#step-done`), `frame/frame.css`, `frame/js/app.js` (`prepare`, `clearPhotos`)
- Test: `tests/tool-page.test.js`

**Interfaces:**
- Produces: id `done-stack`, `showDoneStack(files: File[])` and `clearDoneStack()` in `app.js`.

- [ ] **Step 1: Write the failing test.**
  - `id="done-stack"` comes before `id="done-title"` inside `#step-done`.
  - `#frame-more` has `class="link-button"`.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Build the screen.**
  - **`showDoneStack(files)`:**
    - first calls `clearDoneStack()`;
    - then fills `#done-stack` with up to three `<img alt="">`s from `URL.createObjectURL(files[i])`;
    - lays them out as the logo's offset: each one +x and −y from the one before.
  - **Where it runs:** `prepare()` calls `showDoneStack(files)` before `stepper.go('done')`, and `clearPhotos()` calls `clearDoneStack()`.
  - **`clearDoneStack()`:** revokes each URL and empties the stack.
  - **Text and buttons:**
    - the lead stays "Save them to your gallery or send them.";
    - `#finish-primary` is coral and `#finish-secondary` is secondary;
    - "Frame more photos" and "Start over" are quiet links under them, in one centred column.
- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: PASS.
- [ ] **Step 5: Check in the browser.**
  - With 1 photo, the stack shows one print. With 6, it shows three.
  - After "Start over", `#done-stack` is empty. After a second Prepare, it holds at most three `img`s, with no URLs left from the first.
  - The finish buttons still save, with the labels unchanged.
- [ ] **Step 6: Commit.** `git commit -m "feat(frame): done screen with the framed stack"`

### Task 7: Output settings

**Files:**
- Modify: `frame/index.html` (`#settings-dialog`), `frame/frame.css`, `frame/js/app.js` (`initSettings`, `prepare`, constants)
- Test: `tests/tool-page.test.js`

**Interfaces:**
- Consumes: `exampleName` from Task 1.
- Produces:
  - radio groups named `resolution`, `format` and `naming`;
  - ids `quality-row`, `name-example`, `settings-close` and `settings-done`;
  - `readSettings() -> { resolution, format, quality, naming }` in `app.js`, used by `prepare()`;
  - `updateSettingsView()` in `app.js`, which shows or hides the quality row and refreshes the example name.
- Removes the ids `export-resolution`, `export-format` and `naming-pattern`, together with their `getElementById` calls.

- [ ] **Step 1: Write the failing test.**

```js
test('settings are radio groups with the same values', async () => {
  const html = await page('frame/index.html');
  const dialog = html.slice(html.indexOf('id="settings-dialog"'), html.indexOf('</dialog>', html.indexOf('id="settings-dialog"')));
  assert.doesNotMatch(dialog, /<select/);
  const values = (name) => [...dialog.matchAll(new RegExp(`name="${name}" value="([^"]+)"`, 'g'))].map((m) => m[1]);
  assert.deepEqual(values('resolution'), ['social', 'photo', 'frame']);
  assert.deepEqual(values('format'), ['jpeg', 'png']);
  assert.deepEqual(values('naming'), ['original', 'sequence']);
  for (const text of ['2048 px · best for Facebook', 'Full size of the photo', 'Size of the frame', 'Photo name + framed', 'Numbered', 'Settings apply to every photo in this batch.'])
    assert.ok(dialog.includes(text), text);
  assert.match(dialog, /id="quality-row"/);
  assert.match(dialog, /id="name-example"/);
  assert.match(dialog, /id="zip-name"[\s\S]*?\.zip/);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Build the settings.**
  - **Rows, one setting each:** a label and a one-line explanation (builder's copy), then the control.
    - Size, Format and File names are segmented radio groups. The first option in each is `checked`.
    - The selected option is navy with white text.
    - `#quality-row` holds today's range and output.
    - The ZIP row puts a `.zip` suffix after `#zip-name`.
  - **Footer:** the text plus the coral `#settings-done`.
  - **Layout:** a sheet at ≤760px (full width, top corners rounded, a grab handle drawn in CSS, `max-height: 90dvh`, body scrolls) and a 400px full-height right panel above 760px.
  - **`app.js`:**
    - `readSettings()` reads `settingsDialog.querySelector('input[name="…"]:checked').value`, and `prepare()` uses it.
    - `updateSettingsView()` sets `#quality-row.hidden` to `format === 'png'` and `#name-example` to `exampleName(photos[0].file.name, naming, format)`. It runs on dialog `change` and when the dialog opens.
    - The existing `change` listener still calls `batch.markChanged()`, and `#zip-name` `input` also calls it.
    - `#settings-close` and `#settings-done` close the dialog. Replace today's "every button" loop with these two ids.
- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: PASS. `verify.mjs` reports no missing ids.
- [ ] **Step 5: Check in the browser.**
  - At 390×844 and 844×390, the sheet's Done is reachable and the body scrolls.
  - At 1440×900, it is a right-hand panel.
  - PNG hides the quality row, and the example name follows the choices.
  - Escape, ✕ and a backdrop tap each close it.
  - Prepare, then change the format: back on Review the Prepare button is enabled, and Done can't be reached until you prepare again.
  - Prepare with PNG and Numbered: the files are `framori_001.png` and so on.
- [ ] **Step 6: Commit.** `git commit -m "feat(frame): output settings as a sheet and panel"`

### Task 8: Crop editor

**Files:**
- Modify: `frame/index.html` (`#photo-editor`), `frame/frame.css`
- Test: `tests/tool-page.test.js`

**Interfaces:**
- Keeps every editor id and `data-fit-mode`. `app.js` is unchanged in this task.

- [ ] **Step 1: Write the failing test.**
  - `#editor-title` reads "Adjust the crop".
  - `#photo-editor` has no `section-kicker`.
  - `#reset-edit` has `class="link-button"`.
  - `#rotate-left` and `#rotate-right` have `button-secondary`.
  - `#apply-edit` has `button-coral`.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Restyle the editor.**
  - **Phones (≤760px):** a full-screen sheet with the stage on top, the controls under it, and Apply pinned at the bottom.
  - **Larger screens:** a large dialog with the stage on the left and the controls on the right.
  - **Look:**
    - the stage sits on the checkerboard;
    - the Fill/Fit segmented control has a navy selection;
    - `#crop-zoom` uses `accent-color: var(--coral)`;
    - the file name line gets an ellipsis.
- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: PASS.
- [ ] **Step 5: Check in the browser** at 390×844, 844×390 and 1440×900.
  - Drag, wheel, the arrow keys, rotate, reset and apply all still work.
  - The phone's Back button closes the editor without applying.
  - Apply is always on screen.
- [ ] **Step 6: Commit.** `git commit -m "feat(frame): crop editor restyle"`

### Task 9: Whole-tool check

**Files:** none, unless a fix is needed.

- [ ] **Step 1: Run two full batches,** one at 390×844 and one at 1440×900.
  - Add a frame, add 6 photos, edit one crop, change settings, Prepare, then finish.
  - Expected: no console errors, and the files are named and sized as the settings say.
- [ ] **Step 2: Check every screen** (Frames empty and with frames, Photos, Review, Done, Settings, the editor) at 360×640, 390×844, 768×1024, 1024×768, 1440×900 and 844×390.
  - Nothing is cut, squeezed or overlapping.
  - The main button is visible.
  - Run once with reduced motion emulated: nothing moves.
- [ ] **Step 3: If the user said the taste checks apply** (see Before Task 1), run `copy-lint.mjs`, `consistency.mjs` and `gate.mjs` on `frame/index.html`, then fix what they flag.
- [ ] **Step 4: Run `npm test`, `npm run check` and `npm run build`.** Expected: all pass, and `dist/frame/index.html` exists.
- [ ] **Step 5: Commit any fixes:** `git commit -m "fix(frame): polish pass"`. Then use superpowers:finishing-a-development-branch.
