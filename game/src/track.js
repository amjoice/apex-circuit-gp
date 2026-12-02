// Crescent Bay Circuit: the track as geometry. A closed Catmull-Rom spline
// through hand-placed control points gives a smooth centreline; everything
// else (road edges, kerbs, grid slots, checkpoints, boost pads, AI braking
// zones) is derived from it, so the drawn track and the driven track agree.

import { BOOST_PAD_LENGTH, ROAD_HALF } from './config.js';

/** Control points, clockwise from the main straight. Start/finish sits on it. */
const CONTROL_POINTS = [
  [300, 575],
  [560, 575],
  [820, 575],
  [1010, 545],
  [1095, 445],
  [1075, 325],
  [990, 225],
  [880, 180],
  [775, 215],
  [680, 165],
  [575, 205],
  [470, 160],
  [365, 195],
  [255, 255],
  [235, 365],
  [320, 445],
  [275, 515],
];

const SAMPLES_PER_SEGMENT = 26;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildCentreline() {
  const points = [];
  const n = CONTROL_POINTS.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = CONTROL_POINTS[(i + n - 1) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s += 1) {
      const [x, y] = catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SEGMENT);
      points.push({ x, y });
    }
  }
  return points;
}

export function createTrack() {
  const centre = buildCentreline();
  const count = centre.length;

  // Tangents, normals, cumulative distance and curvature per sample.
  const samples = centre.map((p, i) => {
    const next = centre[(i + 1) % count];
    const prev = centre[(i + count - 1) % count];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    return {
      x: p.x,
      y: p.y,
      tx: dx / len,
      ty: dy / len,
      nx: -dy / len,
      ny: dx / len,
      dist: 0,
      curve: 0,
    };
  });
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    const a = samples[i];
    const b = samples[(i + 1) % count];
    a.dist = total;
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  for (let i = 0; i < count; i += 1) {
    const a = samples[(i + count - 4) % count];
    const b = samples[(i + 4) % count];
    const angleA = Math.atan2(a.ty, a.tx);
    const angleB = Math.atan2(b.ty, b.tx);
    let diff = angleB - angleA;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    samples[i].curve = Math.abs(diff);
  }

  // The start line: the sample nearest the middle of the main straight.
  let startIndex = 0;
  let best = Infinity;
  for (let i = 0; i < count; i += 1) {
    const d = Math.hypot(samples[i].x - 560, samples[i].y - 575);
    if (d < best) {
      best = d;
      startIndex = i;
    }
  }

  const indexAtFraction = (fraction) => (startIndex + Math.round(fraction * count)) % count;

  const checkpoints = [indexAtFraction(0.25), indexAtFraction(0.5), indexAtFraction(0.75)];

  const boostPads = [0.1, 0.4, 0.8].map((fraction) => {
    const index = indexAtFraction(fraction);
    const s = samples[index];
    return { index, x: s.x, y: s.y, angle: Math.atan2(s.ty, s.tx), length: BOOST_PAD_LENGTH, width: ROAD_HALF * 1.15 };
  });

  /** Grid slots: two columns behind the start line, pole on the inside.
   * Every car points down the main straight (the start line's tangent), so
   * the back rows do not launch toward the chicane bend behind them. */
  function gridSlot(place) {
    const row = Math.floor(place / 2);
    const side = place % 2 === 0 ? -1 : 1;
    const back = 34 + row * 40;
    const index = (startIndex - Math.round(back / (total / count)) + count * 2) % count;
    const s = samples[index];
    const start = samples[startIndex];
    return {
      x: s.x + s.nx * side * 13,
      y: s.y + s.ny * side * 13,
      angle: Math.atan2(start.ty, start.tx),
      index,
    };
  }

  /** Nearest centreline sample to (x, y), searching around a hint index. */
  function nearest(x, y, hint) {
    let bestIndex = hint;
    let bestDist = Infinity;
    const window = 48;
    for (let k = -window; k <= window; k += 1) {
      const i = (hint + k + count) % count;
      const dx = samples[i].x - x;
      const dy = samples[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        bestIndex = i;
      }
    }
    const s = samples[bestIndex];
    const lateral = (x - s.x) * s.nx + (y - s.y) * s.ny;
    return { index: bestIndex, distance: Math.sqrt(bestDist), lateral };
  }

  /** Full search, used once when a car is placed. */
  function nearestAnywhere(x, y) {
    let bestIndex = 0;
    let bestDist = Infinity;
    for (let i = 0; i < count; i += 1) {
      const dx = samples[i].x - x;
      const dy = samples[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        bestIndex = i;
      }
    }
    return bestIndex;
  }

  /** Lap progress in [0, 1): 0 at the start line, growing with travel. */
  function progressOf(index) {
    return ((index - startIndex + count) % count) / count;
  }

  /** The sample `ahead` world units in front of `index`, with lateral offset. */
  function lookahead(index, ahead, lateral) {
    const step = Math.max(1, Math.round(ahead / (total / count)));
    const s = samples[(index + step) % count];
    return { x: s.x + s.nx * lateral, y: s.y + s.ny * lateral, index: (index + step) % count };
  }

  /** The sharpest curvature within `ahead` world units: the braking signal. */
  function curveAhead(index, ahead) {
    const steps = Math.max(2, Math.round(ahead / (total / count)));
    let sharpest = 0;
    for (let k = 0; k <= steps; k += 1) {
      const c = samples[(index + k) % count].curve;
      if (c > sharpest) sharpest = c;
    }
    return sharpest;
  }

  function sampleAt(index) {
    return samples[(index + count) % count];
  }

  return {
    samples,
    count,
    totalLength: total,
    startIndex,
    checkpoints,
    boostPads,
    gridSlot,
    nearest,
    nearestAnywhere,
    progressOf,
    lookahead,
    curveAhead,
    sampleAt,
  };
}
