// The race itself: grid, countdown, laps, checkpoints, positions, timing,
// boost pads and finish. Pure simulation with no drawing and no browser in
// it; step() advances one fixed step and returns what happened as bit flags.

import { CAR, FIELD_SIZE, PLAYER_CARS, RACE_LAPS, RIVALS } from './config.js';
import { createTrack } from './track.js';
import { collideCars, createCar, stepCar } from './car.js';
import { avoidTraffic, createDriver, driveAi } from './ai.js';

export const EVENT_TICK = 1;
export const EVENT_GO = 2;
export const EVENT_LAP = 4;
export const EVENT_BOOST = 8;
export const EVENT_BUMP = 16;
export const EVENT_FINISH = 32;

export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACING = 'racing';
export const PHASE_FINISHED = 'finished';

const COUNTDOWN_SECONDS = 3.4;
const MAX_PARTICLES = 240;
const MAX_SKIDS = 900;

export function createWorld(random) {
  const track = createTrack();
  const state = {
    track,
    cars: [],
    drivers: [],
    player: null,
    phase: PHASE_COUNTDOWN,
    countdown: COUNTDOWN_SECONDS,
    countdownShown: 4,
    elapsed: 0,
    standings: [],
    particles: [],
    skids: [],
    playerPosition: FIELD_SIZE,
    finalPosition: 0,
  };

  function reset(playerCarId) {
    const chosen = PLAYER_CARS.find((c) => c.id === playerCarId) || PLAYER_CARS[0];
    state.cars = [];
    state.drivers = [];
    // The player starts last on the grid: eight cars to pass in three laps.
    const order = [...RIVALS];
    for (let place = 0; place < FIELD_SIZE; place += 1) {
      const slot = track.gridSlot(place);
      if (place === FIELD_SIZE - 1) {
        const car = createCar({ ...chosen, name: 'You', isPlayer: true }, slot);
        state.player = car;
        state.cars.push(car);
        state.drivers.push(null);
      } else {
        const rival = order[place];
        const spec = {
          name: rival.name,
          shape: rival.shape,
          colour: rival.colour,
          accent: rival.accent,
          topSpeed: 338 + rival.skill * 32,
          accel: 228 + rival.skill * 24,
          grip: 6.4 + rival.skill * 0.9,
          turn: 2.95,
        };
        state.cars.push(createCar(spec, slot));
        state.drivers.push(createDriver(rival, random));
      }
    }
    for (const car of state.cars) {
      car.lastProgress = track.progressOf(car.trackIndex);
      car.distance = car.lastProgress - 1;
      car.raceProgress = car.distance;
      car.lapStart = 0;
    }
    state.phase = PHASE_COUNTDOWN;
    state.countdown = COUNTDOWN_SECONDS;
    state.countdownShown = 4;
    state.elapsed = 0;
    state.particles = [];
    state.skids = [];
    state.finalPosition = 0;
    updateStandings();
  }

  function updateStandings() {
    state.standings = [...state.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.raceProgress - a.raceProgress;
    });
    state.playerPosition = state.standings.indexOf(state.player) + 1;
  }

  function updateLap(car) {
    const progress = track.progressOf(car.trackIndex);
    const previous = car.lastProgress;
    let delta = progress - previous;
    if (delta < -0.5) delta += 1;
    if (delta > 0.5) delta -= 1;
    car.distance += delta;
    car.raceProgress = car.distance;
    car.lastProgress = progress;
    // The first lap clock starts as the car first crosses the line.
    if (!car.startedLap && car.distance >= 0) {
      car.startedLap = true;
      car.lapStart = state.elapsed;
    }

    // A checkpoint counts only when the car actually crosses its fraction
    // of the lap, so sitting on the grid behind the line earns nothing.
    const checkpointAt = [0.25, 0.5, 0.75];
    if (car.checkpoint < 3) {
      const mark = checkpointAt[car.checkpoint];
      if (previous < mark && progress >= mark) car.checkpoint += 1;
    }
    // Crossing the start line with all three checkpoints visited completes a lap.
    if (car.wasNearEnd && progress < 0.1 && car.checkpoint >= 3) {
      car.lap += 1;
      car.checkpoint = 0;
      const lapTime = state.elapsed - car.lapStart;
      car.lapStart = state.elapsed;
      car.lapTimes.push(lapTime);
      if (car.bestLap === 0 || lapTime < car.bestLap) car.bestLap = lapTime;
      if (car.lap > RACE_LAPS && !car.finished) {
        car.finished = true;
        car.finishTime = state.elapsed;
        if (car.isPlayer) {
          state.phase = PHASE_FINISHED;
          updateStandings();
          state.finalPosition = state.playerPosition;
          return EVENT_FINISH;
        }
      }
      return car.isPlayer ? EVENT_LAP : 0;
    }
    car.wasNearEnd = progress > 0.9;
    return 0;
  }

  function spawnSmoke(car) {
    if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
    const backX = car.x - Math.cos(car.angle) * 12;
    const backY = car.y - Math.sin(car.angle) * 12;
    state.particles.push({
      x: backX + (random() - 0.5) * 6,
      y: backY + (random() - 0.5) * 6,
      vx: -car.vx * 0.12 + (random() - 0.5) * 14,
      vy: -car.vy * 0.12 + (random() - 0.5) * 14,
      life: 0.55 + random() * 0.3,
      maxLife: 0.85,
      size: 4 + random() * 5,
    });
  }

  function recordSkid(car) {
    const sideX = -Math.sin(car.angle);
    const sideY = Math.cos(car.angle);
    const backX = car.x - Math.cos(car.angle) * 10;
    const backY = car.y - Math.sin(car.angle) * 10;
    const left = { x: backX + sideX * 5, y: backY + sideY * 5 };
    const right = { x: backX - sideX * 5, y: backY - sideY * 5 };
    if (car.lastSkid) {
      for (const [from, to] of [[car.lastSkid.left, left], [car.lastSkid.right, right]]) {
        if (state.skids.length >= MAX_SKIDS) state.skids.shift();
        state.skids.push({ x: from.x, y: from.y, x2: to.x, y2: to.y });
      }
    }
    car.lastSkid = { left, right };
  }

  function step(dt, playerControl) {
    let events = 0;
    if (state.phase === PHASE_COUNTDOWN) {
      state.countdown -= dt;
      const shown = Math.ceil(state.countdown);
      if (shown !== state.countdownShown && shown >= 1) {
        state.countdownShown = shown;
        events |= EVENT_TICK;
      }
      if (state.countdown <= 0) {
        state.phase = PHASE_RACING;
        events |= EVENT_GO;
        for (const car of state.cars) car.lapStart = 0;
      }
      return events;
    }

    state.elapsed += dt;
    const playerProgress = state.player.raceProgress;

    for (let i = 0; i < state.cars.length; i += 1) {
      const car = state.cars[i];
      let control;
      if (car.isPlayer) {
        control = state.phase === PHASE_FINISHED
          ? driveAi(state.cruiseDriver || (state.cruiseDriver = createDriver({ skill: 0.9, aggression: 0.3 }, random)), car, track, dt, playerProgress, state.elapsed)
          : playerControl;
      } else {
        control = avoidTraffic(driveAi(state.drivers[i], car, track, dt, playerProgress, state.elapsed), car, state.cars);
      }
      stepCar(car, control, dt, track);
      events |= updateLap(car);

      // Boost pads: crossing one fires a short nitro burst.
      for (const pad of track.boostPads) {
        const dx = car.x - pad.x;
        const dy = car.y - pad.y;
        if (dx * dx + dy * dy < 30 * 30 && car.nitro <= 0 && car.speed > 60) {
          car.nitro = CAR.nitroTime;
          if (car.isPlayer) events |= EVENT_BOOST;
        }
      }

      if (car.drifting || car.slip > 55) {
        spawnSmoke(car);
        recordSkid(car);
      } else {
        car.lastSkid = null;
      }
      if (car.offRoad && car.speed > 90 && random() < 0.5) spawnSmoke(car);

      const s = track.sampleAt(car.trackIndex);
      const facing = Math.cos(car.angle) * s.tx + Math.sin(car.angle) * s.ty;
      car.wrongWay = facing < -0.45 && car.speed > 45;
    }

    for (let i = 0; i < state.cars.length; i += 1) {
      for (let j = i + 1; j < state.cars.length; j += 1) {
        if (collideCars(state.cars[i], state.cars[j]) && (state.cars[i].isPlayer || state.cars[j].isPlayer)) {
          events |= EVENT_BUMP;
        }
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    updateStandings();
    return events;
  }

  reset(PLAYER_CARS[0].id);
  return { state, reset, step };
}

export function formatTime(seconds) {
  if (!seconds || seconds <= 0) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
