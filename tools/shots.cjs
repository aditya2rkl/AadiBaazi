// Usage: node tools/shots.cjs <output folder>   (needs Playwright and `npm start` running)
// Saves the app icons, then plays the game with the test bot and photographs it.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const out = process.argv[2] || 'shots', base = 'http://localhost:8080/';
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(), errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(base + 'tools/icons.html'); await page.waitForFunction('window.done');
  for (const n of [180, 192, 512]) {
    const url = await page.evaluate(n => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(document.getElementById('c'), 0, 0, n, n); return c.toDataURL(); }, n);
    fs.writeFileSync(path.join(__dirname, `../icons/icon-${n}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  const shot = n => page.screenshot({ path: path.join(out, n + '.png') });
  await page.goto(base + '?debug'); await page.waitForTimeout(600); await shot('1-menu');
  const tap = (x, y) => page.touchscreen.tap((x / 320) * 1174 + 3, (y / 224) * 820);
  await tap(160, 213); await page.waitForTimeout(200); await shot('1b-credits'); await tap(160, 100); await page.waitForTimeout(150);
  await tap(238, 110); await page.waitForTimeout(500); await shot('2-title');
  await tap(220, 120); await page.waitForTimeout(200); await shot('3-help'); await tap(160, 100); await page.waitForTimeout(150);
  await tap(220, 86); await page.waitForTimeout(700); await shot('4-start');
  // Hand the pad to the bot, running the rules ahead of the clock, and stop at chosen places
  for (const [name, x, wait] of [['5-jungle', 560], ['6-hill', 1010], ['7-pruner', 0, 'THE PRUNER'], ['8-works', 2130], ['9-sludge', 3190], ['10-boiler', 0, 'MOTHER BOILER'], ['11-core', 0, 'core'], ['12-won', 0, 'won']]) {
    const ok = await page.evaluate(async ([x, wait]) => {
      const { botInput } = await import('./tests/bot.js'), w = window.cartridge.scene.world; w.god = true;
      let held = 0;
      for (let i = 0; i < 30000; i++) {
        w.update(botInput(w)); w.sounds.length = 0;
        const hit = !wait ? w.player.x > x : wait === 'won' ? w.state === 'won' && w.stateT > 60 : wait === 'core' ? w.enemies.some(e => e.type === 'core' && e.open && e.hp < 45) : w.boss?.name === wait;
        if (hit && ++held > (wait && wait !== 'won' && wait !== 'core' ? 170 : 0)) return true;
      }
      return false;
    }, [x, wait]);
    if (!ok) errors.push('bot never reached ' + name);
    await page.waitForTimeout(40); await shot(name);
  }
  await page.waitForTimeout(4500); await shot('13-results');
  // Offline: a reload with the network off must still start
  await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(500); await ctx.setOffline(true); await page.goto(base + '?debug');
  await page.waitForTimeout(600); console.log('offline start:', await page.evaluate(() => !!window.cartridge?.scene)); await ctx.setOffline(false);
  console.log('high score kept:', await page.evaluate(() => localStorage.getItem('aadi-baazi')));
  console.log('errors:', errors); await browser.close(); process.exit(errors.length ? 1 : 0);
})();
