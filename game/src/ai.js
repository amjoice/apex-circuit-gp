// The rival drivers. Each one aims at a lookahead point on the racing line,
// brakes for the curvature it can see coming, carries a personal lateral
// offset so the field does not run in single file, and rubber-bands gently
// toward the player's pace so the race stays close for all three laps.

export function createDriver(rival, random) {
  return {
    skill: rival.skill,
    aggression: rival.aggression,
    offset: (random() - 0.5) * 22,
    wobblePhase: random() * Math.PI * 2,
    mistakeTimer: 4 + random() * 14,
    mistake: 0,
  };
}

function angleDifference(target, current) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * One step of AI control for `car`. `playerProgress` is the player's total
 * race progress (laps plus lap fraction); the rubber band reads the gap to
 * it. Returns a control object in the same shape the player produces.
 */
export function driveAi(driver, car, track, dt, playerProgress, elapsed) {
  driver.mistakeTimer -= dt;
  if (driver.mistakeTimer <= 0) {
    driver.mistakeTimer = 6 + Math.abs(Math.sin(elapsed * 0.7 + driver.wobblePhase)) * 16;
    driver.mistake = driver.aggression * 0.35;
  }
  driver.mistake = Math.max(0, driver.mistake - dt * 0.12);

  const gap = car.raceProgress - playerProgress;
  const band = Math.max(0.93, Math.min(1.07, 1 - gap * 0.16));
  const pace = driver.skill * band * (1 - driver.mistake * 0.12);

  const lookDistance = 60 + car.speed * 0.42;
  const wobble = Math.sin(elapsed * 0.5 + driver.wobblePhase) * 5;
  const target = track.lookahead(car.trackIndex, lookDistance, driver.offset + wobble);
  const heading = Math.atan2(target.y - car.y, target.x - car.x);
  const error = angleDifference(heading, car.angle);
  const steer = Math.max(-1, Math.min(1, error * 2.4));

  const curve = track.curveAhead(car.trackIndex, 62 + car.speed * 0.42);
  const cornerSpeed = car.topSpeed * Math.max(0.4, 1 - curve * 1.14) * pace;
  const wanted = Math.min(car.topSpeed * pace, Math.max(cornerSpeed, 95));

  let throttle = 0;
  let brake = 0;
  if (car.speed < wanted) throttle = Math.min(1, (wanted - car.speed) / 60 + 0.35);
  else if (car.speed > wanted + 14) brake = Math.min(1, (car.speed - wanted) / 80);

  // A rival right on the tail of another car lifts off instead of punting it.
  return { throttle, brake, steer, handbrake: false, wanted };
}

/** Back off when another car is directly ahead within a car length or two. */
export function avoidTraffic(control, car, others) {
  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);
  for (const other of others) {
    if (other === car) continue;
    const dx = other.x - car.x;
    const dy = other.y - car.y;
    const ahead = dx * forwardX + dy * forwardY;
    const side = -dx * forwardY + dy * forwardX;
    if (ahead > 0 && ahead < 42 && Math.abs(side) < 13) {
      control.throttle = Math.min(control.throttle, 0.25);
      control.steer += side >= 0 ? -0.35 : 0.35;
      control.steer = Math.max(-1, Math.min(1, control.steer));
    }
  }
  return control;
}
