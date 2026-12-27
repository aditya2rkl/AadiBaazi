// Plays with real multi-touch events: node tools/touch.cjs  (needs `npm start` running)
const { chromium } = require('playwright'), assert = require('assert');
(async () => {
  const b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const cdp = await page.context().newCDPSession(page), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const at = async (sel, dx = 0, dy = 0) => { const r = await page.locator(sel).boundingBox(); return [r.x + r.width * (0.5 + dx), r.y + r.height * (0.5 + dy)]; };
  const state = () => page.evaluate(() => { const s = cartridge.scene, w = s.world, p = w?.player; return { mode: s.mode, x: p?.x, y: p?.y, ay: p?.ay, ax: p?.ax, shots: w?.bullets.length }; });
  await page.goto('http://localhost:8080/?debug'); await page.waitForTimeout(400);
  await page.touchscreen.tap(870, 400); await page.waitForTimeout(150); await page.touchscreen.tap(810, 315); await page.waitForTimeout(500);
  const a = await state(); assert.equal(a.mode, 'play');
  const right = await at('#dpad', 0.35), upRight = await at('#dpad', 0.28, -0.28), fire = await at('[data-key=fire]'), jump = await at('[data-key=jump]');
  await touch('touchStart', [right, fire]); await page.waitForTimeout(400);
  const c = await state(); assert.ok(c.x > a.x + 20, 'runs right'); assert.ok(c.shots > 0, 'fires while running');
  await touch('touchMove', [upRight, fire]); await page.waitForTimeout(100);
  const d = await state(); assert.deepEqual([d.ax, d.ay], [1, -1], 'thumb slides to diagonal aim');
  await touch('touchStart', [upRight, fire, jump]); await page.waitForTimeout(200); assert.ok((await state()).y < c.y - 15, 'three fingers: jumps too');
  await touch('touchEnd', []); await page.waitForTimeout(700); const e = await state(); await page.waitForTimeout(200); assert.equal((await state()).x, e.x, 'stops on release');
  await page.touchscreen.tap(...await at('[data-key=pause]')); await page.waitForTimeout(150); assert.equal((await state()).mode, 'pause'); assert.ok(await page.locator('#controls').isHidden());
  await page.touchscreen.tap(590, 360); await page.waitForTimeout(150); assert.equal((await state()).mode, 'play', 'resumes');
  assert.deepEqual(errors, []); console.log('touch: ok'); await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
