// A double team is a blocking assignment inside a run play. Power O carries one
// in its own assignments. Inside zone has one only when its call declares it,
// on a front that suits it. No check uses yards or asks for a climb.
import assert from 'node:assert/strict';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';
import { examplePowerAssignments, withRunCoverage } from '../engine/autonomous/example-assignments.js';

const call = (o) => buildViewerCall({ concept: 'inside_zone', front: 'nickel_over', shell: 'man', ...o });
const pairs = (c) => Object.entries(c.assignments.offense).filter(([, t]) => t.combination_with).map(([s]) => s).sort();
for (const concept of ['inside_zone', 'jet_sweep', 'pitch']) assert.deepEqual(pairs(call({ concept })), [], `${concept}: single blocks by default`);
assert.throws(() => call({ front: 'base_34_odd', doubleTeam: true }), /does not fit/);
assert.throws(() => call({ concept: 'pitch', doubleTeam: true }), /inside zone/);

let climbs = 0;
for (const side of ['right', 'left']) for (const direction of [1, -1]) for (const seed of ['1', '2']) {
  const label = [side, direction, seed].join(' '), guard = side === 'left' ? 'LG' : 'RG', tackle = side === 'left' ? 'D.LDT' : 'D.RDT';
  const single = simulateAutonomousPlay(call({ side, direction, seed }));
  assert.ok(!single.events.some((e) => e.type.startsWith('combination_')), `${label}: double team without a call`);
  const asked = call({ side, direction, seed, doubleTeam: true });
  assert.deepEqual(pairs(asked), ['C', guard].sort(), label);
  const play = simulateAutonomousPlay(asked);
  assert.equal(play.status, 'complete', label);
  assert.equal(play.diagnostics.scrimmage_kernel, 'unified-local-possession-v1', label);
  const block = play.events.find((e) => e.type === 'combination_block');
  assert.ok(block, `${label}: the called double team never happened`);
  assert.deepEqual([block.blocker_ids, block.defender_id], [['O.C', 'O.' + guard].sort(), tackle], label);
  const climb = play.events.find((e) => e.type === 'combination_climb');
  if (climb) { climbs++; assert.ok(climb.t > block.t && ['O.C', 'O.' + guard].includes(climb.blocker_id), label); }
}
assert.ok(climbs > 0, 'no partner ever leaves for the second level');

// Power O: the same builder the game bridge uses, with no extra request.
const bad = structuredClone(examplePowerAssignments('right'));
bad.offense.RT.combination_with = 'C';
assert.throws(() => simulateAutonomousPlay({ ...call({ concept: 'power_o' }), assignments: withRunCoverage(bad, 'man', 'right') }), /reciprocal/);
for (const side of ['right', 'left']) for (const shell of ['man', 'zone']) for (const seed of ['1', '2']) {
  const label = ['power', side, shell, seed].join(' '), pair = side === 'left' ? ['O.LG', 'O.LT'] : ['O.RG', 'O.RT'];
  const asked = call({ concept: 'power_o', side, shell, seed }), play = simulateAutonomousPlay(asked);
  assert.deepEqual(asked.assignments, withRunCoverage(examplePowerAssignments(side), shell, side), label);
  assert.equal(play.status, 'complete', label);
  assert.equal(play.diagnostics.scrimmage_kernel, 'unified-local-possession-v1', label);
  const block = play.events.find((e) => e.type === 'combination_block');
  assert.ok(block, `${label}: the assigned double team never happened`);
  assert.deepEqual([block.blocker_ids, block.defender_id], [pair, side === 'left' ? 'D.LDT' : 'D.RDT'], label);
  const climb = play.events.find((e) => e.type === 'combination_climb');
  // Only the man whose own target is the linebacker may leave, and only for him.
  if (climb) assert.deepEqual([climb.blocker_id, climb.second_level_id], [pair[1], 'D.MLB'], label);
}
console.log('DOUBLE_TEAM_CALL ' + JSON.stringify({ plays: 16, climbs }));
