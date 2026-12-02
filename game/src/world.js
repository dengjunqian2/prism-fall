// The game's rules and state, with no drawing and no browser in it: the
// prism, the pool of falling shards, spawning, the stream pattern, the
// triangle catch test, score, lives, combo and waves. step() advances one
// fixed step and returns the list of events that happened, so the caller
// can react (sounds, particles, floating text) without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import {
  CLOSE_BAND, COLOURS, FIELD, GRACE_SECONDS, LIVES, PERFECT_BAND, PRISM,
  SCORING, SHARD,
} from './config.js';
import { pick, range } from './random.js';

export const KIND_NORMAL = 0;
export const KIND_GOLD = 1;
export const KIND_VOID = 2;

export const REASON_WRONG = 'WRONG COLOUR';
export const REASON_VOID = 'VOID SHARD';
export const REASON_MISSED = 'MISSED';

/** Colours a wave spawns: wave 1 cyan and magenta only, wave 2 adds amber, wave 3 and up all four. */
export function waveColours(wave) {
  if (wave <= 1) return [0, 1];
  if (wave === 2) return [0, 1, 2];
  return [0, 1, 2, 3];
}

function normalSpeed(random, wave) {
  return SHARD.baseSpeed + SHARD.speedPerWave * (wave - 1) + random() * SHARD.speedJitter;
}

function goldSpeed(random, wave) {
  return SHARD.goldSpeed + SHARD.goldSpeedPerWave * (wave - 1);
}

function voidSpeed(random, wave) {
  return SHARD.voidSpeed + SHARD.voidSpeedPerWave * (wave - 1) + random() * SHARD.speedJitter * 0.5;
}

function spawnInterval(wave) {
  return Math.max(SHARD.minInterval, SHARD.interval * SHARD.intervalScale ** (wave - 1));
}

/** True when the point (x, y) lies inside the prism triangle centred at cx. */
export function insidePrism(x, y, cx) {
  const apexY = PRISM.centreY - PRISM.height / 2;
  const baseY = PRISM.centreY + PRISM.height / 2;
  const half = PRISM.width / 2;
  if (y < apexY || y > baseY) return false;
  // Half-width of the triangle at height y: 0 at the apex, half at the base.
  const halfAtY = half * ((y - apexY) / PRISM.height);
  return Math.abs(x - cx) <= halfAtY;
}

const POOL_SIZE = 96;

