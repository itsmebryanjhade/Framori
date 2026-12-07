# Landing load: refresh fix, first-visit splash, offline: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A refresh of the landing page never jumps. The first visit plays a short Framori-mark splash. All three pages work offline after one online visit.

**Architecture:**
- **Task 1** finds the refresh snaps on a throttled connection and fixes each at its cause.
- **Task 2** adds the splash to `index.html` only:
  - inline CSS and an inline boot script in `<head>`, with the markup at the top of `<body>`;
  - `motion.js` waits for a `splash:done` event before it plays the hero entrance.
- **Task 3** adds a network-first service worker:
  - `sw.js` at the root, registered by `assets/js/offline.js` on all three pages;
  - a test keeps its pre-cache list in step with what the pages load.

**Tech Stack:**
- plain HTML, CSS and ES modules;
- a classic service worker;
- `node --test` for tests, with `node:vm` to run the inline boot script.

**Spec:** `docs/superpowers/specs/2026-12-07-splash-and-offline-design.md`

## Global Constraints

- **No new tooling:** static HTML/CSS/ES modules, with no build step and no npm dependency. JSZip 3.10.1 from cdnjs stays the only library, loaded only by `frame/`.
- **Checks:** `npm test` and `npm run check` must pass at the end of every task.
- **No commits during this plan.** The owner commits when they ask, and never with Claude lines.
  - The landing-motion work is still uncommitted in the working tree. Build on top of it.
  - Never commit `.claude/`, `dist/` or `.taste-skill/`.
- **Logo colours:**
  - ink `#172033`, violet `#7c5cff` (the photo, a fill), coral `#f76f52` (the frame, a line), mint `#7ce3c5` (the dot), canvas `#f7f3ed`;
  - no coral-to-violet gradient.
- **Reduced motion** (`prefers-reduced-motion: reduce`): no splash and no movement.
- **The splash never traps the page:**
  - it leaves by 2.5 s after navigation starts, whatever is still loading;
  - with JavaScript off it never shows;
  - a failing module script cannot keep it up.
- **`index.html` keeps CRLF line endings.** `style.css` is LF in the working copy (the repo stores LF).
- **Taste skill:**
  - Invoke `design-taste-frontend` before the splash's look (Task 2).
  - Run its `copy-lint.mjs`, `consistency.mjs --quick --widths 1440,390` and `gate.mjs` before Task 2 is called done.
  - The gate's existing 37 page-structure findings are known. Only new ones count.

## Review Focus

1. **A connection slower than 2.5 s:** the splash lifts at 2.5 s. The hero words are never hidden for longer than the lift plus 700 ms, even when `motion.js` arrives later still.
2. **Storage that throws** (Safari private mode, blocked cookies): no splash, no console error, and the page loads normally.
3. **A returning visitor after a release, online:** they get the new files on the first load (network first). The worker never serves a stale page while the network answers.
4. **Offline, a page that was never cached** (for example `/frame/` before it was opened): they get the cached landing page, not the browser's offline error.
5. **Back and forward (bfcache) and a second visit:** the splash never plays again once its key is set, and a restored page never shows a half-faded splash.

---

### Task 1: Find and fix the refresh snaps

**Files:**
- Create, outside the repo: `C:\Users\Bryan\AppData\Local\Temp\claude\s\585558575295\scratchpad\slow_server.py`, a copy of `nocache_server.py` in the same folder that sleeps before each response:
  - 400 ms for HTML;
  - 600 ms for `.js`;
  - 800 ms for `.woff2`;
  - 300 ms plus about 0.5 ms per KB for images.
- Modify: decided by the evidence. Most likely `style.css` (the `.demo-shell` / `html.m-enter` rule and the `--entry` defaults), `assets/js/hero-demo.js` and `assets/js/scroll-steps.js`.
- Test: `tests/hero-demo.test.js` and `tests/landing.test.js`. Add a guard test for each fix.

