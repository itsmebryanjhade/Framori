# Framori: separate tool page with guided steps

Date: 2026-12-05 · Status: draft for approval

## Intent

Framori's users are **school organization officers framing event photos right after the event**, mostly **on their phones**, with the photos in the phone's gallery. They either post the framed photos to the org's Facebook page themselves or send the batch to the officer assigned to post.

Today the tool sits ~2,500 px down a marketing page, all four steps live on one long panel, and the finish is a ZIP download, which on a phone lands in Files/Downloads instead of the gallery. The redesign keeps Framori a normal website with a landing page, but moves the tool to its own page with a short, guided, phone-first flow that ends with the photos in the gallery or in Messenger.

Success: an officer on a phone goes from "Start framing" to framed photos saved in their gallery (or sent) in a few taps, without scrolling past marketing content, without losing work to the Back button, and without the tab crashing on a large batch.

## Goals

1. Landing page (`/`) keeps the hero, how-it-works and privacy sections; every "Start framing" link opens the tool page.
2. Tool page (`/frame/`) with three guided screens: **Frames → Photos → Review & save**.
3. Frames used before are remembered on the device and can be picked with one tap.
4. One frame can be applied to every photo ("Use this frame for every photo").
5. Finish with **Save / Share** via the phone's share sheet (save to gallery, Messenger, Facebook); ZIP download as fallback and as the laptop default.
6. A batch of 100 phone photos does not crash a phone browser tab.
7. Phone-first layout that still works well on laptop and tablet.

## Non-goals

- Accounts, cloud storage, sharing frames between officers by link, or any server.
- Posting directly to Facebook through its API.
- Redesigning the landing page's visual style (only its links and the how-it-works copy change).
- Native app / service worker / offline install.

## Anti-goals (a failure even if it technically works)

