// Stateless spatial facts. No play classification, possession inference,
// scoring, whistle, RNG or AI input. Metres, fractions of one physics step.
import { FIELD_W, YD } from '../constants.js';

function pointAt(a,b,fraction){
  return {x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction,z:(a.z??0)+((b.z??0)-(a.z??0))*fraction};
}
export function planeCrossing(a,b,axis,value,direction,kind,{inclusive=true}={}){
  const delta=b[axis]-a[axis];
  if(!Number.isFinite(delta)||!Number.isFinite(value)||![-1,1].includes(direction)||delta*direction<=0)return null;
  const distance=(b[axis]-value)*direction;
  if(inclusive?distance<0:distance<=0)return null;
  const rawFraction=(value-a[axis])/delta;
  if(rawFraction< -1e-9||rawFraction>1+1e-9)return null;
  // Canonical endpoint fractions: no negative zero or out-of-step epsilon.
  const fraction=Math.max(0,Math.min(1,rawFraction));
  return {kind,axis,plane_m:value,direction,fraction,at:pointAt(a,b,fraction)};
}
export function orderSpatialFacts(facts){
  // Exact coincident observations remain distinct. No rule precedence here.
  return facts.filter(Boolean).sort((a,b)=>a.fraction-b.fraction||a.kind.localeCompare(b.kind)||a.axis.localeCompare(b.axis));
}
export function boundaryCrossings(a,b){
  return orderSpatialFacts([
    planeCrossing(a,b,'y',0,-1,'sideline',{inclusive:false}),
    planeCrossing(a,b,'y',FIELD_W,1,'sideline',{inclusive:false}),
    planeCrossing(a,b,'x',-10*YD,-1,'end_line'),
    planeCrossing(a,b,'x',110*YD,1,'end_line')
  ]);
}
export function goalPlaneCrossings(a,b){
  return orderSpatialFacts([
    planeCrossing(a,b,'x',0,-1,'goal_plane'),
    planeCrossing(a,b,'x',100*YD,1,'goal_plane')
  ]);
}
// Current ground proxy is the engine's existing 0.1-m ball-centre contact.
// The unbounced integrator endpoint is supplied by the caller. Never infer
// ground contact from ball.state or a change of possession.
export function groundCrossing(a,unbounced,{height=.1}={}){
  if(!(a.z>height&&unbounced.z<=height&&unbounced.vz<0))return null;
  return planeCrossing(a,unbounced,'z',height,-1,'ground');
}
export function senseLooseBallSegment(a,b,unbounced,{grounded=false}={}){
  return {boundaries:boundaryCrossings(a,b),ground:grounded?null:groundCrossing(a,unbounced)};
}
// This emits crossings of the ball proxy; it does NOT certify legal feet,
// control, pylon contact, or a touchdown. Those require other physical facts.
export function senseBallPlanes(a,b){
  return orderSpatialFacts([...boundaryCrossings(a,b),...goalPlaneCrossings(a,b)]);
}
