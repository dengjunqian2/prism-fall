// The falling field: spawning, the stream pattern, per-wave colours and
// speeds, moving shards, the triangle catch test, and the shards that
// reached the floor.
import { CFG } from './config.js';
import { pick, range } from './random.js';

const FALL_SPEEDS = {
  cyan: 1.0,
  magenta: 1.0,
  amber: 1.05,
  lime: 0.95,
};

export class World {
  constructor(rng) {
    this.rng = rng;
    this.shards = [];
    this.spawnTimer = 0.6;
    this.streamTimer = 6;
    this.goldTimer = range(rng, CFG.goldEveryMin, CFG.goldEveryMax);
    this.time = 0;
  }

  coloursForWave(wave) {
    if (wave === 1) return ['cyan', 'magenta'];
    if (wave === 2) return ['cyan', 'magenta', 'amber'];
    return ['cyan', 'magenta', 'amber', 'lime'];
  }

  fallSpeed(wave) {
    return CFG.fallBase * Math.pow(CFG.fallPerWave, wave - 1);
  }

  spawnInterval(wave) {
    return CFG.spawnBase * Math.pow(CFG.spawnPerWave, wave - 1);
  }

  makeShard(kind, x, y, vy) {
    return {
      kind,
      x,
      y,
      vy,
      rot: this.rng() * Math.PI * 2,
      rotV: (this.rng() - 0.5) * 1.6,
      size: kind === 'gold' ? CFG.shardHalf + 3 : CFG.shardHalf,
      born: this.time,
    };
  }

  spawnOne(wave) {
    const colours = this.coloursForWave(wave);
    let kind = pick(this.rng, colours);
    if (wave >= 2 && this.rng() < CFG.voidChance) kind = 'void';
    const x = range(this.rng, 40, CFG.viewW - 40);
    const vy = this.fallSpeed(wave) * (FALL_SPEEDS[kind] || 1) * range(this.rng, 0.9, 1.1);
    this.shards.push(this.makeShard(kind, x, -30, vy));
  }

  spawnStream(wave) {
    const colours = this.coloursForWave(wave);
    const kind = pick(this.rng, colours);
    const x = range(this.rng, 80, CFG.viewW - 80);
    const vy = this.fallSpeed(wave) * range(this.rng, 0.9, 1.05);
    for (let i = 0; i < CFG.streamCount; i++) {
      this.shards.push(this.makeShard(kind, x, -30 - i * 52, vy));
    }
  }

  spawnGold(wave) {
    const x = range(this.rng, 60, CFG.viewW - 60);
    const vy = this.fallSpeed(wave) * CFG.goldFallMult;
    this.shards.push(this.makeShard('gold', x, -30, vy));
  }

  // Test helper and staged scenes use this to place a shard exactly.
  debugSpawn(kind, x, y, vy = 200) {
    const s = this.makeShard(kind, x, y, vy);
    this.shards.push(s);
    return s;
  }

  update(dt, wave) {
    this.time += dt;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnOne(wave);
      this.spawnTimer = this.spawnInterval(wave) * range(this.rng, 0.85, 1.15);
    }
    this.streamTimer -= dt;
    if (this.streamTimer <= 0) {
      this.spawnStream(wave);
      this.streamTimer = CFG.streamEvery * range(this.rng, 0.9, 1.1);
    }
    this.goldTimer -= dt;
    if (this.goldTimer <= 0) {
      this.spawnGold(wave);
      this.goldTimer = range(this.rng, CFG.goldEveryMin, CFG.goldEveryMax);
    }
    for (const s of this.shards) {
      s.y += s.vy * dt;
      s.rot += s.rotV * dt;
    }
  }

  // Half-width of the prism triangle at height y (apex 717, base 747).
  prismHalfWidthAt(y) {
    const top = CFG.prismY - CFG.prismH / 2;
    const bottom = CFG.prismY + CFG.prismH / 2;
    if (y < top || y > bottom) return -1;
    return (CFG.prismW / 2) * ((y - top) / CFG.prismH);
  }

  // The first shard whose centre overlaps the prism triangle, if any.
  testCatch(prismX) {
    for (let i = 0; i < this.shards.length; i++) {
      const s = this.shards[i];
      const hw = this.prismHalfWidthAt(s.y);
      if (hw < 0) continue;
      if (Math.abs(s.x - prismX) <= hw + 9) {
        this.shards.splice(i, 1);
        return s;
      }
    }
    return null;
  }

  // Shards that fell past the floor line.
  collectFloored() {
    const out = [];
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      if (s.y - s.size > CFG.floorY) {
        out.push(s);
        this.shards.splice(i, 1);
      }
    }
    return out;
  }
}
