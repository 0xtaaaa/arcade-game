'use strict';
/* VOID HARVEST — world state: waves, spawning, scoring, combo, lives, death. */

function vhNewWorld(seed) {
  return {
    seed,
    rng: vhMulberry32(seed),
    state: 'title', /* title | playing | paused | over */
    time: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    lives: VH.START_LIVES,
    wave: 1,
    waveQuota: vhWaveQuota(1),
    waveCollected: 0,
    player: { x: VH.W / 2, y: VH.H / 2 + 40, r: VH.PLAYER_R, angle: -Math.PI / 2, invuln: 0, alive: true, trail: [] },
    spores: [],
    shards: [],
    pickups: [],
    shieldT: 0,
    particles: [],
    floats: [],
    spawnSporeT: 0,
    spawnShardT: 0.8,
    spawnShieldT: 5,
    patternT: 6,
    deathFlash: 0,
    deathReason: '',
    shake: 0,
    banner: '',
    bannerSub: '',
    bannerT: 0,
    autopilot: false,
    shotMode: false,
    stats: { collected: 0, nearMisses: 0, wavesCleared: 0, golden: 0, shieldsUsed: 0 }
  };
}

function vhWaveQuota(wave) { return 6 + wave * 2; }

/* Combo multiplier: every 4 spores without a hit raises it, up to x8. */
function vhMultiplier(world) {
  return Math.min(1 + Math.floor(world.combo / VH.COMBO_STEP), VH.COMBO_MAX);
}

function vhStartGame(w) {
  const seed = w.seed;
  const fresh = vhNewWorld(seed);
  Object.assign(w, fresh);
  w.state = 'playing';
  w.banner = 'WAVE 1';
  w.bannerSub = 'HARVEST THE SPORES — DODGE THE SHARDS';
  w.bannerT = 2.2;
  vhAudioUnlock();
  for (let i = 0; i < 5; i++) w.spores.push(vhMakeSpore(w.rng, 1));
  for (let i = 0; i < 2; i++) w.shards.push(vhMakeShard(w.rng, 1));
}

function vhNextWave(w) {
  w.wave++;
  w.waveCollected = 0;
  w.waveQuota = vhWaveQuota(w.wave);
  w.stats.wavesCleared++;
  w.banner = 'WAVE ' + w.wave;
  w.bannerSub = w.wave >= 4 ? 'SEEKERS HUNT — BRUTES BLOCK THE WAY' : w.wave >= 3 ? 'FASTER SHARDS — SEEKERS HUNT' : 'MORE SHARDS — FASTER DRIFT';
  w.bannerT = 2.2;
  vhSound('wave');
  /* Every wave drops one shield pickup: grab it before the wave peaks. */
  if (w.pickups.length < 1) w.pickups.push(vhMakeShieldPickup(w.rng));
  if (w.wave >= 3) vhSpawnSpiral(w);
  else vhSpawnSporeRing(w, 6);
}

/* A ring of spores that greets a new wave. */
function vhSpawnSporeRing(w, n) {
  const cx = VH.W / 2, cy = (VH.HUD_H + VH.H) / 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832;
    const s = vhMakeSpore(w.rng, w.wave);
    s.x = cx + Math.cos(a) * 180;
    s.y = cy + Math.sin(a) * 140;
    s.vx = Math.cos(a) * 20;
    s.vy = Math.sin(a) * 20;
    w.spores.push(s);
  }
}

/* A spiral of spores, the wave-3-and-up greeting. */
function vhSpawnSpiral(w) {
  const cx = VH.W / 2, cy = (VH.HUD_H + VH.H) / 2;
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7, r = 60 + i * 26;
    const s = vhMakeSpore(w.rng, w.wave);
    s.x = vhClamp(cx + Math.cos(a) * r, 30, VH.W - 30);
    s.y = vhClamp(cy + Math.sin(a) * r, VH.HUD_H + 30, VH.H - 30);
    s.vx = Math.cos(a + 1.57) * 24;
    s.vy = Math.sin(a + 1.57) * 24;
    w.spores.push(s);
  }
}

/* A burst of shards fired in from the edges, the wave-2-and-up pattern. */
function vhSpawnShardBurst(w, n) {
  for (let i = 0; i < n; i++) w.shards.push(vhMakeShard(w.rng, w.wave));
}

