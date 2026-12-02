import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {runActionLab} from '../engine/autonomous/qb-action-lab.js';
import {MECHANICS,TRAJECTORIES,POWER_PROBES} from '../engine/autonomous/qb-throw-envelope.js';
const [out,...args]=process.argv.slice(2);
if(!out||existsSync(out)||args.some(a=>a!=='--matrix'&&!a.startsWith('--powers=')))throw Error('fresh output directory; optional --matrix --powers=30,70,95');
const powers=args.find(a=>a.startsWith('--powers='))?.split('=')[1].split(',').map(Number)??POWER_PROBES;
if(!powers.length||powers.some(p=>!Number.isFinite(p)||p<0||p>99)||new Set(powers).size!==powers.length)throw Error('unique numeric THP probes 0..99 required');
const matrix=args.includes('--matrix');
mkdirSync(out,{recursive:true});
const rows=[],hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
for(const mechanic of matrix?MECHANICS:['planted'])for(const trajectory of matrix?TRAJECTORIES:['bullet'])for(const distanceYd of matrix?[5,15,30,45]:[15])for(const thp of matrix?powers:[95])for(const arm of ['control','candidate']){
 const throwProbe={mechanic,trajectory,distanceYd,thp,arm};
 const run=()=>runActionLab('prepared_throw',{hz:120,dir:1,side:1,seed:10000,throwProbe});
 const trace=run(),again=run();if(hash(trace)!==hash(again))trace.errors.push('nondeterministic replay');
 const id=[mechanic,trajectory,distanceYd,thp,arm].join('-');
 const {frames,roster,events,...summary}=trace;
 rows.push({id,...summary,trace_hash:hash(trace)});
 writeFileSync(join(out,id+'.json'),JSON.stringify(trace));
}
const result={head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),cases:rows.length,feasible:rows.filter(r=>r.probeResult?.feasible).length,failed:rows.filter(r=>r.errors.length).length,calibrated:false,visual_validated:false,integrated:false,rows};
writeFileSync(join(out,'summary.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({head:result.head,cases:result.cases,feasible:result.feasible,failed:result.failed,rows:rows.map(r=>({id:r.id,feasible:r.probeResult?.feasible,launch_mps:r.probeResult?.launch_mps,angle_deg:r.probeResult?.angle_deg,errors:r.errors}))},null,2));
if(result.failed)process.exitCode=1;
