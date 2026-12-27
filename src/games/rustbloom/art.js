// All of Rustbloom's pictures, drawn in code the first time they are needed.
import { rect, disc, line, poly, sprite, sheet, sky, put, H } from '../../core/gfx.js';
import { T, COLS, ROWS, INDOORS_X } from './level.js';

const C = {
  coat: '#ffc931', coatD: '#d98a1f', coatL: '#ffe987', boot: '#f0563f', bootD: '#a93040', leg: '#3a4a86', legD: '#262f5e',
  skin: '#c98254', teal: '#2fc4b2', tealD: '#167a83', steel: '#aebccb', steelD: '#66748c', steelL: '#eef4f7', dark: '#2b2440',
  rust: '#c4552d', rustD: '#7d3029', rustL: '#f0914a', leaf: '#5fb53c', leafD: '#2c7a3f', leafL: '#b4e052', red: '#ff4a4a',
};
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// --- hero: Juno Brack, raincoat and rivet gun. Feet at (24, 44) in a 48x48 box ----------
function gun(g, x, y, a, len = 14) {
  const cx = Math.cos(a), cy = Math.sin(a), at = d => [x + cx * d, y + cy * d];
  line(g, C.coatD, x - 1, y, ...at(5), 3);
  line(g, C.steelD, ...at(4), ...at(len), 4); line(g, C.steel, ...at(5), ...at(len), 2);
  disc(g, C.teal, ...at(7), 2); rect(g, C.skin, at(5)[0] - 1, at(5)[1], 3, 3);
  line(g, C.boot, ...at(len), ...at(len + 1), 4);
}
const RUNS = [[[7, 0], [-7, -4]], [[3, 0], [-6, -7]], [[-2, 0], [1, -7]], [[-7, -4], [7, 0]], [[-6, -7], [3, 0]], [[1, -7], [-2, 0]]];
function hero(pose, frame, a) {
  return once(`h${pose}${frame}${a.toFixed(2)}`, () => sprite(48, 48, g => {
    if (pose === 'prone') {
      line(g, C.legD, 17, 41, 6, 42, 4); line(g, C.leg, 18, 39, 8, 40, 4); rect(g, C.boot, 3, 38, 5, 6);
      rect(g, C.coat, 16, 36, 13, 7); rect(g, C.coatD, 16, 41, 13, 2); rect(g, C.teal, 17, 33, 9, 4); rect(g, C.tealD, 17, 36, 9, 1);
      head(g, 32, 35); gun(g, 30, 39, 0, 14); return;
    }
    const jump = pose === 'jump', bob = pose === 'run' && frame % 3 === 1 ? -1 : 0, hy = 33 + bob;
    const feet = jump ? [[5, -6], [-5, -3]] : pose === 'run' ? RUNS[frame] : [[4, 0], [-4, 0]];
    feet.slice().reverse().forEach(([fx, fy], k) => {
      const c = k ? C.leg : C.legD, x = 24 + fx, y = 42 + fy, knee = [24 + fx * 0.5 + 2, (hy + y) / 2];
      line(g, c, 23, hy, ...knee, 5); line(g, c, ...knee, x, y - 2, 4);
      rect(g, k ? C.boot : C.bootD, x - 3, y - 4, 5, 5); rect(g, k ? C.boot : C.bootD, x - 3, y - 1, 8, 2);
    });
    rect(g, C.tealD, 13, 21 + bob, 6, 11); rect(g, C.teal, 13, 21 + bob, 5, 9); rect(g, C.coatL, 14, 23 + bob, 2, 2);
    poly(g, C.coat, [[18, 21 + bob], [29, 21 + bob], [31, 35 + bob], [16, 35 + bob]]);
    poly(g, C.coatD, [[18, 21 + bob], [21, 21 + bob], [20, 35 + bob], [16, 35 + bob]]);
    rect(g, C.dark, 17, 30 + bob, 13, 2); rect(g, C.steelL, 26, 30 + bob, 2, 2); rect(g, C.coatL, 27, 23 + bob, 1, 6);
    head(g, 24, 15 + bob, a); gun(g, 24, 25 + bob, a);
  }));
}
function head(g, x, y, a = 0) {
  const up = a < -1 ? -1 : 0;
  disc(g, C.coat, x, y, 6); disc(g, C.coatD, x - 3, y + 2, 3, 4); rect(g, C.coatL, x - 1, y - 5, 4, 1);
  rect(g, C.skin, x + 1, y - 2 + up, 6, 6); rect(g, C.dark, x, y - 3 + up, 7, 4); rect(g, C.teal, x + 3, y - 2 + up, 4, 2); rect(g, C.steelL, x + 5, y - 2 + up, 1, 1);
}
export function drawHero(g, p, x, time) {
  if (p.dead) {
    const s = hero('jump', 0, 0); g.save(); g.translate(Math.round(x), Math.round(p.y - 12)); g.rotate((p.on ? 1 : (75 - p.dead) * 0.09) * -p.face * 1.5);
    if (p.dead > 20 || time % 4 < 2) g.drawImage(s.c, -24, -30); g.restore(); return;
  }
  if (p.safe && time % 6 < 2) return;
  const pose = p.prone ? 'prone' : !p.on ? 'jump' : p.step ? 'run' : 'idle';
  const frame = pose === 'run' ? Math.floor(p.step / 5) % 6 : 0;
  const kick = p.recoil > 1 ? p.face : 0;
  put(g, hero(pose, frame, p.prone ? 0 : Math.atan2(p.ay, Math.abs(p.ax))), x - kick, p.y, 24, 44, p.face < 0);
}

