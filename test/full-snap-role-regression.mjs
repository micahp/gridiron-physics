// Actual snap-to-whistle regression for every declared role, not an outcome quota.
// Reuse native tick trace and named-transition checker. No historical outcomes.
import assert from 'node:assert/strict';
import { gradeRoleResponsibilities } from './role-responsibility-checks.mjs';
import { gradeRoleDecisionTick, summarizeDecisionQuality } from './role-decision-quality.mjs';
import { World } from '../engine/world.js';
import { tracePlay } from '../scripts/liquid-state-native-trace.mjs';
import { checkPair } from '../scripts/liquid-state-transition-check.mjs';
import { simulateAutonomousPlay, simulateSplitScrimmage } from '../engine/autonomous/simulator.js';
import { buildSampleCall } from './autonomous-fixtures.mjs';
import { exampleAssignments, exampleRunAssignments, withRunCoverage } from '../engine/autonomous/example-assignments.js';
import { personnelPosition } from '../engine/autonomous/formation-alignment.js';

const panel=[
 ['inside_zone','man',1,'right','10000'],
 ['inside_zone','zone',-1,'left','7'],
 ['slant_flat','man',1,'right','10000'],
 ['slant_flat','zone_blitz',-1,'left','7'],
 // G2 cross-position fixtures (2026-12-11): QB lane judgment, RB route and
 // check-release, blocking, rush, receiver recognition, contact and possession.
 ['rb_screen','man',1,'right','6000'],
 ['flood','man',1,'right','6001'],
];
const vector=v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y);
const byId=(state,id)=>state.players.find(p=>p.id===id);
const findings=[];
// Negative controls for the grader, built from real reasons of this panel:
// one forged field each must produce a named finding. Positive witnesses are
// the real samples of each check, counted by actual executor.
const controls={},witnesses={};
function forge(call,reasons,events,type,edit,name){
 const i=reasons.findIndex(r=>r.type===type);
 if(i<0)return;
 const altered=reasons.flatMap((r,j)=>j===i?edit(r):[r]);
 const ok=gradeRoleResponsibilities(call,altered,events).findings.some(f=>f.name===name);
 gate(ok,{type,name},'negative_control_not_detected',null);
 controls[name]=(controls[name]??0)+1;
}
function gate(ok,ctx,kind,detail){if(!ok&&findings.length<200)findings.push({ctx,kind,detail});}
function verifyTransition(a,b,stage,ctx,coverage){
 const checked=checkPair(a,b,stage);
 gate(checked.failures.length===0,ctx,'state_transition',checked.failures);
 gate(checked.unknown.length===0,ctx,'unknown_named_state',checked.unknown);
 coverage.transitions+=checked.verified.length;
}
function verifyWorld(state,ids,radii,ctx,terminal=false){
 gate(state.players.length===22&&new Set(state.players.map(p=>p.id)).size===22,ctx,'world_roster',state.players.map(p=>p.id));
 for(const p of state.players){
  gate(ids.has(p.id)&&vector(p.position_m)&&vector(p.velocity_mps)&&vector(p.desired_velocity_mps),ctx,'physical_state',p.id);
  gate(Number.isFinite(p.heading_rad),ctx,'heading',p.id);
 }
 const owners=state.players.filter(p=>p.has_ball);
 if(!terminal){
  gate(owners.length<=1,ctx,'multiple_ball_owners',owners.map(p=>p.id));
  const holder=state.ball.holder?.player_ref??null;
  gate(state.ball.state==='held'?holder!==null&&owners.length===1&&owners[0].id===holder:holder===null&&owners.length===0,
   ctx,'ball_ownership',{state:state.ball.state,holder,owners:owners.map(p=>p.id)});
 }
 for(const k of ['x','y','z','vx','vy','vz'])gate(Number.isFinite(state.ball[k]),ctx,'ball_nonfinite',k);
 if(radii&&!terminal)for(let i=0;i<state.players.length;i++)for(let j=i+1;j<state.players.length;j++){
  const a=state.players[i],b=state.players[j];if(a.down||b.down)continue;
  const depth=radii.get(a.id)+radii.get(b.id)-Math.hypot(a.position_m.x-b.position_m.x,a.position_m.y-b.position_m.y);
  gate(depth<=.05+1e-8,ctx,'standing_penetration',{a:a.id,b:b.id,depth});
 }
}
for(const [concept,shell,dir,side,seed] of panel){
 const run=concept==='inside_zone';
 const call=buildSampleCall({family:run?'run':'pass',concept:run?'inside_zone':'assigned',direction:side,snap_type:run?'under_center':'shotgun',coverage:shell.startsWith('man')?'cover_1':'cover_3'});
 call.seed=seed;call.play_id=[concept,shell,dir,seed].join(':');
 call.situation={...call.situation,offense_direction:dir,yardline_100:dir===1?45:55,legal_placement_version:'exact-legal-placement-v1'};
 call.research_playbook_version='playbook-lab-v1';call.player_evaluation_mode='shared_snapshot';call.output_mode='result_only';
 call.assignments=run?withRunCoverage(exampleRunAssignments(side),shell,side):exampleAssignments(concept,shell,side);
 for(const [slot,id] of Object.entries(call.offense.lineup))call.player_profiles[id].personnel_position=personnelPosition(call.offense.formation,slot);
 const roles=new Map(['offense','defense'].flatMap(team=>Object.entries(call[team].lineup).map(([slot,id])=>[id,{team,slot,task:call.assignments[team][slot]}])));
 for(const [kernel,runner] of [['split',simulateSplitScrimmage],['unified',simulateAutonomousPlay]]){
  const ctx={call:call.play_id,kernel};
  const coverage=new Map([...roles].map(([id,v])=>[id,{slot:v.slot,team:v.team,task:v.task.kind,ticks:0,decisions:0,engagedDecisions:0,changedIntent:0,commandedTicks:0,transitions:0,displacement:0,observations:0,contacts:0,mechanisms:{}}]));
  let previous=null,first=null,radii=null,ticks=0;
  const roleReasons=[], decisionQuality=new Map();
  const originalStep=World.prototype.step;
  World.prototype.step=function(dt,brains,afterBrains){
   radii??=new Map(this.players.map(p=>[p.id,p.r]));
   return originalStep.call(this,dt,brains,afterBrains);
  };
  let plain,traced;
  try {
  plain=runner(structuredClone(call));
  traced=tracePlay(structuredClone(call),runner,{retainTicks:false,compactMemory:true,onTick(row){
   const tick={...ctx,tick:row.index,t:row.before.time_s};ticks++;
   roleReasons.push(...row.reasons);
   gradeRoleDecisionTick(call,row,decisionQuality);
   if(!first)first=row.before;
   const ended=row.ended_before||row.events.some(e=>e.type==='whistle');
   verifyWorld(row.before,roles,null,tick,row.ended_before);
   verifyWorld(row.after_physics,roles,radii,tick,ended);
   const visited=new Set(row.decisions.map(d=>d.id));
   gate(visited.size===row.decisions.length&&[...visited].every(id=>roles.has(id)),tick,'callback_identity', [...visited]);
   if(!ended)gate(visited.size===22,tick,'missing_role_callback',[...roles.keys()].filter(id=>!visited.has(id)));
   for(const d of row.decisions){
    const c=coverage.get(d.id);if(!c)continue;
    c.ticks++;c.decisions+=d.strategic_evaluation?1:0;
    // The independent rubric skips engaged decisions; count what it skips.
    c.engagedDecisions+=d.strategic_evaluation&&(d.before.engaged_with||d.after.engaged_with)?1:0;
    if(Math.hypot(d.after.desired_velocity_mps.x,d.after.desired_velocity_mps.y)>1e-6)c.commandedTicks++;
    c.changedIntent+=d.before.ai.assignment!==d.after.ai.assignment||d.before.ai.decision!==d.after.ai.decision?1:0;
    gate(d.before.ai.playAssignment?.kind===roles.get(d.id).task.kind,tick,'assignment_mismatch',{id:d.id,expected:roles.get(d.id).task.kind,actual:d.before.ai.playAssignment});
    verifyTransition(d.before,d.after,'controller',tick,c);
    const from=d.before.ai.routeIndex,to=d.after.ai.routeIndex;
    if(Number.isInteger(from)&&Number.isInteger(to))gate(to>=from,tick,'route_progress_reversed',{id:d.id,from,to});
    const block=d.after.ai.blockOn?.player_ref;
    if(block&&roles.has(block))gate(roles.get(block).team!==roles.get(d.id).team,tick,'block_target_is_teammate',{id:d.id,block});
    const end=byId(row.after_physics,d.id);
    if(row.after_arbitration){const arb=byId(row.after_arbitration,d.id);verifyTransition(d.after,arb,'arbitration',tick,c);verifyTransition(arb,end,'physics',tick,c);}
    else verifyTransition(d.after,end,'physics',tick,c);
    if(previous)verifyTransition(byId(previous,d.id),byId(row.before,d.id),'between_steps',tick,c);
    c.displacement=Math.max(c.displacement,Math.hypot(end.position_m.x-byId(first,d.id).position_m.x,end.position_m.y-byId(first,d.id).position_m.y));
   }
   for(const m of row.memory){
    if(m.observer&&coverage.has(m.observer))coverage.get(m.observer).observations++;
    if(m.op==='estimate'&&m.result)gate(Number.isFinite(m.delivered_at_s)&&Number.isFinite(m.visible_capture_available_at_s)&&m.at_s+1e-8>=m.delivered_at_s&&m.delivered_at_s+1e-8>=m.visible_capture_available_at_s,tick,'premature_observation',m);
   }
   for(const reason of row.reasons){
    const id=reason.player_id,c=coverage.get(id);
    if(!c)continue;
    c.mechanisms[reason.type]=(c.mechanisms[reason.type]??0)+1;
    if(reason.type==='man_coverage_tracking'){
     const task=roles.get(id).task,man=task.kind==='man'?task:task.pre_snap;
     if(man?.kind==='man'){
      const expectedId=call.offense.lineup[man.target_slot];
      gate(reason.target_id===expectedId,tick,'man_target_mismatch',{id,reason});
      if(reason.target_source==='assigned_landmark'){
       const initialDef=byId(first,id).position_m,initialTarget=byId(first,expectedId).position_m;
       const p=reason.search_anchor_m;
       gate(reason.estimate===null&&vector(p)&&Math.abs(p.x-initialDef.x)<1e-8&&Math.abs(p.y-initialTarget.y)<1e-8,
        tick,'man_search_uses_unobserved_live_state',{id,reason,initialDef,initialTarget});
      }else gate(reason.target_source==='memory'&&!!reason.estimate,tick,'man_tracking_without_observation',{id,reason});
     }
    }
    if(reason.type==='pass_rush_read')gate(reason.target_id===call.offense.lineup.QB,tick,'rush_wrong_passer',{id,reason});
    if(reason.type==='local_role_dispatch')gate(reason.source==='delivered_visual_geometry',tick,'invalid_role_information_source',{id,reason});
    if(reason.type==='rb_read'||reason.type==='rb_steering'||reason.type==='rb_lane_scores')gate(id===call.offense.lineup.RB,tick,'runner_policy_wrong_actor',{id,reason});
   }
   for(const c of row.contacts)for(const p of c.players)if(coverage.has(p.id))coverage.get(p.id).contacts++;
   previous=row.after_physics;
  }});
  } finally { World.prototype.step=originalStep; }
  gate(traced.tick_count===ticks&&ticks>0,ctx,'tick_count',ticks);
  gate(traced.record.status==='complete'&&traced.record.diagnostics.reconciliation.ok,ctx,'reconciliation',traced.record.failure??traced.record.diagnostics.reconciliation);
  gate(JSON.stringify(traced.record.result)===JSON.stringify(plain.result)&&JSON.stringify(traced.record.events)===JSON.stringify(plain.events),ctx,'observer_changes_result',null);
  const events=traced.record.events,snap=events.find(e=>e.type==='snap'),receive=events.find(e=>e.type==='snap_receive');
  gate(!!snap&&snap.to===call.offense.lineup.QB&&!!receive&&receive.quarterback_id===snap.to&&events.indexOf(receive)>events.indexOf(snap),ctx,'snap_receive',{snap,receive});
  gate(events.filter(e=>e.type==='whistle').length===1&&events.at(-1)?.type==='whistle',ctx,'whistle',events.at(-1));
  const assignments=events.filter(e=>e.type==='assignment_executed');
  for(const [id,c] of coverage){
   // A stable valid block/rush is not a failure just because its intent label
   // never changes. Require actual scheduled decisions and steering instead.
   gate(c.ticks>0&&c.decisions>0&&c.commandedTicks>0,ctx,'role_no_live_execution',{id,...c});
   gate(assignments.filter(e=>e.player_id===id).length===1,ctx,'role_assignment_event',id);
   const task=roles.get(id).task;
   if(task.kind==='man'){
    const target=call.offense.lineup[task.target_slot];
    const reads=events.filter(e=>e.type==='decision'&&e.player_id===id&&e.assignment?.includes(' man'));
    gate(reads.every(e=>e.assignment.includes(task.target_slot)),ctx,'wrong_man_assignment',{id,target,reads});
   }
  }
  for(const e of events.filter(e=>e.type==='handoff'))gate(e.from===call.offense.lineup.QB&&e.to===call.offense.lineup.RB&&e.t>=receive?.t,ctx,'illegal_handoff',e);
  // The unified runner falls back to split for calls outside admission.
  ctx.executor=traced.record.diagnostics.scrimmage_kernel??'split';
  const allReasons=[...roleReasons,...traced.outside_tick_reasons].sort((a,b)=>a.t_s-b.t_s);
  const responsibilities=gradeRoleResponsibilities(call,allReasons,events);
  for(const f of responsibilities.findings)gate(false,ctx,'role_responsibility',f);
  for(const role of responsibilities.roles)for(const [name,c] of Object.entries(role.checks)){
   const w=(witnesses[name]??={})[ctx.executor]??=0;witnesses[name][ctx.executor]=w+c.samples;
  }
  const mate=id=>[...roles].find(([o,v])=>o!==id&&v.team===roles.get(id).team)[0];
  forge(call,allReasons,events,'shared_run_block',r=>[{...r,target_id:mate(r.player_id)}],'block_target');
  forge(call,allReasons,events,'lead_block_read',r=>[{...r,target_id:mate(r.player_id)}],'lead_block_target');
  forge(call,allReasons,events,'assigned_gap_fit',r=>[{...r,gap:r.gap==='backside_c'?'play_side_c':'backside_c'}],'gap_fit');
  forge(call,allReasons,events,'local_contact_shed',r=>[{...r,opponent_id:mate(r.player_id)}],'engaged_shed');
  forge(call,allReasons,events,'local_role_dispatch',r=>[{...r,role:r.role==='assignment'?'pursuit':'assignment'}],'possession_role_dispatch');
  forge(call,allReasons,events,'tackle_draw',r=>[{...r,success:!r.success}],'tackle_contest');
  forge(call,allReasons,events,'forced_fumble_draw',r=>[{...r,success:!r.success}],'forced_fumble_contest');
  // A finish draw after a successful forced fumble on the same contact.
  forge(call,allReasons,events,'tackle_draw',r=>[{type:'forced_fumble_draw',player_id:r.player_id,carrier_id:r.carrier_id,t_s:r.t_s,chance:.1,draw:.05,success:true},r],'tackle_contest');
  // A tackle event with no logged draw.
  if(events.some(e=>e.type==='tackle_attempt'||e.type==='broken_tackle'))
   forge(call,allReasons,events,'tackle_draw',()=>[],'tackle_draw_record');
  console.log('FULL_SNAP_DECISION_QUALITY '+JSON.stringify({ctx,roles:summarizeDecisionQuality(call,decisionQuality)}));
  console.log('FULL_SNAP_ROLE_RESPONSIBILITIES '+JSON.stringify({ctx,...responsibilities}));
  console.log('FULL_SNAP_ROLE_COVERAGE '+JSON.stringify({ctx,ticks,roles:Object.fromEntries(coverage)}));
 }
}
console.log('FULL_SNAP_GRADER_CONTROLS '+JSON.stringify({controls,witnesses}));
for(const name of ['block_target','gap_fit','tackle_contest','forced_fumble_contest','tackle_draw_record','engaged_shed','possession_role_dispatch'])
 gate(controls[name]>0,{name},'negative_control_not_run',controls);
console.log('FULL_SNAP_REGRESSION '+JSON.stringify({calls:panel.length,executors:2,findings}));
assert.deepEqual(findings,[],'per-role full-snap regression failures');