- Photos or frames leave the device (beyond the user's own share action).
- Adding a framework, build step or npm dependency (README and CONTRIBUTING promise none).
- The phone Back button throwing away a batch in progress.
- A flow that takes more effort than today to get framed photos into the phone's gallery (today: download ZIP, open Files, unzip, select all, save images).

## Constraints

- Static files only, served by GitHub Pages (workflow on push to `main`) and/or Vercel (`vercel.json`, `outputDirectory: dist`). `/frame/` must work as `frame/index.html` on both.
- Plain HTML/CSS/JS, no framework. JSZip 3.10.1 from cdnjs is the only library and is needed only on the tool page.
- `scripts/verify.mjs` and `scripts/build.mjs` currently know only one page and must be updated (required files, ID checks per page, copied files).
- Keep the contrast and mobile fixes made on 2026-12-05 (`--coral-dark: #b9432b` for buttons and small coral text, editor header/footer fixed with scrolling body).
- Existing limits stay: 100 photos, 50 MB per photo, 25 MB per frame, 8192 px / 32 MP output cap.

## Approaches considered

1. **Two separate pages (chosen).** `index.html` is the landing page; `frame/index.html` is the tool. Landing loads no tool code or JSZip (lighter, better for search); the tool gets its own bookmarkable URL. Cost: header/footer duplicated in two files; verify/build scripts need a second page.
2. **One page, two views (`/#frame`).** No duplication and an instant switch, but every landing visitor downloads the tool, `index.html` roughly doubles, and search engines see tool markup on the landing page.
3. **Framework + build (React/Svelte/Vite).** Dropped: breaks the no-framework, no-dependency promise for a three-screen tool.

The user picked approach 1.

## Design

### Files and URLs

| Path | Role |
|------|------|
| `index.html` | Landing page. All "Start framing" / "Open the workspace" links point to `frame/`. The in-page workspace section is removed. How-it-works copy updated to match the three tool steps. |
| `frame/index.html` | Tool page. `<meta name="robots" content="noindex">` is the builder's call; canonical stays on `/`. |
| `style.css` | Shared tokens and base styles. Builder may split tool-only rules into a separate stylesheet. |
| `script.js` → tool script | The current script becomes the tool page's script. Drawing, crop and export logic (`drawComposite`, `clampEdit`, `photoLimitedSize`, `outputSizeForItem`, naming) carries over; the UI layer around it is rebuilt for the steps. |
| `scripts/verify.mjs`, `scripts/build.mjs`, `sitemap.xml` | Updated for the second page. Sitemap lists `/` only. |

### Tool page flow (chosen: guided steps, one screen per step)

A step indicator sits at the top; one primary button sits at the bottom of each screen within thumb reach.

**1. Frames**
- Lists frames saved on this device, newest first, each with name, shape (square, 4:5, landscape…) and last used. Tap to select.
- Switch: **"Use this frame for every photo"**. On: the selected frame is applied to all photos regardless of orientation. Off: the user picks one portrait and one landscape frame (today's behavior).
- "+ Add a new frame" opens the PNG picker; the existing transparency check and size limit apply. New frames are saved to the device automatically.
- Saved frames can be deleted.
- Button: **Next: pick photos** (enabled once the selection covers what's needed).

**2. Photos**
- One large "Choose from gallery" target (file input, `multiple`). On laptop/tablet, drag-and-drop also works.
- Accepts JPG, PNG and WebP. iPhone HEIC is handled by iOS Safari converting to JPG when the input doesn't accept HEIC; native HEIC decoding is out of scope.
- Choosing photos moves straight to step 3.

**3. Review & save**
- Grid of framed previews; tap one to open the crop editor full screen (existing controls: fill/fit, zoom, drag, rotate, reset; Apply/Cancel).
- Photos without a matching frame (switch off, frame missing for an orientation) are flagged on the card and block saving, as today.
- Remove photo, add more photos, select/remove several: builder's call on exact UI, but remove and add-more must exist.
- ⚙︎ opens settings: output size (default **2048 px long edge**, the Facebook-friendly size; alternatives: best from photo, frame dimensions), JPG/PNG and JPG quality, file naming, ZIP name.
- **Finishing is two taps: prepare, then save or send** (decided at the builder check, my call). Browsers only open the share sheet within a few seconds of a tap, and framing a batch takes longer, so:
  1. Primary button **Prepare N photos** renders every photo (progress shown, one photo at a time).
  2. The done screen then offers the finish buttons below, each opening right away from its own tap. Changing a crop or setting after preparing marks the batch stale and the button returns to Prepare.
- Finish buttons by device (my call, so the goal works on both iPhone and Android):

  | Device | Primary | Secondary |
  |--------|---------|-----------|
  | iPhone / iPad | **Save to Photos**: share sheet (`navigator.share({ files })`), where "Save N Images" puts them in the gallery | **Send**: same share sheet (Messenger, Facebook) |
  | Android | **Save to phone**: downloads each photo as its own file, which galleries show in the Download folder (Chrome asks once to allow multiple downloads) | **Send**: share sheet |
  | Laptop / desktop, or no file sharing | **Download ZIP** | **Download photos** (one file each) where supported |

  Detection uses `navigator.canShare({ files })` plus a platform check; when sharing fails or isn't supported, fall back to downloads, never to an error with nothing saved. If a platform rejects one share of all files, the builder may split into chunks, each started by its own tap.
- The done screen also has "Frame more photos" (back to step 2, frames kept) and "Start over".

### Navigation and leaving

- Each step is a `history.pushState` entry; the browser/phone Back button moves to the previous step. Back from step 1 goes to the landing page.
- When photos are loaded and not yet saved, leaving the page triggers the browser's `beforeunload` confirmation.
- The crop editor is a modal; Back while it is open closes it (discarding unapplied changes) rather than leaving the step. Builder's call how to wire this.

### Saved frames

- Stored in IndexedDB on this device only: the PNG blob, file name, dimensions, orientation, and last-used time.
- No limit UI needed beyond delete; if storage fails (private mode, quota), the tool still works for the session and says frames couldn't be saved.
- The privacy copy on both pages is updated to say frames can be remembered on this device and how to remove them. `PRIVACY.md` updated accordingly.

### Memory on phones

- Do not keep 100 full-size decoded images alive. On add, decode once to produce a preview-size bitmap/canvas for the grid and editor, keep the original `File`, and release the full decode.
- During export, decode each original one at a time, draw, encode, release, then move on.
- Export results for Share are collected as `File` objects; for ZIP, as today. The builder decides whether to cap share batches if a platform rejects very large shares, and must fall back to ZIP rather than fail.

### Opened inside Messenger or Facebook (my call)

Officers will often open a link sent in a group chat, which loads in the Facebook/Messenger in-app browser. Those browsers may lack file sharing, can block downloads of generated files, and keep saved frames separate from Chrome/Safari. The tool page detects them (user-agent markers such as `FBAN`, `FBAV`, `FB_IAB`, `Messenger`, `Instagram`) and shows a dismissible banner at the top: "For saving to work, open Framori in Chrome or Safari" with the steps for that app (⋯ → Open in browser). The tool still runs and still tries the normal finish, falling back as above.

### Layout on laptop and tablet

Same three steps; wider screens use the extra space (e.g. frames list and settings beside the content, larger grid). Download ZIP is the primary finish on non-touch devices. Exact breakpoints are the builder's call; keep the 980/760/520 px breakpoints already in `style.css` where they fit.

### Accessibility

Keep what exists (status messages announced, arrow-key crop nudging, visible focus, skip link on landing). Primary buttons and controls at least 44 px tall on phones; text contrast at least 4.5:1 (existing tokens already meet this after the 2026-12-05 fixes). Moving between steps puts focus on the new step's heading.

## Left to the builder

- Exact markup, class names, and whether CSS/JS are split per page.
- How the header/footer are shared between the two pages (duplicated is acceptable).
- Grid density, card design and the done-state visuals, within the existing visual style.
- Whether to keep the separate per-orientation workflow UI identical to today when the switch is off.
- `noindex` on `/frame/`.
- Tests: at minimum, `npm run check` must cover both pages; add a small self-check for the output-size math and the step/history logic if practical.
- Before calling it done: check the finish on a real iPhone (Safari) and a real Android phone (Chrome), and opening the link from Messenger. Share-sheet and download behavior on real devices was not verified while designing.
