import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs/promises';
import * as THREE from '../web/vendor/three.module.js';
import {simulatePassPlay,createPassRoster} from '../engine/autonomous/passing.js';
import {simulateInsideZone,createInsideZoneRoster} from '../engine/autonomous-run.js';
import {buildLiveQbTrack,sampleLiveQb} from '../web/qb-live-replay.js';
import {buildCmuClip} from '../web/qb-cmu-motion.js';
import {Renderer,buildPlayer} from '../web/render.js';
import {sampleReplayPose,applyReplayPose} from '../web/replay-pose.js';
import {YD} from '../engine/constants.js';

const root=new URL('../assets/motion/qb/cmu/',import.meta.url);
const m=JSON.parse(await fs.readFile(new URL('manifest.json',root),'utf8'));
const review=JSON.parse(await fs.readFile(new URL('review.json',root),'utf8'));
const clip=buildCmuClip(await fs.readFile(new URL(m.clips.find(c=>c.id==='cmu_33_01_f1953').file,root),'utf8'),m,review);
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeText(){},fillText(){}})})};
const kit={jersey:'#f3cf4b',number:'#fff',trim:'#174e38',pants:'#174e38',sock:'#174e38',helmet:'#174e38',mask:'#ccc'};
const v=()=>new THREE.Vector3(),near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const cases=[{seed:'slant-flat-1',front:'nickel_over',coverage:'cover_1',direction:'right',dir:1},{seed:'slant-flat-demo-1',front:'nickel_under',coverage:'cover_3',direction:'left',dir:-1}];
const legPose=p=>p.userData.legs.map(l=>[l.hip.quaternion.toArray(),l.knee.quaternion.toArray(),l.foot.quaternion.toArray()]);
function fixture(rec,info,asset=clip){
 const players=new Map(info.map(p=>[p.id,buildPlayer(p,kit)]));
 const rr={players,ball:new THREE.Group(),ballMesh:new THREE.Group(),trailN:0,trailPos:new Float32Array(360),trailGeo:{setDrawRange(){},attributes:{position:{needsUpdate:false}}},qbCmuClip:asset};
 const qb=players.get(rec.roster.find(p=>p.slot==='QB'&&p.team==='O').id);
 function draw(t){rr.trailN=0;Renderer.prototype.draw.call(rr,rec,t,1/60);qb.updateMatrixWorld(true);
  const {body,torso,arms,headPivot}=qb.userData,w=o=>o.getWorldPosition(v());
  return {root:qb.position.toArray(),yaw:qb.rotation.y,ball:rr.ball.position.toArray(),body:body.quaternion.toArray(),torso:torso.quaternion.toArray(),arms:arms.map(a=>[a.sh.quaternion.toArray(),a.el.quaternion.toArray()]),legs:legPose(qb),head:headPivot.quaternion.toArray(),segments:arms.flatMap(a=>[w(a.sh).distanceTo(w(a.el)),w(a.el).distanceTo(w(a.hand))]),diag:rr.qbAnimationDiagnostics};
 }
 return {rr,qb,draw};
}
function physical(rec,t,i){
 const fi=Math.max(0,Math.min(rec.frames.length-1.001,(t-rec.t0)*rec.hz)),k=Math.floor(fi),a=fi-k,f=rec.frames[k],g=rec.frames[k+1],b=i*6,B=rec.roster.length*6,L=j=>f[j]+(g[j]-f[j])*a;
 let dh=g[b+2]-f[b+2];while(dh>Math.PI)dh-=2*Math.PI;while(dh< -Math.PI)dh+=2*Math.PI;
 return {root:[L(b),0,L(b+1)],yaw:-(f[b+2]+dh*a),ball:[L(B),Math.max(.12,L(B+2)/YD),L(B+1)]};
}
for(const cfg of cases)test('actual ordinary 22-player pass: '+cfg.seed,()=>{
 const rec=simulatePassPlay(cfg),before=JSON.stringify(rec),track=buildLiveQbTrack(rec);
 assert.ok(track);assert.equal(rec.roster.length,22);assert.equal(track.stationary,false);
 const info=createPassRoster(cfg),{qb,draw}=fixture(rec,info);
 const control=buildPlayer(info.find(p=>p.id===track.id),kit);
 let active=0,pre=0,post=0,held=0,sum=0,maxCorrection=0,maxBoneError=0;
 for(const t of [...rec.frames.map((_,k)=>rec.t0+k/rec.hz),track.release,track.start,track.end]){
  const x=draw(t),p=physical(rec,t,track.index);
  assert.deepEqual(x.root,p.root);assert.deepEqual(x.ball,p.ball);near(x.yaw,p.yaw);
  if(!x.diag)continue;
  active++;assert.ok(t>=track.start-1e-7&&t<=track.end+1e-7);assert.equal(x.diag.upper_body_only,true);
  if(t<track.release-1e-7)pre++;
  if(t>track.release+1e-7){post++;assert.equal(x.diag.corrected_m,0);}
  if(x.diag.after_m!==null){held++;sum+=x.diag.after_m;}
  maxCorrection=Math.max(maxCorrection,x.diag.corrected_m);assert.ok(x.diag.corrected_m<=.120001);
  applyReplayPose(control,sampleReplayPose(rec,track.index,t));assert.deepEqual(x.legs,legPose(control));
  for(let j=0;j<x.segments.length;j++){const expected=(j%2?.30:.32)*qb.userData.body.scale.x;maxBoneError=Math.max(maxBoneError,Math.abs(x.segments[j]-expected));near(x.segments[j],expected);}
 }
 assert.ok(active>0&&pre>0&&post>0&&held>0);
 const release=draw(track.release);
 assert.equal(release.diag.source_frame,1953);near(release.diag.pre_release_rate,1);
 assert.match(release.diag.release_witness,/last-held/);
 draw(track.end);draw(rec.t0);assert.deepEqual(draw(track.release),release);
 assert.equal(JSON.stringify(rec),before);assert.equal(JSON.stringify(simulatePassPlay(cfg)),before);
 console.log(JSON.stringify({seed:cfg.seed,dir:cfg.dir,frames:rec.frames.length,active,pre,post,held,mean_held_proxy_gap_m:sum/held,release_proxy_gap_m:release.diag.after_m,max_correction_m:maxCorrection,max_bone_error_yards:maxBoneError,visual_accepted:false}));
});
test('non-throw and unsupported replay records fail closed',()=>{
 const cfg=cases[0],rec=simulatePassPlay(cfg),track=buildLiveQbTrack(rec);
 const info=createPassRoster(cfg);
 const withoutThrow={...rec,events:rec.events.filter(e=>e.type!=='throw')};
 assert.equal(buildLiveQbTrack(withoutThrow),null);
 const throwaway={...rec,events:rec.events.map(e=>e.type==='throw'?{...e,type:'throw_away'}:e)};
 assert.equal(buildLiveQbTrack(throwaway),null);
 const missingOwnership={...rec,frames:rec.frames.map(f=>{const a=Array.from(f);a[track.index*6+5]=0;return a;})};
 assert.equal(buildLiveQbTrack(missingOwnership),null);
 assert.equal(buildLiveQbTrack({...rec,schema_version:'historical'}),null);
 const noAsset=fixture(rec,info,null);assert.equal(noAsset.draw(track.release).diag,null);
 const runCfg={seed:'inside-zone-demo-1',front:'over',runSide:'right'};
 const run=simulateInsideZone(runCfg),before=JSON.stringify(run);
 assert.equal(buildLiveQbTrack(run),null);
 const r=fixture(run,createInsideZoneRoster(runCfg));
 for(const t of [0,.4,1])assert.equal(r.draw(t).diag,null);
 assert.equal(JSON.stringify(run),before);
});
test('stationary presentation contract exercises original full-body retarget (synthetic playback only)',()=>{
 const cfg=cases[0],source=simulatePassPlay(cfg),live=buildLiveQbTrack(source),b=live.index*6;
 // This is a counterfactual playback record, never presented as an engine witness.
 const stationary={...source,frames:source.frames.map(f=>{const a=Array.from(f);a[b+3]=0;a[b]=source.frames[live.lastHeld][b];a[b+1]=source.frames[live.lastHeld][b+1];return a;})};
 const track=buildLiveQbTrack(stationary);assert.ok(track?.stationary);
 const {qb,draw}=fixture(stationary,createPassRoster(cfg));
 const t=track.release-.15,x=draw(t);assert.equal(x.diag.upper_body_only,false);
 const base=buildPlayer(createPassRoster(cfg).find(p=>p.id===track.id),kit);
 applyReplayPose(base,sampleReplayPose(stationary,track.index,t));
 assert.notDeepEqual(x.legs,legPose(base));assert.ok(x.diag.corrected_m<=.120001);
 const release=draw(track.release);assert.equal(release.diag.source_frame,1953);
 draw(track.end);draw(0);assert.deepEqual(draw(track.release),release);
 assert.equal(sampleLiveQb(stationary,track,clip,track.start-.01),null);
 assert.equal(sampleLiveQb(stationary,track,clip,track.end+.01),null);
});
