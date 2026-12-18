// play.html's test-only speed setting (?testSpeed=N, web/play/test-speed.js).
// 1. The parameter parses to 1 unless it is a number from 1 to 16.
// 2. The real worker (web/play/live.js) gives the same engine result and the
//    same frames at speed 4 as in real time, for a run, a pass, a CPU kickoff
//    and a kickoff the human returns, and a go message without a speed is real
//    time. Only wall time changes.
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { match } from '../web/play/rules.js';
import { testSpeed } from '../web/play/test-speed.js';

for (const [search, want] of [['', 1], ['?seed=2026', 1], ['?testSpeed=4', 4], ['?seed=1&testSpeed=8', 8], ['?testSpeed=16', 16],
  ['?testSpeed=0.5', 1], ['?testSpeed=0', 1], ['?testSpeed=-3', 1], ['?testSpeed=17', 1], ['?testSpeed=fast', 1], ['?testSpeed=', 1], ['?testSpeed=Infinity', 1]])
  assert.equal(testSpeed(search), want, search);

const host = new URL('./support/live-worker-host.mjs', import.meta.url);
function snap(job, speed) {
  return new Promise((resolve, reject) => {
    const w = new Worker(host);
    const frames = []; let t0 = 0;
    const timer = setTimeout(() => { w.terminate(); reject(Error(`seed ${job.seed} speed ${speed} did not end`)); }, 120000);
    w.on('message', d => {
      if (d.type === 'host-ready') return w.postMessage(job);
      if (d.type === 'ready') { t0 = performance.now(); return w.postMessage({ type: 'go', clock: Math.ceil(job.m.clock), power: .8, ...(speed === undefined ? {} : { speed }) }); }
      if (d.type === 'motion') { frames.push(...d.frames); return; }
      if (d.type === 'end' || d.type === 'error') { clearTimeout(timer); w.terminate(); resolve({ ...d, frames, wall: (performance.now() - t0) / 1000 }); }
    });
    w.on('error', e => { clearTimeout(timer); reject(e); });
  });
}
function state(side, kick = null) {
  const m = match(240); m.side = side; m.dir = side ? -1 : 1;
  if (kick) { m.x = 35; m.line = 45; m.pending = 'kickoff'; m.playClock = null; }
  return m;
}
const job = (name, side, concept, shell, seed, kick = null) =>
  [name, { type: 'prepare', m: state(side, kick), teams: [0, 1], concept, shell, side: 'right', kick, seed }];
const cases = [
  job('run', 0, 'inside_zone', 'zone', 41001),
  job('pass', 0, 'slant_flat', 'man', 41002),
  job('CPU kickoff', 0, 'inside_zone', 'man', 41003, 'kickoff'),
  job('human kickoff return', 1, 'inside_zone', 'man', 41004, 'kickoff'),
];
const strip = r => JSON.stringify({ executorId: r.executorId, terminal: r.terminal, failure: r.failure, special: r.special, carrier_id: r.carrier_id, pass: r.pass, possession_team: r.possession_team, frames: r.frames });
let real = 0, fast = 0;
const runs = await Promise.all(cases.map(([, j]) => Promise.all([snap(j, undefined), snap(j, 1), snap(j, 4)])));
for (const [i, [name]] of cases.entries()) {
  const [a, b, c] = runs[i];
  for (const r of [a, b, c]) assert.equal(r.type, 'end', `${name}: ${r.message ?? ''}`);
  assert.ok(a.frames.length > 10, `${name}: no live frames`);
  assert.equal(strip(b), strip(a), `${name}: speed 1 differs from a go message without a speed`);
  assert.equal(strip(c), strip(a), `${name}: speed 4 changed the engine result or frames`);
  real += a.wall; fast += c.wall;
  console.log(`${name}: ${a.frames.length} frames, ${a.terminal?.reason ?? a.special?.status ?? '?'}; wall ${a.wall.toFixed(2)} s real time, ${c.wall.toFixed(2)} s at speed 4`);
}
assert.ok(fast < real * .5, `speed 4 took ${fast.toFixed(1)} s against ${real.toFixed(1)} s in real time`);
console.log(`play.html test speed: same results and frames at speed 4; wall ${real.toFixed(1)} s -> ${fast.toFixed(1)} s`);
