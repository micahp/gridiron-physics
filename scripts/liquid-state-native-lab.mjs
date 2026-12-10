// Dedicated native-tick audit, not a production-server replacement.
// Frozen real-server hashes are the reference; also compare an uninstrumented
// native execution for every arm. Stream a single play at a time to disk.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,appendFileSync,readFileSync,existsSync,openSync,writeSync,closeSync,statfsSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {buildSampleCall,profileFor} from '../test/autonomous-fixtures.mjs';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {exampleAssignments,exampleRunAssignments,examplePowerAssignments,exampleJetAssignments,examplePitchAssignments,withCombinationBlocking,withRunCoverage} from '../engine/autonomous/example-assignments.js';
import {simulateFrozenUnifiedScrimmage,simulateSplitScrimmage} from '../engine/autonomous/simulator.js';
import {tracePlay} from './liquid-state-native-trace.mjs';
import {specs} from './liquid-state-rare-fixtures.mjs';
import {auditObservation} from './liquid-state-audit.mjs';
import {checkPair} from './liquid-state-transition-check.mjs';
const [out,n='4',...flags]=process.argv.slice(2),count=Number(n);
const playbookPath=flags.find(x=>x.startsWith('--playbook-attempts='))?.slice('--playbook-attempts='.length);
const playbookManifest=playbookPath?JSON.parse(readFileSync(new URL('../test/fixtures/playbook-lab-v1.json',import.meta.url),'utf8')):null;
const playbookRows=playbookPath?readFileSync(playbookPath,'utf8').trim().split('\n').map(JSON.parse):null;
const compact=flags.includes('--compact')||(!!playbookPath&&!flags.includes('--full-traces'));
const resumePath=flags.find(x=>x.startsWith('--resume-attempts='))?.slice('--resume-attempts='.length);
assert.ok(!resumePath||playbookPath,'resume is restricted to frozen split playbook');
const priorRows=resumePath?readFileSync(resumePath,'utf8').trim().split('\n').map(JSON.parse):[];
const priorByName=new Map(priorRows.map(r=>[r.name,r]));assert.equal(priorByName.size,priorRows.length,'duplicate resume attempt');
const resumed=[];let skipped=0;
const runBuilders={inside_zone:exampleRunAssignments,power_o:examplePowerAssignments,jet_sweep:exampleJetAssignments,pitch:examplePitchAssignments};
const combination=false;
assert.ok(out&&!existsSync(out)&&Number.isInteger(count)&&count>=1&&count<=4,'fresh dir and 1..4 seeds');
mkdirSync(join(out,'traces'),{recursive:true});
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const replay=r=>hash({result:r.result,events:r.events,status:r.status,failure:r.failure});
const key=r=>[r.concept,r.shell,r.dir,r.side,r.seed].join(':');
const frozen=readFileSync('data/research/unified-scrimmage-server-cedea53/attempts.jsonl','utf8').trim().split('\n').map(JSON.parse);
const old=new Map(frozen.map(r=>[key(r),r]));assert.equal(old.size,1536);
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const concepts=['inside_zone','slant_flat','rpo'],shells=['man','zone','man_blitz','zone_blitz'];
writeFileSync(join(out,'manifest.json'),JSON.stringify({head,frozen:'cedea53e6226901ad37b83f64b8a375c46e11c15',count,concepts,shells,expected_pairs:playbookPath?0:48*count,expected_playbook_attempts:playbookRows?.length??0,compact,resume_attempts:resumePath??null,scope:'native research instrumentation; no policy changes'},null,2));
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