// --- enemies: runaway garden machines ----------------------------------------------------
const make = {
  trundler: f => sprite(30, 26, g => { // a wheelbarrow with a grudge (faces left)
    disc(g, C.dark, 15, 18, 6); disc(g, C.steelD, 15, 18, 4); disc(g, C.steelL, 15, 18, 1);
    const a = f * 0.52; line(g, C.steelL, 15 - Math.cos(a) * 4, 18 - Math.sin(a) * 4, 15 + Math.cos(a) * 4, 18 + Math.sin(a) * 4);
    poly(g, C.rust, [[4, 6], [26, 6], [22, 15], [8, 15]]); poly(g, C.rustD, [[7, 12], [24, 12], [22, 15], [8, 15]]); rect(g, C.rustL, 5, 6, 20, 1);
    disc(g, C.leaf, 13, 4, 4, 3); disc(g, C.leafL, 19, 4, 3, 2); line(g, C.steel, 24, 8, 28, 3, 2);
    rect(g, C.dark, 7, 8, 8, 4); rect(g, C.red, 8 + (f & 1), 9, 3, 2);
  }),
  pot: f => sprite(28, 30, g => {
    const s = f ? -3 : 0;
    line(g, C.steelD, 10, 21 + s, 8, 28, 2); line(g, C.steelD, 18, 21 + s, 20, 28, 2); rect(g, C.steel, 5, 27, 6, 2); rect(g, C.steel, 17, 27, 6, 2);
    line(g, C.leafD, 14, 11 + s, 7, 4 + s, 3); line(g, C.leaf, 14, 11 + s, 21, 4 + s, 3); line(g, C.leafL, 14, 11 + s, 14, 3 + s, 3); disc(g, '#ff7ab8', 14, 4 + s, 3); disc(g, C.coatL, 14, 4 + s, 1);
    poly(g, C.rust, [[6, 12 + s], [22, 12 + s], [19, 24 + s], [9, 24 + s]]); rect(g, C.rustL, 5, 10 + s, 18, 4); poly(g, C.rustD, [[18, 14 + s], [22, 14 + s], [19, 24 + s], [16, 24 + s]]);
    rect(g, C.dark, 8, 16 + s, 3, 3); rect(g, C.dark, 14, 16 + s, 3, 3); rect(g, C.coatL, 8, 17 + s, 2, 1); rect(g, C.coatL, 14, 17 + s, 2, 1);
  }),
  sprinkler: f => sprite(34, 30, g => { // faces right; f picks how far the nozzle tilts
    poly(g, C.steelD, [[8, 29], [26, 29], [21, 20], [13, 20]]); rect(g, C.steel, 12, 21, 4, 7);
    const a = [0, -0.7, 0.6][f]; line(g, C.steelD, 17, 14, 17 + Math.cos(a) * 14, 14 + Math.sin(a) * 14, 5); line(g, C.steelL, 17, 13, 17 + Math.cos(a) * 12, 13 + Math.sin(a) * 12, 1);
    disc(g, C.tealD, 17, 14, 7); disc(g, C.teal, 16, 13, 6); disc(g, C.dark, 18, 13, 3); disc(g, C.red, 19, 13, 1); rect(g, C.steelL, 12, 9, 3, 1);
  }),
  seedwing: f => sprite(34, 24, g => {
    const w = [-8, 0, 6][f];
    poly(g, C.leafD, [[20, 11], [30, 11 + w], [25, 14]]); poly(g, C.leafL, [[15, 11], [22, 9 + w], [21, 14]]);
    disc(g, C.rustD, 15, 14, 8, 6); disc(g, C.rust, 14, 13, 7, 5); disc(g, C.coatL, 9, 13, 3); disc(g, C.dark, 8, 13, 1); rect(g, C.steel, 14, 6, 2, 3); line(g, C.steelD, 13, 18, 11, 21); line(g, C.steelD, 18, 18, 17, 21);
  }),
  snapper: () => sprite(36, 34, g => { // a gin-trap flower; top is the mouth
    line(g, C.leafD, 18, 33, 16, 24, 5); line(g, C.leaf, 16, 24, 18, 15, 4); poly(g, C.leaf, [[17, 27], [30, 22], [23, 31]]); poly(g, C.leafD, [[16, 27], [4, 23], [11, 31]]);
    poly(g, '#d63a7c', [[4, 2], [9, 14], [18, 19], [27, 14], [32, 2], [24, 9], [18, 11], [12, 9]]); poly(g, '#8c2261', [[8, 11], [18, 16], [28, 11], [26, 16], [18, 20], [10, 16]]);
    for (const x of [7, 12, 17, 22, 27]) rect(g, C.steelL, x, x === 17 ? 8 : x === 12 || x === 22 ? 6 : 3, 2, 4);
  }),
  crate: () => sprite(24, 20, g => {
    rect(g, '#b9783f', 3, 4, 18, 14); rect(g, '#7a4a28', 3, 10, 18, 1); rect(g, '#7a4a28', 3, 16, 18, 2); rect(g, '#e8b46b', 3, 4, 18, 1);
    rect(g, C.steelD, 5, 4, 2, 14); rect(g, C.steelD, 17, 4, 2, 14); disc(g, C.leafL, 12, 10, 3); rect(g, C.leafD, 11, 10, 3, 1); rect(g, C.leafD, 12, 9, 1, 3);
  }),
  pruner: f => sprite(84, 66, g => { // giant hedge-shears on tracks, faces left
    rect(g, C.dark, 22, 50, 46, 13); for (let i = 0; i < 5; i++) { disc(g, C.steelD, 27 + i * 9, 56, 4); disc(g, C.steelL, 27 + i * 9, 56, 1); }
    for (let i = 0; i < 6; i++) rect(g, C.steel, 23 + i * 8 + (f % 2) * 4, 49, 3, 2);
    poly(g, C.leafD, [[24, 24], [64, 20], [70, 49], [22, 49]]); poly(g, C.leaf, [[25, 25], [60, 21], [62, 38], [24, 40]]); rect(g, C.leafL, 28, 25, 28, 2);
    rect(g, C.steelD, 56, 8, 6, 14); rect(g, C.rust, 55, 6, 8, 4); rect(g, C.steelD, 65, 14, 4, 12);
    rect(g, C.dark, 28, 28, 18, 9); rect(g, f > 1 ? C.red : C.coatL, 30, 30, 5, 4); rect(g, f > 1 ? C.red : C.coatL, 38, 30, 5, 4);
    for (let i = 0; i < 4; i++) rect(g, C.leafD, 50, 28 + i * 4, 12, 2);
    const s = f === 1 || f === 3 ? 3 : 10;
    poly(g, C.steel, [[26, 41], [2, 43 - s], [6, 48 - s], [26, 46]]); poly(g, C.steelL, [[26, 41], [2, 43 - s], [8, 44 - s], [26, 43]]);
    poly(g, C.steelD, [[26, 45], [3, 45 + s], [1, 49 + s], [26, 50]]); disc(g, C.rust, 27, 45, 5); disc(g, C.rustL, 26, 44, 2);
  }),
  valve: () => sprite(34, 28, g => {
    rect(g, C.steelD, 12, 6, 20, 16); rect(g, C.steel, 12, 7, 20, 5); poly(g, C.steelD, [[14, 5], [2, 9], [2, 19], [14, 23]]); rect(g, C.dark, 1, 10, 3, 8);
    disc(g, C.red, 19, 14, 9); disc(g, C.rustD, 19, 14, 6); line(g, C.red, 11, 14, 27, 14, 2); line(g, C.red, 19, 6, 19, 22, 2); disc(g, C.coatL, 19, 14, 2);
  }),
  core: f => sprite(40, 40, g => {
    disc(g, C.steelD, 20, 20, 18); disc(g, C.steel, 19, 19, 16); disc(g, C.dark, 20, 20, 13);
    if (f) { disc(g, '#c22f2f', 20, 20, 12); disc(g, '#ff8a2b', 19, 20, 9); disc(g, C.coatL, 18, 20, 5); rect(g, C.dark, 16, 15, 3, 11); }
    else { poly(g, C.steelD, [[8, 14], [32, 14], [33, 20], [7, 20]]); poly(g, '#8494a8', [[7, 21], [33, 21], [30, 30], [10, 30]]); rect(g, C.steelL, 8, 19, 24, 1); }
    for (let i = 0; i < 8; i++) disc(g, C.coatD, 20 + Math.cos(i * 0.785) * 16, 20 + Math.sin(i * 0.785) * 16, 1);
  }),
};
const art = (k, f = 0) => once(k + f, () => make[k](f));

