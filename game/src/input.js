// input.js — keyboard and mouse state, in one place.
// Keys: WASD or arrows to move, Shift to sprint, Space (or J) to pass,
// Enter (or K) to shoot, mouse click to shoot toward the pointer.
// Enter / click also start the match from the title screen.

export function createInput() {
  return {
    keys: new Set(),
    mouseX: 640,
    mouseY: 360,
    mouseClicked: false,
    // Edge-triggered presses, consumed once by the game loop.
    pressed: new Set(),
  };
}

const KEY_ALIASES = {
  ' ': 'pass',
  j: 'pass',
  Enter: 'shoot',
  k: 'shoot',
  Shift: 'sprint',
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
    }
    if (!e.repeat) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    input.keys.delete(k);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * 1280;
    input.mouseY = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * 1280;
    input.mouseY = ((e.clientY - r.top) / r.height) * 720;
    input.mouseClicked = true;
  });
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  const k = input.keys;
  if (k.has('a') || k.has('ArrowLeft')) x -= 1;
  if (k.has('d') || k.has('ArrowRight')) x += 1;
  if (k.has('w') || k.has('ArrowUp')) y -= 1;
  if (k.has('s') || k.has('ArrowDown')) y += 1;
  return { x, y };
}

export function actionPressed(input, action) {
  for (const k of input.pressed) {
    if (KEY_ALIASES[k] === action) return true;
  }
  return false;
}

export function anyStartPressed(input) {
  return input.pressed.size > 0 || input.mouseClicked;
}

export function endFrame(input) {
  input.pressed.clear();
  input.mouseClicked = false;
}
