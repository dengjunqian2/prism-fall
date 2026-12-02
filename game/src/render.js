// Drawing only: the world's state, the current screen and the frame's
// effects in, pixels out. The 1280x800 playfield is scaled to fit the
// window and centred, the margin filled with the backdrop colour.
import { COLOURS, FIELD, FONT, GOLD, LIVES, PALETTE, PRISM, SCORING, VOID } from './config.js';
import { KIND_GOLD, KIND_VOID } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const COLOUR_HEX = COLOURS.map((c) => c.main);
const COLOUR_GLOW = COLOURS.map((c) => c.glow);

function cachedFont(weight, size) {
  return `${weight} ${size}px ${FONT}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Map a client x (CSS pixels) into playfield space. */
  function toFieldX(clientX) {
    const ratio = window.devicePixelRatio || 1;
    return (clientX * ratio - view.x) / view.scale;
  }

  function text(value, x, y, font, color, align) {
    context.font = font;
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawBackground(frame) {
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // Two soft nebula blobs: violet upper left, blue lower right, low opacity.
    let neb = context.createRadialGradient(300, 190, 20, 300, 190, 420);
    neb.addColorStop(0, 'rgba(124, 58, 237, 0.20)');
    neb.addColorStop(1, 'rgba(124, 58, 237, 0)');
    context.fillStyle = neb;
    context.fillRect(0, 0, 720, 610);
    neb = context.createRadialGradient(1010, 480, 20, 1010, 480, 460);
    neb.addColorStop(0, 'rgba(37, 99, 235, 0.18)');
    neb.addColorStop(1, 'rgba(37, 99, 235, 0)');
    context.fillStyle = neb;
    context.fillRect(550, 20, 730, 780);

    // Twinkling stars in three parallax layers.
    for (const star of frame.stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(frame.time * star.speed + star.phase));
      const drift = (frame.time * (star.layer + 1) * 1.2) % FIELD.width;
      const x = (star.x + drift) % FIELD.width;
      context.globalAlpha = twinkle * (0.35 + star.layer * 0.25);
      context.fillStyle = '#e6e2ff';
      context.beginPath();
      context.arc(x, star.y, star.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;

    // Shooting stars.
    for (const s of frame.shootingStars) {
      const alpha = Math.min(1, s.life * 2);
      const gradLine = context.createLinearGradient(s.x, s.y, s.x - 70, s.y - 22);
      gradLine.addColorStop(0, `rgba(255,255,255,${0.85 * alpha})`);
      gradLine.addColorStop(1, 'rgba(255,255,255,0)');
      context.strokeStyle = gradLine;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(s.x, s.y);
      context.lineTo(s.x - 70, s.y - 22);
      context.stroke();
    }

    // The floor line: a faint violet gradient line across the screen.
    const floorGrad = context.createLinearGradient(0, 0, FIELD.width, 0);
    floorGrad.addColorStop(0, 'rgba(167, 139, 250, 0)');
    floorGrad.addColorStop(0.5, 'rgba(167, 139, 250, 0.55)');
    floorGrad.addColorStop(1, 'rgba(167, 139, 250, 0)');
    context.strokeStyle = floorGrad;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, FIELD.floorY);
    context.lineTo(FIELD.width, FIELD.floorY);
    context.stroke();
  }

  function drawShard(shard, time) {
    const size = 13;
    const pulse = 1 + 0.06 * Math.sin(time * 3 + shard.rot * 2);
    // Gold shards are bigger and brighter than amber ones, so the risk
    // reward reads at a glance.
    const goldScale = shard.kind === KIND_GOLD ? 1.35 : 1;
    context.save();
    context.translate(shard.x, shard.y);
    context.rotate(shard.rot);
    context.scale(pulse * goldScale, pulse * goldScale);
    if (shard.kind === KIND_GOLD) {
      context.shadowColor = GOLD.main;
      context.shadowBlur = 26;
      context.fillStyle = GOLD.main;
    } else if (shard.kind === KIND_VOID) {
      context.shadowColor = VOID.glow;
      context.shadowBlur = 18;
      context.fillStyle = VOID.main;
    } else {
      context.shadowColor = COLOUR_GLOW[shard.colourIndex];
      context.shadowBlur = 14;
      context.fillStyle = COLOUR_HEX[shard.colourIndex];
    }
    context.beginPath();
    context.moveTo(0, -size);
    context.lineTo(size * 0.72, 0);
    context.lineTo(0, size);
    context.lineTo(-size * 0.72, 0);
    context.closePath();
    context.fill();
    context.shadowBlur = 0;
    if (shard.kind === KIND_VOID) {
      context.strokeStyle = VOID.outline;
      context.lineWidth = 2;
      context.stroke();
      context.fillStyle = 'rgba(124, 58, 237, 0.5)';
    } else if (shard.kind === KIND_GOLD) {
      context.fillStyle = GOLD.core;
    } else {
      context.fillStyle = 'rgba(255,255,255,0.92)';
    }
    context.beginPath();
    context.moveTo(0, -size * 0.45);
    context.lineTo(size * 0.32, 0);
    context.lineTo(0, size * 0.45);
    context.lineTo(-size * 0.32, 0);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawTrail(frame) {
    const state = frame.state;
    const colour = COLOUR_HEX[state.player.colourIndex];
    for (const t of frame.trail) {
      const alpha = Math.max(0, t.life / 0.35) * 0.22;
      context.globalAlpha = alpha;
      context.fillStyle = colour;
      context.beginPath();
      context.moveTo(t.x, PRISM.centreY - PRISM.height / 2);
      context.lineTo(t.x - PRISM.width / 2, PRISM.centreY + PRISM.height / 2);
      context.lineTo(t.x + PRISM.width / 2, PRISM.centreY + PRISM.height / 2);
      context.closePath();
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawPrism(frame) {
    const state = frame.state;
    const cx = state.player.x + PRISM.width / 2;
    const cy = PRISM.centreY;
    const colour = COLOUR_HEX[state.player.colourIndex];
    const glow = COLOUR_GLOW[state.player.colourIndex];
    drawTrail(frame);
    context.save();
    context.shadowColor = glow;
    context.shadowBlur = 26;
    context.fillStyle = colour;
    context.beginPath();
    context.moveTo(cx, cy - PRISM.height / 2);
    context.lineTo(cx - PRISM.width / 2, cy + PRISM.height / 2);
    context.lineTo(cx + PRISM.width / 2, cy + PRISM.height / 2);
    context.closePath();
    context.fill();
    context.shadowBlur = 0;
    // White core.
    context.fillStyle = 'rgba(255,255,255,0.92)';
    context.beginPath();
    context.moveTo(cx, cy - PRISM.height / 2 + 9);
    context.lineTo(cx - PRISM.width / 4, cy + PRISM.height / 2 - 4);
    context.lineTo(cx + PRISM.width / 4, cy + PRISM.height / 2 - 4);
    context.closePath();
    context.fill();
    context.restore();
    // Colour pips beneath the prism, showing the cycle order; the current colour is lit.
    const pipY = cy + PRISM.height / 2 + 12;
    for (let i = 0; i < COLOURS.length; i += 1) {
      const px = cx + (i - 1.5) * 17;
      context.globalAlpha = i === state.player.colourIndex ? 1 : 0.35;
      context.fillStyle = COLOUR_HEX[i];
      context.beginPath();
      context.arc(px, pipY, i === state.player.colourIndex ? 6 : 4.5, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawHeart(x, y, size, filled) {
    context.save();
    context.translate(x, y);
    context.scale(size / 20, size / 20);
    context.beginPath();
    context.moveTo(10, 17);
    context.bezierCurveTo(2, 10, 0, 6, 2, 3);
    context.bezierCurveTo(4, 0.5, 8, 1, 10, 4);
    context.bezierCurveTo(12, 1, 16, 0.5, 18, 3);
    context.bezierCurveTo(20, 6, 18, 10, 10, 17);
    context.closePath();
    if (filled) {
      context.fillStyle = '#fb7185';
      context.shadowColor = '#fb7185';
      context.shadowBlur = 8;
      context.fill();
    } else {
      context.fillStyle = 'rgba(168, 159, 199, 0.25)';
      context.fill();
    }
    context.restore();
  }

  function drawHud(frame) {
    const state = frame.state;
    // Lives, top-left, as hearts.
    for (let i = 0; i < LIVES; i += 1) {
      drawHeart(34 + i * 30, 30, 20, i < state.lives);
    }
    text('LIVES', 24, 68, cachedFont(600, 15), PALETTE.muted, 'left');
    // Score, big across the top centre.
    context.shadowColor = 'rgba(255,255,255,0.35)';
    context.shadowBlur = 12;
    text(String(state.score), FIELD.width / 2, 62, cachedFont(800, 56), PALETTE.text, 'center');
    context.shadowBlur = 0;
    text('SCORE', FIELD.width / 2, 84, cachedFont(600, 15), PALETTE.muted, 'center');
    // Combo multiplier, once above x1, with a progress bar to the next step.
    if (state.multiplier > 1) {
      const label = `COMBO ×${state.multiplier}`;
      text(label, FIELD.width / 2, 116, cachedFont(800, 26), PALETTE.gold, 'center');
      const progress = (state.streak % SCORING.streakPerStep) / SCORING.streakPerStep;
      const barW = 92;
      const barX = FIELD.width / 2 - barW / 2;
      context.fillStyle = 'rgba(168, 159, 199, 0.35)';
      context.fillRect(barX, 124, barW, 5);
      context.fillStyle = PALETTE.gold;
      context.fillRect(barX, 124, barW * progress, 5);
    }
    // Wave and caught count, top-right.
    text(`WAVE ${state.wave}`, FIELD.width - 24, 56, cachedFont(800, 34), PALETTE.text, 'right');
    text(`${state.caught} CAUGHT`, FIELD.width - 24, 80, cachedFont(600, 15), PALETTE.muted, 'right');
    // Mute state, bottom-right.
    text(frame.muted ? 'M — muted' : 'M — mute', FIELD.width - 20, FIELD.height - 16, cachedFont(500, 15), PALETTE.muted, 'right');
  }

  function drawParticles(frame) {
    for (const p of frame.particles) {
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      context.fillStyle = p.colour;
      context.beginPath();
      context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawFloats(frame) {
    for (const f of frame.floats) {
      context.globalAlpha = Math.min(1, f.life);
      text(f.text, f.x, f.y, cachedFont(800, f.big ? 30 : 22), f.colour, 'center');
    }
    context.globalAlpha = 1;
  }

  function drawToasts(frame) {
    let y = 168;
    for (const t of frame.toasts) {
      context.globalAlpha = Math.min(1, t.life);
      context.shadowColor = 'rgba(0,0,0,0.5)';
      context.shadowBlur = 8;
      text(t.text, FIELD.width / 2, y, cachedFont(800, 32), t.colour, 'center');
      context.shadowBlur = 0;
      y += 42;
    }
    context.globalAlpha = 1;
  }

  function drawHint(frame) {
    if (!frame.hint) return;
    context.globalAlpha = Math.min(1, frame.hintTimerAlpha ?? 1);
    text('Catch the colour you are — SPACE or CLICK to change colour', FIELD.width / 2, 130, cachedFont(600, 20), '#d9d2f5', 'center');
    context.globalAlpha = 1;
  }

  function drawPanel(x, y, width, height) {
    context.fillStyle = PALETTE.panel;
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.beginPath();
    context.roundRect(x, y, width, height, 18);
    context.fill();
    context.stroke();
  }

  function drawTitle(frame) {
    const state = frame.state;
    const panelW = 780;
    const panelH = 460;
    const px = (FIELD.width - panelW) / 2;
    const py = (FIELD.height - panelH) / 2 - 20;
    drawPanel(px, py, panelW, panelH);
    // The name in a three-colour gradient.
    const grad = context.createLinearGradient(px + 90, 0, px + panelW - 90, 0);
    grad.addColorStop(0, '#22d3ee');
    grad.addColorStop(0.5, '#f472b6');
    grad.addColorStop(1, '#fbbf24');
    context.font = cachedFont(800, 84);
    context.fillStyle = grad;
    context.textAlign = 'center';
    context.textBaseline = 'alphabetic';
    context.shadowColor = 'rgba(244, 114, 182, 0.45)';
    context.shadowBlur = 24;
    context.fillText('PRISM FALL', FIELD.width / 2, py + 108);
    context.shadowBlur = 0;
    text('Catch the colour you are — dodge the rest.', FIELD.width / 2, py + 158, cachedFont(600, 24), PALETTE.text, 'center');
    text('← → or A D to move · mouse steers · SPACE or CLICK changes colour', FIELD.width / 2, py + 208, cachedFont(500, 19), PALETTE.muted, 'center');
    text('P pauses · M mutes', FIELD.width / 2, py + 238, cachedFont(500, 19), PALETTE.muted, 'center');
    text('Gold shards are worth 50, any colour — but they fall fast.', FIELD.width / 2, py + 288, cachedFont(600, 19), GOLD.main, 'center');
    text('Void shards must always be dodged.', FIELD.width / 2, py + 318, cachedFont(600, 19), '#c4b5fd', 'center');
    if (frame.best > 0) {
      text(`BEST ${frame.best}`, FIELD.width / 2, py + 366, cachedFont(800, 22), PALETTE.gold, 'center');
    }
    const pulse = 0.6 + 0.4 * Math.abs(Math.sin(frame.time * 2.4));
    context.globalAlpha = pulse;
    text('ENTER or CLICK to start', FIELD.width / 2, py + 420, cachedFont(800, 26), PALETTE.text, 'center');
    context.globalAlpha = 1;
  }

  function drawPaused() {
    const panelW = 420;
    const panelH = 200;
    drawPanel((FIELD.width - panelW) / 2, (FIELD.height - panelH) / 2, panelW, panelH);
    text('PAUSED', FIELD.width / 2, FIELD.height / 2 - 8, cachedFont(800, 52), PALETTE.text, 'center');
    text('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 44, cachedFont(500, 20), PALETTE.muted, 'center');
  }

  function drawOver(frame) {
    const state = frame.state;
    context.fillStyle = 'rgba(8, 4, 20, 0.62)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.shadowColor = 'rgba(251, 113, 133, 0.55)';
    context.shadowBlur = 30;
    text('GAME OVER', FIELD.width / 2, 268, cachedFont(800, 88), '#fb7185', 'center');
    context.shadowBlur = 0;
    text('FINAL SCORE', FIELD.width / 2, 332, cachedFont(600, 22), PALETTE.muted, 'center');
    text(String(state.score), FIELD.width / 2, 420, cachedFont(800, 84), PALETTE.text, 'center');
    const stats = `WAVE ${state.wave} · ${state.caught} SHARDS CAUGHT · BEST COMBO ×${state.bestMultiplier} · ${state.closeCatches} CLOSE`;
    text(stats, FIELD.width / 2, 480, cachedFont(600, 22), PALETTE.text, 'center');
    text(`BEST ${frame.best}`, FIELD.width / 2, 522, cachedFont(800, 24), PALETTE.gold, 'center');
    if (state.deathReason) {
      text(`${state.deathReason}!`, FIELD.width / 2, 578, cachedFont(800, 28), '#fb7185', 'center');
    }
    text('Press R to play again — instant restart', FIELD.width / 2, 640, cachedFont(600, 24), PALETTE.muted, 'center');
  }

  /** Paint one frame. */
  function draw(frame) {
    const state = frame.state;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeAmp = (frame.shake ?? 0) * 9;
    const shX = shakeAmp === 0 ? 0 : Math.sin(frame.time * 91) * shakeAmp;
    const shY = shakeAmp === 0 ? 0 : Math.cos(frame.time * 113) * shakeAmp;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shX * view.scale, view.y + shY * view.scale);
    drawBackground(frame);
    for (const shard of state.shards) {
      if (shard.active) drawShard(shard, frame.time);
    }
    drawPrism(frame);
    drawParticles(frame);
    drawFloats(frame);
    drawToasts(frame);
    if (frame.screen === SCREEN_TITLE) {
      drawTitle(frame);
    } else {
      drawHud(frame);
      if (frame.screen === SCREEN_PLAY) drawHint(frame);
      if (frame.screen === SCREEN_PAUSED) drawPaused();
      else if (frame.screen === SCREEN_OVER) drawOver(frame);
    }
    // Red flash after a life is lost.
    if (frame.flash > 0) {
      context.fillStyle = `rgba(251, 113, 133, ${frame.flash * 0.22})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toFieldX };
}
