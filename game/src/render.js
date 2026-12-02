'use strict';
/* VOID HARVEST — rendering: neon arena, entities, HUD, overlays. */

let VH_BG = null;

/* The static backdrop (gradient, nebula, stars, grid) is painted once. */
function vhBuildBackground() {
  const c = document.createElement('canvas');
  c.width = VH.W;
  c.height = VH.H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, VH.H);
  grad.addColorStop(0, '#070b1d');
  grad.addColorStop(0.55, '#05070f');
  grad.addColorStop(1, '#0a0618');
  g.fillStyle = grad;
  g.fillRect(0, 0, VH.W, VH.H);
  const blobs = [
    ['#123a2e', 300, 180, 260], ['#1d1445', 1000, 140, 300],
    ['#3a0f2a', 1050, 600, 280], ['#0e2a4a', 220, 600, 240]
  ];
  for (const [col, x, y, r] of blobs) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const rng = vhMulberry32(1337);
  for (let i = 0; i < 130; i++) {
    const x = rng() * VH.W, y = rng() * VH.H, r = 0.5 + rng() * 1.4;
    g.fillStyle = 'rgba(200,220,255,' + (0.25 + rng() * 0.55).toFixed(2) + ')';
    g.beginPath();
    g.arc(x, y, r, 0, 6.2832);
    g.fill();
  }
  g.strokeStyle = 'rgba(90,140,255,0.06)';
  g.lineWidth = 1;
  for (let x = 0; x <= VH.W; x += 80) {
    g.beginPath(); g.moveTo(x, VH.HUD_H); g.lineTo(x, VH.H); g.stroke();
  }
  for (let y = VH.HUD_H; y <= VH.H; y += 80) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(VH.W, y); g.stroke();
  }
  g.strokeStyle = 'rgba(51,224,255,0.25)';
  g.beginPath(); g.moveTo(0, VH.HUD_H + 0.5); g.lineTo(VH.W, VH.HUD_H + 0.5); g.stroke();
  VH_BG = c;
}

