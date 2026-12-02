// Focused outcome-neutral witness from the owner screenshots, 2026-12-02.
// Run: node test/curls-contact-replay-regression.mjs
import {readFileSync} from 'node:fs';
import {runViewerPlay} from '../web/autonomous-playbook.js';
import {World,POSE} from '../engine/world.js';
import {flyStep} from '../engine/ball.js';
import {YD} from '../engine/constants.js';
import {sampleReplayPose} from '../web/replay-pose.js';
const failures=[];
const check=(id,pass,evidence)=>{console.log('CURLS_CHECK '+JSON.stringify({id,pass,evidence}));if(pass===false)failures.push(id);};
const base={concept:'curls',personnel:'11',front:'base_34_odd',shell:'zone',side:'right',direction:1,seed:'300025',ol:76,dl:75,rb:78,tha:75};
const ball=b=>({x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,k:b.k,state:b.state,holder:b.holder?.id??null});
const player=p=>({id:p.id,role:p.roleKey,x:p.p.x,y:p.p.y,r:p.r,pose:p.pose,recognized:p.team==='O'?p.ai.receiverBallRecognized:p.ai.ballContestRecognized,engaged:p.engaged?.id??null,down:p.down});
const delta=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const dv=(a,b)=>Math.hypot(a.vx-b.vx,a.vy-b.vy,a.vz-b.vz);
function trace(options){
 const step=World.prototype.step,event=World.prototype.event,audit=World.prototype.auditDecision;
 const contacts=[],reads=[],ballistic=[],between=[],acquisitions=[],retractions=[],engagements=new Map();
 let maxOverlap={depth:0},airSteps=0,prev=null,prevEvent=0,ticks=0;
 World.prototype.auditDecision=function(type,data){
   if(['qb_launch','coverage_ball_read','catch_candidates','receiver_contact_rejected','coverage_contact_rejected','contest_draw'].includes(type))
     reads.push({type,t:this.t,...structuredClone(data)});
 };
 World.prototype.event=function(type,data={}){
   if(['throw','catch_contest','pass_body_tip','pass_deflected','catch','interception','incomplete','whistle'].includes(type)){
     const id=data.player_id??data.by??data.target_id;
     contacts.push({type,t:this.t,data:structuredClone(data),ball:ball(this.ball),actor:this.players.find(p=>p.id===id)?player(this.players.find(p=>p.id===id)):null});
   }
   return event.call(this,type,data);
 };
 World.prototype.step=function(dt,brains,after){
   const before=ball(this.ball),n=this.events.length,t=this.t;
   if(prev?.state==='air'&&before.state==='held'){
     acquisitions.push({t,holder:before.holder,position_jump_m:delta(prev,before),before:prev,after:before,events:this.events.slice(prevEvent,n).map(e=>e.type)});
   }
   if(prev?.state==='air'&&before.state==='air'&&(delta(prev,before)>1e-7||dv(prev,before)>1e-7)){
     const events=this.events.slice(prevEvent,n).map(e=>e.type);
     between.push({t,position_jump_m:delta(prev,before),velocity_jump_mps:dv(prev,before),events});
   }
   const oldAcq=this.ball.catchAcquisition?structuredClone(this.ball.catchAcquisition):null;
   const out=step.call(this,dt,brains,after);
   if(oldAcq&&this.ball.state==='held'&&this.ball.holder?.id===oldAcq.holder_id){
     const oldDistance=Math.hypot(...Object.values(oldAcq.offset));
     const newDistance=this.ball.catchAcquisition?Math.hypot(...Object.values(this.ball.catchAcquisition.offset)):0;
     retractions.push({t,oldDistance,newDistance,dt,position_step_m:delta(before,ball(this.ball))});
   }
   const now=ball(this.ball),events=this.events.slice(n).map(e=>e.type);
   if(before.state==='air'&&now.state==='air'&&!this.livePlayEnded&&!events.some(e=>['throw','pass_deflected','pass_body_tip','catch','interception'].includes(e))){
     const expected={...before};flyStep(expected,dt,before.k);airSteps++;
     if(delta(expected,now)>1e-7||dv(expected,now)>1e-7)ballistic.push({t,position_error_m:delta(expected,now),velocity_error_mps:dv(expected,now),events});
   }
   for(let i=0;i<this.players.length;i++){
     const a=this.players[i];if(a.down)continue;
     for(let j=i+1;j<this.players.length;j++){const b=this.players[j];if(b.down)continue;
       const depth=a.r+b.r-Math.hypot(a.p.x-b.p.x,a.p.y-b.p.y);
       if(depth>maxOverlap.depth)maxOverlap={depth,t:this.t,a:a.id,b:b.id};
     }
   }
   for(const e of this.engagements){const key=e.a.id+':'+e.b.id;const duration=this.t-e.t0;if(duration>(engagements.get(key)?.duration??0))engagements.set(key,{key,duration,t:this.t});}
   prev=now;prevEvent=this.events.length;ticks++;return out;
 };
 try{
   const result=runViewerPlay(options);
   return {...result,contacts,reads,ballistic,between,acquisitions,retractions,maxOverlap,airSteps,ticks,engagements:[...engagements.values()].sort((a,b)=>b.duration-a.duration)};
 }finally{World.prototype.step=step;World.prototype.event=event;if(audit===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=audit;}
}
for(const [name,options] of [['witness',base],['deflection-witness',{...base,tha:85}],['unified-control',{...base,concept:'slant_flat',front:'nickel_over'}]]){
 const x=trace(options),{record,run}=x,plain=runViewerPlay(options).record;
 const tag=s=>name+':'+s;
 check(tag('engine-dispatch'),record.diagnostics.scrimmage_kernel===(name==='unified-control'?'unified-local-possession-v1':'split-compatibility'),{kernel:record.diagnostics.scrimmage_kernel,reason:record.diagnostics.scrimmage_admission_reason});
 check(tag('observer-parity'),JSON.stringify(record.result)===JSON.stringify(plain.result)&&JSON.stringify(record.events)===JSON.stringify(plain.events),{status:record.status,result:record.result,ticks:x.ticks});
 check(tag('reconciliation'),record.status==='complete'&&record.diagnostics.reconciliation.ok,{status:record.status,failure:record.failure,problems:record.diagnostics.reconciliation.problems});
 check(tag('free-flight'),x.airSteps?x.ballistic.length===0:null,{airSteps:x.airSteps,errors:x.ballistic.slice(0,5)});
 const unexplained=x.between.filter(b=>!b.events.some(e=>['pass_deflected','pass_body_tip','throw','catch','interception','incomplete','whistle'].includes(e)));
 check(tag('between-tick-ball-changes'),x.airSteps?unexplained.length===0:null,{changes:x.between,unexplained});
 check(tag('standing-disc-penetration'),x.maxOverlap.depth<=.05,x.maxOverlap);
 // Presentation continuity budget (authored diagnostic, not measured biomechanics).
 // One native-tick transition must not relocate the ball by more than 0.30 m.
 // A coherent continuous acquisition path may replace the existing atomic anchor.
 check(tag('catch-transfer-continuity'),x.acquisitions.length?x.acquisitions.every(a=>a.position_jump_m<=.30):null,{budget_m:.30,acquisitions:x.acquisitions});
 check(tag('bounded-acquisition-motion'),x.retractions.length?x.retractions.every(a=>a.newDistance<=a.oldDistance+1e-8&&a.oldDistance-a.newDistance<=6*a.dt+1e-8&&a.position_step_m<=.30)&&x.retractions.at(-1).newDistance<1e-8:null,{ticks:x.retractions.length,first:x.retractions[0],last:x.retractions.at(-1),maxStep:Math.max(0,...x.retractions.map(a=>a.position_step_m))});
 const deflections=x.contacts.filter(e=>e.type==='pass_deflected');
 if(name==='deflection-witness')check(tag('deflection-coverage'),deflections.length?true:null,{count:deflections.length,reason:deflections.length?null:'fixture must be replaced if action no longer exercised; no outcome quota'});
 for(const e of deflections){
   const body=x.contacts.some(c=>c.type==='pass_body_tip'&&c.data.player_id===e.data.by&&Math.abs(c.t-e.t)<1e-8);
   const actor=e.actor,planar=actor?Math.hypot(actor.x-e.ball.x,actor.y-e.ball.y):null;
   const contest=x.contacts.find(c=>c.type==='catch_contest'&&c.data.player_id===e.data.by&&Math.abs(c.t-e.t)<1e-8);
   // Source contract: body tips can be accidental; deliberate attempts require an observed ball and a visible action.
   const i=run.roster.findIndex(p=>p.id===e.data.by);
   const k=Math.max(0,Math.min(run.frames.length-1,Math.round((e.t-run.t0)*run.hz)));
   const frames=run.frames.slice(Math.max(0,k-2),k+3).map((f,j)=>({pose:f[i*6+4],t:run.t0+(Math.max(0,k-2)+j)/run.hz}));
   const pose=i>=0?sampleReplayPose(run,i,e.t):null;
   if(i>=0){
     sampleReplayPose(run,i,e.t+.12);sampleReplayPose(run,i,e.t-.10);
     const without={...run,events:run.events.filter(x=>x.type!=='pass_deflected')};
     const accidental={...run,events:run.events.map(x=>x.type==='pass_deflected'?{...x,contact_kind:'body_tip'}:x)};
     const normal=sampleReplayPose(without,i,e.t),tip=sampleReplayPose(accidental,i,e.t);
     if(e.data.contact_kind==='contest'){
       check(tag('contact-action-from-event-'+e.t),JSON.stringify(pose)!==JSON.stringify(normal),{normal:normal.armF,action:pose.armF});
       check(tag('body-tip-no-authored-swat-'+e.t),JSON.stringify(tip)===JSON.stringify(normal),{normal:normal.armF,tip:tip.armF});
       check(tag('contact-action-local-window-'+e.t),[-.10,.20].every(dt=>JSON.stringify(sampleReplayPose(run,i,e.t+dt))===JSON.stringify(sampleReplayPose(without,i,e.t+dt))),{before_s:.10,after_s:.20});
     }
   }
   check(tag('deflection-seek-parity-'+e.t),i>=0&&JSON.stringify(pose)===JSON.stringify(sampleReplayPose(run,i,e.t)),{time:e.t});
   check(tag('deflection-reach-'+e.t),!!actor&&(body?planar<=actor.r+.11+.05:planar<=1.15*YD+actor.r+1e-6&&e.ball.z>=.35&&e.ball.z<=2.75),{event:e,body,planar,contest:!!contest});
   check(tag('deflection-action-'+e.t),body?null:!!actor&&actor.recognized===true&&(frames.some(f=>f.pose===POSE.CATCH)||Math.max(...(pose?.armF??[0,0]).map(Math.abs))>=1),{event:e,body,planar,frames,armPose:pose?.armF});
 }
 if(!deflections.length)check(tag('deflection-action'),null,{reason:'no deflection exercised'});
 const launch=x.contacts.find(e=>e.type==='throw'),target=launch?.data.target_id;
 const candidates=x.reads.filter(r=>r.type==='catch_candidates'&&r.candidates?.some(p=>p.id===target));
 const rejects=x.reads.filter(r=>r.type==='receiver_contact_rejected'&&r.player_id===target);
 const defenderReads=x.reads.filter(r=>r.type==='coverage_ball_read'&&r.recognized&&r.eligible);
 check(tag('receiver-opportunity'),null,{target,eligibleTicks:candidates.length,rejectedTicks:rejects.length,firstEligible:candidates[0],firstRejected:rejects[0]});
 check(tag('defender-recognition'),defenderReads.length?defenderReads.every(r=>!!r.estimate&&r.t+1e-8>=r.cue_at_s+r.recognition_delay_s):null,{recognizedEligible: defenderReads.length,first:defenderReads[0]});
 console.log('CURLS_TRACE '+JSON.stringify({name,options,ticks:x.ticks,contacts:x.contacts,engagements:x.engagements.slice(0,8),launch:x.reads.find(r=>r.type==='qb_launch'),targetCandidates:candidates.length,targetRejected:rejects.length}));
}
// Source-driven replay controller exercise: actual draw + scrub callback, with
// only renderer/DOM seams stubbed. No browser or visual acceptance claim.
const source=readFileSync(new URL('../web/autonomous.js',import.meta.url),'utf8');
const draw=source.slice(source.indexOf('function draw(dt)'),source.indexOf('function animate(now)'));
const scrub=source.slice(source.indexOf("el.scrub.addEventListener('input'"),source.indexOf("el.focus.addEventListener"));
const exercise=new Function('simulation','state','el','renderer','playEndTime','showResult','showPendingResult','renderDecisionPanel','updateOverlay',draw+'\n'+scrub+'\nreturn draw;');
let handler,shown='pending';
const state={t:2,playing:false,resultShown:false};
const el={scrub:{value:'1000',addEventListener(_type,fn){handler=fn;}},clock:{},toggle:{}};
const renderer={draw(){},updateCamera(){},render(){}};
const drawReplay=exercise({t0:0,hz:30,frames:Array(61),viewer_setup:{direction:1}},state,el,renderer,()=>2,()=>{state.resultShown=true;shown='final';},()=>{state.resultShown=false;shown='pending';},()=>{},()=>{});
drawReplay(0);const terminalShown=shown==='final';el.scrub.value='500';handler();
check('replay-rewind-result',terminalShown&&state.t===1&&shown==='pending',{terminalShown,time:state.t,shown,resultShown:state.resultShown});
el.scrub.value='1000';handler();
check('replay-forward-result',shown==='final'&&state.t===2,{time:state.t,shown});
console.log('CURLS_SUMMARY '+JSON.stringify({failures}));
if(failures.length)throw Error('Known defects: '+failures.join(', '));
