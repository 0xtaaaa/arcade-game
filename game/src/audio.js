'use strict';
/* VOID HARVEST — WebAudio bleeps. No audio files; every sound is synthesized. */
const VHAudio = { ctx: null, muted: false };

/* Created lazily on the first key press or click, so autoplay rules never block. */
function vhAudioUnlock() {
  try {
    if (!VHAudio.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      VHAudio.ctx = new AC();
    }
    if (VHAudio.ctx.state === 'suspended') void VHAudio.ctx.resume();
  } catch (_) { /* audio is decoration; a silent game is still a game */ }
}

function vhBeep(freq, dur, type, vol, slideTo) {
  if (!VHAudio.ctx || VHAudio.muted) return;
  try {
    const t = VHAudio.ctx.currentTime;
    const o = VHAudio.ctx.createOscillator();
    const g = VHAudio.ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(VHAudio.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch (_) { /* ignore */ }
}

/* One named sound each: collect climbs in pitch with the combo, hit growls low. */
function vhSound(name, combo) {
  if (!VHAudio.ctx) return;
  if (name === 'collect') {
    const f = 520 + Math.min(combo || 0, 24) * 22;
    vhBeep(f, 0.09, 'sine', 0.09, f * 1.6);
  } else if (name === 'near') {
    vhBeep(1180, 0.06, 'triangle', 0.07, 1560);
  } else if (name === 'hit') {
    vhBeep(160, 0.28, 'sawtooth', 0.12, 55);
  } else if (name === 'wave') {
    vhBeep(440, 0.09, 'sine', 0.08);
    setTimeout(() => vhBeep(660, 0.09, 'sine', 0.08), 90);
    setTimeout(() => vhBeep(880, 0.14, 'sine', 0.08), 180);
  } else if (name === 'over') {
    vhBeep(330, 0.2, 'triangle', 0.09, 220);
    setTimeout(() => vhBeep(220, 0.34, 'triangle', 0.09, 110), 200);
  } else if (name === 'shield') {
    vhBeep(660, 0.1, 'sine', 0.09, 990);
    setTimeout(() => vhBeep(990, 0.14, 'sine', 0.09, 1320), 100);
  } else if (name === 'absorb') {
    vhBeep(880, 0.12, 'triangle', 0.1, 440);
  } else if (name === 'gold') {
    vhBeep(1040, 0.1, 'sine', 0.1, 1560);
    setTimeout(() => vhBeep(1560, 0.16, 'sine', 0.1, 2080), 90);
  }
}
