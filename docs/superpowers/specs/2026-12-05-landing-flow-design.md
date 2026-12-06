# Landing page flow: merge the Example into How it works, add a closing call to action

Date: 2026-12-05 · Status: approved in chat ("yes much better your recommendation")

## Intent
The live mockup under the hero already shows the result, so a separate Example section repeats it. Only one idea in the Example is not covered anywhere else: the frame has to be a PNG with a see-through middle. The page should read as one story, one job per section.

## Order
1. **Hero and live mockup:** what it is, and proof that it works.
2. **How it works:** how to do it.
   - Three steps, each with a picture: the frame on a see-through checkerboard, a fanned batch of photos, then the framed result.
   - Step 1's text says the frame must be a PNG with a see-through middle.
3. **Privacy:** is it safe. Unchanged this round.
4. **Closing call to action (new):** a short line and the "Start framing" button.
5. **Footer.** Unchanged.

## Changes
- **The Example section** (`#example`) is removed, along with its CSS.
- **How it works:**
  - **Ground:** it moves to the paper ground, so it follows the hero with no hard edge. It was a dark navy band.
  - **Cards:** the cards drop their icons (the violet one broke the logo-only rule for violet) and get the pictures.
  - **Photos:** the event photos are Unsplash photos already on the page (`u-friends`, `u-hats`, `u-concert`).
- **The Wikimedia photo** (`photo-f83622315`) is no longer used, so its line comes off `credits.html`. The files stay until the user says to delete them.
- **Nav (on both pages):** How it works · Privacy.
- **The hero's second link:** "See how it works", pointing to `#how-it-works`.

## Approaches
- **Merge into How it works (picked).** One section per job, and the PNG rule sits where people need it.
- **Keep a reframed "Bring your own frame" section.** It overlaps How it works and adds a sixth section.
- **Drop the Example with nothing merged.** This loses the PNG rule, which is the thing people most often get wrong.

## Not in this round
The Privacy section's look, the footer, and the taste checks (paused by the user).

## Later change: a cleaner How it works (approved in chat, "Yes, build it")
Built the way the taste skill builds a steps section (its `steps` recipe, `cards.md` and the heading rules in `system.md`).
- **Heading:** one left-aligned h2 that holds the count, with a grey second half: "Frame a whole batch in 3 steps. No editor, no account, no upload." The coral kicker in capitals and the separate grey line are gone from this section.
- **Cards:**
  - the card barely shows: white, a 1px hairline, no blurred shadow, 20px corners, 32px padding (24px on phones);
  - the text comes first: a 32px numbered circle, a one-line title, two lines of text (held at two lines so the titles and the pictures line up across the row);
  - the picture comes last, one height for all three, on a soft coral-and-sand ground that runs to the card's bottom edge. The photo or frame sits whole in the middle of it (changed in chat: first it was cut by the card's edge);
  - a soft shadow under each card, kept light (asked for in chat after seeing it on tasteskill.dev).
- **Kept:** the three pictures (the frame on a checkerboard, the fan of photos, the framed result) and the step copy.
- **Not used:** arrows between cards, big numbers, boxes in boxes.
- **Left to the builder:** the picture height per screen width.

## Later change: Privacy as an inset navy panel (approved in chat, "Inset navy panel")
Picked over a light card row (it repeats How it works) and one big sentence (nothing to look at, and it echoes the close).
- **No full-width band:** the navy becomes one rounded panel inside the page width, with the light ground around it, so the page keeps its one dark moment without a hard edge across the screen.
- **Left:** a heading in How it works' style, its second half quieter: "Your photos never leave your device. Framori does all the work in your browser." Then one short line. The coral kicker in capitals goes.
- **Right:** a small window in the live demo's style (`.demo-window`) in place of the stock shield. It says plainly what Framori keeps: Photos, in this tab only; Frames, saved on this device (remove them on the Frames screen); Uploads, none; Account, none.
- **Copy stays true to `PRIVACY.md`.** The cdnjs note stays in `PRIVACY.md` only.
- **Phones:** the words, then the window, stacked.

