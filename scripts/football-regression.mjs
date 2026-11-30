// Headless cross-revision regression census. No browser or historical outcomes.
import {mkdirSync,writeFileSync,readFileSync,existsSync,appendFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
const [target,fixtureRoot,out,externalPath] = process.argv.slice(2);
if(!target||!fixtureRoot||!out)throw Error('usage: node scripts/football-regression.mjs ENGINE_CHECKOUT FROZEN_FIXTURE_CHECKOUT OUT [EXTERNAL_PLAN.json]');
const root=resolve(target), frozen=resolve(fixtureRoot), dest=resolve(out);
if(existsSync(dest))throw Error('output must be new');
mkdirSync(dest,{recursive:true});
const head=p=>execFileSync('git',['-C',p,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const clean=p=>!execFileSync('git',['-C',p,'status','--porcelain','--untracked-files=normal'],{encoding:'utf8'}).trim();
const baseline='1cb375c6d95bdb24caea263f5d41801016ef173f';
if(head(frozen)!==baseline||!clean(frozen)||!clean(root))throw Error('fixture baseline or clean engine checkout required');
const manifest={schema:'football-regression-v1',engine_commit:head(root),fixture_commit:head(frozen),harness_commit:head(resolve(import.meta.dirname,'..')),seeds:[0,5,19,1042,7,23,67,311],node:process.version,scope:'synthetic matched diagnostic; not NFL calibration'};
const save=(name,x)=>writeFileSync(join(dest,name),JSON.stringify(x,null,2)+'\n');
save('manifest.json',manifest);
const imp=(p,f)=>import(pathToFileURL(join(p,f)).href);
const {World,Player}=await imp(root,'engine/world.js');
const {rng}=await imp(root,'engine/rng.js');
const {createInsideZoneRoster}=await imp(root,'engine/autonomous-run.js');
const {simulateAutonomousPlay}=await imp(root,'engine/autonomous/simulator.js');
const {buildSampleCall}=await imp(frozen,'test/autonomous-fixtures.mjs');
const {exampleAssignments,exampleRunAssignments}=await imp(frozen,'engine/autonomous/example-assignments.js');
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const stages=Array.from({length:8},(_,i)=>({stage:i+1,status:'not_run',checks:[],limitations:[]}));
const stage=(n)=>stages[n-1];
const tests=(n,files)=>{for(const file of files){const path=join(root,file);
 if(!existsSync(path)){stage(n).checks.push({file,status:'unsupported'});continue;}
 const t=performance.now(),r=spawnSync(process.execPath,[path],{cwd:root,encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});
 writeFileSync(join(dest,'stage-'+n+'-'+file.replaceAll('/','_')+'.log'),(r.stdout??'')+(r.stderr??'')+(r.error?.message??''));
 stage(n).checks.push({file,status:r.status===0?'pass':'fail',exit:r.status,wall_ms:performance.now()-t});
}};
function finalize(n,limitations){const s=stage(n);s.limitations.push(...limitations);s.status=s.checks.some(x=>x.status==='fail')?'fail':s.checks.some(x=>x.status==='unsupported'||x.status==='blocked')?'partial':'diagnostic_pass';}
const motion=[];
for(const info of createInsideZoneRoster({front:'nickel'}))for(const dt of [1/60,1/120])for(const action of ['accelerate_stop','reverse','turn']){
 const w=new World(rng('regression-motion:'+info.roleKey+':'+action)),p=w.add(new Player(info,info.team,info.slot));p.p={x:45,y:25};
 let peak=0,nonfinite=false,maxMismatch=0,turnTime=null,stopDistance=null,startStop=null,prev=null,maxStep=0;
 const frames=[];
 for(let i=0;i<Math.round(3/dt);i++){const t=i*dt;w.step(dt,q=>{q.dv=t<1?{x:q.vmax,y:0}:action==='reverse'?{x:-q.vmax,y:0}:action==='turn'?{x:0,y:q.vmax}:{x:0,y:0};});
 const pos={x:p.p.x,y:p.p.y},v={x:p.v.x,y:p.v.y};const speed=Math.hypot(v.x,v.y);
 if(![pos.x,pos.y,v.x,v.y,p.h].every(Number.isFinite))nonfinite=true;
 if(prev)maxStep=Math.max(maxStep,Math.hypot(pos.x-prev.x,pos.y-prev.y));prev=pos;peak=Math.max(peak,speed);
 if(speed>.3)maxMismatch=Math.max(maxMismatch,Math.abs(Math.atan2(Math.sin(p.h-Math.atan2(v.y,v.x)),Math.cos(p.h-Math.atan2(v.y,v.x)))));
 if(t>=1&&startStop===null)startStop=pos;
 if(t>=1&&turnTime===null&&((action==='reverse'&&v.x<0)||(action==='turn'&&Math.abs(v.y)>Math.abs(v.x))||(action==='accelerate_stop'&&speed<.3)))turnTime=t-1;
 if(i%Math.max(1,Math.round(.05/dt))===0)frames.push([t,pos.x,pos.y,v.x,v.y,p.h]);
 }
 stopDistance=Math.hypot(p.p.x-startStop.x,p.p.y-startStop.y);
 motion.push({role:info.roleKey,dt,action,peak_speed:peak,transition_seconds:turnTime,displacement_after_change:stopDistance,max_facing_mismatch_rad:maxMismatch,max_step_m:maxStep,nonfinite,frames});
}
save('motion.json',motion);stage(1).checks.push({name:'matched rated locomotion cases',count:motion.length,status:motion.some(x=>x.nonfinite)?'fail':'pass'});
if(existsSync(join(root,'scripts/qb-action-lab.mjs'))){const r=spawnSync(process.execPath,[join(root,'scripts/qb-action-lab.mjs'),join(dest,'qb-action')],{cwd:root,encoding:'utf8',timeout:300000,maxBuffer:8*1024*1024});writeFileSync(join(dest,'qb-action.log'),(r.stdout??'')+(r.stderr??'')+(r.error?.message??''));stage(1).checks.push({name:'native QB action lab',status:r.status===0?'pass':'fail',exit:r.status});}else stage(1).checks.push({name:'native QB action lab',status:'unsupported'});
finalize(1,['No matched throwing/catching/footwork/contact action panel for every position. Locomotion is a numerical probe, not calibrated biomechanics.']);
const calls=[];
for(const concept of ['inside_zone','slant_flat','curls','four_verticals'])for(const shell of ['man','zone'])for(const direction of ['left','right'])for(const field of [1,-1])for(const seed of manifest.seeds){
 const run=concept==='inside_zone';const c=buildSampleCall({family:run?'run':'pass',concept:run?'inside_zone':'assigned',direction,snap_type:run?'under_center':'shotgun',coverage:shell==='man'?'cover_1':'cover_3'});
 c.play_id=[concept,shell,direction,field,seed].join(':');c.seed=String(seed);c.situation.offense_direction=field;c.situation.yardline_100=field===1?45:55;
 c.assignments=run?exampleRunAssignments(direction):exampleAssignments(concept,shell,direction);c.output_mode='result_only';
 calls.push({id:c.play_id,concept,shell,direction,field,seed,call:c});
}
save('calls.json',calls);
const rows=[];
for(const entry of calls){const {call,...keys}=entry;const original=World.prototype.step;const originalWrap=World.prototype.wrap,originalEngage=World.prototype.engage;
 let ticks=0,callbacks=0,badTicks=0,nonfinite=0,multipleHolders=0,maxStep=0,contacts=[],worlds=new Set(),actorSamples={},prior=new Map(),trace=[];
 const t0=performance.now();
 World.prototype.step=function(dt,brain,after){worlds.add(this);const seen=[];
 const r=original.call(this,dt,p=>{seen.push(p.id);brain(p);},after);ticks++;callbacks+=seen.length;
 if(seen.length!==22||new Set(seen).size!==22)badTicks++;
 let holders=0;for(const p of this.players){const v=[p.p.x,p.p.y,p.v.x,p.v.y,p.h];if(!v.every(Number.isFinite))nonfinite++;holders+=Number(!!p.hasBall);const prev=prior.get(p.id);if(prev)maxStep=Math.max(maxStep,Math.hypot(p.p.x-prev[0],p.p.y-prev[1]));prior.set(p.id,v);const a=actorSamples[p.id]??={ticks:0,desired_nonfinite:0,modes:{},distance_m:0};a.ticks++;if(![p.dv.x,p.dv.y].every(Number.isFinite))a.desired_nonfinite++;a.modes[p.mode??'unknown']=(a.modes[p.mode??'unknown']??0)+1;if(prev)a.distance_m+=Math.hypot(p.p.x-prev[0],p.p.y-prev[1]);}
 if(holders>1)multipleHolders++;
 if(ticks%12===1)trace.push({t:this.t,players:this.players.map(p=>[p.id,p.p.x,p.p.y,p.v.x,p.v.y,p.h,p.mode,!!p.hasBall]),ball:[this.ball.x,this.ball.y,this.ball.z,this.ball.state,this.ball.holder?.id??null]});
 return r;};
 for(const [name,fn] of [['wrap',originalWrap],['engage',originalEngage]])if(typeof fn==='function')World.prototype[name]=function(a,b,...rest){const distance=a?.p&&b?.p?Math.hypot(a.p.x-b.p.x,a.p.y-b.p.y):null;contacts.push({type:name,t:this.t,a:a?.id,b:b?.id,distance_m:distance,reach_sum_m:(a?.reach??0)+(b?.reach??0)});return fn.call(this,a,b,...rest);};
 let record,error=null;try{record=simulateAutonomousPlay(structuredClone(call));}catch(e){error=String(e.stack??e);}finally{World.prototype.step=original;World.prototype.wrap=originalWrap;World.prototype.engage=originalEngage;}
 const events=record?.events??[],types=events.map(e=>e.type),result=record?.result??null,problems=[];
 if(error)problems.push('execution_exception');if(record?.status!=='complete')problems.push('incomplete');if(record?.diagnostics?.reconciliation?.ok!==true)problems.push('unreconciled');
 if(worlds.size!==1||ticks===0||badTicks)problems.push('actor_coverage');if(nonfinite||multipleHolders||Object.values(actorSamples).some(a=>a.desired_nonfinite))problems.push('physical_state');
 if(!types.includes('snap')||!types.includes('snap_receive')||types.indexOf('snap_receive')<=types.indexOf('snap'))problems.push('snap_order');
 if(types.filter(x=>x==='whistle').length!==1||types.at(-1)!=='whistle')problems.push('whistle_order');
 if(keys.concept==='inside_zone'&&!types.includes('handoff'))problems.push('missing_handoff');if(types.includes('handoff')&&(types.includes('throw')||types.includes('throw_away')))problems.push('contradictory_actions');
 const replay={status:record?.status??null,result,events,failure:record?.failure??null};let deterministic=false;
 try{const second=simulateAutonomousPlay(structuredClone(call));deterministic=sha(replay)===sha({status:second.status,result:second.result??null,events:second.events??[],failure:second.failure??null});}catch{}
 if(!deterministic)problems.push('replay_mismatch');
 const row={...keys,call_sha256:sha(call),result,problems,error,ticks,callbacks,badTicks,nonfinite,multipleHolders,max_step_m:maxStep,actor_samples:actorSamples,contact_count:contacts.length,max_contact_distance_m:contacts.length?Math.max(...contacts.map(c=>c.distance_m??0)):null,event_counts:Object.fromEntries([...new Set(types)].map(t=>[t,types.filter(x=>x===t).length])),replay_sha256:sha(replay),wall_ms:performance.now()-t0};
 rows.push(row);appendFileSync(join(dest,'attempts.jsonl'),JSON.stringify(row)+'\n');
 if(problems.length||keys.seed===manifest.seeds[0])save('fixture-'+keys.id.replaceAll(':','_')+'.json',{call,row,contacts,events,trace});
}
const summary={attempts:rows.length,clean:rows.filter(r=>!r.problems.length).length,per_concept:Object.fromEntries([...new Set(rows.map(r=>r.concept))].map(concept=>{const rs=rows.filter(r=>r.concept===concept),valid=rs.filter(r=>!r.problems.length);return [concept,{attempts:rs.length,clean:valid.length,mean_yards:valid.length?valid.reduce((s,r)=>s+(r.result?.yards_gained??0),0)/valid.length:null,catches:valid.filter(r=>r.event_counts.catch).length,positive:valid.filter(r=>r.result?.yards_gained>0).length,contact_count:valid.reduce((s,r)=>s+r.contact_count,0)}]}))};
save('play-summary.json',summary);
stage(2).checks.push({name:'native contact and ball ownership across matched plays',status:rows.some(r=>r.nonfinite||r.multipleHolders)?'fail':'pass'});
tests(2,['test/autonomous-contact.mjs','test/autonomous-contest-order.mjs','test/autonomous-recovery-opportunity.mjs','test/autonomous-swept-contact.mjs']);
finalize(2,['Contact distances are measured, not normative reach tests; controlled near/far pairs and isolated contact/possession scenarios incomplete.']);
stage(3).checks.push({name:'native actor callback and desired-motion coverage',status:rows.some(r=>r.problems.includes('actor_coverage')||r.problems.includes('physical_state'))?'fail':'pass'});
tests(3,['test/autonomous-role-memory.mjs','test/autonomous-perception.mjs','test/autonomous-qb-progression.mjs','test/autonomous-coverage-reaction.mjs','test/autonomous-cognition-clock.mjs','test/liquid-state-causal-checks.mjs']);
finalize(3,['Revision-local test suites are not matched causal evidence; complete state-transition and privileged-read coverage pending.']);
stage(4).checks.push({name:'common frozen assignments and action-order evidence',status:rows.some(r=>r.problems.some(p=>['missing_handoff','contradictory_actions','snap_order','execution_exception'].includes(p)))?'fail':'pass'});
tests(4,['test/autonomous-assignments.mjs','test/autonomous-formation.mjs','test/autonomous-protection.mjs','test/autonomous-playbook-capabilities.mjs']);
finalize(4,['Common ordinary-call panel is four concepts; all-role assignment and expanded playbook coverage not certified.']);
stage(5).checks.push({name:'matched full scrimmage calls',status:summary.clean===summary.attempts?'pass':'fail',...summary});
tests(5,['test/autonomous-server.mjs','test/autonomous-special-teams.mjs','test/autonomous-kick-rules-2026.mjs','test/autonomous-rules.mjs','test/autonomous-unified-runner-policy.mjs']);
finalize(5,['Ordinary call path compared; newer research-only unified calls are not assumed game-facing.']);
const ext=externalPath?JSON.parse(readFileSync(externalPath,'utf8')):null;
for(const [n,reason] of [[6,'Requires exact LP revision, matching approved engine pin, frozen snapshot, participation, ratings, playbooks and database; no game result inferred from plays.'],[7,'Requires frozen disjoint NFL tracking and declared behavioral acceptance thresholds.'],[8,'Requires held-out frozen games, actuals, common markets and all model/comparator outputs.']]){
 const s=stage(n);s.status='blocked';s.limitations.push(reason);
 const spec=ext?.[manifest.engine_commit]?.[String(n)];
 if(!spec)continue;
 if(!Array.isArray(spec.argv)||!spec.argv.length||!spec.cwd||!spec.evidence)throw Error('invalid external stage plan');
 const cwd=resolve(spec.cwd);if(head(cwd)!==spec.commit||!clean(cwd))throw Error('external stage checkout mismatch');
 const start=performance.now();const r=spawnSync(spec.argv[0],spec.argv.slice(1),{cwd,encoding:'utf8',timeout:spec.timeout_ms??3600000,maxBuffer:16*1024*1024,env:{...process.env,FOOTBALL_ENGINE_ROOT:root,FOOTBALL_ENGINE_COMMIT:manifest.engine_commit,FOOTBALL_REGRESSION_OUT:dest}});
 writeFileSync(join(dest,'stage-'+n+'.log'),(r.stdout??'')+(r.stderr??'')+(r.error?.message??''));
 const evidence=resolve(spec.evidence);s.checks.push({name:'external pinned stage',commit:spec.commit,argv:spec.argv,exit:r.status,wall_ms:performance.now()-start,evidence_exists:existsSync(evidence)});
 if(existsSync(evidence)){const raw=readFileSync(evidence);writeFileSync(join(dest,'stage-'+n+'-evidence.json'),raw);s.checks.at(-1).evidence_sha256=createHash('sha256').update(raw).digest('hex');}
 s.status=r.status!==0?'fail':existsSync(evidence)?'external_evidence_unreviewed':'blocked';
}
save('stages.json',{...manifest,stages,accepted:false,peak_rss_kib:process.resourceUsage().maxRSS});
console.log(JSON.stringify({engine:manifest.engine_commit,stages:stages.map(s=>[s.stage,s.status]),summary}));
