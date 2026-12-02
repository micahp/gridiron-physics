// Presentation adapter for the ordinary autonomous pass record.
// Reads actual release events and packed ownership; does not edit the record.
import * as THREE from './vendor/three.module.js';
import {YD} from '../engine/constants.js';
import {sampleCmuMotion} from './qb-cmu-motion.js';
const cache=new WeakMap(),blocked=new Set([2,3,5,6,7,8,10,11,12,13]);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const HELD_EPS=1e-7;
const isHeld=(f,b)=>f[b+5]>.5&&!blocked.has(f[b+4]);
export function buildLiveQbTrack(rec){
 if(rec?.schema_version!=='gridiron.autonomous-pass.v1'||!rec.frames?.length||!Number.isFinite(rec.hz)||rec.hz<=0||!Number.isFinite(rec.t0)||!Array.isArray(rec.roster)||!Array.isArray(rec.events))return null;
 if(cache.has(rec))return cache.get(rec);
 let track=null;
 const i=rec.roster.findIndex(p=>p.team==='O'&&p.slot==='QB'),id=rec.roster[i]?.id,b=i*6,n=rec.roster.length,B=n*6;
 const events=rec.events.filter(e=>e.type==='throw'&&e.quarterback_id===id);
 if(i>=0&&events.length===1){
  const e=events[0],release=e.t,rf=(release-rec.t0)*rec.hz;
  if(Number.isFinite(rf)&&rf>=1&&rf<rec.frames.length-1){
   // Legacy event may fall between samples or be emitted after the same-tick
   // held sample. Require a witnessed possession transition within one tick.
   let last=Math.min(rec.frames.length-2,Math.floor(rf+HELD_EPS));
   while(last>=0&&!isHeld(rec.frames[last],b)&&rf-last<=1+HELD_EPS)last--;
   const next=last+1;
   if(last>=0&&rf-last<=1+HELD_EPS&&isHeld(rec.frames[last],b)&&rec.frames[next]&&rec.frames[next][b+5]<=.5&&Math.abs(next-rf)<=1+HELD_EPS){
    let first=last;
    while(first>0&&isHeld(rec.frames[first-1],b))first--;
    const start=Math.max(rec.t0+first/rec.hz,release-.7);
    if(release-start>=2/rec.hz){
     const window=rec.frames.slice(Math.max(first,Math.floor((start-rec.t0)*rec.hz)),last+1);
     // Authored presentation guard, not a measured QB mechanic classifier.
     const stationary=window.every(f=>Math.abs(f[b+3])<=.75);
     const end=Math.min(release+.7,rec.t0+(rec.frames.length-1)/rec.hz);
     const f=rec.frames[last];
     if([f[B],f[B+1],f[B+2]].every(Number.isFinite))track={id,index:i,start,release,end,lastHeld:last,stationary,releasePoint:new THREE.Vector3(f[B],f[B+2]/YD,f[B+1]),releaseWitness:'last-held packed sample (not exact launch position)'};
    }
   }
  }
 }
 cache.set(rec,track);return track;
}
export function sampleLiveQb(rec,track,clip,t){
 if(!track||!clip||t<track.start-HELD_EPS||t>track.end+HELD_EPS)return null;
 const fi=clamp((t-rec.t0)*rec.hz,0,rec.frames.length-1),k=Math.floor(fi),b=track.index*6,B=rec.roster.length*6;
 if(blocked.has(rec.frames[k][b+4]))return null;
 const elapsed=Math.max(0,t-track.start),duration=track.release-track.start;
 const pose=sampleCmuMotion(clip,elapsed,duration);if(!pose)return null;
 // Blend at entry only, never move the physics root; the original clip
 // already blends out its follow-through.
 pose.weight*=smooth(elapsed/Math.min(.08,duration*.4));
 let anchor=null;
 if(t<=track.release+HELD_EPS){
  // Use only held-ball samples, never interpolate into an airborne sample.
  const x=Math.min(k,track.lastHeld),y=Math.min(x+1,track.lastHeld);
  if(isHeld(rec.frames[x],b)&&isHeld(rec.frames[y],b)){
   const a=rec.frames[x],g=rec.frames[y],alpha=clamp(fi-x,0,1);
   const point=new THREE.Vector3(a[B],a[B+2]/YD,a[B+1]).lerp(new THREE.Vector3(g[B],g[B+2]/YD,g[B+1]),alpha);
   if(t>=track.release-HELD_EPS)point.copy(track.releasePoint);
   anchor={point,weight:pose.weight,phase:t>=track.release-HELD_EPS?'release sample':'held'};
  }
 }
 return {pose,anchor,upperBodyOnly:!track.stationary};
}
