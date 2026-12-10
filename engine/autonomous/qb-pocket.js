// Authored spatial QB controller. Only own pose and delivered opponent
// estimates enter these functions. No world roster, opposing assignments,
// actual defender coordinates, play age, or future outcomes.
import {YD} from '../constants.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const lead=e=>({x:e.position.x+e.velocity.x*.35,y:e.position.y+e.velocity.y*.35});
export function perceivedPressure(position,observations,touch=false){
 const threats=observations.filter(e=>e&&!e.down&&e.confidence>.12)
  .map(e=>({id:e.id,position:e.position,velocity:e.velocity,observedAt:e.observedAt,
    confidence:e.confidence,distance:Math.min(dist(position,e.position),dist(position,lead(e)))/YD}))
  .sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));
 const nearest=threats[0]??null;
 if(touch)return {level:'contact',distance:.65,nearest,source:'own_contact',threats};
 if(nearest&&nearest.distance<=2.4)return {level:'nearby',distance:Math.max(.65,nearest.distance),nearest,source:'delivered_memory',threats};
 return {level:'none',distance:4.5,nearest,source:nearest?'delivered_memory':'no_delivered_threat',threats};
}
export function pocketLandmark({position,drop,at,direction,pressure}){
 // Closed pocket with no near threat: stop at a stable anchor, not a
 // continuously advancing target. Evaluate spatial alternatives on pressure.
 if(pressure.level==='none')return {target:drop,mode:'drop_or_set'};
 const options=[{target:drop,mode:'hold_depth'},
  {target:at(-5.2,0),mode:'step_up'},
  {target:at(-6,1.8),mode:'slide_left'},
  {target:at(-6,-1.8),mode:'slide_right'}];
 const score=x=>{
  const safety=pressure.threats.length?Math.min(5*YD,...pressure.threats.map(e=>dist(x.target,lead(e)))):0;
  return safety-.35*dist(x.target,position);
 };
 if(!pressure.threats.length)return {target:at(-5.2,0),mode:'step_up_from_contact'};
 return options.sort((a,b)=>score(b)-score(a))[0];
}
export function escapeLandmark({position,at,direction,side,pressure}){
 const n=pressure.nearest;
 // Transform the observed world displacement exactly once into the
 // offense-relative lateral coordinate. Escape away from that side.
 const lateral=n?Math.sign((n.position.y-position.y)*direction):0;
 return at(-3.5,-(lateral||side)*6);
}
