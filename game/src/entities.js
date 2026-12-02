// STARLIGHT SALVAGE — entities and their update rules.
// Factories build the plain objects; the update functions move them, test
// collisions and hand the juicy consequences (score, particles, sounds) back
// to the world. No drawing happens here — render.js owns the canvas.

import { SHIP, ENEMIES, SHARD, POWERUP } from './config.js';
import { range } from './random.js';

export function makeShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2, r: SHIP.radius,
    fireTimer: 0, dashTimer: 0, dashCooldown: 0, invuln: 0,
    spreadTimer: 0, shieldTimer: 0, magnetTimer: 0,
    thrusting: false,
  };
}

export function makeBullet(x, y, vx, vy) {
  return { x, y, vx, vy, r: SHIP.bulletRadius, life: 1.2 };
}

export function makeEnemy(type, x, y, rng) {
  const spec = ENEMIES[type];
  return {
    type, x, y, r: spec.radius, hp: spec.hp,
    vx: range(rng, -40, 40), vy: range(rng, -40, 40),
    angle: rng() * Math.PI * 2, spin: range(rng, -1.5, 1.5),
    wobble: rng() * Math.PI * 2, wobbleSpeed: range(rng, 1, 3),
    spawnTimer: type === 'herald' ? 4 : 0, flash: 0,
  };
}

export function makeShard(x, y, value = SHARD.baseScore) {
  return { x, y, vx: 0, vy: 0, r: SHARD.radius, value, age: 0, bob: Math.random() * Math.PI * 2 };
}

export function makePowerup(x, y, kind) {
  return { x, y, vx: 0, vy: POWERUP.fallSpeed, r: POWERUP.radius, kind, age: 0 };
}

export function burst(state, x, y, color, count, speed = 220) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    state.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.4 + Math.random() * 0.5, maxLife: 0.9,
      size: 2 + Math.random() * 3, color,
    });
  }
}

export function addFloat(state, x, y, text, color = '#eaf6ff') {
  state.floats.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
}

function hit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const rr = a.r + b.r;
  return dx * dx + dy * dy < rr * rr;
}

export function updateShip(state, dt, input, sound) {
  const ship = state.ship;
  const t = input.thrust();
  ship.thrusting = t.x !== 0 || t.y !== 0;

  // Aim at the mouse; the ship's nose follows the cursor.
  ship.angle = Math.atan2(input.mouse.y - ship.y, input.mouse.x - ship.x);

  if (input.dashPressed() && ship.dashCooldown <= 0 && ship.dashTimer <= 0) {
    const dx = ship.thrusting ? t.x : Math.cos(ship.angle);
    const dy = ship.thrusting ? t.y : Math.sin(ship.angle);
    ship.vx = dx * SHIP.dashSpeed;
    ship.vy = dy * SHIP.dashSpeed;
    ship.dashTimer = SHIP.dashTime;
    ship.dashCooldown = SHIP.dashCooldown;
    burst(state, ship.x, ship.y, '#7ef9ff', 14, 260);
    sound.dash();
  }

  if (ship.dashTimer > 0) {
    ship.dashTimer -= dt;
  } else {
    ship.vx += t.x * SHIP.accel * dt;
    ship.vy += t.y * SHIP.accel * dt;
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Bounce softly off the playfield walls, staying under the HUD.
  const m = SHIP.radius + 4;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > state.width - m) { ship.x = state.width - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < state.hudHeight + m) { ship.y = state.hudHeight + m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > state.height - m) { ship.y = state.height - m; ship.vy = -Math.abs(ship.vy) * 0.5; }

  if (ship.invuln > 0) ship.invuln -= dt;
  if (ship.dashCooldown > 0) ship.dashCooldown -= dt;
  if (ship.spreadTimer > 0) ship.spreadTimer -= dt;
  if (ship.shieldTimer > 0) ship.shieldTimer -= dt;
  if (ship.magnetTimer > 0) ship.magnetTimer -= dt;

  // Fire toward the mouse while held; spread shot fires a 3-way fan.
  ship.fireTimer -= dt;
  if (input.firing() && ship.fireTimer <= 0) {
    ship.fireTimer = SHIP.fireInterval;
    state.shotsFired++;
    const spread = ship.spreadTimer > 0 ? [-0.22, 0, 0.22] : [0];
    for (const off of spread) {
      const a = ship.angle + off;
      const nx = ship.x + Math.cos(a) * (SHIP.radius + 8);
      const ny = ship.y + Math.sin(a) * (SHIP.radius + 8);
      state.bullets.push(makeBullet(nx, ny, Math.cos(a) * SHIP.bulletSpeed, Math.sin(a) * SHIP.bulletSpeed));
    }
    sound.laser();
  }
}

