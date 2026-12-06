# Tool page polish: the tool looks and feels like the landing page

Date: 2026-12-06 · Status: approved in chat ("Approve spec, write plan")

## Intent
The landing page was rebuilt in the logo's design system, and its live demo shows a polished app window. When people tap "Start framing", they land on a tool that looks like a different, plainer product:
- It uses the system font instead of Instrument Sans.
- Its buttons are dark red with white text.
- It uses violet for controls.
- The crop editor has a capitals kicker.
- The header is a plain row.

Two parts are also broken or weak:
- **Output settings** squeezes five fields into one row. Size shows nothing, Format shows "JP", and File naming shows "Orig".
- **The first screen** opens on an empty list and a switch about frames the visitor doesn't have yet.

The user wants the tool to feel professional, premium and working, consistent with the landing page, and good on every device: phone, tablet and laptop (asked in chat: "restyle and reshape and all device should good also you should make this setting good also. all of it").

**Success:** someone who has just seen the landing demo taps Start framing and lands in the same app they were shown. Every screen (Frames, Photos, Review, Done, Settings and the crop editor) reads clearly and fits at 360, 390, 768, 1024 and 1440 wide, with nothing cut, squeezed or overlapping.

## Goals
1. One look across the landing page and the tool: the landing page's type, colours, buttons, header, cards and focus rings.
2. Each screen reshaped around the app window from the landing demo: a top bar with the steps, a heading, the content, and a bottom bar holding the step's one main button.
3. Output settings rebuilt as a clear form: a sheet from the bottom on phones, a panel from the right on tablet and laptop.
4. A first screen that leads with adding a frame.
5. Works and looks right on phones (portrait and landscape), tablets and laptops.

## Non-goals
- Changing the flow (Frames → Photos → Review & save → Done), the saving and sharing logic, the crop maths, the limits, or what is stored on the device.
- New features beyond what the new screens need (listed under Design, "Small script changes").
- The landing page itself.
- The taste skill's checks (`copy-lint`, `consistency`, `gate`), paused by the user. Its rules on hover, press and entrance motion still guide the build.

## Anti-goals (a failure even if it works)
- Anything that stops a batch from saving, or loses photos or frames.
- A new library, framework, build step or npm dependency.
- Violet on controls, white text on coral, or a second accent colour. The brand rules are in `docs/brand/framori-logo-design-system.md`.
- A screen where the main button is out of reach or hidden on a phone.

## Constraints
- Plain HTML, CSS and ES modules. The tool page keeps JSZip as its only library.
- Keep the 980, 760 and 520px breakpoints in use; add one only where a screen needs it.
- Keep what the earlier tool spec (`2026-12-05-tool-page-redesign-design.md`) requires for accessibility:
  - status messages are announced;
  - focus moves to the step heading on a step change;
  - arrow keys nudge the crop;
  - buttons and controls are at least 44px tall on phones;
  - text contrast is 4.5:1 or more.
- `npm test` and `npm run check` pass. `scripts/verify.mjs` checks required text in `frame/index.html`; update it if a required string changes.
- Reduced motion: no movement, only instant state changes.

## Approaches
- **Restyle only.** The same screens with the landing page's look and a fixed settings form. Quick and low-risk, but the screens keep their current layout, including the weak first screen. Not picked.
- **Restyle and reshape (picked in chat).** The look, plus each screen rebuilt around the landing demo's app window, a new first screen, and settings as a sheet or panel. More work, mostly HTML and CSS, with small script changes. The tool then matches what the landing page promises.
- **A full rebuild of the tool's code.** Dropped. The steps and saving were rebuilt days ago, are tested, and work.

## Design

