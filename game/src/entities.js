'use strict';
/* VOID HARVEST — entities: spores, shards, particles and floating score text. */

/* A point just outside one edge of the arena, so things drift in from off-screen. */
function vhSpawnPoint(rng) {
  const side = Math.floor(rng() * 4);
  const m = 30;
  if (side === 0) return { x: -m, y: VH.HUD_H + rng() * (VH.H - VH.HUD_H) };
  if (side === 1) return { x: VH.W + m, y: VH.HUD_H + rng() * (VH.H - VH.HUD_H) };
  if (side === 2) return { x: rng() * VH.W, y: VH.HUD_H - m };
  return { x: rng() * VH.W, y: VH.H + m };
}

/* A green spore: slow, wobbling, worth collecting. Aimed roughly at the arena centre. */
function vhMakeSpore(rng, wave) {
  const p = vhSpawnPoint(rng);
  const cx = VH.W / 2, cy = (VH.HUD_H + VH.H) / 2;
  const ang = Math.atan2(cy - p.y, cx - p.x) + (rng() - 0.5) * 0.9;
  const sp = 30 + rng() * 30 + wave * 3;
  /* One spore in ten is golden: 5x points, a risk worth chasing. */
  const golden = rng() < 0.10;
  return {
    kind: golden ? 'golden' : 'spore', x: p.x, y: p.y,
    vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
    r: golden ? VH.SPORE_R + 3 : VH.SPORE_R,
    wob: rng() * 6.2832, wobAmp: 14 + rng() * 26,
    wobFreq: 1 + rng() * 1.6, t: 0, pulse: rng() * 6.2832
  };
}

/* A red shard: fast, sharp, lethal. Later waves home in on the player a little. */
function vhMakeShard(rng, wave) {
  const p = vhSpawnPoint(rng);
  const cx = VH.W / 2, cy = (VH.HUD_H + VH.H) / 2;
  const ang = Math.atan2(cy - p.y, cx - p.x) + (rng() - 0.5) * 0.7;
  /* Wave 3+: some shards are purple seekers that hunt the player. */
  if (wave >= 3 && rng() < 0.25) {
    const sp = 95 + rng() * 35 + wave * 8;
    return {
      kind: 'seeker', x: p.x, y: p.y,
      vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      r: VH.SHARD_R - 2, rot: rng() * 6.2832, spin: (rng() - 0.5) * 8,
      nearPaid: false, home: true, seek: true, t: 0
    };
  }
  /* Wave 4+: some shards are big orange brutes — slow, huge, impossible to miss. */
  if (wave >= 4 && rng() < 0.22) {
    const sp = 48 + rng() * 22 + wave * 4;
    return {
      kind: 'brute', x: p.x, y: p.y,
      vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      r: VH.SHARD_R + 8, rot: rng() * 6.2832, spin: (rng() - 0.5) * 2,
      nearPaid: false, home: false, seek: false, t: 0
    };
  }
  const sp = 78 + rng() * 46 + wave * 13;
  return {
    kind: 'shard', x: p.x, y: p.y,
    vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
    r: VH.SHARD_R, rot: rng() * 6.2832, spin: (rng() - 0.5) * 6,
    nearPaid: false, home: wave >= 3 && rng() < 0.35, seek: false, t: 0
  };
}

function vhUpdateSpore(s, dt) {
  s.t += dt;
  s.pulse += dt * 3;
  s.x += s.vx * dt + Math.sin(s.t * s.wobFreq + s.wob) * s.wobAmp * dt * 0.35;
  s.y += s.vy * dt + Math.cos(s.t * s.wobFreq * 0.9 + s.wob) * s.wobAmp * dt * 0.35;
}

function vhUpdateShard(sh, dt, world) {
  sh.t += dt;
  sh.rot += sh.spin * dt;
  if (sh.home && world.player.alive) {
    /* Seekers hunt hard; ordinary homing shards only drift toward you. */
    const pull = sh.seek ? 260 : 110;
    const dx = world.player.x - sh.x, dy = world.player.y - sh.y;
    const d = Math.hypot(dx, dy) || 1;
    sh.vx += (dx / d) * pull * dt;
    sh.vy += (dy / d) * pull * dt;
    const sp = Math.hypot(sh.vx, sh.vy), cap = (sh.seek ? 300 : 240) + world.wave * 10;
    if (sp > cap) { sh.vx *= cap / sp; sh.vy *= cap / sp; }
  }
  sh.x += sh.vx * dt;
  sh.y += sh.vy * dt;
}

function vhOffScreen(e, m) {
  return e.x < -m || e.x > VH.W + m || e.y < VH.HUD_H - m || e.y > VH.H + m;
}

/* A short-lived burst of glowing dots, used for pickups and explosions. */
function vhBurstParticles(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * 6.2832;
    const sp = (0.3 + world.rng() * 0.7) * speed;
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0, max: 0.5 + world.rng() * 0.4, color, size: 2 + world.rng() * 3
    });
  }
}

/* Score text that floats up and fades, e.g. "+20" or "NEAR MISS +25". */
function vhAddFloat(world, x, y, text, color, size) {
  world.floats.push({ x, y, text, color, size: size || 20, life: 0, max: 1.0 });
}
