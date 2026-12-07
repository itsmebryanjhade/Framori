# Landing page: a frame lands, on load and as you scroll

Date: 2026-12-07 · Status: draft for approval · Size: a small change

## Intent
The user wants the landing page to feel premium the moment it loads or refreshes, and as you scroll. Today the load entrance is easy to miss: the headline rises word by word and the demo window settles, in about a second. The middle of the page, How it works and Privacy, doesn't move at all, so the page goes still between the hero and the closing scene.

The page gets one signature move, **a frame landing on a photo**, because that is what Framori does and the closing scene already uses it. Repeating one gesture makes the page feel designed, not decorated.

## Goals
1. **Load and refresh:** thin coral corner marks, like a camera viewfinder, draw in around the hero's words. Then the existing word-by-word rise plays, and the demo window settles. It plays once, in about 1.2s in all.
2. **How it works, tied to the scroll:** the three cards come in one after another as the section scrolls into view.
   - Card 1: the frame slides in.
   - Card 2: the fan of three photos spreads open from a stack.
   - Card 3: the frame drops onto the photo from about 110% and settles with a small bounce, the same move as the closing scene.
3. **Privacy, tied to the scroll:** the demo window rises into place once.
4. Scrolling back up plays each move in reverse, the way the window tilt and the closing scene already do.

## Non-goals
- No change to the window tilt, the closing scene or the footer.
- No fade-up on every block, no parallax, and no new pinned section.
- No new library, framework or build step.

## Anti-goals: it fails if
- Any text or button is hidden when the browser can't run the animation. Everything shows, still, by default.
- Anything moves for a visitor who has reduced motion turned on.
- The page jumps, or the hero's words shift once they are placed.
- A phone stutters while scrolling.

## Approaches
- **A. Follow the scroll (picked by the user).** CSS scroll-driven animation (`animation-timeline: view()`), like the existing window tilt. It needs no script and moves under the thumb. Browsers without it (older Safari, Firefox if still unsupported) show the cards still.
- **B. Play once when it appears.** A small IntersectionObserver script adds a class, and CSS transitions play. It works in every browser, but it doesn't follow the scroll, so it would feel apart from the tilt and the ending. Not picked.
- The load entrance runs on a timer either way, since nothing has scrolled yet. It extends the existing entrance in `assets/motion/motion.js` and `motion.css` (`html.m-enter`, `.hero[data-enter]`).

## Constraints
- **Brand:** coral `--coral` for the corner marks, and the logo's diagonal-corner shapes. No violet on anything that moves.
- **Same guards as the tilt:** `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`.
- **Project rules:** the taste skill (`design-taste-frontend`) runs before building. Its `copy-lint.mjs`, `consistency.mjs` and `gate.mjs` run before the page is called done. `npm test` and `npm run check` must pass.
- **Checks:** string tests in `tests/landing.test.js`, in the style of the existing ones. A browser check at 360, 390, 768, 1024 and 1440 wide, and 844×390, with the edge check from the margin audit.

## Left to the builder
- The exact scroll ranges, durations and easing, within the feel above.
- The size and thickness of the corner marks, and whether they stay or fade once drawn.
- How far the fan spreads, and the bounce's exact overshoot (the closing scene uses 0.97).
