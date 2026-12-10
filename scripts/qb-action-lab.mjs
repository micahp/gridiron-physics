// Actual shared World / roster / snap / exchange / flight; isolated scripted
// intent, not an autonomous football policy. No sampled completion or yards.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {CASES,runActionLab} from '../engine/autonomous/qb-action-lab.js';
export {CASES,runActionLab};
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const out=process.argv[2];assert.ok(out&&!existsSync(out),'fresh output directory');
 mkdirSync(out,{recursive:true});const rows=[];
 for(const hz of [60,120,240])for(const dir of [1,-1])for(const side of [1,-1])for(const name of CASES){
  const v=runActionLab(name,{hz,dir,side}),again=runActionLab(name,{hz,dir,side});
  if(hash(v)!==hash(again))v.errors.push('replay mismatch');
  const {frames,...summary}=v;rows.push({...summary,trace_hash:hash(v)});
  writeFileSync(join(out,name+'-'+hz+'-'+dir+'-'+side+'.json'),JSON.stringify(v));
 }
 const result={head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),cases:rows.length,failures:rows.filter(x=>x.errors.length),rows,calibrated:false,visual_validated:false,integrated:false,full_game_valid:false};
 writeFileSync(join(out,'summary.json'),JSON.stringify(result,null,2));
 console.log('QB_ACTION_LAB '+JSON.stringify({head:result.head,cases:result.cases,failures:result.failures.map(x=>({name:x.name,hz:x.hz,dir:x.dir,side:x.side,errors:x.errors})),representative:rows.filter(x=>x.hz===120&&x.dir===1&&x.side===1).map(x=>({name:x.name,duration:x.duration_s,metrics:x.metrics,errors:x.errors}))}));
 assert.equal(result.failures.length,0);
}
