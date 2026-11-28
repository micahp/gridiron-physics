// Observe raw state access in actual player callbacks, without supplying
// alternate values or adding auditDecision hooks (which can themselves read
// evaluation-only truth). Dedicated process; never run in a live server.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,appendFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {World} from '../engine/world.js';
import {simulateAutonomousPlay,simulateSplitScrimmage} from '../engine/autonomous/simulator.js';
import {buildSampleCall} from '../test/autonomous-fixtures.mjs';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {exampleAssignments,exampleRunAssignments,withRunCoverage} from '../engine/autonomous/example-assignments.js';
import {specs} from './liquid-state-rare-fixtures.mjs';

const replay=r=>createHash('sha256').update(JSON.stringify({result:r.result,events:r.events,status:r.status,failure:r.failure})).digest('hex');
export function classifyRead(field,frames){
 const first=frames[0]??'';
 if(/\/perception\.js:/.test(first))return 'sensor_boundary';
 if(/\/world\.js:|\/spatial-sensors\.js:|\/snap-transfer\.js:/.test(first))return 'physics_or_rule_helper';
 if(field==='ball.state'&&frames.some(x=>/strategicDecisionDue/.test(x)))return 'scheduler';
 // Contact tests and policy reads can coexist at the same source line.
 // Do not automatically authorize all other reads merely because they occur
 // inside a function named for blocking or tackling.
 return 'direct_controller_read_review';
}
export function observeReads(call,runner){
 const original=World.prototype.step, wrapped=new WeakMap(),restorers=[],sites=new Map();
 let active=null,tick=0,callbackCount=0;
 function instrument(object,key,owner,field){
   let keys=wrapped.get(object);if(!keys){keys=new Set();wrapped.set(object,keys)}
   if(keys.has(key))return;
   const d=Object.getOwnPropertyDescriptor(object,key);
   if(!d||!d.configurable||!Object.hasOwn(d,'value')||!d.writable)return;
   keys.add(key);let value=d.value;
   Object.defineProperty(object,key,{enumerable:d.enumerable,configurable:true,get(){
    if(active&&active.id!==owner){
      // Stack uses the original engine source locations; the getter does not
      // read any instrumented properties, alter RNG or change returned values.
      const frames=(new Error().stack??'').split('\n').slice(2).filter(l=>l.includes('/engine/')).slice(0,5).map(l=>l.trim().replace(/file:\/\/.*?\/engine\//,'engine/').replace(/.*?\/engine\//,'engine/'));
      const classification=classifyRead(field,frames);
      const k=JSON.stringify([active.role,active.id,owner,field,frames]);
      const s=sites.get(k)??{actor:active.id,role:active.role,owner,field,classification,frames,count:0,first_tick:tick,last_tick:tick};
      s.count++;s.last_tick=tick;sites.set(k,s);
    }
    return value;
   },set(v){value=v}});
   restorers.push(()=>Object.defineProperty(object,key,{...d,value}));
 }
 World.prototype.step=function(dt,brain,after){
   tick++;
   for(const p of this.players)for(const key of ['p','v','h','face','z','down','hasBall','engaged','mode','ai','dv','R'])instrument(p,key,p.id,'player.'+key);
   for(const key of ['state','holder','x','y','z','vx','vy','vz','thrower','target','landing','thrownAt'])instrument(this.ball,key,'ball','ball.'+key);
   return original.call(this,dt,p=>{
    active={id:p.id,role:p.roleKey??p.slot};callbackCount++;
    try{brain(p)}finally{active=null}
   },after);
 };
 try{const result=runner(call);return {result,callbackCount,ticks:tick,sites:[...sites.values()]}}
 finally{active=null;World.prototype.step=original;for(const restore of restorers.reverse())restore()}
}
function build(concept,shell,seed){
 const run=concept==='inside_zone',c=buildSampleCall({family:run?'run':'pass',concept:run?'inside_zone':'assigned',direction:'right',snap_type:run?'under_center':'shotgun',coverage:shell.startsWith('man')?'cover_1':'cover_3'});
 c.seed=String(seed);c.play_id=['raw-read',concept,shell,seed].join(':');c.situation.legal_placement_version='exact-legal-placement-v1';c.research_playbook_version='playbook-lab-v1';c.player_evaluation_mode='shared_snapshot';c.output_mode='result_only';
 c.assignments=run?withRunCoverage(exampleRunAssignments('right'),shell,'right'):exampleAssignments(concept,shell,'right');
 for(const [slot,id] of Object.entries(c.offense.lineup))c.player_profiles[id].personnel_position=personnelPosition(c.offense.formation,slot);
 return c;
}
if(process.argv[1]?.endsWith('liquid-policy-read-audit.mjs')){
 const [out,n='1']=process.argv.slice(2),count=Number(n);assert.ok(out&&!existsSync(out)&&Number.isInteger(count)&&count>=1&&count<=4);
 mkdirSync(out,{recursive:true});
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),rows=[],failures=[];
 // Lexical closure reads are a separate inventory: accessor instrumentation
 // cannot see identity comparisons or local captured booleans.
 const paths=['engine/autonomous/passing.js','engine/autonomous-run.js','engine/autonomous/special-teams.js'];
 let inventory='';
 try{inventory=execFileSync('git',['grep','-n','-E','carrier|received|handed|snapped|fumbleRecovery|kickLaunched|snapCaught|throwInfo|rpoChoice|W\\.ball\\.', '--',...paths],{encoding:'utf8',maxBuffer:8*1024*1024})}catch(e){if(e.status!==1)throw e}
 writeFileSync(join(out,'closure-read-inventory.txt'),inventory);
 function arm(name,call,runner){
   try{
     const plain=runner(structuredClone(call)),trace=observeReads(structuredClone(call),runner);
     const match=replay(plain)===replay(trace.result);
     const row={name,match,ticks:trace.ticks,callbacks:trace.callbackCount,status:trace.result.status,sites:trace.sites,hash:replay(trace.result)};
     if(!match||!trace.ticks||!trace.callbackCount||!trace.sites.length||trace.result.status!=='complete')failures.push({name,match,status:trace.result.status});
     rows.push({name,match,ticks:trace.ticks,callbacks:trace.callbackCount,sites:trace.sites.length,review_sites:trace.sites.filter(s=>s.classification==='direct_controller_read_review').length});
     appendFileSync(join(out,'raw-reads.jsonl'),JSON.stringify(row)+'\n');
   }catch(e){failures.push({name,error:String(e)});}
 }
 for(const concept of ['inside_zone','slant_flat','rpo'])for(const shell of ['man','zone','man_blitz','zone_blitz'])for(let seed=10000;seed<10000+count;seed++)
 for(const [name,runner] of [['unified',simulateAutonomousPlay],['split',simulateSplitScrimmage]])arm([name,concept,shell,seed].join(':'),build(concept,shell,seed),runner);
 for(const s of specs)arm('rare:'+s.name,{...structuredClone(s.input),seed:String(s.original)},s.runner);
 writeFileSync(join(out,'summary.json'),JSON.stringify({head,rows,failures,causal_certified:false,limits:['Direct property reads are candidate evidence, not proof of illegal use. Sensor capture and physical helpers are tagged but not blanket authorized.','Closure identity comparisons, captured booleans, pre-step decisions and cached references are not intercepted; source inventory remains necessary.','The audit observes actual reads, not whether a given value changed a decision.']},null,2));
 assert.deepEqual(failures,[]);
}
