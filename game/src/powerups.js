'use strict';
/* VOID HARVEST — power-ups: shield pickups that save one life. */

/* A cyan hex shield pickup: slow, bobbing, worth grabbing before a wave peaks. */
function vhMakeShieldPickup(rng) {
  const cx = VH.W / 2, cy = (VH.HUD_H + VH.H) / 2;
  return {
    kind: 'shield', x: cx + (rng() - 0.5) * 500, y: cy + (rng() - 0.5) * 300,
    vx: (rng() - 0.5) * 24, vy: (rng() - 0.5) * 24,
    r: 14, t: 0, pulse: rng() * 6.2832
  };
}

function vhUpdateShieldPickup(pk, dt) {
  pk.t += dt;
  pk.pulse += dt * 3;
  pk.x += pk.vx * dt + Math.sin(pk.t * 1.4) * 10 * dt;
  pk.y += pk.vy * dt + Math.cos(pk.t * 1.1) * 10 * dt;
  pk.x = vhClamp(pk.x, 40, VH.W - 40);
  pk.y = vhClamp(pk.y, VH.HUD_H + 40, VH.H - 40);
}

/* Grabbing a shield arms it for VH.SHIELD_S seconds; it eats the next hit. */
function vhCollectShield(w, pk) {
  w.shieldT = VH.SHIELD_S;
  vhBurstParticles(w, pk.x, pk.y, VH.COLOURS.shield, 16, 200);
  vhAddFloat(w, pk.x, pk.y - 16, 'SHIELD UP!', VH.COLOURS.shield, 22);
  vhSound('shield');
}

/* A shielded hit costs the shield, not a life and not the combo. */
function vhShieldAbsorb(w, sh) {
  w.shieldT = 0;
  w.stats.shieldsUsed++;
  w.deathFlash = 0.4;
  w.deathReason = 'SHIELD SAVED YOU';
  w.shake = 8;
  vhBurstParticles(w, w.player.x, w.player.y, VH.COLOURS.shield, 30, 300);
  vhAddFloat(w, w.player.x, w.player.y - 30, 'SHIELD SAVED YOU', VH.COLOURS.shield, 22);
  vhSound('absorb');
  w.player.invuln = VH.INVULN_S;
}
