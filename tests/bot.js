// A simple player: runs right, hops gaps and walls, and lines up diagonal shots on bosses.
import { T } from '../src/games/rustbloom/level.js';
export function botInput(w) {
  const p = w.player, i = { left: false, right: false, up: false, down: false, jump: true, jumpPressed: false, fire: true, lock: false };
  if (p.dead) return i;
  const stand = x => { for (let r = Math.max(0, Math.ceil(p.y / T - 0.01)); r < 14; r++) if (w.tile(Math.floor(x / T), r)) return true; return false; };
  if (w.boss) {
    const e = w.boss.parts.find(q => !q.gone);
    if (e) {
      const up = p.y - 17 - (e.y - e.h / 2), dir = e.x > p.x ? 1 : -1;
      if (up < 14) { i[dir > 0 ? 'right' : 'left'] = Math.abs(e.x - p.x) > 90 || p.face !== dir; return i; }
      const want = Math.min(e.x - up, w.boss.name === 'MOTHER BOILER' ? w.lock + 224 : Infinity); // stay in front of the boiler
      if (Math.abs(p.x - want) > 3) i[want > p.x ? 'right' : 'left'] = true;
      else i.right = i.up = i.lock = true;
      return i;
    }
  }
  i.right = true;
  if (p.on) { if (!stand(p.x + 9) || w.solid(p.x + 12, p.y - 4)) i.jumpPressed = true; }
  else if (p.vy > 0 && stand(p.x) && !stand(p.x + 14)) i.right = false;
  return i;
}
