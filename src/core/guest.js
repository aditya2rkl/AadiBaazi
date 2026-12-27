// Runs a borrowed game (its own page in /games) inside the cartridge.
import { W, H, text, rect, panel } from './gfx.js';
import { List } from './list.js';
import { fx, playSong, soundOn, toggleSound } from './audio.js';
import { clearInput, touched } from './input.js';

const holder = document.getElementById('guest');
const HOLD = 4; // frames a quick press stays down, so the game cannot miss it

export class Guest {
  constructor(game, exit) {
    Object.assign(this, { game, exit, paused: false, t: 0, held: new Map(), layout: game.layout, labels: game.labels, low: game.pauseLow });
    playSong(null);
    this.frame = document.createElement('iframe');
    this.frame.src = `games/${game.id}/index.html`; this.frame.title = game.title; this.frame.allow = 'autoplay';
    this.onMessage = e => {
      if (e.source !== this.frame.contentWindow || e.data?.to !== 'cartridge') return;
      if (e.data.what === 'ready') this.send({ mute: !soundOn(), freeze: this.paused });
      if (e.data.what === 'touch') touched();
      if (e.data.what === 'pause') this.pause();
    };
    this.onGesture = () => this.send({ wake: true });
    addEventListener('message', this.onMessage); addEventListener('pointerup', this.onGesture);
    holder.classList.remove('away'); holder.replaceChildren(this.frame);
  }
  get playing() { return !this.paused; }
  send(m) { this.frame.contentWindow?.postMessage({ to: 'guest', ...m }, '*'); }
  pause() {
    if (this.paused) return;
    this.paused = true; this.held.clear(); this.send({ freeze: true }); holder.classList.add('away'); fx('pick'); clearInput();
    this.list = new List([
      { label: 'RESUME', run: () => this.resume() },
      { label: () => `SOUND: ${soundOn() ? 'ON' : 'OFF'}`, run: () => { toggleSound(); this.send({ mute: !soundOn() }); } },
      { label: 'START OVER', run: () => { this.close(); this.exit(this.game); } }, { label: 'ALL GAMES', run: () => { this.close(); this.exit(); } },
    ]);
  }
  resume() { this.paused = false; holder.classList.remove('away'); this.send({ freeze: false }); clearInput(); }
  close() { removeEventListener('message', this.onMessage); removeEventListener('pointerup', this.onGesture); holder.replaceChildren(); }
  update(input) {
    this.t++;
    if (this.paused) { if (input.pausePressed) this.resume(); else this.list.update(input); return; }
    if (input.pausePressed) { this.pause(); return; }
    const want = new Set(Object.entries(this.game.keys).flatMap(([name, codes]) => (input[name] ? codes : [])));
    const down = [], up = [];
    for (const c of want) if (!this.held.has(c)) { down.push(c); this.held.set(c, this.t); }
    for (const [c, since] of this.held) if (!want.has(c) && this.t - since >= HOLD) { up.push(c); this.held.delete(c); }
    if (down.length || up.length) this.send({ down, up });
  }
  draw(g) {
    if (!this.paused) return;
    rect(g, '#1a1240', 0, 0, W, H); text(g, this.game.title, 160, 24, '#ffd23f', { k: 3, align: 'center', shadow: '#c4303f' });
    panel(g, 90, 64, 140, 108); text(g, 'PAUSED', 160, 74, '#fff', { k: 2, align: 'center' }); this.list.draw(g, 160, 96, this.t);
    text(g, `BY ${this.game.by}`, 160, 190, '#b48ad0', { align: 'center' });
  }
}
