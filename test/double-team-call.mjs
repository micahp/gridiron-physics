// A double team is a call, not a habit. Asked for, the live engine runs it on
// a front that suits it. Not asked for, no play has one. No check uses yards.
import assert from 'node:assert/strict';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';

const call = (o) => buildViewerCall({ concept: 'inside_zone', front: 'nickel_over', shell: 'man', ...o });
const pairs = (c) => Object.entries(c.assignments.offense).filter(([, t]) => t.combination_with).map(([s]) => s).sort();
for (const concept of ['inside_zone', 'power_o', 'jet_sweep', 'pitch']) assert.deepEqual(pairs(call({ concept })), [], `${concept}: single blocks by default`);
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
console.log('DOUBLE_TEAM_CALL ' + JSON.stringify({ plays: 8, climbs }));
