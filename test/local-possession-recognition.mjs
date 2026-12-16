import assert from 'node:assert/strict';
import {inferPossession,possessionRole,createPossessionRecognizer} from '../engine/autonomous/possession-recognition.js';
import {simulateAutonomousPlay,simulateUnifiedScrimmage,simulateFrozenUnifiedScrimmage,simulateLocalPossessionScrimmage} from '../engine/autonomous/simulator.js';
import {build,inspectCandidate} from '../scripts/verify-local-possession.mjs';
const b=(t,x=40,y=20)=>({position:{x,y},velocity:{x:3,y:0},z:1.05,vz:0,observedAt:t});
const actor=(id,team,slot,t,x=40,y=20)=>({id,team,slot,estimate:{...b(t,x,y),down:false}});
const infer=(ball,candidates,prior=null,now=1.3)=>inferPossession({ball,candidates,prior,now,los:45,direction:1});
const rb=actor('rb','O','RB',1);
const first=infer(b(1),[rb]);assert.equal(first.kind,'candidate');
assert.equal(infer(b(1),[rb],first).kind,'candidate','cached repeat is not a new observation');
const known=infer(b(1.1),[actor('rb','O','RB',1.1)],first);
assert.equal(known.kind,'carrier');assert.equal(possessionRole({team:'D'},known),'pursuit');assert.equal(possessionRole({team:'O'},known),'support');
assert.equal(infer(b(1.1),[actor('rb','O','RB',1.1),actor('other','O','WR1',1.1)],first).kind,'unknown','ambiguous geometry must not grant identity');
assert.equal(infer(b(1),[rb],first,2).kind,'unknown','stale recognition expires');
assert.equal(infer(b(1.1),[actor('rb','O','RB',.5)],first).kind,'unknown','asynchronous evidence cannot identify holder');
assert.equal(infer({...b(1.1),z:.1},[],null).kind,'loose');
assert.equal(infer({...b(1.1),z:2},[],null).kind,'flight');
const qb=actor('qb','O','QB',1);const q=infer(b(1),[qb]);
assert.equal(infer(b(1.1),[actor('qb','O','QB',1.1)],q).kind,'pocket');
assert.equal(possessionRole({team:'D'},{kind:'pocket'}),'assignment');
// Retained observations versus the current hypothesis (R1). A scripted
// delivered-memory stub: each step sets what this observer has been delivered.
{
 const YDm=.9144,los=45,me={id:'me',team:'D'},people={qb:{id:'qb',team:'O',slot:'QB'},c:{id:'c',team:'O',slot:'C'},rb:{id:'rb',team:'O',slot:'RB'},lb:{id:'lb',team:'D',slot:'MLB'}};
 let t=0,view={ball:null,bodies:{}};
 const sample=(at,x,y,vx=0,o={})=>({position:{x:x*YDm,y},velocity:{x:vx,y:0},z:o.z??1.05,vz:o.vz??0,observedAt:at,down:false});
 const memory={ball:()=>view.ball,deliveredSample:(p,ch,id,est)=>est,read:(p,q)=>view.bodies[q.id]??null,
  players:(p,list)=>list.flatMap(q=>view.bodies[q.id]?[{player:q,estimate:view.bodies[q.id]}]:[])};
 const rec=createPossessionRecognizer({memory,players:Object.values(people),now:()=>t,los,direction:1});
 const at=(time,ball,bodies)=>{t=time;view={ball,bodies};return rec(me);};
 // Shotgun snap: airborne, moving backward. Airborne is retained; a forward pass is not.
 let k=at(.05,sample(.05,44,20,-10,{z:1.2}),{});
 assert.equal(k.kind,'flight');assert.ok(k.events.airborne&&!k.events.forwardAirborne&&!k.events.passEvidence,'snap is airborne motion, not pass evidence');
 // Handoff: RB confirmed by two co-temporal samples, then the ball is hidden while his body stays in view.
 at(.6,sample(.6,44,20,3),{rb:sample(.6,44,20,3)});k=at(.7,sample(.7,44.3,20,3),{rb:sample(.7,44.3,20,3)});
 assert.equal(k.kind,'carrier');assert.equal(k.events.possession.candidateId,'rb');
 k=at(1.4,sample(.7,44.3,20,3),{rb:sample(1.3,46,20,3)});
 assert.equal(k.kind,'carrier','ball track lost, carrier body still delivered');assert.equal(k.retained,'identity');assert.equal(k.estimate.observedAt,1.3);
 assert.equal(k.trackedAt,1.3,'body tracking time');assert.equal(k.observedAt,.7,'possession evidence time stays the ball evidence');
 assert.equal(possessionRole(me,k),'pursuit','obsolete assignment is not restored');
 // Contradiction: ball seen at the same instant as the carrier's body, but not with him.
 at(1.6,sample(1.6,47,20,3),{rb:sample(1.6,47,20,3)});
 k=at(1.7,sample(1.7,49,25,0),{rb:sample(1.7,47.3,20,3)});
 assert.equal(k.events.latest.kind,'contradiction');assert.notEqual(k.kind,'carrier','newer contradictory evidence changes belief');
 k=at(1.8,null,{rb:sample(1.8,47.6,20,3)});assert.notEqual(k.kind,'carrier','contradicted carrier is not restored when the ball is lost');
 // Loose ball newer than the possession blocks retention.
 at(2.0,sample(2.0,48,20,3),{rb:sample(2.0,48,20,3)});at(2.1,sample(2.1,48.3,20,3),{rb:sample(2.1,48.3,20,3)});
 k=at(2.2,sample(2.2,48.5,20,0,{z:.1}),{rb:sample(2.2,48.4,21,0)});assert.equal(k.kind,'loose');
 k=at(2.4,null,{rb:sample(2.4,48.4,21,0)});assert.notEqual(k.kind,'carrier','a seen loose ball is not undone by losing the ball');
 // Turnover: a defender confirmed with the ball replaces the earlier possession.
 at(2.6,sample(2.6,48,22,-3),{lb:sample(2.6,48,22,-3)});k=at(2.7,sample(2.7,47.7,22,-3),{lb:sample(2.7,47.7,22,-3)});
 assert.equal(k.kind,'carrier');assert.equal(k.team,'D');
 k=at(3.0,null,{lb:sample(2.9,47.1,22,-3)});assert.equal(k.candidateId,'lb');assert.equal(possessionRole(me,k),'support');
 // Not permanent: once the body is no longer delivered (past the existing
 // 0.5 s bound) the hypothesis ends; the observed possession stays.
 {const r=createPossessionRecognizer({memory,players:Object.values(people),now:()=>t,los,direction:1});
  t=.6;view={ball:sample(.6,44,20,3),bodies:{rb:sample(.6,44,20,3)}};r(me);t=.7;view={ball:sample(.7,44.3,20,3),bodies:{rb:sample(.7,44.3,20,3)}};r(me);
  t=1.3;view={ball:null,bodies:{}};k=r(me);assert.equal(k.kind,'unknown');assert.equal(k.events.possession.candidateId,'rb');}
 // Forward pass: airborne and moving forward.
 const rec2=createPossessionRecognizer({memory,players:Object.values(people),now:()=>t,los,direction:1});
 t=1;view={ball:sample(1,43,20,12,{z:2.1,vz:3}),bodies:{}};k=rec2(me);
 assert.equal(k.kind,'flight');assert.ok(k.events.forwardAirborne&&k.events.passEvidence,'forward airborne motion is evidence of a forward pass');
 t=1.6;view={ball:null,bodies:{}};k=rec2(me);assert.equal(k.kind,'unknown');assert.ok(k.events.passEvidence,'the observed release outlives the ball track');
 // Negative controls: a loose ball moving forward is not pass evidence,
 // on the ground or bouncing forward after it was seen loose.
 {const r=createPossessionRecognizer({memory,players:Object.values(people),now:()=>t,los,direction:1});
  t=2;view={ball:sample(2,46,20,6,{z:.1}),bodies:{}};k=r(me);assert.equal(k.kind,'loose');assert.ok(!k.events.forwardAirborne);
  t=2.1;view={ball:sample(2.1,46.6,20,6,{z:.6,vz:3}),bodies:{}};k=r(me);assert.equal(k.kind,'flight');
  assert.ok(k.events.forwardAirborne?.afterLoose&&!k.events.passEvidence,'forward bounce after a seen loose ball is not pass evidence');}
 // A carrier rejected by R1 (body down) is not restored by any time window.
 {const r=createPossessionRecognizer({memory,players:Object.values(people),now:()=>t,los,direction:1});
  t=.6;view={ball:sample(.6,44,20,3),bodies:{rb:sample(.6,44,20,3)}};r(me);t=.7;view={ball:sample(.7,44.3,20,3),bodies:{rb:sample(.7,44.3,20,3)}};r(me);
  t=.8;view={ball:null,bodies:{rb:{...sample(.8,44.5,20,0),down:true}}};k=r(me);assert.notEqual(k.kind,'carrier','a down carrier is not kept or restored');}
}
// Seed 10002: with the snap from the center's hands, seed 10000 no longer
// reaches the carrier latch; 10002 is the next seed that does.
const c=build('inside_zone','zone',1,'right',10002);
const control=simulateFrozenUnifiedScrimmage(structuredClone(c));
assert.equal(simulateAutonomousPlay(structuredClone(c)).diagnostics.scrimmage_kernel,'unified-local-possession-v1');
assert.equal(simulateUnifiedScrimmage(structuredClone(c)).diagnostics.scrimmage_kernel,'unified-local-possession-v1');
assert.equal(control.diagnostics.scrimmage_kernel,'unified-scrimmage-v0');
const plain=simulateLocalPossessionScrimmage(structuredClone(c)),trace=inspectCandidate(structuredClone(c));
assert.equal(trace.r.diagnostics.scrimmage_kernel,'unified-local-possession-v1');
assert.deepEqual(trace.r.events,plain.events);assert.deepEqual(trace.r.result,plain.result);assert.deepEqual(trace.violations,[]);
assert.ok(trace.rows.length&&trace.dispatch.length&&trace.callbacks);
assert.ok(trace.latched>0,'the approved carrier latch is exercised with its own earlier read');
assert.ok(trace.dispatch.some(x=>x.role==='assignment'),'unrecognized players retain assignments');
assert.ok(trace.dispatch.some(x=>x.role==='pursuit'||x.role==='support'),'positive local possession dispatch witness');
const outside=structuredClone(c);delete outside.research_playbook_version;
// The marker is inferred from the football inputs (2026-12-15): the same call
// without it runs the same kernel with the same result. An unknown marker and
// an unsupported play context still fail closed.
const inferred=simulateLocalPossessionScrimmage(outside);
assert.equal(inferred.diagnostics.scrimmage_kernel,'unified-local-possession-v1');
assert.deepEqual(inferred.result,plain.result);assert.deepEqual(inferred.events,plain.events);
assert.throws(()=>simulateLocalPossessionScrimmage({...structuredClone(c),research_playbook_version:'other'}),/unknown research playbook/);
const unsupported=structuredClone(c);unsupported.offense.call.snap_type='shotgun';
assert.throws(()=>simulateLocalPossessionScrimmage(unsupported));
console.log('local recognition adversarial inputs, native dispatch and replay parity passed',JSON.stringify({status:trace.r.status,recognitions:trace.rows.length,dispatches:trace.dispatch.length}));
