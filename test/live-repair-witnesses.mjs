// Approved repairs must stay connected to the live engine. Each check failed
// to exist before 2026-12-15: cutting the repair off from the unified engine
// left every other test green. No check looks at yards or scores.
import assert from 'node:assert/strict';
import { startUnifiedSnap } from '../engine/autonomous/simulator.js';
import { RUN_GAP_LATERAL } from '../engine/autonomous/runner-policy.js';
import { YD } from '../engine/constants.js';
import { buildViewerCall } from '../web/autonomous-playbook.js';

const setup = (concept, side, shell, seed, direction) => ({ concept, side, shell, seed: String(seed), direction, front: 'nickel_over' });
function play(options, { audit = () => {}, before = () => {} }) {
  let seen = null;
  const snap = startUnifiedSnap(buildViewerCall(options), { drive() {}, before(W) {
    if (!seen) { seen = W; const prior = W.auditDecision; W.auditDecision = (type, d) => { audit(type, d, W); prior?.call(W, type, d); }; }
    before(W);
  } });
  while (snap.step());
  return snap.record();
}

// 1. Stalled runner. Behind the line and outside this fit's own gap, only the
// stalled-runner clause lets an unblocked fit attack. Seeds 1 and 2 are the
// first witnesses. With run blocks held by RBK those runners no longer stall;
// seed 4 still does. With the snap from the center's hands, seeds 9 (man) and 39
// (zone) are the witnesses that still stall; 1, 2 and 4 keep their checks.
let stalled = 0;
for (const direction of [1, -1]) for (const [side, shell, seed] of [['right', 'man', 1], ['right', 'zone', 2], ['right', 'zone', 4], ['right', 'man', 9], ['right', 'zone', 39]]) {
  const conceptSide = side === 'left' ? 1 : -1;
  play(setup('inside_zone', side, shell, seed, direction), { audit(type, d) {
    if (type === 'local_front_fit' && d.pursue && d.projected_forward < 0
      && Math.abs(d.projected_lateral - RUN_GAP_LATERAL[d.gap] * conceptSide) > 1.12) stalled++;
  } });
}
assert.ok(stalled > 0, 'the live engine no longer attacks a runner who stalls behind the line');

// 2. Pitch. The recorded catch height is the measured ball, not a constant.
const heights = [];
for (const side of ['right', 'left']) for (const direction of [1, -1]) for (const seed of [301, 302, 305, 306]) {
  let last = null, next = null;
  const record = play(setup('pitch', side, seed % 2 ? 'man' : 'zone', seed, direction), { before(W) {
    if (W.ball.state === 'air') last = { z: W.ball.z, x: W.ball.x, y: W.ball.y, vx: W.ball.vx, vy: W.ball.vy, vz: W.ball.vz, t: W.t };
    else if (last && !next) next = W.t;
  } });
  const caught = record.events.find((e) => e.type === 'pitch_acquisition');
  if (!caught) continue;
  const dt = next - last.t, label = `pitch ${side} ${direction} ${seed}`;
  assert.ok(dt > 0 && dt < .02, label);
  assert.ok(Math.abs(caught.height_m - (last.z + last.vz * dt)) < .02, `${label}: height ${caught.height_m} is not the ball height ${last.z}`);
  assert.ok(Math.hypot(caught.spot.x * YD - last.x - last.vx * dt, caught.spot.y * YD - last.y - last.vy * dt) < .05, `${label}: spot is not the ball`);
  assert.ok(caught.contact_distance_m <= caught.reach_m, label);
  heights.push(caught.height_m);
}
assert.ok(heights.length >= 8, 'pitches caught: ' + heights.length);
console.log('LIVE_REPAIR_WITNESSES ' + JSON.stringify({ stalled, pitches: heights.length, height_m: [Math.min(...heights), Math.max(...heights)].map((h) => +h.toFixed(3)) }));
