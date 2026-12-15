import assert from 'node:assert/strict';
import {examplePowerAssignments,exampleJetAssignments,examplePitchAssignments,exampleRunAssignments} from '../engine/autonomous/example-assignments.js';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {simulateAutonomousPlay,unifiedResearchAdmission} from '../engine/autonomous/simulator.js';
import {DEFENSE_ROLES,OFFENSE_ROLES,validatePlayInput} from '../engine/autonomous/schema.js';
import {buildSampleCall} from './autonomous-fixtures.mjs';

const cases=[['inside_zone',exampleRunAssignments],['power_o',examplePowerAssignments],
  ['jet_sweep',exampleJetAssignments],['pitch',examplePitchAssignments]];
for(const [concept,makeAssignments] of cases){
  const call=buildSampleCall({family:'run',concept,snap_type:'under_center',seed:`unified-${concept}`});
  call.research_playbook_version='playbook-lab-v1';call.player_evaluation_mode='shared_snapshot';
  call.situation.legal_placement_version='exact-legal-placement-v1';
  call.defense.call.coverage='cover_1';call.assignments=makeAssignments('right');
  for(const [slots,lineup] of [[OFFENSE_ROLES,call.offense.lineup],[DEFENSE_ROLES,call.defense.lineup]])
    for(const slot of slots)call.player_profiles[lineup[slot]].personnel_position=personnelPosition(call.offense.formation,slot);
  assert.equal(unifiedResearchAdmission(validatePlayInput(call)),null,`${concept} admitted`);
  let execution;const result=simulateAutonomousPlay(call,{inspect:value=>execution=value});
  assert.equal(result.status,'complete',`${concept} completes`);
  assert.equal(result.diagnostics.scrimmage_kernel,'unified-local-possession-v1');
  const assigned=new Map(execution.events.filter(e=>e.type==='assignment_executed').map(e=>[e.role,e.task]));
  for(const [slot,task] of Object.entries(call.assignments.offense))
    assert.deepEqual(assigned.get(`O.${slot}`),task,`${concept}: ${slot} declared action executed`);
  assert.ok(execution.events.some(e=>e.type==='handoff'||e.type==='pitch_release'),`${concept} exchange occurs`);
  if(concept==='power_o')assert.ok(execution.events.some(e=>e.type==='pull_waypoint'),'pulling guard follows declared path');
  if(concept==='jet_sweep')assert.ok(execution.events.some(e=>e.type==='handoff'&&e.to===call.offense.lineup.WR3),'WR3 receives jet handoff');
  if(concept==='pitch'){
    const release=execution.events.find(e=>e.type==='pitch_release');
    assert.ok((release.aim.x-release.release.x)*call.situation.offense_direction<0,'pitch travels backward');
    const contact=execution.events.find(e=>e.type==='pitch_acquisition');
    assert.ok(contact.contact_distance_m>0 && contact.contact_distance_m<=contact.reach_m);
    assert.ok(contact.height_m>=.35 && contact.height_m<=2.75);
    assert.ok(result.result.backward_pass,'backward pitch has live recovery adjudication');
    assert.ok(execution.events.some(e=>e.type==='pitch_acquisition'&&e.player_id===call.offense.lineup[call.assignments.offense.QB.target_slot]),
      'designated pitch recipient pursues and acquires the live ball');
  }
}
console.log('unified run concepts execute declared inside, power, jet and pitch responsibilities');
