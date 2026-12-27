// Touch pad, keyboard and Bluetooth controller, all merged into one state per frame.
const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
  KeyZ: 'jump', KeyK: 'jump', Space: 'jump', KeyX: 'fire', KeyJ: 'fire', ShiftLeft: 'lock', ShiftRight: 'lock', KeyL: 'lock',
  Enter: 'start', Escape: 'pause', KeyP: 'pause',
};
const NAMES = ['left', 'right', 'up', 'down', 'jump', 'fire', 'lock', 'start', 'pause'];
const keys = new Set(), tapped = new Set(), pointers = new Map();
let prev = {}, taps = [], padUsed = false, stage, controls;

export function initInput(stageEl, controlsEl, onGesture) {
  stage = stageEl; controls = controlsEl;
  addEventListener('keydown', e => {
    onGesture(); const k = KEYS[e.code]; if (!k || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); if (!e.repeat) { keys.add(k); tapped.add(k); } padUsed = true;
  });
  addEventListener('keyup', e => keys.delete(KEYS[e.code]));
  const down = e => {
    onGesture(); e.preventDefault();
    if (e.pointerType === 'touch') padUsed = false;
    const el = e.target.closest?.('[data-key],#dpad');
    if (el && !controls.hidden) { pointers.set(e.pointerId, { el, x: e.clientX, y: e.clientY }); if (el.dataset.key) tapped.add(el.dataset.key); }
    else {
      const r = stage.getBoundingClientRect();
      taps.push({ x: ((e.clientX - r.left) / r.width) * stage.width, y: ((e.clientY - r.top) / r.height) * stage.height });
    }
  };
  const move = e => {
    const p = pointers.get(e.pointerId); if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (p.el.id === 'dpad') return;
    // Slide a thumb between buttons without lifting it
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-key]');
    if (over && over !== p.el && over.dataset.key !== 'pause') { p.el = over; tapped.add(over.dataset.key); }
  };
  const up = e => { onGesture(); pointers.delete(e.pointerId); };
  addEventListener('pointerdown', down, { passive: false });
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  // Stop iPad Safari from scrolling, zooming or opening the text magnifier mid-game
  for (const t of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
  addEventListener('blur', clearInput);
}
export const touched = () => { padUsed = false; };
export function clearInput() { keys.clear(); pointers.clear(); tapped.clear(); taps = []; }

export function readInput() {
  const s = {}; for (const n of NAMES) s[n] = keys.has(n) || tapped.has(n);
  tapped.clear();
  let stick = null;
  for (const p of pointers.values()) {
    if (p.el.id === 'dpad') {
      const r = p.el.getBoundingClientRect(), dx = p.x - (r.left + r.width / 2), dy = p.y - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) > r.width * 0.09) stick = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
    } else s[p.el.dataset.key] = true;
  }
  if (stick !== null) {
    const a = (stick + 8) % 8;
    if ([7, 0, 1].includes(a)) s.right = true; if ([3, 4, 5].includes(a)) s.left = true;
    if ([1, 2, 3].includes(a)) s.down = true; if ([5, 6, 7].includes(a)) s.up = true;
  }
  for (const g of navigator.getGamepads?.() ?? []) {
    if (!g?.connected) continue;
    const b = i => g.buttons[i]?.pressed, [x = 0, y = 0] = g.axes;
    const now = { left: b(14) || x < -0.4, right: b(15) || x > 0.4, up: b(12) || y < -0.45, down: b(13) || y > 0.45,
      jump: b(0) || b(1), fire: b(2) || b(3) || b(7), lock: b(4) || b(5) || b(6), start: b(9), pause: b(9) };
    for (const n of NAMES) if (now[n]) { s[n] = true; padUsed = true; }
  }
  for (const el of controls.querySelectorAll('[data-key]')) el.classList.toggle('on', s[el.dataset.key]);
  const pad = controls.querySelector('#dpad');
  pad.style.setProperty('--x', (s.right ? 1 : 0) - (s.left ? 1 : 0)); pad.style.setProperty('--y', (s.down ? 1 : 0) - (s.up ? 1 : 0));
  for (const n of NAMES) s[n + 'Pressed'] = s[n] && !prev[n];
  s.tap = taps.shift() ?? null; s.padUsed = padUsed;
  prev = Object.fromEntries(NAMES.map(n => [n, s[n]]));
  return s;
}
