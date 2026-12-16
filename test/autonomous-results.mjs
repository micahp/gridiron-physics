import assert from 'node:assert/strict';
import { reconcileAndFailClosed, simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { reconcileResult } from '../engine/autonomous/results.js';
import { RESULT_SCHEMA } from '../engine/autonomous/schema.js';
import { buildSampleCall } from './autonomous-fixtures.mjs';

const call = buildSampleCall();
const a = simulateAutonomousPlay(call);
const b = simulateAutonomousPlay(call);
assert.equal(a.schema_version, RESULT_SCHEMA);
assert.equal(a.mode, 'autonomous_from_snap');
assert.equal(a.play_id, call.play_id);
assert.equal(a.seed, '1042');
assert.equal(a.status, 'complete', `expected a completed play, got ${JSON.stringify(a.failure)}`);
assert.equal(a.diagnostics.valid_full_game, false, 'Stage One never claims a full game');
assert.deepEqual(a.diagnostics.outcome_inputs, []);
assert.equal(a.diagnostics.result_provenance, 'generated_from_agent_actions_and_physics');

// Determinism covers the whole record, including every recorded frame.
assert.equal(a.result.event, b.result.event);
assert.equal(a.result.yards_gained, b.result.yards_gained);
assert.equal(a.result.elapsed_seconds, b.result.elapsed_seconds);
assert.deepEqual(a.participants, b.participants);
assert.equal(a.events.length, b.events.length);
assert.deepEqual(a.trajectory.roster, b.trajectory.roster);
assert.equal(a.trajectory.frames.length, b.trajectory.frames.length);
for (let i = 0; i < a.trajectory.frames.length; i++) {
  assert.deepEqual([...a.trajectory.frames[i]], [...b.trajectory.frames[i]], `frame ${i} differs between identical seeds`);
}
assert.deepEqual(a.diagnostics.agent_decisions, b.diagnostics.agent_decisions);

// The record reconciles against its own frames and events.
assert.equal(a.diagnostics.reconciliation.ok, true, a.diagnostics.reconciliation.problems.join('; '));
assert.equal(a.trajectory.stride, 22 * 6 + 6);
assert.equal(a.trajectory.hz, 30);
assert.equal(a.trajectory.roster.length, 22);

for (const [name, corrupt] of [
  ['missing whistle', (record) => { record.events = record.events.filter((event) => event.type !== 'whistle'); }],
  ['wrong frame stride', (record) => { record.trajectory.frames[0] = record.trajectory.frames[0].slice(0, -1); }],
  ['two ball holders', (record) => {
    const frame = record.trajectory.frames[Math.floor(record.trajectory.frames.length / 2)];
    frame[5] = 1; frame[11] = 1;
  }],
]) {
  const broken = structuredClone(a);
  corrupt(broken);
  const failed = reconcileAndFailClosed(broken);
  assert.equal(failed.diagnostics.reconciliation.ok, false, `${name} is detected`);
  assert.equal(failed.status, 'failed', `${name} fails the play closed`);
  assert.equal(failed.result, null, `${name} cannot return a plausible result`);
  assert.equal(failed.failure.reason, 'reconciliation');
}
// A result must retain the declared players, not merely contain 22 distinct IDs.
for (const mutate of [r=>{r.trajectory.roster[0].id='unexpected-player';},
                      r=>{const p=r.trajectory.roster[0];p.team=p.team==='O'?'D':'O';}]) {
  const invalid=structuredClone(a); mutate(invalid);
  const failed=reconcileAndFailClosed(invalid,call);
  assert.equal(failed.status,'failed');
  assert.ok(failed.diagnostics.reconciliation.problems.includes('recorded roster disagrees with declared player identities or teams'));
}
for (const direction of [-1, 1]) {
  const play = simulateAutonomousPlay({ ...call, situation: { ...call.situation, offense_direction: direction } });
  const lineX = call.situation.yardline_100; // absolute wire coordinate, independent of direction
  assert.ok(Math.abs(play.result.final_ball_spot.x_yards - (lineX + play.result.yards_gained * direction)) < 1e-2,
    `direction ${direction}: final spot disagrees with the line of scrimmage`);
}

// The invariant: an unrelated historical outcome cannot change the execution.
const withHistory = { ...call, historical_record: { game_id: '2024-09-NE-CHI', yards: 99, endX: 99 } };
assert.throws(() => simulateAutonomousPlay(withHistory), /prohibited outcome field/,
  'a historical outcome attached to the execution payload is refused, not silently ignored');

// A different seed must be able to change contested actions.
const variants = new Set();
for (const seed of ['1042', '1043', '1044', '1045', '1046', '1047']) {
  const run = simulateAutonomousPlay({ ...call, seed });
  assert.equal(run.status, 'complete');
  variants.add(`${run.result.event}:${run.result.yards_gained}:${run.participants.tacklers.join(',')}`);
}
assert.ok(variants.size > 1, `seeds produced identical results: ${[...variants]}`);

// A failed execution reports the cause and invents nothing.
const broken = buildSampleCall();
delete broken.player_profiles[broken.offense.lineup.QB];
assert.throws(() => simulateAutonomousPlay(broken), /required for every declared player/);

// Seed 9 is a defensive recovery and seed 3 an offensive recovery under these
// ratings (re-pinned from 37 and 39 when the center's exchange moved snap
// timing, then 7 to 9 when an about-face turned the same way in both
// directions). Which side recovers is an outcome; the rules apply to both.
for (const seed of ['9', '3']) {
  const forcedFumbleCall = buildSampleCall({ front: 'even' });
  forcedFumbleCall.output_mode = 'result_only';
  forcedFumbleCall.seed = seed;
  forcedFumbleCall.situation.yardline_100 = 40;
  forcedFumbleCall.player_profiles['ne-rb'].ratings.CAR = 1;
  for (const playerId of Object.values(forcedFumbleCall.defense.lineup)) {
    Object.assign(forcedFumbleCall.player_profiles[playerId].ratings,
      { TAK: 99, STR: 99, PRC: 99 });
  }
  const fumbleReturn = simulateAutonomousPlay(forcedFumbleCall);
  assert.equal(fumbleReturn.status, 'complete');
  assert.equal(fumbleReturn.result.turnover, fumbleReturn.result.fumble.recovery_side !== 'O',
    `seed ${seed}: a recovery by the defense is a turnover`);
  assert.ok(fumbleReturn.events.some((event) => event.type === 'fumble')
    && fumbleReturn.events.some((event) => event.type === 'fumble_recovery'));
  assert.equal(fumbleReturn.diagnostics.reconciliation.ok, true,
    fumbleReturn.diagnostics.reconciliation.problems.join('; '));
}

// Both play families flow through the same contract.
const pass = simulateAutonomousPlay(buildSampleCall({ family: 'pass', concept: 'slant_flat', snap_type: 'shotgun', coverage: 'cover_1' }));
assert.equal(pass.schema_version, RESULT_SCHEMA);
assert.equal(pass.call.family, 'pass');
assert.ok(['complete', 'failed'].includes(pass.status));
if (pass.status === 'complete') {
  assert.ok(['catch', 'incomplete', 'interception', 'sack', 'tackle', 'out_of_bounds', 'touchdown'].includes(pass.result.event),
    `unexpected pass terminal ${pass.result.event}`);
  assert.equal(pass.diagnostics.reconciliation.ok, true, pass.diagnostics.reconciliation.problems.join('; '));
}

console.log(`autonomous results ok: ${a.result.event} ${a.result.yards_gained} yd, `
  + `${a.participants.tacklers.length} tackler(s), ${variants.size} distinct results over 6 seeds, pass=${pass.result?.event}`);
