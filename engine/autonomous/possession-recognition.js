// Research candidate: observer-owned possession hypotheses, never actual
// holder, carrier, play call, throw target, or referee state.
import {YD} from '../constants.js';
import {carriedBallObservation} from './scrimmage-mechanics.js';
export function inferPossession({ball,candidates,prior=null,now,los,direction,rawBall=ball}){
 const unknown={kind:'unknown',observedAt:ball?.observedAt??null};
 if(!ball||!Number.isFinite(ball.observedAt)||now-ball.observedAt>.5)return unknown;
 // A carried ball must share a coherent, delivered body observation.
 // Compare co-temporal capture-time evidence. Extrapolation is useful
 // for steering, but cannot establish who held the ball at capture.
 const separation=c=>Math.hypot((c.raw??c.estimate).position.x-rawBall.position.x,(c.raw??c.estimate).position.y-rawBall.position.y);
 const matches=candidates.filter(c=>Math.abs((c.raw??c.estimate).observedAt-rawBall.observedAt)<=1e-8
   &&Math.abs(rawBall.vz)<=.2&&carriedBallObservation(c.raw??c.estimate,rawBall))
  .sort((a,b)=>separation(a)-separation(b)||a.id.localeCompare(b.id));
 const best=matches[0];
 // Two distinct ball samples with the same candidate are needed; repeated
 // reads of one cached sample cannot manufacture recognition.
 if(best){
  const ambiguous=matches[1]&&Math.abs(
   separation(best)-separation(matches[1]))<.15;
  if(ambiguous)return unknown;
  const same=prior?.candidateId===best.id;
  const confirmed=same&&(ball.observedAt-prior.observedAt<=.25)&&(prior.confirmed||ball.observedAt>prior.observedAt+1e-9);
  const pocket=best.team==='O'&&(best.slot==='C'||best.slot==='QB'&&(best.estimate.position.x/YD-los)*direction<0);
  return {kind:confirmed?(pocket?'pocket':'carrier'):'candidate',candidateId:best.id,team:best.team,slot:best.slot,
    estimate:best.estimate,observedAt:ball.observedAt,confirmed:!!confirmed,ball};
 }
 // Ground proximity is observable; do not infer a fumble from a hidden
 // event. A grounded snap/pass may look loose before the whistle.
 if(rawBall.z<=.24)return {kind:'loose',observedAt:ball.observedAt,ball};
 // Ball away from coherent body motion. Distinguish ambiguous low slow
 // ball from a clearly moving airborne trajectory.
 if(rawBall.z>1.85||Math.abs(rawBall.vz)>2||Math.hypot(rawBall.velocity.x,rawBall.velocity.y)>9)
  return {kind:'flight',observedAt:ball.observedAt,ball};
 return unknown;
}
export function createPossessionRecognizer({memory,players,now,los,direction,audit}){
 const state=new Map();
 const recognize=function(p,heading=p.h){
  const options={heading,maxDistance:55*YD};
  const ball=memory.ball(p,'possession-cue-ball',options);
  const prior=state.get(p.id);
  const rawBall=ball?memory.deliveredSample(p,'possession-cue-ball','role-ball',ball):null;
  const candidates=rawBall?memory.players(p,players.filter(q=>q!==p),'possession-cue-body',options)
   .map(({player,estimate})=>({id:player.id,team:player.team,slot:player.slot,estimate,raw:memory.deliveredSample(p,'possession-cue-body',player.id,estimate)})).filter(c=>c.raw):[];
  let known=inferPossession({ball:rawBall?ball:null,rawBall,candidates,prior,now:now(),los,direction});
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