function vhCollectSpore(w, s) {
  w.combo++;
  if (w.combo > w.bestCombo) w.bestCombo = w.combo;
  const mult = vhMultiplier(w);
  /* Golden spores pay 5x and ring a high chime. */
  const golden = s.kind === 'golden';
  const pts = (golden ? VH.GOLDEN_VALUE : VH.SPORE_VALUE) * mult;
  w.score += pts;
  w.waveCollected++;
  w.stats.collected++;
  if (golden) w.stats.golden++;
  vhBurstParticles(w, s.x, s.y, golden ? VH.COLOURS.golden : VH.COLOURS.spore, golden ? 16 : 10, golden ? 220 : 160);
  vhAddFloat(w, s.x, s.y - 14, (golden ? 'GOLD +' : '+') + pts, golden ? VH.COLOURS.golden : VH.COLOURS.spore, golden ? 24 : 20);
  if (w.combo > 0 && w.combo % VH.COMBO_STEP === 0) {
    vhAddFloat(w, s.x, s.y - 40, 'COMBO x' + mult, VH.COLOURS.gold, 24);
  }
  vhSound(golden ? 'gold' : 'collect', w.combo);
  if (w.waveCollected >= w.waveQuota) vhNextWave(w);
}

/* A shard that whizzes past without touching pays bonus points: risk pays. */
function vhNearMiss(w, sh) {
  const pts = VH.NEAR_MISS_VALUE * vhMultiplier(w);
  w.score += pts;
  w.stats.nearMisses++;
  vhAddFloat(w, w.player.x, w.player.y - 28, 'NEAR MISS +' + pts, VH.COLOURS.gold, 20);
  vhSound('near');
}

function vhHitShard(w, sh) {
  /* A live shield eats the hit instead of a life. */
  if (w.shieldT > 0) {
    vhShieldAbsorb(w, sh);
    return;
  }
  w.lives--;
  w.combo = 0;
  w.deathFlash = 1;
  w.deathReason = sh.kind === 'seeker' ? 'SEEKER GOT YOU' : sh.kind === 'brute' ? 'BRUTE CRUSHED YOU' : 'SHARD HIT';
  w.shake = 14;
  vhBurstParticles(w, w.player.x, w.player.y, VH.COLOURS.shard, 26, 260);
  vhBurstParticles(w, w.player.x, w.player.y, VH.COLOURS.player, 12, 180);
  vhSound('hit');
  /* Mercy: clear the shards crowding the player so the next life is fair. */
  w.shards = w.shards.filter((s) => vhDist2(s.x, s.y, w.player.x, w.player.y) > 200 * 200);
  if (w.lives <= 0) {
    w.state = 'over';
    w.player.alive = false;
    w.bannerT = 0;
    vhSound('over');
  } else {
    w.player.invuln = VH.INVULN_S;
  }
}

/* Screenshot autopilot: chase the nearest spore, shy away from near shards. */
function vhAutopilot(w) {
  const p = w.player;
  let ax = 0, ay = 0, bd = 1e18, tx = p.x, ty = p.y, seek = false;
  for (const s of w.spores) {
    const d = vhDist2(p.x, p.y, s.x, s.y);
    if (d < bd) { bd = d; tx = s.x; ty = s.y; seek = true; }
  }
  if (seek) {
    const d = Math.sqrt(bd) || 1;
    ax = (tx - p.x) / d;
    ay = (ty - p.y) / d;
  }
  for (const sh of w.shards) {
    const dx = p.x - sh.x, dy = p.y - sh.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 150) {
      const f = ((150 - d) / 150) * 1.8;
      ax += (dx / d) * f;
      ay += (dy / d) * f;
    }
  }
  if (p.x < 80) ax += 0.8;
  if (p.x > VH.W - 80) ax -= 0.8;
  if (p.y < VH.HUD_H + 80) ay += 0.8;
  if (p.y > VH.H - 80) ay -= 0.8;
  const m = Math.hypot(ax, ay) || 1;
  return { x: ax / m, y: ay / m };
}

