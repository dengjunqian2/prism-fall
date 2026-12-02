// Every tuning number and colour in one place. The playfield is a fixed
// 1280x800 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 800, floorY: 768 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PRISM = {
  width: 116,
  height: 30,
  /** Prism centre y; apex is height/2 above, base height/2 below. */
  centreY: 732,
  speed: 760,
};

export const LIVES = 3;

/** A catch made with the shard's centre within this many pixels above the floor line pays the CLOSE bonus. */
export const CLOSE_BAND = 34;
/** A catch with the shard's centre within this many pixels of the prism centre pays the PERFECT bonus. */
export const PERFECT_BAND = 8;

export const SCORING = {
  match: 10,
  gold: 50,
  close: 5,
  perfect: 5,
  /** One multiplier step per this many consecutive catches, up to MAX_MULTIPLIER. */
  streakPerStep: 3,
  maxMultiplier: 5,
  /** Catches per wave. */
  catchesPerWave: 20,
};

/** Seconds of grace after a life is lost, during which no further life can be lost. */
export const GRACE_SECONDS = 1;

/** Shard fall speeds (px/s) and spawn intervals (s), per wave. */
export const SHARD = {
  size: 26,
  /** Normal shard base speed at wave 1, plus this much per wave above 1. */
  baseSpeed: 140,
  speedPerWave: 30,
  speedJitter: 55,
  /** Gold shards fall much faster than normal ones. */
  goldSpeed: 420,
  goldSpeedPerWave: 18,
  /** Void shards fall a touch slower than normal ones, so they can be read. */
  voidSpeed: 150,
  voidSpeedPerWave: 22,
  /** Normal spawn interval at wave 1, multiplied down per wave. Wave 1 is
   * deliberately sparse: a matching shard that reaches the floor costs a
   * life, so the opening has to leave time to reposition between landings. */
  interval: 1.3,
  intervalScale: 0.85,
  minInterval: 0.3,
  /** A gold shard appears about every GOLD_EVERY seconds on average. */
  goldEvery: 13.5,
  goldJitter: 3,
  /** Void shards start at wave 2 and appear about every VOID_EVERY seconds. */
  voidEvery: 7,
  voidJitter: 2.5,
  /** A stream (a column of five same-colour shards) appears about every STREAM_EVERY seconds. */
  streamEvery: 8,
  streamJitter: 2,
  streamCount: 5,
  streamGap: 52,
};

/** The four shard colours, in cycle order. */
export const COLOURS = [
  { name: 'cyan', main: '#22d3ee', glow: '#67e8f9', dark: '#0e7490' },
  { name: 'magenta', main: '#f472b6', glow: '#f9a8d4', dark: '#be185d' },
  { name: 'amber', main: '#fbbf24', glow: '#fde68a', dark: '#b45309' },
  { name: 'lime', main: '#a3e635', glow: '#d9f99d', dark: '#4d7c0f' },
];

export const GOLD = { main: '#ffd700', glow: '#fef08a', core: '#ffffff' };
export const VOID = { main: '#17122b', outline: '#a78bfa', glow: '#7c3aed' };

/** Starfield: how many stars, in three parallax layers. */
export const STARS = { count: 130, layers: 3 };

export const PALETTE = {
  backdrop: '#0b0620',
  skyTop: '#150a33',
  skyBottom: '#0a0618',
  nebulaViolet: '#7c3aed',
  nebulaBlue: '#2563eb',
  floor: '#a78bfa',
  text: '#f4f1ff',
  muted: '#a89fc7',
  gold: '#ffd700',
  danger: '#fb7185',
  panel: 'rgba(16, 10, 38, 0.82)',
  panelEdge: 'rgba(167, 139, 250, 0.45)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'prism-fall.best';
