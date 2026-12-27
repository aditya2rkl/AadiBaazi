// Starts the cartridge: fixed 60 steps a second, menu first, then whichever game is picked.
import { W, H, text, rect, panel, sheet, sky } from './core/gfx.js';
import { initInput, readInput, clearInput } from './core/input.js';
import { unlockAudio, sleepAudio, tickMusic, playSong, fx } from './core/audio.js';
import { GAMES, SLOTS } from './games/index.js';

const canvas = document.getElementById('screen'), g = canvas.getContext('2d', { alpha: false }), controls = document.getElementById('controls');
g.imageSmoothingEnabled = false;
let scene;

class Menu {
  constructor() { this.t = 0; this.i = 0; this.pic = sheet(W, H); playSong('menu'); }
  update(input) {
    this.t++;
    const n = GAMES.length;
    if (n > 1 && (input.upPressed || input.downPressed)) { this.i = (this.i + (input.downPressed ? 1 : n - 1)) % n; fx('move'); }
    let go = input.startPressed || input.jumpPressed || input.firePressed;
    if (input.tap) {
      const top = Math.floor(this.i / 7) * 7, k = top + Math.floor((input.tap.y - 64) / 18);
      if (input.tap.x > 160 && input.tap.y > 58 && input.tap.y < 200) go = true;
      else if (input.tap.x <= 160 && k >= top && k < Math.min(n, top + 7)) { go = k === this.i; if (!go) { this.i = k; fx('move'); } }
    }
    if (go) { fx('pick'); clearInput(); scene = GAMES[this.i].start(() => { scene = new Menu(); }); }
  }
  draw(g) {
    sky(g, W, H, ['#1a1240', '#3b1f63', '#7a2f72', '#c9484f']);
    for (let i = 0; i < 9; i++) rect(g, '#ff7a4a', 0, 218 - i * i * 1.1, W, 1);
    text(g, 'AADI BAAZI', 160, 14, '#ffd23f', { k: 4, align: 'center', shadow: '#c4303f' });
    panel(g, 12, 58, 142, 142); const top = Math.floor(this.i / 7) * 7;
    GAMES.slice(top, top + 7).forEach((game, k) => {
      const y = 64 + k * 18, sel = top + k === this.i; if (sel) rect(g, this.t % 40 < 24 ? '#ff6b57' : '#e2503f', 14, y, 138, 16);
      text(g, String(top + k + 1).padStart(2, '0'), 20, y + 5, sel ? '#ffe9b0' : '#b48ad0'); text(g, game.title, 40, y + 5, '#fff');
    });
    text(g, `${GAMES.length} OF ${SLOTS} SLOTS FILLED`, 83, 186, '#b48ad0', { align: 'center' });
    const game = GAMES[this.i]; panel(g, 168, 58, 140, 98); game.preview(this.pic[1], this.t);
    g.drawImage(this.pic[0], 20, 80, 280, 116, 168, 70, 140, 58); g.drawImage(this.pic[0], 20, 97, 140, 98, 168, 58, 140, 98);
    text(g, game.kind, 238, 164, '#ffe9b0', { align: 'center' }); text(g, `HIGH ${String(game.hi()).padStart(6, '0')}`, 238, 176, '#ffd23f', { align: 'center' });
    if (this.t % 50 < 34) text(g, 'TAP TO PLAY', 238, 190, '#fff', { align: 'center' });
  }
}

initInput(canvas, controls, unlockAudio);
scene = new Menu();
let last = performance.now(), acc = 0;
const STEP = 1000 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(100, now - last); last = now;
  // Snap to the display when it is close to 60 Hz so motion stays even
  if (Math.abs(acc - STEP) < 1.5) acc = STEP;
  let ran = false;
  while (acc >= STEP) {
    const input = readInput(); scene.update(input); acc -= STEP; ran = true;
    const hide = !scene.playing; if (controls.hidden !== hide) { controls.hidden = hide; clearInput(); }
    controls.classList.toggle('quiet', input.padUsed);
  }
  if (ran) { scene.draw(g); tickMusic(); }
}
requestAnimationFrame(frame);

document.addEventListener('visibilitychange', () => { if (document.hidden) { scene.pause?.(); clearInput(); sleepAudio(); } else last = performance.now(); });
if (new URLSearchParams(location.search).has('debug')) window.cartridge = { get scene() { return scene; } };
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
