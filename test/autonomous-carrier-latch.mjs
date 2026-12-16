// Unified executor: a defender's own confirmed read that an opponent carries
// the ball survives a lapse in sight, and confirmed contradictory evidence
// (loose ball, own-team carrier, airborne ball, pocket) ends it.
// Regression for 2026-12-12: defenders returned to pre-snap pass coverage
// while the runner still had the ball; the first repair keyed on the
// designed-give report flag and missed RPO gives.
import assert from 'node:assert/strict';
import { World } from '../engine/world.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';

function audit(setup) {
  const log = [], prior = World.prototype.auditDecision;
  World.prototype.auditDecision = function (type, d) {
    if (d?.player_id?.startsWith('D.') && ['local_possession_recognition', 'local_role_dispatch', 'local_carrier_retained'].includes(type))
      log.push({ type, t: this.t, carried: this.ball.holder?.id === 'O.RB' && this.ball.state === 'held', ...d });
    return prior?.call(this, type, d);
  };
  let run = null;
  try { simulateAutonomousPlay(buildViewerCall({ front: 'nickel_over', ...setup }), { inspect: (r) => { run = r; } }); }
  finally { if (prior === undefined) delete World.prototype.auditDecision; else World.prototype.auditDecision = prior; }
  return { log, run };
}

// No defender who has confirmed the runner returns to his pre-snap role
// while the runner still carries the ball.
function noFallBack(label, log, mustLapse = true) {
  const confirmed = new Set();
  let retained = 0;
  for (const x of log) {
    if (x.type === 'local_possession_recognition' && x.kind === 'carrier' && x.carrier_id === 'O.RB') confirmed.add(x.player_id);
    if (x.type === 'local_carrier_retained' && x.carrier_id === 'O.RB') retained++;
    if (x.type === 'local_role_dispatch' && x.role === 'assignment' && x.carried)
      assert.ok(!confirmed.has(x.player_id), `${label}: ${x.player_id} fell back to his pre-snap role at ${x.t.toFixed(2)} s with the runner carrying`);
  }
  assert.ok(confirmed.size > 0 && (retained > 0 || !mustLapse), `${label}: no lapse in sight exercised`);
  return { confirmed: confirmed.size, retained };
}

// 1. An actual RPO give (no designed give, no run-read report). Seed 30001:
// with the snap taken from the center's hands, seed 30000's give no longer
// has a defender lose sight of the runner; 30001 does.
const rpo = audit({ concept: 'rpo', seed: '30001', shell: 'man', side: 'right' });
assert.ok(rpo.run.events.some((e) => e.type === 'handoff'), 'the RPO call must give');
assert.ok(!rpo.run.events.some((e) => e.type === 'defensive_run_read'), 'this case must not rely on the designed-give report');
const rpoStats = noFallBack('RPO give', rpo.log);

// 2. Inside zone: two of the traced plays (touchdowns before the repair).
// With run blocks held by RBK no defender loses sight in 20003, so it keeps
// the rule only. 20002 is an added case where defenders do lose sight.
// On the combined engine (dev's kernel plus the center's snap), 20002 keeps the rule
// only. 20010 is the same zone blitz, left, and does lose sight of the runner.
for (const [seed, shell, side, mustLapse] of [['20003', 'zone_blitz', 'left', false], ['20036', 'man', 'right', true], ['20002', 'zone_blitz', 'left', false], ['20010', 'zone_blitz', 'left', true]])
  noFallBack(`inside zone ${seed}`, audit({ concept: 'inside_zone', seed, shell, side }).log, mustLapse);

// 3. Possession transition, then loss of sight: carrier, loose ball, unknown.
// After a confirmed contradiction, no retained carrier older than it.
// Seed 30030 is the original witness (390e615). Under the shared contact
// repair its tackle contest no longer ends in a fumble, so it keeps the
// invariant only. Seed 30049 was the added case that fumbled live; with the
// snap taken from the center's hands it no longer fumbles, and 30120 (the
// next seed that does, with lapses after the contradiction) replaces it.
let transitions = 0;
// On the combined engine (snap from the center's hands, jet landmarks at the new QB
// depth) 30120 keeps the invariant only; 30133 is the next seed that fumbles with lapses.
for (const [seed, side, mustFumble] of [['30030', 'right', false], ['30120', 'left', false], ['30133', 'left', true]]) {
  const play = audit({ concept: 'inside_zone', seed, shell: 'man_blitz', side });
  const fumbled = play.run.events.some((e) => e.type === 'fumble');
  if (mustFumble) assert.ok(fumbled, 'the transition case must fumble');
  const contradicted = new Map();
  let lapses = 0;
  for (const x of play.log) {
    if (x.type === 'local_possession_recognition') {
      const opposing = x.kind === 'carrier' && x.team === 'O';
      if (!opposing && !['unknown', 'candidate'].includes(x.kind)) contradicted.set(x.player_id, x.observed_at_s);
      if (x.kind === 'unknown' && contradicted.has(x.player_id)) lapses++;
    }
    if (x.type === 'local_carrier_retained' && contradicted.has(x.player_id))
      assert.ok(x.observed_at_s > contradicted.get(x.player_id), `${seed}: ${x.player_id} restored a carrier seen at ${x.observed_at_s?.toFixed(2)} s after a contradiction at ${contradicted.get(x.player_id).toFixed(2)} s`);
  }
  if (mustFumble) { assert.ok(lapses > 0, 'no lapse in sight after a contradiction exercised'); transitions = lapses; }
  console.log(`latch transition seed ${seed}: fumble ${fumbled}, lapses ${lapses}`);
}
console.log('CARRIER_LATCH ' + JSON.stringify({ rpo_give: rpoStats, fumble_transitions: transitions }));
