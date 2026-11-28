// Offline verifier for native traces. No rerun and no fitting to witnesses.
// Scope: named controller states and minimal physical identity invariants.
// Free-text intent labels are NOT a normative tactical transition graph.
import assert from 'node:assert/strict';
import {createReadStream,readdirSync,writeFileSync,appendFileSync,mkdirSync,existsSync} from 'node:fs';
import {createGunzip} from 'node:zlib';
import {createInterface} from 'node:readline';
import {join} from 'node:path';

const graphs={
 quarterbackState:{unset:['unset','read','escape','carry'],read:['read','escape','carry'],escape:['escape','read','carry'],carry:['carry']},
 runnerState:{unset:['unset','open_field'],open_field:['open_field']},
 runRecognized:{unset:['unset','false','true'],false:['false','true'],true:['true']}
};
const value=x=>x==null?'unset':String(x);
export function checkPair(before,after,stage){
 const failures=[],unknown=[],verified=[];
 if(!before||!after||before.id!==after.id)return {failures:['actor_identity'],unknown,verified};
 for(const [field,graph] of Object.entries(graphs)){
  const a=value(before.ai?.[field]),b=value(after.ai?.[field]);if(a===b)continue;
  if(!Object.hasOwn(graph,a)||!Object.hasOwn(graph,b)){unknown.push({field,from:a,to:b});continue;}
  (graph[a].includes(b)?verified:failures).push({field,from:a,to:b,stage});
 }
 // Downed players may slide or be moved by contact; do not equate motion to
 // an illegal decision. Recovery from down is a separate unsupported graph.
 for(const f of ['position_m','velocity_mps','desired_velocity_mps'])if(after[f]&&(!Number.isFinite(after[f].x)||!Number.isFinite(after[f].y)))failures.push('nonfinite_'+f);
 if(after.has_ball===true&&after.mode==='loose_ball')failures.push('loose_mode_with_control');
 return {failures,unknown,verified};
}
export async function checkArchive(path){
 const errors=[],unknown=[],coverage={};let ticks=0,header=null,end=null,prior=null;
 const accumulate=(a,b,stage,tick)=>{
  if(!a||!b)return;const c=checkPair(a,b,stage),role=b.role??b.slot??b.id;
  const row=coverage[role]??={verified:0,failed:0,unknown:0,stages:{}};
  row.verified+=c.verified.length;row.failed+=c.failures.length;row.unknown+=c.unknown.length;
  row.stages[stage]=(row.stages[stage]??0)+1;
  for(const x of c.failures)errors.push({tick,stage,actor:b.id,finding:x});
  for(const x of c.unknown)unknown.push({tick,stage,actor:b.id,finding:x});
 };
 for await(const line of createInterface({input:createReadStream(path).pipe(createGunzip()),crlfDelay:Infinity})){
  const row=JSON.parse(line);
  if(row.kind==='header'){header=row;continue}
  if(row.kind==='end'){end=row;continue}
  if(row.kind!=='tick')continue;
  ticks++;
  const by=(state,id)=>state?.players?.find(p=>p.id===id);
  for(const d of row.decisions){
   if(prior)accumulate(by(prior,d.id),by(row.before,d.id),'between_steps',row.index);
   accumulate(d.before,d.after,'controller',row.index);
   const arb=by(row.after_arbitration,d.id);
   if(arb){accumulate(d.after,arb,'arbitration',row.index);accumulate(arb,by(row.after_physics,d.id),'physics',row.index);}
   else accumulate(d.after,by(row.after_physics,d.id),'physics',row.index);
  }
  for(const c of row.contacts??[])for(const p of c.players??[])accumulate(p.before,p.after,'contact:'+c.kind,row.index);
  prior=row.after_physics;
 }
 if(!header||!end||!ticks)errors.push({finding:'incomplete_archive'});
 if(prior&&end?.final)for(const p of end.final.players??[])accumulate(prior.players.find(x=>x.id===p.id),p,'terminal',ticks);
 return {path,ticks,errors,unknown,coverage,scope:'named state transitions only; no complete tactical graph certified'};
}
if(process.argv[1]?.endsWith('liquid-state-transition-check.mjs')){
 const [input,out]=process.argv.slice(2);assert.ok(input&&out&&!existsSync(out));mkdirSync(out,{recursive:true});
 const files=readdirSync(input).filter(x=>x.endsWith('.jsonl.gz'));assert.ok(files.length,'no native archives');
 const rows=[];for(const f of files){const row=await checkArchive(join(input,f));appendFileSync(join(out,'checks.jsonl'),JSON.stringify(row)+'\n');rows.push({file:f,ticks:row.ticks,errors:row.errors.length,unknown:row.unknown.length})}
 const summary={rows,errors:rows.reduce((n,r)=>n+r.errors,0),unknown:rows.reduce((n,r)=>n+r.unknown,0),complete_tactical_graph:false};
 writeFileSync(join(out,'summary.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify({...summary,rows:rows.length}));assert.equal(summary.errors,0,'named state transition violations');
}
