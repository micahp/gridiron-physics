// Held-ball adjudication of the existing ball-centre proxy. Geometry is
// observed by spatial-sensors; this module selects the legal terminal proxy.
// No AI inputs or tackle/contact decisions. Own-end-zone impetus is inferred
// only from where and how possession was gained (ownEndZoneDeadBallRuling).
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

// Rule 11-5-1 Exception 2 (2026 rulebook): a defensive player in the field of
// play who recovers or intercepts a ball, and whose original momentum carries
// him into his end zone where the ball is declared dead in his team's
// possession, does not cause a safety. The ball belongs to the defense at the
// spot where he established possession: a touchback if that spot is in the end
// zone (11-6-1), the one-yard line if it is inside the one, otherwise that spot.
// Field x in metres; `direction` is the carrier's own direction of advance.
const ownGoalX=direction=>direction===1?0:100*YD;
function requireDirection(direction){if(![-1,1].includes(direction))throw new RangeError('invalid carrier direction');}

/** Where possession was established, and whether he was moving toward his own
 * goal line when he gained it. The rule has no yard-line limit on where the
 * recovery or interception may happen. */
export function acquisitionMomentum({x,vx,direction}){
  requireDirection(direction);
  const depth=(x-ownGoalX(direction))*direction;
  return {x,inEndZone:depth<=0,state:depth>0&&vx*direction<0?'moving':'none'};
}

/** Spot where a defensive player's possession is established (11-5-1 Exc. 2
 * and its (d) placement rule). Returns the x of that spot and whether it is a
 * touchback in the end zone. */
export function possessionSpot(x,direction){
  requireDirection(direction);
  const depth=(x-ownGoalX(direction))*direction;
  if(depth<=0)return {x:ownGoalX(direction),touchback:true};
  if(depth<YD)return {x:ownGoalX(direction)+direction*YD,touchback:false};
  return {x,touchback:false};
}

/** The momentum carries him in only if he never stops or turns in the field
 * of play; coming back out of the end zone ends it. Leaving the end zone
 * also ends possession gained there. */
export function advanceMomentum(m,{x,vx,direction}){
  requireDirection(direction);
  if(!m)return m;
  const depth=(x-ownGoalX(direction))*direction;
  const next={...m,inEndZone:m.inEndZone&&depth<=0};
  if(m.state==='moving')next.state=depth<=0?'carried':vx*direction>=0?'lost':'moving';
  else if(m.state==='carried'&&depth>0)next.state='lost';
  return next;
}

/** A dead ball in the carrier's own end zone. Possession gained there from
 * an opponent (and never brought out) is a touchback; the momentum exception
 * returns the ball to the spot where possession was gained; otherwise the
 * carrier supplied the impetus: safety. Null outside the own end zone. */
export function ownEndZoneDeadBallRuling(reason,spot,direction,acquisition){
  requireDirection(direction);
  const own=ownGoalX(direction);
  if(!['tackle','out_of_bounds'].includes(reason)||(spot.x-own)*direction>0)return null;
  if(acquisition?.fromOpponent&&acquisition.state==='carried'){
    const at=possessionSpot(acquisition.x,direction);
    if(at.touchback)return {reason:'touchback',spot:{x:own,y:spot.y},basis:'possession_established_in_end_zone',restart_yardline_100:80};
    return {reason,spot:{x:at.x,y:acquisition.y},basis:'momentum_exception'};
  }
  if(acquisition?.fromOpponent&&acquisition.inEndZone)
    return {reason:'touchback',spot:{x:own,y:spot.y},basis:'possession_gained_in_end_zone',restart_yardline_100:80};
  return {reason:'safety',spot:{x:own,y:spot.y},basis:'own_impetus'};
}

/** How a carrier gained possession, for the own-end-zone ruling. */
export function establishPossession({player,ball,direction,fromOpponent}){
  return {...acquisitionMomentum({x:ball.x,vx:player.v.x,direction}),y:ball.y,fromOpponent};
}

/** Terminal adjudication shared by both executors. Forward progress does not
 * reach into the end zone: a tackle is ruled where the ball was at the wrap.
 * Null when the ball did not die in the carrier's own end zone. */
export function adjudicateOwnEndZone({carrier,reason,spot,wrapSpot,direction,acquisition}){
  const at=reason==='tackle'&&wrapSpot?wrapSpot:spot;
  const ruling=ownEndZoneDeadBallRuling(reason,at,direction,acquisition);
  if(!ruling)return null;
  const yards=p=>({x:p.x/YD,y:p.y/YD});
  return {reason:ruling.reason,spot:ruling.spot,event:{player_id:carrier.id,team:carrier.team,
    physical_reason:reason,physical_spot:yards(at),ruling:ruling.reason,basis:ruling.basis,spot:yards(ruling.spot),
    possession_gained_at:acquisition?yards(acquisition):null,
    ...(ruling.restart_yardline_100?{restart_yardline_100:ruling.restart_yardline_100}:{})}};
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
