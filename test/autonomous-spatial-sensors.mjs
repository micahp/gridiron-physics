import assert from 'node:assert/strict';
import { FIELD_W,YD } from '../engine/constants.js';
import { boundaryCrossings,goalPlaneCrossings,senseBallPlanes,senseLooseBallSegment } from '../engine/autonomous/spatial-sensors.js';
const a={x:99*YD,y:FIELD_W-.1,z:1},b={x:101*YD,y:FIELD_W+.4,z:1};
let facts=senseBallPlanes(a,b);
assert.deepEqual(facts.map(f=>f.kind),['sideline','goal_plane']);
assert.ok(Math.abs(facts[0].fraction-.2)<1e-9);
assert.ok(Math.abs(facts[1].fraction-.5)<1e-9);
facts=senseBallPlanes({...a,y:FIELD_W-.4},{...b,y:FIELD_W+.1});
assert.deepEqual(facts.map(f=>f.kind),['goal_plane','sideline']);
assert.equal(boundaryCrossings({x:50*YD,y:1},{x:50*YD,y:0}).length,0);
assert.equal(boundaryCrossings({x:50*YD,y:0},{x:50*YD,y:-.1})[0].fraction,0);
assert.equal(goalPlaneCrossings({x:1,y:1},{x:0,y:1})[0].fraction,1);
assert.equal(goalPlaneCrossings({x:0,y:1},{x:1,y:1}).length,0);
const prev={x:99*YD,y:FIELD_W-.4,z:.2};
const next={x:101*YD,y:FIELD_W+.1,z:0,vz:-1};
const sensed=senseLooseBallSegment(prev,next,next);
assert.ok(sensed.ground.fraction<sensed.boundaries[0].fraction);
assert.equal(sensed.ground.at.z,.1);
assert.equal(senseLooseBallSegment(prev,next,next,{grounded:true}).ground,null);
assert.equal(senseLooseBallSegment({...prev,state:'loose'},{...next,z:.3},{...next,z:.3,vz:1}).ground,null);
const frozen=Object.freeze({...prev});
senseBallPlanes(frozen,Object.freeze(next));
assert.deepEqual(frozen,prev);
console.log('ordered spatial plane/ground observations pass; no rulings inferred');

// The adjudicator consumes facts, not a goal-first endpoint if/else.
import { heldBallBoundaryRuling } from '../engine/autonomous/carrier-rulings.js';
for (const dir of [1,-1]) {
  const goalX=dir===1?100*YD:0;
  const before={x:goalX-dir*YD,y:FIELD_W-.1}, after={x:goalX+dir*YD,y:FIELD_W+.4};
  const sideline=heldBallBoundaryRuling(before,after,dir);
  assert.equal(sideline.reason,'out_of_bounds');
  assert.ok(Math.abs(sideline.spot.x-(goalX-dir*.6*YD))<1e-8);
  const td=heldBallBoundaryRuling({...before,y:FIELD_W-.4},{...after,y:FIELD_W+.1},dir);
  assert.equal(td.reason,'touchdown'); assert.equal(td.spot.x,goalX);
  assert.equal(heldBallBoundaryRuling({x:50*YD,y:2},{x:51*YD,y:2},dir),null);
}
console.log('held-ball goal/sideline adjudication in both directions passes');
