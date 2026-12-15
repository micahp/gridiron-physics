import assert from 'node:assert/strict';
import { buildSampleCall } from './autonomous-fixtures.mjs';
import { exampleRunAssignments, withRunCoverage, exampleAssignments } from '../engine/autonomous/example-assignments.js';
import { personnelPosition } from '../engine/autonomous/formation-alignment.js';
import { simulateAutonomousPlay, startUnifiedSnap } from '../engine/autonomous/simulator.js';
import { runPlayableSnap, recordingInput, replayInput } from '../web/playable/session.js';

let count = 0;
for (const concept of ['inside_zone','slant_flat','rpo','play_action','play_action_control','slant_flat_double_primary'])
for (const shell of ['man','zone','man_blitz','zone_blitz'])
for (const side of ['left','right'])
for (const seed of [0, 19]) {
  const run = concept === 'inside_zone';
  const call = buildSampleCall({family:run?'run':'pass',concept:run?'inside_zone':'assigned',direction:side,
    snap_type:run?'under_center':'shotgun',coverage:shell.startsWith('man')?'cover_1':'cover_3'});
  call.seed=String(seed);
  call.situation.legal_placement_version='exact-legal-placement-v1';
  call.research_playbook_version='playbook-lab-v1';
  call.player_evaluation_mode='shared_snapshot';
  call.assignments=run?withRunCoverage(exampleRunAssignments(side),shell,side):exampleAssignments(concept,shell,side);
  for (const [slot,id] of Object.entries(call.offense.lineup)) call.player_profiles[id].personnel_position=personnelPosition(call.offense.formation,slot);
  const expected=JSON.stringify(simulateAutonomousPlay(call));
  const live=startUnifiedSnap(call);
  while(live.step());
  assert.equal(JSON.stringify(live.record()),expected,`${concept} ${shell} ${side} ${seed}`);
  assert.equal(live.step(),false);
  count++;
}
const setup={front:'nickel_over',seed:'10000'};
const rec=recordingInput(()=>({forward:0.4,left:0.8}));
const human=runPlayableSnap(setup,rec.input);
assert.equal(human.result.human_control.player_id,'O.RB');
const ai=runPlayableSnap(setup).result;
assert.equal(JSON.stringify(runPlayableSnap(setup,()=>null).result),JSON.stringify(ai));
const handoff=human.result.events.find(e=>e.type==='handoff');
assert.ok(handoff);
assert.ok(human.result.human_control.since >= handoff.t);
for (let i=0; i<=Math.floor(handoff.t*human.result.hz); i++)
  assert.deepEqual(human.result.frames[i],ai.frames[i]);
assert.equal(JSON.stringify(runPlayableSnap(setup,replayInput(rec.log)).result),JSON.stringify(human.result));
assert.equal(human.result.events.filter(e=>e.type==='human_control').length,1);
console.log(`unified live: ${count} batch parity calls, human input replay`);
