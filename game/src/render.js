// All drawing: background, shards of each kind, the prism, particles,
// floating texts, toasts, the wave banner, the hint line, the HUD, and the
// title, pause and game-over screens.
import { CFG } from './config.js';

function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function drawBackground(ctx, game) {
  const W = CFG.viewW;
  const H = CFG.viewH;
  const t = game.animTime;

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b0626');
  g.addColorStop(0.55, '#120a3d');
  g.addColorStop(1, '#0a0424');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Three slowly drifting nebulae (parallax: each drifts at its own pace).
  for (const n of game.nebulae) {
    const dx = Math.sin(t * 0.05 + n.phase) * n.drift * 4;
    const dy = Math.cos(t * 0.04 + n.phase) * n.drift * 2;
    const rg = ctx.createRadialGradient(n.x + dx, n.y + dy, 10, n.x + dx, n.y + dy, n.r);
    rg.addColorStop(0, `rgba(${n.hue},0.20)`);
    rg.addColorStop(1, `rgba(${n.hue},0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(n.x + dx - n.r, n.y + dy - n.r, n.r * 2, n.r * 2);
  }

  // The void pulse: a slow breathing glow at the centre of the field.
  const pulse = 0.035 + 0.03 * (0.5 + 0.5 * Math.sin((t * Math.PI * 2) / 6));
  const vp = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 420);
  vp.addColorStop(0, `rgba(139,92,246,${pulse})`);
  vp.addColorStop(1, 'rgba(139,92,246,0)');
  ctx.fillStyle = vp;
  ctx.fillRect(0, 0, W, H);

  // Stars: 130 in three layers, twinkling.
  for (const s of game.stars) {
    const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
    ctx.globalAlpha = a * (0.5 + s.layer * 0.25);
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Meteors with fading trails.
  for (const m of game.meteors) {
    const fade = Math.min(1, m.life / 0.5);
    const tailX = m.x - m.vx * 0.14;
    const tailY = m.y - m.vy * 0.14;
    const lg = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
    lg.addColorStop(0, `rgba(255,255,255,${0.9 * fade})`);
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = lg;
    ctx.lineWidth = m.shower ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
  }
}

function drawShard(ctx, s, time) {
  const pulse = 1 + 0.12 * Math.sin(time * 3 + s.born * 5);
  const hex = s.kind === 'gold' ? CFG.goldHex : s.kind === 'void' ? CFG.voidOutline : CFG.colourHex[s.kind];
  const r = s.size * pulse;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);
  ctx.shadowColor = hex;
  ctx.shadowBlur = 16;
  ctx.fillStyle = s.kind === 'void' ? CFG.voidHex : hex;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.8, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  if (s.kind === 'void') {
    ctx.strokeStyle = CFG.voidOutline;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // White inner diamond.
  ctx.fillStyle = s.kind === 'gold' ? '#fffbe8' : 'rgba(255,255,255,0.9)';
  const ir = r * 0.42;
  ctx.beginPath();
  ctx.moveTo(0, -ir);
  ctx.lineTo(ir * 0.8, 0);
  ctx.lineTo(0, ir);
  ctx.lineTo(-ir * 0.8, 0);
  ctx.closePath();
  ctx.fill();
  if (s.kind === 'gold') {
    // Four-point star glint on gold shards.
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -r - 7);
    ctx.lineTo(0, r + 7);
    ctx.moveTo(-r - 7, 0);
    ctx.lineTo(r + 7, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPrism(ctx, game) {
  const p = game.prism;
  const hex = CFG.colourHex[game.colourName()];
  const top = CFG.prismY - CFG.prismH / 2;
  const bottom = CFG.prismY + CFG.prismH / 2;
  const half = CFG.prismW / 2;

  // Glowing trail behind the prism.
  for (let i = 0; i < p.trail.length; i++) {
    const tp = p.trail[i];
    const a = (i / p.trail.length) * 0.16;
    ctx.fillStyle = hexA(hex, a);
    ctx.beginPath();
    ctx.moveTo(tp.x, top);
    ctx.lineTo(tp.x + half * (i / p.trail.length), bottom);
    ctx.lineTo(tp.x - half * (i / p.trail.length), bottom);
    ctx.closePath();
    ctx.fill();
  }

  ctx.save();
  ctx.shadowColor = hex;
  ctx.shadowBlur = 22;
  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.moveTo(p.x, top);
  ctx.lineTo(p.x + half, bottom);
  ctx.lineTo(p.x - half, bottom);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // White core.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.moveTo(p.x, top + 7);
  ctx.lineTo(p.x + half * 0.55, bottom - 4);
  ctx.lineTo(p.x - half * 0.55, bottom - 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Colour pips beneath, showing the cycle order; the current one is lit.
  for (let i = 0; i < CFG.colours.length; i++) {
    const px = p.x - 27 + i * 18;
    const py = bottom + 12;
    ctx.fillStyle = i === p.colour ? CFG.colourHex[CFG.colours[i]] : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(px, py, i === p.colour ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloor(ctx) {
  const g = ctx.createLinearGradient(0, 0, CFG.viewW, 0);
  g.addColorStop(0, 'rgba(139,92,246,0)');
  g.addColorStop(0.5, 'rgba(139,92,246,0.5)');
  g.addColorStop(1, 'rgba(139,92,246,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, CFG.floorY, CFG.viewW, 2);
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, game) {
  for (const f of game.floats) {
    const a = Math.max(0, 1 - f.life / f.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(f.x, f.y);
    ctx.scale(f.pop, f.pop);
    ctx.font = f.big ? 'bold 30px sans-serif' : 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.colour;
    ctx.shadowColor = f.colour;
    ctx.shadowBlur = 10;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }
}

function drawToasts(ctx, game) {
  ctx.textAlign = 'center';
  game.toasts.forEach((t, i) => {
    const a = Math.max(0, 1 - t.life / t.maxLife);
    ctx.globalAlpha = a;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#7c3aed';
    ctx.shadowBlur = 12;
    ctx.fillText(t.text, CFG.viewW / 2, 150 + i * 34);
  });
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawBanner(ctx, game) {
  const b = game.banner;
  if (!b) return;
  const p = b.life / b.maxLife;
  const a = p < 0.15 ? p / 0.15 : p > 0.7 ? (1 - p) / 0.3 : 1;
  const scale = 1 + 0.35 * Math.max(0, 1 - b.life * 4);
  ctx.save();
  ctx.globalAlpha = Math.max(0, a);
  ctx.translate(CFG.viewW / 2, 330);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#7c3aed';
  ctx.shadowBlur = 28;
  ctx.fillText(b.text, 0, 0);
  ctx.font = 'bold 30px sans-serif';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText(b.sub, 0, 44);
  ctx.restore();
}

function drawDeathBanner(ctx, game) {
  const b = game.deathBanner;
  if (!b) return;
  const a = Math.max(0, 1 - b.life / b.maxLife);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillStyle = '#ff5d5d';
  ctx.shadowColor = '#ff0000';
  ctx.shadowBlur = 18;
  ctx.fillText(b.text, game.prism.x, CFG.prismY - 70);
  ctx.restore();
}

function drawHUD(ctx, game) {
  ctx.textAlign = 'left';
  // Hearts, top-left.
  for (let i = 0; i < CFG.lives; i++) {
    const x = 36 + i * 36;
    const y = 36;
    ctx.fillStyle = i < game.lives ? '#ff4d6d' : 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.arc(x - 6, y - 3, 8, 0, Math.PI * 2);
    ctx.arc(x + 6, y - 3, 8, 0, Math.PI * 2);
    ctx.moveTo(x - 13, y);
    ctx.lineTo(x, y + 12);
    ctx.lineTo(x + 13, y);
    ctx.fill();
  }
  // Score, big across the top centre.
  ctx.textAlign = 'center';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#7c3aed';
  ctx.shadowBlur = 16;
  ctx.fillText(String(game.score), CFG.viewW / 2, 62);
  ctx.shadowBlur = 0;
  // Combo multiplier and progress bar under the score.
  if (game.mult > 1) {
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`COMBO ×${game.mult}`, CFG.viewW / 2, 96);
    const pw = 120;
    const px = CFG.viewW / 2 - pw / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(px, 104, pw, 5);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(px, 104, pw * ((game.streak % CFG.comboStep) / CFG.comboStep), 5);
  }
  // Wave and caught count, top-right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#e9d5ff';
  ctx.fillText(`WAVE ${game.wave}`, CFG.viewW - 28, 40);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#a78bfa';
  ctx.fillText(`${game.caught} caught`, CFG.viewW - 28, 68);
  // Mute state, bottom-right.
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillText(game.muted ? 'MUTED (M)' : 'M — mute', CFG.viewW - 28, CFG.viewH - 18);
  // Hint line in the first seconds of play.
  if (game.hintT > 0 && game.state === 'play') {
    ctx.textAlign = 'center';
    ctx.font = '22px sans-serif';
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, game.hintT)})`;
    ctx.fillText('Catch the colour you are — SPACE or click to change colour', CFG.viewW / 2, 700);
  }
}

function drawTitle(ctx, game) {
  ctx.textAlign = 'center';
  const grad = ctx.createLinearGradient(430, 0, 850, 0);
  grad.addColorStop(0, '#22e6ff');
  grad.addColorStop(0.5, '#ff3fd8');
  grad.addColorStop(1, '#ffb020');
  ctx.font = 'bold 96px sans-serif';
  ctx.fillStyle = grad;
  ctx.shadowColor = '#7c3aed';
  ctx.shadowBlur = 30;
  ctx.fillText('PRISM FALL', CFG.viewW / 2, 240);
  ctx.shadowBlur = 0;
  ctx.font = '26px sans-serif';
  ctx.fillStyle = '#e9d5ff';
  ctx.fillText('Catch the colour you are — dodge the rest.', CFG.viewW / 2, 300);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText('← → or A / D to move · mouse to glide · SPACE or click to change colour', CFG.viewW / 2, 350);
  ctx.fillText('Gold shards are worth 50, any colour · void shards always cost a life', CFG.viewW / 2, 382);
  ctx.fillText('P pauses · M mutes', CFG.viewW / 2, 414);
  if (game.best > 0) {
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`BEST ${game.best}`, CFG.viewW / 2, 462);
  }
  const pulse = 0.55 + 0.45 * Math.sin(game.animTime * 3);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('ENTER or CLICK to start', CFG.viewW / 2, 540);
  ctx.globalAlpha = 1;
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(5,2,20,0.55)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', CFG.viewW / 2, 380);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText('Press P to resume', CFG.viewW / 2, 430);
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(5,2,20,0.62)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillStyle = '#ff4d4d';
  ctx.shadowColor = '#ff0000';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', CFG.viewW / 2, 260);
  ctx.shadowBlur = 0;
  ctx.font = '24px sans-serif';
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText('FINAL SCORE', CFG.viewW / 2, 320);
  ctx.font = 'bold 72px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(game.score), CFG.viewW / 2, 400);
  const s = game.finalStats || { wave: game.wave, caught: game.caught, bestCombo: game.bestCombo, close: game.closeCount };
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#e9d5ff';
  ctx.fillText(`Wave ${s.wave} · ${s.caught} caught · best combo ×${s.bestCombo} · ${s.close} close catches`, CFG.viewW / 2, 452);
  ctx.fillText(`Best ${game.best} · ${game.finalReason || ''}`, CFG.viewW / 2, 486);
  const pulse = 0.55 + 0.45 * Math.sin(game.animTime * 3);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press R to play again — instant restart', CFG.viewW / 2, 550);
  ctx.globalAlpha = 1;
}

export function render(ctx, game) {
  const W = CFG.viewW;
  const H = CFG.viewH;
  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx, game);
  drawFloor(ctx);

  const state = game.state;
  if (state === 'title') {
    drawTitle(ctx, game);
    return;
  }

  // Play, pause, shot and over all draw the field.
  for (const s of game.world.shards) drawShard(ctx, s, game.animTime);
  drawPrism(ctx, game);
  drawParticles(ctx, game);
  drawFloats(ctx, game);
  drawToasts(ctx, game);
  drawBanner(ctx, game);
  drawDeathBanner(ctx, game);
  if (state !== 'over' && !game.shotOver) drawHUD(ctx, game);
  if (state === 'pause') drawPause(ctx);
  if (state === 'over' || game.shotOver) drawGameOver(ctx, game);
}
