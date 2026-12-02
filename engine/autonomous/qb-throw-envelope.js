// Experimental isolated throw envelope; never called by live play policy.
import { AERO, solveLaunch, flyStep } from '../ball.js';
export const MECHANICS = ['planted','on_run','back_foot'];
export const TRAJECTORIES = ['bullet','touch','lob'];
// The two power endpoints reproduce the prior experimental release-speed witnesses,
// not measured NFL maxima. Retention factors are explicit, uncalibrated research arms.
export const POWER_PROBES = [30,95];
export const RETENTION = {planted:1,on_run:.90,back_foot:.80};
const bands = {bullet:[-10,15,8],touch:[15,32,23],lob:[32,65,43]};
export function powerLimit(thp) {
 if(!Number.isFinite(thp)||thp<0||thp>99)throw Error('THP must be 0..99');
 return 17.50+(thp-30)*(23.73-17.50)/65;
}
export function validateProbe(p) {
 if(!MECHANICS.includes(p.mechanic)||!TRAJECTORIES.includes(p.trajectory)||
    !Number.isFinite(p.distanceYd)||p.distanceYd<5||p.distanceYd>45||
    !['control','candidate'].includes(p.arm))throw Error('invalid throw probe');
 powerLimit(p.thp);
}
export function findThrowLaunch(from,aim,bodyVelocity,probe,hz) {
 validateProbe(probe);
 const [lo,hi,nominal]=bands[probe.trajectory], cap=powerLimit(probe.thp)*(probe.arm==='control'?1:RETENTION[probe.mechanic]);
 let best=null,minRequired=Infinity, examined=0;
 // Quantize requested arrival time to actual World ticks. Search rather than
 // forcing a trajectory that exceeds the allowed release power.
 for(let tick=Math.ceil(.15*hz);tick<=5*hz;tick+=Math.max(1,Math.round(.025*hz))){
  const T=tick/hz, launch=solveLaunch(from,aim,T,AERO.spiral);
  const speed=Math.hypot(launch.vx,launch.vy,launch.vz);
  const relativeSpeed=Math.hypot(launch.vx-bodyVelocity.x,launch.vy-bodyVelocity.y,launch.vz);
  const angle=Math.atan2(launch.vz,Math.hypot(launch.vx,launch.vy))*180/Math.PI;
  if(!Number.isFinite(relativeSpeed)||angle<lo||angle>=hi)continue;
  examined++;minRequired=Math.min(minRequired,relativeSpeed);
  if(relativeSpeed>cap+1e-9)continue;
  // Verify with actual shared integrator at requested physics rate.
  const b={...from,...launch};
  let apex=b.z,grounded=false;
  for(let i=0;i<tick;i++){flyStep(b,1/hz,launch.k);apex=Math.max(apex,b.z);if(b.z<=.1){grounded=true;break;}}
  const error=Math.hypot(b.x-aim.x,b.y-aim.y,b.z-aim.z);
  if(grounded||!Number.isFinite(error)||error>.6)continue;
  const cost=Math.abs(angle-nominal);
  if(!best||cost<best.cost)best={launch,flight_s:T,launch_mps:speed,relative_mps:relativeSpeed,angle_deg:angle,apex_m:apex,solver_error_m:error,cost};
 }
 return {feasible:!!best,cap_mps:cap,min_required_mps:Number.isFinite(minRequired)?minRequired:null,examined,...(best??{})};
}
