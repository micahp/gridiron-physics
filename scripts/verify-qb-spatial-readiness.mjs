// Three exact revision arms; no global or per-target probability tuning.
import assert from 'node:assert/strict';
import {mkdirSync,appendFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {build} from './verify-local-possession.mjs';
import {observe} from './verify-play-action-deception.mjs';
const [out,n='4',aRoot,bRoot]=process.argv.slice(2),count=Number(n);
assert.ok(out&&!existsSync(out)&&Number.isInteger(count)&&count>=1&&count<=32&&aRoot&&bRoot);
const pins={A:'3518c2227826b3cb45523db16e432bbfd44bfa52',B:'5d378b31701842214eb239f759c98100596b82cd'};
async function arm(root,pin){assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),pin);return (await import(pathToFileURL(resolve(root,'scripts/verify-play-action-deception.mjs')).href)).observe;}
const arms={A:await arm(aRoot,pins.A),B:await arm(bRoot,pins.B),C:observe};
mkdirSync(out,{recursive:true});
const groups={},failures=[];
for(const shell of ['man','zone','man_blitz','zone_blitz'])for(const dir of [1,-1])for(const side of ['left','right'])for(let seed=10000;seed<10000+count;seed++)for(const concept of ['slant_flat','rpo','play_action','play_action_control']){
 const call=build(concept,shell,dir,side,seed),label={shell,dir,side,seed,concept};
 for(const [arm,fn] of Object.entries(arms)){
  try{
   const s=fn(structuredClone(call)),slot=Object.keys(call.offense.lineup).find(k=>call.offense.lineup[k]===s.release?.target_id);
   const snap=s.events.find(e=>e.type==='snap_receive'),release=s.release?.type==='throw'?s.release:null;
   const ready=release?s.qb_release_ready?.findLast(x=>x.t<=release.t+1e-8):null;
   const g=groups[concept+':'+arm]??={n:0,fakes:0,throws:0,catches:0,sack_plays:0,throwaways:0,turnovers:0,yards:0,release_sum:0,release_min:null,release_max:null,early:0,moving:0,speed_sum:0,speed_n:0,targets:{},pressure_sources:{},movement_modes:{}};
   g.n++;g.fakes+=Number(!!s.fake);g.catches+=s.catches;g.sack_plays+=Number(s.sacks>0);g.throwaways+=Number(s.release?.type==='throw_away');g.turnovers+=Number(!!s.result?.turnover);g.yards+=s.result?.yards_gained??0;
   if(release){const elapsed=release.t-(snap?.t??0);g.throws++;g.release_sum+=elapsed;g.release_min=g.release_min==null?elapsed:Math.min(g.release_min,elapsed);g.release_max=g.release_max==null?elapsed:Math.max(g.release_max,elapsed);g.early+=Number(elapsed<.75+(call.assignments.offense.QB.decision_delay_seconds??0)-1e-8);g.targets[slot]=(g.targets[slot]??0)+1;}
   if(ready){g.speed_sum+=ready.geometry.speed_mps;g.speed_n++;g.moving+=Number(ready.geometry.speed_mps>.1);}
   for(const p of s.qb_pressure_cues??[])g.pressure_sources[p.source]=(g.pressure_sources[p.source]??0)+1;
   for(const p of s.qb_pocket_moves??[])g.movement_modes[p.mode]=(g.movement_modes[p.mode]??0)+1;
   const errors=[...s.errors];
   if(arm!=='A'&&release&&!ready?.geometry?.ready)errors.push('missing readiness');
   if(arm==='C'&&(s.qb_pressure_cues??[]).some(p=>p.threats.some(e=>e.observedAt>p.t+1e-8)))errors.push('future pressure observation');
   if(errors.length)failures.push({...label,arm,errors});
   appendFileSync(join(out,'attempts.jsonl'),JSON.stringify({...label,arm,...s,errors})+'\n');
  }catch(e){failures.push({...label,arm,error:String(e.stack??e)})}
 }
}
for(const g of Object.values(groups)){g.mean_yards=g.yards/g.n;g.mean_release_s=g.throws?g.release_sum/g.throws:null;g.mean_release_speed_mps=g.speed_n?g.speed_sum/g.speed_n:null;}
const report={head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),pins,count,groups,failures,full_game_valid:false,causal_certified:false};
writeFileSync(join(out,'summary.json'),JSON.stringify(report,null,2));console.log('QB_SPATIAL '+JSON.stringify(report));
assert.equal(Object.values(groups).reduce((a,g)=>a+g.n,0),192*count);
assert.deepEqual(failures,[]);
for(const arm of ['B','C'])assert.ok(groups['play_action:'+arm].throws>0,'post-fake release witness '+arm);
assert.ok(Object.entries(groups).some(([k,g])=>k.endsWith(':C')&&g.early>0),'no early release witness');
