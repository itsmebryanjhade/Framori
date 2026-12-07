# Landing load: refresh fix, first-visit splash, offline

> **Update (2026-12-07):** the owner dropped part 3 (offline): visitors will not use the site offline. The worker, offline.js and their tests were removed before any commit. Part 1 stands. Part 2 changed on the owner's word: the splash plays on every load, refreshes too (still not under reduced motion, nor when the page starts later than 1.5 s); no flag is stored.

Date: 2026-12-07. Branch: `feat/landing-motion`, on top of the landing motion work.

## Why

The owner says the landing page "glitches" when it is refreshed. It looks unfinished because there is no loading moment. They want it to look professional: a branded splash first, then the landing page. They also want the site to keep working when a refresh happens with no signal.

## Goals

1. **A refresh never jumps.**
   - A refresh anywhere on the landing page, at the top or mid-page, on a slow phone connection, shows no element snapping after first paint.
   - The hero entrance itself is exempt.
2. **A first-visit splash.**
   - The first time someone opens the landing page on a device, a short splash of the Framori mark plays, then gives way to the page and its hero entrance.
3. **Offline.**
   - After one visit online, the landing page, the frame tool and the credits page all open and work with no signal, including the ZIP download.

## Non-goals

- A splash on every refresh, or on `/frame/` and `credits.html`.
- Working offline on the very first visit. That cannot be done.
- An install prompt, PNG app icons, background sync or push notifications.

## Anti-goals (failure even if it "works")

- A splash that can trap the page. This covers a slow network, a script that fails, storage that is blocked, and JavaScript that is off. The page must always come through.
- Returning visitors seeing their first content later than today.
- Visitors stuck on an old version of the site after a release.

## Constraints

- Static HTML, CSS and ES modules only: no build step, no npm dependency. JSZip 3.10.1 from cdnjs stays the only library.
- `npm test` and `npm run check` pass. `scripts/build.mjs` and `scripts/verify.mjs` know every new public file.
- The look comes from the logo (`docs/brand/framori-logo-design-system.md`):
  - navy `#172033`, violet photo `#7c5cff`, coral frame `#f76f52`, mint dot `#7ce3c5`, canvas `#f7f3ed`;
  - no coral-to-violet gradients.
- Reduced motion means no splash and no movement.

## Approaches considered

**Loading (the owner picked B):**
- **A. Fix the snap only.** Fastest, but no branded moment.
- **B. Fix the snap, plus a splash on the first visit only.** The brand moment happens once, and repeat visits stay fast.
- **C. A splash on every load.** The most "app-like", but every visit waits and Google scores the page lower.

**Offline (my call):**
- **Service worker, network first (chosen).**
  - Online, the site always loads the newest files, then keeps a copy.
  - Offline, it serves the copy.
  - No version to bump per release, so it can never serve a stale site while online.
  - It gives no speed gain online.
- **Service worker, cache first with a version number.** Faster on repeat visits. But every release must bump the version, or visitors keep the old site. That is too easy to forget with no build step.
- **No service worker.** Nothing works offline.

## The design

### 1. The refresh fix (do first)

- Reproduce on a throttled connection (Slow 4G), refreshing at the top and mid-page, at 375px and 1440px.
- Write down each visible snap and fix each at its cause.
- Likely causes, from reading the code (not yet seen):
  - The head line's `html.m-enter` draws the hero window tilted until `hero-demo.js` runs.
  - The How it works and Privacy pictures draw at rest (`--entry` unset means 1) until `scroll-steps.js` runs. If the page restores mid-way, both snap.
  - The browser restores the scroll position after images load.
  - The font swap.
- This fix stands alone: repeat visitors never see the splash, so the splash must not be what hides the glitch.

### 2. The splash (landing page only)

- **Look:**
  - The canvas ground `#f7f3ed`, which is also the manifest's `background_color`, with the navy logo tile at about 96px centred and "Framori" under it (system sans, 800, −0.03em).
  - It plays the mark's own story, the same idea as the landing motion: the violet photo sits there, the coral frame drops onto it to its +3/−5 offset, and the mint dot appears.
  - Then the splash fades out, about 250ms, and the hero entrance plays.
- **Time:** about 650ms of mark, then the fade.
  - It leaves once both are true: its mark has played, and the page is ready (DOM parsed and the font loaded).
  - It always leaves by 2.5s after navigation starts, whatever is still loading.
- **First visit:**
  - A localStorage key (for example `framori:splash`) is set when the splash plays.
  - If storage throws (private mode, blocked), skip the splash. Otherwise it would play on every visit.
  - It is skipped for automated visits, the same way `motion.js`'s `shot()` already skips the entrance for HeadlessChrome. That covers `navigator.webdriver`, HeadlessChrome, Lighthouse and crawler user agents. Every lab test and crawler starts with fresh storage, so it would otherwise always measure the splash. The page content is the same either way (my call).
- **Never traps:**
  - Its markup sits at the top of `<body>`, and its CSS and control script sit inline in `<head>`.
  - It paints before `style.css` arrives and depends on no module file.
  - It shows only when the inline head script adds its class, so with JavaScript off it never appears.
  - The 2.5s cap is a timer in that same inline script.
- **Access:**
  - The splash is `aria-hidden`, and the page under it stays in the reading and tab order.
  - It does not take pointer events while it fades.
- **The hero entrance:**
  - It must play after the splash lifts, not hidden under it.
  - The head line's 700ms safety mark (`m-enter-done`) counts from when the splash lifts.
  - Requirement: the hero words are never hidden for longer than the splash plus 700ms.

### 3. Offline

- **The worker:** `sw.js` at the site root (scope `/`).
  - A small module, `assets/js/offline.js`, registers it on all three pages. It does nothing where service workers are not supported.
- **Install:**
  - It pre-caches the site's own files only: the three pages (`./`, `frame/`, `credits.html`), the CSS, every page script, the fonts, the favicon, the manifest and the landing photos (about 1.2 MB).
  - The landing page stays off cdnjs (`verify.mjs` keeps it that way). JSZip is stored when `/frame/` loads it: the fetch handler stores any successful response, an opaque one included.
  - So the ZIP download works offline after the tool has been opened once online (my call).
- **Fetch:** network first for every GET.
  - A response that works is stored, then returned.
  - If the network fails, serve the stored copy.
  - A page request with no stored copy gets the stored landing page.
- **Activate:** delete caches with other names, and claim open pages.
- **Release:**
  - `build.mjs` copies `sw.js`, and `verify.mjs` requires it.
  - A test checks that every file in the pre-cache list exists. It also checks that every local file the three pages and `style.css` load is on the list.
- **Privacy note:**
  - `PRIVACY.md` gains a short line: the browser keeps a copy of the site's own files, plus one "splash seen" flag, for offline use. Nothing about the visitor's photos is stored there (my call).
  - The landing page's "What Framori keeps" panel lists user data and stays as it is.

## Left to the builder

- The exact splash timings and easing, within the limits above.
- How the splash and `motion.js` hand over the entrance.
- The cache name, and how the pre-cache list is laid out.
- A network timeout for "connected but no data" (lie-fi). None by default.
