import assert from 'node:assert/strict';
import {World,Player} from '../engine/world.js';
import {createInsideZoneRoster} from '../engine/autonomous-run.js';
import {createRunnerPolicy} from '../engine/autonomous/runner-policy.js';
import {ObservationMemory,RoleMemory} from '../engine/autonomous/perception.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {simulateAutonomousSpecialTeams} from '../engine/autonomous/special-teams.js';
import {buildSampleCall} from './autonomous-fixtures.mjs';
import {specialCall} from './autonomous-special-fixtures.mjs';
import {exampleAssignments,exampleRunAssignments} from '../engine/autonomous/example-assignments.js';
import {tracePlay} from '../scripts/liquid-state-native-trace.mjs';
import {gradeRunnerLane,gradeMovingPursuit,gradeGapFit,gradeKickReturnLane,gradeSpecialDecisionTick} from './role-decision-quality.mjs';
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
// Controlled native RB component. The same createRunnerPolicy and real
// RoleMemory used by both full-play executors are called after a fixed
// prior lane commitment. Geometry is stationary practice input; there is
// no simulated gain, tackle or success outcome. Move just one defender.
for(const blockedSide of [-1,1]){
 const W=new World(()=>.5),reasons=[];
 W.auditDecision=(type,data)=>reasons.push({type,...structuredClone(data)});
 const byRole=new Map(),offense=[],defense=[],los=45,ballY=26.67;
 const at=(f,l)=>({x:los*YD+f,y:ballY*YD+l});
 const assignments=exampleRunAssignments('left');
 for(const info of createInsideZoneRoster({seed:'role-gap-control',front:'nickel',runSide:'left'})){
  const p=W.add(new Player(info,info.team,info.slot));p.roleKey=info.roleKey;
  p.p=at(-20,0);p.down=true;byRole.set(info.roleKey,p);
  (p.team==='O'?offense:defense).push(p);
 }
 const get=id=>byRole.get(id),rb=get('O.RB'),qb=get('O.QB');
 rb.p=at(-2.4,0);rb.down=false;rb.h=0;rb.R.AWR=90;
 rb.ai={aimingLane:.58,lane:.58,laneHoldUntil:0,laneLocked:false,nextRead:0,playAssignment:assignments.offense.RB};
 const blockers=[['RT',-4],['RG',-2],['C',0],['LG',2],['LT',4]].map(([slot,l])=>{
  const p=get('O.'+slot);p.p=at(0,l);p.down=false;return p;
 });
 const threat=defense[0];threat.p=at(-.3,blockedSide*1.02);threat.down=false;
 const memory=new RoleMemory(W);
 for(const p of [...blockers,threat])memory.read(rb,p,'rb-front',{maxDistance:12*YD});
 W.t=.24;reasons.length=0;
 const d2=(a,b)=>Math.hypot(a.p.x-b.p.x,a.p.y-b.p.y);
 const seek=(p,target,fraction=1,decel=7)=>{
  const dx=target.x-p.p.x,dy=target.y-p.p.y,d=Math.hypot(dx,dy);
  const speed=Math.min(p.vmax*fraction,Math.sqrt(2*decel*d));
  return d<.04?{x:0,y:0}:{x:dx/d*speed,y:dy/d*speed};
 };
 const policy=createRunnerPolicy({cfg:{assignments,los,ballY,runConcept:'inside_zone'},W,rb,qb,offense,defense,roleMemory:memory,get,
  fOf:p=>p.p.x/YD-los,lOf:p=>p.p.y/YD-ballY,d2,seek,setIntent(){},side:1,dir:1});
 policy(rb,-.4);
 const steering=reasons.findLast(x=>x.type==='rb_steering'),read=reasons.findLast(x=>x.type==='rb_read');
 const observed=[...new Map(reasons.filter(x=>x.type==='role_observation'&&x.channel==='rb-front'&&x.estimate)
  .map(x=>[x.target_id,{id:x.target_id,estimate:x.estimate}])).values()];
 const grade=gradeRunnerLane({time:W.t,position:rb.p,selectedY:steering.target_m.y,
  blockers:observed.filter(x=>blockers.some(p=>p.id===x.id)),defenders:observed.filter(x=>defense.some(p=>p.id===x.id)),direction:1});
 console.log('RB_CONTROLLED_LANE '+JSON.stringify({blockedSide,read,steering,observed,grade}));
 assert.ok(read&&!read.first_assigned_read&&!read.locked,'native lane re-evaluation witness');
 assert.notEqual(grade.status,'not_assessable','controlled lane opportunity must be gradeable');
}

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
 if(kind==='field_goal'){
  const snap=plain.events.find(e=>e.type==='long_snap'),receive=plain.events.find(e=>e.type==='snap_catch'),kick=plain.events.find(e=>e.type==='field_goal_kick');
  assert.ok(snap&&receive&&kick&&snap.t<receive.t&&receive.t<kick.t,'snap, placement and actual kick must be ordered');
  assert.equal(snap.snapper_id,call.lineups.kicking.coverage[0]);assert.equal(receive.holder_id,call.lineups.kicking.coverage[1]);
  assert.equal(kick.kicker_id,call.lineups.kicking.kicker);
 }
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
function execute(call,run,id,visiblePractice=false){
 const step=World.prototype.step,capture=ObservationMemory.prototype.capture,advance=ObservationMemory.prototype.advance,audit=World.prototype.auditDecision;
 const ownMemories=new WeakSet();
 const evidence={ticks:[],captures:[],deliveries:[],launch:[],ratings:null};
 World.prototype.step=function(dt,brain,after){
  const actor=this.players.find(p=>p.id===id);
  if(actor&&!evidence.ratings){
   evidence.ratings={...actor.R};
   // Keep the ordinary perimeter fixture intact; this separate practice
   // arm supplies a clear sightline to the live launched ball. Identical
   // initial geometry in both rating arms, no injected observation.
   if(visiblePractice){
    assert.equal(this.ball.state,'air');
    actor.p={x:this.ball.x-3,y:this.ball.y+3};actor.h=-Math.PI/4;
   }
  }
  return step.call(this,dt,p=>{const n=p.ai.tickCount??0;brain(p);if(p.id===id&&(p.ai.tickCount??0)>n)evidence.ticks.push(this.t)},after);
 };
 ObservationMemory.prototype.capture=function(observer,target,blockers,t,options){
  const out=capture.call(this,observer,target,blockers,t,options);
  if(observer.id===id){
   ownMemories.add(this);
   if(out.visible)evidence.captures.push({target:target.id,t,delay:this.reactionDelaySeconds});
  }
  return out;
 };
 ObservationMemory.prototype.advance=function(now){
  const before=ownMemories.has(this)?new Map(this.lastSeen):null;
  const result=advance.call(this,now);
  if(before)for(const [target,o] of this.lastSeen)if(before.get(target)!==o)
   evidence.deliveries.push({target,observedAt:o.observedAt,at:now,delay:now-o.observedAt});
  return result;
 };
 World.prototype.auditDecision=function(type,data){
  if(data.player_id===id&&['qb_launch','special_kick_aim'].includes(type))evidence.launch.push({type,t:this.t,...structuredClone(data)});
  return audit?.call(this,type,data);
 };
 let result;try{result=run(structuredClone(call));}finally{World.prototype.step=step;ObservationMemory.prototype.capture=capture;ObservationMemory.prototype.advance=advance;if(audit===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=audit;}
 return {...evidence,status:result.status,elapsed:result.result?.elapsed_seconds??null};
}
const failures=[];
for(const [family,slot,key,fixture='ordinary'] of [['pass','QB','AWR'],['run','RB','AWR'],['pass','RCB','PRC'],['pass','LT','AWR'],['pass','WR3','AWR'],['run','MLB','PRC'],['punt','R','AWR'],['punt','C0','AWR'],['punt','C0','AWR','visible-practice'],['pass','QB','THA'],['punt','K','KAC'],['field_goal','K','KAC']]){
 try{
 const special=['punt','field_goal'].includes(family),base=special?specialCall({kind:family,seed:42}):scrimmage(family);
 const id=special?slot:(base.offense.lineup[slot]??base.defense.lineup[slot]);
 const arms=[20,90].map(value=>{
  const call=structuredClone(base);call.player_profiles[id].ratings[key]=value;
  const r=execute(call,special?simulateAutonomousSpecialTeams:simulateAutonomousPlay,id,fixture==='visible-practice');
  assert.equal(r.ratings[key],value,'actual initialized rating');
  return {value,...r};
 });
 const [lo,hi]=arms;
 const intervals=a=>a.ticks.slice(1).map((t,i)=>t-a.ticks[i]).filter(x=>x>.05);
 const median=a=>a.length?a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)]:null;
 const evidence=arms.map(a=>({value:a.value,status:a.status,ticks:a.ticks.length,captures:a.captures.length,median_interval_s:median(intervals(a)),
  capture_delays:[...new Set(a.captures.map(c=>c.delay))],deliveries:a.deliveries.length,
  first_delivery:a.deliveries[0]??null,launch:a.launch}));
 console.log('ISOLATED_RATING '+JSON.stringify({family,slot,key,fixture,evidence}));
 if(key==='AWR'||key==='PRC'){
  // The unmodified peripheral coverage case need not see the ball.
  // Report this missing opportunity, not a sensor pass or an AI failure.
  if(slot==='C0'&&fixture==='ordinary'&&(!lo.captures.length||!hi.captures.length)){
   console.log('RATING_SENSOR_NOT_EXERCISED '+JSON.stringify({family,slot,key,fixture}));
  }else{
   assert.ok(lo.captures.length&&hi.captures.length,'no visible capture opportunity');
   assert.ok(Math.min(...hi.captures.map(c=>c.delay))<Math.min(...lo.captures.map(c=>c.delay)),'higher awareness must shorten a real sensor delay');
   if(fixture==='visible-practice'){
    const a=lo.deliveries.find(x=>x.target==='role-ball'),b=hi.deliveries.find(x=>x.target==='role-ball');
    assert.ok(a&&b,'visible practice must actually deliver ball observations');
    assert.equal(a.observedAt,b.observedAt,'matched initial capture');
    assert.ok(b.delay<a.delay,'actual higher-awareness delivery must be earlier');
   }
  }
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
 }catch(e){failures.push({family,slot,key,fixture,error:String(e)})}
}
console.log('ISOLATED_RATING_FAILURES '+JSON.stringify(failures));assert.deepEqual(failures,[]);
console.log('role decision controls, special teams, isolated rating differentiation passed');
