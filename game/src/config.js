// Prism Fall — all tuning numbers in one place.
// A colour-matching arcade catcher: catch the colour you are, dodge the rest.

export const CFG = {
  // View and floor.
  VIEW_W: 1280,
  VIEW_H: 800,
  FLOOR_Y: 768,

  // Prism (triangle): 116 wide, 30 tall, apex at top, base at the bottom.
  // Centre sits at y 732, so apex 717, base 747, just above the floor line.
  PRISM_W: 116,
  PRISM_H: 30,
  PRISM_CY: 732,
  PRISM_SPEED: 760,

  // The four shard colours, in cycle order.
  COLORS: [
    { name: 'cyan', main: '#25d5f2', deep: '#0a86ad', glow: 'rgba(37,213,242,0.55)', light: '#b8f3ff', core: '#ffffff' },
    { name: 'magenta', main: '#ff3fd4', deep: '#b30a93', glow: 'rgba(255,63,212,0.55)', light: '#ffc2f1', core: '#ffffff' },
    { name: 'amber', main: '#ffb02e', deep: '#c47a00', glow: 'rgba(255,176,46,0.55)', light: '#ffe3a8', core: '#ffffff' },
    { name: 'lime', main: '#a4ec2e', deep: '#6daa08', glow: 'rgba(164,236,46,0.55)', light: '#e2ffb0', core: '#ffffff' },
  ],
  GOLD: { main: '#ffd94a', deep: '#d9a400', glow: 'rgba(255,217,74,0.7)', light: '#fff3b0', core: '#ffffff' },
  VOID: { main: '#241a33', deep: '#120a1e', glow: 'rgba(168,110,255,0.6)', edge: '#a86eff', light: '#c9a6ff' },

  // Shards.
  SHARD_R: 15,
  SHARD_SPIN: 1.6, // radians per second, base spin.
  FALL_BASE: 135, // px/s at wave 1.
  FALL_PER_WAVE: 25,
  FALL_JITTER: 0.25,
  GOLD_FALL_MULT: 2.1,
  SPAWN_BASE: 1.1, // seconds between spawns at wave 1.
  SPAWN_PER_WAVE: 0.07, // seconds shaved off per wave.
  SPAWN_MIN: 0.34,
  VOID_CHANCE: 0.09, // share of spawns that are void, from wave 2.
  GOLD_EVERY_MIN: 12,
  GOLD_EVERY_MAX: 15,
  STREAM_EVERY: 13, // seconds between streams.
  STREAM_COUNT: 5,

  // Scoring and lives.
  LIVES: 3,
  MATCH_POINTS: 10,
  GOLD_POINTS: 50,
  CLOSE_BONUS: 5,
  PERFECT_BONUS: 5,
  CLOSE_PX: 34, // catch within this distance above the floor pays CLOSE.
  PERFECT_PX: 7, // catch within this |dx| of the prism centre pays PERFECT.
  MULT_STEP: 3, // every 3rd straight catch raises the multiplier.
  MULT_MAX: 5,
  GRACE_SEC: 1.0, // no second life loss this long after one.
  HIT_STOP_FRAMES: 5, // frozen frames when a life is lost.
  WAVE_CATCHES: 20, // catches per wave rise.

  // Background.
  STAR_COUNT: 130,
};

// Fall speed for a wave (px/s), before per-shard jitter.
export function fallSpeed(wave) {
  return CFG.FALL_BASE + (wave - 1) * CFG.FALL_PER_WAVE;
}

// Seconds between spawns for a wave.
export function spawnInterval(wave) {
  return Math.max(CFG.SPAWN_MIN, CFG.SPAWN_BASE - (wave - 1) * CFG.SPAWN_PER_WAVE);
}

// Which normal colours may spawn at a wave.
export function waveColors(wave) {
  if (wave <= 1) return [0, 1]; // cyan, magenta — gentle start.
  if (wave === 2) return [0, 1, 2]; // amber joins.
  return [0, 1, 2, 3]; // all four from wave 3.
}
