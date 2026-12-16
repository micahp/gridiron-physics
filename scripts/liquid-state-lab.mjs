// Persistent NDJSON server experiment. No in-process executor calls.
import assert from 'node:assert/strict';
import {auditCallbacks,auditReplay} from './liquid-state-audit.mjs';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {performance} from 'node:perf_hooks';
import {mkdirSync,writeFileSync,appendFileSync,existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {buildSampleCall} from '../test/autonomous-fixtures.mjs';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {exampleAssignments,exampleRunAssignments,withRunCoverage} from '../engine/autonomous/example-assignments.js';

const out=process.argv[2]??'audit-output/unified-server';
const count=Number(process.argv[3]??32);
assert.ok(Number.isInteger(count)&&count>=1&&count<=256,'seeds per cell must be 1..256');
assert.ok(!existsSync(join(out,'manifest.json')),'use a fresh output directory');
mkdirSync(out,{recursive:true});
const seeds=Array.from({length:count},(_,i)=>10000+i);
const concepts=['inside_zone','slant_flat','rpo'],shells=['man','zone','man_blitz','zone_blitz'];
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
writeFileSync(join(out,'manifest.json'),JSON.stringify({head,seeds,concepts,shells,directions:[1,-1],sides:['left','right'],paired_attempts:48*count,
  candidate_operation:'lab_play_unified_v0',control_operation:'lab_play_split',scope:'synthetic persistent server research only'},null,2));
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const child=spawn(process.execPath,['scripts/liquid-state-server.mjs'],{stdio:['pipe','pipe','inherit']});
const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
let id=0,peakRssKiB=null;
function sampleRss(){
  try{const s=readFileSync('/proc/'+child.pid+'/status','utf8');const n=Number(s.match(/^VmHWM:\s+(\d+)/m)?.[1]);
    if(Number.isFinite(n))peakRssKiB=Math.max(peakRssKiB??0,n);}catch{}
}
async function request(op,call){
  const current=++id,t0=performance.now();
  child.stdin.write(JSON.stringify({id:current,op,call})+'\n');
  const next=await lines.next();
  assert.ok(!next.done,'server terminated before response');
  const response=JSON.parse(next.value);
  assert.equal(response.id,current,'NDJSON response correlation');
  sampleRss();
  return {...response,wall_ms:performance.now()-t0};
}
function build(concept,shell,dir,side,seed){
  const run=concept==='inside_zone';
  const call=buildSampleCall({family:run?'run':'pass',concept:run?'inside_zone':'assigned',direction:side,
    snap_type:run?'under_center':'shotgun',coverage:shell.startsWith('man')?'cover_1':'cover_3'});
  call.play_id=[concept,shell,dir,side,seed].join(':');call.seed=String(seed);
  call.situation={...call.situation,legal_placement_version:'exact-legal-placement-v1',offense_direction:dir,yardline_100:dir===1?45:55};
  call.research_playbook_version='playbook-lab-v1';call.player_evaluation_mode='shared_snapshot';call.output_mode='result_only';
  call.assignments=run?withRunCoverage(exampleRunAssignments(side),shell,side):exampleAssignments(concept,shell,side);
  for(const [slot,player] of Object.entries(call.offense.lineup))call.player_profiles[player].personnel_position=personnelPosition(call.offense.formation,slot);
  return call;
}
function summarize(response,call,concept,unified){
  const r=response.value,events=r?.events??[],result=r?.result??null,problems=[];
  const get=t=>events.find(e=>e.type===t),all=t=>events.filter(e=>e.type===t);
  if(!response.ok)problems.push(response.error?.message??'server_error');
  else{
    if(r.status!=='complete')problems.push(r.failure?.reason??'unresolved');
    if(!r.diagnostics.reconciliation?.ok)problems.push(...(r.diagnostics.reconciliation?.problems??['reconciliation_missing']));
    if(unified&&r.diagnostics.scrimmage_kernel!=='unified-scrimmage-v0')problems.push('default_not_unified');
    if(r.diagnostics.assignments_executed!==22||r.trajectory.roster.length!==22)problems.push('actor_coverage');
    const snap=get('snap'),receipt=get('snap_receive'),handoff=get('handoff'),release=get('throw')??get('throw_away'),read=get('rpo_read');
    if(!snap||!receipt||events.indexOf(receipt)<=events.indexOf(snap))problems.push('snap_order');
    if(all('handoff').length>1||handoff&&release)problems.push('contradictory_transfer');
    if(handoff&&(handoff.from!==call.offense.lineup.QB||handoff.to!==call.offense.lineup.RB||events.indexOf(handoff)<=events.indexOf(receipt)))problems.push('handoff_identity_or_order');
    if(concept==='inside_zone'&&release||concept==='slant_flat'&&handoff)problems.push('wrong_family_action');
    if(concept==='rpo'&&(handoff&&(!read||read.choice!=='give'||events.indexOf(read)>=events.indexOf(handoff))||read?.choice==='give'&&!handoff))problems.push('mesh_evidence');
  }
  return {problems,status:r?.status??'error',kernel:r?.diagnostics?.scrimmage_kernel??'split',
    event:result?.event??null,yards:result?.yards_gained??null,turnover:result?.turnover??null,
    handoff:!!get('handoff'),throw:!!get('throw'),throwaway:!!get('throw_away'),catch:!!get('catch'),
    branch:get('rpo_read')?.choice??null,block_contacts:all('block_engage').length,
    engine_ms:response.engine_ms??null,wall_ms:response.wall_ms,
    replay_hash:r?hash({result,events,status:r.status,failure:r.failure}):null};
}
const baseline=new Map(readFileSync('data/research/liquid-state-lab-192/attempts.jsonl','utf8').trim().split('\n').map(line=>{const r=JSON.parse(line);return [r.call_sha256,r]}));
const rows=[];const started=performance.now();
try{
  // Explicit checks on the real server boundary: unadmitted call is visibly
  // compatibility-only; the normal play operation uses the current default.
  const warm=build('slant_flat','zone',1,'right',seeds[0]);
  const first=await request('lab_play_unified_v0',warm),again=await request('lab_play_unified_v0',warm);
  assert.equal(first.ok,true);assert.equal(first.value.diagnostics.scrimmage_kernel,'unified-scrimmage-v0');
  assert.deepEqual(first.value,again.value,'server deterministic replay');
  const outside=structuredClone(warm);outside.assignments=exampleAssignments('curls','zone','right');
  const legacy=await request('lab_play_unified_v0',outside);
  assert.equal(legacy.ok,true);assert.equal(legacy.value.diagnostics.scrimmage_kernel,'split-compatibility');
  assert.ok(legacy.value.diagnostics.scrimmage_admission_reason);
  const normal=await request('play',warm), current=await request('lab_play',warm);
  assert.equal(normal.ok,true);assert.equal(normal.value.diagnostics.scrimmage_kernel,'unified-local-possession-v1');
  assert.deepEqual(normal.value,current.value,'same call through both server aliases');
  for(const concept of concepts)for(const shell of shells)for(const dir of [1,-1])for(const side of ['left','right'])for(const seed of seeds){
    const call=build(concept,shell,dir,side,seed);
    const candidateResponse=await request('lab_play_unified_v0',call),controlResponse=await request('lab_play_split',call);
    const candidateReplay=await request('lab_play_unified_v0',call),controlReplay=await request('lab_play_split',call);
    const candidate=summarize(candidateResponse,call,concept,true),control=summarize(controlResponse,call,concept,false);
    const expected=[...Object.values(call.offense.lineup),...Object.values(call.defense.lineup)];
    const audit=candidateResponse.audit??{}, controlAudit=controlResponse.audit??{};
    const original=baseline.get(hash(call));
    const replayCandidate=summarize(candidateReplay,call,concept,true), replayControl=summarize(controlReplay,call,concept,false);
    for(const [name,response,a,summary,replay] of [['candidate',candidateResponse,audit,candidate,replayCandidate],['control',controlResponse,controlAudit,control,replayControl]]) {
      if(!response.ok || auditCallbacks(expected,a).status!=='verified') summary.problems.push('callback_coverage');
      if(auditReplay(summary.replay_hash,replay.replay_hash,original?.[name]?.replay_hash).status!=='verified') summary.problems.push('replay_or_baseline_mismatch');
    }
    const row={concept,shell,dir,side,seed,call_sha256:hash(call),candidate,control,actor_callbacks:audit.coverage??{},ticks:audit.ticks??0,missing_callbacks:expected.filter(id=>!audit.coverage?.[id]),callback_errors:audit.callbackErrors??[],audit_types:[...new Set((audit.decisions??[]).map(x=>x.type))]};
    appendFileSync(join(out,'decision-audit.jsonl'),JSON.stringify({concept,shell,dir,side,seed,assignments:call.assignments,ratings:call.player_profiles,candidate:{decisions:audit.decisions??[],events:candidateResponse.value?.events??[],callback_errors:audit.callbackErrors??[]},control:{decisions:controlAudit.decisions??[],events:controlResponse.value?.events??[],callback_errors:controlAudit.callbackErrors??[]}})+'\n');
    rows.push(row);appendFileSync(join(out,'attempts.jsonl'),JSON.stringify(row)+'\n');
    if(candidate.problems.length||control.problems.length||seed===seeds[0]){
      writeFileSync(join(out,call.play_id.replaceAll(':','_')+'.json'),JSON.stringify({call,candidateResponse,controlResponse}));
    }
  }
  function metrics(rs){
    const ms=rs.map(r=>r.engine_ms).filter(Number.isFinite).sort((a,b)=>a-b),ys=rs.map(r=>r.yards).filter(Number.isFinite);
    const q=p=>ms.length?ms[Math.ceil(p*ms.length)-1]:null;
    return {attempts:rs.length,clean:rs.filter(r=>!r.problems.length).length,
      positive:ys.filter(y=>y>0).length,negative:ys.filter(y=>y<0).length,
      mean_yards:ys.length?ys.reduce((a,b)=>a+b,0)/ys.length:null,
      throws:rs.filter(r=>r.throw).length,catches:rs.filter(r=>r.catch).length,throwaways:rs.filter(r=>r.throwaway).length,
      turnovers:rs.filter(r=>r.turnover).length,gives:rs.filter(r=>r.branch==='give'&&r.handoff).length,
      passes:rs.filter(r=>r.branch==='pass'&&(r.throw||r.throwaway)).length,
      p50_engine_ms:q(.5),p95_engine_ms:q(.95),p99_engine_ms:q(.99)};
  }
  const summary=Object.fromEntries(concepts.map(c=>[c,Object.fromEntries(['candidate','control'].map(k=>[k,metrics(rows.filter(r=>r.concept===c).map(r=>r[k]))]))]));
  const missing=[];
  for(const concept of concepts)for(const shell of shells)for(const dir of [1,-1])for(const side of ['left','right']){
    const rs=rows.filter(r=>r.concept===concept&&r.shell===shell&&r.dir===dir&&r.side===side).map(r=>r.candidate);
    if(!rs.some(r=>!r.problems.length&&(concept==='inside_zone'?r.handoff:concept==='slant_flat'?r.throw||r.throwaway:r.branch==='give'&&r.handoff||r.branch==='pass'&&(r.throw||r.throwaway))))missing.push([concept,shell,dir,side]);
  }
  const elapsed=(performance.now()-started)/1000;
  const report={head,summary,paired_attempts:rows.length,server_requests:id,wall_seconds:elapsed,
    peak_server_rss_kib:peakRssKiB,missing_cells:missing,
    candidate_failures:rows.filter(r=>r.candidate.problems.length).length,
    control_failures:rows.filter(r=>r.control.problems.length).length,
    full_game_valid:false};
  writeFileSync(join(out,'summary.json'),JSON.stringify(report,null,2));
  console.log('UNIFIED_SERVER '+JSON.stringify(report));
  writeFileSync(join(out,'role-state-coverage.json'),JSON.stringify({plays:rows.length,missing_callback_plays:rows.filter(r=>r.missing_callbacks.length).length,callback_error_plays:rows.filter(r=>r.callback_errors.length).length,audit_types:[...new Set(rows.flatMap(r=>r.audit_types))],limitations:['Hooks do not expose complete player states, information ages, or every decision trigger.']},null,2));
  writeFileSync(join(out,'unsupported-situations.json'),JSON.stringify({scope:'Three unified concepts only; other concepts and special teams require separate witnesses.',unsupported:['power_o','jet_sweep','pitch','screen','deep_pass','scramble','interception_response','fumble_recovery','goal_line','punt','kickoff','blocked_field_goal']},null,2));
  assert.equal(report.candidate_failures,0,'candidate structural gate');
  assert.equal(report.control_failures,0,'control structural gate');
  assert.equal(missing.length,0,'missing mechanism cells');
  assert.ok(summary.rpo.candidate.gives&&summary.rpo.candidate.passes,'both RPO branches required');
}finally{child.stdin.end();}
