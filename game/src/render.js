// All drawing: background, shards of each kind, the prism, particles,
// floating texts, toasts, the hint line, the HUD, and the title, pause and
// game-over screens. Pure canvas 2D, no assets.
import { CFG } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, x, y, s, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 16, s / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function diamond(ctx, x, y, r, rot) {
  ctx.beginPath();
  ctx.moveTo(x + r * Math.cos(rot), y + r * Math.sin(rot));
  for (let i = 1; i < 4; i++) {
    const a = rot + (i * Math.PI) / 2;
    ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
  }
  ctx.closePath();
}

// ---------------------------------------------------------------- background

export function drawBackground(ctx, g) {
  const { W, H } = { W: CFG.VIEW_W, H: CFG.VIEW_H };
  // Deep indigo sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#12082e');
  sky.addColorStop(0.45, '#1b0f45');
  sky.addColorStop(0.8, '#241159');
  sky.addColorStop(1, '#160a33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Slow aurora bands drifting across the sky.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const drift = g.time * 12;
  for (let i = 0; i < 3; i++) {
    const y = 120 + i * 190;
    const grad = ctx.createLinearGradient(0, y - 90, 0, y + 90);
    const hue = i === 0 ? '168,110,255' : i === 1 ? '37,213,242' : '255,63,212';
    grad.addColorStop(0, `rgba(${hue},0)`);
    grad.addColorStop(0.5, `rgba(${hue},0.10)`);
    grad.addColorStop(1, `rgba(${hue},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, y - 60);
    for (let x = 0; x <= W; x += 80) {
      ctx.lineTo(x, y - 60 + Math.sin((x + drift * (i + 1)) / 260 + i * 2) * 34);
    }
    for (let x = W; x >= 0; x -= 80) {
      ctx.lineTo(x, y + 60 + Math.sin((x + drift * (i + 1)) / 260 + i * 2) * 34);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Two soft nebula blobs.
  nebula(ctx, 210, 150, 260, '138,92,246', 0.16);
  nebula(ctx, 1060, 620, 300, '59,130,246', 0.13);
  nebula(ctx, 980, 120, 180, '236,72,153', 0.08);

  // Twinkling stars in three parallax layers.
  for (const s of g.stars) {
    const tw = 0.45 + 0.55 * Math.sin(g.time * s.tw + s.phase);
    ctx.globalAlpha = tw * s.a;
    ctx.fillStyle = s.warm ? '#ffe9c4' : '#dbeafe';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Shooting stars.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const m of g.meteors) {
    const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 0.09, m.y - m.vy * 0.09);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(m.x - m.vx * 0.09, m.y - m.vy * 0.09);
    ctx.stroke();
  }
  ctx.restore();

  // Floor line: a faint violet gradient ribbon.
  const fg = ctx.createLinearGradient(0, 0, W, 0);
  fg.addColorStop(0, 'rgba(168,110,255,0)');
  fg.addColorStop(0.5, 'rgba(168,110,255,0.55)');
  fg.addColorStop(1, 'rgba(168,110,255,0)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, CFG.FLOOR_Y, W, 2);
  ctx.fillStyle = 'rgba(168,110,255,0.10)';
  ctx.fillRect(0, CFG.FLOOR_Y + 2, W, 26);

  // Danger vignette on the last life: a slow red pulse at the edges.
  if (g.lives === 1 && (g.state === 'playing' || g.state === 'shot')) {
    const pulse = 0.10 + 0.06 * Math.sin(g.time * 4);
    const vg = ctx.createRadialGradient(640, 400, 320, 640, 400, 760);
    vg.addColorStop(0, 'rgba(255,40,60,0)');
    vg.addColorStop(1, `rgba(255,40,60,${pulse})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }
}

function nebula(ctx, x, y, r, rgb, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------- shards

export function drawShards(ctx, g) {
  for (const s of g.world.shards) drawShard(ctx, s, g.time);
}

export function drawShard(ctx, s, t) {
  const pulse = 1 + 0.10 * Math.sin(s.pulse);
  const r = s.r * pulse;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.shadowBlur = 22;
  if (s.kind === 'gold') {
    // Gold must read as special at a glance: bigger, brighter, star glint.
    ctx.shadowColor = CFG.GOLD.glow;
    ctx.shadowBlur = 34;
    ctx.fillStyle = CFG.GOLD.main;
    diamond(ctx, 0, 0, r + 6, s.rot);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = CFG.GOLD.light;
    diamond(ctx, 0, 0, r * 0.55, s.rot);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    diamond(ctx, 0, 0, r * 0.28, -s.rot);
    ctx.fill();
    // Four-point star glint.
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2;
    const gl = r * 1.5;
    ctx.beginPath();
    ctx.moveTo(-gl, 0);
    ctx.lineTo(gl, 0);
    ctx.moveTo(0, -gl);
    ctx.lineTo(0, gl);
    ctx.stroke();
  } else if (s.kind === 'void') {
    ctx.shadowColor = CFG.VOID.glow;
    ctx.fillStyle = CFG.VOID.main;
    diamond(ctx, 0, 0, r, s.rot);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = CFG.VOID.edge;
    ctx.lineWidth = 2.5;
    diamond(ctx, 0, 0, r, s.rot);
    ctx.stroke();
    ctx.fillStyle = CFG.VOID.light;
    diamond(ctx, 0, 0, r * 0.34, s.rot);
    ctx.fill();
  } else {
    const c = CFG.COLORS[s.color];
    ctx.shadowColor = c.glow;
    ctx.fillStyle = c.main;
    diamond(ctx, 0, 0, r, s.rot);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = c.light;
    diamond(ctx, 0, 0, r * 0.52, s.rot);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    diamond(ctx, 0, 0, r * 0.26, -s.rot);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- prism

export function drawPrism(ctx, g) {
  const p = g.prism;
  const c = CFG.COLORS[p.colorIndex];
  const apexY = CFG.PRISM_CY - CFG.PRISM_H / 2;
  const baseY = CFG.PRISM_CY + CFG.PRISM_H / 2;
  const half = CFG.PRISM_W / 2;

  // Glowing trail behind the prism.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < p.trail.length; i++) {
    const tr = p.trail[i];
    const a = (tr.a * (i + 1)) / p.trail.length;
    ctx.globalAlpha = a * 0.5;
    ctx.fillStyle = c.main;
    ctx.beginPath();
    ctx.moveTo(tr.x, apexY + 6);
    ctx.lineTo(tr.x - half * 0.8, baseY);
    ctx.lineTo(tr.x + half * 0.8, baseY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // The triangle: bright body, white core, strong glow.
  ctx.save();
  ctx.shadowColor = c.glow;
  ctx.shadowBlur = 30;
  const body = ctx.createLinearGradient(p.x, apexY, p.x, baseY);
  body.addColorStop(0, c.light);
  body.addColorStop(0.45, c.main);
  body.addColorStop(1, c.deep);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(p.x, apexY);
  ctx.lineTo(p.x - half, baseY);
  ctx.lineTo(p.x + half, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // White core.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.moveTo(p.x, apexY + 9);
  ctx.lineTo(p.x - half * 0.42, baseY - 4);
  ctx.lineTo(p.x + half * 0.42, baseY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Colour pips beneath: the cycle order, current lit, others dimmed.
  const pipY = baseY + 14;
  const pipR = 5;
  const gap = 20;
  const total = (CFG.COLORS.length - 1) * gap;
  CFG.COLORS.forEach((col, i) => {
    const x = p.x - total / 2 + i * gap;
    ctx.save();
    if (i === p.colorIndex) {
      ctx.shadowColor = col.glow;
      ctx.shadowBlur = 12;
      ctx.fillStyle = col.main;
    } else {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = col.main;
    }
    ctx.beginPath();
    ctx.arc(x, pipY, pipR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

// ---------------------------------------------------------------- effects

export function drawParticles(ctx, g) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of g.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFloaters(ctx, g) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of g.floaters) {
    const a = Math.max(0, f.life / f.maxLife);
    ctx.globalAlpha = a;
    ctx.font = `800 ${f.size}px Arial, sans-serif`;
    ctx.shadowColor = f.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

export function drawToasts(ctx, g) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const t of g.toasts) {
    const a = Math.max(0, Math.min(1, t.life / (t.maxLife * 0.5)));
    ctx.globalAlpha = a;
    const y = t.y - (1 - t.life / t.maxLife) * 12;
    ctx.font = '800 34px Arial, sans-serif';
    ctx.shadowColor = 'rgba(255,255,255,0.6)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(t.text, CFG.VIEW_W / 2, y);
    if (t.sub) {
      ctx.font = '600 17px Arial, sans-serif';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#dbeafe';
      ctx.fillText(t.sub, CFG.VIEW_W / 2, y + 26);
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- HUD

export function drawHUD(ctx, g) {
  // Score, big across the top centre.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '600 15px Arial, sans-serif';
  ctx.fillStyle = 'rgba(219,234,254,0.75)';
  ctx.fillText('S C O R E', CFG.VIEW_W / 2, 34);
  ctx.font = '900 56px Arial, sans-serif';
  ctx.shadowColor = 'rgba(255,255,255,0.45)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(g.score), CFG.VIEW_W / 2, 88);
  ctx.restore();

  // Combo multiplier under the score, with a progress bar.
  if (g.mult > 1 || g.streak > 0) {
    const cx = CFG.VIEW_W / 2;
    const y = 106;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillStyle = g.mult >= 5 ? '#ffd94a' : '#ffb02e';
    ctx.shadowColor = 'rgba(255,176,46,0.6)';
    ctx.shadowBlur = 10;
    ctx.fillText(`COMBO ×${g.mult}`, cx, y);
    ctx.restore();
    const barW = 120;
    const frac = (g.streak % CFG.MULT_STEP) / CFG.MULT_STEP;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, cx - barW / 2, y + 8, barW, 6, 3);
    ctx.fill();
    ctx.fillStyle = g.mult >= 5 ? '#ffd94a' : '#ffb02e';
    rr(ctx, cx - barW / 2, y + 8, barW * frac, 6, 3);
    ctx.fill();
  }

  // Lives as hearts, top-left.
  for (let i = 0; i < CFG.LIVES; i++) {
    const x = 44 + i * 40;
    if (i < g.lives) {
      ctx.save();
      ctx.shadowColor = 'rgba(255,63,120,0.7)';
      ctx.shadowBlur = 12;
      heart(ctx, x, 44, 17, '#ff4d7d');
      ctx.restore();
    } else {
      heart(ctx, x, 44, 17, 'rgba(255,255,255,0.14)');
    }
  }

  // Wave badge and caught count, top-right.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.font = '800 24px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(168,110,255,0.6)';
  ctx.shadowBlur = 10;
  ctx.fillText(`WAVE ${g.wave}`, CFG.VIEW_W - 28, 46);
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'right';
  ctx.font = '600 15px Arial, sans-serif';
  ctx.fillStyle = 'rgba(219,234,254,0.8)';
  ctx.fillText(`${g.caught} caught · streak ${g.streak}`, CFG.VIEW_W - 28, 70);
  ctx.restore();

  // Mute state, bottom-right.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.font = '600 14px Arial, sans-serif';
  ctx.fillStyle = g.muted ? '#ffb02e' : 'rgba(219,234,254,0.5)';
  ctx.fillText(g.muted ? 'MUTED  (M)' : 'M — mute', CFG.VIEW_W - 24, CFG.VIEW_H - 18);
  ctx.restore();

  // Hint line in the first seconds of play.
  if (g.state === 'playing' && g.hintT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, g.hintT);
    ctx.textAlign = 'center';
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillStyle = '#e0f2fe';
    ctx.shadowColor = 'rgba(37,213,242,0.7)';
    ctx.shadowBlur = 12;
    ctx.fillText('Catch the colour you are — SPACE changes colour', CFG.VIEW_W / 2, 168);
    ctx.restore();
  }

  // Red flash on a lost life.
  if (g.flash > 0) {
    ctx.fillStyle = `rgba(255,40,60,${g.flash * 0.22})`;
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  }
}

// ---------------------------------------------------------------- screens

function glassPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,8,38,0.82)';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 30;
  rr(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(168,110,255,0.45)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 22);
  ctx.stroke();
}

export function drawTitle(ctx, g) {
  // Title with a three-colour gradient and glow.
  ctx.save();
  ctx.textAlign = 'center';
  const grad = ctx.createLinearGradient(340, 0, 940, 0);
  grad.addColorStop(0, '#25d5f2');
  grad.addColorStop(0.5, '#ff3fd4');
  grad.addColorStop(1, '#ffb02e');
  ctx.font = '900 96px Arial, sans-serif';
  ctx.shadowColor = 'rgba(255,63,212,0.55)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = grad;
  ctx.fillText('PRISM FALL', CFG.VIEW_W / 2, 168);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 24px Arial, sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('Catch the colour you are. Dodge the rest.', CFG.VIEW_W / 2, 208);
  ctx.restore();

  // Rule card.
  const px = 390;
  const py = 248;
  const pw = 500;
  const ph = 218;
  glassPanel(ctx, px, py, pw, ph);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = '700 19px Arial, sans-serif';
  const rows = [
    { dot: '#25d5f2', text: 'Catch the shard that matches your prism  ·  +10 × combo' },
    { dot: '#ffd94a', text: 'Gold is always safe  ·  +50 × combo, but it dives fast' },
    { dot: '#a86eff', text: 'Void shards are never safe  ·  catching one costs a life' },
    { dot: '#ff4d7d', text: 'A matching shard that hits the floor costs a life too' },
  ];
  rows.forEach((r, i) => {
    const y = py + 40 + i * 42;
    ctx.fillStyle = r.dot;
    ctx.beginPath();
    ctx.arc(px + 30, y - 6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5e7eb';
    ctx.fillText(r.text, px + 52, y);
  });
  ctx.restore();

  // Controls.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '600 17px Arial, sans-serif';
  ctx.fillStyle = 'rgba(219,234,254,0.85)';
  ctx.fillText('← →  or  A D  move      SPACE or CLICK  change colour      P  pause      M  mute', CFG.VIEW_W / 2, 512);
  ctx.restore();

  // Best score.
  if (g.best > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '800 20px Arial, sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(`BEST  ${g.best}`, CFG.VIEW_W / 2, 552);
    ctx.restore();
  }

  // Pulsing start prompt.
  const pulse = 0.65 + 0.35 * Math.sin(g.time * 3.2);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.textAlign = 'center';
  ctx.font = '800 26px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(255,255,255,0.7)';
  ctx.shadowBlur = 14;
  ctx.fillText('ENTER  or  CLICK  to start', CFG.VIEW_W / 2, 622);
  ctx.restore();
}

export function drawPause(ctx, g) {
  ctx.fillStyle = 'rgba(10,5,26,0.55)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 64px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(168,110,255,0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText('PAUSED', CFG.VIEW_W / 2, 380);
  ctx.font = '600 20px Arial, sans-serif';
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#dbeafe';
  ctx.fillText('Press P to resume', CFG.VIEW_W / 2, 428);
  ctx.restore();
}

export function drawGameOver(ctx, g) {
  ctx.fillStyle = 'rgba(10,5,26,0.55)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  const px = 340;
  const py = 168;
  const pw = 600;
  const ph = 440;
  glassPanel(ctx, px, py, pw, ph);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 64px Arial, sans-serif';
  ctx.fillStyle = '#ff4d6d';
  ctx.shadowColor = 'rgba(255,40,60,0.6)';
  ctx.shadowBlur = 22;
  ctx.fillText('GAME OVER', CFG.VIEW_W / 2, py + 82);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '600 16px Arial, sans-serif';
  ctx.fillStyle = 'rgba(219,234,254,0.8)';
  ctx.fillText('FINAL SCORE', CFG.VIEW_W / 2, py + 128);
  ctx.font = '900 72px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(255,255,255,0.5)';
  ctx.shadowBlur = 20;
  ctx.fillText(String(g.score), CFG.VIEW_W / 2, py + 200);
  ctx.restore();

  // Run statistics.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '600 18px Arial, sans-serif';
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText(
    `Wave ${g.wave}   ·   ${g.caught} caught   ·   best combo ×${g.bestMult}   ·   ${g.closeCatches} close`,
    CFG.VIEW_W / 2,
    py + 246,
  );
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillStyle = '#ffb02e';
  ctx.fillText(`BEST  ${Math.max(g.best, g.score)}`, CFG.VIEW_W / 2, py + 286);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 19px Arial, sans-serif';
  ctx.fillStyle = '#ff8fa3';
  ctx.fillText(g.lastDeathReason || '', CFG.VIEW_W / 2, py + 330);
  ctx.restore();

  const pulse = 0.65 + 0.35 * Math.sin(g.time * 3.2);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.textAlign = 'center';
  ctx.font = '800 22px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press R to play again — instant restart', CFG.VIEW_W / 2, py + 386);
  ctx.restore();
}

// Draw one frame. Shake is applied to the world layer only.
export function drawAll(ctx, g) {
  ctx.save();
  if (g.shakeT > 0) {
    const m = g.shakeT * 14;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawBackground(ctx, g);
  if (g.state === 'title') {
    drawTitle(ctx, g);
  } else {
    drawShards(ctx, g);
    drawPrism(ctx, g);
    drawParticles(ctx, g);
    drawFloaters(ctx, g);
    drawToasts(ctx, g);
    drawHUD(ctx, g);
    if (g.state === 'paused') drawPause(ctx, g);
    if (g.state === 'over') drawGameOver(ctx, g);
  }
  ctx.restore();
}
