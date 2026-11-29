// Matched factorial panel for the scheduling repair. Prior local-dispatch
// implementation is the direct control; historical unified v0 is optional
// context, not a substitute for the immediately preceding architecture.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,appendFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {World} from '../engine/world.js';
import {simulateAutonomousPlay,simulateFrozenUnifiedScrimmage} from '../engine/autonomous/simulator.js';
import {build} from './verify-local-possession.mjs';
const [out,n='8',baselineRoot]=process.argv.slice(2),count=Number(n);
assert.ok(out&&!existsSync(out)&&Number.isInteger(count)&&count>=1&&count<=32,'fresh output, 1..32 seeds');
mkdirSync(out,{recursive:true});
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const frozen='7840b5d2cc90a2efcc11382bce2a0185154ba0c5';
const arms=[{name:'historical_v0',runner:simulateFrozenUnifiedScrimmage,World},{name:'independent_clocks',runner:simulateAutonomousPlay,World}];
if(baselineRoot){
 const actual=execFileSync('git',['-C',baselineRoot,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
 assert.equal(actual,frozen,'exact previous local dispatch baseline required');
 const old=await import(pathToFileURL(resolve(baselineRoot,'engine/autonomous/simulator.js')).href);
 const {World:OldWorld}=await import(pathToFileURL(resolve(baselineRoot,'engine/world.js')).href);
 arms.splice(1,0,{name:'previous_local_dispatch',runner:old.simulateAutonomousPlay,World:OldWorld});
}
const hash=r=>createHash('sha256').update(JSON.stringify({result:r.result,events:r.events,status:r.status,failure:r.failure})).digest('hex');
const groups={},failures=[];
function execute(arm,call,meta){
 const W=arm.World,prior=W.prototype.auditDecision,step=W.prototype.step,qb=call.offense.lineup.QB;
 const sensor=[],options=[],launch=[],decisions=[],gaze=[],catchCandidates=[];
 try{
  const plain=arm.runner(structuredClone(call));
  W.prototype.auditDecision=function(type,d){
   const row={...JSON.parse(JSON.stringify(d)),time:this.t};
   if(type==='qb_sensor_sample')sensor.push(row);
   if(type==='qb_options')options.push(row);
   if(type==='qb_launch')launch.push(row);
   if(type==='catch_candidates')catchCandidates.push(row);
  };
  W.prototype.step=function(dt,brain,after){return step.call(this,dt,p=>{
   const before=p.ai.tickCount??0;
   brain(p);
   if(p.id===qb){
    if((p.ai.tickCount??0)>before)decisions.push(this.t);
    gaze.push({time:this.t,heading:p.ai.gazeHeading});
   }
  },after)};
  const result=arm.runner(structuredClone(call));
  const errors=[];
  if(hash(plain)!==hash(result))errors.push('instrumentation_parity');
  if(result.status!=='complete'||!result.diagnostics?.reconciliation?.ok)errors.push('structural');
  const violations=gaze.slice(1).filter((b,i)=>{
   const a=gaze[i];if(!Number.isFinite(a.heading)||!Number.isFinite(b.heading))return false;
   const delta=Math.atan2(Math.sin(b.heading-a.heading),Math.cos(b.heading-a.heading));
   return Math.abs(delta)>5.5*(b.time-a.time)+1e-7;
  }).length;
  if(arm.name==='independent_clocks'&&violations)errors.push('gaze_rate');
  const l=launch[0],read=l?options.findLast(x=>x.time<=l.time+1e-9):null,chosen=read?.candidates?.find(x=>x.id===l?.target_id);
  const row={...meta,arm:arm.name,status:result.status,result:result.result,hash:hash(result),events:result.events,
   sensor,options,launch,decisions,catch_candidates:catchCandidates,gaze_rate_violations:violations,
   chosen:chosen??null,errors};
  appendFileSync(join(out,'attempts.jsonl'),JSON.stringify(row)+'\n');
  if(errors.length)failures.push({...meta,arm:arm.name,errors});
  const k=JSON.stringify([arm.name,meta.AWR,meta.THA]);
  const g=groups[k]??={n:0,catches:0,throws:0,turnovers:0,yards:0,launch_n:0,release_sum:0,observation_age_sum:0,observation_n:0,aim_error_sum:0,samples:0,decisions:0,gaze_rate_violations:0,targets:{}};
  g.n++;g.catches+=result.events.filter(e=>e.type==='catch').length;g.throws+=result.events.filter(e=>e.type==='throw').length;
  g.turnovers+=Number(!!result.result?.turnover);g.yards+=result.result?.yards_gained??0;
  g.samples+=sensor.length;g.decisions+=decisions.length;g.gaze_rate_violations+=violations;
  if(l){g.launch_n++;g.release_sum+=l.time;g.aim_error_sum+=Math.hypot(l.to.x-l.aim.x,l.to.y-l.aim.y);g.targets[l.target_id]=(g.targets[l.target_id]??0)+1;}
  if(Number.isFinite(chosen?.observationAge)){g.observation_n++;g.observation_age_sum+=chosen.observationAge;}
 }catch(e){failures.push({...meta,arm:arm.name,error:String(e.stack??e)})}
 finally{W.prototype.step=step;if(prior===undefined)delete W.prototype.auditDecision;else W.prototype.auditDecision=prior;}
}
for(const shell of ['man','zone','man_blitz','zone_blitz'])for(const dir of [1,-1])for(const side of ['left','right'])for(let seed=11000;seed<11000+count;seed++){
 const c=build('slant_flat',shell,dir,side,seed),id=c.offense.lineup.QB;
 for(const AWR of [40,95])for(const THA of [40,95]){
  const call=structuredClone(c);Object.assign(call.player_profiles[id].ratings,{AWR,THA});
  for(const arm of arms)execute(arm,call,{shell,dir,side,seed,AWR,THA});
 }
}
for(const g of Object.values(groups)){
 g.mean_yards=g.yards/g.n;g.mean_release_s=g.launch_n?g.release_sum/g.launch_n:null;
 g.mean_aim_error_m=g.launch_n?g.aim_error_sum/g.launch_n:null;
 g.mean_observation_age_s=g.observation_n?g.observation_age_sum/g.observation_n:null;
}
const report={head,count,prior_local_control:baselineRoot?frozen:null,groups,failures,causal_certified:false,full_game_valid:false};
writeFileSync(join(out,'summary.json'),JSON.stringify(report,null,2));console.log('QB_COGNITION '+JSON.stringify(report));
assert.equal(Object.values(groups).reduce((s,g)=>s+g.n,0),64*count*arms.length);assert.deepEqual(failures,[]);
