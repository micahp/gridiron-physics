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
// Independent geometry, using only delivered observations. Compare commanded
// motion rather than physical outcomes, at short horizons; do not mandate a
// particular intercept algorithm or require a tackle.
export function gradeMovingPursuit({time,position,command,estimate}){
 const rule='moving_carrier_pursuit';
 if(!known(estimate,time)||!vec(position)||!vec(command))return unknown(rule,{reason:'no_fresh_carrier'});
 const speed=mag(command),distance=dist(position,estimate.position);
 if(distance<.8||speed<.3)return unknown(rule,{reason:'contact_or_hold',distance,speed});
 // A defender need not keep running through the carrier after contact.
 // The first endpoint-only rubric wrongly penalized three valid closing
 // commands. Compare closest approach over the whole interval instead.
 const relative=sub(estimate.position,position);
 function closest(velocity,horizon){
  const v=sub(estimate.velocity,velocity),vv=dot(v,v);
  const at=vv>EPS?Math.max(0,Math.min(horizon,-dot(relative,v)/vv)):0;
  return {at,min:mag(add(relative,mul(v,at))),end:mag(add(relative,mul(v,horizon)))};
 }
 const h=[.25,.5].map(t=>{
  const idle=closest({x:0,y:0},t),actual=closest(command,t);
  const best=Math.min(...Array.from({length:11},(_,i)=>{const dt=t*i/10;return Math.max(0,dist(position,project(estimate,dt))-speed*dt);}));
  return {t,idle,actual,best};
 });
 const margin=estimate.uncertaintyMeters+.15,evidence={distance,speed,h,position,command,estimate};
 const worsens=a=>a.actual.min>a.idle.min+margin||
  a.actual.min>=distance-EPS&&a.actual.end>a.idle.end+margin;
 if(h.every(a=>worsens(a)&&a.actual.end>a.best+2*margin))return questionable(rule,evidence);
 if(h.every(a=>a.actual.min<a.idle.min-margin||
   a.actual.min<=.35&&a.actual.min<=a.idle.min+EPS&&a.actual.at+EPS<a.idle.at))
  return good(rule,{...evidence,reason:'closer_or_earlier_projected_interception'});
 return unknown(rule,{...evidence,reason:'leverage_or_uncertain'});
}
// Infer interior openings independently from observed adjacent blockers.
// No lane-score inputs, no unseen defender locations, no gain requirement.
export function gradeRunnerLane({time,position,selectedY,blockers,defenders,direction}){
 const rule='runner_lane_choice';
 const os=blockers.filter(x=>known(x.estimate,time)).map(x=>x.estimate).filter(x=>(x.position.x-position.x)*direction>.15&&
  (x.position.x-position.x)*direction<4*YD).sort((a,b)=>a.position.y-b.position.y);
 const ds=defenders.filter(x=>known(x.estimate,time)).map(x=>x.estimate);
 if(os.length<2||!ds.length||!Number.isFinite(selectedY))return unknown(rule,{reason:'insufficient_observed_front'});
 const gaps=[];
 for(let i=1;i<os.length;i++){
  const a=os[i-1],b=os[i],width=b.position.y-a.position.y-a.uncertaintyMeters-b.uncertaintyMeters;
  if(Math.abs(a.position.x-b.position.x)>1.5*YD||width<.65||width>4*YD)continue;
  const target={x:(a.position.x+b.position.x)/2+direction*.6*YD,y:(a.position.y+b.position.y)/2};
  if(Math.abs(target.y-position.y)>2.5*YD)continue;
  const clear=ds.map(d=>{const separation=segmentDistance(project(d,.25),position,target);return {low:separation-d.uncertaintyMeters,high:separation+d.uncertaintyMeters};});
  gaps.push({target,width,cut:Math.abs(target.y-position.y),low:Math.min(...clear.map(x=>x.low)),high:Math.min(...clear.map(x=>x.high))});
 }
 const selected=gaps.find(g=>Math.abs(g.target.y-selectedY)<.65*YD);
 if(!selected)return unknown(rule,{reason:'selected_gap_not_observed',gaps});
 const alternatives=gaps.filter(g=>g!==selected&&g.cut<=selected.cut+YD),evidence={selected,alternatives};
 if(selected.high<.85&&alternatives.some(g=>g.low>1.2))return questionable(rule,{...evidence,reason:'observed_blocked_gap_cleaner_similar_cut'});
 if(selected.low>1.2)return good(rule,evidence);
 return unknown(rule,{...evidence,reason:'contested_gap'});
}
// Fixed named gap coordinates are part of the authored assignment. No
// requirement to win the block, or to abandon the assignment for a tackle.
const GAP={backside_c:-2.65,backside_b:-1.68,backside_a:-.58,play_side_a:.58,play_side_b:1.68,play_side_c:2.65};
export function gradeGapFit({call,task,position,command,time,estimate,pursuit}){
 const rule='gap_fit_leverage',dir=call.situation.offense_direction;
 const gap=GAP[task.gap]*(call.offense.call.direction==='left'?1:-1);
 if(!Number.isFinite(gap)||!vec(position)||!vec(command))return unknown(rule,{reason:'no_declared_gap'});
 const los=call.situation.yardline_100,ballY=call.situation.ball_lateral_yards;
 const landmark={x:(los+.5*dir)*YD,y:(ballY+gap*dir)*YD},own=local(position,call);
 if(pursuit){
  if(!known(estimate,time))return unknown(rule,{reason:'unwitnessed_carrier'});
  const runner=local(project(estimate,.25),call),u=estimate.uncertaintyMeters/YD;
  if(runner.f+u<0&&Math.abs(runner.l-gap)-u>2.5&&Math.abs(own.l-gap)<1&&Math.sign(command.y*dir)===Math.sign(runner.l-gap)&&Math.abs(command.y)>.7)
   return questionable(rule,{gap,runner,reason:'abandon_gap_before_observed_threat'});
  if(runner.f-u>=0||Math.abs(runner.l-gap)+u<1.2)return good(rule,{gap,runner,reason:'observed_threat_to_fit'});
  return unknown(rule,{gap,runner,reason:'exchange_or_leverage'});
 }
 if(Math.abs(own.l-gap)<.6&&Math.abs(own.f-.5)<1.2){
  // Occupying the gap at the instant of decision is not enough: a lateral
  // command can abandon it before the next read, even without a run cue.
  const projectedL=own.l+command.y*dir*.25/YD;
  if(Math.abs(projectedL-gap)>1.2&&Math.abs(projectedL-gap)>Math.abs(own.l-gap)+.6)
   return questionable(rule,{gap,own,projectedL,reason:'command_leaves_gap_without_pursuit'});
  return good(rule,{gap,own,projectedL,reason:'occupies_responsibility'});
 }
 return gradeApproach(position,command,landmark,rule);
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
  const obs=(channel,team)=>[...new Map(why.filter(x=>x.type==='role_observation'&&x.channel===channel&&roster.get(x.target_id)?.team===team)
   .map(x=>[x.target_id,{id:x.target_id,estimate:x.estimate}])).values()].filter(x=>known(x.estimate,t));
  const carrierEstimate=id=>mem.findLast(m=>m.op==='estimate'&&m.target===id&&m.observer===d.id)?.result;
  const frontEstimate=why.findLast(x=>x.type==='local_possession_recognition'&&x.kind==='carrier')?.estimate??
   d.after.ai.observedRunCarrier?.estimate??d.after.ai.lastRunObservation??carrierEstimate(rb);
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
   const estimate=pursuit.estimate??why.findLast(x=>x.type==='local_possession_recognition'&&x.carrier_id===id)?.estimate??
    mem.findLast(m=>m.op==='estimate'&&m.target===id&&m.observer===d.id)?.result;
   const earlyFit=why.some(x=>x.type==='local_front_fit')||r.task.kind==='run_support'&&known(estimate,t)&&local(estimate.position,call).f<3;
   if(!earlyFit)addGrade(known(estimate,t)&&mag(estimate.velocity)<.5?gradeApproach(pos,cmd,estimate.position,'stationary_observed_carrier'):
    gradeMovingPursuit({time:t,position:pos,command:cmd,estimate}));
  }
  if(r.team==='defense'){
   const man=why.findLast(x=>x.type==='man_coverage_tracking');
   if(man&&known(man.estimate,t)&&mag(man.estimate.velocity)<.5)addGrade(gradeApproach(pos,cmd,man.estimate.position,'stationary_man_assignment'));
   const ball=why.findLast(x=>x.type==='coverage_ball_read');
   if(ball?.estimate&&d.after.ai.assignment==='break on the thrown ball')addGrade(gradeApproach(pos,cmd,ball.estimate,'defender_attack_observed_ball'));
   const rush=why.findLast(x=>x.type==='pass_rush_read');
   if(rush&&known(rush.estimate,t)&&r.task.rush_lane!=='outside'&&mag(rush.estimate.velocity)<.5)
    addGrade(gradeApproach(pos,cmd,rush.estimate.position,'interior_rush_stationary_passer'));
   const fit=why.findLast(x=>x.type==='front_fit'||x.type==='local_front_fit');
   if(fit)addGrade(gradeGapFit({call,task:r.task,position:pos,command:cmd,time:t,estimate:frontEstimate,pursuit:fit.pursuit??fit.pursue}));
   if(!pursuit&&why.some(x=>x.type==='run_pursuit_geometry')&&known(frontEstimate,t)&&local(frontEstimate.position,call).f>=3)
    addGrade(gradeMovingPursuit({time:t,position:pos,command:cmd,estimate:frontEstimate}));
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
    if(read.first_assigned_read||d.before.ai.laneLocked||(d.before.ai.laneHoldUntil??-Infinity)>t)
     addGrade(unknown('runner_lane_choice',{reason:'called_press_or_existing_commitment'}));
    else if(steer)addGrade(gradeRunnerLane({time:t,position:pos,selectedY:steer.target_m.y,direction:dir,
      blockers:obs('rb-front','offense').filter(x=>['C','LG','RG','LT','RT','TE'].includes(roster.get(x.id)?.slot)),defenders:obs('rb-front','defense')}));
    else addGrade(unknown('runner_lane_choice',{reason:'no_lane_command'}));
   }
  }
 }
}
export function summarizeDecisionQuality(call,acc){
 return ['offense','defense'].flatMap(team=>Object.entries(call[team].lineup).map(([slot,id])=>acc.get(id)??{id,slot,team,checks:{},status:'not_assessable'}));
}

