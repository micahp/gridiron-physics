// Headless cross-revision regression census. No browser or historical outcomes.
import {mkdirSync,writeFileSync,readFileSync,existsSync,appendFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
const [target,fixtureRoot,out,researchRoot] = process.argv.slice(2);
if(!target||!fixtureRoot||!out)throw Error('usage: node scripts/football-regression.mjs ENGINE_CHECKOUT FROZEN_FIXTURE_CHECKOUT OUT [EXTERNAL_PLAN.json]');
const root=resolve(target), frozen=resolve(fixtureRoot), dest=resolve(out);
if(existsSync(dest))throw Error('output must be new');
mkdirSync(dest,{recursive:true});
const head=p=>execFileSync('git',['-C',p,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const clean=p=>!execFileSync('git',['-C',p,'status','--porcelain','--untracked-files=normal'],{encoding:'utf8'}).trim();
const baseline='1cb375c6d95bdb24caea263f5d41801016ef173f';
if(head(frozen)!==baseline||!clean(frozen)||!clean(root))throw Error('fixture baseline or clean engine checkout required');
const lpPanel=process.env.FOOTBALL_REGRESSION_PANEL==='lp_game_route';
const lpExact=process.env.FOOTBALL_LP_EXACT==='1';
const externalCalls=process.env.FOOTBALL_LP_CALLS;
if(externalCalls&&!lpPanel)throw Error('FOOTBALL_LP_CALLS requires lp_game_route');
const manifest={schema:'football-regression-v1',engine_commit:head(root),fixture_commit:head(frozen),harness_commit:head(resolve(import.meta.dirname,'..')),seeds:[0,5,19,1042,7,23,67,311],node:process.version,scope:'ordinary split and explicit unified research calls; not NFL calibration'};
const save=(name,x)=>writeFileSync(join(dest,name),JSON.stringify(x,null,2)+'\n');
if(lpPanel)Object.assign(manifest,{panel:'lp_game_route',legal_placement_wire:lpExact?'exact':'ordinary',
  fixture_source:externalCalls?'supplied pre-snap calls':'synthetic frozen LP-shaped calls',
  external_call_file_sha256:externalCalls?createHash('sha256').update(readFileSync(externalCalls)).digest('hex'):null});
save('manifest.json',manifest);
const imp=(p,f)=>import(pathToFileURL(join(p,f)).href);
const {World,Player}=await imp(root,'engine/world.js');
const {rng}=await imp(root,'engine/rng.js');
const {createInsideZoneRoster}=await imp(root,'engine/autonomous-run.js');
const {simulateAutonomousPlay}=await imp(root,'engine/autonomous/simulator.js');
const {buildSampleCall}=await imp(frozen,'test/autonomous-fixtures.mjs');
const {exampleAssignments,exampleRunAssignments}=await imp(frozen,'engine/autonomous/example-assignments.js');
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const calls=[];
for(const concept of ['inside_zone','slant_flat','curls','four_verticals'])for(const shell of ['man','zone'])for(const direction of ['left','right'])for(const field of [1,-1])for(const seed of manifest.seeds){
 const run=concept==='inside_zone';const c=buildSampleCall({family:run?'run':'pass',concept:run?'inside_zone':'assigned',direction,snap_type:run?'under_center':'shotgun',coverage:shell==='man'?'cover_1':'cover_3'});
 c.play_id=[concept,shell,direction,field,seed].join(':');c.seed=String(seed);c.situation.offense_direction=field;c.situation.yardline_100=field===1?45:55;
 c.assignments=run?exampleRunAssignments(direction):exampleAssignments(concept,shell,direction);c.output_mode='result_only';
 calls.push({id:c.play_id,concept,shell,direction,field,seed,call:c});
}
for(const c of calls)c.panel='ordinary';
if(researchRoot){
 const rr=resolve(researchRoot);
 if(head(rr)!=='09afcbfce38d4e905db7c47bd16ba302d2836fba'||!clean(rr))throw Error('research fixture identity mismatch');
 const {buildSampleCall:sample}=await imp(rr,'test/autonomous-fixtures.mjs');
 const {exampleAssignments:pass,exampleRunAssignments:run,withRunCoverage}=await imp(rr,'engine/autonomous/example-assignments.js');
 const {personnelPosition}=await imp(rr,'engine/autonomous/formation-alignment.js');
 for(const concept of ['inside_zone','slant_flat','rpo'])for(const shell of ['man','zone','man_blitz','zone_blitz'])for(const field of [1,-1])for(const direction of ['left','right'])for(const seed of [0,5,19,1042,7,23,67,311]){
  const isRun=concept==='inside_zone';
  const c=sample({family:isRun?'run':'pass',concept:isRun?'inside_zone':'assigned',direction,snap_type:isRun?'under_center':'shotgun',coverage:shell.startsWith('man')?'cover_1':'cover_3'});
  c.play_id=['research',concept,shell,field,direction,seed].join(':');c.seed=String(seed);
  c.situation={...c.situation,legal_placement_version:'exact-legal-placement-v1',offense_direction:field,yardline_100:field===1?45:55};
  c.research_playbook_version='playbook-lab-v1';c.player_evaluation_mode='shared_snapshot';
  c.assignments=isRun?withRunCoverage(run(direction),shell,direction):pass(concept,shell,direction);
  for(const [slot,id] of Object.entries(c.offense.lineup))c.player_profiles[id].personnel_position=personnelPosition(c.offense.formation,slot);
  c.output_mode='result_only';calls.push({id:c.play_id,concept,shell,direction,field,seed,call:c,panel:'research'});
 }
}
// Optional narrow regression panel; the default remains the full existing census.
const only=process.env.FOOTBALL_REGRESSION_PANEL;
if(only&&!['ordinary_inside_zone','lp_game_route'].includes(only))throw Error('unsupported regression panel');
let selectedCalls=only==='ordinary_inside_zone'?calls.filter(x=>x.panel==='ordinary'&&x.concept==='inside_zone'):calls;
if(only==='ordinary_inside_zone'&&selectedCalls.length!==64)throw Error('expected 64 frozen ordinary inside-zone calls');
if(lpPanel){
 const supplied=externalCalls?JSON.parse(readFileSync(externalCalls,'utf8')):null;
 if(supplied&&(!Array.isArray(supplied)||supplied.length<1||supplied.length>4))throw Error('supply 1–4 frozen ordinary LP call objects');
 selectedCalls=supplied?supplied.map((entry,i)=>{
   const call=structuredClone(entry.call??entry);
   const family=call.offense.call.family;
   return {id:'lp-supplied-'+i,concept:family==='run'?'inside_zone':'slant_flat',shell:'man',
     direction:call.offense.call.direction,field:call.situation.offense_direction,seed:call.seed,call,panel:'ordinary'};
 }):calls.filter(x=>['inside_zone','slant_flat'].includes(x.concept)&&x.shell==='man'&&x.direction==='right'&&
     ((x.field===1&&x.seed===1042)||(x.field===-1&&x.seed===0)));
 if(!supplied&&selectedCalls.length!==4)throw Error('expected four LP-shaped fixtures');
 for(const entry of selectedCalls){
   const c=entry.call=structuredClone(entry.call);
   if(c.research_playbook_version||!c.assignments||c.offense.formation!=='singleback_11'||
      !['inside_zone','assigned'].includes(c.offense.call.concept)||
      !Number.isInteger(c.situation.yardline_100)||!Number.isInteger(c.situation.yards_to_go))
       throw Error('ordinary assigned integer-position LP fixture required for matched historical comparison');
   if(c.defense.call.coverage!=='cover_1')throw Error('LP ordinary cover_1 control required');
   if(!supplied){c.situation.ball_lateral_yards=160/6;c.offense.call.direction='right';}
   c.output_mode='result_only';
   delete c.situation.legal_placement_version;
   entry.comparable_call_sha256=sha(c);
   if(lpExact)c.situation.legal_placement_version='exact-legal-placement-v1';
 }
}
save('calls.json',selectedCalls);
const rows=[];const module=await imp(root,'engine/autonomous/simulator.js');const native=module.simulateUnifiedScrimmage;
const traces=new Map();
for(const entry of selectedCalls){const {call,...keys}=entry;
 if(keys.panel==='research'&&!native){rows.push({...keys,call_sha256:sha(call),status:'unsupported',problems:['unified_not_available']});continue;}const original=World.prototype.step;const originalWrap=World.prototype.wrap,originalEngage=World.prototype.engage;
 let ticks=0,callbacks=0,badTicks=0,terminalPartialTicks=0,nonfinite=0,multipleHolders=0,maxStep=0,contacts=[],worlds=new Set(),actorSamples={},prior=new Map(),trace=[],tickHashes=[],firstEvents=[];
 const contactRecovery=[], decisions=[];const originalAudit=World.prototype.auditDecision;
 const seenMisses=new Set();
 let recoveryCursor=0;
 const captureRecovery=world=>{
   if(!lpPanel||keys.concept!=='inside_zone')return;
   for(const e of world.events.slice(recoveryCursor)){
     if(e.type!=='broken_tackle')continue;
     const key=e.defender_id+':'+e.t;
     if(seenMisses.has(key))continue;
     seenMisses.add(key);
     const d=world.players.find(p=>p.id===e.defender_id);
     if(d)contactRecovery.push({player_id:d.id,t:e.t,miss_until:d.ai.missUntil??null,
       recovery_remaining:d.stumble,observed_at:world.t});
   }
   recoveryCursor=world.events.length;
 };
 if(lpPanel)World.prototype.auditDecision=function(type,data){
   if(/run_tackle_draw|run_pursuit_geometry|front_fit|run_support_observation|qb_|pass_|catch|coverage|contact_rejected|contest_draw/.test(type)){
     if(type==='run_tackle_draw'||/qb_|pass_|catch|contact_rejected|contest_draw/.test(type)||Math.round(this.t*120)%12===0)
       decisions.push({t:this.t,type,data});
   }
   return originalAudit?.call(this,type,data);
 };
 const t0=performance.now();
 World.prototype.step=function(dt,brain,after){worlds.add(this);captureRecovery(this);const seen=[],endedBefore=!!this.livePlayEnded,eventStart=this.events.length,timeBefore=this.t;
 const r=original.call(this,dt,p=>{seen.push(p.id);brain(p);},after);ticks++;callbacks+=seen.length;
 const expected=this.players.map(p=>p.id);
 const distinct=new Set(seen).size===seen.length&&seen.every(id=>expected.includes(id));
 const legalTerminal=!endedBefore&&this.livePlayEnded===true&&this.t===timeBefore&&
   this.events.slice(eventStart).filter(e=>e.type==='whistle').length===1&&this.events.at(-1)?.type==='whistle';
 if(endedBefore||!distinct||expected.length!==22||new Set(expected).size!==22||seen.length!==22&&!legalTerminal)badTicks++;
 else if(seen.length!==22)terminalPartialTicks++;
 let holders=0;for(const p of this.players){const v=[p.p.x,p.p.y,p.v.x,p.v.y,p.h];if(!v.every(Number.isFinite))nonfinite++;holders+=Number(!!p.hasBall);const prev=prior.get(p.id);if(prev)maxStep=Math.max(maxStep,Math.hypot(p.p.x-prev[0],p.p.y-prev[1]));prior.set(p.id,v);const a=actorSamples[p.id]??={ticks:0,desired_nonfinite:0,modes:{},distance_m:0};a.ticks++;if(![p.dv.x,p.dv.y].every(Number.isFinite))a.desired_nonfinite++;a.modes[p.mode??'unknown']=(a.modes[p.mode??'unknown']??0)+1;if(prev)a.distance_m+=Math.hypot(p.p.x-prev[0],p.p.y-prev[1]);}
 if(holders>1)multipleHolders++;
 captureRecovery(this);
 tickHashes.push(sha({players:this.players.map(p=>[p.id,p.p.x,p.p.y,p.v.x,p.v.y,p.h,p.mode,!!p.hasBall,p.dv.x,p.dv.y]),ball:[this.ball.x,this.ball.y,this.ball.z,this.ball.state,this.ball.holder?.id??null]}));
 if(ticks%12===1)trace.push({t:this.t,players:this.players.map(p=>[p.id,p.p.x,p.p.y,p.v.x,p.v.y,p.h,p.mode,!!p.hasBall]),ball:[this.ball.x,this.ball.y,this.ball.z,this.ball.state,this.ball.holder?.id??null]});
 return r;};
 for(const [name,fn] of [['wrap',originalWrap],['engage',originalEngage]])if(typeof fn==='function')World.prototype[name]=function(a,b,...rest){const distance=a?.p&&b?.p?Math.hypot(a.p.x-b.p.x,a.p.y-b.p.y):null;contacts.push({type:name,t:this.t,a:a?.id,b:b?.id,distance_m:distance,reach_sum_m:(a?.reach??0)+(b?.reach??0)});return fn.call(this,a,b,...rest);};
 let record,error=null;try{record=keys.panel==='research'?native(structuredClone(call)):simulateAutonomousPlay(structuredClone(call));}catch(e){error=String(e.stack??e);}finally{World.prototype.step=original;World.prototype.wrap=originalWrap;World.prototype.engage=originalEngage;if(lpPanel){if(originalAudit===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=originalAudit;}}
 for(const world of worlds)captureRecovery(world);
 const events=record?.events??[],types=events.map(e=>e.type),result=record?.result??null,problems=[];
 if(lpPanel&&keys.concept==='inside_zone'&&contactRecovery.length!==types.filter(t=>t==='broken_tackle').length)
   problems.push('broken_tackle_recovery_evidence_missing');
 const actionIntents=events.filter(e=>e.type==='qb_action_intent'),actionReleases=events.filter(e=>e.type==='qb_action_release');
 const throws=events.filter(e=>e.type==='throw'||e.type==='throw_away');
 const actionExpected=keys.panel==='research'&&manifest.engine_commit===process.env.QB_ACTION_CANDIDATE;
 if(actionExpected){
  if(throws.length!==actionReleases.length)problems.push('action_release_count');
  for(const release of actionReleases){
   const i=events.indexOf(release),launch=events.slice(0,i).findLast(e=>e.type==='throw'||e.type==='throw_away');
   const prior=actionIntents.filter(e=>e.t<release.t).at(-1);
   const prep=events.slice(0,i).filter(e=>e.type==='qb_action_prepared').at(-1);
   if(!prior||!prep||prep.t<prior.t||prep.t>=release.t||!launch||!['throw','throw_away'].includes(launch.type)||launch.t!==release.t)problems.push('action_order');
   if(launch?.type==='throw'&&prior?.target_id!==launch.target_id)problems.push('action_target');
   if(!release.geometry||!Object.values(release.geometry).every(Boolean)||!(release.path_m>0)||![release.from?.x,release.from?.y,release.from?.z,release.launch_mps].every(Number.isFinite))problems.push('action_geometry');
   if(events.some(e=>e.type==='handoff'&&e.t<=release.t))problems.push('action_after_give');
  }
 }
 const actionMetrics={intents:actionIntents.length,releases:actionReleases.length,interrupts:events.filter(e=>e.type==='qb_action_interrupt').length,
  release_after_snap_s:throws[0]&&events.find(e=>e.type==='snap_receive')?throws[0].t-events.find(e=>e.type==='snap_receive').t:null,
  action_duration_s:actionReleases[0]&&actionIntents[0]?actionReleases[0].t-actionIntents.filter(e=>e.t<actionReleases[0].t).at(-1)?.t:null,
  release_height_m:actionReleases[0]?.from?.z??null};
 if(error)problems.push('execution_exception');if(record?.status!=='complete')problems.push('incomplete');if(record?.diagnostics?.reconciliation?.ok!==true)problems.push('unreconciled');
 if(worlds.size!==1||ticks===0||badTicks)problems.push('actor_coverage');if(nonfinite||multipleHolders||Object.values(actorSamples).some(a=>a.desired_nonfinite))problems.push('physical_state');
 if(!types.includes('snap')||!types.includes('snap_receive')||types.indexOf('snap_receive')<=types.indexOf('snap'))problems.push('snap_order');
 if(types.filter(x=>x==='whistle').length!==1||types.at(-1)!=='whistle')problems.push('whistle_order');
 if(keys.concept==='inside_zone'&&!types.includes('handoff'))problems.push('missing_handoff');if(types.includes('handoff')&&(types.includes('throw')||types.includes('throw_away')))problems.push('contradictory_actions');
 const replay={status:record?.status??null,result,events,failure:record?.failure??null};let deterministic=false;
 try{const second=keys.panel==='research'?native(structuredClone(call)):simulateAutonomousPlay(structuredClone(call));deterministic=sha(replay)===sha({status:second.status,result:second.result??null,events:second.events??[],failure:second.failure??null});}catch{}
 if(!deterministic)problems.push('replay_mismatch');
 if(lpPanel&&keys.concept==='slant_flat'&&process.env.FOOTBALL_LP_REQUIRE_READ_REPAIR==='1'){
   const options=decisions.filter(d=>d.type==='qb_options');
   if(!options.length)problems.push('qb_option_evidence_missing');
   for(const launch of events.filter(e=>e.type==='throw')){
     const decision=options.filter(d=>d.t<=launch.t+1e-8).at(-1);
     const eligible=decision?.data.candidates.filter(o=>o.ready).sort((a,b)=>b.utility-a.utility)??[];
     if(!eligible.length||!eligible.some(o=>o.id===launch.target_id&&Math.abs(o.utility-eligible[0].utility)<1e-8))
       problems.push('qb_release_did_not_use_best_eligible_observed_read');
   }
   if(options.some(d=>d.data.candidates.some(o=>o.readyAt!==0)))
     problems.push('ordinal_release_embargo_present');
 }
 if(lpPanel&&process.env.FOOTBALL_LP_REQUIRE_CONTACT_REPAIR==='1'&&contactRecovery.some(x=>
   !Number.isFinite(x.miss_until)||x.miss_until-x.observed_at>x.recovery_remaining+1/60))
    problems.push('tackle_ineligible_after_physical_recovery');
 const phases=Object.fromEntries(['snap','snap_receive','handoff','throw','throw_away','catch','interception','tackle','whistle','rpo_read'].map(t=>[t,events.find(e=>e.type===t)?.t??null]));
 const target=events.find(e=>e.type==='throw')?.target_id??null;
 const catchWindows=decisions.filter(d=>d.type==='catch_candidates'&&d.data.candidates.some(c=>c.id===target));
 const targetAccess=target?{player_id:target,eligible_contact_ticks:catchWindows.length,
   geometric_rejection_ticks:decisions.filter(d=>d.type==='receiver_contact_rejected'&&d.data.player_id===target).length,
   first_contact_s:catchWindows[0]?.t??null,receiver_catch:events.some(e=>e.type==='catch'&&e.player_id===target)}:null;
 const row={...keys,...(lpPanel?{contact_recovery:contactRecovery,target_access:targetAccess}:{}),status:record?.status??'exception',action_metrics:actionMetrics,kernel:record?.diagnostics?.scrimmage_kernel??(keys.panel==='ordinary'?'ordinary_split':'explicit_unified'),phases,tick_hashes:tickHashes,first_events:events.slice(0,16),call_sha256:sha(call),result,problems,error,ticks,callbacks,badTicks,terminalPartialTicks,nonfinite,multipleHolders,max_step_m:maxStep,actor_samples:actorSamples,contact_count:contacts.length,max_contact_distance_m:contacts.length?Math.max(...contacts.map(c=>c.distance_m??0)):null,event_counts:Object.fromEntries([...new Set(types)].map(t=>[t,types.filter(x=>x===t).length])),replay_sha256:sha(replay),wall_ms:performance.now()-t0};
 rows.push(row);appendFileSync(join(dest,'attempts.jsonl'),JSON.stringify(row)+'\n');
 if(lpPanel||problems.length||keys.seed===manifest.seeds[0])save('fixture-'+keys.id.replaceAll(':','_')+'.json',{call,row,contacts,events,trace,...(lpPanel?{decisions}: {})});
}
const metrics=rs=>{const supported=rs.filter(r=>r.status!=='unsupported'),valid=supported.filter(r=>!r.problems.length);return {attempts:rs.length,supported:supported.length,clean:valid.length,mean_yards:valid.length?valid.reduce((s,r)=>s+(r.result?.yards_gained??0),0)/valid.length:null,catches:valid.filter(r=>r.event_counts.catch).length,positive:valid.filter(r=>r.result?.yards_gained>0).length,throws:supported.filter(r=>r.action_metrics?.release_after_snap_s!=null).length,action_intents:supported.reduce((s,r)=>s+(r.action_metrics?.intents??0),0),action_releases:supported.reduce((s,r)=>s+(r.action_metrics?.releases??0),0),action_interrupts:supported.reduce((s,r)=>s+(r.action_metrics?.interrupts??0),0),mean_release_after_snap_s:(()=>{const a=supported.map(r=>r.action_metrics?.release_after_snap_s).filter(x=>x!=null);return a.length?a.reduce((s,x)=>s+x,0)/a.length:null;})(),mean_action_duration_s:(()=>{const a=supported.map(r=>r.action_metrics?.action_duration_s).filter(x=>x!=null);return a.length?a.reduce((s,x)=>s+x,0)/a.length:null;})(),mean_contacts:valid.length?valid.reduce((s,r)=>s+r.contact_count,0)/valid.length:null,problems:Object.fromEntries([...new Set(supported.flatMap(r=>r.problems))].map(p=>[p,supported.filter(r=>r.problems.includes(p)).length]))}};
const summary={...manifest,terminal_partial_ticks:rows.reduce((s,r)=>s+(r.terminalPartialTicks??0),0),panels:Object.fromEntries(['ordinary','research'].map(panel=>[panel,Object.fromEntries([...new Set(rows.filter(r=>r.panel===panel).map(r=>r.concept))].map(c=>[c,metrics(rows.filter(r=>r.panel===panel&&r.concept===c))]))]))};
save('bisect-summary.json',summary);
save('bisect-rows.json',rows.map(({actor_samples,...r})=>r));
console.log(JSON.stringify(summary));
if(lpPanel){
 console.log(JSON.stringify(rows.map(({id,comparable_call_sha256,result,problems,event_counts,phases,contact_recovery,target_access})=>
   ({id,comparable_call_sha256,result,problems,event_counts,phases,contact_recovery,target_access}))));
 if(process.env.FOOTBALL_LP_REQUIRE_CONTACT_REPAIR==='1'){
   if(!externalCalls&&!rows.some(r=>r.contact_recovery?.length)){
     console.error('no synthetic broken-tackle recovery witness');process.exitCode=1;
   }
   if(rows.some(r=>r.problems.length))process.exitCode=1;
 }
}
