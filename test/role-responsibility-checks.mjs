// Evaluation-only checks over actual native decision evidence.
// Never consume final yardage, score, completion, sack, or turnover as a role grade.
// "passed" is scoped to the observed check, not the player's entire ability.
const eps=1e-7;
const finite=v=>Number.isFinite(v);
const xy=v=>v&&finite(v.x)&&finite(v.y);
const xyz=v=>xy(v)&&finite(v.z);
const same=(a,b)=>xy(a)&&xy(b)&&Math.hypot(a.x-b.x,a.y-b.y)<=eps;
const close=(a,b)=>finite(a)&&finite(b)&&Math.abs(a-b)<=eps;
const before=(a,b)=>finite(a)&&finite(b)&&a<=b+eps;
const chance=v=>finite(v)&&v>=0&&v<=1;
const draw=v=>finite(v)&&v>=0&&v<1;
// One contact: a forced-fumble draw comes first; a finish draw only if it failed.
const contact=r=>[r.player_id,r.carrier_id,r.t_s].join('|');

export function gradeRoleResponsibilities(call,reasons,events,{orderedReadPolicy=false}={}){
 const roster=new Map(['offense','defense'].flatMap(team=>Object.entries(call[team].lineup).map(([slot,id])=>[id,{team,slot,task:call.assignments[team][slot]}])));
 const qb=call.offense.lineup.QB,rb=call.offense.lineup.RB;
 const rows=new Map([...roster].map(([id,r])=>[id,{id,team:r.team,slot:r.slot,assignment:r.task.kind,checks:{}}]));
 const findings=[];
 const check=(id,name,ok,detail=null)=>{
  if(!rows.has(id)){findings.push({id,name,detail:'unknown actor'});return;}
  const c=rows.get(id).checks[name]??={samples:0,failures:0};c.samples++;
  if(!ok){c.failures++;findings.push({id,name,detail});}
 };
 const expect=(id,...names)=>{for(const name of names)rows.get(id).checks[name]??={samples:0,failures:0};};
 const opposite=(a,b)=>roster.has(b)&&roster.get(a)?.team!==roster.get(b).team;
 const validObservation=(estimate,t)=>!estimate||(xy(estimate.position)&&xy(estimate.velocity)&&before(estimate.observedAt,t)&&finite(estimate.confidence)&&estimate.confidence>=0&&estimate.confidence<=1);
 const isPass=call.offense.call.family==='pass';
 for(const [id,{team,slot,task}] of roster){
  if(id===qb)expect(id,...(isPass?['receiver_observation','read_window','throw_intent','release_transport']:['exchange']));
  if(id===rb&&!isPass)expect(id,'lane_choice','lane_steering');
  if(team==='offense'&&['block','zone_block','pull_block'].includes(task.kind))expect(id,'block_target');
  if(team==='offense'&&task.kind==='route')expect(id,'receiver_ball_read','catch_contest');
  if(team==='defense'){
   if(task.kind==='rush'||task.kind==='blitz')expect(id,'rush_target');
   if(task.kind==='gap_fit')expect(id,'gap_fit');
   if(task.kind==='man'||task.pre_snap?.kind==='man')expect(id,'man_target');
   if(task.kind==='zone'||task.pre_snap?.kind==='zone')expect(id,'zone_ball_read');
   expect(id,'tackle_contest','forced_fumble_contest');
  }
 }
 const observations=new Map(),options=[],launches=[],fumbled=new Set(),finishes=[];
 for(const r of reasons){
  const id=r.player_id;
  if(r.type==='qb_receiver_input'){
   check(id,'receiver_observation',id===qb&&r.source==='memory'&&roster.get(r.receiver_id)?.team==='offense'&&r.receiver_id!==qb&&validObservation(r.estimate,r.t_s),r);
   observations.set(r.receiver_id,r);
  }
  if(r.type==='qb_options'){
   options.push(r);
   for(const c of r.candidates??[]){
    const obs=observations.get(c.id);
    const valid=obs?.estimate&&close(obs.t_s,r.t_s)&&obs.estimate.down!==true&&obs.estimate.confidence>=.12&&
      xy(c.aim)&&finite(c.flight)&&c.flight>0&&finite(c.utility)&&finite(c.readyAt)&&typeof c.ready==='boolean'&&
      close(c.observationAge,obs.estimate.ageSeconds)&&close(c.observationConfidence,obs.estimate.confidence);
    check(id,'read_window',!!valid,{t:r.t_s,candidate:c.id,observation:obs??null});
   }
  }
  if(r.type==='qb_launch'){
   const decision=options.findLast(o=>before(o.t_s,r.t_s));
   const chosen=decision?.candidates?.find(c=>c.id===r.target_id);
   const rating=call.player_profiles[qb].ratings.THA??70;
   const geometry=chosen?.releaseGeometry;
   check(id,'throw_intent',id===qb&&!!chosen&&chosen.ready===true&&same(chosen.aim,r.aim)&&close(chosen.flight,r.flight_s)&&
     xyz(r.from)&&xyz(r.to)&&finite(r.sigma)&&r.sigma>0&&r.accuracy===rating&&(!geometry||geometry.ready===true),{t:r.t_s,target:r.target_id,chosen});
   // Existing candidate policy contract, not a universal QB-optimality grade.
   // Believable rating-dependent risk preferences are allowed by the baseline.
   if(orderedReadPolicy&&chosen){
    const ready=decision.candidates.filter(c=>c.ready);
    check(id,'candidate_policy_conformance',ready.every(c=>c.utility<=chosen.utility+eps)&&
      (chosen.utility>.62||(chosen.pressure<1.5&&chosen.utility>.34)),{t:r.t_s,target:r.target_id});
   }
   launches.push(r);
  }
  if(r.type==='rb_read')check(id,'lane_choice',id===rb&&finite(r.proposed_lane)&&finite(r.selected_lane)&&
    (!r.first_assigned_read||close(r.proposed_lane,r.selected_lane)),r);
  if(r.type==='rb_steering')check(id,'lane_steering',id===rb&&xy(r.target_m)&&xy(r.desired_velocity_mps)&&
    (r.selected_lane==null||close(r.selected_lane,r.applied_lane)),r);
  if(r.type==='block_target'){
   const target=r.selected_id;
   check(id,'block_target',target==null||opposite(id,target)&&(!r.candidates||r.candidates.some(c=>c.id===target)),r);
  }
  if(r.type==='protection_target')check(id,'block_target',r.source==='memory'&&(r.target_id==null||opposite(id,r.target_id)),r);
  // Unified run blocking (pass loop). Same responsibility as block_target.
  if(r.type==='shared_run_block')check(id,'block_target',roster.get(id)?.team==='offense'&&(r.target_id==null||opposite(id,r.target_id))&&
    (r.source==='delivered_memory'?r.target_id!=null:r.source==='assignment_landmark'),r);
  if(r.type==='rpo_block_track')check(id,'block_target',r.source==='delivered_memory'&&opposite(id,r.target_id),r);
  // A lead block after possession is its own responsibility, graded apart.
  if(r.type==='lead_block_read')check(id,'lead_block_target',r.source==='delivered_memory'&&(r.target_id==null||opposite(id,r.target_id)),r);
  // Unified engaged release: a shed attempt, not a gap fit.
  if(r.type==='local_contact_shed')check(id,'engaged_shed',r.source==='own_physical_engagement'&&r.role!=='support'&&opposite(id,r.opponent_id),r);
  // Unified possession recognition: the role must follow from what was seen.
  if(r.type==='local_role_dispatch'){
   const seen=r.known_kind==='carrier'?roster.get(r.target_id):null;
   const role=r.known_kind==='carrier'?seen&&(seen.team===roster.get(id)?.team?'support':'pursuit'):r.known_kind==='loose'?'recover':'assignment';
   check(id,'possession_role_dispatch',r.source==='delivered_visual_geometry'&&r.role===role&&
    (r.known_kind==='carrier'||r.target_id==null)&&(r.observed_at_s==null||before(r.observed_at_s,r.t_s)),r);
  }
  if(r.type==='check_release_read')check(id,'check_release',r.source==='memory'&&(r.threat_id==null||opposite(id,r.threat_id)),r);
  if(r.type==='pass_rush_read')check(id,'rush_target',roster.get(id)?.team==='defense'&&r.target_id===qb&&
    r.source==='memory_or_landmark'&&validObservation(r.estimate,r.t_s),r);
  if(r.type==='man_coverage_tracking'){
   const task=roster.get(id)?.task;
   const man=task?.kind==='man'?task:task?.pre_snap;
   check(id,'man_target',man?.kind==='man'&&r.target_id===call.offense.lineup[man.target_slot]&&
    (r.target_source==='memory'?!!r.estimate&&validObservation(r.estimate,r.t_s):r.target_source==='assigned_landmark'&&!r.estimate&&xy(r.search_anchor_m)),r);
  }
  if(r.type==='front_fit'||r.type==='local_front_fit'||r.type==='assigned_gap_fit')check(id,'gap_fit',roster.get(id)?.team==='defense'&&
    (r.assigned_gap??r.gap)===roster.get(id)?.task.gap&&xy(r.target_m)&&
    (r.observed_at_s==null||before(r.observed_at_s,r.t_s)),r);
  if(r.type==='receiver_ball_read')check(id,'receiver_ball_read',roster.get(id)?.team==='offense'&&
    (!r.estimate||xy(r.estimate)),r);
  if(r.type==='coverage_ball_read')check(id,'zone_ball_read',roster.get(id)?.team==='defense'&&
    (!r.estimate||xy(r.estimate))&&(!r.recognized||r.cue_at_s==null||r.t_s-r.cue_at_s+eps>=r.recognition_delay_s),r);
  if(r.type==='contest_draw')check(id,r.kind==='receiver_catch'?'catch_contest':'defensive_ball_contest',
    r.recognized===true&&finite(r.chance)&&r.chance>=0&&r.chance<=1&&finite(r.value)&&r.value>=0&&r.value<1,r);
  // run_tackle_draw (split run loop) and tackle_draw (pass loop, also unified)
  // log successful and failed finish draws alike.
  if(r.type==='run_tackle_draw'||r.type==='tackle_draw'){
   check(id,'tackle_contest',opposite(id,r.carrier_id)&&chance(r.chance)&&draw(r.draw)&&r.success===(r.draw<r.chance)&&!fumbled.has(contact(r)),r);
   finishes.push(r);
  }
  if(r.type==='run_fumble_draw'||r.type==='forced_fumble_draw'){
   check(id,'forced_fumble_contest',opposite(id,r.carrier_id)&&chance(r.chance)&&draw(r.draw)&&r.success===(r.draw<r.chance),r);
   if(r.success)fumbled.add(contact(r));
  }
 }
 for(const e of events){
  if(e.type==='throw'){
   const launch=launches.findLast(r=>r.target_id===e.target_id&&before(r.t_s,e.t));
   // No obligation to release: a prepared action can legitimately be interrupted.
   check(qb,'release_transport',e.quarterback_id===qb&&!!launch&&finite(e.flight_seconds)&&
     close(e.flight_seconds,launch.flight_s),{t:e.t,target:e.target_id});
  }
  // Each tackle event must match a logged finish draw with the same result.
  // A separate check, so one contact is not counted twice.
  if(e.type==='tackle_attempt'||e.type==='broken_tackle')check(e.defender_id,'tackle_draw_record',finishes.some(r=>r.player_id===e.defender_id&&
    r.carrier_id===e.carrier_id&&close(r.t_s,e.t)&&r.success===(e.type==='tackle_attempt')),{t:e.t,type:e.type});
  if(e.type==='handoff')check(qb,'exchange',e.from===qb&&e.to===rb&&events.some(s=>s.type==='snap_receive'&&before(s.t,e.t)),e);
 }
 for(const row of rows.values())for(const c of Object.values(row.checks))
  c.status=c.failures?'failed':c.samples?'passed':'not_exercised';
 return {roles:[...rows.values()],findings};
}
