import assert from 'node:assert/strict';
import { YD } from '../engine/constants.js';
import { throwSpeedLimit, planRatedPass, ratedRelease, launchSpeed, positionAt } from '../engine/autonomous/qb-throw-power.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { buildSampleCall } from './autonomous-fixtures.mjs';
import { exampleAssignments } from '../engine/autonomous/example-assignments.js';
const from={x:0,y:0,z:1.45};
const plan=(yards,rating)=>planRatedPass({from,position:{x:yards*YD,y:0},rating});
assert.ok(throwSpeedLimit(95)>throwSpeedLimit(30));
const weak=plan(15,30),strong=plan(15,95);
assert.ok(weak&&strong&&strong.flight<weak.flight);
assert.ok(plan(40,95),'strong arm can reach a 40-yard stationary window');
assert.equal(plan(80,1),null,'unreachable window stays unreachable');
const miss=ratedRelease(from,{x:30*YD,y:0,z:1.5},.5,30);
assert.ok(miss?.limited&&miss.speed<=miss.limit+1e-8&&miss.arrival.x<30*YD);
assert.ok(Math.abs(launchSpeed(strong.launch)-strong.speed)<1e-9);
assert.ok(Math.hypot(positionAt(from,strong.launch,strong.flight).x-strong.aim.x)<.05);
let tested=0,throws=0,clean=0,limited=0;
for(const concept of ['slant_flat','curls','four_verticals'])for(const direction of ['left','right'])for(const field of [1,-1]){
 const call=buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun',coverage:'cover_1',direction});
 call.seed='300025';call.situation.offense_direction=field;call.situation.yardline_100=50;
 call.assignments=exampleAssignments(concept,'man',direction);call.output_mode='result_only';call.player_evaluation_mode='shared_snapshot';
 for(const rating of [30,95]){
  const c=structuredClone(call);c.player_profiles[c.offense.lineup.QB].ratings.THP=rating;
  const r=simulateAutonomousPlay(c);tested++;clean+=Number(r.status==='complete'&&r.diagnostics.reconciliation.ok);
  for(const e of r.events.filter(e=>['throw','throw_away'].includes(e.type))){
   assert.equal(e.throw_power_rating,rating);
   assert.ok(Number.isFinite(e.release_speed_mps)&&e.release_speed_mps<=throwSpeedLimit(rating)+1e-8);
   if(e.type==='throw'){throws++;limited+=Number(e.arm_limited);}
  }
 }
}
assert.ok(throws>0,'must exercise actual release');
const invalid=buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun'});
invalid.assignments=exampleAssignments('slant_flat','zone');invalid.player_profiles[invalid.offense.lineup.WR3].ratings.THP=90;
assert.throws(()=>simulateAutonomousPlay(invalid),/THP requires/);
console.log(JSON.stringify({tested,clean,throws,limited,short_15_yards:{weak_s:weak.flight,strong_s:strong.flight,weak_speed:weak.speed,strong_speed:strong.speed},forty_yard:plan(40,95)}));
