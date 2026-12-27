import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/games/rustbloom/world.js';
import { SPAWNS, T } from '../src/games/rustbloom/level.js';
import { botInput } from './bot.js';

const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const none = {};
const run = (w, input, n) => { for (let i = 0; i < n; i++) w.update(input); };

test('every enemy and crate stands on something', () => {
  const w = new World();
  for (const s of SPAWNS) if (s.type !== 'seedwing') assert.ok(w.tile(Math.floor(s.x / T), s.y / T), `${s.type} at column ${Math.floor(s.x / T)}`);
});

for (const easy of [false, true]) test(`level can be finished from start to end (${easy ? 'easy' : 'normal'})`, () => {
  const w = new World({ easy, random: seeded() }); w.god = true;
  let falls = 0, bosses = 0;
  for (let i = 0; i < 60 * 60 * 8 && w.state !== 'clear'; i++) {
    w.update(botInput(w));
    falls += w.sounds.filter(s => s === 'die').length; bosses += w.sounds.filter(s => s === 'bossdown').length;
    w.sounds.length = 0;
  }
  assert.equal(w.state, 'clear', `stuck at x=${w.player.x} y=${w.player.y} boss=${w.boss?.name}`);
  assert.equal(bosses, 2);
  assert.ok(falls <= 3, `fell ${falls} times`);
});

test('three lives, then game over; easy has seven', () => {
  for (const [easy, lives] of [[false, 3], [true, 7]]) {
    const w = new World({ easy }); let deaths = 0;
    while (w.state === 'play' && deaths < 20) { w.player.safe = 0; w.kill(); deaths++; run(w, none, 80); }
    assert.equal(w.state, 'over'); assert.equal(deaths, lives);
  }
});

test('death drops the weapon and respawns on ground with protection', () => {
  const w = new World(); w.player.weapon = 'fan'; w.player.safe = 0; w.kill(); run(w, none, 76);
  assert.equal(w.player.weapon, 'rivet'); assert.ok(w.player.safe > 60); assert.equal(w.lives, 2);
});

test('shooting a crate gives its weapon', () => {
  const w = new World(); w.enemies = []; w.spawnAt = 999;
  w.spawn('crate', w.player.x + 40, w.player.y, 'lance');
  run(w, { down: true, fire: true }, 60); run(w, { right: true }, 40);
  assert.equal(w.player.weapon, 'lance');
});

test('aims eight ways', () => {
  const dirs = new Set();
  for (const lr of [-1, 0, 1]) for (const ud of [-1, 0, 1]) {
    const w = new World(); w.player.y = 60;
    w.update({ left: lr < 0, right: lr > 0, up: ud < 0, down: ud > 0, fire: true });
    const b = w.bullets[0]; dirs.add(Math.round(Math.atan2(b.vy, b.vx) / (Math.PI / 4) + 8) % 8);
  }
  assert.equal(dirs.size, 8);
});

test('duck and jump drops through a platform but not solid ground', () => {
  const w = new World(); w.spawnAt = 999; w.player.x = 12 * T; w.player.y = 7 * T; run(w, none, 5);
  assert.equal(w.player.y, 112);
  w.update({ down: true, jump: true, jumpPressed: true }); run(w, none, 60);
  assert.equal(w.player.y, 160);
});

test('boss core is shielded until both valves break', () => {
  const w = new World({ checkpoint: 2 }); w.god = true;
  for (let i = 0; i < 600 && !w.boss; i++) w.update({ right: true });
  const [top, low, core] = w.boss.parts;
  w.hurt(core, 5); assert.equal(core.hp, core.maxHp);
  w.hurt(top, 99); w.hurt(low, 99); run(w, none, 60);
  w.hurt(core, 5); assert.equal(core.hp, core.maxHp - 5);
});

test('checkpoints start on solid ground', () => {
  for (const checkpoint of [0, 1, 2]) { const w = new World({ checkpoint }); run(w, none, 30); assert.ok(w.player.on); }
});
