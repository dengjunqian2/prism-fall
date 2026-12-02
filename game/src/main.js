// The game object: title, play, pause and game-over states, the loop,
// scoring, lives, combo, waves, grace period, hit-stop, particles,
// floating texts, toasts, the wave banner, starfield, meteors and nebulae.
import { CFG } from './config.js';
import { Input } from './input.js';
import { AudioBank } from './audio.js';
import { World } from './world.js';
import { mulberry32, range } from './random.js';
import { render } from './render.js';
import { buildShot } from './shots.js';

const BEST_KEY = 'prism-fall-best';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.audio = new AudioBank();
    this.rng = mulberry32((Date.now() ^ 0x9e3779b9) >>> 0);
    this.world = new World(this.rng);
    this.state = 'title';
    this.animTime = 0;
    this.score = 0;
    this.lives = CFG.lives;
    this.streak = 0;
    this.mult = 1;
    this.wave = 1;
    this.caught = 0;
    this.bestCombo = 1;
    this.closeCount = 0;
    this.perfectCount = 0;
    this.best = 0;
    try {
      this.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch (e) {
      this.best = 0;
    }
    this.prism = { x: CFG.viewW / 2, colour: 0, trail: [] };
    this.grace = 0;
    this.hitStop = 0;
    this.shakeT = 0;
    this.shakeMag = 0;
    this.particles = [];
    this.floats = [];
    this.toasts = [];
    this.banner = null;
    this.deathBanner = null;
    this.hintT = 0;
    this.muted = false;
    this.finalReason = '';
    this.finalStats = null;
    this.stars = this.makeStars();
    this.nebulae = [
      { x: 220, y: 150, r: 320, hue: '139, 92, 246', drift: 6, phase: 0 },
      { x: 1060, y: 640, r: 360, hue: '37, 99, 235', drift: -5, phase: 2.1 },
      { x: 980, y: 130, r: 240, hue: '255, 63, 216', drift: 4, phase: 4.0 },
    ];
    this.meteors = [];
    this.meteorTimer = range(this.rng, 2, 4);
    this.showerTimer = CFG.showerEvery;
    this.shotName = null;
  }

  makeStars() {
    const rng = mulberry32(7);
    const stars = [];
    for (let i = 0; i < CFG.starCount; i++) {
      const layer = i % 3;
      stars.push({
        x: rng() * CFG.viewW,
        y: rng() * CFG.viewH,
        r: 0.6 + layer * 0.45 + rng() * 0.5,
        phase: rng() * Math.PI * 2,
        speed: 0.6 + rng() * 1.8,
        drift: 2 + layer * 3,
        layer,
      });
    }
    return stars;
  }

  reset() {
    this.score = 0;
    this.lives = CFG.lives;
    this.streak = 0;
    this.mult = 1;
    this.wave = 1;
    this.caught = 0;
    this.bestCombo = 1;
    this.closeCount = 0;
    this.perfectCount = 0;
    this.prism = { x: CFG.viewW / 2, colour: 0, trail: [] };
    this.world = new World(this.rng);
    this.grace = 0;
    this.hitStop = 0;
    this.shakeT = 0;
    this.particles = [];
    this.floats = [];
    this.toasts = [];
    this.banner = null;
    this.deathBanner = null;
    this.hintT = 6;
    this.finalReason = '';
    this.finalStats = null;
    this.meteors = [];
    this.meteorTimer = range(this.rng, 2, 4);
    this.showerTimer = CFG.showerEvery;
  }

  start() {
    this.reset();
    this.state = 'play';
    this.audio.ensure();
    this.audio.startJingle();
    this.audio.startPad();
    this.audio.setWave(1);
  }

  colourName() {
    return CFG.colours[this.prism.colour];
  }

  cycleColour() {
    this.prism.colour = (this.prism.colour + 1) % CFG.colours.length;
    this.audio.ensure();
    this.audio.click();
  }

  burst(x, y, colour, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.65);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        colour,
        size: 2 + Math.random() * 3.5,
      });
    }
  }

  addFloat(x, y, text, colour, big = false) {
    this.floats.push({ x, y, text, colour, big, life: 0, maxLife: big ? 1.3 : 0.9, pop: 1.45 });
  }

  toast(text) {
    this.toasts.push({ text, life: 0, maxLife: 1.6 });
  }

  showBanner(text, sub) {
    this.banner = { text, sub, life: 0, maxLife: 1.4 };
  }

  loseLife(reason, sound) {
    if (this.grace > 0 || this.state !== 'play') return;
    this.lives -= 1;
    this.streak = 0;
    this.mult = 1;
    this.grace = CFG.graceAfterHit;
    this.hitStop = CFG.hitStop;
    this.shakeT = 0.32;
    this.shakeMag = reason === 'VOID SHARD!' ? 9 : 6;
    this.deathBanner = { text: reason, life: 0, maxLife: 1.3 };
    this.finalReason = reason;
    if (sound === 'wrong') this.audio.wrong();
    else this.audio.miss();
    if (this.lives <= 0) this.gameOver();
  }

  gameOver() {
    this.state = 'over';
    this.finalStats = {
      wave: this.wave,
      caught: this.caught,
      bestCombo: this.bestCombo,
      close: this.closeCount,
    };
    if (this.score > this.best) {
      this.best = this.score;
      try {
        localStorage.setItem(BEST_KEY, String(this.best));
      } catch (e) {
        // Storage unavailable; the best score just lives for this session.
      }
    }
    this.audio.gameOver();
  }

  onCatch(shard) {
    const mult = this.mult;
    let pts = 0;
    let text = '';
    let colour = CFG.colourHex[shard.kind] || CFG.goldHex;
    if (shard.kind === 'gold') {
      pts = CFG.scoreGold * mult;
      text = `+${pts}`;
      colour = CFG.goldHex;
      this.burst(shard.x, shard.y, CFG.goldHex, 26, 320);
      this.burst(shard.x, shard.y, '#ffffff', 10, 220);
      this.addFloat(shard.x, shard.y - 20, 'GOLD!', CFG.goldHex, true);
      this.audio.gold();
    } else {
      pts = CFG.scoreMatch * mult;
      text = `+${pts}`;
      this.burst(shard.x, shard.y, colour, 12, 200);
      this.audio.blip(this.streak);
    }
    // Close catch: within 34 px above the floor line.
    if (shard.y >= CFG.floorY - CFG.closeDist) {
      pts += CFG.closeBonus;
      this.closeCount += 1;
      text += ' CLOSE';
    }
    // Perfect catch: dead centre on the prism.
    if (Math.abs(shard.x - this.prism.x) <= CFG.perfectDx) {
      pts += CFG.perfectBonus;
      this.perfectCount += 1;
      this.addFloat(shard.x, shard.y - 44, 'PERFECT', '#ffffff', true);
    }
    this.score += pts;
    this.addFloat(shard.x, shard.y - 20, text, colour);
    this.streak += 1;
    const newMult = Math.min(1 + Math.floor(this.streak / CFG.comboStep), CFG.comboMax);
    if (newMult > this.mult) {
      this.mult = newMult;
      this.bestCombo = Math.max(this.bestCombo, newMult);
      if (newMult === 3) this.toast('COMBO ×3!');
      if (newMult === 5) this.toast('COMBO ×5!');
    }
    this.caught += 1;
    if (this.caught % CFG.waveCatches === 0) {
      this.wave += 1;
      this.showBanner(`WAVE ${this.wave}`, 'faster!');
      this.toast(`WAVE ${this.wave} — faster!`);
      this.audio.waveUp();
      this.audio.setWave(this.wave);
      this.burst(this.prism.x, 200, CFG.colourHex[this.colourName()], 18, 260);
    }
  }

  update(dt) {
    this.animTime += dt;
    // Star twinkle and meteors drift even on the title screen.
    for (const s of this.stars) s.x -= s.drift * dt * 0.2;
    for (const s of this.stars) if (s.x < -2) s.x = CFG.viewW + 2;
    this.updateMeteors(dt);
    this.updateFx(dt);

    if (this.state === 'title') {
      if (this.input.wasPressed('Enter') || this.input.wasClicked()) this.start();
      this.input.endFrame();
      return;
    }
    if (this.state === 'over') {
      if (this.input.wasPressed('KeyR') || this.input.wasPressed('Enter') || this.input.wasClicked()) {
        this.start();
      }
      this.input.endFrame();
      return;
    }
    if (this.state === 'pause') {
      if (this.input.wasPressed('KeyP') || this.input.wasPressed('Enter')) this.state = 'play';
      this.input.endFrame();
      return;
    }
    if (this.state !== 'play') {
      this.input.endFrame();
      return;
    }

    if (this.input.wasPressed('KeyM')) {
      this.muted = !this.muted;
      this.audio.setMuted(this.muted);
    }
    if (this.input.wasPressed('KeyP')) {
      this.state = 'pause';
      this.input.endFrame();
      return;
    }
    if (this.input.anyGesture) this.audio.ensure();

    if (this.hitStop > 0) {
      this.hitStop -= dt;
      this.input.endFrame();
      return;
    }
    if (this.grace > 0) this.grace -= dt;
    if (this.hintT > 0) this.hintT -= dt;

    // Move the prism.
    const inp = this.input;
    let dir = 0;
    if (inp.isDown('ArrowLeft') || inp.isDown('KeyA')) dir -= 1;
    if (inp.isDown('ArrowRight') || inp.isDown('KeyD')) dir += 1;
    if (dir !== 0) {
      this.prism.x += dir * CFG.prismSpeed * dt;
    } else if (inp.mouseActive) {
      const dx = inp.mouseX - this.prism.x;
      const step = CFG.mouseSpeed * dt;
      this.prism.x += Math.abs(dx) < step ? dx : Math.sign(dx) * step;
    }
    this.prism.x = Math.max(CFG.prismW / 2, Math.min(CFG.viewW - CFG.prismW / 2, this.prism.x));
    this.prism.trail.push({ x: this.prism.x, y: CFG.prismY });
    if (this.prism.trail.length > 12) this.prism.trail.shift();

    if (inp.wasPressed('Space') || inp.wasClicked()) this.cycleColour();

    this.world.update(dt, this.wave);

    // Catches.
    let shard = this.world.testCatch(this.prism.x);
    while (shard) {
      if (shard.kind === 'gold' || shard.kind === this.colourName()) {
        this.onCatch(shard);
      } else if (this.grace <= 0) {
        this.loseLife(shard.kind === 'void' ? 'VOID SHARD!' : 'WRONG COLOUR', 'wrong');
      }
      if (this.state !== 'play') break;
      shard = this.world.testCatch(this.prism.x);
    }

    // Shards that reached the floor.
    if (this.state === 'play') {
      for (const floored of this.world.collectFloored()) {
        if (floored.kind === this.colourName() && this.grace <= 0) {
          this.loseLife('MISSED', 'miss');
          if (this.state !== 'play') break;
        }
      }
    }
    this.input.endFrame();
  }

  updateMeteors(dt) {
    this.meteorTimer -= dt;
    if (this.meteorTimer <= 0) {
      this.spawnMeteor();
      this.meteorTimer = range(this.rng, CFG.meteorEveryMin, CFG.meteorEveryMax);
    }
    this.showerTimer -= dt;
    if (this.showerTimer <= 0) {
      for (let i = 0; i < 3; i++) this.spawnMeteor(true);
      this.showerTimer = CFG.showerEvery;
    }
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt;
      if (m.life <= 0 || m.x < -80 || m.y > CFG.viewH + 80) this.meteors.splice(i, 1);
    }
  }

  spawnMeteor(shower = false) {
    const x = range(this.rng, CFG.viewW * 0.15, CFG.viewW * 0.95);
    const speed = range(this.rng, 420, 620);
    this.meteors.push({
      x,
      y: -10,
      vx: -speed * 0.45,
      vy: speed,
      life: range(this.rng, 1.1, 1.6),
      maxLife: 1.6,
      shower,
    });
  }

  updateFx(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.y -= 46 * dt;
      f.life += dt;
      f.pop = Math.max(1, f.pop - dt * 1.6);
      if (f.life >= f.maxLife) this.floats.splice(i, 1);
    }
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      const t = this.toasts[i];
      t.life += dt;
      if (t.life >= t.maxLife) this.toasts.splice(i, 1);
    }
    if (this.banner) {
      this.banner.life += dt;
      if (this.banner.life >= this.banner.maxLife) this.banner = null;
    }
    if (this.deathBanner) {
      this.deathBanner.life += dt;
      if (this.deathBanner.life >= this.deathBanner.maxLife) this.deathBanner = null;
    }
    if (this.shakeT > 0) this.shakeT -= dt;
  }
}

// Boot: create the game, run the loop, handle staged screenshots.
export function boot() {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  window.__game = game;

  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 7);
  if (shot) {
    game.shotName = shot;
    buildShot(game, shot, seed);
    game.state = 'shot';
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (game.state !== 'shot') game.update(dt);
    else game.animTime += dt;
    const ctx = game.ctx;
    ctx.save();
    if (game.shakeT > 0) {
      const m = game.shakeMag * (game.shakeT / 0.32);
      ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
    }
    render(ctx, game);
    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return game;
}

boot();
