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
}
