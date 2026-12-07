import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const page = (name) => readFile(new URL(`../${name}`, import.meta.url), 'utf8');

test('the landing page tells one story: hero, how it works, privacy, a closing call to action', async () => {
  const html = await page('index.html');
  assert.doesNotMatch(html, /id="example"|href="[^"]*#example"/, 'the Example section and its links are gone');
  const order = ['id="hero-title"', 'id="how-it-works"', 'id="privacy"', 'id="close-title"', 'class="site-footer'].map((s) => html.indexOf(s));
  assert.ok(order.every((i, n) => i > 0 && (n === 0 || i > order[n - 1])), `sections in order: ${order}`);
});

test('how it works shows the PNG frame with a see-through middle in step 1', async () => {
  const html = await page('index.html');
  const how = html.slice(html.indexOf('id="how-it-works"'), html.indexOf('id="privacy"'));
  assert.match(how, /assets\/example\/example-frame\.svg/);
  assert.match(how, /PNG/);
  assert.match(how, /see-through/);
});

test('the closing call to action and the hero link lead somewhere real', async () => {
  const html = await page('index.html');
  const close = html.slice(html.indexOf('id="close-title"'));
  assert.match(close, /href="frame\/"/);
  assert.match(html, /<a class="link" href="#how-it-works">See how it works<\/a>/);
});

