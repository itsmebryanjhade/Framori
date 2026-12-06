# Hero scroll reveal: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The first screen holds only the hero copy. The live demo window peeks at the fold and tilts flat as the page scrolls.

**Architecture:** This is a CSS-only change in `style.css`. A scroll-driven animation (`animation-timeline: scroll(root)`) runs on `.demo-shell`, gated by `@supports` and by `prefers-reduced-motion: no-preference`. The hero loses its fixed height and its clipping.

**Tech stack:** plain CSS, plus a `node:test` check.

**Spec:** `docs/superpowers/specs/2026-12-05-hero-scroll-reveal-design.md`

## Global constraints
- No new script, dependency or build step. `hero-demo.js` and `index.html` are unchanged, except to fix markup if needed.
- **Tilt values:** keyframe `hero-tilt` from `translateY(40px) rotateX(var(--tilt)) scale(.86)` to `none`, with `transform-origin: 50% 0` and `perspective: 1250px`. `--tilt` is 24deg, or 14deg at ≤760px. `animation-range: 0 75vh`.
- Browsers without support, and anyone with reduced motion on, see the window flat.
- `npm run check` and `npm test` pass. Nothing is committed until the user says so.

## Review focus
- **Short laptop (1366×625):** the copy stays whole on the first screen and the window still peeks.
- **Reduced motion:** the window is flat, with no animation.
- **Phones (390, 320):** nothing scrolls sideways, and the tilt doesn't clip the window's corners.
- **Ground:** no visible line where the stage glow ends or where the Example section starts.
- **Wide screens:** the logo-frame lines stop at the first screen and don't run down beside the window.

---

### Task 1: The tagline-first hero and the scroll tilt

**Files:**
- Modify: `style.css`, the hero block (`.hero`, `.hero::before/::after`, `.hero > .wrap`, `.hero-copy`, `.hero-stage`, `.demo-shell`, the 760px and 520px queries)
- Test: `tests/hero-demo.test.js`

- [ ] **Step 1: Write the failing test.** Add `test('the window tilts with the scroll only where supported and motion is allowed')` to `tests/hero-demo.test.js`. It reads `style.css` and asserts that:
  - a block matching `@supports (animation-timeline: scroll())` contains `prefers-reduced-motion: no-preference`;
  - the same block contains `animation-timeline: scroll(root)` and `animation-range: 0 75vh`;
  - `@keyframes hero-tilt` exists;
  - `.hero {` no longer contains `overflow: hidden`.
- [ ] **Step 2:** Run `npm test`. Expected: the new test fails.
- [ ] **Step 3:** Make the CSS changes the spec's Design section lists.
- [ ] **Step 4:** Run `npm test`, then `npm run check`. Expected: both pass.
- [ ] **Step 5:** In the browser, at 1536×730, 1366×625, 1440×900, 1920×950, 1024×768, 820×1180, 390×844 and 320×640, check:
  - the copy on the first screen and the window peeking;
  - the window tilted at scroll 0 and flat after about 75vh of scroll;
  - no horizontal scroll;
  - the Review Focus items above.
- [ ] **Step 6:** No commit. The user commits when they say so.
