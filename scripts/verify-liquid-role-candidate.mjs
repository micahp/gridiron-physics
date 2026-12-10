// Candidate checks over the same frozen component sweep. Existing fixtures and actual native
// executor callbacks, not policy replacements or an outcome-rate benchmark.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tracePlay, scenarios } from './audit-liquid-ai-play.mjs';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { simulateAutonomousSpecialTeams } from '../engine/autonomous/special-teams.js';
import { exampleRunAssignments } from '../engine/autonomous/example-assignments.js';
import { buildSampleCall } from '../test/autonomous-fixtures.mjs';

const ids = ['K', ...Array.from({ length: 10 }, (_, i) => `C${i}`), 'R',
  ...Array.from({ length: 10 }, (_, i) => `B${i}`)];
function call({ kind = 'punt', seed = 42, cth = 78, kpw = 70, kac = 70, awr = 70, spd = 76,
  rush = 70, protect = 70, ratingOverrides = {} } = {}) {
  const profiles = Object.fromEntries(ids.map((id) => {
    const unit = id === 'R' ? 'returner' : id.startsWith('C') ? 'coverage'
      : id.startsWith('B') ? 'blocker' : 'specialist';
    const ratings = { SPD: id === 'R' ? spd : 76, ACC: 75, AGI: 75, STR: 68,
      AWR: id === 'R' ? awr : 70, PUR: 75, TAK: 70,
      BSH: id.startsWith('B') || id === 'R' ? rush : 70,
      RBK: 70, IBL: id.startsWith('C') ? protect : 70, CTH: id === 'R' ? cth : 78,
      CAR: 78, BCV: 75, ELU: 75, TRK: 65, PRC: 70,
      KPW: id === 'K' ? kpw : 70, KAC: id === 'K' ? kac : 70 };
    Object.assign(ratings, ratingOverrides[unit] ?? {});
    return [id, { ratings, physics: {} }];
  }));
  return {
    schema_version: 'gridiron.autonomous-special-teams.v1', kind, seed,
    kicking_team: 'A', receiving_team: 'B',
    yardline_100: kind === 'punt' ? 45 : kind === 'field_goal' ? 35 : 65,
    ball_lateral_yards: 26.67,
    lineups: {
      kicking: { [kind === 'punt' ? 'punter' : 'kicker']: 'K', coverage: ids.slice(1, 11) },
      receiving: { returner: 'R', blockers: ids.slice(12) },
    },
    player_profiles: profiles,
  };
}

const out=process.argv[2]??'audit-output';
mkdirSync(out,{recursive:true});
const existing=scenarios();
const calls=existing.filter(c=>c.offense?.call.family==='pass');
calls.push(...calls.map(c=>({...structuredClone(c),play_id:c.play_id+':detailed',behavior_mode:'detailed'})));
calls.push(existing.find(c=>c.play_id==='liquid-audit:run'));
const failedRun=buildSampleCall({family:'run',direction:'right',front:'nickel_over'});
failedRun.play_id='liquid-audit:original-run-fumble-19';
failedRun.seed='19';failedRun.situation.yardline_100=40;
failedRun.assignments=exampleRunAssignments('right');
failedRun.player_evaluation_mode='shared_snapshot';
failedRun.player_profiles['ne-rb'].ratings.CAR=1;
for(const id of Object.values(failedRun.defense.lineup))Object.assign(failedRun.player_profiles[id].ratings,{TAK:99,STR:99,PRC:99});
calls.push(failedRun);
calls.push(...existing.filter(c=>c.schema_version==='gridiron.autonomous-special-teams.v1'));
calls.push(call({kind:'punt',seed:42}),call({kind:'kickoff',seed:29}),call({kind:'field_goal',seed:42}),
  call({kind:'punt',seed:0,cth:99,awr:99,spd:99}),call({kind:'kickoff',seed:2,cth:1}));
