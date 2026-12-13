import assert from 'node:assert/strict';
import { tracePlay } from '../scripts/liquid-state-native-trace.mjs';
import { gradeRoleResponsibilities } from './role-responsibility-checks.mjs';
import { gradeRoleDecisionTick, summarizeDecisionQuality, gradeQbChoice, gradeApproach } from './role-decision-quality.mjs';
import { exampleAssignments } from '../engine/autonomous/example-assignments.js';
import { validateAssignments } from '../engine/autonomous/assignments.js';
import { simulatePassPlay } from '../engine/autonomous/passing.js';
import { World } from '../engine/world.js';
import { ObservationMemory } from '../engine/autonomous/perception.js';
import { YD, FIELD_W_YD } from '../engine/constants.js';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { buildSampleCall } from './autonomous-fixtures.mjs';

// The called progression is a preference, not a promise to target its first
// receiver. Grade actual information and release intent; outcomes stay outside.
for(const order of [['WR2','WR3','WR1','RB'],['WR3','WR2','WR1','RB']]){
 const call=buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun',coverage:'cover_1'});
 call.seed='1';call.assignments=exampleAssignments('slant_flat','man');
 call.assignments.offense.QB.read_order=order;call.output_mode='result_only';
 const reasons=[],decisionQuality=new Map();
 const plain=simulateAutonomousPlay(structuredClone(call));
 const traced=tracePlay(structuredClone(call),simulateAutonomousPlay,{retainTicks:false,compactMemory:true,onTick(t){reasons.push(...t.reasons);gradeRoleDecisionTick(call,t,decisionQuality);}});
 assert.deepEqual(traced.record.events,plain.events,'observer changes events');
 assert.deepEqual(traced.record.result,plain.result,'observer changes result');
 assert.equal(plain.diagnostics.reconciliation.ok,true);
 const observed=[...reasons,...traced.outside_tick_reasons].sort((a,b)=>a.t_s-b.t_s);
 const grade=gradeRoleResponsibilities(call,observed,plain.events,{orderedReadPolicy:true});
 const qb=grade.roles.find(r=>r.slot==='QB'&&r.team==='offense');
 assert.ok(qb.checks.receiver_observation.samples>0,'QB perception not exercised');
 assert.ok(qb.checks.read_window.samples>0,'no observed read windows in controlled fixture');
 assert.deepEqual(grade.findings,[]);
 // Negative control: an actual launch with a forged unobserved target must fail
 // the evaluator, regardless of the play's eventual outcome.
 const launch=observed.find(r=>r.type==='qb_launch');
 if(launch){
  const altered=observed.map(r=>r===launch?{...r,target_id:'unobserved-player'}:r);
  assert.ok(gradeRoleResponsibilities(call,altered,plain.events,{orderedReadPolicy:true}).findings.some(f=>f.name==='throw_intent'));
 }
 // A downstream outcome edit cannot change any role responsibility grade.
 const noOutcomes=plain.events.filter(e=>!['catch','interception','incomplete','pass_deflected','touchdown','sack','fumble','fumble_recovery','whistle'].includes(e.type));
 assert.deepEqual(gradeRoleResponsibilities(call,observed,noOutcomes,{orderedReadPolicy:true}),grade);
 console.log('QB_INDEPENDENT_DECISIONS '+JSON.stringify({order,roles:summarizeDecisionQuality(call,decisionQuality)}));
 console.log('QB_ROLE_RESPONSIBILITIES '+JSON.stringify({order,qb}));
}
// Independent authored positive/negative grading controls. Two reasonable
// targets are accepted. Outcome inversion must leave the grade unchanged.
{
 const o=(id,x,y)=>({id,estimate:{position:{x,y},velocity:{x:0,y:0},observedAt:1,uncertaintyMeters:.1,down:false}});
 const base={time:1.2,position:{x:0,y:0},direction:1,receivers:[o('covered',12,0),o('clear',10,6),o('other',10,-6)],defenders:[o('d1',12,.2),o('d2',6,.1)]};
 assert.equal(gradeQbChoice({...base,chosen:'covered'}).status,'questionable');
 assert.equal(gradeQbChoice({...base,chosen:'clear'}).status,'reasonable');
 assert.equal(gradeQbChoice({...base,chosen:'other'}).status,'reasonable');
 assert.equal(gradeQbChoice({...base,chosen:'covered',defenders:[]}).status,'not_assessable');
 assert.deepEqual(gradeQbChoice({...base,chosen:'clear',result:{event:'interception'}}),gradeQbChoice({...base,chosen:'clear'}));
 assert.deepEqual(gradeQbChoice({...base,chosen:'covered',result:{event:'touchdown'}}),gradeQbChoice({...base,chosen:'covered'}));
 assert.equal(gradeApproach({x:0,y:0},{x:1,y:0},{x:3,y:0},'pursuit').status,'reasonable');
 assert.equal(gradeApproach({x:0,y:0},{x:-1,y:0},{x:3,y:0},'pursuit').status,'questionable');
}
// Controlled native decision opportunity: one variable, the location of a
// stationary coverage defender. Fix non-QB movements until first release,
// not the QB's sensor, decision, throwing policy, accuracy or outcome.
// Deliberately synthetic practice situation, NOT a legal formation test.
for(const covered of ['WR2','WR3']){
 const call=buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun',coverage:'cover_1'});
 call.seed='1';call.assignments=exampleAssignments('slant_flat','man');
 call.output_mode='result_only';
 const grades=new Map(),step=World.prototype.step;
 let started=false,release=false;
 const frozen=new Map();
 World.prototype.step=function(dt,brain,afterBrains){
  if(!started){
   const los=call.situation.yardline_100,center=call.situation.ball_lateral_yards;
   for(const p of this.players){
    if(p.roleKey==='O.QB')continue;
    const key=p.roleKey;
    if(key==='O.WR2'||key==='O.WR3'){
     frozen.set(p.id,{x:(los+5)*YD,y:(center+(key==='O.WR2'?-6:6))*YD});
    }else if(key==='D.NB'){
     // Offset in lateral direction, not directly behind receiver's body.
     frozen.set(p.id,{x:(los+5)*YD,y:(center+(covered==='WR2'?-6:6)+(covered==='WR2'?-1:1))*YD});
    }else p.down=true;
   }
   started=true;
  }
  if(release)return step.call(this,dt,brain,afterBrains);
  for(const p of this.players)if(frozen.has(p.id)){
   p.p={...frozen.get(p.id)};p.v={x:0,y:0};p.dv={x:0,y:0};
  }
  const result=step.call(this,dt,p=>{
   // Keep actual receiver/defender bodies and sensor occlusion; stationary
   // practice targets do not execute their own competitive policies here.
   if(!frozen.has(p.id))brain(p);
   else p.dv={x:0,y:0};
  },afterBrains);
  release=this.events.some(e=>e.type==='throw'||e.type==='throw_away');
  return result;
 };
 let traced;
 try{
  // The native tracer normally checks that all 22 callbacks ran; the
  // controlled stationary agents intentionally have no decisions. Keep the
  // trace for QB only and leave regular all-22 integration gates untouched.
  traced=tracePlay(structuredClone(call),simulateAutonomousPlay,{retainTicks:false,compactMemory:true,
    onTick(row){gradeRoleDecisionTick(call,row,grades);}});
 }finally{World.prototype.step=step;}
 assert.ok(started,'controlled practice fixture did not execute');
 const q=summarizeDecisionQuality(call,grades).find(x=>x.slot==='QB');
 console.log('QB_CONTROLLED_COVERAGE '+JSON.stringify({covered,q,actions:traced.record.events.filter(e=>['throw','throw_away','qb_read','quarterback_state'].includes(e.type))}));
 assert.ok(Object.keys(q.checks).length,'no native QB decision in controlled practice fixture');
 // No catch, release or named receiver quota. Any unassessable result
 // remains explicit. If a questionable read is observed it is reported,
 // not masked by adjusting a receiver or seed.
}
const invalid = exampleAssignments('slant_flat', 'man');
invalid.offense.QB.read_order = ['WR2', 'WR2'];
assert.throws(() => validateAssignments(invalid, { executable: true }), /read order/);
for (const mode of ['legacy_sequential', 'shared_snapshot']) {
  const step = World.prototype.step;
  let injected = false;
  World.prototype.step = function (dt, brains, afterBrains) {
    if (!injected && this.t >= 0.25) {
      const qb = this.players.find((p) => p.roleKey === 'O.QB');
      for (const defender of this.players.filter((p) => p.team === 'D')) {
        defender.p.x = qb.p.x + 20;
      }
      qb.ai.escape = { x: -1, y: 0 };
      qb.ai.quarterbackState = 'escape';
      injected = true;
    }
    return step.call(this, dt, brains, afterBrains);
  };
  try {
    const assignments = exampleAssignments('slant_flat', 'zone');
    const result = simulatePassPlay({ seed: 'escape-clear', concept: 'assigned', assignments,
      front: 'nickel_over', coverage: 'cover_3', direction: 'right', resultOnly: true,
      playerEvaluationMode: mode });
    assert.ok(injected && result.events.some((event) => event.type === 'quarterback_state'
      && event.state === 'read' && event.reason === 'pressure_cleared'), `${mode}: escape returns to reading`);
  } finally { World.prototype.step = step; }
}
// Separate an unavailable receiver from a receiver who just became unavailable.
// These are actual ObservationMemory semantics, not a policy mock or a
// requirement to read an opponent's hidden live state.
{
 const observer={id:'qb',p:{x:0,y:0},v:{x:0,y:0},h:0};
 const receiver={id:'wr',p:{x:10,y:0},v:{x:0,y:0},down:false};
 const memory=new ObservationMemory({reactionDelaySeconds:.2});
 assert.equal(memory.capture(observer,receiver,[],0).visible,true);
 memory.advance(.2);
 assert.equal(memory.estimate(receiver.id,.2).down,false);
 receiver.down=true;
 assert.equal(memory.capture(observer,receiver,[],.3).visible,true);
 memory.advance(.49);
 assert.equal(memory.estimate(receiver.id,.49).down,false,'do not grant instantaneous injury/down-state knowledge');
 memory.advance(.5);
 assert.equal(memory.estimate(receiver.id,.5).down,true,'delivered down observation invalidates the prior read');
}
 // Controlled no-receiver-available capability test for the ordinary timed
 // policy. Start before any possible QB receiver capture; changing the world
 // after the snap can legitimately leave an older delivered observation.
