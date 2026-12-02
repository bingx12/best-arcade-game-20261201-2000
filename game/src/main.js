// STARLIGHT SALVAGE — boot, game state and the main loop.
// Owns the single state object every module reads: the mode machine
// (title → playing → paused → game over), the frame loop, and the test hook
// (`window.__game`) the play-tests drive. Update rules live in entities.js
// and waves.js; drawing lives in render.js; this file only wires them.

import { VIEW, SHIP, SHARD } from './config.js';
import { mulberry32 } from './random.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import {
  makeShip,
  updateShip,
  updateBullets,
  updateEnemies,
  updateShards,
  updatePowerups,
  updateParticles,
  resolveCollisions,
} from './entities.js';
import { startWave, updateWaves } from './waves.js';
import { makeStarfield, render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

export function newState() {
  return {
    width: VIEW.width,
    height: VIEW.height,
    hudHeight: VIEW.hudHeight,
    mode: 'title',
    time: 0,
    score: 0,
    best: 0,
    lives: SHIP.startLives,
    wave: 0,
    combo: 0,
    comboTimer: 0,
    kills: 0,
    shotsFired: 0,
    ship: makeShip(VIEW.width / 2, VIEW.height / 2),
    bullets: [],
    enemies: [],
    shards: [],
    powerups: [],
    particles: [],
    floats: [],
    spawnQueue: [],
    spawnTimer: 0,
    waveState: 'idle',
    breatherTimer: 0,
    waveBanner: 0,
    waveBannerText: '',
    lastWaveBonus: 0,
    shake: 0,
    stars: makeStarfield(mulberry32(20261201), 130, VIEW.width, VIEW.height),
    rng: mulberry32((Date.now() % 2147483647) | 1),
    frozen: false,
    sound: null,
  };
}

const state = newState();
state.sound = new SoundBank();
const input = new Input(canvas);

export function startGame() {
  const best = state.best;
  const fresh = newState();
  fresh.best = best;
  fresh.sound = state.sound;
  Object.assign(state, fresh);
  state.mode = 'playing';
  state.sound.unlock();
  state.sound.startMusic();
  startWave(state, state.sound);
}

function update(dt) {
  state.time += dt;
  if (state.mode === 'title') {
    // The title drifts: motes wander behind the card.
    updateEnemies(state, dt);
    updateParticles(state, dt);
    if (input.anyConfirm()) {
      state.sound.unlock();
      startGame();
    }
    return;
  }
  if (state.mode === 'paused') {
    if (input.pausePressed() || input.anyConfirm()) {
      state.mode = 'playing';
    }
    return;
  }
  if (state.mode === 'gameover') {
    updateParticles(state, dt);
    if (input.pressed('KeyR') || input.pressed('Enter')) startGame();
    return;
  }
  // Playing.
  if (input.pausePressed()) {
    state.mode = 'paused';
    return;
  }
  if (input.pressed('KeyM')) state.sound.toggleMute();
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  updateShip(state, dt, input, state.sound);
  updateBullets(state, dt);
  updateEnemies(state, dt);
  updateShards(state, dt);
  updatePowerups(state, dt);
  updateParticles(state, dt);
  updateWaves(state, dt);
  const result = resolveCollisions(state, state.sound);
  if (result === 'gameover') {
    state.mode = 'gameover';
    state.best = Math.max(state.best, state.score);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
  last = now;
  if (!state.frozen) update(dt);
  render(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Screenshot mode: stage a frozen frame from `?shot=<name>` and render it.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot && stageShot(state, shot)) {
  state.frozen = true;
  state.sound = new SoundBank();
}

window.addEventListener('pointerdown', () => state.sound.unlock(), { once: true });
window.addEventListener('keydown', () => state.sound.unlock(), { once: true });

// Test hook: the automated play-tests drive the game through this.
window.__game = {
  state,
  input,
  startGame,
  version: 'starlight-salvage-1.0.0',
};

requestAnimationFrame(frame);
