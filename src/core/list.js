// A vertical menu that works with taps, keys and controllers.
import { text, rect, textWidth } from './gfx.js';
import { fx } from './audio.js';
export class List {
  constructor(items) { this.items = items; this.i = 0; }
  // items: [{ label: string | () => string, run }]
  update(input) {
    const n = this.items.length;
    if (input.tap && this.box) {
      const k = Math.floor((input.tap.y - this.box.y) / this.box.gap);
      if (k >= 0 && k < n && Math.abs(input.tap.x - this.box.x) < this.box.w / 2 + 16) { this.i = k; fx('pick'); this.items[k].run(); return; }
    }
    if (input.upPressed || input.downPressed) { this.i = (this.i + (input.downPressed ? 1 : n - 1)) % n; fx('move'); }
    if (input.startPressed || input.jumpPressed || input.firePressed) { fx('pick'); this.items[this.i].run(); }
  }
  draw(g, x, y, time, gap = 17) {
    const labels = this.items.map(o => (typeof o.label === 'function' ? o.label() : o.label));
    const w = Math.max(...labels.map(l => textWidth(l))) + 30;
    this.box = { x, y, gap, w };
    labels.forEach((l, k) => {
      const yy = y + k * gap, sel = k === this.i;
      if (sel) rect(g, time % 40 < 24 ? '#ff6b57' : '#e2503f', x - w / 2, yy + 1, w, gap - 3);
      text(g, l, x, yy + (gap - 7) / 2, sel ? '#fff' : '#ffe9b0', { align: 'center' });
    });
  }
}
