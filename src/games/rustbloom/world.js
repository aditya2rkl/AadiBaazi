// Rustbloom's rules. No drawing, sound or browser APIs in here: sounds are
// queued by name in `world.sounds` and the screen reads the world to draw it.
import { T, VW, VH, COLS, ROWS, ARENAS, CHECKPOINTS, SPAWNS, WAVES, buildTiles } from './level.js';

const GRAV = 0.18, JUMP = -4.6, RUN = 1.5, FALL = 4.6;
export const WEAPONS = {
  rivet: { name: 'RIVETS', cd: 8 }, fan: { name: 'THORN FAN', cd: 13 },
  lance: { name: 'ARC LANCE', cd: 15 }, seek: { name: 'SEEKERS', cd: 11 },
  ember: { name: 'EMBER POT', cd: 22 },
};
// half-width, height, health, points
const KINDS = {
  trundler: [8, 16, 1, 100], pot: [7, 16, 2, 200], sprinkler: [8, 20, 4, 300],
  seedwing: [7, 10, 1, 150], snapper: [7, 26, 3, 250], crate: [8, 14, 2, 50],
  pruner: [22, 38, 60, 5000], valveTop: [11, 22, 22, 1500], valveLow: [11, 22, 22, 1500],
  core: [15, 30, 60, 10000],
};
const sign = Math.sign;

export class World {
  constructor({ easy = false, checkpoint = 0, score = 0, random = Math.random } = {}) {
    Object.assign(this, { easy, checkpoint, score, random });
    this.tiles = buildTiles();
    this.lives = easy ? 7 : 3;
    this.nextLife = (Math.floor(score / 20000) + 1) * 20000;
    this.enemies = []; this.bullets = []; this.shots = []; this.pickups = [];
    this.bits = []; this.sounds = [];
    this.time = 0; this.shake = 0; this.state = 'play'; this.stateT = 0;
    this.lock = null; this.boss = null; this.waveT = 60; this.god = false;
    const x = CHECKPOINTS[checkpoint];
    this.player = {
      x, y: 0, vx: 0, vy: 0, hw: 5, h: 26, on: false, face: 1, ax: 1, ay: 0, prone: false,
      cd: 0, weapon: 'rivet', dead: 0, safe: 120, step: 0, drop: 0, buffer: 0, coyote: 0, recoil: 0,
    };
    this.player.y = this.groundAt(x); this.safeX = x;
    this.cam = Math.max(0, x - 110);
    this.spawnAt = SPAWNS.findIndex(s => s.x > x + (checkpoint ? 24 : 0));
    this.arena = checkpoint; // number of arenas already beaten or skipped
    if (checkpoint > 1) this.arena = 1;
  }

  // --- terrain -----------------------------------------------------------
  tile(c, r) { return c < 0 || c >= COLS ? 1 : r < 0 || r >= ROWS ? 0 : this.tiles[r * COLS + c]; }
  solid(x, y) { return this.tile(Math.floor(x / T), Math.floor(y / T)) === 1; }
  groundAt(x) {
    const c = Math.floor(x / T);
    for (let r = 0; r < ROWS; r++) if (this.tile(c, r) === 1) return r * T;
    return null;
  }
  move(e) {
    e.hitWall = false;
    if (e.vx) {
      const nx = e.x + e.vx, side = nx + sign(e.vx) * e.hw;
      for (let y = e.y - 1; ; y = Math.max(y - T, e.y - e.h + 1)) {
        if (this.solid(side, y)) { e.hitWall = true; break; }
        if (y <= e.y - e.h + 1) break;
      }
      if (!e.hitWall) e.x = nx;
    }
    const ny = e.y + e.vy, wasOn = e.on;
    e.on = false;
    if (e.vy >= 0) {
      const r = Math.floor(ny / T), top = r * T;
      for (const x of [e.x - e.hw + 1, e.x + e.hw - 1]) {
        const t = this.tile(Math.floor(x / T), r);
        if (t && e.y <= top + 0.01 && (t === 1 || !(e.drop > 0))) { e.y = top; e.vy = 0; e.on = true; }
      }
      if (!e.on) e.y = ny;
    } else if (this.solid(e.x - e.hw + 1, ny - e.h) || this.solid(e.x + e.hw - 1, ny - e.h)) e.vy = 0;
    else e.y = ny;
    return e.on && !wasOn;
  }

