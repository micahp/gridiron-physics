// Isolated rating effects and actual initialized-player wiring.
// Run from Gridiron root. Optional LP checkout tests the actual bridge filter.
// Do not change the engine or treat stochastic final yards as a direct effect.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,appendFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {World} from '../engine/world.js';
import {validatePlayInput} from '../engine/autonomous/schema.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {simulateAutonomousSpecialTeams} from '../engine/autonomous/special-teams.js';
import {buildSampleCall} from '../test/autonomous-fixtures.mjs';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {exampleAssignments,exampleRunAssignments,withRunCoverage} from '../engine/autonomous/example-assignments.js';
import {specs} from './liquid-state-rare-fixtures.mjs';
const [out,n='8',lp]=process.argv.slice(2),count=Number(n);
assert.ok(out&&!existsSync(out)&&Number.isInteger(count)&&count>=1&&count<=32,'fresh output; seeds 1..32');
mkdirSync(out,{recursive:true});
const names=['SPD','ACC','AGI','STR','AWR','RBK','IBL','PBK','BSH','PMV','FMV','TAK','BTK','ELU','BCV','TRK','PUR','CAR','PRC','CTH','CIT','THA','MCV','ZCV','KPW','KAC'];
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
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


const testCases=[
 ['run','inside_zone','RB',['SPD','ACC','AGI','STR','AWR','BCV','CAR','BTK','ELU','TRK']],
 ['run','inside_zone','LG',['STR','AWR','RBK','IBL']],
 ['run','inside_zone','MLB',['AWR','PRC','PUR','TAK','BSH']],
 ['pass','slant_flat','LT',['STR','AWR','PBK']],
 ['pass','slant_flat','WR1',['SPD','ACC','AGI','AWR','CTH','CIT']],
 ['pass','slant_flat','LEDGE',['STR','BSH','PMV','FMV']],
 ['pass','slant_flat','LCB',['SPD','AGI','AWR','PRC','PUR','CTH','MCV','ZCV']],
 ['pass','slant_flat','FS',['AWR','PRC','PUR','CTH','MCV','ZCV']],
];
let lpProbe=null;
if(lp){
  const code=[
    'import json,sys',
    'from scripts.nfl_sequence.gridiron_bridge import _scrimmage_ratings',
    'names=json.loads(sys.argv[1]); ratings={n:73 for n in names}',
    'print(json.dumps({f+":"+p:_scrimmage_ratings(ratings,family=f,player_id=p,quarterback_id="qb") for f in ["run","pass"] for p in ["qb","other"]}))'
  ].join('\n');
  try{lpProbe={head:execFileSync('git',['rev-parse','HEAD'],{cwd:resolve(lp),encoding:'utf8'}).trim(),
    filter:JSON.parse(execFileSync('python3',['-c',code,JSON.stringify(names)],{cwd:resolve(lp),encoding:'utf8'}))};}
  catch(e){lpProbe={error:String(e),status:'not_verified'};}
}
function grep(name,cwd,paths){try{return execFileSync('git',['grep','-n','-w',name,'--',...paths],{cwd,encoding:'utf8',maxBuffer:16*1024*1024}).trim().split('\n').filter(Boolean)}catch(e){if(e.status===1)return [];throw e}}
const inventory=names.map(name=>({
 rating:name,gridiron:grep(name,process.cwd(),['engine']),lp:lp?grep(name,resolve(lp),['scripts/nfl_sequence']):null,
 admission:Object.fromEntries(['inside_zone','slant_flat'].map(concept=>{
  const c=build(concept,'man',1,'right',11000);
  c.player_profiles[c.offense.lineup.QB].ratings[name]=73;
  try{validatePlayInput(c);return [concept,'accepted_for_probe_role']}catch(e){return [concept,String(e.message)]}
 }))
}));
writeFileSync(join(out,'rating-wiring.json'),JSON.stringify({head,lpProbe,inventory,limits:'Lexical references are not proof of runtime effects. LP filter probe executes the actual function on synthetic ratings, not a historical roster ingest.'},null,2));
const groups={},failures=[],unsupported=[];
function execute(call,runner,actorId){
 const prior=World.prototype.auditDecision,add=World.prototype.add,step=World.prototype.step;
 const audit=[],reads={},profiles={};let ticks=0,callbackEvals=0;
 // Observer-only getter trap records actual reads of the player's initialized
 // ratings. Preserve object properties, values and enumeration; no RNG draws.
 World.prototype.add=function(p){
  const result=add.call(this,p);
  profiles[p.id]={ratings:{...p.R},physical:{mass:p.m,vmax:p.vmax,f0:p.f0,drive:p.drive,alat:p.alat,reach:p.reach}};
  if(p.id===actorId)p.R=new Proxy(p.R,{get(target,key,receiver){if(typeof key==='string'&&names.includes(key))reads[key]=(reads[key]??0)+1;return Reflect.get(target,key,receiver)}});
  return result;
 };
 World.prototype.step=function(dt,brain,after){ticks++;return step.call(this,dt,p=>{const before=p.ai.tickCount??0;brain(p);if(p.id===actorId)callbackEvals+=(p.ai.tickCount??0)-before},after)};
 World.prototype.auditDecision=function(type,d){
  if(d.player_id===actorId||d.receiver_id===actorId||type==='catch_candidates')audit.push({type,t:this.t,...JSON.parse(JSON.stringify(d))});
 };
 try{
  const r=runner(call);
  return {status:r.status,kernel:r.diagnostics?.scrimmage_kernel??null,reconciliation:r.diagnostics?.reconciliation?.ok??null,result:r.result,
   events:r.events,hash:hash({result:r.result,events:r.events,status:r.status,failure:r.failure}),
   profiles,actor_reads:reads,actor_evaluations:callbackEvals,ticks,audit};
 }finally{World.prototype.add=add;World.prototype.step=step;if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior;}
}
const replay=r=>hash({result:r.result,events:r.events,status:r.status,failure:r.failure});
function arm(call,runner,actorId,meta){
 const plain=runner(call),result=execute(call,runner,actorId);
 const errors=[];
 if(result.hash!==replay(plain))errors.push('rating_instrumentation_changed_replay');
 if(result.status!=='complete'||result.reconciliation===false)errors.push('structural_failure');
 for(const [key,value] of Object.entries(meta.changed))if(result.profiles[actorId]?.ratings[key]!==value)errors.push('rating_not_transmitted:'+key);
 const launch=result.audit.filter(x=>x.type==='qb_launch').map(x=>({t:x.t,target:x.target_id,sigma:x.sigma,accuracy:x.accuracy,
   aim_error_m:Math.hypot(x.to.x-x.aim.x,x.to.y-x.aim.y),target_position_m:x.target_position_m,target_velocity_mps:x.target_velocity_mps}));
 const row={...meta,actorId,call_sha256:hash(call),...result,launch,errors};
 appendFileSync(join(out,'rating-attempts.jsonl'),JSON.stringify(row)+'\n');
 if(errors.length)failures.push({meta,errors});
 const group=groups[meta.experiment]??={};
 const k=JSON.stringify(meta.changed),g=group[k]??={n:0,complete:0,catches:0,throws:0,sacks:0,turnovers:0,yards_sum:0,yards_n:0,launch_sigma_sum:0,launch_n:0,aim_error_sum:0,evals:0,read_counts:{}};
 g.n++;g.complete+=Number(result.status==='complete');g.catches+=result.events.filter(e=>e.type==='catch').length;g.throws+=result.events.filter(e=>e.type==='throw').length;g.sacks+=result.events.filter(e=>e.type==='sack').length;g.turnovers+=Number(!!result.result?.turnover);
 if(Number.isFinite(result.result?.yards_gained)){g.yards_sum+=result.result.yards_gained;g.yards_n++}
 for(const x of launch){g.launch_sigma_sum+=x.sigma;g.aim_error_sum+=x.aim_error_m;g.launch_n++}
 g.evals+=result.actor_evaluations;for(const [k,v] of Object.entries(result.actor_reads))g.read_counts[k]=(g.read_counts[k]??0)+v;
}
// Full independent 2x2 QB intervention. Keep the seed, call and other ratings
// identical; observe launch diagnostics instead of relying on completions alone.
for(const shell of ['man','zone','man_blitz','zone_blitz'])for(const dir of [1,-1])for(const side of ['left','right'])for(let seed=11000;seed<11000+count;seed++){
 const c=build('slant_flat',shell,dir,side,seed),id=c.offense.lineup.QB;
 for(const AWR of [40,95])for(const THA of [40,95]){
  const call=structuredClone(c);Object.assign(call.player_profiles[id].ratings,{AWR,THA});
  arm(call,simulateAutonomousPlay,id,{experiment:'QB_AWR_x_THA',shell,dir,side,seed,changed:{AWR,THA}});
 }
}
// One attribute, one actual role. Lower-dimensional panel initially, not a
// claim of every role/rating interaction or calibrated football performance.
for(const [family,concept,slot,ratings] of testCases)for(const rating of ratings){
 const c=build(concept,'man',1,'right',12000),id=c.offense.lineup[slot]??c.defense.lineup[slot];
 const probe=structuredClone(c);probe.player_profiles[id].ratings[rating]=40;
 try{validatePlayInput(probe)}catch(e){unsupported.push({family,slot,rating,reason:String(e.message)});continue}
 for(const shell of ['man','zone'])for(let seed=12000;seed<12000+count;seed++)for(const value of [40,95]){
  const call=build(concept,shell,1,'right',seed);call.player_profiles[id].ratings[rating]=value;
  arm(call,simulateAutonomousPlay,id,{experiment:family+':'+slot+':'+rating,shell,seed,changed:{[rating]:value}});
 }
}
const kick=specs.find(s=>s.name==='blocked_kick').input;
for(const rating of ['KPW','KAC'])for(let seed=12000;seed<12000+count;seed++)for(const value of [40,95]){
 const c=structuredClone(kick);c.seed=String(seed);const id=c.lineups.kicking.kicker;c.player_profiles[id].ratings[rating]=value;
 arm(c,simulateAutonomousSpecialTeams,id,{experiment:'field_goal:K:'+rating,seed,changed:{[rating]:value}});
}
for(const g of Object.values(groups))for(const x of Object.values(g)){x.mean_yards=x.yards_n?x.yards_sum/x.yards_n:null;x.mean_launch_sigma=x.launch_n?x.launch_sigma_sum/x.launch_n:null;x.mean_aim_error_m=x.launch_n?x.aim_error_sum/x.launch_n:null;}
writeFileSync(join(out,'rating-sensitivity.json'),JSON.stringify({head,count,groups,unsupported,failures,limits:['Player.R reads are observed after World.add; upstream derivation of physical parameters is captured in initialized profiles, not all getters.','Probe is synthetic, not actual LP historical roster ingestion.','Coupled outcome changes are not themselves causal evidence of the mechanism.']},null,2));
console.log('RATING_LAB '+JSON.stringify({head,groups:Object.keys(groups).length,unsupported,failures:failures.length}));assert.deepEqual(failures,[]);
