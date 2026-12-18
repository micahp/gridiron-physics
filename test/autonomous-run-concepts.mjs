// Outside zone, duo, counter, trap and iso run through the split run
// executor from explicit assignments. These checks are about whether each
// call is validated and executed as called. No yardage is asserted.
import assert from 'node:assert/strict';
import {
  exampleOutsideZoneAssignments, exampleDuoAssignments, exampleCounterAssignments,
  exampleTrapAssignments, exampleIsoAssignments, withRunCoverage,
} from '../engine/autonomous/example-assignments.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { validatePlayInput } from '../engine/autonomous/schema.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';

const BUILDERS = {
  outside_zone: [exampleOutsideZoneAssignments, '12'],
  duo: [exampleDuoAssignments, '12'],
  counter: [exampleCounterAssignments, '12'],
  trap: [exampleTrapAssignments, '11'],
  iso: [exampleIsoAssignments, '21'],
};
const callFor = (concept, side, front = 'base_43_over', seed = '1', edit = null) => {
  const [fn, personnel] = BUILDERS[concept];
  const assignments = withRunCoverage(fn(side), 'zone', side);
  edit?.(assignments.offense);
  return buildViewerCall({ custom: { id: concept, family: 'run', concept, assignments }, personnel, front, side, seed });
};
const rejects = (concept, side, edit, pattern) =>
  assert.throws(() => validatePlayInput(callFor(concept, side, 'base_43_over', '1', edit)), pattern, `${concept} ${side}: ${pattern}`);

// Mirror: a left call is the right call reflected across the center.
const MIRROR = { LT: 'RT', LG: 'RG', C: 'C', RG: 'LG', RT: 'LT', LEDGE: 'REDGE', LDT: 'RDT', RDT: 'LDT', REDGE: 'LEDGE',
  LCB: 'RCB', RCB: 'LCB', MLB: 'MLB', WLB: 'WLB', NB: 'NB', SS: 'SS', FS: 'FS' };
for (const [concept, [fn]] of Object.entries(BUILDERS)) {
  const right = fn('right').offense, left = fn('left').offense;
  for (const slot of ['LT', 'LG', 'C', 'RG', 'RT']) {
    const r = right[slot], l = left[MIRROR[slot]];
    assert.equal(l.kind, r.kind, `${concept} ${slot} mirrored kind`);
    if (r.target_slot) assert.equal(l.target_slot, MIRROR[r.target_slot], `${concept} ${slot} mirrored target`);
    if (r.combination_with) assert.equal(l.combination_with, MIRROR[r.combination_with], `${concept} ${slot} mirrored combination`);
    if (r.waypoints) assert.deepEqual(l.waypoints, r.waypoints.map(([f, x]) => [f, -x]), `${concept} ${slot} mirrored pull path`);
  }
  for (const side of ['left', 'right']) validatePlayInput(callFor(concept, side));
}

// Malformed calls fail validation before any snap.
rejects('outside_zone', 'right', o => { o.RB.aiming_gap = 'play_side_a'; }, /outside zone aims outside the guard/);
rejects('duo', 'right', o => { for (const s of ['RG', 'RT']) delete o[s].combination_with; }, /duo requires two double-team pairs/);
rejects('counter', 'right', o => { o.LT = { kind: 'block', target_slot: 'LEDGE' }; }, /counter requires the guard and tackle/);
rejects('counter', 'left', o => {
  const r = exampleCounterAssignments('right').offense;
  for (const s of ['LT', 'LG', 'C', 'RG', 'RT']) o[s] = r[s];
}, /counter pulls the backside guard and tackle/);
rejects('counter', 'right', o => { o.LT.waypoints = o.LT.waypoints.slice(0, 2); }, /pulling tackle needs three bounded backfield landmarks/);
rejects('trap', 'right', o => { o.LG.target_slot = 'REDGE'; }, /trap requires one pulling guard on a defensive tackle/);
rejects('trap', 'right', o => { o.LG.target_slot = 'LDT'; }, /trap pulls the backside guard onto the play-side tackle/);
rejects('trap', 'right', o => { o.C = { kind: 'pull_block', target_slot: 'RDT', waypoints: o.LG.waypoints }; }, /pulling|unexpected pull/);
rejects('iso', 'right', o => { o.WR3 = { kind: 'block', target_slot: 'NB' }; o.TE = { kind: 'block', target_slot: 'REDGE' }; }, /iso requires a lead blocker/);
rejects('iso', 'right', o => { o.LG = { kind: 'pull_block', target_slot: 'REDGE', waypoints: [[-1.6, 1.1], [-1.6, -2], [-0.3, -3]] }; }, /pull/);
rejects('duo', 'right', o => { o.RB.aiming_gap = 'middle'; }, /aiming gap/);

// Execution: every snap resolves, hands the ball to the back, and the
// executed assignments are the called ones. Pullers leave their spot and
// reach their path; the counter back jabs away before the exchange.
const counts = {};
for (const concept of Object.keys(BUILDERS)) for (const side of ['left', 'right'])
  for (const front of ['nickel_over', 'base_43_over', 'base_34_odd']) {
    const call = callFor(concept, side, front, '7');
    const r = simulateAutonomousPlay(call);
    const where = `${concept} ${side} ${front}`;
    assert.equal(r.status, 'complete', where);
    assert.equal(r.diagnostics.reconciliation.ok, true, where);
    assert.equal(r.diagnostics.scrimmage_kernel, 'split-compatibility', where);
    assert.deepEqual(r.call.assignments, call.assignments, `${where}: executed as called`);
    const handoff = r.events.find(e => e.type === 'handoff');
    assert.deepEqual([handoff?.from, handoff?.to], ['O.QB', 'O.RB'], `${where}: QB hands to the back`);
    const pulls = Object.entries(call.assignments.offense).filter(([, t]) => t.kind === 'pull_block').map(([s]) => 'O.' + s);
    for (const id of pulls)
      assert.ok(r.events.some(e => e.type === 'pull_waypoint' && e.player_id === id && e.waypoint === 0), `${where}: ${id} starts the pull`);
    if (concept === 'counter') {
      const jab = r.events.find(e => e.type === 'counter_step');
      assert.ok(jab && jab.t <= handoff.t, `${where}: counter jab before the handoff`);
      assert.ok(r.events.some(e => e.type === 'decision' && e.player_id === pulls.find(id => id.endsWith('T')) && /pull backside tackle/.test(e.assignment ?? e.decision ?? '')
        || e.type === 'intent' && /pull backside tackle/.test(JSON.stringify(e))), `${where}: tackle runs the wrap`);
    } else assert.ok(!r.events.some(e => e.type === 'counter_step'), `${where}: no counter step`);
    if (['outside_zone', 'duo', 'iso'].includes(concept)) assert.equal(pulls.length, 0, `${where}: no pulls`);
    counts[concept] = (counts[concept] ?? 0) + 1;
  }
console.log('run concepts: ' + Object.entries(counts).map(([k, v]) => `${k} ${v} snaps`).join(', ') + '; mirrors, validation and execution ok');
