# Landing frame motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The landing page repeats one move, a frame landing on a photo:
- on load, coral viewfinder corners draw in around the headline;
- as you scroll, the three How it works pictures play their step;
- the privacy window rises.

**Architecture:** CSS only, in `style.css`.
- The load corners are an `h1::before` animation. It starts when `assets/motion/motion.js` marks the hero `.is-entering`, and it is skipped when motion.js marks it `.is-still`.
- The scroll moments use named view timelines (`view-timeline` / `animation-timeline`), in the same pattern as the footer rise at `style.css:1980`.
- Everything sits under `@supports (animation-timeline: view())` and `prefers-reduced-motion: no-preference`. With neither, the page shows the rest state.

**Tech Stack:** Plain CSS. String tests run with `node --test`. Browser checks run in the preview "framori-alt" on port 8768.

**Spec:** `docs/superpowers/specs/2026-12-07-landing-entrance-scroll-design.md`

## Global Constraints
- No new script, library, build step or npm dependency. `index.html` and `motion.js` stay unchanged.
- Colour: coral `var(--coral)` for the corners. No violet on anything that moves.
- Nothing moves under `prefers-reduced-motion: reduce`, and nothing moves without `animation-timeline` support. In both cases text and pictures show at rest.
- No layout shift. Animate `transform`, `scale`, `opacity` and `background-size` on a pseudo-element only.
- The window tilt (`.demo-shell`), the hero wall drift, the close scene and the footer stay as they are.
- `npm test` and `npm run check` pass.
- No Claude attribution in commits. Commit only when the user asks.

## Review Focus
1. **Reload halfway down the page.** motion.js marks the hero `.is-still`, so the corners must not play. A `:not(.is-still)` selector covers this, and Task 1 tests it.
2. **A page opened at `#privacy` or `#how-it-works`.** The scroll moments must show their in-range state at once, with no blank card. `fill-mode: both` plus range-based progress covers this. Check it in the browser in Task 3.
3. **A phone in one column.** Each card is its own timeline, so the stagger offsets must not leave card 3 half-played when it sits fully on screen. Every range must end at or before `cover 50%`, and Task 2 tests that.
4. **The late safety path.** When `m-enter-done` passed before motion.js ran, motion.js adds `is-entered` after 1150ms with no `is-entering`. The corners then draw at that moment. This is accepted: they play once, late.
5. **The base state stays visible.** Every base rule outside the guards must leave elements at full opacity with no transform. The `h1::before` is the exception: it is invisible at rest.

---

### Task 0: Taste skill first
- [ ] **Step 1:** Invoke `design-taste-frontend`, as `CLAUDE.md` requires before landing design work.
- [ ] **Step 2:** Read its `references/motion.md`. Record in the ledger any rule that conflicts with this plan, with a ruling (the spec wins on what moves).
- [ ] **Step 3:** Skip dealing a hero or palette: the page exists, and its colours come from the logo.

### Task 1: Viewfinder corners on load

**Files:**
- Modify: `style.css`. Put the rule after `.hero h1` (around line 445), and the keyframes next to it.
- Test: `tests/landing.test.js`

**Interfaces:**
- Consumes the hero classes set by motion.js:
  - `.is-entering` (the entrance is playing);
  - `.is-entered` (the entrance is done);
  - `.is-still` (the entrance was skipped).
- Produces `@keyframes hero-viewfinder`.

- [ ] **Step 1: Write the failing test**

```js
test('on load, coral viewfinder corners draw in around the headline once, and never when the entrance is skipped', async () => {
  const css = await page('style.css');
  assert.match(css, /\.hero h1 \{[^}]*position: relative;/);
  const base = css.slice(css.indexOf('.hero h1::before {'), css.indexOf('}', css.indexOf('.hero h1::before {')));
  assert.match(base, /var\(--coral\)/);
  assert.match(base, /opacity: 0;/, 'invisible at rest: no script or a skipped entrance shows no corners');
  assert.match(base, /pointer-events: none;/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.hero:is\(\.is-entering, \.is-entered\):not\(\.is-still\) h1::before \{[^}]*animation: hero-viewfinder/);
  assert.match(css, /@keyframes hero-viewfinder \{/);
});
```

