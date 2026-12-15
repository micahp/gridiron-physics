// Matched research panel. The existing unified kernel is the frozen control.
// Truth snapshots below are evaluator-only and never passed to the policy.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,appendFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {World} from '../engine/world.js';
import {simulateAutonomousPlay,simulateFrozenUnifiedScrimmage,simulateLocalPossessionScrimmage} from '../engine/autonomous/simulator.js';
import {buildSampleCall} from '../test/autonomous-fixtures.mjs';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {exampleAssignments,exampleRunAssignments,withRunCoverage} from '../engine/autonomous/example-assignments.js';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const replay=r=>hash({result:r.result,events:r.events,status:r.status,failure:r.failure});
import {build} from '../engine/autonomous/research-call.js';
export function inspectCandidate(call){
 const prior=World.prototype.auditDecision,step=World.prototype.step;
 const rows=[],dispatch=[],truth=new Map(),roles={},violations=[],latch={};let latched=0;
 const timeKey=t=>Number(t).toFixed(8);
 let callbacks=0;
 World.prototype.step=function(dt,brain,after){
  truth.set(timeKey(this.t),{time:this.t,holder:this.ball.holder?.id??null,state:this.ball.state});
  return step.call(this,dt,p=>{
   const old=p.ai.lastPhase;brain(p);callbacks++;
   if(p.ai.lastPhase&&p.ai.lastPhase!=='local-cadence')violations.push({kind:'hidden_phase_scheduler',actor:p.id,phase:p.ai.lastPhase,old});
  },after);
 };
 World.prototype.auditDecision=function(type,data){
  if(type==='local_possession_recognition'){
   const observed=data.observed_at_s==null?null:truth.get(timeKey(data.observed_at_s))??null;
   const row={...JSON.parse(JSON.stringify(data)),time:this.t,observed_truth:observed,current_truth:{holder:this.ball.holder?.id??null,state:this.ball.state}};
   rows.push(row);
   // A carrier kept by identity (ball track lost) needs an earlier observed
   // possession of that player as its evidence time, nothing newer, and a
   // delivered body sample within ordinary body memory (1.6 s). Other
   // carriers need a ball sample no older than 0.5 s.
   if(data.kind==='carrier'&&data.retained==='identity'){
    if(!data.estimate||data.last_possession_id!==data.carrier_id||data.latest_event!=='possession'||data.observed_at_s!==data.last_possession_observed_at_s||
      !Number.isFinite(data.observed_at_s)||data.observed_at_s>this.t+1e-8||!Number.isFinite(data.tracked_at_s)||data.tracked_at_s>this.t+1e-8||this.t-data.tracked_at_s>1.60000001)
     violations.push({kind:'unsupported_retained_carrier',row});
   }else if(data.kind==='carrier'&&(!data.estimate||!data.ball||!Number.isFinite(data.observed_at_s)||data.observed_at_s>this.t+1e-8||this.t-data.observed_at_s>.50000001))violations.push({kind:'missing_or_stale_carrier_evidence',row});
  }
  // The approved carrier latch (59439db, 390e615): a defender keeps his own
  // confirmed opposing carrier while his hypothesis is unknown or unconfirmed.
  // It is legitimate only with that earlier read on record, at that evidence
  // time, and with no contradiction read since.
  if(type==='local_role_dispatch'||type==='local_possession_recognition'){
   const own=latch[data.player_id]??={carrier:null};
   if(type==='local_possession_recognition'){
    const team=this.players.find(p=>p.id===data.player_id)?.team;
    if(data.kind==='carrier'&&data.team!==team){if(!data.retained||own.carrier?.id!==data.carrier_id)own.carrier={id:data.carrier_id,seen:new Set()};own.carrier.seen.add(data.observed_at_s);}
    else if(!['unknown','candidate'].includes(data.kind))own.carrier=null;
   }
  }
  if(type==='local_role_dispatch'){
   const row={...data,time:this.t};dispatch.push(row);
   const last=rows.at(-1),team=this.players.find(p=>p.id===data.player_id)?.team;
   const expected=last?.kind==='carrier'?(last.team===team?'support':'pursuit'):last?.kind==='loose'?'recover':'assignment';
   const held=latch[data.player_id]?.carrier;
   const retained=team==='D'&&data.role==='pursuit'&&data.known_kind==='carrier'&&['unknown','candidate'].includes(last?.kind)&&
     last?.player_id===data.player_id&&last?.time===this.t&&held?.id===data.target_id&&held.seen.has(data.observed_at_s);
   if(retained)latched++;
   else if(last?.player_id!==data.player_id||last?.time!==this.t||expected!==data.role)violations.push({kind:'dispatch_without_local_evidence',row,last});
   const role=roles[data.player_id]??={assignment:0,pursuit:0,support:0,recover:0};
   role[data.role]++;
  }
 };
 try{
  const r=simulateLocalPossessionScrimmage(call);
  return {r,rows,dispatch,roles,callbacks,violations,latched};
 }finally{World.prototype.step=step;if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;}
}
export {build};
if(process.argv[1]?.endsWith('verify-local-possession.mjs')){
 const [out,n='4']=process.argv.slice(2),count=Number(n);
 assert.ok(out&&!existsSync(out)&&Number.isInteger(count)&&count>=1&&count<=32,'fresh output, 1..32 seeds');
 mkdirSync(out,{recursive:true});
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),started=performance.now();
 const frozen=new Map(readFileSync('data/research/unified-scrimmage-server-cedea53/attempts.jsonl','utf8').trim().split('\n').map(JSON.parse).map(r=>[r.call_sha256,r]));
 assert.equal(frozen.size,1536);
 const groups={},errors=[],rows=[];
 writeFileSync(join(out,'manifest.json'),JSON.stringify({head,control:'cedea53e6226901ad37b83f64b8a375c46e11c15',count,expected_pairs:48*count,scope:'explicit local-possession candidate versus unchanged unified control'},null,2));
 for(const concept of ['inside_zone','slant_flat','rpo'])for(const shell of ['man','zone','man_blitz','zone_blitz'])for(const dir of [1,-1])for(const side of ['left','right'])for(let seed=10000;seed<10000+count;seed++){
  const c=build(concept,shell,dir,side,seed),key=hash(c),name=c.play_id,problems=[];
  try{
   const control=simulateFrozenUnifiedScrimmage(structuredClone(c)),plain=simulateAutonomousPlay(structuredClone(c)),trace=inspectCandidate(structuredClone(c)),candidate=trace.r;
   const ref=frozen.get(key);
   if(!ref||replay(control)!==ref.candidate.replay_hash)problems.push('frozen_control_hash_mismatch');
   if(replay(candidate)!==replay(plain))problems.push('candidate_instrumentation_changed_replay');
   if(control.status!=='complete'||!control.diagnostics?.reconciliation?.ok||candidate.status!=='complete'||!candidate.diagnostics?.reconciliation?.ok)problems.push('structural_failure');
   if(candidate.diagnostics?.scrimmage_kernel!=='unified-local-possession-v1')problems.push('wrong_kernel');
   if(trace.violations.length)problems.push('local_dispatch_violation');
   if(!trace.callbacks||!trace.rows.length||!trace.dispatch.length)problems.push('missing_live_evidence');
   const held=trace.rows.filter(x=>x.kind==='carrier'),comp=held.filter(x=>x.observed_truth);
   const summarize=r=>({status:r.status,failure:r.failure,result:r.result,hash:replay(r),events:r.events.filter(x=>['handoff','throw','throw_away','catch','interception','fumble','fumble_recovery','sack','tackle_attempt','broken_tackle','rpo_read','whistle'].includes(x.type))});
   const row={name,concept,shell,dir,side,seed,call_sha256:key,control:summarize(control),candidate:summarize(candidate),problems,callbacks:trace.callbacks,recognitions:held.length,comparable:comp.length,
    correct_at_sample:comp.filter(x=>x.observed_truth.holder===x.carrier_id).length,
    mismatch_at_sample:comp.filter(x=>x.observed_truth.holder!==x.carrier_id).length,
    mismatch_now:held.filter(x=>x.current_truth.holder!==x.carrier_id).length,roles:trace.roles};
   rows.push(row);appendFileSync(join(out,'attempts.jsonl'),JSON.stringify(row)+'\n');
   appendFileSync(join(out,'recognition.jsonl'),JSON.stringify({name,rows:trace.rows,dispatch:trace.dispatch,violations:trace.violations})+'\n');
   if(problems.length)errors.push({name,problems});
  }catch(e){errors.push({name,error:String(e.stack??e)});}
 }
 for(const c of ['inside_zone','slant_flat','rpo']){
  const subset=rows.filter(r=>r.concept===c);
  const stats=k=>{const v=subset.map(r=>r[k]),ys=v.map(x=>x.result?.yards_gained).filter(Number.isFinite);return {n:v.length,complete:v.filter(x=>x.status==='complete').length,mean_yards:ys.length?ys.reduce((a,b)=>a+b,0)/ys.length:null,negative:ys.filter(y=>y<0).length,positive:ys.filter(y=>y>0).length,turnovers:v.filter(x=>x.result?.turnover).length,catches:v.filter(x=>x.events.some(e=>e.type==='catch')).length,throws:v.filter(x=>x.events.some(e=>e.type==='throw')).length}};
  groups[c]={control:stats('control'),candidate:stats('candidate'),recognitions:subset.reduce((a,r)=>a+r.recognitions,0),sample_mismatches:subset.reduce((a,r)=>a+r.mismatch_at_sample,0),comparable:subset.reduce((a,r)=>a+r.comparable,0)};
 }
 const report={head,expected:48*count,attempts:rows.length,groups,errors,seconds:(performance.now()-started)/1000,causal_certified:false,full_game_valid:false};
 writeFileSync(join(out,'summary.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 assert.equal(rows.length,48*count);assert.deepEqual(errors,[]);
}
