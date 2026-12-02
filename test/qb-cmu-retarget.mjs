import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs/promises';
import * as THREE from '../web/vendor/three.module.js';
import {Renderer,buildPlayer} from '../web/render.js';
import {packLabReplay} from '../web/lab-replay.js';
import {buildCmuClip,sampleCmuMotion,CMU_ID} from '../web/qb-cmu-motion.js';
import {runActionLab} from '../engine/autonomous/qb-action-lab.js';
import {YD} from '../engine/constants.js';

const root=new URL('../assets/motion/qb/cmu/',import.meta.url);
const manifest=JSON.parse(await fs.readFile(new URL('manifest.json',root),'utf8'));
const review=JSON.parse(await fs.readFile(new URL('review.json',root),'utf8'));
const clip=buildCmuClip(await fs.readFile(new URL(manifest.clips.find(c=>c.id===CMU_ID).file,root),'utf8'),manifest,review);
const kit={jersey:'#f3cf4b',number:'#fff',trim:'#174e38',pants:'#174e38',sock:'#174e38',helmet:'#174e38',mask:'#ccc'};
// The only renderer stub is the jersey texture canvas. Actual engine,
// existing player meshes, FK, IK and Renderer.draw are executed.
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeText(){},fillText(){}})})};
const v=()=>new THREE.Vector3();
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const run=(mechanic='planted',trajectory='bullet',extra={})=>runActionLab('prepared_throw',{hz:120,seed:10000,dir:1,side:1,throwProbe:{mechanic,trajectory,distanceYd:15,thp:95,arm:'candidate',...extra}});
function fixture(trace){
 const rec=packLabReplay(trace),players=new Map(rec.roster.map(p=>[p.id,buildPlayer(p,kit)]));
 const renderer={players,ball:new THREE.Group(),ballMesh:new THREE.Group(),trailN:0,trailPos:new Float32Array(360),trailGeo:{setDrawRange(){},attributes:{position:{needsUpdate:false}}}};
 const qb=players.get(rec.roster.find(p=>p.slot==='QB').id);
 const draw=(i,mode)=>{
  renderer.qbAnimationMode=mode;renderer.qbAnimationEnabled=mode==='coordinated';renderer.qbCmuClip=clip;renderer.trailN=0;
  Renderer.prototype.draw.call(renderer,rec,i/rec.hz,0);qb.updateMatrixWorld(true);
  const {arms,legs,body,torso,headPivot}=qb.userData,w=o=>o.getWorldPosition(v());
  let floor=Infinity;
  for(const {foot} of legs)for(const x of [-.11,.11])for(const y of [-.03,.03])for(const z of [-.05,.05])floor=Math.min(floor,foot.localToWorld(new THREE.Vector3(x,y,z)).y);
  return {root:qb.position.toArray(),yaw:qb.rotation.y,ball:renderer.ball.position.toArray(),hand:w(arms[0].hand).toArray(),
   segments:arms.flatMap(a=>[w(a.sh).distanceTo(w(a.el)),w(a.el).distanceTo(w(a.hand))]).concat(legs.map(l=>w(l.hip).distanceTo(w(l.knee)))),
   feet:legs.map(l=>w(l.foot).toArray()),floor,body:body.quaternion.toArray(),torso:torso.quaternion.toArray(),
   head:headPivot.quaternion.toArray(),diag:renderer.qbAnimationDiagnostics};
 };
 return {rec,draw,qb};
}
test('source timing uses a proxy, not a fabricated observed release',()=>{
 const s=sampleCmuMotion(clip,.3166666666667,.3166666666667);
 assert.equal(s.sourceFrame,1953);near(s.preReleaseRate,2.210526315789,.000001);
 assert.equal(sampleCmuMotion(clip,-.01,.3),null);
 assert.equal(sampleCmuMotion(clip,2,.3),null);
 assert.equal(manifest.clips.find(c=>c.id===CMU_ID).release_frame,null);
 assert.equal(review.source_phase_review.release_proxy,1953);
});
test('actual planted throw replay: three presentation modes, immutable physical result, measured residuals',()=>{
 const trace=run(),before=JSON.stringify(trace),{rec,draw}=fixture(trace);
 assert.deepEqual(trace.errors,[]);assert.ok(rec.qbCmuEligible);
 const release=rec.qbAnimation.releaseIndex;
 assert.ok(release>0);
 let n=0,sums=[0,0,0],releaseGaps,clamped=0,poseFrames=0,maxCorrection=0,maxBoneError=0,maxFloorError=0,feetPath=[0,0],prev=null;
 let firstPose=null,lastPose=null;
 for(let i=0;i<trace.frames.length;i++){
  const a=draw(i,'original'),b=draw(i,'coordinated'),c=draw(i,'cmu');
  for(const candidate of [b,c]){
   assert.deepEqual(candidate.root,a.root);assert.equal(candidate.yaw,a.yaw);assert.deepEqual(candidate.ball,a.ball);
   candidate.segments.forEach((len,j)=>{maxBoneError=Math.max(maxBoneError,Math.abs(len-a.segments[j]));near(len,a.segments[j]);});
  }
  if(c.diag){
   poseFrames++;assert.equal(c.diag.mode,'cmu');
   maxCorrection=Math.max(maxCorrection,c.diag.corrected_m);assert.ok(c.diag.corrected_m<=.120001);
   maxFloorError=Math.max(maxFloorError,Math.abs(c.floor*YD));near(c.floor,0,1e-8);
   if(c.diag.clamped)clamped++;
   if(i>release)assert.equal(c.diag.corrected_m,0,'no post-release correction');
   if(i===0)firstPose=c;if(i===release)lastPose=c;
  }
  if(i<=release){
   const f=trace.frames[i],goal=new THREE.Vector3(f.ball.x/YD,f.ball.z/YD,f.ball.y/YD);
   const gaps=[a,b,c].map(x=>new THREE.Vector3(...x.hand).distanceTo(goal)*YD);
   gaps.forEach((g,j)=>sums[j]+=g);if(i===release)releaseGaps=gaps;n++;
   if(prev)for(let j=0;j<2;j++)feetPath[j]+=new THREE.Vector3(...c.feet[j]).distanceTo(new THREE.Vector3(...prev[j]))*YD;
   prev=c.feet;
  }
 }
 assert.ok(poseFrames>0&&n>0);assert.notDeepEqual(firstPose.body,lastPose.body);assert.notDeepEqual(firstPose.torso,lastPose.torso);
 const original=draw(release,'original'),candidate=draw(release,'cmu');
 assert.equal(candidate.diag.source_frame,1953);
 draw(trace.frames.length-1,'cmu');assert.deepEqual(draw(release,'original'),original,'no leaked CMU joint rotations');
 assert.deepEqual(draw(release,'cmu'),candidate,'seek independent');
 assert.equal(JSON.stringify(trace),before);assert.equal(JSON.stringify(run()),before);
 // This is a structural gate, not visual acceptance. Report residuals
 // even when the source-driven mode is worse than full IK.
 console.log(JSON.stringify({trace_frames:trace.frames.length,release_index:release,release_s:trace.metrics.release_s,
  held_and_release_samples:n,mean_hand_gap_m:sums.map(x=>x/n),release_gap_m:releaseGaps,
  max_correction_m:maxCorrection,max_bone_error_yards:maxBoneError,max_floor_error_m:maxFloorError,
  clamped,pose_frames:poseFrames,pre_release_shoe_path_m:feetPath,pre_release_rate:candidate.diag.pre_release_rate,
  modes:['original','coordinated','cmu'],visual_accepted:false}));
});
test('CMU is refused for moving and absent action-anchor traces',()=>{
 const moving=run('on_run','touch'),{rec,draw}=fixture(moving);
 assert.equal(rec.qbCmuEligible,false);assert.deepEqual(draw(0,'cmu'),draw(0,'original'));
 const instant=runActionLab('instant_throw',{hz:120,seed:10000}),f=fixture(instant);
 assert.equal(f.rec.qbCmuEligible,false);assert.deepEqual(f.draw(0,'cmu'),f.draw(0,'original'));
});
