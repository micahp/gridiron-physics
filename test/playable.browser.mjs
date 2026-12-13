// Playable in a phone-sized browser: snap, drag the touch stick after the
// handoff, run to the whistle. The engine runs in a worker; the page draws.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { runPlayableSnap } from '../web/playable/session.js';

const OUT = new URL('../audit-output/playable-browser/', import.meta.url);
await mkdir(OUT, { recursive: true });
const port = 8766;
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { stdio: 'ignore', cwd: new URL('..', import.meta.url).pathname });
let browser;
try {
  await new Promise((r) => setTimeout(r, 800));
  browser = await chromium.launch({
    headless: true, executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.stack || e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const cdp = await page.context().newCDPSession(page);
  await page.goto(`http://127.0.0.1:${port}/playable.html`);
  await page.waitForFunction(() => document.querySelector('#field')?.dataset.ready === 'true');
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(width <= 390, `horizontal scroll at phone width: ${width}`);
  // Camera per drawn frame: [ms, live frames, x, y, z].
  const camLog = (ms) => page.evaluate((ms) => new Promise((done) => {
    const rows = [], t0 = performance.now(), c = window.__playableCamera;
    const loop = () => { rows.push([performance.now() - t0, window.__playable.frames ?? 0, c.position.x, c.position.y, c.position.z]); performance.now() - t0 < ms ? requestAnimationFrame(loop) : done(rows); };
    requestAnimationFrame(loop);
  }), ms);
  // The camera must not glide in when the page opens (it swung 178 degrees
  // across the field before 2026-12-12).
  {
    const rows = await camLog(1500);
    const travel = rows.slice(1).reduce((a, r, k) => a + Math.hypot(r[2] - rows[k][2], r[3] - rows[k][3], r[4] - rows[k][4]), 0);
    assert.ok(travel < 1, `camera glides after the page opens: ${travel.toFixed(1)} yd`);
  }
  // On a snap's first drawn frames the chase camera is already behind the
  // backfield (about 11 yd behind the RB), not gliding in from the last play.
  const checkCut = async (rows, n) => {
    const { line_of_scrimmage: los, direction: dir } = await page.evaluate(() => window.__playable.start);
    const k = rows.findIndex((r) => r[1] > 0);
    assert.ok(k >= 0, `snap ${n}: no frame drawn`);
    for (const r of rows.slice(k + 2, k + 6)) {
      const behind = dir * (los - r[2]);
      assert.ok(behind > 10 && behind < 25 && Math.abs(r[3] - 6.5) < 1.5, `snap ${n}: camera not in place at the start (${behind.toFixed(1)} yd behind the line, ${r[3].toFixed(1)} yd high)`);
    }
  };

  for (const [i, drag] of [[0, { dx: 0, dy: -50 }], [1, { dx: 45, dy: -25 }]]) {
    // Hold the stick before the snap, as a thumb would; the engine reads it
    // only after the handoff. Real touches through the Chrome DevTools
    // protocol, so pointer capture works as on a phone.
    const zone = await page.locator('.stick-zone').boundingBox();
    const x0 = zone.x + 90, y0 = zone.y + zone.height - 140;
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await touch('touchStart', x0, y0);
    for (let k = 1; k <= 5; k++) await touch('touchMove', x0 + drag.dx * k / 5, y0 + drag.dy * k / 5);
    await page.waitForFunction(() => Math.hypot(window.__playable.stick?.x ?? 0, window.__playable.stick?.y ?? 0) > 0.5);
    const cam = camLog(3000);
    await page.locator('#snap').dispatchEvent('pointerdown');
    await page.locator('#snap').dispatchEvent('pointerup');
    await page.waitForFunction((n) => window.__playable.snaps === n, i + 1, { timeout: 20000 });
    await page.waitForFunction((n) => window.__playable.end && window.__playable.end.n === n, i + 1, { timeout: 60000 });
    await touch('touchEnd');
    await checkCut(await cam, i + 1);
    const s = await page.evaluate(() => window.__playable);
    assert.ok(s.end.human_control, `snap ${i + 1}: the stick never drove the carrier`);
    assert.ok(s.end.input_log.length > 0 && s.end.input_log[0].t >= s.end.events.find((e) => e.type === 'handoff').t - 1e-9);
    assert.ok(s.end.terminal || s.end.failure, 'no end state');
    assert.ok(s.frames > 30, 'no live frames drawn');
    await page.screenshot({ path: new URL(`snap-${i + 1}.png`, OUT).pathname, timeout: 90000 });
    if (errors.length) console.log(errors);
    console.log(`snap ${i + 1}: ${s.end.terminal?.reason ?? s.end.failure.reason} ${s.end.terminal?.yards_gained?.toFixed(1) ?? ''} yd, frames ${s.frames}, max engine lag ${s.lagMax.toFixed(3)} s`);
  }
  // No touch: the phone must play the same snap as the engine alone.
  const cam3 = camLog(3000);
  await page.locator('#snap').dispatchEvent('pointerdown');
  await page.locator('#snap').dispatchEvent('pointerup');
  await page.waitForFunction(() => window.__playable.end && window.__playable.end.n === 3, null, { timeout: 60000 });
  await checkCut(await cam3, 3);
  const idle = await page.evaluate(() => window.__playable);
  const engine = runPlayableSnap(idle.start.setup).result;
  assert.equal(idle.end.human_control ?? null, null, 'no touch, but the stick took control');
  assert.deepEqual(idle.end.input_log, [], 'no touch, but input was logged');
  assert.deepEqual(idle.end.terminal, engine.terminal, 'no-touch snap differs from the engine run');
  console.log(`snap 3 (no touch): ${idle.end.terminal?.reason} ${idle.end.terminal?.yards_gained?.toFixed(1)} yd, same as the engine`);
  // A thumb barely off centre: the RB drifts sideways behind the line and
  // never attacks it. The defense must resolve the play (before 2026-12-12 a
  // stalled carrier could end in the no-progress watchdog).
  await page.locator('#front').selectOption('base_43_under');
  await page.locator('#shell').selectOption('zone');
  {
    const zone = await page.locator('.stick-zone').boundingBox();
    const x0 = zone.x + 90, y0 = zone.y + zone.height - 140;
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await touch('touchStart', x0, y0);
    await touch('touchMove', x0 + 9, y0);
    await page.waitForFunction(() => Math.hypot(window.__playable.stick?.x ?? 0, window.__playable.stick?.y ?? 0) > 0.1);
    await page.locator('#snap').dispatchEvent('pointerdown');
    await page.locator('#snap').dispatchEvent('pointerup');
    await page.waitForFunction(() => window.__playable.end && window.__playable.end.n === 4, null, { timeout: 60000 });
    await touch('touchEnd');
  }
  const creep = await page.evaluate(() => window.__playable);
  assert.ok(creep.end.human_control, 'snap 4: the drifting stick never drove the carrier');
  assert.ok(creep.end.terminal, `snap 4: a drifting carrier was not resolved (${creep.end.failure?.reason})`);
  console.log(`snap 4 (drifting carrier): ${creep.end.terminal.reason} ${creep.end.terminal.yards_gained.toFixed(1)} yd`);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.kill();
}
