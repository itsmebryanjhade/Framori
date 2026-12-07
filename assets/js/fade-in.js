// On a slow connection (a refresh on a phone) the photos arrive one by one after the words; each fades in
// as it lands instead of popping in from nothing. The animation has only a start keyframe, so it ends on
// whatever opacity the page gives the picture (the scroll-driven drop in How it works keeps its own).
// It is hidden until then: a slow image can be drawn a frame before its load event runs, which flashed.
export function fadeIn(images, reduced) {
  if (reduced) return;
  for (const img of images) {
    if (img.complete) continue;
    img.style.opacity = '0';
    img.addEventListener('load', () => {
      img.style.opacity = '';
      img.animate([{ opacity: 0, offset: 0 }], { duration: 400, easing: 'ease-out' });
    }, { once: true });
    img.addEventListener('error', () => { img.style.opacity = ''; }, { once: true });
  }
}

if (typeof document !== 'undefined') fadeIn(document.querySelectorAll('img'), matchMedia('(prefers-reduced-motion: reduce)').matches);
