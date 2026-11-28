// Unmodified neutral profiles, real assigned 11-on-11 executor; no outcome forcing.
// Known witnesses prove capability; the separately fixed sweep reports every attempt.
import assert from 'node:assert/strict';
import { mkdirSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { simulateAutonomousPlay } from '../engine/autonomous/simulator.js';
import { scenarios,tracePlay } from './audit-liquid-ai-play.mjs';
const out=process.argv[2]??'audit-output/positive-scrimmage';
mkdirSync(out,{recursive:true});
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const bases=scenarios().filter(c=>['liquid-audit:pass','liquid-audit:run'].includes(c.play_id));
const rows=[],witnesses=[];
function check(call,result){
  const r=result.result,ev=result.events;
  if(result.status!=='complete'||!r||!result.diagnostics.reconciliation.ok)return false;
  const gain=(r.final_ball_spot.x_yards-call.situation.yardline_100)*call.situation.offense_direction;
  const ids=new Set(ev.filter(e=>e.type==='assignment_executed').map(e=>e.player_id));
  const roster=[...Object.values(call.offense.lineup),...Object.values(call.defense.lineup)];
  const family=call.offense.call.family, carrier=r.carrier_id;
  const types=family==='pass'?['snap','snap_receive','throw','catch','whistle']:['snap','snap_receive','handoff','whistle'];
  let prev=-1;
  for(const type of types){const i=ev.findIndex((e,j)=>j>prev&&e.type===type);if(i<0)return false;prev=i;}
  return ids.size===22&&roster.every(id=>ids.has(id))&&
    r.possession_team===call.offense.team&&!r.turnover&&!r.fumble&&!r.loose_ball_ruling&&
    (family==='run'?carrier===call.offense.lineup.RB:Object.entries(call.offense.lineup).some(([slot,id])=>['WR1','WR2','WR3','TE','RB'].includes(slot)&&id===carrier))&&
    !ev.some(e=>['pass_interference','interception','fumble'].includes(e.type))&&
    ['tackle','touchdown','out_of_bounds'].includes(r.event)&&
    result.diagnostics.outcome_inputs.length===0&&gain>=1&&Math.abs(r.yards_gained-gain)<=.004;
}
function execute(base,seed,dir,kind){
  const call=structuredClone(base);call.seed=String(seed);
  // Same assigned path as LP, explicit exact-placement wire; do not tune profiles.
  call.situation.legal_placement_version='exact-legal-placement-v1';
  call.situation.offense_direction=dir;
  call.play_id='positive-scrimmage:'+call.offense.call.family+':'+dir+':'+seed;
  const result=simulateAutonomousPlay(call);
  const row={kind,family:call.offense.call.family,seed:call.seed,direction:dir,status:result.status,
    positive:check(call,result),result:result.result,failure:result.failure,reconciliation:result.diagnostics.reconciliation,
    events:Object.fromEntries([...new Set(result.events.map(e=>e.type))].map(t=>[t,result.events.filter(e=>e.type===t).length])),
    input_sha256:hash(call),events_sha256:hash(result.events)};
  rows.push(row);
  if(row.positive&&!witnesses.some(w=>w.family===row.family&&w.direction===dir)){
    const again=simulateAutonomousPlay(call);
    assert.deepEqual(again,result,'deterministic exact replay');
    const trace=tracePlay(call,simulateAutonomousPlay);
    assert.deepEqual(trace.record.result,result.result);
    assert.deepEqual(trace.record.events,result.events);
    const key=row.family+'-'+dir;
    writeFileSync(join(out,key+'-witness.json'),JSON.stringify({engine_commit:head,call,result,trace},null,2));
    witnesses.push(row);
  }
}
for(const base of bases){
  for(const dir of [1,-1]){
    execute(base,base.seed,dir,'previous-witness');
    for(let seed=0;seed<32;seed++)execute(base,seed,dir,'fixed-sweep');
  }
}
const summary={engine_commit:head,scope:'assigned synthetic neutral profiles, not frozen NFL roster or frequency calibration',
  rows:rows.length,witnesses:witnesses.map(w=>({family:w.family,direction:w.direction,seed:w.seed,gain:w.result.yards_gained,terminal:w.result.event,events_sha256:w.events_sha256})),
  cells:bases.flatMap(b=>[1,-1].map(direction=>{
    const a=rows.filter(r=>r.family===b.offense.call.family&&r.direction===direction&&r.kind==='fixed-sweep');
    return {family:b.offense.call.family,direction,attempts:a.length,complete:a.filter(r=>r.status==='complete').length,
      positive:a.filter(r=>r.positive).length,mean_yards:a.reduce((s,r)=>s+(r.result?.yards_gained??0),0)/a.length,
      catch:a.filter(r=>r.events.catch).length,throw:a.filter(r=>r.events.throw).length,interception:a.filter(r=>r.events.interception).length,
      sack:a.filter(r=>r.events.sack).length,fumble:a.filter(r=>r.events.fumble).length};
  }))};
writeFileSync(join(out,'attempts.json'),JSON.stringify(rows,null,2));
writeFileSync(join(out,'summary.json'),JSON.stringify(summary,null,2));
console.log('POSITIVE_SCRIMMAGE '+JSON.stringify(summary));
assert.equal(bases.length,2);
assert.equal(witnesses.length,4,'positive run and completed pass required in both field directions; no seed replacement');