export function drawEnemy(g, e, x, w) {
  const hit = e.flash > 2, t = e.t;
  switch (e.type) {
    case 'trundler': put(g, art('trundler', Math.floor(t / 4) % 6), x, e.y, 15, 25); break;
    case 'pot': put(g, art('pot', e.on ? 0 : 1), x, e.y, 14, 29, false, hit); break;
    case 'sprinkler': {
      const dy = w.player.y - 13 - (e.y - 15); put(g, art('sprinkler', dy < -28 ? 1 : dy > 28 ? 2 : 0), x, e.y, 17, 29, e.face < 0, hit); break;
    }
    case 'seedwing': put(g, art('seedwing', Math.floor(t / 4) % 3), x, e.y, 16, 19); break;
    case 'snapper': {
      const n = Math.round(34 * e.up); if (!n) { rect(g, '#d63a7c', x - 4, e.y - 2, 8, 2); rect(g, C.leafL, x - 1, e.y - 3, 2, 1); break; }
      const s = art('snapper'); g.drawImage(hit ? s.white : s.c, 0, 0, 36, n, Math.round(x) - 18, e.y - n + 1, 36, n);
      for (let i = -2; i <= 2; i++) rect(g, '#5b3a2c', x + i * 4, e.y - 1 - (i & 1), 3, 2);
      break;
    }
    case 'crate': put(g, art('crate'), x, e.y, 12, 18, false, hit); break;
    case 'pruner': {
      const angry = e.mode === 'rev' || e.mode === 'charge', snip = angry ? Math.floor(t / 4) % 2 : e.mode === 'throw' && e.mt % 42 > 14 && e.mt % 42 < 26 ? 1 : 0;
      put(g, art('pruner', snip + (angry ? 2 : 0)), x + (e.mode === 'rev' ? (t & 2) - 1 : 0), e.y, 44, 63, e.face > 0, hit); break;
    }
    case 'valveTop': case 'valveLow': put(g, art('valve'), x, e.y, 18, 25, false, hit); break;
    case 'core': put(g, art('core', e.open ? 1 : 0), x, e.y, 20, 35, false, hit); break;
  }
}