## Later change: the close shows the frame landing (approved in chat, "The frame lands")
A sunrise scene learnt from tasteskill.dev was built first, then dropped: the user wanted an idea of Framori's own, not a copy. This scene acts out what Framori does: one frame goes onto a photo, then onto the whole batch.
- **The beats, while the stage holds still for about 2 screens (the section is 300svh):**
  1. **The print:** the graduates' selfie (`u-diplomas`) stands large in the middle of the paper.
  2. **The frame lands:** the sample org frame drops from oversized onto it and settles, with a slight overshoot.
  3. **The pull back:** the view pulls back and the print becomes the middle of a wall of 15 prints (5 by 3; 3 by 5 on phones). The other prints fade in, then each picks up the same frame, nearest first.
  4. **The night:** the ground deepens to navy and the wall dims behind the words.
  5. **The words:** "Your next batch, framed in one go." appears, then "Free, no sign-up, and your photos stay on your phone." and Start framing rise in.
  6. **Into the footer:** the navy runs into the footer, which stays navy on this page only (`site-footer--night`).
- **The pictures:** the photos and the frame already on the page, so nothing new is downloaded. The 12 photos fill 15 prints, with 3 repeated away from their twins.
- **How it runs:** a sticky stage and CSS keyframes, played by a small script (`assets/js/close-scene.js`). The pull back is one `scale` on the wall from 3 to 1, so the middle print stays in the middle.
- **Fallback:** without the script, or with reduced motion, nothing holds in place. One still frame shows the dimmed, framed wall on navy, the words and the button.
- **Keyboard:** the button shows when it has focus, even before its moment in the scroll.

## Later change: a steadier close (asked in chat: "make it smoother")
- **Pace:** the scene no longer follows the scrollbar one to one. The script eases toward the scroll position and is capped at 0.45 of the scene a second, so a fast flick still plays every beat, over at least about 2 seconds.
- **How:** the script writes the smoothed progress to `--p`. Each part's paused keyframes are moved to its own stretch of `--p` with a negative `animation-delay`. As a side effect, Firefox now plays the scene too.
- **The middle print:** the graduates' selfie replaces the archway photo, which already shows in How it works. The archway is gone from the close.
- **The wall (asked in chat: centre it, no repeats):** 11 different photos in a diamond, 3, 5, 3 (phones 1, 3, 3, 3, 1), with the selfie in the middle, so no photo shows twice. The 15-print wall needed repeats, because only 11 photos fit here (the archway stays out). The stage is centred in the space under the floating nav, not the whole screen.
- **A cleaner last frame (asked in chat: "more premium"):** a dark halo comes in with the night behind the words, with a faint coral warmth under the button, so the prints ring the words instead of crossing them. The ground gets the Privacy panel's fine grain. The wall can be a little brighter (0.42), since the halo keeps the middle quiet. The headline is a step smaller, so it sits inside the wall. The button has a soft coral glow, and the subline wraps evenly.

## Later change: the footer as a directory and the name set large (approved in chat, "Directory + big name")
Learnt from tasteskill.dev's footer and the taste skill's `footer-dark` recipe: a directory, a hairline legal row, then the name set across the width and cut by the page's edge. Picked over a quiet directory alone.
- **Directory:** the logo, name and tagline on the left. On the right, two lists: *Framori* (Start framing, How it works, Privacy) and *Project* (Source on GitHub, Privacy notes, Photo credits). White headings, links in soft white.
- **Legal row:** after a 1px hairline: "Built and designed by BRYAN JHADE EBUAN" on the left, "© 2026 Framori · MIT license" on the right.
- **The name:** "Framori" fills the footer's width, fades from paper white into the navy, and is cut slightly by the page's bottom edge. The i is dotless, and the logo's mint dot sits where its dot was, as the dot sits on the logo. No glow: tasteskill's orange sunrise is not copied.
- **Only on the landing page:** the credits page keeps its light one-row footer.
- **More premium, one navy (asked in chat):** the footer is full width with the close's grain, and the grain's 5% strength is baked into one image shared by both, so no seam shows where the close ends. The footer overlaps the close by a pixel. Directory links draw an underline on hover, and the two links that leave the site carry a small ↗ that nudges out. As the footer comes into view, the name rises in, then the mint dot lands on the i like the frame lands in the close. This uses CSS scroll-driven animation; without it, or with reduced motion, the name simply stands.