- [ ] **Step 2:** Run `node --test tests/landing.test.js`. Expected: FAIL on the new test only.
- [ ] **Step 3: Implement the rules.**
  - Add `position: relative;` to `.hero h1`.
  - Add `.hero h1::before`:
    - `content: ""`, `position: absolute`, `inset: -0.22em -0.4em`, `pointer-events: none`, `opacity: 0`;
    - `--arm: clamp(14px, 0.32em, 30px)` and `--line: 2px`;
    - eight `linear-gradient(var(--coral) 0 0)` layers with `no-repeat`: two per corner, a horizontal arm `var(--arm) var(--line)` and a vertical arm `var(--line) var(--arm)`, at `top left`, `top right`, `bottom left` and `bottom right`.
  - Add the guarded rule exactly as the test reads:

    ```css
    @media (prefers-reduced-motion: no-preference) {
        .hero:is(.is-entering, .is-entered):not(.is-still) h1::before {
            animation: hero-viewfinder 1300ms cubic-bezier(.22, 1, .36, 1) both;
        }
    }
    ```

  - Write `@keyframes hero-viewfinder`:
    - 0%: `opacity: 1`, `scale: 1.08`, every `background-size` at 0 along its arm (`0 var(--line)` or `var(--line) 0`);
    - 35%: arms at full length;
    - 55%: `scale: 1` (the frame has landed);
    - 75%: `opacity: 1`;
    - 100%: `opacity: 0`, so it clears and leaves the headline clean.
  - The animation name never changes between `.is-entering` and `.is-entered`, so the animation keeps running across that swap.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Check in the browser at 1440 wide and at 390×844. Reload, and screenshot about 300ms in: the corners hug the two headline lines and nothing moves the layout. Under emulated reduced motion, or after a reload scrolled below the hero, no corners show.

### Task 2: How it works follows the scroll

**Files:**
- Modify: `style.css`. Add one block after `.how-fan img:nth-child(2)` (around line 1160), with its keyframes.
- Test: `tests/landing.test.js`

**Interfaces:**
- Produces `view-timeline: --how block` on `.how-visual`.
- Produces `@keyframes how-frame-in`, `how-fan-spread` and `how-drop`.

- [ ] **Step 1: Write the failing test**

```js
test('how it works plays each step as its card scrolls in, only where scroll timelines exist and motion is welcome', async () => {
  const css = await page('style.css');
  const start = css.indexOf('.how-visual {\n            view-timeline: --how block;');
  assert.ok(start > 0, 'each picture panel is its own view timeline');
  const block = css.slice(css.lastIndexOf('@supports (animation-timeline: view())', start), css.indexOf('@keyframes how-frame-in'));
  assert.match(block, /@media \(prefers-reduced-motion: no-preference\)/);
  assert.match(block, /\.how-frame img \{[^}]*animation-name: how-frame-in;/);
  assert.match(block, /\.how-fan img:nth-child\(-n \+ 2\) \{[^}]*animation-name: how-fan-spread;/);
  assert.match(block, /\.how-result img \+ img \{[^}]*animation-name: how-drop;/);
  for (const [, end] of block.matchAll(/animation-range: [^;]* cover (\d+)%;/g)) assert.ok(Number(end) <= 50, `each step is done by the time its panel is half on screen, got cover ${end}%`);
  assert.match(css, /@keyframes how-drop \{[^}]*scale\(1\.1\)[\s\S]*?scale\(0\.97\)/, 'the frame drops from 110% and dips to 0.97, as in the close');
  assert.match(css, /@keyframes how-fan-spread \{\s*from \{/, 'from a stack to the fan the base rules already set');
});
```

