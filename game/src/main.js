// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=cover|combo|danger|over (with
// &seed=7) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot. ?debug=1 exposes
// window.__prism, a handle the play-tests drive.
import { BEST_KEY, FIELD, LIVES, PRISM, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, KIND_GOLD, KIND_NORMAL, KIND_VOID, REASON_MISSED, REASON_VOID } from './world.js';
import {
  ACTION_CONFIRM, ACTION_CYCLE, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** Seconds the hint line shows at the start of a run. */
const HINT_SECONDS = 5;
/** Frozen frames after a life is lost, in seconds. */
const HIT_STOP = 0.12;
/** How long the red flash and the screen shake last after a life is lost. */
const FLASH_SECONDS = 0.35;
const SHAKE_SECONDS = 0.3;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const debug = params.get('debug') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(scene.frame);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let time = 0;
  let hitStop = 0;
  let flash = 0;
  let shake = 0;
  let hintTimer = 0;
  let runTime = 0;

  // Effects state, handed to the renderer each frame.
  const fx = {
    particles: [],
    floats: [],
    toasts: [],
    stars: [],
    shootingStars: [],
    trail: [],
    shootTimer: 4,
  };

  // The starfield: about 130 stars in three parallax layers, twinkling.
  const starRandom = createRandom(20261202);
  for (let i = 0; i < 130; i += 1) {
    fx.stars.push({
      x: starRandom() * FIELD.width,
      y: starRandom() * FIELD.height,
      layer: Math.floor(starRandom() * 3),
      size: 0.6 + starRandom() * 1.6,
      phase: starRandom() * Math.PI * 2,
      speed: 0.5 + starRandom() * 1.5,
    });
  }

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function burst(x, y, colour, count, speed, big = false) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.85) * (big ? 1.5 : 1);
      fx.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 40,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        colour,
        size: (big ? 5 : 3.5) + Math.random() * 2.5,
      });
    }
  }

  function floatText(x, y, text, colour, big = false) {
    fx.floats.push({ x, y, text, colour, life: 1.1, big });
  }

  function toast(text, colour) {
    fx.toasts.push({ text, colour: colour ?? '#f4f1ff', life: 1.8 });
  }

  function handleEvents(events) {
    for (const event of events) {
      if (event.type === 'catch') {
        const colour = event.kind === KIND_GOLD
          ? '#ffd700'
          : event.kind === KIND_VOID ? '#a78bfa' : null;
        const shardColour = colour ?? ['#22d3ee', '#f472b6', '#fbbf24', '#a3e635'][event.colourIndex];
        burst(event.x, event.y, shardColour, event.kind === KIND_GOLD ? 26 : 12, 190, event.kind === KIND_GOLD);
        if (event.kind === KIND_GOLD) {
          audio.gold();
          floatText(event.x, event.y - 18, `+${event.points}`, '#ffd700', true);
        } else {
          audio.catch(world.state.streak);
          floatText(event.x, event.y - 18, `+${event.points}`, shardColour);
        }
        if (event.close) floatText(event.x, event.y - 44, 'CLOSE', '#f4f1ff');
        if (event.perfect) floatText(event.x, event.y - 44, 'PERFECT', '#ffd700', true);
        if (event.kind === KIND_NORMAL && world.state.multiplier >= 3 && world.state.streak % 3 === 0) {
          if (world.state.multiplier === 3 || world.state.multiplier === 5) {
            toast(`COMBO ×${world.state.multiplier}!`, '#ffd700');
          }
        }
      } else if (event.type === 'life') {
        flash = FLASH_SECONDS;
        shake = SHAKE_SECONDS;
        hitStop = HIT_STOP;
        if (event.reason === REASON_MISSED) audio.miss();
        else audio.buzz();
        floatText(world.prismCentreX(), PRISM.centreY - 44, event.reason, '#fb7185', true);
        burst(world.prismCentreX(), PRISM.centreY, '#fb7185', 16, 220);
        announce(`${event.reason}. ${world.state.lives} ${world.state.lives === 1 ? 'life' : 'lives'} left.`);
      } else if (event.type === 'wave') {
        audio.wave();
        audio.setWave(event.wave);
        toast(`WAVE ${event.wave} — faster!`, '#f4f1ff');
        for (let i = 0; i < 14; i += 1) {
          burst(120 + Math.random() * (FIELD.width - 240), 120 + Math.random() * 200, '#a78bfa', 1, 120);
        }
        announce(`Wave ${event.wave}.`);
      } else if (event.type === 'over') {
        audio.over();
        screen = SCREEN_OVER;
        if (world.state.score > best) {
          best = world.state.score;
          saveBest(best);
        }
        announce(`Game over. Score ${world.state.score}. Best ${best}.`);
      }
    }
  }

  function startGame() {
    world.reset();
    fx.particles.length = 0;
    fx.floats.length = 0;
    fx.toasts.length = 0;
    fx.trail.length = 0;
    accumulator = 0;
    hitStop = 0;
    flash = 0;
    shake = 0;
    hintTimer = HINT_SECONDS;
    runTime = 0;
    screen = SCREEN_PLAY;
    audio.ensure();
    audio.start();
    audio.setWave(1);
    announce(`Playing. ${LIVES} lives. Catch the colour you are.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions === 0) return;
    audio.ensure();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_CYCLE) {
        world.cycleColour();
        audio.cycle();
      } else if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (screen === SCREEN_OVER) {
      if (actions & (ACTION_RESTART | ACTION_CONFIRM)) startGame();
    }
  }

  function stepWorld(dt) {
    if (screen === SCREEN_TITLE) {
      world.step(dt, 0, null, true);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const pointerClientX = input.pointer();
    const pointerX = pointerClientX === null ? null : renderer.toFieldX(pointerClientX);
    const events = world.step(dt, input.direction(), pointerX, false);
    handleEvents(events);
  }

  function updateFx(dt) {
    for (let i = fx.particles.length - 1; i >= 0; i -= 1) {
      const p = fx.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        fx.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }
    for (let i = fx.floats.length - 1; i >= 0; i -= 1) {
      const f = fx.floats[i];
      f.life -= dt;
      f.y -= 42 * dt;
      if (f.life <= 0) fx.floats.splice(i, 1);
    }
    for (let i = fx.toasts.length - 1; i >= 0; i -= 1) {
      const t = fx.toasts[i];
      t.life -= dt;
      if (t.life <= 0) fx.toasts.splice(i, 1);
    }
    // The prism's glowing trail: a fading record of where it has been.
    if (screen === SCREEN_PLAY) {
      fx.trail.push({ x: world.prismCentreX(), life: 0.35 });
      if (fx.trail.length > 14) fx.trail.shift();
    }
    for (let i = fx.trail.length - 1; i >= 0; i -= 1) {
      fx.trail[i].life -= dt;
      if (fx.trail[i].life <= 0) fx.trail.splice(i, 1);
    }
    // A few shooting stars drift across the background.
    fx.shootTimer -= dt;
    if (fx.shootTimer <= 0) {
      fx.shootingStars.push({
        x: 200 + Math.random() * 800, y: 40 + Math.random() * 160,
        vx: 420 + Math.random() * 200, vy: 130 + Math.random() * 60, life: 0.9,
      });
      fx.shootTimer = 5 + Math.random() * 6;
    }
    for (let i = fx.shootingStars.length - 1; i >= 0; i -= 1) {
      const s = fx.shootingStars[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life <= 0) fx.shootingStars.splice(i, 1);
    }
    if (flash > 0) flash = Math.max(0, flash - dt);
    if (shake > 0) shake = Math.max(0, shake - dt);
    if (hintTimer > 0) hintTimer = Math.max(0, hintTimer - dt);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += dt;
    handleActions();
    if (hitStop > 0) {
      hitStop = Math.max(0, hitStop - dt);
    } else if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        stepWorld(STEP);
        accumulator -= STEP;
        if (screen === SCREEN_PLAY) runTime += STEP;
      }
    } else {
      accumulator = 0;
    }
    updateFx(dt);
    renderer.draw({
      state: world.state,
      screen,
      best,
      time,
      muted: audio.muted,
      shake: shake > 0 ? shake / SHAKE_SECONDS : 0,
      flash: flash > 0 ? flash / FLASH_SECONDS : 0,
      hint: hintTimer > 0 && screen === SCREEN_PLAY,
      runTime,
      particles: fx.particles,
      floats: fx.floats,
      toasts: fx.toasts,
      stars: fx.stars,
      shootingStars: fx.shootingStars,
      trail: fx.trail,
    });
  }

  // Leaving the tab pauses a running game rather than letting shards fall unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  if (debug) {
    window.__prism = {
      state: world.state,
      screen: () => screen,
      best: () => best,
      muted: () => audio.muted,
      spawn: (kind, colourIndex, x, y, speed) => world.addShard(kind, colourIndex, x, y, speed),
      setColour: (index) => { world.state.player.colourIndex = index; },
      setLives: (n) => { world.state.lives = n; },
      start: () => startGame(),
    };
  }

  announce('Prism Fall. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
