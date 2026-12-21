// Shared scrimmage primitives. Facts remain separate from officiating and
// player decisions. No historical outcomes or calibration inputs.
import {YD,BALL_R} from '../constants.js';
import {syncHeldBall} from '../world.js';
import {AERO,solveLaunch} from '../ball.js';
// The existing held-ball chest anchor, expressed in metres. The snap target
// and acquisition envelope refer to the same physical location as World.ballStep.
export function snapChestAnchor(qb){
  return {x:qb.p.x+Math.cos(qb.h)*qb.r*.6,y:qb.p.y+Math.sin(qb.h)*qb.r*.6,z:1.05};
}

/** Capture the pre-integration ball/receiver geometry. No decision reads truth. */
export function snapStepBefore(world,qb){
  if(world.ball.state!=='snap')return null;
  const {x,y,z}=world.ball;
  return {ball:{x,y,z},anchor:snapChestAnchor(qb),time:world.t};
}

/** The center's exchange. Authored proxy, not calibrated: the center holds
 * the ball at the spot in his hands until the snap, then his hands carry it
 * back between his legs. Under center it goes hand to hand into the QB's
 * hands under the center's hips; in shotgun the center lets it go from under
 * his hips as a snap to the QB's chest. The hand path is kept relative to the
 * center's body and his heading at the snap, so the ball moves only with his
 * hands. Times and points are authored (a 0.10 s hand-to-hand exchange,
 * a 0.06 s swing before a shotgun release), not measured.
 * QB hand reach: QB_ACTION_PROXY.extension's horizontal length (.446 m)
 * plus the ball radius. A QB out of that reach when the center's hands
 * arrive leaves the ball with the center for .25 s, then it falls loose. */
export const CENTER_EXCHANGE=Object.freeze({
  // End points are back between the center's legs: his hips sit about .45 m
  // behind his body centre in a three-point stance.
  under_center:Object.freeze({seconds:.10,end:Object.freeze({f:-.45,z:.62})}),
  shotgun:Object.freeze({seconds:.06,end:Object.freeze({f:-.40,z:.42})}),
  qbHandReach:.446+BALL_R,holdLimit:.25,secureMps:3.5,
});
const smoothStep=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
/** Create before the first physics step, after the executor's own held-ball
 * pose hook, which stays in force for every other holder. */
export function createCenterExchange(world,center,qb,{type,flightSeconds,dt}){
  const fx=Math.cos(center.h),fy=Math.sin(center.h);
  const dx=world.ball.x-center.p.x,dy=world.ball.y-center.p.y;
  const ex={type,center,qb,flightSeconds,dt,phase:'set',start:null,fx,fy,hand:null,
    rest:{f:dx*fx+dy*fy,l:-dx*fy+dy*fx,z:world.ball.z}};
  const prior=world.deferHeldBallPose;
  world.deferHeldBallPose=b=>centerExchangePose(ex,world,b)||!!prior?.(b);
  return ex;
}
function handPoint(ex,world){
  const {center:c,fx,fy,rest}=ex;
  let f=rest.f,l=rest.l,z=rest.z;
  if(ex.phase==='swing'||ex.phase==='wait'){
    const end=CENTER_EXCHANGE[ex.type].end;
    const u=smoothStep((world.t+ex.dt-ex.start)/CENTER_EXCHANGE[ex.type].seconds);
    f+=(end.f-rest.f)*u;l-=rest.l*u;z+=(end.z-rest.z)*u;
  }
  return {x:c.p.x+fx*f-fy*l,y:c.p.y+fy*f+fx*l,z};
}
function place(b,dt,{x,y,z},rot){
  Object.assign(b,{vx:(x-b.x)/dt,vy:(y-b.y)/dt,vz:(z-b.z)/dt,x,y,z,rot});
}
function centerExchangePose(ex,world,b){
  if(b.holder===ex.center&&['set','swing','wait'].includes(ex.phase)){
    place(b,ex.dt,handPoint(ex,world),Math.atan2(ex.fy,ex.fx));return true;
  }
  if(ex.phase!=='secure')return false;
  // The QB brings the exchanged ball from under the center to his chest.
  const qb=ex.qb;
  if(b.holder!==qb||qb.down){ex.phase='done';return false;}
  const target={x:Math.cos(qb.h)*qb.r*.6,y:Math.sin(qb.h)*qb.r*.6,z:1.05},h=ex.hand;
  const dx=target.x-h.x,dy=target.y-h.y,dz=target.z-h.z,n=Math.hypot(dx,dy,dz),step=CENTER_EXCHANGE.secureMps*ex.dt;
  if(n<=step+1e-9){ex.phase='done';syncHeldBall(b);return true;}
  h.x+=dx*step/n;h.y+=dy*step/n;h.z+=dz*step/n;
  place(b,ex.dt,{x:qb.p.x+h.x,y:qb.p.y+h.y,z:h.z},qb.h);return true;
}
/** The snap starts: the ball stays in the center's hands. */
export function beginCenterExchange(ex,world){
  ex.phase='swing';ex.start=world.t;
}
/** After each physics step. Returns 'received' (hand to hand, under center),
 * 'released' (shotgun snap in the air), 'loose' or 'pending'. */
