# Landing hero: live tool demo, implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the "Print studio" navbar and hero with the approved centred hero. It shows a live copy of the tool's Review step framing a batch of real event photos, in the logo's navy and coral.

**Architecture:**
- Plain HTML/CSS in `index.html` and `style.css`.
- One small ES module, `assets/js/hero-demo.js`, drives the loop. It's a pure step function plus a thin DOM runner. `assets/` is already copied whole by `scripts/build.mjs`.
- The taste skill's motion layer is copied into `assets/motion/` and loaded on the landing page only.

**Tech stack:** static HTML/CSS/ES modules, node:test. No new npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-05-hero-live-demo-design.md`. The logo system is in `docs/brand/framori-logo-design-system.md`.

## Global constraints
- **Colours:**
  - Navy `#172033` (`--ink`), coral `#f76f52` (`--coral`), coral text `#b9432b` (`--coral-dark`), mint `#7ce3c5`, paper `#f7f3ed` (`--canvas`).
  - Button text on coral is navy, never white.
  - No violet outside the logo mark.
- **Type:** Instrument Sans, self-hosted woff2 in `assets/fonts/`. No request to fonts.googleapis.com at runtime. Headline weight 600. Instrument Serif is removed.
- **Layout:** the taste skill's `centred` hero spec. The hero is exactly one screen at 1440×900 and 390×844. Text is centred, max 880 wide, h1 at most 16ch. The window frame is 1280 wide at 1440, with a mask from 82%.
- **Copy:**
  - Meta line: "Free · no signup · works on phone, tablet or laptop"
  - h1: "Frame up to 100 event photos in one go."
  - Lead: "Add your org's frame once, pick your photos, then save them to your gallery or send them to Messenger. Nothing gets uploaded."
  - Actions: "Start framing" → `frame/`, and "See an example" → `#example`.
- **Demo:**
  - 12 tiles, shown 6×2 at ≥760px and the first 6 as 3×2 below that.
  - The frame lands every 250 ms, the counter reads "Framed N of 12", and the finished state shows the mint dot plus "Ready".
  - It holds 2400 ms, then restarts.
  - It has a pause button and plays only while on screen.
  - With reduced motion turned on, it shows the finished state still.
- **Project rules:** `npm run check` and `npm test` pass. Never commit `.claude/` or `dist/`.

## Review focus
1. **Reduced motion:** every tile framed, "Framed 12 of 12" and Ready showing, nothing moving, and no hidden content.
2. **Phone at 390 and 320:** no sideways scroll, the h1 on at most 3 lines, both buttons 44px tall and full width, and the window not covering the buttons.
3. **Hidden tab or off-screen:** the loop stops, so there's no timer churn, and resumes where it left off.
4. **Pause button:** it toggles `aria-pressed` and its label, and a paused loop stays paused when the hero scrolls back into view.
5. **Images:** a photo that fails to load still leaves a tile with a background colour, never an empty box.

---

### Task 1: Stand-in photos and Instrument Sans
**Files:**
- Create: `assets/photos/photo-<id>-500.webp` ×7, and `assets/fonts/instrument-sans.woff2` (variable wght, Latin).
- Modify: `assets/photos/credits.json` and `credits.html`.
- Delete: `assets/fonts/instrument-serif-400*.woff2`.

- [ ] Search for candidates with `photos.mjs search "<words>" --count 8 --out .tmp-photos`, using the words "student organization event", "university festival", "campus fair", "student volunteers" and "school graduation".
- [ ] Look at each one full size. Keep 7 that are sharp, in plain colour, with no readable logos or signs and no one passed off as staff.
- [ ] Fetch the 7 into `assets/photos/` at 500 wide.
- [ ] Download the Instrument Sans variable woff2 (Latin subset) from the Google Fonts CSS2 API once and store it locally. Keep `OFL.txt`.
- [ ] Rerun `photos.mjs credits`, or add entries by hand in the same format, so `credits.html` lists all 12 photos.

### Task 2: Loop logic (pure function, test first)
**Files:**
- Create: `assets/js/hero-demo.js` and `tests/hero-demo.test.js`.

**Interfaces:**
- Produces `demoStep(state, total) -> state`, where `state = { framed: number, phase: 'framing' | 'hold' }`.
- Produces `statusText(framed, total) -> string`.
- Produces `startHeroDemo(root: HTMLElement) -> void`, the DOM runner.

- [ ] **Write the failing tests:**
  - `demoStep({framed:0,phase:'framing'},12)` → `{framed:1,phase:'framing'}`
  - `demoStep({framed:11,phase:'framing'},12)` → `{framed:12,phase:'hold'}`
  - `demoStep({framed:12,phase:'hold'},12)` → `{framed:0,phase:'framing'}`
  - `statusText(9,12)` === `'Framed 9 of 12'`
  - `statusText(12,12)` === `'Ready · 12 of 12'`
