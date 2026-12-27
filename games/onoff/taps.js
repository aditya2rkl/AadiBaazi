// Added for the cartridge: ONOFF's menus were keyboard only, so turn taps into key presses.
document.addEventListener('pointerdown', e => {
  const press = key => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  const shown = id => !document.getElementById(id).hasAttribute('hidden');
  if (shown('title')) {
    const items = [...document.querySelectorAll('#title .item')].slice(0, 2);
    const away = items.map(i => { const r = i.getBoundingClientRect(); return Math.abs(e.clientY - (r.top + r.height / 2)); });
    const pick = away.indexOf(Math.min(...away)); if (away[pick] > innerHeight * 0.09) return;
    press('ArrowUp'); press('ArrowUp'); for (let i = 0; i < pick; i++) press('ArrowDown');
    press('Enter');
  } else if (shown('controls') || (shown('game') && shown('congrats'))) press('Enter');
});