function buildPlaybook(play,pkg,coverage,dir,side,seed){
  const pass=play.family==='pass';
  const call=buildSampleCall({family:play.family,concept:pass?'assigned':play.id,
    direction:side,snap_type:pass?'shotgun':'under_center',coverage:coverage.startsWith('man')?'cover_1':'cover_3'});
  call.seed=String(seed);
  call.play_id=[play.id,pkg.id,coverage,dir,side,seed].join(':');
  call.situation.legal_placement_version='exact-legal-placement-v1';
  call.situation.offense_direction=dir;
  call.situation.yardline_100=dir===1?45:55;
  call.situation.ball_lateral_yards=160/6;
  call.offense.formation=pkg.formation;
  call.player_evaluation_mode='shared_snapshot';
  call.research_playbook_version='playbook-lab-v1';
  call.output_mode='full';
  if(pkg.id!=='11'){
    // WR3 is the explicit flex ALIGNMENT SLOT; a distinct TE2/FB player fills it.
    const old=call.offense.lineup.WR3;
    const id=pkg.id==='12'?'ne-te2':'ne-fb';
    call.offense.lineup.WR3=id;
    delete call.player_profiles[old];
    call.player_profiles[id]=profileFor(pkg.id==='12'?'TE':'RB','O');
    call.player_profiles[id].physics.mass=112;
    if(pass)for(const k of ['IBL','BCV','TRK','CIT'])delete call.player_profiles[id].ratings[k];
  }
  for(const [slot,id] of Object.entries(call.offense.lineup))call.player_profiles[id].personnel_position=personnelPosition(pkg.formation,slot);
  if(pass){
    call.assignments=exampleAssignments(play.id==='flat_first'?'slant_flat':play.id,coverage,side);
    if(play.id==='flat_first')call.assignments.offense.QB.read_order=['WR3','WR2','WR1','RB'];
    call.behavior_mode='retro';
  }else{
    call.assignments=withRunCoverage(runBuilders[play.id](side),coverage,side);
    if(combination)call.assignments=withCombinationBlocking(call.assignments,side);
    if(pkg.id==='21'){
      call.assignments.offense.WR3={kind:'block',target_slot:'MLB'};
      if(play.id==='power_o')call.assignments.offense[side==='left'?'LT':'RT'].target_slot=side==='left'?'LDT':'RDT';
    }
  }
  return call;
}


