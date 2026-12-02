// Four staged scenes for the screenshots. Each builds a real playable
// state at a chosen moment; the game renders it frozen (no simulation).
import { CFG } from './config.js';
import { mulberry32, range, pick } from './random.js';

function scatter(world, rng, kinds, n, yMin, yMax) {
  for (let i = 0; i < n; i++) {
    const kind = pick(rng, kinds);
    world.debugSpawn(kind, range(rng, 60, CFG.viewW - 60), range(rng, yMin, yMax), 160);
  }
}

export function buildShot(game, name, seed) {
  const rng = mulberry32(seed);
  const world = game.world;
  world.shards = [];
  game.particles = [];
  game.floats = [];
  game.toasts = [];
  game.banner = null;
  game.deathBanner = null;
  game.shotOver = false;
  game.hintT = 0;
  game.best = 2380;

  if (name === 'cover') {
    game.state = 'play';
    game.wave = 3;
    game.score = 1250;
    game.lives = 3;
    game.streak = 11;
    game.mult = 4;
    game.bestCombo = 4;
    game.caught = 54;
    game.prism.x = CFG.viewW / 2;
    game.prism.colour = 0; // cyan
    game.prism.trail = [];
    scatter(world, rng, ['cyan', 'magenta', 'amber', 'lime'], 16, 90, 620);
    world.debugSpawn('gold', 760, 170, 260);
    world.debugSpawn('void', 150, 430, 150);
    world.debugSpawn('cyan', 560, 560, 160);
    world.debugSpawn('magenta', 730, 480, 160);
    game.addFloat(640, 600, '+30', CFG.colourHex.cyan);
    game.toasts.push({ text: 'WAVE 3 — faster!', life: 0, maxLife: 1.6 });
    return;
  }

  if (name === 'combo') {
    game.state = 'play';
    game.wave = 2;
    game.score = 860;
    game.lives = 3;
    game.streak = 15;
    game.mult = 5;
    game.bestCombo = 5;
    game.caught = 31;
    game.prism.x = CFG.viewW / 2;
    game.prism.colour = 1; // magenta
    game.prism.trail = [];
    // A vertical stream of five magenta shards above the prism.
    for (let i = 0; i < 5; i++) {
      world.debugSpawn('magenta', 640, 140 + i * 62, 150);
    }
    world.debugSpawn('gold', 920, 300, 270);
    scatter(world, rng, ['cyan', 'magenta', 'amber'], 6, 120, 560);
    game.addFloat(640, 500, '+50', CFG.colourHex.magenta);
    game.addFloat(640, 456, 'PERFECT', '#ffffff', true);
    return;
  }

  if (name === 'danger') {
    game.state = 'play';
    game.wave = 4;
    game.score = 2140;
    game.lives = 1;
    game.streak = 2;
    game.mult = 1;
    game.bestCombo = 4;
    game.caught = 71;
    game.prism.x = 500;
    game.prism.colour = 2; // amber
    game.prism.trail = [];
    // A void shard inches above the prism.
    world.debugSpawn('void', 500, 668, 170);
    // A matching amber shard about to be missed at the far right edge.
    world.debugSpawn('amber', 1220, 735, 170);
    scatter(world, rng, ['cyan', 'magenta', 'amber', 'lime'], 7, 120, 540);
    world.debugSpawn('gold', 880, 240, 280);
    game.deathBanner = { text: 'VOID SHARD!', life: 0, maxLife: 999 };
    return;
  }

  if (name === 'over') {
    game.wave = 5;
    game.score = 2380;
    game.best = 2380;
    game.lives = 0;
    game.streak = 18;
    game.mult = 1;
    game.bestCombo = 5;
    game.caught = 96;
    game.closeCount = 9;
    game.finalReason = 'WRONG COLOUR!';
    game.finalStats = { wave: 5, caught: 96, bestCombo: 5, close: 9 };
    game.prism.x = CFG.viewW / 2;
    game.prism.colour = 0;
    game.shotOver = true;
    scatter(world, rng, ['cyan', 'magenta', 'amber', 'lime'], 7, 120, 560);
    world.debugSpawn('gold', 300, 300, 200);
    return;
  }

  throw new Error(`unknown shot scene: ${name}`);
}
