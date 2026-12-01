import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [evidence,out,...pairs]=process.argv.slice(2);
const read=(p)=>JSON.parse(fs.readFileSync(p,'utf8'));
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const controls=['2e8b5a5c','0fb22006','80f0f545','992b2ace'];
const calls=read(path.join(evidence,controls[0],'calls.json'));
assert.equal(calls.length,1000);assert.equal(sha(calls),'d774804bfdbd2521b22696848681aaca9dc84a1c12338e36ae0b1281da232742');
const logs=Object.fromEntries(controls.map(id=>{
 assert.deepEqual(read(path.join(evidence,id,'calls.json')),calls);
 return [id,new Map(fs.readFileSync(path.join(evidence,id,'attempts.jsonl'),'utf8').trim().split('\n').map(JSON.parse).map(r=>[r.id,r]))];
}));
const selected=new Map();
for(const row of calls){
 if(row.concept==='inside_zone')continue;
 const hits=controls.filter(id=>logs[id].get(row.call.play_id).events.some(e=>e.type==='interception'));
 if(hits.length)selected.set(row.call.play_id,{...row,reason:'archived_interception',witnesses:hits});
}
const initial=selected.size;
assert.ok(initial>0,'no archived interceptions; do not run empty regression');
const targetSlot=(call,events)=>Object.keys(call.offense.lineup).find(s=>call.offense.lineup[s]===events.find(e=>e.type==='throw')?.target_id)??null;
// Include clean WR3 targets in the same concept/coverage in the historical
// cohort. Pick by frozen order, not by candidate outcomes.
for(const concept of ['slant_flat','curls','four_verticals'])for(const cov of ['cover_1','cover_3']){
 let n=0;
 for(const row of calls){
  if(row.concept!==concept||row.call.defense.call.coverage!==cov||selected.has(row.call.play_id))continue;
  if(!controls.some(id=>{const r=logs[id].get(row.call.play_id);return !r.problems.length&&targetSlot(row.call,r.events)==='WR3'&&!r.events.some(e=>e.type==='interception');}))continue;
  selected.set(row.call.play_id,{...row,reason:'matched_non_interception_wr3',witnesses:[]});if(++n===8)break;
 }
}
fs.mkdirSync(out,{recursive:true});const cases=[...selected.values()];fs.writeFileSync(path.join(out,'cases.json'),JSON.stringify(cases,null,2));
const rows=[];
for(const pair of pairs){
 const [name,root]=pair.split('='),mod=await import(pathToFileURL(path.resolve(root,'engine/autonomous/simulator.js')));
 const arm=name.split(':')[0],mode=name.includes(':shared')?'shared_snapshot':null,thp=name.includes(':thp95')?95:name.includes(':thp30')?30:null;
 const data=[];
 const {World}=await import(pathToFileURL(path.resolve(root,'engine/world.js')));
 const priorAudit=World.prototype.auditDecision;
 let qbOptions=[],launch=null,draws=[];
 World.prototype.auditDecision=function(type,payload){
   if(type==='qb_options')qbOptions=payload.candidates;
   if(type==='qb_launch')launch=payload;
   if(type==='contest_draw')draws.push({...payload,time:this.t,ball_z:this.ball.z,ball_vz:this.ball.vz});
   priorAudit?.call(this,type,payload);
 };
 for(const c of cases){
  qbOptions=[];launch=null;draws=[];
  const call=structuredClone(c.call);if(mode)call.player_evaluation_mode=mode;
  if(thp!==null)call.player_profiles[call.offense.lineup.QB].ratings.THP=thp;
  const profile=name.includes(':anticipatory')?'anticipatory':name.includes(':progression')?'progression':null;
  const opts=profile?{qbRegistry:{[call.offense.lineup.QB]:{profile}}}:{};
  const r=mod.simulateAutonomousPlay(call,opts);const es=r.events??[],target=targetSlot(call,es),it=es.find(e=>e.type==='interception'),t=es.find(e=>e.type==='throw');
  const interceptor=Object.keys(call.defense.lineup).find(s=>call.defense.lineup[s]===it?.player_id)??null;
  if(controls.includes(name)){
   const old=logs[name].get(call.play_id);
   assert.equal(old.call_hash,sha(call));
   assert.deepEqual(JSON.parse(JSON.stringify(r.result)),old.result,'stored result parity '+name+' '+call.play_id);
   const important=es.filter(e=>/^(snap|snap_receive|handoff|throw|throw_away|catch|catch_contest|incomplete|pass_deflected|pass_body_tip|interception|fumble|fumble_recovery|sack|touchdown|whistle|quarterback_state|pass_interference|penalty|flag)/.test(e.type));
   assert.deepEqual(JSON.parse(JSON.stringify(important)),old.events,'stored event parity '+name+' '+call.play_id);
  }
  data.push({id:call.play_id,concept:c.concept,coverage:call.defense.call.coverage,reason:c.reason,original_witnesses:c.witnesses,target,route:target?call.assignments.offense[target].route:null,
   catch:es.some(e=>e.type==='catch'),int:!!it,interceptor,def_td:!!r.result?.is_touchdown&&r.result.possession_team===call.defense.team,
   flight_s:t?.flight_seconds??null,lane_risk:t?.lane_risk??null,release_speed:t?.release_speed_mps??null,
   decision:qbOptions.find(o=>o.id===t?.target_id)??null,launch,interception_draw:it?draws.find(d=>d.player_id===it.player_id&&d.kind.includes('interception')&&d.value<d.chance)??null:null,clean:r.status==='complete'&&r.diagnostics.reconciliation.ok});
 }
 if(priorAudit)World.prototype.auditDecision=priorAudit;else delete World.prototype.auditDecision;
 const grouped={};for(const d of data){const k=[d.concept,d.target??'none',d.route??'none'].join('/');const g=grouped[k]??={n:0,c:0,i:0,td:0};g.n++;g.c+=Number(d.catch);g.i+=Number(d.int);g.td+=Number(d.def_td);}
 const report={name,n:data.length,clean:data.filter(x=>x.clean).length,targets:data.filter(x=>x.target).length,catches:data.filter(x=>x.catch).length,ints:data.filter(x=>x.int).length,def_td:data.filter(x=>x.def_td).length,groups:grouped,interceptions:data.filter(x=>x.int).map(({id,target,route,interceptor,flight_s,lane_risk,def_td})=>({id,target,route,interceptor,flight_s,lane_risk,def_td}))};
 fs.writeFileSync(path.join(out,name.replaceAll(':','-')+'.json'),JSON.stringify(data,null,2));
 for(const d of data.filter(d=>d.id==='slant_flat:man:right:1:20019'||d.id==='four_verticals:man:right:1:20004'))console.log('FOCUS '+JSON.stringify({name,id:d.id,target:d.target,catch:d.catch,int:d.int,interceptor:d.interceptor,flight_s:d.flight_s,lane_risk:d.lane_risk,decision:d.decision?{separation:d.decision.separation,utility:d.decision.utility,observationAge:d.decision.observationAge,passingWindow:d.decision.passingWindow}:null,launch:d.launch?{from:d.launch.from,to:d.launch.to,aim:d.launch.aim}:null,draw:d.interception_draw?{kind:d.interception_draw.kind,chance:d.interception_draw.chance,value:d.interception_draw.value,time:d.interception_draw.time,ball_z:d.interception_draw.ball_z,ball_vz:d.interception_draw.ball_vz}:null}));rows.push(report);console.log('REPLAY '+JSON.stringify(report));
}
fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify({original_interception_calls:initial,total:cases.length,results:rows},null,2));console.log('WITNESSES '+JSON.stringify({initial,total:cases.length,case_hash:sha(cases)}));
