import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectPlatform, finishOptions, actionLabel, runShare } from '../frame/js/platform.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36';
const ANDROID_FB = 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/125.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/450.0.0.38.108;]';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

test('detectPlatform', () => {
  assert.deepEqual(detectPlatform({ userAgent: IPHONE, maxTouchPoints: 5 }), { os: 'ios', touch: true, inApp: false });
  assert.equal(detectPlatform({ userAgent: MAC, maxTouchPoints: 5 }).os, 'ios');
  assert.equal(detectPlatform({ userAgent: MAC, maxTouchPoints: 0 }).os, 'other');
  assert.equal(detectPlatform({ userAgent: ANDROID, maxTouchPoints: 5 }).os, 'android');
  assert.equal(detectPlatform({ userAgent: ANDROID_FB, maxTouchPoints: 5 }).inApp, true);
  const win = detectPlatform({ userAgent: WINDOWS, maxTouchPoints: 0 });
  assert.equal(win.os, 'other');
  assert.equal(win.touch, false);
});

test('finishOptions table', () => {
  const rows = [
    ['ios', true, 'save-photos', 'send'],
    ['ios', false, 'zip', 'download-each'],
    ['android', true, 'download-each', 'send'],
    ['android', false, 'download-each', 'zip'],
    ['other', true, 'zip', 'download-each'],
    ['other', false, 'zip', 'download-each'],
  ];
  for (const [os, canShareFiles, primary, secondary] of rows) {
    assert.deepEqual(finishOptions({ os, canShareFiles }), { primary, secondary }, `${os} ${canShareFiles}`);
  }
});

test('actionLabel', () => {
  assert.equal(actionLabel('download-each', 24, 'android'), 'Save 24 to phone');
  assert.equal(actionLabel('download-each', 24, 'other'), 'Download 24 photos');
  assert.equal(actionLabel('save-photos', 3, 'ios'), 'Save 3 to Photos');
  assert.equal(actionLabel('zip', 3, 'other'), 'Download ZIP');
  assert.equal(actionLabel('send', 3, 'ios'), 'Send');
});

test('runShare', async () => {
  const files = [{ name: 'a.jpg' }];
  let got;
  assert.equal(await runShare({ share: async (d) => { got = d; } }, files, 'T'), 'shared');
  assert.deepEqual(got, { files, title: 'T' });
  const abort = Object.assign(new Error('x'), { name: 'AbortError' });
  assert.equal(await runShare({ share: async () => { throw abort; } }, files, 'T'), 'cancelled');
  assert.equal(await runShare({ share: async () => { throw new TypeError('no'); } }, files, 'T'), 'failed');
});
