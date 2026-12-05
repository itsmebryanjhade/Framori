import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, createStepper } from '../frame/js/steps.js';

function setup() {
  const target = new EventTarget();
  const stack = [];
  const history = {
    pushState(state) { stack.push(state); },
    replaceState(state) { if (stack.length) stack[stack.length - 1] = state; else stack.push(state); },
    back() {
      stack.pop();
      const ev = new Event('popstate');
      ev.state = stack[stack.length - 1];
      target.dispatchEvent(ev);
    },
  };
  const steps = [];
  let closes = 0;
  const stepper = createStepper({ history, target, onStep: (s) => steps.push(s), onOverlayClose: () => { closes++; } });
  return { stack, steps, stepper, history, closes: () => closes };
}

test('STEPS order', () => {
  assert.deepEqual(STEPS, ['frames', 'photos', 'review', 'done']);
});

test('back from review returns to photos', () => {
  const { steps, stepper, history } = setup();
  stepper.start('frames');
  stepper.go('photos');
  stepper.go('review');
  history.back();
  assert.equal(steps.at(-1), 'photos');
  assert.equal(stepper.current(), 'photos');
});

test('back with overlay open closes the overlay only', () => {
  const { steps, stepper, history, closes } = setup();
  stepper.start('frames');
  stepper.go('photos');
  stepper.go('review');
  stepper.openOverlay();
  const before = steps.length;
  history.back();
  assert.equal(closes(), 1);
  assert.equal(stepper.current(), 'review');
  assert.equal(steps.length, before);
});

test('closeOverlay pops the overlay entry and calls onOverlayClose once', () => {
  const { stack, stepper, closes } = setup();
  stepper.start('frames');
  stepper.go('photos');
  const len = stack.length;
  stepper.openOverlay();
  assert.equal(stack.length, len + 1);
  stepper.closeOverlay();
  assert.equal(stack.length, len);
  assert.equal(closes(), 1);
  stepper.closeOverlay();
  assert.equal(stack.length, len);
  assert.equal(closes(), 1);
});

test('destroy stops listening', () => {
  const { steps, stepper, history } = setup();
  stepper.start('frames');
  stepper.go('photos');
  stepper.destroy();
  const n = steps.length;
  history.back();
  assert.equal(steps.length, n);
});
