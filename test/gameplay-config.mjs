import assert from 'node:assert/strict';
import {spawnSync,spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildSampleCall} from './autonomous-fixtures.mjs';
import {exampleAssignments,exampleRunAssignments} from '../engine/autonomous/example-assignments.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {GAMEPLAY_PROFILES,DEFAULT_GAMEPLAY_PROFILE,resolveGameplayProfile} from '../engine/autonomous/gameplay-config.js';
const [control,main]=process.argv.slice(2);
assert(control&&main,'provide two frozen checkout roots');
const old=(await import(pathToFileURL(resolve(control,'engine/autonomous/simulator.js')))).simulateAutonomousPlay;
const previous=(await import(pathToFileURL(resolve(main,'engine/autonomous/simulator.js')))).simulateAutonomousPlay;
const ordinal='gameplay-v1-ordinal-control',short='gameplay-v1-observed-short-lead',full=DEFAULT_GAMEPLAY_PROFILE;
assert(Object.isFrozen(GAMEPLAY_PROFILES));for(const p of Object.values(GAMEPLAY_PROFILES))assert(Object.isFrozen(p));
assert.throws(()=>resolveGameplayProfile('bogus'),RangeError);
const strip=r=>{const copy=structuredClone(r);delete copy.diagnostics.gameplay_profile;return copy};
const wire=r=>JSON.parse(JSON.stringify(r,(_k,v)=>ArrayBuffer.isView(v)?Array.from(v):v));
const key=r=>({result:r.result,status:r.status,events:r.events});
let parity=0,leadWitness=0,readWitness=0;const calls=[];
for(const concept of ['inside_zone','slant_flat','curls','four_verticals']){
 for(let i=0;i<8;i++){
  const run=concept==='inside_zone',direction=i&1?'right':'left',shell=i&2?'zone':'man';
  const c=buildSampleCall({family:run?'run':'pass',concept:run?'inside_zone':'assigned',direction,snap_type:run?'under_center':'shotgun',coverage:shell==='zone'?'cover_3':'cover_1'});
  c.seed=String(20000+(i>>2));c.play_id=concept+':'+i;c.situation.offense_direction=i&4?-1:1;c.situation.yardline_100=i&4?55:45;c.output_mode='result_only';
  c.assignments=run?exampleRunAssignments(direction):exampleAssignments(concept,shell,direction);
  calls.push(c);
  const a=simulateAutonomousPlay(c,{gameplayProfile:ordinal}),b=simulateAutonomousPlay(c,{gameplayProfile:short}),d=simulateAutonomousPlay(c,{gameplayProfile:full}),implicit=simulateAutonomousPlay(c);
  for(const [p,v] of [[ordinal,a],[short,b],[full,d]]){assert.equal(v.diagnostics.gameplay_profile,p);assert.equal(v.status,'complete');assert.equal(v.diagnostics.reconciliation.ok,true);assert.deepEqual(v,simulateAutonomousPlay(c,{gameplayProfile:p}));}
  assert.deepEqual(key(a),key(old(c)),concept+' ordinal frozen parity');
  assert.deepEqual(key(d),key(previous(c)),concept+' main frozen parity');
  assert.deepEqual(strip(d),implicit,concept+' default parity');
  if(JSON.stringify(key(b))!==JSON.stringify(key(d)))leadWitness++;
  if(JSON.stringify(key(a))!==JSON.stringify(key(b)))readWitness++;
  if(run){assert.deepEqual(key(a),key(b));assert.deepEqual(key(b),key(d));}
  parity++;
 }
}
assert(leadWitness>0,'lead ablation has no observed effect');assert(readWitness>0,'read ablation has no observed effect');
const call=calls.find(c=>c.offense.call.family==='pass');
assert.throws(()=>simulateAutonomousPlay(call,{gameplayProfile:'bogus'}),RangeError);
const lab=structuredClone(call);lab.research_playbook_version='playbook-lab-v1';assert.throws(()=>simulateAutonomousPlay(lab,{gameplayProfile:full}));
const cli=spawnSync(process.execPath,['engine/autonomous/slc-cli.js'],{input:JSON.stringify(call),encoding:'utf8',env:{...process.env,GRIDIRON_GAMEPLAY_PROFILE:ordinal},maxBuffer:32*1024*1024});
assert.equal(cli.status,0,cli.stderr);assert.deepEqual(JSON.parse(cli.stdout),wire(simulateAutonomousPlay(call,{gameplayProfile:ordinal})));
const bad=spawnSync(process.execPath,['engine/autonomous/slc-cli.js'],{input:JSON.stringify(call),encoding:'utf8',env:{...process.env,GRIDIRON_GAMEPLAY_PROFILE:'bogus'}});assert.notEqual(bad.status,0);
const server=spawn(process.execPath,['engine/autonomous/slc-server.js'],{env:{...process.env,GRIDIRON_GAMEPLAY_PROFILE:short},stdio:['pipe','pipe','inherit']});
const lines=createInterface({input:server.stdout})[Symbol.asyncIterator]();
async function req(x){server.stdin.write(JSON.stringify(x)+'\n');const r=await lines.next();assert(!r.done);return JSON.parse(r.value);}
try{
 const first=await req({id:1,op:'play',call});assert(first.ok);assert.deepEqual(first.value,wire(simulateAutonomousPlay(call,{gameplayProfile:short})));
 const denied=await req({id:2,op:'lab_play',call:lab});assert.equal(denied.ok,false);
 const second=await req({id:3,op:'play',call});assert(second.ok);assert.deepEqual(second.value,first.value);
}finally{server.stdin.end();}
console.log(JSON.stringify({parity,leadWitness,readWitness,profiles:Object.keys(GAMEPLAY_PROFILES),cli:true,server:true,defaultParity:true}));
