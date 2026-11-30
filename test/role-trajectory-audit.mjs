// Actual viewer executor: four short plays; no yardage or tackle quotas.
// Diagnostic orbit flags are not calibrated acceptance thresholds.
import assert from 'node:assert/strict';
import {World} from '../engine/world.js';
import {runViewerPlay} from '../web/autonomous-playbook.js';
const panel=[
 {concept:'jet_sweep',side:'right',direction:1,shell:'man',seed:'1800'},
 {concept:'jet_sweep',side:'left',direction:1,shell:'man',seed:'1800'},
 {concept:'pitch',side:'right',direction:1,shell:'zone',seed:'1800'},
 {concept:'mesh',side:'right',direction:1,shell:'man',seed:'1800'},
];
const round=x=>Number.isFinite(x)?+x.toFixed(3):null;
const vec=p=>[round(p.x),round(p.y)];
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const norm=(p)=>Math.hypot(p.x,p.y);
for(const options of panel){
 const original=World.prototype.step,prior=World.prototype.auditDecision;
 const samples=new Map(),audit=new Map(),tracks=[],events=[];
 let lastSample=-Infinity, tick=0;
 World.prototype.auditDecision=function(type,data){
  if(data.player_id&&['run_pursuit_geometry','run_support_observation','front_fit','possession_pursuit','man_coverage_tracking','pass_rush_read','local_pursuit_action'].includes(type))
    audit.set(data.player_id+':'+type,{...structuredClone(data),type,t:this.t});
  return prior?.call(this,type,data);
 };
 World.prototype.step=function(dt,...args){
  const result=original.call(this,dt,...args);tick++;
  if(this.t<0||this.livePlayEnded)return result;
  const c=this.ball.holder;
  if(c&&!c.down&&!this.wraps.length&&c.id!=='O.QB'){
   for(const p of this.players.filter(p=>p.team!==c.team)){
    const rx=p.p.x-c.p.x,ry=p.p.y-c.p.y,d=Math.hypot(rx,ry);
    const closing=d>1e-9?-(rx*(p.v.x-c.v.x)+ry*(p.v.y-c.v.y))/d:0;
    const key=p.id+'>'+c.id;
    const estimate=p.ai.observedRunCarrier?.estimate;
    const row={t:this.t,d,angle:Math.atan2(ry,rx),closing,rx,ry,
      eligible:!p.down&&!p.engaged&&p.stumble<=0&&(p.ai.missUntil??0)<=this.t,
      recognized:!!p.ai.runRecognized,intent:p.ai.assignment??null,
      speed:p.speed,desired:norm(p.dv),age:estimate?this.t-estimate.observedAt:null,
      p:vec(p.p),v:vec(p.v),dv:vec(p.dv)};
    const list=samples.get(key)??[];list.push(row);samples.set(key,list);
   }
  }
  if(this.t-lastSample>=.25-1e-8){
   lastSample=this.t;
   tracks.push({t:round(this.t),holder:c?.id??null,ball:[round(this.ball.x),round(this.ball.y),round(this.ball.z)],
    players:Object.fromEntries(this.players.map(p=>[p.id,{p:vec(p.p),v:vec(p.v),dv:vec(p.dv),intent:p.ai.assignment??null,blocked:p.engaged?.id??null}]))});
  }
  return result;
 };
 let execution;try{execution=runViewerPlay(options);}finally{World.prototype.step=original;if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;}
 const {record,run}=execution;
 assert.equal(record.status,'complete',JSON.stringify(options));
 assert.equal(record.diagnostics.reconciliation.ok,true,JSON.stringify(options));
 const pursuit=[];
 for(const [pair,rows] of samples){
  const closest=rows.reduce((a,b)=>a.d<b.d?a:b);
  // contiguous free close-pursuit intervals; report candidate arcs, never force tackle.
  let best=null;
  for(let i=0;i<rows.length;i++){
   const a=rows[i];if(!a.eligible||a.d>5||!a.recognized&&!/pursu|tackle/i.test(a.intent??''))continue;
   let sweep=0,absSweep=0,min=a.d,positive=0;
   for(let j=i+1;j<rows.length;j++){
    const b=rows[j],prev=rows[j-1];
    if(!b.eligible||b.t-prev.t>.04||b.d>5||b.t-a.t>1.25||(!b.recognized&&!/pursu|tackle/i.test(b.intent??'')))break;
    const delta=angle(b.angle,prev.angle);sweep+=delta;absSweep+=Math.abs(delta);min=Math.min(min,b.d);positive+=Math.max(0,b.closing)*(b.t-prev.t);
    if(b.t-a.t>=.35&&Math.abs(sweep)>=(best?.sweep??0)*Math.PI/180)
     best={from:round(a.t),to:round(b.t),sweep:round(Math.abs(sweep)*180/Math.PI),signed:round(sweep*180/Math.PI),total:round(absSweep*180/Math.PI),start:round(a.d),end:round(b.d),min:round(min),closure:round(a.d-min),positiveClosure:round(positive),startIntent:a.intent,endIntent:b.intent};
   }
  }
  const compact=rows.filter((r,i)=>i===0||i===rows.length-1||Math.floor(r.t*4)!==Math.floor(rows[i-1].t*4)).map(r=>[round(r.t),round(r.d),round(r.angle*180/Math.PI),round(r.closing),r.eligible?1:0,r.intent]);
  pursuit.push({pair,closest:{t:round(closest.t),distance:round(closest.d)},arc:best,trace:compact});
 }
 const relevant=run.events.filter(e=>['handoff','throw','catch','interception','defensive_run_read','tackle_contact','broken_tackle','block_engage','block_release','whistle'].includes(e.type));
 console.log('ROLE_TRAJECTORY_RESULT '+JSON.stringify({options,kernel:record.diagnostics.scrimmage_kernel,result:record.result,tick,pursuit:pursuit.map(({trace,...rest})=>rest),events:relevant}));
 // Time-aligned paths for all roles; use relative vectors for pursuit, field paths for route/block/rush.
 console.log('ROLE_TRAJECTORY_TRACE '+JSON.stringify({options,pursuit:pursuit.map(({pair,trace})=>({pair,trace})),tracks}));
}
