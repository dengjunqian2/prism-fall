// Four staged scenes for the screenshots, each building a real playable
// state at a chosen moment. Staged through ?shot=NAME&seed=7: the scene
// builder freezes the game in the staged state (render only, no simulation).
import { CFG } from './config.js';

function shard(id, kind, color, x, y, rot = 0.4) {
  return { id, kind, color, x, y, vy: 0, rot, vr: 0, r: CFG.SHARD_R, pulse: 0.8 };
}

function base(game, { score, lives, wave, streak, caught, colorIndex, prismX }) {
  game.score = score;
  game.lives = lives;
  game.wave = wave;
  game.world.wave = wave;
  game.streak = streak;
  game.mult = Math.min(CFG.MULT_MAX, 1 + Math.floor(streak / CFG.MULT_STEP));
  game.caught = caught;
  game.prism.x = prismX;
  game.prism.colorIndex = colorIndex;
  game.prism.trail = [];
  game.particles = [];
  game.floaters = [];
  game.toasts = [];
  game.hintT = 0;
  game.flash = 0;
  game.shakeT = 0;
  game.graceT = 0;
  game.world.shards = [];
}

export function buildShot(name, game, seed) {
  // Seed is accepted for the interface; scenes are hand-placed so every
  // run renders the same frame.
  void seed;
  if (name === 'cover') {
    base(game, { score: 1250, lives: 3, wave: 3, streak: 11, caught: 54, colorIndex: 0, prismX: 640 });
    game.bestMult = 4;
    game.world.shards = [
      shard(1, 'normal', 0, 180, 180, 0.3),
      shard(2, 'normal', 1, 330, 300, 0.9),
      shard(3, 'normal', 2, 470, 150, 0.5),
      shard(4, 'normal', 3, 760, 340, 1.2),
      shard(5, 'normal', 0, 920, 180, 0.7),
      shard(6, 'normal', 1, 1080, 420, 0.2),
      shard(7, 'normal', 2, 150, 520, 1.0),
      shard(8, 'normal', 3, 420, 460, 0.6),
      shard(9, 'normal', 0, 700, 520, 1.4),
      shard(10, 'normal', 1, 1000, 560, 0.8),
      shard(11, 'normal', 2, 1150, 240, 0.4),
      shard(12, 'normal', 3, 260, 660, 1.1),
      shard(13, 'gold', -1, 860, 300, 0.5),
      shard(14, 'void', -1, 120, 420, 0.9),
      shard(15, 'normal', 0, 580, 380, 0.2),
    ];
    game.floaters = [{ x: 700, y: 640, text: '+30', color: '#ffffff', life: 1.1, maxLife: 1.1, size: 24 }];
    game.toasts = [{ text: 'WAVE 3 — faster!', sub: 'shards fall quicker now', y: 210, life: 2.2, maxLife: 2.2 }];
    game.state = 'shot';
    return;
  }
  if (name === 'combo') {
    base(game, { score: 860, lives: 3, wave: 2, streak: 15, caught: 31, colorIndex: 1, prismX: 640 });
    game.bestMult = 5;
    // A vertical stream of five magenta shards above the prism.
    game.world.shards = [
      shard(1, 'normal', 1, 640, 180, 0.3),
      shard(2, 'normal', 1, 640, 270, 0.6),
      shard(3, 'normal', 1, 640, 360, 0.9),
      shard(4, 'normal', 1, 640, 450, 0.4),
      shard(5, 'normal', 1, 640, 540, 0.8),
      shard(6, 'gold', -1, 980, 300, 0.5),
      shard(7, 'normal', 0, 240, 300, 0.7),
      shard(8, 'normal', 2, 1080, 520, 0.2),
      shard(9, 'normal', 0, 380, 560, 1.1),
    ];
    game.floaters = [{ x: 560, y: 600, text: '+50', color: '#ffffff', life: 1.1, maxLife: 1.1, size: 26 }];
    game.state = 'shot';
    return;
  }
  if (name === 'danger') {
    base(game, { score: 2140, lives: 1, wave: 4, streak: 2, caught: 71, colorIndex: 2, prismX: 520 });
    game.bestMult = 4;
    game.world.shards = [
      shard(1, 'void', -1, 520, 640, 0.6),
      shard(2, 'normal', 2, 1230, 740, 0.3),
      shard(3, 'normal', 0, 180, 300, 0.9),
      shard(4, 'normal', 1, 340, 480, 0.5),
      shard(5, 'normal', 3, 820, 260, 1.2),
      shard(6, 'normal', 1, 1060, 420, 0.7),
      shard(7, 'gold', -1, 950, 620, 0.4),
      shard(8, 'normal', 0, 700, 480, 1.0),
    ];
    game.floaters = [{ x: 520, y: 580, text: 'VOID SHARD!', color: '#ff8fa3', life: 1.1, maxLife: 1.1, size: 34 }];
    game.state = 'shot';
    return;
  }
  if (name === 'over') {
    base(game, { score: 2380, lives: 0, wave: 5, streak: 0, caught: 96, colorIndex: 0, prismX: 640 });
    game.best = 2380;
    game.bestMult = 5;
    game.closeCatches = 9;
    game.lastDeathReason = 'WRONG COLOUR!';
    game.world.shards = [
      shard(1, 'normal', 0, 120, 200, 0.4),
      shard(2, 'normal', 1, 1150, 300, 0.9),
      shard(3, 'normal', 2, 100, 620, 0.6),
      shard(4, 'void', -1, 1180, 660, 0.3),
      shard(5, 'normal', 3, 200, 110, 1.1),
    ];
    game.state = 'over';
    return;
  }
  throw new Error(`unknown shot scene: ${name}`);
}
