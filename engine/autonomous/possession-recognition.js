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
// Airborne motion is not by itself a pass: a shotgun snap, pitch or lateral
// moves backward, and a loose ball can bounce forward. An airborne ball seen
// moving forward, with no loose ball seen before it, is evidence (not proof)
// that a forward pass has left the passer.
const FORWARD_AIRBORNE_MPS=3;
// Events this observer actually saw during the snap. They outlive the current
// hypothesis, but never make a past possession current by themselves.
function retainEvents(prior,known,direction){
 const events={...(prior?.events??{})};
 if(known.kind==='flight'){
  events.airborne??={observedAt:known.observedAt};
  if(known.ball.velocity.x*direction>=FORWARD_AIRBORNE_MPS)events.forwardAirborne??={observedAt:known.observedAt,afterLoose:!!events.loose};
  events.passEvidence=events.forwardAirborne&&!events.forwardAirborne.afterLoose?events.forwardAirborne:null;
  events.latest={kind:'flight',observedAt:known.observedAt};
 }else if(known.kind==='loose'){events.loose??={observedAt:known.observedAt};events.latest={kind:'loose',observedAt:known.observedAt};}
 else if(known.kind==='carrier'&&!known.retained){
  events.possession={candidateId:known.candidateId,team:known.team,slot:known.slot,observedAt:known.observedAt};
  events.latest={kind:'possession',observedAt:known.observedAt};
 }
 return events;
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
  const events=retainEvents(prior,known,direction);
  // A ball seen at the same instant as the last carrier's body, but not with
  // him, contradicts that possession until a new carrier is confirmed.
  const held=events.possession;
  if(held&&rawBall&&events.latest?.kind==='possession'){
   const body=candidates.find(c=>c.id===held.candidateId);
   if(body&&Math.abs(body.raw.observedAt-rawBall.observedAt)<=1e-8&&!carriedBallObservation(body.raw,rawBall))
    events.latest={kind:'contradiction',observedAt:rawBall.observedAt};
  }
  // Losing the ball track keeps the last observed carrier as the current
  // hypothesis only while his body is still delivered and nothing newer was
  // seen. observedAt stays the possession evidence time; trackedAt is the
  // body sample. Position and identity then decay with ordinary body memory.
  // This replaces the earlier 0.5 s carrier hold: a previous carrier always
  // has a possession event, so that hold could only restore a rejection.
  if(held&&events.latest?.kind==='possession'&&(known.kind==='unknown'||known.kind==='candidate'&&known.candidateId===held.candidateId)){
   const carrier=players.find(q=>q.id===held.candidateId);
   const estimate=carrier&&memory.read(p,carrier,'possession-cue-body',options);
   if(estimate&&!estimate.down)known={kind:'carrier',candidateId:held.candidateId,team:held.team,slot:held.slot,
    estimate,observedAt:held.observedAt,trackedAt:estimate.observedAt,confirmed:true,retained:'identity'};
  }
  known={...known,events};
  state.set(p.id,known);
  audit?.({player_id:p.id,kind:known.kind,carrier_id:known.kind==='carrier'?known.candidateId:null,
    candidate_id:known.candidateId??null,team:known.team??null,observed_at_s:known.observedAt,
    retained:known.retained??false,tracked_at_s:known.trackedAt??null,estimate:known.estimate??null,ball:known.ball??null,
    forward_airborne_at_s:events.forwardAirborne?.observedAt??null,pass_evidence_at_s:events.passEvidence?.observedAt??null,
    airborne_seen_at_s:events.airborne?.observedAt??null,loose_seen_at_s:events.loose?.observedAt??null,
    last_possession_id:events.possession?.candidateId??null,last_possession_observed_at_s:events.possession?.observedAt??null,latest_event:events.latest?.kind??null,source:'delivered_visual_geometry'});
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