- [ ] Run `npm test` and confirm they fail because the module is missing.
- [ ] **Implement:**
  - `demoStep` and `statusText`.
  - `startHeroDemo`:
    - It sets `.is-framed` on the first N tiles, writes the status text, and toggles `.is-done` on the window.
    - It waits 250 ms between frames and 2400 ms in hold.
    - An IntersectionObserver plays and stops it, and `visibilitychange` stops it.
    - The pause button toggles `aria-pressed`.
    - Under `prefers-reduced-motion: reduce` it renders the finished state and never starts.
  - At the bottom, a guard: `if (typeof document !== 'undefined') { const el = document.querySelector('[data-hero-demo]'); if (el) startHeroDemo(el); }`
- [ ] Run `npm test` and confirm everything passes (32 + 5).

### Task 3: Head, navbar and motion layer
**Files:**
- Modify: `index.html` (head and header) and `style.css` (font-face, tokens, nav).
- Create: `assets/motion/motion.css` and `motion.js`, copied unchanged from the skill.

- [ ] **Head:**
  - Set `<html lang="en" data-type="software" data-motion>`.
  - Add the metas `page-type=software` and `site-kind=software`.
  - Add the skill's `m-enter` head line.
  - Preload `assets/fonts/instrument-sans.woff2`.
  - Load `assets/motion/motion.css` and `assets/motion/motion.js` (defer), plus `<script type="module" src="assets/js/hero-demo.js">`.
- [ ] **Tokens:** `--violet-dark:#7053e5; --mint-dark:#1b7a5e; --sans:"Instrument Sans", "Segoe UI Variable", system-ui, sans-serif;`. Remove `--print-*`, `--vermilion` and `--serif` once nothing uses them.
- [ ] **Navbar:**
  - The `.brand` logo mark (the existing inline SVG) plus the wordmark "Framori" in `--sans` 700.
  - The links stay.
  - `.nav-cta` is coral with navy text; on hover it darkens with navy text kept at ≥4.5:1.
  - The crop-mark SVG and `.wordmark` styles are removed.

### Task 4: Hero markup and CSS
**Files:**
- Modify: `index.html` (replace `section.hero`) and `style.css` (replace the hero and proof blocks).

- [ ] **Markup:**
  - `section.hero[data-enter]` containing the meta line, h1, lead, `.hero-actions` (button plus link), then `.hero-stage` > `.demo-window[data-hero-demo]`.
  - The window has:
    - a bar with the mark and step pills "Frames · Photos · Review" (Review has `aria-current="step"`);
    - `ul.demo-grid` with 12 `li.demo-tile`, each holding an `img` photo plus `img.demo-frame` (the example frame SVG), `alt=""`;
    - a footer with `p.demo-status` (`aria-live="off"`), a mint dot, a `button.button-coral` "Save all" (`tabindex="-1"`, `aria-hidden` on the window) and `button.demo-pause`.
  - The whole window is `aria-hidden="true"` except the pause button, which sits outside the hidden part. The hero visual gets an `aria-label` on the stage: "Framori framing a batch of 12 event photos".
- [ ] **CSS:**
  - Follow the centred spec numbers.
  - Tiles use the logo's diagonal corners (`border-radius: 4px 14px`), a `#d9d3c8` background behind each image, and `aspect-ratio: 4/5`.
  - `.demo-frame` is opacity 0 and scale 1.06; on `.is-framed` it goes to 1 with a 360 ms ease-out.
  - `.is-done` shows the mint dot and lights Save all.
  - The stage fades with `mask-image: linear-gradient(#000 82%, transparent)`.
  - Breakpoints at 760 (3×2, first 6 tiles) and 520 (full-width buttons, 44px).
- [ ] Remove the old `.proof`, `.print`, `.contact`, `.hero-spec` and `frame-drop` rules, and the stand-in photos they alone used, if nothing else references them.

### Task 5: Checks
- [ ] Arm the gate once: `gate.mjs --start index.html --kind software --category "batch photo framing tool" --primary "Start framing"`.
- [ ] Run `copy-lint.mjs index.html --kind software` and fix every FAIL and WARN in the hero.
- [ ] Run `layout/check.mjs` at 1440x900, 1024x768, 820x1180, 768x1024 and 390x844, and `shoot.mjs` at 1440 and 390. Read the screenshots.
- [ ] Run `consistency.mjs` and `perf.mjs`, then `gate.mjs index.html` (at most 3 rounds). Sections below the hero are out of scope for this round: list their FAILs in the report and leave them for the next round.
- [ ] Run `npm run check`, `npm test` and `npm run build`.
- [ ] Mark `docs/superpowers/specs/2026-12-05-landing-nav-hero-design.md` as superseded by the new spec.
