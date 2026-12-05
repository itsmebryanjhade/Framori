export const STEPS = ['frames', 'photos', 'review', 'done'];

// Maps steps onto browser history so the phone Back button walks steps and closes the editor overlay.
export function createStepper({ history, target, onStep, onOverlayClose }) {
  let step = null;
  let overlay = false;

  function onPop(event) {
    if (overlay) {
      overlay = false;
      onOverlayClose();
      return;
    }
    const s = event.state && event.state.step;
    if (!s) return;
    step = s;
    onStep(s);
  }
  target.addEventListener('popstate', onPop);

  return {
    start(s) {
      step = s;
      history.replaceState({ step: s }, '');
      onStep(s);
    },
    go(s) {
      step = s;
      history.pushState({ step: s }, '');
      onStep(s);
    },
    current: () => step,
    openOverlay() {
      if (overlay) return;
      overlay = true;
      history.pushState({ step, overlay: true }, '');
    },
    // The popstate handler does the close, so onOverlayClose fires once however the entry is popped.
    closeOverlay() {
      if (overlay) history.back();
    },
    destroy() {
      target.removeEventListener('popstate', onPop);
    },
  };
}
