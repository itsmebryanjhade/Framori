// The landing close: the stage stays pinned while the scroll plays the scene, forward and back.
// The scene follows the scroll with a soft lag and a speed limit, so a fast flick never rushes it,
// and the page cannot leave the scene, down or up, until the scene has caught up with that end.
export const MAX_RATE = 0.45; // scene progress per second: the whole scene takes at least ~2.2 s
const LAG_MS = 180;
// Pinned slack before and after the scene, in screens. A smooth scroll that runs past a hold lands
// here, where the stage is still pinned, so bringing it back to the hold shows nothing: no bounce.
const PAD = 0.5;

// How far the scroll is through the scene, from 0 to 1.
export function progressOf(y, from, to) {
  return to > from ? Math.min(1, Math.max(0, (y - from) / (to - from))) : 1;
}

// One frame of easing toward the scroll position, never faster than MAX_RATE.
export function follow(current, target, dt) {
  const eased = (target - current) * (1 - Math.exp(-dt / LAG_MS));
  const cap = (MAX_RATE * dt) / 1000;
  return current + Math.max(-cap, Math.min(cap, eased));
}

// The scene counts as finished once its last beat, the button, has landed (at 97% of it).
export const DONE = 0.98;

// Where to hold the page, or null: in the slack past either end of the scene before the scene has
// caught up with that end. Beyond the slack the page has jumped (a link), and is left alone.
export function holdAt(y, from, to, pad, current) {
  if (y > to && y <= to + pad && current < DONE) return to;
  if (y < from && y >= from - pad && current > 1 - DONE) return from;
  return null;
}

const KEYS = { ' ': 1, PageDown: 1, ArrowDown: 1, End: 1, PageUp: -1, ArrowUp: -1, Home: -1 };

export function startCloseScene(section) {
  // Reduced motion keeps the still frame: the CSS only plays the scene on .is-live.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  section.classList.add('is-live');

  // the scene's stretch of the page; the end is a pixel early, as the footer overlaps the close by 1px
  const edges = () => {
    const top = section.getBoundingClientRect().top + window.scrollY;
    const pad = window.innerHeight * PAD;
    return { from: top + pad, to: top + section.offsetHeight - window.innerHeight - 1 - pad, pad };
  };
  const target = () => { const e = edges(); return progressOf(window.scrollY, e.from, e.to); };
  let current = target(); // a reload mid-scene starts where the page is, without replaying
  let frame = 0;
  let last = 0;
  let jumping = 0; // a link's smooth scroll is passing through: no holds until it stops
  const paint = () => section.style.setProperty('--p', current.toFixed(4));
  // the prints get their own layers while the scene moves (smooth), and lose them at rest, so the
  // browser redraws them sharp at their size: a layer drawn small and stretched 3 times is blurry
  const moving = (on) => section.classList.toggle('is-moving', on);

  const step = (now) => {
    const goal = target();
    current = follow(current, goal, Math.min(now - last, 64));
    last = now;
    if (Math.abs(goal - current) < 0.0005) {
      current = goal;
      frame = 0;
      moving(false);
    } else {
      frame = requestAnimationFrame(step);
    }
    paint();
  };

  // Stop a scroll that would leave the scene before it has caught up, and set the page at the hold.
  // The whole stretch around the scene is pinned, so the move to the hold doesn't show.
  const stop = (event, distance) => {
    const y = window.scrollY;
    const { from, to, pad } = edges();
    if (jumping || y < from - pad || y > to + pad) return;
    const hold = holdAt(Math.min(to + pad, Math.max(from - pad, y + distance)), from, to, pad, current);
    if (hold === null) return;
    event.preventDefault();
    if (y !== hold) window.scrollTo({ top: hold, behavior: 'instant' });
  };
  const onWheel = (event) => {
    if (event.deltaY) stop(event, event.deltaY * (event.deltaMode === 1 ? 16 : 1));
  };
  let touchY = 0;
  const onTouchStart = (event) => { touchY = event.touches[0].clientY; };
  const onTouchMove = (event) => {
    const y = event.touches[0].clientY;
    stop(event, touchY - y); // the finger moving up scrolls the page down
    touchY = y;
  };
  const onKey = (event) => {
    let way = KEYS[event.key];
    if (!way) return;
    if (event.target.closest?.('input, textarea, select')) return; // typing, not scrolling
    if (event.key === ' ' && event.target.closest?.('button, a')) return; // space presses it
    if (event.key === ' ' && event.shiftKey) way = -1;
    stop(event, way * window.innerHeight);
  };
  const onClick = (event) => {
    if (event.target.closest?.('a[href^="#"]')) jumping = setTimeout(() => { jumping = 0; }, 3000);
  };

  const onScroll = () => {
    if (jumping) { // keep the link's pass free until its scroll stops
      clearTimeout(jumping);
      jumping = setTimeout(() => { jumping = 0; }, 150);
    } else {
      // a smooth scroll or a fling that ran past a hold, or a scrollbar drag, is brought back to it
      const { from, to, pad } = edges();
      const hold = holdAt(window.scrollY, from, to, pad, current);
      if (hold !== null) window.scrollTo({ top: hold, behavior: 'instant' });
    }
    if (frame || Math.abs(target() - current) < 0.0005) return;
    last = performance.now();
    moving(true);
    frame = requestAnimationFrame(step);
  };

  paint();
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: false });
  window.addEventListener('keydown', onKey);
  document.addEventListener('click', onClick);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
}

if (typeof document !== 'undefined') {
  const section = document.querySelector('.close-section');
  if (section) startCloseScene(section);
}
