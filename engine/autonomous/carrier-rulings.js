// Held-ball adjudication of the existing ball-centre proxy. Geometry is
// observed by spatial-sensors; this module selects the legal terminal proxy.
// No AI inputs, tackle/contact decisions, or own-end-zone impetus inference.
import { FIELD_W, YD } from '../constants.js';
import { senseBallPlanes, boundaryCrossings } from './spatial-sensors.js';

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

// Rule 8-7-3, 11-5, 11-6. Only established snap-offense possession
// with no subsequent loose-ball impetus is admitted here. The sensor
// measures the crossing; the legal placement may be the earlier release.
export function looseFumbleBoundaryRuling(previous,current,release,direction) {
  if(![-1,1].includes(direction))throw new RangeError('invalid fumble direction');
  const crossing=boundaryCrossings(previous,current)[0];
  if(!crossing)return null;
  const own=direction===1?0:100*YD, goal=direction===1?100*YD:0;
  const forward=(crossing.at.x-release.x)*direction>0;
  const ownEnd=(crossing.at.x-own)*direction<=0;
  const opponentEnd=(crossing.at.x-goal)*direction>=0;
  const releasedOwn=(release.x-own)*direction<=0;
  const kind=ownEnd||releasedOwn?'safety':opponentEnd?'touchback':'retained';
  const placement=kind==='safety'?own:kind==='touchback'?goal:forward?release.x:crossing.at.x;
  return {kind,release:{x:release.x/YD,y:release.y/YD},
    boundary:{kind:crossing.kind,fraction:crossing.fraction,x:crossing.at.x/YD,y:crossing.at.y/YD},
    legal_x_yards:placement/YD,impetus:'fumbler',restart_yardline_100:kind==='touchback'?80:null};
}

/** NFL 2026 Rule 8-7-2: a backward pass (unlike a fumble) out of bounds
 * between goal lines is placed at the boundary spot, not capped at release.
 * This is the existing loose-ball boundary proxy; deliberate batting and
 * contact with out-of-bounds players require separate adjudication. */
export function backwardPassBoundaryRuling(previous,current,direction){
  if(![-1,1].includes(direction))throw new RangeError('invalid backward pass direction');
  const crossing=boundaryCrossings(previous,current)[0];
  if(!crossing)return null;
  const own=direction===1?0:100*YD,goal=direction===1?100*YD:0;
  const reason=(crossing.at.x-own)*direction<=0?'safety':(crossing.at.x-goal)*direction>=0?'touchback':'backward_pass_out_of_bounds';
  return {reason,spot:{x:(reason==='safety'?own:reason==='touchback'?goal:crossing.at.x)/YD,y:crossing.at.y/YD},
    boundary:{kind:crossing.kind,fraction:crossing.fraction,x:crossing.at.x/YD,y:crossing.at.y/YD},impetus:'backward_pass'};
}
