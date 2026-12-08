// KAMPUNG CUP — every tuning number and colour in one place. The playfield is
// a fixed 1280x720 logical area; the renderer scales it to the window, so no
// rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The dirt pitch: goals sit on its left and right edges. */
export const PITCH = { x: 80, y: 90, w: 1120, h: 540 };
export const GOAL = { mouthTop: 280, mouthBottom: 440, depth: 26 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A match lasts 120 seconds; first to 3 goals ends it early. */
export const MATCH_SECONDS = 120;
export const WIN_GOALS = 3;

export const PLAYER = {
  radius: 16,
  speed: 215,
  sprintMul: 1.55,
  /** A player carrying the ball runs a little slower than a chaser. */
  dribbleMul: 0.85,
  /** A keeper lunging at a shot moves faster than a normal sprint. */
  keeperLungeMul: 1.3,
  staminaMax: 100,
  staminaDrain: 26,
  staminaRegen: 14,
  minStaminaToSprint: 15,
  kickRange: 30,
  passRange: 34,
};

export const BALL = {
  radius: 8,
  /** Rolling friction on dirt, per second (velocity *= exp(-friction * dt)). */
  friction: 1.5,
  kickPower: 500,
  passPower: 400,
  dribbleOffset: 20,
  captureRange: 24,
  keeperCaptureRange: 30,
  captureCooldown: 0.3,
};

/** A defender glued to the carrier for this long wins the ball back. */
export const TACKLE = { range: 26, time: 0.45 };

export const TEAMS = {
  red: {
    name: 'MERAH',
    village: 'Kampung Nusa',
    color: '#e5484d',
    dark: '#8f2327',
    light: '#ff7a6e',
    keeper: '#f5c542',
    attacks: 1, // attacks the right goal
  },
  blue: {
    name: 'BIRU',
    village: 'Kampung Sari',
    color: '#3b82f6',
    dark: '#1d4ed8',
    light: '#7db4ff',
    keeper: '#22c55e',
    attacks: -1, // attacks the left goal
  },
};

/** Names on the shirts: Indonesian village names, flavour only. */
export const NAMES = {
  red: ['Budi', 'Agus', 'Slamet'],
  blue: ['Joko', 'Rudi', 'Bambang'],
};

export const PALETTE = {
  skyTop: '#241536',
  skyMid: '#5b2a4a',
  skyLow: '#c96f3b',
  sun: '#ffd9a0',
  dirt: '#8a5a33',
  dirtDark: '#74482a',
  dirtLight: '#a06c3e',
  chalk: '#f3ead8',
  puddle: '#4a3a52',
  crowd: '#1d1426',
  floodlight: '#ffe9b0',
  panel: 'rgba(20, 12, 28, 0.82)',
  panelEdge: '#f5c542',
  text: '#fff6e8',
  muted: '#d8c3a5',
  banner: '#f5c542',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
