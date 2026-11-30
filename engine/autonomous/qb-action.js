// Research action primitive: body-relative hand/ball path, NOT skeletal
// biomechanics. Tactical intent supplies aim and kind; the action owns
// preparation, physical release eligibility and cancellation. No opponent
// truth or snap-age timer is an input. Live callers supply their existing release adjudicator.
import { AERO,solveLaunch } from '../ball.js';
import { YD } from '../constants.js';
import { syncHeldBall,POSE } from '../world.js';
const length=v=>Math.hypot(v.x,v.y,v.z);
const delta=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const chest=p=>({x:p.r*.6,y:0,z:1.05});
// Explicitly authored initial proxy, not NFL-calibrated durations or reach.
export const QB_ACTION_PROXY=Object.freeze({
 windup:Object.freeze({x:-.16,y:.25,z:1.65}),
 extension:Object.freeze({x:.42,y:.15,z:1.55}),
 preparation_mps:3.5,extension_mps:6,recovery_mps:3.5
});
export function releaseFeasibility(player,ball,aim,{los,direction}){
 const theta=Math.atan2(aim.y-player.p.y,aim.x-player.p.x)-player.h;
 const facing=Math.abs(Math.atan2(Math.sin(theta),Math.cos(theta)))<=Math.PI/2;
 return {controlled:ball.state==='held'&&ball.holder===player&&player.hasBall&&!player.down,
  behind_line:(player.p.x-los)*direction<0,forward:(aim.x-ball.x)*direction>0,facing};
}
export function createQbThrowAction(player,aim,{kind='throw',los,direction}){
 if(!['throw','throwaway','pump_fake'].includes(kind)||![aim.x,aim.y,los].every(Number.isFinite)||![1,-1].includes(direction))throw new TypeError('invalid QB action');
 return {kind,aim:{...aim,z:aim.z??1.5},los,direction,phase:'prepare',hand:chest(player),distance_m:0,released:false,cancel_reason:null};
}
function approach(action,target,speed,dt){
 const d=delta(target,action.hand),n=length(d),step=Math.min(n,speed*dt);
 if(n>1e-9){for(const k of ['x','y','z'])action.hand[k]+=d[k]*step/n;}
 action.distance_m+=step;return n<=speed*dt+1e-9;
}
function poseBall(world,player,action,previous,dt){
 const h=action.hand,c=Math.cos(player.h),s=Math.sin(player.h),b=world.ball;
 // Body-relative path is resolved after locomotion; ball remains owned by
 // the QB. Held point velocity includes actual translation/rotation.
 b.x=player.p.x+c*h.x-s*h.y;b.y=player.p.y+s*h.x+c*h.y;b.z=h.z;
 b.vx=(b.x-previous.x)/dt;b.vy=(b.y-previous.y)/dt;b.vz=(b.z-previous.z)/dt;b.rot=player.h;
}
export function advanceQbThrowAction(world,player,action,dt,{interrupted=false,previousBall,release=null}={}){
 if(!Number.isFinite(dt)||dt<=0||!previousBall)throw new TypeError('action requires actual preceding ball position and elapsed physics time');
 if(['complete','cancelled','released'].includes(action.phase))return action.phase;
 const b=world.ball;
 if(b.state!=='held'||b.holder!==player||!player.hasBall||player.down){
  action.phase='cancelled';action.cancel_reason='lost_control_or_down';return action.phase;
 }
 if(interrupted&&action.phase!=='recover'){
  action.cancel_reason='opposing_contact';action.phase='recover';
  world.event('qb_action_interrupt',{player_id:player.id,reason:action.cancel_reason});
 }
 if(action.phase==='prepare'){
  if(approach(action,QB_ACTION_PROXY.windup,QB_ACTION_PROXY.preparation_mps,dt)){
   action.phase='extend';world.event('qb_action_prepared',{player_id:player.id});
  }
 }else if(action.phase==='extend'){
  if(approach(action,QB_ACTION_PROXY.extension,QB_ACTION_PROXY.extension_mps,dt)){
   action.phase=action.kind==='pump_fake'?'recover':'release_ready';
   if(action.kind==='pump_fake')world.event('qb_pump_fake',{player_id:player.id});
  }
 }else if(action.phase==='recover'){
  if(approach(action,chest(player),QB_ACTION_PROXY.recovery_mps,dt)){
   action.phase=action.cancel_reason?'cancelled':'complete';syncHeldBall(b);return action.phase;
  }
 }
 poseBall(world,player,action,previousBall,dt);
 if(action.phase==='release_ready'){
  const geometry=releaseFeasibility(player,b,action.aim,action);
  if(!Object.values(geometry).every(Boolean)){
   action.cancel_reason='infeasible_release';action.phase='recover';
   world.event('qb_action_interrupt',{player_id:player.id,reason:action.cancel_reason,geometry});return action.phase;
  }
  const from={x:b.x,y:b.y,z:b.z},T=Math.min(1.25,Math.max(.32,Math.hypot(action.aim.x-from.x,action.aim.y-from.y)/(16*YD)));
  // The isolated lab owns a simple flight. The live engine supplies the
  // existing pass/throwaway release path (accuracy, eligibility, contest setup).
  let actual;
  if(release){
   actual=release({from,aim:action.aim,geometry});
   if(!actual){action.cancel_reason='release_rejected';action.phase='recover';
    world.event('qb_action_interrupt',{player_id:player.id,reason:action.cancel_reason});return action.phase;}
   if(b.state!=='air'||b.holder!==null||player.hasBall)throw Error('QB release callback failed ownership transfer');
  }else{
   const flight=solveLaunch(from,action.aim,T,AERO.spiral);
   Object.assign(b,{state:'air',holder:null,...flight});player.hasBall=false;
   actual={aim:action.aim,flight_s:T};
  }
  player.pose=POSE.THROW;
  action.phase='released';action.released=true;
  world.event('qb_action_release',{player_id:player.id,from,aim:actual.aim,flight_s:actual.flight_s,launch_mps:Math.hypot(b.vx,b.vy,b.vz),body_speed_mps:player.speed,path_m:action.distance_m,geometry});
 }
 return action.phase;
}
