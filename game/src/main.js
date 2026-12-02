// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. Screens: title
// (choose a car), race (countdown, racing, finish), paused.
//
// ?seed=N fixes the race. ?shot=cover|drift|battle|finish (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, GAME_TITLE, PLAYER_CARS, RACE_LAPS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BOOST, EVENT_BUMP, EVENT_FINISH, EVENT_GO, EVENT_LAP, EVENT_TICK, PHASE_FINISHED } from './world.js';
import { ACTION_CAR_1, ACTION_CAR_2, ACTION_CAR_3, ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_RACE, SCREEN_TITLE, carCardRects } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best lap then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world, random);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.extras);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let selectedCar = PLAYER_CARS[0].id;
  let storedBest = readBest();
  let message = '';
  let messageUntil = 0;
  let accumulator = 0;
  let last = performance.now();

  function announce(text) {
    status.textContent = text;
  }

  function showMessage(text, seconds) {
    message = text;
    messageUntil = performance.now() + seconds * 1000;
  }

  function startRace() {
    world.reset(selectedCar);
    accumulator = 0;
    screen = SCREEN_RACE;
    audio.unlock();
    announce('Countdown. Three laps, eight cars. You start last.');
  }

  function pickCar(id) {
    selectedCar = id;
    const car = PLAYER_CARS.find((c) => c.id === id);
    announce(`${car.name} selected. ${car.blurb}`);
  }

  function handleTitleClick() {
    const { pointer } = input;
    for (const rect of carCardRects()) {
      if (pointer.x >= rect.x && pointer.x <= rect.x + rect.w && pointer.y >= rect.y && pointer.y <= rect.y + rect.h) {
        pickCar(rect.id);
        return;
      }
    }
    if (pointer.x >= 530 && pointer.x <= 750 && pointer.y >= 552 && pointer.y <= 608) startRace();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CAR_1) pickCar(PLAYER_CARS[0].id);
      if (actions & ACTION_CAR_2) pickCar(PLAYER_CARS[1].id);
      if (actions & ACTION_CAR_3) pickCar(PLAYER_CARS[2].id);
      if (actions & ACTION_CONFIRM) {
        if (input.pointer.down) handleTitleClick();
        else startRace();
      }
      return;
    }
    if (actions & ACTION_RESTART) {
      startRace();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_RACE && world.state.phase !== PHASE_FINISHED) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if ((actions & (ACTION_PAUSE | ACTION_CONFIRM)) && screen === SCREEN_PAUSED) {
      screen = SCREEN_RACE;
      announce('Racing.');
    } else if ((actions & ACTION_CONFIRM) && world.state.phase === PHASE_FINISHED) {
      startRace();
    }
  }

  function handleEvents(events) {
    if (events & EVENT_TICK) audio.countdownTick();
    if (events & EVENT_GO) {
      audio.go();
      showMessage('GO!', 1.4);
      announce('Go!');
    }
    if (events & EVENT_LAP) {
      audio.lap();
      const lap = world.state.player.lap;
      if (lap === RACE_LAPS) {
        showMessage('FINAL LAP', 2.2);
        announce('Final lap.');
      } else if (lap <= RACE_LAPS) {
        showMessage(`LAP ${lap}`, 1.6);
        announce(`Lap ${lap} of ${RACE_LAPS}.`);
      }
      const best = world.state.player.bestLap;
      if (best > 0 && (storedBest === 0 || best < storedBest)) {
        storedBest = best;
        saveBest(best);
      }
    }
    if (events & EVENT_BOOST) audio.boost();
    if (events & EVENT_BUMP) audio.bump();
    if (events & EVENT_FINISH) {
      audio.finish();
      announce(`Finished P${world.state.finalPosition} of ${world.state.cars.length}.`);
      const best = world.state.player.bestLap;
      if (best > 0 && (storedBest === 0 || best < storedBest)) {
        storedBest = best;
        saveBest(best);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_RACE) {
      while (accumulator >= STEP) {
        const events = world.step(STEP, input.controlFor(world.state.player));
        handleEvents(events);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const player = world.state.player;
    audio.engine(player.speed, player.slip, screen === SCREEN_RACE);
    renderer.draw(world.state, screen, {
      message: now < messageUntil ? message : '',
      storedBest,
      selectedCar,
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_RACE && world.state.phase !== PHASE_FINISHED) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce(`${GAME_TITLE}. Choose a car with keys 1 to 3, then press Enter to race.`);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