export function updateBullets(state, dt) {
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  state.bullets = state.bullets.filter(
    (b) => b.life > 0 && b.x > -20 && b.x < state.width + 20 && b.y > -20 && b.y < state.height + 20,
  );
}

export function updateEnemies(state, dt) {
  const ship = state.ship;
  for (const e of state.enemies) {
    if (e.flash > 0) e.flash -= dt;
    e.wobble += e.wobbleSpeed * dt;
    if (e.type === 'mote') {
      const dx = ship.x - e.x;
      const dy = ship.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.vx += (dx / d) * ENEMIES.mote.speed * 0.4 * dt * 10;
      e.vy += (dy / d) * ENEMIES.mote.speed * 0.4 * dt * 10;
      e.vx += Math.cos(e.wobble) * 30 * dt;
      e.vy += Math.sin(e.wobble) * 30 * dt;
    } else if (e.type === 'drone') {
      const dx = ship.x - e.x;
      const dy = ship.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.vx += (dx / d) * ENEMIES.drone.speed * dt * 6;
      e.vy += (dy / d) * ENEMIES.drone.speed * dt * 6;
      const s = Math.hypot(e.vx, e.vy);
      const cap = ENEMIES.drone.speed * (1 + state.wave * 0.04);
      if (s > cap) { e.vx = (e.vx / s) * cap; e.vy = (e.vy / s) * cap; }
    } else if (e.type === 'herald') {
      const dx = ship.x - e.x;
      const dy = ship.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.vx += (dx / d) * ENEMIES.herald.speed * dt * 4;
      e.vy += (dy / d) * ENEMIES.herald.speed * dt * 4;
      e.spawnTimer -= dt;
      if (e.spawnTimer <= 0) {
        e.spawnTimer = 4;
        for (let i = 0; i < 3; i++) {
          state.enemies.push(makeEnemy('mote', e.x + (Math.random() - 0.5) * 80, e.y + (Math.random() - 0.5) * 80, Math.random));
        }
        burst(state, e.x, e.y, '#ff2e63', 10, 180);
      }
    }
    // Mines drift almost not at all; they pulse in place.
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.angle += e.spin * dt;
    const m = e.r + 2;
    if (e.x < m) { e.x = m; e.vx = Math.abs(e.vx); }
    if (e.x > state.width - m) { e.x = state.width - m; e.vx = -Math.abs(e.vx); }
    if (e.y < state.hudHeight + m) { e.y = state.hudHeight + m; e.vy = Math.abs(e.vy); }
    if (e.y > state.height - m) { e.y = state.height - m; e.vy = -Math.abs(e.vy); }
  }
}