**Interfaces:**
- Consumes: `tiltProgress`, `startTilt` (hero-demo.js) and `entryProgress`, `startScrollSteps` (scroll-steps.js), as they are today.
- Produces: nothing new that later tasks call. Task 2 relies on the hero entrance still starting from `motion.js` `enter()`.

- [ ] **Step 1: Add a launch entry `framori-slow` on port 8769 to `.claude/launch.json`, running `slow_server.py`, and start it with `preview_start`.** (`.claude/` is never committed.)
- [ ] **Step 2: Record a refresh at the top and one mid-page (`#how-it-works` + 200 px), at 375×812 and 1440×900.**
  - Use the iframe recorder from the design session: a same-origin parent page that reloads an iframe of `/index.html`. It logs one entry per animation frame whenever something changes, with these fields: `scrollY`, `readyState`, html classes, hero classes, `.demo-shell` inline `--tilt-p` and computed transform, the first `[data-entry]` panel's `--entry`, `document.fonts.status`, `body.scrollHeight`.
  - Also take screenshots at about 100 ms intervals during the reload.
  - Expected: the log shows the states between first paint and settle.
- [ ] **Step 3: Write each visible snap in the ledger:** what moved, by how much, between which two log entries, and its cause.
  - Candidates from reading the code:
    - the tilt drawn from `html.m-enter` before `hero-demo.js` runs;
    - `--entry` unset (which means 1) before `scroll-steps.js` runs;
    - scroll restoration after the images load;
    - the font swap.
  - Fix only what the log shows.
- [ ] **Step 4: For each snap, write a failing guard test first.** It names the cause, for example:
  - "the pictures' pre-script state equals the state the script writes at the load position";
  - "the shell's first paint comes from a scroll read before first paint".
  - Run `npm test` and see it fail.
- [ ] **Step 5: Make the smallest fix at the cause.** Keep the "one scroll read" pattern (passive scroll listener, one rAF, a CSS custom property).
  - Do not change the refresh-to-position behaviour (`history.scrollRestoration` stays `auto`), unless the log proves there is no other fix. If so, record a Ruling.
- [ ] **Step 6: Run `npm test` and `npm run check`.** Expected: all pass.
- [ ] **Step 7: Re-record Step 2.** Expected: no element moves after first paint except the hero entrance itself. Save the before and after logs in the workspace.

### Task 2: First-visit splash on the landing page

**Files:**
- Modify `index.html`:
  - replace the head line `<script>document.documentElement.classList.add('m-enter');setTimeout(...700)</script>` with `<style id="splash-style">` and `<script id="splash-boot">`;
  - add `<div class="splash" aria-hidden="true">` as the first child of `<body>`, before the skip link.
- Modify `assets/motion/motion.js`: in `enter()`, wait for `splash:done` while `html.m-splash` is on.
- Test: create `tests/splash.test.js`.

**Interfaces:**
- **The boot script's contract** (pinned by the tests):
  - It always adds `m-enter` to `<html>`.
  - It splashes only when all of these hold:
    - `localStorage` works;
    - `localStorage.getItem('framori:splash')` is null;
    - `matchMedia('(prefers-reduced-motion: reduce)')` is false;
    - `navigator.webdriver` is not true;
    - the user agent does not match `/HeadlessChrome|Lighthouse|bot|crawl|spider|slurp/i`.
  - When it splashes, it adds `m-splash` to `<html>` and sets `framori:splash` to `'1'`.
- **The lift:**
  - It happens when 650 ms have passed since the boot ran, `DOMContentLoaded` has fired and `document.fonts.ready` has resolved.
  - It happens by 2500 ms after `performance.timeOrigin` at the latest, whatever is pending.
  - It adds `m-splash-out`. 250 ms later it removes `m-splash` and `m-splash-out`, removes `.splash` from the DOM, and dispatches `new Event('splash:done')` on `document`.
  - It starts the 700 ms `m-enter-done` safety timer at the lift, not at boot.
- **Without a splash:** the 700 ms `m-enter-done` timer starts at boot, as today.
- **motion.js:** at the top of `enter()`, if `html.classList.contains('m-splash')`, add a `{ once: true }` `splash:done` listener that calls `enter` and return. Otherwise behave exactly as today.