for (const initialLateral of [0, 6]) {
  const step = World.prototype.step;
  const event = World.prototype.event;
  const priorAudit=World.prototype.auditDecision;
  const options=[],observations=[];
  let initialized=false,disabledIds=[];
  World.prototype.auditDecision=function(type,data){
    if(type==='qb_options')options.push({t:this.t,...structuredClone(data)});
    if(type==='qb_receiver_input')observations.push({t:this.t,...structuredClone(data)});
    return priorAudit?.call(this,type,data);
  };
  let prepared = false;
  let releaseLateral = null;
  World.prototype.event = function (type, data) {
    if (type === 'throw_away') {
      const qb = this.players.find((p) => p.roleKey === 'O.QB');
      releaseLateral = Math.abs(qb.p.y / YD - 26.67);
    }
    return event.call(this, type, data);
  };
  World.prototype.step = function (dt, brains, afterBrains) {
    if(!initialized){
      const receivers=this.players.filter(p=>p.team==='O'&&p.ai.playAssignment?.kind==='route');
      assert.ok(receivers.length>0,'fixture has no declared receiving roles');
      disabledIds=receivers.map(p=>p.id);
      for(const p of [...receivers,...this.players.filter(p=>p.team==='D')])p.down=true;
      initialized=true;
    }
    if (!prepared && this.t >= 0.3) {
      const qb = this.players.find((p) => p.roleKey === 'O.QB');
      qb.p.y = (26.67 + initialLateral) * YD;
      qb.ai.nextDecision = this.t;
      prepared = true;
    }
    return step.call(this, dt, brains, afterBrains);
  };
  try {
    const assignments = exampleAssignments('slant_flat', 'zone');
    const result = simulatePassPlay({ seed: `throwaway-${initialLateral}`, concept: 'assigned', assignments,
      front: 'nickel_over', coverage: 'cover_3', direction: 'right', resultOnly: true });
    assert.ok(initialized&&prepared);
    console.log('QB_UNAVAILABLE_FIXTURE '+JSON.stringify({initialLateral,disabledIds,
      options,observations,actions:result.events.filter(e=>['throw','throw_away','quarterback_state'].includes(e.type))}));
    assert.ok(options.length>0,'no QB decision reached the controlled unavailable-receiver fixture');
    assert.ok(observations.length>0&&observations.every(o=>disabledIds.includes(o.receiver_id)),
      'fixture did not disable every receiver considered by the actual policy');
    assert.ok(observations.some(o=>o.estimate?.down===true),'no delivered down-state observation witnessed');
    assert.ok(observations.every(o=>!o.estimate||o.estimate.down===true),'unexpected standing receiver observation in pre-disabled fixture');
    assert.ok(options.every(o=>o.candidates.length===0),'QB admitted a receiver despite having no standing observation');
    assert.ok(!result.events.some(e=>e.type==='throw'),'normal pass in controlled no-receiver fixture');
    const throwaway = result.events.find((event) => event.type === 'throw_away');
    if (initialLateral === 0) {
      assert.ok(result.events.some((event) => event.type === 'quarterback_state'
        && event.state === 'escape' && event.reason === 'throwaway_not_legal_from_pocket'));
      assert.ok(throwaway, 'QB eventually escapes the pocket before throwing the ball away');
    } else {
      assert.ok(throwaway, 'outside-pocket QB can throw the ball away');
    }
    assert.ok(releaseLateral > 5,
      'throwaway is released only after the QB leaves the tackle box');
    // Do not make an arbitrary read-progression timeout a role acceptance criterion.
    assert.ok(throwaway.t >= 0.3, 'release follows the controlled setup');
  } finally {
    World.prototype.step = step; World.prototype.event = event;
    if(priorAudit===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=priorAudit;
  }
}
{
  const call = buildSampleCall({ family: 'pass', concept: 'assigned', snap_type: 'shotgun', coverage: 'cover_3' });
  call.situation.yardline_100 = 35;
  call.assignments = exampleAssignments('slant_flat', 'zone');
  const step = World.prototype.step;
  let injected = false;
  World.prototype.step = function (dt, brains, afterBrains) {
    if (!injected && this.t >= 0.4) {
      const qb = this.players.find((p) => p.roleKey === 'O.QB');
      for (const defender of this.players.filter((p) => p.team === 'D')) defender.down = true;
      const lineX = call.situation.offense_direction === 1
        ? 100 - call.situation.yardline_100 : call.situation.yardline_100;
      qb.p.x = (lineX + call.situation.offense_direction * 0.25) * YD;
      qb.p.y = (FIELD_W_YD - 0.05) * YD;
      qb.v = { x: 2, y: 7 };
      qb.ai.nextDecision = this.t + 2;
      injected = true;
    }
    return step.call(this, dt, brains, afterBrains);
  };
  try {
    const result = simulateAutonomousPlay(call);
    assert.ok(injected && result.events.some((event) => event.type === 'quarterback_state'
      && event.state === 'carry' && event.reason === 'crossed_line'));
    assert.equal(result.status, 'complete');
    assert.equal(result.result.carrier_id, call.offense.lineup.QB);
    assert.ok(!result.events.some((event) => event.type === 'throw' || event.type === 'throw_away'));
    assert.equal(result.diagnostics.reconciliation.ok, true);
  } finally { World.prototype.step = step; }
}
console.log('play-specific quarterback progression passed');