- [ ] **Step 2:** Run `node --test tests/landing.test.js`. Expected: FAIL on the new test only.
- [ ] **Step 3: Implement the block.** Use the footer's structure: `@supports (animation-timeline: view()) { @media (prefers-reduced-motion: no-preference) { ... } }`. Inside it:
  - `.how-visual { view-timeline: --how block; }`
  - `.how-frame img, .how-fan img:nth-child(-n + 2), .how-result img + img`: `animation-timeline: --how`, `animation-fill-mode: both`, `animation-timing-function: cubic-bezier(.22, 1, .36, 1)`.
  - `.how-frame img`: `animation-name: how-frame-in; animation-range: entry 10% cover 30%;`
  - `.how-fan img:nth-child(-n + 2)`: `animation-name: how-fan-spread; animation-range: entry 20% cover 38%;`
  - `.how-result img + img`: `animation-name: how-drop; animation-range: entry 30% cover 46%; animation-timing-function: linear;` The keyframes carry the overshoot.
  - Keyframes:
    - `how-frame-in`: `from { transform: translateY(-104%); }`. The panel's `overflow: hidden` clips it, so the frame slides into its checkerboard tile.
    - `how-fan-spread`: `from { transform: none; }`. It ends at each image's base `transform`, so the two back photos spread out from under the front one.
    - `how-drop`: `0% { opacity: 0; transform: scale(1.1); } 70% { opacity: 1; transform: scale(0.97); } 100% { transform: none; }`.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Check in the browser at 1440, 1024, 768 and 390. Scroll slowly through the section:
  - the three steps play in order, and play back in reverse on the way up;
  - at rest, the pictures match the screenshots from before the change;
  - nothing pokes outside the panels.

### Task 3: The privacy window rises

**Files:**
- Modify: `style.css`. Add the block after the `.privacy-window` rules (around line 1597), with its keyframes.
- Test: `tests/landing.test.js`

**Interfaces:**
- Produces `view-timeline: --privacy block` on `.privacy-stack`.
- Produces `@keyframes privacy-rise`.

- [ ] **Step 1: Write the failing test**

```js
test('the privacy window rises into place as it scrolls in, then stays put', async () => {
  const css = await page('style.css');
  const at = css.indexOf('.privacy-stack {\n            view-timeline: --privacy block;');
  assert.ok(at > 0);
  const block = css.slice(css.lastIndexOf('@supports (animation-timeline: view())', at), css.indexOf('@keyframes privacy-rise'));
  assert.match(block, /prefers-reduced-motion: no-preference/);
  assert.match(block, /\.privacy-window \{[^}]*animation: privacy-rise linear both;[^}]*animation-timeline: --privacy;[^}]*animation-range: entry 0% cover (\d+)%;/);
  assert.match(css, /@keyframes privacy-rise \{\s*from \{[^}]*translateY\(/);
});
```

- [ ] **Step 2:** Run `node --test tests/landing.test.js`. Expected: FAIL on the new test only.
- [ ] **Step 3: Implement the block.**
  - Same guard structure as Task 2.
  - `.privacy-stack { view-timeline: --privacy block; }`
  - `.privacy-window { animation: privacy-rise linear both; animation-timeline: --privacy; animation-range: entry 0% cover 35%; }`
  - `@keyframes privacy-rise { from { opacity: 0; transform: translateY(56px) scale(0.97); } }`. The stack's back card stays still, so the window rises onto it.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Check in the browser at 1440 and 390. Scroll into Privacy: the window rises and lands on the peeking card. Open `/#privacy` directly: the window is in place, not blank.

### Task 4: Whole-page checks and finish
- [ ] **Step 1:** Run `npm test` and `npm run check`. Expected: both pass.
- [ ] **Step 2: Reduced motion.** Emulate it in the preview with a `matchMedia` override, or by checking computed `animation-name` with JS. Expected: `animation-name` is `none` on `.how-frame img`, `.privacy-window` and `.hero h1::before`, and everything is visible.
- [ ] **Step 3: Phone smoothness.** At 390×844, scroll the whole page and check the console for errors. Read `getAnimations()` on the animated elements to confirm they use transform and opacity only.
- [ ] **Step 4: Edges.** At 360, 390, 768, 1024, 1440 and 844×390, re-run the content-box edge check from the margin audit on the How it works and Privacy sections. Expected: no new overflow.
- [ ] **Step 5: Taste checks.** Run `copy-lint.mjs index.html --kind software`, `consistency.mjs` and `gate.mjs index.html` from `~/.claude/skills/design-taste-frontend/scripts/`. Fix what this change caused. List what was already there in the report.
- [ ] **Step 6:** Stop and report to the user with screenshots. Commit only when the user asks: no Claude lines, and never `.claude/` or `dist/`.