// Special teams share the same observation-only rubric. An aiming error
// is an athletic execution error, not a decision to miss an upright.
export function gradeKickReturnLane({time,position,direction,selectedY,candidateYs,defenders}){
 const rule='kick_return_lane',seen=defenders.filter(e=>known(e,time));
 if(!seen.length||!Number.isFinite(selectedY))return unknown(rule,{reason:'unobserved_return_threats'});
 const clearance=y=>{
  const target={x:position.x+direction*3*YD,y},gaps=seen.map(e=>{
   const d=segmentDistance(project(e,.25),position,target);
   return {low:d-e.uncertaintyMeters,high:d+e.uncertaintyMeters};
  });
  return {y,low:Math.min(...gaps.map(g=>g.low)),high:Math.min(...gaps.map(g=>g.high))};
 };
 const selected=clearance(selectedY),alternatives=candidateYs.filter(y=>Math.abs(y-selectedY)>.5*YD&&
  Math.abs(y-position.y)<=Math.abs(selectedY-position.y)+YD).map(clearance);
 const evidence={selected,alternatives};
 if(selected.high<.85&&alternatives.some(g=>g.low>1.2))return questionable(rule,{...evidence,reason:'cleaner_similar_observed_cut'});
 if(selected.low>1.2)return good(rule,evidence);
 return unknown(rule,{...evidence,reason:'contested_return'});
}

