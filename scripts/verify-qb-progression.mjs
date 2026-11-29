// Matched standard concept tests plus a counterfactual double-primary call.
// Never force a particular target, completion or outcome.
import assert from 'node:assert/strict';
import {mkdirSync,appendFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {build} from './verify-local-possession.mjs';
import {observe} from './verify-play-action-deception.mjs';
const [out,n='4',oldRoot]=process.argv.slice(2),count=Number(n);
assert.ok(out&&!existsSync(out)&&Number.isInteger(count)&&count>=1&&count<=32);
const baseline='c32db0846be686276d0faf433d9572e461c4031f';
let previous=null;
if(oldRoot){
 assert.equal(execFileSync('git',['-C',oldRoot,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),baseline);
 previous=(await import(pathToFileURL(resolve(oldRoot,'scripts/verify-play-action-deception.mjs')).href)).observe;
}
mkdirSync(out,{recursive:true});const groups={},failures=[];
function run(c,arm,fn,label){
 const x=fn(structuredClone(c)),id=x.release?.target_id??null,slot=id?Object.keys(c.offense.lineup).find(k=>c.offense.lineup[k]===id):null;
 const errors=[...x.errors];
 if(arm==='new'&&x.release?.type==='throw'){
  const decision=x.qb_progression.findLast(d=>d.t<=x.release.t+1e-8);
  if(!decision||decision.selected_id!==id)errors.push('release not justified by current read');
  else{
   const target=decision.eligible.find(o=>o.id===id);
   if(!target||!(target.utility>decision.threshold)||target.observed_at_s>decision.t+1e-8||
     decision.eligible.some(o=>o.utility>target.utility+1e-8))errors.push('release not best eligible observed window');
  }
 }
 const k=label.concept+':'+arm,g=groups[k]??={n:0,throws:0,catches:0,sack_plays:0,fakes:0,yards:0,targets:{},non_primary:0,eligible_alternative_reads:0};
 g.n++;g.fakes+=Number(!!x.fake);g.catches+=x.catches;g.sack_plays+=Number(x.sacks>0);g.yards+=x.result?.yards_gained??0;
 if(x.release?.type==='throw'){g.throws++;g.targets[slot]=(g.targets[slot]??0)+1;if(slot!==c.assignments.offense.QB.read_order[0])g.non_primary++;}
 if(x.qb_progression?.some(d=>d.eligible.some(o=>o.slot!==c.assignments.offense.QB.read_order[0]&&o.utility>d.threshold)))g.eligible_alternative_reads++;
 appendFileSync(join(out,'attempts.jsonl'),JSON.stringify({...label,arm,target:slot,errors,...x})+'\n');
 if(errors.length)failures.push({...label,arm,errors});
 return x;
}
for(const shell of ['man','zone','man_blitz','zone_blitz'])for(const dir of [1,-1])for(const side of ['left','right'])for(let seed=10000;seed<10000+count;seed++)for(const concept of ['slant_flat','rpo','play_action','play_action_control',...(shell.startsWith('man')?['slant_flat_double_primary']:[])]){
 const c=build(concept,shell,dir,side,seed),label={concept,shell,dir,side,seed};
 try{run(c,'new',observe,label);if(previous&&concept!=='slant_flat_double_primary')run(c,'before',previous,label);}
 catch(e){failures.push({...label,error:String(e.stack??e)})}
}
for(const g of Object.values(groups))g.mean_yards=g.yards/g.n;
const summary={head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),baseline:previous?baseline:null,count,groups,failures,causal_certified:false,full_game_valid:false};
writeFileSync(join(out,'summary.json'),JSON.stringify(summary,null,2));console.log('QB_PROGRESSION '+JSON.stringify(summary));
assert.equal(Object.values(groups).reduce((a,g)=>a+g.n,0),(72+(previous?64:0))*count);
assert.deepEqual(failures,[]);
assert.ok(groups['play_action:new'].throws>0,'no post-fake pass');
assert.ok(groups['slant_flat_double_primary:new'].non_primary>0,'no non-primary target in double-primary counterfactual');
