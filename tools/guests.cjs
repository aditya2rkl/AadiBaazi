// Tries every borrowed game from the menu: node tools/guests.cjs <output folder> [--covers]   (needs `npm start` running)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const out = process.argv[2] || 'shots', covers = process.argv.includes('--covers'), base = 'http://localhost:8080/';
fs.mkdirSync(out, { recursive: true });
const wait = (p, ms) => p.waitForTimeout(ms);
const GAMES = {
  'retro-racer': { i: 1, probe: 'RR.game.state + "|" + Math.round(RR.game.position) + "|" + RR.game.playerX.toFixed(3)', async play(p, t) {
    await t.tap(590, 300); await wait(p, 4300); await t.hold('[data-key=jump]', 1500); const a = await t.probe(); await t.hold('#dpad', 500, 0.35); const b = await t.probe();
    return [['drives', +a.split('|')[1] > 500], ['steers', a.split('|')[2] !== b.split('|')[2]]]; } },
  'neon-breaker': { i: 2, probe: 'NB.game.state + "|" + Math.round(NB.game.paddle.x) + "|" + NB.game.score', async play(p, t) {
    await t.frame().locator('#panel-action').tap(); await wait(p, 300); const a = await t.probe(); await t.tap(400, 650); await wait(p, 1800); const b = await t.probe();
    return [['starts', a.startsWith('ready')], ['serves and hits bricks', +b.split('|')[2] > 0], ['paddle follows finger', a.split('|')[1] !== b.split('|')[1]]]; } },
  unirush: { i: 3, probe: 'mode + "|" + snake[0].x + "," + snake[0].y + "|" + lives', async play(p, t) {
    await t.tap(590, 500); await wait(p, 900); const a = await t.probe(); await t.swipe(590, 400, 0, -120); const turned = await t.frame().locator('body').evaluate(() => new Promise(r => { const t0 = Date.now(); (function look() { if (dir.y === -1) r(true); else if (Date.now() - t0 > 1500) r(false); else setTimeout(look, 15); })(); }));
    return [['starts', a.startsWith('play')], ['swipe turns', turned]]; } },
  onoff: { i: 4, probe: '(document.getElementById("game").hasAttribute("hidden") ? "menu" : "play") + "|" + document.querySelector("#game > svg:has(#guy)").getAttribute("x") + "|" + document.querySelector("#game > svg:has(#guy)").getAttribute("y") + "|" + document.body.className', async play(p, t) {
    const r = await t.frame().locator('#title .item').first().boundingBox(); await t.tap(r.x + r.width / 2, r.y + r.height / 2); await wait(p, 700); const a = await t.probe();
    await t.hold('#dpad', 250, 0.35); const b = await t.probe(); await t.hold('[data-key=fire]', 90); const s = await t.probe();
    return [['starts', a.startsWith('play')], ['switches', b.split('|')[3] !== s.split('|')[3]], ['runs', a.split('|')[1] !== b.split('|')[1]]]; } },
};
(async () => {
  const browser = await chromium.launch(); let bad = 0;
  await Promise.all(Object.entries(GAMES).map(async ([id, G]) => {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), p = await ctx.newPage(), errors = [], away = [];
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && !/cover/.test(m.location().url) && errors.push(m.text()));
    p.on('request', r => { if (/^http/.test(r.url()) && !r.url().startsWith(base)) away.push(r.url()); });
    const cdp = await ctx.newCDPSession(p), send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
    const frame = () => p.frames().find(f => f.url().includes('/games/'));
    const t = { frame: () => p.frameLocator('#guest iframe'), tap: (x, y) => p.touchscreen.tap(x, y), probe: () => frame().evaluate(G.probe),
      async hold(sel, ms, dx = 0) { const r = await p.locator(sel).boundingBox(); await send('touchStart', [[r.x + r.width * (0.5 + dx), r.y + r.height / 2]]); await wait(p, ms); await send('touchEnd', []); await wait(p, 60); },
      async swipe(x, y, dx, dy) { await send('touchStart', [[x, y]]); for (let k = 1; k < 5; k++) await send('touchMove', [[x + dx * k / 4, y + dy * k / 4]]); await send('touchEnd', []); } };
    const checks = [], menuTap = async (x, y) => { await p.touchscreen.tap(3 + x / 320 * 1171, y / 224 * 820); await wait(p, 200); };
    try {
      await p.goto(base + '?debug'); await wait(p, 500); await menuTap(80, 71 + G.i * 17); await menuTap(238, 110); await wait(p, 900);
      await p.screenshot({ path: path.join(out, id + '-1.png') }); checks.push(...await G.play(p, t)); await p.screenshot({ path: path.join(out, id + '-2.png') });
      if (covers) { await p.locator('#controls').evaluate(e => { e.style.visibility = 'hidden'; }); const png = await p.screenshot({ clip: { x: 60, y: 60, width: 1060, height: 742 } }); await p.locator('#controls').evaluate(e => { e.style.visibility = ''; });
        const url = await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = 280; c.height = 196; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 280, 196); return c.toDataURL(); }, png.toString('base64'));
        fs.writeFileSync(path.join(__dirname, `../games/${id}/cover.png`), Buffer.from(url.split(',')[1], 'base64')); }
      await p.locator('[data-key=pause]').tap(); await wait(p, 250); const a = await t.probe(); await wait(p, 900); checks.push(['pause freezes', a === await t.probe()]);
      if (id === 'onoff') await p.screenshot({ path: path.join(out, 'pause.png') });
      await menuTap(160, 104); checks.push(['resumes', await p.evaluate(() => cartridge.scene.playing === true)]);
      await p.locator('[data-key=pause]').tap(); await wait(p, 200); await menuTap(160, 155); checks.push(['quits to menu', await p.evaluate(() => !document.querySelector('#guest iframe'))]);
      if (!covers) { await p.evaluate(() => navigator.serviceWorker.ready); await wait(p, 600); await ctx.setOffline(true); await p.goto(base + '?debug'); await wait(p, 500); await menuTap(80, 71 + G.i * 17); await menuTap(238, 110); await wait(p, 900); checks.push(['works offline', !!(await t.probe())]); }
    } catch (e) { errors.push('TEST ' + e.message.slice(0, 250)); await p.screenshot({ path: path.join(out, id + '-fail.png') }); }
    const failed = checks.filter(c => !c[1]).map(c => c[0]); if (failed.length || errors.length || away.length) bad = 1;
    console.log(id, '| passed:', checks.filter(c => c[1]).map(c => c[0]).join(', '), '| FAILED:', failed, '| errors:', errors, '| outside requests:', away.length);
  }));
  await browser.close(); process.exit(bad);
})();
