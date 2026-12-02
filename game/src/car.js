// One car's physics: a top-down arcade model with real drift. Velocity is
// split into forward and lateral parts; grip bleeds the lateral part away,
// the handbrake stops it bleeding, and the car slides. Grass drags, nitro
// shoves, and the tyre wall at the grass edge bounces a car back gently.

import { CAR, GRASS_MARGIN, ROAD_HALF } from './config.js';

export function createCar(spec, slot) {
  return {
    name: spec.name,
    shape: spec.shape,
    colour: spec.colour,
    accent: spec.accent,
    isPlayer: Boolean(spec.isPlayer),
    topSpeed: spec.topSpeed,
    accel: spec.accel,
    grip: spec.grip,
    turnRate: spec.turn,
    x: slot.x,
    y: slot.y,
    angle: slot.angle,
    vx: 0,
    vy: 0,
    speed: 0,
    steerVisual: 0,
    drifting: false,
    slip: 0,
    offRoad: false,
    nitro: 0,
    trackIndex: slot.index,
    lateral: 0,
    lap: 1,
    checkpoint: 0,
    raceProgress: 0,
    finished: false,
    finishTime: 0,
    bestLap: 0,
    lapStart: 0,
    lapTimes: [],
    wrongWay: false,
  };
}

/**
 * Advance one car by dt. `control` is { throttle, brake, steer, handbrake }
 * with throttle/brake in [0, 1] and steer in [-1, 1]. `track` answers the
 * nearest-centreline query that decides road, grass and wall.
 */
export function stepCar(car, control, dt, track) {
  const near = track.nearest(car.x, car.y, car.trackIndex);
  car.trackIndex = near.index;
  car.lateral = near.lateral;
  car.offRoad = near.distance > ROAD_HALF;

  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);
  let forwardSpeed = car.vx * forwardX + car.vy * forwardY;
  let lateralSpeed = -car.vx * forwardY + car.vy * forwardX;

  const topSpeed = car.topSpeed * (car.offRoad ? CAR.grassTopFactor : 1) + (car.nitro > 0 ? CAR.nitroBoost : 0);

  if (control.throttle > 0) {
    forwardSpeed += car.accel * control.throttle * dt * (1 - Math.max(0, forwardSpeed) / (topSpeed * 1.15));
  }
  if (control.brake > 0) {
    if (forwardSpeed > 8) forwardSpeed -= CAR.brake * control.brake * dt;
    else forwardSpeed = Math.max(-CAR.reverseTop, forwardSpeed - car.accel * 0.55 * control.brake * dt);
  }

  const drag = car.offRoad ? CAR.grassDrag : CAR.drag;
  forwardSpeed -= forwardSpeed * drag * dt * 0.28;
  if (control.throttle === 0 && control.brake === 0) forwardSpeed -= forwardSpeed * 0.35 * dt;
  forwardSpeed = Math.min(forwardSpeed, topSpeed);

  // Steering only bites while rolling; the handbrake turns sharper and lets
  // the tail step out by cutting the lateral grip.
  const roll = Math.min(1, Math.abs(forwardSpeed) / 90);
  const drift = control.handbrake && Math.abs(forwardSpeed) > 70;
  car.drifting = drift;
  const turn = car.turnRate * (drift ? CAR.driftTurnBoost : 1) * roll * Math.sign(forwardSpeed || 1);
  car.angle += control.steer * turn * dt;
  car.steerVisual = control.steer * roll;

  const grip = car.grip * (drift ? CAR.driftGripFactor : 1) * (car.offRoad ? 0.55 : 1);
  lateralSpeed -= lateralSpeed * Math.min(1, grip * dt * 3.2);
  car.slip = Math.abs(lateralSpeed);

  const newForwardX = Math.cos(car.angle);
  const newForwardY = Math.sin(car.angle);
  car.vx = newForwardX * forwardSpeed - newForwardY * lateralSpeed;
  car.vy = newForwardY * forwardSpeed + newForwardX * lateralSpeed;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);

  if (car.nitro > 0) car.nitro = Math.max(0, car.nitro - dt);

  // Tyre wall: past the grass margin, push the car back to the boundary and
  // kill the outward part of its velocity with a soft bounce.
  const after = track.nearest(car.x, car.y, car.trackIndex);
  car.trackIndex = after.index;
  car.lateral = after.lateral;
  const limit = ROAD_HALF + GRASS_MARGIN;
  if (after.distance > limit) {
    const s = track.sampleAt(after.index);
    const side = after.lateral >= 0 ? 1 : -1;
    car.x = s.x + s.nx * side * limit;
    car.y = s.y + s.ny * side * limit;
    const outward = car.vx * s.nx * side + car.vy * s.ny * side;
    if (outward > 0) {
      car.vx -= s.nx * side * outward * (1 + CAR.wallBounce);
      car.vy -= s.ny * side * outward * (1 + CAR.wallBounce);
    }
    car.speed = Math.hypot(car.vx, car.vy);
  }
}

/** Gentle car-to-car contact: overlapping cars push apart and trade a little speed. */
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = 24;
  if (dist === 0 || dist >= minDist) return false;
  const push = (minDist - dist) / 2;
  const ux = dx / dist;
  const uy = dy / dist;
  a.x -= ux * push;
  a.y -= uy * push;
  b.x += ux * push;
  b.y += uy * push;
  const closing = (a.vx - b.vx) * ux + (a.vy - b.vy) * uy;
  if (closing > 0) {
    a.vx -= ux * closing * 0.45;
    a.vy -= uy * closing * 0.45;
    b.vx += ux * closing * 0.45;
    b.vy += uy * closing * 0.45;
  }
  return true;
}
