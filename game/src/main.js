// Prism Fall — the game object: title, play, pause and game-over states,
// the loop, scoring, lives, combo, waves, grace period, particles,
// floating texts, toasts, starfield setup, and the start/restart paths.
import { CFG } from './config.js';
import { RNG } from './random.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { World } from './world.js';
import { drawAll } from './render.js';
import { buildShot } from './shots.js';

const BEST_KEY = 'prismfall-best';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch (e) {
    return 0;
  }
}

function saveBest(v) {
  try {
    window.localStorage.setItem(BEST_KEY, String(v));
  } catch (e) {
    /* storage unavailable */
  }
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.rng = new RNG(20261202);
    this.world = new World(this.rng);
    this.state = 'title'; // title | playing | paused | over | shot
    this.time = 0;
    this.score = 0;
    this.best = loadBest();
    this.lives = CFG.LIVES;
    this.wave = 1;
    this.caught = 0;
    this.streak = 0;
    this.mult = 1;
    this.bestMult = 1;
    this.closeCatches = 0;
    this.perfectCatches = 0;
    this.graceT = 0;
    this.hitStop = 0;
    this.shakeT = 0;
    this.flash = 0;
    this.hintT = 0;
    this.muted = false;
    this.lastDeathReason = '';
    this.prism = { x: CFG.VIEW_W / 2, colorIndex: 0, trail: [] };
    this.particles = [];
    this.floaters = [];
    this.toasts = [];
    this.stars = this._makeStars();
    this.meteors = [];
    this.meteorT = 3;
    this._last = 0;
    this._raf = 0;
  }

  _makeStars() {
    const rng = new RNG(7);
    const stars = [];
    for (let i = 0; i < CFG.STAR_COUNT; i++) {
      const layer = i % 3;
      stars.push({
        x: rng.range(0, CFG.VIEW_W),
        y: rng.range(0, CFG.VIEW_H),
        r: [0.7, 1.2, 1.9][layer],
        a: [0.5, 0.7, 1][layer],
        tw: rng.range(0.8, 2.4),
        phase: rng.range(0, Math.PI * 2),
        warm: rng.chance(0.25),
      });
    }
    return stars;
  }

  reset() {
    this.world.reset();
    this.score = 0;
    this.lives = CFG.LIVES;
    this.wave = 1;
    this.caught = 0;
    this.streak = 0;
    this.mult = 1;
    this.bestMult = 1;
    this.closeCatches = 0;
    this.perfectCatches = 0;
    this.graceT = 0;
    this.hitStop = 0;
    this.shakeT = 0;
    this.flash = 0;
    this.hintT = 5;
    this.lastDeathReason = '';
    this.prism = { x: CFG.VIEW_W / 2, colorIndex: 0, trail: [] };
    this.particles = [];
    this.floaters = [];
    this.toasts = [];
    this.world.wave = 1;
  }

  start() {
    this.reset();
    this.state = 'playing';
    this.sound.unlock();
    this.sound.startJingle();
    this.sound.startPad();
    this.sound.setWave(1);
  }

  gameOver(reason) {
    this.state = 'over';
    this.lastDeathReason = reason;
    if (this.score > this.best) {
      this.best = this.score;
      saveBest(this.best);
    }
    this.sound.gameOver();
    this.sound.stopPad();
  }

  loseLife(reason) {
    if (this.state !== 'playing' || this.graceT > 0) return;
    this.lives -= 1;
    this.streak = 0;
    this.mult = 1;
    this.graceT = CFG.GRACE_SEC;
    this.hitStop = CFG.HIT_STOP_FRAMES;
    this.shakeT = 0.35;
    this.flash = 1;
    this.addFloater(this.prism.x, CFG.PRISM_CY - 60, reason, '#ff8fa3', 30);
    this.burst(this.prism.x, CFG.PRISM_CY, '#ff4d6d', 22, 260);
    if (reason === 'MISSED') this.sound.missThud();
    else this.sound.wrongBuzz();
    if (this.lives <= 0) this.gameOver(reason === 'MISSED' ? 'MISSED!' : `${reason}!`);
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const v = this.rng.range(speed * 0.3, speed);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 60,
        life: this.rng.range(0.4, 0.9),
        maxLife: 0.9,
        color,
        size: this.rng.range(2, 5),
      });
    }
  }

  addFloater(x, y, text, color, size) {
    this.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1, size });
  }

  addToast(text, sub) {
    this.toasts.push({ text, sub: sub || '', y: 210, life: 2.2, maxLife: 2.2 });
  }

  cycleColor() {
    this.prism.colorIndex = (this.prism.colorIndex + 1) % CFG.COLORS.length;
    this.sound.cycleClick();
  }

  _resolveCatch(ev) {
    const s = ev.shard;
    const color = CFG.COLORS[this.prism.colorIndex];
    if (s.kind === 'gold') {
      this._scoreCatch(s, CFG.GOLD_POINTS, ev.dx, CFG.GOLD.main);
      this.sound.goldChime();
      this.burst(s.x, s.y, CFG.GOLD.main, 34, 420);
      this.flash = Math.max(this.flash, 0.4);
      return;
    }
    if (s.kind === 'void') {
      this.loseLife('VOID SHARD');
      return;
    }
    if (s.color === this.prism.colorIndex) {
      this._scoreCatch(s, CFG.MATCH_POINTS, ev.dx, color.main);
      this.sound.catchBlip(this.streak);
    } else {
      this.loseLife('WRONG COLOUR');
    }
  }

  _scoreCatch(s, base, dx, colorMain) {
    this.streak += 1;
    this.mult = Math.min(CFG.MULT_MAX, 1 + Math.floor(this.streak / CFG.MULT_STEP));
    if (this.mult > this.bestMult) {
      this.bestMult = this.mult;
      if (this.mult === 3) this.addToast('COMBO ×3!', 'the multiplier is climbing');
      if (this.mult === 5) this.addToast('COMBO ×5!', 'maximum multiplier!');
    }
    let points = base * this.mult;
    const close = s.y >= CFG.FLOOR_Y - CFG.CLOSE_PX;
    const perfect = Math.abs(dx) <= CFG.PERFECT_PX;
    if (close) {
      points += CFG.CLOSE_BONUS;
      this.closeCatches += 1;
    }
    if (perfect) {
      points += CFG.PERFECT_BONUS;
      this.perfectCatches += 1;
    }
    this.score += points;
    this.caught += 1;
    this.addFloater(s.x, s.y - 18, `+${points}`, '#ffffff', 24);
    if (perfect) this.addFloater(s.x, s.y - 48, 'PERFECT', '#ffd94a', 20);
    else if (close) this.addFloater(s.x, s.y - 48, 'CLOSE', '#ffb02e', 18);
    this.burst(s.x, s.y, colorMain, s.kind === 'gold' ? 26 : 14, 300);
    if (this.caught % CFG.WAVE_CATCHES === 0) {
      this.wave += 1;
      this.world.wave = this.wave;
      this.addToast(`WAVE ${this.wave} — faster!`, 'shards fall quicker now');
      this.sound.waveArpeggio();
      this.sound.setWave(this.wave);
      this.burst(CFG.VIEW_W / 2, 200, '#a86eff', 40, 380);
    }
  }

  _resolveFloor(ev) {
    const s = ev.shard;
    if (s.kind === 'normal' && s.color === this.prism.colorIndex) {
      this.loseLife('MISSED');
    }
    // Wrong-colour or void shards reaching the floor cost nothing.
  }

  _handleKeys(pressed) {
    if (pressed.has('KeyM')) {
      this.muted = this.sound.toggleMute();
    }
    if (this.state === 'title') {
      if (pressed.has('Enter') || pressed.has('NumpadEnter') || pressed.has('MouseClick')) {
        this.sound.unlock();
        this.start();
      }
      return;
    }
    if (this.state === 'over') {
      if (pressed.has('KeyR') || pressed.has('Enter') || pressed.has('MouseClick')) {
        this.start();
      }
      return;
    }
    if (this.state === 'paused') {
      if (pressed.has('KeyP') || pressed.has('Escape')) this.state = 'playing';
      return;
    }
    if (this.state !== 'playing') return;
    if (pressed.has('KeyP') || pressed.has('Escape')) {
      this.state = 'paused';
      return;
    }
    if (pressed.has('Space') || pressed.has('MouseClick')) this.cycleColor();
  }

  _movePrism(dt) {
    const p = this.prism;
    const left = this.input.held('ArrowLeft') || this.input.held('KeyA');
    const right = this.input.held('ArrowRight') || this.input.held('KeyD');
    if (left) p.x -= CFG.PRISM_SPEED * dt;
    if (right) p.x += CFG.PRISM_SPEED * dt;
    if (!left && !right && this.input.mouseX !== null) {
      const dx = this.input.mouseX - p.x;
      const step = 1500 * dt;
      p.x += Math.abs(dx) <= step ? dx : Math.sign(dx) * step;
    }
    const half = CFG.PRISM_W / 2;
    p.x = Math.max(half, Math.min(CFG.VIEW_W - half, p.x));
    p.trail.push({ x: p.x, a: 0.5 });
    if (p.trail.length > 10) p.trail.shift();
  }

  _updateFx(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.y -= 46 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    for (const t of this.toasts) t.life -= dt;
    this.toasts = this.toasts.filter((t) => t.life > 0);
    this.meteorT -= dt;
    if (this.meteorT <= 0) {
      this.meteors.push({
        x: this.rng.range(300, CFG.VIEW_W),
        y: this.rng.range(0, 220),
        vx: this.rng.range(380, 560),
        vy: this.rng.range(140, 220),
        life: 1,
      });
      this.meteorT = this.rng.range(3, 7);
    }
    for (const m of this.meteors) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt * 0.8;
    }
    this.meteors = this.meteors.filter((m) => m.life > 0 && m.x < CFG.VIEW_W + 120);
    if (this.graceT > 0) this.graceT -= dt;
    if (this.shakeT > 0) this.shakeT -= dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.4);
    if (this.hintT > 0) this.hintT -= dt;
  }

  frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this._last) / 1000 || 0));
    this._last = now;
    this.time += dt;
    if (this.input.anyInput) this.sound.unlock();

    const pressed = this.input.consumePressed();
    this._handleKeys(pressed);

    if (this.state === 'playing') {
      if (this.hitStop > 0) {
        this.hitStop -= 1;
      } else {
        this._movePrism(dt);
        const events = this.world.update(dt, this.prism.x, this.prism.colorIndex);
        for (const ev of events) {
          if (ev.type === 'catch') this._resolveCatch(ev);
          else this._resolveFloor(ev);
          if (this.state !== 'playing') break;
        }
      }
      this._updateFx(dt);
    } else if (this.state === 'title' || this.state === 'paused') {
      this._updateFx(dt);
    }

    drawAll(this.ctx, this);
    this._raf = requestAnimationFrame((t) => this.frame(t));
  }

  run() {
    // Staged screenshot scenes freeze the game in a built state.
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (shot) {
      const seed = Number(params.get('seed') || 7);
      buildShot(shot, this, seed);
      drawAll(this.ctx, this);
      return;
    }
    this._raf = requestAnimationFrame((t) => {
      this._last = t;
      this.frame(t);
    });
  }

  stop() {
    cancelAnimationFrame(this._raf);
    this.input.destroy();
  }
}

// Debug handle for play-testing (used by the automated tests only).
export function boot(canvas) {
  const game = new Game(canvas);
  window.__prism = {
    game,
    world: game.world,
    CFG,
    spawn(kind, color, x, y) {
      const s = game.world._make(kind, color, x, y, game.wave);
      s.vy = 0;
      game.world.shards.push(s);
      return s;
    },
    setShardSpeed(shard, vy) {
      shard.vy = vy;
    },
  };
  game.run();
  return game;
}
