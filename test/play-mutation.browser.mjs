// Stopping gate A, in the browser: play.html with one shared executor's result
// replaced by an exception must show its error panel and award nothing. It
// must not fall back to a random or simplified football result.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const out = new URL('../audit-output/playable-browser/', import.meta.url);
await mkdir(out, { recursive: true });
const port = 8769;
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { stdio: 'ignore', cwd: new URL('..', import.meta.url).pathname });
const MUTANTS = {
  special: { file: 'special-teams.js', name: 'simulateAutonomousSpecialTeams',
    body: name => `export function ${name}(){throw new Error('GATE-A MUTATION: ${name} result replaced with an exception');}` },
  pass: { file: 'passing.js', name: 'startLivePass',
    body: name => `export function ${name}(...a){const p=real.${name}(...a);p.result=()=>{throw new Error('GATE-A MUTATION: ${name} result replaced with an exception');};return p;}` }
};
let browser;
async function mutatedGame(kind) {
  const mutant = MUTANTS[kind];
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  let hits = 0;
  // Module workers fetch the engine through the page's context, so the
  // mutation reaches the same import the live worker uses.
  await context.route(u => u.pathname.endsWith('/engine/autonomous/' + mutant.file) && !u.search, async route => {
    hits++;
    const real = JSON.stringify('./' + mutant.file + '?real');
    await route.fulfill({ contentType: 'text/javascript',
      body: `export * from ${real};\nimport * as real from ${real};\n${mutant.body(mutant.name)}\n` });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(90000);
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e.stack || e)));
  await page.goto('http://127.0.0.1:' + port + '/play.html?seed=3101');
  const phase = () => page.evaluate(() => window.__play?.phase);
  const wait = (...phases) => page.waitForFunction(p => p.includes(window.__play?.phase), phases);
  const game = () => page.evaluate(() => ({ phase: __play.phase, m: __play.m, plays: __play.plays, label: document.querySelector('#call').innerText }));
  const tap = name => page.getByRole('button', { name }).first().tap({ timeout: 20000 });
  await wait('title');
  await page.locator('#quarter-length').selectOption('240');
  await tap('KICK IT OFF'); await wait('playcall');
  // Opening coin toss: whoever wins, the player receives (the CPU defers).
  await tap(/^Heads$/);
  const receive = page.getByRole('button', { name: /^Receive$/ });
  if (await receive.count()) await receive.first().tap();
  await page.waitForFunction(() => !__play.m.tossPending && __play.m.side === 1);
  let before;
  if (kind === 'pass') {
    // Real opening kickoff, then the human offense calls a pass.
    await tap(/Kickoff/i); await wait('presnap'); await tap(/^KICK$/); await wait('dead', 'break');
    await tap('Next play'); await wait('playcall');
    const s = await game();
    assert.equal(s.m.side, 0, 'human should have the ball after the opening kickoff');
    await page.getByRole('tab', { name: 'PASS', exact: true }).first().tap({ timeout: 20000 }); await tap(/^Slants/); await wait('presnap');
    before = await game();
    await tap(/^SNAP$/);
    await page.keyboard.press('2');
  } else {
    before = await game();
    await tap(/Kickoff/i);
  }
  await wait('error', 'dead', 'final');
  const after = await game();
  await page.screenshot({ path: new URL('mutation-' + kind + '.png', out).pathname });
  assert.ok(hits > 0, kind + ': the mutated executor module was never requested, so the gate was not tested');
  assert.equal(after.phase, 'error', kind + ': play.html settled a result although the executor threw (' + after.label + ')');
  assert.match(after.label, /Play unavailable · no down or points awarded/);
  assert.deepEqual(after.m.score, before.m.score, kind + ': points changed');
  assert.equal(after.m.down, before.m.down, kind + ': down changed');
  assert.equal(after.m.x, before.m.x, kind + ': ball moved');
  assert.equal(after.m.side, before.m.side, kind + ': possession changed');
  assert.equal(after.plays.length, before.plays.length, kind + ': a play was recorded');
  assert.deepEqual(pageErrors, [], kind + ': uncaught page errors');
  console.log(`${kind} mutation: play.html shows "Play unavailable", no down, points or possession awarded (module requested ${hits}x)`);
  await context.close();
}
try {
  await new Promise(r => setTimeout(r, 800));
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  await mutatedGame('special');
  await mutatedGame('pass');
  console.log('play.html executor mutation gate passed');
} finally { await browser?.close(); server.kill(); }
