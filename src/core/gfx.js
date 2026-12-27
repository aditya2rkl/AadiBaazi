// Pixel drawing helpers shared by every game.
export const W = 320, H = 224;

export function sheet(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false;
  return [c, g];
}
export function rect(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
export function disc(g, c, x, y, r, ry = r) {
  g.fillStyle = c;
  for (let j = -Math.ceil(ry); j <= ry; j++) {
    const k = 1 - (j * j) / (ry * ry + 0.01); if (k < 0) continue;
    const w = Math.round(r * Math.sqrt(k)); g.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2 + 1, 1);
  }
}
export function line(g, c, x0, y0, x1, y1, t = 1) {
  g.fillStyle = c;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), o = Math.floor(t / 2);
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n) - o, Math.round(y0 + ((y1 - y0) * i) / n) - o, t, t);
}
export function poly(g, c, pts) {
  g.fillStyle = c;
  const ys = pts.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs = [];
    pts.forEach(([x0, y0], i) => {
      const [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y + 0.5) !== (y1 <= y + 0.5)) xs.push(x0 + ((y + 0.5 - y0) / (y1 - y0)) * (x1 - x0));
    });
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1);
  }
}
// Draws a sprite once, gives it a dark outline, and makes the white "hit" version.
export function sprite(w, h, draw, outline = [24, 16, 38]) {
  const [c, g] = sheet(w, h); draw(g);
  const d = g.getImageData(0, 0, w, h), a = d.data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 0;
  const src = new Uint8ClampedArray(a);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) a.set([...outline, 255], (y * w + x) * 4);
  g.putImageData(d, 0, 0);
  const [f, fg] = sheet(w, h); fg.drawImage(c, 0, 0); fg.globalCompositeOperation = 'source-in'; fg.fillStyle = '#fff'; fg.fillRect(0, 0, w, h);
  return { c, white: f, w, h };
}
// ax, ay: the point in the sprite that lands on x, y
export function put(g, s, x, y, ax = s.w / 2, ay = s.h, flip = false, white = false) {
  const im = white ? s.white : s.c; x = Math.round(x); y = Math.round(y);
  if (!flip) { g.drawImage(im, x - ax, y - ay); return; }
  g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(im, -ax, -ay); g.restore();
}
// Vertical gradient with a checker dither between bands, as 16-bit games did it.
export function sky(g, w, h, colors) {
  const n = colors.length - 1, band = h / n;
  for (let y = 0; y < h; y++) {
    const i = Math.min(n - 1, Math.floor(y / band)), f = (y - i * band) / band;
    g.fillStyle = colors[i]; g.fillRect(0, y, w, 1); g.fillStyle = colors[i + 1];
    if (f > 0.8) g.fillRect(0, y, w, 1);
    else if (f > 0.6) for (let x = y & 1; x < w; x += 2) g.fillRect(x, y, 1, 1);
    else if (f > 0.35 && y & 1) for (let x = (y >> 1 & 1) * 2; x < w; x += 4) g.fillRect(x, y, 1, 1);
  }
}

// 5x7 letters, five column bytes each, from space to Z
const FONT = ('0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649552250 0005030000 001C224100 0041221C00 14083E0814 08083E0808 0050300000 0808080808 0060600000 2010080402 ' +
  '3E5149453E 00427F4000 4261514946 2141454B31 1814127F10 2745454539 3C4A494930 0171090503 3649494936 064949291E 0036360000 0056360000 0814224100 1414141414 0041221408 0201510906 ' +
  '324979413E 7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090901 3E4149497A 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F020C027F 7F0408107F 3E4141413E ' +
  '7F09090906 3E4151215E 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 3F4038403F 6314081463 0708700807 6151494543').split(' ');
const glyphs = new Map();
function glyph(ch, color) {
  const key = ch + color; let c = glyphs.get(key);
  if (!c) {
    let g; [c, g] = sheet(5, 7); g.fillStyle = color;
    const f = FONT[ch.charCodeAt(0) - 32] || FONT[31];
    for (let x = 0; x < 5; x++) { const b = parseInt(f.substr(x * 2, 2), 16); for (let y = 0; y < 7; y++) if (b >> y & 1) g.fillRect(x, y, 1, 1); }
    glyphs.set(key, c);
  }
  return c;
}
export const textWidth = (s, k = 1) => (s.length * 6 - 1) * k;
export function text(g, s, x, y, color = '#fff', { k = 1, align = 'left', shadow = '#180f26' } = {}) {
  s = String(s).toUpperCase();
  if (align === 'center') x -= textWidth(s, k) / 2; else if (align === 'right') x -= textWidth(s, k);
  x = Math.round(x); y = Math.round(y);
  for (const [c, o] of shadow ? [[shadow, k], [color, 0]] : [[color, 0]])
    for (let i = 0; i < s.length; i++) if (s[i] !== ' ') g.drawImage(glyph(s[i], c), x + i * 6 * k + o, y + o, 5 * k, 7 * k);
}
export function panel(g, x, y, w, h, fill = '#21163a', edge = '#ffd23f') {
  rect(g, '#120b20', x - 2, y - 2, w + 4, h + 4); rect(g, edge, x - 1, y - 1, w + 2, h + 2); rect(g, fill, x, y, w, h);
}
