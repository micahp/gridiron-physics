// Established-offense dead-ball ruling, reused from 0fb22006; no movement or contact changes.
import { YD } from '../constants.js';

export function establishedOffenseDeadBallRuling(reason, spot, direction) {
  if (![-1,1].includes(direction)) throw new RangeError('invalid carrier direction');
  const ownGoal=direction===1?0:100*YD;
  if (['tackle','sack','out_of_bounds'].includes(reason) && (spot.x-ownGoal)*direction<=0) {
    return {reason:'safety',spot:{...spot,x:ownGoal}};
  }
  return {reason,spot};
}

