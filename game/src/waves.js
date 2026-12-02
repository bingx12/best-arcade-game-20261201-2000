// STARLIGHT SALVAGE — the wave director.
// Each wave is a queue of enemy types, trickled into the field on a timer.
// When the queue is empty and the field is clear, a short breather runs and
// the next wave starts, harder than the last. Every fifth wave a Herald
// (a wave boss) leads the pack.

import { WAVES, VIEW } from './config.js';
import { makeEnemy } from './entities.js';
import { fieldPoint } from './random.js';

export function buildWaveQueue(wave, rng) {
  const queue = [];
  const motes = WAVES.moteBase + WAVES.motePerWave * (wave - 1);
  const drones = WAVES.droneBase + WAVES.dronePerWave * (wave - 1);
  const mines = wave >= 2 ? Math.min(wave - 1, 6) * WAVES.minePerWave : 0;
  if (wave % WAVES.heraldEvery === 0) queue.push('herald');
  for (let i = 0; i < motes; i++) queue.push('mote');
  for (let i = 0; i < drones; i++) queue.push('drone');
  for (let i = 0; i < mines; i++) queue.push('mine');
  // Shuffle so the wave never arrives in one predictable clump.
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  // The herald, when present, always enters first.
  queue.sort((a, b) => (a === 'herald' ? -1 : 0) - (b === 'herald' ? -1 : 0));
  return queue;
}

export function startWave(state, sound) {
  state.wave += 1;
  state.spawnQueue = buildWaveQueue(state.wave, state.rng);
  state.spawnTimer = 0.4;
  state.waveState = 'spawning';
  state.waveBanner = 2.2;
  state.waveBannerText = state.wave % WAVES.heraldEvery === 0
    ? `WAVE ${state.wave} — HERALD INBOUND`
    : `WAVE ${state.wave}`;
  if (sound) sound.waveHorn();
}

export function updateWaves(state, dt) {
  if (state.waveBanner > 0) state.waveBanner -= dt;
  if (state.waveState === 'spawning') {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0 && state.spawnQueue.length > 0) {
      state.spawnTimer = Math.max(0.35, WAVES.spawnInterval - state.wave * 0.04);
      const type = state.spawnQueue.shift();
      // Spawn at a field edge away from the ship, so nothing appears on top of the player.
      let p = fieldPoint(state.rng, state.width, state.height, 40, VIEW.hudHeight);
      let guard = 0;
      while (Math.hypot(p.x - state.ship.x, p.y - state.ship.y) < 220 && guard++ < 8) {
        p = fieldPoint(state.rng, state.width, state.height, 40, VIEW.hudHeight);
      }
      state.enemies.push(makeEnemy(type, p.x, p.y, state.rng));
    }
    if (state.spawnQueue.length === 0) state.waveState = 'fighting';
  } else if (state.waveState === 'fighting') {
    if (state.enemies.length === 0) {
      state.waveState = 'breather';
      state.breatherTimer = WAVES.betweenWaves;
      // Clearing a wave pays a bonus that grows with the wave number.
      const bonus = 100 * state.wave;
      state.score += bonus;
      state.lastWaveBonus = bonus;
    }
  } else if (state.waveState === 'breather') {
    state.breatherTimer -= dt;
    if (state.breatherTimer <= 0) startWave(state, state.sound);
  }
}