export function advanceCenterExchange(ex,world){
  if(!ex||!['swing','wait'].includes(ex.phase))return 'pending';
  const {center:c,qb}=ex,ball=world.ball,spec=CENTER_EXCHANGE[ex.type];
  if(ball.holder!==c||!c.hasBall){ex.phase='done';return 'pending';}
  const elapsed=world.t-ex.start;
  if(elapsed<spec.seconds-1e-9)return 'pending';
  const done=result=>{if(c.ai)c.ai.snapExchangeEndedAt=world.t;return result;};
  if(ex.type==='under_center'){
    const reach=Math.hypot(ball.x-qb.p.x,ball.y-qb.p.y);
    if(!qb.down&&!qb.hasBall&&reach<=CENTER_EXCHANGE.qbHandReach){
      c.hasBall=false;qb.hasBall=true;
      Object.assign(ball,{holder:qb,hand:'chest',state:'held',receivedAt:world.t});
      ex.phase='secure';ex.hand={x:ball.x-qb.p.x,y:ball.y-qb.p.y,z:ball.z};
      world.event('snap_receive',{quarterback_id:qb.id,time:world.t,reception_model:'hand_to_hand_v1',
        reach_m:reach,exchange_seconds:elapsed});
      return done('received');
    }
    ex.phase='wait';
    if(elapsed<spec.seconds+CENTER_EXCHANGE.holdLimit)return 'pending';
    c.hasBall=false;ex.phase='done';
    Object.assign(ball,{holder:null,state:'loose',vx:0,vy:0,vz:0});
    world.event('snap_loose',{reason:'exchange_missed',reach_m:reach,spot_m:{x:ball.x,y:ball.y,z:ball.z}});
    return done('loose');
  }
  c.hasBall=false;ex.phase='done';
  const flight=solveLaunch({x:ball.x,y:ball.y,z:ball.z},snapChestAnchor(qb),ex.flightSeconds,AERO.spiral);
  Object.assign(ball,{state:'snap',holder:null,vx:flight.vx,vy:flight.vy,vz:flight.vz,k:flight.k,snapArrive:world.t+ex.flightSeconds});
  world.event('snap_release',{center_id:c.id,time:world.t,release_m:{x:ball.x,y:ball.y,z:ball.z}});
  return done('released');
}

/** Swept ball-to-moving-chest contact; a timer is never possession evidence.
 * This is the existing chest anchor and ball radius proxy, not articulated hands.
 * An unreceived grounded snap is live loose-ball evidence, not an incompletion.
 */
export function resolvePhysicalSnap(world,qb,before){
  if(!before||world.ball.state!=='snap')return 'pending';
  const ball=world.ball,anchor=snapChestAnchor(qb);
  if(!qb.down&&!world.players.some(p=>p.hasBall)&&ball.holder===null){
    const a=['x','y','z'].map(k=>before.ball[k]-before.anchor[k]);
    const d=['x','y','z'].map((k,i)=>ball[k]-anchor[k]-a[i]);
    const dot=(u,v)=>u.reduce((sum,x,i)=>sum+x*v[i],0);
    const aa=dot(d,d),bb=2*dot(a,d),cc=dot(a,a)-BALL_R*BALL_R;
    const disc=bb*bb-4*aa*cc;
    const fraction=cc<=0?0:aa>0&&disc>=0?(-bb-Math.sqrt(disc))/(2*aa):Infinity;
    if(fraction>=0&&fraction<=1){
      const distance=Math.hypot(...a.map((x,i)=>x+d[i]*fraction));
      const contactTime=before.time+(world.t-before.time)*fraction;
      qb.hasBall=true;
      Object.assign(ball,anchor,{holder:qb,hand:'chest',state:'held',
        vx:qb.v.x,vy:qb.v.y,vz:0,rot:qb.h,receivedAt:contactTime});
      world.event('snap_receive',{quarterback_id:qb.id,time:world.t,
        reception_model:'swept_chest_v1',contact_fraction:fraction,contact_time:contactTime,
        contact_distance_m:distance,contact_radius_m:BALL_R});
      return 'received';
    }
  }
  if(ball.z<=.1&&ball.vz<0){
    ball.state='loose';
    world.event('snap_loose',{reason:'snap_grounded_before_acquisition',
      spot_m:{x:ball.x,y:ball.y,z:ball.z}});
    return 'loose';
  }
  return 'pending';
}

