// Prism Fall — every tuning number in one place.
export const CFG = {
  viewW: 1280,
  viewH: 800,
  floorY: 768,

  // Prism: triangle 116 wide, 30 tall, centre at y 732 (apex 717, base 747).
  prismW: 116,
  prismH: 30,
  prismY: 732,
  prismSpeed: 760,
  mouseSpeed: 1500,

  // The four shard colours, in cycle order.
  colours: ['cyan', 'magenta', 'amber', 'lime'],
  colourHex: {
    cyan: '#22e6ff',
    magenta: '#ff3fd8',
    amber: '#ffb020',
    lime: '#a4ff3f',
  },
  goldHex: '#ffd94a',
  voidHex: '#2a1245',
  voidOutline: '#8b5cf6',

  // Shards.
  shardHalf: 13,
  fallBase: 118, // px/s, wave 1 (eased: soak bot kept dying to wrong colour)
  fallPerWave: 1.12, // multiplier per wave
  spawnBase: 1.15, // seconds between spawns, wave 1 (eased: fewer simultaneous threats)
  spawnPerWave: 0.93, // multiplier per wave
  streamEvery: 10, // seconds between streams
  streamCount: 5,
  goldEveryMin: 12, // seconds between gold shards
  goldEveryMax: 15,
  goldFallMult: 1.8,
  voidChance: 0.09, // wave 2 and up

  // Scoring and lives.
  scoreMatch: 10,
  scoreGold: 50,
  closeBonus: 5,
  perfectBonus: 5,
  closeDist: 34, // px above the floor line that counts as a close catch
  perfectDx: 10, // px off centre that counts as a perfect catch
  lives: 3,
  graceAfterHit: 1.0, // seconds of no further life loss
  comboStep: 3, // catches per multiplier step
  comboMax: 5,
  waveCatches: 20, // catches per wave
  hitStop: 0.12, // seconds the world freezes when a life is lost

  // Background.
  starCount: 130,
  meteorEveryMin: 2.0,
  meteorEveryMax: 4.0,
  showerEvery: 25, // seconds between meteor showers
};
