// Runs the actual browser-compatible engine in an isolated worker. No
// prerecorded trajectories, outcome synthesis, or hidden fallback.
import {runContactLab} from './contact-lab.js';
import {runActionLab} from '../engine/autonomous/qb-action-lab.js';
import {build} from '../engine/autonomous/research-call.js';
import {simulateAutonomousPlay,simulateFrozenUnifiedScrimmage,unifiedResearchAdmission} from '../engine/autonomous/simulator.js';
import {validatePlayInput} from '../engine/autonomous/schema.js';
import {World} from '../engine/world.js';
import {YD} from '../engine/constants.js';
function action(input){
 const a=runActionLab(input.concept,{hz:input.hz,dir:input.dir,side:input.side==='left'?1:-1,seed:input.seed});
 const frames=a.frames.map(f=>({t:f.t,phase:f.phase,ball:f.ball,hand:f.hand,players:f.players}));
 return {...a,kind:'action',los:45,frames,engine:'isolated shared physics'};
}
function play(input,revision){
 const c=build(input.concept,input.shell,input.dir,input.side,input.seed);
 c.player_profiles[c.offense.lineup.QB].ratings.AWR=input.awr;
 if(c.offense.call.family==='pass')c.player_profiles[c.offense.lineup.QB].ratings.THA=input.tha;
 const reason=unifiedResearchAdmission(validatePlayInput(c));if(reason!==null)throw Error('Research call not admitted: '+reason);
 if(revision==='frozen'&&c.assignments.offense.QB.play_action)throw Error('Frozen V0 does not implement play-action');
 const old=World.prototype.auditDecision,step=World.prototype.step,frames=[],audit=[];let world=null;
 function snapshot(w){
  const frame={t:w.t,players:w.players.map(p=>({id:p.id,slot:p.slot,team:p.team,p:{...p.p},v:{...p.v},h:p.h,pose:p.down?3:p.pose,hasBall:p.hasBall,gaze:p.ai.gazeHeading,assignment:p.ai.assignment,decision:p.ai.decision})),ball:{x:w.ball.x,y:w.ball.y,z:w.ball.z,state:w.ball.state,holder:w.ball.holder?.id??null}};
  if(frames.at(-1)?.t===frame.t)frames[frames.length-1]=frame;else frames.push(frame);
 }
 let r;
 try{
  World.prototype.step=function(dt,brain,after){world=this;snapshot(this);return step.call(this,dt,brain,after);};
  World.prototype.auditDecision=function(type,d){if(type.startsWith('qb_')||type.startsWith('local_'))audit.push({t:this.t,type,...structuredClone(d)});};
  r=revision==='frozen'?simulateFrozenUnifiedScrimmage(c):simulateAutonomousPlay(c);
  if(world)snapshot(world);
 }finally{World.prototype.step=step;if(old===undefined)delete World.prototype.auditDecision;else World.prototype.auditDecision=old;}
 const expected=revision==='frozen'?'unified-scrimmage-v0':'unified-local-possession-v1';
 if(r.diagnostics.scrimmage_kernel!==expected)throw Error('Unexpected executor '+r.diagnostics.scrimmage_kernel);
 if(!frames.length)throw Error('No physical frames recorded');
 // The roster originates from actual initialized players, not fixture labels.
 const roster=world.players.map(p=>({...p.info,id:p.id,team:p.team,slot:p.slot}));
 return {kind:'play',name:input.concept,engine:expected,revision,dir:input.dir,los:c.situation.yardline_100,seed:input.seed,hz:120,roster,frames,events:r.events,audit,result:r.result,status:r.status,failure:r.failure,reconciliation:r.diagnostics.reconciliation,errors:r.status==='complete'&&r.diagnostics.reconciliation.ok?[]:[r.failure?.reason??'reconciliation failed']};
}
export function executeResearchLab(data){
  if(data.kind==='contact'){
   if(typeof data.contactFixes!=='boolean')throw Error('Explicit contact arm required');
   const primary=runContactLab(data,data.contactFixes);
   return {id:data.id,primary,comparison:data.compare?runContactLab(data,!data.contactFixes):null,comparisonError:null};
  }
  const primary=data.kind==='action'?action(data):play(data,'current');
  let comparison=null,comparisonError=null;
  if(data.compare)try{
   if(data.kind==='action'&&!['instant_throw','prepared_throw'].includes(data.concept))throw Error('Matched action comparison is available only for stationary instant/prepared throws.');
   comparison=data.kind==='action'?action({...data,concept:data.concept==='instant_throw'?'prepared_throw':'instant_throw'}):play(data,'frozen');
  }catch(e){comparisonError=String(e.message??e);}
  return {id:data.id,primary,comparison,comparisonError};
}
