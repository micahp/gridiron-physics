import assert from 'node:assert/strict';
import {periodicDue,localDecisionDue,elapsedSince} from '../engine/autonomous/cognition-clock.js';
import {RoleMemory,turnHeadingToward} from '../engine/autonomous/perception.js';
import {ratedDecisionInterval} from '../engine/autonomous/retro-cadence.js';
import {World} from '../engine/world.js';
import {simulateAutonomousPlay,simulateFrozenUnifiedScrimmage} from '../engine/autonomous/simulator.js';
import {build} from '../scripts/verify-local-possession.mjs';

function independentFixture(rating,hz){
 const observer={id:'observer',team:'O',p:{x:0,y:0},v:{x:0,y:0},h:0,r:.2,R:{AWR:rating},ai:{}};
 const target={id:'target',team:'D',p:{x:4,y:0},v:{x:0,y:0},r:.2};
 const world={t:0,players:[observer,target],ball:{x:4,y:0,z:1,vx:0,vy:0,vz:0}};
 const memory=new RoleMemory(world,{independentClock:true,sampleSeconds:.1});
 memory.subscribe(observer,target,'test',{delay:.15});
 const gaze={},captures=[],deliveries=[],decisions=[];let heading=0,lastCapture=0,lastDelivery=0;
 for(let i=0;i<=hz;i++){
  world.t=i/hz;
  heading=turnHeadingToward(heading,1,0.5*elapsedSince(gaze,world.t));
  memory.advanceClock();
  const m=memory.observers.get(observer.id).get('test').memory;
  if(m.counts.captured!==lastCapture){captures.push(world.t);lastCapture=m.counts.captured}
  if(m.counts.delivered!==lastDelivery){deliveries.push(world.t);lastDelivery=m.counts.delivered}
  // Keep task subscribed independent of evaluation; reads are pure with
  // respect to capture and delivery.
  memory.subscribe(observer,target,'test',{delay:.15});
  if(localDecisionDue(observer,world.t,ratedDecisionInterval(observer,false))){
   const old={...m.counts},estimate=memory.read(observer,target,'test',{delay:.15});
   assert.equal(m.counts.captured,old.captured);assert.equal(m.counts.delivered,old.delivered);
   if(estimate)assert.ok(estimate.observedAt+.15<=world.t+1e-9);
   decisions.push(world.t);
  }
 }
 return {captures,deliveries,decisions,heading};
}
for(const hz of [60,120,240]){
 const slow=independentFixture(40,hz),fast=independentFixture(95,hz);
 assert.deepEqual(slow.captures,fast.captures);
 assert.deepEqual(slow.deliveries,fast.deliveries);
 assert.ok(fast.decisions.length>slow.decisions.length);
 assert.ok(Math.abs(slow.heading-.5)<1e-9&&Math.abs(fast.heading-.5)<1e-9);
 assert.ok(slow.deliveries.some(t=>!slow.decisions.includes(t)),'delivery occurs between decisions');
 for(const [i,t] of slow.captures.entries())assert.ok(Math.abs(t-i*.1)<=1/hz+1e-9,'no cumulative clock drift');
}
const missed={};assert.equal(periodicDue(missed,0,.1),true);assert.equal(periodicDue(missed,.37,.1),true);assert.ok(Math.abs(missed.next-.4)<1e-9);
assert.equal(periodicDue(missed,.37,.1),false,'no fictitious catch-up sample');
const w={t:0,players:[],ball:{x:2,y:0,z:1,vx:0,vy:0,vz:0}},o={id:'o',team:'O',R:{AWR:70},p:{x:0,y:0},h:0,r:.2};
w.players=[o];const m=new RoleMemory(w,{independentClock:true});
assert.equal(m.ball(o,'b',{delay:.1}),null);
m.advanceClock();w.ball.x=8;w.t=.1;m.advanceClock();
assert.equal(m.ball(o,'b',{delay:.1}).position.x,2,'delivered historical snapshot, not live ball');
w.t=.2;m.advanceClock();assert.equal(m.ball(o,'b',{delay:.1}).position.x,8);

const prior=World.prototype.auditDecision,step=World.prototype.step;
try{
 for(const rating of [40,95]){
  const c=build('slant_flat','zone',1,'right',11000);c.player_profiles[c.offense.lineup.QB].ratings.AWR=rating;
  const plain=simulateAutonomousPlay(structuredClone(c));const samples=[],reads=[],decisions=[];
  World.prototype.auditDecision=function(type,d){if(type==='qb_sensor_sample')samples.push({...d,t:this.t});if(type==='qb_options')reads.push(this.t)};
  World.prototype.step=function(dt,brain,after){return step.call(this,dt,p=>{const n=p.ai.tickCount??0;brain(p);if(p.id===c.offense.lineup.QB&&(p.ai.tickCount??0)>n)decisions.push(this.t)},after)};
  const record=simulateAutonomousPlay(structuredClone(c));
  assert.equal(record.status,'complete');assert.ok(record.diagnostics.reconciliation.ok);
  assert.deepEqual(record.events,plain.events);assert.deepEqual(record.result,plain.result);
  assert.ok(samples.length>2&&reads.length&&decisions.length);
  assert.ok(samples.some(s=>!decisions.includes(s.t)),'live QB sensor samples independently of tactical decision');
  for(let i=1;i<samples.length;i++){
   const a=samples[i-1],b=samples[i],d=Math.atan2(Math.sin(b.gaze-a.gaze),Math.cos(b.gaze-a.gaze));
   assert.ok(Math.abs(d)<=5.5*(b.t-a.t)+1e-7,'actual simulated gaze speed bound');
  }
  console.log('COGNITION_SMOKE '+JSON.stringify({rating,samples:samples.length,decisions:decisions.length,reads:reads.length,events:record.events.length}));
  World.prototype.step=step;if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;
 }
}finally{World.prototype.step=step;if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;}
console.log('independent capture, delivery, tactical clocks and live gaze bound passed');
