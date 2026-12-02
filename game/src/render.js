// All drawing: the pre-rendered Crescent Bay Circuit (grass, asphalt, kerbs,
// lake, grandstand, trees), the cars in three silhouettes, smoke and skid
// marks, the start gantry, and the HUD — lap counter, speed readout,
// position and standings kept in the corners, off the road.

import { FIELD, FONT, GAME_TITLE, PALETTE, PLAYER_CARS, RACE_LAPS, ROAD_HALF, TRACK_NAME } from './config.js';
import { PHASE_COUNTDOWN, PHASE_FINISHED, formatTime } from './world.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_RACE = 'race';
export const SCREEN_PAUSED = 'paused';

/** Title-screen car card rectangles, shared with the click handler. */
export function carCardRects() {
  return PLAYER_CARS.map((car, i) => ({ id: car.id, x: 150 + i * 340, y: 300, w: 300, h: 210 }));
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour, align, weight) {
  ctx.fillStyle = colour;
  ctx.font = `${weight || 700} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function strokeCentreline(ctx, track, width, style, dash) {
  ctx.beginPath();
  const s0 = track.samples[0];
  ctx.moveTo(s0.x, s0.y);
  for (let i = 1; i <= track.count; i += 1) {
    const s = track.samples[i % track.count];
    ctx.lineTo(s.x, s.y);
  }
  ctx.closePath();
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash(dash || []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawKerbs(ctx, track) {
  const step = 3;
  for (let i = 0; i < track.count; i += step) {
    const s = track.samples[i];
    if (s.curve < 0.085) continue;
    const colour = Math.floor(i / step) % 2 === 0 ? PALETTE.kerbRed : PALETTE.kerbWhite;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 7;
    for (const side of [-1, 1]) {
      const a = track.sampleAt(i);
      const b = track.sampleAt(i + step);
      ctx.beginPath();
      ctx.moveTo(a.x + a.nx * side * (ROAD_HALF + 2), a.y + a.ny * side * (ROAD_HALF + 2));
      ctx.lineTo(b.x + b.nx * side * (ROAD_HALF + 2), b.y + b.ny * side * (ROAD_HALF + 2));
      ctx.stroke();
    }
  }
}

function drawStartLine(ctx, track) {
  const s = track.sampleAt(track.startIndex);
  const cols = 8;
  const rows = 3;
  const cellW = (ROAD_HALF * 2) / cols;
  const cellH = 9;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.atan2(s.ty, s.tx));
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111318' : '#f5f7fa';
      ctx.fillRect(-cellH * 1.5 + r * cellH, -ROAD_HALF + c * cellW, cellH, cellW);
    }
  }
  // The words painted on the asphalt just before the line, reading with travel.
  ctx.fillStyle = 'rgba(245,247,250,0.85)';
  ctx.font = `800 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('START · FINISH', -92, 5);
  ctx.restore();
}

