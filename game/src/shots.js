// The screenshot scenes behind ?shot=cover|combo|danger|over. Each one
// builds a real playable state by hand — the score, lives, streak, wave and
// the shards on screen are exactly what the spec's Screenshots section
// names — so the frame is what a real game looks like at that moment, and
// the same seed always gives the same frame.
import { FIELD } from './config.js';
import { createRandom } from './random.js';
import { KIND_GOLD, KIND_NORMAL, KIND_VOID } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

/** The starfield, built the same way as the live game (seed 20261202). */
function makeStars() {
  const starRandom = createRandom(20261202);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: starRandom() * FIELD.width,
      y: starRandom() * FIELD.height,
      layer: Math.floor(starRandom() * 3),
      size: 0.6 + starRandom() * 1.6,
      phase: starRandom() * Math.PI * 2,
      speed: 0.5 + starRandom() * 1.5,
    });
  }
  return stars;
}

function baseFrame(world, screen, best) {
  return {
    state: world.state,
    screen,
    best,
    time: 12.5,
    muted: false,
    shake: 0,
    flash: 0,
    hint: false,
    runTime: 0,
    particles: [],
    floats: [],
    toasts: [],
    stars: makeStars(),
    shootingStars: [],
    trail: [],
  };
}

function setScore(world, { score, lives, streak, wave, caught, close = 0, perfect = 0, bestStreak = 0, deathReason = '' }) {
  const s = world.state;
  s.score = score;
  s.lives = lives;
  s.streak = streak;
  s.bestStreak = bestStreak || streak;
  s.multiplier = Math.min(5, 1 + Math.floor(streak / 3));
  s.bestMultiplier = s.multiplier;
  s.wave = wave;
  s.caught = caught;
  s.closeCatches = close;
  s.perfectCatches = perfect;
  s.deathReason = deathReason;
}

function stageCover(world) {
  setScore(world, { score: 1250, lives: 3, streak: 11, wave: 3, caught: 54 });
  world.state.player.x = 640 - 58;
  world.state.player.colourIndex = 0;
  const add = (kind, colour, x, y) => world.addShard(kind, colour, x, y, 180);
  add(KIND_NORMAL, 0, 520, 210);
  add(KIND_NORMAL, 1, 350, 300);
  add(KIND_NORMAL, 2, 860, 190);
  add(KIND_NORMAL, 3, 1010, 330);
  add(KIND_NORMAL, 0, 600, 430);
  add(KIND_NORMAL, 1, 150, 350);
  add(KIND_NORMAL, 2, 1150, 470);
  add(KIND_NORMAL, 3, 700, 300);
  add(KIND_NORMAL, 0, 950, 560);
  add(KIND_NORMAL, 1, 420, 560);
  add(KIND_NORMAL, 2, 250, 620);
  add(KIND_NORMAL, 3, 1080, 640);
  add(KIND_GOLD, -1, 880, 120);
  add(KIND_VOID, -1, 140, 520);
  const frame = baseFrame(world, SCREEN_PLAY, 1250);
  frame.floats.push({ x: 640, y: 380, text: '+30', colour: '#22d3ee', life: 1.1, big: false });
  frame.toasts.push({ text: 'WAVE 3 — faster!', colour: '#f4f1ff', life: 1.8 });
  return { frame };
}

function stageCombo(world) {
  setScore(world, { score: 860, lives: 3, streak: 15, wave: 2, caught: 31 });
  world.state.player.x = 460 - 58;
  world.state.player.colourIndex = 1;
  const add = (kind, colour, x, y) => world.addShard(kind, colour, x, y, 170);
  // A vertical stream of five magenta shards above the prism.
  for (let i = 0; i < 5; i += 1) add(KIND_NORMAL, 1, 460, 96 + i * 52);
  add(KIND_NORMAL, 0, 1050, 180);
  add(KIND_NORMAL, 2, 300, 480);
  add(KIND_NORMAL, 0, 900, 620);
  add(KIND_NORMAL, 1, 700, 520);
  add(KIND_GOLD, -1, 820, 420);
  const frame = baseFrame(world, SCREEN_PLAY, 860);
  frame.floats.push({ x: 460, y: 380, text: '+50', colour: '#f472b6', life: 1.1, big: false });
  return { frame };
}

function stageDanger(world) {
  setScore(world, { score: 2140, lives: 1, streak: 2, wave: 4, caught: 71 });
  world.state.player.x = 400 - 58;
  world.state.player.colourIndex = 2;
  const add = (kind, colour, x, y) => world.addShard(kind, colour, x, y, 220);
  // A void shard inches above the prism.
  add(KIND_VOID, -1, 400, 655);
  // A matching amber shard about to be missed at the far right edge, near the floor.
  add(KIND_NORMAL, 2, 1230, 725);
  add(KIND_GOLD, -1, 950, 90);
  add(KIND_NORMAL, 3, 830, 200);
  add(KIND_NORMAL, 0, 660, 260);
  add(KIND_NORMAL, 3, 560, 120);
  add(KIND_NORMAL, 1, 220, 300);
  add(KIND_NORMAL, 2, 380, 380);
  const frame = baseFrame(world, SCREEN_PLAY, 2140);
  frame.floats.push({ x: 400, y: 620, text: 'VOID SHARD!', colour: '#fb7185', life: 1.1, big: true });
  return { frame };
}

function stageOver(world) {
  setScore(world, {
    score: 2380, lives: 0, streak: 0, wave: 5, caught: 96,
    close: 9, bestStreak: 18, deathReason: 'WRONG COLOUR',
  });
  world.state.bestMultiplier = 5;
  world.state.player.x = 640 - 58;
  world.state.player.colourIndex = 0;
  const add = (kind, colour, x, y) => world.addShard(kind, colour, x, y, 200);
  add(KIND_NORMAL, 0, 280, 200);
  add(KIND_VOID, -1, 700, 120);
  add(KIND_NORMAL, 1, 980, 320);
  return { frame: baseFrame(world, SCREEN_OVER, 2380) };
}

/**
 * Set `world` to the named scene (cover, combo, danger or over; any other
 * name is cover) and return the frame to draw.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'combo') return stageCombo(world);
  if (name === 'danger') return stageDanger(world);
  if (name === 'over') return stageOver(world);
  return stageCover(world);
}
