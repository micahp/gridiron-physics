// Shared scrimmage primitives. Facts remain separate from officiating and
// player decisions. No historical outcomes or calibration inputs.
import {YD,BALL_R} from '../constants.js';
import {syncHeldBall} from '../world.js';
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
