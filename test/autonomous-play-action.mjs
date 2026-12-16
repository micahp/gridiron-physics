import assert from 'node:assert/strict';
import {build} from '../scripts/verify-local-possession.mjs';
import {observe} from '../scripts/verify-play-action-deception.mjs';
import {simulateAutonomousPlay,simulateFrozenUnifiedScrimmage,simulateSplitScrimmage} from '../engine/autonomous/simulator.js';
let fakes=0,throws=0;
for(const dir of [1,-1])for(const side of ['left','right']){
 const a=build('play_action','zone',dir,side,10000),b=build('play_action_control','zone',dir,side,10000);
 assert.deepEqual(a.assignments.defense,b.assignments.defense);
 for(const slot of ['LT','LG','C','RG','RT','TE','WR1','WR2','WR3'])assert.deepEqual(a.assignments.offense[slot],b.assignments.offense[slot]);
 const qa={...a.assignments.offense.QB};delete qa.play_action;assert.deepEqual(qa,b.assignments.offense.QB);
 const pa=observe(a),control=observe(b);
 assert.deepEqual(pa.errors,[]);assert.deepEqual(control.errors,[]);
 assert.equal(control.fake,null);assert.equal(pa.exchange,null);
 if(pa.fake){fakes++;assert.equal(pa.fake.ball_holder_id,a.offense.lineup.QB);assert.ok(pa.rb_fake_run);}
 if(pa.release?.type==='throw')throws++;
 console.log('PLAY_ACTION_CASE '+JSON.stringify({dir,side,play_action:{fake:pa.fake,release:pa.release,result:pa.result,closest_mesh:pa.closest_mesh,qb_decisions:pa.qb_decisions,qb_options:pa.qb_options.map(x=>({t:x.t,candidates:x.candidates.map(c=>({id:c.id,ready:c.ready,utility:c.utility,age:c.observationAge}))}))},control:{release:control.release,result:control.result}}));
 assert.throws(()=>simulateFrozenUnifiedScrimmage(a),/play-action/);
 // Split runs play-action since its defenders use unified's possession
 // recognizer (eae28e5); it completes rather than refusing.
 assert.equal(simulateSplitScrimmage(a).status,'complete');
 // The marker is inferred from the football inputs (2026-12-15), never a silent
 // change of executor or result.
 const unmarked=structuredClone(a);delete unmarked.research_playbook_version;
 const marked=simulateAutonomousPlay(a),inferred=simulateAutonomousPlay(unmarked);
 assert.equal(inferred.diagnostics.scrimmage_kernel,'unified-local-possession-v1');
 assert.deepEqual(inferred.result,marked.result);assert.deepEqual(inferred.events,marked.events);
}
console.log('PLAY_ACTION_SMOKE '+JSON.stringify({fakes,throws}));
assert.ok(fakes>0&&throws>0,'physical fake and pass witness');
