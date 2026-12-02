// The screenshot scenes behind ?shot=cover|drift|battle|finish. Each one
// plays the real rules forward from a fresh world with the player driven by
// the same AI the rivals use, so every frame is what a real race looks like
// and the same seed always gives the same frame.

import { STEP } from './config.js';
import { createDriver, driveAi, avoidTraffic } from './ai.js';
import { EVENT_FINISH, PHASE_COUNTDOWN } from './world.js';
import { SCREEN_RACE, SCREEN_TITLE } from './render.js';

function autopilot(world, driver) {
  const state = world.state;
  const control = driveAi(driver, state.player, state.track, STEP, state.player.raceProgress, state.elapsed);
  return avoidTraffic(control, state.player, state.cars);
}

function runCountdown(world, driver) {
  let guard = 0;
  while (world.state.phase === PHASE_COUNTDOWN && guard < 600) {
    world.step(STEP, autopilot(world, driver));
    guard += 1;
  }
}

function runSeconds(world, driver, seconds, controlOverride) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const control = controlOverride ? controlOverride(world.state) : autopilot(world, driver);
    if (world.step(STEP, control) & EVENT_FINISH) break;
  }
}

/**
 * Set `world` to the named scene and return the screen and HUD extras to
 * draw over it. Unknown names fall back to the cover scene.
 */
export function stageShot(name, world, random) {
  const driver = createDriver({ skill: 1.02, aggression: 0.55 }, random);
  world.reset('falcon');
  const state = world.state;
  const track = state.track;

  if (name === 'title') {
    runCountdown(world, driver);
    runSeconds(world, driver, 6);
    return { screen: SCREEN_TITLE, extras: { message: '', storedBest: 11.5, selectedCar: 'falcon' } };
  }

  if (name === 'drift') {
    runCountdown(world, driver);
    const hairpinIndex = track.nearestAnywhere(880, 180);
    const hairpinProgress = track.progressOf(hairpinIndex);
    // Race to just before the top-right hairpin, then throw the car sideways.
    let guard = 0;
    while (guard < 60 * 120) {
      const progress = track.progressOf(state.player.trackIndex);
      if (state.player.lap >= 1 && progress > hairpinProgress - 0.055 && progress < hairpinProgress) break;
      if (world.step(STEP, autopilot(world, driver)) & EVENT_FINISH) break;
      guard += 1;
    }
    runSeconds(world, driver, 0.95, (s) => {
      const control = autopilot(world, driver);
      control.handbrake = true;
      control.throttle = Math.max(control.throttle, 0.6);
      control.steer = Math.max(-1, Math.min(1, control.steer * 1.45));
      return control;
    });
    return { screen: SCREEN_RACE, extras: { message: '', storedBest: 0, selectedCar: 'falcon' } };
  }

  if (name === 'battle') {
    runCountdown(world, driver);
    // Into lap 2, just over the line and onto the main-straight boost pad.
    let guard = 0;
    while (guard < 60 * 180) {
      const progress = track.progressOf(state.player.trackIndex);
      if (state.player.lap >= 2 && progress > 0.07 && progress < 0.16) break;
      if (world.step(STEP, autopilot(world, driver)) & EVENT_FINISH) break;
      guard += 1;
    }
    runSeconds(world, driver, 0.55);
    return { screen: SCREEN_RACE, extras: { message: '', storedBest: 0, selectedCar: 'falcon' } };
  }

  if (name === 'finish') {
    runCountdown(world, driver);
    let guard = 0;
    while (guard < 60 * 300) {
      if (world.step(STEP, autopilot(world, driver)) & EVENT_FINISH) break;
      guard += 1;
    }
    runSeconds(world, driver, 1.2);
    return { screen: SCREEN_RACE, extras: { message: '', storedBest: 0, selectedCar: 'falcon' } };
  }

  // Cover: the launch off the grid, a breath after the lights go out.
  runCountdown(world, driver);
  runSeconds(world, driver, 1.35);
  return { screen: SCREEN_RACE, extras: { message: 'GO!', storedBest: 0, selectedCar: 'falcon' } };
}
