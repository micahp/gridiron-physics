// Take the actual LP bridge output, with no substitution of synthetic names
// or ratings. Verify current research-engine initialized values and replay.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {World} from '../engine/world.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {simulateAutonomousSpecialTeams} from '../engine/autonomous/special-teams.js';
const [input,out]=process.argv.slice(2);assert.ok(input&&out&&!existsSync(out));
mkdirSync(out,{recursive:true});
const rows=readFileSync(input,'utf8').trim().split('\n').map(JSON.parse);
const hash=r=>createHash('sha256').update(JSON.stringify({result:r.result,events:r.events,status:r.status,failure:r.failure})).digest('hex');
const failures=[],summary=[];
for(const row of rows){
 const c=structuredClone(row.call),special=c.schema_version==='gridiron.autonomous-special-teams.v1';
 const runner=special?simulateAutonomousSpecialTeams:simulateAutonomousPlay,add=World.prototype.add;
 const initialized={},problems=[];
 try{
  const plain=runner(structuredClone(c));
  World.prototype.add=function(p){
   const r=add.call(this,p);
   initialized[p.id]={role:p.roleKey??p.slot,ratings:{...p.R},physics:{mass:p.m,radius:p.r,vmax:p.vmax,f0:p.f0,drive:p.drive,alat:p.alat,reach:p.reach}};
   return r;
  };
  const result=runner(structuredClone(c));
  if(hash(plain)!==hash(result))problems.push({kind:'instrumentation_parity'});
  if(result.status!=='complete'||result.diagnostics?.reconciliation?.ok===false)problems.push({kind:'research_execution_failed',status:result.status,failure:result.failure});
  if(Object.keys(initialized).length!==22)problems.push({kind:'initialized_count',n:Object.keys(initialized).length});
  const actors=[];
  for(const [id,profile] of Object.entries(c.player_profiles)){
   const p=initialized[id],raw=row.source_profiles?.[id];
   if(!p){problems.push({kind:'missing_actor',id});continue;}
   const transmitted=profile.ratings;
   for(const [rating,value] of Object.entries(transmitted)){
    if(p.ratings[rating]!==value)problems.push({kind:'rating_init_mismatch',id,rating,value,actual:p.ratings[rating]??null});
   }
   if(Number.isFinite(profile.physics?.mass)&&Math.abs(profile.physics.mass-p.physics.mass)>1e-9)problems.push({kind:'mass_init_mismatch',id,source:profile.physics.mass,actual:p.physics.mass});
   actors.push({id,role:raw?.role??p.role,raw_ratings:raw?.ratings??null,transmitted,initialized:p,
    dropped:raw?.dropped??[],defaulted:Object.keys(p.ratings).filter(k=>!Object.hasOwn(transmitted,k))});
  }
  appendFileSync(join(out,'attempts.jsonl'),JSON.stringify({name:row.name,actors,result:result.result,status:result.status,pinned_execution:row.pinned_execution,hash:hash(result),problems})+'\n');
 }catch(e){problems.push({kind:'executor_exception',message:String(e)});appendFileSync(join(out,'attempts.jsonl'),JSON.stringify({name:row.name,problems})+'\n');}
 finally{World.prototype.add=add}
 summary.push({name:row.name,problems:problems.length});
 if(problems.length)failures.push({name:row.name,problems});
}
writeFileSync(join(out,'summary.json'),JSON.stringify({head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),attempts:rows.length,summary,failures,scope:'actual named-player LP bridge calls through research player initialization, not all historical roster data or all rating-policy sensitivities'},null,2));
assert.deepEqual(failures,[]);
