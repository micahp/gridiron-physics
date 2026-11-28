// Shared scrimmage primitives. Facts remain separate from officiating and
// player decisions. No historical outcomes or calibration inputs.
import {YD} from '../constants.js';
import {pursuitIntercept} from './perception.js';

/** Existing mesh reach, with a single atomic held-ball transition. */
export function transferHeldBall(world,from,to,maxReach=1.28){
  if(!from||!to||from===to||from.team!==to.team||from.down||to.down||
    world.ball.state!=='held'||world.ball.holder!==from||!from.hasBall||to.hasBall||
    Math.hypot(from.p.x-to.p.x,from.p.y-to.p.y)>=maxReach)return false;
  if(world.players.some(p=>p!==from&&p.hasBall))throw Error('multiple holders before exchange');
  from.hasBall=false;to.hasBall=true;to.mode='carry';
  Object.assign(world.ball,{holder:to,hand:'carry',state:'held'});
  return true;
}

/** After a runner clears the first level, fixed outside offsets cannot
 * finish a tackle. Intercept from an independently delivered estimate.
 * Hold leverage while the runner is still behind/near the LOS. */
export function runPursuitTarget({position,speed,estimate,los,direction,leverageTarget,initialFraction}){
  const f=(estimate.position.x/YD-los)*direction;
  if(f<3)return {target:leverageTarget,fraction:initialFraction,phase:'gap_or_leverage'};
  const intercept=pursuitIntercept(position,speed*.98,estimate);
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