- [ ] **Step 1: Invoke `design-taste-frontend`, then write the failing test file `tests/splash.test.js`.**
  - The test extracts the `<script id="splash-boot">` text from `index.html`. It runs it in `node:vm` with stubs:
    - `document.documentElement.classList` as a Set-backed object;
    - `document.addEventListener` / `dispatchEvent` / `querySelector`;
    - `document.fonts.ready`;
    - `localStorage`;
    - `matchMedia`;
    - `navigator` with `userAgent` and `webdriver`;
    - `performance` with `now`, `timeOrigin`;
    - fake `setTimeout`.
  - Tests:
    - `test('a first human visit splashes and remembers it')`: the classes include `m-enter` and `m-splash`, and the storage key is `'1'`.
    - `test('a seen visit, reduced motion, webdriver, a headless or crawler agent each skip the splash')`: one assertion per case. Each has `m-enter` and no `m-splash`.
    - `test('storage that throws skips the splash without an error')`: `getItem` throws. The script does not throw, there is no `m-splash`, and `m-enter` is present.
    - `test('the splash lifts by 2.5 s even if the page never finishes loading')`: `DOMContentLoaded` never fires and fonts never resolve. After advancing the fake timers to 2500 ms, `m-splash-out` is present. After 250 ms more, `m-splash` is gone and `splash:done` was dispatched.
    - `test('the safety mark counts from the lift')`: `m-enter-done` is absent at lift + 699 ms and present at lift + 700 ms. Without a splash, it is present at boot + 700 ms.
    - `test('the splash shows only under its class and never takes pointer events while fading')`: `#splash-style` includes `.splash` hidden by default (`display: none`) and shown only under `html.m-splash`. It sets `pointer-events: none` under `.m-splash-out`. It has a `prefers-reduced-motion: reduce` guard.
    - `test('motion.js waits for the splash before the hero entrance')`: `motion.js` text matches `classList.contains('m-splash')` followed by `addEventListener('splash:done'`.
- [ ] **Step 2: Run `npm test`.** Expected: the new tests FAIL (no `#splash-boot`).
- [ ] **Step 3: Write `#splash-boot`, `#splash-style`, the `.splash` markup and the `motion.js` change, to the contract above.**
  - The markup is the brand mark's inline SVG, the same paths as `.brand-mark` in the nav, at about 96 px, on its navy tile, with "Framori" under it (system sans, 800, −0.03em, ink).
  - The look:
    - the canvas ground;
    - the violet photo stands;
    - the coral frame drops onto it to its offset;
    - the mint dot appears last;
    - then a 250 ms fade.
  - Use transform and opacity only, with an ease-out.
  - The `#splash-style` CSS is inline, so it paints before `style.css` arrives.
- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: all pass, including the existing hero-demo test that matches `html.m-enter .demo-shell`.
- [ ] **Step 5: Check it in the built-in browser** on the normal dev server (port 8768) and on `framori-slow`, at 375×812 and 1440×900.
  - Clear `framori:splash` first.
  - The splash plays, lifts and hands over to the hero entrance.
  - A second load shows no splash.
  - On the slow server it lifts by 2.5 s.
  - There are no console errors.
  - The in-app browser is not headless, so it splashes.
- [ ] **Step 6: Run the taste skill's `copy-lint.mjs index.html --kind software`, `consistency.mjs --quick --widths 1440,390` and `gate.mjs`.** Expected: no new FAIL beyond the known 37.

### Task 3: Offline with a network-first service worker

**Files:**
- Create: `sw.js` (repo root), `assets/js/offline.js`, `tests/offline.test.js`.
- Modify:
  - `index.html`: add `<script type="module" src="assets/js/offline.js"></script>` after `scroll-steps.js`.
  - `credits.html`: the same tag, `src="assets/js/offline.js"`.
  - `frame/index.html`: `src="../assets/js/offline.js"`.
  - `scripts/build.mjs`: add `'sw.js'` to `publicFiles`.
  - `scripts/verify.mjs`: add `'sw.js'` and `'assets/js/offline.js'` to `requiredFiles`.
  - `PRIVACY.md`: one line.

