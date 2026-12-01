import assert from 'node:assert/strict';
import {World} from '../engine/world.js';
import {ObservationMemory} from '../engine/autonomous/perception.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {simulateAutonomousSpecialTeams} from '../engine/autonomous/special-teams.js';
import {buildSampleCall} from './autonomous-fixtures.mjs';
import {specialCall} from './autonomous-special-fixtures.mjs';
import {exampleAssignments,exampleRunAssignments} from '../engine/autonomous/example-assignments.js';
import {tracePlay} from '../scripts/liquid-state-native-trace.mjs';
import {gradeRunnerLane,gradeMovingPursuit,gradeGapFit,gradeSpecialDecisionTick} from './role-decision-quality.mjs';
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
const gapCall={situation:{yardline_100:45,ball_lateral_yards:26.67,offense_direction:1},offense:{call:{direction:'left'}}};
const gp={x:44*YD,y:26.67*YD},fit={call:gapCall,time,task:{kind:'gap_fit',gap:'play_side_b'},position:gp,pursuit:false};
assert.equal(gradeGapFit({...fit,command:{x:2,y:2}}).status,'reasonable');
assert.equal(gradeGapFit({...fit,command:{x:-2,y:-2}}).status,'questionable');
assert.equal(gradeGapFit({...fit,pursuit:true,estimate:null,command:{x:2,y:2}}).status,'not_assessable');
console.log('INDEPENDENT_ROLE_ORACLE_CONTROLS passed');
// Native special teams: no outcome quota; trace and uninstrumented parity.
for(const kind of ['punt','kickoff','field_goal']){
 const call=specialCall({kind,seed:42});
 const plain=simulateAutonomousSpecialTeams(structuredClone(call)),grades=new Map(),reasons=[];
 const traced=tracePlay(structuredClone(call),simulateAutonomousSpecialTeams,{retainTicks:false,compactMemory:true,onTick(row){
  assert.equal(new Set(row.decisions.map(x=>x.id)).size,22);
  gradeSpecialDecisionTick(call,row,grades);reasons.push(...row.reasons);
  for(const m of row.memory)if(m.op==='estimate'&&m.result)
   assert.ok(Number.isFinite(m.delivered_at_s)&&m.at_s+1e-8>=m.delivered_at_s&&m.delivered_at_s+1e-8>=m.visible_capture_available_at_s,'premature special-team observation');
 }});
 assert.equal(traced.record.status,plain.status);assert.deepEqual(traced.record.events,plain.events);assert.deepEqual(traced.record.result,plain.result);
 assert.equal(plain.status,'complete',JSON.stringify(plain.failure));
 const all=[...reasons,...traced.outside_tick_reasons],aim=all.find(x=>x.type==='special_kick_aim');
 assert.ok(aim&&aim.to.x>aim.from.x&&aim.lateral_sigma_m>0,'native specialist launch witness');
 for(const fair of all.filter(x=>x.type==='special_fair_catch_choice')){
  assert.equal(kind,'punt');assert.ok(fair.ball_estimate&&fair.threat_estimate);
  assert.ok(fair.ball_estimate.observedAt<=fair.t_s&&fair.threat_estimate.observedAt<=fair.t_s);
 }
 const roles=plain.trajectory.roster.map(p=>grades.get(p.id)??{id:p.id,role:p.roleKey,team:p.team,checks:{},status:'not_assessable'});
 console.log('SPECIAL_ROLE_DECISIONS '+JSON.stringify({kind,roles,aim,decision_counts:plain.diagnostics.decision_counts}));
 assert.ok(roles.some(x=>Object.values(x.checks).some(c=>c.reasonable+c.questionable>0)),kind+': no assessable live role decision');
}
// One named player's one rating, matched call and seed.
function scrimmage(family){
 const c=buildSampleCall(family==='run'?{family:'run'}:{family:'pass',concept:'assigned',snap_type:'shotgun',coverage:'cover_3'});
 c.assignments=family==='run'?exampleRunAssignments('right'):exampleAssignments('slant_flat','zone');
 c.output_mode='result_only';c.player_evaluation_mode='shared_snapshot';return c;
}
function execute(call,run,id){
 const step=World.prototype.step,capture=ObservationMemory.prototype.capture,audit=World.prototype.auditDecision;
 const evidence={ticks:[],captures:[],launch:[],ratings:null};
 World.prototype.step=function(dt,brain,after){
  const actor=this.players.find(p=>p.id===id);
  if(actor&&!evidence.ratings)evidence.ratings={...actor.R};
  return step.call(this,dt,p=>{const n=p.ai.tickCount??0;brain(p);if(p.id===id&&(p.ai.tickCount??0)>n)evidence.ticks.push(this.t)},after);
 };
 ObservationMemory.prototype.capture=function(observer,target,blockers,t,options){
  const out=capture.call(this,observer,target,blockers,t,options);
  if(observer.id===id&&out.visible)evidence.captures.push({target:target.id,t,delay:this.reactionDelaySeconds});
  return out;
 };
 World.prototype.auditDecision=function(type,data){
  if(data.player_id===id&&['qb_launch','special_kick_aim'].includes(type))evidence.launch.push({type,t:this.t,...structuredClone(data)});
  return audit?.call(this,type,data);
 };
 let result;try{result=run(structuredClone(call));}finally{World.prototype.step=step;ObservationMemory.prototype.capture=capture;if(audit===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=audit;}
 return {...evidence,status:result.status,elapsed:result.result?.elapsed_seconds??null};
}
const failures=[];
for(const [family,slot,key] of [['pass','QB','AWR'],['run','RB','AWR'],['pass','RCB','PRC'],['punt','R','AWR'],['pass','QB','THA'],['punt','K','KAC'],['field_goal','K','KAC']]){
 try{
 const special=['punt','field_goal'].includes(family),base=special?specialCall({kind:family,seed:42}):scrimmage(family);
 const id=special?slot:(base.offense.lineup[slot]??base.defense.lineup[slot]);
 const arms=[20,90].map(value=>{
  const call=structuredClone(base);call.player_profiles[id].ratings[key]=value;
  const r=execute(call,special?simulateAutonomousSpecialTeams:simulateAutonomousPlay,id);
  assert.equal(r.ratings[key],value,'actual initialized rating');
  return {value,...r};
 });
 const [lo,hi]=arms;
 const intervals=a=>a.ticks.slice(1).map((t,i)=>t-a.ticks[i]).filter(x=>x>.05);
 const median=a=>a.length?a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)]:null;
 const evidence=arms.map(a=>({value:a.value,status:a.status,ticks:a.ticks.length,captures:a.captures.length,median_interval_s:median(intervals(a)),
  capture_delays:[...new Set(a.captures.map(c=>c.delay))],launch:a.launch}));
 console.log('ISOLATED_RATING '+JSON.stringify({family,slot,key,evidence}));
 if(key==='AWR'||key==='PRC'){
  assert.ok(lo.captures.length&&hi.captures.length,'no visible capture opportunity');
  assert.ok(Math.min(...hi.captures.map(c=>c.delay))<Math.min(...lo.captures.map(c=>c.delay)),'higher awareness must shorten a real sensor delay');
  const low=intervals(lo),high=intervals(hi);
  assert.ok(low.length&&high.length,'no strategic scheduling opportunity');
  assert.ok(median(high)<median(low),'higher awareness must shorten actual typical decision interval');
 }else{
  assert.ok(lo.launch.length&&hi.launch.length,'no actual throw/kick launch to grade');
  const a=lo.launch[0],b=hi.launch[0];
  if(key==='THA'){
   assert.equal(a.target_id,b.target_id);assert.deepEqual(a.aim,b.aim,'same observed intent before accuracy draw');
   assert.ok(b.sigma<a.sigma,'higher QB accuracy must reduce launch dispersion');
   assert.ok(Math.hypot(b.to.x-b.aim.x,b.to.y-b.aim.y)<Math.hypot(a.to.x-a.aim.x,a.to.y-a.aim.y),'matched draw must reduce placement error');
  }else{
   assert.ok(b.lateral_sigma_m<a.lateral_sigma_m,'higher kick accuracy must reduce lateral dispersion');
   assert.ok(Math.abs(b.to.y-b.intended_y_m)<Math.abs(a.to.y-a.intended_y_m),'matched kick draw must reduce lateral aim error');
  }
 }
 }catch(e){failures.push({family,slot,key,error:String(e)})}
}
console.log('ISOLATED_RATING_FAILURES '+JSON.stringify(failures));assert.deepEqual(failures,[]);
console.log('role decision controls, special teams, isolated rating differentiation passed');
