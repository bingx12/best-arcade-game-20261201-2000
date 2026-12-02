// STARLIGHT SALVAGE — canvas rendering.
// Everything the player sees: the nebula field, the ship and its enemies,
// particles and floating scores, the HUD (score top-centre, lives top-left,
// wave top-right), and the title, pause and game-over screens. Drawing is
// pure: it reads state and never mutates it.

import { VIEW, PALETTE, SHIP, SHARD, POWERUP } from './config.js';

export function makeStarfield(rng, count, width, height) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * width,
      y: rng() * height,
      r: 0.5 + rng() * 1.6,
      tw: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 1.2,
    });
  }
  return stars;
}

function drawBackground(ctx, state, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, state.height);
  grad.addColorStop(0, PALETTE.bgTop);
  grad.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, state.width, state.height);

  // Slow-drifting nebula blobs.
  for (let i = 0; i < 3; i++) {
    const x = ((i * 430 + time * 6) % (state.width + 400)) - 200;
    const y = 140 + i * 190 + Math.sin(time * 0.3 + i * 2) * 24;
    const r = 240;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = i % 2 === 0 ? PALETTE.nebulaA : PALETTE.nebulaB;
    g.addColorStop(0, c + '55');
    g.addColorStop(1, c + '00');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (const s of state.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * s.speed + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, ship, time) {
  // Blink while invulnerable so the player can read the grace period.
  if (ship.invuln > 0 && Math.floor(time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(-SHIP.radius, 5);
    ctx.lineTo(-SHIP.radius - flick, 0);
    ctx.lineTo(-SHIP.radius, -5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept salvage skiff with a lit canopy.
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 6, 0);
  ctx.lineTo(-SHIP.radius * 0.7, SHIP.radius * 0.75);
  ctx.lineTo(-SHIP.radius * 0.35, 0);
  ctx.lineTo(-SHIP.radius * 0.7, -SHIP.radius * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0b1026';
  ctx.beginPath();
  ctx.arc(4, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.shard;
  ctx.beginPath();
  ctx.arc(4, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Shield ring while the shield power-up is live.
  if (ship.shieldTimer > 0) {
    ctx.strokeStyle = PALETTE.powerShield + 'aa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, SHIP.radius + 10 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.flash > 0) {
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 18;
  }
  if (e.type === 'mote') {
    ctx.rotate(e.angle);
    ctx.fillStyle = PALETTE.mote;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const r = i % 2 === 0 ? e.r : e.r * 0.45;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd6e3';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'drone') {
    ctx.rotate(Math.atan2(e.vy, e.vx));
    ctx.fillStyle = PALETTE.drone;
    ctx.beginPath();
    ctx.moveTo(e.r, 0);
    ctx.lineTo(-e.r * 0.8, e.r * 0.7);
    ctx.lineTo(-e.r * 0.4, 0);
    ctx.lineTo(-e.r * 0.8, -e.r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(e.r * 0.3, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'mine') {
    const pulse = 1 + Math.sin(time * 5 + e.wobble) * 0.12;
    ctx.rotate(e.angle);
    ctx.fillStyle = PALETTE.mine;
    ctx.beginPath();
    ctx.arc(0, 0, e.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd6d6';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * e.r * pulse, Math.sin(a) * e.r * pulse);
      ctx.lineTo(Math.cos(a) * (e.r + 7) * pulse, Math.sin(a) * (e.r + 7) * pulse);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'herald') {
    ctx.rotate(time * 0.6);
    ctx.fillStyle = PALETTE.herald;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? e.r : e.r * 0.55;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a0b12';
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    // Health arc above the herald.
    ctx.rotate(-time * 0.6);
    ctx.strokeStyle = '#ff8fa3';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, e.r + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (e.hp / 24));
    ctx.stroke();
  }
  ctx.restore();
}

function drawShard(ctx, s) {
  const bob = Math.sin(s.bob) * 2;
  ctx.save();
  ctx.translate(s.x, s.y + bob);
  ctx.rotate(s.bob * 0.5);
  ctx.fillStyle = PALETTE.shard;
  ctx.shadowColor = PALETTE.shard;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -SHARD.radius);
  ctx.lineTo(SHARD.radius * 0.7, 0);
  ctx.lineTo(0, SHARD.radius);
  ctx.lineTo(-SHARD.radius * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.shardCore;
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, p, time) {
  const color = p.kind === 'spread' ? PALETTE.powerSpread : p.kind === 'shield' ? PALETTE.powerShield : PALETTE.powerMagnet;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(0, 0, POWERUP.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0b1026';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(p.kind === 'spread' ? 'S' : p.kind === 'shield' ? 'H' : 'M', 0, 1);
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Score, top centre, big and always visible.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('SCORE', state.width / 2, 22);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), state.width / 2, 52);
  // Combo streak under the score.
  if (state.combo >= 2) {
    ctx.fillStyle = PALETTE.shard;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.combo}`, state.width / 2, 72);
    ctx.fillStyle = '#2a4a6b';
    ctx.fillRect(state.width / 2 - 50, 78, 100, 4);
    ctx.fillStyle = PALETTE.shard;
    ctx.fillRect(state.width / 2 - 50, 78, 100 * (state.comboTimer / 3), 4);
  }
  // Lives, top left, as little ships.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('LIVES', 20, 22);
  for (let i = 0; i < state.lives; i++) {
    const x = 32 + i * 30;
    const y = 42;
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(x + 10, y);
    ctx.lineTo(x - 8, y + 7);
    ctx.lineTo(x - 4, y);
    ctx.lineTo(x - 8, y - 7);
    ctx.closePath();
    ctx.fill();
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('WAVE', state.width - 20, 22);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(state.wave), state.width - 20, 52);
  // Dash cooldown, bottom left.
  const dashReady = state.ship.dashCooldown <= 0;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('DASH [SHIFT]', 20, state.height - 34);
  ctx.fillStyle = '#2a4a6b';
  ctx.fillRect(20, state.height - 28, 120, 6);
  ctx.fillStyle = dashReady ? PALETTE.shard : PALETTE.hudDim;
  const frac = dashReady ? 1 : 1 - state.ship.dashCooldown / 1.6;
  ctx.fillRect(20, state.height - 28, 120 * frac, 6);
  // Active power-ups, bottom right.
  ctx.textAlign = 'right';
  const active = [];
  if (state.ship.spreadTimer > 0) active.push(`SPREAD ${Math.ceil(state.ship.spreadTimer)}s`);
  if (state.ship.shieldTimer > 0) active.push(`SHIELD ${Math.ceil(state.ship.shieldTimer)}s`);
  if (state.ship.magnetTimer > 0) active.push(`MAGNET ${Math.ceil(state.ship.magnetTimer)}s`);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 14px system-ui, sans-serif';
  active.forEach((label, i) => ctx.fillText(label, state.width - 20, state.height - 20 - i * 20));
  ctx.restore();
}

function centreText(ctx, lines, y, width) {
  ctx.textAlign = 'center';
  for (const line of lines) {
    ctx.fillStyle = line.color;
    ctx.font = line.font;
    ctx.fillText(line.text, width / 2, y);
    y += line.gap;
  }
  return y;
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.72)';
  ctx.fillRect(0, 0, state.width, state.height);
  let y = 170;
  y = centreText(ctx, [
    { text: 'STARLIGHT', color: PALETTE.shard, font: '800 84px system-ui, sans-serif', gap: 92 },
    { text: 'SALVAGE', color: PALETTE.gold, font: '800 84px system-ui, sans-serif', gap: 56 },
  ], y, state.width);
  y = centreText(ctx, [
    { text: 'Blast the gloom. Grab the shards. Chain the combo. Survive the waves.', color: PALETTE.hud, font: '500 21px system-ui, sans-serif', gap: 40 },
    { text: 'WASD / ARROWS to fly  •  MOUSE to aim  •  CLICK or SPACE to fire  •  SHIFT to dash', color: PALETTE.hudDim, font: '500 17px system-ui, sans-serif', gap: 32 },
    { text: 'Shards near mines pay double — risk is the whole game.', color: PALETTE.hudDim, font: '500 17px system-ui, sans-serif', gap: 64 },
  ], y, state.width);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    centreText(ctx, [
      { text: 'PRESS ENTER OR CLICK TO LAUNCH', color: PALETTE.gold, font: '800 22px system-ui, sans-serif', gap: 0 },
    ], y, state.width);
  }
  if (state.best > 0) {
    centreText(ctx, [
      { text: `BEST  ${state.best}`, color: PALETTE.hudDim, font: '700 16px system-ui, sans-serif', gap: 0 },
    ], y + 52, state.width);
  }
}

function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.66)';
  ctx.fillRect(0, 0, state.width, state.height);
  centreText(ctx, [
    { text: 'PAUSED', color: PALETTE.hud, font: '800 56px system-ui, sans-serif', gap: 48 },
    { text: 'P or ESC to resume  •  M to mute', color: PALETTE.hudDim, font: '500 18px system-ui, sans-serif', gap: 0 },
  ], 300, state.width);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10, 4, 10, 0.78)';
  ctx.fillRect(0, 0, state.width, state.height);
  let y = 190;
  y = centreText(ctx, [
    { text: 'GAME OVER', color: PALETTE.danger, font: '800 72px system-ui, sans-serif', gap: 84 },
    { text: 'The dark keeps the last shard.', color: PALETTE.hudDim, font: '500 20px system-ui, sans-serif', gap: 70 },
  ], y, state.width);
  y = centreText(ctx, [
    { text: 'FINAL SCORE', color: PALETTE.hudDim, font: '600 16px system-ui, sans-serif', gap: 84 },
    { text: String(state.score), color: PALETTE.gold, font: '800 64px system-ui, sans-serif', gap: 60 },
    { text: `WAVE ${state.wave}  •  ${state.kills} DESTROYED  •  BEST ${state.best}`, color: PALETTE.hud, font: '700 18px system-ui, sans-serif', gap: 56 },
  ], y, state.width);
  if (Math.floor(state.time * 2) % 2 === 0) {
    centreText(ctx, [
      { text: 'PRESS R OR ENTER TO FLY AGAIN', color: PALETTE.gold, font: '800 20px system-ui, sans-serif', gap: 0 },
    ], y, state.width);
  }
}

export function render(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state, state.time);
  for (const s of state.shards) drawShard(ctx, s);
  for (const p of state.powerups) drawPowerup(ctx, p, state.time);
  for (const e of state.enemies) drawEnemy(ctx, e, state.time);
  // Bullets glow.
  ctx.fillStyle = PALETTE.bullet;
  ctx.shadowColor = PALETTE.bullet;
  ctx.shadowBlur = 10;
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  if (state.mode !== 'title') drawShip(ctx, state.ship, state.time);
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (state.mode === 'playing' || state.mode === 'paused') drawHud(ctx, state);
  if (state.waveBanner > 0 && state.mode === 'playing') {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.waveBanner);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText(state.waveBannerText, state.width / 2, 150);
    if (state.lastWaveBonus > 0 && state.waveState === 'breather') {
      ctx.fillStyle = PALETTE.shard;
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText(`WAVE CLEAR  +${state.lastWaveBonus}`, state.width / 2, 190);
    }
    ctx.restore();
  }
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'paused') drawPaused(ctx, state);
  if (state.mode === 'gameover') {
    drawHud(ctx, state);
    drawGameOver(ctx, state);
  }
}