export function drawBullet(g, b, x) {
  if (b.kind === 'lance') { const n = Math.hypot(b.vx, b.vy), dx = (b.vx / n) * 8, dy = (b.vy / n) * 8; line(g, '#2fb9ff', x - dx, b.y - dy, x + dx, b.y + dy, 3); line(g, '#fff', x - dx, b.y - dy, x + dx, b.y + dy); }
  else if (b.kind === 'seek') { disc(g, C.leafD, x, b.y, 3); disc(g, C.leafL, x, b.y, 2); rect(g, '#fff', x, b.y - 1, 1, 1); rect(g, C.leafL, x - b.vx * 1.6, b.y - b.vy * 1.6, 2, 2); }
  else if (b.kind === 'ember') { disc(g, C.red, x, b.y, 4); disc(g, C.coatL, x, b.y, 2); }
  else if (b.kind === 'fan') { line(g, '#fff', x, b.y, x - b.vx, b.y - b.vy, 2); disc(g, '#ff7ab8', x, b.y, 2); }
  else { line(g, C.coatD, x, b.y, x - b.vx, b.y - b.vy, 2); disc(g, C.coatL, x, b.y, 1); }
}
export function drawShot(g, s, x) {
  if (s.kind === 'flame') { const f = (s.t >> 2) & 1; disc(g, C.red, x, s.y - 1, 6, 7 + f * 2); disc(g, '#ff9a2b', x, s.y + 1, 4, 5 + f); disc(g, '#fff3a0', x, s.y + 3, 2, 3); }
  else if (s.kind === 'blade') {
    const a = s.t * 0.4; disc(g, C.dark, x, s.y, 7);
    for (let i = 0; i < 4; i++) line(g, i & 1 ? C.steel : '#fff', x, s.y, x + Math.cos(a + i * 1.57) * 7, s.y + Math.sin(a + i * 1.57) * 7, 3);
    disc(g, C.red, x, s.y, 2);
  } else { disc(g, '#3a1030', x, s.y, 4); disc(g, s.kind === 'spark' ? '#ff8a2b' : '#ff5fa2', x, s.y, 3); disc(g, '#fff', x, s.y, 1); }
}
export function weaponIcon(g, kind, x, y) {
  rect(g, C.dark, x - 7, y - 7, 14, 14); rect(g, { fan: '#d63a7c', lance: '#1c7fd0', seek: C.leafD, ember: C.rust, rivet: C.steelD }[kind], x - 6, y - 6, 12, 12);
  if (kind === 'fan') for (const d of [-4, 0, 4]) line(g, '#fff', x - 4, y, x + 4, y + d);
  else if (kind === 'lance') { line(g, '#9fe3ff', x - 4, y + 3, x + 4, y - 3, 3); line(g, '#fff', x - 4, y + 3, x + 4, y - 3); }
  else if (kind === 'seek') { disc(g, C.leafL, x - 1, y + 1, 3); line(g, '#fff', x + 1, y - 1, x + 4, y - 4); }
  else if (kind === 'ember') { disc(g, C.coatL, x, y + 1, 3); rect(g, C.red, x - 1, y - 5, 2, 3); }
  else { rect(g, C.steelL, x - 4, y - 1, 7, 3); rect(g, C.coatL, x + 3, y - 1, 2, 3); }
}
export function drawPickup(g, k, x) {
  const y = k.y - 9 + Math.sin(k.t * 0.1) * 2, glow = k.t % 20 < 10 ? '#fff' : C.coat;
  rect(g, glow, x - 8, y - 8, 16, 16); weaponIcon(g, k.weapon, x, y);
}
export function drawBit(g, b, x) {
  if (!b.boom) { rect(g, b.c, x, b.y, b.s, b.s); return; }
  const f = 1 - b.life / b.max, r = b.r * (0.4 + f * 0.8);
  if (f < 0.6) { disc(g, '#c43a2c', x, b.y, r); disc(g, '#ff9a2b', x, b.y, r * 0.75); disc(g, f < 0.25 ? '#fff' : '#ffe98a', x, b.y, r * (0.55 - f * 0.4)); }
  else for (let i = 0; i < 5; i++) disc(g, i & 1 ? '#6d6480' : '#4b4360', x + Math.cos(i * 1.26) * r * 0.7, b.y + Math.sin(i * 1.26) * r * 0.7 - f * 5, r * (1 - f) * 0.7);
}