const hard=[],matrix=[],negative={},started=performance.now();
// Do not fill the host. No automatic deletion or overwriting of prior evidence.
function checkSpace(){const fs=statfsSync(out);const free=fs.bavail*fs.bsize;if(free<128*1024*1024)throw Error('insufficient available disk: '+free+' bytes; preserve output and choose another filesystem');}
let diskStopped=false;let arms=0,causalFailures=0;
const labelState=p=>JSON.stringify([p.mode,p.down,p.has_ball,p.engaged_with??null,p.ai.assignment??null,p.ai.runnerState??null,p.ai.quarterbackState??null,p.ai.runRecognized??null,p.ai.routeIndex??null,p.ai.protectionReleased??null]);
function inspect(t,expected){
 const problems=[],causal=[],gaps=[];
 const ids=t.decisions.map(d=>d.id);
 if(ids.length!==expected.length||new Set(ids).size!==expected.length||expected.some(id=>!ids.includes(id)))problems.push('callback_coverage');
 for(const d of t.decisions){
   if(d.id!==d.before.id||d.id!==d.after.id||d.ended_before)problems.push('invalid_actor_or_terminal_transition');
   if(d.strategic_evaluation&&d.memory_start===d.memory_end&&d.reason_start===d.reason_end)gaps.push(d.id);
 }
 for(const m of t.memory.filter(m=>m.op==='estimate'&&m.result)){
   if(m.visible_capture_available_at_s==null||m.delivered_at_s==null){causal.push({kind:'missing_visible_capture',memory:m});continue;}
   const check=auditObservation({observed_time:m.observed_at_s,delivered_time:m.delivered_at_s,decision_time:m.at_s+1e-8,source:'local_memory'},['local_memory']);
   if(check.status!=='verified'||m.delivered_at_s+1e-8<m.visible_capture_available_at_s)causal.push({kind:'memory_timing',memory:m,check});
   if(m.active_actor!=null&&m.observer!=null&&m.active_actor!==m.observer)causal.push({kind:'cross_actor_memory_read',memory:m});
 }
 for(const a of t.reasons)if(['live_qb_truth','live_carrier_truth','live_receiver_truth','referee_truth'].includes(a.source??a.target_source))causal.push({kind:'declared_truth_source',reason:a});
 return {problems,causal,gaps};
}
function runArm(name,c,runner,reference=null){
 const expected=c.offense?[...Object.values(c.offense.lineup),...Object.values(c.defense.lineup)]:[...new Set([...Object.values(c.lineups.kicking).flat(),...Object.values(c.lineups.receiving).flat()])];
 const before=hash(c),plain=runner(c),plainHash=replay(plain),roles={},problems=[],causal=[];let ticks=0,callbacks=0;
 const path=join(out,'traces',name.replace(/[^a-zA-Z0-9_-]/g,'_')+'.jsonl'),fd=compact?null:openSync(path,'wx');
 const put=row=>{if(fd!==null)writeSync(fd,JSON.stringify(row)+'\n');};
 let previousPhysics=null;
 const named={verified:0,unknown:0,failed:0};
 const check=(a,b,stage,index)=>{if(!a||!b)return;const x=checkPair(a,b,stage);named.verified+=x.verified.length;named.unknown+=x.unknown.length;named.failed+=x.failures.length;
   for(const f of x.failures)problems.push({tick:index,stage,actor:b.id,problem:'named_state_transition',finding:f});};
 const t0=performance.now();let trace;
 try{
  put({kind:'header',call:c,expected});
  trace=tracePlay(c,runner,{retainTicks:false,compactMemory:true,onTick(t){
    ticks++;callbacks+=t.decisions.length;put({kind:'tick',...t});
    const by=(state,id)=>state?.players?.find(p=>p.id===id);
    for(const d of t.decisions){
      if(previousPhysics)check(by(previousPhysics,d.id),by(t.before,d.id),'between_steps',t.index);
      check(d.before,d.after,'controller',t.index);
      const arb=by(t.after_arbitration,d.id);if(arb){check(d.after,arb,'arbitration',t.index);check(arb,by(t.after_physics,d.id),'physics',t.index);}else check(d.after,by(t.after_physics,d.id),'physics',t.index);
    }
    for(const c of t.contacts??[])for(const p of c.players??[])check(p.before,p.after,'contact:'+c.kind,t.index);
    previousPhysics=t.after_physics;
    const x=inspect(t,expected);for(const p of x.problems)problems.push({tick:t.index,problem:p});
    for(const p of x.causal)causal.push({tick:t.index,...p});
    for(const d of t.decisions){
      const role=d.role??d.id, a=roles[role]??={callbacks:0,evaluations:0,global_wakeups:0,missing_provenance:0,states:{},transitions:{},reason_types:{},phases:{},physical_transitions:{}};
      const phase=t.before.ball?.state??'unknown';const ph=a.phases[phase]??={callbacks:0,evaluations:0,transitions:0};ph.callbacks++;ph.evaluations+=Number(d.strategic_evaluation);
      a.callbacks++;a.evaluations+=Number(d.strategic_evaluation);a.global_wakeups+=Number(d.global_phase_wakeup);a.missing_provenance+=Number(x.gaps.includes(d.id));
      const from=labelState(d.before),to=labelState(d.after);a.states[to]=(a.states[to]??0)+1;
      if(from!==to){const k=from+' -> '+to;a.transitions[k]=(a.transitions[k]??0)+1;ph.transitions++;}
      const physical=t.after_physics?.players?.find(p=>p.id===d.id);if(physical){const end=labelState(physical);if(to!==end){const k=to+' -> '+end;a.physical_transitions[k]=(a.physical_transitions[k]??0)+1;}}
      for(const r of t.reasons.slice(d.reason_start,d.reason_end))a.reason_types[r.type]=(a.reason_types[r.type]??0)+1;
    }
    // Exercise actual captured records through the same checker, not a toy schema.
    if(!negative.callback&&t.decisions.length===22){
      negative.callback=inspect({...t,decisions:t.decisions.slice(1)},expected).problems.includes('callback_coverage');
      negative.transition=inspect({...t,decisions:[{...t.decisions[0],after:{...t.decisions[0].after,id:'bad-id'}},...t.decisions.slice(1)]},expected).problems.includes('invalid_actor_or_terminal_transition');
      negative.privileged=inspect({...t,reasons:[...t.reasons,{type:'test',source:'referee_truth'}]},expected).causal.some(x=>x.kind==='declared_truth_source');
    }
    const m=t.memory.find(m=>m.op==='estimate'&&m.result&&Number.isFinite(m.delivered_at_s));
    if(m&&!negative.premature)negative.premature=inspect({...t,memory:[...t.memory,{...m,at_s:m.delivered_at_s-1}]},expected).causal.some(x=>x.kind==='memory_timing');
  }});
  if(previousPhysics&&trace.final_world)for(const p of trace.final_world.players??[])check(previousPhysics.players.find(x=>x.id===p.id),p,'terminal',ticks);
  put({kind:'end',initial:trace.initial,final:trace.final_world,reasons:trace.outside_tick_reasons,memory:trace.outside_tick_memory,record:trace.record});
 }finally{if(fd!==null){closeSync(fd);execFileSync('gzip',['-1',path]);}}
 const actual=replay(trace.record);
 if(before!==hash(c))problems.push({problem:'input_mutation'});
 if(plainHash!==actual)problems.push({problem:'instrumentation_parity'});
 if(reference&&(reference.call_sha256!==before||(reference.replay_hash!=null&&reference.replay_hash!==actual)||(reference.events_sha256!=null&&reference.events_sha256!==hash(trace.record.events))))problems.push({problem:'frozen_call_or_replay_parity'});
 if(trace.record.status!=='complete'||trace.record.diagnostics?.reconciliation?.ok===false)problems.push({problem:'structural_failure'});
 const row={name,call_sha256:before,replay_hash:actual,plain_hash:plainHash,expected_hash:reference?.replay_hash??null,result:trace.record.result,ticks,callbacks,problems,causal_count:causal.length,trace:compact?null:path+'.gz',named_state_checks:named,wall_ms:performance.now()-t0};
 arms++;causalFailures+=causal.length;
 appendFileSync(join(out,'attempts.jsonl'),JSON.stringify(row)+'\n');
 for(const p of problems)appendFileSync(join(out,'transition-violations.jsonl'),JSON.stringify({name,...p})+'\n');
 for(const p of causal)appendFileSync(join(out,'information-boundary-violations.jsonl'),JSON.stringify({name,...p})+'\n');
 for(const [role,data] of Object.entries(roles)){const coverageRow={name,role,kernel:trace.record.diagnostics?.scrimmage_kernel??(c.kind?'special_teams':'split'),concept:c.offense?.call?.concept??c.kind,formation:c.offense?.formation??null,coverage:c.defense?.call?.coverage??null,situation:c.situation??{kind:c.kind},classification:'observed_not_causally_certified',...data};if(compact)appendFileSync(join(out,'role-state-coverage.jsonl'),JSON.stringify(coverageRow)+'\n');else matrix.push(coverageRow);}
 if(problems.length)hard.push({name,problems});
 console.log('STATE_ARM '+JSON.stringify({name,ticks,problems:problems.length,causal:causal.length}));
 return trace.record;
}
function attempt(name,c,runner,reference){if(diskStopped)return null;try{checkSpace();}catch(e){diskStopped=true;hard.push({name,error:String(e)});return null;}try{return runArm(name,c,runner,reference)}catch(e){hard.push({name,error:String(e)});appendFileSync(join(out,'exceptions.jsonl'),JSON.stringify(hard.at(-1))+'\n');return null}}
if(!playbookPath)for(const concept of concepts)for(const shell of shells)for(const dir of [1,-1])for(const side of ['left','right'])for(let seed=10000;seed<10000+count;seed++){
 const c=build(concept,shell,dir,side,seed), row=old.get(key({concept,shell,dir,side,seed}));assert.ok(row);
 for(const [arm,runner] of [['candidate',simulateFrozenUnifiedScrimmage],['control',simulateSplitScrimmage]])attempt(c.play_id+'_'+arm,structuredClone(c),runner,{call_sha256:row.call_sha256,replay_hash:row[arm].replay_hash});
}
const rare=[];
if(!playbookPath)for(const s of specs){
 const original={...structuredClone(s.input),seed:String(s.original)};attempt('rare_'+s.name+'_original',original,s.runner);
 let found=null;const discovery=[];
 for(let seed=0;seed<s.limit;seed++){
  const c={...structuredClone(s.input),seed:String(seed)},r=s.runner(c);
  discovery.push({seed,status:r.status,hash:replay(r),result:r.result??r.failure});
  if(r.status==='complete'&&s.match(r)){found=c;break;}
 }
 rare.push({name:s.name,original:s.original,witness:found?.seed??null,discovery});
 if(!found)hard.push({rare_witness_missing:s.name});
 if(found&&found.seed!==original.seed)attempt('rare_'+s.name+'_witness',found,s.runner);
}
if(playbookRows){
 const seen=new Set();
 for(const row of playbookRows){
  const name=['playbook',row.play,row.package,row.coverage,row.direction,row.side,row.seed].join(':');
  if(seen.has(name)){hard.push({name,error:'duplicate fixture row'});continue;}seen.add(name);
  const play=playbookManifest.plays.find(p=>p.id===row.play),pkg=playbookManifest.packages.find(p=>p.formation===row.package||p.id===row.package);
  if(!play||!pkg||!row.call_sha256||!row.events_sha256){hard.push({name,error:'missing original fixture or event evidence'});continue;}
  const call=buildPlaybook(play,pkg,row.coverage,row.direction,row.side,row.seed);
  const prior=priorByName.get(name);
  if(prior){
   // Verify the immutable source call and rerun ONLY the cheap uninstrumented
   // split result, not the heavy trace. No reuse of a failed or partial arm.
   const same=hash(call)===row.call_sha256&&prior.call_sha256===row.call_sha256&&prior.ticks>0&&prior.callbacks===22*prior.ticks&&Array.isArray(prior.problems)&&prior.problems.length===0&&prior.causal_count===0;
   if(same){const record=simulateSplitScrimmage(structuredClone(call));if(replay(record)===prior.replay_hash&&hash(record.events)===row.events_sha256&&record.status==='complete'){skipped++;resumed.push({name,call_sha256:prior.call_sha256,replay_hash:prior.replay_hash,trace:prior.trace});continue;}}
  }
  if(diskStopped)break;
  attempt(name,call,simulateSplitScrimmage,{call_sha256:row.call_sha256,events_sha256:row.events_sha256});
 }
 if(arms+skipped!==playbookRows.length)hard.push({error:'playbook arm count mismatch',expected:playbookRows.length,actual:arms+skipped});
}
for(const n of ['callback','transition','privileged','premature'])if(!negative[n])hard.push({negative_control_missing:n});
writeFileSync(join(out,'resumed-attempts.json'),JSON.stringify(resumed,null,2));
writeFileSync(join(out,'role-state-coverage.json'),JSON.stringify({matrix,compact,coverage_jsonl:compact?'role-state-coverage.jsonl':null,prior_coverage_requires_prior_archives:skipped>0,limitations:['States are actual observed controller fields, not a validated legal transition graph. Missing causal attribution is not verified.','Global scheduler wakeups are not local recognition.','Direct uninstrumented closure reads remain unresolved.']}));
writeFileSync(join(out,'rare-event-witnesses.json'),JSON.stringify(rare,null,2));
writeFileSync(join(out,'summary.json'),JSON.stringify({head,arms,skipped,combined_attempts:arms+skipped,compact,diskStopped,hard,negative,causalFailures,wall_seconds:(performance.now()-started)/1000,causal_certified:false,playbook_mode:!!playbookPath,unsupported_or_unobserved:['non-admitted unified concepts and personnel','goal_line','two_minute','clock_management','play_action','option','scramble_drill','onside','complete officiating'],full_game_valid:false},null,2));
assert.deepEqual(hard,[]);
