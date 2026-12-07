// How it works and Privacy play their step as each panel comes into the screen, and back on the way up.
// One scroll read a frame writes each [data-entry] panel's --entry, from 0 (its top at the foot of the
// screen) to 1 (wholly on screen), and the CSS places the pictures from it, as the close does. CSS scroll
// timelines would do this alone, but Safari before 26 has none, and every iPhone browser is Safari underneath.

// How far a panel has come into the screen, from 0 to 1. top and height are its layout box, which the
// pictures moving inside it never change.
export function entryProgress(y, top, height, vh) {
  const from = top - vh;
  if (height <= 0) return y >= from ? 1 : 0;
  return Math.min(1, Math.max(0, (y - from) / height));
}

export function startScrollSteps(panels) {
  // reduced motion, or no panels: nothing is written and every picture rests where it always stood
  if (!panels.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const shown = new Map();
  let frame = 0;
  const paint = () => {
    frame = 0;
    for (const panel of panels) {
      let top = 0;
      for (let el = panel; el; el = el.offsetParent) top += el.offsetTop;
      const p = entryProgress(window.scrollY, top, panel.offsetHeight, window.innerHeight);
      if (shown.get(panel) !== p) panel.style.setProperty('--entry', p.toFixed(4));
      shown.set(panel, p);
    }
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(paint); };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  paint();
}

if (typeof document !== 'undefined') startScrollSteps([...document.querySelectorAll('[data-entry]')]);
