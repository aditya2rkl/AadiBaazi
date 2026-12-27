// Starts the cartridge: fixed 60 steps a second, menu first, then whichever game is picked.
import { W, H, text, rect, panel, sheet, sky } from './core/gfx.js';
import { initInput, readInput, clearInput } from './core/input.js';
import { unlockAudio, sleepAudio, tickMusic, playSong, fx } from './core/audio.js';
import { GAMES, SLOTS } from './games/index.js';

const canvas = document.getElementById('screen'), g = canvas.getContext('2d', { alpha: false }), controls = document.getElementById('controls');
g.imageSmoothingEnabled = false;
let scene;

const open = i => { clearInput(); scene = GAMES[i].start(again => { if (again) open(i); else scene = new Menu(i); }); };

class Menu {
  constructor(i = 0) { this.t = 0; this.i = i; this.credits = false; this.pic = sheet(W, H); playSong('menu'); }
  update(input) {
    this.t++;
    if (this.credits) { if (input.tap || input.startPressed || input.jumpPressed || input.firePressed || input.pausePressed) { this.credits = false; fx('pick'); } return; }
    const n = GAMES.length;
    if (input.upPressed || input.downPressed) { this.i = (this.i + (input.downPressed ? 1 : n - 1)) % n; fx('move'); }
    let go = input.startPressed || input.jumpPressed || input.firePressed;
    if (input.lockPressed) { this.credits = true; fx('pick'); return; }
    if (input.tap) {
      const { x, y } = input.tap, top = Math.floor(this.i / 7) * 7, k = top + Math.floor((y - 64) / 17);
      if (y > 202) { this.credits = true; fx('pick'); return; }
      if (x > 160 && y > 58) go = true;
      else if (x <= 160 && y >= 64 && k < Math.min(n, top + 7)) { go = k === this.i; if (!go) { this.i = k; fx('move'); } }
    }
    if (go) { fx('pick'); open(this.i); }
  }
  draw(g) {
    sky(g, W, H, ['#1a1240', '#3b1f63', '#7a2f72', '#c9484f']);
    if (this.credits) { this.drawCredits(g); return; }
    for (let i = 0; i < 9; i++) rect(g, '#ff7a4a', 0, 218 - i * i * 1.1, W, 1);
    text(g, 'AADI BAAZI', 160, 14, '#ffd23f', { k: 4, align: 'center', shadow: '#c4303f' });
    panel(g, 12, 58, 142, 142); const top = Math.floor(this.i / 7) * 7;
    GAMES.slice(top, top + 7).forEach((game, k) => {
      const y = 64 + k * 17, sel = top + k === this.i; if (sel) rect(g, this.t % 40 < 24 ? '#ff6b57' : '#e2503f', 14, y, 138, 15);
      text(g, String(top + k + 1).padStart(2, '0'), 20, y + 4, sel ? '#ffe9b0' : '#b48ad0'); text(g, game.title, 40, y + 4, '#fff');
    });
    text(g, `${GAMES.length} OF ${SLOTS} SLOTS FILLED`, 83, 188, '#b48ad0', { align: 'center' });
    const game = GAMES[this.i], cover = game.cover?.(); panel(g, 168, 58, 140, 98);
    if (cover) { if (cover.complete && cover.naturalWidth) g.drawImage(cover, 168, 58, 140, 98); }
    else { game.preview(this.pic[1], this.t); g.drawImage(this.pic[0], 20, 97, 140, 98, 168, 58, 140, 98); }
    text(g, game.kind, 238, 164, '#ffe9b0', { align: 'center' }); text(g, game.note(), 238, 176, '#ffd23f', { align: 'center' });
    if (this.t % 50 < 34) text(g, 'TAP TO PLAY', 238, 190, '#fff', { align: 'center' });
    text(g, 'CREDITS', 160, 210, '#fff', { align: 'center' });
  }
  drawCredits(g) {
    text(g, 'CREDITS', 160, 12, '#ffd23f', { k: 2, align: 'center' });
    GAMES.forEach((game, i) => { text(g, game.title, 160, 40 + i * 27, '#fff', { align: 'center' }); text(g, `BY ${game.by}`, 160, 51 + i * 27, '#ffe9b0', { align: 'center' }); });
    text(g, 'BORROWED GAMES USE THE MIT LICENCE', 160, 186, '#e6b8d8', { align: 'center' }); text(g, 'TAP TO GO BACK', 160, 206, '#fff', { align: 'center' });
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
    if (controls.scene !== scene) {
      controls.scene = scene; controls.dataset.layout = scene.layout ?? 'full'; controls.dataset.pause = scene.low ? 'low' : 'top';
      for (const [k, name] of Object.entries({ jump: 'Jump', fire: 'Fire' })) controls.querySelector(`[data-key=${k}]`).textContent = scene.labels?.[k] ?? name;
    }
  }
  if (ran) { scene.draw(g); tickMusic(); }
}
requestAnimationFrame(frame);

document.addEventListener('visibilitychange', () => { if (document.hidden) { scene.pause?.(); clearInput(); sleepAudio(); } else last = performance.now(); });
if (new URLSearchParams(location.search).has('debug')) window.cartridge = { get scene() { return scene; } };
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
