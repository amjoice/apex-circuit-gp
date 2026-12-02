// Apex Circuit GP — every tuning number, colour and name in one place.
// The world is a fixed 1280x720 logical field; the renderer scales it to the
// window, so no rule below depends on the screen size. The whole Crescent Bay
// Circuit fits inside the field, so one screenshot shows the entire track.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const GAME_TITLE = 'Apex Circuit GP';
export const TRACK_NAME = 'Crescent Bay Circuit';
export const RACE_LAPS = 3;
export const FIELD_SIZE = 8;

/** Road half-width in world units; the painted road is twice this wide. */
export const ROAD_HALF = 36;
/** How far past the road edge the grass still slows a car before the tyre wall. */
export const GRASS_MARGIN = 46;

/** Player-selectable cars: same field, three different ways to win. */
export const PLAYER_CARS = [
  {
    id: 'falcon',
    name: 'Falcon GT',
    shape: 'gt',
    colour: '#e63946',
    accent: '#ffd166',
    topSpeed: 372,
    accel: 252,
    grip: 7.2,
    turn: 3.05,
    blurb: 'Balanced GT coupe. Forgiving grip.',
  },
  {
    id: 'viper',
    name: 'Viper Open',
    shape: 'open',
    colour: '#2a9d8f',
    accent: '#e9f5db',
    topSpeed: 398,
    accel: 228,
    grip: 6.1,
    turn: 3.35,
    blurb: 'Open-wheel dart. Fastest, nervous.',
  },
  {
    id: 'bruiser',
    name: 'Bruiser V8',
    shape: 'muscle',
    colour: '#f4a261',
    accent: '#264653',
    topSpeed: 354,
    accel: 286,
    grip: 6.6,
    turn: 2.8,
    blurb: 'Muscle car. Launches hardest.',
  },
];

/** The seven rivals: name, silhouette and temperament. Skill scales pace. */
export const RIVALS = [
  { name: 'M. Okafor', shape: 'open', colour: '#4361ee', accent: '#ffffff', skill: 0.985, aggression: 0.7 },
  { name: 'L. Petit', shape: 'gt', colour: '#7209b7', accent: '#f72585', skill: 0.975, aggression: 0.5 },
  { name: 'K. Tanaka', shape: 'gt', colour: '#06d6a0', accent: '#073b4c', skill: 0.965, aggression: 0.6 },
  { name: 'R. Alvarez', shape: 'muscle', colour: '#ef476f', accent: '#ffd166', skill: 0.955, aggression: 0.85 },
  { name: 'S. Novak', shape: 'open', colour: '#118ab2', accent: '#ffffff', skill: 0.945, aggression: 0.45 },
  { name: 'A. Byrne', shape: 'muscle', colour: '#ffd166', accent: '#073b4c', skill: 0.935, aggression: 0.65 },
  { name: 'P. Lindqvist', shape: 'gt', colour: '#8ecae6', accent: '#023047', skill: 0.925, aggression: 0.4 },
];

export const CAR = {
  length: 30,
  width: 15,
  brake: 330,
  reverseTop: 90,
  drag: 0.55,
  grassDrag: 2.4,
  grassTopFactor: 0.42,
  driftGripFactor: 0.32,
  driftTurnBoost: 1.45,
  nitroBoost: 150,
  nitroTime: 1.6,
  wallBounce: 0.35,
};

/** Boost pads sit on the three straights; driving over one fires the nitro. */
export const BOOST_PAD_LENGTH = 44;

export const PALETTE = {
  grassA: '#3e7d3a',
  grassB: '#478a41',
  grassDark: '#356b31',
  asphalt: '#3a3f47',
  asphaltLight: '#454b55',
  kerbRed: '#d62828',
  kerbWhite: '#f1faee',
  lineWhite: '#e8e8e8',
  tyre: '#22252b',
  tyreWall: '#c1121f',
  sand: '#d9c08a',
  treeDark: '#2d5a27',
  treeLight: '#4c956c',
  panel: 'rgba(12, 16, 24, 0.82)',
  panelEdge: 'rgba(255, 255, 255, 0.16)',
  text: '#f5f7fa',
  muted: '#a8b3c1',
  gold: '#ffd166',
  go: '#2ee66b',
  stop: '#ff4757',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'apex-circuit-gp.best-lap';
