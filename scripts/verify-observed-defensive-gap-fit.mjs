// Outcome-neutral comparison; run on the pinned control or candidate.
import { buildSampleCall } from '../test/autonomous-fixtures.mjs';
import { exampleRunAssignments, examplePowerAssignments } from '../engine/autonomous/example-assignments.js';
import { personnelPosition } from '../engine/autonomous/formation-alignment.js';
import { simulateSplitScrimmage, simulateLocalPossessionScrimmage } from '../engine/autonomous/simulator.js';
const [concept='inside_zone',startText='12000',countText='16']=process.argv.slice(2);
const start=Number(startText),count=Number(countText);
if(!['inside_zone','power_o'].includes(concept)||!Number.isSafeInteger(start)||!Number.isSafeInteger(count)||count<1)throw Error('usage: node scripts/verify-observed-defensive-gap-fit.mjs inside_zone|power_o seed count');
for(const [mode,run] of [['split',simulateSplitScrimmage],['unified',simulateLocalPossessionScrimmage]]){
 for(let i=0;i<count;i++){
  const direction=i%2?'left':'right';
  const c=buildSampleCall({family:'run',concept,direction,snap_type:'under_center',coverage:'cover_3'});
  c.play_id='run-panel';c.seed=String(start+i);c.situation.legal_placement_version='exact-legal-placement-v1';
  c.research_playbook_version='playbook-lab-v1';c.player_evaluation_mode='shared_snapshot';c.output_mode='result_only';
  c.assignments=(concept==='power_o'?examplePowerAssignments:exampleRunAssignments)(direction);
  for(const [slot,id] of Object.entries(c.offense.lineup))c.player_profiles[id].personnel_position=personnelPosition(c.offense.formation,slot);
  const r=run(c),first=r.events.find(e=>e.type==='tackle_contact');
  console.log(JSON.stringify({mode,concept,seed:c.seed,direction,status:r.status,result:r.result,first_contact:first??null}));
 }
}
