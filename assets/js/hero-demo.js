// The landing hero's demo: the org frame lands on each photo in turn, holds on "Ready", then starts over.
const FRAME_MS = 250;
const HOLD_MS = 2400;
const RESTART_MS = 600;

export function demoStep(state, total) {
  if (state.phase === 'hold') return { framed: 0, phase: 'framing' };
  const framed = Math.min(state.framed + 1, total);
  return { framed, phase: framed === total ? 'hold' : 'framing' };
}

export function statusText(framed, total) {
  return framed >= total ? `Ready · ${total} of ${total}` : `Framed ${framed} of ${total}`;
}

// How much of the batch is framed, from 0 to 1: the phone's progress line.
export function framedShare(framed, total) {
  return total > 0 ? Math.min(1, framed / total) : 0;
}

// How far the window has come flat, from 0 to 1: tilted while it only peeks (until it is peek + 40px into
// the screen), flat once its middle reaches the middle of the screen. top and height are its layout box,
// which its own tilt never moves.
export function tiltProgress(y, top, height, vh, peek) {
  const from = top - vh + peek + 40;
  const to = top - vh + (vh + height) / 2;
  return to > from ? Math.min(1, Math.max(0, (y - from) / (to - from))) : 1;
}

// The window lies back like a laptop lid and comes flat as the page scrolls, from one scroll read a frame
// written to --tilt-p (as the close does): CSS scroll timelines time a moving subject by its own transform
// in WebKit (bugs.webkit.org 285990), and Safari before 26 has none, so every engine gets this one path.
export function startTilt(hero, shell) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let frame = 0;
  let shown = -1;
  const paint = () => {
    frame = 0;
    let top = 0;
    for (let el = shell; el; el = el.offsetParent) top += el.offsetTop;
    const peek = parseFloat(getComputedStyle(hero).getPropertyValue('--peek')) || 0;
    const p = tiltProgress(window.scrollY, top, shell.offsetHeight, window.innerHeight, peek);
    if (p !== shown) shell.style.setProperty('--tilt-p', (shown = p).toFixed(4));
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(paint); };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  paint();
}

export function startHeroDemo(root) {
  const win = root.querySelector('.demo-window');
  const statuses = root.querySelectorAll('.demo-status-text'); // the bar's, and the phone foot's
  const pause = root.querySelector('.demo-pause');
  const allTiles = [...root.querySelectorAll('.demo-tile')];
  // Phones show only the first tiles; count the ones on screen so the status matches what is seen.
  const shown = () => allTiles.filter((tile) => tile.offsetParent !== null);

  let tiles = shown();
  let state = { framed: 0, phase: 'framing' };
  let timer = 0;
  let inView = false;
  let paused = false;

  const render = () => {
    allTiles.forEach((tile, i) => tile.classList.toggle('is-framed', i < state.framed));
    win.classList.toggle('is-done', state.phase === 'hold');
    statuses.forEach((status) => { status.textContent = statusText(state.framed, tiles.length); });
    win.style.setProperty('--framed', framedShare(state.framed, tiles.length));
  };

  const finish = () => {
    tiles = shown();
    state = { framed: tiles.length, phase: 'hold' };
    render();
  };

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    finish();
    pause.hidden = true;
    return;
  }

  const delay = () => (state.phase === 'hold' ? HOLD_MS : state.framed === 0 ? RESTART_MS : FRAME_MS);
  const tick = () => {
    if (state.phase === 'hold') tiles = shown();
    state = demoStep(state, tiles.length);
    render();
    timer = setTimeout(tick, delay());
  };
  const sync = () => {
    clearTimeout(timer);
    timer = 0;
    if (inView && !paused && !document.hidden) timer = setTimeout(tick, delay());
  };

  pause.addEventListener('click', () => {
    paused = !paused;
    pause.setAttribute('aria-pressed', String(paused));
    pause.setAttribute('aria-label', paused ? 'Play the demo' : 'Pause the demo');
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(root);

  render();
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('[data-hero-demo]');
  if (root) startHeroDemo(root);
  const shell = root?.querySelector('.demo-shell');
  if (shell) startTilt(root.closest('.hero'), shell);
}
