// Independent conservative decision rubric, evaluation only. No controller
// utility, probability of winning, live opponent truth, or play outcome.
// Authored clear-case margins are diagnostic, not calibrated NFL thresholds.
const YD=.9144,EPS=1e-7;
const vec=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
const add=(a,b)=>({x:a.x+b.x,y:a.y+b.y});
const mul=(a,k)=>({x:a.x*k,y:a.y*k});
const dot=(a,b)=>a.x*b.x+a.y*b.y;
const mag=a=>Math.hypot(a.x,a.y);
const dist=(a,b)=>mag(sub(a,b));
const project=(o,t)=>add(o.position,mul(o.velocity,t));
const known=(o,t)=>o&&vec(o.position)&&vec(o.velocity)&&Number.isFinite(o.uncertaintyMeters)&&o.uncertaintyMeters>=0&&Number.isFinite(o.observedAt)&&o.observedAt<=t+EPS&&t-o.observedAt<=.6&&!o.down;
const local=(p,c)=>({f:(p.x/YD-c.situation.yardline_100)*c.situation.offense_direction,l:(p.y/YD-c.situation.ball_lateral_yards)*c.situation.offense_direction});
const verdict=(status,rule,evidence={})=>({status,rule,evidence});
const unknown=(rule,evidence)=>verdict('not_assessable',rule,evidence);
const good=(rule,evidence)=>verdict('reasonable',rule,evidence);
const questionable=(rule,evidence)=>verdict('questionable',rule,evidence);
function segmentDistance(p,a,b){
 const v=sub(b,a),n=dot(v,v);
 return n<EPS?dist(p,a):dist(p,add(a,mul(v,Math.max(0,Math.min(1,dot(sub(p,a),v)/n)))));
}
export function gradeQbChoice({time,position,chosen,receivers,defenders,direction}){
 const rs=receivers.filter(r=>known(r.estimate,time)),ds=defenders.filter(r=>known(r.estimate,time));
 const target=rs.find(r=>r.id===chosen);
 if(!target||!ds.length)return unknown('qb_read_choice',{chosen,reason:!target?'no_fresh_target':'no_observed_coverage'});
 function window(r){
  const o=r.estimate,range=dist(o.position,position);
  if((o.position.x-position.x)*direction<=0)return null;
  const horizons=[.35,.7].map(h=>{
   const end=project(o,h);
   const gaps=ds.map(d=>{const p=project(d.estimate,h),u=o.uncertaintyMeters+d.estimate.uncertaintyMeters;
    return {low:dist(end,p)-u,high:dist(end,p)+u,laneLow:segmentDistance(p,position,end)-u,laneHigh:segmentDistance(p,position,end)+u};});
   return Object.fromEntries(['low','high','laneLow','laneHigh'].map(k=>[k,Math.min(...gaps.map(g=>g[k]))]));
  });
  return {id:r.id,range,horizons};
 }
 const selected=window(target);
 if(!selected)return unknown('qb_read_choice',{chosen,reason:'non_forward_read'});
 const alternatives=rs.filter(r=>r.id!==chosen).map(window).filter(Boolean);
 // Do not condemn a deeper/high-upside throw merely because a checkdown
 // exists. Require a comparable range and clearly separated uncertainty
 // intervals at both horizons. Unknown defenders are never counted as clear.
 const cleaner=alternatives.filter(a=>a.range<=selected.range+YD&&a.range>=selected.range-5*YD&&
  a.horizons.every((h,i)=>h.low>3*YD&&h.laneLow>2*YD&&selected.horizons[i].high<2*YD&&selected.horizons[i].laneHigh<2*YD));
 const evidence={chosen,selected,alternatives};
 if(cleaner.length)return questionable('qb_read_choice',{...evidence,reason:'cleaner_comparable_observed_window',cleaner:cleaner.map(a=>a.id)});
 if(alternatives.length&&selected.horizons.every(h=>h.low>2*YD&&h.laneLow>YD))return good('qb_read_choice',{...evidence,reason:'clear_relative_to_observed_defenders'});
 return unknown('qb_read_choice',{...evidence,reason:'uncertain_tradeoff'});
}
export function gradeApproach(position,command,target,rule){
 if(!vec(position)||!vec(command)||!vec(target))return unknown(rule,{reason:'missing_geometry'});
 const delta=sub(target,position),d=mag(delta),v=mag(command);
 if(d<.25)return good(rule,{distance_m:d,reason:'already_at_objective'});
 if(v<.1)return unknown(rule,{distance_m:d,reason:'hold_or_wait'});
 const cosine=dot(delta,command)/(d*v);
 return cosine<-.25?questionable(rule,{distance_m:d,cosine}):cosine>.25?good(rule,{distance_m:d,cosine}):unknown(rule,{distance_m:d,cosine,reason:'lateral_or_leverage'});
}
export function gradeRoleDecisionTick(call,row,acc){
 const roster=new Map(['offense','defense'].flatMap(team=>Object.entries(call[team].lineup).map(([slot,id])=>[id,{team,slot,task:call.assignments[team][slot]}])));
 const qb=call.offense.lineup.QB,rb=call.offense.lineup.RB,dir=call.situation.offense_direction;
 for(const d of row.decisions){
  const r=roster.get(d.id);
  if(!r||!d.strategic_evaluation||d.before.down||d.ended_before)continue;
  const why=row.reasons.slice(d.reason_start,d.reason_end).filter(a=>a.player_id===d.id);
  const mem=row.memory.slice(d.memory_start,d.memory_end);
  const t=row.before.time_s,pos=d.before.position_m,cmd=d.after.desired_velocity_mps;
  const addGrade=g=>{
   const a=acc.get(d.id)??{id:d.id,slot:r.slot,team:r.team,ratings:call.player_profiles[d.id]?.ratings??{},checks:{}};
   const c=a.checks[g.rule]??={reasonable:0,questionable:0,not_assessable:0,examples:{}};
   c[g.status]++;c.examples[g.status]??={t,...g.evidence};acc.set(d.id,a);
  };
  const obs=(channel,team)=>why.filter(x=>x.type==='role_observation'&&x.channel===channel&&roster.get(x.target_id)?.team===team)
   .map(x=>({id:x.target_id,estimate:x.estimate})).filter(x=>known(x.estimate,t));
  if(d.id===qb&&why.some(x=>x.type==='qb_options')){
   const launch=why.findLast(x=>x.type==='qb_launch');
   const receivers=why.filter(x=>x.type==='qb_receiver_input').map(x=>({id:x.receiver_id,estimate:x.estimate}));
   const defenders=[...new Map(mem.filter(m=>m.op==='estimate'&&m.observer===qb&&roster.get(m.target)?.team==='defense'&&m.result)
    .map(m=>[m.target,{id:m.target,estimate:m.result}])).values()];
   addGrade(launch?gradeQbChoice({time:t,position:pos,chosen:launch.target_id,receivers,defenders,direction:dir}):
    unknown('qb_hold_or_escape',{observed_receivers:receivers.filter(x=>known(x.estimate,t)).length}));
  }
  if(d.before.engaged_with||d.after.engaged_with)continue;
  const pursuit=why.findLast(x=>x.type==='possession_pursuit'||x.type==='local_pursuit_action');
  if(pursuit){
   const id=pursuit.carrier_id??pursuit.target_id;
   const estimate=pursuit.estimate??mem.findLast(m=>m.op==='estimate'&&m.target===id&&m.observer===d.id)?.result;
   addGrade(known(estimate,t)&&mag(estimate.velocity)<.5?gradeApproach(pos,cmd,estimate.position,'stationary_observed_carrier'):
    unknown('moving_carrier_intercept',{id}));
  }
  if(r.team==='defense'){
   const man=why.findLast(x=>x.type==='man_coverage_tracking');
   if(man&&known(man.estimate,t)&&mag(man.estimate.velocity)<.5)addGrade(gradeApproach(pos,cmd,man.estimate.position,'stationary_man_assignment'));
   const ball=why.findLast(x=>x.type==='coverage_ball_read');
   if(ball?.estimate&&d.after.ai.assignment==='break on the thrown ball')addGrade(gradeApproach(pos,cmd,ball.estimate,'defender_attack_observed_ball'));
   const rush=why.findLast(x=>x.type==='pass_rush_read');
   if(rush&&known(rush.estimate,t)&&r.task.rush_lane!=='outside'&&mag(rush.estimate.velocity)<.5)
    addGrade(gradeApproach(pos,cmd,rush.estimate.position,'interior_rush_stationary_passer'));
   if(why.some(x=>x.type==='front_fit'||x.type==='local_front_fit'))addGrade(unknown('gap_fit_leverage'));
  }else{
   const ball=why.findLast(x=>x.type==='receiver_ball_read');
   if(ball?.estimate&&d.after.ai.assignment==='adjust to observed pass')addGrade(gradeApproach(pos,cmd,ball.estimate,'receiver_adjust_observed_ball'));
   const protect=why.findLast(x=>x.type==='protection_target');
   if(protect&&r.task.protection_area){
    const seen=obs('protection','defense'),picked=seen.find(x=>x.id===protect.target_id),area=r.task.protection_area;
    const threats=seen.filter(x=>{const p=local(x.estimate.position,call);return p.l>=area[0]&&p.l<=area[1]&&p.f<-.5&&p.f>-5.2&&x.estimate.velocity.x*dir<-.5&&dist(pos,x.estimate.position)<2*YD;});
    if(picked&&threats.some(x=>x.id===picked.id))addGrade(good('local_protection_priority',{chosen:picked.id}));
    else if(threats.length===1&&picked&&dist(pos,picked.estimate.position)>4*YD)addGrade(questionable('local_protection_priority',{chosen:picked.id,near:threats[0].id}));
    else addGrade(unknown('local_protection_priority',{chosen:protect.target_id,near:threats.map(x=>x.id)}));
   }
   if(d.id===rb&&why.some(x=>x.type==='rb_read')){
    const read=why.findLast(x=>x.type==='rb_read'),steer=why.findLast(x=>x.type==='rb_steering');
    if(steer&&vec(steer.target_m)&&!read.locked)addGrade(gradeApproach(pos,cmd,steer.target_m,'runner_execute_selected_lane'));
    addGrade(unknown('runner_lane_choice',{selected:read.selected_lane,reason:'requires independent gap opportunity fixture'}));
   }
  }
 }
}
export function summarizeDecisionQuality(call,acc){
 return ['offense','defense'].flatMap(team=>Object.entries(call[team].lineup).map(([slot,id])=>acc.get(id)??{id,slot,team,checks:{},status:'not_assessable'}));
}
