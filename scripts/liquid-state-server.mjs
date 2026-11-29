// Research-only persistent server using the normal executors and World hooks.
import {createInterface} from 'node:readline';
import {validatePlayInput} from '../engine/autonomous/schema.js';
import {World} from '../engine/world.js';
import {simulateAutonomousPlay,simulateSplitScrimmage,simulateFrozenUnifiedScrimmage,unifiedResearchAdmission} from '../engine/autonomous/simulator.js';
for await (const line of createInterface({input:process.stdin,crlfDelay:Infinity})) {
 let req;const prior=World.prototype.auditDecision, step=World.prototype.step;let decisions=[],coverage={},ticks=0,callbackErrors=[];
 try {
  req=JSON.parse(line);
  if(!['lab_play','lab_play_split','lab_play_unified_v0'].includes(req.op)||req.call?.research_playbook_version!=='playbook-lab-v1')throw Error('unsupported audit operation');
  World.prototype.auditDecision=function(type,data){decisions.push({type,t:this.t,...data});};
  World.prototype.step=function(dt,brain,after){let seen=[];const r=step.call(this,dt,p=>{seen.push(p.id);coverage[p.id]=(coverage[p.id]??0)+1;brain(p)},after);ticks++;if(seen.length!==22||new Set(seen).size!==22)callbackErrors.push({tick:ticks,ids:seen});return r};
  const value=(req.op==='lab_play_unified_v0'?(unifiedResearchAdmission(validatePlayInput(req.call))===null?simulateFrozenUnifiedScrimmage:simulateAutonomousPlay):req.op==='lab_play'?simulateAutonomousPlay:simulateSplitScrimmage)(req.call);
  process.stdout.write(JSON.stringify({id:req.id,ok:true,value,audit:{decisions,coverage,ticks,callbackErrors}},(_k,v)=>ArrayBuffer.isView(v)?Array.from(v):v)+'\n');
 }catch(e){process.stdout.write(JSON.stringify({id:req?.id??null,ok:false,error:{name:e.name,message:e.message}})+'\n')}
 finally{World.prototype.step=step;if(prior===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=prior}
}
