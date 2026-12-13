// Bounded pitch ablation. Uses the production viewer call and actual stepper.
// Run from this commit: node scripts/research/pitch-toss-ablation.mjs
// Mutations are isolated to disposable copies of engine/, never the checkout.
import {cpSync,mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {buildViewerCall,FRONTS,SHELLS} from '../../web/autonomous-playbook.js';
import {scenarioFromCall} from '../../engine/autonomous/simulator.js';
import {validatePlayInput} from '../../engine/autonomous/schema.js';
import {YD} from '../../engine/constants.js';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const path='autonomous-run.js';
const source=readFileSync(join(repo,'engine',path),'utf8');
function replaceOnce(s,from,to){
  if(s.indexOf(from)<0||s.indexOf(from)!==s.lastIndexOf(from))throw Error('Ablation witness no longer unique: '+from);
  return s.replace(from,to);
}
const variants={
  merged:source,
  wide:replaceOnce(source,'x.g&&x.g.planar*YD<=.9','x.g'),
  mid:replaceOnce(source,'x.g&&x.g.planar*YD<=.9','x.g&&x.g.planar*YD<=1.05'),
  gather80:replaceOnce(source,'(W.t+DT-g.at)/.16','(W.t+DT-g.at)/.08'),
  gather240:replaceOnce(source,'(W.t+DT-g.at)/.16','(W.t+DT-g.at)/.24'),
};
const original=[];
for(const personnel of ['11','12','21'])for(const [front] of FRONTS.filter(f=>f[0]!=='dime_41'))
for(const shell of SHELLS)for(const seed of ['10000','10001','10002','10003'])
  original.push({concept:'pitch',personnel,front,shell,seed});
const fresh=[];
for(const [front,personnel,shell] of [['nickel_over','11','man'],['base_43_over','12','zone'],['base_43_under','21','zone_blitz'],['base_34_odd','11','man_blitz']])
for(let j=0;j<32;j++)fresh.push({concept:'pitch',front,personnel,shell,seed:'pitch-followup-v1-'+fresh.length});
const tmp=mkdtempSync(join(tmpdir(),'pitch-ablation-'));
try{
  const results={source_sha256:createHash('sha256').update(source).digest('hex'),panels:{}};
  for(const [arm,code] of Object.entries(variants)){
    const dir=join(tmp,arm);mkdirSync(dir);writeFileSync(join(dir,'package.json'),'{"type":"module"}');
    cpSync(join(repo,'engine'),join(dir,'engine'),{recursive:true});
    writeFileSync(join(dir,'engine',path),code);
    const {startInsideZone}=await import(pathToFileURL(join(dir,'engine',path)).href);
    for(const [panel,calls] of [['original',original],['fresh',fresh]]){
      if(panel==='original'&&['gather80','gather240'].includes(arm)||panel==='fresh'&&arm==='mid')continue;
      const rows=[];
      for(const options of calls){
        const config=scenarioFromCall(validatePlayInput(buildViewerCall(options))).config;
        const stepper=startInsideZone(config),draws=[];
        stepper.world.auditDecision=(type,data)=>{
          if(type==='run_fumble_draw')draws.push({...data,t:stepper.world.t});
        };
        while(stepper.live())stepper.step();
        const run=stepper.result(),events=run.events;
        let peak=0,away=0;const bidx=run.roster.length*6;
        for(let i=0;i<run.frames.length;i++){
          const b=run.frames[i];
          if(i){const a=run.frames[i-1];peak=Math.max(peak,Math.hypot((b[bidx]-a[bidx])*YD,(b[bidx+1]-a[bidx+1])*YD,b[bidx+2]-a[bidx+2])*run.hz);}
          for(let j=0;j<run.roster.length;j++)if(b[j*6+5]&&i<run.frames.length-1)
            away=Math.max(away,Math.hypot(b[bidx]-b[j*6],b[bidx+1]-b[j*6+1])*YD);
        }
        const acquisitions=events.filter(e=>e.type==='pitch_acquisition'||e.type==='backward_pass_recovery');
        const fumbles=events.filter(e=>e.type==='fumble');
        const catchAttempt=events.find(e=>e.type==='backward_pass_catch_attempt');
        rows.push({options,resolved:run.resolved,peak,away,catchAttempt,
          air:events.some(e=>e.type==='pitch_acquisition'),ground:events.some(e=>e.type==='backward_pass_recovery'),
          loose:events.some(e=>e.type==='pitch_loose_ball'||e.type==='pitch_deflection'),
          forced:fumbles.length>0,lost:run.fumble?.recovery_team==='D',draws,
          acquisitions,fumbles,contacts:events.filter(e=>e.type==='tackle_contact'),terminal:run.terminal});
      }
      const n=k=>rows.filter(r=>r[k]).length;
      const trials=rows.flatMap(r=>r.draws);
      const summary={calls:rows.length,complete:n('resolved'),jumps:rows.filter(r=>r.peak>40).length,
        away:rows.filter(r=>r.away>1).length,air:n('air'),ground:n('ground'),loose:n('loose'),
        forced:n('forced'),lost:n('lost'),distinctFirstCatchDraws:new Set(rows.map(r=>r.catchAttempt?.draw).filter(Number.isFinite)).size,
        contactTrials:trials.length,sumContactChances:trials.reduce((s,t)=>s+t.chance,0),successfulContactTrials:trials.filter(t=>t.success).length};
      results.panels[panel+'-'+arm]={summary,rows};
      console.error(panel+' '+arm+' '+JSON.stringify(summary));
    }
  }
  console.log(JSON.stringify(results,null,2));
}finally{rmSync(tmp,{recursive:true,force:true});}
