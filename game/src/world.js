// The falling field: spawning, the stream pattern, per-wave colours and
// speeds, moving shards, the triangle catch test, and shards that reach
// the floor.
import { CFG, fallSpeed, spawnInterval, waveColors } from './config.js';

let shardId = 0;

export class World {
  constructor(rng) {
    this.rng = rng;
    this.shards = [];
    this.spawnT = 0.4;
    this.streamT = CFG.STREAM_EVERY * 0.6;
    this.goldT = 7;
    this.wave = 1;
  }

  reset() {
    this.shards = [];
    this.spawnT = 0.4;
    this.streamT = CFG.STREAM_EVERY * 0.6;
    this.goldT = 7;
    this.wave = 1;
  }

  _speed(wave, gold) {
    const base = fallSpeed(wave) * (1 + (this.rng.f() - 0.5) * CFG.FALL_JITTER);
    return gold ? base * CFG.GOLD_FALL_MULT : base;
  }

  _make(kind, colorIndex, x, y, wave) {
    const gold = kind === 'gold';
    return {
      id: ++shardId,
      kind,
      color: colorIndex, // index into CFG.COLORS; -1 for gold/void.
      x,
      y,
      vy: this._speed(wave, gold),
      rot: this.rng.range(0, Math.PI * 2),
      vr: this.rng.range(-CFG.SHARD_SPIN, CFG.SHARD_SPIN),
      r: CFG.SHARD_R,
      pulse: this.rng.range(0, Math.PI * 2), // glow pulse phase.
    };
  }

  _spawnOne(wave) {
    const colors = waveColors(wave);
    const x = this.rng.range(40, CFG.VIEW_W - 40);
    if (wave >= 2 && this.rng.chance(CFG.VOID_CHANCE)) {
      this.shards.push(this._make('void', -1, x, -30, wave));
      return;
    }
    const color = this.rng.pick(colors);
    this.shards.push(this._make('normal', color, x, -30, wave));
  }

  _spawnStream(wave) {
    const colors = waveColors(wave);
    const color = this.rng.pick(colors);
    const x = this.rng.range(90, CFG.VIEW_W - 90);
    for (let i = 0; i < CFG.STREAM_COUNT; i++) {
      const s = this._make('normal', color, x, -30 - i * 72, wave);
      s.vy = fallSpeed(wave); // the stream falls in step.
      this.shards.push(s);
    }
  }

  _spawnGold(wave) {
    const x = this.rng.range(60, CFG.VIEW_W - 60);
    this.shards.push(this._make('gold', -1, x, -30, wave));
  }

  // Half-width of the prism triangle at height y (apex narrow, base wide).
  static halfWidthAt(y) {
    const apex = CFG.PRISM_CY - CFG.PRISM_H / 2;
    const base = CFG.PRISM_CY + CFG.PRISM_H / 2;
    if (y < apex || y > base) return -1;
    const t = (y - apex) / CFG.PRISM_H;
    return (CFG.PRISM_W / 2) * t;
  }

  // Does this shard overlap the prism triangle?
  static overlapsPrism(shard, prismX) {
    const hw = World.halfWidthAt(shard.y);
    if (hw < 0) return false;
    return Math.abs(shard.x - prismX) <= hw + shard.r * 0.55;
  }

  // Move the field one step. Returns events for the game to resolve:
  // {type:'catch', shard, dx} and {type:'floor', shard}.
  update(dt, prismX, prismColor) {
    const events = [];
    const wave = this.wave;

    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this._spawnOne(wave);
      this.spawnT = spawnInterval(wave) * this.rng.range(0.8, 1.2);
    }
    this.streamT -= dt;
    if (this.streamT <= 0) {
      this._spawnStream(wave);
      this.streamT = CFG.STREAM_EVERY * this.rng.range(0.9, 1.15);
    }
    this.goldT -= dt;
    if (this.goldT <= 0) {
      this._spawnGold(wave);
      this.goldT = this.rng.range(CFG.GOLD_EVERY_MIN, CFG.GOLD_EVERY_MAX);
    }

    const keep = [];
    for (const s of this.shards) {
      s.y += s.vy * dt;
      s.rot += s.vr * dt;
      s.pulse += dt * 3;
      if (World.overlapsPrism(s, prismX)) {
        events.push({ type: 'catch', shard: s, dx: s.x - prismX });
        continue;
      }
      if (s.y >= CFG.FLOOR_Y) {
        events.push({ type: 'floor', shard: s });
        continue;
      }
      keep.push(s);
    }
    this.shards = keep;
    return events;
  }
}
