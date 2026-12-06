# Landing hero: live tool demo

Date: 2026-12-05 · Status: draft for approval · Replaces the "Print studio" hero in `2026-12-05-landing-nav-hero-design.md`

## Intent
The hero should be premium, clean, professional and creative, at the level of Tapik's landing page and the taste skill's bar. It shows **the real Framori tool doing the job**: one org frame landing on a whole batch of event photos.

It must not be a side picture of one framed photo. That would repeat the Example section below it. The hero shows **the batch** (many photos at once). The Example section shows **one photo plus a frame equals the result**.

## Goals, non-goals and anti-goals
- **Goals:**
  - A first screen that says what Framori is, for whom, and one hard fact (up to 100 photos).
  - One main action.
  - The tool visibly working.
  - Colours, shapes and type taken from the logo (`docs/brand/framori-logo-design-system.md`).
- **Non-goals:** the other sections, which get redone one at a time later, and the `/frame/` tool's own look.
- **Anti-goals:**
  - A generic dashboard.
  - A drawn or cartoon photo.
  - A side mockup.
  - Red-orange, serif or brown-black, which are leftovers of Print studio.
  - Violet in the page's own design. Violet stays only inside the logo mark (taste-skill rule).
  - Anything that animates on scroll.

## Approaches considered
- **A: live tool demo** (picked by the user). A centred headline over one window of the real tool, framing a grid of photos.
- **B:** a headline with a cycling event word, plus a band of framed photos. Cheaper, but shows less of how the tool works.
- **C:** the logo at full size (one photo with an offset coral frame). The most on-brand, but it's one photo again, so it would repeat the Example section.

The taste skill's layout picker chose `split` (a picture on the right). That's overridden because the user rejected side mockups. `centred` is the skill's own hero for software built around one window (x.ai, Raycast), and it's the layout used here.

## The design
**Layout:** the taste skill's `centred` hero, exactly one screen tall at 1440×900 and 390×844.

**Copy** (final wording goes through the skill's copy check):
- Small line above the headline: "Free · no signup · works on phone, tablet or laptop"
- Headline: "Frame up to 100 event photos in one go."
- Lead: "Add your org's frame once, pick your photos, then save them to your gallery or send them to Messenger. Nothing gets uploaded."
- Buttons: **Start framing** (primary) and **See an example** (text link). These are the only two actions.

**The window:** a live HTML copy of the tool's own Review step (same labels as `frame/index.html`), not a screenshot.
- **Title bar:** the Framori mark and the step pills **Frames · Photos · Review**, with Review active.
- **Grid:** real event photos (6×2 on desktop, 3×2 on a phone), each in a tile with the logo's diagonal corners.
- **Status line:** "Framed 9 of 12", with a mint dot when all are done. **Save all** is the window's own coral button.

**The loop:**
1. The org frame (`assets/example/example-frame.svg`) drops onto each tile, about 0.25s apart.
2. The counter counts up, the mint "Ready" dot appears and **Save all** lights.
3. It holds for 2.4s, clears and plays again.
4. A small pause button sits in the corner, because the loop runs past 5s.
5. With reduced motion turned on, it shows the finished state and doesn't move.
6. It plays only while it's on screen.

**Ground:** the paper canvas `#f7f3ed`. The window rises out of a faint navy "lit frame" and fades into the page at the bottom of the hero.

**Colour:**
- Navy `#172033` for text and the window's frame.
- Coral `#f76f52` for frame lines, the primary button (navy text on coral, 5.69:1) and focus rings.
- `--coral-dark` for coral text on paper.
- Mint for the one "ready" dot.

**Type:**
- Instrument Sans from the taste skill's list ("design and productivity software, friendly").
- Self-hosted in `assets/fonts/`, so the page makes no third-party font requests, which keeps the privacy promise.
- Headline weight 600 with tight letter-spacing, leaning toward the logo's bold wordmark.
- Instrument Serif and its font files are removed.

**Navbar:**
- The real logo mark plus a sans wordmark, replacing the crop-mark and serif.
- Links: Example · How it works · Privacy.
- A coral **Start framing** button.
- It stays sticky, with a hairline rule.

**Entrance:**
- On load, the copy rises in once, then the window rises in and the loop starts.
- Buttons step up on hover and press in on click, and link underlines draw in, all from the skill's motion layer.

## Photos
- The demo needs 12 different event photos. There are 5 stand-ins now, so 7 more are needed.
- They'd come from Wikimedia Commons through the taste skill's `photos.mjs` search: campus events, org activities, outreach.
- Each is listed on `credits.html`.
- **This needs the user's OK to download.**

## Checks before calling it done
- The taste skill's `copy-lint`, `consistency`, layout `check.mjs` at 1440/1024/820/768/390, `perf`, and the `gate`.
- The project's own `npm run check` and `npm test`.

## Left to the builder
Exact spacing per the `centred` spec, the tile radius values, the loop timing within the ranges above, and which photo sits in which tile (no faces cut by the crop).
