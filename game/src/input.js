// Keyboard and mouse input. Held keys steer the car; one-shot presses
// (confirm, pause, restart, car choice) are queued as bit flags and taken
// once by the loop. Holding the mouse button drives toward the pointer, so
// the whole race is playable with the mouse alone.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_CAR_1 = 8;
export const ACTION_CAR_2 = 16;
export const ACTION_CAR_3 = 32;

const THROTTLE = new Set(['ArrowUp', 'KeyW']);
const BRAKE = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const HANDBRAKE = new Set(['ShiftLeft', 'ShiftRight', 'Space']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const RESTART = new Set(['KeyR']);
const CARS = { Digit1: ACTION_CAR_1, Digit2: ACTION_CAR_2, Digit3: ACTION_CAR_3 };

export function createInput(canvas) {
  const held = { throttle: false, brake: false, left: false, right: false, handbrake: false };
  const pointer = { down: false, x: FIELD.width / 2, y: FIELD.height / 2 };
  let actions = 0;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    pointer.y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
  }

  window.addEventListener('keydown', (event) => {
    if (THROTTLE.has(event.code)) held.throttle = true;
    else if (BRAKE.has(event.code)) held.brake = true;
    else if (LEFT.has(event.code)) held.left = true;
    else if (RIGHT.has(event.code)) held.right = true;
    else if (HANDBRAKE.has(event.code)) {
      held.handbrake = true;
      if (!event.repeat && event.code === 'Space') actions |= ACTION_CONFIRM;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (CARS[event.code]) {
      if (!event.repeat) actions |= CARS[event.code];
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (THROTTLE.has(event.code)) held.throttle = false;
    else if (BRAKE.has(event.code)) held.brake = false;
    else if (LEFT.has(event.code)) held.left = false;
    else if (RIGHT.has(event.code)) held.right = false;
    else if (HANDBRAKE.has(event.code)) held.handbrake = false;
  });
  window.addEventListener('blur', () => {
    held.throttle = false;
    held.brake = false;
    held.left = false;
    held.right = false;
    held.handbrake = false;
    pointer.down = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    toField(event);
    pointer.down = true;
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointermove', toField);
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  return {
    held,
    pointer,
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The player's control for this step, from keys or the held pointer. */
    controlFor(car) {
      if (pointer.down) {
        const dx = pointer.x - car.x;
        const dy = pointer.y - car.y;
        const dist = Math.hypot(dx, dy);
        let diff = Math.atan2(dy, dx) - car.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return {
          throttle: dist > 26 ? 1 : 0,
          brake: dist <= 26 && car.speed > 60 ? 0.6 : 0,
          steer: Math.max(-1, Math.min(1, diff * 2.2)),
          handbrake: held.handbrake,
        };
      }
      return {
        throttle: held.throttle ? 1 : 0,
        brake: held.brake ? 1 : 0,
        steer: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        handbrake: held.handbrake,
      };
    },
  };
}
