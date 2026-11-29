// Shared synthetic pre-snap research fixture, not a named NFL roster.
import {buildSampleCall} from '../../test/autonomous-fixtures.mjs';
import {personnelPosition} from './formation-alignment.js';
import {exampleAssignments,exampleRunAssignments,withRunCoverage} from './example-assignments.js';
export function build(concept,shell,dir,side,seed){
  const run=concept==='inside_zone';
  const call=buildSampleCall({family:run?'run':'pass',concept:run?'inside_zone':'assigned',direction:side,
    snap_type:run?'under_center':'shotgun',coverage:shell.startsWith('man')?'cover_1':'cover_3'});
  call.play_id=[concept,shell,dir,side,seed].join(':');call.seed=String(seed);
  call.situation={...call.situation,legal_placement_version:'exact-legal-placement-v1',offense_direction:dir,yardline_100:dir===1?45:55};
  call.research_playbook_version='playbook-lab-v1';call.player_evaluation_mode='shared_snapshot';call.output_mode='result_only';
  call.assignments=run?withRunCoverage(exampleRunAssignments(side),shell,side):exampleAssignments(concept,shell,side);
  for(const [slot,player] of Object.entries(call.offense.lineup))call.player_profiles[player].personnel_position=personnelPosition(call.offense.formation,slot);
  return call;
}
