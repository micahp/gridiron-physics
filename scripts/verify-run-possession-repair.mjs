// Paired immediate-control comparison. Historical v0 is verified separately.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,appendFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {build,inspectCandidate} from './verify-local-possession.mjs';
const [out,root,n='1']=process.argv.slice(2),count=Number(n);
const baseline='05dc14e597f83007010f0df9e037cb99cfdf449c';
assert.ok(out&&root&&!existsSync(out)&&Number.isInteger(count)&&count>=1&&count<=32);
assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),baseline);
const old=await import(pathToFileURL(resolve(root,'scripts/verify-local-possession.mjs')).href);
mkdirSync(out,{recursive:true});
const groups={},failures=[];
function summarize(trace){
 const r=trace.r,held=trace.rows.filter(x=>x.kind==='carrier'),comparable=held.filter(x=>x.observed_truth);
 const exchange=r.events.find(e=>e.type==='handoff'),read=r.events.find(e=>e.type==='rpo_read'),release=r.events.find(e=>e.type==='throw'),catchEvent=r.events.find(e=>e.type==='catch');
 const mismatch=comparable.filter(x=>x.observed_truth.holder!==x.carrier_id);
 const buckets={};for(const x of mismatch){const k=[x.observed_truth.state,x.observed_truth.holder??'none',x.carrier_id].join(':');buckets[k]=(buckets[k]??0)+1}
 return {status:r.status,reconciled:r.diagnostics?.reconciliation?.ok,result:r.result,violations:trace.violations,
  exchange:exchange??null,read:read??null,release:release??null,catch:catchEvent??null,
  comparable:comparable.length,mismatches:mismatch.length,mismatch_buckets:buckets,
  blocks:r.events.filter(e=>e.type==='block_engage').length,tackles:r.events.filter(e=>e.type==='tackle_attempt').length,
  recognition_examples:mismatch.slice(0,12)};
}
for(const concept of ['inside_zone','slant_flat','rpo'])for(const shell of ['man','zone','man_blitz','zone_blitz'])for(const dir of [1,-1])for(const side of ['left','right'])for(let seed=10000;seed<10000+count;seed++){
 const call=build(concept,shell,dir,side,seed);
 try{
  const before=summarize(old.inspectCandidate(structuredClone(call))),after=summarize(inspectCandidate(structuredClone(call)));
  for(const [arm,s] of [['before',before],['after',after]]){
   const g=(groups[concept]??={})[arm]??={n:0,yards:0,negative:0,positive:0,throws:0,catches:0,gives:0,pulls:0,mismatches:0,comparable:0,blocks:0,tackles:0,mismatch_buckets:{}};
   g.n++;g.yards+=s.result?.yards_gained??0;g.negative+=Number(s.result?.yards_gained<0);g.positive+=Number(s.result?.yards_gained>0);g.throws+=Number(!!s.release);g.catches+=Number(!!s.catch);g.gives+=Number(s.read?.choice==='give');g.pulls+=Number(s.read?.choice==='pass');g.mismatches+=s.mismatches;g.comparable+=s.comparable;g.blocks+=s.blocks;g.tackles+=s.tackles;
   for(const [k,v] of Object.entries(s.mismatch_buckets))g.mismatch_buckets[k]=(g.mismatch_buckets[k]??0)+v;
   if(s.status!=='complete'||!s.reconciled||s.violations.length)failures.push({id:call.play_id,arm,status:s.status,violations:s.violations});
  }
  appendFileSync(join(out,'attempts.jsonl'),JSON.stringify({id:call.play_id,concept,shell,dir,side,seed,before,after})+'\n');
 }catch(e){failures.push({id:call.play_id,error:String(e.stack??e)})}
}
for(const g of Object.values(groups))for(const s of Object.values(g))s.mean_yards=s.yards/s.n;
const report={head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),baseline,count,groups,failures,full_game_valid:false,causal_certified:false};
writeFileSync(join(out,'summary.json'),JSON.stringify(report,null,2));console.log('RUN_REPAIR '+JSON.stringify(report));
for(const g of Object.values(groups))for(const s of Object.values(g))assert.equal(s.n,16*count);
assert.deepEqual(failures,[]);
