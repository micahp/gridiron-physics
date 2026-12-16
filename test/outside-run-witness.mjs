// Outside runs on the live engine: jet motion before the snap, the man
// defender who follows it, and a path to the edge. The runner may turn upfield
// early on what he sees. Nothing here asks where he crosses the line or how
// far he gets.
import assert from 'node:assert/strict';
import { startUnifiedSnap } from '../engine/autonomous/simulator.js';
import { perimeterTurn } from '../engine/autonomous/runner-policy.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';

const YD = .9144;
assert.equal(perimeterTurn({ lateral: 2, forward: -2 }), null, 'no reason to turn yet');
assert.equal(perimeterTurn({ lateral: 7, forward: -2 }), 'width');
assert.equal(perimeterTurn({ lateral: 2, forward: 1 }), 'past_line');
assert.equal(perimeterTurn({ lateral: 2, forward: -2, threats: [{ lateral: 5, forward: 0 }] }), 'path_closed');
assert.equal(perimeterTurn({ lateral: 2, forward: -2, threats: [{ lateral: 5, forward: 0, blocked: true }] }), null, 'a blocked man does not close the edge');
assert.equal(perimeterTurn({ lateral: 2, forward: -2, threats: [{ lateral: 0, forward: 0 }] }), null, 'a man inside does not close the edge');

function play({ stage = null, lineUp = null, ...options }) {
  const call = buildViewerCall({ front: 'nickel_over', ...options }), s = (options.side === 'left' ? 1 : -1) * options.direction;
  const jet = options.concept === 'jet_sweep', start = new Map(), atSnap = new Map(), press = [];
  let c = null;
  const snap = startUnifiedSnap(call, { drive() {}, before(W) {
    if (W.t <= 1e-9) for (const p of W.players) atSnap.set(p.id, { ...p.p });
    const runner = W.players.find((p) => p.id === (jet ? 'O.WR3' : 'O.RB'));
    if (!runner.hasBall || runner.ai.perimeterTurn) return;
    if (runner.ai.assignment === 'press sweep perimeter') press.push({ t: W.t, wide: s * (runner.p.y - c.y) / YD, out: s * runner.dv.y });
    stage?.(W, runner, s, options.direction);
  } });
  // The line-up, before anyone moves.
  lineUp?.(snap.world, s);
  c = { ...snap.world.players.find((p) => p.id === 'O.C').p };
  for (const p of snap.world.players) start.set(p.id, { ...p.p });
  while (snap.step());
  const record = snap.record(), label = Object.values(options).join(' ');
  assert.equal(record.status, 'complete', `${label}: ${JSON.stringify(record.failure)}`);
  assert.equal(record.diagnostics.scrimmage_kernel, 'unified-local-possession-v1', label);
  const moved = (id) => s * (atSnap.get(id).y - start.get(id).y) / YD;
  return { record, events: record.events, press, moved, ids: [...start.keys()], label, s };
}
const event = (p, type) => p.events.find((e) => e.type === type);

const reasons = {};
for (const concept of ['jet_sweep', 'pitch']) for (const shell of ['man', 'zone']) for (const side of ['right', 'left']) for (const direction of [1, -1]) {
  const p = play({ concept, shell, side, direction, seed: '1' });
  if (concept === 'jet_sweep') {
    const go = event(p, 'jet_motion_start'), snap = event(p, 'jet_motion_snap'), t0 = p.record.trajectory.t0;
    assert.ok(go && snap, `${p.label}: no jet motion`);
    assert.ok(t0 < -.5 && Math.abs(go.t - t0) < 1e-9 && Math.abs(snap.t) < 1e-9, `${p.label}: the clock must reach 0 at the snap`);
    assert.ok(p.s * snap.velocity_mps.y > 5, `${p.label}: the runner is not at speed at the snap`);
    // One man in motion; everyone else is set. On this front the man defender
    // starts behind his own linebacker and the line and cannot see the motion,
    // as on the split run engine. The case where he can see is below.
    for (const id of p.ids) {
      if (id === 'O.WR3') assert.ok(p.moved(id) > 4, p.label);
      else assert.ok(Math.abs(p.moved(id)) < .1, `${p.label}: ${id} moved before the snap`);
    }
    assert.ok(event(p, 'snap').alignment?.legal ?? true, p.label);
    assert.ok(event(p, 'handoff').t < .6, `${p.label}: the handoff must come in stride`);
  } else assert.equal(p.record.trajectory.t0, 0, p.label);
  // He runs for the edge until a stated reason to turn.
  const turn = event(p, 'sweep_turn_upfield');
  if (!turn) continue;
  assert.ok(['width', 'past_line', 'path_closed'].includes(turn.reason), p.label);
  reasons[turn.reason] = (reasons[turn.reason] ?? 0) + 1;
  assert.ok(p.press.length > 5 && p.press.every((x) => x.out > 2), `${p.label}: he left the edge path before he turned`);
}
assert.ok(reasons.width > 0, 'no outside run ever reached the edge');

// A man defender lined up over the motion man sees him and slides with him.
// In zone, the same man in the same place holds his spot.
for (const [shell, follows] of [['man', true], ['zone', false]]) for (const direction of [1, -1]) {
  const p = play({ concept: 'jet_sweep', shell, side: 'right', direction, seed: '1', lineUp(W, s) {
    const d = W.players.find((q) => q.id === 'D.NB'), r = W.players.find((q) => q.id === 'O.WR3');
    d.p.y = r.p.y - s * 1 * YD;
  } });
  assert.equal(buildViewerCall({ concept: 'jet_sweep', shell }).assignments.defense.NB.pre_snap.target_slot === 'WR3', follows);
  if (follows) assert.ok(p.moved('D.NB') > 2, `${p.label}: the man defender did not follow the motion`);
  else assert.ok(Math.abs(p.moved('D.NB')) < .1, `${p.label}: a zone defender chased the motion`);
}

// The cut is his to make: an unblocked defender he can see outside him turns
// him up early. The defender is placed there; the runner's eyes are his own.
const cut = play({ concept: 'jet_sweep', shell: 'zone', side: 'right', direction: 1, seed: '1', stage(W, runner, s, dir) {
  const d = W.players.find((p) => p.id === 'D.NB');
  if (d.engaged) return;
  d.p.x = runner.p.x + dir * 1.5 * YD; d.p.y = runner.p.y + s * 4 * YD; d.v.x = runner.v.x; d.v.y = runner.v.y;
} });
assert.equal(event(cut, 'sweep_turn_upfield')?.reason, 'path_closed', 'the runner ignored a closed edge');
assert.ok(Math.abs(event(cut, 'sweep_turn_upfield').lateral_yards) < 7, 'he still ran to the landmark');
const read = event(cut, 'lane_read');
assert.ok(read && read.carrier_id === 'O.WR3' && read.t >= event(cut, 'sweep_turn_upfield').t, 'cut off from the edge, he must read the inside lanes');

// The result does not depend on recording frames.
const call = buildViewerCall({ concept: 'jet_sweep', front: 'nickel_over', shell: 'man', seed: '2' });
const { simulateAutonomousPlay } = await import('../engine/autonomous/simulator.js');
assert.deepEqual(simulateAutonomousPlay({ ...call, output_mode: 'result_only' }).result, simulateAutonomousPlay(call).result);
console.log('OUTSIDE_RUN_WITNESS ' + JSON.stringify({ reasons, cut_at: Math.abs(event(cut, 'sweep_turn_upfield').lateral_yards).toFixed(1) }));
