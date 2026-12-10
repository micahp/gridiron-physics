// Reproduce the exact autonomous viewer default Power O, then compare
// one inside-zone control. Native physics snapshots, not replay animation.
import assert from 'node:assert/strict';
import {World} from '../engine/world.js';
import {runViewerPlay} from '../web/autonomous-playbook.js';
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const failures=[];
for(const concept of ['power_o','inside_zone']){
 const original=World.prototype.step, prior=World.prototype.auditDecision;
 const close=new Map(),audit=new Map(),rows=[],episodes=new Map();
 let mismatchTicks=0,carrierTicks=0,worst=0,staleFacingTicks=0; const abandoned=new Map();
 World.prototype.auditDecision=function(type,data){
  if(['front_fit','run_support_observation','run_pursuit_geometry'].includes(type))audit.set(data.player_id+':'+type,data);
  return prior?.call(this,type,data);
 };
 World.prototype.step=function(dt,brains,...rest){
  const result=original.call(this,dt,brains,...rest);
  const p=this.ball.holder;
  if(!this.livePlayEnded&&p?.id==='O.RB'&&!p.down&&p.ai.runnerState==='open_field'){
   const err=angle(p.h,Math.atan2(p.v.y,p.v.x));
   if(p.speed>3){carrierTicks++;worst=Math.max(worst,err);if(err>Math.PI/3)mismatchTicks++;if(p.face!=null&&err>Math.PI/6)staleFacingTicks++;}
   const defenders=this.players.filter(q=>q.team==='D').map(q=>{
    const prior=q.ai.observedRunCarrier?.estimate;
    if(!q.engaged&&!q.down&&q.ai.runRecognized&&prior&&prior.position.x>38*0.9144&&prior.velocity.x>1&&this.t-prior.observedAt>1.6&&q.ai.assignment?.startsWith('fit '))abandoned.set(q.id,(abandoned.get(q.id)??0)+1);
    const d=Math.hypot(q.p.x-p.p.x,q.p.y-p.p.y),last=audit.get(q.id+':front_fit')??audit.get(q.id+':run_support_observation');
    return {id:q.id,d,engaged:q.engaged?.id??null,missUntil:q.ai.missUntil??0,recognized:!!q.ai.runRecognized,assignment:q.ai.assignment,decision:q.ai.decision,position:{...q.p},velocity:{...q.v},desired:{...q.dv},heading:q.h,gaze:q.ai.runGaze,age:last?.observation_age_s??last?.estimate?.ageSeconds??null};
   }).sort((a,b)=>a.d-b.d);
   for(const q of defenders){
    if(q.d<(close.get(q.id)?.d??Infinity))close.set(q.id,{t:this.t,...q});
    if(q.d<3&&!q.engaged&&q.recognized&&q.missUntil<=this.t&&q.assignment?.startsWith('fit ')&&q.age===null){
     const e=episodes.get(q.id)??{ticks:0,first:this.t};e.ticks++;e.last=this.t;episodes.set(q.id,e);
    }
   }
   if(Math.round(this.t/dt)%60===0)rows.push({t:this.t,carrier:{p:{...p.p},v:{...p.v},h:p.h,face:p.face,err},nearest:defenders.slice(0,2)});
  }
  return result;
 };
 let execution;try{execution=runViewerPlay({concept});}finally{World.prototype.step=original;if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;}
 const {record,run}=execution;
 console.log('POWER_O_WITNESS '+JSON.stringify({concept,result:record.result,carrierTicks,mismatchTicks,staleFacingTicks,abandoned:[...abandoned],worst,close:[...close.values()],episodes:[...episodes],rows,events:run.events.filter(e=>['handoff','runner_state','tackle_contact','broken_tackle','defensive_run_read','whistle'].includes(e.type))}));
 if(record.status!=='complete'||!record.diagnostics.reconciliation.ok)failures.push(concept+': unresolved result');
 if(mismatchTicks>0||staleFacingTicks>0)failures.push(concept+': stale body facing during open-field sprint');
 if(abandoned.size)failures.push(concept+': recognized open-field runner abandoned for static gap after expired observation');
}
assert.deepEqual(failures,[],'default viewer run physical regression');
