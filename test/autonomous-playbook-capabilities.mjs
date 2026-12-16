import assert from 'node:assert/strict';
import {ballCatchGeometry,receiverAcquisitionChance} from '../engine/autonomous/contact-attempts.js';
import {backwardPassBoundaryRuling} from '../engine/autonomous/carrier-rulings.js';
import {legalLineOffsets,verifySnapAlignment,personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {simulateSplitScrimmage as simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {validatePlayInput} from '../engine/autonomous/schema.js';
import {exampleAssignments,examplePitchAssignments,withRunCoverage} from '../engine/autonomous/example-assignments.js';
import {buildSampleCall} from './autonomous-fixtures.mjs';
import {YD,FIELD_W} from '../engine/constants.js';
import {World} from '../engine/world.js';
// A terminal arbitration is not an invitation to integrate another tick.
const stopped=new World(()=>.5);
let integration=0;
stopped.engagementForces=()=>{integration++;};
stopped.wrapForces=()=>{integration++;};
stopped.collide=()=>{integration++;};
stopped.ballStep=()=>{integration++;};
stopped.step(.01,()=>{},()=>{stopped.event('whistle');stopped.livePlayEnded=true;});
assert.equal(integration,0);
assert.equal(stopped.t,0);
assert.deepEqual(stopped.events.map(e=>e.type),['whistle']);
stopped.step(.01,()=>{throw Error('dead play brain');});
assert.equal(stopped.t,0);
const player={p:{x:0,y:0},r:.3,down:false,R:{CTH:70,AWR:70}};
assert.ok(ballCatchGeometry(player,{x:1*YD,y:0,z:1.1}));
assert.equal(ballCatchGeometry(player,{x:2*YD,y:0,z:1.1}),null);
assert.equal(ballCatchGeometry(player,{x:0,y:0,z:3}),null);
assert.equal(receiverAcquisitionChance(player,1.6),.9);
assert.ok(receiverAcquisitionChance({...player,R:{CTH:50,AWR:50}},1.6)<.9);
for(const dir of [1,-1]){
  const r=backwardPassBoundaryRuling({x:45*YD,y:FIELD_W-.1,z:.1},{x:46*YD,y:FIELD_W+.1,z:.1},dir);
  assert.equal(r.reason,'backward_pass_out_of_bounds');
  assert.ok(Math.abs(r.spot.x-45.5)<.001,'backward pass has actual boundary spot, not fumble release cap');
}
const offsets={QB:{f:-5.2,l:0},RB:{f:-5.6,l:1.5},LT:{f:-.28,l:2.25},LG:{f:-.28,l:1.12},C:{f:-.28,l:0},RG:{f:-.28,l:-1.12},RT:{f:-.28,l:-2.25},TE:{f:-.35,l:-4},WR1:{f:-.65,l:17},WR2:{f:-.65,l:-17},WR3:{f:-.65,l:-6.6}};
for(const formation of ['singleback_11','singleback_12','two_back_21']){
 const a=structuredClone(offsets);
 if(formation==='singleback_12')a.WR3={f:-.35,l:4};
 if(formation==='two_back_21')a.WR3={f:-5.6,l:-1.5};
 const aligned=legalLineOffsets(formation,a);
 for(const dir of [1,-1]){
   const players=Object.entries(aligned).map(([slot,{f,l}])=>({slot,id:slot,team:'O',p:{x:(45+dir*f)*YD,y:(26.67+dir*l)*YD}}));
   assert.ok(verifySnapAlignment(players,{los:45,ballY:26.67,dir,formation}).legal);
   players.find(p=>p.slot==='WR1').p.x=45*YD;
   if(formation==='singleback_12')assert.equal(verifySnapAlignment(players,{los:45,ballY:26.67,dir,formation}).legal,false);
 }
}
const call=buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun'});
call.assignments=exampleAssignments('rb_screen','man');
assert.throws(()=>validatePlayInput(call),/shared-snapshot execution/);
call.player_evaluation_mode='shared_snapshot';
assert.throws(()=>validatePlayInput(call),/declared player position/);
for(const [slot,id] of Object.entries(call.offense.lineup))call.player_profiles[id].personnel_position=personnelPosition(call.offense.formation,slot);
call.player_evaluation_mode='shared_snapshot';
assert.equal(validatePlayInput(call).research_playbook_version,'playbook-lab-v1');
const result=simulateAutonomousPlay(call);
assert.ok(result.events.some(e=>e.type==='snap_alignment'&&e.legal));
assert.deepEqual(result,simulateAutonomousPlay({...call,research_playbook_version:'playbook-lab-v1'}));
assert.throws(()=>validatePlayInput({...call,research_playbook_version:'unknown'}),/unknown research playbook version/);
const wrong=structuredClone(call);wrong.offense.formation='singleback_12';
assert.throws(()=>validatePlayInput(wrong),/declared player position/);
const pitch=buildSampleCall({family:'run',concept:'pitch'});
pitch.assignments=withRunCoverage(examplePitchAssignments('right'),'zone');
assert.throws(()=>validatePlayInput(pitch),/shared-snapshot execution/);
console.log('shared catch geometry, backward ruling, legal-line proxy and capability admission verified');

// Shared exchange refuses long-distance, downed, and wrong-team transfers.
import {transferHeldBall,runPursuitTarget,receiverRestrictionFact,carriedBallObservation,snapChestAnchor,snapStepBefore,resolvePhysicalSnap,recordReturnBlock,recordReturnBlockRelease} from '../engine/autonomous/scrimmage-mechanics.js';
const a={id:'a',team:'O',p:{x:0,y:0},hasBall:true}, b={id:'b',team:'O',p:{x:2,y:0},hasBall:false};
const mesh={players:[a,b],ball:{holder:a,state:'held'}};
assert.equal(transferHeldBall(mesh,a,b),false);
b.p.x=1;b.team='D';assert.equal(transferHeldBall(mesh,a,b),false);
b.team='O';assert.ok(transferHeldBall(mesh,a,b));assert.equal(a.hasBall,false);assert.equal(mesh.ball.holder,b);
assert.equal(transferHeldBall(mesh,a,b),false);
const r={id:'r'},d={id:'d'};
const collision={a:'r',b:'d',normal:{x:1,y:0},closing_mps:4,
  a_before:{x:4,y:0},b_before:{x:0,y:0},a_after:{x:1.8,y:0},b_after:{x:2.2,y:0}};
assert.equal(receiverRestrictionFact(r,d,collision),null,'receiver running into stationary defender is not enough');
assert.ok(receiverRestrictionFact(r,d,{...collision,a_before:{x:1,y:2},b_before:{x:-4,y:0},a_after:{x:-1.8,y:2}}));
const est={position:{x:50*YD,y:5},velocity:{x:7,y:0},observedAt:1};
assert.ok(carriedBallObservation(est,{...est,z:1.05}));
assert.equal(carriedBallObservation(est,{...est,z:1.05,position:{x:est.position.x+2,y:5}}),false);
assert.equal(carriedBallObservation(est,{...est,z:1.05,observedAt:0}),false);
const plan=runPursuitTarget({position:{x:55*YD,y:9},speed:9,estimate:est,los:45,direction:1,leverageTarget:{x:0,y:0},initialFraction:.5});
assert.equal(plan.phase,'open_field_intercept');assert.ok(plan.target.x>est.position.x);
assert.equal(runPursuitTarget({position:{x:55*YD,y:9},speed:9,estimate:est,los:49,direction:1,leverageTarget:{x:0,y:0},initialFraction:.5}).phase,'gap_or_leverage');

// A coordinated double team must retain the other link after one release.
const makeContact=(id,team,x,y)=>({id,team,p:{x,y},v:{x:0,y:0},dv:{x:0,y:0},r:.35,down:false,shedCD:0,engaged:null});
const comboWorld=new World(()=>.5), first=comboWorld.add(makeContact('first','O',0,-.4)),
 second=comboWorld.add(makeContact('second','O',0,.4)), third=comboWorld.add(makeContact('third','O',0,0)),
 dl=comboWorld.add(makeContact('dl','D',.5,0));
assert.ok(comboWorld.engage(first,dl));
assert.equal(comboWorld.engage(second,dl),false);
assert.ok(comboWorld.engage(second,dl,{combination:true}));
assert.equal(comboWorld.engage(third,dl,{combination:true}),false);
assert.equal(comboWorld.engagements.length,2);
comboWorld.disengage(comboWorld.engagements.find(e=>e.a===first));
assert.equal(first.engaged,null);assert.equal(second.engaged,dl);assert.equal(dl.engaged,second);
comboWorld.disengage(comboWorld.engagements[0]);
assert.equal(second.engaged,null);assert.equal(dl.engaged,null);

import {withCombinationBlocking,exampleRunAssignments} from '../engine/autonomous/example-assignments.js';
const ccall=buildSampleCall();
ccall.assignments=withCombinationBlocking(exampleRunAssignments('right'),'right');
assert.throws(()=>validatePlayInput(ccall),/shared-snapshot execution/);
ccall.assignments.offense.RG.combination_with='LT';
assert.throws(()=>validatePlayInput(ccall),/reciprocal adjacent/);


// Swept snap contact is a physical condition, not elapsed time.
for(const dir of [1,-1]){
  const qb={id:'snap-qb',p:{x:0,y:0},v:{x:0,y:0},h:dir===1?0:Math.PI,r:.35,hasBall:false,down:false};
  const anchor=snapChestAnchor(qb);
  const w={players:[qb],t:0,events:[],ball:{...anchor,x:anchor.x+dir*.4,state:'snap',holder:null,vz:0},
    event(type,data){this.events.push({type,...data});}};
  const before=snapStepBefore(w,qb);
  w.t=1/120;w.ball.x=anchor.x-dir*.4;
  assert.equal(resolvePhysicalSnap(w,qb,before),'received');
  assert.equal(w.ball.holder,qb);assert.equal(qb.hasBall,true);
  assert.ok(w.events[0].contact_distance_m<=w.events[0].contact_radius_m+1e-9);
  assert.equal(resolvePhysicalSnap(w,qb,before),'pending');
  qb.hasBall=false;
  Object.assign(w.ball,{...anchor,y:anchor.y+2,state:'snap',holder:null,vz:0});
  const miss=snapStepBefore(w,qb);w.t+=1/120;w.ball.x-=dir*.8;
  assert.equal(resolvePhysicalSnap(w,qb,miss),'pending');assert.equal(qb.hasBall,false);
  w.ball.z=.09;w.ball.vz=-1;
  assert.equal(resolvePhysicalSnap(w,qb,snapStepBefore(w,qb)),'loose');
  assert.equal(w.ball.state,'loose');assert.equal(w.ball.holder,null);
  assert.equal(w.events.at(-1).type,'snap_loose');
}

 // Actual initiating actor, not snap team, owns a return engagement.
 for(const team of ['D','O']){
   const world=new World(()=>.5);
   const blocker=world.add(makeContact('escort',team,0,0));
   const opponent=world.add(makeContact('pursuer',team==='D'?'O':'D',.5,0));
   assert.ok(world.engage(blocker,opponent));
   assert.ok(recordReturnBlock(world,blocker,opponent));
   assert.equal(recordReturnBlock(world,blocker,opponent),false);
   const e=world.engagements[0];
   assert.ok(recordReturnBlockRelease(world,e,null));
   world.disengage(e);
   assert.equal(recordReturnBlockRelease(world,e,null),false);
   assert.deepEqual(world.events.filter(e=>e.type.startsWith('return_block')).map(e=>[e.type,e.blocker_id,e.opponent_id,e.blocker_team]),[
     ['return_block_engage','escort','pursuer',team],['return_block_release','escort','pursuer',team]]);
 }