test('credits.html nav has no Example link', async () => {
  assert.doesNotMatch(await page('credits.html'), /#example/);
});

test('how it works has one left-aligned heading that holds the count, and no caps kicker', async () => {
  const html = await page('index.html');
  const how = html.slice(html.indexOf('id="how-it-works"'), html.indexOf('id="privacy"'));
  assert.doesNotMatch(how, /section-kicker/, 'no kicker label in capitals');
  assert.match(how, /<h2 id="how-title">Frame a whole batch in 3 steps\. <span class="muted">No editor, no account, no upload\.<\/span><\/h2>/);
  const css = await page('style.css');
  assert.doesNotMatch(css, /\.section-heading\s*\{[^}]*text-align:\s*center/, 'the heading sits on the left line');
});

test('each step card shows its text first, then a picture panel cut by the card', async () => {
  const html = await page('index.html');
  const cards = html.slice(html.indexOf('class="how-grid"'), html.indexOf('id="privacy"')).split('<li class="how-card">').slice(1);
  assert.equal(cards.length, 3);
  for (const card of cards) {
    assert.ok(card.indexOf('class="step-num"') < card.indexOf('<h3>'), 'number before title');
    assert.ok(card.indexOf('</p>') < card.indexOf('class="how-visual"'), 'text before picture');
  }
});

test('privacy is an inset navy panel with a window that says what Framori keeps', async () => {
  const html = await page('index.html');
  const privacy = html.slice(html.indexOf('id="privacy"'), html.indexOf('id="close-title"'));
  assert.doesNotMatch(privacy, /section-kicker|shield-ring/, 'no caps kicker, no stock shield');
  assert.match(privacy, /<h2 id="privacy-title">Your photos never leave your device\. <span class="muted">Framori does all the work in your browser\.<\/span><\/h2>/);
  assert.match(privacy, /class="privacy-panel"/);
  const rows = [...privacy.matchAll(/<dt>(.*?)<\/dt>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  assert.deepEqual(rows, ['Photos', 'Frames', 'Uploads', 'Account']);
  assert.match(privacy, /remove them on the Frames screen/i, 'says how to remove saved frames');
  assert.match(privacy, /href="https:\/\/github\.com\/codebyjhade\/Framori\/blob\/main\/PRIVACY\.md"/, 'links to the full privacy notes');
  const css = await page('style.css');
  const section = css.match(/\.privacy-section \{[^}]*\}/)[0];
  assert.doesNotMatch(section, /background/, 'the section itself is not a full-width band');
});

test('the close shows the frame landing: one framed print pulls back into a framed wall, scrubbed by the scroll', async () => {
  const html = await page('index.html');
  const close = html.slice(html.indexOf('class="close-section"'), html.indexOf('</main>'));
  const tiles = close.split('<div class="close-tile').slice(1);
  assert.equal(tiles.length, 11, 'a diamond of 11 prints: 3, 5, 3');
  const srcs = tiles.map((t) => t.match(/<img src="([^"]+)"/)[1]);
  assert.equal(new Set(srcs).size, srcs.length, `no photo twice: ${srcs}`);
  assert.match(tiles[5], /^ is-centre/, 'the 6th print is the middle of the diamond');
  for (const t of tiles) assert.match(t, /assets\/example\/example-frame\.svg/, 'every print gets the frame');
  assert.equal((close.match(/close-tile is-centre/g) || []).length, 1, 'one print in the middle');
  assert.match(close.split('close-tile is-centre')[1], /^[^>]*>\s*<img src="assets\/photos\/u-diplomas\.webp"/, "the graduates' selfie is in the middle");
  assert.doesNotMatch(close, /u-pyramid/, 'the How it works photo is not repeated here');
  assert.match(close, /<h2 id="close-title"><span class="close-lead">Your next batch,<\/span> <span class="close-key">framed in one go\.<\/span><\/h2>/);
  assert.match(close, /class="close-action"[\s\S]*href="frame\/"/);
  assert.doesNotMatch(close, /close-sun|close-night/, 'the sunrise is gone');
  const css = await page('style.css');
  assert.doesNotMatch(css, /close-sun|close-night/);
  assert.match(html, /<script type="module" src="assets\/js\/close-scene\.js"><\/script>/, 'a small script feeds the scene the scroll');
  assert.match(css, /\.close-section\.is-live \{[^}]*height: 400svh/, 'two screens of scroll drive the scene, with pinned slack at each end');
  assert.match(css, /\.is-live \.close-stage \{[^}]*position: sticky/, 'the stage stays pinned while it plays');
  assert.doesNotMatch(css, /view-timeline: --close/, 'no longer tied straight to the scrollbar');
  assert.match(css, /\.close-action:focus-within \{[^}]*opacity: 1 !important/, 'a focused button always shows');
});

test('the landing footer continues the night; the credits footer stays light', async () => {
  assert.match(await page('index.html'), /<footer class="site-footer site-footer--night">/);
  assert.doesNotMatch(await page('credits.html'), /site-footer--night/);
});

test('the landing footer is a directory, a legal row and the name set large', async () => {
  const html = await page('index.html');
  const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
  const cols = footer.slice(footer.indexOf('class="footer-cols"'), footer.indexOf('class="footer-legal"'));
  for (const href of ['frame/', '#how-it-works', '#privacy', 'https://github.com/codebyjhade/Framori"', 'https://github.com/codebyjhade/Framori/blob/main/PRIVACY.md', 'credits.html']) {
    assert.ok(cols.includes(`href="${href}`), `the directory links ${href}`);
  }
  const legal = footer.slice(footer.indexOf('class="footer-legal"'));
  assert.match(legal, /&copy; 2026 Framori/);
  assert.match(legal, /href="https:\/\/github\.com\/codebyjhade\/Framori\/blob\/main\/LICENSE"/, 'links the MIT license');
  assert.match(legal, /BRYAN JHADE EBUAN/);
  assert.match(footer, /<p class="footer-name" aria-hidden="true">Framor<span class="footer-i">ı<span class="footer-dot"><\/span><\/span><\/p>/, "the name set large, the i dotted with the logo's mint dot");
});

test('on phones the hero demo reads as the tool\'s Review screen', async () => {
  const html = await page('index.html');
  const win = html.slice(html.indexOf('class="demo-window"'), html.indexOf('class="demo-pause"'));
  assert.match(win, /<strong>Review &amp; save<\/strong>/);
  assert.match(win, /Tap a photo to fix its crop\./);
  assert.match(win, /class="demo-progress"/);
  assert.equal((win.match(/class="demo-status-text"/g) || []).length, 2, 'a status in the bar and one in the phone foot');
  assert.equal((win.match(/class="demo-save"/g) || []).length, 2, 'Save all in the bar and in the phone foot');
  const css = await page('style.css');
  assert.match(css, /\n\.demo-head,\s*\n\.demo-foot \{\s*display: none;/, 'hidden above phone width');
  const phone = css.split('@media (max-width: 760px)').slice(1).map((b) => b.slice(0, b.search(/\n\}/)));
  assert.ok(phone.some((b) => /\.demo-foot \{[^}]*display: grid/.test(b)), 'shown on phones');
});

test('the close fits a phone: the wall never outgrows the screen, and the stage follows the browser bars', async () => {
  const css = await page('style.css');
  const phone = css.slice(css.indexOf('@media (max-width: 639px)'));
  // five rows of prints are 6.57 print-widths tall; with the nav they must fit the screen's height
  assert.match(phone.slice(0, phone.search(/\n\}/)), /--w: min\(26vw, calc\(\(100svh - 100px\) \/ 6\.6\)\)/);
  assert.match(css, /\.is-live \.close-stage \{[^}]*height: 100svh;\s*height: 100dvh;/, 'the full screen, also once the address bar hides');
});

test('the close\'s prints, frames and words are placed straight from --p, so every layer moves in the same frame', async () => {
  const css = await page('style.css');
  // paused keyframes moved by animation-delay let phone browsers draw a frame off its photo mid-scene
  assert.doesNotMatch(css, /@keyframes close-(pull|tile-in|land|stamp|copy|action)\b/);
  assert.match(css, /\.is-live \.close-wall \{[^}]*transform: scale\(calc\([^}]*var\(--t\)/);
  assert.match(css, /\.is-live \.is-centre \.close-tile-frame \{[^}]*var\(--land\)/);
  const phone = css.slice(css.indexOf('@media (max-width: 639px)'));
  const land = Number(phone.slice(0, phone.search(/\n\}/)).match(/--land: ([\d.]+)/)?.[1]);
  // the middle print is 3 print-widths (78vw at most) at the start: the landing frame stays on screen
  assert.ok(land > 1 && land * 0.78 <= 1, `the phone's landing frame fits the screen, got ${land}`);
});

test('the close\'s prints get their own layers only while the scene moves, so they are redrawn sharp at rest', async () => {
  const css = await page('style.css');
  assert.match(css, /\.is-live\.is-moving \.close-tile,\s*\n\.is-live\.is-moving \.close-tile-frame \{\s*will-change: transform, opacity;/);
  assert.doesNotMatch(css, /\n\.is-live \.close-tile,\s*\n\.is-live \.close-tile-frame \{\s*will-change/, 'never left on at rest');
  const js = await page('assets/js/close-scene.js');
  assert.match(js, /classList\.toggle\('is-moving'/);
});

test('the closing words keep side margins while the scene plays', async () => {
  const css = await page('style.css');
  const live = css.slice(css.indexOf('.is-live .close-stage {'), css.indexOf('}', css.indexOf('.is-live .close-stage {')));
  assert.match(live, /padding: 68px 24px 0;/, 'only the top padding changes for the nav; the sides keep 24px');
  assert.doesNotMatch(live, /padding: 0;/);
});

test('on phones the hero and the closing words share the 20px side margin', async () => {
  const css = await page('style.css');
  assert.match(css, /@media \(max-width: 520px\) \{[\s\S]*?\.wrap \{\s*width: calc\(100% - 40px\);/, 'hero: 20px each side');
  assert.match(css, /\.close-stage,\s*\.is-live \.close-stage \{\s*padding-inline: 20px;/, 'closing: 20px each side, also while the scene plays');
});

test('on load, coral viewfinder corners draw in around the headline once, and never when the entrance is skipped', async () => {
  const css = await page('style.css');
  assert.match(css, /\.hero h1 \{[^}]*position: relative;/);
  const base = css.slice(css.indexOf('.hero h1::before {'), css.indexOf('}', css.indexOf('.hero h1::before {')));
  assert.match(base, /var\(--coral\)/);
  assert.match(base, /opacity: 0;/, 'invisible at rest: no script or a skipped entrance shows no corners');
  assert.match(base, /pointer-events: none;/);
  // only while motion.js plays the entrance: when its safety mark wins on a slow connection it adds
  // .is-entered seconds later without .is-entering, and no corners may draw round words already read
  const play = css.match(/@media \(prefers-reduced-motion: no-preference\) \{\s*(\/\*[\s\S]*?\*\/\s*)?\.hero\.is-entering:not\(\.is-still\) h1::before \{[^}]*animation: hero-viewfinder (\d+)ms/);
  assert.ok(play, 'the corners play under .is-entering only');
  assert.ok(Number(play[2]) <= 1100, `done before motion.js takes .is-entering away (1150ms at the soonest), got ${play[2]}ms`);
  assert.match(css, /@keyframes hero-viewfinder \{/);
});

test('how it works plays each step as its panel comes into the screen, on every engine, done once the panel is wholly on screen', async () => {
  const css = await page('style.css');
  const html = await page('index.html');
  // no CSS scroll timeline: Safari before 26 has none, and every iPhone browser is Safari underneath,
  // so the steps are placed straight from --entry, which assets/js/scroll-steps.js writes (0 to 1)
  assert.doesNotMatch(css, /view-timeline: --how|@keyframes how-(frame-in|fan-spread|drop)/);
  assert.equal((html.match(/<div class="how-visual"[^>]* data-entry/g) || []).length, 3, 'each picture panel reports its entry');
  const rule = (sel) => { const at = css.lastIndexOf(`\n${sel} {`); return at < 0 ? '' : css.slice(at, css.indexOf('}', at)); };
  // a step rests where it always stood when nothing writes --entry: no script, reduced motion
  const frame = rule('.how-frame img');
  assert.match(frame, /--step: clamp\(0, var\(--entry, 1\) \/ 0\.7, 1\);/, 'the frame slides over the first 70% of the entry');
  const slide = Number(frame.match(/translateY\(calc\(-(\d+)% \*/)?.[1]);
  assert.ok(slide > 0 && slide <= 60, `part of the frame always shows in its tile, got -${slide}%`);
  assert.match(rule('.how-fan img:nth-child(1)'), /--step: clamp\(0, \(var\(--entry, 1\) - 0\.15\) \/ 0\.7, 1\);[\s\S]*translateX\(calc\(-1 \* var\(--fan-x\) \* var\(--open\)\)\)/, 'the fan opens from a stack to where it always rested');
  assert.match(rule('.how-fan img:nth-child(2)'), /translateX\(calc\(var\(--fan-x\) \* var\(--open\)\)\)/);
  // the smallest phones tuck the fan in by its spread alone, so it still opens there
  assert.match(css, /@media \(max-width: 359px\) \{\s*\.how-fan \{\s*--fan-x: 9%;\s*--fan-r: 6deg;/);
  assert.doesNotMatch(css, /translateX\(-9%\) rotate\(-6deg\)/);
  const drop = rule('.how-result img + img');
  assert.match(drop, /--step: clamp\(0, \(var\(--entry, 1\) - 0\.3\) \/ 0\.7, 1\);/);
  assert.match(drop, /scale\(calc\(1\.1 - 0\.13 \* min\(1, var\(--step\) \/ 0\.7\) \+ 0\.03 \* max\(0, \(var\(--step\) - 0\.7\) \/ 0\.3\)\)\)/, 'drops from 110%, dips to 0.97, settles, as in the close');
});

test('the privacy window rises onto its stack as the stack comes into the screen, on every engine, its words never hidden', async () => {
  const css = await page('style.css');
  const html = await page('index.html');
  assert.doesNotMatch(css, /view-timeline: --privacy|@keyframes privacy-rise/);
  assert.match(html, /<div class="privacy-stack" data-entry>/);
  const at = css.indexOf('\n.privacy-window {');
  const win = css.slice(at, css.indexOf('}', at));
  assert.match(win, /--step: clamp\(0, var\(--entry, 1\) \/ 0\.9, 1\);/, 'done by 90% of the entry');
  assert.match(win, /transform: translateY\(calc\(56px \* \(1 - var\(--step\)\)\)\) scale\(calc\(0\.97 \+ 0\.03 \* var\(--step\)\)\);/);
  assert.doesNotMatch(win, /opacity/, 'it rises, it never fades');
});

test('one scroll read a frame writes each panel\'s entry, and nothing under reduced motion', async () => {
  const { entryProgress } = await import('../assets/js/scroll-steps.js');
  // a panel whose layout top is at 1000, 200 tall, on an 800px screen
  assert.equal(entryProgress(200, 1000, 200, 800), 0, 'its top at the foot of the screen');
  assert.equal(entryProgress(300, 1000, 200, 800), 0.5);
  assert.equal(entryProgress(400, 1000, 200, 800), 1, 'wholly on screen');
  assert.equal(entryProgress(0, 1000, 200, 800), 0, 'still below');
  assert.equal(entryProgress(5000, 1000, 200, 800), 1, 'scrolled past: rests');
  assert.equal(entryProgress(300, 1000, 0, 800), 1, 'no height: at rest, never NaN');
  const js = await page('assets/js/scroll-steps.js');
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /addEventListener\('scroll', [^,]+, \{ passive: true \}\)/);
  assert.match(js, /setProperty\('--entry'/);
  assert.match(await page('index.html'), /<script type="module" src="assets\/js\/scroll-steps\.js"><\/script>/);
});
