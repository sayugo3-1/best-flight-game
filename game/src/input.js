// Input keyboard + mouse THERMAL.
// Terbang: A/D atau panah kiri/kanan = bank, W/S atau panah atas/bawah =
// hidung naik/turun, Shift = rem udara, C = kamera, P/Esc = jeda, R = ulang.
// Mouse: gerak mouse mengemudi (bank+pitch), tahan klik kanan / seret untuk
// menoleh kamera, klik untuk semua menu.

export const keys = new Set();
export const mouse = { x: 0, y: 0, down: false, dragX: 0, dragY: 0, steer: false, moved: false };

let clickHandler = null;
let keyHandler = null;

export function onClick(fn) { clickHandler = fn; }
export function onKey(fn) { keyHandler = fn; }

export function attachInput(canvas) {
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
    if (!ev.repeat && keyHandler) keyHandler(k, ev);
    keys.add(k);
  });
  window.addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((ev.clientY - rect.top) / rect.height) * 2 - 1;
    if (mouse.down) {
      mouse.dragX += ev.movementX || 0;
      mouse.dragY += ev.movementY || 0;
    }
    mouse.x = nx; mouse.y = ny; mouse.moved = true;
  });
  canvas.addEventListener('mousedown', (ev) => {
    mouse.down = true;
    mouse.dragX = 0; mouse.dragY = 0;
    mouse.downAt = { x: ev.clientX, y: ev.clientY };
  });
  window.addEventListener('mouseup', (ev) => {
    const wasDown = mouse.down;
    mouse.down = false;
    if (!wasDown || !clickHandler) return;
    const rect = canvas.getBoundingClientRect();
    const moved = mouse.downAt
      ? Math.hypot(ev.clientX - mouse.downAt.x, ev.clientY - mouse.downAt.y) : 0;
    if (moved < 6) {
      clickHandler(
        ((ev.clientX - rect.left) / rect.width),
        ((ev.clientY - rect.top) / rect.height),
      );
    }
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
}

/** Kendali terbang gabungan keyboard + mouse, tiap nilai -1..1. */
export function flightControls() {
  let bank = 0; let pitch = 0;
  if (keys.has('a') || keys.has('arrowleft')) bank -= 1;
  if (keys.has('d') || keys.has('arrowright')) bank += 1;
  if (keys.has('w') || keys.has('arrowup')) pitch += 1;
  if (keys.has('s') || keys.has('arrowdown')) pitch -= 1;
  if (bank === 0 && pitch === 0 && mouse.steer && mouse.moved && !mouse.down) {
    const dead = 0.08;
    if (Math.abs(mouse.x) > dead) bank = Math.max(-1, Math.min(1, mouse.x * 1.5));
    if (Math.abs(mouse.y) > dead) pitch = Math.max(-1, Math.min(1, -mouse.y * 1.3));
  }
  return { bank, pitch, brake: keys.has('shift') };
}
