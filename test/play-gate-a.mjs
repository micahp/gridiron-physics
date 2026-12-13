// Stopping gate A for play.html (docs/specs/FULL-GAME-IMPLEMENTATION-SPEC.md).
// 1. One human run, one human pass, one CPU possession and one kick go through
//    the real worker (web/play/live.js) and each terminal result carries the
//    executorId stamped by a shared executor (A-004).
// 2. settle() refuses any result a shared executor did not produce.
// 3. Mutation: replacing an executor's result with an exception makes the
//    worker report an error and never deliver a terminal result, so play.html
//    shows its error panel instead of falling back to other football.
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { match, settle } from '../web/play/rules.js';
import { SHARED_EXECUTORS } from '../web/play/executors.js';

const host = new URL('./support/live-worker-host.mjs', import.meta.url);
const RUN = 'gridiron.autonomous-inside-zone.v1', PASS = 'gridiron.autonomous-pass.v1', ST = 'gridiron.autonomous-special-teams.v1';

function throughWorker(job, { mutate = null, input = null } = {}) {
  return new Promise((resolve, reject) => {
    const w = new Worker(host, { workerData: { mutate } });
    const types = [];
    const timer = setTimeout(() => { w.terminate(); reject(Error('worker timed out after ' + types.join(','))); }, 90000);
    w.on('message', d => {
      if (d.type === 'host-ready') return w.postMessage(job);
      types.push(d.type);
      if (d.type === 'ready') {
        w.postMessage({ type: 'go', clock: Math.ceil(job.m.clock), power: .95 });
        if (input) w.postMessage({ type: 'input', input, stamp: 1 });
      }
      if (d.type === 'end' || d.type === 'error') {
        // Let any message already queued behind this one arrive before judging.
        setTimeout(() => { clearTimeout(timer); w.terminate(); resolve({ last: d, types }); }, 250);
      }
    });
    w.on('error', e => { clearTimeout(timer); reject(e); });
  });
}

function state(kind) {
  const m = match(240);
  if (kind === 'cpu') { m.side = 1; m.dir = -1; }
  if (kind === 'kickoff') { m.side = 1; m.dir = -1; m.x = 35; m.line = 45; m.pending = 'kickoff'; m.playClock = null; }
  return m;
}
const job = (kind, concept, shell, seed, kick = null) =>
  ({ type: 'prepare', m: state(kind), teams: [0, 1], concept, shell, side: concept === 'power_o' ? 'left' : 'right', kick, seed });

// A-004: the four consumer play paths, through the real worker.
const cases = [
  ['human run', job('human', 'inside_zone', 'man', 11), { x: .2, y: 1 }, RUN],
  ['human pass', job('human', 'slant_flat', 'zone', 12), { target: 'O.WR2' }, PASS],
  ['CPU possession', job('cpu', 'power_o', 'zone', 13), { x: -.3, y: .8 }, RUN],
  ['CPU kickoff', job('kickoff', 'inside_zone', 'man', 14, 'kickoff'), null, ST]
];
const runs = await Promise.all(cases.map(([, j, input]) => throughWorker(j, { input })));
runs.forEach(({ last, types }, i) => {
  const [name, j, , expected] = cases[i];
  assert.equal(last.type, 'end', name + ': ' + (last.message ?? ''));
  assert.ok(types.includes('motion'), name + ': no engine frames');
  assert.equal(last.executorId, expected, name + ' executor');
  assert.ok(last.terminal || last.special?.result, name + ': no terminal result');
  const m = j.m, before = JSON.stringify(m.stats);
  const label = settle(m, last);
  assert.ok(typeof label === 'string' && label.length, name + ': no ruling');
  assert.notEqual(JSON.stringify(m.stats) + m.x + m.side, before + j.m.x, name + ': settle changed nothing');
  console.log(`${name}: ${last.executorId} -> ${last.terminal?.reason ?? last.special.result.result} (${label.trim()})`);
});

// settle() accepts only shared executor stamps, and refuses before it changes state.
const fabricated = [
  ['no executorId', { terminal: { reason: 'touchdown', spot: { x: 100 }, time: 3 }, possession_team: 'O' }],
  ['unknown executor', { executorId: 'gridiron.random-drive.v1', terminal: { reason: 'touchdown', spot: { x: 100 }, time: 3 }, possession_team: 'O' }],
  ['special-teams stamp on a scrimmage result', { executorId: ST, terminal: { reason: 'tackle', spot: { x: 40 }, time: 3 }, possession_team: 'O' }],
  ['scrimmage stamp on a kick result', { executorId: RUN, special: { kind: 'kickoff', status: 'complete', result: { result: 'touchback', clock_runoff_seconds: 0, receiving_restart_yardline_100: 35 } } }]
];
for (const [name, r] of fabricated) {
  const m = r.special ? state('kickoff') : state('human'), before = JSON.stringify(m);
  assert.throws(() => settle(m, r), /No shared/, name);
  assert.equal(JSON.stringify(m), before, name + ' changed the game state');
}
assert.deepEqual([...SHARED_EXECUTORS.scrimmage, ...SHARED_EXECUTORS.special].sort(), [RUN, PASS, ST].sort());
console.log(fabricated.length + ' fabricated results refused without changing state');

// Mutation: each shared executor's result replaced by an exception.
const mutations = [
  ['pass', job('human', 'slant_flat', 'man', 21), { target: 'O.WR1' }],
  ['run', job('human', 'inside_zone', 'man', 22), { y: 1 }],
  ['special', job('kickoff', 'inside_zone', 'man', 23, 'kickoff'), null]
];
const mutated = await Promise.all(mutations.map(([mutate, j, input]) => throughWorker(j, { mutate, input })));
mutated.forEach(({ last, types }, i) => {
  const name = mutations[i][0];
  assert.equal(last.type, 'error', name + ' mutation delivered ' + last.type);
  assert.match(last.message, /GATE-A MUTATION/, name + ' mutation did not load');
  assert.ok(!types.includes('end'), name + ' mutation still delivered a terminal result');
  console.log(`${name} mutation: worker reported the exception, no terminal result`);
});
console.log('Gate A passed: every consumer play path is decided by a shared executor, and an executor failure is visible');
