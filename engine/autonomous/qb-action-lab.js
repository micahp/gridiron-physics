// Actual shared World / roster / snap / exchange / flight; isolated scripted
// intent, not an autonomous football policy. No sampled completion or yards.
import {World,Player,syncHeldBall,POSE} from '../world.js';
import {createInsideZoneRoster} from '../autonomous-run.js';
import {YD,MU,G} from '../constants.js';
import {rng} from '../rng.js';
import {AERO,solveLaunch} from '../ball.js';
import {snapChestAnchor,snapStepBefore,resolvePhysicalSnap,transferHeldBall} from './scrimmage-mechanics.js';
import {findThrowLaunch,validateProbe} from './qb-throw-envelope.js';
import {createQbThrowAction,advanceQbThrowAction,QB_ACTION_PROXY} from './qb-action.js';
const assert={ok:(v,message='invalid fixture')=>{if(!v)throw Error(message);}};
export const CASES=['shotgun_snap','under_center_snap','missed_snap','dropback','set_hitch','pocket_slide','instant_throw','prepared_throw','prepared_throwaway','moving_throw','pump_fake','contact_abort','contact_after_release','handoff','play_action_mesh','scramble','slide_proxy'];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const seek=(p,target,f=.8)=>{const dx=target.x-p.p.x,dy=target.y-p.p.y,d=Math.hypot(dx,dy);const v=Math.min(p.vmax*f,Math.sqrt(18*d));return d<.04?{x:0,y:0}:{x:dx*v/d,y:dy*v/d};};
export function runActionLab(name,{hz=120,dir=1,side=1,seed=10000,throwProbe=null}={}){
 assert.ok(CASES.includes(name)&&[60,120,240].includes(hz)&&[1,-1].includes(dir)&&[1,-1].includes(side));
 if(throwProbe){validateProbe(throwProbe);assert.ok(name==='prepared_throw','probe requires prepared_throw');}
 const dt=1/hz,W=new World(rng(seed)),roster=createInsideZoneRoster({seed});
 const at=(f,l)=>({x:(45+dir*f)*YD,y:(26.67+dir*l)*YD}),los=at(0,0).x;
 const add=(role,f,l,team='O')=>{const info=roster.find(p=>p.team===team&&p.slot===role);assert.ok(info,role);const p=W.add(new Player(info,team,role));p.p=at(f,l);p.h=team==='O'?(dir>0?0:Math.PI):(dir>0?Math.PI:0);return p;};
 const snapCase=name.endsWith('_snap'),qb=add('QB',name==='under_center_snap'?-1:-5,0);
 let probeResult=null;
 const probeVelocity=throwProbe?.mechanic==='on_run'?{x:0,y:dir*side*2}:throwProbe?.mechanic==='back_foot'?{x:-dir*2,y:0}:{x:0,y:0};
 if(throwProbe)qb.v={...probeVelocity};
 // The isolated prepared action begins AFTER snap reception, not in a
 // pre-snap three-point stance. Reuse existing upright/retreat pose codes;
 // these describe presentation state, not newly simulated footwork.
 if(['prepared_throw','prepared_throwaway','moving_throw','pump_fake','contact_abort','contact_after_release'].includes(name))qb.pose=throwProbe?.mechanic==='back_foot'?POSE.BACKPEDAL:POSE.RUN;
 let rb,def,action,phase='start',done=false,abort=false,contactTime=null,launch=null,flightEnd=null,target=null,firstReady=null;
 const errors=[],frames=[];let peakSpeed=0,peakAccel=0,maxHandStep=0,maxBallStep=0,priorHand=null;
 const hold=p=>{for(const q of W.players)q.hasBall=q===p;Object.assign(W.ball,{holder:p,state:'held',hand:'chest'});syncHeldBall(W.ball);};
 if(snapCase){
  const c=add('C',0,0);hold(c);const from={...at(0,0),z:.35},to=snapChestAnchor(qb);
  if(name==='missed_snap')to.y+=2*YD;
  const f=solveLaunch(from,to,name==='under_center_snap'?.12:.16,AERO.spiral);
  c.hasBall=false;Object.assign(W.ball,from,f,{holder:null,state:'snap'});W.event('snap',{target_id:qb.id});
 }else hold(qb);
 if(['handoff','play_action_mesh'].includes(name))rb=add('RB',-5,-side*2.5);
 if(['contact_abort','contact_after_release'].includes(name)){
  // Physically distinct pre-release and late-contact controls. No injected
  // contact flag; the live collision callback must supply the evidence.
  def=add('LDE',-5,side*(name==='contact_abort'?1.2:1.8),'D');
  if(name==='contact_abort')def.v={x:0,y:-dir*side*2};
  W.onTouch=(a,b)=>{if([a,b].includes(qb)&&[a,b].includes(def)){abort=true;if(contactTime==null){contactTime=W.t;W.event('qb_contact',{player_id:qb.id,defender_id:def.id,action_phase:action?.phase});}}};
 }
 if(name==='moving_throw')qb.v={x:0,y:dir*side*2};
 if(name==='slide_proxy')qb.v={x:dir*3,y:0};
 if(name==='dropback'||name==='set_hitch')target=at(-7.6,0);
 if(name==='pocket_slide')target=at(-5,side*2);
 if(name==='scramble')target=at(5,side*2);
 if(['prepared_throw','prepared_throwaway','moving_throw','pump_fake','contact_abort','contact_after_release'].includes(name)){
  action=createQbThrowAction(qb,throwProbe?{x:qb.p.x+dir*throwProbe.distanceYd*YD,y:qb.p.y,z:1.5}:{...at(12,side*5),z:1.5},{kind:name==='pump_fake'?'pump_fake':name==='prepared_throwaway'?'throwaway':'throw',los,direction:dir});
  W.event('qb_action_intent',{kind:action.kind,target:action.aim});
 }
 if(name==='instant_throw'){
  // Exact existing launch point convention, same target and flight solver.
  const aim={...at(12,side*5),z:1.5},from={x:W.ball.x,y:W.ball.y,z:1.45};
  const T=Math.min(1.25,Math.max(.32,Math.hypot(aim.x-qb.p.x,aim.y-qb.p.y)/(16*YD)));
  const f=solveLaunch(from,aim,T,AERO.spiral);Object.assign(W.ball,from,f,{state:'air',holder:null});qb.hasBall=false;
  W.event('instant_release',{from,aim,flight_s:T,body_speed_mps:qb.speed,launch_mps:Math.hypot(f.vx,f.vy,f.vz)});
 }
 if(name==='slide_proxy'){qb.down=true;qb.pose=POSE.SLIDE;W.event('slide_proxy_start',{note:'down-body friction only; not legal slide adjudication'});}
 const snapshot=()=>({t:W.t,players:W.players.map(p=>({id:p.id,slot:p.slot,team:p.team,p:{...p.p},v:{...p.v},h:p.h,pose:p.down?POSE.DOWN:p.pose,hasBall:p.hasBall})),phase:action?.phase??phase,qb:{p:{...qb.p},v:{...qb.v},h:qb.h,down:qb.down},rb:rb?{p:{...rb.p},v:{...rb.v}}:null,ball:{x:W.ball.x,y:W.ball.y,z:W.ball.z,state:W.ball.state,holder:W.ball.holder?.id??null},hand:action?{...action.hand}:null});
 frames.push(snapshot());
 for(let tick=0;tick<hz*8&&!done;tick++){
  const before=snapStepBefore(W,qb),old={x:W.ball.x,y:W.ball.y,z:W.ball.z},v={...qb.v};
  W.step(dt,p=>{
   p.dv={x:0,y:0};
   if(p===qb){
    p.face=dir>0?0:Math.PI;
    if(target)p.dv=seek(p,target,name==='scramble'?.95:.8);
    if(name==='moving_throw'&&!action.released)p.dv={x:0,y:dir*side*2};
    if(throwProbe&&!action.released)p.dv={...probeVelocity};
   }else if(p===rb){
    p.dv=seek(p,phase==='fake_run'?at(3,side*1.2):at(-5,-side*.55));
   }else if(p===def)p.dv=seek(p,qb.p);
  });
  if(snapCase){const resolution=resolvePhysicalSnap(W,qb,before);if(resolution!=='pending'){phase=resolution;done=true;}}
  if(action&&!['released','complete','cancelled'].includes(action.phase)){
   advanceQbThrowAction(W,qb,action,dt,{interrupted:abort,previousBall:old,
    release:throwProbe?({from,aim})=>{
     probeResult={...findThrowLaunch(from,aim,qb.v,throwProbe,hz),from,aim,body_velocity_mps:{...qb.v},release_attempt_s:W.t,distance_m:Math.hypot(aim.x-from.x,aim.y-from.y)};
     W.event('qb_throw_probe',{feasible:probeResult.feasible,cap_mps:probeResult.cap_mps,mechanic:throwProbe.mechanic,trajectory:throwProbe.trajectory});
     if(!probeResult.feasible)return null;
     Object.assign(W.ball,probeResult.launch,{state:'air',holder:null});qb.hasBall=false;
     return {aim,flight_s:probeResult.flight_s};
    }:null});
   if(priorHand)maxHandStep=Math.max(maxHandStep,Math.hypot(...['x','y','z'].map(k=>action.hand[k]-priorHand[k])));
   priorHand={...action.hand};
   if(['cancelled','complete'].includes(action.phase))done=true;
  }
  if(rb&&phase==='start'&&distance(qb.p,rb.p)<1.28){
   if(name==='handoff'){
    assert.ok(transferHeldBall(W,qb,rb,1.28,{syncPose:true}));W.event('handoff',{from:qb.id,to:rb.id});phase='exchanged';done=true;
   }else{W.event('play_action_fake',{holder:W.ball.holder?.id,distance_m:distance(qb.p,rb.p)});phase='fake_run';}
  }
  if(phase==='fake_run'&&(rb.p.x-los)*dir>=2*YD)done=true;
  if(target&&distance(qb.p,target)<.16&&qb.speed<.35){
   if(name==='set_hitch'&&phase==='start'){phase='hitch';target=at(-6.8,0);W.event('qb_set',{position:{...qb.p},speed:qb.speed});}
   else{phase='arrived';done=true;W.event('movement_arrived',{position:{...qb.p},speed:qb.speed});}
  }
  if(name==='scramble'&&phase==='start'&&(qb.p.x-los)*dir>=0){phase='crossed_los';W.event('scramble_crossed_los',{position:{...qb.p}});}
  if(name==='slide_proxy'&&qb.speed<.05){phase='stopped';done=true;}
  launch??=W.events.find(e=>['instant_release','qb_action_release'].includes(e.type));
  if(launch&&W.t>=launch.t+launch.flight_s-1e-9){
   flightEnd={t:W.t,error_m:Math.hypot(W.ball.x-launch.aim.x,W.ball.y-launch.aim.y,W.ball.z-launch.aim.z),state:W.ball.state};done=true;
  }
  if(launch&&W.ball.state!=='air'&&!flightEnd){errors.push('flight grounded before target time');done=true;}
  peakSpeed=Math.max(peakSpeed,qb.speed);peakAccel=Math.max(peakAccel,distance(qb.v,v)/dt);
  if(W.ball.state==='held'&&W.ball.holder===qb)maxBallStep=Math.max(maxBallStep,Math.hypot(W.ball.x-old.x,W.ball.y-old.y,W.ball.z-old.z));
  const holders=W.players.filter(p=>p.hasBall);
  if(W.ball.state==='held'?(holders.length!==1||holders[0]!==W.ball.holder):holders.length!==0)errors.push('ownership');
  if(W.players.some(p=>![p.p.x,p.p.y,p.v.x,p.v.y].every(Number.isFinite)))errors.push('nonfinite state');
  if(qb.speed>qb.vmax+1e-7)errors.push('speed cap');
  frames.push(snapshot());
 }
 if(!done)errors.push('time cap');
 if(name==='missed_snap'?phase!=='loose':snapCase&&phase!=='received')errors.push('snap outcome');
 if(name==='handoff'&&W.ball.holder!==rb)errors.push('handoff control');
 if(name==='play_action_mesh'&&(!W.events.some(e=>e.type==='play_action_fake')||W.ball.holder!==qb))errors.push('fake control');
 if(name==='pump_fake'&&(W.ball.holder!==qb||launch||!W.events.some(e=>e.type==='qb_pump_fake')))errors.push('pump fake control');
 if(name==='contact_abort'&&(!abort||launch||action.phase!=='cancelled'||!W.events.some(e=>e.type==='qb_action_interrupt'&&e.reason==='opposing_contact')))errors.push('interrupt failed');
 if(name==='contact_after_release'&&(!launch||contactTime==null||contactTime<launch.t-1e-8||W.events.some(e=>e.type==='qb_action_interrupt')))errors.push('late contact incorrectly changed release');
 if(['instant_throw','prepared_throw','prepared_throwaway','moving_throw','contact_after_release'].includes(name)&&(!throwProbe||probeResult?.feasible)&&(!launch||!flightEnd||flightEnd.error_m>.6))errors.push('flight witness');
 if(throwProbe){
  if(!probeResult)errors.push('missing probe attempt');
  else if(probeResult.feasible){
   if(!launch||probeResult.relative_mps>probeResult.cap_mps+1e-8)errors.push('release envelope');
   if(throwProbe.mechanic==='planted'&&launch?.body_speed_mps>.35)errors.push('planted root moving');
   if(throwProbe.mechanic==='on_run'&&Math.abs(probeResult.body_velocity_mps.y)<1)errors.push('lateral motion absent');
   if(throwProbe.mechanic==='back_foot'&&probeResult.body_velocity_mps.x*dir>=-1)errors.push('retreat motion absent');
  }else if(launch||W.ball.holder!==qb)errors.push('infeasible release or lost possession');
 }
 if(name==='moving_throw'&&!(launch?.body_speed_mps>1))errors.push('moving release');
 if(action&&maxHandStep>QB_ACTION_PROXY.extension_mps*dt+1e-8)errors.push('hand speed cap');
 if(name==='scramble'&&!W.events.some(e=>e.type==='scramble_crossed_los'))errors.push('scramble crossing');
 if(['dropback','set_hitch','pocket_slide','scramble'].includes(name)&&peakAccel>MU*G+1e-6)errors.push('traction bound');
 return {name,hz,dir,side,seed,...(throwProbe?{throwProbe,probeResult}:{}),roster:W.players.map(p=>({...p.info,id:p.id,team:p.team,slot:p.slot})),phase:action?.phase??phase,duration_s:W.t,metrics:{peak_speed_mps:peakSpeed,peak_accel_mps2:peakAccel,displacement_m:distance(qb.p,frames[0].qb.p),max_hand_step_m:maxHandStep,max_held_ball_step_m:maxBallStep,release_s:launch?.t??null,release_speed_mps:launch?.body_speed_mps??null,first_contact_s:contactTime,flight_error_m:flightEnd?.error_m??null},errors:[...new Set(errors)],events:W.events,frames};
}
