// Stopping gate C for play.html (docs/specs/FULL-GAME-IMPLEMENTATION-SPEC.md),
// headless half. Every snap goes through the real worker (web/play/live.js).
// The browser half (test/play-gate-c.browser.mjs) drives the same inputs
// through the page's touch and keyboard handlers.
//
// 1. Every phase takes a meaningful human input that the engine consumes:
//    QB movement and receiver choice, carrier steering, defender steering and
//    switching, kick returns and punt fair catches.
// 2. 100% of scripted snaps terminate with an engine ruling, including the
//    drifting-carrier case fixed in PR #39 (stick barely off centre).
// 3. No input is deterministic: the same seeds twice give identical results,
//    and a kick return with no input equals the existing kick executor run.
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { match, settle } from '../web/play/rules.js';
import { kick } from '../web/play/football.js';

const host = new URL('./support/live-worker-host.mjs', import.meta.url);
const SCALE = 6;

// script: [{at: engine seconds, input}] sent as the engine clock passes each time.
function snap(job, { power = .9, script = [] } = {}) {
  return new Promise((resolve, reject) => {
    const w = new Worker(host, { workerData: { timeScale: SCALE } });
    let next = 0, time = 0, motion = 0, roster = null; const frames = [];
    const timer = setTimeout(() => { w.terminate(); reject(Error(`snap ${job.seed} did not terminate (engine t=${time.toFixed(2)})`)); }, 120000);
    const feed = () => { while (next < script.length && script[next].at <= time) w.postMessage({ type: 'input', input: script[next++].input, stamp: 1 }); };
    w.on('message', d => {
      if (d.type === 'host-ready') return w.postMessage(job);
      if (d.type === 'ready') { roster = d.roster; w.postMessage({ type: 'go', clock: Math.ceil(job.m.clock), power }); feed(); return; }
      if (d.type === 'motion') { time = d.time; motion++; frames.push(...d.frames); feed(); return; }
      if (d.type === 'end' || d.type === 'error') { clearTimeout(timer); w.terminate(); resolve({ ...d, motion, roster, frames }); }
    });
    w.on('error', e => { clearTimeout(timer); reject(e); });
  });
}

function state(kind, kickType = null) {
  const m = match(240);
  m.side = kind === 'defense' || kickType ? 1 : 0; m.dir = m.side ? -1 : 1;
  if (kickType === 'kickoff') { m.x = 35; m.line = 45; m.pending = 'kickoff'; m.playClock = null; }
  if (kickType === 'punt') { m.x = 38; m.line = 48; m.down = 4; }
  return m;
}
const job = (kind, concept, shell, seed, kickType = null) =>
  ({ type: 'prepare', m: state(kind, kickType), teams: [0, 1], concept, shell, side: concept === 'power_o' ? 'left' : 'right', kick: kickType, seed });

// Scripted inputs per phase. Times are engine seconds after the go message.
const qb = (target) => [{ at: .05, input: { x: -.5, y: -.6, sprint: false } }, { at: .45, input: { x: .4, y: .2, sprint: false } }, { at: .8, input: { target } }];
const runner = [{ at: .05, input: { x: .3, y: 1, sprint: true } }, { at: .9, input: { x: -.7, y: .7, sprint: false } }, { at: 1.6, input: { x: 0, y: 1, sprint: true } }];
const drifting = [{ at: 0, input: { x: .16, y: 0, sprint: false } }]; // PR #39: a thumb barely off centre
const defender = [{ at: .05, input: { x: .2, y: -1, sprint: true } }, { at: .6, input: { change: true } }, { at: .7, input: { x: -.4, y: -.9, sprint: true } }];
// Hands off while the ball is up (the engine tracks it), then run the return.
const returner = [{ at: 0, input: { x: 0, y: 0 } }, { at: 4.4, input: { x: .25, y: 1, sprint: true } }, { at: 5.6, input: { x: -.6, y: .8, sprint: true } }];
const fairCatch = [{ at: 1.2, input: { fairCatch: true } }];

const PASSES = [['slant_flat', 'O.WR2'], ['curls', 'O.WR1'], ['four_verticals', 'O.TE'], ['mesh', 'O.RB']];
const RUNS = ['inside_zone', 'power_o'], SHELLS = ['man', 'zone', 'man_blitz', 'zone_blitz'];
const cases = [];
for (let i = 0; i < 12; i++) {
  const [concept, target] = PASSES[i % 4];
  cases.push(['QB move and throw', job('human', concept, SHELLS[i % 4], 30100 + i), { script: qb(target) }]);
  cases.push(['carrier steer', job('human', RUNS[i % 2], SHELLS[(i + 1) % 4], 30200 + i), { script: runner }]);
  cases.push(['defender steer and switch', job('defense', i % 3 ? PASSES[i % 4][0] : RUNS[i % 2], SHELLS[i % 4], 30300 + i), { script: defender }]);
  cases.push(['kickoff return', job('defense', 'inside_zone', 'man', 30400 + i, 'kickoff'), { script: returner, power: .55 + (i % 4) * .1 }]);
  cases.push(['punt return or fair catch', job('defense', 'inside_zone', 'man', 30500 + i, 'punt'), { script: i % 2 ? fairCatch : returner }]);
}
for (let i = 0; i < 4; i++) cases.push(['drifting carrier', job('human', 'inside_zone', 'zone', 10011 + i), { script: drifting }]);

const results = [];
for (let i = 0; i < cases.length; i += 12) results.push(...await Promise.all(cases.slice(i, i + 12).map(([, j, o]) => snap(j, o))));