**Interfaces:**
- **`sw.js`** is a classic worker script:
  - `const CACHE = 'framori-v1';`
  - `const PRECACHE = [ ... ];`: same-origin paths relative to the root, starting with `'./'`, `'frame/'` and `'credits.html'`.
  - `install`: `caches.open(CACHE).then(c => c.addAll(PRECACHE))`, then `self.skipWaiting()`.
  - `activate`: delete every cache whose name is not `CACHE`, then `self.clients.claim()`.
  - `fetch`: handle only GET requests with an `http(s)` URL.
    1. Fetch from the network. If the response is `ok`, or `type === 'opaque'` (the cdnjs JSZip), put a clone in `CACHE` and return it.
    2. If the network fails, return `caches.match(request, { ignoreSearch: true })`.
    3. If that misses and `request.mode === 'navigate'`, return `caches.match('./')`.
- **`assets/js/offline.js`:** `if ('serviceWorker' in navigator)`, on `window` `load`, call `navigator.serviceWorker.register(new URL('../../sw.js', import.meta.url))`. Catch and `console.warn` a failure. Nothing else.

- [ ] **Step 1: Write the failing `tests/offline.test.js`.**
  - `test('every file the pages load is pre-cached, and every pre-cached file exists')`:
    - Read `PRECACHE` from the `sw.js` text, with a regex over the array's string literals.
    - Collect the local `src`, `href` and `srcset` URLs of `index.html`, `credits.html` and `frame/index.html`, resolved against each page's folder. Skip anything `http(s):`, `#`, `mailto:`, `og:`/`twitter:` meta and `rel="canonical"`.
    - Add the `url(...)` paths in `style.css` and `frame/frame.css`, and the relative `import` targets of `frame/js/*.js` and `assets/js/*.js`.
    - Assert every one is in `PRECACHE`, and every `PRECACHE` entry other than `./` and `frame/` exists on disk.
  - `test('the worker is network first and never caches a failure')`: the `sw.js` text shows `fetch(` before `caches.match(`, and stores a response only when it is `ok` or `opaque`, with the navigate fallback to `'./'`.
  - `test('every page registers the worker, and the landing page still never names jszip')`: the three pages include the `offline.js` tag. `index.html` does not include `jszip`. `PRECACHE` has no `cdnjs` entry.
  - `test('the build ships the worker')`: `scripts/build.mjs` lists `'sw.js'`, and `scripts/verify.mjs` lists `'sw.js'` and `'assets/js/offline.js'`.
- [ ] **Step 2: Run `npm test`.** Expected: the new tests FAIL (no `sw.js`).
- [ ] **Step 3: Write `sw.js`, `offline.js`, the three script tags, and the `build.mjs` and `verify.mjs` entries to the interfaces above.**
  - Add to `PRIVACY.md`, after the Frames line: "After your first visit, this browser keeps a copy of Framori's own pages, scripts and images so the site opens without a connection, plus one flag that the opening animation has played. None of your photos or frames are part of that copy."
- [ ] **Step 4: Run `npm test`, `npm run check` and `npm run build`.** Expected: all pass, and `dist/sw.js` exists.
- [ ] **Step 5: Check offline in the built-in browser.**
  1. Load `http://localhost:8768/`, then `/frame/` (so JSZip is stored), then `credits.html`.
  2. Confirm `navigator.serviceWorker.controller` is set and `caches.keys()` is `['framori-v1']`.
  3. Stop the dev server with `preview_stop`. Reload the landing page, `/frame/` and `credits.html`: each renders.
  4. In `/frame/`, `typeof JSZip === 'function'`.
  5. Navigate to `/nope/`: the landing page renders.
  6. Restart the server.
  7. Edit nothing, reload once online, and confirm the network-first path: the request shows in the server log.
- [ ] **Step 6: Run `npm test` and `npm run check` once more.** Expected: all pass. Record the result in the ledger.
