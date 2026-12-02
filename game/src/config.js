// STARLIGHT SALVAGE — tuning constants and palette.
// One place for every number the game balances on, so a wave, a weapon or a
// colour can be retuned without touching the logic that uses it.

export const VIEW = {
  width: 1280,
  height: 720,
  // Playfield is the full canvas; the HUD lives in the top band.
  hudHeight: 64,
};

export const SHIP = {
  radius: 16,
  accel: 2600,
  maxSpeed: 340,
  drag: 2.6,
  fireInterval: 0.14,
  bulletSpeed: 640,
  bulletRadius: 4,
  dashSpeed: 900,
  dashTime: 0.16,
  dashCooldown: 1.6,
  invulnerableAfterHit: 2.0,
  startLives: 3,
};

export const ENEMIES = {
  // mote: small drifter, worth 50. drone: chaser, worth 100. mine: static
  // hazard, worth 150 when shot, deadly on contact. herald: wave boss.
  mote: { radius: 14, speed: 70, hp: 1, score: 50 },
  drone: { radius: 18, speed: 130, hp: 2, score: 100 },
  mine: { radius: 16, speed: 0, hp: 1, score: 150 },
  herald: { radius: 46, speed: 55, hp: 24, score: 1000 },
};

export const SHARD = {
  radius: 9,
  baseScore: 25,
  // A shard collected while the combo timer is hot pays base * combo.
  comboWindow: 3.0,
  comboMax: 8,
  magnetRadius: 220,
};

export const POWERUP = {
  radius: 13,
  fallSpeed: 60,
  duration: 12,
  dropChance: 0.12,
};

export const WAVES = {
  // Wave n fields this many motes + drones, plus mines from wave 2 on.
  moteBase: 4,
  motePerWave: 2,
  droneBase: 1,
  dronePerWave: 1,
  minePerWave: 1,
  heraldEvery: 5,
  spawnInterval: 0.9,
  betweenWaves: 2.5,
};

export const PALETTE = {
  bgTop: '#070a1c',
  bgBottom: '#0d1030',
  nebulaA: '#1b2a6b',
  nebulaB: '#3d1a5e',
  star: '#cfe6ff',
  ship: '#ffd166',
  shipGlow: '#ff9f1c',
  bullet: '#ffe66d',
  shard: '#7ef9ff',
  shardCore: '#e8feff',
  mote: '#ff5d8f',
  drone: '#b388ff',
  mine: '#ff4d4d',
  herald: '#ff2e63',
  powerSpread: '#ff8c42',
  powerShield: '#4cc9f0',
  powerMagnet: '#80ed99',
  hud: '#eaf6ff',
  hudDim: '#8fa8c8',
  danger: '#ff4d6d',
  gold: '#ffd166',
};

export const AUDIO = {
  master: 0.35,
  musicBpm: 112,
};
