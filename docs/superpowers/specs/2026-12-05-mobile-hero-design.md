# Landing hero on phones: the demo becomes the phone tool

Date: 2026-12-05 · Status: approved in chat ("Yes, build it"), built

## Intent
On a laptop the hero's demo reads as the real app: steps, a status, Save all, and twelve prints getting the frame. On a phone the same demo shrinks to a plain 3 by 2 grid of tiny prints, with no app around them, and the frame's text can't be read. Phone visitors should see the screen they will actually use: the tool's Review screen on a phone. The first screen should also stop looking empty at the top.

## Approaches
- **Restyle the same demo under phone width (picked in chat).** One demo, one script. The laptop look is untouched. A few small parts that laptops never show are added to it.
- **A separate phone demo.** More freedom, but the demo is written twice and has to be kept in step for good.
- **A drawn phone around the demo.** Dropped: the visitor is already holding a phone, and a phone inside a phone looks like a toy.

## The phone demo (under 760px)
Laid out like the tool's Review screen (`frame/`, step Review):
- **Top bar:** the Framori mark and name, then three step dots with "Review" (Frames and Photos done). The pause button stays at the top right.
- **Heading:** "Review & save", then "Tap a photo to fix its crop." This is the tool's own copy.
- **Prints:** 2 columns, 4 prints, so each is about twice as wide as now and the frame's text reads. Frames land one by one, as they do now.
- **Bottom bar:**
  - A thin progress line fills as the prints get framed, with "Framed 2 of 4" beside it, then "Ready · 4 of 4".
  - Under it, a full-width "Save all" button: muted while framing, coral when ready, as on the laptop.
- **Unchanged:** the loop, the pause button, the reduced-motion still frame, the coral glow behind the window, and `aria-hidden` on the window with its spoken label.

## The rest of the phone hero
- **The words start under the header** rather than being centred in the whole screen. The blank strip above the badge goes. The first screen then shows the words, the button, and the top of the demo (its bar, its heading and the start of the first prints) as the preview.
- **"Start framing" stays full width,** the easiest button for a thumb, a little shorter. "See how it works" stays under it.
- **The gap between the demo and "How it works"** is cut to about half.
- **Laptop and tablet unchanged.**

## Constraints
Plain HTML and CSS, plus the existing `assets/js/hero-demo.js`. No new library or build step, and no new photos (the 4 prints are the first 4 already in the demo). `npm test` and `npm run check` pass.

## Left to the builder
The exact spacing and sizes, and whether the window keeps its slight lid tilt on phones or simply rises flat.

## Later change: the laptop's first screen on phones too (asked in chat)
- **Only the demo's top bar peeks** at the foot of the first screen, as on a laptop. The words are centred again, and the heading and prints show once you scroll. This replaces "the words start under the header".
- **The blurred photo wall shows on phones.**
  - Four of its prints sit half off the screen's edges, two above the words and two below. They never cross the words, as on a laptop, and they fade out before the middle.
  - They use a third of the laptop's blur, since small prints blurred as hard read as smudges.
  - Short phones (700px tall or less, such as an iPhone SE) show the bottom two only.
  - Tablets keep the plain ground.
