// STARLIGHT SALVAGE — deterministic screenshot staging.
// `?shot=<name>` builds a real game state (the same objects the live game
// updates) and freezes it, so a screenshot is a render of the game's own
// code at a chosen moment: title, mid-wave play, herald wave, game over.
// Nothing here draws pixels by hand; render.js does all of it.

import { makeEnemy, makeShard, makePowerup, burst } from './entities.js';
import { mulberry32, range } from './random.js';

function seedField(state, seed, wave, score, lives, combo) {
  state.rng = mulberry32(seed);
  state.mode = 'playing';
  state.score = score;
  state.wave = wave;
  state.lives = lives;
  state.combo = combo;
  state.comboTimer = 2.4;
  state.waveState = 'fighting';
  state.spawnQueue = [];
  state.time = 12.5;
  state.shake = 0;
  state.enemies = [];
  state.bullets = [];
  state.shards = [];
  state.powerups = [];
  state.particles = [];
  state.floats = [];
  state.ship.x = state.width / 2 - 120;
  state.ship.y = state.height / 2 + 60;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = -0.4;
  state.ship.invuln = 0;
  state.ship.dashTimer = 0;
  state.ship.dashCooldown = 0;
  state.ship.thrusting = false;
  state.ship.spreadTimer = 0;
  state.ship.shieldTimer = 0;
  state.ship.magnetTimer = 0;
}

export function stageShot(state, name) {
  const rng = mulberry32(1337);
  if (name === 'title') {
    state.mode = 'title';
    state.time = 4.2;
    state.best = 12480;
    // A quiet drift of shards and motes behind the title card.
    for (let i = 0; i < 6; i++) {
      state.shards.push(makeShard(range(rng, 120, state.width - 120), range(rng, 180, state.height - 120)));
    }
    for (let i = 0; i < 4; i++) {
      state.enemies.push(makeEnemy('mote', range(rng, 100, state.width - 100), range(rng, 200, state.height - 100), rng));
    }
    return true;
  }
  if (name === 'play') {
    seedField(state, 42, 3, 2450, 3, 5);
    state.ship.spreadTimer = 6;
    for (let i = 0; i < 5; i++) {
      state.enemies.push(makeEnemy('mote', range(rng, 500, 1150), range(rng, 120, 620), rng));
    }
    for (let i = 0; i < 2; i++) {
      state.enemies.push(makeEnemy('drone', range(rng, 700, 1150), range(rng, 120, 500), rng));
    }
    state.enemies.push(makeEnemy('mine', 980, 300, rng));
    for (let i = 0; i < 7; i++) {
      state.shards.push(makeShard(range(rng, 300, 1150), range(rng, 150, 620)));
    }
    state.powerups.push(makePowerup(820, 420, 'shield'));
    // Bullets mid-flight toward the pack.
    for (let i = 0; i < 4; i++) {
      state.bullets.push({ x: state.ship.x + 90 + i * 46, y: state.ship.y - 24 + i * 8, vx: 640, vy: 0, r: 4, life: 1 });
    }
    burst(state, 900, 260, '#ff5d8f', 16, 240);
    state.floats.push({ x: 900, y: 230, text: '+150', color: '#eaf6ff', life: 0.8, maxLife: 1 });
    state.floats.push({ x: 640, y: 300, text: '+125', color: '#7ef9ff', life: 0.8, maxLife: 1 });
    return true;
  }
  if (name === 'wave') {
    seedField(state, 99, 5, 12300, 2, 8);
    state.waveBanner = 1.6;
    state.waveBannerText = 'WAVE 5 — HERALD INBOUND';
    state.ship.shieldTimer = 8;
    const herald = makeEnemy('herald', 950, 280, rng);
    herald.hp = 14;
    state.enemies.push(herald);
    for (let i = 0; i < 6; i++) {
      state.enemies.push(makeEnemy('mote', range(rng, 650, 1200), range(rng, 120, 620), rng));
    }
    for (let i = 0; i < 3; i++) {
      state.enemies.push(makeEnemy('drone', range(rng, 700, 1150), range(rng, 150, 550), rng));
    }
    state.enemies.push(makeEnemy('mine', 700, 520, rng));
    for (let i = 0; i < 9; i++) {
      state.shards.push(makeShard(range(rng, 300, 1150), range(rng, 150, 620)));
    }
    for (let i = 0; i < 5; i++) {
      state.bullets.push({ x: state.ship.x + 90 + i * 40, y: state.ship.y - 30 + i * 12, vx: 640, vy: 0, r: 4, life: 1 });
    }
    burst(state, 950, 280, '#ff2e63', 24, 300);
    state.floats.push({ x: 950, y: 200, text: '+1000', color: '#ffd166', life: 0.9, maxLife: 1 });
    return true;
  }
  if (name === 'gameover') {
    seedField(state, 7, 7, 8750, 0, 0);
    state.mode = 'gameover';
    state.best = 8750;
    state.kills = 63;
    state.time = 30.0;
    for (let i = 0; i < 4; i++) {
      state.enemies.push(makeEnemy('mote', range(rng, 500, 1150), range(rng, 150, 620), rng));
    }
    for (let i = 0; i < 5; i++) {
      state.shards.push(makeShard(range(rng, 300, 1150), range(rng, 150, 620)));
    }
    burst(state, state.width / 2, state.height / 2 + 40, '#ffd166', 30, 320);
    return true;
  }
  return false;
}