## Later change: the close plays through once (asked in chat: "the animation must finish first")
Replaces the smoothed scroll scrub. Scrolling back and forth through a scrubbed scene, or past it before it finished, was annoying.
- **When the close reaches the top of the screen,** the page holds still: wheel, touch and scroll keys are blocked, and a flick past the top is brought back to it. The scene then plays from start to end on its own clock in 3 seconds. After that the page scrolls on as normal.
- **Once a visit:** scrolling back up and down does not replay it or hold the page again. A reload at or below the close shows it finished.
- **The section is one screen:** no sticky stage and no 300svh of scroll to drag through.
- **Unchanged:** the beats, the reduced-motion still frame, and the button showing on keyboard focus.

## Later change: back to the scroll, pinned until it finishes (asked in chat, replaces "plays through once")
The user wants the scene driven by the scroll, forward and back, with the section held until it has finished.
- **Scroll-driven again:** the stage is pinned for two screens of scroll, and the scroll plays the scene, forward and backward. It still follows with a soft lag and a speed limit (at least about 2.2 seconds for the whole scene), so a fast flick doesn't rush it.
- **Held until it finishes:** if the scroll reaches the end of the pinned stretch before the scene has caught up, the page is held there. The footer never slides in over a half-played scene. Once it finishes, the page scrolls on. Scrolling up is never held, so the nav's links always work.
- **One pixel:** the hold and the scene's end sit a pixel early, because the footer overlaps the close by 1px to hide the seam.
- **Held both ways, with no bounce (asked in chat):** the page can't leave the scene downward before it has finished, or upward before it has played back to the start. The hold stops the wheel, touch and the scroll keys before the page moves. The section is 400svh: two screens of scene, with half a screen of pinned slack at each end. A smooth scroll or a fling that runs past a hold lands in the slack, where the stage is still pinned, so bringing it back shows nothing. (Pulling the page back after it had moved past the scene had jolted the stage.) The hold lets go at 98% of the scene, once the button has landed, and at 2% going back. Links on the page (How it works, Privacy) pass through the scene without being held.
- **Smooth in the middle:** each print gets its own layer (`will-change`) while the scene moves, so the pull back scales finished pictures instead of redrawing 22 photos and frames at every size. Redrawing had dropped frames between 30% and 65% of the scene (frames up to 97ms; now 28ms at most). At rest the layers go, so the prints are redrawn sharp. A layer drawn small and stretched to 3 times had blurred the big print after scrolling back up.
- **Phones (asked in chat: "not centered"):**
  - The phone wall's print size is capped by the screen's height. Its five rows are 6.6 print-widths tall, and they had run 20px past the bottom of short phones (375×667, 360×640), which pushed the whole scene low.
  - The pinned stage is `100dvh`, the full screen also once a phone's address bar slides away. With `100svh` a strip of the light page would show under the night scene, and the scene would sit high.
- **Every layer in step (asked in chat: "still a inconsistent and broken animation" on a phone):**
  - The prints, their frames and the words are now placed straight from `--p` in the CSS, with no paused keyframe animations. On the user's phone those animations had drawn a frame below its photo, rows over each other, and banners over the wrong prints during the scene. The timing and the look are unchanged. Only the ground's colour is still a paused animation, because a colour can't drift off a photo.
  - On phones the middle frame lands from 1.2 times its print's size (1.9 on larger screens). The print starts 78vw wide, so at 1.9 the frame ran off both sides of the screen.
