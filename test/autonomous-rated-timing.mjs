import assert from 'node:assert/strict';
import {footballAwareness,ratedReactionDelay,ratedDecisionInterval,strategicDecisionDue} from '../engine/autonomous/retro-cadence.js';
import {ObservationMemory} from '../engine/autonomous/perception.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {simulateAutonomousSpecialTeams} from '../engine/autonomous/special-teams.js';
import {exampleAssignments,exampleRunAssignments} from '../engine/autonomous/example-assignments.js';
import {buildSampleCall} from './autonomous-fixtures.mjs';
import {specialCall} from './autonomous-special-fixtures.mjs';
import {World} from '../engine/world.js';
const low={id:'low',team:'O',R:{AWR:1,PRC:99},ai:{}},high={id:'high',team:'O',R:{AWR:99,PRC:1},ai:{}};
assert.equal(footballAwareness(low),1);assert.equal(footballAwareness(high),99);
assert.equal(footballAwareness(low,true),99);
assert.ok(ratedReactionDelay(99)<ratedReactionDelay(1));
assert.ok(ratedDecisionInterval(high)<ratedDecisionInterval(low));
for(let tick=0;tick<120;tick++)for(const p of [low,high])strategicDecisionDue(p,tick/120,ratedDecisionInterval(p),'same');
assert.ok(high.ai.tickCount>low.ai.tickCount);
function testCall(kind,rating){
  if(kind==='punt'||kind==='kickoff'||kind==='field_goal'){
    const input=specialCall({kind,seed:42,awr:rating});
    for(const p of Object.values(input.player_profiles))Object.assign(p.ratings,{AWR:rating,PRC:rating});
    return {input,run:simulateAutonomousSpecialTeams};
  }
  const input=buildSampleCall(kind==='run'?{family:'run'}:{family:'pass',concept:'assigned',snap_type:'shotgun',coverage:'cover_3'});
  input.assignments=kind==='run'?exampleRunAssignments('right'):exampleAssignments('slant_flat','zone');
  input.player_evaluation_mode='shared_snapshot';input.output_mode='result_only';
  if(kind==='detailed')input.behavior_mode='detailed';
  for(const p of Object.values(input.player_profiles))Object.assign(p.ratings,{AWR:rating,PRC:rating});
  return {input,run:simulateAutonomousPlay};
}
const originalStep=World.prototype.step, originalCapture=ObservationMemory.prototype.capture;
for(const kind of ['run','pass','detailed','punt','kickoff','field_goal']){
  const evidence=[];
  for(const rating of [20,90]){
    const {input,run}=testCall(kind,rating);
    const counts=new Map(),delays=[];
    World.prototype.step=function(dt,brain,after){return originalStep.call(this,dt,p=>{const n=p.ai.tickCount??0;brain(p);if((p.ai.tickCount??0)>n)counts.set(p.id,(counts.get(p.id)??0)+1)},after)};
    ObservationMemory.prototype.capture=function(observer,target,blockers,t,options){delays.push(this.reactionDelaySeconds);return originalCapture.call(this,observer,target,blockers,t,options)};
    let r;try{r=run(input)}finally{World.prototype.step=originalStep;ObservationMemory.prototype.capture=originalCapture}
    const c=r.diagnostics.cadence??Object.fromEntries(Object.entries(r.diagnostics.decision_counts??{}).map(([id,ticks])=>[id,{ticks}]));
    assert.equal(Object.keys(c).length,22,kind+' role coverage');
    for(const [id,d] of Object.entries(c))assert.equal(d.ticks,counts.get(id)??0,kind+' actual decision count '+id);
    const elapsed=r.result?.elapsed_seconds??r.diagnostics?.failure_state?.elapsed_seconds;
    const sum=[...counts.values()].reduce((a,b)=>a+b,0);
    assert.ok(Number.isFinite(elapsed)&&elapsed>0&&delays.length>0,kind+' actual execution evidence');
    evidence.push({rating,status:r.status,elapsed,ticks:sum,rate:sum/elapsed,delayMin:Math.min(...delays),delayMax:Math.max(...delays)});
  }
  console.log('RATED_TIMING '+JSON.stringify({kind,evidence}));
  assert.ok(evidence[1].rate>evidence[0].rate,kind+' higher rating increases actual decisions per second');
  assert.ok(evidence[1].delayMin<evidence[0].delayMin,kind+' higher rating decreases observed reaction delay');
}
console.log('rating-dependent strategic timing executed across assigned scrimmage and all kick kinds');
