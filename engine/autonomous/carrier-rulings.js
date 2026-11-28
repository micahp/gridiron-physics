// Held-ball adjudication of the existing ball-centre proxy. Geometry is
// observed by spatial-sensors; this module selects the legal terminal proxy.
// No AI inputs, tackle/contact decisions, or own-end-zone impetus inference.
import { FIELD_W, YD } from '../constants.js';
import { senseBallPlanes } from './spatial-sensors.js';

export function heldBallBoundaryRuling(previous, current, direction) {
  if (![-1,1].includes(direction)) throw new RangeError('invalid carrier direction');
  const goalX = direction === 1 ? 100 * YD : 0;
  const beyondGoal = direction === 1 ? current.x >= goalX : current.x <= goalX;
  const outside = current.y < 0 || current.y > FIELD_W;
  const facts = senseBallPlanes(previous, current);
  const side = facts.find(f => f.kind === 'sideline');
  const goal = facts.find(f => f.kind === 'goal_plane' && f.direction === direction && f.plane_m === goalX);
  // Preserve the existing goal-line proxy at a tie (pylon/body support is not
  // modeled). A strictly earlier sideline crossing must not become a score.
  if (outside && (!beyondGoal || (side && goal && side.fraction < goal.fraction))) {
    const y = current.y < 0 ? 0 : FIELD_W;
    return { reason: 'out_of_bounds', spot: side ? {x: side.at.x, y} : {x: current.x, y} };
  }
  if (beyondGoal) {
    return { reason: 'touchdown', spot: {x: goalX, y: goal ? goal.at.y : current.y} };
  }
  return null;
}

// A carrier may retreat across his own goal line and return to the field.
// Safety requires a dead ball, not a crossing. This resolver is only for
// established offensive possession, not a change-of-possession impetus case.
export function establishedOffenseDeadBallRuling(reason, spot, direction) {
  if (![-1,1].includes(direction)) throw new RangeError('invalid carrier direction');
  const ownGoal=direction===1?0:100*YD;
  if (['tackle','sack','out_of_bounds'].includes(reason) && (spot.x-ownGoal)*direction<=0) {
    return {reason:'safety',spot:{...spot,x:ownGoal}};
  }
  return {reason,spot};
}