import {pursuitIntercept} from './perception.js';

/** Existing mesh reach, with a single atomic held-ball transition. */
export function transferHeldBall(world,from,to,maxReach=1.28,{syncPose=false}={}){
  if(!from||!to||from===to||from.team!==to.team||from.down||to.down||
    world.ball.state!=='held'||world.ball.holder!==from||!from.hasBall||to.hasBall||
    Math.hypot(from.p.x-to.p.x,from.p.y-to.p.y)>=maxReach)return false;
  if(world.players.some(p=>p!==from&&p.hasBall))throw Error('multiple holders before exchange');
  from.hasBall=false;to.hasBall=true;to.mode='carry';
  Object.assign(world.ball,{holder:to,hand:'carry',state:'held'});
  // Preserve explicit historical v0/split comparisons. New unified path
  // synchronizes the pose before any sensory capture or boundary read.
  if(syncPose)syncHeldBall(world.ball);
  return true;
}

/** Named gap responsibility, not a field coordinate. Read the adjacent
 * offensive bodies through the defender's own delayed observation memory.
 * A single visible boundary supports shoulder leverage; no visible boundary
 * gives no target. Contact clearance follows body radii, not an LOS depth.
 * A/B/C pairs follow the authored offensive alignment (positive local left).
 */
export function observedFrontFit({player,gap,side,direction,get,roleMemory}){
  const [half,letter]=gap.startsWith('backside_')?[-side,gap.slice(-1)]:[side,gap.slice(-1)];
  const slots=half>0?['C','LG','LT']:['C','RG','RT'];
  const index={a:0,b:1,c:2}[letter];
  if(index==null)return null;
  const inner=get('O.'+slots[index]);
  const outer=index<2?get('O.'+slots[index+1]):half===side?get('O.TE'):(get('O.WR3')?.info.group==='TE'?get('O.WR3'):null);
  const read=q=>{const e=roleMemory.read(player,q,'defensive-gap-boundary');return e&&!e.down?{...e,r:q.r}:null;};
  const a=read(inner),b=read(outer),sign=half*direction;
  if(!a&&!b)return null;
  // When the two boundaries cross, the original gap is closed; use one
  // observed shoulder instead of inventing an opening between swapped bodies.
  const paired=a&&b&&(b.position.y-a.position.y)*sign>0;
  let y=paired?(a.position.y+sign*a.r+b.position.y-sign*b.r)/2:
    a?a.position.y+sign*(a.r+player.r):b.position.y-sign*(b.r+player.r);
  const boundaries=paired?[a,b]:[a??b];
  const front=Math.max(...boundaries.map(e=>e.position.x*direction));
  // Single-gap linemen play the gap-side shoulder of an observed adjacent
  // blocker; linebackers read the flow and preserve their own depth until
  // the local runner threatens their fit. No prescribed field depth.
  if(player.info.group==='DL'){
    const key=boundaries.reduce((best,e)=>Math.hypot(e.position.x-player.p.x,e.position.y-player.p.y)<
      Math.hypot(best.position.x-player.p.x,best.position.y-player.p.y)?e:best);
    y=key.position.y+(key===a?sign:-sign)*key.r;
  }
  // Avoid placing our center inside an observed blocker. This is geometric
  // clearance, not a depth or an instruction to stop physical block contact.
  const x=Math.max(...boundaries.map(e=>e.position.x*direction+
    Math.sqrt(Math.max(0,(e.r+player.r)**2-(y-e.position.y)**2))))*direction;
  return {target:{x:player.info.group==='LB'?player.p.x:x,y},front:front*direction,source:paired?'observed_pair':'observed_shoulder',
    boundary_ids:boundaries.map(e=>e.id),observed_at:Math.min(...boundaries.map(e=>e.observedAt)),
    lateral_min:paired?Math.min(a.position.y,b.position.y):y-player.r,
    lateral_max:paired?Math.max(a.position.y,b.position.y):y+player.r};
}

