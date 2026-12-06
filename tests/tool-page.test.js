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
