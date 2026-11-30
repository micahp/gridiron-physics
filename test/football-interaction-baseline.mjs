import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {simulateAutonomousPlay,simulateUnifiedScrimmage,simulatePhysicalActionScrimmage} from '../engine/autonomous/simulator.js';
const calls=JSON.parse(readFileSync(process.argv[2],'utf8'));
const panel=calls.filter(c=>c.panel==='research'&&c.seed===0&&c.concept==='slant_flat');
assert.equal(panel.length,16);
const ordinary=calls.find(c=>c.panel==='ordinary').call;
assert.throws(()=>simulatePhysicalActionScrimmage(ordinary),/admission/);
const result=r=>({status:r.status,result:r.result,events:r.events});
let actionWitness=0;
for(const {call} of panel){
 const a=simulateAutonomousPlay(structuredClone(call)),b=simulateUnifiedScrimmage(structuredClone(call)),c=simulatePhysicalActionScrimmage(structuredClone(call));
 assert.deepEqual(result(a),result(b));
 for(const r of [a,c]){assert.equal(r.status,'complete');assert.equal(r.diagnostics.reconciliation.ok,true);}
 assert.equal(a.diagnostics.qb_release_mode,'timed_control');
 assert.equal(c.diagnostics.qb_release_mode,'physical_action_experimental');
 assert.equal(a.events.filter(e=>e.type==='qb_action_intent').length,0);
 const releases=c.events.filter(e=>e.type==='qb_action_release'),throws=c.events.filter(e=>e.type==='throw'||e.type==='throw_away');
 assert.equal(releases.length,throws.length);
 actionWitness+=releases.length;
 assert.deepEqual(result(c),result(simulatePhysicalActionScrimmage(structuredClone(call))));
}
assert.ok(actionWitness>0,'controlled physical action witness');
const call=panel[0].call;
const requests=[{id:1,op:'lab_play',call},{id:2,op:'lab_play_physical_qb',call},{id:3,op:'play',call},{id:4,op:'lab_play_physical_qb',call:ordinary}];
const proc=spawnSync(process.execPath,['engine/autonomous/slc-server.js'],{input:requests.map(x=>JSON.stringify(x)).join('\n')+'\n',encoding:'utf8',maxBuffer:16*1024*1024});
assert.equal(proc.status,0,proc.stderr);
const responses=proc.stdout.trim().split('\n').map(JSON.parse);
assert.equal(responses.length,4);
assert.equal(responses[0].value.diagnostics.qb_release_mode,'timed_control');
assert.equal(responses[1].value.diagnostics.qb_release_mode,'physical_action_experimental');
assert.equal(responses[2].ok,false);assert.equal(responses[3].ok,false);
console.log(JSON.stringify({panel:panel.length,actionWitness,serverChecks:4}));
