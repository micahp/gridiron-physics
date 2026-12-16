// Research candidate: observer-owned possession hypotheses, never actual
// holder, carrier, play call, throw target, or referee state.
import {G,YD} from '../constants.js';
import {AERO,dragK,flyStep} from '../ball.js';
import {carriedBallObservation} from './scrimmage-mechanics.js';
export function inferPossession({ball,candidates,prior=null,now,los,direction,rawBall=ball,self=null}){
 const unknown={kind:'unknown',observedAt:ball?.observedAt??null};
 if(!ball||!Number.isFinite(ball.observedAt)||now-ball.observedAt>.5)return unknown;
 // A carried ball must share a coherent, delivered body observation.
 // Compare co-temporal capture-time evidence. Extrapolation is useful
 // for steering, but cannot establish who held the ball at capture.
 const separation=c=>Math.hypot((c.raw??c.estimate).position.x-rawBall.position.x,(c.raw??c.estimate).position.y-rawBall.position.y);
 // The center's hands are on the ball at the spot and through the snap
 // exchange, below carrying height and moving with his hands: seen at the
 // same instant within his reach, it is his ball, not a loose one.
 const centerHands=c=>c.team==='O'&&c.slot==='C'&&rawBall.z<.25&&!(c.raw??c.estimate).down
   &&separation(c)<=.8;
 const matches=candidates.filter(c=>Math.abs((c.raw??c.estimate).observedAt-rawBall.observedAt)<=1e-8
   &&(centerHands(c)||Math.abs(rawBall.vz)<=.2&&carriedBallObservation(c.raw??c.estimate,rawBall)))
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
 // The center feels the ball in his own hands (self state): to him it is
 // held, as a carried ball is to its carrier, not loose.
 if(rawBall.z<=.24&&self?.team==='O'&&self.slot==='C'&&rawBall.observedAt<=self.heldUntil+1e-9)return unknown;
 // The same ball look that placed it in the center's hands, read again
 // beside newer looks at the bodies, is no new evidence: it stays his.
 if(rawBall.z<=.24&&prior?.team==='O'&&prior.slot==='C'&&Math.abs(prior.observedAt-ball.observedAt)<=1e-9)return prior;
 if(rawBall.z<=.24)return {kind:'loose',observedAt:ball.observedAt,ball};
 // Ball away from coherent body motion. Distinguish ambiguous low slow
 // ball from a clearly moving airborne trajectory.
 if(rawBall.z>1.85||Math.abs(rawBall.vz)>2||Math.hypot(rawBall.velocity.x,rawBall.velocity.y)>9)
  return {kind:'flight',observedAt:ball.observedAt,ball};
 return unknown;
}
// The act of catching. An observer who saw the ball in flight can see three
// things in his own delivered samples: the path breaks at a body within arm
// reach, the ball then stays with that same body, and it is held up: it does
// not gain the downward speed that gravity gives a free ball. A deflection,
// drop or bobble fails the last part. No possession state is read.
const ARM_REACH_M=1.15*YD, MAX_LOOK_GAP_S=.25;
// Movement of a ball in the hands relative to the body that holds it.
const IN_HANDS_MPS=7;
// How far a look must differ from free flight to show that something acted on
// the ball. Both exceed the drag and spin error over one look.
const OFF_PATH_M=.15, OFF_PATH_MPS=2;
const SPIRAL_DRAG=dragK(AERO.spiral);
const airborne=b=>b.z>1.85||Math.abs(b.vz)>2||Math.hypot(b.velocity.x,b.velocity.y)>9;
function leftFreeFlight(from,to){
 const seconds=to.observedAt-from.observedAt,steps=Math.max(1,Math.round(seconds*120));
 const b={x:from.position.x,y:from.position.y,z:from.z,vx:from.velocity.x,vy:from.velocity.y,vz:from.vz};
 for(let i=0;i<steps;i++)flyStep(b,seconds/steps,SPIRAL_DRAG);
 return Math.hypot(b.x-to.position.x,b.y-to.position.y,b.z-to.z)>OFF_PATH_M
   ||Math.hypot(b.vx-to.velocity.x,b.vy-to.velocity.y,b.vz-to.vz)>OFF_PATH_MPS;
}
// A free ball gains G*dt of downward speed between two looks. Less than half
// of that means something carries it.
const heldUp=(from,to)=>to.vz-from.vz>-.5*G*(to.observedAt-from.observedAt);
export function observeAcquisition({rawBall,candidates,prior=null}){
 if(!rawBall)return prior;
 if(prior?.ball&&rawBall.observedAt<=prior.ball.observedAt+1e-9)return prior;
 const seen={ball:rawBall,contact:null,inHands:null,flown:false,at:null,distance:null,settled:null,free:false,slow:false};
 const last=prior?.ball;
 if(rawBall.z<=.24)return seen;
 const recent=last&&rawBall.observedAt-last.observedAt<=MAX_LOOK_GAP_S;
 const offPath=!!recent&&leftFreeFlight(last,rawBall);
 seen.free=!!recent&&!offPath;
 seen.flown=!!recent&&(!!prior.flown||airborne(last));
 const near=candidates.map(c=>({c,d:Math.hypot(c.raw.position.x-rawBall.position.x,c.raw.position.y-rawBall.position.y)}))
  .filter(({c,d})=>!c.raw.down&&Math.abs(c.raw.observedAt-rawBall.observedAt)<=1e-8&&d<=ARM_REACH_M)
  .sort((a,b)=>a.d-b.d||a.c.id.localeCompare(b.c.id));
 // Two bodies equally close: the observer cannot tell whose hands these are.
 if(!near.length||near[1]&&near[1].d-near[0].d<.15)return seen;
 // Nor when a body he saw a moment ago, carried on to this look, would be as
 // close: the stale look does not show it, but it does not rule it out.
 const hidden=candidates.some(c=>{
  const age=rawBall.observedAt-c.raw.observedAt;
  return c!==near[0].c&&!c.raw.down&&age>1e-8&&age<=MAX_LOOK_GAP_S&&Math.hypot(c.raw.position.x+c.raw.velocity.x*age-rawBall.position.x,
   c.raw.position.y+c.raw.velocity.y*age-rawBall.position.y)-near[0].d<.15;
 });
 if(hidden)return seen;
 const body=near[0].c;seen.at=body.id;seen.distance=near[0].d;
 const moving=Math.hypot(rawBall.velocity.x-body.raw.velocity.x,rawBall.velocity.y-body.raw.velocity.y,rawBall.vz)<=IN_HANDS_MPS;
 seen.slow=moving;
 if(!recent)return seen;
 // The catch is over once the ball is seen at rest on the body. From then on
 // only the ordinary carried-ball rule speaks, so a fumble is seen as soon.
 if(Math.abs(rawBall.vz)<=.2&&carriedBallObservation(body.raw,rawBall))seen.settled=body.id;
 if(prior.settled===body.id)return {...seen,flown:false,settled:body.id};
 if(prior.contact?.id===body.id){
  // Held up but still moving fast in the hands: wait for the next look.
  // A ball that moves away from the body is leaving the hands.
  if(heldUp(last,rawBall)&&near[0].d<=prior.distance+.15){seen.contact=prior.contact;if(moving)seen.inHands=body.id;}
 }else if(prior.at===body.id&&prior.slow&&!prior.free&&airborne(last)&&offPath
   &&Math.abs(rawBall.vz)<=.2&&carriedBallObservation(body.raw,rawBall)){
  // First look: the ball slow and high at this body. Second: settled with him.
  // A first look that was seen to be free flight came before the catch.
  seen.contact={id:body.id,observedAt:rawBall.observedAt};seen.inHands=body.id;
 }else if(seen.flown&&offPath)seen.contact={id:body.id,observedAt:rawBall.observedAt};
 return seen;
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
  let known=inferPossession({ball:rawBall?ball:null,rawBall,candidates,prior,now:now(),los,direction,
   self:{team:p.team,slot:p.slot,heldUntil:p.hasBall?Infinity:p.ai?.snapExchangeEndedAt??-Infinity}});
  const acquisition=observeAcquisition({rawBall,candidates,prior:prior?.acquisition});
  // He feels a ball in his own hands (the snap he just caught): it is not
  // another player's catch, however close that player stands.
  const catcher=!p.hasBall&&acquisition?.inHands&&now()-acquisition.ball.observedAt<=.5?candidates.find(c=>c.id===acquisition.inHands):null;
  // Same two-look rule as a carried ball, with the look at the hands counted.
  if(catcher&&known.kind!=='carrier'&&known.kind!=='pocket'){
   const pocket=catcher.team==='O'&&(catcher.slot==='C'||catcher.slot==='QB'&&(catcher.estimate.position.x/YD-los)*direction<0);
   known={kind:pocket?'pocket':'carrier',candidateId:catcher.id,team:catcher.team,slot:catcher.slot,
    estimate:catcher.estimate,observedAt:ball.observedAt,confirmed:true,ball,evidence:'acquisition'};
  }
  const events=retainEvents(prior,known,direction);
  // A ball seen at the same instant as the last carrier's body, but not with
  // him, contradicts that possession until a new carrier is confirmed.
  const held=events.possession;
  if(held&&rawBall&&events.latest?.kind==='possession'){
   const body=candidates.find(c=>c.id===held.candidateId);
   if(body&&Math.abs(body.raw.observedAt-rawBall.observedAt)<=1e-8&&!carriedBallObservation(body.raw,rawBall)&&acquisition?.inHands!==body.id)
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
  // A recognized possession ends this flight; a later exchange is not a catch.
  known={...known,events,acquisition:acquisition&&(known.kind==='carrier'||known.kind==='pocket')?{...acquisition,flown:false}:acquisition};
  state.set(p.id,known);
  audit?.({player_id:p.id,kind:known.kind,carrier_id:known.kind==='carrier'?known.candidateId:null,
    candidate_id:known.candidateId??null,team:known.team??null,observed_at_s:known.observedAt,
    retained:known.retained??false,evidence:known.evidence??null,tracked_at_s:known.trackedAt??null,estimate:known.estimate??null,ball:known.ball??null,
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