  // --- helpers -----------------------------------------------------------
  sound(name) { this.sounds.push(name); }
  onScreen(e, pad = 0) { return e.x > this.cam - pad && e.x < this.cam + VW + pad; }
  addScore(n) {
    this.score += n;
    if (this.score >= this.nextLife) { this.nextLife += 20000; this.lives++; this.sound('life'); }
  }
  burst(x, y, n, colors, power = 2) {
    for (let i = 0; i < n; i++) {
      const a = this.random() * 6.283, s = power * (0.3 + this.random() * 0.7);
      this.bits.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.6, life: 18 + this.random() * 22,
        c: colors[Math.floor(this.random() * colors.length)], s: this.random() < 0.4 ? 2 : 1,
      });
    }
  }
  boom(x, y, big = false) {
    this.bits.push({ boom: true, x, y, vx: 0, vy: 0, life: big ? 28 : 18, max: big ? 28 : 18, r: big ? 22 : 12 });
    this.burst(x, y, big ? 18 : 8, ['#ffe08a', '#ff8a3c', '#8d99a6', '#5c6670'], big ? 3.2 : 2);
    this.sound(big ? 'bigboom' : 'boom');
  }
  shoot(x, y, vx, vy, extra = {}) { this.shots.push({ x, y, vx, vy, r: 2.5, t: 0, kind: 'drop', ...extra }); }
  aimShot(e, x, y, speed, spread = 0) {
    const p = this.player, a = Math.atan2(p.y - 13 - y, p.x - x) + spread;
    this.shoot(x, y, Math.cos(a) * speed, Math.sin(a) * speed);
  }
  spawn(type, x, y, extra) {
    const [hw, h, hp, points] = KINDS[type];
    const e = { type, x, y, hw, h, hp, maxHp: hp, points, vx: 0, vy: 0, t: 0, flash: 0, on: false, extra, face: -1, y0: y };
    this.enemies.push(e);
    return e;
  }
  hitbox() {
    const p = this.player;
    if (p.prone) return { x: p.x, y: p.y, hw: 8, h: 9 };
    return p.on ? { x: p.x, y: p.y, hw: 4, h: 23 } : { x: p.x, y: p.y - 5, hw: 4, h: 17 };
  }

  // --- one frame (1/60 s) --------------------------------------------------
  update(input) {
    this.time++; this.stateT++;
    if (this.shake > 0) this.shake--;
    if (this.state === 'play' || this.state === 'won') this.updatePlayer(input);
    this.updateCamera();
    if (this.state === 'play') this.updateSpawns();
    for (const e of this.enemies) this.updateEnemy(e);
    this.updateBullets(); this.updateShots(); this.updatePickups();
    for (const b of this.bits) { b.x += b.vx; b.y += b.vy; if (!b.boom) b.vy += 0.1; b.life--; }
    this.bits = this.bits.filter(b => b.life > 0).slice(-220);
    this.enemies = this.enemies.filter(e => !e.gone && e.x > this.cam - 90 && e.y < VH + 60);
    if (this.state === 'won' && this.stateT < 150 && this.stateT % 9 === 0) {
      this.boom(this.cam + 235 + this.random() * 75, 45 + this.random() * 110, this.random() < 0.5);
      this.shake = 8;
    }
    if (this.state === 'won' && this.stateT === 230) this.state = 'clear';
  }

  updatePlayer(input) {
    const p = this.player;
    if (p.dead) {
      p.vy = Math.min(p.vy + GRAV, FALL);
      if (p.y < VH + 40) this.move(p);
      if (p.on) p.vx = 0;
      if (--p.dead === 0) this.respawn();
      return;
    }
    if (p.safe) p.safe--;
    if (p.cd) p.cd--;
    if (p.recoil) p.recoil--;
    if (p.drop) p.drop--;
    const lr = (input.right ? 1 : 0) - (input.left ? 1 : 0), ud = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (lr) p.face = lr;
    p.prone = p.on && ud > 0 && !lr;
    p.ax = lr; p.ay = ud;
    if (p.prone || (!lr && !ud)) { p.ax = p.face; p.ay = 0; }
    p.vx = p.on && input.lock ? 0 : lr * RUN;
    p.step = p.on && p.vx ? p.step + 1 : 0;

    p.buffer = input.jumpPressed ? 6 : Math.max(0, p.buffer - 1);
    p.coyote = p.on ? 6 : Math.max(0, p.coyote - 1);
    if (p.buffer && p.coyote) {
      const under = this.tile(Math.floor(p.x / T), Math.floor((p.y + 1) / T));
      if (p.prone && under === 2) { p.drop = 14; p.y += 1; } else { p.vy = JUMP; this.sound('jump'); }
      p.on = false; p.prone = false; p.buffer = p.coyote = 0;
    }
    if (p.vy < -1.6 && !input.jump) p.vy = -1.6; // short hop on early release
    p.vy = Math.min(p.vy + GRAV, FALL);
    if (this.move(p)) this.sound('land');
    p.x = Math.max(this.cam + 8, Math.min(this.cam + (this.boss?.name === 'MOTHER BOILER' ? 226 : VW - 8), p.x)); // the boiler is solid

    if (p.on && this.groundAt(p.x - 14) === p.y && this.groundAt(p.x + 14) === p.y) this.safeX = p.x;
    if (input.fire && !p.cd && this.state === 'play') this.fire();
    if (p.y > VH + 24) this.kill(true);
  }

  fire() {
    const p = this.player, w = p.weapon;
    p.cd = WEAPONS[w].cd; p.recoil = 4;
    const a = Math.atan2(p.ay, p.ax), oy = p.prone ? 6 : 17;
    const x = p.x + Math.cos(a) * 14, y = p.y - oy + Math.sin(a) * 14;
    const add = (ang, sp, o) => this.bullets.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, kind: w, dmg: 1, r: 2, t: 0, ...o });
    if (w === 'fan') for (const s of [-0.26, 0, 0.26]) add(a + s, 4.6);
    else if (w === 'lance') add(a, 7, { dmg: 2, r: 3, pierce: new Set() });
    else if (w === 'seek') add(a, 3.8, { r: 3 });
    else if (w === 'ember') { add(a, 3.6, { dmg: 3, r: 4 }); this.bullets.at(-1).vy -= 1; }
    else add(a, 5.2);
    this.sound('fire-' + w);
  }

  kill(pit = false) {
    const p = this.player;
    if (p.dead || this.state !== 'play' || (!pit && (p.safe || this.god))) return;
    p.dead = 75; p.vy = -3; p.vx = -p.face * 0.8; p.prone = false; p.on = false;
    this.burst(p.x, p.y - 14, 16, ['#ffd23f', '#ff6b57', '#ffffff'], 2.4);
    this.sound('die');
  }
  respawn() {
    if (!this.god) this.lives--;
    if (this.lives <= 0) { this.state = 'over'; this.stateT = 0; return; }
    const p = this.player;
    Object.assign(p, {
      x: Math.max(this.safeX, this.cam + 12), vx: 0, vy: 0, weapon: 'rivet', safe: 150, on: false, prone: false, dead: 0,
    });
    if (this.groundAt(p.x) === null) p.x = this.safeX;
    p.y = this.groundAt(p.x) - 40;
    this.shots = [];
  }

  updateCamera() {
    const p = this.player;
    if (this.arena < ARENAS.length && !this.lock && p.x > ARENAS[this.arena].x + 70 && this.state === 'play' && !p.dead) {
      const a = ARENAS[this.arena];
      this.lock = a.x; this.enemies = this.enemies.filter(e => e.type === 'crate'); this.shots = [];
      if (a.name === 'pruner') this.boss = { name: 'THE PRUNER', parts: [this.spawn('pruner', a.x + 350, 160)] };
      else {
        this.checkpoint = 2;
        this.boss = { name: 'MOTHER BOILER', parts: [
          this.spawn('valveTop', a.x + 246, 86), this.spawn('valveLow', a.x + 246, 154), this.spawn('core', a.x + 272, 126)] };
      }
      this.sound('boss');
    }
    if (this.checkpoint < 2 && p.x > CHECKPOINTS[2]) this.checkpoint = 2;
    const goal = this.lock ?? Math.max(0, Math.min(COLS * T - VW, p.x - 130 + p.face * 14));
    const d = goal - this.cam;
    this.cam += Math.abs(d) < 0.3 ? d : Math.max(-3, Math.min(3, d * 0.09));
  }

  updateSpawns() {
    const edge = this.cam + VW + 14;
    while (this.spawnAt >= 0 && this.spawnAt < SPAWNS.length && SPAWNS[this.spawnAt].x < edge) {
      const s = SPAWNS[this.spawnAt++];
      this.spawn(s.type, s.x, s.y, s.extra);
    }
    if (this.lock) return;
    const w = WAVES.find(v => this.player.x > v.from && this.player.x < v.to);
    if (w && --this.waveT <= 0) {
      this.waveT = w.every * (this.easy ? 1.6 : 1);
      const y = this.groundAt(edge);
      if (y !== null && this.enemies.filter(e => e.type === 'trundler').length < 3) this.spawn('trundler', edge, y);
    }
  }

  // --- enemies -------------------------------------------------------------
  updateEnemy(e) {
    const p = this.player, calm = this.easy ? 1.5 : 1, bullet = this.easy ? 1.1 : 1.4;
    e.t++;
    if (e.flash) e.flash--;
    const beat = n => e.t % Math.round(n * calm) === 0;
    const fight = this.state === 'play';
    if (e.type === 'trundler') {
      e.vx = e.face * 1.15; e.vy = Math.min(e.vy + GRAV, FALL);
      this.move(e);
      if (e.on && (e.hitWall || !this.tile(Math.floor((e.x + e.face * 10) / T), Math.floor((e.y + 4) / T)))) {
        e.vy = -3.9; e.on = false;
      }
    } else if (e.type === 'pot') {
      e.vy = Math.min(e.vy + GRAV, FALL);
      if (this.move(e)) e.t = 0;
      if (e.on) { e.vx = 0; if (e.t > 42 * calm) { e.face = sign(p.x - e.x) || -1; e.vy = -3.7; e.vx = e.face * 1.1; e.on = false; } }
    } else if (e.type === 'sprinkler') {
      e.face = sign(p.x - e.x) || -1;
      if (fight && beat(95) && this.onScreen(e, -8)) { this.aimShot(e, e.x + e.face * 7, e.y - 15, bullet); this.sound('eshot'); }
    } else if (e.type === 'seedwing') {
      e.x -= 1.25; e.y = e.y0 + Math.sin(e.t * 0.055) * 26;
    } else if (e.type === 'snapper') {
      const c = e.t % 150; // hidden, peeking as a warning, then up and biting
      e.up = c < 60 ? 0 : c < 85 ? 0.2 : c < 93 ? 0.2 + (c - 85) * 0.1 : c < 135 ? 1 : Math.max(0, 1 - (c - 135) / 12);
      e.h = 26 * e.up;
      if (c === 85 && this.onScreen(e)) this.sound('snap');
    } else if (e.type === 'pruner') this.updatePruner(e, calm, fight);
    else if (e.type === 'valveTop') {
      if (fight && e.t > 90 && beat(110)) { for (const s of [-0.3, 0, 0.3]) this.aimShot(e, e.x - 12, e.y - 11, bullet, s); this.sound('eshot'); }
    } else if (e.type === 'valveLow') {
      if (fight && e.t > 90 && beat(125)) { this.shoot(e.x - 14, 154, -1.9 / calm, 0, { kind: 'flame', r: 5 }); this.sound('flame'); }
    } else if (e.type === 'core') this.updateCore(e, calm, bullet, fight);

    if (e.type !== 'crate' && !(e.type === 'snapper' && e.up < 0.5) && !e.gone) {
      const h = this.hitbox();
      if (Math.abs(e.x - h.x) < e.hw - 1 + h.hw && h.y > e.y - e.h + 2 && h.y - h.h < e.y - 1) this.kill();
    }
  }

  updatePruner(e, calm, fight) {
    const left = this.lock + 34, right = this.lock + VW - 34;
    e.mode ??= 'enter'; e.mt = (e.mt ?? 0) + 1;
    const go = m => { e.mode = m; e.mt = 0; };
    if (e.mode === 'enter') { e.x -= 1.2; if (e.x <= right) go('idle'); }
    else if (e.mode === 'idle') {
      e.face = this.player.x < e.x ? -1 : 1;
      if (e.mt > 45 * calm && fight) { e.n = (e.n ?? 0) + 1; go(e.n % 3 === 0 ? 'rev' : 'throw'); }
    } else if (e.mode === 'throw') {
      // Low blade: jump it. High blade: duck under it.
      if (e.mt === 24 || (e.mt === 66 && e.hp < e.maxHp * 0.6)) {
        const low = e.mt === 24 ? e.n % 2 : 1 - e.n % 2;
        this.shoot(e.x + e.face * 22, e.y - (low ? 6 : 20), e.face * 2.3 / calm, 0, { kind: 'blade', r: 5, x0: e.x });
        this.sound('blade');
      }
      if (e.mt > 90) go('idle');
    } else if (e.mode === 'rev') {
      if (e.mt % 8 === 1) this.sound('rev');
      if (e.mt > 50 * calm) { e.vx = (e.x > this.lock + VW / 2 ? -1 : 1) * 2.7 / calm; e.face = sign(e.vx); go('charge'); }
    } else if (e.mode === 'charge') {
      e.x += e.vx;
      if (e.x < left || e.x > right) { e.x = Math.max(left, Math.min(right, e.x)); this.shake = 10; this.sound('boom'); go('idle'); }
    }
  }

  updateCore(e, calm, bullet, fight) {
    const guarded = this.enemies.some(v => v.type.startsWith('valve') && !v.gone);
    if (guarded) { e.open = false; e.t = 0; return; }
    const c = e.t % 240;
    e.open = c > 50 && c < 205;
    if (!e.open || !fight) return;
    if (c % Math.round(48 * calm) === 0) {
      const off = this.random() * 0.4;
      for (let i = 0; i < 5; i++) {
        const a = Math.PI - 0.95 + i * 0.42 + off;
        this.shoot(e.x - 14, e.y - 15, Math.cos(a) * bullet, Math.sin(a) * bullet, { kind: 'spark' });
      }
      this.sound('eshot');
    }
    if (c === 70 && e.hp < e.maxHp * 0.7) this.spawn('seedwing', this.cam + VW + 10, 104);
    if (c === 150) { this.shoot(e.x - 30, 154, -1.9 / calm, 0, { kind: 'flame', r: 5 }); this.sound('flame'); }
  }

  hurt(e, dmg) {
    if (e.gone) return;
    if (e.type === 'core' && !e.open) { this.sound('clink'); return; }
    e.hp -= dmg; e.flash = 4;
    if (e.hp > 0) { this.sound('hit'); return; }
    e.gone = true; this.addScore(e.points);
    const cy = e.y - e.h / 2;
    if (e.type === 'crate') {
      this.burst(e.x, cy, 10, ['#b9783f', '#7a4a28', '#e8b46b']); this.sound('crate');
      this.pickups.push({ x: e.x, y: e.y - 6, vx: 0, vy: -3, hw: 6, h: 12, weapon: e.extra, on: false, t: 0 });
    } else if (e.type === 'pruner') {
      for (let i = 0; i < 5; i++) this.boom(e.x + (i - 2) * 11, cy + (i % 2) * 12 - 6, true);
      this.shake = 24; this.lock = null; this.boss = null; this.arena = 1; this.shots = []; this.checkpoint = 1; this.sound('bossdown');
    } else if (e.type === 'core') {
      this.boom(e.x, cy, true); this.state = 'won'; this.stateT = 0; this.shots = [];
      for (const o of this.enemies) if (!o.gone) { o.gone = true; this.boom(o.x, o.y - 8); }
      this.addScore(this.lives * 1000); this.sound('bossdown');
    } else { this.boom(e.x, cy, e.type.startsWith('valve')); if (e.type.startsWith('valve')) this.shake = 12; }
  }

  // --- bullets, enemy shots, pickups ------------------------------------------
  updateBullets() {
    for (const b of this.bullets) {
      b.t++;
      if (b.kind === 'seek') {
        let best = null, bd = 130;
        for (const e of this.enemies) {
          if (e.gone || !this.onScreen(e) || (e.type === 'core' && !e.open) || (e.type === 'snapper' && e.up < 0.5)) continue;
          const d = Math.hypot(e.x - b.x, e.y - e.h / 2 - b.y);
          if (d < bd) { bd = d; best = e; }
        }
        if (best) {
          const a = Math.atan2(b.vy, b.vx);
          let turn = Math.atan2(best.y - best.h / 2 - b.y, best.x - b.x) - a;
          turn = Math.atan2(Math.sin(turn), Math.cos(turn));
          const n = a + Math.max(-0.13, Math.min(0.13, turn));
          b.vx = Math.cos(n) * 3.8; b.vy = Math.sin(n) * 3.8;
        }
        if (b.t > 110) b.gone = true;
      }
      if (b.kind === 'ember') b.vy += 0.1;
      b.x += b.vx; b.y += b.vy;
      for (const e of this.enemies) {
        if (e.gone || b.gone || b.pierce?.has(e) || (e.type === 'snapper' && e.up < 0.5)) continue;
        if (Math.abs(b.x - e.x) < e.hw + b.r && b.y > e.y - e.h - b.r && b.y < e.y + b.r) {
          this.hurt(e, b.dmg);
          if (b.pierce) b.pierce.add(e); else b.gone = true;
          if (b.kind === 'ember') b.blast = e;
        }
      }
      if (!b.gone && this.solid(b.x, b.y)) { b.gone = true; if (b.kind === 'ember') b.blast = true; }
      if (b.blast) {
        this.boom(b.x, b.y);
        for (const e of this.enemies) if (e !== b.blast && Math.hypot(e.x - b.x, e.y - e.h / 2 - b.y) < 28) this.hurt(e, 2);
      } else if (b.gone) this.burst(b.x, b.y, 3, ['#fff3c4', '#ffb347'], 1);
      if (b.x < this.cam - 12 || b.x > this.cam + VW + 12 || b.y < -40 || b.y > VH) b.gone = true;
    }
    this.bullets = this.bullets.filter(b => !b.gone);
  }
  updateShots() {
    const h = this.hitbox();
    for (const s of this.shots) {
      s.t++; s.x += s.vx; s.y += s.vy;
      if (s.kind !== 'blade' && this.solid(s.x, s.y)) s.gone = true;
      if (s.x < this.cam - 20 || s.x > this.cam + VW + 20 || s.y < -20 || s.y > VH) s.gone = true;
      if (Math.abs(s.x - h.x) < h.hw + s.r - 1 && s.y + s.r - 1 > h.y - h.h && s.y - s.r + 1 < h.y) this.kill();
    }
    this.shots = this.shots.filter(s => !s.gone);
  }
  updatePickups() {
    const p = this.player;
    for (const k of this.pickups) {
      k.t++; k.vy = Math.min(k.vy + GRAV, 3); this.move(k);
      if (!p.dead && Math.abs(k.x - p.x) < 13 && k.y > p.y - 28 && k.y - k.h < p.y) {
        k.gone = true; p.weapon = k.weapon; this.addScore(500); this.sound('pickup');
        this.notice = { text: WEAPONS[k.weapon].name, until: this.time + 90 };
      }
      if (k.y > VH + 20) k.gone = true;
    }
    this.pickups = this.pickups.filter(k => !k.gone && k.x > this.cam - 60);
  }
}
