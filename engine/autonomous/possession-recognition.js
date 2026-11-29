// Research candidate: observer-owned possession hypotheses, never actual
// holder, carrier, play call, throw target, or referee state.
import {YD} from '../constants.js';
import {carriedBallObservation} from './scrimmage-mechanics.js';
export function inferPossession({ball,candidates,prior=null,now,los,direction}){
 const unknown={kind:'unknown',observedAt:ball?.observedAt??null};
 if(!ball||!Number.isFinite(ball.observedAt)||now-ball.observedAt>.5)return unknown;
 // A carried ball must share a coherent, delivered body observation.
 const matches=candidates.filter(c=>carriedBallObservation(c.estimate,ball))
  .sort((a,b)=>Math.hypot(a.estimate.position.x-ball.position.x,a.estimate.position.y-ball.position.y)
   -Math.hypot(b.estimate.position.x-ball.position.x,b.estimate.position.y-ball.position.y)||a.id.localeCompare(b.id));
 const best=matches[0];
 // Two distinct ball samples with the same candidate are needed; repeated
 // reads of one cached sample cannot manufacture recognition.
 if(best){
  const ambiguous=matches[1]&&Math.abs(
   Math.hypot(best.estimate.position.x-ball.position.x,best.estimate.position.y-ball.position.y)-
   Math.hypot(matches[1].estimate.position.x-ball.position.x,matches[1].estimate.position.y-ball.position.y))<.15;
  if(ambiguous)return unknown;
  const same=prior?.candidateId===best.id;
  const confirmed=same&&(prior.confirmed||ball.observedAt>prior.observedAt+1e-9);
  const pocket=best.team==='O'&&(best.slot==='C'||best.slot==='QB'&&(best.estimate.position.x/YD-los)*direction<0);
  return {kind:confirmed?(pocket?'pocket':'carrier'):'candidate',candidateId:best.id,team:best.team,slot:best.slot,
    estimate:best.estimate,observedAt:ball.observedAt,confirmed:!!confirmed,ball};
 }
 // Ground proximity is observable; do not infer a fumble from a hidden
 // event. A grounded snap/pass may look loose before the whistle.
 if(ball.z<=.24)return {kind:'loose',observedAt:ball.observedAt,ball};
 // Ball away from coherent body motion. Distinguish ambiguous low slow
 // ball from a clearly moving airborne trajectory.
 if(ball.z>1.85||Math.abs(ball.vz)>2||Math.hypot(ball.velocity.x,ball.velocity.y)>9)
  return {kind:'flight',observedAt:ball.observedAt,ball};
 return unknown;
}
export function createPossessionRecognizer({memory,players,now,los,direction,audit}){
 const state=new Map();
 const recognize=function(p,heading=p.h){
  const options={heading,maxDistance:55*YD};
  const ball=memory.ball(p,'possession-cue-ball',options);
  const prior=state.get(p.id);
  const candidates=ball?memory.players(p,players.filter(q=>q!==p),'possession-cue-body',options)
   .map(({player,estimate})=>({id:player.id,team:player.team,slot:player.slot,estimate})):[];
  let known=inferPossession({ball,candidates,prior,now:now(),los,direction});
  // Retain bounded already-recognized information during occlusion, not
  // live coordinates. A newer contradictory observation revokes the cue.
  if(known.kind==='unknown'&&prior?.kind==='carrier'&&now()-prior.observedAt<=.5&&
      (!ball||ball.observedAt<=prior.observedAt+1e-9))known={...prior,retained:true};
  state.set(p.id,known);
  audit?.({player_id:p.id,kind:known.kind,carrier_id:known.kind==='carrier'?known.candidateId:null,
    candidate_id:known.candidateId??null,team:known.team??null,observed_at_s:known.observedAt,
    retained:!!known.retained,estimate:known.estimate??null,ball:known.ball??null,source:'delivered_visual_geometry'});
  return known;
 };
 recognize.subscribe=(p,heading=p.h)=>{
  const options={heading,maxDistance:55*YD};
  memory.subscribe(p,{id:'role-ball'},'possession-cue-ball',options);
  for(const q of players)if(q!==p)memory.subscribe(p,q,'possession-cue-body',options);
 };
 return recognize;
}
export function possessionRole(observer,knowledge){
 if(knowledge?.kind==='carrier')return knowledge.team===observer.team?'support':'pursuit';
 if(knowledge?.kind==='loose')return 'recover';
 return 'assignment';
}
