// Open-source games by other people. Sources and changes are listed in CREDITS.md.
// keys: which keys each cartridge button presses inside the game.
import { Guest } from '../core/guest.js';
const saved = (key, label = 'HIGH') => () => { let n = 0; try { n = Math.floor(+localStorage.getItem(key)) || 0; } catch { /* no saves */ } return `${label} ${String(n).padStart(6, '0')}`; };
const arrows = { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'] };
const pictures = new Map();
function borrowed(game) {
  game.start = exit => new Guest(game, exit);
  game.cover = () => { if (!pictures.has(game.id)) { const i = new Image(); i.src = `games/${game.id}/cover.png`; pictures.set(game.id, i); } return pictures.get(game.id); };
  return game;
}
export const BORROWED = [
  borrowed({ id: 'retro-racer', title: 'RETRO RACER', kind: 'ROAD RACING', by: 'MATTEO CESERANI', note: saved('retro-racer.highscore'), layout: 'two', pauseLow: true,
    labels: { jump: 'Gas', fire: 'Brake' }, keys: { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['Enter', 'ArrowUp'], fire: ['ArrowDown'], start: ['Enter'] } }),
  borrowed({ id: 'neon-breaker', title: 'NEON BREAKER', kind: 'BRICK BREAKER', by: 'YANG XIAOBING', note: saved('neon-breaker:best'), layout: 'none',
    keys: { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['Space'], fire: ['Space'], start: ['Space'] } }),
  borrowed({ id: 'unirush', title: 'UNIRUSH', kind: 'RAINBOW SNAKE', by: 'RUBEN', note: saved('unirushBest'), layout: 'none', pauseLow: true,
    keys: { ...arrows, jump: ['Enter'], fire: ['Enter'], start: ['Enter'] } }),
  borrowed({ id: 'onoff', title: 'ONOFF', kind: 'PLATFORMER', by: 'DANIEL MARINO + BRAD DUNBAR', note: () => '25 LEVELS', layout: 'two',
    labels: { jump: 'Jump', fire: 'Switch' }, keys: { left: ['ArrowLeft'], right: ['ArrowRight'], down: ['ArrowDown'], up: ['ArrowUp'], jump: ['Enter', 'ArrowUp'], fire: ['Space'], start: ['Enter'] } }),
];