export function updateShards(state, dt) {
  const ship = state.ship;
  for (const s of state.shards) {
    s.age += dt;
    s.bob += dt * 4;
    if (ship.magnetTimer > 0) {
      const dx = ship.x - s.x;
      const dy = ship.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < SHARD.magnetRadius) {
        s.vx += (dx / d) * 1400 * dt;
        s.vy += (dy / d) * 1400 * dt;
      }
    }
    s.vx *= Math.max(0, 1 - 3 * dt);
    s.vy *= Math.max(0, 1 - 3 * dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  state.shards = state.shards.filter((s) => s.age < 12);
}

export function updatePowerups(state, dt) {
  for (const p of state.powerups) {
    p.age += dt;
    p.y += p.vy * dt;
    if (p.y > state.height - p.r) { p.y = state.height - p.r; p.vy = -Math.abs(p.vy) * 0.6; }
  }
  state.powerups = state.powerups.filter((p) => p.age < 14);
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.max(0, 1 - 2.5 * dt);
    p.vy *= Math.max(0, 1 - 2.5 * dt);
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
}

// Bullets vs enemies, enemies vs ship, shards/powerups vs ship.
// Returns 'gameover' when the last life is lost, otherwise null.
export function resolveCollisions(state, sound) {
  const ship = state.ship;

  for (const b of state.bullets) {
    for (const e of state.enemies) {
      if (e.hp > 0 && hit(b, e)) {
        b.life = 0;
        e.hp -= 1;
        e.flash = 0.08;
        burst(state, b.x, b.y, '#ffe66d', 4, 140);
        if (e.hp <= 0) destroyEnemy(state, e, sound);
        break;
      }
    }
  }
  state.bullets = state.bullets.filter((b) => b.life > 0);

  // Enemies touching the ship.
  if (ship.invuln <= 0 && ship.dashTimer <= 0) {
    for (const e of state.enemies) {
      if (e.hp > 0 && hit(ship, e)) {
        if (e.type === 'mine') destroyEnemy(state, e, sound, true);
        return hurtShip(state, sound);
      }
    }
  }

  // Shards: collecting one feeds the combo and pays base * combo.
  for (const s of state.shards) {
    if (hit(ship, { ...s, r: s.r + 10 })) {
      s.age = 99;
      state.combo = Math.min(state.combo + 1, SHARD.comboMax);
      state.comboTimer = SHARD.comboWindow;
      const gained = s.value * state.combo;
      state.score += gained;
      addFloat(state, s.x, s.y - 10, `+${gained}`, '#7ef9ff');
      burst(state, s.x, s.y, '#7ef9ff', 8, 160);
      sound.pickup(state.combo);
    }
  }
  state.shards = state.shards.filter((s) => s.age < 12);

  for (const p of state.powerups) {
    if (hit(ship, p)) {
      p.age = 99;
      if (p.kind === 'spread') ship.spreadTimer = POWERUP.duration;
      if (p.kind === 'shield') ship.shieldTimer = POWERUP.duration;
      if (p.kind === 'magnet') ship.magnetTimer = POWERUP.duration;
      addFloat(state, p.x, p.y - 14, p.kind.toUpperCase() + '!', '#ffd166');
      burst(state, p.x, p.y, '#ffd166', 12, 180);
      sound.powerup();
    }
  }
  state.powerups = state.powerups.filter((p) => p.age < 14);
  return null;
}

function destroyEnemy(state, e, sound, silent = false) {
  e.hp = 0;
  state.kills++;
  const spec = ENEMIES[e.type];
  state.score += spec.score;
  addFloat(state, e.x, e.y - e.r - 6, `+${spec.score}`, '#eaf6ff');
  const color = e.type === 'mote' ? '#ff5d8f' : e.type === 'drone' ? '#b388ff' : e.type === 'mine' ? '#ff4d4d' : '#ff2e63';
  burst(state, e.x, e.y, color, e.type === 'herald' ? 60 : 22, e.type === 'herald' ? 380 : 260);
  state.shake = Math.max(state.shake, e.type === 'herald' ? 14 : 6);
  if (!silent) sound.explosion(e.type === 'herald');
  // A destroyed enemy scatters 1–3 shards; heralds rain them.
  const shards = e.type === 'herald' ? 8 : 1 + Math.floor(Math.random() * 2);
  for (let i = 0; i < shards; i++) {
    const s = makeShard(e.x + (Math.random() - 0.5) * 30, e.y + (Math.random() - 0.5) * 30);
    s.vx = (Math.random() - 0.5) * 120;
    s.vy = (Math.random() - 0.5) * 120;
    state.shards.push(s);
  }
  if (e.type !== 'mine' && Math.random() < POWERUP.dropChance) {
    const kinds = ['spread', 'shield', 'magnet'];
    state.powerups.push(makePowerup(e.x, e.y, kinds[Math.floor(Math.random() * kinds.length)]));
  }
  state.enemies = state.enemies.filter((x) => x.hp > 0);
}

function hurtShip(state, sound) {
  const ship = state.ship;
  // A shield absorbs the hit and breaks instead of costing a life.
  if (ship.shieldTimer > 0) {
    ship.shieldTimer = 0;
    ship.invuln = 1.2;
    burst(state, ship.x, ship.y, '#4cc9f0', 24, 300);
    addFloat(state, ship.x, ship.y - 24, 'SHIELD DOWN', '#4cc9f0');
    sound.hit();
    return null;
  }
  state.lives -= 1;
  state.combo = 0;
  state.comboTimer = 0;
  ship.invuln = SHIP.invulnerableAfterHit;
  state.shake = 16;
  burst(state, ship.x, ship.y, '#ffd166', 40, 380);
  burst(state, ship.x, ship.y, '#ff4d6d', 24, 300);
  sound.hit();
  if (state.lives <= 0) {
    sound.gameOver();
    return 'gameover';
  }
  return null;
}
