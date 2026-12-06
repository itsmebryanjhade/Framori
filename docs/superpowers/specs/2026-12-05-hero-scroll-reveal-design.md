# Landing hero: tagline first, the live window tilts flat as you scroll

Date: 2026-12-05 · Status: approved in chat ("Yes, go CSS-only")

## Intent
The user wants the first screen cleaner and more premium, the way tasteskill.dev does it: the first screen holds only the words and the buttons, and the product appears as you scroll, with a smooth animation tied to the scroll. The page should read as one continuous scroll with no hard edges between sections.

## How tasteskill.dev does it (looked at on 2026-12-05)
- The hero's first screen holds a pill, the h1, a lead line and two buttons. The mockup's top edge sits at the fold.
- The mockup frame starts at `translate(0, 40px) rotateX(26deg) scale(.84)`. Its transform origin is the top centre and the perspective is 1250px. It flattens to `none` in step with the first ~600px of scroll. Nothing is pinned.
- One long gradient runs behind the hero, so the ground changes colour as you scroll, with no section line.

## Goals
- First screen: the pill, the h1 ("Frame up to 100 event / photos in one go."), the lead and the buttons, centred in the screen below the header. The window's top bar peeks at the foot of the screen (about 80px) as a preview, and the words sit centred between the header and that bar, with equal gaps (settled in chat after trying a 56px peek and a fully hidden window).
- **The tilt:** the demo window starts tilted back like a laptop lid and flattens to straight and full size as it rises, coming flat when its middle reaches the middle of the screen, tied to the scroll position.
- The window is no longer clipped by the hero's height. Both rows of photos show (six on phones, as now).
- **No hard edges:** the coral backlight swells behind the window and fades out above and below it into the canvas ground. The Example section follows with no line between them.
- **The logo-frame lines** (`.hero::before` and `::after`, screens 1240px and wider) stay around the first screen only.

## Non-goals and anti-goals
- **Not tasteskill's look:** no dark-to-orange gradient, since that look was turned down earlier.
- **No added script or dependency.** `hero-demo.js` stays as it is: its loop already plays only while the window is in view.
- **Nothing pins in place** and the scroll is never hijacked.
- **Anti-goal:** a page that jumps, or a first screen that shows a window cut off in the middle.

## Approaches
1. **CSS scroll-driven animation (picked).** `animation-timeline: view()` on `.demo-shell` with `animation-range: entry calc(var(--peek) + 40px) cover 50%`: fully tilted where it first peeks, flat once its middle reaches the screen's middle (changed in chat from `scroll(root)` over `0 75vh`). It needs no JavaScript and runs off the main thread, so it's the smoothest. Chrome, Edge and Safari 26 animate. Other browsers show the window flat. It sits inside `@supports (animation-timeline: scroll())` and `@media (prefers-reduced-motion: no-preference)`.
2. **About 20 lines of JS** that write the scroll progress to a CSS variable. It works in every browser, but it adds a scroll listener and a test. Not picked.
3. **A one-time reveal on entering view.** This isn't tied to the scroll, which is the thing the user asked for. Dropped.

## Design
- **`.hero`:**
  - drops `height: 100svh` and `overflow: hidden`, and keeps the soft top light;
  - `.hero-copy` gets `min-height: calc(100svh - 68px - var(--stage-top) - 40px - var(--peek))`, with its top padding raised by `var(--stage-top) + 40px` so the gaps above and below the words are equal.
- **`.hero-stage`:**
  - no fixed height, `container-type` or mask on the stage itself;
  - `perspective: 1250px`;
  - its padding leaves room for the glow under the window.
  - **The backlight:** a `::after` pseudo-element (`z-index: -1`) holds the existing radial coral glow, masked to fade at the top and the bottom.
  - **The grain:** `::before` keeps the grain, under the same mask.
- **`.demo-shell`:** width `min(100%, 1000px)` replaces the `cqh` sizing.
  - **The tilt itself:** with transform origin `50% 0`, a `hero-tilt` keyframe goes from `translateY(40px) rotateX(var(--tilt)) scale(.86)` to `none`.
  - **`--tilt`:** 24deg on wide screens, 14deg at 760px and below.
- **The pause button** sits inside `.demo-shell`, so it tilts with the window.
- **The logo-frame lines** get a fixed `height: calc(100svh - 40px)` instead of `bottom: 0`.
- **The motion layer's entrance** (`data-enter-media` animates `scale`) stays. It composes with the transform.

## Left to the builder
- The glow's size, judged at 1536×730, 1366×625, 1440×900, 1920×950, 1024×768, 820×1180, 390×844 and 320×640.

## Later change: the photo wall (approved in chat, "Blurred photo wall")
- The logo-frame lines behind the first screen are removed.
- **The photo wall:** twelve of the demo's own event photos (no new downloads) are scattered as tilted prints at the screen's edges, behind the words, never under the floating header (picked in chat over 6 prints, a film light leak, bokeh lights and moving photo columns).
  - They are out of focus (blur 4–16px), at 0.6 opacity, and fade toward the middle.
  - They start at screens 1180px wide; narrower screens keep the plain ground.
- **Clearance:** each print keeps its place by the screen edge unless that would reach the headline (about 10 of its font sizes wide), then it moves out. `--h1` on `.hero` holds the headline size for this.
- **On scroll:** the prints drift apart and fade over the first 55vh of scroll, behind the same `@supports` and reduced-motion gate as the tilt.