function vhDrawSpore(ctx, s) {
  const pulse = 1 + Math.sin(s.pulse) * 0.12;
  const golden = s.kind === 'golden';
  const col = golden ? VH.COLOURS.golden : VH.COLOURS.spore;
  const core = golden ? VH.COLOURS.goldenCore : VH.COLOURS.sporeCore;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.shadowColor = col;
  ctx.shadowBlur = golden ? 20 : 14;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(0, 0, s.r * pulse, 0, 6.2832); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(0, 0, s.r * 0.45, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = golden ? 'rgba(255,210,61,0.7)' : 'rgba(57,255,136,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, s.r + 5 + Math.sin(s.pulse * 1.3) * 2, 0, 6.2832); ctx.stroke();
  if (golden) {
    /* A star mark so gold reads at a glance, even shrunk. */
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(0, -5); ctx.lineTo(1.5, -1.5); ctx.lineTo(5, -1.5); ctx.lineTo(2.4, 1); ctx.lineTo(3.2, 4.6);
    ctx.lineTo(0, 2.6); ctx.lineTo(-3.2, 4.6); ctx.lineTo(-2.4, 1); ctx.lineTo(-5, -1.5); ctx.lineTo(-1.5, -1.5);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function vhDrawShard(ctx, sh) {
  const col = sh.kind === 'seeker' ? VH.COLOURS.seeker : sh.kind === 'brute' ? VH.COLOURS.brute : VH.COLOURS.shard;
  const core = sh.kind === 'seeker' ? VH.COLOURS.seekerCore : sh.kind === 'brute' ? VH.COLOURS.bruteCore : VH.COLOURS.shardCore;
  ctx.save();
  ctx.translate(sh.x, sh.y);
  ctx.rotate(sh.rot);
  ctx.shadowColor = col;
  ctx.shadowBlur = 16;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(0, -sh.r - 4);
  ctx.lineTo(sh.r * 0.72, -sh.r * 0.2);
  ctx.lineTo(sh.r + 4, 0);
  ctx.lineTo(sh.r * 0.72, sh.r * 0.2);
  ctx.lineTo(0, sh.r + 4);
  ctx.lineTo(-sh.r * 0.72, sh.r * 0.2);
  ctx.lineTo(-sh.r - 4, 0);
  ctx.lineTo(-sh.r * 0.72, -sh.r * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(0, 0, sh.r * 0.32, 0, 6.2832); ctx.fill();
  if (sh.kind === 'seeker') {
    /* Seekers wear a ring: the eye reads "hunts you" instantly. */
    ctx.strokeStyle = 'rgba(196,77,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, sh.r + 7, 0, 6.2832); ctx.stroke();
  }
  ctx.restore();
}

/* A cyan hex shield pickup, glowing so it reads as a prize, not a threat. */
function vhDrawShieldPickup(ctx, pk) {
  const pulse = 1 + Math.sin(pk.pulse) * 0.1;
  ctx.save();
  ctx.translate(pk.x, pk.y);
  ctx.shadowColor = VH.COLOURS.shield;
  ctx.shadowBlur = 18;
  ctx.fillStyle = VH.COLOURS.shield;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.2832 + Math.PI / 6;
    const x = Math.cos(a) * pk.r * pulse, y = Math.sin(a) * pk.r * pulse;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = VH.COLOURS.shieldCore;
  ctx.beginPath(); ctx.arc(0, 0, pk.r * 0.3, 0, 6.2832); ctx.fill();
  ctx.restore();
}

function vhDrawPlayer(w, ctx) {
  const p = w.player;
  if (!p.alive) return;
  if (p.invuln > 0 && Math.floor(w.time * 12) % 2 === 0) return; /* blink while invulnerable */
  const ang = w.state === 'title' ? -Math.PI / 2 : p.angle;
  const bob = w.state === 'title' ? Math.sin(w.time * 2) * 6 : 0;
  const y = w.state === 'title' ? 520 : p.y;
  const x = w.state === 'title' ? VH.W / 2 : p.x;
  /* Fading trail so motion reads at a glance. */
  if (w.state === 'playing' && p.trail.length > 2) {
    for (let i = 0; i < p.trail.length; i++) {
      const t = p.trail[i];
      const a = (i / p.trail.length) * 0.35;
      ctx.fillStyle = 'rgba(51,224,255,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(t.x, t.y, 3 + (i / p.trail.length) * 5, 0, 6.2832);
      ctx.fill();
    }
  }
  /* A live shield wears a bright ring around the ship. */
  if (w.shieldT > 0) {
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.strokeStyle = 'rgba(125,255,242,0.9)';
    ctx.shadowColor = VH.COLOURS.shield;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 30 + Math.sin(w.time * 5) * 2, 0, 6.2832); ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(ang);
  ctx.shadowColor = VH.COLOURS.player;
  ctx.shadowBlur = 18;
  const fl = 10 + Math.sin(w.time * 30) * 4;
  ctx.fillStyle = VH.COLOURS.flame;
  ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-10 - fl, 0); ctx.lineTo(-10, -6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = VH.COLOURS.player;
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, 11); ctx.lineTo(-6, 0); ctx.lineTo(-12, -11); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = VH.COLOURS.playerCore;
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, 5); ctx.lineTo(-6, -5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function vhHeart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 24, s / 24);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-12, -2, -7, -11, 0, -5);
  ctx.bezierCurveTo(7, -11, 12, -2, 0, 8);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ff4d6d';
    ctx.shadowColor = '#ff4d6d';
    ctx.shadowBlur = 8;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(127,168,201,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/* HUD: wave top-left, score top-centre, lives top-right, combo under the score. */
function vhDrawHUD(w, ctx) {
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = VH.COLOURS.text;
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WAVE ' + w.wave, 24, 40);
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = VH.COLOURS.dim;
  ctx.fillText('SPORES ' + w.waveCollected + '/' + w.waveQuota, 24, 60);

  ctx.textAlign = 'center';
  ctx.fillStyle = VH.COLOURS.dim;
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('S C O R E', VH.W / 2, 24);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(51,224,255,0.8)';
  ctx.shadowBlur = 12;
  ctx.font = '700 40px "Courier New", monospace';
  ctx.fillText(String(w.score).padStart(6, '0'), VH.W / 2, 58);
  ctx.shadowBlur = 0;
  if (w.combo >= 2) {
    ctx.fillStyle = VH.COLOURS.gold;
    ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('COMBO x' + vhMultiplier(w) + '  (' + w.combo + ')', VH.W / 2, 88);
  }

  for (let i = 0; i < VH.START_LIVES; i++) {
    vhHeart(ctx, VH.W - 34 - i * 34, 34, 24, i < w.lives);
  }
  /* A live shield shows as a hex badge with its seconds left. */
  if (w.shieldT > 0) {
    const sx = VH.W - 34 - VH.START_LIVES * 34 - 16;
    ctx.save();
    ctx.translate(sx, 34);
    ctx.fillStyle = VH.COLOURS.shield;
    ctx.shadowColor = VH.COLOURS.shield;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.2832 + Math.PI / 6;
      const x = Math.cos(a) * 11, y = Math.sin(a) * 11;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
    ctx.fillStyle = VH.COLOURS.shield;
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(Math.ceil(w.shieldT) + 's', sx - 16, 40);
  }
}

function vhDrawBanner(w, ctx) {
  if (w.bannerT <= 0) return;
  const a = Math.min(1, w.bannerT);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(51,224,255,0.9)';
  ctx.shadowBlur = 20;
  ctx.font = '700 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(w.banner, VH.W / 2, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = VH.COLOURS.gold;
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(w.bannerSub, VH.W / 2, 334);
  ctx.restore();
}

function vhDrawDeathFlash(w, ctx) {
  if (w.state !== 'playing' || w.deathFlash <= 0) return;
  const a = w.deathFlash;
  ctx.save();
  ctx.fillStyle = 'rgba(255,40,70,' + (0.10 * a).toFixed(3) + ')';
  ctx.fillRect(0, 0, VH.W, VH.H);
  ctx.strokeStyle = 'rgba(255,51,85,' + (0.8 * a).toFixed(3) + ')';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, VH.W - 10, VH.H - 10);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff3355';
  ctx.shadowColor = '#ff3355';
  ctx.shadowBlur = 24;
  ctx.font = '700 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(w.deathReason + '!', VH.W / 2, 330);
  ctx.shadowBlur = 0;
  ctx.fillStyle = VH.COLOURS.text;
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  const left = w.lives > 0 ? w.lives + (w.lives === 1 ? ' LIFE LEFT' : ' LIVES LEFT') : '';
  ctx.fillText('COMBO LOST' + (left ? ' — ' + left : ''), VH.W / 2, 366);
  ctx.restore();
}

function vhPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,32,0.92)';
  ctx.strokeStyle = 'rgba(51,224,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const r = 14;
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function vhDrawTitle(w, ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,5,12,0.55)';
  ctx.fillRect(0, 0, VH.W, VH.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e6fbff';
  ctx.shadowColor = 'rgba(51,224,255,0.9)';
  ctx.shadowBlur = 28;
  ctx.font = '700 84px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('VOID HARVEST', VH.W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = VH.COLOURS.gold;
  ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('HARVEST THE SPORES. DODGE THE SHARDS.', VH.W / 2, 232);
  ctx.fillStyle = VH.COLOURS.text;
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS — FLY', VH.W / 2, 300);
  ctx.fillText('GREEN SPORES BUILD YOUR COMBO  ·  GOLD SPORES PAY 5x', VH.W / 2, 330);
  ctx.fillText('PURPLE SEEKERS HUNT YOU  ·  ORANGE BRUTES BLOCK THE WAY', VH.W / 2, 360);
  ctx.fillText('GRAB A CYAN SHIELD — IT EATS THE NEXT HIT  ·  NEAR-MISS A SHARD FOR BONUS', VH.W / 2, 390);
  ctx.fillText('3 LIVES  ·  R RESTARTS INSTANTLY  ·  P PAUSES', VH.W / 2, 420);
  const blink = w.shotMode ? 1 : 0.55 + 0.45 * Math.sin(w.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = VH.COLOURS.gold;
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO START', VH.W / 2, 620);
  ctx.restore();
}

function vhDrawPaused(w, ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,5,12,0.6)';
  ctx.fillRect(0, 0, VH.W, VH.H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', VH.W / 2, 340);
  ctx.fillStyle = VH.COLOURS.dim;
  ctx.font = '600 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('P TO RESUME  ·  R TO RESTART', VH.W / 2, 384);
  ctx.restore();
}

function vhDrawGameOver(w, ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,5,12,0.72)';
  ctx.fillRect(0, 0, VH.W, VH.H);
  vhPanel(ctx, VH.W / 2 - 270, 150, 540, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff3355';
  ctx.shadowColor = '#ff3355';
  ctx.shadowBlur = 18;
  ctx.font = '700 56px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', VH.W / 2, 222);
  ctx.shadowBlur = 0;
  ctx.fillStyle = VH.COLOURS.dim;
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', VH.W / 2, 268);
  ctx.fillStyle = VH.COLOURS.gold;
  ctx.shadowColor = 'rgba(255,210,61,0.7)';
  ctx.shadowBlur = 14;
  ctx.font = '700 52px "Courier New", monospace';
  ctx.fillText(String(w.score).padStart(6, '0'), VH.W / 2, 326);
  ctx.shadowBlur = 0;
  ctx.fillStyle = VH.COLOURS.text;
  ctx.font = '600 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('BEST COMBO  x' + Math.min(1 + Math.floor(w.bestCombo / VH.COMBO_STEP), VH.COMBO_MAX) + '  (' + w.bestCombo + ' SPORES)', VH.W / 2, 372);
  ctx.fillText('WAVES CLEARED  ' + w.stats.wavesCleared + '   ·   SPORES HARVESTED  ' + w.stats.collected, VH.W / 2, 404);
  ctx.fillText('GOLDEN  ' + w.stats.golden + '   ·   NEAR MISS  ' + w.stats.nearMisses + '   ·   SHIELDS  ' + w.stats.shieldsUsed, VH.W / 2, 436);
  const blink = w.shotMode ? 1 : 0.55 + 0.45 * Math.sin(w.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = VH.COLOURS.gold;
  ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS R TO RESTART', VH.W / 2, 496);
  ctx.restore();
}

function vhRender(w, ctx) {
  if (!VH_BG) vhBuildBackground();
  ctx.save();
  if (w.state === 'playing' && w.shake > 0) {
    ctx.translate(Math.sin(w.time * 91) * w.shake * 0.5, Math.cos(w.time * 113) * w.shake * 0.5);
  }
  ctx.drawImage(VH_BG, 0, 0);
  for (const s of w.spores) vhDrawSpore(ctx, s);
  for (const sh of w.shards) vhDrawShard(ctx, sh);
  for (const pk of w.pickups) vhDrawShieldPickup(ctx, pk);
  for (const pt of w.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  vhDrawPlayer(w, ctx);
  for (const f of w.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.life / f.max);
    ctx.fillStyle = f.color;
    ctx.font = '700 ' + f.size + 'px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, vhClamp(f.x, 90, VH.W - 90), f.y);
  }
  ctx.globalAlpha = 1;
  vhDrawHUD(w, ctx);
  vhDrawBanner(w, ctx);
  vhDrawDeathFlash(w, ctx);
  if (w.state === 'title') vhDrawTitle(w, ctx);
  else if (w.state === 'paused') vhDrawPaused(w, ctx);
  else if (w.state === 'over') vhDrawGameOver(w, ctx);
  ctx.restore();
}