/** Pursue a locally recognized runner whose projected path crosses the
 * observed gap or has cleared its moving front. No fixed lateral lane or
 * depth is a decision input. The stationary-carrier safeguard is retained.
 */
export function observedFrontThreat({fit,projected,velocity,direction,los}){
  if(velocity.x*direction<=.35*YD)return true;
  if(!fit)return (projected.x/YD-los)*direction>=0;
  return (projected.x-fit.front)*direction>=0||
    projected.y>=fit.lateral_min&&projected.y<=fit.lateral_max;
}

/** Front gap fit, both executors: pursue the observed runner when his
 * projected path (yards past the line, lateral yards from the ball) is past
 * the line or within 1.12 yd of the fit's own gap; otherwise hold the gap.
 * A runner still behind the line who is not advancing toward it (forward
 * speed within the visible run cue's 0.35 yd/s) threatens no gap, so the
 * fit attacks him instead of holding the landmark (2026-12-12: a stationary
 * human carrier stalled the play into the no-progress watchdog). */
export function frontFitPursues({forward,lateral,gap,forwardSpeedYds}){
  return forward>=0||Math.abs(lateral-gap)<=1.12||forward<0&&forwardSpeedYds<=.35;
}

/** After a runner clears the first level, fixed outside offsets cannot
 * finish a tackle. Intercept from an independently delivered estimate.
 * Hold leverage while the runner is still behind/near the LOS. */
export function runPursuitTarget({position,speed,estimate,los,direction,leverageTarget,initialFraction,allowEarly=false,lead=1}){
  const f=(estimate.position.x/YD-los)*direction;
  if(f<3&&!allowEarly)return {target:leverageTarget,fraction:initialFraction,phase:'gap_or_leverage'};
  const intercept=pursuitIntercept(position,speed*.98,estimate,undefined,lead);
  return {target:intercept.target,fraction:.98,phase:'open_field_intercept',lead_seconds:intercept.seconds,
    reachable:intercept.reachableWithinHorizon};
}

/** Receiver obstruction is not synonymous with body overlap.
 * Use physical contact facts, not inferred private intentions.
 * This remains a limited body-contact DPI proxy; grabbing, arm bars,
 * early hand contact and playing the ball are not fully modeled. */
export function receiverRestrictionFact(receiver,defender,fact){
  if(!fact||fact.closing_mps<=2.5)return null;
  const rv=receiver.id===fact.a?fact.a_before:receiver.id===fact.b?fact.b_before:null;
  const dv=defender.id===fact.a?fact.a_before:defender.id===fact.b?fact.b_before:null;
  const after=receiver.id===fact.a?fact.a_after:receiver.id===fact.b?fact.b_after:null;
  if(!rv||!dv||!after)return null;
  const n=receiver.id===fact.a?{x:fact.normal.x,y:fact.normal.y}:{x:-fact.normal.x,y:-fact.normal.y};
  const incoming=-(dv.x*n.x+dv.y*n.y);
  const receiverToward=rv.x*n.x+rv.y*n.y;
  const speed=Math.hypot(rv.x,rv.y);
  const lost=speed>1e-6?((rv.x-after.x)*rv.x+(rv.y-after.y)*rv.y)/speed:0;
  const velocityChange=Math.hypot(after.x-rv.x,after.y-rv.y);
  // Require the defender to initiate material displacement, not simply be
  // present where a receiver runs. Authored physical proxies, not fitted rates.
  if(incoming<=Math.max(.5,receiverToward)||velocityChange<.8||
      (lost<.5&&velocityChange<1.5))return null;
  return {closing_mps:fact.closing_mps,defender_incoming_mps:incoming,
    receiver_incoming_mps:receiverToward,receiver_speed_loss_mps:lost,receiver_velocity_change_mps:velocityChange};
}

/** Observations of a player and the ball must agree before a coverage
 * controller treats the player as carrying. No unobserved coordinates. */