const by = {};
results.forEach((r, i) => {
  const [name, j, o] = cases[i];
  assert.equal(r.type, 'end', `${name} seed ${j.seed}: ${r.message ?? ''}`);
  assert.ok(r.motion > 0, `${name} seed ${j.seed}: no live frames`);
  assert.ok(r.terminal || r.special?.result, `${name} seed ${j.seed}: no terminal (${r.failure?.reason})`);
  assert.ok(r.log.length >= 1, `${name} seed ${j.seed}: the worker logged no input`);
  const m = structuredClone(j.m), label = settle(m, r);
  assert.ok(typeof label === 'string' && label.length, `${name} seed ${j.seed}: no ruling`);
  const row = by[name] ??= { snaps: 0, outcomes: {}, consumed: 0 };
  row.snaps++;
  const outcome = r.special ? r.special.result.result : r.terminal.reason;
  row.outcomes[outcome] = (row.outcomes[outcome] ?? 0) + 1;
  if (j.kick) { if (r.human_control || r.special.result.fair_catch) row.consumed++; }
  else if (r.log.some(x => x.input.target || x.input.change || Math.hypot(x.input.x ?? 0, x.input.y ?? 0) > .07)) row.consumed++;
});
for (const [name, row] of Object.entries(by)) {
  console.log(`${name}: ${row.snaps}/${row.snaps} terminated, input consumed in ${row.consumed}; ${JSON.stringify(row.outcomes)}`);
  if (name !== 'punt return or fair catch') assert.equal(row.consumed, row.snaps, name + ': input did not reach the engine');
}
// Fair catch is the human's request, ruled by the engine: it must be granted in
// at least one punt, and a granted one ends the play there.
const punts = results.filter((r, i) => cases[i][0] === 'punt return or fair catch' && cases[i][2].script === fairCatch);
assert.ok(punts.some(r => r.special.result.fair_catch), 'no human fair-catch request was granted');
// Every return still live when the stick moved was steered by it, and only
// ever a receiving-team player.
const kicks = results.filter((r, i) => cases[i][1].kick && cases[i][2].script === returner && r.special.result.elapsed_seconds > 4.5);
assert.ok(kicks.length >= 8, 'too few returns were live when the stick moved');
assert.ok(kicks.every(r => r.human_control?.startsWith('D.')), 'a live return ignored the stick');
console.log(`returns live at the stick input: ${kicks.length}, all steered by it`);

// The stick moves the player it names: the QB drops and slides with it, the
// carrier cuts with it, compared with the same seed and the same throw/no stick.
const at = (r, id, t) => { const i = r.roster.findIndex(p => p.id === id), f = r.frames[Math.min(r.frames.length - 1, Math.round(t * 30))]; return [f[6 * i], f[6 * i + 1]]; };
const qbJob = job('human', 'curls', 'zone', 40100), rbJob = job('human', 'inside_zone', 'zone', 40101);
const [qbMoved, qbStill, rbMoved, rbStill] = await Promise.all([
  snap(qbJob, { script: [{ at: .05, input: { x: 1, y: 0 } }, { at: 1.4, input: { target: 'O.WR1' } }] }), snap(qbJob, { script: [{ at: 1.4, input: { target: 'O.WR1' } }] }),
  snap(rbJob, { script: [{ at: .05, input: { x: -1, y: .3, sprint: true } }] }), snap(rbJob)]);
const dq = Math.hypot(...at(qbMoved, 'O.QB', 1.2).map((v, k) => v - at(qbStill, 'O.QB', 1.2)[k]));
const dr = Math.hypot(...at(rbMoved, 'O.RB', 1.2).map((v, k) => v - at(rbStill, 'O.RB', 1.2)[k]));
assert.ok(dq > 1, `QB stick moved the QB only ${dq.toFixed(2)} yd`);
assert.ok(dr > 1, `carrier stick moved the RB only ${dr.toFixed(2)} yd`);
console.log(`stick effect at 1.2 s: QB ${dq.toFixed(1)} yd, carrier ${dr.toFixed(1)} yd from the same seed with no stick`);

// No input: deterministic, and the live return equals the existing executor.
const quiet = [job('human', 'inside_zone', 'man', 40001), job('human', 'slant_flat', 'zone', 40002), job('defense', 'curls', 'man_blitz', 40003),
  job('defense', 'inside_zone', 'man', 40004, 'kickoff'), job('defense', 'inside_zone', 'man', 40005, 'punt')];
const strip = r => JSON.stringify({ t: r.terminal, s: r.special, p: r.possession_team, f: r.failure, c: r.carrier_id, h: r.human_control ?? null });
const [a, b] = await Promise.all([Promise.all(quiet.map(j => snap(j))), Promise.all(quiet.map(j => snap(j)))]);
a.forEach((r, i) => assert.equal(strip(r), strip(b[i]), `no-input snap ${quiet[i].seed} differs between runs`));
for (const i of [3, 4]) {
  const j = quiet[i], exec = kick(j.m, j.kick, .9, j.teams, j.seed);
  assert.equal(JSON.stringify(a[i].special.result), JSON.stringify(exec.special.result), `no-input ${j.kick} return differs from the kick executor`);
  assert.equal(a[i].human_control, null, `no-input ${j.kick}: reported human control`);
}
console.log(`no input: ${quiet.length} snaps identical across two runs; kickoff and punt returns equal the kick executor`);
console.log(`Gate C (headless) passed: ${results.length}/${results.length} scripted snaps terminated with an engine ruling`);
