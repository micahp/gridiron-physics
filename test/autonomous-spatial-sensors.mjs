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

// Execute both actual scrimmage paths, not only the outer schema validator.
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { buildSampleCall } from './autonomous-fixtures.mjs';
for (const family of ['run','pass']) for (const dir of [1,-1]) for (const los of [.5,99.5]) {
  const call=buildSampleCall(family==='run'?{}:{family:'pass',concept:'slant_flat',snap_type:'shotgun'});
  Object.assign(call.situation,{legal_placement_version:'exact-legal-placement-v1',yardline_100:los,offense_direction:dir,yards_to_go:.5});
  const result=simulateAutonomousPlay(call);
  assert.equal(result.situation.yardline_100,los);
  assert.equal(result.situation.legal_placement_version,'exact-legal-placement-v1');
  assert.ok(['complete','failed'].includes(result.status));
  assert.ok(result.events.length>0,'actual simulation must execute');
  delete call.situation.legal_placement_version;
  assert.deepEqual(simulateAutonomousPlay(call),result,'marker omission must not change gameplay');
}
console.log('exact sub-yard snap reaches run and pass physics in both orientations');

import { establishedOffenseDeadBallRuling } from '../engine/autonomous/carrier-rulings.js';
for(const dir of [1,-1]){
 const x=dir===1?0:100*YD;
 const a={x:x-dir*YD,y:2}, b={x:x+dir*YD,y:2};
 assert.equal(heldBallBoundaryRuling(b,a,dir),null,'own goal crossing is not a whistle');
 assert.equal(establishedOffenseDeadBallRuling('tackle',a,dir).reason,'safety');
 assert.equal(establishedOffenseDeadBallRuling('tackle',a,dir).spot.x,x);
 assert.equal(establishedOffenseDeadBallRuling('tackle',b,dir).reason,'tackle');
 assert.equal(establishedOffenseDeadBallRuling('sack',a,dir).reason,'safety');
}

import { looseFumbleBoundaryRuling } from '../engine/autonomous/carrier-rulings.js';
for(const dir of [1,-1]){
 const x=y=>(dir===1?y:100-y)*YD;
 const release={x:x(50),y:FIELD_W-1};
 const before={x:x(52),y:FIELD_W-.1};
 const after={x:x(54),y:FIELD_W+.1};
 let r=looseFumbleBoundaryRuling(before,after,release,dir);
 assert.equal(r.kind,'retained');assert.equal(r.legal_x_yards,50);
 r=looseFumbleBoundaryRuling({x:x(48),y:FIELD_W-.1},{x:x(46),y:FIELD_W+.1},release,dir);
 assert.equal(r.kind,'retained');assert.ok(Math.abs(r.legal_x_yards-(dir===1?47:53))<1e-8);
 r=looseFumbleBoundaryRuling({x:x(109),y:2},{x:x(111),y:2},release,dir);
 assert.equal(r.kind,'touchback');assert.equal(r.restart_yardline_100,80);
 r=looseFumbleBoundaryRuling({x:x(-9),y:2},{x:x(-11),y:2},release,dir);
 assert.equal(r.kind,'safety');
}

// Placement is a contract, not a user-selectable execution mode.
import { simulateInsideZone } from '../engine/autonomous-run.js';
import { simulatePassPlay } from '../engine/autonomous/passing.js';
import { specialCall } from './autonomous-special-fixtures.mjs';
import { simulateAutonomousSpecialTeams } from '../engine/autonomous/special-teams.js';
assert.throws(() => simulateInsideZone({exactLegalPlacement:false}), /unsupported/i);
assert.throws(() => simulatePassPlay({exactLegalPlacement:false}), /unsupported/i);
const fractionalKick = specialCall({kind:'field_goal',seed:31});
fractionalKick.yardline_100=65.5;
const kickNoMarker = simulateAutonomousSpecialTeams(fractionalKick);
fractionalKick.legal_placement_version='exact-legal-placement-v1';
assert.deepEqual(simulateAutonomousSpecialTeams(fractionalKick),kickNoMarker);
