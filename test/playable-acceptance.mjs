// Playable acceptance (owner decision 2026-12-12): one inside-zone snap, the
// human runs after the handoff, the autonomous executor runs the other 21 and
// resolves every interaction. Outcome-neutral: no required gain or result.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { simulateInsideZone, startInsideZone } from '../engine/autonomous-run.js';
import { scenarioFromCall } from '../engine/autonomous/simulator.js';
import { validatePlayInput } from '../engine/autonomous/schema.js';
import { toResultRecord, reconcileResult } from '../engine/autonomous/results.js';
import { runViewerPlay } from '../web/autonomous-playbook.js';
import { playableCall, runPlayableSnap, recordingInput, replayInput } from '../web/playable/session.js';

const hash = (o) => createHash('sha256').update(JSON.stringify(o)).digest('hex');
const SETUPS = [
  { seed: '10000' }, { seed: '10007', side: 'left' }, { seed: '10011', front: 'base_43_under', shell: 'zone' },
  { seed: '10003', front: 'base_34_odd', shell: 'man_blitz', direction: -1 }, { seed: '10019', shell: 'zone_blitz', side: 'left' },
];
// Nickel runs on the unified executor in the viewer; Playable fails closed.
assert.throws(() => runPlayableSnap({ front: 'nickel_over' }), /unified executor/);

// 1. No human input: batch, stepped, Playable and the viewer are the same play.
for (const setup of SETUPS) {
  const config = scenarioFromCall(validatePlayInput(playableCall(setup))).config;
  const batch = hash(simulateInsideZone(config));
  const stepped = startInsideZone(config);
  let ticks = 0;
  while (stepped.step()) ticks++;
  assert.equal(hash(stepped.result()), batch, `stepped != batch ${JSON.stringify(setup)}`);
  assert.equal(hash(stepped.result()), hash(stepped.result()), 'result() is not stable');
  assert.equal(stepped.step(), false, 'a finished play stepped again');
  assert.equal(hash(runPlayableSnap(setup).result), batch, 'Playable without control != batch');
  assert.equal(hash(runPlayableSnap(setup, () => null).result), batch, 'Playable with an idle stick != batch');
  const { run } = runViewerPlay({ front: 'base_43_over', ...setup, concept: 'inside_zone' });
  const { viewer_setup, viewer_kernel, ...viewerRun } = run;
  assert.equal(viewer_kernel, 'split-compatibility');
  assert.equal(hash(viewerRun), batch, 'viewer play != batch');
  assert.ok(ticks > 100);
}

// 2. Human control: scripted sticks. The engine resolves the result.
const sticks = {
  straight: () => ({ forward: 1, left: 0 }),
  cutLeft: (t) => (t < 1.2 ? { forward: 1, left: 0 } : { forward: 0.4, left: 1 }),
  cutRight: (t) => (t < 1 ? { forward: 0.6, left: 0 } : { forward: 0.5, left: -1 }),
  sideline: () => ({ forward: 0.2, left: 1 }),
  retreat: () => ({ forward: -1, left: 0 }),
  stop: () => ({ forward: 0, left: 0 }),
  // A thumb barely off centre: a slow sideways drift that never attacks the line.
  creep: () => ({ forward: 0, left: 0.15 }),
};
const reasons = {};
for (const setup of SETUPS.slice(0, 3)) {
  const ai = runPlayableSnap(setup).result;
  for (const [name, stick] of Object.entries(sticks)) {
    let clock = 0;
    const rec = recordingInput(() => sticks[name](clock));
    const snap = runPlayableSnap(setup, (t) => { clock = t; return rec.input(t); });
    const r = snap.result, label = `${name} ${JSON.stringify(setup)}`;
    // A carrier who stands still or drifts behind the line is attacked by
    // unblocked gap fits (2026-12-12); before, one stop snap stalled into the
    // no-progress watchdog. Every scripted snap must now resolve.
    assert.ok(r.resolved, `${label}: unresolved ${r.failure?.reason}`);
    const end = r.terminal?.reason ?? 'failure:' + r.failure.reason;
    reasons[end] = (reasons[end] ?? 0) + 1;
    assert.equal(r.provenance.outcome_inputs.length, 0, 'outcome input in Playable');
    // Control starts at the handoff, never before.
    const handoff = r.events.find((e) => e.type === 'handoff');
    assert.ok(handoff && r.human_control && Math.abs(r.human_control.since - handoff.t) < 1e-9, `${label}: control not at the handoff`);
    assert.ok(rec.log[0].t >= handoff.t - 1e-9, `${label}: input read before the handoff`);
    const k = Math.floor(handoff.t * r.hz);
    for (let i = 0; i <= k; i++) assert.deepEqual([...r.frames[i]], [...ai.frames[i]], `${label}: frame ${i} differs before the handoff`);
    // The human body obeys World limits (speed within 8% of his own vmax).
    const rb = r.roster.findIndex((p) => p.id === 'O.RB');
    const vmax = snap.rosterInfo.find((p) => p.id === 'O.RB').physics.vmax;
    for (const f of r.frames) assert.ok(f[rb * 6 + 3] <= vmax * 1.08, `${label}: RB over vmax`);
    // The engine's result record reconciles, as for any autonomous play.
    if (r.resolved) {
      const record = toResultRecord(snap.call, r);
      assert.ok(reconcileResult(record).ok, `${label}: ${reconcileResult(record).problems}`);
    }
    // Rules hold under human control. A fumble ends human control (first
    // slice); the engine then runs the loose ball and any return.
    if (name === 'sideline' && !r.fumble) assert.equal(r.terminal.reason, 'out_of_bounds', label);
    if (name === 'retreat' && !r.fumble) assert.equal(r.terminal.reason, 'safety', label);
    // 3. Deterministic replay of the recorded input stream.
    const replay = runPlayableSnap(setup, replayInput(rec.log)).result;
    assert.equal(hash(replay), hash(r), `${label}: replay differs`);
  }
}
assert.ok(reasons.tackle > 0, 'no tackle under human control');
console.log('PLAYABLE ' + JSON.stringify({ parity_setups: SETUPS.length, human_snaps: 3 * Object.keys(sticks).length, reasons }));
