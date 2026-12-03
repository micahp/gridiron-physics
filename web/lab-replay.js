// Shared physical trace -> Autonomous Playbook Renderer record adapter.
import {YD} from '../engine/constants.js';
import {qbAnimationTrack} from './qb-replay-animation.js';
export function packLabReplay(trace){
 if(trace.kind==='contact'){
  const r=trace.nativeReplay;
  // Real packed record, original event timestamps and pose history. Duplicate
  // only final sample for the renderer's endpoint clamp.
  return {...r,frames:[...r.frames,[...r.frames.at(-1)]]};
 }
 const roster=trace.roster;
 if(!roster?.length||!trace.frames?.length||!Number.isFinite(trace.hz)||trace.hz<=0)throw Error('Invalid lab trace');
 const frames=trace.frames.map(f=>{
  const players=new Map(f.players.map(p=>[p.id,p]));
  const packed=[];
  for(const r of roster){
   const p=players.get(r.id);if(!p)throw Error('Missing recorded player '+r.id);
   packed.push(p.p.x/YD,p.p.y/YD,p.h,Math.hypot(p.v.x,p.v.y),p.pose??1,p.hasBall?1:0);
  }
  // Renderer expects horizontal yards, vertical metres. No target steering.
  packed.push(f.ball.x/YD,f.ball.y/YD,f.ball.z,0,0,0);
  if(!packed.every(Number.isFinite))throw Error('Nonfinite replay frame');
  return packed;
 });
 // Renderer clamps just before last frame; duplicate final sample so the last
 // physical sample is reachable, with stable pose phase history for all frames.
 frames.push([...frames.at(-1)]);
 const qbAnimation=qbAnimationTrack(trace);
 return {roster,frames,hz:trace.hz,t0:0,qbAnimation,qbCmuEligible:trace.throwProbe?.mechanic==='planted'&&trace.probeResult?.feasible===true&&qbAnimation?.releaseIndex>0};
}
export function labGame(roster=[]){
 return {home:'O',away:'D',teams:{
 O:{id:'O',abbr:'OFF',name:'Offense',short:'OFF',color:'#174e38',alt:'#f3cf4b',logo:''},
 D:{id:'D',abbr:'DEF',name:'Defense',short:'DEF',color:'#18304a',alt:'#e8edf2',logo:''}},
 players:Object.fromEntries(roster.map(p=>[p.id,p]))};
}