function drawBoostPads(ctx, track, pulse) {
  for (const pad of track.boostPads) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.angle);
    ctx.fillStyle = `rgba(64, 224, 255, ${0.24 + pulse * 0.14})`;
    roundRect(ctx, -pad.length / 2, -pad.width / 2, pad.length, pad.width, 6);
    ctx.fill();
    ctx.strokeStyle = '#40e0ff';
    ctx.lineWidth = 2.5;
    for (let k = -1; k <= 1; k += 1) {
      ctx.beginPath();
      ctx.moveTo(k * 13 - 5, -pad.width / 4);
      ctx.lineTo(k * 13 + 5, 0);
      ctx.lineTo(k * 13 - 5, pad.width / 4);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawScenery(ctx, track) {
  const random = createRandom(20261202);
  // Mow stripes on the grass.
  for (let x = 0; x < FIELD.width; x += 90) {
    if (Math.floor(x / 90) % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(x, 0, 90, FIELD.height);
    }
  }
  // The crescent lake in the infield.
  ctx.fillStyle = '#2e7fb8';
  ctx.beginPath();
  ctx.ellipse(640, 388, 175, 78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4aa3d8';
  ctx.beginPath();
  ctx.ellipse(620, 372, 130, 52, -0.15, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'CRESCENT BAY', 640, 396, 17, 'rgba(255,255,255,0.55)', 'center', 800);

  // Grandstand south of the main straight, crowd as coloured dots.
  ctx.fillStyle = '#5b6472';
  roundRect(ctx, 430, 626, 330, 62, 6);
  ctx.fill();
  ctx.fillStyle = '#454d5a';
  roundRect(ctx, 430, 626, 330, 16, 6);
  ctx.fill();
  const crowd = ['#ffd166', '#ef476f', '#06d6a0', '#f5f7fa', '#4361ee', '#f4a261'];
  for (let row = 0; row < 4; row += 1) {
    for (let i = 0; i < 42; i += 1) {
      ctx.fillStyle = crowd[Math.floor(random() * crowd.length)];
      ctx.fillRect(438 + i * 7.6, 648 + row * 9, 4.5, 5);
    }
  }
  text(ctx, 'GRANDSTAND', 595, 640, 13, '#e8ecf1', 'center', 800);

  // Pit building inside the main straight.
  ctx.fillStyle = '#6c757d';
  roundRect(ctx, 470, 492, 240, 34, 5);
  ctx.fill();
  ctx.fillStyle = '#495057';
  roundRect(ctx, 470, 492, 240, 10, 5);
  ctx.fill();
  text(ctx, 'PITS', 590, 518, 14, '#f5f7fa', 'center', 800);

  // Trees everywhere the road is not.
  let placed = 0;
  for (let tries = 0; tries < 600 && placed < 54; tries += 1) {
    const x = 24 + random() * (FIELD.width - 48);
    const y = 24 + random() * (FIELD.height - 48);
    const idx = track.nearestAnywhere(x, y);
    const s = track.sampleAt(idx);
    if (Math.hypot(x - s.x, y - s.y) < ROAD_HALF + 24) continue;
    if (Math.hypot((x - 640) / 190, (y - 388) / 92) < 1) continue;
    if (x > 420 && x < 770 && y > 616) continue;
    if (x > 460 && x < 720 && y > 482 && y < 536) continue;
    const r = 9 + random() * 8;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 4, r, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.treeDark;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.treeLight;
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    placed += 1;
  }

  // Tyre stacks guarding the two hairpins.
  const stacks = [[905, 150], [935, 205], [855, 140], [215, 225], [200, 290], [250, 215]];
  for (const [x, y] of stacks) {
    for (let k = 0; k < 3; k += 1) {
      ctx.fillStyle = k % 2 === 0 ? PALETTE.tyre : PALETTE.tyreWall;
      ctx.beginPath();
      ctx.arc(x + k * 9, y + (k % 2) * 4, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0d0f12';
      ctx.beginPath();
      ctx.arc(x + k * 9, y + (k % 2) * 4, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function buildStaticLayer(track) {
  const layer = document.createElement('canvas');
  layer.width = FIELD.width;
  layer.height = FIELD.height;
  const ctx = layer.getContext('2d');
  ctx.fillStyle = PALETTE.grassA;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawScenery(ctx, track);
  strokeCentreline(ctx, track, ROAD_HALF * 2 + 10, PALETTE.lineWhite);
  strokeCentreline(ctx, track, ROAD_HALF * 2, PALETTE.asphalt);
  strokeCentreline(ctx, track, ROAD_HALF * 2 - 16, PALETTE.asphaltLight);
  strokeCentreline(ctx, track, 3, 'rgba(245,247,250,0.5)', [16, 20]);
  drawKerbs(ctx, track);
  drawStartLine(ctx, track);
  return layer;
}

function drawWheel(ctx, x, y, steer) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(steer * 0.42);
  ctx.fillStyle = '#14161a';
  roundRect(ctx, -4.5, -2.6, 9, 5.2, 1.6);
  ctx.fill();
  ctx.restore();
}

function drawCar(ctx, car, elapsed) {
  ctx.save();
  ctx.translate(car.x, car.y);
  // Shadow first, offset down-right.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(2.5, 3.5, 16, 8.5, car.angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(car.angle);

  if (car.nitro > 0) {
    const flicker = 12 + Math.sin(elapsed * 40 + car.x) * 5;
    const flame = ctx.createLinearGradient(-15, 0, -15 - flicker - 10, 0);
    flame.addColorStop(0, '#7bf1ff');
    flame.addColorStop(0.5, '#2b8cff');
    flame.addColorStop(1, 'rgba(43,140,255,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(-15 - flicker - 10, 0);
    ctx.lineTo(-14, 4);
    ctx.closePath();
    ctx.fill();
  }

  drawWheel(ctx, 9, -8, car.steerVisual);
  drawWheel(ctx, 9, 8, car.steerVisual);
  drawWheel(ctx, -9.5, -8, 0);
  drawWheel(ctx, -9.5, 8, 0);

  ctx.fillStyle = car.colour;
  if (car.shape === 'open') {
    // Open-wheel: narrow nose, wide rear wing, exposed cockpit.
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(8, -3.4);
    ctx.lineTo(-6, -4.6);
    ctx.lineTo(-11, -4);
    ctx.lineTo(-11, 4);
    ctx.lineTo(-6, 4.6);
    ctx.lineTo(8, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = car.accent;
    ctx.fillRect(-14.5, -9, 4, 18);
    ctx.fillStyle = '#1b1e24';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f7fa';
    ctx.beginPath();
    ctx.arc(-1, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (car.shape === 'muscle') {
    // Muscle: long boxy hood, cabin set back, twin stripes.
    roundRect(ctx, -15, -7, 30, 14, 3);
    ctx.fill();
    ctx.fillStyle = car.accent;
    ctx.fillRect(-15, -2.6, 30, 1.8);
    ctx.fillRect(-15, 0.8, 30, 1.8);
    ctx.fillStyle = '#1b1e24';
    roundRect(ctx, -9, -5.4, 10, 10.8, 2.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(1, -5.4, 2.2, 10.8);
  } else {
    // GT coupe: rounded body, glasshouse, rear wing.
    roundRect(ctx, -15, -7.4, 30, 14.8, 5);
    ctx.fill();
    ctx.fillStyle = '#1b1e24';
    roundRect(ctx, -6.5, -5.6, 12, 11.2, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    roundRect(ctx, 2.5, -5, 3, 10, 1.5);
    ctx.fill();
    ctx.fillStyle = car.accent;
    ctx.fillRect(-15.5, -8.6, 3.4, 17.2);
  }

  // Headlights.
  ctx.fillStyle = '#fff7ae';
  ctx.fillRect(14.2, -5.4, 1.8, 2.6);
  ctx.fillRect(14.2, 2.8, 1.8, 2.6);
  ctx.restore();

  if (car.isPlayer) {
    const bob = Math.sin(elapsed * 5) * 2.5;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(car.x - 7, car.y - 30 + bob);
    ctx.lineTo(car.x + 7, car.y - 30 + bob);
    ctx.lineTo(car.x, car.y - 20 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(car.x, car.y, 21 + Math.sin(elapsed * 4) * 1.6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGantry(ctx, track) {
  const s = track.sampleAt(track.startIndex);
  const nx = s.nx;
  const ny = s.ny;
  const span = ROAD_HALF + 14;
  // Two posts either side of the road and a slim banner bar across it.
  ctx.fillStyle = '#2b2f36';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s.x + nx * side * span, s.y + ny * side * span, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  // The bar sits just past the line so the chequered band stays visible.
  ctx.translate(s.x + s.tx * 17, s.y + s.ty * 17);
  ctx.rotate(Math.atan2(s.ty, s.tx) + Math.PI / 2);
  ctx.fillStyle = '#14181f';
  roundRect(ctx, -span, -8, span * 2, 16, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Chequered squares at both ends of the bar.
  for (const end of [-span + 3, span - 15]) {
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#f5f7fa' : '#111318';
        ctx.fillRect(end + c * 6, -6 + r * 6, 6, 6);
      }
    }
  }
  ctx.restore();
}

function drawHud(ctx, state, extras) {
  const player = state.player;
  const kmh = Math.round(player.speed * 0.56);

  // Lap and timing, top-left.
  panel(ctx, 16, 14, 238, 104);
  text(ctx, `LAP ${Math.min(player.lap, RACE_LAPS)}/${RACE_LAPS}`, 32, 56, 34, PALETTE.text, 'left', 800);
  text(ctx, `TIME ${formatTime(state.elapsed)}`, 32, 84, 17, PALETTE.muted, 'left', 700);
  text(ctx, `BEST ${formatTime(player.bestLap || extras.storedBest)}`, 32, 106, 17, PALETTE.gold, 'left', 700);

  // Position and standings, top-right.
  panel(ctx, 1006, 14, 258, 232);
  text(ctx, `P${state.playerPosition}`, 1022, 58, 36, PALETTE.text, 'left', 800);
  text(ctx, `/ ${state.cars.length}`, 1096, 58, 20, PALETTE.muted, 'left', 700);
  text(ctx, 'STANDINGS', 1248, 40, 13, PALETTE.muted, 'right', 800);
  state.standings.forEach((car, i) => {
    const y = 86 + i * 20;
    ctx.fillStyle = car.colour;
    ctx.beginPath();
    ctx.arc(1032, y - 5, 5, 0, Math.PI * 2);
    ctx.fill();
    const label = car.isPlayer ? 'You' : car.name;
    text(ctx, `${i + 1}. ${label}`, 1044, y, 14.5, car.isPlayer ? PALETTE.gold : PALETTE.text, 'left', car.isPlayer ? 800 : 600);
    const right = car.finished ? formatTime(car.finishTime) : `L${Math.min(car.lap, RACE_LAPS)}`;
    text(ctx, right, 1248, y, 13.5, PALETTE.muted, 'right', 600);
  });

  // Speed, bottom-right.
  panel(ctx, 1006, 596, 258, 110);
  text(ctx, String(kmh), 1140, 662, 52, PALETTE.text, 'right', 800);
  text(ctx, 'km/h', 1150, 662, 18, PALETTE.muted, 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, 1022, 676, 226, 12, 6);
  ctx.fill();
  ctx.fillStyle = player.nitro > 0 ? '#40e0ff' : PALETTE.gold;
  roundRect(ctx, 1022, 676, Math.min(226, (kmh / 235) * 226), 12, 6);
  ctx.fill();
  text(ctx, player.nitro > 0 ? 'NITRO!' : 'SPEED', 1022, 626, 13, player.nitro > 0 ? '#40e0ff' : PALETTE.muted, 'left', 800);

  // Controls hint, bottom-left.
  panel(ctx, 16, 634, 322, 72);
  text(ctx, 'WASD / Arrows drive · Shift drifts', 30, 660, 14.5, PALETTE.text, 'left', 600);
  text(ctx, 'Hold mouse to steer · R restarts · P pauses', 30, 682, 14.5, PALETTE.muted, 'left', 600);

  if (player.wrongWay && state.phase !== PHASE_FINISHED) {
    text(ctx, 'WRONG WAY', FIELD.width / 2, 340, 34, PALETTE.stop, 'center', 800);
  }
  if (extras.message) {
    text(ctx, extras.message, FIELD.width / 2, 340, 40, PALETTE.gold, 'center', 800);
  }
}

function drawCountdown(ctx, state) {
  const shown = Math.max(1, Math.ceil(state.countdown));
  const cx = FIELD.width / 2;
  panel(ctx, cx - 130, 84, 260, 92);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < 4 - shown ? PALETTE.stop : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(cx - 56 + i * 56, 122, 17, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, String(shown), cx, 168, 24, PALETTE.text, 'center', 800);
}

function drawTitle(ctx, state, extras) {
  ctx.fillStyle = 'rgba(8, 12, 18, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, GAME_TITLE.toUpperCase(), FIELD.width / 2, 120, 62, PALETTE.text, 'center', 800);
  text(ctx, `${TRACK_NAME} · ${RACE_LAPS} laps · 8 cars · you start last`, FIELD.width / 2, 158, 21, PALETTE.gold, 'center', 700);
  text(ctx, 'Choose your car (keys 1-3 or click), then press ENTER or click RACE', FIELD.width / 2, 196, 18, PALETTE.muted, 'center', 600);
  text(ctx, 'WASD / Arrows to drive · Shift to drift · hold the mouse to steer · blue pads fire the nitro', FIELD.width / 2, 224, 16, PALETTE.muted, 'center', 600);

  const rects = carCardRects();
  PLAYER_CARS.forEach((car, i) => {
    const r = rects[i];
    const selected = extras.selectedCar === car.id;
    ctx.fillStyle = selected ? 'rgba(255,209,102,0.16)' : PALETTE.panel;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    const ghost = { x: r.x + r.w / 2, y: r.y + 52, angle: 0, shape: car.shape, colour: car.colour, accent: car.accent, steerVisual: 0, nitro: 0, isPlayer: false };
    ctx.save();
    ctx.translate(ghost.x, ghost.y);
    ctx.scale(1.7, 1.7);
    ctx.translate(-ghost.x, -ghost.y);
    drawCar(ctx, ghost, 0);
    ctx.restore();
    text(ctx, `${i + 1} · ${car.name}`, r.x + r.w / 2, r.y + 104, 20, PALETTE.text, 'center', 800);
    const bars = [['Speed', car.topSpeed / 420], ['Launch', car.accel / 300], ['Grip', car.grip / 8.5]];
    bars.forEach(([label, value], k) => {
      const y = r.y + 124 + k * 17;
      text(ctx, label, r.x + 22, y + 4, 12.5, PALETTE.muted, 'left', 600);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      roundRect(ctx, r.x + 78, y - 6, 190, 9, 4);
      ctx.fill();
      ctx.fillStyle = car.colour;
      roundRect(ctx, r.x + 78, y - 6, 190 * Math.min(1, value), 9, 4);
      ctx.fill();
    });
    text(ctx, car.blurb, r.x + r.w / 2, r.y + r.h - 12, 11.5, PALETTE.muted, 'center', 600);
  });

  ctx.fillStyle = PALETTE.go;
  roundRect(ctx, FIELD.width / 2 - 110, 552, 220, 56, 12);
  ctx.fill();
  text(ctx, 'RACE', FIELD.width / 2, 590, 28, '#0b2413', 'center', 800);
  if (extras.storedBest) {
    text(ctx, `Your best lap here: ${formatTime(extras.storedBest)}`, FIELD.width / 2, 254, 16, PALETTE.gold, 'center', 700);
  }
}

function drawFinish(ctx, state) {
  ctx.fillStyle = 'rgba(8, 12, 18, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = FIELD.width / 2 - 260;
  panel(ctx, x, 120, 520, 430);
  text(ctx, 'FINISH', FIELD.width / 2, 182, 46, PALETTE.text, 'center', 800);
  text(ctx, `You finished P${state.finalPosition} of ${state.cars.length}`, FIELD.width / 2, 218, 22, PALETTE.gold, 'center', 700);
  state.standings.forEach((car, i) => {
    const y = 258 + i * 30;
    ctx.fillStyle = car.colour;
    ctx.beginPath();
    ctx.arc(x + 52, y - 6, 7, 0, Math.PI * 2);
    ctx.fill();
    const label = car.isPlayer ? 'You' : car.name;
    text(ctx, `${i + 1}. ${label}`, x + 70, y, 18, car.isPlayer ? PALETTE.gold : PALETTE.text, 'left', car.isPlayer ? 800 : 600);
    const right = car.finished ? formatTime(car.finishTime) : 'still racing';
    text(ctx, right, x + 468, y, 16, PALETTE.muted, 'right', 600);
  });
  text(ctx, `Your best lap: ${formatTime(state.player.bestLap)}`, FIELD.width / 2, 512, 17, PALETTE.text, 'center', 700);
  text(ctx, 'Press ENTER or R to race again', FIELD.width / 2, 538, 15, PALETTE.muted, 'center', 600);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let staticLayer = null;
  let staticTrack = null;

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  function draw(state, screen, extras) {
    if (staticTrack !== state.track) {
      staticLayer = buildStaticLayer(state.track);
      staticTrack = state.track;
    }
    const sx = canvas.width / FIELD.width;
    const sy = canvas.height / FIELD.height;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.fillStyle = '#1d2b1a';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.drawImage(staticLayer, 0, 0);

    // Skid marks under the cars: one dark line per rear tyre.
    ctx.strokeStyle = 'rgba(15,16,20,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const skid of state.skids) {
      ctx.moveTo(skid.x, skid.y);
      ctx.lineTo(skid.x2, skid.y2);
    }
    ctx.stroke();

    drawBoostPads(ctx, state.track, (Math.sin(state.elapsed * 3) + 1) / 2);

    for (const car of state.cars) drawCar(ctx, car, state.elapsed);
    drawGantry(ctx, state.track);

    // Drift smoke above the cars.
    for (const p of state.particles) {
      const alpha = Math.max(0, (p.life / p.maxLife) * 0.4);
      ctx.fillStyle = `rgba(230,234,238,${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.6 - p.life / p.maxLife), 0, Math.PI * 2);
      ctx.fill();
    }

    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, state, extras);
      return;
    }
    drawHud(ctx, state, extras);
    if (state.phase === PHASE_COUNTDOWN) drawCountdown(ctx, state);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(8,12,18,0.5)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      text(ctx, 'PAUSED', FIELD.width / 2, FIELD.height / 2, 44, PALETTE.text, 'center', 800);
      text(ctx, 'Press P to keep racing', FIELD.width / 2, FIELD.height / 2 + 38, 17, PALETTE.muted, 'center', 600);
    }
    if (state.phase === PHASE_FINISHED) drawFinish(ctx, state);
  }

  return { draw };
}