export function carriedBallObservation(player,ball){
  if(!player||!ball||player.down||ball.z<.25||ball.z>1.85)return false;
  return Math.hypot(player.position.x-ball.position.x,player.position.y-ball.position.y)<=.8 &&
    Math.hypot(player.velocity.x-ball.velocity.x,player.velocity.y-ball.velocity.y)<=2.0 &&
    Math.abs(player.observedAt-ball.observedAt)<=.15;
}

// World.engage(a,b) records the initiating blocker as a, regardless of snap
// team. Keep return blocks out of original play protection/run-block facts.
export function recordReturnBlock(world,a,b){
  const link=world.engagements.find(e=>e.a===a&&e.b===b);
  if(!link||link.returnEscort)return false;
  link.returnEscort=true;
  world.event('return_block_engage',{blocker_id:a.id,opponent_id:b.id,blocker_team:a.team});
  return true;
}
export function recordReturnBlockRelease(world,link,shedder){
  if(!link?.returnEscort||!world.engagements.includes(link))return false;
  world.event('return_block_release',{blocker_id:link.a.id,opponent_id:link.b.id,
    blocker_team:link.a.team,by:shedder?.id??null});
  return true;
}

/** Read relative motion before a collision impulse changes it; reach-only
 * opportunities use current motion. Units are metres and seconds. */
export function tackleContactKinematics(defender,carrier,fact=null){
 const before=p=>fact?(p.id===fact.a?fact.a_before:p.id===fact.b?fact.b_before:null):null;
 const dv=before(defender)??defender.v,cv=before(carrier)??carrier.v;
 const dx=carrier.p.x-defender.p.x,dy=carrier.p.y-defender.p.y,d=Math.hypot(dx,dy);
 const rx=dv.x-cv.x,ry=dv.y-cv.y;
 return {relative_mps:Math.hypot(rx,ry),closing_mps:fact?.closing_mps??Math.max(0,d>1e-9?(rx*dx+ry*dy)/d:0),preimpact:!!(before(defender)&&before(carrier))};
}

// Combination (double-team) blocking, shared by both executors. Two adjacent
// blockers must be declared partners in the call: two zone blockers, or two
// with named targets (Power O), who double the target of one of them. Neither
// the second contact nor the climb to the next level is ever prescribed.
const LINE_ORDER=['LT','LG','C','RG','RT'];
export function canCombineBlock(world,blocker,defender,{task,track}){
  const partner=defender?.engaged;
  const own=task(blocker),other=partner?.team==='O'?task(partner):null;
  const named=own?.kind==='block'&&other?.kind==='block'&&[own.target_slot,other.target_slot].includes(defender?.slot);
  return blocker.info.group==='OL'&&defender?.info.group==='DL'&&partner?.info.group==='OL'&&
    (named||own?.kind==='zone_block'&&other?.kind==='zone_block')&&
    own.combination_with===partner.slot&&other.combination_with===blocker.slot&&
    Math.abs(LINE_ORDER.indexOf(blocker.slot)-LINE_ORDER.indexOf(partner.slot))===1&&
    (named||Math.abs(track(blocker)-track(partner))<=2.3)&&
    world.engagements.filter(e=>e.b===defender).length===1;
}
// The backside partner may climb once the teammate has an established grip and
// a linebacker he has observed enters his track. With named targets the one
// whose own target is the linebacker climbs to him.
export function combinationClimb(world,blocker,{track,side,observed,local,distance,named=null}){
  const defender=blocker.engaged;
  if(defender?.info.group!=='DL')return null;
  const links=world.engagements.filter(e=>e.b===defender);
  const engagement=links.find(e=>e.a===blocker),partner=links.find(e=>e.a!==blocker)?.a;
  if(!engagement||!partner||(named?named===defender.slot:side*(track(blocker)-track(partner))>=0)||world.t-engagement.t0<.18)return null;
  const second=observed().filter(({player,estimate})=>{
    const {f,l}=local(estimate.position);
    if(named)return player.slot===named&&f>=.5&&f<=6;
    return f>=.5&&f<=6&&Math.abs(l-track(blocker))<=2.3;
  }).sort((a,b)=>distance(a.estimate.position)-distance(b.estimate.position)||a.player.id.localeCompare(b.player.id))[0];
  return second?{engagement,partner,target:second.player,estimate:second.estimate}:null;
}
