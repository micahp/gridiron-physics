// Zone blockers must not stand on a defender a teammate already holds.
// Witnesses are the 2026-12-13 traces: on each, a play-side zone blocker
// chose a lineman another blocker had engaged, could never reach him, and
// the second-level defender in his area ran free. Graded on the blocker's
// own responsibility (target and engagement), never on yards. The human
// path is checked in test/zone-blocking-playable.mjs.
import assert from 'node:assert/strict';
import {buildViewerCall} from '../web/autonomous-playbook.js';
import {withCombinationBlocking} from '../engine/autonomous/example-assignments.js';
import {simulateAutonomousPlay} from '../engine/autonomous/simulator.js';
import {fixture,LIMIT_S,withTargetAudit,engagements,heldTargetSeconds} from './zone-blocking-helpers.mjs';

function run(w){
  const call=buildViewerCall(w.setup);
  if(w.combination)call.assignments=withCombinationBlocking(call.assignments,w.setup.side);
  const {value:record,audit}=withTargetAudit(()=>simulateAutonomousPlay(call));
  return {call,record,held:heldTargetSeconds({assignments:call.assignments,events:record.events,end:record.result.elapsed_seconds,audit})};
}

let secondLevel=0;
for(const w of fixture.failing){
  const r=run(w);
  assert.equal(r.record.status,'complete',w.name);
  assert.equal(r.record.diagnostics.scrimmage_kernel,w.kernel,`${w.name}: executor`);
  for(const [id,seconds] of Object.entries(r.held))
    assert.ok(seconds<=LIMIT_S,`${w.name}: ${id} held-target ${seconds}s (trace before the repair: ${JSON.stringify(w.before)})`);
  const lbs=new Set(Object.keys(r.call.defense.lineup).filter(s=>/LB$/.test(s)).map(s=>'D.'+s));
  secondLevel+=engagements(r.record.events).filter(e=>/^O\.(LT|LG|C|RG|RT)$/.test(e.blocker)&&lbs.has(e.defender)).length;
  console.log('ZONE_HELD_TARGET',JSON.stringify({name:w.name,held:r.held}));
}
assert.ok(secondLevel>0,'no zone blocker reached a linebacker on any witness');

// Every play of the original 64-play scan, mirrored field direction and
// rating extremes stay within the same bound.
const {panel}=fixture,bounded=[];
for(const front of panel.fronts)for(const shell of panel.shells)for(const side of panel.sides)for(const seed of panel.seeds)
  bounded.push({name:[front,shell,side,seed].join(' '),setup:{concept:panel.concept,front,shell,side,seed}});
for(const w of [...bounded,...fixture.variants]){
  const r=run(w);
  assert.equal(r.record.status,'complete',w.name);
  for(const [id,seconds] of Object.entries(r.held))assert.ok(seconds<=LIMIT_S,`${w.name}: ${id} held-target ${seconds}s`);
}

// A shed blocker picks a target again and re-engages.
for(const w of fixture.shed){
  const {call,record}=run(w),zone=Object.entries(call.assignments.offense).filter(([,t])=>t.kind==='zone_block').map(([k])=>'O.'+k);
  const reblocks=record.events.filter(e=>e.type==='block_release'&&zone.includes(e.blocker_id)&&e.by?.startsWith('D.'))
    .filter(rel=>record.events.some(e=>e.type==='block_engage'&&e.blocker_id===rel.blocker_id&&e.t>rel.t));
  assert.ok(reblocks.length,`${w.name}: no zone blocker re-engaged after a shed`);
}

// A declared double team and its climb stay possible.
for(const w of fixture.combination){
  const types=run(w).record.events.map(e=>e.type);
  assert.ok(types.includes('combination_block'),`${w.name}: combination block lost`);
  assert.ok(types.includes('combination_climb'),`${w.name}: combination climb lost`);
}
// The same call runs on the unified executor, which once refused it.
let reached=0;
for(const side of ['left','right'])for(const direction of [1,-1])for(const seed of ['1000','2000','3000','4000','5000']){
  const name=`unified combination ${side} ${direction} ${seed}`;
  const {record}=run({name,combination:true,setup:{concept:'inside_zone',front:'nickel_over',shell:'man',side,direction,seed}});
  assert.equal(record.status,'complete',name);
  assert.equal(record.diagnostics.scrimmage_kernel,'unified-local-possession-v1',`${name}: executor`);
  const guard=side==='left'?'O.LG':'O.RG',joined=record.events.filter(e=>e.type==='combination_block');
  assert.ok(joined.length,`${name}: no double team`);
  for(const e of joined)assert.deepEqual(e.blocker_ids,['O.C',guard].sort(),`${name}: undeclared double team`);
  reached+=record.events.some(e=>e.type==='combination_climb'&&e.second_level_id.endsWith('LB'))?1:0;
}
assert.ok(reached>0,'no unified double team climbed to a linebacker');
console.log('zone blocking regression passed');