// --- scenery ---------------------------------------------------------------------------------
function loop(w, draw) { const [c, g] = sheet(w, H); draw(g, (c2, x, y, r, ry) => { for (const o of [-w, 0, w]) disc(g, c2, x + o, y, r, ry); }); return c; }
const layers = {
  far: () => loop(320, (g, d) => { // glass domes of the greenhouse works on the horizon
    for (const [x, r] of [[60, 46], [180, 62], [280, 38]]) {
      disc(g, '#d9777f', x, 142, r); disc(g, '#ec9a86', x - 3, 144, r - 5);
      for (let i = -2; i <= 2; i++) line(g, '#c96678', x + i * r * 0.36, 144 - Math.sqrt(1 - (i * 0.36) ** 2) * r, x + i * r * 0.3, 146); rect(g, '#c96678', x - r, 122, r * 2, 1);
    }
    rect(g, '#c96678', 118, 74, 9, 80); rect(g, '#c96678', 236, 92, 7, 60); d('#f3b39a', 128, 66, 10, 5); d('#f3b39a', 142, 58, 14, 6); rect(g, '#b45873', 0, 140, 320, 84);
  }),
  mid: () => loop(384, (g, d) => {
    const r = rnd(11);
    for (let i = 0; i < 26; i++) d('#7a3f74', r() * 384, 122 + r() * 18, 16 + r() * 18, 12 + r() * 12);
    for (let i = 0; i < 7; i++) { const x = i * 55 + r() * 20; line(g, '#5d2f63', x, 190, x + 6, 84, 5); for (let k = 0; k < 6; k++) { const a = Math.PI + (k * Math.PI) / 5, X = x + 6 + Math.cos(a) * 24, Y = 88 + Math.sin(a) * 12 + Math.abs(Math.cos(a)) * 12; line(g, '#5d2f63', x + 6, 84, X, Y, 3); } }
    rect(g, '#5d2f63', 0, 146, 384, 80);
  }),
  near: () => loop(448, (g, d) => {
    const r = rnd(5);
    for (let i = 0; i < 34; i++) { const x = r() * 448, y = 140 + r() * 14; d('#2b3f63', x, y, 13 + r() * 14, 10 + r() * 10); d('#36567a', x - 3, y - 4, 7, 4); }
    for (let i = 0; i < 8; i++) { const x = 24 + i * 56; for (let k = -3; k <= 3; k++) line(g, k & 1 ? '#36567a' : '#2b3f63', x, 150, x + k * 8, 112 + Math.abs(k) * 7, 2); }
    rect(g, '#223252', 0, 152, 448, 80);
  }),
  wall: () => loop(256, g => { // inside the works
    rect(g, '#1d2742', 0, 0, 256, H);
    for (let x = 0; x < 256; x += 64) {
      rect(g, '#27355a', x + 2, 0, 60, H); rect(g, '#16203a', x, 0, 2, H);
      rect(g, '#101830', x + 12, 34, 40, 52); sky(once('tmp' + x, () => sheet(36, 48))[1], 36, 48, ['#ff9d6b', '#e2637a', '#7a3f8c']);
      g.drawImage(once('tmp' + x)[0], x + 14, 36); rect(g, '#101830', x + 31, 34, 2, 52); rect(g, '#101830', x + 12, 58, 40, 2);
    }
    for (let y = 100; y < H; y += 24) rect(g, '#16203a', 0, y, 256, 1);
  }),
  pipes: () => loop(320, (g, d) => {
    for (const [y, h, c, l] of [[20, 9, '#7d4a3c', '#b5724d'], [108, 12, '#3c6c74', '#5fa3a0']]) { rect(g, c, 0, y, 320, h); rect(g, l, 0, y + 2, 320, 2); for (let x = 20; x < 320; x += 80) rect(g, l, x, y - 2, 6, h + 4); }
    for (const x of [70, 230]) { rect(g, '#7d4a3c', x, 20, 11, 100); rect(g, '#b5724d', x + 2, 20, 2, 100); }
    for (const x of [140, 290]) { d('#121a30', x, 92, 13); d('#8fa0b0', x, 92, 11); d('#f5efd8', x, 92, 8); line(g, '#e2503f', x, 92, x + 5, 87); }
    const r = rnd(3); for (let i = 0; i < 9; i++) { const x = r() * 320, n = 14 + r() * 34; line(g, '#2c7a3f', x, 0, x + 3, n, 2); d('#5fb53c', x + 3, n, 3, 2); d('#2c7a3f', x - 1, n * 0.5, 3, 2); }
  }),
};
function tileable(g, key, off) { const c = once('L' + key, layers[key]); let x = -(((Math.round(off) % c.width) + c.width) % c.width); for (; x < 320; x += c.width) g.drawImage(c, x, 0); }

