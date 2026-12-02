// CMU-only experimental retarget on the existing Gridiron player rig.
// No engine mutations; source joint directions drive the presentation.
import * as THREE from './vendor/three.module.js';
import {parseBvh} from './cmu-bvh.js';
import {solveTwoBone} from './qb-replay-animation.js';
import {YD} from '../engine/constants.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const DOWN=V(0,-1,0),UP=V(0,1,0),X=V(1,0,0);
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const diff=(a,b)=>a.clone().sub(b),unit=(a,b)=>diff(a,b).normalize();
const basis=(x,y,z)=>Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
function orient(right,up){
 const z=right.clone().normalize(),x=up.clone().cross(z).normalize();
 if(x.lengthSq()<1e-10)throw Error('Degenerate CMU basis');
 const y=z.clone().cross(x).normalize();return basis(x,y,z);
}
function fk(parsed,frame){
 const p=[],q=[];
 for(const j of parsed.joints){
  const pos=V(...j.offset),rot=Q();
  j.channels.forEach((ch,i)=>{
   const value=frame[j.start+i],axis='XYZ'.indexOf(ch[0]);
   if(ch.endsWith('position'))pos.setComponent(axis,pos.getComponent(axis)+value);
   else rot.multiply(Q().setFromAxisAngle(V(axis===0?1:0,axis===1?1:0,axis===2?1:0),value*Math.PI/180));
  });
  if(j.parent>=0){pos.applyQuaternion(q[j.parent]).add(p[j.parent]);rot.premultiply(q[j.parent]);}
  p.push(pos);q.push(rot);
 }
 return {p,q};
}
export const CMU_ID='cmu_33_01_f1953';
export function buildCmuClip(text,manifest,review){
 const meta=manifest.clips.find(c=>c.id===CMU_ID),source=manifest.sources.find(s=>s.id===meta?.source_id);
 if(!meta||!source||review.selected!==CMU_ID||meta.runtime_eligible!==false||meta.hz!==60)throw Error('Invalid CMU review manifest');
 const parsed=parseBvh(text);
 if(parsed.frames.length!==meta.frame_count||Math.abs(parsed.frameTime-1/60)>1e-12||parsed.columns!==source.channels)throw Error('Invalid CMU clip metadata');
 const names=new Map(parsed.joints.map((j,i)=>[j.name,i]));
 for(const name of ['Hips','Spine1','Head','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase'])if(!names.has(name))throw Error('Missing CMU joint '+name);
 const forward=V(...review.source_direction_from_partner_at_anchor).normalize();
 if(Math.abs(forward.y)>1e-9||forward.lengthSq()<.99)throw Error('Invalid source aim direction');
 const right=forward.clone().cross(UP).normalize();
 const toRoot=basis(forward,UP,right).invert();
 const tPose=fk(parsed,source.calibration_t_pose);
 const headRest=tPose.q[names.get('Head')].clone().invert();
 const restModel=basis(V(0,0,1),UP,V(-1,0,0));
 const frames=parsed.frames.map(f=>{
  const data=fk(parsed,f);
  return {p:data.p.map(x=>x.applyQuaternion(toRoot)),head:toRoot.clone().multiply(data.q[names.get('Head')]).multiply(headRest).multiply(restModel)};
 });
 const anchor=review.source_phase_review.release_proxy-meta.start_frame;
 if(anchor<=0||anchor>=frames.length-1)throw Error('Invalid release proxy');
 return {id:meta.id,frames,names,hz:meta.hz,anchor,start:meta.start_frame,review};
}
export async function loadCmuClip(){
 const root=new URL('../assets/motion/qb/cmu/',import.meta.url);
 const get=async (path,json=false)=>{const r=await fetch(new URL(path,root));if(!r.ok)throw Error('CMU asset '+path+' HTTP '+r.status);return json?r.json():r.text();};
 const [manifest,review]=await Promise.all([get('manifest.json',true),get('review.json',true)]);
 const selected=manifest.clips.find(c=>c.id===CMU_ID);
 if(!selected)throw Error('CMU clip missing');
 return buildCmuClip(await get(selected.file),manifest,review);
}
export function sampleCmuMotion(clip,t,releaseTime){
 if(!clip||!Number.isFinite(t)||!Number.isFinite(releaseTime)||releaseTime<=0||t<0)return null;
 const f=t<=releaseTime?t/releaseTime*clip.anchor:clip.anchor+(t-releaseTime)*clip.hz;
 if(f>clip.frames.length-1)return null;
 const k=Math.floor(f),a=f-k,u=clip.frames[k],v=clip.frames[Math.min(k+1,clip.frames.length-1)];
 return {get:name=>u.p[clip.names.get(name)].clone().lerp(v.p[clip.names.get(name)],a),head:u.head.clone().slerp(v.head,a),sourceFrame:clip.start+f,weight:smooth((clip.frames.length-1-f)/(clip.hz*.16)),preReleaseRate:clip.anchor/clip.hz/releaseTime};
}
function aimChain(first,second,parentQ,start,mid,end,w){
 const inverse=parentQ.clone().invert();
 const upper=unit(mid,start).applyQuaternion(inverse);
 const lower=unit(end,mid).applyQuaternion(inverse);
 const q1=Q().setFromUnitVectors(DOWN,upper);
 const q2=Q().setFromUnitVectors(DOWN,lower.applyQuaternion(q1.clone().invert()));
 first.quaternion.slerp(q1,w);second.quaternion.slerp(q2,w);
}
const LIMIT_M=.12; // diagnostic bound on visual wrist correction, not calibrated
function alignHeldHand(root,anchor){
 const {torso,arms}=root.userData,{sh,el,hand}=arms[0];
 root.updateMatrixWorld(true);
 const before=hand.getWorldPosition(V()),delta=anchor.point.clone().sub(before);
 const correction=Math.min(delta.length(),LIMIT_M/YD);
 const limited=before.clone().add(delta.lengthSq()>0?delta.normalize().multiplyScalar(correction):V());
 const goal=torso.worldToLocal(limited),pole=V(0,-1,0).applyQuaternion(sh.quaternion);
 const s=solveTwoBone(sh.position,goal,pole,el.position.length(),hand.position.length());
 const upper=unit(s.elbow,sh.position),lower=unit(s.end,s.elbow);
 const q1=Q().setFromUnitVectors(DOWN,upper),q2=Q().setFromUnitVectors(DOWN,lower.applyQuaternion(q1.clone().invert()));
 sh.quaternion.copy(q1);el.quaternion.copy(q2);root.updateMatrixWorld(true);
 const after=hand.getWorldPosition(V());
 // If reach clamping/pole flip makes even the bounded request move the hand
 // too far, retain the source pose instead of accepting the correction.
 return {before,after,clamped:s.clamped};
}
export function applyCmuMotion(root,sample,anchor=null,{upperBodyOnly=false}={}){
 if(!sample||sample.weight<=0)return null;
 const {body,torso,arms,legs,headPivot}=root.userData,w=sample.weight,P=sample.get;
 const hipR=diff(P('RightUpLeg'),P('LeftUpLeg'));hipR.y=0;hipR.normalize();
 const bodyQ=orient(hipR,UP),torsoQ=orient(diff(P('RightArm'),P('LeftArm')),diff(P('Spine1'),P('Hips')));
 if(!upperBodyOnly)body.quaternion.slerp(bodyQ,w);
 torso.quaternion.slerp(body.quaternion.clone().invert().multiply(torsoQ),w);
 const upperParent=body.quaternion.clone().multiply(torso.quaternion);
 for(const [i,side] of ['Right','Left'].entries()){
  aimChain(arms[i].sh,arms[i].el,upperParent,P(side+'Arm'),P(side+'ForeArm'),P(side+'Hand'),w);
  if(upperBodyOnly)continue;
  aimChain(legs[i].hip,legs[i].knee,body.quaternion,P(side+'UpLeg'),P(side+'Leg'),P(side+'Foot'),w);
  if(legs[i].foot){
   const forward=unit(P(side+'ToeBase'),P(side+'Foot')),right=forward.clone().cross(UP).normalize();
   if(right.lengthSq()>1e-8){
    const up=right.clone().cross(forward).normalize(),footQ=basis(forward,up,right);
    const parent=body.quaternion.clone().multiply(legs[i].hip.quaternion).multiply(legs[i].knee.quaternion);
    legs[i].foot.quaternion.slerp(parent.invert().multiply(footQ),w);
   }
  }
 }
 if(headPivot)headPivot.quaternion.slerp(upperParent.clone().invert().multiply(sample.head),w);
 // Presentation-only vertical adjustment: minimum shoe corner to turf.
 // No source root translation, no horizontal foot pin or root displacement.
 root.updateMatrixWorld(true);
 let minY=Infinity;
 for(const {foot} of legs)if(foot)for(const x of [-.11,.11])for(const y of [-.03,.03])for(const z of [-.05,.05])minY=Math.min(minY,foot.localToWorld(V(x,y,z)).y);
 if(!upperBodyOnly&&Number.isFinite(minY))body.position.y-=minY;
 root.updateMatrixWorld(true);
 const hand=arms[0].hand,before=hand.getWorldPosition(V());
 let after=before.clone(),clamped=false;
 if(anchor){
  const sh=arms[0].sh,el=arms[0].el,oldSh=sh.quaternion.clone(),oldEl=el.quaternion.clone();
  const result=alignHeldHand(root,anchor);
  if(result.after.distanceTo(before)*YD>LIMIT_M+1e-7||result.after.distanceTo(anchor.point)>before.distanceTo(anchor.point)+1e-8){
   sh.quaternion.copy(oldSh);el.quaternion.copy(oldEl);root.updateMatrixWorld(true);clamped=true;
  }else{after=result.after;clamped=result.clamped;}
 }
 return {mode:'cmu',phase:anchor?.phase??'recorded recovery',source_frame:sample.sourceFrame,pre_release_rate:sample.preReleaseRate,
   before_m:anchor?before.distanceTo(anchor.point)*YD:null,after_m:anchor?after.distanceTo(anchor.point)*YD:null,
   corrected_m:after.distanceTo(before)*YD,clamped,weight:w};
}
