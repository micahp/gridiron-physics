import assert from 'node:assert/strict';
import {tracePlay} from '../scripts/liquid-state-native-trace.mjs';
import {specs} from '../scripts/liquid-state-rare-fixtures.mjs';
import {simulateAutonomousPlay,simulateSplitScrimmage} from '../engine/autonomous/simulator.js';
import {buildSampleCall} from './autonomous-fixtures.mjs';
import {exampleAssignments,exampleRunAssignments,withRunCoverage} from '../engine/autonomous/example-assignments.js';
import {personnelPosition} from '../engine/autonomous/formation-alignment.js';
import {World} from '../engine/world.js';
import {ObservationMemory} from '../engine/autonomous/perception.js';
const originalStep=World.prototype.step, originalCapture=ObservationMemory.prototype.capture;
let sawMemory=false,sawPhysical=false,sawScheduler=false;
function check(call,runner){
 const plain=runner(structuredClone(call));let ticks=0;
 const t=tracePlay(structuredClone(call),runner,{retainTicks:false,compactMemory:true,onTick(row){
  ticks++;assert.equal(row.decisions.length,22);assert.equal(new Set(row.decisions.map(d=>d.id)).size,22);
  assert.ok(row.before.players.length===22&&row.after_physics.players.length===22);
  sawPhysical||=row.contacts.some(c=>c.players.length>0);
  sawScheduler||=row.decisions.some(d=>d.global_phase_wakeup);
  for(const m of row.memory.filter(m=>m.op==='estimate'&&m.result)){
   assert.ok(Number.isFinite(m.delivered_at_s),'actual delivery timestamp');
   assert.ok(Number.isFinite(m.visible_capture_available_at_s),'visible capture provenance');
   assert.ok(m.at_s+1e-8>=m.delivered_at_s&&m.delivered_at_s+1e-8>=m.visible_capture_available_at_s);
   sawMemory=true;
  }
 }});
 assert.equal(tickCount(t),ticks);assert.ok(ticks>0);assert.deepEqual(t.record.result,plain.result);
 assert.deepEqual(t.record.events,plain.events);assert.equal(t.record.status,plain.status);
 assert.equal(World.prototype.step,originalStep);assert.equal(ObservationMemory.prototype.capture,originalCapture);
}
function tickCount(t){return t.tick_count}
for(const concept of ['inside_zone','slant_flat']){
 const run=concept==='inside_zone',call=buildSampleCall({family:run?'run':'pass',concept:run?'inside_zone':'assigned',snap_type:run?'under_center':'shotgun',coverage:'cover_1'});
 call.seed='10000';call.situation.legal_placement_version='exact-legal-placement-v1';call.research_playbook_version='playbook-lab-v1';call.player_evaluation_mode='shared_snapshot';call.output_mode='result_only';
 call.assignments=run?withRunCoverage(exampleRunAssignments('right'),'man','right'):exampleAssignments(concept,'man','right');
 for(const [slot,id] of Object.entries(call.offense.lineup))call.player_profiles[id].personnel_position=personnelPosition(call.offense.formation,slot);
 for(const runner of [simulateAutonomousPlay,simulateSplitScrimmage])check(call,runner);
}
const kick=specs.find(s=>s.name==='blocked_kick');check({...structuredClone(kick.input),seed:String(kick.original)},kick.runner);
assert.ok(sawMemory&&sawPhysical&&sawScheduler,'live observations, physical transitions and scheduler witnesses');
console.log('native tick trace: live parity, delivery timestamps, physical interactions and scheduler evidence passed');
