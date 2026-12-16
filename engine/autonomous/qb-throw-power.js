// Authored arm-capacity hypothesis, not calibrated NFL coefficients.
import { AERO, flyStep, solveLaunch } from '../ball.js';
export function throwSpeedLimit(rating) {
  if (!Number.isFinite(rating)||rating<1||rating>99)throw new RangeError('THP must be from 1 to 99');
  return 18 + 9*(rating-1)/98;
}
export function launchSpeed(v){return Math.hypot(v.vx,v.vy,v.vz);}
export function positionAt(from,velocity,time){
  const b={...from,...velocity},n=Math.max(1,Math.round(time*240));
  for(let i=0;i<n;i++)flyStep(b,time/n,velocity.k);
  return {x:b.x,y:b.y,z:b.z};
}
function solveVerified(from,to,flight){
  const velocity=solveLaunch(from,to,flight,AERO.spiral);
  if(!Number.isFinite(launchSpeed(velocity)))return null;
  const a=positionAt(from,velocity,flight);
  if(!Number.isFinite(a.x+a.y+a.z)||Math.hypot(a.x-to.x,a.y-to.y,a.z-to.z)>.05)return null;
  return velocity;
}
// Prefer a drive throw below max effort; consider full capacity if no
// preferred-speed trajectory is reachable. predict(seconds) is the same
// anticipation the quarterback already uses; no future live player position.
export function planRatedPass({from,predict,rating,height=1.5}){
  const limit=throwSpeedLimit(rating),preferred=limit*.90;
  let fallback=null;
  for(let flight=.32;flight<=3.6+1e-9;flight+=.04){
    const aim={...predict(flight),z:height};
    // The ball cannot average more than its release speed.
    if(Math.hypot(aim.x-from.x,aim.y-from.y)/flight>limit)continue;
    const launch=solveVerified(from,aim,flight);
    if(!launch)continue;
    const speed=launchSpeed(launch);
    if(speed>limit+1e-8)continue;
    const plan={aim,flight,launch,speed,limit};
    if(speed<=preferred+1e-8)return plan;
    fallback??=plan;
  }
  return fallback;
}
// THA error may require more arm than the QB has. Limit the real release,
// not the result: the ball follows its own trajectory even when it misses.
export function ratedRelease(from,to,flight,rating){
  const limit=throwSpeedLimit(rating),requested=solveVerified(from,to,flight);
  if(!requested)return null;
  const requestedSpeed=launchSpeed(requested),scale=Math.min(1,limit/requestedSpeed);
  const launch={...requested,vx:requested.vx*scale,vy:requested.vy*scale,vz:requested.vz*scale};
  return {launch,limit,requestedSpeed,speed:launchSpeed(launch),limited:scale<1,
    arrival:positionAt(from,launch,flight)};
}