const summaries=[];
for(const [index,input] of calls.entries()){
  const special=input.schema_version==='gridiron.autonomous-special-teams.v1';
  const runner=special?simulateAutonomousSpecialTeams:simulateAutonomousPlay;
  const control=runner(input), trace=tracePlay(input,runner);
  assert.deepEqual(trace.record.result,control.result);
  assert.deepEqual(trace.record.events,control.events);
  assert.equal(trace.record.status,control.status);
  const reasons=[...trace.ticks.flatMap(t=>t.reasons),...trace.outside_tick_reasons];
  const counts={};
  const roleReads=reasons.filter(r=>r.type==='role_observation');
  for(const row of reasons)counts[row.type]=(counts[row.type]??0)+1;
  const memory=trace.ticks.flatMap(t=>t.memory);
  const first=(type)=>reasons.find(r=>r.type===type)??null;
  const byCapture=new Set(memory.filter(m=>m.op==='capture'&&m.result?.visible)
    .map(m=>m.observer+'|'+m.target+'|'+m.at_s.toFixed(8)));
  for(const row of roleReads){
    if(!row.estimate)continue;
    assert.ok(row.t_s-row.estimate.observedAt+1e-8>=row.reaction_delay_s,'delivered after delay');
    assert.ok(byCapture.has(row.player_id+'|'+row.target_id+'|'+row.estimate.observedAt.toFixed(8)),'observed estimate must have visible provenance');
    assert.ok(row.estimate.confidence>=.12);
  }
  for(const row of reasons.filter(r=>r.type==='contest_draw'))assert.equal(row.recognized,true,'intentional catch or interception requires recognition');
  for(const row of reasons.filter(r=>r.type==='run_fumble_draw'||r.type==='forced_fumble_draw'))
    assert.equal(row.success,row.draw<row.chance,'fumble uses original probability draw');
  for(const row of reasons.filter(r=>r.type==='man_coverage_tracking'))assert.ok(['memory','assigned_landmark'].includes(row.target_source));
  for(const row of reasons.filter(r=>r.type==='field_goal_block_geometry')){
    assert.equal(row.kick_launched,true);assert.ok(row.blocker_distance_m<=row.reach_m+1e-8);
    const launch=trace.record.events.find(e=>e.type==='field_goal_kick');
    assert.ok(launch&&launch.t<=row.t_s);
  }
  for(const e of trace.record.events.filter(e=>e.type==='fair_catch'))
    assert.ok(trace.record.events.some(s=>s.type==='fair_catch_signal'&&s.player_id===e.player_id&&s.t<e.t),'signal precedes possession');
  const eventTypes={};
  for(const event of trace.record.events)eventTypes[event.type]=(eventTypes[event.type]??0)+1;
  const intents={};
  const firstIntent={};
  for(const tick of trace.ticks)for(const d of tick.decisions){
    const a=d.after.ai.assignment;
    if(!a)continue;
    const key=d.id+'|'+a;
    intents[key]=(intents[key]??0)+1;
    if(!firstIntent[key])firstIntent[key]={t:tick.before.time_s,role:d.role,assignment:a,
      desired_velocity_mps:d.after.desired_velocity_mps,ball:tick.before.ball.state,holder:tick.before.ball.holder??null};
  }
  const lastReceiverReads=new Map();
  const receiverDraws=[];
  for(const row of reasons.slice().sort((a,b)=>a.t_s-b.t_s)){
    if(row.type==='receiver_ball_read'&&row.estimate)lastReceiverReads.set(row.player_id,row);
    if(row.type==='contest_draw'&&row.kind==='receiver_catch')receiverDraws.push({
      ...row,prior_receiver_read:lastReceiverReads.get(row.player_id)??null});
  }
  const highRecoveries=reasons.filter(r=>['blocked_kick_recovery_geometry','muffed_kick_recovery_geometry'].includes(r.type)&&r.ball_z_m>0.24);
  assert.equal(highRecoveries.length,0,'no ground-only recovery attempt above its envelope');
  const summary={index,id:input.play_id??input.kind,seed:input.seed,mode:input.behavior_mode??null,
    role_reads:roleReads.length,delivered_role_reads:roleReads.filter(x=>x.estimate).length,
    role_channels:[...new Set(roleReads.map(x=>x.channel))],
    status:trace.record.status,result:trace.record.result, failure:trace.record.failure??null,
    ticks:trace.ticks.length,reason_counts:counts,event_counts:eventTypes,
    qb_truth_reads:reasons.filter(r=>r.type==='qb_receiver_input'&&r.source==='live_truth').length,
    qb_memory_reads:reasons.filter(r=>r.type==='qb_receiver_input'&&r.source==='memory'&&r.estimate).length,
    receiver_draws:receiverDraws,protection_first:first('protection_target'),check_release_first:first('check_release_read'),
    rush_first:first('pass_rush_read'),run_support_first:first('run_support_observation'),
    run_fumble_draws:reasons.filter(r=>r.type==='run_fumble_draw'),
    kick_block:first('field_goal_block_geometry'),high_kick_recovery_attempts:highRecoveries,
    memory_capture_count:memory.filter(m=>m.op==='capture').length,
    assignment_count:trace.record.diagnostics.assignments_executed??null,
    reconciliation:trace.record.diagnostics.reconciliation??null,
    events:trace.record.events.filter(e=>['catch','interception','fumble','fumble_recovery','muff','kick_recovery','fair_catch','kick_blocked','field_goal_kick','snap_catch','whistle','simulation_failure'].includes(e.type))};
  summaries.push(summary);
  writeFileSync(join(out,'component-sweep-'+index+'.json'),JSON.stringify({summary,firstIntent,intents},null,2));
  console.log('ROLE_CANDIDATE '+JSON.stringify(summary));
}
writeFileSync(join(out,'component-sweep-summary.json'),JSON.stringify(summaries,null,2));
assert.equal(summaries.length,calls.length);
assert.ok(summaries.every(r=>r.qb_truth_reads===0),'assigned QB must never use legacy truth reads');
assert.ok(summaries.filter(r=>r.mode==='retro').some(r=>r.qb_memory_reads>0)&&summaries.filter(r=>r.mode==='detailed').some(r=>r.qb_memory_reads>0),'both cadences consume delivered memory');
assert.ok(summaries.some(r=>r.protection_first)&&summaries.some(r=>r.rush_first),'protection and rush must execute');
assert.ok(summaries.some(r=>r.run_support_first),'run support must execute');
assert.ok(summaries.some(r=>r.role_channels.includes('run-block')),'run block observations must execute');
assert.ok(summaries.some(r=>r.role_channels.includes('fg-protection')),'FG protection observations must execute');
// Actual positive transition witnesses are verified separately. Absence here is not acceptance.
console.log('ROLE_CANDIDATE_COMPLETE '+JSON.stringify({calls:summaries.length,completed:summaries.filter(r=>r.status==='complete').length,failed:summaries.filter(r=>r.status!=='complete').length}));
