// Presentation-only analytic two-bone correction on the existing player rig.
// No engine imports except unit conversion; never writes a physical trace.
import * as THREE from './vendor/three.module.js';
import {YD} from '../engine/constants.js';
const DOWN=new THREE.Vector3(0,-1,0);
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const vector=p=>new THREE.Vector3(p.x/YD,p.z/YD,p.y/YD);

// Store only witnessed action anchors. Do not infer contact on ordinary plays.
export function qbAnimationTrack(trace){
 const qb=trace.roster.find(p=>p.slot==='QB'&&p.team==='O');
 if(!qb||!trace.frames.some(f=>f.hand))return null;
 const release=trace.events?.find(e=>e.type==='qb_action_release'&&e.player_id===qb.id);
 const releaseIndex=release?trace.frames.findIndex(f=>f.t>=release.t-1e-8):-1;
 const samples=trace.frames.map((f,i)=>{
  if(f.ball.state==='held'&&f.ball.holder===qb.id&&f.hand)return {point:{x:f.ball.x,y:f.ball.y,z:f.ball.z},weight:1,phase:f.phase};
  if(releaseIndex<0||i<releaseIndex)return null;
  const first=trace.frames[releaseIndex],dt=f.t-first.t;
  const after=trace.frames[releaseIndex+1]?.ball;
  const v=after?new THREE.Vector3(after.x-release.from.x,after.y-release.from.y,after.z-release.from.z).normalize():new THREE.Vector3();
  // Authored follow-through, rooted to the moving QB. At release exactly use
  // the physical launch point; subsequent frames do not chase the football.
  const progress=smooth(dt/.20),weight=1-smooth((dt-.08)/.24);
  return {point:{x:release.from.x+(f.qb.p.x-first.qb.p.x)+v.x*.16*progress,
    y:release.from.y+(f.qb.p.y-first.qb.p.y)+v.y*.16*progress,
    z:release.from.z+(v.z*.16-.28)*progress},weight,phase:dt<=1e-8?'release':'follow-through'};
 });
 samples.push(samples.at(-1));
 return {id:qb.id,releaseIndex,samples};
}

// Solve in shoulder-parent coordinates. Segment dimensions come from the
// existing rig, not an alternative player model. Elbow flex is bounded;
// when outside the envelope keep residual visible rather than stretching.
export function solveTwoBone(shoulder,goal,pole,l1,l2){
 const axis=goal.clone().sub(shoulder),requested=axis.length();
 if(requested<1e-9)axis.copy(DOWN);else axis.divideScalar(requested);
 // Authored guardrails, not biomechanical measurements.
 const flexMin=5*Math.PI/180,flexMax=155*Math.PI/180;
 const atFlex=f=>Math.sqrt(l1*l1+l2*l2+2*l1*l2*Math.cos(f));
 const distance=Math.max(atFlex(flexMax),Math.min(atFlex(flexMin),requested));
 const bend=pole.clone().addScaledVector(axis,-pole.dot(axis));
 if(bend.lengthSq()<1e-10){
  bend.set(0,1,0).addScaledVector(axis,-axis.y);
  if(bend.lengthSq()<1e-10)bend.set(1,0,0).addScaledVector(axis,-axis.x);
 }
 bend.normalize();
 const along=(l1*l1+distance*distance-l2*l2)/(2*distance);
 const elbow=shoulder.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
 const end=shoulder.clone().addScaledVector(axis,distance);
 return {elbow,end,requested,distance,clamped:Math.abs(distance-requested)>1e-8};
}

export function sampleQbAnimation(rec,id,k,a){
 const tr=rec.qbAnimation;if(!tr||tr.id!==id)return null;
 const x=tr.samples[k],y=tr.samples[Math.min(k+1,tr.samples.length-1)];
 if(!x)return null;
 const point=vector(x.point);
 if(y)point.lerp(vector(y.point),a);
 return {point,weight:x.weight+((y?.weight??0)-x.weight)*a,phase:x.phase};
}

export function applyQbAnimation(root,sample){
 if(!sample||sample.weight<=0)return null;
 const {torso,arms}=root.userData,{sh,el,hand}=arms[0];
 root.updateMatrixWorld(true);
 const before=hand.getWorldPosition(new THREE.Vector3());
 const goal=torso.worldToLocal(sample.point.clone()),l1=el.position.length(),l2=hand.position.length();
 // Prefer elbow out/down, avoiding pole flips during the short windup.
 const solved=solveTwoBone(sh.position,goal,new THREE.Vector3(0,-.45,1),l1,l2);
 const upper=solved.elbow.clone().sub(sh.position).normalize();
 const lower=solved.end.clone().sub(solved.elbow).normalize();
 const q1=new THREE.Quaternion().setFromUnitVectors(DOWN,upper);
 const q2=new THREE.Quaternion().setFromUnitVectors(DOWN,lower.applyQuaternion(q1.clone().invert()));
 sh.quaternion.slerp(q1,sample.weight);el.quaternion.slerp(q2,sample.weight);
 root.updateMatrixWorld(true);
 const actual=hand.getWorldPosition(new THREE.Vector3());
 return {phase:sample.phase,before_m:before.distanceTo(sample.point)*YD,
  after_m:actual.distanceTo(sample.point)*YD,clamped:solved.clamped,weight:sample.weight};
}
