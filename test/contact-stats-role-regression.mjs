// Native checks for the frozen V1 Complete contact-stats architecture.
// Shared grading criteria from main; never import a different engine.
import assert from 'node:assert/strict';
import {World} from '../engine/world.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {buildSampleCall} from './autonomous-fixtures.mjs';
import {exampleAssignments,exampleRunAssignments} from '../engine/autonomous/example-assignments.js';
import {tracePlay} from '../scripts/liquid-state-native-trace.mjs';
import {gradeQbChoice,gradeRunnerLane,gradeMovingPursuit,gradeGapFit,gradeKickReturnLane} from './role-decision-quality.mjs';

const YD=.9144;
const seen=(id,x,y,vx=0,vy=0,u=.04)=>({id,estimate:{position:{x,y},velocity:{x:vx,y:vy},observedAt:1,uncertaintyMeters:u,down:false}});
const time=1.1,pos={x:0,y:0};
const laneBase={time,position:pos,direction:1,blockers:[seen('a',2,-2),seen('b',2,0),seen('c',2,2)],defenders:[seen('d',1.8,-1)]};
assert.equal(gradeRunnerLane({...laneBase,selectedY:-1}).status,'questionable');
assert.equal(gradeRunnerLane({...laneBase,selectedY:1}).status,'reasonable');
assert.equal(gradeRunnerLane({...laneBase,selectedY:1,defenders:[seen('d',1.8,1)]}).status,'questionable');
assert.equal(gradeRunnerLane({...laneBase,selectedY:1,blockers:[]}).status,'not_assessable');
const pursuit={time,position:pos,estimate:seen('carrier',5,0,0,3).estimate};
assert.equal(gradeMovingPursuit({...pursuit,command:{x:5,y:1}}).status,'reasonable');
assert.equal(gradeMovingPursuit({...pursuit,command:{x:-5,y:0}}).status,'questionable');
assert.equal(gradeMovingPursuit({...pursuit,estimate:null,command:{x:5,y:1}}).status,'not_assessable');
// Closing in .1s must not fail because continued motion would pass the
// target at .25s. This reproduces the category of all three live flags.
assert.equal(gradeMovingPursuit({...pursuit,estimate:seen('carrier',1,0,-5,0).estimate,command:{x:5,y:0}}).status,'reasonable');
const gapCall={situation:{yardline_100:45,ball_lateral_yards:26.67,offense_direction:1},offense:{call:{direction:'left'}}};
const gp={x:44*YD,y:26.67*YD},fit={call:gapCall,time,task:{kind:'gap_fit',gap:'play_side_b'},position:gp,pursuit:false};
assert.equal(gradeGapFit({...fit,command:{x:2,y:2}}).status,'reasonable');
assert.equal(gradeGapFit({...fit,command:{x:-2,y:-2}}).status,'questionable');
assert.equal(gradeGapFit({...fit,pursuit:true,estimate:null,command:{x:2,y:2}}).status,'not_assessable');
const atGap={...fit,position:{x:45.5*YD,y:(26.67+1.68)*YD}};
assert.equal(gradeGapFit({...atGap,command:{x:2,y:0}}).status,'reasonable');
assert.equal(gradeGapFit({...atGap,command:{x:0,y:7}}).status,'questionable');
const returnBase={time,position:pos,direction:1,candidateYs:[-1.5,1.5],defenders:[seen('coverage',2,-1.2).estimate]};
assert.equal(gradeKickReturnLane({...returnBase,selectedY:-1.5}).status,'questionable');
assert.equal(gradeKickReturnLane({...returnBase,selectedY:1.5}).status,'reasonable');
assert.equal(gradeKickReturnLane({...returnBase,selectedY:1.5,defenders:[]}).status,'not_assessable');
console.log('INDEPENDENT_ROLE_ORACLE_CONTROLS passed');

// Role decisions on the actual legacy split runtime. This revision has no
// per-role delayed runner/front memory, no shared runner-policy module and
// no unified executor. Do not substitute truth for delivered observations.
const panel=[];
for(const family of ['run','pass'])for(const direction of [1,-1]){
 const call=buildSampleCall(family==='run'?{family:'run'}:{family:'pass',concept:'assigned',snap_type:'shotgun',coverage:'cover_1'});
 call.situation.offense_direction=direction;
 call.offense.call.direction=direction===1?'right':'left';
 call.assignments=family==='run'?exampleRunAssignments(call.offense.call.direction):exampleAssignments('slant_flat','man',call.offense.call.direction);
 call.output_mode='result_only';
 const qb=call.offense.lineup.QB;
 const offense=new Set(Object.values(call.offense.lineup)),defense=new Set(Object.values(call.defense.lineup));
 const grades=[],ticks={count:0,delivered:0},observed=new Map();
 const plain=simulateAutonomousPlay(structuredClone(call));
 const traced=tracePlay(structuredClone(call),simulateAutonomousPlay,{retainTicks:false,compactMemory:true,onTick(row){
  ticks.count++;
  assert.equal(row.before.players.length,22);
  assert.equal(row.decisions.length,22);
  assert.equal(new Set(row.decisions.map(p=>p.id)).size,22);
  for(const p of row.after_physics.players)for(const v of [p.position_m,p.velocity_mps,p.desired_velocity_mps])
   assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y),'finite physical commands and state');
  for(const e of row.memory)if(e.op==='estimate'&&e.result){
   assert.ok(Number.isFinite(e.delivered_at_s)&&Number.isFinite(e.visible_capture_available_at_s)&&e.at_s+1e-8>=e.delivered_at_s&&e.delivered_at_s+1e-8>=e.visible_capture_available_at_s,'observation must follow visible capture and delivery');
   ticks.delivered++;
   if(e.observer===qb)observed.set(e.target,e.result);
  }
  for(const e of row.events.filter(e=>e.type==='throw')){
   const target=observed.get(e.target_id);
   assert.ok(offense.has(e.target_id)&&target&&!target.down,'QB throw must name an observed available teammate');
   const position=row.before.players.find(p=>p.id===qb).position_m;
   grades.push(gradeQbChoice({time:e.t,position,chosen:e.target_id,direction,
    receivers:[...observed].filter(([id])=>offense.has(id)&&id!==qb).map(([id,estimate])=>({id,estimate})),
    defenders:[...observed].filter(([id])=>defense.has(id)).map(([id,estimate])=>({id,estimate}))}));
  }
 }});
 assert.equal(traced.record.status,plain.status);
 assert.deepEqual(traced.record.events,plain.events,'trace must not change play events');
 assert.deepEqual(traced.record.result,plain.result,'trace must not change result');
 assert.equal(plain.status,'complete',JSON.stringify(plain.failure));
 assert.equal(plain.diagnostics.reconciliation.ok,true);
 const unsupported=family==='run'?['runner_lane_choice: live legacy front inputs, not delivered role observations','gap_fit_leverage: no per-role observation provenance','moving_carrier_pursuit: no per-role observation provenance']:[];
 panel.push({family,direction,...ticks,grades,unsupported});
}
assert.ok(panel.filter(x=>x.family==='pass').some(x=>x.grades.length),'native QB release witness');
console.log('CONTACT_STATS_NATIVE_ROLES '+JSON.stringify(panel));
// The shared independent controls above are evaluator unit checks, not
// validation of unavailable mechanisms. The separate native special and
// contact jobs retain the revision's existing regression assertions.
