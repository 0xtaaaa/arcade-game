'use strict';
/* VOID HARVEST — deterministic screenshot states (?shot=...&seed=N) and the __drive hook. */

function vhShotParams() {
  const q = new URLSearchParams(location.search);
  const seed = parseInt(q.get('seed') || '20261202', 10);
  return { shot: q.get('shot') || '', seed: Number.isFinite(seed) ? seed : 20261202 };
}

/* Step the simulation n fixed 1/60s steps, without real time passing. */
function vhDrive(world, n) {
  for (let i = 0; i < n; i++) vhUpdateWorld(world, 1 / 60);
}

/* Scatter entities across the arena so a shot frame is already full. */
function vhSeedAmbient(w, nSpores, nShards) {
  for (let i = 0; i < nSpores; i++) {
    const s = vhMakeSpore(w.rng, w.wave);
    s.x = 60 + w.rng() * (VH.W - 120);
    s.y = VH.HUD_H + 60 + w.rng() * (VH.H - VH.HUD_H - 120);
    w.spores.push(s);
  }
  for (let i = 0; i < nShards; i++) {
    const sh = vhMakeShard(w.rng, w.wave);
    sh.x = 60 + w.rng() * (VH.W - 120);
    sh.y = VH.HUD_H + 60 + w.rng() * (VH.H - VH.HUD_H - 120);
    w.shards.push(sh);
  }
}

/* Place one of each new threat and prize where the camera can see them. */
function vhPlaceShowcase(w) {
  const g = vhMakeSpore(w.rng, w.wave);
  g.kind = 'golden';
  g.r = VH.SPORE_R + 3;
  g.x = VH.W * 0.30; g.y = 300;
  w.spores.push(g);
  const sk = vhMakeShard(w.rng, Math.max(3, w.wave));
  sk.kind = 'seeker';
  sk.home = true;
  sk.seek = true;
  sk.r = VH.SHARD_R - 2;
  sk.x = VH.W * 0.68; sk.y = 260;
  w.shards.push(sk);
  const br = vhMakeShard(w.rng, Math.max(4, w.wave));
  br.kind = 'brute';
  br.r = VH.SHARD_R + 8;
  br.x = VH.W * 0.78; br.y = 480;
  w.shards.push(br);
  const pk = vhMakeShieldPickup(w.rng);
  pk.x = VH.W * 0.22; pk.y = 500;
  w.pickups.push(pk);
}

/* After a driven shot, fade any death flash; if the autopilot died, restart and replay. */
function vhSettleShot(w, wave) {
  for (let i = 0; i < 12 && w.deathFlash > 0; i++) vhDrive(w, 30);
  if (w.state !== 'playing') {
    vhStartGame(w);
    w.autopilot = true;
    if (wave > 1) {
      w.wave = wave;
      w.waveQuota = vhWaveQuota(wave);
      w.waveCollected = 3;
      w.banner = 'WAVE ' + wave;
      w.bannerSub = wave >= 4 ? 'SEEKERS HUNT — BRUTES BLOCK THE WAY' : wave >= 3 ? 'FASTER SHARDS — SEEKERS HUNT' : 'MORE SHARDS — FASTER DRIFT';
      w.bannerT = 2.2;
    }
    vhDrive(w, 180);
    for (let i = 0; i < 12 && w.deathFlash > 0; i++) vhDrive(w, 30);
  }
  for (let i = 0; i < 8 && w.score === 0 && w.state === 'playing'; i++) vhDrive(w, 60);
  for (let i = 0; i < 12 && w.deathFlash > 0; i++) vhDrive(w, 30);
}

/* Play a short real game, then force the last life away: a genuine game-over screen. */
function vhForceGameOver(w) {
  if (w.state !== 'playing') {
    vhStartGame(w);
    w.autopilot = true;
    vhDrive(w, 240);
  }
  w.lives = 1;
  w.player.invuln = 0;
  w.player.alive = true;
  for (let k = 0; k < 3 && w.state === 'playing'; k++) {
    const sh = vhMakeShard(w.rng, w.wave);
    sh.x = w.player.x;
    sh.y = w.player.y;
    sh.vx = 0;
    sh.vy = 0;
    sh.nearPaid = true;
    sh.home = false;
    w.shards.push(sh);
    w.player.invuln = 0;
    vhUpdateWorld(w, 1 / 60);
  }
  w.state = 'over';
  w.deathFlash = 0;
  w.shake = 0;
  w.bannerT = 0;
}

function vhApplyShot(world, shot) {
  world.autopilot = false;
  world.shotMode = true;
  if (shot === 'start') {
    world.state = 'title';
    vhSeedAmbient(world, 7, 4);
  } else if (shot === 'play') {
    world.state = 'playing';
    world.autopilot = true;
    world.wave = 3;
    world.waveQuota = vhWaveQuota(3);
    world.waveCollected = 5;
    world.banner = 'WAVE 3';
    world.bannerSub = 'FASTER SHARDS — SEEKERS HUNT';
    world.bannerT = 2.2;
    vhSeedAmbient(world, 13, 8);
    vhPlaceShowcase(world);
    vhDrive(world, 60 * 6);
    vhSettleShot(world, 3);
  } else if (shot === 'wave') {
    world.state = 'playing';
    world.autopilot = true;
    world.wave = 6;
    world.waveQuota = vhWaveQuota(6);
    world.waveCollected = 8;
    world.banner = 'WAVE 6';
    world.bannerSub = 'SEEKERS HUNT — BRUTES BLOCK THE WAY';
    world.bannerT = 2.2;
    vhSeedAmbient(world, 16, 15);
    vhPlaceShowcase(world);
    vhDrive(world, 60 * 4);
    vhSeedAmbient(world, 6, 8);
    vhPlaceShowcase(world);
    vhDrive(world, 30);
    vhSettleShot(world, 6);
    /* Show the shield ring live on the ship for the wave shot. */
    if (world.state === 'playing' && world.shieldT <= 0) world.shieldT = 6;
  } else if (shot === 'end') {
    world.state = 'playing';
    world.autopilot = true;
    vhSeedAmbient(world, 10, 5);
    vhDrive(world, 60 * 6);
    vhForceGameOver(world);
  }
  window.__vhShotReady = true;
}

/* Headless-Chrome hook: step the game deterministically, then render once. */
window.__drive = function (n) {
  const w = window.VHWorld;
  if (!w) return;
  vhDrive(w, Math.max(0, n | 0));
  const ctx = window.VHctx;
  if (ctx) vhRender(w, ctx);
};

/* Read-only state for play-tests. */
window.__vhState = function () {
  const w = window.VHWorld;
  if (!w) return null;
  return {
    state: w.state, score: w.score, lives: w.lives, wave: w.wave,
    combo: w.combo, bestCombo: w.bestCombo,
    spores: w.spores.length, shards: w.shards.length
  };
};
