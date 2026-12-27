// Rustbloom's screens: title, play, pause, game over and results.
import { W, H, text, rect, panel, put } from '../../core/gfx.js';
import { fx, playSong, soundOn, toggleSound } from '../../core/audio.js';
import { load, save } from '../../core/save.js';
import { List } from '../../core/list.js';
import { World, WEAPONS } from './world.js';
import { INDOORS_X, VW } from './level.js';
import * as art from './art.js';

const pad = n => String(n).padStart(6, '0');
const soundItem = { label: () => `SOUND: ${soundOn() ? 'ON' : 'OFF'}`, run: toggleSound };
const pose = o => ({ x: 0, y: 0, face: 1, ax: 1, ay: 0, on: true, step: 0, safe: 0, dead: 0, recoil: 0, prone: false, ...o });

class Rustbloom {
  constructor(exit) {
    this.exit = exit; this.t = 0; this.easy = load('rustbloom.easy', false); this.hi = load('rustbloom.hi', 0);
    this.toTitle();
  }
  get playing() { return this.mode === 'play'; }
  toTitle() {
    this.mode = 'title'; this.world = null; playSong('menu');
    this.list = new List([
      { label: 'START', run: () => this.start(0) },
      { label: () => `DIFFICULTY: ${this.easy ? 'EASY' : 'NORMAL'}`, run: () => { this.easy = !this.easy; save('rustbloom.easy', this.easy); } },
      { label: 'HOW TO PLAY', run: () => { this.mode = 'help'; } }, soundItem, { label: 'ALL GAMES', run: this.exit },
    ]);
  }
  start(checkpoint) { this.world = new World({ easy: this.easy, checkpoint }); this.mode = 'play'; this.intro = 130; }
  pause() {
    if (this.mode !== 'play') return;
    this.mode = 'pause'; fx('pick');
    this.list = new List([{ label: 'RESUME', run: () => { this.mode = 'play'; } }, soundItem, { label: 'START OVER', run: () => this.start(0) }, { label: 'QUIT', run: () => this.toTitle() }]);
  }
  end(won) {
    this.mode = won ? 'won' : 'over'; this.best = this.world.score > this.hi;
    if (this.best) { this.hi = this.world.score; save('rustbloom.hi', this.hi); }
    const cp = this.world.checkpoint;
    this.list = new List(won ? [{ label: 'PLAY AGAIN', run: () => this.start(0) }, { label: 'TITLE', run: () => this.toTitle() }]
      : [{ label: cp ? 'CONTINUE' : 'TRY AGAIN', run: () => this.start(cp) }, ...(cp ? [{ label: 'START OVER', run: () => this.start(0) }] : []), { label: 'QUIT', run: () => this.toTitle() }]);
    playSong(won ? 'win' : 'menu');
  }
  update(input) {
    this.t++;
    if (this.mode === 'play') {
      if (input.pausePressed) { this.pause(); return; }
      const w = this.world; w.update(input);
      for (const s of new Set(w.sounds)) fx(s); w.sounds.length = 0;
      if (this.intro) this.intro--;
      if (w.state === 'play') playSong(w.boss ? 'boss' : w.player.x > INDOORS_X ? 'works' : 'jungle');
      if (w.state === 'clear') this.end(true);
      if (w.state === 'over' && w.stateT > 50) this.end(false);
    } else if (this.mode === 'help') {
      if (input.tap || input.startPressed || input.jumpPressed || input.firePressed || input.pausePressed) { this.mode = 'title'; fx('pick'); }
    } else if (this.mode === 'pause' && input.pausePressed) this.mode = 'play';
    else this.list.update(input);
  }
  draw(g) {
    if (this.world) this.drawWorld(g);
    if (this.mode === 'title') this.drawTitle(g);
    else if (this.mode === 'help') this.drawHelp(g);
    else if (this.mode === 'pause') { this.shade(g); panel(g, 90, 58, 140, 108); text(g, 'PAUSED', 160, 68, '#ffd23f', { k: 2, align: 'center' }); this.list.draw(g, 160, 90, this.t); }
    else if (this.mode === 'over' || this.mode === 'won') {
      const won = this.mode === 'won'; this.shade(g); panel(g, 60, 34, 200, 150);
      text(g, won ? 'GARDEN SAVED!' : 'GAME OVER', 160, 46, won ? '#b4e052' : '#ff6b57', { k: 2, align: 'center' });
      text(g, `SCORE ${pad(this.world.score)}`, 160, 76, '#fff', { align: 'center' });
      text(g, this.best ? 'NEW HIGH SCORE!' : `HIGH ${pad(this.hi)}`, 160, 92, '#ffd23f', { align: 'center' });
      if (won) text(g, `${this.world.lives} LIVES LEFT: +${this.world.lives * 1000}`, 160, 108, '#ffe9b0', { align: 'center' });
      this.list.draw(g, 160, 124, this.t);
    }
  }
  shade(g) { g.globalAlpha = 0.6; rect(g, '#120b20', 0, 0, W, H); g.globalAlpha = 1; }
  drawTitle(g) {
    art.drawCover(g, this.t);
    rect(g, '#3f8f3c', 0, 176, W, 48); rect(g, '#8fdc48', 0, 176, W, 2); rect(g, '#5b3140', 0, 184, W, 40);
    logo(g, 160, 22);
    g.save(); g.translate(62, 176); g.scale(2, 2); art.drawHero(g, pose({ step: this.t + 1, ax: 1, ay: 0 }), 0, 1); g.restore();
    const roll = 330 - (this.t * 0.7) % 420;
    if (roll > 110) art.drawEnemy(g, { type: 'trundler', y: 176, t: this.t }, roll, null);
    g.globalAlpha = 0.8; rect(g, '#21163a', 134, 74, 172, 93); g.globalAlpha = 1;
    this.list.draw(g, 220, 78, this.t);
    text(g, `HIGH ${pad(this.hi)}`, 160, 200, '#ffd23f', { align: 'center' });
  }
  drawHelp(g) {
    rect(g, '#21163a', 0, 0, W, H); text(g, 'HOW TO PLAY', 160, 12, '#ffd23f', { k: 2, align: 'center' });
    [['PAD', 'RUN, AND AIM IN 8 DIRECTIONS'], ['DOWN', 'DUCK UNDER HIGH SHOTS'], ['DOWN + JUMP', 'DROP THROUGH A PLATFORM'], ['FIRE', 'HOLD TO KEEP SHOOTING'], ['AIM', 'HOLD TO STAND STILL AND AIM']]
      .forEach(([a, b], i) => { text(g, a, 92, 40 + i * 14, '#8fdc48', { align: 'right' }); text(g, b, 102, 40 + i * 14, '#fff'); });
    text(g, 'SHOOT CRATES FOR NEW WEAPONS', 160, 116, '#ffd23f', { align: 'center' });
    [['fan', 'THREE SHOTS AT ONCE'], ['lance', 'GOES THROUGH ENEMIES'], ['seek', 'CHASES ENEMIES'], ['ember', 'LOBS AND EXPLODES']]
      .forEach(([k, d], i) => { art.weaponIcon(g, k, 32, 138 + i * 17); text(g, WEAPONS[k].name, 46, 135 + i * 17, '#ffe9b0'); text(g, d, 124, 135 + i * 17, '#fff'); });
    text(g, 'TAP TO GO BACK', 160, 210, this.t % 50 < 32 ? '#ff8a76' : '#8d5a6e', { align: 'center' });
  }
  drawWorld(g) {
    const w = this.world, cam = Math.round(w.cam), sh = w.shake ? Math.round(Math.sin(w.time * 2.1) * Math.min(3, w.shake / 4)) : 0;
    g.save(); g.translate(0, sh);
    art.drawBackdrop(g, cam);
    if (cam + VW > 240 * 16 + 220 && !(w.state === 'clear' || (w.state === 'won' && w.stateT > 140))) art.drawBoiler(g, 240 * 16 + 222 - cam, w);
    const under = w.enemies.filter(e => e.type === 'snapper');
    art.drawGround(g, w, cam, w.time);
    for (const e of [...under, ...w.enemies.filter(e => e.type !== 'snapper')]) if (e.x > cam - 60 && e.x < cam + VW + 60) art.drawEnemy(g, e, Math.round(e.x) - cam, w);
    for (const k of w.pickups) art.drawPickup(g, k, Math.round(k.x) - cam);
    if (w.state !== 'over') art.drawHero(g, w.player, Math.round(w.player.x) - cam, w.time);
    for (const b of w.bullets) art.drawBullet(g, b, b.x - cam);
    for (const b of w.bits) art.drawBit(g, b, b.x - cam);
    for (const s of w.shots) art.drawShot(g, s, s.x - cam);
    g.restore(); this.drawHud(g, w);
  }
  drawHud(g, w) {
    text(g, pad(w.score), 8, 6, '#fff'); text(g, `HI ${pad(Math.max(this.hi, w.score))}`, 160, 6, '#ffd23f', { align: 'center' });
    for (let i = 0; i < Math.min(w.lives, 7); i++) { rect(g, '#180f26', 7 + i * 9, 17, 8, 8); rect(g, '#ffc931', 8 + i * 9, 18, 6, 6); rect(g, '#2fc4b2', 10 + i * 9, 20, 4, 2); }
    art.weaponIcon(g, w.player.weapon, 15, 36);
    if (w.boss && w.state === 'play') {
      const hp = w.boss.parts.reduce((a, e) => a + Math.max(0, e.hp), 0), max = w.boss.parts.reduce((a, e) => a + e.maxHp, 0);
      text(g, w.boss.name, 160, 18, '#ff8a76', { align: 'center' }); rect(g, '#180f26', 99, 28, 122, 6); rect(g, '#5c2238', 100, 29, 120, 4); rect(g, '#ff4a4a', 100, 29, (120 * hp) / max, 4); rect(g, '#ffa08c', 100, 29, (120 * hp) / max, 1);
    }
    if (this.intro && w.state === 'play') { text(g, ['THE OVERGROWTH', 'THE GREENHOUSE WORKS', 'THE BOILER ROOM'][w.checkpoint], 160, 62, '#fff', { align: 'center', k: 2 }); text(g, 'GET READY, JUNO', 160, 84, '#ffd23f', { align: 'center' }); }
    else if (w.notice && w.time < w.notice.until) text(g, w.notice.text, 160, 50, '#b4e052', { align: 'center', k: 2 });
  }
}
function logo(g, x, y) {
  for (let i = 0; i < 9; i++) { const X = x - 124 + i * 28; text(g, 'RUSTBLOOM'[i], X, y + Math.round(Math.sin(i * 0.9) * 2), i < 4 ? '#ff9a4a' : '#b4e052', { k: 5, shadow: i < 4 ? '#7d3029' : '#2c5a3f' }); }
}
export const rustbloom = {
  id: 'rustbloom', title: 'RUSTBLOOM', kind: 'RUN AND GUN', start: exit => new Rustbloom(exit),
  by: 'AADI BAAZI', note: () => `HIGH ${pad(load('rustbloom.hi', 0))}`,
  preview(g, t) { // small moving picture for the cartridge menu
    art.drawBackdrop(g, t * 0.6); rect(g, '#3f8f3c', 0, 160, W, 6); rect(g, '#8fdc48', 0, 160, W, 2); rect(g, '#5b3140', 0, 166, W, 60);
    const ex = 300 - (t * 1.3) % 180;
    art.drawHero(g, pose({ y: 160, step: t + 1 }), 70, 1); art.drawEnemy(g, { type: 'trundler', y: 160, t }, ex, null);
    for (let i = 0; i < 3; i++) { const x = 92 + ((t * 4 + i * 34) % 102); if (x < ex - 8) art.drawBullet(g, { kind: 'rivet', x, y: 143, vx: 5, vy: 0 }, x); }
  },
};
