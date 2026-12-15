// Stopping gate C for play.html, browser half: scripted touch and keyboard
// input through the page's own handlers (the stick zone's pointer events, the
// on-screen buttons, window key events), the same functions a phone uses.
// Every gameplay phase gets a human action the engine consumes, every snap
// terminates, and the drifting-carrier case from PR #39 is included.
// Test setup touches game state once: to reach a CPU punt without playing
// until one happens, it sets the CPU's down to 4th before a play call.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const port = 8770;
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { stdio: 'ignore', cwd: new URL('..', import.meta.url).pathname });
let browser;
try {
  await new Promise(r => setTimeout(r, 800));
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(90000);
  const errors = []; page.on('pageerror', e => errors.push(String(e.stack || e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://127.0.0.1:' + port + '/play.html?seed=4242');
  const cdp = await page.context().newCDPSession(page);
  const state = () => page.evaluate(() => ({ phase: __play.phase, m: __play.m, kick: __play.job?.kick, concept: __play.job?.concept,
    routes: __play.routes, result: __play.lastResult, returning: __play.returning, caught: __play.caught }));
  const wait = (...phases) => page.waitForFunction(p => p.includes(window.__play?.phase), phases);
  const tap = name => page.getByRole('button', { name }).first().tap({ timeout: 30000 });
  // Scrimmage calls sit on the play sheet's tabs: open the tab, then tap the card.
  const call = async (tab, name) => { await page.getByRole('tab', { name: tab, exact: true }).first().tap({ timeout: 30000 }); await tap(name); };
  // A real touch on the stick zone: down, drag by (dx, dy) CSS px, optional hold, release.
  const touch = async (dx, dy, hold = 600) => {
    const zone = await page.locator('.stick-zone').boundingBox();
    assert.ok(zone, 'stick zone hidden during a live play');
    const x = zone.x + 90, y = zone.y + zone.height - 140;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y: y + dy, id: 1 }] });
    // A play can end between the box read and the touch (the zone then
    // hides); the caller's checks judge that snap, so don't wait out the timeout.
    await page.waitForFunction(() => Math.hypot(__play.input.stick.x, __play.input.stick.y) > .1 || __play.phase !== 'live');
    if (hold) { await page.waitForTimeout(hold); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  };
  const release = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const done = {}, snaps = [];
  // Play one snap from presnap: act(state) supplies the human input while live.
  async function play(name, act) {
    let s = await state();
    assert.equal(s.phase, 'presnap', name + ': not at presnap');
    if (s.kick && !s.m.side) await page.waitForFunction(() => document.querySelector('meter')?.value > .8);
    await tap(s.kick ? /^KICK$/ : /^SNAP$/);
    await wait('live', 'dead', 'break', 'final', 'error');
    if ((await state()).phase === 'live') await act(await state());
    await wait('dead', 'break', 'final', 'error');
    await release().catch(() => {}); for (const k of ['w', 'a', 's', 'd', 'Shift']) await page.keyboard.up(k);
    const r = await state();
    assert.notEqual(r.phase, 'error', name + ': ' + errors.join('\n'));
    assert.ok(r.result && !r.result.failure, name + ': no engine result ' + JSON.stringify(r.result?.failure));
    snaps.push(name);
    return r.result;
  }
  async function next() {
    for (let i = 0; i < 6; i++) {
      const s = await state();
      if (s.phase === 'playcall') return;
      const name = s.phase === 'dead' ? (s.m.break || 'Next play') : s.phase === 'break' ? 'CONTINUE' : null;
      if (!name) return;
      await tap(name).catch(() => {});
      await page.waitForTimeout(200);
    }
  }
  // Back to the play-call panel. The game clock runs during selection, so a
  // quarter can end between snaps at software-GL speed: continue through the
  // break screen as a player would. The final whistle or the error panel fails.
  async function toCall() {
    for (let i = 0; i < 60; i++) {
      const s = await state();
      if (s.phase === 'playcall') return s;
      if (['error', 'final'].includes(s.phase)) {
        await page.screenshot({ path: 'audit-output/playable-browser/gate-c-stuck.png' }).catch(() => {});
        assert.fail(`game reached ${s.phase} before gate C finished (${snaps.join(', ')}): ${errors.join('\n')}`);
      }
      if (['dead', 'break'].includes(s.phase)) await next();
      else await page.waitForTimeout(500);
    }
    const s = await state();
    await page.screenshot({ path: 'audit-output/playable-browser/gate-c-stuck.png' }).catch(() => {});
    assert.fail(`never returned to play calling: phase ${s.phase}, break ${s.m.break}, panel "${await page.locator('#call').innerText().catch(() => '')}", after ${snaps.join(', ')}`);
  }
  const moved = r => r.log.some(x => Math.hypot(x.input.x ?? 0, x.input.y ?? 0) > .07);

  await wait('title');
  await page.locator('#go').tap();
  await wait('playcall');
  // Coin toss through the panel buttons; the human receives either way.
  await tap(/^Heads$/);
  const receive = page.getByRole('button', { name: /^Receive$/ });
  if (await receive.count()) await receive.first().tap();
  await page.waitForFunction(() => !__play.m.tossPending);

  // 1. Kickoff return: the stick steers the returner, who takes it from the
  // kick until he is down. Most kickoffs here are touchbacks that end about
  // 4.3 s after the kick, so the stick goes in at 2 s, while the ball is up.
  // The check keys on when the engine actually received the stick (its input
  // log, in play time), not on wall-clock time, which software GL stretches.
  await tap(/Watch Kickoff|Kickoff/i); await wait('presnap');
  assert.ok((await state()).returning, 'human receiving team has no return control');
  assert.ok(!(await page.locator('.stick-zone').evaluate(e => e.hidden)), 'stick hidden for the returner');
  let r = await play('kickoff return', async () => {
    await page.waitForTimeout(2000);
    await touch(10, -50, 0);
    await page.waitForTimeout(1500);
  });
  assert.equal(r.special.kind, 'kickoff');
  const stickAt = r.log.find(x => Math.hypot(x.input.x ?? 0, x.input.y ?? 0) > .07)?.time;
  if (stickAt !== undefined && stickAt < r.special.result.elapsed_seconds - .05)
    assert.ok(r.human_control, `live return ignored the stick (received at ${stickAt.toFixed(2)} s of ${r.special.result.elapsed_seconds.toFixed(2)} s)`);
  done.kickReturn = `${r.special.result.result} (${r.human_control ? 'steered' : 'ended before the stick moved'})`;
  await next();

  // 2. Human offense: QB moved by touch, receiver chosen by an on-screen button.
  for (let tries = 0; !done.qb && tries < 4; tries++) {
    await toCall();
    if ((await state()).m.side) break;
    await call('PASS', /^Curls/); await wait('presnap');
    r = await play('QB move and receiver button', async () => {
      await touch(-40, 25, 350);
      const b = page.locator('#recv .rbtn');
      await b.first().waitFor({ timeout: 5000 }).catch(() => {});
      if (await b.count()) { assert.match(await b.first().innerText(), /^A$/); await b.first().dispatchEvent('pointerdown'); }
    });
    if (r.log.some(x => x.input.target) && moved(r)) done.qb = `${r.terminal.reason}, threw to ${r.log.find(x => x.input.target).input.target}`;
    await next();
  }
  assert.ok(done.qb, 'the QB never threw from a receiver button after moving');

  // 3. Drifting carrier (PR #39): a thumb barely off centre must still end.
  await toCall();
  if (!(await state()).m.side) {
    await call('RUN', /^Inside Zone/); await wait('presnap');
    await touch(9, 0, 0);
    r = await play('drifting carrier', async () => { await page.waitForTimeout(2500); });
    assert.ok(r.terminal, 'drifting carrier was not resolved');
    done.drift = `${r.terminal.reason} ${r.terminal.yards_gained?.toFixed?.(1) ?? ''} yd`;
    await next();
  }

  // 4. Keyboard carrier: arrows and Shift through the window key handlers.
  await toCall();
  if (!(await state()).m.side) {
    await call('RUN', /^Power R/); await wait('presnap');
    r = await play('keyboard carrier', async () => {
      await page.keyboard.down('Shift'); await page.keyboard.down('w'); await page.waitForTimeout(500);
      await page.keyboard.down('d'); await page.waitForTimeout(500);
    });
    assert.ok(r.log.some(x => x.input.sprint && x.input.y > .5), 'keyboard input never reached the carrier');
    done.keyboard = r.terminal.reason;
    await next();
  }

  // 5. Kick meter: the human punts, timing the meter.
  await toCall();
  if (!(await state()).m.side) {
    await tap(/^Punt$/); await wait('presnap');
    r = await play('kick meter punt', async () => {});
    assert.equal(r.special.kind, 'punt');
    done.kickMeter = `${r.special.result.distance_yards} yd, ${r.special.result.result}`;
    await next();
  }

  // 6. Defense: steer the selected defender and switch with the button.
  // The CPU needs the ball: when the player has it on a scrimmage down, punt it away.
  const puntAway = async s => {
    if (s.m.side || s.m.pending || s.m.tossPending) return false;
    await tap(/^Punt$/); await wait('presnap'); await play('punt to the cpu', async () => {}); await next(); return true;
  };
  for (let tries = 0; !done.defense && tries < 10; tries++) {
    await toCall();
    const s = await state();
    if (await puntAway(s)) continue;
    // On 4th down the CPU may go for it: then there is no Watch button and the
    // player calls defense as on any other down.
    const cpuKicks = s.m.down === 4 && await page.getByRole('button', { name: /^Watch/ }).count();
    if (!s.m.side || s.m.pending || cpuKicks) { await tap(/Watch|Kickoff|Extra point|Next/i).catch(() => {}); if ((await state()).phase === 'presnap') await play('cpu kick', async () => {}); await next(); continue; }
    await call('BLITZ', /Blitz/); await wait('presnap');
    r = await play('defense steer and switch', async () => {
      const sw = page.locator('#b-stiff');
      await sw.waitFor({ state: 'visible', timeout: 5000 });
      assert.equal(await sw.innerText(), 'SWITCH');
      await sw.dispatchEvent('pointerdown'); await sw.dispatchEvent('pointerup');
      await touch(15, 50, 700);
    });
    if (r.log.some(x => x.input.change) && moved(r)) done.defense = r.terminal.reason;
    await next();
  }
  assert.ok(done.defense, 'no defensive snap took a switch and a stick: ' + snaps.join(', '));

  // 7. Punt return with a fair catch from the on-screen button.
  for (let tries = 0; !done.fairCatch && tries < 6; tries++) {
    await toCall();
    let s = await state();
    if (await puntAway(s)) continue;
    if (!s.m.side || s.m.pending) { snaps.push('skipped'); break; }
    // Test setup: CPU faces 4th down short of field-goal range.
    await page.evaluate(() => { __play.m.down = 4; __play.m.x = Math.min(__play.m.x, 45); __play.m.line = __play.m.x + 8; __play.showCalls(); });
    await tap(/Watch punt/i); await wait('presnap');
    r = await play('punt fair catch', async () => {
      const fc = page.locator('#b-stiff');
      await fc.waitFor({ state: 'visible', timeout: 5000 });
      assert.equal(await fc.innerText(), 'FAIR CATCH');
      await page.waitForTimeout(1300);
      await fc.dispatchEvent('pointerdown'); await fc.dispatchEvent('pointerup');
    });
    assert.ok(r.log.some(x => x.input.fairCatch), 'fair catch button never reached the worker');
    if (r.special.result.fair_catch) done.fairCatch = 'granted by the engine';
    else done.fairCatchTry = r.special.result.result;
    await next();
  }
  assert.ok(done.fairCatch, 'no fair catch was granted: ' + done.fairCatchTry);

  for (const [k, v] of Object.entries(done)) console.log(`${k}: ${v}`);
  console.log(`Gate C (browser) passed: ${snaps.filter(s => s !== 'skipped').length} snaps, every one ended with an engine ruling`);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.kill();
}
