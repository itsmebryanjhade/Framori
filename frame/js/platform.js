export function detectPlatform({ userAgent, maxTouchPoints }) {
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  const os = ios ? 'ios' : /Android/.test(userAgent) ? 'android' : 'other';
  return { os, touch: maxTouchPoints > 0, inApp: /FBAN|FBAV|FB_IAB|Messenger|Instagram/i.test(userAgent) };
}

export function finishOptions({ os, canShareFiles }) {
  if (os === 'ios') return canShareFiles
    ? { primary: 'save-photos', secondary: 'send' }
    : { primary: 'zip', secondary: 'download-each' };
  if (os === 'android') return { primary: 'download-each', secondary: canShareFiles ? 'send' : 'zip' };
  return { primary: 'zip', secondary: 'download-each' };
}

export function actionLabel(action, count, os) {
  if (action === 'save-photos') return `Save ${count} to Photos`;
  if (action === 'download-each') return os === 'android' ? `Save ${count} to phone` : `Download ${count} photos`;
  if (action === 'zip') return 'Download ZIP';
  return 'Send';
}

export async function runShare(nav, files, title) {
  try {
    await nav.share({ files, title });
    return 'shared';
  } catch (err) {
    return err && err.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}