### The shared look (all screens)
- **Type:** Instrument Sans (`--sans`, already on the landing page) for everything on the tool page.
- **Ground:** the canvas colour with the landing page's faint dot texture, plus a soft warm light behind the app window, as behind the hero's demo.
- **Buttons:** coral with navy text for the one main action (the landing page's `.button-coral`). Secondary actions are paper with a 1px hairline and navy text. Quiet actions are plain text links. The dark red, white-text button is gone from the tool.
- **Selection:** a selected choice is navy filled with white text (segmented controls) or ringed with a 2px coral line (a frame or photo), following the brand rule "frames and selection are lines". The switch is coral when on.
- **No violet on controls.** The capitals kicker in the editor goes.
- **Cards and tiles:** paper, a 1px hairline, soft shadow. Photo and frame tiles use the logo's diagonal corners, as the landing demo's prints do.
- **Focus:** the landing page's 2px navy outline with a 3px gap.
- **Motion:**
  - A new step's content fades and rises 8px on arrival.
  - On a laptop a tile lifts 2px on hover.
  - Buttons press on click.
  - Under reduced motion, none of this runs.

### The header
A floating bar like the landing nav, the same width as the app window:
- **Left:** the logo mark and "Framori", which links home (the "‹ Home" hint stays for hover and focus).
- **Steps:**
  - On tablet and laptop: three labelled steps, centred, each with a short line that is coral when done or current and grey ahead.
  - On phones: three dots plus the current step's name, at the right, as in the landing demo's phone bar.
- The in-app browser banner ("open Framori in Chrome or Safari") becomes a navy strip above the bar with a coral Dismiss link.

### The app window
- **On tablet and laptop:**
  - Each step sits in one paper window, centred under the header, about 960px wide at most (1040 on the Review screen).
  - Inside: the heading, the content, then a bottom bar inside the window with a hairline above it.
- **On phones:**
  - The window fills the width with no inset card, so the content gets every pixel.
  - The bottom bar is pinned to the bottom of the screen, above the browser's own bar.
- **Headings:**
  - Each step has one heading in the How it works style, with a quieter grey second half. For example: "Add your frame. A transparent PNG, saved on this device."
  - The existing short helper lines stay where they help.
  - The builder writes the exact heading copy in the same voice as the landing page.

### 1. Frames
- **No saved frames yet:**
  - The screen leads with one large "Add your frame" area on a checkerboard ground (the same see-through checkerboard as How it works step 1), with a coral "Choose a PNG frame" button and "Transparent PNG · up to 25 MB" under it.
  - On a laptop a frame can also be dropped on it.
  - The "every photo" switch is hidden until a frame exists, because it means nothing before.
- **With saved frames:**
  - A grid of frame tiles (2 across on phones, 3 on tablet, 4 on laptop). Each shows the frame on the checkerboard, its name, and "4:5 · used today".
  - A selected tile gets the coral ring and a small check. In split mode the tile also says which shape it is used for.
  - Delete is a small icon button on each tile, always visible on touch screens and on hover or focus on a laptop. It keeps its accessible name.
  - The last tile is "+ Add frame".
  - The switch row sits under the grid. Its text: "Use this frame for every photo. Turn off to pick one portrait and one landscape frame."
- **Bottom bar:** "Next: pick photos". While it's disabled, a short hint beside it says why (for example "Pick a frame first").

### 2. Photos
- One large area, like the frame one but on paper. It shows a small fanned stack of three blank prints (the How it works step 2 motif), a coral "Choose from gallery" button, and "JPG, PNG or WebP · up to 50 MB each · up to 100", plus "or drop them here" on laptops.
- While dragging over it, the area gets a coral dashed line.
- **Bottom bar:**
  - "Back" as a quiet link on the left.
  - The "Next: review N photos" button when it shows. Choosing photos still moves straight on, as now.

### 3. Review & save
- **Head:** "Review & save" and "Tap a photo to fix its crop." On the right, a Settings button with an icon and the word "Settings" (icon only on phones, with its accessible name).
- **Status line:** the existing review status, such as a missing frame for one shape with its "Add a landscape frame" link.
- **Grid:**
  - 2 across on phones, 3 on tablet, 4 on laptop.
  - Each card is the framed preview, with the file name and the edit and remove buttons on paper under the photo, not over it, so the frame's design is never covered.
  - The Portrait or Landscape badge shows only when the two shapes use different frames (split mode). It means nothing otherwise.
  - A card that needs a missing frame keeps its warning, in the brand's warning style.
  - The last tile is "+ Add photos".
- **Bottom bar (like the landing demo's phone foot):**
  - A thin progress line that fills while preparing.
  - "6 photos" or "Preparing 3 of 6…" beside it.
  - The coral "Prepare 6 photos" button.
  - This replaces the browser's default progress bar.

### 4. Done
- A small offset stack of the first three framed photos (the logo's photo-and-frame offset, at page scale), then "6 photos ready" and "Save them to your gallery or send them."
- The two finish buttons as today: the main one coral, the other secondary. Their labels and behaviour by device are unchanged.
- "Frame more photos" and "Start over" are quiet links under them.
- On a laptop this is one centred column in the window.

### Output settings
- **How it opens:** the Settings button opens a `<dialog>`.
  - On phones it rises from the bottom as a sheet, full width, rounded at the top, with a grab handle look, up to 90% of the screen's height, its body scrolling.
  - On tablet and laptop it is a panel on the right, full height, 400px wide.
  - Escape, the close button and a tap on the backdrop close it.
- **Rows:** one setting per row, the label and a one-line explanation above the control.
  1. **Size:** a segmented control. "2048 px · best for Facebook" (the default), "Full size of the photo", "Size of the frame".
  2. **Format:** a segmented control, "JPG" or "PNG".
  3. **JPG quality:** a full-width slider with its value, hidden when PNG is chosen (today it is only greyed out).
  4. **File names:** a segmented control, "Photo name + framed" or "Numbered". Under it, a live example of the first photo's output name, such as `u-diplomas-framed.jpg` or `framori_001.jpg`.
  5. **ZIP file name:** the text field, with `.zip` shown after it.
- **Footer:** "Settings apply to every photo in this batch." and a coral Done button.
- **Behaviour is unchanged:** changing a setting after preparing still sends the batch back to Prepare.
- On phones every control is at least 44px tall, and text inputs are 16px so iOS doesn't zoom.

### The crop editor
- Same controls and behaviour.
- **On phones:**
  - A full-screen sheet.
  - The stage on top, the controls under it.
  - Apply pinned at the bottom.
- **On tablet and laptop:** a large dialog with the stage on the left and the controls on the right, as now.
- **Look:**
  - The head is "Adjust the crop" with the file name and size under it, without the capitals kicker.
  - The stage sits on the checkerboard.
  - Fill or Fit is a segmented control with a navy selection.
  - The zoom slider is coral.
  - Rotate left and right are secondary buttons.
  - "Reset" is a quiet text link (it is pink today).
  - Cancel is the close button.
  - Apply is the coral main button.

### Small script changes (the only behaviour changes)
1. The settings' Size, Format and File names become radio groups instead of selects. The script reads the checked value. The values (`social`, `photo`, `frame`; `jpeg`, `png`; `original`, `sequence`) stay the same.
2. The JPG quality row hides when PNG is chosen.
3. A live file-name example in settings, using the existing naming code.
4. Frames can be dropped on the Add your frame area on a laptop, through the same path as the file picker.
5. The "every photo" switch row is hidden while no frames are saved.
6. The prepare progress drives the new progress line (a CSS variable, as the landing demo's `--framed` does), keeping an accessible progress value.
7. The Add frame and Add photos tiles call the existing add actions.
8. The Done screen draws the offset stack from the prepared previews it already has.
9. A disabled Next button gets its short reason beside it.

## Answers from the builder check
- **Frame tile line:** frames already store their size and last-used time, and the tool already shows "4:5 · used today" (`shapeLabel` and `usedLabel`). Nothing stored changes.
- **Done stack:** draw it from the first three prepared `File`s (`preparedFiles`) through object URLs, revoked when the batch changes or the page starts over. With fewer than three photos, stack what there is.
- **Split mode:**
  - It stays one grid, as now.
  - Picking a frame assigns it to its own shape: a portrait frame to portrait photos, a landscape frame to landscape ones (`pickFrame`).
  - Each tile's label says "For portrait photos" or "For landscape photos", so a tile is never both.
- **Next on the Frames screen:**
  - The gating rule stays `selectionReady`: every-photo mode needs one frame; split mode needs at least one of the two.
  - Review keeps flagging photos whose shape has no frame.
  - The hint beside the disabled button: "Pick a frame first" when no frames are saved; "Pick a frame" when frames exist but none is picked.
- **Settings:** settings are not saved between visits, so radio groups need no migration. The element ids the tests and `verify.mjs` check are carried over or updated together. (Builder's call.)
- **Sheet or panel:** the sheet is used up to 760px wide, the right-hand panel from 761px up. Grids: 2 across up to 520px, 3 up to 980px, 4 above. (Builder's call.)
- **Settings only on Review:** Settings opens only from Review, where there is always at least one photo, so the file-name example always has one to show.
- **Unchanged:** the in-app banner's logic is unchanged and only restyled. The header reuses the existing inline logo mark.

## Left to the builder
- Exact spacing, sizes, radii and shadows, within the landing page's tokens.
- Exact heading and helper copy, in the landing page's voice, true to what the tool does.
- Icon drawings: simple line icons in the style of the existing ones.
- How the dialogs animate in and out, within the motion rules above.
- Whether frame.css is reorganised or rewritten, as long as `../style.css` stays the shared base.
- Tests:
  - New markup and settings values get string tests in the style of `tests/landing.test.js`.
  - Any new pure helper (such as the example file name) gets a unit test.
- **Before calling it done:**
  - Check every screen, the settings sheet or panel, and the crop editor in the browser at 360×640, 390×844, 768×1024, 1024×768 and 1440×900, plus a phone in landscape.
  - Run a full batch through to the finish on a phone size and a laptop size.
