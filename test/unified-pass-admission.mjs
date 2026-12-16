import assert from 'node:assert/strict';
import {exampleAssignments} from '../engine/autonomous/example-assignments.js';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {simulateAutonomousPlay,unifiedResearchAdmission} from '../engine/autonomous/simulator.js';
import {DEFENSE_ROLES,OFFENSE_ROLES,validatePlayInput} from '../engine/autonomous/schema.js';
import {buildSampleCall} from './autonomous-fixtures.mjs';

function makeCall(concept,coverage='cover_1') {
  const call=buildSampleCall({family:'pass',concept:'assigned',snap_type:'shotgun',seed:`pass-${concept}`});
  call.research_playbook_version='playbook-lab-v1';
  call.player_evaluation_mode='shared_snapshot';
  call.behavior_mode='retro';
  call.situation.legal_placement_version='exact-legal-placement-v1';
  call.defense.call.coverage=coverage;
  const shell=coverage==='cover_1'?'man':'zone';
  call.assignments=exampleAssignments(concept==='flat_first'?'slant_flat':concept,shell,'right');
  for(const [team,slots,lineup] of [
    ['O',OFFENSE_ROLES,call.offense.lineup],['D',DEFENSE_ROLES,call.defense.lineup],
  ]) for(const slot of slots)
    call.player_profiles[lineup[slot]].personnel_position=personnelPosition(call.offense.formation,slot);
  return call;
}

function runAndCheckResponsibilities(input) {
  const call=validatePlayInput(input);
  assert.equal(unifiedResearchAdmission(call),null);
  let execution;
  const result=simulateAutonomousPlay(input,{inspect:value=>execution=value});
  assert.equal(result.status,'complete');
  assert.equal(result.diagnostics.scrimmage_kernel,'unified-local-possession-v1');
  const assigned=new Map(execution.events
    .filter(event=>event.type==='assignment_executed')
    .map(event=>[event.role,event.task]));
  for(const [slot,task] of Object.entries(call.assignments.offense))
    assert.deepEqual(assigned.get(`O.${slot}`),task,`${slot} executes its declared task`);
}

// These are the existing LP selector outputs. flat_first is its explicit
// alternate read order over the existing slant/flat routes.
for(const concept of ['slant_flat','curls','four_verticals','flat_first']) {
  const call=makeCall(concept);
  if(concept==='flat_first')call.assignments.offense.QB.read_order=['WR3','WR2','WR1','RB'];
  runAndCheckResponsibilities(call);
}

// A legal, non-template mix of route and protection tasks must also dispatch
// unified and preserve every player's declared pre-snap responsibility.
const custom=makeCall('slant_flat','cover_3');
custom.assignments.offense.WR1.route='dig';
custom.assignments.offense.WR2.route='post';
custom.assignments.offense.TE={kind:'block'};
custom.assignments.offense.QB.read_order=['WR2','WR1','WR3','RB'];
runAndCheckResponsibilities(custom);

// Screen timing is a later mechanism group and must remain explicitly gated.
const screen=makeCall('rb_screen','cover_3');
assert.notEqual(unifiedResearchAdmission(validatePlayInput(screen)),null);

console.log('unified passing admission executes LP concepts and arbitrary legal route/block assignments');
