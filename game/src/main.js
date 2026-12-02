'use strict';
/* VOID HARVEST — entry point: canvas, loop, actions. */

let VHWorld = null;
let VHCanvas = null;
let VHctx = null;

function vhOnAction(code) {
  vhAudioUnlock();
  const w = VHWorld;
  if (!w) return;
  if (code === 'KeyR') {
    if (w.state === 'playing' || w.state === 'over' || w.state === 'paused') vhStartGame(w);
  } else if (code === 'KeyP') {
    if (w.state === 'playing') w.state = 'paused';
    else if (w.state === 'paused') w.state = 'playing';
  } else if (code === 'Enter' || code === 'Space') {
    if (w.state === 'title' || w.state === 'over') vhStartGame(w);
  }
}

function vhMain() {
  VHCanvas = document.getElementById('game');
  VHctx = VHCanvas.getContext('2d');
  window.VHWorld = VHWorld = vhNewWorld(vhShotParams().seed);
  window.VHctx = VHctx;
  vhInputInit(vhOnAction);
  addEventListener('pointerdown', () => {
    vhAudioUnlock();
    if (VHWorld.state === 'title') vhStartGame(VHWorld);
  });
  const params = vhShotParams();
  if (params.shot) {
    /* Screenshot mode: build the staged state once, then sit still. */
    vhApplyShot(VHWorld, params.shot);
    vhRender(VHWorld, VHctx);
  } else {
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      vhUpdateWorld(VHWorld, dt);
      vhRender(VHWorld, VHctx);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

document.addEventListener('DOMContentLoaded', vhMain);
