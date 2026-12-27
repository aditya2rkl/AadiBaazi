// Loaded first inside every borrowed game. It lets the cartridge pause the game,
// press its keys and control its sound, without rewriting the game itself.
(() => {
  const fixed = document.currentScript.dataset.fixed !== undefined; // step exactly 1/60 s per frame
  const realRAF = window.requestAnimationFrame.bind(window), realNow = performance.now.bind(performance);
  let frozen = false, muted = false, offset = 0, frozeAt = 0, clock = realNow(), lastFrame = -1e9, queue = new Map(), id = 0, waiting = false;
  const now = () => (fixed ? clock : (frozen ? frozeAt : realNow()) - offset);
  performance.now = now;
  function pump() { if (!waiting && !frozen && queue.size) { waiting = true; realRAF(run); } }
  function run(t) {
    waiting = false;
    if (frozen) return;
    if (fixed) { if (t - lastFrame < 15) { pump(); return; } lastFrame = t; clock += 1000 / 60; }
    const batch = queue; queue = new Map();
    const time = fixed ? clock : t - offset;
    for (const f of batch.values()) f(time);
    pump();
  }
  window.requestAnimationFrame = f => { queue.set(++id, f); pump(); return id; };
  window.cancelAnimationFrame = n => queue.delete(n);

  const contexts = [], Real = window.AudioContext || window.webkitAudioContext;
  const applySound = () => contexts.forEach(c => (frozen || muted ? c.nap() : c.wake()).catch(() => {}));
  if (Real) {
    const Wrapped = function (...a) {
      const c = new Real(...a); c.nap = c.suspend.bind(c); c.wake = c.resume.bind(c);
      c.resume = () => (frozen || muted ? Promise.resolve() : c.wake()); contexts.push(c); return c;
    };
    Wrapped.prototype = Real.prototype; window.AudioContext = window.webkitAudioContext = Wrapped;
  }

  const KEY = { Space: ' ', KeyP: 'p' }, held = new Set();
  function key(type, code) {
    if (type === 'keydown') held.add(code); else held.delete(code);
    (document.body || document).dispatchEvent(new KeyboardEvent(type, { code, key: KEY[code] || code, bubbles: true, cancelable: true }));
  }
  addEventListener('message', e => {
    if (e.source !== parent || !e.data || e.data.to !== 'guest') return;
    const { down = [], up = [], freeze, mute, wake } = e.data;
    if (mute !== undefined) muted = mute;
    if (freeze !== undefined && freeze !== frozen) {
      if (freeze) { [...held].forEach(c => key('keyup', c)); frozeAt = realNow(); frozen = true; }
      else { offset += realNow() - frozeAt; frozen = false; pump(); }
    }
    if (freeze !== undefined || mute !== undefined || wake) applySound();
    down.forEach(c => key('keydown', c)); up.forEach(c => key('keyup', c));
  });
  const tell = what => parent.postMessage({ to: 'cartridge', what }, '*');
  addEventListener('pointerdown', () => { applySound(); tell('touch'); }, true);
  addEventListener('pointerup', applySound, true);
  addEventListener('keydown', e => {
    if (!e.isTrusted) return;
    applySound(); if (e.code === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); tell('pause'); }
  }, true);
  for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
  addEventListener('load', () => tell('ready'));
})();