export function gradeSpecialDecisionTick(call,row,acc){
 for(const d of row.decisions){
  if(!d.strategic_evaluation||d.before.down||d.ended_before)continue;
  const why=row.reasons.slice(d.reason_start,d.reason_end).filter(x=>x.player_id===d.id);
  const t=row.before.time_s,pos=d.before.position_m,cmd=d.after.desired_velocity_mps;
  const a=acc.get(d.id)??{id:d.id,role:d.role,team:d.before.team,checks:{}};
  const record=g=>{const c=a.checks[g.rule]??={reasonable:0,questionable:0,not_assessable:0,examples:{}};c[g.status]++;c.examples[g.status]??={t,...g.evidence};};
  const read=channel=>why.filter(x=>x.type==='role_observation'&&x.channel===channel&&known(x.estimate,t));
  const track=why.findLast(x=>x.type==='special_track_kick');
  if(track){
   // Independent short-flight ballistic approximation from the delivered
   // sample; do not grade the controller against its own landing target.
   const e=track.estimate;
   const disc=e?.vz*e?.vz+2*9.80665*(e?.z-1.5);
   const flight=disc>=0?(e.vz+Math.sqrt(disc))/9.80665:NaN;
   if(known(e,t)&&e.vz<0&&flight>=0&&flight<=.75){
    const point=project(e,flight),g=gradeApproach(pos,cmd,point,'track_observed_kick');
    record(g.status==='questionable'&&dist(pos,point)<e.uncertaintyMeters+.5?
     unknown('track_observed_kick',{reason:'landing_uncertainty',flight}):g);
   }else record(unknown('track_observed_kick',{reason:'long_flight_uncertainty'}));
  }
  const fair=why.findLast(x=>x.type==='special_fair_catch_choice');
  if(fair){
   const e=fair.threat_estimate,landing=fair.landing;
   const nearby=known(e,t)&&vec(landing)&&dist(project(e,Math.min(.5,landing.flightSeconds)),landing)+e.uncertaintyMeters<5*YD;
   record(fair.signaled&&nearby?good('fair_catch_decision',{threat:fair.threat_id}):
    unknown('fair_catch_decision',{signaled:fair.signaled,nearby,reason:'return_risk_preference'}));
  }
  if(!d.before.engaged_with&&!d.after.engaged_with){
   for(const channel of ['return-carrier','blocked-carrier']){
    const e=read(channel).at(-1)?.estimate;
    if(e&&/pursue/.test(d.after.ai.assignment??''))record(gradeMovingPursuit({time:t,position:pos,command:cmd,estimate:e}));
   }
   for(const channel of ['loose-kick','blocked-loose']){
    const e=read(channel).at(-1)?.estimate;
    if(e&&/recover/.test(d.after.ai.assignment??'')&&mag(e.velocity)<.5)record(gradeApproach(pos,cmd,e.position,'recover_observed_loose_kick'));
   }
   const lane=why.findLast(x=>x.type==='special_return_lane');
   if(lane){
    record(gradeKickReturnLane({time:t,position:pos,direction:lane.direction,selectedY:lane.selected_y_m,
     candidateYs:lane.candidate_y_m,defenders:read('return-lane').map(x=>x.estimate)}));
   }
   if(/cover lane/.test(d.after.ai.assignment??'')&&Number.isInteger(d.before.ai.lane)){
    const e=read('air-kick').at(-1)?.estimate;
    // No visible ball: maintain declared coverage lane. Visible airborne
    // kick: do not grade exact trajectory tracking as the only valid choice.
    if(!e){
     const laneY=(53.3333333333*(d.before.ai.lane+.5)/10)*YD;
     if(Math.abs(pos.y-laneY)>YD&&cmd.y*(laneY-pos.y)<-.25)
      record(questionable('kick_coverage_lane',{lane:d.before.ai.lane,reason:'move_away_from_assigned_lane_without_cue'}));
     else if(cmd.x>0&&(Math.abs(pos.y-laneY)<=YD||cmd.y*(laneY-pos.y)>=0))
      record(good('kick_coverage_lane',{lane:d.before.ai.lane,reason:'advance_in_declared_lane'}));
     else record(unknown('kick_coverage_lane',{lane:d.before.ai.lane}));
    }else if(e.position.x>pos.x+3*YD&&cmd.x>0)
     record(good('kick_coverage_lane',{lane:d.before.ai.lane,reason:'advance_toward_observed_kick'}));
    else record(unknown('kick_coverage_lane',{lane:d.before.ai.lane,reason:'contain_or_uncertain'}));
   }
   if(/protect the catch point/.test(d.after.ai.assignment??'')){
    const e=read('return-block').map(x=>x.estimate).sort((a,b)=>dist(a.position,pos)-dist(b.position,pos))[0];
    if(e){
     const g=mag(e.velocity)<.5?gradeApproach(pos,cmd,e.position,'protect_observed_catch_point'):gradeMovingPursuit({time:t,position:pos,command:cmd,estimate:e});
     record({...g,rule:'protect_observed_catch_point'});
    }
   }
   if(call.kind==='field_goal'&&/rush the assigned gap/.test(d.after.ai.assignment??'')){
    const los=100-call.yardline_100,through=pos.x<(los-1.5)*YD;
    const landmark={x:(los-(through?7:3))*YD,y:(call.ball_lateral_yards+(through?0:(d.before.ai.index-5)*.8))*YD};
    record(gradeApproach(pos,cmd,landmark,'field_goal_rush_gap'));
   }
   if(call.kind==='field_goal'&&d.after.ai.protectionTarget){
    const e=read('fg-protection').find(x=>x.target_id===d.after.ai.protectionTarget)?.estimate;
    if(e&&mag(e.velocity)<.5)record(gradeApproach(pos,cmd,e.position,'field_goal_protection'));
   }
  }
  if(Object.keys(a.checks).length)acc.set(d.id,a);
 }
}
