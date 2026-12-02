'use strict';
/* VOID HARVEST — configuration: arena, colours, tuning, seeded random. */
const VH = {
  W: 1280,
  H: 720,
  HUD_H: 64,
  PLAYER_R: 14,
  PLAYER_SPEED: 430,
  SPORE_R: 10,
  SHARD_R: 13,
  SPORE_VALUE: 10,
  GOLDEN_VALUE: 50,
  NEAR_MISS_VALUE: 25,
  NEAR_MISS_R: 58,
  SHIELD_S: 8,
  START_LIVES: 3,
  INVULN_S: 1.6,
  COMBO_STEP: 4,
  COMBO_MAX: 8,
  COLOURS: {
    bg: '#05070f',
    spore: '#39ff88',
    sporeCore: '#c8ffe2',
    golden: '#ffd23d',
    goldenCore: '#fff6c8',
    shard: '#ff3355',
    shardCore: '#ffd7de',
    seeker: '#c44dff',
    seekerCore: '#f0d6ff',
    brute: '#ff7a1a',
    bruteCore: '#ffe0c2',
    shield: '#7dfff2',
    shieldCore: '#ffffff',
    player: '#33e0ff',
    playerCore: '#e6fbff',
    flame: '#ff9a3d',
    text: '#e8f6ff',
    dim: '#7fa8c9',
    gold: '#ffd23d'
  }
};

/* Deterministic PRNG (mulberry32) so screenshot states reproduce exactly. */
function vhMulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function vhClamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function vhDist2(ax, ay, bx, by) {
  const dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
}
