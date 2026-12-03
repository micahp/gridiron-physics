import assert from 'node:assert/strict';
import {executeResearchLab} from '../web/research-lab-runtime.js';
import {CONTACT_CASES,contactResultVisible,contactSetup} from '../web/contact-lab.js';
import {packLabReplay} from '../web/lab-replay.js';
import {sampleReplayPose} from '../web/replay-pose.js';
import {runViewerPlay} from '../web/autonomous-playbook.js';
import * as THREE from '../web/vendor/three.module.js';
import {Renderer,buildPlayer} from '../web/render.js';
import {YD} from '../engine/constants.js';
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeText(){},fillText(){}})})};
const kit={jersey:'#f3cf4b',number:'#fff',trim:'#174e38',pants:'#174e38',sock:'#174e38',helmet:'#174e38',mask:'#ccc'};
// Measure hand endpoints on the real rendered rig, not arm angle alone.
// This is a diagnostic, not an anatomical mesh-intersection acceptance gate.
function renderedContact(rec,e){
 const players=new Map(rec.roster.map(p=>[p.id,buildPlayer(p,kit)]));
 const rr={players,ball:new THREE.Group(),ballMesh:new THREE.Group(),trailN:0,trailPos:new Float32Array(360),trailGeo:{setDrawRange(){},attributes:{position:{needsUpdate:false}}}};
 Renderer.prototype.draw.call(rr,rec,e.t,0);
 const actor=players.get(e.by);actor.updateMatrixWorld(true);
 const target=new THREE.Vector3(e.contact_m.x/YD,e.contact_m.z/YD,e.contact_m.y/YD);
 return {root:actor.position.toArray(),ball:rr.ball.position.toArray(),
   rendered_ball_to_contact_m:rr.ball.position.distanceTo(target)*YD,
   hand_to_contact_m:actor.userData.arms.map(a=>a.hand.getWorldPosition(new THREE.Vector3()).distanceTo(target)*YD),
   hand_to_rendered_ball_m:actor.userData.arms.map(a=>a.hand.getWorldPosition(new THREE.Vector3()).distanceTo(rr.ball.position)*YD)};
}
for(const concept of CONTACT_CASES){
 const input={id:1,kind:'contact',concept,seed:300025,dir:1,side:'right',contactFixes:false,compare:true};
 const {primary:off,comparison:on}=executeResearchLab(input);
 assert.equal(off.contactFixes,false);assert.equal(on.contactFixes,true);
 assert.deepEqual(off.setup,on.setup);assert.equal(off.roster.length,22);assert.equal(on.roster.length,22);
 assert.equal(off.status,'complete');assert.equal(on.status,'complete');
 assert.ok(off.reconciliation.ok&&on.reconciliation.ok);
 const again=executeResearchLab({...input,contactFixes:true});
 assert.deepEqual(again.primary,on);assert.deepEqual(again.comparison,off);
 const direct=runViewerPlay(contactSetup(input));
 assert.deepEqual(off.nativeReplay.frames,direct.run.frames.map(f=>Array.from(f)));
 assert.deepEqual(off.nativeReplay.events,direct.run.events);
 const ro=packLabReplay(off),rn=packLabReplay(on);
 assert.equal(rn.t0,on.nativeReplay.t0);assert.equal(rn.hz,on.nativeReplay.hz);
 assert.deepEqual(rn.events,on.nativeReplay.events);
 const contact=rn.events.find(e=>e.type==='pass_deflected'&&e.contact_kind==='contest');
 if(concept==='contact_curls_deflection'){
  assert.ok(contact,'original deflection must exercise the repair');
  const old=ro.events.find(e=>e.type==='pass_deflected');assert.equal(old.by,contact.by);assert.equal(old.t,contact.t);
  const i=rn.roster.findIndex(p=>p.id===contact.by);
  const pose=sampleReplayPose(rn,i,contact.t);
  assert.notDeepEqual(pose,sampleReplayPose(ro,i,old.t));
  assert.notDeepEqual(pose,sampleReplayPose({...rn,events:rn.events.filter(e=>e!==contact)},i,contact.t));
  sampleReplayPose(rn,i,contact.t+.2);assert.deepEqual(sampleReplayPose(rn,i,contact.t),pose);
  const before=renderedContact(ro,contact),after=renderedContact(rn,contact);
  assert.deepEqual(after.root,before.root);assert.deepEqual(after.ball,before.ball);
  assert.ok([...before.hand_to_contact_m,...after.hand_to_contact_m].every(Number.isFinite));
  console.log('CONTACT_GEOMETRY '+JSON.stringify({contact_s:contact.t,actor:contact.by,before,after,anatomical_contact_certified:false}));
 }
 assert.ok(contactResultVisible(off,off.frames[0].t));
 assert.ok(!contactResultVisible(on,on.frames[0].t));
 assert.ok(contactResultVisible(on,on.frames.at(-1).t));
 assert.ok(!contactResultVisible(on,on.frames[0].t));
 console.log('CONTACT_AB '+JSON.stringify({concept,off:off.result,on:on.result,offFrames:off.frames.length,onFrames:on.frames.length,contact:contact??null}));
}
