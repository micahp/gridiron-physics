// Reproduce the exact autonomous viewer default Power O, then compare
// one inside-zone control. Native physics snapshots, not replay animation.
import assert from 'node:assert/strict';
import {World,Player} from '../engine/world.js';
import {runViewerPlay} from '../web/autonomous-playbook.js';
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const failures=[];

// The body must point where the runner sprints. One cause may break that for
// a moment: another body hits him and changes his movement. Then he must turn
// back at the full body rate and be in line again in time. No frame is
// skipped. Each bad frame needs its hit, and each hit needs its recovery.
const TURN_RATE=9,HIT_MPS=1,BAD=Math.PI/3,IN_LINE=Math.PI/6;
function headingWatch(){
 let episode=null;const episodes=[],faults=[];
 return {episodes,faults,
  tick(p,t,dt,before,hitMps,sprinting){
   const way=Math.atan2(p.v.y,p.v.x),err=angle(p.h,way);
   if(hitMps>=HIT_MPS)episode={t,hit_mps:hitMps,before:before.err,peak:err,recovered:null};
   else if(episode){
    // Full turn toward his movement, or all the way if he is nearly there.
    const want=p.face??way,due=Math.min(TURN_RATE*dt,angle(before.h,want));
    const turned=angle(before.h,want)-angle(p.h,want);
    if(turned<due*.98-1e-9)faults.push(`t ${t.toFixed(3)} no turn back after a hit`);
   }
   if(sprinting&&err>BAD&&!episode)faults.push(`t ${t.toFixed(3)} body ${(err*57.3).toFixed(0)} degrees off without a hit`);
   if(episode){
    episode.peak=Math.max(episode.peak,err);
    if(err<IN_LINE){episode.recovered=t;if(episode.peak>BAD)episodes.push(episode);episode=null;}
    else if(t-episode.t>Math.PI/TURN_RATE+.05){faults.push(`t ${t.toFixed(3)} no recovery after the hit at ${episode.t.toFixed(3)}`);episode=null;}
   }
  }};
}
// Contact only: the velocity change inside the collision step, not his own cut.
const collide=World.prototype.collide;let watched=null,hitMps=0;
World.prototype.collide=function(...a){
 const v=watched&&{...watched.v},r=collide.apply(this,a);
 if(v)hitMps=Math.hypot(watched.v.x-v.x,watched.v.y-v.y);
 return r;
};

// The same rule on one physical collision, and on a runner who cannot turn.
function collision(jam){
 const W=new World();const make=(id,team,x,y,vx,vy)=>{const p=new Player({id,team,group:'RB',ratings:{},physics:{mass:100,radius:.4,vmax:9,f0:900,drive:900,alat:8,reach:.8}},team,id);Object.assign(p,{p:{x,y},v:{x:vx,y:vy},h:Math.atan2(vy,vx),dv:{x:vx,y:vy}});return W.add(p);};
 const runner=make('r','O',0,0,6,0),defender=make('d','D',1.6,.75,-7,-3),watch=headingWatch();
 for(let i=0;i<120;i++){
  const before={h:runner.h,err:angle(runner.h,Math.atan2(runner.v.y,runner.v.x))};
  watched=runner;hitMps=0;W.step(1/120,()=>{});if(jam)runner.h=before.h;
  if(runner.speed>1)watch.tick(runner,W.t,1/120,before,hitMps,runner.speed>3);
 }
 watched=null;return watch;
}
const struck=collision(false),jammed=collision(true);
assert.equal(struck.episodes.length,1,'the control collision must turn the runner off his line');
assert.deepEqual(struck.faults,[],'he recovers from the control collision');
assert.ok(jammed.faults.length>0,'a runner who never turns back must fail');
for(const concept of ['power_o','inside_zone']){
 const original=World.prototype.step, prior=World.prototype.auditDecision;
 const close=new Map(),audit=new Map(),rows=[],episodes=new Map();
 const watch=headingWatch();let before=null;
 let carrierTicks=0,worst=0; const abandoned=new Map();
 World.prototype.auditDecision=function(type,data){
  if(['front_fit','run_support_observation','run_pursuit_geometry'].includes(type))audit.set(data.player_id+':'+type,data);
  return prior?.call(this,type,data);
 };
 World.prototype.step=function(dt,brains,...rest){
  watched=this.ball.holder;hitMps=0;
  before=watched&&{id:watched.id,h:watched.h,err:angle(watched.h,Math.atan2(watched.v.y,watched.v.x))};
  const result=original.call(this,dt,brains,...rest);
  const p=this.ball.holder;
  if(!this.livePlayEnded&&p?.id==='O.RB'&&!p.down&&p.ai.runnerState==='open_field'){
   const err=angle(p.h,Math.atan2(p.v.y,p.v.x));
   if(p.speed>3){carrierTicks++;worst=Math.max(worst,err);}
   if(before?.id===p.id)watch.tick(p,this.t,dt,before,hitMps,p.speed>3);
   if(p.speed>3&&p.face!=null&&err>Math.PI/6&&hitMps<HIT_MPS)watch.faults.push(`t ${this.t.toFixed(3)} held facing while sprinting elsewhere`);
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
 let execution;try{execution=runViewerPlay({concept});}finally{watched=null;World.prototype.step=original;if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;}
 const {record,run}=execution;
 console.log('POWER_O_WITNESS '+JSON.stringify({concept,result:record.result,carrierTicks,headingHits:watch.episodes,headingFaults:watch.faults,abandoned:[...abandoned],worst,close:[...close.values()],episodes:[...episodes],rows,events:run.events.filter(e=>['handoff','runner_state','tackle_contact','broken_tackle','defensive_run_read','whistle'].includes(e.type))}));
 if(record.status!=='complete'||!record.diagnostics.reconciliation.ok)failures.push(concept+': unresolved result');
 if(watch.faults.length)failures.push(concept+': stale body facing during open-field sprint: '+watch.faults.slice(0,3).join('; '));
 if(abandoned.size)failures.push(concept+': recognized open-field runner abandoned for static gap after expired observation');
}
assert.deepEqual(failures,[],'default viewer run physical regression');