function vhUpdateWorld(w, dt) {
  w.time += dt;
  for (let i = w.particles.length - 1; i >= 0; i--) {
    const pt = w.particles[i];
    pt.life += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.98;
    pt.vy *= 0.98;
    if (pt.life >= pt.max) w.particles.splice(i, 1);
  }
  for (let i = w.floats.length - 1; i >= 0; i--) {
    const f = w.floats[i];
    f.life += dt;
    f.y -= 36 * dt;
    if (f.life >= f.max) w.floats.splice(i, 1);
  }
  if (w.bannerT > 0) w.bannerT -= dt;
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 30);
  if (w.deathFlash > 0) w.deathFlash = Math.max(0, w.deathFlash - dt * 1.1);

  /* Title screen: ambient drift, nothing can hurt you. */
  if (w.state === 'title') {
    for (const s of w.spores) vhUpdateSpore(s, dt);
    for (const sh of w.shards) vhUpdateShard(sh, dt, w);
    w.spores = w.spores.filter((s) => !vhOffScreen(s, 80));
    w.shards = w.shards.filter((s) => !vhOffScreen(s, 80));
    if (w.spores.length < 5) w.spores.push(vhMakeSpore(w.rng, 1));
    if (w.shards.length < 2) w.shards.push(vhMakeShard(w.rng, 1));
    return;
  }
  if (w.state !== 'playing') return;

  const p = w.player;
  if (p.invuln > 0) p.invuln -= dt;
  if (w.shieldT > 0) w.shieldT -= dt;

  /* Movement: keys (or autopilot) apply the same frame they are read. */
  let mx = 0, my = 0;
  if (w.autopilot) {
    const v = vhAutopilot(w);
    mx = v.x; my = v.y;
  } else {
    const v = vhInputVector();
    mx = v.x; my = v.y;
  }
  p.x = vhClamp(p.x + mx * VH.PLAYER_SPEED * dt, 18, VH.W - 18);
  p.y = vhClamp(p.y + my * VH.PLAYER_SPEED * dt, VH.HUD_H + 18, VH.H - 18);
  if (mx || my) p.angle = Math.atan2(my, mx);
  /* A short fading trail so motion reads at a glance. */
  p.trail.push({ x: p.x, y: p.y });
  if (p.trail.length > 14) p.trail.shift();

  /* Spawning: waves raise the pace and the shard count. */
  w.spawnSporeT -= dt;
  if (w.spawnSporeT <= 0 && w.spores.length < 14) {
    w.spores.push(vhMakeSpore(w.rng, w.wave));
    w.spawnSporeT = Math.max(0.4, 1.15 - w.wave * 0.09) * (0.75 + w.rng() * 0.5);
  }
  w.spawnShardT -= dt;
  const maxShards = 3 + w.wave;
  if (w.spawnShardT <= 0 && w.shards.length < maxShards) {
    w.shards.push(vhMakeShard(w.rng, w.wave));
    w.spawnShardT = Math.max(0.55, 1.7 - w.wave * 0.13) * (0.8 + w.rng() * 0.4);
  }
  /* A shield pickup drifts in now and then when none is on screen. */
  w.spawnShieldT -= dt;
  if (w.spawnShieldT <= 0 && w.pickups.length < 1 && w.shieldT <= 0) {
    w.pickups.push(vhMakeShieldPickup(w.rng));
    w.spawnShieldT = 9 + w.rng() * 6;
  }
  w.patternT -= dt;
  if (w.patternT <= 0) {
    w.patternT = 7 + w.rng() * 4;
    if (w.wave >= 2) vhSpawnShardBurst(w, 2 + Math.min(4, w.wave));
    else vhSpawnSporeRing(w, 6);
  }

  for (const s of w.spores) vhUpdateSpore(s, dt);
  for (const sh of w.shards) vhUpdateShard(sh, dt, w);
  for (const pk of w.pickups) vhUpdateShieldPickup(pk, dt);
  w.spores = w.spores.filter((s) => !vhOffScreen(s, 70));
  w.shards = w.shards.filter((s) => !vhOffScreen(s, 70));

  /* Collect shield pickups. */
  for (let i = w.pickups.length - 1; i >= 0; i--) {
    const pk = w.pickups[i];
    const rr = p.r + pk.r + 4;
    if (vhDist2(p.x, p.y, pk.x, pk.y) < rr * rr) {
      w.pickups.splice(i, 1);
      vhCollectShield(w, pk);
    }
  }

  /* Collect spores. */
  for (let i = w.spores.length - 1; i >= 0; i--) {
    const s = w.spores[i];
    const rr = p.r + s.r;
    if (vhDist2(p.x, p.y, s.x, s.y) < rr * rr) {
      w.spores.splice(i, 1);
      vhCollectSpore(w, s);
    }
  }

  /* Shard hits, and near misses while the player is vulnerable. */
  if (p.invuln <= 0) {
    for (let i = w.shards.length - 1; i >= 0; i--) {
      const sh = w.shards[i];
      const rr = p.r + sh.r - 2;
      if (vhDist2(p.x, p.y, sh.x, sh.y) < rr * rr) {
        w.shards.splice(i, 1);
        vhHitShard(w, sh);
        break;
      }
    }
    if (w.state === 'playing') {
      for (const sh of w.shards) {
        if (sh.nearPaid) continue;
        const dx = p.x - sh.x, dy = p.y - sh.y;
        if (vhDist2(p.x, p.y, sh.x, sh.y) < VH.NEAR_MISS_R * VH.NEAR_MISS_R) {
          const rvx = sh.vx - mx * VH.PLAYER_SPEED;
          const rvy = sh.vy - my * VH.PLAYER_SPEED;
          if (dx * rvx + dy * rvy > 0) {
            sh.nearPaid = true;
            vhNearMiss(w, sh);
          }
        }
      }
    }
  }
}