export function createWorld(random) {
  const player = { x: (FIELD.width - PRISM.width) / 2, colourIndex: 0 };
  const shards = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    shards.push({ active: false, kind: KIND_NORMAL, colourIndex: 0, x: 0, y: 0, speed: 0, rot: 0, rotSpeed: 0 });
  }
  const state = {
    player,
    shards,
    score: 0,
    lives: LIVES,
    streak: 0,
    bestStreak: 0,
    multiplier: 1,
    bestMultiplier: 1,
    wave: 1,
    caught: 0,
    closeCatches: 0,
    perfectCatches: 0,
    goldCaught: 0,
    elapsed: 0,
    grace: 0,
    spawnTimer: 0.6,
    goldTimer: SHARD.goldEvery,
    voidTimer: SHARD.voidEvery,
    streamTimer: SHARD.streamEvery,
    deathReason: '',
    over: false,
  };

  function reset() {
    player.x = (FIELD.width - PRISM.width) / 2;
    player.colourIndex = 0;
    for (const shard of shards) shard.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.streak = 0;
    state.bestStreak = 0;
    state.multiplier = 1;
    state.bestMultiplier = 1;
    state.wave = 1;
    state.caught = 0;
    state.closeCatches = 0;
    state.perfectCatches = 0;
    state.goldCaught = 0;
    state.elapsed = 0;
    state.grace = 0;
    state.spawnTimer = 0.6;
    state.goldTimer = SHARD.goldEvery;
    state.voidTimer = SHARD.voidEvery;
    state.streamTimer = SHARD.streamEvery;
    state.deathReason = '';
    state.over = false;
  }

  function freeShard() {
    for (let index = 0; index < shards.length; index += 1) if (!shards[index].active) return shards[index];
    return null;
  }

  function addShard(kind, colourIndex, x, y, speed) {
    const shard = freeShard();
    if (shard === null) return null;
    shard.active = true;
    shard.kind = kind;
    shard.colourIndex = colourIndex;
    shard.x = x;
    shard.y = y;
    shard.speed = speed;
    shard.rot = random() * Math.PI * 2;
    shard.rotSpeed = range(random, -1.6, 1.6);
    return shard;
  }

  function spawnX() {
    return range(random, 24, FIELD.width - 24);
  }

  function spawnNormal() {
    const colourIndex = pick(random, waveColours(state.wave));
    addShard(KIND_NORMAL, colourIndex, spawnX(), -SHARD.size, normalSpeed(random, state.wave));
  }

  function spawnGold() {
    addShard(KIND_GOLD, -1, spawnX(), -SHARD.size, goldSpeed(random, state.wave));
  }

  function spawnVoid() {
    addShard(KIND_VOID, -1, spawnX(), -SHARD.size, voidSpeed(random, state.wave));
  }

  /** A stream: a column of five same-colour shards falling in a line. */
  function spawnStream() {
    const colourIndex = pick(random, waveColours(state.wave));
    const x = spawnX();
    for (let i = 0; i < SHARD.streamCount; i += 1) {
      addShard(KIND_NORMAL, colourIndex, x, -SHARD.size - i * SHARD.streamGap, normalSpeed(random, state.wave));
    }
  }

  function prismCentreX() {
    return player.x + PRISM.width / 2;
  }

  function loseLife(events, reason, x, y) {
    state.lives -= 1;
    state.streak = 0;
    state.multiplier = 1;
    state.grace = GRACE_SECONDS;
    state.deathReason = reason;
    events.push({ type: 'life', reason, x, y });
    if (state.lives <= 0) {
      state.over = true;
      events.push({ type: 'over', reason });
    }
  }

  function catchShard(events, shard) {
    const cx = prismCentreX();
    const close = shard.y >= FIELD.floorY - CLOSE_BAND;
    const perfect = Math.abs(shard.x - cx) <= PERFECT_BAND;
    let points = 0;
    if (shard.kind === KIND_GOLD) {
      points = SCORING.gold * state.multiplier;
      state.goldCaught += 1;
    } else {
      points = SCORING.match * state.multiplier;
    }
    if (close) {
      points += SCORING.close;
      state.closeCatches += 1;
    }
    if (perfect) {
      points += SCORING.perfect;
      state.perfectCatches += 1;
    }
    state.score += points;
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    state.multiplier = Math.min(SCORING.maxMultiplier, 1 + Math.floor(state.streak / SCORING.streakPerStep));
    if (state.multiplier > state.bestMultiplier) state.bestMultiplier = state.multiplier;
    state.caught += 1;
    const wave = 1 + Math.floor(state.caught / SCORING.catchesPerWave);
    if (wave > state.wave) {
      state.wave = wave;
      events.push({ type: 'wave', wave });
    }
    events.push({ type: 'catch', kind: shard.kind, colourIndex: shard.colourIndex, points, close, perfect, x: shard.x, y: shard.y });
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (keys); `pointerX` is the
   * pointer's client x mapped into field space, or null. With `harmless`
   * set (the title screen's backdrop) things fall but nothing touches the
   * player and nothing scores.
   */
  function step(dt, direction, pointerX, harmless) {
    const events = [];
    state.elapsed += dt;
    if (state.grace > 0) state.grace = Math.max(0, state.grace - dt);

    // Steering: keys win while held, else glide toward the pointer.
    if (direction !== 0) {
      player.x = Math.min(FIELD.width - PRISM.width, Math.max(0, player.x + direction * PRISM.speed * dt));
    } else if (pointerX !== null && !harmless) {
      const target = Math.min(FIELD.width - PRISM.width, Math.max(0, pointerX - PRISM.width / 2));
      const diff = target - player.x;
      const maxStep = PRISM.speed * 2 * dt;
      player.x += Math.max(-maxStep, Math.min(maxStep, diff));
    }

    if (!harmless && !state.over) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnNormal();
        state.spawnTimer += spawnInterval(state.wave);
      }
      state.goldTimer -= dt;
      if (state.goldTimer <= 0) {
        spawnGold();
        state.goldTimer += SHARD.goldEvery + range(random, -SHARD.goldJitter, SHARD.goldJitter);
      }
      if (state.wave >= 2) {
        state.voidTimer -= dt;
        if (state.voidTimer <= 0) {
          spawnVoid();
          state.voidTimer += SHARD.voidEvery + range(random, -SHARD.voidJitter, SHARD.voidJitter);
        }
      }
      state.streamTimer -= dt;
      if (state.streamTimer <= 0) {
        spawnStream();
        state.streamTimer += SHARD.streamEvery + range(random, -SHARD.streamJitter, SHARD.streamJitter);
      }
    } else if (harmless) {
      // The title backdrop still rains a few shards for looks.
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnNormal();
        state.spawnTimer += 1.1;
      }
    }

    const cx = prismCentreX();
    for (let index = 0; index < shards.length; index += 1) {
      const shard = shards[index];
      if (!shard.active) continue;
      shard.y += shard.speed * dt;
      shard.rot += shard.rotSpeed * dt;
      if (shard.y > FIELD.floorY + SHARD.size) {
        shard.active = false;
        if (!harmless && !state.over && shard.kind === KIND_NORMAL && shard.colourIndex === player.colourIndex) {
          // A matching shard that reached the floor costs a life.
          if (state.grace === 0) loseLife(events, REASON_MISSED, shard.x, FIELD.floorY);
        }
        continue;
      }
      if (harmless || state.over) continue;
      if (!insidePrism(shard.x, shard.y, cx)) continue;
      shard.active = false;
      if (shard.kind === KIND_VOID) {
        if (state.grace === 0) loseLife(events, REASON_VOID, shard.x, shard.y);
      } else if (shard.kind === KIND_GOLD) {
        catchShard(events, shard);
      } else if (shard.colourIndex === player.colourIndex) {
        catchShard(events, shard);
      } else if (state.grace === 0) {
        loseLife(events, REASON_WRONG, shard.x, shard.y);
      }
      if (state.over) break;
    }
    return events;
  }

  function cycleColour() {
    player.colourIndex = (player.colourIndex + 1) % COLOURS.length;
    return player.colourIndex;
  }

  reset();
  return { state, reset, step, cycleColour, addShard, prismCentreX };
}
