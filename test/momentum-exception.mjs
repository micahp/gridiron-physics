// Own-end-zone dead balls after a change of possession or a fumble
// (NFL Rule 11-5-1 and its momentum exception). Crossing the own goal line
// is not by itself a dead ball.
import assert from 'node:assert/strict';
import { YD } from '../engine/constants.js';
import { acquisitionMomentum, advanceMomentum, ownEndZoneDeadBallRuling, possessionSpot } from '../engine/autonomous/carrier-rulings.js';

// Field x in yards for a carrier advancing in `direction`, `depth` yards
// from his own goal line (negative = inside his end zone).
const xAt = (depth, direction) => (direction === 1 ? depth : 100 - depth) * YD;
const toward = (speed, direction) => -speed * direction * YD; // velocity toward the own goal

function carry(path, direction, fromOpponent = true) {
  // path: [[depthYards, speedTowardOwnGoalYds], ...]; the first entry is the acquisition.
  const [d0, v0] = path[0];
  let m = { ...acquisitionMomentum({ x: xAt(d0, direction), vx: toward(v0, direction), direction }), y: 20 * YD, fromOpponent };
  for (const [d, v] of path.slice(1)) m = advanceMomentum(m, { x: xAt(d, direction), vx: toward(v, direction), direction });
  return m;
}
const deadIn = (depth, direction, m, reason = 'tackle') =>
  ownEndZoneDeadBallRuling(reason, { x: xAt(depth, direction), y: 20 * YD }, direction, m);

for (const direction of [1, -1]) {
  const ownGoal = direction === 1 ? 0 : 100 * YD;

  // The original witness: recovered 1.28 yd out, moving toward the goal at
  // ~8 yd/s, carried into the end zone and downed there: ball at 1.28.
  {
    const m = carry([[1.28, 8.4], [0.6, 6], [-0.3, 3.5]], direction);
    assert.equal(m.state, 'carried');
    const r = deadIn(-0.3, direction, m);
    assert.equal(r.reason, 'tackle');
    assert.equal(r.basis, 'momentum_exception');
    assert.ok(Math.abs(r.spot.x - xAt(1.28, direction)) < 1e-9, 'placed at the spot of recovery');
    // Out of bounds in the end zone under momentum: same placement.
    const oob = deadIn(-0.3, direction, m, 'out_of_bounds');
    assert.equal(oob.basis, 'momentum_exception');
    assert.equal(oob.reason, 'out_of_bounds');
  }
  // Voluntary retreat: he stops in the field, then backs into the end zone.
  {
    const m = carry([[2.5, 6], [1.5, 0], [1.0, 2], [-1, 2]], direction);
    assert.equal(m.state, 'lost');
    const r = deadIn(-1, direction, m);
    assert.equal(r.reason, 'safety');
    assert.equal(r.spot.x, ownGoal);
  }
  // Carried in, came back out to the field, then went back in: no exception
  // (original momentum ended). Interpretation: the 2026 text does not define
  // a stop or turn; flagged for review, not a rule quote.
  {
    const m = carry([[2, 7], [-0.5, 3], [0.5, -2], [-0.5, 2]], direction);
    assert.equal(m.state, 'lost');
    assert.equal(deadIn(-0.5, direction, m).reason, 'safety');
  }
  // Rule example: recovery at the six-yard line, original momentum carries
  // him into the end zone: the ball goes back to the spot of recovery, no safety.
  {
    const m = carry([[6, 9], [2, 8], [-1, 5]], direction);
    assert.equal(m.state, 'carried');
    const r = deadIn(-1, direction, m);
    assert.equal(r.reason, 'tackle');
    assert.equal(r.basis, 'momentum_exception');
    assert.ok(Math.abs(r.spot.x - xAt(6, direction)) < 1e-9, 'placed at the six-yard line');
  }
  // Possession established inside the one-yard line: spotted at the one-yard line.
  {
    const m = carry([[0.6, 6], [-0.4, 4]], direction);
    assert.equal(m.state, 'carried');
    const r = deadIn(-0.4, direction, m);
    assert.equal(r.basis, 'momentum_exception');
    assert.ok(Math.abs(r.spot.x - xAt(1, direction)) < 1e-9, 'placed at the one-yard line');
  }
  // Possession established exactly on the goal line is in the end zone: touchback.
  {
    const m = carry([[0, 6], [-0.5, 4]], direction);
    assert.equal(deadIn(-0.5, direction, m).reason, 'touchback');
  }
  // Crossing the own goal line alone does not end the play or the momentum.
  {
    const m = carry([[1.28, 8.4], [-0.3, 3.5]], direction);
    assert.equal(m.state, 'carried');
    assert.equal(m.inEndZone, false, 'possession was established in the field');
  }
  // Placement helper: field, one-yard line, end zone.
  assert.equal(possessionSpot(xAt(6, direction), direction).x, xAt(6, direction));
  assert.equal(possessionSpot(xAt(0.4, direction), direction).x, xAt(1, direction));
  assert.equal(possessionSpot(xAt(-0.4, direction), direction).touchback, true);
  // Possession gained inside the end zone from an opponent's fumble: touchback.
  {
    const m = carry([[-2, 1]], direction);
    assert.equal(m.inEndZone, true);
    const r = deadIn(-2.5, direction, m);
    assert.equal(r.reason, 'touchback');
    assert.equal(r.spot.x, ownGoal);
    assert.equal(r.restart_yardline_100, 80);
    // He brings it out to the field and back in: the touchback is gone.
    const out = carry([[-2, 1], [1, -3], [-1, 2]], direction);
    assert.equal(out.inEndZone, false);
    assert.equal(deadIn(-1, direction, out).reason, 'safety');
  }
  // Own fumble recovered by the same team: no exception, no touchback.
  {
    const m = carry([[1.28, 8.4], [-0.3, 3.5]], direction, false);
    assert.equal(deadIn(-0.3, direction, m).reason, 'safety');
    assert.equal(deadIn(-0.3, direction, carry([[-2, 1]], direction, false)).reason, 'safety');
  }
  // A dead ball in the field of play is not ruled here.
  assert.equal(deadIn(0.4, direction, carry([[1.28, 8.4]], direction)), null);
  // A touchdown is not an own-end-zone ruling.
  assert.equal(ownEndZoneDeadBallRuling('touchdown', { x: xAt(-1, direction), y: 0 }, direction, null), null);
}
assert.throws(() => acquisitionMomentum({ x: 0, vx: 0, direction: 0 }), /direction/);
console.log('momentum exception rulings passed');
