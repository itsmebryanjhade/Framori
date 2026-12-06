import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const page = (name) => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
// The opening tag of the element with this id, or ''.
const tagOf = (html, id) => {
  const at = html.indexOf(` id="${id}"`);
  return at < 0 ? '' : html.slice(html.lastIndexOf('<', at), html.indexOf('>', at) + 1);
};
const classesOf = (html, id) => (tagOf(html, id).match(/class="([^"]*)"/)?.[1] ?? '').split(' ');
// Everything from the element with this id up to its section's or dialog's end.
const block = (html, id, end = '</section>') => html.slice(html.indexOf(` id="${id}"`), html.indexOf(end, html.indexOf(` id="${id}"`)));

test('the tool shares the landing look', async () => {
  const html = await page('frame/index.html');
  const css = await page('frame/frame.css');
  assert.match(await page('style.css'), /\.landing,\s*\.tool-page,/, 'Instrument Sans on the tool page');
  assert.doesNotMatch(html, /button-primary|section-kicker/);
  for (const id of ['frames-next', 'choose-photos', 'prepare-btn', 'finish-primary', 'apply-edit']) {
    assert.ok(classesOf(html, id).includes('button-coral'), `${id} is the coral main button`);
  }
  assert.doesNotMatch(css, /var\(--violet/, 'no violet on controls');
  assert.equal((html.match(/class="step-bar"/g) || []).length, 4, 'every step has a bottom bar');
});

test('the frames screen leads with adding a frame', async () => {
  const html = await page('frame/index.html');
  const drop = block(html, 'frames-drop', '</div>');
  assert.match(drop, /id="add-frame"[^>]*>Choose a PNG frame</);
  assert.match(drop, /Transparent PNG · up to 25 MB/);
  assert.match(tagOf(html, 'frames-next'), /aria-describedby="frames-hint"/);
  assert.match(html, /id="frames-hint"/);
  const switchText = block(html, 'use-for-all-row', '</label>').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  assert.match(switchText, /Use this frame for every photo\. Turn off to pick one portrait and one landscape frame\./);
  assert.match(block(html, 'saved-frames', '</ul>'), /id="add-frame-tile"/);
});

test('the photos screen is one drop area with a fan of prints and a quiet Back', async () => {
  const html = await page('frame/index.html');
  const photos = block(html, 'step-photos');
  assert.equal((block(photos, 'photos-drop', 'id="choose-photos"').match(/<i>/g) || []).length, 3, 'a fan of three blank prints');
  assert.match(photos, /class="photo-fan"/);
  assert.match(photos, /JPG, PNG or WebP · up to 50 MB each · up to 100<span class="drop-hint"> · or drop them here<\/span>/);
  const bar = photos.slice(photos.indexOf('class="step-bar"'));
  assert.ok(classesOf(bar, 'photos-back').includes('link-button'), 'Back is a quiet link in the bar');
});

test('review keeps the frame uncovered and puts the batch count in the bar', async () => {
  const html = await page('frame/index.html');
  const review = block(html, 'step-review');
  assert.match(block(review, 'settings-btn', '</button>'), /<svg[\s\S]*<span class="settings-label">Settings<\/span>/);
  assert.doesNotMatch(tagOf(html, 'prepare-progress'), /\shidden/);
  const bar = review.slice(review.indexOf('class="step-bar"'));
  assert.match(bar, /id="prepare-count"/);
  assert.match(bar, /id="prepare-progress"/);
  assert.match(block(review, 'review-grid', '</ul>'), /id="add-more"/);
  const card = block(html, 'photo-card-template', '</template>');
  assert.ok(card.indexOf('<canvas') < card.indexOf('class="photo-card-footer"'), 'name and buttons under the photo');
});

test('done shows a stack of the framed photos, then the finish', async () => {
  const html = await page('frame/index.html');
  const done = block(html, 'step-done');
  assert.ok(done.includes('id="done-stack"'), 'the stack is on the Done screen');
  assert.ok(done.indexOf('id="done-stack"') < done.indexOf('id="done-title"'), 'stack before the heading');
  assert.ok(classesOf(html, 'frame-more').includes('link-button'), 'Frame more photos is a quiet link');
});

test('settings are radio groups with the same values', async () => {
  const html = await page('frame/index.html');
  const dialog = html.slice(html.indexOf('id="settings-dialog"'), html.indexOf('</dialog>', html.indexOf('id="settings-dialog"')));
  assert.doesNotMatch(dialog, /<select/);
  const values = (name) => [...dialog.matchAll(new RegExp(`name="${name}" value="([^"]+)"`, 'g'))].map((m) => m[1]);
  assert.deepEqual(values('resolution'), ['social', 'photo', 'frame']);
  assert.deepEqual(values('format'), ['jpeg', 'png']);
  assert.deepEqual(values('naming'), ['original', 'sequence']);
  for (const text of ['2048 px · best for Facebook', 'Full size of the photo', 'Size of the frame', 'Photo name + framed', 'Numbered', 'Settings apply to every photo in this batch.'])
    assert.ok(dialog.includes(text), text);
  assert.match(dialog, /id="quality-row"/);
  assert.match(dialog, /id="name-example"/);
  assert.match(dialog, /id="zip-name"[\s\S]*?\.zip/);
});

test('the crop editor is titled for the job and its buttons match the tool', async () => {
  const html = await page('frame/index.html');
  const editor = block(html, 'photo-editor', '</dialog>');
  assert.match(block(html, 'editor-title', '</h2>'), /Adjust the crop/);
  assert.doesNotMatch(editor, /section-kicker/);
  assert.deepEqual(classesOf(html, 'reset-edit'), ['link-button']);
  for (const id of ['rotate-left', 'rotate-right']) assert.ok(classesOf(html, id).includes('button-secondary'), id);
  assert.ok(classesOf(html, 'apply-edit').includes('button-coral'));
});

test('final review: a stray tap cannot delete a frame', async () => {
  const app = await page('frame/js/app.js');
  const css = await page('frame/frame.css');
  assert.match(app, /function deleteFrame\(frame\) \{\s*if \(!confirm\(/, 'delete asks first');
  assert.match(css, /@media \(hover: none\) \{\s*\.frame-delete \{\s*width: 44px;\s*height: 44px;/, '44px target on touch');
});

test('final review: the crop editor fits a phone held sideways', async () => {
  const css = await page('frame/frame.css');
  const short = css.slice(css.lastIndexOf('@media (max-height: 480px)')); // after the editor's base rules, so it wins
  assert.match(short.slice(0, short.indexOf('\n}')), /\.editor-footer p[\s\S]*#editor-canvas/);
});

test('final review: the done stack copies the small review previews', async () => {
  const app = await page('frame/js/app.js');
  assert.match(app, /function showDoneStack\(\) \{[\s\S]*?reviewGrid\.querySelectorAll\('canvas'\)/);
  assert.doesNotMatch(app, /clearDoneStack/);
  assert.match(await page('frame/frame.css'), /\.done-stack canvas \{/);
});