export function drawBackdrop(g, cam) {
  const door = Math.round(INDOORS_X - cam);
  if (door > 0) {
    g.drawImage(once('sky', () => { const [c, k] = sheet(320, H); sky(k, 320, H, ['#2f3f86', '#6a4f9c', '#c9638f', '#f5936f', '#ffd08a', '#ffe6b0']); disc(k, '#ffeec0', 236, 62, 23); disc(k, '#fff9e2', 234, 60, 20); return c; }), 0, 0);
    tileable(g, 'far', cam * 0.12); tileable(g, 'mid', cam * 0.3); tileable(g, 'near', cam * 0.55);
  }
  if (door < 320) {
    g.save(); g.beginPath(); g.rect(Math.max(0, door), 0, 320, H); g.clip(); tileable(g, 'wall', cam * 0.35); tileable(g, 'pipes', cam * 0.6); g.restore();
    if (door > -20) { rect(g, '#121a30', door - 6, 0, 14, 160); rect(g, '#8fa0b0', door - 4, 0, 4, 160); for (let y = 6; y < 160; y += 16) rect(g, '#d98a1f', door + 2, y, 4, 8); }
  }
}

// The ground is painted once in strips of 16 columns.
function strip(w, n) {
  return once('S' + n, () => {
    const [c, g] = sheet(256, H), r = rnd(n + 77);
    for (let k = 0; k < 16; k++) for (let row = 0; row < ROWS; row++) {
      const col = n * 16 + k, t = w.tile(col, row), x = k * T, y = row * T; if (!t || col >= COLS) continue;
      const inside = col * T >= INDOORS_X, up = w.tile(col, row - 1) !== 1, L = w.tile(col - 1, row) !== 1, R = w.tile(col + 1, row) !== 1;
      if (t === 2 && inside) { rect(g, '#121a30', x, y, 16, 7); rect(g, '#8fa0b0', x, y, 16, 2); rect(g, '#ffc931', x, y + 2, 16, 1); for (let i = 0; i < 16; i += 4) rect(g, '#5c6b86', x + i, y + 4, 2, 2); }
      else if (t === 2) { rect(g, '#5b2f35', x, y, 16, 8); rect(g, '#b9783f', x, y + 2, 16, 3); rect(g, '#7a4a28', x + r() * 10, y + 4, 5, 1); rect(g, '#7fcf3f', x, y, 16, 2); for (let i = 0; i < 4; i++) rect(g, '#4a9a3c', x + r() * 15, y + 2, 1, 1 + r() * 5); }
      else if (inside) {
        rect(g, '#39456b', x, y, 16, 16); rect(g, '#4d5c86', x, y, 15, 1); rect(g, '#4d5c86', x, y, 1, 15); rect(g, '#242d4d', x, y + 15, 16, 1); rect(g, '#242d4d', x + 15, y, 1, 16); rect(g, '#7e8db4', x + 3, y + 3, 1, 1); rect(g, '#7e8db4', x + 12, y + 12, 1, 1);
        if (up) { rect(g, '#aebccb', x, y, 16, 3); rect(g, '#121a30', x, y + 3, 16, 5); for (let i = -4; i < 16; i += 8) poly(g, '#ffc931', [[x + Math.max(0, i), y + 8], [x + Math.max(0, i + 4), y + 8], [x + Math.min(16, i + 9), y + 3], [x + Math.min(16, i + 5), y + 3]]); }
      } else {
        rect(g, '#5b3140', x, y, 16, 16); for (let i = 0; i < 5; i++) rect(g, r() < 0.5 ? '#74404a' : '#45243a', x + r() * 13, y + r() * 14, 2 + r() * 3, 2);
        if (r() < 0.16) { disc(g, '#8f6a72', x + 8, y + 9, 3, 2); rect(g, '#b8929a', x + 6, y + 7, 3, 1); }
        if (L) rect(g, '#8a4f50', x, y, 2, 16); if (R) rect(g, '#3a1d33', x + 14, y, 2, 16);
        if (up) { rect(g, '#3f8f3c', x, y, 16, 6); rect(g, '#8fdc48', x, y, 16, 2); for (let i = 0; i < 7; i++) { const X = x + r() * 15; rect(g, '#3f8f3c', X, y + 5, 2, 1 + r() * 5); rect(g, '#8fdc48', X, y - 1 - r() * 2, 1, 3); } }
      }
      if (up && !inside && t === 1 && r() < 0.2) { rect(g, '#3f8f3c', x + 7, y - 6, 1, 6); disc(g, r() < 0.5 ? '#ff7ab8' : '#fff', x + 7, y - 7, 2); rect(g, '#ffc931', x + 7, y - 7, 1, 1); }
    }
    return c;
  });
}
export function drawGround(g, w, cam, time) {
  const a = Math.floor(cam / 256);
  for (let c = Math.floor(cam / T); c <= (cam + 320) / T; c++) if (w.tile(c, 13) === 0) {
    const x = c * T - cam, hot = c * T > INDOORS_X, y = 198 + Math.round(Math.sin(time * 0.05 + c));
    rect(g, hot ? '#1a1228' : '#1b3350', x, 160, 17, 64); rect(g, hot ? '#e8542c' : '#1f8fa0', x, y, 17, 30); rect(g, hot ? '#ffd23f' : '#8ff0dc', x, y, 17, 2); rect(g, hot ? '#ff9a2b' : '#4cc4c0', x + ((time >> 4) + c * 5) % 12, y + 6, 5, 1);
  }
  for (let n = a; n * 256 < cam + 320; n++) g.drawImage(strip(w, n), Math.round(n * 256 - cam), 0);
}
// The boiler's body, behind its valves and core
export function drawBoiler(g, x, w) {
  const b = once('boiler', () => sprite(104, 150, k => {
    rect(k, C.rustD, 14, 28, 88, 120); rect(k, C.rust, 14, 28, 60, 120); rect(k, C.rustL, 18, 30, 6, 116); disc(k, C.rust, 56, 32, 44, 26); disc(k, C.rustL, 42, 18, 16, 5);
    for (const y of [44, 88, 136]) { rect(k, C.steelD, 10, y, 92, 7); rect(k, C.steel, 10, y, 92, 2); for (let i = 14; i < 100; i += 10) rect(k, C.steelL, i, y + 3, 2, 2); }
    rect(k, C.steelD, 40, 0, 12, 14); rect(k, C.steelD, 72, 2, 12, 20); rect(k, C.red, 38, 0, 16, 3); rect(k, C.red, 70, 0, 16, 3);
    rect(k, C.dark, 24, 58, 26, 8); rect(k, C.dark, 60, 58, 26, 8); poly(k, C.coatL, [[26, 60], [48, 63], [48, 65], [28, 65]]); poly(k, C.coatL, [[84, 60], [62, 63], [62, 65], [82, 65]]);
    for (let i = 0; i < 9; i++) { line(k, C.leafD, 96 - i * 3, 148, 98 - i * 9, 116 + i * 3, 2); disc(k, C.leaf, 98 - i * 9, 116 + i * 3, 3, 2); }
  }));
  put(g, b, x, 161, 0, 150, false, false);
  if (w.time % 6 === 0 && w.state === 'play') for (const o of [46, 78]) w.bits.push({ x: x + w.cam + o, y: 10, vx: -0.2 + Math.random() * 0.4, vy: -0.6, life: 26, c: '#8d99a6', s: 2 });
}
export function drawCover(g, time, cam = time * 0.5) { // title picture
  drawBackdrop(g, cam);
}
