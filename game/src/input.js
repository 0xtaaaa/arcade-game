'use strict';
/* VOID HARVEST — keyboard input. A pressed key moves the ship the same frame. */
const VHInput = { up: false, down: false, left: false, right: false };

const VH_KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right'
};

const VH_ACTION_KEYS = new Set(['KeyR', 'KeyP', 'Enter', 'Space']);

function vhInputInit(onAction) {
  addEventListener('keydown', (e) => {
    const dir = VH_KEYS[e.code];
    if (dir) { VHInput[dir] = true; e.preventDefault(); }
    if (VH_ACTION_KEYS.has(e.code)) {
      onAction(e.code);
      if (e.code === 'Space') e.preventDefault();
    }
  });
  addEventListener('keyup', (e) => {
    const dir = VH_KEYS[e.code];
    if (dir) VHInput[dir] = false;
  });
  addEventListener('blur', () => {
    VHInput.up = VHInput.down = VHInput.left = VHInput.right = false;
  });
}

/* Normalised movement vector from the held keys (diagonals stay full speed). */
function vhInputVector() {
  let x = (VHInput.right ? 1 : 0) - (VHInput.left ? 1 : 0);
  let y = (VHInput.down ? 1 : 0) - (VHInput.up ? 1 : 0);
  if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
  return { x, y };
}
