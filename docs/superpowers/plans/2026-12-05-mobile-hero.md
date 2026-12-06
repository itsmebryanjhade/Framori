# Phone hero: the demo becomes the phone tool. Implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Under 760px the hero demo reads as the tool's Review screen on a phone, and the phone hero loses its empty top and its long gap.

**Architecture:** The same demo markup gains a heading block and a bottom bar, both hidden above 760px. `hero-demo.js` writes the status to every status line and the framed share to `--framed`. The phone look is CSS in the existing `@media (max-width: 760px)` and `(max-width: 520px)` blocks.

**Tech Stack:** Plain HTML, CSS and ES modules; `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-05-mobile-hero-design.md`

## Global Constraints
- No new library, build step or photo; `npm test` and `npm run check` pass.
- Laptop and tablet (above 760px) look unchanged.
- Copy: "Review &amp; save", "Tap a photo to fix its crop.", "Save all", status "Framed N of 4" then "Ready · 4 of 4".
- Nothing is committed until the user says so (standing rule in this project), so the plan has no commit steps.

## Review Focus
- The phone status must count 4 (only the tiles on screen), not 12: `shown()` already does this; checked in the browser at 390px.
- Reduced motion: the still frame shows all 4 framed, the line full, and Save all coral (`finish()` renders).
- Rotating a phone to landscape (wider than 760px) shows the laptop demo, with no phone parts left visible.
- The new parts sit inside the `aria-hidden` window, so screen readers hear nothing new.

---

### Task 1: The phone parts of the demo

**Files:**
- Modify: `index.html` (inside `.demo-window`): a `.demo-head` after `.demo-bar`, and a `.demo-foot` after `.demo-grid`.
- Modify: `assets/js/hero-demo.js`
- Test: `tests/hero-demo.test.js`, `tests/landing.test.js`

**Interfaces:**
- Produces: `framedShare(framed: number, total: number): number`, from 0 to 1, and 0 when `total` is 0. Markup: `.demo-head > strong + span`; `.demo-foot > .demo-progress > i`, `.demo-status > .demo-dot + .demo-status-text`, `.demo-save`. CSS variable `--framed` on `.demo-window`.

- [ ] **Step 1: Write the failing tests.**
  - `framedShare(2, 4) === 0.5`, `framedShare(4, 4) === 1`, `framedShare(0, 0) === 0`.
  - A landing test: the demo window holds `<strong>Review &amp; save</strong>`, "Tap a photo to fix its crop.", a `class="demo-progress"`, and two each of `demo-status-text` and `demo-save`.
- [ ] **Step 2: Run `npm test`.** Expected: these fail.
- [ ] **Step 3: Add the markup.** In `startHeroDemo`, the status is written to every `.demo-status-text`, and `render()` sets `--framed` from `framedShare`.
- [ ] **Step 4: Run `npm test`.** Expected: all pass.

### Task 2: The phone look

**Files:**
- Modify: `style.css` (base: hide `.demo-head` and `.demo-foot`; the 760px and 520px blocks)
- Test: `tests/landing.test.js`

- [ ] **Step 1: Write the failing test.** `style.css` has `.demo-head` and `.demo-foot` set to `display: none` outside media queries, and shows them inside `@media (max-width: 760px)`.
- [ ] **Step 2: Run `npm test`.** Expected: it fails.
- [ ] **Step 3: Write the CSS.**
  - **Under 760px:**
    - a 2-column grid with tiles 5 and up hidden;
    - the bar's status and Save all hidden;
    - `.demo-steps` shown as three dots, with the label "Review" only;
    - the heading block;
    - the foot: the progress line `scaleX(var(--framed))`, then the status, then a full-width Save all.
  - **Under 520px:**
    - the words start under the header: `.hero-copy` drops its centring `min-height`, with fixed padding;
    - the button is a little shorter;
    - `.hero-stage`'s bottom padding is about half.
- [ ] **Step 4: Run `npm test` and `npm run check`.** Expected: all pass.
- [ ] **Step 5: Check in the browser.**
  - At 390×844: the first screen shows the words, the button, and the demo's bar, heading and the start of the prints; the frames land; it reads "Ready · 4 of 4" with Save all coral.
  - At 1280 wide: the demo is unchanged, and so is landscape above 760px.
