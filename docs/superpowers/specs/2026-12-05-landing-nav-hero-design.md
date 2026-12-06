# Landing page: "Print studio" identity, navbar and hero

> **Superseded** by `2026-12-05-hero-live-demo-design.md` and `docs/brand/framori-logo-design-system.md`. The Print studio look was rejected.

Date: 2026-12-05 · Status: approved in chat (direction A, "go ahead and download the photos and font")

## Intent
Framori should have its own identity that looks premium, clean, professional and creative. It must not copy tasteskill.dev's look: no dark gradient, no glass pill and no fake app screen. It should use real photographs instead of drawings. This round covers the navbar and the hero. The other sections follow one at a time.

## The identity: Print studio
Framori puts frames on photos, so the look borrows from a photo lab or print shop.

- **Colours:**
  - Warm paper (`--canvas` #f7f3ed).
  - Near-black ink (`--print-ink` #1b1916).
  - One vermilion (`--vermilion` #c2341a). It's the colour of crop marks and print stamps.
  - Secondary text in `--print-soft` (#5c5650).
  - All text pairs are at least 4.5:1. Vermilion on paper is 5.0:1.
- **Type:**
  - Instrument Serif (OFL, self-hosted in `assets/fonts/`) for display headlines.
  - The existing system sans for everything else.
  - No font is loaded from a third party, which keeps the privacy promise.
- **Details:**
  - Thin crop-mark corners and hairline rules.
  - Square-ish corners (3px) on buttons.
  - A film contact strip with frame numbers.
  - The logo is a vermilion crop-mark beside a serif wordmark.

## Navbar
- A sticky paper bar with a hairline rule under it.
- It holds the wordmark, the links (Example, How it works, Privacy) and an ink "Start framing" button that turns vermilion on hover.
- On phones it shows the wordmark and the button only.

## Hero
- **Copy:** "Free · no signup · phone, tablet or laptop", then the serif headline "Frame your event photos *in one go.*" with the italic part in vermilion. After that come the lead sentence, the ink "Start framing" button, a "See an example" link with an underline that draws in, and a small spec row (Photos: Up to 100 · Files: JPG, PNG, WebP · Uploads: None).
- **Picture:**
  - One large print of a real event photo with the example frame on it, surrounded by crop marks.
  - Beside it, a dark film contact strip with three more framed event photos, numbered 02–04.
  - On phones the strip runs as a row under the print.
- **Motion:** this plays once on load. The copy rises in, the crop marks appear, and then the frame drops onto the main print and onto each strip photo in turn. With reduced motion turned on, the page rests in its finished state.

## Photographs
- These are stand-ins from Wikimedia Commons (CC BY / CC BY-SA). They're stored in `assets/photos/`, with their credits in `assets/photos/credits.json` and on `credits.html`, which the footer links to.
- Replace them with the org's own event photos when they're available.

## Not in this round
The example, how-it-works, privacy and footer sections. The footer and the tool page still use the old brand mark.
